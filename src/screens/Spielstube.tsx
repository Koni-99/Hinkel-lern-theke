// ═══ Version 313: Hinkels Spielstube ═══ gemütlicher Pausenraum: jedes Ding öffnet ein Spiel, Teigi trägt sein Kostüm
import { useState, type ReactNode } from 'react';
import { TH, cardStyle } from '../ui/basis';
import { dc } from '../daten/data';
import { TeigiGlas } from '../basis/laden';
import { ABSCHALTEN_SPIELE, medaille, zieleAnzahl } from '../hilfen/abschalten';
import { KOSTUEME, TEAM_DEKO, kostuemFrei, meinKostuem, teamZiele, type Kostuem } from '../hilfen/spielstube';

export function TeigiKostuem({ k, size, pr }: { k: Kostuem | null; size: number; pr: any }) {
  const lage = (z: string) => <svg width={size} height={size} viewBox="2 6 116 116" aria-hidden="true" className="lt-papier" style={{ position: 'absolute', inset: 0, overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: z }} />;
  return <span style={{ position: 'relative', display: 'block', width: size, height: size }}>{k?.hinten && lage(k.hinten)}<span style={{ position: 'relative', display: 'block' }}><TeigiGlas stufe={2} laune="froh" size={size} hut={pr?._teigiHut || null} glas={pr?._teigiGlas || null} /></span>{k && lage(k.vorne)}</span>;
}

const MED = ['', '#C07A3A', '#AEB6C0', '#F0B429'];
type Ding = { k: string; x: number; y: number; b: number; h: number; lx: number; ly: number; zeilen: string[]; bild: ReactNode };
const brot = (x: number, y: number, w: number, h: number, f: string, key?: number) => <g key={key}><rect x={x - w / 2} y={y} width={w} height={h} rx={h / 2} fill={f} /><path d={`M${x - w * .28} ${y + h * .3}l${w * .12} ${h * .35}M${x - w * .04} ${y + h * .3}l${w * .12} ${h * .35}M${x + w * .2} ${y + h * .3}l${w * .1} ${h * .35}`} stroke="#FFF0CC" strokeWidth="1.6" strokeLinecap="round" /><rect x={x - w / 2 + 3} y={y + 1.4} width={w - 6} height={h * .24} rx={h * .12} fill="#FFFFFF" opacity=".28" /></g>;

