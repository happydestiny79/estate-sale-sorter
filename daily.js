/* Estate Sale Sorter — deterministic daily challenge seed and best score. */
(function (root) {
  'use strict';

  function key(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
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

  const STREAK_KEY = 'ess.dailyStreak';

  function history(days) {
    days = days || 7;
    const out = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      out.push({ date: key(d), label: d.toLocaleDateString(undefined, { weekday: 'short' }), best: getDailyBest(d), isToday: i === 0 });
    }
    return out;
  }

  function getStreak() {
    try {
      const n = Number(root.localStorage && root.localStorage.getItem(STREAK_KEY));
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch (e) { return 0; }
  }

  // Record a completed daily and return the current streak. Same day = no double count.
  function recordDaily(d) {
    d = d || new Date();
    const today = key(d);
    const prev = getStreak();
    let streak = prev;
    try {
      const last = root.localStorage.getItem(STREAK_KEY + ':last');
      if (last && last !== today) {
        const diff = Math.round((new Date(today + 'T00:00:00Z') - new Date(last + 'T00:00:00Z')) / 86400000);
        streak = diff === 1 ? prev + 1 : 1;
      } else if (!last) {
        streak = 1;
      }
      root.localStorage.setItem(STREAK_KEY, String(streak));
      root.localStorage.setItem(STREAK_KEY + ':last', today);
    } catch (e) { /* private mode */ }
    return streak;
  }

  function setDailyBest(d, score) {
    try {
      if (root.localStorage && score > 0) root.localStorage.setItem(bestStore(d), String(score));
    } catch (e) { /* private mode */ }
  }

  const api = { key, dateSeed, getDailyBest, setDailyBest, history, getStreak, recordDaily };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Daily = api;
})(typeof window !== 'undefined' ? window : globalThis);