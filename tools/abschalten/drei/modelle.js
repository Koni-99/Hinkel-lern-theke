// ═══ 3D-Modelle, die mehrere Spiele benutzen: Backwaren, Teigi, Säcke, Kisten, Bäume, Leute, Mäuse ═══
const m3_misch = (() => { const a = {}, b = {}; return (f1, f2, u) => { const p = (h) => a[h] ||= new THREE.Color(h); return (b.c ||= new THREE.Color()).copy(p(f1)).lerp(p(f2), klemm(u, 0, 1)); }; })();
const m3_rausch = (px, py, pz) => { const s = Math.sin(px * 12.99 + py * 78.23 + pz * 37.72) * 43758.55; return s - Math.floor(s); };
const M3_TON = { 0: ['#F9EBCB', '#EAD0A0', '#DDBB86'], 1: null, 2: ['#5A3C28', '#38220F', '#1C100A'] };
/** Backware aus Blender, Mitte im Nullpunkt, Breite w, Höhe h, Tiefe d. ton: 0 = roher Teig, 1 = gebacken, 2 = verbrannt; farben: [hell, mittel, dunkel];
 *  belag: 1 Mohn, 2 Kerne, 4 Hagelzucker; nah = feines Modell (sonst nur bei großen Broten) */
function m3_brot(art, o = {}){
  if (!M3_BROTE[art]) art = 'krusti'; const [W0, H0, D0] = M3_BROTE[art], w = o.w || 40, h = o.h || 26, d = o.d || h * 1.1, ton = o.ton ?? 1, F3 = o.farben || M3_TON[ton], fein = (o.nah ?? w >= 64) ? art : art + '_f', B = new Bau(o.biegsam), m = { sx: w / W0, sy: h / H0, sz: d / D0 };
  if (art === 'brezel') m.sz = (m.sx + m.sy) / 2 * Math.max(1, d / 9);
  B.teil(fein, { ...m, art: ton === 1 ? undefined : 'matt' });
  if (F3) for (const g of Object.values(B.t).flat()) { const f = g.attributes.color, a = []; for (let i = 0; i < f.count; i++) a.push(Math.sqrt((f.getX(i) + f.getY(i) + f.getZ(i)) / 3)); const s = [...a].sort((p, q) => p - q), lo = s[Math.floor(s.length * .04)], hi = s[Math.floor(s.length * .96)]; for (let i = 0; i < f.count; i++) { const u = klemm((a[i] - lo) / (hi - lo || 1), 0, 1), k = u > .5 ? m3_misch(F3[1], F3[0], u * 2 - 1) : m3_misch(F3[2], F3[1], u * 2); f.setXYZ(i, k.r, k.g, k.b); } }
  for (const g of Object.values(B.t).flat()) if (ton !== 1) g.deleteAttribute('uv');
  if (art === 'brezel') {
    if (ton === 1 && !o.belag && !o.farben) B.teil(fein + '_salz', m);
    if (o.belag) { // Belag sitzt auf der echten Oberfläche: vorn und oben, gleichmäßig verteilt
      const q = Object.values(B.t).flat()[0].attributes, P = q.position, N = q.normal, r = w * .078, da = []; for (let i = 0; i < 1600 && da.length < 60; i++) { const k = Math.floor(m3_rausch(i, 1, 2) * P.count), X = P.getX(k), Y = P.getY(k), Z = P.getZ(k); if (N.getZ(k) < .35 && N.getY(k) < .8 || N.getZ(k) < -.1 || da.some((e) => Math.hypot(e[0] - X, e[1] - Y, e[2] - Z) < r * .55)) continue; da.push([X, Y, Z]); B.kugel(X, Y, Z, r * .2, o.belag === 1 ? '#25242C' : da.length % 2 ? '#E9D3A0' : '#6E8A3A', { n: 5, m: 4 }); } }
    return B.fertig();
  }
  if (o.belag) for (let i = 0; i < 70; i++) { const a = m3_rausch(i, 1, 1) * 6.28, q = Math.sqrt(m3_rausch(i, 2, 2)) * .85, X = Math.cos(a) * q, Z = Math.sin(a) * q, Y = Math.sqrt(Math.max(0, 1 - q * q)), e = art === 'stuten' || art === 'kasten', px = (e ? Math.sign(X) * Math.abs(X) ** .5 * .96 : X) * w / 2, py = Math.pow(Y, e ? .62 : .86) * h / 2 + h * .1, pz = (e ? Math.sign(Z) * Math.abs(Z) ** .42 * .9 : Z) * d / 2; if (o.belag === 1) B.kugel(px, py, pz, w * .013, '#1F1E27', { n: 5, m: 4 }); else if (o.belag === 2) B.kugel(px, py, pz, w * .022, ['#EAD8A8', '#7A8F3E', '#C9A05A'][i % 3], { n: 6, m: 4, sx: 1.7, sy: .6, ry: a }); else B.kasten(px, py, pz, w * .04, w * .04, w * .04, '#FFFFFF', { rx: a, rz: a * 2, mitte: true }); }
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
/** Teigi: das Bild aus dem Laden (mit Hut, Glas, Gesicht und Kostüm) wird Zeile für Zeile rund gemacht, dazu Hände und Schuhe aus Blender. Höhe gr, Füße im Nullpunkt */
const M3_TEIGI = { mat: null, quelle: null, geo: null, fertig: new Map() };
/** Runder Körper zum Bild: je Zeile so breit wie die Figur dort ist */
function m3_teigiKoerper(bild){
  const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bild, 0, 0, n, n); const a = g.getImageData(0, 0, n, n).data, Z = [];
  for (let y = 0; y < n; y++) { let l = -1, r = -1; for (let q = 0; q < n; q++) if (a[(y * n + q) * 4 + 3] > 215) { if (l < 0) l = q; r = q; } Z.push(l < 0 || r - l < 2 ? null : [(l + r + 1) / 2 / n - .5, (r - l + 1) / 2 / n]); }
  const da = Z.map((z, i) => z ? i : -1).filter((i) => i >= 0), y0 = da[0] ?? 0, y1 = da[da.length - 1] ?? n - 1, glatt = (i, k) => { let s = 0, m = 0; for (let j = -2; j <= 2; j++) { const z = Z[i + j]; if (z) { s += z[k]; m++; } } return m ? s / m : 0; }, R = 56, S = 26, P = [], U = [], I = [], grenze = .27 / TEIGI_SKALA * 1.06;
  for (const vorn of [1, -1]) for (let j = 0; j <= R; j++) { const y = y0 + (y1 + 1 - y0) * j / R, i = klemm(Math.round(y), y0, y1), c = glatt(i, 0), w = Math.max(.004, glatt(i, 1)) * 1.012, rand = Math.min(1, j / 2.2, (R - j) / 2.2), t = Math.min(w, grenze) * (.35 + .65 * Math.sqrt(rand)); for (let k = 0; k <= S; k++) { const q = (k / S - .5) * Math.PI, px = c + Math.sin(q) * w; P.push(px, .43 + .5 - y / n, Math.cos(q) * t * vorn); U.push(c + Math.sin(q) * w * .975 + .5, 1 - y / n); } }
  for (let b = 0; b < 2; b++) for (let j = 0; j < R; j++) for (let k = 0; k < S; k++) { const e = b * (R + 1) * (S + 1) + j * (S + 1) + k, f = e + S + 1; b ? I.push(e, e + 1, f, e + 1, f + 1, f) : I.push(e, f, e + 1, e + 1, f, f + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
  let breit = 0; for (const i of da) if (i > n * .6 && i < n * .8) breit = Math.max(breit, Math.min(Z[i][1], grenze)); geo.userData = { breit: breit || .2, unten: .93 - (y1 + 1) / n }; return geo;
}
function m3_teigiStoff(){
  if (M3_TEIGI.mat && (M3_TEIGI.quelle === TEIGI_BILD || !teigiBereit)) return M3_TEIGI.mat;
  // je Gesicht eine Textur, die bleibt (Version 313), alte Kostüme werden weggeräumt
  const F = M3_TEIGI.fertig; let e = F.get(TEIGI_BILD); if (!e) { e = { t: d3_textur(512, 512, (g) => { if (teigiBereit) g.drawImage(TEIGI_BILD, 0, 0, 512, 512); }), geo: m3_teigiKoerper(teigiBereit ? TEIGI_BILD : document.createElement('canvas')) }; if (teigiBereit) F.set(TEIGI_BILD, e); if (F.size > 6) { const k = F.keys().next().value, q = F.get(k); q.t.dispose(); q.geo.dispose(); F.delete(k); } } if (teigiBereit) M3_TEIGI.quelle = TEIGI_BILD; M3_TEIGI.geo = e.geo;
  if (!M3_TEIGI.mat) M3_TEIGI.mat = new THREE.MeshStandardMaterial({ map: e.t, transparent: false, alphaTest: .45, alphaToCoverage: true, roughness: .16, emissive: '#FFFFFF', emissiveMap: e.t, emissiveIntensity: .2 }); else { M3_TEIGI.mat.map = e.t; M3_TEIGI.mat.emissiveMap = e.t; }
  return M3_TEIGI.mat;
}
/** o.fuesse = false: ohne Schuhe (sitzt im Wagen). Bewegen: m3_teigiFrisch(t, { schritt, arme, hoch }) */
function m3_teigi(gr = 60, o = {}){
  const a = new THREE.Group(), stoff = m3_teigiStoff(), m = new THREE.Mesh(M3_TEIGI.geo, stoff); m.castShadow = true; a.add(m); a.userData = { bild: m, gr, ruhe: Math.random() * 6 };
  a.userData.haende = [-1, 1].map((s) => { const h = d3_modell('teigi_hand', () => d3_teil('teigi_hand')); h.userData.s = s; a.add(h); return h; }); a.userData.schuhe = o.fuesse === false ? [] : [-1, 1].map((s) => { const f = d3_modell('teigi_schuh', () => d3_teil('teigi_schuh')); f.userData.s = s; a.add(f); return f; }); m3_teigiFrisch(a); return a;
}
/** Jedes Bild einmal rufen: neue Teigi-Grafik übernehmen, Hände und Schuhe bewegen. schritt = Lauf-Winkel (null = steht), hoch 0..1 = Arme hoch */
function m3_teigiFrisch(t, o = {}){
  const u = t.userData; m3_teigiStoff(); const G = M3_TEIGI.geo, g = u.gr * TEIGI_SKALA, b = G.userData.breit * g, k = u.gr / 60, jubel = TEIGI_BILD === TEIGI_MIMIK.jubel && TEIGI_MIMIK.jubel ? 1 : 0, hoch = Math.max(o.hoch || 0, jubel), lauf = o.schritt, z = performance.now() / 1000 + u.ruhe, fuss = u.schuhe.length ? 3.2 * k : 0;
  u.hoch = (u.hoch ?? 0) + (hoch - (u.hoch ?? 0)) * .22; if (u.bild.geometry !== G) u.bild.geometry = G; u.bild.scale.setScalar(g); u.bild.position.y = fuss - G.userData.unten * g;
  for (const h of u.haende) { const s = h.userData.s, w = lauf == null ? Math.sin(z * 2 + s) * .08 : Math.sin(lauf + (s > 0 ? Math.PI : 0)); h.position.set(s * (b + 2.6 * k), fuss + u.gr * (.3 + u.hoch * .32) + (lauf == null ? w * 9 * k : Math.abs(w) * 2 * k), (lauf == null ? 5 : w * 11 + 2) * k); h.rotation.set(lauf == null ? 0 : -w * .8, s > 0 ? 0 : Math.PI, s * (lauf == null ? .15 : .1) + s * u.hoch * 2.3); h.scale.setScalar(k * .92); }
  for (const f of u.schuhe) { const s = f.userData.s, q = lauf == null ? 0 : lauf + (s > 0 ? 0 : Math.PI), vor = lauf == null ? 0 : Math.sin(q), auf = lauf == null ? 0 : Math.max(0, Math.cos(q)); f.position.set(s * b * .48, (4.6 + auf * 7) * k, (4 + vor * 12) * k); f.rotation.set(lauf == null ? 0 : -vor * .5 + auf * .35, s * .16, 0); f.scale.setScalar(k * .84); }
}

const m3_korn = (biegsam, gr = 1) => d3_teil('korn', { s: gr }, biegsam);
/** Mehlsack, Mitte unten */
function m3_sack(w = 26, h = 30, biegsam){ const B = new Bau(biegsam).teil('sack', { sx: w / 56, sy: h / 70, sz: w / 56 }), s = d3_schild(w * .62, h * .26, (g, a, b) => { g.fillStyle = '#C7502A'; g.font = `800 ${b * .82}px "Plus Jakarta Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MEHL', a / 2, b * .54, a); }, { durch: true, k: 6, biegsam }); s.position.set(0, h * .34, w * .46); B.dazu(s); return B.fertig(); }
function m3_kiste(w = 28, h = 26, d = 26, biegsam, voll){ return d3_teil(voll ? 'kiste_voll' : 'kiste', { sx: w / 28, sy: h / 26, sz: d / 28 }, biegsam); }
function m3_baum(h = 110, art = 0, biegsam, fern){ return d3_teil('baum' + art % 3 + (fern ? '_f' : ''), { s: h / 100 }, biegsam); }
/** Mensch, gut 80 hoch, Füße im Nullpunkt, schaut nach +z */
function m3_mensch(o = {}, biegsam){
  const B = new Bau(biegsam), s = (o.h || 80) / 80, farben = { haut: o.haut || '#F2C9A0', hemd: o.hemd || '#D0453A', haar: o.haar || '#5A3418', hose: o.hose || '#3E4A66' };
  B.teil(o.halb ? 'mensch_halb' : 'mensch', { s, farben }).teil('haar' + (o.stil || 0) % 3, { s, farben }); if (o.schuerze) B.teil('mensch_schuerze', { s }); if (o.muetze) B.teil('mensch_muetze', { s }); return B.fertig();
}
/** Maus, Bauch im Nullpunkt, etwa 2 r groß, schaut nach +z */
function m3_maus(r = 11, o = {}, biegsam){ const B = new Bau(biegsam), s = r / 10; B.teil('maus', { s, farben: { fell: o.fell || '#A39C98', bauch: o.bauch || '#E6DED8' } }); if (o.topf) B.teil('maus_topf', { s }); if (o.koch) B.teil('maus_koch', { s }); return B.fertig(); }
