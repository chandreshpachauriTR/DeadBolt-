/* Deadbolt UI: lobby, sponsor contract, crates, collection, rules and the results screen. */
(function () {
"use strict";
var DB = window.DB, $ = DB.$, $$ = DB.$$, esc = DB.esc, money = DB.money, fmt = DB.fmt, sfx = DB.audio;
var SCREENS = ["#lobby", "#contract", "#rules", "#crateScreen", "#collection", "#board", "#end"];
var RARITY_NAME = { common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic", legendary: "Legendary" };
var deferredInstall = null;

function show(id, keepGame) {
  SCREENS.forEach(function (s) { $(s).hidden = (s !== id); });
  if (!keepGame) $("#game").hidden = true;
  var el = $(id); if (el) el.scrollTop = 0;
}
function uiModal(title, html, btns) {
  $("#umt").textContent = title; $("#umb").innerHTML = html;
  var bar = $("#umbtn"); bar.innerHTML = "";
  (btns || [{ label: "Close" }]).forEach(function (b) {
    var e = document.createElement("button"); e.className = "btn" + (b.primary ? " primary" : ""); e.textContent = b.label;
    if (b.disabled) e.disabled = true;
    e.addEventListener("click", function () { $("#umodal").hidden = true; if (b.fn) b.fn(); });
    bar.appendChild(e);
  });
  $("#umodal").hidden = false;
  var f = bar.querySelector("button:not([disabled])"); if (f) f.focus();
}
function stars(n) { var s = ""; for (var i = 0; i < 4; i++) s += i < n ? "★" : "<s>★</s>"; return "<span class=\"stars\" aria-label=\"Difficulty " + n + " of 4\">" + s + "</span>"; }
var DIFF = [null, ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["finale", "Finale"]];
function diffChip(sc) { var d = DIFF[sc.stars] || DIFF[1]; return "<span class=\"dchip " + d[0] + "\">" + d[1] + "</span>"; }
function thumbImg(sc) { return "<img src=\"img/thumb-" + sc.id + ".jpg\" alt=\"\" width=\"720\" height=\"300\" decoding=\"async\">"; }
function boltsPill() { return "<div class=\"wallet\" aria-label=\"Bolts\">🔩 <span>" + DB.meta.get().bolts.toLocaleString("en-US") + "</span></div>"; }

/* ============================ TODAY'S PUZZLE ============================ */
function nextInText() {
  var s = Math.max(0, Math.floor(DB.puzzle.msToNext() / 1000)), p = function (n) { return (n < 10 ? "0" : "") + n; };
  return "New puzzle in " + p(Math.floor(s / 3600)) + ":" + p(Math.floor(s / 60) % 60) + ":" + p(s % 60);
}
function resultLine(r) {
  var md = DB.MEDALS[r.medal];
  return "✅ Solved · " + (r.medal !== "none" ? md.icon + " " + md.name + " · " : "") + money(r.prize) + " · ⏱ " + fmt(r.used);
}
var lobbyDate = null;
function todayCard() {
  var tp = DB.puzzle.today(), sc = DB.sceneById(tp.ep), solved = DB.meta.puzzleSolved(tp.date), st = DB.meta.puzzleStreak(), best = DB.meta.get().puzzle.best;
  lobbyDate = tp.date;
  return "<article class=\"lcard today\"><div class=\"thumb\">" + thumbImg(sc) + "<span class=\"badge\">PUZZLE #" + tp.number + "</span><span class=\"tbadge\">TODAY</span>" +
    (DB.meta.spotlightAvailable(sc.id) ? "<span class=\"spot\">" + DB.icon("spot") + " 2× BOLTS ON YOUR FIRST CLEAR</span>" : "") + "</div>" +
    "<div class=\"lbody\"><div class=\"lhead\"><h3>" + esc(sc.title) + "</h3>" + diffChip(sc) + "</div><div class=\"tag\">" + esc(sc.tagline) + "</div>" +
    "<div class=\"streakrow\"><span class=\"flame" + (st ? " on" : "") + "\">🔥 " + st + "-day streak</span><span>Best " + best + "</span><span id=\"nextIn\">" + nextInText() + "</span></div>" +
    (solved ? "<p class=\"solved\">" + resultLine(solved) + "</p>" : "<p>" + esc(sc.blurb) + "</p>") +
    "<div class=\"meta\"><span>💰 " + money(DB.POT_START) + " pot</span><span>🔑 " + sc.rounds.length + " rounds</span><span>⏱ Empties in " + fmt(sc.drainSecs) + "</span></div>" +
    "<button class=\"btn primary wide\" data-play=\"" + sc.id + "\">" + (solved ? "Play again for a better score" : "Play today's puzzle") + "</button></div></article>";
}
setInterval(function () {
  var n = $("#nextIn"); if (!n || $("#lobby").hidden) return;
  if (DB.meta.today() !== lobbyDate) { showLobby(); return; }       // it is a new day: swap in the new puzzle
  n.textContent = nextInText();
}, 1000);

function shareResult(res) {
  var text = DB.puzzle.shareText(res), pre = "<pre class=\"sharepre\"></pre>";
  function show(title, lead) { uiModal(title, "<p>" + lead + "</p>" + pre, [{ label: "Done", primary: true }]); $(".sharepre", $("#umb")).textContent = text; }
  if (navigator.share) { navigator.share({ text: text }).catch(function () { /* cancelled */ }); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { show("Copied!", "Paste it into any chat."); }, function () { show("Copy your result", "Select and copy this."); });
  else show("Copy your result", "Select and copy this.");
}

/* ============================ LOBBY ============================ */
function showLobby() {
  var m = DB.meta.get(), li = DB.meta.levelInfo(), d = DB.meta.dailyStatus(), spot = DB.meta.spotlightId();
  $("#phone").removeAttribute("data-lvl");
  var h = "<div class=\"page-in\">" +
    "<div class=\"topbar\"><div class=\"hero\"><h1 class=\"logo\">DEADBOLT</h1><p>A new escape-room puzzle every day. Finish it before the pot melts.</p></div><span class=\"grow\"></span>" + boltsPill() + "</div>";

  /* profile + fame */
  h += "<div class=\"card profile\"><div class=\"row\"><div class=\"avatar\">" + esc((m.name || "C").charAt(0).toUpperCase()) + "</div>" +
    "<div style=\"flex:1;min-width:0\"><input type=\"text\" id=\"nameIn\" maxlength=\"18\" value=\"" + esc(m.name) + "\" aria-label=\"Contestant name\" autocomplete=\"off\"></div></div>" +
    "<div class=\"fameline\"><b>" + esc(li.title) + "</b><span>" + (li.next ? li.toNext + " Fame to " + esc(li.next) : "Top of the bill!") + "</span></div>" +
    "<div class=\"fame\"><i style=\"width:" + Math.round(li.pct * 100) + "%\"></i></div></div>";

  /* daily green room: the streak hook */
  h += dailyCard(d);

  /* today's puzzle, then the archive */
  h += todayCard();
  var tpEp = DB.puzzle.today().ep;
  h += "<h3 style=\"margin:18px 2px 2px;font-weight:500\">Archive</h3><p class=\"empty\" style=\"margin:0 2px 10px\">Practice any earlier puzzle. Only today's puzzle counts for your daily streak.</p>";
  DB.scenes.filter(function (sc) { return sc.id !== tpEp; }).forEach(function (sc) {
    var ep = DB.meta.ep(sc.id), open = DB.meta.unlocked(sc), gn = DB.meta.goldenCount(sc.id), md = DB.MEDALS[ep.medal];
    h += "<article class=\"lcard" + (open ? "" : " locked") + "\"><div class=\"thumb\">" + thumbImg(sc) + "<span class=\"badge\">EPISODE " + sc.num + "</span>" +
      (open ? "" : "<span class=\"lock\" aria-hidden=\"true\">🔒</span>") + "</div>" +
      "<div class=\"lbody\"><div class=\"lhead\"><h3>" + esc(sc.title) + "</h3>" + diffChip(sc) + "</div><div class=\"tag\">" + esc(sc.tagline) + "</div>" +
      "<p>" + esc(sc.blurb) + "</p>" +
      "<div class=\"meta\"><span>💰 " + money(DB.POT_START) + " pot</span><span>🔑 " + sc.rounds.length + " rounds</span><span>⏱ Empties in " + fmt(sc.drainSecs) + "</span>" +
      "<span>🔩 " + gn + "/" + sc.secrets.length + " Golden Bolts</span>" +
      (ep.escapes ? "<span>" + md.icon + " " + md.name + "</span><span>Best " + money(ep.best) + "</span>" : "") + "</div>" +
      (open ? "<button class=\"btn primary wide\" data-play=\"" + sc.id + "\">" + (ep.escapes ? "Play again" : ep.plays ? "Try again" : "Play") + "</button>"
            : "<div class=\"lockmsg\">🔒 Escape episode " + (sc.num - 1) + " to unlock</div>") +
      "</div></article>";
  });

  /* actions */
  h += "<div class=\"actions\">" +
    "<button class=\"act\" data-go=\"crates\"><span>📦</span><div>Prop crates<small>" + m.crates + " to open</small></div>" + (m.crates ? "<i class=\"dot\">" + m.crates + "</i>" : "") + "</button>" +
    "<button class=\"act\" data-go=\"collection\"><span>🏆</span><div>Collection<small>" + DB.meta.propCount() + "/" + DB.PROPS.length + " props</small></div></button>" +
    "<button class=\"act\" data-go=\"board\"><span>🌍</span><div>Leaderboards<small>Best escapes worldwide</small></div></button>" +
    "<button class=\"act\" data-go=\"account\"><span>" + cloudIcon() + "</span><div>Cloud save<small>" + cloudText() + "</small></div></button>" +
    "<button class=\"act\" data-go=\"rules\"><span>📖</span><div>Show rules<small>How it all works</small></div></button>" +
    "<button class=\"act\" data-go=\"sound\"><span id=\"soundIc\">" + (m.muted ? "🔇" : "🔊") + "</span><div>Sound<small>" + (m.muted ? "Off" : "On") + "</small></div></button></div>";
  if (deferredInstall) h += "<button class=\"btn primary wide\" id=\"installBtn\">📲 Install Deadbolt on this device</button>";
  h += "<p class=\"empty\" style=\"text-align:center;margin-top:18px\">" + (DB.online && DB.online.status() === "synced" ? "☁️ Progress is saved to your player account." : "Progress is saved on this device.") + "</p></div>";

  var el = $("#lobby"); el.innerHTML = h; show("#lobby");
  $("#nameIn").addEventListener("change", function () { m.name = this.value.trim() || "Contestant"; DB.meta.commit(); showLobby(); });
  $$("[data-play]", el).forEach(function (b) { b.addEventListener("click", function () { showContract(b.getAttribute("data-play")); }); });
  $$("[data-go]", el).forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.getAttribute("data-go");
      if (g === "crates") showCrates(); else if (g === "collection") showCollection(); else if (g === "rules") showRules(false);
      else if (g === "board") showBoard(null, false); else if (g === "account") showBoard(null, true);
      else { m.muted = !m.muted; DB.meta.commit(); sfx.ensure(); sfx.click(); showLobby(); }
    });
  });
  $$("[data-daily]", el).forEach(function (b) { b.addEventListener("click", function () { claimDaily(b.getAttribute("data-daily") === "save"); }); });
  var ib = $("#installBtn"); if (ib) ib.addEventListener("click", function () { deferredInstall.prompt(); deferredInstall = null; showLobby(); });
}

