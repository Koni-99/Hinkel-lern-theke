// ───────── Schädlinge abwehren: Fallen mit zwei Ausbau-Wegen (Version 298) ─────────
// Jede Falle hat zwei Wege mit je 4 Stufen. Nur EIN Weg geht über Stufe 2 hinaus. m(s) ändert die Werte.
// Werte: reich, schaden, cd (Pause zwischen Würfen), n (Ziele), durch (trifft so viele hintereinander), ziel (boden/luft/alle), sieht (getarnte),
// wucht (bricht Panzer), radius (Fläche), kette, bremse, halt, gift (Schaden je s), boost (Tempo für Nachbarn)
const SZ_MAX = 4;
const SZ_ARTEN = {
  falle: { n: 'Mausefalle', kurz: 'Mausefalle', preis: 40, ab: 1, info: 'Gegen Mäuse, Käfer', basis: { reich: 72, schaden: 2, cd: .85, n: 1, durch: 1, ziel: 'boden' },
    wege: [[
      { n: 'Harter Käse', z: 'Mehr Schaden', p: 35, m: (s) => { s.schaden += 1.6; } },
      { n: 'Doppel-Wurf', z: 'Wirft 2 Stücke', p: 75, m: (s) => { s.n = 2; } },
      { n: 'Käse-Salve', z: '3 Stücke, viel härter', p: 190, m: (s) => { s.n = 3; s.schaden += 3; } },
      { n: 'Käse-Kanone', z: '5 Stück, auf Panzer', p: 440, m: (s) => { s.n = 5; s.schaden += 6; s.wucht = true; s.durch++; } }], [
      { n: 'Starke Feder', z: 'Wirft schneller', p: 30, m: (s) => { s.cd *= .75; } },
      { n: 'Spitzer Käse', z: 'Fliegt durch 2, weiter', p: 65, m: (s) => { s.durch++; s.reich += 14; } },
      { n: 'Aufzieh-Werk', z: 'Fast doppelt so flott', p: 180, m: (s) => { s.cd *= .52; } },
      { n: 'Turbo-Falle', z: 'Rasant, auch Motten', p: 420, m: (s) => { s.cd *= .5; s.durch++; s.schaden += 2; s.ziel = 'alle'; } }]] },
  licht: { n: 'Lockstoff-Leuchte', kurz: 'Leuchte', preis: 50, ab: 1, info: 'Gegen alle Motten', basis: { reich: 82, schaden: 2, cd: .5, n: 1, kette: 1, ziel: 'luft', sieht: true },
    wege: [[
      { n: 'Helle Birne', z: 'Mehr Schaden', p: 35, m: (s) => { s.schaden += 1.4; } },
      { n: 'Blitz-Kette', z: 'Springt auf 3 über', p: 80, m: (s) => { s.kette = 3; } },
      { n: 'Starkstrom', z: 'Springt auf 5, härter', p: 200, m: (s) => { s.kette = 5; s.schaden += 3; } },
      { n: 'Gewitter-Lampe', z: 'Blitze auf alle', p: 450, m: (s) => { s.kette = 9; s.schaden += 7; s.ziel = 'alle'; s.wucht = true; } }], [
      { n: 'Großer Schirm', z: 'Mehr Reichweite', p: 30, m: (s) => { s.reich += 18; } },
      { n: 'Blendlicht', z: 'Trifft auch Mäuse', p: 85, m: (s) => { s.ziel = 'alle'; } },
      { n: 'Flutlicht', z: 'Getroffene bremsen', p: 180, m: (s) => { s.reich += 14; s.blend = .4; s.schaden += 2; } },
      { n: 'Leuchtturm', z: 'Hilft Nachbarn: +30 %', p: 400, m: (s) => { s.reich += 24; s.boost = .3; s.schaden += 4; } }]] },
  minz: { n: 'Minz-Duft', kurz: 'Minze', preis: 45, ab: 2, info: 'Bremst alle ringsum', basis: { reich: 58, bremse: .3, ziel: 'alle' },
    wege: [[
      { n: 'Frische Blätter', z: 'Bremst stärker', p: 30, m: (s) => { s.bremse = .4; } },
      { n: 'Scharfe Minze', z: 'Duft tut auch weh', p: 80, m: (s) => { s.gift = 2.2; } },
      { n: 'Eisminze', z: 'Halbiert das Tempo', p: 190, m: (s) => { s.bremse = .5; s.gift = 5; } },
      { n: 'Frost-Duft', z: 'Friert alle kurz ein', p: 420, m: (s) => { s.frost = 5; s.gift = 11; } }], [
      { n: 'Großer Topf', z: 'Mehr Reichweite', p: 30, m: (s) => { s.reich += 14; } },
      { n: 'Panzer-Weich', z: 'Weicht Panzer auf', p: 70, m: (s) => { s.weich = true; } },
      { n: 'Muntermacher', z: 'Hilft Nachbarn: +20 %', p: 180, m: (s) => { s.boost = .2; } },
      { n: 'Duftgarten', z: 'Groß, Nachbarn +40 %', p: 420, m: (s) => { s.reich += 28; s.boost = .4; s.bremse += .08; } }]] },
  kleber: { n: 'Klebefalle', kurz: 'Kleber', preis: 55, ab: 4, info: 'Klebt sie fest', basis: { reich: 72, schaden: 1, cd: 1.35, n: 1, bremse: .65, halt: 1.6, ziel: 'boden' },
    wege: [[
      { n: 'Zäher Kleber', z: 'Klebt länger', p: 35, m: (s) => { s.halt += 1.2; } },
      { n: 'Große Pfütze', z: 'Klebt ganze Gruppen', p: 85, m: (s) => { s.radius = 26; } },
      { n: 'Zieh-Leim', z: 'Kleber tut auch weh', p: 200, m: (s) => { s.gift = 6; s.halt += .6; } },
      { n: 'Klebe-Teppich', z: 'Riesige Pfütze', p: 430, m: (s) => { s.radius = 46; s.gift = 16; s.bremse = .82; } }], [
      { n: 'Schnelle Tube', z: 'Spritzt schneller', p: 30, m: (s) => { s.cd *= .7; } },
      { n: 'Lange Düse', z: 'Mehr Reichweite', p: 60, m: (s) => { s.reich += 22; } },
      { n: 'Dreifach-Düse', z: '3 Kleckse auf alle', p: 190, m: (s) => { s.n = 3; s.ziel = 'alle'; s.schaden += 2; } },
      { n: 'Boss-Kleber', z: 'Schaden dort +50 %', p: 410, m: (s) => { s.cd *= .6; s.mehr = .5; s.schaden += 4; } }]] },
  teig: { n: 'Teig-Werfer', kurz: 'Teigwurf', preis: 85, ab: 5, info: 'Trifft ganze Gruppen', basis: { reich: 88, schaden: 5, cd: 1.9, n: 1, radius: 25, wucht: true, ziel: 'boden' },
    wege: [[
      { n: 'Dicker Klumpen', z: 'Mehr Schaden', p: 55, m: (s) => { s.schaden += 3; } },
      { n: 'Sauerteig', z: 'Größerer Platscher', p: 100, m: (s) => { s.radius += 10; s.schaden += 1; } },
      { n: 'Vollkorn-Bombe', z: 'Doppelte Wucht', p: 250, m: (s) => { s.schaden += 10; s.radius += 4; } },
      { n: 'Riesenlaib', z: 'Gewaltig, betäubt', p: 560, m: (s) => { s.schaden += 30; s.radius += 14; s.starr = .8; } }], [
      { n: 'Flinker Löffel', z: 'Wirft schneller', p: 50, m: (s) => { s.cd *= .74; } },
      { n: 'Langer Arm', z: 'Mehr Reichweite', p: 80, m: (s) => { s.reich += 26; } },
      { n: 'Krümel-Regen', z: '6 Krümel springen ab', p: 230, m: (s) => { s.kruemel = 6; } },
      { n: 'Teig-Salve', z: '3 Klumpen auf einmal', p: 520, m: (s) => { s.n = 3; s.kruemel = 8; s.schaden += 3; } }]] },
  katze: { n: 'Bäckerei-Katze', kurz: 'Katze', preis: 110, ab: 6, info: 'Stark gegen alle', basis: { reich: 72, schaden: 8, cd: 1.5, n: 1, radius: 18, wucht: true, ziel: 'alle' },
    wege: [[
      { n: 'Scharfe Krallen', z: 'Mehr Schaden', p: 70, m: (s) => { s.schaden += 5; } },
      { n: 'Doppelhieb', z: 'Schlägt zweimal zu', p: 130, m: (s) => { s.n = 2; } },
      { n: 'Tiger-Tatze', z: 'Viel härter, breiter', p: 300, m: (s) => { s.schaden += 11; s.radius += 9; } },
      { n: 'Königskatze', z: '3-fach gegen Bosse', p: 640, m: (s) => { s.schaden += 22; s.boss = 3; } }], [
      { n: 'Flinke Pfoten', z: 'Springt öfter', p: 60, m: (s) => { s.cd *= .72; } },
      { n: 'Schleichgang', z: 'Sieht getarnte', p: 90, m: (s) => { s.sieht = true; s.reich += 22; } },
      { n: 'Fauchen', z: 'Scheucht alle zurück', p: 270, m: (s) => { s.fauch = 6; s.schaden += 4; } },
      { n: 'Katzen-Bande', z: 'Drei Katzen springen', p: 600, m: (s) => { s.cd *= .45; s.schaden += 5; } }]] },
  korn: { n: 'Körner-Sammler', kurz: 'Sammler', preis: 80, ab: 3, max: 3, info: 'Bringt Körner ein', basis: { reich: 0, ertrag: 7, cd: 6 },
    wege: [[
      { n: 'Großer Sack', z: '+4 Körner je Ernte', p: 60, m: (s) => { s.ertrag += 4; } },
      { n: 'Kornspeicher', z: '+7 Körner je Ernte', p: 110, m: (s) => { s.ertrag += 7; } },
      { n: 'Goldkorn', z: '+14 Körner je Ernte', p: 240, m: (s) => { s.ertrag += 14; } },
      { n: 'Große Mühle', z: '+35 Körner je Ernte', p: 520, m: (s) => { s.ertrag += 35; } }], [
      { n: 'Fleißig', z: 'Erntet öfter', p: 50, m: (s) => { s.cd *= .75; } },
      { n: 'Feierabend-Korn', z: '+25 nach jeder Welle', p: 90, m: (s) => { s.welle = 25; } },
      { n: 'Einkaufshilfe', z: 'Alles 10 % billiger', p: 210, m: (s) => { s.rabatt = .1; } },
      { n: 'Marktstand', z: '+1 Korn je Schädling', p: 460, m: (s) => { s.markt = 1; s.welle = 60; } }]] },
  ofen: { n: 'Backofen', kurz: 'Ofen', preis: 95, ab: 7, info: 'Hitze für alle ringsum', basis: { reich: 54, schaden: 2.4, cd: .7, ziel: 'alle' },
    wege: [[
      { n: 'Mehr Glut', z: 'Mehr Schaden', p: 60, m: (s) => { s.schaden += 1.8; } },
      { n: 'Oberhitze', z: 'Brennt kurz nach', p: 120, m: (s) => { s.brand = 3; } },
      { n: 'Steinofen', z: 'Viel heißer', p: 290, m: (s) => { s.schaden += 7; s.brand = 9; } },
      { n: 'Drachenofen', z: 'Glutheiß, auf Panzer', p: 620, m: (s) => { s.schaden += 20; s.brand = 26; s.wucht = true; } }], [
      { n: 'Umluft', z: 'Mehr Reichweite', p: 55, m: (s) => { s.reich += 12; } },
      { n: 'Schnell-Aufheizen', z: 'Heizt öfter', p: 110, m: (s) => { s.cd *= .7; } },
      { n: 'Heißer Dampf', z: 'Zeigt getarnte, bremst', p: 260, m: (s) => { s.sieht = true; s.blend = .4; s.schaden += 3; } },
      { n: 'Etagenofen', z: 'Riesig, Nachbarn +30 %', p: 580, m: (s) => { s.reich += 26; s.boost = .3; s.schaden += 9; } }]] },
  kuehl: { n: 'Kühlkammer', kurz: 'Kühlung', preis: 105, ab: 9, info: 'Friert Gruppen ein', basis: { reich: 78, schaden: 4, cd: 3.4, radius: 30, eis: .9, ziel: 'alle' },
    wege: [[
      { n: 'Dicke Tür', z: 'Friert länger', p: 60, m: (s) => { s.eis += .4; } },
      { n: 'Eis-Splitter', z: 'Mehr Schaden', p: 125, m: (s) => { s.schaden += 8; } },
      { n: 'Schockfroster', z: 'Gefrorene: +35 %', p: 290, m: (s) => { s.sproede = .35; s.schaden += 10; } },
      { n: 'Ewiges Eis', z: 'Klirrt, trifft Bosse', p: 640, m: (s) => { s.sproede = .7; s.schaden += 45; s.boss = 2; s.wucht = true; } }], [
      { n: 'Zweiter Lüfter', z: 'Friert öfter', p: 55, m: (s) => { s.cd *= .78; } },
      { n: 'Großer Hauch', z: 'Trifft mehr', p: 115, m: (s) => { s.radius += 14; s.reich += 10; } },
      { n: 'Nordwind', z: 'Weht sie zurück', p: 270, m: (s) => { s.wind = 26; s.schaden += 5; } },
      { n: 'Schneesturm', z: 'Riesig und schnell', p: 610, m: (s) => { s.radius += 30; s.cd *= .62; s.wind = 34; s.schaden += 12; } }]] },
  teigi: { n: 'Teigi', kurz: 'Teigi', preis: 60, ab: 2, max: 1, held: true, info: 'Wird selbst stärker', basis: { reich: 78, schaden: 2, cd: .8, n: 1, durch: 1, ziel: 'alle' } },
};
const SZ_REIHE = ['falle', 'licht', 'teigi', 'minz', 'korn', 'kleber', 'teig', 'katze', 'ofen', 'kuehl'];
/** Schadensart je Falle: entscheidet mit SZ_TIERE[…].mal, wie gut sie wirkt */
const SZ_TYP = { falle: 'wurf', teigi: 'wurf', licht: 'blitz', minz: 'duft', kleber: 'kleber', teig: 'wucht', katze: 'kralle', ofen: 'hitze', kuehl: 'kaelte' };
const SZ_WEGNAME = { falle: ['Kraft', 'Tempo'], licht: ['Blitz', 'Licht'], minz: ['Frost', 'Duft'], kleber: ['Klebrig', 'Flott'], teig: ['Wumms', 'Regen'], katze: ['Krallen', 'Jagd'], korn: ['Ernte', 'Handel'], ofen: ['Glut', 'Umluft'], kuehl: ['Eis', 'Wind'] };
const SZ_WEGFARBE = [['#F08A3C', '#C4501A'], ['#4FA8E0', '#1F6CA8']];
/** Teigi steigt von selbst auf: so viel Erfahrung braucht jede Stufe (1 je Schädling, 8 je Welle) */
const SZ_HELD = [0, 22, 50, 90, 140, 205, 285, 380, 490, 620];
const sz_heldStufe = (xp) => { let s = 1; while (s < 10 && xp >= SZ_HELD[s]) s++; return s; };
/** Fertige Werte einer Falle aus Grundwerten, Ausbau und Karten */
function sz_werte(f, verb = {}){
  const A = SZ_ARTEN[f.art], s = Object.assign({ typ: SZ_TYP[f.art] }, A.basis);
  if (A.held) { const l = f.st || 1; s.schaden = 1.6 + l * 1; s.cd = .84 - l * .035; s.reich = 74 + l * 4; if (l >= 5) s.sieht = true; if (l >= 4) s.n = 2; if (l >= 8) { s.n = 3; s.durch = 2; } if (l >= 6) s.wucht = true; }
  else { for (let i = 0; i < f.a; i++) A.wege[0][i].m(s); for (let i = 0; i < f.b; i++) A.wege[1][i].m(s); }
  s.reich *= 1 + .1 * (verb.reich || 0); s.cd *= 1 - .12 * (verb.tempo || 0);
  return s;
}

