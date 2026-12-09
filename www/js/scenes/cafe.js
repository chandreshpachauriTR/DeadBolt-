/* Episode 2: Café Lumière. A 1920s Paris café, locked from the inside after the pâtissier vanished. */
(function () {
"use strict";
var DB = window.DB;
var BOTTLES = [
  { id: "rose",  c: "#e58fa8", n: "Rosé" },
  { id: "or",    c: "#e5b93c", n: "Or (gold)" },
  { id: "rouge", c: "#a3202e", n: "Rouge" },
  { id: "vert",  c: "#3d8a4a", n: "Vert (green)" },
  { id: "bleu",  c: "#2f5ea8", n: "Bleu" }
];
var MELODY = ["rose", "or", "rouge", "vert"];
var SLEEVE = [["Do", "Or (gold)", "#e5b93c"], ["Ré", "Vert (green)", "#3d8a4a"], ["Mi", "Rosé (pink)", "#e58fa8"], ["Sol", "Rouge (red)", "#a3202e"]];
function sleeveHtml() {
  return "<div class=\"sleeve\">" + SLEEVE.map(function (r) { return "<div><i style=\"background:" + r[2] + "\"></i><b>" + r[0] + "</b> = " + r[1] + "</div>"; }).join("") + "<div class=\"faint\">Bleu never sings.</div></div>";
}   // Mi, Do, Sol, Ré -> via the record sleeve
var NOTE_IDX = [2, 0, 4, 1];

function bottleSvg() {
  return BOTTLES.map(function (b, i) {
    var x = 664 + i * 20;
    return "<g data-hs=\"bottle:" + b.id + "\" class=\"bottle\" tabindex=\"0\" role=\"button\" data-label=\"" + b.n + " bottle\" aria-label=\"" + b.n + " bottle\">" +
      "<rect x=\"" + (x - 3) + "\" y=\"108\" width=\"22\" height=\"92\" fill=\"transparent\"/>" +
      "<rect x=\"" + (x + 5) + "\" y=\"112\" width=\"6\" height=\"20\" rx=\"2\" fill=\"" + b.c + "\"/>" +
      "<rect x=\"" + (x + 4) + "\" y=\"108\" width=\"8\" height=\"5\" rx=\"1\" fill=\"#b58a52\"/>" +
      "<rect x=\"" + x + "\" y=\"130\" width=\"16\" height=\"60\" rx=\"5\" fill=\"" + b.c + "\"/>" +
      "<rect x=\"" + (x + 3) + "\" y=\"150\" width=\"10\" height=\"20\" rx=\"1\" fill=\"#f3ead2\" opacity=\".85\"/>" +
      "<rect x=\"" + (x + 2) + "\" y=\"134\" width=\"3\" height=\"50\" rx=\"1.5\" fill=\"#fff\" opacity=\".3\"/></g>";
  }).join("");
}

DB.scenes.push({
  id: "cafe", num: 2, W: 960, stars: 2,
  title: "Café Lumière", tagline: "Paris, 1924. Closing time.",
  briefing: ["CASE FILE 02", "Café Lumière", "Paris, 1924. The last customer left an hour ago.", "The pâtissier has vanished with the recipe for the Mille-Feuille Impérial. The door is bolted and the cat is unbothered.", "Fourteen minutes. Seven locks. And a chalkboard menu that is hiding something."],
  blurb: "The pâtissier vanished with the recipe for the Mille-Feuille Impérial, and the doors are bolted from inside. More locks, more maths, more listening.",
  emoji: "🥐", art: ["#e9d9b4", "#2f5a46"],
  time: 840, rate: 12, roundBonus: 700, hintCost: 1000, wrongCost: 200, hintTime: 40, escapeBonus: 1800, consolation: 350,
  revealColor: "40,20,0",
  intro: "Tonight’s set is a Paris café after closing. The pâtissier has vanished with his secret recipe, the door is bolted, and the crowd wants croissants. Find the way out before the clock hits zero.",

  rounds: [
    { id: "register", name: "L’Addition", par: 90, needs: [], hints: [
      "The cash register wants a total. Somebody left a bill to be added up.",
      "Read the order slip on the table, then price each item from the chalkboard menu. The prices are in centimes.",
      "2 café (50) + 1 croissant (40) + 2 éclair (150) + 1 macaron (90). Enter 330."] },
    { id: "case", name: "La Vitrine", par: 60, needs: ["register"], hints: [
      "The register gave you something small. The pastry case has a keyhole.",
      "Hold the waiter’s key, then tap the pastry case.",
      "Waiter’s key on the pastry case. Done."] },
    { id: "machine", name: "La Machine", par: 80, needs: ["case"], hints: [
      "The espresso machine is missing a part. You found a part.",
      "Hold the brass pressure knob, tap the machine to fit it, then tap the machine again to switch it on. Watch the mirror.",
      "Fit the knob, fire up the machine, then read the symbols that appear in the fogged mirror."] },
    { id: "cabinet", name: "Le Placard", par: 70, needs: ["machine"], hints: [
      "The little cabinet has three picture dials. The mirror showed three pictures.",
      "Set the dials to the pictures in the mirror, in the same order, left to right.",
      "Croissant, coffee cup, wine glass."] },
    { id: "gramophone", name: "Le Gramophone", par: 120, needs: ["case", "cabinet"], hints: function (g) {
      var ready = g.flag("needle") && g.flag("record");
      return ready
        ? { k: ":bottles", list: [
            "The gramophone played four notes. The record sleeve says which wine matches which note.",
            "Match each note to its bottle colour with the sleeve, then tap the bottles in the order the notes were played.",
            "Mi, Do, Sol, Ré = Rosé, Or, Rouge, Vert. Tap them in that order."] }
        : { k: ":setup", list: [
            "A gramophone needs two things: something to play, and something to play it with.",
            "Hold the needle and tap the gramophone, then hold the record and tap it again.",
            "Needle on the gramophone, then the record on the gramophone."] };
    } },
    { id: "cat", name: "The Sleeper’s Secret", par: 80, needs: ["gramophone"], hints: function (g) {
      return g.has("note")
        ? { k: ":cat", list: ["Who sleeps all day in a café?", "The note points to the cat’s cushion.", "Tap the cat’s cushion by the window."] }
        : { k: ":note", list: [
            "You are carrying two halves of the same message.",
            "Hold one torn note half and tap the other in your inventory to join them.",
            "Combine the left and right halves, then read the whole note."] };
    } },
    { id: "door", name: "La Sortie", par: 40, needs: ["cat"], final: true, hints: function (g) {
      return g.flag("unlocked")
        ? { k: ":code", list: ["The keypad wants a year. The note said which one.", "The year the café first opened is painted on the window glass.", "Enter 1889."] }
        : { k: ":key", list: ["You have a heavy key now. Where is the biggest lock?", "Hold the door key, then tap the exit door.", "Key on the door. Then the keypad wants a year."] };
    } }
  ],

  items: {
    wkey:   { name: "Waiter’s key", icon: "🗝️", desc: "A tiny brass key on a red tassel, stamped VITRINE." },
    knob:   { name: "Pressure knob", icon: "🎛️", desc: "A heavy brass knob with a notched stem. It was made to turn something." },
    needle: { name: "Gramophone needle", icon: "📌", desc: "A sliver of steel in a brass head. Useless on its own." },
    halfL:  { noLog: true, name: "Torn note (left half)", icon: "📄", text: "… mon cher ami,\nthe way out lies beneath\nthe one who sleeps all day,…" },
    halfR:  { noLog: true, name: "Torn note (right half)", icon: "📃", text: "…but the bolt will answer\nonly to the year this café\nfirst opened its doors. —A." },
    note:   { name: "Chef’s note", icon: "💌", text: "Mon cher ami, the way out lies beneath\nthe one who sleeps all day, but the bolt\nwill answer only to the year this café\nfirst opened its doors. —A." },
    record: { name: "Record: Chanson de Minuit", icon: "💿", text: "Side B, “Chanson de Minuit”\n🟡 Do  = Or (gold)\n🟢 Ré  = Vert (green)\n🌸 Mi  = Rosé (pink)\n🔴 Sol = Rouge (red)\n(Bleu never sings)" },
    dkey:   { name: "Door key", icon: "🔑", desc: "Heavy brass, engraved SORTIE. This is the one." }
  },

  lines: {
    start: ["Bonsoir and welcome to Café Lumière, {n}! The pastries are plastic, the locks are real.", "Ladies and gentlemen, {n} is locked in a French café. Zis is going to be delicious!"],
    registerOpen: ["Ka-ching! The drawer pops. Three hundred and thirty centimes, and not one croissant to show for it.", "The register opens! Math: one. Contestant: one."],
    caseOpen: ["The vitrine opens! Three items. Take them. Do not eat the mille-feuille, it is a prop."],
    steam: ["Pssssh! The steam fogs the mirror and three little pictures appear. Spooky and caffeinated!"],
    cabinetOpen: ["Click-click-click! Le Placard opens. A record. Of course there is a record."],
    gramophone: ["A crackle, a hiss, and four little notes. Somebody write those down!"],
    bottlesDone: ["The wine rack drawer slides open. Tonight’s wine list is a puzzle. Magnifique!"],
    noteDone: ["The halves join up. Somebody had a sense of drama. Beneath the one who sleeps... "],
    keyFound: ["A cat on a key. Possibly the most French thing that has ever happened on this show."],
    unlocked: ["Clunk! The deadbolt slides back. One more lock, {n}. Think about that window."]
  },

  secrets: [
    { id: "tower", x: 100, y: 104, text: "A golden glint at the very tip of the painted Eiffel Tower. A golden bolt, stuck to the glass." },
    { id: "sugar", x: 668, y: 362, text: "Hidden in the sugar bowl, between two cubes: a golden bolt. Very sweet." },
    { id: "dome",  x: 556, y: 207, text: "Balanced on the dome of the espresso machine: a golden bolt. How did that get up there?" }
  ],

  reveal: null,
  label: function (id, lab, g) {
    if (id === "case" && g.flag("case")) return "Open pastry case";
    if (id === "register" && g.flag("register")) return "Open register";
  },

  combos: {
    "halfL+halfR": function (g) {
      g.take("halfL"); g.take("halfR"); g.give("note"); g.S.held = null; g.renderInv();
      g.set("noteRead"); g.say("noteDone"); g.cheer();
      g.note("Chef’s note: the way out is beneath the one who sleeps all day. The bolt wants the year the café first opened.");
      g.modal("The note, whole", "<p style=\"white-space:pre-line;font-style:italic\">Mon cher ami, the way out lies beneath\nthe one who sleeps all day, but the bolt\nwill answer only to the year this café\nfirst opened its doors. —A.</p>");
    }
  },

  on: {
    window: function (g) {
      g.examine("The window", "Paris sleeps beyond the glass, the tower lit like a candle. Painted on the pane in gold leaf: “CAFÉ LUMIÈRE, depuis 1889.”", "Window glass: Café Lumière, depuis 1889.");
    },
    menu: function (g) {
      g.examine("Chalkboard menu", "MENU DU JOUR. Café — 25 centimes. Croissant — 40. Éclair — 75. Macaron — 90. A small note in the corner: “No credit. Ever.”", "Menu (centimes): Café 25, Croissant 40, Éclair 75, Macaron 90.");
    },
    slip: function (g) {
      g.examine("Order slip, table 7", "A pencilled order: “2 café, 1 croissant, 2 éclair, 1 macaron.” At the bottom, in a different hand: “Addition: ____”. The waiter never finished.", "Order slip, table 7: 2 café, 1 croissant, 2 éclair, 1 macaron. Total not written.");
    },
    sugar: function (g) { g.examine("Sugar bowl", "Cubes. Just cubes. Someone has been stealing them one at a time."); },
    lamp: function (g) { g.examine("Hanging lamp", "A brass globe lamp, swinging very slightly. Nobody touched it. Probably."); },
    register: function (g) {
      if (g.flag("register")) return g.examine("Cash register", "Open and empty now, apart from a few buttons and a lot of lint.");
      g.note("Cash register wants a three-digit total, in centimes.");
      g.code({ id: "register", title: "Cash register", intro: "The register’s drawer is locked. The keypad wants the bill total, in centimes.", answer: "330", onOk: function () {
        g.set("register"); g.give("wkey"); g.show("regDrawer"); g.clear("register", "registerOpen");
        g.loot("Drawer open", "The drawer pops open. Inside, under a few sticky coins, a little key on a red tassel.", "wkey");
        g.note("The waiter’s key is stamped VITRINE.");
      } });
    },
    case: function (g, held) {
      if (g.flag("case")) return g.examine("Pastry case", "Empty now, apart from crumbs. The mille-feuille is still a prop.");
      if (held === "wkey") {
        g.set("case"); g.take("wkey"); g.hide("caseLock");
        g.give("knob"); g.give("needle"); g.give("halfL"); g.clear("case", "caseOpen");
        g.loot("La Vitrine", "Behind the plastic pastries, you find three things. First, a heavy brass knob.", "knob", function () {
          g.loot("And a sliver", "Taped to the back glass: a steel needle in a brass head.", "needle", function () {
            g.loot("And a message", "Slipped under the mille-feuille: half of a torn note.", "halfL");
          });
        });
        g.note("Espresso machine is missing its pressure knob.");
      } else if (held) g.wrongTool();
      else g.examine("Pastry case", "A glass case of suspiciously shiny pastries. The little brass lock on the front says VITRINE.", "Pastry case lock: VITRINE.");
    },
    machine: function (g, held) {
      if (held === "knob") {
        g.set("knobFit"); g.take("knob"); g.show("knobOn"); g.hide("knobHole"); g.say(null, "The knob fits! Now give it a tap and see what the pressure does.");
        return;
      }
      if (held) return g.wrongTool();
      if (!g.flag("knobFit")) return g.examine("Espresso machine", "A copper beauty, but the pressure knob is missing. The gauge is stuck at zero.");
      if (!g.flag("steam")) {
        g.set("steam"); g.show("steam"); g.show("fog");
        g.note("Steam fogged the bar mirror and three pictures appeared: croissant, coffee cup, wine glass (left to right).");
        g.clear("machine", "steam");
        return g.modal("Pssssh!", "<p>The gauge climbs, the wand screams, and steam rolls across the bar. On the mirror, three pictures appear in the fog, left to right: <b>🥐  ☕  🍷</b></p>");
      }
      g.examine("Espresso machine", "Still hissing contentedly. The mirror shows: croissant, coffee cup, wine glass.");
    },
    mirror: function (g) {
      if (g.flag("steam")) return g.examine("The mirror", "The fog has left three pictures on the glass: a croissant, a coffee cup and a wine glass, in that order from the left.");
      g.examine("The mirror", "A gilded mirror. Your own worried face looks back. Is that a faint smudge on the glass?");
    },
    cabinet: function (g) {
      if (g.flag("cabinet")) return g.examine("Le Placard", "Empty now. It smells of old cheese and secrets.");
      g.note("Le Placard has three picture dials.");
      g.wheels({ id: "cabinet", title: "Le Placard", intro: "A dainty cabinet with three picture dials. Set them, then try the handle.",
        options: [["☕", "🥐", "🍷", "🍰", "🧀", "🍋"], ["☕", "🥐", "🍷", "🍰", "🧀", "🍋"], ["☕", "🥐", "🍷", "🍰", "🧀", "🍋"]],
        answer: ["🥐", "☕", "🍷"], go: "Try the handle", onOk: function () {
          g.set("cabinet"); g.give("record"); g.show("cabOpen"); g.clear("cabinet", "cabinetOpen");
          g.loot("Le Placard", "The doors swing open. Inside, in a paper sleeve, a record.", "record");
        } });
    },
    gramophone: function (g, held) {
      function play() {
        g.say("gramophone"); g.show("musicNotes"); setTimeout(function () { g.hide("musicNotes"); }, 2600);
        NOTE_IDX.forEach(function (n, i) { setTimeout(function () { g.tone(n); }, 500 + i * 550); });
        g.note("🎵 Gramophone melody: Mi, Do, Sol, Ré.");
        g.modal("Chanson de Minuit", "<p>The record crackles, and four notes ring out: <b>Mi, Do, Sol, Ré</b>.</p><p class=\"small\">The sleeve says which bottle each note belongs to. It is saved in your Notebook, and tapping the gramophone plays the tune again.</p>" + sleeveHtml());
      }
      if (held === "needle") { g.set("needle"); g.take("needle"); g.show("needleOn"); g.say(null, "Needle in place. It needs something to play."); if (g.flag("record")) { play(); } return; }
      if (held === "record") { g.set("record"); g.take("record"); g.show("recordOn"); g.say(null, "A record on the turntable. It needs a needle."); if (g.flag("needle")) { play(); } return; }
      if (held) return g.wrongTool();
      if (g.flag("needle") && g.flag("record")) { play(); return; }
      g.examine("Gramophone", "A beautiful brass-horned gramophone. It is missing " + (!g.flag("needle") && !g.flag("record") ? "its needle and its record" : !g.flag("needle") ? "its needle" : "its record") + ".");
    },
    "bottle:*": function (g, held, id) {
      var bid = id.slice(7);
      if (g.flag("bottles")) return g.examine("Wine rack", "The rack has given up its secret. The rest of the wine is just wine.");
      if (!g.flag("needle") || !g.flag("record")) {
        var b = BOTTLES.filter(function (x) { return x.id === bid; })[0];
        return g.examine(b.n, "A dusty bottle of " + b.n.toLowerCase() + ". It clinks against its neighbours. Nothing happens. Maybe it needs the right moment.");
      }
      g.sequence("bottles", MELODY, bid, {
        title: "The wine rack",
        onPick: function (pid) { var e = document.querySelector("[data-hs=\"bottle:" + pid + "\"]"); if (e) e.classList.add("picked"); },
        okLine: "Ding! The bottle hums the right note. Keep going!",
        resetLine: "A sour note! The bottles settle back down. Start again!",
        onReset: function () { g.shake("#bottles"); document.querySelectorAll(".bottle.picked").forEach(function (x) { x.classList.remove("picked"); }); },
        onDone: function () {
          g.set("bottles"); g.give("halfR"); g.show("rackDrawer"); g.clear("gramophone", "bottlesDone");
          g.loot("The wine rack", "The bottles chime together and a hidden drawer slides out of the rack. Inside: the other half of the torn note.", "halfR");
          g.note("Found the right half of the torn note in the wine rack.");
        }
      });
    },
    cushion: function (g) {
      if (g.flag("cat")) return g.examine("The cat", "The cat has moved to the warm spot by the radiator. It is smug about it.");
      if (!g.flag("noteRead")) return g.examine("The cat", "A fat grey cat sleeps on a velvet cushion. It opens one eye, judges you, and closes it. You decide not to disturb it without a reason.");
      g.set("cat"); g.give("dkey"); g.clear("cat", "keyFound");
      g.loot("Beneath the sleeper", "You nudge the cat. It sighs and relocates, offended. Under the cushion: a heavy brass key.", "dkey");
      g.note("The door key was under the cat’s cushion.");
    },
    door: function (g, held) {
      if (!g.flag("unlocked")) {
        if (held === "dkey") { g.set("unlocked"); g.take("dkey"); g.attr("doorLed", "fill", "#f5a300"); g.say("unlocked"); g.cheer(); return; }
        if (held) return g.wrongTool();
        return g.examine("The exit door", "A heavy door with a brass deadbolt and a four-digit keypad beside it. The deadbolt wants a key. The keypad blinks red.", "Exit door: a deadbolt that wants a key, and a four-digit keypad.");
      }
      g.code({ id: "door", title: "Exit keypad", intro: "The deadbolt is open, but the keypad still blinks. Four digits.", answer: "1889", onOk: function () {
        g.attr("doorLed", "fill", "#2ee6c5"); g.clear("door");
      } });
    }
  },

  init: function (g) {
    g.hide("fog"); g.hide("steam"); g.hide("knobOn"); g.hide("regDrawer"); g.hide("cabOpen"); g.hide("musicNotes");
    g.hide("needleOn"); g.hide("recordOn"); g.hide("rackDrawer");
  },

  svg: "<svg id=\"scene\" viewBox=\"0 0 960 480\" role=\"group\" aria-label=\"Café Lumière after closing\">" +
"<defs>" +
 "<linearGradient id=\"cf-wall\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ead9b0\"/><stop offset=\"1\" stop-color=\"#c9ab72\"/></linearGradient>" +
 "<linearGradient id=\"cf-night\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0b1030\"/><stop offset=\"1\" stop-color=\"#3b4180\"/></linearGradient>" +
 "<linearGradient id=\"cf-shade\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".5\"/></linearGradient>" +
 "<linearGradient id=\"cf-glass\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#dff2f5\"/><stop offset=\"1\" stop-color=\"#9ab9c4\"/></linearGradient>" +
 "<linearGradient id=\"cf-copper\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#8a4f22\"/><stop offset=\".4\" stop-color=\"#e0955a\"/><stop offset=\"1\" stop-color=\"#8a4f22\"/></linearGradient>" +
 "<radialGradient id=\"cf-glow\"><stop offset=\"0\" stop-color=\"#ffe2a0\" stop-opacity=\".7\"/><stop offset=\"1\" stop-color=\"#ffe2a0\" stop-opacity=\"0\"/></radialGradient>" +
 "<pattern id=\"cf-tiles\" width=\"64\" height=\"40\" patternUnits=\"userSpaceOnUse\"><rect width=\"64\" height=\"40\" fill=\"#efe6d2\"/><rect width=\"32\" height=\"20\" fill=\"#23201f\"/><rect x=\"32\" y=\"20\" width=\"32\" height=\"20\" fill=\"#23201f\"/></pattern>" +
 "<pattern id=\"cf-cloth\" width=\"14\" height=\"14\" patternUnits=\"userSpaceOnUse\"><rect width=\"14\" height=\"14\" fill=\"#f4eee0\"/><rect width=\"7\" height=\"7\" fill=\"#c23b3b\"/><rect x=\"7\" y=\"7\" width=\"7\" height=\"7\" fill=\"#c23b3b\"/></pattern>" +
"</defs>" +
/* room shell */
"<rect width=\"960\" height=\"345\" fill=\"url(#cf-wall)\"/>" +
"<g stroke=\"#b9996a\" stroke-width=\"1.5\" opacity=\".45\"><path d=\"M0 40H960M0 100H960\"/></g>" +
"<rect y=\"228\" width=\"960\" height=\"117\" fill=\"#2f5a46\"/><g stroke=\"#244838\" stroke-width=\"3\"><path d=\"M120 236V338M250 236V338M390 236V338M520 236V338M650 236V338M780 236V338M870 236V338\"/></g>" +
"<rect y=\"224\" width=\"960\" height=\"7\" fill=\"#d9b66a\"/><rect y=\"338\" width=\"960\" height=\"9\" fill=\"#1d3a2d\"/>" +
"<rect y=\"347\" width=\"960\" height=\"133\" fill=\"url(#cf-tiles)\"/><rect y=\"347\" width=\"960\" height=\"133\" fill=\"url(#cf-shade)\"/>" +
"<ellipse cx=\"480\" cy=\"130\" rx=\"300\" ry=\"120\" fill=\"url(#cf-glow)\" opacity=\".55\"/>" +
/* window */
"<g data-hs=\"window\" tabindex=\"0\" role=\"button\" data-label=\"Window\" aria-label=\"Window with painted gold lettering\">" +
 "<rect x=\"18\" y=\"62\" width=\"164\" height=\"242\" rx=\"6\" fill=\"#3a2416\"/>" +
 "<rect x=\"28\" y=\"72\" width=\"144\" height=\"222\" fill=\"url(#cf-night)\"/>" +
 "<circle cx=\"150\" cy=\"98\" r=\"12\" fill=\"#f3ecc8\"/><circle cx=\"156\" cy=\"94\" r=\"11\" fill=\"#10163a\"/>" +
 "<g fill=\"#f3ecc8\"><circle cx=\"52\" cy=\"96\" r=\"1.5\"/><circle cx=\"70\" cy=\"128\" r=\"1.2\"/><circle cx=\"132\" cy=\"150\" r=\"1.4\"/><circle cx=\"44\" cy=\"170\" r=\"1.2\"/></g>" +
 "<path d=\"M100 98L106 170L116 292L84 292L94 170Z\" fill=\"#07091c\"/><path d=\"M89 232H111M93 200H107M96 168H104\" stroke=\"#3b4180\" stroke-width=\"2\"/>" +
 "<path d=\"M28 292H172V280C140 262 60 262 28 280Z\" fill=\"#0a0d26\"/>" +
 "<g fill=\"#f2c14e\" text-anchor=\"middle\" font-family=\"Georgia,serif\"><text x=\"100\" y=\"226\" font-size=\"14\" font-weight=\"700\" letter-spacing=\"1\" stroke=\"#0b1030\" stroke-width=\"3.5\" paint-order=\"stroke\">CAFÉ LUMIÈRE</text><text x=\"100\" y=\"244\" font-size=\"11\" font-style=\"italic\" stroke=\"#0b1030\" stroke-width=\"3\" paint-order=\"stroke\">depuis 1889</text></g>" +
 "<path d=\"M100 72V294M28 183H172\" stroke=\"#3a2416\" stroke-width=\"4\"/>" +
"</g>" +
/* chalkboard */
"<g data-hs=\"menu\" tabindex=\"0\" role=\"button\" data-label=\"Chalkboard menu\" aria-label=\"Chalkboard menu with prices\">" +
 "<rect x=\"198\" y=\"58\" width=\"150\" height=\"148\" rx=\"4\" fill=\"#7b5330\"/><rect x=\"206\" y=\"66\" width=\"134\" height=\"132\" fill=\"#243430\"/>" +
 "<g fill=\"#f1efe2\" font-family=\"'Comic Sans MS','Chalkboard SE',cursive\" font-size=\"12\"><text x=\"273\" y=\"88\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"700\">MENU DU JOUR</text>" +
 "<text x=\"216\" y=\"114\">Café</text><text x=\"330\" y=\"114\" text-anchor=\"end\">25c</text>" +
 "<text x=\"216\" y=\"136\">Croissant</text><text x=\"330\" y=\"136\" text-anchor=\"end\">40c</text>" +
 "<text x=\"216\" y=\"158\">Éclair</text><text x=\"330\" y=\"158\" text-anchor=\"end\">75c</text>" +
 "<text x=\"216\" y=\"180\">Macaron</text><text x=\"330\" y=\"180\" text-anchor=\"end\">90c</text></g>" +
 "<path d=\"M214 120H328M214 142H328M214 164H328M214 186H328\" stroke=\"#f1efe2\" stroke-width=\".6\" stroke-dasharray=\"2 3\" opacity=\".5\"/>" +
"</g>" +
/* mirror */
"<g data-hs=\"mirror\" tabindex=\"0\" role=\"button\" data-label=\"Bar mirror\" aria-label=\"Gilded bar mirror\">" +
 "<rect x=\"362\" y=\"62\" width=\"266\" height=\"146\" rx=\"10\" fill=\"#c79a3a\"/><rect x=\"372\" y=\"72\" width=\"246\" height=\"126\" rx=\"4\" fill=\"url(#cf-glass)\"/>" +
 "<path d=\"M390 190L420 80M520 190L560 80\" stroke=\"#fff\" stroke-width=\"8\" opacity=\".25\"/>" +
 "<g id=\"fog\"><rect x=\"372\" y=\"72\" width=\"246\" height=\"126\" rx=\"4\" fill=\"#ffffff\" opacity=\".55\"/><g font-size=\"44\" text-anchor=\"middle\"><text x=\"430\" y=\"150\">🥐</text><text x=\"495\" y=\"150\">☕</text><text x=\"560\" y=\"150\">🍷</text></g></g>" +
"</g>" +
/* bar counter */
"<rect x=\"228\" y=\"288\" width=\"428\" height=\"12\" rx=\"3\" fill=\"#946236\"/><rect x=\"236\" y=\"300\" width=\"412\" height=\"72\" fill=\"#4a2e1c\"/>" +
"<g stroke=\"#33200f\" stroke-width=\"3\"><path d=\"M300 302V370M370 302V370M440 302V370M510 302V370M580 302V370\"/></g><rect x=\"228\" y=\"366\" width=\"428\" height=\"6\" fill=\"#d9b66a\"/>" +
/* pastry case */
"<g data-hs=\"case\" id=\"case\" tabindex=\"0\" role=\"button\" data-label=\"Pastry case\" aria-label=\"Pastry case with a small brass lock\">" +
 "<rect x=\"244\" y=\"234\" width=\"112\" height=\"54\" rx=\"4\" fill=\"#d6edf3\" opacity=\".3\" stroke=\"#bfe0e8\" stroke-width=\"2\"/>" +
 "<rect x=\"248\" y=\"270\" width=\"104\" height=\"14\" fill=\"#efe3c8\"/>" +
 "<ellipse cx=\"270\" cy=\"264\" rx=\"14\" ry=\"8\" fill=\"#d89a4c\"/><ellipse cx=\"300\" cy=\"266\" rx=\"12\" ry=\"7\" fill=\"#8a4b2a\"/><rect x=\"318\" y=\"256\" width=\"26\" height=\"12\" rx=\"5\" fill=\"#e7b36a\"/><rect x=\"322\" y=\"258\" width=\"18\" height=\"4\" rx=\"2\" fill=\"#fff\" opacity=\".7\"/>" +
 "<g id=\"caseLock\"><circle cx=\"300\" cy=\"277\" r=\"4.5\" fill=\"#d9a441\"/><rect x=\"298.8\" y=\"278\" width=\"2.4\" height=\"6\" fill=\"#2b190d\"/></g>" +
"</g>" +
/* cash register */
"<g data-hs=\"register\" id=\"register\" tabindex=\"0\" role=\"button\" data-label=\"Cash register\" aria-label=\"Cash register with a keypad\">" +
 "<rect x=\"384\" y=\"246\" width=\"72\" height=\"42\" rx=\"4\" fill=\"#c99a3a\" stroke=\"#6b4a12\" stroke-width=\"2\"/>" +
 "<rect x=\"392\" y=\"228\" width=\"56\" height=\"20\" rx=\"3\" fill=\"#1c2a22\"/><text x=\"420\" y=\"243\" text-anchor=\"middle\" font-family=\"Bungee,sans-serif\" font-size=\"12\" fill=\"#7ddc96\">0 0 0</text>" +
 "<g fill=\"#f1e2b0\"><circle cx=\"398\" cy=\"262\" r=\"3\"/><circle cx=\"410\" cy=\"262\" r=\"3\"/><circle cx=\"422\" cy=\"262\" r=\"3\"/><circle cx=\"434\" cy=\"262\" r=\"3\"/><circle cx=\"446\" cy=\"262\" r=\"3\"/><circle cx=\"398\" cy=\"274\" r=\"3\"/><circle cx=\"410\" cy=\"274\" r=\"3\"/><circle cx=\"422\" cy=\"274\" r=\"3\"/><circle cx=\"434\" cy=\"274\" r=\"3\"/><circle cx=\"446\" cy=\"274\" r=\"3\"/></g>" +
 "<g id=\"regDrawer\"><rect x=\"390\" y=\"284\" width=\"60\" height=\"12\" rx=\"2\" fill=\"#8a6a1f\"/><rect x=\"398\" y=\"280\" width=\"44\" height=\"6\" fill=\"#f1e2b0\"/></g>" +
"</g>" +
/* espresso machine */
"<g data-hs=\"machine\" id=\"machine\" tabindex=\"0\" role=\"button\" data-label=\"Espresso machine\" aria-label=\"Espresso machine\">" +
 "<rect x=\"502\" y=\"214\" width=\"108\" height=\"74\" rx=\"8\" fill=\"url(#cf-copper)\" stroke=\"#5a3216\" stroke-width=\"2\"/>" +
 "<path d=\"M520 214C520 196 592 196 592 214Z\" fill=\"url(#cf-copper)\" stroke=\"#5a3216\" stroke-width=\"2\"/><circle cx=\"556\" cy=\"200\" r=\"5\" fill=\"#e0b45a\"/>" +
 "<circle cx=\"530\" cy=\"240\" r=\"14\" fill=\"#f3ecd2\" stroke=\"#5a3216\" stroke-width=\"3\"/><path d=\"M530 240L520 248\" stroke=\"#a31d2f\" stroke-width=\"2.5\" stroke-linecap=\"round\"/>" +
 "<circle cx=\"584\" cy=\"240\" r=\"7\" fill=\"#2b190d\" id=\"knobHole\"/><g id=\"knobOn\"><circle cx=\"584\" cy=\"240\" r=\"9\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/><rect x=\"583\" y=\"232\" width=\"2\" height=\"8\" fill=\"#6b4a12\"/></g>" +
 "<rect x=\"524\" y=\"262\" width=\"64\" height=\"8\" rx=\"2\" fill=\"#3a2416\"/><rect x=\"544\" y=\"270\" width=\"24\" height=\"16\" rx=\"3\" fill=\"#f4eee0\"/>" +
 "<path d=\"M602 256L618 262L618 282\" stroke=\"#5a3216\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\"/>" +
 "<g id=\"steam\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\" stroke-linecap=\"round\" opacity=\".75\"><path d=\"M618 270C608 252 628 240 618 222C610 208 624 198 616 182\"><animate attributeName=\"stroke-dashoffset\" from=\"0\" to=\"-40\" dur=\"1.4s\" repeatCount=\"indefinite\"/></path><path d=\"M634 270C626 252 644 240 636 222\" stroke-dasharray=\"8 6\"><animate attributeName=\"stroke-dashoffset\" from=\"0\" to=\"-28\" dur=\"1.1s\" repeatCount=\"indefinite\"/></path></g>" +
"</g>" +
/* hanging lamps */
"<g data-hs=\"lamp\" tabindex=\"0\" role=\"button\" data-label=\"Hanging lamp\" aria-label=\"Hanging lamp\"><path d=\"M300 0V40M600 0V40\" stroke=\"#2b190d\" stroke-width=\"3\"/><circle cx=\"300\" cy=\"54\" r=\"15\" fill=\"#ffe8a8\" stroke=\"#8a6a1f\" stroke-width=\"3\"/><circle cx=\"600\" cy=\"54\" r=\"15\" fill=\"#ffe8a8\" stroke=\"#8a6a1f\" stroke-width=\"3\"/></g>" +
/* wine rack */
"<rect x=\"650\" y=\"72\" width=\"122\" height=\"212\" rx=\"4\" fill=\"#5a3a20\"/><rect x=\"658\" y=\"80\" width=\"106\" height=\"196\" fill=\"#24150b\"/>" +
"<rect x=\"658\" y=\"202\" width=\"106\" height=\"7\" fill=\"#6a4426\"/><rect x=\"658\" y=\"270\" width=\"106\" height=\"6\" fill=\"#6a4426\"/>" +
"<g opacity=\".55\"><rect x=\"666\" y=\"226\" width=\"13\" height=\"44\" rx=\"4\" fill=\"#4a5a3a\"/><rect x=\"686\" y=\"226\" width=\"13\" height=\"44\" rx=\"4\" fill=\"#5a4a3a\"/><rect x=\"706\" y=\"226\" width=\"13\" height=\"44\" rx=\"4\" fill=\"#3a4a5a\"/><rect x=\"726\" y=\"226\" width=\"13\" height=\"44\" rx=\"4\" fill=\"#5a3a3a\"/><rect x=\"746\" y=\"226\" width=\"13\" height=\"44\" rx=\"4\" fill=\"#4a4a4a\"/></g>" +
"<g id=\"bottles\">" + bottleSvg() + "</g>" +
"<g id=\"rackDrawer\"><rect x=\"674\" y=\"276\" width=\"78\" height=\"12\" rx=\"2\" fill=\"#8a5a30\"/><rect x=\"688\" y=\"272\" width=\"50\" height=\"8\" fill=\"#efe3c8\"/></g>" +
/* table + slip + sugar */
"<g><ellipse cx=\"700\" cy=\"380\" rx=\"62\" ry=\"15\" fill=\"url(#cf-cloth)\" stroke=\"#8a2a2a\" stroke-width=\"1.5\"/><path d=\"M642 384C650 408 750 408 758 384\" fill=\"#d9d2c0\" opacity=\".85\"/><rect x=\"697\" y=\"396\" width=\"6\" height=\"44\" fill=\"#2b190d\"/><ellipse cx=\"700\" cy=\"444\" rx=\"32\" ry=\"7\" fill=\"#2b190d\"/></g>" +
"<g data-hs=\"sugar\" tabindex=\"0\" role=\"button\" data-label=\"Sugar bowl\" aria-label=\"Sugar bowl\"><rect x=\"656\" y=\"362\" width=\"22\" height=\"14\" rx=\"4\" fill=\"#f4eee0\" stroke=\"#9a9a9a\"/><rect x=\"660\" y=\"358\" width=\"6\" height=\"6\" fill=\"#fff\"/><rect x=\"668\" y=\"359\" width=\"6\" height=\"6\" fill=\"#fff\"/></g>" +
"<g data-hs=\"slip\" tabindex=\"0\" role=\"button\" data-label=\"Order slip\" aria-label=\"Order slip on the table\"><rect x=\"690\" y=\"360\" width=\"40\" height=\"26\" fill=\"transparent\"/><rect x=\"698\" y=\"364\" width=\"22\" height=\"16\" fill=\"#fffdf2\" stroke=\"#9a9a9a\" transform=\"rotate(-8 709 372)\"/><path d=\"M701 369H716M701 373H714M701 377H710\" stroke=\"#5a5a5a\" stroke-width=\".8\" transform=\"rotate(-8 709 372)\"/></g>" +
/* cabinet + gramophone */
"<g data-hs=\"cabinet\" id=\"cabinet\" tabindex=\"0\" role=\"button\" data-label=\"Le Placard\" aria-label=\"Small cabinet with three picture dials\">" +
 "<rect x=\"786\" y=\"222\" width=\"84\" height=\"126\" rx=\"4\" fill=\"#6b4a2a\" stroke=\"#33200f\" stroke-width=\"2\"/>" +
 "<rect x=\"794\" y=\"230\" width=\"68\" height=\"106\" fill=\"#82593a\"/><path d=\"M828 230V336\" stroke=\"#33200f\" stroke-width=\"2\"/>" +
 "<g id=\"cabOpen\"><rect x=\"794\" y=\"230\" width=\"68\" height=\"106\" fill=\"#170d06\"/><rect x=\"806\" y=\"262\" width=\"44\" height=\"44\" rx=\"2\" fill=\"#efe3c8\"/><circle cx=\"828\" cy=\"284\" r=\"15\" fill=\"#1a1a1a\"/><circle cx=\"828\" cy=\"284\" r=\"5\" fill=\"#a33\"/></g>" +
 "<g fill=\"#f4eee0\" stroke=\"#33200f\" stroke-width=\"2\"><circle cx=\"806\" cy=\"272\" r=\"9\"/><circle cx=\"828\" cy=\"272\" r=\"9\"/><circle cx=\"850\" cy=\"272\" r=\"9\"/></g><g font-size=\"11\" text-anchor=\"middle\"><text x=\"806\" y=\"276\">🥐</text><text x=\"828\" y=\"276\">☕</text><text x=\"850\" y=\"276\">🍷</text></g>" +
"</g>" +
"<g data-hs=\"gramophone\" id=\"gramophone\" tabindex=\"0\" role=\"button\" data-label=\"Gramophone\" aria-label=\"Gramophone\">" +
 "<rect x=\"792\" y=\"198\" width=\"72\" height=\"24\" rx=\"3\" fill=\"#8a5a30\" stroke=\"#33200f\" stroke-width=\"2\"/><ellipse cx=\"818\" cy=\"198\" rx=\"22\" ry=\"5\" fill=\"#1a1a1a\"/>" +
 "<g id=\"recordOn\"><ellipse cx=\"818\" cy=\"198\" rx=\"21\" ry=\"4.5\" fill=\"#111\" stroke=\"#444\"/><ellipse cx=\"818\" cy=\"198\" rx=\"6\" ry=\"1.6\" fill=\"#a33\"/></g>" +
 "<path d=\"M836 198L856 176\" stroke=\"#d9a441\" stroke-width=\"3\"/><g id=\"needleOn\"><circle cx=\"836\" cy=\"198\" r=\"3\" fill=\"#d9a441\"/></g>" +
 "<path d=\"M852 188C866 168 880 150 866 128C850 110 822 134 842 172Z\" fill=\"#d9a441\" stroke=\"#8a6a1f\" stroke-width=\"2\" transform=\"translate(-14 -2)\"/>" +
 "<g id=\"musicNotes\" fill=\"#fff\" font-size=\"20\" font-weight=\"700\" stroke=\"#33200f\" stroke-width=\".6\"><text x=\"780\" y=\"150\">♪</text><text x=\"878\" y=\"130\">♫</text><text x=\"812\" y=\"110\">♪</text></g>" +
"</g>" +
/* cat + cushion */
"<g data-hs=\"cushion\" id=\"cushion\" tabindex=\"0\" role=\"button\" data-label=\"Sleeping cat\" aria-label=\"Cat asleep on a cushion\">" +
 "<ellipse cx=\"235\" cy=\"440\" rx=\"52\" ry=\"15\" fill=\"#8e2a3a\" stroke=\"#e0b45a\" stroke-width=\"2\"/>" +
 "<ellipse cx=\"232\" cy=\"426\" rx=\"32\" ry=\"15\" fill=\"#8d8f99\"/><circle cx=\"262\" cy=\"426\" r=\"11\" fill=\"#8d8f99\"/><path d=\"M255 418L257 408L263 416ZM267 417L272 408L273 419Z\" fill=\"#8d8f99\"/>" +
 "<path d=\"M258 427Q262 429 266 427\" stroke=\"#33353d\" stroke-width=\"1.5\" fill=\"none\"/><path d=\"M204 426C190 432 196 446 214 440\" stroke=\"#8d8f99\" stroke-width=\"7\" fill=\"none\" stroke-linecap=\"round\"/>" +
 "<g fill=\"#fff\" font-family=\"Bungee,sans-serif\" font-size=\"11\" opacity=\".8\"><text x=\"270\" y=\"402\">z</text><text x=\"282\" y=\"392\" font-size=\"9\">z</text></g>" +
"</g>" +
/* exit door */
"<rect x=\"878\" y=\"68\" width=\"70\" height=\"20\" rx=\"3\" fill=\"#0e6b4f\"/><text x=\"913\" y=\"83\" text-anchor=\"middle\" font-family=\"Bungee,sans-serif\" font-size=\"11\" fill=\"#d8ffe9\">SORTIE</text>" +
"<g data-hs=\"door\" id=\"door\" tabindex=\"0\" role=\"button\" data-label=\"Exit door\" aria-label=\"Exit door with a deadbolt and keypad\">" +
 "<rect x=\"880\" y=\"92\" width=\"72\" height=\"250\" fill=\"#2a1a0e\"/><rect x=\"885\" y=\"97\" width=\"62\" height=\"245\" fill=\"#6a4226\"/>" +
 "<rect x=\"893\" y=\"108\" width=\"46\" height=\"70\" fill=\"#10163a\" stroke=\"#3a2416\" stroke-width=\"3\"/><rect x=\"893\" y=\"196\" width=\"46\" height=\"120\" fill=\"#7a4e2d\" stroke=\"#3a2416\" stroke-width=\"2\"/>" +
 "<rect x=\"926\" y=\"214\" width=\"14\" height=\"34\" rx=\"3\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/><circle cx=\"933\" cy=\"262\" r=\"6\" fill=\"#d9a441\" stroke=\"#6b4a12\" stroke-width=\"2\"/><rect x=\"931.5\" y=\"262\" width=\"3\" height=\"8\" fill=\"#2a1a0e\"/>" +
 "<rect x=\"862\" y=\"180\" width=\"16\" height=\"38\" rx=\"3\" fill=\"#111\"/><circle cx=\"870\" cy=\"188\" r=\"3\" id=\"doorLed\" fill=\"#d6254d\"/><g fill=\"#777\"><rect x=\"865\" y=\"196\" width=\"4\" height=\"4\"/><rect x=\"871\" y=\"196\" width=\"4\" height=\"4\"/><rect x=\"865\" y=\"203\" width=\"4\" height=\"4\"/><rect x=\"871\" y=\"203\" width=\"4\" height=\"4\"/><rect x=\"865\" y=\"210\" width=\"4\" height=\"4\"/><rect x=\"871\" y=\"210\" width=\"4\" height=\"4\"/></g>" +
"</g>" +
"</svg>"
});
})();
