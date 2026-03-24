"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchCandidates, fetchHexGrid, fetchIngestStatus, fetchSamplesGeoJson, fetchSessions, fetchSummary, geoJsonToSamples, importSamplesToDatabase, recomputeCandidates } from "@/lib/api";
import { ingestStatusFromSamples, samplesToGeoJson, summarizeSamples } from "@/lib/local-import";
import { CandidateLocation, DashboardGeoJson, IngestStatus, SampleRecord, ScoringWeights, SessionRecord, SummaryResponse } from "@/lib/types";
import { useDashboardStore } from "@/store/dashboard-store";

export type DashboardDataState = {
  loading: boolean;
  summary: SummaryResponse | null;
  candidates: CandidateLocation[];
  ingestStatus: IngestStatus | null;
  samplesGeoJson: DashboardGeoJson;
  filteredSamples: SampleRecord[];
  hexgrid: DashboardGeoJson;
  sessions: SessionRecord[];
  resolvedSessionId: string | null;
  recompute: (weights?: ScoringWeights) => Promise<void>;
  recomputing: boolean;
  importLocalDataset: () => Promise<{ sessionId: string | null; insertedSamples: number }>;
};

const emptyGeoJson: DashboardGeoJson = {
  type: "FeatureCollection",
  features: []
};

export function useDashboardData(): DashboardDataState {
  const filters = useDashboardStore((state) => state.filters);
  const scoringWeights = useDashboardStore((state) => state.scoringWeights);
  const localDataset = useDashboardStore((state) => state.localDataset);
  const clearLocalDataset = useDashboardStore((state) => state.clearLocalDataset);
  const setFilters = useDashboardStore((state) => state.setFilters);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [candidates, setCandidates] = useState<CandidateLocation[]>([]);
  const [ingestStatus, setIngestStatus] = useState<IngestStatus | null>(null);
  const [samplesGeoJson, setSamplesGeoJson] = useState<DashboardGeoJson>(emptyGeoJson);
  const [hexgrid, setHexgrid] = useState<DashboardGeoJson>(emptyGeoJson);

  const resolvedSessionId = useMemo(() => {
    if (filters.sessionScope === "all") return null;
    if (filters.sessionScope === "latest") return sessions[0]?.id ?? null;
    return filters.sessionScope || null;
  }, [filters.sessionScope, sessions]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      const [sessionData, summaryData, samplesData, hexgridData, candidateData, ingestData] = await Promise.all([
        fetchSessions(),
        fetchSummary(resolvedSessionId),
        fetchSamplesGeoJson(resolvedSessionId),
        fetchHexGrid(resolvedSessionId),
        fetchCandidates(),
        fetchIngestStatus(resolvedSessionId)
      ]);

      if (!mounted) return;
      setSessions(sessionData);
      setSummary(summaryData);
      setSamplesGeoJson(samplesData);
      setHexgrid(hexgridData);
      setCandidates(candidateData);
      setIngestStatus(ingestData);
      setLoading(false);
    }

    void load();

    return () => {
      mounted = false;
    };
  }, [resolvedSessionId]);

  const activeSamples = useMemo(
    () => (localDataset ? localDataset.samples : geoJsonToSamples(samplesGeoJson)),
    [localDataset, samplesGeoJson]
  );

  const filteredSamples = useMemo(() => {
    const samples = activeSamples;

    return samples.filter((sample) => {
      if (filters.carrier !== "all" && sample.carrierName !== filters.carrier) return false;
      if (filters.networkType !== "all" && sample.networkType !== filters.networkType) return false;
      if (filters.startDate && sample.timestamp < filters.startDate) return false;
      if (filters.endDate && sample.timestamp > `${filters.endDate}T23:59:59.999Z`) return false;
      if (filters.signalThreshold && (sample.signalDbm ?? -999) < Number(filters.signalThreshold)) return false;
      return true;
    });
  }, [activeSamples, filters]);

  const effectiveSummary = localDataset ? summarizeSamples(activeSamples) : summary;
  const effectiveIngestStatus = localDataset ? ingestStatusFromSamples(activeSamples, localDataset.name) : ingestStatus;
  const effectiveGeoJson = localDataset ? samplesToGeoJson(activeSamples) : samplesGeoJson;

  return {
    loading,
    summary: effectiveSummary,
    candidates,
    ingestStatus: effectiveIngestStatus,
    samplesGeoJson: effectiveGeoJson,
    filteredSamples,
    hexgrid,
    sessions,
    resolvedSessionId,
    recompute: async (weights: ScoringWeights = scoringWeights) => {
      setRecomputing(true);
      const nextCandidates = await recomputeCandidates(weights);
      setCandidates(nextCandidates);
      setRecomputing(false);
    },
    recomputing,
    importLocalDataset: async () => {
      if (!localDataset) {
        return { sessionId: null, insertedSamples: 0 };
      }
      const result = await importSamplesToDatabase(localDataset.name, localDataset.samples);
      const refreshedSessions = await fetchSessions();
      setSessions(refreshedSessions);
      if (result.sessionId != null) {
        setFilters({ sessionScope: result.sessionId });
      } else if (refreshedSessions[0]?.id) {
        setFilters({ sessionScope: refreshedSessions[0].id });
      }
      clearLocalDataset();
      return result;
    }
  };
}
