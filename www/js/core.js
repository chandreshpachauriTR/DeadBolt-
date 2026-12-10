/* Deadbolt core: helpers, persistence, the meta-game (Bolts, Fame, crates, daily streak) and audio. */
(function () {
"use strict";
var DB = window.DB = window.DB || {};
DB.scenes = [];

/* ---------- helpers ---------- */
DB.$ = function (s, r) { return (r || document).querySelector(s); };
DB.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
DB.esc = function (t) { var d = document.createElement("div"); d.textContent = String(t); return d.innerHTML; };
DB.money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
DB.fmt = function (s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; };
DB.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
DB.rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
DB.sceneById = function (id) { return DB.scenes.filter(function (s) { return s.id === id; })[0]; };

/* ---------- static meta tables ---------- */
DB.BOOSTERS = {
  eagle:   { name: "Eagle Eye",     icon: "👁️", rarity: "uncommon", desc: "Everything you can tap pulses for 8 seconds." },
  net:     { name: "Safety Net",    icon: "🕸️", rarity: "uncommon", desc: "Your next wrong guess is free and keeps your Heat." },
  minute:  { name: "Time Freeze",   icon: "🧊", rarity: "rare",     desc: "Stops the pot draining for 60 seconds." },
  whisper: { name: "Host's Whisper", icon: "📣", rarity: "rare",    desc: "A hint that costs nothing: no pot lost." },
  ticket:  { name: "Golden Ticket", icon: "🎟️", rarity: "epic",     desc: "Switch it on at the contract screen: tonight's payout is ×1.5." }
};
DB.BOOSTER_CAP = 3;

DB.PROPS = [
  { id: "whisk",    name: "Chef's Whisk",       icon: "🥄", rarity: "rare",      from: "Café Lumière" },
  { id: "trowel",   name: "Gardener's Trowel",  icon: "🌱", rarity: "rare",      from: "Palace Garden" },
  { id: "quill",    name: "Raven Quill",        icon: "🪶", rarity: "rare",      from: "Hollowmere" },
  { id: "cards",    name: "Milo's Cue Cards",    icon: "🃏", rarity: "rare",      from: "Backstage" },
  { id: "skel",     name: "Brass Skeleton Key", icon: "🗝️", rarity: "rare",      from: "The Study" },
  { id: "cloche",   name: "Silver Cloche",      icon: "🍽️", rarity: "rare",      from: "Café Lumière" },
  { id: "croissant", name: "Gilded Croissant",  icon: "🥐", rarity: "epic",      from: "Café Lumière" },
  { id: "plume",    name: "Peacock Plume",      icon: "🦚", rarity: "epic",      from: "Palace Garden" },
  { id: "inkwell",  name: "Enchanted Inkwell",  icon: "🖋️", rarity: "epic",      from: "Hollowmere" },
  { id: "clapper",  name: "Studio Clapperboard", icon: "🎬", rarity: "epic",     from: "Backstage" },
  { id: "bolt",     name: "The Golden Deadbolt", icon: "🔒", rarity: "legendary", from: "Season 1" },
  { id: "signet",   name: "Sun King's Signet",  icon: "👑", rarity: "legendary", from: "Palace Garden" }
];
DB.DUP_BOLTS = { rare: 120, epic: 250, legendary: 600 };

DB.FAME = [
  { at: 0,    title: "Extra" },
  { at: 100,  title: "Contestant" },
  { at: 300,  title: "Crowd Pleaser" },
  { at: 600,  title: "Fan Favourite" },
  { at: 1000, title: "Headliner" },
  { at: 1600, title: "Champion" },
  { at: 2400, title: "Legend of the Lock" }
];

DB.MEDALS = {
  none:     { name: "No medal",      icon: "—",  rank: 0, bolts: 0,   fame: 0 },
  bronze:   { name: "Bronze Bolt",   icon: "🥉", rank: 1, bolts: 20,  fame: 10 },
  silver:   { name: "Silver Bolt",   icon: "🥈", rank: 2, bolts: 50,  fame: 25 },
  gold:     { name: "Gold Bolt",     icon: "🥇", rank: 3, bolts: 100, fame: 50 },
  platinum: { name: "Platinum Bolt", icon: "💎", rank: 4, bolts: 200, fame: 100 }
};

/* Demo mode: every episode is open from the start. Add ?locked=1 to the URL (or set this to false) to bring back
 * the "escape one to unlock the next" progression. */
DB.UNLOCK_ALL = !/[?&]locked=1/.test(location.search);
DB.DEFAULT_NAME = "Bolttt";                // what a new player is called until they type their own
DB.POT_START = 50000;

/* ---------- the daily schedule: pure date arithmetic, so it works offline and needs no server ----------
 * www/schedule.json can set the launch date, the order of the sets and per-date overrides; the defaults below
 * are used if it cannot be fetched. */
DB.schedule = { launch: "2026-12-01", order: null, overrides: {} };
DB.puzzle = {
  utc: function (d) { var p = d.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); },
  addDays: function (d, n) { var t = new Date(DB.puzzle.utc(d) + n * 86400000); return t.getUTCFullYear() + "-" + ("0" + (t.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + t.getUTCDate()).slice(-2); },
  number: function (d) { return Math.max(1, Math.round((DB.puzzle.utc(d) - DB.puzzle.utc(DB.schedule.launch)) / 86400000) + 1); },
  pick: function (d) {
    var n = DB.puzzle.number(d), order = DB.schedule.order || DB.scenes.map(function (s) { return s.id; });
    var ep = DB.schedule.overrides[d] || order[(n - 1) % order.length];
    return { date: d, number: n, ep: ep };
  },
  today: function () {
    var t = DB.puzzle.pick(DB.meta.today()), m = /[?&]puzzle=(\w+)/.exec(location.search);
    if (m && /[?&]debug=1/.test(location.search) && DB.sceneById(m[1])) t.ep = m[1];         // test hook
    return t;
  },
  msToNext: function () { var n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return t - n; },
  load: function (done) {                                          // optional: pick up the latest schedule.json
    try {
      var cached = JSON.parse(localStorage.getItem("deadbolt-schedule") || "null"); if (cached) DB.puzzle.apply(cached);
    } catch (e) { /* private mode */ }
    if (typeof fetch !== "function" || !/^https?:$/.test(location.protocol)) { if (done) done(false); return; }
    fetch("schedule.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.launch) { DB.puzzle.apply(j); try { localStorage.setItem("deadbolt-schedule", JSON.stringify(j)); } catch (e) { /* ignore */ } }
      if (done) done(!!j);
    }, function () { if (done) done(false); });
  },
  apply: function (j) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(j.launch)) DB.schedule.launch = j.launch;
    if (Array.isArray(j.order) && j.order.length) DB.schedule.order = j.order.filter(function (id) { return DB.sceneById(id); });
    if (j.overrides && typeof j.overrides === "object") DB.schedule.overrides = j.overrides;
  },
  /* the text players paste into chats: no name, no personal details */
  shareText: function (res) {
    var md = DB.MEDALS[res.medal], cells = 10, fill = Math.round(Math.max(0, Math.min(1, res.potLeft / DB.POT_START)) * cells);
    var col = res.medal === "gold" || res.medal === "platinum" ? "🟩" : res.medal === "silver" ? "🟨" : res.medal === "bronze" ? "🟧" : "⬛";
    var bar = new Array(fill + 1).join(col) + new Array(cells - fill + 1).join("⬜");
    var head = res.daily ? "Deadbolt #" + res.daily.number + " · " + res.sc.title : "Deadbolt · " + res.sc.title + " (practice)";
    var lines = [head, (res.medal !== "none" ? md.icon + " " + md.name + " · " : "") + DB.money(res.prize) + " · ⏱ " + DB.fmt(res.used), bar,
      "💡 " + res.hints + " hint" + (res.hints === 1 ? "" : "s") + " · ❌ " + res.wrong + " miss" + (res.wrong === 1 ? "" : "es") + (res.maxHeat ? " · 🔥 ×" + DB.HEAT[res.maxHeat] : "")];
    if (res.daily && res.daily.streak > 1) lines.push("🔥 " + res.daily.streak + "-day streak");
    if (/^https?:$/.test(location.protocol)) lines.push(location.origin + location.pathname.replace(/index\.html$/, ""));
    return lines.join("\n");
  }
};                  // every episode starts with the same pot; it drains the longer you take
DB.COSTS = { crate: 400, streakSave: 250, collectBolt: 25, replayBonusFame: 0 };

