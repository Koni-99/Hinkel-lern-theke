// ═══ Blender-Modelle (Version 316) ═══ fertige Bauteile aus public/abschalten/modelle.bin, gebaut mit tools/abschalten/blender/bau.py
// d3_teil(name, { farben: { hemd: '#…' }, w, h, d }) gibt ein Modell, Bau.teil(name, { x, y, z, rx …, s, farben }) fügt es in ein größeres Modell ein.
const D3_TEILE = { kopf: null, puffer: null, geo: {} };
async function d3_teileLaden(){
  const a = await fetch('modelle.bin'); if (!a.ok) throw new Error('modelle.bin fehlt');
  const b = await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  D3_TEILE.kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); D3_TEILE.puffer = new Uint8Array(b, 4 + n);
}
const d3_hatTeil = (name) => !!D3_TEILE.kopf.teile[name];
/** Farbwert 0..255 (wie im Bild) in Licht umrechnen */
const D3_LICHT = Float32Array.from({ length: 256 }, (_, i) => { const u = i / 255; return u <= .04045 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4; });
/** Zahlen eines Bauteils auspacken: [{ a: Material, s: Platzhalter, geo }] */
function d3_teilRoh(name){
  if (D3_TEILE.geo[name]) return D3_TEILE.geo[name]; const T = D3_TEILE.kopf.teile[name], B = D3_TEILE.puffer; if (!T) throw new Error('Bauteil fehlt: ' + name);
  const [x0, y0, z0, gr] = T.b, f = gr / 8191;
  return D3_TEILE.geo[name] = T.t.map((t) => {
    let o = t.o; const reihe = (n, k) => { const r = new Uint16Array(n * k); for (let j = 0; j < k; j++) for (let i = 0, v = 0; i < n; i++) { v = (v + B[o + j * n + i] + (B[o + (k + j) * n + i] << 8)) & 65535; r[i * k + j] = v; } o += n * k * 2; return r; };
    const P = reihe(t.v, 3), p = new Float32Array(t.v * 3), nn = new Float32Array(t.v * 3), c = new Float32Array(t.v * 3); for (let i = 0; i < t.v; i++) { p[i * 3] = P[i * 3] * f + x0; p[i * 3 + 1] = P[i * 3 + 1] * f + y0; p[i * 3 + 2] = P[i * 3 + 2] * f + z0; }
    for (let j = 0; j < 3; j++) for (let i = 0; i < t.v; i++) nn[i * 3 + j] = (B[o + j * t.v + i] << 24 >> 24) / 127; o += t.v * 3; for (let j = 0; j < 3; j++) for (let i = 0; i < t.v; i++) c[i * 3 + j] = D3_LICHT[B[o + j * t.v + i]]; o += t.v * 3;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (t.u) { const U = reihe(t.v, 2), u = new Float32Array(t.v * 2); for (let i = 0; i < t.v * 2; i++) u[i] = (U[i] * t.u[2] / 8191 + t.u[i & 1]) / D3_FASER; g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
    g.setIndex(new THREE.BufferAttribute(reihe(t.d * 3, 1), 1)); if (t.a === 'matt' && D3_STEIN.test(name)) { d3_steinUv(g); return { a: 'stein', s: t.s || '', geo: g }; } return { a: t.a, s: t.s || '', geo: g };
  });
}
/** Kopie mit eingesetzten Farben. farben[name] = Farbe; fehlt sie (null), fällt das Teil weg */
function d3_teilGeo(t, farben = {}){
  const g = t.geo.clone(); if (!t.s) return g; const f = g.attributes.color, [s1, s2] = t.s.split('+'), k = new THREE.Color(farben[s1] || '#FFFFFF'); if (farben[s1] === null) return null;
  if (s2) { const q = new THREE.Color(farben[s2] || '#FFFFFF'); for (let i = 0; i < f.count; i++) { const u = f.getX(i), m = f.getY(i); f.setXYZ(i, lerp(k.r, q.r, m) * u, lerp(k.g, q.g, m) * u, lerp(k.b, q.b, m) * u); } }
  else for (let i = 0; i < f.count; i++) f.setXYZ(i, f.getX(i) * k.r, f.getY(i) * k.g, f.getZ(i) * k.b); return g;
}
Bau.prototype.teil = function (name, o = {}){
  const s = o.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3((o.sx ?? 1) * s, (o.sy ?? 1) * s, (o.sz ?? 1) * s)); if (o.kipp) m.multiply(new THREE.Matrix4().makeRotationX(o.kipp));
  for (const t of d3_teilRoh(name)) { const g = d3_teilGeo(t, o.farben); if (!g) continue; g.applyMatrix4(m); if (m.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } } (this.t[o.art || (o.arten && o.arten[t.s]) || t.a] ||= []).push(g); } return this;
};
function d3_teil(name, o = {}, biegsam){ return new Bau(biegsam).teil(name, o).fertig(); }
/** Fein-Struktur (Holzmaserung, Kruste) als graues Bild */
function d3_struktur(name){ const q = D3_TEILE.kopf.bilder[name], t = d3_textur(q.n, q.n, (g) => { const b = g.createImageData(q.n, q.n); for (let i = 0; i < q.n * q.n; i++) { const v = D3_TEILE.puffer[q.o + i]; b.data[i * 4] = b.data[i * 4 + 1] = b.data[i * 4 + 2] = v; b.data[i * 4 + 3] = 255; } g.putImageData(b, 0, 0); }, true); return t; }
/** Bauteil auf genau w × h bringen. Nullpunkt: linke untere Ecke, mitte: true = unten in der Mitte; d = Tiefe */
function d3_teilMass(name){ const K = D3_TEILE.mass ||= {}; return K[name] ||= (() => { const b = new THREE.Box3(); for (const t of d3_teilRoh(name)) b.union(new THREE.Box3().setFromBufferAttribute(t.geo.attributes.position)); return b; })(); }
function d3_ding(name, w, h, o = {}){ const b = d3_teilMass(name), sx = w / (b.max.x - b.min.x), sy = h / (b.max.y - b.min.y), sz = o.d ? o.d / (b.max.z - b.min.z) : (sx + sy) / 2, g = new THREE.Group(); g.add(d3_teil(name, { ...o, sx, sy, sz, x: (o.mitte ? 0 : w / 2) - (b.min.x + b.max.x) / 2 * sx, y: -b.min.y * sy })); return g; }
/** Bauteil auf w × h × d strecken, ohne dass sich die Kanten verziehen: nur die Mitte wird länger, rand bleibt (wie bei einem Bilderrahmen).
    Liegt wie B.kasten: x und z in der Mitte, y unten (mitte: true = auch y mittig). w, h oder d = null: dort bleibt das Teil, wie es ist. Gedreht wird um (x, y, z). */
