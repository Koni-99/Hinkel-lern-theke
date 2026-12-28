// ═══ Zum Abschalten: gemeinsame Grundlage (Leinwand, Schleife, Effekte, hochwertige Zeichnungen) ═══
// Logische Fläche 360 × 480, wird scharf auf die echte Größe skaliert.
const W = 360, H = 480;
const c = document.getElementById('c'), x = c.getContext('2d');
const feld = document.getElementById('feld'), hud = document.getElementById('hud'), ueber = document.getElementById('ueber');
let SKAL = 1;
// Version 299, Vollbild: Am Handy ist das Feld höher als 360 × 480. Das Spielfeld bleibt 0 bis H, darüber sind OBEN und darunter
// UNTEN Einheiten zusätzlich sichtbar (y von -OBEN bis H + UNTEN). Jedes Spiel malt dort mit rand() seine Welt weiter.
let OBEN = 0, UNTEN = 0, FELD_PX = 1;
/** Ganze sichtbare Fläche füllen (auch die Ränder oben und unten) */
const VOLL = () => x.fillRect(-12, -OBEN - 12, W + 24, H + OBEN + UNTEN + 24);
/** Schärfe: ruckelt es auf einem älteren Handy, wird das Bild etwas gröber und dafür flüssig (Version 299) */
let FEIN = 1; const bildZeit = { n: 0, summe: 0 };
function flussPruefen(ms){
  if (ms > 29 && ms < 38) bildZeit.dreissig = (bildZeit.dreissig || 0) + 1;
  if (ms > 200) return; bildZeit.n++; bildZeit.summe += ms; if (bildZeit.n < 90) return;
  const m = bildZeit.summe / bildZeit.n, gleichmaessig = (bildZeit.dreissig || 0) > 76; bildZeit.n = bildZeit.summe = bildZeit.dreissig = 0;
  if (m < 27 || gleichmaessig) return; // gleichmäßig 30 Bilder: das Handy spart Strom, es ruckelt nicht (Version 301)
  if (D3.an) { d3_langsamer(); return; } if (FEIN < .6 || c.width / feld.clientWidth < 1.05) return; FEIN = FEIN > .9 ? .75 : .55; groesse();
}
/** Breite Bildschirme (Tablet quer, Computer): links und rechts das Spielbild groß und verschwommen statt schwarz (Version 304) */
const umfeld = document.getElementById('umfeld'), umfeldX = umfeld.getContext('2d'); let umfeldN = 0;
function umfeldBild(q){ if (!document.body.classList.contains('breit') || !q.width || umfeldN++ % 8) return; umfeldX.globalAlpha = umfeldN < 9 ? 1 : .35; umfeldX.drawImage(q, 0, 0, umfeld.width, umfeld.height); }
function groesse(){ const breit = innerWidth > innerHeight * .8; if (breit !== document.body.classList.contains('breit')) { document.body.classList.toggle('breit', breit); umfeldN = 0; } const dpr = Math.min(2.5, devicePixelRatio || 1) * FEIN; c.width = Math.round(feld.clientWidth * dpr); c.height = Math.round(feld.clientHeight * dpr); SKAL = c.width / W;
  FELD_PX = Math.min(c.height, Math.round(H * SKAL)); const mehr = Math.max(0, c.height - FELD_PX) / SKAL; OBEN = mehr < 3 ? 0 : Math.round(mehr * .46); UNTEN = mehr < 3 ? 0 : mehr - OBEN;
  x.setTransform(SKAL, 0, 0, FELD_PX / H, 0, OBEN * SKAL); x.imageSmoothingQuality = 'high'; RAND_BILD = {}; d3_groesse();
  feld.style.setProperty('--oben', `${OBEN * feld.clientWidth / W}px`); feld.style.setProperty('--unten', `${UNTEN * feld.clientWidth / W}px`); }
/** Einmal gemaltes Bild für den Rand, y0 bis y1 (sichtbare Einheiten); wird bei neuer Größe neu gemalt */
let RAND_BILD = {}, GEBACKEN = false;
function randBild(key, y0, y1, malen){
  if (y1 - y0 < 1) return; let b = RAND_BILD[key];
  if (!b) { // einmal auf die echte Leinwand malen (dann gehen alle Zeichen-Hilfen) und ausschneiden
    const py = Math.max(0, Math.round((y0 + OBEN) * SKAL)), ph = Math.min(c.height, Math.ceil((y1 + OBEN) * SKAL)) - py;
    x.save(); x.resetTransform(); x.beginPath(); x.rect(0, py, c.width, ph); x.setTransform(SKAL, 0, 0, SKAL, 0, OBEN * SKAL); malen(y0, y1); ohneSchatten(); x.restore();
    b = document.createElement('canvas'); b.width = c.width; b.height = ph; b.getContext('2d').drawImage(c, 0, py, c.width, ph, 0, 0, c.width, ph); b.y0 = py / SKAL - OBEN; b.hh = ph / SKAL; RAND_BILD[key] = b;
  }
  x.drawImage(b, 0, b.y0, W, b.hh);
}

addEventListener('resize', groesse);
const ohneBewegung = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Farben der Bäckerei ──
const F = {
  gold: '#FFC72C', goldDunkel: '#C98A00', creme: '#FFF6E4', papier: '#FFFBF2', braun: '#4B2A14', ink: '#2B170A',
  kruste: '#B8742E', krusteDunkel: '#7A4418', krume: '#F4D9A6', roggen: '#6E3F1E', mehl: 'rgba(255,250,240,.85)',
  gruen: '#2F9A47', rot: '#D0402A', holz: '#B07A45', holzDunkel: '#7C5128', stahl: '#9AA6B2'
};

