// ───────── Backstuben-Chaos: Einkaufen zwischen den Tagen, Karten, Kassenbon ─────────
/** Einrichtung: wird mit Geld gekauft, gilt bis zum Ende der Runde und ist in der Backstube zu sehen */
const CH_EINR = {
  ofen: { n: ['Dritter Ofen', 'Vierter Ofen'], z: 'Mehr auf einmal', p: [50, 220] },
  uhr: { n: ['Backuhr', 'Profi-Backuhr'], z: 'Mehr Zeit im Grünen', p: [60, 150] },
  auslage: { n: ['Große Auslage'], z: '6 statt 4 Plätze', p: [70] },
  deko: { n: ['Blumen', 'Brotkörbe', 'Goldlampen'], z: 'Kunden warten gern', p: [45, 110, 230] },
  umluft: { n: ['Umluft', 'Gold-Umluft'], z: 'Alles backt schneller', p: [80, 180] },
  glas: { n: ['Trinkgeldglas', 'Mehr Trinkgeld', 'Volles Glas'], z: '10 % mehr Geld', p: [75, 170, 330] },
  teigi: { n: ['Teigi-Kurs', 'Teigi-Meister'], z: 'Teigi hilft länger', p: [65, 150] },
  blech: { n: ['Doppelblech'], z: 'Zwei Stück pro Ofen', p: [380] },
};
const CH_REIHE = Object.keys(CH_EINR);
/** Deine Bäckerei (Version 308): wächst über alle Runden, die Vorteile gelten im Feierabend-Modus */
const CH_STUFEN = [[3, 'Blumen am Fenster'], [5, 'Teigi hilft länger'], [8, 'Backuhr'], [10, 'Brötchenstation'], [15, 'Dritter Ofen'], [20, 'Umluft'], [25, 'Eigener Mitarbeiter'], [30, 'Zweite Filiale'], [40, 'Große Bestellungen'], [50, 'Eigene Produktionshalle']];
const ch_stufe = () => erfStufe('chaos', 10, 4, 50);
const ch_neuAb = (st) => CH_STUFEN.find(([n]) => n > st);
/** Karten: gibt es geschenkt nach jedem zweiten Tag */
const CH_VERB = {
  geduld: { n: 'Nette Worte', z: ['Kunden warten', '20 % länger'], max: 2, sym: () => ch_artZeichenGross('kind') },
  leben: { n: 'Extra-Herz', z: ['Ein Herz mehr,', 'gleich aufgefüllt'], max: 2, sym: () => SYM.herz() },
  gold: { n: 'Goldene Hand', z: ['Perfekt gebacken', 'bringt doppelt'], max: 2, sym: () => SYM.stern() },
  stoss: { n: 'Stoßzeit-Profi', z: ['In der Stoßzeit', 'noch mehr Geld'], max: 2, sym: () => SYM.blitz() },
  laune: { n: 'Gute Laune', z: ['Teigi hilft', 'viel öfter'], max: 2, sym: () => teigi(0, 18, 38) },
  vorrat: { n: 'Frühschicht', z: ['Morgens liegt', 'schon Ware bereit'], max: 1, sym: () => SYM.kiste() },
  ruhig: { n: 'Ruhige Zeit', z: ['Kunden kommen', 'etwas seltener'], max: 1, sym: () => SYM.uhr() },
};
function ch_artZeichenGross(art){ x.save(); x.scale(1.7, 1.7); ch_artZeichen(art, 0, 0, 0); x.restore(); }

