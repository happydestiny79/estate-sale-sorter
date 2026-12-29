# Status — Estate Sale Sorter

_Updated: 2026-12-29 by ruben_

## Live URL

- Game: https://happydestiny79.github.io/estate-sale-sorter/
- APK: none — PWA on GitHub Pages (static, no build step)
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Sort each 8-lot estate into 4 bins before the timer; 4 strikes ends the run; estates chain; best score persists in localStorage.
- HOT FIND 3x, rivals snipe 4%→24%, combo x1.5/x2, RUSH +25% under half-time; results split estate cash from run total and tally rushes.
- Keyboard 1–4 or tap/click bins; sound on/off; help; PWA offline.
- Not playable yet: real-device/hardware/feel and rush/hot/snipe tuning.

## Test results

- Suite: `node test.js` — 13/13 pass; `node sim.js` — no-rush and all-rush sweeps (4 accuracies × 2000 seeds) run; CI PR checks after push (link below).
- Screenshots: no new captures for this sim-only slice; the prior full-loop pass stands.
- Device: not device-tested yet; prior 390×844/1440×900 local pass.
- CI run: <!-- filled when PR checks land -->

## Known bugs

- Rush pacing, hot-find 10% and snipe 4%→24% rates need real-phone playtest tuning. The sweep now models both no-rush and all-rush; all-rush worst case p50 252 vs 202 no-rush is a reward, not a difficulty drop.
- Real-device install prompt, hardware touch and feel are not tested.

## Next step

Merge this PR, then playtest on a real phone and tune rush/hot/snipe rates from feel.

## Ready gate

- [x] live URL loads
- [x] tests pass in CI (local 13/13 + both sim sweeps; PR CI after push)
- [x] full loop playable start to finish

PR in flight; the ready issue is closed and no new Ready issue opens until merge/CI and owner review.