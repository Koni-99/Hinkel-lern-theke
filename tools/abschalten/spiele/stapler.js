// ═══ Brot-Stapler: Brote schwingen oben, Tippen lässt sie fallen, Überstand bricht ab ═══
// Version 298: Reise nach oben (Welt und Brote in stapler-welt.js), Kran mit Teigi, Bewegungen, Wind, wackelnder Turm, Aufträge, Wahl, Fest alle 10 Brote, Fahrt am Turm entlang
const STAP_BRETT = 410;             // Oberkante des Brotbretts (Welt-y)
/** Jede Brotsorte stapelt sich anders: Höhe, Breite (Faktor), Spielraum für „Perfekt“, Schwung, Abbröseln beim Überstand */
const STAP_TYP = {
  laib: { name: 'Laib', h: 38, breite: 1, tol: 7, schwung: 1, broesel: 0 },
  stuten: { name: 'Stuten', h: 40, breite: 1, tol: 9, schwung: .9, broesel: 0 },
  kasten: { name: 'Mehrkorn', h: 34, breite: 1, tol: 7, schwung: .95, broesel: 0 },
  baguette: { name: 'Baguette', h: 24, breite: 1.24, tol: 5, schwung: 1.18, broesel: 0 },
  brezel: { name: 'Brezel', h: 30, breite: 1, tol: 6, schwung: 1.06, broesel: 4 },
  broetchen: { name: 'Brötchen', h: 26, breite: 1, tol: 6, schwung: 1.1, broesel: 0 },
};
const STAP_SCHWER = { baguette: true, brezel: true, broetchen: true };
const STAP_MAX = 136;

function stap_rekordHoehe(){ try { return Number(localStorage.getItem('lt_abschalten_stapler_hoehe')) || 0; } catch { return 0; } }
function stap_rekordHoeheSetzen(n){ try { if (n > stap_rekordHoehe()) localStorage.setItem('lt_abschalten_stapler_hoehe', String(n)); } catch {} }

/** Geist: blasse Markierung, wie hoch der beste Versuch zur gleichen Zeit war */
function stap_geistSchild(px, py, txt, pfeil){
  x.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif'; const w = x.measureText(txt).width + (pfeil ? 30 : 20);
  rr(px - w, py - 11, w, 22, 11); x.fillStyle = 'rgba(52,72,110,.82)'; x.fill();
  x.strokeStyle = 'rgba(205,228,255,.75)'; x.lineWidth = 1; x.stroke();
  if (pfeil) { const ax = px - w + 12, d = pfeil; x.fillStyle = '#DDEBFF'; x.beginPath(); x.moveTo(ax, py - 6 * d); x.lineTo(ax - 5, py + 3 * d); x.lineTo(ax + 5, py + 3 * d); x.closePath(); x.fill(); }
  text(txt, px - w / 2 + (pfeil ? 5 : 0), py + .5, { gr: 11.5, farbe: '#EEF5FF', schat: false });
}

// ── Powerups (Karten bei 5, 15, 25 … Broten, besondere Brote zum Stapeln) ──
const STAP_VERB = {
  ruhig: { n: 'Ruhige Hand', z: ['Brot schwingt', '12 % langsamer'], max: 2, sym: () => SYM.uhr() },
  genau: { n: 'Gutes Auge', z: ['Perfekt klappt', 'etwas leichter'], max: 2, sym: () => SYM.ziel() },
  netz: { n: 'Auffangnetz', z: ['Einmal daneben', 'wird gerettet'], max: 2, sym: () => SYM.netz() },
  bonus: { n: 'Goldene Kruste', z: ['+50 % Bonus', 'für Perfekt'], max: 2, sym: () => SYM.stern() },
  hefe: { n: 'Mehr Hefe', z: ['Geht schon nach', '2× Perfekt auf'], max: 1, sym: () => SYM.breit() },
  glueck: { n: 'Glückstüte', z: ['Besondere Brote', 'kommen öfter'], max: 2, sym: () => SYM.blitz() },
  fest: { n: 'Fester Stand', z: ['Weniger Wackeln', 'und weniger Wind'], max: 2, sym: () => SYM.schild() },
};
const STAP_POWER = { breit: { k: 'Hefeteig: macht breiter', sym: () => SYM.breit() }, langsam: { k: 'Zeitlupe: 3 Brote langsam', sym: () => SYM.uhr() }, guss: { k: 'Zuckerguss: klebt perfekt', sym: () => SYM.stern() } };
/** Sicher oder riskant? (bei 12, 22, 32 … Broten) */
const STAP_WAHL = {
  sicher: [
    { k: 'breiter', n: 'Hefekissen', z: ['Der Turm wird', 'sofort breiter'], sym: () => SYM.breit() },
    { k: 'ruhe', n: 'Ruhige Kette', z: ['4 Brote schwingen', 'langsamer'], sym: () => SYM.uhr() },
    { k: 'stand', n: 'Stützbalken', z: ['Turm steht still', 'und +20 Punkte'], sym: () => SYM.schild() },
  ],
  riskant: [
    { k: 'eil', n: 'Eilauftrag', z: ['4 Brote schneller,', 'jedes zählt +20'], sym: () => SYM.blitz() },
    { k: 'drei', n: 'Dreierturm', z: ['3 Brote auf einmal,', 'schwingt schneller'], sym: () => { stap_vorbeiBrot('krusti', 38, 13, 0, 12); stap_vorbeiBrot('laib', 38, 13, 0, 0); stap_vorbeiBrot('krusti', 38, 13, 0, -12); } },
    { k: 'kuer', n: 'Meisterstück', z: ['Perfekt: +60, breiter.', 'Sonst bricht mehr ab'], sym: () => SYM.stern() },
  ],
};
/** Kleine Aufträge während der Runde: t Text, ziel, rest = so viele Brote Zeit, zeit = Sekunden */
const STAP_AUFTRAG = {
  p1: { t: '1× perfekt', ziel: 1, rest: 3, lohn: 15 },
  p2: { t: '2× am Stück', ziel: 2, rest: 5, lohn: 25 },
  p3: { t: '3× perfekt', ziel: 3, rest: 5, lohn: 30 },
  genau: { t: '4× kaum Krümel', ziel: 4, rest: 5, lohn: 20 },
  flott: { t: '4 Brote flott', ziel: 4, zeit: 9, lohn: 20 },
  sorte: { t: '', ziel: 1, rest: 2, lohn: 30 },
};
const STAP_HINWEIS = {
  auftrag: ['Oben rechts: ein kleiner Auftrag für', 'Extra-Punkte. 3 geschafft = 1 Auffangnetz.'],
  kran: ['Der Kran fährt jetzt gleichmäßig', 'hin und her.'],
  pendel: ['Das Brot pendelt jetzt am langen Seil.', ''],
  fall: ['Das Brot sinkt am Fallschirm.', 'Tippen kappt die Schnur.'],
  schweb: ['Hier oben schwebt das Brot', 'fast schwerelos.'],
  wind: ['Wind! Achte auf den Schatten:', 'Genau dort landet das Brot.'],
  wackel: ['Der Turm wackelt.', 'Perfekt setzen beruhigt ihn.'],
  schief: ['Schief! Das oberste Brot liegt schräg:', 'Das nächste rutscht zur Seite.'],
  rett: ['Rettungs-Baguette! Triff ungefähr die', 'Mitte, dann ist der Turm wieder breit.'],
  serie: ['Goldene Serie! Jedes perfekte Brot', 'bringt jetzt noch mehr Punkte.'],
};

