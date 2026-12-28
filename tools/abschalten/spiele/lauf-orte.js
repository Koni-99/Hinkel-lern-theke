// ═══ Teigi-Lauf, Version 297: neue Orte (Wochenmarkt, Mehllager), hängende und rollende Hindernisse, Regale zum Draufspringen ═══
// Nur Zeichnen. Der Ablauf steht in lauf.js (LAUF_BODEN usw. kommen von dort).

// ── Wochenmarkt ──
function lauf_marktWand(teil){
  x.fillStyle = linear(0, 0, 0, 300, [[0, '#8CC3EA'], [.6, '#CDE7F5'], [1, '#F3F1E2']]); x.fillRect(0, 0, W, 396);
  const wolke = (wx, wy, s) => { x.fillStyle = 'rgba(255,255,255,.85)'; [[0, 0, 26], [22, -8, 20], [40, 2, 18], [-20, 4, 16]].forEach(([a, b, r]) => { x.beginPath(); x.arc(wx + a * s, wy + b * s, r * s, 0, 7); x.fill(); }); };
  wolke(teil ? 80 : 210, 44, .8); wolke(teil ? 300 : 40, 78, .6);
  // Häuserzeile weit hinten
  const dach = ['#B0624A', '#8E5A48', '#A8573E', '#97604E'], wand = ['#EBD9B4', '#DDB79A', '#E6CFA6', '#CFC0A4'];
  for (let k = 0; k < 5; k++) {
    const i = (k + teil * 2) % 4, hx = k * 74 - 6, top = 150 + (i * 17) % 34;
    x.fillStyle = wand[i]; x.fillRect(hx, top, 74, 392 - top);
    x.fillStyle = dach[i]; x.beginPath(); x.moveTo(hx - 3, top + 1); x.lineTo(hx + 37, top - 34); x.lineTo(hx + 77, top + 1); x.closePath(); x.fill();
    for (let r = 0; r < 5; r++) for (let q = 0; q < 2; q++) { rr(hx + 13 + q * 30, top + 14 + r * 30, 16, 20, 2); x.fillStyle = '#FFFFFF'; x.fill(); x.fillStyle = '#7FA3C0'; x.fillRect(hx + 15 + q * 30, top + 16 + r * 30, 12, 16); }
  }
  if (teil === 0) { // Kirchturm
    x.fillStyle = '#D8C8A8'; x.fillRect(158, 92, 40, 158); x.fillStyle = 'rgba(60,30,10,.12)'; x.fillRect(188, 92, 10, 158);
    x.fillStyle = '#4F7A6E'; x.beginPath(); x.moveTo(152, 94); x.lineTo(178, 28); x.lineTo(204, 94); x.closePath(); x.fill();
    x.fillStyle = '#FFFBF0'; x.beginPath(); x.arc(178, 118, 12, 0, 7); x.fill(); x.strokeStyle = '#4B2A14'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(178, 118); x.lineTo(178, 110); x.moveTo(178, 118); x.lineTo(184, 121); x.stroke();
  }
  // Dunst vor den Häusern
  x.fillStyle = linear(0, 180, 0, 270, [[0, 'rgba(243,241,226,0)'], [1, 'rgba(243,241,226,.5)']]); x.fillRect(0, 180, W, 90); x.fillStyle = 'rgba(243,241,226,.5)'; x.fillRect(0, 270, W, 122);
  // Marktstände
  const stand = (sx, sw, f, ware) => {
    x.fillStyle = 'rgba(60,35,15,.55)'; x.fillRect(sx + 8, 268, sw - 16, 70);
    x.fillStyle = '#7C5128'; x.fillRect(sx + 6, 250, 5, 142); x.fillRect(sx + sw - 11, 250, 5, 142);
    const n = 7, bw = sw / n;
    for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? '#FFFDF6' : f; x.beginPath(); x.moveTo(sx + 10 + k * (sw - 20) / n, 226); x.lineTo(sx + 10 + (k + 1) * (sw - 20) / n, 226); x.lineTo(sx + (k + 1) * bw, 264); x.arc(sx + (k + .5) * bw, 264, bw / 2, 0, Math.PI); x.closePath(); x.fill(); }
    x.fillStyle = linear(0, 226, 0, 274, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(90,40,0,.22)']]); x.fillRect(sx, 226, sw, 38);
    // Auslage: schräge Kisten
    for (let k = 0; k < 3; k++) {
      const kx = sx + 14 + k * (sw - 28) / 3, kw = (sw - 28) / 3 - 4;
      for (let i = 0; i < 10; i++) { x.fillStyle = ware[k % ware.length]; x.beginPath(); x.arc(kx + 5 + (i % 5) * (kw - 10) / 4, 330 - Math.floor(i / 5) * 8, 5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(kx + 3.5 + (i % 5) * (kw - 10) / 4, 328 - Math.floor(i / 5) * 8, 1.5, 0, 7); x.fill(); }
      holz(kx, 332, kw, 12, 2, '#D2A066', '#94612F');
    }
    holz(sx + 4, 344, sw - 8, 46, 3, '#B98450', '#7C5128');
  };
  if (teil === 0) { stand(10, 156, '#D0453A', ['#C8372C', '#E9A32A', '#6FA548']); stand(196, 150, '#3F8F4E', ['#E0782C', '#6FA548', '#B83A5A']); }
  else { stand(26, 150, '#E0A526', ['#6FA548', '#C8372C', '#E0782C']); stand(202, 148, '#3E76B0', ['#E9A32A', '#8C4A8A', '#6FA548']); }
  x.fillStyle = 'rgba(40,20,5,.25)'; x.fillRect(0, 390, W, 6);
}
function lauf_marktMitte(){
  // Wimpelkette quer über den Platz (endet links und rechts auf gleicher Höhe)
  const y = (px) => 96 + Math.sin(px / W * Math.PI * 2 - Math.PI / 2) * -14;
  x.strokeStyle = '#5E4630'; x.lineWidth = 1.6; x.beginPath(); for (let px = 0; px <= W; px += 6) x.lineTo(px, y(px)); x.stroke();
  const f = ['#D0453A', '#FFC72C', '#3F8F4E', '#3E76B0', '#FFFDF6'];
  for (let k = 0; k < 15; k++) { const px = k * 24 + 4; x.fillStyle = f[k % 5]; x.beginPath(); x.moveTo(px, y(px)); x.lineTo(px + 16, y(px + 16)); x.lineTo(px + 8, y(px + 8) + 19); x.closePath(); x.fill(); x.fillStyle = 'rgba(60,30,10,.12)'; x.beginPath(); x.moveTo(px + 8, y(px + 8)); x.lineTo(px + 16, y(px + 16)); x.lineTo(px + 8, y(px + 8) + 19); x.closePath(); x.fill(); }
}
function lauf_marktBoden(){
  // Kopfsteinpflaster
  x.fillStyle = '#8D8172'; x.fillRect(0, 392, W, H - 392);
  let yy = 393, r = 0;
  while (yy < H) {
    const h = 8 + r * 2.4, n = Math.round(W / (15 + r * 4)), bw = W / n;
    for (let k = -1; k < n + 1; k++) {
      const px = (k + (r % 2) * .5) * bw, ton = zufallFest(((k + n) % n) * 7 + r * 31);
      rr(px + 1, yy, bw - 2, h - 1.6, 4 + r * .5); x.fillStyle = linear(0, yy, 0, yy + h, ton > .66 ? [[0, '#D6C9B6'], [1, '#AC9D89']] : ton > .33 ? [[0, '#C6B9A7'], [1, '#9C8E7C']] : [[0, '#CFBEA8'], [1, '#A3917B']]); x.fill();
      x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(px + 4, yy + 1, bw - 9, 1.2);
    }
    yy += h; r++;
  }
  x.fillStyle = linear(0, 392, 0, 408, [[0, 'rgba(40,20,5,.3)'], [1, 'rgba(40,20,5,0)']]); x.fillRect(0, 392, W, 16);
}

// ── Mehllager ──
function lauf_lagerWand(teil){
  // Alte Backsteinwand, warm und etwas dunkler
  x.fillStyle = '#9C6A4C'; x.fillRect(0, 0, W, 396);
  for (let r = 0; r * 13 < 396; r++) for (let k = -1; k < 13; k++) {
    const px = k * 30 + (r % 2) * 15, z = zufallFest(((k + 12) % 12) * 3 + r * 17);
    x.fillStyle = z > .7 ? '#C08763' : z > .35 ? '#B57A57' : '#A96E4C'; x.fillRect(px + 1, r * 13 + 1, 28, 11);
    x.fillStyle = 'rgba(255,230,200,.14)'; x.fillRect(px + 1, r * 13 + 1, 28, 1.5);
  }
  x.fillStyle = linear(0, 0, 0, 200, [[0, 'rgba(50,25,8,.5)'], [1, 'rgba(50,25,8,.05)']]); x.fillRect(0, 0, W, 200);
  const sack = (px, by, w, h, ton) => {
    x.beginPath(); x.moveTo(px + 4, by); x.quadraticCurveTo(px - 4, by - h * .5, px + 5, by - h); x.lineTo(px + w - 5, by - h); x.quadraticCurveTo(px + w + 4, by - h * .5, px + w - 4, by); x.closePath();
    x.fillStyle = linear(px, 0, px + w, 0, ton ? [[0, '#F1E2C2'], [.4, '#FFF7E4'], [1, '#C9B083']] : [[0, '#E3CFA6'], [.4, '#F6E8CB'], [1, '#B99C6C']]); x.fill();
    x.fillStyle = 'rgba(164,58,38,.75)'; x.fillRect(px + w * .28, by - h * .6, w * .44, 3); x.fillStyle = 'rgba(120,85,40,.4)'; x.fillRect(px + w * .33, by - h * .42, w * .34, 2);
  };
  const regal = (rx, rw) => {
    x.fillStyle = 'rgba(40,20,8,.4)'; x.fillRect(rx, 100, rw, 292);
    for (const ry of [188, 284, 384]) {
      const n = Math.floor((rw - 14) / 38);
      for (let k = 0; k < n; k++) { sack(rx + 9 + k * 38, ry, 35, 36, (k + ry) % 2); if ((k + ry / 4) % 3 > .8) sack(rx + 11 + k * 38, ry - 35, 32, 30, (k + ry + 1) % 2); }
      holz(rx - 3, ry, rw + 6, 9, 2, '#A8733F', '#6A4220');
    }
    holz(rx - 3, 96, 8, 296, 2, '#94612F', '#5E3A1C'); holz(rx + rw - 5, 96, 8, 296, 2, '#94612F', '#5E3A1C');
  };
  if (teil === 0) { regal(10, 166); // Fenster mit Lichtstrahl
    rr(222, 96, 104, 84, 5); x.fillStyle = '#4F3018'; x.fill(); x.fillStyle = linear(0, 100, 0, 176, [[0, '#BFE0F2'], [1, '#FFF1C8']]); x.fillRect(229, 103, 90, 70); x.fillStyle = '#4F3018'; x.fillRect(271, 103, 5, 70); x.fillRect(229, 135, 90, 5);
    x.fillStyle = linear(270, 110, 180, 392, [[0, 'rgba(255,240,190,.34)'], [1, 'rgba(255,240,190,0)']]); x.beginPath(); x.moveTo(229, 173); x.lineTo(319, 173); x.lineTo(270, 392); x.lineTo(120, 392); x.closePath(); x.fill();
    sack(214, 390, 44, 48, 1); sack(262, 390, 44, 48, 0); sack(236, 344, 44, 42, 0); sack(308, 390, 42, 46, 1);
  } else { regal(176, 172); // Schiebetor
    rr(18, 146, 130, 246, 3); x.fillStyle = '#5E3A1C'; x.fill(); for (let k = 0; k < 5; k++) holz(24 + k * 24, 152, 22, 234, 1, '#8E5A2C', '#6A4220');
    x.strokeStyle = '#5E3A1C'; x.lineWidth = 9; x.beginPath(); x.moveTo(28, 380); x.lineTo(138, 158); x.stroke();
    x.fillStyle = '#4A4F55'; x.fillRect(4, 136, 158, 7); [44, 122].forEach((rx) => { x.fillStyle = '#2E3236'; x.beginPath(); x.arc(rx, 142, 8, 0, 7); x.fill(); });
    rr(46, 218, 74, 34, 5); x.fillStyle = '#FFF6E4'; x.fill(); text('Mehl', 83, 236, { gr: 17, farbe: '#A43A26', schrift: 'Fraunces', schat: false });
  }
  x.fillStyle = 'rgba(40,20,5,.4)'; x.fillRect(0, 390, W, 6);
}
function lauf_lagerMitte(){
  // Balken mit Laufschiene und zwei Hoflampen
  holz(-10, 74, W + 20, 16, 0, '#7E5026', '#4B2C12'); x.fillStyle = 'rgba(30,15,5,.3)'; x.fillRect(0, 90, W, 4);
  [92, 272].forEach((lx) => {
    x.fillStyle = radial(lx, 170, 0, 150, [[0, 'rgba(255,226,150,.26)'], [1, 'rgba(255,226,150,0)']]); x.fillRect(lx - 150, 90, 300, 300);
    x.fillStyle = '#2E3236'; x.fillRect(lx - 1.5, 90, 3, 14); x.beginPath(); x.moveTo(lx - 9, 104); x.lineTo(lx + 9, 104); x.lineTo(lx + 24, 120); x.lineTo(lx - 24, 120); x.closePath(); x.fill();
    x.fillStyle = '#FFF3C4'; x.beginPath(); x.ellipse(lx, 121, 14, 6, 0, 0, 7); x.fill();
  });
}
function lauf_lagerBoden(){
  x.fillStyle = linear(0, 392, 0, H, [[0, '#A99B88'], [1, '#C9BCA8']]); x.fillRect(0, 392, W, H - 392);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${i % 2 ? '70,50,30' : '255,255,255'},.09)`; x.fillRect(zufall(0, W), zufall(392, H), zufall(1, 3), 1); }
  x.fillStyle = 'rgba(70,45,25,.35)'; x.fillRect(0, 424, W, 1.4); x.fillRect(178, 392, 1.6, H - 392);
  // gelbe Laufstreifen am Rand
  x.fillStyle = '#E8B52E'; x.fillRect(0, 462, W, 5); x.fillStyle = 'rgba(70,45,25,.2)'; x.fillRect(0, 466, W, 1);
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,252,242,${zufall(.12, .35)})`; x.beginPath(); x.ellipse(zufall(0, W), zufall(398, 474), zufall(3, 13), zufall(1, 2.6), 0, 0, 7); x.fill(); }
  x.fillStyle = linear(0, 392, 0, 410, [[0, 'rgba(40,20,5,.4)'], [1, 'rgba(40,20,5,0)']]); x.fillRect(0, 392, W, 18);
}

