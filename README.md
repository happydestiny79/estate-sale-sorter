# Estate Sale Sorter (prototype)

Niche: estate-sale and resale hobbyists. Each lot is one item; file it into the right bin before the timer runs out.

- Bins: Glass & China, Books & Paper, Tools & Hardware, Linens & Textiles
- Right bin = cash equal to the lot's appraised value. Wrong bin or timeout = strike. Three strikes ends the estate.
- Timer shrinks as you sort more lots (10s down to a 4s floor).

Files: `logic.js` (pure rules, seeded RNG), `test.js` (node), `index.html` (playable page, loads logic.js).

## Verified
- `node test.js`: 8/8 pass (determinism, value ranges, scoring, strikes, timeout, game-over lockout, shrinking timer, 300-game random soak).
- Headless Chrome dump: page renders, 4 bins, first lot, HUD present.
- Headless Chrome click probe: correct bin scores, wrong bins strike, game-over panel shows at 3 strikes.

## Not verified
- Real timeout path in a browser (covered in logic tests only).
- Feel, pacing, difficulty balance, mobile/touch layout, sound, art. Nobody has played it yet.
- Not an APK. Browser only.

## Run
Open `index.html` in a browser.
