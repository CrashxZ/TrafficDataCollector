"use client";

import { useDashboardStore } from "@/store/dashboard-store";

const controls = [
  { key: "rawSamples", label: "Raw sample points" },
  { key: "signalHeatmap", label: "Signal heatmap" },
  { key: "densityHeatmap", label: "Sample density heatmap" },
  { key: "hexGrid", label: "Hex/grid aggregation" },
  { key: "candidates", label: "Candidate camera markers" },
  { key: "routeTrace", label: "Route trace" }
] as const;

export function LayerControlPanel({ expanded = false }: { expanded?: boolean }) {
  const toggles = useDashboardStore((state) => state.layerToggles);
  const setLayerToggle = useDashboardStore((state) => state.setLayerToggle);

  return (
    <section className="panel p-5">
      <div className="mb-4">
        <p className="metric-label">Layers</p>
        <h2 className="mt-2 text-xl font-semibold text-white">Map overlays</h2>
      </div>
      <div className={`grid gap-3 ${expanded ? "md:grid-cols-2" : ""}`}>
        {controls.map((control) => (
          <label
            key={control.key}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
          >
            <span className="text-sm text-slate-200">{control.label}</span>
            <input
              checked={toggles[control.key]}
              onChange={(event) => setLayerToggle(control.key, event.target.checked)}
              type="checkbox"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
