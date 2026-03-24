"use client";

import { LayerControlPanel } from "@/components/map/layer-control-panel";
import { WeightsPanel } from "@/components/panels/weights-panel";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function SettingsPage() {
  const dashboard = useDashboardData();

  return (
    <div className="space-y-6">
      <div>
        <p className="metric-label">Settings</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Layer toggles and scoring weights</h1>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <LayerControlPanel expanded />
        <WeightsPanel expanded onRecompute={() => dashboard.recompute()} recomputing={dashboard.recomputing} />
      </div>
    </div>
  );
}
