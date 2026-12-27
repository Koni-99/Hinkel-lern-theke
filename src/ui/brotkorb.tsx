// ═══ Version 302: Brotkorb der Startseite, plastisch gezeichnet ═══
// Bis zu fünf Gebäcke liegen im Korb. Nur wenn seit dem letzten Besuch eins dazugekommen ist, fällt das neueste hinein,
// sonst bleibt alles still (gemerkt im Gerät, je Person).
import { useEffect, useState } from 'react';

const GEBAECK: { x: number; y: number; art: 'laib' | 'broetchen' | 'baguette' | 'breze' | 'kasten'; dreh?: number }[] = [
  { x: 40, y: 40, art: 'laib' }, { x: 78, y: 38, art: 'kasten', dreh: 8 }, { x: 58, y: 26, art: 'baguette', dreh: -24 }, { x: 95, y: 42, art: 'broetchen' }, { x: 24, y: 45, art: 'breze', dreh: -10 },
];

function Teil({ art }: { art: string }) {
  if (art === 'laib') return <g><ellipse rx="21" ry="15" fill="url(#bk-kruste)" /><path d="M-13-6q5-4 9 5M-3-9q5-3 9 7M8-8q4-1 6 7" fill="none" stroke="#FBE3B4" strokeWidth="2.6" strokeLinecap="round" /><ellipse cx="-7" cy="-9" rx="8" ry="2.6" fill="#fff" opacity=".28" /></g>;
  if (art === 'kasten') return <g><path d="M-20 12V-4q0-9 10-9h20q10 0 10 9v16z" fill="url(#bk-dunkel)" /><path d="M-12-5h24" stroke="#D9A066" strokeWidth="2.6" strokeLinecap="round" /><path d="M-15-8q3-3 8-3h12" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".3" /></g>;
  if (art === 'baguette') return <g><rect x="-31" y="-7" width="62" height="14" rx="7" fill="url(#bk-gold)" /><path d="M-20 3l6-8M-8 3l6-8M4 3l6-8M16 3l6-8" stroke="#FFEFC9" strokeWidth="2.4" strokeLinecap="round" /></g>;
  if (art === 'broetchen') return <g><ellipse rx="13" ry="10" fill="url(#bk-gold)" /><path d="M-8-1q8-5 16 0" fill="none" stroke="#FFEFC9" strokeWidth="2.4" strokeLinecap="round" /><ellipse cx="-4" cy="-6" rx="5" ry="1.8" fill="#fff" opacity=".35" /></g>;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M-7 9q9-5 8-15q-1-6-7-5q-8 1-6 9q2 8 14 11M7 9q-9-5-8-15q1-6 7-5q8 1 6 9q-2 8-14 11" stroke="#7A3F16" strokeWidth="6" /><path d="M-7 8q9-5 8-15q-1-5-7-4q-7 1-5 8M7 8q-9-5-8-15q1-5 7-4q7 1 5 8" stroke="#C07A35" strokeWidth="2.4" /></g>;
}

export function KorbBild({ anzahl, wer }: { anzahl: number; wer: string }) {
  const da = Math.min(GEBAECK.length, Math.max(0, anzahl));
  const [neu] = useState(() => { try { const v = localStorage.getItem(`lt_korb_${wer}`); return v !== null && anzahl > Number(v); } catch { return false; } });
  useEffect(() => { try { localStorage.setItem(`lt_korb_${wer}`, String(anzahl)); } catch { /* egal */ } }, [anzahl, wer]);
  return (
    <svg className={`lt-korb${neu ? ' lt-korb-neu' : ''}`} width="120" height="92" viewBox="0 0 120 92" aria-hidden="true" style={{ flex: '0 0 auto', overflow: 'visible' }}>
      <defs>
        <radialGradient id="bk-kruste" cx=".36" cy=".26" r=".85"><stop offset="0" stopColor="#E9B265" /><stop offset=".55" stopColor="#B86E2C" /><stop offset="1" stopColor="#75390F" /></radialGradient>
        <linearGradient id="bk-dunkel" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stopColor="#A9672F" /><stop offset="1" stopColor="#552A0D" /></linearGradient>
        <linearGradient id="bk-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3C679" /><stop offset=".6" stopColor="#CD8736" /><stop offset="1" stopColor="#93521A" /></linearGradient>
        <linearGradient id="bk-korb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A5424" /><stop offset=".3" stopColor="#D79C58" /><stop offset=".62" stopColor="#C38443" /><stop offset="1" stopColor="#74431A" /></linearGradient>
        <linearGradient id="bk-tiefe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2B1505" stopOpacity=".45" /><stop offset=".35" stopColor="#2B1505" stopOpacity="0" /><stop offset="1" stopColor="#2B1505" stopOpacity=".35" /></linearGradient>
        <pattern id="bk-flecht" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 3q4-4 8 0t8 0M0 9q4 4 8 0t8 0" fill="none" stroke="#6E3F17" strokeWidth="1.6" opacity=".75" /><path d="M4 0v12M12 0v12" stroke="#F0C184" strokeWidth="1.6" opacity=".6" /></pattern>
        <clipPath id="bk-form"><path d="M9 48h102l-9 32q-1.500 6-9 6H27q-7.500 0-9-6z" /></clipPath>
      </defs>
      <ellipse cx="60" cy="88" rx="46" ry="4.500" fill="#2B170A" opacity=".18" />
      <ellipse cx="60" cy="48" rx="51" ry="11" fill="#4A270D" />
      <ellipse cx="60" cy="50" rx="46" ry="8" fill="#FFF6E0" opacity=".9" />
      {GEBAECK.slice(0, da).map((g, i) => (
        <g key={i} transform={`translate(${g.x} ${g.y}) rotate(${g.dreh || 0})`}><g className={neu && i === da - 1 ? 'lt-bread lt-bread-neu' : 'lt-bread'}><Teil art={g.art} /></g></g>
      ))}
      <g clipPath="url(#bk-form)"><rect x="6" y="46" width="108" height="42" fill="url(#bk-korb)" /><rect x="6" y="46" width="108" height="42" fill="url(#bk-flecht)" /><rect x="6" y="46" width="108" height="42" fill="url(#bk-tiefe)" /></g>
      <path d="M9 49q51 12 102 0" fill="none" stroke="#5E3411" strokeWidth="8" strokeLinecap="round" /><path d="M9 47.500q51 12 102 0" fill="none" stroke="#D9A263" strokeWidth="5" strokeLinecap="round" strokeDasharray="7 3" />
    </svg>
  );
}
