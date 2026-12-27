// ═══ Version 303: „Weißt du das noch?“: gelernte Fragen kommen nach Wochen wieder ═══
// Gespeichert wird je Frage nur, wann sie wieder dran ist: progress/<name>/_wieder = { id: 'JJJJ-MM-TT|Stufe' }.
// Der Lernfortschritt sinkt dadurch nie. Wer die Frage nicht mehr weiß, bekommt sie über den Fehler-Stapel wieder.
import { dayKey, shiftDayKey } from '../basis/serie';

export const ABSTAND = [30, 90];
type Merker = Record<string, string>;

/** Nach einer Antwort: gibt den neuen Merker zurück. warGelernt = schon vorher einmal richtig, imStapel = liegt noch im Fehler-Stapel */
export function nachAntwort(alt: Merker | undefined, id: number, richtig: boolean, warGelernt: boolean, imStapel: boolean, heute = dayKey(new Date())): Merker {
  const m: Merker = { ...(alt || {}) }, k = String(id), e = m[k];
  if (!richtig || imStapel) { delete m[k]; return m; }
  if (e && e.slice(0, 10) > heute) return m; // zu früh gesehen: Termin bleibt
  const stufe = e || warGelernt ? 1 : 0;
  m[k] = `${shiftDayKey(ABSTAND[stufe])}|${stufe}`;
  return m;
}

/** Ist die gelernte Frage wieder dran? Ohne Merker wurde sie vor Version 303 gelernt, also auch dran. */
export const wiederDran = (m: Merker | undefined, id: number, heute = dayKey(new Date())) => { const e = (m || {})[String(id)]; return !e || e.slice(0, 10) <= heute; };
