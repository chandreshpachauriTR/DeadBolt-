/* Room 5: The Midnight Edition. A newsroom at deadline: verify the facts, fix the story, file before the doors lock.
 * Set in a fictional agency ("The Meridian Wire") with invented places and people. Six puzzles, six different mechanics:
 * a time code, fact-checking switches, a percentage headline, photo sequencing by logic, a copy-desk passcode, and a filing slip. */
(function () {
"use strict";
var DB = window.DB;
var PHOTO_ORDER = ["c", "a", "b", "d"];
var PHOTOS = { a: "Frame A: a crowd pressed against the harbour barrier.", b: "Frame B: fireworks over the water.", c: "Frame C: the harbour doors swinging open.", d: "Frame D: the cleaning crew with their brooms." };

DB.scenes.push({
  id: "newsroom", num: 5, W: 1000, stars: 2,
  title: "The Midnight Edition", tagline: "The Meridian Wire, 11:58 p.m.",
  briefing: ["CASE FILE 05", "The Midnight Edition",
    "The Meridian Wire, 11:58 p.m. The front page goes to press at midnight.",
    "One wrong fact has slipped into the lead story, and the night editor has locked the newsroom until it is fixed.",
    "Six checks stand between you and the exit: verify the numbers, sort the photos, and file a clean story. No time limit, but a $50,000 pot that melts with every second."],
  blurb: "The front page is due at midnight and one wrong fact has slipped into the lead story. Check the numbers, order the photos and file a clean story before the doors lock.",
  emoji: "📰", art: ["#1f4458", "#6b4a2a"],
  drainSecs: 1050, hintCost: 2500, wrongCost: 600,
  intro: "Tonight's set is a newsroom at deadline. Verify the facts, fix the story and file it before the doors lock.",

  rounds: [
    { id: "wire", name: "The Wire", par: 70, needs: [], hints: [
      "The teleprinter has printed bulletins, and the editor left a sticky note on the desk. The drawer wants a four-digit code.",
      "The sticky note says the drawer opens with the time of the FIRST bulletin, written as four digits with no colon.",
      "The earliest bulletin is 23:07. Open the drawer and enter 2, 3, 0, 7."] },
    { id: "facts", name: "The Fact Board", par: 100, needs: ["wire"], hints: [
      "Five draft claims are pinned to the corkboard. Your fact desk sheet has the confirmed figures.",
      "Check each claim against the sheet in your notebook. Look closely at the digits: some have been swapped round.",
      "Claims 1, 3 and 5 are right. Claims 2 (the mountain) and 4 (the tower) have swapped digits. Switch ON claims 1, 3 and 5."] },
    { id: "headline", name: "The Headline", par: 90, needs: ["facts"], hints: function (g) {
      return g.flag("cabUnlocked")
        ? { k: ":pct", list: [
            "The memo has last year's and this year's budget. The layout screen needs a headline that matches the real change.",
            "Work out the percentage change: how much did 120 million go up to reach 126 million, as a share of 120?",
            "It rose by 6 million, which is 5% of 120 million. Choose the headline that says up 5%."] }
        : { k: ":key", list: [
            "You are carrying a small steel key. Where does it belong?",
            "Hold the archive key, then tap the archive cabinet by the wall.",
            "Key in hand, tap the cabinet. Then read the memo you find."] };
    } },
    { id: "photos", name: "The Photo Wall", par: 80, needs: ["headline"], hints: [
      "Four prints are on the wall, labelled A to D. The photo desk's log says how they fit together.",
      "Read the log in your notebook: C was shot before B, A was shot between C and B, and D was last.",
      "The order is C, then A, then B, then D. Tap the photos in that order."] },
    { id: "copy", name: "The Copy Desk", par: 70, needs: ["photos"], hints: [
      "The page proof has four mistakes in square brackets. The SEND console wants a four-letter passcode.",
      "Correct each bracketed word. The passcode is the first letter of each correction, in the order they appear.",
      "neutral, evidence, witness, source. Enter N, E, W, S on the SEND console."] },
    { id: "door", name: "File the Story", par: 60, needs: ["copy"], final: true, hints: function (g) {
      return g.flag("slip")
        ? { k: ":slip", list: [
            "The filing slip asks for three counts. You have already seen all of them.",
            "Count the bulletins on the wire, the claims that were wrong on the corkboard, and the photos on the wall.",
            "Bulletins 3, wrong claims 2, photos 4."] }
        : { k: ":pass", list: [
            "The console printed you something to get past the door.",
            "Hold the press pass, then tap the exit door.",
            "Press pass on the door. Then fill in the filing slip."] };
    } }
  ],

  items: {
    factsheet: { name: "Fact desk sheet", icon: "📋", text: "FACT DESK: CONFIRMED FIGURES\nHarbour Bridge opened: 1932\nMount Aurelia height: 2,314 m\nMayor Vance took office: 2019\nMeridian Tower floors: 48\nRiver Orne length: 212 km" },
    archkey:   { name: "Archive key", icon: "🗝️", desc: "A small steel key on a card tag marked ARCHIVE." },
    memo:      { name: "Budget memo", icon: "📄", text: "CITY TRANSPORT BUDGET\nLast year: 120 million\nThis year: 126 million\nUNCHECKED press-office draft headline (do not trust it): “Transport budget up 4%”\nWork out the real change from the two budget figures above." },
    photolog:  { name: "Photo desk log", icon: "📝", text: "PHOTO DESK LOG: HARBOUR RALLY\nFrames A to D.\n• Frame C was shot before frame B.\n• Frame A was shot between C and B.\n• Frame D was the last frame of the night." },
    proof:     { name: "Page proof", icon: "📰", text: "FRONT PAGE PROOF\nHARBOUR RALLY ENDS PEACEFULLY\nA [nuetral] observer said the crowd stayed calm. Police shared [evidnce] of no incidents, a [wittness] confirmed, and the paper's [sorce] asked not to be named.\nCOPY DESK: fix every [bracketed] word. The first letters of the corrections, in order, are the SEND passcode." },
    pass:      { name: "Press pass", icon: "🪪", desc: "A laminated pass printed with tonight's date. It will work on the exit door's reader." }
  },

  lines: {
    start: ["Good evening and welcome to the Meridian Wire, {n}! Eleven fifty-eight and the front page has a problem."],
    wireOk: ["The drawer pops open! A fact desk sheet. Remember: if it isn't checked, it isn't news."],
    factsOk: ["Two wrong figures caught before print. That is why we check, {n}."],
    headlineOk: ["Five percent, not four. The sub-editors will weep with joy."],
    photosOk: ["C, A, B, D. The photo desk has never looked so organised."],
    copyOk: ["Passcode accepted. Even the printer is impressed."],
    clock: ["Midnight is very close. The doors do not care about your feelings."]
  },

  secrets: [
    { id: "mug",    x: 314, y: 281, text: "Tucked behind the editor's coffee mug: a tiny golden bolt, still warm." },
    { id: "clock",  x: 260, y: 56,  text: "Balanced on top of the wall clock, where only the nosy would look: a golden bolt." },
    { id: "window", x: 187, y: 202, text: "Wedged in the corner of the window frame: a golden bolt, catching the city lights." }
  ],

  init: function (g) {
    ["nrDrawerOpen", "nrBoardOk", "nrCabOpen", "nrPhotoOk", "nrConsoleOn"].forEach(function (id) { g.hide(id); });
  },

  on: {
    clock: function (g) {
      g.examine("Wall clock", "Two minutes to midnight. A small brass plate under the clock reads: “News waits for no one.”", "Clock: 11:58 p.m., deadline is midnight.");
      g.say("clock");
    },
    window: function (g) { g.examine("Window", "The city glitters below. Somewhere out there, a very large crowd is reading the news without you."); },
    mug: function (g) { g.examine("Coffee mug", "Cold coffee in a mug that says WORLD'S OKAYEST EDITOR. It has been here a while."); },
    note: function (g) { g.examine("Sticky note", "A yellow sticky note on the editor's desk, in red pen: “Drawer code = the time of the FIRST bulletin on the wire, four digits, no colon. Don't be clever. — Ed.”", "Sticky note: drawer code is the time of the FIRST bulletin, four digits, no colon."); },
    teleprinter: function (g) {
      g.examine("The wire machine", "The teleprinter chatters out three bulletins on one strip of paper:\n  BULLETIN 3 · 23:52 · Harbour rally ends\n  BULLETIN 1 · 23:07 · Crowds gather at the harbour\n  BULLETIN 2 · 23:41 · Fireworks begin early\nThey are printed in the order they were filed, not the order they happened.", "Wire printout: bulletins at 23:52, 23:07 and 23:41.");
    },
    drawer: function (g) {
      if (g.flag("wire")) return g.examine("Editor's drawer", "Open and empty now, apart from a few paperclips and a very old mint.");
      g.code({ id: "wire", title: "Editor's drawer", intro: "A four-digit lock. The sticky note on the desk says what it wants.", answer: "2307", onOk: function () {
        g.set("wire"); g.give("factsheet"); g.show("nrDrawerOpen"); g.clear("wire", "wireOk");
        g.note("The corkboard claims can be checked against this sheet.");
        g.note("Wire printout had 3 bulletins in total (23:07, 23:41, 23:52).");
        g.loot("Drawer open", "Inside: the fact desk's sheet of confirmed figures.", "factsheet");
      } });
    },
    board: function (g) {
      if (g.flag("facts")) return g.examine("Corkboard", "Claims 1, 3 and 5 are confirmed. Claims 2 and 4 are crossed out in red.");
      if (!g.flag("wire")) return g.examine("Corkboard", "Five draft claims for the lead story are pinned here. You have nothing to check them against yet. The editor's desk might have a reference.");
      g.toggles({ id: "facts", title: "Check the claims", intro: "Switch ON every claim your fact desk sheet confirms. Leave the wrong ones OFF.",
        labels: ["1 · Harbour Bridge opened in 1932", "2 · Mount Aurelia is 2,413 m tall", "3 · Mayor Vance took office in 2019", "4 · Meridian Tower has 84 floors", "5 · River Orne is 212 km long"],
        states: ["UNCONFIRMED", "CONFIRMED"], answer: [true, false, true, false, true], go: "Send to the desk", onOk: function () {
          g.set("facts"); g.give("archkey"); g.show("nrBoardOk"); g.clear("facts", "factsOk");
          g.note("Wrong claims on the board: claim 2 (the mountain) and claim 4 (the tower).");
          g.loot("Claims checked", "The night editor pins something to the corrected board: a small steel key tagged ARCHIVE.", "archkey");
        } });
    },
    cabinet: function (g, held) {
      if (g.flag("cabUnlocked")) return g.examine("Archive cabinet", "The top drawer is open. Apart from a few empty folders, there is nothing else useful in it.");
      if (held === "archkey") {
        g.set("cabUnlocked"); g.take("archkey"); g.give("memo"); g.show("nrCabOpen");
        g.note("The layout screen needs a headline that matches the budget memo.");
        g.loot("Archive cabinet", "The steel key turns. In the top drawer there is a single folder: the city transport budget.", "memo");
      } else if (held) g.wrongTool();
      else g.examine("Archive cabinet", "A grey steel cabinet marked ARCHIVE. The top drawer has a small lock.", "Archive cabinet: small steel lock.");
    },
    layout: function (g) {
      if (g.flag("headline")) return g.examine("Layout screen", "The page now carries the right headline: “Transport budget up 5%”. The picture desk has sent over its log.");
      if (!g.flag("cabUnlocked")) return g.examine("Layout screen", "The front page needs a headline about the transport budget. The draft says “up 4%”, but nobody has checked it against the real numbers. They must be in the archive.");
      g.choice({ id: "headline", title: "Pick the headline", intro: "The memo says the budget went from 120 million to 126 million. The press office's 4% draft was never checked. Work out the real change and pick the accurate headline.",
        options: ["Transport budget up 4%", "Transport budget up 5%", "Transport budget up 6%", "Transport budget up 12%"], answer: 1, onOk: function () {
          g.set("headline"); g.give("photolog"); g.clear("headline", "headlineOk");
          g.note("Real budget change: 120 to 126 million = +6 million = 5%. The 4% draft was wrong.");
          g.note("Photo log: order the four photos on the wall (there are four photos, A to D).");
          g.loot("Headline fixed", "The screen reloads with the corrected headline, and the picture desk sends its log through.", "photolog");
        } });
    },
    "photo:*": function (g, held, id) {
      var pid = id.slice(6);
      if (g.flag("photos")) return g.examine("Photo " + pid.toUpperCase(), PHOTOS[pid]);
      if (!g.flag("headline")) return g.examine("Photo wall", "Four prints from the harbour rally, labelled A to D, pinned in no particular order. You would need the picture desk's log to know how they fit together.");
      g.sequence("photos", PHOTO_ORDER, pid, {
        title: "The photo wall",
        onPick: function (p) { var e = document.querySelector("[data-hs=\"photo:" + p + "\"]"); if (e) e.classList.add("picked"); },
        okLine: "That frame goes there. Keep going!",
        resetLine: "Wrong order! The prints fall off the wall. Start again!",
        onReset: function () { g.shake("#scene"); document.querySelectorAll(".pic.picked").forEach(function (x) { x.classList.remove("picked"); }); },
        onDone: function () {
          g.set("photos"); g.give("proof"); g.show("nrPhotoOk"); g.clear("photos", "photosOk");
          g.note("Page proof printed: fix the four bracketed words, then use their first letters on the SEND console.");
          g.loot("Photos in order", "The printer clunks and prints a page proof with four deliberate mistakes in square brackets.", "proof");
        }
      });
    },
    console: function (g) {
      if (g.flag("copy")) return g.examine("SEND console", "The screen shows PASSCODE ACCEPTED in green letters.");
      if (!g.flag("photos")) return g.examine("SEND console", "A console with a big red SEND key. It wants a four-letter passcode. Nobody has told you what it is yet.");
      g.code({ id: "copy", title: "SEND console", intro: "Four letters. The copy desk's rule: the first letter of each correction, in order.", answer: "NEWS", mode: "letters", onOk: function () {
        g.set("copy"); g.give("pass"); g.show("nrConsoleOn"); g.clear("copy", "copyOk");
        g.note("The press pass is for the reader on the exit door.");
        g.loot("Passcode accepted", "The console beeps happily and prints a laminated press pass.", "pass");
      } });
    },
    door: function (g, held) {
      if (held === "pass") { g.take("pass"); g.set("slip"); }
      else if (held) return g.wrongTool();
      if (!g.flag("slip")) return g.examine("Exit door", "The doors lock at midnight. A reader beside them wants a press pass, and a slot holds a blank filing slip.", "Exit door: needs a press pass.");
      g.quant({ id: "door", title: "Filing slip", intro: "Fill in the slip: write down the totals for tonight: how many bulletins were on the wire printout, how many corkboard claims turned out WRONG, and how many photos are on the wall. Check your notebook.", rows: [
        { icon: "📰", label: "Wire bulletins printed" }, { icon: "❌", label: "Wrong claims (of 5)" }, { icon: "📷", label: "Photos on the wall" }
      ], answer: [3, 2, 4], go: "File it", onOk: function () {
        g.set("escaped"); g.attr("nrLed", "fill", "#46e29a"); g.clear("door");
      } });
    }
  },

  svg: String.raw`<svg id="scene" viewBox="0 0 1000 480" role="group" aria-label="The Meridian Wire newsroom, almost midnight">
<defs>
 <linearGradient id="nrWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a586f"/><stop offset="1" stop-color="#1a3744"/></linearGradient>
 <linearGradient id="nrSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1633"/><stop offset="1" stop-color="#2c4a7c"/></linearGradient>
 <linearGradient id="nrDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93724b"/><stop offset="1" stop-color="#5c4128"/></linearGradient>
 <linearGradient id="nrMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0d7df"/><stop offset="1" stop-color="#7d8998"/></linearGradient>
 <linearGradient id="nrCork" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfa066"/><stop offset="1" stop-color="#a77c44"/></linearGradient>
 <linearGradient id="nrDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5632"/><stop offset="1" stop-color="#553a20"/></linearGradient>
</defs>
<rect width="1000" height="380" fill="url(#nrWall)"/>
<rect y="380" width="1000" height="100" fill="#2d211b"/><path d="M0 410H1000M0 445H1000" stroke="#1d1410" stroke-width="3"/>
<rect y="372" width="1000" height="10" fill="#1c2f3a"/>

<g data-hs="window" tabindex="0" role="button" data-label="Window" aria-label="Window"><rect x="30" y="60" width="170" height="146" fill="transparent"/>
 <rect x="34" y="64" width="162" height="162" fill="url(#nrSky)" stroke="#0d1a26" stroke-width="6"/>
 <circle cx="165" cy="98" r="14" fill="#f4ecc8"/>
 <g fill="#0b1424"><rect x="40" y="170" width="26" height="56"/><rect x="70" y="150" width="30" height="76"/><rect x="104" y="180" width="24" height="46"/><rect x="132" y="140" width="34" height="86"/><rect x="170" y="172" width="22" height="54"/></g>
 <g fill="#ffd96b"><rect x="46" y="180" width="5" height="6"/><rect x="56" y="196" width="5" height="6"/><rect x="78" y="160" width="5" height="6"/><rect x="88" y="178" width="5" height="6"/><rect x="140" y="152" width="5" height="6"/><rect x="152" y="172" width="5" height="6"/><rect x="112" y="192" width="5" height="6"/><rect x="176" y="186" width="5" height="6"/></g>
 <path d="M115 64V226M34 145H196" stroke="#0d1a26" stroke-width="4"/></g>

<g data-hs="clock" tabindex="0" role="button" data-label="Wall clock" aria-label="Wall clock"><rect x="224" y="58" width="72" height="72" fill="transparent"/>
 <circle cx="260" cy="95" r="34" fill="#f3ecd8" stroke="#2b2118" stroke-width="5"/>
 <g stroke="#2b2118" stroke-width="2"><path d="M260 66V72M260 118V124M231 95H237M283 95H289"/></g>
 <path d="M260 95L258.5 66" stroke="#2b2118" stroke-width="3" stroke-linecap="round"/><path d="M260 95L256.6 74" stroke="#2b2118" stroke-width="4.5" stroke-linecap="round"/><path d="M260 95L268 70" stroke="#c0392b" stroke-width="1.5"/><circle cx="260" cy="95" r="3.4" fill="#2b2118"/></g>

<g data-hs="board" tabindex="0" role="button" data-label="Corkboard of draft claims" aria-label="Corkboard of draft claims"><rect x="320" y="60" width="240" height="170" fill="transparent"/>
 <rect x="322" y="62" width="236" height="166" rx="6" fill="url(#nrCork)" stroke="#5c3a1c" stroke-width="6"/>
 <text x="440" y="76" text-anchor="middle" font-family="Georgia,serif" font-size="10" font-weight="700" fill="#5c3a1c" letter-spacing="2">DRAFT CLAIMS</text>
 <g font-family="Georgia,serif" font-size="9" fill="#2b2118">
  <g transform="rotate(-2 385 92)"><rect x="335" y="82" width="100" height="36" fill="#fff8dc" stroke="#cdbf8f"/><circle cx="385" cy="85" r="3" fill="#c0392b"/><text x="342" y="98"><tspan font-weight="700">1</tspan> Harbour Bridge</text><text x="342" y="110">opened in 1932</text></g>
  <g transform="rotate(2 495 92)"><rect x="445" y="82" width="100" height="36" fill="#fff8dc" stroke="#cdbf8f"/><circle cx="495" cy="85" r="3" fill="#2f6fd0"/><text x="452" y="98"><tspan font-weight="700">2</tspan> Mount Aurelia</text><text x="452" y="110">is 2,413 m tall</text></g>
  <g transform="rotate(1 385 138)"><rect x="335" y="126" width="100" height="36" fill="#fff8dc" stroke="#cdbf8f"/><circle cx="385" cy="129" r="3" fill="#1f9d57"/><text x="342" y="142"><tspan font-weight="700">3</tspan> Mayor Vance took</text><text x="342" y="154">office in 2019</text></g>
  <g transform="rotate(-2 495 138)"><rect x="445" y="126" width="100" height="36" fill="#fff8dc" stroke="#cdbf8f"/><circle cx="495" cy="129" r="3" fill="#c0392b"/><text x="452" y="142"><tspan font-weight="700">4</tspan> Meridian Tower</text><text x="452" y="154">has 84 floors</text></g>
  <g transform="rotate(1 440 184)"><rect x="390" y="172" width="100" height="36" fill="#fff8dc" stroke="#cdbf8f"/><circle cx="440" cy="175" r="3" fill="#e0a800"/><text x="397" y="188"><tspan font-weight="700">5</tspan> River Orne is</text><text x="397" y="200">212 km long</text></g>
 </g>
 <g id="nrBoardOk" font-family="Roboto,sans-serif" font-size="20" font-weight="700"><text x="418" y="112" fill="#1f9d57">✓</text><text x="528" y="112" fill="#c0392b">✗</text><text x="418" y="156" fill="#1f9d57">✓</text><text x="528" y="156" fill="#c0392b">✗</text><text x="473" y="202" fill="#1f9d57">✓</text></g></g>

<g data-hs="layout" tabindex="0" role="button" data-label="Page layout screen" aria-label="Page layout screen"><rect x="108" y="212" width="134" height="92" fill="transparent"/>
 <rect x="112" y="216" width="126" height="76" rx="5" fill="#1a1d29" stroke="#0a0c14" stroke-width="4"/>
 <rect x="119" y="223" width="112" height="62" fill="#e9e6d9"/>
 <rect x="125" y="229" width="100" height="12" fill="#c0392b" opacity=".85"/><text x="175" y="239" text-anchor="middle" font-family="Georgia,serif" font-size="8" font-weight="700" fill="#fff">HEADLINE ?</text>
 <g fill="#a9a595"><rect x="125" y="247" width="46" height="3"/><rect x="125" y="254" width="46" height="3"/><rect x="125" y="261" width="46" height="3"/><rect x="125" y="268" width="46" height="3"/><rect x="178" y="247" width="47" height="32" fill="#8c98a8"/></g>
 <rect x="168" y="292" width="14" height="10" fill="#0a0c14"/></g>

<rect x="70" y="300" width="262" height="14" rx="3" fill="url(#nrDesk)"/><rect x="82" y="314" width="238" height="76" fill="#5c4128"/>
<g data-hs="drawer" tabindex="0" role="button" data-label="Editor's drawer" aria-label="Editor's drawer, locked"><rect x="104" y="326" width="112" height="48" fill="transparent"/>
 <rect x="108" y="328" width="104" height="42" rx="3" fill="#7a5a3a" stroke="#2b2118" stroke-width="2"/>
 <rect x="124" y="336" width="72" height="14" rx="2" fill="#111"/><g fill="#ffb02e"><rect x="134" y="344" width="10" height="3"/><rect x="150" y="344" width="10" height="3"/><rect x="166" y="344" width="10" height="3"/><rect x="182" y="344" width="10" height="3"/></g>
 <rect x="142" y="358" width="36" height="5" rx="2" fill="#c9a24b"/>
 <g id="nrDrawerOpen"><rect x="108" y="364" width="104" height="24" rx="3" fill="#9a7650" stroke="#2b2118" stroke-width="2"/><rect x="118" y="368" width="84" height="10" fill="#3b2a18"/><path d="M130 372h26M170 372h22" stroke="#d6c28a" stroke-width="3"/></g></g>

<g data-hs="note" tabindex="0" role="button" data-label="Sticky note" aria-label="Sticky note"><rect x="248" y="262" width="44" height="42" fill="transparent"/>
 <g transform="rotate(-6 270 282)"><rect x="252" y="266" width="36" height="34" fill="#ffe66b" stroke="#d1b230"/><path d="M257 276h26M257 283h22M257 290h16" stroke="#c0392b" stroke-width="2"/></g></g>
<g data-hs="mug" tabindex="0" role="button" data-label="Coffee mug" aria-label="Coffee mug"><rect x="300" y="278" width="28" height="24" fill="transparent"/>
 <rect x="304" y="282" width="18" height="18" rx="3" fill="#e8e1d2" stroke="#2b2118" stroke-width="2"/><path d="M322 287q8 0 8 6t-8 5" fill="none" stroke="#2b2118" stroke-width="2.5"/><rect x="306" y="285" width="14" height="3" fill="#6b3f1d"/></g>

<g data-hs="teleprinter" tabindex="0" role="button" data-label="Wire machine" aria-label="Wire machine"><rect x="368" y="234" width="156" height="104" fill="transparent"/>
 <rect x="372" y="240" width="62" height="40" fill="#fff" stroke="#9aa3ad" stroke-width="2" transform="rotate(-4 403 260)"/>
 <g stroke="#5c6672" stroke-width="2.4" transform="rotate(-4 403 260)"><path d="M378 249H426M378 257H420M378 265H426M378 273H414"/></g>
 <rect x="380" y="274" width="136" height="56" rx="8" fill="url(#nrMetal)" stroke="#2b3440" stroke-width="3"/>
 <rect x="392" y="284" width="64" height="12" rx="3" fill="#2b3440"/><circle cx="478" cy="290" r="6" fill="#c0392b"/><circle cx="498" cy="290" r="6" fill="#e0a800"/>
 <g fill="#2b3440"><rect x="394" y="304" width="14" height="8" rx="2"/><rect x="412" y="304" width="14" height="8" rx="2"/><rect x="430" y="304" width="14" height="8" rx="2"/><rect x="448" y="304" width="14" height="8" rx="2"/><rect x="466" y="304" width="14" height="8" rx="2"/></g></g>
<rect x="364" y="330" width="164" height="10" rx="3" fill="url(#nrDesk)"/><rect x="376" y="340" width="10" height="40" fill="#3a2a18"/><rect x="506" y="340" width="10" height="40" fill="#3a2a18"/>

<text x="690" y="50" text-anchor="middle" font-family="Georgia,serif" font-size="11" font-weight="700" fill="#cfe3ee" letter-spacing="3">HARBOUR RALLY</text>
<g class="pic" data-hs="photo:a" tabindex="0" role="button" data-label="Photo A" aria-label="Photo A"><rect x="598" y="58" width="84" height="64" fill="transparent"/>
 <rect x="600" y="60" width="80" height="60" fill="#d9d2c0" stroke="#fff" stroke-width="4"/><rect x="606" y="66" width="68" height="40" fill="#5c7186"/><g fill="#1f2a36"><circle cx="618" cy="96" r="5"/><circle cx="632" cy="94" r="5"/><circle cx="646" cy="96" r="5"/><circle cx="660" cy="94" r="5"/><rect x="612" y="100" width="56" height="6"/></g>
 <circle cx="612" cy="112" r="8" fill="#c0392b"/><text x="612" y="116" text-anchor="middle" font-family="Roboto,sans-serif" font-size="11" font-weight="700" fill="#fff">A</text></g>
<g class="pic" data-hs="photo:b" tabindex="0" role="button" data-label="Photo B" aria-label="Photo B"><rect x="698" y="58" width="84" height="64" fill="transparent"/>
 <rect x="700" y="60" width="80" height="60" fill="#d9d2c0" stroke="#fff" stroke-width="4"/><rect x="706" y="66" width="68" height="40" fill="#0b1633"/><g stroke="#ffd447" stroke-width="2" stroke-linecap="round"><path d="M730 80l0-9M730 80l8-6M730 80l9 2M730 80l-8-6M730 80l-9 2M752 92l0-7M752 92l6-4M752 92l-6-4M752 92l6 4M752 92l-6 4"/></g>
 <circle cx="712" cy="112" r="8" fill="#c0392b"/><text x="712" y="116" text-anchor="middle" font-family="Roboto,sans-serif" font-size="11" font-weight="700" fill="#fff">B</text></g>
<g class="pic" data-hs="photo:c" tabindex="0" role="button" data-label="Photo C" aria-label="Photo C"><rect x="598" y="128" width="84" height="64" fill="transparent"/>
 <rect x="600" y="130" width="80" height="60" fill="#d9d2c0" stroke="#fff" stroke-width="4"/><rect x="606" y="136" width="68" height="40" fill="#6c8a6a"/><rect x="616" y="142" width="22" height="34" fill="#3b4a56"/><rect x="642" y="142" width="22" height="34" fill="#3b4a56"/><rect x="638" y="142" width="4" height="34" fill="#cfe3ee"/><path d="M606 176h68" stroke="#4d5b49" stroke-width="3"/>
 <circle cx="612" cy="182" r="8" fill="#c0392b"/><text x="612" y="186" text-anchor="middle" font-family="Roboto,sans-serif" font-size="11" font-weight="700" fill="#fff">C</text></g>
<g class="pic" data-hs="photo:d" tabindex="0" role="button" data-label="Photo D" aria-label="Photo D"><rect x="698" y="128" width="84" height="64" fill="transparent"/>
 <rect x="700" y="130" width="80" height="60" fill="#d9d2c0" stroke="#fff" stroke-width="4"/><rect x="706" y="136" width="68" height="40" fill="#8a8f97"/><g stroke="#3a2a18" stroke-width="3" stroke-linecap="round"><path d="M728 166l14-22M752 166l14-22"/></g><g fill="#c9a24b"><rect x="724" y="164" width="10" height="6"/><rect x="748" y="164" width="10" height="6"/></g>
 <circle cx="712" cy="182" r="8" fill="#c0392b"/><text x="712" y="186" text-anchor="middle" font-family="Roboto,sans-serif" font-size="11" font-weight="700" fill="#fff">D</text></g>
<g id="nrPhotoOk" font-family="Roboto,sans-serif" font-size="12" font-weight="700" fill="#ffd447" stroke="#1a3744" stroke-width="2.5" paint-order="stroke"><text x="652" y="108">2</text><text x="752" y="108">3</text><text x="652" y="178">1</text><text x="752" y="178">4</text></g>

<rect x="586" y="342" width="116" height="10" rx="3" fill="url(#nrDesk)"/><rect x="596" y="352" width="8" height="30" fill="#3a2a18"/><rect x="684" y="352" width="8" height="30" fill="#3a2a18"/>
<g data-hs="console" tabindex="0" role="button" data-label="SEND console" aria-label="SEND console"><rect x="590" y="290" width="112" height="56" fill="transparent"/>
 <rect x="594" y="296" width="104" height="46" rx="6" fill="#262b36" stroke="#0a0c14" stroke-width="3"/>
 <rect x="602" y="302" width="52" height="22" rx="3" fill="#06150d"/><text x="628" y="317" text-anchor="middle" font-family="monospace" font-size="9" fill="#2f9d62">PASSCODE ?</text>
 <g id="nrConsoleOn"><rect x="602" y="302" width="52" height="22" rx="3" fill="#0e3a22"/><text x="628" y="317" text-anchor="middle" font-family="monospace" font-size="9" font-weight="700" fill="#5cf59a">SEND OK</text></g>
 <circle cx="676" cy="313" r="12" fill="#c0392b" stroke="#6b1b13" stroke-width="3"/><text x="676" y="316" text-anchor="middle" font-family="Roboto,sans-serif" font-size="7" font-weight="700" fill="#fff">SEND</text>
 <g fill="#555d6b"><rect x="602" y="330" width="14" height="6" rx="1.5"/><rect x="620" y="330" width="14" height="6" rx="1.5"/><rect x="638" y="330" width="14" height="6" rx="1.5"/><rect x="656" y="330" width="14" height="6" rx="1.5"/></g></g>

<g data-hs="cabinet" tabindex="0" role="button" data-label="Archive cabinet" aria-label="Archive cabinet, locked"><rect x="716" y="212" width="98" height="190" fill="transparent"/>
 <rect x="720" y="216" width="90" height="184" rx="4" fill="url(#nrMetal)" stroke="#2b3440" stroke-width="3"/>
 <g stroke="#2b3440" stroke-width="3"><path d="M720 276H810M720 338H810"/></g>
 <rect x="738" y="232" width="54" height="30" rx="2" fill="#f4f1e6" stroke="#2b3440" stroke-width="2"/><text x="765" y="251" text-anchor="middle" font-family="Georgia,serif" font-size="9" font-weight="700" fill="#2b2118" letter-spacing="1">ARCHIVE</text>
 <circle cx="765" cy="268" r="4" fill="#c9a24b" stroke="#2b3440" stroke-width="1.5"/><rect x="750" y="292" width="30" height="5" rx="2" fill="#2b3440"/><rect x="750" y="354" width="30" height="5" rx="2" fill="#2b3440"/>
 <g id="nrCabOpen"><rect x="710" y="230" width="106" height="42" rx="3" fill="#aab3bf" stroke="#2b3440" stroke-width="3"/><rect x="718" y="236" width="90" height="22" fill="#e9e3cf"/><path d="M724 244h50M724 251h38" stroke="#7d8998" stroke-width="3"/></g></g>

<rect x="852" y="92" width="132" height="310" rx="5" fill="#1d1510"/>
<g data-hs="door" tabindex="0" role="button" data-label="Exit door" aria-label="Exit door"><rect x="848" y="64" width="140" height="340" fill="transparent"/>
 <rect x="862" y="104" width="108" height="298" fill="url(#nrDoor)" stroke="#2b1b0e" stroke-width="3"/>
 <rect x="878" y="124" width="76" height="110" fill="none" stroke="#3d2814" stroke-width="3"/><rect x="878" y="252" width="76" height="130" fill="none" stroke="#3d2814" stroke-width="3"/>
 <rect x="878" y="70" width="76" height="24" rx="4" fill="#0f5a34" stroke="#06301b" stroke-width="2"/><text x="916" y="87" text-anchor="middle" font-family="Roboto,sans-serif" font-size="14" font-weight="700" fill="#e9fff3" letter-spacing="3">EXIT</text>
</g>
<g pointer-events="none"><rect x="928" y="250" width="32" height="48" rx="4" fill="#3a4350" stroke="#0a0c14" stroke-width="2"/><rect x="934" y="258" width="20" height="4" rx="2" fill="#0a0c14"/><circle id="nrLed" cx="944" cy="278" r="5" fill="#c0392b"/><rect x="934" y="286" width="20" height="6" rx="1" fill="#c9d0d8"/></g>
</svg>`
});
})();
