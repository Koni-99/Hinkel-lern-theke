// ═══ Brot-Stapler, Version 298: die Welt um den Turm (Backstube, Dächer, Wolken, Abend, Sterne), Dinge am Himmel, Brote ═══
// Alles Feste wird einmal auf eigene Leinwände gemalt; g = Stift der jeweiligen Leinwand.
const STAP_WELT = { sk: 0, breite: 0, haus: null, stadt: null, wolken: null, sterne: null, mond: null };
/** Orte auf dem Weg nach oben: ab wie vielen Broten sie anfangen */
const STAP_ORTE = [[0, 'Backstube'], [10, 'Über den Dächern'], [20, 'Am Abendhimmel'], [30, 'Unter den Sternen'], [40, 'Beim Mond'], [60, 'Hinter dem Mond']];
/** Der Himmel zieht oberhalb der Dächer schneller vorbei, damit mehr Spieler Abend und Sterne sehen (Version 299) */
const stap_weltHoehe = (kam) => kam < 330 ? kam : kam < 600 ? 330 + (kam - 330) * 2.1 : 897 + (kam - 600) * 1.3;
/** Höhenvergleich am Ende: Meter, „höher als …“, „bis …“, Bild */
const STAP_VERGLEICH = [
  [1, 'die Theke', 'zur Theke', 'theke'], [2, 'die Ladentür', 'zur Ladentür', 'tuer'], [4, 'der Lieferwagen', 'zum Lieferwagen', 'wagen'], [8, 'eine Laterne', 'zur Laterne', 'laterne'],
  [13, 'ein Wohnhaus', 'zum Wohnhaus', 'haus'], [22, 'eine alte Eiche', 'zur alten Eiche', 'baum'], [38, 'ein Riesenrad', 'zum Riesenrad', 'rad'], [60, 'ein Kirchturm', 'zum Kirchturm', 'kirche'],
  [90, 'ein Hochhaus', 'zum Hochhaus', 'hochhaus'], [150, 'ein Windrad', 'zum Windrad', 'windrad'], [240, 'der Rheinturm', 'zum Rheinturm', 'funkturm'], [330, 'der Eiffelturm', 'zum Eiffelturm', 'eiffel'],
];
const stap_lin = (g, x1, y1, x2, y2, st) => { const v = g.createLinearGradient(x1, y1, x2, y2); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; };
const stap_rad = (g, px, py, r, st, ox = px, oy = py) => { const v = g.createRadialGradient(ox, oy, 0, px, py, r); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; };
function stap_rr(g, px, py, w, h, r){ r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(px + r, py); g.arcTo(px + w, py, px + w, py + h, r); g.arcTo(px + w, py + h, px, py + h, r); g.arcTo(px, py + h, px, py, r); g.arcTo(px, py, px + w, py, r); g.closePath(); }
const stap_schaerfe = () => Math.min(2.5, Math.max(.5, c.width / W));
function stap_leinwand(w, h, sk = stap_schaerfe()){ const l = document.createElement('canvas'); l.width = Math.max(1, Math.ceil(w * sk)); l.height = Math.max(1, Math.ceil(h * sk)); const g = l.getContext('2d'); g.scale(sk, sk); return { l, g, w, h }; }

