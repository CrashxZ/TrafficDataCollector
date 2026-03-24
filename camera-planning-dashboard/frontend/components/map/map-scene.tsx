"use client";

import { useEffect, useMemo, useRef } from "react";
import maplibregl, { Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers";
import { DashboardDataState } from "@/lib/use-dashboard-data";
import { useDashboardStore } from "@/store/dashboard-store";
import { CandidateLocation, SampleRecord } from "@/lib/types";
import { buildRouteGeoJson } from "@/lib/utils";

const STORRS_VIEW = {
  longitude: -72.2526,
  latitude: 41.8084,
  zoom: 14.4
};

function sampleColor(sample: SampleRecord): [number, number, number, number] {
  if (sample.signalDbm == null) return [155, 177, 195, 170];
  if (sample.signalDbm >= -90) return [53, 208, 127, 190];
  if (sample.signalDbm >= -105) return [255, 184, 77, 190];
  return [255, 99, 132, 200];
}

function samplePopupHtml(sample: SampleRecord): string {
  const details = [
    `<strong>${sample.carrierName}</strong>`,
    `${sample.networkType}${sample.nrMode ? ` · ${sample.nrMode}` : ""}`,
    `${sample.signalDbm ?? "n/a"} dBm`,
    sample.rsrp != null ? `RSRP ${sample.rsrp}` : null,
    sample.rsrq != null ? `RSRQ ${sample.rsrq}` : null,
    sample.sinr != null ? `SINR ${sample.sinr}` : null,
    sample.rssi != null ? `RSSI ${sample.rssi}` : null,
    sample.pci != null ? `PCI ${sample.pci}` : null,
    sample.arfcn != null ? `ARFCN ${sample.arfcn}` : null,
    sample.timingAdvance != null ? `TA ${sample.timingAdvance}` : null,
    sample.isNrSecondaryPresent != null ? `NR secondary ${sample.isNrSecondaryPresent ? "yes" : "no"}` : null,
    new Date(sample.timestamp).toLocaleString()
  ].filter(Boolean);

  return `<div style="font-size:12px;line-height:1.45">${details.join("<br/>")}</div>`;
}

export function MapScene({
  data,
  className
}: {
  data: DashboardDataState;
  className: string;
}) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const instanceRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const toggles = useDashboardStore((state) => state.layerToggles);

  const routeGeoJson = useMemo(() => buildRouteGeoJson(data.filteredSamples), [data.filteredSamples]);

  useEffect(() => {
    if (!mapRef.current || instanceRef.current) return;

    const map = new maplibregl.Map({
      container: mapRef.current,
      style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
      center: [STORRS_VIEW.longitude, STORRS_VIEW.latitude],
      zoom: STORRS_VIEW.zoom,
      attributionControl: false
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "imperial" }), "bottom-right");

    const overlay = new MapboxOverlay({ interleaved: true, layers: [] });
    overlayRef.current = overlay;
    map.addControl(overlay);
    instanceRef.current = map;

    return () => {
      popupRef.current?.remove();
      overlay.finalize();
      map.remove();
      instanceRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!overlayRef.current) return;

    const layers = [
      toggles.signalHeatmap &&
        new HeatmapLayer<SampleRecord>({
          id: "signal-heat",
          data: data.filteredSamples,
          getPosition: (point) => [point.longitude, point.latitude],
          getWeight: (point) => Math.max(0, 130 + (point.signalDbm ?? -130)),
          radiusPixels: 50,
          intensity: 1.2
        }),
      toggles.densityHeatmap &&
        new HeatmapLayer<SampleRecord>({
          id: "density-heat",
          data: data.filteredSamples,
          getPosition: (point) => [point.longitude, point.latitude],
          getWeight: () => 1,
          radiusPixels: 28,
          intensity: 0.75
        }),
      toggles.rawSamples &&
        new ScatterplotLayer<SampleRecord>({
          id: "samples",
          data: data.filteredSamples,
          pickable: true,
          getPosition: (point) => [point.longitude, point.latitude],
          getRadius: (point) => Math.max(4, 10 - Math.min(point.gpsAccuracy / 10, 6)),
          radiusUnits: "pixels",
          getFillColor: sampleColor,
          onHover: ({ object, x, y }) => {
            if (!instanceRef.current) return;
            popupRef.current?.remove();
            if (!object) return;
            const next = new Popup({ closeButton: false, closeOnClick: false })
              .setLngLat([object.longitude, object.latitude])
              .setHTML(samplePopupHtml(object))
              .addTo(instanceRef.current);
            popupRef.current = next;
          }
        }),
      toggles.routeTrace &&
        new GeoJsonLayer({
          id: "route-trace",
          data: routeGeoJson,
          getLineColor: [46, 170, 220, 220],
          getLineWidth: 4,
          lineWidthUnits: "pixels"
        }),
      toggles.hexGrid &&
        new GeoJsonLayer({
          id: "hexgrid",
          data: data.hexgrid,
          pickable: true,
          stroked: true,
          filled: true,
          getLineColor: [255, 255, 255, 80],
          getFillColor: (feature) => {
            const mean = Number(feature.properties?.avg_signal_dbm ?? -120);
            if (mean >= -90) return [50, 190, 120, 90];
            if (mean >= -105) return [255, 184, 77, 90];
            return [255, 99, 132, 110];
          }
        }),
      toggles.candidates &&
        new ScatterplotLayer<CandidateLocation>({
          id: "candidate-markers",
          data: data.candidates,
          pickable: true,
          getPosition: (point) => [point.longitude, point.latitude],
          getFillColor: [255, 184, 77, 240],
          getLineColor: [10, 18, 31, 255],
          lineWidthUnits: "pixels",
          getLineWidth: 2,
          getRadius: (point) => 8 + Math.max(0, 12 - point.priorityRank),
          radiusUnits: "pixels",
          onClick: ({ object }) => {
            if (!instanceRef.current || !object) return;
            popupRef.current?.remove();
            const next = new Popup({ closeButton: true, closeOnClick: false })
              .setLngLat([object.longitude, object.latitude])
              .setHTML(
                `<div style="font-size:12px"><strong>${object.nearbyIntersectionName}</strong><br/>Rank #${object.priorityRank}<br/>Score: ${object.score.toFixed(2)}<br/>${object.explanation}</div>`
              )
              .addTo(instanceRef.current);
            popupRef.current = next;
          }
        })
    ].filter(Boolean);

    overlayRef.current.setProps({ layers });
  }, [data.filteredSamples, data.candidates, data.hexgrid, routeGeoJson, toggles]);

  return <div className={`${className} overflow-hidden rounded-2xl border border-white/10`} ref={mapRef} />;
}
