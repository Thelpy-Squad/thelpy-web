import type { CSSProperties, ReactNode } from "react";
import { Icon } from "@/components/ds/Icon";

/** p.caption with a 16px lock icon (privacy footers). */
export function LockCaption({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <p
      className="caption"
      style={{
        margin: 0,
        display: "flex",
        gap: "6px",
        alignItems: "flex-start",
        color: "var(--text-secondary)",
        ...style,
      }}
    >
      <Icon name="lock" size={16} />
      <span>{children}</span>
    </p>
  );
}
