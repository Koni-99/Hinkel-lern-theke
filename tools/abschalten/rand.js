// ═══ Vollbild am Handy (Version 299): jede Welt geht oben und unten weiter ═══
// rand(t) malt VOR dem Spiel die Streifen von -OBEN bis 0 und von H bis H + UNTEN. Einmal gemalt, dann nur noch kopiert.
const rd_r = zufallFest;
function rd_dunkel(y0, y1, hoch, a = .55){ x.fillStyle = hoch ? linear(0, y1, 0, y0, [[0, 'rgba(24,11,3,0)'], [.35, `rgba(24,11,3,${a * .35})`], [1, `rgba(24,11,3,${a})`]]) : linear(0, y0, 0, y1, [[0, 'rgba(24,11,3,0)'], [.35, `rgba(24,11,3,${a * .4})`], [1, `rgba(24,11,3,${a})`]]); x.fillRect(0, y0, W, y1 - y0); }
/** Ziegelwand, Reihen von der Kante aus gezählt; Muster wiederholt sich nach 360 */
function rd_ziegel(y0, y1, farben, fuge, kante, rh = 13, bw = 30){
  x.fillStyle = fuge; x.fillRect(0, y0, W, y1 - y0); const n = Math.round(W / bw);
  for (let r = Math.floor((y0 - kante) / rh); kante + r * rh < y1; r++) for (let k = -1; k < n; k++) { const z = rd_r(((k + n) % n) * 3 + (r + 90) * 17), px = k * bw + (r & 1 ? bw / 2 : 0); x.fillStyle = farben[Math.floor(z * farben.length)]; x.fillRect(px + 1, kante + r * rh + 1, bw - 2, rh - 2); if (px + bw > W) x.fillRect(px + 1 - W, kante + r * rh + 1, bw - 2, rh - 2); x.fillStyle = 'rgba(255,235,205,.13)'; x.fillRect(px + 1, kante + r * rh + 1, bw - 2, 1.4); }
}
function rd_bretter(y0, y1, f1, f2, breite = 30, dx = 0){
  x.fillStyle = f1; x.fillRect(0, y0, W, y1 - y0);
  for (let k = -1; k * breite + dx < W; k++) { const px = k * breite + dx; x.fillStyle = `rgba(${rd_r(k + 40) < .5 ? '255,225,170' : '50,24,8'},${.05 + rd_r(k + 44) * .09})`; x.fillRect(px, y0, breite - 1, y1 - y0); x.fillStyle = f2; x.fillRect(px + breite - 1, y0, 1.4, y1 - y0); }
}
function rd_himmel(y0, y1, unten, oben, wolken = true){
  x.fillStyle = linear(0, y1, 0, y0, [[0, unten], [1, oben]]); x.fillRect(0, y0, W, y1 - y0);
  if (wolken) for (const [px, f, s] of [[70, .72, 1], [250, .45, .8], [150, .18, .62]]) { const py = y0 + (y1 - y0) * f; x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); for (const [a, b, r] of [[-24, 5, 13], [-6, -5, 19], [16, 0, 16], [32, 6, 10]]) { x.moveTo(px + a * s + r * s, py + b * s); x.arc(px + a * s, py + b * s, r * s, 0, 7); } x.fill(); }
}
/** Brett an der Wand mit Broten, Säcken und Teiggläsern */
function rd_regal(px, py, w, was){
  x.fillStyle = 'rgba(30,12,2,.32)'; x.fillRect(px + 3, py + 8, w, 7); holz(px, py, w, 8, 2, '#B98450', '#6E4524');
  const n = was.length; was.forEach((a, i) => { const cx = px + (i + .5) * w / n; if (a === 'sack') rd_sack(cx, py, 1); else if (a === 'glas') rd_glas(cx, py); else if (a) { const [bw, bh] = { baguette: [52, 13], brezel: [34, 24], broetchen: [30, 18], laib: [44, 30], krusti: [42, 26], stuten: [46, 26] }[a]; brot(a, cx, py - bh / 2 + 1, bw, bh, { schatten: false }); } });
}
function rd_sack(cx, by, s){ x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = linear(-16, 0, 16, 0, [[0, '#F4EBDA'], [1, '#C6B692']]); x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(-19, -20, -9, -34); x.lineTo(-12, -40); x.lineTo(12, -40); x.lineTo(9, -34); x.quadraticCurveTo(19, -20, 14, 0); x.closePath(); x.fill(); x.fillStyle = '#C7502A'; x.fillRect(-9, -35, 18, 2.4); text('MEHL', 0, -16, { gr: 7.5, farbe: '#8A6A3A', schat: false }); x.restore(); }
function rd_glas(cx, by){ x.fillStyle = linear(cx - 10, 0, cx + 10, 0, [[0, '#FBEFD2'], [1, '#D9BE88']]); rr(cx - 10, by - 25, 20, 25, 5); x.fill(); x.fillStyle = '#EED9A8'; rr(cx - 9, by - 15, 18, 14, 4); x.fill(); x.fillStyle = '#C98A00'; rr(cx - 11, by - 30, 22, 7, 2.5); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(cx - 6, by - 21, 2.4, 15); }
/** Dachboden: Sparren, dunkle Bretter, an Haken hängen Brezeln und Körbe */
function rd_dachboden(y0, y1, f1 = '#7A5230'){
  rd_bretter(y0, y1, f1, 'rgba(40,18,5,.45)', 36);
  for (const px of [30, 210]) { x.save(); x.translate(px, y1); x.rotate(-.5); holz(-7, -(y1 - y0) * 1.4, 14, (y1 - y0) * 1.5, 2, '#94623A', '#5A3518'); x.restore(); x.save(); x.translate(px + 120, y1); x.rotate(.5); holz(-7, -(y1 - y0) * 1.4, 14, (y1 - y0) * 1.5, 2, '#94623A', '#5A3518'); x.restore(); }
  rd_dunkel(y0, y1, true, .62);
  const qy = y1 - 62; holz(0, qy, W, 11, 0, '#A8703F', '#64401F'); x.fillStyle = 'rgba(30,12,2,.3)'; x.fillRect(0, qy + 11, W, 5);
  [['brezel', 44], ['korb', 116], ['brezel', 190], ['kelle', 250], ['brezel', 318]].forEach(([a, px], i) => { const l = 10 + (i % 2) * 5; x.strokeStyle = '#3E2612'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, qy + 10); x.lineTo(px, qy + 10 + l); x.stroke(); const cy = qy + 10 + l;
    if (a === 'brezel') brot('brezel', px, cy + 11, 34, 24, { schatten: false }); else if (a === 'korb') { x.strokeStyle = '#8A5A2C'; x.lineWidth = 2.5; x.beginPath(); x.arc(px, cy + 12, 14, Math.PI, 0); x.stroke(); x.fillStyle = linear(0, cy + 11, 0, cy + 28, [[0, '#D9A566'], [1, '#9A6A34']]); rr(px - 18, cy + 11, 36, 16, 6); x.fill(); x.strokeStyle = 'rgba(90,50,15,.45)'; x.lineWidth = 1; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(px - 14 + k * 6, cy + 12); x.lineTo(px - 14 + k * 6, cy + 26); x.stroke(); } }
    else { x.fillStyle = '#C08A54'; rr(px - 2.5, cy, 5, 20, 2); x.fill(); x.beginPath(); x.ellipse(px, cy + 26, 8, 10, 0, 0, 7); x.fill(); } });
}
/** Keller unter dem Boden: Kante, Ziegel, Regal mit Vorräten */
function rd_keller(y0, y1, kante = ['#A9743F', '#5E3A1C'], ziegel = ['#8A5A40', '#7D4F37', '#956349'], fuge = '#5A3826', regal = true){
  rd_ziegel(y0, y1, ziegel, fuge, y0 + 14); holz(0, y0, W, 13, 0, kante[0], kante[1]); x.fillStyle = linear(0, y0 + 13, 0, y0 + 34, [[0, 'rgba(20,8,2,.55)'], [1, 'rgba(20,8,2,0)']]); x.fillRect(0, y0 + 13, W, 21);
  if (regal && y1 - y0 > 74) { rd_regal(14, y0 + 68, 150, ['sack', 'laib', 'glas', 'sack']); rd_regal(196, y0 + 68, 150, ['glas', 'krusti', 'sack', 'glas']); }
  if (regal && y1 - y0 > 135) { rd_regal(14, y0 + 126, 150, ['stuten', 'sack', 'baguette']); rd_regal(196, y0 + 126, 150, ['sack', 'broetchen', 'brezel', 'sack']); }
  rd_dunkel(y0, y1, false, .72);
}
/** Unter der Straße: Pflaster-Kante, Erde mit Steinen */
function rd_erde(y0, y1, oben){
  x.fillStyle = oben; x.fillRect(0, y0, W, 20); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, y0 + 18, W, 3); x.fillStyle = linear(0, y0 + 20, 0, y1, [[0, '#8A6240'], [1, '#4A2F1B']]); x.fillRect(0, y0 + 20, W, y1 - y0);
  for (let i = 0; i < 46; i++) { const r = 3 + rd_r(i + 5) * 8, px = 12 + rd_r(i) * (W - 24), py = y0 + 32 + rd_r(i + 60) * (y1 - y0 - 34); x.fillStyle = ['#A58A6A', '#7A5A3C', '#B79C7A'][i % 3]; x.beginPath(); x.ellipse(px, py, r, r * .7, rd_r(i + 9) * 3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,215,.2)'; x.beginPath(); x.ellipse(px - r * .2, py - r * .25, r * .5, r * .22, 0, 0, 7); x.fill(); }
  rd_dunkel(y0 + 20, y1, false, .6);
}
/** Holzschrank mit Schubladen (unter Theke und Werkbank) */
function rd_schrank(y0, y1, f1 = '#7A4A26', f2 = '#4A2A14'){
  x.fillStyle = linear(0, y0, 0, y1, [[0, f1], [1, f2]]); x.fillRect(0, y0, W, y1 - y0); x.fillStyle = 'rgba(20,8,2,.35)'; x.fillRect(0, y0, W, 4);
  for (let r = 0; y0 + 12 + r * 54 < y1; r++) for (let k = 0; k < 3; k++) { const px = 10 + k * 116, py = y0 + 12 + r * 54; rr(px, py, 108, 46, 7); x.fillStyle = 'rgba(255,215,160,.08)'; x.fill(); x.strokeStyle = 'rgba(25,10,2,.5)'; x.lineWidth = 2; x.stroke(); x.fillStyle = linear(0, py + 17, 0, py + 26, [[0, '#FFD977'], [1, '#A8740A']]); rr(px + 42, py + 18, 24, 7, 3.5); x.fill(); }
  rd_dunkel(y0, y1, false, .5);
}
/** Streifen, der mitläuft (Breite 360, wiederholt) */
function rd_band(key, y0, y1, versatz, malen, x0 = 0, x1 = W){
  if (y1 - y0 < 1 || x1 <= x0) return; const o = ((versatz % W) + W) % W; x.save(); x.beginPath(); x.rect(x0, y0 - 14, x1 - x0, y1 - y0 + 28); x.clip();
  x.translate(-o, 0); randBild(key, y0, y1, malen); x.translate(W - .4, 0); randBild(key, y0, y1, malen); x.restore();
}
const rd_unten = () => H + UNTEN + 12, rd_oben = () => -OBEN - 12;

