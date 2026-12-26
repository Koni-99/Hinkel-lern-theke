// ───────── Backstuben-Chaos: Zeichnungen (Ware, Laden, Backstube, Kunden) ─────────
// Sorte s: 0 Brot, 1 Brötchen, 2 Brezel, 3 Stuten. Obendrauf b: 0 nichts, 1 Mohn, 2 Kerne, 3 eingeschnitten, 4 Hagelzucker.
const CH_SORTEN = [
  { n: 'Brot', g0: 6.2, g1: 9.4, preis: 6, mit: [3, 2], h: 38, kl: 1 },
  { n: 'Brötchen', g0: 3.6, g1: 6.2, preis: 4, mit: [1, 2], h: 33, kl: 1.08 },
  { n: 'Brezel', g0: 4.6, g1: 7.6, preis: 5, mit: [2], h: 44, kl: .88 },
  { n: 'Stuten', g0: 5.4, g1: 8.6, preis: 7, mit: [4], h: 34, kl: .86 },
];
const CH_DRAUF = [null,
  { n: 'Mohn', ab: 2, farbe: '#4A4E63', wort: 'mit Mohn' },
  { n: 'Kerne', ab: 4, farbe: '#6E8E3A', wort: 'mit Kernen' },
  { n: 'Messer', ab: 3, farbe: '#8C98A4', wort: 'eingeschnitten' },
  { n: 'Zucker', ab: 6, farbe: '#D98FA8', wort: 'mit Zucker' },
];
const CH_NAMEN = { '0-0': 'Brot', '0-3': 'Schnittbrot', '0-2': 'Kernebrot', '1-0': 'Brötchen', '1-1': 'Mohnbrötchen', '1-2': 'Kernebrötchen', '2-0': 'Brezel', '2-2': 'Kernebrezel', '3-0': 'Stuten', '3-4': 'Zuckerstuten' };
const CH_GLAS = [1, 3, 2, 4]; // Reihenfolge der Gläser auf der Werkbank