/** Bild für die Einrichtung, Mitte (0, 0), etwa 40 breit */
function ch_einrBild(k, zeit){
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (k === 'ofen') { rr(-16, -18, 32, 36, 6); x.fillStyle = linear(-16, 0, 16, 0, [[0, '#8E99A4'], [.3, '#E4EAEF'], [1, '#6E7884']]); x.fill(); rr(-12, -15, 24, 5, 2); x.fillStyle = '#2A2E34'; x.fill(); rr(-12, -7, 24, 17, 4); x.fillStyle = radial(0, 8, 1, 18, [[0, '#FFD070'], [1, '#B4501A']]); x.fill(); ch_ware(1, 0, 0, 3, .36, 1, { schat: false }); rr(-10, 12, 20, 2.6, 1.3); x.fillStyle = '#FFFFFF'; x.fill(); }
  if (k === 'uhr') { rr(-20, -13, 40, 26, 6); x.fillStyle = linear(0, -13, 0, 13, [[0, '#4A525C'], [1, '#22262C']]); x.fill(); rr(-16, -9, 32, 18, 3); x.fillStyle = '#102A18'; x.fill(); text('0:03', 0, .5, { gr: 13, farbe: '#6BF08A', schat: false }); }
  if (k === 'auslage') { rr(-20, -13, 40, 27, 4); x.fillStyle = '#FFF3D6'; x.fill(); ch_ware(1, 1, -9, 3, .38, 1, { schat: false }); ch_ware(2, 0, 9, 3, .34, 1, { schat: false }); x.fillStyle = 'rgba(190,225,238,.4)'; rr(-20, -13, 40, 27, 4); x.fill(); x.strokeStyle = '#C08A2C'; x.lineWidth = 3; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-14, 6); x.lineTo(-4, -8); x.stroke(); }
  if (k === 'deko') { for (let i = 0; i < 9; i++) { const a = -Math.PI * (.08 + i * .105); x.fillStyle = i % 2 ? '#4E9A52' : '#2F7A3E'; x.beginPath(); x.ellipse(Math.cos(a) * 9, 0 + Math.sin(a) * 9, 8, 4, a, 0, 7); x.fill(); } x.fillStyle = '#F07C9A'; for (const [a, d] of [[-9, -10], [8, -11], [0, -16]]) { for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(a + Math.cos(i * 1.26) * 3, d + Math.sin(i * 1.26) * 3, 2.4, 0, 7); x.fill(); } } x.fillStyle = '#FFE08A'; for (const [a, d] of [[-9, -10], [8, -11], [0, -16]]) { x.beginPath(); x.arc(a, d, 1.8, 0, 7); x.fill(); } x.fillStyle = linear(-11, 0, 11, 0, [[0, '#D27A48'], [.4, '#EFA06E'], [1, '#93451F']]); x.beginPath(); x.moveTo(-12, 2); x.lineTo(12, 2); x.lineTo(8, 18); x.lineTo(-8, 18); x.fill(); }
  if (k === 'umluft') { x.fillStyle = radial(0, 0, 2, 18, [[0, '#5C6670'], [1, '#262B31']]); x.beginPath(); x.arc(0, 0, 18, 0, 7); x.fill(); ch_luefter(0, 0, 14, zeit * 5); }
  if (k === 'glas') { rr(-12, -15, 24, 31, 5); x.fillStyle = 'rgba(205,232,243,.85)'; x.fill(); for (let i = 0; i < 12; i++) ch_muenze(-7 + (i % 3) * 7, 11 - Math.floor(i / 3) * 5, 4); x.strokeStyle = 'rgba(80,120,140,.7)'; x.lineWidth = 1.4; rr(-12, -15, 24, 31, 5); x.stroke(); rr(-13.5, -19, 27, 6, 2.5); x.fillStyle = '#B07A45'; x.fill(); }
  if (k === 'teigi') teigi(0, 20, 42);
  if (k === 'blech') { ch_ware(1, 0, -9, -4, .55, 1, { schat: false }); ch_ware(1, 1, 10, -4, .55, 1, { schat: false }); rr(-22, 5, 44, 6, 3); x.fillStyle = linear(0, 5, 0, 11, [[0, '#E4EAEF'], [1, '#6E7884']]); x.fill(); }
}
function ch_luefter(cx, cy, r, w){ x.save(); x.translate(cx, cy); x.rotate(w); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = '#D5DEE6'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * .7, -r * .55, r, 0); x.quadraticCurveTo(r * .5, r * .12, 0, 0); x.fill(); } x.fillStyle = '#8C98A4'; x.beginPath(); x.arc(0, 0, r * .22, 0, 7); x.fill(); x.restore(); }

