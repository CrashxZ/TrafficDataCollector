from collections.abc import Iterable
from typing import Any


def feature_collection(features: Iterable[dict[str, Any]]) -> dict[str, Any]:
    return {
        "type": "FeatureCollection",
        "features": list(features),
    }