// ── Farben mischen und Ware als fertige Bildchen ──
const ch_hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function ch_misch(a, b, t){ const p = ch_hex(a), q = ch_hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; }
const CH_TON = [
  [['#FBF0D8', '#EBD6AB', '#CFAE78'], ['#EDB56A', '#BF7530', '#7C4215'], ['#6A5142', '#33241B', '#150E0A']],
  [['#FCF3DF', '#F0DDB6', '#D6B884'], ['#F9CB82', '#DB9240', '#9C581E'], ['#6A5142', '#33241B', '#150E0A']],
  [['#F8E8C6', '#EACF9E', '#C9A468'], ['#D98A3E', '#9C4F1C', '#5A2A0D'], ['#5E483B', '#2B1E17', '#120C08']],
  [['#FDF4DC', '#F3E1B4', '#D8BC84'], ['#F8BE66', '#CE7F2C', '#8A4915'], ['#6A5142', '#33241B', '#150E0A']],
];
const ch_farbe = (s, k, ton) => (ton <= 1 ? ch_misch(CH_TON[s][0][k], CH_TON[s][1][k], ton) : ch_misch(CH_TON[s][1][k], CH_TON[s][2][k], ton - 1));
function ch_brezelPfad(g){ g.beginPath(); g.moveTo(-14, 16); g.bezierCurveTo(-35, 6, -31, -22, -10, -20); g.bezierCurveTo(4, -18, 6, -2, 0, 6); g.bezierCurveTo(-6, -2, -4, -18, 10, -20); g.bezierCurveTo(31, -22, 35, 6, 14, 16); g.moveTo(-10, 1); g.lineTo(12, 18); g.moveTo(10, 1); g.lineTo(-12, 18); }
/** Malt eine Ware um (0, 0), Brot etwa 64 breit */
function ch_form(g, s, b, ton){
  const f = [0, 1, 2].map((k) => ch_farbe(s, k, ton)), roh = ton < .35, kohle = ton > 1.45;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const kugel = (cx, cy, r) => { const v = g.createRadialGradient(cx - r * .35, cy - r * .5, r * .08, cx, cy, r * 1.08); v.addColorStop(0, f[0]); v.addColorStop(.55, f[1]); v.addColorStop(1, f[2]); return v; };
  const korn = (px, py, rot, l = 3.4) => { g.save(); g.translate(px, py); g.rotate(rot); g.fillStyle = kohle ? '#1B1510' : '#3F5520'; g.beginPath(); g.ellipse(0, .6, l, l * .56, 0, 0, 7); g.fill(); g.fillStyle = kohle ? '#2E241C' : '#8FB04A'; g.beginPath(); g.ellipse(-.3, -.2, l * .8, l * .4, 0, 0, 7); g.fill(); g.restore(); };
  if (s === 2) {
    ch_brezelPfad(g); g.strokeStyle = f[2]; g.lineWidth = 11.5; g.stroke();
    ch_brezelPfad(g); g.strokeStyle = f[1]; g.lineWidth = 8.6; g.stroke();
    g.save(); g.translate(-.8, -1.8); ch_brezelPfad(g); g.strokeStyle = f[0]; g.globalAlpha = kohle ? .3 : .75; g.lineWidth = 3; g.stroke(); g.restore();
    if (!roh && !kohle) { g.strokeStyle = '#FFE3AE'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-7, -20.4); g.quadraticCurveTo(-12, -20.6, -17, -17.8); g.stroke(); }
    if (b === 2) [[-24, -8, 1.3], [-20, 6, .8], [-12, 14, .2], [24, -8, -1.3], [20, 6, -.8], [12, 14, -.2], [-3, -12, 1], [4, -12, 2], [14, -19, .3], [0, 9, 1.4]].forEach(([a, c2, r]) => korn(a, c2, r, 3.5));
    else { g.fillStyle = kohle ? '#6B635C' : '#FFFFFF'; [[-24, -9], [-17, -16], [14, -19], [24, -7], [21, 5], [-21, 6], [-4, 13], [6, 11], [1, 3], [-13, 15], [12, 15]].forEach(([a, c2]) => g.fillRect(a - 1.3, c2 - 1.3, 2.6, 2.6)); }
    return;
  }
  if (s === 3) { // Geflochtener Stuten: Stränge legen sich übereinander
    const gl = [[-23, 1, 10.5], [-12, -1.5, 13.5], [1, -2.5, 15], [14, -1.5, 13.5], [24, 1, 10.5]];
    gl.forEach(([cx, cy, r], i) => { g.save(); g.translate(cx, cy); g.rotate(i % 2 ? .45 : -.45); g.scale(1.05, .98); g.fillStyle = kugel(0, 0, r); g.beginPath(); g.ellipse(0, 0, r * .92, r * 1.02, 0, 0, 7); g.fill(); g.strokeStyle = f[2]; g.globalAlpha = .55; g.lineWidth = 1.2; g.stroke(); g.globalAlpha = 1; g.strokeStyle = kohle ? 'rgba(255,255,255,.08)' : 'rgba(255,250,225,.6)'; g.lineWidth = 1.8; g.beginPath(); g.arc(-1, 0, r * .6, 3.6, 4.9); g.stroke(); g.restore(); });
    if (b === 4) for (let i = 0; i < 30; i++) { const a = zufallFest(i + 3) * 52 - 26, c2 = zufallFest(i + 90) * 16 - 13; g.fillStyle = kohle ? '#6B635C' : i % 3 ? '#FFFFFF' : '#F3E9F2'; g.fillRect(a, c2, 2.8, 2.5); }
    return;
  }
  const w = s === 0 ? 64 : 46, h = s === 0 ? 37 : 32, hw = w / 2, hh = h / 2;
  g.beginPath(); g.moveTo(-hw, 3); g.bezierCurveTo(-hw, -hh * 1.05, -hw * .62, -hh, 0, -hh); g.bezierCurveTo(hw * .62, -hh, hw, -hh * 1.05, hw, 3); g.bezierCurveTo(hw, hh * 1.02, hw * .7, hh, 0, hh); g.bezierCurveTo(-hw * .7, hh, -hw, hh * 1.02, -hw, 3); g.closePath();
  const v = g.createRadialGradient(-hw * .3, -hh * .55, 1, 0, 0, hw * 1.05); v.addColorStop(0, f[0]); v.addColorStop(.55, f[1]); v.addColorStop(1, f[2]); g.fillStyle = v; g.fill();
  g.save(); g.clip();
  const u = g.createLinearGradient(0, -hh, 0, hh); u.addColorStop(0, 'rgba(255,240,200,.32)'); u.addColorStop(.4, 'rgba(255,240,200,0)'); u.addColorStop(1, 'rgba(50,18,0,.32)'); g.fillStyle = u; g.fillRect(-hw, -hh, w, h);
  const schnitt = (x1, y1, x2, y2, br) => { const mx = (x1 + x2) / 2 + 2, my = (y1 + y2) / 2; for (const [wb, fa, dy] of [[br * 1.35, roh ? 'rgba(150,110,60,.55)' : f[2], 1], [br, kohle ? '#4A382B' : roh ? '#FFF8E8' : '#FFE2AA', 0], [br * .35, kohle ? '#5C4838' : 'rgba(255,255,255,.55)', -.6]]) { g.strokeStyle = fa; g.lineWidth = wb; g.beginPath(); g.moveTo(x1, y1 + dy); g.quadraticCurveTo(mx, my + dy, x2, y2 + dy); g.stroke(); } };
  if (s === 0) {
    if (b === 3) for (const px of [-17, 0, 17]) schnitt(px - 5, 9, px + 5, -10, 5.4);
    else { g.fillStyle = kohle ? 'rgba(200,190,180,.12)' : 'rgba(255,252,242,.8)'; for (let i = 0; i < 34; i++) { const a = i * 2.39, r = Math.sqrt(i / 34); g.globalAlpha = .75 - r * .4; g.beginPath(); g.arc(Math.cos(a) * r * 25, Math.sin(a) * r * 11 - 5, 1.2 + (i % 3) * .55, 0, 7); g.fill(); } g.globalAlpha = 1; }
  } else if (b !== 1) schnitt(-12, 2, 13, -3, 4.8);
  if (b === 1) { for (let i = 0; i < 95; i++) { const a = i * 2.39, r = Math.sqrt(i / 95); g.fillStyle = i % 4 ? '#25273A' : '#5B6078'; g.beginPath(); g.arc(Math.cos(a) * r * 19, Math.sin(a) * r * 11 - 3.2, 1.05, 0, 7); g.fill(); } }
  if (b === 2) for (let i = 0; i < (s === 0 ? 17 : 12); i++) { const a = i * 2.39, r = Math.sqrt((i + .4) / (s === 0 ? 17 : 12)); korn(Math.cos(a) * r * hw * .76, Math.sin(a) * r * hh * .66 - 3, i * 1.7, 3.7); }
  g.fillStyle = kohle ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-hw * .4, -hh * .58, hw * .26, 2.6, -.18, 0, 7); g.fill();
  g.restore();
}
let ch_lager = new Map(), ch_lagerSkal = 0;
/** Ware zeichnen. ton 0 roh, 1 gut, 2 verbrannt; o.schat: Bodenschatten, o.rot: Drehung */
function ch_ware(s, b, cx, cy, sk = 1, ton = 1, o = {}){
  if (ch_lagerSkal !== SKAL) { ch_lager = new Map(); ch_lagerSkal = SKAL; }
  const t = Math.round(klemm(ton, 0, 2) * 12) / 12, g1 = sk > .95 ? 1.35 : sk > .6 ? .95 : .58, key = s + '-' + b + '-' + t + '-' + g1;
  let bild = ch_lager.get(key);
  if (!bild) {
    if (ch_lager.size > 260) ch_lager = new Map();
    const k = SKAL * g1; bild = document.createElement('canvas'); bild.width = Math.ceil(80 * k); bild.height = Math.ceil(56 * k);
    const g = bild.getContext('2d'); g.setTransform(k, 0, 0, k, 40 * k, 28 * k); ch_form(g, s, b, t); ch_lager.set(key, bild);
  }
  if (o.schat !== false) { x.fillStyle = 'rgba(40,20,5,.24)'; x.beginPath(); x.ellipse(cx, cy + CH_SORTEN[s].h * .47 * sk, (s === 1 ? 21 : 29) * sk, 4.2 * sk, 0, 0, 7); x.fill(); }
  if (o.rot) { x.save(); x.translate(cx, cy); x.rotate(o.rot); x.drawImage(bild, -40 * sk, -28 * sk, 80 * sk, 56 * sk); x.restore(); }
  else x.drawImage(bild, cx - 40 * sk, cy - 28 * sk, 80 * sk, 56 * sk);
}
/** Kleines rundes Zeichen für das, was obendrauf kommt */
function ch_draufZeichen(b, cx, cy, r = 7){
  if (!b) return;
  x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(cx, cy, r + 1.4, 0, 7); x.fill(); x.fillStyle = CH_DRAUF[b].farbe; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.save(); x.translate(cx, cy); x.scale(r / 7, r / 7); x.lineCap = 'round';
  if (b === 1) { x.fillStyle = '#E4E6F2'; for (const [a, d] of [[-2.6, -2], [1.6, -3], [3, 1], [-1, 1.2], [-3, 3], [1.4, 3.8]]) { x.beginPath(); x.arc(a, d, 1.05, 0, 7); x.fill(); } }
  if (b === 2) { x.fillStyle = '#E3F2B4'; for (const [a, d, w] of [[-2, -1.4, .7], [2.4, 1.8, -.6]]) { x.beginPath(); x.ellipse(a, d, 3.1, 1.7, w, 0, 7); x.fill(); } }
  if (b === 3) { x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.7; x.beginPath(); for (const a of [-3, 0, 3]) { x.moveTo(a - 1.4, 3); x.lineTo(a + 1.4, -3); } x.stroke(); }
  if (b === 4) { x.fillStyle = '#FFFFFF'; for (const [a, d] of [[-3.4, -2.6], [.6, -3.2], [-1.4, .6], [2, 1.2]]) x.fillRect(a, d, 2.3, 2.3); }
  x.restore();
}

