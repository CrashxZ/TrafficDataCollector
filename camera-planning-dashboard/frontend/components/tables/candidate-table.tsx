"use client";

import { CandidateLocation } from "@/lib/types";

export function CandidateTable({
  candidates,
  loading,
  compact = false
}: {
  candidates: CandidateLocation[];
  loading: boolean;
  compact?: boolean;
}) {
  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-white/10 px-5 py-4">
        <h2 className="text-xl font-semibold text-white">Candidate ranking</h2>
        <p className="mt-1 text-sm text-slate-400">
          Prioritized from current sample patterns, route continuity, and estimated network feasibility.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-white/5 text-left text-slate-400">
            <tr>
              <th className="px-5 py-3">Rank</th>
              <th className="px-5 py-3">Intersection</th>
              <th className="px-5 py-3">Score</th>
              {!compact && <th className="px-5 py-3">Connectivity</th>}
              <th className="px-5 py-3">Explanation</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-t border-white/5">
                    <td className="px-5 py-4" colSpan={compact ? 4 : 5}>
                      <div className="h-6 animate-pulse rounded bg-white/5" />
                    </td>
                  </tr>
                ))
              : candidates.map((candidate) => (
                  <tr key={candidate.id} className="border-t border-white/5 align-top">
                    <td className="px-5 py-4 font-semibold text-white">#{candidate.priorityRank}</td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">{candidate.nearbyIntersectionName}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {candidate.latitude.toFixed(5)}, {candidate.longitude.toFixed(5)}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-warm">{candidate.score.toFixed(2)}</td>
                    {!compact && (
                      <td className="px-5 py-4">
                        Avg {candidate.factors.connectivityFeasibility.toFixed(2)} / Gap{" "}
                        {candidate.factors.coverageGap.toFixed(2)}
                      </td>
                    )}
                    <td className="px-5 py-4 text-slate-300">{candidate.explanation}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
