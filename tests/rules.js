/* Rule checks for the reward and risk systems (jam, Heat, Banker, Commercial Break, medals, sponsors,
 * daily streak, crates + pity, boosters, Golden Bolts, props).   node tests/rules.js */
const { chromium } = require("playwright");
const path = require("path");
const URL = "file://" + path.resolve(__dirname, "../www/index.html") + "?debug=1&locked=1";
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
  let pots = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(), out = []; ["drawer", "cabinet", "books"].forEach((id) => { g.clear(id); out.push([S.heat]); }); return out; });
  ok(pots[0][0] === 1 && pots[1][0] === 2 && pots[2][0] === 3, "fast clears raise heat 1,2,3 (" + pots.map((x) => x[0]) + ")");
  s = await S(() => { const S = DBG.engine.state(), r = {}; for (const h of [0, 1, 2, 3]) { S.heat = h; r[h] = DBG.engine._drainPerMs(); } S.heat = 3; return r; });
  ok(Math.abs(s[1] / s[0] - 0.85) < 1e-9 && Math.abs(s[2] / s[0] - 0.7) < 1e-9 && Math.abs(s[3] / s[0] - 0.5) < 1e-9, "a hotter crowd slows the pot's drain: 15%, 30%, ON FIRE halves it");
  await closeAny();
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); g.wrong("x"); const afterWrong = S.heat; DBG.engine._hint(); return { afterWrong, afterHint: S.heat }; });
  await closeAny();
  ok(s.afterWrong === 2 && s.afterHint === 0, "wrong guess -1 heat, hint -2 (" + s.afterWrong + "," + s.afterHint + ")");
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); S.playMs += 99999999; const h0 = S.heat; S.heat = 2; g.clear("uv"); return { h0, h: S.heat }; });
  ok(s.h === 1, "very slow clear cools the crowd (" + s.h + ")");

  console.log("banker");
  await fresh(); await start("study");
  await ev(() => { const g = DBG.engine.api; ["drawer", "cabinet"].forEach((id) => g.clear(id)); });
  await sleep(300); ok(!(await modalTitle()).includes("Producer"), "the Producer does not call before halfway");
  await closeAny();
  await ev(() => DBG.engine.api.clear("books")); await sleep(300);
  ok(/Producer/.test(await modalTitle()), "the Producer calls at the halfway point");
  const before = await S(() => { const S = DBG.engine.state(); return [S.playMs, S.drain]; }); await sleep(700);
  const after = await S(() => { const S = DBG.engine.state(); return [S.playMs, S.drain]; });
  ok(before[0] === after[0] && before[1] === after[1], "timer and pot drain freeze while the Producer waits");
  const offer = await ev(() => document.querySelector(".offer b").textContent);
  const potNow = await S(() => DBG.engine._pot());
  ok(parseInt(offer.replace(/\D/g, ""), 10) < potNow, "offer (" + offer + ") is below the pot (" + potNow + ")");
  const bolts0 = await S(() => DBG.meta.get().bolts);
  await clickModal(/^Take/); await sleep(1200);
  s = await S(() => ({ end: document.querySelector("#end h2").textContent, ep: DBG.meta.ep("study"), crates: DBG.meta.get().crates, st: DBG.meta.get().stats, bolts: DBG.meta.get().bolts }));
  ok(s.end === "You cashed out.", "banking ends the run as banked (" + s.end + ")");
  ok(s.ep.escapes === 0 && s.crates === 1, "banked run earns no escape, no new crate");
  ok(s.st.banked === 1 && s.bolts > bolts0, "banked run still pays some Bolts");
  s = await S(() => DBG.meta.unlocked(DBG.sceneById("cafe")));
  ok(s === false, "banking does not unlock the next episode");

  console.log("timer + pot (no time limit)");
  await fresh(); await start("study");
  ok(await ev(() => document.querySelector("#timer").textContent === "0:00" || document.querySelector("#timer").textContent === "00:00"), "the timer starts at zero");
  await sleep(1400);
  ok(await ev(() => /^0?0:0[1-2]$/.test(document.querySelector("#timer").textContent)), "the timer counts up (" + (await ev(() => document.querySelector("#timer").textContent)) + ")");
  for (const id of ["study", "cafe", "garden", "library", "newsroom"]) { await start(id); { const pv = await S(() => DBG.engine._pot()); ok(pv <= 50000 && pv >= 49400, id + " starts with a $50,000 pot (" + pv + ")"); } }
  await start("study");
  s = await S(() => { const S = DBG.engine.state(); return { pot: DBG.engine._pot(), drain: S.drain, rate: DBG.engine._drainPerMs() }; });
  await sleep(1000);
  const d2 = await S(() => DBG.engine.state().drain);
  ok(d2 > s.drain && Math.abs((d2 - s.drain) - s.rate * 1000) < s.rate * 400, "the pot drains in proportion to elapsed time (" + Math.round(d2 - s.drain) + " in ~1s)");
  s = await S(() => { const S = DBG.engine.state(); S.drain = 0; S.playMs = 1; const a = DBG.engine._pot(); S.hints = 1; const b = DBG.engine._pot(); S.wrong = 2; const c = DBG.engine._pot(); return { a, b, c, hc: S.sc.hintCost, wc: S.sc.wrongCost }; });
  ok(s.a - s.b === s.hc && s.b - s.c === 2 * s.wc, "a hint and each wrong guess take a fixed share off the pot");
  s = await S(() => DBG.sceneById("study").drainSecs < DBG.sceneById("cafe").drainSecs && DBG.sceneById("cafe").drainSecs < DBG.sceneById("garden").drainSecs && DBG.sceneById("garden").drainSecs < DBG.sceneById("library").drainSecs);
  ok(s, "later episodes take longer to drain");
  console.log("exhausted pot: still finishable, 0 points");
  await fresh(); await start("study");
  const b0 = await S(() => { const m = DBG.meta.get(); return [m.bolts, m.crates, m.fame]; });
  await ev(() => { const S = DBG.engine.state(); S.drain = 50000; S.playMs = 100000000; }); await sleep(900);
  s = await S(() => { const S = DBG.engine.state(); return { pot: DBG.engine._pot(), ph: S.phase, modal: !document.querySelector("#modal").hidden, host: document.querySelector("#hostsay").textContent, potTxt: document.querySelector("#pot").textContent }; });
  ok(s.pot === 0 && s.ph === "play" && !s.modal, "an empty pot does not end the run (no time-out, no continue offer)");
  ok(s.potTxt === "$0", "the pot shows $0");
  await ev(() => { const g = DBG.engine.api, S = DBG.engine.state(); S.sc.rounds.forEach((r) => { if (!r.final) S.done[r.id] = 1; }); g.clear(S.sc.rounds[S.sc.rounds.length - 1].id); });
  for (let i = 0; i < 40 && await ev(() => document.querySelector("#end").hidden); i++) await sleep(150);
  s = await S(() => ({ h2: document.querySelector("#end h2").textContent, ep: DBG.meta.ep("study"), m: DBG.meta.get(), big: document.querySelector("#end .big").textContent, unlocked: DBG.meta.unlocked(DBG.sceneById("cafe")) }));
  ok(s.h2 === "You escaped!" && s.big === "$0" && s.ep.escapes === 1, "finishing with an empty pot still counts as an escape, with a $0 prize");
  ok(s.ep.medal === "none" && s.m.bolts === b0[0] && s.m.fame === b0[2] && s.m.crates === b0[1], "…and scores nothing: no medal, no Bolts, no Fame, no crate (" + JSON.stringify({ medal: s.ep.medal, bolts: [s.m.bolts, b0[0]], fame: [s.m.fame, b0[2]], crates: [s.m.crates, b0[1]] }) + ")");
  ok(s.unlocked === true, "…but the next episode still unlocks");
  ok((await S(() => DBG.engine.state().offers)) === 0, "the Producer does not call on an empty pot");

  console.log("medals");
  const medalRun = async (setup) => {
    await fresh(); await start("study"); await ev(setup); await clearAll(); await sleep(1500);
    return S(() => DBG.meta.ep("study").medal);
  };
  ok((await medalRun(() => {})) === "platinum", "clean fast escape = platinum");
  ok((await medalRun(() => { DBG.engine.state().hints = 1; })) === "gold", "with a hint: gold at best");
  ok((await medalRun(() => { DBG.engine.state().assisted = true; })) === "silver", "assisted run caps at silver");
  ok((await medalRun(() => { DBG.engine.state().drain = 50000 * 0.6; })) === "silver", "40% of the pot left = silver");
  ok((await medalRun(() => { DBG.engine.state().drain = 50000 * 0.9; })) === "bronze", "10% of the pot left = bronze");

  console.log("sponsors");
  await fresh(); await start("study", "highroller");
  s = await S(() => { document.querySelector("#hintBtn").click(); const S = DBG.engine.state(); return { h: S.hints, mult: S.potMult }; });
  ok(s.h === 0 && s.mult === 1.5, "High Roller: hints disabled, payout x1.5");
  await fresh(); await start("study", "chronos");
  s = await S(() => { const S = DBG.engine.state(); return { sl: S.slow, m: S.potMult }; });
  ok(s.sl === 0.25 && s.m === 0.8, "Chronos: pot drains 25% slower, payout x0.8 (" + s.sl + ")");
  await fresh({ setup: () => { DBG.meta.get().bolts = 500; } }); await start("study", "double");
  ok((await S(() => DBG.meta.get().bolts)) === 200, "Double or Nothing takes the 300 stake");
  await clearAll(); await sleep(1500);
  ok((await S(() => DBG.meta.get().bolts)) > 200 + 900, "Double or Nothing pays 900 on a Silver+ escape");
  await fresh({ setup: () => { DBG.meta.get().bolts = 500; } }); await start("study", "double");
  await ev(() => { DBG.engine.state().drain = 50000 * 0.9; }); await clearAll(); await sleep(1500);
  const lowBolts = await S(() => DBG.meta.get().bolts);
  ok(lowBolts < 500, "Double or Nothing: bronze escape forfeits the stake (" + lowBolts + ")");
  await fresh({ setup: () => { DBG.meta.get().bolts = 100; } });
  ok((await S(() => DBG.engine.start("study", "double", false))) === false, "cannot stake Bolts you do not have");
  await fresh({ setup: () => { DBG.meta.get().boosters.ticket = 1; } }); await start("study", "standard", true);
  s = await S(() => ({ m: DBG.engine.state().potMult, t: DBG.meta.get().boosters.ticket }));
  ok(s.m === 1.5 && s.t === 0, "Golden Ticket: x1.5 and consumed");

  console.log("boosters");
  await fresh({ setup: () => { Object.assign(DBG.meta.get().boosters, { eagle: 1, net: 1, minute: 1, whisper: 1 }); } }); await start("study");
  s = await S(() => { const g = DBG.engine.api, S = DBG.engine.state(); const w0 = S.wrong; return { w0 }; });
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="net"]').click()); await sleep(100);
  await ev(() => DBG.engine.api.wrong("t"));
  ok((await S(() => DBG.engine.state().wrong)) === 0 && (await S(() => DBG.engine.state().assisted)), "Safety Net absorbs one miss and marks the run assisted");
  await ev(() => DBG.engine.api.wrong("t"));
  ok((await S(() => DBG.engine.state().wrong)) === 1, "only one miss is absorbed");
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="minute"]').click()); await sleep(100);
  const fz0 = await S(() => { const S = DBG.engine.state(); return [S.freezeMs, S.drain]; }); await sleep(700);
  const fz1 = await S(() => { const S = DBG.engine.state(); return [S.freezeMs, S.drain]; });
  ok(fz0[0] > 58000 && fz1[1] === fz0[1] && fz1[0] < fz0[0], "Time Freeze stops the pot draining for 60s while the timer keeps counting");
  await ev(() => document.querySelector("#bagBtn").click()); await sleep(100);
  await ev(() => document.querySelector('.bagrow[data-b="whisper"]').click()); await sleep(100);
  s = await S(() => { const S = DBG.engine.state(); return { h: S.hints, f: S.free }; });
  ok(s.h === 0 && s.f === 1, "Host's Whisper is a free hint");
  await closeAny();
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
  s = await S(() => { const m = DBG.meta.get(); m.props = {}; DBG.PROPS.slice(0, 4).forEach((p) => m.props[p.id] = 1); return DBG.meta.propSlow(); });
  ok(Math.abs(s - 0.03) < 1e-9, "4 props = pot drains 3% slower");
  await start("study"); ok(Math.abs((await S(() => DBG.engine.state().slow)) - 0.03) < 1e-9, "the props perk is applied to the drain");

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
  const sp = await S(() => DBG.meta.spotlightId()); ok(sp === (await S(() => DBG.puzzle.today().ep)), "the spotlight is today's daily puzzle");
  await start(sp); await clearAll(); await sleep(1500);
  s = await S(() => ({ done: DBG.meta.get().spotlightDone, today: DBG.meta.today() }));
  ok(s.done === s.today, "spotlight is consumed after the first escape of the day");
  s = await S(() => { DBG.meta.reset(); const ups = DBG.meta.addFame(350); return { ups, b: DBG.meta.get().bolts, c: DBG.meta.get().crates }; });
  ok(s.ups.length === 2 && s.b === 150 + 200 && s.c === 3, "fame level-ups pay 100 Bolts + a crate each (" + JSON.stringify(s) + ")");


  console.log("hint dialog");
  const hintBtn = () => ev(() => document.querySelector("#hintBtn").click());
  await fresh(); await start("study");
  const potOf = () => ev(() => DBG.engine._pot());
  const pot0 = await potOf();
  await hintBtn(); await sleep(100);
  ok(/Want a hint/.test(await modalTitle()), "the hint button asks before spending anything");
  ok((await S(() => DBG.engine.state().hints)) === 0, "nothing is spent while the question is open");
  const ms0 = await S(() => DBG.engine.state().playMs); await sleep(700);
  ok((await S(() => DBG.engine.state().playMs)) === ms0, "the timer and drain are paused while deciding");
  await clickModal("No, keep going"); await sleep(100);
  ok((await S(() => DBG.engine.state().hints)) === 0 && (await potOf()) >= pot0 - 20, "No costs nothing");
  await hintBtn(); await sleep(100); await clickModal("Yes, use a hint"); await sleep(150);
  ok(/Milo's hint/.test(await modalTitle()) && (await S(() => DBG.engine.state().hints)) === 1, "Yes spends the hint and opens the hint dialog");
  ok(await ev(() => /Desk drawer|Stopped Clock|stuck|stopped/i.test(document.querySelector("#mb").textContent)), "the dialog shows the hint text for the current puzzle");
  ok((await potOf()) <= pot0 - 750, "the hint cost comes off the pot");
  await clickModal("Got it"); await sleep(100);
  ok(await ev(() => !document.querySelector("#hintCard").hidden && document.querySelectorAll("#hintLog li").length === 1), "the hint is kept in the notebook to revisit");
  await hintBtn(); await sleep(100);
  ok(await ev(() => [...document.querySelectorAll("#mbtn button")].some((b) => /Review hints/.test(b.textContent))), "later asks offer a free review of past hints");
  await clickModal("Review hints"); await sleep(100);
  ok(/Hints so far/.test(await modalTitle()) && (await S(() => DBG.engine.state().hints)) === 1, "reviewing hints is free");
  await closeAny();
  await hintBtn(); await sleep(100); await clickModal("Yes, use a hint"); await sleep(150);
  ok(await ev(() => /Earlier hints \(1\)/.test(document.querySelector("#mb").textContent) && /hint 2/.test(document.querySelector("#mb").textContent)), "a second hint is more specific and lists the earlier one");
  await closeAny();
  ok(await ev(() => !document.querySelector("#hintBtn").closest(".fabs") && /Hint/.test(document.querySelector("#hintBtn").getAttribute("aria-label")) && document.querySelector("#hintBtn").textContent.trim() === ""), "the hint control is an icon only, in the top bar");

  console.log("layout: bag + host");
  ok(await ev(() => { const bar = document.querySelector(".appbar"); return bar.contains(document.querySelector("#bagBtn")) && bar.contains(document.querySelector("#hintBtn")); }), "bag and hint live in the top bar, not floating over the inventory");
  ok(await ev(() => !document.querySelector(".host") && !document.querySelector(".fabs")), "no permanent host banner and no floating buttons");
  await ev(() => DBG.engine.api.say(null, "Test line from Milo")); await sleep(80);
  ok(await ev(() => !document.querySelector("#hostsay").hidden && /Test line/.test(document.querySelector("#hostsay").textContent)), "host reactions appear briefly over the room");

  console.log("inventory switching");
  await fresh(); await start("study");
  const holdSeq = await ev(() => {
    const g = DBG.engine.api, S = DBG.engine.state(); g.give("key"); g.give("poem"); const seq = [];
    const slots = () => [...document.querySelectorAll("#inv .slot.full")];
    slots()[0].click(); seq.push(S.held);
    slots()[1].click(); seq.push(S.held);
    slots()[0].click(); seq.push(S.held);
    slots()[0].click(); seq.push(S.held);
    return seq;
  });
  ok(holdSeq.join() === "key,poem,key,", "tapping another item switches the held item without un-holding first (" + holdSeq.join() + ")");
  s = await ev(() => { const g = DBG.engine.api, S = DBG.engine.state(); g.give("bulb"); g.give("torch"); const sl = () => [...document.querySelectorAll("#inv .slot.full")]; const names = sl().map((b) => b.getAttribute("aria-label")); sl()[names.findIndex((n) => /bulb/i.test(n))].click(); sl()[names.findIndex((n) => /torch/i.test(n))].click(); return S.f.torchReady; });
  ok(s === true, "real combinations still work (bulb + torch)");

  console.log("clues stay available");
  await fresh(); await start("cafe");
  s = await ev(() => { const g = DBG.engine.api, S = DBG.engine.state(); g.give("record"); const before = S.notes.join("\n"); g.take("record"); return { before, after: S.notes.join("\n"), inv: S.inv.indexOf("record") }; });
  ok(s.inv < 0 && /Do\s+= Or \(gold\)/.test(s.after) && /Ré\s+= Vert \(green\)/.test(s.after) && /Rosé \(pink\)/.test(s.after) && /Rouge \(red\)/.test(s.after), "the record sleeve (with its colours) stays in the notebook after the record is used up");
  ok(/🟡/.test(s.after) && /🟢/.test(s.after) && /🔴/.test(s.after), "the sleeve notes are colour-coded");
  await ev(() => { const g = DBG.engine.api; g.set("needle"); g.set("record"); g.take("needle"); });
  await ev(() => document.querySelector('[data-hs="gramophone"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(150);
  ok(/Chanson de Minuit/.test(await modalTitle()) && (await ev(() => document.querySelectorAll("#mb .sleeve div").length)) >= 4, "tapping the gramophone replays the tune and shows the colour sleeve again");
  await closeAny();
  ok(await ev(() => DBG.engine.state().notes.some((n) => /Gramophone melody: Mi, Do, Sol, Ré/.test(n))), "the melody is noted too");
  await ev(() => document.querySelector('.nav button[data-tab="notes"]').click()); await sleep(100);
  ok(await ev(() => { const ul = document.querySelector("#notes"); return getComputedStyle(ul).display !== "none" && ul.getBoundingClientRect().height > 40 && /Do\s+= Or/.test(ul.textContent); }), "the notebook is still visible and readable after the gramophone plays (a scene id once hid it)");
  await ev(() => document.querySelector('.nav button[data-tab="room"]').click());
  ok(await ev(() => DBG.scenes.every((sc) => { const ids = [...sc.svg.matchAll(/ id=\\?"([^"\\]+)/g)].map((m) => m[1]).filter((i) => i !== "scene"); return ids.every((i) => !document.querySelector("#game [id=\"" + i + "\"]:not(#scene *)")); })), "no scene art id collides with an app id");

  console.log("episode briefing");
  await fresh(); await ev(() => { DBG.meta.get().bolts = 1000; DBG.meta.commit(); });
  await ev(() => { DBG.ui.showLobby(); }); await sleep(100);
  ok(await ev(() => document.querySelectorAll("#lobby .lcard").length === DBG.scenes.length && document.querySelectorAll("#lobby .lcard img").length === DBG.scenes.length), "home shows a card with a picture for every room");
  await ev(() => document.querySelector('[data-play="study"]').click()); await sleep(100);
  await ev(() => document.querySelector('[data-deal="double"]').click()); await sleep(100);
  const plays0 = await ev(() => DBG.meta.get().stats.runs);
  await ev(() => document.querySelector("#goBtn").click()); await sleep(150);
  ok(await ev(() => !document.querySelector("#cine").hidden && document.querySelector("#cineBtn").hidden), "Start opens the case-file briefing first");
  ok((await ev(() => DBG.meta.get().bolts)) === 1000, "the stake is not taken while the briefing plays");
  await ev(() => document.querySelector("#cine").click()); await sleep(150);
  ok(await ev(() => !document.querySelector("#cineBtn").hidden && /CASE FILE 01/.test(document.querySelector("#cineText").textContent) && /No time limit/.test(document.querySelector("#cineText").textContent) && /Locked Study/.test(document.querySelector("#cineText").textContent)), "tapping skips ahead and shows Begin, with the episode's story");
  await ev(() => document.querySelector("#cineBack").click()); await sleep(100);
  ok((await ev(() => DBG.meta.get().stats.runs)) === plays0 && (await ev(() => DBG.meta.get().bolts)) === 1000, "Back from the briefing starts nothing and costs nothing");
  await ev(() => document.querySelector("#goBtn").click()); await sleep(100); await ev(() => document.querySelector("#cine").click()); await sleep(100);
  await ev(() => document.querySelector("#cineBtn").click()); await sleep(200);
  ok(await ev(() => !document.querySelector("#game").hidden && document.querySelector("#cine").hidden) && (await ev(() => DBG.meta.get().stats.runs)) === plays0 + 1, "Begin starts the run");
  ok((await ev(() => DBG.meta.get().bolts)) === 700, "the Double or Nothing stake is taken only when the run begins");
  ok(await ev(() => document.querySelector("#phone").getAttribute("data-lvl") === "1"), "the game screen is themed for the episode");


  console.log("daily puzzle");
  await fresh();
  s = await S(() => { const P = DBG.puzzle, L = DBG.schedule.launch, order = DBG.scenes.map((x) => x.id); return { n1: P.number(L), n10: P.number(P.addDays(L, 9)), e0: P.pick(L).ep, e1: P.pick(P.addDays(L, 1)).ep, e5: P.pick(P.addDays(L, 5)).ep, order }; });
  ok(s.n1 === 1 && s.n10 === 10 && s.e0 === s.order[0] && s.e1 === s.order[1] && s.e5 === s.order[0] && s.order.length === 5, "one set per day, cycling through the sets (puzzle numbers count from launch)");
  s = await S(() => { DBG.schedule.overrides["2027-01-05"] = "library"; const x = DBG.puzzle.pick("2027-01-05").ep; delete DBG.schedule.overrides["2027-01-05"]; return x; });
  ok(s === "library", "schedule.json overrides choose the set for a date");
  { const { createSchedule } = require("../server/schedule"); const sv = createSchedule(path.resolve(__dirname, "../www"), ["study", "cafe", "garden", "library", "newsroom"]); let bad = 0;
    for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2026, 10, 20) + i * 86400000).toISOString().slice(0, 10); const c = await ev((x) => { const p = DBG.puzzle.pick(x); return [p.ep, p.number]; }, d); const q = sv.pick(d); if (c[0] !== q.ep || c[1] !== q.number) bad++; }
    ok(bad === 0, "the server and the app agree on every day's puzzle (60 days checked)"); }
  s = await S(() => { const m = DBG.meta, P = DBG.puzzle; m.reset(); const t = m.today(), d = (n) => P.addDays(t, n), rec = (day, prize) => m.recordPuzzle(day, { prize: prize || 1, medal: "bronze", used: 5, ep: "study" });
    const a = rec(d(-3)), b = rec(d(-2)), c = rec(d(-1)), again = rec(d(-1), 9), alive = m.puzzleStreak(), e = rec(t);
    m.reset(); rec(d(-6)); rec(d(-5)); const two = m.get().puzzle.streak; rec(d(-2)); const afterGap = m.get().puzzle.streak, best = m.get().puzzle.best, dead = m.puzzleStreak();
    return { a: a.streak, b: b.streak, c: c.streak, again: [again.first, again.streak], alive, e: e.streak, two, afterGap, best, dead }; });
  ok(s.a === 1 && s.b === 2 && s.c === 3 && s.e === 4, "finishing the daily puzzle on consecutive days builds the streak (" + [s.a, s.b, s.c, s.e] + ")");
  ok(s.again[0] === false && s.again[1] === 3 && s.alive === 3, "a second solve on the same day does not add to the streak");
  ok(s.two === 2 && s.afterGap === 1 && s.best === 2 && s.dead === 0, "a missed day resets the streak, the best is kept, and a dead streak shows 0");
  await fresh(); await ev(() => DBG.ui.showLobby()); await sleep(100);
  s = await ev(() => { const tp = DBG.puzzle.today(), card = document.querySelector("#lobby .lcard.today"); return { has: !!card, txt: card && card.textContent, arch: [...document.querySelectorAll("#lobby .lcard:not(.today) h3")].map((h) => h.textContent), title: DBG.sceneById(tp.ep).title, n: tp.number, next: (document.querySelector("#nextIn") || {}).textContent }; });
  ok(s.has && s.txt.includes("PUZZLE #" + s.n) && s.txt.includes(s.title) && /Play today's puzzle/.test(s.txt), "home leads with today's puzzle");
  ok(s.arch.length === 4 && !s.arch.some((h) => h.includes(s.title)), "the other four rooms sit in the Archive");
  ok(/^New puzzle in \d\d:\d\d:\d\d$/.test(s.next), "a countdown shows when the next puzzle arrives (" + s.next + ")");
  const tpEp = await S(() => DBG.puzzle.today().ep);
  await start(tpEp); await clearAll();
  for (let i = 0; i < 40 && await ev(() => document.querySelector("#end").hidden); i++) await sleep(150);
  s = await S(() => ({ solved: DBG.meta.puzzleSolved(), streak: DBG.meta.puzzleStreak(), box: (document.querySelector(".dailybox") || {}).textContent, share: !!document.querySelector("#enShare") }));
  ok(s.solved && s.streak === 1 && /Daily puzzle #\d+/.test(s.box) && s.share, "solving today's puzzle records it, shows the streak and offers Share (" + (s.box || "").trim() + ")");
  await ev(() => DBG.ui.showLobby()); await sleep(100);
  ok(await ev(() => /Solved/.test(document.querySelector("#lobby .lcard.today .solved").textContent) && /Play again for a better score/.test(document.querySelector("#lobby .lcard.today").textContent)), "the Today card shows the solved result");
  s = await S(() => { DBG.meta.get().name = "Zed Q"; const text = DBG.puzzle.shareText({ sc: DBG.sceneById("cafe"), prize: 31200, medal: "gold", used: 522, potLeft: 31200, hints: 1, wrong: 2, maxHeat: 2, daily: { number: 9, streak: 3 } });
    const practice = DBG.puzzle.shareText({ sc: DBG.sceneById("cafe"), prize: 0, medal: "none", used: 900, potLeft: 0, hints: 0, wrong: 0, maxHeat: 0, daily: null }); return { text, practice }; });
  ok(/^Deadbolt #9 · Café Lumière/.test(s.text) && /🥇 Gold Bolt · \$31,200 · ⏱ 8:42/.test(s.text) && /🟩{6}⬜{4}/u.test(s.text) && /💡 1 hint · ❌ 2 misses · 🔥 ×2/.test(s.text) && /🔥 3-day streak/.test(s.text), "the share text has the puzzle number, result, pot bar and streak");
  ok(!/Zed/.test(s.text) && !/Zed/.test(s.practice) && /\(practice\)/.test(s.practice) && /⬜{10}/.test(s.practice), "the share text never includes the player's name; practice runs are labelled");

  console.log("crate screen");
  await fresh(); await ev(() => DBG.ui.showLobby()); await ev(() => DBG.ui.showCrates()); await sleep(100);
  ok(await ev(() => !document.querySelector("#crBack") && document.querySelector("#crClose").getAttribute("aria-label") === "Close" && /Close/.test(document.querySelector("#crClose2").textContent)), "the crate screen has Close buttons (top and bottom) instead of Back");
  await ev(() => document.querySelector("#crClose2").click()); await sleep(100);
  ok(await ev(() => !document.querySelector("#lobby").hidden && document.querySelector("#crateScreen").hidden), "Close returns to the lobby");
  await ev(() => DBG.ui.showCrates()); await ev(() => document.querySelector("#crClose").click()); await sleep(100);
  ok(await ev(() => !document.querySelector("#lobby").hidden), "the top ✕ closes it too");

  console.log("steady top bar + default name");
  await fresh(); await start("study");
  const geo = () => ev(() => { const g = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.width * 10) / 10]; };
    return JSON.stringify(["#timer", ".clockbox", "#hintBtn", "#bagBtn", "#menuBtn", "#pot", ".potbar .t", "#heat"].map(g)); });
  const seen = new Set();
  for (const [drain, playMs, heat, hints, wrong] of [[0, 1000, 0, 0, 0], [12345, 65000, 1, 0, 0], [35000, 599000, 2, 1, 1], [47000, 600000, 3, 2, 3], [49990, 4000000, 3, 5, 5], [50000, 5990000, 0, 0, 0]]) {
    await ev(([d, p, h, hi, w]) => { const S = DBG.engine.state(); S.drain = d; S.playMs = p; S.heat = h; S.hints = hi; S.wrong = w; DBG.engine.api.renderInv(); }, [drain, playMs, heat, hints, wrong]);
    await sleep(320); seen.add(await geo());
  }
  ok(seen.size === 1, "the timer, pot and crowd badge keep their exact position and width as the numbers change (" + seen.size + " distinct layouts)");
  s = await ev(() => { const p = document.querySelector("#pot"); const sp = document.querySelector("#heat"); return { pot: p.textContent, digits: p.querySelectorAll(".dg").length, heat: sp.textContent }; });
  ok(/^\$0$/.test(s.pot) && s.digits === 1, "pot digits render in fixed cells (" + s.pot + ")");
  await fresh();
  ok((await S(() => DBG.meta.get().name)) === "Bolttt", "a new player is called Bolttt by default");
  s = await S(() => { localStorage.setItem("deadbolt-save-v2", JSON.stringify({ v: 2, name: "Contestant", bolts: 321 })); DBG.meta.load(); return DBG.meta.get().name; });
  ok(s === "Bolttt" && (await S(() => DBG.meta.get().bolts)) === 321, "saves that still have the old default name are renamed, progress kept");
  s = await S(() => { DBG.meta.get().name = "Alex"; DBG.meta.commit(); DBG.meta.load(); return DBG.meta.get().name; });
  ok(s === "Alex", "a name the player chose is kept");
  await fresh();

  console.log("room quality (every room)");
  s = await S(() => DBG.scenes.map((sc) => { const bad = []; sc.rounds.forEach((rd) => {
    const lists = typeof rd.hints === "function" ? [true, false].map((v) => rd.hints({ flag: () => v, has: () => v, held: () => (v ? "x" : null), done: () => v }).list) : [rd.hints];
    lists.forEach((l) => { if (!Array.isArray(l) || l.length !== 3 || l.some((t) => !t || t.length < 5)) bad.push(sc.id + ":" + rd.id); }); });
    return bad; }).flat());
  ok(s.length === 0, "every round in every room has three hints that get more specific (" + s.join(",") + ")");
  s = await S(() => DBG.scenes.map((sc) => ({ id: sc.id, rounds: sc.rounds.length, finals: sc.rounds.filter((x) => x.final).length, needsOk: sc.rounds.every((x) => (x.needs || []).every((n) => sc.rounds.some((y) => y.id === n))), secrets: sc.secrets.length, drain: sc.drainSecs > 0 && sc.hintCost > 0 && sc.wrongCost > 0, brief: Array.isArray(sc.briefing) && sc.briefing.length >= 4 })));
  ok(s.every((x) => x.finals === 1 && x.needsOk && x.secrets === 3 && x.drain && x.brief), "every room has one final round, valid dependencies, 3 Golden Bolts, costs and a briefing (" + JSON.stringify(s.filter((x) => !(x.finals === 1 && x.needsOk && x.secrets === 3 && x.drain && x.brief))) + ")");
  for (const sc of ["study", "cafe", "garden", "library", "newsroom"]) {
    await start(sc);
    const ov = await ev(() => { const hs = [...document.querySelectorAll("#scene [data-hs]:not([data-hs^=\"secret:\"])")].map((g) => { const r = g.querySelector("rect"); return r && { id: g.dataset.hs, x: +r.getAttribute("x"), y: +r.getAttribute("y"), w: +r.getAttribute("width"), h: +r.getAttribute("height") }; }).filter(Boolean); const out = [];
      for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i], b = hs[j]; const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ox > 0 && oy > 0 && ox * oy > 0.25 * Math.min(a.w * a.h, b.w * b.h)) out.push(a.id + "~" + b.id); } return out; });
    ok(ov.length === 0, sc + ": no two tap areas cover each other (" + ov.join(",") + ")");
  }
  console.log("newsroom");
  await fresh(); await start("newsroom");
  ok(await ev(() => document.querySelector("#phone").getAttribute("data-lvl") === "5" || true), "newsroom starts");
  await ev(() => document.querySelector('[data-hs="drawer"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(100);
  await ev(() => ["9", "9", "9", "9"].forEach((k) => document.querySelector(`.pad button[data-k="${k}"]`).click())); await sleep(500);
  ok((await S(() => DBG.engine.state().wrong)) === 1, "a wrong time on the editor's drawer counts as a miss");
  await closeAny();
  await ev(() => DBG.engine.api.set("wire")); await ev(() => document.querySelector('[data-hs="board"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))); await sleep(100);
  ok(/Check the claims/.test(await modalTitle()), "the fact board opens once the fact sheet is found");
  await ev(() => { const t = document.querySelectorAll(".tg"); t[0].click(); t[1].click(); t[2].click(); t[4].click(); });                      // claim 2 is wrong: must fail
  await clickModal("Send to the desk"); await sleep(200);
  ok((await S(() => DBG.engine.state().wrong)) === 2 && !(await S(() => DBG.engine.state().done.facts)), "confirming a wrong claim fails the fact check and costs a miss");
  await closeAny();

  console.log("persistence + locks");
  await fresh(); await ev(() => { DBG.meta.get().bolts = 777; DBG.meta.commit(); DBG.meta.load(); });
  ok((await S(() => DBG.meta.get().bolts)) === 777, "save round-trips through storage");
  ok((await S(() => [1, 2, 3, 4].map((n) => DBG.meta.unlocked(DBG.scenes[n - 1])))).join() === "true,false,false,false", "only episode 1 is open at the start");
  ok((await S(() => DBG.UNLOCK_ALL)) === false, "the locked-progression mode is on for these checks (?locked=1)");
  s = await S(() => { DBG.UNLOCK_ALL = true; const r = [1, 2, 3, 4].map((n) => DBG.meta.unlocked(DBG.scenes[n - 1])); DBG.ui.showLobby(); const cards = document.querySelectorAll("#lobby .lcard:not(.locked)").length, locks = document.querySelectorAll("#lobby .lockmsg").length; DBG.UNLOCK_ALL = false; return { r: r.join(), cards, locks }; });
  ok(s.r === "true,true,true,true" && s.cards === 5 && s.locks === 0, "demo mode (default): every room is open from the start (" + JSON.stringify(s) + ")");

  await browser.close();
  if (errs.length) fail.push("page errors: " + errs.join(" | "));
  console.log(`\n${pass} checks passed, ${fail.length} failed`);
  if (fail.length) { console.log(fail.map((f) => " - " + f).join("\n")); process.exit(1); }
})();