// ── Hilfen ──
const zufall = (a, b) => a + Math.random() * (b - a);
const ganz = (a, b) => Math.floor(zufall(a, b + 1));
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = { aus: (t) => 1 - Math.pow(1 - t, 3), ein: (t) => t * t * t, feder: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), huepf: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; } };
/** Weg mit runden Ecken */
function rr(px, py, w, h, r){ r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
function linear(x1, y1, x2, y2, stops){ const g = x.createLinearGradient(x1, y1, x2, y2); stops.forEach(([o, f]) => g.addColorStop(o, f)); return g; }
function radial(px, py, r0, r1, stops, ox, oy){ const g = x.createRadialGradient(ox ?? px, oy ?? py, r0, px, py, r1); stops.forEach(([o, f]) => g.addColorStop(o, f)); return g; }
/** Weicher Schatten für das nächste Füllen */
function schatten(blur, oy, farbe){ x.shadowColor = farbe || 'rgba(40,20,5,.35)'; x.shadowBlur = blur * SKAL; x.shadowOffsetY = (oy || 0) * SKAL; x.shadowOffsetX = 0; }
function ohneSchatten(){ x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }
/** Bodenschatten (Ellipse) */
function bodenSchatten(px, py, rx, ry, a){ x.fillStyle = radial(px, py, 0, rx, [[0, `rgba(40,20,5,${a ?? .35})`], [1, 'rgba(40,20,5,0)']]); x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
/** Text mit leichtem Schatten */
function text(t, px, py, { gr = 16, farbe = F.ink, art = '800', schrift = 'Plus Jakarta Sans', ausr = 'center', schat = true } = {}){
  x.font = `${art} ${gr}px "${schrift}", system-ui, sans-serif`; x.textAlign = ausr; x.textBaseline = 'middle';
  if (schat) { x.fillStyle = 'rgba(40,20,5,.25)'; x.fillText(t, px, py + 1.5); }
  x.fillStyle = farbe; x.fillText(t, px, py);
}
/** Holz mit Maserung */
function holz(px, py, w, h, r = 6, hell = F.holz, dunkel = F.holzDunkel){
  rr(px, py, w, h, r); x.fillStyle = linear(0, py, 0, py + h, [[0, hell], [1, dunkel]]); x.fill();
  x.save(); rr(px, py, w, h, r); x.clip(); x.strokeStyle = 'rgba(70,40,15,.18)'; x.lineWidth = 1;
  for (let i = 0; i < h / 5; i++) { const yy = py + 3 + i * 5; x.beginPath(); x.moveTo(px, yy); for (let k = 0; k <= w; k += 20) x.lineTo(px + k, yy + Math.sin((k + i * 37) * .05) * 1.5); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px, py, w, 2); x.restore();
}
/** Weiche Vignette über das ganze Bild */
function vignette(a = .28){ x.fillStyle = radial(W / 2, H / 2, H * .35, H * .8 + OBEN * .7, [[0, 'rgba(30,15,5,0)'], [1, `rgba(30,15,5,${a})`]]); VOLL(); }
/** Lichtkegel von oben (Backstuben-Lampe) */
function lampe(px, py, breite, a = .22){ x.fillStyle = linear(0, py, 0, py + 260, [[0, `rgba(255,236,180,${a})`], [1, 'rgba(255,236,180,0)']]); x.beginPath(); x.moveTo(px - 14, py); x.lineTo(px + 14, py); x.lineTo(px + breite, py + 260); x.lineTo(px - breite, py + 260); x.closePath(); x.fill(); }

// ── Brote, hochwertig gezeichnet ──
// art: 'laib' (dunkles rundes Roggenbrot), 'krusti' (helles ovales mit Schnitten), 'broetchen', 'brezel', 'baguette', 'stuten'
// opt.ton: 0 = roh/blass, 1 = perfekt, 2 = verbrannt; opt.rot: Drehung
function brot(art, cx, cy, w, h, opt = {}){
  const ton = opt.ton ?? 1;
  x.save(); x.translate(cx, cy); if (opt.rot) x.rotate(opt.rot);
  if (opt.schatten !== false) bodenSchatten(0, h * .48, w * .55, h * .16, .3);
  if (art === 'brezel') { brezelForm(w, ton); x.restore(); return; }
  const basis = ton === 0 ? ['#F7E6C4', '#E9CC97', '#D9B57A'] : ton === 2 ? ['#6B4A33', '#3A2516', '#1E130B']
    : art === 'laib' ? ['#A8693A', '#7A4418', '#4F2A10'] : art === 'baguette' ? ['#E6B064', '#C27F36', '#8E5520'] : art === 'stuten' ? ['#E9A85C', '#C2742E', '#8A4C1C'] : ['#E3AE68', '#BE7B37', '#8A5223'];
  // Grundform
  x.beginPath();
  if (art === 'baguette') rr(-w / 2, -h / 2, w, h, h / 2);
  else if (art === 'stuten') { rr(-w / 2, -h / 2 + h * .18, w, h * .82, 6); x.moveTo(-w / 2 + 3, -h / 2 + h * .25); x.quadraticCurveTo(0, -h / 2 - h * .15, w / 2 - 3, -h / 2 + h * .25); }
  else x.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  x.fillStyle = radial(0, h * .1, 2, Math.max(w, h) * .62, [[0, basis[0]], [.55, basis[1]], [1, basis[2]]], -w * .18, -h * .28);
  x.fill();
  x.save(); x.clip();
  // Lichtkante oben, dunkler Rand unten
  x.fillStyle = linear(0, -h / 2, 0, h / 2, [[0, 'rgba(255,240,200,.35)'], [.45, 'rgba(255,240,200,0)'], [1, 'rgba(40,15,0,.35)']]); x.fillRect(-w / 2, -h / 2 - 10, w, h + 20);
  // Einschnitte
  x.strokeStyle = ton === 2 ? 'rgba(10,5,0,.6)' : 'rgba(255,226,170,.85)'; x.lineCap = 'round';
  const schnitt = (x1, y1, x2, y2, br) => { x.lineWidth = br; x.strokeStyle = ton === 2 ? 'rgba(10,5,0,.6)' : 'rgba(120,60,20,.55)'; x.beginPath(); x.moveTo(x1, y1 + 1); x.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 3, x2, y2 + 1); x.stroke(); x.lineWidth = br * .5; x.strokeStyle = ton === 2 ? 'rgba(80,50,30,.5)' : 'rgba(255,226,170,.9)'; x.beginPath(); x.moveTo(x1, y1); x.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 3, x2, y2); x.stroke(); };
  if (art === 'krusti' || art === 'baguette') { const n = art === 'baguette' ? 4 : 3; for (let i = 0; i < n; i++) { const px = -w / 2 + w * (i + .7) / (n + .4); schnitt(px - w * .07, h * .22, px + w * .07, -h * .22, Math.max(2.2, h * .14)); } }
  if (art === 'broetchen') schnitt(-w * .26, h * .02, w * .26, -h * .02, Math.max(2, h * .16));
  if (art === 'stuten') { x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(-w / 2, -h * .2, w, 3); }
  if (art === 'laib') { // Mehl und Rissmuster
    x.fillStyle = ton === 2 ? 'rgba(200,190,180,.15)' : F.mehl; for (let i = 0; i < 26; i++) { const a = i * 2.39, r = Math.sqrt(i / 26) * w * .42; x.globalAlpha = .55; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r * h / w - h * .05, 1.2 + (i % 3) * .6, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.strokeStyle = 'rgba(40,15,0,.45)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-w * .28, -h * .12); x.lineTo(w * .3, h * .12); x.moveTo(-w * .28, h * .12); x.lineTo(w * .3, -h * .12); x.stroke();
  }
  if (opt.mohn) { x.fillStyle = '#2B2B33'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(zufallFest(i) * w - w / 2, zufallFest(i + 50) * h * .6 - h * .4, .9, 0, 7); x.fill(); } }
  // Glanzpunkt
  x.fillStyle = radial(-w * .2, -h * .25, 0, w * .3, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-w / 2, -h / 2, w, h);
  x.restore();
  if (ton === 2) { x.fillStyle = 'rgba(80,80,80,.35)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(-w * .2 + i * w * .2, -h * .7 - i * 4, 4 + i * 2, 0, 7); x.fill(); } }
  x.restore();
}
const zufallFest = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
function brezelForm(w, ton){
  const s = w / 60;
  x.save(); x.scale(s, s);
  const farbe = ton === 0 ? ['#F3DDB0', '#D9B57A'] : ton === 2 ? ['#3A2516', '#120A05'] : ['#B96A2A', '#5E2E0E'];
  const pfad = () => { x.beginPath(); x.moveTo(-14, 16); x.bezierCurveTo(-34, 6, -30, -22, -10, -20); x.bezierCurveTo(4, -18, 6, -2, 0, 6); x.bezierCurveTo(-6, -2, -4, -18, 10, -20); x.bezierCurveTo(30, -22, 34, 6, 14, 16); x.moveTo(-10, 2); x.lineTo(12, 18); x.moveTo(10, 2); x.lineTo(-12, 18); };
  x.lineCap = 'round'; x.lineJoin = 'round';
  pfad(); x.strokeStyle = farbe[1]; x.lineWidth = 11; x.stroke();
  pfad(); x.strokeStyle = farbe[0]; x.lineWidth = 8; x.stroke();
  pfad(); x.strokeStyle = 'rgba(255,230,190,.45)'; x.lineWidth = 2.4; x.translate(-1, -2); x.stroke();
  if (ton !== 2) { x.fillStyle = '#FFFFFF'; [[-22, -6], [-14, -16], [16, -14], [22, -2], [0, 2], [-4, 14], [6, 12], [-26, 4]].forEach(([a, b]) => { x.fillRect(a, b, 2.2, 2.2); }); }
  x.restore();
}

// ── Teigi (echte Grafik aus der App) ──
let TEIGI_BILD = new Image(); let teigiBereit = false;
TEIGI_BILD.onload = () => { teigiBereit = true; }; TEIGI_BILD.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TEIGI_SVG);
/** Teigi zeichnen: Mitte unten bei (px, py), Größe in px. squash > 1 = breit gedrückt, rot = Drehung */
function teigi(px, py, groesse = 64, { squash = 1, rot = 0, blink = false } = {}){
  bodenSchatten(px, py, groesse * .32 * squash, groesse * .07, .35);
  if (!teigiBereit) { rr(px - groesse * .25, py - groesse * .8, groesse * .5, groesse * .7, 10); x.fillStyle = '#FFF3DC'; x.fill(); return; }
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(squash, 1 / squash);
  const G = groesse * TEIGI_SKALA; x.drawImage(TEIGI_BILD, -G / 2, -G * .93, G, G);
  x.restore();
}

// ── Effekte: Teilchen, schwebender Text, Wackeln, Blitz ──
const FX = { teile: [], texte: [], wackel: 0, blitz: 0, blitzFarbe: '255,255,255' };
function teilchen(px, py, { n = 14, farben = ['#FFC72C', '#FFF1B8', '#E0A526'], tempo = 160, groesse = [2, 5], schwer = 500, leben = [.5, 1], form = 'kreis', oben = 0 } = {}){
  if (ohneBewegung) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = tempo * zufall(.3, 1); FX.teile.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - oben, g: schwer, r: zufall(groesse[0], groesse[1]), f: farben[i % farben.length], t: 0, l: zufall(leben[0], leben[1]), rot: Math.random() * 6, vr: zufall(-8, 8), form }); }
}
function mehlWolke(px, py, n = 10){ teilchen(px, py, { n, farben: ['rgba(255,250,240,.9)', 'rgba(255,245,225,.7)'], tempo: 60, groesse: [4, 10], schwer: -30, leben: [.5, 1.1] }); }
function schwebText(t, px, py, farbe = F.gruen, gr = 20){
  if (laeuft && gr >= 20) { if (farbe === F.rot) teigiMimik('schreck', 1); else if (farbe === F.gruen || farbe === '#B07A00' || farbe === '#B8860B') teigiMimik('jubel', .9); }
  gr *= (spiel && spiel.textKlein) || 1;
  // nicht aufeinander: neuer Text rückt über (oder unter) frische Texte in der Nähe (Version 299)
  const breit = (q, g) => q.length * g * .29, hoch = (s) => s.y - ease.aus(s.z) * 40, frei = (y) => !FX.texte.some((s) => s.z < .6 && Math.abs(s.x - px) < breit(s.t, s.gr) + breit(t, gr) && Math.abs(hoch(s) - y) < (s.gr + gr) * .56);
  if (!frei(py)) for (let d = 8; d <= 130; d += 8) { if (py - d > 60 && frei(py - d)) { py -= d; break; } if (py + d < 400 && frei(py + d)) { py += d; break; } }
  if (FX.texte.length > 6) FX.texte.shift();
  FX.texte.push({ t, x: px, y: py, f: farbe, gr, z: 0 }); }
