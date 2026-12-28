// ═══ Teig-Schleuder: Kapitel, von Hand gebaute Level und erzeugte Level ═══
// Bauplan-Sprache: „ding:x,höhe,…“ durch Leerzeichen getrennt. Höhe = Abstand der Unterkante vom Boden.
//   <mat>v:x,y,l   stehender Balken   <mat>q:x,y,l   liegender Balken   <mat>o:x,y,b,h  Klotz    (mat: h Holz, g Zuckerglas, b Blech, z Ziegel)
//   k:x,y  Brotkiste   s:x,y  Mehlsack   K:x,y / S:x,y  Kiste / Sack am Seil
//   m:x,y  Maus   M:x,y  Maus mit Topf   C:x,y  Chef-Maus
//   f:x,y / F:x,y  Kastenform / Brotkorb auf Regal   f+:x,y,a,per  Form auf Schiene   fw:x,y  auf Wippe   (y = Höhe des Bretts)
//   p:x,y,b  Regalbrett   w:x,y,b  Rollwagen   t:x,b,h  Stikkenwagen   H:x,y,b  hängendes Brett   T:x,y,b  Federkissen
//   L<:x,y / L>:x,y  Lüfter (Wind nach links / rechts)   L^:x  Boden-Lüfter     mit * dahinter: geht an und aus
const SCHL_KAPITEL = [
  { n: 'Backstube', kurz: 'Backstube' }, { n: 'Mehllager', kurz: 'Mehllager' }, { n: 'Kühlraum', kurz: 'Kühlraum' },
  { n: 'Ofenraum', kurz: 'Ofenraum' }, { n: 'Marktplatz', kurz: 'Marktplatz' }, { n: 'Dachboden', kurz: 'Dachboden' },
];
const SCHL_PRO_KAPITEL = 5;
// t = Teige der Reihe nach, par = gute Anzahl Teige (für 3 Sterne, sonst zwei weniger als da sind), h = Hinweis beim ersten Mal, chef = Haltbarkeit der Chef-Maus
const SCHL_LEVEL = [
  // ── Kapitel 1: Backstube ──
  { t: 'nnnnn', b: 'k:200,0 m:200,26 hv:268,0,46 hv:318,0,46 hq:293,46,72 m:293,55 f:210,120 F:305,170' },
  { t: 'nnnnn', b: 'hv:250,0,50 hv:300,0,50 hq:275,50,72 hv:256,59,46 hv:294,59,46 hq:275,105,60 m:275,0 m:275,59 k:275,114 f:185,95 F:300,205' },
  { t: 'knkn', h: 'k', b: 'ho:172,0,18,50 m:172,50 ho:222,0,18,80 m:222,80 ho:272,0,18,110 m:272,110 k:325,0 k:325,26 m:325,52 F:190,165 f:300,205' },
  { t: 'nknkn', b: 'hv:172,0,70 hv:204,0,70 hq:188,70,52 hv:296,0,70 hv:328,0,70 hq:312,70,52 hq:250,79,172 m:205,88 k:250,88 m:295,88 m:250,0 f+:250,190,26,4.4' },
  { t: 'nknk', chef: 6, h: 'chef', b: 'hv:250,0,64 hv:330,0,64 hq:290,64,100 C:290,0 hv:262,73,46 hv:318,73,46 hq:290,119,76 m:290,73 k:275,128 k:305,128 k:190,0 m:190,26 f:195,180' },
  // ── Kapitel 2: Mehllager (Säcke platzen, Roggenteig stampft) ──
  { t: 'nrnr', h: 'sack', b: 's:180,0 s:180,30 m:180,60 hv:226,0,60 hv:290,0,60 hq:258,60,84 m:258,0 s:243,69 s:273,69 m:258,99 k:330,0 m:330,26 F:310,170 f:190,165' },
  { t: 'rrnkn', h: 'r', b: 'zo:180,0,14,90 m:206,0 zo:232,0,14,90 m:258,0 zo:284,0,14,90 k:326,0 k:326,26 m:326,52 F:215,190' },
  { t: 'nrkr', b: 'hv:172,0,90 hv:202,0,90 hq:187,90,50 s:187,99 m:187,0 hv:240,0,60 hv:280,0,60 hq:260,60,60 s:260,69 m:260,0 k:325,0 k:325,26 s:325,52 m:325,82 f+:255,190,22,4' },
  { t: 'rnkrn', b: 'S:250,150 hv:222,0,60 hv:278,0,60 hq:250,60,76 m:250,0 m:250,69 k:180,0 M:180,26 zo:312,0,12,70 m:334,0 F:185,175 f:320,130' },
  { t: 'rnrkn', chef: 8, b: 's:235,0 s:265,0 s:295,0 hq:265,30,110 C:265,39 k:180,0 M:180,26 zo:334,0,14,120 m:334,120 f:190,170 F:290,190' },
  // ── Kapitel 3: Kühlraum (Zuckerglas splittert, Baguette bricht durch) ──
  { t: 'bnbn', h: 'b', b: 'hv:172,0,80 hv:184,0,80 hv:196,0,80 m:215,0 hv:236,0,80 hv:248,0,80 m:270,0 hq:211,80,100 m:211,89 gv:300,0,60 gv:336,0,60 gq:318,60,56 m:318,69 f:300,170' },
  { t: 'nbk', b: 'gv:200,0,60 gv:240,0,60 gq:220,60,60 gv:200,69,60 gv:240,69,60 gq:220,129,60 gv:205,138,44 gv:235,138,44 gq:220,182,50 m:220,0 m:220,69 m:220,138 hv:300,0,90 hv:330,0,90 bq:315,90,56 M:315,99 F:305,200' },
  { t: 'brkb', b: 'zo:172,0,12,90 bo:211,0,50,30 m:199,30 m:223,30 K:211,160 zo:250,0,12,60 bo:300,0,56,50 gv:277,50,60 gv:323,50,60 gq:300,110,60 M:300,50 m:300,119 f+:280,210,20,4.6' },
  { t: 'nkbr', b: 't:175,44,110 M:175,110 gv:235,0,70 gv:275,0,70 gv:315,0,70 gq:275,70,100 m:255,0 m:295,0 gv:250,79,50 gv:300,79,50 bq:275,129,72 m:275,79 m:275,138 F:215,215' },
  { t: 'bnbrk', chef: 9, b: 'gv:172,0,60 gv:208,0,60 gq:190,60,56 m:190,0 bo:240,0,12,60 bo:334,0,12,60 bq:287,60,110 C:287,0 gv:250,69,50 gv:287,69,50 gv:324,69,50 gq:287,119,92 m:268,69 m:306,69 gv:267,128,40 gv:307,128,40 gq:287,168,60 k:287,177 f:195,180' },
  // ── Kapitel 4: Ofenraum (Ziegel halten viel aus, Hefeteig sprengt) ──
  { t: 'hnn', h: 'h', b: 'zo:185,0,20,60 zo:275,0,20,60 bq:230,60,130 m:212,0 m:248,0 hv:200,69,40 hv:260,69,40 hq:230,109,80 m:230,69 k:215,118 k:245,118 m:230,144 k:325,0 m:325,26 f:315,150' },
  { t: 'hrnn', b: 'zv:180,0,90 zv:220,0,90 zq:200,90,60 m:200,0 s:200,99 m:200,129 hv:270,0,60 hv:330,0,60 hq:300,60,80 hv:280,69,60 hv:320,69,60 hq:300,129,60 M:300,69 m:300,0 s:300,138 F:255,215' },
  { t: 'nhbk', b: 'w:185,60,64 m:170,60 m:200,60 hv:290,0,110 hv:332,0,110 bq:311,110,62 s:311,119 m:311,149 k:270,0 fw:243,185,.2' },
  { t: 'rhnbh', b: 'zo:170,0,14,60 zo:222,0,14,60 m:196,0 hq:196,60,70 s:196,69 zo:270,0,16,110 zo:326,0,16,110 M:298,0 hq:298,110,80 m:282,119 m:314,119 S:298,170 f+:210,185,22,4.2' },
  { t: 'hrbhn', chef: 11, b: 'zo:232,0,16,70 zo:328,0,16,70 zq:280,70,116 C:280,0 hv:244,79,60 hv:316,79,60 hq:280,139,92 m:264,79 s:294,79 hv:262,148,40 hv:298,148,40 hq:280,188,56 m:280,148 zo:180,0,28,40 M:180,40 F:190,185' },
  // ── Kapitel 5: Marktplatz (Wind, Federkissen, die Brezel kommt zurück) ──
  { t: 'lnln', h: 'l', b: 'zo:210,0,18,150 k:242,0 m:242,26 k:270,0 k:270,26 m:270,52 hv:300,0,90 hv:336,0,90 hq:318,90,56 m:318,99 k:175,0 m:175,26 f:300,185' },
  { t: 'nlkln', h: 'wind', b: 'L<:345,265 hv:190,0,60 hv:234,0,60 hq:212,60,64 m:212,69 m:212,0 p:300,110,70 zo:272,110,10,50 m:296,110 hv:275,0,50 hv:325,0,50 hq:300,50,66 M:300,59 m:300,0 F:240,205' },
  { t: 'lbn', b: 'T:170,0,40 zo:212,0,16,140 k:245,0 k:245,26 m:245,52 gv:285,0,80 gv:335,0,80 gq:310,80,66 m:310,0 M:310,89 f:300,190' },
  { t: 'nlrbk', b: 'm:150,0 L^:200 hv:250,0,84 hv:294,0,84 hq:272,84,66 M:272,93 s:272,0 k:330,0 k:330,26 k:330,52 m:330,78 F+:265,205,28,4' },
  { t: 'lhnrk', chef: 12, b: 'L<*:345,235 k:180,0 k:180,26 k:180,52 m:180,78 zo:222,0,16,84 bo:334,0,12,84 bq:277,84,132 C:290,0 m:252,0 hv:250,93,46 hv:304,93,46 hq:277,139,74 m:277,93 M:277,148 f:200,195' },
  // ── Kapitel 6: Dachboden (alles gemischt, dazu Sauerteig) ──
  { t: 'nskbr', h: 's', b: 'hv:172,0,70 hv:206,0,70 hq:189,70,54 hv:174,79,50 hv:204,79,50 hq:189,129,50 m:189,0 M:189,79 k:189,138 gv:250,0,70 gv:290,0,70 gq:270,70,62 m:270,79 s:270,0 zo:328,0,20,90 m:328,90 F:285,200' },
  { t: 'hlbsr', b: 'H:198,200,58 m:198,200 zv:185,0,60 zv:235,0,60 zq:210,60,70 m:210,0 M:210,69 hv:290,0,110 hv:328,0,110 hq:309,110,60 M:309,119 s:309,0 s:309,30 m:309,60 f+:292,200,14,4' },
  { t: 'brlkh', b: 'T:180,0,40 K:232,150 gv:215,0,56 gv:250,0,56 bq:232,56,60 m:232,0 m:232,65 zo:270,0,14,110 k:322,0 s:322,26 m:322,56 fw:292,190,.22' },
  { t: 'rshk', b: 't:290,52,110 m:278,110 m:304,110 hv:180,0,50 hv:230,0,50 hq:205,50,70 hv:185,59,50 hv:225,59,50 hq:205,109,60 m:205,59 M:205,118 s:205,0 zo:252,0,12,90 L<:345,185 F:215,215' },
  { t: 'hrblks', chef: 12, b: 's:178,0 s:178,30 m:178,60 zo:214,0,16,70 zo:334,0,16,70 zq:274,70,140 C:274,0 M:240,0 hv:236,79,56 hv:312,79,56 bq:274,135,96 M:274,79 gv:250,144,40 gv:298,144,40 gq:274,184,66 m:274,144 k:274,193 f:200,170' },
];

