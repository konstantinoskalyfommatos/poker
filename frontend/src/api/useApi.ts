import { useEffect, useMemo, useState } from "react";

import { getJson, type Params } from "./client";

export interface Query<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  reload: () => void;
}

interface Snapshot<T> {
  key: string;
  data: T | null;
  error: Error | null;
}

/** GET one endpoint. Pass `null` as the path to wait for a required id. */
export function useApi<T>(path: string | null, params: Params = {}): Query<T> {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ key: "", data: null, error: null });

  // Serialise the params: a fresh object literal every render would loop.
  const paramsKey = JSON.stringify(params);
  const stableParams = useMemo(() => JSON.parse(paramsKey) as Params, [paramsKey]);
  // Loading is derived: a snapshot is current only if it answers this exact request.
  const requestKey = `${path ?? ""}|${paramsKey}|${version}`;

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    getJson<T>(path, stableParams, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setSnapshot({ key: requestKey, data: result, error: null });
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setSnapshot({ key: requestKey, data: null, error: cause as Error });
        }
      });
    return () => controller.abort();
  }, [path, stableParams, requestKey]);

  return {
    data: snapshot.data,
    error: snapshot.error,
    loading: path !== null && snapshot.key !== requestKey,
    reload: () => setVersion((value) => value + 1),
  };
}
