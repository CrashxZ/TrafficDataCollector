from datetime import datetime
from uuid import UUID

from fastapi import Query


class SampleQueryParams:
    def __init__(
        self,
        min_lon: float | None = Query(default=None),
        min_lat: float | None = Query(default=None),
        max_lon: float | None = Query(default=None),
        max_lat: float | None = Query(default=None),
        start_at: datetime | None = Query(default=None),
        end_at: datetime | None = Query(default=None),
        session_id: UUID | None = Query(default=None),
        carrier: str | None = Query(default=None),
        network_type: str | None = Query(default=None),
        signal_threshold: int | None = Query(default=None),
        limit: int = Query(default=5000, le=10000),
    ) -> None:
        self.min_lon = min_lon
        self.min_lat = min_lat
        self.max_lon = max_lon
        self.max_lat = max_lat
        self.start_at = start_at
        self.end_at = end_at
        self.session_id = session_id
        self.carrier = carrier
        self.network_type = network_type
        self.signal_threshold = signal_threshold
        self.limit = limit
