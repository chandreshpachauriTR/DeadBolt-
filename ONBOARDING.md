# Deadbolt: team onboarding

A daily escape-room puzzle for mobile. A new room every day; a pretend $50,000 prize pot drains while you think; you finish, earn a medal, keep a streak, and climb a daily leaderboard. **It is just a game: no real money, no prizes, nothing to buy.**

This repo is a working demo (five sample rooms, all open). This guide is for the four of us who take it from here.

## 1. Who owns what

| Role | Owns | Main files |
|------|------|-----------|
| **Game lead** (game overview, puzzles, rewards) | Rules, difficulty, the daily schedule, room content, reward balance, all player-facing wording | `www/js/scenes/*.js` (rooms), `www/schedule.json`, reward tables in `www/js/core.js` (`BOOSTERS`, `PROPS`, `FAME`, `MEDALS`, `DAILY`), per-room costs (`drainSecs`, `hintCost`, `wrongCost`), `HEAT`/`EP_REWARD` in `www/js/engine.js` |
| **Web dev** | The app's screens and look: home, deal screen, briefing, end screen, icons, layout, accessibility | `www/index.html`, `www/css/app.css`, `www/js/ui.js`, `www/js/icons.js`, `www/js/engine.js` (HUD, dialogs), `tests/rules.js`, `tests/playthrough.js` |
| **Mobile dev** | Android (and later iOS) packaging, installable web app, device testing, store listing | `capacitor.config.json`, `android/` (generated), `www/sw.js`, `www/manifest.webmanifest`, `www/config.js` |
| **Backend dev** | Accounts, cloud saves, leaderboards, storage, security, deploy | `server/*.js`, `infra/dynamodb.yaml`, `Dockerfile`, `tests/server.js`, `tests/online.js` |

Rule of thumb: if you change something someone else owns, tag them on the pull request.

## 2. Run it in five minutes

```bash
git clone https://github.com/chandreshpachauriTR/DeadBolt-.git && cd DeadBolt-
npm install
npm start                 # http://localhost:8080  (add ?debug=1 for the test hooks)
```
- Offline only: just open `www/index.html` in a browser (no server needed; leaderboards and cloud save are off).
- Tests (need a Chromium for Playwright; if it can't find one set `CHROMIUM_PATH` to its binary):
```bash
npm test                  # API + game rules + every room solved end to end + browser/server e2e
```
- Android: `npm run cap:add` once, then `npm run cap:sync` and open in Android Studio (`npm run cap:open`). Set `window.DEADBOLT_API` in `www/config.js` to the server's https URL, otherwise the app plays offline only.

## 3. How it works

**Client (`www/`)** is plain JavaScript, HTML, CSS and SVG, served as-is (no build step, no framework). Classic scripts share one global `DB` object.
- `core.js`: constants, the save file (`DB.meta`, in localStorage), the daily schedule maths (`DB.puzzle`).
- `engine.js`: one run of a room: the draining pot, timer, Heat, the Producer's cash-out, hints, boosters, puzzle dialogs, scoring. Rooms talk to it through the small API object `G`.
- `scenes/*.js`: **a room is data + SVG**: rounds with hints, items, handlers for each tappable thing, and the artwork. No engine changes are needed to add one.
- `ui.js`: the screens around the game. `icons.js`: the custom icon set; it also replaces emojis in the UI automatically (puzzle items keep their emoji).
- `online.js`: anonymous account, cloud save sync, leaderboards. The game works without it.

**Server (`server/`)** is a small Node.js app (no framework) that serves `www/` and a JSON API: register, save, run submission (sanity-checked), leaderboards (all-time and per day). Storage is local files by default and DynamoDB when `TABLE_NAME` is set (`infra/dynamodb.yaml` creates the table and its minimal IAM policy). `GET /api/status` reports whether storage is really durable.

**The daily puzzle**: `www/schedule.json` (launch date, order, per-date overrides) decides which room is "today". The app and the server both read it and must agree (a test checks 60 days).

**Deploy**: the `Dockerfile` runs the server on port 8080 (health check `/healthz`). The Lift portal builds and deploys the `main` branch.

## 4. Cookbook

- **Add a room:** copy `www/js/scenes/newsroom.js` (a complete example using six different puzzle types), then register it in `www/index.html`, `www/sw.js`, `server/scenes.js` and `www/schedule.json`, and run `node tools/make-thumbs.js` for its card picture. Add a solution to `tests/playthrough.js`. `npm test` checks structure, hints and tap areas for every room.
- **Tune the game:** edit numbers in the scene (`drainSecs`, `hintCost`, `wrongCost`) and the tables in `core.js` / `engine.js`. Rules checks live in `tests/rules.js`.
- **Change wording:** it is all in `ui.js`, `engine.js`, the scene files and `index.html`. Keep the "just a game" wording.
- **Add an icon:** add a drawing to `www/js/icons.js` and map the emoji it replaces.
- **Add an API endpoint:** `server/index.js` (`routes`), with a test in `tests/server.js`.

## 5. Working together

- Work on a branch, open a pull request into `main`, and run `npm test` first. `main` is what Lift deploys, so keep it working.
- Do not commit secrets: no AWS keys, no Android signing key or passwords. The demo APK was signed with a throwaway key whose password was shared in a chat, so **make a fresh signing key** for any real release and keep it private.
- Tests use a real browser, so UI changes need a passing `tests/rules.js`, and new puzzles need a playthrough.
- Status when this was written: pull request #9 (neutral wording and the newsroom room) was open and not merged; `main` was older than that branch.

## 6. What is not done yet

**Everyone**
- A person (not a test bot) has never played the economy at human pace. Drain times, hint costs and Bolt rewards are estimates.
- Nothing has been tested on a real phone.

**Game lead**
- Review rooms for fairness by playing them. Decide the real daily difficulty curve and the order of rooms.
- Decide whether cases (the random rewards) stay random, or become fixed rewards.
- Plan where new daily rooms come from (each one is hand-built today).

**Web dev**
- Accessibility audit (contrast, screen reader labels, reduced motion), tablet/small-phone layouts.
- Decide whether to move the screens to a framework (the string-built screens in `ui.js` are the hardest part to maintain; the engine and room scenes can stay plain).

**Mobile dev**
- Rebuild the APKs from the latest branch, test on real devices, create a proper signing key, app icon and name, and decide on the AAB/Play Store route.
- Verify the installable web app and offline behaviour on real devices.

**Backend dev**
- Connect the DynamoDB table and the task-role policy in the real AWS account and confirm `/api/status` says `"durable": true` (the DynamoDB code has only been run against stubs).
- Name moderation, a privacy notice and "delete my data", monitoring and alerts, a plan to reset the leaderboard.
- One scored attempt per day and streak sync across devices need permanent storage first.

## 7. Words used in the game

- **Pot:** the pretend $50,000 that drains with time, hints and wrong guesses.
- **Heat:** the crowd's mood; fast solves slow the drain.
- **Producer's cash-out:** from halfway the producer offers cash to quit now.
- **Bolts:** the earned currency. **Cases:** prop cases with random rewards. **Golden Bolts:** 3 hidden per room.
- **Spotlight:** today's puzzle pays double Bolts on the first clear.
- **Daily Green Room:** a 7-day login reward track (separate from the **puzzle streak**).
