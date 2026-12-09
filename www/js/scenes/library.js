/* Episode 4: The Restricted Stacks of Hollowmere Academy. The hardest set of the season. */
(function () {
"use strict";
var DB = window.DB;
var PLANETS = ["☿ Mercury", "♀ Venus", "♂ Mars", "♃ Jupiter", "♄ Saturn"];

function shelf(x0, x1, ybase, seed) {
  var s = "", x = x0, i = 0, pal = ["#6b2a3a", "#2a4a6b", "#3a6b3a", "#6b5a2a", "#4a2a6b", "#6b3a2a", "#2a5a5a", "#7a6a4a"];
  while (x < x1) {
    var w = 8 + ((i * 5 + seed) % 8), h = 30 + ((i * 11 + seed * 3) % 22);
    s += "<rect x=\"" + x + "\" y=\"" + (ybase - h) + "\" width=\"" + w + "\" height=\"" + h + "\" rx=\"1.5\" fill=\"" + pal[(i + seed) % pal.length] + "\"/>";
    if (i % 3 === 0) s += "<rect x=\"" + x + "\" y=\"" + (ybase - h + 5) + "\" width=\"" + w + "\" height=\"2\" fill=\"#d9b66a\" opacity=\".7\"/>";
    x += w + 1; i++;
  }
  return s;
}
function stairs(on) {
  var s = "", i;
  for (i = 0; i < 7; i++) {
    var x = 442 + i * 17, h = (i + 1) * 11, y = 340 - h, dx = 0, dy = 0;
    if (!on && i >= 4) { dx = 12 + (i - 4) * 7; dy = -30 - (i - 4) * 5; }
    s += "<rect x=\"" + (x + dx) + "\" y=\"" + (y + dy) + "\" width=\"17\" height=\"" + h + "\" fill=\"" + (i % 2 ? "#6b4a2a" : "#8a6238") + "\" stroke=\"#33200f\" stroke-width=\"1.5\"/>";
  }
  return s;
}
function candles() {
  var pts = [[120, 60], [330, 40], [520, 100], [610, 50], [760, 40], [880, 60], [1040, 50], [180, 150], [1120, 130], [450, 200]], s = "";
  pts.forEach(function (p, i) {
    s += "<g><animateTransform attributeName=\"transform\" type=\"translate\" values=\"0 0;0 -5;0 0\" dur=\"" + (3 + (i % 3)) + "s\" repeatCount=\"indefinite\"/>" +
      "<circle cx=\"" + p[0] + "\" cy=\"" + p[1] + "\" r=\"26\" fill=\"#ffd98a\" opacity=\".12\"/><rect x=\"" + (p[0] - 4) + "\" y=\"" + p[1] + "\" width=\"8\" height=\"22\" rx=\"1.5\" fill=\"#efe3c8\"/>" +
      "<path d=\"M" + p[0] + " " + (p[1] - 10) + "C" + (p[0] + 6) + " " + (p[1] - 3) + " " + (p[0] + 3) + " " + p[1] + " " + p[0] + " " + p[1] + "C" + (p[0] - 3) + " " + p[1] + " " + (p[0] - 6) + " " + (p[1] - 3) + " " + p[0] + " " + (p[1] - 10) + "Z\" fill=\"#ffb347\"/></g>";
  });
  return s;
}

DB.scenes.push({
  id: "library", num: 4, W: 1200, stars: 4,
  title: "The Restricted Stacks", tagline: "Hollowmere Academy, after midnight",
  briefing: ["CASE FILE 04", "The Restricted Stacks", "Hollowmere Academy, after midnight.", "The stairs move. The portraits talk. The Restricted Section is chained shut.", "Eighteen minutes. Nine locks. One book that does not want to be read."],
  blurb: "A wizard school’s library at midnight, two floors of moving stairs, riddling portraits and a very forbidden book. Nine rounds and no mercy.",
  emoji: "📚", art: ["#4a3548", "#6b2a3a"],
  time: 1080, rate: 20, roundBonus: 1100, hintCost: 2000, wrongCost: 400, hintTime: 60, escapeBonus: 5000, consolation: 600,
  revealColor: "12,8,34",
  intro: "Tonight’s set is the great library of a school for wizards, long after curfew. The stairs move, the portraits talk, and the Restricted Section is chained shut. Nine rounds stand between you and the door. Find the way out before the clock hits zero.",

  rounds: [
    { id: "ledger", name: "The Librarian’s Drawer", par: 120, needs: [], hints: [
      "The librarian’s drawer has a four-letter lock. The librarian left clues out in the open.",
      "The ledger says the code uses the first letters of the first four returns of the term. The returns board lists them in order.",
      "Old Charms, Wand Lore, Lunar Tides, Serpent Songs: O, W, L, S. Enter OWLS."] },
    { id: "runes", name: "The Rune Shelf", par: 70, needs: ["ledger"], hints: [
      "Something in the drawer was made for finding what hides.",
      "Hold the witchlight orb and tap the dusty shelf. Drag your finger across it. Look for glowing marks.",
      "Three runes glow on the shelf: 4, 7, 2."] },
    { id: "stairs", name: "The Moving Staircase", par: 60, needs: ["runes"], hints: [
      "The staircase is stuck between floors. A selector sits on the newel post.",
      "The selector has three dials. You found three numbers on the rune shelf.",
      "Set the dials to 4, 7, 2."] },
    { id: "portrait", name: "The Sleeping Portrait", par: 90, needs: ["stairs"], hints: [
      "Upstairs, a wizard sleeps in a painting. Wake him and he will ask you something.",
      "The riddle: speaks without a mouth, hears without ears, comes alive with wind. What answers when you call into the mountains?",
      "An echo."] },
    { id: "cauldron", name: "The Midnight Brew", par: 100, needs: ["portrait"], hints: [
      "The cauldron wants a recipe. The portrait kept one behind its frame.",
      "Check your notebook: the recipe lists three ingredients and how many of each. The jars above the cauldron match.",
      "Two Moonpetal, one Ember Scale, three Ashroot."] },
    { id: "orrery", name: "The Orrery", par: 90, needs: ["stairs"], hints: [
      "The orrery on the upper floor has three planet dials. A star chart nearby explains how to set them.",
      "The chart names three planets in confusion and asks for them in order of distance from the sun, nearest first.",
      "Mercury, Mars, Jupiter."] },
    { id: "brazier", name: "The Cold Brazier", par: 40, needs: ["cauldron"], hints: [
      "The brazier by the wall is cold. The brew left something that has never been cold for long.",
      "Hold the phoenix feather and tap the brazier.",
      "Phoenix feather on the brazier. Then read the wall."] },
    { id: "gate", name: "The Restricted Gate", par: 30, needs: ["orrery"], hints: [
      "The Restricted Section is chained shut. The padlock is moon-shaped.",
      "The orrery gave you a key shaped like a crescent. Hold it and tap the gate.",
      "Moon key on the gate."] },
    { id: "tome", name: "The Forbidden Tome", par: 60, needs: ["brazier", "gate"], final: true, hints: [
      "The tome wants a word. The fire wrote one on the wall.",
      "The letters on the wall are mirrored. Imagine holding a mirror up to them, and read from the other side.",
      "VESPER."] }
  ],

  items: {
    witchlight: { name: "Witchlight orb", icon: "🔮", desc: "A pearl-sized orb that glows when held. Hidden things shy away from its light. Drag it across the room." },
    feather:    { name: "Phoenix feather", icon: "🪶", desc: "Warm as a cooling coal and faintly red. It wants a hearth." },
    moonkey:    { name: "Moon key", icon: "🗝️", desc: "A silver key shaped like a crescent moon. It hums when it is near a lock." }
  },

  lines: {
    start: ["Welcome to the Restricted Stacks, {n}! Please keep your voice down. Or don’t. The cameras don’t care.", "Ladies and gentlemen, {n} is locked in a wizard library. The books are watching. Let’s play!"],
    ledgerOpen: ["The drawer pops. Inside: a glowing orb. Librarians always carry the good stuff."],
    runes: ["Three glowing runes! Somebody write them down. Quietly!"],
    stairs: ["The staircase groans, slides, and clicks into place. The upper floor is open!"],
    portrait: ["The wizard in the portrait snores himself awake. He had no idea it was that easy. Neither did we."],
    cauldron: ["The cauldron bubbles, hisses, and gives up a single feather. Naturally."],
    orrery: ["The planets align and the orrery gives up a silver key. Very astronomical!"],
    brazier: ["The feather catches and the brazier roars. Strange writing flickers up the wall. Something about that writing looks off."],
    gate: ["The chains fall away. The Restricted Section is open. Somewhere a book is giggling."]
  },

  secrets: [
    { id: "inkwell", x: 178, y: 274, text: "Glinting in the librarian’s inkwell, drowned in ink: a golden bolt." },
    { id: "candle",  x: 520, y: 112, text: "Wedged in the wax of a floating candle: a golden bolt. The candle seems proud." },
    { id: "orreryTop", x: 960, y: 128, text: "At the very top of the orrery, in place of a star: a golden bolt." }
  ],

  reveal: function (g) { return g.held() === "witchlight"; },
  label: function (id, lab, g) {
    if (id === "stairs" && g.flag("stairs")) return "Staircase (aligned)";
  },
  combos: {},

  on: {
    owl: function (g) { g.examine("The owl", "A stuffed owl on a brass perch. As you lean in, one glass eye swivels to follow you. You decide not to find out if that is a trick."); },
    board: function (g) {
      g.examine("Returns board", "A parchment board headed “RETURNED THIS TERM, in order”: 1. Old Charms of the North. 2. Wand Lore for Beginners. 3. Lunar Tides and You. 4. Serpent Songs. 5. A Gentle Guide to Gargoyles.", "Returns board, in order: Old Charms, Wand Lore, Lunar Tides, Serpent Songs, Gargoyles.");
    },
    ledger: function (g) {
      g.examine("The librarian’s ledger", "A fat ledger, open to a note scrawled in the margin: “Locked the drawer with the first letters of the first FOUR returns of the term, as usual. Check the board if you forget. — Librarian”", "Ledger: the drawer code is the first letters of the first four returns of the term.");
    },
    drawer: function (g) {
      if (g.flag("ledger")) return g.examine("The drawer", "Empty now, apart from a smell of old paper and a very small spider.");
      g.code({ id: "drawer", title: "The librarian’s drawer", intro: "A four-letter lock. The letters are worn from a thousand tired fingers.", answer: "OWLS", mode: "letters", onOk: function () {
        g.set("ledger"); g.give("witchlight"); g.clear("ledger", "ledgerOpen");
        g.loot("The drawer", "The lock clicks. Nestled on a velvet cloth: a small glowing orb.", "witchlight");
        g.note("The witchlight shows hidden things. Hold it and drag it across a shelf.");
      } });
    },
    shelf: function (g, held) {
      if (held === "witchlight") {
        if (!g.flag("runes")) {
          g.set("runes"); g.note("Runes on the shelf (left to right): 4, 7, 2."); g.clear("runes", "runes");
          g.modal("Hidden runes", "<p>The witchlight washes over the spines and three glowing runes swim to the surface, left to right: <b>4</b>, <b>7</b>, <b>2</b>.</p>");
        } else g.examine("The shelf", "4, 7, 2. The runes glow whenever the witchlight passes.");
      } else if (held) g.wrongTool();
      else g.examine("The rune shelf", "A shelf of dusty spellbooks, polished smooth in three oddly regular patches, as if something has been touched there for centuries.");
    },
    stairs: function (g) {
      if (g.flag("stairs")) return g.examine("The staircase", "Aligned and solid. It gives a small, self-satisfied creak.");
      var d = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
      g.wheels({ id: "stairs", title: "Floor selector", intro: "The staircase is stuck between floors. A brass selector on the newel post has three dials.", options: [d, d, d], answer: ["4", "7", "2"], go: "Send for the stairs", onOk: function () {
        g.set("stairs"); g.hide("stairsOff"); g.show("stairsOn"); g.clear("stairs", "stairs");
        g.note("The upper floor has a portrait, a star chart, a cauldron and an orrery.");
      } });
    },
    portrait: function (g) {
      if (!g.need("stairs", "The upper floor is out of reach. The staircase is stuck between floors.")) return;
      if (g.flag("portrait")) return g.examine("The portrait", "The wizard in the portrait snores softly. The recipe is still tucked behind the frame.");
      g.choice({ id: "portrait", title: "The sleeping portrait", intro: "The wizard cracks one eye and says: “I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?”",
        options: ["A ghost", "An echo", "A song", "A candle"], answer: 1, onOk: function () {
          g.set("portrait"); g.show("portraitOpen"); g.clear("portrait", "portrait");
          g.note("Recipe behind the portrait: 2 Moonpetal, 1 Ember Scale, 3 Ashroot.");
          g.modal("The portrait swings open", "<p>“An echo,” the wizard mumbles. “How rude.” The frame swings aside and behind it, pinned to the wall: <b>2 Moonpetal, 1 Ember Scale, 3 Ashroot.</b></p>");
        } });
    },
    chart: function (g) {
      if (!g.need("stairs", "The upper floor is out of reach. The staircase is stuck between floors.")) return;
      g.examine("The star chart", "A yellowed chart. Symbols: ☿ Mercury, ♀ Venus, ♂ Mars, ♃ Jupiter, ♄ Saturn. In the margin: “Mars, Jupiter and Mercury arrived all muddled. Seat them in order of their distance from the sun, nearest first.”", "Star chart: seat Mars, Jupiter and Mercury in order of distance from the sun, nearest first.");
    },
    cauldron: function (g) {
      if (!g.need("stairs", "The upper floor is out of reach. The staircase is stuck between floors.")) return;
      if (g.flag("cauldron")) return g.examine("The cauldron", "Cool and empty. Whatever it brewed is long gone.");
      if (!g.flag("portrait")) return g.examine("The cauldron", "A cold cauldron beside a shelf of three labelled jars: Moonpetal, Ember Scale, Ashroot. You have no idea how much of each to add.");
      g.quant({ id: "cauldron", title: "The midnight brew", intro: "Three jars hang above the cauldron. How much of each does the recipe call for?", rows: [
        { icon: "🌙", label: "Moonpetal" }, { icon: "🔥", label: "Ember Scale" }, { icon: "🌿", label: "Ashroot" }
      ], answer: [2, 1, 3], go: "Brew", onOk: function () {
        g.set("cauldron"); g.give("feather"); g.show("brew"); g.clear("cauldron", "cauldron");
        g.loot("The midnight brew", "The mixture hisses, glows, and settles. In the bottom of the cauldron: a single warm feather.", "feather");
        g.note("The feather is for a fire. Find a cold one.");
      } });
    },
    orrery: function (g) {
      if (!g.need("stairs", "The upper floor is out of reach. The staircase is stuck between floors.")) return;
      if (g.flag("orrery")) return g.examine("The orrery", "The planets turn serenely, as though nothing happened.");
      g.wheels({ id: "orrery", title: "The orrery", intro: "Three dials seat the three travellers. The chart says: nearest to the sun first.", options: [PLANETS, PLANETS, PLANETS],
        answer: ["☿ Mercury", "♂ Mars", "♃ Jupiter"], go: "Align", onOk: function () {
          g.set("orrery"); g.give("moonkey"); g.clear("orrery", "orrery");
          g.loot("The orrery", "The planets glide into line and a drawer in the stand pops open: a silver key in the shape of a crescent moon.", "moonkey");
          g.note("The Restricted gate has a moon-shaped padlock.");
        } });
    },
    brazier: function (g, held) {
      if (g.flag("brazier")) return g.examine("The brazier", "It burns with a steady, thoughtful glow. The wall behind it is covered in writing.");
      if (held === "feather") {
        g.set("brazier"); g.take("feather"); g.show("flame"); g.show("wallWord");
        g.note("Fire-writing on the wall: the letters are MIRRORED. Read them as in a mirror.");
        g.clear("brazier", "brazier");
        return g.modal("The brazier ignites", "<p>The feather catches in a roar of gold. The firelight flings six glowing letters across the wall, but they are all backwards.</p>");
      }
      if (held) return g.wrongTool();
      g.examine("The brazier", "A cast-iron brazier on three clawed feet. It is stone cold. It looks like it is waiting for a very particular kind of spark.");
    },
    wall: function (g) {
      if (!g.flag("brazier")) return g.examine("The pale wall", "A smooth, pale stretch of stone beneath the mezzanine. It looks like a good place for a shadow to land.");
      g.examine("The glowing wall", "Six letters glow on the wall, all mirrored. If you held a mirror up to them, they would read from the other side.", "Wall letters are mirrored. Read them back to front.");
    },
    gate: function (g, held) {
      if (g.flag("gate")) return g.examine("The gate", "Standing open. A draught of old magic drifts out.");
      if (held === "moonkey") {
        g.set("gate"); g.take("moonkey"); g.hide("chain"); g.show("gateOpen"); g.clear("gate", "gate"); return;
      }
      if (held) return g.wrongTool();
      g.examine("The Restricted gate", "A tall iron gate wound in heavy chain. The padlock is shaped like a crescent moon. Behind it, a lectern holds a large and unfriendly book.", "Restricted gate: crescent-moon padlock.");
    },
    tome: function (g) {
      if (!g.flag("gate")) return g.examine("The tome", "A huge book on a lectern behind the chained gate. It is far out of reach. It seems to be breathing.");
      g.code({ id: "tome", title: "The Forbidden Tome", intro: "The tome’s cover is shut with a six-letter word-lock. Say what the fire wrote.", answer: "VESPER", mode: "letters", onOk: function () {
        g.set("escaped"); g.clear("tome");
      } });
    }
  },

  init: function (g) {
    g.hide("stairsOn"); g.hide("portraitOpen"); g.hide("brew"); g.hide("flame"); g.hide("wallWord"); g.hide("gateOpen");
  },

  svg: "<svg id=\"scene\" viewBox=\"0 0 1200 480\" role=\"group\" aria-label=\"The Restricted Stacks library\">" +
"<defs>" +
 "<linearGradient id=\"lb-wall\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#241a2c\"/><stop offset=\"1\" stop-color=\"#4a3548\"/></linearGradient>" +
 "<linearGradient id=\"lb-floor\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4a2f20\"/><stop offset=\"1\" stop-color=\"#1c110b\"/></linearGradient>" +
 "<linearGradient id=\"lb-moon\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#8fa8ff\"/><stop offset=\"1\" stop-color=\"#4a3a8a\"/></linearGradient>" +
 "<linearGradient id=\"lb-under\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".6\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".05\"/></linearGradient>" +
 "<radialGradient id=\"lb-glow\"><stop offset=\"0\" stop-color=\"#ffcf70\" stop-opacity=\".5\"/><stop offset=\"1\" stop-color=\"#ffcf70\" stop-opacity=\"0\"/></radialGradient>" +
"</defs>" +
"<rect width=\"1200\" height=\"345\" fill=\"url(#lb-wall)\"/>" +
"<g stroke=\"#1a1220\" stroke-width=\"2\" opacity=\".5\"><path d=\"M0 70H1200M60 0V345M180 0V345M340 0V345M560 0V345M760 0V345M960 0V345M1100 0V345\"/></g>" +
"<g><path d=\"M452 190V90C452 40 540 40 540 90V190Z\" fill=\"url(#lb-moon)\" stroke=\"#6b4a2a\" stroke-width=\"6\"/><path d=\"M496 44V190M452 110H540M452 150H540\" stroke=\"#6b4a2a\" stroke-width=\"3\"/><circle cx=\"516\" cy=\"84\" r=\"11\" fill=\"#f3ecc8\"/></g>" +
"<g><path d=\"M1100 190V110C1100 70 1170 70 1170 110V190Z\" fill=\"url(#lb-moon)\" stroke=\"#6b4a2a\" stroke-width=\"6\"/><path d=\"M1135 74V190M1100 140H1170\" stroke=\"#6b4a2a\" stroke-width=\"3\"/></g>" +
"<rect y=\"340\" width=\"1200\" height=\"140\" fill=\"url(#lb-floor)\"/><g stroke=\"#150c07\" stroke-width=\"2\" opacity=\".6\"><path d=\"M0 372H1200M0 408H1200M0 446H1200\"/></g>" +
"<path d=\"M120 470L260 356H1000L1130 470Z\" fill=\"#6b1f2e\" opacity=\".75\"/><path d=\"M160 466L284 364H976L1092 466\" fill=\"none\" stroke=\"#d9b66a\" stroke-width=\"3\" stroke-dasharray=\"8 8\" opacity=\".6\"/>" +
"<ellipse cx=\"120\" cy=\"200\" rx=\"130\" ry=\"130\" fill=\"url(#lb-glow)\" opacity=\".4\"/>" +
/* returns board */
"<g data-hs=\"board\" tabindex=\"0\" role=\"button\" data-label=\"Returns board\" aria-label=\"Returns board\">" +
 "<rect x=\"36\" y=\"76\" width=\"170\" height=\"150\" rx=\"4\" fill=\"#6b4a2a\"/><rect x=\"44\" y=\"84\" width=\"154\" height=\"134\" fill=\"#e6d8b0\"/>" +
 "<g font-family=\"Georgia,serif\" fill=\"#3a2a1a\" font-size=\"9\"><text x=\"121\" y=\"102\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"10\">RETURNED THIS TERM</text><text x=\"54\" y=\"124\">1. Old Charms of the North</text><text x=\"54\" y=\"144\">2. Wand Lore for Beginners</text><text x=\"54\" y=\"164\">3. Lunar Tides and You</text><text x=\"54\" y=\"184\">4. Serpent Songs</text><text x=\"54\" y=\"204\">5. Guide to Gargoyles</text></g>" +
"</g>" +
/* librarian desk */
"<rect x=\"26\" y=\"284\" width=\"186\" height=\"14\" rx=\"3\" fill=\"#7a5632\"/><rect x=\"34\" y=\"298\" width=\"170\" height=\"72\" fill=\"#4a2f1a\"/><g stroke=\"#2b190d\" stroke-width=\"3\"><path d=\"M34 370H204\"/></g>" +
"<g data-hs=\"drawer\" id=\"drawer\" tabindex=\"0\" role=\"button\" data-label=\"Desk drawer\" aria-label=\"Desk drawer with a four-letter lock\"><rect x=\"64\" y=\"308\" width=\"110\" height=\"40\" rx=\"3\" fill=\"#6a4426\" stroke=\"#2e1a0d\" stroke-width=\"2\"/><rect x=\"102\" y=\"320\" width=\"36\" height=\"10\" rx=\"2\" fill=\"#15110d\"/><g fill=\"#d9a441\"><circle cx=\"108\" cy=\"325\" r=\"1.8\"/><circle cx=\"116\" cy=\"325\" r=\"1.8\"/><circle cx=\"124\" cy=\"325\" r=\"1.8\"/><circle cx=\"132\" cy=\"325\" r=\"1.8\"/></g></g>" +
"<g data-hs=\"ledger\" tabindex=\"0\" role=\"button\" data-label=\"Ledger\" aria-label=\"Open ledger\"><rect x=\"42\" y=\"268\" width=\"64\" height=\"18\" fill=\"transparent\"/><path d=\"M46 284L74 272L102 284L74 288Z\" fill=\"#efe3c8\" stroke=\"#8a6a1f\" stroke-width=\"1.5\"/><path d=\"M52 282L74 275M62 284L88 278\" stroke=\"#6a5a3a\" stroke-width=\".8\"/></g>" +
"<g><rect x=\"168\" y=\"264\" width=\"16\" height=\"20\" rx=\"3\" fill=\"#222\" stroke=\"#555\"/><path d=\"M176 264L190 244\" stroke=\"#efe3c8\" stroke-width=\"3\"/><path d=\"M190 244L196 238L194 248Z\" fill=\"#efe3c8\"/></g>" +
"<g data-hs=\"owl\" tabindex=\"0\" role=\"button\" data-label=\"Owl\" aria-label=\"Stuffed owl\"><rect x=\"186\" y=\"248\" width=\"26\" height=\"38\" fill=\"transparent\"/><path d=\"M190 284C186 262 192 252 200 252C208 252 212 262 208 284Z\" fill=\"#8a6a4a\" stroke=\"#4a3a2a\" stroke-width=\"1.5\"/><circle cx=\"196\" cy=\"262\" r=\"4\" fill=\"#fff\"/><circle cx=\"204\" cy=\"262\" r=\"4\" fill=\"#fff\"/><circle cx=\"196\" cy=\"262\" r=\"1.8\" fill=\"#111\"/><circle cx=\"204\" cy=\"262\" r=\"1.8\" fill=\"#111\"/><path d=\"M198 266L202 266L200 270Z\" fill=\"#d9a441\"/></g>" +
/* rune shelf */
"<rect x=\"230\" y=\"64\" width=\"204\" height=\"280\" rx=\"4\" fill=\"#3a2416\"/><rect x=\"240\" y=\"74\" width=\"184\" height=\"260\" fill=\"#1a100a\"/>" +
"<rect x=\"240\" y=\"150\" width=\"184\" height=\"7\" fill=\"#5a3a20\"/><rect x=\"240\" y=\"240\" width=\"184\" height=\"7\" fill=\"#5a3a20\"/><rect x=\"240\" y=\"330\" width=\"184\" height=\"6\" fill=\"#5a3a20\"/>" +
"<g>" + shelf(244, 420, 150, 3) + shelf(244, 420, 240, 7) + shelf(244, 420, 330, 11) + "</g>" +
"<g data-hs=\"shelf\" id=\"shelf\" tabindex=\"0\" role=\"button\" data-label=\"Rune shelf\" aria-label=\"Dusty bookshelf\"><rect x=\"236\" y=\"70\" width=\"192\" height=\"268\" fill=\"transparent\"/>" +
 "<g class=\"uvdigits\" id=\"runesG\"><text x=\"280\" y=\"204\">4</text><text x=\"330\" y=\"204\">7</text><text x=\"380\" y=\"204\">2</text></g></g>" +
/* moving staircase */
"<g id=\"stairsOff\">" + stairs(false) + "</g><g id=\"stairsOn\">" + stairs(true) + "</g>" +
"<g data-hs=\"stairs\" id=\"stairs\" tabindex=\"0\" role=\"button\" data-label=\"Staircase selector\" aria-label=\"Staircase with a floor selector\"><rect x=\"444\" y=\"228\" width=\"120\" height=\"118\" fill=\"transparent\"/><rect x=\"436\" y=\"298\" width=\"12\" height=\"44\" fill=\"#5a3a20\"/><rect x=\"428\" y=\"290\" width=\"28\" height=\"18\" rx=\"3\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/><g fill=\"#1a1a1a\"><rect x=\"431\" y=\"293\" width=\"7\" height=\"11\"/><rect x=\"439\" y=\"293\" width=\"7\" height=\"11\"/><rect x=\"447\" y=\"293\" width=\"7\" height=\"11\"/></g></g>" +
/* mezzanine: back objects */
"<rect x=\"540\" y=\"262\" width=\"490\" height=\"18\" fill=\"#6b4a2a\" stroke=\"#33200f\" stroke-width=\"2\"/><rect x=\"540\" y=\"280\" width=\"490\" height=\"62\" fill=\"url(#lb-under)\"/>" +
"<g fill=\"#4a2f1a\"><rect x=\"556\" y=\"280\" width=\"14\" height=\"62\"/><rect x=\"700\" y=\"280\" width=\"14\" height=\"62\"/><rect x=\"850\" y=\"280\" width=\"14\" height=\"62\"/><rect x=\"1006\" y=\"280\" width=\"14\" height=\"62\"/></g>" +
"<g data-hs=\"portrait\" id=\"portrait\" tabindex=\"0\" role=\"button\" data-label=\"Sleeping portrait\" aria-label=\"Portrait of a sleeping wizard\">" +
 "<rect x=\"590\" y=\"84\" width=\"112\" height=\"150\" rx=\"4\" fill=\"#b98a2e\" stroke=\"#6b4a12\" stroke-width=\"3\"/><rect x=\"600\" y=\"94\" width=\"92\" height=\"130\" fill=\"#2a2f5a\"/>" +
 "<path d=\"M606 222C610 188 632 176 646 176S682 188 686 222Z\" fill=\"#5a2d7a\"/><circle cx=\"646\" cy=\"152\" r=\"22\" fill=\"#e0b99a\"/><path d=\"M622 150C626 124 666 124 670 150C664 138 628 138 622 150Z\" fill=\"#e8e8f0\"/><path d=\"M624 160C628 186 664 186 668 160C660 176 632 176 624 160Z\" fill=\"#e8e8f0\"/>" +
 "<path d=\"M634 150Q638 153 642 150M650 150Q654 153 658 150\" stroke=\"#3a2a1a\" stroke-width=\"2\" fill=\"none\"/><path d=\"M614 118L646 90L678 118Z\" fill=\"#3a2a7a\"/><text x=\"676\" y=\"130\" font-family=\"Bungee,sans-serif\" font-size=\"12\" fill=\"#cfd6ff\" opacity=\".8\">z</text>" +
 "<g id=\"portraitOpen\"><rect x=\"600\" y=\"94\" width=\"92\" height=\"130\" fill=\"#1a100a\"/><rect x=\"612\" y=\"108\" width=\"68\" height=\"98\" fill=\"#efe3c8\"/><g font-family=\"Georgia,serif\" font-size=\"9\" fill=\"#3a2a1a\"><text x=\"646\" y=\"126\" text-anchor=\"middle\" font-weight=\"700\">RECIPE</text><text x=\"618\" y=\"148\">2 Moonpetal</text><text x=\"618\" y=\"166\">1 Ember Scale</text><text x=\"618\" y=\"184\">3 Ashroot</text></g></g>" +
"</g>" +
"<g data-hs=\"chart\" tabindex=\"0\" role=\"button\" data-label=\"Star chart\" aria-label=\"Star chart\"><rect x=\"722\" y=\"140\" width=\"68\" height=\"116\" fill=\"transparent\"/><path d=\"M730 152H782V240H730Z\" fill=\"#e6d8b0\" stroke=\"#8a6a1f\" stroke-width=\"2\"/><g fill=\"#3a2a1a\"><circle cx=\"744\" cy=\"170\" r=\"1.8\"/><circle cx=\"762\" cy=\"184\" r=\"1.8\"/><circle cx=\"750\" cy=\"206\" r=\"1.8\"/><circle cx=\"768\" cy=\"222\" r=\"1.8\"/></g><path d=\"M744 170L762 184L750 206L768 222\" stroke=\"#3a2a1a\" stroke-width=\".8\" fill=\"none\"/><path d=\"M756 240V262\" stroke=\"#5a3a20\" stroke-width=\"4\"/></g>" +
/* cauldron + jars */
"<g data-hs=\"cauldron\" id=\"cauldron\" tabindex=\"0\" role=\"button\" data-label=\"Cauldron\" aria-label=\"Cauldron with three labelled jars\"><rect x=\"796\" y=\"116\" width=\"112\" height=\"150\" fill=\"transparent\"/>" +
 "<rect x=\"796\" y=\"164\" width=\"112\" height=\"6\" fill=\"#5a3a20\"/>" +
 "<g><rect x=\"806\" y=\"128\" width=\"22\" height=\"34\" rx=\"5\" fill=\"#cfd6ff\" opacity=\".75\"/><text x=\"817\" y=\"150\" text-anchor=\"middle\" font-size=\"14\">🌙</text><rect x=\"841\" y=\"128\" width=\"22\" height=\"34\" rx=\"5\" fill=\"#ff9a4a\" opacity=\".75\"/><text x=\"852\" y=\"150\" text-anchor=\"middle\" font-size=\"14\">🔥</text><rect x=\"876\" y=\"128\" width=\"22\" height=\"34\" rx=\"5\" fill=\"#6fbf6a\" opacity=\".75\"/><text x=\"887\" y=\"150\" text-anchor=\"middle\" font-size=\"14\">🌿</text></g>" +
 "<path d=\"M814 222C814 200 898 200 898 222C898 258 880 262 856 262C832 262 814 258 814 222Z\" fill=\"#1c1c24\" stroke=\"#555\" stroke-width=\"3\"/><ellipse cx=\"856\" cy=\"206\" rx=\"42\" ry=\"7\" fill=\"#2a6a4a\"/>" +
 "<g id=\"brew\" fill=\"#8ff0b8\" opacity=\".8\"><circle cx=\"840\" cy=\"196\" r=\"5\"/><circle cx=\"860\" cy=\"188\" r=\"4\"/><circle cx=\"876\" cy=\"198\" r=\"3\"/></g><path d=\"M826 262L818 276M886 262L894 276\" stroke=\"#555\" stroke-width=\"4\"/>" +
"</g>" +
/* orrery */
"<g data-hs=\"orrery\" id=\"orrery\" tabindex=\"0\" role=\"button\" data-label=\"Orrery\" aria-label=\"Orrery\"><rect x=\"918\" y=\"110\" width=\"100\" height=\"152\" fill=\"transparent\"/>" +
 "<path d=\"M968 262V212\" stroke=\"#8a6a1f\" stroke-width=\"5\"/><ellipse cx=\"968\" cy=\"262\" rx=\"26\" ry=\"6\" fill=\"#8a6a1f\"/>" +
 "<g fill=\"none\" stroke=\"#d9a441\" stroke-width=\"2.5\"><ellipse cx=\"968\" cy=\"170\" rx=\"46\" ry=\"14\"/><ellipse cx=\"968\" cy=\"170\" rx=\"30\" ry=\"34\" transform=\"rotate(20 968 170)\"/><ellipse cx=\"968\" cy=\"170\" rx=\"46\" ry=\"46\" stroke-dasharray=\"4 5\" opacity=\".7\"/></g>" +
 "<circle cx=\"968\" cy=\"170\" r=\"10\" fill=\"#ffd447\"/><circle cx=\"1010\" cy=\"166\" r=\"5\" fill=\"#d9743a\"/><circle cx=\"942\" cy=\"182\" r=\"4\" fill=\"#8aa0c8\"/><circle cx=\"980\" cy=\"140\" r=\"6\" fill=\"#c9a070\"/><circle cx=\"952\" cy=\"150\" r=\"3\" fill=\"#e8e0d0\"/>" +
"</g>" +
/* balustrade (decor, not tappable) */
"<g pointer-events=\"none\" opacity=\".92\"><rect x=\"560\" y=\"246\" width=\"460\" height=\"6\" rx=\"2\" fill=\"#6b4a2a\"/><g fill=\"#5a3a20\">" +
 [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22].map(function (i) { return "<rect x=\"" + (566 + i * 20) + "\" y=\"252\" width=\"5\" height=\"11\"/>"; }).join("") + "</g></g>" +
/* brazier + wall */
"<g data-hs=\"brazier\" id=\"brazier\" tabindex=\"0\" role=\"button\" data-label=\"Brazier\" aria-label=\"Cold brazier\"><rect x=\"594\" y=\"350\" width=\"92\" height=\"90\" fill=\"transparent\"/>" +
 "<path d=\"M606 432L620 398M674 432L660 398M640 432V404\" stroke=\"#33353d\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M604 382C604 402 676 402 676 382Z\" fill=\"#33353d\" stroke=\"#1c1c24\" stroke-width=\"3\"/><ellipse cx=\"640\" cy=\"382\" rx=\"36\" ry=\"7\" fill=\"#1c1c24\"/>" +
 "<g id=\"flame\"><path d=\"M640 376C618 366 632 346 640 330C648 346 662 366 640 376Z\" fill=\"#ffb347\"/><path d=\"M640 374C628 368 636 354 640 346C644 354 652 368 640 374Z\" fill=\"#fff2b0\"/><ellipse cx=\"640\" cy=\"360\" rx=\"50\" ry=\"40\" fill=\"#ffb347\" opacity=\".2\"/></g>" +
"</g>" +
"<g data-hs=\"wall\" id=\"wall\" tabindex=\"0\" role=\"button\" data-label=\"The wall\" aria-label=\"Pale wall under the mezzanine\"><rect x=\"726\" y=\"306\" width=\"190\" height=\"104\" rx=\"8\" fill=\"#150f1d\" stroke=\"#3a2f48\" stroke-width=\"3\"/>" +
 "<g id=\"wallWord\"><text transform=\"translate(821,374) scale(-1,1)\" text-anchor=\"middle\" font-family=\"Georgia,serif\" font-size=\"42\" font-weight=\"700\" fill=\"#ffd447\" letter-spacing=\"4\" style=\"filter:drop-shadow(0 0 7px #ff9a2a)\">VESPER</text></g></g>" +
/* gate + tome */
"<g data-hs=\"tome\" id=\"tome\" tabindex=\"0\" role=\"button\" data-label=\"Forbidden tome\" aria-label=\"Forbidden tome on a lectern\"><rect x=\"1020\" y=\"336\" width=\"90\" height=\"100\" fill=\"transparent\"/>" +
 "<path d=\"M1036 436L1046 392H1094L1104 436Z\" fill=\"#4a2f1a\" stroke=\"#2b190d\" stroke-width=\"2\"/><rect x=\"1040\" y=\"378\" width=\"60\" height=\"18\" rx=\"3\" fill=\"#3a1a4a\" stroke=\"#a45bff\" stroke-width=\"2\"/><path d=\"M1046 380L1094 380\" stroke=\"#d9a441\" stroke-width=\"2\"/><circle cx=\"1070\" cy=\"387\" r=\"4\" fill=\"#d9a441\"/>" +
"</g>" +
"<g data-hs=\"gate\" id=\"gate\" tabindex=\"0\" role=\"button\" data-label=\"Restricted gate\" aria-label=\"Chained Restricted gate\"><rect x=\"930\" y=\"272\" width=\"100\" height=\"168\" fill=\"transparent\"/>" +
 "<g stroke=\"#23252d\" stroke-width=\"5\"><path d=\"M940 288V440M962 282V440M984 278V440M1006 282V440M1028 288V440\"/><path d=\"M934 292H1034\" stroke-width=\"7\"/></g>" +
 "<g id=\"chain\" stroke=\"#8a8e99\" stroke-width=\"6\" fill=\"none\" stroke-linecap=\"round\" stroke-dasharray=\"10 5\"><path d=\"M934 330L1034 390\"/><path d=\"M934 390L1034 330\"/></g><g id=\"lockG\" transform=\"translate(0,84)\"><path d=\"M984 262a14 14 0 1 0 0 28a11 11 0 1 1 0 -28z\" fill=\"#cfd6ff\" stroke=\"#6a74b8\" stroke-width=\"2\"/></g>" +
 "<g id=\"gateOpen\"><path d=\"M930 276L910 296V440L930 440Z\" fill=\"#23252d\" opacity=\".8\"/></g>" +
"</g>" +
"<g pointer-events=\"none\">" + candles() + "</g>" +
"</svg>"
});
})();