Bau.prototype.strecke = function (name, x, y, z, w, h, d, o = {}){
  const b = d3_teilMass(name), ziel = [w, h, d], von = [b.min.x, b.min.y, b.min.z], bis = [b.max.x, b.max.y, b.max.z], rand = o.rand ?? 6, K = [0, 1, 2].map((i) => { const L = bis[i] - von[i], M = ziel[i]; if (M == null || L < 1e-6) return null; const r = Math.min(rand, L * .49), q = Math.min(r, M * .49); return { L, M, r, q, k: (M - 2 * q) / (L - 2 * r), a: i === 1 && !o.mitte ? 0 : -M / 2 }; });
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(1, 1, 1));
  for (const t of d3_teilRoh(name)) { const g = d3_teilGeo(t, o.farben); if (!g) continue; const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) for (let j = 0; j < 3; j++) { const e = K[j]; if (!e) continue; const u = p[i + j] - von[j]; p[i + j] = e.a + (u < e.r ? u * e.q / e.r : u > e.L - e.r ? e.M - (e.L - u) * e.q / e.r : e.q + (u - e.r) * e.k); } g.applyMatrix4(m); (this.t[o.art || (o.arten && o.arten[t.s]) || t.a] ||= []).push(g); } return this;
};
const d3_f = (f, o) => ({ farben: { f }, ...o });
