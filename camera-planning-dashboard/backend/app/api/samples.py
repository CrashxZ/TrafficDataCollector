from __future__ import annotations

import uuid
from io import StringIO

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse
from geoalchemy2.shape import to_shape
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Sample, SurveySession
from app.query import SampleQueryParams
from app.schemas import SampleBatchIn, SampleOut
from app.services.filters import apply_sample_filters
from app.services.geojson import feature_collection

router = APIRouter(prefix="/api/samples", tags=["samples"])


@router.post("")
def ingest_samples(payload: SampleBatchIn, db: Session = Depends(get_db)) -> dict:
    session_id = payload.session.id if payload.session and payload.session.id else None

    if payload.session:
        survey_session = db.get(SurveySession, session_id) if session_id else None
        if survey_session is None:
            survey_session = SurveySession(
                id=session_id or uuid.uuid4(),
                route_label=payload.session.route_label,
                collector_id=payload.session.collector_id,
                device_id=payload.session.device_id,
                device_model=payload.session.device_model,
                app_version=payload.session.app_version,
                note=payload.session.note,
                started_at=payload.session.started_at or (payload.samples[0].timestamp if payload.samples else None),
                ended_at=payload.session.ended_at,
            )
            if survey_session.started_at is None:
                raise HTTPException(status_code=400, detail="Session started_at or at least one sample is required")
            db.add(survey_session)
        session_id = survey_session.id

    inserted = 0
    for item in payload.samples:
        sample = Sample(
            id=item.id or uuid.uuid4(),
            session_id=item.session_id or session_id,
            collected_at=item.timestamp,
            latitude=item.latitude,
            longitude=item.longitude,
            gps_accuracy=item.gps_accuracy,
            speed_mps=item.speed,
            heading_deg=item.heading,
            carrier_name=item.carrier_name,
            network_type=item.network_type,
            radio_technology_raw=item.radio_technology_raw,
            signal_dbm=item.signal_dbm,
            signal_asu=item.signal_asu,
            signal_level_0_to_4=item.signal_level_0_to_4,
            rssi=item.rssi,
            rsrp=item.rsrp,
            rsrq=item.rsrq,
            sinr=item.sinr,
            timing_advance=item.timing_advance,
            pci=item.pci,
            arfcn=item.arfcn,
            nr_mode=item.nr_mode,
            is_nr_secondary_present=item.is_nr_secondary_present,
            device_id=item.device_id,
            collector_id=item.collector_id,
            is_low_quality_gps=bool(item.gps_accuracy and item.gps_accuracy > 30.0),
            geom=f"SRID=4326;POINT({item.longitude} {item.latitude})" if item.latitude is not None and item.longitude is not None else None,
        )
        db.add(sample)
        inserted += 1

    db.commit()
    return {"inserted_samples": inserted, "session_id": str(session_id) if session_id else None}


@router.get("", response_model=list[SampleOut])
def list_samples(
    params: SampleQueryParams = Depends(),
    format: str = Query(default="json", pattern="^(json|csv)$"),
    db: Session = Depends(get_db),
):
    query = select(Sample).order_by(Sample.collected_at.desc())
    rows = db.scalars(apply_sample_filters(query, params)).all()
    payload = [
        SampleOut(
            id=row.id,
            session_id=row.session_id,
            timestamp=row.collected_at,
            latitude=row.latitude,
            longitude=row.longitude,
            gps_accuracy=row.gps_accuracy,
            speed=row.speed_mps,
            heading=row.heading_deg,
            carrier_name=row.carrier_name,
            network_type=row.network_type,
            signal_dbm=row.signal_dbm,
            rssi=row.rssi,
            rsrp=row.rsrp,
            rsrq=row.rsrq,
            sinr=row.sinr,
            timing_advance=row.timing_advance,
            pci=row.pci,
            arfcn=row.arfcn,
            nr_mode=row.nr_mode,
            is_nr_secondary_present=row.is_nr_secondary_present,
            device_id=row.device_id,
            collector_id=row.collector_id,
        )
        for row in rows
    ]
    if format == "csv":
        header = [
            "id",
            "session_id",
            "timestamp",
            "latitude",
            "longitude",
            "gps_accuracy",
            "speed",
            "heading",
            "carrier_name",
            "network_type",
            "signal_dbm",
            "rssi",
            "rsrp",
            "rsrq",
            "sinr",
            "timing_advance",
            "pci",
            "arfcn",
            "nr_mode",
            "is_nr_secondary_present",
            "device_id",
            "collector_id",
        ]
        buffer = StringIO()
        buffer.write(",".join(header) + "\n")
        for item in payload:
            values = [
                item.id,
                item.session_id,
                item.timestamp.isoformat(),
                item.latitude,
                item.longitude,
                item.gps_accuracy,
                item.speed,
                item.heading,
                item.carrier_name,
                item.network_type,
                item.signal_dbm,
                item.rssi,
                item.rsrp,
                item.rsrq,
                item.sinr,
                item.timing_advance,
                item.pci,
                item.arfcn,
                item.nr_mode,
                item.is_nr_secondary_present,
                item.device_id,
                item.collector_id,
            ]
            buffer.write(",".join(f"\"{'' if value is None else str(value).replace('\"', '\"\"')}\"" for value in values) + "\n")
        return PlainTextResponse(buffer.getvalue(), media_type="text/csv")
    return payload


@router.get("/geojson")
def sample_geojson(params: SampleQueryParams = Depends(), db: Session = Depends(get_db)) -> dict:
    query = select(Sample).order_by(Sample.collected_at.desc())
    rows = db.scalars(apply_sample_filters(query, params)).all()
    return feature_collection(
        {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [row.longitude, row.latitude],
            } if row.latitude is not None and row.longitude is not None else None,
            "properties": {
                "id": str(row.id),
                "session_id": str(row.session_id) if row.session_id else None,
                "timestamp": row.collected_at.isoformat(),
                "gps_accuracy": row.gps_accuracy,
                "speed": row.speed_mps,
                "heading": row.heading_deg,
                "carrier_name": row.carrier_name,
                "network_type": row.network_type,
                "signal_dbm": row.signal_dbm,
                "rssi": row.rssi,
                "rsrp": row.rsrp,
                "rsrq": row.rsrq,
                "sinr": row.sinr,
                "timing_advance": row.timing_advance,
                "pci": row.pci,
                "arfcn": row.arfcn,
                "nr_mode": row.nr_mode,
                "is_nr_secondary_present": row.is_nr_secondary_present,
            },
        }
        for row in rows
    )
