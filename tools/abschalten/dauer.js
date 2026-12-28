// ═══ Version 308: Was über alle Runden bleibt (Erfahrung je Spiel, z. B. die eigene Bäckerei) ═══
// Eine Zahl je Spiel, die nur wächst. Liegt auf dem Gerät und im eigenen Fortschritt (_abErf). Vorteile daraus gibt es nur im Feierabend,
// damit in Normal und Meister für alle dieselben Bedingungen gelten.
let ERF = {};
const erf_key = () => `lt_ab_erf_${WER}`;
function erfHolen(vonApp){ let g = {}; try { g = JSON.parse(localStorage.getItem(erf_key()) || '{}') || {}; } catch {} ERF = {}; for (const k of Object.keys(SPIELE)) ERF[k] = Math.max(0, Math.floor(Math.max(Number(g[k]) || 0, Number(vonApp && vonApp[k]) || 0))); }
function erfPlus(k, n){ n = Math.max(0, Math.round(n)); if (!n) return; ERF[k] = (ERF[k] || 0) + n; try { localStorage.setItem(erf_key(), JSON.stringify(ERF)); } catch {} nachAussen({ typ: 'lt-abschalten-erf', key: k, wert: ERF[k] }); }
/** Stufe aus Erfahrung: die n-te Stufe kostet a + b * n */
function erfStufe(k, a, b, max){ let e = ERF[k] || 0, st = 1; while (st < max && e >= a + b * st) { e -= a + b * st; st++; } return st; }