// ── Teigi-Lauf ──
const RD_LAUF = {
  backstube: [(a, b) => rd_dachboden(a, b), (a, b) => rd_keller(a, b)],
  laden: [(a, b) => rd_dachboden(a, b, '#8A6038'), (a, b) => rd_keller(a, b, ['#C98458', '#7A4426'])],
  strasse: [(a, b) => rd_himmel(a, b, '#7FB8E6', '#4F93CF'), (a, b) => rd_erde(a, b, '#4E535E')],
  markt: [(a, b) => rd_himmel(a, b, '#8CC3EA', '#5A9FD6'), (a, b) => rd_erde(a, b, '#8D8172')],
  altstadt: [(a, b) => rd_himmel(a, b, '#7DB9E8', '#4F93CF'), (a, b) => rd_erde(a, b, '#8D8172')],
  rhein: [(a, b) => rd_himmel(a, b, '#6FA9D6', '#4A7FAE'), (a, b) => rd_erde(a, b, '#8D8172')],
  weihnacht: [(a, b) => { x.fillStyle = linear(0, b, 0, a, [[0, '#17244E'], [1, '#0A1230']]); x.fillRect(0, a, W, b - a); x.fillStyle = '#FFFFFF'; for (let i = 0; i < 40; i++) { x.globalAlpha = .3 + rd_r(i) * .6; x.fillRect(rd_r(i + 5) * W, a + rd_r(i + 50) * (b - a), 1.8, 1.8); } x.globalAlpha = 1; }, (a, b) => rd_erde(a, b, '#B4C3E0')],
  traum: [(a, b) => { x.fillStyle = linear(0, b, 0, a, [[0, '#2B1F6A'], [1, '#140E3C']]); x.fillRect(0, a, W, b - a); x.fillStyle = '#FFF6D8'; for (let i = 0; i < 50; i++) { x.globalAlpha = .3 + rd_r(i) * .6; x.beginPath(); x.arc(rd_r(i + 5) * W, a + rd_r(i + 50) * (b - a), 1 + rd_r(i + 8), 0, 7); x.fill(); } x.globalAlpha = 1; }, (a, b) => { x.fillStyle = linear(0, a, 0, b, [[0, '#A98AD0'], [1, '#3A2A78']]); x.fillRect(0, a, W, b - a); for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,235,250,${.1 + rd_r(i) * .18})`; x.beginPath(); x.ellipse(30 + rd_r(i + 3) * 300, a + 16 + rd_r(i + 9) * (b - a - 20), 34, 10, 0, 0, 7); x.fill(); } }],
  lager: [(a, b) => { rd_ziegel(a, b, ['#C08763', '#B57A57', '#A96E4C'], '#9C6A4C', 0); rd_regal(20, b - 26, 140, ['sack', 'sack', 'sack']); rd_regal(196, b - 26, 140, ['sack', 'glas', 'sack']); rd_dunkel(a, b, true, .6); }, (a, b) => rd_keller(a, b, ['#C9BCA8', '#7E7060'], ['#7C6A5C', '#6F5E51', '#877466'], '#4C3F36')],
};
SPIELE.lauf.rand = function(){
  const weg = (this.weg || 0) + (this.rollen || 0), oi = lauf_ortIndex(weg), n = LAUF_ORTE.length, pxVor = oi > 0 ? LAUF_TX + lauf_grenze(oi) - weg : -9999, pxNach = LAUF_TX + lauf_grenze(oi + 1) - weg;
  const teil = (ort, a, b) => { if (b <= a) return; const drau = LAUF_DRAUSSEN.includes(ort); rd_band('lo_' + ort, rd_oben(), 0, weg * (drau ? .15 : .22), RD_LAUF[ort][0], a, b); rd_band('lu_' + ort, H, rd_unten(), weg, RD_LAUF[ort][1], a, b); };
  if (pxVor > 0) teil(LAUF_ORTE[(oi + n - 1) % n], 0, Math.min(W, pxVor)); teil(LAUF_ORTE[oi % n], Math.max(0, pxVor), Math.min(W, pxNach)); if (pxNach < W) teil(LAUF_ORTE[(oi + 1) % n], Math.max(0, pxNach), W);
};

// ── Backstuben-Chaos ──
SPIELE.chaos.rand = function(){
  randBild('co', rd_oben(), 0, (a, b) => { x.fillStyle = linear(0, a, 0, b, [[0, '#E3C592'], [1, '#F7E7C9']]); x.fillRect(0, a, W, b - a); x.fillStyle = 'rgba(170,120,60,.07)'; for (let i = 0; i < 26; i++) x.fillRect(i * 14, a, 7, b - a);
    rd_regal(14, b - 14, 332, ['laib', 'krusti', 'brezel', 'stuten', 'glas', 'broetchen', 'laib']); if (b - a > 80) rd_regal(14, b - 64, 332, ['stuten', 'baguette', 'glas', 'laib', 'baguette', 'krusti']); if (b - a > 130) rd_regal(14, b - 112, 332, ['sack', 'glas', 'laib', 'sack', 'glas', 'stuten', 'sack']);
    rd_dunkel(a, b, true, .34); });
  randBild('cu', H, rd_unten(), (a, b) => rd_schrank(a, b, '#5A3418', '#2E180A'));
};

// ── Schädlinge abwehren ──
SPIELE.schutz.rand = function(){
  const K = SZ_K, k = K.name; const [w1, w2] = K.wand;
  randBild('so' + k, rd_oben(), 0, (a, b) => {
    if (K.stil === 'wiese') { rd_himmel(a, b, '#CFEAF5', '#6FB4E2'); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#5E9A48' : '#74AE58'; x.beginPath(); x.arc(i * 33, b - 26, 24 + rd_r(i) * 14, 0, 7); x.fill(); } for (let i = 0; i < 19; i++) { const px = i * 20 - 4; x.fillStyle = linear(px, 0, px + 18, 0, [[0, '#D2A46C'], [.6, '#B98450'], [1, '#8A5C34']]); rr(px, b - 26, 18, 44, 7); x.fill(); } return; }
    x.fillStyle = w1; x.fillRect(0, a, W, b - a); for (let r = -1; r * 11 > a - 12; r--) for (let j = -1; j < 13; j++) { x.fillStyle = `rgba(255,235,205,${.05 + rd_r((r + 60) * 9 + j) * .08})`; rr(j * 30 + (r & 1) * 15 + 1, r * 11 + 1, 28, 9, 2); x.fill(); }
    rd_regal(16, b - 16, 150, K.stil === 'stein' ? ['glas', 'sack', 'glas'] : ['laib', 'sack', 'krusti']); rd_regal(194, b - 16, 150, K.stil === 'stein' ? ['sack', 'glas', 'glas'] : ['stuten', 'glas', 'sack']); if (b - a > 130) { rd_regal(16, b - 78, 150, ['sack', 'glas', 'sack']); rd_regal(194, b - 78, 150, ['glas', 'sack', 'laib']); }
    rd_dunkel(a, b, true, .5);
  });
  randBild('su', H, rd_unten(), (a, b) => rd_schrank(a, b, '#5A3218', '#2E180A'));
};

// ── Teig-Schleuder: Kapitel 1 bis 6 ──
const RD_SCHL = [(a, b) => rd_dachboden(a, b, '#6E4826'), (a, b) => { rd_bretter(a, b, '#8C6540', 'rgba(50,25,8,.35)', 30, -8); rd_regal(16, b - 14, 150, ['sack', 'sack', 'sack']); rd_regal(194, b - 14, 150, ['sack', 'glas', 'sack']); rd_dunkel(a, b, true, .6); },
  (a, b) => { x.fillStyle = linear(0, a, 0, b, [[0, '#86AEC2'], [1, '#BFDDEA']]); x.fillRect(0, a, W, b - a); for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(70,115,145,.35)'; x.fillRect(k * 90 - 20, a, 1.5, b - a); } for (const [q, r] of [[-28, 8], [-52, 5]]) { x.fillStyle = linear(0, q - r, 0, q + r, [[0, '#F3FAFC'], [.4, '#B9D2DE'], [1, '#6E93A6']]); x.fillRect(0, q - r, W, r * 2); for (let k = 0; k < 4; k++) { x.fillStyle = '#7F9FB0'; rr(34 + k * 96, q - r - 2, 9, r * 2 + 4, 2); x.fill(); } } x.fillStyle = 'rgba(240,250,255,.9)'; for (let i = 0; i < 26; i++) { const px = i * 14 + 3, l = 4 + rd_r(i) * 12; x.beginPath(); x.moveTo(px - 3, -20); x.lineTo(px + 3, -20); x.lineTo(px, -20 + l); x.fill(); } },
  (a, b) => { rd_ziegel(a, b, ['#6E3F2E', '#643829', '#5A3224'], '#46261B', 0); rd_dunkel(a, b, true, .55); },
  (a, b) => rd_himmel(a, b, '#8CC6E8', '#5AA3D8'),
  (a, b) => { x.fillStyle = '#4A3A52'; x.fillRect(0, a, W, b - a); for (let y = -20; y > a - 20; y -= 20) { x.fillStyle = `rgba(${rd_r(-y) < .5 ? '255,215,190' : '25,12,25'},.08)`; x.fillRect(0, y, W, 19); x.fillStyle = 'rgba(25,10,20,.3)'; x.fillRect(0, y + 19, W, 1.2); } rd_dunkel(a, b, true, .55); }];
SPIELE.schleuder.rand = function(){
  const k = this.kap || 0; randBild('to' + k, rd_oben(), 0, RD_SCHL[k]);
  randBild('tu' + k, H, rd_unten(), k === 4 ? (a, b) => rd_erde(a, b, '#8A7E6C') : (a, b) => rd_keller(a, b, k === 2 ? ['#9FB6C2', '#56707E'] : k === 3 ? ['#8A5A40', '#4A2A1C'] : undefined, k === 2 ? ['#7E95A2', '#738A97', '#8AA1AD'] : k === 5 ? ['#6A4A4A', '#5E4042', '#755252'] : undefined, k === 2 ? '#54697A' : k === 5 ? '#402A30' : undefined));
};
