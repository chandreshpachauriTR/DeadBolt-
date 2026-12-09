/* Episode 3: The Palace Garden. The gates have been locked at dusk and the Duchess's crown is missing. */
(function () {
"use strict";
var DB = window.DB;

var LANTERNS = [
  { id: "blue", c: "#4a7fd6", n: "Blue lantern" },
  { id: "red",  c: "#d64545", n: "Red lantern" },
  { id: "pink", c: "#f08cb4", n: "Pink lantern" },
  { id: "gold", c: "#f2c14e", n: "Gold lantern" },
  { id: "white", c: "#f4f1e6", n: "White lantern" }
];
var LANTERN_ORDER = ["pink", "white", "red"];
var STATUES = {
  spring: { x: 165, n: "Spring", fr: "Printemps", rn: "IV", body: "#9fd49a", col: "#4a9a52" },
  summer: { x: 240, n: "Summer", fr: "Été", rn: "IX", body: "#f6cf7a", col: "#d99a1c" },
  autumn: { x: 315, n: "Autumn", fr: "Automne", rn: "I", body: "#e1a27a", col: "#b8602b" },
  winter: { x: 390, n: "Winter", fr: "Hiver", rn: "VI", body: "#cfe0f2", col: "#6a8fb8" }
};

function hedgeTop() {
  var s = "";
  for (var x = -10; x < 1120; x += 34) s += "<circle cx=\"" + x + "\" cy=\"" + (206 + ((x * 7) % 9)) + "\" r=\"26\"/>";
  return s;
}
function palace() {
  var s = "", i;
  s += "<rect x=\"60\" y=\"118\" width=\"980\" height=\"110\" fill=\"#5f5683\"/><rect x=\"440\" y=\"86\" width=\"220\" height=\"142\" fill=\"#6b6190\"/>";
  s += "<path d=\"M440 86L550 40L660 86Z\" fill=\"#4d4570\"/><circle cx=\"550\" cy=\"92\" r=\"13\" fill=\"#ffd98a\"/>";
  s += "<rect x=\"36\" y=\"96\" width=\"58\" height=\"132\" fill=\"#6b6190\"/><path d=\"M36 96L65 64L94 96Z\" fill=\"#4d4570\"/>";
  s += "<rect x=\"1006\" y=\"96\" width=\"58\" height=\"132\" fill=\"#6b6190\"/><path d=\"M1006 96L1035 64L1064 96Z\" fill=\"#4d4570\"/>";
  for (i = 0; i < 18; i++) { var x = 90 + i * 52; if (x > 420 && x < 690) continue; s += "<rect x=\"" + x + "\" y=\"140\" width=\"14\" height=\"26\" rx=\"7\" fill=\"" + (i % 3 === 1 ? "#33305a" : "#ffd98a") + "\"/><rect x=\"" + x + "\" y=\"184\" width=\"14\" height=\"26\" rx=\"7\" fill=\"" + (i % 4 === 2 ? "#ffd98a" : "#33305a") + "\"/>"; }
  for (i = 0; i < 5; i++) s += "<rect x=\"" + (468 + i * 40) + "\" y=\"132\" width=\"16\" height=\"34\" rx=\"8\" fill=\"#ffd98a\"/><rect x=\"" + (468 + i * 40) + "\" y=\"184\" width=\"16\" height=\"30\" rx=\"8\" fill=\"#ffd98a\"/>";
  return s;
}
function statueSvg(id) {
  var s = STATUES[id], x = s.x;
  return "<g data-hs=\"statue:" + id + "\" tabindex=\"0\" role=\"button\" data-label=\"Statue of " + s.n + "\" aria-label=\"Statue of " + s.n + "\">" +
    "<rect x=\"" + (x - 27) + "\" y=\"148\" width=\"54\" height=\"184\" fill=\"transparent\"/>" +
    "<rect x=\"" + (x - 24) + "\" y=\"278\" width=\"48\" height=\"54\" rx=\"3\" fill=\"#b7b2a6\" stroke=\"#8a857a\" stroke-width=\"2\"/>" +
    "<rect x=\"" + (x - 15) + "\" y=\"290\" width=\"30\" height=\"22\" rx=\"2\" fill=\"#d9d4c6\" stroke=\"#8a857a\"/><text x=\"" + x + "\" y=\"306\" text-anchor=\"middle\" font-family=\"Georgia,serif\" font-size=\"13\" font-weight=\"700\" fill=\"#4a463e\">" + s.rn + "</text>" +
    "<path d=\"M" + (x - 18) + " 278C" + (x - 18) + " 238 " + (x - 10) + " 214 " + x + " 214C" + (x + 10) + " 214 " + (x + 18) + " 238 " + (x + 18) + " 278Z\" fill=\"#e8e4da\" stroke=\"#a39e92\" stroke-width=\"2\"/>" +
    "<circle cx=\"" + x + "\" cy=\"196\" r=\"13\" fill=\"#e8e4da\" stroke=\"#a39e92\" stroke-width=\"2\"/>" +
    "<path d=\"M" + (x - 15) + " 192C" + (x - 14) + " 178 " + (x + 14) + " 178 " + (x + 15) + " 192\" fill=\"" + s.col + "\"/>" +
    "<circle cx=\"" + (x + 20) + "\" cy=\"236\" r=\"9\" fill=\"" + s.body + "\" stroke=\"" + s.col + "\" stroke-width=\"2\"/></g>";
}
function lanternSvg() {
  return LANTERNS.map(function (l, i) {
    var x = 724 + i * 36;
    return "<g data-hs=\"lantern:" + l.id + "\" class=\"lantern\" tabindex=\"0\" role=\"button\" data-label=\"" + l.n + "\" aria-label=\"" + l.n + "\">" +
      "<rect x=\"" + (x - 16) + "\" y=\"350\" width=\"32\" height=\"64\" fill=\"transparent\"/>" +
      "<path d=\"M" + x + " 350V366\" stroke=\"#2b190d\" stroke-width=\"2\"/><path d=\"M" + (x - 9) + " 370L" + x + " 364L" + (x + 9) + " 370Z\" fill=\"#3a2416\"/>" +
      "<rect x=\"" + (x - 10) + "\" y=\"370\" width=\"20\" height=\"28\" rx=\"5\" fill=\"" + l.c + "\" stroke=\"#3a2416\" stroke-width=\"2\"/>" +
      "<ellipse cx=\"" + x + "\" cy=\"384\" rx=\"22\" ry=\"22\" fill=\"" + l.c + "\" opacity=\".18\"/>" +
      "<rect x=\"" + (x - 7) + "\" y=\"398\" width=\"14\" height=\"4\" rx=\"1\" fill=\"#3a2416\"/></g>";
  }).join("");
}

DB.scenes.push({
  id: "garden", num: 3, W: 1100, stars: 3,
  title: "The Palace Garden", tagline: "Dusk at the Orangerie",
  briefing: ["CASE FILE 03", "The Palace Garden", "Dusk at the Orangerie. The gates have locked behind you.", "The Duchess’s crown is missing, and the garden has plenty to say about it.", "Sixteen minutes. Eight locks. Two trails of clues, running side by side."],
  blurb: "The royal gates lock at dusk, the Duchess’s crown is missing, and two puzzle chains run side by side. Gather clues from statues, fountains and roses.",
  emoji: "🏰", art: ["#e8a06a", "#3b6b3a"],
  time: 960, rate: 15, roundBonus: 900, hintCost: 1500, wrongCost: 300, hintTime: 45, escapeBonus: 3000, consolation: 450,
  revealColor: "10,20,10",
  intro: "Tonight’s set is a palace garden at dusk. The gates have locked, the Duchess’s crown is missing, and the garden has plenty to say. Two chains of clues run side by side. Find the way out before the clock hits zero.",

  rounds: [
    { id: "shed", name: "The Gardener’s Shed", par: 120, needs: [], hints: [
      "The shed’s padlock has three digits. Somebody left a reminder of the code.",
      "Read the note on the bench. It names three seasons. The statues’ plaques will tell you their numbers, in Roman numerals.",
      "Summer (IX), Winter (VI), Spring (IV). Enter 9, 6, 4."] },
    { id: "fountain", name: "The Royal Fountain", par: 90, needs: [], hints: [
      "The fountain is dry. Three valves feed it, and the plaque on it has rules.",
      "Rules: never A with B. C only if B is shut. At least two open. Try every combination in your head.",
      "Open A and C. Keep B closed."] },
    { id: "greenhouse", name: "The Overgrown Greenhouse", par: 80, needs: ["shed", "fountain"], hints: function (g) {
      return g.flag("vines")
        ? { k: ":key", list: ["The vines are gone and a silver keyhole glints.", "A silver key came out of the fountain. Hold it and tap the greenhouse.", "Silver key on the greenhouse door."] }
        : { k: ":vines", list: ["The greenhouse door is choked with vines.", "You took something sharp from the shed. Hold it and tap the greenhouse.", "Shears on the greenhouse. Then the silver key."] };
    } },
    { id: "sundial", name: "The Silent Sundial", par: 50, needs: ["greenhouse"], hints: [
      "The sundial has a plate, but it casts no shadow. Something is missing from it.",
      "The greenhouse gave you a brass blade. Hold it and tap the sundial.",
      "Brass gnomon on the sundial."] },
    { id: "roses", name: "The Thirsty Roses", par: 70, needs: ["shed", "fountain"], hints: function (g) {
      return g.has("canfull")
        ? { k: ":pour", list: ["The can is full. The roses are dying.", "Hold the full watering can and tap the rose arbor.", "Full can on the rose arbor."] }
        : { k: ":fill", list: ["The roses by the arbor are withered and dry.", "The watering can from the shed is empty. The fountain is running now.", "Hold the empty can and tap the fountain to fill it, then water the roses."] };
    } },
    { id: "maze", name: "The Hedge Maze", par: 100, needs: ["sundial"], hints: [
      "The maze has one route to its heart, and you found a map.",
      "The map shows the way from the heart back to the gate. You need the way in. Reverse the order and flip every direction.",
      "Up, right, up, left, up. Enter ↑ → ↑ ← ↑."] },
    { id: "lanterns", name: "The Lantern Walk", par: 60, needs: ["roses"], hints: [
      "Five lanterns hang over the path. Something you watered has colours worth remembering.",
      "The roses bloomed in a certain order, left to right. Tap the matching lanterns in that order.",
      "Pink, white, red."] },
    { id: "gate", name: "The Palace Gate", par: 90, needs: ["maze", "lanterns"], final: true, hints: function (g) {
      return g.flag("sealed")
        ? { k: ":word", list: ["The gate wants a four-letter word. The scroll hinted at who it is.", "The scroll says the gate opens to the guardian’s name. Who struts about the garden?", "Check the tag on the peacock. Enter PAVO."] }
        : { k: ":seal", list: ["The gate has a hollow shaped like something you found.", "You found a heavy seal at the heart of the maze. Hold it and tap the gate.", "Royal seal on the gate. Then the guardian’s name."] };
    } }
  ],

  items: {
    shears:  { name: "Garden shears", icon: "✂️", desc: "Long-handled and stiff at the hinge. Perfect for vines." },
    can:     { name: "Watering can (empty)", icon: "🪣", desc: "A dented tin watering can. Not a drop in it." },
    canfull: { name: "Watering can (full)", icon: "💧", desc: "Sparkling fountain water, heavy and cold. Somewhere is thirsty." },
    skey:    { name: "Silver key", icon: "🗝️", desc: "Cold silver, shaped like a tiny fleur-de-lis." },
    gnomon:  { name: "Brass gnomon", icon: "📐", desc: "A triangular brass blade, polished by a hundred sunsets." },
    map:     { name: "Maze map", icon: "🗺️", text: "Route from the HEART of the maze back to the gate:\n↓  →  ↓  ←  ↓\n(You will be walking the other way.)" },
    seal:    { name: "Royal seal", icon: "🔴", desc: "Heavy brass and red wax, stamped with a rising sun. It was made to fit a hollow." },
    scroll:  { name: "Gate-keeper’s scroll", icon: "📜", text: "Fear not the garden, my guest.\nThe gate opens to the guardian’s name.\nFour letters. He struts." }
  },

  lines: {
    start: ["Welcome to the Palace Garden, {n}! Lovely roses, lovely fountain, locked gate. Classic royalty!", "Ladies and gentlemen, {n} is locked in the Orangerie. Mind the peacock!"],
    shedOpen: ["Click! The shed opens. Shears, a can, and a very strong smell of compost."],
    fountainOn: ["Whoosh! The fountain roars back to life. The Sun King would be proud."],
    greenhouseOpen: ["The vines fall, the lock turns, and the greenhouse breathes out. Something brass inside!"],
    sundialDone: ["A shadow! The sundial gives up a map. Maps are lovely. Following them is the hard bit."],
    rosesDone: ["The roses bloom! Pink, white, red. Remember the order, {n}!"],
    mazeDone: ["Out of the maze with the royal seal! And not a single hedge was harmed."],
    lanternsDone: ["The lanterns chime and a scroll drops. Let’s see who we’re meant to name."],
    sealed: ["The seal fits perfectly. Now the guardian’s name, {n}. Four letters. Think feathers."]
  },

  secrets: [
    { id: "bench",  x: 96,  y: 412, text: "Under the bench, half hidden in the grass: a golden bolt, gleaming in the dusk." },
    { id: "sun",    x: 240, y: 210, text: "The summer statue’s sun-orb is not marble at all. It is a golden bolt, stuck on with royal glue." },
    { id: "roof",   x: 770, y: 136, text: "On the very peak of the greenhouse roof, catching the last sun: a golden bolt." }
  ],

  reveal: null,
  label: function (id, lab, g) {
    if (id === "greenhouse" && g.flag("greenhouse")) return "Open greenhouse";
    if (id === "fountain" && g.flag("fountain")) return "Running fountain";
  },

  combos: {},

  on: {
    bench: function (g) {
      g.examine("Bench", "A weathered bench. A scrap of paper is tucked under a flowerpot: “Forgot the shed padlock AGAIN. It's Summer, then Winter, then Spring. (Roman numerals look grand on plinths, but I count in digits.) — G.”", "Gardener’s note: shed padlock is Summer, Winter, Spring (as digits).");
    },
    "statue:*": function (g, held, id) {
      var s = STATUES[id.slice(7)];
      g.examine(s.n + " (" + s.fr + ")", "A marble statue of " + s.n + ". The plinth plaque reads: “" + s.rn + "”.", "Statue plaques: " + s.n + " = " + s.rn + ".");
    },
    shed: function (g) {
      if (g.flag("shed")) return g.examine("The shed", "Open and tidy. A rake leans in the corner, laughing at you.");
      g.code({ id: "shed", title: "Shed padlock", intro: "A three-digit padlock. Somebody was too forgetful to hide the code well.", answer: "964", onOk: function () {
        g.set("shed"); g.give("shears"); g.give("can"); g.clear("shed", "shedOpen");
        g.loot("The shed", "The padlock clicks open. Inside: a pair of shears.", "shears", function () { g.loot("And a can", "A dented watering can hangs on a nail.", "can"); });
        g.note("Shears cut things. The garden is full of things.");
      } });
    },
    fountain: function (g, held) {
      if (held === "can") {
        if (!g.flag("fountain")) return g.examine("Dry basin", "The basin is bone dry. There is nothing to fill the can with.");
        g.take("can"); g.give("canfull"); g.renderInv(); g.say(null, "Glug glug glug. A full can of royal water!"); return;
      }
      if (held) return g.wrongTool();
      if (g.flag("fountain")) return g.examine("The fountain", "The fountain runs happily. A cherub on top beams down at you.");
      g.examine("Royal fountain", "A dry basin and a smug stone cherub. A plaque reads: “Three valves feed me: A, B and C. Never A with B. C only runs when B is shut. And at least two must flow, or the Sun King sulks.”", "Fountain plaque: never A with B. C only when B is shut. At least two valves open.");
    },
    valves: function (g) {
      if (g.flag("fountain")) return g.examine("Valves", "A and C are open, B is shut. The fountain sings.");
      g.toggles({ id: "valves", title: "Fountain valves", intro: "Three brass valves. Set each one open or shut, then let the water through.",
        labels: ["Valve A (north)", "Valve B (east)", "Valve C (west)"], answer: [true, false, true], go: "Let the water through", onOk: function () {
          g.set("fountain"); g.show("fwater"); g.give("skey"); g.clear("fountain", "fountainOn");
          g.loot("The cherub", "Water bursts from the cherub’s urn. Its stone hand opens and drops something small and silver.", "skey");
          g.note("Fountain runs when valves A and C are open and B is shut. You can fill the can there now.");
        } });
    },
    greenhouse: function (g, held) {
      if (g.flag("greenhouse")) return g.examine("The greenhouse", "Warm, damp and empty, apart from a very smug orchid.");
      if (!g.flag("vines")) {
        if (held === "shears") { g.set("vines"); g.take("shears"); g.hide("vines"); g.say(null, "Snip snip snip! The vines fall away. Behind them: a silver keyhole."); g.cheer(); return; }
        if (held) return g.wrongTool();
        return g.examine("The greenhouse", "A glass house, its door choked with thick vines. You will need something sharp.");
      }
      if (held === "skey") {
        g.set("greenhouse"); g.take("skey"); g.show("ghOpen"); g.give("gnomon"); g.clear("greenhouse", "greenhouseOpen");
        g.loot("The greenhouse", "The key turns. Among the orchids, wrapped in damp cloth: a brass blade shaped like a triangle.", "gnomon");
        g.note("The sundial is missing something brass and triangular.");
      } else if (held) g.wrongTool();
      else g.examine("The greenhouse", "The vines are gone. A silver keyhole glints in the door.");
    },
    sundial: function (g, held) {
      if (g.flag("gnomon")) return g.examine("The sundial", "The gnomon casts a long shadow across VII. The compartment below is open and empty.");
      if (held === "gnomon") {
        g.set("gnomon"); g.take("gnomon"); g.show("gnomonOn"); g.show("shadow"); g.show("sdOpen"); g.give("map"); g.clear("sundial", "sundialDone");
        g.loot("The sundial", "The blade slides home and a long shadow falls across the plate. A hidden drawer clicks open beneath: a folded map.", "map");
        g.note("Maze map: the route is drawn from the heart of the maze back to the gate.");
      } else if (held) g.wrongTool();
      else g.examine("The sundial", "A sundial with a lovely plate, but no blade. Without one it can’t cast a shadow, and without a shadow it tells no hour. Something fits here.");
    },
    arbor: function (g, held) {
      if (g.flag("roses")) return g.examine("Rose arbor", "The roses bloomed left to right: pink, white, red. They are too proud to take a bow.");
      if (held === "canfull") {
        g.set("roses"); g.take("canfull"); g.show("bloom"); g.clear("roses", "rosesDone");
        g.note("Roses bloomed left to right: pink, white, red.");
        return g.modal("The roses", "<p>The roses drink, shudder, and burst into bloom one by one, from left to right: <b>pink, white, red</b>.</p>");
      }
      if (held === "can") return g.examine("Rose arbor", "The can is empty. A dry can on dry roses is just a sad conversation.");
      if (held) return g.wrongTool();
      g.examine("Rose arbor", "The roses on the trellis are withered and brown. They look thirsty, and they would like you to know it.");
    },
    maze: function (g) {
      if (g.flag("maze")) return g.examine("The hedge maze", "You know the way now. The hedges look smug anyway.");
      if (!g.has("map")) return g.examine("The hedge maze", "A tall hedge arch and a maze beyond. Without a map you would be in there until Thursday.");
      g.code({ id: "maze", title: "The hedge maze", intro: "The map shows the route from the heart back to the gate. Enter the route from the gate in to the heart: five turns.", answer: "↑→↑←↑", mode: "arrows", onOk: function () {
        g.set("maze"); g.give("seal"); g.clear("maze", "mazeDone");
        g.loot("The heart of the maze", "On a mossy plinth, glowing in the dusk: a royal seal.", "seal");
        g.note("The gate has a hollow for the royal seal.");
      } });
    },
    "lantern:*": function (g, held, id) {
      var lid = id.slice(8), l = LANTERNS.filter(function (x) { return x.id === lid; })[0];
      if (g.flag("lanterns")) return g.examine("The lanterns", "Five lanterns, glowing happily. The compartment at the base is empty now.");
      if (!g.flag("roses")) return g.examine(l.n, "A " + l.n.toLowerCase() + " glowing softly. The colours might mean something. Something that has not bloomed yet.");
      g.sequence("lanterns", LANTERN_ORDER, lid, {
        title: "The lanterns",
        onPick: function (pid) { var e = document.querySelector("[data-hs=\"lantern:" + pid + "\"]"); if (e) e.classList.add("picked"); },
        okLine: "The lantern glows brighter. Keep going!",
        resetLine: "The lanterns flicker out and relight. Wrong order! Start again!",
        onReset: function () { g.shake("#lanterns"); document.querySelectorAll(".lantern.picked").forEach(function (x) { x.classList.remove("picked"); }); },
        onDone: function () {
          g.set("lanterns"); g.give("scroll"); g.show("lanternBox"); g.clear("lanterns", "lanternsDone");
          g.loot("The lantern walk", "A panel at the foot of the pergola slides open. Inside, a rolled scroll.", "scroll");
          g.note("Scroll: the gate opens to the guardian’s name. Four letters. He struts.");
        }
      });
    },
    peacock: function (g) {
      g.examine("The peacock", "A magnificent peacock fans out his tail, utterly unbothered by your predicament. A little brass tag on his leg reads: “PAVO, Guardian of the Palace Garden, since 1682.”", "Peacock’s tag: PAVO, Guardian of the Palace Garden.");
    },
    gate: function (g, held) {
      if (!g.flag("sealed")) {
        if (held === "seal") { g.set("sealed"); g.take("seal"); g.show("sealIn"); g.say("sealed"); g.cheer(); return; }
        if (held) return g.wrongTool();
        return g.examine("The palace gate", "A great wrought-iron gate. A hollow the size of a seal in the lock plate, and a four-letter keypad beside it. Engraved: “Say the guardian’s name.”", "Palace gate: a hollow for a seal, and a four-letter keypad.");
      }
      g.code({ id: "gate", title: "The palace gate", intro: "The seal glows in its hollow. The keypad wants the guardian’s name: four letters.", answer: "PAVO", mode: "letters", onOk: function () {
        g.attr("gateLed", "fill", "#2ee6c5"); g.clear("gate");
      } });
    }
  },

  init: function (g) {
    g.hide("fwater"); g.hide("gnomonOn"); g.hide("shadow"); g.hide("sdOpen"); g.hide("bloom"); g.hide("ghOpen"); g.hide("lanternBox"); g.hide("sealIn");
  },

  svg: "<svg id=\"scene\" viewBox=\"0 0 1100 480\" role=\"group\" aria-label=\"The palace garden at dusk\">" +
"<defs>" +
 "<linearGradient id=\"pg-sky\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2a2150\"/><stop offset=\".6\" stop-color=\"#9a5a7a\"/><stop offset=\"1\" stop-color=\"#f0a770\"/></linearGradient>" +
 "<linearGradient id=\"pg-lawn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3f7a3f\"/><stop offset=\"1\" stop-color=\"#244d2a\"/></linearGradient>" +
 "<linearGradient id=\"pg-gravel\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#c9b996\"/><stop offset=\"1\" stop-color=\"#8d7e5f\"/></linearGradient>" +
 "<linearGradient id=\"pg-glass\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#cfeee6\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#7fb7a8\" stop-opacity=\".35\"/></linearGradient>" +
 "<radialGradient id=\"pg-sun\"><stop offset=\"0\" stop-color=\"#ffe2a0\" stop-opacity=\".9\"/><stop offset=\"1\" stop-color=\"#ffe2a0\" stop-opacity=\"0\"/></radialGradient>" +
"</defs>" +
"<rect width=\"1100\" height=\"340\" fill=\"url(#pg-sky)\"/><circle cx=\"550\" cy=\"210\" r=\"170\" fill=\"url(#pg-sun)\"/>" +
"<g fill=\"#fff\" opacity=\".7\"><circle cx=\"130\" cy=\"34\" r=\"1.6\"/><circle cx=\"310\" cy=\"58\" r=\"1.2\"/><circle cx=\"870\" cy=\"30\" r=\"1.6\"/><circle cx=\"980\" cy=\"62\" r=\"1.2\"/><circle cx=\"620\" cy=\"20\" r=\"1.4\"/></g>" +
palace() +
"<g fill=\"#1d4a2a\">" + hedgeTop() + "</g><rect y=\"206\" width=\"1100\" height=\"134\" fill=\"#1d4a2a\"/>" +
"<g stroke=\"#143820\" stroke-width=\"2\" opacity=\".6\"><path d=\"M0 250H1100M0 292H1100\"/></g>" +
"<rect y=\"334\" width=\"1100\" height=\"146\" fill=\"url(#pg-lawn)\"/><path d=\"M-20 480L300 346H830L1130 480Z\" fill=\"url(#pg-gravel)\"/><g stroke=\"#7a6c50\" stroke-width=\"1.2\" opacity=\".35\"><path d=\"M200 380H900M120 420H980\"/></g>" +
/* shed */
"<g data-hs=\"shed\" id=\"shed\" tabindex=\"0\" role=\"button\" data-label=\"Gardener's shed\" aria-label=\"Gardener's shed with a padlock\">" +
 "<rect x=\"18\" y=\"186\" width=\"118\" height=\"148\" fill=\"#7a5230\" stroke=\"#3a2416\" stroke-width=\"3\"/><path d=\"M10 190L77 142L144 190Z\" fill=\"#4a3a2e\" stroke=\"#2b1f16\" stroke-width=\"3\"/>" +
 "<g stroke=\"#5a3a20\" stroke-width=\"2\"><path d=\"M40 190V334M62 190V334M84 190V334M106 190V334\"/></g>" +
 "<rect x=\"58\" y=\"236\" width=\"60\" height=\"98\" fill=\"#6a4426\" stroke=\"#2b1f16\" stroke-width=\"2\"/><rect x=\"104\" y=\"262\" width=\"12\" height=\"14\" rx=\"2\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/><path d=\"M107 262V256C107 250 113 250 113 256V262\" stroke=\"#c9ced6\" stroke-width=\"2.5\" fill=\"none\"/>" +
"</g>" +
statueSvg("spring") + statueSvg("summer") + statueSvg("autumn") + statueSvg("winter") +
/* maze arch */
"<g data-hs=\"maze\" id=\"maze\" tabindex=\"0\" role=\"button\" data-label=\"Hedge maze entrance\" aria-label=\"Hedge maze entrance\">" +
 "<rect x=\"446\" y=\"146\" width=\"108\" height=\"190\" rx=\"20\" fill=\"#2b6a38\" stroke=\"#143820\" stroke-width=\"3\"/><path d=\"M472 336V240C472 196 528 196 528 240V336Z\" fill=\"#0a1a10\"/><path d=\"M472 336V240C472 196 528 196 528 240V336\" fill=\"none\" stroke=\"#3a8a48\" stroke-width=\"4\"/>" +
 "<path d=\"M488 330V300M512 330V288\" stroke=\"#1f4a2a\" stroke-width=\"3\" opacity=\".6\"/>" +
"</g>" +
/* rose arbor */
"<g data-hs=\"arbor\" id=\"arbor\" tabindex=\"0\" role=\"button\" data-label=\"Rose arbor\" aria-label=\"Rose arbor\">" +
 "<path d=\"M588 336V222C588 178 660 178 660 222V336\" fill=\"none\" stroke=\"#e9e3d2\" stroke-width=\"7\"/><path d=\"M598 336V228C598 192 650 192 650 228V336\" fill=\"none\" stroke=\"#c9c3b2\" stroke-width=\"3\"/>" +
 "<g fill=\"#7a5a2a\"><circle cx=\"596\" cy=\"215\" r=\"7\"/><circle cx=\"624\" cy=\"195\" r=\"7\"/><circle cx=\"652\" cy=\"215\" r=\"7\"/><circle cx=\"610\" cy=\"260\" r=\"6\"/><circle cx=\"640\" cy=\"270\" r=\"6\"/></g><g stroke=\"#6a5a2a\" stroke-width=\"2\" fill=\"none\"><path d=\"M590 240C606 232 614 252 628 244\"/><path d=\"M620 296C630 280 644 290 650 276\"/></g>" +
 "<g id=\"bloom\"><circle cx=\"598\" cy=\"216\" r=\"13\" fill=\"#f08cb4\" stroke=\"#c45a88\" stroke-width=\"2\"/><circle cx=\"625\" cy=\"216\" r=\"13\" fill=\"#fbf7ec\" stroke=\"#c9c3b2\" stroke-width=\"2\"/><circle cx=\"652\" cy=\"216\" r=\"13\" fill=\"#d64545\" stroke=\"#8e2020\" stroke-width=\"2\"/><g fill=\"#fff\" opacity=\".5\"><circle cx=\"594\" cy=\"212\" r=\"3\"/><circle cx=\"621\" cy=\"212\" r=\"3\"/><circle cx=\"648\" cy=\"212\" r=\"3\"/></g></g>" +
"</g>" +
/* greenhouse */
"<g data-hs=\"greenhouse\" id=\"greenhouse\" tabindex=\"0\" role=\"button\" data-label=\"Greenhouse\" aria-label=\"Greenhouse overgrown with vines\">" +
 "<rect x=\"698\" y=\"186\" width=\"148\" height=\"150\" fill=\"url(#pg-glass)\" stroke=\"#e9e3d2\" stroke-width=\"4\"/><path d=\"M690 188L772 134L854 188Z\" fill=\"url(#pg-glass)\" stroke=\"#e9e3d2\" stroke-width=\"4\"/>" +
 "<g stroke=\"#e9e3d2\" stroke-width=\"2.5\"><path d=\"M735 186V336M772 134V336M809 186V336M698 236H846M698 286H846\"/></g>" +
 "<g fill=\"#c45a88\" opacity=\".8\"><circle cx=\"722\" cy=\"310\" r=\"7\"/><circle cx=\"752\" cy=\"318\" r=\"6\"/><circle cx=\"830\" cy=\"312\" r=\"7\"/></g><g fill=\"#2f7a3a\" opacity=\".85\"><path d=\"M716 336Q722 300 730 336Z\"/><path d=\"M822 336Q830 296 838 336Z\"/></g>" +
 "<g id=\"ghOpen\"><rect x=\"747\" y=\"240\" width=\"50\" height=\"96\" fill=\"#10261a\"/><path d=\"M747 240L732 256V336L747 336Z\" fill=\"#cfeee6\" opacity=\".6\"/></g>" +
 "<g id=\"vines\" stroke=\"#2f7a3a\" stroke-width=\"7\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M748 336C740 300 780 290 760 250C756 240 770 236 772 226\"/><path d=\"M796 336C804 304 770 296 786 262\"/><path d=\"M744 306H800M752 276H794\" stroke-width=\"5\"/><circle cx=\"772\" cy=\"284\" r=\"8\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/></g>" +
"</g>" +
/* gate */
"<g data-hs=\"gate\" id=\"gate\" tabindex=\"0\" role=\"button\" data-label=\"Palace gate\" aria-label=\"Palace gate with a seal hollow and keypad\">" +
 "<rect x=\"982\" y=\"96\" width=\"108\" height=\"240\" fill=\"transparent\"/><rect x=\"980\" y=\"110\" width=\"12\" height=\"226\" fill=\"#23252d\"/><rect x=\"1082\" y=\"110\" width=\"12\" height=\"226\" fill=\"#23252d\"/>" +
 "<g stroke=\"#23252d\" stroke-width=\"5\"><path d=\"M1002 126V336M1020 120V336M1038 114V336M1056 120V336M1074 126V336\"/></g><path d=\"M980 126C1010 96 1064 96 1094 126\" fill=\"none\" stroke=\"#23252d\" stroke-width=\"7\"/>" +
 "<g fill=\"#d9a441\"><path d=\"M1002 126L1006 114L1010 126Z\"/><path d=\"M1034 108L1038 94L1042 108Z\"/><path d=\"M1066 126L1070 114L1074 126Z\"/></g>" +
 "<circle cx=\"1038\" cy=\"232\" r=\"26\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"3\"/><circle cx=\"1038\" cy=\"232\" r=\"17\" fill=\"#2b190d\"/><g id=\"sealIn\"><circle cx=\"1038\" cy=\"232\" r=\"17\" fill=\"#b3243a\" stroke=\"#7a1624\" stroke-width=\"2\"/><circle cx=\"1038\" cy=\"232\" r=\"6\" fill=\"#ffd447\"/></g>" +
 "<rect x=\"1096\" y=\"214\" width=\"4\" height=\"54\" fill=\"transparent\"/><rect x=\"950\" y=\"218\" width=\"26\" height=\"56\" rx=\"4\" fill=\"#111\"/><circle cx=\"963\" cy=\"228\" r=\"3\" id=\"gateLed\" fill=\"#d6254d\"/><g fill=\"#888\"><rect x=\"955\" y=\"238\" width=\"5\" height=\"5\"/><rect x=\"966\" y=\"238\" width=\"5\" height=\"5\"/><rect x=\"955\" y=\"248\" width=\"5\" height=\"5\"/><rect x=\"966\" y=\"248\" width=\"5\" height=\"5\"/><rect x=\"955\" y=\"258\" width=\"5\" height=\"5\"/><rect x=\"966\" y=\"258\" width=\"5\" height=\"5\"/></g>" +
"</g>" +
/* bench */
"<g data-hs=\"bench\" tabindex=\"0\" role=\"button\" data-label=\"Garden bench\" aria-label=\"Garden bench with a note\">" +
 "<rect x=\"38\" y=\"364\" width=\"116\" height=\"12\" rx=\"3\" fill=\"#8a5a30\" stroke=\"#3a2416\" stroke-width=\"2\"/><rect x=\"38\" y=\"334\" width=\"116\" height=\"10\" rx=\"3\" fill=\"#8a5a30\" stroke=\"#3a2416\" stroke-width=\"2\"/><rect x=\"46\" y=\"344\" width=\"8\" height=\"20\" fill=\"#3a2416\"/><rect x=\"138\" y=\"344\" width=\"8\" height=\"20\" fill=\"#3a2416\"/><rect x=\"46\" y=\"376\" width=\"8\" height=\"30\" fill=\"#3a2416\"/><rect x=\"138\" y=\"376\" width=\"8\" height=\"30\" fill=\"#3a2416\"/>" +
 "<rect x=\"96\" y=\"353\" width=\"24\" height=\"12\" fill=\"#fffdf2\" stroke=\"#9a9a9a\" transform=\"rotate(-6 108 359)\"/>" +
"</g>" +
/* sundial */
"<g data-hs=\"sundial\" id=\"sundial\" tabindex=\"0\" role=\"button\" data-label=\"Sundial\" aria-label=\"Sundial\">" +
 "<path d=\"M268 436L276 392H312L320 436Z\" fill=\"#b7b2a6\" stroke=\"#8a857a\" stroke-width=\"2\"/><ellipse cx=\"294\" cy=\"392\" rx=\"46\" ry=\"14\" fill=\"#d9d4c6\" stroke=\"#8a857a\" stroke-width=\"2\"/><ellipse cx=\"294\" cy=\"392\" rx=\"36\" ry=\"10\" fill=\"#efe9d6\" stroke=\"#8a857a\"/>" +
 "<g font-family=\"Georgia,serif\" font-size=\"7\" fill=\"#4a463e\" text-anchor=\"middle\"><text x=\"294\" y=\"385\">XII</text><text x=\"324\" y=\"393\">III</text><text x=\"294\" y=\"403\">VI</text><text x=\"264\" y=\"393\">IX</text><text x=\"314\" y=\"401\">V</text><text x=\"275\" y=\"400\">VII</text></g>" +
 "<g id=\"gnomonOn\"><path d=\"M294 392L294 364L312 392Z\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"1.5\"/></g><g id=\"shadow\"><path d=\"M294 392L270 400L276 404L296 394Z\" fill=\"#000\" opacity=\".35\"/></g>" +
 "<g id=\"sdOpen\"><rect x=\"284\" y=\"416\" width=\"20\" height=\"10\" fill=\"#10131a\"/><rect x=\"287\" y=\"418\" width=\"14\" height=\"4\" fill=\"#efe3c8\"/></g>" +
"</g>" +
/* fountain */
"<g data-hs=\"fountain\" id=\"fountain\" tabindex=\"0\" role=\"button\" data-label=\"Fountain\" aria-label=\"Fountain with a stone cherub\">" +
 "<ellipse cx=\"500\" cy=\"414\" rx=\"84\" ry=\"22\" fill=\"#b7b2a6\" stroke=\"#8a857a\" stroke-width=\"3\"/><ellipse cx=\"500\" cy=\"410\" rx=\"72\" ry=\"16\" fill=\"#5a7a8a\"/><rect x=\"492\" y=\"346\" width=\"16\" height=\"64\" fill=\"#cfcabb\" stroke=\"#8a857a\" stroke-width=\"2\"/><ellipse cx=\"500\" cy=\"366\" rx=\"28\" ry=\"7\" fill=\"#b7b2a6\" stroke=\"#8a857a\" stroke-width=\"2\"/>" +
 "<circle cx=\"500\" cy=\"336\" r=\"9\" fill=\"#e8e4da\" stroke=\"#a39e92\" stroke-width=\"2\"/><path d=\"M488 346C486 328 514 328 512 346Z\" fill=\"#e8e4da\" stroke=\"#a39e92\" stroke-width=\"2\"/><path d=\"M488 340L476 330M512 340L524 330\" stroke=\"#e8e4da\" stroke-width=\"5\" stroke-linecap=\"round\"/>" +
 "<g id=\"fwater\" fill=\"none\" stroke=\"#cfeaff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".85\"><path d=\"M500 352C470 336 456 372 448 402\"/><path d=\"M500 352C530 336 544 372 552 402\"/><path d=\"M500 352V404\"/><ellipse cx=\"500\" cy=\"410\" rx=\"60\" ry=\"11\" fill=\"#8fd0f0\" stroke=\"none\" opacity=\".6\"/></g>" +
"</g>" +
"<g data-hs=\"valves\" id=\"valves\" tabindex=\"0\" role=\"button\" data-label=\"Fountain valves\" aria-label=\"Fountain valve panel\">" +
 "<rect x=\"452\" y=\"428\" width=\"96\" height=\"34\" rx=\"4\" fill=\"#3a3f46\" stroke=\"#1c1f24\" stroke-width=\"2\"/><g fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"><circle cx=\"474\" cy=\"445\" r=\"9\"/><circle cx=\"500\" cy=\"445\" r=\"9\"/><circle cx=\"526\" cy=\"445\" r=\"9\"/></g><g fill=\"#f4eee0\" font-family=\"Bungee,sans-serif\" font-size=\"9\" text-anchor=\"middle\"><text x=\"474\" y=\"448\">A</text><text x=\"500\" y=\"448\">B</text><text x=\"526\" y=\"448\">C</text></g>" +
"</g>" +
/* lantern pergola */
"<g id=\"lanterns\"><rect x=\"696\" y=\"344\" width=\"10\" height=\"92\" fill=\"#5a3a20\"/><rect x=\"896\" y=\"344\" width=\"10\" height=\"92\" fill=\"#5a3a20\"/><rect x=\"690\" y=\"340\" width=\"222\" height=\"10\" rx=\"3\" fill=\"#6a4426\" stroke=\"#3a2416\" stroke-width=\"2\"/>" + lanternSvg() +
 "<g id=\"lanternBox\"><rect x=\"696\" y=\"430\" width=\"48\" height=\"10\" rx=\"2\" fill=\"#10131a\"/><rect x=\"704\" y=\"432\" width=\"32\" height=\"6\" fill=\"#efe3c8\"/></g></g>" +
/* peacock */
"<g data-hs=\"peacock\" tabindex=\"0\" role=\"button\" data-label=\"Peacock\" aria-label=\"Peacock\">" +
 "<rect x=\"916\" y=\"356\" width=\"70\" height=\"84\" fill=\"transparent\"/><path d=\"M940 420C918 400 920 370 940 360C952 372 962 372 972 362C990 376 988 404 962 420Z\" fill=\"#1f8a7a\" stroke=\"#0e5a50\" stroke-width=\"2\"/>" +
 "<g fill=\"#2a5fa8\" stroke=\"#143a78\"><ellipse cx=\"930\" cy=\"382\" rx=\"5\" ry=\"9\"/><ellipse cx=\"951\" cy=\"372\" rx=\"5\" ry=\"9\"/><ellipse cx=\"972\" cy=\"382\" rx=\"5\" ry=\"9\"/></g><g fill=\"#8ad6a0\"><circle cx=\"930\" cy=\"380\" r=\"2.5\"/><circle cx=\"951\" cy=\"370\" r=\"2.5\"/><circle cx=\"972\" cy=\"380\" r=\"2.5\"/></g>" +
 "<path d=\"M952 420L952 436M964 420L964 436\" stroke=\"#6a4426\" stroke-width=\"3\"/><circle cx=\"958\" cy=\"406\" r=\"12\" fill=\"#2a5fa8\"/><circle cx=\"958\" cy=\"392\" r=\"6\" fill=\"#2a5fa8\"/><path d=\"M956 388L954 380M960 388L962 380\" stroke=\"#2a5fa8\" stroke-width=\"1.5\"/><circle cx=\"961\" cy=\"392\" r=\"1.4\" fill=\"#fff\"/>" +
"</g>" +
"</svg>"
});
})();
