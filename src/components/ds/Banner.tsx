import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export interface BannerProps {
  tone?: "neutral" | "privacy" | "learning";
  title?: string;
  icon?: string;
  children?: ReactNode;
}

const BANNER_ICON = { neutral: "info", privacy: "lock", learning: "eco" } as const;

export function Banner({ tone = "neutral", title, icon, children }: BannerProps) {
  return (
    <div className={cx("th-banner", "th-banner-" + tone)} role="note">
      <Icon name={icon || BANNER_ICON[tone]} size={20} />
      <div className="body-sm">
        {title ? <strong className="th-banner-title">{title}</strong> : null}
        {children}
      </div>
    </div>
  );
}
