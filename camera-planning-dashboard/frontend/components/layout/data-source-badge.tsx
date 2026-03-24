"use client";

import { useDashboardStore } from "@/store/dashboard-store";

export function DataSourceBadge() {
  const localDataset = useDashboardStore((state) => state.localDataset);
  const sessionScope = useDashboardStore((state) => state.filters.sessionScope);

  const isLocal = localDataset != null;
  const title = isLocal ? "Local Preview" : "Database";
  const detail = isLocal
    ? `${localDataset.samples.length.toLocaleString()} samples from ${localDataset.name}`
    : sessionScope === "all"
      ? "All persisted sessions"
      : sessionScope === "latest"
        ? "Latest persisted session"
        : "Selected persisted session";

  return (
    <div
      className={
        isLocal
          ? "mt-4 rounded-2xl border border-sky-400/30 bg-sky-400/10 p-4 text-sm"
          : "mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm"
      }
    >
      <p className={isLocal ? "font-semibold text-sky-200" : "font-semibold text-emerald-200"}>
        {title}
      </p>
      <p className="mt-1 text-slate-300">{detail}</p>
    </div>
  );
}
