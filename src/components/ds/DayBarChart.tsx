import { cx } from "./cx";

export interface DayBarChartProps {
  days: { label: string; value: number }[];
  label?: string;
}

export function DayBarChart({ days = [], label }: DayBarChartProps) {
  const max = Math.max(...days.map((d) => d.value), 1);
  return (
    <figure className="th-bars" role="img" aria-label={label || "Momenty w poszczególnych dniach"}>
      {days.map((d, i) => {
        const pct = Math.round((d.value / max) * 100);
        return (
          <div key={i} className="th-bar-col">
            <span className="caption th-bar-val">{d.value}</span>
            <span className="th-bar-track">
              <span
                className={cx("th-bar", d.value === 0 && "th-bar-zero")}
                style={{ height: (d.value ? Math.max(pct, 6) : 0) + "%" }}
              />
            </span>
            <span className="caption th-muted">{d.label}</span>
          </div>
        );
      })}
    </figure>
  );
}
