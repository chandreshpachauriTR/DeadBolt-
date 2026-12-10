/* Renders each room's starting state to www/img/thumb-<id>.jpg for the level cards.
 *   CHROMIUM_PATH=... node tools/make-thumbs.js      (re-run after changing a scene's art) */
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const WWW = path.resolve(__dirname, "../www");
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.goto("file://" + WWW + "/index.html?debug=1");
  const out = await browser.newContext({ viewport: { width: 720, height: 300 } }); const shot = await out.newPage();
  for (const id of ["study", "cafe", "garden", "library", "newsroom"]) {
    await page.evaluate((i) => DBG.engine.start(i, "standard", false), id);
    await page.waitForTimeout(300);
    const svg = await page.evaluate(() => document.querySelector("#scene").outerHTML);
    const sized = svg.replace(/^<svg /, '<svg width="720" height="300" preserveAspectRatio="xMidYMid slice" ');
    await shot.setContent("<body style='margin:0;background:#111'>" + sized + "</body>");
    await shot.screenshot({ path: path.join(WWW, "img", "thumb-" + id + ".jpg"), type: "jpeg", quality: 80 });
    await page.evaluate(() => DBG.engine.quit());
    console.log("thumb", id);
  }
  await browser.close();
})();
