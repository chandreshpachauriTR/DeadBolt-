/* Deadbolt engine: one escape-room run. Scenes are data + small handlers; everything else lives here. */
(function () {
"use strict";
var DB = window.DB, $ = DB.$, $$ = DB.$$, esc = DB.esc, money = DB.money, fmt = DB.fmt, sfx = DB.audio;
var S = null;                      // the run in progress
var SLOTS = 6;

/* Crowd Heat: the in-run streak multiplier */
var HEAT = [1, 1.5, 2, 3];
var HEAT_DRAIN = [1, 0.85, 0.7, 0.5];            // a hotter crowd slows the pot's drain
var EP_REWARD = [1, 1.25, 1.5, 2, 1.25];                // harder episodes pay more Bolts and Fame
var HEAT_NAME = ["Cold crowd", "Warming up", "Hot crowd", "ON FIRE"];
DB.HEAT = HEAT; DB.HEAT_DRAIN = HEAT_DRAIN; DB.HEAT_NAME = HEAT_NAME;

/* Sponsor contracts: each one is a benefit with a catch */
DB.CONTRACTS = [
  { id: "standard", short: "Standard rules", icon: "🎤", name: "No sponsor", pro: "Standard rules.", con: "No risk, no extra reward.", slow: 0, mult: 1, noHints: false, stake: 0 },
  { id: "chronos", short: "Slower drain · pays ×0.8", icon: "⌚", name: "Chronos Watches", pro: "The pot drains 25% slower.", con: "Every payout is ×0.8.", slow: 0.25, mult: 0.8, noHints: false, stake: 0 },
  { id: "highroller", short: "Pays ×1.5 · no hints", icon: "🎩", name: "Gilt & Co. Headliner", pro: "Every payout is ×1.5.", con: "The host is gagged: hints are disabled.", slow: 0, mult: 1.5, noHints: true, stake: 0 },
  { id: "double", short: "Entry 300 · earn 900", icon: "🎲", name: "Bonus Challenge", pro: "Finish with Silver or better: earn 900 Bolts.", con: "300 Bolt entry fee. Finish below Silver and it's lost.", slow: 0, mult: 1, noHints: false, stake: 300 }
];

DB.LINES = {
  wrong: ["Buzzzz! Not that one, {n}. The pot just got lighter.", "The room says no. The pot says ouch."],
  hint: ["The producers are whispering in my earpiece. Here's a nudge.", "Fine, fine, a little help from the host. That costs you."],
  idle: ["Don't be shy, {n}, click something. Anything. The clock is ticking!", "Careful, the pot is draining while you stare at that wall."],
  potHalf: ["Half the pot is gone, {n}! The sponsors are sweating."], potQuarter: ["A quarter left, folks. Everybody's on the edge of their seat!"],
  potTenth: ["The pot is nearly empty, {n}! Make every second count!"], potEmpty: ["The pot is empty! You can still escape, {n}, but it'll be for the glory, not the cash."],
  wrongTool: ["That doesn't seem to work there."],
  jam: ["The lock jammed! Security needs ten seconds to reset it."],
  win: ["{n} walks out with the pot in hand! Goodnight, everybody!"],
  lose: ["Time's up! The room wins tonight. Better luck next puzzle, {n}."],
  bank: ["{n} takes the money and walks. Sensible! Boring, but sensible."],
  fire: ["The crowd is ON FIRE! Don't you dare slow down now!"]
};

/* ---------- run state ---------- */
function freshRun(sc, contract, ticket) {
  var m = DB.meta.get();
  return {
    sc: sc, contract: contract, ticket: !!ticket, phase: "play", name: m.name || DB.DEFAULT_NAME,
    last: Date.now(), playMs: 0, drain: 0, freezeMs: 0, slow: Math.min(0.5, contract.slow + DB.meta.propSlow()), lastClear: 0, pause: 0,
    hints: 0, free: 0, wrong: 0, hintLog: [], lastHost: "", held: null, inv: [], notes: [], f: {}, done: {}, seq: {}, hintLv: {},
    heat: 0, maxHeat: 0, fails: {}, jam: {}, net: false, assisted: false, boosts: [],
    goldenNow: [], lastAct: Date.now(), said: {}, codeHandler: null, lastFocus: null, queue: [], eagleUntil: 0,
    potMult: contract.mult * (ticket ? 1.5 : 1), noHints: contract.noHints, banked: 0, offers: 0
  };
}
function cleared() { return Object.keys(S.done).length; }
function elapsed() { return Math.floor(S.playMs / 1000); }
/* The pot starts at $50,000 and drains with every second, hint and miss. It bottoms out at $0 but the run never ends on its own. */
function pot() { return Math.max(0, Math.round(DB.POT_START - S.drain - S.hints * S.sc.hintCost - S.wrong * S.sc.wrongCost)); }
function drainPerMs() { return DB.POT_START / (S.sc.drainSecs * 1000) * HEAT_DRAIN[S.heat] * (1 - S.slow); }
function curRound() {
  var rs = S.sc.rounds, i, r;
  for (i = 0; i < rs.length; i++) { r = rs[i]; if (!S.done[r.id] && (r.needs || []).every(function (n) { return S.done[n]; })) return r; }
  for (i = 0; i < rs.length; i++) { if (!S.done[rs[i].id]) return rs[i]; }
  return rs[rs.length - 1];
}
function roundById(id) { return S.sc.rounds.filter(function (r) { return r.id === id; })[0]; }

/* ---------- host ---------- */
function say(key, raw) {
  if (!S) return;
  var L = (S.sc.lines && S.sc.lines[key]) || DB.LINES[key] || [key];
  var txt = raw || DB.pick(L);
  txt = txt.replace(/\{n\}/g, S.name);
  S.lastHost = txt;
  if (key === "hint") return;                                   // hints speak inside the hint dialog now
  var el = $("#hostsay"); $(".txt", el).textContent = txt; el.hidden = false; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  clearTimeout(S.hostT); S.hostT = setTimeout(function () { el.hidden = true; }, 3800 + txt.length * 28);
}
var HOST_SVG = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="var(--panel2)"/><path d="M8 80C10 60 26 56 40 56S70 60 72 80Z" fill="#2b1f66"/><path d="M32 56L40 70L48 56Z" fill="#fff"/><path d="M33 62L40 66L47 62L47 70L40 66L33 70Z" fill="#ff4f86"/><circle cx="40" cy="36" r="17" fill="#e8b48c"/><path d="M22 34C20 14 46 8 58 24C60 28 59 32 58 34C54 26 40 24 22 34Z" fill="#2b1a12"/><circle cx="34" cy="37" r="2" fill="#2b1a12"/><circle cx="46" cy="37" r="2" fill="#2b1a12"/><path d="M32 44Q40 52 48 44Z" fill="#fff" stroke="#8a3a2a" stroke-width="1.5"/><rect x="60" y="48" width="4" height="22" rx="2" fill="#888" transform="rotate(20 62 58)"/><circle cx="66" cy="46" r="5" fill="#ffc53d"/></svg>';
function hostRow(html) { return '<div class="hostrow">' + HOST_SVG + '<div class="bubble"><div class="who">Milo Vance, your host</div>' + html + '</div></div>'; }
var toastT = 0;
function toast(html, kind) {
  var t = $("#toast"); t.innerHTML = html; t.className = "toast " + (kind || ""); t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
}

/* ---------- rendering ---------- */
/* Every digit gets the same-width cell, so the numbers can tick without nudging anything next to them. */
function setFixed(el, text) {
  if (el.getAttribute("data-t") === text) return;
  el.setAttribute("data-t", text); el.innerHTML = text.replace(/\d/g, "<i class=\"dg\">$&</i>");
}
function renderHud() {
  if (!S) return;
  var p = pot();
  setFixed($("#timer"), fmt(elapsed()));
  $("#clockbox").classList.toggle("frozen", S.freezeMs > 0);
  setFixed($("#pot"), money(p)); $("#pot").classList.toggle("empty", p === 0);
  $("#potsub").textContent = S.freezeMs > 0 ? "🧊 frozen for " + Math.ceil(S.freezeMs / 1000) + "s" : p === 0 ? "empty: finish for 0 points" : S.hints + " hint" + (S.hints === 1 ? "" : "s") + ", " + S.wrong + " miss" + (S.wrong === 1 ? "" : "es") + (S.potMult !== 1 ? " · payout ×" + S.potMult : "");
  $("#onair").classList.toggle("live", S.phase === "play");
  var pips = $$("#heat i"); pips.forEach(function (p, i) { p.classList.toggle("on", i < S.heat); });
  $("#heat").className = "heat h" + S.heat;
  $("#heatLbl").textContent = HEAT_NAME[S.heat]; $("#heatSub").textContent = S.heat ? "drain −" + Math.round((1 - HEAT_DRAIN[S.heat]) * 100) + "%" : "\u00a0";
  var nb = 0; for (var k in DB.meta.get().boosters) { if (k !== "ticket") nb += DB.meta.get().boosters[k]; }
  $("#bagCount").textContent = nb; $("#bagBtn").classList.toggle("empty", nb === 0);
  $("#hintBtn").classList.toggle("off", S.noHints);
  $("#hintBtn").title = S.noHints ? "Hints are gagged by your sponsor" : "Hint: −" + money(S.sc.hintCost) + " from the pot";
}
function renderBulbs() {
  var b = $("#bulbs"); b.innerHTML = ""; var ul = $("#rounds"); ul.innerHTML = "";
  S.sc.rounds.forEach(function (r, i) {
    var d = document.createElement("i"); if (S.done[r.id]) d.className = "on"; b.appendChild(d);
    var li = document.createElement("li"); li.className = S.done[r.id] ? "done" : "";
    li.textContent = S.done[r.id] ? r.name : "Round " + (i + 1) + ": not yet cleared"; ul.appendChild(li);
  });
  var gn = DB.meta.goldenCount(S.sc.id);
  $("#goldenLine").textContent = "Golden Bolts hidden in this set: " + gn + " / " + S.sc.secrets.length + " found" + (gn < S.sc.secrets.length ? ". Look for a glint." : ". Set complete!");
}
function itemName(it) { return typeof it.name === "function" ? it.name(G) : it.name; }
function itemDesc(it) { return typeof it.desc === "function" ? it.desc(G) : it.desc; }
function renderInv() {
  var inv = $("#inv"); inv.innerHTML = "";
  for (var i = 0; i < SLOTS; i++) {
    var id = S.inv[i], b = document.createElement("button");
    b.className = "slot" + (id ? " full" : "") + (id && S.held === id ? " sel" : "");
    if (id) {
      var it = S.sc.items[id]; b.textContent = it.icon; b.title = itemName(it);
      b.setAttribute("aria-label", itemName(it) + (S.held === id ? " (held)" : ""));
      b.setAttribute("aria-pressed", S.held === id ? "true" : "false");
      b.addEventListener("click", (function (x) { return function () { slotClick(x); }; })(id));
    } else { b.disabled = true; b.setAttribute("aria-label", "Empty slot"); }
    inv.appendChild(b);
  }
  var h = $("#held");
  if (!S.held) h.innerHTML = "<span class=\"tip\">Tap an item to hold it, then tap something in the room. Tap another item to switch.</span>";
  else {
    var it2 = S.sc.items[S.held], html = "<b>" + esc(itemName(it2)) + "</b>";
    if (it2.text) html += "<div class=\"poem\"></div>"; else html += "<div>" + esc(itemDesc(it2)) + "</div>";
    html += "<div class=\"tip\">Holding. Tap it again to put it away.</div>";
    h.innerHTML = html; if (it2.text) h.querySelector(".poem").textContent = it2.text;
  }
  var rv = !!(S.sc.reveal && S.sc.reveal(G));
  $("#room").classList.toggle("uvmode", rv);
  $("#room").style.cursor = (S.held && !rv) ? "copy" : "";
}
var curTab = "room";
function renderNotes(newest) {
  var ul = $("#notes"); ul.innerHTML = "";
  S.notes.forEach(function (n, i) {
    var li = document.createElement("li"); li.textContent = n; if (newest && i === S.notes.length - 1) li.className = "new"; ul.appendChild(li);
  });
  $("#notesEmpty").hidden = S.notes.length > 0;
  if (newest && curTab !== "notes") $("#notesBadge").hidden = false;
}

/* ---------- modal ---------- */
function openModal(title, html, btns, opts) {
  opts = opts || {};
  S.codeHandler = null;                       // a replaced puzzle modal must not keep eating keystrokes
  if (S.modalPause) { S.pause = Math.max(0, S.pause - 1); S.modalPause = false; }   // replacing a pausing dialog must not leak its pause
  S.lastFocus = document.activeElement;
  var hsay = $("#hostsay"); if (hsay) hsay.hidden = true;
  $("#mt").textContent = title; $("#mb").innerHTML = html;
  var bar = $("#mbtn"); bar.innerHTML = "";
  (btns || [{ label: "Close" }]).forEach(function (b) {
    var e = document.createElement("button"); e.className = "btn" + (b.primary ? " primary" : ""); e.textContent = b.label;
    if (b.disabled) e.disabled = true;
    e.addEventListener("click", function () { closeModal(); if (b.fn) b.fn(); });
    bar.appendChild(e);
  });
  S.modalPause = !!opts.pause; if (opts.pause) S.pause++;
  $("#modal").hidden = false;
  var first = bar.querySelector("button:not([disabled])"); if (first) first.focus();
}
function closeModal() {
  if (!S) return;
  if (S.modalPause) { S.pause = Math.max(0, S.pause - 1); S.modalPause = false; S.last = Date.now(); }
  $("#modal").hidden = true; S.codeHandler = null;
  if (S.lastFocus && S.lastFocus.focus && document.contains(S.lastFocus)) { try { S.lastFocus.focus(); } catch (e) { /* ignore */ } }
  setTimeout(flushQueue, 60);
}
function modalOpen() { return !$("#modal").hidden; }
function queue(fn) { S.queue.push(fn); if (!modalOpen()) setTimeout(flushQueue, 60); }
function flushQueue() { if (!S || modalOpen() || !S.queue.length || S.phase !== "play") return; S.queue.shift()(); }

function examine(title, text, note) { sfx.click(); openModal(title, "<p>" + esc(text) + "</p>"); if (note) addNote(note); }
function lootModal(title, intro, item, after) {
  var it = S.sc.items[item];
  openModal(title, "<p>" + esc(intro) + "</p><div class=\"loot item\"><span>" + it.icon + "</span><div><b>" + esc(itemName(it)) + "</b><br>Added to your inventory.</div></div>", [{ label: "Nice", primary: true, fn: after }]);
}

/* ---------- state helpers used by scenes ---------- */
function addNote(t) { if (S.notes.indexOf(t) < 0) { S.notes.push(t); renderNotes(true); } }
function giveItem(id) {
  if (S.inv.indexOf(id) < 0) S.inv.push(id);
  var it = S.sc.items[id];
  if (it && it.text && !it.noLog) addNote(it.icon + " " + itemName(it) + ":\n" + it.text);   // consumed items keep their clue
  renderInv();
}
function takeItem(id) { S.inv = S.inv.filter(function (x) { return x !== id; }); if (S.held === id) S.held = null; renderInv(); }
function touch() { S.lastAct = Date.now(); }

/* A wrong guess: costs pot and Heat, three in a row jams that lock for ten seconds. Returns true when jammed. */
function wrong(id) {
  if (S.net) { S.net = false; sfx.bad(); say(null, "The Safety Net catches that one. No charge, no Heat lost."); toast("🕸️ Safety Net used", "good"); return false; }
  S.wrong++; S.heat = Math.max(0, S.heat - 1); sfx.bad(); sfx.buzz(80);
  S.fails[id] = (S.fails[id] || 0) + 1; var jammed = false;
  if (S.fails[id] >= 3) { S.jam[id] = Date.now() + 10000; S.fails[id] = 0; jammed = true; say("jam"); }
  else say("wrong");
  renderHud(); return jammed;
}
function jamLeft(id) { return Math.max(0, Math.ceil(((S.jam[id] || 0) - Date.now()) / 1000)); }
function checkJam(title, id) {
  var j = jamLeft(id); if (!j) return false;
  examine(title, "Jammed! Security is resetting it. Try again in " + j + " second" + (j === 1 ? "" : "s") + ".");
  return true;
}
function wrongTool() { say("wrongTool"); sfx.bad(); }

function cheer(key) { sfx.good(); sfx.buzz(30); if (key) say(key); renderBulbs(); renderHud(); }

/* Clearing a round pays a bonus multiplied by crowd Heat, then maybe the Banker calls. */
function clearRound(id, key, silent) {
  if (S.done[id]) return;
  var r = roundById(id); S.done[id] = 1;
  var since = (S.playMs - S.lastClear) / 1000; S.lastClear = S.playMs;
  var before = S.heat;
  if (since <= (r.par || 90)) S.heat = Math.min(3, S.heat + 1);
  else if (since > (r.par || 90) * 2.2) S.heat = Math.max(0, S.heat - 1);
  S.maxHeat = Math.max(S.maxHeat, S.heat);
  cheer(key);
  var msg = S.heat ? "Pot drains " + Math.round((1 - HEAT_DRAIN[S.heat]) * 100) + "% slower" : "Round cleared";
  toast("✅ " + esc(r.name) + "<br><b>" + msg + "</b>" + (S.heat > before ? "<br>🔥 Heat rises!" : S.heat < before ? "<br>❄️ The crowd cools off." : ""), S.heat > before ? "fire" : "good");
  if (S.heat === 3 && before < 3) setTimeout(function () { say("fire"); }, 1400);
  if (r.final) { setTimeout(function () { endRun("win"); }, 700); return; }
  var left = S.sc.rounds.length - cleared();
  if (cleared() >= Math.ceil(S.sc.rounds.length / 2) && left > 0 && pot() > 0) queue(bankerCall);
}

/* ---------- puzzle primitives ---------- */
function codeModal(o) {
  if (checkJam(o.title, o.id || o.title)) return;
  var mode = o.mode || "digits", ans = (typeof o.answer === "string") ? o.answer.split("") : o.answer, val = [];
  var keys;
  if (mode === "digits") keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "Enter"];
  else if (mode === "arrows") keys = ["↑", "→", "↓", "←", "⌫", "Enter"];
  else keys = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").concat(["⌫", "Enter"]);
  var padCls = mode === "letters" ? "pad letters" : mode === "arrows" ? "pad arrows" : "pad";
  var html = "<p>" + esc(o.intro) + "</p><div class=\"codes " + mode + "\" id=\"codes\">" + new Array(ans.length + 1).join("<span></span>") + "</div><div class=\"" + padCls + "\">" +
    keys.map(function (k) { return "<button data-k=\"" + k + "\"" + (k === "Enter" ? " class=\"go\"" : "") + ">" + k + "</button>"; }).join("") + "</div>";
  openModal(o.title, html, [{ label: "Step away" }]);
  var spans = $("#codes").querySelectorAll("span");
  function draw() { for (var i = 0; i < spans.length; i++) spans[i].textContent = val[i] || ""; }
  function submit() {
    if (val.length < ans.length) return;
    if (val.join("") === ans.join("")) { closeModal(); o.onOk(); }
    else {
      var jam = wrong(o.id || o.title); var c = $("#codes"); if (c) { c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); }
      val = []; draw();
      if (jam) setTimeout(function () { closeModal(); }, 500);
    }
  }
  S.codeHandler = function (k) {
    var up = String(k).toUpperCase();
    if (k === "⌫" || k === "Backspace") val.pop();
    else if (k === "Enter") { submit(); return; }
    else if (keys.indexOf(up) >= 0 && up.length === 1 && val.length < ans.length) { val.push(up); sfx.click(); }
    draw();
    if (val.length === ans.length && k !== "⌫" && k !== "Backspace") setTimeout(submit, 180);
  };
  $("#mb").querySelectorAll(".pad button").forEach(function (b) {
    b.addEventListener("click", function () { if (S.codeHandler) S.codeHandler(b.getAttribute("data-k")); });
  });
}

