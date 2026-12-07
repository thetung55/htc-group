"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { extractErrorMessage } from "@/lib/error";
import type { ApiResponse } from "@/types/api";

/**
 * Loads data whenever `key` changes (key = serialized query). `loading` is derived
 * (last result belongs to an older key), so no synchronous setState inside the effect.
 * Pass key = null to skip loading (e.g. no permission / no id yet).
 */
export function useApi<T>(key: string | null, fetcher: () => Promise<ApiResponse<T>>) {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<{ key: string; data: T | null; error: string | null } | null>(null);
  const fullKey = key === null ? null : `${key}#${nonce}`;
  const run = useEffectEvent(fetcher);

  useEffect(() => {
    if (fullKey === null) return;
    let alive = true;
    run()
      .then((r) => alive && setResult({ key: fullKey, data: r.success ? r.data : null, error: r.success ? null : r.message }))
      .catch((e) => alive && setResult({ key: fullKey, data: null, error: extractErrorMessage(e) }));
    return () => { alive = false; };
  }, [fullKey]);

  const current = result && result.key === fullKey ? result : null;
  return {
    /** Last loaded data (kept while reloading so tables do not flicker). */
    data: result?.data ?? null,
    error: current?.error ?? null,
    loading: fullKey !== null && current === null,
    reload: () => setNonce((n) => n + 1),
  };
}
