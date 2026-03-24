import { DashboardGeoJson, CandidateLocation, IngestStatus, SampleRecord, ScoringWeights, SessionRecord, SummaryResponse } from "@/lib/types";
import { mockCandidates, mockHexGrid, mockIngestStatus, mockSamples, mockSummary } from "@/lib/mock-data";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/backend-api";

async function getJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        Accept: "application/json"
      },
      cache: "no-store"
    });

    if (!response.ok) {
      return fallback;
    }

    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

function withQuery(path: string, params: Record<string, string | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== "") {
      search.set(key, value);
    }
  });
  const suffix = search.toString();
  return suffix ? `${path}?${suffix}` : path;
}

export async function fetchSummary(sessionId?: string | null): Promise<SummaryResponse> {
  const raw = await getJson<Record<string, unknown>>(withQuery("/api/summary", { session_id: sessionId }), {});
  if (!Object.keys(raw).length) {
    return mockSummary;
  }
  const averages = raw.average_signal_by_carrier as Record<string, number | null> | undefined;
  const values = Object.values(averages ?? {}).filter((value): value is number => typeof value === "number");
  return {
    totalSamples: Number(raw.total_samples ?? 0),
    uniqueSessions: Number(raw.unique_survey_sessions ?? 0),
    averageSignalDbm: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null,
    highPriorityCandidates: Number(raw.high_priority_candidate_locations ?? 0),
    ltePercent: Number((raw.lte_vs_5g_percent as Record<string, unknown> | undefined)?.lte ?? 0),
    nrPercent: Number((raw.lte_vs_5g_percent as Record<string, unknown> | undefined)?.["5g"] ?? 0),
    carrierBreakdown: (raw.carriers as Record<string, number>) ?? {},
    networkTypeBreakdown: (raw.network_types as Record<string, number>) ?? {},
    collectionVolumeByHour: (raw.collection_volume_by_hour as Record<string, number>) ?? {}
  };
}

export async function fetchSamplesGeoJson(sessionId?: string | null): Promise<DashboardGeoJson> {
  return getJson(withQuery("/api/samples/geojson", { session_id: sessionId }), {
    type: "FeatureCollection",
    features: mockSamples.map((sample) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [sample.longitude, sample.latitude]
      },
      properties: sample
    }))
  });
}

export async function fetchHexGrid(sessionId?: string | null): Promise<DashboardGeoJson> {
  return getJson(withQuery("/api/aggregations/hexgrid", { session_id: sessionId }), mockHexGrid);
}

export async function fetchCandidates(): Promise<CandidateLocation[]> {
  const raw = await getJson<Array<Record<string, unknown>>>("/api/candidates", []);
  if (!raw.length) {
    return mockCandidates;
  }
  return raw.map((candidate) => {
    const metrics = (candidate.metrics as Record<string, number | undefined> | undefined) ?? {};
    return {
      id: String(candidate.id),
      latitude: Number(candidate.latitude),
      longitude: Number(candidate.longitude),
      score: Number(candidate.score ?? 0),
      priorityRank: Number(candidate.priority_rank ?? 0),
      explanation: String(candidate.explanation ?? ""),
      nearbyIntersectionName: String(candidate.nearby_intersection_name ?? "Unknown location"),
      factors: {
        incidentDensity: Number(metrics.incident_density ?? 0),
        trafficProxy: Number(metrics.traffic_proxy ?? 0),
        coverageGap: Number(metrics.coverage_gap ?? 0),
        connectivityFeasibility: Number(metrics.connectivity_feasibility ?? 0),
        intersectionImportance: Number(metrics.intersection_importance ?? 0),
        nearbySampleCount: Number(metrics.nearby_sample_count ?? 0),
        averageSignalDbm: Number(metrics.average_signal_dbm ?? 0),
        worstSignalDbm: Number(metrics.worst_signal_dbm ?? 0)
      }
    };
  });
}

export async function fetchIngestStatus(sessionId?: string | null): Promise<IngestStatus> {
  const raw = await getJson<Record<string, unknown>>(withQuery("/api/ingest/status", { session_id: sessionId }), {});
  if (!Object.keys(raw).length) {
    return mockIngestStatus;
  }
  return {
    schemaVersion: String(raw.schema_version ?? "sample-only-v1"),
    lowAccuracyShare: Number(raw.low_accuracy_share ?? 0),
    nullSignalShare: Number(raw.null_signal_share ?? 0),
    duplicateShare: Number(raw.duplicate_share ?? 0),
    missingGpsShare: Number(raw.missing_gps_share ?? 0),
    routeLabeledSessions: Number(raw.route_labeled_sessions ?? 0),
    exportReadySessions: Number(raw.export_ready_sessions ?? 0),
    lastIngestAt: String(raw.latest_sample_at ?? ""),
    notes: String(raw.notes ?? ""),
    totalSamples: Number(raw.total_samples ?? 0),
    totalSessions: Number(raw.total_sessions ?? 0),
    carriers: Array.isArray(raw.carriers) ? raw.carriers.map(String) : []
  };
}

export async function fetchSessions(): Promise<SessionRecord[]> {
  const raw = await getJson<Array<Record<string, unknown>>>("/api/sessions", []);
  return raw.map((session) => ({
    id: String(session.id),
    routeLabel: session.route_label == null ? null : String(session.route_label),
    collectorId: session.collector_id == null ? null : String(session.collector_id),
    deviceId: session.device_id == null ? null : String(session.device_id),
    startedAt: String(session.started_at),
    endedAt: session.ended_at == null ? null : String(session.ended_at),
    sampleCount: Number(session.sample_count ?? 0)
  }));
}