// ── Zeichnen ──
const SZ_RING = [['#E9CDA0', '#9A6B3C'], ['#F0B070', '#9C5420'], ['#F4F7FA', '#7E8A98'], ['#FFE27A', '#B07A00'], ['#FFF0A8', '#D08A00']];
function sz_sockel(g, l){
  const [h, d] = SZ_RING[l];
  g.fillStyle = 'rgba(40,20,5,.32)'; sz_oval(g, 2, 5, 17.5, 13.5); g.fill();
  if (l >= 4) { g.fillStyle = 'rgba(255,214,80,.95)'; g.strokeStyle = '#A86E00'; g.lineWidth = .8; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; g.beginPath(); g.moveTo(Math.cos(a - .2) * 15, Math.sin(a - .2) * 15); g.lineTo(Math.cos(a) * 20.5, Math.sin(a) * 20.5); g.lineTo(Math.cos(a + .2) * 15, Math.sin(a + .2) * 15); g.fill(); g.stroke(); } }
  g.fillStyle = linear(-10, -14, 10, 14, [[0, h], [1, d]]); sz_kreis(g, 0, 0, 16); g.fill(); g.strokeStyle = 'rgba(60,30,5,.6)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = radial(0, 0, 2, 14, [[0, l >= 3 ? '#8A3A28' : '#FFF6E2'], [1, l >= 3 ? '#5A2014' : '#E6CFA2']], -4, -5); sz_kreis(g, 0, 0, 13); g.fill();
  if (l >= 2) { g.fillStyle = l >= 3 ? '#FFF6D0' : '#6E7A88'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sz_kreis(g, Math.cos(a) * 14.6, Math.sin(a) * 14.6, 1); g.fill(); } }
}
const SZ_AUFBAU = {
  // Mausefalle: schaut nach rechts, dreht sich zum Ziel
  falle(g, a, b){
    const l = Math.max(a, b), br = 18 + a * 1.6, holzf = l >= 4 ? ['#FFDF80', '#B57A10'] : l >= 3 ? ['#D8E0E8', '#7C8896'] : ['#EFBE80', '#A66A32'];
    g.strokeStyle = 'rgba(60,30,10,.7)'; g.lineWidth = 1.2;
    g.fillStyle = linear(0, -br / 2, 0, br / 2, [[0, holzf[0]], [1, holzf[1]]]); sz_rr(g, -13, -br / 2, 24, br, 4); g.fill(); g.stroke();
    if (b >= 1) { g.strokeStyle = '#2E86C8'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(-11 + i * 2.2, i % 2 ? -3 : 3); g.stroke(); }
    if (b >= 3) { g.fillStyle = b >= 4 ? '#FFD23E' : '#C8D2DC'; g.strokeStyle = '#4A5560'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 4 < 2 ? 7.5 : 5.6; g.lineTo(-7 + Math.cos(i * .314) * r, Math.sin(i * .314) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#4A5560'; sz_kreis(g, -7, 0, 2); g.fill(); }
    const m = a >= 4 ? 5 : a >= 3 ? 3 : a >= 2 ? 2 : 1;
    for (let i = 0; i < m; i++) { const yy = (i - (m - 1) / 2) * (br - 5) / Math.max(1, m - .2); g.fillStyle = a >= 1 ? '#FFB92E' : '#FFD24A'; g.strokeStyle = '#A86E00'; g.lineWidth = .9; const r = a >= 4 ? 3 : a >= 2 ? 3.6 : 5; g.beginPath(); g.moveTo(11 + r, yy); g.lineTo(11 - r, yy - r); g.lineTo(11 - r, yy + r); g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = l >= 3 ? '#FFFFFF' : '#E8EDF2'; g.lineWidth = 2.6 + a * .3; g.beginPath(); g.moveTo(-10, -br / 2 + 2); g.lineTo(5, -br / 2 + 2); g.lineTo(5, br / 2 - 2); g.lineTo(-10, br / 2 - 2); g.stroke(); g.strokeStyle = 'rgba(70,80,90,.7)'; g.lineWidth = .8; g.stroke();
  },
  licht(g, a, b){
    const r = 7 + b * .9, l = Math.max(a, b);
    if (b >= 1) { g.fillStyle = linear(0, -14, 0, 8, [[0, b >= 3 ? '#FFE48A' : '#7CC4EE'], [1, b >= 3 ? '#C98A00' : '#1F6CA8']]); g.strokeStyle = 'rgba(30,40,60,.6)'; g.lineWidth = 1; for (let i = 0; i < 6 + b; i++) { const w = i * 6.283 / (6 + b); g.beginPath(); g.moveTo(Math.cos(w - .26) * r, -3 + Math.sin(w - .26) * r); g.lineTo(Math.cos(w) * (r + 4 + b), -3 + Math.sin(w) * (r + 4 + b)); g.lineTo(Math.cos(w + .26) * r, -3 + Math.sin(w + .26) * r); g.fill(); g.stroke(); } }
    g.fillStyle = linear(-8, 0, 8, 0, [[0, '#5E3A1E'], [.5, '#B07A45'], [1, '#4B2A14']]); sz_rr(g, -7, 5, 14, 7, 3); g.fill();
    g.fillStyle = radial(0, -3, 1, r + 1, [[0, '#FFFFFF'], [.45, a >= 3 ? '#C8E6FF' : '#FFEE9A'], [1, a >= 3 ? '#5A8CF0' : '#F2A800']], -3, -6); sz_kreis(g, 0, -3, r); g.fill(); g.strokeStyle = l >= 3 ? '#FFF6D0' : '#8A5A00'; g.lineWidth = 1.5; g.stroke();
    if (a >= 1) { g.fillStyle = a >= 3 ? '#FFFFFF' : '#E2622E'; g.strokeStyle = 'rgba(80,40,0,.8)'; g.lineWidth = .7; g.beginPath(); g.moveTo(1.5, -9); g.lineTo(-4, -2); g.lineTo(-.6, -2); g.lineTo(-2, 3); g.lineTo(4, -4); g.lineTo(.6, -4); g.closePath(); g.fill(); g.stroke(); }
    if (a >= 2) for (let i = 0; i < 2 + a; i++) { const w = -2.7 + i * 2.25 / (1 + a); g.strokeStyle = '#B9683A'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(w) * r, -3 + Math.sin(w) * r); g.lineTo(Math.cos(w) * (r + 5), -3 + Math.sin(w) * (r + 5)); g.stroke(); g.fillStyle = a >= 4 ? '#8FD0FF' : '#FFD23E'; sz_kreis(g, Math.cos(w) * (r + 5.5), -3 + Math.sin(w) * (r + 5.5), 2); g.fill(); }
  },
  minz(g, a, b){
    const t = 1 + b * .07;
    g.fillStyle = linear(-10, 0, 10, 0, b >= 3 ? [[0, '#B07A00'], [.4, '#FFE27A'], [1, '#8E6200']] : b >= 1 ? [[0, '#1F6CA8'], [.4, '#8FCBF0'], [1, '#1A5488']] : [[0, '#B5562E'], [.4, '#E89468'], [1, '#8E3E1C']]); g.strokeStyle = 'rgba(60,25,5,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9 * t, 1); g.lineTo(9 * t, 1); g.lineTo(6.5 * t, 12); g.lineTo(-6.5 * t, 12); g.closePath(); g.fill(); g.stroke(); sz_rr(g, -10.5 * t, -1.5, 21 * t, 4.5, 2); g.fill(); g.stroke();
    const n = 5 + a * 2, F1 = a >= 3 ? ['#D8FBFF', '#4AB0D0'] : a >= 1 ? ['#A6F0B4', '#1E9A58'] : ['#8FDCA0', '#2E8A50'];
    for (let i = 0; i < n; i++) { const w = -1.35 + i * 2.7 / (n - 1), len = 11 + (i % 2) * 3 + a; g.save(); g.translate(0, 0); g.rotate(w); g.fillStyle = linear(0, -len, 0, 0, [[0, F1[0]], [1, F1[1]]]); g.strokeStyle = 'rgba(15,70,50,.65)'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-5, -len * .55, 0, -len); g.quadraticCurveTo(5, -len * .55, 0, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -len + 2); g.stroke(); g.restore(); }
    if (a >= 3) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { g.save(); g.translate(0, -6); g.rotate(i * 1.047); g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); g.restore(); } }
    if (b >= 4) { for (let i = 0; i < 5; i++) { const w = -2.6 + i * .52; g.fillStyle = ['#FFB3C6', '#FFFFFF', '#FFE05A'][i % 3]; for (let k = 0; k < 5; k++) { sz_kreis(g, Math.cos(w) * 12 + Math.cos(k * 1.257) * 1.8, Math.sin(w) * 12 + Math.sin(k * 1.257) * 1.8, 1.4); g.fill(); } } }
  },
  kleber(g, a, b){
    const m = b >= 3 ? 3 : 1;
    g.strokeStyle = 'rgba(80,45,0,.75)'; g.lineWidth = 1.1;
    for (let i = 0; i < m; i++) { const yy = (i - (m - 1) / 2) * 6; g.fillStyle = b >= 1 ? '#4FA8E0' : '#F4F0E4'; g.beginPath(); g.moveTo(4, yy - 3); g.lineTo(13 + b, yy - 1.4); g.lineTo(13 + b, yy + 1.4); g.lineTo(4, yy + 3); g.closePath(); g.fill(); g.stroke(); }
    const w = 9 + a * .7; g.fillStyle = linear(0, -w, 0, w, a >= 3 ? [[0, '#FFF6C0'], [.5, '#F7A81E'], [1, '#A85A00']] : [[0, '#FFF0A0'], [.5, '#F2C230'], [1, '#B98200']]); sz_rr(g, -12, -w, 18, w * 2, 5); g.fill(); g.stroke();
    g.fillStyle = Math.max(a, b) >= 4 ? '#8A3A28' : '#FFFFFF'; sz_rr(g, -9.5, -w + 4, 8, w * 2 - 8, 2); g.fill();
    g.fillStyle = '#E09A00'; g.beginPath(); g.moveTo(-5.5, -4); g.quadraticCurveTo(-1.5, 1.5, -5.5, 4); g.quadraticCurveTo(-9.5, 1.5, -5.5, -4); g.fill();
    g.fillStyle = 'rgba(255,196,50,.95)'; for (let i = 0; i < 1 + a; i++) { const wi = 2 + i * .8; sz_oval(g, Math.cos(wi) * 13, Math.sin(wi) * 12, 3.4, 2.6); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.7)'; sz_rr(g, -10, -w + 1.6, 13, 2, 1); g.fill();
  },
  teig(g, a, b){
    const r = 9.5 + a * .5;
    g.strokeStyle = 'rgba(60,30,10,.75)'; g.lineWidth = 1.1;
    const m = b >= 4 ? 3 : 1; for (let i = 0; i < m; i++) { const w = (i - (m - 1) / 2) * .55; g.save(); g.rotate(w); g.fillStyle = linear(0, -3, 0, 3, b >= 1 ? [[0, '#A8DCF8'], [1, '#2A78B4']] : [[0, '#F0C48C'], [1, '#A66A32']]); sz_rr(g, -4, -2.2, 15 + b, 4.4, 2); g.fill(); g.stroke(); sz_oval(g, 12 + b, 0, 5, 4.4); g.fill(); g.stroke(); g.fillStyle = '#FFF0CE'; sz_kreis(g, 12 + b, 0, 3.2 + a * .3); g.fill(); g.restore(); }
    const F1 = Math.max(a, b) >= 4 ? ['#FFF0A8', '#C08A00'] : a >= 2 ? ['#FFFFFF', '#8E9AA8'] : ['#F7DDB4', '#B27A42'];
    g.fillStyle = linear(-8, -8, 6, 8, [[0, F1[0]], [1, F1[1]]]); sz_kreis(g, -3, 0, r); g.fill(); g.stroke(); g.fillStyle = '#5E3A1E'; sz_kreis(g, -3, 0, r - 2.2); g.fill();
    g.fillStyle = radial(-3, 0, 1, r, a >= 3 ? [[0, '#D9A870'], [1, '#8A5628']] : [[0, '#FFF9E8'], [1, '#EBCB94']], -6, -3); g.beginPath(); for (let i = 0; i < 9; i++) { const w = i * .698, q = r - 2.8 + (i % 2) * 1; g.lineTo(-3 + Math.cos(w) * q, Math.sin(w) * q); } g.closePath(); g.fill();
    if (a >= 3) { g.fillStyle = '#3A2010'; for (let i = 0; i < 7; i++) { sz_oval(g, -3 + Math.cos(i * 2.4) * i * .9, Math.sin(i * 2.4) * i * .9, 1.3, .8, i); g.fill(); } }
    else { g.fillStyle = 'rgba(190,140,80,.5)'; sz_kreis(g, -5, 2, 1.3); g.fill(); sz_kreis(g, 0, -2.5, 1); g.fill(); }
  },
  katze(g, a, b){
    const F1 = b >= 3 ? ['#8A93A8', '#525A70', '#2C3244'] : a >= 3 ? ['#FFC26A', '#E8842A', '#A84E10'] : ['#FFC890', '#E8944A', '#B0602A'];
    g.strokeStyle = 'rgba(70,30,5,.65)'; g.lineWidth = 1; g.fillStyle = radial(0, 5, 1, 13, [[0, F1[0]], [1, F1[1]]]); sz_oval(g, 0, 6, 9.5, 7); g.fill(); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = F1[0]; sz_oval(g, s * 5, 11, 3, 2.3); g.fill(); g.stroke(); if (a >= 1) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.2; g.beginPath(); for (const q of [-1.4, 0, 1.4]) { g.moveTo(s * 5 + q, 11.8); g.lineTo(s * 5 + q, 14.2); } g.stroke(); g.strokeStyle = 'rgba(70,30,5,.65)'; g.lineWidth = 1; } }
    for (const s of [-1, 1]) { g.fillStyle = F1[1]; g.beginPath(); g.moveTo(s * 9.6, -4); g.lineTo(s * 9, -15); g.lineTo(s * 2, -10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#FFB9BC'; g.beginPath(); g.moveTo(s * 8, -6.5); g.lineTo(s * 8, -12.4); g.lineTo(s * 4, -9.6); g.closePath(); g.fill(); }
    g.fillStyle = radial(0, -4, 1, 12, [[0, F1[0]], [1, F1[1]]], -3, -8); sz_oval(g, 0, -3, 10.4, 8.8); g.fill(); g.stroke();
    g.strokeStyle = F1[2]; g.lineWidth = 1.6; g.beginPath(); for (const q of [-3, 0, 3]) { g.moveTo(q, -11.2 + Math.abs(q) * .2); g.lineTo(q * .8, -8); } g.moveTo(-9.8, -3); g.lineTo(-7.4, -2.6); g.moveTo(9.8, -3); g.lineTo(7.4, -2.6); g.stroke();
    g.fillStyle = '#FFF6E4'; sz_oval(g, 0, .6, 4.6, 3.2); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = b >= 2 ? '#C8F75A' : '#FFFFFF'; sz_oval(g, s * 4.3, -3.8, 2.6, 2.9); g.fill(); g.fillStyle = '#1E1418'; sz_oval(g, s * 4.1, -3.6, b >= 2 ? 1 : 1.6, 2.3); g.fill(); g.fillStyle = '#FFFFFF'; sz_kreis(g, s * 4.1 + .6, -4.6, .7); g.fill(); }
    g.fillStyle = '#F0606E'; g.beginPath(); g.moveTo(-1.6, -.8); g.lineTo(1.6, -.8); g.lineTo(0, .9); g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,30,10,.8)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-2, 2.2); g.quadraticCurveTo(-1, 3, 0, 1.4); g.quadraticCurveTo(1, 3, 2, 2.2); g.stroke();
    if (b >= 1) { g.fillStyle = '#2E86C8'; g.beginPath(); g.moveTo(-7, 4.4); g.quadraticCurveTo(0, 8.2, 7, 4.4); g.lineTo(6.6, 6.6); g.quadraticCurveTo(0, 10.4, -6.6, 6.6); g.closePath(); g.fill(); g.fillStyle = '#FFC72C'; sz_kreis(g, 0, 8.4, 1.8); g.fill(); }
    if (a >= 4) { g.fillStyle = '#FFC72C'; g.strokeStyle = '#8A5A00'; g.lineWidth = .9; g.beginPath(); g.moveTo(-6, -10); g.lineTo(-7, -17); g.lineTo(-3, -13.4); g.lineTo(0, -18.6); g.lineTo(3, -13.4); g.lineTo(7, -17); g.lineTo(6, -10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#E0452E'; sz_kreis(g, 0, -13, 1.4); g.fill(); }
    if (b >= 4) { g.fillStyle = '#1E2230'; g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(0, -9, 10, -6); g.lineTo(10, -2); g.quadraticCurveTo(0, -4, -10, -2); g.closePath(); g.fill(); for (const s of [-1, 1]) { g.fillStyle = '#C8F75A'; sz_oval(g, s * 4.3, -4.4, 2.3, 1.4); g.fill(); } }
  },
  ofen(g, a, b){
    const l = Math.max(a, b), f = l >= 4 ? ['#FFE48A', '#B57A10'] : l >= 3 ? ['#D8E0E8', '#7C8896'] : ['#D8754A', '#8E3E1C'], w = 11 + b * .5;
    g.strokeStyle = 'rgba(50,20,5,.75)'; g.lineWidth = 1.1; g.fillStyle = linear(0, -12, 0, 12, [[0, f[0]], [1, f[1]]]); g.beginPath(); g.moveTo(-w, 11); g.lineTo(-w, -2); g.quadraticCurveTo(-w, -12, 0, -12); g.quadraticCurveTo(w, -12, w, -2); g.lineTo(w, 11); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = f[1]; sz_rr(g, -3, -17, 6, 6, 1.5); g.fill(); g.stroke();
    const m = b >= 4 ? 2 : 1; for (let i = 0; i < m; i++) { const y = m > 1 ? -5 + i * 9 : 0, h = m > 1 ? 7 : 15; g.fillStyle = radial(0, y + h * .5, 1, 9, [[0, '#FFF6B0'], [.5, a >= 3 ? '#FF7A1E' : '#FFA82E'], [1, '#6E1E08']]); g.beginPath(); g.moveTo(-7.5, y + h * .55); g.quadraticCurveTo(-7.5, y - h * .5, 0, y - h * .5); g.quadraticCurveTo(7.5, y - h * .5, 7.5, y + h * .55); g.closePath(); g.fill(); g.stroke(); }
    if (a >= 1) for (let i = 0; i < 1 + a; i++) { const px = (i - a / 2) * 3.4; g.fillStyle = i % 2 ? '#FFE27A' : '#FF8A2E'; g.beginPath(); g.moveTo(px - 2, 8); g.quadraticCurveTo(px - 1.6, 3, px, 0 - (i % 2) * 2); g.quadraticCurveTo(px + 1.6, 3, px + 2, 8); g.closePath(); g.fill(); }
    if (b >= 1) { g.strokeStyle = '#BFE4FA'; g.lineWidth = 1.5; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 13, -4, 3 + b * .5, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.4); g.stroke(); } }
  },
  kuehl(g, a, b){
    const l = Math.max(a, b), h = 24 + a, f = l >= 4 ? ['#FFFFFF', '#5CB8E8'] : l >= 3 ? ['#F2FBFF', '#8FC4DE'] : ['#FFFFFF', '#A9BECB'];
    g.strokeStyle = 'rgba(20,50,75,.75)'; g.lineWidth = 1.1; g.fillStyle = linear(-10, 0, 10, 0, [[0, f[0]], [1, f[1]]]); sz_rr(g, -10, -h / 2, 20, h, 3); g.fill(); g.stroke(); g.fillStyle = '#CFEFFD'; sz_rr(g, -7, -h / 2 + 3, 14, h * .5, 2); g.fill(); g.stroke();
    g.strokeStyle = a >= 3 ? '#1F6CA8' : '#4FA8E0'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const w = i * 1.047, r = 4.4 + a * .4; g.beginPath(); g.moveTo(Math.cos(w) * r, -h / 4 + 3 + Math.sin(w) * r); g.lineTo(-Math.cos(w) * r, -h / 4 + 3 - Math.sin(w) * r); g.stroke(); }
    g.fillStyle = '#5E6E7A'; sz_rr(g, 5, 3, 2, 7, 1); g.fill(); if (b >= 1) for (let i = 0; i < Math.min(2, b); i++) { g.fillStyle = '#2E86C8'; sz_kreis(g, -5 + i * 6, h / 2 - 5, 2.8); g.fill(); g.stroke(); }
    if (a >= 2) for (let i = 0; i < 2 + a; i++) { const px = -9 + i * 18 / (1 + a); g.fillStyle = '#E9FBFF'; g.beginPath(); g.moveTo(px - 2, -h / 2); g.lineTo(px, -h / 2 - 5 - (i % 2) * 2); g.lineTo(px + 2, -h / 2); g.closePath(); g.fill(); g.stroke(); }
  },
  korn(g, a, b){
    g.strokeStyle = 'rgba(80,45,10,.7)'; g.lineWidth = 1.1;
    const s = 1 + a * .06; g.save(); g.scale(s, s);
    g.fillStyle = radial(0, 2, 2, 14, [[0, '#FFF6E0'], [.6, '#E6CD9C'], [1, '#B08A50']], -4, -3); g.beginPath(); g.moveTo(-8, -5); g.quadraticCurveTo(-13, 4, -9, 11); g.quadraticCurveTo(0, 14, 9, 11); g.quadraticCurveTo(13, 4, 8, -5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = a >= 3 ? '#FFD23E' : '#E3A928'; for (let i = 0; i < 9; i++) { sz_oval(g, -6 + (i % 5) * 3, -5 - Math.floor(i / 5) * 2.4 - (i % 2), 2.4, 1.7, i); g.fill(); g.stroke(); }
    g.fillStyle = '#C5432C'; sz_rr(g, -6, 1, 12, 7, 2); g.fill(); g.fillStyle = '#FFE9B0'; for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { sz_oval(g, q * 1.6, 5.6 - i * 2.4, 1.1, 1.7, q * .5); g.fill(); }
    if (b >= 2) { g.fillStyle = '#FFC72C'; g.strokeStyle = '#8A5A00'; sz_kreis(g, 8, -6, 4); g.fill(); g.stroke(); g.fillStyle = '#8A5A00'; sz_oval(g, 8, -6, 1.2, 2.2, .4); g.fill(); }
    if (b >= 3) { g.strokeStyle = 'rgba(30,60,90,.7)'; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#2E86C8'; g.beginPath(); g.moveTo(-12 + i * 6, -14); g.lineTo(-6 + i * 6, -14); g.lineTo(-6 + i * 6, -9); g.quadraticCurveTo(-9 + i * 6, -6.4, -12 + i * 6, -9); g.closePath(); g.fill(); g.stroke(); } }
    g.restore();
  },
};
const SZ_DREHT = { falle: true, kleber: true, teig: true };
/** Falle malen. f.a und f.b = Ausbau-Stufen der beiden Wege. modus 'icon' = nur das Bild für Knöpfe */
function sz_falleMalen(f, zeit, modus){
  const a = f.a || 0, b = f.b || 0, l = Math.max(a, b), ein = f.ein === undefined ? 1 : f.ein, icon = modus === 'icon';
  const drei = SPIELE.schutz.drei, foto = drei && icon && DREI.schutz.foto(f); if (foto) { x.drawImage(foto, f.x - 21, f.y - 23, 42, 42); return; }
  if (!drei || icon) {
  const auf = (ein < 1 ? Math.max(.2, ease.feder(ein)) : 1) * (icon ? 1 : .98 + l * .045);
  x.save(); x.translate(f.x, f.y); x.scale(auf, auf);
  if (f.art === 'teigi') {
    const st = f.st || 1, sl = st >= 10 ? 4 : st >= 7 ? 3 : st >= 4 ? 2 : st >= 2 ? 1 : 0;
    if (!icon) sz_stempel(sz_bild('sockel' + sl, 46, (g) => sz_sockel(g, sl)), 0, 0);
    const h = Math.max(0, f.rueck || 0); teigi(0, 13 - h * 4, icon ? 34 : 35 + st * .5, { squash: 1 + (h > .5 ? .1 : 0), rot: icon ? 0 : Math.sin(zeit * 2.4) * .04 });
    x.restore(); return;
  }
  if (!icon) sz_stempel(sz_bild('sockel' + l, 46, (g) => sz_sockel(g, l)), 0, 0);
  const bild = sz_bild(f.art + a + b, 50, (g) => SZ_AUFBAU[f.art](g, a, b)), r = f.rueck || 0;
  if (f.art === 'licht') { const pu = .7 + .3 * Math.sin(zeit * 4 + f.x), gr = 15 + b * 3 + a * 2; x.fillStyle = radial(0, -3, 0, gr, [[0, a >= 3 ? `rgba(150,205,255,${.75 * pu})` : `rgba(255,232,120,${.7 * pu})`], [1, 'rgba(255,232,120,0)']]); x.beginPath(); x.arc(0, -3, gr, 0, 7); x.fill(); }
  if (f.art === 'korn' && a >= 4) { x.save(); x.translate(0, -8); x.rotate(zeit * 1.2); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = '#FFF6E4'; x.strokeStyle = '#7A4418'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -1.4); x.lineTo(15, -4); x.lineTo(15, 1.6); x.closePath(); x.fill(); x.stroke(); } x.fillStyle = '#C5432C'; sz_kreis(x, 0, 0, 2.6); x.fill(); x.restore(); }
  if (f.art === 'katze') {
    const sw = Math.sin(zeit * 3 + f.x);
    if (!icon) { x.strokeStyle = b >= 3 ? '#525A70' : '#E08A3E'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(5, 9); x.quadraticCurveTo(15, 12, 14 + sw * 2, 2 - sw * 2); x.stroke(); }
    if (f.sprung) x.globalAlpha = .25;
    sz_stempel(bild, 0, -1 + (icon ? 1 : Math.sin(zeit * 2 + f.x) * .5));
  } else if (SZ_DREHT[f.art]) { x.rotate(icon ? -.5 : f.dreh || 0); x.scale(1 - r * .12, 1 + r * .1); sz_stempel(bild, -r * 4, 0); }
  else { x.scale(1 + r * .08, 1 - r * .06); if (f.art === 'minz') x.rotate(Math.sin(zeit * 1.8 + f.x) * .05); sz_stempel(bild, 0, 0); }
  x.restore();
  }
  // Stufen-Punkte: links orange (Weg 1), rechts blau (Weg 2)
  if (!icon && a + b) for (let w = 0; w < 2; w++) for (let i = 0; i < (w ? b : a); i++) { const px = f.x + (w ? 1 : -1) * (3.5 + i * 5), py = f.y + 17 + l * .7; x.fillStyle = '#FFFBF2'; sz_kreis(x, px, py, 2.9); x.fill(); x.fillStyle = SZ_WEGFARBE[w][1]; sz_kreis(x, px, py, 2.1); x.fill(); }
}
/** Goldähre: Mitte (0, 0), etwa 46 px hoch */
function sz_goldAehre(){
  x.lineCap = 'round';
  x.strokeStyle = '#7A4F00'; x.lineWidth = 4; x.beginPath(); x.moveTo(2, 24); x.quadraticCurveTo(0, 8, 0, -16); x.stroke();
  x.strokeStyle = '#E0A526'; x.lineWidth = 2.2; x.stroke();
  const korn = (kx, ky, w) => { x.save(); x.translate(kx, ky); x.rotate(w); x.fillStyle = linear(-4, -7, 4, 7, [[0, '#FFF1B8'], [.5, '#FFC72C'], [1, '#C98A00']]); x.strokeStyle = '#7A4F00'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, 0, 4, 7, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,240,.8)'; x.beginPath(); x.ellipse(-1.2, -2.5, 1.2, 2.4, 0, 0, 7); x.fill(); x.restore(); };
  for (let i = 0; i < 4; i++) { const ky = 8 - i * 7.5; korn(-5, ky, -.45); korn(5, ky, .45); }
  korn(0, -22, 0);
  x.strokeStyle = 'rgba(201,138,0,.8)'; x.lineWidth = 1; for (let i = 0; i < 4; i++) { const ky = 4 - i * 7.5; x.beginPath(); x.moveTo(-7, ky - 6); x.lineTo(-12, ky - 14); x.moveTo(7, ky - 6); x.lineTo(12, ky - 14); x.stroke(); }
}
function sz_kornIcon(px, py, s){ sz_stempelKlein(sz_bild('korn-klein', 18, (g) => { g.rotate(.45); g.fillStyle = linear(-4, -7, 4, 7, [[0, '#FFD970'], [1, '#B9800E']]); sz_oval(g, 0, 0, 4.2, 7); g.fill(); g.strokeStyle = '#8A5A00'; g.lineWidth = .8; g.stroke(); g.strokeStyle = 'rgba(255,245,200,.95)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -4); g.quadraticCurveTo(1, 0, 0, 4); g.stroke(); }), px, py, s); }
const sz_stempelKlein = (b, px, py, s) => x.drawImage(b, px - b.gr * s / 2, py - b.gr * s / 2, b.gr * s, b.gr * s);