/** Zeichnungen im Raum (Raster 360 × 372) */
const DINGE: Ding[] = [
  { k: 'schutz', x: 14, y: 54, b: 100, h: 90, lx: 64, ly: 142, zeilen: ['Schädlinge', 'abwehren'], bild: <g>
    <path d="M22 78l42-20 42 20z" fill="url(#ss-dach)" /><rect x="26" y="78" width="76" height="44" rx="2" fill="#F3E2BD" /><rect x="26" y="78" width="76" height="6" fill="#6B3A1C" opacity=".25" /><rect x="32" y="86" width="64" height="36" rx="2" fill="#5A3820" />
    <path d="M32 104h64" stroke="#8A5A32" strokeWidth="3" />{[40, 54, 68].map((x) => <g key={x}><path d={`M${x} 102q-2-12 6-13q8 1 6 13z`} fill="#FFF6E2" /><path d={`M${x + 2} 91h8`} stroke="#C8372B" strokeWidth="2" /></g>)}
    <path d="M36 120q12-13 24 0" fill="none" stroke="#D9A441" strokeWidth="2.4" /><g className="ss-maus"><ellipse cx="78" cy="117" rx="9" ry="5.6" fill="#A9A39B" /><circle cx="86" cy="113" r="4.4" fill="#B9B3AB" /><circle cx="84" cy="109" r="2.6" fill="#E8B7B0" /><circle cx="88" cy="112.6" r=".9" fill="#1C0E05" /><path d="M69 118q-7 2-9-3" stroke="#D49A94" strokeWidth="1.6" fill="none" strokeLinecap="round" /></g></g> },
  { k: 'schleuder', x: 246, y: 54, b: 100, h: 90, lx: 296, ly: 142, zeilen: ['Teig-', 'Schleuder'], bild: <g>
    <rect x="262" y="116" width="40" height="6" rx="3" fill="#6B3F20" /><path d="M279 117V96M279 97q-13-6-12-26M279 97q13-6 12-26" stroke="url(#ss-holz)" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M267 73q12 16 24 0" stroke="#3A2010" strokeWidth="3.4" fill="none" /><circle cx="279" cy="80" r="9" fill="url(#ss-teig)" /><circle cx="276" cy="79" r="1.3" fill="#3A2010" /><circle cx="282" cy="79" r="1.3" fill="#3A2010" />
    {[[314, 104], [330, 104], [322, 88]].map(([x, y], i) => <g key={i}><rect x={x - 8} y={y} width="16" height="16" rx="2" fill="#D9A45C" /><path d={`M${x - 6} ${y + 2}l12 12M${x + 6} ${y + 2}l-12 12`} stroke="#8A5A2A" strokeWidth="1.6" /></g>)}</g> },
  { k: 'lauf', x: 8, y: 178, b: 88, h: 162, lx: 52, ly: 322, zeilen: ['Teigi-Lauf'], bild: <g>
    <path d="M16 190q0-8 8-8h56q8 0 8 8v118H16z" fill="url(#ss-auto)" /><path d="M88 190l6 6v112h-6z" fill="#6E120C" /><rect x="20" y="187" width="64" height="16" rx="4" fill="#FFE9B0" /><text x="52" y="199.4" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#7E1A12">TEIGI</text>
    <rect x="22" y="208" width="60" height="44" rx="4" fill="#2A160A" /><rect x="25" y="211" width="54" height="38" rx="3" fill="url(#ss-schirm)" /><path d="M25 240h54v6a3 3 0 0 1-3 3H28a3 3 0 0 1-3-3z" fill="#B97A3C" /><g className="ss-lauf"><rect x="35" y="224" width="13" height="16" rx="4" fill="#FFF3D0" stroke="#C07A1E" /><rect x="35.6" y="222" width="11.8" height="4" rx="1.6" fill="#FFC72C" /><circle cx="39.4" cy="232" r="1.2" /><circle cx="43.8" cy="232" r="1.2" /></g><g className="ss-korn" fill="#FFD24A"><ellipse cx="60" cy="226" rx="2.4" ry="3.6" /><ellipse cx="69" cy="222" rx="2.4" ry="3.6" /></g><path d="M27 213h20l-14 34h-6z" fill="#FFFFFF" opacity=".16" />
    <path d="M18 256h68l4 14H14z" fill="#43230D" /><path d="M32 262v-7" stroke="#C9C1B5" strokeWidth="3" /><circle cx="32" cy="253" r="4.6" fill="#FFC72C" /><circle cx="58" cy="263" r="4" fill="#4FA35B" /><circle cx="71" cy="263" r="4" fill="#3E7CC4" /><rect x="40" y="280" width="24" height="16" rx="3" fill="#43230D" /><rect x="47" y="285" width="10" height="3" rx="1.5" fill="#FFC72C" /></g> },
  { k: 'tour', x: 108, y: 206, b: 82, h: 86, lx: 149, ly: 282, zeilen: ['Lieferwagen-', 'Tour'], bild: <g>
    <path d="M114 226q0-6 6-6h40q5 0 8 4l11 14q5 1 5 7v11h-70z" fill="url(#ss-gelb)" /><path d="M157 225h3q3 0 5 3l8 11h-16z" fill="#BFE0F0" /><rect x="114" y="245" width="70" height="5" fill="#C8372B" /><text x="135" y="239.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#5A2A0C">HINKEL</text><circle cx="182" cy="248" r="2.6" fill="#FFF6C8" />
    {[130, 169].map((x) => <g key={x}><circle cx={x} cy="257" r="7.4" fill="#2B170A" /><circle cx={x} cy="257" r="3.2" fill="#E8D9BC" /></g>)}<path d="M116 222h40" stroke="#FFFFFF" strokeWidth="1.8" opacity=".6" strokeLinecap="round" /></g> },
  { k: 'stapler', x: 194, y: 180, b: 68, h: 112, lx: 228, ly: 282, zeilen: ['Brot-', 'Stapler'], bild: <g className="ss-turm">{[[228, 249, 50, 15, '#B8702A'], [225, 235, 46, 14, '#D9953F'], [230, 222, 44, 13, '#8A4F22'], [226, 210, 40, 12, '#E0A24A'], [229, 199, 34, 11, '#B8702A']].map((q, i) => brot(q[0] as number, q[1] as number, q[2] as number, q[3] as number, q[4] as string, i))}</g> },
  { k: 'chaos', x: 266, y: 196, b: 88, h: 96, lx: 311, ly: 282, zeilen: ['Backstuben-', 'Chaos'], bild: <g>
    <rect x="322" y="194" width="14" height="20" rx="2" fill="#8E4A30" /><path d="M276 264v-38q0-16 16-16h38q16 0 16 16v38z" fill="url(#ss-ziegel)" /><path d="M278 226h66M277 240h13M332 240h13M277 253h13M332 253h13M290 212v14M311 210v14M332 212v14" stroke="#7A3520" strokeWidth="1.4" opacity=".7" /><path d="M291 258v-10q0-14 20-14t20 14v10z" fill="#2A120A" /><path d="M293 258v-9q0-12 18-12t18 12v9z" fill="url(#ss-glut)" className="ss-glut" />{brot(311, 247, 24, 10, '#C98236')}<rect x="286" y="257" width="50" height="6" rx="2" fill="#D9C6A3" /></g> },
];