function dailyCard(d) {
  var done = d.state === "claimed" ? ((d.streak - 1) % 7) + 1 : d.streak % 7;
  var nowIdx = d.state === "claimed" ? -1 : done;
  var h = "<div class=\"card daily\"><h3>📺 Daily Green Room <small>" + (d.streak ? "🔥 " + d.streak + "-day streak" : "Start a streak") + "</small></h3><div class=\"days\">";
  DB.DAILY.forEach(function (r, i) {
    var icon = r.kind === "bolts" ? "🔩" : r.kind === "booster" ? "🎁" : r.golden ? "👑" : "📦";
    var cls = "day" + (i < done ? " got" : "") + (i === nowIdx ? " now" : "") + (i === 6 ? " big7" : "");
    h += "<div class=\"" + cls + "\" title=\"" + esc(r.label) + "\">" + icon + "<small>" + (i + 1) + "</small></div>";
  });
  h += "</div>";
  if (d.state === "claimed") {
    var nxt = DB.DAILY[d.streak % 7];
    h += "<p class=\"empty\" style=\"margin:0\">Claimed today. Tomorrow: <b>" + esc(nxt.label) + "</b>. Miss a day and the streak ends, so don't be late.</p>";
  } else if (d.state === "broken1") {
    h += "<p style=\"margin:0 0 10px;font-size:14px\"><b>You missed yesterday.</b> Your " + d.streak + "-day streak is about to end.</p>" +
      "<div style=\"display:flex;gap:8px\"><button class=\"btn primary\" style=\"flex:1\" data-daily=\"save\"" + (DB.meta.get().bolts < DB.COSTS.streakSave ? " disabled" : "") + ">Save it · " + DB.COSTS.streakSave + " 🔩</button><button class=\"btn ghost\" data-daily=\"reset\">Start over</button></div>";
  } else {
    var r = DB.DAILY[done % 7];
    h += (d.lost ? "<p class=\"empty\" style=\"margin:0 0 8px\">Your streak ended. A fresh one starts today.</p>" : "") +
      "<button class=\"btn primary wide pulse\" data-daily=\"claim\">Claim Day " + (done % 7 + 1) + ": " + esc(r.label) + "</button>";
  }
  return h + "</div>";
}

