/*
 * Estate Sale Sorter — UI, timer, sound, overlays.
 * Uses the pure logic in logic.js so the browser plays exactly the same game
 * the tests cover.
 */
(function () {
  'use strict';

  const L = window.EstateLogic;
  const ITEMS = window.EstateItems.ITEMS;
  const CATS = L.CATS;
  const $ = (id) => document.getElementById(id);

  const scoreEl = $('score');
  const strikesEl = $('pips');
  const estateEl = $('estate');
  const itemName = $('itemName');
  const itemDetail = $('itemDetail');
  const itemValue = $('itemValue');
  const artEl = $('art');
  const itemCard = $('itemCard');
  const timerFill = $('timerFill');
  const timerText = $('timerText');
  const feedback = $('feedback');
  const overlay = $('overlay');
  const overlayBody = $('overlayBody');
  const binsEl = $('bins');
  const timerEl = $('timer');
  const rushTag = $('rushTag');
  const rivalEl = $('rival');
  const toastEl = $('toast');
  const boostEl = $('boostBtn');

  const BIN_LABEL = {
    Glass: 'Glass & China',
    Books: 'Books & Paper',
    Tools: 'Tools & Hardware',
    Textiles: 'Linens & Textiles'
  };

  let state = null;
  let dailyMode = false;
  let rafId = 0;
  let tickSecond = null;
  let roundEnded = false;
  let overlayOpen = false;
  let overlayBackHTML = null;
  let muted = false;
  let remainingMs = null;
  let pausedForOverlay = false;

  /* ---------- audio ---------- */

  const Sound = (() => {
    let ctx = null;

    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ctx = new AC(); } catch (e) { return null; }
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function blip(freq, dur, type, gain) {
      if (muted) return;
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    return {
      toggle() {
        muted = !muted;
        if (!muted) blip(660, 0.07, 'sine', 0.035);
        return muted;
      },
      correct() {
        blip(660, 0.09, 'sine', 0.045);
        setTimeout(() => blip(990, 0.11, 'sine', 0.03), 70);
      },
      wrong() {
        blip(190, 0.18, 'sawtooth', 0.045);
      },
      strike() {
        blip(220, 0.24, 'sawtooth', 0.05);
      },
      tick() {
        blip(1050, 0.035, 'square', 0.012);
      }
    };
  })();

  /* ---------- settings ---------- */

  function loadSettings() {
    try {
      const raw = localStorage.getItem('ess.settings');
      if (raw) {
        const s = JSON.parse(raw);
        muted = !!s.muted;
      }
    } catch (e) { /* private mode / file:// */ }
  }

  function saveSettings() {
    try { localStorage.setItem('ess.settings', JSON.stringify({ muted })); } catch (e) { /* ignore */ }
  }

  /* ---------- HUD ---------- */

  function loadBest() {
    try { return parseInt(localStorage.getItem('ess.best'), 10) || 0; } catch (e) { return 0; }
  }

  function updateHUD() {
    scoreEl.textContent = '$' + state.score;
    const pips = strikesEl.querySelectorAll('i');
    pips.forEach((pip, i) => {
      pip.classList.toggle('filled', i < state.strikes);
      pip.classList.toggle('last', i === state.strikes - 1 && state.strikes === L.MAX_STRIKES);
    });
    strikesEl.setAttribute('aria-label', state.strikes + ' of ' + L.MAX_STRIKES + ' strikes');
    estateEl.textContent = state.estate + ' · ' + state.lotsInEstate + '/' + L.ESTATE_LOTS;
    rivalEl.textContent = String(state.rivalWins);
    boostEl.textContent = '⏱ ×' + state.boosts;
    boostEl.disabled = state.boosts <= 0 || roundEnded || !state.current;
    const comboPill = $('comboPill');
    comboPill.hidden = state.combo < 3;
    $('combo').textContent = '×' + state.combo;
  }

  /* ---------- item rendering ---------- */

  function renderItem() {
    const it = state.current;
    itemName.textContent = (it.hot ? 'HOT FIND · ' : '') + it.name;
    if (state.lastSnipe) {
      const sn = state.lastSnipe;
      feedback.className = 'feedback bad';
      feedback.textContent = 'A rival grabbed the ' + sn.name + ' ($' + sn.value + ') before you.';
      state.lastSnipe = null;
    }
    itemDetail.textContent = it.detail;
    itemValue.textContent = '$' + it.value;
    artEl.innerHTML = '<svg viewBox="0 0 240 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + (it.svg || '') + '</svg>';
    artEl.setAttribute('data-cat', it.cat);
  }

  function animateIn() {
    itemCard.classList.remove('pop');
    void itemCard.offsetWidth;
    itemCard.classList.add('pop');
    setTimeout(() => itemCard.classList.remove('pop'), 240);
  }

  function animateBad() {
    itemCard.classList.remove('bad');
    void itemCard.offsetWidth;
    itemCard.classList.add('bad');
    setTimeout(() => itemCard.classList.remove('bad'), 360);
  }

  function floatScore(amount) {
    const el = document.createElement('div');
    el.className = 'float-score';
    el.textContent = (amount >= 0 ? '+' : '') + '$' + Math.abs(amount);
    itemCard.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  /* ---------- timer ---------- */

  function startTimer(initialRemaining) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    tickSecond = null;
    itemAt = performance.now();
    const limitMs = state.current.limit * 1000;
    const started = performance.now();
    const budget = initialRemaining == null ? limitMs : Math.max(0, Math.min(initialRemaining, limitMs));
    remainingMs = budget;

    const tick = () => {
      if (!state || roundEnded || !state.current) return;
      const remaining = Math.max(0, budget - (performance.now() - started));
      remainingMs = remaining;
      const left = remaining / limitMs;
      timerFill.style.width = (left * 100).toFixed(2) + '%';
      timerText.textContent = (remaining / 1000).toFixed(1) + 's';
      const isRush = remaining > 0 && remaining < limitMs * 0.5;
      timerEl.classList.toggle('rush', isRush);
      rushTag.hidden = !isRush;
      timerFill.classList.toggle('urgent', remaining <= 3000);

      const sec = Math.ceil(remaining / 1000);
      if (sec <= 3 && sec !== tickSecond) {
        tickSecond = sec;
        Sound.tick();
      }

      if (remaining <= 0) {
        onTimeout();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  }

  function pauseTimer() {
    if (!state || roundEnded || !state.current || rafId === 0) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
    pausedForOverlay = true;
  }

  function resumeTimer() {
    if (!pausedForOverlay || !state || roundEnded || !state.current) return;
    pausedForOverlay = false;
    startTimer(remainingMs);
  }

  /* ---------- game flow ---------- */

  let itemAt = 0;

  function showItem() {
    roundEnded = false;
    renderItem();
    animateIn();
    startTimer();
  }

  function newItem() {
    state.current = L.nextItem(state);
    showItem();
  }

  function startGame(seed, daily) {
    state = L.createGame(seed != null ? seed : (Math.random() * 0xffffffff) >>> 0, ITEMS);
    dailyMode = !!daily;
    roundEnded = false;
    pausedForOverlay = false;
    updateHUD();
    hideOverlay();
    feedback.className = 'feedback neutral';
    feedback.textContent = 'Pick a bin to sort the item.';
    newItem();
    updateHUD();
    showBountyToast();
  }

  function choose(cat) {
    if (!state || roundEnded) return;
    if (!state.current) return;

    const before = state.current;
    const r = L.answer(state, cat, performance.now() - itemAt);

    if (r.correct) {
      feedback.className = 'feedback good';
      let msg = 'Right bin. +$' + r.gained;
      if (r.mult > 1) msg += ' · ×' + r.mult;
      if (r.bonus > 1) msg += ' · RUSH';
      if (r.combo >= 3) msg += ' · combo ×' + r.combo;
      if (r.momentum > 1) msg += ' · MOMENTUM ×' + r.momentum.toFixed(1);
      feedback.textContent = msg;
      Sound.correct();
      floatScore(r.gained);
      if (r.bountyReward) {
        const streak = state.bountyStreak > 0 ? ' · streak ' + state.bountyStreak : '';
        showToast('Bounty complete! ' + state.bounty.text + ' · +$' + r.bountyReward + streak, 3500);
      }

      if (state.over || state.estateComplete) {
        updateHUD();
        finishRound(state.estateComplete ? 'estate' : 'strike');
        return;
      }

      // L.answer already drew the next lot; don't draw a second one.
      updateHUD();
      showItem();
      return;
    }

    feedback.className = 'feedback bad';
    feedback.textContent = 'Wrong bin. Strike.';
    Sound.wrong();
    animateBad();
    updateHUD();

    if (state.over) {
      finishRound('strike');
      return;
    }

    // The lot stays on the table: re-arm the clock on the same item.
    startTimer();
  }

  function onTimeout() {
    if (!state || roundEnded) return;
    const r = L.timeout(state);
    feedback.className = 'feedback bad';
    feedback.textContent = 'Too slow. Lot went to the dumpster. Strike.';
    Sound.strike();
    animateBad();
    updateHUD();

    if (state.over) {
      finishRound('strike');
      return;
    }

    state.current = L.nextItem(state);
    showItem();
  }

  function finishRound(reason) {
    if (roundEnded) return;
    roundEnded = true;
    boostEl.disabled = true;
    state.best = Math.max(loadBest(), state.score);
    try { localStorage.setItem('ess.best', String(state.best)); } catch (e) { /* ignore */ }
    state.newBadges = Badges.observe(state, reason);
    state.newDailyBest = false;
    state.newDailyStreak = false;
    if (dailyMode && reason === 'estate') {
      const prev = Daily.getDailyBest();
      if (state.score > prev) { Daily.setDailyBest(new Date(), state.score); state.newDailyBest = true; }
      const prevStreak = Daily.getStreak();
      const streak = Daily.recordDaily(new Date());
      state.dailyStreak = streak;
      state.newDailyStreak = streak > prevStreak;
    }
    Runs.record(Object.assign(L.summary(state), { daily: dailyMode }), 50);
    cancelAnimationFrame(rafId);
    rafId = 0;
    timerFill.style.width = '0%';
    timerText.textContent = '0.0s';
    timerEl.classList.remove('rush');
    rushTag.hidden = true;

    if (reason === 'estate') {
      showOverlay(resultsHTML());
    } else {
      showOverlay(strikeHTML());
    }
  }

  function nextEstate() {
    if (dailyMode) return;
    if (!state || state.over || !state.estateComplete) return;
    L.startNextEstate(state);
    pausedForOverlay = false;
    updateHUD();
    showItem();
    showBountyToast();
    hideOverlay();
  }

  /* ---------- overlays ---------- */

  function openOverlay(html, backHTML = null) {
    if (!overlayOpen) pauseTimer();
    overlayBackHTML = backHTML;
    overlayBody.innerHTML = html;
    overlay.hidden = false;
    overlayOpen = true;
    document.body.classList.add('overlay-open');
    const primary = overlayBody.querySelector('[data-primary]');
    if (primary) primary.focus();
  }

  function showOverlay(html) {
    openOverlay(html);
  }

  function hideOverlay() {
    overlay.hidden = true;
    overlayOpen = false;
    overlayBackHTML = null;
    document.body.classList.remove('overlay-open');
    if (pausedForOverlay) resumeTimer();
  }

  let toastTimer = null;

  function showToast(html, ms) {
    toastEl.innerHTML = html;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastEl.hidden = true;
    }, ms || 5000);
  }

  function showBountyToast(ms) {
    const boss = state.rivalEstate ? 'RIVAL ESTATE · ' : '';
    const streak = state.bountyStreak > 0 ? ' · streak ' + state.bountyStreak : '';
    showToast(boss + 'Estate ' + state.estate + ' · Bounty: ' + state.bounty.text + ' · +$' + state.bounty.reward + streak, ms || 6500);
  }

  function boostTimer() {
    if (!state || roundEnded || !state.current) return;
    if (!L.useBoost(state)) { updateHUD(); return; }
    const remaining = remainingMs != null ? remainingMs : state.current.limit * 1000;
    startTimer(remaining + 5000);
    showToast('Time boost +5s', 1400);
    updateHUD();
  }

  function startScreenHTML() {
    return '<h2 id="overlayTitle">Sort the whole house.</h2>' +
      '<p>Estate-sale flippers make their margin on speed: right bin, right value, before the clock. ' +
      'Each estate is 8 lots. A correct sort pays the appraised price; a wrong bin or a timeout costs a strike. ' +
      'Four strikes and the house is closed.</p>' +
      '<ul class="rules">' +
      '<li><strong>Right bin</strong> — pay the appraised price and the next lot appears.</li>' +
      '<li><strong>Wrong bin</strong> — strike. The lot stays on the table.</li>' +
      '<li><strong>Timeout</strong> — strike. The lot goes to the dumpster.</li>' +
      '<li><strong>4 strikes</strong> — the run ends.</li>' +
      '<li><strong>Combo</strong> — 3 in a row pays ×1.5; 6 pays ×2.</li>' +
      '<li><strong>RUSH</strong> — a pick under half the time adds 25%.</li>' +
      '<li><strong>Rival</strong> — later estates, some lots get sniped before you see them.</li>' +
      '<li><strong>Bounty</strong> — each estate has a bonus goal; complete it for extra cash. Complete bounties to raise a streak (+25% per level, cap 3); a strike resets it.</li>' +
      '<li><strong>Rival estate</strong> — every 5th estate: the rival snipes more and your bounty pays double.</li>' +
      '<li><strong>Momentum</strong> — clean estates build a multiplier up to ×1.4; a strike resets it.</li>' +
      '<li><strong>Badges</strong> — complete estates, clean runs, bounties, and rival rounds to earn permanent badges.</li>' +
      '</ul>' +
      '<div class="stat-grid">' +
      '<div class="stat"><span>Lots</span><strong>8</strong></div>' +
      '<div class="stat"><span>Cash</span><strong>Up to $150+</strong></div>' +
      '<div class="stat"><span>Strikes</span><strong>4 to lose</strong></div>' +
      '</div>' +
      dailyCardHTML() +
      dailyHistoryHTML() +
      badgeBlockHTML() +
      badgeGalleryHTML() +
      recentRunsHTML() +
      '<div class="btn-row">' +
      '<button class="btn" data-primary data-action="start" type="button">Open the estate</button>' +
      '<button class="btn secondary" data-action="how" type="button">How to play</button>' +
      '</div>' +
      '<p class="kbd-hint">Tip: <kbd>1</kbd>–<kbd>4</kbd> sort without the mouse.</p>';
  }

  function rulesHTML() {
    return '<h2 id="overlayTitle">How to play</h2>' +
      '<p>You are at an estate sale with four labeled bins and a clock. Each lot belongs in exactly one bin. ' +
      'The appraisal on the card is what it will sell for, so sorting it correctly pays you immediately.</p>' +
      '<ul class="rules">' +
      '<li><strong>Click a bin, or press 1–4.</strong> The lot moves if the bin matches.</li>' +
      '<li><strong>Wrong bin</strong> — the lot stays up and you lose a strike.</li>' +
      '<li><strong>No response before the timer hits zero</strong> — the lot goes to the dumpster and you lose a strike.</li>' +
      '<li><strong>Four strikes</strong> — the estate closes and your run ends.</li>' +
      '<li><strong>Combo</strong> — 3 in a row pays ×1.5; 6 pays ×2.</li>' +
      '<li><strong>RUSH</strong> — a pick under half the time adds 25%.</li>' +
      '<li><strong>Rival</strong> — later estates, some lots get sniped before you see them.</li>' +
      '<li><strong>Bounty</strong> — each estate has a bonus goal; complete it for extra cash. Complete bounties to raise a streak (+25% per level, cap 3); a strike resets it.</li>' +
      '<li><strong>Rival estate</strong> — every 5th estate: the rival snipes more and your bounty pays double.</li>' +
      '<li><strong>Momentum</strong> — clean estates build a multiplier up to ×1.4; a strike resets it.</li>' +
      '<li><strong>Badges</strong> — complete estates, clean runs, bounties, and rival rounds to earn permanent badges.</li>' +
      '</ul>' +
      '<div class="btn-row">' +
      '<button class="btn" data-primary data-action="start" type="button">Open the estate</button>' +
      '<button class="btn secondary" data-action="back" type="button">Back</button>' +
      '</div>';
  }

  function bountyLineHTML() {
    if (!state.bounty) return '';
    const boss = state.rivalEstate ? 'Rival estate · ' : '';
    const status = state.bounty.done ? 'met' : 'not met';
    const reward = state.bounty.done ? ' · +$' + state.bounty.reward : '';
    const streak = state.bountyStreak > 0 ? ' · streak ' + state.bountyStreak : '';
    return '<p>' + boss + 'Bounty: <strong>' + status + '</strong> — ' + state.bounty.text + reward + streak + '</p>';
  }

  function summaryLineHTML() {
    return '<p class="summary-line">Summary: <strong>$' + state.estateCash + '</strong> banked · <strong>$' + state.score + '</strong> run · ' + state.rushes + ' rush' + (state.rushes === 1 ? '' : 'es') + ' · ' + state.strikes + '/' + L.MAX_STRIKES + ' strikes · bounty ' + (state.bounty.done ? 'met' : 'not met') + (state.bountyStreak > 0 ? ' (streak ' + state.bountyStreak + ')' : '') + ' · best $' + state.bestEstate + ' · best combo ' + state.bestCombo + ' · momentum ×' + L.momentumMultiplier(state).toFixed(2) + '</p>';
  }

  function summaryText() {
    return 'Estate Sale Sorter — $' + state.estateCash + ' banked · $' + state.score + ' run · best $' + state.bestEstate + ' · ' + state.rushes + ' rush' + (state.rushes === 1 ? '' : 'es') + ' · ' + state.strikes + '/' + L.MAX_STRIKES + ' strikes · bounty ' + (state.bounty.done ? 'met' : 'not met') + (state.bountyStreak > 0 ? ' (streak ' + state.bountyStreak + ')' : '') + ' · best $' + state.bestEstate + ' · best combo ' + state.bestCombo + ' · momentum ×' + L.momentumMultiplier(state).toFixed(2);
  }

  function copySummary() {
    const done = () => showToast('Summary copied');
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = summaryText();
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); }
      catch (e) { showToast('Copy failed — select the summary text'); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(summaryText()).then(done).catch(fallback);
    else fallback();
  }

  function resultsHTML() {
    return '<h2 id="overlayTitle">Estate complete.</h2>' +
      '<p>You sorted all ' + L.ESTATE_LOTS + ' lots and banked <strong>$' + state.estateCash + '</strong> this estate. ' +
      'Run total: <strong>$' + state.score + '</strong>.</p>' + summaryLineHTML() + bountyLineHTML() + bestLine() + momentumLineHTML() + dailyLineHTML() + newBadgeLineHTML() + badgeLineHTML() +
      '<div class="stat-grid">' +
      '<div class="stat"><span>Estate</span><strong>$' + state.estateCash + '</strong></div>' +
      '<div class="stat"><span>Run total</span><strong>$' + state.score + '</strong></div>' +
      '<div class="stat"><span>Rushes</span><strong>' + state.rushes + '</strong></div>' +
      '<div class="stat"><span>Strikes</span><strong>' + state.strikes + '/' + L.MAX_STRIKES + '</strong></div>' +
      '</div>' +
      '<div class="btn-row">' +
      (dailyMode
        ? '<button class="btn" data-primary data-action="daily" type="button">Play again today</button>' +
          '<button class="btn secondary" data-action="menu" type="button">Main menu</button>'
        : '<button class="btn" data-primary data-action="next" type="button">Next estate</button>' +
          '<button class="btn secondary" data-action="how" type="button">How to play</button>') +
      '<button class="btn secondary" data-action="copy" type="button">Copy summary</button>' +
      '</div>';
  }

  function bestLine() {
    return '<p>Best run: <strong>$' + state.best + '</strong></p>';
  }

  function momentumLineHTML() {
    const clean = Math.max(0, state.momentum - 1);
    return '<p>Momentum: <strong>×' + L.momentumMultiplier(state).toFixed(2) + '</strong> · ' + clean + ' clean estate' + (clean === 1 ? '' : 's') + ' in a row</p>';
  }

  function badgeNames(ids) {
    return (ids || []).map((id) => (Badges.BADGES.find((b) => b.id === id) || {}).name).filter(Boolean);
  }

  function badgeLineHTML() {
    const p = Badges.data();
    if (!p) return '';
    const names = badgeNames(p.badges);
    return '<p class="badge-line">Badges ' + p.badges.length + '/' + Badges.BADGES.length + (names.length ? ' · ' + names.join(' · ') : ' — no badges yet') + '</p>';
  }

  function newBadgeLineHTML() {
    if (!state.newBadges || !state.newBadges.length) return '';
    return '<p class="badge-line new">New badge' + (state.newBadges.length > 1 ? 's' : '') + ': ' + badgeNames(state.newBadges).join(' · ') + '</p>';
  }

  function dailyCardHTML() {
    return '<div class="daily-card"><p class="daily-title">Daily challenge · ' + Daily.key(new Date()) + '</p><p>Today’s house is the same for everyone. Best: <strong>$' + Daily.getDailyBest() + '</strong> · Streak: <strong>' + Daily.getStreak() + '</strong> day' + (Daily.getStreak() === 1 ? '' : 's') + '.</p><button class="btn" data-action="daily" type="button">Play daily</button></div>';
  }

  function history30CalendarHTML() {
    const rows = Daily.history(30);
    return '<h2 id="overlayTitle">Last 30 days</h2><p>Calendar view, oldest to newest.</p><div class="calendar">' +
      rows.map((r) => '<div class="cal-day' + (r.isToday ? ' today' : '') + '"><b>' + Number(r.date.slice(8, 10)) + '</b><span>' + (r.best ? '$' + r.best : '—') + '</span></div>').join('') +
      '</div><div class="btn-row"><button class="btn" data-action="back" type="button">Back</button></div>';
  }

  function dailyHistoryHTML() {
    const rows = Daily.history(7);
    return '<div class="history"><div class="history-head"><p class="history-title">Last 7 days</p><div class="history-actions"><button class="history-toggle" data-action="history30" type="button">30-day view</button><button class="history-toggle" data-action="calendar30" type="button">Calendar view</button></div><div class="history-row">' +
      rows.map((r) => '<span class="hist-day' + (r.isToday ? ' today' : '') + '"><b>' + r.label + '</b>' + (r.best ? '$' + r.best : '—') + '</span>').join('') +
      '</div></div>';
  }

  function history30HTML() {
    const rows = Daily.history(30).slice().reverse();
    return '<h2 id="overlayTitle">Last 30 days</h2><p>Daily bests, newest first.</p><div class="history-list">' +
      rows.map((r) => '<div class="history-row30' + (r.isToday ? ' today' : '') + '"><span>' + r.label + ' · ' + r.date + '</span><strong>' + (r.best ? '$' + r.best : '—') + '</strong></div>').join('') +
      '</div><div class="btn-row"><button class="btn" data-action="back" type="button">Back</button></div>';
  }

  function dailyLineHTML() {
    if (!dailyMode) return '';
    const streak = Daily.getStreak();
    return '<p>Daily best: <strong>$' + Daily.getDailyBest() + '</strong> · streak <strong>' + streak + '</strong> day' + (streak === 1 ? '' : 's') + (state.newDailyBest ? ' · new best!' : '') + (state.newDailyStreak ? ' · new streak!' : '') + '</p>';
  }

  function recentRunsHTML() {
    const rows = Runs.recent(5);
    if (!rows.length) return '';
    return '<div class="runs-card"><p class="runs-title">Recent runs</p><div class="runs-list">' +
      rows.map((r) => '<div class="run-row"><span class="run-date">' + r.key + (r.daily ? ' · daily' : '') + '</span><span class="run-score">$' + r.total + '</span><span class="run-meta">best $' + r.bestEstate + ' · ' + r.rushes + ' rush' + (r.rushes === 1 ? '' : 'es') + ' · ' + r.strikes + '/' + L.MAX_STRIKES + ' strikes</span></div>').join('') +
      '</div></div>';
  }

  function badgeGalleryHTML() {
    return '<div class="badge-gallery">' + Badges.BADGES.map((b) => {
      const on = Badges.unlocked(b.id);
      return '<span class="badge-item' + (on ? '' : ' locked') + '" title="' + b.desc + '"><span class="badge-mark">' + (on ? '★' : '·') + '</span><span class="badge-name">' + b.name + '</span></span>';
    }).join('') + '</div>';
  }

  function badgeBlockHTML() {
    const p = Badges.data();
    const names = badgeNames(p.badges);
    return '<div class="badge-block"><p class="badge-title">Badges ' + p.badges.length + '/' + Badges.BADGES.length + '</p><p class="badge-line">' + (names.length ? names.join(' · ') : 'No badges yet — complete estates, bounties, and rival rounds to earn them.') + '</p></div>';
  }

  function strikeHTML() {
    return '<h2 id="overlayTitle">House closed.</h2>' +
      '<p>Four strikes took the estate. You sorted <strong>' + state.lotsInEstate + ' of ' + L.ESTATE_LOTS +
      '</strong> lots this estate and have <strong>$' + state.score + '</strong> banked. ' +
      'A new run starts with a fresh house.</p>' + summaryLineHTML() + bountyLineHTML() + bestLine() + momentumLineHTML() + newBadgeLineHTML() + badgeLineHTML() +
      '<div class="stat-grid">' +
      '<div class="stat"><span>Run total</span><strong>$' + state.score + '</strong></div>' +
      '<div class="stat"><span>Sorted this estate</span><strong>' + state.lotsInEstate + '/' + L.ESTATE_LOTS + '</strong></div>' +
      '<div class="stat"><span>Rushes</span><strong>' + state.rushes + '</strong></div>' +
      '<div class="stat"><span>Strikes</span><strong>' + state.strikes + '/' + L.MAX_STRIKES + '</strong></div>' +
      '</div>' +
      '<div class="btn-row">' +
      (dailyMode
        ? '<button class="btn" data-primary data-action="daily" type="button">Try today’s daily</button>' +
          '<button class="btn secondary" data-action="menu" type="button">Main menu</button>'
        : '<button class="btn" data-primary data-action="restart" type="button">Try that estate again</button>' +
          '<button class="btn secondary" data-action="start" type="button">New run</button>') +
      '<button class="btn secondary" data-action="copy" type="button">Copy summary</button>' +
      '</div>';
  }

  /* ---------- events ---------- */

  binsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button.bin');
    if (!btn) return;
    choose(btn.dataset.cat);
  });

  overlayBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'start') startGame();
    else if (action === 'daily') startGame(Daily.dateSeed(), true);
    else if (action === 'restart') startGame(dailyMode ? Daily.dateSeed() : undefined, dailyMode);
    else if (action === 'menu') openOverlay(startScreenHTML());
    else if (action === 'history30') openOverlay(history30HTML(), startScreenHTML());
    else if (action === 'calendar30') openOverlay(history30CalendarHTML(), startScreenHTML());
    else if (action === 'copy') copySummary();
    else if (action === 'next') nextEstate();
    else if (action === 'how') {
      openOverlay(rulesHTML(), overlayBody.innerHTML);
    } else if (action === 'back') {
      if (overlayBackHTML) {
        const html = overlayBackHTML;
        openOverlay(html, null);
      } else {
        hideOverlay();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (overlayOpen) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 4) choose(CATS[n - 1]);
  });

  $('soundBtn').addEventListener('click', () => {
    muted = Sound.toggle();
    $('soundBtn').setAttribute('aria-pressed', String(!muted));
    $('soundBtn').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    saveSettings();
  });

  $('helpBtn').addEventListener('click', () => {
    openOverlay(rulesHTML());
  });

  boostEl.addEventListener('click', boostTimer);

  $('newRunBtn').addEventListener('click', () => {
    openOverlay(startScreenHTML());
  });

  /* ---------- boot ---------- */

  window.__ess = {
    get state() { return state; },
    choose: (cat) => choose(cat),
    start: startGame
  };

  loadSettings();
  $('soundBtn').setAttribute('aria-pressed', String(!muted));
  CATS.forEach((cat) => {
    const btn = binsEl.querySelector('button[data-cat="' + cat + '"]');
    if (btn) btn.disabled = false;
  });
  startGame();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();