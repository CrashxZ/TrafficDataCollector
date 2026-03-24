from sqlalchemy import Select, and_

from app.models import Sample
from app.query import SampleQueryParams


def apply_sample_filters(query: Select, params: SampleQueryParams) -> Select:
    conditions = []
    if params.min_lon is not None and params.min_lat is not None and params.max_lon is not None and params.max_lat is not None:
        conditions.extend(
            [
                Sample.longitude >= params.min_lon,
                Sample.longitude <= params.max_lon,
                Sample.latitude >= params.min_lat,
                Sample.latitude <= params.max_lat,
            ],
        )
    if params.start_at is not None:
        conditions.append(Sample.collected_at >= params.start_at)
    if params.end_at is not None:
        conditions.append(Sample.collected_at <= params.end_at)
    if params.session_id is not None:
        conditions.append(Sample.session_id == params.session_id)
    if params.carrier:
        conditions.append(Sample.carrier_name == params.carrier)
    if params.network_type:
        conditions.append(Sample.network_type == params.network_type)
    if params.signal_threshold is not None:
        conditions.append(Sample.signal_dbm <= params.signal_threshold)
    if conditions:
        query = query.where(and_(*conditions))
    return query.limit(params.limit)
