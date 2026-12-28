// ═══ Version 299: Runde später weiterspielen und sechs feste Ziele je Spiel ═══
// Stand: Spiele mit sichern() und laden(d) rufen standSpeichern() an ruhigen Stellen auf. Liegt nur auf diesem Gerät, je Mitarbeiter (WER).
let WER = '';
const stand_key = (k) => `lt_ab_stand_${WER}_${k}`;
function standLesen(k = spiel.key){ if ((imRahmen && !WER) || !SPIELE[k].laden) return null; try { const d = JSON.parse(localStorage.getItem(stand_key(k)) || 'null'); return d && d.v === 1 && d.d ? d : null; } catch { return null; } }
function standWeg(k = spiel.key){ try { localStorage.removeItem(stand_key(k)); } catch {} }
function standSpeichern(){
  if (!laeuft || !spiel.sichern || (imRahmen && !WER)) return; const d = spiel.sichern(); if (!d) return;
  try { localStorage.setItem(stand_key(spiel.key), JSON.stringify({ v: 1, d, gem: rundeGemuetlich, meister: rundeMeister, stat: RUNDE_STAT, text: spiel.standText(), zeit: spielZeit })); } catch {}
}
function fortsetzen(){
  const s = standLesen(); if (!s) { starten(); return; }
  const merk = [GEMUETLICH, MEISTER]; GEMUETLICH = !!s.gem; MEISTER = !!s.meister; starten(true); [GEMUETLICH, MEISTER] = merk; RUNDE_STAT = s.stat || {}; spielZeit = s.zeit || 0;
  try { spiel.laden(s.d); } catch { standWeg(); starten(); }
}

