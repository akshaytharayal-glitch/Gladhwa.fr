import { useCallback, useEffect, useState } from "react";
import { fetchManhwa } from "@/lib/anilist";

const KEY = "gladhwa:mylist";

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Saved titles ("My List"), newest first. */
export function useMyList() {
  const [list, setList] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* keep the in-memory list */
    }
  }, [list]);
  const toggle = useCallback(
    (item) => setList((l) => (l.some((x) => x.id === item.id) ? l.filter((x) => x.id !== item.id) : [item, ...l])),
    []
  );
  const has = useCallback((id) => list.some((x) => x.id === id), [list]);
  return { list, toggle, has };
}

export function useManhwa(params, nonce = 0) {
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const key = JSON.stringify(params);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchManhwa(JSON.parse(key)).then(
      (items) => live && setState({ items, loading: false, error: null }),
      (err) => live && setState({ items: [], loading: false, error: err.message || "Could not load" })
    );
    return () => {
      live = false;
    };
  }, [key, nonce]);
  return state;
}