function claimDaily(save) {
  var out = DB.meta.claimDaily(save);
  if (!out) return;
  if (out.error) { uiModal("Not enough Bolts", "<p>Saving the streak costs " + DB.COSTS.streakSave + " Bolts.</p>"); return; }
  sfx.reveal(out.crate ? out.crate.rarity : "rare");
  var body = "<p>Day " + (out.day + 1) + " of 7 · <b>" + out.streak + "-day streak</b></p>", ic = "🎁";
  if (out.reward.kind === "bolts") { ic = "🔩"; body += "<div class=\"loot\"><span>🔩</span><div><b>+" + out.reward.n + " Bolts</b></div></div>"; }
  else if (out.reward.kind === "booster") { var b = DB.BOOSTERS[out.id]; body += "<div class=\"loot\"><span>" + b.icon + "</span><div><b>" + b.name + "</b><br>" + b.desc + "</div></div>"; }
  else if (out.crate) body += "<div class=\"loot\"><span>👑</span><div><b>Golden Crate opened!</b></div></div>" + crateResultHtml(out.crate);
  else body += "<div class=\"loot\"><span>📦</span><div><b>A Prop Crate</b><br>Open it from the lobby.</div></div>";
  if (out.streak % 7 !== 0) body += "<p class=\"small\">Tomorrow: " + esc(DB.DAILY[out.streak % 7].label) + ". Day 7 pays a Golden Crate, guaranteed Epic or better.</p>";
  uiModal("Green Room reward", body, [{ label: "Lovely", primary: true, fn: showLobby }]);
}

