# Estate Sale Sorter — project status

_Updated: 2026-12-31 by ruben_

## Overnight handoff — 2026-12-31

 - Merged overnight: PR #20 daily history (cad28412), PR #21 badge gallery (0be0f62), PR #23 30-day history (b1feaf3), PR #24 badge tiers, PR #26 post-run summary, PR #27 badge tiers II, PR #28 copy summary, PR #29 badge tiers III, PR #30 daily calendar, PR #31 badge tiers IV, PR #32 summary best, PR #33 badge tiers V, PR #34 summary polish, PR #35 badge tiers VI, PR #36 recent runs, PR #37 badge tiers VII, PR #11 rush sim sweep (a909669). CI + Deploy green; live serves app v33 / ess-v30.
 - Suite: 50/50 tests; balance sim models both no-rush and all-rush (4 accuracies × 2000 seeds each).
 - Next: playtest issue #9 (rush pacing + hot/snipe rates); feature queue: badge tiers VIII or a playtest pass.
- Constraints observed: owned repo only, no spend/paid tools/account changes; one green-checked PR per step.

## Live URL

- Game: https://happydestiny79.github.io/estate-sale-sorter/
- APK: none — PWA on GitHub Pages (static, no build step); a native app is a separate decision.
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Sort each 8-lot estate into the right bin before the timer runs out; 4 strikes ends the run, completed estates chain into one session; best score persists in localStorage.
- Edge: 10% of lots are HOT FIND (3x value, labeled), and rivals snipe lots in later estates (4% → 24% by estate 10) — a sniped lot doesn't count and feeds the rival's cash. The HUD has a Rival pill that counts lots the rival has taken.
- Feedback is legible: a combo chip appears at 3+ in a row, and correct picks show the multiplier (×1.5/×2), RUSH (+25% under half-time), and the combo count. The timer turns gold and shows a RUSH chip while the pick is under half the limit.
- Results split estate cash from run total and tally rushes, so a playtest can see how much of a score came from speed versus volume.
- Each estate has a bounty, announced in a toast: sort 1 HOT FIND, clear the estate with no strikes, sort 3 Tools lots, or sort 7 of 8. Completing it pays a $50–$100 bonus and appears on the results card.
- Every fifth estate is a RIVAL ESTATE: the rival’s snipe chance rises 15 points and the bounty reward doubles. The toast and results card flag it.
- Each estate starts with one ⏱ time boost: use it for +5 seconds on the current lot (one charge, resets per estate).
- Bounties escalate with a streak: completing one raises the next bounty's reward by 25% per level (cap 3), and a strike resets it. The toast and results show the streak level.
- Badges persist in localStorage: First sale, Clean house (5 clean estates), Bounty hunter (10 bounties), Big fish ($300 estate), Rival tamer (a Rival estate), Speed demon (25 rushes), Ten estates, Spotless (10 clean), Rival veteran (5 Rival), Speed cap (50 rushes), Estate legend ($500), Twenty estate, Immaculate (20 clean), Rival legend (10 Rival), Marathon (100 rushes), and House emperor ($1,000). The start screen and results show the badge count and names.
- Daily challenge: a deterministic per-date seed, one estate, and a per-day best score stored locally; “Play again today” or “Main menu” after the result.
- Momentum — clean estates build a multiplier (×1.1 per clean estate, cap ×1.4); a strike resets it. Feedback, results, and help show it.
- Daily streak — completing a daily increments a consecutive-day counter; replaying the same day doesn’t double-count. Shown on the Daily card and results.
- Daily history — the Daily card shows a 7-day row of per-day bests (— for no play), with today highlighted, plus a 30-day view overlay of the last 30 bests, newest first.
 - Badge gallery — the start screen lists all forty-one badges with locked/unlocked state and descriptions on hover.
