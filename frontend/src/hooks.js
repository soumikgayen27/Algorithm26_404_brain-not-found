import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from './api';

// What a page should see right now. When `path` has just changed, the request has not started yet,
// so the old state belongs to a different path: report "loading" instead of "no data, not loading".
export function viewOf(state, path) {
  if (state.path !== path) return { data: null, error: '', loading: !!path };
  return { data: state.data, error: state.error, loading: state.loading };
}

// Loads GET `path`. Pass null to skip. Call reload() to fetch again.
export function useFetch(path) {
  const [state, setState] = useState({ path, data: null, error: '', loading: !!path });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) { setState({ path, data: null, error: '', loading: false }); return; }
    let alive = true;
    // Keep the current data while reloading the same path; drop it when the path is different.
    setState((s) => (s.path === path ? { ...s, loading: true, error: '' } : { path, data: null, error: '', loading: true }));
    api(path)
      .then((data) => alive && setState({ path, data, error: '', loading: false }))
      .catch((e) => alive && setState({ path, data: null, error: e.message, loading: false }));
    return () => { alive = false; };
  }, [path, tick]);

  return { ...viewOf(state, path), reload: () => setTick((n) => n + 1) };
}

// The chosen tournament lives in the address (?tournament=5), so links and refreshes keep it.
// With auto = true, a sensible default is picked: an ongoing tournament first, then a completed one.
export function useSelectedTournament(tournaments, auto = true) {
  const [params, setParams] = useSearchParams();
  const list = tournaments || [];
  const raw = params.get('tournament') || '';
  const valid = list.some((t) => String(t.id) === raw);
  const fallback = auto ? (list.find((t) => t.status === 'ongoing') || list.find((t) => t.status === 'completed') || list[0]) : null;
  const id = valid ? raw : fallback ? String(fallback.id) : '';
  const setId = (v) => setParams(v ? { tournament: String(v) } : {}, { replace: true });
  return [id, setId];
}