// ── Hindernisse auf dem Boden: Mehllager ──
function lauf_eimer(px, by, w, h){
  bodenSchatten(px + w / 2, by, w * .62, 6, .4);
  x.strokeStyle = '#6E7984'; x.lineWidth = 2.4; x.beginPath(); x.arc(px + w / 2, by - h + 4, w * .42, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
  x.fillStyle = '#FFFDF6'; x.beginPath(); x.ellipse(px + w / 2, by - h + 2, w * .4, 9, 0, 0, 7); x.fill();
  x.beginPath(); x.moveTo(px, by - h + 4); x.lineTo(px + w, by - h + 4); x.lineTo(px + w - 7, by); x.lineTo(px + 7, by); x.closePath();
  x.fillStyle = linear(px, 0, px + w, 0, [[0, '#7D8894'], [.3, '#EEF3F7'], [.6, '#B4BFCA'], [1, '#6A7580']]); x.fill();
  x.fillStyle = 'rgba(60,70,80,.3)'; x.fillRect(px + 4, by - h * .6, w - 8, 2); x.fillStyle = '#DCE3EA'; rr(px - 2, by - h + 2, w + 4, 4, 2); x.fill();
}
function lauf_sackkarre(px, by, w, h){
  bodenSchatten(px + w / 2, by, w * .62, 7, .42);
  x.strokeStyle = '#3E76B0'; x.lineWidth = 4.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + w - 14, by - 10); x.lineTo(px + w - 6, by - h); x.lineTo(px + w + 1, by - h + 2); x.stroke();
  lauf_sack(px + 6, by - 9, w - 24, h * .44, 0); lauf_sack(px + 9, by - 9 - h * .42, w - 28, h * .4, 0);
  x.fillStyle = '#3E76B0'; rr(px, by - 11, w - 10, 5, 2); x.fill();
  x.fillStyle = '#2B2B2E'; x.beginPath(); x.arc(px + w - 14, by - 10, 10, 0, 7); x.fill(); x.fillStyle = '#C9D2DA'; x.beginPath(); x.arc(px + w - 14, by - 10, 4, 0, 7); x.fill();
}
// ── Hindernisse auf dem Boden: Wochenmarkt ──
function lauf_kuerbis(px, by, w, h){
  bodenSchatten(px + w / 2, by, w * .62, 6, .42);
  for (const [dx, br] of [[-.3, .24], [.3, .24], [-.15, .26], [.15, .26], [0, .22]]) { x.fillStyle = radial(px + w * (.5 + dx) - 4, by - h * .55, 2, w * .42, [[0, '#FFB45A'], [.6, '#E8802A'], [1, '#B4531A']]); x.beginPath(); x.ellipse(px + w * (.5 + dx), by - h * .44, w * br, h * .44, 0, 0, 7); x.fill(); }
  x.strokeStyle = '#5E7A34'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + w / 2, by - h * .84); x.quadraticCurveTo(px + w / 2, by - h, px + w / 2 + 8, by - h); x.stroke();
}
function lauf_apfelkiste(px, by, w, h){
  bodenSchatten(px + w / 2, by, w * .62, 6, .42);
  const n = 4; for (let i = 0; i < n * 2 - 1; i++) { const o = i >= n, ax = px + w * ((o ? i - n + 1 : i + .5) / n), ay = by - h + (o ? 4 : 11); x.fillStyle = radial(ax - 2, ay - 3, 1, 9, [[0, i % 3 ? '#F0685A' : '#C6D86A'], [1, i % 3 ? '#B0281E' : '#7E9A34']]); x.beginPath(); x.arc(ax, ay, 7.4, 0, 7); x.fill(); }
  const kh = h - 13; for (let k = 0; k < 2; k++) holz(px, by - kh + k * kh / 2, w, kh / 2 - 2, 2, '#D9A566', '#9C6634');
  x.fillStyle = '#7C5128'; x.fillRect(px + 2, by - kh, 5, kh - 2); x.fillRect(px + w - 7, by - kh, 5, kh - 2);
}
function lauf_marktkarre(px, by, w, h){
  bodenSchatten(px + w / 2, by, w * .62, 7, .42);
  for (let i = 0; i < 6; i++) { const bx = px + 12 + i * (w - 24) / 5, f = ['#E0574A', '#FFC72C', '#E88AB0'][i % 3]; x.strokeStyle = '#3F8445'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by - h * .5); x.lineTo(bx, by - h + 10); x.stroke(); for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; x.fillStyle = f; x.beginPath(); x.arc(bx + Math.cos(a) * 4.4, by - h + 8 + (i % 2) * 6 + Math.sin(a) * 4.4, 3.6, 0, 7); x.fill(); } x.fillStyle = '#FFF1B8'; x.beginPath(); x.arc(bx, by - h + 8 + (i % 2) * 6, 2.6, 0, 7); x.fill(); }
  holz(px, by - h * .58, w, h * .32, 4, '#5FA06A', '#2F6B3E'); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(px + 3, by - h * .58 + 2, w - 6, 2);
  [px + 16, px + w - 16].forEach((rx) => { x.strokeStyle = '#6A4022'; x.lineWidth = 3.6; x.beginPath(); x.arc(rx, by - 12, 10.5, 0, 7); x.stroke(); x.lineWidth = 1.4; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(rx - Math.cos(a) * 10, by - 12 - Math.sin(a) * 10); x.lineTo(rx + Math.cos(a) * 10, by - 12 + Math.sin(a) * 10); x.stroke(); } });
}

