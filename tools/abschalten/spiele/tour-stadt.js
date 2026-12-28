// ═══ Lieferwagen-Tour, Version 311: Düsseldorfer Strecken und Garage ═══
/** Was links und rechts der Straße steht: h: = Häuser, hecke, gel = Geländer; wasser: 1 = auf dieser Seite Wasser */
const TOUR_SEITE = {
  altstadt: { l: 'h:altstadt', r: 'h:altstadt' }, laden: { l: 'h:laden', r: 'h:laden' }, park: { l: 'hecke', r: 'hecke' }, bruecke: { l: 'gel', r: 'gel', wl: 1, wr: 1 },
  rheinufer: { l: 'gel', r: 'h:oberkassel', wl: 1 }, hafen: { l: 'h:hafen', r: 'h:hafen' }, koe: { l: 'h:koe', r: 'gel', wr: 1 }, oberkassel: { l: 'h:oberkassel', r: 'h:oberkassel' },
};
const tour_seite = (ort, s) => (TOUR_SEITE[ort] || TOUR_SEITE.altstadt)[s < 0 ? 'l' : 'r'];
const tour_nass = (ort, s) => !!(TOUR_SEITE[ort] || {})[s < 0 ? 'wl' : 'wr'];
const TOUR_WAND = { koe: ['#EDE4D0', '#D9CDB6', '#E6DCCB', '#CFC6B8', '#F1EADB'], hafen: ['#F2F2EE', '#B9C2C8', '#B4573F', '#DDE3E6', '#8E9AA2'], oberkassel: ['#F0D9B8', '#D8E0D2', '#EBC7BC', '#CFDCE6', '#F3E8CC'] };
/** Hauswände für Kö, Medienhafen und Oberkassel (oben 38 Punkte Dach, wie tour_hausTex) */
function tour_hausNeu(ort, i){
  const b = 250, h = ort === 'hafen' ? 330 + (i * 53) % 90 : 290 + (i * 37) % 50;
  return tour_leinwand(b, h, (g) => {
    const wand = TOUR_WAND[ort][i % 5]; g.fillStyle = tour_lin(g, 0, 34, 0, h, [[0, tour_hell(wand, .1)], [1, tour_hell(wand, -.14)]]); g.fillRect(0, 34, b, h - 34);
    const glas = (px, py, w, hh, r = 2) => { g.fillStyle = tour_lin(g, px, py, px + w, py + hh, [[0, '#B4D8EA'], [.5, '#5E88A4'], [1, '#33536B']]); tour_rr(g, px, py, w, hh, r); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(px + w * .15, py + hh); g.lineTo(px + w * .5, py); g.lineTo(px + w * .7, py); g.lineTo(px + w * .35, py + hh); g.fill(); };
    if (ort === 'hafen') { // geschwungene, schiefe Fassaden mit vorstehenden Fenstern
      g.fillStyle = tour_hell(wand, -.3); g.fillRect(0, 0, b, 38);
      for (let k = 0; k < 6; k++) { const px = k * 42; g.fillStyle = tour_lin(g, px, 0, px + 42, 0, [[0, 'rgba(255,255,255,.28)'], [.45, 'rgba(255,255,255,0)'], [1, 'rgba(20,30,40,.26)']]); g.fillRect(px, 38, 42, h - 38); }
      for (let r = 0; 52 + r * 46 < h - 100; r++) for (let k = 0; k < 6; k++) { const px = 8 + k * 42 + Math.sin(r * .9 + i) * 4, py = 52 + r * 46 + Math.sin(k * 1.1 + i) * 5; g.save(); g.translate(px + 13, py + 15); g.rotate(Math.sin(r + k + i) * .06); g.fillStyle = i % 5 === 2 ? '#F2E4D8' : '#6E7A82'; g.fillRect(-15, -17, 30, 34); glas(-12, -14, 24, 28, 1); g.restore(); }
      g.fillStyle = '#39434A'; g.fillRect(0, h - 84, b, 84); for (let k = 0; k < 6; k++) glas(8 + k * 40, h - 74, 34, 68, 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, h - 86, b, 3); return;
    }
    const dach = ort === 'koe' ? ['#59626B', '#6A5A4C', '#4E5B66'][i % 3] : ['#8E4431', '#5E6470', '#A3553C'][i % 3]; g.fillStyle = tour_lin(g, 0, 0, 0, 38, [[0, tour_hell(dach, .2)], [1, tour_hell(dach, -.2)]]); g.fillRect(0, 0, b, 38); g.fillStyle = 'rgba(20,10,5,.18)'; for (let r = 0; r < 6; r++) g.fillRect(0, r * 6.4 + 4, b, 1.2);
    g.fillStyle = '#FFFBF0'; g.fillRect(0, 37, b, 6); g.fillStyle = 'rgba(40,20,5,.22)'; g.fillRect(0, 43, b, 4);
    const reihen = Math.floor((h - 145) / 62); for (let r = 0; r < reihen; r++) for (let k = 0; k < 4; k++) {
      const px = 18 + k * 60, py = 58 + r * 62; g.fillStyle = '#FFFFFF'; tour_rr(g, px - 4, py - 4, 38, 50, ort === 'oberkassel' ? 14 : 3); g.fill(); glas(px, py, 30, 42, ort === 'oberkassel' ? 11 : 2); g.fillStyle = '#FFFFFF'; g.fillRect(px + 14, py, 2.2, 42);
      if (ort === 'oberkassel' && r === reihen - 1 || ort === 'koe' && (k + i) % 2 === 0) { g.strokeStyle = '#3A3F45'; g.lineWidth = 1.4; g.strokeRect(px - 6, py + 30, 42, 14); for (let q = 1; q < 7; q++) { g.beginPath(); g.moveTo(px - 6 + q * 6, py + 30); g.lineTo(px - 6 + q * 6, py + 44); g.stroke(); } }
      if (ort === 'oberkassel' && r === 0) { g.strokeStyle = 'rgba(180,140,80,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(px + 15, py - 1, 19, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    }
    const ey = h - 88; if (ort === 'koe') { g.fillStyle = '#2A2622'; g.fillRect(0, ey, b, 88); for (let k = 0; k < 3; k++) { const px = 10 + k * 80; g.fillStyle = tour_lin(g, 0, ey + 20, 0, h, [[0, '#FFF6D8'], [1, '#E8C88C']]); g.fillRect(px, ey + 22, 70, 62); g.fillStyle = ['#7E2B3A', '#2F4A6B', '#3F5E48'][(k + i) % 3]; tour_rr(g, px + 14, ey + 44, 16, 34, 5); g.fill(); tour_rr(g, px + 42, ey + 38, 12, 40, 5); g.fill(); g.fillStyle = '#E8D9B0'; g.beginPath(); g.arc(px + 22, ey + 38, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(px + 8, ey + 84); g.lineTo(px + 28, ey + 22); g.lineTo(px + 38, ey + 22); g.lineTo(px + 18, ey + 84); g.fill(); } g.fillStyle = '#D9B65A'; g.font = '700 15px "Fraunces", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['Mode', 'Schmuck', 'Hüte', 'Uhren', 'Taschen'][i % 5], b / 2, ey + 11); }
    else { g.fillStyle = 'rgba(60,40,20,.16)'; g.fillRect(0, ey, b, 88); g.fillStyle = '#5E3A20'; tour_rr(g, 100, ey + 12, 46, 78, 20); g.fill(); g.fillStyle = '#8E5A2C'; tour_rr(g, 106, ey + 20, 34, 70, 14); g.fill(); glas(114, ey + 28, 18, 22, 8); for (const px of [24, 176]) { g.fillStyle = '#FFFFFF'; tour_rr(g, px - 4, ey + 12, 54, 54, 16); g.fill(); glas(px, ey + 16, 46, 46, 13); g.fillStyle = '#3F8F4E'; tour_rr(g, px - 2, ey + 64, 50, 9, 4); g.fill(); for (let q = 0; q < 6; q++) { g.fillStyle = ['#E88AB0', '#FFC72C', '#FFFFFF'][(q + i) % 3]; g.beginPath(); g.arc(px + 4 + q * 8, ey + 63, 3.6, 0, 7); g.fill(); } } }
  }, 1.6);
}
/** Rheinturm: steht am Rheinufer und am Medienhafen hinter den Häusern */
function tour_turmBild(){ return tour_leinwand(120, 460, (g) => { g.fillStyle = tour_lin(g, 50, 0, 70, 0, [[0, '#8E979E'], [.4, '#E9EEF1'], [1, '#7C868E']]); g.beginPath(); g.moveTo(48, 460); g.lineTo(54, 130); g.lineTo(66, 130); g.lineTo(72, 460); g.fill(); g.fillStyle = '#C9D2D8'; g.beginPath(); g.moveTo(54, 150); g.lineTo(22, 104); g.lineTo(98, 104); g.lineTo(66, 150); g.fill(); g.fillStyle = tour_lin(g, 18, 0, 102, 0, [[0, '#5E7C92'], [.4, '#BFE0F2'], [1, '#46637A']]); g.fillRect(18, 88, 84, 17); g.fillStyle = '#DDE4E8'; g.fillRect(26, 78, 68, 10); g.fillStyle = '#A9B4BC'; g.fillRect(50, 60, 20, 18); g.fillRect(57.5, 6, 5, 56); g.fillStyle = '#D0453A'; g.fillRect(57.5, 6, 5, 12); g.fillStyle = '#FFD98A'; for (let k = 0; k < 14; k++) g.fillRect(58.4, 170 + k * 18, 3, 5); }, 1.6); }

// ═══ Garage: neue Wagen und Farben für ausgelieferte Filialen (nur Aussehen, keine Vorteile im Rekord) ═══
const TOUR_WAGEN = [{ k: 'liefer', n: 'Lieferwagen', ab: 0 }, { k: 'oldie', n: 'Oldtimer', ab: 12 }, { k: 'strom', n: 'E-Transporter', ab: 35 }];
const TOUR_LACK = [{ k: 'gelb', n: 'Hinkel-Gelb', f: '#FFC21A', ab: 0 }, { k: 'creme', n: 'Creme', f: '#F6E7C4', ab: 5 }, { k: 'rot', n: 'Kirschrot', f: '#C8372A', ab: 15 }, { k: 'gruen', n: 'Waldgrün', f: '#3E7D4C', ab: 25 }, { k: 'blau', n: 'Rheinblau', f: '#2F6FA8', ab: 45 }, { k: 'braun', n: 'Kruste', f: '#8A5429', ab: 70 }];
const tour_gKey = () => `lt_ab_garage_${WER}`, tour_filialen = () => ERF.tour || 0;
function tour_garage(){ let g = {}; try { g = JSON.parse(localStorage.getItem(tour_gKey()) || '{}') || {}; } catch {} const n = tour_filialen(), w = TOUR_WAGEN.find((q) => q.k === g.w && q.ab <= n) || TOUR_WAGEN[0], l = TOUR_LACK.find((q) => q.k === g.l && q.ab <= n) || TOUR_LACK[0]; return { w: w.k, l: l.k, f: l.f }; }
function tour_garageSetzen(teil, k){ const g = tour_garage(), liste = teil === 'w' ? TOUR_WAGEN : TOUR_LACK, q = liste.find((o) => o.k === k); if (!q || q.ab > tour_filialen()) return false; try { localStorage.setItem(tour_gKey(), JSON.stringify({ w: g.w, l: g.l, [teil]: k })); } catch {} return true; }
/** Karte „Garage“ über der Startkarte */
function tour_garageZeigen(){
  const n = tour_filialen(), g = tour_garage(), knopf = (teil, q, an) => `<button type="button" data-t="${teil}" data-k="${q.k}" aria-pressed="${an}" ${q.ab > n ? 'disabled' : ''}>${teil === 'l' ? `<i style="background:${q.f}"></i>` : ''}<span>${q.n}${q.ab > n ? `<small>ab ${q.ab} Filialen</small>` : ''}</span></button>`;
  ueber.innerHTML = `<div class="karte garage"><h2>Garage</h2><canvas width="288" height="304" aria-label="Dein Wagen"></canvas><p>Du hast schon ${n} ${n === 1 ? 'Filiale' : 'Filialen'} beliefert.</p><div class="wahl2" role="group" aria-label="Wagen">${TOUR_WAGEN.map((q) => knopf('w', q, q.k === g.w)).join('')}</div><div class="wahl2" role="group" aria-label="Farbe">${TOUR_LACK.map((q) => knopf('l', q, q.k === g.l)).join('')}</div><button class="los">Fertig</button></div>`;
  const b = tour_wagenHinten(g), c = ueber.querySelector('canvas').getContext('2d'); c.drawImage(b, 0, 0, 288, 304);
  ueber.querySelectorAll('.wahl2 button').forEach((q) => q.addEventListener('click', () => { if (tour_garageSetzen(q.dataset.t, q.dataset.k)) tour_garageZeigen(); }));
  ueber.querySelector('.los').addEventListener('click', () => zeigeStart());
}
/** Hausnummern über den drei Spuren und das Schild an der Gabelung */
function tour_nummern(adr, z, d3){ if (!adr || z < -40 || z > 1500) return; for (const s of [0, 1, 2]) { const [px, py, m] = tour_P(tour_wx(s), 168, z), gr = Math.max(.34, m); x.globalAlpha = tour_nebel(z); x.fillStyle = '#1F4E8C'; rr(px - 34 * gr, py - 19 * gr, 68 * gr, 38 * gr, 6 * gr); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.4 * gr; x.stroke(); text(String(adr.nr[s]), px, py + gr, { gr: 27 * gr, farbe: '#FFFFFF', schat: false }); } x.globalAlpha = 1; void d3; }
function tour_gabelMalen(z){
  if (z < -120 || z > TOUR_CAM.weit) return; x.globalAlpha = tour_nebel(z);
  for (const [s, t1, t2, f] of [[-1, 'Umweg', 'ruhig', '#3F8F4E'], [1, 'Abkürzung', 'doppelt', '#C8372A']]) { const [px, py, m] = tour_P(s * 104, 176, z), [fx, fy] = tour_P(s * 158, 0, z), gr = Math.max(.24, m); x.fillStyle = '#6E7984'; x.fillRect(fx - 3 * m, py, 6 * m, fy - py); x.fillStyle = f; rr(px - 62 * gr, py - 30 * gr, 124 * gr, 60 * gr, 8 * gr); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3 * gr; x.stroke(); if (gr > .26 || z < 1400) { text(t1, px, py - 10 * gr, { gr: 22 * gr, farbe: '#FFFFFF', schat: false }); text(t2, px, py + 14 * gr, { gr: 17 * gr, farbe: '#FFF1C2', schat: false }); } }
  x.globalAlpha = 1;
}