export async function recomputeCandidates(weights: ScoringWeights): Promise<CandidateLocation[]> {
  const response = await fetch(`${API_BASE}/api/candidates/recompute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      name: "ui-config",
      w_incident_density: weights.incidentDensity,
      w_traffic_proxy: weights.trafficProxy,
      w_coverage_gap: weights.coverageGap,
      w_connectivity_feasibility: weights.connectivityFeasibility,
      w_intersection_importance: weights.intersectionImportance
    })
  });
  if (!response.ok) {
    return mockCandidates;
  }
  const raw = (await response.json()) as Array<Record<string, unknown>>;
  return raw.map((candidate) => {
    const metrics = (candidate.metrics as Record<string, number | undefined> | undefined) ?? {};
    return {
      id: String(candidate.id),
      latitude: Number(candidate.latitude),
      longitude: Number(candidate.longitude),
      score: Number(candidate.score ?? 0),
      priorityRank: Number(candidate.priority_rank ?? 0),
      explanation: String(candidate.explanation ?? ""),
      nearbyIntersectionName: String(candidate.nearby_intersection_name ?? "Unknown location"),
      factors: {
        incidentDensity: Number(metrics.incident_density ?? 0),
        trafficProxy: Number(metrics.traffic_proxy ?? 0),
        coverageGap: Number(metrics.coverage_gap ?? 0),
        connectivityFeasibility: Number(metrics.connectivity_feasibility ?? 0),
        intersectionImportance: Number(metrics.intersection_importance ?? 0),
        nearbySampleCount: Number(metrics.nearby_sample_count ?? 0),
        averageSignalDbm: Number(metrics.average_signal_dbm ?? 0),
        worstSignalDbm: Number(metrics.worst_signal_dbm ?? 0)
      }
    };
  });
}

export async function importSamplesToDatabase(datasetName: string, samples: SampleRecord[]): Promise<{ sessionId: string | null; insertedSamples: number }> {
  if (!samples.length) {
    return { sessionId: null, insertedSamples: 0 };
  }
  const sorted = [...samples].sort((left, right) => left.timestamp.localeCompare(right.timestamp));
  const sessionId = sorted[0].sessionId && /^[0-9a-fA-F-]{36}$/.test(sorted[0].sessionId) ? sorted[0].sessionId : undefined;
  const response = await fetch(`${API_BASE}/api/samples`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      session: {
        id: sessionId,
        route_label: datasetName.replace(/\.[^.]+$/, ""),
        collector_id: sorted[0].collectorId,
        device_id: sorted[0].deviceId,
        device_model: sorted[0].deviceId,
        note: `Imported from ${datasetName}`,
        started_at: sorted[0].timestamp,
        ended_at: sorted[sorted.length - 1].timestamp
      },
      samples: sorted.map((sample) => ({
        session_id: sessionId,
        timestamp: sample.timestamp,
        latitude: sample.latitude,
        longitude: sample.longitude,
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
      }))
    })
  });
  if (!response.ok) {
    throw new Error("Database import failed");
  }
  const payload = (await response.json()) as { session_id?: string | null; inserted_samples?: number };
  return {
    sessionId: payload.session_id ?? null,
    insertedSamples: Number(payload.inserted_samples ?? 0)
  };
}

export function geoJsonToSamples(collection: DashboardGeoJson): SampleRecord[] {
  return collection.features
    .filter(
      (
        feature
      ): feature is typeof feature & {
        geometry: { type: "Point"; coordinates: [number, number] };
      } => feature.geometry?.type === "Point"
    )
    .map((feature, index) => {
      const properties = feature.properties ?? {};
      const coordinates = feature.geometry.coordinates;
      return {
        id: String(properties.id ?? `feature-${index + 1}`),
        timestamp: String(properties.timestamp ?? properties.sample_time_utc ?? new Date().toISOString()),
        latitude: coordinates[1],
        longitude: coordinates[0],
        gpsAccuracy: Number(properties.gps_accuracy ?? properties.horizontal_accuracy_m ?? 10),
        speed: Number(properties.speed ?? properties.speed_mps ?? 0),
        heading: Number(properties.heading ?? properties.heading_deg ?? 0),
        carrierName: String(properties.carrier_name ?? properties.carrierName ?? "Unknown"),
        networkType: String(properties.network_type ?? properties.network_generation ?? "UNKNOWN"),
        rssi: numberOrNull(properties.rssi),
        rsrp: numberOrNull(properties.rsrp ?? properties.signal_dbm),
        rsrq: numberOrNull(properties.rsrq),
        sinr: numberOrNull(properties.sinr),
        timingAdvance: numberOrNull(properties.timing_advance),
        pci: numberOrNull(properties.pci),
        arfcn: numberOrNull(properties.arfcn),
        nrMode: valueOrNull(properties.nr_mode),
        isNrSecondaryPresent: booleanOrNull(properties.is_nr_secondary_present),
        signalDbm: numberOrNull(properties.signal_dbm ?? properties.rsrp ?? properties.rssi),
        deviceId: valueOrNull(properties.device_id ?? properties.device_model),
        collectorId: valueOrNull(properties.collector_id),
        sessionId: valueOrNull(properties.session_id)
      };
    });
}

function numberOrNull(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function valueOrNull(value: unknown) {
  return value == null || value === "" ? null : String(value);
}

function booleanOrNull(value: unknown) {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes"].includes(normalized)) return true;
  if (["false", "0", "no"].includes(normalized)) return false;
  return null;
}
