const L = require('./logic.js');
const Daily = require('./daily.js');
const Badges = require('./badges.js');
const Runs = require('./runs.js');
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

function withStorage(fn) {
  const store = {};
  global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  try { return fn(); } finally { delete global.localStorage; }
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
  s.bounty = null; // isolate scoring from the estate bounty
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

test('bounty cycles and resets per estate', () => {
  const s = newGame(201);
  assert.strictEqual(s.bounty.id, 'hot', 'estate 1 bounty');
  L.startNextEstate(s);
  assert.strictEqual(s.estate, 2);
  assert.strictEqual(s.bounty.id, 'clean', 'estate 2 bounty');
  assert.strictEqual(s.estateStrikes, 0);
  assert.strictEqual(s.estateHot, 0);
  assert.deepStrictEqual(s.estateCounts, { Glass: 0, Books: 0, Tools: 0, Textiles: 0 });
});

test('volume bounty pays at seven sorted lots', () => {
  const s = newGame(202);
  s.bounty = Object.assign({}, L.BOUNTIES.find((b) => b.id === 'volume'), { progress: 0, done: false });
  for (let i = 0; i < 7; i++) {
    const it = ensureCurrent(s);
    const r = L.answer(s, it.cat);
    assert.ok(r.correct);
  }
  assert.strictEqual(s.bounty.done, true);
  assert.strictEqual(s.bounty.reward, 80);
  assert.strictEqual(L.summary(s).bountyReward, 80);
  assert.ok(s.score >= 80);
});

test('clean bounty pays on a strike-free estate', () => {
  const s = newGame(203);
  s.bounty = Object.assign({}, L.BOUNTIES.find((b) => b.id === 'clean'), { progress: 0, done: false });
  for (let i = 0; i < 20 && !s.estateComplete; i++) {
    const it = ensureCurrent(s);
    L.answer(s, it.cat);
  }
  assert.strictEqual(s.bounty.done, true);
  assert.strictEqual(s.bounty.reward, 100);
  assert.strictEqual(L.summary(s).bountyReward, 100);
});

test('clean bounty is lost after a strike', () => {
  const s = newGame(204);
  s.bounty = Object.assign({}, L.BOUNTIES.find((b) => b.id === 'clean'), { progress: 0, done: false });
  const it = ensureCurrent(s);
  const wrong = L.CATS.find((c) => c !== it.cat);
  L.answer(s, wrong);
  assert.strictEqual(s.estateStrikes, 1);
  for (let i = 0; i < 30 && !s.estateComplete; i++) {
    const cur = ensureCurrent(s);
    L.answer(s, cur.cat);
  }
  assert.strictEqual(s.bounty.done, false);
  assert.strictEqual(L.summary(s).bountyReward, 0);
});

test('every fifth estate is a rival estate with a doubled bounty', () => {
  const s = newGame(301);
  assert.strictEqual(s.rivalEstate, false);
  for (let i = 0; i < 3; i++) L.startNextEstate(s);
  assert.strictEqual(s.estate, 4);
  assert.strictEqual(s.rivalEstate, false);
  assert.strictEqual(s.bounty.reward, L.BOUNTIES[3].reward);
  const calmChance = L.snipeChance(s);
  L.startNextEstate(s);
  assert.strictEqual(s.estate, 5);
  assert.strictEqual(s.rivalEstate, true);
  assert.strictEqual(s.bounty.reward, L.BOUNTIES[0].reward * 2);
  assert.ok(L.snipeChance(s) > calmChance);
});

test('time boost costs one charge and adds five seconds', () => {
  const s = newGame(401);
  assert.strictEqual(s.boosts, 1);
  const it = ensureCurrent(s);
  const before = it.limit;
  assert.strictEqual(L.useBoost(s), true);
  assert.strictEqual(s.boosts, 0);
  assert.strictEqual(s.current.limit, before + 5);
  assert.strictEqual(L.useBoost(s), false);
});

test('time boost resets each estate', () => {
  const s = newGame(402);
  ensureCurrent(s);
  assert.strictEqual(s.boosts, 1);
  assert.strictEqual(L.useBoost(s), true);
  assert.strictEqual(s.boosts, 0);
  L.startNextEstate(s);
  assert.strictEqual(s.boosts, 1);
});

test('bounty streak escalates rewards and resets on a strike', () => {
  const s = newGame(411);
  ensureCurrent(s);
  s.bounty = Object.assign({}, L.BOUNTIES.find((b) => b.id === 'volume'), { progress: 0, done: false });
  for (let i = 0; i < 8 && !s.estateComplete; i++) {
    const it = ensureCurrent(s);
    L.answer(s, it.cat);
  }
  assert.strictEqual(s.bounty.done, true);
  assert.strictEqual(s.bountyStreak, 1);
  assert.strictEqual(s.bounty.reward, 80); // manually seeded base; streak is what escalates
  L.startNextEstate(s);
  assert.strictEqual(s.estate, 2);
  assert.strictEqual(s.bountyStreak, 1);
  assert.strictEqual(s.bounty.reward, 125);
  const it = ensureCurrent(s);
  const wrong = L.CATS.find((c) => c !== it.cat);
  L.answer(s, wrong);
  assert.strictEqual(s.bountyStreak, 0);
});

test('badges unlock from estate progress and persist', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: true }, estateCash: 120, rivalEstate: false, rushes: 0 };
    assert.deepStrictEqual(Badges.observe(s, 'estate'), ['first-estate']);
    assert.deepStrictEqual(Badges.observe(s, 'estate'), []);
    const d = Badges.data();
    assert.strictEqual(d.estates, 2);
    assert.strictEqual(d.cleanEstates, 2);
    assert.strictEqual(d.bounties, 2);
    assert.strictEqual(d.bestEstate, 120);
    assert.ok(d.badges.includes('first-estate'));
  });
});

