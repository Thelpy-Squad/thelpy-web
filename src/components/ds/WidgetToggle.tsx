"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { Switch } from "./Switch";
import { useControlled } from "./useControlled";

export interface WidgetToggleProps {
  icon?: string;
  title: string;
  description?: string;
  tags?: readonly string[];
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (v: boolean) => void;
  state?: "normal" | "locked" | "soon";
  action?: ReactNode;
  href?: string;
  linkLabel?: string;
  disabledHint?: string;
}

export function WidgetToggle({
  icon,
  title,
  description,
  tags,
  checked,
  defaultChecked,
  onChange,
  state = "normal",
  action,
  href,
  linkLabel,
  disabledHint,
}: WidgetToggleProps) {
  const [on, setOn] = useControlled(checked, !!defaultChecked);
  const locked = state === "locked";
  const soon = state === "soon";
  return (
    <div
      className={cx("th-card", "th-wtoggle", soon && "th-wtoggle-soon", href && "th-wtoggle-link")}
      title={!href ? disabledHint : undefined}
    >
      {href ? (
        <Link
          href={href}
          className="th-wtoggle-overlay"
          aria-label={linkLabel ?? title}
          title={linkLabel ?? title}
        />
      ) : null}
      <span className="th-widget-icon">
        <Icon name={icon || "widgets"} size={20} />
      </span>
      <div className="th-toggle-text">
        <p className="th-toggle-title">
          {title}
          {soon ? <span className="th-soon caption">Wkrótce</span> : null}
        </p>
        {description ? <p className="body-sm th-muted">{description}</p> : null}
        {tags && tags.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
            {tags.map((tag) => (
              <span key={tag} className="caption t-tag">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        {locked ? (
          <p className="th-toggle-lock caption">
            <Icon name="lock" size={16} />
            Zawsze widoczne dla pacjenta
          </p>
        ) : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0, position: "relative", zIndex: 1 }}>
        {action}
        <Switch
          checked={locked ? true : soon ? false : on}
          disabled={locked || soon}
          label={title}
          onClick={() => {
            setOn(!on);
            if (onChange) onChange(!on);
          }}
        />
      </div>
    </div>
  );
}
