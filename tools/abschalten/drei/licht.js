// ═══ Version 317: Farbstimmung, Lichtstrahlen, feine Oberflächen ═══
// Alles ohne extra Bild-Durchgang, damit es auf Handys wenig kostet.

// ── Farbstimmung: zwei durchsichtige Ebenen über dem fertigen Bild ──
// oben, unten: Farben kräftiger oder schwächer (1 = gleich), hebe: so viel Farbe bekommen die dunklen Stellen, rand: dunkler Bildrand
const d3_st = (oben, unten, hebe = [0, 0, 0], rand = .1) => ({ oben, unten, hebe, rand });
const D3_STIMMUNG = {
  neutral: d3_st([1, 1, 1], [1, 1, 1], [0, 0, 0], 0),
  backstube: d3_st([1.07, 1.02, .95], [1.05, .99, .92], [.022, .008, 0], .16), lager: d3_st([.97, 1.01, 1.05], [.98, .99, 1], [0, .006, .018], .16), laden: d3_st([1.08, 1.03, .95], [1.05, 1, .94], [.02, .01, 0], .12),
  strasse: d3_st([1.03, 1.03, 1], [1.05, 1.02, .95]), markt: d3_st([1.07, 1.03, .95], [1.06, 1.01, .92], [.012, .006, 0]), altstadt: d3_st([1.09, 1, .93], [1.07, .98, .9], [.02, .004, .01], .14), rhein: d3_st([.96, 1.03, 1.08], [1, 1.03, 1.03], [0, .006, .016]),
  weihnacht: d3_st([.9, .97, 1.13], [1.03, .98, 1], [.014, .008, .034], .2), traum: d3_st([1.06, .95, 1.1], [1.08, .98, 1.06], [.035, .01, .045], .14),
  kuehlraum: d3_st([.9, 1.01, 1.1], [.92, 1, 1.08], [0, .012, .03], .14), ofenraum: d3_st([1.1, .96, .82], [1.14, .97, .8], [.035, .008, 0], .22), dachboden: d3_st([.84, .93, 1.18], [.9, .94, 1.1], [.008, .008, .04], .28),
  keller: d3_st([.9, .96, 1.14], [.94, .96, 1.06], [.006, .008, .034], .26), halle: d3_st([1.08, 1, .88], [1.06, .98, .88], [.018, .006, 0], .16), wiese: d3_st([1.05, 1.05, .93], [1.05, 1.03, .92], [.008, .01, 0], .08),
  morgen: d3_st([1.1, 1, .9], [1.08, 1, .9], [.035, .016, .008]), abend: d3_st([1.1, .94, .94], [1.06, .93, .98], [.03, .004, .035], .16), nacht: d3_st([.9, .94, 1.14], [.92, .94, 1.1], [.008, .008, .035], .18), grau: d3_st([.96, 1, 1.05], [.96, 1, 1.04], [.008, .012, .018]),
  feuer: d3_st([1.14, 1.02, .8], [1.12, 1, .8], [.04, .012, 0], .2),
};
const D3_STIMMUNG_VON = { fliesen: 'backstube', stein: 'keller' };
const d3_stHole = (q) => typeof q === 'string' ? D3_STIMMUNG[q] || D3_STIMMUNG[D3_STIMMUNG_VON[q]] || D3_STIMMUNG.neutral : q;
/** Mehrere Stimmungen mischen: d3_stMisch('strasse', ['abend', .4], …) */
function d3_stMisch(a, ...z){ let e = d3_stHole(a); for (const [b, u] of z) if (u > 0) { const q = d3_stHole(b), m = (v, w) => v.map((n, i) => lerp(n, w[i], u)); e = { oben: m(e.oben, q.oben), unten: m(e.unten, q.unten), hebe: m(e.hebe, q.hebe), rand: lerp(e.rand, q.rand, u) }; } return e; }
function d3_ebeneVoll(frag, uniforms, quelle, ziel){ const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, blending: 5, blendEquation: 100, blendSrc: quelle, blendDst: ziel })); m.frustumCulled = false; m.renderOrder = 9999; return m; } // 5 = eigene Mischung, 100 = zusammenzählen
/** Stimmung einer Welt setzen; der Wechsel geht weich, sofort = gleich ganz */
function d3_stimmung(w, q, sofort){
  const z = d3_stHole(q); let s = w.stimmung;
  if (!s) { const v = () => ({ value: new THREE.Vector3(1, 1, 1) }); s = w.stimmung = { oben: v(), unten: v(), hebe: v(), rand: { value: 0 } };
    s.a = d3_ebeneVoll('varying vec2 p; uniform vec3 hebe; void main(){ gl_FragColor = vec4(hebe, 1. - max(hebe.r, max(hebe.g, hebe.b))); }', { hebe: s.hebe }, 201, 204); // Ergebnis = hebe + Bild × Rest
    s.b = d3_ebeneVoll('varying vec2 p; uniform vec3 oben, unten; uniform float rand; void main(){ vec2 q = p * vec2(.62, .78); float r = 1. - rand * smoothstep(.35, 1., dot(q, q)); gl_FragColor = vec4(mix(unten, oben, smoothstep(-.7, .7, p.y)) * r * .5, 1.); }', { oben: s.oben, unten: s.unten, rand: s.rand }, 208, 202); // Ergebnis = 2 × Farbe × Bild
    s.b.renderOrder = 10000; w.szene.add(s.a, s.b); sofort = true; }
  const u = sofort ? 1 : .05; for (const k of ['oben', 'unten', 'hebe']) { const v = s[k].value; v.set(lerp(v.x, z[k][0], u), lerp(v.y, z[k][1], u), lerp(v.z, z[k][2], u)); } s.rand.value = lerp(s.rand.value, z.rand, u); s.a.visible = s.hebe.value.x + s.hebe.value.y + s.hebe.value.z > .002;
}

