/* Deadbolt bootstrap */
(function () {
"use strict";
var DB = window.DB, $ = DB.$;

DB.meta.load();
var m = DB.meta.get();
$("#muteBtn").textContent = m.muted ? "🔇" : "🔊";
$("#muteBtn").setAttribute("aria-pressed", String(!!m.muted));

function clk() { var d = new Date(), h = d.getHours() % 12 || 12, mi = d.getMinutes(); $("#sbTime").textContent = h + ":" + (mi < 10 ? "0" : "") + mi; }
clk(); setInterval(clk, 20000);

DB.engine.wire();
DB.ui.showLobby();
/* join the server in the background: if another device has more progress it replaces the local save, then the lobby redraws */
if (DB.online) {
  DB.online.onStatus(function () { DB.ui.refresh(); });
  DB.online.init().then(function (changed) { if (changed) { $("#muteBtn").textContent = DB.meta.get().muted ? "🔇" : "🔊"; } DB.ui.refresh(); });
}

window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); DB.ui.setInstall(e); if (!$("#lobby").hidden) DB.ui.showLobby(); });

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () { /* offline cache is optional */ }); });
}

/* test hooks, only with ?debug */
if (/[?&]debug=1/.test(location.search)) { window.DBG = DB; }
})();
