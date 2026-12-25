import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { apiError } from "@/services/api";

export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run<T>(action: () => Promise<T>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

export function useResource<T>(load: () => Promise<T>, pollMs = 0) {
  const focused = useIsFocused();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const current = useRef(0);
  const refresh = useCallback(async (quiet = false) => {
    const request = ++current.current;
    if (!quiet) setLoading(true);
    try {
      const result = await load();
      if (current.current === request) {
        setData(result);
        setError(undefined);
      }
    } catch (failure) {
      if (current.current === request) setError(apiError(failure));
    } finally {
      if (current.current === request) setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return refresh();
    });
    const timer = pollMs ? setInterval(() => {
      if (AppState.currentState === "active") void refresh(true);
    }, pollMs) : undefined;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh(true);
    });
    return () => {
      active = false;
      current.current += 1;
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused, pollMs, refresh]);
  return { data, error, loading, refresh };
}