/* ============================ CONTRACT ============================ */
function showContract(id) {
  var sc = DB.sceneById(id), m = DB.meta.get(), tickets = m.boosters.ticket || 0, extra = DB.meta.propSlow();
  var chosen = "standard", useTicket = false;
  var el = $("#contract");
  function render() {
    var deal = DB.CONTRACTS.filter(function (c) { return c.id === chosen; })[0];
    var mult = deal.mult * (useTicket ? 1.5 : 1), slow = Math.min(0.5, deal.slow + extra);
    var h = "<div class=\"page-in\"><div class=\"topbar\"><button class=\"back\" id=\"cBack\" aria-label=\"Back to the lobby\">←</button><h2 class=\"grow\" style=\"margin:0;font-size:20px\">Choose your deal</h2>" + boltsPill() + "</div>" +
      /* one slim banner: picture, title, difficulty, and a single line of facts */
      "<article class=\"lcard slim\"><div class=\"thumb short\">" + thumbImg(sc) + "<span class=\"badge\">EPISODE " + sc.num + "</span>" +
      (DB.meta.spotlightAvailable(sc.id) ? "<span class=\"spot\">" + DB.icon("spot") + " 2× BOLTS TODAY</span>" : "") +
      "<div class=\"tover\"><h3>" + esc(sc.title) + "</h3>" + diffChip(sc) + "</div></div>" +
      "<div class=\"meta tight\"><span>💰 " + money(DB.POT_START) + "</span><span>🔑 " + sc.rounds.length + " rounds</span><span>⏳ Empties in " + fmt(Math.round(sc.drainSecs / (1 - slow))) + "</span>" +
      (mult !== 1 ? "<span>payout ×" + mult + "</span>" : "") + (extra ? "<span>🏆 −" + Math.round(extra * 100) + "% drain</span>" : "") + "</div></article>" +
      "<h3 class=\"sec\">Sponsor deal</h3><div class=\"deals\" role=\"radiogroup\" aria-label=\"Sponsor deal\">";
    DB.CONTRACTS.forEach(function (c) {
      var dis = c.stake && m.bolts < c.stake;
      h += "<button class=\"deal\" role=\"radio\" data-deal=\"" + c.id + "\" aria-checked=\"" + (c.id === chosen) + "\"" + (dis ? " disabled" : "") + "><span class=\"ic\">" + c.icon + "</span>" +
        "<span class=\"dn\"><b>" + esc(c.name) + "</b><small>" + esc(c.short) + (dis ? " · you need " + c.stake + " Bolts" : "") + "</small></span><span class=\"rd\" aria-hidden=\"true\"></span></button>";
    });
    h += "</div><div class=\"dealdetail\"><p class=\"pro\">＋ " + esc(deal.pro) + "</p><p class=\"con\">－ " + esc(deal.con) + "</p></div>";
    if (tickets) h += "<button class=\"ticket\" id=\"tix\" role=\"switch\" aria-checked=\"" + useTicket + "\"><span class=\"ic\">🎟️</span><span class=\"dn\"><b>Golden Ticket</b> ×" + tickets + "<small>Payout ×1.5 tonight. Stacks with a deal.</small></span><span class=\"sw\" aria-hidden=\"true\"></span></button>";
    if (!m.seenHow) h += "<details class=\"how\"><summary>How to play</summary><ol class=\"rules-list\"><li>Tap anything in the room to examine it. Swipe sideways, or tap the arrows, to look around.</li><li>Tap an item in your inventory to hold it, then tap where to use it. Hold one item and tap another to combine them.</li><li>Your notebook keeps every clue. Stuck? The bulb in the top bar gives a hint, for a price.</li></ol></details>";
    h += "<div class=\"startbar\"><button class=\"btn primary wide\" id=\"goBtn\">Start the run</button></div></div>";
    el.innerHTML = h;
    $("#cBack").addEventListener("click", showLobby);
    $$("[data-deal]", el).forEach(function (b) { b.addEventListener("click", function () { chosen = b.getAttribute("data-deal"); sfx.click(); render(); }); });
    var t = $("#tix"); if (t) t.addEventListener("click", function () { useTicket = !useTicket; sfx.click(); render(); });
    $("#goBtn").addEventListener("click", function () {
      sfx.ensure();
      var d = DB.CONTRACTS.filter(function (c) { return c.id === chosen; })[0];
      if (d.stake && m.bolts < d.stake) { uiModal("Not enough Bolts", "<p>You can’t cover that stake.</p>"); render(); return; }
      showBriefing(sc, Math.round(sc.drainSecs / (1 - Math.min(0.5, d.slow + extra))), d.mult * (useTicket ? 1.5 : 1), function () {
        m.seenHow = true; DB.meta.commit();
        if (!DB.engine.start(sc.id, chosen, useTicket)) { uiModal("Not enough Bolts", "<p>You can’t cover that stake.</p>"); render(); }
      });
    });
  }
  render(); show("#contract");
}
/* Full-screen case-file briefing: sets the scene, then the clock starts when the player taps Begin. */
var cineTimer = 0;
function showBriefing(sc, drainSecs, mult, begin) {
  var c = $("#cine"), box = $("#cineText"), all = false;
  clearTimeout(cineTimer); box.innerHTML = "";
  var lines = sc.briefing || ["EPISODE " + sc.num, sc.title, sc.intro];
  var els = lines.map(function (t, i) {
    var d = document.createElement("div"); d.className = i === 0 ? "ck" : i === 1 ? "ct" : "cl"; d.textContent = t; box.appendChild(d); return d;
  });
  var meta = document.createElement("div"); meta.className = "cmeta";
  meta.innerHTML = "<span>💰 " + money(DB.POT_START) + " pot</span><span>🔑 " + sc.rounds.length + " locks</span><span>⏱ No time limit</span><span>⏳ Empties in " + fmt(drainSecs) + "</span>";
  box.appendChild(meta); els.push(meta);
  $("#cineBtn").hidden = true; $("#cineBack").hidden = true; $("#cineHint").hidden = false;
  c.hidden = false;
  var i = 0, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function finish() {
    all = true; clearTimeout(cineTimer);
    els.forEach(function (e) { e.classList.add("in"); });
    $("#cineBtn").hidden = false; $("#cineBack").hidden = false; $("#cineHint").hidden = true; $("#cineBtn").focus();
  }
  function next() {
    if (i >= els.length) { finish(); return; }
    els[i].classList.add("in"); sfx.note(i % 4);
    i++; cineTimer = setTimeout(next, i === 1 ? 900 : 1700);
  }
  c.onclick = function (e) { if (e.target.id === "cineBtn" || e.target.id === "cineBack") return; if (!all) finish(); };
  $("#cineBack").onclick = function () { clearTimeout(cineTimer); c.hidden = true; };
  $("#cineBtn").onclick = function () { clearTimeout(cineTimer); c.hidden = true; begin(); };
  if (reduce) finish(); else next();
}
function boosterSummary(m) {
  var parts = [];
  ["eagle", "net", "minute", "whisper"].forEach(function (k) { if (m.boosters[k]) parts.push(DB.BOOSTERS[k].icon + "×" + m.boosters[k]); });
  return parts.length ? parts.join("  ") : "none";
}

