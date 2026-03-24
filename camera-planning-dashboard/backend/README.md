# Camera Planning Dashboard Backend

FastAPI + PostgreSQL/PostGIS backend for the camera planning dashboard. The current implementation is sample-first: it ingests and visualizes collected field samples now, while keeping accident-related tables in place for later.

## API surface

- `POST /api/samples`
- `GET /api/samples`
- `GET /api/samples/geojson`
- `GET /api/aggregations/heatmap`
- `GET /api/aggregations/hexgrid`
- `GET /api/candidates`
- `POST /api/candidates/recompute`
- `GET /api/summary`
- `GET /api/ingest/status`

## Local notes

- Database URL comes from `DATABASE_URL`.
- Seed with `python -m scripts.seed_demo_data`.
- Import collector exports with `python -m scripts.import_samples /path/to/export.csv`.
