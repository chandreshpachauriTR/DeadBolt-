# Deadbolt

An escape-room game show for mobile. Host Dex Marlowe locks you in; the clock runs and the prize pot drains. Four episodes of rising difficulty:

| Ep | Set | Rounds | Clock | Pot rate |
|----|-----|--------|-------|----------|
| 1 | The Locked Study | 6 | 12:00 | 10/s |
| 2 | Café Lumière (French café) | 7 | 14:00 | 12/s |
| 3 | The Palace Garden | 8 | 16:00 | 15/s |
| 4 | The Restricted Stacks (Hollowmere Academy library) | 9 | 18:00 | 20/s |

Episodes unlock in order. The library is an original wizard-school set (not the trademarked name); rename it in `www/js/scenes/library.js`.

## Run
It is a static offline PWA in `www/`. Serve it (`npx serve www`) or open `www/index.html`. Add `?debug=1` to expose `window.DBG`.

## Test
```bash
npm i -D playwright
npm test
```
`tests/rules.js` runs 59 rule checks; `tests/playthrough.js` solves all four episodes through the real UI.

## Rules and rewards
- Pot drains with the clock; hints and wrong guesses cost pot. Three wrong guesses in a row jam a lock for 10s.
- **Crowd Heat** x1/1.5/2/3 multiplies round bonuses: fast clears raise it, wrong guesses and hints lower it.
- **The Banker**: from halfway, an offer of the pot (30% + 9% per round, max 90%). Clock freezes; taking it forfeits escape bonus, medal, crate and unlock.
- **Commercial Break**: once per run, pay for +90s; the run is marked Assisted (medal capped at Silver).
- **Medals**: bronze/silver/gold by time left; platinum needs no hints, misses or boosters.
- **Sponsor deals**: Chronos (+60s, payout x0.8), High Roller (x1.5, no hints), Double or Nothing (300 stake, +900 on Silver+).
- **Prop Crates**: odds 60/24/11/4/1, pity guarantees Epic+ within 6 crates; 12 collectible props, every 4 give +10s on every clock (max +30s).
- **Daily Green Room**: 7-day streak; a missed day can be saved for 250 Bolts; day 7 gives a Golden Crate. **Daily Spotlight** episode: 2x Bolts, +25 Fame.
- **Golden Bolts**: 3 hidden per set; all 3 plus Gold+ earns a Director's Cut crate.
- **Boosters** (cap 3 each): Eagle Eye, Safety Net, Spare Minute, Host's Whisper, Golden Ticket.

## Android (Capacitor)
No APK is built in this repo.
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

## Container deploy
`Dockerfile` serves `www/` with nginx on port **8080** (health check: `/healthz`).
```bash
docker build -t deadbolt . && docker run --rm -p 8080:8080 deadbolt
```