// ── Plätze ──
const CH_KARTE_Y = 114, CH_KARTE_H = 38, CH_OFEN_Y = 197, CH_OFEN_H = 118, CH_BANK_Y = 320, CH_KISTE_Y = 377, CH_KISTE_H = 58;
let ch_plaetze = 3, ch_sortZahl = 3, ch_ablN = 4;
const ch_ofenW = () => (ch_plaetze === 4 ? 82 : 110);
const ch_ofenX = (i) => (ch_plaetze === 4 ? 7 + i * 88 : 8 + i * 117);
const ch_kisteW = () => (ch_sortZahl === 4 ? 82 : 110);
const ch_kisteX = (i) => (ch_sortZahl === 4 ? 7 + i * 88 : 8 + i * 117);
const ch_glasX = (j) => 104 + j * 63.5;
const ch_slotX = (i) => 62 + i * 118;
const ch_ablageX = (j) => (ch_ablN === 6 ? 32 + j * 53 : 46 + j * 76);
const CH_BRETT = { x: 8, y: CH_BANK_Y + 3, w: 90, h: 47 };

// ── Fester Hintergrund (wird einmal gemalt und gemerkt) ──
const CH_FENSTER = { x: 14, y: 34, w: 332, h: 90 };
function ch_festMalen(einr){
  // Ladenwand: warmer Putz mit Holz unten
  x.fillStyle = linear(0, 0, 0, 160, [[0, '#F7E7C9'], [1, '#E8CD9C']]); x.fillRect(0, 0, W, 160);
  x.fillStyle = 'rgba(170,120,60,.07)'; for (let i = 0; i < 26; i++) x.fillRect(i * 14, 0, 7, 160);
  // Fenster mit Straße
  const f = CH_FENSTER;
  rr(f.x - 6, f.y - 6, f.w + 12, f.h + 12, 9); x.fillStyle = linear(0, f.y, 0, f.y + f.h, [[0, '#9A683A'], [1, '#64401F']]); x.fill();
  x.save(); rr(f.x, f.y, f.w, f.h, 5); x.clip();
  x.fillStyle = linear(0, f.y, 0, f.y + f.h, [[0, '#A9DAF0'], [.7, '#E4F2EE'], [1, '#F6EBD2']]); x.fillRect(f.x, f.y, f.w, f.h);
  x.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, d, s] of [[70, 46, 1], [196, 42, .8], [300, 50, 1.1]]) { x.beginPath(); x.arc(a, d, 6 * s, 0, 7); x.arc(a + 8 * s, d - 2, 8 * s, 0, 7); x.arc(a + 17 * s, d, 6 * s, 0, 7); x.fill(); }
  const haus = [['#E8AE80', 60, 58], ['#CF8262', 48, 66], ['#EFD095', 66, 56], ['#C3A2CF', 52, 60], ['#98C3AB', 60, 58], ['#E29C7B', 50, 62]];
  let hx = f.x - 6; const boden = f.y + f.h - 12;
  haus.forEach(([fa, hh, hw], i) => { x.fillStyle = fa; x.fillRect(hx, boden - hh, hw, hh); x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(hx + hw - 9, boden - hh, 9, hh); x.fillStyle = ['#8A4A34', '#6E5A66', '#9A5638'][i % 3]; x.beginPath(); x.moveTo(hx - 2, boden - hh); x.lineTo(hx + hw / 2, boden - hh - 13); x.lineTo(hx + hw + 2, boden - hh); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; for (let a = 0; a < 3; a++) for (let d = 0; d < 2; d++) x.fillRect(hx + 7 + a * 15, boden - hh + 9 + d * 19, 8, 11); hx += hw; });
  x.fillStyle = '#B7A78F'; x.fillRect(f.x, boden, f.w, 12); x.fillStyle = '#CFC1A8'; x.fillRect(f.x, boden, f.w, 3);
  x.restore();
  // Sprossen
  x.fillStyle = '#75502C'; x.fillRect(f.x + f.w / 3 - 2.5, f.y, 5, f.h); x.fillRect(f.x + f.w * 2 / 3 - 2.5, f.y, 5, f.h); x.fillStyle = 'rgba(255,230,180,.3)'; x.fillRect(f.x + f.w / 3 - 2.5, f.y, 1.4, f.h); x.fillRect(f.x + f.w * 2 / 3 - 2.5, f.y, 1.4, f.h);
  // Balken oben mit Lampen
  holz(-4, 0, W + 8, 15, 2, '#A06C3C', '#6E4522');
  for (const lx of [121, 239]) { const gold = einr.deko >= 3; x.strokeStyle = '#3B2110'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, 14); x.lineTo(lx, 24); x.stroke(); x.fillStyle = gold ? linear(lx - 14, 0, lx + 14, 0, [[0, '#A8740A'], [.35, '#FFE58A'], [.6, '#F2B400'], [1, '#8A5A00']]) : linear(lx - 14, 0, lx + 14, 0, [[0, '#33503F'], [.35, '#6E9C80'], [1, '#22382B']]); x.beginPath(); x.moveTo(lx - 4, 23); x.lineTo(lx + 4, 23); x.quadraticCurveTo(lx + 6, 29, lx + 15, 34); x.lineTo(lx - 15, 34); x.quadraticCurveTo(lx - 6, 29, lx - 4, 23); x.fill(); x.fillStyle = '#FFF4C8'; x.beginPath(); x.ellipse(lx, 34, 10, 2.6, 0, 0, 7); x.fill(); }
  // Schöner Laden: Hängepflanzen, dann Brotkörbe auf der Fensterbank
  if (einr.deko >= 1) for (const px of [20, 340]) { x.strokeStyle = '#7C5128'; x.lineWidth = 1; x.beginPath(); x.moveTo(px - 7, 58); x.lineTo(px, 44); x.lineTo(px + 7, 58); x.stroke(); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 4 + (i % 4) * 3; x.fillStyle = i % 2 ? '#4E9A52' : '#2F7A3E'; x.beginPath(); x.ellipse(px + Math.cos(a) * r, 60 + Math.abs(Math.sin(a)) * (6 + i * 1.5), 4.6, 3, a, 0, 7); x.fill(); } x.fillStyle = linear(px - 9, 0, px + 9, 0, [[0, '#D27A48'], [.4, '#EFA06E'], [1, '#93451F']]); x.beginPath(); x.moveTo(px - 9, 56); x.lineTo(px + 9, 56); x.lineTo(px + 6, 66); x.lineTo(px - 6, 66); x.fill(); x.fillStyle = '#F07C9A'; for (const [a, d] of [[-7, 72], [5, 70], [0, 78]]) { x.beginPath(); x.arc(px + a, d, 2.2, 0, 7); x.fill(); } }
  if (einr.deko >= 2) for (const px of [121, 239]) { ch_ware(0, 3, px - 5, 97, .42, 1, { schat: false, rot: -.9 }); ch_ware(0, 0, px + 6, 96, .42, 1, { schat: false, rot: 1.1 }); rr(px - 16, 100, 32, 17, 6); x.fillStyle = linear(0, 100, 0, 117, [[0, '#D9A860'], [1, '#8E5A24']]); x.fill(); x.strokeStyle = 'rgba(80,45,10,.4)'; x.lineWidth = 1; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(px - 15, 104 + i * 5); x.lineTo(px + 15, 104 + i * 5); x.stroke(); } }
  // ── Backstube: Ziegelwand ──
  x.fillStyle = '#7E4428'; x.fillRect(0, 186, W, 194);
  for (let r = 0; r < 14; r++) { const yy = 188 + r * 13; for (let k = -((r % 2) * 15); k < W; k += 30) { const z = zufallFest(r * 31 + k); x.fillStyle = `rgb(${158 + z * 32 | 0},${90 + z * 20 | 0},${60 + z * 13 | 0})`; rr(k + 1.2, yy + 1.2, 27.6, 10.6, 2.2); x.fill(); x.fillStyle = 'rgba(255,220,180,.13)'; x.fillRect(k + 3, yy + 2, 24, 1.6); } }
  x.fillStyle = linear(0, 186, 0, 240, [[0, 'rgba(35,12,4,.6)'], [1, 'rgba(35,12,4,0)']]); x.fillRect(0, 186, W, 54);
  for (let i = 0; i < ch_plaetze; i++) (i < einr.ofen + 2 ? ch_ofenGehaeuse : ch_ofenPlatz)(ch_ofenX(i), CH_OFEN_Y, i, einr);
  // ── Werkbank ──
  x.fillStyle = linear(0, 366, 0, H, [[0, '#5A3417'], [1, '#3A200E']]); x.fillRect(0, 366, W, H - 366);
  holz(-4, CH_BANK_Y, W + 8, 54, 3, '#E2B47A', '#B27A42');
  x.fillStyle = 'rgba(255,252,244,.55)'; for (let i = 0; i < 46; i++) { const a = zufallFest(i + 7) * W, d = CH_BANK_Y + 6 + zufallFest(i + 77) * 42; x.beginPath(); x.ellipse(a, d, 1 + zufallFest(i) * 5, .8 + zufallFest(i + 5) * 1.6, 0, 0, 7); x.globalAlpha = .5; x.fill(); } x.globalAlpha = 1;
  x.fillStyle = linear(0, CH_BANK_Y + 50, 0, CH_BANK_Y + 58, [[0, '#8A5A2C'], [1, '#5E3A1A']]); x.fillRect(0, CH_BANK_Y + 50, W, 7);
  // Arbeitsbrett
  const b = CH_BRETT; x.fillStyle = 'rgba(40,20,5,.28)'; rr(b.x + 1, b.y + 3, b.w, b.h, 9); x.fill(); holz(b.x, b.y, b.w, b.h, 9, '#F6DBAA', '#D8AE72'); x.strokeStyle = 'rgba(120,75,30,.4)'; x.lineWidth = 1; rr(b.x + 3, b.y + 3, b.w - 6, b.h - 6, 7); x.stroke();
  // ── Kisten ──
  for (let i = 0; i < ch_sortZahl; i++) ch_kiste(ch_kisteX(i), CH_KISTE_Y, i);
  // Fußleiste
  x.fillStyle = linear(0, 437, 0, H, [[0, '#4E2C14'], [1, '#2F1A0B']]); x.fillRect(0, 437, W, 43); x.fillStyle = 'rgba(255,210,140,.18)'; x.fillRect(0, 437, W, 1.2);
}
function ch_festTheke(einr){ // liegt über den Kunden
  const gold = ch_ablN === 6;
  holz(-4, 151, W + 8, 11, 3, gold ? '#E9BE72' : '#D6A36A', gold ? '#A87326' : '#9A6434');
  x.fillStyle = linear(0, 162, 0, 188, [[0, '#FFF6DE'], [1, '#F0D9AE']]); x.fillRect(0, 162, W, 26);
  x.fillStyle = linear(0, 162, 0, 172, [[0, 'rgba(90,55,20,.35)'], [1, 'rgba(90,55,20,0)']]); x.fillRect(0, 162, W, 10);
  for (let j = 0; j < ch_ablN; j++) { const bw = gold ? 46 : 58, px = ch_ablageX(j) - bw / 2; rr(px, 181, bw, 5.5, 2.7); x.fillStyle = linear(0, 181, 0, 187, [[0, '#FFFFFF'], [1, '#C9BFA9']]); x.fill(); x.strokeStyle = 'rgba(120,80,30,.25)'; x.lineWidth = .8; x.stroke(); }
  x.fillStyle = linear(0, 187, 0, 196, [[0, gold ? '#C08A2C' : '#7A4E28'], [1, '#43250F']]); x.fillRect(0, 187, W, 8);
  if (einr.glas) { const px = 343, py = 187; rr(px - 9, py - 22, 18, 21, 4); x.fillStyle = 'rgba(210,235,245,.8)'; x.fill(); x.save(); rr(px - 8, py - 21, 16, 19, 3); x.clip(); for (let i = 0; i < einr.glas * 9; i++) { x.fillStyle = i % 2 ? '#FFC72C' : '#D99A10'; x.beginPath(); x.ellipse(px - 6 + (i % 5) * 3, py - 3 - Math.floor(i / 5) * 2.8, 2.6, 1.7, 0, 0, 7); x.fill(); } x.restore(); x.strokeStyle = 'rgba(90,130,150,.7)'; x.lineWidth = 1; rr(px - 9, py - 22, 18, 21, 4); x.stroke(); rr(px - 10, py - 25, 20, 4, 2); x.fillStyle = '#B07A45'; x.fill(); }
}
function ch_ofenPlatz(ox, oy){
  const w = ch_ofenW(), h = CH_OFEN_H; rr(ox + 3, oy + 4, w - 6, h - 8, 12); x.fillStyle = 'rgba(30,12,4,.35)'; x.fill(); x.strokeStyle = 'rgba(255,225,160,.55)'; x.lineWidth = 2; x.setLineDash([7, 6]); x.stroke(); x.setLineDash([]);
  text('Platz für', ox + w / 2, oy + h / 2 - 9, { gr: 12, farbe: '#FFE3A8' }); text('einen Ofen', ox + w / 2, oy + h / 2 + 7, { gr: 12, farbe: '#FFE3A8' });
}
function ch_ofenGehaeuse(ox, oy, i, einr){
  const w = ch_ofenW(), h = CH_OFEN_H, um = einr.umluft;
  x.fillStyle = 'rgba(25,8,2,.4)'; rr(ox - 1, oy + 4, w + 2, h + 1, 13); x.fill();
  // Abzug
  x.fillStyle = linear(ox + w / 2 - 8, 0, ox + w / 2 + 8, 0, [[0, '#5E6872'], [.4, '#C9D2DA'], [1, '#58626C']]); x.fillRect(ox + w / 2 - 8, oy - 3, 16, 5);
  rr(ox, oy, w, h, 12); x.fillStyle = linear(ox, 0, ox + w, 0, um >= 2 ? [[0, '#9A6E1C'], [.18, '#F6DB96'], [.5, '#D9AE52'], [.85, '#A67A26'], [1, '#7C5610']] : [[0, '#8E99A4'], [.18, '#E4EAEF'], [.5, '#B9C3CC'], [.85, '#8B96A1'], [1, '#67717C']]); x.fill();
  x.save(); rr(ox, oy, w, h, 12); x.clip(); x.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < h; k += 3) x.fillRect(ox, oy + k, w, 1); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(ox, oy, w, 1.6); x.fillStyle = linear(0, oy + h - 20, 0, oy + h, [[0, 'rgba(20,20,30,0)'], [1, 'rgba(20,20,30,.35)']]); x.fillRect(ox, oy + h - 20, w, 20); x.restore();
  x.strokeStyle = 'rgba(30,38,46,.6)'; x.lineWidth = 1.2; rr(ox, oy, w, h, 12); x.stroke();
  rr(ox + 7, oy + 5, w - 14, 15, 5); x.fillStyle = linear(0, oy + 5, 0, oy + 20, [[0, '#3A4048'], [1, '#1E2228']]); x.fill();
  rr(ox + 6, oy + 23, w - 12, 63, 9); x.fillStyle = linear(0, oy + 23, 0, oy + 86, [[0, '#616B75'], [1, '#343A42']]); x.fill(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.stroke();
  rr(ox + 11, oy + 28, w - 22, 53, 6); x.fillStyle = '#160D08'; x.fill();
  rr(ox + 16, oy + 87.5, w - 32, 5, 2.5); x.fillStyle = linear(0, oy + 87, 0, oy + 93, [[0, '#FFFFFF'], [.5, '#B8C0C8'], [1, '#5F6973']]); x.fill();
  rr(ox + 7, oy + 96, w - 14, 14, 7); x.fillStyle = '#23272D'; x.fill();
}
function ch_kiste(kx, ky, s){
  const w = ch_kisteW(), h = CH_KISTE_H, m = kx + w / 2, eng = w < 100;
  rr(kx + 1, ky + 9, w - 2, 30, 6); x.fillStyle = linear(0, ky + 9, 0, ky + 34, [[0, '#3A2010'], [1, '#6E4423']]); x.fill();
  // Tuch und Teiglinge
  x.fillStyle = '#FBF4E4'; x.beginPath(); x.moveTo(kx + 3, ky + 12); for (let i = 0; i <= 6; i++) x.lineTo(kx + 3 + i * (w - 6) / 6, ky + (i % 2 ? 17 : 12)); x.lineTo(kx + w - 3, ky + 32); x.lineTo(kx + 3, ky + 32); x.fill();
  const sk = (s === 1 ? .82 : s === 2 ? .7 : .66) * (eng ? .86 : 1), ab = eng ? 21 : 29;
  for (const [a, d] of [[-ab, 15], [ab, 15], [0, 11]]) ch_ware(s, 0, m + a, ky + d, sk, 0);
  holz(kx, ky + 25, w, h - 26, 7, '#DBA467', '#8E5A2A');
  x.strokeStyle = 'rgba(60,32,10,.35)'; x.lineWidth = 1.2; rr(kx, ky + 25, w, h - 26, 7); x.stroke();
  rr(kx + 7, ky + 31, w - 14, 20, 6); x.fillStyle = linear(0, ky + 31, 0, ky + 51, [[0, '#FFFDF6'], [1, '#F3E3C2']]); x.fill(); x.strokeStyle = 'rgba(120,80,30,.4)'; x.lineWidth = 1; x.stroke();
  text(CH_SORTEN[s].n, m, ky + 41.5, { gr: 13, farbe: F.braun, schat: false });
}
/** Glas oder Messer auf der Werkbank, Mitte px, Fuß py */
function ch_glas(b, px, py, hell, kipp = 0){
  x.save(); x.translate(px, py); x.scale(.88, .88); if (kipp) { x.translate(0, -8 * kipp); x.rotate(-.9 * kipp); }
  if (!kipp) { x.fillStyle = 'rgba(40,20,5,.3)'; x.beginPath(); x.ellipse(0, 0, 19, 3.6, 0, 0, 7); x.fill(); }
  if (!hell) x.globalAlpha = .45;
  if (b === 3) { x.rotate(-.5); x.fillStyle = linear(0, -31, 0, -19, [[0, '#FFFFFF'], [.5, '#C9D2DA'], [1, '#7D8894']]); x.beginPath(); x.moveTo(-5, -30); x.lineTo(24, -28); x.quadraticCurveTo(31, -24, 24, -18); x.lineTo(-5, -18); x.closePath(); x.fill(); x.strokeStyle = 'rgba(40,50,60,.6)'; x.lineWidth = 1; x.stroke(); rr(-24, -30, 21, 12, 5); x.fillStyle = linear(0, -30, 0, -18, [[0, '#B0693A'], [1, '#6A3A18']]); x.fill(); x.fillStyle = '#F2D9A0'; x.beginPath(); x.arc(-18, -24, 1.4, 0, 7); x.arc(-10, -24, 1.4, 0, 7); x.fill(); }
  else {
    const fu = { 1: ['#4A4E66', '#23253A'], 2: ['#8FB04A', '#4E6A22'], 4: ['#FFFFFF', '#DCD0DC'] }[b];
    rr(-15, -31, 30, 31, 6); x.fillStyle = 'rgba(225,242,248,.85)'; x.fill();
    x.save(); rr(-13, -22, 26, 20, 4); x.clip(); x.fillStyle = linear(0, -22, 0, 0, [[0, fu[0]], [1, fu[1]]]); x.fillRect(-13, -22, 26, 22);
    for (let i = 0; i < 26; i++) { const a = zufallFest(i + b * 40) * 26 - 13, d = -zufallFest(i + b * 60) * 20 - 2; x.fillStyle = b === 1 ? (i % 2 ? '#6C7190' : '#181A2C') : b === 2 ? (i % 2 ? '#C4DB82' : '#3F5520') : (i % 2 ? '#FFFFFF' : '#C9B9C8'); if (b === 2) { x.beginPath(); x.ellipse(a, d, 3, 1.6, i, 0, 7); x.fill(); } else x.fillRect(a, d, 1.9, 1.9); } x.restore();
    x.fillStyle = 'rgba(255,255,255,.65)'; rr(-11, -27, 3.5, 22, 1.7); x.fill(); x.strokeStyle = 'rgba(80,110,125,.6)'; x.lineWidth = 1.1; rr(-15, -31, 30, 31, 6); x.stroke();
    rr(-16.5, -37, 33, 8, 3); x.fillStyle = linear(-16, 0, 16, 0, [[0, '#8A5A2C'], [.4, '#E2B47A'], [1, '#7A4A20']]); x.fill();
  }
  x.restore();
}

