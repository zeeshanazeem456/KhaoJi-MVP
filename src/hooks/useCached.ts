"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const memory = new Map<string, unknown>();

/**
 * Loads data and remembers it while the site is open, so going back to a screen
 * shows the last result at once and then refreshes it quietly. Tries again when the internet comes back.
 * `load` should throw when the request fails.
 */
export function useCached<T>(key: string, load: () => Promise<T>) {
  const [data, setData] = useState<T | null>((memory.get(key) as T | undefined) ?? null);
  const [failed, setFailed] = useState(false);
  const loadRef = useRef(load);
  const keyRef = useRef(key);
  loadRef.current = load;
  keyRef.current = key;

  const reload = useCallback(async () => {
    try {
      const fresh = await loadRef.current();
      memory.set(key, fresh);
      if (keyRef.current !== key) return; // a different screen's data by now
      setData(fresh);
      setFailed(false);
    } catch {
      if (keyRef.current === key) setFailed(true);
    }
  }, [key]);

  useEffect(() => {
    setData((memory.get(key) as T | undefined) ?? null);
    reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, [key, reload]);

  return { data, failed, reload };
}
