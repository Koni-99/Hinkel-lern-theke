// ═══ Teig-Schleuder: Türme umwerfen, Mäuse verjagen, Backformen füllen (Seitenansicht) ═══
// Aufbau: schleuder-basis.js (Physik und Welt), schleuder-level.js (Level), schleuder-bilder.js (Bilder), hier Ablauf, Eingabe und Anzeige.
const SCHL_STERNE_KEY = 'lt_abschalten_schleuder_sterne2', SCHL_ALT_KEY = 'lt_abschalten_schleuder_sterne', SCHL_GESEHEN_KEY = 'lt_abschalten_schleuder_teige';
const schl_lesen = (k) => { try { const o = JSON.parse(localStorage.getItem(k) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const schl_schreiben = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch {} };
const schl_sterneLesen = () => schl_lesen(SCHL_STERNE_KEY);
const schl_sterneSetzen = (lv, n) => { const o = schl_sterneLesen(); if (!(o[lv] >= n)) { o[lv] = n; schl_schreiben(SCHL_STERNE_KEY, o); } };
/** höchstes spielbares Level (der Fortschritt aus der alten Fassung zählt mit) */
const schl_frei = () => { let m = 0; for (const o of [schl_sterneLesen(), schl_lesen(SCHL_ALT_KEY)]) for (const k in o) if (o[k] > 0 && Number(k) > m) m = Number(k); return m + 1; };
const schl_kapitelVon = (n) => Math.floor((n - 1) / SCHL_PRO_KAPITEL);
/** Name eines Kapitels, ab dem 7. sind es Extra-Runden an denselben Orten */
const schl_kapitelName = (k) => (k < SCHL_KAPITEL.length ? `${k + 1}. ${SCHL_KAPITEL[k].n}` : `Extra ${k - SCHL_KAPITEL.length + 1}: ${SCHL_KAPITEL[k % SCHL_KAPITEL.length].n}`);
const SCHL_NEU_TEIG = ['k', 'r', 'b', 'h', 'l', 's'];
/** Weg auf der Kapitelkarte (Mitte der fünf Stationen) */
const SCHL_WEG = [[66, 258], [122, 196], [180, 254], [238, 192], [292, 250]];
const schl_wegPunkt = (u) => { u = klemm(u, 0, 4); const i = Math.min(3, Math.floor(u)), f = u - i, a = SCHL_WEG[i], b = SCHL_WEG[i + 1], q = f * f * (3 - 2 * f); return [lerp(a[0], b[0], f), lerp(a[1], b[1], q)]; };

// ── Powerups: Karten nach jedem 3. Level (gelten die ganze Runde) und Blasen im Level zum Abschießen ──
const SCHL_VERB = {
  kugel: { n: 'Extra-Teig', z: ['+1 Teig', 'in jedem Level'], max: 2 },
  ziel: { n: 'Zielhilfe', z: ['Die Flugbahn', 'wird länger'], max: 2 },
  wucht: { n: 'Mehr Wucht', z: ['Teige brechen', 'leichter durch'], max: 2 },
  mehl: { n: 'Volle Säcke', z: ['Mehlsäcke', 'platzen stärker'], max: 2 },
  schreck: { n: 'Schreckhaft', z: ['Mäuse fliehen', 'schon bei wenig'], max: 1 },
  trichter: { n: 'Trichter', z: ['Formen fangen', 'auch am Rand'], max: 2 },
  rueck: { n: 'Zweite Chance', z: ['Erster Fehlschuss', 'kommt zurück'], max: 2 },
  wind: { n: 'Windschutz', z: ['Lüfter pusten', 'halb so stark'], max: 1 },
  punkte: { n: 'Goldener Teig', z: ['+25 % Punkte', 'für jeden Treffer'], max: 2 },
  rest: { n: 'Sparsam', z: ['Übrige Teige', 'geben +50 % mehr'], max: 2 },
  stern: { n: 'Sternenregen', z: ['Sterne gibt es', 'schon mit weniger'], max: 1 },
};
const SCHL_POWER = { magnet: { n: 'Magnet-Teig', k: 'Magnet' }, drei: { n: 'Dreifach-Teig', k: 'Dreifach' }, schwer: { n: 'Schwerer Teig', k: 'Schwer' }, extra: { n: 'Extra-Teig', k: '+1' } };
/** Symbol für Karte oder Powerup, Mitte (0, 0), etwa 36 px */
function schl_symbol(k){
  x.lineCap = 'round'; x.lineJoin = 'round';
  const kug = (px, py, r, f1 = '#FFF8E6', f2 = '#D9B373') => { x.fillStyle = radial(px, py, 1, r + 1, [[0, f1], [1, f2]], px - r * .35, py - r * .4); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  if (k === 'kugel' || k === 'extra') { kug(-4, 3, 11); x.fillStyle = '#3DAA55'; x.beginPath(); x.arc(10, -10, 8, 0, 7); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(10, -14.5); x.lineTo(10, -5.5); x.moveTo(5.5, -10); x.lineTo(14.5, -10); x.stroke(); }
  else if (k === 'ziel') { x.fillStyle = '#FFF1C2'; for (let i = 0; i < 6; i++) { const t = i / 5; x.globalAlpha = 1 - t * .6; x.beginPath(); x.arc(-16 + t * 32, 10 - Math.sin(t * Math.PI) * 26, 3.4 - t * 1.4, 0, 7); x.fill(); } x.globalAlpha = 1; }
  else if (k === 'trichter') { x.fillStyle = '#C9C2B4'; x.beginPath(); x.moveTo(-17, -12); x.lineTo(17, -12); x.lineTo(5, 4); x.lineTo(5, 14); x.lineTo(-5, 14); x.lineTo(-5, 4); x.closePath(); x.fill(); x.strokeStyle = '#7A7468'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-12, -10, 8, 2.5); }
  else if (k === 'rueck') { x.strokeStyle = '#FFC72C'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 13, -.4, Math.PI * 1.35); x.stroke(); x.fillStyle = '#FFC72C'; x.beginPath(); x.moveTo(13, -14); x.lineTo(18, 0); x.lineTo(5, -4); x.closePath(); x.fill(); kug(0, 0, 6); }
  else if (k === 'wind') { x.strokeStyle = '#BFE0F2'; x.lineWidth = 3; for (const yy of [-8, 0, 8]) { x.beginPath(); x.moveTo(-16, yy); x.quadraticCurveTo(4, yy - 4, 14, yy); x.stroke(); } x.strokeStyle = '#E0452E'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(-14, -14); x.lineTo(14, 14); x.stroke(); }
  else if (k === 'punkte') { kug(0, 0, 13, '#FFF1B8', '#C98A00'); x.fillStyle = '#7A4E06'; x.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('%', 0, 1); }
  else if (k === 'rest') { kug(-8, 4, 8); kug(8, 4, 8); x.fillStyle = '#FFC72C'; x.beginPath(); x.arc(0, -10, 7, 0, 7); x.fill(); x.fillStyle = '#7A4E06'; x.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('+', 0, -9.5); }
  else if (k === 'stern') { SYM.stern(); }
  else if (k === 'magnet') { SYM.magnet(); }
  else if (k === 'wucht') { x.fillStyle = '#FFC72C'; x.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 9 : 17; x.lineTo(Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r); } x.closePath(); x.fill(); x.strokeStyle = '#E0702E'; x.lineWidth = 1.6; x.stroke(); kug(0, 0, 7, '#C28A58', '#4A260E'); }
  else if (k === 'mehl') { x.fillStyle = 'rgba(255,250,240,.85)'; for (const [a, b, r] of [[-11, 6, 6], [12, 5, 6], [-9, -10, 5], [10, -10, 5], [0, 12, 6]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.drawImage(schl_blockBild('sack', 26, 30, 0, 0), -14, -16, 28, 32); }
  else if (k === 'schreck') { schl_mausMalen(2, 5, { s: 1.15, angst: 1, brotDa: false }); }
  else if (k === 'drei') { kug(-9, 6, 7); kug(9, 6, 7); kug(0, -8, 7); }
  else if (k === 'schwer') { kug(0, 0, 12, '#B98A55', '#5E3A1C'); x.strokeStyle = 'rgba(255,230,190,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-6, -2); x.lineTo(6, -2); x.moveTo(-4, 4); x.lineTo(4, 4); x.stroke(); }
}


SPIELE.schleuder = {
  key: 'schleuder', name: 'Teig-Schleuder', kurz: 'Zielen', medaillen: [500, 1300, 2600],
  anleitung: 'Zieh den Teig nach hinten und lass los. Verjage alle Mäuse und fülle die Backformen. Tippe im Flug: Jeder besondere Teig kann etwas anderes.',
  meisterText: 'Nur ein Versuch, kurze Ziellinie, keine Extra-Teige. Eigener Meister-Rekord.',
  schlange: [], extra: [],
  get kugeln(){ return this.schlange.length; },
  start(){
    this.gemuetlich = typeof GEMUETLICH !== 'undefined' && GEMUETLICH;
    this.level = (this.abLevel || 1) - 1; this.punkteN = 0; this.sterne = 0; this.zeit = 0; this.ball = null; this.ziehen = null; this.zustand = 'spiel'; this.endeGerufen = false;
    this.meister = !this.gemuetlich && !!MEISTER; this.versuche = this.maxVersuche = this.gemuetlich ? 5 : this.meister ? 1 : 2; this.gehe = null;
    this.gold = null; this.goldZeit = zufall(15, 40); this.hinweise = []; this.hinweisNeu = null; this.spurAlt = null; this.flucht = []; this.flieger = []; this.ringe = []; this.lupe = 0;
    this.verb = Object.fromEntries(Object.keys(SCHL_VERB).map((k) => [k, 0])); this.karten = null; this.power = null; this.naechsterSchuss = null; this.extra = [];
    this.teigi = { t: 9, art: '' };
    this.neuesLevel();
  },
  aktuellePunkte(){ return this.punkteN || 0; },
  kugelnProLevel(){ return schl_bauplan(this.level || 1).t.length + (this.gemuetlich ? 3 : 0) + (this.verb ? Math.min(this.verb.kugel, this.kugelGrenze()) : 0); },
  /** So viele Extra-Teige aus Karten zählen: in den Profi-Leveln weniger, sonst endet eine Runde nie */
  kugelGrenze(){ return this.meister || this.level > 60 ? 0 : this.level > 30 ? 1 : 2; },
  /** Fliegt noch irgendein Teig (auch die Teile eines geteilten)? */
  fliegt(){ return !!this.ball || !!(this.extra && this.extra.length); },
  /** Runde ab diesem Level spielen (0 oder 1 = ganze Runde ab Level 1) */
  levelWaehlen(n){ this.abLevel = Math.max(1, n || 1); this.start(); },
  /** nochmal = true: dasselbe Level von vorn (zweiter Versuch) */
  neuesLevel(nochmal){
    if (!nochmal) this.level++;
    const d = schl_bauplan(this.level), v = this.verb; this.lv = schl_plan(d); this.kap = schl_kapitelVon(this.level) % SCHL_KAPITEL.length;
    this.welt = new schl_Welt(this.lv, { wucht: 1 + .22 * v.wucht, mehl: 1 + .3 * v.mehl, angst: v.schreck ? 1.8 : 1, zeit: 0 });
    this.schlange = d.t.split(''); while (this.schlange.length < this.kugelnProLevel()) this.schlange.push(this.gemuetlich && this.schlange.length % 2 ? 'k' : 'n');
    this.ziele0 = this.welt.offen(); this.startTeige = d.t.length; this.levelPunkte0 = nochmal ? this.levelPunkte0 : this.punkteN; if (nochmal) this.punkteN = this.levelPunkte0;
    this.ball = null; this.extra = []; this.ziehen = null; this.zustand = 'spiel'; this.einflug = 0; this.geschossen = 0; this.laden = 1; this.acc = 0; this.lupe = 0; this.warteRuhe = 0; this.spurAlt = null; this.spur = null; this.flucht = []; this.flieger = []; this.ringe = []; this.kam = null; this.fertigIn = 0;
    this.gold = null; this.power = null; this.rueckRest = v.rueck; this.powerZeit = this.level >= 3 && Math.random() < .6 ? this.zeit + zufall(2, 6) : Infinity;
    this.hinweise = []; this.hinweisNeu = null; if (!nochmal) this.hinweiseSetzen();
    // Wie viele Punkte dieses Level für 1, 2 und 3 Sterne braucht
    const wert = this.welt.maeuse().reduce((s, m) => s + this.mausPunkte(m), 0) + this.lv.formen.length * 15, uebrig = Math.max(1, this.startTeige - (d.par || Math.max(2, this.startTeige - 2)));
    this.grenzen = [0, wert + (uebrig - 1) * 10 + 5, wert + uebrig * 10 + 10].map((g, i) => (i && v.stern ? g - 10 : g));
  },
  mausPunkte(m){ return m.sorte === 'chef' ? 40 : m.sorte === 'topf' ? 20 : 10; },
  // ── Hinweise beim ersten Vorkommen (verschwinden von selbst) ──
  hinweiseSetzen(){
    const n = this.level, H = this.hinweise, d = schl_bauplan(n);
    if (n === 1) H.push({ sym: 'maus', t: 'Verjage die Mäuse', z: 'und füll die Backformen von oben' });
    if (d.h && SCHL_TEIG[d.h]) H.push({ sym: d.h, t: `Neu: ${SCHL_TEIG[d.h].n}`, z: SCHL_TEIG[d.h].z });
    if (d.h === 'k') H.push({ sym: 'brett', t: 'Du hast die Wahl', z: 'Tippe unten einen anderen Teig an' });
    if (d.h === 'sack') H.push({ sym: 'sack', t: 'Mehlsäcke platzen', z: 'und werfen alles daneben um' });
    if (d.h === 'wind') H.push({ sym: 'wind', t: 'Der Ventilator pustet', z: 'Er weht leichten Teig zur Seite' });
    if (n === 31 || n === 61) H.push({ sym: 'topf', t: n === 31 ? 'Profi-Level' : 'Meister-Level', z: this.verb.kugel > this.kugelGrenze() ? (n === 31 ? 'Hier zählt höchstens 1 Extra-Teig' : 'Hier zählen keine Extra-Teige') : 'Jetzt kommt es auf jeden Teig an' });
    if (d.chef) H.push({ sym: 'chef', t: 'Die Chef-Maus', z: 'braucht mehrere Treffer' });
    else if (d.b.includes(' M:') && n < 12 && !this.topfHinweis) { this.topfHinweis = true; H.push({ sym: 'topf', t: 'Maus mit Topf', z: 'Erst fliegt der Topf, dann die Maus' }); }
    if (/ [KS]:/.test(' ' + d.b) && n < 14) H.push({ sym: 'seil', t: 'Etwas hängt am Seil', z: 'Triff es, dann fällt es herunter' });
  },
  // ── Schießen ──
  runter(p){
    if (this.zustand === 'auswahl') { this.auswahlTipp(p); return; }
    if (this.zustand === 'karten') { if (this.kartenT > .5 && !this.gewaehlt) (this.karten || []).forEach((k, j) => { const r = this.kartenRect(j); if (p.x > r.x - 4 && p.x < r.x + r.w + 4 && p.y > r.y - 4 && p.y < r.y + r.h + 4) this.waehleKarte(k); }); return; }
    if (this.zustand === 'fertig' && this.uhr > 1.2 && p.y > 60) { this.weiterTipp = true; return; }
    if (this.fliegt()) { if (p.y > 60) this.tippen(); return; }
    const r = this.knopfRect;
    if (p.x >= r.x - 4 && p.x <= r.x + r.w + 4 && p.y >= r.y - 6 && p.y <= r.y + r.h + 6 && this.zustand === 'spiel') { this.auswahlOeffnen(); return; }
    if (this.kugeln <= 0 || this.zustand !== 'spiel' || this.einflug < 1 || this.laden < 1 || this.fertigIn) return;
    if (p.y > 441 && p.x < 200) { const i = this.brettIndex(p.x); if (i > 0) { this.teigTauschen(i); return; } }
    this.ziehen = { start: { x: p.x, y: p.y }, nah: Math.hypot(p.x - SCHL_A.x, p.y - SCHL_A.y) < 62, dx: 0, dy: 0 };
  },
  zieh(p){
    const z = this.ziehen; if (!z) return;
    [z.dx, z.dy] = schl_klemmZug(z.nah ? p.x - SCHL_A.x : p.x - z.start.x, z.nah ? p.y - SCHL_A.y : p.y - z.start.y);
    const k = Math.floor(Math.hypot(z.dx, z.dy) / 18); if (k > (z.raste || 0)) brumm(6); z.raste = k;
  },
  hoch(p){
    const z = this.ziehen; if (!z) return; this.zieh(p); this.ziehen = null;
    if (Math.hypot(z.dx, z.dy) < 16) return;
    const s = this.schlange.shift(), pw = this.naechsterSchuss, ex = { rand: 8 * this.verb.trichter, windF: this.verb.wind ? .5 : 1, schwer: pw === 'schwer', magnet: pw === 'magnet' };
    this.ball = this.welt.schuss(z.dx, z.dy, s, ex); this.sorteJetzt = s; this.extra = [];
    if (pw === 'drei') for (const w of [-.1, .1]) this.extra.push(this.welt.schuss(z.dx, z.dy, s, { ...ex, w, teil: true }));
    this.naechsterSchuss = null; this.geschossen++; this.schnapp = 1; this.schussTreffer = 0; this.schussBruch = 0; this.schussOffen = this.welt.offen(); this.spur = [[this.ball.x, this.ball.y]]; this.spurZeit = 0; this.acc = 0;
    this.teigi = { t: 0, art: 'schuss' }; mehlWolke(SCHL_A.x, SCHL_A.y, 6); brumm(18);
  },
  /** Tippen im Flug: die Fähigkeit aller fliegenden Teige */
  tippen(){
    let ja = false; for (const b of [this.ball, ...this.extra]) if (b && this.welt.faehigkeit(b)) ja = true;
    if (!ja) return; brumm(25); this.teilen(); if (this.spur && this.ball) this.spur.push([this.ball.x, this.ball.y, 1]);
    const g = schl_lesen(SCHL_GESEHEN_KEY); g[this.sorteJetzt] = (g[this.sorteJetzt] || 0) + 1; schl_schreiben(SCHL_GESEHEN_KEY, g); this.gesehen = g;
  },
  /** Bälle aus der Welt übernehmen (Hauptteig und die anderen) */
  teilen(){ const alle = this.welt.baelle(); if (this.ball && this.ball.weg) this.ball = null; this.extra = alle.filter((b) => b !== this.ball); },
  taste(k){ if (k === ' ' && this.fliegt()) this.tippen(); },
  // ── Teig-Brett unten links ──
  brettListe(){ return this.schlange.slice(this.fliegt() || this.zustand === 'fertig' ? 0 : 1); },
  brettX(i){ return 25 + i * 31; },
  brettIndex(px){ const n = Math.min(6, this.brettListe().length); if (!n) return -1; const i = Math.round((px - 25) / 31); return i < 0 || i >= n ? (px < 25 + n * 31 + 6 ? klemm(i, 0, n - 1) + 1 : -1) : i + 1; },
  teigTauschen(i){ const [s] = this.schlange.splice(i, 1); this.schlange.unshift(s); this.laden = 0; brumm(15); this.nameZeigen = { s, z: 1.8 }; },
  // ── Ablauf ──
  tick(dt){
    if (this.zustand === 'auswahl') { this.auswahlZeit = (this.auswahlZeit || 0) + dt; const G = this.gehe; if (G) { G.t += dt; if (G.t > G.d + .15) { this.gehe = null; this.levelWaehlen(G.n); } } return; }
    if (this.zustand === 'karten') {
      this.kartenT += dt; if (this.gewaehlt) this.gewaehltT += dt;
      if (this.gewaehlt && this.gewaehltT > .8) { this.karten = null; this.gewaehlt = null; this.neuesLevel(); this.bonusFrage(); }
      return;
    }
    this.zeit += dt; this.einflug = Math.min(1, this.einflug + dt * 1.8); this.laden = Math.min(1, this.laden + dt * 3.4); this.schnapp = Math.max(0, (this.schnapp || 0) - dt * 3); this.teigi.t += dt;
    if (this.lupe > 0) this.lupe -= dt;
    this.weltTick(dt * (this.lupe > 0 ? .22 : 1));
    for (const f of this.lv.formen) if (f.voll) f.fuell = Math.min(1, f.fuell + dt * 1.4);
    if (!this.hinweisNeu && this.hinweise.length && this.einflug >= 1) this.hinweisNeu = { ...this.hinweise.shift(), z2: 4.2 };
    if (this.hinweisNeu) { this.hinweisNeu.z2 -= dt * (this.ziehen ? 1.6 : 1); if (this.hinweisNeu.z2 <= 0) this.hinweisNeu = null; }
    if (this.nameZeigen && (this.nameZeigen.z -= dt) <= 0) this.nameZeigen = null;
    this.kleinkram(dt);
    if (goldKommt() && this.zeit > this.goldZeit && this.zustand === 'spiel' && !this.fliegt() && this.einflug >= 1 && this.welt.offen() >= 2) this.goldSetzen();
    if (this.gold) { const g = this.gold; g.rest -= dt; g.y = g.y0 + Math.sin(this.zeit * 2.2) * 5; if (g.rest <= 0 && !(this.fliegt() && g.rest > -1.5)) { mehlWolke(g.x, g.y, 6); this.gold = null; } }
    if (this.zustand === 'spiel' && !this.power && this.zeit > this.powerZeit && !this.fliegt() && this.einflug >= 1) this.powerSetzen();
    if (this.power) this.power.y = this.power.y0 + Math.sin(this.zeit * 2.6) * 6;
    if (this.zustand === 'spiel') {
      if (this.welt.offen() === 0) { this.fertigIn += dt; if ((!this.fliegt() && this.fertigIn > .7) || this.fertigIn > 1.8) this.geschafft(); }
      else if (!this.fliegt() && this.kugeln <= 0) { this.warteRuhe += dt; if (this.welt.ruhig() && this.warteRuhe > .5 || this.warteRuhe > 4) { this.zustand = 'aus'; this.uhr = 0; this.versuche--; this.teigi = { t: 0, art: 'traurig' }; brumm(70); } }
      else this.warteRuhe = 0;
    } else if (this.zustand === 'fertig') {
      this.uhr += dt;
      if (this.schlange.length && this.uhr > .9 + this.restGezaehlt * .2) { const s = this.schlange.pop(), px = this.brettX(Math.min(5, this.schlange.length)); this.restGezaehlt++; this.punkteN += this.restWert(); void s; schwebText('+' + this.restWert(), px + 8, 446 - (this.restGezaehlt % 2) * 16, F.goldDunkel, 15); teilchen(px, 460, { n: 8, form: 'stern', tempo: 120, oben: 80 }); }
      if (!this.schlange.length && this.uhr > (this.weiterTipp ? 1.2 : 2.5 + this.restGezaehlt * .2)) this.weiter();
    } else if (this.zustand === 'aus') {
      this.uhr += dt;
      if (this.versuche > 0) { if (this.uhr > 1.9) this.neuesLevel(true); }
      else if (this.uhr > 1 && !this.endeGerufen) { this.endeGerufen = true; ende(this.punkteN, `Level ${this.level} erreicht und ${this.sterne} ${this.sterne === 1 ? 'Stern' : 'Sterne'} gesammelt.`); }
    }
    setHud([{ icon: 'punkte', text: this.punkteN.toLocaleString('de-DE') }, herzen(this.versuche, this.maxVersuche)]);
  },
  restWert(){ return Math.round(10 * (1 + .5 * this.verb.rest)); },
  weiter(){
    this.weiterTipp = false;
    if (this.level % 3 === 0 && this.kartenStarten()) return;
    const f = this.level % 3 === 0; this.neuesLevel(); if (f) this.bonusFrage();
  },
  bonusFrage(){ frage((ok) => { if (ok) { this.punkteN += 50; this.levelPunkte0 += 50; schwebText('+50 Bonus', 180, 220, F.gruen, 24); teilchen(180, 220, { n: 26, form: 'stern', oben: 100 }); } }); },
  weltTick(dt){
    const w = this.welt; this.acc += dt;
    while (this.acc >= SCHL_DT) {
      this.acc -= SCHL_DT; w.schritt();
      if (this.ball || this.extra.length) for (const b of w.baelle()) {
        if (this.power && Math.hypot(b.x - this.power.x, b.y - this.power.y) < 26) this.powerFangen(b);
        if (this.gold && Math.hypot(b.x - this.gold.x, b.y - this.gold.y - this.gold.h / 2) < 34) { const g = this.gold; this.gold = null; this.schlange.unshift(this.sorteJetzt); this.punkteN += 50; goldGefangen(g.x, g.y); schwebText('+50', g.x, g.y - 30, F.goldDunkel, 22); schwebText('Teig zurück', g.x, g.y - 54, F.braun, 14); }
      }
    }
    const flog = this.fliegt(); this.teilen();
    if (w.ereig.length) { const E2 = w.ereig; w.ereig = []; for (const e of E2) this.ereignis(e); }
    // Spur des Schusses merken
    if (this.ball && this.spur && !this.ball.getroffen) { this.spurZeit += dt; if (this.spurZeit > .035 && this.spur.length < 90) { this.spurZeit = 0; this.spur.push([this.ball.x, this.ball.y]); } }
    for (const b of w.baelle()) { b.quetsch = Math.max(0, (b.quetsch || 0) - dt * 4); if (Math.hypot(b.vx, b.vy) > 240 && !b.auf) { b.spur += dt; if (b.spur > (b.turbo > 0 ? .012 : .05)) { b.spur = 0; teilchen(b.x, b.y, { n: 1, farben: [b.turbo > 0 ? 'rgba(255,190,70,.8)' : b.sorte === 'r' ? 'rgba(150,100,50,.7)' : 'rgba(255,250,238,.85)'], tempo: 10, groesse: [2, 4.4], schwer: -20, leben: [.25, .5] }); } } }
    if (flog && !this.fliegt()) this.schussVorbei();
  },
  schussVorbei(){
    this.spurAlt = this.spur; this.spur = null; this.laden = 0;
    if (!this.schussTreffer && this.welt.offen() > 0) {
      this.teigi = { t: 0, art: 'traurig' };
      if (this.rueckRest > 0 && this.zustand === 'spiel') { this.rueckRest--; this.schlange.unshift(this.sorteJetzt); this.geschossen--; schwebText('Zweite Chance: Teig zurück', 180, 200, F.gruen, 17); }
    }
  },
  /** Punkte für ein Ziel, dazu Meldungen bei mehreren Zielen mit einem Schuss */
  zielPunkte(p, px, py, wort){
    if (this.verb.punkte) p = Math.round(p * (1 + .25 * this.verb.punkte));
    this.punkteN += p; this.schussTreffer = (this.schussTreffer || 0) + 1; px = klemm(px, 60, W - 60); py = klemm(py, 90, 420);
    schwebText(`+${p}`, px, py - 26, F.goldDunkel, 21); if (wort) schwebText(wort, px, py - 50, F.braun, 15);
    const n = this.schussTreffer; if (n >= 2 && n <= 5) { const b = [0, 0, 3, 6, 10, 15][n]; this.punkteN += b; if (this.kombiText) FX.texte = FX.texte.filter((q) => q !== this.kombiText); schwebText(['', '', 'Doppelt!', 'Dreifach!', 'Vierfach!', 'Unglaublich!'][n] + ` +${b}`, 180, 166, n > 3 ? '#C8372A' : F.gruen, 17 + n * 2); this.kombiText = FX.texte[FX.texte.length - 1]; }
    this.teigi = { t: 0, art: 'jubel' };
    if (this.welt.offen() === 0 && this.zustand === 'spiel' && !this.kam) { this.lupe = .75; this.kam = { x: klemm(px, 90, 300), y: klemm(py, 120, 400), t: 0 }; this.hinweisNeu = null; this.hinweise = []; wackeln(4); }
  },
  ereignis(e){
    const viel = FX.teile.length > 170;
    if (e.t === 'prall') { e.b.quetsch = Math.max(e.b.quetsch || 0, e.st); e.b.qN = e.n; if (e.st > .28) { mehlWolke(e.x, e.y, viel ? 2 : 4); brumm(8); } if (e.st > .6) wackeln(e.b.stampf || e.b.turbo > 0 ? 6 : 2.5); }
    else if (e.t === 'stoss') { if (!viel) this.splitter(e.b, 3); }
    else if (e.t === 'bruch') {
      const M = SCHL_MAT[e.b.mat]; this.punkteN += M.p; this.ketteZaehlen(e); this.truemmer(e.b, viel ? 2 : e.b.mat === 'glas' ? 6 : 4); this.splitter(e.b, viel ? 5 : 13); wackeln(e.b.mat === 'sack' ? 6 : 2);
      if (e.b.mat === 'kiste') for (let i = 0; i < 4; i++) this.flieger.push({ typ: 'broetchen', x: e.x + zufall(-8, 8), y: e.y, vx: zufall(-90, 90), vy: zufall(-210, -80), rot: zufall(0, 6), vr: zufall(-9, 9), t: 0 });
      if (e.b.mat === 'sack') { mehlWolke(e.x, e.y, viel ? 8 : 20); teilchen(e.x, e.y, { n: viel ? 8 : 18, farben: ['#FFFFFF', '#FFF6E2', '#F1E2C2'], tempo: 210, groesse: [4, 11], schwer: 40, leben: [.4, .9] }); this.ringe.push({ x: e.x, y: e.y, r: 62 * this.welt.mehl, t: 0, f: '255,250,238' }); brumm(35); }
      
    }
    else if (e.t === 'klebt') { teilchen(e.x, e.y, { n: 10, farben: ['#F6E3BC', '#D9B57A'], tempo: 80, groesse: [2, 4], leben: [.3, .5] }); e.b.quetsch = .8; brumm(15); }
    else if (e.t === 'maus') this.mausWeg(e);
    else if (e.t === 'au') { teilchen(e.x, e.y - 12, { n: 8, form: 'stern', tempo: 130 }); if (e.b.sorte === 'topf') { this.flieger.push({ typ: 'topf', x: e.x, y: e.y - 14, vx: zufall(40, 110), vy: -230, rot: 0, vr: 9, t: 0 }); e.b.ohneTopf = true; schwebText('Topf weg!', klemm(e.x, 50, 310), e.y - 30, F.braun, 15); } else { schwebText('Autsch!', e.x, e.y - 48, '#C8372A', 17); wackeln(3); } brumm(20); this.schussTreffer = this.schussTreffer || 0; }
    else if (e.t === 'form') this.treffer(e.f, e.bande);
    else if (e.t === 'seil') { teilchen(e.x, e.y, { n: 6, farben: ['#C9A06A', '#8A5A2C'], form: 'krume', tempo: 90 }); }
    else if (e.t === 'kann') { const s = e.b.sorte; this.ringe.push({ x: e.x, y: e.y, r: s === 'h' ? 74 : 30, t: 0, f: s === 'r' ? '150,95,45' : s === 'b' ? '255,190,70' : '255,248,226' }); teilchen(e.x, e.y, { n: s === 'h' ? 16 : 9, farben: ['#FFF6E2', '#F1D9A6', '#FFFFFF'], tempo: s === 'h' ? 200 : 110, groesse: [2, s === 'h' ? 8 : 4], schwer: 60, leben: [.3, .6] }); if (s === 'h') wackeln(5); }
    else if (e.t === 'ballweg') mehlWolke(klemm(e.x, 10, W - 10), Math.min(e.y, 432), 6);
  },
  /** Kettenreaktion: ein Schuss lässt vieles zerbrechen (Bonus ab 5 und ab 10 Teilen, dazu kurze Zeitlupe) */
  ketteZaehlen(e){
    const n = this.schussBruch = (this.schussBruch || 0) + 1; if (n !== 5 && n !== 10) return; const b = n === 5 ? 5 : 15; this.punkteN += b; this.lupe = Math.max(this.lupe, n === 5 ? .3 : .6);
    if (this.kettenText) FX.texte = FX.texte.filter((q) => q !== this.kettenText); schwebText(`${n === 5 ? 'Kettenreaktion!' : 'Riesen-Kette!'} +${b}`, 180, 198, '#C8372A', n === 5 ? 17 : 20); this.kettenText = FX.texte[FX.texte.length - 1]; statPlus('ketten'); brumm(40); void e;
  },
  /** Sichtbare Bruchstücke: Holzsplitter und Glasscherben fliegen und bleiben kurz liegen */
  truemmer(b, n){
    const f = { holz: ['#D39B5C', '#A56E38'], glas: ['#CDEEFB', '#8CC9E4'], ziegel: ['#C4694A', '#93452A'], kiste: ['#C08A50', '#8A5428'] }[b.mat]; if (!f || ohneBewegung) return; const lang = b.w > b.h;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; this.flieger.push({ typ: 'span', mat: b.mat, f: f[i % 2], w: b.mat === 'ziegel' ? 9 : b.mat === 'glas' ? 8 : zufall(10, 17), h: b.mat === 'ziegel' ? 6 : b.mat === 'glas' ? 8 : 3.6, x: b.x + (lang ? u * b.w : 0), y: b.y + (lang ? 0 : u * b.h), vx: (b.vx || 0) * .3 + zufall(-120, 120), vy: zufall(-230, -60), rot: zufall(0, 6), vr: zufall(-12, 12), t: zufall(0, .5) }); }
  },
  splitter(b, n){
    const P = { holz: ['#DCA566', '#A86D38', '#F0C486'], glas: ['#FFFFFF', '#BDE4F4', '#8CC9E4'], ziegel: ['#C4694A', '#93452A', '#E3B494'], kiste: ['#E8B473', '#B47A41', '#7A4418'], sack: ['#F0E3C8', '#C6B189'], blech: ['#E6EBEF'] }[b.mat];
    for (let i = 0; i < n; i++) { const u = zufall(-.5, .5) * b.w, v = zufall(-.5, .5) * b.h, c = Math.cos(b.a), s = Math.sin(b.a); teilchen(b.x + c * u - s * v, b.y + s * u + c * v, { n: 1, farben: [P[i % P.length]], form: b.mat === 'glas' ? 'stern' : 'krume', tempo: 150, groesse: [3, b.mat === 'glas' ? 5 : 8], leben: [.4, .85], oben: 50 }); }
  },
  mausWeg(e){
    const m = e.b, chef = m.sorte === 'chef'; statPlus('maeuse');
    this.flucht.push({ x: e.x, y: Math.min(e.y, 429), sorte: m.sorte, vx: klemm((m.vx || 0) * .4, -60, 60), vy: chef ? -260 : zufall(-260, -190), t: 0, s: chef ? 2 : 1, rot: 0, boden: false });
    this.flieger.push({ typ: 'broetchen', x: e.x - 6, y: e.y, vx: zufall(-80, -20), vy: -170, rot: 0, vr: -6, t: 0 });
    teilchen(e.x, e.y - 4, { n: chef ? 34 : 14, form: 'stern', oben: 90, tempo: chef ? 260 : 160 }); mehlWolke(e.x, e.y, 5); brumm(chef ? 60 : 25);
    this.zielPunkte(this.mausPunkte(m), e.x, e.y, chef ? 'Chef-Maus verjagt!' : null); if (chef) { blitz(.25, '255,240,200'); wackeln(7); }
  },
  treffer(f, bande){
    f.fuell = 0; f.trefferZeit = this.zeit; statPlus('formen'); brumm(25);
    teilchen(f.x, f.y - 4, { n: 20, form: 'stern', oben: 140, tempo: 170 }); mehlWolke(f.x, f.y, 6); blitz(.1, '255,240,200');
    this.zielPunkte(bande ? 25 : 15, f.x, f.y, bande ? 'Über Bande!' : null);
  },
  /** Kleine Sachen ohne Einfluss aufs Spiel: flüchtende Mäuse, fliegende Töpfe und Brötchen, Ringe */
  kleinkram(dt){
    for (const m of this.flucht) { m.t += dt; if (!m.boden) { m.vy += 760 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += dt * 7 * (m.vx < 0 ? -1 : 1); if (m.y >= SCHL_BODEN - 11 * m.s) { m.y = SCHL_BODEN - 11 * m.s; m.boden = true; m.rot = 0; m.vx = 0; } } else { m.vx = Math.min(330, m.vx + 900 * dt); m.x += m.vx * dt; if (Math.random() < dt * 14) teilchen(m.x - 8, SCHL_BODEN - 2, { n: 1, farben: ['rgba(255,248,232,.8)'], tempo: 26, groesse: [2, 4], schwer: -20, leben: [.2, .4] }); } }
    this.flucht = this.flucht.filter((m) => m.x < 400 && m.t < 5);
    for (const f of this.flieger) { f.t += dt; f.vy += 760 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; if (f.y > SCHL_BODEN - 5) { f.y = SCHL_BODEN - 5; f.vy *= -.35; f.vx *= .6; f.vr *= .5; } }
    this.flieger = this.flieger.filter((f) => f.t < 2.2).slice(-46);
    for (const r of this.ringe) r.t += dt; this.ringe = this.ringe.filter((r) => r.t < .45);
    if (this.kam) this.kam.t += dt;
  },
  geschafft(){
    this.zustand = 'fertig'; this.uhr = 0; this.restGezaehlt = 0; for (const b of this.welt.baelle()) { mehlWolke(b.x, b.y, 5); this.welt.entferne(b); } this.ball = null; this.extra = []; this.weiterTipp = false;
    this.restZahl = this.schlange.length; const p = this.punkteN - this.levelPunkte0 + this.restZahl * 10; this.endPunkte = this.punkteN - this.levelPunkte0 + this.restZahl * this.restWert();
    const n = p >= this.grenzen[2] ? 3 : p >= this.grenzen[1] ? 2 : 1; this.levelSterne = n; this.sterne += n; this.teigi = { t: 0, art: 'jubel' };
    schl_sterneSetzen(this.level, this.gemuetlich ? 1 : n); brumm(30); statPlus('sterne', n);
  },
  // ── Powerup-Blase im Level ──
  platzFrei(r){ return !this.lv.formen.some((f) => f.x - f.w / 2 - 6 < r.x + r.w && f.x + f.w / 2 + 6 > r.x && f.y - 54 < r.y + r.h && f.y + f.h > r.y) && !this.welt.koerper.some((b) => b.x - b.ex < r.x + r.w && b.x + b.ex > r.x && b.y - b.ey < r.y + r.h && b.y + b.ey > r.y); },
  powerSetzen(){
    const art = ['drei', 'extra', 'magnet', 'schwer', 'drei'][ganz(0, 4)], kand = [];
    for (let gx = 140; gx <= 320; gx += 20) for (let gy = 150; gy <= 330; gy += 20) kand.push([gx, gy]);
    kand.sort(() => Math.random() - .5);
    for (const [gx, gy] of kand) if (this.platzFrei({ x: gx - 34, y: gy - 28, w: 68, h: 72 }) && !(this.gold && Math.hypot(this.gold.x - gx, this.gold.y - gy) < 80)) { this.power = { art, x: gx, y: gy, y0: gy, t: 0 }; return; }
    this.powerZeit = this.zeit + 3;
  },
  powerFangen(b){
    const pw = this.power; this.power = null; this.powerZeit = Infinity; brumm(30); blitz(.12, '255,240,200');
    teilchen(pw.x, pw.y, { n: 24, form: 'stern', tempo: 190, farben: ['#FFC72C', '#FFF1B8', '#FFFFFF'] });
    if (pw.art === 'extra') { this.schlange.push('n'); schwebText('+1 Teig', pw.x, pw.y - 26, F.gruen, 20); }
    else { this.naechsterSchuss = pw.art; schwebText(`Nächster Schuss: ${SCHL_POWER[pw.art].k}`, Math.min(260, Math.max(100, pw.x)), pw.y - 26, F.braun, 16); }
    void b;
  },
  // ── Level-Auswahl (eine Seite je Kapitel) ──
  knopfRect: { x: 10, y: 70, w: 112, h: 34 },
  auswahlFrei(){ return Math.max(schl_frei(), this.level); },
  auswahlSeiten(){ return Math.max(SCHL_KAPITEL.length, Math.ceil(this.auswahlFrei() / SCHL_PRO_KAPITEL)); },
  auswahlKacheln(){
    const st = schl_sterneLesen(), frei = this.auswahlFrei(), s = klemm(this.auswahlSeite || 0, 0, this.auswahlSeiten() - 1);
    return Array.from({ length: SCHL_PRO_KAPITEL }, (_, i) => { const n = s * SCHL_PRO_KAPITEL + i + 1; return { n, x: SCHL_WEG[i][0] - 27, y: SCHL_WEG[i][1] - 26, w: 54, h: 58, offen: n <= frei, st: st[n] || 0, chef: !!schl_bauplan(n).chef }; });
  },
  auswahlOeffnen(){ this.vorAuswahl = this.zustand; this.zustand = 'auswahl'; this.auswahlZeit = 0; this.ziehen = null; this.auswahlSeite = schl_kapitelVon(Math.max(1, this.level)); },
  auswahlTipp(p){
    if (this.gehe) return; const in_ = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h, seiten = this.auswahlSeiten(), sei = klemm(this.auswahlSeite || 0, 0, seiten - 1);
    if (in_({ x: 20, y: 82, w: 50, h: 46 })) { if (sei > 0) { this.auswahlSeite = sei - 1; brumm(15); } return; }
    if (in_({ x: 290, y: 82, w: 50, h: 46 })) { if (sei < seiten - 1) { this.auswahlSeite = sei + 1; brumm(15); } return; }
    for (const k of this.auswahlKacheln()) if (in_(k)) { if (k.offen) { brumm(20); const von = this.gehStand(), ziel = (k.n - 1) % SCHL_PRO_KAPITEL; this.gehe = { n: k.n, von, ziel, t: 0, d: Math.min(1.1, .25 + Math.abs(ziel - von) * .28) }; } else { wackeln(3); brumm(40); } return; }
    if (in_({ x: 30, y: 414, w: 146, h: 44 })) { this.levelWaehlen(0); return; }
    if (in_({ x: 184, y: 414, w: 146, h: 44 }) || p.y < 76 || p.y > 470) this.zustand = this.vorAuswahl || 'spiel';
  },
  /** Wo Teigi auf der Karte steht: aktuelles Level, sonst am Rand des Kapitels */
  gehStand(){ const s = klemm(this.auswahlSeite || 0, 0, this.auswahlSeiten() - 1), k = schl_kapitelVon(Math.max(1, this.level)); return s === k ? (Math.max(1, this.level) - 1) % SCHL_PRO_KAPITEL : s > k ? 0 : 4; },
  malKnopf(){
    const r = this.knopfRect;
    x.fillStyle = 'rgba(255,251,242,.94)'; rr(r.x, r.y, r.w, r.h, 17); x.fill(); x.strokeStyle = 'rgba(75,42,20,.25)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = F.braun; for (let i = 0; i < 4; i++) { rr(r.x + 11 + (i % 2) * 7, r.y + 10.5 + Math.floor(i / 2) * 7, 5.5, 5.5, 1.5); x.fill(); }
    text(`Level ${this.level}`, r.x + 63, r.y + r.h / 2 + .5, { gr: 13, farbe: F.braun, schat: false });
    x.strokeStyle = F.braun; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(r.x + r.w - 15, r.y + 15); x.lineTo(r.x + r.w - 11, r.y + 19); x.lineTo(r.x + r.w - 7, r.y + 15); x.stroke();
  },
  /** Oben rechts: was noch zu tun ist */
  malZiele(zeit){
    const w = this.welt; if (!w) return; const m = w.maeuse().length, f = this.lv.formen.filter((q) => !q.voll).length, t = []; if (m) t.push(['maus', m]); if (f) t.push(['form', f]); if (!t.length) return;
    const b = t.length * 48 + 10, x0 = 350 - b; x.fillStyle = 'rgba(255,251,242,.94)'; rr(x0, 70, b, 34, 17); x.fill(); x.strokeStyle = 'rgba(75,42,20,.25)'; x.lineWidth = 1; x.stroke();
    t.forEach(([a, n], i) => { const px = x0 + 20 + i * 48; if (a === 'maus') schl_mausMalen(px + 1, 88, { s: .85, brotDa: false, zeit: 1 }); else { x.save(); x.translate(px, 88); this.miniForm(); x.restore(); } text(String(n), px + 23, 87.5, { gr: 15, farbe: F.braun, schat: false }); }); void zeit;
  },
  miniForm(){ x.beginPath(); x.moveTo(-10, -5); x.lineTo(10, -5); x.lineTo(8, 6); x.lineTo(-8, 6); x.closePath(); x.fillStyle = linear(-10, 0, 10, 0, [[0, '#6E7782'], [.3, '#D3DAE0'], [1, '#69737D']]); x.fill(); x.strokeStyle = '#414A54'; x.lineWidth = 1; x.stroke(); x.fillStyle = '#EEF2F5'; rr(-12, -7, 24, 4, 2); x.fill(); x.stroke(); },
  malAuswahl(zeit){
    const t = ease.aus(Math.min(1, (this.auswahlZeit || 0) / .3)), seiten = this.auswahlSeiten(), sei = klemm(this.auswahlSeite || 0, 0, seiten - 1), k6 = sei % SCHL_KAPITEL.length;
    x.fillStyle = `rgba(30,15,5,${.55 * t})`; VOLL();
    x.save(); x.translate(0, (1 - t) * 30); x.globalAlpha = t;
    schatten(18, 8); x.fillStyle = linear(0, 76, 0, 470, [[0, '#FFFBF2'], [1, '#FFEFD0']]); rr(18, 78, 324, 390, 24); x.fill(); ohneSchatten(); x.strokeStyle = F.gold; x.lineWidth = 3; x.stroke();
    text(schl_kapitelName(sei), 180, 105, { gr: 19, farbe: F.braun, schrift: 'Fraunces' });
    for (const [bx, r2, an] of [[45, -1, sei > 0], [315, 1, sei < seiten - 1]]) {
      x.fillStyle = an ? linear(0, 88, 0, 122, [[0, '#FFD95A'], [1, '#F2B400']]) : '#EFE5D3'; x.beginPath(); x.arc(bx, 105, 17, 0, 7); x.fill(); x.strokeStyle = an ? '#B98200' : '#DCCDB4'; x.lineWidth = 1.5; x.stroke();
      x.strokeStyle = an ? F.braun : '#B9A98F'; x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(bx - r2 * 3, 98); x.lineTo(bx + r2 * 4, 105); x.lineTo(bx - r2 * 3, 112); x.stroke();
    }
    // Karte des Kapitels: Weg mit fünf Stationen, Teigi läuft hin
    x.save(); rr(30, 130, 300, 174, 14); x.clip(); x.drawImage(schl_hg(k6), 0, 40, 720, 418, 30, 130, 300, 174); x.fillStyle = linear(0, 130, 0, 304, [[0, 'rgba(255,248,230,.3)'], [1, 'rgba(255,244,215,.62)']]); x.fillRect(30, 130, 300, 174);
    x.lineCap = 'round'; x.lineJoin = 'round'; const weg = (von, bis) => { x.beginPath(); for (let u = von; u <= bis + .001; u += .05) x.lineTo(...schl_wegPunkt(u)); x.stroke(); }; const kach = this.auswahlKacheln(), offenBis = Math.max(0, kach.filter((k) => k.offen).length - 1);
    x.strokeStyle = 'rgba(90,50,20,.55)'; x.lineWidth = 17; weg(0, 4); x.strokeStyle = '#E8D0A2'; x.lineWidth = 13; weg(0, 4); if (offenBis) { x.strokeStyle = '#FFC72C'; x.lineWidth = 5; x.setLineDash([1, 10]); weg(0, offenBis); x.setLineDash([]); }
    for (const k of kach) {
      const cx = k.x + k.w / 2, cy = k.y + 24, aktiv = k.n === this.level, pu = aktiv ? 1 + Math.sin(zeit * 4) * .03 : 1; bodenSchatten(cx, cy + 20, 22, 6, .35);
      x.save(); x.translate(cx, cy); x.scale(pu, pu); x.fillStyle = k.offen ? radial(-5, -7, 2, 26, [[0, k.chef ? '#FFB08A' : '#FFF6D6'], [1, k.chef ? '#D0502E' : k.st ? '#F2B400' : '#F0C878']]) : '#CDBFA6'; x.beginPath(); x.arc(0, 0, 21, 0, 7); x.fill(); x.strokeStyle = aktiv ? '#FFFFFF' : k.offen ? '#8A5A1E' : '#A5957A'; x.lineWidth = aktiv ? 4 : 2.5; x.stroke();
      if (k.offen) text(String(k.n), 0, 1, { gr: 18, farbe: k.chef ? '#FFFFFF' : F.braun, schrift: 'Fraunces', schat: false }); else { x.strokeStyle = '#7D6C55'; x.lineWidth = 3; x.beginPath(); x.arc(0, -4, 6, Math.PI, 0); x.stroke(); x.fillStyle = '#7D6C55'; rr(-8.5, -4, 17, 13, 3); x.fill(); }
      x.restore(); if (k.offen) for (let i = 0; i < 3; i++) this.malStern(cx + (i - 1) * 14, cy + 25 + (i === 1 ? 2 : 0), 6.4, i < k.st);
    }
    { const G = this.gehe, u = G ? lerp(G.von, G.ziel, klemm(G.t / G.d, 0, 1)) : this.gehStand(), [gx, gy] = schl_wegPunkt(u); if (G || schl_kapitelVon(Math.max(1, this.level)) === sei) teigi(gx, gy - 21 - (G ? Math.abs(Math.sin(G.t * 14)) * 9 : Math.abs(Math.sin(zeit * 2.4)) * 2), 34, { rot: G ? Math.sin(G.t * 14) * .12 : 0 }); }
    x.restore(); x.strokeStyle = '#C79A5A'; x.lineWidth = 2; rr(30, 130, 300, 174, 14); x.stroke();
    // Was es hier Neues gibt
    const neu = sei < SCHL_KAPITEL.length ? SCHL_NEU_TEIG[k6] : ''; x.fillStyle = 'rgba(255,255,255,.8)'; rr(33, 311, 294, 48, 13); x.fill(); x.strokeStyle = '#EADBC0'; x.lineWidth = 1.5; x.stroke();
    if (neu) { schl_teigMalen(neu, 60, 335, { r: 13 }); text(SCHL_TEIG[neu].n, 86, 326, { gr: 13.5, farbe: F.braun, ausr: 'left', schat: false }); text(SCHL_TEIG[neu].z, 86, 344, { gr: 11.5, farbe: '#6B5640', art: '700', ausr: 'left', schat: false }); }
    else { for (let i = 0; i < 6; i++) schl_teigMalen('krbhls'[i], 54 + i * 20, 335, { r: 8.6 }); text(sei < SCHL_KAPITEL.length ? 'Alle Teige gemischt' : 'Immer neue Türme', 176, 335.5, { gr: 12.5, farbe: F.braun, ausr: 'left', schat: false }); }
    const st = schl_sterneLesen(); let summe = 0; for (const k in st) summe += st[k];
    { const t3 = `${summe} ${summe === 1 ? 'Stern' : 'Sterne'} gesammelt`; x.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif'; const w3 = x.measureText(t3).width; this.malStern(180 - w3 / 2 - 5, 377, 7, true); text(t3, 188, 377.5, { gr: 12.5, farbe: F.goldDunkel, schat: false }); }
    text(this.punkteN > 0 ? 'Ein neues Level beginnt eine neue Runde.' : 'Ab dem gewählten Level geht es immer weiter.', 180, 397, { gr: 11, farbe: '#8A6A3A', art: '700', schat: false });
    for (const [bx, t2, gold] of [[30, 'Von Level 1', false], [184, 'Zurück', true]]) { x.fillStyle = gold ? linear(0, 414, 0, 456, [[0, '#FFD95A'], [1, '#F2B400']]) : '#FFFFFF'; rr(bx, 415, 146, 42, 21); x.fill(); x.strokeStyle = gold ? '#B98200' : '#EADBC0'; x.lineWidth = 1.5; x.stroke(); text(t2, bx + 73, 436.5, { gr: 14, farbe: F.braun, schat: false }); }
    x.restore();
  },
  // ── Automatisch spielen (Prüfung): Schüsse vorausrechnen, den besten nehmen ──
  testZug(){
    const nichts = { x: 20, y: 30, warte: 60 };
    if (this.zustand === 'karten' && this.karten && !this.gewaehlt && this.kartenT > .6) { const r = this.kartenRect(0); return { x: r.x + r.w / 2, y: r.y + r.h / 2, warte: 400 }; }
    if (this.zustand === 'spiel' && this.ball && this.botTipp != null && this.ball.t >= this.botTipp) { this.botTipp = null; return { x: 200, y: 250, warte: 30 }; }
    if (this.zustand !== 'spiel' || this.fliegt() || this.einflug < 1 || this.laden < 1 || !this.kugeln || this.fertigIn) return nichts;
    const s = this.schlange[0], ziele = [...this.welt.maeuse().map((m) => ({ x: m.x, y: m.y })), ...this.lv.formen.filter((f) => !f.voll).map((f) => ({ x: f.x, y: f.y - 8, form: 1 }))], kand = [];
    for (const z of ziele.slice(0, 6)) for (const zug of z.form ? [72, 66] : [72, 56]) {
      let vor = null; for (let a = -50; a <= 80; a += 2) {
        const w = a * Math.PI / 180, [dx, dy] = schl_klemmZug(-Math.cos(w) * zug, Math.sin(w) * zug), vx = -dx * SCHL_K, vy = -dy * SCHL_K, t = (z.x - SCHL_A.x - dx) / vx, f = SCHL_A.y + dy + vy * t + SCHL_G * t * t / 2 - z.y;
        if (vor && vor.f * f <= 0 && Math.abs(vor.f - f) < 160) { const g = Math.abs(vor.f) < Math.abs(f) ? vor : { dx, dy, t, f }; kand.push({ dx: g.dx, dy: g.dy, tipp: SCHL_TEIG[s].kann ? (s === 'r' ? Math.max(.2, g.t - .02) : s === 'h' ? g.t : s === 'l' ? null : g.t * .55) : null }); } vor = { dx, dy, t, f };
      }
    }
    let best = null; const jetzt = ziele.length * 10 + this.welt.maeuse().reduce((p, m) => p + (m.sorte === 'maus' ? 0 : m.hp * 3), 0) + this.lv.formen.filter((f) => !f.voll).length;
    const raster = []; for (let a = -26; a <= 80; a += 4) for (const g of [72, 60]) { const w = a * Math.PI / 180, [dx, dy] = schl_klemmZug(-Math.cos(w) * g, Math.sin(w) * g); raster.push({ dx, dy, tipp: SCHL_TEIG[s].kann ? .5 + (a % 3) * .15 : null }); }
    for (const [nr, k] of [...kand, ...raster].entries()) for (const tipp of k.tipp == null ? [null] : [k.tipp, null]) {
      if (nr >= kand.length && best && best.wert < jetzt - 4) break;
      const w = this.welt.klon(), b = w.schuss(k.dx, k.dy, s); let i = 0, ti = tipp; while (i++ < 300 && w.offen()) { if (ti != null && b.t >= ti) { ti = null; w.faehigkeit(b); } w.schritt(); if (!w.baelle().length && i > 90) break; }
      const wert = w.maeuse().reduce((p, m) => p + 10 + (m.sorte === 'maus' ? 0 : m.hp * 3), 0) + w.lv.formen.filter((f) => !f.voll).length * 11; if (!best || wert < best.wert) best = { ...k, tipp, wert };
    }
    if (!best) best = { dx: -60, dy: 40, tipp: null };
    this.botTipp = best.tipp;
    return { zieh: true, x: SCHL_A.x, y: SCHL_A.y, zx: SCHL_A.x + best.dx, zy: SCHL_A.y + best.dy, warte: 60 };
  },
  /** Nach jedem 3. Level: 3 Karten zur Wahl (nicht beim Einzel-Level). false, wenn alles schon voll ist */
  kartenStarten(){
    const v = this.verb, moegl = Object.keys(SCHL_VERB).filter((k) => v[k] < SCHL_VERB[k].max && (k !== 'wind' || this.level >= 18) && (k !== 'mehl' || this.level >= 5) && (k !== 'kugel' || v.kugel < this.kugelGrenze()) && (k !== 'rueck' || !this.gemuetlich));
    for (let i = moegl.length - 1; i > 0; i--) { const j = ganz(0, i); [moegl[i], moegl[j]] = [moegl[j], moegl[i]]; }
    if (!moegl.length) return false;
    this.karten = moegl.slice(0, 3); this.zustand = 'karten'; this.kartenT = 0; this.gewaehlt = null; this.gewaehltT = 0; brumm(20);
    return true;
  },
  kartenRect(j){ const n = this.karten.length, w = 106, gap = 8, x0 = (W - (n * w + (n - 1) * gap)) / 2; return { x: x0 + j * (w + gap), y: 176, w, h: 168 }; },
  waehleKarte(k){
    if (this.gewaehlt) return;
    this.gewaehlt = k; this.gewaehltT = 0; this.verb[k]++; brumm(25);
    const r = this.kartenRect(this.karten.indexOf(k)); teilchen(r.x + r.w / 2, r.y + 60, { n: 26, form: 'stern', tempo: 200 });
  },
  kartenMalen(zeit){
    const a = Math.min(1, this.kartenT * 4);
    x.fillStyle = `rgba(30,15,5,${.6 * a})`; VOLL();
    x.globalAlpha = a;
    text('Powerup für die Runde', W / 2, 128, { gr: 22, farbe: '#FFE08A', schrift: 'Fraunces' });
    text('Wähle eine Karte, sie gilt bis zum Ende', W / 2, 152, { gr: 11.5, farbe: '#F5E6C8', art: '700' });
    x.globalAlpha = 1;
    (this.karten || []).forEach((k, j) => {
      const r = this.kartenRect(j), d = SCHL_VERB[k], t = klemm((this.kartenT - j * .12) * 3, 0, 1), s = ease.feder(t);
      const gew = this.gewaehlt === k, weg = this.gewaehlt && !gew;
      x.save(); x.translate(r.x + r.w / 2, r.y + r.h / 2 + (1 - t) * 60 - (gew ? Math.min(1, this.gewaehltT * 3) * 10 : 0)); x.scale(s * (gew ? 1.06 : 1), s * (gew ? 1.06 : 1)); x.globalAlpha = weg ? .35 : t;
      bodenSchatten(0, r.h / 2 + 4, r.w * .5, 8, .5);
      rr(-r.w / 2, -r.h / 2, r.w, r.h, 16); x.fillStyle = linear(0, -r.h / 2, 0, r.h / 2, [[0, '#FFFBF2'], [1, '#FFE7B8']]); x.fill();
      x.strokeStyle = gew ? '#3DAA55' : '#E0B54A'; x.lineWidth = gew ? 4 : 2; x.stroke();
      rr(-r.w / 2 + 8, -r.h / 2 + 8, r.w - 16, 66, 11); x.fillStyle = radial(0, -r.h / 2 + 38, 4, 50, [[0, '#6A4426'], [1, '#3A2010']]); x.fill();
      const glanz = .5 + .5 * Math.sin(zeit * 3 + j); x.fillStyle = `rgba(255,210,100,${.15 + glanz * .15})`; x.beginPath(); x.arc(0, -r.h / 2 + 41, 26, 0, 7); x.fill();
      x.save(); x.translate(0, -r.h / 2 + 41); schl_symbol(k); x.restore();
      text(d.n, 0, -r.h / 2 + 92, { gr: 13, farbe: F.braun, schat: false });
      d.z.forEach((z, i) => text(z, 0, -r.h / 2 + 116 + i * 15, { gr: 10.5, farbe: '#6B5640', art: '700', schat: false }));
      if (d.max > 1) text(this.verb[k] ? `Stufe ${this.verb[k] + (gew ? 0 : 1)} von ${d.max}` : `bis ${d.max}× wählbar`, 0, r.h / 2 - 14, { gr: 9.5, farbe: '#A8740A', art: '700', schat: false });
      if (gew) { x.fillStyle = '#3DAA55'; x.beginPath(); x.arc(r.w / 2 - 12, -r.h / 2 + 12, 11, 0, 7); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(r.w / 2 - 17, -r.h / 2 + 12); x.lineTo(r.w / 2 - 13, -r.h / 2 + 16); x.lineTo(r.w / 2 - 7, -r.h / 2 + 8); x.stroke(); }
      x.restore();
    });
  },
  /** Goldform: schwebt an einer freien Stelle, bleibt 7 s; im Flug treffen genügt */
  goldSetzen(){
    // Raster freier Stellen (die festen Plätze lagen oft zu nah an den Formen)
    const kandidaten = [];
    for (let gx = 140; gx <= 320; gx += 30) for (let gy = 110; gy <= 290; gy += 30) kandidaten.push([gx, gy]);
    kandidaten.sort(() => Math.random() - .5);
    for (const [gx, gy] of kandidaten) {
      const g = { art: 'kasten', gold: true, x: gx, x0: gx, y: gy, y0: gy, w: 54, h: 22, voll: false, fuell: 0, rest: 7 };
      const r = { x: gx - 40, y: gy - 50, w: 80, h: 90 };
      const stoert = !this.platzFrei(r);
      if (stoert) continue;
      this.gold = g; goldErschienen(); return;
    }
    this.goldZeit = this.zeit + 4; // später nochmal versuchen
  },
  goldForm(f, zeit){
    const a = f.rest < 1 ? Math.max(0, f.rest) : 1, l = f.x - f.w / 2, o = f.y;
    x.globalAlpha = a; if (!this.drei) {
    goldGlanz(f.x, o + f.h / 2, 24, zeit);
    // kleine Flügel aus Teig, damit sie schwebt
    for (const s2 of [-1, 1]) { x.save(); x.translate(f.x + s2 * (f.w / 2 + 4), o + 6); x.rotate(s2 * (.3 + Math.sin(zeit * 14) * .35)); x.fillStyle = 'rgba(255,248,226,.95)'; x.strokeStyle = 'rgba(160,110,30,.55)'; x.lineWidth = 1; x.beginPath(); x.ellipse(s2 * 9, -4, 11, 5, s2 * -.4, 0, 7); x.fill(); x.stroke(); x.restore(); }
    x.beginPath(); x.moveTo(l, o); x.lineTo(l + f.w, o); x.lineTo(l + f.w - 6, o + f.h); x.lineTo(l + 6, o + f.h); x.closePath();
    x.fillStyle = linear(l, 0, l + f.w, 0, [[0, '#C98A00'], [.22, '#FFF1B8'], [.45, '#FFC72C'], [.75, '#E0A526'], [1, '#8A5A0A']]); x.fill();
    x.strokeStyle = '#7A4E06'; x.lineWidth = 1.4; x.stroke();
    x.fillStyle = linear(0, o - 3, 0, o + 3, [[0, '#FFF6D0'], [1, '#C98A00']]); rr(l - 2, o - 3, f.w + 4, 6, 3); x.fill();
    x.fillStyle = '#6B4400'; x.beginPath(); x.ellipse(f.x, o, f.w / 2 - 3, 2, 0, 0, 7); x.fill();
    }
    // Restzeit als Ring
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); x.arc(f.x, o - 22, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * klemm(f.rest / 7, 0, 1)); x.stroke();
    x.strokeStyle = 'rgba(122,78,6,.6)'; x.lineWidth = 1; x.beginPath(); x.arc(f.x, o - 22, 9, 0, 7); x.stroke();
    x.globalAlpha = 1;
  },
  powerMalen(zeit){
    const pw = this.power; if (!pw) return;
    const pu = 1 + Math.sin(zeit * 4) * .05;
    x.save(); x.translate(pw.x, pw.y); x.scale(pu, pu);
    x.fillStyle = radial(0, 0, 4, 24, [[0, 'rgba(255,240,190,.35)'], [1, 'rgba(255,240,190,0)']]); x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill();
    x.fillStyle = radial(0, 0, 2, 21, [[0, 'rgba(90,56,32,.92)'], [1, 'rgba(43,23,10,.92)']], -5, -6); x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill();
    x.strokeStyle = '#FFC72C'; x.lineWidth = 2.5; x.stroke();
    x.save(); x.scale(.72, .72); schl_symbol(pw.art); x.restore();
    x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-8, -10, 5, 2.6, -.6, 0, 7); x.fill();
    x.restore();
    rr(pw.x - 32, pw.y + 22, 64, 15, 7.5); x.fillStyle = 'rgba(43,23,10,.78)'; x.fill(); text(SCHL_POWER[pw.art].k, pw.x, pw.y + 29.5, { gr: 10.5, farbe: '#FFE08A', schat: false });
  },
  malStern(px, py, r, an){
    x.beginPath(); for (let k = 0; k < 10; k++) { const rr2 = k % 2 ? r * .45 : r; x.lineTo(px + Math.cos(k * Math.PI / 5 - Math.PI / 2) * rr2, py + Math.sin(k * Math.PI / 5 - Math.PI / 2) * rr2); } x.closePath();
    x.fillStyle = an ? '#FFC72C' : '#E3D6BF'; x.fill(); x.strokeStyle = an ? '#A8740A' : '#C9B89A'; x.lineWidth = 1; x.lineJoin = 'round'; x.stroke();
  },
  form(f, zeit, aufWippe){
    const { w, h } = f, l = f.x - w / 2, o = f.y;
    if (f.gold) { this.goldForm(f, zeit); return; }
    if (!this.drei) { // Schatten auf dem Brett
    if (!aufWippe) bodenSchatten(f.x + 3, o + h + 1, w * .55, 4, .35);
    if (f.voll) {
      const t = ease.feder(Math.min(1, f.fuell * 1.4)), back = klemm((f.fuell - .35) / .65, 0, 1);
      const hoch = 4 + t * 14;
      // aufgegangener Teig, der langsam goldbraun wird
      x.save(); x.beginPath(); x.ellipse(f.x, o + 2, w / 2 - 1, hoch, 0, Math.PI, 0); x.closePath();
      x.fillStyle = radial(f.x, o + 2, 2, w / 2, [[0, '#FFF6DE'], [.7, '#F4DCA8'], [1, '#E2BC78']], f.x - w * .15, o - hoch * .6); x.fill();
      x.globalAlpha = back; x.fillStyle = radial(f.x, o + 2, 2, w / 2, [[0, '#EBB66C'], [.6, '#C98438'], [1, '#93561F']], f.x - w * .15, o - hoch * .6); x.fill();
      if (back > .5) { x.strokeStyle = `rgba(255,226,170,${(back - .5) * 1.6})`; x.lineWidth = 2.4; x.lineCap = 'round'; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(f.x + i * 12 - 5, o - hoch * .35); x.quadraticCurveTo(f.x + i * 12, o - hoch * .7, f.x + i * 12 + 5, o - hoch * .4); x.stroke(); } }
      x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(f.x - w * .16, o - hoch * .55, w * .12, hoch * .2, -.3, 0, 7); x.fill();
      x.restore();
    }
    if (f.art === 'kasten') {
      // Kastenform aus Blech
      x.beginPath(); x.moveTo(l, o); x.lineTo(l + w, o); x.lineTo(l + w - 6, o + h); x.lineTo(l + 6, o + h); x.closePath();
      x.fillStyle = linear(l, 0, l + w, 0, [[0, '#6E7782'], [.18, '#C9D1D9'], [.32, '#9AA6B2'], [.7, '#7D8894'], [.86, '#B7C0C9'], [1, '#59626C']]); x.fill();
      x.fillStyle = linear(0, o, 0, o + h, [[0, 'rgba(255,255,255,.12)'], [1, 'rgba(0,0,0,.22)']]); x.fill();
      x.strokeStyle = 'rgba(40,45,55,.5)'; x.lineWidth = 1; x.stroke();
      x.fillStyle = linear(0, o - 3, 0, o + 3, [[0, '#EEF2F5'], [1, '#8C97A3']]); rr(l - 2, o - 3, w + 4, 6, 3); x.fill();
      if (!f.voll) { x.fillStyle = '#3B424B'; x.beginPath(); x.ellipse(f.x, o, w / 2 - 3, 2, 0, 0, 7); x.fill(); }
    } else {
      // Brotkorb aus Weide mit Leinentuch
      x.save(); x.beginPath(); x.moveTo(l, o); x.lineTo(l + w, o); x.quadraticCurveTo(l + w - 2, o + h, l + w - 10, o + h); x.lineTo(l + 10, o + h); x.quadraticCurveTo(l + 2, o + h, l, o); x.closePath();
      x.fillStyle = linear(0, o, 0, o + h, [[0, '#C98E4E'], [1, '#8A5524']]); x.fill(); x.clip();
      for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const px = l + k * 8 + (r % 2) * 4 - 2, py = o + 3 + r * 6.5; x.fillStyle = 'rgba(255,220,160,.35)'; x.beginPath(); x.ellipse(px + 3, py + 2, 3.4, 2.2, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(80,40,10,.3)'; x.fillRect(px, py + 4, 7, 1); }
      x.restore();
      x.fillStyle = linear(0, o - 4, 0, o + 4, [[0, '#E0AE6E'], [1, '#9A6430']]); rr(l - 2, o - 3, w + 4, 7, 3.5); x.fill();
      for (let k = 0; k < 8; k++) { x.strokeStyle = 'rgba(90,50,15,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(l + 2 + k * 8, o - 3); x.lineTo(l + 6 + k * 8, o + 4); x.stroke(); }
      if (!f.voll) { x.fillStyle = '#5A3216'; x.beginPath(); x.ellipse(f.x, o, w / 2 - 4, 2, 0, 0, 7); x.fill(); }
      // Leinentuch mit rotem Streifen hängt vorne über
      x.fillStyle = '#FBF5E8'; x.beginPath(); x.moveTo(l + 8, o + 2); x.lineTo(l + 26, o + 2); x.lineTo(l + 20, o + 15); x.quadraticCurveTo(l + 14, o + 18, l + 10, o + 12); x.closePath(); x.fill();
      x.fillStyle = '#C8453A'; x.fillRect(l + 10, o + 6, 13, 1.6);
    }
    }
    // Ziel-Hinweis über offenen Formen
    if (!f.voll && !aufWippe) {
      const hb = Math.sin(zeit * 4 + f.x) * 3, py = o - 22 + hb;
      x.fillStyle = radial(f.x, o - 2, 2, w * .6, [[0, `rgba(255,214,90,${.28 + Math.sin(zeit * 4) * .08})`], [1, 'rgba(255,214,90,0)']]); x.beginPath(); x.ellipse(f.x, o - 2, w * .6, 14, 0, 0, 7); x.fill();
      x.fillStyle = F.gold; x.strokeStyle = F.braun; x.lineWidth = 1.6; x.beginPath(); x.moveTo(f.x - 7, py - 5); x.lineTo(f.x + 7, py - 5); x.lineTo(f.x, py + 3); x.closePath(); x.fill(); x.stroke();
    } else if (this.zeit - f.trefferZeit < 1.2) {
      const a = 1 - (this.zeit - f.trefferZeit) / 1.2; x.fillStyle = `rgba(255,248,220,${a})`;
      for (let i = 0; i < 5; i++) { const w2 = this.zeit * 3 + i * 1.26, r = 22 + (1 - a) * 14; x.save(); x.translate(f.x + Math.cos(w2) * r, o - 8 + Math.sin(w2) * r * .5); x.rotate(w2); x.beginPath(); for (let k = 0; k < 8; k++) { const rr2 = k % 2 ? 1.2 : 4; x.lineTo(Math.cos(k * Math.PI / 4) * rr2, Math.sin(k * Math.PI / 4) * rr2); } x.fill(); x.restore(); }
    }
  },
  plattform(p, f){
    if (p.art === 'wippe') {
      // Ständer aus Edelstahl mit Fuß
      const fx = p.cx, top = p.cy + 2;
      bodenSchatten(fx + 3, SCHL_BODEN, 26, 4, .35);
      x.fillStyle = linear(fx - 4, 0, fx + 4, 0, [[0, '#EEF2F5'], [.5, '#B5BEC7'], [1, '#6E7984']]); rr(fx - 3.5, top, 7, SCHL_BODEN - top - 8, 2); x.fill();
      x.strokeStyle = '#7E8994'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(fx, SCHL_BODEN - 16); x.lineTo(fx - 20, SCHL_BODEN - 3); x.moveTo(fx, SCHL_BODEN - 16); x.lineTo(fx + 20, SCHL_BODEN - 3); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(fx - 1, SCHL_BODEN - 17); x.lineTo(fx - 20, SCHL_BODEN - 5); x.stroke();
      for (const s2 of [-1, 1]) { x.fillStyle = '#2E2B29'; rr(fx + s2 * 20 - 4, SCHL_BODEN - 4, 8, 4, 2); x.fill(); }
      return;
    }
    if (p.art === 'wagen') {
      // Rollwagen aus Edelstahl
      for (const lx of [p.x + 4, p.x + p.w - 9]) { x.fillStyle = linear(lx, 0, lx + 5, 0, [[0, '#E6EBEF'], [1, '#7E8994']]); x.fillRect(lx, p.y + 8, 5, SCHL_BODEN - p.y - 14); }
      x.fillStyle = linear(0, 0, 0, 1, [[0, '#9AA6B2'], [1, '#6F7A86']]); x.fillRect(p.x + 4, SCHL_BODEN - 26, p.w - 8, 3);
      for (const lx of [p.x + 6.5, p.x + p.w - 6.5]) { x.fillStyle = '#2E2B29'; x.beginPath(); x.arc(lx, SCHL_BODEN - 5, 5, 0, 7); x.fill(); x.fillStyle = '#8B8F93'; x.beginPath(); x.arc(lx, SCHL_BODEN - 5, 2, 0, 7); x.fill(); }
      x.fillStyle = linear(0, p.y, 0, p.y + 10, [[0, '#F2F5F7'], [.4, '#B9C2CA'], [1, '#76818C']]); rr(p.x, p.y, p.w, 10, 3); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(p.x + 3, p.y + 1, p.w - 6, 1.2);
      return;
    }
    if (p.art === 'schiene') {
      holz(p.x, p.y, p.w, 10, 4);
      x.fillStyle = '#5E6873'; x.fillRect(p.x + 6, p.y - 2, p.w - 12, 2.4); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(p.x + 6, p.y - 2, p.w - 12, .8);
      for (const ex of [p.x + 6, p.x + p.w - 10]) { x.fillStyle = '#4B2A14'; rr(ex, p.y - 6, 4, 6, 1.5); x.fill(); }
    } else holz(p.x, p.y, p.w, 10, 4);
    // Winkel an der Wand
    for (const ex of [p.x + 10, p.x + p.w - 18]) { x.fillStyle = 'rgba(40,30,25,.18)'; x.beginPath(); x.moveTo(ex + 2, p.y + 12); x.lineTo(ex + 10, p.y + 12); x.lineTo(ex + 2, p.y + 28); x.closePath(); x.fill(); x.fillStyle = '#4A4440'; x.beginPath(); x.moveTo(ex, p.y + 10); x.lineTo(ex + 8, p.y + 10); x.lineTo(ex, p.y + 25); x.closePath(); x.fill(); }
  },
  /** Wackelndes Blech mit Form darauf (gedreht um den Drehpunkt) */
  wippe(p, zeit){
    const f = this.lv.formen[p.form];
    if (!this.drei) { x.save(); x.translate(p.cx, p.cy); x.rotate(p.rot || 0);
    // Blech
    x.fillStyle = 'rgba(40,30,20,.18)'; rr(-SCHL_WIPPE_LEN / 2 + 2, 1, SCHL_WIPPE_LEN, 4, 2); x.fill();
    x.fillStyle = linear(0, -6, 0, 0, [[0, '#F2F5F7'], [.45, '#B9C2CA'], [1, '#6E7984']]); rr(-SCHL_WIPPE_LEN / 2, -6, SCHL_WIPPE_LEN, 6, 2); x.fill();
    for (const s2 of [-1, 1]) { x.fillStyle = linear(0, -11, 0, 0, [[0, '#E6EBEF'], [1, '#7E8994']]); rr(s2 * SCHL_WIPPE_LEN / 2 - (s2 > 0 ? 3 : 0), -11, 3, 11, 1.2); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(-SCHL_WIPPE_LEN / 2 + 3, -5.5, SCHL_WIPPE_LEN - 6, 1);
    x.restore();
    // Form mit dem Blech gedreht
    x.save(); x.translate(f.x, f.y); x.rotate(f.rot || 0); x.translate(-f.x, -f.y); this.form(f, zeit, true); x.restore();
    // Drehpunkt
    x.fillStyle = radial(p.cx, p.cy, 1, 7, [[0, '#FFF1B8'], [.6, '#E0A526'], [1, '#8A5A0A']], p.cx - 2, p.cy - 2); x.beginPath(); x.arc(p.cx, p.cy, 6, 0, 7); x.fill();
    x.fillStyle = '#5A3A0A'; x.beginPath(); x.arc(p.cx, p.cy, 1.8, 0, 7); x.fill();
    }
    // Zielpfeil bleibt aufrecht über der Form
    if (!f.voll) { const hb = Math.sin(zeit * 4 + f.x) * 3, py = f.y - 24 + hb; x.fillStyle = F.gold; x.strokeStyle = F.braun; x.lineWidth = 1.6; x.beginPath(); x.moveTo(f.x - 7, py - 5); x.lineTo(f.x + 7, py - 5); x.lineTo(f.x, py + 3); x.closePath(); x.fill(); x.stroke(); }
  },
  /** Ventilator: Seite (an der Wand) oder Boden-Gebläse, Rotor dreht nach Stärke */
  luefter(l, zeit){
    l.dreh = (l.dreh || 0) + (l.s || 0) * .55 + .01;
    const an = (l.s || 0) > .5;
    if (l.art === 'boden') {
      const bx = l.x - 34, by = SCHL_BODEN - 24;
      bodenSchatten(l.x + 3, SCHL_BODEN, 38, 5, .4);
      x.fillStyle = linear(0, by, 0, by + 24, [[0, '#E9EDF0'], [.5, '#A7B1BA'], [1, '#6E7984']]); rr(bx, by, 68, 22, 5); x.fill();
      x.save(); rr(bx + 6, by + 3, 56, 10, 3); x.clip(); x.fillStyle = '#2A2F35'; x.fillRect(bx, by, 68, 16);
      for (let i = 0; i < 4; i++) { const a = l.dreh + i * Math.PI / 2, w2 = Math.cos(a) * 24; x.fillStyle = 'rgba(160,170,180,.85)'; x.beginPath(); x.ellipse(l.x + w2 * .5, by + 8, Math.abs(w2) * .5 + 1.5, 4, 0, 0, 7); x.fill(); }
      x.restore();
      x.strokeStyle = 'rgba(230,236,240,.95)'; x.lineWidth = 1.4; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(bx + 8 + k * 6.5, by + 3); x.lineTo(bx + 8 + k * 6.5, by + 13); x.stroke(); }
      x.fillStyle = an ? '#5BD46A' : '#B4433A'; x.beginPath(); x.arc(bx + 60, by + 17.5, 2.2, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(bx + 4, by + 1, 60, 1.2);
      return;
    }
    const d = l.dir, cx = l.x, cy = l.y;
    // Halter an der Wand
    x.fillStyle = '#5E5650'; rr(cx - d * 16 - 5, cy - 9, 10, 18, 3); x.fill();
    x.strokeStyle = '#7E8994'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - d * 14, cy); x.lineTo(cx - d * 6, cy); x.stroke();
    // Motor
    x.fillStyle = linear(0, cy - 10, 0, cy + 10, [[0, '#F0F3F6'], [1, '#7E8994']]); rr(cx - d * 8 - 6, cy - 9, 12, 18, 5); x.fill();
    // Rotor (von der Seite: Blätter wandern auf und ab)
    for (let i = 0; i < 3; i++) { const a = l.dreh + i * 2.094, yy = Math.sin(a) * 19, tief = Math.cos(a); x.fillStyle = tief > 0 ? 'rgba(98,150,200,.95)' : 'rgba(70,112,155,.9)'; x.beginPath(); x.ellipse(cx + d * 1, cy + yy, 3.6, 7 + 3.5 * Math.abs(tief), 0, 0, 7); x.fill(); }
    x.fillStyle = '#E0A526'; x.beginPath(); x.ellipse(cx + d * 2, cy, 2.6, 4.5, 0, 0, 7); x.fill();
    if ((l.s || 0) > .4) { x.fillStyle = `rgba(200,210,220,${.25 * l.s})`; x.beginPath(); x.ellipse(cx + d, cy, 4, 24, 0, 0, 7); x.fill(); }
    // Schutzgitter
    x.strokeStyle = 'rgba(60,66,76,.95)'; x.lineWidth = 2.4; x.beginPath(); x.ellipse(cx, cy, 10, 28, 0, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(120,130,140,.7)'; x.lineWidth = 1; for (const k of [-4.5, 0, 4.5]) { x.beginPath(); x.ellipse(cx + k * .3, cy, Math.max(1, 9 - Math.abs(k) * 1.3), 27, 0, 0, 7); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(cx - 1, cy, 8, 26, 0, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
    x.fillStyle = an ? '#5BD46A' : '#B4433A'; x.beginPath(); x.arc(cx - d * 8, cy + 6, 2, 0, 7); x.fill();
  },
  /** Luftlinien und Mehlstaub zeigen Richtung und Stärke */
  wind(l, zeit){
    const s2 = l.s || 0; if (s2 < .03) return;
    const z = schl_wind(l), hor = l.art !== 'boden';
    x.fillStyle = hor ? linear(z.x, 0, z.x + z.w, 0, z.ax < 0 ? [[0, 'rgba(120,170,220,0)'], [1, `rgba(120,170,220,${.3 * s2})`]] : [[0, `rgba(120,170,220,${.3 * s2})`], [1, 'rgba(120,170,220,0)']])
      : linear(0, z.y, 0, z.y + z.h, [[0, 'rgba(120,170,220,0)'], [1, `rgba(120,170,220,${.3 * s2})`]]);
    rr(z.x, z.y, z.w, z.h, 16); x.fill();
    const len = hor ? z.w : z.h, quer = hor ? z.h : z.w, tempo = 230 * s2 + 20;
    x.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const u = ((zeit * tempo + i * 53) % (len + 30)) - 15, q = (i + .5) / 9 * quer, wel = Math.sin(zeit * 6 + i) * 2.5, lg = 18 + (i % 3) * 7;
      const a = s2 * Math.min(1, u / 30, (len - u) / 30 + .2) * .8; if (a <= 0) continue;
      let x1, y1, x2, y2;
      if (hor) { const ux = z.ax < 0 ? z.x + z.w - u : z.x + u; x1 = ux; x2 = ux + (z.ax < 0 ? lg : -lg); y1 = y2 = z.y + q + wel; }
      else { const uy = z.y + z.h - u; y1 = uy; y2 = uy + lg; x1 = x2 = z.x + q + wel; }
      x.strokeStyle = `rgba(60,100,150,${a * .75})`; x.lineWidth = 4; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
      x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 1.8; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const u = ((zeit * tempo * 1.3 + i * 71) % len), q = schl_zf(i + l.x) * quer + Math.sin(zeit * 4 + i * 2) * 4;
      const px = hor ? (z.ax < 0 ? z.x + z.w - u : z.x + u) : z.x + q, py = hor ? z.y + q : z.y + z.h - u;
      x.globalAlpha = s2 * .9; x.fillStyle = '#FFFDF6'; x.beginPath(); x.arc(px, py, 1.8, 0, 7); x.fill(); x.strokeStyle = 'rgba(140,110,70,.35)'; x.lineWidth = .8; x.stroke(); x.globalAlpha = 1;
    }
  },
  hindernis(o){
    if (o.art === 'stikken') {
      // hoher Backwagen mit Blechen voller Brötchen
      const hh = SCHL_BODEN - o.y;
      bodenSchatten(o.x + o.w / 2 + 4, SCHL_BODEN, o.w * .6, 5, .35);
      for (let yy = o.y + 36; yy < SCHL_BODEN - 30; yy += 36) { for (let k = 0; k < 3; k++) brot('broetchen', o.x + 12 + k * 15, yy - 5, 13, 9, { schatten: false }); }
      for (let yy = o.y; yy < SCHL_BODEN - 30; yy += 36) { x.fillStyle = linear(0, yy, 0, yy + 5, [[0, '#EEF2F5'], [1, '#7E8994']]); rr(o.x, yy, o.w, 5, 2); x.fill(); }
      for (const lx of [o.x, o.x + o.w - 6]) { x.fillStyle = linear(lx, 0, lx + 6, 0, [[0, '#F0F3F6'], [.5, '#B5BEC7'], [1, '#6E7984']]); rr(lx, o.y - 2, 6, hh - 6, 2); x.fill(); }
      for (const lx of [o.x + 3, o.x + o.w - 3]) { x.fillStyle = '#2E2B29'; x.beginPath(); x.arc(lx, SCHL_BODEN - 5, 5, 0, 7); x.fill(); }
      return;
    }
    // hängendes Brett an Ketten mit Blechen
    x.strokeStyle = '#5B5450'; x.lineWidth = 2; x.setLineDash([3, 2]);
    for (const lx of [o.x + 7, o.x + o.w - 7]) { x.beginPath(); x.moveTo(lx, 16); x.lineTo(lx, o.y); x.stroke(); }
    x.setLineDash([]);
    for (let k = 0; k < 3; k++) { x.fillStyle = linear(0, o.y - 4 - k * 3, 0, o.y - k * 3, [[0, '#D9DFE4'], [1, '#7E8994']]); rr(o.x + 6 + k * 2, o.y - 3 - k * 3, o.w - 12 - k * 4, 3, 1); x.fill(); }
    holz(o.x, o.y, o.w, 9, 3);
  },
  schleuder(teil){
    const gx = SCHL_A.x;
    if (teil === 'hinten') {
      bodenSchatten(gx + 4, SCHL_BODEN, 30, 6, .4);
      // Ständer
      holz(gx - 22, SCHL_BODEN - 14, 44, 14, 4, '#8E5A2E', '#5E3A1C');
      x.lineCap = 'round';
      const ast = (x1, y1, x2, y2, br) => { x.strokeStyle = '#5E3A1C'; x.lineWidth = br + 2; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.strokeStyle = linear(x1 - br, 0, x1 + br, 0, [[0, '#C68A52'], [1, '#7C5128']]); x.lineWidth = br; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.strokeStyle = 'rgba(255,225,180,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(x1 - br * .25, y1); x.lineTo(x2 - br * .25, y2); x.stroke(); };
      ast(gx, SCHL_BODEN - 12, gx, SCHL_A.y + 40, 11);
      ast(gx, SCHL_A.y + 42, gx - 15, SCHL_A.y - 8, 9);
      x.fillStyle = '#7C5128'; x.beginPath(); x.arc(gx, SCHL_A.y + 40, 8, 0, 7); x.fill();
      // hinteres Band
      const k = this.bandPunkt();
      this.band(gx - 15, SCHL_A.y - 4, k.x, k.y);
    } else {
      const k = this.bandPunkt();
      x.lineCap = 'round';
      x.strokeStyle = '#5E3A1C'; x.lineWidth = 11; x.beginPath(); x.moveTo(gx, SCHL_A.y + 42); x.lineTo(gx + 15, SCHL_A.y - 8); x.stroke();
      x.strokeStyle = linear(gx, 0, gx + 15, 0, [[0, '#C68A52'], [1, '#8A5A2E']]); x.lineWidth = 9; x.beginPath(); x.moveTo(gx, SCHL_A.y + 42); x.lineTo(gx + 15, SCHL_A.y - 8); x.stroke();
      x.strokeStyle = 'rgba(255,225,180,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(gx - 2, SCHL_A.y + 40); x.lineTo(gx + 13, SCHL_A.y - 8); x.stroke();
      // Umwicklung an den Spitzen
      for (const [sx, sy] of [[gx - 15, SCHL_A.y - 4], [gx + 15, SCHL_A.y - 4]]) { x.fillStyle = '#6B2A1E'; rr(sx - 6, sy - 7, 12, 10, 3); x.fill(); x.strokeStyle = 'rgba(255,200,170,.35)'; x.lineWidth = 1; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(sx - 6, sy - 5 + i * 3); x.lineTo(sx + 6, sy - 4 + i * 3); x.stroke(); } }
      this.band(gx + 15, SCHL_A.y - 4, k.x, k.y);
      // Leder-Schlaufe
      if (this.ziehen || (!this.ball && this.kugeln > 0)) { x.fillStyle = '#5A2E18'; rr(k.x - 6, k.y - 3, 12, 7, 3); x.fill(); }
    }
  },
  bandPunkt(){
    const z = this.ziehen;
    if (z) return { x: SCHL_A.x + z.dx - 6, y: SCHL_A.y + z.dy + 2 };
    const s = this.schnapp || 0; // nach dem Schuss schwingt das Band nach
    return { x: SCHL_A.x + 8 + Math.sin(s * 18) * s * 14 - 6, y: SCHL_A.y + 2 };
  },
  band(x1, y1, x2, y2){
    const dehn = this.ziehen ? Math.hypot(this.ziehen.dx, this.ziehen.dy) / SCHL_MAX : 0, dk = 6.4 - dehn * 2.6; x.lineCap = 'round'; x.strokeStyle = '#5A150D'; x.lineWidth = dk + 1.6; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.strokeStyle = dehn > .92 ? '#E0452E' : '#B5382A'; x.lineWidth = dk; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
    x.strokeStyle = 'rgba(255,150,120,.45)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(x1, y1 - 1); x.lineTo(x2, y2 - 1); x.stroke();
  },
  // ── Zeichnen ──
  ball_(b, a, zeit){
    const px = lerp(b.px ?? b.x, b.x, a), py = lerp(b.py ?? b.y, b.y, a), v = Math.hypot(b.vx, b.vy), st = b.getroffen ? 0 : Math.min(.24, v / 2800);
    let sx = 1 + st, sy = 1 - st * .8, rot = b.getroffen ? b.a : Math.atan2(b.vy, b.vx); if (!b.getroffen && Math.abs(rot) > Math.PI / 2 && b.sorte !== 'b') { rot += Math.PI; }
    if (b.kurve > 0) rot = zeit * -16;
    if (b.quetsch > 0 && b.qN) { const q = b.quetsch * .3; sx = 1 - q; sy = 1 + q * .7; }
    if (b.auf) { x.fillStyle = radial(px, py, b.r * .6, b.r * 1.5, [[0, 'rgba(255,250,235,.55)'], [1, 'rgba(255,250,235,0)']]); x.beginPath(); x.arc(px, py, b.r * 1.5, 0, 7); x.fill(); }
    if (b.turbo > 0) { x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = linear(-46, 0, 0, 0, [[0, 'rgba(255,180,60,0)'], [1, 'rgba(255,205,100,.75)']]); x.beginPath(); x.moveTo(-50, 0); x.lineTo(-6, -8); x.lineTo(-6, 8); x.fill(); x.restore(); }
    if (b.magnet) { x.strokeStyle = 'rgba(224,69,46,.7)'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, b.r + 4 + Math.sin(zeit * 9) * 2, 0, 7); x.stroke(); }
    if (this.drei) Object.assign(b, { d3x: px, d3y: py, d3r: rot, d3sx: sx, d3sy: sy }); else schl_teigMalen(b.sorte, px, py, { r: b.r, rot, sx, sy, mund: b.getroffen ? 0 : 1, wach: b.quetsch > .4 ? .2 : 1, schwer: b.schwer });
    // Zeichen: Hier kann man tippen
    if (b === this.ball && b.kann && !b.getroffen && ((this.gesehen || (this.gesehen = schl_lesen(SCHL_GESEHEN_KEY)))[b.sorte] || 0) < 4 && b.t > .12) { const p = (zeit * 2) % 1; x.strokeStyle = `rgba(255,214,90,${1 - p})`; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 13 + p * 12, 0, 7); x.stroke(); const tx = klemm(px, 40, 320), ty = Math.max(76, py - 34); x.fillStyle = 'rgba(43,23,10,.82)'; rr(tx - 33, ty - 12, 66, 24, 12); x.fill(); text('Tippen!', tx, ty + .5, { gr: 13.5, farbe: '#FFE08A', schat: false }); }
  },
  /** Seile hinter den Sachen */
  malSeil(b){ x.strokeStyle = '#5E3A1C'; x.lineWidth = 3; x.beginPath(); x.moveTo(b.x, 14); x.lineTo(b.x, b.y - b.hh); x.stroke(); x.strokeStyle = '#D9B27A'; x.lineWidth = 1.6; x.setLineDash([3, 2]); x.beginPath(); x.moveTo(b.x, 14); x.lineTo(b.x, b.y - b.hh); x.stroke(); x.setLineDash([]); x.strokeStyle = '#8A5A2C'; x.lineWidth = 2; x.beginPath(); x.moveTo(b.x - b.hw + 2, b.y - b.hh + 1); x.lineTo(b.x, b.y - b.hh - 8); x.lineTo(b.x + b.hw - 2, b.y - b.hh + 1); x.stroke(); },
  malKissen(k){
    bodenSchatten(k.x + k.w / 2, k.y + k.h + 1, k.w * .6, 4, .35); x.strokeStyle = '#7E8994'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(k.x + 6 + (k.w - 12) * i / 8, k.y + 5 + (i % 2) * (k.h - 6)); x.stroke();
    x.fillStyle = linear(0, k.y - 2, 0, k.y + 7, [[0, '#F0795E'], [1, '#B93A26']]); rr(k.x, k.y - 1, k.w, 8, 4); x.fill(); x.strokeStyle = '#7A2318'; x.lineWidth = 1; x.stroke(); x.fillStyle = 'rgba(255,255,255,.55)'; rr(k.x + 5, k.y + .4, k.w - 10, 1.8, 1); x.fill();
  },
  malMaus(b, a, zeit){
    let angst = 0, blick = 0; for (const q of this.welt.baelle()) if (Math.hypot(q.x - b.x, q.y - b.y) < 130) { angst = 1; blick = klemm((q.y - b.y) / 60, -1, 1); }
    if (b.wach && Math.hypot(b.vx, b.vy) > 40) angst = 1;
    b.au = Math.max(0, (b.au || 0) - 1 / 60); const px = lerp(b.px ?? b.x, b.x, b.wach ? a : 1), py = lerp(b.py ?? b.y, b.y, b.wach ? a : 1), chef = b.sorte === 'chef';
    if (this.drei) Object.assign(b, { d3x: px, d3y: py, angst }); else schl_mausMalen(px, py, { s: chef ? 2 : 1, sorte: b.sorte, zeit, angst, blick, au: b.au, lacht: this.zustand === 'aus', topf: !b.ohneTopf });
    if (chef) { const w = 54, p = klemm(b.hp / b.hpMax, 0, 1), by = py + 28; b.zeigHp = lerp(b.zeigHp ?? 1, p, .1); x.fillStyle = 'rgba(43,23,10,.85)'; rr(px - w / 2 - 2, by - 2, w + 4, 10, 5); x.fill(); x.fillStyle = '#FFE08A'; rr(px - w / 2, by, Math.max(4, w * b.zeigHp), 6, 3); x.fill(); x.fillStyle = p > .5 ? '#4DB35E' : p > .25 ? '#F0A92E' : '#E0452E'; rr(px - w / 2, by, Math.max(4, w * p), 6, 3); x.fill(); }
  },
  malSpur(){
    const s = this.spur && this.fliegt() ? this.spur : this.spurAlt; if (!s) return; const a = s === this.spurAlt ? .62 : .8;
    s.forEach((p, i) => { if (p[2]) { x.strokeStyle = `rgba(255,214,90,${a})`; x.lineWidth = 2.4; x.beginPath(); x.arc(p[0], p[1], 6, 0, 7); x.stroke(); return; } if (i % 2) return; x.fillStyle = `rgba(75,42,20,${a * .5})`; x.beginPath(); x.arc(p[0], p[1], 2.9, 0, 7); x.fill(); x.fillStyle = `rgba(255,252,244,${a})`; x.beginPath(); x.arc(p[0], p[1], 2, 0, 7); x.fill(); });
  },
  malBrett(zeit){
    const l = this.brettListe(), n = Math.min(6, l.length), w = Math.max(60, n * 31 + 18);
    x.fillStyle = 'rgba(30,15,5,.3)'; rr(8, 451, w + 2, 26, 9); x.fill(); holz(6, 447, w, 27, 8, '#D6A264', '#9A6634'); x.strokeStyle = 'rgba(70,38,12,.55)'; x.lineWidth = 1.2; rr(6, 447, w, 27, 8); x.stroke();
    if (!n) { text('leer', 6 + w / 2, 461, { gr: 11, farbe: '#5E381A', schat: false }); return; }
    for (let i = 0; i < n; i++) { const px = this.brettX(i), hu = Math.max(0, Math.sin(zeit * 2.4 - i * .7)) * 1.2; x.fillStyle = 'rgba(60,30,8,.3)'; x.beginPath(); x.ellipse(px, 469, 9, 2.4, 0, 0, 7); x.fill(); schl_teigMalen(l[i], px, 460 - hu, { r: l[i] === 'b' ? 8 : 9.5, wach: Math.sin(zeit * 1.3 + i * 2) > .97 ? .15 : 1 }); }
    if (l.length > 6) { x.fillStyle = F.braun; x.beginPath(); x.arc(6 + w, 449, 9, 0, 7); x.fill(); text('+' + (l.length - 6), 6 + w, 449.5, { gr: 10.5, farbe: '#FFE08A', schat: false }); }
  },
  malTeigi(zeit){
    const T = this.teigi || { t: 9 }; let y = 0, sq = 1 + Math.sin(zeit * 2.4) * .02, rot = 0;
    if (T.art === 'jubel' && T.t < 1.1) { y = -Math.abs(Math.sin(T.t * 8.5)) * 15 * (1 - T.t / 1.1); sq = 1 - Math.sin(T.t * 17) * .07; rot = Math.sin(T.t * 12) * .1; }
    else if (T.art === 'schuss' && T.t < .5) { sq = 1 + Math.sin(T.t * 20) * .12 * (1 - T.t * 2); rot = .12 * (1 - T.t * 2); }
    else if (T.art === 'traurig' && T.t < 1.3) { sq = 1.1; rot = -.07 * Math.sin(T.t * 9) * (1 - T.t / 1.3); }
    const zi = this.ziehen ? Math.hypot(this.ziehen.dx, this.ziehen.dy) / SCHL_MAX : 0; teigi(26, SCHL_BODEN + y + 1, 50, { squash: sq + zi * .1, rot: rot - zi * .1 });
  },
  malHinweis(zeit){
    const h = this.hinweisNeu; if (!h) return; const a = klemm(Math.min((4.2 - h.z2) / .3, h.z2 / .4), 0, 1), dy = (1 - ease.aus(a)) * -14;
    x.save(); x.globalAlpha = a; x.translate(180, 134 + dy); x.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif'; const w1 = x.measureText(h.t).width; x.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif'; const w = Math.min(330, Math.max(w1, x.measureText(h.z).width) + 74);
    x.fillStyle = 'rgba(30,15,5,.3)'; rr(-w / 2, -21, w, 48, 16); x.fill(); x.fillStyle = linear(0, -24, 0, 24, [[0, '#FFFBF2'], [1, '#FFEBC0']]); rr(-w / 2, -24, w, 48, 16); x.fill(); x.strokeStyle = F.gold; x.lineWidth = 2; x.stroke();
    x.save(); x.translate(-w / 2 + 28, 0); const s = h.sym;
    if (SCHL_TEIG[s]) schl_teigMalen(s, 0, 0, { r: 13 + Math.sin(zeit * 5) }); else if (s === 'maus' || s === 'topf') schl_mausMalen(2, s === 'topf' ? 6 : 3, { s: 1.15, sorte: s, zeit }); else if (s === 'chef') schl_mausMalen(2, 6, { s: 1.25, sorte: s, zeit, brotDa: false });
    else if (s === 'brett') { schl_teigMalen('n', -7, 3, { r: 8 }); schl_teigMalen('k', 9, -3, { r: 9 }); } else if (s === 'sack') x.drawImage(schl_blockBild('sack', 26, 30, 0, 0), -16, -18, 32, 36); else if (s === 'seil') { x.strokeStyle = '#8A5A2C'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -22); x.lineTo(0, -8); x.stroke(); x.drawImage(schl_blockBild('kiste', 28, 26, 0, 0), -14, -8, 28, 26); } else schl_symbol('wind');
    x.restore(); text(h.t, -w / 2 + 56, -8, { gr: 14, farbe: F.braun, ausr: 'left', schat: false }); text(h.z, -w / 2 + 56, 10, { gr: 12, farbe: '#6B5640', art: '700', ausr: 'left', schat: false }); x.restore();
  },
  malen(zeit){
    if (!this.lv) return; const a = klemm((this.acc || 0) / SCHL_DT, 0, 1), w = this.welt;
    x.save();
    if (this.kam && !ohneBewegung) { const t = this.kam.t, s = 1 + .16 * (t < .25 ? ease.aus(t / .25) : t < .9 ? 1 : Math.max(0, 1 - (t - .9) / .5)); x.translate(this.kam.x, this.kam.y); x.scale(s, s); x.translate(-this.kam.x, -this.kam.y); }
    const flach = !this.drei; if (flach) { x.drawImage(schl_hg(this.kap), 0, 0, W, H);
    if (this.kap === 0) { lampe(170, 16, 120, .16); x.strokeStyle = '#3A2A1C'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(170, 16); x.lineTo(170, 34); x.stroke(); x.fillStyle = linear(150, 0, 190, 0, [[0, '#3E4A3A'], [.4, '#6E7F66'], [1, '#2E382B']]); x.beginPath(); x.moveTo(160, 34); x.lineTo(180, 34); x.lineTo(192, 48); x.lineTo(148, 48); x.closePath(); x.fill(); brot('brezel', 62, 224, 40, 28, { schatten: false }); }
    if (this.kap === 3) { x.fillStyle = `rgba(255,150,50,${.07 + Math.sin(zeit * 7) * .02 + Math.sin(zeit * 11.3) * .02})`; x.beginPath(); x.ellipse(262, 216, 78, 62, 0, 0, 7); x.fill(); }
    }
    const ein = ease.aus(this.einflug ?? 1);
    x.save(); x.globalAlpha = ein; x.translate(0, (1 - ein) * -36);
    if (flach) { for (const o of this.lv.hindernisse) this.hindernis(o);
    for (const l of this.lv.luefter) this.luefter(l, zeit);
    for (const p of this.lv.plattformen) this.plattform(p);
    for (const k of this.lv.kissen) this.malKissen(k);
    for (const b of w.koerper) if (b.haengt) this.malSeil(b);
    for (const b of w.koerper) if (b.art === 'block' && b.y + b.ey > SCHL_BODEN - 3) { x.fillStyle = 'rgba(30,15,5,.22)'; x.beginPath(); x.ellipse(b.x + 3, SCHL_BODEN + 1, b.ex + 5, 3.4, 0, 0, 7); x.fill(); }
    for (const b of w.koerper) if (b.art === 'block') schl_blockMalen(b, b.wach ? a : 1);
    }
    for (const f of this.lv.formen) if (!f.wippe) this.form(f, zeit);
    for (const p of this.lv.plattformen) if (p.art === 'wippe') this.wippe(p, zeit);
    for (const b of w.koerper) if (b.art === 'maus') this.malMaus(b, a, zeit);
    for (const l of this.lv.luefter) this.wind(l, zeit);
    x.restore();
    if (flach) for (const m of this.flucht) schl_mausMalen(m.x, m.y, { s: m.s, sorte: m.sorte === 'topf' ? 'maus' : m.sorte, zeit, angst: 1, lauf: m.boden ? m.t : 0, rot: m.rot, brotDa: false });
    if (flach) for (const f of this.flieger) { x.globalAlpha = klemm((2.2 - f.t) / .5, 0, 1); if (f.typ === 'span') { x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.fillStyle = f.f; x.beginPath(); if (f.mat === 'glas') { x.moveTo(-f.w / 2, f.h / 2); x.lineTo(f.w / 2, f.h * .3); x.lineTo(-f.w * .1, -f.h / 2); } else x.rect(-f.w / 2, -f.h / 2, f.w, f.h); x.fill(); x.strokeStyle = 'rgba(40,20,5,.35)'; x.lineWidth = .8; x.stroke(); x.restore(); } else if (f.typ === 'topf') { x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.fillStyle = linear(-10, 0, 10, 0, [[0, '#F0F4F7'], [1, '#69747F']]); x.beginPath(); x.moveTo(-9, 5); x.lineTo(-7.6, -5); x.lineTo(7.6, -5); x.lineTo(9, 5); x.closePath(); x.fill(); x.strokeStyle = '#46505A'; x.lineWidth = 1; x.stroke(); x.restore(); } else brot('broetchen', f.x, f.y, 13, 9, { schatten: false, rot: f.rot }); x.globalAlpha = 1; }
    for (const r of this.ringe) { const t = r.t / .45; x.strokeStyle = `rgba(${r.f},${(1 - t) * .9})`; x.lineWidth = 7 * (1 - t) + 1; x.beginPath(); x.arc(r.x, r.y, r.r * ease.aus(t), 0, 7); x.stroke(); }
    if (this.gold) this.goldForm(this.gold, zeit);
    this.powerMalen(zeit); if (flach) this.malTeigi(zeit);
    if (this.zustand === 'spiel') this.malSpur();
    if (flach) this.schleuder('hinten');
    const z = this.ziehen, s0 = this.schlange[0];
    if (z) {
      const k = { x: SCHL_A.x + z.dx, y: SCHL_A.y + z.dy }, st = Math.hypot(z.dx, z.dy) / SCHL_MAX, zit = st > .9 && !ohneBewegung ? Math.sin(zeit * 60) * .7 : 0;
      if (st > .22) {
        const b = { x: k.x, y: k.y, vx: -z.dx * SCHL_K, vy: -z.dy * SCHL_K }, nP = (this.gemuetlich ? 34 : this.meister ? 7 : 15) + this.verb.ziel * 9;
        for (let i = 1; i <= nP; i++) { for (let s = 0; s < 4; s++) { b.vy += SCHL_G / 120; b.x += b.vx / 120; b.y += b.vy / 120; } if (i < 2 || b.y > SCHL_BODEN) continue; const al = 1 - i / (nP + 1), r = Math.max(1.6, 4.4 - i * (2.6 / nP)); x.fillStyle = `rgba(75,42,20,${.6 * al})`; x.beginPath(); x.arc(b.x, b.y, r + 1.3, 0, 7); x.fill(); x.fillStyle = `rgba(255,251,242,${.95 * al + .05})`; x.beginPath(); x.arc(b.x, b.y, r, 0, 7); x.fill(); }
      }
      if (flach) schl_teigMalen(s0, k.x + zit, k.y, { r: SCHL_TEIG[s0].r, sx: 1 + st * .14, sy: 1 - st * .1, rot: Math.atan2(-z.dy, -z.dx), wach: 1 - st * .45, schwer: this.naechsterSchuss === 'schwer' });
      // Kraft-Anzeige
      const kf = st > .92 ? '#E0452E' : st > .6 ? '#F0A92E' : '#4DB35E'; x.strokeStyle = 'rgba(43,23,10,.45)'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(k.x, k.y, 18, Math.PI * .75, Math.PI * 1.25); x.stroke(); x.strokeStyle = kf; x.lineWidth = 3.4; x.beginPath(); x.arc(k.x, k.y, 18, Math.PI * .75, Math.PI * (.75 + .5 * st)); x.stroke();
    } else if (!this.fliegt() && s0 && this.zustand === 'spiel') {
      const l = ease.feder(this.laden ?? 1), atem = Math.sin(zeit * 3) * .03; if (flach) schl_teigMalen(s0, SCHL_A.x, SCHL_A.y + (1 - l) * 18, { r: SCHL_TEIG[s0].r, sx: (1 + atem) * l, sy: (1 - atem) * l, schwer: this.naechsterSchuss === 'schwer', wach: Math.sin(zeit * 1.1) > .985 ? .15 : 1 });
      if (this.naechsterSchuss && this.naechsterSchuss !== 'extra') { x.save(); x.translate(SCHL_A.x + 20, SCHL_A.y - 18); x.fillStyle = 'rgba(43,23,10,.85)'; x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 1.8; x.stroke(); x.scale(.46, .46); schl_symbol(this.naechsterSchuss); x.restore(); }
    }
    if (flach) this.schleuder('vorne');
    for (const b of w.baelle()) this.ball_(b, a, zeit);
    x.restore();
    this.malBrett(zeit);
    if (this.nameZeigen) { const q = this.nameZeigen, T = SCHL_TEIG[q.s]; x.globalAlpha = klemm(q.z / .3, 0, 1); x.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif'; const tx = `${T.n}: ${T.z.replace('Tippen: ', '')}`, bw = x.measureText(tx).width + 22; x.fillStyle = 'rgba(43,23,10,.86)'; rr(6, 414, bw, 26, 13); x.fill(); text(tx, 6 + bw / 2, 427.5, { gr: 12.5, farbe: '#FFE9B0', schat: false }); x.globalAlpha = 1; }
    // Anleitung beim ersten Schuss
    if (this.level === 1 && this.geschossen === 0 && !z && this.zustand === 'spiel' && this.einflug >= 1) {
      const t = (zeit % 1.8) / 1.8, e = ease.aus(Math.min(1, t / .6)), hx = SCHL_A.x - e * 52, hy = SCHL_A.y + e * 30;
      x.globalAlpha = t > .8 ? (1 - t) / .2 : 1; x.strokeStyle = 'rgba(255,251,242,.95)'; x.lineWidth = 2.4; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(SCHL_A.x, SCHL_A.y); x.lineTo(hx, hy); x.stroke(); x.setLineDash([]); x.fillStyle = '#FFFBF2'; x.strokeStyle = F.braun; x.lineWidth = 2; x.beginPath(); x.arc(hx, hy, 9, 0, 7); x.fill(); x.stroke(); x.globalAlpha = 1;
      x.fillStyle = 'rgba(43,23,10,.78)'; rr(8, 290, 152, 30, 15); x.fill(); text('Nach hinten ziehen', 84, 305.5, { gr: 13.5, farbe: '#FFF1C2', schat: false });
    }
    vignette(.2);
    if (this.zustand !== 'auswahl' && this.zustand !== 'ende') { this.malKnopf(); this.malZiele(zeit); }
    if (this.zustand === 'spiel' && this.einflug < 1 && this.level > 0) {
      const al = Math.sin(this.einflug * Math.PI), neuKap = (this.level - 1) % SCHL_PRO_KAPITEL === 0, n = schl_kapitelName(schl_kapitelVon(this.level)); x.globalAlpha = al; x.fillStyle = 'rgba(43,23,10,.78)'; rr(76, 186, 208, neuKap ? 66 : 44, 22); x.fill();
      text(neuKap ? n : `Level ${this.level}`, 180, neuKap ? 208 : 208.5, { gr: 21, farbe: '#FFE08A', schrift: 'Fraunces', schat: false }); if (neuKap) text(`Level ${this.level}`, 180, 234, { gr: 13, farbe: '#FFF6E4', schat: false }); x.globalAlpha = 1;
    }
    if (this.zustand === 'spiel') this.malHinweis(zeit);
    if (this.zustand === 'aus') { const t = klemm(this.uhr / .3, 0, 1); x.globalAlpha = t; x.fillStyle = 'rgba(43,23,10,.84)'; rr(50, 168, 260, 74, 24); x.fill(); text(this.versuche > 0 ? 'Fast! Noch ein Versuch' : 'Kein Teig mehr', 180, 193, { gr: 20, farbe: '#FFE08A', schrift: 'Fraunces', schat: false }); text(this.versuche > 0 ? 'Das Level beginnt von vorn' : 'Die Mäuse freuen sich', 180, 220, { gr: 13, farbe: '#FFF6E4', schat: false }); x.globalAlpha = 1; }
    if (this.zustand === 'fertig') this.malFertig();
    if (this.zustand !== 'auswahl') this.verbMalen();
    if (this.zustand === 'karten') this.kartenMalen(zeit);
    if (this.zustand === 'auswahl') this.malAuswahl(zeit);
  },
  malFertig(){
    const t = this.uhr - .25; if (t < 0) return; const sk = t < .4 ? ease.feder(t / .4) : 1;
    x.save(); x.translate(180, 196); x.scale(sk, sk); schatten(16, 6); x.fillStyle = linear(0, -70, 0, 74, [[0, '#FFFBF2'], [1, '#FFEBC0']]); rr(-128, -72, 256, 148, 24); x.fill(); ohneSchatten(); x.strokeStyle = F.gold; x.lineWidth = 3; x.stroke();
    text(['', 'Geschafft!', 'Sehr gut!', 'Meisterhaft!'][this.levelSterne], 0, -48, { gr: 22, farbe: F.braun, schrift: 'Fraunces' });
    for (let i = 0; i < 3; i++) { const st = klemm((t - .3 - i * .22) / .3, 0, 1), an = i < this.levelSterne && st > 0, s = an ? ease.feder(st) : 1; x.save(); x.translate((i - 1) * 54, -6 - (i === 1 ? 6 : 0)); x.scale(s, s); this.malStern(0, 0, 21, an); if (an) { x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-5, -6, 5, 2.6, -.6, 0, 7); x.fill(); } x.restore(); }
    text(`${this.endPunkte} Punkte in diesem Level`, 0, 33, { gr: 13.5, farbe: F.braun, schat: false });
    const fehlt = this.levelSterne < 3 ? this.grenzen[this.levelSterne] - (this.endPunkte - this.restZahl * (this.restWert() - 10)) : 0;
    text(fehlt > 0 ? `Noch ${fehlt} bis zum nächsten Stern` : this.restZahl ? `${this.restZahl} ${this.restZahl === 1 ? 'Teig' : 'Teige'} übrig: +${this.restZahl * this.restWert()}` : 'Alle Sterne geholt', 0, 54, { gr: 12, farbe: F.goldDunkel, schat: false }); x.restore();
  },
  verbMalen(){
    const liste = Object.keys(SCHL_VERB).filter((k) => this.verb && this.verb[k]); if (!liste.length) return; const ab = Math.min(28, 170 / liste.length);
    liste.forEach((k, i) => { const bx = W - 20 - i * ab, by = 461; x.fillStyle = 'rgba(43,23,10,.82)'; x.beginPath(); x.arc(bx, by, 12.5, 0, 7); x.fill(); x.save(); x.translate(bx, by); x.scale(.48, .48); schl_symbol(k); x.restore(); if (this.verb[k] > 1) { x.fillStyle = '#FFC72C'; x.beginPath(); x.arc(bx + 8, by - 9, 6.5, 0, 7); x.fill(); text(String(this.verb[k]), bx + 8, by - 8.5, { gr: 10.5, farbe: F.braun, schat: false }); } });
  },
};
