import { SummaryResponse } from "@/lib/types";
import { KpiCard } from "@/components/metrics/kpi-card";

export function KpiGrid({
  summary,
  loading
}: {
  summary: SummaryResponse | null;
  loading: boolean;
}) {
  if (loading || !summary) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="panel h-32 animate-pulse bg-white/5" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <KpiCard label="Total samples" value={summary.totalSamples.toLocaleString()} />
      <KpiCard label="Survey sessions" value={summary.uniqueSessions} />
      <KpiCard label="LTE vs 5G" value={`${summary.ltePercent}% / ${summary.nrPercent}%`} />
      <KpiCard
        label="Avg signal"
        value={summary.averageSignalDbm ? `${summary.averageSignalDbm.toFixed(1)} dBm` : "--"}
      />
      <KpiCard
        label="High-priority candidates"
        value={summary.highPriorityCandidates}
        accent="text-warm"
      />
    </div>
  );
}
