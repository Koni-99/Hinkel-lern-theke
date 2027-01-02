// ═══ Lieferwagen-Tour in 3D (Version 300) ═══ gleiche Maße wie tour_P: x quer, y Höhe, z Entfernung (in 3D nach hinten = -z)
const T3_FARBEN = ['#3E6FB5', '#C2453A', '#3F9A63', '#7C5CB8', '#E08A2E', '#D8D2C6'];
const t3_teil = (name, farben) => new Bau(true).teil(name, { farben }), t3_rad = (B, px, py, pz, r, br) => B.teil('rad', { x: px, y: py, z: pz, sx: br / 10, sy: r / 10, sz: r / 10 });
/** Unser Lieferwagen, hinten = z 0, fährt nach -z */
function t3_wagen(G = tour_garage()){
  const L = 112, g = t3_teil('wagen_' + (G.w === 'oldie' || G.w === 'strom' ? G.w : 'liefer'), { lack: G.f }).fertig(), s1 = (w, h) => d3_schild(w, h, (q, a, b) => { q.fillStyle = '#5A3418'; tour_rr(q, 0, 0, a, b, b * .3); q.fill(); q.fillStyle = '#FFC72C'; q.font = `800 ${b * .72}px "Fraunces",Georgia,serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('HINKEL', a / 2, b * .54); }, { durch: true, biegsam: true, k: 6 });
  const h = s1(50, 13); h.position.set(0, 29, 3.2); g.add(h); for (const s of [-1, 1]) { const q = s1(46, 15); q.position.set(s * 38.6, 52, -L * .28); q.rotation.y = s * Math.PI / 2; g.add(q); }
  const r = []; for (const [a, b] of [[-1, -20], [1, -20], [-1, -88], [1, -88]]) { const m = d3_modell('t3rad', () => { const R = new Bau(true); t3_rad(R, 0, 0, 0, 11.5, 10); return R.fertig(); }); m.position.set(a * 33.4, 11.5, b); g.add(m); r.push(m); } g.userData.raeder = r; return g;
}
/** Entgegenkommendes Auto: Front zu uns (z = 0), Länge 118 */
function t3_auto(i){ const B = t3_teil('auto_' + ['limo', 'kombi', 'klein'][i % 3], { lack: T3_FARBEN[i] }); for (const s of [-1, 1]) for (const z of [-24, -94]) t3_rad(B, s * 33.4, 10.5, z, 10.5, 9); return B.fertig(); }
/** Laster (Länge 300 je Stück) und Straßenbahn: Körper bis Höhe 100 */
function t3_laster(bild, lang){
  const f = bild ? '#3E76B0' : '#F4EBD8', dk = bild ? '#2B5480' : '#A43A26', kab = 74, B = t3_teil('laster_kab', { lack: dk }), n = Math.ceil((lang - kab - 6) / 60), l = (lang - kab - 6) / n;
  for (let k = 0; k < n; k++) B.teil('laster_teil', { z: -kab - 6 - l * (k + .5), sz: l / 60, farben: { lack: f, dach: k & 1 ? '#E2D8C2' : '#FFFBF0' } }); B.teil('laster_heck', { z: -lang, farben: { lack: f } });
  for (const s of [-1, 1]) for (const z of [-34, -lang * .55, -lang + 60, -lang + 30]) t3_rad(B, s * 34, 12, z, 12, 11);
  const g = B.fertig(), breit = Math.min(210, lang - kab - 40); for (const s of [-1, 1]) { const q = d3_schild(breit, 50, (c2, a, b) => { c2.fillStyle = dk; c2.font = `800 ${b * .78}px "Fraunces",Georgia,serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(bild ? 'MÜHLE' : 'MEHL', a / 2, b * .54); }, { durch: true, biegsam: true, k: 3 }); q.position.set(s * 41.6, 56, -kab - (lang - kab) / 2); q.rotation.y = s * Math.PI / 2; g.add(q); } return g;
}
function t3_bahn(){ const g = t3_teil('bahn').fertig(), q = d3_schild(40, 11, (c2, a, b) => { c2.fillStyle = '#1C1C1C'; c2.fillRect(0, 0, a, b); c2.fillStyle = '#FFB02E'; c2.font = `800 ${b * .8}px "Plus Jakarta Sans",sans-serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('706', a / 2, b * .56); }, { biegsam: true, k: 5 }); q.position.set(0, 88, -5); g.add(q); return g; }
const t3_rampe = () => t3_teil('rampe').fertig(), t3_bau = () => t3_teil('baustelle').fertig();
function t3_schranke(){ const g = t3_teil('schranke').fertig(), q = d3_schild(58, 22, (c2, a, b) => { c2.fillStyle = '#FFC72C'; tour_rr(c2, 0, 0, a, b, 5); c2.fill(); c2.fillStyle = '#4B2A14'; c2.font = `800 ${b * .62}px "Plus Jakarta Sans",sans-serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('DUCKEN', a / 2, b * .55, a - 6); }, { durch: true, biegsam: true }); q.position.set(0, 80, 5); g.add(q); return g; }
/** Haus aus einzelnen Bauteilen: Fassade bei x = 0, schaut nach +x, Länge 250 entlang z. Gebaut wird mit Blick von vorn (u = -125..125) */
const T3_FERN = { fenster_laden: 'fenster_laden_f', fenster_laden_blume: 'fenster_laden_f', fenster_hoch: 'fenster_f', fenster_bogen: 'fenster_f', balkon: 'balkon_f', schau_brot: 'schau_f', schau_mode: 'schau_f', schau_blume: 'schau_f', laden_tuer: 'tuer_f', tuer: 'tuer_f' };
function t3_haus(bilder, ort, i, fern){
  const h = bilder.haus[ort][i].h, B = new Bau(true), rng = (k) => tour_zf(i * 31 + k * 7 + ort.length * 13), wand = TOUR_WAND[ort] ? TOUR_WAND[ort][i] : ort === 'altstadt' ? ['#E9D8B4', '#D8A87C', '#DCCBA8', '#C9785A', '#E2DACA'][i] : ['#DBCFBE', '#B6C4CB', '#DBB890', '#C9BAA6', '#A8B7A1'][i], dach = ['#B4553B', '#69707C', '#9C4D38', '#C0684A'][i % 4], laden = ['#4B7A58', '#8A3F32', '#3E6A8C', '#6A5A3A', '#4E6E6A'][i], rahmen = '#FFFBF2', farben = { rahmen, laden, dach, wand, tuer: ['#8E5A2C', '#3F6A50', '#8A3A2C', '#34597A', '#6A4424'][i] };
  const setz = (name, u, y, o = {}) => B.teil(fern && T3_FERN[name] || name, { ...o, x: o.tief || 0, y, z: -u, ry: Math.PI / 2, farben: { ...farben, ...o.farben } }), oben = h - 40, dunkel = new THREE.Color(wand).multiplyScalar(.78).getStyle();
  if (ort === 'hafen') { // geschwungene Fassade im Medienhafen mit vorstehenden Fenstern
    const tief = (u, y) => 5 * Math.sin(u * .05 + i) + 6 * Math.sin(y * .018 + u * .021 + i * 2) - 9; B.teil('t_hafen' + i, { ry: Math.PI / 2 }); // gleiche Formel wie in blender/grund.py
    for (let r = 0; 100 + r * 52 < h - 46; r++) for (let k = 0; k < 5; k++) { const u = -98 + k * 49 + Math.sin(r * .9 + i) * 6, y = 98 + r * 52 + Math.sin(k * 1.1 + i) * 5; setz('fenster_kasten', u, y, { tief: tief(u, y + 18) - 1, rz: 0, farben: { rahmen: i === 2 ? '#F2E4D8' : '#6E7A82' } }); }
    return B.fertig();
  }
  const quer = (name, y, h, o) => B.strecke(name, 0, y, 0, null, h, null, { ry: Math.PI / 2, farben, ...o }); quer(fern ? 't_wand_f' : 't_wand', 0, oben + 4, { rand: 20 });
  // Dach: zwei Ziegelflächen zur Straße, hinten glatt
  const gie = ort === 'altstadt' || ort === 'oberkassel', hoch = gie ? 88 : 44, lang = Math.hypot(78, hoch), kipp = Math.atan2(78, hoch); for (const s of [-1, 1]) B.teil(fern ? 'ziegel_f' : 'ziegel', { x: 6, y: oben - 2, z: s * 62.5, ry: Math.PI / 2, kipp: -kipp, sy: lang / 105, farben }); setz('t_giebel', 0, oben, { sy: hoch / 100 }); setz('t_first', 0, oben + hoch + 1, { tief: -75 });
  setz('t_gesims', 0, oben - 8); if (!fern && ort !== 'altstadt') for (const s of [-1, 1]) for (let y = 12; y < oben - 36; y += 28) setz('t_ecksteine', s * 125, y, { sx: -s }); if (gie) for (const u of i % 2 ? [-62, 62] : [-80, 0, 80]) setz('gaube', u, oben + 14, { tief: -6 }); setz('kamin', i % 2 ? 44 : -52, oben + hoch - 34, { tief: -66 });
  const laeden = ort === 'laden' || ort === 'koe', unten = laeden ? 92 : 86, n = ort === 'altstadt' ? 4 : 4, reihen = Math.max(1, Math.floor((oben - 14 - unten) / 58)), luft = (oben - 12 - unten - reihen * 58) / 2;
  const balken = (u, y, w, hh, rz = 0) => B.strecke('t_balken', 1.5, y, -u, Math.max(w, hh), Math.min(w, hh), null, { mitte: true, ry: Math.PI / 2, rz: rz + (hh > w ? Math.PI / 2 : 0), rand: 8 }), fach = ort === 'altstadt' && i % 5 !== 3;
  for (let r = 0; r < reihen; r++) { const y = unten + luft + r * 58 + 10; if (fach) balken(0, y - 11, 250, 5); for (let k = 0; k < n; k++) { const u = -93 + k * 62;
    if (ort === 'altstadt') setz(r === 0 || rng(r * 5 + k) > .6 ? 'fenster_laden_blume' : 'fenster_laden', u, y); else if (ort === 'oberkassel') { setz('fenster_bogen', u, y); if (r === reihen - 1 && k % 3) setz('balkon', u, y - 5); } else { setz('fenster_hoch', u, y); if (ort === 'koe' && (k + i) % 2 === 0) setz('balkon', u, y - 5); } }
    if (fach) for (const u of [-122, -62, 0, 62, 122]) { balken(u, y + 18, 5, 56); } if (fach && r % 2 === i % 2) for (const s of [-1, 1]) balken(s * 110, y + 18, 4, 54, s * .22); }
  if (fach) balken(0, oben - 13, 250, 5); if (!laeden) setz('t_gurt', 0, unten - 2);
  if (laeden) { const s = ort === 'koe' ? 'schau_mode' : ['schau_brot', 'schau_blume', 'schau_brot', 'schau_mode', 'schau_blume'][i], f = ort === 'koe' ? '#2E2A28' : laden; for (const u of [-80, 80]) setz(s, u, 6, { farben: { rahmen: f } }); setz('laden_tuer', 0, 2, { farben: { rahmen: f } }); setz('t_ladenband', 0, 78, { farben: { laden: f } });
    const q = d3_schild(110, 12, (g, a, b) => { g.fillStyle = ort === 'koe' ? '#E8C66A' : '#FFF6E0'; g.font = `800 ${b * .92}px "Fraunces",Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((ort === 'koe' ? ['Mode', 'Schmuck', 'Hüte', 'Uhren', 'Taschen'] : ['Feinkost', 'Blumen', 'Markthalle', 'Schneiderei', 'Gärtnerei'])[i], a / 2, b * .56); }, { durch: true, biegsam: true, k: 3 }); q.rotation.y = Math.PI / 2; q.position.set(8.3, 84.5, 0); B.dazu(q);
    if (ort === 'laden') { const m = ['#D0453A', '#3E76B0', '#3F8F4E', '#8C4A8A', '#E08A2E'][i]; for (const u of [-80, 80]) setz('t_markise', u, 0, { farben: { f: m } }); } }
  else { setz('tuer', i % 2 ? 0 : -62, 0); for (const u of i % 2 ? [-80, 80] : [18, 88]) setz(ort === 'oberkassel' ? 'fenster_bogen' : 'fenster_laden_blume', u, 24); if (fach) for (const u of [-122, 122]) balken(u, 48, 6, 74); }
  return B.fertig();
}
function t3_texAus(cv, oben = 0){ const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (oben) t.repeat.set(1, 1 - oben); return t; }
/** Hinkel-Filiale, 330 breit, Front bei x = 0 */
function t3_filiale(){
  const B = new Bau(true), farben = { rahmen: '#6E4420', laden: '#C98A00', dach: '#B4553B', wand: '#F3E0B4', tuer: '#8E5A2C' }, setz = (n, u, y, o = {}) => B.teil(n, { ...o, x: o.tief || 0, y, z: -u, ry: Math.PI / 2, farben: { ...farben, ...o.farben } });
  B.teil('t_filiale', { ry: Math.PI / 2 }); for (const z of [-110, 0, 110]) B.teil('ziegel', { x: 8, y: 204, z, ry: Math.PI / 2, kipp: -1.09, sx: .9, sy: .86, farben }); 
  for (const u of [-112, 112]) setz('schau_brot', u, 8, { s: 1.24 }); setz('schau_brot', -30, 8, { s: 1.0 }); setz('laden_tuer', 34, 2, { s: 1.1 }); for (const u of [-120, -60, 60, 120]) setz('fenster_laden_blume', u, 150, { farben: { rahmen: '#FFFBF2' }, s: .96 });
  const q = d3_schild(190, 24, (g, a, b) => { g.fillStyle = '#FFC72C'; g.font = `800 ${b * .92}px "Fraunces",Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Bäckerei Hinkel', a / 2, b * .56, a); }, { durch: true, biegsam: true, k: 3 }); q.rotation.y = Math.PI / 2; q.position.set(10.4, 129, 0); B.dazu(q);
  for (const z of [-154, 62, 154]) { B.teil('baum1', { x: 26, y: 2, z, s: .5 }); } const r = d3_modell('t3brezel', () => m3_brot('brezel', { w: 78, h: 58, biegsam: true, nah: true })).clone(); r.position.set(12, 232, 0); r.rotation.y = Math.PI / 2; B.dazu(r); return B.fertig();
}
const t3_lampe = () => t3_teil('laterne').fertig(), t3_hecke = () => t3_teil('hecke').fertig(), t3_gelaender = () => t3_teil('gelaender').fertig(), t3_bogen = () => t3_teil('brueckenbogen').fertig();
/** Bodenstück 250 lang */
/** Wasser mit hellen Wellen (endlos) */
function t3_wasser(){ const T = D3_VORLAGE.t3wasser ||= d3_textur(256, 256, (q) => { q.fillStyle = '#4F9BC8'; q.fillRect(0, 0, 256, 256); q.lineCap = 'round'; for (let k = 0; k < 70; k++) { const a = tour_zf(k) * 256, b = tour_zf(k + 90) * 256, l = 14 + tour_zf(k + 40) * 34; q.strokeStyle = k % 3 ? 'rgba(190,228,244,.34)' : 'rgba(30,88,130,.3)'; q.lineWidth = 1.4 + tour_zf(k + 7) * 2; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { q.beginPath(); q.moveTo(a + dx, b + dy); q.quadraticCurveTo(a + dx + l / 2, b + dy - 6, a + dx + l, b + dy); q.stroke(); } } }, true); return T; }
function t3_boden(ort, b){
  const g = new THREE.Group(), f = TOUR_BODEN[ort], pl = (w, px, py, farbe, tex) => { const G = new THREE.PlaneGeometry(w, 250.5, 1, 6); const m = new THREE.Mesh(G, tex ? d3_bildMat(tex, { rau: ort === 'bruecke' && !px ? .9 : .92 }, true) : d3_biegsam(new THREE.MeshStandardMaterial({ color: farbe, roughness: ort === 'bruecke' ? .18 : .95 }))); m.rotation.x = -Math.PI / 2; m.position.set(px, py, 0); m.receiveShadow = true; g.add(m); };
  if (ort === 'bruecke') { const t = t3_wasser(); pl(3400, 0, -110, null, t); g.children[0].geometry.attributes.uv.array.forEach((u, i, a) => { if (!(i & 1)) a[i] = u * 13; }); } else pl(3400, 0, -1.2, f[0]); if (ort !== 'bruecke') for (const s of [-1, 1]) if (tour_nass(ort, s)) { const G = new THREE.PlaneGeometry(1500, 250.5, 1, 6), m = new THREE.Mesh(G, d3_biegsam(new THREE.MeshStandardMaterial({ map: t3_wasser(), roughness: .18 }))); G.attributes.uv.array.forEach((u, i, a) => { if (!(i & 1)) a[i] = u * 6; }); m.rotation.x = -Math.PI / 2; m.position.set(s * 965, -.6, 0); m.receiveShadow = true; g.add(m); }
  const T = D3_VORLAGE.t3strasse ||= d3_textur(512, 512, (q) => { const u = 512 / 430; q.scale(u, 512 / 250); q.fillStyle = '#DDD2BE'; q.fillRect(0, 0, 430, 250); q.fillStyle = '#C9BCA4'; for (let k = 0; k < 9; k++) { q.fillRect(0, k * 31.25, 63, 1.4); q.fillRect(367, k * 31.25, 63, 1.4); } q.fillRect(30, 0, 1.4, 250); q.fillRect(398, 0, 1.4, 250); q.fillStyle = '#F7F1E6'; q.fillRect(62, 0, 8, 250); q.fillRect(360, 0, 8, 250); q.fillStyle = '#5D6066'; q.fillRect(70, 0, 290, 250); for (let k = 0; k < 900; k++) { q.fillStyle = tour_zf(k) > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; q.fillRect(70 + tour_zf(k + 1) * 288, tour_zf(k + 2) * 250, 2.4, 2); } q.fillStyle = 'rgba(40,42,48,.16)'; for (const s of [123, 215, 307]) for (const o of [-20, 12]) q.fillRect(s + o, 0, 9, 250); q.strokeStyle = 'rgba(40,42,48,.34)'; q.lineWidth = .8; for (const [a, b] of [[96, 30], [232, 140], [318, 84], [176, 205]]) { q.beginPath(); q.moveTo(a, b); for (let k = 1; k < 7; k++) q.lineTo(a + k * 5 + tour_zf(a + k) * 5, b + Math.sin(k * 2 + a) * 5); q.stroke(); } q.fillStyle = 'rgba(48,50,56,.5)'; q.fillRect(276, 168, 34, 22); // Flicken
    for (const px of [1, 32, 369, 400]) for (let k = 0; k < 8; k++) { q.fillStyle = ['rgba(150,128,96,.16)', 'rgba(255,255,255,.2)', 'rgba(0,0,0,0)'][Math.floor(tour_zf(px + k * 3) * 3)]; q.fillRect(px + 1, k * 31.25 + 1.4, 28, 29.8); } q.fillStyle = '#B9AC94'; for (const px of [62, 366]) q.fillRect(px, 0, 1.2, 250); for (let k = 0; k < 10; k++) for (const px of [62, 360]) q.fillRect(px, k * 25, 8, .9); q.fillStyle = '#F4EFE2'; for (const px of [169, 261]) for (let k = 0; k < 3; k++) q.fillRect(px - 2, 12 + k * 83.3, 4, 46); q.fillStyle = 'rgba(200,206,212,.55)'; for (const s of [123, 215, 307]) for (const o of [-16, 16]) q.fillRect(s + o - .9, 0, 1.8, 250); });
  pl(430, 0, 0, null, T); if (ort === 'bruecke') { const B = new Bau(true); B.kasten(0, -16, 0, 440, 15, 250.4, '#9A9284'); g.add(B.fertig({ schatten: false })); } return g;
}
const t3_turm = () => t3_teil('rheinturm').fertig(), t3_loch = () => t3_teil('schlagloch').fertig(), t3_tor = () => t3_teil('tor').fertig(), t3_gold = () => t3_teil('gold_paket').fertig(), t3_taube = () => t3_teil('taube').fertig(), t3_fluegel = () => t3_teil('fluegel').fertig();
function t3_power(pw){ const g = t3_teil('power_rahmen').fertig(), t = d3_abmalen(44, 44, () => { x.scale(1.15, 1.15); TOUR_POWER[pw].sym(); }, 4), m = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), d3_bildMat(t, { durch: true, hell: true, tief: false }, true)); m.position.z = 26; m.renderOrder = 3; g.add(m); return g; }
function t3_buch(i){ const g = t3_teil('buch').fertig(); for (const s of [0, Math.PI]) { const q = d3_schild(38, 40, (c2, a, b) => { c2.fillStyle = '#4B2A14'; c2.font = `800 ${b * .92}px "Fraunces",Georgia,serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('BROT'[i], a / 2, b * .54); }, { durch: true, biegsam: true }); q.position.z = s ? -7.2 : 7.2; q.rotation.y = s; g.add(q); } return g; }

DREI.tour = {
  bauen(){
    const w = this.w = d3_welt({ sonne: [-260, 520, 330], kraft: 3, hemi: 1.25, himmel: '#EAF4FF', boden: '#A08A6C', schatten: 430, karte: 1536, umgebung: .45, nebel: ['#DDEBF0', 1500, 2900] }); w.sonne.target.position.set(0, -330, -260);
    this.g = new THREE.Group(); w.szene.add(this.g); this.v = new Vorrat(this.g);
    this.wagen = t3_wagen(); this.sitz = new THREE.Group(); this.sitz.add(this.wagen); this.teigi = m3_teigi(52); this.g.add(this.sitz, this.teigi);
    this.koerner = new Schwarm(this.g, m3_korn(true, 1.35), 220);
    this.flammen = [-1, 1].map(() => { const s = d3_schein('#FF9A2E'); this.g.add(s); return s; }); this.schild = new THREE.Mesh(new THREE.SphereGeometry(74, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#58B4FF', transparent: true, opacity: .26, roughness: .05, emissive: '#2A7FE0', emissiveIntensity: .5, depthWrite: false })); this.g.add(this.schild);
    this.raketen = (() => { const B = new Bau(true); for (const s of [-1, 1]) { B.zyl(s * 46, 22, -30, 9, 9, 44, '#E0452E', { rx: Math.PI / 2, mitte: true, art: 'glanz' }); B.zyl(s * 46, 22, -60, 0, 9, 18, '#FFF6E4', { rx: -Math.PI / 2, mitte: true }); } return B.fertig(); })(); this.sitz.add(this.raketen);
    this.federn = (() => { const B = new Bau(true); for (const s of [-1, 1]) for (const z of [-22, -84]) for (let k = 0; k < 4; k++) B.ring(s * 28, -k * 5, z, 8, 1.6, '#7DBE6E', { rx: Math.PI / 2, m: 6, n: 16 }); return B.fertig(); })(); this.sitz.add(this.federn);
    this.magnet = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 40), new THREE.MeshBasicMaterial({ color: '#FF5A3E', transparent: true, depthWrite: false })); m.rotation.x = Math.PI / 2; this.g.add(m); return m; });
    this.tauben = [0, 1, 2].map(() => { const g = new THREE.Group(), k = t3_taube(); g.add(k); g.f = [-1, 1].map((s) => { const f = t3_fluegel(); f.scale.x = s; g.add(f); return f; }); this.g.add(g); return g; });
    this.licht = [-1, 1].map(() => { const s = d3_schein('#FF4A30'); s.scale.setScalar(34); this.g.add(s); return s; }); this.scheine = Array.from({ length: 16 }, () => { const s = d3_schein('#FFD98A'); this.g.add(s); return s; });
    this.dunkel = 0;
    this.himmelT = d3_textur(4, 256, () => {}); w.szene.background = this.himmelT; this.himmelKey = '';
    const n = 9, wolke = new Bau().teil('wolke').fertig({ schatten: false }); this.wolken = Array.from({ length: n }, (_, i) => { const c1 = wolke.clone(); c1.traverse((o) => { if (o.isMesh) o.material = this.wolkM ||= new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .35, fog: false }); }); w.szene.add(c1); c1.i = i; return c1; });
  },
  himmel(hm){
    const k = [hm.morgen, hm.dunkel, Math.max(hm.regen, hm.schnee)].map((q) => Math.round(q * 20)), key = k.join(); if (key === this.himmelKey) return; this.himmelKey = key; const [m, d, n] = k.map((q) => q / 20), mix = (a, ...z) => { const f = new THREE.Color(a); for (const [u, g] of z) f.lerp(new THREE.Color(g), u); return f.getStyle(); };
    const cv = this.himmelT.image, g = cv.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 256), un = mix('#EAF6F6', [m, '#FFE9B8'], [n * .85, '#CBD5DC'], [d, '#F2A070']); v.addColorStop(0, mix('#3F9AE4', [m, '#7FA8D8'], [n * .85, '#8C9CAC'], [d, '#1E2455'])); v.addColorStop(.3, mix('#8CCBF2', [m, '#FFC9A0'], [n * .85, '#AAB8C4'], [d, '#7A5290'])); v.addColorStop(.46, un); v.addColorStop(1, un); g.fillStyle = v; g.fillRect(0, 0, 4, 256); this.himmelT.needsUpdate = true;
    const w = this.w; w.szene.fog.color.set(un); w.sonne.intensity = 3 * (1 - n * .55) * (1 - d * .72); w.sonne.color.set(mix('#FFF0D2', [m, '#FFD3A0'], [d, '#B9A0FF'])); w.hemi.intensity = 1.25 * (1 - d * .55); w.szene.environmentIntensity = .45 * (1 - d * .55); d3_mat('licht', true).emissiveIntensity = d * 2.4; this.wolkM.color.set(mix('#FFFFFF', [n * .8, '#B9C4CC'], [d, '#A878A0'])); this.wolkM.emissiveIntensity = .35 * (1 - d * .6);
  },
  bild(s, t, dt){
    if (!s.orte) return false; const b = s.bilder(), hm = s.himmel || { morgen: 0, dunkel: 0, regen: 0, schnee: 0 }, C = TOUR_CAM, weg = s.weg || 0, v = this.v, g = this.g; if (laeuft) s.tippPruefen();
    D3.biegen.value.set(C.bogen, C.huegel); D3.tiefe.value = C.D; d3_kamera(this.w, C.D, 180, C.hor, 16, 3400); g.position.set(180 - C.x, -(C.gy + C.lift), 0); this.himmel(hm);
    for (const o of this.wolken) { const px = ((o.i * 370 + t * 9 - C.bogen * 14) % 3000 + 3000) % 3000 - 1500; o.position.set(px, 330 + (o.i * 137) % 420, -2300); o.scale.setScalar(1.3 + (o.i % 3) * .5); }
    v.anfang(); const setz = (key, bauen, px, py, z, ry = 0) => { const o = v.nimm(key, bauen); o.position.set(px, py, -z); o.rotation.set(0, ry, 0); return o; };
    const k0 = Math.floor((weg - 260) / 250), k1 = Math.floor((weg + C.weit) / 250);
    for (let k = k0; k <= k1; k++) {
      const z = k * 250 - weg + 125, ort = s.ortBei(k * 250 + 20), zf = (q) => tour_zf(q), nah = Math.abs(k * 250 + 125 - s.ziel) < 180 || Math.abs(k * 250 + 125 - (s.zielAlt ?? -9e9)) < 180; setz('t3b_' + ort, () => t3_boden(ort, b), 0, 0, z);
      for (const q of [-1, 1]) {
        const h = zf(k * 13 + (q > 0 ? 5 : 1)), ry = q > 0 ? Math.PI : 0, zz = z - 125 + 40 + h * 60;
        const sei = tour_seite(ort, q), hs = sei.slice(2); if ((ort === 'rheinufer' && k % 14 === 3 || ort === 'hafen' && k % 18 === 5) && q > 0) setz('t3turm', t3_turm, 640, 0, zz);
        if (!(q > 0 && nah)) { if (sei[1] === ':') { const i = Math.floor(zf(k * 7 + (q > 0 ? 3 : 0)) * 5) % 5; const fe = z > 620; setz(`t3h_${hs}${i}${fe}`, () => t3_haus(b, hs, i, fe), q * 218, 0, z, ry); } else if (sei === 'hecke') setz('t3hecke', t3_hecke, q * 222, 0, z, ry); else setz('t3gel', t3_gelaender, q * 216, 0, z, ry); }
        if (ort === 'park') { const fe = z > 560; setz('t3ba' + fe, () => m3_baum(210, 0, true, fe), q * (280 + h * 60), -2, zz + 60, h * 6); setz('t3bb' + fe, () => m3_baum(260, 1, true, fe), q * (400 + h * 90), -2, zz + 120, h * 9); if (h > .4) setz('t3bc' + fe, () => m3_baum(230, 2, true, true), q * (560 + h * 90), -2, zz + 20, h * 4); }
        if (ort === 'bruecke' && k % 2 === 0 && q > 0) setz('t3bog', t3_bogen, 0, 0, z - 115);
        if ((k + (q > 0 ? 1 : 0)) % 2 === 0) setz('t3lam', t3_lampe, q * 176, 0, zz, ry); else if (ort !== 'bruecke' && h > .45) { const i = Math.floor(h * 97) % 3, m = setz('t3m' + i, () => m3_mensch([{ hemd: '#D0453A', haar: '#5A3418', stil: 1 }, { hemd: '#3E76B0', haar: '#2B1A10' }, { hemd: '#3F8F4E', haar: '#C98A3E', stil: 2 }][i], true), q * 188, Math.abs(Math.sin(t * 5 + k)) * 5, zz + 30, q > 0 ? -1.1 : 1.1); m.rotation.z = Math.sin(t * 5 + k) * .06; } else if (ort !== 'park' && ort !== 'bruecke') setz('t3bk' + (z > 560), () => m3_baum(112, 0, true, z > 560), q * 184, 0, zz + 20, h * 6);
      }
    }
    for (const [zt, name] of [[s.ziel - weg, `Filiale ${(s.filialen || 0) + 1}`], [s.zielAlt - weg, 'Geliefert!']]) if (zt > -260 && zt < C.weit) {
      setz('t3fil', () => t3_filiale(b), 218, 0, zt, Math.PI); setz('t3tor', t3_tor, 0, 0, zt);
      const T = this.torT ||= {}, q = T[name] ||= d3_schild(300, 46, (c2, a, h) => { c2.fillStyle = '#4B2A14'; c2.font = `800 ${h * .8}px "Fraunces",Georgia,serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(name, a / 2, h * .54); }, { durch: true, biegsam: true, k: 2 }); if (!q.parent) g.add(q); q.position.set(0, 235, -zt + 7); q.visible = true; q.userData.an = t;
    }
    for (const q of Object.values(this.torT || {})) if (q.userData.an !== t) q.visible = false;
    this.koerner.anfang(); let gl = 0; const glanz = (px, py, z, gr, f, a = 1) => { const o = this.scheine[gl++]; if (!o) return; o.visible = true; o.position.set(px, py, -z); o.scale.setScalar(gr); o.material.color.set(f); o.material.opacity = a; };
    for (const d of s.dinge) {
      const z = d.z - weg, px = tour_wx(d.s) + (d.mx || 0); if (z > C.weit || z + d.lang < -260) continue; const r = d.raus; if (d.weg && !r) continue;
      if (d.art === 'korn') { this.koerner.setze(px, d.y + 24, -z, 0, t * 3.4 + d.z * .004, 0); continue; } let o;
      if (d.art === 'buch') o = setz('t3bu' + klemm(s.buchstabe, 0, 3), () => t3_buch(klemm(s.buchstabe, 0, 3)), px, 50 + Math.sin(t * 4) * 5, z, Math.sin(t * 2) * .9);
      else if (d.art === 'bau') o = setz('t3bau', t3_bau, px, 0, z); else if (d.art === 'schranke') o = setz('t3sch', t3_schranke, px, 0, z); else if (d.art === 'auto') o = setz('t3a' + d.bild % 6, () => t3_auto(d.bild % 6), px, 0, z);
      else if (d.art === 'laster') { o = setz(`t3l${d.bild % 2}_${d.lang}`, () => t3_laster(d.bild % 2, d.lang), px, 0, z); if (d.rampe) setz('t3ram', t3_rampe, px, 0, z); }
      else if (d.art === 'bahn') o = setz('t3bahn', t3_bahn, px, 0, z); else if (d.art === 'kiste') { o = setz('t3ki', () => { const k = m3_kiste(44, 28, 34, true, true), a = m3_brotNormal('krusti', { w: 24, h: 17, d: 18, biegsam: true }), a2 = m3_brotNormal('laib', { w: 22, h: 17, d: 18, biegsam: true }); a.position.set(-9, 27, 2); a2.position.set(10, 28, -3); k.add(a, a2); return k; }, px, (d.y || 0) + 14 + Math.sin(t * 4 + d.z) * 4, z, t * 1.4); if (z < 1100) glanz(px, (d.y || 0) + 32, z + 20, 120, '#FFE16E', .5); }
      else if (d.art === 'power') { o = setz('t3p' + d.pw, () => t3_power(d.pw), px, (d.y || 0) + 42 + Math.sin(t * 4) * 5, z, Math.sin(t * 2) * .5); if (z < 1300) glanz(px, (d.y || 0) + 42, z + 28, 130, '#FFF0BE', .6); }
      else if (d.art === 'loch') o = setz('t3loch', t3_loch, px, 0, z); else if (d.art === 'pfuetze') { o = setz('t3pf', () => { return d3_teil('l_pfuetze', { sx: 42, sz: 32, sy: .9, y: .1, art: 'glanz' }, true); }, px, 0, z); }
      if (r && o) { o.position.x += r.vx * r.t; o.position.y += 420 * r.t - 300 * r.t * r.t; o.rotation.set(r.t * 4, r.t * 3, r.t * 5); }
    }
    this.koerner.ende();
    if (s.goldPaket) { const q = s.goldPaket, o = setz('t3gold', t3_gold, q.x, 46 + Math.sin(t * 3) * 5, q.z, t); o.scale.setScalar(q.weg ? Math.max(.01, 1 - q.weg / .6) : 1.1); glanz(q.x, 60, q.z + 24, 190, '#FFD95A', .8); }
    { const G = tour_garage(); if (this.wagen.gk !== G.w + G.l) { if (this.wagen.gk) { this.sitz.remove(this.wagen); this.wagen = t3_wagen(G); this.sitz.add(this.wagen); } this.wagen.gk = G.w + G.l; } }
    // Unser Wagen
    const gd = s.duck > 0 && s.amBoden; s.duckBild = (s.duckBild ?? 1) + ((gd ? .5 : 1) - (s.duckBild ?? 1)) * .35; const st = s.stauch > 0 ? Math.sin(s.stauch * 16) * .1 : 0, sy = s.duckBild * (1 - st), neig = klemm(s.vx * .00042, -.2, .2) + s.wackelRot + (s.modus === 'aus' ? Math.min(s.aus * 1.4, .5) : 0), si = this.sitz, federH = s.feder > 0 ? (s.amBoden ? 6 : 17) : 0;
    si.visible = !(s.modus === 'fahrt' && s.schutz > 0 && Math.floor(s.schutz * 12) % 2 === 0); si.position.set(s.xs, s.y + federH + (s.amBoden && s.tempo > 50 ? Math.sin(t * 38) * .5 : 0), 0); si.rotation.set(s.amBoden ? 0 : klemm(s.vy * .00022, -.12, .16), -neig * 1.5, -neig * .5); si.scale.set(1 + (1 - s.duckBild) * .25, sy, 1);
    for (const r of this.wagen.userData.raeder) r.rotation.x = -weg / 11.5; this.raketen.visible = s.flug > 0; this.federn.visible = s.feder > 0; this.federn.scale.y = s.amBoden ? .45 : 1.1;
    this.flammen.forEach((f, i) => { f.visible = s.flug > 0; f.position.set(s.xs + (i ? 46 : -46), s.y + 22, 8); f.scale.setScalar(52 + Math.sin(t * 40 + i) * 14); });
    const T = this.teigi; T.visible = si.visible && !gd; T.position.set(s.xs - neig * 30, s.y + federH + 72 * sy, -44); T.rotation.set(0, Math.sin(t * 1.3) * .15 - neig, -neig * 1.2 + Math.sin(t * 9) * .02); T.scale.set(1, 1 + Math.sin(t * 9) * .03, 1); m3_teigiFrisch(T);
    this.schild.visible = s.schild > 0; this.schild.position.set(s.xs, s.y + 40, -46); this.schild.material.opacity = Math.min(1, s.schild) * (.22 + .06 * Math.sin(t * 8));
    this.magnet.forEach((m, i) => { m.visible = s.magnet > 0; const r = 50 + ((t * 60 + i * 30) % 60); m.position.set(s.xs, s.y + 14, -40); m.scale.set(r, r, 20); m.material.opacity = 1 - (r - 50) / 60; });
    this.tauben.forEach((q, i) => { q.visible = s.tauben > 0; if (!q.visible) return; const fl = Math.sin(t * 22 + i * 2) * .8; q.position.set(s.xs + [-62, 4, 64][i] + Math.sin(t * 2.4 + i * 2) * 10, s.y + [66, 96, 62][i] + Math.sin(t * 4 + i) * 7, 16); q.f[0].rotation.z = -fl; q.f[1].rotation.z = fl; });
    const d = hm.dunkel; this.licht.forEach((q, i) => { q.visible = d > .05 && si.visible; q.position.set(s.xs + (i ? 28 : -28), s.y + 26 * sy, 6); q.material.opacity = d * .8; });
    if (d > .05) for (let k = Math.floor(weg / 250); k * 250 < weg + 1500; k++) for (const q of [-1, 1]) if ((k + (q > 0 ? 1 : 0)) % 2 === 0) { const z = k * 250 + 40 + tour_zf(k * 13 + (q > 0 ? 5 : 1)) * 60 - weg; if (z > -150) glanz(q * 148, 152, z, 170, '#FFD782', d * .8); }
    while (gl < this.scheine.length) this.scheine[gl++].visible = false; v.ende();
  },
  ueber(s, t){
    const weg = s.weg; if (s.gabel) tour_gabelMalen(s.gabel.z - weg); tour_nummern(s.adr, s.ziel - weg, true); for (const d of s.dinge) { const z = d.z - weg; if (d.art === 'bahn' && d.f && z > 200 && z < 1900 && Math.floor(t * 5) % 2) { const [px, py, q] = tour_P(tour_wx(d.s), 128, z); x.fillStyle = '#E0452E'; x.beginPath(); x.arc(px, py, Math.max(8, 20 * q), 0, 7); x.fill(); text('!', px, py + .5, { gr: Math.max(12, 28 * q), farbe: '#FFFFFF', schat: false }); } }
    if (s.tempo > 640) { x.strokeStyle = `rgba(255,255,255,${Math.min(.4, (s.tempo - 640) / 900)})`; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < 12; i++) { const u = (t * 2.4 + tour_zf(i)) % 1, w = i / 12 * Math.PI * 2 + .3, r0 = 130 + u * 220; x.moveTo(180 + Math.cos(w) * r0, 200 + Math.sin(w) * r0); x.lineTo(180 + Math.cos(w) * (r0 + 34), 200 + Math.sin(w) * (r0 + 34)); } x.stroke(); }
    const hm = s.himmel; if (hm) s.lichter({ ...hm, dunkel: 0 }, t); s.fliegendeWare(); s.anzeigen(t);
  },
};