function wackeln(m = 6){ if (laeuft && m >= 6) teigiMimik('schreck', 1.1); if (!ohneBewegung) FX.wackel = Math.max(FX.wackel, m); }
function blitz(a = .5, farbe = '255,255,255'){ FX.blitz = a; FX.blitzFarbe = farbe; }
function fxTick(dt){ teigiMimikTick(dt);
  for (const p of FX.teile) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  FX.teile = FX.teile.filter((p) => p.t < p.l);
  for (const s of FX.texte) s.z += dt; FX.texte = FX.texte.filter((s) => s.z < 1);
  FX.wackel = Math.max(0, FX.wackel - dt * 30); FX.blitz = Math.max(0, FX.blitz - dt * 2.5);
}
function fxMalen(){
  for (const p of FX.teile) { const a = 1 - p.t / p.l; x.globalAlpha = a; x.fillStyle = p.f; if (p.form === 'stern') { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * .45 : p.r; x.lineTo(Math.cos(i * Math.PI / 5) * r, Math.sin(i * Math.PI / 5) * r); } x.fill(); x.restore(); } else if (p.form === 'krume') { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); x.restore(); } else { x.beginPath(); x.arc(p.x, p.y, p.r * (.5 + a * .5), 0, 7); x.fill(); } }
  x.globalAlpha = 1;
  for (const s of FX.texte) { const t = s.z, sk = t < .15 ? ease.feder(t / .15) : 1; x.save(); x.globalAlpha = t > .7 ? (1 - t) / .3 : 1; x.translate(s.x, s.y - ease.aus(t) * 40); x.scale(sk, sk); x.font = `800 ${s.gr}px "Plus Jakarta Sans", system-ui, sans-serif`; /* nie über den Rand */ const hb = x.measureText(s.t).width / 2 + 6; if (hb < W / 2) x.translate((Math.min(W - hb, Math.max(hb, s.x)) - s.x) / Math.max(.1, sk), 0); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = 'rgba(255,251,242,.95)'; x.strokeText(s.t, 0, 0); x.fillStyle = s.f; x.fillText(s.t, 0, 0); x.restore(); }
  if (FX.blitz > 0) { x.fillStyle = `rgba(${FX.blitzFarbe},${FX.blitz})`; VOLL(); }
}

