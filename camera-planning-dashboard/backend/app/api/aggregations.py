from __future__ import annotations

import json

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_db
from app.query import SampleQueryParams

router = APIRouter(prefix="/api/aggregations", tags=["aggregations"])


@router.get("/heatmap")
def heatmap(
    grid_size_m: int = Query(default=60, ge=20, le=200),
    params: SampleQueryParams = Depends(),
    db: Session = Depends(get_db),
) -> dict:
    sql = text(
        """
        WITH snapped AS (
            SELECT
                ST_SnapToGrid(geom::geometry, :grid_deg, :grid_deg) AS grid_geom,
                signal_dbm
            FROM samples
            WHERE geom IS NOT NULL
              AND (:session_id IS NULL OR session_id = :session_id)
        )
        SELECT
            ST_AsGeoJSON(ST_Centroid(grid_geom)) AS geometry,
            COUNT(*) AS sample_count,
            AVG(signal_dbm) AS avg_signal_dbm,
            MIN(signal_dbm) AS worst_signal_dbm
        FROM snapped
        GROUP BY grid_geom
        """
    )
    grid_deg = grid_size_m / 111_320.0
    rows = db.execute(sql, {"grid_deg": grid_deg, "session_id": str(params.session_id) if params.session_id else None}).mappings().all()
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": json.loads(row["geometry"]),
                "properties": {
                    "sample_count": int(row["sample_count"]),
                    "avg_signal_dbm": round(row["avg_signal_dbm"], 2) if row["avg_signal_dbm"] is not None else None,
                    "worst_signal_dbm": row["worst_signal_dbm"],
                },
            }
            for row in rows
        ],
    }


@router.get("/hexgrid")
def hexgrid(
    edge_size_m: int = Query(default=70, ge=30, le=250),
    params: SampleQueryParams = Depends(),
    db: Session = Depends(get_db),
) -> dict:
    sql = text(
        """
        WITH bounds AS (
            SELECT ST_SetSRID(ST_Extent(geom)::geometry, 4326) AS bbox
            FROM samples
            WHERE geom IS NOT NULL
              AND (CAST(:session_id AS uuid) IS NULL OR session_id = CAST(:session_id AS uuid))
        ),
        hexes AS (
            SELECT hex.geom AS hex_geom
            FROM bounds
            CROSS JOIN LATERAL ST_HexagonGrid(CAST(:edge_size_m AS double precision), bbox) AS hex
            WHERE bbox IS NOT NULL
        )
        SELECT
            ST_AsGeoJSON(hex_geom) AS geometry,
            COUNT(s.id) AS sample_count,
            AVG(s.signal_dbm) AS avg_signal_dbm,
            MIN(s.signal_dbm) AS worst_signal_dbm
        FROM hexes
        LEFT JOIN samples s
            ON s.geom IS NOT NULL
           AND (CAST(:session_id AS uuid) IS NULL OR s.session_id = CAST(:session_id AS uuid))
           AND ST_Intersects(s.geom::geometry, hex_geom)
        GROUP BY hex_geom
        HAVING COUNT(s.id) > 0
        ORDER BY sample_count DESC
        """
    )
    rows = db.execute(sql, {"edge_size_m": edge_size_m, "session_id": str(params.session_id) if params.session_id else None}).mappings().all()
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": json.loads(row["geometry"]),
                "properties": {
                    "sample_count": int(row["sample_count"]),
                    "avg_signal_dbm": round(row["avg_signal_dbm"], 2) if row["avg_signal_dbm"] is not None else None,
                    "worst_signal_dbm": row["worst_signal_dbm"],
                },
            }
            for row in rows
        ],
    }