// ── Rollender Brotlaib ──
function lauf_rollbrot(px, by, w, h, dreh){
  bodenSchatten(px + w / 2, by, w * .55, 6, .42);
  x.save(); x.translate(px + w / 2, by - h / 2); x.rotate(dreh); brot('laib', 0, 0, w, h, { schatten: false }); x.restore();
  x.strokeStyle = 'rgba(255,250,235,.75)'; x.lineWidth = 2.2; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(px + w + 6 + k * 4, by - 8 - k * 12); x.lineTo(px + w + 22 + k * 5, by - 8 - k * 12); x.stroke(); }
}

// ── Hängende Hindernisse: drunter durchrutschen. unten = Unterkante, h = Höhe ──
function lauf_haenger(ort, px, unten, w, h, t){
  if (ort === 'rhein') lauf_moewen(px, unten, w, h, t);
  const oben = unten - h, m = px + w / 2, s = Math.sin(t * 2 + px * .004) * .025;
  // Schatten auf dem Boden, damit man die Lücke gut sieht
  bodenSchatten(m, LAUF_BODEN, w * .6, 5, .3);
  if (ort !== 'rhein') { x.save(); x.translate(m, 0); x.rotate(s); x.translate(-m, 0);
  x.strokeStyle = ort === 'lager' ? '#4A4F55' : '#6A4220'; x.lineWidth = 3; x.beginPath(); x.moveTo(px + 12, -10); x.lineTo(px + 12, oben + 6); x.moveTo(px + w - 12, -10); x.lineTo(px + w - 12, oben + 6); x.stroke();
  if (ort === 'lager') {
    // Bündel Mehlsäcke am Kran
    lauf_sack(px + 4, unten - h * .48, w - 8, h * .5, 0); lauf_sack(px, unten - 8, w, h * .5, 0);
    x.fillStyle = linear(0, unten - 9, 0, unten, [[0, '#FFD95A'], [1, '#B47A06']]); rr(px - 5, unten - 9, w + 10, 9, 3); x.fill();
    x.save(); rr(px - 5, unten - 9, w + 10, 9, 3); x.clip(); x.fillStyle = '#2E2A28'; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(px - 8 + k * 16, unten); x.lineTo(px - 1 + k * 16, unten); x.lineTo(px + 7 + k * 16, unten - 9); x.lineTo(px + k * 16, unten - 9); x.fill(); } x.restore();
  } else if (ort === 'backstube') {
    // Hängendes Blechregal mit Brezeln
    for (let k = 0; k < 3; k++) { const ry = oben + 34 + k * (h - 40) / 2; brot('brezel', px + w * .28, ry - 13, 32, 24, { schatten: false }); brot('brezel', px + w * .72, ry - 13, 32, 24, { schatten: false }); x.fillStyle = linear(0, ry, 0, ry + 6, [[0, '#F0F4F8'], [1, '#7D8894']]); rr(px, ry, w, 6, 2); x.fill(); }
    x.fillStyle = linear(px, 0, px + 5, 0, [[0, '#7D8894'], [.5, '#E4EAF0'], [1, '#7D8894']]); x.fillRect(px + 1, oben + 4, 4, h - 4); x.fillRect(px + w - 5, oben + 4, 4, h - 4);
  } else {
    // Großes Schild (Verkaufsraum) oder gestreifte Markise (Straße, Markt)
    if (ort === 'laden') {
      schatten(7, 4, 'rgba(40,20,5,.4)'); rr(px - 2, oben, w + 4, h, 8); x.fillStyle = '#7C5128'; x.fill(); ohneSchatten();
      rr(px + 4, oben + 6, w - 8, h - 12, 5); x.fillStyle = linear(0, oben, 0, unten, [[0, '#FFE070'], [1, '#E8A500']]); x.fill();
      brot('brezel', m, oben + 38, w * .62, w * .5, { schatten: false }); text('Frisch', m, unten - 40, { gr: 16, farbe: F.braun, schrift: 'Fraunces', schat: false }); text('gebacken', m, unten - 22, { gr: 11.5, farbe: F.braun, schat: false });
    } else {
      const f = LAUF_TUCH[ort][0], n = 5, bw = (w + 8) / n;
      schatten(7, 4, 'rgba(40,20,5,.35)'); x.fillStyle = f; x.fillRect(px - 4, oben, w + 8, h - 10); ohneSchatten();
      for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? '#FFFDF6' : f; x.fillRect(px - 4 + k * bw, oben, bw + .4, h - 9); x.beginPath(); x.arc(px - 4 + (k + .5) * bw, unten - 10, bw / 2, 0, Math.PI); x.fill(); }
      x.fillStyle = linear(0, oben, 0, unten, [[0, 'rgba(255,255,255,.3)'], [1, 'rgba(90,40,0,.25)']]); x.fillRect(px - 4, oben, w + 8, h - 10);
      holz(px - 8, oben - 4, w + 16, 9, 3, '#9C6A3C', '#6A4220');
      rr(px + 6, oben + 34, w - 12, 26, 5); x.fillStyle = 'rgba(75,42,20,.9)'; x.fill(); text(LAUF_TUCH[ort][1], m, oben + 47.5, { gr: LAUF_TUCH[ort][1].length > 6 ? 12.5 : 15, farbe: '#FFE7A0', schrift: 'Fraunces', schat: false });
    }
  }
  x.restore(); }
  // Pfeil nach unten: hier drunter durch
  const a = .55 + Math.sin(t * 6) * .35; x.globalAlpha = a; x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(m - 9, unten + 9); x.lineTo(m, unten + 17); x.lineTo(m + 9, unten + 9); x.stroke(); x.globalAlpha = 1;
}

