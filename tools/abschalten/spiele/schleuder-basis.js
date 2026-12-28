// ═══ Teig-Schleuder: Grundlage (Maße, Materialien, Physik mit Kästen und Kugeln, die ganze Spielwelt ohne Zeichnen) ═══
// Die Welt (schl_Welt) kennt keine Leinwand: So kann das Spiel, der Test-Bot und das Prüfskript genau dasselbe rechnen.
const SCHL_A = { x: 76, y: 344 };        // Ruhepunkt des Teigs im Gummiband
const SCHL_BODEN = 440, SCHL_R = 10, SCHL_G = 880, SCHL_K = 9.8, SCHL_MAX = 72, SCHL_DT = 1 / 120;
const SCHL_FORM = { kasten: { w: 60, h: 26 }, korb: { w: 64, h: 28 } };
const SCHL_WIPPE_LEN = 84;

/** Zufall mit Startwert: gleiche Level-Nummer = gleicher Aufbau */
function schl_gen(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const schl_k = (v, a, b) => v < a ? a : v > b ? b : v;

// ── Materialien: Gewicht, Reibung, Haltbarkeit (hp), wie stark ein Durchbruch den Teig bremst, Punkte ──
const SCHL_MAT = {
  holz: { dichte: .5, mu: .6, hp: 3.2, bremse: .5, p: 1 },
  glas: { dichte: .42, mu: .4, hp: .8, bremse: .16, p: 1 },
  blech: { dichte: 1, mu: .4, hp: 1e9, bremse: 1, p: 0 },
  ziegel: { dichte: 1.5, mu: .8, hp: 9, bremse: .75, p: 2 },
  kiste: { dichte: .45, mu: .6, hp: 3.6, bremse: .55, p: 2 },
  sack: { dichte: .85, mu: .9, hp: 2.2, bremse: .6, p: 2 },
};
// ── Teig-Sorten: jede hat eine eigene Fähigkeit (Tippen im Flug) ──
const SCHL_TEIG = {
  n: { n: 'Brötchenteig', z: 'Einfach gut zielen', r: 10, m: .9, wucht: 1 },
  k: { n: 'Körnerteig', z: 'Tippen: teilt sich in drei', r: 10, m: .85, wucht: 1, kann: 1 },
  r: { n: 'Roggenteig', z: 'Tippen: saust schwer nach unten', r: 12, m: 1.4, wucht: 1.25, kann: 1 },
  b: { n: 'Baguette', z: 'Tippen: Turbo, bricht durch Holz', r: 9, m: .95, wucht: 1.1, kann: 1 },
  h: { n: 'Hefeteig', z: 'Tippen: geht riesig auf', r: 10, m: .9, wucht: 1, kann: 1 },
  s: { n: 'Sauerteig', z: 'Klebt fest und geht dann riesig auf', r: 10.5, m: 1, wucht: 1, kann: 1 },
  l: { n: 'Brezel', z: 'Tippen: dreht um und kommt zurück', r: 11, m: .9, wucht: 1.1, kann: 1 },
};

// ═══ Physik: Kästen und Kreise mit Drehung, Stapeln, Reibung und Schlafen (Impuls-Verfahren mit Warmstart) ═══
let schl_id = 1;
/** Wie stark etwas zurückprallt: Teig springt von Blech kräftig ab (Version 310) */
const schl_prall = (A, B) => Math.max(A.e, B.e, (A.art === 'ball' && B.mat === 'blech') || (B.art === 'ball' && A.mat === 'blech') ? .62 : 0);
function schl_kasten(cx, cy, w, h, opt = {}){
  const m = opt.fest ? 0 : opt.m ?? w * h * (SCHL_MAT[opt.mat] || SCHL_MAT.holz).dichte / 1000;
  const I = m * (w * w + h * h) / 12;
  return { id: schl_id++, x: cx, y: cy, a: opt.a || 0, vx: 0, vy: 0, va: 0, hw: w / 2, hh: h / 2, w, h, r: 0, m, im: m ? 1 / m : 0, ii: m ? 1 / I : 0, mu: opt.mu ?? .6, e: opt.e || 0, wach: false, ruhe: 0, fest: !m, ...opt };
}
function schl_kreis(cx, cy, r, m, opt = {}){
  const I = m * r * r / 2;
  return { id: schl_id++, x: cx, y: cy, a: 0, vx: 0, vy: 0, va: 0, r, hw: r, hh: r, w: r * 2, h: r * 2, m, im: 1 / m, ii: opt.starr ? 0 : 1 / I, mu: opt.mu ?? .6, e: opt.e || 0, wach: false, ruhe: 0, fest: false, ...opt };
}
function schl_huelle(b){ if (b.r) { b.ex = b.r; b.ey = b.r; } else { const c = Math.abs(Math.cos(b.a)), s = Math.abs(Math.sin(b.a)); b.ex = c * b.hw + s * b.hh; b.ey = s * b.hw + c * b.hh; } }

/** Berührpunkte: Normale zeigt von A nach B. Ergebnis: Liste { px, py, nx, ny, sep, key } */
function schl_beruehrung(A, B){
  if (A.r && B.r) {
    const dx = B.x - A.x, dy = B.y - A.y, rr2 = A.r + B.r, d2 = dx * dx + dy * dy; if (d2 >= rr2 * rr2) return null;
    const d = Math.sqrt(d2), nx = d > .001 ? dx / d : 0, ny = d > .001 ? dy / d : 1;
    return [{ px: A.x + nx * A.r, py: A.y + ny * A.r, nx, ny, sep: d - rr2, key: 1 }];
  }
  if (A.r || B.r) {
    const K = A.r ? A : B, Q = A.r ? B : A, c = Math.cos(Q.a), s = Math.sin(Q.a), dx = K.x - Q.x, dy = K.y - Q.y, lx = c * dx + s * dy, ly = -s * dx + c * dy;
    const qx = schl_k(lx, -Q.hw, Q.hw), qy = schl_k(ly, -Q.hh, Q.hh); let ex = lx - qx, ey = ly - qy; const d2 = ex * ex + ey * ey;
    if (d2 >= K.r * K.r) return null;
    let sep, px = qx, py = qy;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); ex /= d; ey /= d; sep = d - K.r; }
    else { // Mittelpunkt im Kasten: kürzester Weg nach draußen
      const ox = Q.hw - Math.abs(lx), oy = Q.hh - Math.abs(ly);
      if (ox < oy) { ex = lx < 0 ? -1 : 1; ey = 0; sep = -ox - K.r; px = ex * Q.hw; } else { ex = 0; ey = ly < 0 ? -1 : 1; sep = -oy - K.r; py = ey * Q.hh; }
    }
    let nx = c * ex - s * ey, ny = s * ex + c * ey; // von Kasten zu Kreis
    if (A.r) { nx = -nx; ny = -ny; }
    return [{ px: Q.x + c * px - s * py, py: Q.y + s * px + c * py, nx, ny, sep, key: 1 }];
  }
  // Kasten gegen Kasten (Trennachsen, dann Kante beschneiden)
  const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a), dx = B.x - A.x, dy = B.y - A.y;
  const dax = ca * dx + sa * dy, day = -sa * dx + ca * dy, dbx = cb * dx + sb * dy, dby = -sb * dx + cb * dy;
  const c11 = ca * cb + sa * sb, c12 = -ca * sb + sa * cb, a11 = Math.abs(c11), a12 = Math.abs(c12); // C = RotA^T RotB = [[c11, c12], [-c12, c11]]
  const fax = Math.abs(dax) - A.hw - (a11 * B.hw + a12 * B.hh), fay = Math.abs(day) - A.hh - (a12 * B.hw + a11 * B.hh); if (fax > 0 || fay > 0) return null;
  const fbx = Math.abs(dbx) - B.hw - (a11 * A.hw + a12 * A.hh), fby = Math.abs(dby) - B.hh - (a12 * A.hw + a11 * A.hh); if (fbx > 0 || fby > 0) return null;
  let achse = 0, sep = fax, nx = dax > 0 ? ca : -ca, ny = dax > 0 ? sa : -sa;
  const besser = (f, h) => f > .95 * sep + .01 * h;
  if (besser(fay, A.hh)) { achse = 1; sep = fay; nx = day > 0 ? -sa : sa; ny = day > 0 ? ca : -ca; }
  if (besser(fbx, B.hw)) { achse = 2; sep = fbx; nx = dbx > 0 ? cb : -cb; ny = dbx > 0 ? sb : -sb; }
  if (besser(fby, B.hh)) { achse = 3; sep = fby; nx = dby > 0 ? -sb : sb; ny = dby > 0 ? cb : -cb; }
  const P = achse < 2 ? A : B, Q = achse < 2 ? B : A, fnx = achse < 2 ? nx : -nx, fny = achse < 2 ? ny : -ny;
  const cp = Math.cos(P.a), sp = Math.sin(P.a), quer = achse % 2; // Seitenachse
  const sx = quer ? cp : -sp, sy = quer ? sp : cp, seite = quer ? P.hw : P.hh, vorn = P.x * fnx + P.y * fny + (quer ? P.hh : P.hw);
  const seitM = P.x * sx + P.y * sy;
  // Gegenkante von Q
  const cq = Math.cos(Q.a), sq = Math.sin(Q.a), lx = -(cq * fnx + sq * fny), ly = -(-sq * fnx + cq * fny);
  let v1, v2, k1, k2;
  if (Math.abs(lx) > Math.abs(ly)) { if (lx > 0) { v1 = [Q.hw, -Q.hh]; v2 = [Q.hw, Q.hh]; k1 = 1; k2 = 2; } else { v1 = [-Q.hw, Q.hh]; v2 = [-Q.hw, -Q.hh]; k1 = 3; k2 = 4; } }
  else if (ly > 0) { v1 = [Q.hw, Q.hh]; v2 = [-Q.hw, Q.hh]; k1 = 5; k2 = 6; } else { v1 = [-Q.hw, -Q.hh]; v2 = [Q.hw, -Q.hh]; k1 = 7; k2 = 8; }
  v1 = [Q.x + cq * v1[0] - sq * v1[1], Q.y + sq * v1[0] + cq * v1[1]]; v2 = [Q.x + cq * v2[0] - sq * v2[1], Q.y + sq * v2[0] + cq * v2[1]];
  const schneide = (nnx, nny, off, kk) => { const d1 = nnx * v1[0] + nny * v1[1] - off, d2 = nnx * v2[0] + nny * v2[1] - off; if (d1 > 0 && d2 > 0) return false; if (d1 * d2 < 0) { const t = d1 / (d1 - d2), p = [v1[0] + t * (v2[0] - v1[0]), v1[1] + t * (v2[1] - v1[1])]; if (d1 > 0) { v1 = p; k1 = kk; } else { v2 = p; k2 = kk; } } return true; };
  if (!schneide(-sx, -sy, seite - seitM, 20) || !schneide(sx, sy, seite + seitM, 30)) return null;
  const aus = [];
  for (const [v, k] of [[v1, k1], [v2, k2]]) { const s = v[0] * fnx + v[1] * fny - vorn; if (s <= 0) aus.push({ px: v[0] - fnx * s, py: v[1] - fny * s, nx, ny, sep: s, key: achse * 100 + k }); }
  return aus.length ? aus : null;
}

