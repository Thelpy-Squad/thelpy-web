import Link from "next/link";

export interface PatientTableRow {
  alias: string;
  nextSession?: string;
  status: "active" | "ended" | "pending";
  sessionToday?: boolean;
  unlocks?: string;
  href?: string;
}

export interface PatientTableProps {
  rows: PatientTableRow[];
}

const PSTATUS: Record<PatientTableRow["status"], string> = {
  active: "W trakcie terapii",
  ended: "Zakończona",
  pending: "Czeka na połączenie",
};

const HEADERS = ["Pacjent", "Najbliższa sesja", "Status"];

export function PatientTable({ rows }: PatientTableProps) {
  return (
    <table className="th-table">
      <thead>
        <tr>
          {HEADERS.map((c) => (
            <th key={c} scope="col" className="label">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(rows || []).map((r) => (
          <tr key={r.alias}>
            <td className="title-sm">
              {r.href ? (
                <Link className="th-table-link" href={r.href}>
                  {r.alias}
                </Link>
              ) : (
                r.alias
              )}
            </td>
            <td className="body-sm">{r.nextSession || "—"}</td>
            <td className="body-sm">{PSTATUS[r.status] || r.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
