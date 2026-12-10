# Deadbolt

A daily escape-room puzzle for mobile. Host Milo Vance locks you in; the timer counts up and a pretend $50,000 prize pot drains. **Just a game: no real money, no prizes, nothing to buy.** Four sample rooms of rising difficulty (in production, one new room a day):

| Room | Set | Rounds | Pot empties in |
|------|-----|--------|----------------|
| 1 | The Locked Study | 6 | 15:00 |
| 2 | Café Lumière (French café) | 7 | 17:30 |
| 3 | The Palace Garden | 8 | 20:00 |
| 4 | The Restricted Stacks (Hollowmere Academy library) | 9 | 22:30 |
| 5 | The Midnight Edition (newsroom at deadline) | 6 | 17:30 |

Room 5 is set in a fictional news agency ("The Meridian Wire") with invented places and people, and its clues build on newsroom habits: checking a source's timeline, fact-checking figures, working out a real percentage, ordering photos by logic, and copy-editing. Add rooms by writing a scene in `www/js/scenes/` and listing it in `schedule.json`.

Outside demo mode, rooms unlock in order. The library is an original wizard-school set (not the trademarked name); rename it in `www/js/scenes/library.js`.

## Run
It is a static offline PWA in `www/`. Run `npm start`, or just open `www/index.html` for offline-only play. Add `?debug=1` to expose `window.DBG`.

## Rules and rewards
- **No time limit.** The timer counts up from 0:00. Every puzzle starts with a **$50,000 pot** that drains the longer you take (the empty-by time grows with the episode: 15, 17.5, 20 and 22.5 minutes).
- A hint and each wrong guess take a fixed share off the pot. Three wrong guesses in a row jam a lock for 10 seconds.
- If the pot reaches **$0** you can still finish, but with **0 points**: no prize, no medal, no Bolts, Fame or cases. It still counts as a clear, so the next room unlocks.
- **Crowd Heat:** clear rounds faster than par and the crowd slows the drain by 15%, 30%, then 50% (ON FIRE). Misses and hints cool it.
- **The Producer's cash-out:** from halfway, an offer of 30% + 9% per round of the pot (max 90%). The drain pauses while you decide. Taking it forfeits medal, case and unlock.
- **Medals** by pot left: bronze, silver (>25%), gold (>50%); platinum needs no hints, misses or boosters. Boosters cap at silver.
- **Sponsor deals:** Chronos (pot drains 25% slower, payout ×0.8), Headliner (×1.5, hints disabled), Bonus Challenge (300 Bolt entry, +900 on Silver+). Golden Ticket ×1.5.
- **Boosters** (cap 3 each, overflow pays 40 Bolts): Eagle Eye, Safety Net, Time Freeze (pot stops draining for 60s), Host's Whisper, Golden Ticket.
- **Prop Cases:** a reward meter guarantees a top-tier reward within 6 cases; 12 collectible props, every 4 slow the drain by 3% (max 9%).
- **Daily Green Room:** 7-day streak (pay 250 Bolts to save a missed day; day 7 = Golden Case). **Daily Spotlight** puzzle: 2× Bolts, +25 Fame.
- **Golden Bolts:** 3 hidden per set. All 3 plus Gold+ earns a Director's Cut case.
- Later rooms pay more Bolts and Fame for the same pot (×1, ×1.25, ×1.5, ×2).

## Daily puzzle
One set a day, like a daily crossword. The home screen leads with **Today's puzzle** (puzzle number, a countdown to the next one, your streak) and keeps the other sets in an **Archive** for practice.
- **Schedule:** `www/schedule.json` sets the launch date, the order the sets rotate in, and optional per-date overrides (`"overrides": {"2026-12-24": "library"}`). It is plain date arithmetic, so it works offline and needs no server. A new set still needs a scene file in `www/js/scenes/`.
- **Puzzle streak:** finishing today's puzzle (even with an empty pot) extends the streak; a missed day resets it, the best streak is kept. Only today's puzzle counts, practice runs do not.
- **Spotlight:** today's puzzle pays double Bolts on the first clear of the day.
- **Share:** the end screen has a Share button (native share sheet, or copy to clipboard): puzzle number, result, a pot bar and the streak. It never includes the player's name.
- **Daily leaderboard:** the Leaderboards screen has a Today tab with that day's puzzle board (the server checks the score is for that day's puzzle, within one day of the server date). It still also counts toward the all-time board.
- **Demo mode:** all four sets are open from the start (`DB.UNLOCK_ALL` in `www/js/core.js`, or `?locked=1` for the old unlock chain). `?debug=1&puzzle=cafe` forces today's puzzle for testing.

