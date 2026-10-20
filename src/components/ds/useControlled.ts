"use client";

import { useState } from "react";

/** Port of bundle.js `useControlled`: controlled when `value !== undefined`, else internal state. */
export function useControlled<T>(value: T | undefined, initial: T): [T, (v: T) => void] {
  const [inner, setInner] = useState<T>(initial);
  const controlled = value !== undefined;
  return [
    controlled ? (value as T) : inner,
    (v: T) => {
      if (!controlled) setInner(v);
    },
  ];
}
