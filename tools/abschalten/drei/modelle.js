// ═══ 3D-Modelle, die mehrere Spiele benutzen: Backwaren, Teigi, Säcke, Kisten, Bäume, Leute, Mäuse ═══
const m3_misch = (() => { const a = {}, b = {}; return (f1, f2, u) => { const p = (h) => a[h] ||= new THREE.Color(h); return (b.c ||= new THREE.Color()).copy(p(f1)).lerp(p(f2), klemm(u, 0, 1)); }; })();
const m3_rausch = (px, py, pz) => { const s = Math.sin(px * 12.99 + py * 78.23 + pz * 37.72) * 43758.55; return s - Math.floor(s); };
const M3_TON = { 0: ['#F9EBCB', '#EAD0A0', '#DDBB86'], 1: null, 2: ['#5A3C28', '#38220F', '#1C100A'] };
const M3_FARBE = { laib: ['#C98B52', '#9A5B2A', '#5E3314'], krusti: ['#D99B58', '#AE6A30', '#6E3D18'], baguette: ['#EDBB70', '#CF8B40', '#8E5520'], stuten: ['#F0B566', '#D08436', '#8A4C1C'], broetchen: ['#EDBC78', '#CC8840', '#94591F'], kasten: ['#C48A50', '#94582A', '#5C3314'], brezel: ['#C47A38', '#8E4A1A', '#5A2A0C'] };
/** Backware, Mitte im Nullpunkt, Breite w, Höhe h, Tiefe d. ton: 0 = roher Teig, 1 = gebacken, 2 = verbrannt; belag: 1 Mohn, 2 Kerne, 4 Hagelzucker; schnitt */
function m3_brot(art, o = {}){
  const w = o.w || 40, h = o.h || 26, d = o.d || h * 1.1, ton = o.ton ?? 1, F3 = o.farben || M3_TON[ton] || M3_FARBE[art] || M3_FARBE.krusti, B = new Bau(o.biegsam);
  if (art === 'brezel') {
    const r = w * .085, P = [[.1, -.34], [.3, -.1], [.46, .16], [.34, .38], [.12, .34], [-.02, .08], [-.17, -.2], [-.3, -.34]].map(([a, b]) => [a * w, b * h * 1.15, 0]);
    // geschlungener Strang: großer Bogen unten, Arme überkreuzt
    const Q = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = -Math.PI * .5 + (u - .5) * Math.PI * 2 * .93; let px, py, pz; const s = u < .5 ? -1 : 1, v = Math.abs(u - .5) * 2; if (v < .72) { const q = v / .72, w2 = -Math.PI / 2 + s * q * Math.PI * .82; px = Math.cos(w2) * w * .44; py = Math.sin(w2) * h * .46; pz = 0; } else { const q = (v - .72) / .28, w2 = -Math.PI / 2 + s * Math.PI * .82, x0 = Math.cos(w2) * w * .44, y0 = Math.sin(w2) * h * .46; px = lerp(x0, -s * w * .27, q); py = lerp(y0, -h * .3, q * q * .7 + q * .3); pz = Math.sin(q * Math.PI) * r * (s > 0 ? 1.5 : .5) + q * r * .8; } Q.push([px, py, pz]); }
    B.rohr(Q, r, (v) => m3_misch(F3[1], F3[0], .5 + v.z / r * .4 + m3_rausch(v.x, v.y, 0) * .1), { n: 90, m: 10, art: ton === 1 ? 'glanz' : 'matt' });
    B.kugel(Q[0][0], Q[0][1], Q[0][2], r * 1.12, F3[1], { n: 10, m: 8 }); B.kugel(Q[40][0], Q[40][1], Q[40][2], r * 1.12, F3[1], { n: 10, m: 8 });
    if (ton === 1 && !o.belag) for (let i = 4; i < 37; i += 2) { const q = Q[i], j = m3_rausch(i, 1, 2) - .5; B.kasten(q[0] + j * r, q[1] + (m3_rausch(i, 5, 2) - .5) * r, q[2] + r * .92, r * .34, r * .34, r * .34, '#FFFDF6', { rz: i, mitte: true }); }
    if (o.belag) for (let i = 2; i < 39; i++) { const q = Q[i], j = m3_rausch(i, 1, 2) - .5; B.kugel(q[0] + j * r * 1.2, q[1] + (m3_rausch(i, 5, 2) - .5) * r, q[2] + r * .9, r * .2, o.belag === 1 ? '#25242C' : i % 2 ? '#E9D3A0' : '#6E8A3A', { n: 5, m: 4 }); }
    return B.fertig();
  }
  const kasten = art === 'stuten' || art === 'kasten', n = art === 'baguette' ? 4 : art === 'laib' ? 0 : art === 'broetchen' ? 1 : 3, geo = new THREE.SphereGeometry(1, 44, 30), p = geo.attributes.position, v = new THREE.Vector3(), farben = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const e = kasten ? .42 : art === 'baguette' ? .72 : .86, sg = (q, ex) => Math.sign(q) * Math.pow(Math.abs(q), ex); let X = sg(v.x, kasten ? .5 : art === 'baguette' ? .62 : e), Y = sg(v.y, kasten ? .62 : e), Z = sg(v.z, e);
    if (Y < -.55) Y = -.55 - (Y + .55) * -.25; // flacher Boden
    let tief = 0; const rau = (m3_rausch(Math.round(v.x * 9), Math.round(v.y * 9), Math.round(v.z * 9)) - .5) * .02;
    if (art === 'laib') { const a = Math.abs(v.x - v.z * .0) < .055 || Math.abs(v.z - .15) < .055; if (v.y > .25 && a && Math.hypot(v.x, v.z) < .75) tief = 1; }
    else if (n) for (let k = 0; k < n; k++) { const cx = n === 1 ? 0 : -1 + 2 * (k + .7) / (n + .4), q = n === 1 ? v.z * 1.2 - .12 : v.x - cx - (v.z - .2) * .32 + v.y * .1; if (v.y > -.1 && Math.abs(q) < (n === 1 ? .11 : .075) && (n > 1 || Math.abs(v.x) < .72)) tief = Math.max(tief, 1 - Math.abs(q) / (n === 1 ? .11 : .075) * .6); }
    const k = 1 + rau - tief * .055; p.setXYZ(i, X * w / 2 * k, Y * h / 2 * k + h * .1, Z * d / 2 * k);
    const hell = klemm(.5 + v.y * .55 + rau * 6, 0, 1); let f = hell > .5 ? m3_misch(F3[1], F3[0], (hell - .5) * 2) : m3_misch(F3[2], F3[1], hell * 2); f = f.clone(); if (tief && ton === 1) f.lerp(new THREE.Color('#FBE3B0'), tief * .85); if (art === 'laib' && ton === 1 && !tief && m3_rausch(i, 3, 1) > .45 && v.y > .1) f.lerp(new THREE.Color('#FFF6E4'), .42); farben.push(f);
  }
  geo.computeVertexNormals(); const idx = geo.index; B.form(geo, (v2, i) => farben[idx.getX(i)], { art: ton === 1 && art !== 'laib' && art !== 'krusti' ? 'glanz' : 'matt' });
  if (o.belag) for (let i = 0; i < 70; i++) { const a = m3_rausch(i, 1, 1) * 6.28, q = Math.sqrt(m3_rausch(i, 2, 2)) * .85, X = Math.cos(a) * q, Z = Math.sin(a) * q, Y = Math.sqrt(Math.max(0, 1 - q * q)), px = X * w / 2, py = Math.pow(Y, .86) * h / 2 + h * .1, pz = Z * d / 2; if (o.belag === 1) B.kugel(px, py, pz, w * .013, '#1F1E27', { n: 5, m: 4 }); else if (o.belag === 2) B.kugel(px, py, pz, w * .022, ['#EAD8A8', '#7A8F3E', '#C9A05A'][i % 3], { n: 6, m: 4, sx: 1.7, sy: .6, ry: a }); else B.kasten(px, py, pz, w * .04, w * .04, w * .04, '#FFFFFF', { rx: a, rz: a * 2, mitte: true }); }
  return B.fertig();
}
const M3_BROTE = { laib: [44, 32, 36], krusti: [44, 28, 30], baguette: [58, 16, 17], stuten: [48, 28, 26], broetchen: [30, 20, 24], brezel: [40, 28, 6], kasten: [48, 28, 26] };
function m3_brotNormal(art, zusatz = {}){ const [w, h, d] = M3_BROTE[art] || M3_BROTE.krusti; return m3_brot(art, { w, h, d, ...zusatz }); }