// ── Brote ──
/** Umriss eines Brotes um (0, 0) */
function stap_umriss(g, art, w, h){
  const a = w / 2, b = h / 2;
  g.beginPath();
  if (art === 'baguette') { const e = Math.min(a, h * .85); g.moveTo(-a, b * .25); g.bezierCurveTo(-a + e * .1, -b * .75, -a + e * .6, -b, -a + e, -b); g.lineTo(a - e, -b); g.bezierCurveTo(a - e * .6, -b, a - e * .1, -b * .75, a, b * .25); g.quadraticCurveTo(a - e * .15, b, a - e * .7, b); g.lineTo(-a + e * .7, b); g.quadraticCurveTo(-a + e * .15, b, -a, b * .25); }
  else if (art === 'stuten') { const r = Math.min(6, a); g.moveTo(-a + 3, b); g.lineTo(-a, -b * .35); g.bezierCurveTo(-a - 1, -b * .85, -a + r, -b * .92, -a * .6, -b); g.lineTo(a * .6, -b); g.bezierCurveTo(a - r, -b * .92, a + 1, -b * .85, a, -b * .35); g.lineTo(a - 3, b); }
  else if (art === 'kasten') { const r = Math.min(5, a); g.moveTo(-a + 4, b); g.lineTo(-a, -b + r); g.quadraticCurveTo(-a + .5, -b, -a + r, -b); g.lineTo(a - r, -b); g.quadraticCurveTo(a - .5, -b, a, -b + r); g.lineTo(a - 4, b); }
  else { const e = Math.min(a, h * .95); g.moveTo(-a + e * .35, b); g.bezierCurveTo(-a + e * .08, b, -a, b * .6, -a, b * .1); g.bezierCurveTo(-a, -b * .6, -a + e * .45, -b, -a + e, -b); g.lineTo(a - e, -b); g.bezierCurveTo(a - e * .45, -b, a, -b * .6, a, b * .1); g.bezierCurveTo(a, b * .6, a - e * .08, b, a - e * .35, b); }
  g.closePath();
}
const STAP_TON = { laib: ['#9C6034', '#6E3D17', '#43230D'], krusti: ['#EDB968', '#C37F37', '#83491B'], stuten: ['#F2BC6C', '#CF8536', '#8F501F'], kasten: ['#8A5128', '#623615', '#3C1F0B'], baguette: ['#F2C57B', '#CD8A3E', '#8A5120'], broetchen: ['#F0C07A', '#D08F45', '#955C28'], gold: ['#FFEDA8', '#F6B526', '#AD6A00'] };
/** Ganzes Brot um (0, 0) malen */
function stap_brotMalen(g, art, w, h, { mohn, edel } = {}){
  const a = w / 2, b = h / 2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (art === 'brezel') {
    const n = Math.max(1, Math.round(w / 44)), pw = w / n;
    for (let i = 0; i < n; i++) {
      g.save(); g.translate(-a + pw * (i + .5), 0); g.scale(pw / 62, h / 47); g.translate(0, 1);
      const p = () => { g.beginPath(); g.moveTo(-14, 16); g.bezierCurveTo(-34, 6, -30, -22, -10, -19); g.bezierCurveTo(4, -18, 6, -2, 0, 6); g.bezierCurveTo(-6, -2, -4, -18, 10, -19); g.bezierCurveTo(30, -22, 34, 6, 14, 16); };
      p(); g.lineTo(-10, 1); g.moveTo(-14, 16); g.lineTo(10, 1); g.strokeStyle = '#4A220A'; g.lineWidth = 11.5; g.stroke(); g.strokeStyle = '#A4561F'; g.lineWidth = 8.6; g.stroke();
      p(); g.strokeStyle = '#C6742C'; g.lineWidth = 4.6; g.save(); g.translate(-.6, -1.6); g.stroke(); g.strokeStyle = 'rgba(255,232,190,.75)'; g.lineWidth = 1.5; g.translate(-.4, -1.2); g.stroke(); g.restore();
      g.strokeStyle = '#FBE3B0'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-9, 17); g.quadraticCurveTo(0, 19.5, 9, 17); g.stroke();
      g.fillStyle = '#FFFFFF'; [[-24, -7], [-15, -18], [17, -17], [24, -4], [-1, 4], [-6, 13], [7, 11], [-26, 4], [21, 8]].forEach(([u, v]) => g.fillRect(u, v, 2.6, 2.2));
      g.restore();
    }
    if (edel) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = stap_lin(g, 0, -b, 0, b, [[0, 'rgba(255,226,110,.72)'], [1, 'rgba(255,170,0,.42)']]); g.fillRect(-a, -b - 3, w, h + 6); g.globalCompositeOperation = 'source-over'; }
    return;
  }
  if (art === 'broetchen') {
    const n = Math.max(1, Math.round(w / 36)), pw = w / n;
    for (let i = 0; i < n; i++) {
      g.save(); g.translate(-a + pw * (i + .5), 0); const v = pw + 2; stap_umriss(g, 'laib', v, h);
      const T = edel ? STAP_TON.gold : STAP_TON.broetchen; g.fillStyle = stap_rad(g, 0, 0, Math.max(v, h) * .62, [[0, T[0]], [.55, T[1]], [1, T[2]]], -v * .15, -h * .3); g.fill(); g.strokeStyle = 'rgba(70,32,8,.6)'; g.lineWidth = 1; g.stroke(); g.save(); g.clip();
      g.strokeStyle = 'rgba(110,58,18,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-v * .3, -h * .06); g.quadraticCurveTo(0, -h * .28, v * .3, -h * .06); g.stroke(); g.strokeStyle = '#FFE9BE'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-v * .28, -h * .1); g.quadraticCurveTo(0, -h * .32, v * .28, -h * .1); g.stroke();
      g.fillStyle = i % 2 ? '#2B2B33' : 'rgba(255,247,222,.95)'; for (let k = 0; k < 16; k++) { g.beginPath(); g.ellipse((zufallFest(k + i * 9) - .5) * v * .72, -h * .36 + zufallFest(k + 40) * h * .22, 1.3, .8, k, 0, 7); g.fill(); }
      g.restore(); g.restore();
    }
    return;
  }
  const T = edel || art === 'gold' ? STAP_TON.gold : STAP_TON[art] || STAP_TON.krusti;
  stap_umriss(g, art, w, h);
  g.fillStyle = stap_lin(g, 0, -b, 0, b, [[0, T[0]], [.42, T[1]], [1, T[2]]]); g.fill();
  g.save(); g.clip();
  // Licht von links oben, Schatten rechts und unten
  g.fillStyle = stap_lin(g, -a, 0, a, 0, [[0, 'rgba(255,238,196,.22)'], [.35, 'rgba(255,238,196,.05)'], [1, 'rgba(50,18,0,.3)']]); g.fillRect(-a, -b, w, h);
  // feine Kruste
  g.fillStyle = 'rgba(60,24,4,.16)'; for (let i = 0; i < w * .5; i++) { g.beginPath(); g.arc((zufallFest(i + 7) - .5) * w, (zufallFest(i + 91) - .4) * h, .7 + zufallFest(i) * .9, 0, 7); g.fill(); }
  const kerbe = (x1, y1, x2, y2, br, bieg = -3) => { g.strokeStyle = 'rgba(84,38,8,.65)'; g.lineWidth = br + 1.6; g.beginPath(); g.moveTo(x1, y1 + 1.2); g.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + bieg + 1.2, x2, y2 + 1.2); g.stroke(); g.strokeStyle = art === 'gold' || edel ? '#FFFBE4' : '#FBE2B2'; g.lineWidth = br; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + bieg, x2, y2); g.stroke(); };
  if (art === 'laib') {
    // Mehlringe aus dem Gärkorb und Kreuzschnitt
    for (let r = 0; r < 4; r++) { g.strokeStyle = `rgba(255,250,238,${.62 - r * .08})`; g.lineWidth = 2.1; g.setLineDash([5, 1.6]); g.beginPath(); g.ellipse(0, h * .1, w * (.44 - r * .11), h * (.5 - r * .12), 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); } g.setLineDash([]);
    kerbe(-Math.min(18, w * .2), h * .02, Math.min(18, w * .2), -h * .2, 2.6, 0); kerbe(-Math.min(18, w * .2), -h * .2, Math.min(18, w * .2), h * .02, 2.6, 0);
  } else if (art === 'krusti' || art === 'gold' || art === 'baguette') {
    const n = Math.max(2, Math.round(w / (art === 'baguette' ? 30 : 34)));
    for (let i = 0; i < n; i++) { const px = -a + w * (i + .5) / n, d = Math.min(9, w * .09); kerbe(px - d, h * .16, px + d, -h * .3, Math.max(2.4, h * .11)); }
    if (mohn) { g.fillStyle = '#26262E'; for (let i = 0; i < w * .55; i++) { g.beginPath(); g.arc((zufallFest(i) - .5) * w * .9, (zufallFest(i + 50) - .85) * h * .62, .95, 0, 7); g.fill(); } }
    else if (art === 'krusti') { g.fillStyle = 'rgba(255,250,236,.5)'; for (let i = 0; i < w * .3; i++) { g.beginPath(); g.arc((zufallFest(i + 3) - .5) * w * .86, (zufallFest(i + 60) - .9) * h * .6, 1.1, 0, 7); g.fill(); } }
  } else if (art === 'stuten') {
    // glänzend, längs aufgerissen, hellere Seiten von der Form
    g.fillStyle = stap_lin(g, 0, b * .1, 0, b, [[0, 'rgba(255,226,160,0)'], [.35, 'rgba(255,226,160,.5)'], [1, 'rgba(170,100,40,.2)']]); g.fillRect(-a, 0, w, b);
    kerbe(-w * .38, -h * .16, w * .38, -h * .18, Math.max(4, h * .15), -4);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-w * .36, -h * .4); g.quadraticCurveTo(-w * .1, -h * .46, w * .08, -h * .41); g.stroke();
  } else if (art === 'kasten') {
    // Mehrkorn: oben dicht mit Kernen, glatte Seiten mit Backform-Rillen
    g.strokeStyle = 'rgba(30,12,2,.3)'; g.lineWidth = 1; for (let i = 1; i < w / 12; i++) { g.beginPath(); g.moveTo(-a + i * 12, h * .02); g.lineTo(-a + i * 12 + 1, b); g.stroke(); }
    const ker = ['#F3DFB0', '#E3B866', '#8F9A55', '#FFF3D2', '#5A3A22'];
    for (let i = 0; i < w * .9; i++) { g.save(); g.translate((zufallFest(i + 11) - .5) * w * .97, -b + 2 + zufallFest(i + 77) * h * .34); g.rotate(zufallFest(i + 5) * 3); g.fillStyle = 'rgba(30,12,2,.35)'; g.beginPath(); g.ellipse(.5, .9, 2.7, 1.5, 0, 0, 7); g.fill(); g.fillStyle = ker[i % 5]; g.beginPath(); g.ellipse(0, 0, 2.5, 1.3, 0, 0, 7); g.fill(); g.restore(); }
  }
  // Glanz oben, dunkler Fuß
  g.fillStyle = stap_lin(g, 0, -b, 0, -b + h * .3, [[0, edel || art === 'gold' ? 'rgba(255,255,255,.7)' : 'rgba(255,248,222,.42)'], [1, 'rgba(255,248,222,0)']]); g.fillRect(-a, -b, w, h * .3);
  g.fillStyle = stap_lin(g, 0, b - h * .22, 0, b, [[0, 'rgba(40,14,0,0)'], [1, 'rgba(40,14,0,.42)']]); g.fillRect(-a, b - h * .22, w, h * .22);
  g.restore();
  stap_umriss(g, art, w, h); g.strokeStyle = art === 'gold' || edel ? 'rgba(120,74,0,.8)' : 'rgba(60,26,6,.62)'; g.lineWidth = 1.1; g.stroke();
}
/** Ein (evtl. abgeschnittenes) Brot: volles Brot bei fx mit Breite fw, sichtbar nur zwischen l und r. Wird als kleines Bild gemerkt (s.bild). */
function stap_stueck(s, cy, { glanz = 0 } = {}){
  const w = Math.max(1, s.r - s.l), h = s.h, art = s.gold ? 'gold' : s.art, sig = `${art}|${s.fw.toFixed(1)}|${w.toFixed(1)}|${(s.fx - s.l).toFixed(1)}|${s.edel ? 1 : 0}|${c.width}|${h}`;
  if (s.sig !== sig) {
    const { l, g } = stap_leinwand(w + 8, h + 12);
    g.save(); g.translate(4 - s.l, h / 2 + 6); g.beginPath(); g.rect(s.l, -h, w, h * 2); g.clip();
    g.save(); g.translate(s.fx, 0); stap_brotMalen(g, art, s.fw, h, s); g.restore();
    // Schnittflächen mit heller Krume, passen sich dem Umriss an
    const schnitt = (kx) => {
      g.save(); g.translate(s.fx, 0); stap_umriss(g, art === 'broetchen' || art === 'gold' ? 'laib' : art, s.fw, h); g.clip(); g.translate(kx - s.fx, 0);
      g.fillStyle = 'rgba(70,30,6,.8)'; g.beginPath(); g.ellipse(0, 0, 6.6, h * .5, 0, 0, 7); g.fill();
      const dunkel = art === 'laib' || art === 'kasten';
      g.fillStyle = stap_lin(g, 0, -h / 2, 0, h / 2, dunkel ? [[0, '#D9B283'], [1, '#A87A4C']] : [[0, '#FFF4DA'], [1, '#EBCB94']]); g.beginPath(); g.ellipse(0, 0, 5.4, h * .44, 0, 0, 7); g.fill();
      g.fillStyle = dunkel ? 'rgba(80,42,14,.5)' : 'rgba(170,115,55,.45)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((zufallFest(i + kx) - .5) * 7, (zufallFest(i + 20 + kx) - .5) * h * .74, .9, 1.2, 0, 0, 7); g.fill(); }
      g.restore();
    };
    if (art !== 'brezel') { if (s.l > s.fx - s.fw / 2 + .8) schnitt(s.l); if (s.r < s.fx + s.fw / 2 - .8) schnitt(s.r); }
    g.restore(); s.bild = l; s.sig = sig;
  }
  x.drawImage(s.bild, s.l - 4, cy - h / 2 - 6, w + 8, h + 12);
  if (glanz > 0) {
    const m = (s.l + s.r) / 2; x.save(); x.globalAlpha = glanz; x.fillStyle = radial(m, cy, 4, w * .7, [[0, 'rgba(255,240,170,.8)'], [1, 'rgba(255,200,60,0)']]); x.fillRect(s.l - 40, cy - h * 1.6, w + 80, h * 3.2); x.restore();
  }
}

