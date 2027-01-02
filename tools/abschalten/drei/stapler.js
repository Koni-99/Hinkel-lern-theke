// ═══ Brot-Stapler in 3D (Version 300) ═══ Turm bei z = 0, x wie im Spiel, y = -Spiel-y; die Welt dahinter liegt weiter hinten und sinkt weg
/** Brot mit gerade abgeschnittenen Seiten: Punkte außerhalb werden auf die Schnittfläche geschoben (helle Krume) */
function st3_stueck(s){
  const art = s.art === 'kasten' ? 'kasten' : s.art, key = `st_${s.gold ? 'gold' : art}_${Math.round(s.fw)}_${Math.round(s.h)}_${s.mohn ? 1 : 0}`, v = st3_ganz(key, s, art), l = s.l - s.fx, r = s.r - s.fx, voll = l < -s.fw / 2 + .8 && r > s.fw / 2 - .8; const g = new THREE.Group();
  v.children.forEach((m) => { let geo = m.geometry; if (!voll) { geo = geo.clone(); const p = geo.attributes.position, f = geo.attributes.color, dk = s.art === 'laib' || s.art === 'kasten', k = new THREE.Color(s.gold ? '#FFF0B0' : dk ? '#D9B283' : '#FFF0D0'), n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { const q = p.getX(i), z = klemm(q, l, r); if (z !== q) { p.setX(i, z); const u = 1 - m3_rausch(i, 1, 2) * .12; f.setXYZ(i, k.r * u, k.g * u, k.b * u); n.setXYZ(i, Math.sign(q), 0, .25); } } g.userData.eigen = geo; } const o = new THREE.Mesh(geo, m.material); o.castShadow = o.receiveShadow = true; g.add(o); }); return g;
}
const ST3_GANZ = {};
function st3_ganz(key, s, art){ const alle = Object.keys(ST3_GANZ); if (alle.length > 70 && !ST3_GANZ[key]) { for (const k of alle.slice(0, 30)) delete ST3_GANZ[k]; }
  return ST3_GANZ[key] ||= (() => { const h = s.h * (art === 'brezel' ? 1.05 : 1.12), g = m3_brot(art === 'brezel' ? 'brezel' : art, { w: s.fw, h, d: art === 'brezel' ? 9 : art === 'baguette' ? s.h * 1.5 : 66, belag: s.mohn ? 1 : art === 'kasten' ? 2 : 0 }); if (art === 'brezel') { const m = new THREE.Matrix4().makeScale(1, 1, 2.2); g.children.forEach((q) => { q.geometry.applyMatrix4(m); q.geometry.computeVertexNormals(); }); } if (s.gold) g.children.forEach((m) => { const f = m.geometry.attributes.color; for (let i = 0; i < f.count; i++) { const u = (f.getX(i) + f.getY(i)) * .5; f.setXYZ(i, .75 + u * .3, .42 + u * .35, .04 + u * .1); } m.material = d3_mat('gold'); }); return g; })();
}
/** Merkt sich das fertige Modell am Spiel-Stück und baut nur bei Änderung neu */
function st3_fuer(s, eltern, t){
  const sig = `${s.gold ? 1 : 0}${s.art}|${s.fw.toFixed(1)}|${s.l.toFixed(1)}|${s.r.toFixed(1)}|${s.fx.toFixed(1)}|${s.h}`; let e = DREI.stapler.teile.get(s);
  if (!e || e.sig !== sig) { if (e) st3_weg(e.g); e = { sig, g: st3_stueck(s) }; DREI.stapler.teile.set(s, e); eltern.add(e.g); } if (e.g.parent !== eltern) eltern.add(e.g); e.an = t; e.g.visible = true; return e.g;
}
function st3_weg(g){ g.removeFromParent(); if (g.userData.eigen) g.userData.eigen.dispose(); }
function st3_raum(){
  const B = new Bau(); // Backstube hinter dem Turm: Rückwand z = -150, Boden y = -476
  const Y = -500; B.teil('y_boden', { x: 180, y: Y + 2, z: -20 });
  for (const px of [-270, 90, 450]) B.teil('g_putz', { x: px, y: Y, z: -184.6, sy: 505 / 420, farben: { f: '#F0DDB8' } }).teil('g_kacheln', { x: px, y: Y + 4, z: -183, sy: 1.25 }); B.strecke('g_leiste', 180, Y + 187, -180, 900, 9, 10, d3_f('#A9683A', { rand: 1 }));
  // Ofen links
  B.teil('steinofen', { x: 26, y: Y, z: -62, sy: 1.12 }); { const fe = m3_feuer(88, 98, true); fe.position.set(26, Y + 103, -60.4); B.dazu(fe); }
  // Regal rechts mit Broten
  B.teil('regal_schmal', { x: 332, y: Y, z: -140 });
  // Fenster in der Mitte
  l3_fenster(B, 170, Y + 226, 116, 142, -180, Y + 77); for (const u of [-34, 4, 38]) B.teil('blumentopf', { x: 170 + u, y: Y + 226, z: -160, ry: u });
  // Tisch
  B.teil('y_tisch', { x: 180, y: Y, z: 10 });
  // Decke und Balken, Dach
  B.strecke('g_bohle', 180, 5, -130, 900, 16, 150, d3_f('#C99C66')); for (let k = 0; k < 8; k++) B.strecke('g_balken', -200 + k * 110, -12, -130, 150, 20, 20, d3_f('#8A5730', { ry: Math.PI / 2 }));
  for (const px of [52, 318]) { B.teil('haengelampe', { x: px, y: -72, z: -90, sy: .9, farben: { schirm: '#B4472A' } }); B.kugel(px, -67, -90, 9, '#FFE9A8', { art: 'glut' }); }
  // Dachschräge rechts und links hinter dem Turm
  B.teil('y_dach');
  const g = B.fertig(); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const a = ['laib', 'krusti', 'stuten', 'broetchen', 'brezel', 'baguette'][(r * 3 + k * 2) % 6], b = d3_modell('br_' + a, () => m3_brotNormal(a)); b.position.set(287 + k * 45, Y + 67 + r * 74 - m3_unten('br_' + a, b) * .95, -128); b.scale.setScalar(.95); b.rotation.y = a === 'baguette' ? 1.25 : (k - 1) * .12; g.add(b); }
  const s1 = d3_modell('st_sack', () => m3_sack(56, 70)); s1.position.set(-2, Y + 77, 26); g.add(s1); const s2 = m3_brotNormal('krusti'); s2.position.set(296, Y + 88, 36); g.add(s2); const s3 = m3_brotNormal('brezel'); s3.position.set(338, Y + 81, 44); s3.rotation.x = -1.3; g.add(s3); return g;
}
function st3_stadt(){ const B = new Bau(); for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) { const px = -560 + k * 122 + r * 40, h = 120 + m3_rausch(k, r, 1) * 150 + r * 40, w = 84 + m3_rausch(k, r, 2) * 30, z = -420 - r * 170, f = ['#F3E3C1', '#E7B98E', '#EAD9B8', '#D98A66', '#F0E9DA', '#C8D4DA'][(k * 5 + r) % 6], d = ['#A84B34', '#5E6470', '#8E4431', '#B5603E'][(k + r) % 4]; B.teil('stadthaus', { x: px, z, sx: w / 100, sy: h / 100, farben: { wand: f, dach: d } }); for (let a = 0; a < 3; a++) for (let b = 0; b * 38 < h - 40; b++) { const o = { x: px - w / 3 + a * w / 3, y: 15 + b * 38, z: z + 45 }; B.teil('y_fenster', o).teil((a + b + k) % 3 ? 'y_scheibe' : 'y_scheibe_an', o); } }
  B.teil('y_kirche', { x: -20, z: -560 }); { const m = d3_teilMass('rheinturm'), q = 680 / (m.max.y - m.min.y); B.teil('rheinturm', { x: 410, z: -900, s: q }); } for (let k = 0; k < 16; k++) B.teil('busch', { x: -560 + k * 100, y: -4, z: -350, s: 2.3, ry: k }); B.teil('y_huegel'); return B.fertig({ schatten: false }); }
