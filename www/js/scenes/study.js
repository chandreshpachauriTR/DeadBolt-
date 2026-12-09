/* Episode 1: The Locked Study. Ported from the Deadbolt mockup: same puzzles, same copy. */
(function () {
"use strict";
var DB = window.DB;
var BOOKS = [
  { id: "yellow", c: "#e0b92a", short: "Lemon",    t: "Lemon Sherbet Cookbook", h: 72 },
  { id: "red",    c: "#b3243a", short: "Rosebud",  t: "Rosebud Ledger", h: 70 },
  { id: "purple", c: "#6d3a8f", short: "Plum",     t: "Plum Wine Notes", h: 66 },
  { id: "green",  c: "#3f7d3a", short: "Moss",     t: "Moss and Fern", h: 70 },
  { id: "blue",   c: "#2a5fa8", short: "Seafarer", t: "Seafarer’s Almanac", h: 64 },
  { id: "orange", c: "#d9742a", short: "Orange",   t: "Orange Peel Poems", h: 62 }
];
var BOOK_ORDER = ["red", "blue", "yellow", "green"];

function el(tag, attrs) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

DB.scenes.push({
  id: "study", num: 1, W: 800, stars: 1,
  title: "The Locked Study", tagline: "Aurelio Vane's study, after dark",
  briefing: ["CASE FILE 01", "The Locked Study", "Aurelio Vane, media tycoon, vanished three nights ago.", "His study was locked from the inside. The clock on the wall stopped at ten past four.", "Twelve minutes. Six locks. Find the way out before the door seals for good."],
  blurb: "A missing billionaire, a stopped clock and a very red exit light. The warm-up round: learn the rules of the room.",
  emoji: "🕯️", art: ["#2a464e", "#5d3b29"],
  time: 720, rate: 10, roundBonus: 500, hintCost: 750, wrongCost: 150, hintTime: 30, escapeBonus: 1000, consolation: 250,
  revealColor: "20,0,60",
  intro: "Tonight’s set is the locked study of a missing billionaire. Find the way out before the clock hits zero and keep the prize pot.",

  rounds: [
    { id: "drawer", name: "The Stopped Clock", par: 70, needs: [], hints: [
      "Something in this room has stopped. Look at the time it’s stuck on.",
      "The clock hands point to ten past four. Read that as a three-digit number.",
      "Open the desk drawer and enter 4, 1, 0."] },
    { id: "cabinet", name: "The Locked Cabinet", par: 60, needs: ["drawer"], hints: [
      "You’re carrying something small and brass. Where does a key belong?",
      "Hold the brass key from your inventory, then tap the cabinet by the wall.",
      "Key in hand, tap the cabinet. Done."] },
    { id: "books", name: "Book Club", par: 90, needs: ["drawer"], hints: [
      "The poem card isn’t decoration. Four colours hide in it.",
      "Rose, sea, lemon, moss: red, blue, yellow, green. Tap those books in that order.",
      "Middle shelf: red, blue, yellow, green. Ignore purple and orange."] },
    { id: "uv", name: "Blacklight Portrait", par: 120, needs: ["cabinet", "books"], hints: function (g) {
      return g.flag("torchReady")
        ? { k: ":uv", list: [
            "The stage note says the Lady tells the truth under violet light.",
            "Hold the UV torch, then drag your finger over the portrait.",
            "Torch in hand, sweep over the painting until three digits glow, then tap it."] }
        : { k: ":bulb", list: [
            "You’re carrying two broken halves of one tool.",
            "Hold the violet bulb, then tap the UV torch in your inventory.",
            "Combine the bulb and the torch."] };
    } },
    { id: "safe", name: "The Floor Safe", par: 60, needs: ["uv"], hints: [
      "You have three digits. The floor has something that likes digits.",
      "Tap the floor safe and enter the digits in the order they appear across the painting, left to right.",
      "Enter 7, 3, 9."] },
    { id: "door", name: "The Exit Door", par: 40, needs: ["safe"], final: true, hints: [
      "You have a keycard now. Where does a card work?",
      "Hold the keycard, then tap the door by the card reader.",
      "Keycard on the door. Go!"] }
  ],

  items: {
    key:     { name: "Brass key", icon: "🗝️", desc: "Small and warm, with a tiny V stamped on the bow. It fits something with a keyhole." },
    poem:    { name: "Torn poem card", icon: "📜", text: "Rose wakes first,\nSea remembers next,\nLemon laughs third,\nand Moss is last to speak." },
    torch:   { name: function (g) { return g.flag("torchReady") ? "UV torch (lit)" : "UV torch (no bulb)"; }, icon: "🔦",
               desc: function (g) { return g.flag("torchReady") ? "The violet bulb glows. Sweep it over things in the room." : "A heavy torch. The lens socket is empty, so it won’t light."; } },
    bulb:    { name: "Violet bulb", icon: "💡", desc: "A small violet bulb. It looks like it screws into a torch." },
    keycard: { name: "Exit keycard", icon: "💳", desc: "A glossy card stamped DEADBOLT STUDIOS. It has a magnetic strip." }
  },

  lines: {
    start: ["Welcome to Deadbolt! The doors are locked, the cameras are rolling, and the only way out is up to you, {n}!", "Ladies and gentlemen, {n} is in the study. The clock is ticking. Let’s play!"],
    clock: ["Ten past four. Stopped dead. Funny how a room can go quiet.", "A stopped clock. Very dramatic. Very expensive."],
    drawerOpen: ["Ooh, the drawer! Classic Vane. Never trust a three-digit lock.", "And we’re in! The audience goes wild!"],
    cabinetLocked: ["Locked tight. There’s a tiny brass keyhole. Anyone got something tiny and brass?", "That keyhole wants a key. Funny, I think you just found one."],
    cabinetOpen: ["Click! The cabinet gives up its secrets. Well, one torch.", "Round two, cleared! That torch looks a little under-dressed."],
    poem: ["Four lines of poetry. Somebody in this room loved their books.", "Rose, sea, lemon, moss. I bet those aren’t just flowers."],
    booksDone: ["The shelf shifts! A hidden compartment! Is that a bulb? Ladies and gentlemen, it’s a bulb!"],
    combine: ["Click! A working UV torch. Now where would a ghost hide?", "Bulb in, torch lit. Now we’re cooking with violet!"],
    uvFound: ["Seven, three, nine! The Lady has been keeping secrets. Don’t forget what you saw."],
    safeOpen: ["The safe swings open and there’s a keycard! The crowd is on its feet!"]
  },

  secrets: [
    { id: "rug",   x: 338, y: 440, text: "Tucked under the fringe of the rug: a tiny golden bolt, polished and warm." },
    { id: "cabtop", x: 548, y: 158, text: "Dust on top of the cabinet hides a glint. A golden bolt, left by a previous contestant?" },
    { id: "shelf", x: 120, y: 44,  text: "Perched on the very top of the bookshelf, where only the nosy would look: a golden bolt." }
  ],

  reveal: function (g) { return g.held() === "torch" && g.flag("torchReady"); },
  label: function (id, lab, g) {
    if (id === "cabinet" && g.flag("cabinet")) return "Open cabinet";
    if (id === "safe" && g.flag("safe")) return "Open safe";
  },

  init: function (g) {
    var bg = document.getElementById("books"); bg.innerHTML = "";
    BOOKS.forEach(function (b, i) {
      var x = 50 + i * 24, y = 240 - b.h;
      var grp = el("g", { "class": "book", "data-hs": "book:" + b.id, tabindex: "0", role: "button", "data-label": b.t, "aria-label": "Book: " + b.t });
      grp.appendChild(el("rect", { x: x, y: y, width: 20, height: b.h, rx: 2, fill: b.c }));
      grp.appendChild(el("rect", { x: x, y: y + 6, width: 20, height: 3, fill: "rgba(255,255,255,.35)" }));
      grp.appendChild(el("rect", { x: x, y: y + b.h - 9, width: 20, height: 3, fill: "rgba(255,255,255,.35)" }));
      var t = el("text", { transform: "translate(" + (x + 10) + "," + (y + b.h / 2) + ") rotate(-90)", "text-anchor": "middle", "font-size": "7.5", "font-weight": "700", fill: "rgba(255,255,255,.88)", "font-family": "Roboto,sans-serif" });
      t.textContent = b.short; grp.appendChild(t); bg.appendChild(grp);
    });
    var d = document.getElementById("decor"); d.innerHTML = "";
    var pal = ["#5a4a7a", "#7a5a3a", "#3a5a6a", "#6a3a3a", "#4a6a4a", "#8a7a4a", "#4a4a6a"];
    [[150, 48, 60], [320, 54, 0]].forEach(function (r) {
      var base = r[0], x = 48;
      for (var i = 0; i < 9 && x < 188; i++) {
        var w = 11 + ((i * 7) % 9), h = 34 + ((i * 13 + r[2]) % 18);
        d.appendChild(el("rect", { x: x, y: base - h, width: w, height: h, rx: 1.5, fill: pal[(i + (r[2] ? 3 : 0)) % pal.length], opacity: ".85" }));
        x += w + 3;
      }
    });
  },

  combos: {
    "bulb+torch": function (g) {
      g.take("bulb"); g.set("torchReady"); g.S.held = "torch"; g.renderInv();
      g.cheer("combine"); g.note("The UV torch works now."); g.renderInv();
    }
  },

  on: {
    clock: function (g) {
      g.examine("Wall clock", "The clock is stopped at ten past four. A brass plate beneath it reads: “Time is the only thing I lock.”", "Clock stopped at 4:10.");
      g.say("clock");
    },
    lamp: function (g) { g.examine("Desk lamp", "A green-shaded lamp. It’s warm, as if someone only just left."); },
    globe: function (g) { g.examine("Globe", "You spin it. It lands on a country that doesn’t exist any more. Nothing hidden here."); },
    drawer: function (g) {
      if (g.flag("drawer")) return g.examine("Desk drawer", "The drawer is open and empty now.");
      g.code({ id: "drawer", title: "Desk drawer", intro: "A three-digit lock holds the drawer shut. What’s the code?", answer: "410", onOk: function () {
        g.set("drawer"); g.give("key"); g.give("poem"); g.clear("drawer", "drawerOpen");
        g.note("Cabinet has a small brass keyhole.");
        g.loot("Drawer open", "Inside you find two things.", "key", function () {
          g.loot("And a card", "Folded under the key is a torn card with four lines of verse.", "poem");
          g.note("Poem order: Rose, Sea, Lemon, Moss.");
        });
      } });
    },
    cabinet: function (g, held) {
      if (g.flag("cabinet")) return g.examine("Cabinet", "Empty now, apart from a faint smell of old cedar.");
      if (held === "key") {
        g.set("cabinet"); g.take("key"); g.give("torch");
        g.show("cabOpen"); g.hide("keyhole"); g.hide("keyslot");
        g.clear("cabinet", "cabinetOpen");
        g.loot("Cabinet open", "The brass key turns. Inside is a heavy torch with an empty socket.", "torch");
        g.note("The torch needs a bulb. Something violet.");
      } else if (held) g.wrongTool();
      else { g.examine("Locked cabinet", "The cabinet is locked. The keyhole is small and brass-shaped.", "Cabinet has a small brass keyhole."); g.say("cabinetLocked"); }
    },
    painting: function (g, held) {
      if (held === "torch" && g.flag("torchReady")) {
        if (!g.flag("uvFound")) {
          g.set("uvFound"); g.note("UV digits on the portrait: 7, 3, 9 (left to right).");
          g.clear("uv", "uvFound");
          g.modal("The Lady’s secret", "<p>Under the violet light, three glowing digits appear across the portrait: <b>7</b>, <b>3</b> and <b>9</b>.</p>");
        } else g.examine("Portrait", "7, 3, 9. The digits glow whenever you shine the torch.");
      } else if (held) g.wrongTool();
      else if (g.flag("books")) g.examine("Portrait: The Lady of the Moon", "A lady beneath a moon. Her paint feels oddly glossy in places, as if something is hidden. The stage note said she tells the truth under violet light.");
      else g.examine("Portrait: The Lady of the Moon", "A lady beneath a moon. She seems to be looking at something just behind you.");
    },
    safe: function (g) {
      if (g.flag("safe")) return g.examine("Floor safe", "The safe is empty and open.");
      g.code({ id: "safe", title: "Floor safe", intro: "A three-digit combination. Enter the code.", answer: "739", onOk: function () {
        g.set("safe"); g.give("keycard"); g.show("safeOpen"); g.hide("dial");
        g.clear("safe", "safeOpen"); g.note("The keycard is for the card reader by the door.");
        g.loot("Safe open", "The dial clicks and the door swings wide.", "keycard");
      } });
    },
    door: function (g, held) {
      if (held === "keycard") { g.set("escaped"); g.attr("led", "fill", "#2ee6c5"); g.clear("door"); }
      else if (held) g.wrongTool();
      else g.examine("Exit door", "A heavy door with a card reader beside it. The light is red.", "Exit door needs a keycard.");
    },
    "book:*": function (g, held, id) {
      var bid = id.slice(5), b = BOOKS.filter(function (x) { return x.id === bid; })[0];
      if (g.flag("books")) return g.examine(b.t, "Just a book now. The hidden compartment is already open.");
      g.sequence("books", BOOK_ORDER, bid, {
        title: "The shelf",
        onPick: function (pid) { var e = document.querySelector("[data-hs=\"book:" + pid + "\"]"); if (e) e.classList.add("picked"); },
        okLine: "That’s the right one. Keep going!",
        resetLine: "Wrong order! The books slide back. Start again!",
        onReset: function () { g.shake("#books"); document.querySelectorAll(".book.picked").forEach(function (x) { x.classList.remove("picked"); }); },
        onDone: function () {
          g.set("books"); g.give("bulb");
          g.note("Stage note: “The Lady tells the truth under violet light.”");
          g.clear("books", "booksDone");
          g.loot("Hidden compartment", "The shelf slides back. Tucked inside is a small violet bulb and a note: “The Lady tells the truth under violet light.”", "bulb");
        }
      });
    }
  },

  svg: String.raw`<svg id="scene" viewBox="0 0 800 480" role="group" aria-label="The study of Aurelio Vane">
  <defs>
    <pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#2a464e"/><rect width="20" height="40" fill="#2f4f58"/></pattern>
    <linearGradient id="floorg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d3b29"/><stop offset="1" stop-color="#34200f"/></linearGradient>
    <linearGradient id="canvas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16214d"/><stop offset="1" stop-color="#3d1b4a"/></linearGradient>
    <radialGradient id="lampglow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="340" fill="url(#paper)"/>
  <rect y="328" width="800" height="14" fill="#1b110b"/>
  <rect y="342" width="800" height="138" fill="url(#floorg)"/>
  <g stroke="#2b190d" stroke-width="2" opacity=".6"><path d="M0 372H800M0 404H800M0 438H800"/><path d="M120 342V372M300 372V404M520 372V404M660 342V372M200 404V438M440 404V438M700 404V438"/></g>
  <ellipse cx="400" cy="420" rx="250" ry="36" fill="#7a2236"/><ellipse cx="400" cy="420" rx="225" ry="28" fill="none" stroke="#e8b04a" stroke-width="3" stroke-dasharray="6 6"/>
  <ellipse cx="300" cy="150" rx="120" ry="90" fill="url(#lampglow)"/>

  <!-- bookshelf -->
  <rect x="30" y="55" width="180" height="285" rx="4" fill="#3a2416"/>
  <rect x="40" y="65" width="160" height="265" fill="#1e120c"/>
  <rect x="40" y="150" width="160" height="8" fill="#4b2f1c"/>
  <rect x="40" y="240" width="160" height="8" fill="#4b2f1c"/>
  <g id="decor"></g>
  <g id="books"></g>

  <!-- painting -->
  <g data-hs="painting" tabindex="0" role="button" data-label="Portrait: The Lady of the Moon" aria-label="Portrait of a lady beneath the moon">
    <rect x="245" y="95" width="150" height="150" rx="3" fill="#b98a2e"/>
    <rect x="253" y="103" width="134" height="134" fill="url(#canvas)"/>
    <circle cx="320" cy="150" r="27" fill="#e8dcb8"/>
    <path d="M262 237C264 200 292 188 320 188S376 200 378 237Z" fill="#7b2d5a"/>
    <ellipse cx="320" cy="170" rx="14" ry="18" fill="#d9b99b"/>
    <path d="M304 168C304 148 336 148 336 168C332 158 308 158 304 168Z" fill="#2b1a12"/>
    <path d="M314 178Q320 183 326 178" stroke="#7b2d2d" stroke-width="2" fill="none"/>
    <g class="uvdigits"><text x="268" y="140">7</text><text x="312" y="225">3</text><text x="355" y="145">9</text></g>
  </g>

  <!-- clock -->
  <g data-hs="clock" tabindex="0" role="button" data-label="Wall clock" aria-label="Wall clock, stopped">
    <circle cx="450" cy="95" r="44" fill="transparent"/>
    <circle cx="450" cy="95" r="38" fill="#f0e6c8" stroke="#6b4a1c" stroke-width="6"/>
    <g fill="#3a2a14" font-family="Bungee,sans-serif" font-size="11" text-anchor="middle"><text x="450" y="76">12</text><text x="474" y="99">3</text><text x="450" y="121">6</text><text x="426" y="99">9</text></g>
    <line x1="450" y1="95" x2="472.5" y2="82" stroke="#3a2a14" stroke-width="3" stroke-linecap="round"/>
    <line x1="450" y1="95" x2="464.7" y2="105.3" stroke="#a31d2f" stroke-width="4" stroke-linecap="round"/>
    <circle cx="450" cy="95" r="3.5" fill="#3a2a14"/>
    <path d="M434 112L444 98L441 90" stroke="#8a7a52" stroke-width="1" fill="none" opacity=".6"/>
  </g>

  <!-- cabinet -->
  <g data-hs="cabinet" id="cabinet" tabindex="0" role="button" data-label="Locked cabinet" aria-label="Locked cabinet with a brass keyhole">
    <rect x="500" y="170" width="95" height="170" rx="3" fill="#4b2e1d"/>
    <rect x="508" y="178" width="38" height="154" fill="#5d3a25" id="cabL"/>
    <rect x="550" y="178" width="38" height="154" fill="#5d3a25" id="cabR"/>
    <g id="cabOpen" display="none"><rect x="508" y="178" width="80" height="154" fill="#150c07"/><rect x="508" y="250" width="80" height="6" fill="#4b2e1d"/><circle cx="548" cy="232" r="9" fill="#a45bff" opacity=".35"/></g>
    <circle cx="548" cy="255" r="5" fill="#d9a441" id="keyhole"/>
    <rect x="546.5" y="257" width="3" height="9" fill="#150c07" id="keyslot"/>
  </g>

  <!-- desk -->
  <rect x="245" y="288" width="230" height="12" rx="2" fill="#6a4226"/>
  <rect x="252" y="300" width="216" height="45" fill="#4d2f1a"/>
  <g data-hs="drawer" id="drawer" tabindex="0" role="button" data-label="Desk drawer" aria-label="Desk drawer with a three-digit lock">
    <rect x="320" y="306" width="80" height="32" rx="3" fill="#6a4226" stroke="#2e1a0d" stroke-width="2"/>
    <circle cx="360" cy="322" r="4" fill="#d9a441"/>
    <rect x="344" y="310" width="32" height="7" rx="2" fill="#15110d"/>
  </g>
  <g data-hs="lamp" tabindex="0" role="button" data-label="Desk lamp" aria-label="Desk lamp">
    <rect x="266" y="276" width="22" height="12" fill="#2d2d2d"/><rect x="275" y="248" width="4" height="30" fill="#2d2d2d"/>
    <path d="M258 252L296 252L286 230L268 230Z" fill="#2f7f6e"/>
  </g>
  <g data-hs="globe" tabindex="0" role="button" data-label="Globe" aria-label="Globe">
    <rect x="428" y="276" width="26" height="12" rx="2" fill="#3a2416"/><rect x="439" y="262" width="4" height="16" fill="#3a2416"/>
    <circle cx="441" cy="248" r="18" fill="#3b78b5"/><path d="M430 240Q440 232 450 242Q444 254 434 252Z" fill="#6fae58"/>
  </g>

  <!-- door -->
  <rect x="684" y="190" width="14" height="30" rx="2" fill="#111"/>
  <circle cx="691" cy="198" r="3" fill="#d6254d" id="led"/>
  <g data-hs="door" tabindex="0" role="button" data-label="Exit door" aria-label="Exit door with a card reader">
    <rect x="705" y="85" width="80" height="255" fill="#2a1a0e"/>
    <rect x="710" y="90" width="70" height="250" fill="#6a4226"/>
    <rect x="720" y="105" width="50" height="90" fill="#7a4e2d" stroke="#3a2416" stroke-width="2"/>
    <rect x="720" y="210" width="50" height="110" fill="#7a4e2d" stroke="#3a2416" stroke-width="2"/>
    <circle cx="722" cy="205" r="5" fill="#d9a441"/>
    <rect x="720" y="62" width="50" height="18" rx="3" fill="#0e6b4f"/><text x="745" y="75" text-anchor="middle" font-family="Bungee,sans-serif" font-size="11" fill="#d8ffe9">EXIT</text>
  </g>

  <!-- floor safe -->
  <g data-hs="safe" id="safe" tabindex="0" role="button" data-label="Floor safe" aria-label="Floor safe with a combination dial">
    <rect x="605" y="352" width="90" height="82" rx="5" fill="#4d5560" stroke="#262b32" stroke-width="3"/>
    <rect x="613" y="360" width="74" height="66" rx="3" fill="#626b78" id="safeDoor"/>
    <g id="safeOpen" display="none"><rect x="613" y="360" width="74" height="66" rx="3" fill="#10131a"/><rect x="630" y="388" width="40" height="26" rx="2" fill="#2ee6c5" opacity=".85"/></g>
    <circle cx="650" cy="393" r="19" fill="#2f353d" stroke="#c9ced6" stroke-width="3" id="dial"/>
    <path d="M650 378V384M650 402V408M635 393H641M659 393H665" stroke="#c9ced6" stroke-width="2"/>
    <rect x="676" y="388" width="6" height="14" rx="2" fill="#c9ced6" id="safeHandle"/>
  </g>
</svg>`
});
})();
