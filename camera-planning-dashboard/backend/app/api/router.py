from fastapi import APIRouter

from app.api import aggregations, candidates, ingest, samples, sessions, summary

api_router = APIRouter()
api_router.include_router(samples.router)
api_router.include_router(aggregations.router)
api_router.include_router(candidates.router)
api_router.include_router(summary.router)
api_router.include_router(ingest.router)
api_router.include_router(sessions.router)
