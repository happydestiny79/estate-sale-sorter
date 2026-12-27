const L = require('./logic.js');
const assert = require('assert');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('fixed seed is deterministic', () => {
  const run = () => { const s = L.createGame(42); const out = []; for (let i = 0; i < 20; i++) out.push(L.nextItem(s).cat + L.nextItem(s).value); return out; };
  assert.deepStrictEqual(run(), run());
});

test('item values stay within category range', () => {
  const s = L.createGame(7);
  for (let i = 0; i < 2000; i++) {
    const it = L.nextItem(s);
    const [lo, hi] = L.RANGE[it.cat];
    assert.ok(it.value >= lo && it.value <= hi, `${it.cat} ${it.value}`);
    L.answer(s, it.cat);
  }
});

test('correct bin scores value and clears item', () => {
  const s = L.createGame(1);
  const it = L.nextItem(s);
  const r = L.answer(s, it.cat);
  assert.strictEqual(r.correct, true);
  assert.strictEqual(s.score, it.value);
  assert.strictEqual(s.cleared, 1);
  assert.strictEqual(s.current, null);
});

test('wrong bin adds a strike and keeps item', () => {
  const s = L.createGame(1);
  const it = L.nextItem(s);
  const wrong = L.CATS.find(c => c !== it.cat);
  L.answer(s, wrong);
  assert.strictEqual(s.strikes, 1);
  assert.strictEqual(s.score, 0);
  assert.deepStrictEqual(s.current, it);
});

test('timeout adds a strike and clears item', () => {
  const s = L.createGame(1);
  L.nextItem(s);
  L.timeout(s);
  assert.strictEqual(s.strikes, 1);
  assert.strictEqual(s.current, null);
});

test('third strike ends game and blocks further input', () => {
  const s = L.createGame(3);
  for (let i = 0; i < L.MAX_STRIKES; i++) { L.nextItem(s); L.timeout(s); }
  assert.strictEqual(s.over, true);
  assert.strictEqual(L.nextItem(s), null);
  const r = L.answer(s, 'Glass');
  assert.strictEqual(r.correct, false);
  assert.strictEqual(s.strikes, L.MAX_STRIKES);
});

test('time limit shrinks but never below 4s', () => {
  const s = L.createGame(1);
  assert.strictEqual(L.timeLimit(s), 10);
  s.cleared = 100;
  assert.strictEqual(L.timeLimit(s), 4);
});

test('soak: random play keeps invariants', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const s = L.createGame(seed * 2654435761);
    let guard = 0;
    while (!s.over && guard++ < 5000) {
      const it = L.nextItem(s);
      assert.ok(it && L.CATS.includes(it.cat));
      assert.ok(s.strikes < L.MAX_STRIKES || s.over);
      if (L.rand(s) < 0.8) L.answer(s, it.cat); else L.answer(s, L.CATS[Math.floor(L.rand(s) * 4)]);
      if (!s.over && s.current && L.rand(s) < 0.1) L.timeout(s);
      assert.ok(s.score >= 0 && s.strikes <= L.MAX_STRIKES);
    }
    assert.ok(s.over, `seed ${seed} never ended`);
  }
});

console.log(`\n${passed} tests passed`);
