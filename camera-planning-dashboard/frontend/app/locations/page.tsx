"use client";

import { CandidateTable } from "@/components/tables/candidate-table";
import { WeightsPanel } from "@/components/panels/weights-panel";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function LocationsPage() {
  const dashboard = useDashboardData();

  return (
    <div className="space-y-6">
      <div>
        <p className="metric-label">Candidate Locations</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Ranked proposed camera locations</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-400">
          Scores are currently based on collected sample patterns only. Accident weighting is kept
          in the backend model for later activation, but it is not surfaced here until crash data is
          available.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[360px,1fr]">
        <WeightsPanel onRecompute={() => dashboard.recompute()} recomputing={dashboard.recomputing} />
        <CandidateTable candidates={dashboard.candidates} loading={dashboard.loading} />
      </div>
    </div>
  );
}