// ── Laden-Seite ──
const ch_kachel = (i) => ({ x: 8 + (i % 2) * 174, y: 88 + Math.floor(i / 2) * 78, w: 170, h: 72 });
const CH_WEITER = { x: 60, y: 420, w: 240, h: 48 };
function ch_ladenMalen(S, zeit){
  const a = Math.min(1, S.phaseT * 4);
  x.fillStyle = `rgba(38,18,6,${.95 * a})`; VOLL(); x.save(); x.globalAlpha = a;
  text('Einkaufen', 12, 68, { gr: 23, farbe: '#FFE08A', schrift: 'Fraunces', ausr: 'left' });
  const kt = String(S.kasse); x.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif'; const kw = x.measureText(kt).width + 44; rr(W - 10 - kw, 54, kw, 28, 14); x.fillStyle = linear(0, 54, 0, 82, [[0, '#FFFBF2'], [1, '#FFE7B8']]); x.fill(); ch_muenze(W - 10 - kw + 16, 68, 9); text(kt, W - 22, 68.5, { gr: 18, farbe: F.braun, ausr: 'right', schat: false });
  const tipp = S.kaufTipp();
  CH_REIHE.forEach((k, i) => {
    const d = CH_EINR[k], st = S.einr[k], voll = st >= d.p.length, preis = d.p[st], geht = !voll && S.kasse >= preis, r = ch_kachel(i), t = klemm((S.phaseT - i * .04) * 4, 0, 1), hu = S.kaufT && S.kaufK === k ? S.kaufT : 0;
    x.save(); x.translate(r.x + r.w / 2, r.y + r.h / 2 + (1 - ease.aus(t)) * 30); x.scale(1 + hu * .05, 1 + hu * .05); x.globalAlpha = a * t;
    x.fillStyle = 'rgba(0,0,0,.3)'; rr(-r.w / 2, -r.h / 2 + 3, r.w, r.h, 13); x.fill();
    x.fillStyle = voll ? linear(0, -36, 0, 36, [[0, '#E3F2DA'], [1, '#C5E2B8']]) : geht ? linear(0, -36, 0, 36, [[0, '#FFFDF6'], [1, '#FFE9BE']]) : linear(0, -36, 0, 36, [[0, '#E6D8C2'], [1, '#CDB897']]); rr(-r.w / 2, -r.h / 2, r.w, r.h, 13); x.fill();
    if (geht) { const pu = tipp === k ? .5 + .5 * Math.sin(zeit * 5) : 0; x.strokeStyle = tipp === k ? `rgba(255,180,0,${.55 + pu * .45})` : '#E0B54A'; x.lineWidth = tipp === k ? 3.4 : 1.6; x.stroke(); }
    x.save(); x.translate(-r.w / 2 + 29, -6); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.fill(); if (!voll && !geht) x.globalAlpha = a * t * .65; ch_einrBild(k, zeit); x.restore();
    const n = d.n[Math.min(st, d.n.length - 1)];
    text(n, -r.w / 2 + 58, -r.h / 2 + 15, { gr: n.length > 13 ? 12 : 13, farbe: F.braun, ausr: 'left', schat: false });
    text(d.z, -r.w / 2 + 58, -r.h / 2 + 31, { gr: 10.5, farbe: '#5E4830', art: '700', ausr: 'left', schat: false });
    for (let j = 0; j < d.p.length; j++) { x.fillStyle = j < st ? '#3DAA55' : 'rgba(75,42,20,.22)'; x.beginPath(); x.arc(-r.w / 2 + 29 + (j - (d.p.length - 1) / 2) * 10, r.h / 2 - 8, 3.4, 0, 7); x.fill(); }
    const bx = -r.w / 2 + 58, by = r.h / 2 - 28, bw = 104, bh = 22;
    if (voll) text('Gekauft', bx + 2, by + 11, { gr: 13, farbe: '#23773A', ausr: 'left', schat: false });
    else { rr(bx, by, bw, bh, 11); x.fillStyle = geht ? linear(0, by, 0, by + bh, [[0, '#4CC068'], [1, '#2A8A42']]) : 'rgba(75,42,20,.28)'; x.fill(); ch_muenze(bx + 14, by + 11, 7); text(geht ? `Kaufen ${preis}` : `Fehlen ${preis - S.kasse}`, bx + 59, by + 11.5, { gr: 12, farbe: geht ? '#FFFFFF' : '#4B2A14', schat: false }); }
    x.restore();
  });
  const neu = S.neuAm(S.tag + 1);
  if (neu) text('Morgen neu: ' + neu.kurz, W / 2, 407, { gr: 12, farbe: '#FFE3A8', art: '700' });
  const w = CH_WEITER, pu = tipp ? 0 : .5 + .5 * Math.sin(zeit * 5);
  x.fillStyle = 'rgba(0,0,0,.35)'; rr(w.x, w.y + 3, w.w, w.h, 24); x.fill(); rr(w.x - pu * 2, w.y - pu, w.w + pu * 4, w.h + pu * 2, 25); x.fillStyle = linear(0, w.y, 0, w.y + w.h, [[0, '#FFD95A'], [1, '#F2AE00']]); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; rr(w.x + 14, w.y + 4, w.w - 28, 6, 3); x.fill();
  text(`Tag ${S.tag + 1} öffnen`, W / 2, w.y + 25, { gr: 18, farbe: F.braun, schat: false });
  x.restore();
}
/** Kassenbon am Feierabend */
function ch_bonMalen(S, zeit){
  const T = S.phaseT, a = Math.min(1, T * 3), b = S.bon; if (!b) return;
  x.fillStyle = `rgba(30,15,5,${.7 * a})`; VOLL();
  const w = 236, h = 338, raus = ease.aus(klemm(T / .7, 0, 1)), px = W / 2 - w / 2, py = 76;
  // Drucker
  rr(px - 16, py - 20, w + 32, 26, 9); x.fillStyle = linear(0, py - 20, 0, py + 6, [[0, '#5A636D'], [1, '#262B31']]); x.fill(); rr(px - 4, py - 4, w + 8, 6, 3); x.fillStyle = '#0E1013'; x.fill(); x.fillStyle = '#5BE07A'; x.beginPath(); x.arc(px + w + 4, py - 12, 2.6, 0, 7); x.fill();
  x.save(); x.beginPath(); x.rect(0, py - 1, W, H); x.clip(); x.translate(0, (raus - 1) * h);
  x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(px + 3, py, w, h); x.beginPath(); x.moveTo(px, py - 4); x.lineTo(px + w, py - 4); x.lineTo(px + w, py + h - 6); const zack = 18; for (let i = 0; i <= zack; i++) x.lineTo(px + w - i * w / zack, py + h - (i % 2 ? 0 : 7)); x.closePath(); x.fillStyle = linear(0, py, 0, py + h, [[0, '#E9E0CE'], [.08, '#FFFDF7'], [1, '#FBF3E2']]); x.fill();
  text('Kassenbon', W / 2, py + 25, { gr: 21, farbe: F.braun, schrift: 'Fraunces', schat: false });
  text(`Feierabend, Tag ${S.tag}`, W / 2, py + 44, { gr: 12, farbe: '#7A6450', art: '700', schat: false });
  const strich = (yy) => { x.strokeStyle = 'rgba(75,42,20,.35)'; x.lineWidth = 1; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(px + 16, yy); x.lineTo(px + w - 16, yy); x.stroke(); x.setLineDash([]); };
  strich(py + 57);
  const zeilen = [['Kunden bedient', b.kunden], ['Perfekt gebacken', b.perfekt], ['Beste Kombo', b.kombo > 1 ? '× ' + b.kombo : '–'], ['Einnahmen', b.geld], ['Sterne-Bonus', '+' + b.bonus]];
  zeilen.forEach(([l, v], j) => { if (T < .6 + j * .15) return; const yy = py + 74 + j * 22; text(l, px + 18, yy, { gr: 13, farbe: '#5E4830', art: '700', ausr: 'left', schat: false }); text(String(v), px + w - 18, yy, { gr: 14, farbe: j === 4 ? '#23773A' : F.braun, ausr: 'right', schat: false }); });
  strich(py + 178);
  if (T > 1.35) { text('In der Kasse', px + 18, py + 195, { gr: 14.5, farbe: F.braun, ausr: 'left', schat: false }); ch_muenze(px + w - 24, py + 195, 8); text(String(S.kasse), px + w - 38, py + 195.5, { gr: 18, farbe: F.braun, ausr: 'right', schat: false }); }
  for (let i = 0; i < 3; i++) { const t = klemm((T - 1.5 - i * .35) * 4, 0, 1), sx = W / 2 + (i - 1) * 58, sy = py + 244 - (i === 1 ? 6 : 0); x.beginPath(); x.save(); ch_stern(sx, sy, 23, false); x.strokeStyle = 'rgba(120,80,30,.35)'; x.stroke(); x.restore(); if (i < b.sterne && t > 0) { x.save(); x.translate(sx, sy); const q = 1 + (1 - ease.aus(t)) * 1.6; x.globalAlpha = t; x.scale(q, q); ch_stern(0, 0, 23, true); x.restore(); } text(String(b.ziele[i]), sx, sy + 34, { gr: 11, farbe: '#7A6450', art: '700', schat: false }); }
  if (T > 2.2) text(['Morgen klappt es besser!', 'Ein guter Tag!', 'Richtig stark!', 'Meisterhaft gebacken!'][b.sterne], W / 2, py + 303, { gr: 13.5, farbe: b.sterne ? '#23773A' : '#8A5A20', schat: false });
  x.restore();
  if (T > 1.6) { x.globalAlpha = .65 + .35 * Math.sin(zeit * 4); text('Tippen für weiter', W / 2, 448, { gr: 14, farbe: '#FFE08A' }); x.globalAlpha = 1; }
}
