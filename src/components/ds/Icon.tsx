import type { CSSProperties } from "react";
import { cx } from "./cx";

export interface IconProps {
  /** Material Symbols Rounded ligature name, e.g. "lock". */
  name: string;
  size?: number;
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size, fill, className, style }: IconProps) {
  const sized = size ? { fontSize: size + "px" } : undefined;
  return (
    <span
      className={cx("th-icon", fill && "th-icon-fill", className)}
      aria-hidden="true"
      style={sized || style ? { ...sized, ...style } : undefined}
    >
      {name}
    </span>
  );
}
