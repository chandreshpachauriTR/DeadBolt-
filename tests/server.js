/* API tests: node tests/server.js  (no browser, no network; uses a temp file store) */
"use strict";
const http = require("http"), os = require("os"), path = require("path"), fs = require("fs"), assert = require("assert");
const { createSchedule } = require("../server/schedule");
const { createApp } = require("../server/index"), { FileStore } = require("../server/store"), { maxPrize } = require("../server/rules"), { loadScenes } = require("../server/scenes");

let pass = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { console.error("FAIL  " + name + "\n      " + (e.stack || e).toString().split("\n").slice(0, 4).join("\n      ")); process.exitCode = 1; } };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "db-test-"));
  const srv = http.createServer(createApp({ REG_LIMIT: "100000" }, new FileStore(dir)));
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + srv.address().port;
  const call = async (method, p, body, tok, extra) => {
    const r = await fetch(base + p, { method, headers: Object.assign({ "Content-Type": "application/json" }, tok ? { Authorization: "Bearer " + tok } : {}, extra || {}), body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch (e) { /* not json */ } return { s: r.status, j, text, h: r.headers };
  };
  const reg = async (name) => { const r = await call("POST", "/api/register", { name }); return { id: r.j.id, tok: r.j.id + "." + r.j.secret, name: r.j.name, s: r.s }; };
  const save = (over) => Object.assign({ v: 2, name: "X", bolts: 150, fame: 0, crates: 1, eps: {}, stats: { runs: 0 } }, over);
  const scenes = loadScenes(path.join(__dirname, "..", "www"));
  const good = (ep, over) => Object.assign({ ep, prize: 20000, medal: "gold", used: 300, hints: 0, wrong: 1 }, over);

  console.log("server api");
  await t("healthz and status", async () => { assert.strictEqual((await call("GET", "/healthz")).s, 200); const s = await call("GET", "/api/status"); assert.deepStrictEqual(s.j.episodes, ["study", "cafe", "garden", "library", "newsroom"]); assert.strictEqual(s.j.durable, false); });
  await t("status only claims durable storage when it is reachable", async () => {
    const mkSrv = async (store) => { const s = http.createServer(createApp({}, store)); await new Promise((r) => s.listen(0, "127.0.0.1", r)); return s; };
    const good = Object.assign(new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "db-test-"))), { kind: "dynamodb", durable: true });
    let s = await mkSrv(good); let j = await (await fetch("http://127.0.0.1:" + s.address().port + "/api/status")).json(); s.close();
    assert.deepStrictEqual([j.ok, j.durable, j.store], [true, true, "dynamodb"]);
    const bad = Object.assign(new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "db-test-"))), { kind: "dynamodb", durable: true, health: async () => ({ ok: false, error: "AccessDeniedException" }) });
    s = await mkSrv(bad); j = await (await fetch("http://127.0.0.1:" + s.address().port + "/api/status")).json(); s.close();
    assert.deepStrictEqual([j.ok, j.durable, j.storageError], [false, false, "AccessDeniedException"]);
  });
  await t("serves the game with security headers", async () => { const r = await call("GET", "/"); assert.strictEqual(r.s, 200); assert.match(r.text, /Deadbolt/); assert.match(r.h.get("content-security-policy"), /default-src 'self'/); assert.strictEqual(r.h.get("x-content-type-options"), "nosniff"); });
  await t("blocks path traversal", async () => { for (const p of ["/../server/index.js", "/%2e%2e/package.json", "/..%2fserver%2findex.js"]) { const r = await call("GET", p); assert.ok(r.s === 403 || r.s === 404, p + " -> " + r.s); assert.ok(!/createApp/.test(r.text)); } });
  await t("register sanitises names", async () => { const a = await reg("<script>alert(1)</script>"); assert.strictEqual(a.s, 201); assert.ok(!/[<>()]/.test(a.name)); const b = await reg("   "); assert.strictEqual(b.name, "Bolttt"); const c = await reg("x".repeat(80)); assert.strictEqual(c.name.length, 18); });
  await t("save round-trips and bumps rev", async () => {
    const p = await reg("Ada"); const g0 = await call("GET", "/api/save", undefined, p.tok); assert.strictEqual(g0.j.rev, 0); assert.strictEqual(g0.j.save, null);
    const w = await call("PUT", "/api/save", { rev: 0, save: save({ bolts: 900, fame: 55 }), name: "Ada" }, p.tok); assert.strictEqual(w.j.rev, 1);
    const g1 = await call("GET", "/api/save", undefined, p.tok); assert.strictEqual(g1.j.save.bolts, 900); assert.strictEqual(g1.j.rev, 1);
  });
  await t("stale rev gets 409 with the server copy", async () => {
    const p = await reg("Bo"); await call("PUT", "/api/save", { rev: 0, save: save({ bolts: 500 }) }, p.tok);
    const c = await call("PUT", "/api/save", { rev: 0, save: save({ bolts: 1 }) }, p.tok); assert.strictEqual(c.s, 409); assert.strictEqual(c.j.save.bolts, 500); assert.strictEqual(c.j.rev, 1);
  });
  await t("rejects malformed or absurd saves", async () => {
    const p = await reg("Cy");
    for (const bad of [null, [], "x", save({ v: 1 }), save({ bolts: -1 }), save({ bolts: 1.5 }), save({ fame: 1e12 }), save({ eps: { hogwarts: {} } })]) { const r = await call("PUT", "/api/save", { rev: 0, save: bad }, p.tok); assert.strictEqual(r.s, 400, JSON.stringify(bad)); }
    assert.strictEqual((await call("PUT", "/api/save", { rev: 0, save: save({ pad: "x".repeat(70000) }) }, p.tok)).s, 413);
    assert.strictEqual((await call("PUT", "/api/save", "{not json", p.tok)).s, 400);
  });
  await t("auth is required and secrets are checked", async () => {
    const p = await reg("Di"); assert.strictEqual((await call("GET", "/api/save")).s, 401);
    assert.strictEqual((await call("GET", "/api/save", undefined, p.id + ".wrongwrongwrongwrongwrong")).s, 401);
    assert.strictEqual((await call("GET", "/api/save", undefined, "nobody.wrongwrongwrongwrongwrong")).s, 401);
    assert.strictEqual((await call("GET", "/api/save", undefined, p.tok)).s, 200);
  });
  await t("one player cannot overwrite another's save", async () => {
    const a = await reg("Eve"), b = await reg("Fay"); await call("PUT", "/api/save", { rev: 0, save: save({ bolts: 777 }) }, a.tok);
    const g = await call("GET", "/api/save", undefined, b.tok); assert.strictEqual(g.j.save, null);
  });
  await t("accepts a plausible run and ranks it", async () => { const p = await reg("Gus"); const r = await call("POST", "/api/runs", good("study"), p.tok); assert.strictEqual(r.s, 200); assert.strictEqual(r.j.rank, 1); });
  await t("rejects impossible runs", async () => {
    const cases = [good("study", { prize: maxPrize() + 1 }), good("study", { prize: 0 }), good("study", { used: 5 }), good("study", { used: 99999 }), good("study", { medal: "mythic" }), good("study", { medal: "platinum", hints: 1 }),
      good("hogwarts"), good("study", { prize: "999" }), good("study", { hints: -1 }), good("study", { medal: "none" })];
    for (const c of cases) { const p = await reg("Hal"); const r = await call("POST", "/api/runs", c, p.tok); assert.strictEqual(r.s, 422, JSON.stringify(c) + " -> " + r.s); }
  });
  await t("runs are rate limited per player", async () => { const p = await reg("Ivy"); assert.strictEqual((await call("POST", "/api/runs", good("cafe"), p.tok)).s, 200); assert.strictEqual((await call("POST", "/api/runs", good("cafe", { prize: 30000 }), p.tok)).s, 429); });
  await t("leaderboard keeps each player's best, sorted, and flags me", async () => {
    const [a, b] = [await reg("Jo"), await reg("Kim")];
    await call("POST", "/api/runs", good("garden", { prize: 15000 }), a.tok); await call("POST", "/api/runs", good("garden", { prize: 40000 }), b.tok);
    const lb = await call("GET", "/api/leaderboard?ep=garden", undefined, a.tok);
    assert.deepStrictEqual(lb.j.rows.map((r) => r.name), ["Kim", "Jo"]); assert.deepStrictEqual(lb.j.rows.map((r) => r.me), [false, true]); assert.strictEqual(lb.j.you.rank, 2);
    assert.ok(!JSON.stringify(lb.j).includes(a.id), "public board must not leak player ids");
    assert.strictEqual((await call("GET", "/api/leaderboard?ep=nope")).s, 400);
  });
  await t("daily boards: only that day's puzzle, dated, and separate from all-time", async () => {
    const sch = createSchedule(path.join(__dirname, "..", "www"), ["study", "cafe", "garden", "library", "newsroom"]);
    const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const today = day(0), ep = sch.pick(today).ep, other = ["study", "cafe", "garden", "library", "newsroom"].find((e) => e !== ep);
    const a = await reg("Daily A"), b = await reg("Daily B"), c = await reg("Daily C"), d = await reg("Daily D"), e = await reg("Daily E");
    const r = await call("POST", "/api/runs", good(ep, { prize: 33000, date: today }), a.tok); assert.strictEqual(r.s, 200); assert.strictEqual(r.j.rank, 1);
    await call("POST", "/api/runs", good(ep, { prize: 21000 }), b.tok);                                  // practice run, no date
    const daily = await call("GET", "/api/leaderboard?ep=" + ep + "&date=" + today, undefined, a.tok);
    assert.deepStrictEqual(daily.j.rows.map((x) => x.name), ["Daily A"]); assert.strictEqual(daily.j.date, today);
    const allTime = await call("GET", "/api/leaderboard?ep=" + ep); assert.ok(allTime.j.rows.some((x) => x.name === "Daily A") && allTime.j.rows.some((x) => x.name === "Daily B"), "a daily score also counts all-time");
    assert.strictEqual((await call("POST", "/api/runs", good(other, { date: today }), c.tok)).s, 422, "a different set is not that day's puzzle");
    assert.strictEqual((await call("POST", "/api/runs", good(ep, { date: "2026-13-45" }), d.tok)).s, 422, "malformed date");
    assert.strictEqual((await call("POST", "/api/runs", good(ep, { date: day(5) }), e.tok)).s, 422, "a date far from today is refused");
    assert.strictEqual((await call("GET", "/api/leaderboard?ep=" + ep + "&date=nope")).s, 400);
    const empty = await call("GET", "/api/leaderboard?ep=" + ep + "&date=2020-01-01"); assert.strictEqual(empty.s, 200); assert.strictEqual(empty.j.rows.length, 0);
  });
  await t("a worse later run never lowers the best", async () => {
    const p = await reg("Lou"); const st = new FileStore(dir); await st.upsertScore("library", { playerId: p.id, name: "Lou", value: 900, at: 1 }); await st.upsertScore("library", { playerId: p.id, name: "Lou", value: 100, at: 2 });
    assert.strictEqual((await st.topScores("library", 5)).find((r) => r.playerId === p.id).value, 900);
  });
  await t("CORS only for listed origins", async () => {
    const ok = await call("GET", "/api/status", undefined, null, { Origin: "capacitor://localhost" }); assert.strictEqual(ok.h.get("access-control-allow-origin"), "capacitor://localhost");
    const no = await call("GET", "/api/status", undefined, null, { Origin: "https://evil.example" }); assert.strictEqual(no.h.get("access-control-allow-origin"), null);
  });
  await t("registration is rate limited per IP", async () => {
    const s2 = http.createServer(createApp({}, new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "db-test-"))))); await new Promise((r) => s2.listen(0, "127.0.0.1", r));
    let last; for (let i = 0; i < 12; i++) last = (await fetch("http://127.0.0.1:" + s2.address().port + "/api/register", { method: "POST", body: "{}" })).status; assert.strictEqual(last, 429); s2.close();
  });

  srv.close(); console.log("\n" + pass + " passed" + (process.exitCode ? ", with failures" : ""));
})();
