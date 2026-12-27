// ───────────── Cloud: einzelne Änderungen merken und auf einen frischen Stand anwenden (Version 301) ─────────────
// Vorher hielt ein Gerät ohne Netz nur seinen ganzen Stand fest und mischte ihn später mit der Cloud. Dabei konnten
// Punkte doppelt zählen und Daten von Kollegen zurückspringen. Jetzt wird nur gemerkt, WAS sich geändert hat.
// Reine Funktionen ohne React.
import { CloudPayload } from '../types';
import { istLernfeld, scoreKey } from '../hilfen/zusammenfuehren';

type Art = 'id' | 'score' | 'json';
export type Aenderung =
  | { p: string[]; t: 'set'; v?: any }            // Wert setzen, ohne v: löschen
  | { p: string[]; t: 'plus'; d: number }         // Zähler: nur der Unterschied zählt
  | { p: string[]; t: 'liste'; k: Art; weg: string[]; neu: any[]; vorn?: boolean; el?: Record<string, Aenderung[]> };
/** Alles aus einem Speichervorgang. q = Schlange (je App-Start), s = laufende Nummer, wer = angemeldete Person */
export type Paket = { q: string; s: number; ts: number; wer: string; c: Aenderung[] };

const istObj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);
const leer = (v: any) => v === undefined || v === null;
export function gleich(a: any, b: any): boolean {
  if (a === b || (leer(a) && leer(b))) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => gleich(x, b[i]));
  if (!istObj(a) || !istObj(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => gleich(a[k], b[k]));
}

/** Zähler: Bei zwei Geräten müssen beide Änderungen zählen (Trinkgeld, Ausgaben, Joker, Fehler, Nutzung) */
const istZaehler = (p: string[]) => {
  if (p[0] === 'wrongStats') return true;
  if (p[0] !== 'progress') return false;
  return /^(_tipCents|_tipSpent|_ptsSpent|_jokers[A-Za-z]*|_nutzung|wrongStats)$/.test(p[2] || '');
};
const schluessel = (x: any, k: Art) => (k === 'score' ? scoreKey(x) : k === 'id' ? String(x.id) : JSON.stringify(x));
const alsListe = (v: any): any[] => (Array.isArray(v) ? v : istObj(v) ? Object.values(v) : []).filter((x) => !leer(x));

function listeAnwenden(alt: any, c: Extract<Aenderung, { t: 'liste' }>): any[] {
  const weg = new Set(c.weg);
  const neu = new Map(c.neu.map((x) => [schluessel(x, c.k), x]));
  const passt = (x: any) => c.k === 'json' || istObj(x);
  const out: any[] = [];
  alsListe(alt).forEach((x) => {
    if (!passt(x)) { out.push(x); return; }
    const s = schluessel(x, c.k);
    if (weg.has(s)) return;
    if (neu.has(s)) { out.push(neu.get(s)); neu.delete(s); return; } // schon da: nicht doppelt
    if (c.el?.[s]) { const h = { x }; c.el[s].forEach((n) => anwenden(h, { ...n, p: ['x', ...n.p] })); out.push(h.x); return; }
    out.push(x);
  });
  const rest = [...neu.values()];
  return c.vorn ? [...rest, ...out] : [...out, ...rest];
}

/** Eine Änderung in einen Datenbaum schreiben (verändert den Baum) */
export function anwenden(baum: any, c: Aenderung) {
  let n = baum;
  for (let i = 0; i < c.p.length - 1; i++) {
    if (!n[c.p[i]] || typeof n[c.p[i]] !== 'object') {
      if (c.t === 'set' && c.v === undefined) return;
      n[c.p[i]] = {};
    }
    n = n[c.p[i]];
  }
  const k = c.p[c.p.length - 1];
  if (c.t === 'set') { if (c.v === undefined) delete n[k]; else n[k] = JSON.parse(JSON.stringify(c.v)); }
  else if (c.t === 'plus') n[k] = Math.max(0, Math.round(((Number(n[k]) || 0) + c.d) * 1000) / 1000);
  else n[k] = listeAnwenden(n[k], c);
}