function wheelsModal(o) {
  if (checkJam(o.title, o.id || o.title)) return;
  var idx = o.options.map(function () { return 0; });
  var html = "<p>" + esc(o.intro) + "</p><div class=\"wheels\">" + o.options.map(function (opts, i) {
    return "<div class=\"wheel\"><button data-w=\"" + i + "\" data-d=\"-1\" aria-label=\"Previous\">▲</button><div class=\"wv\" id=\"wv" + i + "\"></div><button data-w=\"" + i + "\" data-d=\"1\" aria-label=\"Next\">▼</button></div>";
  }).join("") + "</div>";
  openModal(o.title, html, [{ label: "Step away" }, { label: o.go || "Try it", primary: true, fn: function () { /* replaced below */ } }]);
  var bar = $("#mbtn"), tryBtn = bar.querySelectorAll("button")[1];
  var fresh = tryBtn.cloneNode(true); tryBtn.parentNode.replaceChild(fresh, tryBtn);
  function draw() { o.options.forEach(function (opts, i) { $("#wv" + i).textContent = opts[idx[i]]; }); }
  draw();
  $$(".wheel button", $("#mb")).forEach(function (b) {
    b.addEventListener("click", function () {
      var i = +b.getAttribute("data-w"), d = +b.getAttribute("data-d"), n = o.options[i].length;
      idx[i] = (idx[i] + d + n) % n; sfx.click(); draw();
    });
  });
  fresh.addEventListener("click", function () {
    var ok = o.options.every(function (opts, i) { return String(opts[idx[i]]) === String(o.answer[i]); });
    if (ok) { closeModal(); o.onOk(); }
    else {
      var jam = wrong(o.id || o.title); var w = $(".wheels"); if (w) { w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); }
      if (jam) setTimeout(closeModal, 500);
    }
  });
}

