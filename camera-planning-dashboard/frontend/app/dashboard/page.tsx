"use client";

import { CarrierBreakdownChart, HistogramChart, TimeSeriesChart } from "@/components/charts/dashboard-charts";
import { FilterBar } from "@/components/filters/filter-bar";
import { MapCard } from "@/components/map/map-card";
import { KpiGrid } from "@/components/metrics/kpi-grid";
import { ExportButtons } from "@/components/panels/export-buttons";
import { IngestStatusCard } from "@/components/panels/ingest-status-card";
import { LocalFileLoader } from "@/components/panels/local-file-loader";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function DashboardPage() {
  const dashboard = useDashboardData();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="metric-label">Planning Dashboard</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            UConn Storrs network siting workspace
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Visualize collected field measurements, inspect coverage gaps, and review route-level
            cellular evidence before candidate siting is enabled.
          </p>
        </div>
        <ExportButtons />
      </div>

      <FilterBar sessions={dashboard.sessions} />
      <LocalFileLoader onImportToDatabase={dashboard.importLocalDataset} />
      <KpiGrid summary={dashboard.summary} loading={dashboard.loading} />

      <div className="grid gap-6 xl:grid-cols-[1.7fr,1fr]">
        <MapCard
          title="Planning map"
          description="Default viewport is centered on UConn Storrs. Use toggles to compare raw points, route traces, and heat overlays from the collected field data."
          data={dashboard}
          compact
        />
        <IngestStatusCard status={dashboard.ingestStatus} loading={dashboard.loading} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <CarrierBreakdownChart summary={dashboard.summary} loading={dashboard.loading} />
        <HistogramChart samples={dashboard.filteredSamples} loading={dashboard.loading} />
        <TimeSeriesChart samples={dashboard.filteredSamples} loading={dashboard.loading} />
      </div>
    </div>
  );
}
