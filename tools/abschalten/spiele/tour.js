// ═══ Lieferwagen-Tour (Version 298 neu): von hinten durch die Stadt, drei Spuren, springen, ducken, über Laster fahren ═══
// Zeichnungen der Welt stehen in tour-welt.js. Alle Dinge stehen mit z auf der Strecke; this.weg ist, wie weit der Wagen ist.
const TOUR_Y = 384;            // ungefähre Höhe des Wagens auf dem Bildschirm (Texte, Teilchen)
const TOUR_G = 2250;           // Schwerkraft
const TOUR_SPRUNG = 640;       // Tempo beim Absprung (gut 90 hoch)
const TOUR_VERB = {
  herz: { n: 'Ersatzreifen', z: ['+1 Herz,', 'gleich voll'], max: 2, sym: () => SYM.herz() },
  kombi: { n: 'Große Kombi', z: ['Kombi bis x8', 'statt x5'], max: 1, sym: () => SYM.stern() },
  reifen: { n: 'Winterreifen', z: ['Pfützen machen', 'nicht rutschig'], max: 1, sym: () => SYM.welle() },
  kisten: { n: 'Volle Kisten', z: ['+10 Punkte', 'pro Brot-Kiste'], max: 2, sym: () => SYM.kiste() },
  glueck: { n: 'Glücksfahrt', z: ['Powerups kommen', 'öfter'], max: 2, sym: () => SYM.blitz() },
  magnet: { n: 'Starker Magnet', z: ['Magnet hält', 'doppelt so lange'], max: 1, sym: () => SYM.magnet() },
  flug: { n: 'Voller Tank', z: ['Flug und Federn', 'halten länger'], max: 1, sym: () => tour_symFlug() },
};
function tour_symFlug(){ x.fillStyle = '#FFE08A'; x.strokeStyle = '#FFF6D8'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -15); x.quadraticCurveTo(8, -6, 5, 6); x.lineTo(-5, 6); x.quadraticCurveTo(-8, -6, 0, -15); x.fill(); x.stroke(); x.fillStyle = '#E0574A'; x.beginPath(); x.moveTo(-5, 0); x.lineTo(-11, 9); x.lineTo(-4, 6); x.moveTo(5, 0); x.lineTo(11, 9); x.lineTo(4, 6); x.fill(); x.fillStyle = '#FF9A2E'; x.beginPath(); x.moveTo(-3.5, 8); x.lineTo(0, 17); x.lineTo(3.5, 8); x.fill(); }
function tour_symFeder(){ x.strokeStyle = '#FFE08A'; x.lineWidth = 3; x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(k % 2 ? 8 : -8, 11 - k * 3.4); x.stroke(); x.strokeStyle = '#FFFFFF'; x.beginPath(); x.moveTo(-10, -12); x.lineTo(10, -12); x.moveTo(-10, 14); x.lineTo(10, 14); x.stroke(); }
const TOUR_POWER = {
  magnet: { k: 'Magnet', sym: () => SYM.magnet(), farbe: '#E0574A' }, schild: { k: 'Schutzschild', sym: () => SYM.schild(), farbe: '#58B4FF' }, zeitlupe: { k: 'Zeitlupe', sym: () => SYM.uhr(), farbe: '#B79BE8' },
  flug: { k: 'Raketen-Flug', sym: () => tour_symFlug(), farbe: '#FF9A2E' }, feder: { k: 'Sprungfedern', sym: () => tour_symFeder(), farbe: '#7DBE6E' }, doppel: { k: 'Doppelte Punkte', sym: () => SYM.stern(), farbe: '#FFC72C' },
};
// Kleine Aufträge: jeder geschaffte macht den Körner-Faktor um 1 größer (bis x5)
const TOUR_AUFTRAEGE = [
  { stat: 'koerner', n: 40, text: 'Sammle 40 Körner', ab: 0 }, { stat: 'sprung', n: 3, text: 'Springe über 3 Hindernisse', ab: 0 }, { stat: 'kisten', n: 5, text: 'Sammle 5 Brot-Kisten', ab: 0 },
  { stat: 'duck', n: 3, text: 'Ducke dich 3-mal durch', ab: 14 }, { stat: 'dach', n: 2, text: 'Fahre über 2 Laster', ab: 14 }, { stat: 'knapp', n: 3, text: 'Weiche 3-mal knapp aus', ab: 20 }, { stat: 'koerner', n: 90, text: 'Sammle 90 Körner', ab: 40 },
];
const tour_wx = (s) => (s - 1) * TOUR_BAHN;

