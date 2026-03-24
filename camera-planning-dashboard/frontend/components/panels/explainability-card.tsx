import { CandidateLocation } from "@/lib/types";

export function ExplainabilityCard({
  candidates,
  loading
}: {
  candidates: CandidateLocation[];
  loading: boolean;
}) {
  const candidate = candidates[0];

  return (
    <section className="panel p-5">
      <p className="metric-label">Explainability</p>
      <h2 className="mt-2 text-xl font-semibold text-white">Why the top site ranks first</h2>
      {loading || !candidate ? (
        <div className="mt-5 h-56 animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-lg font-medium text-white">{candidate.nearbyIntersectionName}</p>
            <p className="mt-2 text-sm text-slate-300">{candidate.explanation}</p>
          </div>
          {Object.entries(candidate.factors).map(([key, value]) => (
            <div key={key}>
              <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
                <span>{key.replace(/([A-Z])/g, " $1")}</span>
                <span>{value.toFixed(2)}</span>
              </div>
              <div className="h-2 rounded-full bg-white/5">
                <div
                  className="h-2 rounded-full bg-accent"
                  style={{ width: `${Math.min(100, Math.max(6, value * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