// ── Lichtstrahlen: schräge, durchsichtige Bahnen vom Fenster zum Boden ──
function d3_strahlBild(){ return d3_textur(128, 128, (g) => { const b = g.createImageData(128, 128), R = (k) => { const s = Math.sin(k * 127.1) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < 128; i++) { const u = i / 127; let s = 0; for (let k = 0; k < 6; k++) { const m = (k + .5) / 6 + (R(k + 1) - .5) * .08, d = (u - m) / (.05 + R(k + 20) * .05); s += Math.exp(-d * d) * (.55 + R(k + 40) * .45); } s = Math.min(1, s * .8 + .16) * Math.min(1, u * 7, (1 - u) * 7); for (let j = 0; j < 128; j++) { const v = j / 127, q = Math.round(255 * s * Math.min(1, v * 12) * (1 - v) ** 1.35), o = (j * 128 + i) * 4; b.data[o] = b.data[o + 1] = b.data[o + 2] = q; b.data[o + 3] = 255; } } g.putImageData(b, 0, 0); }); }
const D3_STRAHL = {};
/** Nullpunkt = Mitte oben am Fenster. b = Breite, lang = nach unten, schraeg = zur Seite, vor = zum Spieler hin */
function d3_strahl(b, lang, schraeg, vor, farbe = '#FFE3A8', kraft = .62, weit = 1.35){
  const key = farbe + kraft, m = D3_STRAHL[key] ||= (() => { const q = new THREE.MeshBasicMaterial({ map: D3.strahlT ||= d3_strahlBild(), color: farbe, transparent: true, opacity: kraft, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); q.toneMapped = false; q.kraft = kraft; return q; })();
  const n = 6, P = [], U = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n; P.push((u - .5) * b * lerp(1, weit, v) + schraeg * v, -lang * v, vor * v); U.push(u, 1 - v); if (i < n && j < n) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.renderOrder = 3; return o;
}
/** Strahlen atmen ganz leicht. hell = 0 bis 1 (abends schwächer) */
function d3_strahlen(hell = 1){ const t = ohneBewegung ? 0 : performance.now() / 1900; let i = 0; for (const k in D3_STRAHL) { const m = D3_STRAHL[k]; m.opacity = m.kraft * hell * (.9 + .1 * Math.sin(t + i++)); } }

// ── Feine Oberflächen: aus dem grauen Struktur-Bild werden Rillen (Normalen) und Glanz (Rauheit) berechnet, das spart Ladezeit ──
const D3_TIEFE = { holz: [2.2, .78, .9], kruste: [3.4, .7, 1.1], stein: [3, .88, .5] }; // Tiefe der Rillen, Rauheit im Mittel, wie stark Rillen matter sind
function d3_oberflaeche(name){
  const q = D3_TEILE.kopf.bilder[name], n = q.n, H = (i, j) => D3_TEILE.puffer[q.o + ((j + n) % n) * n + (i + n) % n], [tief, mittel, k] = D3_TIEFE[name]; let m = 0; for (let i = 0; i < n * n; i++) m += D3_TEILE.puffer[q.o + i]; m /= n * n;
  const bild = (f) => { const t = d3_textur(n, n, (g) => { const b = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, v = f(i, j); b.data[o] = v[0]; b.data[o + 1] = v[1]; b.data[o + 2] = v[2]; b.data[o + 3] = 255; } g.putImageData(b, 0, 0); }, true); t.colorSpace = ''; return t; };
  return { normalMap: bild((i, j) => { const a = (H(i - 1, j) - H(i + 1, j)) / 255 * tief, b = (H(i, j + 1) - H(i, j - 1)) / 255 * tief, l = Math.hypot(a, b, 1); return [(a / l + 1) * 127.5, (b / l + 1) * 127.5, (1 / l + 1) * 127.5]; }), roughnessMap: bild((i, j) => { const v = klemm(mittel + (m - H(i, j)) / 255 * k, .2, 1) * 255; return [v, v, v]; }) };
}
/** Auf langsamen Handys: feine Oberflächen weglassen (an = false) */
function d3_feineOberflaeche(an){ for (const k in D3_MAT) { const m = D3_MAT[k]; if (!m.fein || !!m.normalMap === an) continue; m.normalMap = an ? m.fein.normalMap : null; m.roughnessMap = an ? m.fein.roughnessMap : null; m.roughness = an ? 1 * m.fein.glatt : m.fein.glatt * D3_TIEFE[m.fein.name][1]; m.needsUpdate = true; } }
/** Diese Bauteile sind aus Stein: sie bekommen Poren. Die Bild-Koordinaten werden beim Laden aus der Form berechnet */
const D3_STEIN = /^(g_ziegel|x_ziegel|x_mauer|z_stein|z_mauer|z_randstein|b_gehweg|b_platz|steinofen)$/;
function d3_steinUv(g){ const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = Math.abs(N[i * 3]), b = Math.abs(N[i * 3 + 1]), c = Math.abs(N[i * 3 + 2]); u[i * 2] = (a > b && a > c ? P[i * 3 + 2] : P[i * 3]) / D3_FASER; u[i * 2 + 1] = (b >= a && b > c ? P[i * 3 + 2] : P[i * 3 + 1]) / D3_FASER; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }

// ── Instancing: gleiche Dinge in einem Zug zeichnen ──
/** Wie Vorrat, aber jede Sorte wird auf einmal gezeichnet, egal wie oft sie vorkommt. nimm() gibt einen Platzhalter mit position, rotation und scale.
    Sorten mit weichem Lichtschein (Sprite) bleiben einzelne Modelle. */
class VorratSchwarm extends Vorrat {
  /** nah: nur Dinge bis zu dieser Entfernung werfen einen Schatten (weiter hinten sieht man ihn nicht) */
  constructor(eltern, nah = 900){ super(eltern); this.nah = nah; }
  nimm(key, bauen){
    const p = this.p[key] ||= this.sorte(key, bauen); if (p.einzeln) return super.nimm(key, bauen);
    let o = p.l[p.n]; if (!o) { o = new THREE.Object3D().copy(p.vorlage, false); p.l.push(o); } p.n++; return o;
  }
  sorte(key, bauen){
    const v = d3_modell(key, bauen), p = { l: [], n: 0, vorlage: v, m: [], platz: 0, einzeln: false }; v.traverse((o) => { if (o.isSprite || o.isInstancedMesh) p.einzeln = true; }); if (p.einzeln) return p;
    v.updateMatrixWorld(true); const um = v.matrixWorld.clone().invert(); v.traverse((o) => { if (o.isMesh) p.m.push({ o, lage: um.clone().multiply(o.matrixWorld), i: null }); }); return p;
  }
  ende(){
    const M = this.M ||= new THREE.Matrix4();
    for (const k in this.p) { const p = this.p[k]; if (!p.einzeln) { let j = 0; for (let i = 0; i < p.n; i++) if (p.l[i].position.z > -this.nah) { const o = p.l[i]; p.l[i] = p.l[j]; p.l[j++] = o; } p.s = j; } // nahe zuerst
      if (p.einzeln) { for (let i = p.n; i < p.l.length; i++) p.l[i].visible = false; continue; }
      if (p.n > p.platz) { p.platz = Math.max(4, p.n + (p.n >> 1)); for (const q of p.m) { if (q.i) { this.e.remove(q.i); q.i.dispose(); } const i = q.i = new THREE.InstancedMesh(q.o.geometry, q.o.material, p.platz); i.instanceMatrix.setUsage(35048); i.castShadow = q.o.castShadow; i.receiveShadow = q.o.receiveShadow; i.renderOrder = q.o.renderOrder; i.frustumCulled = false; i.onBeforeShadow = () => { i.count = p.s; }; i.onAfterShadow = () => { i.count = p.n; }; this.e.add(i); } }
      for (let i = 0; i < p.n; i++) p.l[i].updateMatrix(); for (const q of p.m) { if (!q.i) continue; q.i.visible = p.n > 0; q.i.count = p.n; if (!p.n) continue; for (let i = 0; i < p.n; i++) q.i.setMatrixAt(i, M.multiplyMatrices(p.l[i].matrix, q.lage)); q.i.instanceMatrix.needsUpdate = true; } }
  }
}