// ── Leichte Fragen (in der App: zufällig aus den leichten Quizfragen) ──
let FRAGEN = [
  ['Woraus ist ein Roggenbrot hauptsächlich?', ['Roggenmehl', 'Reismehl', 'Maisgrieß'], 0],
  ['Was gibt der Laugenbrezel ihre braune Farbe?', ['Natronlauge', 'Kakao', 'Zuckercouleur'], 0],
  ['Welche Schuhe trägt man im Verkauf?', ['Feste, geschlossene Schuhe', 'Sandalen', 'Hausschuhe'], 0],
  ['Was macht man vor dem Anfassen von Backwaren?', ['Hände waschen oder Handschuhe nehmen', 'Nichts', 'Kurz pusten'], 0],
  ['Dinkel ist verwandt mit ...', ['Weizen', 'Kartoffel', 'Reis'], 0],
  ['Was enthält ein veganes Gebäck nicht?', ['Tierische Zutaten', 'Mehl', 'Wasser'], 0],
  ['Was muss man Kunden mit Allergie sagen können?', ['Welche Allergene drin sind', 'Wer das Brot gebacken hat', 'Den Einkaufspreis'], 0],
  ['Welche Zutat lässt Hefeteig aufgehen?', ['Hefe', 'Salz', 'Puderzucker'], 0],
  ['Wie gibt man Rückgeld am besten?', ['Laut mitzählen', 'Auf den Tresen legen, ohne zu zählen', 'Gar nicht nachzählen'], 0],
  ['Wo werden Mehl und Zutaten gelagert?', ['Trocken und verschlossen', 'Offen am Fenster', 'Neben dem Müll'], 0],
];
let frageOffen = false;
// ── Version 290: Powerup-Karten für alle Spiele (wie im Backstuben-Chaos) ──
// karten(liste, titel, cb): liste = [{ k, n, z: [Zeile1, Zeile2], sym: () => malt Symbol um (0, 0), stufe }]. Das Spiel steht still, bis gewählt ist.
let kartenOffen = null;
function karten(liste, titel, cb){ if (!liste || !liste.length) return false; kartenOffen = { liste: liste.slice(0, 3), titel: titel || 'Powerup für die Runde', t: 0, gew: null, gt: 0, cb }; brumm(20); return true; }
function kartenRect(j){ const n = kartenOffen.liste.length, w = 106, gap = 8, x0 = (W - (n * w + (n - 1) * gap)) / 2; return { x: x0 + j * (w + gap), y: 176, w, h: 168 }; }
function kartenTippen(j){ const k = kartenOffen; if (!k || k.gew || k.t < .45 || !k.liste[j]) return; k.gew = k.liste[j]; k.gt = 0; brumm(25); const r = kartenRect(j); teilchen(r.x + r.w / 2, r.y + 60, { n: 26, form: 'stern', tempo: 200 }); }
function kartenTick(dt){ const k = kartenOffen; if (!k) return; k.t += dt; if (k.gew) { k.gt += dt; if (k.gt > .8) { kartenOffen = null; k.cb && k.cb(k.gew.k); } } }
/** Wählbare Karten aus einer Liste: nicht schon voll, gemischt, höchstens 3 */
function kartenAuswahl(defs, verb, erlaubt = () => true){
  const m = Object.keys(defs).filter((k) => (verb[k] || 0) < (defs[k].max || 1) && erlaubt(k));
  for (let i = m.length - 1; i > 0; i--) { const j = ganz(0, i); [m[i], m[j]] = [m[j], m[i]]; }
  return m.slice(0, 3).map((k) => ({ k, n: defs[k].n, z: defs[k].z, sym: defs[k].sym, stufe: (verb[k] || 0) + 1, max: defs[k].max || 1 }));
}
function kartenMalen(zeit){
  const K = kartenOffen; if (!K) return;
  const a = Math.min(1, K.t * 4);
  x.save(); x.fillStyle = `rgba(30,15,5,${.6 * a})`; VOLL();
  x.globalAlpha = a; text(K.titel, W / 2, 128, { gr: 22, farbe: '#FFE08A', schrift: 'Fraunces' }); text('Wähle eine Karte, sie gilt bis zum Ende', W / 2, 152, { gr: 11.5, farbe: '#F5E6C8', art: '700' }); x.globalAlpha = 1;
  K.liste.forEach((d, j) => {
    const r = kartenRect(j), t = klemm((K.t - j * .12) * 3, 0, 1), s = ease.feder(t), gew = K.gew === d, weg = K.gew && !gew;
    x.save(); x.translate(r.x + r.w / 2, r.y + r.h / 2 + (1 - t) * 60 - (gew ? Math.min(1, K.gt * 3) * 10 : 0)); x.scale(s * (gew ? 1.06 : 1), s * (gew ? 1.06 : 1)); x.globalAlpha = weg ? .35 : t;
    bodenSchatten(0, r.h / 2 + 4, r.w * .5, 8, .5);
    rr(-r.w / 2, -r.h / 2, r.w, r.h, 16); x.fillStyle = linear(0, -r.h / 2, 0, r.h / 2, [[0, '#FFFBF2'], [1, '#FFE7B8']]); x.fill();
    x.strokeStyle = gew ? '#3DAA55' : '#E0B54A'; x.lineWidth = gew ? 4 : 2; x.stroke();
    rr(-r.w / 2 + 8, -r.h / 2 + 8, r.w - 16, 66, 11); x.fillStyle = radial(0, -r.h / 2 + 38, 4, 50, [[0, '#6A4426'], [1, '#3A2010']]); x.fill();
    const gl = .5 + .5 * Math.sin(zeit * 3 + j); x.fillStyle = `rgba(255,210,100,${.15 + gl * .15})`; x.beginPath(); x.arc(0, -r.h / 2 + 41, 26, 0, 7); x.fill();
    if (d.sym) { x.save(); x.translate(0, -r.h / 2 + 41); x.lineCap = 'round'; x.lineJoin = 'round'; d.sym(); x.restore(); }
    text(d.n, 0, -r.h / 2 + 92, { gr: d.n.length > 14 ? 11.5 : 13, farbe: F.braun, schat: false });
    (d.z || []).forEach((z, i) => text(z, 0, -r.h / 2 + 116 + i * 15, { gr: 10.5, farbe: '#6B5640', art: '700', schat: false }));
    if (d.max > 1) text(`Stufe ${d.stufe} von ${d.max}`, 0, r.h / 2 - 14, { gr: 9.5, farbe: '#A8740A', art: '700', schat: false });
    if (gew) { x.fillStyle = '#3DAA55'; x.beginPath(); x.arc(r.w / 2 - 12, -r.h / 2 + 12, 11, 0, 7); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(r.w / 2 - 17, -r.h / 2 + 12); x.lineTo(r.w / 2 - 13, -r.h / 2 + 16); x.lineTo(r.w / 2 - 7, -r.h / 2 + 8); x.stroke(); }
    x.restore();
  });
  x.restore();
}
/** Kleine runde Symbole der gewählten Karten unten rechts (y: Mitte der Reihe) */
function kartenLeiste(defs, verb, y = 463){
  Object.keys(defs).filter((k) => verb && verb[k]).forEach((k, i) => { const bx = W - 22 - i * 28, by = y; x.save(); x.fillStyle = 'rgba(43,23,10,.78)'; x.beginPath(); x.arc(bx, by, 12, 0, 7); x.fill(); x.translate(bx, by); x.scale(.46, .46); x.lineCap = 'round'; x.lineJoin = 'round'; defs[k].sym && defs[k].sym(); x.restore(); if (verb[k] > 1) { x.fillStyle = '#FFC72C'; x.beginPath(); x.arc(bx + 9, by - 9, 6, 0, 7); x.fill(); text(String(verb[k]), bx + 9, by - 8.5, { gr: 8.5, farbe: F.braun, schat: false }); } });
}
/** Einfache Symbole für Karten (Mitte 0, 0, etwa 36 px) */
const SYM = {
  herz: () => { x.fillStyle = '#E0452E'; x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-20, 0, -14, -16, 0, -6); x.bezierCurveTo(14, -16, 20, 0, 0, 14); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-7, -6, 4, 2.4, -.6, 0, 7); x.fill(); },
  stern: () => { x.fillStyle = '#FFC72C'; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16; x.lineTo(Math.cos(k * Math.PI / 5 - Math.PI / 2) * r, Math.sin(k * Math.PI / 5 - Math.PI / 2) * r); } x.closePath(); x.fill(); x.strokeStyle = '#A8740A'; x.lineWidth = 1.5; x.stroke(); },
  uhr: () => { x.fillStyle = '#FFF6E4'; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill(); x.strokeStyle = '#BFE0F2'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#4B2A14'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -9); x.moveTo(0, 0); x.lineTo(7, 4); x.stroke(); },
  magnet: () => { x.strokeStyle = '#E0452E'; x.lineWidth = 7; x.beginPath(); x.arc(0, -2, 10, Math.PI, 0); x.stroke(); x.fillStyle = '#E8EDF2'; x.fillRect(-13.5, -3, 7, 11); x.fillRect(6.5, -3, 7, 11); },
  schild: () => { x.fillStyle = '#58B4FF'; x.beginPath(); x.moveTo(0, -16); x.lineTo(13, -10); x.lineTo(11, 6); x.lineTo(0, 16); x.lineTo(-11, 6); x.lineTo(-13, -10); x.closePath(); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2; x.stroke(); },
  pfeil: () => { x.fillStyle = '#3DAA55'; x.beginPath(); x.moveTo(0, -16); x.lineTo(13, -2); x.lineTo(5, -2); x.lineTo(5, 14); x.lineTo(-5, 14); x.lineTo(-5, -2); x.lineTo(-13, -2); x.closePath(); x.fill(); },
  plus: () => { x.fillStyle = '#3DAA55'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -7); x.lineTo(0, 7); x.moveTo(-7, 0); x.lineTo(7, 0); x.stroke(); },
  blitz: () => { x.fillStyle = '#FFC72C'; x.beginPath(); x.moveTo(4, -17); x.lineTo(-10, 2); x.lineTo(-1, 2); x.lineTo(-5, 17); x.lineTo(10, -4); x.lineTo(1, -4); x.closePath(); x.fill(); x.strokeStyle = '#A8740A'; x.lineWidth = 1.2; x.stroke(); },
  ziel: () => { for (const [r, f] of [[15, '#E0452E'], [10, '#FFFFFF'], [5, '#E0452E']]) { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); } },
  netz: () => { x.strokeStyle = '#E8DCC6'; x.lineWidth = 2; x.beginPath(); x.moveTo(-16, -6); x.quadraticCurveTo(0, 16, 16, -6); x.stroke(); for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 6, -6); x.lineTo(i * 4, 6 - Math.abs(i) * 2); x.stroke(); } x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(0, 10, 12, 0); x.stroke(); },
  kiste: () => { x.fillStyle = '#C27F36'; rr(-14, -8, 28, 20, 3); x.fill(); x.strokeStyle = '#7A4418'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#F4D9A6'; x.beginPath(); x.ellipse(-5, -9, 7, 4, -.2, 0, 7); x.ellipse(6, -10, 6, 4, .3, 0, 7); x.fill(); },
  wolke: () => { x.fillStyle = '#BFE0F2'; x.beginPath(); x.arc(-7, 2, 8, 0, 7); x.arc(3, -3, 10, 0, 7); x.arc(10, 4, 7, 0, 7); x.fill(); x.strokeStyle = '#E0452E'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(-14, -12); x.lineTo(14, 14); x.stroke(); },
  korn: () => { x.save(); x.rotate(.45); x.fillStyle = linear(-5, -9, 5, 9, [[0, '#F7C64A'], [1, '#B9800E']]); x.beginPath(); x.ellipse(0, 0, 7, 12, 0, 0, 7); x.fill(); x.restore(); },
  welle: () => { x.strokeStyle = '#58B4FF'; x.lineWidth = 3; for (const yy of [-6, 4]) { x.beginPath(); x.moveTo(-15, yy); x.bezierCurveTo(-8, yy - 6, -2, yy + 6, 5, yy); x.bezierCurveTo(9, yy - 4, 13, yy - 3, 15, yy); x.stroke(); } },
  breit: () => { x.fillStyle = '#E3AE68'; rr(-14, -5, 28, 12, 6); x.fill(); x.strokeStyle = '#3DAA55'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-16, -12); x.lineTo(-10, -12); x.moveTo(-16, -12); x.lineTo(-13, -15); x.moveTo(-16, -12); x.lineTo(-13, -9); x.moveTo(16, -12); x.lineTo(10, -12); x.moveTo(16, -12); x.lineTo(13, -15); x.moveTo(16, -12); x.lineTo(13, -9); x.stroke(); },
};
/** Text von außen (Namen, Fragen) nie als Seiten-Code einsetzen (Version 301) */
const sicher = (t) => String(t ?? '').replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
function frage(cb){
  if (rundeGemuetlich) return; // Feierabend: keine Wissensfragen (Version 307)
  frageOffen = true;
  const [q, opts, ok] = FRAGEN[Math.floor(Math.random() * FRAGEN.length)];
  const reihe = opts.map((t, i) => ({ t, ok: i === ok })).sort(() => Math.random() - .5);
  const d = document.createElement('div'); d.className = 'frage';
  d.innerHTML = `<div class="frage-kopf"><span class="frage-marke">Bonus-Frage</span><span class="frage-hinweis">richtig = Extra-Punkte</span></div><p>${sicher(q)}</p>` + reihe.map((o, i) => `<button class="opt" data-i="${i}">${sicher(o.t)}</button>`).join('') + '<button class="weg">Überspringen und weiterspielen</button>';
  feld.appendChild(d);
  const fertig = (r) => { d.classList.add('raus'); setTimeout(() => { d.remove(); frageOffen = false; cb(r); }, 220); };
  d.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
    const o = reihe[Number(b.dataset.i)];
    d.querySelectorAll('.opt').forEach((bb, i) => { bb.disabled = true; if (reihe[i].ok) bb.classList.add('ok'); });
    if (!o.ok) b.classList.add('nein');
    setTimeout(() => fertig(o.ok), 750);
  }));
  d.querySelector('.weg').addEventListener('click', () => fertig(false));
}

// ── Rekord ──
// Je Person gemerkt (Version 301), damit auf einem gemeinsamen Gerät jeder seinen eigenen Rekord sieht
const meinSchl = (k) => 'lt_abschalten_' + k + (typeof WER === 'string' && WER ? '_' + WER : '');
const rekordLesen = (k) => { try { return Number(localStorage.getItem(meinSchl(k))) || 0; } catch { return 0; } };
const rekordSetzen = (k, v) => { try { if (v > rekordLesen(k)) localStorage.setItem(meinSchl(k), String(v)); } catch {} };

