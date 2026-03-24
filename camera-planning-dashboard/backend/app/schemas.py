from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class SessionMetadataIn(BaseModel):
    id: UUID | None = None
    route_label: str | None = None
    collector_id: str | None = None
    device_id: str | None = None
    device_model: str | None = None
    app_version: str | None = None
    note: str | None = None
    started_at: datetime | None = None
    ended_at: datetime | None = None


class SampleIn(BaseModel):
    id: UUID | None = None
    session_id: UUID | None = None
    timestamp: datetime
    latitude: float | None = None
    longitude: float | None = None
    gps_accuracy: float | None = None
    speed: float | None = None
    heading: float | None = None
    carrier_name: str | None = None
    network_type: str | None = None
    radio_technology_raw: str | None = None
    signal_dbm: int | None = None
    signal_asu: int | None = None
    signal_level_0_to_4: int | None = None
    rssi: float | None = None
    rsrp: float | None = None
    rsrq: float | None = None
    sinr: float | None = None
    timing_advance: int | None = None
    pci: int | None = None
    arfcn: int | None = None
    nr_mode: str | None = None
    is_nr_secondary_present: bool | None = None
    device_id: str | None = None
    collector_id: str | None = None


class SampleBatchIn(BaseModel):
    session: SessionMetadataIn | None = None
    samples: list[SampleIn] = Field(default_factory=list)


class SampleOut(BaseModel):
    id: UUID
    session_id: UUID | None
    timestamp: datetime
    latitude: float | None
    longitude: float | None
    gps_accuracy: float | None
    speed: float | None
    heading: float | None
    carrier_name: str | None
    network_type: str | None
    signal_dbm: int | None
    rssi: float | None
    rsrp: float | None
    rsrq: float | None
    sinr: float | None
    timing_advance: int | None = None
    pci: int | None = None
    arfcn: int | None = None
    nr_mode: str | None = None
    is_nr_secondary_present: bool | None = None
    device_id: str | None
    collector_id: str | None


class BoundsOut(BaseModel):
    min_lat: float | None
    min_lon: float | None
    max_lat: float | None
    max_lon: float | None


class IngestStatusOut(BaseModel):
    total_samples: int
    total_sessions: int
    latest_sample_at: datetime | None
    carriers: list[str]
    bounds: BoundsOut
    schema_version: str = "sample-only-v1"
    low_accuracy_share: float = 0.0
    null_signal_share: float = 0.0
    duplicate_share: float = 0.0
    missing_gps_share: float = 0.0
    route_labeled_sessions: int = 0
    export_ready_sessions: int = 0
    notes: str = "Crash-data fields remain deferred; dashboard currently runs in sample-only planning mode."


class ScoringConfigIn(BaseModel):
    name: str = "custom"
    w_incident_density: float = 0.0
    w_traffic_proxy: float = 0.25
    w_coverage_gap: float = 0.35
    w_connectivity_feasibility: float = 0.25
    w_intersection_importance: float = 0.15


class CandidateOut(BaseModel):
    id: UUID
    latitude: float
    longitude: float
    score: float
    priority_rank: int | None
    explanation: str | None
    nearby_intersection_name: str
    metrics: dict | None = None


class SummaryOut(BaseModel):
    total_samples: int
    unique_survey_sessions: int
    carriers: dict[str, int]
    network_types: dict[str, int]
    average_signal_by_carrier: dict[str, float | None]
    lte_vs_5g_percent: dict[str, float]
    high_priority_candidate_locations: int
    collection_volume_by_hour: dict[str, int]


class SessionOut(BaseModel):
    id: UUID
    route_label: str | None
    collector_id: str | None
    device_id: str | None
    started_at: datetime
    ended_at: datetime | None
    sample_count: int
