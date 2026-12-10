/* End-to-end check: plays every episode to the results screen using the real UI.
 *   node tests/playthrough.js            (needs `playwright` with Chromium available)
 * Exits non-zero if any episode cannot be completed. */
const { chromium } = require("playwright");
const path = require("path");
const URL = process.env.GAME_URL || "file://" + path.resolve(__dirname, "../www/index.html") + "?debug=1";
const ONLY = process.env.ONLY;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let page, failures = [];

async function modalVisible() { return page.evaluate(() => !document.querySelector("#modal").hidden); }
/* click through any modal: the Banker gets "Keep playing", everything else its primary / first button */
async function dismiss() {
  for (let i = 0; i < 12; i++) {
    await sleep(110);
    if (!(await modalVisible())) { await sleep(110); if (!(await modalVisible())) return; }
    await page.evaluate(() => {
      const btns = [...document.querySelectorAll("#mbtn button")];
      const pick = btns.find((b) => /keep playing/i.test(b.textContent)) || btns.find((b) => b.classList.contains("primary") && !b.disabled) || btns[0];
      if (pick) pick.click();
    });
  }
}
const hs = async (id) => { await dismiss(); await page.evaluate((i) => { const e = document.querySelector(`[data-hs="${i}"]`); if (!e) throw new Error("no hotspot " + i); e.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, id); await sleep(80); };
const slot = async (name) => { await dismiss(); await page.evaluate((n) => { const b = [...document.querySelectorAll("#inv .slot")].find((x) => (x.getAttribute("aria-label") || "").startsWith(n)); if (!b) throw new Error("no inventory item " + n); b.click(); }, name); await sleep(80); };
const keys = async (str) => { for (const ch of str) { await page.evaluate((k) => { const b = document.querySelector(`.pad button[data-k="${k}"]`); if (!b) throw new Error("no keypad key " + k + " (modal: " + document.querySelector("#mt").textContent + ")"); b.click(); }, ch); await sleep(30); } await sleep(400); };
async function wheel(i, target) {
  for (let n = 0; n < 14; n++) {
    const cur = await page.evaluate((x) => document.querySelector("#wv" + x).textContent, i);
    if (cur === target) return;
    await page.evaluate((x) => { const b = document.querySelector(`.wheel button[data-w="${x}"][data-d="1"]`); if (!b) throw new Error("no wheel " + x); b.click(); }, i);
  }
  throw new Error("wheel " + i + " never reached " + target);
}
const modalBtn = async (re) => { await page.evaluate((s) => { const b = [...document.querySelectorAll("#mbtn button")].find((x) => new RegExp(s, "i").test(x.textContent)); if (!b) throw new Error("no modal button " + s); b.click(); }, re.source); await sleep(200); };
const state = () => page.evaluate(() => { const S = DBG.engine.state(); return { done: Object.keys(S.done), phase: S.phase, wrong: S.wrong, hints: S.hints, heat: S.heat, held: S.held }; });
async function expectDone(id, label) {
  await dismiss();
  const s = await state();
  if (!s.done.includes(id)) { failures.push(`${label}: round "${id}" not cleared (done: ${s.done.join(",")})`); throw new Error("round " + id + " not cleared"); }
}

const SCENES = {
  async study() {
    await hs("clock"); await dismiss();
    await hs("drawer"); await keys("410"); await expectDone("drawer", "study");
    await slot("Brass key"); await hs("cabinet"); await expectDone("cabinet", "study");
    for (const b of ["red", "blue", "yellow", "green"]) await hs("book:" + b);
    await expectDone("books", "study");
    await slot("Violet bulb"); await slot("UV torch"); await dismiss();
    await hs("painting"); await expectDone("uv", "study");
    await hs("safe"); await keys("739"); await expectDone("safe", "study");
    await slot("UV torch"); await slot("Exit keycard"); await hs("door");
  },
  async cafe() {
    await hs("menu"); await dismiss(); await hs("slip"); await dismiss();
    await hs("register"); await keys("330"); await expectDone("register", "cafe");
    await slot("Waiter"); await hs("case"); await expectDone("case", "cafe");
    await slot("Pressure knob"); await hs("machine"); await dismiss(); await hs("machine"); await expectDone("machine", "cafe");
    await hs("cabinet");
    await wheel(0, "🥐"); await wheel(1, "☕"); await wheel(2, "🍷"); await modalBtn(/try the handle/); await expectDone("cabinet", "cafe");
    await slot("Gramophone needle"); await hs("gramophone"); await dismiss();
    await slot("Record"); await hs("gramophone"); await dismiss();
    for (const b of ["rose", "or", "rouge", "vert"]) await hs("bottle:" + b);
    await expectDone("gramophone", "cafe");
    await slot("Torn note (left"); await slot("Torn note (right"); await dismiss();
    await hs("cushion"); await expectDone("cat", "cafe");
    await slot("Door key"); await hs("door"); await dismiss();
    await hs("door"); await keys("1889");
  },
  async garden() {
    await hs("bench"); await dismiss(); for (const s of ["summer", "winter", "spring"]) { await hs("statue:" + s); await dismiss(); }
    await hs("shed"); await keys("964"); await expectDone("shed", "garden");
    await hs("fountain"); await dismiss();
    await hs("valves");
    await page.evaluate(() => { const t = document.querySelectorAll(".tg"); t[0].click(); t[2].click(); });
    await modalBtn(/let the water through/); await expectDone("fountain", "garden");
    await slot("Watering can (empty)"); await hs("fountain"); await dismiss();
    await slot("Garden shears"); await hs("greenhouse"); await dismiss();
    await slot("Silver key"); await hs("greenhouse"); await expectDone("greenhouse", "garden");
    await slot("Brass gnomon"); await hs("sundial"); await expectDone("sundial", "garden");
    await slot("Watering can (full)"); await hs("arbor"); await expectDone("roses", "garden");
    await hs("maze"); await keys("↑→↑←↑"); await expectDone("maze", "garden");
    for (const l of ["pink", "white", "red"]) await hs("lantern:" + l);
    await expectDone("lanterns", "garden");
    await hs("peacock"); await dismiss();
    await slot("Royal seal"); await hs("gate"); await dismiss();
    await hs("gate"); await keys("PAVO");
  },
  async library() {
    await hs("board"); await dismiss(); await hs("ledger"); await dismiss();
    await hs("drawer"); await keys("OWLS"); await expectDone("ledger", "library");
    await slot("Witchlight"); await hs("shelf"); await expectDone("runes", "library"); await slot("Witchlight");
    await hs("stairs"); await wheel(0, "4"); await wheel(1, "7"); await wheel(2, "2"); await modalBtn(/send for the stairs/); await expectDone("stairs", "library");
    await hs("portrait"); await page.evaluate(() => document.querySelectorAll(".ch")[1].click()); await sleep(300); await expectDone("portrait", "library");
    await hs("chart"); await dismiss();
    await hs("cauldron");
    await page.evaluate(() => { const plus = (i, n) => { for (let k = 0; k < n; k++) document.querySelector(`.qrow button[data-q="${i}"][data-d="1"]`).click(); }; plus(0, 2); plus(1, 1); plus(2, 3); });
    await modalBtn(/brew/); await expectDone("cauldron", "library");
    await hs("orrery"); await wheel(0, "☿ Mercury"); await wheel(1, "♂ Mars"); await wheel(2, "♃ Jupiter"); await modalBtn(/align/); await expectDone("orrery", "library");
    await slot("Phoenix feather"); await hs("brazier"); await expectDone("brazier", "library");
    await slot("Moon key"); await hs("gate"); await expectDone("gate", "library");
    await hs("tome"); await keys("VESPER");
  },
  async newsroom() {
    await hs("note"); await dismiss(); await hs("teleprinter"); await dismiss();
    await hs("drawer"); await keys("2307"); await expectDone("wire", "newsroom");
    await hs("board");
    await page.evaluate(() => { const t = document.querySelectorAll(".tg"); t[0].click(); t[2].click(); t[4].click(); });
    await modalBtn(/send to the desk/); await expectDone("facts", "newsroom");
    await slot("Archive key"); await hs("cabinet"); await dismiss();
    await hs("layout"); await page.evaluate(() => document.querySelectorAll(".ch")[1].click()); await sleep(300); await expectDone("headline", "newsroom");
    for (const ph of ["c", "a", "b", "d"]) await hs("photo:" + ph);
    await expectDone("photos", "newsroom");
    await hs("console"); await keys("NEWS"); await expectDone("copy", "newsroom");
    await slot("Press pass"); await hs("door");
    await page.evaluate(() => { const plus = (i, n) => { for (let k = 0; k < n; k++) document.querySelector(`.qrow button[data-q="${i}"][data-d="1"]`).click(); }; plus(0, 3); plus(1, 2); plus(2, 4); });
    await modalBtn(/file it/);
  }
};

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push("PAGEERROR " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errs.push("console.error " + m.text()); });
  await page.goto(URL);
  await sleep(300);
  await page.evaluate(() => { window.__titles = []; new MutationObserver(() => { const t = document.querySelector("#mt").textContent; if (t && t !== window.__titles[window.__titles.length - 1]) window.__titles.push(t); }).observe(document.querySelector("#mt"), { childList: true, characterData: true, subtree: true }); });

  for (const id of Object.keys(SCENES)) {
    if (ONLY && ONLY !== id) continue;
    process.stdout.write(`\n== ${id} `);
    try {
      await page.evaluate(() => DBG.ui.showLobby());
      if (ONLY) await page.evaluate(() => { const m = DBG.meta.get(); DBG.scenes.forEach((s) => { if (s.num > 1) { const e = DBG.meta.ep(DBG.scenes[s.num - 2].id); e.escapes = Math.max(e.escapes, 1); } }); DBG.ui.showLobby(); });
      await page.evaluate((i) => document.querySelector(`[data-play="${i}"]`).click(), id);
      await page.evaluate(() => document.querySelector("#goBtn").click());
      await sleep(150);
      await page.evaluate(() => document.querySelector("#cine").click());        // skip the briefing
      await sleep(100);
      await page.evaluate(() => document.querySelector("#cineBtn").click());
      await sleep(200);
      /* SLOW=<seconds> burns that much of the clock first, so the bot's run looks humanly possible to the server's checks */
      if (process.env.SLOW) await page.evaluate((ms) => { const S = DBG.engine.state(); S.playMs += ms; S.drain += ms * DBG.engine._drainPerMs(); }, Number(process.env.SLOW) * 1000);
      await SCENES[id]();
      await sleep(1600);                                   // let the escape sequence play out
      const end = await page.evaluate(() => ({ visible: !document.querySelector("#end").hidden, text: document.querySelector("#end h2")?.textContent }));
      if (!end.visible || end.text !== "You escaped!") { failures.push(`${id}: no escape screen (${JSON.stringify(end)}) state=${JSON.stringify(await page.evaluate(() => { const S = DBG.engine.state(); return { phase: S.phase, done: Object.keys(S.done), f: S.f, inv: S.inv, held: S.held, modal: document.querySelector("#mt").textContent }; }))}`); console.log("FAIL"); }
      else {
        const s = await page.evaluate(() => ({ prize: document.querySelector("#end .big").textContent, ep: DBG.meta.get().eps }));
        console.log("ok  prize " + s.prize);
        if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `end-${id}.png`) });
      }
    } catch (e) { failures.push(`${id}: ${e.message}`); console.log("FAIL: " + e.message); if (process.env.TRACE) console.log("modals:", (await page.evaluate(() => window.__titles)).join(" > ")); }
  }
  const m = await page.evaluate(() => DBG.meta.get());
  console.log("\nsave after run:", JSON.stringify({ bolts: m.bolts, fame: m.fame, crates: m.crates, escapes: Object.fromEntries(Object.entries(m.eps).map(([k, v]) => [k, v.escapes + "/" + v.medal])) }));
  if (errs.length) failures.push("browser errors: " + errs.join(" | "));
  await browser.close();
  if (failures.length) { console.error("\nFAILURES:\n - " + failures.join("\n - ")); process.exit(1); }
  console.log("\nAll rooms completed.");
})();
