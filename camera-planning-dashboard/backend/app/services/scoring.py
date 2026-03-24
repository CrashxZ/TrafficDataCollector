from __future__ import annotations

from uuid import UUID

from geoalchemy2 import Geography
from geoalchemy2.functions import ST_DWithin
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import CandidateLocation, Sample, ScoringConfig


def get_active_scoring_config(db: Session) -> ScoringConfig:
    config = db.scalar(
        select(ScoringConfig).where(ScoringConfig.is_active.is_(True)).order_by(ScoringConfig.created_at.desc()),
    )
    if config:
        return config

    config = ScoringConfig(name="default")
    db.add(config)
    db.flush()
    return config


def recompute_candidate_scores(db: Session, config: ScoringConfig) -> list[CandidateLocation]:
    candidates = db.scalars(select(CandidateLocation).order_by(CandidateLocation.nearby_intersection_name)).all()
    sample_count_global = db.scalar(select(func.count()).select_from(Sample)) or 0

    for candidate in candidates:
        nearby = db.execute(
            select(
                func.count(Sample.id).label("sample_count"),
                func.avg(Sample.signal_dbm).label("avg_signal"),
                func.min(Sample.signal_dbm).label("worst_signal"),
                func.avg(Sample.speed_mps).label("avg_speed"),
                func.sum(case((Sample.signal_dbm <= -110, 1), else_=0)).label("poor_signal_count"),
            ).where(
                ST_DWithin(
                    Sample.geom.cast(Geography),
                    candidate.geom.cast(Geography),
                    120,
                ),
            ),
        ).one()

        nearby_sample_count = int(nearby.sample_count or 0)
        avg_signal = float(nearby.avg_signal or -120.0)
        worst_signal = float(nearby.worst_signal or -120.0)
        avg_speed = float(nearby.avg_speed or 0.0)
        poor_signal_count = int(nearby.poor_signal_count or 0)

        traffic_proxy = min(1.0, nearby_sample_count / max(25.0, sample_count_global / 15.0 if sample_count_global else 25.0))
        coverage_gap = min(1.0, max(0.0, (-95.0 - avg_signal) / 25.0) + (poor_signal_count / max(nearby_sample_count, 1)) * 0.4)
        connectivity_feasibility = min(1.0, max(0.0, (avg_signal + 125.0) / 35.0))
        intersection_importance = min(1.0, max(0.0, candidate.base_intersection_score))
        incident_density = 0.0

        score = (
            config.w_incident_density * incident_density
            + config.w_traffic_proxy * traffic_proxy
            + config.w_coverage_gap * coverage_gap
            + config.w_connectivity_feasibility * connectivity_feasibility
            + config.w_intersection_importance * intersection_importance
        )

        candidate.score = round(score, 4)
        candidate.metrics = {
            "incident_density": round(incident_density, 4),
            "traffic_proxy": round(traffic_proxy, 4),
            "coverage_gap": round(coverage_gap, 4),
            "connectivity_feasibility": round(connectivity_feasibility, 4),
            "intersection_importance": round(intersection_importance, 4),
            "nearby_sample_count": nearby_sample_count,
            "average_signal_dbm": round(avg_signal, 1),
            "worst_signal_dbm": round(worst_signal, 1),
            "average_speed_mps": round(avg_speed, 2),
            "active_config_id": str(config.id),
        }
        candidate.explanation = (
            f"{candidate.nearby_intersection_name}: coverage gap {coverage_gap:.2f}, "
            f"connectivity feasibility {connectivity_feasibility:.2f}, traffic proxy {traffic_proxy:.2f}."
        )

    ranked = sorted(candidates, key=lambda item: item.score, reverse=True)
    for index, candidate in enumerate(ranked, start=1):
        candidate.priority_rank = index

    db.flush()
    return ranked


def serialize_candidate(candidate: CandidateLocation) -> dict:
    return {
        "id": candidate.id,
        "latitude": float(db_value_from_wkt(candidate.geom, index=1)),
        "longitude": float(db_value_from_wkt(candidate.geom, index=0)),
        "score": round(candidate.score, 4),
        "priority_rank": candidate.priority_rank,
        "explanation": candidate.explanation,
        "nearby_intersection_name": candidate.nearby_intersection_name,
        "metrics": candidate.metrics,
    }


def db_value_from_wkt(wkt: str | None, index: int) -> float:
    if not wkt:
        return 0.0
    raw = wkt.replace("POINT(", "").replace(")", "").split()
    return float(raw[index])
