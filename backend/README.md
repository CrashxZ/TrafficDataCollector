# Backend Stub

This optional FastAPI service accepts exported session payloads or uploaded export files and stores them locally under `backend/uploads/`.

## Run

1. Create a virtual environment.
2. Install dependencies:

```bash
pip install -r backend/requirements.txt
```

3. Start the server:

```bash
uvicorn backend.main:app --reload
```

4. POST to `http://127.0.0.1:8000/upload`.

## Accepted Inputs

- `multipart/form-data` with:
  - `session_json`: JSON string containing a session payload
  - `files`: one or more uploaded files such as CSV, GeoJSON, or JSON exports
- `application/json` with a top-level session payload

Stored files are written locally and never forwarded elsewhere.
