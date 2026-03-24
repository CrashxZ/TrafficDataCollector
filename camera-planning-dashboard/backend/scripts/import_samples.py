from __future__ import annotations

import csv
import json
import uuid
from datetime import datetime
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Sample, SurveySession


def normalize_sample(payload: dict, session_id: uuid.UUID | None = None) -> Sample:
    timestamp = payload.get("sample_time_utc") or payload.get("timestamp")
    latitude = payload.get("latitude")
    longitude = payload.get("longitude")
    return Sample(
        id=uuid.uuid4(),
        session_id=session_id,
        collected_at=datetime.fromisoformat(str(timestamp).replace("Z", "+00:00")),
        latitude=float(latitude) if latitude not in (None, "") else None,
        longitude=float(longitude) if longitude not in (None, "") else None,
        gps_accuracy=_float_or_none(payload.get("horizontal_accuracy_m") or payload.get("gps_accuracy")),
        speed_mps=_float_or_none(payload.get("speed_mps") or payload.get("speed")),
        heading_deg=_float_or_none(payload.get("heading_deg") or payload.get("heading")),
        carrier_name=payload.get("carrier_name"),
        network_type=payload.get("network_generation") or payload.get("network_type"),
        radio_technology_raw=payload.get("radio_technology_raw"),
        signal_dbm=_int_or_none(payload.get("signal_dbm")),
        signal_asu=_int_or_none(payload.get("signal_asu")),
        signal_level_0_to_4=_int_or_none(payload.get("signal_level_0_to_4")),
        rssi=_float_or_none(payload.get("rssi")),
        rsrp=_float_or_none(payload.get("rsrp")),
        rsrq=_float_or_none(payload.get("rsrq")),
        sinr=_float_or_none(payload.get("sinr")),
        timing_advance=_int_or_none(payload.get("timing_advance")),
        pci=_int_or_none(payload.get("pci")),
        arfcn=_int_or_none(payload.get("arfcn")),
        nr_mode=payload.get("nr_mode"),
        is_nr_secondary_present=_bool_or_none(payload.get("is_nr_secondary_present")),
        device_id=payload.get("device_id") or payload.get("device_model"),
        collector_id=payload.get("collector_id"),
        is_low_quality_gps=(_float_or_none(payload.get("horizontal_accuracy_m") or payload.get("gps_accuracy")) or 0) > 30,
        geom=f"SRID=4326;POINT({longitude} {latitude})" if latitude not in (None, "") and longitude not in (None, "") else None,
    )


def import_file(path: Path) -> None:
    engine = create_engine(settings.database_url, future=True)
    with Session(engine) as db:
        rows: list[dict]
        session_id = uuid.uuid4()
        db.add(
            SurveySession(
                id=session_id,
                route_label=path.stem,
                started_at=datetime.now().astimezone(),
                note="Imported from file",
            ),
        )
        if path.suffix.lower() == ".csv":
            with path.open("r", encoding="utf-8", newline="") as handle:
                rows = list(csv.DictReader(handle))
        else:
            payload = json.loads(path.read_text(encoding="utf-8"))
            if payload.get("type") == "FeatureCollection":
                rows = [
                    {**feature.get("properties", {}), "latitude": (feature.get("geometry") or {}).get("coordinates", [None, None])[1], "longitude": (feature.get("geometry") or {}).get("coordinates", [None, None])[0]}
                    for feature in payload.get("features", [])
                ]
            else:
                rows = list(payload.get("samples", []))

        for row in rows:
            db.add(normalize_sample(row, session_id=session_id))
        db.commit()
        print(f"Imported {len(rows)} samples from {path}")


def _float_or_none(value):
    if value in (None, ""):
        return None
    return float(value)


def _int_or_none(value):
    if value in (None, ""):
        return None
    return int(float(value))


def _bool_or_none(value):
    if value in (None, ""):
        return None
    if isinstance(value, bool):
        return value
    lowered = str(value).strip().lower()
    if lowered in {"true", "1", "yes"}:
        return True
    if lowered in {"false", "0", "no"}:
        return False
    return None


if __name__ == "__main__":
    import sys

    import_file(Path(sys.argv[1]).resolve())
