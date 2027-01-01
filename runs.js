/* Estate Sale Sorter — recent run history. */
(function (root) {
  'use strict';

  const KEY = 'ess.runs';
  const LIMIT = 50;

  function load() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { /* corrupted storage: start fresh */ }
    return [];
  }

  function save(list) {
    try { root.localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* private mode */ }
  }

  function record(run, limit) {
    const list = load();
    const entry = Object.assign({ ts: Date.now(), key: new Date().toISOString().slice(0, 10) }, run || {});
    list.unshift(entry);
    const trimmed = list.slice(0, limit || LIMIT);
    save(trimmed);
    return trimmed;
  }

  function recent(n) {
    return load().slice(0, n || 5);
  }

  const api = { record, recent, load };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Runs = api;
})(typeof window !== 'undefined' ? window : globalThis);
