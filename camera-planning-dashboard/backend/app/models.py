import uuid
from datetime import datetime

from geoalchemy2 import Geometry
from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class SurveySession(Base):
    __tablename__ = "survey_sessions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    route_label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    collector_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    device_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    device_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    app_version: Mapped[str | None] = mapped_column(String(50), nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    samples: Mapped[list["Sample"]] = relationship(back_populates="session")


class Sample(Base):
    __tablename__ = "samples"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("survey_sessions.id", ondelete="SET NULL"),
        nullable=True,
    )
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    gps_accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    speed_mps: Mapped[float | None] = mapped_column(Float, nullable=True)
    heading_deg: Mapped[float | None] = mapped_column(Float, nullable=True)
    carrier_name: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    network_type: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    radio_technology_raw: Mapped[str | None] = mapped_column(String(50), nullable=True)
    signal_dbm: Mapped[int | None] = mapped_column(Integer, nullable=True)
    signal_asu: Mapped[int | None] = mapped_column(Integer, nullable=True)
    signal_level_0_to_4: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rssi: Mapped[float | None] = mapped_column(Float, nullable=True)
    rsrp: Mapped[float | None] = mapped_column(Float, nullable=True)
    rsrq: Mapped[float | None] = mapped_column(Float, nullable=True)
    sinr: Mapped[float | None] = mapped_column(Float, nullable=True)
    timing_advance: Mapped[int | None] = mapped_column(Integer, nullable=True)
    pci: Mapped[int | None] = mapped_column(Integer, nullable=True)
    arfcn: Mapped[int | None] = mapped_column(Integer, nullable=True)
    nr_mode: Mapped[str | None] = mapped_column(String(16), nullable=True)
    is_nr_secondary_present: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    device_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    collector_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    is_low_quality_gps: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    geom: Mapped[str | None] = mapped_column(Geometry("POINT", srid=4326, spatial_index=True), nullable=True)

    session: Mapped[SurveySession | None] = relationship(back_populates="samples")

    __table_args__ = (
        Index("ix_samples_session_time", "session_id", "collected_at"),
    )


class AccidentIncident(Base):
    __tablename__ = "accidents"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    occurred_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    severity: Mapped[str | None] = mapped_column(String(32), nullable=True)
    category: Mapped[str | None] = mapped_column(String(80), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    geom: Mapped[str | None] = mapped_column(Geometry("POINT", srid=4326, spatial_index=True), nullable=True)


class CandidateLocation(Base):
    __tablename__ = "candidate_locations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nearby_intersection_name: Mapped[str] = mapped_column(String(160), nullable=False)
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    priority_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    base_intersection_score: Mapped[float] = mapped_column(Float, default=0.5, nullable=False)
    metrics: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    geom: Mapped[str | None] = mapped_column(Geometry("POINT", srid=4326, spatial_index=True), nullable=True)


class ScoringConfig(Base):
    __tablename__ = "scoring_configs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    w_incident_density: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    w_traffic_proxy: Mapped[float] = mapped_column(Float, default=0.25, nullable=False)
    w_coverage_gap: Mapped[float] = mapped_column(Float, default=0.35, nullable=False)
    w_connectivity_feasibility: Mapped[float] = mapped_column(Float, default=0.25, nullable=False)
    w_intersection_importance: Mapped[float] = mapped_column(Float, default=0.15, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