function togglesModal(o) {
  if (checkJam(o.title, o.id || o.title)) return;
  var st = o.labels.map(function () { return false; });
  var html = "<p>" + esc(o.intro) + "</p><div class=\"toggles\">" + o.labels.map(function (l, i) {
    return "<button class=\"tg\" data-t=\"" + i + "\" aria-pressed=\"false\"><span class=\"knob\"></span><b>" + esc(l) + "</b><em>" + esc((o.states || ["CLOSED", "OPEN"])[0]) + "</em></button>";
  }).join("") + "</div>";
  openModal(o.title, html, [{ label: "Step away" }, { label: o.go || "Open the valves", primary: true }]);
  var bar = $("#mbtn"), tryBtn = bar.querySelectorAll("button")[1];
  var fresh = tryBtn.cloneNode(true); tryBtn.parentNode.replaceChild(fresh, tryBtn);
  $$(".tg", $("#mb")).forEach(function (b) {
    b.addEventListener("click", function () {
      var i = +b.getAttribute("data-t"); st[i] = !st[i]; sfx.click();
      b.setAttribute("aria-pressed", String(st[i])); b.querySelector("em").textContent = (o.states || ["CLOSED", "OPEN"])[st[i] ? 1 : 0];
    });
  });
  fresh.addEventListener("click", function () {
    var ok = st.every(function (v, i) { return v === o.answer[i]; });
    if (ok) { closeModal(); o.onOk(); }
    else {
      var jam = wrong(o.id || o.title); var w = $(".toggles"); if (w) { w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); }
      if (jam) setTimeout(closeModal, 500);
    }
  });
}

