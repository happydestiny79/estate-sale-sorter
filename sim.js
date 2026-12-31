// Balance sim: a player who sorts correctly with probability `acc`, timing out otherwise.
const fs = require('fs'), vm = require('vm');
const onlyRush = process.argv.includes('--rush');
const ctx = { window: {}, module: undefined }; ctx.globalThis = ctx.window;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/items.js', 'utf8'), ctx);
const ITEMS = ctx.window.EstateItems.ITEMS;
const L = require('./logic.js');

function run(seed, acc, useRush) {
  const s = L.createGame(seed, ITEMS);
  s.bounty = null; // keep the balance sim on pure sorting
  L.nextItem(s);
  let turns = 0;
  while (!s.over && !s.estateComplete && turns++ < 2000) {
    const r = L.rand(s);
    if (r < acc) L.answer(s, s.current.cat, useRush ? 1 : 9999);
    else if (L.rand(s) < 0.5) L.answer(s, L.CATS.find(c => c !== s.current.cat), 9999);
    else { L.timeout(s); if (!s.over) L.nextItem(s); }
    if (s.estateComplete) break;
  }
  // a finished estate keeps going only in the UI; sim one estate at a time
  return { cash: s.estateCash + 0, lots: s.lotsInEstate, strikes: s.strikes, complete: s.estateComplete };
}

for (const acc of [0.5, 0.7, 0.85, 0.95]) {
  for (const useRush of [false, true]) {
    if (onlyRush && !useRush) continue;
    const res = [];
    for (let seed = 1; seed <= 2000; seed++) res.push(run(seed * 7919, acc, useRush));
    const cash = res.map(r => r.cash).sort((a, b) => a - b);
    const done = res.filter(r => r.complete).length;
    const pct = p => cash[Math.floor(p * (cash.length - 1))];
    console.log(`${useRush ? 'rush' : 'no-rush'} acc=${acc}  estates completed ${(100 * done / res.length).toFixed(0)}%  cash p10=${pct(0.1)} p50=${pct(0.5)} p90=${pct(0.9)}  zero-cash=${(100 * cash.filter(c => c === 0).length / cash.length).toFixed(0)}%`);
  }
}