function Fenster() {
  const d = new Date(), m = d.getMonth(), h = d.getHours(), nacht = h < 7 || h >= (m < 2 || m > 9 ? 17 : 21), winter = m === 11 || m < 2;
  return <g><rect x="130" y="34" width="100" height="98" rx="6" fill="#8A5A32" /><rect x="136" y="40" width="88" height="86" rx="3" fill={nacht ? '#27335C' : '#A9D8EE'} />
    {nacht ? <g fill="#FFF3C4"><circle cx="206" cy="56" r="7" />{[[150, 52], [166, 62], [184, 50], [158, 76], [212, 78]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.2" />)}</g> : <g fill="#FFFFFF"><ellipse cx="160" cy="60" rx="13" ry="5" /><ellipse cx="168" cy="56" rx="8" ry="5" /><ellipse cx="205" cy="70" rx="10" ry="4" /></g>}
    <g fill={nacht ? '#1A2140' : '#7FA3B8'}><rect x="197" y="60" width="3.4" height="52" /><ellipse cx="198.7" cy="74" rx="7" ry="3.4" /><path d="M197.6 60l1.1-10 1.1 10z" /></g><path d="M136 112l12-10 12 10v14h-24zM160 110l14-12 14 12v16h-28zM188 112l12-9 12 9 12-8v22h-36z" fill={nacht ? '#121832' : '#B4553A'} />
    {nacht && <g fill="#FFD86B"><rect x="145" y="115" width="5" height="6" /><rect x="171" y="113" width="5" height="6" /><rect x="205" y="115" width="5" height="6" /></g>}
    {winter && <g><path d="M136 126v-5q22-6 44-1t44 0v6z" fill="#FFFFFF" /><g className="ss-schnee" fill="#FFFFFF">{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={140 + (i * 37) % 80} cy={44 + (i * 23) % 66} r={1 + (i % 3) * .4} />)}</g></g>}
    <path d="M180 40v86M136 82h88" stroke="#8A5A32" strokeWidth="5" /><rect x="124" y="130" width="112" height="8" rx="3" fill="url(#ss-holz)" /></g>;
}

export function Spielstube({ progress, userKey, aktiv, meine, onSpiel, onKostuem }: { progress: Record<string, any>; userKey: string; aktiv: string; meine: Record<string, number>; onSpiel: (k: string) => void; onKostuem: (id: string) => void }) {
  const pr = progress?.[userKey] || {}, mein = meinKostuem(pr), eigene = zieleAnzahl(pr), team = teamZiele(progress);
  const [garderobe, setGarderobe] = useState(false);
  const deko = (id: string) => team >= TEAM_DEKO.find((q) => q.id === id)!.ab, naechste = TEAM_DEKO.find((q) => team < q.ab), an = DINGE.find((q) => q.k === aktiv);
  return (
    <section className="lt-spielstube" aria-label="Hinkels Spielstube" style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '560px', margin: '0 auto' }}>
      <style>{`.lt-spielstube .ss-raum{position:relative;width:100%;aspect-ratio:360/372;border-radius:24px;overflow:hidden;box-shadow:0 20px 40px -24px rgba(31,20,12,.7),0 0 0 3px #6B3F20}
.lt-spielstube .ss-ding{position:absolute;border:none;background:transparent;padding:0;cursor:pointer;border-radius:16px}
.lt-spielstube .ss-ding:focus-visible{outline:3px solid #FFC72C;outline-offset:-2px}
.lt-spielstube .ss-gross{transform-box:fill-box;transform-origin:50% 100%;transition:transform .18s ease-out}
.lt-spielstube .ss-gross.an{transform:scale(1.05)}
@media (prefers-reduced-motion:no-preference){
.lt-spielstube .ss-lauf{animation:ssHopp 1.1s ease-in-out infinite}.lt-spielstube .ss-korn{animation:ssKorn 1.1s linear infinite}.lt-spielstube .ss-glut{animation:ssGlut 1.7s ease-in-out infinite}
.lt-spielstube .ss-turm{transform-box:fill-box;transform-origin:50% 100%;animation:ssTurm 3s ease-in-out infinite}.lt-spielstube .ss-maus{animation:ssMaus 4s ease-in-out infinite}.lt-spielstube .ss-schnee{animation:ssSchnee 5s linear infinite}}
@keyframes ssHopp{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}@keyframes ssKorn{from{transform:translateX(8px)}to{transform:translateX(-14px)}}@keyframes ssGlut{50%{opacity:.7}}@keyframes ssTurm{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}@keyframes ssMaus{0%,60%,100%{transform:none}75%{transform:translateX(5px)}}@keyframes ssSchnee{from{transform:translateY(-4px)}to{transform:translateY(12px)}}`}</style>
      <div className="ss-raum lt-papier">
        <svg viewBox="0 0 360 372" width="100%" height="100%" aria-hidden="true" className="lt-papier" style={{ display: 'block', fontFamily: 'inherit' }}>
          <defs>
            <linearGradient id="ss-wand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2D9A8" /><stop offset="1" stopColor="#E3BE82" /></linearGradient>
            <linearGradient id="ss-boden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E5A30" /><stop offset="1" stopColor="#B57A44" /></linearGradient>
            <linearGradient id="ss-holz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C98A52" /><stop offset="1" stopColor="#8A5A2C" /></linearGradient>
            <linearGradient id="ss-dach" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#CE6C48" /><stop offset="1" stopColor="#9A4530" /></linearGradient>
            <linearGradient id="ss-auto" x1="0" x2="1"><stop offset="0" stopColor="#E0523A" /><stop offset=".25" stopColor="#D0412C" /><stop offset="1" stopColor="#9A2015" /></linearGradient>
            <linearGradient id="ss-schirm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7EC4EA" /><stop offset="1" stopColor="#FDE9BE" /></linearGradient>
            <linearGradient id="ss-gelb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFDD6E" /><stop offset="1" stopColor="#E8A41C" /></linearGradient>
            <linearGradient id="ss-ziegel" x1="0" x2="1"><stop offset="0" stopColor="#C9704C" /><stop offset="1" stopColor="#97462E" /></linearGradient>
            <radialGradient id="ss-glut" cy=".9"><stop offset="0" stopColor="#FFE08A" /><stop offset=".6" stopColor="#F47B20" /><stop offset="1" stopColor="#8E2A0C" /></radialGradient>
            <radialGradient id="ss-teig" cx=".35" cy=".3"><stop offset="0" stopColor="#FFF4D6" /><stop offset="1" stopColor="#E3B062" /></radialGradient>
            <radialGradient id="ss-licht"><stop offset="0" stopColor="#FFF3C0" stopOpacity=".75" /><stop offset="1" stopColor="#FFF3C0" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="360" height="300" fill="url(#ss-wand)" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 40 + 18} width="4" height="300" fill="#FFFFFF" opacity=".13" />)}
          <rect y="292" width="360" height="80" fill="url(#ss-boden)" />{[306, 324, 346].map((y) => <path key={y} d={`M0 ${y}h360`} stroke="#6B3F20" strokeOpacity=".35" strokeWidth="1.4" />)}<rect y="286" width="360" height="8" fill="#7A4A26" />
          <Fenster />
          {deko('wimpel') && <g><path d="M0 14q90 26 180 8t180-8" fill="none" stroke="#6B3F20" strokeWidth="1.6" />{Array.from({ length: 10 }, (_, i) => { const x = 18 + i * 36, y = 14 + 26 * Math.sin(Math.PI * Math.min(1, x / 180)) * .5 + (x > 180 ? 2 : 0); return <path key={i} d={`M${x - 8} ${y}h16l-8 15z`} fill={['#C8372B', '#FFC72C', '#FFFDF6'][i % 3]} stroke="#6B3F20" strokeOpacity=".3" />; })}</g>}
          {deko('lichter') && <g><path d="M118 32q16 12 31 0t31 0 31 0 31 0" fill="none" stroke="#4A6B3A" strokeWidth="1.8" />{Array.from({ length: 9 }, (_, i) => { const x = 122 + i * 14.5; return <g key={i}><circle cx={x} cy="37" r="9" fill="url(#ss-licht)" /><circle cx={x} cy="37" r="2.8" fill={['#FFD86B', '#FF9A7A', '#FFF3C0'][i % 3]} /></g>; })}</g>}
          {[[10, 104], [246, 104]].map(([x, b]) => <g key={x}><rect x={x} y="122" width={b} height="8" rx="3" fill="url(#ss-holz)" /><rect x={x + 3} y="130" width={b - 6} height="4" fill="#000000" opacity=".14" /></g>)}
          {deko('bild') && <g transform="translate(9 0)"><rect x="106" y="150" width="58" height="42" rx="3" fill="#C9901A" /><rect x="110" y="154" width="50" height="34" fill="#BFE0EE" /><path d="M110 176q12-4 25 0t25 0v12h-50z" fill="#4F8FB5" /><path d="M110 175q20-7 50 0" stroke="#5F9A55" strokeWidth="4" fill="none" /><path d="M122 178h12l-3 5h-7z" fill="#FFFDF6" /></g>}
          {deko('teppich') && <g><ellipse cx="180" cy="350" rx="104" ry="17" fill="#B4472A" /><ellipse cx="180" cy="350" rx="92" ry="13" fill="none" stroke="#FFE3A6" strokeWidth="2.4" /></g>}
          {/* Tisch */}
          <rect x="116" y="272" width="10" height="68" rx="3" fill="#6B3F20" /><rect x="336" y="272" width="10" height="68" rx="3" fill="#6B3F20" /><rect x="104" y="263" width="252" height="11" rx="4" fill="url(#ss-holz)" /><rect x="110" y="274" width="240" height="32" rx="2" fill="#7A4A26" />
          <ellipse cx="54" cy="312" rx="46" ry="6" fill="#000000" opacity=".22" />
          {an && <ellipse cx={an.x + an.b / 2} cy={an.y + an.h / 2 - 8} rx={an.b * .62} ry={an.h * .6} fill="url(#ss-licht)" />}
          {DINGE.map((q) => { const m = medaille(q.k, meine[q.k] || 0), sel = q.k === aktiv, zw = q.zeilen.length > 1; const b = 88, h = zw ? 28 : 18; return <g key={q.k}><g className={`ss-gross${sel ? ' an' : ''}`}>{q.bild}</g><rect x={q.lx - b / 2} y={q.ly - (zw ? 5 : 9)} width={q.k === 'stapler' ? 60 : b} height={h} rx="7" transform={q.k === 'stapler' ? 'translate(14 0)' : undefined} fill={sel ? '#FFC72C' : '#FFFBF0'} stroke={sel ? '#8C5A0A' : '#C79A5A'} strokeWidth="1.2" />{q.zeilen.map((z, i) => <text key={z} x={q.lx} y={q.ly + (zw ? 6 : 4) + i * 12} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#4B2A14">{z}</text>)}
            {m > 0 && <g transform={`translate(${q.k === 'stapler' ? q.lx + 28 : q.lx + 42} ${q.ly - 6})`}><circle r="7" fill={MED[m]} stroke="#5A3418" strokeWidth="1.2" /><path d="M0-3.6l1.1 2.3 2.5.3-1.8 1.7.5 2.5L0 2l-2.3 1.2.5-2.5L-3.6-1l2.5-.3z" fill="#FFFDF0" /></g>}</g>; })}
          {deko('pflanze') && <g transform="translate(-222 25)"><path d="M336 318h22l-3 24h-16z" fill="#C7603E" /><path d="M347 318q-14-10-14-28 14 6 14 28zM347 318q12-12 12-30-13 8-12 30zM347 318q-2-20 1-38 6 18-1 38z" fill="#4F9A4A" /></g>}
        </svg>
        {DINGE.map((q) => <button key={q.k} type="button" className="ss-ding" data-spiel={q.k} aria-pressed={q.k === aktiv} aria-label={`${ABSCHALTEN_SPIELE.find((s) => s.key === q.k)!.titel} spielen${meine[q.k] ? `, Rekord ${meine[q.k].toLocaleString('de-DE')}` : ''}`} onClick={() => onSpiel(q.k)} style={{ left: `${q.x / 3.6}%`, top: `${q.y / 3.72}%`, width: `${q.b / 3.6}%`, height: `${(q.h + 24) / 3.72}%` }} />)}
        <button type="button" className="ss-ding ss-teigi" aria-expanded={garderobe} aria-label="Teigis Kostüme" onClick={() => setGarderobe((g) => !g)} style={{ left: '43%', top: '82%', width: 62, height: 62 }}><TeigiKostuem k={mein} size={62} pr={pr} /></button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="lt-team-deko" style={{ fontSize: '15px', color: TH.muted, flex: '1 1 200px', lineHeight: 1.35 }}>{naechste ? `Gemeinsam schmücken: Noch ${naechste.ab - team} ${naechste.ab - team === 1 ? 'Ziel' : 'Ziele'} im Team bis zur nächsten Deko (${naechste.name}).` : 'Ihr habt die ganze Spielstube geschmückt.'}</span>
        <button type="button" className="lt-kostuem-knopf" aria-expanded={garderobe} onClick={() => setGarderobe((g) => !g)} style={{ minHeight: '44px', padding: '0 16px', borderRadius: '999px', border: '2px solid #C79A5A', background: dc('#FFFFFF'), color: TH.ink, fontWeight: 800, fontSize: '15px', cursor: 'pointer' }}>Teigis Kostüme</button>
      </div>
      {garderobe && <div className="lt-garderobe" style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontFamily: TH.serif, fontSize: '22px', lineHeight: 1.2 }}>Teigis Kostüme</div>
        <div style={{ fontSize: '15px', color: TH.muted }}>Neue Kostüme bekommst du für geschaffte Ziele in den Spielen. Du hast {eigene} von 36. Teigi trägt sein Kostüm in allen sechs Spielen, im Teigi-Lauf hilft es ihm im Feierabend.</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: '8px' }}>
          {[null, ...KOSTUEME].map((k) => { const frei = !k || kostuemFrei(pr, k), sel = (mein?.id || '') === (k?.id || ''); return (
            <button key={k?.id || 'ohne'} type="button" disabled={!frei} aria-pressed={sel} onClick={() => onKostuem(k?.id || '')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '10px 8px', borderRadius: '16px', border: `2px solid ${sel ? '#C98A00' : '#EADBC0'}`, background: sel ? TH.tintYellow : dc('#FFFBF2'), color: TH.ink, cursor: frei ? 'pointer' : 'default', textAlign: 'center' }}>
              <span style={{ opacity: frei ? 1 : .45 }}><TeigiKostuem k={k} size={64} pr={pr} /></span>
              <strong style={{ fontSize: '15px' }}>{k ? k.name : 'Ohne Kostüm'}</strong>
              <span style={{ fontSize: '13.5px', lineHeight: 1.3, color: TH.muted }}>{!k ? 'Teigi pur' : frei ? k.text : `Ab ${k.ab} Zielen`}</span>
            </button>); })}
        </div>
      </div>}
    </section>
  );
}