// ── Version 267: Vibration, Gemütlich-Modus, Pause, Kollegen-Ziel, Medaillen, Teigi mit Laden-Sachen ──
/** Kurz brummen (Handy), z. B. brumm(25) bei Treffer, brumm(70) bei Fehler. Nicht bei „weniger Bewegung“. */
function brumm(ms = 30){ try { if (!ohneBewegung && navigator.vibrate) navigator.vibrate(ms); } catch {} }
/** Gemütlich: langsamer, ohne Zeitdruck (jedes Spiel liest GEMUETLICH in start/tick). Zählt nicht für Rekord und Bestenliste. */
let GEMUETLICH = (() => { try { return localStorage.getItem('lt_abschalten_gemuetlich') === '1'; } catch { return false; } })();
let rundeGemuetlich = false;
/** Meister (Version 307): deutlich schwerer, mit eigenem Rekord nur auf diesem Gerät. Jedes Spiel liest MEISTER in start(). */
let MEISTER = (() => { try { return !GEMUETLICH && localStorage.getItem('lt_abschalten_meister') === '1'; } catch { return false; } })();
let rundeMeister = false;
const MODI = { feierabend: ['Feierabend', 'Ruhig, ohne Fragen. Zählt nicht für den Rekord.'], normal: ['Normal', 'Zählt für Rekord, Medaillen und Bestenliste.'], meister: ['Meister', 'Viel schwerer, mit eigenem Meister-Rekord.'] };
const modusJetzt = () => GEMUETLICH ? 'feierabend' : MEISTER ? 'meister' : 'normal';
function modusSetzen(m){ GEMUETLICH = m === 'feierabend'; MEISTER = m === 'meister'; try { localStorage.setItem('lt_abschalten_gemuetlich', GEMUETLICH ? '1' : '0'); localStorage.setItem('lt_abschalten_meister', MEISTER ? '1' : '0'); } catch {} }
const modusHtml = () => `<div class="modus"><div role="group" aria-label="Spielart">${Object.keys(MODI).map((k) => `<button type="button" data-m="${k}" aria-pressed="${k === modusJetzt()}">${MODI[k][0]}</button>`).join('')}</div><small>${modusText()}</small></div>`;
const modusText = () => { const r = MEISTER ? rekordLesen('meister_' + spiel.key) : 0; return ((GEMUETLICH && spiel.dauerText && spiel.dauerText()) || (MEISTER && spiel.meisterText) || MODI[modusJetzt()][1]) + (r ? ` Bisher ${r.toLocaleString('de-DE')}.` : ''); };
/** Kollegen-Rekorde je Spiel (von der App): { lauf: [{ name, punkte }], … }, ohne mich selbst */
let ZIELE = {};
/** Medaillen-Grenzen je Spiel [Bronze, Silber, Gold]; Standard aus dem Spiel (spiel.medaillen), die App darf überschreiben */
let MEDAILLEN = {};
const medaillenVon = (k) => MEDAILLEN[k] || (SPIELE[k] && SPIELE[k].medaillen) || null;
const MEDAILLE_NAME = ['', 'Bronze', 'Silber', 'Gold'], MEDAILLE_FARBE = ['', '#C07A3A', '#9FA7B2', '#E0A526'];
function medailleFuer(k, p){ const m = medaillenVon(k); if (!m) return 0; return p >= m[2] ? 3 : p >= m[1] ? 2 : p >= m[0] ? 1 : 0; }
function medailleSvg(stufe, gr = 26){ const f = MEDAILLE_FARBE[stufe] || '#CBBBA4'; return `<svg viewBox="0 0 24 24" width="${gr}" height="${gr}" aria-hidden="true"><path d="M7 2h4l1 5-3 1zM17 2h-4l-1 5 3 1z" fill="#C0392B"/><circle cx="12" cy="15" r="7" fill="${f}" stroke="rgba(60,30,5,.45)" stroke-width="1.2"/><circle cx="12" cy="15" r="4.6" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.2"/><path d="M10 12.5a3 3 0 0 1 4-0.4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".8"/></svg>`; }
/** Teigi mit Hut und Glas aus dem Laden (die App schickt die passende Grafik) */
/** skala: wie viel größer die Bildfläche der neuen Grafik ist (Platz für Hüte über dem Deckel) */
let TEIGI_SKALA = 1;
/** Version 313: Gesichter (Jubel, Schreck) und Kostüm, beides kommt von der App */
const TEIGI_MIMIK = { normal: null, jubel: null, schreck: null }; let teigiMimikT = 0, KOSTUEM = '', KOSTUEM_TEXT = '';
function teigiMimik(n, sek = .9){ if (!TEIGI_MIMIK[n] || !TEIGI_MIMIK.normal || (n === 'jubel' && teigiMimikT > 0 && TEIGI_BILD === TEIGI_MIMIK.schreck)) return; TEIGI_BILD = TEIGI_MIMIK[n]; teigiMimikT = sek; }
function teigiMimikTick(dt){ if (teigiMimikT > 0 && (teigiMimikT -= dt) <= 0) TEIGI_BILD = TEIGI_MIMIK.normal; }
function teigiHolen(d){
  if (d.teigiSvg) setTeigiSvg(d.teigiSvg, d.teigiSkala); if (typeof d.kostuem === 'string') { KOSTUEM = d.kostuem; KOSTUEM_TEXT = String(d.kostuemText || ''); }
  for (const [n, s] of [['jubel', d.teigiJubel], ['schreck', d.teigiSchreck]]) if (s && typeof s === 'string' && s.length < 60000) { const b = new Image(); b.onload = () => { TEIGI_MIMIK[n] = b; }; b.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
}
function setTeigiSvg(svg, skala = 1){ if (!svg || typeof svg !== 'string' || svg.length > 60000) return; const b = new Image(); b.onload = () => { TEIGI_BILD = TEIGI_MIMIK.normal = b; teigiMimikT = 0; teigiBereit = true; TEIGI_SKALA = klemm(Number(skala) || 1, 1, 1.6); }; b.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

// Kollegen-Ziel während der Runde: nächster Kollege über mir, beim Überholen eine Meldung
let zielStand = { schon: new Set() };
function naechstesZiel(p){ return (ZIELE[spiel.key] || []).filter((z) => z.punkte > p).sort((a, b) => a.punkte - b.punkte)[0] || null; }
function zielTick(p){
  if (rundeGemuetlich || rundeMeister) return;
  for (const z of ZIELE[spiel.key] || []) {
    if (p > z.punkte && z.punkte > 0 && !zielStand.schon.has(z.name) && zielStand.start <= z.punkte) {
      zielStand.schon.add(z.name);
      schwebText(`${z.name} überholt!`, W / 2, 110, '#B8860B', 20); teilchen(W / 2, 110, { n: 22, form: 'stern', farben: ['#FFC72C', '#FFF1B8', '#FFFFFF'], tempo: 200 }); brumm(40);
    }
  }
}
let zielSicht = { name: '', ab: 0 };
function zielMalen(){
  if (!laeuft || rundeGemuetlich || rundeMeister || !spiel.aktuellePunkte || spiel.banner > 0) return;
  const p = spiel.aktuellePunkte(), z = naechstesZiel(p); if (!z) return;
  // Version 304: nur kurz zeigen, und wieder, wenn es knapp wird
  if (zielSicht.name !== z.name || spielZeit < zielSicht.ab) zielSicht = { name: z.name, ab: spielZeit }; const da = spielZeit - zielSicht.ab, sicht = p > z.punkte * .85 ? 1 : klemm((4 - da) * 2, 0, 1); if (!sicht) return;
  const t = `Als Nächstes: ${z.name} ${z.punkte.toLocaleString('de-DE')}`;
  x.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif'; const w = x.measureText(t).width + 18;
  const zy = spiel.zielY || 46; x.globalAlpha = .9 * sicht; rr(W / 2 - w / 2, zy, w, 20, 10); x.fillStyle = 'rgba(43,23,10,.62)'; x.fill(); x.globalAlpha = sicht;
  x.fillStyle = '#FFE9B0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, zy + 10.5); x.globalAlpha = 1;
}

// ── Schleife, Start, Ende ──
const SPIELE = {};
let pauseBild = 0;
let spiel = null, laeuft = false, last = 0, startZeit = 0, runde = 0, pausiert = false, spielZeit = 0;
function schleife(t){
  // Pause: Standbild. Startkarte: nur etwa 20 Bilder je Sekunde (Version 301, spart Akku)
  if (pausiert && pauseBild === c.width * 10000 + c.height) { last = t; requestAnimationFrame(schleife); return; }
  if (!laeuft && !frageOffen && t - last < 45) { requestAnimationFrame(schleife); return; }
  const dt = Math.min(0.04, (t - last) / 1000 || 0); if (laeuft && !pausiert) flussPruefen(t - last); last = t;
  if (kartenOffen && !pausiert) kartenTick(dt);
  if (laeuft && !frageOffen && !pausiert && !kartenOffen) { spielZeit += dt; spiel.tick(dt * sanftFaktor()); if (laeuft) zieleTick(dt); if (laeuft && spiel.aktuellePunkte) zielTick(spiel.aktuellePunkte()); }
  if (!frageOffen && !pausiert) fxTick(dt);
  x.save(); if (FX.wackel > 0 && !pausiert) x.translate(zufall(-FX.wackel, FX.wackel), zufall(-FX.wackel, FX.wackel));
  GEBACKEN = false; if (d3_malen(t / 1000, dt)) { /* Version 300: echtes 3D, darüber nur Anzeigen */ } else { if (OBEN) spiel.rand?.(t / 1000); spiel.malen(t / 1000); umfeldBild(c); } if (GEBACKEN && OBEN) { RAND_BILD = {}; spiel.rand?.(t / 1000); spiel.malen(t / 1000); } fxMalen(); zielMalen(); x.restore(); if (kartenOffen) kartenMalen(t / 1000);
  pauseKnopf.hidden = !laeuft || frageOffen || pausiert; pauseBild = pausiert ? c.width * 10000 + c.height : 0;
  requestAnimationFrame(schleife);
}
const ICON = {
  punkte: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="#FFC72C" stroke="#A8740A" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  herz: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.1-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.9 12 21 12 21z" fill="#E0452E" stroke="#9E2414" stroke-width="1.2"/></svg>',
  leer: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.1-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.9 12 21 12 21z" fill="rgba(255,255,255,.35)" stroke="#B9A98F" stroke-width="1.2"/></svg>',
  korn: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="5.5" ry="8.5" transform="rotate(25 12 12)" fill="#E3A928" stroke="#9A6A0A" stroke-width="1.3"/><path d="M10 7.5q2 4 1 9" stroke="#FFF1B8" stroke-width="1.4" fill="none"/></svg>',
  flagge: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2.5 4L17 12H5" fill="#2F9A47" stroke="#1D6A2E" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  uhr: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#FFF6E4" stroke="#4B2A14" stroke-width="1.6"/><path d="M12 7v5l3 2" stroke="#4B2A14" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
};
/** HUD: Liste von {icon, text} oder Text */
function setHud(teile){ const neu = teile.map((t) => typeof t === 'string' ? `<span class="pille">${t}</span>` : `<span class="pille">${t.icon ? `<i>${ICON[t.icon] || ''}</i>` : ''}${t.text}</span>`).join(''); if (hud.innerHTML !== neu) hud.innerHTML = neu; }
function herzen(n, max = 3){ return { text: Array.from({ length: max }, (_, i) => `<i class="herz">${i < n ? ICON.herz : ICON.leer}</i>`).join('') }; }

// Pause-Knopf (oben in der Mitte, unter der Anzeige)
const pauseKnopf = document.createElement('button');
pauseKnopf.className = 'pause-knopf'; pauseKnopf.type = 'button'; pauseKnopf.setAttribute('aria-label', 'Pause'); pauseKnopf.hidden = true;
pauseKnopf.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
feld.appendChild(pauseKnopf);
const pauseStil = document.createElement('style');
pauseStil.textContent = '.pause-knopf{position:absolute;left:50%;top:calc(10px + var(--oben,0px));transform:translateX(-50%);z-index:3;width:36px;height:36px;border-radius:50%;border:none;display:flex;align-items:center;justify-content:center;background:rgba(43,23,10,.55);color:#FFE9B0;cursor:pointer;box-shadow:0 4px 10px -4px rgba(0,0,0,.5)}.pause-knopf:active{transform:translateX(-50%) scale(.92)}'
  + '.schalter{display:flex;align-items:center;gap:10px;width:100%;padding:5px 12px;border-radius:12px;border:2px solid #EADBC0;background:#FFFFFF;cursor:pointer;text-align:left;font:700 14px var(--text);color:#2B170A}.schalter .spur{flex:0 0 42px;height:24px;border-radius:999px;background:#D9CBB2;position:relative;transition:background .2s}.schalter .spur::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .2s}.schalter[aria-pressed="true"] .spur{background:#2F9A47}.schalter[aria-pressed="true"] .spur::after{left:21px}.schalter small{display:block;font-weight:600;font-size:12px;color:#8A6A3A}'
  + '.medaillen{display:flex;gap:10px;justify-content:center;align-items:flex-end}.medaillen span{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:800;color:#8A6A3A}.medaillen span.weg{opacity:.35;filter:grayscale(1)}'
  + '.modus{width:100%;display:flex;flex-direction:column;gap:4px;text-align:center}.modus div{display:flex;gap:4px;padding:4px;border-radius:14px;background:#F1E4CB}.modus button{flex:1;min-height:38px;border:none;border-radius:10px;background:transparent;font:800 13.5px var(--text);color:#6B4A2A;cursor:pointer}.modus button[aria-pressed="true"]{background:#4B2A14;color:#FFE9B0}.modus small{font-size:12px;font-weight:600;color:#7A5A34}'
  + '.leist{display:block;text-align:left;margin-top:8px;font-size:12.5px;line-height:1.35}.leist>span{display:flex;align-items:center;gap:7px;margin:3px 0}.leist b{flex:0 0 106px;font-weight:700}.leist i{display:block;height:9px;border-radius:5px;background:#E0A526}.leist u{text-decoration:none;color:#7A5A34;font-weight:700}.leist em{display:block;font-style:normal;color:#7A3A1A;font-weight:700;margin-top:5px}'
  + '.ueber .zeile{font-size:13.5px;font-weight:700;color:#8A6A3A}';
document.head.appendChild(pauseStil);
function pausieren(){
  if (!laeuft || pausiert || frageOffen) return;
  pausiert = true; ueber.hidden = false; ueber.className = 'ueber start'; nachAussen({ typ: 'lt-abschalten-stopp' });
  ueber.innerHTML = `<div class="karte"><span class="marke">Pause</span><h2>${spiel.name}</h2><p>Kurz durchatmen. Es geht genau da weiter, wo du aufgehört hast.</p><button class="los">Weiter</button><button class="neu" style="border:none;background:transparent;color:#8A6A3A;font:700 14px var(--text);text-decoration:underline;min-height:40px;cursor:pointer">Runde neu starten</button></div>`;
  ueber.querySelector('.los').addEventListener('click', () => { ueber.hidden = true; pausiert = false; last = performance.now(); nachAussen({ typ: 'lt-abschalten-start' }); });
  ueber.querySelector('.neu').addEventListener('click', () => { pausiert = false; starten(); });
}
pauseKnopf.addEventListener('click', pausieren);
addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'p') pausieren(); });