/** Tiefster Punkt eines Modells (für die Drehung rx), damit es wirklich aufliegt und nicht schwebt (Version 304) */
const M3_UNTEN = {};
function m3_unten(key, obj, rx = 0, ry = 0){ const k = `${key}_${rx}_${ry}`; if (M3_UNTEN[k] === undefined) { const o = obj.clone(); o.position.set(0, 0, 0); o.scale.setScalar(1); o.rotation.set(rx, ry, 0); o.updateMatrixWorld(true); M3_UNTEN[k] = new THREE.Box3().setFromObject(o, true).min.y; } return M3_UNTEN[k]; }
/** Glühendes Ofenloch mit Flammen und Broten, w × h; rund = Kreis (Version 304) */
function m3_feuer(w, h, rund, brote = true){
  const m = d3_schild(w, h, (g, a, b) => {
    g.beginPath(); if (rund) g.arc(a / 2, b / 2, a / 2, 0, 7); else tour_rr(g, 0, 0, a, b, 4); g.clip();
    let v = g.createRadialGradient(a / 2, b * .95, b * .05, a / 2, b * .8, a * .72); v.addColorStop(0, '#FFE48A'); v.addColorStop(.28, '#FFA02E'); v.addColorStop(.6, '#C8480E'); v.addColorStop(1, '#3A1206'); g.fillStyle = v; g.fillRect(0, 0, a, b);
    const n = Math.max(4, Math.round(a / 13)); for (const [f, hoch, ver] of [['rgba(226,82,14,.85)', .62, 0], ['rgba(255,150,30,.9)', .46, .5], ['rgba(255,226,120,.95)', .27, .2]]) { g.fillStyle = f; for (let i = -1; i <= n; i++) { const fw = a / n, px = (i + ver) * fw, fh = b * hoch * (.7 + m3_rausch(i, n, hoch) * .5); g.beginPath(); g.moveTo(px, b); g.quadraticCurveTo(px + fw * .02, b - fh * .5, px + fw * .55, b - fh); g.quadraticCurveTo(px + fw * 1.05, b - fh * .45, px + fw, b); g.fill(); } }
    if (brote) { const y = b * .8, k = Math.max(2, Math.round(a / 34)), bw = a * .74 / k; g.fillStyle = '#3A1C0C'; g.fillRect(0, y, a, b * .035); for (let i = 0; i < k; i++) { const px = a * .13 + (i + .5) * bw, r = bw * .42; const q = g.createLinearGradient(0, y - r, 0, y); q.addColorStop(0, '#B8702A'); q.addColorStop(1, '#4E230B'); g.fillStyle = q; g.beginPath(); g.ellipse(px, y, r, r * .72, 0, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(255,232,180,.85)'; g.lineWidth = Math.max(.6, r * .09); for (const s of [-.35, .05, .45]) { g.beginPath(); g.moveTo(px + s * r - r * .1, y - r * .2); g.lineTo(px + s * r + r * .12, y - r * .52); g.stroke(); } } }
    v = g.createLinearGradient(0, 0, 0, b * .4); v.addColorStop(0, 'rgba(25,8,2,.75)'); v.addColorStop(1, 'rgba(25,8,2,0)'); g.fillStyle = v; g.fillRect(0, 0, a, b * .4);
  }, { hell: true, durch: !!rund, k: 5 }); return m;
}
/** Teigi: das Bild aus dem Laden (mit Hut und Glas) auf eine gewölbte Fläche, dadurch rundes Glas mit Licht. Höhe gr, Füße im Nullpunkt */
const M3_TEIGI = { mat: null, geo: null, quelle: null };
function m3_teigiStoff(){
  if (M3_TEIGI.mat && (M3_TEIGI.quelle === TEIGI_BILD || !teigiBereit)) return M3_TEIGI.mat;
  // je Gesicht eine Textur, die bleibt (Version 313), alte Kostüme werden weggeräumt
  const F = M3_TEIGI.fertig ||= new Map(); let t = F.get(TEIGI_BILD); if (!t) { t = d3_textur(512, 512, (g) => { if (teigiBereit) g.drawImage(TEIGI_BILD, 0, 0, 512, 512); }); if (teigiBereit) F.set(TEIGI_BILD, t); if (F.size > 6) { const k = F.keys().next().value; F.get(k).dispose(); F.delete(k); } } if (teigiBereit) M3_TEIGI.quelle = TEIGI_BILD;
  if (!M3_TEIGI.mat) M3_TEIGI.mat = new THREE.MeshStandardMaterial({ map: t, transparent: false, alphaTest: .45, alphaToCoverage: true, roughness: .22, side: THREE.DoubleSide, emissive: '#FFFFFF', emissiveMap: t, emissiveIntensity: .18 }); else { M3_TEIGI.mat.map = t; M3_TEIGI.mat.emissiveMap = t; }
  return M3_TEIGI.mat;
}
function m3_teigi(gr = 60){
  if (!M3_TEIGI.geo) { const g = new THREE.PlaneGeometry(1, 1, 28, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i), q = klemm(px / .3, -1, 1); p.setZ(i, Math.sqrt(Math.max(0, 1 - q * q)) * .2 - .02); } g.computeVertexNormals(); g.translate(0, .43, 0); M3_TEIGI.geo = g; }
  const a = new THREE.Group(), m = new THREE.Mesh(M3_TEIGI.geo, m3_teigiStoff()); m.castShadow = true; m.scale.setScalar(gr * TEIGI_SKALA); a.add(m); a.userData.bild = m; a.userData.gr = gr; return a;
}
/** Jedes Bild einmal rufen: neue Teigi-Grafik übernehmen */
function m3_teigiFrisch(t){ m3_teigiStoff(); t.userData.bild.scale.setScalar(t.userData.gr * TEIGI_SKALA); }

const m3_korn = (biegsam, gr = 1) => new Bau(biegsam).kugel(0, 0, 0, 8 * gr, (v) => Math.abs(v.x) < 1.1 && v.z > 0 ? '#B9800E' : '#FFC93A', { sx: .72, sy: 1.25, sz: .6, rz: -.35, art: 'gold', n: 14, m: 10 }).fertig();
function m3_sack(w = 26, h = 30, biegsam){ const B = new Bau(biegsam), r = w / 2; B.dreh([[0, 0], [r * .82, .5], [r, h * .16], [r * .98, h * .45], [r * .84, h * .7], [r * .42, h * .84], [r * .36, h * .87], [r * .6, h], [0, h * .96]], (v) => m3_misch('#CDBB94', '#F6EEDC', .35 + v.y / h * .6 + (m3_rausch(v.x, v.y, v.z) - .5) * .12), { n: 20, sz: .86 }); B.ring(0, h * .855, 0, r * .4, r * .07, '#B4472A', { rx: Math.PI / 2 }); const s = d3_schild(w * .62, h * .26, (g, a, b) => { g.fillStyle = '#C7502A'; g.font = `800 ${b * .82}px "Plus Jakarta Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MEHL', a / 2, b * .54, a); }, { durch: true, k: 6, biegsam }); s.position.set(0, h * .42, r * .87); B.dazu(s); return B.fertig(); }
function m3_kiste(w = 28, h = 26, d = 26, biegsam, voll){ const B = new Bau(biegsam), t = w * .09; B.kasten(0, 0, 0, w * .92, h * (voll ? .5 : .96), d * .92, '#8A5426'); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { B.kasten(0, h * (.04 + i * .325), s * (d / 2 - t / 2), w, h * .27, t, ['#D29A58', '#C68C4A', '#DBA563'][i], { r: 1 }); B.kasten(s * (w / 2 - t / 2), h * (.04 + i * .325), 0, t, h * .27, d, ['#C08646', '#CE9552', '#B87E40'][i], { r: 1 }); } for (const a of [-1, 1]) for (const s of [-1, 1]) B.kasten(a * (w / 2 - t), 0, s * (d / 2), t * 1.6, h, t * .8, '#A26B32', { r: .6 }); return B.fertig(); }
function m3_baum(h = 110, art = 0, biegsam){ const B = new Bau(biegsam), g = [['#3F8A3E', '#7CC05A'], ['#4C8F45', '#93CC62'], ['#35793A', '#6BB153']][art % 3]; B.zyl(0, 0, 0, h * .035, h * .055, h * .5, '#7A4E2A', { n: 9 }); const l = [[0, .72, 0, .25], [-.17, .6, .05, .18], [.17, .62, -.04, .19], [.03, .58, .16, .17], [-.04, .6, -.17, .17], [.05, .88, .02, .16]]; for (const [a, b, e, r] of l) B.form(new THREE.IcosahedronGeometry(h * r, 2), (v) => m3_misch(g[0], g[1], .5 + v.y / (h * r) * .5 + (m3_rausch(Math.round(v.x), Math.round(v.y), Math.round(v.z)) - .5) * .35), { x: a * h, y: b * h, z: e * h }); return B.fertig(); }
/** Mensch, gut 80 hoch, Füße im Nullpunkt, schaut nach +z */
function m3_mensch(o = {}, biegsam){
  const B = new Bau(biegsam), haut = o.haut || '#F2C9A0', hemd = o.hemd || '#D0453A', haar = o.haar || '#5A3418', hose = o.hose || '#3E4A66', k = (o.h || 80) / 80, K = (f) => f * k;
  if (!o.halb) for (const s of [-1, 1]) { B.form(new THREE.CapsuleGeometry(K(4.6), K(20), 4, 10), hose, { x: K(s * 5.5), y: K(15), z: 0 }); B.kasten(K(s * 5.5), 0, K(2.5), K(9), K(6), K(15), '#4B2A14', { r: K(2.6) }); }
  B.form(new THREE.CapsuleGeometry(K(11.5), K(17), 6, 18), hemd, { y: K(39), sz: .78 }); if (o.schuerze) B.kasten(0, K(24), K(7.2), K(15), K(26), K(3), '#FFF6E0', { r: K(1.4) });
  for (const s of [-1, 1]) { B.form(new THREE.CapsuleGeometry(K(3.7), K(17), 4, 10), hemd, { x: K(s * 14.5), y: K(40), z: K(2), rz: s * .22, rx: -.25 }); B.kugel(K(s * 17), K(29), K(5.5), K(4), haut, { n: 10, m: 8 }); }
  B.kugel(0, K(66), 0, K(12.5), haut, { n: 24, m: 18 }); B.kugel(0, K(64), K(12.2), K(2), haut, { n: 8, m: 6 });
  B.form(new THREE.SphereGeometry(K(13.4), 24, 14, 0, 6.29, 0, o.stil === 1 ? 1.35 : 1.7), haar, { y: K(67), z: K(-1.6), rx: -.42 }); if (o.stil === 1) for (const s of [-1, 1]) B.kugel(K(s * 11.5), K(56), K(-2), K(5.5), haar, { n: 12, m: 8, sy: 1.7 }); if (o.stil === 2) B.kugel(0, K(80), K(-5), K(6), haar, { n: 12, m: 8 });
  for (const s of [-1, 1]) { B.kugel(K(s * 4.4), K(67), K(11.3), K(1.7), '#2B170A', { n: 8, m: 6, sz: .5, art: 'glanz' }); B.kugel(K(s * 7.6), K(62), K(9.6), K(2.4), '#EFA58A', { n: 8, m: 6, sz: .35 }); }
  B.ring(0, K(62.4), K(11), K(3.4), K(.6), '#8A3A24', { bogen: Math.PI, rz: Math.PI, m: 5, n: 10 }); if (o.muetze) { B.zyl(0, K(75), 0, K(12), K(12), K(6), '#FFFFFF'); B.kugel(0, K(84), 0, K(13.5), '#FFFFFF', { sy: .62 }); } return B.fertig();
}
/** Maus, Bauch im Nullpunkt, etwa 2 r groß, schaut nach +z */
function m3_maus(r = 11, o = {}, biegsam){
  const B = new Bau(biegsam), f = o.fell || '#A39C98', b = o.bauch || '#E6DED8', ohr = '#F0A9A6';
  B.kugel(0, -r * .1, 0, r * .86, (v) => v.z > r * .35 && v.y < r * .25 ? b : f, { sy: 1.02, sz: .92, n: 22, m: 16 }); B.kugel(0, r * .62, r * .22, r * .68, f, { n: 22, m: 16 }); B.kugel(0, r * .47, r * .82, r * .32, b, { n: 14, m: 10, sz: 1.1 }); B.kugel(0, r * .56, r * 1.17, r * .13, '#E8736E', { n: 10, m: 8, art: 'glanz' });
  for (const s of [-1, 1]) { B.zyl(s * r * .58, r * 1.12, r * .08, r * .42, r * .42, r * .13, f, { rx: Math.PI / 2 - .15, rz: 0, mitte: true, n: 20 }); B.zyl(s * r * .58, r * 1.12, r * .16, r * .29, r * .29, r * .06, ohr, { rx: Math.PI / 2 - .15, mitte: true, n: 18 }); B.kugel(s * r * .26, r * .78, r * .8, r * .13, '#1F140E', { n: 10, m: 8, art: 'glanz' }); B.kugel(s * r * .23, r * .83, r * .92, r * .04, '#FFFFFF', { n: 6, m: 5 }); B.kugel(s * r * .5, -r * .02, r * .72, r * .2, ohr, { n: 10, m: 8 }); B.kugel(s * r * .4, -r * .9, r * .45, r * .25, ohr, { n: 10, m: 8, sy: .5, sz: 1.5 }); }
  B.rohr([[0, -r * .6, -r * .7], [r * .5, -r * .8, -r * 1.2], [r * 1.1, -r * .4, -r * 1.3], [r * 1.3, r * .2, -r * 1]], r * .08, ohr, { n: 16, m: 6 });
  if (o.topf) { B.zyl(0, r * 1.02, r * .15, r * .78, r * .72, r * .62, '#9FB4C0', { art: 'metall', n: 22 }); B.zyl(0, r * .98, r * .15, r * .92, r * .92, r * .1, '#C9D8E0', { art: 'metall', n: 22 }); }
  if (o.koch) { B.zyl(0, r * 1.1, r * .1, r * .5, r * .5, r * .3, '#FFFFFF'); B.kugel(0, r * 1.55, r * .1, r * .6, '#FFFFFF', { sy: .7 }); } return B.fertig();
}
