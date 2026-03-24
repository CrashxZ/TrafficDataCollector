from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Sample, SurveySession
from app.query import SampleQueryParams
from app.schemas import BoundsOut, IngestStatusOut
from app.services.filters import apply_sample_filters

router = APIRouter(prefix="/api/ingest", tags=["ingest"])


@router.get("/status", response_model=IngestStatusOut)
def ingest_status(params: SampleQueryParams = Depends(), db: Session = Depends(get_db)) -> IngestStatusOut:
    filtered_samples = apply_sample_filters(select(Sample), params).subquery()
    total_samples = db.scalar(select(func.count()).select_from(filtered_samples)) or 0
    total_sessions = 1 if params.session_id is not None and total_samples else (db.scalar(select(func.count()).select_from(SurveySession)) or 0)
    latest_sample_at = db.scalar(select(func.max(filtered_samples.c.collected_at)))
    carriers = [
        carrier
        for carrier, in db.execute(
            select(filtered_samples.c.carrier_name)
            .where(filtered_samples.c.carrier_name.is_not(None))
            .distinct()
            .order_by(filtered_samples.c.carrier_name),
        ).all()
    ]
    bounds = db.execute(
        select(
            func.min(filtered_samples.c.latitude),
            func.min(filtered_samples.c.longitude),
            func.max(filtered_samples.c.latitude),
            func.max(filtered_samples.c.longitude),
        ),
    ).one()
    low_accuracy_samples = db.scalar(select(func.count()).select_from(filtered_samples).where(filtered_samples.c.is_low_quality_gps.is_(True))) or 0
    missing_gps_samples = db.scalar(
        select(func.count()).select_from(filtered_samples).where((filtered_samples.c.latitude.is_(None)) | (filtered_samples.c.longitude.is_(None))),
    ) or 0
    null_signal_samples = db.scalar(
        select(func.count()).select_from(filtered_samples).where(
            filtered_samples.c.signal_dbm.is_(None) & filtered_samples.c.rsrp.is_(None) & filtered_samples.c.rssi.is_(None)
        ),
    ) or 0
    route_labeled_sessions = db.scalar(
        select(func.count()).select_from(SurveySession).where(
            SurveySession.route_label.is_not(None) if params.session_id is None else SurveySession.id == params.session_id
        ),
    ) or 0
    return IngestStatusOut(
        total_samples=total_samples,
        total_sessions=total_sessions,
        latest_sample_at=latest_sample_at,
        carriers=carriers,
        bounds=BoundsOut(
            min_lat=bounds[0],
            min_lon=bounds[1],
            max_lat=bounds[2],
            max_lon=bounds[3],
        ),
        low_accuracy_share=(low_accuracy_samples / total_samples) if total_samples else 0.0,
        null_signal_share=(null_signal_samples / total_samples) if total_samples else 0.0,
        duplicate_share=0.0,
        missing_gps_share=(missing_gps_samples / total_samples) if total_samples else 0.0,
        route_labeled_sessions=route_labeled_sessions,
        export_ready_sessions=total_sessions,
    )
