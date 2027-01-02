// ═══ Teigi-Lauf in 3D (Version 300) ═══ Bahn bei z = 0, Boden y = -LAUF_BODEN; Wände hinten, alles rollt in echter Tiefe vorbei
const L3_B = 360; // Breite eines Wandstücks
const L3_RND = (k) => m3_rausch(k, 7, 3);
/** Schriftbrett */
function l3_brett(w, h, zeilen, o = {}){ return d3_schild(w, h, (g, a, b) => { g.fillStyle = o.grund || '#FFE070'; tour_rr(g, 0, 0, a, b, o.r ?? 6); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.farbe || '#4B2A14'; zeilen.forEach(([t, gr, y, fo]) => { g.font = `800 ${gr}px ${fo ? '"Fraunces",Georgia,serif' : '"Plus Jakarta Sans",sans-serif'}`; g.fillText(t, a / 2, y, a - 8); }); }, { durch: true, k: o.k || 4 }); }
function l3_kleinbrot(g, a, px, py, pz, ry = 0, s = 1, rx = 0){ const b = d3_modell('br_' + a, () => m3_brotNormal(a)).clone(); b.position.set(px, py - m3_unten('br_' + a, b, rx) * s, pz); b.rotation.set(rx, ry, 0); b.scale.setScalar(s); g.add(b); }
const L3_BROT = ['krusti', 'laib', 'stuten', 'broetchen', 'brezel', 'baguette'];
const l3_boden = (B, art) => B.teil('b_' + art);
function l3_raumwand(B, wand, leiste, hoch = 720, fliesen){ B.teil('g_putz', { z: -180.6, sy: hoch / 420, farben: { f: wand } }); if (fliesen) B.teil('g_kacheln', { z: -178 }); B.strecke('g_leiste', 180, fliesen ? 147 : 0, -177, L3_B, 9, 9, d3_f(leiste, { rand: 1 })); B.teil('g_decke', { y: 398, z: -80 }); }
function l3_lampe(B, px, farbe = '#C7502A'){ B.teil('haengelampe', { x: px, y: 306, z: -60, farben: { schirm: farbe } }); B.kugel(px, 311, -60, 9, '#FFE9A8', { art: 'glut' }); }
/** Blick aus dem Fenster: Himmel, Wolken, Dächer */
function l3_aussicht(w, h){ return d3_schild(w, h, (g, a, b) => { const v = g.createLinearGradient(0, 0, 0, b); v.addColorStop(0, '#7CC3EE'); v.addColorStop(1, '#E2F3FA'); g.fillStyle = v; g.fillRect(0, 0, a, b); g.fillStyle = 'rgba(255,255,255,.92)'; for (const [px, py, r] of [[.2, .26, .1], [.3, .23, .13], [.41, .27, .09], [.72, .42, .08], [.8, .4, .1], [.88, .43, .07]]) { g.beginPath(); g.ellipse(px * a, py * b, r * a, r * a * .55, 0, 0, 7); g.fill(); } [['#E7C99A', '#B4543A'], ['#F0DDBB', '#6B7280'], ['#DDA77C', '#A2452F'], ['#EFE3CB', '#BC6242']].forEach(([f, d], i) => { const x0 = (i * .27 - .05) * a, bw = a * .28, y0 = b * (.72 + (i % 2) * .05); g.fillStyle = f; g.fillRect(x0, y0, bw, b); g.fillStyle = d; g.beginPath(); g.moveTo(x0 - 2, y0); g.lineTo(x0 + bw / 2, y0 - b * .15); g.lineTo(x0 + bw + 2, y0); g.fill(); g.fillStyle = '#5E86A2'; for (const q of [.24, .6]) g.fillRect(x0 + bw * q, y0 + b * .07, bw * .17, b * .09); }); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = a * .07; g.beginPath(); g.moveTo(a * .12, b); g.lineTo(a * .5, 0); g.stroke(); }, { hell: true, k: 3 }); }
/** Haus auf genau 180 Breite (ein halbes Wandstück), damit Nachbarn nicht ineinander stecken */
function l3_haus(g, ort, n, px, pz, hoch = .88){ const b = SPIELE.tour.bilder(), fern = pz < -250, h = d3_modell(`l3h${fern ? 'f' : ''}_${ort}${n}`, () => t3_haus(b, ort, n, fern)).clone(); h.rotation.y = -Math.PI / 2; h.scale.set(.8, hoch, .706); h.position.set(px, 0, pz); g.add(h); }
function l3_fenster(B, px, py, w, h, z = -178, boden = 0){ const aus = l3_aussicht(w - 10, h - 10); aus.position.set(px, py + h / 2, z + .6); B.dazu(aus); B.teil('fenster_raum', { x: px, y: py, z: z + 4, sx: w / 110, sy: h / 130 }); const ho = py - boden + h * .9, q = d3_strahl(w * .84, ho, -ho * .5, 110); q.position.set(px, boden + ho, z + 16); B.dazu(q); }
/** Straßenlaterne wie in der Lieferwagen-Tour, 240 hoch */
function l3_laterne(B, px, pz){ const m = d3_teilMass('laterne'), s = 240 / (m.max.y - m.min.y); B.teil('laterne', { x: px, z: pz, s, ry: px < 180 ? 0 : Math.PI }); }
const L3_ORT = {
  backstube(i){
    const B = new Bau(); l3_boden(B, 'dielen'); l3_raumwand(B, '#F2DDB2', '#A9683A', 720, true); l3_lampe(B, i ? 90 : 208); const g0 = [];
    if (!i) { B.teil('steinofen', { x: 100, z: -64 }); const fe = m3_feuer(88, 88, true); fe.position.set(100, 92, -62.4); B.dazu(fe); l3_fenster(B, 270, 190, 110, 130); B.teil('schrank', { x: 304, z: -130 }); g0.push(['laib', 279, 74, -118, .15], ['krusti', 330, 74, -114, -.15]); }
    else { B.teil('regal_gross', { x: 182, z: -140 }); for (let r = 0; r < 4; r++) { for (let k = 0; k < 5; k++) g0.push([L3_BROT[(r * 2 + k) % 6], [70, 120, 169, 234, 291][k], 57 + r * 68, -126, L3_BROT[(r * 2 + k) % 6] === 'baguette' ? 1.25 : (k % 3 - 1) * .12]); } }
    const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); for (const [px, s] of i ? [[352, .95]] : [[218, 1.25]]) { const k = d3_modell('st_sack', () => m3_sack(56, 70)).clone(); k.scale.setScalar(s * .85); k.position.set(px, 0, -118); g.add(k); } return g;
  },
  laden(i){
    const B = new Bau(); l3_boden(B, 'fliesen'); l3_raumwand(B, '#FBEABF', '#7A4E2A'); B.strecke('g_kassette', 180, 0, -176, L3_B, 96, 7, d3_f('#A97443')); l3_lampe(B, 70, '#FFC72C'); l3_lampe(B, 250, '#FFC72C'); const g0 = [];
    if (!i) { B.teil('regal_laden', { x: 180, y: 130, z: -150 }); for (let r = 0; r < 3; r++) { for (let k = 0; k < 6; k++) g0.push([L3_BROT[(r + k) % 6], [47, 98, 149, 210, 261, 311][k], 137 + r * 62, -136, L3_BROT[(r + k) % 6] === 'baguette' ? 1.25 : .12 - (k % 3) * .12]); } 
      B.teil('theke', { x: 180, z: -98 }); for (let k = 0; k < 7; k++) g0.push([['krusti', 'broetchen', 'brezel'][k % 3], 46 + k * 45, 78, -100, .2, .8]); }
    else { B.strecke('l_rahmen', 180, 110, -178, 260, 170, 8, d3_f('#6A4220', { rand: 12 })); l3_fenster(B, 180, 116, 246, 158, -174); B.teil('tisch', { x: 180, z: -130 }); for (const px of [40, 322]) B.teil('buchs', { x: px, z: -112, ry: px, s: 1.15 }); g0.push(['laib', 110, 59, -118, .3, 1.2], ['stuten', 170, 59, -120, -.2, 1.2], ['baguette', 236, 59, -112, .5, 1.2]); }
    const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); const s = l3_brett(180, 40, [['Bäckerei Hinkel', 22, 21, 1]], { grund: '#5A3418', farbe: '#FFC72C', r: 9 }); s.position.set(180, 372, -90); g.add(s); return g;
  },
  strasse(i){
    const B = new Bau(); l3_boden(B, 'gehweg'); if (i) l3_laterne(B, 310, -70); else B.teil('bank', { x: 300, z: -84 });
    const g = B.fertig(); [[i ? 'altstadt' : 'laden', i ? 1 : 0, 90], [i ? 'laden' : 'altstadt', i ? 3 : 2, 270]].forEach(([o, n, px]) => l3_haus(g, o, n, px, -170, .95));
    const t = d3_modell('t3bk', () => m3_baum(112, 0, true)).clone(); t.scale.setScalar(1.7); t.position.set(i ? 90 : 150, 0, -90); g.add(t); if (i) { const m = d3_modell('t3m0', () => m3_mensch({ hemd: '#D0453A', haar: '#5A3418', stil: 1 }, true)).clone(); m.position.set(210, 0, -96); m.rotation.y = .4; g.add(m); } return g;
  },
  markt(i){
    const B = new Bau(), f = i ? '#3F8F4E' : '#D0453A'; l3_boden(B, 'gehweg'); B.teil('b_platz'); const g0 = [];
    for (const px of [40, 236]) { B.teil('marktstand', { x: px + 60, z: -116, farben: { tuch: px > 100 ? '#FFC72C' : f } });
      if (px < 100) for (let k = 0; k < 24; k++) B.teil('h_apfel', { x: px - 6 + (k % 8) * 19, y: 68 + Math.floor(k / 8) * 7, z: -92 - Math.floor(k / 8) * 17, s: 1.25, ry: k, farben: { apfel: i ? ['#F08A2E', '#E8792A'][k & 1] : ['#D8392C', '#7FB83E', '#E8B52E'][Math.floor((k % 8) / 3)] } }); else for (let k = 0; k < 5; k++) g0.push([L3_BROT[(k + i * 2) % 6], px + k * 30, 61, -96, .3 - k * .2, 1.05]); }
    for (let k = 0; k < 12; k++) { const y = 262 - Math.sin(k / 11 * Math.PI) * 24; B.platte([[-9, 0], [9, 0], [0, -18]], 1.4, ['#D0453A', '#FFC72C', '#3F8F4E', '#3E76B0'][k % 4], { x: 15 + k * 30, y, z: -60 }); } B.rohr([[0, 262, -60], [90, 246, -60], [180, 238, -60], [270, 246, -60], [360, 262, -60]], 1, '#FFFDF6', { m: 5 });
    const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); [[0 + i * 3, 90], [i ? 1 : 4, 270]].forEach(([n, px]) => l3_haus(g, 'altstadt', n, px, -430)); [[100, i], [296, i + 1]].forEach(([px, n]) => { const m = d3_modell('l3v' + n, () => m3_mensch([{ hemd: '#3F8F4E', haar: '#5A3418', stil: 2, schuerze: 1 }, { hemd: '#3E76B0', haar: '#2B1A10', schuerze: 1 }, { hemd: '#E08A2E', haar: '#C98A3E', stil: 1, schuerze: 1 }][n])).clone(); m.scale.setScalar(1.35); m.position.set(px, 10, -166); g.add(m); }); return g;
  },
  lager(i){
    const B = new Bau(); l3_boden(B, 'lager'); l3_raumwand(B, '#C9BBA2', '#6E5A44'); l3_lampe(B, 180, '#3E6E8E'); for (let k = 0; k < 4; k++) B.strecke('g_pfosten', 45 + k * 90, 0, -179, 7, 420, 7, d3_f('#B2A389')); const sk = [];
    if (!i) { B.teil('lagerregal', { x: 180, z: -130 }); for (let r = 0; r < 4; r++) { for (let k = 0; k < 6; k++) sk.push([46 + k * 53 + (k > 2 ? 4 : -4), 19 + r * 92, -122, .82 + L3_RND(r * 7 + k) * .1]); } }
    else { B.teil('silo', { x: 110, z: -110 }); B.teil('palette', { x: 272, z: -124 }); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) sk.push([230 + k * 42, 14 + r * 40, -118 + (r % 2) * 6, .78, 1]); }
    const g = B.fertig(); for (const [px, py, z, s, liegt] of sk) { const m = d3_modell('st_sack', () => m3_sack(56, 70)).clone(); m.scale.setScalar(s); if (liegt) { m.scale.set(s * .8, s * .62, s); } m.position.set(px, py, z); g.add(m); } if (i) { const s = l3_brett(90, 34, [['MEHL', 22, 18, 1]], { grund: '#FFF6E0', r: 6 }); s.position.set(110, 230, -34); g.add(s); } return g;
  },
};
/** Wand weit hinten als gemaltes Bild (Himmel, Fluss, Sterne) */
function l3_kulisse(malen, z = -420, w = 362, h = 1500, py = 430){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), d3_bildMat(d3_malbild(w / 2, h / 2, malen, 1), { hell: true })); m.position.set(180, py, z); return m; }
const l3_sterne = (g, w, h, n) => { g.fillStyle = '#FFF6D8'; for (let i = 0; i < n; i++) { g.globalAlpha = .4 + L3_RND(i) * .6; g.beginPath(); g.arc(L3_RND(i + 9) * w, L3_RND(i + 70) * h * .62, .7 + L3_RND(i + 5) * 1.1, 0, 7); g.fill(); } g.globalAlpha = 1; };
const l3_verlauf = (g, w, h, st) => { const v = g.createLinearGradient(0, 0, 0, h); st.forEach(([p, f]) => v.addColorStop(p, f)); g.fillStyle = v; g.fillRect(0, 0, w, h); };
function l3_tanne(B, px, pz, s = 1){ B.teil('tanne', { x: px, z: pz, s }); }
Object.assign(L3_ORT, {
  altstadt(i){
    const B = new Bau(); l3_boden(B, 'gehweg'); l3_laterne(B, i ? 40 : 330, -60); const g0 = [];
    B.teil('stehtisch', { x: 180, z: -86 }); g0.push(['brezel', 172, 38, -80, .3, .9], ['broetchen', 196, 38, -90, .3, .9]); for (let k = 0; k < 10; k++) { const f = k & 1 ? '#FFFDF6' : i ? '#3E6FB5' : '#FFC72C'; B.strecke('g_stoff', 103 + k * 17, 176, -100, 17.1, 4, 84, d3_f(f, { rx: .25 })); B.strecke('l_volant', 103 + k * 17, 150, -58.5, 17.1, 18, 2, d3_f(f, { rand: 9 })); } for (const s of [106, 254]) B.strecke('g_pfosten', s, 0, -64, 4.6, 168, 4.6, d3_f('#6A4220'));
    const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); [[i ? 1 : 3, 90], [i ? 4 : 0, 270]].forEach(([n, px]) => l3_haus(g, 'altstadt', n, px, -170, 1)); return g;
  },
  rhein(i){
    const B = new Bau(); l3_boden(B, 'gehweg'); B.teil('l_gelaender', { z: -92 }).teil('l_rhein');
    if (i) B.teil('l_bruecke', { z: -330 });
    else { B.teil('rheinschiff', { x: 205, y: -6, z: -250 }); { const m = d3_teilMass('rheinturm'), q = 280 / (m.max.y - m.min.y); B.teil('rheinturm', { x: 76, z: -390, s: q }); } B.teil('l_skyline', { z: -400 }); }
    const g = B.fertig(), t = d3_modell('t3bk', () => m3_baum(112, 0, true)).clone(); t.scale.setScalar(1.7); t.position.set(i ? 60 : 316, 0, -70); g.add(t); return g;
  },
  weihnacht(i){
    const B = new Bau(); l3_boden(B, 'schnee'); const g0 = [], px = i ? 250 : 100, f = i ? '#2F7A3A' : '#B8322A';
    B.teil('weihnachtsbude', { x: px, z: -112, farben: { dach: f } });
    for (let k = 0; k < 5; k++) g0.push([['stuten', 'brezel', 'laib', 'broetchen', 'stuten'][k], px - 64 + k * 32, 69, -92, .2, 1]); l3_tanne(B, i ? 86 : 280, -110, .92); const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); [[i ? 0 : 2, 90], [i ? 3 : 1, 270]].forEach(([n, qx]) => l3_haus(g, 'altstadt', n, qx, -330)); g.add(l3_kulisse((q) => { l3_verlauf(q, 181, 750, [[0, '#0A1230'], [.5, '#17244E'], [.75, '#5A5B94'], [1, '#5A5B94']]); l3_sterne(q, 181, 750, 90); }, -520)); return g;
  },
  traum(i){
    const B = new Bau(); l3_boden(B, 'wolken');
    for (const [wx, wy, wz, s] of i ? [[70, 120, -190, 1], [280, 230, -230, 1.1]] : [[120, 210, -210, 1.1], [310, 110, -190, .9]]) B.teil('y_wolke', { x: wx, y: wy, z: wz, s: .62 * s });
    const g = B.fertig(); for (const [a, px, py, z, r, s] of i ? [['brezel', 70, 146, -186, .3, 2], ['baguette', 280, 258, -226, .4, 2.2], ['krusti', 200, 96, -150, -.3, 1.4]] : [['laib', 120, 238, -206, .3, 2.4], ['stuten', 310, 132, -186, -.4, 1.8], ['broetchen', 210, 128, -160, .3, 1.6]]) l3_kleinbrot(g, a, px, py, z, r, s);
    g.add(l3_kulisse((q) => { l3_verlauf(q, 181, 750, [[0, '#140E3C'], [.45, '#2B1F6A'], [.68, '#7A4FB0'], [.8, '#F3A6C4'], [1, '#F3A6C4']]); l3_sterne(q, 181, 750, 130); }, -520)); return g;
  },
});
/** Torbogen zum nächsten Ort */
function l3_tor(ort){ const g = d3_teil('l_tor'), s = l3_brett(130, 34, [[LAUF_ORT_NAME[ort], 17, 18, 1]], { grund: '#5A3418', farbe: '#FFE08A', r: 9 }); s.position.set(0, 262, -36); g.add(s); return g; }
// ── Hindernisse (linke untere Ecke = Nullpunkt, Breite w, Höhe h) ──
const l3_kasten = (inhalt) => (w, h) => { const g = new THREE.Group(), k = m3_kiste(w, h * .72, 44, false, true); k.position.x = w / 2; g.add(k); inhalt(g, w, h); return g; };
const l3_apfel = (g, w, h, f = ['#D8392C', '#E8B52E', '#7FB83E']) => { const B = new Bau(); for (let k = 0; k < 15; k++) B.teil('h_apfel', { x: 9 + (k % 5) * (w - 18) / 4, y: h * .74 + (k > 9 ? 5 : 0), z: -14 + Math.floor(k / 5) * 14, ry: k * 2, rz: (k % 3 - 1) * .3, farben: { apfel: f[k % 3] } }); g.add(B.fertig()); };
const L3_HIND = {
  korb: (w, h) => { const g = d3_ding('h_korb', w, h * .62); [['baguette', .3, .5, 1.1], ['krusti', .55, .52, .2], ['broetchen', .74, .48, .5], ['laib', .4, .56, -.2]].forEach(([a, u, y, r], i) => l3_kleinbrot(g, a, w * u, h * y, i & 1 ? 8 : -6, r, .7)); return g; },
  sack: (w, h) => { const g = m3_sack(w * 1.04, h * 1.04), r = new THREE.Group(); g.position.x = w / 2; r.add(g); return r; },
  stapel: (w, h) => { const r = new THREE.Group(); [[w * 1.08, 0], [w * .94, h * .47]].forEach(([b, y], i) => { const g = m3_sack(b, h * .55); g.position.set(w / 2 + i * 2, y, 0); g.rotation.y = i * .3; r.add(g); }); return r; },
  wagen: (w, h) => { const g = d3_ding('h_wagen', w, h, { d: 46 }); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) l3_kleinbrot(g, ['broetchen', 'krusti', 'broetchen'][r], 15 + k * (w - 30) / 2, h * (13.6 + r * 17.4) / 62, 6, .3, .62); return g; },
  kundenkorb: (w, h) => { const g = d3_ding('h_kundenkorb', w, h); l3_kleinbrot(g, 'baguette', w * .4, h * .5, 0, .4, .8); l3_kleinbrot(g, 'krusti', w * .66, h * .5, -6, 0, .7); return g; },
  brotkiste: l3_kasten((g, w, h) => { l3_kleinbrot(g, 'laib', w * .3, h * .58, 4, .3, .72); l3_kleinbrot(g, 'krusti', w * .68, h * .6, 2, -.2, .72); }),
  apfelkiste: l3_kasten((g, w, h) => l3_apfel(g, w, h)),
  aufsteller: (w, h) => { const g = d3_ding('h_aufsteller', w, h, { d: 30 }), t = l3_brett(w * .78, h * .72, [['Heute', 10, h * .14], ['frisch', 10, h * .32], ['Brot', 15, h * .54, 1]], { grund: '#2C3833', farbe: '#FFE7A8', r: 2 }); t.position.set(w / 2, h * .48, 12.4); t.rotation.x = -.2; g.add(t); return g; },
  pfuetze: (w) => d3_teil('l_pfuetze', { x: w / 2, y: .2, sx: w / 2, sy: 1.1, sz: 24, art: 'glanz' }),
  kuebel: (w, h) => d3_ding('h_kuebel', w, h),
  rad: (w, h) => { const g = d3_ding('h_rad', w, h, { d: 34 }); l3_kleinbrot(g, 'baguette', w * .9, h * .86, 0, 1.2, .5); return g; },
  kuerbis: (w, h) => d3_ding('h_kuerbis', w, h),
  marktkarre: (w, h) => d3_ding('h_marktkarre', w, h),
  eimer: (w, h) => d3_ding('h_eimer', w, h),
  sackkarre: (w, h) => { const r = d3_ding('h_sackkarre', w, h); [0, 1].forEach((k) => { const s = m3_sack(w * .58, h * .48); s.position.set(w * .36, h * .07 + k * h * .42, 0); r.add(s); }); return r; },
  rollbrot: (w, h) => { const g = new THREE.Group(), b = m3_brot('laib', { w, h, d: w * .9 }); b.position.y = -h * .1; const i = new THREE.Group(); i.add(b); i.position.set(w / 2, h / 2, 0); g.add(i); g.userData.dreh = i; return g; },
};
const l3_paket = (papier) => (w, h) => d3_ding('h_geschenk', w, h, { d: w * .9, farben: { papier } });
Object.assign(L3_HIND, {
  geschenk: l3_paket('#D0453A'),
  schneeball: (w, h) => d3_ding('h_schneeball', w, h),
  schneemann: (w, h) => d3_ding('h_schneemann', w, h),
  riesenbrezel: (w, h) => { const g = new THREE.Group(), b = m3_brot('brezel', { w: w * 1.08, h: h, d: 14 }); b.position.set(w / 2, h * .5, 0); g.add(b); return g; },
  wecker: (w, h) => d3_ding('h_wecker', w, h),
});
const l3_doppelt = (key, b2) => (w, h) => { const g = new THREE.Group(), a = L3_HIND[key](w, h * .62), b = L3_HIND[key](w - 4, h * .56); b.position.set(2, h * .45, 0); b.rotation.y = .06; g.add(a, b); return g; };
Object.assign(L3_HIND, { kistenstapel: l3_doppelt('brotkiste'), apfelstapel: l3_doppelt('apfelkiste'), kisten: l3_doppelt('brotkiste'), geschenkstapel: l3_doppelt('geschenk') });
/** Hängende Hindernisse: Nullpunkt = linke Unterkante */
function l3_haenger(ort, w, h){
  if (ort === 'rhein') { const B = new Bau(); for (let k = 0; k < 4; k++) B.teil('moewe', { x: w * (.3 + (k % 2) * .4), y: 14 + k * (h - 26) / 3, z: (k % 2) * 12, s: 1.05, rx: (k % 2 ? .25 : -.15) }); return B.fertig(); }
  const B = new Bau(), g0 = []; let bild = null; for (const s of [12, w - 12]) B.strecke('g_stange', s, h - 6, 0, 3.6, 420, 3.6, d3_f(ort === 'lager' ? '#59646C' : '#8A6A48'));
  if (ort === 'backstube') { for (let k = 0; k < 3; k++) { const y = 4 + k * (h - 40) / 2; B.strecke('g_blech', w / 2, y - 2, 0, w, 4.4, 46, d3_f('#DDE3E8')); g0.push(['brezel', w * .28, y + 2, 6, .2, .78], ['brezel', w * .72, y + 2, -2, -.2, .78]); } B.strecke('l_gestell', w / 2, 0, 0, w + 4, h, 46, { rand: 8 }); }
  else if (ort === 'lager') { B.strecke('l_gabel', w / 2, 0, 0, w + 10, null, 52, { rand: 1 }); }
  else if (ort === 'laden') { B.strecke('l_brettschild', w / 2, 0, 0, w + 4, h + 4, 13, { rand: 18 }); bild = l3_brett(w - 8, h - 12, [['Frisch', 17, h - 48, 1], ['gebacken', 12, h - 30]]); bild.position.set(w / 2, h / 2, 6.6); g0.push(['brezel', w / 2, h - 62, 10, 0, 1.05]); }
  else { const f = LAUF_TUCH[ort][0], n = 5, b = (w + 8) / n; for (let k = 0; k < n; k++) { for (const z of [-19, 19]) B.strecke('l_volant', -4 + (k + .5) * b, 9 - b / 2, z, b, h - 9 + b / 2, 2.4, d3_f(k & 1 ? '#FFFDF6' : f, { rand: 9.6 })); } B.strecke('g_bohle', w / 2, h - 5, 0, w + 16, 9, 48, d3_f('#9C6A3C')); bild = l3_brett(w - 12, 26, [[LAUF_TUCH[ort][1], LAUF_TUCH[ort][1].length > 6 ? 13 : 16, 14, 1]], { grund: '#4B2A14', farbe: '#FFE7A0', r: 5 }); bild.position.set(w / 2, h - 50, 20.8); }
  const g = B.fertig(); for (const q of g0) l3_kleinbrot(g, ...q); if (bild) g.add(bild); if (ort === 'lager') [0, 1].forEach((k) => { const s = m3_sack(w * (k ? .84 : .98), h * .5); s.position.set(w / 2, 8 + k * h * .42, 0); g.add(s); }); return g;
}
function l3_regal(ort, w, h){ const B = new Bau(), m = ort === 'lager', tuch = LAUF_TUCH[ort] ? LAUF_TUCH[ort][0] : null, n = Math.max(1, Math.round(w / 120)); for (let k = 0; k <= n; k++) for (const z of [-26, 26]) B.strecke('g_pfosten', 10 + k * (w - 20) / n, 0, z, 9, h - 8, 9, d3_f(m ? '#3E7ABA' : '#9A683A', m ? { art: 'metall' } : {})); B.strecke('g_bohle', w / 2, h - 11, 0, w + (m ? 0 : 6), 11, 66, d3_f(m ? '#FF9A3E' : '#DDAE74')); B.strecke('g_bohle', w / 2, 22, 0, w - 16, 5, 56, d3_f(m ? '#5F93C8' : '#B98450')); if (tuch) for (let k = 0; k * 20 < w; k++) { const b = Math.min(20, w - k * 20); B.strecke('l_volant', k * 20 + b / 2, h - 22 - b / 2, 34, b, 16 + b / 2, 1.9, d3_f(k & 1 ? '#FFFDF6' : tuch, { rand: 9.6 })); } const g = B.fertig(); for (let k = 0; k * 74 < w - 60; k++) if (m) { const s = d3_modell('st_sack', () => m3_sack(56, 70)).clone(); s.scale.setScalar(.68); s.position.set(46 + k * 74, 27, 0); g.add(s); } else l3_kleinbrot(g, L3_BROT[k % 4], 46 + k * 74, 27, 6, .3, .9); return g; }
function l3_extra(art){ const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(20, 26, 18), new THREE.MeshPhysicalMaterial({ color: art === 'schild' ? '#FFE27A' : '#CFEAFF', roughness: .04, transparent: true, opacity: .34, emissive: art === 'schild' ? '#FFC72C' : '#58B4FF', emissiveIntensity: .18, depthWrite: false })), t = d3_abmalen(40, 40, () => { if (art === 'doppel' || art === 'zeitlupe') { x.scale(.9, .9); x.lineCap = 'round'; (art === 'doppel' ? SYM.korn : SYM.uhr)(); } else if (art === 'schild') lauf_schildBild(0, 1, 1.15); else lauf_magnetBild(0, 1, 1.1); }, 4), m = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), d3_bildMat(t, { durch: true, hell: true, tief: false })); m.renderOrder = 2; b.renderOrder = 3; g.add(m, b); return g; }
DREI.lauf = {
  bauen(){
    const w = this.w = d3_welt({ sonne: [-120, 330, 420], kraft: 2.7, hemi: 1.3, schatten: 400, karte: 1536, umgebung: .5, himmelfarbe: '#A9DAF4' }); w.sonne.target.position.set(190, -300, -20); this.v = new Vorrat(w.szene); this.himmelT = d3_textur(4, 128, (g) => { const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#3F9AE4'); v.addColorStop(.6, '#A9DAF4'); v.addColorStop(1, '#EAF6F6'); g.fillStyle = v; g.fillRect(0, 0, 4, 128); }); w.szene.background = this.himmelT;
    this.teigi = new THREE.Group(); this.t = m3_teigi(LAUF_GR); this.teigi.add(this.t); w.szene.add(this.teigi);
    this.koerner = new Schwarm(w.szene, m3_korn(false, 1.12), 160); this.blase = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 22), new THREE.MeshPhysicalMaterial({ color: '#FFD95A', roughness: .04, transparent: true, opacity: .3, emissive: '#FFB400', emissiveIntensity: .35, depthWrite: false })); this.magnet = (() => { const B = new Bau(); B.ring(0, 0, 0, 46, 1.6, '#FF7A5E', { n: 40, art: 'glut' }); for (let k = 0; k < 4; k++) B.kugel(Math.cos(k * 1.57) * 46, Math.sin(k * 1.57) * 46, 0, 4, '#FFE7A0', { n: 9, m: 7 }); return B.fertig({ schatten: false }); })(); w.szene.add(this.blase, this.magnet);
    this.schein = Array.from({ length: 5 }, () => { const s = d3_schein('#FFD95A'); w.szene.add(s); return s; }); this.rausch = Array.from({ length: 5 }, () => { const s = d3_schein('#FFC72C'); w.szene.add(s); return s; });
  },
  bild(s, t){
    const w = this.w, v = this.v, weg = (s.weg || 0) + (s.rollen || 0), by = -LAUF_BODEN; D3.biegen.value.set(0, 0); d3_mat('licht', true).emissiveIntensity = 0; d3_strahlen(); d3_stimmung(w, d3_stMisch(LAUF_ORTE[lauf_ortIndex(Math.max(0, weg)) % LAUF_ORTE.length], ['feuer', (this.kz || 0) * .5])); { const z = this.kz = (this.kz ?? 0) + ((s.rausch > 0 ? 1 : 0) - (this.kz ?? 0)) * .06, h = this.kh = (this.kh ?? 0) + ((s.y || 0) - (this.kh ?? 0)) * .12; ohneBewegung ? d3_kamera(w, 620, 205, 232, 40, 2600) : d3_kamera(w, 620 - z * 150, 205 - z * 40, 232 + h * .55, 40, 2600); } // Kamera geht beim Springen und im Rausch mit, die Bahn bleibt genau an ihrem Platz
    v.anfang();
    const setz = (key, bauen, px, py, z = 0) => { const o = v.nimm(key, bauen); o.position.set(px, py, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); return o; }, grenze = (i) => i <= 0 ? -1e9 : lauf_grenze(i);
    const links = weg - LAUF_TX - 320, rechts = weg - LAUF_TX + W + 330; for (let oi = Math.max(0, lauf_ortIndex(Math.max(0, links))); oi <= lauf_ortIndex(Math.max(0, rechts)); oi++) { const a = oi ? grenze(oi) : -L3_B * 2, e = grenze(oi + 1), ort = LAUF_ORTE[oi % LAUF_ORTE.length]; for (let k = Math.max(0, Math.floor((links - a) / L3_B)); a + k * L3_B < Math.min(e, rechts); k++) { const px = a + k * L3_B, i = k & 1, o = setz(`l3_${ort}${i}`, () => L3_ORT[ort](i), LAUF_TX + px - weg, by); const rest = e - px; if (rest < L3_B) o.scale.x = Math.max(.02, rest / L3_B); } if (oi && a > links && a < rechts) setz('l3t_' + ort, () => l3_tor(ort), LAUF_TX + a - weg, by); }
    for (const g of s.regale || []) if (g.x < W + 200) { const b = Math.round(g.w / 40) * 40, o = setz(`l3r_${g.ort}_${b}`, () => l3_regal(g.ort, b, g.h), g.x, by); o.scale.x = g.w / b; }
    for (const h of s.hind || []) { if (h.x > W + 160) continue; const o = h.haengt ? setz(`l3hg_${h.ort}`, () => l3_haenger(h.ort, h.w, h.h), h.x, by + LAUF_LUECKE) : setz(`l3o_${h.art}_${Math.round(h.w)}_${Math.round(h.h)}`, () => (L3_HIND[h.art] || L3_HIND.brotkiste)(h.w, h.h), h.x, by); if (h.wackel) o.rotation.z = Math.sin(t * 20) * .03; if (h.art === 'rollbrot') o.children[0].rotation.z = -(h.dreh || 0); if (h.flug) { const f = h.flug; o.position.x += f.x; o.position.y -= f.y; o.position.z = f.t * 160; o.rotation.set(f.rot * .6, f.rot * .4, -f.rot); } }
    if (s.ofen) { const o = setz('l3bonus', () => { const g = d3_teil('l_bonus'), q = l3_brett(84, 62, [['Bonus', 17, 20], ['Frage', 17, 42]], { grund: '#33403A', farbe: '#FFE7A8', r: 4 }); q.position.set(50, 93, -26.4); const q2 = l3_brett(22, 22, [['?', 20, 12, 1]], { grund: 'rgba(0,0,0,0)' }); q2.position.set(50, 146, -14); g.add(q, q2); return g; }, s.ofen.x, by); o.position.y += Math.sin(t * 2.2) * 2; }
    this.koerner.anfang(); for (const k of s.koerner || []) if (k.x < W + 60) this.koerner.setze(k.x, -k.y + Math.sin(t * 3 + k.p) * 2, 0, 0, t * 3.2 + k.p, 0); this.koerner.ende();
    for (const b of s.brezeln || []) { const o = setz('l3brez', () => m3_brotNormal('brezel'), b.x, -b.y); o.rotation.y = t * 2; o.scale.setScalar(1.1); }
    let n = 0; const glanz = (px, py, gr, f, a = .8) => { const o = this.schein[n++]; if (o) { o.visible = true; o.position.set(px, py, -26); o.scale.setScalar(gr); o.material.color.set(f); o.material.opacity = a; } };
    for (const e of s.extras || []) if (e.x < W + 60) { const o = setz('l3e_' + e.art, () => l3_extra(e.art), e.x, -(e.y + Math.sin(t * 3 + e.x * .02) * 4)); o.rotation.y = Math.sin(t * 2) * .4; glanz(e.x, o.position.y, 110, e.art === 'schild' ? '#FFD95A' : '#FFB0A0', .6); }
    if (s.dieb) { const o = setz('l3dieb', () => m3_maus(26, { fell: '#6E6460' }), s.dieb.x, by + 26 + Math.abs(Math.sin(t * 11)) * 7); o.rotation.y = -Math.PI / 2 + .35 + Math.sin(t * 9) * .1; const q = setz('l3beute', () => m3_brotNormal('broetchen'), s.dieb.x + 20, by + 62 + Math.abs(Math.sin(t * 11)) * 7, 16); q.scale.setScalar(.8); }
    if (s.gold) { const o = setz('l3gold', () => m3_korn(false, 2.2), s.gold.x, -s.gold.y); o.rotation.y = t * 2.6; glanz(s.gold.x, -s.gold.y, 170, '#FFD95A', 1); }
    // Teigi
    let sockel = 0; for (const g of s.regale || []) if (g.x - 8 < LAUF_TX && g.x + g.w + 8 > LAUF_TX && (s.y || 0) <= -g.h + .5) sockel = -g.h;
    const y = s.y || 0, du = s.duck > 0 && s.tot < 0, lauf = laeuft && s.amBoden && s.tot < 0, hops = lauf && !du ? 3 + Math.abs(Math.sin(s.schritt)) * 4 : 0, neig = s.tot >= 0 ? s.dreh : lauf ? .08 + Math.sin(s.schritt * 2) * .03 : s.amBoden ? 0 : (s.vy || 0) * .00012 + (s.dreh || 0), blink = s.schutz > 0 && !(s.rausch > 0) && Math.floor(t * 12) % 2 === 0, atem = !laeuft && s.tot < 0 ? 1 + Math.sin(t * 2.4) * .025 : 1, T = this.teigi;
    T.visible = !blink; T.position.set(LAUF_TX, -(LAUF_BODEN + y - hops - LAUF_GR * .45), 0); T.rotation.set(0, lauf ? .34 + Math.sin(s.schritt) * .16 : .2, -(du ? -.1 : neig)); T.scale.set((s.sx || 1) / atem * (du ? 1.26 : 1), (s.sy || 1) * atem * (du && s.amBoden ? .5 : 1), 1); if (du && s.amBoden) T.position.y = by - sockel + LAUF_GR * .45 * .5; this.t.position.y = -LAUF_GR * .45; m3_teigiFrisch(this.t, { schritt: lauf && !du ? s.schritt : null, hoch: s.amBoden || s.tot >= 0 ? 0 : .7 });
    const fy = -(LAUF_BODEN + y - hops - 34); this.blase.visible = s.schild > 0 && !(s.schild < 3 && Math.floor(t * 8) % 2); this.blase.position.set(LAUF_TX, fy, 0); this.blase.scale.setScalar(1 + Math.sin(t * 4) * .03); this.magnet.visible = s.magnet > 0; this.magnet.position.set(LAUF_TX, fy, 0); this.magnet.rotation.set(1.1, 0, t * 2.5);
    this.rausch.forEach((q, i) => { q.visible = s.rausch > 0; q.position.set(LAUF_TX - i * 22, fy + Math.sin(t * 16 + i) * 3, -20 - i); q.scale.setScalar(190 - i * 26); q.material.opacity = Math.min(1, s.rausch * 1.6) * (.95 - i * .17); });
    while (n < this.schein.length) this.schein[n++].visible = false; v.ende();
  },
  ueber(s, t){
    const y = s.y || 0, fy = LAUF_BODEN + y - 40; for (const k of s.staub || []) { x.globalAlpha = .3 + Math.sin(t * 1.5 + k.p) * .2; x.fillStyle = '#FFF8E6'; x.beginPath(); x.arc(k.x, k.y, k.r * .8, 0, 7); x.fill(); } x.globalAlpha = 1;
    if (s.flagge && laeuft) { const fx = LAUF_TX + (s.flagge.weg - (s.weg || 0)); if (fx > -20 && fx < W + 20) lauf_zielFahne(fx, t, s.flagge.name); }
    for (const h of s.hind || []) { if (h.rollt && h.neu > 0 && h.x > W) { x.globalAlpha = .55 + Math.sin(t * 18) * .4; x.fillStyle = '#C0392B'; x.beginPath(); x.arc(W - 20, LAUF_BODEN - 34, 13, 0, 7); x.fill(); text('!', W - 20, LAUF_BODEN - 33.5, { gr: 18, farbe: '#FFFFFF', schat: false }); x.globalAlpha = 1; } if (h.haengt && !h.flug) { const m = h.x + h.w / 2, u = LAUF_BODEN - LAUF_LUECKE; x.globalAlpha = .55 + Math.sin(t * 6) * .35; x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(m - 9, u + 9); x.lineTo(m, u + 17); x.lineTo(m + 9, u + 9); x.stroke(); x.globalAlpha = 1; } }
    if (s.rausch > 0) { x.save(); x.globalAlpha = Math.min(1, s.rausch * 1.6); x.fillStyle = linear(0, 0, 0, H, [[0, 'rgba(255,190,30,.28)'], [.5, 'rgba(255,215,90,.04)'], [1, 'rgba(255,190,30,.28)']]); VOLL(); x.strokeStyle = 'rgba(255,250,220,.7)'; x.lineCap = 'round'; for (let i = 0; i < 14; i++) { const l = 40 + zufallFest(i) * 70, sy = 70 + zufallFest(i + 40) * 320, sx = W + 60 - ((t * (700 + zufallFest(i + 9) * 500) + i * 97) % (W + 180)); x.lineWidth = 1 + zufallFest(i + 5) * 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + l, sy); x.stroke(); } x.restore(); }
    let u = LAUF_TX - (s.magnet > 0 && s.schild > 0 ? 15 : 0); if (s.magnet > 0) { lauf_restUhr(u, fy - 66, s.magnet / (s.verb.magnet ? 16 : 8), 'magnet'); u += 30; } if (s.schild > 0) { lauf_restUhr(u, fy - 66, s.schild / 20, 'schild'); u += 30; } if (s.doppel > 0) { lauf_restUhr(u, fy - 66, s.doppel / 10, 'doppel'); u += 30; } if (s.zeitlupe > 0) lauf_restUhr(u, fy - 66, s.zeitlupe / 6, 'zeitlupe');
    kartenLeiste(LAUF_VERB, s.verb, 466); if (laeuft && s.tot < 0) s.anzeigen(t); vignette(.2); s.drei = true; try { s.schilder(t); } finally { s.drei = false; }
  },
};