// ── Regale und Tische, auf denen Teigi oben weiterläuft ──
function lauf_regal(ort, px, w, h){
  const top = LAUF_BODEN - h, von = Math.max(px, -30), bis = Math.min(px + w, W + 30); if (bis <= von) return;
  const metall = ort === 'lager', tuch = LAUF_TUCH[ort] ? LAUF_TUCH[ort][0] : null;
  x.fillStyle = linear(0, LAUF_BODEN - 4, 0, LAUF_BODEN + 8, [[0, 'rgba(40,20,5,.28)'], [1, 'rgba(40,20,5,0)']]); x.fillRect(von, LAUF_BODEN - 4, bis - von, 12);
  const n = Math.max(1, Math.round(w / 120));
  for (let k = 0; k <= n; k++) {
    const bx = px + 6 + k * (w - 20) / n; if (bx < -20 || bx > W + 20) continue;
    x.fillStyle = metall ? linear(bx, 0, bx + 8, 0, [[0, '#2F5E90'], [.4, '#5C95CC'], [1, '#28507A']]) : linear(bx, 0, bx + 8, 0, [[0, '#6A4220'], [.4, '#B98450'], [1, '#5E3A1C']]); x.fillRect(bx, top + 8, 8, h - 6);
  }
  x.fillStyle = 'rgba(40,20,5,.18)'; x.fillRect(von, top + 12, bis - von, 10);
  if (tuch) { const bw = 20; for (let k = Math.max(0, Math.floor((von - px) / bw)); k * bw < w && px + k * bw < bis; k++) { x.fillStyle = k % 2 ? '#FFFDF6' : tuch; const b = Math.min(bw, w - k * bw); x.fillRect(px + k * bw, top + 6, b, 10); x.beginPath(); x.arc(px + k * bw + b / 2, top + 16, b / 2, 0, Math.PI); x.fill(); } }
  if (metall) { x.fillStyle = linear(0, top, 0, top + 12, [[0, '#FFB45A'], [1, '#C0601E']]); rr(px, top, w, 12, 3); x.fill(); }
  else { x.fillStyle = linear(0, top, 0, top + 12, [[0, '#E3B47A'], [1, '#94612F']]); rr(px - 3, top, w + 6, 12, 4); x.fill(); x.fillStyle = 'rgba(70,40,15,.25)'; for (let k = 1; k * 90 < w; k++) x.fillRect(px + k * 90, top + 2, 1.5, 9); }
  x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(px + 2, top + 1, w - 4, 2);
}