## Online play (server)
`server/` is a dependency-light Node server that serves the game and a small JSON API. Players get an anonymous account on first launch (no sign-up), their progress syncs to the server, and each episode has a global leaderboard. The game still works fully offline; the lobby shows whether cloud save is on.

| Endpoint | Purpose |
|----------|---------|
| `POST /api/register` | create an anonymous player, returns `id` + `secret` (kept on the device) |
| `GET/PUT /api/save` | cloud save with optimistic revisions (409 on conflict; the richer save wins) |
| `POST /api/runs` | submit an escape for the leaderboard (checked against the episode's real limits) |
| `GET /api/leaderboard?ep=study` | top 25 for an episode |
| `GET /healthz`, `GET /api/status` | health check; storage mode |

Moving to a new phone: Lobby → Cloud save shows a player code; paste it on the other device.

**Storage.** With no config the server keeps JSON files in `DATA_DIR`. That is fine for trying it out, but container disks are wiped on every redeploy, so real players need DynamoDB (below). `GET /api/status` only reports `"durable": true` after a live read of the table succeeds; otherwise it shows `storageError` (for example `ResourceNotFoundException` = wrong table name, `AccessDeniedException` = the role lacks the policy).

### AWS setup (one time)
1. **Create the table and policy.** `infra/dynamodb.yaml` is a CloudFormation template: a pay-per-request table with string keys `PK` (partition) and `SK` (sort), point-in-time recovery and encryption, plus a least-privilege policy allowing only `GetItem`, `PutItem`, `UpdateItem` and `Query` on that table.
   ```bash
   aws cloudformation deploy --template-file infra/dynamodb.yaml --stack-name deadbolt-data \
     --capabilities CAPABILITY_NAMED_IAM --parameter-overrides TableName=deadbolt-data
   aws cloudformation describe-stacks --stack-name deadbolt-data --query "Stacks[0].Outputs"
   ```
   (Or paste the template into the CloudFormation console, or hand it to your platform team.)
2. **Give the app access.** Attach the `PolicyArn` from the stack outputs to the IAM *task role* of the Lift app. Find it in ECS: the `deadbolt` service → task definition → "Task role" (not the execution role). If Lift manages that role, ask the Platform Engineering team to attach the policy.
3. **Point the app at the table.** In the Lift portal, add the runtime environment variable `TABLE_NAME=deadbolt-data`, then redeploy.
4. **Verify.**
   ```bash
   curl https://deadbolt.lift-portal.09566.aws-int.thomsonreuters.com/api/status
   # expect: {"ok":true,"store":"dynamodb","durable":true,...}
   ```
   The container log also prints `storage check: ok` (or `FAILED: <reason>`) at startup. The DynamoDB code is unit-checked against stubbed calls; this first live check is its real test.

| Env var | Default | |
|---------|---------|--|
| `PORT` | 8080 | |
| `TABLE_NAME` | unset | DynamoDB table; unset = local files |
| `AWS_REGION` | us-east-1 | |
| `DATA_DIR` | tmp dir | file store location |
| `TRUST_PROXY` | 1 in the Docker image | read the client IP from `X-Forwarded-For` (behind a load balancer) |
| `CORS_ORIGINS` | Capacitor origins | allowed origins for the Android app |

**Cheating.** The game runs on the player's device, so the server cannot prove a run was honest. It rejects impossible ones (prize above what the episode can pay, faster than 8 s per round, platinum with hints, bad medals), rate-limits runs and sign-ups, and validates saves. A determined player can still forge a plausible score. Names are filtered to letters, digits and basic punctuation but there is no profanity filter.

```bash
npm install && npm start            # http://localhost:8080
docker build -t deadbolt . && docker run --rm -p 8080:8080 deadbolt
```

## Tests
```bash
npm test     # API + rule checks + playthrough of all 4 episodes + browser/server end-to-end
```
Set `CHROMIUM_PATH` if Playwright can't find its browser.
