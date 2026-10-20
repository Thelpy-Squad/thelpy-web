export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  caption?: string;
}

export function StatCard({ label, value, delta, caption }: StatCardProps) {
  return (
    <article className="th-card th-stat">
      <p className="label th-muted">{label}</p>
      <p className="display">{value}</p>
      {delta ? <p className="body-sm">{delta}</p> : null}
      {caption ? <p className="caption th-muted">{caption}</p> : null}
    </article>
  );
}
