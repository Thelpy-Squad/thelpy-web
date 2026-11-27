"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../api";
import type { GoogleAuthInput, LoginResult, Therapist, UpdateTherapistInput } from "../api/types";

export interface SessionContextValue {
  therapist: Therapist | null;
  status: "loading" | "authenticated" | "anonymous";
  /** True after logout() was called in this tab (the guard then skips the ?next= return path). */
  loggedOut: boolean;
  login(email: string, password: string): Promise<LoginResult>;
  loginGoogle(input: GoogleAuthInput): Promise<LoginResult>;
  logout(): Promise<void>;
  updateProfile(input: UpdateTherapistInput): Promise<Therapist>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [therapist, setTherapist] = useState<Therapist | null>(null);
  const [status, setStatus] = useState<SessionContextValue["status"]>("loading");
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let me: Therapist | null = null;
      try {
        me = await api.auth.me();
      } catch {
        me = null;
      }
      if (!me) {
        // Stale or missing cookie: clear it before anyone redirects to /login (the proxy would bounce back).
        try {
          await api.auth.logout();
        } catch {
          /* ignore */
        }
      }
      if (cancelled) return;
      setTherapist(me);
      setStatus(me ? "authenticated" : "anonymous");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api.auth.login(email, password);
    if (r.ok) {
      setLoggedOut(false);
      setTherapist(r.therapist);
      setStatus("authenticated");
    }
    return r;
  }, []);

  const loginGoogle = useCallback(async (input: GoogleAuthInput) => {
    const r = await api.auth.loginGoogle(input);
    if (r.ok) {
      setLoggedOut(false);
      setTherapist(r.therapist);
      setStatus("authenticated");
    }
    return r;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setLoggedOut(true);
      setTherapist(null);
      setStatus("anonymous");
    }
  }, []);

  const updateProfile = useCallback(async (input: UpdateTherapistInput) => {
    const updated = await api.auth.updateProfile(input);
    setTherapist(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ therapist, status, loggedOut, login, loginGoogle, logout, updateProfile }),
    [therapist, status, loggedOut, login, loginGoogle, logout, updateProfile],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Current session: { therapist, status, login, logout }. */
export function useSession(): SessionContextValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession must be used inside <AuthProvider>");
  return v;
}
