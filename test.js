const L = require('./logic.js');
const { ITEMS } = require('./items.js');
const assert = require('assert');

let passed = 0;

function test(name, fn) {
  fn();
  passed++;
  console.log('ok -', name);
}

function newGame(seed) {
  return L.createGame(seed, ITEMS);
}

function ensureCurrent(s) {
  if (!s.current) L.nextItem(s);
  return s.current;
}

test('fixed seed is deterministic', () => {
  const run = () => {
    const s = newGame(42);
    const out = [];
    for (let i = 0; i < 20; i++) {
      out.push(L.nextItem(s).cat + L.nextItem(s).value);
    }
    return out;
  };
  assert.deepStrictEqual(run(), run());
});

test('item values stay within category range', () => {
  const s = newGame(7);
  for (let i = 0; i < 2000; i++) {
    const it = ensureCurrent(s);
    const [lo, hi] = L.RANGE[it.cat];
    if (it.hot) assert.ok(it.value >= lo * L.HOT_MULT && it.value <= hi * L.HOT_MULT, `hot ${it.cat}: ${it.value}`);
    else assert.ok(it.value >= lo && it.value <= hi, `${it.cat} out of range: ${it.value}`);
    L.answer(s, it.cat);
    if (s.estateComplete) L.startNextEstate(s);
  }
});

test('correct bin scores value and advances to next lot', () => {
  const s = newGame(1);
  const it = ensureCurrent(s);
  const r = L.answer(s, it.cat);
  assert.strictEqual(r.correct, true);
  assert.strictEqual(s.score, it.value);
  assert.strictEqual(s.cleared, 1);
  assert.strictEqual(s.lotsInEstate, 1);
  assert.notStrictEqual(s.current, it, 'should draw the next lot');
});

test('wrong bin adds a strike and keeps item', () => {
  const s = newGame(2);
  const it = ensureCurrent(s);
  const wrong = L.CATS.find((c) => c !== it.cat);
  const r = L.answer(s, wrong);
  assert.strictEqual(r.correct, false);
  assert.strictEqual(s.current, it);
  assert.strictEqual(s.strikes, 1);
  assert.strictEqual(s.score, 0);
});

test('timeout adds a strike and clears item', () => {
  const s = newGame(3);
  ensureCurrent(s);
  L.timeout(s);
  assert.strictEqual(s.current, null);
  assert.strictEqual(s.strikes, 1);
  assert.strictEqual(s.lotsInEstate, 0);
});

test('final strike ends game and blocks input', () => {
  const s = newGame(4);
  for (let i = 0; i < L.MAX_STRIKES; i++) {
    ensureCurrent(s);
    L.timeout(s);
  }
  assert.strictEqual(s.over, true);
  assert.strictEqual(s.strikes, L.MAX_STRIKES);
  assert.strictEqual(L.nextItem(s), null);
  assert.strictEqual(L.answer(s, 'Glass').correct, false);
});

test('timeLimit starts at 10s and hits the 4s floor', () => {
  const s = newGame(5);
  assert.strictEqual(L.timeLimit(s), 10);
  s.lotsInEstate = 100;
  assert.strictEqual(L.timeLimit(s), 4);
});

test('300-seed soak preserves invariants and always ends', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const s = newGame(seed * 2654435761);
    let guard = 0;

    while (!s.over && guard++ < 5000) {
      if (s.estateComplete) {
        L.startNextEstate(s);
        continue;
      }

      const it = ensureCurrent(s);
      assert.ok(it && L.CATS.includes(it.cat), 'current item must be valid');

      const roll = L.rand(s);
      if (roll < 0.8) {
        L.answer(s, it.cat);
      } else if (roll < 0.9) {
        const wrong = L.CATS.find((c) => c !== it.cat);
        L.answer(s, wrong);
      } else {
        L.timeout(s);
      }

      if (s.estateComplete) L.startNextEstate(s);
      assert.ok(s.score >= 0 && s.strikes >= 0 && s.strikes <= L.MAX_STRIKES);
      assert.ok(s.lotsInEstate <= L.ESTATE_LOTS);
    }

    assert.ok(s.over, `seed ${seed} never ended`);
  }
});

test('rival snipes are counted and never count toward the estate', () => {
  const s = newGame(11);
  for (let i = 0; i < 300 && !s.over; i++) {
    const before = s.lotsInEstate;
    L.nextItem(s);
    assert.strictEqual(s.lotsInEstate, before);
    if (s.over) break;
    L.answer(s, s.current.cat);
    if (s.estateComplete) L.startNextEstate(s);
  }
  assert.ok(s.rivalWins > 0, 'expected some snipes over 300 lots');
  assert.ok(s.rivalCash > 0);
});

test('hot finds pay HOT_MULT and are counted', () => {
  const s = newGame(21);
  let hotSeen = 0;
  for (let i = 0; i < 1000 && !s.over; i++) {
    const it = ensureCurrent(s);
    const r = L.answer(s, it.cat);
    if (it.hot) { hotSeen++; assert.ok(r.gained >= it.value); }
    if (s.estateComplete) L.startNextEstate(s);
  }
  assert.strictEqual(s.hotFinds, hotSeen);
  assert.ok(hotSeen > 0);
});

test('rush bonus applies under half the time limit', () => {
  const s = newGame(31);
  const it = ensureCurrent(s);
  const r = L.answer(s, it.cat, it.limit * 500 - 1);
  assert.ok(r.correct);
  assert.ok(r.bonus > 1, 'expected rush bonus');
  assert.strictEqual(r.gained, Math.max(1, Math.round(it.value * r.mult * r.bonus)));
});

test('combo multiplier escalates at 3 and 6 in a row', () => {
  const s = newGame(41);
  for (let i = 0; i < 6; i++) {
    const it = ensureCurrent(s);
    const r = L.answer(s, it.cat);
    assert.ok(r.correct);
    if (i === 2) assert.strictEqual(r.mult, 1.5, 'combo 3 should be x1.5');
    if (i === 5) assert.strictEqual(r.mult, 2, 'combo 6 should be x2');
  }
});

test('rush picks are tallied and wrong picks do not count', () => {
  const s = newGame(51);
  const it = ensureCurrent(s);
  const r = L.answer(s, it.cat, it.limit * 500 - 1);
  assert.ok(r.correct);
  assert.ok(r.bonus > 1);
  assert.strictEqual(s.rushes, 1);
  assert.strictEqual(L.summary(s).rushes, 1);

  const it2 = ensureCurrent(s);
  const wrong = L.CATS.find((c) => c !== it2.cat);
  L.answer(s, wrong);
  assert.strictEqual(s.rushes, 1);
});

console.log(`\n${passed}/${passed} tests passed`);