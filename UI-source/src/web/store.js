// Everything a reader saves. Lives in localStorage; mirrored to Firestore when
// signed in with Google (see cloud.js).
//   titles[id] = { item, later, fav, chapter, viewedAt, t }
//   files[name] = { page, pages, t }
// `t` is the last change; on sync the newer entry wins, so removals are stored
// as false / null instead of deleting the key.
import { useEffect, useState } from "react";

const KEY = "gladhwa:web";
const empty = () => ({ owner: null, titles: {}, files: {} });

function load() {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return empty();
  }
}

let state = load();
const listeners = new Set();

function commit(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: keep in memory */
  }
  listeners.forEach((fn) => fn(state));
}

export const getState = () => state;
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function useStore() {
  const [s, set] = useState(state);
  useEffect(() => {
    set(state);
    return subscribe(set);
  }, []);
  return s;
}

export function patchTitle(item, patch) {
  const prev = state.titles[item.id] || {};
  commit({ ...state, titles: { ...state.titles, [item.id]: { ...prev, ...patch, item, t: Date.now() } } });
}
export function saveFile(name, patch) {
  commit({ ...state, files: { ...state.files, [name]: { ...state.files[name], ...patch, t: Date.now() } } });
}
export function clearHistory() {
  const titles = {};
  for (const [id, e] of Object.entries(state.titles)) titles[id] = { ...e, viewedAt: null, t: Date.now() };
  commit({ ...state, titles });
}

const newest = (a = {}, b = {}) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || (v.t || 0) > (out[k].t || 0)) out[k] = v;
  return out;
};

/** Merge the cloud copy for `uid`. Another account's data is never mixed in. */
export function adopt(uid, remote) {
  const base = state.owner && state.owner !== uid ? empty() : state;
  commit({ owner: uid, titles: newest(base.titles, remote?.titles), files: newest(base.files, remote?.files) });
}
