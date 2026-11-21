import { cx } from "./cx";
import { Icon } from "./Icon";

export interface ChipProps {
  label: string;
  icon?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function Chip({ label, icon, selected, disabled, onClick }: ChipProps) {
  return (
    <button
      type="button"
      className={cx("th-chip", selected && "th-chip-on")}
      aria-pressed={selected ? "true" : "false"}
      disabled={disabled}
      onClick={onClick}
    >
      {icon ? <Icon name={icon} size={18} /> : selected ? <Icon name="check" size={18} /> : null}
      <span>{label}</span>
    </button>
  );
}

export const EmotionChip = Chip;
export type EmotionChipProps = ChipProps;
