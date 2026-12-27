// ───────────── Cloud: Laden und Speichern (Firebase-REST) ─────────────
// Reine Funktionen ohne React. Vorher lag dieser Teil mitten in App.tsx.
import { CloudPayload } from '../types';
import { applyTombstones, dedupeScores, scoreKey } from '../hilfen/zusammenfuehren';
import { hasAdminSession, stripAdminOnly, withAdminAuth, isFirebaseUrl } from '../hilfen/anmeldung';

/** Firebase speichert Listen als Objekt mit Zahlen-Schlüsseln, wenn Lücken entstehen. Beides wird zur Liste. */
const toList = (v: any): any[] => {
  if (Array.isArray(v)) return v.filter(Boolean);
  if (v && typeof v === 'object') return Object.keys(v).filter(k => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b)).map(k => v[k]).filter(Boolean);
  return [];
};

// Bringt die Rohdaten aus der Cloud in eine saubere Form (leere Datenbank → leere Struktur)
export const normalizePayload = (data: any): CloudPayload => applyTombstones({
  scores: dedupeScores(toList(data?.scores)),
  progress: data?.progress || {},
  lastSeen: data?.lastSeen || {},
  battles: data?.battles || {},
  wrongStats: data?.wrongStats || {},
  pinboard: data?.pinboard || null,
  customProducts: toList(data?.customProducts),
  customQuestions: toList(data?.customQuestions),
  tombstones: data?.tombstones || {},
  questionEdits: data?.questionEdits || {},
  productFixes: data?.productFixes || {},
  pins: data?.pins || {},
  ...(Number(data?.compactedUntil) > 0 ? { compactedUntil: Number(data.compactedUntil) } : {})
});

export const cloneData = (d: CloudPayload): CloudPayload => JSON.parse(JSON.stringify(d));

export const getRemote = async (targetUrl: string): Promise<CloudPayload | null> => {
  const sep = targetUrl.includes('?') ? '&' : '?';
  const res = await fetch(await withAdminAuth(`${targetUrl}${sep}t=${Date.now()}`), { method: 'GET', headers: { 'Accept': 'application/json' } });
  if (!res.ok) return null;
  return normalizePayload(await res.json());
};

export const putRemote = async (targetUrl: string, payload: CloudPayload): Promise<boolean> => {
  const usePut = isFirebaseUrl(targetUrl) || /\.json($|\?)/.test(targetUrl);
  const res = await fetch(await withAdminAuth(targetUrl), { method: usePut ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  return res.ok;
};

// Nur die geänderten Stellen schreiben. Vorher wurde immer die ganze Datenbank überschrieben:
// Wenn zwei Kollegen gleichzeitig speicherten, war die Änderung des einen weg.
// Pro Person (progress/anna, lastSeen/anna …) wird jetzt einzeln geschrieben.
const PER_KEY = ['progress', 'lastSeen', 'battles', 'wrongStats', 'tombstones', 'questionEdits', 'productFixes', 'pins'];
const same = (a: any, b: any) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
const isObj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Eigener Platz für jeden neuen Eintrag der Bestenliste: So können zwei Leute gleichzeitig speichern (Version 301).
 *  Nur Ziffern, damit auch ältere App-Versionen den Eintrag lesen. */
let letzterPlatz = 0;
const neuerPlatz = () => { letzterPlatz = Math.max(letzterPlatz + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000)); return String(letzterPlatz); };
/** fein = nur einzelne Felder je Person und einzelne Einträge der Bestenliste schreiben */
export const buildPatch = (base: any, next: any, fein = false): Record<string, any> => {
  const out: Record<string, any> = {};
  const keys = new Set([...Object.keys(base || {}), ...Object.keys(next || {})]);
  keys.forEach(k => {
    const a = base ? base[k] : undefined, b = next ? next[k] : undefined;
    if (same(a, b)) return;
    if (fein && k === 'scores' && Array.isArray(a) && Array.isArray(b)) {
      const alt = new Map(a.map((x: any) => [scoreKey(x), x]));
      const neu = b.filter((x: any) => !alt.has(scoreKey(x)));
      const rest = b.filter((x: any) => alt.has(scoreKey(x)));
      if (rest.length === a.length && rest.every((x: any) => same(alt.get(scoreKey(x)), x))) { neu.forEach((x: any) => { out[`scores/${neuerPlatz()}`] = x; }); return; }
    }
    if (PER_KEY.includes(k) && isObj(a) && isObj(b)) {
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach(ck => {
        const x = a[ck], y = b[ck];
        if (same(x, y)) return;
        if (fein && k === 'progress' && isObj(x) && isObj(y)) new Set([...Object.keys(x), ...Object.keys(y)]).forEach(f => { if (!same(x[f], y[f])) out[`${k}/${ck}/${f}`] = y[f] === undefined ? null : y[f]; });
        else out[`${k}/${ck}`] = y === undefined ? null : y;
      });
    } else out[k] = b === undefined ? null : b;
  });
  return out;
};

/** Speichert nur die geänderten Stellen. Antwort: 'ok', 'ungueltig' (Daten abgelehnt) oder 'fehler' (Netz, Anmeldung) */
export const patchRemote = async (targetUrl: string, base: CloudPayload, next: CloudPayload): Promise<'ok' | 'ungueltig' | 'fehler'> => {
  if (!isFirebaseUrl(targetUrl)) return (await putRemote(targetUrl, next)) ? 'ok' : 'fehler';
  let status = 0;
  // Erst ganz fein; lehnt die Datenbank das ab, wie früher je Person. Nie die ganze Datenbank überschreiben.
  for (const fein of [true, false]) {
    const voll = buildPatch(base, next, fein);
    // Mitarbeiter schreiben keine Ausbilder-Bereiche (die Datenbankregeln würden sonst die ganze Änderung ablehnen)
    const patch = hasAdminSession() ? voll : stripAdminOnly(voll);
    if (Object.keys(patch).length === 0) return 'ok';
    const res = await fetch(await withAdminAuth(targetUrl), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    if (res.ok) return 'ok';
    status = res.status;
    if (status !== 400 && status !== 401 && status !== 403) break;
  }
  return status === 400 ? 'ungueltig' : 'fehler';
};
