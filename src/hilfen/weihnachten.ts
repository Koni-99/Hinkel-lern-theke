// ═══ Version 306: Weihnachtsware wird nur vom 1. Oktober bis 24. Dezember abgefragt (Wunsch des Nutzers) ═══
// Nachschlagen und Steckbriefe zeigen sie das ganze Jahr. Quiz, Prüfung und Spiele fragen nur in dieser Zeit danach.

export const WEIHNACHTS_GRUPPE = 'Weihnachtsgebäck';

/** 1. Oktober bis einschließlich 24. Dezember */
export const istWeihnachtszeit = (d = new Date()) => d.getMonth() === 9 || d.getMonth() === 10 || (d.getMonth() === 11 && d.getDate() <= 24);

/** Adventskalender: Vorschau ab 20. November, danach bis einschließlich 24. Dezember, dann ist er weg */
export const adventSichtbar = (d = new Date()) => (d.getMonth() === 10 && d.getDate() >= 20) || (d.getMonth() === 11 && d.getDate() <= 24);

/** Darf ein Spiel heute nach diesem Produkt fragen? */
export const jetztDran = (p: { group: string }, d = new Date()) => p.group !== WEIHNACHTS_GRUPPE || istWeihnachtszeit(d);

// Fragen ohne festes Produkt (Prüfung, eigene Fragen des Ausbilders) am Fragetext erkennen
const TEXT = /weihnacht|advent|stollen|spekulatius|lebkuchen|printe|zimtstern|zimtmond|spitzkuchen|mandelsplitter|dominostein/i;

/** Dreht sich die Frage um Weihnachtsware? Steht sie nur in den Antworten, zählt das nicht. */
export function istWeihnachtsFrage(q: { product?: string; question?: string }, namen: Set<string>): boolean {
  return (!!q.product && namen.has(q.product)) || TEXT.test(String(q.question || ''));
}
export const weihnachtsNamen = (produkte: { name: string; group: string; aliases?: string[] }[]) =>
  new Set(produkte.filter((p) => p.group === WEIHNACHTS_GRUPPE).flatMap((p) => [p.name, ...(p.aliases || [])]));
