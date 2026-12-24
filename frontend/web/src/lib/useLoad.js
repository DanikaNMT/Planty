import { useCallback, useEffect, useRef, useState } from 'react';

/** Loads something when the page opens. Keeps showing the old data while it reloads. */
export function useLoad(load, deps = []) {
  const [state, setState] = useState({ data: null, error: null });
  const latest = useRef(0);

  const reload = useCallback(() => {
    const call = ++latest.current;
    return load().then(
      (data) => { if (call === latest.current) setState({ data, error: null }); },
      (error) => { if (call === latest.current) setState((s) => ({ ...s, error })); }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    setState({ data: null, error: null });
    reload();
    return () => { latest.current++; };
  }, [reload]);

  const setData = (change) => setState((s) => ({ ...s, data: typeof change === 'function' ? change(s.data) : change }));
  return { ...state, loading: !state.data && !state.error, reload, setData };
}

/** Runs an action once at a time and remembers what went wrong. */
export function useAction(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function run(...args) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try { return await action(...args); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return { run, busy, error, setError };
}