test('clean five badge', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 80, rivalEstate: false, rushes: 0 };
    let last = [];
    for (let i = 0; i < 5; i++) last = Badges.observe(s, 'estate');
    assert.ok(last.includes('clean-five'));
  });
});

test('bounty ten badge', () => {
  withStorage(() => {
    const s = { estateStrikes: 1, bounty: { done: true }, estateCash: 50, rivalEstate: false, rushes: 0 };
    let last = [];
    for (let i = 0; i < 10; i++) last = Badges.observe(s, 'estate');
    assert.ok(last.includes('bounty-ten'));
  });
});

test('big fish and rival tamer badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 350, rivalEstate: true, rushes: 0 };
    const ids = Badges.observe(s, 'estate');
    assert.ok(ids.includes('big-estate'));
    assert.ok(ids.includes('rival-five'));
  });
});

test('speed demon badge', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 25 };
    assert.ok(Badges.observe(s, 'estate').includes('speed-demon'));
  });
});

test('ten-estate and clean-ten badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    let last = [];
    for (let i = 0; i < 10; i++) last = Badges.observe(s, 'estate');
    assert.ok(last.includes('ten-estates'));
    assert.ok(last.includes('clean-ten'));
  });
});

test('rival veteran, speed cap, and estate legend badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 500, rivalEstate: true, rushes: 50 };
    let last = [];
    for (let i = 0; i < 5; i++) last = Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-ten'));
    assert.ok(d.badges.includes('rush-fifty'));
    assert.ok(d.badges.includes('big-500'));
  });
});

test('twenty-estate and immaculate badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 20; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-twenty'));
    assert.ok(d.badges.includes('clean-twenty'));
  });
});

test('rival legend, marathon, and house emperor badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 1000, rivalEstate: true, rushes: 100 };
    for (let i = 0; i < 10; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-twenty'));
    assert.ok(d.badges.includes('rush-hundred'));
    assert.ok(d.badges.includes('big-1000'));
  });
});

test('thirty-estate and pristine badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 30; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-thirty'));
    assert.ok(d.badges.includes('clean-thirty'));
  });
});

test('rival master, iron will, and estate titan badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 2000, rivalEstate: true, rushes: 200 };
    for (let i = 0; i < 20; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-fifty'));
    assert.ok(d.badges.includes('rush-two-hundred'));
    assert.ok(d.badges.includes('big-2000'));
  });
});

test('fifty-estate and flawless badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 50; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-fifty'));
    assert.ok(d.badges.includes('clean-fifty'));
  });
});

test('rival champion, unstoppable, and empire badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 5000, rivalEstate: true, rushes: 500 };
    for (let i = 0; i < 50; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-one-hundred'));
    assert.ok(d.badges.includes('rush-five-hundred'));
    assert.ok(d.badges.includes('big-5000'));
  });
});

test('summary tracks best estate', () => {
  const s = newGame(123);
  ensureCurrent(s);
  let r = L.answer(s, s.current.cat);
  assert.ok(r.correct);
  assert.ok(L.summary(s).bestEstate > 0);
  assert.strictEqual(L.summary(s).bestEstate, s.estateCash);
});

test('hundred-estate and perfect badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 100; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-hundred'));
    assert.ok(d.badges.includes('clean-hundred'));
  });
});

test('rival immortal, legend, and estate god badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 10000, rivalEstate: true, rushes: 1000 };
    for (let i = 0; i < 100; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-two-hundred'));
    assert.ok(d.badges.includes('rush-thousand'));
    assert.ok(d.badges.includes('big-10000'));
  });
});
test('two-hundred-estate and absolute badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 200; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-two-hundred'));
    assert.ok(d.badges.includes('clean-two-hundred'));
  });
});

test('rival deity, mythic, and estate deity badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 25000, rivalEstate: true, rushes: 2000 };
    for (let i = 0; i < 250; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-five-hundred'));
    assert.ok(d.badges.includes('rush-two-thousand'));
    assert.ok(d.badges.includes('big-25000'));
  });
});

