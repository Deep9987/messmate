"use client";

import { useEffect, useState } from "react";

/** Current time that re-renders every `interval` ms (keeps render functions pure) */
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}
