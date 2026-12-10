/* Browser + server end to end: node tests/online.js
 * Starts the real server on a temp store, then checks signup, cloud save, a real escape reaching the leaderboard,
 * moving to a second device with a player code, and that the game still plays when the server is unreachable. */
"use strict";
const http = require("http"), os = require("os"), fs = require("fs"), path = require("path"), assert = require("assert"), { spawn } = require("child_process");
const { chromium } = require("playwright");
const { createApp } = require("../server/index"), { FileStore } = require("../server/store"), { createSchedule } = require("../server/schedule"), { loadScenes } = require("../server/scenes");
/* whichever set the schedule puts on today's date, so this test does not depend on the day it runs */
const WWW = path.resolve(__dirname, "../www"), SCENES = loadScenes(WWW);
const TODAY_EP = createSchedule(WWW, Object.keys(SCENES)).pick(new Date().toLocaleDateString("sv")).ep, TODAY_TITLE = SCENES[TODAY_EP].title;

let pass = 0, failed = false;
const t = async (n, f) => { try { await f(); pass++; console.log("  ok  " + n); } catch (e) { failed = true; console.error("FAIL  " + n + "\n      " + String(e.stack || e).split("\n").slice(0, 4).join("\n      ")); } };
const until = async (page, fn, arg, ms = 8000) => { await page.waitForFunction(fn, arg, { timeout: ms }); };

