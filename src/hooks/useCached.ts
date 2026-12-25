"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const memory = new Map<string, unknown>();
const loading = new Map<string, Promise<unknown>>();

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

  const run = useCallback(async (share: boolean) => {
    try {
      // Parts of a screen that open together and need the same data share one request
      let request = share ? (loading.get(key) as Promise<T> | undefined) : undefined;
      if (!request) {
        request = loadRef.current();
        loading.set(key, request);
        const done = () => loading.get(key) === request && loading.delete(key);
        request.then(done, done);
      }
      const fresh = await request;
      memory.set(key, fresh);
      if (keyRef.current !== key) return; // a different screen's data by now
      setData(fresh);
      setFailed(false);
    } catch {
      if (keyRef.current === key) setFailed(true);
    }
  }, [key]);

  // Always asks again, so it shows what was just saved
  const reload = useCallback(() => run(false), [run]);

  useEffect(() => {
    const open = () => run(true);
    setData((memory.get(key) as T | undefined) ?? null);
    open();
    window.addEventListener("online", open);
    return () => window.removeEventListener("online", open);
  }, [key, run]);

  return { data, failed, reload };
}
