from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import CandidateLocation, Sample, SurveySession
from app.query import SampleQueryParams
from app.schemas import SummaryOut
from app.services.filters import apply_sample_filters

router = APIRouter(prefix="/api/summary", tags=["summary"])


@router.get("", response_model=SummaryOut)
def summary(params: SampleQueryParams = Depends(), db: Session = Depends(get_db)) -> SummaryOut:
    filtered_samples = apply_sample_filters(select(Sample), params).subquery()

    total_samples = db.scalar(select(func.count()).select_from(filtered_samples)) or 0
    if params.session_id is not None:
        unique_sessions = 1 if total_samples else 0
    else:
        unique_sessions = db.scalar(select(func.count()).select_from(SurveySession)) or 0

    carriers = dict(
        db.execute(
            select(filtered_samples.c.carrier_name, func.count())
            .where(filtered_samples.c.carrier_name.is_not(None))
            .group_by(filtered_samples.c.carrier_name),
        ).all(),
    )
    network_types = dict(
        db.execute(
            select(filtered_samples.c.network_type, func.count())
            .where(filtered_samples.c.network_type.is_not(None))
            .group_by(filtered_samples.c.network_type),
        ).all(),
    )
    avg_by_carrier = {
        carrier: (round(avg_signal, 2) if avg_signal is not None else None)
        for carrier, avg_signal in db.execute(
            select(filtered_samples.c.carrier_name, func.avg(filtered_samples.c.signal_dbm))
            .where(filtered_samples.c.carrier_name.is_not(None))
            .group_by(filtered_samples.c.carrier_name),
        ).all()
    }
    five_g_count = sum(count for network, count in network_types.items() if network in {"NR", "5G"})
    lte_count = network_types.get("LTE", 0)
    lte_vs_5g_percent = {
        "lte": round((lte_count / total_samples) * 100, 2) if total_samples else 0.0,
        "5g": round((five_g_count / total_samples) * 100, 2) if total_samples else 0.0,
    }
    high_priority = db.scalar(select(func.count()).select_from(CandidateLocation).where(CandidateLocation.priority_rank <= 5)) or 0
    by_hour = {
        f"{int(hour):02d}": count
        for hour, count in db.execute(
            select(extract("hour", filtered_samples.c.collected_at), func.count())
            .group_by(extract("hour", filtered_samples.c.collected_at))
            .order_by(extract("hour", filtered_samples.c.collected_at)),
        ).all()
    }
    return SummaryOut(
        total_samples=total_samples,
        unique_survey_sessions=unique_sessions,
        carriers=carriers,
        network_types=network_types,
        average_signal_by_carrier=avg_by_carrier,
        lte_vs_5g_percent=lte_vs_5g_percent,
        high_priority_candidate_locations=high_priority,
        collection_volume_by_hour=by_hour,
    )
