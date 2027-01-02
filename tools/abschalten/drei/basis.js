// ═══ Version 300: echtes 3D (Three.js) für „Zum Abschalten“ ═══
// Die Spielregeln rechnen weiter in 360 × 480. DREI[spiel] baut dazu eine 3D-Welt: bild(s, t, dt) stellt sie ein, ueber(s, t) malt Schrift und Anzeigen
// auf die normale Leinwand darüber. Die Kamera ist so gerechnet, dass die Ebene z = 0 genau auf dem Spielfeld liegt (x wie im Spiel, y nach oben = -y).
// Ohne WebGL, ohne Grafikchip oder wenn es ruckelt, läuft die gemalte 2D-Fassung weiter.
const DREI = {};
const D3 = { da: false, an: false, r: null, cv: null, fein: 1, schatten: true, env: null, versuch: false, oberflaeche: true, bild: {}, biegen: { value: null }, tiefe: { value: 250 } };
/** „lahm“ gilt nur für den Tag, danach bekommt das Handy eine neue Chance (Version 301) */
const d3_wunsch = () => { try { const v = localStorage.getItem('lt_ab_3d') || ''; return v.startsWith('lahm') ? (v === 'lahm ' + tagKey() ? 'lahm' : '') : v; } catch { return ''; } };
function d3_setzen(v){ try { localStorage.setItem('lt_ab_3d', v === 'lahm' ? 'lahm ' + tagKey() : v); } catch {} D3.an = D3.da && v !== 'aus' && v !== 'lahm'; if (D3.cv) D3.cv.style.display = D3.an ? '' : 'none'; D3.fein = 1; D3.schatten = D3.oberflaeche = true; if (D3.da) d3_feineOberflaeche(true); for (const k of Object.keys(DREI)) if (DREI[k].w) DREI[k].w.sonne.castShadow = true; groesse(); if (!D3.da && v !== 'aus' && v !== 'lahm') d3_laden(); }
/** Schalter „3D-Grafik“ auf der Startkarte: nur, wenn das Gerät 3D kann (oder es hier ausgeschaltet wurde) */
function d3_schalter(){
  document.querySelector('.schalter-3d')?.remove(); const vor = ueber.querySelector('.modus') || ueber.querySelector('.los'); if (!vor || !ueber.classList.contains('start') || !(D3.da || ['aus', 'lahm'].includes(d3_wunsch()))) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'schalter schalter-3d'; b.setAttribute('aria-pressed', String(D3.an)); b.innerHTML = `<span class="spur"></span><span>3D-Grafik<small>${d3_wunsch() === 'lahm' ? 'Hat heute geruckelt, darum einfacher. Hier wieder an.' : 'Ohne 3D braucht das Spiel weniger Akku.'}</small></span>`; if (vor.classList.contains('los')) vor.before(b); else vor.after(b);
  b.addEventListener('click', () => { const an = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(an)); d3_setzen(an ? 'an' : 'aus'); });
}
function d3_hinweis(an){ feld.classList.toggle('laedt-3d', an); }
function d3_laden(){
  if (D3.versuch || d3_wunsch() === 'aus' || d3_wunsch() === 'lahm') return; D3.versuch = true; d3_hinweis(true);
  // Version 301: erst den Hinweis zeigen, dann bauen (das kann auf älteren Handys kurz dauern)
  const teile = d3_teileLaden(); teile.catch(() => {}); const s = document.createElement('script'); s.src = 'drei.js'; s.onerror = () => d3_hinweis(false); s.onload = () => teile.then(() => requestAnimationFrame(() => setTimeout(() => { try { d3_start(); } catch (e) { console.warn('3D geht nicht:', e.message); D3.da = D3.an = false; } requestAnimationFrame(() => setTimeout(() => d3_hinweis(false), 0)); }, 0)), (e) => { console.warn('3D geht nicht:', e.message); d3_hinweis(false); }); document.head.appendChild(s);
}
function d3_start(){
  const cv = document.createElement('canvas'); cv.id = 'g3'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(chip) && d3_wunsch() !== 'immer') { gl.getExtension('WEBGL_lose_context')?.loseContext(); return; } // ohne Grafikchip bleibt es bei 2D
  const r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); D3.an = false; cv.style.display = 'none'; });
  c.parentNode.insertBefore(cv, c); D3.cv = cv; D3.r = r; D3.biegen.value = new THREE.Vector2();
  // Umgebung für Spiegelungen: warme Backstube mit hellem Fenster
  const u = new THREE.Scene(), kugel = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: d3_textur(64, 64, (g) => { const v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, '#FFFDF5'); v.addColorStop(.45, '#DCE8F0'); v.addColorStop(.55, '#C9A67C'); v.addColorStop(1, '#6E4A2C'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); }) })); u.add(kugel);
  for (const [px, py, pz, w, h] of [[20, 24, 30, 16, 12], [-26, 16, 22, 10, 18]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5), side: THREE.DoubleSide })); l.position.set(px, py, pz); l.lookAt(0, 0, 0); u.add(l); }
  const pm = new THREE.PMREMGenerator(r); D3.env = pm.fromScene(u, .03).texture; pm.dispose();
  D3.da = true; D3.an = true; groesse(); d3_schalter();
}
function d3_groesse(){ if (!D3.r) return; D3.r.setPixelRatio(1); const k = D3.fein * Math.min(1, 2 / Math.max(1, c.width / Math.max(1, feld.clientWidth))); D3.r.setSize(Math.max(2, Math.round(c.width * k)), Math.max(2, Math.round(c.height * k)), false); }
/** Zu langsam: erst gröber und ohne feine Oberflächen, dann ohne Schatten, zuletzt zurück zu 2D */
function d3_langsamer(){
  if (D3.fein > .9) { D3.fein = .72; D3.oberflaeche = false; d3_feineOberflaeche(false); } else if (D3.schatten) { D3.schatten = false; for (const k of Object.keys(DREI)) if (DREI[k].w) DREI[k].w.sonne.castShadow = false; } else if (D3.fein > .6) D3.fein = .5; else { d3_setzen('lahm'); return; }
  d3_groesse();
}
function d3_textur(w, h, malen, wiederholen){ const cv = document.createElement('canvas'); cv.width = w; cv.height = h; malen(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (wiederholen) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// ── Welt mit Licht und Kamera ──
/** o: { D: Abstand, ex, ey: Auge in Spielfeld-Koordinaten, himmel, boden, sonne: [x, y, z], kraft, umgebung, nebel: [farbe, von, bis], schatten: halbe Breite } */
function d3_welt(o = {}){
  const w = { szene: new THREE.Scene(), kam: new THREE.PerspectiveCamera(), o }; w.kam.matrixAutoUpdate = true;
  w.hemi = new THREE.HemisphereLight(o.himmel || '#FFF6E4', o.boden || '#8A6240', o.hemi ?? 1.1); w.sonne = new THREE.DirectionalLight(o.licht || '#FFF0D2', o.kraft ?? 2.6); const s = o.sonne || [140, 260, 260]; w.sonne.position.set(...s);
  const h = o.schatten || 330, sc = w.sonne.shadow; w.sonne.castShadow = D3.schatten; sc.mapSize.set(o.karte || 1024, o.karte || 1024); Object.assign(sc.camera, { left: -h, right: h, top: h, bottom: -h, near: 10, far: 1600 }); sc.bias = -.0006; sc.normalBias = 1.2; sc.radius = 3;
  w.szene.add(w.hemi, w.sonne, w.sonne.target); w.szene.environment = D3.env; w.szene.environmentIntensity = o.umgebung ?? .55; if (o.nebel) w.szene.fog = new THREE.Fog(...o.nebel); if (o.himmelfarbe) w.szene.background = new THREE.Color(o.himmelfarbe); return w;
}
/** Kamera so, dass z = 0 genau das Spielfeld ist. ex, ey = wo das Auge steht (Spielfeld-Koordinaten), D = Abstand */
function d3_kamera(w, D, ex, ey, nah = 20, fern = 4000){ const n = nah / D, k = w.kam; k.position.set(ex, -ey, D); k.quaternion.identity(); k.updateMatrixWorld(); k.projectionMatrix.makePerspective(-ex * n, (W - ex) * n, (ey + OBEN) * n, -(H + UNTEN - ey) * n, nah, fern, k.coordinateSystem); k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); }
function d3_zeigen(w){ D3.r.render(w.szene, w.kam); }

// ── Material: wenige, geteilte. „matt“, „glanz“, „metall“, „licht“ (Fenster, Lampen) mit Farbe je Punkt ──
const D3_MAT = {}, D3_FASER = 64; // so viele Einheiten ist ein Struktur-Bild breit
function d3_biegsam(m){ m.onBeforeCompile = (s) => { s.uniforms.biegen = D3.biegen; s.uniforms.biegD = D3.tiefe; s.vertexShader = 'uniform vec2 biegen; uniform float biegD;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ float bz = -mvPosition.z, bq = max(0., bz - biegD); bq = bq * bq / 1e6 * bz / biegD; mvPosition.x += biegen.x * bq; mvPosition.y -= biegen.y * bq; gl_Position = projectionMatrix * mvPosition; }'); }; m.customProgramCacheKey = () => 'biegsam'; return m; }
function d3_mat(art, biegsam){
  const key = art + (biegsam ? '_b' : ''); if (D3_MAT[key]) return D3_MAT[key];
  if (art === 'glut') { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.toneMapped = false; return D3_MAT[key] = biegsam ? d3_biegsam(m) : m; } // Version 304: kräftig leuchtend, nicht blassrosa
  const o = { matt: { roughness: .78 }, glanz: { roughness: .28 }, metall: { roughness: .3, metalness: .75 }, gold: { roughness: .24, metalness: .42, emissive: '#7A4A00', emissiveIntensity: .35 }, licht: { roughness: .25, emissive: '#FFD27A', emissiveIntensity: 0 }, glas: { roughness: .06, metalness: .1, transparent: true, opacity: .38 }, holz: { roughness: .86 }, kruste: { roughness: .9 }, krusteglanz: { roughness: .52 }, stein: { roughness: .92, color: new THREE.Color(1.34, 1.34, 1.34) } }[art]; // Stein: das Struktur-Bild macht dunkler, die Farbe gleicht es aus
  const n = art === 'krusteglanz' ? 'kruste' : D3_TIEFE[art] ? art : ''; let fein = null; if (n) { o.map = D3.bild['map_' + n] ||= d3_struktur(n); fein = { ...(D3.bild['fein_' + n] ||= d3_oberflaeche(n)), glatt: o.roughness, name: n }; if (D3.oberflaeche) { o.normalMap = fein.normalMap; o.roughnessMap = fein.roughnessMap; } else o.roughness *= D3_TIEFE[n][1]; }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); if (fein) m.fein = fein; return D3_MAT[key] = biegsam ? d3_biegsam(m) : m;
}
/** Eigenes Material mit Bild */
function d3_bildMat(map, o = {}, biegsam){ const m = new (o.hell ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial)({ map, ...(o.hell ? {} : { roughness: o.rau ?? .7 }), transparent: !!o.durch, alphaTest: o.ab ?? 0, side: o.beide ? THREE.DoubleSide : THREE.FrontSide, depthWrite: o.tief ?? true }); if (o.hell) m.toneMapped = false; return biegsam ? d3_biegsam(m) : m; }

