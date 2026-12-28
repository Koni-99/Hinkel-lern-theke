// ───────── Schädlinge abwehren: alles, was man sieht (Version 298) ─────────
function sz_knopfFlaeche(b, oben, unten, rand, r = 11){
  rr(b.rx, b.ry + 3, b.w, b.h, r); x.fillStyle = 'rgba(25,10,0,.45)'; x.fill();
  rr(b.rx, b.ry, b.w, b.h, r); x.fillStyle = linear(0, b.ry, 0, b.ry + b.h, [[0, oben], [1, unten]]); x.fill(); x.strokeStyle = rand; x.lineWidth = 1.6; x.stroke();
  rr(b.rx + 3, b.ry + 2.5, b.w - 6, b.h * .32, r * .7); x.fillStyle = 'rgba(255,255,255,.22)'; x.fill();
}
/** Text, der notfalls kleiner wird, damit er in die Breite passt */
function sz_passtText(t, px, py, breite, opt){ x.font = `${opt.art || '800'} ${opt.gr}px "Plus Jakarta Sans", system-ui, sans-serif`; const w = x.measureText(t).width; text(t, px, py, w > breite ? Object.assign({}, opt, { gr: opt.gr * breite / w }) : opt); }
function sz_preisSchild(px, py, preis, geht, farbe){ const t = String(preis), kl = t.length > 2 && farbe === undefined, w = kl ? 8 + t.length * 7 : 21 + t.length * 6; rr(px - w / 2, py - 7.5, w, 15, 7.5); x.fillStyle = geht ? farbe || '#4B2A14' : '#8C7F70'; x.fill(); if (!kl) sz_kornIcon(px - w / 2 + 9, py, .62); text(t, px + (kl ? 0 : 6), py + .5, { gr: 11, farbe: geht ? '#FFE9B0' : '#EFE6DA', schat: false }); }
const SZ_MALEN = {
  malen(zeit){
    const flach = !this.drei; if (flach && (!sz_bg || sz_bg.width !== c.width || sz_bg.height !== FELD_PX || sz_bgKarte !== SZ_K)) { sz_bg = sz_hintergrund(SZ_K); sz_bgKarte = SZ_K; }
    if (this.wahl && laeuft) { this.wahlMalen(zeit); return; }
    if (flach) x.drawImage(sz_bg, 0, 0, W, H); if (!this.fallen) return;
    if (this.pause > 0) this.pfeileMalen(zeit);
    if (this.lagerWackel > 0) { const [tx, ty] = SZ_K.tor; x.fillStyle = `rgba(224,69,46,${this.lagerWackel * .5})`; rr(tx - 40, ty - 30, 80, 50, 12); x.fill(); }
    const g = this.geist();
    if (this.bau) this.sperreMalen(g);
    const zeig = this.ausw || (this.reichZeig && this.reichZeig.f);
    if (zeig && zeig.s && zeig.s.reich) this.kreisMalen(zeig.x, zeig.y, zeig.s.reich, '255,214,90', this.ausw ? 1 : Math.min(1, this.reichZeig.t * 1.5));
    for (const f of this.fallen) if (f.art === 'minz') this.duftMalen(f, zeit);
    for (const t of this.tiere) if (!SZ_TIERE[t.art].luft) sz_tierMalen(t, zeit);
    for (const f of this.fallen) {
      if (f === this.ausw) { x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.5; x.beginPath(); x.arc(f.x, f.y, 21 + Math.sin(zeit * 6), 0, 7); x.stroke(); }
      sz_falleMalen(f, zeit); if (f.aus > 0) { x.fillStyle = 'rgba(255,253,245,.82)'; for (let i = 0; i < 5; i++) { sz_kreis(x, f.x + Math.cos(i * 1.3) * 9, f.y + Math.sin(i * 1.3) * 7 - 3, 8 + Math.sin(zeit * 3 + i)); x.fill(); } text(String(Math.ceil(f.aus)), f.x, f.y - 2, { gr: 14, farbe: '#7A5A34', schat: false }); }
      if (f.hilfe) { const b = Math.sin(zeit * 4 + f.x) * 1.5; x.fillStyle = '#5BD46E'; x.strokeStyle = '#1D6A2E'; x.lineWidth = 1; x.beginPath(); x.moveTo(f.x + 13, f.y - 19 + b); x.lineTo(f.x + 18, f.y - 13 + b); x.lineTo(f.x + 8, f.y - 13 + b); x.closePath(); x.fill(); x.stroke(); }
    }
    for (const t of this.tiere) if (SZ_TIERE[t.art].luft) sz_tierMalen(t, zeit);
    this.schuesseMalen(zeit); this.balkenMalen();
    for (const k of this.koerner) if (k.t > 0) { const t = ease.ein(k.t); sz_kornIcon(lerp(k.x0, 268, t), lerp(k.y0, 26, t) - Math.sin(t * Math.PI) * 24, 1 - t * .2); }
    if (this.wolke > 0) { for (let i = 0; i < 9; i++) { const px = 20 + (i * 97) % 330, py = 90 + (i * 61) % 260, r = 60 + (1 - this.wolke) * 60; x.fillStyle = radial(px, py, 0, r, [[0, `rgba(255,252,242,${this.wolke * .55})`], [1, 'rgba(255,252,242,0)']]); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } }
    if (this.gold && !this.gold.weg) { const q = this.gold; x.globalAlpha = klemm((q.dauer - q.t) / .6, 0, 1); if (flach) bodenSchatten(q.x, q.y + 26, 14, 4, .3); goldGlanz(q.x, q.y, 20, zeit); x.save(); x.translate(q.x, q.y); x.rotate(Math.sin(zeit * 3) * .18); sz_goldAehre(); x.restore(); x.globalAlpha = 1; }
    if (g) this.geistMalen(g, zeit);
    this.leisteMalen(zeit); if (this.ausw) this.menuMalen(zeit);
    // Gewählte Karten: links und rechts, damit in der Mitte Platz für „Nächstes Ziel“ bleibt
    Object.keys(SZ_VERB).filter((k) => this.verb[k]).forEach((k, i) => { const bx = i < 3 ? W - 16 - i * 22 : 16 + (i - 3) * 22; x.fillStyle = 'rgba(43,23,10,.8)'; sz_kreis(x, bx, 55, 10); x.fill(); x.save(); x.translate(bx, 55); x.scale(.4, .4); x.lineCap = x.lineJoin = 'round'; SZ_VERB[k].sym(); x.restore(); if (this.verb[k] > 1) { x.fillStyle = '#5BD46E'; x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.2; sz_kreis(x, bx + 7, 48, 3.2); x.fill(); x.stroke(); } });
    this.oberMalen(zeit);
  },
  // Pfeile zeigen in der Pause, wo die Schädlinge laufen
  pfeileMalen(zeit){ const v = Math.min(1, (this.pauseVon - this.pause) * 2 + .3); SZ_K.spuren.forEach((_, wi) => { for (let d = (zeit * 46) % 52; d < SZ_K.laengen[wi] - 14; d += 52) { const p = sz_punktAuf(d, wi); if (!p || p.x < 12 || p.x > 348) continue; x.save(); x.translate(p.x, p.y); x.rotate(p.w); x.strokeStyle = `rgba(214,92,30,${.75 * v})`; x.lineWidth = 3.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-4, -6); x.lineTo(3, 0); x.lineTo(-4, 6); x.stroke(); x.restore(); } }); },
  sperreMalen(){ x.save(); x.beginPath(); x.rect(8, SZ_OBEN - 2, 344, 312); x.clip(); x.lineCap = 'butt'; x.lineJoin = 'round'; SZ_K.wege.forEach((_, wi) => { sz_wegPfad(wi); x.strokeStyle = 'rgba(214,60,40,.3)'; x.lineWidth = 32; x.stroke(); }); for (const f of this.fallen) { x.fillStyle = 'rgba(214,60,40,.22)'; sz_kreis(x, f.x, f.y, 17); x.fill(); } for (const [, dx, dy, r] of SZ_K.dinge) { x.fillStyle = 'rgba(214,60,40,.22)'; sz_kreis(x, dx, dy, r + 2); x.fill(); } x.restore(); },
  kreisMalen(px, py, r, farbe, a){ x.save(); x.beginPath(); x.rect(0, SZ_OBEN - 2, W, 320); x.clip(); x.fillStyle = `rgba(${farbe},${.2 * a})`; sz_kreis(x, px, py, r); x.fill(); x.strokeStyle = `rgba(${farbe},${.95 * a})`; x.lineWidth = 2.2; x.stroke(); x.restore(); },
  duftMalen(f, zeit){
    const r = f.s.reich, eis = f.a >= 3, fa = eis ? '150,220,250' : '110,215,150';
    x.fillStyle = radial(f.x, f.y, r * .15, r, [[0, `rgba(${fa},.34)`], [.8, `rgba(${fa},.14)`], [1, `rgba(${fa},0)`]]); sz_kreis(x, f.x, f.y, r); x.fill();
    x.fillStyle = eis ? 'rgba(235,250,255,.85)' : 'rgba(70,175,105,.7)'; for (let i = 0; i < 6 + f.b; i++) { const a = zeit * .5 + i * 6.283 / (6 + f.b), q = r * (.55 + .3 * Math.sin(zeit * .9 + i * 2)); x.save(); x.translate(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q); x.rotate(a * 2); sz_oval(x, 0, 0, 3.4, 1.7); x.fill(); x.restore(); }
  },
  schuesseMalen(zeit){
    if (!this.drei) for (const g of this.schuesse) {
      if (g.k === 'teig') { const r = 5 + g.s.radius * .09 + Math.sin(Math.min(1, g.t) * Math.PI) * 2.5; x.fillStyle = 'rgba(40,20,5,.25)'; sz_oval(x, lerp(g.x0, g.x1, g.t), lerp(g.y0, g.y1, g.t) + 4, r, r * .5); x.fill(); x.fillStyle = radial(g.x, g.y, 1, r * 1.3, g.f.a >= 3 ? [[0, '#D9A266'], [1, '#7A4418']] : [[0, '#FFFBEE'], [1, '#E0BC80']], g.x - r * .3, g.y - r * .4); sz_kreis(x, g.x, g.y, r); x.fill(); x.strokeStyle = 'rgba(110,65,20,.65)'; x.lineWidth = 1; x.stroke(); continue; }
      const w = Math.atan2(g.vy, g.vx); x.strokeStyle = g.k === 'leim' ? 'rgba(246,190,40,.5)' : 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x - Math.cos(w) * 11, g.y - Math.sin(w) * 11); x.stroke();
      x.save(); x.translate(g.x, g.y);
      if (g.k === 'kaese') { x.rotate(w + (g.s.n > 2 ? 0 : g.w)); const s = g.s.wucht ? 1.35 : 1; x.scale(s, s); sz_stempel(sz_bild('kaese', 14, (q) => { q.fillStyle = '#FFD23E'; q.strokeStyle = '#9A6200'; q.lineWidth = 1.1; q.beginPath(); q.moveTo(6, 0); q.lineTo(-4.5, -4.6); q.lineTo(-4.5, 4.6); q.closePath(); q.fill(); q.stroke(); q.fillStyle = '#E09A00'; sz_kreis(q, -2, -1.4, 1.1); q.fill(); sz_kreis(q, -1.4, 1.8, .8); q.fill(); }), 0, 0); }
      else if (g.k === 'leim') { x.fillStyle = '#F6BE28'; x.strokeStyle = '#9A6200'; x.lineWidth = 1; sz_kreis(x, 0, 0, g.s.radius ? 6 : 4.6); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,230,.9)'; sz_kreis(x, -1.6, -1.6, 1.4); x.fill(); }
      else { x.rotate(g.w * .7); const kl = g.k === 'kruemel'; sz_stempel(sz_bild(kl ? 'kruemel' : 'brotwurf', 16, (q) => { q.fillStyle = radial(0, 0, 1, 7, [[0, '#F7CE8A'], [1, '#B06A28']], -2, -2); q.strokeStyle = '#6E3A10'; q.lineWidth = 1; if (kl) sz_rr(q, -3, -2.4, 6, 4.8, 1.6); else sz_oval(q, 0, 0, 6, 4.4); q.fill(); q.stroke(); if (!kl) { q.strokeStyle = '#FFE9B8'; q.lineWidth = 1.3; q.beginPath(); q.moveTo(-3, .6); q.lineTo(3, -.6); q.stroke(); } }), 0, 0); }
      x.restore();
    }
    for (const b of this.blitze) {
      if (b.t < 0) continue; const a = 1 - b.t;
      if (b.hieb) { x.save(); x.translate(b.x, b.y); x.scale(.8 + b.r / 45, .8 + b.r / 45); x.globalAlpha = a; for (const [f, br] of [[b.tiger ? '#E0452E' : '#C4501A', 5.5], ['#FFFFFF', 2.6]]) { x.strokeStyle = f; x.lineWidth = br; x.lineCap = 'round'; for (let i = -1; i <= 1; i++) { const l = Math.min(1, b.t * 3); x.beginPath(); x.moveTo(-9 + i * 7, -11); x.quadraticCurveTo(-5 + i * 7, -1, -9 + i * 7 + 14 * l, -11 + 22 * l); x.stroke(); } } x.restore(); continue; }
      const zick = () => { x.beginPath(); b.pkt.forEach(([px, py], i) => { if (!i) { x.moveTo(px, py); return; } const [ax, ay] = b.pkt[i - 1]; for (let k = 1; k < 4; k++) x.lineTo(lerp(ax, px, k / 4) + Math.sin(k * 7 + b.t * 30 + i * 3) * 5, lerp(ay, py, k / 4) + Math.cos(k * 5 + b.t * 30 + i) * 5); x.lineTo(px, py); }); x.stroke(); };
      x.lineCap = x.lineJoin = 'round'; x.strokeStyle = b.blau ? `rgba(90,150,255,${a * .8})` : `rgba(255,190,40,${a * .8})`; x.lineWidth = 6; zick(); x.strokeStyle = `rgba(255,255,245,${a})`; x.lineWidth = 2.2; zick();
    }
    for (const r of this.ringe) { const a = 1 - r.t; x.globalAlpha = a; x.strokeStyle = r.f; x.lineWidth = 1 + 4 * a; sz_kreis(x, r.x, r.y, r.r * ease.aus(r.t)); x.stroke(); x.globalAlpha = 1; }
    if (!this.drei) for (const f of this.fallen) if (f.sprung) { const s = f.sprung, t = s.t < .5 ? s.t * 2 : 2 - s.t * 2, px = lerp(f.x, s.x, t), py = lerp(f.y, s.y, t) - Math.sin(t * Math.PI) * 22; x.save(); x.translate(px, py); x.scale(1.1, 1.1); const n = f.b >= 4 ? 3 : 1; for (let i = n - 1; i >= 0; i--) sz_stempel(sz_bild('katze' + f.a + f.b, 50, (g) => SZ_AUFBAU.katze(g, f.a, f.b)), i * (i % 2 ? 13 : -7), i * 5); x.restore(); }
  },
  balkenMalen(){
    let boss = null;
    for (const t of this.tiere) { if (!t.p) continue; const B = SZ_TIERE[t.art].boss; if (B) { if (!boss || t.d > boss.d) boss = t; } if (t.brandT > 0 && !this.drei) { x.fillStyle = 'rgba(255,130,30,.55)'; sz_kreis(x, t.x, t.y - 6, 5); x.fill(); } if (!B && !SZ_TIERE[t.art].zaeh && !(t.art === 'dick' && t.hp < t.max)) continue; const bw = t.art === 'dick' ? 22 : B ? 48 : 38, yy = t.y - (t.art === 'dick' ? 20 : B ? 36 : 26), v = Math.max(0, t.hp / t.max); rr(t.x - bw / 2, yy, bw, 5, 2.5); x.fillStyle = 'rgba(40,20,5,.65)'; x.fill(); if (v > .04) { rr(t.x - bw / 2 + 1, yy + 1, (bw - 2) * v, 3, 1.5); x.fillStyle = v > .5 ? '#5BD46E' : v > .25 ? '#F2B400' : '#E0452E'; x.fill(); } }
    this.boss = boss;
  },
  geistMalen(g, zeit){
    const s = sz_werte({ art: this.bau, a: 0, b: 0, st: 1 }, this.verb), fa = g.ok ? '70,190,90' : '224,60,40', f = this.finger;
    if (f && !f.leiste && !f.bewegt && f.heb < 5) { /* kurzer Tipp: direkt unter dem Finger */ } else if (f) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(f.x, f.y - 12); x.lineTo(g.x, g.y + 18); x.stroke(); x.setLineDash([]); }
    this.kreisMalen(g.x, g.y, Math.max(s.reich, 20), fa, 1);
    x.globalAlpha = .9; if (!this.drei) sz_falleMalen({ art: this.bau, x: g.x, y: g.y, a: 0, b: 0, st: 1, ein: 1 }, zeit); x.globalAlpha = 1;
    x.strokeStyle = `rgb(${fa})`; x.lineWidth = 3; sz_kreis(x, g.x, g.y, 18.5); x.stroke();
    if (!g.ok) { x.strokeStyle = '#FFFFFF'; x.lineWidth = 5.5; x.lineCap = 'round'; for (const [f2, br] of [['#FFFFFF', 6], ['#E0402A', 3.4]]) { x.strokeStyle = f2; x.lineWidth = br; x.beginPath(); x.moveTo(g.x - 7, g.y - 7); x.lineTo(g.x + 7, g.y + 7); x.moveTo(g.x + 7, g.y - 7); x.lineTo(g.x - 7, g.y + 7); x.stroke(); } }
  },
  leisteMalen(zeit){
    // Holztheke
    x.fillStyle = 'rgba(25,10,0,.4)'; x.fillRect(0, 370, W, 5); holz(0, 374, W, 108, 0, '#A9713E', '#5E371A'); x.fillStyle = 'rgba(255,225,170,.5)'; x.fillRect(0, 374, W, 1.5);
    if (this.ausw) return;
    // Tempo
    sz_knopfFlaeche(SZ_TEMPO, this.speed > 1 ? '#FFD95A' : '#FFFBF2', this.speed > 1 ? '#E09A00' : '#E4CDA0', '#5E3A1E'); x.fillStyle = '#4B2A14'; for (let i = 0; i < this.speed; i++) { const px = 29 + (i - (this.speed - 1) / 2) * 9; x.beginPath(); x.moveTo(px - 4, 385); x.lineTo(px + 5, 391); x.lineTo(px - 4, 397); x.closePath(); x.fill(); } text(`${this.speed}×`, 29, 407, { gr: 12, farbe: '#4B2A14', schat: false });
    // Teigis Fähigkeit
    const held = this.kraftDa(); let lx = 56;
    if (held) { lx = 106; const voll = this.kraftCd <= 0; sz_knopfFlaeche(SZ_KRAFT, voll ? '#FFF6D8' : '#CFC0A8', voll ? '#FFC72C' : '#9A8A72', voll ? '#FFFFFF' : '#5E3A1E'); x.save(); x.globalAlpha = voll ? 1 : .5; x.fillStyle = '#FFFFFF'; x.strokeStyle = '#8A5A10'; x.lineWidth = 1.6; x.beginPath(); x.arc(70, 398, 7, 1.6, 4.4); x.arc(78, 392, 8.5, 3.4, 5.9); x.arc(88, 398, 7, 4.9, 7.7); x.closePath(); x.fill(); x.stroke(); x.restore(); if (!voll) { rr(SZ_KRAFT.rx, SZ_KRAFT.ry, SZ_KRAFT.w, SZ_KRAFT.h, 11); x.save(); x.clip(); x.fillStyle = 'rgba(40,20,5,.4)'; const h = 40 * this.kraftCd / 34; x.fillRect(56, 378, 46, h); x.restore(); text(String(Math.ceil(this.kraftCd)), 79, 397, { gr: 15, farbe: '#FFFFFF' }); } else { text('Mehl!', 79, 411, { gr: 10.5, farbe: '#7A4A00', schat: false }); const p = (zeit * 1.2) % 1; x.strokeStyle = `rgba(255,240,170,${1 - p})`; x.lineWidth = 2; rr(56 - p * 4, 378 - p * 4, 46 + p * 8, 40 + p * 8, 12); x.stroke(); } }
    // Mitte: nächste Welle oder Erklärung zur gewählten Falle
    const lw = 226 - lx, info = this.bau; rr(lx, 378, lw, 40, 10); x.fillStyle = 'rgba(40,20,8,.72)'; x.fill();
    if (info) { const A = SZ_ARTEN[info]; sz_passtText(A.n, lx + lw / 2, 390, lw - 12, { gr: 13, farbe: '#FFE08A', schat: false }); sz_passtText(this.finger ? A.info : 'Tippe aufs Feld', lx + lw / 2, 406, lw - 12, { gr: 11, farbe: '#F5E6C8', art: '700', schat: false }); }
    else if (this.boss && !this.boss.weg) { const v = Math.max(0, this.boss.hp / this.boss.max), bx = lx + 30, bb = lw - 36; sz_tierIcon(this.boss.art, lx + 15, 400, .42); sz_passtText(SZ_TIERE[this.boss.art].name, bx + bb / 2, 388, bb, { gr: 11.5, farbe: '#FFB49C', schat: false }); rr(bx, 397, bb, 13, 6.5); x.fillStyle = 'rgba(0,0,0,.5)'; x.fill(); if (v > .03) { rr(bx + 1.5, 398.5, (bb - 3) * v, 10, 5); x.fillStyle = linear(0, 398, 0, 409, [[0, '#FF8A6A'], [1, '#C0281C']]); x.fill(); } x.fillStyle = 'rgba(255,246,220,.75)'; for (const q of [1 / 3, 2 / 3]) x.fillRect(bx + bb * q, 398, 1.5, 11); }
    else {
      const w = this.vorschauWelle(), zaehl = {}; for (const [art, n] of sz_welle(w)) zaehl[art] = (zaehl[art] || 0) + n;
      const arten = SZ_TIER_REIHE.filter((a) => zaehl[a]), br = Math.min(42, (lw - 8) / arten.length); text(w === this.welle ? 'Jetzt' : 'Gleich', lx + lw / 2, 385, { gr: 10.5, farbe: '#E8CFA0', art: '700', schat: false });
      arten.forEach((a, i) => { const px = lx + lw / 2 + (i - (arten.length - 1) / 2) * br; sz_tierIcon(a, px - 3, 400, .62); x.lineWidth = 3; x.strokeStyle = 'rgba(40,20,8,.95)'; x.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.strokeText(String(zaehl[a]), px + 9, 411); text(String(zaehl[a]), px + 9, 411, { gr: 11, farbe: '#FFFFFF', schat: false }); });
    }
    // Welle starten
    const st = this.startStand(), B = SZ_START, ruf = st.geht && this.pause <= 0, lockt = st.geht && this.pause > 0 && this.fallen.length > 0;
    if (lockt) { const p = (zeit * .9) % 1; x.strokeStyle = `rgba(190,255,170,${(1 - p) * .9})`; x.lineWidth = 2.5; rr(B.rx - p * 5, B.ry - p * 5, B.w + p * 10, B.h + p * 10, 14); x.stroke(); }
    sz_knopfFlaeche(B, !st.geht ? '#A89A88' : ruf ? '#FFB64A' : '#7EDB6A', !st.geht ? '#7C6E5C' : ruf ? '#D06A12' : '#2F9A47', st.geht ? '#FFFFFF' : '#5E4A34');
    if (this.pause > 0 && this.pauseVon) { rr(B.rx + 6, B.ry + 34, B.w - 12, 3, 1.5); x.fillStyle = 'rgba(20,60,20,.45)'; x.fill(); rr(B.rx + 6, B.ry + 34, Math.max(3, (B.w - 12) * this.pause / this.pauseVon), 3, 1.5); x.fillStyle = '#FFF6C8'; x.fill(); }
    sz_passtText(st.t, B.rx + B.w / 2 + (st.geht ? 6 : 0), B.ry + (st.bonus ? 13 : 19), B.w - 26, { gr: 13, farbe: '#FFFFFF' }); if (st.geht) { x.fillStyle = '#FFFFFF'; const sy = B.ry + (st.bonus ? 13 : 19); x.beginPath(); x.moveTo(B.rx + 7, sy - 5); x.lineTo(B.rx + 15, sy); x.lineTo(B.rx + 7, sy + 5); x.closePath(); x.fill(); }
    if (st.bonus) { sz_kornIcon(B.rx + B.w / 2 - 28, B.ry + 27, .6); text(`+${st.bonus} jetzt`, B.rx + B.w / 2 + 6, B.ry + 27, { gr: 11, farbe: '#FFF6C8', schat: false }); }
    // Fallen
    for (const b of this.leiste()) {
      const geht = b.frei && !b.voll && this.geld >= b.preis, an = this.bau === b.art, mx = b.rx + b.w / 2, neu = this.neuArt > 0 && b.frei && SZ_ARTEN[b.art].ab === this.fertigBis + 1;
      sz_knopfFlaeche(b, !b.frei ? '#8E7A64' : an ? '#FFF6C8' : geht ? '#FFFBF2' : '#D8CBB6', !b.frei ? '#6A5540' : an ? '#FFC72C' : geht ? '#EBD3A2' : '#B5A48A', an ? '#FFFFFF' : neu ? '#5BD46E' : '#5E3A1E', 9);
      x.save(); x.globalAlpha = geht || an ? 1 : b.frei ? .55 : .3; if (neu) x.translate(0, -Math.abs(Math.sin(zeit * 5)) * 3); x.translate(mx, 440 + (b.art === 'teigi' ? 1 : 0)); x.scale(.86, .86); sz_falleMalen({ art: b.art, x: 0, y: 0, a: 0, b: 0, st: 1 }, zeit, 'icon'); x.restore();
      if (!b.frei) { x.fillStyle = '#FFF6E4'; rr(mx - 6, 438, 12, 9, 2); x.fill(); x.strokeStyle = '#FFF6E4'; x.lineWidth = 2; x.beginPath(); x.arc(mx, 438, 4, Math.PI, 0); x.stroke(); text(`W. ${SZ_ARTEN[b.art].ab}`, mx, 466, { gr: 10.5, farbe: '#FFF6E4', schat: false }); }
      else if (b.voll) text('steht', mx, 466, { gr: 10.5, farbe: '#5E4A34', schat: false });
      else sz_preisSchild(mx, 467, b.preis, geht);
    }
  },
  menuMalen(zeit){
    const f = this.ausw, A = SZ_ARTEN[f.art], k = this.menuKnoepfe();
    x.fillStyle = 'rgba(35,16,5,.55)'; x.fillRect(0, 368, W, 112); x.fillStyle = '#FFC72C'; x.fillRect(0, 367, W, 2);
    sz_passtText(A.held ? `Teigi, Stufe ${f.st}` : A.n, 10, 383, 126, { gr: 14, farbe: '#FFE08A', ausr: 'left' });
    sz_passtText(f.art === 'korn' ? `${f.s.ertrag} Körner je Ernte` : f.art === 'minz' ? `Bremst ${Math.round(f.s.bremse * 100)} %` : `Schaden ${Math.round(f.s.schaden * (f.s.n || 1))}${f.hilfe ? `, +${Math.round(f.hilfe * 100)} % Tempo` : ''}`, 10, 399, 126, { gr: 11, farbe: '#F5E6C8', art: '700', ausr: 'left', schat: false });
    for (const b of k) {
      const mx = b.rx + b.w / 2;
      if (b.typ === 'ziel') { sz_knopfFlaeche(b, '#FFFBF2', '#E4CDA0', '#5E3A1E'); text('Zielt auf', mx, b.ry + 11, { gr: 10.5, farbe: '#7A5A34', art: '700', schat: false }); text(SZ_ZIELWAHL[f.wahl], mx, b.ry + 25, { gr: 13, farbe: '#4B2A14', schat: false }); }
      else if (b.typ === 'weg') { sz_knopfFlaeche(b, '#FFD9CC', '#D98468', '#7A2A18'); text('Verkaufen', mx, b.ry + 11, { gr: 11, farbe: '#5A1A0C', schat: false }); sz_kornIcon(mx - 14, b.ry + 25, .7); text(`+${-b.preis}`, mx + 6, b.ry + 25.5, { gr: 12.5, farbe: '#5A1A0C', schat: false }); }
      else if (b.typ === 'zu') { sz_knopfFlaeche(b, '#8E6A48', '#5E3A1E', '#FFE9B0'); x.strokeStyle = '#FFF6E4'; x.lineWidth = 3.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(mx - 6, b.ry + 12); x.lineTo(mx + 6, b.ry + 24); x.moveTo(mx + 6, b.ry + 12); x.lineTo(mx - 6, b.ry + 24); x.stroke(); }
      else {
        const [h, d] = SZ_WEGFARBE[b.weg], geld = this.geld >= b.preis, geht = b.u && b.darf && geld; sz_knopfFlaeche(b, geht ? '#FFFBF2' : '#D8CBB6', geht ? '#F0DCB2' : '#B5A48A', geht ? h : '#6A5540', 12);
        // Bild: so sieht die Falle nach dem Ausbau aus
        rr(b.rx + 4, b.ry + 4, 44, 56, 9); x.fillStyle = linear(0, b.ry, 0, b.ry + 64, [[0, h], [1, d]]); x.fill();
        const na = f.a + (b.weg === 0 && b.u && b.darf ? 1 : 0), nb = f.b + (b.weg === 1 && b.u && b.darf ? 1 : 0); x.save(); x.globalAlpha = b.u && !b.darf ? .4 : 1; sz_falleMalen({ art: f.art, x: b.rx + 26, y: b.ry + 27, a: na, b: nb }, zeit, 'icon'); x.restore();
        for (let i = 0; i < SZ_MAX; i++) { x.fillStyle = i < b.stufe ? '#FFE27A' : 'rgba(255,255,255,.35)'; sz_kreis(x, b.rx + 13 + i * 8.7, b.ry + 53, 3); x.fill(); x.strokeStyle = 'rgba(40,20,5,.5)'; x.lineWidth = .8; x.stroke(); }
        const tx = b.rx + 54, tw = b.w - 60;
        if (!b.u) { text(SZ_WEGNAME[f.art][b.weg], tx, b.ry + 22, { gr: 13, farbe: '#4B2A14', ausr: 'left', schat: false }); text('Höchste Stufe!', tx, b.ry + 40, { gr: 12, farbe: '#2F7A3A', ausr: 'left', schat: false }); }
        else if (!b.darf) { text(SZ_WEGNAME[f.art][b.weg], tx, b.ry + 18, { gr: 13, farbe: '#5E4A34', ausr: 'left', schat: false }); text('Nur ein Weg', tx, b.ry + 35, { gr: 11, farbe: '#5E4A34', art: '700', ausr: 'left', schat: false }); text('geht bis oben', tx, b.ry + 48, { gr: 11, farbe: '#5E4A34', art: '700', ausr: 'left', schat: false }); }
        else { sz_passtText(b.u.n, tx, b.ry + 14, tw, { gr: 13, farbe: '#3A1E0C', ausr: 'left', schat: false }); sz_passtText(b.u.z, tx, b.ry + 30, tw, { gr: 11, farbe: '#6B4A2A', art: '700', ausr: 'left', schat: false }); sz_preisSchild(tx + 27, b.ry + 49, b.preis, geld, d); if (geht) { x.fillStyle = '#3DAA55'; const ux = b.rx + b.w - 17, uy = b.ry + 49; x.beginPath(); x.moveTo(ux, uy - 9); x.lineTo(ux + 8, uy); x.lineTo(ux + 3.4, uy); x.lineTo(ux + 3.4, uy + 7); x.lineTo(ux - 3.4, uy + 7); x.lineTo(ux - 3.4, uy); x.lineTo(ux - 8, uy); x.closePath(); x.fill(); } }
      }
    }
    if (A.held) { // Teigi: Erfahrung statt Ausbau
      rr(8, 412, 344, 62, 12); x.fillStyle = linear(0, 412, 0, 474, [[0, '#FFFBF2'], [1, '#F0DCB2']]); x.fill(); teigi(36, 468, 52);
      const st = f.st, von = SZ_HELD[st - 1], bis = SZ_HELD[st] || von, v = st >= 10 ? 1 : (this.xp - von) / (bis - von); rr(68, 422, 272, 13, 6.5); x.fillStyle = 'rgba(75,42,20,.25)'; x.fill(); rr(69, 423, Math.max(8, 270 * v), 11, 5.5); x.fillStyle = linear(0, 422, 0, 435, [[0, '#FFD95A'], [1, '#E09A00']]); x.fill();
      text(st >= 10 ? 'Höchste Stufe!' : 'Wird mit jedem Schädling stärker', 204, 446, { gr: 12, farbe: '#4B2A14', schat: false });
      text({ 1: 'Stufe 3: Mehlwolke', 2: 'Stufe 3: Mehlwolke', 3: 'Stufe 4: wirft 2 Brötchen', 4: 'Stufe 5: sieht getarnte', 5: 'Stufe 6: bricht Panzer', 6: 'Stufe 8: wirft 3 Brötchen', 7: 'Stufe 8: wirft 3 Brötchen' }[st] || 'Kann schon alles', 204, 462, { gr: 11, farbe: '#7A5A34', art: '700', schat: false });
    }
  },
  oberMalen(zeit){
    if (!laeuft || this.vorbei) return;
    if (!this.fallen.length && !this.bau && this.banner <= 0) { // Erste Schritte: Finger zieht eine Falle aufs Feld
      const p = (zeit * .45) % 1, t = ease.aus(Math.min(1, p * 1.5)), zx = 150, zy = 214, px = lerp(26, zx, t), py = lerp(440, zy + 30, t); this.zettel('Zieh die Mausefalle neben den Weg', 104);
      x.globalAlpha = p > .85 ? (1 - p) / .15 : 1; if (t > .1) sz_falleMalen({ art: 'falle', x: px, y: py - 26, a: 0, b: 0, ein: 1 }, zeit, this.drei ? 'icon' : undefined); x.fillStyle = '#FFE3C4'; x.strokeStyle = '#4B2A14'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 5, py + 26); x.lineTo(px - 5, py + 2); x.quadraticCurveTo(px, py - 6, px + 5, py + 2); x.lineTo(px + 5, py + 12); x.quadraticCurveTo(px + 16, py + 12, px + 14, py + 26); x.closePath(); x.fill(); x.stroke(); x.globalAlpha = 1;
    } else if (this.hinweise.length && this.banner <= 0 && !this.bau) { const h = this.hinweise[0]; x.globalAlpha = Math.min(1, h.z * 5, (4 - h.z) * 3); this.zettel(h.t, 104); x.globalAlpha = 1; }
    if (this.gem || this.meister) text(this.gem ? 'Feierabend' : 'Meister', 14, 58, { gr: 10.5, farbe: 'rgba(255,240,215,.9)', ausr: 'left', schat: false });
    if (this.banner > 0 && !this.bau) { const a = klemm(this.banner * 3, 0, 1); x.save(); x.globalAlpha = a; x.translate(W / 2, 48); x.scale(.9 + a * .1, .9 + a * .1); x.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif'; const bw = klemm(x.measureText(this.bannerSub).width + 30, 130, 336); rr(-bw / 2, -17, bw, 34, 13); x.fillStyle = linear(0, -17, 0, 17, [[0, '#8C3F2E'], [1, '#5A2014']]); x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 1.8; x.stroke(); text(this.bannerText, 0, -6, { gr: 15, farbe: '#FFE08A', schrift: 'Fraunces' }); sz_passtText(this.bannerSub, 0, 9, bw - 20, { gr: 10.5, farbe: '#FFF0D4', art: '700', schat: false }); x.restore(); }
  },
  zettel(t, yy){ x.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif'; const bw = Math.min(340, x.measureText(t).width + 28); rr(W / 2 - bw / 2, yy - 14, bw, 28, 14); x.fillStyle = 'rgba(43,23,10,.92)'; x.fill(); x.strokeStyle = '#FFC72C'; x.lineWidth = 1.6; x.stroke(); sz_passtText(t, W / 2, yy, bw - 22, { gr: 13, farbe: '#FFE08A', schat: false }); },
  wahlMalen(zeit){
    if (!sz_vorschau.b || sz_vorschau.skal !== SKAL) sz_vorschau = { skal: SKAL, b: SZ_KARTEN.map((K) => sz_hintergrund(K, true)) };
    holz(-4, -4, W + 8, H + 8, 0, '#8E5C34', '#4A2A14'); x.fillStyle = radial(180, 60, 10, 420, [[0, 'rgba(255,215,130,.35)'], [1, 'rgba(30,12,0,.35)']]); x.fillRect(0, 0, W, H);
    text('Welches Lager schützt du?', W / 2, 81, { gr: 19, farbe: '#FFE08A', schrift: 'Fraunces' });
    SZ_KARTEN.forEach((K, i) => {
      const r = sz_wahlRect(i), t = klemm(this.wahl.t * 4 - i * .25, 0, 1), an = K === SZ_K, best = sz_merk.lesen('best' + K.key); x.save(); x.globalAlpha = t; x.translate(0, (1 - ease.aus(t)) * 24);
      rr(r.rx, r.ry + 4, r.w, r.h, 14); x.fillStyle = 'rgba(20,8,0,.45)'; x.fill(); rr(r.rx, r.ry, r.w, r.h, 14); x.fillStyle = linear(0, r.ry, 0, r.ry + r.h, [[0, '#FFFBF2'], [1, '#F0DAAE']]); x.fill(); x.strokeStyle = an ? '#FFC72C' : '#C9A46A'; x.lineWidth = an ? 3.5 : 1.5; x.stroke();
      x.save(); rr(r.rx + 7, r.ry + 7, r.w - 14, 112, 9); x.clip(); x.drawImage((D3.an && DREI.schutz.vorschau[i]) || sz_vorschau.b[i], r.rx + 7, r.ry + 3, r.w - 14, 129); x.restore(); rr(r.rx + 7, r.ry + 7, r.w - 14, 112, 9); x.strokeStyle = 'rgba(75,42,20,.6)'; x.lineWidth = 1.2; x.stroke();
      text(K.name, r.rx + 10, r.ry + 133, { gr: 14.5, farbe: '#3A1E0C', ausr: 'left', schat: false });
      const f = ['#2F9A47', '#C98A00', '#D0651A', '#C0392B'][i]; text(K.wort, r.rx + 10, r.ry + 152, { gr: 12, farbe: f, ausr: 'left', schat: false }); text(best ? `Beste Welle ${best}` : K.faktor > 1 ? `Punkte ×${String(K.faktor).replace('.', ',')}` : 'Zum Einstieg', r.rx + r.w - 10, r.ry + 152, { gr: 11, farbe: '#7A5A34', art: '700', ausr: 'right', schat: false });
      if (best && K.faktor > 1) { rr(r.rx + r.w - 50, r.ry + 12, 38, 17, 8.5); x.fillStyle = 'rgba(43,23,10,.85)'; x.fill(); text(`×${String(K.faktor).replace('.', ',')}`, r.rx + r.w - 31, r.ry + 21, { gr: 11, farbe: '#FFE08A', schat: false }); }
      x.restore();
    });
    text('Tippe ein Lager an', W / 2, 463, { gr: 12, farbe: '#F5E6C8', art: '700', schat: false });
  },
};
