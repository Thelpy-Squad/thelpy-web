"use client";

import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";

export interface UseApiResult<T> {
  data: T | undefined;
  error: Error | undefined;
  /** True until the response for the current deps (or the latest reload) arrives. */
  loading: boolean;
  /** Fetches again; keeps the current data visible meanwhile. */
  reload: () => void;
}

interface State<T> {
  key: string;
  depsKey: string;
  data?: T;
  error?: Error;
}

/**
 * The only way screens fetch data:
 *   const { data, error, loading, reload } = useApi(() => api.patients.list(), []);
 * `deps` must be primitives (ids). With `pollMs` it refetches silently on that interval.
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: DependencyList,
  opts?: { pollMs?: number },
): UseApiResult<T> {
  const depsKey = JSON.stringify(deps);
  const [nonce, setNonce] = useState(0);
  const key = `${depsKey}#${nonce}`;
  const [state, setState] = useState<State<T>>({ key: "", depsKey: "" });
  const fetcherRef = useRef(fetcher);
  const pollMs = opts?.pollMs;

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let cancelled = false;
    fetcherRef.current().then(
      (data) => {
        if (!cancelled) setState({ key, depsKey, data });
      },
      (err: unknown) => {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setState((prev) => ({ key, depsKey, data: prev.depsKey === depsKey ? prev.data : undefined, error }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, depsKey]);

  useEffect(() => {
    if (!pollMs) return;
    let cancelled = false;
    const id = setInterval(() => {
      fetcherRef.current().then(
        (data) => {
          if (!cancelled) setState((prev) => (prev.depsKey === depsKey ? { ...prev, data, error: undefined } : prev));
        },
        () => {
          /* keep the last good data while polling */
        },
      );
    }, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pollMs, depsKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data: state.depsKey === depsKey ? state.data : undefined,
    error: state.key === key ? state.error : undefined,
    loading: state.key !== key,
    reload,
  };
}