function choiceModal(o) {
  if (checkJam(o.title, o.id || o.title)) return;
  var html = "<p class=\"riddle\"></p><div class=\"choices\">" + o.options.map(function (t, i) { return "<button class=\"ch\" data-c=\"" + i + "\">" + esc(t) + "</button>"; }).join("") + "</div>";
  openModal(o.title, html, [{ label: "Step away" }]);
  $("#mb .riddle").textContent = o.intro;
  $$(".ch", $("#mb")).forEach(function (b) {
    b.addEventListener("click", function () {
      var i = +b.getAttribute("data-c");
      if (i === o.answer) { closeModal(); o.onOk(); }
      else {
        var jam = wrong(o.id || o.title); b.disabled = true; b.classList.add("bad");
        if (jam) setTimeout(closeModal, 500);
      }
    });
  });
}

function quantModal(o) {
  if (checkJam(o.title, o.id || o.title)) return;
  var q = o.rows.map(function () { return 0; });
  var html = "<p>" + esc(o.intro) + "</p><div class=\"quants\">" + o.rows.map(function (r, i) {
    return "<div class=\"qrow\"><span class=\"qi\">" + r.icon + "</span><b>" + esc(r.label) + "</b><button data-q=\"" + i + "\" data-d=\"-1\" aria-label=\"Less " + esc(r.label) + "\">−</button><em id=\"qv" + i + "\">0</em><button data-q=\"" + i + "\" data-d=\"1\" aria-label=\"More " + esc(r.label) + "\">+</button></div>";
  }).join("") + "</div>";
  openModal(o.title, html, [{ label: "Step away" }, { label: o.go || "Brew", primary: true }]);
  var bar = $("#mbtn"), tryBtn = bar.querySelectorAll("button")[1];
  var fresh = tryBtn.cloneNode(true); tryBtn.parentNode.replaceChild(fresh, tryBtn);
  $$(".qrow button", $("#mb")).forEach(function (b) {
    b.addEventListener("click", function () {
      var i = +b.getAttribute("data-q"), d = +b.getAttribute("data-d");
      q[i] = Math.max(0, Math.min(6, q[i] + d)); $("#qv" + i).textContent = q[i]; sfx.click();
    });
  });
  fresh.addEventListener("click", function () {
    var ok = q.every(function (v, i) { return v === o.answer[i]; });
    if (ok) { closeModal(); o.onOk(); }
    else {
      var jam = wrong(o.id || o.title); var w = $(".quants"); if (w) { w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); }
      q = q.map(function () { return 0; }); o.rows.forEach(function (r, i) { $("#qv" + i).textContent = 0; });
      if (jam) setTimeout(closeModal, 500);
    }
  });
}

