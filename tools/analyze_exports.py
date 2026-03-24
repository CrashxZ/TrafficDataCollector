from __future__ import annotations

import argparse
import csv
import json
import statistics
from collections import Counter
from pathlib import Path
from typing import Any


def load_rows(path: Path) -> list[dict[str, Any]]:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        with path.open("r", encoding="utf-8", newline="") as handle:
            return list(csv.DictReader(handle))
    if suffix in {".geojson", ".json"}:
        payload = json.loads(path.read_text(encoding="utf-8"))
        if payload.get("type") == "FeatureCollection":
            rows: list[dict[str, Any]] = []
            for feature in payload.get("features", []):
                props = dict(feature.get("properties") or {})
                coords = (feature.get("geometry") or {}).get("coordinates") or [None, None]
                props.setdefault("longitude", coords[0])
                props.setdefault("latitude", coords[1])
                rows.append(props)
            return rows
        if isinstance(payload, dict) and "samples" in payload:
            return list(payload["samples"])
    raise ValueError(f"Unsupported file format: {path.suffix}")


def normalize_float(value: Any) -> float | None:
    if value in ("", None):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def summarize(rows: list[dict[str, Any]]) -> dict[str, Any]:
    signal_values = [value for row in rows if (value := normalize_float(row.get("signal_dbm"))) is not None]
    generations = Counter(str(row.get("network_generation") or "UNKNOWN") for row in rows)
    latitudes = [value for row in rows if (value := normalize_float(row.get("latitude"))) is not None]
    longitudes = [value for row in rows if (value := normalize_float(row.get("longitude"))) is not None]

    return {
        "samples": len(rows),
        "average_signal_dbm": round(statistics.fmean(signal_values), 2) if signal_values else None,
        "min_signal_dbm": min(signal_values) if signal_values else None,
        "max_signal_dbm": max(signal_values) if signal_values else None,
        "network_generation_share": {
            generation: round(count / len(rows), 3) if rows else 0.0
            for generation, count in sorted(generations.items())
        },
        "latitude_range": [min(latitudes), max(latitudes)] if latitudes else None,
        "longitude_range": [min(longitudes), max(longitudes)] if longitudes else None,
    }


def render_map(rows: list[dict[str, Any]], destination: Path) -> str:
    try:
        import folium  # type: ignore
    except ImportError:
        return "folium not installed; skipped HTML map generation"

    points = [
        (
            normalize_float(row.get("latitude")),
            normalize_float(row.get("longitude")),
            row.get("sample_time_utc", ""),
            row.get("signal_dbm", ""),
            row.get("network_generation", ""),
        )
        for row in rows
    ]
    points = [point for point in points if point[0] is not None and point[1] is not None]
    if not points:
        return "no valid coordinates found; skipped HTML map generation"

    mean_lat = sum(point[0] for point in points) / len(points)
    mean_lon = sum(point[1] for point in points) / len(points)
    fmap = folium.Map(location=[mean_lat, mean_lon], zoom_start=16, tiles="CartoDB positron")

    for lat, lon, sample_time, signal_dbm, generation in points:
        popup = f"{sample_time}<br>Signal: {signal_dbm} dBm<br>Gen: {generation}"
        folium.CircleMarker(
            location=[lat, lon],
            radius=4,
            weight=1,
            color="#0d3b66",
            fill=True,
            fill_color="#2a9d8f",
            fill_opacity=0.75,
            popup=popup,
        ).add_to(fmap)

    fmap.save(str(destination))
    return f"wrote HTML point map to {destination}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Analyze exported traffic-camera collector session data.")
    parser.add_argument("input", type=Path, help="Path to session CSV, GeoJSON, or JSON export")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("analysis_output"),
        help="Directory for generated summary artifacts",
    )
    args = parser.parse_args()

    rows = load_rows(args.input)
    args.output_dir.mkdir(parents=True, exist_ok=True)

    summary = summarize(rows)
    summary_path = args.output_dir / f"{args.input.stem}_summary.json"
    summary_path.write_text(json.dumps(summary, indent=2, sort_keys=True), encoding="utf-8")

    message = render_map(rows, args.output_dir / f"{args.input.stem}_points.html")

    print(json.dumps(summary, indent=2, sort_keys=True))
    print(message)
    print(f"wrote summary to {summary_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