/* ============================ CRATES ============================ */
function crateResultHtml(res) {
  var ico, name, sub = "";
  if (res.kind === "bolts") { ico = "🔩"; name = "+" + res.n + " Bolts"; }
  else if (res.kind === "booster") {
    var b = DB.BOOSTERS[res.id]; ico = b.icon; name = b.name; sub = b.desc;
    if (res.bonus) sub += " Plus " + res.bonus + " bonus Bolts.";
    if (res.overflow) sub += " Your bag was full, so it paid " + res.overflow + " Bolts instead.";
  } else {
    var p = DB.PROPS.filter(function (x) { return x.id === res.id; })[0]; ico = p.icon; name = p.name;
    sub = res.dup ? "Duplicate! Converted to " + res.converted + " Bolts." : "NEW PROP · from " + p.from + ". Collection: " + DB.meta.propCount() + "/" + DB.PROPS.length + (DB.meta.propSlow() ? " (pot drains " + Math.round(DB.meta.propSlow() * 100) + "% slower)" : "") + ".";
  }
  return "<div class=\"reveal rc-" + res.rarity + "\"><div class=\"ico\">" + ico + "</div><div class=\"rar\">" + RARITY_NAME[res.rarity] + (res.pity ? " · pity bonus" : "") + "</div><h3>" + esc(name) + "</h3><p>" + esc(sub) + "</p></div>";
}
function showCrates(back) {
  back = back || showLobby;
  var m = DB.meta.get(), el = $("#crateScreen"), result = "", busy = false;
  function render() {
    var left = DB.meta.pityLeft();
    var h = "<div class=\"page-in\"><div class=\"topbar\"><h2 class=\"grow\" style=\"margin:0;font-size:20px\">Prop crates</h2>" + boltsPill() + "<button class=\"back\" id=\"crClose\" aria-label=\"Close\" title=\"Close\">✕</button></div>" +
      "<div class=\"crate-stage\" id=\"stage\">" + (result || "<div class=\"crate\" id=\"crateIc\">📦</div>") + "</div>" +
      "<p class=\"empty\" style=\"text-align:center;margin:0 0 10px\"><b>" + m.crates + "</b> crate" + (m.crates === 1 ? "" : "s") + " ready</p>" +
      "<button class=\"btn primary wide\" id=\"openBtn\"" + (m.crates < 1 ? " disabled" : "") + ">" + (result ? "Open another" : "Open a crate") + "</button>" +
      "<button class=\"btn ghost wide\" id=\"buyBtn\" style=\"margin-top:8px\"" + (m.bolts < DB.COSTS.crate ? " disabled" : "") + ">Buy a crate · " + DB.COSTS.crate + " 🔩</button>" +
      "<div class=\"card\" style=\"margin-top:14px\"><h3>Pity timer</h3><div class=\"pity\"><i style=\"width:" + Math.round((6 - left) / 6 * 100) + "%\"></i></div>" +
      "<p class=\"empty\" style=\"margin:0\">" + (left <= 1 ? "<b>Your next crate is guaranteed Epic or better.</b>" : "An Epic or better is guaranteed within <b>" + left + "</b> crates.") + "</p></div>" +
      "<div class=\"card\"><h3>What can drop</h3><div class=\"odds\"><span>Common<br><b>60%</b></span><span>Uncommon<br><b>24%</b></span><span>Rare<br><b>11%</b></span><span>Epic<br><b>4%</b></span><span>Legend<br><b>1%</b></span></div>" +
      "<p class=\"empty\" style=\"margin:8px 0 0\">Common: Bolts. Uncommon: Eagle Eye or Safety Net. Rare: Time Freeze, Host's Whisper or a Rare prop. Epic: an Epic prop or a Golden Ticket. Legendary: a Legendary prop. New props are always picked before duplicates. Crates are never sold for real money.</p></div>" +
      "<button class=\"btn wide\" id=\"crClose2\" style=\"margin-top:4px\">Close</button></div>";
    el.innerHTML = h;
    $("#crClose").addEventListener("click", back); $("#crClose2").addEventListener("click", back);
    $("#openBtn").addEventListener("click", open);
    $("#buyBtn").addEventListener("click", function () { if (DB.meta.buyCrate()) { sfx.click(); render(); } });
  }
  function open() {
    if (busy || m.crates < 1) return; busy = true; sfx.ensure();
    var ic = $("#crateIc") || $("#stage .reveal"); var stage = $("#stage"); stage.innerHTML = "<div class=\"crate shake2\">📦</div>";
    sfx.tick(); [0, 120, 240, 360].forEach(function (t) { setTimeout(sfx.tick, t); });
    setTimeout(function () {
      var res = DB.meta.openCrate(); result = crateResultHtml(res); busy = false;
      sfx.reveal(res.rarity); sfx.buzz(res.rarity === "common" ? 20 : 80);
      render();
    }, 720);
  }
  render(); show("#crateScreen");
}

/* ============================ COLLECTION ============================ */
function showCollection() {
  var m = DB.meta.get(), el = $("#collection");
  var h = "<div class=\"page-in\"><div class=\"topbar\"><button class=\"back\" id=\"coBack\" aria-label=\"Back\">←</button><h2 class=\"grow\" style=\"margin:0;font-size:20px\">Collection</h2>" + boltsPill() + "</div>";
  h += "<div class=\"card\"><h3>Props · " + DB.meta.propCount() + "/" + DB.PROPS.length + "</h3><div class=\"grid\">";
  DB.PROPS.forEach(function (p) {
    var own = !!m.props[p.id];
    h += "<div class=\"prop rc-" + p.rarity + (own ? "" : " miss") + "\"><span class=\"ico\">" + (own ? p.icon : "❔") + "</span>" + (own ? esc(p.name) : "???") + "<small>" + RARITY_NAME[p.rarity] + "</small></div>";
  });
  h += "</div><p class=\"empty\" style=\"margin:10px 0 0\">Every 4 props slow the pot's drain by 3%, up to 9%. You have " + Math.round(DB.meta.propSlow() * 100) + "%.</p></div>";
  h += "<div class=\"card\"><h3>Boosters</h3><div class=\"rowlist\">";
  Object.keys(DB.BOOSTERS).forEach(function (k) { var b = DB.BOOSTERS[k]; h += "<div class=\"r\"><span style=\"font-size:22px\">" + b.icon + "</span><b>" + b.name + "</b><span>×" + (m.boosters[k] || 0) + "</span></div>"; });
  h += "</div><p class=\"empty\" style=\"margin:8px 0 0\">You can hold up to " + DB.BOOSTER_CAP + " of each. Any booster used marks a run Assisted: Silver at best.</p></div>";
  h += "<div class=\"card\"><h3>Episodes</h3><div class=\"rowlist\">";
  DB.scenes.forEach(function (sc) {
    var ep = DB.meta.ep(sc.id);
    h += "<div class=\"r\"><span style=\"font-size:22px\">" + sc.emoji + "</span><b>" + esc(sc.title) + "</b><span>" + DB.MEDALS[ep.medal].icon + " · 🔩 " + DB.meta.goldenCount(sc.id) + "/" + sc.secrets.length + "</span></div>";
  });
  h += "</div></div>";
  h += "<div class=\"card\"><h3>Career</h3><div class=\"rowlist\"><div class=\"r\"><b>Episodes played</b><span>" + m.stats.runs + "</span></div><div class=\"r\"><b>Escapes</b><span>" + m.stats.escapes + "</span></div><div class=\"r\"><b>Banker deals taken</b><span>" + m.stats.banked + "</span></div><div class=\"r\"><b>Crates opened</b><span>" + m.opened + "</span></div></div></div></div>";
  el.innerHTML = h; show("#collection");
  $("#coBack").addEventListener("click", showLobby);
}