DB.DAILY = [
  { kind: "bolts", n: 100,  label: "100 Bolts" },
  { kind: "booster", pool: ["eagle", "net"], label: "A booster" },
  { kind: "bolts", n: 200,  label: "200 Bolts" },
  { kind: "crate", n: 1,    label: "A Prop Crate" },
  { kind: "bolts", n: 300,  label: "300 Bolts" },
  { kind: "booster", pool: ["minute", "whisper"], label: "A rare booster" },
  { kind: "crate", n: 1, golden: true, label: "GOLDEN CRATE (Epic or better)" }
];

/* ---------- persistence ---------- */
var KEY = "deadbolt-save-v2";
var store = {
  get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
  set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: play on without saving */ } }
};
function defaults() {
  return {
    v: 2, name: DB.DEFAULT_NAME, muted: false,
    bolts: 150, fame: 0, crates: 1, pity: 0, opened: 0,
    boosters: { eagle: 1, net: 1, minute: 0, whisper: 0, ticket: 0 },
    props: {}, golden: {}, eps: {},
    daily: { last: null, streak: 0 }, spotlightDone: null,
    puzzle: { streak: 0, best: 0, last: null, solved: {} },
    stats: { runs: 0, escapes: 0, banked: 0 }
  };
}
var data = null;
DB.meta = {
  load: function () {
    var base = defaults(), raw = store.get();
    if (raw) { try { var p = JSON.parse(raw); for (var k in base) { if (p[k] !== undefined) base[k] = p[k]; } } catch (e) { /* corrupt save: start fresh */ } }
    if (base.name === "Contestant") base.name = DB.DEFAULT_NAME;       // the old default name
    data = base; return data;
  },
  get: function () { return data || DB.meta.load(); },
  commit: function () { store.set(JSON.stringify(data)); if (DB.meta.onCommit) DB.meta.onCommit(); },
  /* take a save that came from the server: replaces local progress without echoing it straight back */
  adopt: function (obj) { var base = defaults(); for (var k in base) { if (obj[k] !== undefined) base[k] = obj[k]; } data = base; store.set(JSON.stringify(data)); },
  reset: function () { data = defaults(); DB.meta.commit(); },

  today: function (offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  },

  addBolts: function (n) { data.bolts += n; DB.meta.commit(); },
  spend: function (n) { if (data.bolts < n) return false; data.bolts -= n; DB.meta.commit(); return true; },

  level: function () {
    var lv = 0; for (var i = 0; i < DB.FAME.length; i++) { if (data.fame >= DB.FAME[i].at) lv = i; }
    return lv;
  },
  levelInfo: function () {
    var lv = DB.meta.level(), cur = DB.FAME[lv], nxt = DB.FAME[lv + 1];
    return { lv: lv, title: cur.title, next: nxt ? nxt.title : null,
      pct: nxt ? (data.fame - cur.at) / (nxt.at - cur.at) : 1, toNext: nxt ? nxt.at - data.fame : 0 };
  },
  /* returns the titles reached; every level-up pays 100 Bolts and a crate */
  addFame: function (n) {
    var before = DB.meta.level(); data.fame += n; var after = DB.meta.level(), ups = [];
    for (var i = before + 1; i <= after; i++) { ups.push(DB.FAME[i].title); data.bolts += 100; data.crates += 1; }
    DB.meta.commit(); return ups;
  },

  /* boosters are capped; overflow is paid out in Bolts so nothing is silently lost */
  addBooster: function (id, n) {
    n = n || 1; var have = data.boosters[id] || 0, room = Math.max(0, DB.BOOSTER_CAP - have), add = Math.min(room, n), over = n - add;
    data.boosters[id] = have + add; if (over) data.bolts += over * 40;
    DB.meta.commit(); return { added: add, converted: over * 40 };
  },
  useBooster: function (id) { if ((data.boosters[id] || 0) < 1) return false; data.boosters[id]--; DB.meta.commit(); return true; },

  propCount: function () { return Object.keys(data.props).length; },
  /* collecting props pays off: the pot drains 3% slower per 4 props owned (max 9%) */
  propSlow: function () { return Math.min(3, Math.floor(DB.meta.propCount() / 4)) * 0.03; },

  goldenCount: function (sceneId) {
    var n = 0; for (var k in data.golden) { if (!sceneId || k.indexOf(sceneId + ":") === 0) n++; } return n;
  },

  /* ---------- Prop Crates: weighted roll with a pity timer ---------- */
  pityLeft: function () { return Math.max(0, 6 - data.pity); },
  rollCrate: function (forceEpic) {
    var r = Math.random() * 100, rarity;
    var pityHit = forceEpic || data.pity >= 5;
    if (pityHit) rarity = Math.random() < 0.85 ? "epic" : "legendary";
    else rarity = r < 60 ? "common" : r < 84 ? "uncommon" : r < 95 ? "rare" : r < 99 ? "epic" : "legendary";
    var res = { rarity: rarity, pity: pityHit };
    if (rarity === "common") { res.kind = "bolts"; res.n = DB.rnd(60, 140); }
    else if (rarity === "uncommon") { res.kind = "booster"; res.id = DB.pick(["eagle", "net"]); res.extra = 40; }
    else if (rarity === "rare") {
      if (Math.random() < 0.5) { res.kind = "booster"; res.id = DB.pick(["minute", "whisper"]); }
      else res = DB.meta._prop("rare", res);
    } else if (rarity === "epic") {
      if (Math.random() < 0.25) { res.kind = "booster"; res.id = "ticket"; }
      else res = DB.meta._prop("epic", res);
    } else res = DB.meta._prop("legendary", res);
    return res;
  },
  _prop: function (rarity, res) {
    var all = DB.PROPS.filter(function (p) { return p.rarity === rarity; });
    var fresh = all.filter(function (p) { return !data.props[p.id]; });
    var p = DB.pick(fresh.length ? fresh : all);
    res.kind = "prop"; res.id = p.id; res.dup = !!data.props[p.id]; return res;
  },
  openCrate: function (forceEpic) {
    if (data.crates < 1 && !forceEpic) return null;
    if (!forceEpic) data.crates--;
    var res = DB.meta.rollCrate(forceEpic);
    data.opened++;
    data.pity = (res.rarity === "epic" || res.rarity === "legendary") ? 0 : data.pity + 1;
    if (res.kind === "bolts") data.bolts += res.n;
    else if (res.kind === "booster") { var b = DB.meta.addBooster(res.id, 1); res.overflow = b.converted; res.bonus = res.extra || 0; if (res.bonus) data.bolts += res.bonus; }
    else if (res.kind === "prop") {
      if (res.dup) { res.converted = DB.DUP_BOLTS[res.rarity]; data.bolts += res.converted; }
      else data.props[res.id] = DB.meta.today();
    }
    DB.meta.commit(); return res;
  },
  buyCrate: function () { if (!DB.meta.spend(DB.COSTS.crate)) return false; data.crates++; DB.meta.commit(); return true; },

  /* ---------- Daily Green Room: a 7-day streak with a loss-aversion catch ---------- */
  dailyStatus: function () {
    var d = data.daily, t = DB.meta.today();
    if (d.last === t) return { state: "claimed", streak: d.streak, day: ((d.streak - 1) % 7 + 7) % 7 };
    if (!d.last) return { state: "ready", streak: 0, next: 1, day: 0 };
    if (d.last === DB.meta.today(-1)) return { state: "ready", streak: d.streak, next: d.streak + 1, day: d.streak % 7 };
    if (d.last === DB.meta.today(-2) && d.streak >= 2) return { state: "broken1", streak: d.streak, next: d.streak + 1, day: d.streak % 7 };
    return { state: "ready", streak: 0, next: 1, day: 0, lost: d.streak >= 2 };
  },
  claimDaily: function (saveStreak) {
    var st = DB.meta.dailyStatus(); if (st.state === "claimed") return null;
    var streak;
    if (st.state === "broken1") {
      if (saveStreak) { if (!DB.meta.spend(DB.COSTS.streakSave)) return { error: "bolts" }; streak = st.next; }
      else streak = 1;
    } else streak = st.next || 1;
    var reward = DB.DAILY[(streak - 1) % 7], out = { day: (streak - 1) % 7, streak: streak, reward: reward };
    if (reward.kind === "bolts") data.bolts += reward.n;
    else if (reward.kind === "booster") { out.id = DB.pick(reward.pool); DB.meta.addBooster(out.id, 1); }
    else if (reward.kind === "crate") { if (reward.golden) { out.crate = DB.meta.openCrate(true); } else data.crates += reward.n; }
    data.daily = { last: DB.meta.today(), streak: streak };
    DB.meta.commit(); return out;
  },

  /* ---------- Spotlight: today's featured episode pays double Bolts once a day ---------- */
  spotlightId: function () { return DB.puzzle.today().ep; },          // today's daily puzzle is always the spotlight
  spotlightAvailable: function (sceneId) { return DB.meta.spotlightId() === sceneId && data.spotlightDone !== DB.meta.today(); },

  unlocked: function (scene) {
    if (DB.UNLOCK_ALL || scene.num === 1) return true;
    var prev = DB.scenes.filter(function (s) { return s.num === scene.num - 1; })[0];
    return !!(prev && data.eps[prev.id] && data.eps[prev.id].escapes > 0) || (/[?&]debug=1/.test(location.search) && /[?&]unlock=1/.test(location.search));
  },
  /* ---------- the daily puzzle: one set per day, streak for finishing it ---------- */
  puzzleSolved: function (date) { return data.puzzle.solved[date || DB.meta.today()] || null; },
  puzzleStreak: function () {                                     // a streak only counts while it is still alive
    var p = data.puzzle, t = DB.meta.today();
    return (p.last === t || p.last === DB.puzzle.addDays(t, -1)) ? p.streak : 0;
  },
  recordPuzzle: function (date, r) {
    var p = data.puzzle, first = !p.solved[date];
    if (first) { p.streak = (p.last === DB.puzzle.addDays(date, -1)) ? p.streak + 1 : 1; p.best = Math.max(p.best, p.streak); if (!p.last || date > p.last) p.last = date; }
    var cur = p.solved[date];
    if (!cur || r.prize > cur.prize) p.solved[date] = { prize: r.prize, medal: r.medal, used: r.used, ep: r.ep };
    Object.keys(p.solved).sort().slice(0, -60).forEach(function (k) { delete p.solved[k]; });   // keep two months
    DB.meta.commit();
    return { first: first, streak: p.streak, best: p.best, date: date };
  },
  ep: function (id) { if (!data.eps[id]) data.eps[id] = { escapes: 0, plays: 0, best: 0, medal: "none", fastest: 0 }; return data.eps[id]; }
};

