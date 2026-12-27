(function (root) {
  const CATS = ['Glass', 'Books', 'Tools', 'Textiles'];
  const RANGE = { Glass: [5, 20], Books: [3, 15], Tools: [8, 30], Textiles: [4, 18] };
  const MAX_STRIKES = 3;

  function rand(state) {
    let x = state.rng;
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    state.rng = x;
    return x / 4294967296;
  }

  function createGame(seed) {
    return { rng: (seed >>> 0) || 1, score: 0, strikes: 0, cleared: 0, over: false, current: null, MAX_STRIKES };
  }

  function timeLimit(state) {
    return Math.max(4, 10 - state.cleared * 0.2);
  }

  function nextItem(state) {
    if (state.over) return null;
    const cat = CATS[Math.floor(rand(state) * CATS.length)];
    const [lo, hi] = RANGE[cat];
    const value = lo + Math.floor(rand(state) * (hi - lo + 1));
    state.current = { cat, value, limit: timeLimit(state) };
    return state.current;
  }

  function strike(state) {
    state.strikes++;
    if (state.strikes >= MAX_STRIKES) state.over = true;
  }

  function answer(state, cat) {
    if (state.over || !state.current) return { correct: false, gained: 0 };
    if (cat === state.current.cat) {
      const gained = state.current.value;
      state.score += gained;
      state.cleared++;
      state.current = null;
      return { correct: true, gained };
    }
    strike(state);
    return { correct: false, gained: 0 };
  }

  function timeout(state) {
    if (state.over || !state.current) return { correct: false, gained: 0 };
    state.current = null;
    strike(state);
    return { correct: false, gained: 0 };
  }

  const api = { CATS, RANGE, MAX_STRIKES, createGame, nextItem, answer, timeout, timeLimit, rand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EstateLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
