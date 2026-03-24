"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { parseCollectorFile } from "@/lib/local-import";
import { useDashboardStore } from "@/store/dashboard-store";

export function LocalFileLoader({
  onImportToDatabase
}: {
  onImportToDatabase?: () => Promise<{ sessionId: string | null; insertedSamples: number }>;
}) {
  const localDataset = useDashboardStore((state) => state.localDataset);
  const setLocalDataset = useDashboardStore((state) => state.setLocalDataset);
  const clearLocalDataset = useDashboardStore((state) => state.clearLocalDataset);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (!localDataset) return null;
    return `${localDataset.samples.length.toLocaleString()} samples loaded from ${localDataset.name}`;
  }, [localDataset]);

  async function onFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const text = await file.text();
      const samples = parseCollectorFile(file.name, text);
      setLocalDataset({ name: file.name, samples });
      setMessage(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to parse file");
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  }

  async function importToDatabase() {
    if (!localDataset || !onImportToDatabase) return;
    setImporting(true);
    setError(null);
    try {
      const result = await onImportToDatabase();
      setMessage(`Imported ${result.insertedSamples.toLocaleString()} samples into the database.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to import dataset into the database");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="panel p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="metric-label">Local file loader</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Visualize an exported collector file</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Load CSV, GeoJSON, or JSON exported from the Android app directly in the browser. This
            updates the map, charts, and KPIs without uploading anything.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="button-primary cursor-pointer">
            {loading ? "Loading..." : "Load export file"}
            <input className="hidden" type="file" accept=".csv,.geojson,.json" onChange={onFileSelected} />
          </label>
          <button className="button-subtle" type="button" onClick={importToDatabase} disabled={!localDataset || importing}>
            {importing ? "Importing..." : "Load to database"}
          </button>
          <button className="button-subtle" type="button" onClick={clearLocalDataset} disabled={!localDataset}>
            Clear local file
          </button>
        </div>
      </div>
      {summary ? <p className="mt-4 text-sm text-accent">{summary}</p> : null}
      {message ? <p className="mt-4 text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
    </section>
  );
}
