import { cx } from "./cx";

export interface TimeHeatmapProps {
  rows: { label: string; values: number[] }[];
  days?: string[];
  label?: string;
}

const DEFAULT_DAYS = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

function heatClass(v: number): string {
  return v <= 0 ? "th-heat-0" : v === 1 ? "th-heat-1" : v === 2 ? "th-heat-2" : "th-heat-3";
}

export function TimeHeatmap({ rows = [], days = DEFAULT_DAYS, label }: TimeHeatmapProps) {
  return (
    <table className="th-heat" aria-label={label || "Momenty według pory dnia i dnia tygodnia"}>
      <thead>
        <tr>
          <th></th>
          {days.map((c) => (
            <th key={c} scope="col" className="caption th-muted">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row" className="caption th-muted">
              {r.label}
            </th>
            {r.values.map((v, i) => (
              <td key={i}>
                <span className={cx("th-heat-cell", heatClass(v))}>{v ? v : ""}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
