"use client";

import Link from "next/link";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { Button } from "@/components/ds";
import { BrandLogo } from "@/components/panel";

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  /** With href the item is a next/link; without it the item is an inert button (aria-disabled). */
  href?: string;
}

export interface WebSidebarProps {
  items?: NavItem[];
  active?: string;
  therapist?: string;
  center?: string;
  /** When set, the footer gets a trailing logout icon button ("Wyloguj się"). */
  onLogout?: () => void;
}

const DEFAULT_ITEMS: NavItem[] = [];

export function WebSidebar({ items = DEFAULT_ITEMS, active, therapist, center, onLogout }: WebSidebarProps) {
  const current = active ?? items[0]?.id;
  return (
    <aside className="th-side">
      <div style={{ display: "flex", alignItems: "center", gap: "2px", justifyContent: "center"}}>
        <BrandLogo width={80}></BrandLogo>
      </div>

      <nav className="th-side-nav">
        {items.map((it) => {
          const on = it.id === current;
          const className = cx("th-side-item", on && "th-side-item-on");
          const inner = (
            <>
              <Icon name={it.icon} size={20} fill={on} />
              <span>{it.label}</span>
            </>
          );
          return it.href ? (
            <Link key={it.id} href={it.href} className={className} aria-current={on ? "page" : undefined}>
              {inner}
            </Link>
          ) : (
            <button
              key={it.id}
              type="button"
              className={className}
              aria-current={on ? "page" : undefined}
              aria-disabled="true"
            >
              {inner}
            </button>
          );
        })}
      </nav>
      <div className="th-side-foot">
        {/*<Icon name="account_circle" />
        <div>
          <p className="label">{therapist || "Terapeuta"}</p>
          <p className="caption th-muted">{center || "Centrum psychoterapii"}</p>
        </div>*/}
        {onLogout ? (
          /*<button
            type="button"
            className="th-iconbtn"
            aria-label="Wyloguj się"
            title="Wyloguj się"
            style={{ marginLeft: "auto" }}
            onClick={onLogout}
          >
            <Icon name="logout" size={20} />
          </button>*/
          <Button variant="filled" type="submit" block onClick={onLogout} size={"small"}>
            Wyloguj się
          </Button>
        ) : null}
      </div>
    </aside>
  );
}
