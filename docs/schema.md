# Sample Schema

Each collected sample is stored locally in Room and exported to CSV, GeoJSON, and JSON. Null values are preserved when telephony or GPS fields are unavailable.

## Session fields

- `session_id`: UUID for the collection session.
- `started_at_utc`: ISO-8601 UTC start timestamp.
- `ended_at_utc`: ISO-8601 UTC stop timestamp, nullable until the session ends.
- `route_label`: Optional route name such as `north-campus-loop`.
- `note`: Optional survey note attached to the session.
- `sample_interval_seconds`: Configured interval in seconds. Current UI allows `1`, `3`, or `5`.
- `device_model`: Android device model recorded once at session start.
- `os_version`: Android OS version string.
- `app_version`: App semantic version from `BuildConfig`.

## Sample fields

- `session_id`: Parent session UUID.
- `sample_time_utc`: ISO-8601 UTC timestamp for the sample.
- `latitude`: WGS84 latitude, nullable.
- `longitude`: WGS84 longitude, nullable.
- `horizontal_accuracy_m`: Reported GPS horizontal accuracy in meters, nullable.
- `speed_mps`: Speed in meters per second when present.
- `heading_deg`: Bearing in degrees when present.
- `network_generation`: Normalized enum: `NR`, `LTE`, `WCDMA`, `GSM`, `CDMA`, `UNKNOWN`, or `NONE`.
- `radio_technology_raw`: Raw or best-effort radio technology label such as `LTE`, `NR`, `UMTS`, `EDGE`, nullable.
- `signal_dbm`: Signal strength in dBm when available.
- `signal_asu`: ASU level when available.
- `signal_level_0_to_4`: Android-reported quality bucket.
- `carrier_name`: Carrier or operator name when exposed by the device.
- `is_roaming`: Roaming state when available.
- `device_model`: Device model repeated into each sample for standalone exports.
- `os_version`: OS version repeated into each sample for standalone exports.
- `app_version`: App version repeated into each sample for standalone exports.
- `notes`: Optional session note copied into each sample export row.
- `location_quality`: Quality flag used for downstream filtering:
  - `GOOD`: accuracy present and `<= 30 m`
  - `LOW_ACCURACY`: accuracy present and `> 30 m`
  - `MISSING`: no location fix for the sample

## Quality rules

- Duplicate samples with the same UTC timestamp are ignored by the scheduler.
- Low-quality GPS samples are retained but flagged through `location_quality`.
- Telephony fields remain `null` when the device does not expose them, the SIM is absent, or radio state is unavailable.