SPIELE.tour = {
  textKlein: .72, // Texte über der Bahn klein halten, damit man sieht, was kommt (Version 304)
  zielY: 58,
  key: 'tour', name: 'Lieferwagen-Tour', kurz: 'Fahren', medaillen: [800, 2000, 4000],
  anleitung: 'Wische zur Seite für die Spur, nach oben zum Springen, nach unten zum Ducken. Sammle Körner und Brot-Kisten und beliefere die Filialen.',
  meisterText: 'Gleich schnell und voll, nur 2 Herzen, kein Schutzschild. Eigener Meister-Rekord.',
  dauerText(){ const st = erfStufe('tour', 3, 2, 20); return `Dein Wagen: Stufe ${st} von 20. ${st > 1 ? `Kisten zählen +${(st - 1) * 2}, der Magnet hält länger.` : 'Beliefere Filialen, dann wird er besser.'} Zählt nicht für den Rekord.`; },
  startKnopf: ['Garage', () => tour_garageZeigen()],
  bilder(){
    const gk = tour_garage(); if (this.bild && this.bild.wagenKey !== gk.w + gk.l) Object.assign(this.bild, tour_wagenBilder());
    if (this.bild) return this.bild;
    this.bild = tour_alleBilder();
    if (document.fonts && !this.schriftDa) { this.schriftDa = true; document.fonts.ready.then(() => { this.bild = null; }); }
    return this.bild;
  },
  start(){
    this.spur = 1; this.xs = 0; this.vx = 0; this.y = 0; this.vy = 0; this.boden = 0; this.amBoden = true; this.duck = 0; this.federn = 0; this.stauch = 0;
    this.dinge = []; this.weg = 0; this.meister = !GEMUETLICH && !!MEISTER; this.tempo = this.meister ? 420 : 260; this.fahrzeit = 0; this.zeit = 0; this.kurve = 0;
    this.leben = this.maxLeben = this.meister ? 2 : 3; this.kisten = 0; this.kombi = 0; this.koerner = 0; this.filialen = 0; this.bonus = 0; this.schutz = 0; this.rutsch = 0; this.tauben = 0;
    this.modus = 'fahrt'; this.aus = 0; this.endeGerufen = false; this.szene = 9; this.fliegen = []; this.wackelRot = 0; this.tipp = null;
    this.gemuetlich = typeof GEMUETLICH !== 'undefined' && GEMUETLICH;
    const mo = new Date().getMonth(); this.winter = mo >= 10 || mo <= 1; this.himmel = this.stimmungZiel(0); this.nieder = 0; this.wetterHinweis = null;
    this.ziel = 5200; this.zielAlt = -9e9; this.abschnittStart = 0; this.orte = [{ ab: -9e9, ort: 'altstadt' }, { ab: this.ziel + 250, ort: TOUR_ORTE[1] }];
    // Bauplan: pfad = Spur, auf der es immer weitergeht; belegt = bis wohin dort ein langer Laster steht; leer = hier darf nichts stehen (fahrender Verkehr kommt durch)
    this.bauZ = 1500; this.pfad = 1; this.belegt = [0, 0, 0]; this.leer = [0, 0, 0]; this.reihe = 0; this.buchstabe = 0;
    this.goldPaket = null; this.goldZeit = zufall(15, 42); this.folge = 0; this.abschnittUnfall = false; this.letzteFrage = 0; this.karteFaellig = 0;
    this.letztePower = 0; this.buchstabeDa = false; this.rempler = 0; this.vonSpur = undefined; this.sprungWunsch = 0; this.verb = {}; this.magnet = 0; this.schild = 0; this.zeitlupe = 0; this.flug = 0; this.feder = 0; this.doppel = 0; this.powerMax = {};
    this.st = { koerner: 0, sprung: 0, kisten: 0, duck: 0, dach: 0, knapp: 0 }; this.faktor = 1; this.auftrag = null; this.auftragIn = 4; this.letzterAuftrag = '';
    this.adr = null; this.eier = 0; this.gabel = null; this.route = null; this.wagenStufe = this.gemuetlich ? erfStufe('tour', 3, 2, 20) : 1; this.meldung = null;
    this.tipps = {}; this.hinweis = { t: 'Wische links oder rechts', art: 'quer', z: 3.4 };
    Object.assign(TOUR_CAM, { x: 0, lift: 0, bogen: 0, huegel: 1.4 });
  },
  aktuellePunkte(){ return this.punkte(); },
  punkte(){ return Math.round((this.weg || 0) / 105) + (this.filialen || 0) * 150 + Math.floor(this.bonus || 0); },
  plus(n){ const p = n * (this.doppel > 0 ? 2 : 1); this.bonus += p; return p; },
  ortBei(d){ const o = this.orte; if (!o) return 'altstadt'; for (let i = o.length - 1; i > 0; i--) if (d >= o[i].ab) return o[i].ort; return o[0].ort; },
  /** Tageszeit und Wetter je Abschnitt: Morgen, Tag, Tag mit Regen (Winter: Schnee), Abend, Abend mit Regen/Schnee */
  stimmungZiel(n){ const i = n % 5, nass = i === 2 || i === 4; return { morgen: i === 0 ? 1 : 0, dunkel: i >= 3 ? 1 : 0, regen: nass && !this.winter ? 1 : 0, schnee: nass && this.winter ? 1 : 0 }; },
  zielTempo(){ if (this.gemuetlich) return 390; if (this.meister) return Math.min(1300, 760 + Math.min(this.fahrzeit, 100) * 5 + this.filialen * 26); return Math.min(1180, 480 + Math.min(this.fahrzeit, 100) * 6 + this.filialen * 26); },
  /** Was unterwegs doppelt zählt: auf der Abkürzung */
  aufRoute(z = this.weg){ return this.route && z >= this.route.von && z < this.route.bis ? this.route.art : ''; },
  sagen(t, gut = true){ this.meldung = { t, gut, z: 1.8 }; },
  rest(){ return this.ziel - this.weg; },
  tiefe(){ return this.spur; },

  // ── Bedienung ──
  wechsel(r){ if (this.modus !== 'fahrt') return; const n = klemm(this.spur + r, 0, 2); if (n === this.spur) { this.vx += r * 160; return; } this.vonSpur = this.spur; this.spur = n; if (this.hinweis && this.hinweis.art === 'quer') this.hinweis.z = Math.min(this.hinweis.z, .4); brumm(8); },
  springen(){
    if (this.modus !== 'fahrt' || this.flug > 0) return;
    if (!this.amBoden) { this.sprungWunsch = .16; return; }
    this.vy = TOUR_SPRUNG * (this.feder > 0 ? 1.42 : 1); this.amBoden = false; this.duck = 0; this.stauch = .25; brumm(12);
    mehlWolke(180 + (this.xs - TOUR_CAM.x), TOUR_Y + 6, 4); if (this.hinweis && this.hinweis.art === 'hoch') this.hinweis.z = Math.min(this.hinweis.z, .4);
  },
  ducken(){ if (this.modus !== 'fahrt' || this.flug > 0) return; if (!this.amBoden) this.vy = Math.min(this.vy, -900); this.duck = .72; brumm(8); if (this.hinweis && this.hinweis.art === 'runter') this.hinweis.z = Math.min(this.hinweis.z, .4); },
  runter(p){ this.tipp = { x: p.x, y: p.y, fertig: false, t: this.zeit || 0 }; },
  zieh(p){
    const t = this.tipp; if (!t) return; const dx = p.x - t.x, dy = p.y - t.y;
    if (t.fertig || Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    // nach einem Wisch gleich weiterwischen können, ohne den Finger zu heben
    if (Math.abs(dx) > Math.abs(dy)) this.wechsel(Math.sign(dx)); else if (dy < 0) this.springen(); else this.ducken();
    t.fertig = true;
  },
  hoch(p){
    const t = this.tipp; this.tipp = null; if (!t || t.fertig) return;
    // Tippen geht auch: neben den Wagen = Spur, auf den Wagen = springen, ganz unten = ducken
    const wx = 180 + (this.xs - TOUR_CAM.x); if (t.x < wx - 44) this.wechsel(-1); else if (t.x > wx + 44) this.wechsel(1); else if (t.y > 440) this.ducken(); else this.springen();
  },
  taste(k, wh){ if (wh) return; if (k === 'ArrowLeft') this.wechsel(-1); if (k === 'ArrowRight') this.wechsel(1); if (k === 'ArrowUp' || k === ' ') this.springen(); if (k === 'ArrowDown') this.ducken(); },

  // ── Strecke bauen ──
  neu(art, s, z, extra){ const d = { art, s, z, h: 0, lang: 0, weg: false, y: 0, ...extra }; this.dinge.push(d); return d; },
  /** Körner in einer Spur: gerade, als Bogen (über etwas) oder auf einem Dach */
  kornReihe(s, z, n, { bogen = 0, y = 0, abst = 62 } = {}){ for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; this.neu('korn', s, z + (i - (n - 1) / 2) * abst, { y: y + bogen * 4 * u * (1 - u) }); } },
  bauen(){
    while (this.bauZ < this.weg + 2900) {
      const z = this.bauZ, v = Math.max(this.zielTempo(), 430), frei = z > this.ziel - (this.adr ? 640 : 420) && z < this.ziel + 640;
      if (frei) { // rund um die Filiale bleibt es ruhig, dort liegt eine lange Körner-Spur
        if (z < this.ziel - 100) this.kornReihe(this.pfad, this.ziel - 60, 8);
        this.bauZ = this.ziel + 645; continue;
      }
      this.gabelBauen(z);
      this.reiheBauen(z, v); this.reihe++;
      const eng = this.gemuetlich ? 1.35 : Math.max(.6, 1.1 - this.fahrzeit * .0072 - this.filialen * .03) * ({ ruhig: 1.4, eng: .85 }[this.aufRoute(z)] || 1);
      this.bauZ = z + v * eng * zufall(.92, 1.12);
    }
  },
  /** Gabelung: links der ruhige Umweg, rechts die Abkürzung mit doppelten Punkten (jeder 2. Abschnitt) */
  gabelBauen(z){ if (this.gabel || this.gemuetlich || this.filialen < 1 || this.filialen % 2 === 0 || this.gabelWar === this.filialen || z < this.abschnittStart + 3300) return; this.gabelWar = this.filialen; this.gabel = { z }; },
  gabelTick(){
    const g = this.gabel; if (!g || g.z - this.weg > 40) return; this.gabel = null; if (this.spur === 1) { this.sagen('Geradeaus: alles wie immer'); return; }
    this.route = { art: this.spur ? 'eng' : 'ruhig', von: this.weg, bis: this.bauZ + 3800 }; this.sagen(this.spur ? 'Abkürzung: alles zählt doppelt' : 'Umweg: ruhige Straße'); brumm(20);
  },
  reiheBauen(z, v){
    const t = this.meister ? this.fahrzeit + 30 : this.fahrzeit, ro = this.aufRoute(z), schwer = this.gemuetlich ? 0 : klemm(this.meister ? 1 : (t - 6) / 55 + (ro === 'eng' ? .25 : ro === 'ruhig' ? -.6 : 0), 0, 1), n = this.reihe;
    // Weg wählen: höchstens eine Spur weiter, und nicht in einen Laster hinein
    const kann = [this.pfad, this.pfad - 1, this.pfad + 1].filter((s) => s >= 0 && s <= 2 && this.belegt[s] < z - 60), fest = !kann.length || this.belegt[this.pfad] > z - 200;
    const p = fest ? this.pfad : kann[ganz(0, kann.length - 1)]; const altP = this.pfad; this.pfad = p;
    const leer = (s) => this.leer[s] < z - 40 && this.belegt[s] < z - 60;
    const aufDach = this.belegt[p] > z;
    if (aufDach) { /* oben auf dem Laster liegt schon alles bereit */ }
    else {
      // Was steht auf dem sicheren Weg? nichts, etwas zum Springen oder Ducken, oder eine Rampe auf einen Laster
      const w = Math.random(); let art = 'nichts';
      if (leer(p)) { if (n === 3 || (n > 3 && w < .24 + schwer * .1)) art = 'bau'; else if (n === 7 || (t > 11 && w < .44 + schwer * .14)) art = 'schranke'; else if (n === 10 || (t > 13 && w < .62 + schwer * .1)) art = 'rampe'; }
      if (art === 'bau') { this.neu('bau', p, z, { h: 43 }); this.kornReihe(p, z, 5, { bogen: 78, abst: v * .1 }); }
      else if (art === 'schranke') { this.neu('schranke', p, z, { h: 112 }); this.kornReihe(p, z, 4, { abst: 50 }); }
      else if (art === 'rampe') {
        const lang = ganz(2, 3) * 300, r = 210; this.neu('laster', p, z + r, { h: 100, lang, rampe: r, bild: ganz(0, 1) }); this.belegt[p] = z + r + lang; this.leer[p] = this.belegt[p] + v * .3;
        this.kornReihe(p, z + r + lang / 2, Math.floor(lang / 80), { y: 100, abst: 74 }); if (Math.random() < .5) this.neu('kiste', p, z + r + lang - 40, { y: 100 });
      } else this.beute(p, z, v, altP);
    }
    // Die anderen Spuren
    let zu = 0; for (const s of [0, 1, 2]) {
      if (s === p || !leer(s)) continue;
      const w = Math.random(); if (w > .5 + schwer * .42 + (n < 3 ? -.1 : 0)) { if (Math.random() < .25) this.kornReihe(s, z, 4); continue; }
      zu++; const u = Math.random();
      if (n > 5 && u < .13 + schwer * .06 && this.leer[s] < z - 400) { // Straßenbahn kommt entgegen
        const f = this.gemuetlich ? .25 : .5, lang = 520; this.neu('bahn', s, z + 1250 * f, { h: 100, lang, f, an: 1250, ziel: z }); this.leer[s] = z + 1250 * f + lang + 60; this.belegt[s] = z + lang / (1 + f);
      } else if (n > 3 && u < .38) { const lang = ganz(1, 2) * 300; this.neu('laster', s, z, { h: 100, lang, bild: ganz(0, 1) }); this.belegt[s] = z + lang; this.leer[s] = z + lang; }
      else if (u < .72) { const f = t > 10 && Math.random() < .6 ? .28 : 0; this.neu('auto', s, z + 900 * f, { h: 58, lang: 118, bild: ganz(0, 5), f, an: 900 }); this.leer[s] = z + 900 * f + 170; }
      else if (n > 6 && u < .79) this.neu('loch', s, z, {});
      else if (u < .87 || t < 10) this.neu('bau', s, z, { h: 43 }); else this.neu('schranke', s, z, { h: 112 });
    }
  },
  /** Belohnung auf freiem Weg */
  beute(s, z, v, alt){
    const nass = this.himmel.regen + this.himmel.schnee, g = 1 + .5 * (this.verb.glueck || 0);
    if (this.reihe > 5 && Math.random() < .13 * g && z - (this.letztePower || -9e9) > 5200) { const a = Object.keys(TOUR_POWER).filter((k) => !this.meister || k !== 'schild'); this.neu('power', s, z, { pw: a[ganz(0, a.length - 1)] }); this.letztePower = z; return; }
    if (this.reihe > 4 && Math.random() < .2 && !this.buchstabeDa) { this.neu('buch', s, z, {}); this.buchstabeDa = true; return; }
    if (Math.random() < .42) { this.neu('kiste', s, z, {}); return; }
    if (nass > .5 && Math.random() < .3) { this.neu('pfuetze', s, z, {}); return; }
    if (this.reihe > 8 && !this.gemuetlich && Math.random() < .16) { this.neu('loch', s, z, {}); this.kornReihe(s, z, 5, { bogen: 70, abst: v * .1 }); return; }
    // Körner: Schlange von der alten in die neue Spur
    if (alt !== s) { this.kornReihe(alt, z - v * .42, 4); this.kornReihe(s, z + 30, 4); } else this.kornReihe(s, z, 7);
  },

  tick(dt){
    this.zeit += dt; this.schutz -= dt; this.tauben = Math.max(0, this.tauben - dt); this.stauch = Math.max(0, this.stauch - dt); this.szene += dt;
    const tz = this.zeitlupe > 0 && this.modus === 'fahrt' ? .62 : 1;
    if (this.meldung) { this.meldung.z -= dt; if (this.meldung.z <= 0) this.meldung = null; }
    if (this.wetterHinweis) this.wetterHinweis.z -= dt; if (this.hinweis) { this.hinweis.z -= dt; if (this.hinweis.z <= 0) this.hinweis = null; }
    const sz = this.stimmungZiel(this.filialen); for (const k of ['morgen', 'dunkel', 'regen', 'schnee']) this.himmel[k] += klemm(sz[k] - this.himmel[k], -dt * .45, dt * .45);
    this.nieder += dt; this.rutsch = Math.max(0, this.rutsch - dt);
    const vorFlug = this.flug; for (const k of ['magnet', 'schild', 'zeitlupe', 'flug', 'feder', 'doppel']) this[k] = Math.max(0, this[k] - dt);
    if (this.modus === 'fahrt') {
      this.fahrzeit += dt; const zt = this.zielTempo() * (this.flug > 0 ? 1.35 : 1); this.tempo += klemm(zt - this.tempo, -500 * dt, (this.tempo < zt * .8 ? 460 : 130) * dt);
      if (this.rest() <= 60) this.liefern(); this.gabelTick(); this.bauen(); this.auftragTick(dt);
      if (this.karteFaellig > 0) { this.karteFaellig -= dt; if (this.karteFaellig <= 0) this.belohnung(); }
    } else if (this.modus === 'aus') {
      this.aus += dt; this.tempo = Math.max(0, this.tempo - 900 * dt);
      if (this.aus > 1.1 && !this.endeGerufen) { this.endeGerufen = true; erfPlus('tour', this.filialen); ende(this.punkte(), `${this.filialen} ${this.filialen === 1 ? 'Filiale' : 'Filialen'} beliefert, ${this.kisten} Brot-${this.kisten === 1 ? 'Kiste' : 'Kisten'} und ${this.koerner} Körner gesammelt.`); }
    }
    const altWeg = this.weg; this.weg += this.tempo * dt * tz;
    // Straße macht Kurven und Hügel
    const kz = Math.sin(this.weg / 5200) * 30 + Math.sin(this.weg / 2100) * 14; TOUR_CAM.bogen = this.weg < 900 ? kz * this.weg / 900 : kz; TOUR_CAM.huegel = 1.5 + Math.sin(this.weg / 3900) * 1.6;
    this.fahren(dt * tz); if (vorFlug > 0 && this.flug === 0) this.landungFrei();
    // Dinge
    for (const d of this.dinge) {
      if (d.raus) { d.raus.t += dt; continue; } if (d.weg) continue;
      if (d.f && d.z - this.weg < d.an * (1 + d.f)) d.z -= this.tempo * d.f * dt * tz;
      if (this.modus === 'fahrt') this.pruefen(d, altWeg, dt);
    }
    this.dinge = this.dinge.filter((d) => d.z + d.lang > this.weg - 260 && !(d.weg && !d.raus) && !(d.raus && d.raus.t > .7));
    if (this.buchstabeDa && !this.dinge.some((d) => d.art === 'buch')) this.buchstabeDa = false;
    this.goldTick(dt);
    for (const f of this.fliegen) f.t += dt; this.fliegen = this.fliegen.filter((f) => f.t < 1);
    setHud([{ icon: 'punkte', text: this.punkte().toLocaleString('de-DE') }, this.gemuetlich ? { text: 'Gemütlich' } : herzen(Math.max(0, this.leben), this.maxLeben || 3)]);
  },
  /** Wagen: Spur, Springen, Dächer, Flug */
  fahren(dt){
    const glatt = !this.verb.reifen && !this.gemuetlich ? Math.max(this.himmel.regen, this.himmel.schnee) : 0; // bei Regen und Schnee schwimmt der Wagen etwas
    const ziel = tour_wx(this.spur), k = this.rutsch > 0 ? 70 : 330 - 100 * glatt, d = this.rutsch > 0 ? 9 : 31 - 11 * glatt;
    this.vx += ((ziel - this.xs) * k - this.vx * d) * dt; this.xs += this.vx * dt; this.duck = Math.max(0, this.duck - dt); if (this.sprungWunsch) this.sprungWunsch = Math.max(0, this.sprungWunsch - dt);
    this.wackelRot = this.rutsch > 0 ? Math.sin(this.zeit * 22) * .12 * this.rutsch : 0;
    // Boden unter dem Wagen: Straße, Rampe oder Dach
    let b = 0; const m = this.weg + 50;
    for (const o of this.dinge) if (o.h === 100 && !o.weg && Math.abs(tour_wx(o.s) - this.xs) < 56) {
      if (m >= o.z - 6 && m <= o.z + o.lang && this.y >= o.h - 34) { b = Math.max(b, o.h); if (!o.dach && this.y < o.h + 6) { o.dach = true; this.st.dach++; } }
      else if (o.rampe && m >= o.z - o.rampe && m < o.z) b = Math.max(b, o.h * (m - o.z + o.rampe) / o.rampe);
    }
    this.boden = b;
    if (this.flug > 0) { const zy = 235; this.y += (zy - this.y) * Math.min(1, dt * 3.2); this.vy = 0; this.amBoden = false; if (Math.random() < dt * 40) teilchen(180 + (this.xs - TOUR_CAM.x), TOUR_Y - 4 - (this.y - TOUR_CAM.lift), { n: 1, farben: ['#FFB02E', '#FF7A1A', '#FFE27A'], tempo: 60, groesse: [3, 6], schwer: 200, leben: [.2, .4] }); }
    else if (!this.amBoden) {
      this.vy -= TOUR_G * dt; this.y += this.vy * dt;
      if (this.y <= b && this.vy <= 0) { const hart = this.vy < -300; this.y = b; this.vy = 0; this.amBoden = true; if (hart) { this.stauch = .2; mehlWolke(180 + (this.xs - TOUR_CAM.x), TOUR_Y + 6 - (b - TOUR_CAM.lift), 3); } if (this.sprungWunsch > 0) { this.sprungWunsch = 0; this.springen(); } }
    } else if (b < this.y - 14) { this.amBoden = false; this.vy = 0; } else this.y = b;
    TOUR_CAM.x += (this.xs * .74 - TOUR_CAM.x) * Math.min(1, dt * 9); const lz = this.flug > 0 ? this.y * .8 : Math.max(b, this.y * .25) * .82; TOUR_CAM.lift += (lz - TOUR_CAM.lift) * Math.min(1, dt * 5);
  },
  /** Berührung mit einem Ding prüfen */
  pruefen(d, altWeg, dt){
    const z = d.z - this.weg; if (z > 420) return; const dx = Math.abs(tour_wx(d.s) + (d.mx || 0) - this.xs), y = this.y;
    if (d.art === 'korn' || d.art === 'kiste' || d.art === 'power' || d.art === 'buch') {
      if (this.magnet > 0 && (d.art === 'korn' || d.art === 'kiste') && z < 330 && z > -30) { const q = Math.min(1, dt * 9); d.mx = (d.mx || 0) + (this.xs - tour_wx(d.s) - (d.mx || 0)) * q; d.y += (y - d.y) * q; }
      if (z < 92 && z > -40 && dx < 50 && Math.abs(d.y - y) < 62) this.treffer(d);
      else if (z < -40 && d.art === 'kiste' && !d.vorbei) { d.vorbei = true; this.kombi = 0; }
      return;
    }
    const grenze = d.art === 'bau' || d.art === 'schranke' ? 56 : 58, vorne = z < 74 && z + d.lang > 8;
    if (d.art === 'loch') { if (z < 60 && z > -10 && dx < 40 && y < 8) this.treffer(d); return; }
    if (d.art === 'pfuetze') { if (z < 60 && z > -10 && dx < 44 && y < 10) this.treffer(d); return; }
    if (!vorne) { // vorbei: gezählt wird, was knapp war oder übersprungen wurde
      if (z + d.lang <= 8 && !d.gez) { d.gez = true; if (dx < grenze) { if (d.art === 'bau' || d.art === 'auto') this.st.sprung++; if (d.art === 'schranke') this.st.duck++; } }
      return;
    }
    if (dx >= grenze) { // knapp daneben: gerade erst aus der Spur gewichen
      if (!d.knapp && dx < 80 && z > 20 && Math.abs(this.vx) > 60 && d.art !== 'bau' && Math.sign(this.vx) === Math.sign(this.xs - tour_wx(d.s))) { d.knapp = true; this.st.knapp++; const p = this.plus(10); schwebText(`Knapp! +${p}`, 180 + (this.xs - TOUR_CAM.x), TOUR_Y - 96, F.braun, 16); brumm(14); }
      return;
    }
    if (this.flug > 0 && y > 120) return;
    if (d.art === 'bau' && y > 30) return;
    if (d.art === 'schranke' && (this.duck > 0 && y < 12 || y > 100)) return;
    if (d.art === 'auto') { if (y > 40) { if (this.vy < 0 && !d.huepf && y < 74) { d.huepf = true; this.vy = 470; const p = this.plus(15); schwebText(`Hopp! +${p}`, 180 + (this.xs - TOUR_CAM.x), TOUR_Y - 120, F.braun, 17); brumm(18); } return; } }
    if (d.h === 100) {
      if (y >= d.h - 34) return; if (d.rampe && z > -10 && y >= 40) return;
      if (z < 22 && this.vonSpur !== undefined && this.spur === d.s && Math.abs(this.xs - tour_wx(d.s)) > 26) { // seitlich gegen den Laster: zurück in die alte Spur
        this.spur = this.vonSpur; this.vx = -this.vx * .5; this.kombi = 0; this.rempler = (this.rempler || 0) + 1; this.eierBruch(1); wackeln(4); brumm(30); schwebText('Da ist zu!', 180 + (this.xs - TOUR_CAM.x), TOUR_Y - 90, F.braun, 15); return; }
      if (z < 22 && Math.abs(this.xs - tour_wx(d.s)) > 26) return;
    }
    this.treffer(d);
  },
  sx(){ return 180 + (this.xs - TOUR_CAM.x); }, sy(){ return TOUR_Y - (this.y - TOUR_CAM.lift); },
  treffer(d){
    const wx = this.sx(), wy = this.sy();
    if (d.art === 'korn') { d.weg = true; this.koerner++; this.st.koerner++; this.plus(this.faktor / 2 * (this.aufRoute() === 'eng' ? 2 : 1)); if (this.koerner % 3 === 0) teilchen(wx, wy - 34, { n: 3, farben: ['#FFC72C', '#FFF1B8'], tempo: 120, groesse: [2, 3.5], leben: [.2, .4] }); if (this.koerner % 50 === 0) schwebText(`${this.koerner} Körner`, wx, wy - 90, F.goldDunkel, 18); return; }
    if (d.art === 'buch') {
      d.weg = true; this.buchstabeDa = false; this.buchstabe++; brumm(25); teilchen(wx, wy - 40, { n: 16, form: 'stern' });
      if (this.buchstabe >= 4) { this.buchstabe = 0; const p = this.plus(120); schwebText(`BROT komplett! +${p}`, 180, 122, F.goldDunkel, 22); teilchen(180, 110, { n: 12, form: 'stern', tempo: 260, oben: 100 }); } else schwebText('BROT'.slice(0, this.buchstabe), wx, wy - 92, F.goldDunkel, 22); return;
    }
    if (d.art === 'power') {
      d.weg = true; brumm(30); blitz(.15, '255,240,200'); teilchen(wx, wy - 40, { n: 24, form: 'stern', tempo: 200, farben: ['#FFC72C', '#FFF1B8', '#FFFFFF'] });
      const lang = 1 + .6 * (this.verb.flug || 0), dauer = { magnet: 8 * (this.verb.magnet ? 2 : 1) * (1 + .05 * (this.wagenStufe - 1)), schild: 12, zeitlupe: 5, flug: 5 * lang, feder: 9 * lang, doppel: 9 }[d.pw]; this[d.pw] = dauer; this.powerMax[d.pw] = dauer;
      if (d.pw === 'flug') { this.duck = 0; for (let i = 0; i < 9; i++) { const s = [1, 0, 1, 2, 1, 2, 1, 0, 1][i]; this.kornReihe(s, this.weg + 760 + i * 380, 5, { y: 235, abst: 66 }); } }
      schwebText(TOUR_POWER[d.pw].k + '!', wx, wy - 96, F.goldDunkel, 20); return;
    }
    if (d.art === 'kiste') {
      d.weg = true; this.kisten++; this.st.kisten++; this.kombi = Math.min(this.verb.kombi ? 8 : 5, this.kombi + 1);
      const p = this.plus((8 * this.kombi + 10 * (this.verb.kisten || 0)) * (this.aufRoute() === 'eng' ? 2 : 1) + 2 * (this.wagenStufe - 1)); brumm(22);
      teilchen(wx, wy - 40, { n: 12, form: 'stern', oben: 80, tempo: 180 }); teilchen(wx, wy - 40, { n: 8, farben: ['#C27F36', '#E3AE68', '#8A5223'], form: 'krume', tempo: 140 });
      schwebText(this.kombi >= 2 ? `+${p}  Kombi x${this.kombi}` : `+${p}`, wx, wy - 92, F.goldDunkel, 19); return;
    }
    if (d.art === 'loch') { d.weg = false; if (d.getroffen || this.schutz > 0) return; d.getroffen = true; this.kombi = 0; this.vy = 170; this.amBoden = false; this.stauch = .25; this.tempo *= .9; brumm(45); wackeln(5); this.eierBruch(1); teilchen(wx, wy - 4, { n: 12, farben: ['#8D9097', '#5A544E', '#C9C2B4'], tempo: 150, groesse: [2, 4], schwer: 500, leben: [.3, .5] }); schwebText('Schlagloch!', wx, wy - 90, F.braun, 16); return; }
    if (d.art === 'pfuetze') {
      if (this.verb.reifen) { d.weg = true; return; }
      d.weg = true; this.rutsch = 1; this.vx += (Math.random() < .5 ? -1 : 1) * 120; teilchen(wx, wy - 10, { n: 22, farben: ['rgba(190,215,240,.95)', 'rgba(140,175,210,.9)', '#FFFFFF'], tempo: 200, schwer: 400, oben: 60 }); schwebText('Rutschig!', wx, wy - 90, '#3E6FB5', 18); return;
    }
    if (this.schutz > 0 || this.modus !== 'fahrt') return;
    const seite = tour_wx(d.s) >= this.xs ? 1 : -1, wegwerfen = () => { if (d.h !== 100) { d.weg = true; d.raus = { t: 0, vx: seite * 420 }; } };
    if (this.schild > 0) { wegwerfen(); this.schild = 0; this.schutz = 1.2; brumm(40); schwebText('Schild hält!', wx, wy - 92, '#3E6FB5', 18); teilchen(wx, wy - 40, { n: 20, farben: ['#58B4FF', '#BFE0F2', '#FFFFFF'], tempo: 200 }); if (d.h === 100) this.aufsDach(d); return; }
    this.abschnittUnfall = true; this.kombi = 0; this.eierBruch(2); wegwerfen();
    if (this.gemuetlich) { this.schutz = 1; wackeln(5); brumm(40); mehlWolke(wx, wy - 40, 5); schwebText('Hoppla', wx, wy - 92, F.braun, 18); if (d.h === 100) this.aufsDach(d); return; }
    brumm(70); this.leben--; this.schutz = 1.7; this.tempo *= .6; this.tauben = 4.5; wackeln(9); blitz(.35, '255,90,40');
    teilchen(wx, wy - 46, { n: 26, farben: ['#FFE27A', '#FFB02E', '#FF7A1A', '#FFFFFF'], tempo: 260, groesse: [1.5, 3.5], schwer: 300, leben: [.25, .6] }); mehlWolke(wx, wy - 40, 8);
    for (let i = 0; i < 3; i++) teilchen(wx, wy - 50, { n: 3, farben: ['#C27F36', '#E3AE68'], form: 'krume', tempo: 230, oben: 120 });
    schwebText({ bau: 'Drüberspringen!', schranke: 'Drunterducken!' }[d.art] || 'Rums!', wx, wy - 92, F.rot, 19);
    if (this.leben <= 0) { this.modus = 'aus'; this.aus = 0; this.endeGerufen = false; } else if (d.h === 100) this.aufsDach(d);
  },
  /** Nach einem Zusammenstoß mit einem Laster geht es oben weiter, nie mittendrin */
  aufsDach(d){ this.y = Math.max(this.y, d.h + 4); this.vy = 330; this.amBoden = false; },
  landungFrei(){ // nach dem Flug sicher landen
    this.schutz = Math.max(this.schutz, 1.1); this.vy = 0;
    for (const d of this.dinge) if (!d.h || d.weg) continue; else if (d.h !== 100 && d.z - this.weg < 700) { d.weg = true; teilchen(180 + (tour_wx(d.s) - TOUR_CAM.x) * .5, 250, { n: 5, form: 'stern' }); }
  },
  /** Empfindliche Ladung: Eier für die Backstube */
  eierBruch(n){ if (!this.eier) return; const w = Math.min(n, this.eier); this.eier -= w; teilchen(this.sx(), this.sy() - 60, { n: 8 * w, farben: ['#FFFDF6', '#FFC72C', '#F2E2C0'], tempo: 150, schwer: 500, leben: [.3, .6] }); if (!this.eier) this.sagen('Alle Eier sind kaputt', false); },
  adresse(){ const s = ganz(0, 2), a = ganz(4, 38) * 2, nr = [a, a + 2, a + 4]; return { s, nr }; },
  /** Durchs Tor gefahren: Ware fliegt in die Filiale, der Wagen fährt weiter */
  liefern(){
    this.filialen++; this.szene = 0; this.zielAlt = this.ziel; statPlus('filialen'); const adr = this.adr, eier = this.eier; let extra = 0; if (adr && adr.s === this.spur) { extra += this.plus(60); statPlus('adressen'); } if (eier) extra += this.plus(eier * 10);
    this.lieferText = `Geliefert! +150${adr ? adr.s === this.spur ? ', richtige Hausnummer' : `, aber Nr. ${adr.nr[adr.s]} war richtig` : ''}${eier ? `, ${eier} ${eier === 1 ? 'Ei' : 'Eier'} heil` : ''}${extra ? ` +${extra}` : ''}`; this.adr = this.filialen >= 1 && !this.gemuetlich ? this.adresse() : null; this.eier = this.filialen % 3 === 2 ? 6 : 0; if (this.eier) this.eierTipp = 1; this.folge = this.abschnittUnfall ? 0 : this.folge + 1; this.abschnittUnfall = false; statMax('ohneUnfall', this.folge); brumm(40);
    teilchen(180, 90, { n: 10, farben: ['#FFC72C', '#FFF1B8', '#E8534F', '#7DBE6E', '#FFFFFF'], form: 'stern', tempo: 260, oben: 140, leben: [.8, 1.3] });
    for (let i = 0; i < 4; i++) this.fliegen.push({ t: -i * .1, art: ['laib', 'baguette', 'brezel', 'krusti'][i] });
    this.abschnittStart = this.ziel; this.ziel += 7600 + Math.min(this.filialen, 7) * 1300;
    this.orte.push({ ab: this.ziel + 250, ort: TOUR_ORTE[(this.filialen + 1) % TOUR_ORTE.length] }); if (this.orte.length > 4) this.orte.splice(1, 1);
    const n = this.filialen % 5, t = [null, null, this.winter ? 'Es schneit! Vorsicht, glatt' : 'Es regnet! Vorsicht, Pfützen', 'Es wird Abend', this.winter ? 'Schnee am Abend' : 'Regen am Abend'][n]; this.wetterHinweis = { t: `Weiter: ${TOUR_ORT_NAME[TOUR_ORTE[this.filialen % TOUR_ORTE.length]]}`, s: this.eier ? 'Eier an Bord, vorsichtig!' : t, z: 4 };
    this.karteFaellig = 1.7;
  },
  belohnung(){
    if (this.filialen % 2 === 0 && !this.gemuetlich && karten(kartenAuswahl(TOUR_VERB, this.verb, (k) => k !== 'herz' || this.maxLeben < 5), 'Feierabend-Bonus', (k) => { this.verb[k] = (this.verb[k] || 0) + 1; if (k === 'herz') { this.maxLeben++; this.leben = this.maxLeben; } })) return;
    if (this.zeit - this.letzteFrage > 25) { this.letzteFrage = this.zeit; frage((ok) => { this.schutz = Math.max(this.schutz, 1); if (ok) { this.bonus += 100; schwebText('+100 Bonus', 180, 250, '#2F7A47', 24); teilchen(180, 250, { n: 26, form: 'stern', oben: 120 }); } }); }
  },
  auftragTick(dt){
    const a = this.auftrag;
    if (!a) { this.auftragIn -= dt; if (this.auftragIn > 0 || this.faktor >= 5) return; const w = TOUR_AUFTRAEGE.filter((q) => q.ab <= this.fahrzeit && q.stat !== this.letzterAuftrag), q = w[ganz(0, w.length - 1)]; this.auftrag = { ...q, von: this.st[q.stat], fertig: 0 }; this.letzterAuftrag = q.stat; return; }
    if (a.fertig) { a.fertig += dt; if (a.fertig > 1.8) { this.auftrag = null; this.auftragIn = 4; } return; }
    if (this.st[a.stat] - a.von >= a.n) { a.fertig = .001; this.faktor = Math.min(5, this.faktor + 1); const p = this.plus(40); brumm(45); schwebText(`+${p}`, 300, 72, '#2F7A47', 20); teilchen(300, 44, { n: 8, form: 'stern', farben: ['#7DBE6E', '#FFC72C', '#FFFFFF'] }); }
  },
  goldTick(dt){ // Goldpaket: schwebt an einem Ballon langsam heran und wechselt ab und zu die Spur
    if (goldKommt() && this.modus === 'fahrt' && this.fahrzeit > this.goldZeit && this.flug <= 0) { const s = ganz(0, 2); this.goldPaket = { s, x: tour_wx(s), z: 1500, wechsel: 1.2, weg: 0 }; goldErschienen(); }
    const g = this.goldPaket; if (!g) return;
    if (g.weg) { g.weg += dt; if (g.weg > .6) this.goldPaket = null; return; }
    g.z -= 300 * dt; g.wechsel -= dt; if (g.wechsel <= 0 && g.z > 380) { g.s = klemm(g.s + (Math.random() < .5 ? -1 : 1), 0, 2); g.wechsel = zufall(1.1, 1.7); } g.x += (tour_wx(g.s) - g.x) * Math.min(1, dt * 3);
    if (g.z < 90 && g.z > -20 && Math.abs(g.x - this.xs) < 52 && this.y < 170 && this.modus !== 'aus') { this.bonus += 50; goldGefangen(this.sx(), this.sy() - 40); schwebText('+50', this.sx(), this.sy() - 80, F.goldDunkel, 22); this.goldPaket = null; } else if (g.z < -60) g.weg = .01;
  },
  /** Hinweis beim ersten Mal, wenn etwas Neues näher kommt */
  tippPruefen(){
    if (this.hinweis || this.modus !== 'fahrt') return;
    for (const d of this.dinge) { const z = d.z - this.weg; if (d.weg || z < 100 || z > this.tempo * 1.7 || d.s !== this.spur) continue; const k = d.rampe ? 'rampe' : d.art; if (this.tipps[k]) continue; const t = { bau: ['Wische nach oben: springen', 'hoch'], schranke: ['Wische nach unten: ducken', 'runter'], rampe: ['Fahr die Rampe hoch!', ''] }[k]; if (!t) continue; this.tipps[k] = true; this.hinweis = { t: t[0], art: t[1], z: 1.9 }; return; }
  },
  testZug(){
    if (this.adr && this.modus === 'fahrt' && this.rest() < 560 && this.rest() > 90 && this.spur !== this.adr.s && Math.abs(this.xs - tour_wx(this.spur)) < 20) return { x: this.sx() + (this.adr.s < this.spur ? -80 : 80), y: 300, warte: 130 };
    const links = { x: this.sx() - 80, y: 300, warte: 130 }, rechts = { x: this.sx() + 80, y: 300, warte: 130 }, nix = { x: -99, y: 700, warte: 40 }, hopp = { x: this.sx(), y: 330, warte: 90 }, duck = { x: this.sx(), y: 460, warte: 90 };
    if (this.modus !== 'fahrt' || this.flug > 0) return nix; const v = this.tempo;
    // Zeit bis zum nächsten Hindernis je Spur, das man nicht einfach überspringt oder unterfährt
    const vorn = (s) => { let b = null; for (const d of this.dinge) { if (d.weg || d.s !== s || !d.h || d.z + d.lang < this.weg) continue; if (d.h === 100 && this.y > 64 && d.z - this.weg < 120) continue; const t = (d.z - (d.rampe || 0) - this.weg - 60) / (v * (1 + (d.f || 0))); if (!b || t < b.t) b = { t, d }; } return b; };
    const h = vorn(this.spur); if (!h) return nix; const wand = (d) => d.art === 'auto' || (d.h === 100 && !d.rampe);
    if (h.t < 1.5 && wand(h.d)) { let best = null; for (const s of [this.spur - 1, this.spur + 1]) if (s >= 0 && s <= 2) { const o = vorn(s), w = !o ? 9 : wand(o.d) ? o.t : o.t + 1.5; if (w > .5 && w > h.t + .15 && (!best || w > best.w)) best = { s, w }; } if (best) return best.s < this.spur ? links : rechts; if (h.d.art === 'auto' && h.t < .16 && this.amBoden) return hopp; if (h.t < .1 && h.d.h === 100) { const s = this.spur === 1 ? (Math.random() < .5 ? 0 : 2) : 1; return s < this.spur ? links : rechts; } }
    if (h.d.art === 'bau' && h.t < .17 && this.amBoden) return hopp; if (h.d.art === 'schranke' && h.t < .22 && this.duck < .15) return duck;
    if (h.t > 1.2 && this.y < 30) { const k = this.dinge.find((d) => !d.weg && d.art === 'kiste' && Math.abs(d.s - this.spur) === 1 && d.y < 20 && d.z - this.weg > 150 && d.z - this.weg < v * .8); if (k) { const o = vorn(k.s); if (!o || o.t > 1) return k.s < this.spur ? links : rechts; } }
    return nix;
  },

  // ── Zeichnen ──
  malen(t){
    const b = this.bilder(), hm = this.himmel || { morgen: 0, dunkel: 0, regen: 0, schnee: 0 }, weg = this.weg || 0; if (!this.orte) return; if (laeuft) this.tippPruefen();
    tour_himmel(hm, b, t); tour_boden(this, hm, t);
    const k0 = Math.floor((weg - 200) / 250), k1 = Math.floor((weg + TOUR_CAM.weit - 60) / 250);
    for (let k = k1; k >= k0; k--) { const z = k * 250 - weg; tour_zelle(this, b, k, z, t); tour_randDinge(this, b, k, z, t); }
    // Dunst am Horizont
    const hy = tour_P(0, 0, TOUR_CAM.weit)[1], f = hm.dunkel > .5 ? '242,170,130' : hm.regen + hm.schnee > .5 ? '205,215,222' : '232,243,246'; x.fillStyle = linear(0, hy - 26, 0, hy + 30, [[0, `rgba(${f},0)`], [.45, `rgba(${f},.5)`], [1, `rgba(${f},0)`]]); x.fillRect(0, hy - 26, W, 56);
    const zt = this.ziel - weg, za = this.zielAlt - weg; if (zt < TOUR_CAM.weit) tour_tor(zt, `Filiale ${(this.filialen || 0) + 1}`, b, t); if (za > -400) tour_tor(za, 'Geliefert!', b, t); tour_nummern(this.adr, zt); if (this.gabel) tour_gabelMalen(this.gabel.z - weg);
    // Dinge: erst die äußeren Spuren, in jeder Spur von hinten nach vorne
    const spurVon = (d) => d.s, nah = (d) => { const z = d.z - weg; return z < TOUR_CAM.weit && z + d.lang > -190; }, key = (d) => d.lang > 150 ? d.z + d.lang : d.z, reihen = [0, 1, 2].sort((p, q) => Math.abs(tour_wx(q) - TOUR_CAM.x) - Math.abs(tour_wx(p) - TOUR_CAM.x));
    const vor = []; // was schon hinter der Wagenfront liegt, kommt erst nach dem Wagen
    for (const s of reihen) for (const d of this.dinge.filter((q) => spurVon(q) === s && nah(q)).sort((p, q) => key(q) - key(p))) { const z = d.z - weg; if (z < -14 && d.lang < 150 && Math.abs(tour_wx(s) - this.xs) < 60 && !d.raus) { vor.push(d); continue; } this.dingMalen(d, z, b, t); }
    if (this.goldPaket) this.goldMalen(t);
    if (hm.dunkel > .01) { const d = hm.dunkel; const [wx, wy] = tour_P(this.xs, this.y, 104); x.fillStyle = linear(0, wy, 0, wy - 130, [[0, `rgba(255,232,160,${.42 * d})`], [1, 'rgba(255,232,160,0)']]); x.beginPath(); x.moveTo(wx - 22, wy); x.lineTo(wx + 22, wy); x.lineTo(180 + TOUR_CAM.bogen * .4 + 66, wy - 130); x.lineTo(180 + TOUR_CAM.bogen * .4 - 66, wy - 130); x.fill(); }
    this.wagenMalen(b, t); for (const d of vor) this.dingMalen(d, d.z - weg, b, t);
    this.lichter(hm, t); this.fliegendeWare(); this.anzeigen(t);
  },
  dingMalen(d, z, b, t){
    if (d.art === 'korn') { const [px, py, s] = tour_P(tour_wx(d.s) + (d.mx || 0), d.y + 24, z), a = tour_nebel(z); if (a <= 0 || s < .11) return; const br = Math.abs(Math.cos(t * 4 + d.z * .004)) * .6 + .4; x.globalAlpha = a; x.drawImage(b.korn, px - 15 * s * br, py - 17 * s, 30 * s * br, 36 * s); x.globalAlpha = 1; return; }
    if (d.art === 'buch') { const [px, py, s] = tour_P(tour_wx(d.s), 50 + Math.sin(t * 4) * 5, z), a = tour_nebel(z); if (a <= 0) return; x.globalAlpha = a; x.save(); x.translate(px, py); x.scale(s * Math.max(.35, Math.abs(Math.cos(t * 2))), s); x.fillStyle = '#7A4E06'; rr(-23, -21, 46, 48, 11); x.fill(); x.fillStyle = linear(0, -24, 0, 24, [[0, '#FFF1B8'], [.5, '#FFC72C'], [1, '#D99A00']]); rr(-23, -25, 46, 48, 11); x.fill(); text('BROT'[klemm(this.buchstabe, 0, 3)], 0, 0, { gr: 32, farbe: '#4B2A14', schrift: 'Fraunces', schat: false }); x.restore(); x.globalAlpha = 1; return; }
    tour_ding(d, z, b, t, this.weg);
    if (d.art === 'bahn' && d.f && z > 200 && z < 1900 && Math.floor(t * 5) % 2) { const [px, py, s] = tour_P(tour_wx(d.s), 128, z); x.globalAlpha = 1; x.fillStyle = '#E0452E'; x.beginPath(); x.arc(px, py, Math.max(8, 20 * s), 0, 7); x.fill(); text('!', px, py + .5, { gr: Math.max(12, 28 * s), farbe: '#FFFFFF', schat: false }); }
  },
  wagenMalen(b, t){
    const px = this.xs, y = this.y, geduckt = this.duck > 0 && this.amBoden, neig = klemm(this.vx * .00042, -.2, .2) + this.wackelRot + (this.modus === 'aus' ? Math.min(this.aus * 1.4, .5) : 0), st = this.stauch > 0 ? Math.sin(this.stauch * 16) * .1 : 0;
    const [sx0, sy0] = tour_P(px, this.boden, 30), kl = klemm(1 - (y - this.boden) / 420, .4, 1); x.fillStyle = `rgba(20,14,10,${.4 * kl})`; x.beginPath(); x.ellipse(sx0, sy0 + 2, 42 * kl, 12 * kl, 0, 0, 7); x.fill();
    if (this.modus === 'fahrt' && this.schutz > 0 && Math.floor(this.schutz * 12) % 2 === 0) x.globalAlpha = .45;
    this.duckBild = (this.duckBild ?? 1) + ((geduckt ? .5 : 1) - (this.duckBild ?? 1)) * .35; const sy = this.duckBild * (1 - st), brx = (1 + (1 - this.duckBild) * .25) * (1 + st * .6), ruck = this.amBoden && this.tempo > 50 ? Math.sin(t * 38) * .5 : 0;
    // Körper: Lagen von vorne (weit) nach hinten (nah), in der Kurve leicht gedreht
    const n = 12, L = 104; for (let i = n; i >= 0; i--) { const z = L * i / n, [qx, qy, s] = tour_P(px + neig * z * 1.6, y, z), w = 74 * s * brx, h = 78 * s * sy * (i > n * .72 ? .74 : 1); x.save(); x.translate(qx, qy + ruck); x.rotate(neig * .45); x.drawImage(i ? b.wagenK : b.wagen, -w / 2, -h, w, h); x.restore(); }
    x.globalAlpha = 1; const [wx, wy] = tour_P(px, y, 0);
    // Teigi sitzt auf dem Dach und schaut nach vorne
    if (!geduckt) { const w = Math.sin(t * 9) * 1.2; teigi(wx + neig * 40, wy - 86 * sy + w, 34, { rot: neig * 1.2 }); }
    if (this.feder > 0) { x.strokeStyle = '#B8E0A8'; x.lineWidth = 3; for (const s of [-24, 24]) { x.beginPath(); const ab = this.amBoden ? 7 : 17; for (let k = 0; k <= 6; k++) x.lineTo(wx + s + (k % 2 ? 5 : -5), wy - 4 + k * ab / 6); x.stroke(); } }
    if (this.flug > 0) for (const s of [-34, 34]) { const l = 22 + Math.sin(t * 40 + s) * 7; x.fillStyle = linear(0, wy - 14, 0, wy + l, [[0, '#FFF6C0'], [.4, '#FFB02E'], [1, 'rgba(255,80,20,0)']]); x.beginPath(); x.moveTo(wx + s - 7, wy - 16); x.quadraticCurveTo(wx + s, wy + l * 1.6, wx + s + 7, wy - 16); x.fill(); x.fillStyle = linear(wx + s - 8, 0, wx + s + 8, 0, [[0, '#A8231A'], [.4, '#F2705E'], [1, '#8A1C14']]); rr(wx + s - 8, wy - 48, 16, 34, 7); x.fill(); }
    if (this.schild > 0) { x.globalAlpha = Math.min(1, this.schild) * (.6 + .15 * Math.sin(t * 8)); x.strokeStyle = '#58B4FF'; x.lineWidth = 3; x.fillStyle = radial(wx, wy - 40, 20, 62, [[0, 'rgba(88,180,255,.02)'], [1, 'rgba(88,180,255,.3)']]); x.beginPath(); x.ellipse(wx, wy - 40, 58, 60, 0, 0, 7); x.fill(); x.stroke(); x.globalAlpha = 1; }
    if (this.magnet > 0) { x.strokeStyle = `rgba(224,69,46,${.4 + .2 * Math.sin(t * 10)})`; x.lineWidth = 2; for (let k = 0; k < 2; k++) { const r = 50 + ((t * 60 + k * 30) % 60); x.globalAlpha = 1 - (r - 50) / 60; x.beginPath(); x.ellipse(wx, wy - 14, r, r * .35, 0, 0, 7); x.stroke(); } x.globalAlpha = 1; }
    if (this.tauben > 0) this.taubenMalen(wx, wy, t);
    // Tempo-Streifen
    if (this.tempo > 640) { x.strokeStyle = `rgba(255,255,255,${Math.min(.4, (this.tempo - 640) / 900)})`; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < 10; i++) { const u = (t * 2.4 + tour_zf(i)) % 1, w = i / 10 * Math.PI * 2 + .3, r0 = 120 + u * 190; if (Math.sin(w) < -.6) continue; x.moveTo(180 + Math.cos(w) * r0, 200 + Math.sin(w) * r0); x.lineTo(180 + Math.cos(w) * (r0 + 34), 200 + Math.sin(w) * (r0 + 34)); } x.stroke(); }
  },
  /** Nach einem Unfall picken freche Tauben hinterher */
  taubenMalen(wx, wy, t){
    const a = Math.min(1, this.tauben, (4.5 - this.tauben) * 3 + .05); x.globalAlpha = klemm(a, 0, 1);
    for (let i = 0; i < 3; i++) { const px = wx + [-58, 2, 60][i] + Math.sin(t * 2.4 + i * 2) * 10, py = wy + [2, 22, 6][i] + Math.sin(t * 4 + i) * 7, fl = Math.sin(t * 22 + i * 2); x.save(); x.translate(px, py); x.fillStyle = '#6E7C8C'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5, -2); x.quadraticCurveTo(s * 18, -10 - fl * 10, s * 27, -3 - fl * 15); x.quadraticCurveTo(s * 17, 3, s * 5, 5); x.fill(); } x.fillStyle = linear(0, -10, 0, 12, [[0, '#A9B6C4'], [1, '#6E7C8C']]); x.beginPath(); x.ellipse(0, 1, 8, 11, 0, 0, 7); x.fill(); x.fillStyle = '#4E8A7A'; x.beginPath(); x.arc(0, -8, 5.4, 0, 7); x.fill(); x.fillStyle = '#5A6876'; x.beginPath(); x.moveTo(-5, 9); x.lineTo(5, 9); x.lineTo(7, 19); x.lineTo(-7, 19); x.fill(); x.restore(); } x.globalAlpha = 1;
  },
  goldMalen(t){
    const g = this.goldPaket, [px, py, s] = tour_P(g.x, 46 + Math.sin(t * 3) * 5, g.z); x.save(); x.globalAlpha = g.weg ? Math.max(0, 1 - g.weg / .6) : 1; goldGlanz(px, py, 26 * s, t); x.translate(px, py); x.scale(s * 1.5, s * 1.5);
    x.strokeStyle = 'rgba(90,60,10,.7)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, -12); x.lineTo(2, -36); x.stroke(); x.fillStyle = radial(2, -48, 2, 15, [[0, '#FFF6D0'], [.5, '#FFC72C'], [1, '#C98A00']], -3, -54); x.beginPath(); x.ellipse(2, -48, 11, 13, 0, 0, 7); x.fill();
    x.fillStyle = linear(-15, 0, 15, 0, [[0, '#C98A00'], [.3, '#FFF1B8'], [.55, '#FFC72C'], [1, '#A87208']]); rr(-15, -12, 30, 24, 4); x.fill(); x.strokeStyle = '#7A4E06'; x.lineWidth = 1.4; x.stroke(); x.fillStyle = '#B23A2A'; x.fillRect(-2.5, -12, 5, 24); x.fillRect(-15, -2.5, 30, 5); x.restore();
  },
  /** Abendlicht, Regen und Schnee über der Szene */
  lichter(hm, t){
    if (hm.dunkel > .01) {
      const d = hm.dunkel, weg = this.weg; x.fillStyle = `rgba(18,20,58,${.42 * d})`; VOLL(); x.save(); x.globalCompositeOperation = 'lighter';
      const glut = (px, py, r, f, a) => { x.fillStyle = radial(px, py, 0, r, [[0, `rgba(${f},${a * d})`], [1, `rgba(${f},0)`]]); x.fillRect(px - r, py - r, r * 2, r * 2); };
      const [hx, hy] = tour_P(this.xs, this.y, 0); for (const s of [-30, 30]) glut(hx + s, hy - 24 * (this.duckBild || 1), 16, '255,60,40', .6);
      for (let k = Math.floor(weg / 250); k * 250 < weg + 1500; k++) for (const s of [-1, 1]) if ((k + (s > 0 ? 1 : 0)) % 2 === 0) { const z = k * 250 + 40 + tour_zf(k * 13 + (s > 0 ? 5 : 1)) * 60 - weg, [px, py, m] = tour_P(s * 172, 166, z); if (m > .13) { glut(px, py, 70 * m, '255,215,130', .75); const [gx, gy] = tour_P(s * 130, 0, z); x.fillStyle = radial(gx, gy, 0, 90 * m, [[0, `rgba(255,205,120,${.22 * d})`], [1, 'rgba(255,205,120,0)']]); x.beginPath(); x.ellipse(gx, gy, 90 * m, 24 * m, 0, 0, 7); x.fill(); } }
      for (const o of this.dinge) if (!o.weg && (o.art === 'auto' || o.art === 'bahn' || o.art === 'laster')) { const z = o.z - weg; if (z < 0 || z > 1500) continue; for (const s of [-27, 27]) { const [px, py, m] = tour_P(tour_wx(o.s) + s, 25, z); glut(px, py, 26 * m, '255,245,205', .8); } }
      x.restore();
    }
    const mitte = [180, 130], n = 70, fall = (i, v) => { const u = (tour_zf(i + 300) + this.nieder * v * (.7 + tour_zf(i + 9) * .6)) % 1, w = tour_zf(i) * Math.PI * 2, r = 30 + u * u * 330; return [mitte[0] + Math.cos(w) * r, mitte[1] + Math.sin(w) * r * 1.15 + u * 60, u, w]; };
    if (hm.regen > .01) { x.strokeStyle = `rgba(215,230,248,${.5 * hm.regen})`; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i < n; i++) { const [px, py, u, w] = fall(i, 1.5); x.moveTo(px, py); x.lineTo(px + Math.cos(w) * 16 * u, py + Math.sin(w) * 16 * u + 5); } x.stroke(); }
    if (hm.schnee > .01) { x.fillStyle = `rgba(255,255,255,${.9 * hm.schnee})`; x.beginPath(); for (let i = 0; i < n; i++) { const [px, py, u] = fall(i, .55), r = .6 + u * 3; x.moveTo(px + r, py); x.arc(px, py, r, 0, 7); } x.fill(); }
  },
  fliegendeWare(){ for (const f of this.fliegen) { if (f.t < 0) continue; const u = ease.aus(Math.min(1, f.t / .7)), px = lerp(this.sx(), 336, u), py = lerp(this.sy() - 60, 190, u) - Math.sin(u * Math.PI) * 60, g = 1 - u * .45; x.globalAlpha = f.t > .75 ? (1 - f.t) / .25 : 1; brot(f.art, px, py, (f.art === 'baguette' ? 50 : 36) * g, (f.art === 'baguette' ? 14 : 27) * g, { rot: u * 3 }); x.globalAlpha = 1; } },
  anzeigen(t){
    vignette(.16);
    // Weg zur nächsten Filiale
    const an = klemm((this.weg - this.abschnittStart) / Math.max(1, this.ziel - this.abschnittStart), 0, 1), y0 = H - 21 + UNTEN * .6;
    x.fillStyle = 'rgba(43,23,10,.72)'; rr(12, y0 - 13, 336, 26, 13); x.fill(); text(this.adr ? `Haus Nr. ${this.adr.nr[this.adr.s]}` : `Filiale ${this.filialen + 1}`, 21, y0 + .5, { gr: 11.5, farbe: '#FFE9B0', ausr: 'left', schat: false });
    x.fillStyle = 'rgba(255,255,255,.22)'; rr(86, y0 - 3, 156, 6, 3); x.fill(); x.fillStyle = linear(86, 0, 242, 0, [[0, '#FFD95A'], [1, '#F2A900']]); rr(86, y0 - 3, Math.max(6, 156 * an), 6, 3); x.fill(); x.fillStyle = '#FFC72C'; x.strokeStyle = '#4B2A14'; x.lineWidth = 1.4; rr(86 + 146 * an - 3, y0 - 7, 17, 12, 3); x.fill(); x.stroke();
    // Buchstaben B R O T
    for (let i = 0; i < 4; i++) { const da = i < this.buchstabe; x.fillStyle = da ? '#FFC72C' : 'rgba(255,255,255,.14)'; rr(254 + i * 22, y0 - 9, 19, 18, 5); x.fill(); text('BROT'[i], 263.5 + i * 22, y0 + .8, { gr: 12, farbe: da ? '#4B2A14' : 'rgba(255,255,255,.55)', schat: false }); }
    // Faktor und Körner links, laufende Powerups darunter
    // Die Punkte oben links sind fest in Bildschirm-Punkten groß: auf schmalen Handys rückt die Körner-Anzeige tiefer (Version 315)
    const tief = Math.max(0, 43 * W / Math.max(1, feld.clientWidth) - 32);
    x.fillStyle = 'rgba(43,23,10,.72)'; rr(8, 32 + tief, 80, 20, 10); x.fill(); x.drawImage(this.bilder().korn, 15, 34 + tief, 12, 16); text(String(this.koerner), 31, 42.5 + tief, { gr: 11.5, farbe: '#FFF1C2', ausr: 'left', schat: false }); text(`x${this.faktor * (this.doppel > 0 ? 2 : 1)}`, 79, 42.5 + tief, { gr: 12, farbe: '#FFC72C', ausr: 'right', schat: false });
    let py = (this.eier ? 98 : 76) + tief; for (const k of ['flug', 'feder', 'magnet', 'schild', 'zeitlupe', 'doppel']) if (this[k] > 0) { const q = this[k] / (this.powerMax[k] || this[k]); x.save(); x.translate(27, py); x.fillStyle = 'rgba(43,23,10,.82)'; x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill(); x.strokeStyle = TOUR_POWER[k].farbe; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); x.stroke(); x.scale(.56, .56); x.lineJoin = 'round'; TOUR_POWER[k].sym(); x.restore(); py += 39; }
    kartenLeiste(TOUR_VERB, this.verb, 428);
    if (this.eier) { x.fillStyle = 'rgba(43,23,10,.72)'; rr(8, 55 + tief, 80, 20, 10); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = i < this.eier ? '#FFF6E0' : 'rgba(255,255,255,.18)'; x.beginPath(); x.ellipse(43 + i * 7.6, 65 + tief, 3, 4.4, 0, 0, 7); x.fill(); } text('Eier', 13, 65.5 + tief, { gr: 10.5, farbe: '#FFF1C2', ausr: 'left', schat: false }); }
    if (this.aufRoute() === 'eng') { x.fillStyle = 'rgba(200,55,42,.92)'; rr(290, 55, 62, 20, 10); x.fill(); text('Doppelt', 321, 65.5, { gr: 11, farbe: '#FFFFFF', schat: false }); }
    // Auftrag
    const a = this.auftrag; if (a) { const s = a.fertig ? `Geschafft! Körner jetzt x${this.faktor}` : `${a.text}  ${Math.min(a.n, this.st[a.stat] - a.von)}/${a.n}`; x.font = '800 10.5px "Plus Jakarta Sans", system-ui, sans-serif'; const w = x.measureText(s).width + 18; x.fillStyle = a.fertig ? 'rgba(47,122,71,.92)' : 'rgba(43,23,10,.72)'; rr(352 - w, 32, w, 20, 10); x.fill(); text(s, 352 - w / 2, 42.5, { gr: 10.5, farbe: '#FFF1C2', schat: false }); }
    // Meldungen: eine kleine Zeile im Himmel, nie über der Straße (Version 304)
    const zeile = (s, al, f = 'rgba(43,23,10,.74)', tf = '#FFF1C2', art = '') => { x.save(); x.globalAlpha = klemm(al, 0, 1); x.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif'; const pf = art ? 20 : 0, w = Math.min(336, x.measureText(s).width + 24 + pf); rr(180 - w / 2, 84, w, 24, 12); x.fillStyle = f; x.fill(); if (art) { x.strokeStyle = '#FFC72C'; x.lineWidth = 1.4; x.stroke(); const u = Math.sin(t * 7) * 2.4; x.translate(180 - w / 2 + 17, 96); x.rotate({ hoch: -Math.PI / 2, runter: Math.PI / 2, quer: Math.floor(t * 1.6) % 2 ? Math.PI : 0 }[art]); x.translate(u, 0); x.strokeStyle = '#FFC72C'; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-6, 0); x.lineTo(5, 0); x.moveTo(1, -4); x.lineTo(5, 0); x.lineTo(1, 4); x.stroke(); x.restore(); x.save(); x.globalAlpha = klemm(al, 0, 1); } text(s, 180 + pf / 2, 96.5, { gr: 12, farbe: tf, schat: false }); x.restore(); };
    const h = this.hinweis, wh = this.wetterHinweis;
    if (h && this.modus === 'fahrt' && laeuft) zeile(h.t, h.z / .35, 'rgba(43,23,10,.86)', '#FFE9B0', h.art);
    else if (this.szene < 2.2 && this.filialen > 0) zeile(this.lieferText || `Geliefert! Filiale ${this.filialen}  +150`, (2.2 - this.szene) / .3, 'rgba(47,122,71,.92)', '#FFFFFF');
    else if (this.meldung && laeuft) zeile(this.meldung.t, this.meldung.z / .3, this.meldung.gut ? 'rgba(43,23,10,.8)' : 'rgba(178,44,32,.92)', '#FFFFFF');
    else if (wh && wh.z > 0 && laeuft) zeile(wh.s ? `${wh.t} · ${wh.s}` : wh.t, Math.min(wh.z / .4, (1.8 - wh.z) / .3 + .0001));
  },
};