// ── Modell-Baukasten: viele Formen werden zu einem Modell verschmolzen (schnell zu zeichnen) ──
/** Braune Kästen sind in den Spielen immer aus Holz und bekommen die Maserung */
const D3_HOLZ = {};
function d3_istHolz(f){ if (typeof f !== 'string') return false; return D3_HOLZ[f] ??= (() => { const k = new THREE.Color(f).getHSL({}, THREE.SRGBColorSpace); return k.h > .055 && k.h < .115 && k.s > .26 && k.s < .72 && k.l > .12 && k.l < .74; })(); }
class Bau {
  constructor(biegsam){ this.t = {}; this.b = biegsam; this.extra = []; }
  form(geo, farbe, o = {}){
    const art = o.art || 'matt', g = geo.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    const p = g.attributes.position, n = p.count, f = new Float32Array(n * 3), k = new THREE.Color(), v = new THREE.Vector3(), fest = typeof farbe !== 'function'; if (fest) k.set(farbe);
    for (let i = 0; i < n; i++) { if (!fest) k.set(farbe(v.fromBufferAttribute(p, i), i)); f[i * 3] = k.r; f[i * 3 + 1] = k.g; f[i * 3 + 2] = k.b; }
    if (art === 'holz') { // Maserung läuft entlang der längsten Seite
      g.computeBoundingBox(); const q = g.boundingBox.getSize(v).toArray(), l = o.faser ?? q.indexOf(Math.max(...q)), N = g.attributes.normal, u = new Float32Array(n * 2), v0 = ((o.x || 0) * .37 + (o.y || 0) * .61 + (o.z || 0) * .23) % 1, P = p.array, A = N.array;
      for (let i = 0; i < n; i++) { let d = 0, h = -1; for (let j = 0; j < 3; j++) { const a = Math.abs(A[i * 3 + j]) * (j === l ? .6 : 1); if (a > h) { h = a; d = j; } } const w = d === l ? (l + 1) % 3 : 3 - l - d; u[i * 2] = P[i * 3 + l] / D3_FASER + v0 * 7; u[i * 2 + 1] = P[i * 3 + w] / D3_FASER + v0; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    }
    g.applyMatrix4(m); g.setAttribute('color', new THREE.BufferAttribute(f, 3)); (this.t[art] ||= []).push(g); return this;
  }
  /** Kasten mit runden Kanten; x, y, z = Mitte unten, wenn unten gesetzt ist, sonst Mitte */
  kasten(px, py, pz, w, h, d, farbe, o = {}){ const r = Math.min(o.r ?? 0, w / 2 - .01, h / 2 - .01, d / 2 - .01), g = r > .2 ? new THREE.RoundedBoxGeometry(w, h, d, o.fein || 2, r) : new THREE.BoxGeometry(w, h, d); return this.form(g, farbe, { ...o, art: o.art || (d3_istHolz(farbe) ? 'holz' : undefined), x: px, y: py + (o.mitte ? 0 : h / 2), z: pz }); }
  zyl(px, py, pz, r1, r2, h, farbe, o = {}){ return this.form(new THREE.CylinderGeometry(r1, r2, h, o.n || 18), farbe, { ...o, x: px, y: py + (o.mitte ? 0 : h / 2), z: pz }); }
  kugel(px, py, pz, r, farbe, o = {}){ return this.form(new THREE.SphereGeometry(r, o.n || 18, o.m || 12), farbe, { ...o, x: px, y: py, z: pz }); }
  ring(px, py, pz, r, d, farbe, o = {}){ return this.form(new THREE.TorusGeometry(r, d, o.m || 8, o.n || 24, o.bogen || Math.PI * 2), farbe, { ...o, x: px, y: py, z: pz }); }
  rohr(punkte, d, farbe, o = {}){ return this.form(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)), !!o.zu), o.n || 24, d, o.m || 8, !!o.zu), farbe, o); }
  dreh(profil, farbe, o = {}){ return this.form(new THREE.LatheGeometry(profil.map((p) => new THREE.Vector2(...p)), o.n || 24), farbe, o); }
  /** Umriss (2D-Punkte) mit Dicke */
  platte(punkte, dicke, farbe, o = {}){ const s = new THREE.Shape(punkte.map((p) => new THREE.Vector2(...p))); return this.form(new THREE.ExtrudeGeometry(s, { depth: dicke, bevelEnabled: !!o.kante, bevelSize: o.kante || 0, bevelThickness: o.kante || 0, bevelSegments: 2, curveSegments: 10 }), farbe, o); }
  dazu(obj){ this.extra.push(obj); return this; }
  fertig({ schatten = true } = {}){
    const gr = new THREE.Group(); for (const [art, l] of Object.entries(this.t)) { if (l.some((g) => g.attributes.uv)) for (const g of l) if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const m = new THREE.Mesh(THREE.mergeGeometries(l, false), d3_mat(art, this.b)); m.castShadow = schatten && art !== 'glas'; m.receiveShadow = art !== 'glas'; gr.add(m); l.forEach((g) => g.dispose()); }
    for (const e of this.extra) gr.add(e); return gr;
  }
}
/** Modell einmal bauen, dann Kopien ausgeben (teilen sich Form und Material) */
const D3_VORLAGE = {};
function d3_modell(key, bauen){ const v = D3_VORLAGE[key] ||= bauen(); return v.clone(); }
/** Schild mit Text oder eigenem Bild (Ebene, vorn = +z) */
function d3_schild(w, h, malen, o = {}){ const t = d3_textur(Math.round(w * (o.k || 4)), Math.round(h * (o.k || 4)), (g) => { g.scale(o.k || 4, o.k || 4); malen(g, w, h); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), d3_bildMat(t, { durch: o.durch, ab: o.durch ? .35 : 0, beide: o.beide, hell: o.hell }, o.biegsam)); m.receiveShadow = !o.hell; return m; }
/** Vorrat an Kopien: vorrat.nimm(key, bauen) im Bild, danach vorrat.ende() blendet Unbenutztes aus */
class Vorrat {
  constructor(eltern){ this.e = eltern; this.p = {}; }
  anfang(){ for (const k in this.p) this.p[k].n = 0; }
  nimm(key, bauen){ const p = this.p[key] ||= { l: [], n: 0 }; let o = p.l[p.n]; if (!o) { o = d3_modell(key, bauen); p.l.push(o); this.e.add(o); } p.n++; o.visible = true; return o; }
  ende(){ for (const k in this.p) { const p = this.p[k]; for (let i = p.n; i < p.l.length; i++) p.l[i].visible = false; } }
}
/** Viele gleiche Dinge in einem Zug: schwarm.setze(i, x, y, z, rx, ry, rz, s) */
class Schwarm {
  constructor(eltern, vorlage, n){ this.m = []; vorlage.updateMatrixWorld(true); vorlage.traverse((o) => { if (o.isMesh) { const i = new THREE.InstancedMesh(o.geometry, o.material, n); i.castShadow = o.castShadow; i.receiveShadow = false; i.frustumCulled = false; i.count = 0; eltern.add(i); this.m.push(i); } }); this.max = n; this.d = new THREE.Object3D(); this.n = 0; }
  anfang(){ this.n = 0; }
  setze(px, py, pz, rx = 0, ry = 0, rz = 0, s = 1){ if (this.n >= this.max) return; const d = this.d; d.position.set(px, py, pz); d.rotation.set(rx, ry, rz); d.scale.setScalar(s); d.updateMatrix(); for (const m of this.m) m.setMatrixAt(this.n, d.matrix); this.n++; }
  ende(){ for (const m of this.m) { m.count = this.n; m.instanceMatrix.needsUpdate = true; } }
}
/** Weicher Lichtschein (Sprite) */
function d3_schein(farbe = '#FFD98A', additiv = true){ const t = D3.scheinT ||= d3_textur(64, 64, (g) => { const v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.35, 'rgba(255,255,255,.42)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: farbe, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false })); s.renderOrder = 5; return s; }
/** Zeichenhilfen der 2D-Leinwand (brot, SYM …) in ein Bild malen: x wird kurz umgelenkt */
function d3_malbild(w, h, malen, k = 3){ return d3_textur(Math.round(w * k), Math.round(h * k), (g) => { g.scale(k, k); malen(g); }); }
/** Mit den normalen Zeichen-Hilfen (x, rr, SYM, text …) malen und als Bild mitnehmen; Nullpunkt = Mitte */
function d3_abmalen(w, h, malen, k = 3){
  const cw = Math.round(w * k), ch = Math.round(h * k), kk = Math.min(1, c.width / cw, c.height / ch) * k, b = document.createElement('canvas'); b.width = Math.round(w * kk); b.height = Math.round(h * kk);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, b.width, b.height); x.setTransform(kk, 0, 0, kk, b.width / 2, b.height / 2); x.globalAlpha = 1; malen(); ohneSchatten(); b.getContext('2d').drawImage(c, 0, 0, b.width, b.height, 0, 0, b.width, b.height); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, b.width, b.height); x.restore();
  const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Ein Bild in 3D. false = dieses Spiel gerade in 2D malen */
function d3_malen(t, dt){
  const s = D3.an && DREI[spiel.key]; if (!s) return false;
  try {
    if (!s.w) { x.save(); s.bauen(); x.restore(); }
    if (s.bild(spiel, t, dt) === false) return false;
    d3_zeigen(s.w); umfeldBild(D3.cv);
  } catch (e) { console.warn('3D aus:', e.message, e.stack); D3.an = false; D3.cv.style.display = 'none'; return false; }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.restore(); s.ueber(spiel, t); return true;
}
/** Ein Modell als freigestelltes Foto (für Knöpfe und Symbole): einmal vor Schwarz, einmal vor Weiß, daraus die Durchsichtigkeit */
function d3_foto(obj, o = {}){
  const n = o.n || 128, r = D3.r; if (r.domElement.width < n || r.domElement.height < n) return null;
  const F = D3.fotoWelt ||= (() => { const s = new THREE.Scene(); s.environment = D3.env; s.environmentIntensity = .6; const h = new THREE.HemisphereLight('#FFFFFF', '#A07850', 1.5), l = new THREE.DirectionalLight('#FFF3DC', 2.4); l.position.set(-60, 120, 100); s.add(h, l); return { s, k: new THREE.PerspectiveCamera(24, 1, 1, 2000) }; })();
  const kiste = new THREE.Box3().setFromObject(obj), m = kiste.getCenter(new THREE.Vector3()), g = kiste.getSize(new THREE.Vector3()), gr = o.gr || Math.max(g.x, g.y, g.z * .8) * 1.12, ab = gr / 2 / Math.tan(12 * Math.PI / 180) + g.z * .4, h = o.hoch ?? .5;
  F.k.position.set(m.x + ab * .22, m.y + ab * h, m.z + ab * Math.sqrt(Math.max(.05, 1 - h * h))); F.k.lookAt(m); F.s.add(obj);
  const bild = (f) => { F.s.background = new THREE.Color(f); r.setViewport(0, 0, n, n); r.setScissor(0, 0, n, n); r.setScissorTest(true); r.render(F.s, F.k); const cv = document.createElement('canvas'); cv.width = cv.height = n; const q = cv.getContext('2d', { willReadFrequently: true }); q.drawImage(r.domElement, 0, r.domElement.height - n, n, n, 0, 0, n, n); return [cv, q, q.getImageData(0, 0, n, n)]; };
  const [, , s] = bild('#000000'), [cv, q, w] = bild('#FFFFFF'), a = s.data, b = w.data; F.s.remove(obj); r.setScissorTest(false); r.setViewport(0, 0, r.domElement.width, r.domElement.height);
  for (let i = 0; i < a.length; i += 4) { const al = 255 - Math.max(0, Math.min(255, ((b[i] - a[i]) + (b[i + 1] - a[i + 1]) + (b[i + 2] - a[i + 2])) / 3)); a[i + 3] = al; if (al > 4) for (let k = 0; k < 3; k++) a[i + k] = Math.min(255, a[i + k] * 255 / al); } q.putImageData(s, 0, 0); return cv;
}
