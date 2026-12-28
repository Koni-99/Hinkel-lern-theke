// ───────── Schädlinge abwehren: Schädlinge und Wellen (Version 298) ─────────
// Schichten: kinder = was herauskommt, wenn die äußere Schicht weg ist. panzer = platzt zuerst ab (halber Schaden außer bei Wucht).
// mal = Stärken und Schwächen (Version 307): Schaden mal Zahl je Schadensart. boss = Balken unten, krone, eigene Fähigkeit (ruft).
const SZ_TIERE = {
  maus: { hp: 5, v: 42, geld: 3, pkt: 4, schaden: 1, gr: 9, name: 'Maus', mal: {} },
  motte: { hp: 5, v: 46, geld: 3, pkt: 6, schaden: 1, gr: 10, luft: true, name: 'Motte', mal: { hitze: 1.5, wurf: .7 } },
  tarn: { hp: 7, v: 44, geld: 4, pkt: 9, schaden: 1, gr: 10, luft: true, tarn: true, name: 'Getarnte Motte', mal: { blitz: 1.4, wurf: .7 } },
  ratte: { hp: 7, v: 72, geld: 3, pkt: 6, schaden: 1, gr: 10, name: 'Ratte', mal: { kaelte: 1.6, wucht: .7 } },
  dick: { hp: 18, v: 31, geld: 4, pkt: 8, schaden: 3, gr: 14, kinder: ['maus', 'maus'], name: 'Dicke Maus', mal: { hitze: 1.6, wurf: .6 } },
  kaefer: { hp: 9, v: 33, geld: 5, pkt: 10, schaden: 2, gr: 12, panzer: 12, name: 'Panzer-Käfer', mal: { wucht: 1.4, kaelte: 1.5, wurf: .6, blitz: .7 } },
  wagen: { hp: 95, v: 24, geld: 14, pkt: 35, schaden: 8, gr: 20, kinder: ['dick', 'dick', 'ratte', 'ratte'], zaeh: true, name: 'Kistenwagen', mal: { hitze: 1.7, kralle: .6, wurf: .7 } },
  koenig: { hp: 62, v: 20, geld: 45, pkt: 90, schaden: 8, gr: 18, kinder: ['dick', 'maus', 'maus'], zaeh: true, boss: true, ruft: ['maus', 5.5, 2], name: 'Mäusekönig', mal: { kralle: 1.5 } },
  koenigin: { hp: 150, v: 22, geld: 55, pkt: 130, schaden: 10, gr: 21, luft: true, kinder: ['motte', 'motte', 'tarn', 'tarn'], zaeh: true, boss: true, ruft: ['motte', 4, 2], name: 'Mottenkönigin', mal: { blitz: 1.4, hitze: 1.4, wurf: .6 } },
  panzer: { hp: 130, v: 16, geld: 65, pkt: 180, schaden: 12, gr: 23, panzer: 110, kinder: ['kaefer', 'kaefer', 'kaefer'], zaeh: true, boss: true, name: 'Gepanzerter Mehlkäfer', mal: { wucht: 1.5, kaelte: 1.5, wurf: .5, blitz: .6 } },
  boss: { hp: 240, v: 17, geld: 80, pkt: 240, schaden: 12, gr: 24, kinder: ['ratte', 'ratte', 'ratte'], zaeh: true, boss: true, name: 'Riesenratte', mal: { kaelte: 1.4, hitze: 1.2, wurf: .8, wucht: .8 } },
  schwarm: { hp: 170, v: 21, geld: 60, pkt: 200, schaden: 12, gr: 24, kinder: ['schwarmk', 'schwarmk', 'schwarmk'], zaeh: true, boss: true, name: 'Schädlingsschwarm', mal: { wucht: 1.5, hitze: 1.4, wurf: .6, blitz: .8 } },
  schwarmk: { hp: 45, v: 30, geld: 10, pkt: 30, schaden: 5, gr: 16, kinder: ['ratte', 'ratte', 'motte', 'kaefer'], zaeh: true, name: 'Teil-Schwarm', mal: { wucht: 1.5, hitze: 1.4, wurf: .6 } },
  vernichter: { hp: 420, v: 14, geld: 150, pkt: 600, schaden: 40, gr: 27, panzer: 120, kinder: ['wagen', 'kaefer', 'kaefer', 'kaefer'], zaeh: true, boss: true, ruft: ['dick', 6, 2], name: 'Der Mehlvernichter', mal: { wurf: .7, blitz: .8, kralle: 1.2 } },
};
const SZ_TIER_REIHE = Object.keys(SZ_TIERE);
const SZ_TYPNAME = { wurf: 'Käse und Brötchen', blitz: 'Licht', duft: 'Minze', kleber: 'Kleber', wucht: 'Teig', kralle: 'die Katze', hitze: 'Hitze', kaelte: 'Kälte' };
/** „Panzer-Käfer: Teig und Kälte wirken gut, Licht wirkt schlecht“ */
function sz_tierInfo(art){ const D = SZ_TIERE[art], von = (f) => Object.keys(D.mal).filter((k) => f(D.mal[k])).map((k) => SZ_TYPNAME[k]).slice(0, 2).join(' und '), gut = von((v) => v > 1.15), schlecht = von((v) => v < .85); return D.name + ': ' + ([gut && 'stark ist ' + gut, schlecht && 'schwach ' + schlecht].filter(Boolean).join(', ') || 'alles hilft'); }
// Wellen: Gruppen [Art, Anzahl, Abstand in s, Beginn in s]. Alle fünf Wellen kommt ein Boss.
const SZ_WELLEN = [
  [['maus', 7, 1.9, 0]],
  [['maus', 9, 1.2, 0], ['motte', 4, 1.6, 5]],
  [['maus', 10, .9, 0], ['ratte', 4, 1.4, 6], ['motte', 4, 1.2, 9]],
  [['dick', 3, 3.2, 0], ['motte', 7, 1.1, 3], ['maus', 8, .7, 8]],
  [['koenig', 1, 1, 2], ['maus', 8, 1, 0], ['ratte', 4, 1.4, 6]],
  [['motte', 10, .8, 0], ['dick', 5, 2, 3], ['ratte', 6, .8, 9]],
  [['tarn', 5, 1.6, 0], ['maus', 16, .5, 3], ['kaefer', 5, 1.8, 6]],
  [['kaefer', 7, 1.4, 0], ['ratte', 9, .7, 4], ['motte', 8, .8, 8]],
  [['ratte', 16, .5, 0], ['dick', 6, 1.6, 4], ['tarn', 5, 1.2, 9]],
  [['koenigin', 1, 1, 2], ['maus', 14, .6, 0], ['tarn', 5, 1, 7]],
  [['wagen', 1, 1, 0], ['ratte', 12, .7, 3], ['maus', 18, .4, 8]],
  [['dick', 12, .9, 0], ['tarn', 10, .9, 2], ['kaefer', 8, 1, 7]],
  [['wagen', 2, 6, 0], ['motte', 16, .5, 3], ['kaefer', 8, 1, 6]],
  [['dick', 14, .8, 0], ['ratte', 18, .4, 5], ['tarn', 8, .8, 8]],
  [['panzer', 1, 1, 2], ['kaefer', 12, .8, 0], ['motte', 10, .6, 7]],
  [['wagen', 2, 5, 0], ['maus', 30, .3, 2], ['tarn', 12, .7, 6]],
  [['dick', 18, .6, 0], ['kaefer', 16, .6, 4], ['ratte', 20, .35, 8]],
  [['wagen', 4, 3, 0], ['motte', 24, .35, 3], ['tarn', 12, .6, 8]],
  [['ratte', 34, .28, 0], ['dick', 20, .5, 4], ['kaefer', 14, .6, 7]],
  [['boss', 1, 1, 2], ['wagen', 2, 4, 5], ['ratte', 24, .35, 0]],
  [['motte', 30, .3, 0], ['kaefer', 18, .5, 3], ['tarn', 16, .5, 8]],
  [['wagen', 5, 2.6, 0], ['dick', 20, .5, 4], ['ratte', 20, .3, 9]],
  [['kaefer', 30, .38, 0], ['tarn', 20, .45, 4], ['dick', 14, .6, 8]],
  [['wagen', 6, 2.2, 0], ['ratte', 40, .22, 4], ['motte', 24, .3, 8]],
  [['schwarm', 1, 1, 1], ['maus', 40, .2, 0], ['koenig', 1, 1, 9]],
  [['dick', 34, .35, 0], ['kaefer', 26, .4, 4], ['tarn', 20, .4, 8]],
  [['wagen', 8, 2, 0], ['ratte', 40, .22, 3], ['tarn', 24, .35, 7]],
  [['koenigin', 1, 1, 0], ['motte', 40, .22, 2], ['kaefer', 30, .32, 6]],
  [['panzer', 1, 1, 0], ['wagen', 6, 2.2, 3], ['dick', 30, .35, 6]],
  [['vernichter', 1, 1, 2], ['ratte', 30, .3, 0], ['wagen', 3, 5, 8]],
];
const SZ_ZIEL = SZ_WELLEN.length;
/** Gruppen einer Welle (danach „Nachtschicht“: gleiche Muster, viel stärker) */
const sz_welle = (w) => w <= SZ_ZIEL ? SZ_WELLEN[w - 1] : SZ_WELLEN[SZ_ZIEL - 5 + (w - SZ_ZIEL - 1) % 5];
/** Leben wächst je Welle, ab Welle 12 ruhiger, in der Nachtschicht steil (so endet jede Runde sicher). HAERTE = Stellschraube zum Ausbalancieren */
const SZ_HAERTE = [1.16, 1.26, 1.16];
const sz_haerte = (w) => Math.pow(SZ_HAERTE[0], Math.min(w, 12) - 1) * Math.pow(SZ_HAERTE[1], klemm(w - 12, 0, 8)) * Math.pow(SZ_HAERTE[2], klemm(w - 20, 0, 10)) * Math.pow(1.5, Math.max(0, w - SZ_ZIEL));
const SZ_WELLENTEXT = { 1: 'Mäuse kommen durchs Loch', 2: 'Motten! Die Leuchte hilft', 3: 'Flinke Ratten dabei', 4: 'Dicke Mäuse tragen kleine', 5: 'Boss: der Mäusekönig ruft Mäuse', 6: 'Viele Motten', 7: 'Getarnt! Nur Licht zeigt sie', 8: 'Käfer: erst platzt der Panzer', 10: 'Boss: die Mottenkönigin fliegt', 11: 'Ein Kistenwagen rollt an', 15: 'Boss: gepanzerter Mehlkäfer', 20: 'Boss: die Riesenratte!', 25: 'Boss: der Schädlingsschwarm', 30: 'Boss: Der Mehlvernichter!', 31: 'Nachtschicht: Extra-Punkte' };