/* ============================ RULES ============================ */
function showRules(fromGame) {
  var el = $("#rules"), S = DB.engine.state();
  if (fromGame && S) { S.pause++; }
  var h = "<div class=\"page-in rulesec\"><div class=\"topbar\"><button class=\"back\" id=\"ruBack\" aria-label=\"Back\">←</button><h2 class=\"grow\" style=\"margin:0;font-size:20px\">Show rules</h2></div>" +
    "<p style=\"font-size:15px;color:var(--ink)\">Deadbolt is a game show. You are the contestant, the room is locked, and the prize pot is melting. Escape with as much of it as you can.</p>" +
    "<h3>⏱ The timer and the pot</h3><ul><li>The timer counts <b>up</b> from 0:00. There is <b>no time limit</b>.</li><li>Every episode starts with a <b>$50,000 prize pot</b> that drains the longer you take.</li><li>A <b>hint</b> and a <b>wrong guess</b> each take money off the pot too.</li><li>If the pot hits <b>$0</b> you can still finish the puzzle, but you finish with <b>0 points</b>: no prize, no medal, no Bolts. It still counts as a clear, so the next episode unlocks.</li><li>Three wrong guesses in a row on the same lock <b>jam it for 10 seconds</b>. No brute-forcing.</li></ul>" +
    "<h3>🔥 Crowd Heat</h3><ul><li>Clear a round faster than its par time and the crowd heats up. The hotter the crowd, the <b>slower the pot drains</b>: 15% slower, 30% slower, then <b>ON FIRE: half speed</b>.</li><li>A wrong guess cools the crowd by one level. A hint cools it by two. A very slow round cools it too.</li></ul>" +
    "<h3>📞 The Banker</h3><ul><li>From the halfway point, the Banker calls after each round with an offer to <b>cash out right now</b>. The pot stops draining while you decide.</li><li>The offer rises as you clear rounds, but it is always less than you could win. Accept and you leave with the cash, but get <b>no medal, no crate and no unlock</b>.</li><li>Decline and keep going, but the pot keeps shrinking.</li></ul>" +
    "<h3>🥇 Medals</h3><ul><li>Escape to earn a medal from how much of the pot is left: <b>Bronze</b>, <b>Silver</b> (over 25% left), <b>Gold</b> (over 50% left).</li><li><b>Platinum</b> is Gold with <b>no hints, no wrong guesses and no boosters</b>.</li><li><b>Assisted</b> runs (boosters) cap at Silver. An empty pot earns no medal.</li></ul>" +
    "<h3>🔩 Bolts, Fame and crates</h3><ul><li><b>Bolts</b> are the currency: earned from every episode, spent on crates and streak saves. They are earned in play and never bought.</li><li><b>Fame</b> raises your title. Every level-up pays 100 Bolts and a crate.</li><li>Escapes earn <b>Prop Crates</b>: one for escaping, plus more for Gold, Platinum and your first clear of an episode.</li><li>Crates hold Bolts, boosters and collectible <b>props</b>. A pity timer guarantees an Epic or better every six crates. The odds are printed on the crate screen.</li><li>Props are souvenirs with a perk: every 4 slow the pot's drain by 3%.</li></ul>" +
    "<h3>🎒 Boosters</h3><ul><li><b>Eagle Eye</b>: tappable things glow for 8s. <b>Safety Net</b>: your next miss is free. <b>Time Freeze</b>: the pot stops draining for 60s. <b>Host's Whisper</b>: a free hint.</li><li>Hold up to 3 of each. Using one marks the run Assisted.</li></ul>" +
    "<h3>🤝 Sponsor deals</h3><ul><li>Before each episode you can take a deal. <b>Every deal has a catch</b>: Chronos Watches drains the pot 25% slower but pays ×0.8. Gilt &amp; Co. pays ×1.5 but gags the host (no hints). <b>Double or Nothing</b> stakes 300 Bolts: escape with Silver or better to win 900.</li><li>A <b>Golden Ticket</b> adds ×1.5 on top.</li></ul>" +
    "<h3>✨ Golden Bolts</h3><ul><li>Each set hides 3 glinting <b>Golden Bolts</b>. Find them for Bolts. Find all 3 and escape with Gold or better for a <b>Director's Cut</b> crate.</li></ul>" +
    "<h3>📅 Daily Green Room</h3><ul><li>Claim a reward every day. A 7-day streak ends with a <b>Golden Crate</b> (Epic or better, guaranteed).</li><li>Miss a day and the streak ends, unless you pay " + DB.COSTS.streakSave + " Bolts to save it the day after.</li><li>Each day one unlocked episode is the <b>Spotlight</b>: double Bolts the first time you escape it.</li></ul>" +
    "<h3>🔓 The season</h3><ul><li>" + (DB.UNLOCK_ALL ? "In this demo every episode is open, so you can try them in any order." : "Escape an episode to unlock the next.") + " Each set is longer, with more rounds, more red herrings and costlier mistakes.</li></ul>" +
    "<button class=\"btn primary wide\" id=\"ruBack2\" style=\"margin-top:18px\">Got it</button></div>";
  el.innerHTML = h;
  show("#rules", !!fromGame);
  function close() {
    if (fromGame && S) { S.pause = Math.max(0, S.pause - 1); S.last = Date.now(); $("#rules").hidden = true; }
    else showLobby();
  }
  $("#ruBack").addEventListener("click", close); $("#ruBack2").addEventListener("click", close);
}

