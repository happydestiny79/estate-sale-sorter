# Estate Sale Sorter — project status

_Updated: 2026-12-28 by dylan (autonomous run)_

## Live URL

- Game: https://happydestiny79.github.io/estate-sale-sorter/
- APK: none — PWA on GitHub Pages (static, no build step); a native app is a separate decision.
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Sort each 8-lot estate into the right bin before the timer runs out; 4 strikes ends the estate; estates chain into one session; best score persists in localStorage.
- Keyboard 1–4 or tap/click bins; sound on/off; help overlay.
- Installable PWA: manifest + icons + service worker; offline after first load.

## Test results

- `node test.js`: 8/8 (determinism, value ranges, scoring, strikes, timeout, game-over lockout, shrinking timer, 300-seed soak).
- `node sim.js`: balance profile — completion 10/56/92/100% at 50/70/85/95% accuracy, median cash 57/140/174/195.
- CI: `.github/workflows/ci.yml` runs `node test.js` and `node sim.js` on PR/push.
- Full loop: played start-to-finish in Chromium at 390×844 and 1440×900 (local build). Live re-check runs after the Pages deploy and is recorded in the `Ready for playtest` issue.

## Known bugs

- None known in the logic/tests.
- Real-device install prompt, hardware touch, and feel/pacing are not device- or human-playtested.

## Next step

- Playtest on a real phone (tracked in the `Ready for playtest` issue), then a feel/polish pass if it holds.