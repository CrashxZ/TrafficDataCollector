import { FeatureCollection, Geometry } from "geojson";

export type SampleRecord = {
  id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  gpsAccuracy: number;
  speed?: number | null;
  heading?: number | null;
  carrierName: string;
  networkType: string;
  rssi?: number | null;
  rsrp?: number | null;
  rsrq?: number | null;
  sinr?: number | null;
  timingAdvance?: number | null;
  pci?: number | null;
  arfcn?: number | null;
  nrMode?: string | null;
  isNrSecondaryPresent?: boolean | null;
  signalDbm?: number | null;
  deviceId?: string | null;
  collectorId?: string | null;
  sessionId?: string | null;
};

export type CandidateLocation = {
  id: string;
  latitude: number;
  longitude: number;
  score: number;
  priorityRank: number;
  explanation: string;
  nearbyIntersectionName: string;
  factors: {
    incidentDensity: number;
    trafficProxy: number;
    coverageGap: number;
    connectivityFeasibility: number;
    intersectionImportance: number;
    nearbySampleCount?: number;
    averageSignalDbm?: number;
    worstSignalDbm?: number;
  };
};

export type SummaryResponse = {
  totalSamples: number;
  uniqueSessions: number;
  averageSignalDbm: number | null;
  highPriorityCandidates: number;
  ltePercent: number;
  nrPercent: number;
  carrierBreakdown: Record<string, number>;
  networkTypeBreakdown: Record<string, number>;
  collectionVolumeByHour: Record<string, number>;
};

export type IngestStatus = {
  schemaVersion: string;
  lowAccuracyShare: number;
  nullSignalShare: number;
  duplicateShare: number;
  missingGpsShare: number;
  routeLabeledSessions: number;
  exportReadySessions: number;
  lastIngestAt: string;
  notes: string;
  totalSamples: number;
  totalSessions: number;
  carriers: string[];
};

export type DashboardGeoJson = FeatureCollection<Geometry, Record<string, unknown> | null>;

export type FilterState = {
  startDate: string;
  endDate: string;
  carrier: string;
  networkType: string;
  signalThreshold: string;
  sessionScope: string;
};

export type ScoringWeights = {
  incidentDensity: number;
  trafficProxy: number;
  coverageGap: number;
  connectivityFeasibility: number;
  intersectionImportance: number;
};

export type LayerToggles = {
  rawSamples: boolean;
  signalHeatmap: boolean;
  densityHeatmap: boolean;
  hexGrid: boolean;
  candidates: boolean;
  routeTrace: boolean;
};

export type SessionRecord = {
  id: string;
  routeLabel: string | null;
  collectorId: string | null;
  deviceId: string | null;
  startedAt: string;
  endedAt: string | null;
  sampleCount: number;
};
