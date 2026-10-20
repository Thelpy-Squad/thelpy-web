import type { CSSProperties, ReactNode } from "react";
import { Icon } from "@/components/ds/Icon";

/** Status pill: span.label with a 16px icon. */
export function Pill({
  icon,
  tone,
  padding = "4px 12px",
  style,
  children,
}: {
  icon: string;
  tone: "primary" | "muted";
  padding?: "4px 12px" | "6px 12px";
  style?: CSSProperties;
  children: ReactNode;
}) {
  const colors =
    tone === "primary"
      ? { background: "var(--primary-container)", color: "var(--on-primary-container)" }
      : { background: "var(--surface-muted)", color: "var(--text-secondary)" };
  return (
    <span
      className="label"
      style={{
        display: "inline-flex",
        gap: "6px",
        alignItems: "center",
        padding,
        borderRadius: "9999px",
        ...colors,
        ...style,
      }}
    >
      <Icon name={icon} size={16} />
      {children}
    </span>
  );
}