/* tap-in-order puzzle (books, bottles, lanterns...) */
function sequence(name, order, pickedId, o) {
  if (jamLeft(name)) { examine(o.title || "Jammed", "Jammed! Try again in " + jamLeft(name) + " seconds."); return; }
  var sq = S.seq[name] = S.seq[name] || [], want = order[sq.length];
  if (pickedId === want) {
    sq.push(pickedId); sfx.good(); sfx.buzz(20);
    if (o.onPick) o.onPick(pickedId, sq.length);
    if (sq.length === order.length) o.onDone(); else say(null, o.okLine || "That's right. Keep going!");
  } else {
    var jam = wrong(name); S.seq[name] = [];
    if (o.onReset) o.onReset();
    say(null, o.resetLine || DB.pick(DB.LINES.wrong));
    if (jam) say("jam");
  }
}

/* ---------- the API scenes talk to ---------- */
function sceneEl(id) { return document.querySelector("#scene [id=\"" + id + "\"]"); }
var G = {
  get S() { return S; },
  flag: function (k) { return !!S.f[k]; },
  set: function (k, v) { S.f[k] = (v === undefined ? true : v); renderInv(); },
  held: function () { return S.held; },
  has: function (id) { return S.inv.indexOf(id) >= 0; },
  done: function (id) { return !!S.done[id]; },
  say: say, examine: examine, note: addNote, give: giveItem, take: takeItem, loot: lootModal, modal: openModal, close: closeModal,
  code: codeModal, wheels: wheelsModal, toggles: togglesModal, choice: choiceModal, quant: quantModal, sequence: sequence,
  clear: clearRound, wrong: wrong, wrongTool: wrongTool, cheer: cheer, toast: toast, renderInv: renderInv,
  svg: function (id) { return sceneEl(id); },
  /* scene art is looked up inside the scene only, so an id in the art can never hit the app's own UI */
  show: function (id) { var e = sceneEl(id); if (e) e.removeAttribute("display"); },
  hide: function (id) { var e = sceneEl(id); if (e) e.setAttribute("display", "none"); },
  attr: function (id, k, v) { var e = sceneEl(id) || $("#" + id); if (e) e.setAttribute(k, v); },
  shake: function (sel) { var g = $(sel); if (g) { g.classList.remove("shake"); void g.offsetWidth; g.classList.add("shake"); } },
  need: function (flag, msg, title) { if (S.f[flag]) return true; examine(title || "Out of reach", msg); return false; },
  tone: function (i) { sfx.note(i); },
  uvMove: null
};

/* ---------- inventory + hotspot handling ---------- */
function slotClick(id) {
  if (S.phase !== "play") return;
  touch(); sfx.click();
  if (S.held && S.held !== id) {
    var pair = [S.held, id].sort().join("+"), fn = S.sc.combos && S.sc.combos[pair];
    if (fn) { fn(G); return; }
    S.held = id; renderInv(); return;                            // not a combo: just pick up the other item
  }
  S.held = (S.held === id) ? null : id; renderInv();
}

function act(id) {
  if (S.phase !== "play") return;
  touch();
  if (id.indexOf("secret:") === 0) return findSecret(id.slice(7));
  var fn = S.sc.on[id] || S.sc.on[id.split(":")[0] + ":*"]; if (fn) fn(G, S.held, id);
}

function findSecret(sid) {
  var m = DB.meta.get(), key = S.sc.id + ":" + sid, sec = S.sc.secrets.filter(function (s) { return s.id === sid; })[0];
  if (m.golden[key]) return;
  m.golden[key] = DB.meta.today(); m.bolts += DB.COSTS.collectBolt; S.goldenNow.push(sid);
  DB.meta.commit();
  var el = document.querySelector("[data-hs=\"secret:" + sid + "\"]"); if (el) el.setAttribute("display", "none");
  sfx.reveal("rare"); sfx.buzz(40);
  var n = DB.meta.goldenCount(S.sc.id), tot = S.sc.secrets.length;
  openModal("✨ Golden Bolt found!", "<p>" + esc(sec.text) + "</p><div class=\"loot\"><span>🔩</span><div><b>Golden Bolt " + n + " / " + tot + "</b><br>+" + DB.COSTS.collectBolt + " Bolts" + (n === tot ? ". Set complete!" : "") + "</div></div>", [{ label: "Sweet", primary: true }]);
  renderBulbs();
}

