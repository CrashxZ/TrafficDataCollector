from __future__ import annotations

from fastapi import APIRouter, Depends
from geoalchemy2.shape import to_shape
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import CandidateLocation, ScoringConfig
from app.schemas import CandidateOut, ScoringConfigIn
from app.services.scoring import get_active_scoring_config, recompute_candidate_scores

router = APIRouter(prefix="/api/candidates", tags=["candidates"])


def candidate_to_out(candidate: CandidateLocation) -> CandidateOut:
    point = to_shape(candidate.geom)
    return CandidateOut(
        id=candidate.id,
        latitude=float(point.y),
        longitude=float(point.x),
        score=round(candidate.score, 4),
        priority_rank=candidate.priority_rank,
        explanation=candidate.explanation,
        nearby_intersection_name=candidate.nearby_intersection_name,
        metrics=candidate.metrics,
    )


@router.get("", response_model=list[CandidateOut])
def list_candidates(db: Session = Depends(get_db)) -> list[CandidateOut]:
    rows = db.scalars(select(CandidateLocation).order_by(CandidateLocation.priority_rank.asc().nulls_last(), CandidateLocation.score.desc())).all()
    return [candidate_to_out(row) for row in rows]


@router.post("/recompute", response_model=list[CandidateOut])
def recompute_candidates(payload: ScoringConfigIn, db: Session = Depends(get_db)) -> list[CandidateOut]:
    db.query(ScoringConfig).update({ScoringConfig.is_active: False})
    config = ScoringConfig(**payload.model_dump(), is_active=True)
    db.add(config)
    db.flush()
    ranked = recompute_candidate_scores(db, config)
    db.commit()
    return [candidate_to_out(row) for row in ranked]