- Post-run summary — results and game-over screens show a one-line summary: banked, run total, rushes, strikes, bounty status, and momentum.
- Copy summary — both screens include a Copy summary button that puts the summary on the clipboard, with a textarea fallback.
- Summary best — the summary line includes the best estate this run and the bounty streak when active; `summary()` exposes `bestEstate`.
- Summary polish — the summary now also shows the bounty streak when active, plus best combo.
- Recent runs — the start screen lists the last five completed runs (score, best estate, rushes, strikes), capped at 50 stored.
- Daily calendar — the Daily card adds a Calendar view of the last 30 days, with today highlighted.
- The clock pauses behind Help/How to play and resumes from the same remaining time when the overlay closes; Back returns to the screen that opened the rules.
- Keyboard 1–4 or tap/click bins; sound on/off; help overlay.
- Installable PWA: manifest + icons + service worker; offline after first load.

## Test results

 - `node test.js`: 50/50 (48 previous + a summary best-estate test (correct pick, positive best, best equals estate cash), two badge-tier-V tests (hundred-estate/perfect; rival immortal/legend/estate god), two badge-tier-VI tests (two-hundred-estate/absolute; rival deity/mythic/estate deity), two recent-runs tests (newest-first order/cap at 50; daily flag/timestamp), and two badge-tier-VII tests (three-hundred-estate/perfect-world; rival transcendent/transcendent/estate infinite): window length, today flag, and empty early days; rival-estate test, determinism, ranges, scoring, strikes, timeout, game-over lockout, shrinking timer, 300-seed soak, rival snipes, hot finds, rush bonus, combo multipliers, bounty cycling/pay/fail, time-boost charge/reset, bounty streak, badge unlock/persist, daily seed/best, momentum, daily streak.)
 - `node sim.js`: both no-rush and all-rush sweeps (4 accuracies × 2000 seeds each). No-rush completion 11/58/93/100%, median cash 71/164/202/224. All-rush completion 11/58/93/100%, median cash 89/205/252/280. Rush raises cash without changing completion at these accuracies.
- Wider sweep (0.55–0.97, no rush): completion 20/40/72/93/99/100%, median cash 91/139/178/202/214/229 — the edge rates don't break the curve.
- Rush is live in the UI now (elapsed time is passed to the logic, and the timer restarts cleanly after a wrong pick). Worst-case all-rush sim at 85%: completion 93%, median cash 252 (vs 202 no-rush) — a reward for speed, not a difficulty drop; tune at playtest.
- CI: `.github/workflows/ci.yml` runs `node test.js` and `node sim.js` on PR/push.
- Full loop: played start-to-finish in Chromium at 390×844 and 1440×900 (local build). Live re-check runs after the Pages deploy and is recorded in the playtest issue.
- UI pass: Help/New-run overlays pause the clock and resume from the same remaining time; Back restores the prior screen; bounty toast appears at estate start and on completion; results show the bounty line; layouts re-checked with the combo pill visible at 390×844 and 1440×900.

## Known bugs

- Rush is live in the UI; the all-rush figures are a worst case, not the expected player mix. Pacing needs a playtest tune.
- Real-device install prompt, hardware touch, and feel/pacing are not device- or human-playtested.

## Next step

- Human playtest on a real phone (tracked in `Playtest: tune rush pacing + hot/snipe rates`, #9); tune rush pacing and the hot-find (10%) / snipe (4%→24%) rates from what feels right, and flag any bounty that feels too easy or impossible. The sim baseline keeps bounties disabled so it stays a pure sorting reference.
## Overnight run — 2026-12-31
- Merged PR #20 (`daily history: last-seven-day bests on the Daily card`) after green CI; merge commit `cad28412c`.
- PR #11 (`sim: model rush in balance sweep`) merged after green CI; merge commit `a909669`. The sweep models both no-rush and all-rush.
- Next: playtest issue #9 (rush pacing + hot/snipe rates).

## Overnight update — 2026-12-31 (merged)

- PR #20 (`daily history`) merged as `cad28412c`.
- PR #11 (`sim: model rush in balance sweep`) was rebased onto main and merged as `a9096695`; `sim.js` now runs no-rush and all-rush sweeps (4 accuracies × 2000 seeds), and CI is green.
- Next: playtest issue #9 (rush pacing + hot/snipe rates). The old #11 branch is closed/merged.

- 00:26 EST — merged #29 (`badge tiers III: add five higher-tier milestones`) after green CI; merge commit `c1527137`.

## Overnight close — 2026-12-31
- 07:17 EST — overnight merge loop completed with 0 merges / 0 held; no open PRs. #29 is merged; next is playtest #9.
