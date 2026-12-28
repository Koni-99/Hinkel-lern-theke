// ═══ Brot-Stapler, Version 312: Turm des Tages (für alle gleich, jeden Tag neu) ═══
/** Bestenliste des Tages von der App: [{ name, punkte, ich }] */
let TAGESTURM = [];
const stap_tagKey = () => 'lt_ab_turmtag_' + WER;
const stap_tagRekord = () => { try { const d = JSON.parse(localStorage.getItem(stap_tagKey()) || '{}'); return d.t === tagKey() ? Number(d.p) || 0 : 0; } catch { return 0; } };
const stap_tagSamen = () => [...tagKey()].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function stap_tagMelden(p){ if (p <= stap_tagRekord()) return; try { localStorage.setItem(stap_tagKey(), JSON.stringify({ t: tagKey(), p })); } catch {} nachAussen({ typ: 'lt-abschalten-tag', tag: tagKey(), punkte: p }); }
function stap_tagesliste(){ const ich = stap_tagRekord(), l = TAGESTURM.filter((q) => !q.ich).concat(ich ? [{ name: 'Du', punkte: ich, ich: true }] : []); return l.sort((a, b) => b.punkte - a.punkte).slice(0, 5); }
function stap_tagZeigen(){
  const l = stap_tagesliste(), d = new Date();
  ueber.innerHTML = `<div class="karte turmtag"><span class="marke gold">${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</span><h2>Turm des Tages</h2><p>Heute bekommen alle genau dieselben Brote in derselben Reihenfolge, ohne Karten und ohne Fragen. Wer baut am höchsten?</p>${l.length ? `<ol>${l.map((q) => `<li${q.ich ? ' class="ich"' : ''}><span>${sicher(q.name)}</span><b>${q.punkte.toLocaleString('de-DE')}</b></li>`).join('')}</ol>` : '<p>Heute hat noch niemand gebaut.</p>'}<button class="los">Los geht's</button><button class="neu-an" type="button">Zurück</button></div>`;
  ueber.querySelector('.los').addEventListener('click', () => { modusSetzen('normal'); SPIELE.stapler.tagWunsch = true; starten(); });
  ueber.querySelector('.neu-an').addEventListener('click', () => zeigeStart());
}