test('run history records newest first and caps at 50', () => {
  withStorage(() => {
    for (let i = 0; i < 55; i++) Runs.record({ total: 100 + i, bestEstate: 50, bestCombo: 3, strikes: 1, rushes: 2, bountyReward: 0, daily: false });
    const recent = Runs.recent(5);
    assert.strictEqual(recent.length, 5);
    assert.strictEqual(recent[0].total, 154);
    assert.strictEqual(recent[4].total, 150);
  });
});

test('run history preserves the daily flag and timestamp', () => {
  withStorage(() => {
    Runs.record({ total: 100, bestEstate: 40, bestCombo: 2, strikes: 0, rushes: 0, bountyReward: 0, daily: true });
    const r = Runs.recent(1)[0];
    assert.strictEqual(r.daily, true);
    assert.ok(r.ts);
  });
});

test('three-hundred-estate and perfect-world badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    for (let i = 0; i < 300; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('estates-three-hundred'));
    assert.ok(d.badges.includes('clean-three-hundred'));
  });
});

test('rival transcendent, transcendent, and estate infinite badges', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 50000, rivalEstate: true, rushes: 5000 };
    for (let i = 0; i < 375; i++) Badges.observe(s, 'estate');
    const d = Badges.data();
    assert.ok(d.badges.includes('rival-seven-hundred-fifty'));
    assert.ok(d.badges.includes('rush-five-thousand'));
    assert.ok(d.badges.includes('big-50000'));
  });
});

test('strike does not count as an estate', () => {
  withStorage(() => {
    const s = { estateStrikes: 0, bounty: { done: false }, estateCash: 100, rivalEstate: false, rushes: 0 };
    assert.deepStrictEqual(Badges.observe(s, 'strike'), []);
    assert.strictEqual(Badges.data().estates, 0);
  });
});

test('daily seed is deterministic and date-specific', () => {
  const a = Daily.dateSeed(new Date(2026, 11, 30));
  const b = Daily.dateSeed(new Date(2026, 11, 30));
  const c = Daily.dateSeed(new Date(2026, 11, 31));
  assert.strictEqual(a, b);
  assert.notStrictEqual(a, c);
});

test('daily best is stored per day', () => {
  withStorage(() => {
    const d = new Date(2026, 11, 30);
    assert.strictEqual(Daily.getDailyBest(d), 0);
    Daily.setDailyBest(d, 348);
    assert.strictEqual(Daily.getDailyBest(d), 348);
    assert.strictEqual(Daily.getDailyBest(new Date(2026, 11, 31)), 0);
  });
});

test('momentum builds on clean estates and resets on a strike', () => {
  const s = newGame(601);
  ensureCurrent(s);
  s.momentum = 3;
  assert.strictEqual(L.momentumMultiplier(s), 1.2);
  const it = ensureCurrent(s);
  const wrong = L.CATS.find((c) => c !== it.cat);
  L.answer(s, wrong);
  assert.strictEqual(s.momentum, 1);
  assert.strictEqual(L.momentumMultiplier(s), 1);

  const s2 = newGame(602);
  ensureCurrent(s2);
  s2.momentum = 1;
  s2.estateStrikes = 0;
  for (let i = 0; i < 8 && !s2.estateComplete; i++) {
    const cur = ensureCurrent(s2);
    L.answer(s2, cur.cat);
  }
  assert.strictEqual(s2.momentum, 2);
  assert.strictEqual(L.momentumMultiplier(s2), 1.1);
});

test('daily streak increments on consecutive days and resets after a gap', () => {
  withStorage(() => {
    assert.strictEqual(Daily.getStreak(), 0);
    assert.strictEqual(Daily.recordDaily(new Date(2026, 11, 30)), 1);
    assert.strictEqual(Daily.recordDaily(new Date(2026, 11, 31)), 2);
    assert.strictEqual(Daily.recordDaily(new Date(2027, 0, 1)), 3);
    assert.strictEqual(Daily.recordDaily(new Date(2027, 0, 1)), 3); // no double count
    assert.strictEqual(Daily.recordDaily(new Date(2027, 0, 3)), 1); // gap
  });
});

test('daily history returns the last seven days with per-day bests', () => {
  withStorage(() => {
    const today = new Date();
    Daily.setDailyBest(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), 200);
    Daily.setDailyBest(today, 350);
    const h = Daily.history(7);
    assert.strictEqual(h.length, 7);
    assert.strictEqual(h[6].best, 350);
    assert.strictEqual(h[6].isToday, true);
    assert.strictEqual(h[5].best, 200);
    assert.strictEqual(h[0].best, 0);
  });
});

test('daily history supports a 30-day window', () => {
  withStorage(() => {
    const h = Daily.history(30);
    assert.strictEqual(h.length, 30);
    assert.strictEqual(h[29].isToday, true);
    assert.strictEqual(h[0].best, 0);
  });
});

console.log(`\n${passed}/${passed} tests passed`);