/* ============================ END SCREEN ============================ */
function showEnd(res) {
  var m = DB.meta.get(), el = $("#end"), win = res.outcome === "win", bank = res.outcome === "bank", sc = res.sc;
  var title = win ? "You escaped!" : bank ? "You banked it." : "The room wins.";
  var next = DB.scenes.filter(function (s) { return s.num === sc.num + 1; })[0];
  var h = "<div class=\"page-in\" style=\"text-align:center\"><h2 class=\"big-h\" style=\"font-size:34px;margin:6px 0\">" + title + "</h2>";
  if (win) h += "<div class=\"medal\">" + DB.MEDALS[res.medal].icon + "</div><div class=\"rar\" style=\"font-family:Bungee,sans-serif;font-size:14px\">" + DB.MEDALS[res.medal].name + (res.assisted ? " · assisted" : "") + "</div>";
  h += "<div class=\"big\">" + money(res.prize) + "</div><p class=\"empty\" style=\"margin:0 0 6px\">" + (win ? "Prize money" : bank ? "Banker's cash" : "Consolation prize") + "</p>" +
    "<p style=\"font-style:italic;font-size:14px\">" + esc(res.host) + "</p>";
  h += "<div class=\"stats\" style=\"text-align:left\">" +
    "<div><b>" + fmt(res.used) + "</b><span>Time used</span></div>" +
    "<div><b>" + res.cleared + " / " + res.total + "</b><span>Rounds cleared</span></div>" +
    "<div><b>" + res.hints + (res.free ? " +" + res.free : "") + "</b><span>Hints asked" + (res.free ? " (+ free whispers)" : "") + "</span></div>" +
    "<div><b>" + res.wrong + "</b><span>Wrong guesses</span></div>" +
    "<div><b>" + (res.maxHeat ? "×" + DB.HEAT[res.maxHeat] : "—") + "</b><span>Peak crowd heat</span></div>" +
    "<div><b>" + res.golden + "</b><span>Golden Bolts this run</span></div></div>";
  h += "<div class=\"rewards\" style=\"text-align:left\">";
  var d = 0;
  function rw(i, t, v) { h += "<div class=\"rw\" style=\"animation-delay:" + (d++ * 0.12) + "s\"><span class=\"i\">" + i + "</span>" + t + "<b>" + v + "</b></div>"; }
  rw("🔩", "Bolts earned", "+" + res.bolts);
  rw("⭐", "Fame", "+" + res.fame);
  res.ups.forEach(function (t) { rw("🎉", "Level up: " + esc(t) + " (+100 Bolts, +1 crate)", "NEW"); });
  if (res.crates) rw("📦", "Prop crate" + (res.crates > 1 ? "s" : ""), "+" + res.crates);
  res.lines.forEach(function (l) { rw(l.icon, esc(l.text), l.v); });
  h += "</div>";

  /* the hooks that bring people back */
  var hook = "";
  if (win && res.firstClear && next && !DB.UNLOCK_ALL) hook = "🔓 <b>Episode " + next.num + " unlocked:</b> " + esc(next.title) + ". " + esc(next.tagline) + ".";
  else if (win && res.medal !== "platinum") hook = "💎 <b>Platinum Bolt</b> needs a clean escape: no hints, no misses, no boosters, with over half the pot left. How close were you?";
  else if (win) hook = "💎 <b>Platinum!</b> A perfect run. The next set is waiting.";
  else if (bank) hook = "📞 The Banker thanks you. Banked runs earn no crates and unlock nothing. Escaping would have paid more. Go finish the job.";
  else hook = "😬 " + (res.left <= 2 ? "So close! Only <b>" + res.left + " round" + (res.left === 1 ? "" : "s") + "</b> stood between you and the prize." : "You cleared " + res.cleared + " of " + res.total + " rounds.") + " Your Golden Bolts and props are still yours. Rematch?";
  if (win && res.daily) h += "<div class=\"dailybox\">📅 <b>Daily puzzle #" + res.daily.number + "</b> · 🔥 " + res.daily.streak + "-day streak" + (res.daily.first ? "" : " <small>(already counted today)</small>") + "</div>";
  h += "<div class=\"hookbox\" style=\"text-align:left\">" + hook + "</div>";
  if (win) h += "<button class=\"btn wide\" id=\"enShare\" style=\"margin-bottom:8px\">📤 Share result</button>";
  if (win && !res.zero && DB.online && DB.online.enabled) h += "<p class=\"rankline\" id=\"rankLine\">" + (res.rank ? "🌍 Global rank <b>#" + res.rank + "</b> on " + esc(sc.title) : "🌍 Sending your time to the leaderboard…") + "</p>";
  if (m.crates > 0) h += "<button class=\"btn primary wide pulse\" id=\"enCrate\">📦 Open crate" + (m.crates > 1 ? "s (" + m.crates + ")" : "") + "</button>";
  h += "<div class=\"mbtns\" style=\"justify-content:center\">" +
    (win && next ? "<button class=\"btn " + (m.crates > 0 ? "" : "primary") + "\" id=\"enNext\">Next episode</button>" : "") +
    "<button class=\"btn\" id=\"enAgain\">" + (win ? "Replay" : "Rematch") + "</button><button class=\"btn\" id=\"enLobby\">Lobby</button></div></div>";
  el.innerHTML = h; $("#game").hidden = true; show("#end");
  if (win && !res.zero && DB.online && DB.online.enabled && !res.sent) {
    res.sent = true;
    DB.online.submitRun(res).then(function (r) {
      var l = $("#rankLine"); if (r && r.rank) res.rank = r.rank;
      if (l) l.innerHTML = r && r.rank ? "🌍 Global rank <b>#" + r.rank + "</b> on " + esc(sc.title) : "🌍 Offline: this run isn't on the leaderboard.";
    });
  }
  var sh = $("#enShare"); if (sh) sh.addEventListener("click", function () { shareResult(res); });
  var c = $("#enCrate"); if (c) c.addEventListener("click", function () { showCrates(function () { showEnd(res); }); });
  var n = $("#enNext"); if (n) n.addEventListener("click", function () { showContract(next.id); });
  $("#enAgain").addEventListener("click", function () { showContract(sc.id); });
  $("#enLobby").addEventListener("click", showLobby);
}

/* ============================ LEADERBOARDS + ACCOUNT ============================ */
function cloudIcon() { var s = DB.online ? DB.online.status() : "offline"; return s === "synced" ? "☁️" : s === "connecting" ? "⏳" : "📴"; }
function cloudText() { var s = DB.online ? DB.online.status() : "offline"; return s === "synced" ? "Synced" : s === "connecting" ? "Connecting…" : s === "error" ? "Can't reach server" : "Offline (this device)"; }

