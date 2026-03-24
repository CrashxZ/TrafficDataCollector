from __future__ import annotations

import math
import random
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import CandidateLocation, Sample, ScoringConfig, SurveySession
from app.services.scoring import recompute_candidate_scores

BASE_LAT = 41.8080
BASE_LON = -72.2495


def jitter(center_lat: float, center_lon: float, meters: float) -> tuple[float, float]:
    lat_offset = (random.random() - 0.5) * meters / 111_320
    lon_offset = (random.random() - 0.5) * meters / (111_320 * math.cos(math.radians(center_lat)))
    return center_lat + lat_offset, center_lon + lon_offset


def seed() -> None:
    random.seed(42)
    engine = create_engine(settings.database_url, future=True)
    with Session(engine) as db:
        if db.scalar(select(Sample.id).limit(1)):
            print("Seed data already present; skipping.")
            return

        start = datetime.now(UTC) - timedelta(days=1)
        sessions = []
        for idx, route in enumerate(["storrs-north-loop", "storrs-south-loop", "campus-core-loop"], start=1):
            session = SurveySession(
                id=uuid.uuid4(),
                route_label=route,
                collector_id=f"researcher-{idx}",
                device_id=f"pixel-7-{idx}",
                device_model="Pixel 7",
                app_version="0.1.0",
                started_at=start + timedelta(hours=idx),
                ended_at=start + timedelta(hours=idx, minutes=25),
                note=f"Synthetic route {idx}",
            )
            sessions.append(session)
            db.add(session)

        carriers = ["AT&T", "T-Mobile", "Verizon"]
        network_types = ["LTE", "NR", "LTE", "NR", "WCDMA"]
        corridors = [
            (41.8073, -72.2510),
            (41.8090, -72.2492),
            (41.8079, -72.2469),
            (41.8102, -72.2480),
        ]

        for session_index, session in enumerate(sessions):
            for i in range(180):
                center_lat, center_lon = corridors[i % len(corridors)]
                lat, lon = jitter(center_lat, center_lon, 25)
                signal = random.randint(-118, -78)
                network_type = random.choice(network_types)
                sample = Sample(
                    id=uuid.uuid4(),
                    session_id=session.id,
                    collected_at=session.started_at + timedelta(seconds=i * 8),
                    latitude=lat,
                    longitude=lon,
                    gps_accuracy=round(random.uniform(4.0, 18.0), 1),
                    speed_mps=round(random.uniform(0.0, 11.0), 2),
                    heading_deg=round(random.uniform(0, 359), 2),
                    carrier_name=carriers[(i + session_index) % len(carriers)],
                    network_type=network_type,
                    radio_technology_raw=network_type,
                    signal_dbm=signal,
                    signal_asu=max(0, min(97, int((signal + 140) / 2))),
                    signal_level_0_to_4=max(0, min(4, int((signal + 120) / 10))),
                    rssi=float(signal + random.randint(-4, 4)),
                    rsrp=float(signal + random.randint(-3, 3)),
                    rsrq=round(random.uniform(-17.0, -6.0), 2),
                    sinr=round(random.uniform(0.0, 24.0), 2),
                    device_id=session.device_id,
                    collector_id=session.collector_id,
                    is_low_quality_gps=False,
                    geom=f"SRID=4326;POINT({lon} {lat})",
                )
                db.add(sample)

        candidates = [
            ("Hillside Rd & Fairfield Way", 41.8078, -72.2507, 0.88),
            ("North Eagleville Rd & Discovery Dr", 41.8104, -72.2478, 0.73),
            ("Storrs Rd & Dog Lane", 41.8069, -72.2524, 0.92),
            ("Separatist Rd & Jim Calhoun Way", 41.8088, -72.2468, 0.69),
            ("Route 195 Campus Gateway", 41.8110, -72.2514, 0.82),
        ]
        for name, lat, lon, base_score in candidates:
            db.add(
                CandidateLocation(
                    id=uuid.uuid4(),
                    nearby_intersection_name=name,
                    base_intersection_score=base_score,
                    explanation="Seeded candidate",
                    geom=f"SRID=4326;POINT({lon} {lat})",
                ),
            )

        config = ScoringConfig(name="seed-default", is_active=True)
        db.add(config)
        db.flush()
        recompute_candidate_scores(db, config)
        db.commit()
        print("Seeded synthetic UConn Storrs dashboard data.")


if __name__ == "__main__":
    seed()
