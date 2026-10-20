"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal dialog portalled to <body>. While open: #panel-app is inert, focus is trapped,
 * Esc calls onClose, focus is restored on close. A scrim click does nothing.
 */
export function Dialog({
  labelledBy,
  describedBy,
  onClose,
  children,
}: {
  labelledBy: string;
  describedBy?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const app = document.getElementById("panel-app");
    app?.setAttribute("inert", "");
    const node = ref.current;
    const first = node?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? node)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const a = items[0];
      const z = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === a || !node.contains(document.activeElement))) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && (document.activeElement === z || !node.contains(document.activeElement))) {
        e.preventDefault();
        a.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      app?.removeAttribute("inert");
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="t-dialog-scrim">
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        style={{
          width: "100%",
          maxWidth: "560px",
          boxSizing: "border-box",
          padding: "32px",
          borderRadius: "24px",
          background: "var(--surface)",
          boxShadow: "0 24px 64px rgba(18,24,22,0.18)",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        {children}
      </section>
    </div>,
    document.body,
  );
}