var boardEp = null, HIDDEN = "••••••••••••••••••••";
function showBoard(ep, focusAccount) {
  boardEp = ep || boardEp || "today";
  var el = $("#board"), on = !!(DB.online && DB.online.enabled);
  var h = "<div class=\"page-in\"><div class=\"topbar\"><button class=\"back\" id=\"bdBack\" aria-label=\"Back to the lobby\">←</button><h2 class=\"grow\" style=\"margin:0;font-weight:500\">Leaderboards</h2></div>";
  var tp = DB.puzzle.today();
  h += "<div class=\"tabs\" role=\"tablist\"><button role=\"tab\" class=\"tab" + (boardEp === "today" ? " on" : "") + "\" data-ep=\"today\" aria-selected=\"" + (boardEp === "today") + "\" aria-label=\"Today's puzzle\">📅 Today</button>" + DB.scenes.map(function (s) {
    return "<button role=\"tab\" class=\"tab" + (s.id === boardEp ? " on" : "") + "\" data-ep=\"" + s.id + "\" aria-selected=\"" + (s.id === boardEp) + "\" aria-label=\"" + esc(s.title) + "\">" + s.emoji + " " + s.num + "</button>";
  }).join("") + "</div>";
  h += "<p class=\"empty\" style=\"margin:0 2px 8px\">" + (boardEp === "today" ? "Puzzle #" + tp.number + " · " + esc(DB.sceneById(tp.ep).title) + " · resets at midnight" : esc(DB.sceneById(boardEp).title) + " · all-time best") + "</p>";
  h += "<div class=\"card\" id=\"bdList\"><p class=\"empty\">" + (on ? "Loading…" : "Leaderboards need a connection to the Deadbolt server. You're playing offline on this device.") + "</p></div>";
  h += "<div class=\"card\" id=\"bdAcct\"><h3>☁️ Your player account</h3><p class=\"small\">Status: <b>" + cloudText() + "</b>. " + (on ? "Your progress and best escapes are saved to an anonymous player account automatically." : "") + "</p>";
  if (on && DB.online.hasAccount()) {
    h += "<p class=\"small\">To keep your progress on a new phone, open Cloud save there and paste this player code. <b>Anyone with the code can play as you</b>, so don't share it.</p>" +
      "<div class=\"codebox\"><code id=\"pcode\" data-vis=\"0\">" + HIDDEN + "</code><button class=\"btn\" id=\"pcodeShow\">Show</button><button class=\"btn\" id=\"pcodeCopy\">Copy</button></div>";
  }
  if (on) {
    h += "<p class=\"small\" style=\"margin-top:14px\">Already playing on another device?</p><div class=\"codebox\"><input type=\"text\" id=\"rcode\" placeholder=\"Paste player code\" autocomplete=\"off\" spellcheck=\"false\" aria-label=\"Player code\"><button class=\"btn primary\" id=\"rgo\">Load</button></div><p class=\"small\" id=\"rmsg\" role=\"status\"></p>";
  }
  h += "</div></div>";
  el.innerHTML = h; show("#board");
  $("#bdBack").addEventListener("click", showLobby);
  $$(".tab", el).forEach(function (b) { b.addEventListener("click", function () { showBoard(b.getAttribute("data-ep"), false); }); });
  if (!on) return;

  var want = boardEp;
  DB.online.leaderboard(want === "today" ? tp.ep : want, want === "today" ? tp.date : null).then(function (r) {
    var box = $("#bdList"); if (!box || boardEp !== want) return;
    if (!r.rows.length) { box.innerHTML = "<p class=\"empty\">No escapes yet. Be the first on the board!</p>"; return; }
    box.innerHTML = "<ol class=\"lb\">" + r.rows.map(function (x) {
      return "<li class=\"" + (x.me ? "me" : "") + "\"><span class=\"rk\">" + (x.rank <= 3 ? ["🥇", "🥈", "🥉"][x.rank - 1] : x.rank) + "</span><span class=\"nm\">" + esc(x.name) + (x.me ? " (you)" : "") + "</span>" +
        "<span class=\"pz\">" + money(x.value) + "</span><span class=\"md\">" + (DB.MEDALS[x.medal] ? DB.MEDALS[x.medal].icon : "") + " " + fmt(x.used) + "</span></li>";
    }).join("") + "</ol>" + (r.you && r.you.rank > r.rows.length ? "<p class=\"small\">Your best: #" + r.you.rank + " with " + money(r.you.value) + "</p>" : "");
  }, function () { var box = $("#bdList"); if (box) box.innerHTML = "<p class=\"empty\">Couldn't load the board. Check your connection.</p>"; });

  var sh = $("#pcodeShow"), cp = $("#pcodeCopy");
  if (sh) sh.addEventListener("click", function () {
    var c = $("#pcode"), vis = c.getAttribute("data-vis") === "1";
    c.textContent = vis ? HIDDEN : DB.online.code(); c.setAttribute("data-vis", vis ? "0" : "1"); sh.textContent = vis ? "Show" : "Hide";
  });
  if (cp) cp.addEventListener("click", function () {
    try { navigator.clipboard.writeText(DB.online.code()).then(function () { cp.textContent = "Copied"; }, function () { cp.textContent = "Press Show"; }); } catch (e) { cp.textContent = "Press Show"; }
  });
  $("#rgo").addEventListener("click", function () {
    var msg = $("#rmsg"); msg.textContent = "Checking…";
    DB.online.restore($("#rcode").value).then(function (r) {
      if (!r.ok) { msg.textContent = r.error; return; }
      msg.textContent = r.hadSave ? "Loaded! Taking you to the lobby…" : "Linked, but that player has no progress saved yet.";
      if (r.hadSave) setTimeout(showLobby, 900);
    });
  });
  if (focusAccount) { var a = $("#bdAcct"); if (a && a.scrollIntoView) a.scrollIntoView(); }
}

DB.ui = { showBoard: showBoard, refresh: function () { if (!$("#lobby").hidden) showLobby(); }, showLobby: showLobby, showEnd: showEnd, showRules: showRules, showContract: showContract, showCrates: showCrates, showCollection: showCollection,
  setInstall: function (e) { deferredInstall = e; } };
})();
