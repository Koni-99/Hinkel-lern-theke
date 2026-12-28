// ───────── Schädlinge abwehren ─────────
// Version 298 neu: Fallen frei aufstellen, zwei Ausbau-Wege je Falle, 8 Fallen-Arten mit Teigi als Held, Schädlinge mit Schichten,
// sichtbare Geschosse, 4 Lager zur Wahl, Wellen selbst starten, Tempo 1×/2×/3×. Karten, Schädlinge und Fallen: schutz-*.js
const SZ_VERB = {
  koerner: { n: 'Kornspeicher', z: ['+25 % Körner', 'pro Schädling'], max: 2, sym: () => SYM.korn() },
  lager: { n: 'Dicke Tür', z: ['+6 Herzen', 'fürs Lager'], max: 2, sym: () => SYM.herz() },
  rabatt: { n: 'Großeinkauf', z: ['Alles 15 %', 'billiger'], max: 2, sym: () => SYM.kiste() },
  reich: { n: 'Weitblick', z: ['Alle Fallen', '+10 % Reichweite'], max: 2, sym: () => SYM.ziel() },
  tempo: { n: 'Flinke Fallen', z: ['Fallen treffen', '12 % schneller'], max: 2, sym: () => SYM.blitz() },
  knall: { n: 'Knusper-Knall', z: ['Jeder 6. Schädling', 'platzt mit Wumms'], max: 2, sym: () => SYM.stern() },
};
const SZ_ZIELWAHL = ['Erster', 'Letzter', 'Stärkster'];
const SZ_START = { rx: 230, ry: 378, w: 124, h: 40 }, SZ_TEMPO = { rx: 6, ry: 378, w: 46, h: 40 }, SZ_KRAFT = { rx: 56, ry: 378, w: 46, h: 40 };
const sz_in = (p, b, m = 2) => p.x > b.rx - m && p.x < b.rx + b.w + m && p.y > b.ry - m && p.y < b.ry + b.h + m;
const sz_merk = { lesen(k){ try { return Number(localStorage.getItem('lt_sz_' + k)) || 0; } catch { return 0; } }, setzen(k, v){ try { localStorage.setItem('lt_sz_' + k, String(v)); } catch {} } };
const sz_wahlRect = (i) => ({ rx: 12 + (i % 2) * 171, ry: 96 + (i >> 1) * 178, w: 165, h: 170 });

