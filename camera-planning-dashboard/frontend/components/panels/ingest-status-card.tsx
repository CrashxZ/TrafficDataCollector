import { IngestStatus } from "@/lib/types";

export function IngestStatusCard({
  status,
  loading
}: {
  status: IngestStatus | null;
  loading: boolean;
}) {
  return (
    <section className="panel p-5">
      <p className="metric-label">Data quality</p>
      <h2 className="mt-2 text-xl font-semibold text-white">Current ingest health</h2>
      {loading || !status ? (
        <div className="mt-5 h-60 animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-slate-400">Schema compatibility</p>
            <p className="mt-2 text-lg font-medium text-white">{status.schemaVersion}</p>
            <p className="mt-3 text-sm text-slate-300">{status.notes}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-slate-400">Validation checkpoints</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>Duplicate timestamp guard: {status.duplicateShare.toFixed(2)}%</li>
              <li>Missing GPS share: {(status.missingGpsShare * 100).toFixed(1)}%</li>
              <li>Route-labeled sessions: {status.routeLabeledSessions}</li>
              <li>Export-ready sessions: {status.exportReadySessions}</li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