SPIELE.stapler = {
  key: 'stapler', name: 'Brot-Stapler', kurz: 'Stapeln',
  anleitung: 'Tippe, damit das Brot fällt. Was übersteht, bricht ab. Genau mittig ist „Perfekt“ und macht den Turm wieder breiter. Von der Backstube bis zu den Sternen!',
  startKnopf: ['Turm des Tages', () => stap_tagZeigen()],
  meisterText: 'Schmaler Turm, schnelle Brote, ohne Karten und Netze. Eigener Meister-Rekord.',
  dauerText(){ return 'Ohne Verlieren: Daneben ist nicht schlimm. Mit „Fertig“ hörst du auf. Zählt nicht für den Rekord.'; },
  /** Turm des Tages: der Zufall ist für alle gleich */
  mitTag(k, fn){ if (!this.tages) return fn(); const r = Math.random; Math.random = schl_gen(stap_tagSamen() + k * 7919); try { return fn(); } finally { Math.random = r; } },
  start(){
    this.stapel = [{ art: 'brett', typ: 'stuten', l: 112, r: 248, fx: 180, fw: 136, h: 0, y: STAP_BRETT, glanz: 0 }];
    this.oben = this.obenW = STAP_BRETT; this.kamera = 0; this.zeit = 0;
    this.perfekt = 0; this.bonus = 0; this.anzahl = 0; this.stuecke = []; this.tot = -1; this.fertig = false; this.frageIn = -1;
    this.rekordH = stap_rekordHoehe(); this.rekordGezeigt = false;
    this.gem = typeof rundeGemuetlich !== 'undefined' ? rundeGemuetlich : (typeof GEMUETLICH !== 'undefined' && GEMUETLICH);
    this.meister = !this.gem && !!MEISTER; this.tages = !!this.tagWunsch && !this.gem && !this.meister; this.schief = null; this.schiefIn = 24; this.rettAb = 8;
    if (this.meister) Object.assign(this.stapel[0], { l: 126, r: 234 });
    this.zielZeile = null; this.zielSchaetzen();
    // Geister-Lauf: Zeitpunkte (Zehntelsekunden), zu denen im besten Versuch ein Brot lag
    this.landeZeiten = [];
    const gd = !this.gem && !this.tages && !this.meister && typeof geistLesen === 'function' ? geistLesen('stapler') : null;
    this.geist = gd && Array.isArray(gd.t) && gd.t.length > 1 ? { t: gd.t, e: gd.e || gd.t[gd.t.length - 1] + 20, aus: false } : null;
    this.goldZeit = zufall(15, 40);
    this.folge = []; this.naechste = null; this.verb = {}; this.netzRest = 0; this.langsamN = 0; this.kartenIn = 0;
    // Version 298
    this.unruh = 0; this.swPh = 0; this.stoss = 0; this.stossT = 9; this.druckT = 9; this.lupe = 0; this.wellen = []; this.plan = [];
    this.wind = null; this.windIn = this.meister ? 6 : this.mitTag(1, () => ganz(13, 16)); this.bew = 'schiene'; this.bewRest = 0; this.bewSchon = { schiene: 1 };
    this.wahl = null; this.wahlIn = 0; this.eilN = 0; this.dreiN = 0; this.kuerN = 0; this.auftrag = null; this.auftragIn = 2; this.auftragN = 0; this.auftragAlt = '';
    this.fest = null; this.hinweis = null; this.fahrt = null; this.vorbei = []; this.vorbeiIn = 2; this.katze = 60; this.katzeV = 0; this.jubel = 0;
    this.neuesBrot(this.meister ? 108 : STAP_MAX);
  },
  /** Faire Reihenfolge: erst nur Laib und Stuten, nie zwei schwierige direkt hintereinander am Anfang */
  sorteWaehlen(i){
    if (i < 4) return Math.random() < .5 ? 'laib' : 'stuten';
    const f = this.folge, l1 = f[f.length - 1], l2 = f[f.length - 2];
    const ohneSchwer = (STAP_SCHWER[l1] && (i < 14 || STAP_SCHWER[l2]));
    const topf = ohneSchwer ? ['laib', 'laib', 'stuten', 'kasten'] : ['laib', 'laib', 'stuten', 'stuten', 'kasten', 'kasten', 'baguette', 'baguette', 'brezel', 'brezel', 'broetchen'];
    return topf[ganz(0, topf.length - 1)];
  },
  /** Wie bewegt sich das Brot? Immer ein paar Brote lang gleich, Neues kommt Stück für Stück dazu */
  bewegungWaehlen(n){
    if (n < 8) return 'schiene';
    if (this.bewRest > 0) { this.bewRest--; return this.bew; }
    const topf = ['kran', 'pendel']; if (n < 36) topf.push('schiene'); if (n >= 20 && !this.gem) topf.push('fall'); if (n >= 32) topf.push('schweb');
    const neu = topf.find((b) => !this.bewSchon[b]), rest = topf.filter((b) => b !== this.bew);
    this.bew = neu || rest[ganz(0, rest.length - 1)]; this.bewRest = ganz(2, 3);
    if (!this.bewSchon[this.bew]) { this.bewSchon[this.bew] = 1; this.zeigeHinweis(this.bew); }
    return this.bew;
  },
  neuesBrot(w){ this.mitTag(10 + this.anzahl, () => this.neuesBrotBauen(w)); },
  neuesBrotBauen(w){
    const n = this.anzahl;
    const rett = w < 46 && n >= this.rettAb && !this.gem && !this.meister && !this.dreiN && !this.kuerN; if (rett) { this.rettAb = n + 15; this.zeigeHinweis('rett'); }
    const typ = rett ? 'baguette' : this.dreiN ? 'laib' : this.naechste || this.sorteWaehlen(n);
    this.folge.push(typ); this.naechste = this.sorteWaehlen(n + 1); this.vorschauT = 0;
    if (this.auftrag && this.auftrag.id === 'sorte' && !this.auftrag.kam) { this.naechste = this.auftrag.typ; this.auftrag.kam = true; }
    const T = STAP_TYP[typ], art = typ === 'laib' ? (Math.random() < .5 ? 'laib' : 'krusti') : typ;
    const bw = rett ? 104 : typ === 'baguette' ? Math.min(STAP_MAX + 24, w * T.breite + 6) : w;
    // Wind: ab etwa 14 Broten, immer ein paar Brote lang
    if (this.wind && --this.wind.rest <= 0) { this.wind = null; this.windIn = n + ganz(4, 7); }
    else if (!this.wind && !this.gem && n >= this.windIn) { this.wind = { st: (Math.random() < .5 ? -1 : 1) * zufall(.7, 1.3), rest: ganz(3, 5), t: 0 }; this.zeigeHinweis('wind'); }
    // Schiefer Untergrund: weiter oben liegt das oberste Brot ab und zu schräg
    if (this.schief && --this.schief.rest <= 0) { this.schief = null; this.schiefIn = n + ganz(5, 9); }
    else if (!this.schief && !this.gem && !this.wind && n >= this.schiefIn) { this.schief = { st: Math.random() < .5 ? -1 : 1, rest: ganz(2, 3), t: 0 }; this.zeigeHinweis('schief'); }
    const bew = rett || this.dreiN ? 'schiene' : this.bewegungWaehlen(n);
    const links = n % 2 === 0;
    let omega = (this.meister ? 1.35 : 1) * (this.gem ? 1.3 : (Math.min(4.35, 1.85 + n * .1) + Math.max(0, n - 34) * .02)) * (this.gem ? 1 : T.schwung) * (1 - .12 * ((this.verb && this.verb.ruhig) || 0)) * (this.langsamN > 0 ? .6 : 1) * ({ kran: 1.5, fall: 1.1, schweb: .95 }[bew] || 1);
    if (this.langsamN > 0) this.langsamN--;
    this.akt = { typ, art, w: bw, h: T.h, bew, ph: links ? -Math.PI / 2 : Math.PI / 2, omega, zustand: 'haengt', sperre: .32, ein: 0, y: 0, vy: 0, dy: 0, mohn: art === 'krusti' && Math.random() < .3 };
    const a = this.akt;
    if (rett) { a.rett = true; a.omega *= .85; }
    if (this.dreiN) { this.dreiN = 0; Object.assign(a, { teile: 3, h: 66, omega: omega * 1.2 }); }
    if (this.kuerN) { this.kuerN = 0; a.kuer = true; }
    if (this.eilN > 0) { this.eilN--; a.eil = true; a.omega *= 1.3; }
    a.x = this.pendelX(a);
    // besonderes Brot (Powerup), nicht am Anfang
    if (n >= 5 && !a.teile && !a.kuer && !a.rett && !this.meister && Math.random() < .1 * (1 + .6 * ((this.verb && this.verb.glueck) || 0))) { const arten = Object.keys(STAP_POWER); a.pw = arten[ganz(0, arten.length - 1)]; }
  },
  pendelX(a){
    const amp = Math.max(40, W / 2 - a.w / 2 - 14), s = Math.sin(a.ph);
    return W / 2 + amp * (a.bew === 'kran' ? Math.asin(s) * 2 / Math.PI : a.bew === 'fall' ? s * .82 : s);
  },
  /** senkrechte Bewegung über der normalen Hängehöhe (nach unten positiv) */
  pendelY(a){ return a.bew === 'pendel' ? 8 - 26 * Math.sin(a.ph) ** 2 : a.bew === 'schweb' ? Math.sin(a.ph * 2) * 13 : a.bew === 'fall' ? Math.min(82, a.dy) : 0; },
  hangY(){ return this.obenW - 96 - this.akt.h / 2; },
  top(){ return this.stapel[this.stapel.length - 1]; },
  punkte(){ return this.anzahl * 10 + this.bonus; },
  aktuellePunkte(){ return this.punkte(); },
  meter(){ return Math.round((STAP_BRETT - this.oben) / 17); },
  geistDaten(){ return this.landeZeiten && this.landeZeiten.length > 1 ? { v: 1, t: this.landeZeiten, e: Math.round(this.zeit * 10) } : null; },
  /** Wie viele Brote lagen im besten Versuch nach der gleichen Zeit? */
  geistBrote(){ const g = this.geist; if (!g || g.aus) return -1; const z = this.zeit * 10; let n = 0; while (n < g.t.length && g.t[n] <= z) n++; return n; },
  medaillen: [150, 500, 1200],
  /** Höhe (in Broten) grob schätzen, bei der der nächste Kollegen-Rekord erreicht wäre */
  zielSchaetzen(){
    const z = !this.gem && typeof naechstesZiel === 'function' && typeof spiel !== 'undefined' && spiel === this ? naechstesZiel(this.punkte()) : null;
    if (!z) { this.zielZeile = null; return; }
    const rate = this.anzahl > 3 ? Math.max(10, this.punkte() / this.anzahl) : 14;
    this.zielZeile = { name: z.name, n: this.anzahl + Math.max(1, Math.ceil((z.punkte - this.punkte()) / rate)) };
  },
  spaeter(sek, fn){ this.plan.push({ t: sek, fn }); },
  /** Kurzer Hinweis beim allerersten Mal (pro Handy einmal) */
  zeigeHinweis(id){ const k = 'lt_stapler_h_' + id; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { if (this.hinweis) return; } this.hinweis = { id, t: 0 }; },

  // ── Wackeln und Wind ──
  /** Wie weit die Turmspitze gerade zur Seite steht (vor = in so vielen Sekunden) */
  schwank(vor = 0){
    if (ohneBewegung) return 0;
    const f = 1 - .35 * (this.verb.fest || 0), n = this.anzahl;
    const amp = (this.unruh * Math.min(1, n / 10) * 12 + (n > 20 ? Math.min(2.5, (n - 20) * .1) : 0)) * f * (this.gem ? .4 : 1);
    const st = this.stossT + vor;
    return amp * Math.sin(this.swPh + vor * 1.7) + this.stoss * Math.exp(-st * 5) * Math.sin(st * 16);
  },
  windPx(){ return this.wind ? this.wind.st * 17 * (1 - .4 * (this.verb.fest || 0)) : 0; },
  /** Wind und schiefer Untergrund zusammen: so weit neben dem Seil landet das Brot */
  schiefPx(){ return this.schief ? this.schief.st * 13 * (1 - .3 * (this.verb.fest || 0)) : 0; },
  versatz(){ return this.windPx() + this.schiefPx(); },
  /** Abstand der Landestelle zur Turmmitte, wenn in „vor“ Sekunden getippt wird */
  zielAbstand(vor = 0){ const a = this.akt, t = this.top(), b = { ...a, ph: a.ph + a.omega * vor }; return this.pendelX(b) + this.versatz() - (t.l + t.r) / 2 - this.schwank(vor + .2); },

  runter(p){
    if (this.wahl) { this.wahlTippen(p); return; }
    if (this.gem && this.anzahl >= 1 && this.tot < 0 && p.x > 268 && p.y > 446 && p.y < 492) { this.tot = 0; this.wind = null; this.hinweis = null; brumm(20); return; }
    if (this.tot >= 0) { if (this.fahrt && this.tot > 1.2) this.fahrt.t = Math.max(this.fahrt.t, this.fahrt.t < this.fahrt.d ? this.fahrt.d : 99); return; }
    const a = this.akt;
    if (!a || a.zustand !== 'haengt' || a.sperre > 0) return; // gerade erst erschienen: Doppeltippen zählt nicht
    this.loslassen();
  },
  loslassen(){ const a = this.akt; a.y0 = a.y = this.hangY() + this.pendelY(a); a.x0 = a.x; a.zustand = 'faellt'; a.vy = 260; this.seilWeg = 1; },
  taste(k){ if (this.wahl) { if (k === 'ArrowLeft') this.wahlTippen({ x: 90, y: 250 }); if (k === 'ArrowRight') this.wahlTippen({ x: 270, y: 250 }); return; } if (k === ' ' || k === 'ArrowDown' || k === 'Enter') this.runter({ x: W / 2, y: H / 2 }); },

  // ── Sicher oder riskant ──
  wahlOeffnen(){ this.mitTag(5000 + this.anzahl, () => this.wahlBauen()); },
  wahlBauen(){ const z = (l) => l[ganz(0, l.length - 1)]; this.wahl = { l: [z(STAP_WAHL.sicher), z(STAP_WAHL.riskant)], t: 0, gew: -1, gt: 0 }; brumm(20); },
  wahlTippen(p){
    const w = this.wahl; if (!w || w.gew >= 0 || w.t < .45 || !p || p.y < 130 || p.y > 350) return;
    w.gew = p.x < W / 2 ? 0 : 1; brumm(25); teilchen(w.gew ? 268 : 92, 200, { n: 22, form: 'stern', tempo: 190, farben: w.gew ? ['#FF9A4A', '#FFE08A'] : ['#8FD08A', '#FFF1B8'] });
  },
  wahlFertig(k){
    const t = this.top();
    if (k === 'breiter') this.verbreitern(16, 'Hefekissen: breiter!');
    else if (k === 'ruhe') this.langsamN = 4;
    else if (k === 'stand') { this.unruh = 0; this.bonus += 20; schwebText('Turm steht still  +20', W / 2, 250, F.gruen, 18); }
    else if (k === 'eil') { this.eilN = 4; this.zeigeText('Eilauftrag: 4 Brote', '#C7502A'); }
    else if (k === 'drei') this.dreiN = 1;
    else if (k === 'kuer') this.kuerN = 1;
    this.neuesBrot(t.r - t.l); this.akt.sperre = .4;
  },
  zeigeText(tx, f = F.braun, dy = 0){ schwebText(tx, W / 2, 262 + dy, f, 18); },
  /** Oberstes Brot (und das hängende) breiter machen, Mitte bleibt */
  verbreitern(px, tx, mind = 0){
    const t = this.top(), m = (t.l + t.r) / 2, nw = Math.min(STAP_MAX, Math.max(t.r - t.l + px, mind)); if (nw <= t.r - t.l) return;
    t.fx = m; t.fw = nw; t.l = m - nw / 2; t.r = m + nw / 2; t.auf = 1; mehlWolke(m, this.oben + this.kamera + 10, 12); if (tx) schwebText(tx, W / 2, this.oben + this.kamera - 40, F.gruen, 18);
    const a = this.akt; if (a && a.zustand === 'haengt') { a.w = a.typ === 'baguette' && !a.gold ? Math.min(STAP_MAX + 24, nw * STAP_TYP.baguette.breite + 6) : nw; a.x = this.pendelX(a); }
  },

  // ── Aufträge ──
  auftragNeu(){ this.mitTag(9000 + this.anzahl, () => this.auftragBauen()); },
  auftragBauen(){
    const n = this.anzahl, m = n < 5 ? ['p1'] : ['p2', 'p3', 'genau', 'sorte', 'p1'].concat(this.gem ? [] : ['flott']).filter((k) => k !== this.auftragAlt), id = m[ganz(0, m.length - 1)], D = STAP_AUFTRAG[id];
    this.auftrag = { id, t: D.t, ziel: D.ziel, rest: D.rest || 0, zeit: D.zeit || 0, lohn: D.lohn, stand: 0, da: 0, fertig: 0 }; this.auftragAlt = id;
    if (id === 'sorte') { const typ = ['stuten', 'brezel', 'baguette', 'kasten'][ganz(0, 3)]; this.auftrag.typ = typ; this.auftrag.t = `${STAP_TYP[typ].name} perfekt`; }
    this.zeigeHinweis('auftrag');
  },
  auftragBrot(perf, weg, typ){
    const a = this.auftrag;
    if (!a) { if (--this.auftragIn <= 0) this.auftragNeu(); return; }
    if (a.fertig) return;
    if (a.id === 'p1' || a.id === 'p3') a.stand += perf ? 1 : 0; else if (a.id === 'p2') a.stand = perf ? a.stand + 1 : 0; else if (a.id === 'genau') a.stand += weg < 10 ? 1 : 0; else if (a.id === 'flott') a.stand++; else if (a.id === 'sorte' && typ === a.typ && perf) a.stand++;
    if (a.rest) a.rest--;
    if (a.stand >= a.ziel) {
      a.fertig = 1; a.weg = 1.5; this.auftragN++; this.bonus += a.lohn; brumm(35); teilchen(294, 88, { n: 18, form: 'stern', farben: ['#7DBE6E', '#FFC72C', '#FFFFFF'], tempo: 150 }); schwebText(`+${a.lohn}`, 294, 128, F.gruen, 18);
      if (this.auftragN % 3 === 0 && !this.meister) { this.netzRest++; this.spaeter(.7, () => this.zeigeText('3 Aufträge: +1 Auffangnetz', '#3E6FB5')); }
    } else if (!a.zeit && a.rest <= 0) { a.fertig = -1; a.weg = 1.2; }
  },

  landen(){
    const a = this.akt, t = this.top(), cy = this.oben - a.h / 2, S = this.schwank(); a.x -= S;
    const tm = (t.l + t.r) / 2;
    let al = a.x - a.w / 2, ar = a.x + a.w / 2, l = Math.max(al, t.l), r = Math.min(ar, t.r);
    const sy = cy + this.kamera;
    if (r - l < 4 && this.netzRest > 0) { this.netzRest--; a.x = tm; al = a.x - a.w / 2; ar = a.x + a.w / 2; l = Math.max(al, t.l); r = Math.min(ar, t.r); schwebText('Auffangnetz!', W / 2, sy - 60, '#3E6FB5', 22); }
    if (r - l < 4) {
      // Daneben: Brot kippt herunter
      const kippt = a.x < tm ? -1 : 1;
      this.bruch(a, al, ar, cy, kippt * 90, kippt * 3.2);
      if (this.gem) { this.perfekt = 0; this.stoss = kippt * 3; this.stossT = 0; brumm(20); schwebText('Macht nichts', W / 2, sy - 60, F.braun, 20); this.neuesBrot(t.r - t.l); return; }
      this.tot = 0; this.wind = null; this.hinweis = null; this.unruh = Math.min(1, this.unruh + .4); this.stoss = kippt * 6; this.stossT = 0; wackeln(8); blitz(.25, '255,200,180'); brumm(70);
      schwebText('Daneben!', W / 2, sy - 60, F.rot, 24);
      stap_rekordHoeheSetzen(this.anzahl);
      return;
    }
    const neu = { typ: a.typ, art: a.art, h: a.h, mohn: a.mohn, y: cy, glanz: 0, wackel: a.typ === 'brezel' ? 1 : 0 };
    const dx = a.x - tm, T = STAP_TYP[a.typ] || STAP_TYP.laib, vorher = this.anzahl;
    // Spielraum: Sorte selbst, dazu die Fläche darunter (Stuten eben, Brezel uneben)
    let tol = Math.max(3, T.tol + (t.typ === 'stuten' ? 2 : t.typ === 'brezel' ? -2 : 0)) + 2 * (this.verb.genau || 0) - Math.min(3, Math.max(0, vorher - 25) * .08);
    if (a.pw === 'guss') tol = Math.max(tol, 20); if (this.meister) tol = Math.max(3, tol - 1.5); if (a.rett) tol = 24;
    const perf = Math.abs(dx) < tol; let weg = 0;
    this.druckT = 0; this.stoss = klemm(dx * .25, -4, 4); this.stossT = 0;
    if (perf) {
      // Perfekt: einrasten, nichts bricht ab
      this.perfekt++; if (typeof statMax === 'function') statMax('perfektFolge', this.perfekt);
      const P = this.perfekt, gold = P >= 5;
      neu.fx = tm; neu.fw = a.w; neu.l = a.rett ? tm - a.w / 2 : Math.max(tm - a.w / 2, t.l); neu.r = a.rett ? tm + a.w / 2 : Math.min(tm + a.w / 2, t.r); if (a.rett) this.spaeter(.2, () => this.zeigeText('Gerettet! Wieder breit', F.gruen)); if (gold) neu.edel = true;
      if (neu.r - neu.l < a.w - 1) { // langes Baguette: Enden brechen sauber ab
        this.bruch({ ...a, x: tm }, tm - a.w / 2, neu.l, cy, -60, -3); this.bruch({ ...a, x: tm }, neu.r, tm + a.w / 2, cy, 60, 3); this.kruemel(neu.l + S, sy); this.kruemel(neu.r + S, sy);
      }
      neu.glanz = 1; this.unruh = Math.max(0, this.unruh - .22); this.jubel = 1;
      const bon = Math.round(Math.min(25, P * 5) * (1 + .5 * (this.verb.bonus || 0))) + (gold ? 3 : 0) + (P >= 12 ? 20 : P >= 8 ? 10 : 0); this.bonus += bon; if (P === 8 || P === 12) this.spaeter(.35, () => schwebText(P === 8 ? 'Brote zählen doppelt' : 'Brote zählen dreifach', W / 2, 168, '#B8860B', 20));
      blitz(gold ? .26 : .16, '255,225,140'); brumm(25); if (P >= 4 && !ohneBewegung) this.lupe = .2;
      for (let i = 0; i < Math.min(3, P); i++) this.wellen.push({ x: tm + S, y: cy, w: neu.r - neu.l, h: a.h, t: -i * .11, f: gold ? '255,214,70' : P >= 3 ? '255,170,80' : '255,246,214' });
      teilchen(tm + S, sy, { n: 16 + Math.min(16, P * 3), form: 'stern', tempo: 170 + Math.min(120, P * 15), groesse: [2.5, 5.5], leben: [.5, .9], schwer: 260 });
      schwebText(P > 1 ? `Perfekt ×${P}  +${10 + bon}` : `Perfekt! +${10 + bon}`, W / 2, sy - 56, '#B07A00', Math.min(27, 21 + P));
      if (P === 5) { this.zeigeHinweis('serie'); this.spaeter(.35, () => schwebText('Goldene Serie!', W / 2, 168, '#B8860B', 25)); }
      if (P % (this.verb.hefe ? 2 : 3) === 0) {
        // Brot geht auf: wird breiter
        const nw = Math.min(STAP_MAX, a.w + 16);
        if (nw > a.w) { neu.fw = nw; neu.l = tm - nw / 2; neu.r = tm + nw / 2; neu.auf = 1; mehlWolke(tm + S, sy - 10, 12); this.spaeter(.26, () => { schwebText('Geht auf! Breiter', W / 2, sy - 92, F.braun, 20); brumm(30); }); }
      }
    } else {
      if (this.perfekt >= 5) this.zeigeText('Goldene Serie vorbei', F.braun, -40);
      this.perfekt = 0;
      // Brezel ist luftig: an der Bruchstelle bröselt noch etwas mehr ab. Meisterstück ebenso.
      const br = T.broesel + (a.kuer ? 6 : 0);
      if (br) { if (al < l - .5) l = Math.min(r - 6, l + br); if (ar > r + .5) r = Math.max(l + 6, r - br); if (a.kuer) { l = Math.min(r - 10, l + 3); r = Math.max(l + 6, r - 3); } }
      neu.fx = a.x; neu.fw = a.w; neu.l = l; neu.r = r; weg = Math.max(l - al, ar - r);
      this.unruh = Math.min(1, this.unruh + klemm(Math.abs(dx) / a.w * 1.1, .07, .45)); if (this.unruh > .5 && vorher > 9) this.zeigeHinweis('wackel');
      // Überstand bricht ab
      if (al < l - .5) { this.bruch(a, al, l, cy, -50 - (l - al) * .6, -zufall(2.5, 4.5)); this.kruemel(l + S, sy); }
      if (ar > r + .5) { this.bruch(a, r, ar, cy, 50 + (ar - r) * .6, zufall(2.5, 4.5)); this.kruemel(r + S, sy); }
      if (Math.abs(dx) < tol + 4) schwebText('Ganz knapp! +10', a.x + S, sy - 40, '#C7702A', 18); else schwebText('+10', a.x + S, sy - 40, F.gruen, 18);
    }
    if (a.gold) {
      neu.gold = true; this.bonus += 50;
      if (typeof goldGefangen === 'function') goldGefangen(a.x + S, sy);
      schwebText('+50', a.x + S, sy - 70, '#B07A00', 20);
    }
    if (a.pw === 'breit') { const m = (neu.l + neu.r) / 2, nw = Math.min(STAP_MAX, neu.r - neu.l + 26); neu.l = m - nw / 2; neu.r = m + nw / 2; neu.fx = m; neu.fw = Math.max(neu.fw, nw); neu.auf = 1; schwebText('Hefeteig: breiter!', W / 2, sy - 92, F.gruen, 18); }
    if (a.pw === 'langsam') { this.langsamN = 3; schwebText('Zeitlupe für 3 Brote', W / 2, sy - 92, '#3E6FB5', 18); }
    if (a.pw) { teilchen(a.x + S, sy, { n: 20, form: 'stern', tempo: 180, farben: ['#FFC72C', '#FFF1B8', '#FFFFFF'] }); brumm(25); }
    if (a.eil) { this.bonus += 20; schwebText('Eilig +20', a.x + S + 60, sy - 20, '#C7502A', 16); }
    // ablegen (Dreierturm: drei Brote auf einmal)
    const teile = a.teile || 1, th = a.h / teile;
    for (let i = 0; i < teile; i++) {
      const s = teile > 1 ? { ...neu, h: th, y: this.oben - th / 2, art: i % 2 ? 'laib' : 'krusti' } : neu;
      this.stapel.push(s); this.anzahl++; this.oben -= th; this.landeZeiten.push(Math.round(this.zeit * 10)); if (typeof statPlus === 'function') statPlus('brote', 1);
    }
    if (teile > 1) schwebText('3 auf einmal! +30', W / 2, sy - 96, '#C7502A', 20);
    if (a.kuer) { if (perf) { this.bonus += 60; const n = this.top(), m = (n.l + n.r) / 2, nw = Math.min(STAP_MAX, n.r - n.l + 20); Object.assign(n, { l: m - nw / 2, r: m + nw / 2, fx: m, fw: nw, auf: 1, edel: true }); schwebText('Meisterstück! +60', W / 2, sy - 96, '#B8860B', 22); } else this.zeigeText('Meisterstück verpasst', F.braun, -30); }
    const n = this.anzahl, ueber10 = (k) => Math.floor((n - k) / 10) > Math.floor((vorher - k) / 10) && n >= k;
    if (this.rekordH && vorher <= this.rekordH && n > this.rekordH && !this.rekordGezeigt) { this.rekordGezeigt = true; this.spaeter(.4, () => { schwebText('Neue Bestmarke!', W / 2, 150, '#B07A00', 22); teilchen(W / 2, 160, { n: 24, form: 'stern', tempo: 220 }); }); }
    this.auftragBrot(perf, weg, a.typ);
    if (ueber10(10)) this.feiern(Math.floor(n / 10) * 10);
    if (ueber10(8) && !this.tages) this.frageIn = .55;
    if (ueber10(5) && !this.gem && !this.tages && !this.meister) this.kartenIn = .5;
    if (n >= 12 && ueber10(2) && !this.gem) this.wahlIn = .45;
    this.zielSchaetzen();
    if (this.gem && this.top().r - this.top().l < 60) this.verbreitern(0, 'Teigi hilft: wieder breiter', 90);
    const o = this.top(); this.neuesBrot(o.r - o.l);
    // Goldlaib: ganz selten, nicht am Anfang
    if (n >= 4 && !this.tages && this.zeit > this.goldZeit && !this.wahlIn && typeof goldKommt === 'function' && goldKommt()) {
      Object.assign(this.akt, { gold: true, goldT: 5.5, typ: 'laib', art: 'laib', h: STAP_TYP.laib.h, mohn: false, pw: null, bew: 'schiene', teile: 0, stk: null });
      if (this.akt.w > this.top().r - this.top().l) { this.akt.w = this.top().r - this.top().l; this.akt.x = this.pendelX(this.akt); }
      goldErschienen();
    }
  },
  kruemel(px, sy){ teilchen(px, sy, { n: 11, form: 'krume', farben: ['#F4D9A6', '#C27F36', '#E3AE68'], tempo: 130, schwer: 700, groesse: [2, 4.5] }); },
  /** Stück fällt mit Drehung herunter */
  bruch(a, l, r, cy, vx, vr){ if (r - l < 1) return; const S = this.schwank(); this.stuecke.push({ typ: a.typ, gold: a.gold, art: a.art, l, r, fx: a.x, fw: a.w, h: a.teile ? a.h / a.teile : a.h, mohn: a.mohn, mx: (l + r) / 2, px: (l + r) / 2 + S, py: cy, vx: vx + this.windPx() * 3, vy: -90, rot: 0, vr }); if (this.stuecke.length > 14) this.stuecke.shift(); },
  /** Alle 10 Brote: Fest mit Fahne, Punkten und etwas breiterem Turm, neuer Ort */
  feiern(n){
    const ort = STAP_ORTE.find((o) => o[0] === n); this.top().fahne = n; this.bonus += 20; this.jubel = 1.6; brumm(60);
    this.fest = { t: 0, titel: ort ? ort[1] : `${n} Brote!`, zeile: `${ort ? n + ' Brote, ' : ''}${this.meter()} m hoch  +20` };
    this.verbreitern(0, '', 40); this.spaeter(.1, () => { for (const px of [70, 290]) teilchen(px, 330, { n: 26, farben: ['#FFC72C', '#FFF1B8', '#E8534F', '#7DBE6E', '#FFFFFF'], tempo: 300, form: 'stern', groesse: [3, 6], leben: [.8, 1.4], oben: 160 }); });
  },

  tick(dt){
    if (this.lupe > 0) { this.lupe -= dt; dt *= .35; }
    const a = this.akt, n = this.anzahl;
    // Kamera fährt mit
    if (!this.fahrt) this.kamera += (Math.max(0, 330 - this.oben) - this.kamera) * Math.min(1, dt * 3.5);
    this.obenW += (this.oben - this.obenW) * Math.min(1, dt * 9);
    this.swPh += dt * 1.7; this.stossT += dt; this.druckT += dt; this.jubel = Math.max(0, this.jubel - dt * 1.3);
    for (const s of this.stapel) { if (s.wackel) s.wackel = Math.max(0, s.wackel - dt * 1.4); if (s.glanz) s.glanz = Math.max(0, s.glanz - dt * 1.1); if (s.auf) s.auf = Math.max(0, s.auf - dt * 2.5); }
    for (const p of this.stuecke) { if (p.py > STAP_BRETT + 8 && p.vy > 0 && Math.abs(p.px - 180) < 230 && (p.auf || 0) < 4) { p.auf = (p.auf || 0) + 1; p.vy *= -.38; p.vx *= .6; p.vr *= -.5; p.py = STAP_BRETT + 8; if (p.auf === 1) teilchen(p.px, p.py + this.kamera, { n: 4, form: 'krume', farben: ['#F4D9A6', '#C27F36'], tempo: 70, schwer: 600 }); } /* springt vom Tisch ab */ p.vy += 1500 * dt; p.px += p.vx * dt; p.py += p.vy * dt; p.rot += p.vr * dt; }
    this.stuecke = this.stuecke.filter((p) => p.py + this.kamera < H + 120);
    for (const w of this.wellen) w.t += dt; this.wellen = this.wellen.filter((w) => w.t < .6);
    if (this.plan.length) { const jetzt = []; for (const p of this.plan) { p.t -= dt; if (p.t <= 0) jetzt.push(p); } if (jetzt.length) { this.plan = this.plan.filter((p) => p.t > 0); jetzt.forEach((p) => this.tot < 0 && p.fn()); } }
    this.seilWeg = Math.max(0, (this.seilWeg || 0) - dt * 3);
    if (this.fest && (this.fest.t += dt) > 2.1) this.fest = null;
    if (this.hinweis && !this.fest && (this.hinweis.t += dt) > 4.4) this.hinweis = null;
    // Dinge am Himmel
    for (const o of this.vorbei) { o.px += o.v * dt; o.t += dt; if (o.kam !== undefined) o.py += (this.kamera - o.kam) * .6; o.kam = this.kamera; }
    this.vorbei = this.vorbei.filter((o) => o.px > -170 && o.px < W + 170 && o.py < H + 80 && o.py > -120);
    if ((this.vorbeiIn -= dt) <= 0) { this.vorbeiIn = zufall(3, 6); if (this.vorbei.length < 2) { const o = stap_vorbeiNeu(stap_weltHoehe(this.kamera), this.vorbeiAlt); if (o) { this.vorbeiAlt = o.art; this.vorbei.push(o); } } }

    if (this.tot >= 0) {
      this.tot += dt;
      // Fahrt am Turm entlang nach unten, dann der Höhenvergleich
      if (n >= 5 && this.tot > .9 && !this.fahrt) this.fahrt = { t: 0, von: this.kamera, d: klemm(.9 + this.kamera / 650, 1.2, 2.8) };
      if (this.fahrt) { const f = this.fahrt; f.t += dt; const q = klemm(f.t / f.d, 0, 1); this.kamera = f.von * (1 - q * q * (3 - 2 * q)); }
      if (!this.fertig && (this.fahrt ? this.fahrt.t > this.fahrt.d + 1.9 : this.tot > 1.1)) {
        this.fertig = true; if (this.tages) stap_tagMelden(this.punkte()); const v = stap_vergleich(this.meter()).hier;
        ende(this.punkte(), n === 0 ? 'Kein Brot gestapelt. Gleich nochmal!' : `${this.tages ? 'Turm des Tages: ' : ''}${n} ${n === 1 ? 'Brot' : 'Brote'} hoch gestapelt${n >= 5 ? `, ${this.meter()} Meter${v ? ` und höher als ${v[1]}` : ''}` : ''}.`);
      }
      this.hud(); return;
    }
    // Katze (Wagen) mit Teigi fährt dem Brot nach
    const kz = a.bew === 'pendel' ? W / 2 + (a.x - W / 2) * .2 : a.bew === 'fall' ? (a.x < W / 2 ? 60 : 300) : a.zustand === 'haengt' ? a.x : this.katze;
    const kv = this.katze; this.katze += (klemm(kz, 24, W - 24) - this.katze) * Math.min(1, dt * (a.ein >= 1 && a.bew !== 'fall' ? 30 : 7)); this.katzeV += ((dt > 0 ? (this.katze - kv) / dt : 0) - this.katzeV) * Math.min(1, dt * 10);
    // Pausen: Karten, Wahl, Frage
    if (this.kartenIn > 0) { this.kartenIn -= dt; if (this.kartenIn <= 0) karten(kartenAuswahl(STAP_VERB, this.verb), 'Powerup für den Stapel', (k) => { this.verb[k] = (this.verb[k] || 0) + 1; if (k === 'netz') this.netzRest++; this.akt.sperre = .4; }); }
    if (this.wahlIn > 0) { a.sperre = Math.max(a.sperre, .2); this.wahlIn -= dt; if (this.wahlIn <= 0) { this.wahlIn = 0; this.wahlOeffnen(); } }
    if (this.wahl) { const w = this.wahl; w.t += dt; if (w.gew >= 0 && (w.gt += dt) > .55) { this.wahl = null; this.wahlFertig(w.l[w.gew].k); } this.hud(); return; }
    if (this.frageIn > 0) {
      a.sperre = Math.max(a.sperre, .2); this.frageIn -= dt;
      if (this.frageIn <= 0) {
        this.frageIn = -1;
        frage((ok) => {
          if (ok) {
            this.bonus += 50; this.verbreitern(20, ''); this.jubel = 1; this.akt.sperre = .4;
            schwebText('Richtig! +50, breiteres Brot', W / 2, 250, F.gruen, 18);
            teilchen(W / 2, this.oben + this.kamera, { n: 20, form: 'stern', tempo: 180, groesse: [3, 6] });
          } else schwebText('Weiter geht\'s', W / 2, 250, F.braun, 20);
        });
      }
    }
    this.zeit += dt; if (this.wind) this.wind.t += dt;
    const au = this.auftrag;
    if (au) { au.da += dt; if (au.fertig) { au.weg -= dt; if (au.weg <= 0) { this.auftrag = null; this.auftragIn = 2; } } else if (au.zeit && (au.zeit -= dt) <= 0) { au.zeit = 0; au.fertig = -1; au.weg = 1.2; } }
    if (this.geist && !this.geist.aus && this.zeit * 10 > this.geist.e) {
      this.geist.aus = true;
      const gn = this.geist.t.length, st = this.stapel, sy = (st[gn] ? st[gn].y - st[gn].h / 2 : this.oben - (gn - n) * 32) + this.kamera;
      if (sy > 60 && sy < H) { teilchen(W - 60, sy, { n: 14, farben: ['rgba(220,235,255,.9)', 'rgba(255,255,255,.8)'], tempo: 80, groesse: [3, 7], schwer: -30, leben: [.5, .9] }); schwebText('Bester Versuch vorbei', W - 110, sy - 22, '#5B7FB8', 14); }
    }
    if (a.zustand === 'haengt' && a.gold) {
      a.goldT -= dt;
      if (a.goldT <= 0) {
        const hy = this.hangY() + this.kamera;
        teilchen(a.x, hy, { n: 18, form: 'stern', farben: ['#FFC72C', '#FFF1B8'], tempo: 140, groesse: [2, 4], schwer: -60 });
        schwebText('Goldlaib ist weg', a.x, hy - 30, '#B07A00', 16);
        const w = a.w; this.neuesBrot(w); this.akt.sperre = .5; this.hud(); return;
      }
    }
    this.vorschauT = (this.vorschauT || 0) + dt;
    if (a.zustand === 'haengt') {
      a.sperre = Math.max(0, a.sperre - dt); a.ein = Math.min(1, a.ein + dt * 4);
      a.ph += a.omega * dt; a.x = this.pendelX(a);
      if (a.bew === 'fall') { a.dy += dt * 14; if (a.dy > 80 && !a.sperre) this.loslassen(); }
    } else if (a.zustand === 'faellt') {
      a.vy += 2600 * dt; a.y += a.vy * dt;
      const weg = this.oben - a.h / 2 - a.y0; if (a.x0 !== undefined && weg > 1) a.x = a.x0 + this.versatz() * klemm((a.y - a.y0) / weg, 0, 1);
      if (a.y + a.h / 2 >= this.oben) { a.y = this.oben - a.h / 2; this.landen(); }
    }
    this.hud();
  },
  hud(){
    // nur zwei Pillen: in der Mitte sitzt der Pause-Knopf; die Perfekt-Serie steht im Bild
    setHud([{ icon: 'flagge', text: `${this.anzahl} hoch` }, { icon: 'punkte', text: this.punkte().toLocaleString('de-DE') }]);
  },

  // ── Malen ──
  malen(t){
    const kam = this.kamera || 0, st = this.stapel || [], n = st.length - 1, S = this.schwank ? this.schwank() : 0;
    const wk = stap_weltHoehe(kam); stap_himmel(wk, t);
    for (const o of this.vorbei) stap_vorbeiMalen(o, t);
    stap_haus(kam, t);
    if (this.wind && this.tot < 0) this.windMalen(t);
    if (kam < 320) { x.globalAlpha = klemm((320 - kam) / 120, 0, 1); x.fillStyle = '#FFFDF0'; for (let i = 0; i < 12; i++) { const px = (zufallFest(i) * W + t * (6 + i % 5 * 3)) % W, py = 130 + kam + ((zufallFest(i + 30) * 290 + t * (4 + i % 3 * 3)) % 290); x.fillRect(px, py, 1.6, 1.6); } x.globalAlpha = 1; }
    x.save(); x.translate(0, kam);
    if (STAP_BRETT + kam < H + 20) {
      bodenSchatten(180, STAP_BRETT + 15, 100, 7, .5); holz(98, STAP_BRETT, 164, 14, 7, '#D7A266', '#8E5A2C');
      x.fillStyle = '#5E3A1C'; x.beginPath(); x.ellipse(250, STAP_BRETT + 7, 4, 2.6, 0, 0, 7); x.fill();
    }
    // Höhenmarken links
    for (let i = 5; i < st.length; i += 5) {
      const sy = st[i].y - st[i].h / 2; if (sy + kam < 110 || sy + kam > H + UNTEN + 20) continue;
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.setLineDash([4, 5]); x.lineWidth = 1.4; x.beginPath(); x.moveTo(38, sy); x.lineTo(70, sy); x.stroke(); x.setLineDash([]);
      rr(8, sy - 10, 30, 20, 10); x.fillStyle = i % 10 ? 'rgba(43,23,10,.74)' : '#C7502A'; x.fill(); text(String(i), 23, sy + .5, { gr: 11.5, farbe: '#FFF1CF', schat: false });
    }
    this.linienMalen(kam, st);
    this.turmMalen(kam, st, n, S, t);
    // Abgebrochene Stücke fallen mit Drehung
    for (const p of this.stuecke) { x.save(); x.translate(p.px, p.py); x.rotate(p.rot); x.translate(-p.mx, -p.py); stap_stueck(p, p.py); x.restore(); }
    // Ring-Wellen bei Perfekt
    for (const w of this.wellen) if (w.t > 0) { const q = ease.aus(w.t / .6), g = q * 44; x.strokeStyle = `rgba(${w.f},${(1 - q) * .95})`; x.lineWidth = 5 * (1 - q) + 1; rr(w.x - w.w / 2 - g, w.y - w.h / 2 - g * .55, w.w + g * 2, w.h + g * 1.1, 16 + g * .5); x.stroke(); }
    x.restore();
    if (this.akt && this.tot < 0 && !this.wahl) { x.save(); x.translate(0, kam); this.kranMalen(t, S); x.restore(); }
    stap_vorne(wk, t, 330); vignette(.16);
    this.anzeigen(t, kam);
  },
  /** Bestmarke, bester Versuch (blasses Schild), Ziel eines Kollegen */
  linienMalen(kam, st){
    const gn = laeuft && this.tot < 0 ? this.geistBrote() : -1;
    const best = (sy, zeigen) => { x.strokeStyle = 'rgba(255,190,20,.95)'; x.setLineDash([7, 5]); x.lineWidth = 2.2; x.beginPath(); x.moveTo(44, sy); x.lineTo(W - 12, sy); x.stroke(); x.setLineDash([]); if (zeigen) { rr(W - 88, sy - 20, 78, 17, 8); x.fillStyle = 'rgba(43,23,10,.74)'; x.fill(); text('Bestmarke', W - 49, sy - 11, { gr: 11, farbe: '#FFD86B', schat: false }); } };
    if (this.rekordH > 0 && this.tot < 0) {
      const s = st[this.rekordH], sy = s && st.length > this.rekordH ? s.y - s.h / 2 : this.oben - (this.rekordH - this.anzahl) * 33;
      if (sy + kam > 125 && sy + kam < H + 20 && (s || laeuft)) best(sy, gn !== this.rekordH);
    }
    if (gn >= 0) {
      const sy = gn === 0 ? STAP_BRETT : st[gn] ? st[gn].y - st[gn].h / 2 : this.oben - (gn - this.anzahl) * 32, diff = gn - this.anzahl;
      if (sy + kam < 200) stap_geistSchild(W - 8, 126 - kam, `Bester Versuch +${diff}`, 1);
      else if (sy + kam > H - 40) stap_geistSchild(W - 8, H - 50 - kam, `Bester Versuch ${diff}`, -1);
      else {
        x.strokeStyle = 'rgba(90,125,180,.8)'; x.setLineDash([4, 4]); x.lineWidth = 2; x.beginPath(); x.moveTo(W * .6, sy); x.lineTo(W - 16, sy); x.stroke(); x.setLineDash([]);
        stap_geistSchild(W - 8, sy - 15, diff === 0 ? 'Bester: gleichauf' : 'Bester Versuch', 0);
      }
    }
    if (this.zielZeile && laeuft && this.tot < 0) {
      const zn = this.zielZeile.n, sy = st[zn] ? st[zn].y - st[zn].h / 2 : this.oben - (zn - this.anzahl) * 32;
      if (sy + kam > 125 && sy + kam < H) {
        x.strokeStyle = 'rgba(70,150,70,.95)'; x.setLineDash([10, 6]); x.lineWidth = 2.2; x.beginPath(); x.moveTo(44, sy); x.lineTo(W - 12, sy); x.stroke(); x.setLineDash([]);
        x.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif'; const tw = x.measureText(this.zielZeile.name).width + 34;
        rr(44, sy - 12, tw, 24, 12); x.fillStyle = linear(0, sy - 12, 0, sy + 12, [[0, '#3F8F4E'], [1, '#2A6A36']]); x.fill();
        x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(54, sy + 6); x.lineTo(54, sy - 7); x.lineTo(64, sy - 4); x.lineTo(54, sy - 1); x.fill();
        text(this.zielZeile.name, 66 + (tw - 30) / 2, sy, { gr: 12, farbe: '#FFFFFF', schat: false });
      }
    }
  },
  /** Turm: biegt sich beim Schwanken, federt beim Landen von oben nach unten durch */
  turmMalen(kam, st, n, S, t){
    let i0 = 1; while (i0 < st.length && st[i0].y + kam > H + UNTEN + 60) { st[i0].bild = st[i0].sig = null; i0++; }
    let sink = 0;
    for (let i = i0; i < st.length; i++) {
      const s = st[i]; if (s.y + kam < -60) { s.bild = s.sig = null; continue; }
      const d = n - i, k = n < 15 ? (i / n) ** 1.6 : Math.max(0, 1 - d / 15) ** 1.4, z = this.druckT - d * .04, q = z > 0 && z < .42 ? Math.sin(z / .42 * Math.PI * 2) * (1 - z / .42) / (1 + d * .55) : 0, auf = s.auf ? .88 + .12 * ease.feder(1 - s.auf) : 1;
      const mx = (s.l + s.r) / 2, by = s.y + s.h / 2 + 1.5;
      x.save(); x.translate(S * k, sink);
      x.fillStyle = 'rgba(40,16,2,.38)'; x.beginPath(); x.ellipse(mx, by - 1.5, (s.r - s.l) * .47, 3.4, 0, 0, 7); x.fill();
      x.translate(mx, by); x.rotate((i === n && this.schief && this.tot < 0 ? this.schief.st * .075 : 0) + (s.wackel ? Math.sin(t * 22) * .05 * s.wackel : 0) + S * k * .0022); x.scale((1 + q * .1) * auf, 1 - q * .2); x.translate(-mx, -by);
      if (s.fahne) this.fahneMalen(s, t);
      stap_stueck(s, s.y + 1.5, { glanz: s.glanz }); x.restore();
      sink += s.h * q * .2;
    }
    // Turm wackelt stark: kleine Bögen neben der Spitze
    if (this.unruh > .5 && n > 9 && this.tot < 0) { const o = st[n], a = (this.unruh - .5) * 1.6 * (.6 + .4 * Math.sin(t * 9)); x.strokeStyle = `rgba(214,64,42,${klemm(a, 0, .9)})`; x.lineWidth = 2.6; x.lineCap = 'round'; for (const g of [-1, 1]) for (let i = 0; i < 2; i++) { x.beginPath(); x.arc((g < 0 ? o.l : o.r) + S, o.y, 12 + i * 8, g < 0 ? Math.PI - .5 : -.5, g < 0 ? Math.PI + .5 : .5); x.stroke(); } }
  },
  fahneMalen(s, t){
    const fx = s.r - 3, fy = s.y; x.strokeStyle = '#6B4220'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(fx - 6, fy + 4); x.lineTo(fx + 14, fy - 24); x.stroke();
    const w = Math.sin(t * 4 + s.fahne) * 2.5; x.fillStyle = linear(fx + 12, 0, fx + 48, 0, [[0, '#E0523A'], [1, '#B7361F']]); x.beginPath(); x.moveTo(fx + 13, fy - 25); x.quadraticCurveTo(fx + 28, fy - 30 + w, fx + 46, fy - 24 + w); x.lineTo(fx + 40, fy - 15 + w); x.lineTo(fx + 46, fy - 6 + w); x.quadraticCurveTo(fx + 26, fy - 12 + w, fx + 7, fy - 9); x.fill();
    text(String(s.fahne), fx + 26, fy - 17 + w * .6, { gr: 11.5, farbe: '#FFF6E0', schat: false });
  },
  windMalen(t){
    const w = this.wind, s = Math.sign(w.st), a = Math.min(1, w.t * 2); x.lineCap = 'round'; x.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const v = 240 + zufallFest(i) * 160, l = 34 + zufallFest(i + 4) * 40, px = ((zufallFest(i + 8) * 600 + t * v) % 520) - 80, u = s > 0 ? px : W - px, y = 130 + zufallFest(i + 60) * 330; x.strokeStyle = `rgba(255,255,255,${.5 * a})`; x.beginPath(); x.moveTo(u, y); x.quadraticCurveTo(u + s * l * .5, y - 5, u + s * l, y); x.stroke(); }
  },
  /** Kran mit Teigi, Seil oder Fallschirm und dem hängenden (oder fallenden) Brot */
  kranMalen(t, S){
    const a = this.akt, rail = this.obenW - 173, haengt = a.zustand === 'haengt', hy = haengt ? this.hangY() + this.pendelY(a) : a.y, kx = this.katze, T = this.top();
    // Ausleger: Gitterträger
    x.strokeStyle = 'rgba(60,34,6,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, rail + 9); x.lineTo(W, rail + 9); x.stroke();
    x.strokeStyle = '#B9820E'; x.lineWidth = 1.7; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(i * 15, i % 2 ? rail - 5 : rail + 5); x.stroke();
    x.fillStyle = linear(0, rail - 8, 0, rail - 3, [[0, '#FFE28A'], [1, '#D99A1C']]); x.fillRect(0, rail - 8, W, 4); x.fillStyle = linear(0, rail + 3, 0, rail + 8, [[0, '#F2B92E'], [1, '#9A680A']]); x.fillRect(0, rail + 3, W, 4.5);
    if (haengt) {
      // Fallhilfe: gestrichelte Linien zur Landestelle, bei Wind schräg
      const wx = this.versatz(), lx = a.x + wx, trifft = Math.abs(lx - S - (T.l + T.r) / 2) < 8;
      x.strokeStyle = trifft ? 'rgba(255,214,70,.95)' : 'rgba(255,255,255,.6)'; x.setLineDash([3, 6]); x.lineWidth = 1.8; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(a.x + s * (a.w / 2 - 3), hy + a.h / 2 + 2); x.lineTo(lx + s * (a.w / 2 - 3), this.oben); } x.stroke(); x.setLineDash([]);
      x.fillStyle = 'rgba(30,10,0,.32)'; x.beginPath(); x.ellipse(lx, this.oben - 1, a.w * .46, 4.5, 0, 0, 7); x.fill();
      const e = ease.feder(Math.min(1, a.ein)), rot = a.bew === 'pendel' ? -Math.sin(a.ph) * .2 : a.bew === 'schweb' ? Math.sin(a.ph * 2 + 1) * .1 : -Math.cos(a.ph) * .05 * Math.min(1, a.omega / 3);
      if (a.bew === 'fall') {
        // Fallschirm
        const sy = hy - a.h / 2 - 34, sw = Math.max(34, a.w * .42); x.strokeStyle = '#FFF6E0'; x.lineWidth = 1.3; x.beginPath(); for (const k of [-1, -.35, .35, 1]) { x.moveTo(a.x + k * sw, sy + 5); x.lineTo(a.x + k * a.w * .28, hy - a.h * .4); } x.stroke();
        x.beginPath(); x.moveTo(a.x - sw, sy + 6); x.bezierCurveTo(a.x - sw, sy - 27, a.x + sw, sy - 27, a.x + sw, sy + 6); for (let k = 0; k < 4; k++) { const u = a.x + sw - (k + .5) * sw / 2; x.quadraticCurveTo(u, sy - 2, u - sw / 4, sy + 6); } x.fillStyle = '#E0523A'; x.fill(); x.save(); x.clip(); x.fillStyle = '#FFF3D8'; for (const k of [-.5, .5]) { x.beginPath(); x.ellipse(a.x + k * sw, sy - 6, sw * .2, 26, k * .5, 0, 7); x.fill(); } x.fillStyle = linear(a.x - sw, 0, a.x + sw, 0, [[0, 'rgba(255,255,255,.3)'], [1, 'rgba(60,10,0,.3)']]); x.fillRect(a.x - sw, sy - 30, sw * 2, 40); x.restore();
      } else {
        x.strokeStyle = 'rgba(50,24,4,.55)'; x.lineWidth = 3.2; const seil = () => { x.beginPath(); x.moveTo(kx - 5, rail + 10); x.lineTo(a.x - a.w * .3, hy - a.h * .32 - Math.sin(rot) * a.w * .3); x.moveTo(kx + 5, rail + 10); x.lineTo(a.x + a.w * .3, hy - a.h * .32 + Math.sin(rot) * a.w * .3); x.stroke(); }; seil(); x.strokeStyle = '#F2E2BE'; x.lineWidth = 1.7; seil();
      }
      if (a.gold && typeof goldGlanz === 'function') goldGlanz(a.x, hy, Math.max(18, a.w * .3), t);
      x.save(); x.translate(a.x, hy); x.scale(e, e); x.rotate(rot); x.translate(-a.x, -hy); x.globalAlpha = Math.min(1, a.ein * 2); this.hangBrot(a, hy);
      if (a.bew !== 'fall') for (const sg of [-1, 1]) { x.fillStyle = linear(0, hy - a.h * .45, 0, hy - a.h * .2, [[0, '#FFE7A0'], [1, '#A87404']]); rr(a.x + sg * a.w * .3 - 4.5, hy - a.h / 2 - 3, 9, 9, 2.5); x.fill(); x.strokeStyle = 'rgba(70,40,0,.6)'; x.lineWidth = 1; x.stroke(); }
      x.globalAlpha = 1; x.restore();
      const schild = a.pw ? STAP_POWER[a.pw].k : a.rett ? 'Rettungs-Baguette' : a.kuer ? 'Meisterstück: genau mittig!' : a.eil ? 'Eilig: +20' : '';
      if (schild) { const py = hy + a.h / 2 + 17; x.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif'; const bw = x.measureText(schild).width + 36, px = klemm(a.x, bw / 2 + 6, W - bw / 2 - 6); rr(px - bw / 2, py - 12, bw, 24, 12); x.fillStyle = 'rgba(43,23,10,.88)'; x.fill(); x.strokeStyle = a.pw ? '#FFC72C' : '#FF9A5A'; x.lineWidth = 1.5; x.stroke(); x.save(); x.translate(px - bw / 2 + 14, py); x.scale(.42, .42); (a.pw ? STAP_POWER[a.pw].sym : a.kuer || a.rett ? SYM.stern : SYM.blitz)(); x.restore(); text(schild, px + 9, py + .5, { gr: 11, farbe: '#FFE08A', schat: false }); }
      if (a.gold) { const py = hy + a.h / 2 + 18; x.strokeStyle = 'rgba(43,23,10,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(a.x, py, 10, 0, 7); x.stroke(); x.strokeStyle = '#FFC72C'; x.lineWidth = 3.4; x.beginPath(); x.arc(a.x, py, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * klemm(a.goldT / 5.5, 0, 1)); x.stroke(); }
    } else {
      // Seile schnellen hoch, Brot fällt mit Luftstreifen
      const s = this.seilWeg || 0; if (s > 0 && a.bew !== 'fall') { x.strokeStyle = `rgba(242,226,190,${s})`; x.lineWidth = 1.7; x.beginPath(); for (const g of [-1, 1]) { x.moveTo(kx + g * 5, rail + 10); x.lineTo(kx + g * a.w * .3 * s, rail + 10 + 46 * s); } x.stroke(); }
      x.fillStyle = linear(0, a.y - 60, 0, a.y, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.35)']]); x.fillRect(a.x - a.w * .42, a.y - 60, a.w * .84, 60); this.hangBrot(a, a.y);
    }
    // Katze (Wagen) mit Teigi
    const zitter = this.unruh > .5 && this.anzahl > 9 && !ohneBewegung ? Math.sin(t * 40) * 1.1 : 0, hopp = this.jubel > 0 && !ohneBewegung ? Math.abs(Math.sin(this.jubel * 9)) * 9 * Math.min(1, this.jubel) : 0;
    teigi(kx + zitter, rail - 11 - hopp, 38, { rot: klemm(-this.katzeV * .0011, -.24, .24), squash: hopp ? 1 - hopp * .012 : 1 + Math.sin(t * 3) * .015 });
    rr(kx - 19, rail - 12, 38, 20, 6); x.fillStyle = linear(0, rail - 12, 0, rail + 8, [[0, '#8E5A30'], [1, '#43230D']]); x.fill(); x.strokeStyle = 'rgba(255,226,160,.5)'; x.lineWidth = 1; x.stroke();
    for (const d of [-10, 10]) { x.fillStyle = '#2B170A'; x.beginPath(); x.arc(kx + d, rail + 1, 5, 0, 7); x.fill(); x.fillStyle = '#E8B533'; x.beginPath(); x.arc(kx + d, rail + 1, 2.2, 0, 7); x.fill(); }
    // Windsack am Ausleger
    if (this.wind) { const s = Math.sign(this.wind.st), bx = s > 0 ? 10 : W - 10, by = rail + 10, k = Math.abs(this.wind.st); x.strokeStyle = '#5A3820'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(bx, by - 2); x.lineTo(bx, by + 26); x.stroke(); for (let i = 0; i < 4; i++) { const w = 9 + k * 3, u = bx + s * i * w, y = by + 12 + Math.sin(t * 9 - i) * i * .8 + i * (1.3 - k) * 5; x.fillStyle = i % 2 ? '#FFF6E0' : '#E0523A'; x.beginPath(); x.moveTo(u, y - 7 + i * 1.1); x.lineTo(u + s * w, y - 6 + i * 1.1); x.lineTo(u + s * w, y + 6 - i * 1.1); x.lineTo(u, y + 7 - i * 1.1); x.fill(); } }
  },
  hangBrot(a, y){
    const k = a.teile || 1, th = a.h / k; if (!a.stk || a.stk.length !== k) a.stk = Array.from({ length: k }, (_, i) => ({ art: k > 1 ? (i % 2 ? 'laib' : 'krusti') : a.art, h: th, mohn: a.mohn }));
    a.stk.forEach((s, i) => { Object.assign(s, { l: a.x - a.w / 2 - 1, r: a.x + a.w / 2 + 1, fx: a.x, fw: a.w, gold: a.gold, edel: this.perfekt >= 4 }); stap_stueck(s, y + a.h / 2 - th * (i + .5)); });
  },
  /** Alles, was fest auf dem Bildschirm steht */
  anzeigen(t, kam){
    const an = laeuft && this.tot < 0;
    if (an && this.naechste) {
      // Vorschau: welches Brot kommt als Nächstes
      const typ = this.naechste, T = STAP_TYP[typ]; x.save(); x.globalAlpha = .4 + .6 * Math.min(1, (this.vorschauT || 0) * 4);
      rr(8, 70, 104, 36, 12); x.fillStyle = 'rgba(43,23,10,.8)'; x.fill(); x.strokeStyle = STAP_SCHWER[typ] ? 'rgba(255,150,100,.9)' : 'rgba(255,231,160,.5)'; x.lineWidth = 1.3; x.stroke();
      stap_vorbeiBrot(typ, typ === 'baguette' ? 34 : 28, Math.round(T.h * .46), 30, 88);
      text('Danach', 52, 80, { gr: 10.5, farbe: '#D9C6A3', art: '700', schat: false, ausr: 'left' }); text(T.name, 52, 95, { gr: 11, farbe: STAP_SCHWER[typ] ? '#FFC4A0' : '#FFE7A0', schat: false, ausr: 'left' }); x.restore();
    }
    if (an && this.auftrag) this.zettelMalen(this.auftrag);
    if (an && this.perfekt >= 2) {
      const gold = this.perfekt >= 5, puls = 1 + Math.max(0, Math.sin(t * 6)) * .04; x.save(); x.translate(175, 88); x.scale(puls, puls);
      if (gold) { x.save(); x.scale(2, 1); x.fillStyle = radial(0, 0, 6, 34, [[0, 'rgba(255,224,110,.75)'], [1, 'rgba(255,214,70,0)']]); x.fillRect(-34, -34, 68, 68); x.restore(); }
      rr(-52, -16, 104, 32, 14); x.fillStyle = linear(0, -16, 0, 16, gold ? [[0, '#FFF6C4'], [.5, '#FFC72C'], [1, '#E09A00']] : [[0, '#FFFBF2'], [1, '#FFE3A6']]); x.fill(); x.strokeStyle = gold ? '#A86E00' : '#D9A22A'; x.lineWidth = 1.4; x.stroke();
      text(`${gold ? 'Gold-Serie' : 'Perfekt'} ×${this.perfekt}`, 0, -4.5, { gr: 12, farbe: F.braun, schat: false });
      const m = this.verb.hefe ? 2 : 3, voll = this.perfekt % m; for (let i = 0; i < m; i++) { x.fillStyle = i < (voll || (this.perfekt ? m : 0)) ? '#2F9A47' : 'rgba(75,42,20,.25)'; rr(-m * 9 + i * 18 + 2, 6.5, 14, 4, 2); x.fill(); } x.restore();
    }
    if (this.fest && an) {
      const f = this.fest, e = f.t < .3 ? ease.feder(f.t / .3) : 1, aus = klemm((2.1 - f.t) * 3, 0, 1); x.save(); x.globalAlpha = aus; x.translate(W / 2, 398); x.scale(e, e);
      x.fillStyle = '#A83A24'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 126, -14); x.lineTo(s * 168, -8); x.lineTo(s * 154, 10); x.lineTo(s * 168, 30); x.lineTo(s * 126, 26); x.fill(); }
      rr(-140, -30, 280, 60, 12); x.fillStyle = linear(0, -30, 0, 30, [[0, '#E8654A'], [1, '#C2452C']]); x.fill(); x.strokeStyle = 'rgba(255,240,205,.75)'; x.lineWidth = 1.5; rr(-135, -25, 270, 50, 9); x.stroke();
      text(f.titel, 0, -7, { gr: 24, farbe: '#FFF8E6', schrift: 'Fraunces' }); text(f.zeile, 0, 15, { gr: 12.5, farbe: '#FFE7B0', schat: false }); x.restore();
    } else if (this.hinweis && an && !this.wahl) {
      const h = this.hinweis, Z = STAP_HINWEIS[h.id], a = Math.min(1, h.t * 5, (4.4 - h.t) * 3), zwei = !!Z[1]; x.save(); x.globalAlpha = klemm(a, 0, 1); rr(38, 384 + (1 - a) * 10, 284, zwei ? 46 : 32, 15); x.fillStyle = 'rgba(43,23,10,.9)'; x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 1.5; x.stroke();
      text(Z[0], 180, 400 + (1 - a) * 10, { gr: 12.5, farbe: '#FFF1CF', schat: false }); if (zwei) text(Z[1], 180, 416 + (1 - a) * 10, { gr: 12.5, farbe: '#FFF1CF', schat: false }); x.restore();
    }
    // Hinweis am Anfang
    if (an && this.anzahl === 0) { x.globalAlpha = .85 + Math.sin(t * 5) * .15; rr(100, 436, 160, 32, 16); x.fillStyle = 'rgba(43,23,10,.88)'; x.fill(); text('Tippen = fallen lassen', 180, 452, { gr: 13, farbe: '#FFE7A0', schat: false }); x.globalAlpha = 1; }
    if (an) this.leiste();
    if (an && this.gem && this.anzahl >= 1) { rr(278, 452, 74, 32, 16); x.fillStyle = 'rgba(255,251,242,.95)'; x.fill(); x.strokeStyle = '#C79A5A'; x.lineWidth = 1.5; x.stroke(); text('Fertig', 315, 468.5, { gr: 13, farbe: F.braun, schat: false }); }
    if (an && this.tages) { rr(246, 454, 106, 22, 11); x.fillStyle = 'rgba(199,80,42,.92)'; x.fill(); text('Turm des Tages', 299, 465.5, { gr: 10.5, farbe: '#FFFFFF', schat: false }); }
    if (this.wahl) this.wahlMalen(t);
    if (this.fahrt && (!this.fertig || ueber.hidden)) { const f = this.fahrt, v = this.meter(); stap_bautafel(v * klemm(f.t / f.d, 0, 1), v, this.anzahl, f.t); }
  },
  /** Kleiner Auftragszettel oben rechts */
  zettelMalen(a){
    const e = ease.aus(klemm(a.da * 3, 0, 1)), raus = a.fertig ? klemm(1 - a.weg * 3, 0, 1) : 0; x.save(); x.translate((1 - e + raus) * 130, 0);
    x.beginPath(); x.moveTo(238, 70); x.lineTo(352, 70); x.lineTo(352, 104); for (let i = 0; i < 12; i++) x.lineTo(352 - (i + 1) * 9.5, i % 2 ? 104 : 108); x.closePath(); x.fillStyle = a.fertig > 0 ? '#DDF3D6' : a.fertig < 0 ? '#EADFCF' : '#FFFBF0'; x.fill(); x.strokeStyle = 'rgba(90,56,32,.35)'; x.lineWidth = 1; x.stroke();
    if (a.fertig) text(a.fertig > 0 ? 'Geschafft!' : 'Verfallen', 295, 88, { gr: 13, farbe: a.fertig > 0 ? '#2F7A3A' : '#8A6A3A', schat: false });
    else {
      text(a.t, 245, 80, { gr: 11.5, farbe: F.braun, schat: false, ausr: 'left' });
      text(`${a.stand}/${a.ziel}, ${a.zeit ? Math.ceil(a.zeit) + ' s' : 'noch ' + a.rest}`, 245, 95, { gr: 10.5, farbe: '#8A6A3A', art: '700', schat: false, ausr: 'left' });
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(322 + i * 10, 95, 3.6, 0, 7); x.fillStyle = i < this.auftragN % 3 ? '#2F9A47' : 'rgba(90,56,32,.2)'; x.fill(); }
    }
    x.restore();
  },
  wahlMalen(t){
    const w = this.wahl, a = Math.min(1, w.t * 4); x.save(); x.fillStyle = `rgba(30,15,5,${.58 * a})`; VOLL(); x.globalAlpha = a;
    text('Sicher oder riskant?', W / 2, 136, { gr: 23, farbe: '#FFE08A', schrift: 'Fraunces' }); text('Tippe eine Seite an', W / 2, 160, { gr: 12, farbe: '#F5E6C8', art: '700' }); x.globalAlpha = 1;
    w.l.forEach((d, j) => {
      const z = klemm((w.t - j * .1) * 3.2, 0, 1), s = ease.feder(z) * (w.gew === j ? 1.05 : 1), rot = j === 1; x.save(); x.translate(j ? 268 : 92, 262 + (1 - z) * 50); x.scale(s, s); x.globalAlpha = w.gew >= 0 && w.gew !== j ? .3 : z;
      bodenSchatten(0, 88, 78, 9, .5); rr(-80, -84, 160, 168, 18); x.fillStyle = linear(0, -84, 0, 84, [[0, '#FFFBF2'], [1, rot ? '#FFDDB8' : '#E2F1D2']]); x.fill(); x.strokeStyle = rot ? '#D8642E' : '#3F9A4C'; x.lineWidth = w.gew === j ? 4.5 : 2.5; x.stroke();
      rr(-44, -96, 88, 24, 12); x.fillStyle = rot ? '#D8642E' : '#3F9A4C'; x.fill(); text(rot ? 'Riskant' : 'Sicher', 0, -83.5, { gr: 12.5, farbe: '#FFFFFF', schat: false });
      x.fillStyle = radial(0, -26, 4, 40, [[0, rot ? '#7A3A1C' : '#4B6A34'], [1, rot ? '#45200E' : '#2B4520']]); rr(-68, -64, 136, 74, 12); x.fill(); x.save(); x.translate(0, -27); x.scale(1.45, 1.45); x.lineCap = 'round'; x.lineJoin = 'round'; d.sym(); x.restore();
      text(d.n, 0, 28, { gr: 15.5, farbe: F.braun, schat: false }); d.z.forEach((q, i) => text(q, 0, 48 + i * 15, { gr: 11.5, farbe: '#6B5640', art: '700', schat: false })); x.restore();
    });
    x.restore();
  },
  /** gewählte Karten unten rechts, Netze unten links */
  leiste(){ kartenLeiste(STAP_VERB, this.verb); if (this.netzRest > 0) { rr(8, 452, 74, 22, 11); x.fillStyle = 'rgba(43,23,10,.8)'; x.fill(); x.save(); x.translate(23, 462); x.scale(.5, .5); x.lineCap = 'round'; SYM.netz(); x.restore(); text(`Netz ×${this.netzRest}`, 54, 463.5, { gr: 11, farbe: '#FFE08A', schat: false }); } },

  // Für das Prüfskript: tippen, wenn das Brot (fast) über dem Stapel ist; manchmal absichtlich ungenau
  testZug(){
    const weg = { x: 180, y: 530, warte: 6 };
    if (this.wahl) return this.wahl.gew < 0 && this.wahl.t > .5 ? { x: this.anzahl % 20 < 10 ? 90 : 270, y: 250, warte: 120 } : weg;
    const a = this.akt;
    if (!a || this.tot >= 0 || a.zustand !== 'haengt' || a.sperre > 0 || this.frageIn > 0 || this.wahlIn > 0) return weg;
    const toleranz = this.anzahl % 4 === 3 ? 24 : Math.max(3, (STAP_TYP[a.typ] || STAP_TYP.laib).tol - 3);
    return Math.abs(this.zielAbstand(.03)) < toleranz ? { x: 180, y: 260, warte: 60 } : weg;
  }
};