(async () => {
  const srv = http.createServer(createApp({ REG_LIMIT: "1000" }, new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "db-e2e-")))));
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + srv.address().port;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const mk = async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); return { ctx, page, errs }; };
  console.log("online end-to-end");

  const A = await mk();
  await A.page.goto(base + "/?debug=1&puzzle=" + TODAY_EP + "");
  await t("signs up and syncs on first load (CSP and service worker clean)", async () => {
    await until(A.page, () => window.DBG && DBG.online.status() === "synced");
    assert.ok(await A.page.evaluate(() => DBG.online.hasAccount()));
    assert.deepStrictEqual(A.errs, []);
    assert.match(await A.page.textContent("#lobby"), /saved to your player account/);
  });
  await t("progress is pushed to the server after a change", async () => {
    await A.page.evaluate(() => { DBG.meta.get().bolts = 777; DBG.meta.get().name = "Tester One"; DBG.meta.commit(); return DBG.online.flush(); });
    const j = await A.page.evaluate(async () => { const r = await fetch("/api/save", { headers: { Authorization: "Bearer " + DBG.online.code() } }); return r.json(); });
    assert.strictEqual(j.save.bolts, 777); assert.strictEqual(j.name, "Tester One");
  });
  await t("a real escape lands on the leaderboard with a rank", async () => {
    const code = await new Promise((resolve, reject) => {
      const p = spawn("node", [path.join(__dirname, "playthrough.js")], { env: Object.assign({}, process.env, { GAME_URL: base + "/?debug=1&puzzle=" + TODAY_EP + "", ONLY: TODAY_EP, SLOW: "200" }) });
      let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d)); p.on("close", (c) => (c === 0 ? resolve(out) : reject(new Error(out))));
    });
    assert.match(code, new RegExp(TODAY_EP + " ok"));
    const lb = await (await fetch(base + "/api/leaderboard?ep=" + TODAY_EP)).json();
    assert.strictEqual(lb.rows.length, 1); assert.ok(lb.rows[0].value > 1000); assert.strictEqual(lb.rows[0].rank, 1);
  });
  await t("the Today tab shows the daily board and the all-time tab shows the same escape", async () => {
    const d = new Date().toLocaleDateString("sv");
    const daily = await (await fetch(base + "/api/leaderboard?ep=" + TODAY_EP + "&date=" + d)).json();
    assert.strictEqual(daily.rows.length, 1, "the real escape reached today's board");
    await A.page.evaluate(() => DBG.ui.showBoard("today", false));
    await until(A.page, () => document.querySelector("#bdList .lb li"));
    assert.match(await A.page.textContent("#board"), new RegExp("Puzzle #\\d+ · " + TODAY_TITLE));
  });
  await t("leaderboard screen shows the entry and hides the player code until asked", async () => {
    await A.page.evaluate((ep) => DBG.ui.showBoard(ep, false), TODAY_EP);
    await until(A.page, () => document.querySelector("#bdList .lb li"));
    assert.match(await A.page.textContent("#bdList"), /Tester One|Contestant/);
    assert.ok(!(await A.page.textContent("#bdAcct")).includes(await A.page.evaluate(() => DBG.online.code())));
    await A.page.click("#pcodeShow");
    assert.ok((await A.page.textContent("#bdAcct")).includes(await A.page.evaluate(() => DBG.online.code())));
  });
  await t("a second device loads the same progress from the player code", async () => {
    const code = await A.page.evaluate(() => DBG.online.code());
    const B = await mk(); await B.page.goto(base + "/?debug=1");
    await until(B.page, () => window.DBG && DBG.online.status() === "synced");
    assert.notStrictEqual(await B.page.evaluate(() => DBG.meta.get().bolts), 777 + 0 * 1, "a fresh device starts with its own save");
    await B.page.evaluate(() => DBG.ui.showBoard(null, true));
    await B.page.fill("#rcode", code); await B.page.click("#rgo");
    await until(B.page, () => document.querySelector("#lobby") && !document.querySelector("#lobby").hidden && DBG.meta.get().name === "Tester One");
    assert.ok((await B.page.evaluate(() => DBG.meta.get().bolts)) >= 777);
    await B.page.evaluate(() => DBG.meta.get().bolts += 1); await B.page.evaluate(() => { DBG.meta.commit(); return DBG.online.flush(); });
    const j = await A.page.evaluate(async () => (await (await fetch("/api/save", { headers: { Authorization: "Bearer " + DBG.online.code() } })).json()));
    assert.ok(j.save.bolts >= 778, "device B's change reached the shared account");
    assert.deepStrictEqual(B.errs, []); await B.ctx.close();
  });
  await t("a wrong player code is refused and changes nothing", async () => {
    await A.page.evaluate(() => DBG.ui.showBoard(null, true));
    const before = await A.page.evaluate(() => DBG.online.code());
    await A.page.fill("#rcode", "pNotARealPlayer.abcdefghijklmnopqrstuv"); await A.page.click("#rgo");
    await until(A.page, () => /No player matches/.test(document.querySelector("#rmsg").textContent));
    assert.strictEqual(await A.page.evaluate(() => DBG.online.code()), before);
  });
  await t("the game still plays when the server is unreachable", async () => {
    const C = await mk(); await C.page.route("**/api/**", (r) => r.abort());
    await C.page.goto(base + "/?debug=1");
    await until(C.page, () => window.DBG && DBG.online.status() === "error");
    assert.match(await C.page.textContent("#lobby"), /saved on this device/);
    await C.page.click('[data-play="' + TODAY_EP + '"]'); await C.page.click("#goBtn"); await C.page.waitForTimeout(200); await C.page.click("#cine"); await C.page.click("#cineBtn"); await C.page.waitForTimeout(500);
    assert.ok(await C.page.evaluate(() => !document.querySelector("#game").hidden), "game screen opens offline");
    await C.ctx.close();
  });
  await t("file:// (no server) is plain offline mode", async () => {
    const D = await mk(); await D.page.goto("file://" + path.resolve(__dirname, "../www/index.html") + "?debug=1");
    assert.strictEqual(await D.page.evaluate(() => DBG.online.status()), "offline");
    assert.match(await D.page.textContent("#lobby"), /saved on this device/); assert.deepStrictEqual(D.errs, []); await D.ctx.close();
  });

  await browser.close(); srv.close();
  console.log("\n" + pass + " passed" + (failed ? ", with failures" : "")); process.exit(failed ? 1 : 0);
})();