// ═══ Lüfter, Wippe, Schiene ═══
function schl_luefterStaerke(l, t){
  if (!l.takt) return 1;
  const u = ((t + l.ph) % l.per + l.per) % l.per, an = l.per * .58, r = .45;
  if (u < r) return u / r; if (u < an) return 1; if (u < an + r) return 1 - (u - an) / r; return 0;
}
function schl_wind(l){
  if (l.art === 'boden') return { x: l.x - 30, y: l.hoch, w: 60, h: SCHL_BODEN - 24 - l.hoch, ax: 0, ay: -1500 };
  return l.dir < 0 ? { x: l.x - 12 - l.weite, y: l.y - 30, w: l.weite, h: 60, ax: -l.kraft, ay: 0 } : { x: l.x + 12, y: l.y - 30, w: l.weite, h: 60, ax: l.kraft, ay: 0 };
}
/** Alles, was sich von selbst bewegt, auf Zeit t stellen (Schienen, Wippen, Lüfter) */
function schl_dyn(lv, t){
  for (const f of lv.formen) if (f.bahn && !f.voll) f.x = f.x0 + Math.sin(t * Math.PI * 2 / f.bahn.per + f.bahn.ph) * f.bahn.a;
  for (const p of lv.plattformen) if (p.art === 'wippe') {
    const f = lv.formen[p.form], w = t * Math.PI * 2 / p.per + p.ph;
    p.rot = p.amp * Math.sin(w); p.s = p.rutsch * Math.sin(w - .8);
    const c = Math.cos(p.rot), sn = Math.sin(p.rot), ly = -6 - f.h;
    f.x = p.cx + c * p.s - sn * ly; f.y = p.cy + sn * p.s + c * ly; f.rot = p.rot; f.wippe = p;
  }
  for (const l of lv.luefter) l.s = schl_luefterStaerke(l, t);
}
/** Zugweite begrenzen: höchstens SCHL_MAX, nicht aus dem Bild und nicht durch den Boden */
function schl_klemmZug(dx, dy){
  const l = Math.hypot(dx, dy); if (l > SCHL_MAX) { dx *= SCHL_MAX / l; dy *= SCHL_MAX / l; }
  return [schl_k(dx, 12 - SCHL_A.x, 20), Math.min(dy, SCHL_BODEN - SCHL_R - 4 - SCHL_A.y)];
}