/** Teigi-Rausch: goldener Schein, Nachbilder und Tempostreifen */
function lauf_rauschBild(px, fy, t, staerke){
  x.save(); x.globalAlpha = staerke;
  x.fillStyle = linear(0, 0, 0, H, [[0, 'rgba(255,190,30,.30)'], [.5, 'rgba(255,215,90,.08)'], [1, 'rgba(255,190,30,.30)']]); VOLL();
  x.strokeStyle = 'rgba(255,250,220,.7)'; x.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const l = 40 + zufallFest(i) * 70, sy = 70 + zufallFest(i + 40) * 320, sx = W + 60 - ((t * (700 + zufallFest(i + 9) * 500) + i * 97) % (W + 180)); x.lineWidth = 1 + zufallFest(i + 5) * 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + l, sy); x.stroke(); }
  for (let i = 4; i > 0; i--) { x.fillStyle = `rgba(255,199,44,${.26 - i * .045})`; x.beginPath(); x.ellipse(px - i * 15, fy + Math.sin(t * 16 + i) * 3, 27 - i * 3, 33 - i * 4, 0, 0, 7); x.fill(); }
  x.fillStyle = radial(px, fy, 10, 66, [[0, 'rgba(255,240,160,.85)'], [.5, 'rgba(255,205,60,.45)'], [1, 'rgba(255,190,30,0)']]); x.fillRect(px - 66, fy - 66, 132, 132);
  x.restore();
}