// Ziele: wert(s, r) liest den Spielstand s und die Zähler der Runde r. Gemütliche Runden zählen nicht. id = Spiel + Nummer (nie umsortieren)
const ZIEL_LISTE = {
  lauf: [['Sammle 60 Körner', (s, r) => r.koerner, 60], ['Spring auf 3 Regale', (s) => s.st && s.st.regal, 3], ['Schaffe 2-mal den Teigi-Rausch', (s) => s.st && s.st.rausch, 2], ['Lauf 800 Meter', (s, r) => r.meter, 800], ['Schaffe eine Körner-Serie ×3', (s) => s.stufe, 3], ['Lauf 1.500 Meter', (s, r) => r.meter, 1500]],
  chaos: [['Verkaufe 30 Backwaren', (s, r) => r.verkauft, 30], ['Backe 20-mal perfekt', (s) => s.perfekt, 20], ['Kaufe zwei neue Öfen', (s) => s.einr && s.einr.ofen, 2], ['Schaffe 5 Tage', (s, r) => r.tage, 5], ['Hol 15 Sterne', (s) => s.sterne, 15], ['Schaffe 8 Tage', (s, r) => r.tage, 8]],
  tour: [['Spring über 10 Hindernisse', (s) => s.st && s.st.sprung, 10], ['Fahr auf 3 Laster-Dächer', (s) => s.st && s.st.dach, 3], ['Beliefere 4 Filialen ohne Unfall', (s, r) => r.ohneUnfall, 4], ['Schaffe 3 kleine Aufträge', (s) => (s.faktor || 1) - 1, 3], ['Sammle 250 Körner', (s) => s.st && s.st.koerner, 250], ['Beliefere 10 Filialen', (s, r) => r.filialen, 10]],
  schutz: [['Schaffe 5 Wellen', (s, r) => r.wellen, 5], ['Baue eine Falle auf Stufe 4 aus', (s) => Math.max(0, ...(s.fallen || []).map((f) => Math.max(f.a, f.b))), 4], ['Bring Teigi auf Stufe 5', (s) => Math.max(0, ...(s.fallen || []).filter((f) => f.art === 'teigi').map((f) => f.st)), 5], ['Schaffe 10 Wellen', (s, r) => r.wellen, 10], ['Vertreibe 300 Schädlinge', (s, r) => r.gefangen, 300], ['Schaffe 20 Wellen', (s, r) => r.wellen, 20]],
  schleuder: [['Verjage 15 Mäuse', (s, r) => r.maeuse, 15], ['Fülle 6 Backformen', (s, r) => r.formen, 6], ['Erreiche das Mehllager', (s) => s.level, 6], ['Hol 12 Sterne in einer Runde', (s, r) => r.sterne, 12], ['Erreiche den Kühlraum', (s) => s.level, 11], ['Erreiche den Dachboden', (s) => s.level, 26]],
  stapler: [['Staple 15 Brote', (s, r) => r.brote, 15], ['Setze 5 Brote perfekt hintereinander', (s, r) => r.perfektFolge, 5], ['Staple 25 Brote', (s, r) => r.brote, 25], ['Setze 8 Brote perfekt hintereinander', (s, r) => r.perfektFolge, 8], ['Staple 40 Brote', (s, r) => r.brote, 40], ['Staple 60 Brote', (s, r) => r.brote, 60]],
};
/** { lauf: { 0: true, … } }, kommt aus der App (eigener Fortschritt) und von diesem Gerät */
let ZIEL_DA = {}, zielNeu = [], zielUhr = 0;
const ziel_key = () => `lt_ab_ziele_${WER}`;
function zieleHolen(vonApp){ let g = {}; try { g = JSON.parse(localStorage.getItem(ziel_key()) || '{}') || {}; } catch {} ZIEL_DA = {}; for (const k of Object.keys(ZIEL_LISTE)) ZIEL_DA[k] = { ...(g[k] || {}), ...((vonApp && vonApp[k]) || {}) }; }
const zielZahl = (k) => ZIEL_LISTE[k].filter((_, i) => ZIEL_DA[k] && ZIEL_DA[k][i]).length;
const zielOffen = (k) => ZIEL_LISTE[k].findIndex((_, i) => !(ZIEL_DA[k] && ZIEL_DA[k][i]));
function zielePruefen(){
  if (rundeGemuetlich) return; const k = spiel.key, da = ZIEL_DA[k] || (ZIEL_DA[k] = {});
  ZIEL_LISTE[k].forEach(([t, wert, n], i) => {
    if (da[i] || !(Number(wert(spiel, RUNDE_STAT)) >= n)) return; da[i] = true; zielNeu.push(t);
    try { localStorage.setItem(ziel_key(), JSON.stringify(ZIEL_DA)); } catch {}
    schwebText(`Ziel ${zielZahl(k)} von 6 geschafft!`, W / 2, 205, '#2F7A3A', 21); teilchen(W / 2, 205, { n: 26, form: 'stern', farben: ['#7DBE6E', '#FFC72C', '#FFFFFF'], tempo: 230 }); brumm(50);
    nachAussen({ typ: 'lt-abschalten-ziel', key: k, nr: i });
  });
}
function zieleTick(dt){ if ((zielUhr -= dt) > 0) return; zielUhr = .4; zielePruefen(); }
function zieleHtml(){
  const k = spiel.key, o = zielOffen(k), n = zielZahl(k);
  return `<div class="ziele"><span class="punkte" aria-hidden="true">${ZIEL_LISTE[k].map((_, i) => `<i class="${ZIEL_DA[k] && ZIEL_DA[k][i] ? 'an' : ''}"></i>`).join('')}</span><span><b>Ziele ${n} von 6:</b> ${o < 0 ? 'Alle geschafft!' : ZIEL_LISTE[k][o][0]}</span></div>`;
}
const zielEndZeile = () => zielNeu.length ? `<span class="zeile" style="color:#2F7A3A">Ziel geschafft: ${zielNeu.slice(-2).join(', ')}</span>` : '';
const zielStil = document.createElement('style');
zielStil.textContent = '.ziele{display:flex;align-items:center;gap:9px;width:100%;padding:6px 12px;border-radius:12px;background:#FFF6DC;border:1.5px solid #F0DDA8;text-align:left;font-size:12.5px;line-height:1.3;color:#2B170A}.ziele b{color:#8A5A0A}.ziele .punkte{flex:0 0 36px;display:grid;grid-template-columns:repeat(3,10px);gap:3px}.ziele i{width:10px;height:10px;border-radius:50%;background:#E8D7B0}.ziele i.an{background:#E0A526;box-shadow:inset 0 0 0 2px #B9800E}'
  + '.ueber .neu-an{border:none;background:transparent;color:#8A6A3A;font:700 14px var(--text);text-decoration:underline;min-height:40px;cursor:pointer}';
document.head.appendChild(zielStil);
zieleHolen();