/** Was hat sich von a nach b geändert? */
export function unterschied(a: any, b: any, p: string[] = []): Aenderung[] {
  if (a === b || (leer(a) && leer(b))) return [];
  if (leer(b)) return [{ p, t: 'set' }];
  if (istObj(b) && (istObj(a) || leer(a))) {
    if (leer(a) && !Object.keys(b).length) return [{ p, t: 'set', v: {} }];
    const x = a || {};
    return [...new Set([...Object.keys(x), ...Object.keys(b)])].flatMap((k) => unterschied(x[k], b[k], [...p, k]));
  }
  if (Array.isArray(b) && (Array.isArray(a) || leer(a))) {
    const alt = a || [];
    if (gleich(alt, b)) return [];
    const punkte = p.length === 1 && p[0] === 'scores';
    const mitId = [...alt, ...b].every((x) => istObj(x) && !leer(x.id));
    const k: Art = punkte ? 'score' : mitId ? 'id' : 'json';
    const da = new Map<string, any>(alt.filter(Boolean).map((x: any) => [schluessel(x, k), x]));
    const jetzt = new Map<string, any>(b.filter(Boolean).map((x: any) => [schluessel(x, k), x]));
    const el: Record<string, Aenderung[]> = {};
    if (k !== 'json') jetzt.forEach((x, s) => { if (da.has(s)) { const d = unterschied(da.get(s), x); if (d.length) el[s as string] = d; } });
    const c: Aenderung = { p, t: 'liste', k, weg: [...da.keys()].filter((s) => !jetzt.has(s)) as string[], neu: ([...jetzt] as [string, any][]).filter(([s]) => !da.has(s)).map(([, x]) => x) };
    if (Object.keys(el).length) c.el = el;
    if (c.neu.length && alt.length && !punkte && !da.has(schluessel(b[0], k))) c.vorn = true;
    if (punkte) return c.weg.length || c.neu.length || c.el ? [c] : [];
    // Nur wenn sich die Liste so genau nachbauen lässt, sonst (z. B. umsortiert) die ganze Liste merken
    return gleich(listeAnwenden(JSON.parse(JSON.stringify(alt)), c), b) ? [c] : [{ p, t: 'set', v: b }];
  }
  if (typeof b === 'number' && (typeof a === 'number' || leer(a)) && istZaehler(p)) return [{ p, t: 'plus', d: b - (a || 0) }];
  return [{ p, t: 'set', v: b }];
}

/** Steht das Paket schon in der Cloud? (Antwort ging verloren, Daten sind aber angekommen) */
export const schonDa = (d: CloudPayload, x: Paket) => (Number((d.progress as any)?.[x.wer]?._sync?.[x.q]) || 0) >= x.s;

/** Pakete der Reihe nach anwenden. Was der Ausbilder inzwischen gelöscht oder zurückgesetzt hat, bleibt weg. */
export function paketAnwenden(d: CloudPayload, x: Paket, stand: CloudPayload['tombstones']) {
  const t = stand || {};
  x.c.forEach((c) => {
    if (c.p[0] === 'progress' || c.p[0] === 'lastSeen') {
      const u = c.p[1];
      if (u && ((t.users?.[u] || 0) > x.ts || (c.p[0] === 'progress' && c.p[2] && istLernfeld(c.p[2]) && (t.progressReset?.[u] || 0) > x.ts))) return;
      if ((c.p[2] === 'wrongStats' || c.p[2] === '_fehler') && (t.wrongReset?.[u] || 0) > x.ts) return;
    }
    anwenden(d, c);
  });
}

/** Merker, bis wohin die Pakete dieser Schlange gespeichert sind. Damit zählt nichts doppelt. */
export function merkeGespeichert(d: CloudPayload, x: Paket) {
  if (!x.wer || !x.c.some((c) => c.t === 'plus' || (c.p[0] === 'progress' && c.p[1] === x.wer))) return;
  const pr: any = d.progress || (d.progress = {});
  if (!pr[x.wer]) { if (x.wer !== 'admin') return; pr.admin = {}; }
  const alle = { ...(pr[x.wer]._sync || {}), [x.q]: x.s };
  pr[x.wer]._sync = Object.fromEntries(Object.entries(alle).sort((a: any, b: any) => b[1] - a[1]).slice(0, 8));
}
