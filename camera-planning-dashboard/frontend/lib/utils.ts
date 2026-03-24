import { FeatureCollection } from "geojson";
import { SampleRecord } from "@/lib/types";

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function buildRouteGeoJson(samples: SampleRecord[]): FeatureCollection {
  if (samples.length < 2) {
    return { type: "FeatureCollection", features: [] };
  }

  const sorted = [...samples].sort((left, right) => left.timestamp.localeCompare(right.timestamp));

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: sorted.map((sample) => [sample.longitude, sample.latitude])
        }
      }
    ]
  };
}

export function signalBuckets(samples: SampleRecord[]) {
  const buckets = [
    { label: ">= -85", min: -85, max: Infinity },
    { label: "-95 to -86", min: -95, max: -86 },
    { label: "-105 to -96", min: -105, max: -96 },
    { label: "< -105", min: -Infinity, max: -106 }
  ];

  return buckets.map((bucket) => ({
    label: bucket.label,
    count: samples.filter((sample) => {
      const signal = sample.signalDbm ?? -120;
      return signal >= bucket.min && signal <= bucket.max;
    }).length
  }));
}

export function countByHour(samples: SampleRecord[]) {
  const hours = Array.from({ length: 24 }).map((_, hour) => ({
    label: `${hour.toString().padStart(2, "0")}:00`,
    count: 0
  }));

  samples.forEach((sample) => {
    const hour = new Date(sample.timestamp).getUTCHours();
    hours[hour].count += 1;
  });

  return hours;
}
