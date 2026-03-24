const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/backend-api";

export function ExportButtons() {
  return (
    <div className="flex flex-wrap gap-3">
      <a className="button-subtle" href={`${apiBase}/api/samples?format=csv`} target="_blank">
        Export CSV
      </a>
      <a className="button-subtle" href={`${apiBase}/api/samples/geojson`} target="_blank">
        Export GeoJSON
      </a>
    </div>
  );
}
