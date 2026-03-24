import { DashboardGeoJson, IngestStatus, SampleRecord, SummaryResponse } from "@/lib/types";

export function parseCollectorFile(name: string, text: string): SampleRecord[] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv")) {
    return parseCsv(text);
  }
  if (lower.endsWith(".geojson")) {
    return parseGeoJson(text);
  }
  if (lower.endsWith(".json")) {
    return parseJson(text);
  }
  throw new Error("Unsupported file format. Use CSV, GeoJSON, or JSON.");
}

export function samplesToGeoJson(samples: SampleRecord[]): DashboardGeoJson {
  return {
    type: "FeatureCollection",
    features: samples.map((sample) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [sample.longitude, sample.latitude]
      },
      properties: {
        id: sample.id,
        session_id: sample.sessionId,
        timestamp: sample.timestamp,
        gps_accuracy: sample.gpsAccuracy,
        speed: sample.speed,
        heading: sample.heading,
        carrier_name: sample.carrierName,
        network_type: sample.networkType,
        signal_dbm: sample.signalDbm,
        rssi: sample.rssi,
        rsrp: sample.rsrp,
        rsrq: sample.rsrq,
        sinr: sample.sinr,
        timing_advance: sample.timingAdvance,
        pci: sample.pci,
        arfcn: sample.arfcn,
        nr_mode: sample.nrMode,
        is_nr_secondary_present: sample.isNrSecondaryPresent,
        device_id: sample.deviceId,
        collector_id: sample.collectorId
      }
    }))
  };
}

export function summarizeSamples(samples: SampleRecord[]): SummaryResponse {
  const carrierBreakdown = countBy(samples, (sample) => sample.carrierName || "Unknown");
  const networkTypeBreakdown = countBy(samples, (sample) => sample.networkType || "UNKNOWN");
  const signalValues = samples.map((sample) => sample.signalDbm).filter((value): value is number => value != null);
  const lte = networkTypeBreakdown.LTE ?? 0;
  const nr = (networkTypeBreakdown.NR ?? 0) + (networkTypeBreakdown["5G"] ?? 0);
  const sessionCount = new Set(samples.map((sample) => sample.sessionId).filter(Boolean)).size;

  return {
    totalSamples: samples.length,
    uniqueSessions: sessionCount,
    averageSignalDbm: signalValues.length ? signalValues.reduce((sum, value) => sum + value, 0) / signalValues.length : null,
    highPriorityCandidates: 0,
    ltePercent: samples.length ? (lte / samples.length) * 100 : 0,
    nrPercent: samples.length ? (nr / samples.length) * 100 : 0,
    carrierBreakdown,
    networkTypeBreakdown,
    collectionVolumeByHour: countBy(samples, (sample) => new Date(sample.timestamp).getUTCHours().toString().padStart(2, "0"))
  };
}

export function ingestStatusFromSamples(samples: SampleRecord[], datasetName: string): IngestStatus {
  const total = samples.length;
  const lowAccuracy = samples.filter((sample) => sample.gpsAccuracy > 30).length;
  const missingGps = samples.filter((sample) => !Number.isFinite(sample.latitude) || !Number.isFinite(sample.longitude)).length;
  const nullSignal = samples.filter(
    (sample) => sample.signalDbm == null && sample.rssi == null && sample.rsrp == null
  ).length;
  const uniqueTimestamps = new Set(samples.map((sample) => `${sample.sessionId ?? "none"}:${sample.timestamp}`));
  const carriers = Array.from(new Set(samples.map((sample) => sample.carrierName).filter(Boolean))).sort();

  return {
    schemaVersion: "local-file-v1",
    lowAccuracyShare: total ? lowAccuracy / total : 0,
    nullSignalShare: total ? nullSignal / total : 0,
    duplicateShare: total ? 1 - uniqueTimestamps.size / total : 0,
    missingGpsShare: total ? missingGps / total : 0,
    routeLabeledSessions: new Set(samples.map((sample) => sample.sessionId).filter(Boolean)).size,
    exportReadySessions: new Set(samples.map((sample) => sample.sessionId).filter(Boolean)).size,
    lastIngestAt: samples.map((sample) => sample.timestamp).sort().at(-1) ?? "",
    notes: `Loaded locally from ${datasetName}. Data stays in the browser until you explicitly ingest it server-side.`,
    totalSamples: total,
    totalSessions: new Set(samples.map((sample) => sample.sessionId).filter(Boolean)).size,
    carriers
  };
}