SPIELE.schutz = {
  medaillen: [800, 2400, 8000],
  key: 'schutz', name: 'Schädlinge abwehren', kurz: 'Verteidigen',
  anleitung: 'Mäuse, Motten und Käfer wollen ins Mehl! Zieh Fallen aus der Leiste aufs Feld. Tippe sie an und baue sie aus. Jeder Schädling hat Schwächen: Misch deine Fallen! Schaffst du alle 30 Wellen?',
  start(){
    this.gem = !!GEMUETLICH; this.meister = !this.gem && !!MEISTER; this.leist = {}; this.durch = {}; this.kennt = {}; this.infoNr = 0; this.verb = {}; this.wahl = { t: 0 }; sz_bg = null;
    SZ_K = SZ_KARTEN[klemm(sz_merk.lesen('karte'), 0, SZ_KARTEN.length - 1)];
    this.geld = this.gem ? 200 : 110; this.lager = this.gem ? 40 : this.meister ? 14 : 20; this.lagerMax = this.lager;
    this.welle = 0; this.fertigBis = 0; this.pause = this.gem ? 60 : 30; this.pauseVon = this.pause; this.warteschlange = null; this.uhr = 0; this.spurNr = 0;
    this.tiere = []; this.fallen = []; this.schuesse = []; this.blitze = []; this.ringe = []; this.koerner = [];
    this.bau = null; this.finger = null; this.ausw = null; this.reichZeig = null; this.speed = 1; this.xp = 0; this.kraftCd = 0; this.wolke = 0;
    this.punkte = 0; this.zeit = 0; this.vorbei = 0; this.besiegt = 0; this.lagerWackel = 0; this.gerettet = false; this.kartenNr = 0; this.frageT = 0;
    this.banner = 0; this.bannerText = ''; this.bannerSub = ''; this.hinweise = []; this.gesagt = {}; this.gold = null; this.goldZeit = zufall(25, 70); this.plan = null; this.neuArt = 0;
  },
  aktuellePunkte(){ return Math.round((this.punkte || 0) + (this.fertigBis || 0) * 25); },
  /** Lager gewählt, das Spiel kann losgehen */
  kartenWahl(i){
    SZ_K = SZ_KARTEN[i]; sz_bg = null; this.wahl = null; sz_merk.setzen('karte', i); this.spots = null; this.geld += SZ_K.koerner || 0;
    this.banner = 2; this.bannerText = SZ_K.name; this.bannerSub = SZ_K.faktor > 1 ? `Punkte ×${String(SZ_K.faktor).replace('.', ',')}` : 'Stell deine erste Falle auf'; brumm(20);
  },
  // ── Preise und Werte ──
  preis(p){ let r = 1 - .15 * ((this.verb && this.verb.rabatt) || 0); if ((this.fallen || []).some((f) => f.s && f.s.rabatt)) r -= .1; return Math.round(p * r); },
  /** Ab welcher Welle eine Falle da ist (in der Pause zählt schon die nächste Welle) */
  frei(art){ return this.gem || this.welle + (this.pause > 0 || this.fertigBis >= this.welle ? 1 : 0) >= SZ_ARTEN[art].ab; },
  anzahl(art){ return this.fallen.filter((f) => f.art === art).length; },
  voll(art){ return !!SZ_ARTEN[art].max && this.anzahl(art) >= SZ_ARTEN[art].max; },
  rechnen(){ // Werte aller Fallen neu, dann Nachbar-Hilfe
    for (const f of this.fallen) { if (f.art === 'teigi') f.st = sz_heldStufe(this.xp); f.s = sz_werte(f, this.verb); f.hilfe = 0; }
    for (const h of this.fallen) if (h.s.boost) for (const f of this.fallen) if (f !== h && Math.hypot(f.x - h.x, f.y - h.y) < h.s.reich) f.hilfe = Math.max(f.hilfe, h.s.boost);
  },
  // ── Aufstellen ──
  passt(px, py){
    if (px < 25 || px > 335 || py < 83 || py > 357) return false;
    if (Math.abs(px - SZ_K.tor[0]) < 50 && Math.abs(py - SZ_K.tor[1]) < 34) return false;
    for (const f of this.fallen) if (Math.hypot(f.x - px, f.y - py) < SZ_RADIUS * 2 + 2) return false;
    for (const [, dx, dy, r] of SZ_K.dinge) if (Math.hypot(dx - px, dy - py) < r + 13) return false;
    return sz_wegAbstand(px, py) >= SZ_WEGBREIT + SZ_RADIUS - 1;
  },
  /** Nächste gültige Stelle ganz in der Nähe (verzeiht ungenaue Daumen) */
  einrasten(px, py, weit = 18){
    if (this.passt(px, py)) return { x: px, y: py, ok: true };
    for (let r = 3; r <= weit; r += 3) for (let i = 0; i < 12; i++) { const a = i * .5236, qx = px + Math.cos(a) * r, qy = py + Math.sin(a) * r; if (this.passt(qx, qy)) return { x: qx, y: qy, ok: true }; }
    return { x: px, y: py, ok: false };
  },
  geist(){ const f = this.finger; if (!f || !this.bau || (f.leiste && !f.bewegt)) return null; return this.einrasten(f.x, f.y - f.heb); },
  aufstellen(art, px, py){
    const p = this.preis(SZ_ARTEN[art].preis); if (this.geld < p || !this.passt(px, py) || this.voll(art) || !this.frei(art)) return null;
    this.geld -= p; const f = { art, x: px, y: py, a: 0, b: 0, st: 1, cd: .3, ein: 0, rueck: 0, dreh: 0, wahl: 0, wert: p, timer: 3, treffer: 0 };
    this.fallen.push(f); this.fallen.sort((u, v) => u.y - v.y); this.rechnen(); this.spots = null;
    schwebText(SZ_ARTEN[art].n, px, Math.max(100, py - 26), F.braun, 14); mehlWolke(px, py + 6, 8); brumm(20); this.reichZeig = { f, t: 1.6 }; this.bau = null;
    if (this.fallen.length === 1) this.sagen('start', 'Prima! Jetzt unten rechts die Welle starten');
    if (art === 'teigi') this.sagen('teigi', 'Teigi wird mit jeder Welle stärker');
    if (art === 'korn') this.sagen('korn', 'Der Sammler erntet, solange eine Welle läuft');
    return f;
  },
  darf(f, w){ const eig = w ? f.b : f.a, and = w ? f.a : f.b; return eig < SZ_MAX && !(eig >= 2 && and > 2); },
  ausbauen(f, w){
    if (!SZ_ARTEN[f.art].wege || !this.darf(f, w)) return false;
    const st = w ? f.b : f.a, u = SZ_ARTEN[f.art].wege[w][st], p = this.preis(u.p); if (this.geld < p) return false;
    this.geld -= p; f.wert += p; if (w) f.b++; else f.a++; f.ein = .4; this.rechnen();
    schwebText(u.n, klemm(f.x, 70, 290), Math.max(100, f.y - 28), SZ_WEGFARBE[w][1], st === 3 ? 18 : 15); teilchen(f.x, f.y, { n: st >= 2 ? 26 : 14, form: 'stern', farben: ['#FFC72C', '#FFF1B8', SZ_WEGFARBE[w][0]], tempo: 170 }); this.ring(f.x, f.y, 34 + st * 6, SZ_WEGFARBE[w][0]); brumm(st === 3 ? 60 : 25);
    if (st === 3) blitz(.25, '255,235,170');
    return true;
  },
  verkaufspreis(f){ return Math.round(f.wert * .7); },
  verkaufen(f){ const g = this.verkaufspreis(f); this.geld += g; this.fallen = this.fallen.filter((q) => q !== f); this.ausw = null; this.reichZeig = null; this.spots = null; this.rechnen(); schwebText('+' + g, f.x, f.y - 16, '#B9800E', 17); mehlWolke(f.x, f.y, 10); },
  sagen(k, t){ if (this.gesagt[k]) return; this.gesagt[k] = 1; const n = sz_merk.lesen('h_' + k); if (n >= 3) return; sz_merk.setzen('h_' + k, n + 1); this.hinweise.push({ t, z: 0 }); },
  // ── Knöpfe ──
  /** Leiste unten: alle Fallen-Arten */
  leiste(){ return SZ_REIHE.map((art, i) => ({ typ: 'bau', art, preis: this.preis(SZ_ARTEN[art].preis), rx: 5 + i * 35.05, ry: 421, w: 34, h: 56, frei: this.frei(art), voll: this.voll(art) })); },
  /** Knöpfe für die angetippte Falle */
  menuKnoepfe(){
    const f = this.ausw; if (!f) return [];
    const k = [], A = SZ_ARTEN[f.art];
    if (!['korn', 'minz', 'ofen'].includes(f.art)) k.push({ typ: 'ziel', rx: 142, ry: 372, w: 88, h: 36 });
    k.push({ typ: 'weg', rx: 234, ry: 372, w: 78, h: 36, preis: -this.verkaufspreis(f) }, { typ: 'zu', rx: 316, ry: 372, w: 38, h: 36 });
    if (A.wege) for (let w = 0; w < 2; w++) { const st = w ? f.b : f.a, u = A.wege[w][st], darf = this.darf(f, w); k.push({ typ: 'up', w: 171, weg: w, stufe: st, u, darf, preis: u ? this.preis(u.p) : 0, rx: 6 + w * 177, ry: 412, h: 64 }); }
    return k;
  },
  knopf(b){
    const f = this.ausw;
    if (b.typ === 'zu') this.ausw = null;
    else if (b.typ === 'weg') this.verkaufen(f);
    else if (b.typ === 'ziel') { f.wahl = (f.wahl + 1) % 3; brumm(10); }
    else if (b.typ === 'up') {
      if (!b.u) return; if (!b.darf) { schwebText('Nur ein Weg geht bis oben', W / 2, 350, F.rot, 14); return; }
      if (!this.ausbauen(f, b.weg)) { schwebText('Zu wenig Körner', b.rx + b.w / 2, 392, F.rot, 14); brumm(15); }
    }
  },
  vorschauWelle(){ return this.pause > 0 || this.fertigBis >= this.welle || (this.warteschlange && !this.warteschlange.length) ? this.welle + 1 : this.welle; },
  vorschauArten(){ const da = new Set(sz_welle(this.vorschauWelle()).map((g) => g[0])); return SZ_TIER_REIHE.filter((a) => da.has(a)); },
  /** Knopf unten rechts: was er gerade tut */
  startStand(){
    if (this.pause > 0) return { geht: true, t: `Welle ${this.welle + 1} starten`, bonus: this.welle ? Math.ceil(this.pause) : 0 };
    if (this.warteschlange && !this.warteschlange.length && this.tiere.length) return { geht: true, t: `Welle ${this.welle + 1} rufen`, bonus: 12 + this.welle };
    return { geht: false, t: `Welle ${this.welle} läuft`, bonus: 0 };
  },
  startDruecken(){
    const s = this.startStand(); if (!s.geht) return false;
    if (s.bonus) { this.geld += s.bonus; this.punkte += s.bonus; schwebText('+' + s.bonus + ' fürs frühe Starten', 262, 360, '#B9800E', 14); }
    this.neueWelle(); brumm(30); return true;
  },
  kraftDa(){ const f = this.fallen.find((q) => q.art === 'teigi'); return f && f.st >= 3 ? f : null; },
  /** Teigis Fähigkeit: Mehlwolke über das ganze Feld */
  kraft(){
    const f = this.kraftDa(); if (!f || this.kraftCd > 0) return false;
    this.kraftCd = 34; this.wolke = 1; blitz(.4, '255,250,235'); wackeln(5); brumm(70); schwebText('Mehlwolke!', W / 2, 200, '#B8860B', 26);
    for (const t of this.tiere.slice()) if (t.p) { t.starr = Math.max(t.starr, SZ_TIERE[t.art].zaeh ? 1 : 2.4); t.eis = false; this.treffe(t, 5 + f.st * 4, { wucht: true, typ: 'wucht' }, f); }
    f.rueck = 1; return true;
  },
  // ── Eingabe ──
  runter(p){
    if (this.finger) this.hoch(this.finger); // falls ein Loslassen verloren ging
    if (this.vorbei) return;
    if (this.wahl) { if (this.wahl.t > .25) SZ_KARTEN.forEach((_, i) => { if (this.wahl && sz_in(p, sz_wahlRect(i), 3)) this.kartenWahl(i); }); return; }
    if (this.gold && !this.gold.weg && Math.hypot(p.x - this.gold.x, p.y - this.gold.y) < 32) { const g = this.gold; g.weg = true; this.punkte += 50; this.geld += 25; schwebText('+25', g.x, g.y - 28, '#B9800E', 18); goldGefangen(g.x, g.y); return; }
    if (this.ausw) { for (const b of this.menuKnoepfe()) if (sz_in(p, b)) { this.knopf(b); return; } if (p.y > 368) return; }
    else {
      for (const b of this.leiste()) if (sz_in(p, b, 1)) {
        if (!b.frei) { schwebText(`Ab Welle ${SZ_ARTEN[b.art].ab}`, klemm(b.rx + 21, 50, 310), 408, F.braun, 14); return; }
        if (b.voll) { schwebText(b.art === 'teigi' ? 'Teigi steht schon da' : 'Mehr als 3 gehen nicht', klemm(b.rx + 21, 90, 270), 408, F.braun, 14); return; }
        if (this.geld < b.preis) { schwebText(`Noch ${b.preis - this.geld} Körner`, klemm(b.rx + 21, 60, 300), 408, F.rot, 14); return; }
        this.finger = { x: p.x, y: p.y, x0: p.x, y0: p.y, t: 0, heb: 46, leiste: true, schon: this.bau === b.art, bewegt: false }; this.bau = b.art; brumm(10); return;
      }
      if (sz_in(p, SZ_TEMPO)) { this.speed = this.speed % 3 + 1; brumm(10); return; }
      if (this.kraftDa() && sz_in(p, SZ_KRAFT)) { if (!this.kraft()) schwebText(`Noch ${Math.ceil(this.kraftCd)} s`, 80, 366, F.braun, 14); return; }
      if (sz_in(p, SZ_START)) { this.startDruecken(); return; }
      if (p.y > 376 && p.y < 420 && !this.bau) { const a = this.vorschauArten(); this.hinweise = [{ t: sz_tierInfo(a[this.infoNr++ % a.length]), z: 0 }]; return; } // Vorschau antippen: Stärken und Schwächen
      if (p.y > 376) return;
    }
    if (this.bau) { this.finger = { x: p.x, y: p.y, x0: p.x, y0: p.y, t: 0, heb: 0, leiste: false, bewegt: false }; return; }
    let nah = null, nd = 23; for (const f of this.fallen) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < nd) { nd = d; nah = f; } }
    this.ausw = nah && nah !== this.ausw ? nah : null; this.reichZeig = null; if (nah) brumm(10);
  },
  zieh(p){ const f = this.finger; if (!f) return; f.x = p.x; f.y = p.y; if (Math.hypot(p.x - f.x0, p.y - f.y0) > 9) f.bewegt = true; },
  hoch(p){
    const f = this.finger; if (!f) return;
    f.x = p.x; f.y = p.y;
    if (f.leiste && !f.bewegt) { this.finger = null; if (f.schon) this.bau = null; return; }
    if (p.y > 420) { this.finger = null; this.bau = null; return; } // zurück in die Leiste gezogen = doch nicht
    const g = this.geist(); this.finger = null; if (!g || !this.bau) return;
    if (!g.ok) { schwebText('Hier ist kein Platz', klemm(g.x, 80, 280), klemm(g.y - 20, 100, 350), F.rot, 14); brumm(15); return; }
    this.aufstellen(this.bau, g.x, g.y);
  },
  taste(k, wdh){ if (wdh || this.wahl) return; if (k === ' ') this.startDruecken(); else if (k >= '1' && k <= '3') this.speed = Number(k); },
  // ── Wellen ──
  neueWelle(){
    this.welle++; const w = this.welle; this.pause = 0; this.warteschlange = this.warteschlange || [];
    for (const [art, n, ab, von] of sz_welle(w)) for (let i = 0; i < n; i++) this.warteschlange.push({ art, um: this.uhr + .3 + von + i * ab, w });
    this.warteschlange.sort((a, b) => a.um - b.um);
    this.banner = 1.9; this.bannerText = w > SZ_ZIEL ? `Nachtschicht ${w - SZ_ZIEL}` : `Welle ${w}`; this.bannerSub = SZ_WELLENTEXT[w] || ['Sie werden mehr', 'Alles auf Posten', 'Haltet das Mehl trocken', 'Sie haben Hunger'][w % 4];
    if (w === 8) this.sagen('panzer', 'Panzer: Teig, Katze und Kälte brechen ihn'); if (w === 4) this.sagen('info', 'Tippe unten auf die Vorschau: Wer hat welche Schwäche?'); if (w === 12) this.sagen('misch', 'Ab jetzt zählt die Mischung: Käse allein reicht nicht');
    if (this.meister) this.banner = 1.4; if (w === 7) this.sagen('tarn', 'Getarnte sieht nur, wer eine Leuchte hat');
    if (w === 3) this.sagen('tempo', 'Unten links: schneller spielen'); if (w === 2) this.sagen('ausbau', 'Tippe eine Falle an und baue sie aus');
  },
  welleFertig(w){
    const letzte = w === this.welle, bonus = 20 + w * 3 + this.fallen.reduce((s, f) => s + ((f.s && f.s.welle) || 0), 0);
    this.fertigBis = w; this.geld += bonus; this.xp += 8; statMax('wellen', w); brumm(25);
    if (w > sz_merk.lesen('best' + SZ_K.key) && !this.gem) sz_merk.setzen('best' + SZ_K.key, w);
    this.banner = 1.7; this.bannerText = 'Welle geschafft'; this.bannerSub = `+${bonus} Körner`;
    const neu = SZ_REIHE.find((a) => SZ_ARTEN[a].ab === w + 1); if (neu && !this.gem) { this.bannerSub += `, neu: ${SZ_ARTEN[neu].n}`; this.neuArt = 6; }
    if (w === SZ_ZIEL && !this.gerettet) { this.gerettet = true; this.punkte += 600 * SZ_K.faktor; this.banner = 3.4; this.bannerText = 'Lager gerettet!'; this.bannerSub = 'Alle 30 Wellen! Weiter in der Nachtschicht'; blitz(.5, '255,230,140'); for (const q of [90, 180, 270]) teilchen(q, 180, { n: 26, form: 'stern', farben: ['#FFC72C', '#E8534F', '#7DBE6E', '#FFFFFF'], tempo: 260 }); }
    if (letzte) { this.pause = this.pauseVon = this.gem ? 40 : 14; this.warteschlange = null; }
    if (w % 3 === 0 && !this.gem) this.kartenNr++; else if (w % 2 === 0) this.frageT = 1.2;
  },
  spawn(art, w, d = 0, wi = null){
    const D = SZ_TIERE[art], f = sz_haerte(w) * (SZ_K.hart > 1 ? 1 + (SZ_K.hart - 1) * Math.min(1, w / 9) : SZ_K.hart || 1) * (this.meister ? 1 + .3 * Math.min(1, w / 14) : 1); if (wi === null) wi = this.spurNr++ % SZ_K.wege.length;
    const hp = D.hp * f, t = { art, w, wi, d, hp, max: hp, panzer: (D.panzer || 0) * f, seed: Math.random(), treffer: 0, kleb: 0, klebF: 0, gift: 0, mehr: 0, starr: 0, blend: 0, flott: 0, stufe: 0, sicht: !D.tarn, x: 0, y: 0, p: null };
    this.ort(t); this.tiere.push(t); return t;
  },
  ort(t){ const D = SZ_TIERE[t.art], p = sz_punktAuf(t.d, t.wi); t.p = p; if (!p) return; if (D.luft) { const o = Math.sin(t.d * .05 + t.seed * 6) * 8; t.x = p.x - Math.sin(p.w) * o; t.y = p.y + Math.cos(p.w) * o - 9; } else { t.x = p.x; t.y = p.y; } },
  ring(px, py, r, f){ if (this.ringe.length < 40) this.ringe.push({ x: px, y: py, r, f, t: 0 }); },
  funken(px, py, n, farben, tempo = 90){ if (FX.teile.length < 150) teilchen(px, py, { n, farben, tempo, groesse: [1.6, 3.6], leben: [.2, .45], schwer: 200 }); },
  /** Stärken und Schwächen. Feierabend: nichts wirkt schlecht. Ab Welle 15 und im Meister-Modus zählen sie stärker */
  malWert(D, typ){ const m = (D.mal && D.mal[typ]) || 1; if (m < 1 && this.gem) return 1; return Math.pow(m, 1 + klemm((this.welle - 11) / 7, 0, .9) + (this.meister ? .4 * Math.min(1, this.welle / 12) : 0)); },
  zaehlen(f, t, schaden){ if (!f) return; const n = Math.min(schaden, Math.max(0, t.hp + t.panzer)); f.treffer += n; this.leist[f.art] = (this.leist[f.art] || 0) + n; },
  /** Bosse werden bei 2/3 und 1/3 Leben wütend: schneller, der Mehlkäfer flickt seinen Panzer */
  bossStufe(t, D){
    const st = t.hp < t.max / 3 ? 2 : t.hp < t.max * 2 / 3 ? 1 : 0; if (st <= t.stufe) return; t.stufe = st; t.flott = 1.6; this.ring(t.x, t.y, 60, '#E0452E');
    if (D.panzer) { t.panzer = D.panzer * sz_haerte(t.w) * (SZ_K.hart || 1) * .35; schwebText('Panzer geflickt!', klemm(t.x, 90, 270), klemm(t.y - 34, 110, 340), F.rot, 15); } else schwebText('Wütend!', klemm(t.x, 90, 270), klemm(t.y - 34, 110, 340), F.rot, 15);
  },
  /** Der Mehlvernichter pustet Mehl auf die nächste Falle: sie steht kurz still */
  zumehlen(t){ const k = this.fallen.filter((f) => !(f.aus > 0) && f.art !== 'korn').sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).slice(0, this.meister ? 2 : 1); for (const f of k) { f.aus = 3.5; mehlWolke(f.x, f.y, 14); schwebText('Eingemehlt!', klemm(f.x, 70, 290), Math.max(100, f.y - 26), F.rot, 14); } },
  /** Nach der Runde: Was haben die Fallen geschafft, wer kam durch, was hilft beim nächsten Mal? */
  auswertung(){
    const n = Object.values(this.leist).reduce((a, b) => a + b, 0); if (!n) return '';
    const top = Object.entries(this.leist).sort((a, b) => b[1] - a[1]).slice(0, 4), max = top[0][1], raus = Object.entries(this.durch).sort((a, b) => b[1] * SZ_TIERE[b[0]].schaden - a[1] * SZ_TIERE[a[0]].schaden)[0];
    let tipp = ''; if (raus) { const M = SZ_TIERE[raus[0]].mal, gut = Object.keys(M).filter((k) => M[k] > 1.15).sort((a, b) => M[b] - M[a]).map((k) => Object.keys(SZ_TYP).find((q) => SZ_TYP[q] === k)); const neu = gut.find((q) => !(this.leist[q] > n * .12)); tipp = `<em>Durchgekommen: ${raus[1]} × ${SZ_TIERE[raus[0]].name}.${neu ? ` Beim nächsten Mal hilft: ${SZ_ARTEN[neu].n}.` : gut.length ? ` Mehr Ausbau bei: ${SZ_ARTEN[gut[0]].n}.` : ' Bau früher aus.'}</em>`; }
    return `<span class="leist">${top.map(([k, v]) => `<span><b>${SZ_ARTEN[k].n}</b><i style="width:${Math.max(4, Math.round(v / max * 90))}px"></i><u>${Math.round(v / n * 100)} %</u></span>`).join('')}${tipp}</span>`;
  },
  /** Schaden: erst platzt der Panzer, dann das Leben, dann kommen die Kinder heraus */
  treffe(t, schaden, s = {}, f = null){
    if (t.weg || !t.p) return;
    const D = SZ_TIERE[t.art]; if (t.kleb > 0 && t.mehr) schaden *= 1 + t.mehr; if (t.starr > 0 && t.spr) schaden *= 1 + t.spr; if (s.boss && D.zaeh) schaden *= s.boss;
    const m = this.malWert(D, s.typ); schaden *= m; if (m < .85) this.funken(t.x, t.y, 1, ['#9AA3AE'], 40); else if (m > 1.15) this.funken(t.x, t.y, 1, ['#FFE27A'], 120);
    this.zaehlen(f, t, schaden);
    t.treffer = 1;
    if (t.panzer > 0) {
      t.panzer -= schaden * (s.wucht || t.weich ? 1 : .5); if (t.panzer > 0) { this.funken(t.x, t.y, 2, ['#FFFFFF', '#BFD8E8']); return; }
      t.hp += Math.min(0, t.panzer); t.panzer = 0; this.ring(t.x, t.y, 20, '#BFD8E8'); if (FX.teile.length < 170) teilchen(t.x, t.y, { n: 8, farben: ['#8FB6CC', '#4C6C86', '#E9FBFF'], form: 'krume', tempo: 150, groesse: [4, 8], leben: [.4, .7] });
    } else t.hp -= schaden;
    if (D.boss && t.hp > 0 && t.art !== 'boss') this.bossStufe(t, D);
    if (D.zaeh && t.art === 'boss' && t.hp > 0) { const st = t.hp < t.max / 3 ? 2 : t.hp < t.max * 2 / 3 ? 1 : 0; if (st > t.stufe) { t.stufe = st; t.flott = 2; schwebText('Pfiff! Verstärkung!', klemm(t.x, 90, 270), klemm(t.y - 34, 110, 340), F.rot, 15); this.ring(t.x, t.y, 60, '#E0452E'); for (let i = 0; i < 3; i++) this.spawn('ratte', t.w, Math.max(0, t.d - 14 + i * 14), t.wi); } }
    if (t.hp <= 0) this.weg(t);
  },
  weg(t){
    if (t.weg) return; t.weg = true; this.besiegt++; this.xp++; statPlus('gefangen', 1);
    const D = SZ_TIERE[t.art], markt = this.fallen.reduce((s, f) => s + ((f.s && f.s.markt) || 0), 0);
    const roh = D.geld * (1 + .25 * (this.verb.koerner || 0)) + markt + (this.rest || 0), g = Math.floor(roh); this.rest = roh - g; this.geld += g; this.punkte += D.pkt * .87 * SZ_K.faktor;
    this.ring(t.x, t.y, D.gr * 1.7, '#FFF6DC'); if (FX.teile.length < 150) mehlWolke(t.x, t.y, D.zaeh ? 18 : 4); this.funken(t.x, t.y, D.zaeh ? 20 : 5, ['#FFD23E', '#FFF1B8', '#F7A03C'], 130);
    if (this.koerner.length < 30) this.koerner.push({ x0: t.x, y0: t.y, t: 0 });
    if (D.kinder && this.tiere.length < 150) D.kinder.forEach((k, i) => { const n = this.spawn(k, t.w, Math.max(0, t.d + (i - (D.kinder.length - 1) / 2) * 13), t.wi); n.kleb = t.kleb * .5; n.klebF = t.klebF; if (t.art === 'dick') n.flott = .5; });
    if (D.boss) { brumm(80); wackeln(6); blitz(.25, '255,235,170'); schwebText(`${D.name} vertrieben!`, W / 2, 190, '#B8860B', 21); }
    if (t.art === 'wagen') { wackeln(4); teilchen(t.x, t.y, { n: 16, farben: ['#D9A05E', '#8A5428', '#F0C48C'], form: 'krume', tempo: 200, groesse: [5, 11] }); }
    if (t.art === 'dick') this.sagen('dick', 'Dicke Mäuse zerfallen in zwei kleine');
    const kn = this.verb.knall || 0; if (kn && this.besiegt % (kn > 1 ? 3 : 6) === 0) this.platzen(t.x, t.y, 38, 6 + this.welle * 1.5, { wucht: true, typ: 'wucht' });
  },
  platzen(px, py, r, schaden, s, f){
    this.ring(px, py, r * 1.15, '#FFE9B8'); this.ring(px, py, r * .7, '#FFFFFF'); if (FX.teile.length < 170) teilchen(px, py, { n: 10, farben: ['#FFF6E2', '#F0D8A8', '#E0B878'], tempo: 40 + r * 4, groesse: [3, 6], leben: [.25, .5], schwer: 260 });
    for (const t of this.tiere.slice()) if (t.p && !t.weg && Math.hypot(t.x - px, t.y - py) < r + SZ_TIERE[t.art].gr * .5) { if (s.starr) t.starr = Math.max(t.starr, s.starr * (SZ_TIERE[t.art].zaeh ? .3 : 1)); this.treffe(t, schaden, s, f); }
  },
  // ── Ablauf ──
  tick(dt){
    if (this.wahl) { this.wahl.t += dt; setHud([]); return; }
    this.zeit += dt; const fi = this.finger; if (fi) { fi.t += dt; if (!fi.leiste && (fi.bewegt || fi.t > .2)) fi.heb = Math.min(42, fi.heb + dt * 320); }
    if (this.banner > 0) this.banner -= dt; if (this.neuArt > 0) this.neuArt -= dt;
    if (this.hinweise.length) { const h = this.hinweise[0]; h.z += dt; if (h.z > 4) this.hinweise.shift(); }
    if (this.reichZeig) { this.reichZeig.t -= dt; if (this.reichZeig.t <= 0) this.reichZeig = null; }
    this.lagerWackel = Math.max(0, this.lagerWackel - dt * 2); this.wolke = Math.max(0, this.wolke - dt * .7);
    for (const k of this.koerner) k.t += dt / .6; this.koerner = this.koerner.filter((k) => k.t < 1);
    if (this.vorbei) { this.vorbei += dt; if (this.vorbei > 1.1 && laeuft) ende(this.aktuellePunkte(), `${SZ_K.name}: ${this.fertigBis} ${this.fertigBis === 1 ? 'Welle' : 'Wellen'} geschafft, ${this.besiegt} Schädlinge vertrieben.${this.auswertung()}`); return; }
    if (!this.gold && goldKommt() && this.zeit > this.goldZeit) { const d = zufall(160, SZ_K.laengen[0] - 220), p = sz_punktAuf(d); this.gold = { d, t: 0, dauer: 6, x: p.x, y: p.y, weg: false }; goldErschienen(); }
    if (this.pause > 0 && this.welle && !this.tiere.length && (this.sichT = (this.sichT || 0) - dt) < 0) { this.sichT = 1; standSpeichern(); }
    if (this.gold) { const g = this.gold; g.t += dt; g.d += 14 * dt; const p = sz_punktAuf(g.d); if (p) { g.x = p.x; g.y = p.y - 6 - Math.abs(Math.sin(g.t * 3)) * 8; } if (g.t > g.dauer) g.weg = true; }
    if (this.frageT > 0 && !this.kartenNr) { this.frageT -= dt; if (this.frageT <= 0) frage((ok) => { if (ok && laeuft) { this.geld += 40; this.punkte += 30; schwebText('+40 Körner', W / 2, 240, '#C98A00', 22); teilchen(W / 2, 240, { n: 20, form: 'stern' }); } }); }
    for (let i = 0; i < this.speed && !this.vorbei; i++) this.schritt(dt);
    if (this.kartenNr > 0 && !kartenOffen && !frageOffen && !this.vorbei) { this.kartenNr--; this.finger = null; karten(kartenAuswahl(SZ_VERB, this.verb), 'Powerup fürs Lager', (k) => { this.verb[k] = (this.verb[k] || 0) + 1; if (k === 'lager') { this.lager += 6; this.lagerMax += 6; } this.rechnen(); }); }
    setHud([{ icon: 'flagge', text: this.welle > SZ_ZIEL ? `Nacht ${this.welle - SZ_ZIEL}` : `Welle ${Math.max(1, this.welle)}/${SZ_ZIEL}` }, { icon: 'korn', text: `${this.geld}<span style="display:inline-flex;align-items:center;gap:3px;margin-left:9px"><i class="herz">${ICON.herz}</i>${Math.max(0, this.lager)}</span>` }]);
  },
  // ── Später weiterspielen (Version 299): Stand zwischen zwei Wellen ──
  sichern(){ const o = { karte: SZ_KARTEN.indexOf(SZ_K), fallen: this.fallen.map((f) => ({ art: f.art, x: f.x, y: f.y, a: f.a, b: f.b, wert: f.wert, wahl: f.wahl, treffer: Math.round(f.treffer) })) }; for (const k of ['geld', 'lager', 'lagerMax', 'welle', 'fertigBis', 'punkte', 'besiegt', 'xp', 'verb', 'kartenNr', 'gerettet', 'spurNr', 'gesagt', 'kraftCd', 'speed', 'leist', 'durch', 'kennt']) o[k] = this[k]; return o; },
  standText(){ return `${SZ_K.name}, nach Welle ${this.fertigBis}`; },
  laden(d){
    const { karte, fallen, ...rest } = d; SZ_K = SZ_KARTEN[karte] || SZ_KARTEN[0]; sz_bg = null; this.wahl = null; Object.assign(this, rest); this.spots = null;
    this.fallen = fallen.map((f) => ({ st: 1, cd: .3, ein: 0, rueck: 0, dreh: 0, timer: 3, ...f })); this.rechnen(); this.pause = this.pauseVon = 30; this.banner = 2; this.bannerText = 'Weiter geht es'; this.bannerSub = `Welle ${this.welle + 1} wartet`;
  },
  schritt(dt){
    this.uhr += dt; this.kraftCd = Math.max(0, this.kraftCd - dt);
    if (this.pause > 0) { if (this.fallen.length || this.welle || this.gem) this.pause -= dt; else this.pause = Math.max(6, this.pause - dt * .5); if (this.pause <= 0) this.neueWelle(); }
    const q = this.warteschlange; while (q && q.length && q[0].um <= this.uhr) { const e = q.shift(); this.spawn(e.art, e.w); }
    if (this.welle > this.fertigBis && this.pause <= 0) for (let w = this.fertigBis + 1; w <= this.welle; w++) { if (this.tiere.some((t) => (t.w || this.welle) === w) || (q && q.some((e) => e.w === w))) break; this.welleFertig(w); }
    // Teigi steigt auf
    const held = this.fallen.find((f) => f.art === 'teigi');
    if (held && sz_heldStufe(this.xp) > held.st) { this.rechnen(); held.ein = .5; schwebText(`Teigi: Stufe ${held.st}`, klemm(held.x, 70, 290), Math.max(100, held.y - 26), '#B8860B', 16); teilchen(held.x, held.y, { n: 16, form: 'stern' }); this.ring(held.x, held.y, 34, '#FFC72C'); if (held.st === 3) this.sagen('kraft', 'Neu unten links: Teigis Mehlwolke'); }
    this.tiereBewegen(dt); this.fallenTick(dt); this.schuesseTick(dt);
    this.tiere = this.tiere.filter((t) => !t.weg);
    if (this.lager <= 0 && !this.vorbei) { this.lager = 0; this.vorbei = .01; this.ausw = null; this.bau = null; this.finger = null; wackeln(9); }
  },
  tiereBewegen(dt){
    const duft = this.fallen.filter((f) => f.art === 'minz'), licht = this.fallen.filter((f) => f.art === 'licht' || (f.art === 'teigi' && f.st >= 5));
    for (const t of this.tiere) {
      const D = SZ_TIERE[t.art]; let br = 0; t.weich = false; t.duft = false;
      if (t.p) for (const f of duft) if (Math.hypot(t.x - f.x, t.y - f.y) < f.s.reich) { br = Math.max(br, f.s.bremse); t.duft = true; if (f.s.weich) t.weich = true; if (f.s.gift) this.treffeLeise(t, f.s.gift * dt * (1 + f.hilfe), f); }
      if (t.weg) continue;
      if (t.brandT > 0) { t.brandT -= dt; this.treffeLeise(t, t.brand * dt, t.brandF); if (t.weg) continue; }
      if (D.ruft && t.p) { t.rufT = (t.rufT === undefined ? D.ruft[1] * .6 : t.rufT) - dt; if (t.rufT <= 0) { t.rufT = D.ruft[1]; this.ring(t.x, t.y, 46, '#E0452E'); if (this.tiere.length < 70) for (let i = 0; i < D.ruft[2]; i++) this.spawn(D.ruft[0], t.w, Math.max(0, t.d - 10 - i * 14), t.wi); if (t.art === 'vernichter') this.zumehlen(t); } }
      if (D.tarn && t.p) t.sicht = licht.some((f) => Math.hypot(t.x - f.x, t.y - f.y) < f.s.reich);
      t.kleb = Math.max(0, t.kleb - dt); if (t.kleb > 0) { br = Math.max(br, t.klebF); if (t.gift) this.treffeLeise(t, t.gift * dt, t.von); if (t.weg) continue; } else { t.gift = 0; t.mehr = 0; }
      t.blend = Math.max(0, t.blend - dt); if (t.blend > 0) br = Math.max(br, .4);
      t.starr = Math.max(0, t.starr - dt); t.flott = Math.max(0, t.flott - dt); t.treffer = Math.max(0, t.treffer - dt * 6);
      if (D.zaeh) br *= .5;
      if (!(t.starr > 0)) t.d += D.v * (SZ_K.lauf || 1) * (1 + Math.min(t.w, 20) * .012) * (t.w === 1 ? .82 : 1) * (1 - br) * (t.flott > 0 ? 1.7 : 1) * (this.gem ? .7 : 1) * dt;
      this.ort(t);
      if (!t.p) { t.weg = true; this.durch[t.art] = (this.durch[t.art] || 0) + 1; const n = D.boss ? Math.max(4, Math.ceil(D.schaden * t.hp / t.max)) : D.schaden; this.lager -= n; this.lagerWackel = 1; brumm(60); wackeln(5); blitz(.16, '224,69,46'); schwebText(`-${n}`, klemm(SZ_K.tor[0], 40, 320), SZ_K.tor[1] - 24, F.rot, 20); }
    }
  },
  /** Dauerschaden ohne Funken */
  treffeLeise(t, schaden, f){ if (t.weg) return; schaden *= this.malWert(SZ_TIERE[t.art], f && f.s && f.s.typ); this.zaehlen(f, t, schaden); if (t.panzer > 0) { t.panzer -= schaden * .5; if (t.panzer <= 0) { t.panzer = .001; this.treffe(t, 1); } return; } t.hp -= schaden; if (t.hp <= 0) this.weg(t); },
  ziele(f, s, r = s.reich){
    const k = []; for (const t of this.tiere) if (!t.weg && t.p && t.d > 6 && (t.sicht || s.sieht) && (s.ziel === 'alle' || (s.ziel === 'luft') === !!SZ_TIERE[t.art].luft) && Math.hypot(t.x - f.x, t.y - f.y) < r + SZ_TIERE[t.art].gr * .4) k.push(t);
    const rest = (t) => SZ_K.laengen[t.wi] - t.d;
    return k.sort(f.wahl === 1 ? (u, v) => rest(v) - rest(u) : f.wahl === 2 ? (u, v) => (v.hp + v.panzer) - (u.hp + u.panzer) || rest(u) - rest(v) : (u, v) => rest(u) - rest(v));
  },
  fallenTick(dt){
    const los = this.tiere.length > 0 || (this.warteschlange && this.warteschlange.length > 0);
    for (const f of this.fallen) {
      const s = f.s; f.ein = Math.min(1, f.ein + dt * 3); if (f.aus > 0) { f.aus -= dt; continue; } f.rueck = Math.max(0, f.rueck - dt * 6); const schnell = dt * (1 + f.hilfe); f.cd -= schnell;
      if (f.sprung) { f.sprung.t += dt / .26; if (f.sprung.t >= 1) f.sprung = null; else if (f.sprung.t > .5 && !f.sprung.getroffen) { const h = f.sprung; h.getroffen = true; for (let i = 0; i < s.n; i++) this.hieb(f, s, h.x, h.y, i); } }
      if (f.art === 'korn') { if (!los) { f.cd = Math.max(f.cd, 1); continue; } if (f.cd <= 0) { f.cd = s.cd; f.rueck = 1; this.geld += s.ertrag; schwebText('+' + s.ertrag, f.x, f.y - 14, '#B9800E', 14); if (this.koerner.length < 30) for (let i = 0; i < 2; i++) this.koerner.push({ x0: f.x + i * 8 - 4, y0: f.y, t: -i * .12 }); } continue; }
      if (f.art === 'minz') { if (s.frost) { f.timer -= schnell; if (f.timer <= 0) { const k = this.ziele(f, s); if (k.length) { f.timer = s.frost; for (const t of k) { t.starr = Math.max(t.starr, SZ_TIERE[t.art].zaeh ? .4 : 1.4); t.eis = true; } this.ring(f.x, f.y, s.reich, '#BFEFFF'); f.rueck = 1; } } } continue; }
      if (s.fauch) { f.timer -= schnell; if (f.timer <= 0) { const k = this.ziele(f, s); if (k.length >= 2) { f.timer = s.fauch; for (const t of k) t.d = Math.max(0, t.d - (SZ_TIERE[t.art].zaeh ? 10 : 48)); this.ring(f.x, f.y, s.reich, '#C8F75A'); schwebText('Fauch!', f.x, f.y - 22, '#5A7A10', 15); } } }
      if (f.cd > 0) continue;
      const k = this.ziele(f, s); if (!k.length) { f.cd = .06; continue; }
      f.cd = s.cd; f.rueck = 1; const z = k[0]; f.dreh = Math.atan2(z.y - f.y, z.x - f.x);
      if (f.art === 'ofen') { // Hitzewelle für alle ringsum
        this.ring(f.x, f.y, s.reich, f.a >= 3 ? '#FF7A1E' : '#FFB64A'); f.cd = s.cd;
        for (const t of k) { if (s.brand) { t.brand = Math.max(t.brandT > 0 ? t.brand : 0, s.brand); t.brandT = 1.6; t.brandF = f; } if (s.blend) t.blend = 1; this.treffe(t, s.schaden, s, f); }
        this.funken(f.x, f.y - 6, 3, ['#FFE27A', '#FF8A2E'], 110); continue;
      }
      if (f.art === 'kuehl') { // Frosthauch auf eine Gruppe
        if (this.blitze.length < 30) this.blitze.push({ pkt: [[f.x, f.y - 6], [z.x, z.y]], t: 0, blau: true }); this.ring(z.x, z.y, s.radius * 1.1, '#BFEFFF'); this.ring(z.x, z.y, s.radius * .6, '#FFFFFF');
        for (const t of this.tiere.slice()) if (t.p && !t.weg && Math.hypot(t.x - z.x, t.y - z.y) < s.radius + SZ_TIERE[t.art].gr * .5) { const D = SZ_TIERE[t.art]; if (!(t.eisT > this.uhr)) { t.starr = Math.max(t.starr, s.eis * (D.zaeh ? .25 : 1)); t.eisT = this.uhr + s.eis + 1.2; t.eis = true; if (s.wind) t.d = Math.max(0, t.d - s.wind * (D.zaeh ? .2 : 1)); } t.spr = s.sproede || 0; this.treffe(t, s.schaden, s, f); }
        continue;
      }
      if (f.art === 'licht') { // Blitz springt von Tier zu Tier
        const hat = [z], pkt = [[f.x, f.y - 4], [z.x, z.y]]; let von = z;
        while (hat.length < s.kette) { let nx = null, nd = 62; for (const t of this.tiere) if (!t.weg && t.p && !hat.includes(t) && (s.ziel === 'alle' || SZ_TIERE[t.art].luft)) { const d = Math.hypot(t.x - von.x, t.y - von.y); if (d < nd) { nd = d; nx = t; } } if (!nx) break; hat.push(nx); pkt.push([nx.x, nx.y]); von = nx; }
        if (this.blitze.length < 30) this.blitze.push({ pkt, t: 0, blau: f.a >= 3 }); for (const t of hat) { if (s.blend) t.blend = 1; this.funken(t.x, t.y, 2, ['#FFFBE0', '#FFE27A'], 60); this.treffe(t, s.schaden, s, f); }
      } else if (f.art === 'katze') f.sprung = { x: z.x, y: z.y, t: 0, ziel: z };
      else if (f.art === 'teig') for (let i = 0; i < s.n; i++) { const t = k[Math.min(i, k.length - 1)], dau = .5, vor = t.starr > 0 ? null : sz_punktAuf(t.d + SZ_TIERE[t.art].v * dau * (t.kleb > 0 ? .4 : .8), t.wi), o = i && k.length <= i ? (i === 1 ? 20 : -20) : 0; this.schuesse.push({ k: 'teig', x0: f.x, y0: f.y, x1: (vor ? vor.x : t.x) + o, y1: (vor ? vor.y : t.y) + o * .5, x: f.x, y: f.y, t: 0, dau, s, f }); }
      else for (let i = 0; i < s.n && this.schuesse.length < 130; i++) { const t = k[Math.min(i, k.length - 1)], w = Math.atan2(t.y - f.y, t.x - f.x) + (i - (s.n - 1) / 2) * .22, v = f.art === 'kleber' ? 260 : 330; this.schuesse.push({ k: f.art === 'kleber' ? 'leim' : f.art === 'teigi' ? 'brot' : 'kaese', x: f.x + Math.cos(w) * 12, y: f.y + Math.sin(w) * 12, vx: Math.cos(w) * v, vy: Math.sin(w) * v, v, z: t, l: .9, durch: s.durch || 1, hat: [], s, f, w: 0 }); }
    }
  },
  hieb(f, s, px, py, nr){
    this.blitze.push({ hieb: true, x: px, y: py, t: -nr * .25, r: s.radius, tiger: f.a >= 3 });
    for (const t of this.tiere.slice()) if (t.p && !t.weg && (t.sicht || s.sieht) && Math.hypot(t.x - px, t.y - py) < s.radius + SZ_TIERE[t.art].gr * .7) this.treffe(t, s.schaden, s, f);
  },
  schuesseTick(dt){
    for (const g of this.schuesse) {
      if (g.k === 'teig') { g.t += dt / g.dau; g.x = lerp(g.x0, g.x1, g.t); g.y = lerp(g.y0, g.y1, g.t) - Math.sin(Math.min(1, g.t) * Math.PI) * 46; if (g.t >= 1) { g.weg = true; this.platzen(g.x1, g.y1, g.s.radius, g.s.schaden, g.s, g.f); if (g.s.kruemel) for (let i = 0; i < g.s.kruemel; i++) { const w = i * 6.283 / g.s.kruemel + g.x1; if (this.schuesse.length < 130) this.schuesse.push({ k: 'kruemel', x: g.x1, y: g.y1, vx: Math.cos(w) * 210, vy: Math.sin(w) * 210, v: 210, z: null, l: .32, durch: 2, hat: [], s: { schaden: g.s.schaden * .5, ziel: 'alle', sieht: true, typ: 'wucht' }, f: g.f, w: 0 }); } } continue; }
      g.l -= dt; g.w += dt * 12; if (g.l <= 0) { g.weg = true; continue; }
      if (g.z && !g.z.weg && g.z.p) { const dx = g.z.x - g.x, dy = g.z.y - g.y, d = Math.hypot(dx, dy) || 1, m = Math.min(1, dt * 16); g.vx += (dx / d * g.v - g.vx) * m; g.vy += (dy / d * g.v - g.vy) * m; } else g.z = null;
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (g.x < 0 || g.x > W || g.y < SZ_OBEN + 2 || g.y > 374) { g.weg = true; continue; }
      for (const t of this.tiere) {
        if (t.weg || !t.p || g.hat.includes(t) || (!t.sicht && !g.s.sieht) || !(g.s.ziel === 'alle' || (g.s.ziel === 'luft') === !!SZ_TIERE[t.art].luft)) continue;
        if (Math.hypot(t.x - g.x, t.y - g.y) > SZ_TIERE[t.art].gr * .75 + 4) continue;
        g.hat.push(t); g.z = null;
        if (g.k === 'leim') { const alle = g.s.radius ? this.tiere.filter((q) => q.p && !q.weg && (g.s.ziel === 'alle' || !SZ_TIERE[q.art].luft) && Math.hypot(q.x - t.x, q.y - t.y) < g.s.radius) : [t]; this.ring(t.x, t.y, g.s.radius || 14, '#F2C230'); for (const q of alle) { q.kleb = Math.max(q.kleb, g.s.halt * (SZ_TIERE[q.art].zaeh ? .6 : 1)); q.klebF = Math.max(q.klebF, g.s.bremse); q.gift = Math.max(q.gift, g.s.gift || 0); q.mehr = Math.max(q.mehr, g.s.mehr || 0); q.von = g.f; this.treffe(q, g.s.schaden, g.s, g.f); } g.weg = true; }
        else { this.funken(g.x, g.y, 3, g.k === 'kaese' ? ['#FFFFFF', '#FFD24A'] : ['#FFFFFF', '#E3AE68']); if (this.ringe.length < 24) this.ring(g.x, g.y, 9, '#FFFFFF'); this.treffe(t, g.s.schaden, g.s, g.f); if (g.hat.length >= g.durch) g.weg = true; }
        if (g.weg) break;
      }
    }
    this.schuesse = this.schuesse.filter((g) => !g.weg);
    for (const b of this.blitze) b.t += dt / (b.hieb ? .24 : .16); this.blitze = this.blitze.filter((b) => b.t < 1);
    for (const r of this.ringe) r.t += dt / .32; this.ringe = this.ringe.filter((r) => r.t < 1);
  },
};
Object.assign(SPIELE.schutz, SZ_MALEN, {
  // ── Automatisch spielen (Prüfungen und Ausbalancieren): braucht nur runter(p) ──
  /** Beste Stelle für eine Falle: so viel Mehlspur wie möglich in Reichweite */
  besteStelle(art){
    if (!this.spots) { this.spots = []; for (let py = 84; py <= 356; py += 8) for (let px = 26; px <= 334; px += 11) if (this.passt(px, py)) this.spots.push([px, py]); }
    const r = art === 'korn' ? -1 : SZ_ARTEN[art].basis.reich * .95; let best = null, bw = -1e9;
    for (const [px, py] of this.spots) { let n = 0; if (r < 0) n = sz_wegAbstand(px, py); else SZ_K.spuren.forEach((s) => { for (let i = 20; i < s.length; i += 4) if (Math.hypot(s[i].x - px, s[i].y - py) < r) n += 1 + i / s.length * .3; }); if (n > bw) { bw = n; best = [px, py]; } }
    return best;
  },
  planen(){
    const auf = (art, nr = 0) => this.fallen.filter((f) => f.art === art).sort((u, v) => u.nr - v.nr)[nr];
    this.fallen.forEach((f, i) => { if (f.nr === undefined) f.nr = 100 + this.zeit + i * .001; });
    const L = [['falle', 1], ['licht', 1], ['falle', 2], ['teigi', 1], ['falle', 0, 0, 2], ['falle', 0, 1, 2], ['licht', 0, 0, 2], ['korn', 1], ['minz', 1], ['falle', 1, 1, 2], ['kleber', 1], ['falle', 1, 0, 2], ['teig', 1], ['licht', 0, 1, 2], ['falle', 0, 0, 3], ['katze', 1], ['teig', 0, 0, 2], ['falle', 1, 1, 3], ['kleber', 0, 0, 2], ['katze', 0, 0, 2], ['kuehl', 1], ['ofen', 1], ['ofen', 0, 0, 2], ['kuehl', 0, 1, 2], ['licht', 2], ['ofen', 0, 0, 3], ['teig', 0, 0, 3], ['falle', 0, 0, 4], ['katze', 0, 0, 3], ['licht', 0, 0, 3], ['teig', 2], ['falle', 1, 1, 4], ['teig', 0, 0, 4], ['licht', 1, 0, 2], ['teig', 1, 1, 3], ['kleber', 0, 0, 4], ['katze', 0, 0, 4], ['ofen', 0, 0, 4], ['kuehl', 0, 0, 3], ['kuehl', 0, 0, 4], ['katze', 2], ['ofen', 2], ['ofen', 1, 0, 3], ['katze', 1, 1, 3], ['licht', 0, 0, 4], ['teig', 1, 1, 4], ['minz', 0, 0, 4], ['falle', 3], ['falle', 2, 0, 4], ['katze', 3], ['katze', 1, 1, 4], ['katze', 2, 0, 4], ['ofen', 1, 0, 4], ['kuehl', 2], ['kuehl', 1, 1, 4], ['teig', 3], ['teig', 2, 0, 4], ['ofen', 3], ['ofen', 2, 1, 4], ['katze', 4], ['katze', 3, 0, 4], ['teig', 4], ['teig', 3, 0, 4]];
    for (const [art, nr, weg, bis] of L) {
      if (!this.frei(art)) continue;
      if (weg === undefined) { if (this.anzahl(art) < nr) return { art, preis: this.preis(SZ_ARTEN[art].preis) }; continue; }
      const f = auf(art, nr); if (f && (weg ? f.b : f.a) < bis && this.darf(f, weg)) return { f, weg, preis: this.preis(SZ_ARTEN[art].wege[weg][weg ? f.b : f.a].p) };
    }
    return null;
  },
  testZug(){
    const mitte = (b, warte = 200) => ({ x: b.rx + b.w / 2, y: b.ry + b.h / 2, warte }), nichts = { x: 180, y: 20, warte: 300 };
    if (this.wahl) return mitte(sz_wahlRect(this.botKarte || 0), 400);
    if (this.bau) { const s = this.besteStelle(this.bau); return s ? { x: s[0], y: s[1], warte: 120 } : mitte(this.leiste().find((b) => b.art === this.bau)); }
    if (this.finger) return nichts;
    const z = this.planen(), kann = z && this.geld >= z.preis;
    if (kann && z.f) { if (this.ausw === z.f) return mitte(this.menuKnoepfe().find((b) => b.typ === 'up' && b.weg === z.weg)); return { x: z.f.x, y: z.f.y, warte: 120 }; }
    if (this.ausw) return mitte(this.menuKnoepfe().find((b) => b.typ === 'zu'), 120);
    if (kann) return mitte(this.leiste().find((b) => b.art === z.art), 120);
    if (this.kraftDa() && this.kraftCd <= 0 && this.tiere.length > 7) return mitte(SZ_KRAFT);
    if (this.pause > 0 && this.fallen.length > 1) return mitte(SZ_START, 400);
    return nichts;
  },
});