const SCHL_MATK = { h: 'holz', g: 'glas', b: 'blech', z: 'ziegel' };
/** Bauplan-Text in eine Level-Beschreibung für schl_Welt umwandeln */
function schl_plan(d){
  const lv = { statik: [], formen: [], plattformen: [], hindernisse: [], luefter: [], kissen: [], bloecke: [], maeuse: [], teige: d.t.split(''), par: d.par || 2, chefHp: d.chef, hinweis: d.h };
  const B = SCHL_BODEN, bret = (cx, y, w, art) => { const p = { art, x: cx - w / 2, y: B - y, w }; lv.plattformen.push(p); return p; };
  const block = (mat, cx, y, w, h, extra) => lv.bloecke.push({ mat, x: cx, y: B - y - h / 2, w, h, ...extra });
  for (const tok of d.b.split(' ')) {
    const [art, rest] = tok.split(':'), a = rest.split(',').map(Number), m = SCHL_MATK[art[0]];
    if (m && /^.[vqo]$/.test(art)) { if (art[1] === 'v') block(m, a[0], a[1], 10, a[2]); else if (art[1] === 'q') block(m, a[0], a[1], a[2], 9); else block(m, a[0], a[1], a[2], a[3]); continue; }
    if (art === 'k' || art === 'K') block('kiste', a[0], a[1], 28, 26, art === 'K' ? { haengt: true } : {});
    else if (art === 's' || art === 'S') block('sack', a[0], a[1], 26, 30, art === 'S' ? { haengt: true } : {});
    else if (art === 'm' || art === 'M' || art === 'C') lv.maeuse.push({ art: art === 'M' ? 'topf' : art === 'C' ? 'chef' : 'maus', x: a[0], y: B - a[1] - (art === 'C' ? 22 : 11) });
    else if (art[0] === 'f' || art[0] === 'F') {
      const fa = art[0] === 'f' ? 'kasten' : 'korb', F2 = SCHL_FORM[fa], f = { art: fa, x: a[0], x0: a[0], y: B - a[1] - F2.h, w: F2.w, h: F2.h, voll: false, fuell: 0 };
      if (art[1] === 'w') { const cy = B - a[1] + 6; lv.plattformen.push({ art: 'wippe', x: a[0] - 48, y: cy - 28, w: 96, cx: a[0], cy, amp: a[2] || .25, per: 3.2, ph: 0, rutsch: 9, form: lv.formen.length, rot: 0, s: 0 }); }
      else if (art[1] === '+') { f.bahn = { a: a[2], per: a[3], ph: 0 }; bret(a[0], a[1], F2.w + 18 + a[2] * 2, 'schiene'); }
      else bret(a[0], a[1], F2.w + 18, a[1] < 78 ? 'wagen' : 'regal');
      lv.formen.push(f);
    }
    else if (art === 'p') bret(a[0], a[1], a[2], 'regal');
    else if (art === 'w') bret(a[0], a[1], a[2], 'wagen');
    else if (art === 't') lv.hindernisse.push({ art: 'stikken', x: a[0] - a[1] / 2, y: B - a[2], w: a[1] });
    else if (art === 'H') lv.hindernisse.push({ art: 'haenge', x: a[0] - a[2] / 2, y: B - a[1], w: a[2] });
    else if (art === 'T') lv.kissen.push({ x: a[0] - a[2] / 2, y: B - a[1] - 14, w: a[2], h: 14 });
    else if (art[0] === 'L') { const takt = art.includes('*'), per = 4; lv.luefter.push(art[1] === '^' ? { art: 'boden', x: a[0], hoch: 130, takt, per, ph: 0, s: 1 } : { art: 'seite', dir: art[1] === '<' ? -1 : 1, x: a[0], y: B - a[1], weite: 170, kraft: 470, takt, per, ph: 0, s: 1 }); }
  }
  // feste Teile für die Physik
  const S = (x, y, w, h, e) => lv.statik.push({ x, y, w, h, e });
  for (const p of lv.plattformen) { if (p.art === 'wippe') { S(p.cx - 3.5, p.cy + 6, 7, B - p.cy - 6); continue; } S(p.x, p.y, p.w, 10); if (p.art === 'wagen') { S(p.x + 4, p.y + 10, 5, B - p.y - 10); S(p.x + p.w - 9, p.y + 10, 5, B - p.y - 10); } }
  for (const o of lv.hindernisse) {
    if (o.art === 'stikken') { S(o.x, o.y, 6, B - o.y); S(o.x + o.w - 6, o.y, 6, B - o.y); for (let yy = o.y; yy < B - 30; yy += 36) S(o.x, yy, o.w, 5); }
    else { S(o.x, o.y, o.w, 9); }
  }
  for (const k of lv.kissen) S(k.x, k.y, k.w, k.h, 1.05);
  for (const l of lv.luefter) l.art === 'boden' ? S(l.x - 34, B - 24, 68, 24) : S(l.x - 9, l.y - 27, 18, 54);
  schl_dyn(lv, 0); return lv;
}

