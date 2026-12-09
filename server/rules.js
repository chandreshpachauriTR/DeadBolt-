/* Server-side sanity checks. The game itself runs on the player's device, so the server cannot prove a run
 * was honest. It can reject anything the rules make impossible, which stops casual tampering. */
"use strict";
const MEDALS = ["none", "bronze", "silver", "gold", "platinum"];

/* Every episode starts with a $50,000 pot that only ever shrinks. The best case multiplies it by the
 * High Roller deal (x1.5) and a Golden Ticket (x1.5). */
const POT_START = 50000, MAX_SECONDS = 6 * 3600;
function maxPrize() { return Math.ceil(POT_START * 1.5 * 1.5); }

function checkRun(scenes, r) {
  const sc = scenes[r && r.ep];
  if (!sc) return "unknown episode";
  const ok = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!ok(r.prize, 1, maxPrize())) return "prize out of range";
  if (!ok(r.used, sc.rounds * 8, MAX_SECONDS)) return "time out of range";
  if (!ok(r.hints, 0, sc.rounds * 6) || !ok(r.wrong, 0, 500)) return "counters out of range";
  if (!MEDALS.includes(r.medal) || r.medal === "none") return "bad medal";
  if (r.medal === "platinum" && (r.hints || r.wrong)) return "platinum cannot have hints or misses";
  return null;
}

function cleanName(s) {
  s = String(s == null ? "" : s).normalize("NFKC").replace(/[^\p{L}\p{N} _.'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 18);
  return s || "Contestant";
}

/* The save is the player's own data, so only its shape and size are enforced. */
function checkSave(save, scenes) {
  if (!save || typeof save !== "object" || Array.isArray(save)) return "save must be an object";
  if (save.v !== 2) return "unsupported save version";
  for (const k of ["bolts", "fame", "crates"]) if (!Number.isInteger(save[k]) || save[k] < 0 || save[k] > 1e8) return k + " out of range";
  if (save.eps && typeof save.eps === "object") for (const k of Object.keys(save.eps)) if (!scenes[k]) return "unknown episode in save";
  return null;
}
module.exports = { checkRun, cleanName, checkSave, maxPrize };
