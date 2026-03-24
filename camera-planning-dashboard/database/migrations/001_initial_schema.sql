CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS survey_sessions (
    id UUID PRIMARY KEY,
    route_label VARCHAR(120),
    collector_id VARCHAR(80),
    device_id VARCHAR(120),
    device_model VARCHAR(120),
    app_version VARCHAR(50),
    note TEXT,
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS samples (
    id UUID PRIMARY KEY,
    session_id UUID REFERENCES survey_sessions(id) ON DELETE SET NULL,
    collected_at TIMESTAMPTZ NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    gps_accuracy DOUBLE PRECISION,
    speed_mps DOUBLE PRECISION,
    heading_deg DOUBLE PRECISION,
    carrier_name VARCHAR(120),
    network_type VARCHAR(50),
    radio_technology_raw VARCHAR(50),
    signal_dbm INTEGER,
    signal_asu INTEGER,
    signal_level_0_to_4 INTEGER,
    rssi DOUBLE PRECISION,
    rsrp DOUBLE PRECISION,
    rsrq DOUBLE PRECISION,
    sinr DOUBLE PRECISION,
    timing_advance INTEGER,
    pci INTEGER,
    arfcn INTEGER,
    nr_mode VARCHAR(16),
    is_nr_secondary_present BOOLEAN,
    device_id VARCHAR(120),
    collector_id VARCHAR(80),
    is_low_quality_gps BOOLEAN NOT NULL DEFAULT FALSE,
    geom geometry(Point, 4326)
);

CREATE INDEX IF NOT EXISTS ix_samples_collected_at ON samples (collected_at);
CREATE INDEX IF NOT EXISTS ix_samples_carrier_name ON samples (carrier_name);
CREATE INDEX IF NOT EXISTS ix_samples_network_type ON samples (network_type);
CREATE INDEX IF NOT EXISTS ix_samples_session_time ON samples (session_id, collected_at);
CREATE INDEX IF NOT EXISTS ix_samples_geom ON samples USING GIST (geom);

CREATE TABLE IF NOT EXISTS accidents (
    id UUID PRIMARY KEY,
    occurred_at TIMESTAMPTZ,
    severity VARCHAR(32),
    category VARCHAR(80),
    description TEXT,
    geom geometry(Point, 4326)
);

CREATE INDEX IF NOT EXISTS ix_accidents_geom ON accidents USING GIST (geom);

CREATE TABLE IF NOT EXISTS candidate_locations (
    id UUID PRIMARY KEY,
    nearby_intersection_name VARCHAR(160) NOT NULL,
    explanation TEXT,
    score DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    priority_rank INTEGER,
    base_intersection_score DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    metrics JSONB,
    geom geometry(Point, 4326)
);

CREATE INDEX IF NOT EXISTS ix_candidate_locations_geom ON candidate_locations USING GIST (geom);

CREATE TABLE IF NOT EXISTS scoring_configs (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    w_incident_density DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    w_traffic_proxy DOUBLE PRECISION NOT NULL DEFAULT 0.25,
    w_coverage_gap DOUBLE PRECISION NOT NULL DEFAULT 0.35,
    w_connectivity_feasibility DOUBLE PRECISION NOT NULL DEFAULT 0.25,
    w_intersection_importance DOUBLE PRECISION NOT NULL DEFAULT 0.15,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
