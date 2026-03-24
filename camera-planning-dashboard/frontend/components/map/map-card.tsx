"use client";

import dynamic from "next/dynamic";
import { DashboardDataState } from "@/lib/use-dashboard-data";

const MapScene = dynamic(() => import("@/components/map/map-scene").then((mod) => mod.MapScene), {
  ssr: false,
  loading: () => <div className="h-[620px] animate-pulse rounded-2xl bg-white/5" />
});

export function MapCard({
  title,
  description,
  data,
  compact = false,
  fullscreen = false
}: {
  title: string;
  description: string;
  data: DashboardDataState;
  compact?: boolean;
  fullscreen?: boolean;
}) {
  return (
    <section className="panel p-4">
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
      <MapScene
        data={data}
        className={fullscreen ? "h-[78vh]" : compact ? "h-[540px]" : "h-[620px]"}
      />
    </section>
  );
}
