// ═══ Version 251: Suche überall (Lupe oben) ═══
// Sucht in Produkten (Steckbriefe), Quizfragen, Hilfe-Themen und Seiten. Alles im Gerät, nichts wird gespeichert.

export const suchNorm = (s: string) => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();

/** Passt der Text zu allen Suchwörtern? Ergebnis: 0 = nein, sonst je höher, desto besser */
export function treffer(text: string, suche: string, titel = ''): number {
  const w = suchNorm(suche).split(' ').filter(Boolean);
  if (!w.length) return 0;
  const t = ' ' + suchNorm(titel + ' ' + text) + ' ', ti = ' ' + suchNorm(titel) + ' ';
  if (!w.every((x) => t.includes(x))) return 0;
  let p = 1;
  w.forEach((x) => { if (ti.includes(' ' + x)) p += 3; else if (ti.includes(x)) p += 2; if (t.includes(' ' + x)) p += 1; });
  if (ti.trim() === suchNorm(suche)) p += 10;
  return p;
}

/** Die besten Funde (höchstens max) */
export function suchen<T>(liste: T[], suche: string, text: (x: T) => string, titel: (x: T) => string, max = 8): T[] {
  return liste.map((wert) => ({ wert, punkte: treffer(text(wert), suche, titel(wert)) })).filter((f) => f.punkte > 0)
    .sort((a, b) => b.punkte - a.punkte).slice(0, max).map((f) => f.wert);
}

// ── Version 315: Tippfehler verzeihen („Rogenbrot“) ──
/** Wie viele Buchstaben muss man ändern, damit wort irgendwo in text vorkommt? */
function abstand(wort: string, text: string): number {
  let zeile = new Array(text.length + 1).fill(0);
  for (let i = 1; i <= wort.length; i++) {
    const neu = [i];
    for (let j = 1; j <= text.length; j++) neu[j] = Math.min(zeile[j] + 1, neu[j - 1] + 1, zeile[j - 1] + (wort[i - 1] === text[j - 1] ? 0 : 1));
    zeile = neu;
  }
  return Math.min(...zeile);
}
/** Ähnliche Namen, wenn die genaue Suche nichts findet. Nur Namen, nie Zutaten oder Allergene: dort wäre Raten gefährlich. */
export function aehnliche<T>(liste: T[], suche: string, namen: (x: T) => string, max = 8): T[] {
  const w = suchNorm(suche).split(' ').filter(Boolean);
  if (!w.length || !w.some((x) => x.length >= 4) || w.some((x) => /^(ohne|frei|kein\w*)$|frei$|allerg|vertraeg|zoelia|glut|lakto/.test(x))) return [];
  return liste.map((wert) => {
    const n = suchNorm(namen(wert)), t = `${n} ${n.replace(/ /g, '')}`; let fehler = 0;
    for (const x of w) { const kurz = x.replace(/brote?$/, ''), d = kurz.length >= 5 && kurz !== x ? Math.min(abstand(x, t), abstand(kurz, t) + (abstand(kurz, t) > 1 ? 9 : 0)) : abstand(x, t); if (d > (x.length >= 8 ? 2 : x.length >= 4 ? 1 : 0)) return { wert, fehler: 99 }; fehler += d + (n.split(' ').some((y) => y.startsWith(x.slice(0, 2))) ? 0 : 0.5); }
    return { wert, fehler };
  }).filter((f, _i, alle) => f.fehler < 99 && f.fehler === Math.min(...alle.map((a) => a.fehler))).slice(0, max).map((f) => f.wert);
}

// ── Version 301: Allergene in der Suche ──
const ALLERGEN_WORTE: [RegExp, RegExp, string][] = [
  [/^(gluten\w*|zoeliakie)$/, /gluten/i, 'Gluten'], [/^(milch\w*|laktose\w*|lactose\w*)$/, /milch/i, 'Milch'], [/^(ei|eier|eifrei|eierfrei)$/, /^eier/i, 'Ei'],
  [/^(nuss|nuesse|nuessen|nussfrei|schalenfruechte|mandeln?|haselnuesse|walnuesse|pistazien?)$/, /schalenfr/i, 'Nüsse'], [/^(soja|sojafrei)$/, /soja/i, 'Soja'], [/^(sesam|sesamfrei)$/, /sesam/i, 'Sesam'],
  [/^(senf|senffrei)$/, /senf/i, 'Senf'], [/^(sellerie|selleriefrei)$/, /sellerie/i, 'Sellerie'],
];
/** Fragt die Suche nach einem Allergen? ohne = „ohne Milch“, „laktosefrei“, „Zöliakie“, „Milchallergie“ */
export function allergenFrage(suche: string): { name: string; art: RegExp; ohne: boolean } | null {
  const w = suchNorm(suche).split(' ').filter((x) => x && !['hat', 'mit', 'enthaelt', 'was', 'ist', 'ein', 'eine', 'kein', 'keine', 'produkt', 'produkte'].includes(x) || /^kein/.test(x));
  const ohne = w.some((x) => /^(ohne|frei|kein|keine|keinen|allergie|allergisch|unvertraeglich\w*)$/.test(x) || /(frei|allergie|unvertraeglichkeit|intoleranz)$/.test(x) || x === 'zoeliakie');
  const rest = w.filter((x) => !/^(ohne|frei|kein|keine|keinen|allergie|allergisch|unvertraeglich\w*)$/.test(x));
  if (rest.length !== 1) { if (!ohne) return null; const f = ALLERGEN_WORTE.find(([re]) => rest.some((x) => re.test(x))); return f ? { name: f[2], art: f[1], ohne } : null; }
  const f = ALLERGEN_WORTE.find(([re]) => re.test(rest[0]));
  return f ? { name: f[2], art: f[1], ohne } : null;
}
export const ALLERGEN_HINWEIS = 'Bei Allergien zeigen wir keine Liste, damit nichts Falsches empfohlen wird. Schau immer im Steckbrief unter „Allergene“ nach. Spuren sind in der Backstube überall möglich.';
