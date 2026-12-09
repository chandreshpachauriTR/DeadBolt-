/* Rule checks for the reward and risk systems (jam, Heat, Banker, Commercial Break, medals, sponsors,
 * daily streak, crates + pity, boosters, Golden Bolts, props).   node tests/rules.js */
const { chromium } = require("playwright");
const path = require("path");
const URL = "file://" + path.resolve(__dirname, "../www/index.html") + "?debug=1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let page, pass = 0, fail = [];
const ok = (cond, msg) => { if (cond) { pass++; } else { fail.push(msg); console.log("  ✗ " + msg); } };
const ev = (fn, arg) => page.evaluate(fn, arg);

async function fresh(opts = {}) {
  await ev(() => { localStorage.clear(); DBG.meta.reset(); });
  if (opts.setup) await ev(opts.setup);
}
async function start(id, contract = "standard", ticket = false) {
  await ev(([i, c, t]) => { DBG.ui.showLobby(); DBG.engine.start(i, c, t); }, [id, contract, ticket]);
  await sleep(100);
}
const S = (fn) => ev(fn);
const modalTitle = () => ev(() => (document.querySelector("#modal").hidden ? "" : document.querySelector("#mt").textContent));
const clickModal = (re) => ev((s) => { const b = [...document.querySelectorAll("#mbtn button")].find((x) => new RegExp(s, "i").test(x.textContent)); if (!b) throw new Error("no button " + s); b.click(); }, re);
const closeAny = async () => { for (let i = 0; i < 6; i++) { if (!(await modalTitle())) return; await ev(() => document.querySelector("#mbtn button").click()); await sleep(120); } };
const clearAll = () => ev(() => { const g = DBG.engine.api, S = DBG.engine.state(); S.sc.rounds.forEach((r) => { if (!r.final) { S.done[r.id] = 1; } }); g.clear(S.sc.rounds[S.sc.rounds.length - 1].id); });

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(URL); await sleep(200);

  console.log("jam lockout");
  await fresh(); await start("study");
  for (let i = 0; i < 3; i++) { await ev(() => document.querySelector('[data-hs="drawer"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(60); await ev(() => ["1", "1", "1"].forEach((k) => document.querySelector(`.pad button[data-k="${k}"]`).click())); await sleep(450); await closeAny(); }
  let s = await S(() => { const S = DBG.engine.state(); return { wrong: S.wrong, jam: DBG.engine.api.S.jam.drawer > Date.now() }; });
  ok(s.wrong === 3, "three wrong guesses counted (" + s.wrong + ")");
  ok(s.jam, "third miss jams the lock");
  await ev(() => document.querySelector('[data-hs="drawer"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(80);
  ok(/Desk drawer/.test(await modalTitle()) && await ev(() => /Jammed/.test(document.querySelector("#mb").textContent)), "jammed lock refuses input");
  await closeAny();

  console.log("heat");
  await fresh(); await start("study");
  let pots = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(), out = []; ["drawer", "cabinet", "books"].forEach((id) => { g.clear(id); out.push([S.heat, S.bonus]); }); return out; });
  ok(pots[0][0] === 1 && pots[1][0] === 2 && pots[2][0] === 3, "fast clears raise heat 1,2,3 (" + pots.map((x) => x[0]) + ")");
  ok(pots[2][1] === 750 + 1000 + 1500, "heat multiplies round bonus (" + pots[2][1] + ")");
  await closeAny();
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); g.wrong("x"); const afterWrong = S.heat; document.querySelector("#hintBtn").click(); return { afterWrong, afterHint: S.heat }; });
  ok(s.afterWrong === 2 && s.afterHint === 0, "wrong guess -1 heat, hint -2 (" + s.afterWrong + "," + s.afterHint + ")");
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); S.playMs += 99999999; const h0 = S.heat; S.heat = 2; g.clear("uv"); return { h0, h: S.heat }; });
  ok(s.h === 1, "very slow clear cools the crowd (" + s.h + ")");

  console.log("banker");
  await fresh(); await start("study");
  await ev(() => { const g = DBG.engine.api; ["drawer", "cabinet"].forEach((id) => g.clear(id)); });
  await sleep(300); ok(!(await modalTitle()).includes("Banker"), "no banker before halfway");
  await closeAny();
  await ev(() => DBG.engine.api.clear("books")); await sleep(300);
  ok(/Banker/.test(await modalTitle()), "banker calls at the halfway point");
  const before = await S(() => DBG.engine.state().msLeft); await sleep(700);
  const after = await S(() => DBG.engine.state().msLeft);
  ok(before === after, "clock freezes while the Banker waits");
  const offer = await ev(() => document.querySelector(".offer b").textContent);
  const potNow = await S(() => DBG.engine._pot());
  ok(parseInt(offer.replace(/\D/g, ""), 10) < potNow, "offer (" + offer + ") is below the pot (" + potNow + ")");
  const bolts0 = await S(() => DBG.meta.get().bolts);
  await clickModal(/^Take/); await sleep(1200);
  s = await S(() => ({ end: document.querySelector("#end h2").textContent, ep: DBG.meta.ep("study"), crates: DBG.meta.get().crates, st: DBG.meta.get().stats, bolts: DBG.meta.get().bolts }));
  ok(s.end === "You banked it.", "banking ends the run as banked (" + s.end + ")");
  ok(s.ep.escapes === 0 && s.crates === 1, "banked run earns no escape, no new crate");
  ok(s.st.banked === 1 && s.bolts > bolts0, "banked run still pays some Bolts");
  s = await S(() => DBG.meta.unlocked(DBG.sceneById("cafe")));
  ok(s === false, "banking does not unlock the next episode");

  console.log("commercial break");
  await fresh({ setup: () => { DBG.meta.get().bolts = 1000; } }); await start("study");
  await ev(() => { DBG.engine.state().msLeft = 300; }); await sleep(900);
  ok(/Commercial break/.test(await modalTitle()), "time-out offers a commercial break");
  await clickModal(/Bolts: 90 more/); await sleep(200);
  s = await S(() => { const S = DBG.engine.state(); return { ms: S.msLeft, ph: S.phase, a: S.assisted, b: DBG.meta.get().bolts }; });
  ok(s.ph === "play" && s.ms > 85000 && s.ms <= 90000, "break gives ~90s (" + s.ms + ")");
  ok(s.b === 600 && s.a, "break costs 400 Bolts and marks the run assisted (" + s.b + ")");
  await ev(() => { DBG.engine.state().msLeft = 200; }); await sleep(900);
  s = await S(() => ({ end: document.querySelector("#end h2")?.textContent, vis: !document.querySelector("#end").hidden }));
  ok(s.vis && s.end === "The room wins.", "second time-out ends the run (no second break)");
  await fresh({ setup: () => { DBG.meta.get().bolts = 10; } }); await start("study");
  await ev(() => { DBG.engine.state().msLeft = 300; }); await sleep(900);
  ok(await ev(() => [...document.querySelectorAll("#mbtn button")].some((b) => b.disabled)), "break button disabled when you cannot afford it");
  await closeAny(); await sleep(900);

  console.log("medals");
  const medalRun = async (setup) => {
    await fresh(); await start("study"); await ev(setup); await clearAll(); await sleep(1500);
    return S(() => DBG.meta.ep("study").medal);
  };
  ok((await medalRun(() => {})) === "platinum", "clean fast escape = platinum");
  ok((await medalRun(() => { DBG.engine.state().hints = 1; })) === "gold", "with a hint: gold at best");
  ok((await medalRun(() => { DBG.engine.state().assisted = true; })) === "silver", "assisted run caps at silver");
  ok((await medalRun(() => { DBG.engine.state().msLeft = DBG.engine.state().totalMs * 0.4; })) === "silver", "40% time left = silver");
  ok((await medalRun(() => { DBG.engine.state().msLeft = DBG.engine.state().totalMs * 0.1; })) === "bronze", "10% time left = bronze");

  console.log("sponsors");
  await fresh(); await start("study", "highroller");
  s = await S(() => { document.querySelector("#hintBtn").click(); const S = DBG.engine.state(); return { h: S.hints, mult: S.potMult }; });
  ok(s.h === 0 && s.mult === 1.5, "High Roller: hints disabled, payout x1.5");
  await fresh(); await start("study", "chronos");
  s = await S(() => { const S = DBG.engine.state(); return { t: S.totalMs, m: S.potMult }; });
  ok(s.t === 780000 && s.m === 0.8, "Chronos: +60s, payout x0.8 (" + s.t + ")");
  await fresh({ setup: () => { DBG.meta.get().bolts = 500; } }); await start("study", "double");
  ok((await S(() => DBG.meta.get().bolts)) === 200, "Double or Nothing takes the 300 stake");
  await clearAll(); await sleep(1500);
  ok((await S(() => DBG.meta.get().bolts)) > 200 + 900, "Double or Nothing pays 900 on a Silver+ escape");
  await fresh({ setup: () => { DBG.meta.get().bolts = 500; } }); await start("study", "double");
  await ev(() => { DBG.engine.state().msLeft = DBG.engine.state().totalMs * 0.1; }); await clearAll(); await sleep(1500);
  const lowBolts = await S(() => DBG.meta.get().bolts);
  ok(lowBolts < 500, "Double or Nothing: bronze escape forfeits the stake (" + lowBolts + ")");
  await fresh({ setup: () => { DBG.meta.get().bolts = 100; } });
  ok((await S(() => DBG.engine.start("study", "double", false))) === false, "cannot stake Bolts you do not have");
  await fresh({ setup: () => { DBG.meta.get().boosters.ticket = 1; } }); await start("study", "standard", true);
  s = await S(() => ({ m: DBG.engine.state().potMult, t: DBG.meta.get().boosters.ticket }));
  ok(s.m === 1.5 && s.t === 0, "Golden Ticket: x1.5 and consumed");

  console.log("boosters");
  await fresh({ setup: () => { Object.assign(DBG.meta.get().boosters, { eagle: 1, net: 1, minute: 1, whisper: 1 }); } }); await start("study");
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); const w0 = S.wrong, p0 = S.msLeft; return { w0, p0 }; });
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="net"]').click()); await sleep(100);
  await ev(() => DBG.engine.api.wrong("t"));
  ok((await S(() => DBG.engine.state().wrong)) === 0 && (await S(() => DBG.engine.state().assisted)), "Safety Net absorbs one miss and marks the run assisted");
  await ev(() => DBG.engine.api.wrong("t"));
  ok((await S(() => DBG.engine.state().wrong)) === 1, "only one miss is absorbed");
  const t0 = await S(() => DBG.engine.state().msLeft);
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="minute"]').click()); await sleep(100);
  ok((await S(() => DBG.engine.state().msLeft)) - t0 > 59000, "Spare Minute adds 60s");
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="whisper"]').click()); await sleep(100);
  s = await S(() => { const S = DBG.engine.state(); return { h: S.hints, f: S.free }; });
  ok(s.h === 0 && s.f === 1, "Host's Whisper is a free hint");
  s = await S(() => { DBG.meta.get().boosters.eagle = 3; const r = DBG.meta.addBooster("eagle", 2); return { r, b: DBG.meta.get().boosters.eagle }; });
  ok(s.b === 3 && s.r.converted === 80, "booster cap 3: overflow pays 40 Bolts each (" + s.r.converted + ")");

  console.log("daily streak");
  const day = (n) => ev((k) => DBG.meta.today(k), n);
  await fresh();
  ok((await S(() => DBG.meta.dailyStatus().state)) === "ready", "new player can claim");
  let c = await S(() => DBG.meta.claimDaily());
  ok(c.streak === 1 && (await S(() => DBG.meta.dailyStatus().state)) === "claimed", "claim sets streak 1 and locks until tomorrow");
  ok((await S(() => DBG.meta.claimDaily())) === null, "cannot double-claim");
  await ev((d) => { DBG.meta.get().daily = { last: d, streak: 3 }; }, await day(-1));
  ok((await S(() => DBG.meta.dailyStatus().next)) === 4, "yesterday + streak 3 -> day 4 next");
  await ev((d) => { DBG.meta.get().daily = { last: d, streak: 3 }; DBG.meta.get().bolts = 1000; }, await day(-2));
  ok((await S(() => DBG.meta.dailyStatus().state)) === "broken1", "missed exactly one day -> offer to save");
  c = await S(() => DBG.meta.claimDaily(true));
  ok(c.streak === 4 && (await S(() => DBG.meta.get().bolts)) <= 1000 - 250 + 300, "saving costs 250 Bolts and keeps the streak (" + c.streak + ")");
  await ev((d) => { DBG.meta.get().daily = { last: d, streak: 3 }; }, await day(-2));
  c = await S(() => DBG.meta.claimDaily(false));
  ok(c.streak === 1, "declining the save restarts at day 1");
  await ev((d) => { DBG.meta.get().daily = { last: d, streak: 5 }; }, await day(-4));
  ok((await S(() => DBG.meta.dailyStatus().state)) === "ready" && (await S(() => DBG.meta.dailyStatus().lost)), "missing 2+ days resets the streak");
  await ev((d) => { DBG.meta.get().daily = { last: d, streak: 6 }; }, await day(-1));
  c = await S(() => DBG.meta.claimDaily());
  ok(c.day === 6 && c.crate && ["epic", "legendary"].includes(c.crate.rarity), "day 7 pays a Golden Crate, Epic or better (" + (c.crate && c.crate.rarity) + ")");

  console.log("crates");
  await fresh();
  const dist = await S(() => { const n = 30000, cnt = {}; for (let i = 0; i < n; i++) { const r = DBG.meta.rollCrate(); cnt[r.rarity] = (cnt[r.rarity] || 0) + 1; } Object.keys(cnt).forEach((k) => cnt[k] = +(cnt[k] / n * 100).toFixed(1)); return cnt; });
  ok(Math.abs(dist.common - 60) < 2 && Math.abs(dist.uncommon - 24) < 2 && Math.abs(dist.rare - 11) < 1.5 && Math.abs(dist.epic - 4) < 1 && Math.abs(dist.legendary - 1) < .6, "drop rates match the printed odds " + JSON.stringify(dist));
  s = await S(() => { const m = DBG.meta.get(); m.crates = 20; m.pity = 0; const seq = []; for (let i = 0; i < 20; i++) { const r = DBG.meta.openCrate(); seq.push(r.rarity); } return seq; });
  let gap = 0, maxGap = 0; s.forEach((r) => { if (r === "epic" || r === "legendary") gap = 0; else { gap++; maxGap = Math.max(maxGap, gap); } });
  ok(maxGap <= 5, "pity: never more than 5 crates without Epic+ (max gap " + maxGap + ")");
  s = await S(() => { const m = DBG.meta.get(); m.props = {}; m.crates = 0; for (let i = 0; i < 200; i++) { const r = DBG.meta.rollCrate(true); if (r.kind === "prop" && !r.dup) m.props[r.id] = 1; } return DBG.meta.propCount(); });
  ok(s >= 1, "props can be won");
  s = await S(() => { const m = DBG.meta.get(); m.props = {}; DBG.PROPS.slice(0, 4).forEach((p) => m.props[p.id] = 1); return DBG.meta.propTime(); });
  ok(s === 10, "4 props = +10s");
  await start("study"); ok((await S(() => DBG.engine.state().totalMs)) === 730000, "props bonus is applied to the clock");

  console.log("golden bolts + spotlight + fame");
  await fresh(); await start("study");
  await ev(() => document.querySelector('[data-hs="secret:rug"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(100);
  s = await S(() => ({ g: DBG.meta.goldenCount("study"), b: DBG.meta.get().bolts, gone: !document.querySelector('[data-hs="secret:rug"]') || document.querySelector('[data-hs="secret:rug"]').getAttribute("display") === "none" }));
  ok(s.g === 1 && s.b === 175 && s.gone, "golden bolt: counted, +25 Bolts, glint hidden");
  await closeAny();
  await ev(() => ["cabtop", "shelf"].forEach((i) => document.querySelector(`[data-hs="secret:${i}"]`).dispatchEvent(new MouseEvent("click", { bubbles: true }))));
  await closeAny(); await clearAll(); await sleep(1500);
  s = await S(() => ({ d: DBG.meta.ep("study").directors, c: DBG.meta.get().crates }));
  ok(s.d === true, "Director's Cut earned for all 3 Golden Bolts + Gold or better");
  await start("study"); ok((await S(() => !document.querySelector('[data-hs="secret:rug"]'))), "found Golden Bolts do not glint on replay");
  await fresh();
  const sp = await S(() => DBG.meta.spotlightId()); ok(sp === "study", "only the first episode can be the spotlight on day one");
  await start("study"); await clearAll(); await sleep(1500);
  s = await S(() => ({ done: DBG.meta.get().spotlightDone, today: DBG.meta.today() }));
  ok(s.done === s.today, "spotlight is consumed after the first escape of the day");
  s = await S(() => { DBG.meta.reset(); const ups = DBG.meta.addFame(350); return { ups, b: DBG.meta.get().bolts, c: DBG.meta.get().crates }; });
  ok(s.ups.length === 2 && s.b === 150 + 200 && s.c === 3, "fame level-ups pay 100 Bolts + a crate each (" + JSON.stringify(s) + ")");

  console.log("persistence + locks");
  await fresh(); await ev(() => { DBG.meta.get().bolts = 777; DBG.meta.commit(); DBG.meta.load(); });
  ok((await S(() => DBG.meta.get().bolts)) === 777, "save round-trips through storage");
  ok((await S(() => [1, 2, 3, 4].map((n) => DBG.meta.unlocked(DBG.scenes[n - 1])))).join() === "true,false,false,false", "only episode 1 is open at the start");

  await browser.close();
  if (errs.length) fail.push("page errors: " + errs.join(" | "));
  console.log(`\n${pass} checks passed, ${fail.length} failed`);
  if (fail.length) { console.log(fail.map((f) => " - " + f).join("\n")); process.exit(1); }
})();