/* ---------- audio ---------- */
var AC = null;
function ensureAC() {
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { /* no audio available */ }
}
function tone(f, d, type, t0, v) {
  if (DB.meta.get().muted || !AC) return;
  try {
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (t0 || 0);
    o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* ignore */ }
}
DB.audio = {
  ensure: ensureAC,
  tone: tone,
  click: function () { tone(520, 0.05, "square", 0, 0.03); },
  good: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.16, "triangle", i * 0.09); }); },
  bad: function () { tone(140, 0.3, "sawtooth", 0, 0.07); tone(110, 0.3, "sawtooth", 0.05, 0.05); },
  tick: function () { tone(880, 0.04, "square", 0, 0.03); },
  win: function () { [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.2, "triangle", i * 0.12); }); },
  lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.3, "sawtooth", i * 0.22, 0.05); }); },
  reveal: function (rar) {
    var seq = { common: [440, 554], uncommon: [440, 554, 659], rare: [523, 659, 784, 988], epic: [523, 659, 784, 1046, 1318], legendary: [392, 523, 659, 784, 1046, 1318, 1568] }[rar] || [440];
    seq.forEach(function (f, i) { tone(f, 0.25, "triangle", i * 0.1); });
  },
  note: function (i) { tone([262, 294, 330, 392, 440][i % 5], 0.3, "triangle", 0, 0.08); },
  buzz: function (ms) { try { if (navigator.vibrate && !DB.meta.get().muted) navigator.vibrate(ms); } catch (e) { /* ignore */ } }
};
})();
