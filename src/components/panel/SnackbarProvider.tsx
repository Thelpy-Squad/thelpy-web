"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Snackbar } from "@/components/ds/Snackbar";

const HIDE_AFTER_MS = 4000;

interface SnackbarApi {
  show(text: string): void;
}

const SnackbarContext = createContext<SnackbarApi | null>(null);

/** One ds Snackbar at the bottom centre; auto-hides after 4 s. */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    seq.current += 1;
    setMessage({ text, id: seq.current });
    timer.current = setTimeout(() => setMessage(null), HIDE_AFTER_MS);
  }, []);

  const value = useMemo(() => ({ show }), [show]);
  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <div className="t-snackbar-host">{message ? <Snackbar key={message.id} text={message.text} /> : null}</div>
    </SnackbarContext.Provider>
  );
}

/** const { show } = useSnackbar(); show('Zapisano zmiany'); */
export function useSnackbar(): SnackbarApi {
  const v = useContext(SnackbarContext);
  if (!v) throw new Error("useSnackbar must be used inside <SnackbarProvider>");
  return v;
}
