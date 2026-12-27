// ───────── Schädlinge abwehren: Lager-Karten (Version 298) ─────────
// Spielfeld: x 10–350, y 66–372. Darüber sitzt die Anzeige, darunter die Leiste mit den Fallen.
// wege: Stützpunkte, daraus wird eine weiche Spur. tor: Mitte des Lagertors. dinge: [Art, x, y, Größe] stehen im Weg (dort geht keine Falle).
const SZ_OBEN = 66, SZ_UNTEN = 372, SZ_WEGBREIT = 15, SZ_RADIUS = 14;
const SZ_KARTEN = [
  { key: 'mehl', name: 'Mehllager', schwer: 1, faktor: 1, wort: 'Leicht', stil: 'fliesen', boden: ['#F3E3C2', '#E9D3A9'], wand: ['#A87448', '#74482A'], pfad: ['#B98F58', '#FFF9EA', '#FFFFFF'],
    wege: [[[-26, 100], [120, 100], [262, 100], [300, 122], [300, 158], [262, 178], [98, 178], [60, 198], [60, 232], [98, 254], [262, 254], [300, 272], [292, 308], [240, 322], [196, 322], [180, 336], [180, 346]]], tor: [180, 354],
    dinge: [['sack', 330, 210, 14], ['sack', 24, 334, 14], ['kiste', 62, 338, 13], ['sack', 30, 214, 12], ['kiste', 328, 344, 14]] },
  { key: 'hof', name: 'Hinterhof', schwer: 2, faktor: 1.15, hart: .95, wort: 'Mittel', stil: 'wiese', boden: ['#9CC760', '#7FB04A'], wand: ['#B98A58', '#865A32'], pfad: ['#8A6A45', '#D9C3A0', '#EBDCC0'],
    wege: [[[386, 112], [300, 102], [240, 136], [240, 196], [296, 236], [296, 304], [226, 326], [172, 272], [152, 176], [100, 106], [50, 146], [62, 230], [96, 286], [72, 328], [70, 342]]], tor: [70, 352],
    dinge: [['busch', 334, 160, 14], ['wagen', 146, 336, 20], ['busch', 26, 92, 12], ['blumen', 26, 280, 11], ['busch', 334, 350, 13]] },
  { key: 'keller', name: 'Kellerlager', schwer: 3, faktor: 1.25, hart: 1.15, wort: 'Knifflig', stil: 'stein', boden: ['#8E93A3', '#7B8092'], wand: ['#5E6274', '#3D4052'], pfad: ['#454A5C', '#CFC6B4', '#E9E2D2'],
    wege: [[[-26, 246], [80, 246], [190, 252], [282, 226], [304, 156], [252, 100], [170, 98], [112, 140], [112, 230], [124, 306], [190, 334], [262, 322], [316, 322]]], tor: [328, 316],
    dinge: [['kiste', 28, 96, 14], ['sack', 64, 94, 13], ['lampe', 32, 190, 9], ['kiste', 32, 342, 15], ['sack', 70, 346, 12], ['lampe', 336, 226, 9]] },
  { key: 'gross', name: 'Großes Lager', schwer: 4, faktor: 1.4, hart: .8, lauf: .82, koerner: 60, wort: 'Schwer', stil: 'halle', boden: ['#D59C6C', '#C78A59'], wand: ['#8C3F2E', '#5C2519'], pfad: ['#7A4A2A', '#F6E6C8', '#FFF6E2'],
    wege: [[[-26, 104], [58, 102], [124, 128], [180, 172], [240, 214], [300, 236], [304, 296], [240, 318], [196, 322], [180, 338], [180, 346]],
           [[386, 104], [302, 102], [236, 128], [180, 172], [120, 214], [60, 236], [56, 296], [120, 318], [164, 322], [180, 338], [180, 346]]], tor: [180, 354],
    dinge: [['kiste', 180, 96, 15], ['sack', 180, 262, 14], ['kiste', 30, 346, 13], ['sack', 330, 346, 13], ['sack', 334, 166, 12], ['kiste', 26, 166, 12]] },
];
/** Weiche Spur: Punkte alle 3 Einheiten mit Richtung */
function sz_spur(pkte){
  const roh = [], n = pkte.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pkte[Math.max(0, i - 1)], p1 = pkte[i], p2 = pkte[i + 1], p3 = pkte[Math.min(n - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; roh.push([0, 1].map((j) => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  roh.push(pkte[n - 1].slice());
  const aus = [{ x: roh[0][0], y: roh[0][1], w: 0 }]; let rest = 3, [ax, ay] = roh[0];
  for (let i = 1; i < roh.length; i++) {
    const [bx, by] = roh[i]; let l = Math.hypot(bx - ax, by - ay);
    while (l >= rest) { const f = rest / l; ax += (bx - ax) * f; ay += (by - ay) * f; aus.push({ x: ax, y: ay, w: 0 }); l -= rest; rest = 3; }
    rest -= l; ax = bx; ay = by;
  }
  for (let i = 0; i < aus.length; i++) { const v = aus[Math.max(0, i - 1)], h = aus[Math.min(aus.length - 1, i + 1)]; aus[i].w = Math.atan2(h.y - v.y, h.x - v.x); }
  return aus;
}
for (const k of SZ_KARTEN) { k.spuren = k.wege.map(sz_spur); k.laengen = k.spuren.map((s) => (s.length - 1) * 3); }
let SZ_K = SZ_KARTEN[0];
/** Punkt auf der Spur wi nach d Einheiten (null = am Ende angekommen) */
function sz_punktAuf(d, wi = 0){
  const s = SZ_K.spuren[wi] || SZ_K.spuren[0];
  if (d <= 0) return { x: s[0].x + d * Math.cos(s[1].w), y: s[0].y, w: s[1].w };
  const i = Math.floor(d / 3); if (i >= s.length - 1) return null;
  const a = s[i], b = s[i + 1], t = d / 3 - i; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w };
}
/** Abstand eines Punktes zur nächsten Mehlspur */
function sz_wegAbstand(px, py){ let m = 1e9; for (const s of SZ_K.spuren) for (let i = 0; i < s.length; i += 2) { const q = (s[i].x - px) ** 2 + (s[i].y - py) ** 2; if (q < m) m = q; } return Math.sqrt(m); }
function sz_wegPfad(wi){ x.beginPath(); SZ_K.spuren[wi].forEach((p, i) => { if (i % 2 === 0) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); } }); }

// ── Gegenstände auf der Karte ──
function sz_sack(px, py, w, h, dreh, beschr){
  x.save(); x.translate(px, py); x.rotate(dreh || 0);
  bodenSchatten(2, h * .42, w * .6, h * .2, .4);
  x.beginPath(); x.moveTo(-w * .42, -h * .3); x.quadraticCurveTo(-w * .55, h * .1, -w * .44, h * .42); x.quadraticCurveTo(0, h * .55, w * .44, h * .42); x.quadraticCurveTo(w * .55, h * .1, w * .42, -h * .3); x.quadraticCurveTo(w * .2, -h * .42, 0, -h * .36); x.quadraticCurveTo(-w * .2, -h * .42, -w * .42, -h * .3); x.closePath();
  x.fillStyle = radial(-w * .1, -h * .05, 2, w * .7, [[0, '#FFFBF0'], [.6, '#EFE2C8'], [1, '#C3AC82']], -w * .2, -h * .2); x.fill();
  x.strokeStyle = 'rgba(110,80,40,.5)'; x.lineWidth = 1; x.stroke();
  x.fillStyle = '#E6D6B6'; x.beginPath(); x.moveTo(-w * .14, -h * .36); x.lineTo(-w * .2, -h * .56); x.lineTo(0, -h * .48); x.lineTo(w * .2, -h * .56); x.lineTo(w * .14, -h * .36); x.fill();
  x.fillStyle = '#C5432C'; rr(-w * .17, -h * .42, w * .34, h * .1, 2); x.fill();
  if (beschr) { x.fillStyle = '#C9892B'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(s * w * .07, h * (.2 - i * .12), w * .05, h * .08, s * .5, 0, 7); x.fill(); } }
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-w * .22, -h * .12, w * .07, h * .16, .3, 0, 7); x.fill();
  x.restore();
}
function sz_kiste(px, py, r){
  const w = r * 2.1, h = r * 1.8;
  bodenSchatten(px + 2, py + h * .45, w * .62, h * .24, .42);
  rr(px - w / 2, py - h / 2, w, h, 4); x.fillStyle = linear(0, py - h / 2, 0, py + h / 2, [[0, '#8A5A30'], [1, '#5E3A1C']]); x.fill();
  brot('broetchen', px - w * .2, py - h * .2, w * .46, h * .44, { schatten: false }); brot('krusti', px + w * .2, py - h * .2, w * .46, h * .44, { schatten: false, rot: .3 }); brot('laib', px, py + h * .02, w * .46, h * .44, { schatten: false });
  for (let i = 0; i < 2; i++) { rr(px - w / 2, py + h * (.06 + i * .22), w, h * .18, 2); x.fillStyle = linear(0, py, 0, py + h / 2, [[0, '#D9A468'], [1, '#A8713A']]); x.fill(); x.strokeStyle = 'rgba(70,40,15,.45)'; x.lineWidth = .8; x.stroke(); }
}
function sz_busch(px, py, r, blumen){
  bodenSchatten(px + 2, py + r * .7, r * 1.3, r * .5, .4);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? r * .55 : 0, bx = px + Math.cos(a) * q, by = py + Math.sin(a) * q * .8; x.fillStyle = radial(bx, by, 1, r * .65, [[0, '#8FD05A'], [.7, '#4F9A38'], [1, '#2F6E2A']], bx - 2, by - 4); x.beginPath(); x.arc(bx, by, r * .55, 0, 7); x.fill(); }
  if (blumen) for (let i = 0; i < 7; i++) { const a = i * 2.4 + 1, q = r * (.2 + (i % 3) * .28), bx = px + Math.cos(a) * q, by = py + Math.sin(a) * q * .8; x.fillStyle = ['#FFFFFF', '#FFD23E', '#F2738C'][i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(bx + Math.cos(k * 1.257) * 2.2, by + Math.sin(k * 1.257) * 2.2, 1.5, 0, 7); x.fill(); } x.fillStyle = '#C98A00'; x.beginPath(); x.arc(bx, by, 1.2, 0, 7); x.fill(); }
}
function sz_lieferwagen(px, py, r){
  // von oben, steht quer
  const w = r * 2.5, h = r * 1.35;
  bodenSchatten(px + 3, py + h * .45, w * .6, h * .4, .42);
  x.fillStyle = '#2A2320'; for (const a of [-.3, .28]) for (const s of [-1, 1]) { rr(px + w * a - 5, py + s * h * .47 - 2.5, 10, 5, 2); x.fill(); }
  rr(px - w / 2, py - h / 2, w, h, 6); x.fillStyle = linear(0, py - h / 2, 0, py + h / 2, [[0, '#FFFDF5'], [1, '#E8D9B8']]); x.fill(); x.strokeStyle = 'rgba(80,50,20,.5)'; x.lineWidth = 1; x.stroke();
  rr(px + w * .24, py - h * .42, w * .12, h * .84, 3); x.fillStyle = linear(px + w * .24, 0, px + w * .36, 0, [[0, '#4A6A80'], [1, '#9CC6DC']]); x.fill();
  x.fillStyle = '#C5432C'; x.fillRect(px - w * .46, py - h * .3, w * .64, 3); x.fillRect(px - w * .46, py + h * .22, w * .64, 3);
  brot('brezel', px - w * .14, py, 17, 14, { schatten: false });
  x.fillStyle = '#FFE27A'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(px + w * .47, py + s * h * .34, 1.6, 3, 0, 0, 7); x.fill(); }
}
function sz_wandlampe(px, py, r){
  x.fillStyle = radial(px, py, 0, r * 8, [[0, 'rgba(255,200,90,.42)'], [1, 'rgba(255,190,80,0)']]); x.beginPath(); x.arc(px, py, r * 8, 0, 7); x.fill();
  bodenSchatten(px + 1, py + r, r * 1.2, r * .5, .5);
  x.fillStyle = linear(0, py - r, 0, py + r, [[0, '#6E5436'], [1, '#33241A']]); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  x.fillStyle = radial(px, py, 0, r * .75, [[0, '#FFFBE0'], [.6, '#FFD65A'], [1, '#E69A1E']]); x.beginPath(); x.arc(px, py, r * .72, 0, 7); x.fill();
}
function sz_tor(px, py){
  bodenSchatten(px, py + 16, 46, 9, .45);
  x.fillStyle = linear(0, py - 26, 0, py + 18, [[0, '#A06A3C'], [1, '#5E3A1E']]); x.beginPath(); x.moveTo(px - 38, py + 17); x.lineTo(px - 38, py - 8); x.quadraticCurveTo(px, py - 38, px + 38, py - 8); x.lineTo(px + 38, py + 17); x.closePath(); x.fill(); x.strokeStyle = '#3A2010'; x.lineWidth = 1.5; x.stroke();
  x.strokeStyle = 'rgba(255,225,170,.4)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 35, py - 7); x.quadraticCurveTo(px, py - 34, px + 35, py - 7); x.stroke();
  x.fillStyle = '#22130A'; x.beginPath(); x.moveTo(px - 27, py + 17); x.lineTo(px - 27, py); x.quadraticCurveTo(px, py - 16, px + 27, py); x.lineTo(px + 27, py + 17); x.closePath(); x.fill();
  x.save(); x.clip(); x.fillStyle = radial(px, py + 6, 2, 30, [[0, 'rgba(255,200,90,.65)'], [1, 'rgba(255,170,60,0)']]); x.fillRect(px - 30, py - 16, 60, 40); sz_sack(px - 15, py + 9, 19, 18, -.1); sz_sack(px + 15, py + 9, 19, 18, .1); sz_sack(px, py + 7, 21, 20, 0); x.restore();
}