function parseCsv(text: string): SampleRecord[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line, index) => {
    const values = parseCsvLine(line);
    const row = Object.fromEntries(header.map((key, columnIndex) => [key, values[columnIndex] ?? ""]));
    return normalizeSampleRow(row, index);
  });
}

function parseGeoJson(text: string): SampleRecord[] {
  const payload = JSON.parse(text) as DashboardGeoJson;
  return payload.features
    .filter(
      (
        feature
      ): feature is typeof feature & {
        geometry: { type: "Point"; coordinates: [number, number] };
        properties: Record<string, unknown> | null;
      } => feature.geometry?.type === "Point"
    )
    .map((feature, index) =>
      normalizeSampleRow(
        {
          ...(feature.properties ?? {}),
          latitude: feature.geometry.coordinates[1],
          longitude: feature.geometry.coordinates[0]
        },
        index
      )
    );
}

function parseJson(text: string): SampleRecord[] {
  const payload = JSON.parse(text) as { samples?: Array<Record<string, unknown>> };
  return (payload.samples ?? []).map((row, index) => normalizeSampleRow(row, index));
}

function normalizeSampleRow(row: Record<string, unknown>, index: number): SampleRecord {
  return {
    id: String(row.id ?? `local-${index + 1}`),
    timestamp: String(row.sample_time_utc ?? row.timestamp ?? new Date().toISOString()),
    latitude: numberValue(row.latitude) ?? 0,
    longitude: numberValue(row.longitude) ?? 0,
    gpsAccuracy: numberValue(row.horizontal_accuracy_m ?? row.gps_accuracy) ?? 999,
    speed: numberValue(row.speed_mps ?? row.speed),
    heading: numberValue(row.heading_deg ?? row.heading),
    carrierName: String(row.carrier_name ?? row.carrierName ?? "Unknown"),
    networkType: String(row.network_generation ?? row.network_type ?? "UNKNOWN"),
    rssi: numberValue(row.rssi),
    rsrp: numberValue(row.rsrp ?? row.signal_dbm),
    rsrq: numberValue(row.rsrq),
    sinr: numberValue(row.sinr),
    timingAdvance: numberValue(row.timing_advance),
    pci: numberValue(row.pci),
    arfcn: numberValue(row.arfcn),
    nrMode: stringValue(row.nr_mode),
    isNrSecondaryPresent: booleanValue(row.is_nr_secondary_present),
    signalDbm: numberValue(row.signal_dbm ?? row.rsrp ?? row.rssi),
    deviceId: stringValue(row.device_id ?? row.device_model),
    collectorId: stringValue(row.collector_id),
    sessionId: stringValue(row.session_id)
  };
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      index += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }
    current += char;
  }

  values.push(current);
  return values;
}

function countBy<T>(items: T[], keyFn: (item: T) => string): Record<string, number> {
  return items.reduce<Record<string, number>>((accumulator, item) => {
    const key = keyFn(item);
    accumulator[key] = (accumulator[key] ?? 0) + 1;
    return accumulator;
  }, {});
}

function numberValue(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringValue(value: unknown): string | null {
  if (value == null || value === "") return null;
  return String(value);
}

function booleanValue(value: unknown): boolean | null {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes"].includes(normalized)) return true;
  if (["false", "0", "no"].includes(normalized)) return false;
  return null;
}
