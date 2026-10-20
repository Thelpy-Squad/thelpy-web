import { cx } from "./cx";
import { Icon } from "./Icon";

/** Internal switch from bundle.js (not exported from the barrel; used by WidgetToggle). */
export interface SwitchProps {
  checked: boolean;
  disabled?: boolean;
  label?: string;
  onClick?: () => void;
}

export function Switch({ checked, disabled, label, onClick }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked ? "true" : "false"}
      aria-label={label}
      className={cx("th-switch", checked && "th-switch-on")}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="th-switch-thumb">{checked ? <Icon name="check" size={16} /> : null}</span>
    </button>
  );
}
