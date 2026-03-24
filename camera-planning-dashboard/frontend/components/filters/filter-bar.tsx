"use client";

import { SessionRecord } from "@/lib/types";
import { useDashboardStore } from "@/store/dashboard-store";

export function FilterBar({ sessions = [] }: { sessions?: SessionRecord[] }) {
  const filters = useDashboardStore((state) => state.filters);
  const setFilters = useDashboardStore((state) => state.setFilters);

  return (
    <div className="panel p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <select
          className="input-shell"
          value={filters.sessionScope}
          onChange={(event) => setFilters({ sessionScope: event.target.value })}
        >
          <option value="latest">Latest database session</option>
          <option value="all">All database sessions</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {(session.routeLabel || "Unlabeled session")} · {new Date(session.startedAt).toLocaleString()}
            </option>
          ))}
        </select>
        <input
          className="input-shell"
          placeholder="Start date"
          type="date"
          value={filters.startDate}
          onChange={(event) => setFilters({ startDate: event.target.value })}
        />
        <input
          className="input-shell"
          placeholder="End date"
          type="date"
          value={filters.endDate}
          onChange={(event) => setFilters({ endDate: event.target.value })}
        />
        <select
          className="input-shell"
          value={filters.carrier}
          onChange={(event) => setFilters({ carrier: event.target.value })}
        >
          <option value="all">All carriers</option>
          <option value="AT&T">AT&amp;T</option>
          <option value="T-Mobile">T-Mobile</option>
          <option value="Verizon">Verizon</option>
        </select>
        <select
          className="input-shell"
          value={filters.networkType}
          onChange={(event) => setFilters({ networkType: event.target.value })}
        >
          <option value="all">All network types</option>
          <option value="LTE">LTE</option>
          <option value="NR">5G / NR</option>
          <option value="WCDMA">WCDMA</option>
          <option value="UNKNOWN">Unknown</option>
        </select>
        <input
          className="input-shell"
          placeholder="Signal threshold dBm"
          type="number"
          value={filters.signalThreshold}
          onChange={(event) => setFilters({ signalThreshold: event.target.value })}
        />
      </div>
    </div>
  );
}
