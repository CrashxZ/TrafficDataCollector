"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { DataSourceBadge } from "@/components/layout/data-source-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/map", label: "Map" },
  { href: "/advanced", label: "Advanced" },
  { href: "/locations", label: "Locations" },
  { href: "/ingest", label: "Ingest" },
  { href: "/settings", label: "Settings" }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-[1800px] xl:grid-cols-[280px,1fr]">
        <aside className="border-b border-white/10 bg-chrome/60 px-5 py-6 backdrop-blur xl:border-b-0 xl:border-r">
          <div className="flex items-center justify-between xl:block">
            <div>
              <p className="metric-label">UConn Pilot</p>
              <h1 className="mt-2 text-xl font-semibold text-white">Camera planning dashboard</h1>
            </div>
            <ThemeToggle />
          </div>
          <nav className="mt-8 flex flex-wrap gap-2 xl:flex-col">
            {navigation.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "bg-accent text-slate-950"
                      : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <DataSourceBadge />
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            <p className="font-medium text-white">Current scope</p>
            <p className="mt-2">
              Sample-only planning mode. Crash-data tables remain future-compatible but hidden from
              the active workflow until data is available.
            </p>
          </div>
        </aside>
        <main className="px-4 py-5 md:px-6 xl:px-8 xl:py-8">{children}</main>
      </div>
    </div>
  );
}
