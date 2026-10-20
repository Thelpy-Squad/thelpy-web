import Link from "next/link";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export interface ButtonProps {
  variant?: "filled" | "tonal" | "text" | "destructive";
  size?: "small";
  icon?: string;
  block?: boolean;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: (e: MouseEvent) => void;
  children?: ReactNode;
  /** Renders a next/link <Link> with the same classes instead of a <button>. */
  href?: string;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

export function Button({
  variant = "filled",
  size,
  icon,
  block,
  loading,
  disabled,
  type = "button",
  onClick,
  children,
  href,
  ariaLabel,
  className,
  style,
}: ButtonProps) {
  const classes = cx(
    "th-btn",
    "th-btn-" + variant,
    size === "small" && "th-btn-sm",
    block && "th-btn-block",
    className,
  );
  const content = (
    <>
      {loading ? (
        <span className="th-spinner" aria-hidden="true" />
      ) : icon ? (
        <Icon name={icon} size={20} />
      ) : null}
      <span>{children}</span>
    </>
  );

  if (href !== undefined) {
    if (disabled || loading) {
      return (
        <span
          className={classes}
          aria-disabled="true"
          aria-busy={loading ? "true" : undefined}
          aria-label={ariaLabel}
          style={style}
        >
          {content}
        </span>
      );
    }
    return (
      <Link href={href} className={classes} aria-label={ariaLabel} style={style} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading ? "true" : undefined}
      aria-label={ariaLabel}
      style={style}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