// ═══ Die Spielwelt ═══
class schl_Welt {
  /** lv = Bauplan aus schl_level (siehe schleuder-level.js) */
  constructor(lv, opt = {}){
    this.lv = lv; this.zeit = opt.zeit || 0; this.koerper = []; this.arb = new Map(); this.ereig = []; this.wucht = opt.wucht || 1; this.angst = opt.angst || 1; this.mehl = opt.mehl || 1;
    if (!lv) return;
    this.koerper.push(schl_kasten(400, SCHL_BODEN + 40, 1200, 80, { fest: true, mu: .8, art: 'boden' }));
    for (const s of lv.statik) this.koerper.push(schl_kasten(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, { fest: true, mu: .7, art: 'fest', e: s.e || 0, a: s.a || 0 }));
    this.formTeile();
    for (const b of lv.bloecke) this.koerper.push(b.haengt ? { ...schl_kasten(b.x, b.y, b.w, b.h, { mat: b.mat, mu: SCHL_MAT[b.mat].mu, art: 'block' }), hp: SCHL_MAT[b.mat].hp, haengt: true, im0: 1 } : { ...schl_kasten(b.x, b.y, b.w, b.h, { mat: b.mat, mu: SCHL_MAT[b.mat].mu, art: 'block' }), hp: SCHL_MAT[b.mat].hp });
    for (const b of this.koerper) if (b.haengt) { b.gm = [b.im, b.ii]; b.im = b.ii = 0; }
    for (const m of lv.maeuse) { const chef = m.art === 'chef'; this.koerper.push({ ...schl_kreis(m.x, m.y, chef ? 22 : 11, chef ? 2.6 : .5, { starr: true, mu: .8, art: 'maus' }), sorte: m.art, hp: chef ? lv.chefHp || 9 : m.art === 'topf' ? 2 : 1, hpMax: chef ? lv.chefHp || 9 : m.art === 'topf' ? 2 : 1, dir: -1 }); }
    for (const b of this.koerper) schl_huelle(b);
    // wer liegt an wem? (damit beim ersten Treffer der ganze Turm aufwacht)
    const K = this.koerper; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const A = K[i], B = K[j]; if (A.fest && B.fest) continue; if (Math.abs(A.x - B.x) < A.ex + B.ex + 1 && Math.abs(A.y - B.y) < A.ey + B.ey + 1) this.arb.set(A.id * 1e7 + B.id, { a: A, b: B, p: [], mu: Math.sqrt(A.mu * B.mu), e: schl_prall(A, B) }); }
  }
  formTeile(){
    this.koerper = this.koerper.filter((b) => b.art !== 'form' && b.art !== 'wippe'); for (const [k, a] of this.arb) if (/form|wippe/.test(a.a.art + a.b.art)) this.arb.delete(k);
    this.lv.formen.forEach((f, i) => {
      const t = [[-f.w / 2 + .5, f.h / 2 - 1, 5, f.h + 2], [f.w / 2 - .5, f.h / 2 - 1, 5, f.h + 2], [0, f.h - 2.5, f.w, 5]];
      if (f.voll) t.push([0, -4, f.w, 12]);
      for (const [ox, oy, w, h] of t) this.koerper.push(schl_kasten(f.x + ox, f.y + oy, w, h, { fest: true, mu: .6, art: 'form', form: i, ox, oy, e: .1 }));
    });
    this.lv.plattformen.forEach((p, i) => { if (p.art === 'wippe') this.koerper.push(schl_kasten(p.cx, p.cy - 3, SCHL_WIPPE_LEN, 6, { fest: true, mu: .5, art: 'wippe', pl: i })); });
    this.stelle();
  }
  stelle(){
    for (const b of this.koerper) {
      if (b.art === 'form') { const f = this.lv.formen[b.form]; if (!f.bahn && !f.wippe && b.ex) continue; const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0); b.x = f.x + c * b.ox - s * b.oy; b.y = f.y + s * b.ox + c * b.oy; b.a = f.rot || 0; schl_huelle(b); }
      else if (b.art === 'wippe') { const p = this.lv.plattformen[b.pl], r = p.rot || 0; b.a = r; b.x = p.cx + Math.sin(r) * 3; b.y = p.cy - Math.cos(r) * 3; schl_huelle(b); }
    }
  }
  /** Genaue Kopie zum Vorausrechnen (Bot, Prüfskript) */
  klon(){
    const w = new schl_Welt(null); const neu = new Map();
    w.lv = { ...this.lv, formen: this.lv.formen.map((f) => ({ ...f })), plattformen: this.lv.plattformen.map((p) => ({ ...p })), luefter: this.lv.luefter.map((l) => ({ ...l })) };
    w.zeit = this.zeit; w.wucht = this.wucht; w.angst = this.angst; w.mehl = this.mehl;
    w.koerper = this.koerper.map((b) => { const k = { ...b }; neu.set(b, k); return k; }); for (const k of w.koerper) if (k.klebt) k.klebt = { ...k.klebt, o: neu.get(k.klebt.o) || k };
    for (const [k, a] of this.arb) { const n = { ...a, a: neu.get(a.a), b: neu.get(a.b), p: a.p.map((q) => ({ ...q })) }; if (n.a && n.b) w.arb.set(k, n); }
    return w;
  }
  baelle(){ return this.koerper.filter((b) => b.art === 'ball'); }
  maeuse(){ return this.koerper.filter((b) => b.art === 'maus'); }
  offen(){ return this.maeuse().length + this.lv.formen.filter((f) => !f.voll).length; }
  ruhig(){ return !this.koerper.some((b) => b.wach && b.art !== 'ball'); }
  /** Wecken: der ganze zusammenhängende Haufen wird wach */
  wecke(b){
    if (b.fest || b.wach || b.haengt) return; const stapel = [b]; b.wach = true; b.ruhe = 0;
    while (stapel.length) { const k = stapel.pop(); for (const a of this.arb.values()) { const o = a.a === k ? a.b : a.b === k ? a.a : null; if (o && !o.fest && !o.wach && !o.haengt) { o.wach = true; o.ruhe = 0; stapel.push(o); } } }
  }
  weg(b){
    for (const [k, a] of this.arb) if (a.a === b || a.b === b) { this.arb.delete(k); }
    const i = this.koerper.indexOf(b); if (i >= 0) this.koerper.splice(i, 1); b.weg = true;
  }
  /** Beim Entfernen erst die Nachbarn wecken, damit nichts in der Luft hängen bleibt */
  entferne(b){ const n = []; for (const a of this.arb.values()) if (a.a === b || a.b === b) n.push(a.a === b ? a.b : a.a); this.weg(b); for (const o of n) { o.ruhe = 0; this.wecke(o); } }
  /** Einen Teig abschießen. zug = { dx, dy }, sorte aus SCHL_TEIG, extra: { schwer, magnet, rand, windF, w: Winkel } */
  schuss(dx, dy, sorte, extra = {}){
    const T = SCHL_TEIG[sorte] || SCHL_TEIG.n, w = extra.w || 0, c = Math.cos(w), s = Math.sin(w), vx = -dx * SCHL_K, vy = -dy * SCHL_K;
    const b = schl_kreis(SCHL_A.x + dx, SCHL_A.y + dy, T.r, extra.schwer ? 3.4 : T.m, { art: 'ball', mu: .5, e: .32 });
    Object.assign(b, { sorte, t: 0, still: 0, kann: !!T.kann, wucht: T.wucht * (extra.schwer ? 1.9 : 1), windF: extra.windF ?? 1, rand: extra.rand || 0, schwer: !!extra.schwer, magnet: !!extra.magnet, teil: !!extra.teil, vx: vx * c - vy * s, vy: vx * s + vy * c, wach: true, quetsch: 0, spur: 0 });
    schl_huelle(b); this.koerper.push(b); return b;
  }
  /** Fähigkeit auslösen (Tippen im Flug). Rückgabe: true, wenn etwas passiert */
  faehigkeit(b){
    if (!b || b.weg || !b.kann || (b.getroffen && !'hrs'.includes(b.sorte))) return false;
    b.kann = false; const v = Math.hypot(b.vx, b.vy) || 1;
    if (b.sorte === 'k') { for (const w of [-.17, .17]) { const c = Math.cos(w), s = Math.sin(w), n = schl_kreis(b.x, b.y, 8, .7, { art: 'ball', mu: .5, e: .32 }); Object.assign(n, { sorte: 'k', t: b.t, still: 0, kann: false, wucht: .95 * (b.schwer ? 1.9 : 1), windF: b.windF, rand: b.rand, magnet: b.magnet, schwer: b.schwer, teil: true, klein: true, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, wach: true, quetsch: 0, spur: 0 }); schl_huelle(n); this.koerper.push(n); } b.r = b.hw = b.hh = 8; b.klein = true; schl_huelle(b); }
    if (b.sorte === 'b') { const n = Math.max(980, v * 1.75); b.vx *= n / v; b.vy *= n / v; b.turbo = .8; b.wucht *= 1.5; }
    if (b.sorte === 'r') { b.vx *= .12; b.vy = 820; b.wucht *= 1.9; b.m *= 2.4; b.im = 1 / b.m; b.ii /= 2.4; b.stampf = true; }
    if (b.sorte === 'h' || b.sorte === 's') { b.auf = .001; b.klebt = null; }
    if (b.sorte === 'l') { b.kurve = 1.05; b.kdir = b.vx >= 0 ? -1 : 1; }
    this.ereig.push({ t: 'kann', b, x: b.x, y: b.y }); return true;
  }
  /** Druckwelle (Mehlsack, Hefeteig) */
  druck(px, py, r, v, dmg, ohne){
    for (const b of [...this.koerper]) {
      if (b.fest || b === ohne || b.art === 'ball' || b.weg) continue;
      const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), rand = Math.max(0, d - Math.min(b.hw, b.hh)); if (rand > r) continue;
      const f = (1 - rand / r) * .7 + .3; if (b.haengt) this.loesen(b); this.wecke(b);
      b.wach = true; b.ruhe = 0; const l = d || 1; b.vx += dx / l * v * f; b.vy += (dy / l * v - v * .25) * f; b.va += (schl_k(dx, -20, 20) / 20) * 3 * f;
      this.schaden(b, dmg * f, null);
    }
  }
  loesen(b){ if (!b.haengt) return; b.haengt = false; b.im = b.gm[0]; b.ii = b.gm[1]; b.wach = true; b.ruhe = 0; this.ereig.push({ t: 'seil', x: b.x, y: b.y - b.hh, b }); }
  schaden(b, d, von){
    if (b.weg || b.art === 'boden' || b.fest) return false;
    if (b.art === 'maus') {
      d *= this.angst; if (d < .55 || (b.schutz || 0) > 0) return false; if (b.sorte !== 'chef') d = Math.min(d, b.sorte === 'topf' && b.hp >= 2 ? 1.2 : 9); else d = Math.min(d, 4);
      b.hp -= d; b.schutz = .25; b.au = .5; if (b.sorte !== 'chef' || b.hp > .05) { if (b.hp > .05) { this.ereig.push({ t: 'au', b, x: b.x, y: b.y }); return false; } }
      this.entferne(b); this.ereig.push({ t: 'maus', b, x: b.x, y: b.y, vx: b.vx }); return true;
    }
    if (b.art !== 'block') return false;
    const M = SCHL_MAT[b.mat]; if (d < .25) return false;
    b.hp -= d; b.riss = 1 - b.hp / M.hp; if (d > .5) this.ereig.push({ t: 'stoss', b, x: b.x, y: b.y, d });
    if (b.hp > 0) return false;
    this.entferne(b); this.ereig.push({ t: 'bruch', b, x: b.x, y: b.y, von });
    if (b.mat === 'sack') this.druck(b.x, b.y, 58 * this.mehl, 230 * this.mehl, 1.3 * this.mehl, b);
    return true;
  }
  /** Ein fester Physik-Schritt */
  schritt(){
    const dt = SCHL_DT; this.zeit += dt; schl_dyn(this.lv, this.zeit); this.stelle();
    // Teig: Wind, Magnet, Fähigkeiten, Formen
    for (const b of this.baelle()) if (!b.weg) this.ballSchritt(b, dt);
    const K = this.koerper;
    for (const b of K) if (b.schutz > 0) b.schutz -= dt; 
    // Berührungen
    const da = new Set(), treff = [];
    for (let i = 0; i < K.length; i++) {
      const A = K[i];
      for (let j = i + 1; j < K.length; j++) {
        const B = K[j]; if (!(A.wach || B.wach)) continue; if (A.fest && B.fest) continue;
        if (Math.abs(A.x - B.x) > A.ex + B.ex || Math.abs(A.y - B.y) > A.ey + B.ey) continue;
        if ((A.art === 'ball' && B.art === 'ball') || A.klebt || B.klebt) continue;
        const pk = schl_beruehrung(A, B); if (!pk) continue;
        const key = A.id * 1e7 + B.id; da.add(key);
        let arb = this.arb.get(key); if (!arb) { arb = { a: A, b: B, p: [], mu: Math.sqrt(A.mu * B.mu), e: schl_prall(A, B) }; this.arb.set(key, arb); }
        for (const q of pk) { const alt = arb.p.find((o) => o.key === q.key); q.pn = alt ? alt.pn : 0; q.pt = alt ? alt.pt : 0; }
        arb.p = pk;
        // Aufprall messen
        let vn = 0; for (const q of pk) { const v = this.relativ(A, B, q); if (-v > vn) vn = -v; }
        if (vn > 45) treff.push([A, B, vn, pk[0]]);
        if (A.wach !== B.wach) { const s = A.wach ? B : A, w = A.wach ? A : B; if (!s.fest) { if (s.haengt) { if (w.art === 'ball') this.loesen(s); } else this.wecke(s); } }
      }
    }
    for (const [k, a] of this.arb) if ((a.a.wach || a.b.wach) && !da.has(k)) this.arb.delete(k);
    for (const [A, B, vn, q] of treff) if (!A.weg && !B.weg) this.aufprall(A, B, vn, q);
    // Kräfte
    for (const b of K) if (b.wach && b.im && !b.klebt) b.vy += SCHL_G * dt * (b.art === 'ball' ? (b.kurve > 0 ? .3 : b.turbo > 0 ? .25 : 1) : 1);
    // Vorbereitung und Warmstart
    const aktiv = []; for (const a of this.arb.values()) if (a.a.wach || a.b.wach) aktiv.push(a);
    for (const { a, b, p, e } of aktiv) for (const q of p) {
      q.rax = q.px - a.x; q.ray = q.py - a.y; q.rbx = q.px - b.x; q.rby = q.py - b.y; const tx = -q.ny, ty = q.nx;
      const an = q.rax * q.ny - q.ray * q.nx, bn = q.rbx * q.ny - q.rby * q.nx, at = q.rax * ty - q.ray * tx, bt = q.rbx * ty - q.rby * tx;
      q.mn = 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn || 1); q.mt = 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt || 1);
      const vn = this.relativ(a, b, q); q.bias = Math.min(140, .18 / dt * Math.max(0, -q.sep - .4)); if (vn < -80 && e) q.bias = Math.max(q.bias, -e * vn);
      this.stoss(a, b, q, q.pn * q.nx + q.pt * tx, q.pn * q.ny + q.pt * ty);
    }
    for (let it = 0; it < 10; it++) for (const { a, b, p, mu } of aktiv) for (const q of p) {
      const tx = -q.ny, ty = q.nx;
      let dvx = b.vx - b.va * q.rby - a.vx + a.va * q.ray, dvy = b.vy + b.va * q.rbx - a.vy - a.va * q.rax;
      let d = q.mn * (-(dvx * q.nx + dvy * q.ny) + q.bias); const alt = q.pn; q.pn = Math.max(0, alt + d); d = q.pn - alt; this.stoss(a, b, q, d * q.nx, d * q.ny);
      dvx = b.vx - b.va * q.rby - a.vx + a.va * q.ray; dvy = b.vy + b.va * q.rbx - a.vy - a.va * q.rax;
      let t = q.mt * -(dvx * tx + dvy * ty); const altT = q.pt, mx = mu * q.pn; q.pt = schl_k(altT + t, -mx, mx); t = q.pt - altT; this.stoss(a, b, q, t * tx, t * ty);
    }
    // Bewegen
    for (const b of [...K]) if (b.wach && !b.fest) {
      b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.va *= .997; schl_huelle(b);
      if (b.art !== 'ball' && (b.x > 400 || b.x < -30)) { if (b.art === 'maus') { this.entferne(b); this.ereig.push({ t: 'maus', b, x: 340, y: b.y, vx: 0 }); } else this.entferne(b); }
      else if (b.art === 'maus' && (b.x > 352 || b.x < 136)) { this.entferne(b); this.ereig.push({ t: 'maus', b, x: b.x, y: b.y, vx: b.x < 136 ? -30 : 60 }); }
    }
    this.schlafen(dt);
  }
  relativ(a, b, q){ const rax = q.px - a.x, ray = q.py - a.y, rbx = q.px - b.x, rby = q.py - b.y; return (b.vx - b.va * rby - a.vx + a.va * ray) * q.nx + (b.vy + b.va * rbx - a.vy - a.va * rax) * q.ny; }
  stoss(a, b, q, px, py){ if (a.im) { a.vx -= a.im * px; a.vy -= a.im * py; a.va -= a.ii * (q.rax * py - q.ray * px); } if (b.im) { b.vx += b.im * px; b.vy += b.im * py; b.va += b.ii * (q.rbx * py - q.rby * px); } }
  aufprall(A, B, vn, q){
    const ball = A.art === 'ball' ? A : B.art === 'ball' ? B : null;
    if (ball) { const v0 = [ball.vx, ball.vy]; if (vn > 110) { ball.getroffen = true; const o = ball === A ? B : A; if (o.fest && o.art !== 'boden' || o.art === 'block') ball.abprall = (ball.abprall || 0) + 1; this.ereig.push({ t: 'prall', b: ball, x: q.px, y: q.py, st: Math.min(1, vn / 600), n: [q.nx, q.ny] }); }
      const o = ball === A ? B : A; if (ball.sorte === 's' && !ball.klebt && !ball.auf && ball.kann && vn > 60 && o.mat !== 'blech' && (o.fest || o.art === 'block')) { ball.klebeAn = o; }
      if (o.fest) return;
      const hp = o.hp, d = vn / 100 * ball.wucht * this.wucht; if (this.schaden(o, d, ball) && o.art === 'block') { const M = SCHL_MAT[o.mat], br = M.bremse * Math.min(1, hp / d) * (ball.turbo > 0 ? .4 : ball.stampf ? .5 : 1); ball.vx = v0[0] * (1 - br); ball.vy = v0[1] * (1 - br); }
      return; }
    const f = (o) => o.fest ? .75 : schl_k(Math.sqrt(o.m / .9), .4, 2.2);
    const hart = vn < 60 ? 0 : vn / 100, da = hart * f(B), db = hart * f(A);
    if (A.art === 'maus' || A.art === 'block') this.schaden(A, A.art === 'maus' && B.fest ? da * 1.05 : da, null);
    if (!B.weg && (B.art === 'maus' || B.art === 'block')) this.schaden(B, B.art === 'maus' && A.fest ? db * 1.05 : db, null);
  }
  ballSchritt(b, dt){
    b.t += dt;
    // Sauerteig: klebt an dem, was er trifft, und geht nach kurzer Zeit auf
    if (b.klebeAn) { const o = b.klebeAn; b.klebeAn = null; if (!o.weg) { const c = Math.cos(-o.a), s = Math.sin(-o.a), dx = b.x - o.x, dy = b.y - o.y; b.klebt = { o, x: c * dx - s * dy, y: s * dx + c * dy, t: 0 }; this.ereig.push({ t: 'klebt', b, x: b.x, y: b.y }); } }
    if (b.klebt) { const k = b.klebt, o = k.o; if (o.weg) b.klebt = null; else { const c = Math.cos(o.a), s = Math.sin(o.a); b.x = o.x + c * k.x - s * k.y; b.y = o.y + s * k.x + c * k.y; b.vx = b.vy = b.va = 0; k.t += dt; b.r = b.hw = b.hh = 10.5 + k.t * 3.5; schl_huelle(b); if (k.t > .9) { b.klebt = null; b.kann = false; b.auf = .001; this.ereig.push({ t: 'kann', b, x: b.x, y: b.y }); } return; } }
    for (const l of this.lv.luefter) if (l.s > .01) { const z = schl_wind(l); if (b.x > z.x && b.x < z.x + z.w && b.y > z.y && b.y < z.y + z.h) { const nah = z.ax < 0 ? (b.x - z.x) / z.w : z.ax > 0 ? 1 - (b.x - z.x) / z.w : (b.y - z.y) / z.h, k = l.s * (.45 + .55 * nah) * b.windF * Math.min(1, .9 / b.m) * dt; b.vx += z.ax * k; b.vy += z.ay * k; } }
    if (b.kurve > 0) { b.kurve -= dt; b.vx += b.kdir * 1500 * dt; b.va = b.kdir * 16; }
    if (b.turbo > 0) b.turbo -= dt;
    if (b.auf) { // Hefeteig geht auf
      const alt = b.auf; b.auf += dt; b.r = b.hw = b.hh = 10 + 20 * Math.min(1, b.auf / .14); schl_huelle(b); b.vx *= .97; b.vy *= .97;
      if (alt < .05 && b.auf >= .05) this.druck(b.x, b.y, b.sorte === 's' ? 76 : 62, b.sorte === 's' ? 370 : 330, b.sorte === 's' ? 3 : 2.6, b);
      if (b.auf > .9) { this.ereig.push({ t: 'ballweg', b, x: b.x, y: b.y }); this.entferne(b); return; }
    }
    if (b.magnet && b.vy > 0 && !b.getroffen) { let z = null, zd = 95; for (const q of [...this.maeuse(), ...this.lv.formen.filter((f) => !f.voll).map((f) => ({ x: f.x, y: f.y - 14 }))]) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < zd) { zd = d; z = q; } } if (z) b.vx += (z.x - b.x) * 9 * dt; }
    // Backform: von oben hineinfallen
    if (b.vy > 0 && !b.auf) for (const f of this.lv.formen) {
      if (f.voll) continue; const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0), dx = b.x - f.x, dy = b.y - f.y, lx = c * dx + s * dy, ly = -s * dx + c * dy, lvy = -s * b.vx + c * b.vy;
      if (lvy > 0 && ly + b.r <= 4 && ly + b.r + lvy * dt > 1 && Math.abs(lx) < f.w / 2 + 3 + b.rand) { f.voll = true; f.fuell = 0; this.ereig.push({ t: 'form', f, b, x: f.x, y: f.y, bande: (b.abprall || 0) > 0 }); this.weg(b); this.formTeile(); return; }
    }
    // Seil durchtrennen
    for (const k of this.koerper) if (k.haengt && Math.abs(b.x - k.x) < b.r + 2 && b.y < k.y) this.loesen(k);
    const v = Math.hypot(b.vx, b.vy); if (b.getroffen) { b.vx *= .9985; if (Math.abs(b.va) > 0) b.va *= .985; }
    b.still = v < 34 && b.getroffen ? b.still + dt : v < 90 && b.getroffen ? Math.max(0, b.still - dt * .2) + dt * .35 : 0;
    if (b.x > 400 || b.x < -40 || b.still > .4 || b.t > 6) { this.ereig.push({ t: 'ballweg', b, x: b.x, y: b.y }); this.entferne(b); }
  }
  /** Ruhige Haufen einschlafen lassen (nur ganze zusammenhängende Gruppen) */
  schlafen(dt){
    const K = this.koerper, chef = new Map(), find = (b) => { while (chef.get(b) !== b) b = chef.get(b); return b; };
    const wach = K.filter((b) => b.wach && !b.fest && b.art !== 'ball'); if (!wach.length) return;
    for (const b of wach) { chef.set(b, b); if (b.vx * b.vx + b.vy * b.vy < 60 && Math.abs(b.va) < .12) b.ruhe += dt; else b.ruhe = 0; }
    for (const a of this.arb.values()) if (chef.has(a.a) && chef.has(a.b)) { const p = find(a.a), q = find(a.b); if (p !== q) chef.set(p, q); }
    const min = new Map(); for (const b of wach) { const w = find(b); min.set(w, Math.min(min.get(w) ?? 9, b.ruhe)); }
    const amBall = new Set(); for (const a of this.arb.values()) { if (a.a.art === 'ball') amBall.add(a.b); if (a.b.art === 'ball') amBall.add(a.a); }
    for (const b of wach) if (amBall.has(b)) min.set(find(b), 0);
    for (const b of wach) if (min.get(find(b)) > .35) { b.wach = false; b.vx = b.vy = b.va = 0; b.px = b.x; b.py = b.y; }
  }
}
