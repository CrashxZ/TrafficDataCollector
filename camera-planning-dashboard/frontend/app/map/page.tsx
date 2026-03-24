"use client";

import { FilterBar } from "@/components/filters/filter-bar";
import { LayerControlPanel } from "@/components/map/layer-control-panel";
import { MapCard } from "@/components/map/map-card";
import { LocalFileLoader } from "@/components/panels/local-file-loader";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function MapExplorerPage() {
  const dashboard = useDashboardData();

  return (
    <div className="space-y-6">
      <div>
        <p className="metric-label">Map Explorer</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Full-screen field data explorer</h1>
      </div>
      <FilterBar sessions={dashboard.sessions} />
      <LocalFileLoader onImportToDatabase={dashboard.importLocalDataset} />
      <div className="grid gap-6 xl:grid-cols-[320px,1fr]">
        <LayerControlPanel />
        <MapCard
          title="Interactive map"
          description="Hover samples and candidates for metadata, and use toggles to compare heat, density, and route-path overlays."
          data={dashboard}
          fullscreen
        />
      </div>
    </div>
  );
}
