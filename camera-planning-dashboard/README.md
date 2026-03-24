# Camera Planning Dashboard

Web dashboard for visualizing collected cellular field measurements around UConn Storrs and ranking proposed camera installation locations. This app is intentionally separate from the Android collector and is built for local development with Next.js, FastAPI, PostgreSQL, and PostGIS.

## Current scope

- Active feature set is sample-only.
- Crash-data schema support exists in the backend database model for later extension, but crash ingestion and crash layers are intentionally not part of the working UI yet.
- Candidate scoring currently uses sample density, coverage gap, connectivity feasibility, and intersection importance. Incident density remains present in the config but is effectively dormant until crash data is available.

## Stack

- Frontend: Next.js 14, React, TypeScript, Tailwind CSS
- Mapping: MapLibre GL JS
- Overlays: deck.gl
- Charts: Recharts
- Backend: FastAPI
- Database: PostgreSQL + PostGIS
- Local dev: Docker Compose

## Project layout

- `frontend/`: Next.js dashboard UI
- `backend/`: FastAPI API, seed scripts, import scripts
- `database/`: PostGIS bootstrap SQL and schema migration SQL

## Pages

- `/dashboard`: KPI cards, planning map, charts, candidate ranking
- `/map`: full-screen map explorer
- `/locations`: ranked proposed camera locations
- `/ingest`: ingest/data-quality status
- `/settings`: layer toggles and scoring weights

## API

Implemented sample-first endpoints:

- `POST /api/samples`
- `GET /api/samples`
- `GET /api/samples/geojson`
- `GET /api/aggregations/heatmap`
- `GET /api/aggregations/hexgrid`
- `GET /api/candidates`
- `POST /api/candidates/recompute`
- `GET /api/summary`
- `GET /api/ingest/status`

## Quick start

1. Copy the env file:

```bash
cp /home/mainak/DOT/camera-planning-dashboard/.env.example /home/mainak/DOT/camera-planning-dashboard/.env
```

2. Start the stack:

```bash
cd /home/mainak/DOT/camera-planning-dashboard
docker compose up --build
```

3. Open:

- frontend: `http://localhost:3000`
- backend docs: `http://localhost:8000/docs`

## Seed demo data

After the database is up, seed synthetic UConn Storrs data:

```bash
docker compose exec backend python scripts/seed_demo_data.py
```

Import a collector export file:

```bash
docker compose exec backend python scripts/import_samples.py /data/mock_session.csv
```

For real Android exports, either:

- mount/copy the export file into the backend container and run the import script, or
- POST JSON batches directly to `POST /api/samples`

## Candidate scoring

The backend recompute endpoint accepts weights for:

- `incident_density`
- `traffic_proxy`
- `coverage_gap`
- `connectivity_feasibility`
- `intersection_importance`

In the current sample-only mode:

- `incident_density` remains in the config for future compatibility
- live ranking is driven by the other four factors

## Notes

- The frontend includes mock fallbacks so the UI still renders before the backend is populated.
- CSV export is available from `GET /api/samples?format=csv`.
- GeoJSON export is available from `GET /api/samples/geojson`.
- The default viewport is centered on UConn Storrs.
