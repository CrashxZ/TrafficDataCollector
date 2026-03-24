"use client";

import { FilterBar } from "@/components/filters/filter-bar";
import { IngestStatusCard } from "@/components/panels/ingest-status-card";
import { KpiCard } from "@/components/metrics/kpi-card";
import { LocalFileLoader } from "@/components/panels/local-file-loader";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function IngestPage() {
  const dashboard = useDashboardData();
  const status = dashboard.ingestStatus;

  return (
    <div className="space-y-6">
      <div>
        <p className="metric-label">Ingest and Quality</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Collection pipeline status</h1>
      </div>

      <FilterBar sessions={dashboard.sessions} />
      <LocalFileLoader onImportToDatabase={dashboard.importLocalDataset} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total sessions" value={dashboard.summary?.uniqueSessions ?? "--"} />
        <KpiCard
          label="Low-accuracy sample share"
          value={status ? `${Math.round(status.lowAccuracyShare * 100)}%` : "--"}
        />
        <KpiCard
          label="Null connectivity fields"
          value={status ? `${Math.round(status.nullSignalShare * 100)}%` : "--"}
        />
        <KpiCard
          label="Latest ingest"
          value={status?.lastIngestAt ? new Date(status.lastIngestAt).toLocaleString() : "--"}
        />
      </div>

      <IngestStatusCard status={status} loading={dashboard.loading} />
    </div>
  );
}