// ── Feste Bilder der Welt ──
const STAP_HAUS_OBEN = -170, STAP_HAUS_H = 660;
function stap_hausMalen(){
  const { l, g } = stap_leinwand(W, STAP_HAUS_H); g.translate(0, -STAP_HAUS_OBEN);
  // Innenwand: warmer Putz, unten helle Fliesen
  g.fillStyle = stap_lin(g, 0, 40, 0, 440, [[0, '#C9935A'], [.35, '#E3BA80'], [1, '#D6A568']]); g.fillRect(0, 36, W, 460);
  g.fillStyle = stap_rad(g, 180, 210, 210, [[0, 'rgba(255,244,205,.75)'], [1, 'rgba(255,230,170,0)']]); g.fillRect(0, 36, W, 460);
  for (let r = 0; r < 5; r++) for (let k = -1; k < 11; k++) { const fx = k * 36 + (r % 2) * 18, fy = 316 + r * 22; stap_rr(g, fx + 1, fy + 1, 34, 20, 3); g.fillStyle = stap_lin(g, 0, fy, 0, fy + 20, [[0, zufallFest(r * 11 + k + 5) > .6 ? '#FBF1DD' : '#F4E5C8'], [1, '#E2CBA2']]); g.fill(); }
  g.fillStyle = '#A8703C'; g.fillRect(0, 306, W, 9); g.fillStyle = 'rgba(255,240,205,.5)'; g.fillRect(0, 306, W, 1.5);
  // Fenster hinter dem Turm
  stap_rr(g, 118, 116, 124, 142, 60); g.fillStyle = '#8A5A2C'; g.fill(); g.save(); stap_rr(g, 125, 123, 110, 129, 54); g.clip();
  g.fillStyle = stap_lin(g, 0, 120, 0, 255, [[0, '#A9D9F4'], [1, '#F0F8EC']]); g.fillRect(120, 118, 120, 140);
  g.fillStyle = 'rgba(255,255,255,.9)'; [[150, 170, 14], [166, 164, 18], [184, 172, 13]].forEach(([u, v, r]) => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fill(); });
  g.fillStyle = '#9CC58A'; g.beginPath(); g.ellipse(150, 262, 60, 28, 0, 0, 7); g.ellipse(220, 266, 60, 34, 0, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#8A5A2C'; g.fillRect(177, 120, 6, 134); g.fillRect(122, 188, 116, 5); stap_rr(g, 110, 254, 140, 9, 3); g.fillStyle = '#B98450'; g.fill();
  // Regale links und rechts
  const brett = (px, py) => { g.fillStyle = 'rgba(70,34,8,.3)'; g.fillRect(px + 3, py + 9, 84, 7); stap_rr(g, px, py, 90, 9, 2); g.fillStyle = stap_lin(g, 0, py, 0, py + 9, [[0, '#C08A54'], [1, '#7C5128']]); g.fill(); };
  const lege = (art, px, by, w, h, o) => { g.save(); g.translate(px, by - h / 2); stap_brotMalen(g, art, w, h, o); g.restore(); };
  [[12, 134], [12, 208], [12, 282], [258, 134], [258, 208], [258, 282]].forEach(([u, v]) => brett(u, v));
  lege('laib', 36, 134, 42, 28); lege('krusti', 78, 134, 40, 25); lege('stuten', 40, 208, 50, 27); lege('kasten', 82, 208, 34, 25); lege('brezel', 58, 282, 84, 28);
  lege('kasten', 286, 134, 46, 27); lege('krusti', 326, 134, 38, 24, { mohn: true }); lege('broetchen', 303, 208, 84, 21); lege('baguette', 300, 282, 82, 15); lege('baguette', 306, 268, 74, 14);
  // weich zeichnen: Tiefe hinter dem Turm
  if ('filter' in g) { const k = stap_leinwand(W, STAP_HAUS_H); k.g.setTransform(1, 0, 0, 1, 0, 0); k.g.filter = `blur(${(1 * stap_schaerfe()).toFixed(1)}px)`; k.g.drawImage(l, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(k.l, 0, 0); g.restore(); }
  // Öffnung im Dach (der Turm wächst durchs Dachfenster)
  g.clearRect(0, STAP_HAUS_OBEN, W, 36 - STAP_HAUS_OBEN); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(74, 0, 212, 42); g.restore();
  for (const s of [1, -1]) {
    g.save(); if (s < 0) { g.translate(W, 0); g.scale(-1, 1); }
    // Dachboden
    g.beginPath(); g.moveTo(0, 40); g.lineTo(0, -4); g.lineTo(74, -56); g.lineTo(74, 40); g.closePath(); g.fillStyle = stap_lin(g, 0, -50, 0, 40, [[0, '#4A2A14'], [1, '#6E4524']]); g.fill();
    g.fillStyle = '#E9DCC0'; g.beginPath(); g.moveTo(14, 32); g.quadraticCurveTo(8, 8, 24, 6); g.quadraticCurveTo(42, 8, 38, 32); g.fill(); g.fillStyle = '#CDB990'; g.fillRect(18, 5, 13, 4); g.strokeStyle = '#A4712F'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(26, 28); g.lineTo(26, 14); g.moveTo(26, 20); g.lineTo(21, 15); g.moveTo(26, 20); g.lineTo(31, 15); g.stroke();
    // Decke
    stap_rr(g, -6, 32, 86, 13, 3); g.fillStyle = stap_lin(g, 0, 32, 0, 45, [[0, '#A9723E'], [1, '#6B4220']]); g.fill(); g.fillStyle = 'rgba(255,235,200,.4)'; g.fillRect(0, 32, 78, 1.5);
    g.fillStyle = 'rgba(50,22,4,.35)'; g.fillRect(0, 45, 74, 6);
    // Dachziegel in Reihen
    for (let r = 3; r >= 0; r--) for (let k = 0; k < 8; k++) { const t = k / 7, px = -8 + t * 86 + (r % 2) * 5, py = 2 - t * 56 - r * 7.5; g.save(); g.translate(px, py); g.rotate(-.6); stap_rr(g, -8, -5, 16, 11, 5); g.fillStyle = stap_lin(g, 0, -5, 0, 6, [[0, ['#D7694A', '#C95B3E', '#DE7855'][(k + r * 2) % 3]], [1, '#93351F']]); g.fill(); g.strokeStyle = 'rgba(80,20,8,.4)'; g.lineWidth = .8; g.stroke(); g.restore(); }
    // Fensterflügel, nach außen geklappt
    g.save(); g.translate(78, -74); g.rotate(-.42); stap_rr(g, -7, -54, 12, 62, 3); g.fillStyle = '#8A5A2C'; g.fill(); stap_rr(g, -4.5, -50, 7, 54, 2); g.fillStyle = stap_lin(g, 0, -50, 0, 4, [[0, '#DDF2FB'], [1, '#8CC3DE']]); g.fill(); g.restore();
    stap_rr(g, 70, -80, 10, 122, 3); g.fillStyle = stap_lin(g, 70, 0, 80, 0, [[0, '#B98450'], [1, '#7C5128']]); g.fill();
    g.restore();
  }
  // Schornstein
  g.save(); g.globalCompositeOperation = 'destination-over'; for (let r = 0; r < 7; r++) for (let k = 0; k < 2; k++) { g.fillStyle = (r + k) % 2 ? '#B65C42' : '#A44C34'; g.fillRect(320 + k * 13 + (r % 2 ? 0 : 0), -100 + r * 11, 12, 10); } g.fillStyle = '#7A4030'; g.fillRect(319, -101, 27, 80); g.restore(); g.fillStyle = '#6E3A2A'; g.fillRect(315, -108, 35, 8);
  // Brezel als Ladenzeichen auf dem Dach
  g.strokeStyle = '#4B3526'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(30, -30); g.lineTo(30, -92); g.stroke(); g.save(); g.translate(30, -100); stap_brotMalen(g, 'brezel', 38, 28); g.restore();
  // Theke
  const ty = 424; g.fillStyle = stap_lin(g, 0, ty, 0, ty + 14, [[0, '#F6E9D0'], [1, '#CDB186']]); g.fillRect(0, ty, W, 14); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, ty, W, 1.6);
  g.fillStyle = stap_lin(g, 0, ty + 14, 0, 490, [[0, '#8E5A30'], [1, '#5A3418']]); g.fillRect(0, ty + 14, W, 70); for (let i = 0; i < 4; i++) { stap_rr(g, 14 + i * 86, ty + 24, 74, 60, 6); g.strokeStyle = 'rgba(40,20,5,.4)'; g.lineWidth = 2; g.stroke(); }
  STAP_WELT.haus = l;
}
/** Stadt hinter der Backstube: ferne Hügel, Kirche, bunte Giebelhäuser */
const STAP_STADT_H = 420;
function stap_stadtMalen(){
  const { l, g } = stap_leinwand(W, STAP_STADT_H);
  g.fillStyle = '#A9CBDD'; g.beginPath(); g.moveTo(0, 130); for (let i = 0; i <= 18; i++) g.lineTo(i * 20, 118 + Math.sin(i * .9) * 14 + Math.sin(i * .37) * 12); g.lineTo(W, 420); g.lineTo(0, 420); g.fill();
  const fern = (px, w, y, sp) => { g.fillStyle = '#8FB2C9'; g.fillRect(px, y, w, 200); g.beginPath(); g.moveTo(px - 2, y); g.lineTo(px + w / 2, y - sp); g.lineTo(px + w + 2, y); g.fill(); };
  for (let i = 0; i < 13; i++) fern(i * 29 - 6, 24, 118 + zufallFest(i + 3) * 34, 14 + zufallFest(i) * 10);
  // Kirche und Funkturm in der Ferne
  g.fillStyle = '#7FA3BC'; g.fillRect(286, 62, 22, 140); g.beginPath(); g.moveTo(283, 64); g.lineTo(297, 4); g.lineTo(311, 64); g.fill(); g.fillStyle = '#EFE3B8'; g.beginPath(); g.arc(297, 84, 6, 0, 7); g.fill();
  g.fillStyle = '#86A9C2'; g.beginPath(); g.moveTo(52, 200); g.lineTo(57, 54); g.lineTo(61, 54); g.lineTo(66, 200); g.fill(); g.beginPath(); g.ellipse(59, 52, 12, 6, 0, 0, 7); g.fill(); g.fillRect(57.6, 12, 2.6, 40);
  g.fillStyle = stap_lin(g, 0, 60, 0, 210, [[0, 'rgba(220,240,248,0)'], [1, 'rgba(230,244,248,.85)']]); g.fillRect(0, 60, W, 170);
  // Giebelhäuser vorn
  const farben = ['#E8B56B', '#D98A66', '#F0D9A4', '#B9C7A0', '#E3A5A0', '#CDBBA0', '#EBC98A', '#9DB6C4'];
  let px = -14, i = 0;
  while (px < W) {
    const w = 38 + zufallFest(i + 20) * 20, y = 186 + zufallFest(i + 44) * 46, f = farben[i % 8], gi = 26 + zufallFest(i + 9) * 14;
    g.fillStyle = stap_lin(g, px, 0, px + w, 0, [[0, f], [1, '#B98E68']]); g.fillRect(px, y, w, 420 - y);
    if (i % 3 === 1) { g.beginPath(); g.moveTo(px, y + 1); for (let k = 0; k < 4; k++) { g.lineTo(px + k * w / 8, y - k * gi / 4); g.lineTo(px + (k + 1) * w / 8, y - k * gi / 4); } for (let k = 3; k >= 0; k--) { g.lineTo(px + w - k * w / 8, y - k * gi / 4); g.lineTo(px + w - k * w / 8, y - (k - 1) * gi / 4); } g.lineTo(px + w, y + 1); g.fill(); }
    else { g.fillStyle = stap_lin(g, 0, y - gi, 0, y, [[0, '#C76448'], [1, '#8E3B28']]); g.beginPath(); g.moveTo(px - 3, y + 2); g.lineTo(px + w / 2, y - gi); g.lineTo(px + w + 3, y + 2); g.fill(); }
    for (let r = 0; r < 5; r++) for (let k = 0; k < 2; k++) { const fx = px + w * (.18 + k * .4), fy = y + 12 + r * 30; stap_rr(g, fx, fy, w * .24, 16, 2); g.fillStyle = '#FFF6DC'; g.fill(); stap_rr(g, fx + 1.4, fy + 1.4, w * .24 - 2.8, 13.2, 1.5); g.fillStyle = zufallFest(i * 7 + r * 3 + k) > .55 ? '#FFE28E' : '#6E93A8'; g.fill(); }
    g.fillStyle = 'rgba(60,30,10,.16)'; g.fillRect(px + w - 4, y, 4, 420 - y); px += w; i++;
  }
  g.fillStyle = stap_lin(g, 0, 250, 0, 420, [[0, 'rgba(255,246,224,0)'], [1, 'rgba(255,246,224,.75)']]); g.fillRect(0, 250, W, 170);
  STAP_WELT.stadt = l;
}
/** Drei Wolkenformen in drei Stimmungen (Tag, Abend, Nacht) */
function stap_wolkenMalen(){
  const formen = [[[34, 52, 22], [62, 38, 30], [96, 34, 32], [128, 48, 25], [148, 56, 16], [80, 58, 28]], [[30, 56, 18], [54, 44, 24], [84, 50, 24], [110, 58, 16]], [[26, 58, 16], [50, 46, 22], [82, 30, 30], [116, 42, 27], [146, 54, 20], [96, 58, 26]]];
  const ton = [['#FFFFFF', '#CFE2EE'], ['#FFE3C4', '#D98BA0'], ['#6C70A8', '#363A70']];
  STAP_WELT.wolken = ton.map(([hell, dunkel]) => formen.map((k) => {
    const { l, g } = stap_leinwand(172, 88, Math.min(2, stap_schaerfe())); g.fillStyle = dunkel; k.forEach(([u, v, r]) => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fill(); });
    g.globalCompositeOperation = 'source-atop'; k.forEach(([u, v, r]) => { g.fillStyle = stap_rad(g, u, v, r * 1.15, [[0, hell], [.6, hell], [1, hell + '00']], u - r * .3, v - r * .45); g.beginPath(); g.arc(u, v, r * 1.15, 0, 7); g.fill(); });
    g.fillStyle = stap_lin(g, 0, 44, 0, 84, [[0, 'rgba(255,255,255,0)'], [1, dunkel]]); g.fillRect(0, 0, 172, 88);
    // unten flach auslaufen
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = stap_lin(g, 0, 64, 0, 82, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); g.fillRect(0, 60, 172, 28); return l;
  }));
}
function stap_nachtMalen(){
  const S = stap_leinwand(W, H, Math.min(2, stap_schaerfe())), g = S.g;
  g.save(); g.translate(180, 240); g.rotate(-.7); g.fillStyle = stap_lin(g, 0, -80, 0, 80, [[0, 'rgba(150,140,230,0)'], [.5, 'rgba(180,170,250,.2)'], [1, 'rgba(150,140,230,0)']]); g.fillRect(-400, -80, 800, 160); g.restore();
  for (let i = 0; i < 170; i++) { const r = zufallFest(i + 200) ** 4 * 1.5 + .4; g.fillStyle = ['#FFFFFF', '#FFEFC4', '#CFE0FF'][i % 3]; g.globalAlpha = .35 + zufallFest(i + 9) * .6; g.beginPath(); g.arc(zufallFest(i) * W, zufallFest(i + 500) * H, r, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // Sternbild „Große Brezel“
  const P = [[56, 352], [36, 334], [34, 308], [52, 294], [68, 306], [74, 326], [82, 306], [98, 294], [114, 308], [112, 334], [92, 352]];
  g.strokeStyle = 'rgba(200,215,255,.32)'; g.lineWidth = 1; g.beginPath(); P.forEach(([u, v], i) => i ? g.lineTo(u, v) : g.moveTo(u, v)); g.moveTo(74, 326); g.lineTo(56, 352); g.moveTo(74, 326); g.lineTo(92, 352); g.stroke();
  P.forEach(([u, v]) => { g.fillStyle = stap_rad(g, u, v, 6, [[0, 'rgba(255,246,210,.9)'], [.3, 'rgba(255,240,190,.4)'], [1, 'rgba(255,240,190,0)']]); g.beginPath(); g.arc(u, v, 6, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(u, v, 1.3, 0, 7); g.fill(); });
  STAP_WELT.sterne = S.l;
  const M = stap_leinwand(150, 150), m = M.g; m.fillStyle = stap_rad(m, 75, 75, 74, [[0, 'rgba(255,240,190,.5)'], [.5, 'rgba(255,232,170,.28)'], [1, 'rgba(255,232,170,0)']]); m.fillRect(0, 0, 150, 150);
  m.fillStyle = stap_rad(m, 75, 75, 42, [[0, '#FFFCEB'], [.7, '#F6E3AE'], [1, '#D9B877']], 62, 60); m.beginPath(); m.arc(75, 75, 40, 0, 7); m.fill();
  [[60, 62, 8], [88, 80, 11], [70, 94, 6], [92, 54, 5], [54, 82, 4]].forEach(([u, v, r]) => { m.fillStyle = 'rgba(190,150,90,.4)'; m.beginPath(); m.arc(u, v, r, 0, 7); m.fill(); m.strokeStyle = 'rgba(255,255,240,.55)'; m.lineWidth = 1; m.beginPath(); m.arc(u, v + .8, r, .3, 2.8); m.stroke(); });
  STAP_WELT.mond = M.l;
}
function stap_weltBacken(){ stap_hausMalen(); stap_stadtMalen(); stap_wolkenMalen(); stap_nachtMalen(); STAP_WELT.breite = c.width; }

// ── Himmel ──
const STAP_HIMMEL = [[0, '78B9E8', 'E6F4F6'], [320, '62AEE6', 'D9F0F8'], [640, '5BA6E4', 'EAF6FB'], [860, '7D93D6', 'FFE2B4'], [1040, '6A559F', 'FF9F6A'], [1240, '2B2A66', '9A5488'], [1500, '0E1238', '34357A'], [2300, '05071A', '1A1D50']]
  .map(([k, a, b]) => [k, ...[a, b].map((f) => [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)))]);
function stap_himmelFarben(kam){
  let i = 0; while (i < STAP_HIMMEL.length - 2 && kam > STAP_HIMMEL[i + 1][0]) i++;
  const A = STAP_HIMMEL[i], B = STAP_HIMMEL[i + 1], t = klemm((kam - A[0]) / (B[0] - A[0]), 0, 1);
  return [1, 2].map((k) => `rgb(${A[k].map((v, j) => Math.round(lerp(v, B[k][j], t))).join(',')})`);
}
const stap_stufe = (v, a, b) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const STAP_WOLKE = Array.from({ length: 21 }, (_, i) => ({ ki: 420 + i * 54 + zufallFest(i) * 40, px: zufallFest(i + 70) * 460, p: .45 + zufallFest(i + 12) * .45, gr: .55 + zufallFest(i + 31) * .75, f: i % 3, v: 4 + zufallFest(i + 90) * 9 }));
function stap_wolke(px, py, gr, f, kam, a = 1){
  const ab = stap_stufe(kam, 800, 1000), na = stap_stufe(kam, 1120, 1330), w = 172 * gr, h = 88 * gr, B = STAP_WELT.wolken;
  x.globalAlpha = a; x.drawImage(B[na > .99 ? 2 : ab > .99 ? 1 : 0][f], px, py, w, h);
  if (ab > 0 && ab <= .99) { x.globalAlpha = a * ab; x.drawImage(B[1][f], px, py, w, h); }
  if (na > 0 && na <= .99) { x.globalAlpha = a * na; x.drawImage(B[2][f], px, py, w, h); }
  x.globalAlpha = 1;
}
/** Alles hinter dem Turm */
function stap_himmel(kam, t){
  if (STAP_WELT.breite !== c.width) stap_weltBacken();
  const [o, u] = stap_himmelFarben(kam), nacht = stap_stufe(kam, 1080, 1420), abend = stap_stufe(kam, 720, 960) * (1 - stap_stufe(kam, 1200, 1420));
  x.fillStyle = linear(0, 0, 0, H, [[0, o], [1, u]]); VOLL();
  if (nacht > 0) {
    x.globalAlpha = nacht; const sy = ((kam - 1080) * .07) % H; x.drawImage(STAP_WELT.sterne, 0, sy, W, H); x.drawImage(STAP_WELT.sterne, 0, sy - H, W, H); if (OBEN) { x.drawImage(STAP_WELT.sterne, 0, sy - H * 2, W, H); x.drawImage(STAP_WELT.sterne, 0, sy + H, W, H); }
    x.fillStyle = '#FFFFFF'; for (let i = 0; i < 12; i++) { x.globalAlpha = nacht * Math.max(0, Math.sin(t * 1.7 + i * 2.1)); const u2 = zufallFest(i + 700) * W, v = (zufallFest(i + 730) * H + sy) % H, r = 1.4 + (i % 3) * .5; x.fillRect(u2 - r * 2.4, v - .4, r * 4.8, .8); x.fillRect(u2 - .4, v - r * 2.4, .8, r * 4.8); } x.globalAlpha = 1;
    const mk = Math.max(0, kam - 1300), mg = 1 + stap_stufe(kam, 1500, 2100) * .9, my = 250 + Math.min(110, mk * .1) - (1 - nacht) * 120; x.globalAlpha = nacht; x.drawImage(STAP_WELT.mond, 296 - 75 * mg, my - 75 * mg, 150 * mg, 150 * mg); x.globalAlpha = 1;
  }
  if (abend > 0) { const sy = 300 + (kam - 900) * .28; x.fillStyle = radial(76, sy, 0, 230, [[0, `rgba(255,232,170,${.95 * abend})`], [.13, `rgba(255,214,130,${.9 * abend})`], [.16, `rgba(255,190,110,${.45 * abend})`], [1, 'rgba(255,150,90,0)']]); VOLL(); }
  else if (kam < 800) { const a = 1 - stap_stufe(kam, 640, 800); x.fillStyle = radial(320, 90 + kam * .05, 0, 190, [[0, `rgba(255,253,230,${.9 * a})`], [.1, `rgba(255,250,214,${.75 * a})`], [.14, `rgba(255,248,206,${.32 * a})`], [1, 'rgba(255,248,206,0)']]); VOLL(); }
  // Stadt sinkt langsam weg
  const st = -64 + kam * .54; if (st < H + UNTEN) { x.drawImage(STAP_WELT.stadt, 0, st, W, STAP_STADT_H); if (st + STAP_STADT_H < H + UNTEN) { x.fillStyle = '#EFE3CC'; x.fillRect(0, st + STAP_STADT_H - 1, W, H + UNTEN); } }
  for (const w of STAP_WOLKE) { const y = 60 + (kam - w.ki) * w.p * .9; if (y < -90 - OBEN || y > H + UNTEN + 10 || kam < 180) continue; const px = ((w.px + t * w.v) % 540) - 180; stap_wolke(px, y, w.gr, w.f, kam, .92); }
  // Wolkendecke, durch die der Turm stößt
  const wy = 200 + (kam - 600); if (wy > -120 - OBEN && wy < H + UNTEN + 60) for (let i = 0; i < 5; i++) stap_wolke(-60 + i * 82 + Math.sin(t * .3 + i) * 6, wy - (i % 2) * 22, 1.15, i % 3, kam, .95);
}
function stap_haus(kam, t){
  if (STAP_HAUS_OBEN + kam > H + UNTEN) return;
  if (UNTEN && 476 + kam < H + UNTEN) { x.save(); x.translate(0, kam); randBild('pu', 476, H + UNTEN + 12, (a, d) => rd_schrank(a, d, '#5E3819', '#2E180A')); x.restore(); }
  x.drawImage(STAP_WELT.haus, 0, STAP_HAUS_OBEN + kam, W, STAP_HAUS_H);
  // Rauch
  for (let i = 0; i < 5; i++) { const q = (t * .22 + i / 5) % 1; x.globalAlpha = (1 - q) * .5; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(332 + Math.sin(q * 5 + i) * 5 + q * 12, -112 + kam - q * 70, 4 + q * 12, 0, 7); x.fill(); } x.globalAlpha = 1;
  // Lampen
  for (const lx of [52, 308]) { const ly = 45 + kam; x.strokeStyle = '#4A2A14'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx, ly + 14); x.stroke(); x.fillStyle = radial(lx, ly + 24, 0, 60, [[0, 'rgba(255,236,170,.6)'], [1, 'rgba(255,226,150,0)']]); x.fillRect(lx - 60, ly + 14, 120, 90); x.fillStyle = '#7A3A20'; x.beginPath(); x.moveTo(lx - 5, ly + 13); x.lineTo(lx + 5, ly + 13); x.lineTo(lx + 13, ly + 24); x.lineTo(lx - 13, ly + 24); x.fill(); x.fillStyle = '#FFF2C2'; x.fillRect(lx - 10, ly + 24, 20, 2.4); }
}
/** Vor dem Turm: ein paar Wolkenfetzen am Rand, Abendlicht, Nachtblau */
function stap_vorne(kam, t, ly){
  for (let i = 0; i < 7; i++) { const y = -60 + (kam - (560 + i * 95)) * 1.25; if (y > 150 && y < H + 40) stap_wolke(i % 2 ? W - 74 + Math.sin(t * .4 + i) * 6 : -102 + Math.sin(t * .4 + i) * 6, y, 1.05, i % 3, kam, .8 * stap_stufe(y, 150, 260)); }
  const nebel = stap_stufe(kam, 460, 600) * (1 - stap_stufe(kam, 640, 780)); if (nebel > .01) { x.fillStyle = `rgba(255,255,255,${.2 * nebel})`; VOLL(); }
  const abend = stap_stufe(kam, 760, 960) * (1 - stap_stufe(kam, 1200, 1400)), nacht = stap_stufe(kam, 1100, 1400);
  if (abend > .01) { x.fillStyle = linear(0, 0, W, 0, [[0, `rgba(255,170,80,${.24 * abend})`], [1, `rgba(120,50,120,${.22 * abend})`]]); VOLL(); }
  if (nacht > .01) { x.fillStyle = `rgba(18,20,78,${.3 * nacht})`; VOLL(); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = radial(W / 2, ly, 10, 210, [[0, `rgba(255,190,90,${.3 * nacht})`], [1, 'rgba(255,170,70,0)']]); VOLL(); x.restore(); }
}

// ── Dinge, die vorbeiziehen ──
const STAP_VORBEI = [
  { art: 'voegel', von: 90, bis: 1150, v: 46 }, { art: 'drachen', von: 180, bis: 620, v: 14 }, { art: 'ballon', von: 330, bis: 1250, v: 11 }, { art: 'flugzeug', von: 420, bis: 1000, v: 34 },
  { art: 'zeppelin', von: 800, bis: 1500, v: 15 }, { art: 'schnuppe', von: 1200, bis: 9e9, v: 330 }, { art: 'satellit', von: 1350, bis: 9e9, v: 20 }, { art: 'planet', von: 1750, bis: 9e9, v: 7 }, { art: 'rakete', von: 1450, bis: 9e9, v: 60 },
];
function stap_vorbeiNeu(kam, zuletzt){
  const m = STAP_VORBEI.filter((d) => kam >= d.von && kam <= d.bis && d.art !== zuletzt); if (!m.length) return null;
  const d = m[ganz(0, m.length - 1)], r = Math.random() < .5 ? 1 : -1;
  return { art: d.art, r, px: r > 0 ? -110 : W + 110, py: zufall(150, 330), v: d.v * r, f: ganz(0, 2), t: 0 };
}
function stap_vorbeiMalen(o, t){
  x.save(); x.translate(o.px, o.py + Math.sin(t * 1.1 + o.f) * 4); if (o.r < 0 && o.art !== 'flugzeug') x.scale(-1, 1);
  if (o.art === 'voegel') { x.strokeStyle = 'rgba(50,50,70,.85)'; x.lineWidth = 1.9; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const k = i - 3, u = -Math.abs(k) * 13, v = k * 8, s = Math.sin(t * 7 + i) * 3.2; x.beginPath(); x.moveTo(u - 7, v - s); x.quadraticCurveTo(u - 2, v - 3, u, v + 1); x.quadraticCurveTo(u + 2, v - 3, u + 7, v - s); x.stroke(); } }
  else if (o.art === 'drachen') { x.rotate(.35 + Math.sin(t * 1.4) * .12); x.fillStyle = ['#E0452E', '#2F9A47', '#3E6FB5'][o.f]; x.beginPath(); x.moveTo(0, -24); x.lineTo(17, 0); x.lineTo(0, 30); x.lineTo(-17, 0); x.closePath(); x.fill(); x.fillStyle = '#FFC72C'; x.beginPath(); x.moveTo(0, -24); x.lineTo(17, 0); x.lineTo(0, 0); x.fill(); x.beginPath(); x.moveTo(0, 30); x.lineTo(-17, 0); x.lineTo(0, 0); x.fill(); x.strokeStyle = '#6B3A1C'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 30); for (let i = 1; i < 9; i++) x.lineTo(Math.sin(t * 3 + i) * 5, 30 + i * 7); x.stroke(); x.fillStyle = '#E0452E'; for (let i = 2; i < 9; i += 2) { const u = Math.sin(t * 3 + i) * 5, v = 30 + i * 7; x.beginPath(); x.moveTo(u, v); x.lineTo(u - 6, v - 3); x.lineTo(u - 6, v + 3); x.moveTo(u, v); x.lineTo(u + 6, v - 3); x.lineTo(u + 6, v + 3); x.fill(); } }
  else if (o.art === 'ballon') {
    const F2 = [['#E0452E', '#FFF1D6'], ['#E0A526', '#FFF8E1'], ['#2F8F6A', '#FFF1D6']][o.f];
    x.strokeStyle = '#6B4A2A'; x.lineWidth = 1; x.beginPath(); x.moveTo(-10, 28); x.lineTo(-7, 48); x.moveTo(10, 28); x.lineTo(7, 48); x.stroke();
    x.save(); x.beginPath(); x.moveTo(-9, 32); x.bezierCurveTo(-24, 14, -34, 2, -34, -16); x.bezierCurveTo(-34, -56, 34, -56, 34, -16); x.bezierCurveTo(34, 2, 24, 14, 9, 32); x.closePath(); x.fillStyle = F2[0]; x.fill(); x.clip(); x.fillStyle = F2[1]; for (const u of [-22, 0, 22]) { x.beginPath(); x.ellipse(u, -8, 6 - Math.abs(u) * .08, 48, 0, 0, 7); x.fill(); } x.fillStyle = radial(0, -14, 0, 44, [[0, 'rgba(255,255,255,.45)'], [.6, 'rgba(255,255,255,0)'], [1, 'rgba(60,20,0,.4)']], -14, -30); x.fillRect(-40, -60, 80, 100); x.restore();
    rr(-9, 47, 18, 13, 3); x.fillStyle = '#A4712F'; x.fill(); x.fillStyle = '#7C4E1E'; x.fillRect(-10, 46, 20, 3); x.fillStyle = '#F0C07A'; x.beginPath(); x.ellipse(-3, 46, 5, 3, 0, 0, 7); x.ellipse(4, 45, 4, 3, 0, 0, 7); x.fill();
  } else if (o.art === 'flugzeug') {
    const s = o.r; x.fillStyle = '#C0392B'; x.beginPath(); x.ellipse(s * 30, 0, 21, 7, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * 12, -2); x.lineTo(s * 4, -13); x.lineTo(s * 13, -12); x.lineTo(s * 20, -3); x.fill(); x.fillStyle = '#FFF1D6'; rr(s > 0 ? 18 : -42, -11, 24, 4, 2); x.fill(); rr(s > 0 ? 20 : -44, 4, 24, 4, 2); x.fill(); x.fillStyle = '#BFE3F4'; x.beginPath(); x.arc(s * 34, -6, 4, 0, 7); x.fill(); x.fillStyle = 'rgba(60,60,60,.45)'; x.beginPath(); x.ellipse(s * 52, 0, 1.6, 10 * Math.abs(Math.sin(t * 40)) + 3, 0, 0, 7); x.fill();
    x.strokeStyle = '#6B4A2A'; x.lineWidth = 1; x.beginPath(); x.moveTo(s * 10, 0); x.lineTo(-s * 4, 0); x.stroke();
    x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(-s * (4 + i * 9.4), -9 + Math.sin(t * 5 - i * .7) * 2); for (let i = 10; i >= 0; i--) x.lineTo(-s * (4 + i * 9.4), 10 + Math.sin(t * 5 - i * .7) * 2); x.closePath(); x.fillStyle = '#FFFBF2'; x.fill(); x.strokeStyle = '#E0A526'; x.lineWidth = 1.4; x.stroke(); text(['Frisch gebacken', 'Hoch das Brot', 'Guten Appetit'][o.f], -s * 51, 1, { gr: 10.5, farbe: '#8E3B28', schat: false });
  } else if (o.art === 'zeppelin') { x.save(); x.translate(0, -4); stap_vorbeiBrot('baguette', 104, 30); x.restore(); x.fillStyle = '#8E3B28'; x.beginPath(); x.moveTo(-48, -4); x.lineTo(-64, -18); x.lineTo(-58, 0); x.lineTo(-64, 12); x.fill(); rr(-14, 12, 34, 10, 4); x.fillStyle = '#5A3820'; x.fill(); x.fillStyle = '#FFE28E'; for (let i = 0; i < 4; i++) x.fillRect(-9 + i * 7, 15, 4, 4); }
  else if (o.art === 'schnuppe') { x.rotate(.35); x.fillStyle = linear(-90, 0, 0, 0, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,250,220,.95)']]); x.beginPath(); x.moveTo(-90, 0); x.lineTo(0, -1.8); x.lineTo(0, 1.8); x.fill(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.fill(); }
  else if (o.art === 'satellit') { x.rotate(Math.sin(t * .5) * .3); x.fillStyle = '#5E86C8'; for (const s of [-1, 1]) { x.fillRect(s > 0 ? 13 : -37, -8, 24, 16); x.strokeStyle = '#CFE0FF'; x.lineWidth = 1; for (let i = 0; i < 4; i++) x.strokeRect((s > 0 ? 13 : -37) + i * 6, -8, 6, 16); } x.fillStyle = '#C9D2DC'; x.fillRect(-13, -1, 26, 2); stap_vorbeiBrot('broetchen', 26, 20); x.fillStyle = Math.sin(t * 5) > 0 ? '#FF6B4A' : '#7A2A1A'; x.beginPath(); x.arc(0, -13, 2, 0, 7); x.fill(); }
  else if (o.art === 'planet') { x.fillStyle = radial(0, 0, 10, 62, [[0, 'rgba(255,200,120,.35)'], [1, 'rgba(255,200,120,0)']]); x.fillRect(-62, -62, 124, 124); x.rotate(-.25); x.strokeStyle = 'rgba(244,217,166,.7)'; x.lineWidth = 5; x.beginPath(); x.ellipse(0, 4, 56, 12, 0, Math.PI, 0); x.stroke(); stap_vorbeiBrot('krusti', 70, 58); x.beginPath(); x.ellipse(0, 4, 56, 12, 0, 0, Math.PI); x.stroke(); }
  else if (o.art === 'rakete') { x.rotate(-.35); x.fillStyle = linear(-70, 0, -30, 0, [[0, 'rgba(255,120,40,0)'], [1, '#FFD95A']]); x.beginPath(); x.moveTo(-30, -7); x.lineTo(-62 - Math.sin(t * 30) * 8, 0); x.lineTo(-30, 7); x.fill(); x.fillStyle = '#C0392B'; x.beginPath(); x.moveTo(-26, -8); x.lineTo(-38, -19); x.lineTo(-12, -9); x.moveTo(-26, 8); x.lineTo(-38, 19); x.lineTo(-12, 9); x.fill(); stap_vorbeiBrot('baguette', 72, 21); x.fillStyle = '#CFEAF6'; x.beginPath(); x.arc(14, 0, 5, 0, 7); x.fill(); x.strokeStyle = '#6B3A1C'; x.lineWidth = 1.6; x.stroke(); }
  x.restore();
}
const STAP_KLEIN = {};
/** kleines Brot als Bild (für Dinge am Himmel und die Vorschau) */
function stap_vorbeiBrot(art, w, h, px = 0, py = 0){
  const k = `${art}|${w}|${h}`; let s = STAP_KLEIN[k];
  if (!s || s.b !== c.width) { const L = stap_leinwand(w + 6, h + 6); L.g.translate(w / 2 + 3, h / 2 + 3); stap_brotMalen(L.g, art, w, h); s = STAP_KLEIN[k] = { l: L.l, b: c.width }; }
  x.drawImage(s.l, px - w / 2 - 3, py - h / 2 - 3, w + 6, h + 6);
}

