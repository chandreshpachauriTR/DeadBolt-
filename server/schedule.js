/* The daily schedule, read from the same www/schedule.json the app uses, so the server can check that a
 * "daily" score really is for that day's puzzle. Same arithmetic as DB.puzzle in www/js/core.js
 * (a test compares the two). */
"use strict";
const fs = require("fs"), path = require("path");

const utc = (d) => { const p = d.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(utc(d)) && new Date(utc(d)).toISOString().slice(0, 10) === d;

function createSchedule(wwwDir, sceneIds) {
  const file = path.join(wwwDir, "schedule.json");
  function config() {
    let j = {}; try { j = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { /* use defaults */ }
    const order = Array.isArray(j.order) && j.order.length ? j.order.filter((id) => sceneIds.includes(id)) : sceneIds;
    return { launch: isDate(j.launch) ? j.launch : "2026-12-01", order: order.length ? order : sceneIds, overrides: j.overrides && typeof j.overrides === "object" ? j.overrides : {} };
  }
  return {
    pick(d) {
      const c = config(), n = Math.max(1, Math.round((utc(d) - utc(c.launch)) / 86400000) + 1);
      return { date: d, number: n, ep: c.overrides[d] || c.order[(n - 1) % c.order.length] };
    }
  };
}
/* a score for date D is accepted from D-1 to D+1 (UTC), which covers every time zone */
const withinOneDay = (d, now = Date.now()) => Math.abs(utc(d) - utc(new Date(now).toISOString().slice(0, 10))) <= 86400000;
module.exports = { createSchedule, isDate, withinOneDay };
