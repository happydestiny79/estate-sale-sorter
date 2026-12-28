# Estate Sale Sorter (prototype)

Niche: estate-sale and resale hobbyists. Each lot is one item; file it into the right bin before the timer runs out.

- Bins: Glass & China, Books & Paper, Tools & Hardware, Linens & Textiles
- Right bin = cash equal to the lot's appraised value. Wrong bin or timeout = strike. Four strikes ends the estate.
- Timer shrinks as you sort more lots (10s down to a 4s floor); quick picks earn a rush bonus.
- Runs continue into a new estate, so one play session is a chain of estates, not a single 8-lot run.

## Files

- `logic.js` — pure rules, seeded RNG, scoring, strikes, timer math (no DOM)
- `items.js` — lot inventory and appraised values
- `app.js` — UI, timer, sound, overlays, best-score persistence, service-worker registration
- `style.css` — layout, mobile rules, overlays
- `sim.js` — headless balance tool: plays N estates with a fixed 85% accuracy and prints per-estate cash stats
- `test.js` — node unit tests + 300-game soak
- `make_icons.py` — regenerates `icons/*.png` from the brand mark
- `manifest.webmanifest` — PWA manifest (standalone, portrait, 192/512/180/maskable icons)
- `sw.js` — offline cache; bump `CACHE` when you ship asset changes or returning players get stale files

## Run

Shareable, no server needed: open `index.html` in a browser. Everything is local static files, no build step.

For the installable/offline path, serve it over HTTP(S) — service workers do not run on `file://`:

```
python3 -m http.server 8123
# then open http://127.0.0.1:8123/
```

On a phone, serve it from your machine and open that address (or deploy the folder to any static host). Add to home screen from the browser menu.

## Packaging status

This is a PWA, not an APK: manifest + icons + `sw.js` give install-to-home-screen and offline play. A native wrapper (Capacitor/Cordova) or app-store build is still a separate step and needs a signing identity.

## Verified

- `node test.js`: 8/8 pass (determinism, value ranges, scoring, strikes, timeout, game-over lockout, shrinking timer, 300-game random soak).
- `node sim.js`: balance profile with a fixed 85% solver — per-estate cash distribution and completion rate printed.
- Offline: with the network off after first load, a fresh reload still runs the game from the service-worker cache, and correct/wrong bins behave normally (score +$11, strike on the wrong bin).
- `file://`: the game runs directly from the folder with no server and no service worker.
- Phone viewport 390x844 @2x: 4 bins fit without horizontal overflow; vertical overflow is 0px at an 845px viewport height, 1px of subpixel rounding at exactly 844 (the `.app` min-height `100dvh` lands on 844.91) — no scrollable content, no visible scrollbar.
- Service worker `ess-v2` precaches 11 entries; manifest parses with 3 icon entries; all icons return 200.

## Not verified

- A real device install prompt or Android/iOS packaging build (no signing identity, no device).
- Real timeout path in a browser (covered in logic tests only).
- Feel, pacing, difficulty balance, sound, art — nobody has played it yet.