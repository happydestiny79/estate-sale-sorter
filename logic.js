/*
 * Estate Sale Sorter — pure game logic.
 * No DOM, no timers, no audio. The UI (app.js) owns pacing and feedback.
 */
(function (root) {
  'use strict';

  const CATS = ['Glass', 'Books', 'Tools', 'Textiles'];
  const MAX_STRIKES = 4;
  const ESTATE_LOTS = 8;
  const RANGE = { Glass: [4, 26], Books: [3, 26], Tools: [6, 36], Textiles: [4, 32] };

  // xorshift32 — tiny, fast, deterministic.
  function rand(state) {
    let x = state.rng;
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    state.rng = x;
    return x / 4294967296;
  }

  function createGame(seed, items) {
    if (!items) throw new Error('createGame(seed, items): items are required');
    return {
      rng: (seed >>> 0) || 0x9e3779b9,
      items,
      score: 0,
      strikes: 0,
      cleared: 0,
      rivalWins: 0,
      rivalCash: 0,
      hotFinds: 0,
      rushes: 0,
      combo: 0,
      bestCombo: 0,
      estate: 1,
      lotsInEstate: 0,
      estateCash: 0,
      over: false,
      estateComplete: false,
      current: null,
      lastResult: null,
      stats: { correct: 0, wrong: 0, timeout: 0 }
    };
  }

  // 10s on the first lot, easing down to a 4s floor as the run goes on.
  function timeLimit(state) {
    return Math.max(4, 10 - (state.estate - 1) * 0.6 - state.lotsInEstate * 0.3);
  }

  function comboMultiplier(combo) {
    if (combo >= 6) return 2;
    if (combo >= 3) return 1.5;
    return 1;
  }

  // Chance a rival collector snipes the next lot before the player sees it.
  function snipeChance(state) {
    return Math.min(0.25, 0.04 + (state.estate - 1) * 0.02);
  }

  // Hot finds: rare lots that pay HOT_MULT times their normal appraisal.
  const HOT_CHANCE = 0.1;
  const HOT_MULT = 3;

  function drawLot(state) {
    let cat = CATS[Math.floor(rand(state) * CATS.length)];
    if (state.current && cat === state.current.cat) {
      const others = CATS.filter(c => c !== cat);
      cat = others[Math.floor(rand(state) * others.length)];
    }
    const pool = state.items[cat];
    if (!pool || !pool.length) throw new Error('No items for category: ' + cat);
    const def = pool[Math.floor(rand(state) * pool.length)];
    const range = RANGE[cat];
    let value = Math.max(range[0], Math.min(range[1], Math.round(def.base * (0.85 + rand(state) * 0.3))));
    const hot = rand(state) < HOT_CHANCE;
    if (hot) value *= HOT_MULT;
    return { def, cat, value, hot };
  }

  function nextItem(state) {
    if (state.over || state.estateComplete) return null;

    let lot = drawLot(state);
    // A rival can grab the lot before it reaches the table. Sniped lots don't count toward the estate.
    while (rand(state) < snipeChance(state)) {
      state.rivalWins++;
      state.rivalCash += lot.value;
      state.lastSnipe = { name: lot.def.name, value: lot.value, hot: lot.hot };
      lot = drawLot(state);
    }

    const limit = timeLimit(state);
    state.current = Object.assign({}, lot.def, { cat: lot.cat, value: lot.value, hot: lot.hot, limit });
    return state.current;
  }

  function strike(state) {
    state.strikes++;
    state.combo = 0;
    if (state.strikes >= MAX_STRIKES) state.over = true;
  }

  // elapsedMs is optional; pass it for the "rush" bonus. Omit it to score plain.
  function answer(state, cat, elapsedMs) {
    if (state.over || !state.current) return { correct: false, gained: 0, reason: 'none' };

    const it = state.current;
    const elapsed = Number.isFinite(elapsedMs) ? elapsedMs : 0;
    const rush = elapsed > 0 && elapsed < it.limit * 500;

    if (cat === it.cat) {
      const newCombo = state.combo + 1;
      const mult = comboMultiplier(newCombo);
      const bonus = rush ? 1.25 : 1;
      const gained = Math.max(1, Math.round(it.value * mult * bonus));

      state.score += gained;
      if (it.hot) state.hotFinds++;
      if (rush) state.rushes++;
      state.estateCash += gained;
      state.cleared++;
      state.lotsInEstate++;
      state.combo = newCombo;
      state.bestCombo = Math.max(state.bestCombo, newCombo);
      state.stats.correct++;

      state.current = null;
      state.lastResult = {
        correct: true, gained, value: it.value, mult, bonus, combo: newCombo,
        reason: 'correct', strikes: state.strikes, over: false, estateComplete: false
      };

      if (state.lotsInEstate >= ESTATE_LOTS) {
        state.estateComplete = true;
        state.lastResult.estateComplete = true;
      } else {
        nextItem(state);
      }
      return state.lastResult;
    }

    strike(state);
    state.lastResult = {
      correct: false, gained: 0, value: it.value, reason: 'wrong',
      strikes: state.strikes, over: state.over, estateComplete: false
    };
    return state.lastResult;
  }

  function timeout(state) {
    if (state.over || !state.current) return { correct: false, gained: 0, reason: 'none' };
    const it = state.current;
    strike(state);
    state.current = null;
    state.lastResult = {
      correct: false, gained: 0, value: it.value, reason: 'timeout',
      strikes: state.strikes, over: state.over, estateComplete: false
    };
    return state.lastResult;
  }

  // Move to the next estate, keeping score/strikes. Returns the new item or null.
  function startNextEstate(state) {
    if (state.over) return null;
    state.estate++;
    state.lotsInEstate = 0;
    state.estateCash = 0;
    state.combo = 0;
    state.estateComplete = false;
    state.current = null;
    return nextItem(state);
  }

  function summary(state) {
    return {
      estate: state.estate,
      estateCash: state.estateCash,
      total: state.score,
      bestCombo: state.bestCombo,
      lots: state.cleared,
      strikes: state.strikes,
      rushes: state.rushes
    };
  }

  const api = {
    CATS, RANGE, MAX_STRIKES, ESTATE_LOTS,
    createGame, nextItem, answer, timeout, startNextEstate, summary, timeLimit, comboMultiplier, rand, HOT_MULT
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EstateLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
