// ═══ Lieferwagen-Tour, Version 298: Welt in 3D-Perspektive (hinter dem Wagen) ═══
// Nur Zeichnen. Weltmaße: x = quer (0 = mittlere Spur), y = Höhe, z = Entfernung vor dem Wagen.
const TOUR_BAHN = 92;          // Abstand der Spuren
const TOUR_CAM = { cx: 180, hor: 146, gy: 392, D: 250, weit: 2700, x: 0, lift: 0, bogen: 0, huegel: 1.4 };
const TOUR_ORTE = ['altstadt', 'rheinufer', 'hafen', 'laden', 'koe', 'bruecke', 'oberkassel', 'park'];
const TOUR_ORT_NAME = { altstadt: 'Altstadt', laden: 'Innenstadt', park: 'Hofgarten', bruecke: 'Rheinbrücke', rheinufer: 'Rheinufer', hafen: 'Medienhafen', koe: 'Königsallee', oberkassel: 'Oberkassel' };

// ── Zeichenhilfen für eigene Leinwände (Kontext g, doppelte Auflösung) ──
function tour_leinwand(w, h, malen, k = 2){ const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const g = cv.getContext('2d'); g.scale(k, k); malen(g); cv.b = w; cv.h = h; return cv; }
function tour_rr(g, px, py, w, h, r){ r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(px + r, py); g.arcTo(px + w, py, px + w, py + h, r); g.arcTo(px + w, py + h, px, py + h, r); g.arcTo(px, py + h, px, py, r); g.arcTo(px, py, px + w, py, r); g.closePath(); }
function tour_lin(g, x1, y1, x2, y2, st){ const v = g.createLinearGradient(x1, y1, x2, y2); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; }
function tour_rad(g, px, py, r0, r1, st, ox, oy){ const v = g.createRadialGradient(ox ?? px, oy ?? py, r0, px, py, r1); st.forEach(([o, f]) => v.addColorStop(o, f)); return v; }
const tour_zf = (i) => { const s = Math.sin(i * 91.17 + 7.31) * 43758.5453; return s - Math.floor(s); };
function tour_hell(hex, k){ const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(gg)},${f(b)})`; }

/** Welt → Bildschirm: [x, y, Maßstab] */
function tour_P(wx, wy, z){
  const C = TOUR_CAM, s = C.D / Math.max(56, z + C.D), q = z > 0 ? z * z / 1e6 : 0;
  return [C.cx + (wx - C.x) * s + C.bogen * q, C.hor + (C.gy - C.hor + C.lift - wy) * s + C.huegel * q, s];
}
const tour_nebel = (z) => klemm((TOUR_CAM.weit - z) / 500, 0, 1);

/** Senkrechte Wand entlang der Straße, streifenweise mit Bild (nah = links im Bild, rechte Seite gespiegelt) */
function tour_wand(tex, wx, hoehe, z0, z1, boden = 0, fein = 3.8){
  const C = TOUR_CAM, zn = Math.max(z0, -C.D * .7); if (z1 <= zn + 1) return;
  const s0 = C.D / (zn + C.D), s1 = C.D / (z1 + C.D), dx = Math.abs(wx - C.x); if (dx < 2) return;
  const n = klemm(Math.ceil(dx * (s0 - s1) / fein), 1, 130), rechts = wx > C.x, tw = tex.width, th = tex.height;
  let pv = null, uv = 0; const um = x.getTransform();
  for (let i = 0; i <= n; i++) {
    const s = s1 + (s0 - s1) * i / n, z = C.D / s - C.D, p = tour_P(wx, boden, z), u = klemm((z - z0) / (z1 - z0), 0, 1);
    if (pv) {
      const l = pv[0] < p[0] ? pv : p, r = pv[0] < p[0] ? p : pv, b = r[0] - l[0];
      if (l[0] < W + 2 && r[0] > -2 && b > .02) {
        // Streifen schräg stellen, damit die Kante unten glatt bleibt
        const ua = rechts ? 1 - uv : u, ue = Math.max(.5, Math.abs(uv - u) * tw), sm = (pv[2] + p[2]) / 2, st = (r[1] - l[1]) / b, stO = (r[1] - hoehe * r[2] - l[1] + hoehe * l[2]) / b, m = (st + stO) / 2;
        x.transform(1, m, 0, 1, l[0], l[1]); x.drawImage(tex, klemm(ua * tw, 0, tw - ue), 0, ue, th, -.35, -hoehe * sm + (st - m) * b / 2, b + .9, hoehe * sm + .8); x.setTransform(um);
      }
    }
    pv = p; uv = u;
  }
}
/** Bild, das zur Kamera schaut: Mitte unten bei (wx, wy, z) */
function tour_schildchen(bild, wx, wy, z, w, h, opt){
  const [px, py, s] = tour_P(wx, wy, z); if (px + w * s < -20 || px - w * s > W + 20) return;
  if (opt) { x.save(); x.translate(px, py); if (opt.rot) x.rotate(opt.rot); x.scale(opt.sx || 1, opt.sy || 1); x.drawImage(bild, -w * s / 2, -h * s, w * s, h * s); x.restore(); }
  else x.drawImage(bild, px - w * s / 2, py - h * s, w * s, h * s);
}
/** Körper mit Tiefe: mehrere Lagen hintereinander, vorne das Bild */
function tour_koerper(korpus, vorn, wx, wy, z, lang, w, h, n, opt = {}){
  const zv = Math.max(z, -TOUR_CAM.D * .7); if (z + lang <= zv) return;
  for (let i = n; i >= 1; i--) { const zz = zv + (z + lang - zv) * i / n; tour_schildchen(korpus, wx + (opt.gier || 0) * (zz - z), wy, zz, w, h, opt.sy ? opt : null); }
  if (z > -TOUR_CAM.D * .7) tour_schildchen(vorn, wx, wy, z, w, h, opt.sy || opt.rot ? opt : null);
}
function tour_boxSchatten(wx, w, z0, z1, a = .32){
  const zn = Math.max(z0, -TOUR_CAM.D * .7), p = [[wx - w * .62, zn - 8], [wx + w * .62, zn - 8], [wx + w * .62, z1 + 10], [wx - w * .62, z1 + 10]].map(([a1, b]) => tour_P(a1, 0, b));
  x.fillStyle = `rgba(20,14,10,${a})`; x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.fill();
}

// ═══ Bilder, einmal gemalt ═══
/** Der Hinkel-Lieferwagen von hinten */
function tour_wagenHinten(G = { w: 'liefer', f: '#FFC21A' }){
  const f = G.f, alt = G.w === 'oldie', st = G.w === 'strom', gelb = f === '#FFC21A';
  return tour_leinwand(72, 76, (g) => {
    g.fillStyle = '#191717'; tour_rr(g, 9, 62, 13, 14, 3); g.fill(); tour_rr(g, 50, 62, 13, 14, 3); g.fill();
    g.fillStyle = tour_lin(g, 4, 0, 68, 0, gelb ? [[0, '#E3A20A'], [.16, '#FFD84E'], [.5, '#FFCB34'], [.86, '#F2B200'], [1, '#C08400']] : [[0, tour_hell(f, -.15)], [.16, tour_hell(f, .25)], [.5, f], [1, tour_hell(f, -.3)]]); tour_rr(g, 4, 2, 64, 66, alt ? 20 : 9); g.fill(); if (alt) { g.fillStyle = '#FFF8E6'; g.beginPath(); g.moveTo(4, 30); g.lineTo(4, 22); g.arcTo(4, 2, 24, 2, 20); g.lineTo(48, 2); g.arcTo(68, 2, 68, 22, 20); g.lineTo(68, 30); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.5)'; tour_rr(g, alt ? 20 : 10, 3.5, alt ? 32 : 52, 3, 1.5); g.fill();
    // Türen, Fenster
    g.strokeStyle = gelb ? 'rgba(120,75,0,.55)' : 'rgba(30,20,10,.4)'; g.lineWidth = 1.2; tour_rr(g, 9, 9, 54, 50, 5); g.stroke(); g.beginPath(); g.moveTo(36, 9); g.lineTo(36, 59); g.stroke();
    for (const s of [0, 1]) { g.fillStyle = tour_lin(g, 0, 12, 0, 27, [[0, '#BFE0F2'], [.5, '#4E7C9E'], [1, '#28465E']]); tour_rr(g, 13 + s * 25, 12, 21, 15, 3); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(17 + s * 25, 24); g.lineTo(23 + s * 25, 14); g.stroke(); }
    // Schild
    g.fillStyle = '#4B2A14'; tour_rr(g, 12, 32, 48, 16, 4); g.fill(); g.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD84E'; g.fillText('HINKEL', 36, 40.6);
    g.fillStyle = '#7A5A1A'; g.fillRect(33, 51, 2, 6); g.fillRect(37, 51, 2, 6);
    // Lichter, Stoßstange, Kennzeichen
    if (st) { g.fillStyle = '#FF4A36'; tour_rr(g, 7, 50, 58, 4, 2); g.fill(); g.fillStyle = '#7DE08A'; g.beginPath(); g.moveTo(37, 51.2); g.lineTo(32, 58); g.lineTo(36, 58); g.lineTo(34, 63); g.lineTo(41, 56); g.lineTo(37, 56); g.fill(); }
    else if (alt) for (const s of [0, 1]) { g.fillStyle = '#C62A1E'; g.beginPath(); g.arc(s ? 62 : 10, 54, 4.4, 0, 7); g.fill(); g.strokeStyle = '#E4E8EA'; g.lineWidth = 1.4; g.stroke(); }
    else for (const s of [0, 1]) { g.fillStyle = '#C62A1E'; tour_rr(g, s ? 60 : 5, 48, 7, 11, 2); g.fill(); g.fillStyle = 'rgba(255,210,190,.8)'; g.fillRect(s ? 62 : 7, 50, 2.5, 4); }
    g.fillStyle = tour_lin(g, 0, 60, 0, 67, [[0, '#6A6660'], [1, '#2E2A28']]); tour_rr(g, 3, 60, 66, 7, 3); g.fill();
    g.fillStyle = '#FFFFFF'; tour_rr(g, 25, 60.5, 22, 5.5, 1); g.fill(); g.fillStyle = '#222'; g.font = '700 4.6px sans-serif'; g.fillText('D-BROT 1', 36, 63.4);
  }, 4);
}
/** Seiten- und Dachlage eines Körpers: oben hell (Dach), Rand dunkler (Seite) */
function tour_korpus(w, h, farbe, r = 9, rand = 4, unten = 8){
  return tour_leinwand(w, h, (g) => {
    g.fillStyle = tour_lin(g, 0, 2, 0, h - unten, [[0, tour_hell(farbe, .38)], [.12, tour_hell(farbe, .2)], [.2, farbe], [.6, tour_hell(farbe, -.18)], [1, tour_hell(farbe, -.42)]]); tour_rr(g, rand, 2, w - rand * 2, h - 2 - unten, r); g.fill();
  });
}
/** Auto von vorne */
function tour_autoVorn(farbe){
  return tour_leinwand(76, 56, (g) => {
    g.fillStyle = '#161618'; tour_rr(g, 8, 42, 13, 14, 3); g.fill(); tour_rr(g, 55, 42, 13, 14, 3); g.fill();
    g.fillStyle = tour_lin(g, 0, 2, 0, 24, [[0, tour_hell(farbe, .35)], [1, tour_hell(farbe, -.1)]]); g.beginPath(); g.moveTo(14, 24); g.lineTo(20, 5); g.quadraticCurveTo(38, 0, 56, 5); g.lineTo(62, 24); g.closePath(); g.fill();
    g.fillStyle = tour_lin(g, 18, 6, 58, 24, [[0, '#CFE7F4'], [.45, '#5C89A8'], [1, '#22394C']]); g.beginPath(); g.moveTo(18, 23); g.lineTo(23, 8); g.quadraticCurveTo(38, 4, 53, 8); g.lineTo(58, 23); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 21); g.lineTo(32, 9); g.stroke();
    g.fillStyle = tour_lin(g, 0, 22, 0, 48, [[0, tour_hell(farbe, .3)], [.4, farbe], [1, tour_hell(farbe, -.35)]]); tour_rr(g, 4, 22, 68, 27, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; tour_rr(g, 10, 23.5, 56, 2.5, 1); g.fill();
    for (const s of [0, 1]) { g.fillStyle = tour_rad(g, s ? 62 : 14, 33, 0, 7, [[0, '#FFFFFF'], [.6, '#FFF3C4'], [1, '#C9B87A']]); g.beginPath(); g.ellipse(s ? 62 : 14, 33, 6.5, 5, 0, 0, 7); g.fill(); g.fillStyle = '#242428'; tour_rr(g, s ? 66 : 2, 18, 8, 6, 2); g.fill(); }
    g.fillStyle = '#26262A'; tour_rr(g, 24, 30, 28, 8, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 3; k++) g.fillRect(26, 31.5 + k * 2.3, 24, .8);
    g.fillStyle = '#3A3A3E'; tour_rr(g, 5, 42, 66, 7, 3); g.fill(); g.fillStyle = '#FFFFFF'; tour_rr(g, 29, 42.5, 18, 5, 1); g.fill();
  }, 3);
}
/** Laster und Straßenbahn von vorne (100 hoch) */
function tour_grossVorn(art){
  const bahn = art === 'bahn';
  return tour_leinwand(84, 104, (g) => {
    if (!bahn) { g.fillStyle = '#161618'; tour_rr(g, 8, 84, 15, 20, 3); g.fill(); tour_rr(g, 61, 84, 15, 20, 3); g.fill(); }
    const f = bahn ? '#D23A2E' : art === 'blau' ? '#3E76B0' : '#E9E2D2';
    g.fillStyle = tour_lin(g, 0, 0, 84, 0, [[0, tour_hell(f, -.12)], [.2, tour_hell(f, .2)], [.7, f], [1, tour_hell(f, -.28)]]); tour_rr(g, 2, 2, 80, bahn ? 98 : 92, bahn ? 12 : 6); g.fill();
    if (bahn) { g.fillStyle = '#FBF6EA'; tour_rr(g, 2, 52, 80, 14, 0); g.fill(); g.fillStyle = '#1E1C1C'; tour_rr(g, 18, 6, 48, 12, 3); g.fill(); g.fillStyle = '#FFC84A'; g.font = '800 8.5px "Plus Jakarta Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Markt', 42, 12.5); }
    // große Scheibe
    const y0 = bahn ? 21 : 10, hh = bahn ? 30 : 36; g.fillStyle = tour_lin(g, 8, y0, 76, y0 + hh, [[0, '#D3EAF6'], [.4, '#5C89A8'], [1, '#1F3344']]); tour_rr(g, 8, y0, 68, hh, 6); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, y0 + hh - 5); g.lineTo(32, y0 + 5); g.moveTo(28, y0 + hh - 5); g.lineTo(38, y0 + 10); g.stroke();
    if (!bahn) { g.fillStyle = '#2B2B2E'; tour_rr(g, 18, 54, 48, 18, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < 4; k++) g.fillRect(21, 57 + k * 4, 42, 1.4); }
    for (const s of [0, 1]) { g.fillStyle = tour_rad(g, s ? 70 : 14, 78, 0, 8, [[0, '#FFFFFF'], [.6, '#FFF3C4'], [1, '#B8A76A']]); g.beginPath(); g.arc(s ? 70 : 14, 78, 6.5, 0, 7); g.fill(); }
    g.fillStyle = '#3A3A3E'; tour_rr(g, 2, 87, 80, 10, 4); g.fill(); if (!bahn) { g.fillStyle = '#FFFFFF'; tour_rr(g, 32, 88.5, 20, 6, 1); g.fill(); }
  }, 3);
}
function tour_lasterSeite(farbe, schrift, dunkel){
  return tour_leinwand(300, 104, (g) => {
    g.fillStyle = tour_lin(g, 0, 0, 0, 88, [[0, tour_hell(farbe, .25)], [.15, farbe], [1, tour_hell(farbe, -.22)]]); g.fillRect(56, 0, 244, 88);
    g.fillStyle = tour_hell(farbe, -.12); g.fillRect(0, 6, 52, 82); g.fillStyle = '#4E7C9E'; tour_rr(g, 12, 14, 30, 28, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(16, 18, 5, 18);
    g.strokeStyle = 'rgba(40,20,5,.14)'; g.lineWidth = 1; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(66 + k * 20, 3); g.lineTo(66 + k * 20, 86); g.stroke(); }
    g.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = dunkel; g.fillText(schrift, 178, 42); g.fillStyle = dunkel; g.fillRect(96, 64, 164, 4);
    g.fillStyle = '#2B2B2E'; g.fillRect(0, 86, 300, 6); g.fillStyle = '#161618'; for (const px of [28, 214, 250, 284]) { g.beginPath(); g.arc(px, 92, 12, 0, 7); g.fill(); } g.fillStyle = '#8A8A90'; for (const px of [28, 214, 250, 284]) { g.beginPath(); g.arc(px, 92, 5, 0, 7); g.fill(); }
  });
}
function tour_bahnSeite(){
  return tour_leinwand(520, 104, (g) => {
    g.fillStyle = tour_lin(g, 0, 0, 0, 98, [[0, '#E8584A'], [.12, '#D23A2E'], [1, '#9E2218']]); g.fillRect(0, 0, 520, 96); g.fillStyle = '#FBF6EA'; g.fillRect(0, 54, 520, 14);
    for (let k = 0; k < 12; k++) { const px = 10 + k * 43, tuer = k % 4 === 1; g.fillStyle = tour_lin(g, 0, 14, 0, tuer ? 90 : 50, [[0, '#CFE7F4'], [.5, '#6E9AB8'], [1, '#35566E']]); tour_rr(g, px, 14, 34, tuer ? 78 : 36, 4); g.fill(); if (tuer) { g.fillStyle = '#7A1A12'; g.fillRect(px + 16, 14, 2, 78); } g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(px + 4, 18, 5, 26); }
    g.fillStyle = '#2B2B2E'; g.fillRect(0, 94, 520, 10); g.fillStyle = 'rgba(20,10,5,.6)'; for (const px of [172, 346]) g.fillRect(px, 0, 5, 96);
  });
}
/** Absperrung zum Drüberspringen */
function tour_bauBild(){
  return tour_leinwand(88, 42, (g) => {
    for (const px of [10, 72]) { g.fillStyle = '#5A5F66'; g.fillRect(px, 8, 6, 32); g.fillStyle = '#2E3236'; tour_rr(g, px - 6, 37, 18, 5, 2); g.fill(); }
    for (const [py, h] of [[4, 14], [23, 10]]) { g.save(); tour_rr(g, 2, py, 84, h, 3); g.clip(); g.fillStyle = '#FFFDF6'; g.fillRect(0, py, 88, h); g.fillStyle = '#D9372A'; for (let k = -1; k < 6; k++) { g.beginPath(); g.moveTo(k * 18, py + h); g.lineTo(k * 18 + 9, py + h); g.lineTo(k * 18 + 9 + h, py); g.lineTo(k * 18 + h, py); g.fill(); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, py, 88, 2.4); g.fillStyle = 'rgba(40,10,0,.2)'; g.fillRect(0, py + h - 2, 88, 2); g.restore(); }
    for (const px of [13, 75]) { g.fillStyle = tour_rad(g, px, 3.5, 0, 5, [[0, '#FFF6C0'], [.6, '#FFB020'], [1, '#C86A00']]); g.beginPath(); g.arc(px, 4, 4, 0, 7); g.fill(); }
  }, 3);
}
/** Hohe Schranke zum Drunterducken */
function tour_schrankeBild(){
  return tour_leinwand(96, 112, (g) => {
    for (const px of [3, 87]) { g.fillStyle = tour_lin(g, px, 0, px + 6, 0, [[0, '#6E7984'], [.4, '#E4EAF0'], [1, '#5E6974']]); g.fillRect(px, 10, 6, 102); }
    g.save(); tour_rr(g, 0, 14, 96, 50, 5); g.clip(); g.fillStyle = '#FFC72C'; g.fillRect(0, 14, 96, 50); g.fillStyle = '#2B2320'; for (let k = -1; k < 8; k++) for (const [py, h] of [[14, 8], [56, 8]]) { g.beginPath(); g.moveTo(k * 16, py + h); g.lineTo(k * 16 + 8, py + h); g.lineTo(k * 16 + 16, py); g.lineTo(k * 16 + 8, py); g.fill(); } g.restore();
    g.fillStyle = '#FFFBF0'; tour_rr(g, 16, 25, 64, 28, 5); g.fill(); g.strokeStyle = '#D9372A'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(36, 34); g.lineTo(48, 45); g.lineTo(60, 34); g.stroke();
    g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(2, 64, 92, 3);
  }, 3);
}
function tour_kornBild(){
  return tour_leinwand(28, 34, (g) => { g.translate(14, 17); g.rotate(.25); g.beginPath(); g.ellipse(0, 0, 9, 14, 0, 0, 7); g.fillStyle = tour_lin(g, -9, -12, 9, 12, [[0, '#FFF3B8'], [.45, '#FFC72C'], [1, '#C98200']]); g.fill(); g.strokeStyle = '#8C5A00'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = 'rgba(140,85,0,.65)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(2.5, 0, 0, 10); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-3.4, -5, 1.8, 4, .2, 0, 7); g.fill(); }, 3);
}
/** Kiste voll Brot */
function tour_kisteBild(){
  const alt = document.createElement('canvas'); alt.width = 156; alt.height = 144; alt.b = 52; alt.h = 48;
  const g = alt.getContext('2d'); g.scale(3, 3);
  for (const [bx, w, r] of [[14, 9, -.5], [24, 9, -.1], [36, 9, .4]]) { g.save(); g.translate(bx, 15); g.rotate(r); g.fillStyle = tour_lin(g, -5, 0, 5, 0, [[0, '#E9B56A'], [.5, '#C98038'], [1, '#8A5220']]); tour_rr(g, -w / 2, -14, w, 30, 5); g.fill(); g.strokeStyle = 'rgba(255,230,180,.8)'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-2.5, -8 + k * 7); g.lineTo(2.5, -11 + k * 7); g.stroke(); } g.restore(); }
  g.fillStyle = tour_lin(g, 0, 20, 0, 47, [[0, '#D9A566'], [1, '#8E5A2C']]); tour_rr(g, 2, 20, 48, 27, 4); g.fill(); g.fillStyle = 'rgba(50,25,8,.4)'; g.fillRect(2, 29, 48, 1.8); g.fillRect(2, 38, 48, 1.8); g.fillStyle = '#FFC72C'; tour_rr(g, 17, 26, 18, 12, 3); g.fill(); g.fillStyle = '#4B2A14'; g.font = '800 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 26, 32.6); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(4, 21, 44, 1.6);
  return alt;
}

// ── Hauswände ──
function tour_hausTex(ort, i){
  const h = 270 + (i * 37) % 60, b = 250;
  return tour_leinwand(b, h, (g) => {
    const wand = ort === 'altstadt' ? ['#F3E3C1', '#E7B98E', '#EAD9B8', '#C9704E', '#F0E9DA'][i % 5] : ['#E9DFCF', '#C8D4DA', '#EBC9A2', '#D9CBB8', '#B9C7B2'][i % 5];
    g.fillStyle = tour_lin(g, 0, 34, 0, h, [[0, tour_hell(wand, .12)], [1, tour_hell(wand, -.14)]]); g.fillRect(0, 34, b, h - 34);
    // Dach
    const dach = ['#A84B34', '#5E6470', '#8E4431', '#B5603E'][i % 4]; g.fillStyle = tour_lin(g, 0, 0, 0, 40, [[0, tour_hell(dach, .2)], [1, tour_hell(dach, -.2)]]); g.fillRect(0, 0, b, 38);
    g.fillStyle = 'rgba(40,15,5,.2)'; for (let r = 0; r < 6; r++) for (let k = 0; k < 22; k++) g.fillRect(k * 12 + (r % 2) * 6, r * 6.4 + 4, 10, 1.4);
    g.fillStyle = '#FFFBF0'; g.fillRect(0, 37, b, 5); g.fillStyle = 'rgba(40,20,5,.25)'; g.fillRect(0, 42, b, 5);
    if (i % 5 === 3) { g.fillStyle = 'rgba(80,30,15,.25)'; for (let r = 0; r < 40; r++) for (let k = 0; k < 14; k++) g.fillRect(k * 18 + (r % 2) * 9, 48 + r * 7, 16, .9); }
    const fenster = (fx, fy, w, hh) => {
      g.fillStyle = '#FFFFFF'; tour_rr(g, fx - 3, fy - 3, w + 6, hh + 6, 2); g.fill(); g.fillStyle = tour_lin(g, fx, fy, fx + w, fy + hh, [[0, '#A9CFE4'], [.5, '#5E86A2'], [1, '#3A5C76']]); g.fillRect(fx, fy, w, hh); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(fx + 3, fy + hh); g.lineTo(fx + w * .5, fy); g.lineTo(fx + w * .75, fy); g.lineTo(fx + w * .25, fy + hh); g.fill();
      g.fillStyle = '#FFFFFF'; g.fillRect(fx + w / 2 - 1.2, fy, 2.4, hh); g.fillRect(fx, fy + hh * .42, w, 2.2); g.fillStyle = 'rgba(40,20,5,.22)'; g.fillRect(fx - 4, fy + hh + 3, w + 8, 3);
    };
    const reihen = Math.floor((h - 140) / 66);
    for (let r = 0; r < reihen; r++) for (let k = 0; k < 4; k++) {
      const fx = 18 + k * 60, fy = 56 + r * 66;
      if (ort === 'altstadt') { const l = ['#4F7A5E', '#8E4431', '#3E6E8E'][i % 3]; g.fillStyle = l; g.fillRect(fx - 11, fy - 3, 8, 46); g.fillRect(fx + 33, fy - 3, 8, 46); }
      fenster(fx, fy, 30, 40);
      if ((k + r + i) % 3 === 0) { g.fillStyle = '#7A4022'; tour_rr(g, fx - 4, fy + 42, 38, 8, 2); g.fill(); for (let q = 0; q < 7; q++) { g.fillStyle = q % 2 ? '#3F8F4E' : ['#E0574A', '#FFC72C', '#E88AB0'][i % 3]; g.beginPath(); g.arc(fx - 1 + q * 5.4, fy + 40, 4, 0, 7); g.fill(); } }
    }
    if (ort === 'altstadt' && i % 5 !== 3) { // Fachwerk
      g.strokeStyle = '#5E3A20'; g.lineWidth = 6; g.beginPath(); for (let r = 0; r <= reihen; r++) { g.moveTo(0, 48 + r * 66); g.lineTo(b, 48 + r * 66); } for (let k = 0; k <= 4; k++) { g.moveTo(3 + k * 61, 48); g.lineTo(3 + k * 61, 48 + reihen * 66); } g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(4, 48 + 66); g.lineTo(24, 52); g.moveTo(246, 48 + 66); g.lineTo(226, 52); g.stroke();
    }
    // Erdgeschoss
    const ey = h - 88;
    if (ort === 'altstadt') { g.fillStyle = '#6A4022'; tour_rr(g, 104, ey + 14, 42, 74, 18); g.fill(); g.fillStyle = '#8E5A2C'; tour_rr(g, 109, ey + 20, 15, 62, 6); g.fill(); tour_rr(g, 126, ey + 20, 15, 62, 6); g.fill(); g.fillStyle = '#FFC72C'; g.beginPath(); g.arc(124, ey + 54, 2.4, 0, 7); g.fill(); fenster(28, ey + 18, 46, 42); fenster(178, ey + 18, 46, 42); g.fillStyle = 'rgba(110,90,70,.55)'; g.fillRect(0, h - 14, b, 14); }
    else {
      const f = ['#D0453A', '#3E76B0', '#3F8F4E', '#8C4A8A', '#E08A2E'][i % 5], name = ['Blumen', 'Bücher', 'Obst & Co', 'Schuhe', 'Spielzeug'][i % 5];
      g.fillStyle = '#3A2A1E'; g.fillRect(8, ey - 4, b - 16, 92); g.fillStyle = tour_lin(g, 0, ey + 20, 0, h, [[0, '#FFF1C8'], [1, '#E9BE80']]); g.fillRect(14, ey + 24, 146, 56); g.fillStyle = tour_lin(g, 0, ey + 20, 0, h, [[0, '#BFD9EA'], [1, '#7FA0B8']]); g.fillRect(172, ey + 24, 58, 64);
      for (let k = 0; k < 9; k++) { g.fillStyle = [f, '#FFC72C', '#7DBE6E', '#FFFDF6'][k % 4]; tour_rr(g, 20 + k * 15, ey + 58 - (k * 7) % 14, 11, 22 + (k * 7) % 14, 3); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(30, ey + 80); g.lineTo(62, ey + 24); g.lineTo(78, ey + 24); g.lineTo(46, ey + 80); g.fill();
      g.fillStyle = tour_hell(f, -.2); g.fillRect(8, ey - 26, b - 16, 24); g.fillStyle = '#FFFDF6'; g.font = '800 19px "Fraunces", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, b / 2, ey - 13);
      for (let k = 0; k < 13; k++) { g.fillStyle = k % 2 ? '#FFFDF6' : f; g.fillRect(8 + k * 18, ey, 18, 20); g.beginPath(); g.arc(17 + k * 18, ey + 20, 9, 0, Math.PI); g.fill(); }
      g.fillStyle = 'rgba(60,20,0,.18)'; g.fillRect(8, ey, b - 16, 6);
    }
  }, 1.6);
}
/** Unsere Filiale */
function tour_filialeTex(){
  return tour_leinwand(330, 210, (g) => {
    g.fillStyle = tour_lin(g, 0, 0, 0, 210, [[0, '#FFF6E0'], [1, '#EBD5A8']]); g.fillRect(0, 10, 330, 200); g.fillStyle = '#C98A00'; g.fillRect(0, 6, 330, 8);
    g.fillStyle = '#4B2A14'; tour_rr(g, 30, 24, 270, 46, 10); g.fill(); g.strokeStyle = '#FFC72C'; g.lineWidth = 3; tour_rr(g, 34, 28, 262, 38, 7); g.stroke(); g.fillStyle = '#FFC72C'; g.font = '800 30px "Fraunces", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Bäckerei Hinkel', 165, 48);
    g.fillStyle = '#4B2A14'; g.fillRect(14, 104, 196, 100); g.fillStyle = tour_lin(g, 0, 108, 0, 200, [[0, '#FFF0C0'], [1, '#F0BE74']]); g.fillRect(20, 110, 184, 88); g.fillStyle = '#B98450'; g.fillRect(20, 142, 184, 5); g.fillRect(20, 184, 184, 14);
    for (let k = 0; k < 7; k++) for (const [y, o] of [[136, 0], [178, 1]]) { g.fillStyle = tour_rad(g, 34 + k * 26, y, 1, 13, [[0, '#F0BE78'], [.6, '#C27F36'], [1, '#8A5223']], 30 + k * 26, y - 5); g.beginPath(); g.ellipse(34 + k * 26, y, o ? 11 : 12, o ? 7 : 8, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,230,180,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(28 + k * 26, y + 1); g.lineTo(40 + k * 26, y - 2); g.stroke(); }
    g.fillStyle = '#4B2A14'; g.fillRect(226, 104, 84, 106); g.fillStyle = '#FFE9B4'; g.fillRect(233, 111, 70, 99); g.fillStyle = '#C98A00'; g.fillRect(292, 156, 4, 20);
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#FFFDF6' : '#FFC72C'; g.fillRect(5 + k * 20, 78, 20, 24); g.beginPath(); g.arc(15 + k * 20, 102, 10, 0, Math.PI); g.fill(); } g.fillStyle = 'rgba(120,70,0,.2)'; g.fillRect(5, 78, 320, 6);
  });
}
function tour_heckeTex(){ return tour_leinwand(250, 64, (g) => { for (let r = 0; r < 5; r++) for (let k = 0; k < 24; k++) { const a = tour_zf(r * 31 + k); g.fillStyle = tour_rad(g, k * 11 + (r % 2) * 5, 18 + r * 11, 1, 12, [[0, a > .5 ? '#7FC062' : '#66AC50'], [1, r > 2 ? '#2F6A30' : '#3F8440']]); g.beginPath(); g.arc(k * 11 + (r % 2) * 5, 18 + r * 11, 11, 0, 7); g.fill(); if (a > .9) { g.fillStyle = '#FFE9F0'; g.beginPath(); g.arc(k * 11 + 3, 14 + r * 11, 2.4, 0, 7); g.fill(); } } }); }
function tour_gelaenderTex(){ return tour_leinwand(250, 64, (g) => { g.fillStyle = '#3F6E5E'; for (let k = 0; k < 16; k++) g.fillRect(4 + k * 16, 12, 3.4, 48); g.fillStyle = tour_lin(g, 0, 6, 0, 16, [[0, '#7FB09E'], [1, '#2F5648']]); g.fillRect(0, 6, 250, 8); g.fillRect(0, 34, 250, 4); g.fillStyle = '#C9C2B4'; g.fillRect(0, 56, 250, 8); for (const px of [0, 124]) { g.fillStyle = '#2F5648'; g.fillRect(px, 2, 9, 62); } }); }

// ── Dinge am Straßenrand ──
function tour_baumBild(){
  return tour_leinwand(130, 190, (g) => {
    g.fillStyle = tour_lin(g, 58, 0, 74, 0, [[0, '#5A3A20'], [.4, '#8E6236'], [1, '#4A2E18']]); g.beginPath(); g.moveTo(58, 190); g.quadraticCurveTo(62, 130, 60, 96); g.lineTo(71, 96); g.quadraticCurveTo(69, 130, 75, 190); g.fill();
    for (const [a, b, r] of [[65, 66, 42], [34, 82, 28], [96, 80, 29], [44, 42, 30], [86, 40, 30], [65, 28, 26], [65, 100, 26]]) { g.fillStyle = tour_rad(g, a, b, 2, r, [[0, '#9AD268'], [.55, '#559F41'], [1, '#2F6E2E']], a - r * .4, b - r * .5); g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,210,.25)'; for (let k = 0; k < 26; k++) { g.beginPath(); g.arc(24 + tour_zf(k) * 60, 14 + tour_zf(k + 50) * 70, 2.6, 0, 7); g.fill(); }
  });
}
function tour_lampeBild(){
  return tour_leinwand(60, 200, (g) => {
    g.fillStyle = tour_lin(g, 26, 0, 34, 0, [[0, '#24282C'], [.4, '#6A7278'], [1, '#1E2226']]); g.fillRect(27.5, 40, 5, 160); tour_rr(g, 22, 186, 16, 14, 3); g.fill();
    g.fillStyle = '#2B3035'; g.beginPath(); g.moveTo(14, 14); g.lineTo(46, 14); g.lineTo(39, 44); g.lineTo(21, 44); g.closePath(); g.fill(); g.fillStyle = tour_rad(g, 30, 28, 1, 16, [[0, '#FFFBE0'], [1, '#FFD98A']]); g.beginPath(); g.moveTo(18, 17); g.lineTo(42, 17); g.lineTo(37, 41); g.lineTo(23, 41); g.closePath(); g.fill(); g.fillStyle = '#2B3035'; g.beginPath(); g.moveTo(10, 15); g.lineTo(30, 1); g.lineTo(50, 15); g.closePath(); g.fill();
  });
}
/** Winkende Kunden (3 verschiedene) */
function tour_kundeBild(i, arm){
  return tour_leinwand(48, 96, (g) => {
    const haut = ['#F2C9A4', '#C98E62', '#8E5A3A'][i], hemd = ['#D0453A', '#3E76B0', '#3F8F4E'][i], haar = ['#6A4022', '#2B2320', '#1E1814'][i];
    g.fillStyle = 'rgba(30,20,10,.25)'; g.beginPath(); g.ellipse(24, 93, 15, 3, 0, 0, 7); g.fill();
    g.fillStyle = '#3A4658'; tour_rr(g, 15, 62, 8, 30, 3); g.fill(); tour_rr(g, 25, 62, 8, 30, 3); g.fill();
    g.strokeStyle = haut; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(33, 42); g.lineTo(arm ? 44 : 40, arm ? 20 : 14); g.moveTo(15, 42); g.lineTo(9, 60); g.stroke();
    g.fillStyle = tour_lin(g, 12, 0, 36, 0, [[0, tour_hell(hemd, .2)], [1, tour_hell(hemd, -.2)]]); tour_rr(g, 12, 36, 24, 32, 8); g.fill();
    g.fillStyle = haut; g.beginPath(); g.arc(24, 23, 11, 0, 7); g.fill(); g.fillStyle = haar; g.beginPath(); g.arc(24, 20, 11.5, Math.PI, 0); g.quadraticCurveTo(34, 14, 24, 14); g.quadraticCurveTo(13, 14, 12.5, 20); g.fill();
    g.fillStyle = '#2B1A10'; g.beginPath(); g.arc(20, 24, 1.5, 0, 7); g.arc(28, 24, 1.5, 0, 7); g.fill(); g.strokeStyle = '#8A3A2A'; g.lineWidth = 1.6; g.beginPath(); g.arc(24, 26, 4, .3, 2.8); g.stroke();
    g.fillStyle = '#E6CFA0'; tour_rr(g, 3, 58, 12, 16, 2); g.fill(); g.fillStyle = '#C27F36'; tour_rr(g, 6, 48, 4, 13, 2); g.fill();
  });
}
/** Stadt am Horizont: Dächer, Kirchturm, Fernsehturm */
function tour_skylineBild(){
  return tour_leinwand(720, 90, (g) => {
    for (const [f, off, hh] of [['#A9BFCC', 0, 44], ['#8CA5B4', 40, 28]]) { g.fillStyle = f; for (let k = 0; k < 40; k++) { const w = 18 + tour_zf(k + off) * 16, h = hh * (.45 + tour_zf(k * 3 + off) * .6), px = k * 18.4; g.fillRect(px, 90 - h, w, h); if (tour_zf(k + off + 9) > .6) { g.beginPath(); g.moveTo(px, 90 - h); g.lineTo(px + w / 2, 90 - h - 10); g.lineTo(px + w, 90 - h); g.fill(); } } }
    g.fillStyle = '#7F9AAA'; g.fillRect(196, 12, 5, 78); g.beginPath(); g.ellipse(198.5, 30, 11, 7, 0, 0, 7); g.fill(); g.fillRect(197.6, 0, 1.8, 16);
    g.fillRect(500, 34, 16, 56); g.beginPath(); g.moveTo(498, 35); g.lineTo(508, 6); g.lineTo(518, 35); g.fill();
  });
}
function tour_wagenBilder(){ const G = tour_garage(); return { wagenKey: G.w + G.l, wagen: tour_wagenHinten(G), wagenK: tour_korpus(72, 76, G.l === 'gelb' ? '#F4B400' : G.f, G.w === 'oldie' ? 20 : 9) }; }
function tour_lochBild(){ return tour_leinwand(90, 34, (g) => { const oval = (r, f) => { g.fillStyle = f; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2, q = r * (.86 + tour_zf(k % 16 + 3) * .2); g.lineTo(45 + Math.cos(a) * 43 * q, 17 + Math.sin(a) * 15 * q); } g.fill(); }; oval(1, '#8D9097'); oval(.86, '#3A3532'); oval(.6, '#1E1A18'); g.fillStyle = 'rgba(200,200,205,.7)'; for (let k = 0; k < 7; k++) g.fillRect(8 + tour_zf(k) * 70, 4 + tour_zf(k + 9) * 25, 4, 2.4); }, 2); }
function tour_alleBilder(){
  const f = ['#3E6FB5', '#C2453A', '#3F9A63', '#7C5CB8', '#E08A2E', '#D8D2C6'];
  return {
    ...tour_wagenBilder(), loch: tour_lochBild(), turm: tour_turmBild(), autos: f.map(tour_autoVorn), autosK: f.map((q) => tour_leinwand(76, 56, (g) => { g.fillStyle = tour_lin(g, 0, 2, 0, 48, [[0, tour_hell(q, .4)], [.2, tour_hell(q, .1)], [1, tour_hell(q, -.45)]]); g.beginPath(); g.moveTo(18, 24); g.lineTo(23, 6); g.quadraticCurveTo(38, 2, 53, 6); g.lineTo(58, 24); g.closePath(); g.fill(); tour_rr(g, 5, 22, 66, 26, 7); g.fill(); })),
    bahnV: tour_grossVorn('bahn'), bahnS: tour_bahnSeite(), lasterV: [tour_grossVorn('hell'), tour_grossVorn('blau')], lasterS: [tour_lasterSeite('#EFE7D6', 'MEHL', '#A43A26'), tour_lasterSeite('#3E76B0', 'MÜHLE', '#FFF6E0')],
    bau: tour_bauBild(), schranke: tour_schrankeBild(), korn: tour_kornBild(), kiste: tour_kisteBild(),
    haus: { altstadt: [0, 1, 2, 3, 4].map((i) => tour_hausTex('altstadt', i)), laden: [0, 1, 2, 3, 4].map((i) => tour_hausTex('laden', i)), ...Object.fromEntries(['koe', 'hafen', 'oberkassel'].map((o) => [o, [0, 1, 2, 3, 4].map((i) => tour_hausNeu(o, i))])) }, filiale: tour_filialeTex(), hecke: tour_heckeTex(), gelaender: tour_gelaenderTex(),
    baum: tour_baumBild(), lampe: tour_lampeBild(), kunden: [0, 1, 2].map((i) => [tour_kundeBild(i, 0), tour_kundeBild(i, 1)]), skyline: tour_skylineBild(),
  };
}

// ═══ Szene ═══
function tour_himmel(hm, b, t){
  const y = tour_P(0, 0, TOUR_CAM.weit)[1] + 1, d = hm.dunkel, m = hm.morgen, n = Math.max(hm.regen, hm.schnee);
  x.fillStyle = linear(0, 0, 0, y, [[0, '#5FB0EA'], [.6, '#A9DAF4'], [1, '#EAF6F6']]); x.fillRect(0, -OBEN, W, y + 2 + OBEN);
  if (m > .01) { x.globalAlpha = m; x.fillStyle = linear(0, 0, 0, y, [[0, '#7FA8D8'], [.55, '#FFC9A0'], [1, '#FFE9B8']]); x.fillRect(0, -OBEN, W, y + 2 + OBEN); x.globalAlpha = 1; }
  if (n > .01) { x.globalAlpha = n * .85; x.fillStyle = linear(0, 0, 0, y, [[0, '#8C9CAC'], [1, '#CBD5DC']]); x.fillRect(0, -OBEN, W, y + 2 + OBEN); x.globalAlpha = 1; }
  if (d > .01) { x.globalAlpha = d; x.fillStyle = linear(0, 0, 0, y, [[0, '#232B5E'], [.55, '#7A5290'], [1, '#F2A070']]); x.fillRect(0, -OBEN, W, y + 2 + OBEN); x.globalAlpha = 1; }
  // Sonne
  if (n < .5) { const sx = 250 - TOUR_CAM.bogen * 2, sy = 54 + d * 50 + m * 30; x.fillStyle = radial(sx, sy, 2, 60, [[0, `rgba(255,250,215,${1 - n})`], [.22, `rgba(255,240,170,${.9 - n * .8})`], [.3, 'rgba(255,235,160,.25)'], [1, 'rgba(255,235,160,0)']]); x.fillRect(sx - 60, sy - 60, 120, 120); }
  x.fillStyle = `rgba(255,255,255,${.75 - d * .4})`;
  for (let k = 0; k < 4; k++) { const cx = ((k * 130 + t * 3 - TOUR_CAM.bogen * 1.5) % 480 + 480) % 480 - 60, cy = 30 + (k * 23) % 50, s = .6 + (k % 3) * .2; x.beginPath(); for (const [a, c, r] of [[0, 0, 15], [15, -6, 13], [30, 0, 13], [-13, 3, 10]]) { x.moveTo(cx + a * s + r * s, cy + c * s); x.arc(cx + a * s, cy + c * s, r * s, 0, 7); } x.fill(); }
  const o = ((TOUR_CAM.bogen * 4) % 720 + 720) % 720; x.globalAlpha = .9 - d * .25; x.drawImage(b.skyline, -o * .5, y - 60, 720, 62); x.globalAlpha = 1;
}
const TOUR_BODEN = { altstadt: ['#CFC2AC', '#C6B8A1'], laden: ['#CFC6B8', '#C5BBAB'], park: ['#8CC468', '#7FB85C'], bruecke: ['#5C9CC4', '#5594BC'], rheinufer: ['#CFC6B8', '#C5BBAB'], hafen: ['#BFC3C4', '#B4B9BB'], koe: ['#D6CCBA', '#CCC1AE'], oberkassel: ['#CFCBB6', '#C4C1AA'] };
/** Boden: Rasen/Wasser/Gehweg, Fahrbahn, Linien, Schienen */
function tour_boden(spiel, hm, t){
  const weg = spiel.weg || 0, zs = []; for (let z = -170; z < TOUR_CAM.weit; z += Math.max(34, (z + 260) * .16)) zs.push(z); zs.push(TOUR_CAM.weit);
  const pt = zs.map((z) => tour_P(0, 0, z)), X = (wx, i) => pt[i][0] + wx * pt[i][2] - 0, streif = 150;
  const band = (a, b, za, zb) => { const p = tour_P(0, 0, za), q = tour_P(0, 0, zb); x.beginPath(); x.moveTo(p[0] + a * p[2], p[1]); x.lineTo(p[0] + b * p[2], p[1]); x.lineTo(q[0] + b * q[2], q[1]); x.lineTo(q[0] + a * q[2], q[1]); x.closePath(); x.fill(); };
  // Grundfläche je Streifen (Ort kann mittendrin wechseln)
  for (let k = Math.floor((weg + TOUR_CAM.weit) / streif); k * streif > weg - 330; k--) {
    const za = Math.max(-175, k * streif - weg), zb = Math.min(TOUR_CAM.weit, (k + 1) * streif - weg); if (zb <= za) continue;
    const ya = tour_P(0, 0, za)[1], yb = tour_P(0, 0, zb)[1], f = TOUR_BODEN[spiel.ortBei(k * streif + 10)] || TOUR_BODEN.altstadt;
    x.fillStyle = f[k & 1]; x.fillRect(0, yb - .5, W, ya - yb + 1.5); const o = spiel.ortBei(k * streif + 10); if (o !== 'bruecke') for (const s of [-1, 1]) if (tour_nass(o, s)) { const mx = tour_P(0, 0, (za + zb) / 2)[0]; x.fillStyle = TOUR_BODEN.bruecke[k & 1]; if (s < 0) x.fillRect(0, yb - .5, Math.max(0, mx), ya - yb + 1.5); else x.fillRect(mx, yb - .5, Math.max(0, W - mx), ya - yb + 1.5); }
  }
  // Wasser glitzert
  if (tour_nass(spiel.ortBei(weg + 700), -1) || tour_nass(spiel.ortBei(weg + 700), 1)) { x.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 40; k++) { const z = 200 + tour_zf(k) * 2000, s = k % 2 ? 1 : -1, p = tour_P(s * (260 + tour_zf(k + 60) * 900), -60, z); if (!tour_nass(spiel.ortBei(weg + z), s)) continue; const g = Math.sin(t * 3 + k) * .5 + .5; x.fillRect(p[0], p[1], 16 * p[2] * 2 * g, 2 * p[2] + .6); } }
  // Gehweg und Fahrbahn als Vielecke
  const form = (a, b) => { x.beginPath(); for (let i = 0; i < zs.length; i++) x.lineTo(X(a, i), pt[i][1]); for (let i = zs.length - 1; i >= 0; i--) x.lineTo(X(b, i), pt[i][1]); x.closePath(); x.fill(); };
  x.fillStyle = '#DDD2BE'; form(-214, 214);
  x.strokeStyle = 'rgba(110,90,60,.25)'; x.lineWidth = 1; x.beginPath(); for (let k = Math.ceil((weg - 160) / 60); k * 60 < weg + 1300; k++) { const p = tour_P(0, 0, k * 60 - weg); for (const s of [-1, 1]) { x.moveTo(p[0] + s * 152 * p[2], p[1]); x.lineTo(p[0] + s * 214 * p[2], p[1]); } } x.stroke();
  x.fillStyle = '#F4EEE2'; form(-152, 152); x.fillStyle = 'rgba(70,50,30,.4)'; form(-146, 146);
  x.fillStyle = linear(0, TOUR_CAM.hor, 0, H, [[0, '#7F838A'], [.3, '#63666E'], [1, '#50525A']]); form(-143, 143);
  // Asphalt-Streifen, damit man die Geschwindigkeit spürt
  x.fillStyle = 'rgba(255,255,255,.045)'; for (let k = Math.floor((weg + 1800) / 90); k * 90 > weg - 260; k--) if (k & 1) band(-143, 143, Math.max(-170, k * 90 - weg), k * 90 + 90 - weg);
  // Straßenbahn-Schienen
  for (const s of [-1, 0, 1]) for (const o of [-24, 24]) { x.fillStyle = 'rgba(30,30,34,.4)'; form(s * TOUR_BAHN + o - 2.4, s * TOUR_BAHN + o + 2.4); x.fillStyle = 'rgba(205,215,225,.38)'; form(s * TOUR_BAHN + o - 1, s * TOUR_BAHN + o + 1); }
  // Randlinien, Mittelstriche
  x.fillStyle = 'rgba(250,247,238,.9)'; form(-138, -134); form(134, 138);
  for (let k = Math.floor((weg + 1900) / 120); k * 120 > weg - 260; k--) for (const m of [-46, 46]) { const za = Math.max(-170, k * 120 - weg), zb = k * 120 + 58 - weg; if (zb > za) band(m - 2.4, m + 2.4, za, zb); }
  if (hm.regen > .01) { x.fillStyle = `rgba(20,34,60,${.28 * hm.regen})`; form(-143, 143); x.fillStyle = linear(0, TOUR_CAM.hor, 0, H, [[0, `rgba(215,230,245,${.4 * hm.regen})`], [.35, 'rgba(215,230,245,0)']]); form(-143, 143); }
  if (hm.schnee > .01) { x.fillStyle = `rgba(248,251,255,${.85 * hm.schnee})`; form(-214, -140); form(140, 214); x.fillStyle = `rgba(240,246,252,${.25 * hm.schnee})`; form(-143, 143); }
}
/** Häuser, Hecken oder Geländer einer Zelle (250 lang) auf beiden Seiten */
function tour_zelle(spiel, b, k, z0, t){
  const ort = spiel.ortBei(k * 250 + 20), z1 = z0 + 250, nah = Math.abs(k * 250 + 125 - spiel.ziel) < 180 || Math.abs(k * 250 + 125 - (spiel.zielAlt ?? -9e9)) < 180;
  for (const s of [-1, 1]) {
    const wx = s * 216;
    if (s > 0 && nah) continue; // hier steht die Filiale
    const art = tour_seite(ort, s); if (art[1] === ':') {
      const hs = art.slice(2), tex = b.haus[hs][Math.floor(tour_zf(k * 7 + (s > 0 ? 3 : 0)) * 5) % 5];
      const p = tour_P(wx, 0, Math.max(-175, z0)), sm = p[2]; x.fillStyle = hs === 'altstadt' ? '#B99A74' : '#A9A193'; const top = p[1] - (tex.h - 34) * sm; if (z0 > -175) { x.fillRect(s > 0 ? p[0] : p[0] - 300 * sm, top, 300 * sm, (tex.h - 34) * sm); }
      tour_wand(tex, wx, tex.h, z0, z1);
    } else tour_wand(art === 'hecke' ? b.hecke : b.gelaender, wx, art === 'hecke' ? 58 : 54, z0, z1, 0, 5);
  }
}
function tour_randDinge(spiel, b, k, z0, t){
  const ort = spiel.ortBei(k * 250 + 20);
  for (const s of [-1, 1]) {
    const h = tour_zf(k * 13 + (s > 0 ? 5 : 1)), z = z0 + 40 + h * 60;
    if (ort === 'park') { tour_schildchen(b.baum, s * (268 + h * 60), 0, z + 60, 150, 219); if (h > .4) tour_schildchen(b.baum, s * (400 + h * 80), 0, z + 120, 170, 248); }
    if ((ort === 'rheinufer' && k % 14 === 3 || ort === 'hafen' && k % 18 === 5) && s > 0) tour_schildchen(b.turm, 640, 0, z, 260, 1000);
    if (ort === 'bruecke') { // Stahlbogen der Brücke
      if (k % 2 === 0) { const p = tour_P(s * 224, 0, z0 + 10), q = p[2]; x.fillStyle = linear(p[0] - 9 * q, 0, p[0] + 9 * q, 0, [[0, '#3F6E5E'], [.4, '#8FC0AE'], [1, '#2F5648']]); x.fillRect(p[0] - 9 * q, p[1] - 330 * q, 18 * q, 330 * q); if (s > 0) { const l = tour_P(-224, 0, z0 + 10); x.fillStyle = linear(0, p[1] - 336 * q, 0, p[1] - 308 * q, [[0, '#8FC0AE'], [1, '#2F5648']]); x.fillRect(l[0] - 9 * q, p[1] - 336 * q, p[0] - l[0] + 18 * q, 26 * q); } }
    }
    if ((k + (s > 0 ? 1 : 0)) % 2 === 0) tour_schildchen(b.lampe, s * 172, 0, z, 58, 193);
    else if (ort !== 'bruecke' && h > .45) tour_schildchen(b.kunden[Math.floor(h * 97) % 3][Math.floor(t * 4 + k) & 1], s * 186, 0, z + 30, 40, 80);
    else if (ort !== 'park' && ort !== 'bruecke') tour_schildchen(b.baum, s * 184, 0, z + 20, 74, 108);
  }
}
/** Tor über der Straße mit Banner: hier wird geliefert */
function tour_tor(z, name, b, t){
  if (z > -170) tour_wand(b.filiale, 216, 210, z - 165, z + 165);
  if (z < -200 || z > TOUR_CAM.weit) return;
  const [l, y, s] = tour_P(-168, 0, z), [r] = tour_P(168, 0, z);
  for (const px of [l, r]) { x.fillStyle = linear(px - 7 * s, 0, px + 7 * s, 0, [[0, '#C98A00'], [.4, '#FFE27A'], [1, '#9A6400']]); x.fillRect(px - 7 * s, y - 250 * s, 14 * s, 250 * s); }
  const oben = y - 262 * s, hh = 56 * s; x.fillStyle = linear(0, oben, 0, oben + hh, [[0, '#FFE070'], [1, '#EBA900']]); rr(l - 14 * s, oben, r - l + 28 * s, hh, 12 * s); x.fill(); x.strokeStyle = '#4B2A14'; x.lineWidth = 3 * s; x.stroke();
  if (s > .16) text(name, (l + r) / 2, oben + hh * .53, { gr: 30 * s, farbe: '#4B2A14', schrift: 'Fraunces', schat: false });
  const n = 10; for (let k = 0; k < n; k++) { x.fillStyle = ['#D0453A', '#FFFDF6', '#3F8F4E'][k % 3]; const px = lerp(l, r, (k + .5) / n), w = (r - l) / n; x.beginPath(); x.moveTo(px - w / 2, oben + hh); x.lineTo(px + w / 2, oben + hh); x.lineTo(px + Math.sin(t * 4 + k) * 2 * s, oben + hh + 26 * s); x.fill(); }
}
/** Hindernisse und Laster */
function tour_ding(d, z, b, t, weg){
  const wx = (d.s - 1) * TOUR_BAHN, an = tour_nebel(z), r = d.raus; if (an <= 0) return;
  x.globalAlpha = an * (r ? Math.max(0, 1 - r.t * 1.5) : 1); const wy = r ? 420 * r.t - 300 * r.t * r.t : 0, qx = wx + (r ? r.vx * r.t : 0);
  if (d.art === 'auto') { if (!r) tour_boxSchatten(wx, 72, z, z + d.lang); tour_koerper(b.autosK[d.bild % 6], b.autos[d.bild % 6], qx, wy, z, d.lang, 80, 59, z < 120 ? 34 : z < 420 ? 18 : 6, r ? { rot: r.t * 5, sy: 1 } : {}); }
  else if (d.art === 'bau') tour_schildchen(b.bau, qx, wy, z, 90, 43, r ? { rot: r.t * 6, sy: 1 } : null);
  else if (d.art === 'schranke') tour_schildchen(b.schranke, qx, wy, z, 96, 112, r ? { rot: r.t * 4, sy: 1 } : null);
  else if (d.art === 'laster' || d.art === 'bahn') {
    const vorn = d.art === 'bahn' ? b.bahnV : b.lasterV[d.bild % 2], seite = d.art === 'bahn' ? b.bahnS : b.lasterS[d.bild % 2], z1 = z + d.lang, w = 80, C = TOUR_CAM;
    if (!r) tour_boxSchatten(wx, w, z, z1);
    const zn = Math.max(z, -C.D * .7);
    if (z1 > zn) {
      // Dach
      const f = d.art === 'bahn' ? ['#F0EBDF', '#CFC8B8'] : d.bild % 2 ? ['#6FA0D0', '#4F86BC'] : ['#FFFBF0', '#E2D8C2'], n = 6;
      for (let i = n - 1; i >= 0; i--) { const za = zn + (z1 - zn) * i / n, zb = zn + (z1 - zn) * (i + 1) / n, p = tour_P(qx, wy + d.h, za), q = tour_P(qx, wy + d.h, zb); x.fillStyle = f[(i + Math.floor(d.z / 100)) & 1]; x.beginPath(); x.moveTo(p[0] - w / 2 * p[2], p[1]); x.lineTo(p[0] + w / 2 * p[2], p[1]); x.lineTo(q[0] + w / 2 * q[2], q[1]); x.lineTo(q[0] - w / 2 * q[2], q[1]); x.closePath(); x.fill(); }
      for (const s of [-1, 1]) { const p = tour_P(qx + s * 36, wy + d.h, zn), q = tour_P(qx + s * 36, wy + d.h, z1); x.strokeStyle = 'rgba(90,70,45,.45)'; x.lineWidth = Math.max(.6, 2 * p[2]); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
      if (qx - w / 2 > C.x) tour_wandMit(seite, qx - w / 2, d.h, z, z1, wy); else if (qx + w / 2 < C.x) tour_wandMit(seite, qx + w / 2, d.h, z, z1, wy);
      if (z > -C.D * .7) tour_schildchen(vorn, qx, wy, z, w + 4, d.h + 3);
    }
    if (d.rampe && !r) { // Rampe aus Holz
      const za = Math.max(-170, z - d.rampe), n = 7; if (z > za) for (let i = n - 1; i >= 0; i--) { const a = za + (z - za) * i / n, c1 = za + (z - za) * (i + 1) / n, h = (q) => d.h * klemm((q - (z - d.rampe)) / d.rampe, 0, 1), p = tour_P(qx, h(a), a), q = tour_P(qx, h(c1), c1); x.fillStyle = i & 1 ? '#D2A066' : '#C08A50'; x.beginPath(); x.moveTo(p[0] - 36 * p[2], p[1]); x.lineTo(p[0] + 36 * p[2], p[1]); x.lineTo(q[0] + 36 * q[2], q[1]); x.lineTo(q[0] - 36 * q[2], q[1]); x.closePath(); x.fill(); x.strokeStyle = 'rgba(70,40,15,.35)'; x.lineWidth = Math.max(.5, 1.6 * p[2]); x.stroke(); if (i % 2 === 0) { const m = tour_P(qx, h((a + c1) / 2), (a + c1) / 2); x.strokeStyle = '#FFF3C4'; x.lineWidth = Math.max(1, 5 * m[2]); x.beginPath(); x.moveTo(m[0] - 16 * m[2], m[1] + 7 * m[2]); x.lineTo(m[0], m[1] - 4 * m[2]); x.lineTo(m[0] + 16 * m[2], m[1] + 7 * m[2]); x.stroke(); } }
    }
  } else if (d.art === 'loch') { const [px, py, s] = tour_P(wx, 0, z); x.drawImage(b.loch, px - 42 * s, py - 13 * s, 84 * s, 27 * s); }
  else if (d.art === 'pfuetze') { const [px, py, s] = tour_P(wx, 0, z); x.fillStyle = radial(px, py, 2, 40 * s, [[0, 'rgba(150,190,225,.9)'], [.75, 'rgba(100,140,180,.8)'], [1, 'rgba(100,140,180,0)']]); x.beginPath(); x.ellipse(px, py, 40 * s, 13 * s, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(px - 9 * s, py - 3 * s, 11 * s, 2 * s, 0, 0, 7); x.fill(); }
  else if (d.art === 'kiste') { const hb = Math.sin(t * 4 + d.z) * 4, [px, py, s] = tour_P(wx + (d.mx || 0), (d.y || 0) + 20 + hb, z); x.fillStyle = radial(px, py - 22 * s, 4 * s, 46 * s, [[0, 'rgba(255,225,110,.6)'], [1, 'rgba(255,225,110,0)']]); x.fillRect(px - 46 * s, py - 68 * s, 92 * s, 92 * s); x.drawImage(b.kiste, px - 26 * s, py - 48 * s, 52 * s, 48 * s); }
  else if (d.art === 'power') { const [px, py, s] = tour_P(wx, (d.y || 0) + 42 + Math.sin(t * 4) * 5, z); x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = radial(0, 0, 6, 44, [[0, 'rgba(255,240,190,.75)'], [1, 'rgba(255,240,190,0)']]); x.fillRect(-44, -44, 88, 88); x.fillStyle = radial(0, 0, 2, 25, [[0, 'rgba(110,68,38,1)'], [1, 'rgba(43,23,10,1)']], -5, -6); x.beginPath(); x.arc(0, 0, 25, 0, 7); x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 3; x.stroke(); x.lineCap = 'round'; x.lineJoin = 'round'; TOUR_POWER[d.pw].sym(); x.restore(); }
  x.globalAlpha = 1;
}
/** Seitenwand eines Lasters: von der inneren Seite aus gesehen */
function tour_wandMit(tex, wx, h, z0, z1, boden){ tour_wand(tex, wx, h + 2, z0, z1, boden, 2.6); }
