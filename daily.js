/* Estate Sale Sorter — deterministic daily challenge seed and best score. */
(function (root) {
  'use strict';

  function key(d) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dateSeed(d) {
    d = d || new Date();
    const str = key(d);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function bestStore(d) {
    return 'ess.daily.' + key(d || new Date());
  }

  function getDailyBest(d) {
    try {
      const raw = root.localStorage && root.localStorage.getItem(bestStore(d));
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch (e) { return 0; }
  }

  function setDailyBest(d, score) {
    try {
      if (root.localStorage && score > 0) root.localStorage.setItem(bestStore(d), String(score));
    } catch (e) { /* private mode */ }
  }

  const api = { key, dateSeed, getDailyBest, setDailyBest };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Daily = api;
})(typeof window !== 'undefined' ? window : globalThis);