// ── Höhenvergleich ──
/** Schattenriss eines Vergleichsdings: Fuß bei (0, 0), Höhe h */
function stap_riss(art, h, farbe){
  x.fillStyle = farbe; x.strokeStyle = farbe; x.lineWidth = 2; x.beginPath();
  const r = (a, b, w, k) => x.fillRect(a, b, w, k);
  if (art === 'theke') { r(-17, -h, 34, h * .2); r(-15, -h * .8, 30, h * .8); }
  else if (art === 'tuer') { r(-h * .28, -h, h * .56, h); }
  else if (art === 'wagen') { rr(-h * .95, -h, h * 1.3, h * .82, 4); x.fill(); rr(h * .2, -h * .72, h * .72, h * .54, 4); x.fill(); x.beginPath(); x.arc(-h * .5, -h * .14, h * .16, 0, 7); x.arc(h * .5, -h * .14, h * .16, 0, 7); x.fill(); }
  else if (art === 'laterne') { r(-2, -h, 4, h); r(-6, -4, 12, 4); x.beginPath(); x.arc(0, -h + 6, 7, 0, 7); x.fill(); }
  else if (art === 'haus') { r(-h * .36, -h * .62, h * .72, h * .62); x.moveTo(-h * .44, -h * .6); x.lineTo(0, -h); x.lineTo(h * .44, -h * .6); x.fill(); }
  else if (art === 'baum') { r(-4, -h * .45, 8, h * .45); x.arc(0, -h * .7, h * .3, 0, 7); x.arc(-h * .2, -h * .52, h * .19, 0, 7); x.arc(h * .2, -h * .52, h * .19, 0, 7); x.fill(); }
  else if (art === 'rad') { const m = h * .46; x.arc(0, -h + m, m - 3, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(0, -h + m); x.lineTo(Math.cos(a) * (m - 3), -h + m + Math.sin(a) * (m - 3)); x.stroke(); x.beginPath(); x.arc(Math.cos(a) * (m - 3), -h + m + Math.sin(a) * (m - 3), 3, 0, 7); x.fill(); } x.beginPath(); x.moveTo(-m * .5, 0); x.lineTo(0, -h + m); x.lineTo(m * .5, 0); x.stroke(); }
  else if (art === 'kirche') { r(-9, -h * .6, 18, h * .6); r(5, -h * .28, 24, h * .28); x.moveTo(-11, -h * .59); x.lineTo(0, -h); x.lineTo(11, -h * .59); x.fill(); }
  else if (art === 'hochhaus') { r(-14, -h, 28, h); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < h / 10 - 1; i++) for (let k = 0; k < 3; k++) r(-10 + k * 8, -h + 5 + i * 10, 4, 5); }
  else if (art === 'windrad') { r(-2, -h * .68, 4, h * .68); for (let i = 0; i < 3; i++) { x.save(); x.translate(0, -h * .68); x.rotate(i * 2.094); x.beginPath(); x.moveTo(-2.5, 0); x.lineTo(0, -h * .32); x.lineTo(2.5, 0); x.fill(); x.restore(); } }
  else if (art === 'funkturm') { x.moveTo(-6, 0); x.lineTo(-2, -h * .7); x.lineTo(2, -h * .7); x.lineTo(6, 0); x.fill(); x.beginPath(); x.ellipse(0, -h * .72, 11, h * .05, 0, 0, 7); x.fill(); r(-1, -h, 2, h * .3); }
  else { x.moveTo(-h * .2, 0); x.quadraticCurveTo(-4, -h * .35, -1, -h); x.lineTo(1, -h); x.quadraticCurveTo(4, -h * .35, h * .2, 0); x.lineTo(h * .1, 0); x.quadraticCurveTo(0, -h * .2, -h * .1, 0); x.fill(); r(-h * .1, -h * .36, h * .2, 3); }
}
function stap_vergleich(m){ let i = -1; while (i + 1 < STAP_VERGLEICH.length && m > STAP_VERGLEICH[i + 1][0]) i++; return { hier: STAP_VERGLEICH[i] || null, weiter: STAP_VERGLEICH[i + 1] || null }; }
/** Bautafel am Ende: Turm neben dem Vergleich, m = gerade gezeigte Meter */
function stap_bautafel(m, voll, brote, da){
  const e = ease.feder(klemm(da * 3, 0, 1)), bx = 26, by = 74, bw = 308, bh = 150;
  x.save(); x.translate(W / 2, by + bh / 2); x.scale(e, e); x.translate(-W / 2, -by - bh / 2);
  bodenSchatten(W / 2, by + bh + 4, 150, 9, .5); rr(bx, by, bw, bh, 18); x.fillStyle = linear(0, by, 0, by + bh, [[0, '#FFFCF4'], [1, '#FFEBC4']]); x.fill(); x.strokeStyle = '#D9A22A'; x.lineWidth = 2.5; x.stroke();
  const { hier, weiter } = stap_vergleich(voll), oben = Math.max(voll, weiter ? weiter[0] : 0), boden = by + bh - 16, mass = 108 / oben;
  x.save(); rr(bx + 8, by + 10, 124, bh - 20, 11); x.clip(); x.fillStyle = linear(0, by, 0, by + bh, [[0, '#A9D9F4'], [1, '#F3F8E6']]); x.fillRect(bx, by, 140, bh); x.fillStyle = '#A3BF7E'; x.fillRect(bx, boden, 140, 20);
  const paar = [hier, weiter].filter(Boolean); paar.forEach((v, i) => { x.save(); x.translate(bx + (paar.length > 1 ? 32 + i * 72 : 100), boden); stap_riss(v[3], Math.max(6, v[0] * mass), i || !hier ? 'rgba(90,110,130,.4)' : '#6C8398'); x.restore(); });
  const th = m * mass; for (let y = 0; y < th; y += 5) { x.fillStyle = y % 10 ? '#D79445' : '#A8652A'; const h = Math.min(5, th - y); rr(bx + 62, boden - y - h, 16, Math.max(.4, h - .6), 2); x.fill(); } x.restore();
  text(`${Math.round(m)} m`, bx + 220, by + 38, { gr: 34, farbe: F.braun, schrift: 'Fraunces', schat: false });
  text(`${brote} ${brote === 1 ? 'Brot' : 'Brote'} hoch`, bx + 220, by + 66, { gr: 13, farbe: '#8A6A3A', schat: false });
  if (m >= voll - .5) { if (hier) { text('Höher als', bx + 220, by + 90, { gr: 11.5, farbe: '#2F7A3A', art: '700', schat: false }); text(hier[1] + '!', bx + 220, by + 106, { gr: 14, farbe: '#2F7A3A', schat: false }); } if (weiter) text(`Noch ${Math.max(1, Math.ceil(weiter[0] - voll))} m bis ${weiter[2]}`, bx + 220, by + 130, { gr: 10.5, farbe: '#8A6A3A', art: '700', schat: false }); }
  x.restore();
}
