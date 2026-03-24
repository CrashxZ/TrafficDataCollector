"use client";

import { useState } from "react";
import { useDashboardStore } from "@/store/dashboard-store";

const sliders = [
  { key: "incidentDensity", label: "Incident density" },
  { key: "trafficProxy", label: "Traffic proxy" },
  { key: "coverageGap", label: "Coverage gap" },
  { key: "connectivityFeasibility", label: "Connectivity feasibility" },
  { key: "intersectionImportance", label: "Intersection importance" }
] as const;

export function WeightsPanel({
  expanded = false,
  onRecompute,
  recomputing = false
}: {
  expanded?: boolean;
  onRecompute?: () => Promise<void> | void;
  recomputing?: boolean;
}) {
  const weights = useDashboardStore((state) => state.scoringWeights);
  const setScoringWeights = useDashboardStore((state) => state.setScoringWeights);
  const [saved, setSaved] = useState(false);

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="metric-label">Scoring</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Live weight tuning</h2>
        </div>
        {saved && <span className="text-sm text-accent">Saved locally</span>}
      </div>
      <div className={`mt-5 grid gap-5 ${expanded ? "md:grid-cols-2" : ""}`}>
        {sliders.map((slider) => (
          <label key={slider.key} className="block">
            <div className="mb-2 flex justify-between text-sm text-slate-300">
              <span>{slider.label}</span>
              <span>{weights[slider.key].toFixed(2)}</span>
            </div>
            <input
              className="w-full accent-[#2eaadc]"
              max={1}
              min={0}
              step={0.05}
              type="range"
              value={weights[slider.key]}
              onChange={(event) => {
                setSaved(false);
                setScoringWeights({ [slider.key]: Number(event.target.value) });
              }}
            />
          </label>
        ))}
      </div>
      <div className="mt-5 flex gap-3">
        <button
          className="button-primary"
          onClick={async () => {
            await onRecompute?.();
            setSaved(true);
          }}
          type="button"
        >
          {recomputing ? "Recomputing..." : "Recompute candidates"}
        </button>
        <button
          className="button-subtle"
          onClick={() => {
            setScoringWeights({
              incidentDensity: 0,
              trafficProxy: 0.25,
              coverageGap: 0.35,
              connectivityFeasibility: 0.25,
              intersectionImportance: 0.15
            });
            setSaved(true);
          }}
          type="button"
        >
          Reset defaults
        </button>
      </div>
      <p className="mt-3 text-sm text-slate-400">
        Incident weighting is disabled in the active UI until crash data is ingested.
      </p>
    </section>
  );
}
