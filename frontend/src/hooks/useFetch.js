import { useEffect, useState } from "react";
import { errorMessage } from "../api/client";

/** Runs `fetcher()` (an axios call) whenever `deps` change and tracks loading / error state. */
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetcher()
      .then((res) => alive && setState({ data: res.data, loading: false, error: "" }))
      .catch((err) => alive && setState({ data: null, loading: false, error: errorMessage(err) }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
