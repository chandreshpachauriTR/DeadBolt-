/* Deadbolt icon set: custom gradient icons that replace the system emojis in the app's UI, rewards and dialogs.
 * Puzzle items (inventory, notebook, item pop-ups, scene art) keep their own emoji; everything else is converted
 * automatically, so strings in the code can keep using plain emoji (they also stay emoji in copied share text). */
(function () {
"use strict";
var DB = window.DB;
var O = ' stroke="#2a1d4d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
function lg(id, stops) {
  return '<linearGradient id="gi-' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops.map(function (c, i) { return '<stop offset="' + (i / (stops.length - 1)) + '" stop-color="' + c + '"/>'; }).join("") + "</linearGradient>";
}
var DEFS = lg("metal", ["#f1f5fa", "#a9b8ca", "#6f8197"]) + lg("gold", ["#fff3b0", "#ffc83d", "#d98a00"]) + lg("wood", ["#e0a96f", "#b06f3c", "#7d4826"]) +
  lg("wood2", ["#c98a52", "#8f5530"]) + lg("purple", ["#c3adff", "#7358c9", "#3f2c86"]) + lg("pink", ["#ff9cc2", "#e53d82"]) + lg("green", ["#86e6a8", "#1f9d57"]) +
  lg("red", ["#ff9a7a", "#d93a1f"]) + lg("fire", ["#ffe680", "#ff9d1c", "#e8430b"]) + lg("blue", ["#d6ecff", "#5aa6ee", "#2060b4"]) + lg("bronze", ["#f4bf8b", "#b8672a"]) +
  lg("silver", ["#fbfcfe", "#a9b4c2"]) + lg("plat", ["#eefaff", "#8fd6f6", "#4f9fd6"]) + lg("dark", ["#5b4a8a", "#2b1f55"]) + lg("glass", ["#f4fbff", "#bfe3f7"]);
function F(g) { return 'fill="url(#gi-' + g + ')"'; }

function bolt(g) {
  /* a hex-head bolt seen from the side: wide head, threaded shaft with a rounded tip */
  return '<g transform="rotate(-22 24 24)"><path d="M17 17h14v22.5c0 2.8-2.2 4.5-7 4.5s-7-1.7-7-4.5z" ' + F(g) + O + '/>' +
    '<path d="M17 23l14 4M17 29l14 4M17 35l14 4" stroke="#2a1d4d" stroke-width="1.8" opacity=".6" stroke-linecap="round"/>' +
    '<path d="M9 8.5Q9 5 12.5 5h23Q39 5 39 8.5V14.5Q39 18 35.5 18h-23Q9 18 9 14.5z" ' + F(g) + O + '/>' +
    '<path d="M18.5 5v13M29.5 5v13" stroke="#2a1d4d" stroke-width="1.6" opacity=".4"/><path d="M12.5 8.5h4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>';
}
function crate(body, lid, band) {
  return '<rect x="5" y="16" width="38" height="27" rx="3" ' + F(body) + O + '/><path d="M17 16v27M31 16v27" stroke="#5c3418" stroke-width="2" opacity=".45"/>' +
    '<rect x="3" y="9" width="42" height="9" rx="2.5" ' + F(lid) + O + '/><rect x="5" y="25" width="38" height="4.5" ' + F(band) + ' stroke="#2a1d4d" stroke-width="1.5"/><circle cx="24" cy="27.2" r="3" fill="#ffe680"' + O + '/>';
}
function medal(g) {
  return '<path d="M14 3h9l3 13h-9z" ' + F("red") + O + '/><path d="M34 3h-9l-3 13h9z" ' + F("blue") + O + '/><circle cx="24" cy="30" r="14" ' + F(g) + O + '/>' +
    '<circle cx="24" cy="30" r="9.5" fill="none" stroke="#2a1d4d" stroke-width="1.6" opacity=".4"/><path d="M24 24l2 4 4.5.6-3.2 3.1.8 4.4L24 33.8 19.9 36l.8-4.4-3.2-3.1 4.5-.6z" fill="#fff" opacity=".9"/>';
}
function lock(open) {
  return '<path d="' + (open ? "M15 21v-6a9 9 0 0 1 17-4" : "M15 21v-6a9 9 0 0 1 18 0v6") + '" fill="none" stroke="#2a1d4d" stroke-width="5.5" stroke-linecap="round"/><path d="' + (open ? "M15 21v-6a9 9 0 0 1 17-4" : "M15 21v-6a9 9 0 0 1 18 0v6") + '" fill="none" stroke="url(#gi-metal)" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="9" y="21" width="30" height="22" rx="5" ' + F("gold") + O + '/><circle cx="24" cy="30" r="3.2" fill="#2a1d4d"/><rect x="22.6" y="31" width="2.8" height="7" rx="1.2" fill="#2a1d4d"/>';
}
function speaker(off) {
  return '<path d="M5 18h8l10-8v28l-10-8H5z" ' + F("gold") + O + '/>' + (off ? '<path d="M31 18l11 12M42 18L31 30" stroke="#d93a1f" stroke-width="3.5" stroke-linecap="round"/>' : '<path d="M30 17c3 4 3 10 0 14M35 12c6 7 6 17 0 24" fill="none" stroke="#7358c9" stroke-width="3" stroke-linecap="round"/>');
}
var CLOUD = '<path d="M13 37a9 9 0 0 1-1-18 12 12 0 0 1 23-2 9 9 0 0 1 1 20z" ' + F("glass") + O + '/>';

var ICONS = {
  bolt: bolt("metal"), boltgold: bolt("gold"),
  coin: '<circle cx="24" cy="24" r="18" ' + F("gold") + O + '/><circle cx="24" cy="24" r="12.5" fill="none" stroke="#b36b00" stroke-width="2"/><text x="24" y="31" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="19" fill="#8a4b00">$</text>',
  key: '<g transform="rotate(45 24 24)"><circle cx="24" cy="12" r="8.5" ' + F("gold") + O + '/><circle cx="24" cy="12" r="3" fill="#2a1d4d"/><rect x="21.5" y="19" width="5" height="23" rx="1.5" ' + F("gold") + O + '/><rect x="26.5" y="33" width="7" height="4" rx="1" ' + F("gold") + O + '/><rect x="26.5" y="26" width="5" height="4" rx="1" ' + F("gold") + O + '/></g>',
  timer: '<rect x="20" y="3" width="8" height="5" rx="1.5" ' + F("metal") + O + '/><path d="M36 12l3.5-3.5" stroke="#2a1d4d" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="27" r="16" ' + F("glass") + O + '/><circle cx="24" cy="27" r="11.5" fill="#fff" stroke="#2a1d4d" stroke-width="1.4"/><path d="M24 27v-9" stroke="#d93a1f" stroke-width="3" stroke-linecap="round"/><path d="M24 27l5 3" stroke="#2a1d4d" stroke-width="2.5" stroke-linecap="round"/>',
  hourglass: '<path d="M11 5h26M11 43h26" stroke="#2a1d4d" stroke-width="4.5" stroke-linecap="round"/><path d="M14 5h20v8c0 6-7 8-7 11s7 5 7 11v8H14v-8c0-6 7-8 7-11s-7-5-7-11z" ' + F("glass") + O + '/><path d="M17 38c2-4 5-6 7-6s5 2 7 6z" ' + F("gold") + '/><path d="M18 9h12c0 4-3 6-6 8-3-2-6-4-6-8z" ' + F("gold") + '/>',
  flame: '<path d="M24 3C26 13 39 17 39 31A15 15 0 0 1 9 31C9 24 14 20 17 13C19 18 21 20 24 21C23 14 22 8 24 3Z" ' + F("fire") + O + '/><path d="M24 24C26 29 31 31 31 36A7 7 0 0 1 17 36C17 32 21 30 24 24Z" fill="#fff3b0"/>',
  spot: '<path d="M18 19L4 44h40L30 19z" fill="#ffe680" opacity=".55"/><rect x="13" y="4" width="22" height="15" rx="4" ' + F("dark") + O + '/><ellipse cx="24" cy="19" rx="9" ry="3.2" fill="#fff3b0"' + O + '/><path d="M18 9h12" stroke="#c3adff" stroke-width="2" stroke-linecap="round"/>',
  lock: lock(false), unlock: lock(true),
  crate: crate("wood", "wood2", "gold"),
  goldcrate: crate("gold", "gold", "wood") + '<path d="M41 4l1.4 3.6L46 9l-3.6 1.4L41 14l-1.4-3.6L36 9l3.6-1.4z" fill="#fff" stroke="#2a1d4d" stroke-width="1.3"/>',
  gift: '<rect x="7" y="21" width="34" height="22" rx="3.5" ' + F("purple") + O + '/><rect x="5" y="14" width="38" height="9" rx="3" ' + F("purple") + O + '/><rect x="21" y="14" width="6" height="29" ' + F("pink") + ' stroke="#2a1d4d" stroke-width="1.5"/><path d="M24 14C15 3 7 9 14 14ZM24 14C33 3 41 9 34 14Z" ' + F("pink") + O + '/>',
  crown: '<path d="M6 37L8 14l11 11 5-14 5 14 11-11 2 23z" ' + F("gold") + O + '/><rect x="6" y="37" width="36" height="6" rx="2" ' + F("gold") + O + '/><circle cx="24" cy="31" r="3" fill="#e53d82" stroke="#2a1d4d" stroke-width="1.5"/><circle cx="13" cy="33" r="2" fill="#5aa6ee" stroke="#2a1d4d" stroke-width="1.2"/><circle cx="35" cy="33" r="2" fill="#5aa6ee" stroke="#2a1d4d" stroke-width="1.2"/>',
  tv: '<path d="M17 12L11 4M31 12L37 4" stroke="#2a1d4d" stroke-width="2.5" stroke-linecap="round"/><rect x="4" y="12" width="40" height="29" rx="7" ' + F("purple") + O + '/><rect x="9" y="17" width="25" height="19" rx="4" fill="#0f2a1c" stroke="#2a1d4d" stroke-width="2"/><rect x="11" y="19" width="21" height="15" rx="3" ' + F("green") + ' opacity=".9"/><path d="M13 23h17M13 27h17M13 31h17" stroke="#0f2a1c" stroke-width="1" opacity=".35"/><circle cx="39" cy="21" r="2.4" ' + F("gold") + ' stroke="#2a1d4d" stroke-width="1.2"/><circle cx="39" cy="28" r="2.4" ' + F("gold") + ' stroke="#2a1d4d" stroke-width="1.2"/><circle cx="39" cy="35" r="1.7" fill="#ff4a3a"/>',
  trophy: '<path d="M14 6h20v12a10 10 0 0 1-20 0z" ' + F("gold") + O + '/><path d="M14 10H7c0 8 3 11 8 12M34 10h7c0 8-3 11-8 12" fill="none" stroke="#2a1d4d" stroke-width="2.6" stroke-linecap="round"/><rect x="21" y="28" width="6" height="8" ' + F("gold") + O + '/><rect x="14" y="36" width="20" height="7" rx="2" ' + F("gold") + O + '/><path d="M18 9v8" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/>',
  globe: '<circle cx="24" cy="24" r="18" ' + F("blue") + O + '/><path d="M13 16c4-1 6 1 8 4s-1 6-4 6-4 3-3 6c-4-3-6-9-1-16zM29 12c4 0 7 3 8 7-3 0-4 2-6 2s-3-3-3-5zM27 28c3-1 7 0 8 3-2 4-5 6-8 6z" ' + F("green") + ' stroke="#2a1d4d" stroke-width="1.2"/>',
  book: '<path d="M24 12c-5-4-12-4-18-2v28c6-2 13-2 18 2 5-4 12-4 18-2V10c-6-2-13-2-18 2z" ' + F("glass") + O + '/><path d="M24 12v28" stroke="#2a1d4d" stroke-width="2"/><path d="M10 17c4-1 8-1 11 1M10 23c4-1 8-1 11 1M27 18c3-2 7-2 11-1M27 24c3-2 7-2 11-1" stroke="#7358c9" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  cloud: CLOUD, cloudoff: CLOUD + '<path d="M8 8l32 32" stroke="#d93a1f" stroke-width="4.5" stroke-linecap="round"/>',
  ticket: '<path d="M5 14h38v7a3.5 3.5 0 0 0 0 7v7H5v-7a3.5 3.5 0 0 0 0-7z" ' + F("gold") + O + '/><path d="M30 14v21" stroke="#2a1d4d" stroke-width="2" stroke-dasharray="3 3"/><path d="M17.5 19l1.9 3.8 4.1.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-.6z" fill="#b8650b"/>',
  phone: '<path d="M10 9c-3 3-3 8 3 17s14 15 20 15c3-1 5-3 5-6l-6-4-4 3c-3-1-8-6-10-9l3-4-4-7z" ' + F("dark") + O + '/><path d="M29 8c5 1 9 5 10 10M29 14c2 .6 4 2.4 4.6 4.6" fill="none" stroke="#ffc83d" stroke-width="3" stroke-linecap="round"/>',
  bronze: medal("bronze"), silver: medal("silver"), gold: medal("gold"),
  platinum: '<path d="M24 4l16 13-16 27L8 17z" ' + F("plat") + O + '/><path d="M8 17h32M18 17l6-13 6 13-6 27z" stroke="#2a1d4d" stroke-width="1.5" fill="none" opacity=".45"/><path d="M14 12l3-3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M40 6l1 2.6 2.6 1-2.6 1L40 13l-1-2.4-2.6-1 2.6-1z" fill="#fff" stroke="#2a1d4d" stroke-width="1"/>',
  bag: '<path d="M18.5 10a5.5 5.5 0 0 1 11 0" fill="none" stroke="#2a1d4d" stroke-width="3.2" stroke-linecap="round"/><path d="M8 24c0-8 5-13 16-13s16 5 16 13v14a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" ' + F("red") + O + '/><path d="M8 27h32" stroke="#2a1d4d" stroke-width="2" opacity=".4"/><rect x="14" y="30" width="20" height="11" rx="4" ' + F("gold") + O + '/><path d="M24 30v4.5" stroke="#2a1d4d" stroke-width="2"/><circle cx="24" cy="36" r="1.8" fill="#2a1d4d"/><path d="M5 26v10M43 26v10" stroke="#2a1d4d" stroke-width="3.4" stroke-linecap="round"/>',
  contract: '<path d="M10 4h22l8 8v32H10z" ' + F("glass") + O + '/><path d="M32 4v8h8" fill="none" stroke="#2a1d4d" stroke-width="2" stroke-linejoin="round"/><path d="M16 20h18M16 26h18M16 32h9" stroke="#7358c9" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="37" r="6" ' + F("red") + O + '/>',
  spark: '<path d="M20 4l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" ' + F("gold") + O + '/><path d="M37 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" ' + F("gold") + ' stroke="#2a1d4d" stroke-width="1.5" stroke-linejoin="round"/>',
  calendar: '<rect x="6" y="9" width="36" height="34" rx="6" fill="#fff"' + O + '/><path d="M6 15a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v6H6z" ' + F("red") + O + '/><path d="M15 5v8M33 5v8" stroke="#2a1d4d" stroke-width="3.5" stroke-linecap="round"/><g fill="#7358c9"><rect x="12" y="26" width="6" height="5" rx="1.2"/><rect x="21" y="26" width="6" height="5" rx="1.2"/><rect x="30" y="26" width="6" height="5" rx="1.2"/><rect x="12" y="34" width="6" height="5" rx="1.2"/><rect x="21" y="34" width="6" height="5" rx="1.2" fill="#e53d82"/></g>',
  star: '<path d="M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z" ' + F("gold") + O + '/>',
  party: '<path d="M5 43l9-26 17 17z" ' + F("gold") + O + '/><path d="M10 33l5 5M14 24l9 9" stroke="#2a1d4d" stroke-width="1.5"/><circle cx="30" cy="10" r="2.6" fill="#e53d82"/><circle cx="40" cy="18" r="2.6" fill="#5aa6ee"/><circle cx="23" cy="6" r="2.2" fill="#1f9d57"/><circle cx="39" cy="31" r="2.2" fill="#ffc83d"/><path d="M24 17c4-1 6-4 6-7M30 25c3 0 7-1 8-5" fill="none" stroke="#7358c9" stroke-width="2" stroke-linecap="round"/>',
  share: '<path d="M10 24v14a3 3 0 0 0 3 3h22a3 3 0 0 0 3-3V24" fill="none" stroke="#2a1d4d" stroke-width="6" stroke-linecap="round"/><path d="M10 24v14a3 3 0 0 0 3 3h22a3 3 0 0 0 3-3V24" fill="none" stroke="url(#gi-purple)" stroke-width="2.6" stroke-linecap="round"/><path d="M24 30V7M15 15l9-9 9 9" fill="none" stroke="#2a1d4d" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 30V7M15 15l9-9 9 9" fill="none" stroke="url(#gi-gold)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  soundon: speaker(false), soundoff: speaker(true),
  install: '<rect x="12" y="4" width="24" height="40" rx="5" ' + F("dark") + O + '/><rect x="15" y="10" width="18" height="24" rx="2" ' + F("glass") + '/><path d="M24 14v12M19 22l5 5 5-5" stroke="#7358c9" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<circle cx="24" cy="24" r="19" ' + F("green") + O + '/><path d="M14 25l7 7 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  mic: '<rect x="17" y="3" width="14" height="22" rx="7" ' + F("metal") + O + '/><path d="M17 12h14M17 17h14" stroke="#2a1d4d" stroke-width="1.5" opacity=".5"/><path d="M11 21c0 9 5 14 13 14s13-5 13-14" fill="none" stroke="#2a1d4d" stroke-width="3.5" stroke-linecap="round"/><path d="M24 35v8M17 43h14" stroke="#2a1d4d" stroke-width="3.5" stroke-linecap="round"/>',
  watch: '<rect x="16" y="2" width="16" height="13" rx="3" ' + F("dark") + O + '/><rect x="16" y="33" width="16" height="13" rx="3" ' + F("dark") + O + '/><circle cx="24" cy="24" r="14" ' + F("gold") + O + '/><circle cx="24" cy="24" r="10" fill="#fff" stroke="#2a1d4d" stroke-width="1.5"/><path d="M24 24v-7M24 24l5 3" stroke="#2a1d4d" stroke-width="2.5" stroke-linecap="round"/>',
  tophat: '<ellipse cx="24" cy="36" rx="20" ry="6" ' + F("dark") + O + '/><path d="M12 36V12c0-4 24-4 24 0v24z" ' + F("dark") + O + '/><ellipse cx="24" cy="12" rx="12" ry="3.5" fill="#2b1f55" stroke="#2a1d4d" stroke-width="2"/><rect x="12" y="27" width="24" height="6" ' + F("gold") + ' stroke="#2a1d4d" stroke-width="1.5"/>',
  dice: '<rect x="6" y="6" width="36" height="36" rx="8" fill="#fff"' + O + '/><g fill="#2a1d4d"><circle cx="16" cy="16" r="3.2"/><circle cx="32" cy="16" r="3.2"/><circle cx="16" cy="32" r="3.2"/><circle cx="32" cy="32" r="3.2"/></g><circle cx="24" cy="24" r="3.6" fill="#d93a1f"/>',
  ice: '<path d="M10 14L24 6l14 8v18L24 42 10 32z" ' + F("glass") + O + '/><path d="M10 14l14 8 14-8M24 22v20" stroke="#2a1d4d" stroke-width="1.6" opacity=".5" fill="none"/><path d="M15 16l4-3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>',
  web: '<circle cx="24" cy="24" r="20" ' + F("blue") + O + '/><g stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M24 6v36M6 24h36M11 11l26 26M37 11L11 37"/><path d="M24 15l6.4 2.6L33 24l-2.6 6.4L24 33l-6.4-2.6L15 24l2.6-6.4z"/><path d="M24 9.5l10.2 4.3L38.5 24l-4.3 10.2L24 38.5l-10.2-4.3L9.5 24l4.3-10.2z"/></g>',
  eye: '<path d="M3 24C10 11 38 11 45 24 38 37 10 37 3 24z" fill="#fff"' + O + '/><circle cx="24" cy="24" r="9" ' + F("gold") + O + '/><circle cx="24" cy="24" r="4.5" fill="#2a1d4d"/><circle cx="21.5" cy="21" r="2" fill="#fff"/>',
  megaphone: '<path d="M6 19h9l20-10v30L15 29H6z" ' + F("gold") + O + '/><path d="M12 29l3 12h6l-3-12" ' + F("dark") + O + '/><path d="M39 17c3 4 3 10 0 14" stroke="#7358c9" stroke-width="3" fill="none" stroke-linecap="round"/>',
  clapper: '<rect x="6" y="18" width="36" height="25" rx="3" ' + F("dark") + O + '/><path d="M6 18l4-10 30 6-3 4z" fill="#fff"' + O + '/><path d="M15 9l-3 9M25 11l-3 9M35 13l-3 9" stroke="#2a1d4d" stroke-width="4"/><path d="M13 28h22M13 34h14" stroke="#ffc83d" stroke-width="2.6" stroke-linecap="round"/>',
  snow: '<g stroke="#2a1d4d" stroke-width="7" stroke-linecap="round"><path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19"/></g><g stroke="#cfeaff" stroke-width="3.4" stroke-linecap="round"><path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19"/></g>',
  bulb: '<path d="M24 4a14 14 0 0 0-8 25c2 2 2 4 2 6h12c0-2 0-4 2-6A14 14 0 0 0 24 4z" ' + F("gold") + O + '/><rect x="18" y="36" width="12" height="5" rx="2" ' + F("metal") + O + '/><path d="M21 44h6" stroke="#2a1d4d" stroke-width="2.4" stroke-linecap="round"/>',
  help: '<circle cx="24" cy="24" r="19" ' + F("purple") + O + '/><text x="24" y="34" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="26" fill="#fff">?</text>'
};

/* emoji -> icon. Variation selectors are matched and dropped. */
var MAP = {
  "🔩": "bolt", "💰": "coin", "🔑": "key", "⏱": "timer", "⏳": "hourglass", "🔥": "flame", "🔒": "lock", "🔓": "unlock", "📦": "crate", "🎁": "gift",
  "👑": "crown", "📺": "tv", "🏆": "trophy", "🌍": "globe", "📖": "book", "☁": "cloud", "📴": "cloudoff", "🎟": "ticket", "📞": "phone",
  "🥉": "bronze", "🥈": "silver", "🥇": "gold", "💎": "platinum", "🎒": "bag", "🤝": "contract", "✨": "spark", "📅": "calendar", "⭐": "star",
  "🎉": "party", "📤": "share", "🔊": "soundon", "🔇": "soundoff", "📲": "install", "✅": "check", "🎤": "mic", "⌚": "watch", "🎩": "tophat",
  "🎲": "dice", "🧊": "ice", "🕸": "web", "👁": "eye", "📣": "megaphone", "🎬": "clapper", "❄": "snow", "💡": "bulb", "❔": "help"
};
var keys = Object.keys(MAP), RX = new RegExp("(" + keys.join("|") + ")\\uFE0F?", "g");

DB.icon = function (name) { return '<svg class="gi gi-' + name + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>'; };
DB.gfx = function (html) { return String(html).replace(RX, function (m, e) { return MAP[e] ? DB.icon(MAP[e]) : m; }); };

/* the sprite: gradients and one <symbol> per icon, referenced with <use> */
function sprite() {
  var s = '<svg id="gi-sprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + DEFS + "</defs>" +
    Object.keys(ICONS).map(function (n) { return '<symbol id="i-' + n + '" viewBox="0 0 48 48">' + ICONS[n] + "</symbol>"; }).join("") + "</svg>";
  var d = document.createElement("div"); d.innerHTML = s; document.body.insertBefore(d.firstChild, document.body.firstChild);
}

/* Swap emojis for icons in everything the app renders, except puzzle items and the room art. */
var SKIP = ".slot, #held, #notes, .poem, #room, .loot.item, .noicons, script, style, textarea, input, svg";
function convert(root) {
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), hits = [], n;
  while ((n = w.nextNode())) { RX.lastIndex = 0; if (RX.test(n.nodeValue)) hits.push(n); }
  hits.forEach(function (t) {
    var p = t.parentNode; if (!p || (p.closest && p.closest(SKIP))) return;
    var html = DB.gfx(t.nodeValue.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }));
    var tpl = document.createElement("template"); tpl.innerHTML = html; p.replaceChild(tpl.content, t);
  });
}
function start() {
  sprite(); convert(document.body);
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === "characterData") { var p = m.target.parentNode; if (p && p.nodeType === 1) convert(p); return; }
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1) convert(n); else if (n.nodeType === 3 && n.parentNode) convert(n.parentNode); });
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
