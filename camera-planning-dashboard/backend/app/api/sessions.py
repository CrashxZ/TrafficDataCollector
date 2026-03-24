from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Sample, SurveySession
from app.schemas import SessionOut

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("", response_model=list[SessionOut])
def list_sessions(db: Session = Depends(get_db)) -> list[SessionOut]:
    rows = db.execute(
        select(
            SurveySession.id,
            SurveySession.route_label,
            SurveySession.collector_id,
            SurveySession.device_id,
            SurveySession.started_at,
            SurveySession.ended_at,
            func.count(Sample.id).label("sample_count"),
        )
        .outerjoin(Sample, Sample.session_id == SurveySession.id)
        .group_by(
            SurveySession.id,
            SurveySession.route_label,
            SurveySession.collector_id,
            SurveySession.device_id,
            SurveySession.started_at,
            SurveySession.ended_at,
        )
        .order_by(SurveySession.started_at.desc()),
    ).all()
    return [
        SessionOut(
            id=row.id,
            route_label=row.route_label,
            collector_id=row.collector_id,
            device_id=row.device_id,
            started_at=row.started_at,
            ended_at=row.ended_at,
            sample_count=int(row.sample_count or 0),
        )
        for row in rows
    ]