function st3_wolke(){ return new Bau().teil('y_wolke').fertig({ schatten: false }); }
function st3_kran(){ return d3_teil('y_kran'); }
function st3_katze(){ return d3_teil('kranwagen'); }
const ST3_DING = {
  voegel: () => { const B = new Bau(); for (let i = 0; i < 7; i++) { const k = i - 3; B.teil('moewe', { x: -Math.abs(k) * 13, y: -k * 8, z: k * 5, s: .34, ry: Math.PI, rx: k * .1 }); } return B.fertig(); },
  drachen: (f) => { const B = new Bau(), F2 = ['#E0452E', '#2F9A47', '#3E6FB5'][f]; B.teil('y_drachen', { farben: { f: F2 } }); return B.fertig(); },
  ballon: (f) => { const q = [['#E0452E', '#FFF1D6'], ['#E0A526', '#FFF8E1'], ['#2F8F6A', '#FFF1D6']][f]; return d3_teil('s_ballon', { farben: { a: q[0], b: q[1] } }); },
  flugzeug: () => d3_teil('s_flugzeug'),
  zeppelin: () => { const g = m3_brot('baguette', { w: 120, h: 38, d: 38 }), B = new Bau(); B.teil('y_gondel'); g.add(B.fertig()); return g; },
  satellit: () => { const g = m3_brotNormal('broetchen'), B = new Bau(); B.teil('y_satellit'); g.add(B.fertig()); g.rotation.x = .5; return g; },
  planet: () => { const g = m3_brot('laib', { w: 78, h: 70, d: 76 }), B = new Bau(); B.teil('y_ring', { y: 6, rx: .24, rz: .2 }); g.add(B.fertig()); return g; },
  rakete: () => { const g = m3_brot('baguette', { w: 80, h: 25, d: 25 }), B = new Bau(); B.teil('y_rakete', { y: 2 }); g.add(B.fertig()); return g; },
};
DREI.stapler = {
  teile: new Map(),
  bauen(){
    const w = this.w = d3_welt({ sonne: [210, 330, 420], kraft: 2.7, hemi: 1.15, schatten: 330, umgebung: .5 }); w.sonne.target.position.set(180, -290, 0);
    this.g = new THREE.Group(); this.raum = st3_raum(); this.stadt = st3_stadt(); w.szene.add(this.g, this.raum, this.stadt); this.v = new Vorrat(w.szene);
    this.kran = st3_kran(); this.katze = st3_katze(); this.teigi = m3_teigi(46); this.g.add(this.kran, this.katze, this.teigi); this.seile = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1, 7), new THREE.MeshStandardMaterial({ color: '#F2E2BE' })); m.castShadow = true; this.g.add(m); return m; });
    this.haken = [0, 1].map(() => { const m = d3_teil('y_haken'); this.g.add(m); return m; });
    this.schirm = (() => { return d3_teil('y_schirm'); })(); this.schirm.children.forEach((m) => { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; }); this.g.add(this.schirm);
    this.fahnen = []; this.wolkM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .45, roughness: 1 }); const wo = st3_wolke(); wo.children.forEach((m) => { m.material = this.wolkM; }); this.wolken = [...STAP_WOLKE.map((o) => ({ ...o })), ...Array.from({ length: 16 }, (_, i) => ({ decke: true, i }))].map((o) => { const m = wo.clone(); w.szene.add(m); return { o, m }; });
    // Sterne und Mond
    const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = m3_rausch(i, 1, 1) * 2 - 1, b = m3_rausch(i, 2, 1); sp.push(a * 1500, b * 3000, -1900 - m3_rausch(i, 3, 1) * 400); } this.sternM = new THREE.MeshBasicMaterial({ color: '#FFF8E0', transparent: true, opacity: 0, fog: false }); this.sterne = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.2, 0), this.sternM, 700); const O = new THREE.Object3D(); for (let i = 0; i < 700; i++) { O.position.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2]); O.scale.setScalar(.5 + m3_rausch(i, 4, 1) * 1.5); O.updateMatrix(); this.sterne.setMatrixAt(i, O.matrix); } this.sterne.frustumCulled = false; w.szene.add(this.sterne);
    this.mond = new Bau().teil('y_mond').fertig({ schatten: false }); this.mond.children[0].material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#FFE9B8', emissiveIntensity: .28 }); w.szene.add(this.mond);
    this.mondschein = d3_schein('#FFE7B0'); w.szene.add(this.mondschein); this.sonne = d3_schein('#FFF6D0', false); w.szene.add(this.sonne); this.glueh = new THREE.PointLight('#FFB45A', 0, 500, 1.2); w.szene.add(this.glueh); this.goldS = d3_schein('#FFD95A'); this.g.add(this.goldS);
    this.himmelT = d3_textur(4, 128, () => {}); w.szene.background = this.himmelT;
  },
  bild(s, t, dt){
    const w = this.w, kam = s.kamera || 0, wk = stap_weltHoehe(kam), st = s.stapel || [], n = st.length - 1, S = s.schwank ? s.schwank() : 0, g = this.g, v = this.v; v.anfang();
    const wackel = s.unruh > .5 ? Math.sin(t * 1.3) * 5 * s.unruh : 0; d3_kamera(w, 640, 180 + wackel, 190, 30, 3600); g.position.y = -kam; this.raum.position.y = -kam; this.raum.visible = kam < 760; this.stadt.position.y = -560 - wk * .62; this.stadt.visible = wk < 1500;
    const [o, u] = stap_himmelFarben(wk), nacht = stap_stufe(wk, 1080, 1420), abend = stap_stufe(wk, 720, 960) * (1 - stap_stufe(wk, 1200, 1420)); if (this.hk !== o + u) { this.hk = o + u; const q = this.himmelT.image.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, o); l.addColorStop(1, u); q.fillStyle = l; q.fillRect(0, 0, 4, 128); this.himmelT.needsUpdate = true; }
    d3_strahlen(); d3_stimmung(w, d3_stMisch('backstube', ['strasse', stap_stufe(wk, 300, 620)], ['abend', abend], ['nacht', nacht])); w.sonne.intensity = 2.7 - nacht * 1.3; w.sonne.color.set('#FFF0D2').lerp(new THREE.Color('#FF9A5A'), abend * .6).lerp(new THREE.Color('#B9C8FF'), nacht * .8); w.hemi.intensity = 1.15 - nacht * .55 - abend * .2; w.szene.environmentIntensity = .5 - nacht * .25; d3_mat('licht').emissiveIntensity = Math.max(abend, nacht) * 2.2; this.glueh.intensity = nacht * 2600; this.glueh.position.set(180, -330 + 90, 130);
    this.wolkM.color.set('#FFFFFF').lerp(new THREE.Color('#FFB890'), abend * .7).lerp(new THREE.Color('#6A72B8'), nacht); this.wolkM.emissiveIntensity = .45 - nacht * .36;
    this.sternM.opacity = nacht; this.sterne.visible = nacht > .01; this.sterne.position.y = -1500 - (wk - 1080) * .12; this.mond.visible = nacht > .01; const mk = Math.max(0, wk - 1300), mg = (1 + stap_stufe(wk, 1500, 2100) * .9) * 210; this.mond.position.set(330, -150 - Math.min(300, mk * .3) + (1 - nacht) * 500, -900); this.mond.scale.setScalar(mg); this.mond.rotation.y = t * .03; this.mondschein.visible = nacht > .01; this.mondschein.position.copy(this.mond.position).setZ(-1150); this.mondschein.scale.setScalar(mg * 5.4); this.mondschein.material.opacity = nacht * .55;
    this.sonne.visible = nacht < .9; this.sonne.position.set(abend > .1 ? -260 : 700, abend > .1 ? -420 - (wk - 900) * .5 : 260, -1700); this.sonne.scale.setScalar(abend > .1 ? 1500 : 900); this.sonne.material.color.set(abend > .1 ? '#FFC070' : '#FFF6D0'); this.sonne.material.opacity = 1 - nacht;
    for (const { o: q, m } of this.wolken) { let y, px, z, k; if (q.decke) { y = -(200 + (wk - 600)) - (q.i % 2) * 40; px = -420 + q.i * 80 + Math.sin(t * .3 + q.i) * 8; z = -275 - (q.i % 4) * 80; k = 1.1 + (q.i % 3) * .3; } else { y = -(60 + (wk - q.ki) * q.p * .9); px = ((q.px * 2.4 + t * q.v) % 1300) - 520; z = -300 - (1 - q.p) * 700; k = 1.2 + q.gr; } m.visible = y < 420 && y > -1000 && kam > 60; m.position.set(px, y, z); m.scale.setScalar(k); }
    // Turm
    let sink = 0, f = 0; for (let i = 1; i < st.length; i++) {
      const q = st[i]; if (q.y + kam > H + UNTEN + 80 || q.y + kam < -120) continue; const d = n - i, k = n < 15 ? (i / n) ** 1.6 : Math.max(0, 1 - d / 15) ** 1.4, z = s.druckT - d * .04, e = z > 0 && z < .42 ? Math.sin(z / .42 * Math.PI * 2) * (1 - z / .42) / (1 + d * .55) : 0, auf = q.auf ? .88 + .12 * ease.feder(1 - q.auf) : 1, m = st3_fuer(q, g, t);
      m.position.set(q.fx + S * k, -(q.y + sink), 0); m.rotation.set(0, (m3_rausch(i, 3, 4) - .5) * .14, -((i === n && s.schief && s.tot < 0 ? s.schief.st * .075 : 0) + (q.wackel ? Math.sin(t * 22) * .05 * q.wackel : 0) + S * k * .0022)); m.scale.set((1 + e * .1) * auf, 1 - e * .2, 1); if (q.glanz > 0) { m.scale.multiplyScalar(1 + q.glanz * .03); } sink += q.h * e * .2;
      if (q.fahne) { const a = this.fahnen[f] ||= (() => { const B = new Bau(); B.strecke('g_pfosten', 0, -4, 0, 3, 40, 3, d3_f('#6B4220')); const G = B.fertig(); G.tuch = {}; g.add(G); return G; })(); f++; a.visible = true; a.position.set(q.r - 6 + S * k, -q.y + 10, 24); a.rotation.z = -.35; for (const T of Object.values(a.tuch)) T.visible = false; const T = a.tuch[q.fahne] ||= (() => { const T1 = d3_schild(38, 22, (c2, A, Bh) => { c2.fillStyle = '#E0523A'; c2.beginPath(); c2.moveTo(0, 0); c2.lineTo(A, 0); c2.lineTo(A - 7, Bh / 2); c2.lineTo(A, Bh); c2.lineTo(0, Bh); c2.fill(); c2.fillStyle = '#FFF6E0'; c2.font = '800 15px "Plus Jakarta Sans",sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(String(q.fahne), A / 2 - 2, Bh * .55); }, { durch: true, beide: true }); T1.position.set(20, 25, 0); a.add(T1); return T1; })(); T.visible = true; T.rotation.y = Math.sin(t * 4 + q.fahne) * .22; }
    }
    for (; f < this.fahnen.length; f++) this.fahnen[f].visible = false;
    for (const p of s.stuecke) { const m = st3_fuer(p, g, t); m.position.set(p.px, -p.py, (p.t3 = (p.t3 || 0) + dt * 60)); m.rotation.set(p.rot * .6, p.rot * .4, -p.rot); m.translateX(p.fx - p.mx); }
    // Kran
    const a = s.akt, kr = !!a && s.tot < 0 && !s.wahl, rail = s.obenW - 173; this.kran.visible = this.katze.visible = this.teigi.visible = kr; this.schirm.visible = this.goldS.visible = false; for (const q of [...this.seile, ...this.haken]) q.visible = false;
    if (kr) {
      const haengt = a.zustand === 'haengt', hy = haengt ? s.hangY() + s.pendelY(a) : a.y, kx = s.katze, zitter = s.unruh > .5 && s.anzahl > 9 ? Math.sin(t * 40) * 1.1 : 0, hopp = s.jubel > 0 ? Math.abs(Math.sin(s.jubel * 9)) * 9 * Math.min(1, s.jubel) : 0; this.kran.position.y = -rail; this.katze.position.set(kx, -rail, 0); this.teigi.position.set(kx + zitter, -rail + 8 + hopp, 4); this.teigi.rotation.set(0, klemm(s.katzeV * .003, -.5, .5), klemm(s.katzeV * .0011, -.24, .24)); m3_teigiFrisch(this.teigi);
      const e = haengt ? ease.feder(Math.min(1, a.ein)) : 1, rot = !haengt ? 0 : a.bew === 'pendel' ? -Math.sin(a.ph) * .2 : a.bew === 'schweb' ? Math.sin(a.ph * 2 + 1) * .1 : -Math.cos(a.ph) * .05 * Math.min(1, a.omega / 3), k = a.teile || 1, th = a.h / k; if (!a.stk || a.stk.length !== k) a.stk = Array.from({ length: k }, (_, i) => ({ art: k > 1 ? (i % 2 ? 'laib' : 'krusti') : a.art, h: th, mohn: a.mohn }));
      a.stk.forEach((q, i) => { Object.assign(q, { l: -a.w / 2 - 1, r: a.w / 2 + 1, fx: 0, fw: a.w, gold: a.gold }); const m = st3_fuer(q, g, t), dy = a.h / 2 - th * (i + .5); m.position.set(a.x - Math.sin(-rot) * dy, -(hy + dy), 0); m.rotation.set(0, haengt ? Math.sin(t * .9) * .1 : 0, -rot); m.scale.setScalar(Math.max(.01, e)); });
      if (haengt && a.bew !== 'fall') this.seile.forEach((q, i) => { const sg = i ? 1 : -1, x0 = kx + sg * 8, y0 = -rail - 8, x1 = a.x + sg * a.w * .3, y1 = -(hy - a.h * .42 + sg * Math.sin(rot) * a.w * .3), dx = x1 - x0, dy = y1 - y0; q.visible = true; q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); q.scale.y = Math.hypot(dx, dy); q.rotation.z = Math.atan2(-dx, dy); const h = this.haken[i]; h.visible = true; h.position.set(x1, y1, 0); h.rotation.z = -rot; });
      if (haengt && a.bew === 'fall') { const sw = Math.max(34, a.w * .46), sm = this.schirm; sm.visible = true; sm.position.set(a.x, -(hy - a.h / 2 - 36), 0); sm.scale.set(sw, 30, sw * .8); sm.rotation.y = t * .4; this.seile.forEach((q, i) => { const sg = i ? 1 : -1, x0 = a.x + sg * sw * .95, y0 = sm.position.y + 6, x1 = a.x + sg * a.w * .28, y1 = -(hy - a.h * .4); q.visible = true; q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); q.scale.y = Math.hypot(x1 - x0, y1 - y0); q.rotation.z = Math.atan2(-(x1 - x0), y1 - y0); }); }
      if (a.gold) { this.goldS.visible = true; this.goldS.position.set(a.x, -hy, -30); this.goldS.scale.setScalar(190 + Math.sin(t * 6) * 14); }
    }
    for (const q of s.vorbei) { if (q.art === 'schnuppe') continue; const m = v.nimm('st3_' + q.art + q.f, () => (ST3_DING[q.art] || ST3_DING.voegel)(q.f)), z = -170, p = (640 - z) / 640; m.position.set(180 + (q.px - 180) * p, -(190 + (q.py - 190) * p) + Math.sin(t * 1.1 + q.f) * 5, z); m.scale.setScalar(1.35); m.rotation.y = q.r < 0 ? Math.PI - .3 : .3; if (q.art === 'planet' || q.art === 'ballon') m.rotation.y = t * .3; if (q.art === 'rakete') m.rotation.z = .35; }
    v.ende(); for (const [q, e] of this.teile) if (e.an !== t) { st3_weg(e.g); this.teile.delete(q); }
  },
  ueber(s, t){
    const kam = s.kamera || 0, st = s.stapel || [], S = s.schwank ? s.schwank() : 0; for (const o of s.vorbei) if (o.art === 'schnuppe') stap_vorbeiMalen(o, t); if (s.wind && s.tot < 0) s.windMalen(t); x.save(); x.translate(0, kam);
    for (let i = 5; i < st.length; i += 5) { const sy = st[i].y - st[i].h / 2; if (sy + kam < 110 || sy + kam > H + UNTEN + 20) continue; x.strokeStyle = 'rgba(255,255,255,.75)'; x.setLineDash([4, 5]); x.lineWidth = 1.4; x.beginPath(); x.moveTo(38, sy); x.lineTo(70, sy); x.stroke(); x.setLineDash([]); rr(8, sy - 10, 30, 20, 10); x.fillStyle = i % 10 ? 'rgba(43,23,10,.74)' : '#C7502A'; x.fill(); text(String(i), 23, sy + .5, { gr: 11.5, farbe: '#FFF1CF', schat: false }); }
    s.linienMalen(kam, st); const n = st.length - 1;
    if (s.unruh > .5 && n > 9 && s.tot < 0) { const o = st[n], a = (s.unruh - .5) * 1.6 * (.6 + .4 * Math.sin(t * 9)); x.strokeStyle = `rgba(214,64,42,${klemm(a, 0, .9)})`; x.lineWidth = 2.6; x.lineCap = 'round'; for (const g of [-1, 1]) for (let i = 0; i < 2; i++) { x.beginPath(); x.arc((g < 0 ? o.l : o.r) + S, o.y, 12 + i * 8, g < 0 ? Math.PI - .5 : -.5, g < 0 ? Math.PI + .5 : .5); x.stroke(); } }
    for (const w of s.wellen) if (w.t > 0) { const q = ease.aus(w.t / .6), g = q * 44; x.strokeStyle = `rgba(${w.f},${(1 - q) * .95})`; x.lineWidth = 5 * (1 - q) + 1; rr(w.x - w.w / 2 - g, w.y - w.h / 2 - g * .55, w.w + g * 2, w.h + g * 1.1, 16 + g * .5); x.stroke(); }
    const a = s.akt; if (a && s.tot < 0 && !s.wahl && a.zustand === 'haengt') {
      const hy = s.hangY() + s.pendelY(a), T = s.top(), lx = a.x + s.windPx(), trifft = Math.abs(lx - S - (T.l + T.r) / 2) < 8; x.strokeStyle = trifft ? 'rgba(255,214,70,.95)' : 'rgba(255,255,255,.6)'; x.setLineDash([3, 6]); x.lineWidth = 1.8; x.beginPath(); for (const g of [-1, 1]) { x.moveTo(a.x + g * (a.w / 2 - 3), hy + a.h / 2 + 2); x.lineTo(lx + g * (a.w / 2 - 3), s.oben); } x.stroke(); x.setLineDash([]);
      const schild = a.pw ? STAP_POWER[a.pw].k : a.kuer ? 'Meisterstück: genau mittig!' : a.eil ? 'Eilig: +20' : ''; if (schild) { const py = hy + a.h / 2 + 17; x.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif'; const bw = x.measureText(schild).width + 36, px = klemm(a.x, bw / 2 + 6, W - bw / 2 - 6); rr(px - bw / 2, py - 12, bw, 24, 12); x.fillStyle = 'rgba(43,23,10,.88)'; x.fill(); x.strokeStyle = a.pw ? '#FFC72C' : '#FF9A5A'; x.lineWidth = 1.5; x.stroke(); x.save(); x.translate(px - bw / 2 + 14, py); x.scale(.42, .42); (a.pw ? STAP_POWER[a.pw].sym : a.kuer ? SYM.stern : SYM.blitz)(); x.restore(); text(schild, px + 9, py + .5, { gr: 11, farbe: '#FFE08A', schat: false }); }
      if (a.gold) { const py = hy + a.h / 2 + 18; x.strokeStyle = 'rgba(43,23,10,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(a.x, py, 10, 0, 7); x.stroke(); x.strokeStyle = '#FFC72C'; x.lineWidth = 3.4; x.beginPath(); x.arc(a.x, py, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * klemm(a.goldT / 5.5, 0, 1)); x.stroke(); }
    }
    x.restore(); vignette(.14); s.anzeigen(t, kam);
  },
};
