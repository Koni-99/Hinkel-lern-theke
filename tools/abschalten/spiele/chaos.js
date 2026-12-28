// ───────── Backstuben-Chaos ─────────
// Oben der Laden mit Kunden, in der Mitte Öfen, darunter Werkbank (Brett, Gläser, Messer) und Teig-Kisten.
// Teig antippen oder ziehen: Kiste → (Glas) → Ofen. Zwischen den Tagen wird eingekauft. Zeichnungen: chaos-bilder.js, Laden: chaos-laden.js
let ch_bg = null, ch_bgSchl = '';
const CH_NEU = {
  2: { b: 1, titel: 'Neu: Mohn', z: ['Teig nehmen, Mohn-Glas antippen,', 'dann ab in den Ofen.'], kurz: 'Mohnbrötchen' },
  3: { b: 3, titel: 'Neu: Messer', z: ['Manche wollen das Brot eingeschnitten.', 'Vor dem Backen aufs Messer tippen.'], kurz: 'Schnittbrot' },
  4: { b: 2, titel: 'Neu: Kerne', z: ['Für Brötchen, Brot und Brezel.', 'Achte auf das grüne Zeichen.'], kurz: 'Kerne für fast alles' },
  5: { s: 3, titel: 'Neu: Stuten', z: ['Eine vierte Kiste steht bereit.', 'Stuten bringt am meisten Geld.'], kurz: 'Stuten' },
  6: { b: 4, titel: 'Neu: Hagelzucker', z: ['Für den Zuckerstuten.', 'Vor dem Backen aufs Glas tippen.'], kurz: 'Zuckerstuten' },
};
const ch_key = (s, b) => s + '-' + b;
SPIELE.chaos = {
  medaillen: [600, 1800, 4000],
  key: 'chaos', name: 'Backstuben-Chaos', kurz: 'Backen',
  anleitung: 'Tippe Teig an und dann einen Ofen, oder zieh ihn hinein. Hol alles raus, wenn der Zeiger im Grünen ist. Mit dem Geld baust du deine Backstube aus.',
  start(){
    this.gem = !!GEMUETLICH; this.meister = !this.gem && !!MEISTER; this.auftrag = null; this.krank = false; this.busRest = 0; this.stationT = 6; this.mitT = 0; this.einr = {}; CH_REIHE.forEach((k) => { this.einr[k] = 0; }); this.verb = {}; Object.keys(CH_VERB).forEach((k) => { this.verb[k] = 0; });
    const bs = this.bstufe = this.gem ? ch_stufe() : 1; if (bs >= 3) this.einr.deko = bs >= 30 ? 2 : 1; if (bs >= 5) this.einr.teigi = 1; if (bs >= 8) this.einr.uhr = 1; if (bs >= 15) this.einr.ofen = bs >= 50 ? 2 : 1; if (bs >= 20) this.einr.umluft = 1; if (bs >= 50) this.einr.blech = 1;
    this.punkte = 0; this.kasse = 0; this.leben = this.maxLeben = this.meister ? 2 : 3; this.zeit = 0; this.tag = 1; this.tagDauer = 50; this.serviert = 0; this.sterne = 0; this.perfekt = 0;
    this.oefen = [null, null]; this.ofenWackel = [0, 0, 0, 0]; this.kisteHuepf = [0, 0, 0, 0]; this.glasT = [0, 0, 0, 0, 0]; this.gelernt = {}; this.artGesehen = {}; this.dampf = []; this.stamm = null; this.vorbei = 0; this.zug = null;
    this.gold = null; this.goldZeit = zufall(18, 60); this.schwung = 0; this.helfer = 0; this.helferX = 30; this.kaufT = 0; this.letztesEreignis = '';
    this.passanten = [0, 1, 2].map((i) => ({ x: 40 + i * 120, v: (i % 2 ? -1 : 1) * (9 + i * 4), f: i })); this.tagBeginnen();
  },
  meisterText: 'Nur 2 Herzen, ungeduldige Kunden, knappe Backzeiten. Eigener Meister-Rekord.',
  /** Startkarte im Feierabend-Modus: wie weit ist die eigene Bäckerei? */
  dauerText(){ const st = ch_stufe(), n = ch_neuAb(st); return `Deine Bäckerei: Stufe ${st} von 50.${n ? ` Ab Stufe ${n[0]}: ${n[1]}.` : ''} Zählt nicht für den Rekord.`; },
  /** Rundenende: Erfahrung gutschreiben, Zeile für die Endkarte */
  bilanz(){ if (this.bilanzWar) return ''; this.bilanzWar = true; const alt = ch_stufe(); erfPlus('chaos', this.serviert + this.sterne * 3); const st = ch_stufe(), neu = CH_STUFEN.filter(([n]) => n > alt && n <= st).map(([, t]) => t); return st > alt ? ` Deine Bäckerei ist jetzt Stufe ${st}${neu.length ? ', neu im Feierabend: ' + neu.join(', ') : ''}.` : ` Deine Bäckerei: Stufe ${st}.`; },
  weihnachten(){ const d = new Date(); return d.getMonth() === 11 && d.getDate() < 25; },
  aktuellePunkte(){ return Math.round(this.punkte || 0); },
  tagBeginnen(){
    ch_plaetze = this.einr.ofen >= 2 ? 4 : 3; ch_ablN = this.einr.auslage ? 6 : 4; ch_sortZahl = this.tag >= 5 ? 4 : 3;
    this.oefen = Array(this.einr.ofen + 2).fill(null); this.kunden = []; this.flug = []; this.ablage = []; this.hand = null; this.zug = null; this.phase = 'spiel'; this.phaseT = 0; this.bon = null;
    this.tagZeit = this.tagDauer; this.tagGeld = 0; this.tagServiert = 0; this.tagPerfekt = 0; this.tagKombo = 0; this.kombo = 0; this.komboT = 0; this.tagKunden = 0; this.naechst = .6;
    const neu = this.neuAm(this.tag); this.banner = neu ? 3.6 : 1.9; this.bannerN = this.banner; this.neu = neu; this.meldung = null; this.stoss = 0; this.stossWar = false; this.aktion = null; this.kaputt = null; this.telefon = 0; this.ereignisWar = false; this.zweitWar = false; this.krank = false; this.busRest = 0; this.auftrag = null; this.fokus = null; if (this.bstufe >= 40 && this.tag > 1) this.auftragNehmen(); this.sternZahl = 0;
    if (this.verb.vorrat) for (let i = 0; i < 3; i++) this.ablage.push({ s: i, b: 0, perf: true, da: true });
  },
  neuAm(t){ return CH_NEU[t] || null; },
  hatDrauf(b){ return !b || this.tag >= CH_DRAUF[b].ab; },
  tempo(){ return (1 + .16 * this.einr.umluft) * (this.helfer > 0 ? 1.25 : 1); },
  /** Tagesziele für 1, 2 und 3 Sterne (Einnahmen) */
  ziele(t = this.tag){ const z = [70, 110, 125, 175, 195, 235, 280, 330][Math.min(t, 8) - 1] + Math.max(0, t - 8) * 40, r = (v) => Math.round(v / 5) * 5; return [r(z * .42), r(z * .7), z]; },
  /** Backfenster: [grün ab, gold ab, gold bis, grün bis] in Backsekunden */
  fenster(s){ const d = CH_SORTEN[s], extra = this.tag === 1 ? .8 : 0, eng = Math.max(.5, 1 - (this.tag - 1) * .045) * (this.meister ? .82 : 1), m = (d.g0 + d.g1) / 2, halb = ((d.g1 - d.g0) / 2 * eng + extra) * (1 + .22 * this.einr.uhr), g = halb * (.36 + .07 * this.einr.uhr); return [m - halb, m - g, m + g, m + halb]; },
  ofenRect(i){ return { x: ch_ofenX(i), y: CH_OFEN_Y, w: ch_ofenW(), h: CH_OFEN_H }; },
  kisteRect(i){ return { x: ch_kisteX(i), y: CH_KISTE_Y, w: ch_kisteW(), h: CH_KISTE_H }; },
  glasRect(j){ return { x: ch_glasX(j), y: CH_BANK_Y + 1, w: 62, h: 53 }; },
  in(p, r, rand = 3){ return p.x > r.x - rand && p.x < r.x + r.w + rand && p.y > r.y - rand && p.y < r.y + r.h + rand; },
  ofenBei(p){ for (let i = 0; i < this.oefen.length; i++) if (this.in(p, this.ofenRect(i))) return i; return -1; },
  glasBei(p){ for (let j = 0; j < 4; j++) if (this.in(p, this.glasRect(j), 0) && this.hatDrauf(CH_GLAS[j])) return CH_GLAS[j]; return 0; },

  // ── Eingabe: tippen oder ziehen ──
  runter(p){
    if (this.vorbei) return;
    if (this.phase === 'abschluss') { if (this.phaseT > 1.6) this.bonWeg(); return; }
    if (this.phase === 'laden') { this.ladenTipp(p); return; }
    if (this.phase !== 'spiel') return;
    if (this.gold && !this.gold.weg && Math.hypot(p.x - this.gold.x, p.y - this.gold.y) < 32) { this.gold.weg = true; this.punkte += 50; schwebText('+50', this.gold.x, this.gold.y - 26, '#B8860B', 20); goldGefangen(this.gold.x, this.gold.y); return; }
    if (p.y > 435) { if (p.x < 62) this.teigiRufen(); else if (this.telefon > 0) this.anrufAnnehmen(); return; }
    this.zug = null;
    for (let i = 0; i < ch_sortZahl; i++) if (this.in(p, this.kisteRect(i), 2)) { this.nehmen(i); this.zug = { x0: p.x, y0: p.y, x: p.x, y: p.y, bewegt: false, glas: 0, glasT: 0, neu: true }; return; }
    if (this.in(p, CH_BRETT) && this.hand) { this.zug = { x0: p.x, y0: p.y, x: p.x, y: p.y, bewegt: false, glas: 0, glasT: 0 }; return; }
    const b = this.glasBei(p); if (b) { this.streuen(b); return; }
    const o = this.ofenBei(p); if (o >= 0) { this.ofenTipp(o); return; }
    if (p.y > 62 && p.y < 154) { const k = this.kunden.find((q) => !q.zust && Math.abs(p.x - ch_slotX(q.slot)) < 56); if (k) { this.fokus = { k, t: 3.5 }; const f = this.offen(k); if (f) { this.kisteHuepf[f.s] = 1; this.melden(`Will: ${k.pos.filter((q) => !q.unter).map((q) => CH_NAMEN[ch_key(q.s, q.b)]).join(', ')}`, 3); } } }
  },
  zieh(p){
    const z = this.zug; if (!z || !this.hand || this.phase !== 'spiel') return;
    z.x = klemm(p.x, 0, W); z.y = klemm(p.y, 0, H); if (Math.hypot(p.x - z.x0, p.y - z.y0) > 12) z.bewegt = true;
  },
  hoch(){
    const z = this.zug; this.zug = null; if (!z || !this.hand || this.phase !== 'spiel') return;
    if (!z.bewegt) { if (!z.neu) { this.hand = null; mehlWolke(53, CH_BANK_Y + 26, 4); } return; }
    let o = this.ofenBei(z); if (o < 0) o = this.ofenBei({ x: z.x, y: z.y - 26 });
    if (o >= 0) { if (!this.oefen[o] && !(this.kaputt && this.kaputt.i === o)) this.rein(o); else { this.ofenWackel[o] = 1; schwebText('Belegt', ch_ofenX(o) + ch_ofenW() / 2, CH_OFEN_Y + 55, '#8A5A20', 15); } return; }
    const b = this.glasBei(z); if (b && this.hand.b !== b) this.streuen(b);
  },
  nehmen(s){ this.hand = { s, b: 0, t: 0 }; this.kisteHuepf[s] = 1; brumm(8); mehlWolke(ch_kisteX(s) + ch_kisteW() / 2, CH_KISTE_Y + 14, 4); },
  streuen(b){
    if (!this.hand) { this.melden('Nimm zuerst einen Teig aus einer Kiste', 2.2); this.glasT[b] = .4; return; }
    if (!CH_SORTEN[this.hand.s].mit.includes(b)) { schwebText('Passt nicht dazu', 180, CH_BANK_Y + 8, '#A5551A', 15); brumm(30); return; }
    if (this.hand.b === b) return;
    if (!this.gelernt[b] && !this.zug && this.tag > 2) this.melden('Geht auch: Teig ziehen und kurz übers Glas halten', 4); this.hand.b = b; this.hand.t = 0; this.glasT[b] = 1; this.gelernt[b] = true; brumm(14);
    const z = this.zug && this.zug.bewegt ? this.zug : { x: 53, y: CH_BANK_Y + 24 };
    if (b === 3) teilchen(z.x, z.y - 6, { n: 6, form: 'krume', farben: ['#FFF3D6', '#F0DDB6'], tempo: 70 }); else teilchen(z.x, z.y - 22, { n: 12, farben: b === 1 ? ['#2B2D42', '#5B6078'] : b === 2 ? ['#8FB04A', '#5F7F2A'] : ['#FFFFFF', '#F3E3EE'], tempo: 45, groesse: [1.4, 2.6], schwer: 260, leben: [.3, .6] });
  },
  rein(i){ const h = this.hand; this.hand = null; this.oefen[i] = { s: h.s, b: h.b, n: this.einr.blech ? 2 : 1, t: 0, f: this.fenster(h.s), ein: 0 }; const r = this.ofenRect(i); mehlWolke(r.x + r.w / 2, r.y + 56, 6); brumm(12); },
  ofenTipp(i){
    const o = this.oefen[i], r = this.ofenRect(i), mx = r.x + r.w / 2, my = r.y + 55;
    if (this.kaputt && this.kaputt.i === i) { const q = this.kaputt; q.klopf--; this.ofenWackel[i] = 1; brumm(30); teilchen(mx, my, { n: 8, farben: ['#FFE58A', '#FF9A2E'], tempo: 130 }); if (q.klopf <= 0) { this.kaputt = null; this.geld(5); schwebText('Läuft wieder! +5', mx, my, F.gruen, 16); this.schwungPlus(.15); } else schwebText(`Noch ${q.klopf}×`, mx, my - 8, '#B8560B', 17); return; }
    if (!o) {
      if (!this.hand) { this.ofenWackel[i] = .6; this.melden('Nimm zuerst einen Teig aus einer Kiste', 2.2); const d = this.dran(); this.kisteHuepf = this.kisteHuepf.map((v, s) => (!d || d.s === s ? 1 : v)); return; }
      this.rein(i); return;
    }
    if (o.t < o.f[0]) { this.ofenWackel[i] = .7; schwebText('Noch zu blass', mx, my, '#B07A1A', 14); return; }
    this.raus(i);
  },
  raus(i){
    const o = this.oefen[i], r = this.ofenRect(i), mx = r.x + r.w / 2, my = r.y + 55; this.oefen[i] = null;
    if (o.t > o.f[3]) { schwebText('Verbrannt', mx, my - 10, F.rot, 17); brumm(70); teilchen(mx, my, { n: 12, farben: ['rgba(70,65,60,.7)', 'rgba(120,115,110,.6)'], tempo: 70, groesse: [5, 11], schwer: -60, leben: [.7, 1.3] }); this.kombo = 0; wackeln(4); this.ofenWackel[i] = 1; return; }
    const perf = o.t >= o.f[1] && o.t <= o.f[2]; teilchen(mx, r.y + 30, { n: ohneBewegung ? 3 : 10, farben: ['rgba(255,252,245,.75)', 'rgba(255,245,225,.55)'], tempo: 60, groesse: [6, 13], schwer: -90, leben: [.6, 1.2] });
    if (perf) { this.perfekt++; this.tagPerfekt++; const g = 1 + this.verb.gold; this.punkte += g; brumm(25); schwebText('Perfekt!', mx, my - 14, '#C98A00', 18); teilchen(mx, my, { n: 14, form: 'stern', tempo: 150 }); this.schwungPlus(.11); if (this.kombo) this.komboT = this.komboLang(); }
    else { teilchen(mx, my, { n: 6, tempo: 100 }); this.schwungPlus(.05); }
    for (let k = 0; k < o.n; k++) this.schicken(o.s, o.b, perf, mx + (o.n > 1 ? (k ? 14 : -14) : 0), my);
  },
  komboLang(){ return Math.max(6, 10 - this.tag * .25); },
  schwungPlus(v){ if (this.helfer > 0 || this.krank) return; const vor = this.schwung; this.schwung = Math.min(1, this.schwung + v * (1 + .35 * this.verb.laune)); if (vor < 1 && this.schwung >= 1) { schwebText('Teigi ist bereit!', 100, 424, '#B8860B', 17); teilchen(31, 458, { n: 16, form: 'stern' }); if (!this.gelernt.teigi) this.melden('Teigi antippen: Teigi holt alles perfekt raus', 6); } },
  teigiRufen(){ if (this.krank) { this.melden('Teigi ruht sich heute aus', 2.2); return; } if (this.helfer > 0) return; if (this.schwung < 1) { this.melden('Perfekt backen macht Teigi munter', 2.2); return; } this.schwung = 0; this.helfer = this.helferN = 9 + 3 * this.einr.teigi; this.helferX = 31; this.gelernt.teigi = true; brumm(40); blitz(.2, '255,220,120'); schwebText('Teigi hilft!', W / 2, 210, '#B8860B', 24); teilchen(31, 450, { n: 24, form: 'stern', tempo: 220 }); },
  geld(v){ this.punkte += v; this.kasse += v; this.tagGeld += v; const z = this.ziele(); while (this.sternZahl < 3 && this.tagGeld >= z[this.sternZahl]) { this.sternZahl++; schwebText(this.sternZahl === 3 ? 'Alle 3 Sterne!' : `${this.sternZahl}. Stern!`, 207, 430, '#C98A00', 18); teilchen(80 + this.sternZahl * 80, 458, { n: 16, form: 'stern' }); brumm(30); } },
  melden(t, d = 3){ this.meldung = { t, z: d, d }; },

  // ── Bestellungen ──
  offen(k){ return k.pos.find((p) => !p.unter); },
  /** Was backt oder liegt schon bereit? Liefert { fehlt: Map(Sorte → Anzahl), arbeit: Set(Positionen), erste: dringendste fehlende Position } */
  lage(){
    const da = new Map(); const plus = (o, n) => da.set(ch_key(o.s, o.b), (da.get(ch_key(o.s, o.b)) || 0) + n);
    for (const o of this.oefen) if (o && o.t <= o.f[3]) plus(o, o.n);
    const fehlt = new Map(), arbeit = new Set(); let erste = null;
    for (const k of this.kunden.filter((q) => !q.zust).sort((a, b) => (a.max - a.t) - (b.max - b.t))) for (const p of k.pos) if (!p.unter) { const s = ch_key(p.s, p.b), v = da.get(s) || 0; if (v > 0) { da.set(s, v - 1); arbeit.add(p); } else { fehlt.set(s, (fehlt.get(s) || 0) + 1); if (!erste) erste = p; } }
    const A = this.auftrag; if (A && !A.fertig) { const s = ch_key(A.s, A.b), rest = A.n - A.da - (da.get(s) || 0); if (rest > 0) { fehlt.set(s, (fehlt.get(s) || 0) + Math.min(2, rest)); if (!erste) erste = { s: A.s, b: A.b }; } }
    return { fehlt, arbeit, erste };
  },
  dran(){ if (this.fokus && !this.fokus.k.zust) { const L = this.lage(), p = this.fokus.k.pos.find((q) => !q.unter && !L.arbeit.has(q)); if (p) return p; } return this.lage().erste; },
  passend(s, b, perf){ let best = null, w = 1e9; for (const k of this.kunden) { if (k.zust || k.ein < 1) continue; const p = k.pos.find((q) => !q.unter && q.s === s && q.b === b); if (!p) continue; const v = (k.max - k.t) + (k.art === 'fein' ? (perf ? -30 : 60) : 0); if (v < w) { w = v; best = { k, p }; } } return best; },
  schicken(s, b, perf, sx, sy){
    const z = this.passend(s, b, perf);
    if (z) { this.liefern(z, s, b, perf, sx, sy); return; }
    const A = this.auftrag; if (A && !A.fertig && A.s === s && A.b === b) { A.da++; this.flug.push({ s, b, x0: sx, y0: sy, x1: 206, y1: 446, t: 0, d: .5 }); if (A.da >= A.n) { A.fertig = true; this.geld(A.lohn); schwebText(`Bestellung fertig! +${A.lohn}`, W / 2, 415, F.gruen, 19); teilchen(206, 440, { n: 24, form: 'stern' }); brumm(50); } return; }
    if (this.ablage.length < ch_ablN) { const a = { s, b, perf, da: false }, j = this.ablage.length; this.ablage.push(a); this.flug.push({ s, b, x0: sx, y0: sy, x1: ch_ablageX(j), y1: 174, t: 0, d: .5, ab: a }); return; }
    this.geld(3); schwebText('+3 verkauft', sx, sy - 20, '#7A6450', 14); statPlus('verkauft', 1);
  },
  liefern(z, s, b, perf, sx, sy){ const { k, p } = z, n = k.pos.length; p.unter = true; p.perf = perf; this.flug.push({ s, b, x0: sx, y0: sy, x1: ch_slotX(k.slot) + (k.pos.indexOf(p) - (n - 1) / 2) * 34, y1: CH_KARTE_Y + 14, t: 0, d: .55, k, p }); },
  bedienen(k){
    k.zust = 'froh'; k.wegT = 0; const geduld = this.gem ? .6 : 1 - k.t / k.max, art = CH_ARTEN[k.art], kx = ch_slotX(k.slot), allePerf = k.pos.every((p) => p.perf);
    this.kombo = this.komboT > 0 ? this.kombo + 1 : 1; this.komboT = this.komboLang(); this.tagKombo = Math.max(this.tagKombo, this.kombo);
    let g = 0; for (const p of k.pos) { let v = CH_SORTEN[p.s].preis + (p.b ? 2 : 0) + (p.perf ? 1 + this.verb.gold : 0) + geduld * 2; if (k.art === 'fein') v *= p.perf ? 2.4 : .6; if (k.wunsch) v *= 2; if (this.aktion && p.s === this.aktion.s) v *= 2; g += v; }
    g = Math.round(g * art.geld * (1 + .05 * Math.min(8, this.kombo - 1)) * (this.stoss > 0 ? 1.5 + .25 * this.verb.stoss : 1) * (1 + .1 * this.einr.glas));
    this.geld(g); this.serviert++; this.tagServiert++; brumm(20); statPlus('verkauft', k.pos.length); this.schwungPlus(.07);
    k.wort = k.art === 'fein' ? (allePerf ? 'Köstlich!' : 'Na ja …') : k.art === 'kind' ? 'Juhu!' : k.art === 'stamm' ? 'Bis morgen!' : allePerf ? 'Lecker!' : ['Danke!', 'Prima!', 'Sehr nett!'][ganz(0, 2)];
    schwebText('+' + g, kx, 84, F.gruen, g > 40 ? 26 : 21); if (this.kombo > 1) schwebText('Kombo × ' + this.kombo, kx, 110, '#C98A00', 15);
    teilchen(kx, 120, { n: 12, farben: ['#FFC72C', '#FFF1B8', '#7DBE6E'], form: 'stern', tempo: 140 });
    if (k.art === 'kind' && !this.gem) for (const q of this.kunden) if (!q.zust && q !== k) { q.t = Math.max(0, q.t - q.max * .25); schwebText('Froh!', ch_slotX(q.slot), 70, '#3A86C0', 14); }
  },
  sorteZiehen(){
    if (this.aktion && Math.random() < .75) return this.aktion.s;
    return ganz(0, ch_sortZahl - 1);
  },
  position(s){ const m = CH_SORTEN[s].mit.filter((b) => this.hatDrauf(b)); return { s, b: m.length && Math.random() < .5 ? m[ganz(0, m.length - 1)] : 0, unter: false, da: false }; },
  neuerKunde(art0){
    const frei = [0, 1, 2].filter((sl) => !this.kunden.some((k) => k.slot === sl)); if (!frei.length) return null;
    const t = this.tag, nr = this.tagKunden++; let art = 'normal', pos;
    const moegl = []; if (t >= 2) moegl.push('eilig'); if (t >= 3) moegl.push('kind'); if (t >= 4) moegl.push('gross'); if (t >= 5) moegl.push('geduldig'); if (t >= 6) moegl.push('fein');
    if (art0) art = art0; else if (t >= 2 && nr === 2) art = 'stamm'; else if (nr === 1 && moegl.length && !this.artGesehen[moegl[moegl.length - 1]]) art = moegl[moegl.length - 1]; else if (nr > 2 && Math.random() < .5 && moegl.length) art = moegl[ganz(0, moegl.length - 1)];
    const aussehen = () => ({ seed: Math.random(), haut: ganz(0, CH_HAUT.length - 1), haarF: ganz(0, CH_HAAR.length - 1), hemd: ganz(0, CH_HEMD.length - 1), stil: ganz(0, 5), brille: Math.random() < .22 });
    let bild = aussehen();
    if (art === 'stamm') { if (!this.stamm) { this.stamm = { bild: { ...bild, stil: 2 }, p: [{ s: 1, b: 1 }, { s: 2, b: 0 }, { s: 0, b: 0 }][ganz(0, 2)] }; } bild = { ...this.stamm.bild }; pos = [{ ...this.stamm.p, unter: false, da: false }]; }
    else if (t === 1 && nr < 3) pos = [{ s: [1, 2, 0][nr], b: 0, unter: false, da: false }];
    else if (nr === 0 && this.neu && !art0) { const s = this.neu.s ?? { 1: 1, 3: 0, 2: 2, 4: 3 }[this.neu.b]; pos = [{ s, b: this.neu.b || 0, unter: false, da: false }]; }
    else {
      const n = art === 'gross' || art === 'abhol' ? 3 : art === 'kind' || art === 'fein' ? 1 : Math.random() < Math.min(.6, (t - 1) * .13) ? (t >= 7 && Math.random() < .3 ? 3 : 2) : 1;
      pos = []; for (let i = 0; i < n; i++) pos.push(this.position(art === 'kind' ? ganz(1, 2) : this.sorteZiehen()));
    }
    const A = CH_ARTEN[art], basis = t === 1 ? 36 : t < 9 ? 29 - (t - 2) * 2.45 : 14.3 * Math.pow(.86, t - 8);
    const max = basis * (this.meister ? .7 : 1) * A.ged * (1 + (pos.length - 1) * .42) * (1 + .2 * this.verb.geduld) * (1 + .08 * this.einr.deko);
    const k = { art, pos, t: 0, max, slot: frei[ganz(0, frei.length - 1)], ein: 0, zust: null, wegT: 0, sagt: A.sagt[ganz(0, A.sagt.length - 1)], sagtT: .9, ...bild };
    this.kunden.push(k);
    if (A.neu && !this.artGesehen[art]) this.melden(A.neu, 4.5); this.artGesehen[art] = true; return k;
  },

  // ── Ereignisse ──
  ereignis(art){
    this.ereignisWar = true; this.letztesEreignis = art;
    if (art === 'ofen') { const i = this.oefen.findIndex((o) => !o); this.kaputt = { i: i >= 0 ? i : 0, klopf: 3 }; this.melden('Der Ofen spinnt! Klopf 3-mal drauf', 4); brumm(60); }
    if (art === 'aktion') { const s = ganz(0, ch_sortZahl - 1); this.aktion = { s, z: 15 }; schwebText(`${CH_SORTEN[s].n}-Aktion!`, W / 2, 215, '#B8860B', 24); brumm(30); }
    if (art === 'telefon') { this.telefon = 7; brumm(80); }
    if (art === 'bus') { this.busRest = Math.min(20, 5 + this.tag); this.busS = ganz(1, 2); this.naechst = .4; this.melden(`Ein Bus hält: ${this.busRest} Gäste wollen ${this.busS === 1 ? 'Brötchen' : 'Brezeln'}`, 4.5); brumm(60); }
    if (art === 'auftrag') this.auftragNehmen();
    if (art === 'wunsch') { const k = this.neuerKunde('stamm'); if (k) { k.wunsch = true; k.pos = [this.position(0), this.position(ch_sortZahl - 1)]; k.max *= 1.5; k.sagt = 'Heute mal anders!'; this.melden('Sonderwunsch vom Stammkunden: bringt doppelt Geld', 4); } }
    if (art === 'krank') { this.krank = true; this.helfer = 0; this.melden('Teigi ist heute krank. Zum Trost: +15 Geld', 4); this.geld(15); }
  },
  /** Große Bestellung: alles, was gerade kein Kunde braucht, geht in die Kiste */
  auftragNehmen(){ if (this.auftrag && !this.auftrag.fertig) return; const s = ganz(1, ch_sortZahl - 1), n = Math.min(12, 3 + Math.floor(this.tag / 2) + this.einr.ofen), wer = ['die Schule', 'den Sportverein', 'das Büro', 'das Straßenfest'][ganz(0, 3)]; this.auftrag = { s, b: 0, n, da: 0, lohn: Math.round(n * CH_SORTEN[s].preis * 1.3), wer }; this.melden(`Bestellung für ${wer}: ${n}× ${CH_SORTEN[s].n}`, 4.5); brumm(40); },
  anrufAnnehmen(){ this.telefon = 0; brumm(25); this.abholt = 2.5; this.melden('Bestellung! Gleich kommt jemand zum Abholen', 3.2); teilchen(90, 456, { n: 12, form: 'stern' }); },

  tick(dt){
    this.zeit += dt; const S = this;
    for (let i = 0; i < 4; i++) { this.ofenWackel[i] = Math.max(0, this.ofenWackel[i] - dt * 2.5); this.kisteHuepf[i] = Math.max(0, this.kisteHuepf[i] - dt * 2.4); }
    for (let i = 1; i < 5; i++) this.glasT[i] = Math.max(0, this.glasT[i] - dt * 2.2);
    if (this.kaufT > 0) this.kaufT = Math.max(0, this.kaufT - dt * 3);
    if (this.meldung) { this.meldung.z -= dt; if (this.meldung.z <= 0) this.meldung = null; }
    if (this.fokus) { this.fokus.t -= dt; if (this.fokus.t <= 0 || this.fokus.k.zust) this.fokus = null; }
    for (const q of this.passanten) { q.x += q.v * dt; if (q.x > 380) q.x = -20; if (q.x < -20) q.x = 380; }
    for (const d of this.dampf) { d.t += dt; d.y -= d.v * dt; d.x += Math.sin(d.t * 3 + d.w) * 7 * dt; } this.dampf = this.dampf.filter((d) => d.t < d.l);
    if (this.gold) { const g = this.gold; g.t += dt; const u = g.t / g.dauer; g.x = g.dir > 0 ? lerp(-30, W + 30, u) : lerp(W + 30, -30, u); g.y = 104 + Math.sin(g.t * 3.2) * 14; if (u >= 1) g.weg = true; }
    for (const f of this.flug) { f.t += dt / f.d; if (f.t >= 1 && !f.fertig) { f.fertig = true; if (f.k) { f.p.da = true; if (!f.k.zust && f.k.pos.every((p) => p.da)) this.bedienen(f.k); else if (!f.k.zust) teilchen(f.x1, f.y1, { n: 5, tempo: 70 }); } else if (f.ab) f.ab.da = true; } }
    this.flug = this.flug.filter((f) => !f.fertig);
    const haelt = this.banner > 0 && this.neu && this.tagKunden > 0; // Neues erst lesen lassen, der erste Kunde darf schon kommen
    for (const k of this.kunden) {
      k.ein = Math.min(1, k.ein + dt * 1.7); if (k.zust) { k.wegT += dt; continue; }
      if (k.ein >= 1) k.sagtT -= dt;
      if (this.phase === 'spiel' && k.ein >= 1 && !this.gem && !haelt) k.t += dt;
      if (k.t >= k.max && this.offen(k)) { k.zust = 'sauer'; k.wegT = 0; k.wort = 'Zu spät!'; this.leben--; brumm(80); this.kombo = 0; wackeln(7); blitz(.25, '224,69,46'); }
    }
    this.kunden = this.kunden.filter((k) => !(k.zust && k.wegT > 1.25));
    for (let j = 0; j < this.ablage.length; j++) { const a = this.ablage[j]; if (!a.da) continue; const z = this.passend(a.s, a.b, a.perf); if (z) { this.ablage.splice(j, 1); j--; this.liefern(z, a.s, a.b, a.perf, ch_ablageX(j + 1), 174); } }
    if (this.vorbei) { this.vorbei += dt; if (this.vorbei > 1.2 && laeuft) ende(this.aktuellePunkte(), `Bis Tag ${this.tag} gebacken, ${this.serviert} Kunden bedient, ${this.sterne} Sterne geholt.` + this.bilanz()); return; }
    if (this.banner > 0) this.banner -= dt;
    this.phaseT += dt;
    if (this.phase === 'spiel') this.spielTick(dt, haelt);
    else if (this.phase === 'abschluss') { const b = this.bon; for (let i = 0; i < b.sterne; i++) if (this.phaseT > 1.62 + i * .35 && b.gezeigt === i) { b.gezeigt++; brumm(30); teilchen(W / 2 + (i - 1) * 58, 318, { n: 16, form: 'stern', tempo: 170 }); } if (this.phaseT > 9) this.bonWeg(); }
    const sek = Math.max(0, Math.ceil(this.tagZeit));
    setHud([{ icon: 'uhr', text: `Tag ${this.tag} · ${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}` }, { icon: 'punkte', text: this.aktuellePunkte().toLocaleString('de-DE') + (this.gem ? '' : `<span style="display:inline-flex;margin-left:6px">${this.maxLeben > 4 || (this.maxLeben > 3 && this.punkte >= 9999) ? `${herzen(1, 1).text}&nbsp;${Math.max(0, this.leben)}` : herzen(Math.max(0, this.leben), this.maxLeben).text}</span>`) }]);
  },
  spielTick(dt, haelt){
    const z = this.zug;
    if (z && z.bewegt && this.hand) { const b = this.glasBei(z); if (b && b === z.glas) { z.glasT += dt; if (z.glasT > .16 && this.hand.b !== b && CH_SORTEN[this.hand.s].mit.includes(b)) this.streuen(b); } else { z.glas = b; z.glasT = 0; } }
    if (this.hand) this.hand.t += dt;
    if (this.komboT > 0) { this.komboT -= dt; if (this.komboT <= 0) this.kombo = 0; }
    // Öfen
    const v = this.tempo();
    for (let i = 0; i < this.oefen.length; i++) {
      const o = this.oefen[i]; if (!o || (this.kaputt && this.kaputt.i === i)) continue;
      o.t += dt * v * (this.gem && o.t > o.f[2] - .2 ? .25 : 1); o.ein = Math.min(1, o.ein + dt * 4);
      const r = this.ofenRect(i), gut = o.t >= o.f[0], weg = o.t > o.f[3];
      if (gut && this.dampf.length < (ohneBewegung ? 8 : 34) && Math.random() < dt * (weg ? 12 : 6)) this.dampf.push({ x: r.x + r.w / 2 + zufall(-22, 22), y: r.y - 5, t: 0, l: zufall(.9, 1.5), v: zufall(20, 34), r: zufall(5, 10), w: Math.random() * 6, f: weg ? '70,64,60' : '255,250,240' });
      if (this.bstufe >= 25 && this.mitT <= 0 && !weg && o.t >= (o.f[1] + o.f[2]) / 2) { this.mitT = 5; this.raus(i); schwebText('Dein Mitarbeiter hilft', r.x + r.w / 2, r.y + 20, '#2F7A3A', 13); continue; }
      if (this.helfer > 0 && o.t >= (o.f[1] + o.f[2]) / 2 && !weg) { this.helferZu = i; this.raus(i); }
      else if (this.helfer > 0 && weg) this.raus(i);
    }
    if (this.helfer > 0) { this.helfer -= dt; const ziel = this.oefen.map((o, i) => (o ? [(o.f[1] - o.t), i] : null)).filter(Boolean).sort((a, b) => a[0] - b[0])[0]; const zx = ziel ? ch_ofenX(ziel[1]) + ch_ofenW() / 2 : W / 2; this.helferX += (zx - this.helferX) * Math.min(1, dt * 7); }
    if (this.mitT > 0) this.mitT -= dt; if (this.bstufe >= 10 && (this.stationT -= dt) <= 0) { this.stationT = 9; if (this.ablage.length < ch_ablN - 1) this.ablage.push({ s: 1, b: 0, perf: true, da: true }); }
    if (this.stoss > 0) this.stoss -= dt; if (this.aktion) { this.aktion.z -= dt; if (this.aktion.z <= 0) this.aktion = null; } if (this.telefon > 0) this.telefon -= dt;
    if (this.abholt > 0) { this.abholt -= dt; if (this.abholt <= 0) { this.abholt = 0; if (!this.neuerKunde('abhol')) this.abholt = .5; } }
    if (haelt) return;
    this.tagZeit -= dt; this.naechst -= dt; const war = this.tagDauer - this.tagZeit;
    if (!this.gold && goldKommt() && this.zeit > this.goldZeit && this.tagZeit > 7) { const dir = Math.random() < .5 ? 1 : -1; this.gold = { t: 0, dauer: 5, dir, x: dir > 0 ? -30 : W + 30, y: 104, weg: false }; goldErschienen(); }
    if (this.tag >= 2 && !this.stossWar && this.tagZeit < 19) { this.stossWar = true; this.stoss = 14; schwebText('Stoßzeit!', W / 2, 225, '#D0402A', 30); blitz(.25, '255,190,80'); brumm(70); this.naechst = Math.min(this.naechst, .3); }
    if (this.tag >= 3 && !this.ereignisWar && war > 14) { const arten = ['ofen', 'telefon', 'aktion']; if (this.tag >= 6) arten.push('bus', 'auftrag', 'wunsch', 'krank'); const wahl = arten.filter((a) => a !== this.letztesEreignis); this.ereignis(this.tag <= 5 ? arten[this.tag - 3] : this.tag === 6 ? 'bus' : this.tag === 7 ? 'auftrag' : wahl[ganz(0, wahl.length - 1)]); }
    if (this.naechst <= 0) {
      if (this.busRest > 0) { const k = this.neuerKunde('normal'); if (k) { this.busRest--; k.pos = [{ s: this.busS, b: 0, unter: false, da: false }]; k.max *= 1.35; k.sagt = 'Vom Bus!'; } } else this.neuerKunde(); const t = this.tag, basis = t === 1 ? 4.4 : Math.max(.7, 5 - (t - 2) * .36);
      this.naechst = zufall(basis, basis + 2) * (this.gem ? 1.35 : 1) * (1 + .15 * this.verb.ruhig) * (this.stoss > 0 ? .5 : 1) * (this.busRest > 0 ? .35 : 1) * (this.meister ? .88 : 1) * (this.weihnachten() ? .92 : 1); if (!this.kunden.some((k) => !k.zust)) this.naechst = Math.min(this.naechst, .8);
    }
    if (this.leben <= 0) { this.vorbei = .01; return; }
    if (this.tagZeit <= 0) this.feierabend();
  },
  feierabend(){
    statMax('tage', this.tag); const z = this.ziele(), st = z.filter((g) => this.tagGeld >= g).length, bonus = st * 10 + (this.bstufe >= 30 ? this.bstufe : 0); this.sterne += st;
    this.bon = { kunden: this.tagServiert, perfekt: this.tagPerfekt, kombo: this.tagKombo, geld: this.tagGeld, sterne: st, ziele: z, bonus, gezeigt: 0 }; this.punkte += bonus; this.kasse += bonus;
    for (const k of this.kunden) if (!k.zust) { k.zust = 'froh'; k.wort = 'Bis morgen!'; k.wegT = 0; }
    this.phase = 'abschluss'; this.phaseT = 0; this.hand = null; this.zug = null; this.oefen = this.oefen.map(() => null); this.dampf = []; this.helfer = 0; this.stoss = 0; this.aktion = null; this.kaputt = null; this.telefon = 0; this.abholt = 0; this.meldung = null; this.banner = 0;
  },
  bonWeg(){
    if (this.phase !== 'abschluss') return;
    if (this.gem && this.tag >= 7) { this.phase = 'fertig'; ende(this.aktuellePunkte(), `Eine gemütliche Woche gebacken, ${this.serviert} Kunden bedient, ${this.sterne} Sterne geholt.` + this.bilanz()); return; }
    this.phase = 'zwischen'; const weiter = () => { this.phase = 'laden'; this.phaseT = 0; FX.texte = []; standSpeichern(); };
    if (this.tag % 2 && !this.gem) frage((ok) => { if (ok) { this.punkte += 25; this.kasse += 25; schwebText('+25 Geld', W / 2, 240, F.gruen, 24); teilchen(W / 2, 240, { n: 24, form: 'stern' }); } weiter(); });
    else if (!karten(kartenAuswahl(CH_VERB, this.verb, (k) => !this.gem || !['geduld', 'leben', 'ruhig'].includes(k)), 'Geschenk des Tages', (k) => { this.karteNehmen(k); weiter(); })) weiter();
  },
  karteNehmen(k){ this.verb[k]++; if (k === 'leben') { this.maxLeben++; this.leben++; } },
  /** Lohnt sich als Nächstes: das Günstigste, mit Vorliebe für Öfen */
  kaufTipp(){ const geht = CH_REIHE.filter((k) => this.einr[k] < CH_EINR[k].p.length && this.kasse >= CH_EINR[k].p[this.einr[k]]); return geht.includes('ofen') ? 'ofen' : geht.includes('blech') ? 'blech' : geht.sort((a, b) => CH_EINR[a].p[this.einr[a]] - CH_EINR[b].p[this.einr[b]])[0] || null; },
  kaufen(k){ const d = CH_EINR[k], st = this.einr[k]; if (st >= d.p.length || this.kasse < d.p[st]) return false; this.kasse -= d.p[st]; this.einr[k]++; this.kaufT = 1; this.kaufK = k; standSpeichern(); return true; },
  ladenTipp(p){
    if (this.phaseT < .35) return;
    for (let i = 0; i < CH_REIHE.length; i++) { const r = ch_kachel(i); if (this.in(p, r, 1)) { const k = CH_REIHE[i]; if (this.kaufen(k)) { brumm(30); schwebText('Gekauft!', r.x + r.w / 2, r.y + 20, F.gruen, 18); teilchen(r.x + 29, r.y + 30, { n: 22, form: 'stern', tempo: 170 }); } else brumm(12); return; } }
    if (this.in(p, CH_WEITER, 4)) this.naechsterTag();
  },
  naechsterTag(){ this.tag++; this.leben = Math.min(this.maxLeben, this.leben + 1); this.tagBeginnen(); standSpeichern(); },
  // ── Später weiterspielen (Version 299): Stand vom Einkauf oder vom Beginn des Tages ──
  sichern(){ const o = {}; for (const k of ['punkte', 'kasse', 'leben', 'maxLeben', 'tag', 'serviert', 'sterne', 'perfekt', 'einr', 'verb', 'phase', 'artGesehen', 'gelernt', 'stamm', 'schwung', 'bstufe', 'meister', 'gem']) o[k] = this[k]; return o; },
  standText(){ return `Tag ${this.phase === 'laden' ? this.tag + 1 : this.tag}, ${this.aktuellePunkte().toLocaleString('de-DE')} Punkte`; },
  laden(d){ const ph = d.phase; Object.assign(this, d); this.tagBeginnen(); if (ph === 'laden') { this.phase = 'laden'; this.phaseT = 0; this.banner = 0; this.kunden = []; this.ablage = []; } },

  // ── Malen ──
  hintergrund(){
    const schl = [c.width, FELD_PX, ch_plaetze, ch_ablN, ch_sortZahl, this.einr.ofen, this.einr.deko, this.einr.umluft, this.einr.glas].join('/');
    if (!ch_bg || ch_bgSchl !== schl) {
      x.save(); x.setTransform(SKAL, 0, 0, FELD_PX / H, 0, 0); ch_festMalen(this.einr); ch_festTheke(this.einr);
      ch_bg = document.createElement('canvas'); ch_bg.width = c.width; ch_bg.height = FELD_PX; ch_bg.getContext('2d').drawImage(c, 0, 0); ch_bgSchl = schl; x.restore(); GEBACKEN = true;
    }
    x.drawImage(ch_bg, 0, 0, W, H);
  },
  malen(zeit){
    if (!this.einr) return; const flach = !this.drei; if (flach) this.hintergrund(); else this.schilder();
    const u = klemm(1 - this.tagZeit / this.tagDauer, 0, 1), L = this.lage(), f = CH_FENSTER;
    if (flach) {
    // Blick auf die Straße: Leute gehen vorbei, das Licht wandert vom Morgen zum Abend
    x.save(); x.beginPath(); for (let i = 0; i < 3; i++) x.rect(f.x + i * f.w / 3 + (i ? 2.5 : 0), f.y, f.w / 3 - (i % 2 ? 5 : 2.5), f.h); x.clip();
    x.globalAlpha = .7; for (const q of this.passanten) { const y = f.y + f.h - 8 - Math.abs(Math.sin(zeit * 5 + q.f)) * 1.5; x.fillStyle = ['#7A5C8E', '#4A7A8C', '#A85A4A'][q.f]; rr(q.x - 7, y - 26, 14, 26, 6); x.fill(); x.fillStyle = '#EDBB94'; x.beginPath(); x.arc(q.x, y - 31, 5.5, 0, 7); x.fill(); x.fillStyle = '#4A2E1C'; x.beginPath(); x.arc(q.x, y - 32.5, 5.6, Math.PI, 0); x.fill(); } x.globalAlpha = 1;
    if (u < .25) { x.fillStyle = `rgba(255,170,110,${.34 * (1 - u / .25)})`; x.fillRect(f.x, f.y, f.w, f.h); }
    if (u > .5) { const v = (u - .5) * 2; x.fillStyle = linear(0, f.y, 0, f.y + f.h, [[0, `rgba(60,50,120,${.5 * v})`], [1, `rgba(255,120,50,${.42 * v})`]]); x.fillRect(f.x, f.y, f.w, f.h); if (v > .3) { x.fillStyle = `rgba(255,226,130,${Math.min(1, (v - .3) * 1.6)})`; for (let i = 0; i < 6; i++) for (let a = 0; a < 3; a++) if (zufallFest(i * 7 + a) > .35) x.fillRect(f.x + 1 + [0, 58, 124, 180, 240, 298][i] + a * 15, f.y + f.h - 12 - [60, 48, 66, 52, 60, 50][i] + 9, 8, 11); } }
    x.restore();
    for (const lx of [121, 239]) { x.fillStyle = radial(lx, 38, 0, 70, [[0, `rgba(255,232,150,${.34 + u * .3})`], [1, 'rgba(255,220,130,0)']]); x.fillRect(lx - 70, 15, 140, 100); }
    }
    if (this.stoss > 0) { x.fillStyle = `rgba(255,90,40,${.07 + .05 * Math.sin(zeit * 7)})`; x.fillRect(0, 15, W, 137); }
    // Kunden hinter der Theke
    if (flach) x.save(), x.beginPath(), x.rect(0, 15, W, 136), x.clip(); if (flach) for (const k of this.kunden) ch_kundeMalen(k, zeit); if (flach) x.restore();
    // Auslage hinter Glas
    this.ablage.forEach((a, j) => { if (!a.da) return; if (flach) ch_ware(a.s, a.b, ch_ablageX(j), 173, (ch_ablN === 6 ? .54 : .62) * CH_SORTEN[a.s].kl, 1, { schat: false }); if (a.perf) ch_stern(ch_ablageX(j) + 17, 167, 4.5, true); });
    if (flach) x.fillStyle = 'rgba(255,255,255,.26)'; if (flach) for (const [a, d] of [[28, 26], [66, 8], [204, 18]]) { x.beginPath(); x.moveTo(a + 14, 162); x.lineTo(a + 14 + d, 162); x.lineTo(a + d, 187); x.lineTo(a, 187); x.fill(); }
    for (const k of this.kunden) ch_zettel(k, zeit, L.arbeit, this.fokus && this.fokus.k === k);
    for (let i = 0; i < this.oefen.length; i++) this.ofenMalen(i, this.oefen[i], zeit, L);
    for (const d of this.dampf) { const a = d.t / d.l; x.fillStyle = `rgba(${d.f},${.34 * Math.sin(Math.min(1, a) * Math.PI)})`; x.beginPath(); x.arc(d.x, d.y, d.r * (.6 + a), 0, 7); x.fill(); }
    this.bankMalen(zeit, L); this.kistenMalen(zeit, L);
    if (flach && this.helfer > 0) { const hy = CH_BANK_Y + 4 - Math.abs(Math.sin(zeit * 8)) * 7; teigi(this.helferX, hy, 58, { squash: 1 + Math.sin(zeit * 16) * .05 }); }
    // Fliegende Ware
    if (flach) for (const w of this.flug) { const t = ease.aus(Math.min(1, w.t)), mx = (w.x0 + w.x1) / 2, my = Math.min(w.y0, w.y1) - 46, q = 1 - t; ch_ware(w.s, w.b, q * q * w.x0 + 2 * q * t * mx + t * t * w.x1, q * q * w.y0 + 2 * q * t * my + t * t * w.y1, lerp(.95, w.k ? .5 : .6, t), 1, { schat: false, rot: q * Math.sin(w.t * 9) * .4 }); }
    if (this.phase === 'spiel') this.leisteMalen(zeit);
    if (this.phase === 'spiel' && laeuft && !this.vorbei) this.hinweis(zeit, L);
    if (this.hand && this.zug && this.zug.bewegt) { const z = this.zug; x.fillStyle = 'rgba(40,20,5,.22)'; x.beginPath(); x.ellipse(z.x, z.y + 6, 24, 6, 0, 0, 7); if (flach) x.fill(); if (flach) ch_ware(this.hand.s, this.hand.b, z.x, z.y - 24, 1.05, 0, { schat: false, rot: Math.sin(zeit * 9) * .05 }); if (z.glasT > 0 && CH_SORTEN[this.hand.s].mit.includes(z.glas) && this.hand.b !== z.glas) { x.strokeStyle = '#FFC72C'; x.lineWidth = 4; x.beginPath(); x.arc(z.x, z.y - 24, 34, -Math.PI / 2, -Math.PI / 2 + Math.min(1, z.glasT / .16) * 6.28); x.stroke(); } }
    if (this.gold && !this.gold.weg) { const g = this.gold; goldGlanz(g.x, g.y, 22, zeit); x.save(); x.translate(g.x, g.y); x.rotate(Math.sin(zeit * 4) * .25); if (flach) ch_goldBrezel(.95 + Math.sin(zeit * 6) * .05); x.restore(); }
    if (this.banner > 0 && laeuft && this.phase === 'spiel') this.bannerMalen();
    if (this.phase === 'abschluss' || this.phase === 'fertig') ch_bonMalen(this, zeit);
    if (this.phase === 'zwischen') { x.fillStyle = 'rgba(38,18,6,.9)'; VOLL(); }
    if (this.phase === 'laden') ch_ladenMalen(this, zeit);
  },
  /** Nur in 3D: Schrift, die in 2D im Hintergrund steht */
  schilder(){ for (let i = this.einr.ofen + 2; i < ch_plaetze; i++) { const m = ch_ofenX(i) + ch_ofenW() / 2; text('Platz für', m, CH_OFEN_Y + CH_OFEN_H / 2 - 9, { gr: 12, farbe: '#FFE3A8' }); text('einen Ofen', m, CH_OFEN_Y + CH_OFEN_H / 2 + 7, { gr: 12, farbe: '#FFE3A8' }); } for (let i = 0; i < ch_sortZahl; i++) text(CH_SORTEN[i].n, ch_kisteX(i) + ch_kisteW() / 2, CH_KISTE_Y + 41.5, { gr: 13, farbe: F.braun, schat: false }); },
  pfeil(px, py, zeit){ const b = Math.abs(Math.sin(zeit * 5)) * 7; x.save(); x.translate(px, py - b); x.fillStyle = '#FFC72C'; x.strokeStyle = '#4B2A14'; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, 14); x.lineTo(-12, 0); x.lineTo(-5, 0); x.lineTo(-5, -13); x.lineTo(5, -13); x.lineTo(5, 0); x.lineTo(12, 0); x.closePath(); x.stroke(); x.fill(); x.restore(); },
  bankMalen(zeit, L){
    const h = this.hand, gezogen = this.zug && this.zug.bewegt, brett = CH_BRETT;
    if (h && !gezogen && this.drei) ; else if (h && !gezogen) { const hu = h.t < .25 ? (1 - h.t / .25) * 10 : 0; ch_ware(h.s, h.b, brett.x + 45, brett.y + 24 - hu, 1.02, 0); }
    else if (!h) text('Teig hierher', brett.x + 45, brett.y + 24, { gr: 11, farbe: 'rgba(110,68,25,.6)', art: '700', schat: false });
    // Will jemand genau das, was auf dem Brett liegt, oder fehlt noch etwas obendrauf?
    let glas = 0; if (h && !(L.fehlt.get(ch_key(h.s, h.b)) > 0)) for (const b of CH_SORTEN[h.s].mit) if (this.hatDrauf(b) && L.fehlt.get(ch_key(h.s, b)) > 0) glas = b;
    if (h && !h.b && !glas && this.phase === 'spiel') { const d = this.dran(); if (d && d.s === h.s && d.b) glas = d.b; } this.glasTipp = glas;
    CH_GLAS.forEach((b, j) => {
      const r = this.glasRect(j), cx = r.x + r.w / 2, py = r.y + 34, da = this.hatDrauf(b);
      if (!da) { rr(r.x + 4, r.y + 5, r.w - 8, r.h - 11, 9); x.strokeStyle = 'rgba(95,58,20,.38)'; x.lineWidth = 1.4; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]); text('ab Tag ' + CH_DRAUF[b].ab, cx, r.y + 26, { gr: 11, farbe: 'rgba(85,50,15,.75)', art: '700', schat: false }); return; }
      const passt = !h || CH_SORTEN[h.s].mit.includes(b), leucht = glas === b;
      if (leucht) { const pu = .5 + .5 * Math.sin(zeit * 7); x.fillStyle = `rgba(255,214,80,${.45 + pu * .35})`; rr(r.x + 2, r.y + 1, r.w - 4, r.h - 4, 10); x.fill(); x.strokeStyle = '#E09A00'; x.lineWidth = 2.2; x.stroke(); }
      const g = this.glasT[b]; if (!this.drei) ch_glas(b, cx - (g > 0 && !gezogen ? Math.sin(Math.min(1, g) * 3) * 10 : 0), py, passt, g > 0 ? Math.sin(Math.min(1, g) * Math.PI) : 0);
      text(CH_DRAUF[b].n, cx, r.y + 41.5, { gr: 11, farbe: passt ? F.braun : 'rgba(75,42,20,.45)', schat: false });
    });
  },
  kistenMalen(zeit, L){
    const w = ch_kisteW(), d = this.phase === 'spiel' ? this.dran() : null, frei = this.oefen.some((o) => !o);
    for (let i = 0; i < ch_sortZahl; i++) {
      const kx = ch_kisteX(i), ky = CH_KISTE_Y, gew = this.hand && this.hand.s === i, hu = this.kisteHuepf[i];
      let n = 0; for (const [k, v] of L.fehlt) if (+k[0] === i) n += v;
      const dran = !this.hand && frei && d && d.s === i;
      if (gew || dran) { const pu = .5 + .5 * Math.sin(zeit * 6); x.strokeStyle = gew ? '#FFC72C' : `rgba(255,214,80,${.45 + pu * .55})`; x.lineWidth = gew ? 4 : 3; rr(kx - 1, ky + 4, w + 2, CH_KISTE_H - 4, 9); x.stroke(); }
      if (hu > 0 && !this.drei) ch_ware(i, 0, kx + w / 2, ky + 10 - Math.sin(hu * Math.PI) * 12, .7, 0, { schat: false });
      if (n > 0) { const bx = kx + w - 12, by = ky + 9; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(bx, by, 11.5, 0, 7); x.fill(); x.fillStyle = '#D0402A'; x.beginPath(); x.arc(bx, by, 10, 0, 7); x.fill(); text(String(n), bx, by + .8, { gr: 13, farbe: '#FFFFFF', schat: false }); }
    }
  },
  /** Leiste unten: Teigi-Knopf und je nach Lage Tagesziel, Hinweis, Telefon, Stoßzeit oder Aktion */
  leisteMalen(zeit){
    const bereit = this.schwung >= 1 && this.helfer <= 0, tx = 31, ty = 459;
    if (bereit) { const pu = .5 + .5 * Math.sin(zeit * 7); x.fillStyle = `rgba(255,205,60,${.35 + pu * .35})`; x.beginPath(); x.arc(tx, ty, 21 + pu * 2.5, 0, 7); x.fill(); }
    x.fillStyle = radial(tx, ty, 2, 19, [[0, bereit ? '#FFF3C2' : '#7A5230'], [1, bereit ? '#FFC72C' : '#4A2A14']]); x.beginPath(); x.arc(tx, ty, 18, 0, 7); x.fill();
    x.lineWidth = 3.4; x.strokeStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(tx, ty, 18, 0, 7); x.stroke(); const anteil = this.helfer > 0 ? this.helfer / this.helferN : this.schwung; if (anteil > 0) { x.lineCap = 'round'; x.strokeStyle = this.helfer > 0 ? '#6BD67E' : '#FFC72C'; x.beginPath(); x.arc(tx, ty, 18, -Math.PI / 2, -Math.PI / 2 + 6.283 * anteil); x.stroke(); }
    if (this.helfer <= 0) { x.globalAlpha = this.krank ? .3 : bereit ? 1 : .8; teigi(tx, ty + 13 - (bereit ? Math.abs(Math.sin(zeit * 6)) * 3 : 0), 28); x.globalAlpha = 1; }
    const kaestchen = (f1, f2, rand) => { rr(60, 443, 292, 32, 16); x.fillStyle = linear(0, 443, 0, 475, [[0, f1], [1, f2]]); x.fill(); if (rand) { x.strokeStyle = rand; x.lineWidth = 1.8; x.stroke(); } };
    const pass = (t, gr, px, br, farbe) => { x.font = `800 ${gr}px "Plus Jakarta Sans", system-ui, sans-serif`; const b = x.measureText(t).width; text(t, px, 459.5, { gr: b > br ? Math.max(10.5, gr * br / b) : gr, farbe, schat: false }); };
    if (this.telefon > 0) { const r = Math.sin(zeit * 34) * .16; kaestchen('#4CC068', '#25803C', '#D8FFE0'); x.save(); x.translate(82, 459); x.rotate(r - .6); x.fillStyle = '#FFFFFF'; rr(-10, -8, 20, 6, 3); x.fill(); rr(-11, -6, 6, 8, 2); x.fill(); rr(5, -6, 6, 8, 2); x.fill(); x.restore(); pass('Telefon! Antippen für Großauftrag', 13.5, 220, 240, '#FFFFFF'); return; }
    if (this.tippText) { kaestchen('#4A2A12', '#2B170A', '#FFC72C'); pass(this.tippText, 13.5, 206, 272, '#FFE08A'); return; }
    if (this.meldung) { kaestchen('#FFFDF6', '#FFE9BE', '#E0A526'); pass(this.meldung.t, 13, 206, 272, F.braun); return; }
    if (this.stoss > 0) { kaestchen('#E8603C', '#B0301C', '#FFD9A0'); x.save(); rr(60, 443, 292, 32, 16); x.clip(); x.fillStyle = 'rgba(255,220,120,.35)'; x.fillRect(60, 443, 292 * this.stoss / 14, 32); x.restore(); const m = 1.5 + .25 * this.verb.stoss; pass(`Stoßzeit! Geld × ${String(m).replace('.', ',')}`, 14.5, 206, 270, '#FFFFFF'); return; }
    if (this.aktion) { kaestchen('#FFD95A', '#F2AE00', '#FFF6D8'); ch_ware(this.aktion.s, 0, 88, 458, .5, 1, { schat: false }); pass(`${CH_SORTEN[this.aktion.s].n}-Aktion: doppelt Geld, noch ${Math.ceil(this.aktion.z)} s`, 13, 226, 230, F.braun); return; }
    if (this.auftrag && !this.auftrag.fertig && Math.floor(zeit / 3) % 2) { const A = this.auftrag; kaestchen('#DCEBFA', '#A9CBEB', '#4F8FC9'); ch_ware(A.s, A.b, 88, 458, .5, 1, { schat: false }); pass(`Bestellung: ${A.da} von ${A.n}, bringt ${A.lohn}`, 13, 226, 230, '#1E3F5E'); return; }
    // Tagesziel mit drei Sternen
    kaestchen('#5A3820', '#39200F', 'rgba(255,215,140,.35)'); ch_muenze(77, 459, 8.5); text(String(this.tagGeld), 90, 459.5, { gr: 14, farbe: '#FFE9B0', ausr: 'left', schat: false });
    const z = this.ziele(), bx = 126, bw = this.kombo > 1 ? 158 : 208, pos = [.3, .62, .97]; let an = 0; const g = this.tagGeld; an = g < z[0] ? g / z[0] * pos[0] : g < z[1] ? lerp(pos[0], pos[1], (g - z[0]) / (z[1] - z[0])) : Math.min(1, lerp(pos[1], pos[2], (g - z[1]) / (z[2] - z[1])));
    rr(bx, 455, bw, 8, 4); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill(); if (an > .02) { rr(bx, 455, bw * an, 8, 4); x.fillStyle = linear(0, 455, 0, 463, [[0, '#FFE58A'], [1, '#F2A500']]); x.fill(); } pos.forEach((p, i) => ch_stern(bx + bw * p, 458.5, 10, g >= z[i], '#7A4F00'));
    if (this.kombo > 1) { const a = klemm(this.komboT / this.komboLang(), 0, 1); rr(300, 447, 46, 24, 12); x.fillStyle = '#C24A1E'; x.fill(); x.save(); rr(300, 447, 46, 24, 12); x.clip(); x.fillStyle = '#F2A516'; x.fillRect(300, 447, 46 * a, 24); x.restore(); text('× ' + this.kombo, 323, 459.5, { gr: 14, farbe: '#FFFFFF' }); }
  },
  bannerMalen(){
    const n = this.neu, t = this.bannerN - this.banner, a = Math.min(1, this.banner * 3, t * 5), s = ease.feder(Math.min(1, t * 3)), h = n ? 92 : 36;
    x.save(); x.globalAlpha = Math.max(0, a); x.translate(W / 2, n ? 254 : 174); x.scale(s, s); const w = n ? 268 : 206;
    x.fillStyle = 'rgba(0,0,0,.35)'; rr(-w / 2, -h / 2 + 4, w, h, 18); x.fill(); rr(-w / 2, -h / 2, w, h, 18); x.fillStyle = linear(0, -h / 2, 0, h / 2, [[0, '#5E3B22'], [1, '#371E0E']]); x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 2; x.stroke();
    if (n) { const s0 = n.s ?? { 1: 1, 3: 0, 2: 2, 4: 3 }[n.b]; x.fillStyle = 'rgba(255,225,150,.16)'; x.beginPath(); x.arc(-w / 2 + 46, -14, 31, 0, 7); x.fill(); ch_ware(s0, n.b || 0, -w / 2 + 46, -14, .86, 1, { schat: false }); text(`Tag ${this.tag}`, 34, -29, { gr: 13, farbe: '#FFE9C8', art: '700', schat: false }); text(n.titel, 34, -9, { gr: n.titel.length > 13 ? 17 : 20, farbe: '#FFE08A', schrift: 'Fraunces' }); n.z.forEach((q, i) => text(q, 0, 18 + i * 15, { gr: 11.5, farbe: '#F9EBD0', art: '700', schat: false })); }
    else { text(`Tag ${this.tag}`, 0, -6, { gr: 16, farbe: '#FFE08A', schrift: 'Fraunces' }); text(this.tag === 1 ? 'Gleich kommt der erste Kunde' : this.weihnachten() ? 'Weihnachtsgeschäft: viel los!' : 'Heute kommen noch mehr Kunden', 0, 10, { gr: 10.5, farbe: '#F9EBD0', art: '700', schat: false }); }
    x.restore();
  },
  ofenMalen(i, o, zeit, L){
    const r = this.ofenRect(i), wa = this.ofenWackel[i], dx = wa > 0 && !ohneBewegung ? Math.sin(wa * 40) * 3 * wa : 0, mx = r.x + r.w / 2, eng = r.w < 100, kaputt = this.kaputt && this.kaputt.i === i;
    const fx = r.x + 11, fy = r.y + 28, fw = r.w - 22, fh = 53, st = !o ? 'leer' : o.t < o.f[0] ? 'roh' : o.t <= o.f[3] ? 'gut' : 'weg';
    if (dx) { x.save(); x.beginPath(); x.rect(r.x - 6, r.y - 4, r.w + 12, r.h + 6); x.clip(); x.translate(dx, 0); if (!this.drei) x.drawImage(ch_bg, 0, 0, W, H); } else x.save();
    if (!this.drei) {
    // Lichtschein auf der Wand
    if (o && !kaputt) { x.globalCompositeOperation = 'lighter'; x.fillStyle = radial(mx, r.y + 60, 20, r.w * .82, [[0, `rgba(255,130,30,${.16 + Math.sin(zeit * 7 + i) * .03})`], [1, 'rgba(255,110,20,0)']]); x.fillRect(r.x - 14, r.y - 6, r.w + 28, r.h + 12); x.globalCompositeOperation = 'source-over'; }
    x.save(); rr(fx, fy, fw, fh, 6); x.clip();
    if (o) {
      const fl = kaputt ? .25 : .88 + Math.sin(zeit * 9 + i) * .05 + Math.sin(zeit * 23 + i * 2) * .04;
      x.fillStyle = radial(mx, fy + fh, 4, fw * .85, [[0, `rgba(255,205,100,${fl})`], [.5, `rgba(240,125,35,${fl * .9})`], [1, 'rgba(95,32,10,.95)']]); x.fillRect(fx, fy, fw, fh);
      x.fillStyle = 'rgba(50,16,4,.55)'; x.fillRect(fx, fy + fh - 12, fw, 2.4); x.fillRect(fx, fy + 8, fw, 1.4);
      const ton = o.t < o.f[0] ? Math.pow(o.t / o.f[0], 1.3) * .85 : o.t <= o.f[2] ? .85 + .15 * Math.min(1, (o.t - o.f[0]) / (o.f[1] - o.f[0])) : o.t <= o.f[3] ? 1 + .25 * (o.t - o.f[2]) / (o.f[3] - o.f[2]) : 1.3 + .7 * Math.min(1, (o.t - o.f[3]) / 2);
      const auf = (1 + .14 * Math.min(1, o.t / o.f[0])) * (.55 + .45 * ease.feder(o.ein)) * (eng ? .8 : 1), by = fy + fh - 13;
      if (o.n > 1) { ch_ware(o.s, o.b, mx + (eng ? 10 : 15), by - CH_SORTEN[o.s].h * .5 * auf * .78, .78 * auf, ton); ch_ware(o.s, o.b, mx - (eng ? 10 : 15), by - CH_SORTEN[o.s].h * .4 * auf * .78 + 3, .78 * auf, ton); }
      else ch_ware(o.s, o.b, mx, by - CH_SORTEN[o.s].h * .42 * auf, auf, ton);
      if (!kaputt) { x.fillStyle = `rgba(255,150,50,${.1 + Math.sin(zeit * 5) * .04})`; x.fillRect(fx, fy, fw, fh); }
    } else { x.fillStyle = radial(mx, fy + fh, 2, fw * .7, [[0, 'rgba(150,65,25,.6)'], [1, 'rgba(20,12,8,0)']]); x.fillRect(fx, fy, fw, fh); }
    x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(fx + 10, fy); x.lineTo(fx + 26, fy); x.lineTo(fx + 6, fy + fh); x.lineTo(fx - 10, fy + fh); x.fill(); x.restore();
    }
    // Bedienleiste: Lüfter, Backuhr, Lampe oder Schild
    if (this.einr.umluft) { x.fillStyle = '#15181C'; x.beginPath(); x.arc(r.x + 17, r.y + 12.5, 6.6, 0, 7); x.fill(); ch_luefter(r.x + 17, r.y + 12.5, 5.6, o ? zeit * 13 : .4); }
    const lc = kaputt ? (Math.sin(zeit * 18) > 0 ? '#FF4B3A' : '#5A1A14') : st === 'roh' ? '#FFB020' : '#7B8792'; const lx = r.x + r.w - 17; x.fillStyle = radial(lx, r.y + 12.5, 0, 7, [[0, lc], [.5, lc], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.arc(lx, r.y + 12.5, 6, 0, 7); x.fill();
    if (this.einr.uhr && st === 'roh' && !kaputt) text(((o.f[1] - o.t) / this.tempo()).toFixed(1).replace('.', ','), mx, r.y + 13, { gr: 11.5, farbe: '#7BF098', schat: false });
    // Skala
    const gx = r.x + 9, gy = r.y + 98, gw = r.w - 18, gh = 10;
    if (o) {
      const max = o.f[3] + 1.8, q = (v) => gx + gw * Math.min(1, v / max);
      x.save(); rr(gx, gy, gw, gh, 5); x.clip(); x.fillStyle = '#F6DDA2'; x.fillRect(gx, gy, gw, gh); x.fillStyle = '#4BC067'; x.fillRect(q(o.f[0]), gy, q(o.f[3]) - q(o.f[0]), gh); x.fillStyle = '#FFD02E'; x.fillRect(q(o.f[1]), gy, q(o.f[2]) - q(o.f[1]), gh); x.fillStyle = '#E0452E'; x.fillRect(q(o.f[3]), gy, gw, gh); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(gx, gy, gw, 3); x.restore();
      const nx = q(o.t); x.fillStyle = '#FFFFFF'; x.strokeStyle = '#2B170A'; x.lineWidth = 1.4; rr(nx - 2.4, gy - 3.5, 4.8, gh + 7, 2.4); x.fill(); x.stroke();
    } else text(this.hand ? 'Hier rein' : 'frei', mx, gy + 5.5, { gr: 11, farbe: this.hand ? '#FFE08A' : 'rgba(255,255,255,.7)', art: '800', schat: false });
    if (!o && !kaputt && this.hand && !this.glasTipp && this.phase === 'spiel') { x.strokeStyle = `rgba(255,214,80,${.5 + .5 * Math.sin(zeit * 6)})`; x.lineWidth = 3; rr(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 13); x.stroke(); }
    const schild = (t, f1, f2, gr = 12.5) => { rr(r.x + 5, r.y + 2.5, r.w - 10, 19, 9); x.fillStyle = linear(0, r.y + 2, 0, r.y + 21, [[0, f1], [1, f2]]); x.fill(); text(t, mx, r.y + 12.5, { gr, farbe: '#FFFFFF' }); };
    if (kaputt) { schild(`Klopf! ${this.kaputt.klopf}×`, '#E8603C', '#A32A18'); for (let q = 0; q < 3; q++) { const u = (zeit * 1.7 + q / 3) % 1; x.fillStyle = `rgba(255,${200 - u * 90 | 0},60,${1 - u})`; x.beginPath(); x.arc(mx + Math.sin(q * 5 + Math.floor(zeit * 1.7 + q / 3)) * 24, fy + 22 - u * 30, 2.6, 0, 7); x.fill(); } }
    else if (st === 'gut') { const pf = o.t >= o.f[1] && o.t <= o.f[2], pu = .5 + .5 * Math.sin(zeit * (pf ? 12 : 8)); x.strokeStyle = pf ? `rgba(255,208,46,${.65 + pu * .35})` : `rgba(76,217,100,${.5 + pu * .5})`; x.lineWidth = pf ? 4.5 : 3; rr(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14); x.stroke(); if (pf) schild('Perfekt!', '#FFB52E', '#D07800'); else schild('Fertig!', '#5BD46E', '#2F9A47'); }
    else if (st === 'weg') schild('Raus damit', '#D8452E', '#96200F', eng ? 11.5 : 12.5);
    x.restore();
  },
  /** Kleine Hilfe: am ersten Tag Schritt für Schritt, später nur bei Neuem */
  hinweis(zeit, L){
    this.tippText = null; const mitte = (i) => ch_ofenX(i) + ch_ofenW() / 2;
    if (this.kaputt && !this.gelernt.kaputt) { this.pfeil(mitte(this.kaputt.i), CH_OFEN_Y + 38, zeit); this.tippText = 'Der Ofen spinnt: 3-mal draufklopfen'; return; }
    if (this.tag === 1 && this.serviert < 3) {
      const fertig = this.oefen.findIndex((o) => o && o.t >= o.f[0]), frei = this.oefen.findIndex((o) => !o), d = L.erste;
      if (fertig >= 0) { const o = this.oefen[fertig]; this.tippText = o.t < o.f[1] ? 'Grün ist gut, Gelb ist perfekt!' : 'Jetzt den Ofen antippen'; this.pfeil(mitte(fertig), CH_OFEN_Y - 17, zeit); }
      else if (this.hand && frei >= 0) { this.tippText = 'Jetzt einen freien Ofen antippen'; this.pfeil(mitte(frei), CH_OFEN_Y - 17, zeit); }
      else if (d && frei >= 0) { this.tippText = `Tippe die Kiste „${CH_SORTEN[d.s].n}“ an`; this.pfeil(ch_kisteX(d.s) + ch_kisteW() / 2, CH_KISTE_Y - 8, zeit); }
      else if (this.oefen.some(Boolean)) this.tippText = 'Warte, bis der Zeiger im Gelben ist';
      return;
    }
    const n = this.neu; if (n && n.b && !this.gelernt[n.b] && this.banner <= 0) {
      const s = CH_SORTEN.findIndex((_, i) => L.fehlt.get(ch_key(i, n.b)) > 0);
      if (this.hand && CH_SORTEN[this.hand.s].mit.includes(n.b) && this.glasTipp === n.b) { this.tippText = `Jetzt ${n.b === 3 ? 'aufs Messer' : 'aufs Glas „' + CH_DRAUF[n.b].n + '“'} tippen`; this.pfeil(ch_glasX(CH_GLAS.indexOf(n.b)) + 31, CH_BANK_Y - 6, zeit); }
      else if (!this.hand && s >= 0 && this.oefen.some((o) => !o)) { this.tippText = `Für ${CH_NAMEN[ch_key(s, n.b)]}: erst Kiste „${CH_SORTEN[s].n}“`; this.pfeil(ch_kisteX(s) + ch_kisteW() / 2, CH_KISTE_Y - 8, zeit); }
    }
  },
  testZug(){
    const nichts = { x: 200, y: 62, warte: 300 }, m = (i) => ({ x: ch_ofenX(i) + ch_ofenW() / 2, y: CH_OFEN_Y + 60, warte: 220 });
    if (this.vorbei) return nichts;
    if (this.phase === 'abschluss') return { x: 180, y: 300, warte: 500 };
    if (this.phase === 'laden') { const k = this.kaufTipp(); if (k) { const r = ch_kachel(CH_REIHE.indexOf(k)); return { x: r.x + 80, y: r.y + 40, warte: 350 }; } return { x: 180, y: 444, warte: 400 }; }
    if (this.phase !== 'spiel') return nichts;
    if (this.gold && !this.gold.weg && this.gold.t > 1.2) return { x: this.gold.x, y: this.gold.y, warte: 250 };
    if (this.kaputt) return m(this.kaputt.i);
    for (let i = 0; i < this.oefen.length; i++) { const o = this.oefen[i]; if (o && (o.t > o.f[3] || (this.helfer <= 0 && o.t >= o.f[1]))) return m(i); }
    if (this.schwung >= 1 && this.helfer <= 0 && this.oefen.some(Boolean)) return { x: 31, y: 458, warte: 250 };
    if (this.telefon > 0) return { x: 200, y: 458, warte: 250 };
    const frei = this.oefen.findIndex((o) => !o); if (frei < 0) return nichts;
    const L = this.lage(), h = this.hand;
    if (h) {
      if (L.fehlt.get(ch_key(h.s, h.b)) > 0) return m(frei);
      const b = CH_SORTEN[h.s].mit.find((q) => this.hatDrauf(q) && L.fehlt.get(ch_key(h.s, q)) > 0); if (b) return { x: ch_glasX(CH_GLAS.indexOf(b)) + 31, y: CH_BANK_Y + 26, warte: 220 };
    }
    const d = L.erste; if (!d) return nichts;
    return { x: ch_kisteX(d.s) + ch_kisteW() / 2, y: CH_KISTE_Y + 40, warte: 220 };
  },
};
