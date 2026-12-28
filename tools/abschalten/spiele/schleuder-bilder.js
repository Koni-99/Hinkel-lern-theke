// ═══ Teig-Schleuder: Bilder (Hintergründe der 6 Kapitel, Bausteine, Teige, Mäuse) ═══
function schl_leinwand(w, h, malen){ const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d'); g.scale(2, 2); malen(g); return cv; }
function schl_rr(g, px, py, w, h, r){ r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(px + r, py); g.arcTo(px + w, py, px + w, py + h, r); g.arcTo(px + w, py + h, px, py + h, r); g.arcTo(px, py + h, px, py, r); g.arcTo(px, py, px + w, py, r); g.closePath(); }
function schl_lin(g, x1, y1, x2, y2, st){ const v = g.createLinearGradient(x1, y1, x2, y2); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; }
function schl_rad(g, px, py, r0, r1, st, ox, oy){ const v = g.createRadialGradient(ox ?? px, oy ?? py, r0, px, py, r1); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; }
const schl_zf = (i) => { const s = Math.sin(i * 57.31 + 3.7) * 43758.5453; return s - Math.floor(s); };

// ── Backstube als Hintergrund (einmal gezeichnet) ──
function schl_hgBackstube(){
  return schl_leinwand(360, 480, (g) => {
    // Wand: warme Fliesen oben
    g.fillStyle = schl_lin(g, 0, 0, 0, 330, [[0, '#E9D9BC'], [1, '#F6EAD3']]); g.fillRect(0, 0, 360, 330);
    for (let r = 0; r < 14; r++) for (let k = 0; k < 16; k++) { const px = k * 24 + (r % 2) * 12 - 12, py = 14 + r * 22; g.fillStyle = `rgba(${schl_zf(r * 20 + k) < .5 ? '255,255,255' : '160,120,70'},${.05 + schl_zf(r * 31 + k) * .08})`; schl_rr(g, px + 1, py + 1, 22, 20, 3); g.fill(); }
    g.strokeStyle = 'rgba(150,115,70,.22)'; g.lineWidth = 1;
    for (let r = 0; r < 15; r++) { g.beginPath(); g.moveTo(0, 14 + r * 22); g.lineTo(360, 14 + r * 22); g.stroke(); for (let k = 0; k < 17; k++) { const px = k * 24 + (r % 2) * 12 - 12; g.beginPath(); g.moveTo(px, 14 + r * 22); g.lineTo(px, 36 + r * 22); g.stroke(); } }
    // Fenster mit Morgenlicht
    g.save(); schl_rr(g, 250, 40, 86, 112, 43); g.fillStyle = '#7A5230'; g.fill();
    schl_rr(g, 256, 46, 74, 100, 37); g.fillStyle = schl_lin(g, 0, 46, 0, 146, [[0, '#BFE0F2'], [.6, '#F6E7C6'], [1, '#FFD98F']]); g.fill();
    g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(262, 146); g.lineTo(300, 46); g.lineTo(312, 46); g.lineTo(274, 146); g.fill();
    g.fillStyle = 'rgba(120,160,110,.6)'; g.beginPath(); g.ellipse(270, 150, 30, 22, 0, 0, 7); g.ellipse(318, 154, 28, 24, 0, 0, 7); g.fill(); g.restore();
    g.strokeStyle = '#7A5230'; g.lineWidth = 4; g.beginPath(); g.moveTo(293, 46); g.lineTo(293, 146); g.moveTo(256, 100); g.lineTo(330, 100); g.stroke();
    g.fillStyle = schl_lin(g, 0, 150, 0, 160, [[0, '#9C6B3E'], [1, '#6E4524']]); schl_rr(g, 244, 150, 98, 9, 3); g.fill();
    // Lichtbahn vom Fenster schräg über die Wand
    g.fillStyle = schl_lin(g, 300, 100, 160, 360, [[0, 'rgba(255,236,190,.28)'], [1, 'rgba(255,236,190,0)']]);
    g.beginPath(); g.moveTo(256, 60); g.lineTo(330, 60); g.lineTo(220, 380); g.lineTo(110, 380); g.closePath(); g.fill();
    // Holzvertäfelung unten
    g.fillStyle = schl_lin(g, 0, 330, 0, 440, [[0, '#A97447'], [1, '#7C5128']]); g.fillRect(0, 330, 360, 110);
    for (let k = 0; k < 9; k++) { const px = k * 42 - 6; g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(px, 338, 2, 98); g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(px + 2, 338, 1, 98); }
    g.strokeStyle = 'rgba(70,40,15,.14)'; for (let i = 0; i < 26; i++) { const yy = 336 + i * 4; g.beginPath(); g.moveTo(0, yy); for (let k = 0; k <= 360; k += 18) g.lineTo(k, yy + Math.sin((k + i * 41) * .05) * 1.3); g.stroke(); }
    g.fillStyle = schl_lin(g, 0, 326, 0, 338, [[0, '#C79560'], [1, '#8A5A2C']]); g.fillRect(0, 326, 360, 10); g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(0, 326, 360, 1.5);
    // Deckenbalken
    g.fillStyle = schl_lin(g, 0, 0, 0, 16, [[0, '#5E3A1C'], [1, '#7C5128']]); g.fillRect(0, 0, 360, 16); g.fillStyle = 'rgba(30,15,5,.3)'; g.fillRect(0, 16, 360, 4);
    // Boden: Holzdielen
    g.fillStyle = schl_lin(g, 0, 440, 0, 480, [[0, '#C08A55'], [1, '#8E5E30']]); g.fillRect(0, 440, 360, 40);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const px = k * 70 + (r % 2) * 35 - 35, py = 440 + r * 14; g.fillStyle = `rgba(${schl_zf(r * 9 + k) < .5 ? '255,230,190' : '70,35,10'},${.06 + schl_zf(r * 5 + k) * .08})`; g.fillRect(px + 1, py + 1, 68, 12); g.fillStyle = 'rgba(60,30,10,.3)'; g.fillRect(px, py, 1, 14); }
    g.fillStyle = 'rgba(60,30,10,.3)'; for (let r = 1; r < 3; r++) g.fillRect(0, 440 + r * 14, 360, 1);
    g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(0, 440, 360, 3); g.fillStyle = 'rgba(255,235,200,.3)'; g.fillRect(0, 443, 360, 1);
    // Wanduhr
    g.save(); g.translate(62, 142);
    g.shadowColor = 'rgba(40,20,5,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.fillStyle = '#7A5230'; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = schl_lin(g, -27, -27, 27, 27, [[0, '#B98A55'], [1, '#6E4524']]); g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill();
    g.fillStyle = schl_rad(g, 0, 0, 2, 22, [[0, '#FFFDF6'], [1, '#EFE3CC']], -6, -8); g.beginPath(); g.arc(0, 0, 21.5, 0, 7); g.fill();
    g.fillStyle = '#4B2A14'; for (let k = 0; k < 12; k++) { const w = k * Math.PI / 6; g.beginPath(); g.arc(Math.cos(w) * 17.5, Math.sin(w) * 17.5, k % 3 ? .9 : 1.7, 0, 7); g.fill(); }
    g.strokeStyle = '#4B2A14'; g.lineCap = 'round'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -8); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(11, -9); g.stroke();
    g.fillStyle = '#C98A00'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-8, -10, 9, 4, -.6, 0, 7); g.fill();
    g.restore();
    // Brezel-Schild an der Wand
    g.save(); g.translate(62, 232); g.strokeStyle = '#6E4524'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -26); g.lineTo(0, -38); g.lineTo(14, -26); g.stroke();
    g.shadowColor = 'rgba(40,20,5,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = '#8A5A2C'; schl_rr(g, -30, -26, 60, 40, 8); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = schl_lin(g, 0, -26, 0, 14, [[0, '#C68A52'], [1, '#8A5A2C']]); schl_rr(g, -30, -26, 60, 40, 8); g.fill();
    g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = 1; schl_rr(g, -27, -23, 54, 34, 6); g.stroke();
    g.restore();
    // Mehlstaub an der Wand
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,252,244,${.15 + schl_zf(i) * .25})`; g.beginPath(); g.arc(schl_zf(i + 3) * 360, 30 + schl_zf(i + 7) * 290, .8 + schl_zf(i + 9) * 1.6, 0, 7); g.fill(); }
    // Mehlsäcke unten links
    for (const [sx, sy, s] of [[344, 440, 1], [322, 440, .82]]) {
      g.save(); g.translate(sx, sy); g.scale(s, s);
      g.fillStyle = schl_lin(g, -16, 0, 16, 0, [[0, '#F4EBDA'], [1, '#CDBF9F']]); g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-19, -26, -10, -44); g.lineTo(10, -44); g.quadraticCurveTo(19, -26, 15, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,95,60,.4)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#A68A5C'; g.fillRect(-10, -48, 20, 5); g.fillStyle = 'rgba(160,60,40,.75)'; g.fillRect(-9, -26, 18, 2); g.fillRect(-9, -20, 18, 2);
      g.restore();
    }
  });
}

const schl_kreisF = (g, px, py, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill(); };
/** Boden mit Kante, Reihen und leichten Farbunterschieden */
function schl_bodenBild(g, oben, unten, bw, fuge, hell){
  g.fillStyle = schl_lin(g, 0, 440, 0, 480, [[0, oben], [1, unten]]); g.fillRect(0, 440, 360, 40);
  for (let r = 0; r < 3; r++) for (let k = -1; k < 360 / bw + 1; k++) { const px = k * bw + (r % 2) * bw / 2, py = 440 + r * 14; g.fillStyle = `rgba(${schl_zf(r * 9 + k * 3) < .5 ? hell : '30,20,10'},${.05 + schl_zf(r * 5 + k) * .1})`; g.fillRect(px + 1, py + 1, bw - 2, 12); g.fillStyle = fuge; g.fillRect(px, py, 1, 14); }
  g.fillStyle = fuge; for (let r = 1; r < 3; r++) g.fillRect(0, 440 + r * 14, 360, 1);
  g.fillStyle = 'rgba(30,18,8,.4)'; g.fillRect(0, 440, 360, 3); g.fillStyle = 'rgba(255,240,215,.3)'; g.fillRect(0, 443, 360, 1);
}
function schl_sackBild(g, px, py, s, f1 = '#EFE4CF', f2 = '#C2B08C'){
  g.save(); g.translate(px, py); g.scale(s, s); g.fillStyle = 'rgba(30,15,5,.25)'; g.beginPath(); g.ellipse(2, 0, 20, 4, 0, 0, 7); g.fill();
  g.fillStyle = schl_lin(g, -17, 0, 17, 0, [[0, f1], [1, f2]]); g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-21, -22, -9, -38); g.lineTo(9, -38); g.quadraticCurveTo(21, -22, 15, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(100,75,40,.35)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#A07E4C'; g.fillRect(-9, -42, 18, 5); g.fillStyle = 'rgba(160,60,40,.55)'; g.fillRect(-9, -22, 18, 2); g.fillRect(-9, -16, 18, 2); g.restore();
}
function schl_hgLager(){
  return schl_leinwand(360, 480, (g) => {
    g.fillStyle = schl_lin(g, 0, 0, 0, 440, [[0, '#8C6540'], [.55, '#B48A5C'], [1, '#8A623B']]); g.fillRect(0, 0, 360, 440);
    for (let k = 0; k < 13; k++) { const px = k * 30 - 8; g.fillStyle = `rgba(${schl_zf(k) < .5 ? '255,225,170' : '60,30,10'},${.05 + schl_zf(k + 4) * .09})`; g.fillRect(px, 0, 29, 440); g.fillStyle = 'rgba(50,25,8,.35)'; g.fillRect(px + 29, 0, 1.4, 440);
      g.strokeStyle = 'rgba(70,38,12,.13)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); for (let y = 0; y <= 440; y += 20) g.lineTo(px + 5 + i * 6 + Math.sin(y * .03 + k * 2 + i) * 2, y); g.stroke(); } }
    // hohes Regal hinten mit Säcken und Kisten (blass)
    g.globalAlpha = .62;
    for (const [ry, n0] of [[196, 0], [300, 5]]) {
      for (let i = 0; i < 6; i++) { const px = 148 + i * 38; if (schl_zf(i + n0) < .72) schl_sackBild(g, px, ry, .8 + schl_zf(i * 3 + n0) * .16); else { g.fillStyle = '#9A6A3A'; g.fillRect(px - 15, ry - 24, 30, 24); g.fillStyle = 'rgba(50,25,8,.35)'; for (let z = 0; z < 3; z++) g.fillRect(px - 15, ry - 18 + z * 8, 30, 1.5); } }
      g.fillStyle = schl_lin(g, 0, ry, 0, ry + 9, [[0, '#A87848'], [1, '#5E3C1E']]); g.fillRect(120, ry, 240, 9); g.fillStyle = 'rgba(30,14,4,.28)'; g.fillRect(120, ry + 9, 240, 7);
    }
    for (const px of [122, 236, 348]) { g.fillStyle = schl_lin(g, px, 0, px + 8, 0, [[0, '#A87848'], [1, '#5E3C1E']]); g.fillRect(px, 150, 8, 290); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(200,160,110,.22)'; g.fillRect(120, 150, 240, 290);
    // Balken oben, schräge Stützen
    g.fillStyle = schl_lin(g, 0, 0, 0, 24, [[0, '#4C2E14'], [1, '#7A4F29']]); g.fillRect(0, 0, 360, 20); g.fillStyle = 'rgba(30,14,4,.35)'; g.fillRect(0, 20, 360, 5);
    g.strokeStyle = '#6B4421'; g.lineWidth = 11; g.lineCap = 'butt'; g.beginPath(); g.moveTo(0, 74); g.lineTo(56, 16); g.moveTo(360, 74); g.lineTo(304, 16); g.stroke(); g.strokeStyle = 'rgba(255,220,170,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, 70); g.lineTo(53, 12); g.stroke();
    // Lichtbahn
    g.fillStyle = schl_lin(g, 60, 0, 240, 420, [[0, 'rgba(255,230,170,.34)'], [1, 'rgba(255,230,170,0)']]); g.beginPath(); g.moveTo(86, 20); g.lineTo(150, 20); g.lineTo(330, 440); g.lineTo(130, 440); g.fill();
    // Fässer und Säcke links
    g.save(); g.translate(28, 212); g.fillStyle = 'rgba(30,14,4,.3)'; g.fillRect(-32, 2, 66, 7); g.fillStyle = schl_lin(g, 0, -6, 0, 4, [[0, '#A87848'], [1, '#5E3C1E']]); g.fillRect(-32, -6, 66, 9); schl_sackBild(g, -12, -6, .95); schl_sackBild(g, 16, -6, .82); g.restore();
    g.save(); g.translate(58, 330); g.globalAlpha = .35; g.fillStyle = '#FFF6E0'; g.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.rotate(-.05); g.fillText('MEHL', 0, 0); g.strokeStyle = '#FFF6E0'; g.lineWidth = 1.6; g.strokeRect(-28, -16, 56, 22); g.restore();
    for (let i = 0; i < 90; i++) schl_kreisF(g, 60 + schl_zf(i) * 280, 30 + schl_zf(i + 40) * 400, .6 + schl_zf(i + 9) * 1.5, .6 + schl_zf(i + 9) * 1.5, `rgba(255,248,225,${.12 + schl_zf(i + 7) * .3})`);
    schl_bodenBild(g, '#B79A78', '#7E6547', 46, 'rgba(50,30,12,.32)', '255,240,215');
  });
}
function schl_hgKuehl(){
  return schl_leinwand(360, 480, (g) => {
    g.fillStyle = schl_lin(g, 0, 0, 0, 440, [[0, '#BFDDEA'], [.6, '#E3F1F6'], [1, '#B4D2E0']]); g.fillRect(0, 0, 360, 440);
    for (let k = 0; k < 5; k++) { const px = k * 90 - 20; g.fillStyle = schl_lin(g, px, 0, px + 90, 0, [[0, 'rgba(255,255,255,.35)'], [.5, 'rgba(255,255,255,0)'], [1, 'rgba(80,130,160,.16)']]); g.fillRect(px, 0, 90, 440); g.fillStyle = 'rgba(70,115,145,.35)'; g.fillRect(px, 0, 1.5, 440); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(px + 1.5, 0, 1, 440);
      for (let r = 0; r < 6; r++) { schl_kreisF(g, px + 8, 40 + r * 74, 2.2, 2.2, 'rgba(90,130,155,.45)'); schl_kreisF(g, px + 7.4, 39.4 + r * 74, 1, 1, 'rgba(255,255,255,.8)'); } }
    // Stahlregal mit Blechen (blass)
    g.globalAlpha = .5;
    for (const ry of [212, 286, 360]) { for (let i = 0; i < 6; i++) { const px = 172 + i * 30; g.fillStyle = schl_lin(g, 0, ry - 13, 0, ry, [[0, '#F7ECD2'], [1, '#D9C496']]); g.beginPath(); g.ellipse(px, ry - 1, 12, 9 + schl_zf(i + ry) * 3, 0, Math.PI, 0); g.fill(); } g.fillStyle = schl_lin(g, 0, ry, 0, ry + 6, [[0, '#EFF5F8'], [1, '#7F9BAA']]); g.fillRect(146, ry, 206, 6); }
    for (const px of [146, 346]) { g.fillStyle = schl_lin(g, px, 0, px + 6, 0, [[0, '#EFF5F8'], [1, '#7F9BAA']]); g.fillRect(px, 176, 6, 264); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(226,241,247,.34)'; g.fillRect(140, 170, 220, 270);
    // Kühlgerät oben
    g.fillStyle = 'rgba(50,90,115,.25)'; schl_rr(g, 208, 46, 138, 62, 8); g.fill(); g.fillStyle = schl_lin(g, 0, 40, 0, 100, [[0, '#FFFFFF'], [1, '#B9CCD6']]); schl_rr(g, 206, 40, 138, 60, 8); g.fill(); g.strokeStyle = 'rgba(70,110,135,.5)'; g.lineWidth = 1.2; g.stroke();
    for (const fx of [240, 298]) { schl_kreisF(g, fx, 70, 23, 23, '#5F7F90'); schl_kreisF(g, fx, 70, 20, 20, '#33505F'); g.save(); g.translate(fx, 70); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = 'rgba(190,220,232,.75)'; g.beginPath(); g.ellipse(9, 3, 9, 4.6, .4, 0, 7); g.fill(); } g.restore(); g.strokeStyle = 'rgba(235,245,250,.8)'; g.lineWidth = 1; for (const q of [8, 14, 20]) { g.beginPath(); g.arc(fx, 70, q, 0, 7); g.stroke(); } schl_kreisF(g, fx, 70, 4, 4, '#E6EEF2'); }
    for (let i = 0; i < 12; i++) { const px = 212 + i * 11.5, l = 5 + schl_zf(i) * 15; g.fillStyle = schl_lin(g, 0, 99, 0, 99 + l, [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(170,215,235,.5)']]); g.beginPath(); g.moveTo(px - 3, 99); g.lineTo(px + 3, 99); g.lineTo(px, 99 + l); g.fill(); }
    // Thermometer
    g.fillStyle = 'rgba(50,90,115,.22)'; g.beginPath(); g.arc(60, 148, 27, 0, 7); g.fill(); g.fillStyle = schl_lin(g, 34, 118, 86, 170, [[0, '#F7FAFC'], [1, '#90A9B6']]); g.beginPath(); g.arc(60, 144, 27, 0, 7); g.fill(); schl_kreisF(g, 60, 144, 21, 21, '#FFFFFF');
    g.lineWidth = 4; for (const [a, b, f] of [[2.4, 3.9, '#58A9DC'], [3.9, 5.2, '#7CC58A'], [5.2, 6.9, '#E0705A']]) { g.strokeStyle = f; g.beginPath(); g.arc(60, 144, 16, a, b); g.stroke(); } g.strokeStyle = '#2B4250'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 144); g.lineTo(48, 137); g.stroke(); schl_kreisF(g, 60, 144, 2.6, 2.6, '#2B4250');
    // Frost an den Rändern und Schneekristall
    g.save(); g.translate(60, 232); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.6; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -21); g.moveTo(0, -13); g.lineTo(-6, -19); g.moveTo(0, -13); g.lineTo(6, -19); g.stroke(); } g.restore();
    for (let i = 0; i < 70; i++) { const rand = schl_zf(i) < .5, px = rand ? schl_zf(i + 3) * 30 : 330 + schl_zf(i + 3) * 30; schl_kreisF(g, px, 20 + schl_zf(i + 5) * 420, 3 + schl_zf(i + 6) * 9, 3 + schl_zf(i + 6) * 9, 'rgba(255,255,255,.16)'); }
    g.fillStyle = schl_lin(g, 0, 0, 0, 16, [[0, '#6E93A6'], [1, '#A9C6D3']]); g.fillRect(0, 0, 360, 14); g.fillStyle = 'rgba(50,90,115,.3)'; g.fillRect(0, 14, 360, 4);
    g.fillStyle = schl_lin(g, 0, 412, 0, 440, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.55)']]); g.fillRect(0, 400, 360, 40);
    schl_bodenBild(g, '#C6D9E2', '#8FAAB8', 40, 'rgba(60,95,115,.4)', '255,255,255');
  });
}
function schl_ziegelWand(g, y0, y1, f1, f2, fuge){
  g.fillStyle = fuge; g.fillRect(0, y0, 360, y1 - y0);
  for (let r = 0; r * 16 < y1 - y0; r++) for (let k = -1; k < 12; k++) { const px = k * 34 + (r % 2) * 17, z = schl_zf(r * 17 + k * 5); g.fillStyle = z < .5 ? f1 : f2; g.globalAlpha = .55 + schl_zf(r + k * 7) * .45; schl_rr(g, px + 1, y0 + r * 16 + 1, 32, 14, 2); g.fill(); g.globalAlpha = .14; g.fillStyle = '#FFE2C0'; g.fillRect(px + 2, y0 + r * 16 + 1.5, 30, 2); g.globalAlpha = 1; }
}
function schl_hgOfen(){
  return schl_leinwand(360, 480, (g) => {
    schl_ziegelWand(g, 0, 440, '#8E5641', '#7A4635', '#5C3527');
    g.fillStyle = schl_lin(g, 0, 0, 0, 440, [[0, 'rgba(40,16,8,.42)'], [.5, 'rgba(60,24,10,.08)'], [1, 'rgba(40,16,8,.3)']]); g.fillRect(0, 0, 360, 440);
    // Steinofen mit Glut
    g.fillStyle = 'rgba(25,8,2,.35)'; g.beginPath(); g.ellipse(262, 178, 98, 92, 0, Math.PI, 0); g.lineTo(360, 262); g.lineTo(164, 262); g.fill();
    for (let i = 0; i < 13; i++) { const a = Math.PI + (i + .5) * Math.PI / 13; g.save(); g.translate(262 + Math.cos(a) * 78, 172 + Math.sin(a) * 78); g.rotate(a + Math.PI / 2); g.fillStyle = schl_lin(g, -9, 0, 9, 0, [[0, '#D9B48E'], [1, '#A67C58']]); schl_rr(g, -8.6, -14, 17.2, 28, 3); g.fill(); g.strokeStyle = 'rgba(60,30,12,.5)'; g.lineWidth = 1; g.stroke(); g.restore(); }
    for (const px of [170, 326]) for (let i = 0; i < 4; i++) { g.fillStyle = schl_lin(g, px, 0, px + 28, 0, [[0, '#D9B48E'], [1, '#A67C58']]); schl_rr(g, px, 174 + i * 20, 28, 19, 3); g.fill(); g.strokeStyle = 'rgba(60,30,12,.5)'; g.stroke(); }
    g.save(); g.beginPath(); g.ellipse(262, 172, 64, 64, 0, Math.PI, 0); g.lineTo(326, 252); g.lineTo(198, 252); g.closePath(); g.fillStyle = '#2A0E05'; g.fill(); g.clip();
    g.fillStyle = schl_rad(g, 262, 252, 4, 120, [[0, '#FFD87A'], [.25, '#FF9A32'], [.6, 'rgba(190,58,12,.75)'], [1, 'rgba(42,14,5,0)']]); g.fillRect(198, 100, 128, 152);
    for (let i = 0; i < 9; i++) { const px = 206 + i * 14, h = 26 + schl_zf(i) * 44; g.fillStyle = schl_lin(g, 0, 252, 0, 252 - h, [[0, 'rgba(255,236,150,.9)'], [.5, 'rgba(255,150,40,.7)'], [1, 'rgba(230,70,15,0)']]); g.beginPath(); g.moveTo(px - 11, 252); g.quadraticCurveTo(px - 9, 252 - h * .5, px + 2, 252 - h); g.quadraticCurveTo(px + 12, 252 - h * .4, px + 11, 252); g.fill(); }
    g.restore(); g.fillStyle = schl_lin(g, 0, 252, 0, 266, [[0, '#C9A07A'], [1, '#7F5A3C']]); schl_rr(g, 160, 252, 204, 13, 3); g.fill();
    // Schein und blasser Schleier hinter dem Spielfeld
    g.fillStyle = schl_rad(g, 262, 220, 20, 250, [[0, 'rgba(255,160,60,.34)'], [1, 'rgba(255,160,60,0)']]); g.fillRect(0, 0, 360, 440);
    g.fillStyle = 'rgba(52,22,10,.34)'; g.fillRect(0, 266, 360, 174); g.fillStyle = 'rgba(52,22,10,.18)'; g.fillRect(0, 0, 360, 266);
    // Ofenschieber, Holzscheite
    for (const [px, w] of [[34, 0], [58, 1]]) { g.strokeStyle = 'rgba(25,8,2,.35)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + 3, 118); g.lineTo(px + 3, 296); g.stroke(); g.strokeStyle = schl_lin(g, px - 3, 0, px + 3, 0, [[0, '#D8A468'], [1, '#8A5A2C']]); g.beginPath(); g.moveTo(px, 118); g.lineTo(px, 296); g.stroke(); g.fillStyle = w ? schl_lin(g, 0, 292, 0, 334, [[0, '#DCE3E8'], [1, '#808B96']]) : schl_lin(g, 0, 292, 0, 334, [[0, '#D8A468'], [1, '#8A5A2C']]); schl_rr(g, px - 10, 292, 20, 40, 6); g.fill(); }
    g.fillStyle = '#4B2A14'; schl_rr(g, 18, 112, 58, 7, 3); g.fill();
    g.fillStyle = schl_lin(g, 0, 0, 0, 18, [[0, '#2E160B'], [1, '#5A3320']]); g.fillRect(0, 0, 360, 16); g.fillStyle = 'rgba(20,6,2,.4)'; g.fillRect(0, 16, 360, 4);
    schl_bodenBild(g, '#8D7466', '#55433A', 52, 'rgba(25,12,6,.45)', '255,200,150');
    g.fillStyle = schl_lin(g, 0, 440, 0, 480, [[0, 'rgba(255,150,60,.2)'], [1, 'rgba(255,150,60,0)']]); g.fillRect(150, 440, 210, 40);
  });
}
function schl_hgMarkt(){
  return schl_leinwand(360, 480, (g) => {
    g.fillStyle = schl_lin(g, 0, 0, 0, 330, [[0, '#8CC6E8'], [.6, '#CFE7F0'], [1, '#FBE9C8']]); g.fillRect(0, 0, 360, 440);
    schl_kreisF(g, 300, 78, 60, 60, schl_rad(g, 300, 78, 6, 60, [[0, 'rgba(255,246,205,.95)'], [.4, 'rgba(255,236,170,.45)'], [1, 'rgba(255,236,170,0)']])); schl_kreisF(g, 300, 78, 19, 19, '#FFF6D2');
    for (const [px, py, s] of [[70, 78, 1], [196, 118, .8], [330, 150, .7]]) for (const [a, b, r] of [[-22, 4, 13], [-6, -4, 18], [14, 0, 15], [28, 6, 10]]) schl_kreisF(g, px + a * s, py + b * s, r * s * 1.3, r * s * .85, 'rgba(255,255,255,.72)');
    // Häuser mit Fachwerk (blass, weit weg)
    const haus = (px, w, h, f, dach, i) => {
      const y = 372 - h; g.fillStyle = dach; g.beginPath(); g.moveTo(px - 5, y); g.lineTo(px + w / 2, y - w * .55); g.lineTo(px + w + 5, y); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(px - 5, y); g.lineTo(px + w / 2, y - w * .55); g.lineTo(px + w / 2, y); g.fill();
      g.fillStyle = f; g.fillRect(px, y, w, h); g.strokeStyle = 'rgba(105,66,34,.62)'; g.lineWidth = 3; g.strokeRect(px + 1.5, y + 1.5, w - 3, h); g.beginPath(); for (let q = 1; q * 44 < h; q++) { g.moveTo(px, y + q * 44); g.lineTo(px + w, y + q * 44); } g.moveTo(px, y + 44); g.lineTo(px + 16, y); g.moveTo(px + w, y + 44); g.lineTo(px + w - 16, y); g.stroke();
      for (let r = 0; r * 44 + 30 < h; r++) for (let k = 0; k < Math.floor(w / 28); k++) { const fx = px + 9 + k * (w - 10) / Math.floor(w / 28), fy = y + 11 + r * 44; g.fillStyle = '#7A5230'; g.fillRect(fx - 1.5, fy - 1.5, 17, 23); g.fillStyle = schl_zf(i * 7 + r * 3 + k) < .4 ? '#FFE3A0' : '#A9CBDA'; g.fillRect(fx, fy, 14, 20); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(fx + 6.4, fy, 1.2, 20); g.fillRect(fx, fy + 9, 14, 1.2); }
    };
    haus(-14, 74, 150, '#F3E3C4', '#B26A4C', 1); haus(60, 58, 116, '#EBD0B0', '#A85F45', 2); haus(118, 82, 176, '#F6EAD2', '#B5714F', 3); haus(200, 66, 134, '#E9D6BC', '#9D5A42', 4); haus(266, 100, 162, '#F4E2C6', '#B26A4C', 5);
    g.fillStyle = 'rgba(243,236,220,.42)'; g.fillRect(0, 130, 360, 242);
    // Marktstand links mit Streifen-Dach
    g.fillStyle = '#8A5A2C'; g.fillRect(4, 262, 5, 176); g.fillRect(118, 262, 5, 176);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#FFF8EA' : '#D9573F'; g.beginPath(); g.moveTo(8 + i * 14, 236); g.lineTo(22 + i * 14, 236); g.lineTo(16 + (i + 1) * 15.6 - 14, 268); g.lineTo(i * 15.6 + 1, 268); g.fill(); g.beginPath(); g.arc(i * 15.6 + 9, 268, 7.8, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(40,20,5,.12)'; g.fillRect(1, 266, 125, 4);
    // Platz: Hecke und Baum
    g.fillStyle = schl_lin(g, 0, 366, 0, 440, [[0, '#D8C7A4'], [1, '#B79F78']]); g.fillRect(0, 372, 360, 68);
    for (let r = 0; r < 5; r++) for (let k = -1; k < 20; k++) { g.fillStyle = `rgba(${schl_zf(r * 13 + k) < .5 ? '255,248,230' : '110,85,55'},${.1 + schl_zf(r + k * 3) * .12})`; schl_rr(g, k * 20 + (r % 2) * 10, 374 + r * 13, 18, 11, 4); g.fill(); }
    for (let i = 0; i < 16; i++) schl_kreisF(g, 128 + i * 16, 372 - schl_zf(i) * 5, 13, 11, i % 2 ? 'rgba(112,158,92,.75)' : 'rgba(92,140,78,.75)');
    schl_bodenBild(g, '#A9977C', '#75654F', 24, 'rgba(50,38,22,.4)', '255,245,225');
  });
}
function schl_hgDach(){
  return schl_leinwand(360, 480, (g) => {
    g.fillStyle = schl_lin(g, 0, 0, 0, 440, [[0, '#4A3A52'], [.5, '#775A60'], [1, '#8A6350']]); g.fillRect(0, 0, 360, 440);
    for (let r = 0; r < 22; r++) { const y = r * 20; g.fillStyle = `rgba(${schl_zf(r) < .5 ? '255,215,190' : '25,12,25'},${.05 + schl_zf(r + 5) * .07})`; g.fillRect(0, y, 360, 19); g.fillStyle = 'rgba(25,10,20,.3)'; g.fillRect(0, y + 19, 360, 1.2); }
    // rundes Fenster mit Mond
    g.fillStyle = 'rgba(20,8,16,.35)'; g.beginPath(); g.arc(250, 122, 60, 0, 7); g.fill(); g.fillStyle = schl_lin(g, 190, 60, 310, 180, [[0, '#A87449'], [1, '#5E3A22']]); g.beginPath(); g.arc(250, 118, 60, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(250, 118, 50, 0, 7); g.clip(); g.fillStyle = schl_lin(g, 0, 66, 0, 170, [[0, '#24386B'], [1, '#6C7FB8']]); g.fillRect(190, 60, 120, 120);
    for (let i = 0; i < 26; i++) schl_kreisF(g, 200 + schl_zf(i) * 100, 68 + schl_zf(i + 9) * 80, .7 + schl_zf(i + 3), .7 + schl_zf(i + 3), 'rgba(255,255,240,.85)');
    schl_kreisF(g, 266, 106, 34, 34, schl_rad(g, 266, 106, 8, 34, [[0, 'rgba(255,248,210,.7)'], [1, 'rgba(255,248,210,0)']])); schl_kreisF(g, 266, 106, 16, 16, '#FFF6D6'); schl_kreisF(g, 261, 101, 3, 3, 'rgba(220,200,150,.5)'); schl_kreisF(g, 271, 111, 4, 3.4, 'rgba(220,200,150,.45)');
    g.fillStyle = '#33456E'; g.beginPath(); g.moveTo(195, 170); g.lineTo(195, 156); g.lineTo(212, 144); g.lineTo(230, 157); g.lineTo(244, 157); g.lineTo(258, 147); g.lineTo(276, 160); g.lineTo(306, 160); g.lineTo(306, 172); g.fill(); g.restore();
    g.strokeStyle = '#7E5230'; g.lineWidth = 5; g.beginPath(); g.moveTo(250, 68); g.lineTo(250, 168); g.moveTo(200, 118); g.lineTo(300, 118); g.stroke();
    // Mondlicht
    g.fillStyle = schl_lin(g, 240, 150, 120, 440, [[0, 'rgba(205,215,255,.24)'], [1, 'rgba(205,215,255,0)']]); g.beginPath(); g.moveTo(206, 146); g.lineTo(294, 146); g.lineTo(230, 440); g.lineTo(60, 440); g.fill();
    // alte Körbe und Kisten (blass)
    g.globalAlpha = .45; for (const [px, py, w, h] of [[176, 440, 54, 40], [186, 400, 38, 30], [300, 440, 58, 46], [312, 394, 34, 26]]) { g.fillStyle = schl_lin(g, 0, py - h, 0, py, [[0, '#A9785A'], [1, '#6B4638']]); schl_rr(g, px, py - h, w, h, 4); g.fill(); g.fillStyle = 'rgba(40,18,18,.35)'; for (let z = 1; z < 4; z++) g.fillRect(px, py - h + z * h / 4, w, 1.4); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(170,130,125,.2)'; g.fillRect(130, 170, 230, 270);
    // Dachsparren
    for (const [x1, y1, x2, y2] of [[-10, 150, 130, -10], [370, 150, 236, -10]]) { g.strokeStyle = 'rgba(20,8,12,.35)'; g.lineWidth = 20; g.beginPath(); g.moveTo(x1, y1 + 7); g.lineTo(x2, y2 + 7); g.stroke(); g.strokeStyle = '#6A4530'; g.lineWidth = 17; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = 'rgba(255,210,170,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1 - 7); g.lineTo(x2, y2 - 7); g.stroke(); }
    g.fillStyle = schl_lin(g, 0, 0, 0, 18, [[0, '#2C1A1A'], [1, '#5E3E30']]); g.fillRect(0, 0, 360, 14);
    // Laterne links
    g.strokeStyle = '#2C1A1A'; g.lineWidth = 2; g.beginPath(); g.moveTo(46, 56); g.lineTo(46, 146); g.stroke(); schl_kreisF(g, 46, 166, 74, 74, schl_rad(g, 46, 166, 6, 74, [[0, 'rgba(255,205,120,.6)'], [1, 'rgba(255,190,100,0)']]));
    g.fillStyle = '#3A2622'; g.beginPath(); g.moveTo(34, 152); g.lineTo(58, 152); g.lineTo(52, 144); g.lineTo(40, 144); g.fill(); g.fillStyle = schl_rad(g, 46, 168, 2, 18, [[0, '#FFF6CF'], [1, '#FFBE55']]); schl_rr(g, 36, 152, 20, 28, 4); g.fill(); g.strokeStyle = '#3A2622'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(46, 152); g.lineTo(46, 180); g.stroke(); g.fillStyle = '#3A2622'; schl_rr(g, 33, 179, 26, 5, 2); g.fill();
    for (let i = 0; i < 50; i++) schl_kreisF(g, schl_zf(i) * 360, 40 + schl_zf(i + 40) * 390, .6 + schl_zf(i + 9) * 1.2, .6 + schl_zf(i + 9) * 1.2, `rgba(255,240,215,${.1 + schl_zf(i + 7) * .25})`);
    schl_bodenBild(g, '#9A6E50', '#5F4030', 66, 'rgba(35,15,12,.42)', '255,220,190');
  });
}
const SCHL_HG = [() => schl_hgBackstube(), schl_hgLager, schl_hgKuehl, schl_hgOfen, schl_hgMarkt, schl_hgDach], schl_hgFertig = [];
const schl_hg = (k) => schl_hgFertig[k] || (schl_hgFertig[k] = SCHL_HG[k]());

// ── Bausteine: einmal gezeichnet je Material, Größe und Schaden ──
const schl_blockBilder = new Map();
function schl_blockBild(mat, w, h, riss, art){
  const key = `${mat}|${w}|${h}|${riss}|${art}`; let bild = schl_blockBilder.get(key); if (bild) return bild;
  if (schl_blockBilder.size > 260) schl_blockBilder.clear();
  const R = 3, P = 3; bild = document.createElement('canvas'); bild.width = (w + P * 2) * R; bild.height = (h + P * 2) * R; const g = bild.getContext('2d'); g.scale(R, R); g.translate(P + w / 2, P + h / 2);
  const hoch = h > w * 1.2, L = Math.max(w, h), D = Math.min(w, h), z = (i) => schl_zf(i + art * 31 + w);
  g.save(); if (hoch && (mat === 'holz' || mat === 'blech' || mat === 'glas')) g.rotate(Math.PI / 2);
  const lw = hoch ? L : w, lh = hoch ? D : h;
  if (mat === 'holz') {
    g.fillStyle = '#5E381A'; schl_rr(g, -w / 2, -h / 2, w, h, 2.4); if (hoch) schl_rr(g, -lw / 2, -lh / 2, lw, lh, 2.4); g.fill();
    g.fillStyle = hoch ? schl_lin(g, 0, -lh / 2, 0, lh / 2, [[0, '#B87C45'], [.4, '#DCA566'], [1, '#E9B878']]) : schl_lin(g, 0, -lh / 2, 0, lh / 2, [[0, '#F0C486'], [.35, '#DCA566'], [1, '#A86D38']]); schl_rr(g, -lw / 2 + .9, -lh / 2 + .9, lw - 1.8, lh - 1.8, 1.8); g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(105,60,22,.38)'; g.lineWidth = .7; for (let i = 0; i < lh / 2.6; i++) { g.beginPath(); for (let k = -lw / 2; k <= lw / 2; k += 5) g.lineTo(k, -lh / 2 + 1.6 + i * 2.6 + Math.sin(k * .12 + i * 2 + art) * .7); g.stroke(); }
    if (lw > 34) { const px = (z(2) - .5) * lw * .5; g.fillStyle = 'rgba(105,60,22,.55)'; g.beginPath(); g.ellipse(px, 0, 2.6, 1.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(105,60,22,.4)'; g.beginPath(); g.ellipse(px, 0, 4.4, 2.6, 0, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(80,42,12,.3)'; g.fillRect(-lw / 2, -lh / 2, 2.4, lh); g.fillRect(lw / 2 - 2.4, -lh / 2, 2.4, lh); g.restore();
    for (const s of [-1, 1]) schl_kreisF(g, s * (lw / 2 - 5), 0, 1, 1, '#4B4038');
  } else if (mat === 'glas') {
    g.fillStyle = schl_lin(g, 0, -lh / 2, 0, lh / 2, [[0, 'rgba(236,250,255,.92)'], [.5, 'rgba(158,214,238,.78)'], [1, 'rgba(110,180,214,.88)']]); schl_rr(g, -lw / 2 + .5, -lh / 2 + .5, lw - 1, lh - 1, 2.4); g.fill(); g.strokeStyle = 'rgba(48,120,160,.95)'; g.lineWidth = 1.1; g.stroke(); g.save(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < lw / 22; i++) { const px = -lw / 2 + 6 + i * 22; g.beginPath(); g.moveTo(px, -lh / 2); g.lineTo(px + 6, -lh / 2); g.lineTo(px + 1, lh / 2); g.lineTo(px - 5, lh / 2); g.fill(); } g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-lw / 2, -lh / 2 + 1, lw, 1.3); g.restore();
  } else if (mat === 'blech') {
    g.fillStyle = schl_lin(g, 0, -lh / 2, 0, lh / 2, [[0, '#F5F8FA'], [.35, '#BCC6CF'], [.7, '#8E9AA6'], [1, '#6A7580']]); schl_rr(g, -lw / 2 + .5, -lh / 2 + .5, lw - 1, lh - 1, 2); g.fill(); g.strokeStyle = '#46505A'; g.lineWidth = 1.1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-lw / 2 + 2, -lh / 2 + 1.4, lw - 4, 1); for (let k = -lw / 2 + 5; k <= lw / 2 - 4; k += Math.max(10, (lw - 10) / Math.max(1, Math.round((lw - 10) / 18)))) { schl_kreisF(g, k, .6, 1.5, 1.5, '#59636D'); schl_kreisF(g, k - .4, .2, .8, .8, '#E8EDF1'); }
  } else if (mat === 'ziegel') {
    g.fillStyle = '#C9AE92'; schl_rr(g, -w / 2, -h / 2, w, h, 2); g.fill(); g.save(); g.clip();
    const bw = w > h * 1.6 ? 20 : Math.max(10, w), bh = Math.min(10, h); for (let r = 0; r * bh < h; r++) for (let k = -1; k * bw < w; k++) { const px = -w / 2 + k * bw + (w > 14 && r % 2 ? bw / 2 : 0), py = -h / 2 + r * bh, q = z(r * 5 + k * 3); g.fillStyle = schl_lin(g, 0, py, 0, py + bh, q < .35 ? [[0, '#D27A55'], [1, '#A2502F']] : q < .7 ? [[0, '#C4694A'], [1, '#93452A']] : [[0, '#DB8B62'], [1, '#AD5A38']]); schl_rr(g, px + .7, py + .7, bw - 1.4, bh - 1.4, 1.3); g.fill(); g.fillStyle = 'rgba(255,220,190,.35)'; g.fillRect(px + 1.5, py + 1, bw - 3, 1); }
    g.restore(); g.strokeStyle = '#5E2A18'; g.lineWidth = 1.1; schl_rr(g, -w / 2 + .5, -h / 2 + .5, w - 1, h - 1, 2); g.stroke();
  } else if (mat === 'kiste') {
    g.fillStyle = '#4E2C12'; schl_rr(g, -w / 2, -h / 2, w, h, 3); g.fill();
    // Brötchen, die durch die Latten schauen
    for (const [px, py] of [[-8, -4], [1, -5], [9, -4], [-5, 6], [5, 6]]) { g.fillStyle = schl_rad(g, px, py, .5, 6, [[0, '#F3C680'], [1, '#B0702F']], px - 1.5, py - 2); g.beginPath(); g.ellipse(px, py, 5.6, 4.4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,235,190,.8)'; g.lineWidth = .8; g.beginPath(); g.moveTo(px - 2.6, py); g.quadraticCurveTo(px, py - 1.6, px + 2.6, py); g.stroke(); }
    for (const py of [-h / 2 + 1, -2.6, h / 2 - 6.4]) { g.fillStyle = schl_lin(g, 0, py, 0, py + 5.4, [[0, '#E8B473'], [1, '#B47A41']]); schl_rr(g, -w / 2 + 1, py, w - 2, 5.2, 1.2); g.fill(); g.strokeStyle = 'rgba(80,42,12,.55)'; g.lineWidth = .7; g.stroke(); }
    for (const px of [-w / 2 + 1, w / 2 - 5.6]) { g.fillStyle = schl_lin(g, px, 0, px + 4.6, 0, [[0, '#EDBD7E'], [1, '#A96E38']]); schl_rr(g, px, -h / 2 + 1, 4.6, h - 2, 1.2); g.fill(); g.stroke(); for (const py of [-h / 2 + 3.6, 0, h / 2 - 3.8]) schl_kreisF(g, px + 2.3, py, .8, .8, '#4B4038'); }
  } else if (mat === 'sack') {
    const pf = () => { g.beginPath(); g.moveTo(-w / 2 + 2, h / 2 - .5); g.quadraticCurveTo(-w / 2 - 1.5, 0, -w / 2 + 3, -h / 2 + 6); g.quadraticCurveTo(-4, -h / 2 + 4, 0, -h / 2 + 4.6); g.quadraticCurveTo(4, -h / 2 + 4, w / 2 - 3, -h / 2 + 6); g.quadraticCurveTo(w / 2 + 1.5, 0, w / 2 - 2, h / 2 - .5); g.closePath(); };
    pf(); g.fillStyle = schl_lin(g, -w / 2, 0, w / 2, 0, [[0, '#FFF8E9'], [.45, '#F0E3C8'], [1, '#C6B189']]); g.fill(); g.strokeStyle = '#8A6E42'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#F3E7CE'; g.beginPath(); g.moveTo(-7, -h / 2 + .6); g.quadraticCurveTo(0, -h / 2 + 3, 7, -h / 2 + .6); g.lineTo(4.5, -h / 2 + 5.4); g.lineTo(-4.5, -h / 2 + 5.4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#B5482F'; schl_rr(g, -5.4, -h / 2 + 4.4, 10.8, 2.6, 1.2); g.fill();
    g.fillStyle = 'rgba(181,72,47,.9)'; g.font = '800 6.6px "Plus Jakarta Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MEHL', 0, 3.4); g.strokeStyle = 'rgba(181,72,47,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-9, -1.6); g.lineTo(9, -1.6); g.moveTo(-9, 8.2); g.lineTo(9, 8.2); g.stroke();
  }
  // Risse
  if (riss) { g.strokeStyle = mat === 'glas' ? 'rgba(255,255,255,.98)' : 'rgba(45,20,5,.85)'; g.lineCap = 'round'; g.lineJoin = 'round'; for (let n = 0; n < riss * 2; n++) { let px = (n / (riss * 2) - .4) * lw * .8, py = -lh / 2; g.lineWidth = n % 2 ? .9 : 1.4; g.beginPath(); g.moveTo(px, py); for (let i = 1; i < 5; i++) { px += (z(n * 7 + i) - .5) * 7; py = -lh / 2 + lh * i / (riss > 1 ? 4 : 6); g.lineTo(px, py); } g.stroke(); } }
  g.restore(); schl_blockBilder.set(key, bild); return bild;
}
function schl_blockMalen(b, a = 1){
  const M = SCHL_MAT[b.mat], riss = !b.riss || b.riss < .12 ? 0 : b.riss < .55 ? 1 : 2;
  const bild = schl_blockBild(b.mat, b.w, b.h, riss, b.id % 3); void M;
  x.save(); x.translate(lerp(b.px ?? b.x, b.x, a), lerp(b.py ?? b.y, b.y, a)); x.rotate(b.a); x.drawImage(bild, -b.w / 2 - 3, -b.h / 2 - 3, b.w + 6, b.h + 6); x.restore();
}

// ── Teige mit kleinem Gesicht ──
const schl_teigBilder = {};
function schl_teigBild(s){
  if (schl_teigBilder[s]) return schl_teigBilder[s];
  const cv = document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d'); g.scale(4, 4); g.translate(20, 20); // Einheiten: Radius 10
  const kugel = (f, dr = 10) => { g.fillStyle = schl_rad(g, 0, 0, 1, dr + 1, [[0, f[0]], [.55, f[1]], [1, f[2]]], -3.5, -4); g.beginPath(); g.arc(0, 0, dr, 0, 7); g.fill(); g.strokeStyle = f[3]; g.lineWidth = .9; g.stroke(); };
  if (s === 'b') { g.fillStyle = schl_lin(g, 0, -7, 0, 7, [[0, '#F1C07A'], [.5, '#CF8D43'], [1, '#93561F']]); schl_rr(g, -15, -6.6, 30, 13.2, 6.6); g.fill(); g.strokeStyle = '#6E3C12'; g.lineWidth = .9; g.stroke(); g.lineCap = 'round'; for (const px of [-10, -4.5]) { g.strokeStyle = 'rgba(110,55,15,.6)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, 3); g.lineTo(px + 3, -4); g.stroke(); g.strokeStyle = '#FFE7B8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, 2.6); g.lineTo(px + 3, -4.2); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.35)'; schl_rr(g, -11, -5.4, 20, 2, 1); g.fill(); }
  else if (s === 'r') { kugel(['#C28A58', '#8A5429', '#4A260E', '#331806']); g.strokeStyle = 'rgba(255,244,222,.75)'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7, -6); g.quadraticCurveTo(0, -9.4, 7, -6); g.moveTo(-4, -8.4); g.lineTo(-2, -4.8); g.moveTo(4, -8.4); g.lineTo(2, -4.8); g.stroke(); for (let i = 0; i < 16; i++) schl_kreisF(g, (schl_zf(i) - .5) * 15, -8 + schl_zf(i + 5) * 6, .5, .5, 'rgba(255,248,232,.8)'); }
  else if (s === 'k') { kugel(['#FFEFC9', '#E9C683', '#B98A42', '#7A5320']); for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 3 + Math.sqrt(i / 15) * 6; if (Math.sin(a) * d > -1 && Math.abs(Math.cos(a) * d) < 6) continue; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a); g.fillStyle = ['#5A3A18', '#F7EFD8', '#C98A1E'][i % 3]; g.beginPath(); g.ellipse(0, 0, 1.7, .9, 0, 0, 7); g.fill(); g.restore(); } }
  else if (s === 'h') { kugel(['#FFFFFF', '#FFF0D0', '#E3C088', '#A97F40']); for (const [px, py, r] of [[-5, -5, 2.2], [4.6, -6, 1.5], [6.6, 1, 1.8], [-7, 2, 1.4], [0, -7.6, 1.3], [3, 7, 1.7], [-3.6, 6.8, 1.3]]) { g.strokeStyle = 'rgba(190,145,75,.75)'; g.lineWidth = .7; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke(); } }
  else if (s === 's') { kugel(['#F6E3BC', '#D9B57A', '#9C7440', '#5E421E']); for (const [px, py, r] of [[-6, -4, 1.8], [5, -6.4, 2.2], [7, 3, 1.6], [-4, 6.6, 2], [1, -8.4, 1.2], [4.4, 6.6, 1.3], [-8, 2, 1.1]]) { g.fillStyle = 'rgba(94,62,26,.55)'; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,240,205,.7)'; g.lineWidth = .6; g.stroke(); } }
  else if (s !== 'l') kugel(['#FFFBEF', '#F8E3B4', '#D3A862', '#96692C']);
  if (s !== 'l' && s !== 'b') { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-4, -5.6, 2.8, 1.5, -.6, 0, 7); g.fill(); }
  return (schl_teigBilder[s] = cv);
}
/** Teig malen. opt: r, rot, sx, sy, blick (−1…1), angst (offener Mund), schwer, gesicht */
function schl_teigMalen(s, px, py, { r = 10, rot = 0, sx = 1, sy = 1, wach = 1, mund = 0, schwer = false, gesicht = true, a = 1 } = {}){
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(sx * r / 10, sy * r / 10); x.globalAlpha *= a;
  if (s === 'l') { x.save(); x.scale(.42, .42); brezelForm(60, 1); x.restore(); if (gesicht) schl_gesicht(0, -1.5, .8, wach, mund); }
  else {
    x.drawImage(schl_teigBild(schwer ? 'r' : s), -20, -20, 40, 40);
    if (gesicht) schl_gesicht(s === 'b' ? 7 : .6, s === 'b' ? 0 : 1, s === 'b' ? .72 : 1, wach, mund, s === 'r' || schwer);
  }
  x.restore();
}
function schl_gesicht(px, py, s, wach, mund, dunkel){
  x.save(); x.translate(px, py); x.scale(s, s);
  if (dunkel) { x.fillStyle = 'rgba(255,240,215,.95)'; x.beginPath(); x.arc(-2.9, 0, 2.5, 0, 7); x.arc(3.3, 0, 2.5, 0, 7); x.fill(); }
  x.fillStyle = '#2B170A'; x.beginPath(); x.ellipse(-2.7, 0, 1.55, 1.95 * wach + .15, 0, 0, 7); x.ellipse(3.5, 0, 1.55, 1.95 * wach + .15, 0, 0, 7); x.fill();
  if (wach > .5) { x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(-2.2, -.7, .62, 0, 7); x.arc(4, -.7, .62, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(240,120,100,.45)'; x.beginPath(); x.ellipse(-5.4, 2.7, 1.5, .9, 0, 0, 7); x.ellipse(6.1, 2.7, 1.5, .9, 0, 0, 7); x.fill();
  if (mund) { x.fillStyle = '#6B2A1E'; x.beginPath(); x.ellipse(.4, 4, 1.5, 1.7, 0, 0, 7); x.fill(); } else { x.strokeStyle = dunkel ? '#FFE9CC' : '#5A2E18'; x.lineWidth = .9; x.lineCap = 'round'; x.beginPath(); x.arc(.4, 2.8, 1.5, .3, Math.PI - .3); x.stroke(); }
  x.restore();
}

// ── Mäuse ── (schaut nach links zur Schleuder; s = Größe, 1 = normale Maus mit 22 Punkten)
function schl_mausMalen(px, py, { s = 1, sorte = 'maus', zeit = 0, angst = 0, au = 0, lauf = 0, rot = 0, lacht = 0, blick = 0, topf = true, brotDa = true } = {}){
  const chef = sorte === 'chef', at = Math.sin(zeit * (lacht ? 14 : 3) + px) * (lacht ? .07 : .025);
  x.save(); x.translate(px, py + 11 * s); x.rotate(rot); x.scale(s * (lauf ? -1 : 1), s); x.scale(1 - at * .5 + au * .2, 1 + at - au * .25);
  const F1 = chef ? '#A99A92' : '#B9A698', F2 = chef ? '#75665F' : '#86715F', D = '#4A372B';
  // Schwanz
  x.strokeStyle = '#D9958C'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, -3); x.bezierCurveTo(16, -1, 14, -11 + Math.sin(zeit * 4 + px) * 2, 19, -9 + Math.sin(zeit * 3 + px) * 3); x.stroke();
  // Füße
  if (lauf) { x.strokeStyle = D; x.lineWidth = 2.6; for (const k of [0, 1]) { const a = lauf * 26 + k * 3.1; x.beginPath(); x.moveTo(-3 + k * 6, -3); x.lineTo(-3 + k * 6 + Math.cos(a) * 5, -1 + Math.min(0, Math.sin(a) * 3)); x.stroke(); } } else { x.fillStyle = '#D9958C'; x.beginPath(); x.ellipse(-4, -.8, 3.4, 1.5, 0, 0, 7); x.ellipse(4.4, -.8, 3.4, 1.5, 0, 0, 7); x.fill(); }
  // Körper
  x.fillStyle = radial(0, -9, 1, 15, [[0, F1], [1, F2]], -4, -14); x.beginPath(); x.moveTo(-9, -4); x.bezierCurveTo(-10, -20, 9, -22, 10, -6); x.quadraticCurveTo(10, 0, 0, -.3); x.quadraticCurveTo(-9, 0, -9, -4); x.fill(); x.strokeStyle = D; x.lineWidth = .9; x.stroke();
  x.fillStyle = 'rgba(255,244,228,.75)'; x.beginPath(); x.ellipse(-2.4, -5, 5, 4.4, 0, 0, 7); x.fill();
  if (chef) { x.fillStyle = '#C8372A'; x.beginPath(); x.moveTo(-9.6, -9.6); x.quadraticCurveTo(-1, -6, 8.4, -9.4); x.lineTo(7, -6.8); x.quadraticCurveTo(-1, -3.8, -8.6, -7.4); x.fill(); }
  // Ohren
  for (const [ox, oy, r] of [[-7.4, -19.6, 4.7], [4.6, -20.6, 5]]) { x.fillStyle = F2; x.beginPath(); x.arc(ox, oy, r, 0, 7); x.fill(); x.strokeStyle = D; x.lineWidth = .9; x.stroke(); x.fillStyle = '#EDB0A6'; x.beginPath(); x.arc(ox - .3, oy + .5, r * .62, 0, 7); x.fill(); }
  // Kopf und Schnauze
  x.fillStyle = radial(-2, -14, 1, 11, [[0, chef ? '#BBADA4' : '#CDBBAC'], [1, F2]], -4, -17); x.beginPath(); x.ellipse(-1.6, -13.4, 9, 7.4, -.08, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#EADACB'; x.beginPath(); x.ellipse(-7.2, -11.2, 4.4, 3.2, 0, 0, 7); x.fill();
  x.fillStyle = '#D9707A'; x.beginPath(); x.ellipse(-10.8, -12.6, 1.9, 1.5, 0, 0, 7); x.fill();
  x.strokeStyle = 'rgba(70,50,40,.6)'; x.lineWidth = .6; for (const q of [-1.2, .6, 2.2]) { x.beginPath(); x.moveTo(-6, -11 + q); x.lineTo(-1, -11.6 + q * 1.9); x.stroke(); }
  // Augen
  const gr = 2.7 + angst * .9; for (const ex of [-5, 1.6]) { x.fillStyle = '#FFFFFF'; x.beginPath(); x.ellipse(ex, -15.8, gr * .86, gr, 0, 0, 7); x.fill(); x.strokeStyle = D; x.lineWidth = .5; x.stroke();
    if (au > .1) { x.strokeStyle = '#2B170A'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(ex - 1.4, -17); x.lineTo(ex + 1.2, -15.8); x.lineTo(ex - 1.4, -14.6); x.stroke(); }
    else if (Math.sin(zeit * 1.7 + px) > .985 && !angst) { x.fillStyle = F2; x.beginPath(); x.ellipse(ex, -15.8, gr * .9, gr, 0, 0, 7); x.fill(); }
    else { x.fillStyle = '#1C0E05'; x.beginPath(); x.arc(ex - .7, -15.6 + blick * 1.1, angst ? 1.1 : 1.6, 0, 7); x.fill(); x.fillStyle = '#FFF'; x.beginPath(); x.arc(ex - .3, -16.3 + blick, .55, 0, 7); x.fill(); } }
  if (chef && !angst) { x.strokeStyle = D; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-7.8, -19.4); x.lineTo(-3, -18); x.moveTo(4.4, -19.2); x.lineTo(-.2, -18); x.stroke(); }
  // Mund
  if (lacht || angst) { x.fillStyle = '#6B2A1E'; x.beginPath(); x.ellipse(-6.2, -8.8, 2.1, angst ? 2 : 1.5, 0, 0, 7); x.fill(); } else { x.fillStyle = '#FFFFFF'; x.fillRect(-7.6, -9.2, 2, 1.9); }
  // geklautes Brötchen
  if (brotDa && !lauf) { x.fillStyle = radial(-6, -4, .5, 6, [[0, '#F3C680'], [1, '#A9672A']], -7.5, -6); x.beginPath(); x.ellipse(-6, -4, chef ? 6.4 : 5, chef ? 4 : 3.4, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,45,12,.6)'; x.lineWidth = .7; x.stroke(); x.strokeStyle = 'rgba(255,238,200,.95)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-8.6, -4.2); x.quadraticCurveTo(-6, -5.8, -3.4, -4.2); x.stroke(); x.fillStyle = F1; x.beginPath(); x.ellipse(-1.6, -3.8, 1.9, 1.5, 0, 0, 7); x.ellipse(-10, -3.6, 1.6, 1.4, 0, 0, 7); x.fill(); }
  // Kochmütze oder Topf
  if (chef) { x.save(); x.translate(-.6, -20); x.rotate(.08); x.fillStyle = linear(-8, 0, 8, 0, [[0, '#FFFFFF'], [1, '#D8D2C8']]); x.strokeStyle = 'rgba(80,70,60,.6)'; x.lineWidth = .8; x.beginPath(); x.arc(-4.6, -6.6, 4, 2.4, 5.2); x.arc(.4, -8.6, 4.6, 3.8, 5.6); x.arc(5, -6.4, 3.8, 4.4, .9); x.closePath(); x.fill(); x.stroke(); rr(-6.4, -5, 12.6, 5.6, 1.4); x.fill(); x.stroke(); x.restore(); }
  if (sorte === 'topf' && topf) { x.save(); x.translate(-1.4, -18.6); x.rotate(-.1); x.fillStyle = linear(-10, 0, 10, 0, [[0, '#F0F4F7'], [.35, '#B8C2CC'], [1, '#69747F']]); x.beginPath(); x.moveTo(-9, 0); x.lineTo(-7.6, -9); x.quadraticCurveTo(0, -11.4, 7.6, -9); x.lineTo(9, 0); x.closePath(); x.fill(); x.strokeStyle = '#46505A'; x.lineWidth = 1; x.stroke(); x.fillStyle = '#8E9AA6'; rr(-10.6, -1.8, 21.2, 3.2, 1.6); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-4, -6, 1.2, 2.6, .1, 0, 7); x.fill(); x.strokeStyle = '#46505A'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(9, -5); x.lineTo(15, -7); x.stroke(); x.restore(); }
  x.restore();
}
