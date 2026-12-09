/* Online play: an anonymous player account, cloud save sync and the global leaderboards.
 * Everything degrades to local-only play: if there is no server (file://, offline, the Android app without
 * DEADBOLT_API) the game works exactly as before and the lobby says so. */
(function () {
"use strict";
var DB = window.DB, KEY = "deadbolt-acct";
var base = String(window.DEADBOLT_API || "").replace(/\/$/, "");
var enabled = base !== "" || (/^https?:$/.test(location.protocol) && !window.Capacitor);
var acct = null, rev = 0, timer = null, busy = null, dirty = false, status = enabled ? "connecting" : "offline", listeners = [];

function setStatus(s) { status = s; listeners.forEach(function (f) { try { f(s); } catch (e) { /* ui gone */ } }); }
function loadAcct() { try { var a = JSON.parse(localStorage.getItem(KEY)); return a && a.id && a.secret ? a : null; } catch (e) { return null; } }
function saveAcct() { try { localStorage.setItem(KEY, JSON.stringify(acct)); } catch (e) { /* private mode */ } }
function token() { return acct.id + "." + acct.secret; }

function api(method, path, body, authed, keepalive) {
  var ctl = typeof AbortController === "function" ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 9000);
  var headers = { "Content-Type": "application/json" }; if (authed && acct) headers.Authorization = "Bearer " + token();
  return fetch(base + path, { method: method, headers: headers, body: body === undefined || body === null ? undefined : JSON.stringify(body), signal: ctl ? ctl.signal : undefined, keepalive: !!keepalive })
    .then(function (r) { if (t) clearTimeout(t); return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); });
}

/* Which save has more progress? Used only when two devices disagree. */
function weight(s) { return (s.fame || 0) * 1e6 + ((s.stats && s.stats.runs) || 0) * 1e3 + Math.min(999, s.bolts || 0); }

function register() {
  return api("POST", "/api/register", { name: DB.meta.get().name }).then(function (r) {
    if (r.status !== 201) throw new Error("register " + r.status);
    acct = { id: r.id, secret: r.secret }; saveAcct(); rev = 0;
  });
}

function pull() {
  return api("GET", "/api/save", null, true).then(function (r) {
    if (r.status === 401) { acct = null; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } return register().then(pull); }
    if (r.status !== 200) throw new Error("save " + r.status);
    rev = r.rev; var changed = false;
    if (r.save && weight(r.save) > weight(DB.meta.get())) { DB.meta.adopt(r.save); changed = true; }
    return push().then(function () { return changed; });
  });
}

function push() {
  if (!acct) return Promise.resolve();
  dirty = false;
  return api("PUT", "/api/save", { rev: rev, save: DB.meta.get(), name: DB.meta.get().name }, true).then(function (r) {
    if (r.status === 200) { rev = r.rev; return; }
    if (r.status === 409) {                                           // another device saved in between
      rev = r.rev;
      if (r.save && weight(r.save) > weight(DB.meta.get())) { DB.meta.adopt(r.save); if (DB.ui && DB.ui.refresh) DB.ui.refresh(); return; }
      return push();
    }
    throw new Error("push " + r.status);
  });
}

function flush() {
  if (!enabled || !acct) return Promise.resolve();
  clearTimeout(timer); timer = null;
  if (busy) { dirty = true; return busy; }
  busy = push().then(function () { setStatus("synced"); }, function () { dirty = true; setStatus("error"); }).then(function () { busy = null; if (dirty) schedule(8000); });
  return busy;
}
function schedule(ms) { if (!enabled || !acct) return; clearTimeout(timer); timer = setTimeout(flush, ms == null ? 2500 : ms); }

function init() {
  if (!enabled) return Promise.resolve(false);
  acct = loadAcct();
  var go = acct ? Promise.resolve() : register();
  return go.then(pull).then(function (changed) { setStatus("synced"); return changed; }, function () { setStatus("error"); return false; });
}

DB.meta.onCommit = function () { dirty = true; schedule(); };
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden" && enabled && acct && dirty) { api("PUT", "/api/save", { rev: rev, save: DB.meta.get(), name: DB.meta.get().name }, true, true).catch(function () {}); }
});
window.addEventListener("online", function () { if (enabled && status === "error") { acct ? flush() : init(); } });

DB.online = {
  enabled: enabled,
  status: function () { return status; },
  onStatus: function (f) { listeners.push(f); },
  init: init, flush: flush,
  hasAccount: function () { return !!acct; },
  submitRun: function (res) {
    if (!enabled || !acct || res.outcome !== "win") return Promise.resolve(null);
    return flush().then(function () {
      var body = { ep: res.sc.id, prize: res.prize, medal: res.medal, used: res.used, hints: res.hints, wrong: res.wrong };
      if (res.daily) body.date = res.daily.date;                      // also counts on that day's board
      return api("POST", "/api/runs", body, true);
    }).then(function (r) { return r.status === 200 ? r : null; }, function () { return null; });
  },
  leaderboard: function (ep, date) { return api("GET", "/api/leaderboard?ep=" + encodeURIComponent(ep) + (date ? "&date=" + encodeURIComponent(date) : "") + "&limit=25", null, true).then(function (r) { if (r.status !== 200) throw new Error("board " + r.status); return r; }); },
  code: function () { return acct ? token() : null; },
  /* move this device onto an existing player: the server's save replaces the local one */
  restore: function (code) {
    code = String(code || "").trim();
    if (!/^[\w-]{6,40}\.[\w-]{16,64}$/.test(code)) return Promise.resolve({ ok: false, error: "That doesn't look like a player code." });
    var prev = acct, i = code.indexOf(".");
    acct = { id: code.slice(0, i), secret: code.slice(i + 1) };
    return api("GET", "/api/save", null, true).then(function (r) {
      if (r.status !== 200) { acct = prev; return { ok: false, error: r.status === 401 ? "No player matches that code." : "Server error, try again." }; }
      saveAcct(); rev = r.rev; if (r.save) DB.meta.adopt(r.save); setStatus("synced"); return { ok: true, hadSave: !!r.save };
    }, function () { acct = prev; return { ok: false, error: "Can't reach the server." }; });
  }
};
})();
