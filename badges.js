/* Estate Sale Sorter — persistent badges. */
(function (root) {
  'use strict';

  const KEY = 'ess.progress';

  const BADGES = [
    { id: 'first-estate', name: 'First sale', desc: 'Complete your first estate.', test: (d) => d.estates >= 1 },
    { id: 'clean-five', name: 'Clean house', desc: 'Complete 5 estates without a strike.', test: (d) => d.cleanEstates >= 5 },
    { id: 'bounty-ten', name: 'Bounty hunter', desc: 'Complete 10 bounties.', test: (d) => d.bounties >= 10 },
    { id: 'big-estate', name: 'Big fish', desc: 'Bank $300 in a single estate.', test: (d) => d.bestEstate >= 300 },
    { id: 'rival-five', name: 'Rival tamer', desc: 'Complete a Rival estate.', test: (d) => d.rivalEstates >= 1 },
    { id: 'speed-demon', name: 'Speed demon', desc: 'Rush 25 times in one run.', test: (d, s) => !!s && s.rushes >= 25 },
    { id: 'ten-estates', name: 'Ten estates', desc: 'Complete 10 estates.', test: (d) => d.estates >= 10 },
    { id: 'clean-ten', name: 'Spotless', desc: 'Complete 10 estates without a strike.', test: (d) => d.cleanEstates >= 10 },
    { id: 'rival-ten', name: 'Rival veteran', desc: 'Complete 5 Rival estates.', test: (d) => d.rivalEstates >= 5 },
    { id: 'rush-fifty', name: 'Speed cap', desc: 'Rush 50 times in one run.', test: (d, s) => !!s && s.rushes >= 50 },
    { id: 'big-500', name: 'Estate legend', desc: 'Bank $500 in a single estate.', test: (d) => d.bestEstate >= 500 },
    { id: 'estates-twenty', name: 'Twenty estate', desc: 'Complete 20 estates.', test: (d) => d.estates >= 20 },
    { id: 'clean-twenty', name: 'Immaculate', desc: 'Complete 20 estates without a strike.', test: (d) => d.cleanEstates >= 20 },
    { id: 'rival-twenty', name: 'Rival legend', desc: 'Complete 10 Rival estates.', test: (d) => d.rivalEstates >= 10 },
    { id: 'rush-hundred', name: 'Marathon', desc: 'Rush 100 times in one run.', test: (d, s) => !!s && s.rushes >= 100 },
    { id: 'big-1000', name: 'House emperor', desc: 'Bank $1,000 in a single estate.', test: (d) => d.bestEstate >= 1000 },
    { id: 'estates-thirty', name: 'Thirty estate', desc: 'Complete 30 estates.', test: (d) => d.estates >= 30 },
    { id: 'clean-thirty', name: 'Pristine', desc: 'Complete 30 estates without a strike.', test: (d) => d.cleanEstates >= 30 },
    { id: 'rival-fifty', name: 'Rival master', desc: 'Complete 20 Rival estates.', test: (d) => d.rivalEstates >= 20 },
    { id: 'rush-two-hundred', name: 'Iron will', desc: 'Rush 200 times in one run.', test: (d, s) => !!s && s.rushes >= 200 },
    { id: 'big-2000', name: 'Estate titan', desc: 'Bank $2,000 in a single estate.', test: (d) => d.bestEstate >= 2000 },
    { id: 'estates-fifty', name: 'Fifty estate', desc: 'Complete 50 estates.', test: (d) => d.estates >= 50 },
    { id: 'clean-fifty', name: 'Flawless', desc: 'Complete 50 estates without a strike.', test: (d) => d.cleanEstates >= 50 },
    { id: 'rival-one-hundred', name: 'Rival champion', desc: 'Complete 50 Rival estates.', test: (d) => d.rivalEstates >= 50 },
    { id: 'rush-five-hundred', name: 'Unstoppable', desc: 'Rush 500 times in one run.', test: (d, s) => !!s && s.rushes >= 500 },
    { id: 'big-5000', name: 'Empire', desc: 'Bank $5,000 in a single estate.', test: (d) => d.bestEstate >= 5000 },
    { id: 'estates-hundred', name: 'Hundred estate', desc: 'Complete 100 estates.', test: (d) => d.estates >= 100 },
    { id: 'clean-hundred', name: 'Perfect', desc: 'Complete 100 estates without a strike.', test: (d) => d.cleanEstates >= 100 },
    { id: 'rival-two-hundred', name: 'Rival immortal', desc: 'Complete 100 Rival estates.', test: (d) => d.rivalEstates >= 100 },
    { id: 'rush-thousand', name: 'Legend', desc: 'Rush 1,000 times in one run.', test: (d, s) => !!s && s.rushes >= 1000 },
    { id: 'big-10000', name: 'Estate god', desc: 'Bank $10,000 in a single estate.', test: (d) => d.bestEstate >= 10000 },
    { id: 'estates-two-hundred', name: 'Two hundred estate', desc: 'Complete 200 estates.', test: (d) => d.estates >= 200 },
    { id: 'clean-two-hundred', name: 'Absolute', desc: 'Complete 200 estates without a strike.', test: (d) => d.cleanEstates >= 200 },
    { id: 'rival-five-hundred', name: 'Rival deity', desc: 'Complete 250 Rival estates.', test: (d) => d.rivalEstates >= 250 },
    { id: 'rush-two-thousand', name: 'Mythic', desc: 'Rush 2,000 times in one run.', test: (d, s) => !!s && s.rushes >= 2000 },
    { id: 'big-25000', name: 'Estate deity', desc: 'Bank $25,000 in a single estate.', test: (d) => d.bestEstate >= 25000 },
    { id: 'estates-three-hundred', name: 'Three hundred estate', desc: 'Complete 300 estates.', test: (d) => d.estates >= 300 },
    { id: 'clean-three-hundred', name: 'Perfect world', desc: 'Complete 300 estates without a strike.', test: (d) => d.cleanEstates >= 300 },
    { id: 'rival-seven-hundred-fifty', name: 'Rival transcendent', desc: 'Complete 375 Rival estates.', test: (d) => d.rivalEstates >= 375 },
    { id: 'rush-five-thousand', name: 'Transcendent', desc: 'Rush 5,000 times in one run.', test: (d, s) => !!s && s.rushes >= 5000 },
    { id: 'big-50000', name: 'Estate infinite', desc: 'Bank $50,000 in a single estate.', test: (d) => d.bestEstate >= 50000 }
  ];

  function blank() {
    return { estates: 0, cleanEstates: 0, bounties: 0, bestEstate: 0, rivalEstates: 0, badges: [] };
  }

  function load() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(KEY);
      if (raw) return Object.assign(blank(), JSON.parse(raw));
    } catch (e) { /* corrupted storage: start fresh */ }
    return blank();
  }

  function save(data) {
    try { root.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode */ }
  }

  // Record an estate (or a game-over strike) and return any newly unlocked badge ids.
  function observe(state, reason) {
    const data = load();
    const before = data.badges.slice();

    if (reason === 'estate') {
      data.estates++;
      if (state.estateStrikes === 0) data.cleanEstates++;
      if (state.bounty && state.bounty.done) data.bounties++;
      if (state.estateCash > data.bestEstate) data.bestEstate = state.estateCash;
      if (state.rivalEstate) data.rivalEstates++;
    }

    for (const b of BADGES) {
      if (!data.badges.includes(b.id) && b.test(data, state)) data.badges.push(b.id);
    }

    save(data);
    return BADGES.filter((b) => !before.includes(b.id) && data.badges.includes(b.id)).map((b) => b.id);
  }

  const api = {
    BADGES,
    data: load,
    observe,
    unlocked: (id) => load().badges.includes(id),
    names: (ids) => (ids || []).map((id) => (BADGES.find((b) => b.id === id) || {}).name).filter(Boolean)
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Badges = api;
})(typeof window !== 'undefined' ? window : globalThis);