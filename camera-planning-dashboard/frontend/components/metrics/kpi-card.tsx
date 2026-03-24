type Props = {
  label: string;
  value: string | number;
  accent?: string;
};

export function KpiCard({ label, value, accent = "text-white" }: Props) {
  return (
    <div className="panel p-5">
      <p className="metric-label">{label}</p>
      <p className={`mt-3 text-3xl font-semibold ${accent}`}>{value}</p>
    </div>
  );
}
