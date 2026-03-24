"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area
} from "recharts";
import { SampleRecord, SummaryResponse } from "@/lib/types";
import { countByHour, signalBuckets } from "@/lib/utils";

function ChartShell({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel p-5">
      <p className="text-lg font-medium text-white">{title}</p>
      <div className="mt-4 h-72">{children}</div>
    </div>
  );
}

export function CarrierBreakdownChart({
  summary,
  loading
}: {
  summary: SummaryResponse | null;
  loading: boolean;
}) {
  const data = Object.entries(summary?.carrierBreakdown ?? {}).map(([name, count]) => ({
    name,
    count
  }));

  return (
    <ChartShell title="Carrier counts">
      {loading ? (
        <div className="h-full animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f3b56" />
            <XAxis dataKey="name" stroke="#95afc0" />
            <YAxis stroke="#95afc0" />
            <Tooltip />
            <Bar dataKey="count" radius={[10, 10, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={index % 2 === 0 ? "#2eaadc" : "#ffb84d"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartShell>
  );
}

export function HistogramChart({
  samples,
  loading
}: {
  samples: SampleRecord[];
  loading: boolean;
}) {
  const data = signalBuckets(samples);

  return (
    <ChartShell title="Signal distribution">
      {loading ? (
        <div className="h-full animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f3b56" />
            <XAxis dataKey="label" stroke="#95afc0" />
            <YAxis stroke="#95afc0" />
            <Tooltip />
            <Bar dataKey="count" fill="#2eaadc" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartShell>
  );
}

export function TimeSeriesChart({
  samples,
  loading
}: {
  samples: SampleRecord[];
  loading: boolean;
}) {
  const data = countByHour(samples);

  return (
    <ChartShell title="Time-of-day collection volume">
      {loading ? (
        <div className="h-full animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f3b56" />
            <XAxis dataKey="label" stroke="#95afc0" />
            <YAxis stroke="#95afc0" />
            <Tooltip />
            <Area type="monotone" dataKey="count" stroke="#ffb84d" fill="#ffb84d33" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartShell>
  );
}
