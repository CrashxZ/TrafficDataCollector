import { FeatureCollection } from "geojson";
import { CandidateLocation, IngestStatus, SampleRecord, SummaryResponse } from "@/lib/types";

const baseLat = 41.8077;
const baseLon = -72.2522;
const carriers = ["AT&T", "Verizon", "T-Mobile"];
const networkTypes = ["LTE", "NR", "WCDMA"];

export const mockSamples: SampleRecord[] = Array.from({ length: 84 }).map((_, index) => {
  const carrierName = carriers[index % carriers.length];
  const networkType = networkTypes[index % networkTypes.length];
  const latitude = baseLat + Math.sin(index / 7) * 0.006 + index * 0.00002;
  const longitude = baseLon + Math.cos(index / 8) * 0.005 - index * 0.00001;
  const signalDbm = -78 - (index % 24);

  return {
    id: `sample-${index + 1}`,
    timestamp: new Date(Date.UTC(2026, 2, 12, 13, index % 60, 0)).toISOString(),
    latitude,
    longitude,
    gpsAccuracy: 4 + (index % 12),
    speed: index % 5 === 0 ? 8.6 : 1.8,
    heading: (index * 18) % 360,
    carrierName,
    networkType,
    rssi: signalDbm + 4,
    rsrp: signalDbm,
    rsrq: -8 - (index % 5),
    sinr: 18 - (index % 9),
    signalDbm,
    deviceId: "pixel-8-pro",
    collectorId: "researcher-01",
    sessionId: index < 42 ? "session-a" : "session-b"
  };
});

export const mockCandidates: CandidateLocation[] = [
  {
    id: "cand-1",
    latitude: 41.80875,
    longitude: -72.25291,
    score: 0.87,
    priorityRank: 1,
    explanation:
      "Persistent LTE-to-NR handoff instability near a busy campus crossing and low recent signal floor.",
    nearbyIntersectionName: "Hillside Rd & Alumni Dr",
    factors: {
      incidentDensity: 0,
      trafficProxy: 0.74,
      coverageGap: 0.92,
      connectivityFeasibility: 0.85,
      intersectionImportance: 0.81
    }
  },
  {
    id: "cand-2",
    latitude: 41.80682,
    longitude: -72.24966,
    score: 0.79,
    priorityRank: 2,
    explanation:
      "High sample density with several weak-signal pockets around an intersection with strong route visibility.",
    nearbyIntersectionName: "Storrs Rd & North Eagleville Rd",
    factors: {
      incidentDensity: 0,
      trafficProxy: 0.88,
      coverageGap: 0.71,
      connectivityFeasibility: 0.77,
      intersectionImportance: 0.69
    }
  },
  {
    id: "cand-3",
    latitude: 41.81014,
    longitude: -72.25536,
    score: 0.71,
    priorityRank: 3,
    explanation:
      "Moderate connectivity feasibility and a clear route-trace bend that makes line-of-sight siting plausible.",
    nearbyIntersectionName: "Glenbrook Rd & Bolton Rd",
    factors: {
      incidentDensity: 0,
      trafficProxy: 0.56,
      coverageGap: 0.68,
      connectivityFeasibility: 0.79,
      intersectionImportance: 0.62
    }
  }
];

export const mockSummary: SummaryResponse = {
  totalSamples: mockSamples.length,
  uniqueSessions: 2,
  averageSignalDbm: mockSamples.reduce((sum, sample) => sum + (sample.signalDbm ?? 0), 0) / mockSamples.length,
  highPriorityCandidates: 2,
  ltePercent: 34,
  nrPercent: 33,
  carrierBreakdown: {
    "AT&T": 28,
    Verizon: 28,
    "T-Mobile": 28
  },
  networkTypeBreakdown: {
    LTE: 28,
    NR: 28,
    WCDMA: 28
  },
  collectionVolumeByHour: Object.fromEntries(
    Array.from({ length: 24 }).map((_, hour) => [hour.toString().padStart(2, "0"), hour === 13 ? 42 : hour === 14 ? 42 : 0])
  )
};

export const mockIngestStatus: IngestStatus = {
  schemaVersion: "pilot-v0.1",
  lowAccuracyShare: 0.11,
  nullSignalShare: 0.04,
  duplicateShare: 0.0,
  missingGpsShare: 0.02,
  routeLabeledSessions: 2,
  exportReadySessions: 2,
  lastIngestAt: new Date(Date.UTC(2026, 2, 12, 15, 10, 0)).toISOString(),
  notes: "Mock fallback data loaded because the backend endpoint did not respond.",
  totalSamples: mockSamples.length,
  totalSessions: 2,
  carriers
};

export const mockHexGrid: FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { avg_signal_dbm: -93 },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-72.2555, 41.8098],
          [-72.2538, 41.8098],
          [-72.2531, 41.8083],
          [-72.2547, 41.8074],
          [-72.2561, 41.8082],
          [-72.2555, 41.8098]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { avg_signal_dbm: -108 },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-72.2518, 41.8089],
          [-72.2502, 41.8088],
          [-72.2495, 41.8072],
          [-72.2511, 41.8066],
          [-72.2524, 41.8073],
          [-72.2518, 41.8089]
        ]]
      }
    }
  ]
};