// ═══ Erzeugte Level ab 31: aus Säulen zusammengesetzt. Nur geprüfte Startwerte (stabil und sicher schaffbar, siehe SCHL_SAMEN). ═══
function schl_erzeuge(samen, chef){
  const R = schl_gen(samen * 7919 + 13), z = (a, b) => a + Math.floor(R() * (b - a + 1)), aus = (l) => l[Math.floor(R() * l.length)], b = [], hoehen = [];
  const mat = () => aus(['h', 'h', 'g', 'g', 'z']), kopf = (x, y) => { const q = R(); if (q < .5) b.push(`m:${x},${y}`); else if (q < .68) b.push(`M:${x},${y}`); else if (q < .85) { b.push(`s:${x},${y}`, `m:${x},${y + 30}`); return y + 52; } else { b.push(`k:${x},${y}`, `m:${x},${y + 26}`); return y + 48; } return y + 24; };
  const saeule = (x) => {
    const q = R();
    if (q < .5) { // Turm mit Stockwerken
      let y = 0; const n = z(1, 3), hw = z(18, 22), innen = z(0, n - 1); for (let i = 0; i < n; i++) { const m = i ? aus(['h', 'g']) : mat(), h = z(46, i ? 54 : 70); b.push(`${m}v:${x - hw},${y},${h}`, `${m}v:${x + hw},${y},${h}`, `${m === 'z' && R() < .5 ? 'b' : m}q:${x},${y + h},${hw * 2 + 16}`); if (i === innen) b.push(`${R() < .75 ? 'm' : 's'}:${x},${y}`); y += h + 9; } return kopf(x, y);
    }
    if (q < .68) { let y = 0; const n = z(1, 3); for (let i = 0; i < n; i++) { const k = R() < .6; b.push(`${k ? 'k' : 's'}:${x},${y}`); y += k ? 26 : 30; } b.push(`${R() < .7 ? 'm' : 'M'}:${x},${y}`); return y + 24; }
    if (q < .84) { const h = z(60, 130); b.push(`zo:${x},0,18,${h}`, `m:${x},${h}`); return h + 24; }
    const h = z(50, 90); b.push(`zo:${x - 21},0,12,${h}`, `zo:${x + 21},0,12,${h}`, `m:${x},0`); if (R() < .5) { b.push(`hq:${x},${h},62`); return kopf(x, h + 9); } return h;
  };
  if (chef) {
    const x = 286, m = aus(['z', 'b', 'h']); b.push(`${m}o:${x - 48},0,12,66`, `${m}o:${x + 48},0,12,66`, `${m === 'h' ? 'h' : 'b'}q:${x},66,112`, `C:${x},0`); const h = z(46, 56), g = aus(['h', 'g']); b.push(`${g}v:${x - 32},75,${h}`, `${g}v:${x + 32},75,${h}`, `${g}q:${x},${75 + h},80`, `m:${x - 12},75`, `${R() < .5 ? 's' : 'k'}:${x + 14},75`); const top = kopf(x, 84 + h); hoehen.push([x - 58, x + 58, top], [160, 215, saeule(187)]);
  } else for (const x of [187, 252, 318]) hoehen.push([x - 32, x + 32, saeule(x)]);
  // Backform dort, wo darunter Platz ist
  const art = aus(['f', 'F']), bew = R() < .35, br = bew ? 60 : 42; let platz = null;
  for (let v = 0; v < 40 && !platz; v++) { const x = z(150 + br, 352 - br), unter = Math.max(...hoehen.filter((h) => h[0] < x + br && h[1] > x - br).map((h) => h[2])), y = Math.max(unter + 22, z(130, 215)); if (y <= 222) platz = [x, y]; }
  if (!platz) return null; b.push(bew ? `${art}+:${platz[0]},${platz[1]},18,${z(38, 50) / 10}` : `${art}:${platz[0]},${platz[1]}`);
  if (!chef && R() < .25) b.push(`L<*:345,${z(245, 275)}`);
  return { t: Array.from({ length: 6 }, () => aus(['n', 'n', 'k', 'r', 'b', 'h', 'l'])).join(''), b: b.join(' '), chef: chef ? 12 : undefined };
}
/** [Startwert, Anzahl Teige] für Level 31 bis 90, mit einem Prüfprogramm gefunden: bis Level 50 bleibt ein Teig mehr als nötig, danach passt es genau. Nach Level 90 wieder von vorn */
const SCHL_SAMEN = [[1,4],[2,4],[3,4],[7,4],[4,5],[9,4],[10,5],[11,6],[13,4],[8,5],[14,4],[15,4],[17,4],[18,4],[12,4],[21,4],[23,4],[27,5],[29,4],[16,5],[31,4],[33,5],[34,4],[35,4],[20,4],[37,4],[38,4],[39,4],[42,4],[24,5],[43,4],[45,4],[46,4],[47,4],[28,4],[49,4],[50,4],[52,4],[53,5],[32,5],[54,4],[55,4],[57,5],[59,5],[36,5],[60,4],[63,5],[64,5],[66,4],[40,5],[67,4],[69,4],[70,5],[71,4],[44,6],[72,4],[73,4],[74,4],[75,5],[48,5]];
const schl_bauplaene = new Map();
/** Bauplan für ein Level */
function schl_bauplan(n){
  if (n <= SCHL_LEVEL.length) return SCHL_LEVEL[n - 1];
  const i = (n - SCHL_LEVEL.length - 1) % SCHL_SAMEN.length; if (!schl_bauplaene.has(i)) { const [s, t] = SCHL_SAMEN[i], d = schl_erzeuge(s, i % 5 === 4); d.t = d.t.slice(0, i < 20 ? t - 1 : t - 2); if (i % 2 && i % 5 !== 4) d.t = d.t.replace('n', 's'); // nicht bei der Chef-Maus, da wird es sonst zu knapp
    schl_bauplaene.set(i, d); }
  return schl_bauplaene.get(i);
}
