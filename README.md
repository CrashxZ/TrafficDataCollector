# UConn Traffic Camera Collector Pilot

Android-first field data collection starter for a UConn Storrs campus pilot. The first milestone is a single-device collector a researcher can carry while walking or driving a predefined route. It records route-based cellular measurements with GPS samples, stores everything locally first, and exports session data for later fusion with crash data and map overlays.

## What is included

- `app/`: Kotlin Android app using Jetpack Compose, Room, a foreground collection service, Fused Location, and Telephony APIs.
- `backend/`: optional FastAPI upload stub with one `POST /upload` route.
- `tools/`: optional Python analysis script for summary tables and a simple point map.
- `sample_data/`: mock session exports for demos and downstream workflow testing.
- `docs/schema.md`: documented session and sample schema.

## Current feature set

- Start and stop collection from a simple Compose UI.
- Session draft fields for route label, survey note, and sample interval (`1`, `3`, or `5` seconds).
- Foreground logging service for active field collection.
- Local Room storage for sessions and samples.
- Per-sample capture of:
  - UTC timestamp
  - latitude / longitude
  - horizontal GPS accuracy
  - speed and heading when available
  - normalized network generation
  - raw radio technology label
  - signal dBm / ASU / Android quality level
  - carrier name and roaming when available
  - device model, OS version, and app version
- Local export to CSV, GeoJSON, and JSON.
- Session summary in-app:
  - sample count
  - duration
  - average / min / max signal dBm
  - share of samples by network generation
- Local-first privacy note in the app.

## Android setup

## Prerequisites

- Android Studio Hedgehog or newer is recommended.
- Android SDK 34.
- A physical Android phone is strongly preferred for telephony measurements.
- Google Play services available on the test device for `FusedLocationProviderClient`.

## Open and run

1. Open `/home/mainak/DOT` in Android Studio.
2. Let Android Studio sync the Gradle project from `build.gradle.kts` and `app/build.gradle.kts`.
3. Run the `app` configuration on a physical Android device.

This environment did not have Gradle, Java, or the Android SDK installed, so no APK build or emulator run was performed here.

## Required runtime permissions

- `ACCESS_FINE_LOCATION`
- `ACCESS_COARSE_LOCATION`
- `READ_PHONE_STATE` on older Android versions where needed
- `POST_NOTIFICATIONS` on Android 13+
- foreground service location permission path via manifest

The app is designed for active, researcher-driven collection. It does not require accounts or any remote service to function.

## How to use the collector

1. Launch the app.
2. Enter an optional route label such as `storrs-north-loop`.
3. Enter an optional session note.
4. Pick the sample interval: `1`, `3`, or `5` seconds.
5. Tap `Start` and keep the app running while the foreground notification remains active.
6. Tap `Stop` to close the session.
7. Open a stored session and tap `Export`.

Exports are written to the app documents area under a path like:

```text
Android/data/edu.uconn.trafficcollector/files/Documents/uconn_traffic_collector/<session_id>/
```

Each exported session currently produces:

- `<session_id>.csv`
- `<session_id>.geojson`
- `<session_id>.json`

## Data quality behavior

- Duplicate timestamps are dropped by the sampling scheduler.
- GPS fixes with accuracy worse than `30 m` are retained but flagged as `LOW_ACCURACY`.
- Missing GPS becomes `location_quality=MISSING`.
- Telephony fields remain null when permissions are missing, the device has no SIM, airplane mode is enabled, there is no service, or the OEM does not expose those fields.
- Network generation is normalized into a stable enum for downstream ranking and mapping.

## Privacy and governance

- Local-first by default. Data stays on the device until the user explicitly exports it or posts it to the optional backend.
- No account system.
- No collection of contacts, ad IDs, device owner identity, or other personal profile data.
- The app records only operational survey data needed for route-level connectivity analysis.
- Researchers should inform participants if any future pilot expands beyond a single researcher device.

## Schema

See [docs/schema.md](/home/mainak/DOT/docs/schema.md) for the documented session and sample schema.

Key exported sample fields include:

- `session_id`
- `sample_time_utc`
- `latitude`
- `longitude`
- `horizontal_accuracy_m`
- `speed_mps`
- `heading_deg`
- `network_generation`
- `radio_technology_raw`
- `signal_dbm`
- `signal_asu`
- `signal_level_0_to_4`
- `carrier_name`
- `is_roaming`
- `device_model`
- `os_version`
- `app_version`
- `notes`
- `location_quality`

## Optional backend stub

The backend is intentionally minimal and local-only.

1. Create and activate a Python virtual environment.
2. Install dependencies:

```bash
pip install -r backend/requirements.txt
```

3. Start the server:

```bash
uvicorn backend.main:app --reload
```

4. Upload a JSON session payload:

```bash
curl -X POST http://127.0.0.1:8000/upload \
  -H "Content-Type: application/json" \
  -d @sample_data/mock_session.json
```

Or upload exported files with multipart form data:

```bash
curl -X POST http://127.0.0.1:8000/upload \
  -F "session_json=$(cat sample_data/mock_session.json)" \
  -F "files=@sample_data/mock_session.csv" \
  -F "files=@sample_data/mock_session.geojson"
```

Stored uploads remain local under `backend/uploads/`.

## Optional analysis utility

`tools/analyze_exports.py` reads an exported CSV, GeoJSON, or JSON session and writes a JSON summary. If `folium` is installed, it also writes a simple HTML point map.

Install:

```bash
pip install -r tools/requirements.txt
```

Run:

```bash
python3 tools/analyze_exports.py sample_data/mock_session.csv --output-dir analysis_output
```

## Known limits in this starter

- No background batch sync or auto-upload.
- No authentication or remote session management.
- No map view inside the Android app yet.
- No crash-data fusion yet.
- No iOS sensing path.
- No Gradle wrapper is included in this generated starter because the build toolchain was unavailable in this environment; open in Android Studio or generate the wrapper locally if you want CLI builds.
