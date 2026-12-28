// ═══ Version 313: Hinkels Spielstube – Teigi-Kostüme und Deko vom ganzen Team ═══
import { zieleAnzahl } from './abschalten';

/** ab: so viele eigene Ziele (von 36). text: Hilfe im Teigi-Lauf, nur im Feierabend. hinten/vorne: Zeichnung im Raster von TeigiGlas */
export type Kostuem = { id: string; name: string; ab: number; text: string; hinten?: string; vorne: string };
export const KOSTUEME: Kostuem[] = [
  { id: 'schuerze', name: 'Bäckerschürze', ab: 2, text: 'Der Körner-Magnet läuft von Anfang an',
    vorne: '<path d="M30 101q30 5 60 0v3c0 9-6 14-15 14H45c-9 0-15-5-15-14z" fill="#FFFDF6" stroke="#C9B48E" stroke-width="1.4"/><path d="M30 101q30 5 60 0v4q-30 5-60 0z" fill="#C8372B"/><path d="M52 109h16v5q-8 4-16 0z" fill="#F1E6CF" stroke="#C9B48E" stroke-width="1"/>' },
  { id: 'fliege', name: 'Rote Fliege', ab: 6, text: 'Der Teigi-Rausch kommt schneller',
    vorne: '<path d="M60 109l-15-7q-3 7 0 14zM60 109l15-7q3 7 0 14z" fill="#C8372B" stroke="#7E1A12" stroke-width="1.2" stroke-linejoin="round"/><path d="M48 105l8 3.4M72 105l-8 3.4" stroke="#FF9C8C" stroke-width="1.6" stroke-linecap="round"/><rect x="56.4" y="105" width="7.2" height="8" rx="2.6" fill="#A3261B" stroke="#7E1A12" stroke-width="1"/>' },
  { id: 'weste', name: 'Fahrer-Weste', ab: 12, text: 'Teigi hat ein Herz mehr',
    vorne: '<path d="M27 38q6 2 11 2v62q22 4 44 0V40q5 0 11-2v64c0 11-7 16-18 16H45c-11 0-18-5-18-16z" fill="#F47B20" stroke="#A84A08" stroke-width="1.3" stroke-linejoin="round"/><path d="M27.6 56l10.4 1v7l-10.4-1zM92.4 56L82 57v7l10.4-1zM28 106q32 6 64 0l-2 6q-30 5-60 0z" fill="#F6F5A8"/>' },
  { id: 'umhang', name: 'Helden-Umhang', ab: 18, text: 'Der Teigi-Rausch hält länger',
    hinten: '<path d="M30 36C14 58 6 92 1 119q13-6 22 0 9-5 18 0 19-6 38 0 9-5 18 0 9-6 22 0C114 92 106 58 90 36z" fill="#B3261E" stroke="#6E120C" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 52q-10 28-13 58M96 52q10 28 13 58" stroke="#E8604F" stroke-width="3" fill="none" stroke-linecap="round"/>',
    vorne: '<path d="M27 35q33 9 66 0v8q-33 9-66 0z" fill="#C8372B" stroke="#6E120C" stroke-width="1.2"/><circle cx="60" cy="45" r="6" fill="#FFC72C" stroke="#8C5A0A" stroke-width="1.4"/><path d="M60 41v8M57.4 43.4l5.2 3.2M62.6 43.4l-5.2 3.2" stroke="#8C5A0A" stroke-width="1.2" stroke-linecap="round"/>' },
  { id: 'gold', name: 'Goldene Meisterjacke', ab: 28, text: 'Magnet, Schild und ein Herz mehr zum Start',
    vorne: '<path d="M27 38q6 2 10 2v62q23 4 46 0V40q4 0 10-2v64c0 11-7 16-18 16H45c-11 0-18-5-18-16z" fill="#F2B51E" stroke="#8C5A0A" stroke-width="1.4" stroke-linejoin="round"/><path d="M29 42v58M91 42v58" stroke="#FFF1B8" stroke-width="2.2" stroke-linecap="round"/><g fill="#FFFDF0" stroke="#8C5A0A" stroke-width="1"><circle cx="50" cy="108" r="2.3"/><circle cx="60" cy="109" r="2.3"/><circle cx="70" cy="108" r="2.3"/></g>' },
];
export const kostuemFrei = (pr: any, k: Kostuem) => zieleAnzahl(pr) >= k.ab;
/** Gewähltes Kostüm, nur wenn es auch freigespielt ist */
export const meinKostuem = (pr: any): Kostuem | null => { const k = KOSTUEME.find((q) => q.id === pr?._abKostuem); return k && kostuemFrei(pr, k) ? k : null; };
export function kostuemWaehlen(pr: any, id: string): boolean {
  if (!id) { if (!pr._abKostuem) return false; pr._abKostuem = ''; return true; }
  const k = KOSTUEME.find((q) => q.id === id); if (!k || !kostuemFrei(pr, k) || pr._abKostuem === id) return false;
  pr._abKostuem = id; return true;
}
/** Kostüm in die fertige Teigi-Grafik setzen (Umhang hinter das Glas, alles andere davor) */
export function mitKostuem(svg: string, k: Kostuem | null): string {
  return k ? svg.replace('</defs>', () => `</defs>${k.hinten || ''}`).replace(/<\/svg>\s*$/, () => `${k.vorne}</svg>`) : svg;
}

/** Deko im Raum: das ganze Team schafft sie zusammen (Summe aller geschafften Ziele) */
export const TEAM_DEKO = [
  { id: 'lichter', name: 'Lichterkette', ab: 10 }, { id: 'pflanze', name: 'Zimmerpflanze', ab: 25 }, { id: 'teppich', name: 'Teppich', ab: 50 },
  { id: 'bild', name: 'Rhein-Bild', ab: 90 }, { id: 'wimpel', name: 'Hinkel-Wimpel', ab: 140 },
];
export const teamZiele = (progress: Record<string, any> | undefined) => Object.entries(progress || {}).reduce((n, [k, pr]) => n + (k === 'admin' ? 0 : zieleAnzahl(pr)), 0);