function medaillenHtml(k, rek){
  const m = medaillenVon(k); if (!m) return '';
  return '<div class="medaillen">' + [1, 2, 3].map((i) => `<span class="${rek >= m[i - 1] ? '' : 'weg'}">${medailleSvg(i, 26)}${m[i - 1].toLocaleString('de-DE')}</span>`).join('') + '</div>';
}
function zeigeStart(){
  runde++; laeuft = false; pausiert = false; spiel.tagWunsch = false; if (TEIGI_MIMIK.normal) { TEIGI_BILD = TEIGI_MIMIK.normal; teigiMimikT = 0; } ueber.hidden = false; ueber.className = 'ueber start';
  const r = rekordLesen(spiel.key);
  const ziel = naechstesZiel(r);
  const da = standLesen();
  ueber.innerHTML = `<div class="karte"><h2>${spiel.name}</h2>${da ? `<p>Deine Runde wartet: ${da.text}.</p>` : `<p>${spiel.anleitung}</p>`}${medaillenHtml(spiel.key, r)}${r ? `<span class="rekord">${ICON.punkte}Dein Rekord: ${r.toLocaleString('de-DE')}</span>` : ''}${ziel && !da ? `<span class="zeile">Als Nächstes überholen: ${sicher(ziel.name)} mit ${ziel.punkte.toLocaleString('de-DE')}</span>` : ''}${zieleHtml()}${aufgabeHtml()}${da ? '' : modusHtml()}${!da && spiel.startKnopf ? `<button class="extra" type="button">${spiel.startKnopf[0]}</button>` : ''}${da ? '<button class="los">Weiterspielen</button><button class="neu-an" type="button">Neue Runde anfangen</button>' : `<button class="los">Los geht's</button>`}</div>`;
  ueber.querySelectorAll('.modus button').forEach((b) => b.addEventListener('click', () => { modusSetzen(b.dataset.m); ueber.querySelectorAll('.modus button').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); ueber.querySelector('.modus small').textContent = modusText(); }));
  ueber.querySelector('.los').addEventListener('click', () => (da ? fortsetzen() : starten()));
  ueber.querySelector('.neu-an')?.addEventListener('click', () => starten()); d3_schalter(); ueber.querySelector('.extra')?.addEventListener('click', () => spiel.startKnopf[1]());
  aufgabeKnopf();
}
function starten(weiter){ if (weiter !== true) standWeg(); zielNeu = []; runde++; pausiert = false; kartenOffen = null; rundeGemuetlich = GEMUETLICH; rundeMeister = MEISTER && !GEMUETLICH; zielStand = { schon: new Set(), start: rekordLesen(spiel.key) }; ueber.hidden = true; FX.teile = []; FX.texte = []; rundeVorbereiten(); spiel.start(); laeuft = true; nachAussen({ typ: 'lt-abschalten-start' }); startZeit = performance.now(); spielZeit = 0; if (rundeSanft) setTimeout(() => { if (laeuft) schwebText('Sanfter Start', W / 2, 150, '#2F7A3A', 20); }, 300); }
function ende(punkte, zeile){
  zielePruefen(); standWeg();
  laeuft = false; pausiert = false; brumm(rundeGemuetlich ? 30 : 80); nachAussen({ typ: 'lt-abschalten-stopp' });
  sanftMerken(spielZeit);
  const rk = (rundeMeister ? 'meister_' : '') + spiel.key, alt = rekordLesen(rk);
  if (!rundeGemuetlich) rekordSetzen(rk, punkte);
  const neu = !rundeGemuetlich && punkte > alt && punkte > 0;
  const medAlt = medailleFuer(spiel.key, alt), medNeu = rundeGemuetlich || rundeMeister ? 0 : medailleFuer(spiel.key, punkte);
  const m = rundeMeister ? null : medaillenVon(spiel.key), naechste = m ? m.find((g) => g > Math.max(alt, punkte)) : null;
  const meineRunde = runde, meinSpiel = spiel;
  if (neu && !rundeMeister && spiel.geistDaten) geistSchreiben(spiel.key, spiel.geistDaten());
  const goldZeile = goldEndZeile();
  setTimeout(() => {
    if (meineRunde !== runde || meinSpiel !== spiel) return; // inzwischen neu gestartet oder anderes Spiel gewählt
    ueber.hidden = false; ueber.className = 'ueber ende';
    const medZeile = medNeu > medAlt ? `<span class="marke gold" style="display:inline-flex;align-items:center;gap:6px">${medailleSvg(medNeu, 20)}${MEDAILLE_NAME[medNeu]} geschafft!</span>` : '';
    const nochZeile = !rundeGemuetlich && naechste ? `<span class="zeile">Noch ${(naechste - Math.max(alt, punkte)).toLocaleString('de-DE')} bis ${MEDAILLE_NAME[m.indexOf(naechste) + 1]}</span>` : '';
    ueber.innerHTML = `<div class="karte">${rundeGemuetlich ? '<span class="marke">Feierabend-Runde</span>' : neu ? `<span class="marke gold">Neuer ${rundeMeister ? 'Meister-Rekord' : 'Rekord'}</span>` : '<span class="marke">Runde vorbei</span>'}${medZeile}<div class="zahl">${punkte.toLocaleString('de-DE')}</div><p>${zeile}</p>${rundeGemuetlich ? '<span class="zeile">Feierabend zählt nicht für den Rekord.</span>' : `<span class="rekord">${ICON.punkte}${rundeMeister ? 'Meister-Rekord' : 'Rekord'}: ${Math.max(alt, punkte).toLocaleString('de-DE')}</span>`}${nochZeile}${zielEndZeile()}${goldZeile}<button class="los">Nochmal</button>${!rundeGemuetlich && !rundeMeister && punkte > 0 && imRahmen ? '<button class="fordern" type="button">Kollegen herausfordern</button>' : ''}</div>`;
    ueber.querySelector('.los').addEventListener('click', starten);
    ueber.querySelector('.fordern')?.addEventListener('click', () => nachAussen({ typ: 'lt-abschalten-herausfordern', key: meinSpiel.key, punkte }));
    if (neu || medNeu > medAlt) { brumm(60); for (let i = 0; i < 4; i++) setTimeout(() => teilchen(zufall(60, 300), zufall(80, 200), { n: 26, farben: ['#FFC72C', '#FFF1B8', '#E8534F', '#7DBE6E', '#FFFFFF'], tempo: 260, form: 'stern', groesse: [3, 6], leben: [.8, 1.4] }), i * 180); }
  }, 450);
}