// ── Boden ──
function sz_bodenMalen(K){
  const [a, b] = K.boden;
  if (K.stil === 'fliesen') {
    x.fillStyle = '#CDB284'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 14; r++) for (let k = 0; k < 11; k++) { const px = k * 34 - 8, py = 62 + r * 34; x.fillStyle = (r + k) % 2 ? a : b; rr(px + .8, py + .8, 32.4, 32.4, 3); x.fill(); x.fillStyle = `rgba(120,80,30,${zufallFest(r * 17 + k * 7) * .07})`; x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px + 3, py + 2, 28, 1.4); }
  } else if (K.stil === 'wiese') {
    x.fillStyle = linear(0, 60, W, H, [[0, a], [1, b]]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const px = zufallFest(i) * W, py = 60 + zufallFest(i + 40) * 330, r = 26 + zufallFest(i + 80) * 40; x.fillStyle = radial(px, py, 0, r, [[0, i % 2 ? 'rgba(200,232,120,.35)' : 'rgba(60,120,40,.22)'], [1, 'rgba(120,170,70,0)']]); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    x.lineCap = 'round'; x.lineWidth = 1.2; for (let i = 0; i < 260; i++) { const px = zufallFest(i + 200) * W, py = 66 + zufallFest(i + 700) * 310; x.strokeStyle = i % 3 ? 'rgba(60,115,40,.5)' : 'rgba(215,240,140,.6)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 2, py - 5); x.moveTo(px, py); x.lineTo(px + 2, py - 4.5); x.stroke(); }
    for (let i = 0; i < 26; i++) { const px = 14 + zufallFest(i + 33) * 332, py = 76 + zufallFest(i + 330) * 290; x.fillStyle = ['#FFFFFF', '#FFE05A', '#F7A8B8'][i % 3]; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(px + Math.cos(k * 1.57) * 1.6, py + Math.sin(k * 1.57) * 1.6, 1.2, 0, 7); x.fill(); } x.fillStyle = '#E09A00'; x.beginPath(); x.arc(px, py, .9, 0, 7); x.fill(); }
  } else if (K.stil === 'stein') {
    x.fillStyle = '#5A5E70'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 12; r++) { let px = -((r * 19) % 40), k = 0; while (px < W) { const w = 34 + zufallFest(r * 31 + k) * 24, py = 62 + r * 28; x.fillStyle = zufallFest(r * 7 + k * 3) > .5 ? a : b; rr(px + 1, py + 1, w - 2, 26, 5); x.fill(); x.fillStyle = `rgba(30,34,60,${zufallFest(r + k * 9) * .16})`; x.fill(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(px + 5, py + 2.5, w - 10, 1.4); px += w; k++; } }
  } else {
    x.fillStyle = '#9A6238'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 22; r++) { let px = -((r * 47) % 90), k = 0; while (px < W) { const w = 78 + zufallFest(r * 13 + k) * 30, py = 62 + r * 15; x.fillStyle = zufallFest(r * 5 + k * 11) > .5 ? a : b; x.fillRect(px + .5, py + .5, w - 1, 14); x.fillStyle = `rgba(90,45,15,${zufallFest(r * 3 + k * 7) * .16})`; x.fillRect(px + .5, py + .5, w - 1, 14); x.fillStyle = 'rgba(255,235,200,.2)'; x.fillRect(px + 1, py + 1, w - 2, 1); x.fillStyle = 'rgba(70,35,10,.5)'; x.beginPath(); x.arc(px + 4, py + 7.5, .9, 0, 7); x.fill(); px += w; k++; } }
  }
}
function sz_wegMalen(K){
  const [rand, mitte, hell] = K.pfad; x.lineCap = 'butt'; x.lineJoin = 'round';
  K.wege.forEach((_, wi) => { sz_wegPfad(wi); x.strokeStyle = 'rgba(40,20,5,.16)'; x.lineWidth = SZ_WEGBREIT * 2 + 9; x.stroke(); x.strokeStyle = rand; x.lineWidth = SZ_WEGBREIT * 2 + 3; x.stroke(); });
  K.wege.forEach((_, wi) => { sz_wegPfad(wi); x.strokeStyle = mitte; x.lineWidth = SZ_WEGBREIT * 2 - 1; x.stroke(); });
  K.wege.forEach((_, wi) => {
    const S = K.spuren[wi];
    if (K.stil === 'wiese') { // Kopfsteine
      for (let i = 0; i < S.length - 1; i += 3) for (let j = -1; j <= 1; j++) { const p = S[i], o = j * 9.4 + (i % 2 ? 2 : -2), q = zufallFest(i * 3 + j + 7); const sx = p.x - Math.sin(p.w) * o, sy = p.y + Math.cos(p.w) * o; x.fillStyle = 'rgba(90,65,40,.55)'; x.beginPath(); x.ellipse(sx + .6, sy + 1.1, 4.6, 4.1, p.w, 0, 7); x.fill(); x.fillStyle = `hsl(${34 + q * 8},${28 + q * 14}%,${70 + q * 14}%)`; x.beginPath(); x.ellipse(sx, sy, 4.4, 3.9, p.w, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(sx - 1, sy - 1.3, 2, 1.1, 0, 0, 7); x.fill(); }
    } else { // Mehlspur: heller Kern, Mehlhäufchen am Rand
      sz_wegPfad(wi); x.strokeStyle = hell; x.globalAlpha = .55; x.lineWidth = 15; x.stroke(); x.globalAlpha = 1;
      const L = K.laengen[wi];
      for (let i = 0; i < 520; i++) { const p = sz_punktAuf(zufallFest(i + wi * 5000) * L, wi); if (!p) continue; const s = zufallFest(i + 900) > .5 ? 1 : -1, o = s * (11 + zufallFest(i + 1900) * 8); x.fillStyle = `rgba(255,253,244,${.35 + zufallFest(i + 77) * .5})`; x.beginPath(); x.arc(p.x - Math.sin(p.w) * o, p.y + Math.cos(p.w) * o, .8 + zufallFest(i + 3) * 1.9, 0, 7); x.fill(); }
      for (let i = 0; i < L / 11; i++) { const p = sz_punktAuf(8 + i * 11, wi); if (!p) continue; const s = i % 2 ? 4.5 : -4.5; x.save(); x.translate(p.x - Math.sin(p.w) * s, p.y + Math.cos(p.w) * s); x.rotate(p.w); x.fillStyle = 'rgba(150,115,70,.3)'; x.beginPath(); x.ellipse(0, 0, 1.9, 1.4, 0, 0, 7); x.arc(2.6, -1.4, .7, 0, 7); x.arc(3, 0, .7, 0, 7); x.arc(2.6, 1.4, .7, 0, 7); x.fill(); x.restore(); }
    }
  });
}
function sz_statisch(K){
  sz_bodenMalen(K); sz_wegMalen(K);
  // Wände
  const [w1, w2] = K.wand;
  const mauer = (px, py, w, h) => { x.fillStyle = linear(px, py, px, py + h, [[0, w1], [1, w2]]); x.fillRect(px, py, w, h); };
  mauer(0, 0, W, SZ_OBEN - 2);
  if (K.stil === 'wiese') { for (let i = 0; i < 19; i++) { const px = i * 20 - 4; x.fillStyle = linear(px, 0, px + 18, 0, [[0, '#D2A46C'], [.6, '#B98450'], [1, '#8A5C34']]); rr(px, 0, 18, SZ_OBEN - 4, 3); x.fill(); } x.fillStyle = 'rgba(70,40,15,.5)'; x.fillRect(0, 52, W, 4); }
  else for (let r = 0; r < 6; r++) for (let k = -1; k < 13; k++) { x.fillStyle = `rgba(255,235,205,${.05 + zufallFest(r * 9 + k) * .08})`; rr(k * 30 + (r % 2) * 15 + 1, r * 11 + 1, 28, 9, 2); x.fill(); }
  mauer(0, SZ_OBEN - 2, 8, H); mauer(352, SZ_OBEN - 2, 8, H);
  x.fillStyle = linear(0, SZ_OBEN - 2, 0, SZ_OBEN + 14, [[0, 'rgba(30,15,5,.42)'], [1, 'rgba(30,15,5,0)']]); x.fillRect(0, SZ_OBEN - 2, W, 16);
  x.fillStyle = linear(8, 0, 20, 0, [[0, 'rgba(30,15,5,.34)'], [1, 'rgba(30,15,5,0)']]); x.fillRect(8, SZ_OBEN, 12, H);
  x.fillStyle = 'rgba(255,240,210,.35)'; x.fillRect(0, SZ_OBEN - 3.5, W, 1.5);
  // Mauselöcher
  for (const s of K.spuren) { const sy = s[8].y, li = s[0].x < 0, px = li ? 8 : 352, r = 19; x.fillStyle = w2; x.beginPath(); x.arc(px, sy, r + 3, 0, 7); x.fill(); x.fillStyle = '#1A0F08'; x.beginPath(); x.arc(px, sy, r, li ? -1.57 : 1.57, li ? 1.57 : 4.71); x.fill(); x.fillRect(li ? 0 : 352, sy - r, 8, r * 2); }
  // Dinge
  for (const [art, px, py, r] of K.dinge) { if (art === 'sack') sz_sack(px, py, r * 2.1, r * 2, (zufallFest(px) - .5) * .4, true); else if (art === 'kiste') sz_kiste(px, py, r); else if (art === 'wagen') sz_lieferwagen(px, py, r); else if (art === 'lampe') sz_wandlampe(px, py, r); else sz_busch(px, py, r, art === 'blumen'); }
  // Licht
  x.fillStyle = radial(110, 150, 20, 330, [[0, 'rgba(255,240,195,.26)'], [1, 'rgba(255,240,195,0)']]); x.fillRect(0, 60, W, 330);
  x.fillStyle = radial(W / 2, 220, 170, 330, [[0, 'rgba(30,15,5,0)'], [1, K.stil === 'stein' ? 'rgba(15,15,40,.42)' : 'rgba(40,20,5,.24)']]); x.fillRect(0, SZ_OBEN - 2, W, H);
  sz_tor(K.tor[0], K.tor[1]);
}
// Fertig gemalte Karten merken (Hintergrund und kleine Vorschau)
let sz_bg = null, sz_bgKarte = null, sz_vorschau = {};
function sz_hintergrund(K, klein){
  const alt = SZ_K; SZ_K = K; x.save(); x.setTransform(SKAL, 0, 0, FELD_PX / H, 0, 0); sz_statisch(K); x.restore(); SZ_K = alt;
  const b = document.createElement('canvas'); b.width = klein ? Math.round(150 * SKAL) : c.width; b.height = klein ? Math.round(128 * SKAL) : FELD_PX;
  const g = b.getContext('2d'); if (klein) g.drawImage(c, 0, FELD_PX * SZ_OBEN / H, c.width, FELD_PX * 307 / H, 0, 0, b.width, b.height); else g.drawImage(c, 0, 0);
  GEBACKEN = true; return b;
}
