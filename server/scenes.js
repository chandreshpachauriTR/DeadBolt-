/* Reads the real episode definitions (the same files the game ships) so the server's plausibility
 * limits can never drift from the client's numbers. */
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path");

function loadScenes(wwwDir) {
  const DB = { scenes: [] };
  const win = { DB };
  win.window = win;
  const ctx = vm.createContext({ window: win, document: { createElementNS() { return { setAttribute() {}, appendChild() {} }; } } });
  for (const f of ["study", "cafe", "garden", "library"]) {
    vm.runInContext(fs.readFileSync(path.join(wwwDir, "js", "scenes", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  }
  const out = {};
  for (const s of DB.scenes) out[s.id] = { id: s.id, num: s.num, title: s.title, time: s.time, rate: s.rate, rounds: s.rounds.length, roundBonus: s.roundBonus, escapeBonus: s.escapeBonus };
  return out;
}
module.exports = { loadScenes };
