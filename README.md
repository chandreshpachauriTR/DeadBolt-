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
It is a static offline PWA in `www/`. Run `npm start`, or just open `www/index.html` for offline-only play. Add `?debug=1` to expose `window.DBG`.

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
The app loads the game from the device, so for cloud saves and leaderboards set `window.DEADBOLT_API` in `www/config.js` to your server's full https URL before `npx cap sync`. Leave it empty and the app plays offline only.
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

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
npm test     # API (16) + rule checks (59) + playthrough of all 4 episodes + browser/server end-to-end (8)
```
Set `CHROMIUM_PATH` if Playwright can't find its browser.