/* ---------- the Banker: the big risk-or-reward hook ---------- */
function bankerOffer() {
  var share = Math.min(0.9, 0.30 + 0.09 * cleared());
  return Math.round(pot() * S.potMult * share);
}
function bankerCall() {
  if (!S || S.phase !== "play") return;
  S.offers++;
  var offer = bankerOffer(), p = pot(), left = S.sc.rounds.length - cleared();
  sfx.reveal("rare");
  openModal("📞 The Producer is calling",
    "<p>The pot stops draining while you decide. The Producer is offering you cash to walk out <i>right now</i>.</p>" +
    "<div class=\"offer\"><span>Cash-out offer</span><b>" + money(offer) + "</b></div>" +
    "<p class=\"small\">Pot now " + money(p) + " · " + left + " round" + (left === 1 ? "" : "s") + " to go. Escape and you keep what is left of the pot, plus a medal and a case. Take the offer and you get none of those. The pot keeps shrinking while you play.</p>",
    [{ label: "Keep playing" }, { label: "Take " + money(offer), primary: true, fn: function () { S.banked = offer; endRun("bank"); } }],
    { pause: true });
}

/* ---------- hints + boosters ---------- */
function hint(free) {
  if (!S || S.phase !== "play") return;
  touch();
  if (S.noHints && !free) { toast("🎩 Gilt & Co. gagged the host tonight. No hints.", "bad"); sfx.bad(); return; }
  var r = curRound(), hs = typeof r.hints === "function" ? r.hints(G) : { k: "", list: r.hints };
  var hkey = r.id + hs.k, lv = S.hintLv[hkey] || 0;
  S.hintLv[hkey] = Math.min(lv + 1, 2);
  if (free) S.free++;
  else { S.hints++; S.heat = Math.max(0, S.heat - 2); }
  var entry = { round: r.name, lv: lv, text: hs.list[Math.min(lv, hs.list.length - 1)], free: !!free };
  S.hintLog.push(entry);
  sfx.click(); renderHud(); renderHintLog();
  showHint(entry);
}

/* The hint button asks first: a hint costs time and pot, so it never fires by accident. */
function askHint() {
  if (!S || S.phase !== "play") return;
  touch();
  if (S.noHints) { toast("🎩 Gilt & Co. gagged the host tonight. No hints.", "bad"); sfx.bad(); return; }
  var cost = money(S.sc.hintCost);
  var btns = [{ label: "No, keep going" }, { label: "Yes, use a hint", primary: true, fn: function () { hint(false); } }];
  if (S.hintLog.length) btns.splice(1, 0, { label: "Review hints (free)", fn: showHintLog });
  openModal("Want a hint?", hostRow("<p style=\"margin:0 0 6px\"><b>A hint costs " + cost + "</b> off your pot, and cools the crowd. Each hint on the same puzzle is more specific than the last.</p>" +
    "<p style=\"margin:0\">The pot stops draining while you decide.</p>"), btns, { pause: true });
}
function hintListHtml(skipLast) {
  var items = S.hintLog.slice(0, skipLast ? -1 : undefined).map(function (h, i) {
    return "<li><b>" + esc(h.round) + "</b> · hint " + (h.lv + 1) + (h.free ? " · free" : "") + "<br>" + esc(h.text) + "</li>";
  }).reverse();
  return items.length ? "<ul class=\"hlist\">" + items.join("") + "</ul>" : "";
}
function showHint(e) {
  var pips = [0, 1, 2].map(function (i) { return "<i class=\"" + (i <= e.lv ? "on" : "") + "\"></i>"; }).join("");
  var older = hintListHtml(true);
  openModal("Milo's hint", hostRow("<div class=\"hpips\" aria-label=\"Hint " + (e.lv + 1) + " of 3\">" + pips + "<span>" + esc(e.round) + " · hint " + (e.lv + 1) + " of 3</span></div><p class=\"htext\">" + esc(e.text) + "</p>") +
    (older ? "<details class=\"hold\"><summary>Earlier hints (" + (S.hintLog.length - 1) + ")</summary>" + older + "</details>" : ""),
    [{ label: "Got it", primary: true }], { pause: true });
}
function showHintLog() {
  openModal("Hints so far", S.hintLog.length ? hintListHtml(false) : "<p class=\"small\">No hints taken yet.</p>", [{ label: "Close", primary: true }], { pause: true });
}
function renderHintLog() {
  var card = $("#hintCard"), ul = $("#hintLog"); if (!card) return;
  card.hidden = S.hintLog.length === 0; ul.innerHTML = "";
  S.hintLog.slice().reverse().forEach(function (h) {
    var li = document.createElement("li"); li.innerHTML = "<b></b><span class=\"t\"></span>";
    li.firstChild.textContent = h.round + " · hint " + (h.lv + 1) + (h.free ? " · free" : ""); li.lastChild.textContent = h.text; ul.appendChild(li);
  });
}

function openBag() {
  if (!S || S.phase !== "play") return;
  var b = DB.meta.get().boosters, ids = ["eagle", "net", "minute", "whisper"];
  var html = "<p>Boosters are lifelines, but using one marks the run <b>Assisted</b>, which caps your medal at Silver. You hold up to " + DB.BOOSTER_CAP + " of each.</p><div class=\"bag\">" +
    ids.map(function (id) {
      var d = DB.BOOSTERS[id], n = b[id] || 0, dis = (n < 1 || (id === "whisper" && S.noHints));
      return "<button class=\"bagrow\" data-b=\"" + id + "\"" + (dis ? " disabled" : "") + "><span class=\"qi\">" + d.icon + "</span><span><b>" + d.name + "</b><small>" + d.desc + "</small></span><em>×" + n + "</em></button>";
    }).join("") + "</div>";
  openModal("Booster bag", html, [{ label: "Close" }]);
  $$(".bagrow", $("#mb")).forEach(function (btn) { btn.addEventListener("click", function () { useBooster(btn.getAttribute("data-b")); }); });
}
function useBooster(id) {
  if (!DB.meta.useBooster(id)) return;
  closeModal(); S.assisted = true; S.boosts.push(id); sfx.good();
  if (id === "eagle") { S.eagleUntil = Date.now() + 8000; $("#room").classList.add("eagle"); setTimeout(function () { $("#room").classList.remove("eagle"); }, 8000); toast("👁️ Eagle Eye: everything tappable is glowing", "good"); }
  else if (id === "net") { S.net = true; toast("🕸️ Safety Net armed: your next miss is free", "good"); }
  else if (id === "minute") { S.freezeMs += 60000; toast("🧊 Pot frozen for 60 seconds", "good"); }
  else if (id === "whisper") { hint(true); }
  renderHud();
}