// ── Kunden ──
const CH_HAUT = ['#F6D3B6', '#EDBB94', '#D69A6C', '#A86B45', '#7A4A2E', '#F3C7A2'];
const CH_HAAR = ['#3B2416', '#6B3E1F', '#C98A3E', '#1E1A18', '#8E8A88', '#B4502A', '#E8C36A'];
const CH_HEMD = [['#E7714F', '#B84A2E'], ['#4F8FC9', '#2E5E8E'], ['#68A866', '#3E7A3C'], ['#C57BB8', '#8E4D84'], ['#F0B43C', '#B9811A'], ['#5BA6A0', '#337A74'], ['#8A6BD1', '#5B42A0']];
const CH_ARTEN = {
  normal: { sagt: ['Guten Morgen!', 'Hallo!', 'Ich hätte gern …'], ged: 1, geld: 1 },
  eilig: { sagt: ['Hab es eilig!', 'Schnell, bitte!'], ged: .68, geld: 1.4, neu: 'Eilige Kunden: wenig Zeit, viel Geld' },
  kind: { sagt: ['Hunger!', 'Ich, ich, ich!'], ged: 1, geld: .8, neu: 'Kinder: machen alle anderen fröhlich' },
  stamm: { sagt: ['Wie immer!', 'Das Übliche!'], ged: 1.25, geld: 1.3, neu: 'Stammkunden: wollen immer dasselbe' },
  geduldig: { sagt: ['Lass dir Zeit!', 'Ich warte gern'], ged: 1.8, geld: .9, neu: 'Dieser Mensch hat viel Zeit' },
  gross: { sagt: ['Für die Familie!', 'Alles für mich!'], ged: 1.15, geld: 1.15, neu: 'Großbestellung: drei Sachen auf einmal' },
  fein: { sagt: ['Nur perfekt!', 'Goldbraun, bitte'], ged: 1.3, geld: 1, neu: 'Feinschmecker: perfekt gebacken zahlt viel mehr' },
  abhol: { sagt: ['Ich hatte angerufen'], ged: 1.4, geld: 1.6 },
};
/** Rundes Zeichen für die Kundenart */
function ch_artZeichen(art, cx, cy, t){
  const f = { eilig: '#E0452E', kind: '#4F9ED9', stamm: '#E0577A', geduldig: '#5BA66A', gross: '#8A5A2C', fein: '#E0A526', abhol: '#7A5BC0' }[art]; if (!f) return;
  x.save(); x.translate(cx, cy); if (art === 'eilig') x.rotate(Math.sin(t * 14) * .16);
  x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fill(); x.fillStyle = f; x.beginPath(); x.arc(0, 0, 8.6, 0, 7); x.fill();
  x.fillStyle = x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.6; x.lineCap = 'round'; x.lineJoin = 'round';
  if (art === 'eilig') { x.beginPath(); x.moveTo(1.5, -5.5); x.lineTo(-3.5, 1); x.lineTo(-.3, 1); x.lineTo(-1.5, 5.5); x.lineTo(3.8, -1.2); x.lineTo(.5, -1.2); x.closePath(); x.fill(); }
  if (art === 'stamm') { x.beginPath(); x.moveTo(0, 5); x.bezierCurveTo(-8, -1, -4.5, -6, 0, -2.2); x.bezierCurveTo(4.5, -6, 8, -1, 0, 5); x.fill(); }
  if (art === 'kind') { x.beginPath(); x.arc(0, 0, 4.8, .25, Math.PI - .25); x.stroke(); x.beginPath(); x.arc(-2.4, -2, 1.1, 0, 7); x.arc(2.4, -2, 1.1, 0, 7); x.fill(); }
  if (art === 'geduldig') { x.beginPath(); x.arc(0, 0, 5, 0, 7); x.moveTo(0, -2.6); x.lineTo(0, 0); x.lineTo(2.4, 1.4); x.stroke(); }
  if (art === 'gross') { rr(-4.6, -2, 9.2, 7, 1.4); x.fill(); x.beginPath(); x.arc(0, -2, 3, Math.PI, 0); x.stroke(); }
  if (art === 'fein') { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.5 : 5.8, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
  if (art === 'abhol') { x.lineWidth = 2.6; x.beginPath(); x.arc(2.5, -2.5, 5.4, Math.PI * .55, Math.PI * .98); x.stroke(); x.beginPath(); x.arc(-3.3, -3, 1.6, 0, 7); x.arc(3, 3.4, 1.6, 0, 7); x.fill(); }
  x.restore();
}
function ch_kundeMalen(k, zeit){
  const ein = ease.aus(Math.min(1, k.ein)), side = k.slot === 0 ? -1 : k.slot === 2 ? 1 : (k.seed < .5 ? -1 : 1);
  let cx = ch_slotX(k.slot) + (1 - ein) * side * 110, by = ein < 1 ? -Math.abs(Math.sin(k.ein * 12)) * 4 : 0;
  if (k.zust === 'froh') { const t = k.wegT; by = -Math.abs(Math.sin(t * 9)) * (k.art === 'kind' ? 12 : 7) * (1 - Math.min(1, t * .7)); cx += ease.ein(klemm((t - .35) / .8, 0, 1)) * side * 130; }
  if (k.zust === 'sauer') cx += ease.ein(Math.min(1, k.wegT / .9)) * side * 130 + Math.sin(k.wegT * 40) * 2;
  const geduld = k.zust === 'froh' ? 1 : k.zust === 'sauer' ? 0 : 1 - k.t / k.max, froh = k.zust === 'froh';
  const tempo = k.art === 'eilig' || geduld < .3 ? 7 : 2.2, atm = Math.sin(zeit * tempo + k.seed * 3) * 1.1;
  if (geduld < .3 && !k.zust) cx += Math.sin(zeit * 26 + k.seed * 9) * .8;
  const a = k.zust ? klemm(1.5 - k.wegT * 1.1, 0, 1) : Math.min(1, k.ein * 2), kl = k.art === 'kind' ? .84 : 1.06;
  x.save(); x.globalAlpha = a; x.translate(cx, by + (k.art === 'kind' ? 8 : 0) + 112); x.scale(kl, kl); x.translate(0, -112);
  const hy = 93 + atm * .45, haut = CH_HAUT[k.haut], haar = k.art === 'geduldig' ? '#D9D4CE' : CH_HAAR[k.haarF], [h1, h2] = CH_HEMD[k.hemd];
  // Körper
  rr(-33, 113 + atm, 66, 60, 22); x.fillStyle = linear(-33, 113, 33, 173, [[0, h1], [1, h2]]); x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; rr(-24, 117 + atm, 26, 6, 3); x.fill();
  x.fillStyle = haut; x.beginPath(); x.moveTo(-8, 113 + atm); x.lineTo(8, 113 + atm); x.lineTo(0, 124 + atm); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(-6, 109, 12, 6);
  if (froh && k.wegT > .15) { // Tüte mit Ware in der Hand
    x.save(); x.translate(side * -20, 116 + atm); x.rotate(Math.sin(zeit * 9) * .08); ch_ware(k.pos[0].s, k.pos[0].b, 0, -10, .5, 1, { schat: false, rot: -.8 }); x.fillStyle = linear(-11, 0, 11, 0, [[0, '#FFF3D6'], [1, '#D9B77E']]); x.beginPath(); x.moveTo(-11, -8); for (let i = 0; i <= 6; i++) x.lineTo(-11 + i * 22 / 6, i % 2 ? -5 : -8); x.lineTo(10, 20); x.lineTo(-10, 20); x.closePath(); x.fill(); x.fillStyle = '#C98A00'; x.beginPath(); x.arc(0, 6, 4, 0, 7); x.fill(); x.restore();
  }
  // Haare hinten
  x.fillStyle = haar; if (k.stil === 2) { rr(-21, hy - 14, 42, 40, 15); x.fill(); } if (k.stil === 1) { x.beginPath(); x.arc(0, hy - 21, 8.5, 0, 7); x.fill(); }
  // Kopf
  const rot = geduld < .3 && !froh ? ch_misch(haut, '#E8604A', (.3 - geduld) * .95) : haut;
  x.fillStyle = rot; x.beginPath(); x.arc(-18.5, hy + 2, 4.3, 0, 7); x.arc(18.5, hy + 2, 4.3, 0, 7); x.fill();
  x.fillStyle = radial(0, hy, 2, 23, [[0, ch_misch(haut, '#FFF6EC', .55)], [.55, rot], [1, rot]], -7, hy - 9); x.beginPath(); x.arc(0, hy, 18.5, 0, 7); x.fill();
  x.fillStyle = 'rgba(80,30,10,.1)'; x.beginPath(); x.arc(0, hy, 18.5, .2, Math.PI - .2); x.arc(0, hy - 5, 17, Math.PI - .2, .2, true); x.fill();
  // Haare vorne
  x.fillStyle = haar;
  if (k.stil <= 2) { x.beginPath(); x.arc(0, hy - 2, 19, Math.PI * 1.02, Math.PI * 1.98); x.quadraticCurveTo(8, hy - 13, -4, hy - 11.5); x.quadraticCurveTo(-14, hy - 10, -18.8, hy - 4); x.fill(); }
  if (k.stil === 3) for (let i = 0; i < 9; i++) { const w = Math.PI * (1.05 + i * .11); x.beginPath(); x.arc(Math.cos(w) * 16.5, hy - 2 + Math.sin(w) * 15, 6.4, 0, 7); x.fill(); }
  if (k.stil === 4) { x.fillStyle = h2; x.beginPath(); x.arc(0, hy - 5, 19.4, Math.PI, 0); x.fill(); rr(-23, hy - 8, 46, 5.5, 2.7); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(-6, hy - 14, 6, Math.PI, 0); x.fill(); }
  if (k.stil === 5) { x.beginPath(); x.ellipse(-17, hy - 4, 4, 8, .25, 0, 7); x.ellipse(17, hy - 4, 4, 8, -.25, 0, 7); x.fill(); x.beginPath(); x.arc(0, hy + 1, 18, .35, Math.PI - .35); x.quadraticCurveTo(0, hy + 1, 17, hy + 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(-7, hy - 14, 5, 2, -.4, 0, 7); x.fill();
  // Besonderheiten
  if (k.art === 'stamm') { x.fillStyle = '#C2496B'; x.beginPath(); x.ellipse(0, hy - 13, 25, 4.6, 0, 0, 7); x.fill(); x.beginPath(); x.arc(0, hy - 13, 14, Math.PI, 0); x.fill(); x.fillStyle = '#FFE08A'; x.fillRect(-14, hy - 17.5, 28, 3.6); for (let i = 0; i < 5; i++) { x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(11 + Math.cos(i * 1.26) * 3, hy - 17 + Math.sin(i * 1.26) * 3, 2.1, 0, 7); x.fill(); } x.fillStyle = '#F2A516'; x.beginPath(); x.arc(11, hy - 17, 1.8, 0, 7); x.fill(); }
  if (k.art === 'kind') { x.fillStyle = '#4F9ED9'; x.beginPath(); x.arc(0, hy - 6, 19, Math.PI * 1.03, Math.PI * 1.97); x.fill(); rr(2, hy - 10, 24, 4.6, 2.3); x.fill(); x.fillStyle = '#FFC72C'; x.beginPath(); x.arc(0, hy - 24, 3, 0, 7); x.fill(); x.fillStyle = 'rgba(170,80,40,.5)'; for (const e of [-11, -8.4, 8.4, 11]) { x.beginPath(); x.arc(e, hy + 4.6, .8, 0, 7); x.fill(); } }
  if (k.art === 'fein') { x.fillStyle = '#2B2B33'; x.beginPath(); x.moveTo(0, 117 + atm); x.lineTo(-10, 112 + atm); x.lineTo(-10, 122 + atm); x.closePath(); x.moveTo(0, 117 + atm); x.lineTo(10, 112 + atm); x.lineTo(10, 122 + atm); x.closePath(); x.fill(); }
  if (k.art === 'abhol') { x.fillStyle = '#7A5BC0'; x.beginPath(); x.arc(0, hy - 6, 19, Math.PI * 1.02, Math.PI * 1.98); x.fill(); rr(-20, hy - 10, 40, 4.6, 2.3); x.fill(); }
  if (k.art === 'eilig' && !froh) { const u = (zeit * 1.3 + k.seed) % 1; x.globalAlpha = a * (1 - u); x.fillStyle = '#7CC4EE'; x.beginPath(); x.ellipse(18, hy - 12 + u * 12, 2, 3.2, 0, 0, 7); x.fill(); x.globalAlpha = a; }
  // Gesicht
  const blinz = (zeit + k.seed * 5) % 3.6 < .12; x.fillStyle = x.strokeStyle = '#2B170A'; x.lineCap = 'round';
  for (const ex of [-6.8, 6.8]) {
    if (froh || k.art === 'geduldig') { x.lineWidth = 2.1; x.beginPath(); x.arc(ex, hy + 1, 3.3, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    else if (blinz) { x.lineWidth = 2; x.beginPath(); x.moveTo(ex - 3, hy); x.lineTo(ex + 3, hy); x.stroke(); }
    else { x.beginPath(); x.ellipse(ex, hy, 2.6, 3.3, 0, 0, 7); x.fill(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(ex - .9, hy - 1.2, 1, 0, 7); x.fill(); x.fillStyle = '#2B170A'; }
  }
  if (geduld < .3 && !froh) { x.lineWidth = 2.1; x.beginPath(); x.moveTo(-11, hy - 8); x.lineTo(-4, hy - 5); x.moveTo(11, hy - 8); x.lineTo(4, hy - 5); x.stroke(); }
  else { x.lineWidth = 1.6; x.strokeStyle = 'rgba(43,23,10,.55)'; x.beginPath(); x.moveTo(-10, hy - 7); x.lineTo(-4, hy - 8); x.moveTo(10, hy - 7); x.lineTo(4, hy - 8); x.stroke(); }
  if (k.brille || k.art === 'geduldig') { x.strokeStyle = '#3A2A20'; x.lineWidth = 1.5; x.beginPath(); x.arc(-6.8, hy, 5.3, 0, 7); x.moveTo(12.1, hy); x.arc(6.8, hy, 5.3, 0, 7); x.moveTo(-1.5, hy); x.lineTo(1.5, hy); x.stroke(); }
  x.fillStyle = 'rgba(240,110,100,.35)'; x.beginPath(); x.ellipse(-11, hy + 6.6, 3.5, 2.2, 0, 0, 7); x.ellipse(11, hy + 6.6, 3.5, 2.2, 0, 0, 7); x.fill();
  x.lineWidth = 2; x.strokeStyle = '#7A2E1A';
  if (froh) { x.fillStyle = '#7A2E1A'; x.beginPath(); x.arc(0, hy + 6, 5.4, 0, Math.PI); x.closePath(); x.fill(); x.fillStyle = '#F07C6A'; x.beginPath(); x.arc(0, hy + 9, 2.5, 0, Math.PI); x.fill(); }
  else if (geduld > .55) { x.beginPath(); x.arc(0, hy + 5, 4.5, .25, Math.PI - .25); x.stroke(); }
  else if (geduld > .3) { x.beginPath(); x.moveTo(-3.5, hy + 9); x.lineTo(3.5, hy + 9); x.stroke(); }
  else { x.beginPath(); x.arc(0, hy + 12, 4.3, Math.PI + .35, -.35); x.stroke(); }
  if (k.art === 'fein') { x.fillStyle = haar; x.beginPath(); x.moveTo(0, hy + 4); x.quadraticCurveTo(-6, hy + 2, -11, hy + 6); x.quadraticCurveTo(-5, hy + 8, 0, hy + 6.4); x.quadraticCurveTo(5, hy + 8, 11, hy + 6); x.quadraticCurveTo(6, hy + 2, 0, hy + 4); x.fill(); }
  if (geduld < .3 && !froh) for (const e of [-1, 1]) { const u = (zeit * 1.6 + (e > 0 ? .5 : 0)) % 1; x.fillStyle = `rgba(255,255,255,${.8 * (1 - u) * a})`; x.beginPath(); x.arc(e * (22 + u * 9), hy - 4 - u * 7, 2.5 + u * 3.5, 0, 7); x.fill(); }
  x.restore();
}
/** Bestellzettel vor dem Kunden. inArbeit: Positionen, die schon backen */
function ch_zettel(k, zeit, inArbeit, fokus){
  if (k.ein < .8 && !k.zust) return;
  const geduld = 1 - k.t / k.max; let cx = ch_slotX(k.slot);
  if (k.zust && k.wegT > .85) return;
  if (!k.zust && geduld < .25) cx += Math.sin(zeit * 30) * 1.1;
  const pop = k.zust ? 1 - ease.ein(klemm((k.wegT - .5) / .35, 0, 1)) : ease.feder(klemm((k.ein - .8) / .2, 0, 1)), w = 106, h = CH_KARTE_H;
  x.save(); x.translate(cx, CH_KARTE_Y + h / 2); x.scale(pop, pop);
  x.fillStyle = 'rgba(40,20,5,.28)'; rr(-w / 2 + 1, -h / 2 + 3, w, h, 8); x.fill();
  const gut = k.zust === 'froh', schl = k.zust === 'sauer';
  x.fillStyle = gut ? linear(0, -h / 2, 0, h / 2, [[0, '#E9F8E4'], [1, '#C6EABD']]) : schl ? linear(0, -h / 2, 0, h / 2, [[0, '#FFE3DC'], [1, '#F6B3A4']]) : linear(0, -h / 2, 0, h / 2, [[0, '#FFFFFF'], [1, '#FFF3DA']]);
  rr(-w / 2, -h / 2, w, h, 8); x.fill(); x.strokeStyle = fokus ? '#FFB400' : k.art === 'fein' ? '#E0A526' : geduld < .25 && !k.zust ? '#E0452E' : 'rgba(140,95,40,.45)'; x.lineWidth = fokus || (geduld < .25 && !k.zust) ? 2.4 : k.art === 'fein' ? 2 : 1; x.stroke();
  if (gut || schl) text(k.wort || (gut ? 'Danke!' : 'Zu spät!'), 0, 0, { gr: 15, farbe: gut ? '#23773A' : '#A5281A', schat: false });
  else if (k.sagtT > 0) text(k.sagt, 0, 0, { gr: k.sagt.length > 15 ? 10.5 : 13, farbe: F.braun, schat: false });
  else {
    const n = k.pos.length, ab = n > 1 ? 34 : 0;
    k.pos.forEach((p, i) => {
      const px = (i - (n - 1) / 2) * ab, py = -4;
      if (p.unter) x.globalAlpha = p.da ? .4 : .75;
      ch_ware(p.s, p.b, px, py, (n > 1 ? .5 : .6) * CH_SORTEN[p.s].kl, 1, { schat: false }); x.globalAlpha = 1;
      if (p.da) { x.fillStyle = '#3DAA55'; x.beginPath(); x.arc(px + 8, py + 6, 6, 0, 7); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + 5, py + 6); x.lineTo(px + 7.4, py + 8.4); x.lineTo(px + 11.4, py + 3.6); x.stroke(); }
      else { if (p.b) ch_draufZeichen(p.b, px + (n > 1 ? 12 : 17), py + 6, 5.6); if (inArbeit && inArbeit.has(p)) { const fx = px - (n > 1 ? 12 : 18), fy = py - 6; x.fillStyle = '#FF9A2E'; x.beginPath(); x.moveTo(fx, fy - 7); x.quadraticCurveTo(fx + 6, fy, fx + 3.5, fy + 3.5); x.quadraticCurveTo(fx, fy + 6, fx - 3.5, fy + 3.5); x.quadraticCurveTo(fx - 6, fy, fx, fy - 7); x.fill(); x.fillStyle = '#FFE58A'; x.beginPath(); x.ellipse(fx, fy + 2, 1.6, 2.5, 0, 0, 7); x.fill(); } }
    });
    const bw = w - 16; rr(-bw / 2, h / 2 - 8, bw, 5, 2.5); x.fillStyle = 'rgba(75,42,20,.16)'; x.fill(); rr(-bw / 2, h / 2 - 8, Math.max(5, bw * geduld), 5, 2.5); x.fillStyle = geduld > .5 ? '#3DAA55' : geduld > .25 ? '#F2A516' : '#E0452E'; x.fill();
    ch_artZeichen(k.art, -w / 2 + 3, -h / 2 + 2, zeit);
  }
  x.restore();
}
/** Goldbrezel: Mitte (0, 0), Breite etwa 60 * s */
function ch_goldBrezel(s){
  x.save(); x.scale(s, s); x.lineCap = 'round'; x.lineJoin = 'round';
  ch_brezelPfad(x); x.strokeStyle = '#7A4F00'; x.lineWidth = 12.5; x.stroke();
  ch_brezelPfad(x); x.strokeStyle = linear(-30, -22, 30, 18, [[0, '#FFF1B8'], [.45, '#FFC72C'], [1, '#C98A00']]); x.lineWidth = 9.5; x.stroke();
  x.translate(-1.2, -2.2); ch_brezelPfad(x); x.strokeStyle = 'rgba(255,250,220,.75)'; x.lineWidth = 2.6; x.stroke(); x.restore();
}
function ch_stern(cx, cy, r, voll, rand = '#A8740A'){ x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.lineJoin = 'round'; x.fillStyle = voll ? linear(0, cy - r, 0, cy + r, [[0, '#FFF0A8'], [.5, '#FFC72C'], [1, '#E09A00']]) : 'rgba(255,240,210,.22)'; x.fill(); x.strokeStyle = voll ? rand : 'rgba(255,235,190,.55)'; x.lineWidth = r > 14 ? 2 : 1.2; x.stroke(); }
function ch_muenze(cx, cy, r){ x.fillStyle = '#A8740A'; x.beginPath(); x.arc(cx, cy + r * .1, r, 0, 7); x.fill(); x.fillStyle = radial(cx, cy, 0, r, [[0, '#FFF3B8'], [.6, '#FFC72C'], [1, '#E0A000']], cx - r * .3, cy - r * .4); x.beginPath(); x.arc(cx, cy, r * .92, 0, 7); x.fill(); x.strokeStyle = '#B07A00'; x.lineWidth = r * .14; x.beginPath(); x.arc(cx, cy, r * .62, 0, 7); x.stroke(); }