// ── Eingabe ──
let zeiger = null;
const pos = (e) => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * c.height / r.height / SKAL - OBEN }; };
c.addEventListener('pointerdown', (e) => { if (kartenOffen && laeuft && !pausiert) { e.preventDefault(); const q = pos(e); kartenOffen.liste.forEach((_, j) => { const r = kartenRect(j); if (q.x > r.x - 4 && q.x < r.x + r.w + 4 && q.y > r.y - 4 && q.y < r.y + r.h + 4) kartenTippen(j); }); return; } if (!laeuft || frageOffen || pausiert) return; e.preventDefault(); c.setPointerCapture?.(e.pointerId); zeiger = pos(e); spiel.runter?.(zeiger); });
c.addEventListener('pointermove', (e) => { if (!zeiger || !laeuft) return; spiel.zieh?.(pos(e)); });
const loslassen = (e) => { if (!zeiger) return; const p = pos(e); const s = zeiger; zeiger = null; if (laeuft) spiel.hoch?.(p, s); };
c.addEventListener('pointerup', loslassen); c.addEventListener('pointercancel', loslassen);
addEventListener('keydown', (e) => { if (laeuft && !frageOffen && !pausiert && spiel.taste) { if ([' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.key)) e.preventDefault(); spiel.taste(e.key, e.repeat); } });
addEventListener('keyup', (e) => { spiel?.tasteHoch?.(e.key); });

// ── Version 268: Saison-Deko, Goldstücke, Tagesaufgabe, Geister-Lauf, Kollegen herausfordern ──
const imRahmen = (() => { try { return parent !== window; } catch { return true; } })();
function nachAussen(d){ try { if (imRahmen) parent.postMessage(d, location.origin); } catch {} }

// Saison-Deko (fallender Schnee, Konfetti, Lichterkette) in Version 282 entfernt (Wunsch des Nutzers).

// Goldstücke: ganz selten taucht in einer Runde ein goldenes Ding auf. Wer es fängt, schaltet eine Teigi-Sache frei
// (gibt es nicht im Laden). Das Spiel fragt goldKommt() und ruft goldErschienen() und goldGefangen(px, py).
const GOLD = {
  lauf: { ding: 'Goldkorn', sache: 'Stirnband' }, chaos: { ding: 'Goldbrezel', sache: 'Brezel-Haarreif' }, tour: { ding: 'Goldpaket', sache: 'Fahrermütze' },
  schutz: { ding: 'Goldähre', sache: 'Ritterhelm' }, schleuder: { ding: 'Goldform', sache: 'Fliegerbrille' }, stapler: { ding: 'Goldlaib', sache: 'Bauhelm' },
};
let GOLD_SCHON = {}, GOLD_TEST = false;
const GOLD_RUNDE = { kommt: false, da: false, gefangen: false };
/** true: in dieser Runde soll das Goldstück noch erscheinen (das Spiel wählt den Moment, z. B. nach 20 s) */
const goldKommt = () => GOLD_RUNDE.kommt && !GOLD_RUNDE.da;
function goldErschienen(){ GOLD_RUNDE.da = true; const g = GOLD[spiel.key]; if (g) { schwebText(`${g.ding}! Schnell!`, W / 2, 140, '#B8860B', 21); brumm(20); } }
function goldGefangen(px, py){
  if (GOLD_RUNDE.gefangen) return; GOLD_RUNDE.gefangen = true;
  const g = GOLD[spiel.key] || { ding: 'Gold', sache: '' };
  blitz(.45, '255,230,140'); brumm(90);
  teilchen(px, py, { n: 40, form: 'stern', farben: ['#FFC72C', '#FFF1B8', '#FFFFFF', '#E0A526'], tempo: 280, groesse: [3, 7], leben: [.8, 1.5] });
  schwebText(GOLD_SCHON[spiel.key] ? `${g.ding} gefangen!` : `Neu für Teigi: ${g.sache}`, W / 2, 150, '#B8860B', 21);
  nachAussen({ typ: 'lt-abschalten-gold', key: spiel.key });
  GOLD_SCHON[spiel.key] = GOLD_SCHON[spiel.key] || 'neu';
}
/** Goldener Schein um ein Goldstück (das Spiel malt das Ding selbst darüber) */
function goldGlanz(px, py, r = 20, t = 0){
  const g = x.createRadialGradient(px, py, 0, px, py, r * 2.2); g.addColorStop(0, 'rgba(255,230,120,.75)'); g.addColorStop(.5, 'rgba(255,200,40,.28)'); g.addColorStop(1, 'rgba(255,200,40,0)');
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 2.2, 0, 7); x.fill();
  x.save(); x.translate(px, py); x.rotate(t * 1.6); x.fillStyle = 'rgba(255,246,200,.55)';
  for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, -2); x.lineTo(r * 2, 0); x.lineTo(0, 2); x.fill(); }
  x.restore();
  const a = (Math.sin(t * 5) + 1) / 2; x.globalAlpha = a; x.fillStyle = '#FFFFFF'; x.save(); x.translate(px + r * .6, py - r * .6); x.rotate(Math.PI / 4); x.fillRect(-4, -.8, 8, 1.6); x.fillRect(-.8, -4, 1.6, 8); x.restore(); x.globalAlpha = 1;
}
function goldEndZeile(){
  if (!GOLD_RUNDE.gefangen) return '';
  const g = GOLD[spiel.key]; if (!g) return '';
  return `<span class="marke gold" style="display:inline-flex;margin-top:2px">${GOLD_SCHON[spiel.key] === 'neu' ? `${g.ding} gefunden! Neu für Teigi: ${g.sache}` : `${g.ding} gefunden!`}</span>`;
}

// Tagesaufgabe: eine pro Tag, für alle gleich. Spiele zählen mit statPlus(name) bzw. statMax(name, wert).
let RUNDE_STAT = {};
function statPlus(n, v = 1){ RUNDE_STAT[n] = (RUNDE_STAT[n] || 0) + v; aufgabePruefen(); }
function statMax(n, v){ if (v > (RUNDE_STAT[n] || 0)) { RUNDE_STAT[n] = v; aufgabePruefen(); } }
const AUFGABEN = [
  { id: 'lauf-koerner', spiel: 'lauf', stat: 'koerner', ziel: 40, text: 'Sammle 40 Körner in einer Runde' },
  { id: 'stapler-brote', spiel: 'stapler', stat: 'brote', ziel: 15, text: 'Staple 15 Brote in einer Runde' },
  { id: 'tour-filialen', spiel: 'tour', stat: 'filialen', ziel: 5, text: 'Beliefere 5 Filialen in einer Runde' },
  { id: 'chaos-verkauft', spiel: 'chaos', stat: 'verkauft', ziel: 15, text: 'Verkaufe 15 Backwaren in einer Runde' },
  { id: 'schutz-gefangen', spiel: 'schutz', stat: 'gefangen', ziel: 25, text: 'Fange 25 Schädlinge in einer Runde' },
  { id: 'schleuder-formen', spiel: 'schleuder', stat: 'formen', ziel: 8, text: 'Fülle 8 Backformen in einer Runde' },
  { id: 'lauf-meter', spiel: 'lauf', stat: 'meter', ziel: 400, text: 'Lauf 400 Meter weit' },
  { id: 'stapler-perfekt', spiel: 'stapler', stat: 'perfektFolge', ziel: 3, text: 'Setze 3 Brote perfekt hintereinander' },
  { id: 'tour-folge', spiel: 'tour', stat: 'ohneUnfall', ziel: 3, text: 'Beliefere 3 Filialen ohne Unfall hintereinander' },
  { id: 'chaos-tage', spiel: 'chaos', stat: 'tage', ziel: 3, text: 'Schaffe 3 Tage in der Backstube' },
  { id: 'schutz-wellen', spiel: 'schutz', stat: 'wellen', ziel: 4, text: 'Halte 4 Wellen durch' },
  { id: 'schleuder-sterne', spiel: 'schleuder', stat: 'sterne', ziel: 6, text: 'Hol 6 Sterne in einer Runde' },
];
let AUFGABE_TEST = null, AUFGABE_ERLEDIGT = '';
const tagKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function aufgabeHeute(d = new Date()){
  if (AUFGABE_TEST) return AUFGABEN.find((a) => a.id === AUFGABE_TEST) || AUFGABEN[0];
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return AUFGABEN[(n * 5) % AUFGABEN.length];
}
const aufgabeErledigt = () => { try { return AUFGABE_ERLEDIGT === tagKey() || localStorage.getItem(meinSchl('aufgabe')) === tagKey(); } catch { return AUFGABE_ERLEDIGT === tagKey(); } };
function aufgabePruefen(){
  if (!laeuft || rundeGemuetlich || aufgabeErledigt()) return;
  const a = aufgabeHeute(); if (a.spiel !== spiel.key || (RUNDE_STAT[a.stat] || 0) < a.ziel) return;
  AUFGABE_ERLEDIGT = tagKey(); try { localStorage.setItem(meinSchl('aufgabe'), tagKey()); } catch {}
  schwebText('Tagesaufgabe geschafft!', W / 2, 180, '#2F9A47', 22); brumm(60);
  teilchen(W / 2, 180, { n: 30, form: 'stern', farben: ['#7DBE6E', '#FFC72C', '#FFFFFF'], tempo: 240 });
  nachAussen({ typ: 'lt-abschalten-aufgabe', tag: tagKey(), id: a.id });
}
function aufgabeHtml(){
  const a = aufgabeHeute(), sp = SPIELE[a.spiel]; if (!sp) return '';
  const ok = aufgabeErledigt();
  return `<div class="aufgabe${ok ? ' ok' : ''}"><span><b>${ok ? 'Tagesaufgabe geschafft' : 'Tagesaufgabe'}:</b> ${a.text}${a.spiel !== spiel.key ? ` (${sp.name})` : ''}.</span>${!ok && a.spiel !== spiel.key ? `<button type="button" class="zur-aufgabe" data-k="${a.spiel}" aria-label="Zum ${sp.name}">Hin</button>` : ''}</div>`;
}
function aufgabeKnopf(){
  ueber.querySelector('.zur-aufgabe')?.addEventListener('click', (e) => {
    const k = e.currentTarget.dataset.k;
    if (imRahmen) nachAussen({ typ: 'lt-abschalten-wechsel', key: k }); else if (typeof waehle === 'function') waehle(k);
  });
}
const aufgabeStil = document.createElement('style');
aufgabeStil.textContent = '.aufgabe{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px 6px 12px;border-radius:12px;background:#F3FAEF;border:1.5px solid #CFE6C6;text-align:left;font-size:12.5px;line-height:1.3;color:#2B170A}.aufgabe span{flex:1}.aufgabe b{color:#2F7A3A}.aufgabe.ok{background:#EAF6E4}.aufgabe .zur-aufgabe{flex:0 0 auto;padding:0 12px;border-radius:999px;border:none;background:#2F9A47;color:#fff;font:800 13px var(--text);cursor:pointer;min-height:32px}'
  + '.ueber .fordern{margin-top:2px;border:2px solid #E0A526;background:#FFF8E1;color:#4B2A14;font:800 15px var(--text);border-radius:999px;min-height:44px;padding:0 18px;cursor:pointer}';
document.head.appendChild(aufgabeStil);

// Geister-Lauf: das Spiel liefert am Ende geistDaten() (klein halten), gespeichert nur bei neuem Rekord.
function geistLesen(k){ try { const v = localStorage.getItem('lt_abschalten_geist_' + k); return v ? JSON.parse(v) : null; } catch { return null; } }
function geistSchreiben(k, d){ try { if (d) { const s = JSON.stringify(d); if (s.length < 60000) localStorage.setItem('lt_abschalten_geist_' + k, s); } } catch {} }

function rundeVorbereiten(){
  RUNDE_STAT = {};
  const schon = !!GOLD_SCHON[spiel.key];
  Object.assign(GOLD_RUNDE, { kommt: GOLD_TEST || Math.random() < (schon ? .1 : .2), da: false, gefangen: false });
}
// Für Prüfungen: ?gold=1&aufgabe=stapler-brote
try { const q = new URLSearchParams(location.search); if (q.get('gold')) GOLD_TEST = true; if (q.get('aufgabe')) AUFGABE_TEST = q.get('aufgabe'); } catch {}

// ── Version 269: sanfter Einstieg ──
// Wer dreimal hintereinander sehr früh verliert (unter 20 s Spielzeit), bekommt einen leichteren Start:
// die ersten 25 s läuft das Spiel langsamer (75 %), dann geht es in 5 s auf normales Tempo.
let rundeSanft = false;
const sanftKey = () => 'lt_abschalten_kurz_' + (spiel ? spiel.key : '');
function sanftZaehler(){ try { return Number(localStorage.getItem(sanftKey())) || 0; } catch { return 0; } }
function sanftMerken(sek){
  if (rundeGemuetlich) return;
  try { localStorage.setItem(sanftKey(), String(sek < 20 ? sanftZaehler() + 1 : 0)); } catch {}
}
function sanftFaktor(){
  if (!rundeSanft || rundeGemuetlich) return 1;
  if (spielZeit < 25) return .75;
  return Math.min(1, .75 + (spielZeit - 25) / 5 * .25);
}
const altVorbereiten = rundeVorbereiten;
rundeVorbereiten = function(){ altVorbereiten(); rundeSanft = !GEMUETLICH && !MEISTER && sanftZaehler() >= 3; };
