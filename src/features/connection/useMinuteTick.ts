"use client";

import { useEffect, useState } from "react";

/**
 * Re-renders the calling component every 60 s so that values derived from now() stay current.
 * The state is only ever set from the interval callback, never synchronously in the effect body.
 */
export function useMinuteTick(): void {
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}
