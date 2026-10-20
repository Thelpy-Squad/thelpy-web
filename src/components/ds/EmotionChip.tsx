import { cx } from "./cx";
import { Icon } from "./Icon";

export interface EmotionChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function EmotionChip({ label, selected, disabled, onClick }: EmotionChipProps) {
  return (
    <button
      type="button"
      className={cx("th-chip", selected && "th-chip-on")}
      aria-pressed={selected ? "true" : "false"}
      disabled={disabled}
      onClick={onClick}
    >
      {selected ? <Icon name="check" size={18} /> : null}
      <span>{label}</span>
    </button>
  );
}
