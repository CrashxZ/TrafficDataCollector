import { create } from "zustand";
import { FilterState, LayerToggles, ScoringWeights, SampleRecord } from "@/lib/types";

type LocalDataset = {
  name: string;
  samples: SampleRecord[];
};

type DashboardStore = {
  filters: FilterState;
  layerToggles: LayerToggles;
  scoringWeights: ScoringWeights;
  localDataset: LocalDataset | null;
  setFilters: (patch: Partial<FilterState>) => void;
  setLayerToggle: (key: keyof LayerToggles, value: boolean) => void;
  setScoringWeights: (patch: Partial<ScoringWeights>) => void;
  setLocalDataset: (dataset: LocalDataset) => void;
  clearLocalDataset: () => void;
};

export const useDashboardStore = create<DashboardStore>((set) => ({
  filters: {
    startDate: "",
    endDate: "",
    carrier: "all",
    networkType: "all",
    signalThreshold: "",
    sessionScope: "latest"
  },
  layerToggles: {
    rawSamples: true,
    signalHeatmap: true,
    densityHeatmap: false,
    hexGrid: true,
    candidates: true,
    routeTrace: true
  },
  scoringWeights: {
    incidentDensity: 0,
    trafficProxy: 0.25,
    coverageGap: 0.35,
    connectivityFeasibility: 0.25,
    intersectionImportance: 0.15
  },
  localDataset: null,
  setFilters: (patch) =>
    set((state) => ({
      filters: { ...state.filters, ...patch }
    })),
  setLayerToggle: (key, value) =>
    set((state) => ({
      layerToggles: { ...state.layerToggles, [key]: value }
    })),
  setScoringWeights: (patch) =>
    set((state) => ({
      scoringWeights: { ...state.scoringWeights, ...patch }
    })),
  setLocalDataset: (dataset) =>
    set(() => ({
      localDataset: dataset
    })),
  clearLocalDataset: () =>
    set(() => ({
      localDataset: null
    }))
}));
