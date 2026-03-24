from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile


APP_DIR = Path(__file__).resolve().parent
UPLOAD_ROOT = APP_DIR / "uploads"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="UConn Traffic Camera Pilot Upload Stub", version="0.1.0")


def utc_stamp() -> str:
    return datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")


def session_folder(session_id: str | None) -> Path:
    safe_session = session_id or f"session-{utc_stamp()}-{uuid4().hex[:8]}"
    folder = UPLOAD_ROOT / safe_session
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def write_json(target: Path, payload: Any) -> None:
    target.write_text(json.dumps(payload, indent=2, sort_keys=True), encoding="utf-8")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/upload")
async def upload_session(
    request: Request,
    session_json: str | None = Form(default=None),
    files: list[UploadFile] | None = File(default=None),
) -> dict[str, Any]:
    content_type = request.headers.get("content-type", "")
    payload: dict[str, Any] | None = None

    if "application/json" in content_type:
        payload = await request.json()
    elif session_json:
        try:
            payload = json.loads(session_json)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail=f"Invalid session_json: {exc.msg}") from exc

    session_id = None
    if isinstance(payload, dict):
        session_id = str(payload.get("session_id") or payload.get("session", {}).get("session_id") or "")
        session_id = session_id or None

    folder = session_folder(session_id)
    saved_files: list[str] = []

    if payload is not None:
        write_json(folder / "session_payload.json", payload)
        saved_files.append("session_payload.json")

    for upload in files or []:
        target_name = Path(upload.filename or f"upload-{uuid4().hex[:8]}").name
        target_path = folder / target_name
        target_path.write_bytes(await upload.read())
        saved_files.append(target_name)

    if not saved_files:
        raise HTTPException(status_code=400, detail="No session payload or files provided")

    metadata = {
        "received_at_utc": datetime.now(UTC).isoformat(),
        "content_type": content_type,
        "saved_files": saved_files,
    }
    write_json(folder / "receipt.json", metadata)

    return {
        "status": "stored",
        "session_id": folder.name,
        "saved_files": saved_files,
        "storage_path": str(folder.relative_to(APP_DIR)),
    }