// ── Zeichnen: alle Bilder werden einmal gemalt und gemerkt (flüssig auch mit vielen Tieren) ──
const SZ_BILD = new Map(); let sz_bildSkal = 0;
function sz_bild(key, gr, malen){
  if (sz_bildSkal !== SKAL) { SZ_BILD.clear(); sz_bildSkal = SKAL; }
  let b = SZ_BILD.get(key); if (b) return b;
  if (SZ_BILD.size > 420) SZ_BILD.clear();
  const s = Math.max(1, SKAL) * 1.15; b = document.createElement('canvas'); b.width = b.height = Math.ceil(gr * s); b.gr = gr;
  const g = b.getContext('2d'); g.scale(s, s); g.translate(gr / 2, gr / 2); g.lineCap = 'round'; g.lineJoin = 'round'; malen(g); SZ_BILD.set(key, b); return b;
}
const sz_stempel = (b, px, py) => x.drawImage(b, px - b.gr / 2, py - b.gr / 2, b.gr, b.gr);
function sz_rr(g, px, py, w, h, r){ r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(px + r, py); g.arcTo(px + w, py, px + w, py + h, r); g.arcTo(px + w, py + h, px, py + h, r); g.arcTo(px, py + h, px, py, r); g.arcTo(px, py, px + w, py, r); g.closePath(); }
const sz_kreis = (g, px, py, r) => { g.beginPath(); g.arc(px, py, r, 0, 7); };
const sz_oval = (g, px, py, a, b, w = 0) => { g.beginPath(); g.ellipse(px, py, a, b, w, 0, 7); };
const SZ_FELL = { maus: ['#D5DCEC', '#98A3BF', '#646F8E'], ratte: ['#E2A06A', '#B3683A', '#743D1E'], dick: ['#EBD6BC', '#BE9C7A', '#86664A'], boss: ['#A98FB8', '#6C527E', '#3B2A4A'], koenig: ['#E4E9F4', '#A9B4CE', '#5E6A8C'], vernichter: ['#8C7F88', '#4A3F4A', '#1E161E'] };
/** Größe im Bild (Version 307: auch die neuen Bosse) */
const SZ_SKAL = { maus: .84, ratte: .92, dick: 1.22, boss: 2.05, kaefer: 1, wagen: 1.02, koenig: 1.6, panzer: 1.95, vernichter: 2.35, schwarm: 1, schwarmk: .68, motte: 1, tarn: 1, koenigin: 2.1 };
/** Maus oder Ratte von oben, schaut nach rechts. ph 0–3: Schritt */
function sz_mausBild(g, art, ph){
  const [h, m, d] = SZ_FELL[art], dick = art === 'dick' || (SZ_TIERE[art] && SZ_TIERE[art].boss), f = Math.sin(ph * Math.PI / 2) * 2.6, k = Math.cos(ph * Math.PI / 2) * 2.5;
  g.strokeStyle = '#7A3E46'; g.lineWidth = 3; g.beginPath(); g.moveTo(-9, 0); g.bezierCurveTo(-15, k, -19, -k, -24, k); g.stroke(); g.strokeStyle = '#F0A6A6'; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = '#F2B0AE'; for (const [fx, fy] of [[6 + f, 7.4], [6 - f, -7.4], [-6 - f, 7.6], [-6 + f, -7.6]]) { sz_oval(g, fx, fy, 2.7, 1.8); g.fill(); }
  g.strokeStyle = d; g.lineWidth = 1.4;
  g.fillStyle = radial(0, 0, 1, 14, [[0, h], [.55, m], [1, d]], -3, -4); sz_oval(g, -2, 0, dick ? 12.5 : 11.5, dick ? 9.4 : 7.4); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = m; sz_kreis(g, 5, s * 7, 4.6); g.fill(); g.stroke(); g.fillStyle = '#FFB9BC'; sz_kreis(g, 5.6, s * 7.2, 2.7); g.fill(); }
  g.fillStyle = radial(9, 0, 1, 10, [[0, h], [.7, m], [1, d]], 8, -3); g.beginPath(); g.moveTo(3, -6); g.quadraticCurveTo(12, -7, 18, -1.6); g.quadraticCurveTo(19.4, 0, 18, 1.6); g.quadraticCurveTo(12, 7, 3, 6); g.quadraticCurveTo(0, 0, 3, -6); g.fill(); g.beginPath(); g.moveTo(5, -6.3); g.quadraticCurveTo(13, -6.4, 18, -1.6); g.moveTo(5, 6.3); g.quadraticCurveTo(13, 6.4, 18, 1.6); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = '#FFFFFF'; sz_kreis(g, 10.6, s * 3.2, 2.5); g.fill(); g.fillStyle = art === 'vernichter' ? '#FF3B1E' : art === 'boss' ? '#C9271C' : '#1E1418'; sz_kreis(g, 11.4, s * 3, 1.6); g.fill(); g.fillStyle = '#FFFFFF'; sz_kreis(g, 11.8, s * 3 - .6, .6); g.fill(); }
  g.fillStyle = '#F0606E'; sz_kreis(g, 18.2, 0, 2); g.fill();
  g.strokeStyle = 'rgba(50,35,45,.55)'; g.lineWidth = .7; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(15.5, s * 1.4); g.lineTo(20, s * 6); g.moveTo(15.5, s); g.lineTo(21.5, s * 3.4); } g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; sz_oval(g, -4, -3.8, 5.5, 1.9); g.fill();
  if (art === 'ratte') { g.fillStyle = '#D8342A'; g.beginPath(); g.moveTo(1.4, -6.6); g.quadraticCurveTo(4.4, 0, 1.4, 6.6); g.lineTo(-1.6, 6.6); g.quadraticCurveTo(1.2, 0, -1.6, -6.6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -5); g.lineTo(-6, -9); g.lineTo(-4.5, -4.5); g.closePath(); g.fill(); }
  if (SZ_TIERE[art].boss) { g.fillStyle = art === 'vernichter' ? '#D8342A' : '#FFC72C'; g.strokeStyle = '#8A5A00'; g.lineWidth = .8; g.beginPath(); g.moveTo(-3, -5.4); g.lineTo(3.6, -5.6); g.lineTo(.6, -2.8); g.lineTo(4.6, 0); g.lineTo(.6, 2.8); g.lineTo(3.6, 5.6); g.lineTo(-3, 5.4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#E0452E'; sz_kreis(g, -.6, 0, 1.4); g.fill(); }
}
/** Schwarm: viele kleine auf einem Haufen */
function sz_schwarmBild(g, ph, kl){ for (let i = 0; i < (kl ? 5 : 11); i++) { const w = i * 2.4, r = Math.sqrt(i) * 6.2, art = i % 3 ? 'maus' : 'ratte', b = sz_bild(art + (ph + i) % 4, 54, (q) => sz_mausBild(q, art, (ph + i) % 4)); g.save(); g.translate(Math.cos(w) * r, Math.sin(w) * r * .9); g.rotate(Math.sin(i * 3) * .4); g.drawImage(b, -17, -17, 34, 34); g.restore(); } }
function sz_kaeferBild(g, ph, panzer){
  g.strokeStyle = '#2A1A10'; g.lineWidth = 1.7;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const bx = -5 + i * 5, w = Math.sin(ph * 1.57 + i * 2 + (s > 0 ? 1 : 0)) * 2.4; g.beginPath(); g.moveTo(bx, s * 5); g.lineTo(bx + w * .5 + (i - 1), s * 9); g.lineTo(bx + w + (i - 1) * 3, s * 12); g.stroke(); }
  g.fillStyle = '#4A2A16'; sz_kreis(g, 9.5, 0, 4.6); g.fill(); g.lineWidth = 1.1; g.beginPath(); g.moveTo(12, -2); g.quadraticCurveTo(16, -4, 17, -8); g.moveTo(12, 2); g.quadraticCurveTo(16, 4, 17, 8); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = '#FFFFFF'; sz_kreis(g, 11.6, s * 2.4, 1.8); g.fill(); g.fillStyle = '#1E1418'; sz_kreis(g, 12.2, s * 2.3, 1); g.fill(); }
  if (panzer) {
    g.fillStyle = radial(-2, 0, 1, 14, [[0, '#E9FBFF'], [.35, '#8FB6CC'], [.8, '#4C6C86'], [1, '#2A3F54']], -6, -5); sz_oval(g, -2, 0, 12, 9.8); g.fill(); g.strokeStyle = '#21303F'; g.lineWidth = 1.3; g.stroke();
    g.beginPath(); g.moveTo(-14, 0); g.lineTo(9, 0); g.moveTo(3, -8.6); g.quadraticCurveTo(6.4, 0, 3, 8.6); g.stroke();
    g.fillStyle = '#FFD65A'; for (const s of [-1, 1]) for (const a of [-9, -2]) { sz_kreis(g, a, s * 5.4, 1.2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; sz_oval(g, -6, -5, 4, 1.4, -.25); g.fill();
  } else {
    g.fillStyle = radial(-2, 0, 1, 12, [[0, '#F0A25E'], [.6, '#B35A26'], [1, '#6E2F10']], -5, -4); sz_oval(g, -2, 0, 9.8, 7.6); g.fill(); g.strokeStyle = '#4A200C'; g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.moveTo(-11, 0); g.lineTo(7, 0); g.stroke();
    g.fillStyle = '#4A200C'; for (const s of [-1, 1]) for (const a of [-6, 0]) { sz_kreis(g, a, s * 3.6, 1.3); g.fill(); }
  }
}
function sz_motteBild(g, ph, tarn){
  const fl = [.95, .7, .4, .7][ph], F1 = tarn ? ['#E8DCFF', '#A98CE0', '#6A4FA8'] : ['#FFF3D2', '#E8C88A', '#A87E48'];
  for (const s of [-1, 1]) {
    g.save(); g.scale(s * fl, 1);
    g.fillStyle = radial(8, -2, 1, 14, [[0, F1[0]], [.6, F1[1]], [1, F1[2]]]); g.strokeStyle = tarn ? '#48307E' : '#6E4C22'; g.lineWidth = 1.1;
    sz_oval(g, 6.5, 6, 6.8, 5.2, .5); g.fill(); g.stroke(); sz_oval(g, 9, -3, 10.5, 7, -.4); g.fill(); g.stroke();
    g.fillStyle = tarn ? '#5A3FA0' : '#B0622A'; sz_kreis(g, 11, -4, 2.6); g.fill(); g.fillStyle = '#FFFFFF'; sz_kreis(g, 11, -4, 1.1); g.fill();
    g.restore();
  }
  g.fillStyle = linear(0, -8, 0, 9, [[0, tarn ? '#7A62B4' : '#A07A4E'], [1, tarn ? '#3E2C70' : '#5A3E22']]); sz_oval(g, 0, 1, 3.4, 8.4); g.fill(); sz_kreis(g, 0, -7, 4.4); g.fill();
  for (const s of [-1, 1]) { g.fillStyle = '#FFFFFF'; sz_kreis(g, s * 2, -8, 2); g.fill(); g.fillStyle = '#1E1418'; sz_kreis(g, s * 2, -8.6, 1.1); g.fill(); }
  g.strokeStyle = tarn ? '#3E2C70' : '#5A3E22'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -11); g.quadraticCurveTo(-4, -15, -6.5, -15); g.moveTo(1, -11); g.quadraticCurveTo(4, -15, 6.5, -15); g.stroke();
}
function sz_wagenBild(g, ph, kaputt){
  // geklaute Brotkiste auf Rädern, vorne ziehen zwei Mäuse
  g.fillStyle = '#2E1C10'; for (const a of [-13, 9]) for (const s of [-1, 1]) { sz_rr(g, a - 5, s * 14 - 3, 10, 6, 2.5); g.fill(); g.fillStyle = '#8A8F98'; g.fillRect(a - 4 + ph * 2, s * 14 - 2, 1.6, 4); g.fillStyle = '#2E1C10'; }
  g.strokeStyle = '#C9A46A'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(16, -5); g.lineTo(24, -6); g.moveTo(16, 5); g.lineTo(24, 6); g.stroke();
  g.fillStyle = linear(0, -14, 0, 14, [[0, '#D9A05E'], [1, '#8A5428']]); g.strokeStyle = '#4A2810'; g.lineWidth = 1.6; sz_rr(g, -21, -13, 39, 26, 4); g.fill(); g.stroke();
  g.fillStyle = '#4A2810'; sz_rr(g, -17, -9.5, 31, 19, 3); g.fill();
  const kopf = (px, py, r, [h, m, d]) => { g.fillStyle = m; for (const s of [-1, 1]) { sz_kreis(g, px - r * .5, py + s * r * .85, r * .5); g.fill(); } g.fillStyle = radial(px, py, 1, r * 1.2, [[0, h], [1, m]]); sz_kreis(g, px, py, r); g.fill(); g.strokeStyle = d; g.lineWidth = .8; g.stroke(); g.fillStyle = '#1E1418'; for (const s of [-1, 1]) { sz_kreis(g, px + r * .45, py + s * r * .4, r * .2); g.fill(); } g.fillStyle = '#F0606E'; sz_kreis(g, px + r * .95, py, r * .22); g.fill(); };
  kopf(-9, -3, 6.4, SZ_FELL.dick); kopf(4, 3, 6.4, SZ_FELL.dick); kopf(-9, 6, 3.6, SZ_FELL.ratte); kopf(6, -5.5, 3.6, SZ_FELL.ratte);
  g.fillStyle = linear(0, 9, 0, 14, [[0, '#E9BC80'], [1, '#A46A34']]); g.fillRect(-20, 9.4, 37, 3); g.fillRect(-20, -12.4, 37, 3);
  if (kaputt) { g.strokeStyle = '#2E1608'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, 13); g.lineTo(-10, 7); g.lineTo(-13, 3); g.moveTo(9, -13); g.lineTo(6, -7); g.lineTo(11, -4); if (kaputt > 1) { g.moveTo(17, 4); g.lineTo(10, 1); g.moveTo(-21, -5); g.lineTo(-14, -2); } g.stroke(); }
}
/** Schädling malen (t.p = Punkt auf der Spur) */
function sz_tierMalen(t, zeit){
  const p = t.p; if (!p) return; const drei = SPIELE.schutz.drei; if (drei && !(t.starr > 0)) return;
  const st = t.starr > 0 ? 0 : 1, ph = Math.floor((t.d * (SZ_TIERE[t.art].boss ? .1 : .22) + t.seed * 4) % 4 + 4) % 4 * st, d = SZ_TIERE[t.art];
  if (d.luft) {
    if (drei) return;
    const pf = Math.floor(zeit * 22 + t.seed * 9) % 4;
    bodenSchatten(p.x + 5, p.y + 7, 10, 4, .3);
    x.save(); x.translate(t.x, t.y); x.rotate(p.w + Math.PI / 2); if (d.tarn && !t.sicht) x.globalAlpha = .26 + .12 * Math.sin(zeit * 5 + t.seed * 9);
    const b = sz_bild('motte' + pf + (d.tarn || d.boss ? 't' : ''), 46, (g) => sz_motteBild(g, pf, d.tarn || d.boss)), s = (1 + t.treffer * .22) * SZ_SKAL[t.art]; x.scale(s, s); sz_stempel(b, 0, 0); if (d.boss) { x.fillStyle = '#FFC72C'; x.strokeStyle = '#8A5A00'; x.lineWidth = .8; x.beginPath(); x.moveTo(-4, -9); x.lineTo(-5, -15); x.lineTo(-2, -12); x.lineTo(0, -16); x.lineTo(2, -12); x.lineTo(5, -15); x.lineTo(4, -9); x.closePath(); x.fill(); x.stroke(); } x.restore(); return;
  }
  const sk = SZ_SKAL[t.art];
  if (!drei) {
  if (t.kleb > 0) { x.fillStyle = 'rgba(246,190,40,.6)'; sz_oval(x, p.x, p.y + 2, 13 * sk, 9 * sk); x.fill(); x.fillStyle = 'rgba(255,245,180,.7)'; sz_kreis(x, p.x - 7 * sk, p.y - 1, 2); x.fill(); }
  x.fillStyle = 'rgba(40,20,5,.24)'; sz_oval(x, p.x + 1.5, p.y + 4 * sk, 13 * sk, 7.5 * sk); x.fill();
  x.save(); x.translate(p.x, p.y); x.rotate(p.w); x.scale(sk * (1 + t.treffer * .2), sk * (1 - t.treffer * .12));
  let b;
  if (t.art === 'kaefer' || t.art === 'panzer') { const pz = t.panzer > 0; b = sz_bild('kaefer' + ph + pz, 44, (g) => sz_kaeferBild(g, ph, pz)); }
  else if (t.art.startsWith('schwarm')) b = sz_bild(t.art + ph, 74, (g) => sz_schwarmBild(g, ph, t.art === 'schwarmk'));
  else if (t.art === 'wagen') { const k = t.hp < t.max * .33 ? 2 : t.hp < t.max * .66 ? 1 : 0; b = sz_bild('wagen' + (ph % 2) + k, 56, (g) => sz_wagenBild(g, ph % 2, k)); }
  else b = sz_bild(t.art + ph, 54, (g) => sz_mausBild(g, t.art, ph));
  sz_stempel(b, 0, 0);
  if (t.art === 'dick') { const w = Math.sin(zeit * 6 + t.seed * 9) * .8, kl = sz_bild('maus0', 54, (g) => sz_mausBild(g, 'maus', 0)); for (const s of [-1, 1]) x.drawImage(kl, -16, s * 3.6 - 11 + w * s, 22, 22); }
  if (t.art === 'wagen') { const kl = sz_bild('maus' + ph, 54, (g) => sz_mausBild(g, 'maus', ph)); for (const s of [-1, 1]) x.drawImage(kl, 14, s * 6 - 14, 28, 28); }
  if (t.treffer > .5 && t.art !== 'wagen') { x.globalAlpha = (t.treffer - .5) * 1.2; x.fillStyle = '#FFFFFF'; sz_oval(x, 0, 0, 12, 8); x.fill(); x.globalAlpha = 1; }
  x.restore();
  }
  if (t.starr > 0) { x.fillStyle = t.eis ? 'rgba(170,225,255,.55)' : 'rgba(255,252,240,.5)'; sz_kreis(x, p.x, p.y, 12 * sk); x.fill(); x.fillStyle = '#FFE05A'; for (let i = 0; i < 3; i++) { const a = zeit * 5 + i * 2.1; sz_kreis(x, p.x + Math.cos(a) * 10 * sk, p.y - 9 * sk + Math.sin(a) * 3, 1.6); x.fill(); } }
}
/** Kleines Bild für die Vorschau der nächsten Welle */
function sz_tierIcon(art, px, py, s = 1){
  const foto = SPIELE.schutz.drei && DREI.schutz.foto({ tier: art }); if (foto) { const q = 40 * s; x.drawImage(foto, px - q / 2, py - q / 2 - 1, q, q); return; }
  x.save(); x.translate(px, py); x.scale(s, s);
  if (SZ_TIERE[art].luft) sz_stempel(sz_bild('motte0' + (art === 'motte' ? '' : 't'), 46, (g) => sz_motteBild(g, 0, art !== 'motte')), 0, 1);
  else if (art.startsWith('schwarm')) { x.scale(.75, .75); sz_stempel(sz_bild(art + '0', 74, (g) => sz_schwarmBild(g, 0, art === 'schwarmk')), 0, 0); }
  else if (art === 'kaefer' || art === 'panzer') sz_stempel(sz_bild('kaefer0true', 44, (g) => sz_kaeferBild(g, 0, true)), 0, 0);
  else if (art === 'wagen') { x.scale(.8, .8); sz_stempel(sz_bild('wagen00', 56, (g) => sz_wagenBild(g, 0, 0)), 0, 0); }
  else { const k = SZ_TIERE[art].boss ? 1.25 : art === 'dick' ? 1.1 : .9; x.scale(k, k); sz_stempel(sz_bild(art + '0', 54, (g) => sz_mausBild(g, art, 0)), 0, 0); }
  x.restore();
}