/* ---------- start / end ---------- */
function buildRoom() {
  var sc = S.sc, inner = $("#roominner"), m = DB.meta.get();
  var secrets = sc.secrets.map(function (s) {
    if (m.golden[sc.id + ":" + s.id]) return "";
    return "<g class=\"glint\" data-hs=\"secret:" + s.id + "\" tabindex=\"0\" role=\"button\" data-label=\"Something glints\" aria-label=\"Something glints\"><circle cx=\"" + s.x + "\" cy=\"" + s.y + "\" r=\"18\" fill=\"transparent\"/><path class=\"gs\" transform=\"translate(" + s.x + "," + s.y + ")\" d=\"M0-9L2.5-2.5L9 0L2.5 2.5L0 9L-2.5 2.5L-9 0L-2.5-2.5Z\" fill=\"#ffd447\"/></g>";
  }).join("");
  var svg = sc.svg.replace(/<\/svg>\s*$/, secrets + "</svg>");
  inner.innerHTML = svg + "<div class=\"uv\" id=\"uv\"></div>";
  inner.style.minWidth = Math.max(520, Math.round(sc.W * 0.7)) + "px";
  $("#room").style.setProperty("--uvc", sc.revealColor || "20,0,60");
  $("#room").scrollLeft = 0;
}

function startRun(scId, contractId, ticket) {
  var sc = DB.sceneById(scId), contract = DB.CONTRACTS.filter(function (c) { return c.id === contractId; })[0] || DB.CONTRACTS[0];
  var m = DB.meta.get();
  if (contract.stake) { if (!DB.meta.spend(contract.stake)) return false; }
  if (ticket) { if (!DB.meta.useBooster("ticket")) ticket = false; }
  if (S) clearTimeout(S.hostT);                                  // the last run's host-line timer must not hide this run's lines
  S = freshRun(sc, contract, ticket);
  var ep = DB.meta.ep(sc.id); ep.plays++; m.stats.runs++; DB.meta.commit();
  S.spotlight = DB.meta.spotlightAvailable(sc.id);
  DB.audio.ensure();
  document.body.setAttribute("data-scene", sc.id);
  $("#sceneTitle").textContent = sc.title;
  buildRoom();
  if (sc.init) sc.init(G);
  $("#roomLabel").setAttribute("aria-label", sc.title);
  curTab = "room"; setTab("room");
  $("#notesBadge").hidden = true;
  $("#modal").hidden = true;
  ["#lobby", "#contract", "#end", "#crateScreen", "#collection", "#rules", "#board", "#cine"].forEach(function (s) { $(s).hidden = true; });
  $("#game").hidden = false; $("#hostsay").hidden = true; $("#phone").setAttribute("data-lvl", sc.num);
  renderBulbs(); renderInv(); renderNotes(); renderHintLog(); renderHud();
  say("start"); sfx.good();
  return true;
}

function setTab(t) {
  curTab = t;
  $$(".nav button").forEach(function (x) { var on = x.getAttribute("data-tab") === t; x.classList.toggle("on", on); x.setAttribute("aria-current", on ? "page" : "false"); });
  $$(".page").forEach(function (p) { p.classList.toggle("active", p.id === "page-" + t); });
  if (t === "notes") $("#notesBadge").hidden = true;
}

function medalFor(win) {
  if (!win || pot() <= 0) return "none";                     // an empty pot still finishes, but earns no medal
  var frac = pot() / DB.POT_START, m = frac > 0.5 ? "gold" : frac > 0.25 ? "silver" : "bronze";
  if (m === "gold" && S.hints === 0 && S.wrong === 0 && !S.assisted) m = "platinum";
  if (S.assisted && DB.MEDALS[m].rank > 2) m = "silver";
  return m;
}

/* Pay out everything for the run and describe it for the results screen. */
function settle(outcome) {
  var sc = S.sc, m = DB.meta.get(), ep = DB.meta.ep(sc.id), win = outcome === "win", bank = outcome === "bank";
  var medal = medalFor(win), md = DB.MEDALS[medal];
  var prize = win ? Math.round(pot() * S.potMult) : bank ? S.banked : 0, f = EP_REWARD[sc.num - 1] || 1;
  var zero = win && prize === 0;                                  // finished with an empty pot: counts as a clear, scores nothing
  var bolts = win ? Math.round(prize / 400 * f) + md.bolts : bank ? Math.round(prize / 600 * f) : 0;
  var fame = win ? Math.floor(prize / 600 * f) + md.fame : bank ? Math.floor(prize / 1200 * f) : 0;
  var crates = 0, lines = [], firstClear = win && ep.escapes === 0;
  if (S.spotlight && win && !zero) { lines.push({ icon: DB.icon("spot"), text: "Today's puzzle: Bolts doubled", v: "×2" }); bolts *= 2; fame += 25; m.spotlightDone = DB.meta.today(); }
  if (win) {
    crates = zero ? 0 : 1; if (md.rank >= 3) crates++; if (md.rank >= 4) crates++; if (firstClear && !zero) crates++;
    ep.escapes++; m.stats.escapes++;
    if (prize > ep.best) ep.best = prize;
    var used = elapsed(); if (!ep.fastest || used < ep.fastest) ep.fastest = used;
    if (md.rank > DB.MEDALS[ep.medal].rank) ep.medal = medal;
    if (DB.meta.goldenCount(sc.id) === sc.secrets.length && md.rank >= 3 && !ep.directors) { ep.directors = true; crates++; lines.push({ icon: "🎬", text: "Director's Cut: every Golden Bolt + Gold or better", v: "+1 case" }); }
  } else if (bank) m.stats.banked++;
  if (S.contract.stake) {
    if (win && md.rank >= 2) { bolts += S.contract.stake * 3; lines.push({ icon: "🎲", text: "Bonus Challenge paid off", v: "+" + S.contract.stake * 3 }); }
    else lines.push({ icon: "🎲", text: "Bonus Challenge: entry lost", v: "−" + S.contract.stake });
  }
  var daily = null, tp = DB.puzzle.today();
  if (win && sc.id === tp.ep) { daily = DB.meta.recordPuzzle(tp.date, { prize: prize, medal: medal, used: elapsed(), ep: sc.id }); daily.number = tp.number; }
  m.bolts += bolts; m.crates += crates;
  var ups = DB.meta.addFame(fame);
  DB.meta.commit();
  return { outcome: outcome, medal: medal, prize: prize, bolts: bolts, fame: fame, crates: crates, ups: ups, lines: lines, firstClear: firstClear,
    used: elapsed(), zero: zero, daily: daily, potLeft: pot(), hints: S.hints, wrong: S.wrong, free: S.free, cleared: cleared(), total: sc.rounds.length,
    maxHeat: S.maxHeat, golden: S.goldenNow.length, assisted: S.assisted, left: S.sc.rounds.length - cleared(), sc: sc, offers: S.offers };
}

