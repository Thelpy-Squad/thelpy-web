"use client";

import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { Switch } from "./Switch";
import { useControlled } from "./useControlled";

export interface WidgetToggleProps {
  icon?: string;
  title: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (v: boolean) => void;
  state?: "normal" | "locked" | "soon";
  action?: ReactNode;
}

export function WidgetToggle({
  icon,
  title,
  description,
  checked,
  defaultChecked,
  onChange,
  state = "normal",
  action,
}: WidgetToggleProps) {
  const [on, setOn] = useControlled(checked, !!defaultChecked);
  const locked = state === "locked";
  const soon = state === "soon";
  return (
    <div className={cx("th-card", "th-wtoggle", soon && "th-wtoggle-soon")}>
      <span className="th-widget-icon">
        <Icon name={icon || "widgets"} size={20} />
      </span>
      <div className="th-toggle-text">
        <p className="th-toggle-title">
          {title}
          {soon ? <span className="th-soon caption">Wkrótce</span> : null}
        </p>
        {description ? <p className="body-sm th-muted">{description}</p> : null}
        {locked ? (
          <p className="th-toggle-lock caption">
            <Icon name="lock" size={16} />
            Zawsze widoczne dla pacjenta
          </p>
        ) : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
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
