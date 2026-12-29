# Estate Sale Sorter — project status

_Updated: 2026-12-28 by hermes (rival counter slice)_

## Live URL

- Game: https://happydestiny79.github.io/estate-sale-sorter/
- APK: none — PWA on GitHub Pages (static, no build step); a native app is a separate decision.
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Sort each 8-lot estate into the right bin before the timer runs out; 4 strikes ends the estate; estates chain into one session; best score persists in localStorage.
- Edge: 10% of lots are HOT FIND (3x value, labeled), and rivals snipe lots in later estates (4% → 24% by estate 10) — a sniped lot doesn't count and feeds the rival's cash. The HUD shows a Rival pill counting lots the rival has taken.
- Keyboard 1–4 or tap/click bins; sound on/off; help overlay.
- Installable PWA: manifest + icons + service worker; offline after first load.

## Test results

- `node test.js`: 10/10 (8 original + rival snipe + hot-find tests; determinism, ranges, scoring, strikes, timeout, game-over lockout, shrinking timer, 300-seed soak).
- `node sim.js`: balance profile — completion 11/58/93/100% at 50/70/85/95% accuracy, median cash 71/164/202/224 (up from 57/140/174/195 before the edge slice).
- CI: `.github/workflows/ci.yml` runs `node test.js` and `node sim.js` on PR/push.
- Full loop: played start-to-finish in Chromium at 390×844 and 1440×900 (local build). Live re-check runs after the Pages deploy and is recorded in the `Ready for playtest` issue.

## Known bugs

- None known in the logic/tests.
- Real-device install prompt, hardware touch, and feel/pacing are not device- or human-playtested.

## Next step

- Review and merge this branch (Rival HUD pill). Then playtest on a real phone (tracked in the `Ready for playtest` issue), then tune the hot-find (10%) and snipe (4%→24%) rates from what feels right.