function endRun(outcome) {
  if (!S || S.phase === "over") return;
  S.phase = "over";
  var win = outcome === "win";
  renderHud();
  if (win) { sfx.win(); sfx.buzz([60, 40, 120]); } else if (outcome === "lose") sfx.lose(); else sfx.good();
  say(win ? "win" : outcome === "bank" ? "bank" : "lose");
  if (win && pot() === 0) say(null, "You made it out with an empty pot, " + S.name + ". Technically still an escape!");
  var res = settle(outcome); res.host = S.lastHost || "";
  setTimeout(function () {
    $("#modal").hidden = true;
    S.pause = 0; DB.ui.showEnd(res);
  }, win ? 900 : 600);
}

/* ---------- loop ---------- */
setInterval(function () {
  if (!S || S.phase !== "play") return;
  var now = Date.now(), dt = now - S.last; S.last = now;
  if (S.pause > 0 || document.hidden) return;
  dt = Math.min(dt, 1000);
  S.playMs += dt;
  if (S.freezeMs > 0) S.freezeMs = Math.max(0, S.freezeMs - dt); else S.drain += dt * drainPerMs();
  var frac = pot() / DB.POT_START;
  [[0.5, "potHalf"], [0.25, "potQuarter"], [0.1, "potTenth"], [0, "potEmpty"]].forEach(function (m) {
    if (frac <= m[0] && !S.said[m[1]]) { S.said[m[1]] = 1; say(m[1]); }
  });
  if (now - S.lastAct > 50000) { S.lastAct = now; say("idle"); }
  renderHud();
}, 250);

document.addEventListener("visibilitychange", function () { if (S && !document.hidden) S.last = Date.now(); });

/* ---------- wiring (called once by main.js) ---------- */
function wire() {
  var room = $("#room"), tip = $("#tip"), uv = $("#uv");
  function moveUV(e) {
    var u = $(".uv", room); if (!u) return; var r = u.getBoundingClientRect();
    u.style.setProperty("--x", (e.clientX - r.left) + "px"); u.style.setProperty("--y", (e.clientY - r.top) + "px");
  }
  room.addEventListener("click", function (e) {
    if (!S) return;
    var t = e.target.closest && e.target.closest("[data-hs]"); if (!t) return;
    e.stopPropagation(); act(t.getAttribute("data-hs"));
  });
  room.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var t = e.target.closest && e.target.closest("[data-hs]"); if (!t) return;
    e.preventDefault(); act(t.getAttribute("data-hs"));
  });
  room.addEventListener("pointermove", function (e) {
    moveUV(e);
    var t = e.target.closest ? e.target.closest("[data-label]") : null;
    if (t && S && S.phase === "play" && e.pointerType === "mouse") {
      var lab = t.getAttribute("data-label"); if (S.sc.label) lab = S.sc.label(t.getAttribute("data-hs"), lab, G) || lab;
      tip.textContent = lab; tip.hidden = false; tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px";
    } else tip.hidden = true;
  });
  room.addEventListener("pointerleave", function () { tip.hidden = true; });
  room.addEventListener("pointerdown", moveUV);
  $("#panL").addEventListener("click", function () { room.scrollBy({ left: -280, behavior: "smooth" }); sfx.click(); });
  $("#panR").addEventListener("click", function () { room.scrollBy({ left: 280, behavior: "smooth" }); sfx.click(); });
  room.addEventListener("scroll", function () {
    var max = room.scrollWidth - room.clientWidth;
    $("#panL").classList.toggle("dim", room.scrollLeft < 8); $("#panR").classList.toggle("dim", room.scrollLeft > max - 8);
  });

  $("#hintBtn").addEventListener("click", askHint);
  $("#bagBtn").addEventListener("click", openBag);
  $("#menuBtn").addEventListener("click", function () {
    if (!S || S.phase !== "play") return;
    var muted = DB.meta.get().muted;
    openModal("Paused", "<p>The clock is stopped. The host is chewing on a croissant.</p>", [
      { label: "Resume", primary: true },
      { label: muted ? "🔇 Sound: off" : "🔊 Sound: on", fn: function () { var m = DB.meta.get(); m.muted = !m.muted; DB.meta.commit(); if (!m.muted) { sfx.ensure(); sfx.click(); } toast(m.muted ? "🔇 Sound off" : "🔊 Sound on", ""); } },
      { label: "Rules", fn: function () { DB.ui.showRules(true); } },
      { label: "Quit puzzle", fn: function () { quit(); } }], { pause: true });
  });
  $$(".nav button").forEach(function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); sfx.click(); }); });
  document.addEventListener("keydown", function (e) {
    if (!S || $("#modal").hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (S.codeHandler) {
      if (/^[a-zA-Z0-9]$/.test(e.key) || e.key === "Backspace" || e.key === "Enter") {
        if (e.key === "Enter" && document.activeElement && document.activeElement.tagName === "BUTTON") return;
        e.preventDefault(); S.codeHandler(e.key);
      }
    }
  });
}

function quit() {
  if (!S) return;
  S.phase = "over"; S.pause = 0; $("#modal").hidden = true;
  $("#game").hidden = true; DB.ui.showLobby();
}

DB.engine = {
  start: startRun, wire: wire, setTab: setTab,
  state: function () { return S; }, api: G, quit: quit,
  _hint: hint, _askHint: askHint, _pot: pot, _drainPerMs: drainPerMs, _banker: bankerCall
};
})();
