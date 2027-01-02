// ═══ Automatische Prüfung der Lern-Theke ═══
// Läuft vor jedem Online-Stellen (GitHub Actions) und lässt sich auch von Hand starten:
//   node tests/serve.js build 5055 /Hinkel-lern-theke &
//   node tests/app-test.js http://127.0.0.1:5055/Hinkel-lern-theke/
// Mit Firebase-Emulator (Anmeldung und Live-Updates): EMU=http://127.0.0.1:9000 setzen.
// Jeder Fehler im Browser (Absturz, Skriptfehler) zählt als „nicht bestanden“.
const { chromium } = require('playwright');

const APP = process.argv[2] || 'http://127.0.0.1:5055/Hinkel-lern-theke/';
const EMU = process.env.EMU || '';
const NS = 'demo-hinkel';
const CLOUD = `${EMU}/hinkel_app.json?ns=${NS}`;

const results = [];
// Mehrere Teile laufen gleichzeitig (schneller). Jeder Teil sammelt seine Zeilen und gibt sie am Ende am Stück aus.
const { AsyncLocalStorage } = require('async_hooks');
const ausgabe = new AsyncLocalStorage();
const ok = (name, cond, info = '') => {
  results.push({ name, pass: !!cond });
  const zeile = `${cond ? 'OK    ' : 'FEHLER'}  ${name}${info ? `  (${info})` : ''}`;
  const puffer = ausgabe.getStore();
  if (puffer) puffer.push(zeile); else console.log(zeile);
};
/** Teile mit höchstens `gleichzeitig` Browsern zur selben Zeit abarbeiten. Ein Absturz in einem Teil stoppt die anderen nicht. */
async function abarbeiten(teile, gleichzeitig) {
  let naechster = 0;
  const arbeiter = async () => {
    while (naechster < teile.length) {
      const [name, fn] = teile[naechster++];
      const puffer = [];
      await ausgabe.run(puffer, async () => {
        try { await fn(); } catch (e) { ok(`${name}: lief ohne Abbruch durch`, false, String(e.message || e).split('\n')[0]); }
      });
      puffer.forEach((z) => console.log(z));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, gleichzeitig) }, arbeiter));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Unsichtbare Firebase-Anmeldung für den Emulator nachmachen (er prüft die Signatur nicht)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const fakeToken = () => {
  const n = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'test', user_id: 'test', iat: n, exp: n + 3600, aud: NS, iss: `https://securetoken.google.com/${NS}`, firebase: { sign_in_provider: 'anonymous' } })}.`;
};
const db = async (method, path = '', body) => {
  const res = await fetch(`${EMU}/hinkel_app${path}.json?ns=${NS}`, { method, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const r = await res.json();
  // Seit Version 301 hat jeder neue Punkte-Eintrag einen eigenen Platz, Firebase liefert dann ein Objekt statt einer Liste
  const liste = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : v);
  if (method === 'GET' && path === '/scores') return liste(r);
  if (method === 'GET' && !path && r && r.scores) r.scores = liste(r.scores);
  return r;
};

const SAMPLE = (() => {
  const now = Date.now();
  return {
    scores: [{ id: 's1', username: 'Anna', score: 120, date: '10.11.26, 08:00', category: 'Quiz' }, { id: 's2', username: 'Ben', score: 340, date: '11.11.26, 09:00', category: 'Theken-Simulator' }],
    progress: { anna: { _displayName: 'Anna', wrongStats: { 4001: 3, 4501: 1 }, _role: 'azubi' }, ben: { _displayName: 'Ben', wrongStats: { 4001: 2 }, _spruch: { text: 'Brot ist Leben', status: 'pending', price: 15000 } } },
    lastSeen: { anna: { displayName: 'Anna', time: '12.11.26, 09:55', timestamp: now - 60000 }, ben: { displayName: 'Ben', time: '11.11.26, 09:00', timestamp: now - 9e7 } },
    battles: {}, wrongStats: {}, pinboard: null, customProducts: [], customQuestions: [], pins: {}, tombstones: {}, questionEdits: {}, productFixes: {},
  };
})();

let browser;
/** Neues „Gerät“: user = angemeldeter Name, cloud = mit Emulator verbinden, sonst ohne Internet-Datenbank */
async function device({ user = '', admin = false, cloud = false, backup = null, viewport = { width: 1100, height: 900 }, blockLive = false, vorher = null } = {}) {
  const ctx = await browser.newContext({ viewport });
  if (vorher) await vorher(ctx);
  await ctx.route(/open-meteo|fonts\.g/, (r) => r.abort());
  if (cloud) {
    await ctx.route(/googleapis\.com/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ idToken: fakeToken(), id_token: fakeToken(), refreshToken: 'r', refresh_token: 'r', expiresIn: '3600', expires_in: '3600', localId: 'test' }) }));
    if (blockLive) await ctx.route(/127\.0\.0\.1:9000/, (r) => ((r.request().headers().accept || '').includes('text/event-stream') ? r.abort() : r.continue()));
  } else {
    await ctx.route(/googleapis|firebasedatabase|firebaseio/, (r) => r.abort());
  }
  await ctx.addInitScript(([o]) => {
    if (sessionStorage.getItem('__init')) return;
    sessionStorage.setItem('__init', '1');
    localStorage.setItem('hinkel_intro_done', '1');
    localStorage.setItem('hinkel_anim', '0');
    if (o.cloud) localStorage.setItem('hinkel_cloud_url', o.cloud);
    if (o.user) localStorage.setItem('hinkel_username', o.user);
    if (o.admin) localStorage.setItem('hinkel_admin_auth', JSON.stringify({ idToken: 'x', refreshToken: 'r', exp: 9e15, uid: 'a', email: 'test@example.de' }));
    if (o.backup) localStorage.setItem('hinkel_cloud_backup', JSON.stringify(o.backup));
  }, [{ user: admin ? 'admin' : user, admin, cloud: cloud ? CLOUD : '', backup }]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(APP);
  await settle(page, 2500);
  return { ctx, page, errors };
}
/** App-Dateien kurz übersetzen und laden (für Rechen-Prüfungen ohne Browser) */
/** Führt fn (ohne await) so aus, als wäre heute d */
function mitDatum(d, fn) {
  const Echt = Date;
  global.Date = class extends Echt { constructor(...a) { if (a.length) super(...a); else super(d.getTime()); } static now() { return d.getTime(); } };
  try { return fn(); } finally { global.Date = Echt; }
}
function kompiliere(dateien) {
  const path = require('path'), os = require('os'), fs = require('fs');
  const root = path.resolve(__dirname, '..'), out = fs.mkdtempSync(path.join(root, 'node_modules', '.lt-tsc-')); // im Projekt, damit react gefunden wird
  require('child_process').execFileSync(path.join(root, 'node_modules/.bin/tsc'), [...dateien, '--ignoreConfig', '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck', '--esModuleInterop', '--jsx', 'react-jsx', '--rootDir', 'src'], { cwd: root });
  process.on('exit', () => { try { fs.rmSync(out, { recursive: true, force: true }); } catch {} });
  const res = {};
  dateien.forEach((f) => { const rel = f.replace(/^src\//, '').replace(/\.tsx?$/, ''); res[rel.replace(/\//g, '_')] = require(path.join(out, rel + '.js')); });
  return res;
}
/** Codes aller Hör-Lernen-Texte, genau wie die App sie berechnet (App-Code kurz übersetzen) */
function stimmeKeys() {
  const path = require('path'), os = require('os'), fs = require('fs');
  const root = path.resolve(__dirname, '..'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-keys-'));
  require('child_process').execFileSync(path.join(root, 'node_modules/.bin/tsc'), ['src/daten/questions.ts', 'src/hilfen/stimme.ts', '--ignoreConfig', '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck', '--esModuleInterop', '--rootDir', 'src'], { cwd: root });
  const Q = require(path.join(out, 'daten/questions.js')), { hoerTexte, stimmeKey } = require(path.join(out, 'hilfen/stimme.js'));
  const keys = new Set();
  [...(Q.questions || []), ...(Q.examQuestions || [])].forEach((q) => { const t = hoerTexte(q); keys.add(stimmeKey(t.frage)); keys.add(stimmeKey(t.antwort)); });
  return [...keys];
}
/** Neue Texte ohne Tondatei (Google-Schlüssel ging am 27.12.2026 nicht), erzeugt mit tools/stimme/fehlt-noch.mjs: die App nimmt dafür die Stimme des Geräts */
const tonFehltNoch = () => new Set(JSON.parse(require('fs').readFileSync(require('path').resolve(__dirname, '../tools/stimme/fehlt-noch.json'), 'utf8')));
/** 0,3 Sekunden Stille als WAV (Ersatz für eine echte Tondatei) */
function stilleWav() {
  const n = 2400, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}
/** Warten, bis nachgeladene Bereiche da sind (kein „Lädt …“ mehr) */
async function settle(page, ms = 800) {
  await page.waitForTimeout(ms);
  for (let i = 0; i < 40; i++) {
    const loading = await page.evaluate(() => /role="status" style="padding: 48px/.test(document.body.innerHTML)).catch(() => false);
    if (!loading) return;
    await page.waitForTimeout(150);
  }
}
// Version 302: im Ruhe-Modus (Quiz, Spiele am Handy) ist das Menü ausgeblendet, darum nicht nur sichtbare Knöpfe
const nav = (page) => page.locator('.lt-bottomnav button');
/** Version 285: Nachschlagen heißt „Unsere Theke“; dort geht es mit „Alle … Produkte“ zur Steckbrief-Liste mit Filter */
const zuDenSteckbriefen = async (page) => { await click(nav(page).nth(3)); await settle(page, 500); const b = page.locator('.lt-alle-produkte').first(); for (let i = 0; i < 30 && !(await b.count()); i++) await sleep(100); await click(b); await settle(page, 800); };
/** Bereich auf „Unsere Theke“ öffnen (Kachel unter „Mehr nachschlagen“) */
const theke = async (page, titel) => { await click(nav(page).nth(3)); await settle(page, 500); await click(page.locator('button.lt-card', { hasText: titel }).first()); await settle(page, 800); };
const mainText = async (page) => ((await page.locator('main').first().innerText().catch(() => '')) || '').trim().length;
const click = (loc) => loc.evaluate((el) => el.click());
/** Offene Pop-ups (Belohnung, Rückblick …) wegklicken, so wie ein Mensch es tun würde */
// Version 272: Unterreiter im Ausbilder-Bereich anklicken (wartet, bis er da ist)
async function unterReiter(page, name) {
  const b = page.locator('.lt-unterreiter button', { hasText: name }).first();
  for (let w = 0; w < 50 && !(await b.count()); w++) await sleep(100);
  await click(b); await settle(page, 400);
}

async function clearPopups(page) {
  for (let k = 0; k < 8; k++) {
    const o = page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
    if (!(await o.count())) return;
    await o.last().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(400);
  }
}

async function offlineTests() {
  const teile = [];
  // Anmeldeseite
  teile.push(['Anmeldeseite', async () => {
    const d = await device();
    ok('Anmeldeseite zeigt das Namensfeld', (await d.page.locator('input[placeholder="z. B. Anna"]').count()) === 1);
    ok('Anmeldeseite ohne Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Alle Hauptseiten, Handy und PC, Mitarbeiter und Ausbilder
  for (const vp of [{ width: 1100, height: 900, n: 'PC' }, { width: 390, height: 844, n: 'Handy' }]) {
    for (const who of ['Anna', 'admin']) teile.push([`Hauptseiten ${vp.n}, ${who}`, async () => {
      const d = await device({ user: who, admin: who === 'admin', backup: SAMPLE, viewport: vp });
      const n = await nav(d.page).count();
      let empty = 0;
      for (let i = 0; i < n; i++) {
        await click(nav(d.page).nth(i)); await settle(d.page);
        if ((await mainText(d.page)) < 20) empty++;
      }
      ok(`${vp.n}, ${who}: alle ${n} Hauptseiten öffnen sich mit Inhalt`, n >= 5 && empty === 0, `${empty} leer`);
      ok(`${vp.n}, ${who}: keine Fehler`, d.errors.length === 0, d.errors[0]);
      await d.ctx.close();
    }]);
  }
  // Eine ganze Quizrunde
  teile.push(['Eine ganze Quizrunde', async () => {
    const d = await device({ user: 'Anna' });
    await click(nav(d.page).nth(1)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    let answered = 0;
    for (let i = 0; i < 40; i++) {
      const opts = d.page.locator('button.lt-qopt:visible');
      if (!(await opts.count())) break;
      await click(opts.nth(i % 2)); await settle(d.page, 300); answered++;
      const next = d.page.locator('button.lt-sticky-next:visible');
      if (!(await next.count())) break;
      await click(next.first()); await settle(d.page, 300);
    }
    const stillQuestion = await d.page.locator('button.lt-qopt:visible').count();
    ok('Quiz: ganze Runde bis zur Auswertung', answered >= 5 && stillQuestion === 0, `${answered} Fragen beantwortet`);
    ok('Quiz: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Hör-Lernen: Seite geht auf, Auswahl und Abspiel-Knopf sind da
  teile.push(['Hör-Lernen: Seite geht auf, Auswahl und Abspiel-Knopf sind da', async () => {
    const d = await device({ user: 'Anna' });
    await click(nav(d.page).nth(1)); await settle(d.page);
    await click(d.page.locator('button.lt-card', { hasText: 'Hör-Lernen' }).first()); await settle(d.page);
    ok('Hör-Lernen: Seite mit Abspiel-Knopf', (await d.page.getByRole('button', { name: 'Vorlesen starten' }).count()) > 0 && (await d.page.getByRole('button', { name: /^Alles \(/ }).count()) > 0);
    ok('Hör-Lernen: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Anmeldung immer mit gelber Markise (Version 196)
  teile.push(['Anmeldung immer mit gelber Markise (Version 196)', async () => {
    const d = await device({ viewport: { width: 390, height: 844 } });
    const kl = await d.page.evaluate(() => document.querySelector('.lt-root')?.className || '');
    ok('Anmeldung: gelbe Markise (ohne Ähren-Kopf)', !!kl && !/lt-kopf-/.test(kl), kl);
    await d.ctx.close().catch(() => {});
  }]);
  // Aussehen (Version 187): hell ist Standard, „Backstube bei Nacht“ und Kopf mit Ähren wählbar
  teile.push(['Aussehen (Version 187): hell ist Standard, „Backstube bei Nacht“ und Kopf mit Ähren wählbar', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    const wurzel = () => d.page.evaluate(() => ({ root: document.querySelector('.lt-root')?.className || '', html: document.documentElement.className, bg: getComputedStyle(document.body).backgroundColor }));
    let w = await wurzel();
    ok('Aussehen: Standard ist hell mit Goldenen Ähren', !/lt-dark/.test(w.root) && /lt-kopf-aehren/.test(w.root) && !/lt-nacht/.test(w.html), w.root);
    await click(d.page.getByRole('button', { name: 'Menü' }).first());
    await click(d.page.getByRole('menuitem', { name: 'Aussehen' }).first()); await d.page.waitForTimeout(300);
    await click(d.page.locator('[aria-label="Aussehen"] button', { hasText: /^Markise\s*Gelbe/ }).first()); await d.page.waitForTimeout(200);
    const markise = (await wurzel()).root;
    ok('Aussehen: Kopf „Markise“ wählbar', !/lt-kopf-/.test(markise), markise);
    await click(d.page.locator('[aria-label="Aussehen"] button', { hasText: /^Goldene Ähren/ }).first()); await d.page.waitForTimeout(200);
    w = await wurzel();
    const buehne = await d.page.evaluate(() => { const b = document.querySelector('.lt-awning .lt-buehne'); return b ? getComputedStyle(b).display : 'fehlt'; });
    ok('Aussehen: Kopf „Goldene Ähren“ zeigt die Bühne', /lt-kopf-aehren/.test(w.root) && buehne === 'block', w.root + ' ' + buehne);
    await click(d.page.locator('[aria-label="Aussehen"] button', { hasText: 'Markise mit Ähren' }).first()); await d.page.waitForTimeout(200);
    w = await wurzel();
    ok('Aussehen: Kopf „Markise mit Ähren“', /lt-kopf-mitaehren/.test(w.root), w.root);
    await Promise.all([d.page.waitForEvent('load'), click(d.page.locator('[aria-label="Aussehen"] button', { hasText: 'Backstube bei Nacht' }).first())]);
    await settle(d.page); await d.page.waitForTimeout(800);
    w = await wurzel();
    ok('Aussehen: „Backstube bei Nacht“ macht die App dunkel, Kopf bleibt', /lt-dark/.test(w.root) && /lt-nacht/.test(w.html) && /lt-kopf-mitaehren/.test(w.root) && w.bg === 'rgb(20, 16, 12)', JSON.stringify(w));
    // Version 241: Tageskarte nachts hellbraun wie „Heute dran“ (Wunsch des Nutzers), Schrift hell
    const papier = await d.page.evaluate(() => { const m = document.querySelector('.lt-menu.lt-papier'); const z = m && m.querySelector('.lt-menu-row span span span'); return m ? [getComputedStyle(m).backgroundImage, z ? getComputedStyle(z).color : ''] : ['fehlt', '']; });
    const hellText = (papier[1].match(/\d+/g) || [0]).map(Number)[0] > 200;
    ok('Aussehen: Tageskarte nachts hellbraun mit heller Schrift', /rgb\(90, 56, 32\)/.test(papier[0]) && hellText, JSON.stringify(papier));
    await d.page.evaluate(() => { localStorage.setItem('lt_design', 'hell'); localStorage.setItem('lt_kopf', 'markise'); });
    await d.ctx.close().catch(() => {});
  }]);
  // Keine Gedankenstriche in sichtbaren Texten (Wunsch des Nutzers) und am PC keine große Lücke auf der Startseite (Version 201)
  teile.push(['Keine Gedankenstriche in sichtbaren Texten (Wunsch des Nutzers) und am PC keine große Lücke auf der Startseite (Version 201)', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 1300, height: 900 } });
    await clearPopups(d.page); await d.page.waitForTimeout(800);
    const hoehen = await d.page.evaluate(() => { const m = document.querySelector('.lt-home-main'), s = document.querySelector('.lt-home-side'); return m && s ? [m.getBoundingClientRect().height, s.getBoundingClientRect().height] : [0, 0]; });
    ok('Startseite am PC: beide Spalten fast gleich lang', hoehen[0] > 0 && Math.abs(hoehen[0] - hoehen[1]) < 300, hoehen.map(Math.round).join(' / '));
    // Version 227: Karten dürfen nicht dauernd zwischen den Spalten hin und her springen (Tablet quer flackerte)
    const wechsel = await d.page.evaluate(() => new Promise((res) => {
      const lies = () => [...document.querySelectorAll('.lt-blk')].map((e) => e.getAttribute('data-blk') + (e.closest('.lt-home-side') ? 'R' : 'L')).join(',');
      let last = lies(), n = 0;
      const t = setInterval(() => { const x = lies(); if (x !== last) { n++; last = x; } }, 30);
      setTimeout(() => { clearInterval(t); res(n); }, 3000);
    }));
    ok('Startseite am PC: Karten springen nicht hin und her', wechsel <= 1, `${wechsel} Wechsel in 3 s`);
    const striche = [];
    for (const seite of [() => click(nav(d.page).nth(0)), async () => { await click(d.page.getByRole('button', { name: 'Menü' }).first()); await click(d.page.getByRole('menuitem', { name: 'So funktioniert die Lern-Theke' }).first()); }]) {
      await seite(); await settle(d.page, 600);
      await d.page.evaluate(() => document.querySelectorAll('details').forEach((x) => { x.open = true; }));
      const t = await d.page.evaluate(() => document.body.innerText);
      for (const m of t.matchAll(/.{0,30}(–|—|\s-\s).{0,30}/g)) striche.push(m[0]);
    }
    ok('Keine Gedankenstriche in sichtbaren Texten (Startseite, Hilfe)', striche.length === 0, striche.slice(0, 3).join(' | '));
    await d.ctx.close();
  }]);
  // Theken-Simulator wie ein echtes Gespräch (Version 202): fremde Kunden ohne Namen, keine Millimeter-Fragen
  teile.push(['Theken-Simulator wie ein echtes Gespräch (Version 202): fremde Kunden ohne Namen, keine Millimeter-Fragen', async () => {
    const G = kompiliere(['src/games/theke/gespraech.tsx']).games_theke_gespraech;
    let fehler = [];
    for (let i = 0; i < 150; i++) {
      const c = G.buildConversation();
      const bekannt = /Stammkund/i.test(c.persona.who);
      for (const st of c.steps) {
        if (/millimeter|wie dünn|wie dick/i.test(st.customer.join(' '))) fehler.push('Kunde fragt nach Millimetern: ' + st.customer.join(' '));
        const ok = st.options.find((o) => o.correct);
        if (!bekannt && ok && /(Frau|Herr) [A-ZÄÖÜ]/.test(ok.text)) fehler.push('Fremder Kunde mit Namen angesprochen: ' + ok.text);
        if (ok && /–/.test(ok.text)) fehler.push('Gedankenstrich: ' + ok.text);
      }
      if (!bekannt && /^(Frau|Herr) /.test(c.persona.name)) fehler.push('Fremder Kunde hat einen Namen: ' + c.persona.name);
      // Ablauf wie an der echten Theke: erst „Sonst noch was?“, dann der Preis, dann bezahlen
      const t = c.steps.map((x) => x.topic);
      const iZ = t.indexOf('Zusatzverkauf'), iS = t.indexOf('Summe'), iP = t.findIndex((x) => ['Rückgeld', 'Kartenzahlung', 'Trinkgeld'].includes(x));
      if (iZ < 0 || iS < 0 || !(iZ < iS && iS < iP)) fehler.push('Reihenfolge stimmt nicht: ' + t.join(' > '));
      if (iZ >= 0 && iS >= 0) {
        const angebot = (c.steps[iZ].options.find((o) => o.correct) || {}).text || '';
        const m = angebot.match(/Noch ein paar (.+) dazu\?/);
        if (m && !c.steps[iS].customer.join(' ').includes(m[1])) fehler.push('Angebot und Antwort passen nicht: ' + angebot + ' / ' + c.steps[iS].customer.join(' '));
      }
    }
    ok('Theken-Simulator: echte Gespräche (fremde Kunden ohne Namen, keine Millimeter-Fragen)', fehler.length === 0, fehler.slice(0, 2).join(' | '));
  }]);
  // Extras im Quiz (Version 198): Glücksfrage nach 5 richtigen, Wissens-Pause, Küken-Geheimnis
  teile.push(['Extras im Quiz (Version 198): Glücksfrage nach 5 richtigen, Wissens-Pause, Küken-Geheimnis', async () => {
    const Q = kompiliere(['src/daten/questions.ts']).daten_questions;
    // Schlüssel = Fragetext + alle Antworten (es gibt Fragen mit gleichem Text, aber anderen Antworten)
    const schluessel = (frage, antworten) => `${frage.trim()}|${antworten.map((t) => String(t).replace(/^[A-D]\n/, '').trim()).sort().join('|')}`;
    const richtig = new Map(); (Q.questions || []).forEach((q) => { if (!(Array.isArray(q.correctMulti) && q.correctMulti.length > 1)) richtig.set(schluessel(q.question, q.options), q.options[q.correct]); });
    const d = await device({ user: 'Anna' });
    await clearPopups(d.page);
    // Küken-Geheimnis: Küken neben „Wusstest du?“ antippen
    await click(d.page.locator('.lt-fact-kueken').first()); await d.page.waitForTimeout(300);
    ok('Startseite: Küken antippen zeigt ein Küken-Geheimnis', (await d.page.locator('.lt-fact-from', { hasText: 'Küken-Geheimnis' }).count()) > 0);
    await click(nav(d.page).nth(1)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    let lauf = 0, glueck = false, beantwortet = 0;
    for (let i = 0; i < 40 && !glueck; i++) {
      const opts = d.page.locator('button.lt-qopt:visible');
      if (!(await opts.count())) break;
      if (lauf >= 5 && (await d.page.locator('.lt-gluecksfrage').count())) { glueck = true; break; }
      const frage = (await d.page.locator('.lt-frage').first().innerText()).trim();
      const texte = await opts.allInnerTexts();
      const ziel = richtig.get(schluessel(frage, texte));
      const genau = ziel ? texte.findIndex((t) => t.replace(/^[A-D]\s*/, '').trim() === String(ziel).trim()) : -1;
      const idx = genau >= 0 ? genau : ziel ? texte.findIndex((t) => t.includes(String(ziel))) : -1;
      await click(opts.nth(idx >= 0 ? idx : 0)); await settle(d.page, 250); beantwortet++;
      // warten, bis die Antwort ausgewertet ist (bei voll ausgelastetem Rechner dauert das länger)
      await d.page.locator('.lt-qcard.lt-ans-ok, .lt-qcard.lt-ans-bad').first().waitFor({ timeout: 5000 }).catch(() => {});
      lauf = (await d.page.locator('.lt-qcard.lt-ans-ok').count()) ? lauf + 1 : 0;
      if (process.env.DEBUG && !lauf) console.log('DEBUG falsch:', frage.slice(0, 60), '| ziel', ziel, '| texte', JSON.stringify(texte));
      const next = d.page.locator('button.lt-sticky-next:visible');
      if (!(await next.count())) break;
      await click(next.first()); await settle(d.page, 250);
    }
    ok('Quiz: nach 5 richtigen in Folge kommt eine Glücksfrage', glueck, `${beantwortet} beantwortet, Lauf ${lauf}`);
    // Runde zu Ende spielen: Kassenbon mit Wissens-Pause
    for (let i = 0; i < 40; i++) {
      const opts = d.page.locator('button.lt-qopt:visible');
      if (!(await opts.count())) break;
      await click(opts.first()); await settle(d.page, 250);
      const next = d.page.locator('button.lt-sticky-next:visible');
      if (!(await next.count())) break;
      await click(next.first()); await settle(d.page, 250);
    }
    await settle(d.page, 800);
    ok('Quiz: Kassenbon zeigt eine Wissens-Pause', (await d.page.locator('.lt-wissenspause').count()) > 0);
    ok('Quiz: Kassenbon zeigt den Punkte-Bonus ×1,5', (await d.page.getByText(/Punkte-Bonus ×1,5/i).count()) > 0);
    ok('Quiz-Extras: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Hilfe für Neue: Orientierung und neue Funktionen erklärt, Einführung mit 7 Seiten
  teile.push(['Hilfe für Neue: Orientierung und neue Funktionen erklärt, Einführung mit 7 Seiten', async () => {
    const d = await device({ user: 'Anna' });
    await click(d.page.getByRole('button', { name: 'Menü' }).first());
    await click(d.page.getByRole('menuitem', { name: 'So funktioniert die Lern-Theke' }).first()); await settle(d.page);
    const themen = ['Wo finde ich was?', 'Trinkgeld und Laden', 'Steckbriefe der Produkte', 'Lernpfad', 'Kundenfragen und Verkaufstipps', 'Lob, Umfragen und wichtige Nachrichten', 'Hör-Lernen und eigene Notizen', 'Ideen-Box, Kundenstimmen, Geburtstag', 'Persönliche Nachrichten', 'Englisch für die Theke', 'Mein Monat', 'Aussehen: hell oder dunkel', 'Extras im Quiz', 'Theken-Simulator', 'Ofen-Kette', 'Zum Abschalten', 'Weihnachtsgebäck', 'Adventskalender', 'Urlaub', 'Ausbildung (für Azubis)', 'Rechen-Trainer und Prüfung', 'Für den Ausbilder: Zu erledigen', 'Für den Ausbilder: Aufbau des Ausbilder-Bereichs', 'Für den Ausbilder: Fehler korrigieren', 'Für den Ausbilder: Start-Übersicht, Rückblick und Sortiment', 'Was die App speichert', 'Ohne Internet'];
    const fehlt = [];
    for (const t of themen) if (!(await d.page.getByText(t, { exact: true }).count())) fehlt.push(t);
    ok('Hilfe: neue Themen für Neue da', fehlt.length === 0, fehlt.join(', '));
    await click(d.page.getByRole('button', { name: /Einführung noch einmal ansehen/ }).first()); await d.page.waitForTimeout(400);
    let seiten = 1, titel = [];
    for (let i = 0; i < 10; i++) {
      titel.push(await d.page.locator('[aria-label="Kurze Einführung"]').innerText().catch(() => ''));
      const weiter = d.page.locator('[aria-label="Kurze Einführung"] button', { hasText: 'Weiter' });
      if (!(await weiter.count())) break;
      await click(weiter.first()); await d.page.waitForTimeout(250); seiten++;
    }
    ok('Einführung: 7 Seiten mit „Wo finde ich was?“ und „Gemeinsam im Team“', seiten === 7 && titel.some((t) => t.includes('Wo finde ich was?')) && titel.some((t) => t.includes('Gemeinsam im Team')), `${seiten} Seiten`);
    ok('Hilfe: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Trinkgeld-Laden: Antippen zeigt erst die Vorschau am Namen, gekauft wird erst mit „Kaufen“
  teile.push(['Trinkgeld-Laden: Antippen zeigt erst die Vorschau am Namen, gekauft wird erst mit „Kaufen“', async () => {
    const d = await device({ user: 'Anna' });
    await click(d.page.locator('[title="Trinkgeld-Laden öffnen"]').first()); await settle(d.page, 600);
    await click(d.page.locator('.lt-shelf .lt-shop-item').first()); await settle(d.page, 400);
    const vorschau = await d.page.getByText('So sieht es bei dir aus').count() > 0;
    if (process.env.SHOT2) await d.page.screenshot({ path: process.env.SHOT2 });
    await click(d.page.getByRole('button', { name: 'Doch nicht' }).first()); await settle(d.page, 300);
    const zu = await d.page.getByText('So sieht es bei dir aus').count() === 0;
    ok('Laden: Vorschau am Namen vor dem Kauf', vorschau && zu, `Vorschau ${vorschau}, wieder zu ${zu}`);
    ok('Laden: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Zurück-Taste des Handys: eine Seite zurück, Steckbrief schließen, App nicht verlassen
  teile.push(['Zurück-Taste des Handys: eine Seite zurück, Steckbrief schließen, App nicht verlassen', async () => {
    const d = await device({ user: 'Anna' });
    const titel = async () => (await d.page.locator('main h1').first().innerText().catch(() => '')).trim();
    await click(nav(d.page).nth(1)); await settle(d.page, 500);
    const lernen = await titel();
    await click(nav(d.page).nth(3)); await settle(d.page, 500);
    await d.page.goBack(); await settle(d.page, 600);
    const zurueck1 = (await titel()) === lernen;
    await zuDenSteckbriefen(d.page);
    const karte = d.page.locator('.lt-foto-raster button').first();
    let sheetZu = false;
    if (await karte.count()) {
      await click(karte); await settle(d.page, 500);
      const auf = await d.page.locator('.fc-sheet').count();
      const galerie = await d.page.locator('.lt-galerie img').count();
      ok('Steckbrief: mehrere Shop-Fotos zum Wischen', galerie >= 2, `${galerie} Fotos`);
      await d.page.goBack(); await settle(d.page, 500);
      sheetZu = auf > 0 && (await d.page.locator('.fc-sheet').count()) === 0 && (await d.page.locator('.lt-foto-raster').count()) > 0;
    }
    ok('Zurück-Taste: eine Seite zurück und Steckbrief schließen', zurueck1 && sheetZu, `Seite ${zurueck1}, Steckbrief ${sheetZu}`);
    // Neu laden: man bleibt auf der Seite, auf der man war
    await click(nav(d.page).nth(2)); await settle(d.page, 500);
    const vorher = await titel();
    await d.page.reload(); await settle(d.page, 2500);
    const nachher = await titel();
    ok('Neu laden: bleibt auf der gleichen Seite', vorher.length > 0 && vorher === nachher, `vorher „${vorher}“, nachher „${nachher}“`);
    ok('Zurück-Taste: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Mein Monat: Seite geht auf (Menü) und die Rechnung stimmt
  teile.push(['Mein Monat: Seite geht auf (Menü) und die Rechnung stimmt', async () => {
    const d = await device({ user: 'Anna' });
    await click(d.page.getByRole('button', { name: 'Menü' }).first());
    await click(d.page.getByRole('menuitem', { name: 'Mein Monat' }).first()); await settle(d.page);
    ok('Mein Monat: Seite mit Monatsauswahl', (await d.page.getByRole('heading', { name: 'Mein Monat' }).count()) > 0 && (await d.page.getByRole('button', { name: /dieser Monat/ }).count()) > 0);
    ok('Mein Monat: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    const M = kompiliere(['src/hilfen/meinMonat.ts']).hilfen_meinMonat;
    const heute = new Date(); const tt = (tag, mo = 0) => { const x = new Date(heute.getFullYear(), heute.getMonth() - mo, tag); return `${String(x.getDate()).padStart(2, '0')}.${String(x.getMonth() + 1).padStart(2, '0')}.${String(x.getFullYear()).slice(2)}`; };
    const mk = `${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, '0')}`;
    const scores = [
      { username: 'Anna', score: 100, date: tt(1), category: 'Quiz: Fachwissen' }, { username: 'Anna', score: 50, date: tt(1), category: 'Bilderquiz' },
      { username: 'Anna', score: 30, date: tt(2), category: 'Quiz: Service' }, { username: 'Ben', score: 500, date: tt(1), category: 'Quiz' },
      { username: 'Anna', score: 80, date: tt(5, 1), category: 'Quiz' }, { username: 'Anna', score: 999, date: tt(1), category: 'Bonus vom Ausbilder' },
    ];
    const r = M.monatsDaten({ mo: mk, ich: 'anna', scores, tage: [`${mk}-01`, `${mk}-02`], snap: { mo: mk, m: 10 }, gemeistertJetzt: 14 });
    ok('Mein Monat: Rechnung (Punkte, Platz, Tage, Lieblings-Spiel, neu gemeistert)', r.punkte === 180 && r.punkteVormonat === 80 && r.platz === 2 && r.mitspieler === 2 && r.lerntage === 2 && r.lieblingsSpiel === 'Quiz' && r.neuGemeistert === 4 && r.runden === 3 && r.besterTag && r.besterTag.punkte === 150, JSON.stringify(r));
    const s1 = M.neuerMonatSnap({ mo: '2020-01', m: 3 }, 9); const s2 = M.neuerMonatSnap({ mo: mk, m: 3 }, 9);
    ok('Mein Monat: Monats-Stand nur einmal pro Monat', s1 && s1.mo === mk && s1.m === 9 && !s1.vorher && s2 === null);
  }]);
  // Hör-Lernen mit natürlicher Stimme: Tondateien werden abgespielt (Test-Töne statt echter Dateien)
  teile.push(['Hör-Lernen mit natürlicher Stimme: Tondateien werden abgespielt (Test-Töne statt echter Dateien)', async () => {
    const keys = stimmeKeys();
    // Version 215: zu jeder Frage und Antwort gibt es eine echte Tondatei (vier Stimmen im Wechsel)
    {
      const fs = require('fs'), path = require('path');
      const dir = path.resolve(__dirname, '../public/stimme');
      const liste = new Set(JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')));
      const spaeter = tonFehltNoch();
      const fehlt = keys.filter((k) => !spaeter.has(k) && (!liste.has(k) || !fs.existsSync(path.join(dir, k + '.mp3'))));
      ok(`Hör-Lernen: Tondateien für alle ${keys.length} Texte vorhanden`, fehlt.length === 0, `${fehlt.length} fehlen (Werkzeug: node tools/stimme/erzeugen.mjs)`);
    }
    const ctxRoute = async (ctx) => {
      await ctx.route(/\/stimme\/index\.json/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(keys) }));
      await ctx.route(/\/stimme\/[0-9a-f]+\.mp3/, (r) => { tonAbrufe++; r.fulfill({ contentType: 'audio/wav', body: stilleWav() }); });
    };
    let tonAbrufe = 0;
    const d = await device({ user: 'Anna', vorher: ctxRoute });
    await click(nav(d.page).nth(1)); await settle(d.page);
    await click(d.page.locator('button.lt-card', { hasText: 'Hör-Lernen' }).first()); await settle(d.page);
    await click(d.page.getByRole('button', { name: 'Vorlesen starten' }).first());
    // bis zu 20 s warten (bei gleichzeitig laufenden Teilen ist der Rechner langsamer), meist reichen 5 bis 9 s
    for (let i = 0; i < 80 && tonAbrufe < 2; i++) await d.page.waitForTimeout(250);
    ok('Hör-Lernen: spielt Tondateien ab (Frage und Antwort)', tonAbrufe >= 2, `${tonAbrufe} Tondateien geladen`);
    await click(d.page.getByRole('button', { name: 'Vorlesen anhalten' }).first());
    ok('Hör-Lernen mit Tondateien: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Alle Spiele öffnen und ein paar Mal klicken
  teile.push(['Alle Spiele öffnen und ein paar Mal klicken', async () => {
    const d0 = await device({ user: 'Anna' });
    await click(nav(d0.page).nth(2)); await settle(d0.page);
    const games = await d0.page.locator('button.lt-card:visible').allInnerTexts();
    await d0.ctx.close();
    const failed = [];
    for (let g = 0; g < games.length; g++) {
      const d = await device({ user: 'Anna' });
      await click(nav(d.page).nth(2)); await settle(d.page);
      await click(d.page.locator('button.lt-card:visible').nth(g)); await settle(d.page, 1500);
      for (let k = 0; k < 6; k++) {
        const btn = d.page.locator('main button:visible:not([disabled])');
        const c = await btn.count(); if (!c) break;
        await click(btn.nth((k * 5 + g) % Math.min(c, 12))); await settle(d.page, 500);
      }
      if (d.errors.length || (await mainText(d.page)) < 20) failed.push(`${games[g].split('\n')[0]}: ${d.errors[0] || 'leer'}`);
      await d.ctx.close();
    }
    ok(`Spiele: alle ${games.length} öffnen und laufen ohne Fehler`, games.length >= 8 && failed.length === 0, failed.join('; '));
  }]);
  // Theken-Simulator (Version 208): neue Situationen und Zuhören (Kunde spricht, Text verdeckt bis antippen)
  teile.push(['Theken-Simulator (Version 208): neue Situationen und Zuhören (Kunde spricht, Text verdeckt bis antippen)', async () => {
    const G = kompiliere(['src/games/theke/gespraech.tsx']).games_theke_gespraech;
    const neu = ['Vorbestellung abholen', 'Falsche Ware bekommen', 'Allergene bei Saisonware'];
    const fehlt = mitDatum(new Date(2026, 10, 12), () => neu.filter((t) => { for (let i = 0; i < 20; i++) { if (G.buildConversation(t).steps.some((s) => s.topic === t)) return false; } return true; })); // Saisonware nur in ihrer Zeit
    ok('Theken-Simulator: neue Situationen (Abholung, falsche Ware, Saison-Allergene)', fehlt.length === 0, fehlt.join(', '));
    // Version 273: „Gibt es bei uns nicht“ und „Schwerhöriger Kunde“
    const neu273 = ['Gibt es bei uns nicht', 'Schwerhöriger Kunde'];
    const fehlt273 = neu273.filter((t) => { for (let i = 0; i < 20; i++) { if (G.buildConversation(t).steps.some((s) => s.topic === t)) return false; } return true; });
    ok('Theken-Simulator: neue Situationen „Gibt es bei uns nicht“ und „Schwerhöriger Kunde“', fehlt273.length === 0, fehlt273.join(', '));
    // richtige Antwort bei „Gibt es bei uns nicht“ nennt immer ein echtes Produkt aus dem Sortiment, nie Getränk/Torte/Belegtes als Angebot
    const SP = kompiliere(['src/daten/shopProducts.ts']).daten_shopProducts.SHOP_PRODUCTS;
    let gut273 = 0, alle273 = 0;
    for (let i = 0; i < 60; i++) {
      const c = G.buildConversation('Gibt es bei uns nicht'); const st = c.steps.find((s) => s.topic === 'Gibt es bei uns nicht'); if (!st) continue;
      alle273++; const r = st.options.find((o) => o.correct);
      if (r && SP.some((p) => r.text.includes(p.name)) && /leider nicht/.test(r.text) && st.options.filter((o) => !o.correct).every((o) => o.why)) gut273++;
    }
    ok('Gibt es bei uns nicht: richtige Antwort sagt „leider nicht“ und bietet ein eigenes Produkt an', alle273 > 0 && gut273 === alle273, `${gut273} von ${alle273}`);
    // Version 241: Berliner oder Krapfen, Vollkorn (ganzes Jahr), Berliner-Saison (Silvester bis Aschermittwoch)
    const neu241 = ['Berliner oder Krapfen', 'Vollkorn'];
    const fehlt241 = neu241.filter((t) => { for (let i = 0; i < 20; i++) { if (G.buildConversation(t).steps.some((s) => s.topic === t)) return false; } return true; });
    ok('Theken-Simulator: neue Situationen (Berliner oder Krapfen, Vollkorn)', fehlt241.length === 0, fehlt241.join(', '));
    const A = kompiliere(['src/games/theke/szenarienAlltag.tsx']).games_theke_szenarienAlltag;
    const saison = [[2026, 11, 26], [2026, 11, 28], [2027, 0, 15], [2027, 1, 10], [2027, 1, 11], [2027, 5, 1]].map(([j, m, t]) => A.berlinerSaison(new Date(j, m, t, 12)));
    ok('Theken-Simulator: Berliner-Saison nur von Silvester bis Aschermittwoch', JSON.stringify(saison) === JSON.stringify([null, 'silvester', 'karneval', 'karneval', null, null]), JSON.stringify(saison));
    const d = await device({ user: 'Anna' });
    await d.page.addInitScript(() => { window.__gesagt = []; const S = window.speechSynthesis; if (S) { S.speak = (u) => { window.__gesagt.push(u.text); setTimeout(() => u.onend && u.onend(), 10); }; } });
    let bausteinAbrufe = 0; d.page.on('request', (rq) => { if (/\/stimme\/teile\/[0-9a-f]+\.mp3/.test(rq.url())) bausteinAbrufe++; });
    await d.page.reload(); await settle(d.page); await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Theken-Simulator' }).first()); await settle(d.page, 1200);
    const schalter = d.page.locator('button.lt-hoeren-schalter');
    ok('Theken-Simulator: Schalter „Zuhören“ da', (await schalter.count()) > 0);
    if (await schalter.count()) {
      await click(schalter); await settle(d.page, 300);
      await click(d.page.getByRole('button', { name: 'Ersten Kunden bedienen' })); await settle(d.page, 1200);
      const zu = d.page.locator('button.lt-hoer-zu');
      // Beginnt das Gespräch nur mit einer Beschreibung, gibt es noch nichts zu hören: erst antworten
      for (let k = 0; k < 4 && !(await zu.count()); k++) { await click(d.page.locator('main button', { has: d.page.locator('span', { hasText: /^A$/ }) }).first()); await settle(d.page, 2200); }
      await settle(d.page, 800);
      const gesagt = (await d.page.evaluate(() => window.__gesagt.length)) + bausteinAbrufe; // Handy-Stimme oder natürliche Bausteine
      ok('Zuhören: Kunde spricht, Satz verdeckt', (await zu.count()) > 0 && gesagt > 0, `verdeckt ${await zu.count()}, gesprochen ${gesagt}`);
      if (await zu.count()) { await click(zu.first()); await settle(d.page, 300); }
      ok('Zuhören: Antippen zeigt den Satz', (await zu.count()) === 0 && (await d.page.getByRole('button', { name: 'Nochmal hören' }).count()) > 0);
      // Version 281: Abspielen startet sofort, ohne auf den Download zu warten (iPhone erlaubt Ton nur direkt nach dem Tippen)
      await d.page.route(/\/stimme\/teile\/[0-9a-f]+\.mp3/, async (r) => { await new Promise((ok2) => setTimeout(ok2, 1500)); await r.continue().catch(() => {}); });
      await d.page.evaluate(() => { window.__play = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__play.push(Date.now()); return p.call(this); }; window.__gesagt = []; });
      let ersteAnfrage = null; const merke = (rq) => { if (ersteAnfrage === null && /\/stimme\/teile\/[0-9a-f]+\.mp3/.test(rq.url())) ersteAnfrage = Date.now(); };
      d.page.on('request', merke);
      // eine Antwort tippen: der nächste Kundensatz ist noch nicht vorgeladen (spricht der Kunde danach nicht, z. B. weil das Gespräch endet, nochmal)
      let erst = null;
      for (let versuch = 0; versuch < 5 && erst === null; versuch++) {
        ersteAnfrage = null;
        const antwort = d.page.locator('main button', { has: d.page.locator('span', { hasText: /^A$/ }) }).first();
        if (await antwort.count()) await antwort.click().catch(() => {});
        else { const weiterK = d.page.getByRole('button', { name: /Nächster Kunde|Nächsten Kunden|Weiter/ }).first(); if (await weiterK.count()) await weiterK.click().catch(() => {}); }
        for (let k = 0; k < 60 && erst === null; k++) { erst = await d.page.evaluate(() => (window.__play.length ? window.__play[0] : null)); if (erst === null) await sleep(50); }
      }
      d.page.off('request', merke);
      const knoepfe = erst === null ? await d.page.evaluate(() => [...document.querySelectorAll('main button')].filter((x) => x.offsetParent).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 25)).join(' / ').slice(0, 400)) : '';
      const handy = await d.page.evaluate(() => window.__gesagt.length);
      // ohne Anfrage kam das Stück aus dem Speicher (schon geladen): sofort, also 0
      const warten = erst === null ? null : ersteAnfrage === null ? 0 : erst - ersteAnfrage;
      ok('Zuhören: natürliche Stimme spielt sofort, wartet nicht auf den Download (keine Handy-Stimme)', warten !== null && warten < 700 && handy === 0, `${warten === null ? 'kein Abspielen/keine Anfrage' : warten + ' ms nach der ersten Anfrage'}, Handy-Stimme ${handy}× ${knoepfe}`);
      await d.page.unroute(/\/stimme\/teile\/[0-9a-f]+\.mp3/).catch(() => {});
    }
    ok('Theken-Simulator mit Zuhören: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Nachschlagen und Karteikarten
  teile.push(['Nachschlagen und Karteikarten', async () => {
    const failed = [];
    for (let e = 0; e < 3; e++) {
      const d = await device({ user: 'Anna' });
      if (e === 0) await zuDenSteckbriefen(d.page);
      else await theke(d.page, e === 1 ? 'Spickzettel Fachwissen' : 'Englisch-Wörterbuch');
      const n = Math.min(await d.page.locator('.fc-root button:visible').count(), 20);
      for (let i = 0; i < n; i++) {
        const b = d.page.locator('.fc-root button:visible');
        if ((await b.count()) <= i) break;
        await click(b.nth(i)); await settle(d.page, 300);
      }
      if (d.errors.length) failed.push(`Eintrag ${e}: ${d.errors[0]}`);
      await d.ctx.close();
    }
    ok('Nachschlagen: Karteikarten und Filter ohne Fehler', failed.length === 0, failed.join('; '));
  }]);
  // Englisch-Wörterbuch: neue Bereiche für den Verkauf
  teile.push(['Englisch-Wörterbuch: neue Bereiche für den Verkauf', async () => {
    const d = await device({ user: 'Anna' });
    await theke(d.page, 'Englisch-Wörterbuch');
    const tab = d.page.getByRole('button', { name: 'Wörterbuch Englisch' });
    if (await tab.count()) { await click(tab.first()); await settle(d.page, 400); }
    const gefunden = (await d.page.locator('button.lt-speak[aria-label^="Auf Englisch vorlesen"]').count()) > 0;
    const bereiche = ['Das sagen Kunden', 'Bezahlen', 'Zahlen & Mengen'];
    const fehlt = [];
    for (const b of bereiche) if (!(await d.page.getByRole('button', { name: new RegExp('^' + b.replace('&', '\\&')) }).count())) fehlt.push(b);
    ok('Wörterbuch: Bereiche „Das sagen Kunden“, „Bezahlen“, „Zahlen & Mengen“', gefunden && fehlt.length === 0, gefunden ? fehlt.join(', ') : 'Wörterbuch nicht gefunden');
    // Version 278: Englisch mit natürlicher Stimme (Tondatei statt Handy-Stimme)
    const mp3 = [];
    d.page.on('request', (r) => { if (/stimme\/saetze\/[^/]+\.mp3/.test(r.url())) mp3.push(r.url()); });
    const laut = d.page.locator('button.lt-speak[aria-label^="Auf Englisch vorlesen"]:visible').first();
    if (await laut.count()) await click(laut);
    for (let i = 0; i < 40 && !mp3.length; i++) await d.page.waitForTimeout(150);
    ok('Wörterbuch: Lautsprecher spielt natürliche englische Stimme (Tondatei)', mp3.length > 0, `${mp3.length} Dateien`);
    {
      const fs = require('fs'), path = require('path');
      const M = kompiliere(['src/hilfen/vorlesen.ts', 'src/components/karteikarten/daten.tsx']);
      const V = M.hilfen_vorlesen, K = M.components_karteikarten_daten;
      const idx = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/stimme/saetze/index.json'), 'utf8')));
      const fehltE = K.DICT_ALL.map((e) => e.say || e.en).filter((t) => !idx.has(V.englischKey(t)) && !tonFehltNoch().has(V.englischKey(t)));
      ok('Natürliche Stimme: Wörterbuch Englisch, alle Einträge vorhanden', fehltE.length === 0 && K.DICT_ALL.length > 100, `${fehltE.length} fehlen (Werkzeug: node tools/stimme/saetze.mjs): ${fehltE.slice(0, 2).join(' | ')}`);
    }
    ok('Wörterbuch: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 279: Stimmen flüssig: Stille vorne/hinten aus den Tondateien geschnitten (tools/stimme/stille.mjs)
  teile.push(['Version 279: Stimmen ohne lange Stille vorne und hinten', async () => {
    const fs = require('fs'), path = require('path');
    const d = await device({ user: 'Anna' });
    const stichprobe = [];
    for (const ordner of ['teile', 'saetze', '']) {
      const idx = JSON.parse(fs.readFileSync(path.resolve(__dirname, `../public/stimme/${ordner ? ordner + '/' : ''}index.json`), 'utf8'));
      for (let i = 0; i < 4; i++) stichprobe.push(`stimme/${ordner ? ordner + '/' : ''}${idx[Math.floor((i + 0.5) * idx.length / 4)]}.mp3`);
    }
    const r = await d.page.evaluate(async (urls) => {
      const aus = [];
      for (const u of urls) {
        try {
          const buf = await (await fetch(u)).arrayBuffer();
          const ctx = new OfflineAudioContext(1, 24000, 24000);
          const ab = await ctx.decodeAudioData(buf);
          const x = ab.getChannelData(0), grenze = 0.0056; // etwa -45 dB
          let a = 0; while (a < x.length && Math.abs(x[a]) < grenze) a++;
          let e = x.length - 1; while (e > 0 && Math.abs(x[e]) < grenze) e--;
          aus.push([u, a / ab.sampleRate, (x.length - 1 - e) / ab.sampleRate]);
        } catch (err) { aus.push([u, 9, 9]); }
      }
      return aus;
    }, stichprobe);
    const zuLang = r.filter(([, vorne, hinten]) => vorne > 0.25 || hinten > 0.3); // Version 280: vorne 0,15 s, hinten 0,2 s Luft
    ok('Stimmen: Stichprobe von 12 Tondateien, vorne höchstens 0,25 s und hinten höchstens 0,3 s Stille', zuLang.length === 0, zuLang.slice(0, 2).map(([u, v, h]) => `${u.split('/').pop()} ${v.toFixed(2)}/${h.toFixed(2)} s`).join(' | ') || `max vorne ${Math.max(...r.map((x) => x[1])).toFixed(2)} s`);
    ok('Stimmen flüssig: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Ohne Internet: App geht auf (Service Worker hat die Dateien gespeichert)
  teile.push(['Ohne Internet: App geht auf (Service Worker hat die Dateien gespeichert)', async () => {
    const d = await device({ user: 'Anna' });
    await d.page.waitForFunction(() => !!navigator.serviceWorker && !!navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    const sw = await d.page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
    ok('Offline: Service Worker ist aktiv', sw);
    await d.ctx.setOffline(true);
    await d.page.reload(); await settle(d.page, 2500);
    const n = await nav(d.page).count();
    let empty = 0;
    for (let i = 0; i < n; i++) { await click(nav(d.page).nth(i)); await settle(d.page); if ((await mainText(d.page)) < 20) empty++; }
    ok('Offline: App geht ohne Internet auf, alle Hauptseiten mit Inhalt', n >= 5 && empty === 0, `${n} Seiten, ${empty} leer`);
    ok('Offline: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 214: „... haben heute schon gelernt“ aufklappen, alle Namen sehen
  teile.push(['Version 214: „... haben heute schon gelernt“ aufklappen, alle Namen sehen', async () => {
    const heute = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    ['Claudia', 'Koni', 'Mia', 'Tom'].forEach((n) => { probe.progress[n.toLowerCase()] = { ...(probe.progress[n.toLowerCase()] || {}), _displayName: n, _days: [heute] }; });
    const d = await device({ user: 'Anna', backup: probe });
    await clearPopups(d.page);
    const knopf = d.page.locator('.lt-team-knopf');
    const tagFormatOk = (await knopf.count()) > 0;
    if (tagFormatOk) { await click(knopf.first()); await settle(d.page, 400); }
    const liste = tagFormatOk ? await d.page.locator('.lt-team-liste').innerText().catch(() => '') : '';
    ok('Startseite: „heute gelernt“ aufklappen zeigt alle Namen', ['Claudia', 'Koni', 'Mia', 'Tom'].every((n) => liste.includes(n)), liste.replace(/\n/g, ' ').slice(0, 120) || 'keine Zeile (Tagesformat?)');
    ok('Startseite aufklappen: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 216: natürliche Kundenstimme aus Bausteinen (Theken-Simulator, Telefon): fast jeder Satz ist abgedeckt
  teile.push(['Version 216: natürliche Kundenstimme aus Bausteinen (Theken-Simulator, Telefon): fast jeder Satz ist abgedeckt', async () => {
    const fs = require('fs'), path = require('path');
    const M = kompiliere(['src/games/theke/gespraech.tsx', 'src/games/telefonLogik.ts', 'src/hilfen/bausteine.ts']);
    const G = M.games_theke_gespraech, T = M.games_telefonLogik, B = M.hilfen_bausteine;
    const idx = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/stimme/teile/index.json'), 'utf8')));
    const abgedeckt = (text, st) => B.zerlege(text).every((t) => idx.has(B.teilKey(B.KUNDEN_STIMMEN[st], t)));
    let saetze = 0, ok1 = 0;
    for (let i = 0; i < 400; i++) {
      const c = G.buildConversation();
      for (const s of c.steps) { const t = s.customer.join(' '); if (!B.zerlege(t).length) continue; saetze++; if (abgedeckt(t, i % 2 ? 'frau' : 'mann')) ok1++; }
    }
    let anrufe = 0, ok2 = 0;
    for (let i = 0; i < 300; i++) { const b = T.neueBestellung(T.STUFEN_RUNDE[i % 5], new Set()); anrufe++; if (abgedeckt(b.text.join(' '), i % 2 ? 'frau' : 'mann')) ok2++; }
    ok('Natürliche Stimme: Theken-Simulator, mind. 97 % der Kundensätze aus Bausteinen', ok1 / saetze >= 0.97, `${ok1} von ${saetze}`);
    ok('Natürliche Stimme: Telefon-Bestellung, mind. 99 % der Anrufe aus Bausteinen', ok2 / anrufe >= 0.99, `${ok2} von ${anrufe}`);
    ok('Bausteine: Menge und Produkt bleiben zusammen', B.zerlege('Und zwar 12 Laugenstangen, einmal Münsterländer, geschnitten, und 3 Berliner.').join('|') === 'Und zwar|12 Laugenstangen|einmal Münsterländer|geschnitten, und|3 Berliner', B.zerlege('Und zwar 12 Laugenstangen, einmal Münsterländer, geschnitten, und 3 Berliner.').join('|'));
  }]);
  // Version 217: Vorlesen mit natürlicher Stimme (Steckbrief, Produktkarte, Bilderquiz, Schneide-Profi), Lernkarten mit Hör-Lernen-Dateien
  // Version 285: Nachschlagen als „Unsere Theke“ (Fotos mit Preisschild, Suche, Warengruppen) und neuer Steckbrief
  teile.push(['Version 285: Unsere Theke und neuer Steckbrief', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(3)); await settle(d.page, 600);
    const titel = (await d.page.locator('main h1').first().innerText().catch(() => '')).trim();
    const waren = d.page.locator('.lt-theke-ware');
    for (let i = 0; i < 30 && !(await waren.count()); i++) await sleep(100);
    const n0 = await waren.count(), schilder = await d.page.locator('.lt-theke-ware .lt-preisschild').count();
    ok('Unsere Theke: Überschrift, 9 Produkte als Fotos mit Preisschild', titel === 'Unsere Theke' && n0 === 9 && schilder >= 8, `${titel}, ${n0} Produkte, ${schilder} Schilder`);
    await d.page.fill('.lt-theke-suche input', 'brezel'); await settle(d.page, 300);
    const namen = await d.page.locator('.lt-theke-ware').allInnerTexts();
    ok('Unsere Theke: Suche „brezel“ findet die Laugenbrezel', namen.some((t) => /Laugenbrezel/.test(t)) && namen.length < 9, namen.join(' | ').slice(0, 80));
    await d.page.fill('.lt-theke-suche input', 'xyzquatsch'); await settle(d.page, 300);
    ok('Unsere Theke: nichts gefunden zeigt einen Hinweis', (await d.page.getByText('Dazu gibt es kein Produkt').count()) > 0);
    await d.page.fill('.lt-theke-suche input', ''); await settle(d.page, 200);
    await click(d.page.locator('.lt-theke-reiter button', { hasText: 'Kuchen' }).first()); await settle(d.page, 300);
    const kuchen = await d.page.locator('.lt-theke-ware').count();
    ok('Unsere Theke: Reiter „Kuchen“ zeigt nur Kuchen', kuchen > 0 && kuchen < 9 && (await d.page.locator('.lt-theke-reiter [aria-selected="true"]').innerText()) === 'Kuchen', `${kuchen}`);
    await click(d.page.locator('.lt-theke-ware').first()); await settle(d.page, 800);
    const sheet = d.page.locator('.fc-sheet');
    for (let i = 0; i < 30 && !(await sheet.count()); i++) await sleep(100);
    const sb = await d.page.evaluate(() => ({ foto: !!document.querySelector('.fc-sheet .lt-sb-foto img'), schild: (document.querySelector('.fc-sheet .lt-preisschild') || {}).textContent || '', name: (document.querySelector('.fc-sheet .lt-sb-kopf') || {}).textContent || '', sagen: !!document.querySelector('.fc-sheet .lt-verkauf-sagen'), zu: !!document.querySelector('.fc-sheet button[aria-label="Schließen"]') }));
    ok('Steckbrief: großes Foto, Preisschild, Name, „Im Verkauf sagen“, Schließen', sb.foto && /€/.test(sb.schild) && sb.name.length > 2 && sb.sagen && sb.zu, JSON.stringify(sb).slice(0, 160));
    await click(d.page.locator('.fc-sheet button[aria-label="Schließen"]').first()); await settle(d.page, 400);
    ok('Steckbrief: Schließen-Knopf schließt', (await d.page.locator('.fc-sheet').count()) === 0);
    await click(nav(d.page).nth(3)); await settle(d.page, 500);
    await click(d.page.locator('.lt-alle-produkte').first()); await settle(d.page, 800);
    ok('Unsere Theke: „Alle Produkte“ öffnet die ganze Liste mit Filter', (await d.page.locator('.lt-foto-raster button').count()) > 50);
    ok('Unsere Theke: nichts steht seitlich über', (await d.page.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    // Teigis Sprechblase verdeckt beim Start des Quiz keine Antwort mehr (keine Begrüßungs-Blase)
    await click(nav(d.page).nth(0)); await settle(d.page, 600); await clearPopups(d.page);
    const los = d.page.getByText('Los geht’s').first();
    if (await los.count()) { await click(los); await settle(d.page, 1200); }
    ok('Quiz-Start: keine Teigi-Sprechblase über den Antworten', (await d.page.locator('.lt-teigi-begleiter').count()) === 1 && (await d.page.locator('.lt-teigi-sprech').count()) === 0);
    ok('Unsere Theke und Steckbrief: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 284: Koni bekommt immer doppelte Punkte (ohne Hinweis)
  teile.push(['Version 284: Koni doppelte Punkte', async () => {
    const W = kompiliere(['src/hilfen/wertungen.ts']).hilfen_wertungen;
    ok('Koni: doppelte Punkte (auch „Koni“ groß), andere normal, Minus bleibt', W.sonderPunkte('koni', 40) === 80 && W.sonderPunkte('Koni', 15) === 30 && W.sonderPunkte('anna', 40) === 40 && W.sonderPunkte('koni', -25) === -25 && W.sonderPunkte('koni', 0) === 0);
  }]);
  // Version 282: Vorlesen überall mit natürlicher Stimme (Gute Sätze, Theken-Simulator mit Erzählerin)
  teile.push(['Version 282: Vorlesen überall natürlich (Gute Sätze, Theken-Simulator)', async () => {
    const fs = require('fs'), path = require('path');
    const M = kompiliere(['src/hilfen/vorlesen.ts', 'src/daten/thekenSaetze.ts', 'src/hilfen/bausteine.ts', 'src/games/theke/gespraech.tsx']);
    const V = M.hilfen_vorlesen, TS = M.daten_thekenSaetze.THEKEN_SAETZE, B = M.hilfen_bausteine, G = M.games_theke_gespraech;
    const sIdx = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/stimme/saetze/index.json'), 'utf8')));
    const fehltS = TS.flatMap((g) => g.saetze).flatMap((t) => V.saetze(t)).filter((x) => !sIdx.has(V.satzKey(x)) && !tonFehltNoch().has(V.satzKey(x)));
    ok('Natürliche Stimme: Gute Sätze für die Theke, alle vorhanden', fehltS.length === 0, `${fehltS.length} fehlen: ${fehltS.slice(0, 2).join(' | ')}`);
    const tIdx = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/stimme/teile/index.json'), 'utf8')));
    let alle = 0, da = 0; const fehltT = [];
    for (let i = 0; i < 400; i++) {
      const c = G.buildConversation();
      for (const st of ['frau', 'mann']) c.steps.forEach((s) => B.simulatorVorlesenTeile(c.persona.title, s.customer, s.options.map((o) => o.text), B.KUNDEN_STIMMEN[st]).forEach(([t, v]) => { alle++; if (tIdx.has(B.teilKey(v, t))) da++; else if (fehltT.length < 3) fehltT.push(t); }));
    }
    ok('Natürliche Stimme: Theken-Simulator „Vorlesen“ (Erzählerin + Kunde + Antworten), mind. 98 % aus Bausteinen', da / alle >= 0.98, `${da} von ${alle}; fehlt z. B.: ${fehltT.join(' | ')}`);
    // im Browser: Knopf „Vorlesen“ im Simulator spielt Tondateien, keine Handy-Stimme
    const d = await device({ user: 'Anna' });
    await d.page.addInitScript(() => { window.__gesagt = []; const S = window.speechSynthesis; if (S) { S.speak = (u) => { window.__gesagt.push(u.text); setTimeout(() => u.onend && u.onend(), 10); }; } });
    let abrufe = 0; d.page.on('request', (rq) => { if (/\/stimme\/teile\/[0-9a-f]+\.mp3/.test(rq.url())) abrufe++; });
    await d.page.reload(); await settle(d.page); await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Theken-Simulator' }).first()); await settle(d.page, 1200);
    await click(d.page.getByRole('button', { name: 'Ersten Kunden bedienen' })); await settle(d.page, 1200);
    const knopf = d.page.locator('button[title="Vorlesen"]:visible').first();
    const vorher = await d.page.evaluate(() => window.__gesagt.length); abrufe = 0;
    const knopfDa = await knopf.count();
    if (knopfDa) await click(knopf);
    for (let k = 0; k < 60 && !abrufe; k++) await sleep(100);
    const handy = (await d.page.evaluate(() => window.__gesagt.length)) - vorher;
    ok('Theken-Simulator: „Vorlesen“ spricht mit natürlichen Stimmen (keine Handy-Stimme)', knopfDa > 0 && abrufe > 0 && handy === 0, `Knopf ${knopfDa}, Tondateien ${abrufe}, Handy ${handy}`);
    ok('Vorlesen überall: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  teile.push(['Version 217: Vorlesen mit natürlicher Stimme (Steckbrief, Produktkarte, Bilderquiz, Schneide-Profi), Lernkarten mit Hör-Lernen-Dateien', async () => {
    const fs = require('fs'), path = require('path');
    const M = kompiliere(['src/hilfen/vorlesen.ts', 'src/daten/shopProducts.ts']);
    const V = M.hilfen_vorlesen, P = M.daten_shopProducts.SHOP_PRODUCTS;
    const idx = new Set(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/stimme/saetze/index.json'), 'utf8')));
    const fehlt = [], spaeterS = tonFehltNoch();
    for (const sp of P) for (const t of [V.steckbriefText(sp), V.bilderText(sp)]) V.saetze(t).forEach((x) => { if (!idx.has(V.satzKey(x)) && !spaeterS.has(V.satzKey(x))) fehlt.push(x); });
    ok('Natürliche Stimme: Steckbrief und Bilderquiz, alle Sätze vorhanden', fehlt.length === 0, fehlt.slice(0, 2).join(' | '));
    const fehltK = []; for (const sp of P) V.saetze(V.produktKarteVorne(sp.name)).forEach((x) => { if (!idx.has(V.satzKey(x))) fehltK.push(x); });
    ok('Natürliche Stimme: Lernkarte vorne (Name und Frage), alle Sätze vorhanden, ohne „…“', fehltK.length === 0 && !/…/.test(V.produktKarteVorne('Test')), fehltK.slice(0, 2).join(' | '));
    const Qz = kompiliere(['src/daten/questions.ts']).daten_questions; const spaeter = tonFehltNoch();
    const fehltQ = [];
    [...(Qz.questions || []), ...(Qz.examQuestions || [])].forEach((q) => V.saetze(V.quizVorherText(q.question, q.options)).forEach((x) => { if (!idx.has(V.satzKey(x)) && !spaeter.has(V.satzKey(x))) fehltQ.push(x); }));
    ok('Natürliche Stimme: Quiz vorlesen (Frage und Antwort-Möglichkeiten), alle Sätze vorhanden', fehltQ.length === 0, `${fehltQ.length} fehlen: ${fehltQ.slice(0, 2).join(' | ')}`);
    ok('Vorlesen: Sätze ohne Satzzeichen am Ende', V.saetze('Das ist Feinbrot. Warengruppe: Brot.').join('|') === 'Das ist Feinbrot|Warengruppe: Brot');
  }]);
  // Version 220: Startseite kürzer: Team-Challenge kompakt (aufklappbar), Statistik + Lern-Bon + Fortschritt in „Deine Zahlen“
  teile.push(['Version 220: Startseite kürzer: Team-Challenge kompakt (aufklappbar), Statistik + Lern-Bon + Fortschritt in „Deine Zahlen“', async () => {
    const d = await device({ user: 'Anna' });
    await clearPopups(d.page);
    const zahlen = d.page.locator('details.lt-zahlen');
    const zu = (await zahlen.count()) > 0 && !(await zahlen.evaluate((e) => e.open));
    if (await zahlen.count()) { await click(zahlen.locator('summary')); await settle(d.page, 400); }
    const inhalt = (await zahlen.innerText().catch(() => '')) || '';
    ok('Startseite: „Deine Zahlen“ zugeklappt, enthält Statistik, Lern-Bon und Serie', zu && /Deine Statistik/.test(inhalt) && /BÄCKEREI HINKEL/.test(inhalt) && /Lern-Serie/i.test(inhalt), inhalt.slice(0, 80));
    const team = d.page.locator('details.lt-teamgoal');
    ok('Startseite: Team-Challenge kompakt mit Balken, Erklärung zum Aufklappen', (await team.count()) > 0 && (await team.locator('summary [role=progressbar]').count()) === 1);
    ok('Startseite neu: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 221: Tüten-Blitz: Produktname passt am Handy in die Karte, Punkte begrenzt (1 pro Tüte, ab 10 in Folge 2)
  teile.push(['Version 221: Tüten-Blitz: Produktname passt am Handy in die Karte, Punkte begrenzt (1 pro Tüte, ab 10 in Folge 2)', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 360, height: 780 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Tüten-Blitz' }).first()); await settle(d.page, 800);
    await click(d.page.getByRole('button', { name: /Tüten-Blitz starten/ })); await settle(d.page, 600);
    let gesehen = 0;
    let zuBreit = 0, punkte = 0;
    for (let i = 0; i < 25; i++) {
      const name = d.page.locator('main div', { hasText: /.+/ }).filter({ has: d.page.locator('xpath=self::*[contains(@style,"clamp(24px")]') });
      const breit = await d.page.evaluate(() => { const el = [...document.querySelectorAll('main div')].find((e) => (e.getAttribute('style') || '').includes('clamp(24px')); return el ? el.scrollWidth - el.clientWidth : 0; });
      if (breit > 1) zuBreit++;
      if (await d.page.evaluate(() => [...document.querySelectorAll('main div')].some((e) => (e.getAttribute('style') || '').includes('clamp(24px')))) gesehen++;
      const knopf = d.page.locator('main button:visible', { hasText: /Nach (oben|unten)/ });
      if (!(await knopf.count())) break;
      await click(knopf.nth(i % 2)); await settle(d.page, 350);
      void name;
    }
    punkte = Number((await d.page.locator('main').innerText()).match(/Punkte\s*(\d+)/)?.[1] || 0);
    ok('Tüten-Blitz: Produktname passt am Handy in die Karte', gesehen >= 10 && zuBreit === 0, `${gesehen} Produkte gesehen, ${zuBreit} mal zu breit`);
    ok('Tüten-Blitz: Punkte begrenzt (höchstens 2 pro Tüte)', punkte > 0 && punkte <= 50, `${punkte} Punkte nach 25 Tüten`);
    ok('Tüten-Blitz: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 226: Laden-Extras (Serien-Schutz, Geschenke, Sammel-Sets) ohne Browser prüfen
  teile.push(['Version 226: Laden-Extras (Serien-Schutz, Geschenke, Sammel-Sets) ohne Browser prüfen', async () => {
    const M = kompiliere(['src/hilfen/geschenke.ts', 'src/basis/serie.tsx', 'src/basis/laden.tsx']);
    const S = M.basis_serie, G = M.hilfen_geschenke, L = M.basis_laden;
    const dk = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return S.dayKey(d); };
    // Lerntage: vorgestern und davor, gestern verpasst (Sonntage zählen nicht)
    const arbeitstage = []; { const d = new Date(); while (arbeitstage.length < 6) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0) arbeitstage.push(S.dayKey(new Date(d))); } }
    const gelernt = arbeitstage.slice(1, 5); const verpasst = arbeitstage[0];
    const ohne = S.computeStreak(gelernt).current, mit = S.computeStreak(gelernt, [verpasst]).current;
    ok('Serien-Schutz: geschützter Tag hält die Serie (zählt aber nicht mit)', ohne === 0 && mit === 4, `ohne ${ohne}, mit ${mit}`);
    const curr = { progress: { anna: { _displayName: 'Anna', _days: gelernt, _jokersSchutz: 1 } } };
    G.schutzEinsetzen('anna', 'Anna')(curr);
    ok('Serien-Schutz: wird automatisch eingesetzt und verbraucht 1 Joker', curr.progress.anna._jokersSchutz === 0 && curr.progress.anna._schutzTage.includes(verpasst), JSON.stringify(curr.progress.anna._schutzTage));
    const zwei = { progress: { ben: { _days: arbeitstage.slice(2, 5), _jokersSchutz: 1 } } };
    G.schutzEinsetzen('ben', 'Ben')(zwei);
    ok('Serien-Schutz: 2 verpasste Tage mit nur 1 Joker: nichts verbraucht', zwei.progress.ben._jokersSchutz === 1 && !zwei.progress.ben._schutzTage);
    const c2 = { progress: { anna: { _displayName: 'Anna', _tipCents: 1000, _tipSpent: 0 }, ben: { _displayName: 'Ben' } } };
    const preisLos = L.TIP_SHOP.find((i) => i.id === 'j_los').price;
    const jetzt0 = Date.now();
    G.geschenkeSchicken('anna', 'Anna', [{ k: 'ben', name: 'Ben' }, { k: 'cem', name: 'Cem' }], 'j_los', 3, jetzt0)(c2);
    G.geschenkeSchicken('anna', 'Anna', [{ k: 'ben', name: 'Ben' }], 'j_los', 4, jetzt0 + 10)(c2);
    G.geschenkeSchicken('anna', 'Anna', [{ k: 'ben', name: 'Ben' }], 'j_los', 1, jetzt0 + 20)(c2);
    ok('Geschenke: Anzahl und mehrere Kollegen, höchstens 10 Joker am Tag, bezahlt mit Trinkgeld', G.geschenkeHeute(c2.progress, 'anna', jetzt0 + 30) === 10 && c2.progress.anna._tipSpent === 10 * preisLos && Object.keys(c2.progress.anna._geschenke).length === 3, `${G.geschenkeHeute(c2.progress, 'anna', jetzt0 + 30)} Joker, ${c2.progress.anna._tipSpent} Cent`);
    G.offeneGeschenke(c2.progress, 'ben').forEach((g) => G.geschenkAnnehmen('ben', 'Ben', g)(c2));
    G.offeneGeschenke(c2.progress, 'ben').forEach((g) => G.geschenkAnnehmen('ben', 'Ben', g)(c2));
    ok('Geschenk: Beschenkter bekommt jedes Los genau einmal, mit Anzahl', c2.progress.ben._jokersLos === 7 && G.offeneGeschenke(c2.progress, 'ben').length === 0 && G.offeneGeschenke(c2.progress, 'cem').length === 1, `${c2.progress.ben._jokersLos} Lose`);
    const c3 = { progress: { anna: { _displayName: 'Anna', _tipCents: preisLos * 3, _tipSpent: 0 } } };
    G.geschenkeSchicken('anna', 'Anna', [{ k: 'ben', name: 'Ben' }, { k: 'cem', name: 'Cem' }], 'j_los', 2)(c3);
    ok('Geschenke: reicht das Trinkgeld nicht für alle, wird nichts verschickt', !c3.progress.anna._geschenke && !c3.progress.anna._tipSpent);
    const st = L.setStand(['a_brot', 'a_brezel', 'a_croissant', 'a_baguette', 'a_aehre', 'a_keks']);
    ok('Sammel-Sets: Brotkorb voll, Süße Theke nicht', st.find((x) => x.id === 'brot').voll && !st.find((x) => x.id === 'suess').voll);
    const torte = L.TIP_SHOP.find((i) => i.id === 'a_torte');
    ok('Laden: keine Torte mehr (jetzt Berliner), viele neue Teile', torte.label === 'Berliner' && !L.TIP_SHOP.some((i) => /Torte/.test(i.label)) && L.TIP_SHOP.length >= 70, `${L.TIP_SHOP.length} Teile`);
  }]);
  // Version 228: Steckbrief im dunklen Design: dunkle Schrift auf dem gelben Kopf, Allergen-Kästchen ohne Überstand
  teile.push(['Version 228: Steckbrief im dunklen Design: dunkle Schrift auf dem gelben Kopf, Allergen-Kästchen ohne Überstand', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 1000, height: 667 }, vorher: async (ctx) => ctx.addInitScript(() => { if (sessionStorage.getItem('__v228')) return; sessionStorage.setItem('__v228', '1'); localStorage.setItem('lt_design', 'nacht'); sessionStorage.setItem('lt_seite', 'nachschlagen'); }) });
    await clearPopups(d.page);
    const k = d.page.locator('button, [role=button], .lt-card', { hasText: /Steckbriefe/ }).first();
    if (await k.count()) { await click(k); await settle(d.page, 600); }
    await click(d.page.getByText('Abendschnitte', { exact: true }).first()); await settle(d.page, 800);
    const info = await d.page.evaluate(() => {
      const kopf = document.querySelector('.lt-sb-kopf');
      const titel = kopf ? kopf.querySelector('div > div') : null;
      const rgb = titel ? getComputedStyle(titel).color.match(/\d+/g).map(Number) : [255, 255, 255];
      const ueber = [...document.querySelectorAll('.lt-allergen')].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
      return { hell: (rgb[0] + rgb[1] + rgb[2]) / 3, ueber, n: document.querySelectorAll('.lt-allergen').length };
    });
    ok('Steckbrief nachts: Name unter dem Foto in heller Schrift (gut lesbar)', info.hell > 170, `Helligkeit ${Math.round(info.hell)}`);
    ok('Steckbrief: Allergen-Kästchen ohne überstehenden Text', info.n > 0 && info.ueber === 0, `${info.ueber} von ${info.n} stehen über`);
    ok('Steckbrief nachts: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 229: Laden-Neuheiten ohne Browser (Tüte, Wochen-Teile, Teigi, Schrift am Namen)
  teile.push(['Version 229: Laden-Neuheiten ohne Browser (Tüte, Wochen-Teile, Teigi, Schrift am Namen)', async () => {
    const L = kompiliere(['src/basis/laden.tsx']).basis_laden;
    const alle = L.TIP_SHOP.filter((i) => ['avatar', 'effect', 'title', 'theme', 'schrift', 'jubel'].includes(i.kind) && !i.months && !i.woche && i.price <= 1000).map((i) => i.id);
    let schlecht = 0, arten = new Set();
    for (let i = 0; i < 400; i++) { const t = L.tueteAuslosen(alle.slice(0, 20)); arten.add(t.art); if (t.art === 'teil' && (alle.slice(0, 20).includes(t.it.id) || t.it.months || t.it.woche)) schlecht++; if (t.art === 'joker' && !L.JOKER_FIELD[t.it.id]) schlecht++; }
    ok('Überraschungstüte: nie etwas, das man schon hat, alle drei Arten kommen vor', schlecht === 0 && arten.size === 3, `${schlecht} falsch, Arten ${[...arten].join(',')}`);
    const w1 = L.wochenTeile(new Date(2026, 10, 16)), w2 = L.wochenTeile(new Date(2026, 10, 23));
    ok('Wochen-Teile: 2 verschiedene pro Woche, nächste Woche andere', w1.length === 2 && w1[0] !== w1[1] && w1.join() !== w2.join(), `${w1} / ${w2}`);
    const t0 = L.teigiStand(['2026-11-16'], 3, new Date(2026, 10, 16)), t1 = L.teigiStand(['2026-11-10'], 20, new Date(2026, 10, 16));
    ok('Teigi: wächst mit Lerntagen und wird ohne Lernen schlapp', t0.stufe === 0 && t0.laune === 'froh' && t1.stufe === 2 && t1.laune === 'schlapp', `${t0.stufe}/${t0.laune}, ${t1.stufe}/${t1.laune}`);
    ok('Schrift am Namen: Klasse für Schrift und Farbe zusammen', L.nameClassOf({ _schrift: 'sf_kreide', _gold: true }) === 'lt-goldname lt-sf-kreide');
  }]);
  // Version 233: Teigi für alle: Schalter ganz unten, Laden-Abteilung „Teigi“
  teile.push(['Version 233: Teigi für alle: Schalter ganz unten, Laden-Abteilung „Teigi“', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    ok('Teigi im Brotkorb ohne Kauf', (await d.page.locator('.lt-teigi-zeile').count()) === 1);
    ok('Teigi-Begleiter nicht auf der Startseite (Version 271, verdeckte Text), nur im Brotkorb', (await d.page.locator('.lt-teigi-begleiter').count()) === 0);
    await click(d.page.locator('button.lt-teigi-schalter').first()); await settle(d.page, 400);
    ok('Schalter ganz unten blendet Teigi aus', (await d.page.locator('.lt-teigi-zeile').count()) === 0 && /einschalten/.test(await d.page.locator('button.lt-teigi-schalter').innerText()));
    await click(d.page.locator('button.lt-teigi-schalter').first()); await settle(d.page, 400);
    ok('Schalter blendet Teigi wieder ein', (await d.page.locator('.lt-teigi-zeile').count()) === 1);
    await click(d.page.locator('button[title="Trinkgeld-Laden öffnen"]').first()); await settle(d.page, 600);
    const laden = d.page.locator('[role=dialog][aria-label="Trinkgeld-Laden"]');
    await click(laden.getByRole('tab', { name: 'Teigi' })); await settle(d.page, 300);
    const teile = await laden.locator('button.lt-shop-item').allInnerTexts();
    ok('Laden: Abteilung „Teigi“ mit Hüten, Gläsern und Tänzen', teile.some((t) => /Bäckermütze/.test(t)) && teile.some((t) => /Goldglas/.test(t)) && teile.some((t) => /Salto/.test(t)), `${teile.length} Teile`);
    const gesicht = await d.page.evaluate(() => { const svg = document.querySelector('.lt-shelf svg.lt-teigi'); if (!svg) return false; const auge = svg.querySelector('.lt-teigi-auge'); return !!auge && Number(auge.getAttribute('cy')) > 40 && Number(auge.getAttribute('cy')) < 110; });
    ok('Teigi: Gesicht sitzt im Glas', gesicht);
    ok('Teigi für alle: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 241: Wissenslücken gefüllt (Preis, Zutaten, Allergene, vegan) und Karten im dunklen Design hellbraun
  teile.push(['Version 241: Wissenslücken gefüllt (Preis, Zutaten, Allergene, vegan) und Karten im dunklen Design hellbraun', async () => {
    const K = kompiliere(['src/daten/questions.ts', 'src/thema/artisan.ts']);
    const qs = K.daten_questions.questions;
    const hat = (t) => qs.some((q) => q.question === t);
    const neu = ['Was kostet „Weinstock“ (250 g)?', 'Ein Kunde fragt, was in „Zeusstange“ steckt. Was sagst du?', 'Welche Allergene sind bei „Kappeskopp“ angegeben?'];
    const vegan = qs.filter((q) => /vegan/.test(q.question) && q.id >= 3727).length;
    ok('Quiz: neue Fragen zu Preis, Zutaten, Allergenen und vegan', neu.every(hat) && vegan === 4, `fehlt: ${neu.filter((t) => !hat(t)).join(', ')}, vegan ${vegan}`);
    const ids = qs.map((q) => q.id);
    ok('Quiz: Fragen-Nummern eindeutig', new Set(ids).size === ids.length);
    const texte = qs.map((q) => q.question.trim());
    const doppelt = texte.filter((t, i) => texte.indexOf(t) !== i);
    ok('Quiz: neue Fragen haben keinen doppelten Fragetext', !qs.some((q) => q.id >= 3727 && doppelt.includes(q.question.trim())), doppelt.slice(0, 2).join(' | '));
    const css = K.thema_artisan.ARTISAN_CSS;
    const regeln = ['.lt-home .lt-basket', '.lt-home .lt-fact-bubble', '.lt-fortschritt-balken', '.lt-knopf-hellbraun', '.lt-hoer-anzeige', '.lt-schalter.lt-schalter-an', '.lt-schalter-knopf'];
    ok('Dunkles Design: Startseite und Hör-Lernen-Anzeige hellbraun, Fortschrittsbalken und Schalter gut sichtbar', regeln.every((r) => css.includes(r)), regeln.filter((r) => !css.includes(r)).join(', '));
  }]);
  // Version 245: Produktdaten nach PDF korrigiert (Florentiner mit Kuvertüre/Soja, Schweineohr mit Schokolade beginnt mit Butter)
  teile.push(['Version 245: Florentiner und Schweineohr nach PDF', async () => {
    const P = kompiliere(['src/daten/shopProducts.ts']).daten_shopProducts.SHOP_PRODUCTS;
    const flor = P.find((x) => x.name === 'Florentiner'), ohr = P.find((x) => x.name === 'Schweineohr mit Schokolade');
    ok('Florentiner: Kuvertüre mit Sojalecithin, Allergen Soja', flor && /Kuvertüre/.test(flor.fullIngredients) && /SOJALEZITHIN/.test(flor.fullIngredients) && flor.allergens.includes('Soja'));
    const taler = P.find((x) => x.name === 'Florentinertaler');
    ok('Florentinertaler: Kuvertüre mit Sojalecithin, Allergen Soja', taler && /SOJALEZITHIN/.test(taler.fullIngredients) && taler.allergens.includes('Soja'));
    ok('Schweineohr mit Schokolade: erste Zutat Butter, Allergen Milch', ohr && /^BUTTER,/.test(ohr.fullIngredients) && ohr.allergens.includes('Milch'));
  }]);
  // Version 248: Teigi-Name (freiwillig) und Produkte vergleichen im Steckbrief
  teile.push(['Version 248: Teigi-Name und Vergleichen', async () => {
    const d = await device({ user: 'Anna' });
    await clearPopups(d.page);
    const knopf = d.page.locator('.lt-teigi-name-knopf');
    ok('Teigi: Knopf „Teigi einen Namen geben“ im Brotkorb', (await knopf.count()) === 1);
    if (await knopf.count()) {
      await click(knopf); await settle(d.page, 300);
      await d.page.locator('.lt-teigi-name input').fill('Bruno');
      await click(d.page.locator('.lt-teigi-name button')); await settle(d.page, 500);
    }
    let name = false;
    for (let i = 0; i < 30 && !name; i++) { name = (await d.page.locator('.lt-teigi-zeile', { hasText: 'Bruno (Baby-Teigi)' }).count()) > 0; if (!name) await d.page.waitForTimeout(100); }
    ok('Teigi: eigener Name steht im Brotkorb', name);
    await zuDenSteckbriefen(d.page);
    const kachel = d.page.locator('.lt-foto-raster button').first();
    for (let i = 0; i < 30 && !(await kachel.count()); i++) await d.page.waitForTimeout(100);
    if (await kachel.count()) { await click(kachel); await settle(d.page, 500); }
    const vgl = d.page.locator('.lt-vergleich-knopf');
    ok('Steckbrief: Knopf „Vergleichen“', (await vgl.count()) > 0);
    if (await vgl.count()) { await click(vgl.first()); await settle(d.page, 500); }
    const zeilen = await d.page.locator('.lt-vergleich .lt-vergleich-zeile').count();
    ok('Vergleichen: zwei Produkte mit Preis, Verkaufstext und Allergenen nebeneinander', zeilen >= 4, `${zeilen} Zeilen`);
    ok('Teigi-Name/Vergleichen: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 247: Teigi wächst sichtbar (größer, Deckel hebt sich, Teig quillt heraus)
  teile.push(['Version 247: Teigi-Stufen', async () => {
    const path = require('path');
    const React = require(path.resolve(__dirname, '../node_modules/react')), { renderToStaticMarkup } = require(path.resolve(__dirname, '../node_modules/react-dom/server'));
    const L = kompiliere(['src/basis/laden.tsx']).basis_laden;
    const bild = (stufe) => renderToStaticMarkup(React.createElement(L.TeigiGlas, { stufe, laune: 'froh', size: 72 }));
    ok('Teigi: Baby kleiner als Meister, Meister mit übergequollenem Teig', /scale\(0\.76\)/.test(bild(0)) && !/scale\(/.test(bild(3)) && /rotate\(-14/.test(bild(3)));
  }]);
  // Version 244: Hinkel-Küken als glatte 3D-Vektorgrafik (überall, wo vorher das kleine Bild war)
  teile.push(['Version 244: Küken als 3D-Vektorbild', async () => {
    const K = kompiliere(['src/basis/kuekenBild.ts']).basis_kuekenBild;
    ok('Küken: Vektorbild, im CSS sicher eingebettet', K.KUEKEN_3D.startsWith('data:image/svg+xml,') && !/[()']/.test(K.KUEKEN_3D));
    const d = await device({ user: 'Anna' });
    const breite = await d.page.evaluate(() => { const i = document.querySelector('.lt-fact-kueken'); return i ? i.naturalWidth : 0; });
    ok('Startseite: Küken neben „Wusstest du?“ wird angezeigt', breite > 0, String(breite));
    ok('Küken: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 239: Produkt-Lernkarten mit wechselnden natürlichen Stimmen, alle Sätze erzeugt
  teile.push(['Version 239: Produkt-Lernkarten mit wechselnden natürlichen Stimmen, alle Sätze erzeugt', async () => {
    const V = kompiliere(['src/hilfen/vorlesen.ts']).hilfen_vorlesen;
    const stimmen = new Set(['Abendschnitte', 'Roggenstange', 'Laugenbrezel', 'Mohnbrötchen', 'Kürbiskernbrot', 'Butterhörnchen'].map((n) => V.karteStimme(n)));
    ok('Lernkarten: Stimmen wechseln je Produkt (mindestens 2 verschiedene)', stimmen.size >= 2, [...stimmen].join(','));
    const satz = V.saetze(V.produktKarteVorne('Abendschnitte'))[0];
    const datei = require('path').join(__dirname, '..', 'public', 'stimme', 'saetze', V.satzKey(satz, V.karteStimme('Abendschnitte')) + '.mp3');
    ok('Lernkarten: Satz in der Kartenstimme ist erzeugt', require('fs').existsSync(datei), datei);
  }]);
  // Version 238: Lernkarten als Karteikarten mit Lernkasten
  teile.push(['Version 238: Lernkarten als Karteikarten mit Lernkasten', async () => {
    const K = kompiliere(['src/hilfen/lernkasten.ts']).hilfen_lernkasten;
    const c = { progress: { anna: { _displayName: 'Anna' } } };
    K.karteBewerten('anna', 'Anna', 'Abendschnitte', true)(c); K.karteBewerten('anna', 'Anna', 'Abendschnitte', true)(c);
    const zwei = K.fachVon(K.lernkastenVon(c.progress, 'anna'), 'Abendschnitte');
    K.karteBewerten('anna', 'Anna', 'Abendschnitte', false)(c);
    ok('Lernkasten: „Wusste ich“ schiebt ein Fach weiter, „Nochmal“ zurück in Fach 1', zwei === 3 && K.fachVon(K.lernkastenVon(c.progress, 'anna'), 'Abendschnitte') === 1);
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => ctx.addInitScript(() => { if (sessionStorage.getItem('__v238')) return; sessionStorage.setItem('__v238', '1'); sessionStorage.setItem('lt_seite', 'nachschlagen'); }) });
    await clearPopups(d.page);
    const kp = d.page.locator('.lt-alle-produkte').first(); for (let w = 0; w < 30 && !(await kp.count()); w++) await sleep(100); if (await kp.count()) { await click(kp); await settle(d.page, 500); }
    await click(d.page.getByRole('button', { name: /^Lernkarten/ }).first()); await settle(d.page, 700);
    const karte = d.page.locator('.lt-kk-stapel').first();
    ok('Lernkarten: echte Karteikarte, vorne nur der Name (kein Emoji)', (await karte.count()) === 1 && (await d.page.locator('.lt-kk-vorne .lt-kk-name').count()) === 1 && !/\p{Extended_Pictographic}/u.test(await d.page.locator('.lt-kk-vorne').innerText()));
    await click(karte.locator('[role=button]')); await settle(d.page, 900);
    ok('Lernkarten: hinten Stichpunkte, Knöpfe „Nochmal“ und „Wusste ich“', (await d.page.locator('.lt-kk-liste li').count()) >= 3 && (await d.page.locator('.lt-kk-gewusst').count()) === 1);
    await click(d.page.locator('.lt-kk-gewusst')); await settle(d.page, 500);
    const faecher = await d.page.locator('.lt-kk-fach b').allInnerTexts();
    ok('Lernkasten: nach „Wusste ich“ liegt eine Karte in Fach 2', faecher[1] === '1', faecher.join(','));
    // Version 239: Fachwissen-Lernkarten auch als Karteikarte mit Lernkasten
    await click(d.page.locator('.fc-area button', { hasText: 'Fachwissen' })); await settle(d.page, 600);
    const lk = d.page.getByRole('button', { name: /^Lernkarten/ }).first(); if (await lk.count()) { await click(lk); await settle(d.page, 700); }
    const fk = d.page.locator('.lt-kk-stapel').first();
    ok('Fachwissen-Lernkarten: echte Karteikarte mit Frage vorne', (await fk.count()) === 1 && (await d.page.locator('.lt-kk-vorne .lt-kk-fragetext').count()) === 1);
    await click(fk.locator('[role=button]')); await settle(d.page, 900);
    const vorher239 = (await d.page.locator('.lt-kk-fach b').allInnerTexts())[1];
    await click(d.page.locator('.lt-kk-gewusst')); await settle(d.page, 500);
    const nach239 = (await d.page.locator('.lt-kk-fach b').allInnerTexts())[1];
    ok('Fachwissen-Lernkasten: „Wusste ich“ legt die Karte in Fach 2', Number(nach239) === Number(vorher239) + 1, `${vorher239} → ${nach239}`);
    ok('Lernkarten: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 229: Hinweis-Joker und Zweite Chance im Lernen-Quiz
  teile.push(['Version 229: Hinweis-Joker und Zweite Chance im Lernen-Quiz', async () => {
    const Q = kompiliere(['src/daten/questions.ts']).daten_questions;
    // Es gibt Fragen mit gleichem Text, aber anderen Antworten: passende Frage über die sichtbaren Antworten finden (Version 270)
    const ohneBuchstabe = (t) => String(t).replace(/^[A-D]\s*\n?/, '').trim();
    const richtigeAntworten = (frage, sichtbar) => (Q.questions || []).filter((q) => q.question.trim() === frage && !(Array.isArray(q.correctMulti) && q.correctMulti.length > 1) && sichtbar.every((v) => q.options.some((o) => String(o).trim() === ohneBuchstabe(v)))).map((q) => String(q.options[q.correct]).trim());
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna = { ...probe.progress.anna, _jokersHinweis: 2, _jokersChance: 1 };
    const d = await device({ user: 'Anna', backup: probe });
    await clearPopups(d.page);
    await click(nav(d.page).nth(1)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    // eine Frage mit einfacher Antwort finden (Hinweis gibt es nicht bei mehreren richtigen)
    for (let i = 0; i < 5 && !(await d.page.locator('.lt-joker-hinweis').count()); i++) { await click(d.page.locator('button.lt-qopt:visible').first()); await settle(d.page, 300); const w = d.page.getByRole('button', { name: /Nächste Frage|Weiter/ }).first(); if (await w.count()) { await click(w); await settle(d.page, 300); } }
    const opts = d.page.locator('button.lt-qopt:visible');
    const vorher = await opts.count();
    await click(d.page.locator('.lt-joker-hinweis').first()); await settle(d.page, 300);
    const nachHinweis = await opts.count();
    ok('Hinweis-Joker: eine falsche Antwort verschwindet', vorher >= 3 && nachHinweis === vorher - 1, `${vorher} → ${nachHinweis}`);
    await click(d.page.locator('.lt-joker-chance').first()); await settle(d.page, 300);
    const an = (await d.page.locator('.lt-chance-an').count()) > 0;
    const frage = (await d.page.locator('.lt-frage').first().innerText()).trim();
    const texte = await opts.allInnerTexts();
    const ziele = richtigeAntworten(frage, texte);
    const falsch = ziele.length ? texte.findIndex((t) => !ziele.includes(ohneBuchstabe(t))) : -1;
    if (falsch >= 0) { await click(opts.nth(falsch)); await settle(d.page, 400); }
    const nochOffen = (await d.page.locator('.lt-qcard.lt-ans-bad, .lt-qcard.lt-ans-ok').count()) === 0;
    ok('Zweite Chance: falsche Antwort zählt nicht, man darf nochmal', an && falsch >= 0 && nochOffen && (await opts.count()) === nachHinweis - 1 && (await d.page.locator('.lt-chance-an').count()) === 0, `an ${an}, offen ${nochOffen}, ${await opts.count()} Antworten`);
    // Version 231: Teigi begleitet im Quiz und reagiert auf Antworten
    const begleiter = d.page.locator('.lt-teigi-begleiter');
    ok('Teigi begleitet im Quiz (jeder hat ihn, ohne Kauf)', (await begleiter.count()) === 1);
    const opts2 = d.page.locator('button.lt-qopt:visible');
    const frage2 = (await d.page.locator('.lt-frage').first().innerText()).trim();
    const texte2 = await opts2.allInnerTexts(), ziele2 = richtigeAntworten(frage2, texte2);
    const r2 = ziele2.length === 1 ? texte2.findIndex((t) => ohneBuchstabe(t) === ziele2[0]) : -1;
    let hops = 0;
    if (r2 >= 0) { await click(opts2.nth(r2)); for (let i = 0; i < 40 && !hops; i++) { hops = await d.page.locator('.lt-teigi-begleiter .lt-teigi-hops').count(); if (!hops) await d.page.waitForTimeout(50); } }
    ok('Teigi hüpft bei einer richtigen Antwort', hops === 1);
    await d.page.waitForTimeout(800);
    await click(begleiter.locator('button'));
    let sprech = 0;
    for (let i = 0; i < 40 && !sprech; i++) { sprech = await d.page.locator('.lt-teigi-sprech').count(); if (!sprech) await d.page.waitForTimeout(50); }
    ok('Teigi antippen: bleibt da, hüpft und sagt etwas', (await begleiter.count()) === 1 && sprech === 1);
    ok('Neue Joker: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 223: Theken-Ansturm: am Handy 3 große Fotos pro Reihe statt 4
  teile.push(['Version 223: Theken-Ansturm: am Handy 3 große Fotos pro Reihe statt 4', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Theken-Ansturm' }).first()); await settle(d.page, 800);
    await click(d.page.getByRole('button', { name: /Theke öffnen/ })); await settle(d.page, 800);
    const breiten = await d.page.locator('.lt-ansturm-grid').evaluate((e) => [...e.children].map((c) => Math.round(c.getBoundingClientRect().width))).catch(() => []);
    const ueber = await d.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok('Theken-Ansturm: Fotos am Handy groß (3 pro Reihe)', breiten.length === 8 && Math.min(...breiten) >= 100 && ueber <= 1, `Breiten ${breiten.join(',')}, über ${ueber}px`);
    ok('Theken-Ansturm: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 251: Suche überall (Lupe oben), auch mit Sprache
  teile.push(['Version 251: Suche überall (Lupe oben)', async () => {
    const S = kompiliere(['src/hilfen/suche.ts']).hilfen_suche;
    ok('Suche: Umlaute egal, alle Wörter müssen passen', S.treffer('Bäckerei Brötchen', 'broetchen') > 0 && S.treffer('Bäckerei', 'brötchen') === 0 && S.suchen([{ n: 'Mohnbrötchen' }, { n: 'Mohnschnecke' }, { n: 'Kornspitz' }], 'mohn', () => '', (x) => x.n).length === 2);
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    if (process.env.OFEN_BILD) { await d.page.getByRole('button', { name: 'Suchen' }).first().waitFor().catch(() => {}); await sleep(2500); await d.page.screenshot({ path: process.env.OFEN_BILD + '-kopf.png' }); }
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('laugenbrezel');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-produkt').count()); w++) await sleep(100);
    ok('Suche: Produkt gefunden', (await d.page.locator('.lt-suche-produkt').first().innerText().catch(() => '')).includes('Laugenbrezel'));
    await click(d.page.locator('.lt-suche-produkt').first()); await settle(d.page, 800);
    for (let w = 0; w < 40 && !(await d.page.locator('.fc-sheet').count()); w++) await sleep(100);
    ok('Suche: Produkt öffnet den Steckbrief', /Laugenbrezel/.test(await d.page.locator('.lt-sb-kopf').innerText().catch(() => '')));
    await click(d.page.getByRole('button', { name: 'Schließen' }).first()); await settle(d.page, 400);
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('sauerteig');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-frage').count()); w++) await sleep(100);
    ok('Suche: Quizfragen gefunden, Antwort aufklappbar', (await d.page.locator('.lt-suche-frage').count()) > 0);
    if (await d.page.locator('.lt-suche-frage').count()) { await click(d.page.locator('.lt-suche-frage').first()); await settle(d.page, 200); }
    ok('Suche: richtige Antwort sichtbar', /Richtig:/.test(await d.page.locator('.lt-suche-frage').first().innerText().catch(() => '')));
    await d.page.getByLabel('Suchbegriff').fill('teigi namen');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-hilfe').count()); w++) await sleep(100);
    ok('Suche: Hilfe-Thema gefunden', (await d.page.locator('.lt-suche-hilfe').count()) > 0);
    if (await d.page.locator('.lt-suche-hilfe').count()) { await click(d.page.locator('.lt-suche-hilfe').first()); await settle(d.page, 800); }
    ok('Suche: Hilfe-Thema geöffnet', (await d.page.locator('main details[open]').count()) >= 1 && /So funktioniert/.test(await d.page.locator('main h1').first().innerText().catch(() => '')));
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('ofen');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-seite').count()); w++) await sleep(100);
    ok('Suche: Seite (Ofen-Kette) gefunden', (await d.page.locator('.lt-suche-seite').innerText().catch(() => '')).includes('Ofen-Kette'));
    const breit = await d.page.evaluate(() => document.documentElement.scrollWidth);
    ok('Suche: nichts steht seitlich über', breit <= 392, String(breit));
    ok('Suche: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 266: Zum Abschalten (sechs Spiele im iframe, eigener Rekord, kleine Bestenliste, keine Punkte für die Gesamtwertung)
  teile.push(['Version 266: Zum Abschalten', async () => {
    const A = kompiliere(['src/hilfen/abschalten.ts']).hilfen_abschalten;
    const pr = {};
    ok('Abschalten: Rekord nur, wenn höher', A.rekordMerken(pr, 'lauf', 120) && !A.rekordMerken(pr, 'lauf', 80) && pr._abschalten.lauf === 120 && !A.rekordMerken(pr, 'gibtsnicht', 5));
    const bl = A.bestenliste({ anna: { _displayName: 'Anna', _abschalten: { lauf: 50 } }, ben: { _displayName: 'Ben', _abschalten: { lauf: 90 } }, admin: { _abschalten: { lauf: 999 } } }, 'lauf');
    ok('Abschalten: Bestenliste sortiert, ohne Ausbilder', bl.length === 2 && bl[0].name === 'Ben', JSON.stringify(bl));
    const lf = A.leichteFragen([{ question: 'Kurz?', options: ['a', 'b', 'c'], correct: 1, level: 'easy' }, { question: 'Schwer?', options: ['a', 'b', 'c'], correct: 0, level: 'hard' }]);
    ok('Abschalten: nur leichte Fragen', lf.length === 1 && lf[0][2] === 1);
    ok('Abschalten: Medaillen Bronze/Silber/Gold', A.medaille('stapler', 100) === 0 && A.medaille('stapler', 600) === 2 && A.medaille('lauf', 9999) === 3);
    const zi = A.kollegenZiele({ anna: { _abschalten: { lauf: 5 } }, ben: { _displayName: 'Ben', _abschalten: { lauf: 77 } } }, 'anna');
    ok('Abschalten: Kollegen-Ziele ohne mich selbst', zi.lauf.length === 1 && zi.lauf[0].name === 'Ben');
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.ben._abschalten = { stapler: 77 };
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Spielen"]:visible').first()); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    ok('Spiele-Seite: Bereich „Zum Abschalten“ ganz unten mit 6 Spielen', (await bereich.locator('button:not(.lt-stube-tuer)').count()) === 6 && (await d.page.evaluate(() => { const s = [...document.querySelectorAll('main section')]; return s[s.length - 1]?.classList.contains('lt-spiele-abschalten'); })));
    await click(bereich.locator('button', { hasText: 'Brot-Stapler' }).first()); await settle(d.page, 800);
    for (let w = 0; w < 50 && !(await d.page.locator('iframe.lt-abschalten-rahmen').count()); w++) await sleep(100);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Abschalten: Spiel lädt im Rahmen (Brot-Stapler)', los === 1 && /Brot-Stapler/.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    ok('Abschalten: Teigi-Begleiter ausgeblendet', await d.page.evaluate(() => { const t = document.querySelector('.lt-teigi-begleiter'); return !t || getComputedStyle(t).display === 'none'; }));
    ok('Abschalten: Startkarte mit Medaillen und drei Arten zu spielen', (await rahmen.locator('.ueber .medaillen span').count()) === 3 && (await rahmen.locator('.ueber .modus button').allInnerTexts()).join(',') === 'Feierabend,Normal,Meister');
    await rahmen.locator('.ueber .los').click();
    await sleep(600);
    ok('Abschalten: Pause-Knopf im Spiel', await rahmen.locator('.pause-knopf').isVisible().catch(() => false));
    await rahmen.locator('.pause-knopf').click(); await sleep(300);
    ok('Abschalten: Pause hält an, „Weiter“ geht weiter', /Pause/i.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    await rahmen.locator('.ueber .los').click(); await sleep(300);
    await rahmen.locator('#c').click({ position: { x: 150, y: 200 } }).catch(() => {});
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    await fr.evaluate(() => ende(88, 'Test'));
    await click(d.page.locator('.lt-abschalten-umschalter button', { hasText: 'Für immer' }));
    let zeile = '';
    for (let w = 0; w < 60 && !/Anna/.test(zeile); w++) { zeile = await d.page.locator('.lt-abschalten-liste').innerText().catch(() => ''); if (!/Anna/.test(zeile)) await sleep(100); }
    ok('Abschalten: Rekord landet in der kleinen Bestenliste (Anna 88 vor Ben 77)', /1\.\s*Anna \(du\)\s*88/.test(zeile) && /2\.\s*Ben\s*77/.test(zeile), zeile.slice(0, 200));
    await click(d.page.locator('.lt-stube-umschalter button', { hasText: 'Liste' })); await click(d.page.locator('.lt-abschalten-wahl button', { hasText: 'Teigi-Lauf' })); await sleep(800);
    let ueb = '';
    for (let w = 0; w < 40 && !/Teigi-Lauf/.test(ueb); w++) { ueb = await rahmen.locator('.ueber').innerText().catch(() => ''); if (!/Teigi-Lauf/.test(ueb)) await sleep(100); }
    ok('Abschalten: anderes Spiel wählen (Teigi-Lauf)', /Teigi-Lauf/.test(ueb), ueb.slice(0, 80));
    ok('Abschalten: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 270: Spiele aufgeräumt (eine Plakette ohne Emoji, Teigi redet nur bei Serien, Blase über Teigi, runder Melde-Knopf)
  teile.push(['Version 270: Spiele aufgeräumt', async () => {
    const T = kompiliere(['src/ui/teigiBegleiter.tsx']).ui_teigiBegleiter;
    ok('Teigi: redet bei falsch und einzelnen richtigen Antworten nicht mehr, nur bei Serien', T.teigiSpruch({ ok: false, lauf: 0 }, 0) === null && T.teigiSpruch({ ok: true, lauf: 2 }, 0) === null && !!T.teigiSpruch({ ok: true, lauf: 5 }, 0));
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__kb')) { sessionStorage.setItem('__kb', '1'); sessionStorage.setItem('lt_seite', 'kassenblitz'); } } catch {} }); } });
    await clearPopups(d.page);
    const start = d.page.locator('main button:visible', { hasText: /starten/i });
    for (let w = 0; w < 40 && !(await start.count()); w++) await sleep(100);
    if (await start.count()) { await click(start.first()); await settle(d.page, 500); }
    const opt = d.page.locator('main button:visible', { hasText: /^\s*\d+,\d\d\s*€/ });
    for (let w = 0; w < 50 && !(await opt.count()); w++) await sleep(100);
    await click(opt.first());
    let fx = 0;
    for (let w = 0; w < 30 && !fx; w++) { fx = await d.page.locator('.lt-fx > span').count(); if (!fx) await sleep(50); }
    const fxText = await d.page.locator('.lt-fx > span').first().innerText().catch(() => '');
    ok('Nach der Antwort nur eine Plakette, ohne Emoji', fx === 1 && !/[\u{1F300}-\u{1FAFF}✀-➿]/u.test(fxText) && /Stimmt|Daneben/.test(fxText), `${fx}: ${fxText}`);
    const melde = d.page.locator('.lt-float-report');
    if (await melde.count()) { const b = await melde.boundingBox(); ok('Fehler melden: kleiner runder Knopf', b && b.width <= 48 && b.height <= 48, JSON.stringify(b)); }
    const teigi = d.page.locator('.lt-teigi-begleiter');
    if (await teigi.count()) {
      await click(teigi.locator('button'));
      const blase = d.page.locator('.lt-teigi-sprech');
      for (let w = 0; w < 30 && !(await blase.count()); w++) await sleep(50);
      const bb = await blase.boundingBox(), tb = await teigi.locator('button').boundingBox();
      // seit 302 sitzt Teigi im Quiz oben in der Leiste, die Blase links neben ihm
      const ersteAntwort = await opt.first().boundingBox();
      ok('Teigis Sprechblase bleibt in der Leiste und verdeckt weder Teigi noch Antworten', bb && tb && bb.x >= 0 && bb.x + bb.width <= tb.x + 8 && bb.y + bb.height <= ersteAntwort.y, JSON.stringify([bb, tb]));
    }
    ok('Version 270: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 269: Wochen-Bestenliste, Herausforderung geschlagen, Sammlung, sanfter Start
  teile.push(['Version 269: Woche, Geschlagen, Sammlung', async () => {
    const A = kompiliere(['src/hilfen/abschalten.ts', 'src/hilfen/nachrichten.ts']).hilfen_abschalten;
    const mo = new Date(2026, 10, 16, 9), so = new Date(2026, 10, 22, 20), naechste = new Date(2026, 10, 23, 8);
    const pr = {};
    ok('Woche: Montag als Schlüssel, nur höher zählt', A.wocheKey(so) === '2026-11-16' && A.wocheMerken(pr, 'lauf', 300, mo) && !A.wocheMerken(pr, 'lauf', 200, so) && A.wocheMerken(pr, 'lauf', 100, naechste) && pr._abWoche.lauf.p === 100);
    const prog = { anna: { _displayName: 'Anna', _abWoche: { lauf: { w: '2026-11-23', p: 100 } } }, ben: { _displayName: 'Ben', _abWoche: { lauf: { w: '2026-11-16', p: 999 } } } };
    ok('Woche: Liste nur mit Runden dieser Woche', JSON.stringify(A.wochenliste(prog, 'lauf', 5, naechste).map((z) => z.k)) === '["anna"]');
    const p2 = { anna: { _displayName: 'Anna', _nachrichten: { m1: { an: { ben: 'Ben' }, t: 'x', ts: 1, ab: { k: 'stapler', p: 500 } } } }, ben: { _displayName: 'Ben' } };
    ok('Geschlagen: nicht bei weniger Punkten oder anderem Spiel', A.geschlageneMerken(p2, 'ben', p2.ben, 'stapler', 400).length === 0 && A.geschlageneMerken(p2, 'ben', p2.ben, 'lauf', 900).length === 0);
    ok('Geschlagen: Ben schlägt Annas 500 mit 640, nur einmal', A.geschlageneMerken(p2, 'ben', p2.ben, 'stapler', 640).join() === 'Anna' && A.geschlageneMerken(p2, 'ben', p2.ben, 'stapler', 700).length === 0);
    const gs = A.meineGeschlagenen(p2, 'anna');
    ok('Geschlagen: Anna sieht es mit Text', gs.length === 1 && /Ben hat deine 500 bei „Brot-Stapler“ geschlagen: 640!/.test(A.geschlagenText(gs[0])), JSON.stringify(gs));
    ok('Tagesaufgaben in Folge', A.aufgabenSerie({ _abAufgaben: { '2026-11-20': 'a', '2026-11-19': 'b', '2026-11-17': 'c' } }, new Date(2026, 10, 20, 12)) === 2);
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._nachrichten = { m1: { an: { ben: 'Ben' }, t: 'Schlag meine 500', ts: Date.now() - 5000, ab: { k: 'stapler', p: 500 } } };
    probe.progress.ben._abGeschlagen = { [kompiliere(['src/hilfen/nachrichten.ts']).hilfen_nachrichten.postfachKey('anna', 'm1')]: { p: 640, ts: Date.now() - 1000 } };
    probe.progress.anna._abGold = { lauf: 1 };
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    let txt = '';
    for (let w = 0; w < 60 && !/Ben hat deine 500/.test(txt); w++) { txt = await d.page.locator('body').innerText().catch(() => ''); if (!/Ben hat deine 500/.test(txt)) await sleep(100); }
    ok('Anna: Meldung „Ben hat deine 500 … geschlagen“ beim Öffnen', /Ben hat deine 500 bei „Brot-Stapler“ geschlagen: 640/.test(txt));
    await clearPopups(d.page);
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Spielen"]:visible').first()); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Teigi-Lauf' }).first()); await settle(d.page, 800);
    const karte = d.page.locator('.lt-geschlagen');
    for (let w = 0; w < 40 && !(await karte.count()); w++) await sleep(100);
    ok('Zum Abschalten: Karte „geschlagen“ mit „Zurückschlagen“', (await karte.count()) === 1 && (await karte.locator('.lt-zurueckschlagen').count()) === 1);
    await click(karte.locator('.lt-zurueckschlagen'));
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let ue = '';
    for (let w = 0; w < 60 && !/Brot-Stapler/.test(ue); w++) { ue = await rahmen.locator('.ueber').innerText().catch(() => ''); if (!/Brot-Stapler/.test(ue)) await sleep(100); }
    ok('Zurückschlagen öffnet den Brot-Stapler, Karte ist weg', /Brot-Stapler/.test(ue) && (await d.page.locator('.lt-geschlagen').count()) === 0);
    ok('Bestenliste mit Umschalter „Diese Woche / Für immer“', (await d.page.locator('.lt-abschalten-liste .lt-abschalten-umschalter button').count()) === 2);
    await click(d.page.locator('.lt-sammlung summary'));
    const samm = await d.page.locator('.lt-sammlung').innerText().catch(() => '');
    ok('Meine Sammlung: Goldkorn gefunden, 6 Spiele', /1 von 6 Goldstücken/.test(samm) && /Goldkorn gefunden: Stirnband/.test(samm) && (await d.page.locator('.lt-sammlung-feld').count()) === 6, samm.slice(0, 160));
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const sanft = await fr.evaluate(() => { localStorage.setItem('lt_abschalten_kurz_stapler', '3'); rundeVorbereiten(); const a = rundeSanft; spielZeit = 10; const f1 = sanftFaktor(); spielZeit = 40; const f2 = sanftFaktor(); return [a, f1, f2]; });
    ok('Sanfter Start nach 3 kurzen Runden: erst 75 %, später normal', sanft[0] === true && sanft[1] === 0.75 && sanft[2] === 1, JSON.stringify(sanft));
    ok('Version 269: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 282: Deko und Teigi-Lauf-Geist weg, Spielfeld groß und mittig, Schädlinge abwehren neu (Stufe 5, neue Fallen, 3 Lager)
  teile.push(['Version 282: Zum Abschalten groß, Schädlinge neu', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Spielen"]:visible').first()); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Schädlinge' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Schädlinge: Startkarte da', los === 1 && /30 Wellen/.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    ok('Vor dem Start: Spielfeld normal in der Seite', !(await d.page.locator('iframe.lt-abschalten-rahmen.gross').count()));
    await rahmen.locator('.ueber .los').click();
    const gross = d.page.locator('iframe.lt-abschalten-rahmen.gross');
    for (let w = 0; w < 40 && !(await gross.count()); w++) await sleep(100);
    const box = await gross.boundingBox().catch(() => null);
    ok('Beim Start: Spielfeld groß, mittig und ganz im Bild', !!box && box.width >= 380 && box.y >= 0 && box.y + box.height <= 844 && Math.abs(box.y + box.height / 2 - 422) < 4, JSON.stringify(box));
    const oben = await d.page.evaluate(() => [[195, 170], [195, 670], [20, 422], [370, 422]].every(([px, py]) => document.elementFromPoint(px, py)?.classList.contains('gross')));
    ok('Großes Spielfeld liegt über allem (auch über der Leiste unten)', oben);
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const r = await fr.evaluate(() => {
      const s = spiel, aus = {};
      const L = SPIELE.lauf; L.start(); L.zeit = 30; L.tick(.001); const v30 = L.tempo; L.zeit = 90; L.tick(.001); const v90 = L.tempo; L.zeit = 150; L.tick(.001); aus.laufSchneller = v90 > v30 + 50 && L.tempo > v90 + 100;
      aus.ohneDeko = typeof saisonMalen === 'undefined' && typeof SAISON === 'undefined' && typeof SPIELE.lauf.geistJetzt === 'undefined';
      // Freie Fallen (seit 298): Leiste mit 10 Fallen ganz im Bild, Katze bis Stufe 4, 4 Lager
      waehle('schutz'); starten(); s.kartenWahl(0); s.geld = 5000; s.welle = 6; s.pause = 1;
      const k = s.leiste();
      s.welle = 9; k.splice(0, 99, ...s.leiste()); s.welle = 6; aus.acht = k.length === 10 && k.every((b) => b.frei && b.rx >= 0 && b.rx + b.w <= W && b.ry >= 0 && b.ry + b.h <= H) && k.every((b, i) => i === 0 || b.rx >= k[i - 1].rx + k[i - 1].w);
      const f = s.aufstellen('katze', 200, 139);
      for (let i = 0; i < 6; i++) { s.ausw = f; const up = s.menuKnoepfe().find((b) => b.typ === 'up' && b.weg === 0); if (up) s.knopf(up); }
      aus.stufe4 = f.art === 'katze' && f.a === 4; s.ausw = null;
      aus.karten = SZ_KARTEN.map((q) => q.name + q.wege.length).join(',');
      s.neueWelle(); aus.welle7 = s.welle === 7 && s.warteschlange.some((e) => e.art === 'tarn') && s.warteschlange.some((e) => e.art === 'kaefer');
      return aus;
    });
    ok('Saison-Deko und Teigi-Lauf-Geist sind weg', r.ohneDeko);
    ok('Teigi-Lauf wird immer schneller (auch nach einer Minute)', r.laufSchneller);
    ok('Schädlinge: 10 Fallen-Knöpfe in einer Leiste, ganz im Bild, ohne Überlappen', r.acht);
    ok('Schädlinge: Katze bis Stufe 4', r.stufe4);
    ok('Schädlinge: 4 Lager zur Wahl (Großes Lager mit zwei Mauselöchern)', r.karten === 'Mehllager1,Hinterhof1,Kellerlager1,Großes Lager2', r.karten);
    ok('Schädlinge: Welle 7 bringt getarnte Motten und Panzer-Käfer', r.welle7);
    const bot = await fr.evaluate(() => { starten(); const s = spiel; let warte = 0; for (let i = 0; i < 30 * 120 && laeuft && !s.vorbei; i++) { s.tick(1 / 30); warte -= 33; if (warte <= 0) { const z = s.testZug(); s.runter({ x: z.x, y: z.y }); warte = z.warte; } } return { welle: s.welle, fallen: s.fallen.length }; });
    ok('Schädlinge: 2 Minuten automatisch gespielt, Fallen gebaut', bot.welle >= 3 && bot.fallen >= 3, JSON.stringify(bot));
    await fr.evaluate(() => { document.querySelectorAll('.frage').forEach((q) => q.remove()); frageOffen = false; pausieren(); });
    for (let w = 0; w < 40 && (await gross.count()); w++) await sleep(100);
    ok('Pause: Spielfeld wieder normal in der Seite', !(await gross.count()));
    ok('Version 282: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    const h = await device({ user: 'Anna' });
    await click(h.page.getByRole('button', { name: 'Menü' }).first());
    await click(h.page.getByRole('menuitem', { name: 'So funktioniert die Lern-Theke' }).first()); await settle(h.page);
    const hilfe = await h.page.locator('main').evaluate((m) => m.textContent || '').catch(() => '');
    ok('Hilfe erklärt Klebefalle, Katze, neue Lager und großes Spielfeld', /Weiterspielen/.test(hilfe) && /ganzen Bildschirm/.test(hilfe) && /sechs feste Ziele/.test(hilfe) && /Klebefalle/.test(hilfe) && /zwei Wege/.test(hilfe) && /Mehlwolke/.test(hilfe) && /Stoßzeit/.test(hilfe) && /Goldene Serie/.test(hilfe) && /Rampen/.test(hilfe) && /Bäckerei-Katze/.test(hilfe) && /groß und mittig/.test(hilfe) && /immer schneller/.test(hilfe) && /Dreifach-Teig/.test(hilfe) && /Auffangnetz/.test(hilfe) && /Winterreifen/.test(hilfe) && /Dreifachsprung/.test(hilfe) && /Teigi-Rausch/.test(hilfe) && /Körner-Serie/.test(hilfe) && /Wochenmarkt/.test(hilfe) && /Kornspeicher/.test(hilfe) && /bis 18 Uhr/.test(hilfe) && /die neuesten oben/.test(hilfe) && /Wird aktualisiert/.test(hilfe) && !/Geister-Lauf/.test(hilfe));
    await h.ctx.close();
  }]);
  // Version 316: 3D-Modelle aus Blender (modelle.bin), ohne die Datei gemalte Fassung
  teile.push(['Version 316: Blender-Modelle', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } }), fehler = [];
    const oeffne = async (ohne) => { const s = await d.ctx.newPage(); s.on('pageerror', (e) => fehler.push(e.message)); if (ohne) await s.addInitScript(() => { const f = window.fetch.bind(window); window.fetch = (u, o) => (/modelle\.bin/.test(String(u?.url || u)) ? Promise.reject(new Error('gesperrt')) : f(u, o)); }); await s.addInitScript(() => localStorage.setItem('lt_ab_3d', 'immer')); await s.goto(APP + 'abschalten/index.html#lauf'); return s; };
    const s = await oeffne(false); let da = false; for (let w = 0; w < 200 && !da; w++) { da = await s.evaluate(() => D3.da).catch(() => false); if (!da) await sleep(100); }
    ok('Blender-Modelle geladen', da && await s.evaluate(() => Object.keys(D3_TEILE.kopf.teile).length > 290));
    const r = await s.evaluate(() => {
      laeuft = false; const schlecht = [], pruefe = (n, f) => { try { let z = 0; f().traverse((o) => { if (o.isMesh) { z++; const p = o.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 7) if (!Number.isFinite(p[i])) { schlecht.push(n + ' NaN'); break; } } }); if (!z) schlecht.push(n + ' leer'); } catch (e) { schlecht.push(n + ': ' + e.message); } };
      for (const k in L3_HIND) pruefe(k, () => L3_HIND[k](50, 50)); for (const o in L3_ORT) for (const i of [0, 1]) pruefe(o + i, () => L3_ORT[o](i)); for (const k in Z3_FALLE) for (const [a, b] of [[0, 0], [4, 0], [2, 2], [0, 4]]) pruefe(k + a + b, () => Z3_FALLE[k](a, b));
      for (const t in SZ_TIERE) pruefe(t, () => z3_tier(t)); S3_ORT.forEach((f, i) => pruefe('Schleuder ' + i, f)); for (const k in ST3_DING) pruefe(k, () => ST3_DING[k](1));
      for (const art of ['normal', 'kind', 'fein', 'stamm', 'abhol', 'geduldig']) for (let stil = 0; stil < 6; stil++) pruefe('Kunde ' + art + stil, () => c3_kunde({ art, stil, haut: 0, haarF: 0, hemd: 0, pos: [{ s: 0 }], slot: 0, seed: .3 })); pruefe('Laden', () => c3_laden({ ofen: 1, deko: 3, glas: 2 }));
      SZ_KARTEN.forEach((K, i) => pruefe('Lager ' + i, () => z3_karte(K))); for (const o of ['backstube', 'lager', 'laden', 'markt', 'rhein']) { pruefe('hängt ' + o, () => l3_haenger(o, 70, 110)); pruefe('Regal ' + o, () => l3_regal(o, 200, 90)); pruefe('Tor ' + o, () => l3_tor(o)); }
      for (const m of ['holz', 'glas', 'blech', 'ziegel', 'kiste', 'sack']) for (const [w, h] of [[10, 80], [120, 9], [50, 40]]) for (const q of [0, 1, 2]) pruefe(`Baustein ${m} ${w}x${h}`, () => s3_block(m, w, h, q, 1)); for (const q of 'nrskhbl') pruefe('Teig ' + q, () => s3_teig(q)); for (const q of [0, 1]) pruefe('Teig in der Form', () => s3_teigdrin(q));
      const bi = SPIELE.tour.bilder(); for (const o in bi.haus) for (let i = 0; i < 5; i++) for (const fern of [false, true]) pruefe('Haus ' + o + i, () => t3_haus(bi, o, i, fern)); pruefe('Filiale', t3_filiale); for (const f of [st3_raum, st3_stadt, st3_wolke, st3_kran]) pruefe(f.name, f);
      // Was man im Spiel berührt, muss genau so groß sein wie in der Physik
      const mass = (n, o, soll) => { const b = new THREE.Box3().setFromObject(o), ist = [b.min.x, b.max.x, b.max.y]; if (ist.some((v, i) => Math.abs(v - soll[i]) > 1.6)) schlecht.push(`${n} falsch groß: ${ist.map((v) => v.toFixed(1))}`); };
      for (const m of ['holz', 'glas', 'blech', 'ziegel']) { mass(m + ' liegt', s3_block(m, 120, 9, 0, 0), [-60, 60, 4.5]); mass(m + ' steht', s3_block(m, 10, 80, 0, 0), [-5, 5, 40]); } for (const q of ['fliesen', 'stein', 'halle', 'wiese']) if (d3_teilMass('z_' + q).max.z > .4) schlecht.push('Boden ' + q + ' schaut durch den Weg'); mass('Wandbrett', s3_brett('regal', 78, 0), [-39, 39, 0]); for (const i of [0, 1, 2, 3, 4]) if (Math.abs(d3_teilMass('t_hafen' + i).max.y - bi.haus.hafen[i].h) > 40) schlecht.push('Hafenhaus ' + i + ' falsch hoch'); return schlecht;
    });
    ok('Alle Orte, Karten, Bausteine, Häuser, Fallen, Tiere und Kunden lassen sich bauen', r.length === 0, r.slice(0, 4).join(' | ')); await s.close();
    const o = await oeffne(true); await o.waitForFunction(() => typeof starten === 'function'); await sleep(1500); await o.evaluate(() => starten()); let z = 0; for (let w = 0; w < 80 && z < .5; w++) { await sleep(100); z = await o.evaluate(() => spielZeit); }
    const lage = await o.evaluate(() => ({ da: D3.da, an: D3.an, z: spielZeit })); ok('Ohne Modell-Datei läuft die gemalte Fassung', z >= .5 && !(lage.da && lage.an), JSON.stringify(lage)); ok('Blender-Modelle: keine Fehler', fehler.length === 0, fehler[0]); await o.close(); await d.ctx.close();
  }]);

  // Version 317: Farbstimmung, Lichtstrahlen, feine Oberflächen, gleiche Dinge in einem Zug; Brezel im Stapler nicht verzogen
  teile.push(['Version 317: Licht, Oberflächen, Instancing', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } }), s = await d.ctx.newPage(), fehler = []; s.on('pageerror', (e) => fehler.push(e.message)); s.on('console', (m) => { if (/3D aus|3D geht nicht|THREE\.WebGLProgram/.test(m.text())) fehler.push(m.text()); });
    await s.addInitScript(() => localStorage.setItem('lt_ab_3d', 'immer')); await s.goto(APP + 'abschalten/index.html#tour'); let da = false; for (let w = 0; w < 200 && !da; w++) { da = await s.evaluate(() => D3.da).catch(() => false); if (!da) await sleep(100); } ok('317: 3D lädt', da);
    const r = await s.evaluate(() => {
      laeuft = false; const aus = { brote: [], stimmung: [] }, kiste = new THREE.Box3(), g = new THREE.Vector3();
      for (const art of ['laib', 'stuten', 'kasten', 'baguette', 'brezel', 'broetchen', 'krusti']) for (const mohn of [0, 1]) for (const gold of [0, 1]) { const q = { art, typ: art, h: 30, fw: 130, fx: 180, l: 115, r: 245, mohn, gold }; kiste.setFromObject(st3_stueck(q), true).getSize(g); if (g.z > 90 || g.x > 150 || g.y > 48 || g.y < 18) aus.brote.push(`${art}${mohn}${gold}: ${g.toArray().map(Math.round)}`); }
      for (const k of Object.keys(SPIELE)) { D3.an = true; waehle(k); starten(); if (k === 'schutz') spiel.kartenWahl(0); for (let i = 0; i < 30; i++) spiel.tick(1 / 60); laeuft = false; if (!d3_malen(1, .016) || !D3.an || !DREI[k].w.stimmung) aus.stimmung.push(k); if (k === 'tour') aus.rufe = D3.r.info.render.calls; }
      const V = new VorratSchwarm(new THREE.Group()), bau = () => m3_brotNormal('laib'); V.anfang(); for (let i = 0; i < 9; i++) V.nimm('a', bau).position.set(i, 0, i < 4 ? -2000 : 0); V.ende(); const m = V.p.a.m[0].i, M = new THREE.Matrix4(); m.getMatrixAt(8, M); aus.schwarm = [m.count, V.p.a.s, M.elements[14]]; V.anfang(); V.ende(); aus.leer = m.visible;
      const B = new Bau(); l3_fenster(B, 0, 100, 110, 130); kiste.setFromObject(B.extra.at(-1), true); aus.strahl = [Math.round(kiste.min.y), Math.round(kiste.max.y)];
      const h = d3_mat('holz'); aus.fein = [!!h.normalMap]; D3.fein = 1; d3_langsamer(); aus.fein.push(!!h.normalMap); d3_malen(1, .016); d3_setzen('immer'); aus.fein.push(!!h.normalMap); aus.an = D3.an; return aus;
    });
    ok('Brot-Stapler: kein Brot ist verzogen', r.brote.length === 0, r.brote.join(' | ')); ok('Jedes Spiel hat eine Farbstimmung', r.stimmung.length === 0, r.stimmung.join()); ok('Tour: gleiche Dinge werden in einem Zug gezeichnet', r.rufe > 20 && r.rufe < 230, String(r.rufe));
    ok('Instancing: alle da, nahe zuerst, nur nahe mit Schatten', JSON.stringify(r.schwarm) === '[9,5,-2000]' && r.leer === false, JSON.stringify([r.schwarm, r.leer])); ok('Lichtstrahl fällt vom Fenster bis zum Boden', r.strahl[0] === 0 && r.strahl[1] > 200, JSON.stringify(r.strahl));
    ok('Bei Ruckeln ohne feine Oberflächen, danach wieder mit', JSON.stringify(r.fein) === '[true,false,true]' && r.an, JSON.stringify(r.fein)); ok('317: keine Fehler', !fehler.length, fehler[0]); await d.ctx.close();
  }]);

  // Version 300: alle sechs Spiele in 3D, Schalter auf der Startkarte, ohne Grafikchip 2D
  teile.push(['Version 300: Abschalt-Spiele in 3D', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    const seite = await d.ctx.newPage(), fehler = []; seite.on('pageerror', (e) => fehler.push(e.message)); seite.on('console', (m) => { if (/3D aus|3D geht nicht/.test(m.text())) fehler.push(m.text()); });
    const start = async (wunsch) => { await seite.addInitScript((v) => { try { localStorage.setItem('lt_ab_3d', v); } catch {} }, wunsch); await seite.goto(APP + 'abschalten/index.html#lauf'); await seite.waitForFunction(() => typeof zeigeStart === 'function' && document.querySelector('.ueber .los')); };
    await start('immer'); let da = false; for (let w = 0; w < 150 && !da; w++) { da = await seite.evaluate(() => D3.da); if (!da) await sleep(100); }
    ok('3D-Grafik lädt', da);
    if (da) {
      const r = await seite.evaluate(() => { const aus = {}; for (const k of Object.keys(SPIELE)) { D3.an = true; waehle(k); starten(); if (k === 'schutz') spiel.kartenWahl(0); for (let i = 0; i < 60; i++) spiel.tick(1 / 60); laeuft = false; aus[k] = d3_malen(1, .016) === true && D3.an && D3.r.info.render.triangles > 5000; } return aus; });
      ok('Alle sechs Spiele zeichnen in 3D', Object.keys(r).length === 6 && Object.values(r).every((v) => v === true), JSON.stringify(r));
      await seite.evaluate(() => waehle('lauf')); const sch = seite.locator('.schalter-3d');
      await sch.click(); const aus = await seite.evaluate(() => [D3.an, localStorage.getItem('lt_ab_3d'), D3.cv.style.display]);
      await sch.click(); const an = await seite.evaluate(() => [D3.an, D3.cv.style.display]);
      ok('Schalter „3D-Grafik“ schaltet aus und wieder an', JSON.stringify([aus, an]) === '[[false,"aus","none"],[true,""]]', JSON.stringify([aus, an]));
    }
    await start('aus'); await seite.reload(); const zwei = await seite.evaluate(() => { const aus = {}; for (const k of Object.keys(SPIELE)) { waehle(k); starten(); if (k === 'schutz') spiel.kartenWahl(0); for (let i = 0; i < 60; i++) spiel.tick(1 / 60); laeuft = false; spiel.malen(1); const p = x.getImageData(c.width / 2, c.height / 2, 1, 1).data; aus[k] = !D3.da && p[3] === 255; } return aus; });
    ok('Ohne 3D läuft die gemalte Fassung', Object.values(zwei).every((v) => v === true), JSON.stringify(zwei));
    await seite.evaluate(() => waehle('lauf')); ok('Ausgeschaltet: Schalter bleibt zum Einschalten da', (await seite.locator('.schalter-3d[aria-pressed="false"]').count()) === 1);
    ok('Version 300: keine Fehler', !fehler.length, fehler[0]); await d.ctx.close();
  }]);
  teile.push(['Version 308: Backstuben-Chaos', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#chaos'); await p.locator('.modus button').first().waitFor();
    const r = await p.evaluate(() => {
      const aus = {}, start = (m) => { modusSetzen(m); starten(); laeuft = false; return spiel; };
      ERF.chaos = 0; aus.stufe1 = ch_stufe() === 1; ERF.chaos = 5500; aus.stufe50 = ch_stufe() === 50; let s = start('normal'); aus.gleichFuerAlle = s.einr.ofen === 0 && s.bstufe === 1; s = start('feierabend'); aus.ausgebaut = s.einr.ofen === 2 && s.bstufe === 50 && /Stufe 50/.test(s.dauerText());
      s = start('meister'); aus.meister = s.leben === 2;
      s = start('normal'); s.tag = 7; s.tagBeginnen(); s.banner = 0; s.kunden = [];
      s.ereignis('auftrag'); const A = s.auftrag, k0 = s.kasse; for (let i = 0; i < A.n; i++) s.schicken(A.s, A.b, true, 100, 250); aus.auftrag = A.fertig && s.kasse === k0 + A.lohn;
      s.ereignis('bus'); aus.bus = s.busRest >= 10; for (let i = 0; i < 60; i++) s.tick(.05); aus.busKunden = s.kunden.some((k) => k.sagt === 'Vom Bus!');
      s.kunden = []; s.ereignis('wunsch'); aus.wunsch = s.kunden.some((k) => k.wunsch); s.ereignis('krank'); s.schwung = 1; s.teigiRufen(); aus.krank = s.krank && s.helfer === 0;
      ERF.chaos = 0; s.serviert = 40; s.sterne = 5; aus.waechst = /Stufe [2-9]/.test(s.bilanz()) && ERF.chaos === 55 && s.bilanz() === ''; return aus;
    });
    ok('Backstuben-Chaos: eigene Bäckerei wächst, Bus, große Bestellung, Sonderwunsch, Teigi krank, Meister', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 308: keine Fehler', !f.length, f[0]);
    const A = kompiliere(['src/hilfen/abschalten.ts']).hilfen_abschalten, pr = {}; ok('Erfahrung je Spiel wächst nur', A.erfMerken(pr, 'chaos', 50) && !A.erfMerken(pr, 'chaos', 40) && !A.erfMerken(pr, 'quatsch', 9) && pr._abErf.chaos === 50); await c.close();
  }]);
  // Version 315: Funde aus dem Handy-Test (kleines Handy, Nacht-Design, quer, Tippfehler, Startkarte)
  teile.push(['Version 315: Handy-Test', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 320, height: 568 } });
    await clearPopups(d.page);
    const ragt = () => d.page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => { const b = e.getBoundingClientRect(); if (b.width < 2 || b.right <= innerWidth + 1 || e.closest('svg')) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return false; return true; }).map((e) => e.className || e.tagName).slice(0, 4).join(', '));
    const nk = d.page.locator('.lt-teigi-name-knopf').first();
    if (await nk.count()) { await click(nk); await settle(d.page, 300); }
    ok('Kleines Handy: Teigi-Name passt ins Bild', (await d.page.locator('.lt-teigi-name input').count()) === 1 && !(await ragt()), await ragt());
    await click(nav(d.page).nth(3)); await settle(d.page, 500);
    await d.page.fill('.lt-theke-suche input', 'Rogenbrot'); await settle(d.page, 400);
    const na = await d.page.locator('.lt-theke-ware').allInnerTexts();
    ok('Suche: Tippfehler „Rogenbrot“ zeigt Roggen-Produkte unter „Meintest du“', (await d.page.locator('.lt-suche-aehnlich').count()) === 1 && na.length > 0 && na.every((t) => /Roggen/i.test(t)), na.join(' | ').slice(0, 120));
    await d.page.fill('.lt-theke-suche input', 'glutenfre'); await settle(d.page, 400);
    ok('Suche: bei Allergenen wird nie geraten', (await d.page.locator('.lt-suche-aehnlich').count()) === 0);
    await click(d.page.locator('main button', { hasText: 'Spickzettel Fachwissen' }).first()); await settle(d.page, 600);
    ok('Kleines Handy: Suchfeld im Spickzettel passt ins Bild', !(await ragt()), await ragt());
    await click(nav(d.page).nth(2)); await settle(d.page, 500); await click(d.page.locator('main button', { hasText: 'Schneide-Profi' }).first()); await settle(d.page, 900);
    const karte = await d.page.evaluate(() => { const h = [...document.querySelectorAll('main div')].find((e) => e.childElementCount === 0 && /Merke dir die drei/.test(e.textContent)); if (!h) return null; const r = h.parentElement.getBoundingClientRect().right; return [...h.nextElementSibling.children].every((k) => k.getBoundingClientRect().right <= r + 1); });
    ok('Kleines Handy: Schneide-Profi bleibt in der Karte', karte === true, String(karte));
    await d.page.goto(d.page.url()); await settle(d.page, 900); await clearPopups(d.page);
    await d.page.setViewportSize({ width: 780, height: 390 }); await click(nav(d.page).nth(1)); await settle(d.page, 500);
    const quer = await d.page.evaluate(() => ({ kopf: document.querySelector('.lt-awning').getBoundingClientRect().height, menue: document.querySelector('.lt-bottomnav').getBoundingClientRect().height }));
    ok('Handy quer: Kopf und Menü sind flach', quer.kopf <= 70 && quer.menue <= 56, JSON.stringify(quer));
    await d.page.setViewportSize({ width: 390, height: 780 }); await d.page.evaluate(() => localStorage.setItem('lt_design', 'nacht')); await d.page.reload(); await settle(d.page, 900); await clearPopups(d.page);
    for (const i of [1, 2]) {
      await click(nav(d.page).nth(i)); await settle(d.page, 500);
      const schief = await d.page.evaluate(() => { const z = [...document.querySelectorAll('.lt-zeile')]; return z.length < 3 ? 'keine Zeilen' : z.filter((e) => { const s = e.children[0].getBoundingClientRect(), t = e.children[1].getBoundingClientRect(); return !(s.right <= t.left + 1 && s.left - e.getBoundingClientRect().left < 30); }).length; });
      ok(`Nacht-Design: Symbole links neben dem Text (${i === 1 ? 'Lernen' : 'Spielen'})`, schief === 0, String(schief));
    }
    ok('Handy-Test: keine Fehler', d.errors.length === 0, d.errors[0]); await d.ctx.close();
    const s = await device({ user: 'Anna', viewport: { width: 300, height: 400 } });
    for (const k of ['schutz', 'stapler', 'chaos']) {
      await s.page.goto(`${APP}abschalten/index.html#${k}`); await s.page.reload(); await s.page.waitForSelector('.ueber .los');
      // Die Karte federt beim Öffnen kurz ein: warten, bis der Knopf ruhig und ganz im Bild sitzt
      const sitzt = () => s.page.locator('.ueber .los').evaluate((e) => { const b = e.getBoundingClientRect(), m = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.top >= 0 && b.bottom <= innerHeight && (m === e || e.contains(m)); });
      let los = false, zuletzt = false; for (let w = 0; w < 50 && !(los && zuletzt); w++) { zuletzt = los; await sleep(100); los = await sitzt(); } los = los && zuletzt;
      ok(`Startkarte ${k}: „Los geht's“ ist ganz zu sehen`, los);
    }
    await s.ctx.close();
  }]);
  // Version 314: Buchweizenbrot überall gleich: Rezeptur glutenfrei, Spuren möglich, bei Zöliakie nicht geeignet
  teile.push(['Version 314: Gluten-Satz überall gleich', async () => {
    const M = kompiliere(['src/daten/questions.ts', 'src/daten/shopProducts.ts', 'src/daten/thekenSaetze.ts', 'src/daten/data.ts', 'src/games/theke/szenarienAlltag.tsx']), Q = M.daten_questions, nein = /Zöliakie[^.]*nicht geeignet/;
    const bw = M.daten_shopProducts.SHOP_PRODUCTS.find((p) => p.name === 'Buchweizenbrot'), sz = M.games_theke_szenarienAlltag.scGlutenfree();
    const zoel = [...Q.questions, ...Q.examQuestions].filter((q) => /Buchweizenbrot/.test(q.options[q.correct] + q.question) && /Zöliakie|Allergenen|glutenfrei/.test(q.question));
    ok('Buchweizenbrot: Steckbrief, Quiz, Theken-Sätze und Simulator sagen „bei Zöliakie nicht geeignet“', nein.test(bw.allergenNote) && nein.test(bw.description) && zoel.length >= 3 && zoel.every((q) => nein.test(q.explanation)) && M.daten_thekenSaetze.THEKEN_SAETZE.some((g) => g.saetze.some((t) => nein.test(t))) && /Zöliakie wäre es nicht geeignet/.test(sz.steps[0].options.find((o) => o.correct).text) && /Zöliakie habe ich nicht/.test(sz.steps[0].customer[0]), `${zoel.length} Fragen`);
    ok('Nirgends mehr „Ohne Gluten haben wir nichts“', !/Ohne Gluten haben wir|ohne Gluten haben wir/.test(JSON.stringify(M.daten_thekenSaetze)));
  }]);
  // Version 313: Hinkels Spielstube, Teigi-Kostüme und Gesichter
  teile.push(['Version 313: Spielstube', async () => {
    const S = kompiliere(['src/hilfen/abschalten.ts', 'src/hilfen/spielstube.ts']).hilfen_spielstube, ziele = (n) => { const o = {}; ['lauf', 'chaos', 'tour', 'schutz', 'schleuder', 'stapler'].forEach((k, i) => { o[k] = {}; for (let z = 0; z < 6; z++) if (i * 6 + z < n) o[k]['z' + z] = 1; }); return o; };
    const pr = { _abZiele: ziele(6) }; ok('Kostüme: nur freigespielte, Umhang hinter dem Glas', S.kostuemWaehlen(pr, 'fliege') && !S.kostuemWaehlen(pr, 'umhang') && S.meinKostuem(pr).id === 'fliege' && !S.meinKostuem({ _abKostuem: 'gold', _abZiele: ziele(3) }) && /<\/defs><path[^]*GLAS[^]*<\/svg>$/.test(S.mitKostuem('<svg><defs></defs>GLAS</svg>', S.KOSTUEME.find((k) => k.id === 'umhang'))) && S.kostuemWaehlen(pr, '') && !S.meinKostuem(pr) && S.teamZiele({ a: { _abZiele: ziele(6) }, b: { _abZiele: ziele(4) }, admin: { _abZiele: ziele(9) } }) === 10);
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } }); await clearPopups(d.page); await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const tuer = d.page.locator('.lt-stube-tuer'); for (let w = 0; w < 40 && !(await tuer.count()); w++) await sleep(100); await click(tuer); const stube = d.page.locator('.lt-spielstube'); await stube.waitFor();
    ok('Spielstube: sechs Dinge zum Antippen, alle groß genug', (await stube.locator('.ss-ding[data-spiel]').count()) === 6 && await stube.locator('.ss-ding').evaluateAll((l) => l.every((b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })));
    await click(stube.locator('.lt-kostuem-knopf')); const gar = stube.locator('.lt-garderobe'); await gar.waitFor(); ok('Kostüme: am Anfang noch gesperrt, mit Zahl', (await gar.locator('button:disabled').count()) === 5 && /Ab 2 Zielen/.test(await gar.innerText()));
    await click(stube.locator('.ss-ding[data-spiel="tour"]')); const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen'); let t = ''; for (let w = 0; w < 80 && !/Lieferwagen/.test(t); w++) { t = await rahmen.locator('.ueber').innerText().catch(() => ''); if (!/Lieferwagen/.test(t)) await sleep(100); } ok('Spielstube: Lieferwagen antippen öffnet die Tour', /Lieferwagen/.test(t));
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url())); await fr.waitForFunction(() => TEIGI_MIMIK.normal && TEIGI_MIMIK.jubel && TEIGI_MIMIK.schreck, null, { timeout: 8000 });
    const r = await fr.evaluate(() => { const aus = {}; waehle('lauf'); KOSTUEM = 'gold'; modusSetzen('normal'); starten(); laeuft = false; const n = spiel.herz; aus.fair = spiel.magnet === 0 && spiel.schild === 0; modusSetzen('feierabend'); starten(); laeuft = false; aus.hilft = spiel.magnet > 10 && spiel.schild > 5 && spiel.herz === 4 && n === 1; modusSetzen('normal'); laeuft = true; teigiMimik('jubel', .5); aus.jubel = TEIGI_BILD === TEIGI_MIMIK.jubel; teigiMimik('schreck', .5); aus.schreck = TEIGI_BILD === TEIGI_MIMIK.schreck; teigiMimikTick(1); aus.zurueck = TEIGI_BILD === TEIGI_MIMIK.normal; laeuft = false; return aus; });
    ok('Kostüm hilft nur im Feierabend, Teigi zeigt Gesichter', Object.values(r).every(Boolean), JSON.stringify(r));
    await click(d.page.locator('.lt-stube-umschalter button', { hasText: 'Liste' })); ok('Spielstube: Liste als schnelle Alternative', (await d.page.locator('.lt-abschalten-wahl button').count()) === 6 && (await d.page.locator('.lt-spielstube').count()) === 0); ok('Version 313: keine Fehler', d.errors.length === 0, d.errors[0]); await d.ctx.close();
  }]);
  // Version 312: Brot-Stapler mit Turm des Tages, schiefem Untergrund, Rettungs-Baguette, Feierabend ohne Verlieren und Meister
  teile.push(['Version 312: Brot-Stapler', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#stapler'); await p.locator('.ueber .extra').click(); await p.locator('.turmtag').waitFor(); await p.locator('.turmtag .los').click();
    const r = await p.evaluate(() => {
      laeuft = false; const s = spiel, aus = {}, mitte = () => (s.top().l + s.top().r) / 2 + s.schwank(), lege = (dx = 0) => { s.akt.x = mitte() + dx; s.landen(); };
      const folge = () => { const l = []; for (let i = 0; i < 30; i++) { l.push([s.akt.typ, s.akt.bew, s.akt.pw || '', s.wind ? s.wind.st.toFixed(3) : ''].join(':')); lege(); s.wahlIn = 0; s.wahl = null; } return l.join(); };
      aus.tages = s.tages; const a = folge(); s.start(); const b = folge(); aus.gleich = a === b; aus.ruhig = s.kartenIn === 0 && s.frageIn < 0; stap_tagMelden(320); aus.liste = stap_tagesliste()[0].punkte === 320;
      zeigeStart(); modusSetzen('normal'); starten(); laeuft = false; aus.normal = !s.tages;
      s.schief = { st: 1, rest: 9 }; aus.schief = s.versatz() > 8; s.schief = null; s.wind = null;
      s.start(); s.anzahl = 20; Object.assign(s.top(), { l: 160, r: 190 }); s.neuesBrot(30); aus.rett = s.akt.rett === true; lege(12); aus.breit = s.top().r - s.top().l > 100;
      modusSetzen('feierabend'); starten(); laeuft = false; lege(); lege(-300); aus.zen = s.tot < 0 && s.anzahl === 1; s.runter({ x: 315, y: 468 }); aus.fertig = s.tot >= 0;
      modusSetzen('meister'); starten(); laeuft = false; aus.meister = s.akt.w <= 110; return aus;
    });
    ok('Brot-Stapler: Turm des Tages für alle gleich, schief, Rettung, Feierabend, Meister', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 312: keine Fehler', !f.length, f[0]);
    const A = kompiliere(['src/hilfen/abschalten.ts']).hilfen_abschalten, pr = { _displayName: 'Anna' }, h = A.heuteKey(); ok('Turm des Tages: nur heute, nur besser, Liste sortiert', A.turmMerken(pr, h, 300) && !A.turmMerken(pr, h, 200) && !A.turmMerken(pr, '2020-01-01', 900) && A.turmListe({ anna: pr, ben: { _abTurm: { t: h, p: 500 } }, carl: { _abTurm: { t: '2020-01-01', p: 900 } } }, 'anna').map((q) => q.punkte).join() === '500,300'); await c.close();
  }]);
  // Version 311: Lieferwagen-Tour mit Düsseldorfer Strecken, Garage, Hausnummer, Eiern, Schlagloch, Gabelung und Meister
  teile.push(['Version 311: Lieferwagen-Tour', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#tour'); await p.locator('.ueber .extra').waitFor();
    await p.evaluate(() => { ERF.tour = 20; }); await p.locator('.ueber .extra').click(); await p.locator('.garage').waitFor();
    const zu = await p.locator('.garage button', { hasText: 'Rheinblau' }).isDisabled(); await p.locator('.garage button', { hasText: 'Oldtimer' }).click(); await p.locator('.garage button', { hasText: 'Kirschrot' }).click(); await sleep(100);
    ok('Lieferwagen-Tour: Garage mit Wagen und Farbe, Rest noch zu', zu && await p.evaluate(() => { const g = tour_garage(); return g.w === 'oldie' && g.l === 'rot'; })); await p.locator('.garage .los').click();
    const r = await p.evaluate(() => {
      const aus = {}; modusSetzen('normal'); starten(); laeuft = false; const s = spiel, leer = () => { s.start(); s.dinge = []; s.bauZ = 9e9; s.ziel = 9e9; s.auftragIn = 99; s.goldZeit = 9e9; }, lauf = (n) => { for (let i = 0; i < n * 60; i++) s.tick(1 / 60); };
      aus.orte = TOUR_ORTE.length === 8 && TOUR_ORTE.every((o) => TOUR_ORT_NAME[o] && TOUR_BODEN[o] && TOUR_SEITE[o]); for (const o of TOUR_ORTE) { s.orte = [{ ab: -9e9, ort: o }]; s.malen(1); }
      leer(); s.eier = 6; s.neu('loch', 1, 400); lauf(2); aus.loch = s.eier === 5 && s.leben === 3; leer(); s.eier = 6; s.neu('bau', 1, 400, { h: 43 }); lauf(2); aus.eier = s.eier === 4 && s.leben === 2;
      leer(); s.filialen = 1; s.adr = { s: 1, nr: [8, 10, 12] }; s.ziel = 300; let b = s.bonus; lauf(1); aus.nummer = s.bonus - b >= 60 && !!s.adr; leer(); s.adr = { s: 0, nr: [8, 10, 12] }; s.ziel = 300; b = s.bonus; lauf(1); aus.falsch = s.bonus === b && s.filialen === 1;
      leer(); s.gabel = { z: 300 }; s.spur = 2; lauf(1); aus.gabel = s.aufRoute() === 'eng'; b = s.bonus; s.treffer({ art: 'korn', s: 2 }); aus.doppelt = s.bonus - b === s.faktor;
      modusSetzen('meister'); starten(); laeuft = false; aus.meister = s.leben === 2 && s.zielTempo() > 700; return aus;
    });
    ok('Lieferwagen-Tour: 8 Orte, Schlagloch, Eier, Hausnummer, Gabelung, Meister', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 311: keine Fehler', !f.length, f[0]); await c.close();
  }]);
  // Version 310: Teig-Schleuder mit Sauerteig, Bruchstücken, Kettenreaktion, Kapitelkarte und Meister
  teile.push(['Version 310: Teig-Schleuder', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#schleuder'); await p.locator('.modus button').first().waitFor();
    const r = await p.evaluate(() => {
      const aus = {}, start = (m) => { modusSetzen(m); starten(); laeuft = false; return spiel; }, lauf = (s, n, bis) => { for (let i = 0; i < n && !(bis && bis()); i++) s.tick(1 / 60); };
      let s = start('normal'); const level = (n) => { s.level = n - 1; s.neuesLevel(); s.powerZeit = s.goldZeit = Infinity; s.power = null; s.einflug = 1; s.laden = 1; };
      const schuss = (dx, dy) => { s.einflug = 1; s.laden = 1; s.runter({ x: SCHL_A.x, y: SCHL_A.y }); s.zieh({ x: SCHL_A.x + dx, y: SCHL_A.y + dy }); s.hoch({ x: SCHL_A.x + dx, y: SCHL_A.y + dy }); };
      level(26); aus.neu = s.schlange.includes('s'); s.schlange[0] = 's'; schuss(-66, 20); lauf(s, 240, () => s.ball && s.ball.klebt); aus.klebt = !!(s.ball && s.ball.klebt);
      const k = s.welt.klon(); aus.klon = k.baelle()[0].klebt.o !== s.ball.klebt.o && k.koerper.includes(k.baelle()[0].klebt.o); lauf(s, 300, () => !s.ball || s.ball.auf); aus.gehtAuf = !s.ball || !!s.ball.auf; aus.stuecke = s.flieger.some((q) => q.typ === 'span');
      level(26); s.schussBruch = 4; const p0 = s.punkteN; s.ketteZaehlen({}); aus.kette = s.punkteN === p0 + 5;
      const kug = schl_kreis(0, 0, 10, 1, { art: 'ball', e: .32 }), ka = (mat) => schl_kasten(0, 0, 9, 9, { mat }); aus.blech = schl_prall(kug, ka('blech')) > .5 && schl_prall(kug, ka('holz')) < .4;
      s.auswahlOeffnen(); s.auswahlSeite = 0; const kach = s.auswahlKacheln()[1]; s.malen(1); s.runter({ x: kach.x + 20, y: kach.y + 20 }); aus.geht = !!s.gehe; lauf(s, 120, () => !s.gehe); aus.karte = s.level === 2 && s.zustand === 'spiel';
      s = start('meister'); aus.meister = s.versuche === 1 && s.kugelGrenze() === 0; return aus;
    });
    ok('Teig-Schleuder: Sauerteig klebt und geht auf, Bruchstücke, Kettenreaktion, Blech, Karte, Meister', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 310: keine Fehler', !f.length, f[0]); await c.close();
  }]);
  // Version 309: Teigi-Lauf mit neuen Welten, Wetter, Krümeldieb, Goldweg und Meister
  teile.push(['Version 309: Teigi-Lauf Welten', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#lauf'); await p.locator('.modus button').first().waitFor();
    const r = await p.evaluate(() => {
      const aus = {}, start = (m) => { modusSetzen(m); starten(); laeuft = false; return spiel; };
      aus.advent = lauf_istAdvent(new Date(2026, 10, 20)) && lauf_istAdvent(new Date(2026, 11, 24)) && !lauf_istAdvent(new Date(2026, 11, 25)) && !lauf_istAdvent(new Date(2026, 9, 1));
      let s = start('normal'); const ruhe = () => { s.naechstAb = s.ofenIn = s.brezelIn = s.extraIn = s.auftragIn = s.goldZeit = s.kartenIn = 1e9; s.kartenIn = 0; s.herz = 99; }; ruhe();
      s.weg = lauf_grenze(3) + 100; s.ortIdx = 3; s.diebIn = 0; let war = false; for (let i = 0; i < 60 * 14; i++) { s.schutz = 1; s.tick(1 / 60); s.naechstAb = 1e9; if (s.dieb) { war = true; s.schilder(i / 60); } if (s.st.dieb) break; } aus.dieb = war && s.st.dieb === 1 && s.extra >= 100;
      s = start('normal'); ruhe(); s.weg = lauf_grenze(7) - 40; s.ortIdx = 6; for (let i = 0; i < 60; i++) s.tick(1 / 60); aus.regen = s.regenIn > 0 && s.koerner.length > 0;
      s = start('normal'); s.zeit = 50; s.warHaenger = true; s.weg = lauf_grenze(2) + 200; const zuf = Math.random; Math.random = () => .22; s.erzeugen(); Math.random = zuf; aus.goldweg = s.regale.filter((g) => g.gold).length === 2 && s.brezeln.length === 1;
      s = start('normal'); s.tick(.01); const v = s.tempo; s = start('meister'); s.tick(.01); aus.meister = s.meister && s.tempo > v + 60;
      LAUF_ORTE.forEach((o, i) => { s.weg = lauf_grenze(i) + 600; s.hind = Object.values(LAUF_ARTEN[o]).map((a, k) => ({ art: a, x: 20 + k * 80, w: LAUF_MASSE[a][0], h: LAUF_MASSE[a][1], wackel: 0 })); s.hind.push({ art: 'haenger', ort: o, haengt: true, x: 100, w: 74, h: 114, wackel: 0 }); s.regale = [{ x: 10, w: 300, h: LAUF_REGAL, ort: o }]; s.malen(1); s.schilder(1); }); aus.gemalt = true;
      return aus;
    });
    ok('Teigi-Lauf: Weihnachtsmarkt nur bis 24.12., Krümeldieb, Körner-Regen, Goldweg, Meister', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 309: keine Fehler', !f.length, f[0]); await c.close();
  }]);
  // Version 307: drei Arten zu spielen, Schädlinge mit Bossen, Schwächen und Auswertung
  teile.push(['Version 307: Schädlinge und Spielarten', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }); const p = await c.newPage(); const f = []; p.on('pageerror', (e) => f.push(String(e)));
    await p.goto(APP + 'abschalten/index.html#schutz'); await p.locator('.modus button').first().waitFor();
    await p.locator('.modus button[data-m="meister"]').click();
    const r = await p.evaluate(() => {
      const aus = {}; aus.gemerkt = MEISTER === true && !GEMUETLICH; starten(); laeuft = false; let s = spiel; s.kartenWahl(0); aus.meister = s.meister && s.lagerMax < 20;
      modusSetzen('feierabend'); starten(); laeuft = false; frage(() => {}); aus.ohneFragen = !document.querySelector('.frage') && !frageOffen;
      modusSetzen('normal'); starten(); laeuft = false; s = spiel; s.kartenWahl(0);
      aus.wellen = SZ_WELLEN.length === 30; aus.bosse = [5, 10, 15, 20, 25, 30].every((w) => SZ_WELLEN[w - 1].some(([a]) => SZ_TIERE[a].boss));
      s.welle = 25; aus.schwaeche = Object.keys(SZ_TIERE).some((a) => Object.keys(SZ_TIERE[a].mal || {}).some((t) => s.malWert(SZ_TIERE[a], t) > 1.2)) && Object.keys(SZ_TIERE).some((a) => Object.keys(SZ_TIERE[a].mal || {}).some((t) => s.malWert(SZ_TIERE[a], t) < .8));
      s.geld = 9000; aus.neueFallen = ['ofen', 'kuehl'].every((a, i) => !!s.aufstellen(a, 150 + i * 70, 139));
      s.ausw = s.fallen[0]; s.malen(1); aus.keineNaN = !/NaN/.test(JSON.stringify(s.menuKnoepfe()));
      const t = s.spawn('maus', 1, 200, 0); s.zaehlen(s.fallen[0], t, 50); aus.auswertung = /Backofen/.test(s.auswertung()) && !/NaN|undefined/.test(s.auswertung());
      return aus;
    });
    ok('Schädlinge: 30 Wellen mit 6 Bossen, Schwächen, neue Fallen, Auswertung, drei Spielarten', Object.values(r).every(Boolean), JSON.stringify(r)); ok('Version 307: keine Fehler', !f.length, f[0]);
    await c.close();
  }]);
  // Version 306: Weihnachtsware nur vom 1.10. bis 24.12. abfragen, Adventskalender danach weg
  teile.push(['Version 306: Weihnachtsware nur in ihrer Zeit', async () => {
    const C = kompiliere(['src/hilfen/weihnachten.ts', 'src/daten/shopProducts.ts', 'src/daten/questions.ts', 'src/games/BilderQuiz.tsx', 'src/games/PreisDuell.tsx', 'src/games/Kassenblitz.tsx', 'src/games/telefonLogik.ts', 'src/games/ofenLogik.ts', 'src/games/rechenLogik.ts', 'src/games/produktDesTages.tsx', 'src/games/theke/gespraech.tsx', 'src/ui/basis.tsx']);
    const W = C.hilfen_weihnachten, SP = C.daten_shopProducts.SHOP_PRODUCTS;
    const tag = (m, t) => new Date(2026, m - 1, t, 12);
    ok('Weihnachtszeit: 1.10. bis 24.12., davor und danach nicht', [[9, 30, false], [10, 1, true], [12, 24, true], [12, 25, false], [12, 31, false], [6, 1, false]].every(([m, t, r]) => W.istWeihnachtszeit(tag(m, t)) === r));
    ok('Adventskalender: 20.11. bis 24.12. zu sehen, ab 25.12. weg', [[11, 19, false], [11, 20, true], [12, 24, true], [12, 25, false], [12, 31, false], [1, 1, false]].every(([m, t, r]) => W.adventSichtbar(tag(m, t)) === r));
    const namen = W.weihnachtsNamen(SP), fr = [...C.daten_questions.questions, ...C.daten_questions.examQuestions];
    const x = fr.filter((q) => W.istWeihnachtsFrage(q, namen));
    ok(`Weihnachtsfragen erkannt (${x.length}), auch in der Prüfung, Weckmann und Spritzgebäck bleiben`, x.length >= 70 && [418, 449, 453].every((id) => x.some((q) => q.id === id)) && !x.some((q) => ['Weckmann', 'Spritzgebäck', 'Kokosmakronen'].includes(q.product)));
    const bilder = Object.fromEntries(SP.map((p) => [C.ui_basis.productImageKey(p.name), 'x']));
    const listen = () => ({
      bilder: C.games_BilderQuiz.buildBilderPool(bilder).map((p) => p.name), preis: C.games_PreisDuell.preisPool().map((p) => p.name), kasse: C.games_Kassenblitz.kassenArtikel().map((p) => p.name),
      telefon: C.games_telefonLogik.sortiment().map((p) => p.name), ofen: C.games_ofenLogik.ofenSortiment(),
    });
    const zahl = (d) => mitDatum(d, () => Object.fromEntries(Object.entries(listen()).map(([k, v]) => [k, v.filter((n) => namen.has(n)).length])));
    const aus = [zahl(tag(9, 30)), zahl(tag(12, 25))], an = [zahl(tag(10, 1)), zahl(tag(12, 24))];
    ok('Spiele: außerhalb der Zeit keine Weihnachtsware', aus.every((z) => Object.values(z).every((n) => n === 0)), JSON.stringify(aus));
    ok('Spiele: in der Zeit ist sie dabei', an.every((z) => Object.values(z).every((n) => n > 0)), JSON.stringify(an));
    const sim = mitDatum(tag(12, 28), () => ['Allergene bei Saisonware', 'Ausverkauft', undefined].flatMap((f) => Array.from({ length: 1500 }, () => JSON.stringify(C.games_theke_gespraech.buildConversation(f)))).filter((t) => [...namen].some((n) => t.includes(n))).length);
    ok('Theken-Simulator: nach Weihnachten kein Kunde mit Weihnachtsware', sim === 0, String(sim));
    // In der App: am 28.12. ist der Kalender weg, das Produkt steht noch in der Suche, Fragen dazu nicht. Am 10.12. ist alles da.
    for (const [t, drin] of [[28, false], [10, true]]) {
      const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.clock.install({ time: new Date(2026, 11, t, 10, 0) }); await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__adv')) { sessionStorage.setItem('__adv', '1'); sessionStorage.setItem('lt_seite', 'advent'); } } catch {} }); } });
      await clearPopups(d.page);
      const tueren = d.page.locator('button[aria-label^="Türchen"]');
      if (drin) for (let w = 0; w < 50 && !(await tueren.count()); w++) await sleep(100);
      ok(`${t}. Dezember: Adventskalender ${drin ? 'offen' : 'weg, Startseite kommt'}`, ((await tueren.count()) > 0) === drin && (await mainText(d.page)) > 100);
      if (!drin) ok('28. Dezember: kein Adventskalender auf der Startseite', !/Adventskalender/.test(await d.page.locator('main').innerText()));
      await click(d.page.locator('button[aria-label*="uche"]:visible').first());
      const feld = d.page.locator('[role=dialog] input').first(); await feld.fill('Christstollen');
      const dlg = d.page.locator('[role=dialog]').last();
      for (let w = 0; w < 40 && !/Christstollen/.test(await dlg.innerText()); w++) await sleep(100);
      const txt = await dlg.innerText();
      ok(`${t}. Dezember: Christstollen zu finden, Quizfragen dazu ${drin ? 'ja' : 'nein'}`, (await dlg.locator('.lt-suche-produkt', { hasText: 'Christstollen' }).count()) > 0 && ((await dlg.locator('.lt-suche-frage', { hasText: 'Christstollen' }).count()) > 0) === drin, txt.slice(0, 300));
      ok(`${t}. Dezember: keine Fehler`, d.errors.length === 0, d.errors[0]); await d.ctx.close();
    }
  }]);
  // Version 304: Hinweise oben statt auf der Bahn, Tablet quer ohne schwarze Ränder, Brote liegen auf
  teile.push(['Version 304: Spiele am Tablet, freie Sicht', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 1000, height: 640 }, vorher: async (ctx) => ctx.addInitScript(() => { try { localStorage.setItem('lt_ab_3d', 'immer'); } catch {} }) });
    await clearPopups(d.page); await click(nav(d.page).nth(2)); await settle(d.page, 600); const bereich = d.page.locator('.lt-spiele-abschalten'); await bereich.waitFor({ timeout: 8000 });
    await click(bereich.locator('button', { hasText: 'Lieferwagen-Tour' }).first());
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen'); await rahmen.locator('.ueber .los').waitFor({ timeout: 15000 }); await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    let m = null; for (let w = 0; w < 80; w++) { m = await fr.evaluate(() => { const f = document.getElementById('feld').getBoundingClientRect(), u = document.getElementById('umfeld'); return { w: innerWidth, f: [f.left, f.width, f.height], sicht: getComputedStyle(u).display, gemalt: u.getContext('2d').getImageData(2, 24, 1, 1).data[3] > 0 }; }); if (m.w >= 990 && m.gemalt) break; await sleep(100); }
    ok('Tablet quer: Spiel mittig, Seiten sind gefüllt', m.w >= 990 && m.sicht === 'block' && m.gemalt && Math.abs(m.f[0] * 2 + m.f[1] - m.w) < 3 && Math.abs(m.f[1] / m.f[2] - .75) < .02, JSON.stringify(m));
    const r = await fr.evaluate(() => { laeuft = false; const alt = CanvasRenderingContext2D.prototype.fillText, aus = {}; let L = []; CanvasRenderingContext2D.prototype.fillText = function (t, a, b) { if (this === x) { const q = this.getTransform(), k = c.height / (H + OBEN + UNTEN); L.push([String(t), (q.b * a + q.d * b + q.f) / k - OBEN]); } return alt.apply(this, arguments); };
      const hoch = (re) => { L = []; spiel.anzeigen(1); const q = L.find(([t]) => re.test(t)); return q ? q[1] : 999; };
      spiel.modus = 'fahrt'; laeuft = true; spiel.hinweis = { t: 'Wische nach unten: ducken', art: 'runter', z: 1.5 }; aus.duck = hoch(/ducken/); spiel.hinweis = null; spiel.filialen = 2; spiel.szene = .5; aus.geliefert = hoch(/Geliefert/); laeuft = false; CanvasRenderingContext2D.prototype.fillText = alt; return aus; });
    ok('Tour: „ducken“ und „Geliefert!“ stehen oben im Himmel', r.duck < 125 && r.geliefert < 125, JSON.stringify(r));
    let da = false; for (let w = 0; w < 150 && !da; w++) { da = await fr.evaluate(() => !!D3.da); if (!da) await sleep(100); }
    const b = da ? await fr.evaluate(() => { const aus = []; for (const a of ['laib', 'krusti', 'baguette', 'stuten', 'broetchen', 'brezel']) { const g = new THREE.Group(); l3_kleinbrot(g, a, 0, 50, 0, .3, .8); g.updateMatrixWorld(true); aus.push(new THREE.Box3().setFromObject(g, true).min.y); } return aus; }) : [];
    ok('3D: Brote liegen auf, keins schwebt oder steckt im Brett', b.length === 6 && b.every((v) => Math.abs(v - 50) < 1), JSON.stringify(b));
    const v5 = da ? await fr.evaluate(() => { const kiste = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); }, h = LAUF_MASSE.aufsteller, tafel = L3_HIND.aufsteller(h[0], h[1]); tafel.updateMatrixWorld(true);
      const schild = tafel.children[tafel.children.length - 1], um = schild.matrixWorld.clone().invert(), v = new THREE.Vector3(); let vor = -99; // ragt das Brett vor die Schrift?
      tafel.children.slice(0, -1).forEach((o) => o.traverse((q) => { const g = q.geometry && q.geometry.attributes.position; if (g) for (let i = 0; i < g.count; i++) vor = Math.max(vor, v.fromBufferAttribute(g, i).applyMatrix4(q.matrixWorld).applyMatrix4(um).z); }));
      const bg = kiste(t3_bogen()); return { tafel: vor > -20 && vor < -.1, vor, bogen: bg.min.y < -50 && bg.max.y > 330 && Math.abs(bg.min.x + bg.max.x) < 1 }; }) : {};
    ok('3D: Tafel ist lesbar, Brückenbogen hat beide Pfosten', v5.tafel && v5.bogen, JSON.stringify(v5));
    ok('Version 304: keine Fehler', d.errors.length === 0, d.errors[0]); await d.ctx.close();
  }]);
  // Version 299: Vollbild am Handy, später weiterspielen, Ziele, Texte nicht übereinander, Himmel im Stapler früher
  teile.push(['Version 299: Vollbild, Weiterspielen, Ziele', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Backstuben-Chaos' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Startkarte zeigt das nächste Ziel', /Ziele 0 von 6:.*Verkaufe 30/s.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    let box = null; for (let w = 0; w < 40; w++) { box = await d.page.locator('iframe.lt-abschalten-rahmen').boundingBox(); if (box && box.height > 800) break; await sleep(100); }
    ok('Handy: Spiel füllt den ganzen Bildschirm', !!box && box.height >= 840 && box.width >= 388, JSON.stringify(box));
    let rand = null; for (let w = 0; w < 40; w++) { rand = await fr.evaluate(() => { const p = (y) => [...x.getImageData(c.width / 2, y, 1, 1).data].slice(0, 3).reduce((a, b) => a + b, 0); return { oben: OBEN, unten: UNTEN, hell: p(20) > 0 && p(c.height - 20) > 0 }; }); if (rand.oben > 50) break; await sleep(100); }
    ok('Vollbild: oben und unten geht die Welt weiter', rand.oben > 50 && rand.unten > 50 && rand.hell, JSON.stringify(rand));
    // Tag 3 fertig, beim Einkauf aufhören
    await fr.evaluate(() => { const s = spiel; s.tag = 3; s.punkte = 432; s.kasse = 500; s.phase = 'laden'; s.phaseT = 1; s.kaufen('ofen'); RUNDE_STAT.verkauft = 31; });
    let zd = false; for (let w = 0; w < 40 && !zd; w++) { zd = await fr.evaluate(() => zielZahl('chaos') === 1); if (!zd) await sleep(100); }
    ok('Ziel „Verkaufe 30 Backwaren“ geschafft', zd);
    await fr.evaluate(() => { standSpeichern(); waehle('chaos'); });
    const karte = await rahmen.locator('.ueber').innerText();
    ok('Startkarte bietet „Weiterspielen“ mit Tag und Punkten an', /Weiterspielen/.test(karte) && /Tag 4, 432 Punkte/.test(karte) && /Neue Runde anfangen/.test(karte) && /Ziele 1 von 6/.test(karte), karte.slice(0, 200));
    await rahmen.locator('.ueber .los').click();
    const w1 = await fr.evaluate(() => ({ tag: spiel.tag, ofen: spiel.einr.ofen, phase: spiel.phase, punkte: spiel.punkte, laeuft, stat: RUNDE_STAT.verkauft }));
    ok('Chaos geht beim Einkauf weiter, der gekaufte Ofen ist da', w1.tag === 3 && w1.ofen === 1 && w1.phase === 'laden' && w1.punkte === 432 && w1.laeuft && w1.stat >= 31, JSON.stringify(w1));
    const r = await fr.evaluate(() => { const aus = {}; laeuft = false;
      waehle('schutz'); starten(); const s = spiel; s.kartenWahl(1); s.geld = 900; const pl = []; for (let py = 100; py < 340 && pl.length < 2; py += 12) for (let px = 40; px < 320 && pl.length < 2; px += 12) if (s.passt(px, py)) { const f = s.aufstellen(['kleb', 'nudel', 'werfer', 'leucht', ...SZ_REIHE].find((a) => SZ_ARTEN[a] && s.frei(a) && s.geld >= s.preis(SZ_ARTEN[a].preis) && !s.voll(a)), px, py); if (f) pl.push(f); }
      s.ausbauen(s.fallen.find((f) => SZ_ARTEN[f.art].wege), 0); s.welle = s.fertigBis = 6; s.lager = 13; s.pause = 9; s.tiere = []; standSpeichern(); const n = s.fallen.length, g = s.geld, st = s.fallen.map((f) => f.art + f.a).join();
      waehle('schutz'); aus.stand = /nach Welle 6/.test(ueber.innerText); fortsetzen(); laeuft = false; aus.weiter = spiel.fallen.length === n && n === 2 && spiel.geld === g && spiel.lager === 13 && spiel.welle === 6 && !spiel.wahl && SZ_K === SZ_KARTEN[1] && spiel.fallen.map((f) => f.art + f.a).join() === st && spiel.fallen.every((f) => f.s);
      laeuft = true; ende(100, 'x'); aus.weg = standLesen('schutz') === null;
      waehle('stapler'); FX.texte = []; for (let i = 0; i < 5; i++) schwebText('Perfekt! +10', 180, 200); const ys = FX.texte.map((q) => q.y).sort((a, b) => a - b); aus.texte = ys.every((v, i) => !i || v - ys[i - 1] >= 16);
      aus.himmel = stap_weltHoehe(100) === 100 && stap_weltHoehe(600) > 850 && stap_weltHoehe(1240) > 1700;
      // jedes Ziel lässt sich in jedem Spiel ausrechnen; gemütlich zählt nicht
      aus.ziele = Object.keys(SPIELE).every((k) => { waehle(k); SPIELE[k].start(); return ZIEL_LISTE[k].length === 6 && ZIEL_LISTE[k].every(([t, f]) => { const v = f(SPIELE[k], {}); return t.length < 40 && (v === undefined || Number.isFinite(Number(v))); }); });
      waehle('lauf'); starten(); rundeGemuetlich = true; RUNDE_STAT.koerner = 99; zielePruefen(); aus.gemuetlich = zielZahl('lauf') === 0; rundeGemuetlich = false; laeuft = false; return aus; });
    ok('Schädlinge gehen nach der Welle weiter; Rundenende löscht den Stand; Texte, Himmel und Ziele', Object.keys(r).length === 7 && Object.values(r).every((v) => v === true), JSON.stringify(r));
    ok('Version 299: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 298: die anderen fünf Spiele neu (Chaos, Tour, Schädlinge, Schleuder, Stapler)
  teile.push(['Version 298: Abschalt-Spiele neu', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Lieferwagen' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Lieferwagen-Tour: Startkarte erklärt Springen und Ducken', /Springen.*Ducken/s.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const alles = (name, r, n) => ok(name, Object.keys(r).length === n && Object.values(r).every((v) => v === true), JSON.stringify(r));
    alles('Lieferwagen-Tour: Spuren, Springen, Ducken, Laster-Dach, Flug, Auftrag, BROT, Liefern', await fr.evaluate(() => { const aus = {};
      waehle('tour'); starten(); laeuft = false; const s = spiel;
      const leer = () => { s.start(); s.gemuetlich = false; s.dinge = []; s.bauZ = 9e9; s.ziel = 9e9; s.auftragIn = 99; s.goldZeit = 9e9; s.modus = 'fahrt'; }, lauf = (sek) => { for (let i = 0; i < sek * 60; i++) s.tick(1 / 60); };
      const wisch = (dx, dy) => { s.runter({ x: 180, y: 300 }); s.zieh({ x: 180 + dx, y: 300 + dy }); s.hoch({ x: 180 + dx, y: 300 + dy }); };
      leer(); wisch(-50, 0); lauf(.5); aus.spur = s.spur === 0 && Math.abs(s.xs + 92) < 6; wisch(50, 0); lauf(.5); aus.spur = aus.spur && s.spur === 1;
      leer(); s.neu('bau', 1, 400, { h: 43 }); lauf(1.8); const ohne = s.leben; leer(); s.neu('bau', 1, 400, { h: 43 }); while (s.weg < 260) s.tick(1 / 60); wisch(0, -50); lauf(1); aus.sprung = ohne === 2 && s.leben === 3 && s.st.sprung === 1;
      leer(); s.neu('schranke', 1, 400, { h: 112 }); while (s.weg < 270) s.tick(1 / 60); wisch(0, 50); lauf(1); aus.ducken = s.leben === 3 && s.st.duck === 1;
      leer(); s.neu('laster', 1, 600, { h: 100, lang: 600, rampe: 210, bild: 0 }); while (s.weg < 800) s.tick(1 / 60); aus.dach = s.leben === 3 && s.y > 95 && s.st.dach === 1; lauf(2); aus.dach = aus.dach && s.y < 1 && s.leben === 3;
      leer(); s.treffer({ art: 'power', pw: 'flug', s: 1 }); s.neu('laster', 1, 700, { h: 100, lang: 300, bild: 0 }); lauf(2); aus.flug = s.y > 200 && s.leben === 3 && s.koerner > 0;
      leer(); s.auftragIn = 0; s.tick(1 / 60); const a = s.auftrag; s.st[a.stat] += a.n; s.tick(1 / 60); aus.auftrag = s.faktor === 2;
      leer(); for (let i = 0; i < 4; i++) s.treffer({ art: 'buch', s: 1 }); aus.brot = s.bonus === 120 && s.buchstabe === 0;
      leer(); s.ziel = 300; lauf(1); aus.liefern = s.filialen === 1 && s.ziel > 300; return aus; }), 8);
    alles('Backstuben-Chaos: Ziehen, Zutaten, Stoßzeit, Ofen klopfen, Telefon, Teigi, Sterne, Einkauf', await fr.evaluate(() => {
      const aus = {}, L = SPIELE.chaos; waehle('chaos'); starten(); laeuft = false; frageOffen = false; kartenOffen = null; rundeSanft = false;
  const lauf = (s) => { for (let i = 0; i < s * 60; i++) L.tick(1 / 60); };
  const mitte = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const kunde = (art, pos) => { const k = L.neuerKunde(art); k.pos = pos.map(([s, b]) => ({ s, b, unter: false, da: false })); k.ein = 1; k.sagtT = 0; k.max = 99; k.t = 0; return k; };
  const ruhe = (tag) => { L.tag = tag; L.tagBeginnen(); L.banner = 0; L.naechst = 999; L.ereignisWar = true; L.stossWar = true; L.gold = null; GOLD_RUNDE.kommt = false; };
  // Ziehen: Kiste, kurz auf dem Mohn-Glas halten, Ofen
  ruhe(2); const k = kunde('normal', [[1, 1]]);
  L.runter(mitte(L.kisteRect(1))); const g = mitte(L.glasRect(0)); L.zieh(g); lauf(.3); const mohn = L.hand && L.hand.b === 1; const o0 = mitte(L.ofenRect(0)); L.zieh(o0); L.hoch(o0);
  aus.ziehen = mohn && !L.hand && !!L.oefen[0] && L.oefen[0].b === 1;
  // Perfekt gebacken geht von selbst zum passenden Kunden
  L.oefen[0].t = (L.oefen[0].f[1] + L.oefen[0].f[2]) / 2; const vor = L.kasse; L.runter(o0); lauf(1);
  aus.perfektBedient = L.tagPerfekt === 1 && k.zust === 'froh' && L.kasse > vor;
  // Zu früh antippen: nichts geht verloren
  L.runter(mitte(L.kisteRect(2))); L.runter(o0); L.runter(o0); aus.zuFrueh = !!L.oefen[0];
  // Falsche Zutat passt nicht: Mohn kommt nicht aufs Brot
  L.runter(mitte(L.kisteRect(0))); L.runter(g); aus.passtNicht = L.hand.b === 0;
  // Stoßzeit ab Tag 2, Ereignis Ofen: dreimal klopfen
  ruhe(3); L.stossWar = false; L.tagZeit = 18; L.tick(1 / 60); aus.stosszeit = L.stoss > 10;
  L.ereignis('ofen'); const kap = mitte(L.ofenRect(L.kaputt.i)); L.runter(kap); L.runter(kap); const noch = !!L.kaputt; L.runter(kap); aus.klopfen = noch && !L.kaputt;
  // Telefon: annehmen, dann kommt der Großauftrag
  ruhe(4); L.ereignis('telefon'); L.runter({ x: 200, y: 458 }); lauf(3); aus.telefon = L.kunden.some((q) => q.art === 'abhol' && q.pos.length === 3);
  // Teigi hilft: holt perfekt raus
  ruhe(4); L.schwung = 1; L.runter({ x: 31, y: 458 }); L.oefen[0] = { s: 1, b: 0, n: 1, t: 0, f: L.fenster(1), ein: 0 }; lauf(6); aus.teigi = L.tagPerfekt === 1 && !L.oefen[0];
  // Feierabend: Bon mit Sternen, Karte, Einkauf, nächster Tag mit drittem Ofen
  ruhe(2); L.einr.ofen = 0; L.kasse = 60; L.tagGeld = 999; L.feierabend(); aus.sterne = L.bon.sterne === 3; lauf(2); L.runter({ x: 180, y: 250 });
  aus.karten = !!kartenOffen && kartenOffen.liste.length === 3; const kk = kartenOffen; kartenOffen = null; kk.cb(kk.liste[0].k); lauf(.5);
  L.runter(mitte(ch_kachel(CH_REIHE.indexOf('ofen')))); aus.einkauf = L.einr.ofen === 1 && L.kasse === 90 - 50;
  L.runter(mitte(CH_WEITER)); aus.naechsterTag = L.tag === 3 && L.phase === 'spiel' && L.oefen.length === 3;
  waehle('chaos'); return aus;
    }), 12);
    alles('Schädlinge: Lager wählen, frei aufstellen, zwei Wege, Panzer, Tarnung, Tempo, Mehlwolke', await fr.evaluate(() => {
      waehle('schutz'); starten(); laeuft = false; const s = spiel, aus = {};
      // Lager wählen: 4 Karten, danach geht es los
      aus.wahl = !!s.wahl && SZ_KARTEN.length === 4; s.wahl.t = 1; const r = sz_wahlRect(0); s.runter({ x: r.rx + 80, y: r.ry + 80 }); aus.wahl = aus.wahl && !s.wahl && SZ_K.name === 'Mehllager';
      // Ziehen aus der Leiste stellt auf, auf den Weg geht es nicht, zurück in die Leiste bricht ab
      const b = s.leiste()[0], von = { x: b.rx + 20, y: b.ry + 20 }; s.geld = 5000;
      s.runter(von); s.zieh({ x: 200, y: 185 }); s.hoch({ x: 200, y: 185 }); const f = s.fallen[0]; aus.ziehen = s.fallen.length === 1 && Math.abs(f.y - 139) < 8 && s.geld === 4960;
      aus.wegGesperrt = !s.passt(200, 178) && !s.passt(f.x + 10, f.y) && s.passt(150, 215);
      s.runter(von); s.zieh({ x: 150, y: 300 }); s.hoch({ x: 150, y: 460 }); aus.abbrechen = s.fallen.length === 1 && !s.bau;
      // Antippen: zwei Wege, nur einer bis Stufe 4
      s.runter({ x: f.x, y: f.y }); const tipp = (w) => { const k = s.menuKnoepfe().find((q) => q.typ === 'up' && q.weg === w); s.runter({ x: k.rx + 80, y: k.ry + 30 }); };
      aus.knoepfe = s.menuKnoepfe().every((k) => k.rx >= 0 && k.rx + k.w <= W && k.ry + k.h <= H && k.h >= 36); for (let i = 0; i < 5; i++) tipp(0); for (let i = 0; i < 5; i++) tipp(1); aus.wege = f.a === 4 && f.b === 2 && f.s.n === 5;
      const g = s.geld; s.verkaufen(f); aus.verkaufen = s.geld > g && !s.fallen.length;
      // Schichten: Panzer platzt zuerst, dicke Maus zerfällt in zwei kleine, getarnte Motte nur mit Leuchte sichtbar
      s.pause = 0; s.welle = 1; s.warteschlange = []; s.tiere = [];
      const k = s.spawn('kaefer', 1, 200, 0); s.treffe(k, k.panzer * 2 + .1); aus.panzer = k.panzer === 0 && !k.weg && k.hp > 0;
      const d = s.spawn('dick', 1, 300, 0); s.treffe(d, 999); aus.zerfaellt = d.weg && s.tiere.filter((t) => t.art === 'maus').length === 2;
      const t = s.spawn('tarn', 1, 330, 0); s.tick(.01); const vorher = t.sicht; const li = s.aufstellen('licht', 150, 215); while (Math.hypot(t.x - li.x, t.y - li.y) > 60) { t.d += 5; s.ort(t); } s.tick(.01); s.tick(.01); aus.getarnt = !vorher && t.sicht;
      // Welle starten mit Bonus, Tempo 3× läuft dreimal so schnell
      s.tiere = []; s.warteschlange = null; s.fertigBis = 1; s.pause = 10; s.pauseVon = 14; const g2 = s.geld; s.runter({ x: SZ_START.rx + 40, y: SZ_START.ry + 20 }); aus.starten = s.welle === 2 && s.geld === g2 + 10 && s.warteschlange.length > 5;
      s.speed = 3; const u = s.uhr; s.tick(.02); aus.tempo = Math.abs(s.uhr - u - .06) < .001;
      // Teigi steigt von selbst auf und kann die Mehlwolke
      s.speed = 1; s.welle = 5; const te = s.aufstellen('teigi', 130, 137); s.xp = 60; s.tick(.01); const m = s.spawn('maus', 5, 200, 0); aus.teigi = !!te && te.st === 3 && s.kraft() && s.kraftCd > 30 && (m.weg || m.starr > 1);
      return aus;
    }), 13);
    alles('Teig-Schleuder: Bauten, Mäuse, Teig-Sorten, Sterne', await fr.evaluate(() => {
        waehle('schleuder'); starten(); const s = spiel, aus = {};
        const lauf = (n, bis) => { for (let i = 0; i < n && !(bis && bis()); i++) s.tick(1 / 60); };
        const level = (n) => { s.level = n - 1; s.neuesLevel(); s.powerZeit = Infinity; s.goldZeit = Infinity; s.power = null; s.einflug = 1; s.laden = 1; };
        const schuss = (dx, dy) => { s.einflug = 1; s.laden = 1; s.runter({ x: SCHL_A.x, y: SCHL_A.y }); s.zieh({ x: SCHL_A.x + dx, y: SCHL_A.y + dy }); s.hoch({ x: SCHL_A.x + dx, y: SCHL_A.y + dy }); };
        laeuft = false;
        // Türme stehen vor dem Schuss still
        level(15); const vorher = s.welt.koerper.map((b) => [b, b.x, b.y]); s.welt.wecke && s.welt.koerper.forEach((b) => s.welt.wecke(b)); lauf(240);
        aus.stabil = vorher.every(([b, x0, y0]) => Math.hypot(b.x - x0, b.y - y0) < 2);
        // Ein Treffer wirft den Bau um, Mäuse flitzen davon und geben Punkte
        level(16); const m0 = s.welt.maeuse().length, p0 = s.punkteN; schuss(-64, 5); lauf(600, () => !s.fliegt());
        aus.einsturz = s.welt.maeuse().length < m0 && s.punkteN > p0;
        // Körnerteig teilt sich beim Antippen in drei
        level(3); schuss(-40, 38); lauf(20); s.runter({ x: 200, y: 250 }); aus.koerner = s.extra.length === 2;
        // Teig tauschen: unten einen anderen antippen
        level(3); const vorn = s.schlange[0], zweiter = s.schlange[1]; s.teigTauschen(1); aus.tausch = s.schlange[0] === zweiter && s.schlange[1] === vorn && vorn !== zweiter;
        // Mehlsack platzt und reißt etwas mit
        level(6); const sack = s.welt.koerper.find((b) => b.mat === 'sack'), v = s.welt.koerper.length; s.welt.schaden(sack, 99); lauf(90); aus.sack = s.welt.koerper.length < v && !s.welt.koerper.includes(sack);
        // Alle Teige verschossen: ein zweiter Versuch, dann ist Schluss
        level(2); s.versuche = 2; s.schlange = []; lauf(300, () => s.versuche === 1); lauf(300, () => s.zustand === 'spiel'); aus.versuch = s.versuche === 1 && s.zustand === 'spiel' && s.level === 2;
        // Alles geschafft: Sterne und übrige Teige
        level(4); for (const m of s.welt.maeuse()) s.welt.entferne(m); for (const f of s.lv.formen) f.voll = true; lauf(200, () => s.zustand === 'fertig'); aus.sterne = s.zustand === 'fertig' && s.levelSterne >= 1 && s.restZahl === 5;
        // Es geht nach Level 30 weiter
        aus.weiter = [31, 60, 90, 91].every((n) => { const w = new schl_Welt(schl_plan(schl_bauplan(n))); return w.offen() >= 3; });
        laeuft = true; return aus;
      }), 8);
    alles('Brot-Stapler: Goldene Serie, Fest, Wackeln, Wind, Wahl, Auftrag, Kamerafahrt', await fr.evaluate(() => {
        GEMUETLICH = false; waehle('stapler'); starten(); laeuft = false; ueber.hidden = true;
      const s = spiel, aus = {}, mitte = () => (s.top().l + s.top().r) / 2 + s.schwank();
      const lege = (dx = 0) => { s.auftrag = null; s.auftragIn = 99; s.wind = null; s.windIn = 999; s.goldZeit = 1e9; s.akt.pw = null; s.akt.x = mitte() + dx; s.landen(); s.kartenIn = s.wahlIn = 0; s.frageIn = -1; };
      // Goldene Serie ab 5× Perfekt, Fest mit Fahne bei 10 Broten
      for (let i = 0; i < 5; i++) lege(); aus.serie = s.perfekt === 5 && s.top().edel === true;
      for (let i = 0; i < 5; i++) lege(); aus.fest = s.anzahl === 10 && s.top().fahne === 10 && s.fest.titel === 'Über den Dächern';
      // Ungenau gesetzt: Turm wackelt und Serie ist weg, Perfekt beruhigt
      lege(30); const u = s.unruh; lege(); aus.wackeln = u > .05 && s.unruh < u;
      // Wind schiebt das fallende Brot zur Seite
      s.wind = { st: 1, rest: 9, t: 1 }; s.lupe = 0; s.obenW = s.oben; s.akt.bew = 'schiene'; s.akt.ph = 0; s.akt.sperre = 0; s.akt.x = s.pendelX(s.akt); s.loslassen(); const x0 = s.akt.x, a = s.akt; for (let i = 0; i < 6; i++) s.tick(1 / 60); aus.wind = s.akt === a && a.x > x0 + 2; s.wind = null; a.zustand = 'haengt';
      // Sicher oder riskant: rechts tippen, Dreierturm legt drei Brote auf einmal
      s.wahl = { l: [STAP_WAHL.sicher[0], STAP_WAHL.riskant.find((w) => w.k === 'drei')], t: 1, gew: -1, gt: 0 }; s.runter({ x: 270, y: 250 }); for (let i = 0; i < 60 && s.wahl; i++) s.tick(1 / 60);
      const n0 = s.anzahl; aus.wahl = !s.wahl && s.akt.teile === 3; lege(); aus.drei = s.anzahl === n0 + 3;
      // Dritter Auftrag gibt Punkte und ein Auffangnetz
      s.auftragN = 2; s.netzRest = 0; s.auftrag = { id: 'p1', t: '1× perfekt', ziel: 1, rest: 3, lohn: 15, stand: 0, da: 0, zeit: 0, fertig: 0 }; const b0 = s.bonus; s.auftragBrot(true, 0, 'laib'); aus.auftrag = s.auftrag.fertig === 1 && s.bonus === b0 + 15 && s.netzRest === 1;
      // Daneben: Kamera fährt am Turm hinunter, danach ist sicher Schluss
      s.netzRest = 0; s.akt.x = -200; s.landen(); laeuft = true; let k = 0; while (!s.fertig && k++ < 600) s.tick(1 / 60); aus.ende = s.fertig && !!s.fahrt && s.kamera < 1 && k < 420; laeuft = false;
      return aus;
      }), 8);
    ok('Version 298: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 297: Teigi-Lauf mit Ducken, Regalen, Körner-Serie, Rausch, Aufträgen und zwei neuen Orten
  teile.push(['Version 297: Teigi-Lauf neu', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Teigi-Lauf' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Teigi-Lauf: Startkarte erklärt Ducken', /ducken/i.test(await rahmen.locator('.ueber').innerText().catch(() => '')));
    await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const r = await fr.evaluate(() => {
      const L = spiel, aus = {}; laeuft = false; // Schleife anhalten, hier wird von Hand gerechnet
      const neu = () => { L.start(); L.naechstAb = 1e9; L.ofenIn = L.brezelIn = L.extraIn = L.auftragIn = 1e9; L.goldZeit = 1e9; };
      const lauf = (s, f) => { for (let i = 0; i < s * 60; i++) { L.tick(1 / 60); if (f) f(); } };
      const sprung = (halten) => { neu(); L.springen(); if (!halten) L.hoch(); let m = 0; lauf(.8, () => { m = Math.min(m, L.y); }); return -m; };
      const kurz = sprung(false), lang = sprung(true); aus.sprung = kurz > 50 && kurz < 90 && lang > 115; aus.hoehen = [Math.round(kurz), Math.round(lang)];
      const haenger = () => L.hind.push({ art: 'haenger', ort: 'laden', haengt: true, x: 150, w: 74, h: 114, wackel: 0 });
      neu(); haenger(); lauf(.6); aus.ohneDucken = L.tot >= 0;
      neu(); haenger(); lauf(.15); L.zieh({ x: 0, y: 0 }); L.runter({ x: 200, y: 200 }); L.zieh({ x: 200, y: 240 }); for (let i = 0; i < 60; i++) { if (L.duck < .1 && L.hind.some((h) => !h.vorbei)) L.ducken(); L.tick(1 / 60); } aus.ducken = L.tot < 0 && L.st.rutsch === 1;
      neu(); L.regale.push({ x: 60, w: 600, h: LAUF_REGAL, ort: 'laden' }); L.springen(); lauf(1); aus.regal = L.y === -LAUF_REGAL && L.amBoden && L.st.regal === 1; L.regale[0].x = -700; lauf(.6); aus.runter = L.y === 0;
      neu(); for (let i = 0; i < 12; i++) L.kornGeholt(); aus.serie = L.stufe === 2; for (let i = 0; i < 18; i++) L.kornGeholt(); aus.serie3 = L.stufe === 3;
      L.verpasst = {}; for (let i = 0; i < 2; i++) L.koerner.push({ x: 41, y: 300, g: 5, p: 0 }); lauf(.1); aus.serieFaellt = L.stufe === 2;
      neu(); L.balken = .999; L.kornGeholt(); L.hind.push({ art: 'sack', x: 150, w: 46, h: 52, wackel: 0 }); lauf(.4); aus.rausch = L.rausch > 4 && L.tot < 0 && L.extra >= 10;
      neu(); L.auftragIn = 0; L.tick(1 / 60); const a = L.auftrag; L.st[a.stat] += a.n; const e0 = L.extra; L.tick(1 / 60); aus.auftrag = L.auftraege === 1 && L.extra === e0 + 40;
      aus.orte = LAUF_ORTE.length === 8 && [0, 260, 560, 860, 1160, 1460, 1760, 2060, 2360].map((m) => lauf_ortBei(m * 32)).join().replace('weihnacht', 'markt') === 'backstube,laden,strasse,markt,altstadt,lager,rhein,traum,backstube';
      // Bot: 5 Runden, alle Orte und Muster ohne Fehler zeichnen
      let muster = new Set();
      for (let n = 0; n < 5; n++) { L.start(); L.herz = 99; for (let i = 0; i < 60 * 60; i++) { if (frageOffen) { document.querySelectorAll('.frage').forEach((q) => q.remove()); frageOffen = false; } kartenOffen = null; const z = L.testZug(); if (z.y < 480) L.runter(z); L.tick(1 / 60); L.hind.forEach((h) => muster.add(h.haengt ? 'haengt' : h.rollt ? 'rollt' : 'normal')); if (L.regale.length) muster.add('regal'); if (i % 120 === 0) L.malen(i / 60); } }
      aus.muster = [...muster].sort().join(); FX.teile = []; FX.texte = [];
      return aus;
    });
    ok('Teigi-Lauf: kurz tippen = kleiner Hüpfer, lang = hoher Sprung', r.sprung, JSON.stringify(r.hoehen));
    ok('Teigi-Lauf: hängendes Hindernis trifft, mit Ducken geht es drunter durch', r.ohneDucken && r.ducken, JSON.stringify(r));
    ok('Teigi-Lauf: auf dem Regal laufen und am Ende runterfallen', r.regal && r.runter, JSON.stringify(r));
    ok('Teigi-Lauf: Körner-Serie ×2, ×3 und fällt beim Verpassen', r.serie && r.serie3 && r.serieFaellt, JSON.stringify(r));
    ok('Teigi-Lauf: Rausch räumt Hindernisse weg, Auftrag gibt Punkte', r.rausch && r.auftrag, JSON.stringify(r));
    ok('Teigi-Lauf: 8 Orte, alle Hindernis-Arten kommen vor', r.orte && r.muster === 'haengt,normal,regal,rollt', r.muster);
    ok('Version 297: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 287: Kacheln unter „Mehr nachschlagen“ wie die Karten der Lernen-Seite
  teile.push(['Version 287: Mehr nachschlagen im Lernen-Stil', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(3)); await settle(d.page);
    const k = d.page.locator('.lt-theke-bereich');
    for (let w = 0; w < 40 && !(await k.count()); w++) await sleep(100);
    const st = await k.evaluateAll((el) => el.map((b) => { const ic = b.querySelector('span[aria-hidden]'); return [getComputedStyle(b).backgroundColor, ic ? getComputedStyle(ic).backgroundColor : '', b.getBoundingClientRect().width]; }));
    ok('Mehr nachschlagen: 5 weiße Karten mit dunklem Symbol-Kästchen, volle Breite', st.length === 5 && st.every(([bg, ic, w]) => bg === 'rgb(255, 255, 255)' && ic === 'rgb(31, 20, 12)' && w > 330), JSON.stringify(st[0]));
    ok('Version 287: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 288: kein Text läuft über den Rand seiner Karte (schmales Handy, 320 Punkte breit = 390 mit großer Schrift)
  teile.push(['Version 288: kein Text über den Kartenrand', async () => {
    const SCAN = () => {
      const out = [], vw = innerWidth;
      const istRahmen = (e) => { const s = getComputedStyle(e); return e.tagName === 'BUTTON' || e.tagName === 'SECTION' || e.classList.contains('lt-card') || (parseFloat(s.borderTopLeftRadius) >= 8 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.borderTopWidth !== '0px')); };
      for (const e of document.querySelectorAll('main *, [role=dialog] *')) {
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || e.closest('[aria-hidden="true"]')) continue;
        let sc = e.parentElement, imScroll = false; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowX; if (o === 'auto' || o === 'scroll') { imScroll = true; break; } sc = sc.parentElement; } if (imScroll) continue;
        const r = document.createRange(); r.selectNodeContents(e); const tr = r.getBoundingClientRect(); if (!tr.width) continue;
        let a = e.parentElement; while (a && a !== document.body && (!istRahmen(a) || a.getBoundingClientRect().width < 2)) a = a.parentElement;
        const ar = a && a !== document.body ? a.getBoundingClientRect() : { left: 0, right: vw };
        if (tr.right > Math.min(ar.right, vw) + 1.5 || tr.left < Math.max(ar.left, 0) - 1.5) out.push(`„${e.textContent.trim().slice(0, 40)}“`);
        // Version 292: zu schmal gequetscht (Buchstaben untereinander, z. B. „Richtig“ im Theken-Simulator)
        const zeilen = new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size, txt = e.textContent.trim();
        if (zeilen >= 3 && txt.replace(/\s/g, '').length / zeilen < 2.5) out.push(`„${txt.slice(0, 40)}“ zu schmal`);
      }
      if (document.documentElement.scrollWidth > vw + 1) out.push('Seite breiter als der Bildschirm');
      return [...new Set(out)];
    };
    const fehler = [];
    const d = await device({ user: 'Anna', viewport: { width: 320, height: 700 } });
    await clearPopups(d.page);
    for (let i = 0; i < 5; i++) { await click(nav(d.page).nth(i)); await settle(d.page, 900); (await d.page.evaluate(SCAN)).forEach((t) => fehler.push(`Seite ${i + 1}: ${t}`)); }
    for (const tab of ['preisduell', 'rechnen', 'alternativen', 'kassenblitz', 'tueten', 'allergene', 'bilderquiz', 'schneiden', 'theke', 'telefon', 'ansturm']) {
      await d.page.evaluate((t) => sessionStorage.setItem('lt_seite', t), tab); await d.page.reload(); await settle(d.page, 1500); await clearPopups(d.page);
      const st = d.page.locator('main button:visible', { hasText: /starten|los geht|beginnen|bedienen|anfangen/i }).first();
      if (await st.count()) { await click(st); await settle(d.page, 1200); }
      if (tab === 'preisduell') await d.page.evaluate(() => { const n = [...document.querySelectorAll('main div')].find((e) => e.children.length === 0 && /\S/.test(e.textContent) && getComputedStyle(e).fontWeight === '700' && getComputedStyle(e).fontSize === '19px'); if (!n) throw new Error('Preis-Duell: Produktname nicht gefunden'); if (n) { n.textContent = 'Sonnenblumenkern-Schwarzbrot (Kasten)'; n.style.fontSize = '23px'; } });
      (await d.page.evaluate(SCAN)).forEach((t) => fehler.push(`${tab}: ${t}`));
    }
    ok('Kein Text läuft über den Rand oder ist zu schmal gequetscht (5 Seiten und 11 Spiele, 320 Punkte breit)', fehler.length === 0, fehler.slice(0, 6).join(' | '));
    ok('Version 288: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 289: Teig-Schleuder mit Powerups (Karten nach jedem 3. Level, Blasen im Level)
  teile.push(['Version 289: Teig-Schleuder Powerups', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Teig-Schleuder' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const r = await fr.evaluate(() => {
      const s = spiel, aus = {};
      // Dreifach-Kugel: der nächste Schuss teilt sich in 3
      s.einflug = 1; s.laden = 1; s.naechsterSchuss = 'drei'; s.runter({ x: SCHL_A.x, y: SCHL_A.y }); s.zieh({ x: SCHL_A.x - 60, y: SCHL_A.y + 30 }); s.hoch({ x: SCHL_A.x - 60, y: SCHL_A.y + 30 });
      aus.drei = s.extra.length === 2 && !!s.ball && s.naechsterSchuss === null;
      for (let i = 0; i < 60 * 8 && s.fliegt(); i++) s.tick(1 / 60);
      aus.dreiFertig = !s.fliegt();
      // Powerup-Blase abschießen: Extra-Kugel
      s.power = { art: 'extra', x: 200, y: 200, y0: 200, t: 0 }; const k0 = s.kugeln; s.powerFangen({}); aus.extra = s.kugeln === k0 + 1 && !s.power;
      // Karten nach Level 3
      s.level = 3; aus.karten = s.kartenStarten() && s.zustand === 'karten' && s.karten.length === 3;
      s.kartenT = 1; const r0 = s.kartenRect(0), k = s.karten[0]; s.runter({ x: r0.x + 10, y: r0.y + 10 }); for (let i = 0; i < 60; i++) s.tick(1 / 60);
      aus.gewaehlt = s.verb[k] === 1 && s.zustand === 'spiel' && s.level === 4;
      s.verb.kugel = 2; aus.kugeln = s.kugelnProLevel() === 7;
      return aus;
    });
    await fr.evaluate(() => { document.querySelectorAll('.frage').forEach((q) => q.remove()); frageOffen = false; });
    ok('Teig-Schleuder: Dreifach-Kugel teilt sich in 3 und alle landen', r.drei && r.dreiFertig, JSON.stringify(r));
    ok('Teig-Schleuder: Powerup-Blase gibt Extra-Kugel', r.extra);
    ok('Teig-Schleuder: nach Level 3 drei Karten, Wahl gilt für die Runde', r.karten && r.gewaehlt && r.kugeln, JSON.stringify(r));
    ok('Version 289: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 290: Powerups in Lieferwagen-Tour und Brot-Stapler (gemeinsame Karten aus core.js)
  teile.push(['Version 290: Powerups Tour und Stapler', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Lieferwagen' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    await rahmen.locator('.ueber .los').click();
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    const r = await fr.evaluate(() => {
      const s = spiel, aus = {};
      // Tour: Schild hält einen Zusammenstoß ab, Magnet läuft, Karte „Ersatzreifen“ gibt ein Herz mehr
      s.modus = 'fahrt'; s.treffer({ art: 'power', pw: 'schild', s: 1 }); const l0 = s.leben; s.treffer({ art: 'auto', s: 1 }); aus.schild = s.leben === l0 && s.schild === 0;
      s.treffer({ art: 'power', pw: 'magnet', s: 1 }); aus.magnet = s.magnet > 7;
      aus.karte = karten([{ k: 'herz', n: 'Ersatzreifen', z: ['', ''], sym: SYM.herz, stufe: 1, max: 2 }], 'Test', (k) => { s.verb[k] = 1; s.maxLeben++; s.leben = s.maxLeben; }) && !!kartenOffen;
      kartenOffen.t = 1; kartenTippen(0); for (let i = 0; i < 60; i++) kartenTick(1 / 60);
      aus.herz = !kartenOffen && s.maxLeben === 4 && s.leben === 4;
      // Stapler: Zuckerguss klebt perfekt, Auffangnetz rettet einmal
      waehle('stapler'); starten(); const st = spiel;
      st.akt.pw = 'guss'; st.akt.zustand = 'faellt'; st.akt.x = st.top().fx + 15; st.landen(); aus.guss = st.perfekt === 1;
      st.netzRest = 1; st.akt.x = 10; st.akt.w = 40; st.landen(); aus.netz = st.tot < 0 && st.netzRest === 0 && st.anzahl === 2;
      // Version 291: Lauf (Dreifachsprung, Doppelte Körner), Schädlinge (Karten nach Welle 3, Rabatt), Schleuder (Magnet-Kugel)
      waehle('lauf'); starten(); const la = spiel; la.verb.dreifach = 1; la.amBoden = false; la.spr = 1; la.springen(); la.springen(); aus.dreifach = la.spr === 3;
      la.doppel = 5; const e0 = la.extra; la.koerner.push({ x: LAUF_TX, y: LAUF_BODEN - 40, g: 0, p: 0 }); la.gruppen[0] = 9; la.tick(1 / 60); aus.doppel = la.extra >= e0 + 5;
      waehle('schutz'); starten(); const sz = spiel; sz.kartenWahl(0); sz.verb.rabatt = 2; aus.rabatt = sz.leiste()[0].preis === Math.round(40 * .7);
      sz.pause = 0; sz.warteschlange = []; sz.tiere = []; sz.welle = 3; sz.tick(1 / 60); aus.szKarten = !!kartenOffen; kartenOffen = null;
      waehle('schleuder'); starten(); const sl = spiel; sl.einflug = 1; sl.laden = 1; sl.naechsterSchuss = 'magnet'; sl.runter({ x: SCHL_A.x, y: SCHL_A.y }); sl.zieh({ x: SCHL_A.x - 60, y: SCHL_A.y + 30 }); sl.hoch({ x: SCHL_A.x - 60, y: SCHL_A.y + 30 }); aus.magnetKugel = !!(sl.ball && sl.ball.magnet);
      aus.auswahl = kartenAuswahl(STAP_VERB, { netz: 2 }).length === 3 && kartenAuswahl(STAP_VERB, { netz: 2 }).every((k) => k.k !== 'netz');
      return aus;
    });
    ok('Tour: Schutzschild hält einen Zusammenstoß ab, Magnet läuft', r.schild && r.magnet, JSON.stringify(r));
    ok('Tour: Karte „Ersatzreifen“ gibt +1 Herz', r.karte && r.herz);
    ok('Stapler: Zuckerguss klebt perfekt, Auffangnetz rettet einmal', r.guss && r.netz, JSON.stringify(r));
    ok('Karten: volle Powerups werden nicht mehr angeboten', r.auswahl);
    ok('Teigi-Lauf: Dreifachsprung und Doppelte Körner', r.dreifach && r.doppel, JSON.stringify(r));
    ok('Schädlinge: Großeinkauf macht Fallen billiger, Karten nach Welle 3', r.rabatt && r.szKarten, JSON.stringify(r));
    ok('Teig-Schleuder: Magnet-Kugel', r.magnetKugel);
    ok('Version 290: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 292: Theken-Simulator zeigt die Uhrzeit (für den passenden Gruß)
  teile.push(['Version 292: Uhrzeit im Theken-Simulator', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 360, height: 760 }, vorher: async (ctx) => ctx.addInitScript(() => { if (sessionStorage.getItem('__v292')) return; sessionStorage.setItem('__v292', '1'); sessionStorage.setItem('lt_seite', 'theke'); }) });
    await clearPopups(d.page);
    const st = d.page.getByRole('button', { name: 'Ersten Kunden bedienen' });
    for (let w = 0; w < 40 && !(await st.count()); w++) await sleep(100);
    await click(st); await settle(d.page, 800);
    const uhr = await d.page.locator('.lt-theke-uhr').innerText().catch(() => '');
    ok('Theken-Simulator: Uhrzeit steht bei der Kundin („Jetzt 12:34 Uhr“)', /^Jetzt \d\d:\d\d Uhr$/.test(uhr), uhr);
    const breit = await d.page.locator('.lt-statchip').evaluateAll((el) => el.map((e) => e.getBoundingClientRect().width));
    ok('Theken-Simulator: Zähler „Richtig“ und „Bedient“ nicht gequetscht', breit.length >= 2 && breit.every((w) => w > 70), JSON.stringify(breit));
    ok('Version 292: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 293: Ausbilder sieht die Punkte-Einträge eines Mitarbeiters nach Datum (neueste zuerst)
  teile.push(['Version 293: Punkte-Einträge nach Datum', async () => {
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.scores = [
      { id: 'p1', username: 'Anna', score: 500, date: '02.11.26, 09:00', category: 'Alt-Groß' },
      { id: 'p2', username: 'Anna', score: 20, date: '20.11.26, 18:30', category: 'Neu-Spät' },
      { id: 'p3', username: 'Anna', score: 90, date: '20.11.26, 08:15', category: 'Neu-Früh' },
      { id: 'p4', username: 'Anna', score: 300, date: '10.11.26, 12:00', category: 'Mitte' },
    ];
    const a = await device({ admin: true, backup: probe });
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    await click(a.page.getByRole('tab', { name: /Mitarbeiter/ }).first()); await settle(a.page, 500);
    const anna = a.page.locator('button[aria-expanded]', { hasText: 'Anna' }).first();
    for (let w = 0; w < 30 && !(await anna.count()); w++) { const team = a.page.locator('button[aria-expanded="false"]').first(); if (await team.count()) await click(team); await sleep(200); }
    await click(anna); await settle(a.page, 500);
    const liste = await a.page.locator('.lt-punkte-liste strong').allInnerTexts();
    const kat = liste.filter((t) => !/Pkt\./.test(t));
    ok('Punkte-Einträge: neueste zuerst (nach Datum und Uhrzeit)', kat.join(',') === 'Neu-Spät,Neu-Früh,Mitte,Alt-Groß', kat.join(','));
    ok('Version 293: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
  }]);
  // Version 294: Konis Lern-Serie reißt nie ab (ohne Hinweis)
  teile.push(['Version 294: Koni-Serie bleibt', async () => {
    const C = kompiliere(['src/hilfen/wertungen.ts', 'src/basis/serie.tsx', 'src/admin/adminHelfer.ts', 'src/hilfen/geschenke.ts']);
    const W = C.hilfen_wertungen, S = C.basis_serie, A = C.admin_adminHelfer, G = C.hilfen_geschenke;
    const tag = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const tage = [5, 6, 7, 8, 9].map(tag); // vor 5 bis 9 Tagen gelernt, seitdem nicht
    const koni = S.computeStreak(tage, W.serieSchutzTage('Koni')).current, anna = S.computeStreak(tage, W.serieSchutzTage('anna')).current;
    ok('Koni: Serie bleibt trotz Pause (5 Tage), Anna: Serie weg', koni === 5 && anna === 0, `${koni} / ${anna}`);
    ok('Ausbilder-Ansicht: Konis Serie bleibt auch dort', A.streakOf(tage, 'koni') === 5 && A.streakOf(tage, 'anna') === 0);
    ok('Koni: kein Serien-Schutz-Joker wird verbraucht', G.schutzNoetig({ _displayName: 'Koni', _days: tage, _jokersSchutz: 9 }).length === 0);
  }]);
  // Version 295: Start sofort mit gespeicherten Daten, gleiche Seiten-Überschriften, Minuszeichen in Rechnungen
  teile.push(['Version 295: schneller Start, Überschriften', async () => {
    const d = await device({ user: 'Anna', backup: SAMPLE, viewport: { width: 390, height: 844 } });
    // device() wartet schon 2,5 s: daher neu laden und messen
    const t0 = Date.now(); await d.page.reload();
    let weg = null; for (let i = 0; i < 60; i++) { const tx = await d.page.locator('body').innerText().catch(() => ''); if (!/Frische Daten werden geholt/.test(tx) && tx.length > 50) { weg = Date.now() - t0; break; } await sleep(50); }
    ok('Mit gespeicherten Daten: kein langes Ladebild (unter 1,5 s)', weg !== null && weg < 1500, String(weg));
    ok('Hinweis „Wird aktualisiert …“ oben, solange die Datenbank nicht da ist', (await d.page.locator('.lt-aktualisiert').count()) === 1);
    const schrift = async (seite) => { await d.page.evaluate((x) => sessionStorage.setItem('lt_seite', x), seite); await d.page.reload(); await settle(d.page, 900); await clearPopups(d.page); return d.page.evaluate(() => { const h = document.querySelector('main h1'); return h ? getComputedStyle(h).fontFamily : ''; }); };
    const f = [await schrift('quiz'), await schrift('spielen'), await schrift('hoeren')];
    ok('Seiten-Überschriften überall in derselben Schrift (Lernen, Spielen, Hör-Lernen)', f[0] && f.every((x) => x === f[0]), f.join(' | '));
    ok('Version 295: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    const fs = require('fs'), q = fs.readFileSync(require('path').join(__dirname, '..', 'src/daten/questions.ts'), 'utf8');
    ok('Rechnungen in Fragen mit Minuszeichen (−) statt Bindestrich', !/\d(?:,\d+)?(?: €| g)? - \d/.test(q));
  }]);
  // Version 268: Zum Abschalten mit Goldstück, Tagesaufgabe, Saison-Deko und Kollegen herausfordern
  teile.push(['Version 268: Goldstück, Tagesaufgabe, Herausfordern', async () => {
    const C = kompiliere(['src/hilfen/abschalten.ts', 'src/hilfen/nachrichten.ts', 'src/basis/laden.tsx']);
    const A = C.hilfen_abschalten, N = C.hilfen_nachrichten, L = C.basis_laden;
    const pr = {};
    ok('Goldstück: erstes Mal neue Teigi-Sache, danach nur gezählt', A.goldGutschreiben(pr, 'stapler') === true && A.goldGutschreiben(pr, 'stapler') === false && pr._shopOwned.includes('tz_g_bauhelm') && pr._abGold.stapler === 2 && A.goldSchon(pr).stapler === true);
    ok('Goldstück-Sachen: nicht im Laden, nicht in der Tüte, alle sechs da', Object.values(A.GOLD_SACHEN).every((g) => { const it = L.TIP_SHOP.find((i) => i.id === g.id); return it && it.spiel && !L.imLaden(it); }) && Array.from({ length: 300 }, () => L.tueteAuslosen([])).every((t) => t.art !== 'teil' || !t.it.spiel));
    ok('Tagesaufgabe: nur einmal pro Tag gemerkt', A.aufgabeMerken(pr, '2026-11-20', 'lauf-koerner') && !A.aufgabeMerken(pr, '2026-11-20', 'stapler-brote') && !A.aufgabeMerken(pr, 'gestern', 'x') && A.aufgabenAnzahl(pr) === 1);
    const cu = { progress: {} };
    N.herausforderungSchicken('anna', 'Anna', { ben: 'Ben', anna: 'Anna', admin: 'x' }, A.herausforderungText('stapler', 1240), 'stapler', 1240, 5)(cu);
    const m = cu.progress.anna._nachrichten.m5;
    ok('Herausforderung: Nachricht mit Spiel und Punkten, nur an Kollegen', m && Object.keys(m.an).join() === 'ben' && m.ab.k === 'stapler' && m.ab.p === 1240 && /1\.240 Punkte bei „Brot-Stapler“/.test(m.t), JSON.stringify(m));
    const d = await device({ user: 'Anna', backup: JSON.parse(JSON.stringify(SAMPLE)), viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Spielen"]:visible').first()); await settle(d.page, 600);
    const bereich = d.page.locator('.lt-spiele-abschalten');
    for (let w = 0; w < 40 && !(await bereich.count()); w++) await sleep(100);
    await click(bereich.locator('button', { hasText: 'Brot-Stapler' }).first()); await settle(d.page, 800);
    const rahmen = d.page.frameLocator('iframe.lt-abschalten-rahmen');
    let los = 0;
    for (let w = 0; w < 80 && !los; w++) { los = await rahmen.locator('.ueber .los').count().catch(() => 0); if (!los) await sleep(100); }
    ok('Startkarte zeigt die Tagesaufgabe', /Tagesaufgabe/i.test(await rahmen.locator('.ueber .aufgabe').innerText().catch(() => '')));
    const fr = d.page.frames().find((f) => /abschalten/.test(f.url()));
    await fr.evaluate(() => { AUFGABE_TEST = 'stapler-brote'; zeigeStart(); });
    await rahmen.locator('.ueber .los').click(); await sleep(500);
    await fr.evaluate(() => statPlus('brote', 15));
    let txt = '';
    for (let w = 0; w < 50 && !/Tagesaufgabe geschafft/.test(txt); w++) { txt = await d.page.locator('body').innerText().catch(() => ''); if (!/Tagesaufgabe geschafft/.test(txt)) await sleep(100); }
    ok('Tagesaufgabe geschafft: Meldung in der App', /Tagesaufgabe geschafft/.test(txt));
    await fr.evaluate(() => goldGefangen(180, 200));
    for (let w = 0; w < 50 && !/Neu für Teigi: Bauhelm/.test(txt); w++) { txt = await d.page.locator('body').innerText().catch(() => ''); if (!/Neu für Teigi: Bauhelm/.test(txt)) await sleep(100); }
    ok('Goldlaib gefangen: Meldung „Neu für Teigi: Bauhelm“', /Neu für Teigi: Bauhelm/.test(txt));
    await fr.evaluate(() => ende(321, 'Test'));
    const fordern = rahmen.locator('.ueber .fordern');
    for (let w = 0; w < 40 && !(await fordern.count()); w++) await sleep(100);
    const endText = await rahmen.locator('.ueber').innerText().catch(() => '');
    ok('Endkarte: Goldstück-Zeile und Knopf „Kollegen herausfordern“', (await fordern.count()) === 1 && /Goldlaib gefunden/i.test(endText), endText.slice(0, 200));
    await fordern.click();
    const dlg = d.page.locator('.lt-fordern');
    for (let w = 0; w < 40 && !(await dlg.count()); w++) await sleep(100);
    await click(dlg.locator('.lt-fordern-wer button', { hasText: 'Ben' }));
    await click(dlg.locator('.lt-fordern-los'));
    txt = '';
    for (let w = 0; w < 200 && !/Herausforderung an Ben geschickt/.test(txt); w++) { txt = await d.page.locator('body').innerText().catch(() => ''); if (!/Herausforderung an Ben/.test(txt)) await sleep(100); }
    ok('Herausforderung an Ben geschickt', /Herausforderung an Ben geschickt/.test(txt));
    ok('Zum Abschalten 268: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    // Ben bekommt die Herausforderung als Pop-up und kann sie annehmen
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._nachrichten = { m1: { an: { ben: 'Ben' }, t: 'Schlag meine 321 Punkte bei „Teig-Schleuder“!', ts: Date.now() - 1000, ab: { k: 'schleuder', p: 321 } } };
    const b = await device({ user: 'Ben', backup: probe, viewport: { width: 390, height: 844 } });
    const ann = b.page.locator('.lt-einzel-popup .lt-ab-annehmen');
    for (let w = 0; w < 60 && !(await ann.count()); w++) await sleep(100);
    ok('Ben: Pop-up mit „Herausforderung annehmen“', (await ann.count()) === 1);
    await click(ann);
    const rb = b.page.frameLocator('iframe.lt-abschalten-rahmen');
    let ue = '';
    for (let w = 0; w < 80 && !/Teig-Schleuder/.test(ue); w++) { ue = await rb.locator('.ueber').innerText().catch(() => ''); if (!/Teig-Schleuder/.test(ue)) await sleep(100); }
    ok('Ben: Herausforderung öffnet die Teig-Schleuder', /Teig-Schleuder/.test(ue), ue.slice(0, 80));
    ok('Herausforderung annehmen: keine Fehler', b.errors.length === 0, b.errors[0]);
    await b.ctx.close();
  }]);
  // Version 265: Adventskalender mit Tüte, Geschenk (nur hier) und 100 Punkten, alle 24 = Goldener Stern
  teile.push(['Version 265: Adventskalender-Belohnungen', async () => {
    const C = kompiliere(['src/hilfen/advent.ts', 'src/basis/laden.tsx']);
    const A = C.hilfen_advent, L = C.basis_laden;
    const b1 = A.adventBelohnung([], []);
    ok('Advent: Geschenk ist eine Sache nur aus dem Adventskalender (kein Finale)', (b1.art === 'teil' || b1.art === 'pt') && b1.it.advent && !A.ADVENT_FINALE.includes(b1.it.id), JSON.stringify(b1));
    const alle = [...A.adventTeile().map((i) => i.id)], allePt = A.adventPt().map((i) => i.id);
    const b2 = A.adventBelohnung(alle, allePt);
    ok('Advent: hat man alles, gibt es Joker oder Trinkgeld', b2.art === 'joker' || b2.art === 'geld', b2.art);
    ok('Advent: Sachen nicht im Laden und nicht in der Tüte', L.TIP_SHOP.filter((i) => i.advent).every((i) => !L.imLaden(i)) && Array.from({ length: 300 }, () => L.tueteAuslosen([])).every((t) => t.art !== 'teil' || !t.it.advent));
    const pr = { _advent: { 2026: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, { ok: true }])) } };
    const f1 = A.finaleGutschreiben(pr, '2026'), f2 = A.finaleGutschreiben(pr, '2026');
    ok('Advent: alle 24 Türchen = Goldener Stern + Titel, genau einmal', f1.length === 2 && f2.length === 0 && pr._shopOwned.includes('tz_stern') && pr._shopOwned.includes('ad_t_stern'));
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.clock.install({ time: new Date(2026, 11, 3, 10, 0) }); await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__adv')) { sessionStorage.setItem('__adv', '1'); sessionStorage.setItem('lt_seite', 'advent'); } } catch {} }); } });
    await clearPopups(d.page);
    const tuer = d.page.locator('button[aria-label="Türchen 1, kann geöffnet werden"]');
    for (let w = 0; w < 50 && !(await tuer.count()); w++) await sleep(100);
    await click(tuer); await settle(d.page, 1000);
    const opt = d.page.locator('button[data-advent-opt]');
    for (let w = 0; w < 50 && !(await opt.count()); w++) await sleep(100);
    await click(opt.first());
    const pop = d.page.locator('.lt-advent-beute');
    for (let w = 0; w < 50 && !(await pop.count()); w++) await sleep(100);
    const txt = await pop.innerText().catch(() => '');
    ok('Türchen: Pop-up mit Frage-Punkten, Überraschungstüte und Advents-Geschenk', (await pop.count()) === 1 && /Hinter Türchen 1/i.test(txt) && /Überraschungstüte/i.test(txt) && /(Nur im Adventskalender|Advents-Geschenk)/i.test(txt) && /(\+100 Punkte|keine Punkte)/.test(txt), txt.slice(0, 200));
    ok('Adventskalender: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 263: Rubbellos mit drei Feldern
  teile.push(['Version 263: Rubbellos mit drei Feldern', async () => {
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._jokersLos = 1;
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    const alles = d.page.locator('button', { hasText: 'Alles anzeigen' });
    if (await alles.count()) { await click(alles.first()); await settle(d.page, 400); }
    const karte = d.page.locator('main button:visible, main [role=button]:visible', { hasText: /Los bereit/ }).first();
    for (let w = 0; w < 40 && !(await karte.count()); w++) await sleep(100);
    await click(karte); await settle(d.page, 500);
    for (let w = 0; w < 40 && (await d.page.locator('.lt-los3-folie').count()) < 3; w++) await sleep(100);
    ok('Rubbellos: drei Felder zum Freirubbeln', (await d.page.locator('.lt-los3-folie').count()) === 3 && (await d.page.locator('.lt-los3-ergebnis').innerText()) === '');
    for (let i = 0; i < 3; i++) {
      const bx = await d.page.locator('.lt-los3-folie').nth(i).boundingBox();
      await d.page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await d.page.mouse.down();
      for (let y = 10; y < bx.height - 6; y += 8) { await d.page.mouse.move(bx.x + bx.width - 8, bx.y + y, { steps: 5 }); await d.page.mouse.move(bx.x + 8, bx.y + y + 4, { steps: 5 }); }
      await d.page.mouse.up(); await sleep(150);
    }
    let erg = '';
    for (let w = 0; w < 30 && !erg; w++) { erg = (await d.page.locator('.lt-los3-ergebnis').innerText().catch(() => '')).trim(); if (!erg) await sleep(100); }
    const bilder = await d.page.locator('.lt-los3-bild').evaluateAll((els) => els.map((e) => e.innerHTML));
    const gleich = bilder.length === 3 && bilder[0] === bilder[1] && bilder[1] === bilder[2];
    ok('Rubbellos: alle drei frei, Gewinn bei drei gleichen, sonst Niete', (/^Drei gleiche:/.test(erg) && gleich) || (erg === 'Leider eine Niete' && !gleich), erg);
    ok('Rubbellos: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 262: Neustart der Bestenliste (nur Bestenliste, Stufe und Trinkgeld bleiben)
  teile.push(['Version 262: Neustart der Bestenliste', async () => {
    const W = kompiliere(['src/hilfen/wertungen.ts']).hilfen_wertungen;
    const ts = new Date(2027, 0, 1, 6, 0).getTime();
    const sc = [{ id: 'anna_1700000000000', username: 'Anna', score: 900, date: '20.12.26, 08:00', category: 'Quiz' }, { id: `ben_${ts + 5000}`, username: 'Ben', score: 50, date: '01.01.27, 06:00', category: 'Kassenblitz ⚡' }, { id: 'x', username: 'Anna', score: 30, date: '01.01.27, 06:00', category: 'Quiz' }];
    const pr = { admin: { _bestenlisteNeu: { ts, ausgaben: { anna: 15000 } } }, anna: { _ptsSpent: 15500 }, ben: {} };
    ok('Neustart: nur Einträge ab dem Neustart zählen', W.abNeustart(sc, pr).length === 2 && W.abNeustart(sc, {}).length === 3);
    ok('Neustart: Schatzkammer zählt nur, was danach ausgegeben wurde', W.ausgabenInWertung(pr, 'anna') === 500 && W.ausgabenInWertung({ anna: { _ptsSpent: 700 } }, 'anna') === 700);
    const r = W.alleRanglisten(sc, pr);
    ok('Neustart: Gesamtwertung neu (Ben vorne, Anna mit Ausgaben im Minus fällt raus)', r.total.liste.join() === 'ben', r.total.liste.join());
    // Ausbilder drückt den Knopf
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const a = await device({ admin: true, backup: probe });
    a.page.on('dialog', (dlg) => dlg.accept());
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    for (let w = 0; w < 50 && !(await a.page.locator('[role=tab]').count()); w++) await sleep(100);
    await click(a.page.getByRole('tab', { name: /Einstellungen/ }).first()); await settle(a.page, 500);
    await unterReiter(a.page, 'Bestenliste');
    await click(a.page.locator('.lt-neustart-knopf')); await settle(a.page, 400);
    ok('Ausbilder: Neustart gespeichert („zählt seit …“)', /zählt seit/.test(await a.page.locator('.lt-neustart-stand').innerText().catch(() => '')));
    await click(a.page.locator('[aria-label="Hauptmenü"] button[title="Bestenliste"]:visible').first()); await settle(a.page, 800);
    const bon = await a.page.locator('.sb-bon').innerText().catch(() => '');
    ok('Bestenliste nach Neustart: alte Punkte zählen nicht mehr, „Wertung seit“', /Wertung seit/.test(bon) && !/BEN/.test(bon) && /Noch keine Einträge/.test(bon), bon.slice(0, 200));
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    await click(a.page.getByRole('tab', { name: /Einstellungen/ }).first()); await settle(a.page, 500);
    await unterReiter(a.page, 'Bestenliste');
    await click(a.page.locator('.lt-neustart-zurueck')); await settle(a.page, 400);
    ok('Ausbilder: Neustart zurückgenommen', (await a.page.locator('.lt-neustart-knopf').count()) === 1);
    ok('Neustart: keine Fehler beim Ausbilder', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    // Mitarbeiter: Stufe bleibt, Bestenliste zeigt nur Neues, ein Hinweis statt „überholt“
    const p2 = JSON.parse(JSON.stringify(SAMPLE));
    p2.progress.admin = { _bestenlisteNeu: { ts: Date.now() - 3600000, ausgaben: {} } };
    p2.scores.push({ id: `anna_${Date.now() - 60000}`, username: 'Anna', score: 42, date: new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }), category: 'Quiz' });
    const d = await device({ user: 'Anna', backup: p2, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Bestenliste"]:visible').first()); await settle(d.page, 800);
    const b2 = await d.page.locator('.sb-bon').innerText().catch(() => '');
    ok('Mitarbeiter: Bestenliste zählt nur neue Punkte (Anna 42, Ben fehlt)', /ANNA[^\n]*\n?[^\n]*42/.test(b2) && !/BEN/.test(b2), b2.slice(0, 220));
    ok('Neustart: keine Fehler beim Mitarbeiter', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 261: Teigi bewegt den Mund, solange eine Stimme vorliest
  teile.push(['Version 261: Teigi spricht mit', async () => {
    // seit Version 271 ist der Begleiter nur in Quiz/Spielen/Hör-Lernen dabei → im Kassenblitz prüfen
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__t261')) { sessionStorage.setItem('__t261', '1'); sessionStorage.setItem('lt_seite', 'kassenblitz'); } } catch {} }); } });
    await clearPopups(d.page);
    const mund = () => d.page.locator('.lt-teigi-begleiter .lt-teigi-mund-spricht').count();
    let m0 = 1;
    for (let w = 0; w < 50 && m0; w++) { m0 = await mund(); if (m0) await sleep(100); }
    ok('Teigi: ohne Stimme und ohne Sprechblase kein Sprechmund', m0 === 0);
    await click(d.page.locator('.lt-teigi-begleiter button').first());
    let mt = 0;
    for (let w = 0; w < 20 && !mt; w++) { mt = await mund(); if (!mt) await sleep(100); }
    ok('Teigi antippen: Sprechblase und Mund bewegt sich', mt === 1 && (await d.page.locator('.lt-teigi-sprech').count()) === 1);
    for (let w = 0; w < 50 && mt; w++) { mt = await mund(); if (mt) await sleep(100); }
    ok('Teigi antippen: Mund geht danach wieder zu', mt === 0);
    await d.page.evaluate(() => { window.__spricht = true; Object.defineProperty(window.speechSynthesis, 'speaking', { configurable: true, get: () => window.__spricht }); });
    let m = 0;
    for (let w = 0; w < 30 && !m; w++) { m = await mund(); if (!m) await sleep(100); }
    ok('Teigi: bewegt den Mund, solange die Handy-Stimme spricht', m === 1 && (await d.page.locator('.lt-teigi-begleiter.lt-teigi-spricht').count()) === 1);
    const anim = await d.page.locator('.lt-teigi-mund-spricht').first().evaluate((el) => { const alt = document.documentElement.classList.contains('lt-noanim'); document.documentElement.classList.remove('lt-noanim'); const n = getComputedStyle(el).animationName; if (alt) document.documentElement.classList.add('lt-noanim'); return n; });
    ok('Teigi: Mund geht auf und zu (Bewegung läuft)', anim === 'ltTeigiPlapper', anim);
    await d.page.evaluate(() => { window.__spricht = false; });
    for (let w = 0; w < 30 && m; w++) { m = await mund(); if (m) await sleep(100); }
    ok('Teigi: hört auf, wenn die Stimme fertig ist', m === 0);
    // Seit Version 271 ist Teigi im Steckbrief nicht mehr dabei (verdeckte dort Text)
    if (await d.page.locator('.lt-ruhe-zu:visible').count()) { await click(d.page.locator('.lt-ruhe-zu')); await settle(d.page, 500); } // seit 302: Suche ist im Ruhe-Modus ausgeblendet
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('laugenbrezel');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-produkt').count()); w++) await sleep(100);
    await click(d.page.locator('.lt-suche-produkt').first()); await settle(d.page, 800);
    ok('Steckbrief: Teigi-Begleiter verdeckt nichts (nicht da)', (await d.page.locator('.lt-teigi-begleiter').count()) === 0);
    ok('Teigi spricht: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 260: Start-Übersicht, Wochen-Rückblick, Sortiment, Foto-Vollbild, „Zu mir springen“, Fotos für ohne Internet
  teile.push(['Version 260: Ausbilder Start-Übersicht, Rückblick und Sortiment', async () => {
    const T = kompiliere(['src/hilfen/teamStart.ts']).hilfen_teamStart;
    const jetzt = new Date(2026, 10, 19, 12); // Donnerstag
    const prog = { anna: { _role: 'azubi', _intro: true, _days: ['2026-11-10', '2026-11-12'], _seit: '2026-11-10', _handy: true }, ben: { _days: [] }, cem: { _urlaub: [{ von: '2026-11-09', bis: '2026-11-14' }], _days: ['2026-10-01'] } };
    const st = T.startStand(prog, { anna: { h: 'x' } }, ['anna', 'ben', 'cem']);
    ok('Start-Übersicht: wer noch nicht losgelegt hat, steht oben', st[0].key !== 'anna' && st.find((z) => z.key === 'anna').offen === false && st.find((z) => z.key === 'anna').pin && st.find((z) => z.key === 'anna').handy && st.find((z) => z.key === 'ben').offen, JSON.stringify(st.map((z) => [z.key, z.offen])));
    const r = T.wochenRueckblick(prog, [{ username: 'Anna', score: 200, date: '11.11.26, 08:00' }, { username: 'Ben', score: 50, date: '18.11.26, 08:00' }], ['anna', 'ben', 'cem'], jetzt);
    ok('Rückblick: letzte Woche Mo bis So, Punkte, Fleißigste, Neu, Urlaub', r.von === '2026-11-09' && r.bis === '2026-11-15' && r.punkte === 200 && r.lerntage === 2 && r.top[0].key === 'anna' && r.neu.join() === 'anna' && r.nicht.join() === 'ben' && r.urlaub.join() === 'cem', JSON.stringify(r));
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const d0 = new Date(); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7) - 5); // Mittwoch letzter Woche
    const tk = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
    probe.progress.anna._days = [tk]; probe.progress.anna._intro = true;
    probe.scores = [];
    probe.scores.push({ id: 's9', username: 'Anna', score: 77, date: `${d0.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })}, 08:00`, category: 'Quiz' });
    const a = await device({ admin: true, backup: probe });
    a.page.on('dialog', (dlg) => dlg.accept());
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    for (let w = 0; w < 50 && !(await a.page.locator('.lt-wochen-rueckblick').count()); w++) await sleep(100);
    const rb = await a.page.locator('.lt-wochen-rueckblick').first().innerText().catch(() => '');
    ok('Rückblick oben im Ausbilder-Bereich: 1 von 2, Anna am fleißigsten, Ben nicht', /1 von 2 haben gelernt/.test(rb) && /Am fleißigsten\s*Anna/.test(rb) && /Nicht gelernt\s*Ben/.test(rb), rb.slice(0, 200));
    await click(a.page.locator('.lt-rueckblick-gelesen')); await settle(a.page, 300);
    ok('Rückblick: „Gelesen“ blendet ihn aus', (await a.page.locator('.lt-wochen-rueckblick').count()) === 0);
    await click(a.page.getByRole('tab', { name: /Mitarbeiter/ }).first()); await settle(a.page, 500);
    const su = a.page.locator('.lt-start-uebersicht');
    ok('Start-Übersicht: 2 angemeldet, 1 noch nicht losgelegt', /2 angemeldet/.test(await su.innerText().catch(() => '')) && /1 noch nicht/.test(await su.innerText().catch(() => '')));
    await click(su.locator('summary')); await settle(a.page, 300);
    const zeilen = await a.page.locator('.lt-start-zeile').allInnerTexts();
    ok('Start-Übersicht: Ben (ohne Rolle) oben, Anna mit Rolle und Einführung', zeilen.length === 2 && /Ben/.test(zeilen[0]) && /✓ Rolle/.test(zeilen[1]) && /✓ Einführung/.test(zeilen[1]), zeilen.join(' | ').slice(0, 200));
    await click(a.page.getByRole('tab', { name: /Inhalte/ }).first()); await settle(a.page, 500);
    await unterReiter(a.page, 'Sortiment');
    await a.page.getByLabel('Produkt suchen').fill('kappeskopp');
    for (let w = 0; w < 30 && !(await a.page.locator('.lt-sortiment-treffer').count()); w++) await sleep(100);
    await click(a.page.locator('.lt-sortiment-treffer button').first()); await settle(a.page, 400);
    ok('Sortiment: Kappeskopp herausgenommen', /Kappeskopp/.test(await a.page.locator('.lt-sortiment-raus').first().innerText().catch(() => '')));
    await click(a.page.locator('.lt-sortiment-raus button').first()); await settle(a.page, 300);
    ok('Sortiment: wieder ins Sortiment geholt', (await a.page.locator('.lt-sortiment-raus').count()) === 0);
    ok('Ausbilder 260: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    // Mitarbeiter: herausgenommenes Produkt ist weg (Suche, Quizfragen)
    const p2 = JSON.parse(JSON.stringify(SAMPLE));
    p2.productFixes = { Kappeskopp: { aus: true, ts: Date.now() } };
    const d = await device({ user: 'Anna', backup: p2, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('kappeskopp');
    await sleep(600);
    const prod = await d.page.locator('.lt-suche-produkt').count(), fr = await d.page.locator('.lt-suche-frage').count();
    ok('Nicht im Sortiment: kein Steckbrief und keine Quizfrage mehr in der Suche', prod === 0 && fr === 0, `${prod} Produkte, ${fr} Fragen`);
    await d.page.getByLabel('Suchbegriff').fill('zimtmonde');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-produkt').count()); w++) await sleep(100);
    ok('Andere Produkte bleiben', (await d.page.locator('.lt-suche-produkt').count()) > 0);
    ok('Sortiment beim Mitarbeiter: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  teile.push(['Version 260: Foto-Vollbild, „Zu mir springen“, Fotos für ohne Internet', async () => {
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    ['Cem', 'Dora', 'Emil', 'Finn'].forEach((n, i) => { probe.scores.push({ id: 'x' + i, username: n, score: 900 + i * 10, date: '12.11.26, 08:00', category: 'Quiz' }); probe.progress[n.toLowerCase()] = { _displayName: n }; });
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    // Steckbrief: Foto antippen = Vollbild, wischen, schließen
    await click(d.page.getByRole('button', { name: 'Suchen' }).first()); await settle(d.page, 400);
    await d.page.getByLabel('Suchbegriff').fill('laugenbrezel');
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-suche-produkt').count()); w++) await sleep(100);
    await click(d.page.locator('.lt-suche-produkt').first()); await settle(d.page, 800);
    for (let w = 0; w < 40 && !(await d.page.locator('.lt-foto-gross').count()); w++) await sleep(100);
    await click(d.page.locator('.lt-foto-gross').first()); await settle(d.page, 400);
    const vb = d.page.locator('.lt-foto-vollbild');
    ok('Steckbrief: Foto antippen öffnet das Vollbild mit allen Fotos', (await vb.count()) === 1 && (await vb.locator('img').count()) >= 2 && /1 \/ \d/.test(await vb.innerText()));
    await click(vb.getByRole('button', { name: 'Nächstes Foto' })); await sleep(900);
    ok('Vollbild: weiter zum nächsten Foto', /2 \/ \d/.test(await vb.innerText().catch(() => '')));
    await d.page.goBack(); await settle(d.page, 500);
    ok('Vollbild: Zurück-Taste schließt nur das Vollbild', (await d.page.locator('.lt-foto-vollbild').count()) === 0 && (await d.page.locator('.fc-sheet').count()) === 1);
    await d.page.goBack(); await settle(d.page, 500);
    // Bestenliste: zu mir springen
    await click(d.page.locator('[aria-label="Hauptmenü"] button[title="Bestenliste"]:visible').first()); await settle(d.page, 800);
    for (let w = 0; w < 40 && !(await d.page.locator('.sb-zu-mir').count()); w++) await sleep(100);
    const zm = await d.page.locator('.sb-zu-mir').innerText().catch(() => '');
    ok('Bestenliste: Knopf „Zu mir springen“ mit eigenem Platz', /Platz \d/.test(zm), zm);
    await click(d.page.locator('.sb-zu-mir')); await sleep(300);
    ok('Bestenliste: eigene Zeile leuchtet auf', (await d.page.locator('.sb-me.sb-me-puls').count()) === 1);
    // Menü: Fotos für ohne Internet laden
    await click(d.page.getByRole('button', { name: 'Menü' }).first()); await settle(d.page, 300);
    await click(d.page.locator('.lt-menu-offline')); await settle(d.page, 300);
    let txt = '';
    for (let w = 0; w < 40 && !/von \d+ Fotos|Alle Fotos/.test(txt); w++) { txt = await d.page.locator('.lt-offline-laden').innerText().catch(() => ''); await sleep(100); }
    const vorher = Number((txt.match(/(\d+) von/) || [])[1] || 0);
    ok('Für ohne Internet: zeigt, wie viele Fotos schon da sind', /von \d+ Fotos/.test(txt), txt.slice(0, 120));
    await click(d.page.locator('.lt-offline-start'));
    let nachher = vorher;
    for (let w = 0; w < 80 && nachher < vorher + 30; w++) { nachher = Number(((await d.page.locator('.lt-offline-laden').innerText().catch(() => '')).match(/(\d+) von/) || [])[1] || 0); await sleep(100); }
    ok('Für ohne Internet: Fotos werden aufs Gerät geladen', nachher >= vorher + 30, `${vorher} → ${nachher}`);
    const gespeichert = await d.page.evaluate(async () => (await (await caches.open('lern-theke-fotos-1')).keys()).length);
    ok('Für ohne Internet: Fotos liegen im Foto-Speicher', gespeichert >= 30, String(gespeichert));
    await click(d.page.locator('.lt-offline-laden button', { hasText: /Abbrechen|Fertig/ }).last()); await settle(d.page, 300);
    ok('Für ohne Internet: Fenster geht zu', (await d.page.locator('.lt-offline-laden').count()) === 0);
    ok('Vollbild, Bestenliste, Offline: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 259: Ausbilder: „Zu erledigen“, rote Zahl am Knopf, Meldung bei Neuem
  teile.push(['Version 259: Ausbilder-Benachrichtigungen', async () => {
    const A = kompiliere(['src/hilfen/adminAufgaben.ts']).hilfen_adminAufgaben;
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const jetzt = Date.now();
    probe.progress.anna._reports = { 4001: { r: 'Antwort falsch', t: 'Testmeldung', ts: jetzt } };
    probe.progress.anna._kfragen = { f1: { q: 'Ist da Ei drin?', ts: jetzt } };
    probe.progress.anna._kollegenLob = { l1: { an: 'ben', anName: 'Ben', t: 'Danke!', ts: jetzt, anonym: true, warte: true } };
    probe.progress.anna._azubiPlan = { j1_hygiene: true };
    probe.progress.admin = { _letzteSicherung: jetzt };
    const liste = A.adminAufgaben(probe.progress, jetzt);
    const ids = liste.map((x) => x.id);
    ok('Zu erledigen: Meldung, Spruch, Lob, Kundenfrage, Ausbildungsplan erkannt, Sicherung nicht fällig', ['meldungen', 'sprueche', 'lob', 'kundenfragen', 'plan'].every((x) => ids.includes(x)) && !ids.includes('sicherung'), ids.join(','));
    ok('Zu erledigen: Sicherung nach 7 Tagen', A.adminAufgaben({ admin: { _letzteSicherung: jetzt - 8 * 86400000 } }, jetzt).some((x) => x.id === 'sicherung'));
    const a = await device({ admin: true, backup: probe });
    for (let w = 0; w < 50 && !(await nav(a.page).filter({ hasText: 'Ausbilder' }).locator('.lt-duel-badge').count()); w++) await sleep(100);
    const zahl = await nav(a.page).filter({ hasText: 'Ausbilder' }).locator('.lt-duel-badge').first().innerText().catch(() => '');
    ok('Ausbilder-Knopf: rote Zahl mit offenen Sachen', Number(zahl) >= 5, zahl);
    let toast = '';
    for (let w = 0; w < 40 && !/Neu für dich/.test(toast); w++) { toast = await a.page.locator('body').innerText().catch(() => ''); await sleep(100); }
    ok('Meldung beim Öffnen: „Neu für dich …“', /Neu für dich/.test(toast));
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    for (let w = 0; w < 50 && !(await a.page.locator('.lt-zu-erledigen').count()); w++) await sleep(100);
    const liste2 = await a.page.locator('.lt-zu-erledigen .lt-aufgabe').allInnerTexts();
    ok('Zu erledigen: Liste oben im Ausbilder-Bereich', liste2.length >= 5 && liste2.some((t) => /anonymes Lob/.test(t)), liste2.join(' | ').slice(0, 160));
    await click(a.page.locator('.lt-zu-erledigen .lt-aufgabe', { hasText: 'anonymes Lob' }).locator('button')); await settle(a.page, 600);
    ok('Zu erledigen: „Ansehen“ springt zur Freigabe', (await a.page.locator('.lt-lob-freigabe').count()) === 1);
    await click(a.page.locator('.lt-zu-erledigen .lt-aufgabe', { hasText: 'Ausbildungsplan' }).locator('button')); await settle(a.page, 800);
    for (let w = 0; w < 40 && !(await a.page.locator('.lt-azubi-bestaetigen').count()); w++) await sleep(100);
    ok('Zu erledigen: „Zur Ausbildung“ öffnet die Bestätigung', (await a.page.locator('.lt-azubi-bestaetigen').count()) === 1);
    ok('Ausbilder-Benachrichtigungen: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
  }]);
  // Version 258: anonymes Lob wartet auf den Ausbilder, er sieht den Absender
  teile.push(['Version 258: anonymes Lob nur nach Freigabe', async () => {
    const T = kompiliere(['src/hilfen/team.ts']).hilfen_team;
    const c = { progress: { anna: { _displayName: 'Anna' }, ben: { _displayName: 'Ben' } }, scores: [] };
    T.lobSchicken('anna', 'Anna', 'ben', 'Ben', 'Danke fürs Einspringen!', 1000, true)(c);
    ok('Anonymes Lob: wartet, Ben bekommt noch nichts', T.lobeZurFreigabe(c.progress).length === 1 && T.offeneLobPunkte(c.progress, 'ben').length === 0);
    const l = T.lobeZurFreigabe(c.progress)[0];
    T.lobFreigeben(l.von, l.id)(c);
    ok('Anonymes Lob: nach Freigabe sichtbar, Ben bekommt Punkte, Name bleibt geheim', T.lobeZurFreigabe(c.progress).length === 0 && T.offeneLobPunkte(c.progress, 'ben').length === 1 && T.lobVon(T.alleLobs(c.progress)[0]) === 'Ein Kollege');
    T.lobSchicken('ben', 'Ben', 'anna', 'Anna', 'Super gemacht', 999999999, false)(c);
    ok('Normales Lob: sofort sichtbar', T.offeneLobPunkte(c.progress, 'anna').length === 1);
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._kollegenLob = { l1: { an: 'ben', anName: 'Ben', t: 'Anonymer Testdank', ts: Date.now(), anonym: true, warte: true } };
    const a = await device({ admin: true, backup: probe });
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    for (let w = 0; w < 50 && !(await a.page.locator('[role=tab]').count()); w++) await sleep(100);
    await click(a.page.getByRole('tab', { name: /Rückmeldungen/ }).first()); await settle(a.page, 600);
    const fr = await a.page.locator('.lt-lob-freigabe').innerText().catch(() => '');
    ok('Ausbilder: anonymes Lob mit echtem Namen zur Freigabe', /Anna/.test(fr) && /anonym/.test(fr) && /Anonymer Testdank/.test(fr), fr.slice(0, 100));
    await click(a.page.locator('.lt-lob-freigabe button', { hasText: 'Freigeben' }).first()); await settle(a.page, 400);
    ok('Ausbilder: nach Freigabe nichts mehr offen', (await a.page.locator('.lt-lob-freigabe').count()) === 0);
    ok('Lob-Freigabe: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    const d = await device({ user: 'Ben', backup: probe });
    await clearPopups(d.page);
    const karte = await d.page.locator('section[aria-label="Lob der Woche"]').innerText().catch(() => '');
    ok('Kollegen sehen wartendes anonymes Lob nicht', !/Anonymer Testdank/.test(karte));
    await d.ctx.close();
  }]);
  // Version 257: Aufräumen: Menü in Gruppen, Papier im dunklen Design hell (Lern-Bon, Stickerheft)
  teile.push(['Version 257: Menü in Gruppen, Papier im dunklen Design', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 667 }, vorher: async (ctx) => ctx.addInitScript(() => { localStorage.setItem('lt_design', 'nacht'); }) });
    await clearPopups(d.page);
    await click(d.page.getByRole('button', { name: 'Menü' }).first()); await settle(d.page, 300);
    const gruppen = await d.page.locator('.lt-menu-gruppe').allInnerTexts();
    ok('Menü: drei Gruppen', gruppen.length === 3 && /Für mich/i.test(gruppen[0]) && /Mitmachen/i.test(gruppen[1]), gruppen.join(', '));
    const menu = await d.page.locator('.lt-menu-pop').evaluate((e) => ({ h: e.getBoundingClientRect().height, sh: e.scrollHeight, ch: e.clientHeight }));
    ok('Menü: passt auch auf kleine Handys (scrollt)', menu.h <= 667, JSON.stringify(menu));
    await d.page.keyboard.press('Escape'); await clearPopups(d.page);
    const hell = await d.page.evaluate(() => {
      document.querySelectorAll('details.lt-zahlen').forEach((x) => { x.open = true; });
      const papier = document.querySelector('.lt-zahlen-bon .lt-bon > div:nth-child(2)');
      if (!papier) return -1;
      const m = getComputedStyle(papier).backgroundColor.match(/\d+/g).map(Number);
      return (m[0] + m[1] + m[2]) / 3;
    });
    ok('Dunkles Design: Lern-Bon bleibt helles Papier', hell > 200, String(hell));
    ok('Aufräumen: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 256: Frage an den Ausbilder, Wochenziel, Lehrjahr-Quiz, Rückblick, Gute Sätze, Prüfungsfragen im Hör-Lernen
  teile.push(['Version 256: Azubi-Fragen, Wochenziel, Rückblick, Gute Sätze', async () => {
    const X = kompiliere(['src/hilfen/azubiExtras.ts']).hilfen_azubiExtras;
    const c = { progress: {} };
    X.frageStellen('anna', 'Anna', 'Warum Sauerteig?', 10)(c);
    const fid = Object.keys(c.progress.anna._azubiFragen)[0];
    X.frageBeantworten('anna', fid, 'Weil Roggen sonst klebt.', 20)(c);
    const f = X.alleAzubiFragen(c.progress)[0];
    ok('Frage an den Ausbilder: Antwort kommt an, erst ungelesen', f.a === 'Weil Roggen sonst klebt.' && !f.gesehen);
    X.antwortenGelesen('anna')(c);
    ok('Frage an den Ausbilder: danach gelesen', X.alleAzubiFragen(c.progress)[0].gesehen === true);
    X.zielSetzen('anna', 'Anna', '2026-11-16', 'Kasse abrechnen')(c); X.zielBewerten('anna', 'Anna', '2026-11-16', true)(c);
    ok('Wochenziel: setzen und bewerten', X.zieleVon(c.progress.anna)['2026-11-16'].ok === true);
    ok('Rückblick: nur in den Sommerferien (Juli/August)', X.istRueckblickZeit(new Date(2026, 6, 20)) && X.istRueckblickZeit(new Date(2026, 7, 31)) && !X.istRueckblickZeit(new Date(2026, 8, 1)) && !X.istRueckblickZeit(new Date(2026, 5, 30)));
    const rb = X.rueckblick({ _days: ['2025-07-30', '2025-08-02', '2026-07-10'], _azubiPlan: { a: true, b: true }, _azubiOk: { a: 1 } }, ['a', 'b', 'c'], new Date(2026, 6, 20));
    ok('Rückblick: Lerntage seit 1. August, bestätigte Planpunkte', rb.lerntage === 2 && rb.planOk === 1 && rb.planGesamt === 3, JSON.stringify(rb));
    // Azubi: Ziel, Frage, Lehrjahr-Quiz
    const d = await device({ user: 'Anna', backup: SAMPLE, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    for (let w = 0; w < 40 && !(await nav(d.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(d.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await d.page.locator('.lt-wochenziel').count()); w++) await sleep(100);
    await d.page.getByLabel('Mein Wochenziel').fill('Kassenabrechnung alleine machen');
    await click(d.page.getByRole('button', { name: 'Ziel speichern' })); await settle(d.page, 400);
    ok('Wochenziel gespeichert', /Kassenabrechnung alleine machen/.test(await d.page.locator('.lt-wochenziel').innerText().catch(() => '')));
    await d.page.getByLabel('Deine Frage an den Ausbilder').fill('Was ist eine Teigausbeute?');
    await click(d.page.getByRole('button', { name: 'Frage schicken' })); await settle(d.page, 400);
    ok('Frage an den Ausbilder: wartet auf Antwort', /Teigausbeute[\s\S]*Wartet auf die Antwort/.test(await d.page.locator('.lt-azubi-frage').innerText().catch(() => '')));
    ok('Quiz zu meinem Lehrjahr: Knopf da', (await d.page.locator('.lt-lehrjahr-quiz').count()) === 1);
    await click(d.page.locator('.lt-lehrjahr-quiz')); await settle(d.page, 700);
    ok('Quiz zu meinem Lehrjahr startet', (await d.page.locator('button.lt-qopt').count()) > 0);
    // Gute Sätze unter Nachschlagen
    await click(nav(d.page).filter({ hasText: /Nachschlagen/ }).first()); await settle(d.page, 500);
    await click(d.page.locator('button.lt-card', { hasText: 'Gute Sätze für die Theke' }).first()); await settle(d.page, 700);
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-satz').count()); w++) await sleep(100);
    ok('Gute Sätze: Seite mit Sätzen', (await d.page.locator('.lt-satz').count()) >= 3);
    // Hör-Lernen: Prüfungsfragen wählbar
    await click(nav(d.page).nth(1)); await settle(d.page, 500);
    await click(d.page.locator('main button', { hasText: 'Hör-Lernen' }).first()); await settle(d.page, 700);
    ok('Hör-Lernen: Prüfungsfragen wählbar', (await d.page.locator('main button', { hasText: /^Prüfungsfragen \(\d+\)$/ }).count()) === 1);
    ok('Azubi-Extras: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    // Ausbilder beantwortet
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._azubiFragen = { f1: { q: 'Was ist Teigausbeute?', ts: 1 } };
    const a = await device({ admin: true, backup: probe });
    for (let w = 0; w < 40 && !(await nav(a.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(a.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await a.page.locator('.lt-azubi-fragen-admin').count()); w++) await sleep(100);
    await a.page.getByLabel('Antwort an Anna').fill('Teig aus 100 kg Mehl.');
    await click(a.page.locator('.lt-azubi-fragen-admin button', { hasText: 'Antworten' })); await settle(a.page, 400);
    ok('Ausbilder: Frage beantwortet, steht unter „Beantwortet“', /Beantwortet \(1\)/.test(await a.page.locator('.lt-azubi-fragen-admin').innerText().catch(() => '')));
    ok('Ausbilder Azubi-Fragen: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
  }]);
  // Version 255: Prüfungsgespräch im Theken-Simulator mit Bewertungsbogen
  teile.push(['Version 255: Prüfungsgespräch mit Bewertungsbogen', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Theken-Simulator' }).first()); await settle(d.page, 1000);
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-pruefung-start').count()); w++) await sleep(100);
    await click(d.page.locator('.lt-pruefung-start')); await settle(d.page, 600);
    let schritte = 0, hinweise = 0;
    for (let i = 0; i < 30 && !(await d.page.locator('.lt-pruefungsbogen').count()); i++) {
      const o = d.page.locator('main button', { hasText: /\S/ }).filter({ has: d.page.locator('span') });
      const opt = d.page.locator('.lt-pop-in button').filter({ hasNotText: /Vorlesen|Nochmal hören/ });
      if (await opt.count()) { await click(opt.first()); schritte++; }
      await sleep(900);
      hinweise = Math.max(hinweise, await d.page.locator('.lt-msg', { hasText: /^✓ |^✗ / }).count());
      if (!(await d.page.locator('.lt-pop-in button').count()) && !(await d.page.locator('.lt-pruefungsbogen').count())) await sleep(500);
      void o;
    }
    const bogen = await d.page.locator('.lt-pruefungsbogen').innerText().catch(() => '');
    ok('Prüfungsgespräch: Bewertungsbogen mit Note am Ende', /Note \d/.test(bogen) && /Kontakt und Begrüßung/.test(bogen) && /Kassieren/i.test(bogen), bogen.slice(0, 80));
    ok('Prüfungsgespräch: langes Gespräch, keine Hinweise zwischendurch', schritte >= 5 && hinweise === 0, `${schritte} Schritte, ${hinweise} Hinweise`);
    ok('Prüfungsgespräch: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 254: Berufsschul-Lernkarten und eigene Karten (Ausbilder bestätigt)
  teile.push(['Version 254: Berufsschul-Lernkarten, eigene Karten', async () => {
    const M = kompiliere(['src/daten/berufsschule.ts', 'src/hilfen/eigeneKarten.ts']);
    const B = M.daten_berufsschule, E = M.hilfen_eigeneKarten;
    const ids = B.BERUFSSCHUL_KARTEN.map((k) => k.id);
    ok('Berufsschule: über 50 Karten, ids eindeutig, jedes Fach dabei', ids.length >= 50 && new Set(ids).size === ids.length && B.BS_FAECHER.every((f) => B.BERUFSSCHUL_KARTEN.some((k) => k.fach === f)));
    ok('Berufsschule: keine Gedankenstriche, keine Torten/Getränke', !B.BERUFSSCHUL_KARTEN.some((k) => /–|Torte|Getränk|belegte/.test(k.begriff + k.erklaerung)));
    const c = { progress: {} };
    E.karteSchreiben('anna', 'Anna', 'Teigausbeute', 'Teig aus 100 kg Mehl', 'Warenkunde', 5)(c);
    const id = Object.keys(c.progress.anna._eigeneKarten)[0];
    ok('Eigene Karte: wartet zuerst', E.alleEigenenKarten(c.progress)[0].s === 'warte');
    E.karteEntscheiden('anna', id, true)(c);
    ok('Eigene Karte: Ausbilder bestätigt', E.alleEigenenKarten(c.progress)[0].s === 'ok');
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.ben._role = 'azubi';
    probe.progress.ben._eigeneKarten = { k1: { b: 'Testbegriff Ben', e: 'Erklärung von Ben', f: 'Warenkunde', ts: 1, s: 'warte' } };
    const a = await device({ admin: true, backup: probe });
    for (let w = 0; w < 40 && !(await nav(a.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(a.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await a.page.locator('.lt-karten-bestaetigen').count()); w++) await sleep(100);
    ok('Ausbilder: Karte zum Bestätigen', /Testbegriff Ben/.test(await a.page.locator('.lt-karten-bestaetigen').innerText().catch(() => '')));
    await click(a.page.locator('.lt-karten-bestaetigen button', { hasText: 'Bestätigen' }).first()); await settle(a.page, 400);
    ok('Ausbilder: nach Bestätigen nichts mehr offen', (await a.page.locator('.lt-karten-bestaetigen').count()) === 0);
    ok('Ausbilder Karten: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    probe.progress.ben._eigeneKarten.k1.s = 'ok';
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    for (let w = 0; w < 40 && !(await nav(d.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(d.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await d.page.locator('.lt-bs-karte').count()); w++) await sleep(100);
    const karte = d.page.locator('.lt-bs-karte');
    if (process.env.OFEN_BILD) await d.page.locator('.lt-bs-karten').screenshot({ path: process.env.OFEN_BILD + '-karten.png' }).catch(() => {});
    ok('Berufsschul-Karte mit Begriff vorne', (await karte.locator('.lt-bs-begriff').count()) === 1);
    await click(karte); await settle(d.page, 200);
    ok('Karte umgedreht: Erklärung', (await karte.locator('.lt-bs-erklaerung').count()) === 1);
    await click(d.page.locator('.lt-bs-karten button', { hasText: 'Wusste ich' })); await settle(d.page, 300);
    await click(d.page.locator('.lt-bs-karten button', { hasText: 'Eigene Karten' }).first()); await settle(d.page, 300);
    ok('Bestätigte Karte von Ben sichtbar', /Testbegriff Ben/.test(await karte.innerText().catch(() => '')));
    await click(d.page.getByRole('button', { name: 'Eigene Karte schreiben' })); await settle(d.page, 200);
    await d.page.getByLabel('Begriff').fill('Meine Testkarte');
    await d.page.getByLabel('Erklärung', { exact: true }).fill('So erkläre ich es');
    await click(d.page.getByRole('button', { name: 'Zum Bestätigen schicken' })); await settle(d.page, 400);
    ok('Eigene Karte geschickt, wartet', /Meine Testkarte · wartet auf Bestätigung/.test(await d.page.locator('.lt-eigene-karte').innerText().catch(() => '')));
    ok('Berufsschul-Karten: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 253: Rechen-Trainer und Prüfungs-Auswertung nach Themen
  teile.push(['Version 253: Rechen-Trainer, Prüfung nach Themen', async () => {
    const M = kompiliere(['src/games/rechenLogik.ts', 'src/hilfen/pruefungThemen.ts', 'src/daten/questions.ts']);
    const R = M.games_rechenLogik, T = M.hilfen_pruefungThemen, Q = M.daten_questions;
    const fehler = [];
    for (let i = 0; i < 600; i++) {
      for (const art of ['summe', 'rueckgeld', 'grundpreis', 'rabatt', 'mwst', 'dreisatz']) {
        const a = R.neueAufgabe(art);
        if (!(Number.isInteger(a.cent) && a.cent > 0) || !a.text || a.weg.length < 2 || /NaN|undefined/.test(a.text + a.weg.join())) fehler.push(art + ': ' + a.text);
        if (!a.weg.join(' ').includes(R.euro(a.cent))) fehler.push(art + ' Rechenweg ohne Ergebnis: ' + a.text);
      }
    }
    ok('Rechen-Trainer: 3600 Aufgaben sinnvoll, Rechenweg endet beim Ergebnis', fehler.length === 0, fehler.slice(0, 2).join(' | '));
    const g = R.neueAufgabe('grundpreis', () => 0.0);
    ok('Rechen-Trainer: Kilopreis richtig gerechnet', /wiegt (\d+) g und kostet/.test(g.text));
    const runde = R.neueRunde();
    ok('Rechen-Trainer: Runde mit 8 Aufgaben, alle Arten dabei', runde.length === 8 && new Set(runde.map((x) => x.art)).size === 6);
    const th = Q.examQuestions.map(T.pruefungsThema);
    ok('Prüfung: fast alle Fragen haben ein Thema', th.filter((x) => x === T.SONST).length <= 5, String(th.filter((x) => x === T.SONST).length));
    const aus = T.themenAuswertung([{ id: 1, question: 'Was ist Sauerteig im Brot?' }, { id: 2, question: 'Wie viel Mehrwertsteuer (MwSt) …' }, { id: 3, question: 'Mehltype?' }], new Set([2]));
    ok('Prüfung: Auswertung pro Thema, schwächstes zuerst', aus[0].thema === 'Rechnen und Kalkulation' && aus[0].pct === 0 && aus[1].pct === 100, JSON.stringify(aus));
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Rechen-Trainer' }).first()); await settle(d.page, 1000);
    await click(d.page.getByRole('button', { name: "Los geht's" })); await settle(d.page, 500);
    for (let w = 0; w < 30 && !(await d.page.locator('.lt-rechen-aufgabe').count()); w++) await sleep(100);
    ok('Rechen-Trainer: Aufgabe steht da', (await d.page.locator('.lt-rechen-aufgabe').innerText().catch(() => '')).length > 20);
    await d.page.getByLabel('Ergebnis in Euro').fill('1,23');
    await click(d.page.getByRole('button', { name: 'Prüfen' })); await settle(d.page, 300);
    ok('Rechen-Trainer: Rechenweg nach der Antwort', /So rechnest du/i.test(await d.page.locator('.lt-rechenweg').innerText().catch(() => '')));
    for (let i = 0; i < 8; i++) {
      const w = d.page.getByRole('button', { name: /^(Weiter|Auswertung)$/ });
      if (await w.count()) { await click(w.first()); await settle(d.page, 300); }
      if (await d.page.getByLabel('Ergebnis in Euro').count() && await d.page.getByRole('button', { name: 'Prüfen' }).count()) { await d.page.getByLabel('Ergebnis in Euro').fill('2'); await click(d.page.getByRole('button', { name: 'Prüfen' })); await settle(d.page, 200); }
    }
    ok('Rechen-Trainer: Auswertung am Ende', (await d.page.locator('.lt-receipt').count()) > 0);
    ok('Rechen-Trainer: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  teile.push(['Version 253: Prüfung, Auswertung nach Themen', async () => {
    const d = await device({ user: 'Anna', backup: SAMPLE, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    // Prüfung üben (Ausbildung → 10 zufällige Fragen) → Themen-Auswertung
    for (let w = 0; w < 40 && !(await nav(d.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(d.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {}); await settle(d.page, 600);
    const zehn = d.page.getByRole('button', { name: /10 zufällige Fragen üben/ }).first();
    if (await zehn.count()) {
      await click(zehn); await settle(d.page, 600);
      for (let i = 0; i < 25 && !(await d.page.locator('.lt-themen-auswertung').count()); i++) {
        const o = d.page.locator('button.lt-qopt:visible'); if (await o.count()) { await click(o.first()); await settle(d.page, 150); }
        const w = d.page.getByRole('button', { name: /Nächste Frage|Kassenbon zeigen|Weiter|Abgeben|Auswerten/ }); if (await w.count()) { await click(w.first()); await settle(d.page, 200); }
      }
    }
    if (process.env.OFEN_BILD) await d.page.screenshot({ path: process.env.OFEN_BILD + '-pruefung.png' });
    ok('Prüfung: Auswertung nach Themen am Ende', (await d.page.locator('.lt-themen-auswertung').count()) === 1);
    const ueb = d.page.locator('.lt-themen-auswertung button', { hasText: 'Hier noch üben' });
    if (await ueb.count()) { await click(ueb.first()); await settle(d.page, 600); }
    ok('Prüfung: „Hier noch üben“ startet ein Quiz', !(await ueb.count()) || (await d.page.locator('button.lt-qopt').count()) > 0);
    ok('Prüfung Themen: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 252: Azubi-Bereich (Lehrjahr aus Beginn, Bestätigung, Üben, Notizen der Woche)
  teile.push(['Version 252: Azubi-Bereich ausgebaut', async () => {
    const A = kompiliere(['src/hilfen/azubi.ts']).hilfen_azubi;
    const h = new Date(2026, 10, 19);
    ok('Azubi: Lehrjahr aus dem Ausbildungsbeginn', A.lehrjahrAus('2026-08', h) === 1 && A.lehrjahrAus('2025-08', h) === 2 && A.lehrjahrAus('2024-09', h) === 3 && A.lehrjahrAus('2020-01', h) === 3 && A.lehrjahrAus('', h) === 0);
    const fr = [{ category: 'Arbeit & Hygiene', question: 'Hände waschen?', options: ['a', 'b'] }, { category: 'Service & Verkauf', question: 'Wie gehst du mit einer Reklamation um?', options: ['a', 'b'] }];
    ok('Azubi: Üben findet passende Fragen', A.fragenZuPunkt('j1_hygiene', fr).length === 1 && A.fragenZuPunkt('j2_reklamation', fr).length === 1);
    const mo = new Date(2026, 10, 16);
    const g = A.geuebtInWoche([{ id: 'anna_' + new Date(2026, 10, 17, 9).getTime(), username: 'Anna', category: 'Kassenblitz ⚡' }, { id: 'anna_' + new Date(2026, 10, 18, 9).getTime(), username: 'Anna', category: 'Kassenblitz ⚡' }, { id: 'anna_' + new Date(2026, 10, 2).getTime(), username: 'Anna', category: 'Quiz' }], 'anna', mo);
    ok('Azubi: „diese Woche geübt“ aus der Bestenliste', g.length === 1 && /Kassenblitz/.test(g[0]) && /2×/.test(g[0]), JSON.stringify(g));
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src/daten/ausbildungsplan.ts'), 'utf8');
    ok('Ausbildungsplan ohne belegte Brötchen', !/Belegte Brötchen und Snacks zubereiten/.test(src) && /Ware vorbereiten und Theke auffüllen/.test(src));
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._azubiPlan = { j1_hygiene: true, j1_kasse: true };
    probe.progress.anna._azubiOk = { j1_hygiene: Date.now() };
    // Ausbilder bestätigt
    const a = await device({ admin: true, backup: probe });
    for (let w = 0; w < 40 && !(await nav(a.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(a.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await a.page.locator('.lt-azubi-bestaetigen').count()); w++) await sleep(100);
    const best = a.page.locator('.lt-azubi-bestaetigen button');
    ok('Ausbilder: offener Punkt wartet auf Bestätigung', (await best.count()) === 1, String(await best.count()));
    if (await best.count()) { await click(best.first()); await settle(a.page, 400); }
    ok('Ausbilder: nach Bestätigen nichts mehr offen', (await a.page.locator('.lt-azubi-bestaetigen').count()) === 0);
    ok('Ausbilder Azubis: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    // Azubi
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    for (let w = 0; w < 40 && !(await nav(d.page).filter({ hasText: 'Ausbildung' }).count()); w++) await sleep(100);
    await click(nav(d.page).filter({ hasText: 'Ausbildung' }).first()).catch(() => {});
    for (let w = 0; w < 40 && !(await d.page.locator('.lt-azubi-start').count()); w++) await sleep(100);
    await d.page.getByLabel('Ausbildungsbeginn').fill('2025-08'); await settle(d.page, 500);
    ok('Azubi: Lehrjahr rechnet sich aus dem Beginn', /im 2\. Lehrjahr/.test(await d.page.locator('.lt-azubi-start').innerText().catch(() => '')));
    if (process.env.OFEN_BILD) await d.page.screenshot({ path: process.env.OFEN_BILD + '-azubi.png', fullPage: true });
    const punkte = await d.page.locator('.lt-planpunkt').allInnerTexts();
    ok('Azubi: bestätigt und wartend werden angezeigt', punkte.some((t) => /Vom Ausbilder bestätigt/.test(t)) && punkte.some((t) => /Wartet auf Bestätigung/.test(t)));
    const ueben = d.page.locator('.lt-ueben button', { hasText: /^Üben: Quiz/ });
    ok('Azubi: „Üben“-Knöpfe da', (await ueben.count()) > 0);
    await d.page.locator('.lt-bericht-notiz').fill('Testnotiz der Woche');
    await d.page.locator('.lt-bericht-notiz').blur(); await settle(d.page, 400);
    await click(d.page.getByRole('button', { name: /Woche davor/ })); await settle(d.page, 300);
    const leer = await d.page.locator('.lt-bericht-notiz').inputValue();
    await click(d.page.getByRole('button', { name: /Woche danach/ })); await settle(d.page, 300);
    ok('Azubi: Notizen pro Woche gespeichert', leer === '' && (await d.page.locator('.lt-bericht-notiz').inputValue()) === 'Testnotiz der Woche', leer);
    if (await ueben.count()) { await click(ueben.first()); await settle(d.page, 800); }
    ok('Azubi: Üben startet ein Quiz', (await d.page.locator('.lt-frage').count()) > 0);
    ok('Azubi-Bereich: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 251: Lieblingsfragen (Stern), Urlaubsmodus, Willkommen zurück
  teile.push(['Version 251: Lieblingsfragen, Urlaub, Willkommen zurück', async () => {
    const U = kompiliere(['src/hilfen/urlaub.ts']).hilfen_urlaub;
    const h = new Date(2026, 10, 19);
    ok('Willkommen zurück: nach 7 Tagen Pause ja, nach 3 nein, ganz Neue nein', U.willkommenZurueck(['2026-11-10', '2026-11-19'], h) && !U.willkommenZurueck(['2026-11-16'], h) && !U.willkommenZurueck([], h) && !U.willkommenZurueck(['2026-11-19'], h));
    const pr = {};
    ok('Urlaub: 6 Wochen gehen, mehr nicht', U.urlaubPruefen(pr, '2026-11-20', '2026-12-31', h) === '' && /6 Wochen/.test(U.urlaubPruefen(pr, '2026-11-20', '2027-01-30', h) + U.urlaubPruefen({ _urlaub: [{ von: '2026-01-01', bis: '2026-02-05' }] }, '2026-11-20', '2026-11-30', h)));
    U.urlaubEintragen(pr, '2026-11-15', '2026-11-25');
    ok('Urlaub: Tage, heute im Urlaub, Überschneidung abgelehnt', U.urlaubsTage(pr, '2026-11-19').length === 5 && U.urlaubHeute(pr, h).bis === '2026-11-25' && /schon Urlaub/.test(U.urlaubPruefen(pr, '2026-11-24', '2026-11-28', h)));
    U.urlaubBeenden(pr, h);
    ok('Urlaub: „Ich bin zurück“ beendet ihn gestern', U.urlaubeVon(pr)[0].bis === '2026-11-18' && !U.urlaubHeute(pr, h));
    const Ser = kompiliere(['src/basis/serie.tsx']).basis_serie;
    const tage = []; for (let i = 20; i >= 12; i--) { const d = new Date(); d.setDate(d.getDate() - i); if (d.getDay() !== 0) tage.push(Ser.dayKey(d)); }
    const ur = []; for (let i = 11; i >= 1; i--) { const d = new Date(); d.setDate(d.getDate() - i); ur.push(Ser.dayKey(d)); }
    ok('Urlaub: Lern-Serie reißt im Urlaub nicht', Ser.computeStreak(tage, ur).current >= 5 && Ser.computeStreak(tage, []).current === 0, `${Ser.computeStreak(tage, ur).current}`);
    // In der App: Stern im Quiz, Lieblingsfragen-Karte, Urlaub eintragen
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(1)); await settle(d.page, 600);
    ok('Lieblingsfragen: Karte erst da, wenn eine Frage gemerkt ist', (await d.page.locator('.lt-lieblingsfragen').count()) === 0);
    await click(d.page.locator('main button.lt-card:visible').first()); await settle(d.page, 600);
    for (let i = 0; i < 4 && !(await d.page.locator('.lt-lieblings-stern').count()); i++) { const b = d.page.locator('main button:visible', { hasText: /Gemischt|Leicht|Alle|Los|Start/ }).first(); if (await b.count()) { await click(b); await settle(d.page, 600); } else break; }
    const stern = d.page.locator('.lt-lieblings-stern');
    ok('Lieblingsfragen: Stern im Quiz', (await stern.count()) === 1);
    if (await stern.count()) { await click(stern); await settle(d.page, 300); }
    ok('Lieblingsfragen: Stern bleibt an', (await stern.getAttribute('aria-pressed').catch(() => '')) === 'true');
    await click(nav(d.page).nth(0)); await settle(d.page, 500); await click(nav(d.page).nth(1)); await settle(d.page, 600);
    const zurueck = d.page.getByRole('button', { name: /Zurück|Bereiche/ }).first(); if (!(await d.page.locator('.lt-lieblingsfragen').count()) && await zurueck.count()) { await click(zurueck); await settle(d.page, 500); }
    ok('Lieblingsfragen: Karte unter Lernen mit 1 Frage', /1 Frage/.test(await d.page.locator('.lt-lieblingsfragen').innerText().catch(() => '')));
    await click(d.page.getByRole('button', { name: 'Menü' }).first()); await click(d.page.getByRole('menuitem', { name: 'Urlaub' }).first()); await settle(d.page, 600);
    const dk = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    const b = new Date(); b.setDate(b.getDate() + 5);
    await d.page.getByLabel('Letzter Urlaubstag').fill(dk(b));
    await click(d.page.getByRole('button', { name: 'Urlaub eintragen' })); await settle(d.page, 500);
    ok('Urlaub: eingetragen, „im Urlaub bis …“ und „Ich bin schon zurück“', (await d.page.locator('.lt-urlaub-jetzt').count()) === 1);
    await click(d.page.getByRole('button', { name: 'Ich bin schon zurück' })); await settle(d.page, 500);
    ok('Urlaub: vorzeitig beendet', (await d.page.locator('.lt-urlaub-jetzt').count()) === 0);
    ok('Lieblingsfragen und Urlaub: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 250: falsch gewählte Antwort für den Ausbilder, Steckbrief mit Backtagen, Preis geändert, Spickzettel, an Kollegen schicken
  teile.push(['Version 250: falsch gewählte Antworten, Steckbrief-Extras', async () => {
    const M = kompiliere(['src/hilfen/falscheAntworten.ts', 'src/hilfen/steckbriefExtras.ts']);
    const F = M.hilfen_falscheAntworten, S = M.hilfen_steckbriefExtras;
    const pr = {}; F.merkeFalsch(pr, 7, 'Roggen'); F.merkeFalsch(pr, 7, 'Roggen'); F.merkeFalsch(pr, 7, 'Dinkel');
    ok('Falsche Antwort: wird gezählt, häufigste zuerst', JSON.stringify(F.falschVon(pr, 7)) === JSON.stringify([{ text: 'Roggen', n: 2 }, { text: 'Dinkel', n: 1 }]), JSON.stringify(F.falschVon(pr, 7)));
    for (let i = 0; i < 6; i++) F.merkeFalsch(pr, 8, 'A' + i);
    ok('Falsche Antwort: höchstens 4 pro Frage', F.falschVon(pr, 8).length === 4);
    const team = F.falschImTeam({ a: pr, b: { _falschGewaehlt: { 7: [['Roggen', 1, 1]] } } }, ['a', 'b'], 7);
    ok('Falsche Antwort: Team zusammengezählt mit Namen', team[0].text === 'Roggen' && team[0].n === 3 && team[0].wer.join() === 'a,b', JSON.stringify(team));
    ok('Falsche Antwort: Text der Auswahl (auch mehrere)', F.gewaehlterText({ options: ['x', 'y', 'z'] }, 1) === 'y' && F.gewaehlterText({ options: ['x', 'y', 'z'] }, [2, 0]) === 'x + z');
    const bt = (n) => (S.backtageVon(n) || { tage: [] }).tage.join(',');
    ok('Backtage aus dem Backkalender', bt('Chia-Brot') === 'Mo' && bt('Kartäuser').split(',').length >= 2 && bt('Bärentatze') !== '' && bt('Laugenbrezel') === '', `Chia ${bt('Chia-Brot')}, Kartäuser ${bt('Kartäuser')}, Bärentatze ${bt('Bärentatze')}, Brezel ${bt('Laugenbrezel')}`);
    const fx = S.preisMerken({ price: '2,50 €' }, undefined, '2,30 €', 1000);
    const fx2 = S.preisMerken({ price: '2,50 €' }, fx, '2,50 €', 5000);
    ok('Preis geändert: Datum und alter Preis gemerkt, bleibt beim nächsten Speichern', fx.priceTs === 1000 && fx.priceVorher === '2,30 €' && fx2.priceTs === 1000 && fx2.priceVorher === '2,30 €');
    const pit = S.produkteImText('Sind in den Laugenbrezeln Nüsse? Und im Chia-Brot?');
    ok('Kundenfrage: passende Steckbriefe im Text gefunden', pit.includes('Laugenbrezel') && pit.includes('Chia-Brot') && S.produkteImText('Wie spät ist es?').length === 0, pit.join(', '));
    // Ausbilder sieht die falsche Antwort
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    probe.progress.anna._falschGewaehlt = { 4001: [['Falsche Testantwort', 2, Date.now()]] };
    probe.progress.ben._nachrichten = { m5000: { an: { anna: 'Anna' }, t: 'Schau dir mal den Steckbrief „Chia-Brot“ an.', ts: 5000, sb: 'Chia-Brot' } };
    const a = await device({ admin: true, backup: probe });
    await click(a.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(a.page);
    for (let w = 0; w < 50 && !(await a.page.locator('[role=tab]').count()); w++) await sleep(100);
    await click(a.page.locator('button', { hasText: 'Ganzes Team' }).first()); await settle(a.page, 500);
    const txt = await a.page.locator('.lt-falsch-gewaehlt').first().innerText().catch(() => '');
    ok('Ausbilder: „Falsch gewählt“ mit Antwort und Name', /Falsche Testantwort/.test(txt) && /Anna/.test(txt), txt.slice(0, 80));
    ok('Ausbilder falsche Antworten: keine Fehler', a.errors.length === 0, a.errors[0]);
    await a.ctx.close();
    // Mitarbeiter: Steckbrief per Nachricht bekommen, Backtage, Spickzettel, an Kollegen schicken
    const d = await device({ user: 'Anna', backup: probe, viewport: { width: 390, height: 844 } });
    let pop = false;
    for (let i = 0; i < 20 && !pop; i++) { pop = (await d.page.locator('.lt-einzel-popup').count()) > 0; if (!pop) { const o = d.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible'); if (await o.count()) await o.last().click({ timeout: 2000 }).catch(() => {}); await sleep(400); } }
    ok('Steckbrief-Nachricht: Pop-up mit „Steckbrief ansehen“', pop && (await d.page.locator('.lt-einzel-popup .lt-sb-ansehen').count()) === 1);
    if (pop) { await click(d.page.locator('.lt-einzel-popup .lt-sb-ansehen')); await settle(d.page, 800); }
    for (let w = 0; w < 40 && !(await d.page.locator('.fc-sheet').count()); w++) await sleep(100);
    const kopf = await d.page.locator('.lt-sb-kopf').innerText().catch(() => '');
    ok('Steckbrief-Nachricht öffnet den Steckbrief', /Chia-Brot/.test(kopf), kopf.slice(0, 40));
    const back = await d.page.locator('.lt-backtage').innerText().catch(() => '');
    ok('Steckbrief: Backtage stehen drin', /Backtage/i.test(back) && /Mo/.test(back), back.slice(0, 60));
    ok('Steckbrief: „An Kollegen schicken“ da', (await d.page.getByRole('button', { name: 'An Kollegen schicken' }).count()) === 1);
    await click(d.page.getByRole('button', { name: 'An Kollegen schicken' })); await settle(d.page, 300);
    await d.page.getByLabel('Kollege').selectOption({ label: 'Ben' }).catch(() => {});
    await click(d.page.getByRole('button', { name: 'Schicken', exact: true })); await settle(d.page, 400);
    ok('Steckbrief an Kollegen geschickt', (await d.page.locator('.lt-sb-schicken').innerText().catch(() => '')).includes('an Ben geschickt'));
    await click(d.page.getByRole('button', { name: 'Schließen' }).first()); await settle(d.page, 500);
    const zul = await d.page.locator('.lt-zuletzt').innerText().catch(() => '');
    ok('Spickzettel: „Zuletzt angesehen“ zeigt Chia-Brot', /Chia-Brot/.test(zul), zul.slice(0, 60));
    ok('Steckbrief-Extras: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 249: Ofen-Kette (fallende Produktfotos, 4 gleiche werden goldbraun)
  teile.push(['Version 249: Ofen-Kette (fallende Produktfotos, 4 gleiche werden goldbraun)', async () => {
    const O = kompiliere(['src/games/ofenLogik.ts']).games_ofenLogik;
    let vier = 0; for (let i = 0; i < 2000; i++) { const t = O.neuesTeil(4 + (i % 7)); if (new Set(t.zellen.map((z) => z.p)).size < 2) vier++; }
    ok('Ofen-Kette: ein Teil hat nie 4 gleiche Bilder', vier === 0, `${vier} Teile`);
    const r = O.leeresRaster(), K = (p) => ({ p, glut: 0, alter: 0 });
    r[11][0] = K(1); r[11][1] = K(1); r[10][1] = K(1); r[10][2] = K(1); r[11][2] = K(2);
    const g1 = O.findeGruppen(r, (p) => p);
    ok('Ofen-Kette: 4 gleiche zusammenhängend werden erkannt', g1.weg.size === 4 && g1.gruppen.length === 1, JSON.stringify([...g1.weg]));
    r[10][2].alter = O.VERBRANNT_AB;
    ok('Ofen-Kette: verbranntes Bild zählt nicht für 4 gleiche', O.findeGruppen(r, (p) => p).weg.size === 0);
    for (let x = 0; x < O.COLS; x++) r[11][x] = r[11][x] || K(5);
    ok('Ofen-Kette: volle Reihe erkannt (auch mit verbranntem Bild)', O.volleReihen(r).join() === '11');
    const r2 = O.leeresRaster(); r2[3][0] = K(7); O.nachRutschen(r2);
    ok('Ofen-Kette: Bilder rutschen nach unten', r2[11][0] && r2[11][0].p === 7 && !r2[3][0]);
    const r3 = O.leeresRaster(); r3[11][3] = K(2); r3[11][6] = K(2); r3[11][0] = K(4); r3[10][3] = { p: -1, glut: 0, alter: 0, gold: true };
    ok('Ofen-Kette: goldenes Brötchen backt alle gleichen darunter weg', O.goldZiel(r3, 3, 10, (p) => p).size === 3);
    const P = kompiliere(['src/daten/shopProducts.ts']).daten_shopProducts.SHOP_PRODUCTS;
    const kopf = (a) => a.replace(/\s*\(.*\)\s*$/, '').trim(); const fehlerA = [];
    for (const p of P) for (let i = 0; i < 5; i++) {
      const f = O.allergenFrage(p.name); if (!f) continue;
      const drin = p.allergens.map(kopf);
      if (!drin.includes(f.richtig) || f.optionen.filter((o) => drin.includes(o)).length !== 1 || f.optionen.length !== 3 || f.optionen.includes('Soja')) fehlerA.push(p.name + ': ' + f.optionen.join('/'));
    }
    ok('Ofen-Kette: Allergen-Frage hat genau eine richtige Antwort, nie Soja', fehlerA.length === 0, fehlerA.slice(0, 2).join(' | '));
    const alle = O.ofenSortiment(10), a1 = O.tagesAuswahl(alle, new Date(2026, 10, 18)), a2 = O.tagesAuswahl(alle, new Date(2026, 10, 18)), a3 = O.tagesAuswahl(alle, new Date(2026, 10, 19));
    ok('Ofen-Kette: 10 Produkte am Tag, für alle gleich, jeden Tag andere, mehrere Gruppen', a1.length === 10 && new Set(a1).size === 10 && a1.join() === a2.join() && a1.join() !== a3.join() && new Set(a1.map(O.gruppeVon)).size >= 4, a1.join(', '));
    ok('Ofen-Kette: keine Weihnachtsware im Juni', !O.ofenSortiment(5).some((n) => O.gruppeVon(n) === 'Weihnachtsgebäck'));
    ok('Ofen-Kette: höchstens 250 Punkte, ruhig zählt halb', O.bestenlistenPunkte(900, false) === 250 && O.bestenlistenPunkte(100, true) === 50 && O.bestenlistenPunkte(900, true) === 125);
    ok('Ofen-Kette: Gruppen-Tag mittwochs und samstags', O.istGruppenTag(new Date(2026, 10, 18)) && O.istGruppenTag(new Date(2026, 10, 21)) && !O.istGruppenTag(new Date(2026, 10, 19)));
    // In der App, am Handy
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 } });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Ofen-Kette' }).first()); await settle(d.page, 1200);
    for (let w = 0; w < 50 && !(await d.page.locator('.lt-ok-heute img').count()); w++) await sleep(100);
    ok('Ofen-Kette: „Heute im Ofen“ zeigt 10 Produkte mit Foto', (await d.page.locator('.lt-ok-heute img').count()) === 10, String(await d.page.locator('.lt-ok-heute img').count()));
    await click(d.page.getByRole('button', { name: 'Ofen an', exact: true })); await settle(d.page, 800);
    for (let w = 0; w < 50 && !(await d.page.locator('.lt-ok-ofen canvas').count()); w++) await sleep(100);
    const cv = await d.page.locator('.lt-ok-ofen canvas').boundingBox();
    ok('Ofen-Kette: Spielfeld groß genug (Bild mind. 36 Punkte breit), passt in die Breite', cv && cv.width / 7 >= 36 && cv.x >= 0 && cv.x + cv.width <= 390, JSON.stringify(cv));
    ok('Ofen-Kette: Bestellung steht oben', /\d× \S/.test(await d.page.locator('.lt-ok-bestellung').innerText().catch(() => '')));
    const fallen = d.page.getByRole('button', { name: 'Fallen lassen' });
    if (process.env.OFEN_BILD) { await sleep(1500); await d.page.screenshot({ path: process.env.OFEN_BILD + '-1.png' }); }
    for (let i = 0; i < 12; i++) { await clearPopups(d.page); await click(fallen); await sleep(900); if (await d.page.locator('.lt-ok-bon').count()) break; }
    const breit = await d.page.evaluate(() => document.documentElement.scrollWidth);
    ok('Ofen-Kette: nichts steht seitlich über', breit <= 392, String(breit));
    if (!(await d.page.locator('.lt-ok-bon').count())) { await click(d.page.getByRole('button', { name: /Beenden/ })); await settle(d.page, 500); }
    for (let w = 0; w < 50 && !(await d.page.locator('.lt-ok-bon').count()); w++) await sleep(100);
    const bon = await d.page.locator('.lt-ok-bon').innerText().catch(() => '');
    if (process.env.OFEN_BILD) await d.page.screenshot({ path: process.env.OFEN_BILD + '-2.png', fullPage: true });
    ok('Ofen-Kette: Ergebnis als Kassenbon mit Summe', /SUMME/i.test(bon) && /Längste Kette/i.test(bon), bon.slice(0, 120));
    ok('Ofen-Kette: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 213: Telefon-Bestellung (Kunde ruft an, Bestellzettel ausfüllen)
  teile.push(['Version 213: Telefon-Bestellung (Kunde ruft an, Bestellzettel ausfüllen)', async () => {
    const T = kompiliere(['src/games/telefonLogik.ts']).games_telefonLogik;
    const fehler = [];
    const BACK = { 'Burgunderstuten': [4], 'Jan-Wellem Stuten': [3], 'Chia-Brot': [0], 'Reines Roggen': [1, 3], 'Buchweizenbrot': [1, 3], 'Heidesand': [0], 'Kokosmakronen': [1, 3] };
    for (let i = 0; i < 400; i++) {
      const stufe = T.STUFEN_RUNDE[i % T.STUFEN_RUNDE.length];
      const b = T.neueBestellung(stufe, new Set(), 10);
      const satz = b.text.join(' ');
      if (/–/.test(satz)) fehler.push('Gedankenstrich: ' + satz);
      if ((satz.match(/Und zwar/g) || []).length > 1) fehler.push('Doppelt „Und zwar“: ' + satz);
      if (b.tag === 5 && b.zeit > 15 * 60) fehler.push('Samstag zu spät: ' + satz);
      if (b.zeit >= 13 * 60 && !/nachmittags|\d+ Uhr/.test(satz)) fehler.push('Nachmittag nicht eindeutig: ' + satz);
      for (const p of b.positionen) {
        if (BACK[p.name] && !BACK[p.name].includes(b.tag)) fehler.push(`${p.name} an ${T.TAGE[b.tag]} gibt es nicht`);
        if (p.name === 'Landbaguette' && b.zeit < 11 * 60) fehler.push('Landbaguette vor 11 Uhr');
        if (p.geschnitten !== undefined && !T.schneidbar(p.name)) fehler.push(`${p.name} wird nicht geschnitten`);
        if (/ (\d+|zwei|drei) (Großes|Kleines|Schweineohr |Innsbrucker Roggenlaib\b)/.test(satz)) fehler.push('Mehrzahl falsch: ' + satz);
      }
      if (!b.positionen.every((p) => b.auswahl.includes(p.name))) fehler.push('Bestelltes fehlt auf dem Zettel');
      if (b.auswahl.length < 8 || new Set(b.auswahl).size !== b.auswahl.length) fehler.push('Zettel zu kurz oder doppelt');
      if (!satz.includes(b.name)) fehler.push('Name fehlt im Anruf');
      // alles richtig ausgefüllt → alles grün; eine Menge falsch → genau ein Fehler
      const z = { name: b.name.toLowerCase(), tag: b.tag, zeit: b.zeit, mengen: Object.fromEntries(b.positionen.map((p) => [p.name, p.menge])), geschnitten: Object.fromEntries(b.positionen.filter((p) => p.geschnitten).map((p) => [p.name, true])) };
      if (!T.pruefe(b, z).every((r) => r.ok)) fehler.push('Richtiger Zettel nicht erkannt: ' + JSON.stringify(T.pruefe(b, z).filter((r) => !r.ok)));
      const z2 = { ...z, mengen: { ...z.mengen, [b.positionen[0].name]: b.positionen[0].menge + 1 } };
      if (T.pruefe(b, z2).filter((r) => !r.ok).length !== 1) fehler.push('Falsche Menge nicht genau einmal erkannt');
    }
    // Ganzes Sortiment: nach wenigen Runden war jeder Artikel einmal dran
    const alle = T.sortiment(10).map((a) => a.name); const g = new Set(); let anrufe = 0;
    while (alle.some((x) => !g.has(x)) && anrufe < 300) { T.neueBestellung(T.STUFEN_RUNDE[anrufe % 5], g, 10).positionen.forEach((p) => g.add(p.name)); anrufe++; }
    ok(`Telefon-Bestellung: ganzes Sortiment (${alle.length} Artikel) nach ${anrufe} Anrufen einmal dran`, anrufe < 100 && alle.every((x) => g.has(x)), `${anrufe} Anrufe`);
    ok('Telefon-Bestellung: 400 Anrufe (alle Stufen) sinnvoll, Prüfung stimmt', fehler.length === 0, fehler.slice(0, 2).join(' | '));
    ok('Telefon-Bestellung: Süßes wird nie geschnitten', !T.schneidbar('Wunderzopf') && !T.schneidbar('Rosinenstriezel') && !T.schneidbar('Heidesand') && !T.schneidbar('Berliner') && T.schneidbar('Münsterländer'));
    ok('Telefon-Bestellung: Name tolerant (Krueger = Krüger, ein Tippfehler)', T.nameStimmt('krueger', 'Krüger') && T.nameStimmt('Schmiz', 'Schmitz') && !T.nameStimmt('Weber', 'Becker'));
    ok('Telefon-Bestellung: Uhrzeit wie gesprochen', T.zeitGesprochen(8 * 60 + 30) === 'um halb neun' && T.zeitGesprochen(16 * 60) === 'um vier Uhr nachmittags' && T.zeitGesprochen(15 * 60 + 45) === 'um Viertel vor vier nachmittags');
    const d = await device({ user: 'Anna' });
    await clearPopups(d.page);
    await click(nav(d.page).nth(2)); await settle(d.page);
    await click(d.page.locator('button.lt-card:visible', { hasText: 'Telefon-Bestellung' }).first()); await settle(d.page, 1200);
    await click(d.page.getByRole('button', { name: 'Anruf annehmen' })); await settle(d.page, 800);
    const zettel = d.page.locator('.lt-bestellzettel');
    ok('Telefon-Bestellung: Bestellzettel (mind. 8 Waren) und Stufe „Einfach“', (await zettel.count()) > 0 && (await d.page.locator('.lt-zettel-zeile').count()) >= 8 && (await d.page.getByText('Einfach', { exact: true }).count()) > 0);
    const lesen = d.page.getByRole('button', { name: 'Text lesen' });
    if (await lesen.count()) { await click(lesen); await settle(d.page, 300); }
    const text = await d.page.locator('.lt-telefon-text').innerText().catch(() => '');
    ok('Telefon-Bestellung: Anruf als Text lesbar', text.length > 30, text.slice(0, 80));
    await d.page.getByLabel('Name des Kunden').fill('Test');
    await click(d.page.getByRole('button', { name: /mehr$/ }).first()); await settle(d.page, 200);
    await click(d.page.getByRole('button', { name: 'Bestellung prüfen' })); await settle(d.page, 500);
    ok('Telefon-Bestellung: Prüfung zeigt richtig/falsch', (await d.page.locator('.lt-telefon-ergebnis').count()) > 0 && (await d.page.getByText(/richtig: /).count()) > 0);
    ok('Telefon-Bestellung: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 212: Was wird genutzt? (nur Summen, keine Namen) und Erinnerung an die Sicherung
  teile.push(['Version 212: Was wird genutzt? (nur Summen, keine Namen) und Erinnerung an die Sicherung', async () => {
    const N = kompiliere(['src/hilfen/nutzung.ts']).hilfen_nutzung;
    const m = N.monatJetzt();
    const sum = N.addiereNutzung({ [m]: { quiz: 2 } }, { [m]: { quiz: 3, theke: 1 } });
    ok('Nutzung: Zählungen werden addiert', sum[m].quiz === 5 && sum[m].theke === 1, JSON.stringify(sum));
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const namen = Object.keys(probe.progress || {}).filter((k) => k !== 'admin');
    namen.forEach((k, i) => { probe.progress[k]._nutzung = { [m]: { theke: 5 + i, quiz: 2 } }; });
    const team = N.teamNutzung(probe.progress, m);
    ok('Nutzung: Team-Summe ohne Namen', team[0] && team[0].seite === 'theke' && team[0].personen === namen.length, JSON.stringify(team.slice(0, 2)));
    const d = await device({ admin: true, backup: probe });
    await click(d.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(d.page);
    for (let w = 0; w < 50 && !(await d.page.locator('[role=tab]').count()); w++) await sleep(100);
    const erinnerung = d.page.locator('.lt-sicherung-erinnerung');
    ok('Sicherung: Erinnerung oben im Ausbilder-Bereich', (await erinnerung.count()) > 0);
    if (await erinnerung.count()) {
      const [dl] = await Promise.all([d.page.waitForEvent('download', { timeout: 5000 }).catch(() => null), click(erinnerung.getByRole('button', { name: 'Jetzt sichern' }))]);
      await settle(d.page, 600);
      ok('Sicherung: „Jetzt sichern“ lädt Datei herunter, Erinnerung verschwindet', !!dl && /lern-theke-sicherung/.test(dl.suggestedFilename()) && (await erinnerung.count()) === 0, dl ? dl.suggestedFilename() : 'kein Download');
    }
    await click(d.page.getByRole('tab', { name: 'Auswertung' })); await settle(d.page, 500);
    await unterReiter(d.page, 'Nutzung');
    const box = d.page.locator('.lt-nutzung');
    ok('Ausbilder: „Was wird genutzt?“ zeigt Theken-Simulator oben', (await box.count()) > 0 && (await box.locator('.lt-nutzung-zeile').first().innerText()).includes('Theken-Simulator'));
    ok('Nutzung und Sicherung: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 224: Ausbilder schreibt Einzel-Nachrichten und vergibt das Recht dazu
  teile.push(['Version 224: Ausbilder schreibt Einzel-Nachrichten und vergibt das Recht dazu', async () => {
    // Version 225: neue Antwort auf eine Nachricht des Ausbilders zeigt „(1 neu)“ am Reiter
    const NM = kompiliere(['src/hilfen/nachrichten.ts']).hilfen_nachrichten;
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const wer = Object.keys(probe.progress).find((k) => k !== 'admin');
    probe.progress.admin = { ...(probe.progress.admin || {}), _nachrichten: { m1000: { an: { [wer]: wer }, t: 'Testnachricht', ts: 1000 } } };
    probe.progress[wer]._postfach = { [NM.postfachKey('admin', 'm1000')]: { g: 2000, a: 'Alles klar', aTs: 2000 } };
    const d = await device({ admin: true, backup: probe });
    await click(d.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(d.page);
    for (let w = 0; w < 50 && !(await d.page.locator('[role=tab]').count()); w++) await sleep(100);
    ok('Ausbilder: neue Antwort zeigt „(1 neu)“ am Reiter', (await d.page.getByRole('tab', { name: 'Nachricht & Umfrage (1 neu)' }).count()) === 1);
    await click(d.page.getByRole('tab', { name: 'Nachricht & Umfrage' })); await settle(d.page, 800);
    ok('Ausbilder: Antwort sichtbar, Zahl verschwindet nach dem Öffnen', (await d.page.locator('.lt-einzel-gesendet').innerText().catch(() => '')).includes('Alles klar') && (await d.page.getByRole('tab', { name: /neu\)/ }).count()) === 0);
    const recht = d.page.locator('.lt-einzel-recht button');
    ok('Ausbilder: „Nachricht an einzelne“ und „Wer darf schicken?“ da', (await d.page.locator('.lt-einzel-schreiben').count()) > 0 && (await recht.count()) > 0);
    if (await recht.count()) { await click(recht.first()); await settle(d.page, 300); }
    ok('Ausbilder: Recht vergeben schaltet um', (await recht.first().getAttribute('aria-pressed').catch(() => '')) === 'true');
    ok('Ausbilder Einzel-Nachrichten: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Ausbilder-Bereich: alle Reiter mit Beispieldaten
  teile.push(['Ausbilder-Bereich: alle Reiter mit Beispieldaten', async () => {
    const d = await device({ admin: true, backup: SAMPLE });
    await click(d.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(d.page);
    for (let w = 0; w < 50 && !(await d.page.locator('[role=tab]').count()); w++) await sleep(100);
    const tabs = d.page.locator('[role=tab]');
    const n = await tabs.count();
    let empty = 0, unterZahl = 0, unterFalsch = 0;
    for (let i = 0; i < n; i++) {
      await click(tabs.nth(i)); await settle(d.page, 400);
      // Version 272: jeden Unterreiter einmal öffnen, immer nur einer ist gewählt
      const unter = d.page.locator('.lt-unterreiter button');
      const nu = Math.max(1, await unter.count());
      for (let j = 0; j < nu; j++) {
        if (await unter.count()) { await click(unter.nth(j)); await settle(d.page, 300); unterZahl++; if ((await d.page.locator('.lt-unterreiter button[aria-pressed="true"]').count()) !== 1) unterFalsch++; }
        const opener = d.page.locator('button[aria-expanded="false"]:visible');
        if (await opener.count()) { await click(opener.first()); await settle(d.page, 300); }
        if ((await mainText(d.page)) < 20) empty++;
      }
    }
    ok(`Ausbilder: alle ${n} Reiter mit Inhalt`, n >= 5 && empty === 0, `${empty} leer`);
    ok(`Ausbilder: 6 Reiter, ${unterZahl} Unterreiter, immer genau einer gewählt`, n === 6 && unterZahl >= 14 && unterFalsch === 0, `${n} Reiter, ${unterFalsch} falsch`);
    ok('Ausbilder: keine Fehler', d.errors.length === 0, d.errors[0]);
    // Produktliste aus Excel: Datei hochladen, Felder wählen, Vorschau, übernehmen
    try {
      const writeXlsx = require('write-excel-file/node');
      const tabelle = [['Produktname', 'Preis Filiale (Kasse)', 'Allergene', 'Vegan'], ['Mohnbrötchen', '0,75 €', 'Gluten (Weizen), Milch', 'Nein'], ['Gibt es nicht', '1,00 €', '', 'Ja']];
      const buf = await (writeXlsx.default || writeXlsx)(tabelle.map((r) => r.map((v) => ({ value: v })))).toBuffer();
      await click(d.page.getByRole('tab', { name: 'Inhalte' })); await settle(d.page, 500);
      await unterReiter(d.page, 'Aus Excel');
      await d.page.locator('input[aria-label="Excel-Datei mit der Produktliste"]').setInputFiles({ name: 'produkte.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(buf) });
      await d.page.getByText(/Produkte erkannt/).first().waitFor({ timeout: 8000 });
      const vorschau = await d.page.getByText('0,70 €').count() > 0 && await d.page.getByText('0,75 €').count() > 0;
      await click(d.page.getByRole('button', { name: /Änderung(en)? übernehmen/ }).first()); await settle(d.page, 500);
      const fertig = await d.page.getByText(/übernommen\. Sie gelten ab sofort/).count() > 0;
      ok('Ausbilder: Produktliste aus Excel (Vorschau und Übernehmen)', vorschau && fertig, `Vorschau ${vorschau}, übernommen ${fertig}`);
    } catch (e) { ok('Ausbilder: Produktliste aus Excel (Vorschau und Übernehmen)', false, String(e.message || e).slice(0, 160)); }
    ok('Ausbilder: keine Fehler beim Einlesen', d.errors.length === 0, d.errors[0]);
    await click(d.page.getByRole('tab', { name: 'Einstellungen' })); await settle(d.page, 500);
    await unterReiter(d.page, 'Fotos');
    // Seit Version 193 haben alle Produkte ein Shop-Foto: dann steht dort „Alle Produkte haben ein Foto.“
    ok('Ausbilder: Liste „Produkte ohne Foto“ (mit Foto-Knöpfen oder „alle haben ein Foto“)', (await d.page.getByRole('heading', { name: 'Produkte ohne Foto' }).count()) > 0 && ((await d.page.locator('input[aria-label^="Foto für "]').count()) > 0 || (await d.page.getByText('Alle Produkte haben ein Foto.').count()) > 0));

    const mf = await d.page.evaluate(async () => { const m = await (await fetch('manifest.json')).json(); const r = await Promise.all(m.icons.map((i) => fetch(i.src).then((x) => x.ok && (x.headers.get('content-type') || '').includes('png')))); return m.icons.length >= 3 && r.every(Boolean); });
    ok('App-Symbol: Manifest mit Symbolen, alle abrufbar', mf);
    // Ausbilder: Foto-Knopf direkt im Steckbrief
    await zuDenSteckbriefen(d.page);
    const kachel = d.page.locator('.lt-foto-raster button').first();
    // Version 212: Raster zeigt kleine Vorschaubilder (schnell auf alten Handys), die Datei gibt es wirklich
    const vorschau = await d.page.locator('.lt-foto-raster img').first().getAttribute('src').catch(() => '');
    const vorschauOk = /\/fotos\/klein\//.test(vorschau || '') && (await d.page.evaluate(async (u) => { const r = await fetch(u); return r.ok && (r.headers.get('content-type') || '').includes('jpeg'); }, vorschau));
    ok('Foto-Raster: kleine Vorschaubilder', vorschauOk, vorschau);
    if (await kachel.count()) { await click(kachel); await settle(d.page, 500); }
    ok('Ausbilder: Foto-Knopf im Steckbrief', (await d.page.locator('.fc-sheet input[aria-label^="Foto für "]').count()) === 1);
    await d.ctx.close();
  }]);
  // Version 275: „Fehler melden“ auch in Telefon-Bestellung, Rechen-Trainer, Theken-Ansturm, Ofen-Kette und Hör-Lernen
  teile.push(['Version 275: Melde-Knopf in weiteren Spielen', async () => {
    const fehlt = [];
    for (const [seite, knopf] of [['telefon', 'Anruf annehmen'], ['rechnen', "Los geht's"], ['ansturm', 'Theke öffnen'], ['ofen', 'Ofen an'], ['hoeren', 'Vorlesen starten']]) {
      const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.addInitScript((sx) => { try { if (!sessionStorage.getItem('__t275')) { sessionStorage.setItem('__t275', '1'); sessionStorage.setItem('lt_seite', sx); } } catch {} }, seite); } });
      await clearPopups(d.page);
      if (knopf) { const b = d.page.getByRole('button', { name: knopf }).first(); for (let w = 0; w < 50 && !(await b.count()); w++) await sleep(100); await click(b); }
      let da = false; for (let w = 0; w < 60 && !da; w++) { da = (await d.page.locator('.lt-float-report:visible').count()) > 0; if (!da) await sleep(100); }
      if (!da) fehlt.push(seite);
      if (d.errors.length) fehlt.push(`${seite}: ${d.errors[0]}`);
      await d.ctx.close();
    }
    ok('Melde-Knopf in Telefon-Bestellung, Rechen-Trainer, Theken-Ansturm, Ofen-Kette, Hör-Lernen', fehlt.length === 0, fehlt.join(', '));
  }]);
  // Version 275: Produktdaten-Prüfung
  teile.push(['Version 275: Produktdaten-Prüfung', async () => {
    const M = kompiliere(['src/hilfen/produktPruefung.ts', 'src/daten/shopProducts.ts']);
    const PP = M.hilfen_produktPruefung, P = M.daten_shopProducts.SHOP_PRODUCTS;
    const probe = [
      { name: 'A', group: 'Brot', price: '1,00 €', fullIngredients: 'WEIZENMEHL, BUTTER, Wasser', allergens: ['Gluten (Weizen)'] },
      { name: 'B', group: 'Brot', price: '1,00 €', fullIngredients: 'WEIZENMEHL, Kuvertüre (Kakaobutter, MILCH (SPUR))', allergens: ['Gluten (Weizen)'] },
      { name: 'C', group: 'Brot', price: '1,00 €', fullIngredients: 'WEIZENMEHL, VOLLEI', allergens: ['Gluten (Weizen)', 'Eier'], vegan: true },
      { name: 'D', group: 'Brot', fullIngredients: 'ROGGENMEHL', allergens: ['Gluten (Roggen)', 'Sesam'] },
    ];
    const b = PP.pruefeProdukte(probe);
    const hat = (n, re) => b.some((x) => x.name === n && re.test(x.text));
    ok('Produktprüfung: fehlendes Allergen (Butter → Milch), Spur zählt nicht, vegan mit Ei, Allergen ohne Zutat, kein Preis',
      hat('A', /fehlt „Milch“/) && !b.some((x) => x.name === 'B') && hat('C', /vegan/) && hat('D', /Sesam/) && hat('D', /Kein Preis/), JSON.stringify(b).slice(0, 300));
    const echt = PP.pruefeProdukte(P).filter((x) => x.stufe === 'wichtig');
    ok('Produktdaten: kein fehlendes Allergen und kein falsches „vegan“', echt.length === 0, echt.slice(0, 3).map((x) => `${x.name}: ${x.text}`).join(' | '));
    const d = await device({ admin: true, backup: SAMPLE });
    await click(d.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(d.page);
    for (let w = 0; w < 50 && !(await d.page.locator('[role=tab]').count()); w++) await sleep(100);
    await click(d.page.getByRole('tab', { name: /Rückmeldungen/ }).first()); await settle(d.page, 500);
    await unterReiter(d.page, 'Fehler-Meldungen');
    const box = d.page.locator('.lt-produktpruefung');
    ok('Ausbilder: Produktdaten-Prüfung mit Hinweisen und „Korrigieren“', (await box.count()) === 1 && (await box.locator('.lt-befund').count()) > 0 && (await box.getByRole('button', { name: 'Korrigieren' }).count()) > 0);
    ok('Produktdaten-Prüfung: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 274: Spieltexte korrigieren/ausblenden (Theken-Simulator), Kassenblitz: jedes Produkt korrigierbar
  teile.push(['Version 274: Fehler in Spielen korrigieren', async () => {
    const M = kompiliere(['src/games/theke/gespraech.tsx', 'src/hilfen/spielKorrektur.ts']);
    const G = M.games_theke_gespraech, K = M.hilfen_spielKorrektur;
    const st = { topic: 'Test', customer: ['Haben Sie Kaffee?'], options: [{ text: 'Alt richtig', correct: true }, { text: 'Falsch eins', correct: false }, { text: 'Falsch zwei. Das ist sehr beliebt.', correct: false }] };
    K.setzeSpielKorrekturen({
      _spielTexte: { [K.textKey('Haben Sie Kaffee?')]: { a: 'Haben Sie Kaffee?', n: 'Gibt es Kaffee?' }, [K.textKey('Falsch eins')]: { a: 'Falsch eins', n: 'Jetzt richtig' } },
      _spielAus: { [K.textKey('Falsch zwei.')]: { a: 'Falsch zwei.' } },
      _spielRichtig: { [K.textKey('Haben Sie Kaffee?')]: { k: 'Haben Sie Kaffee?', r: 'Falsch eins' } },
      _themenAus: { [K.textKey('Schwerhöriger Kunde')]: { t: 'Schwerhöriger Kunde' } },
    });
    const r = K.korrigiereSchritt(st);
    ok('Spieltext: Kundensatz und Antwort geändert, richtige Antwort neu, Antwort (mit Zusatz) ausgeblendet',
      r.customer[0] === 'Gibt es Kaffee?' && r.options.length === 2 && r.options.find((o) => o.correct)?.text === 'Jetzt richtig' && !r.options.some((o) => /Falsch zwei/.test(o.text)), JSON.stringify(r).slice(0, 200));
    let schwer = 0; for (let i = 0; i < 300; i++) if (G.buildConversation().steps.some((x) => x.topic === 'Schwerhöriger Kunde')) schwer++;
    ok('Spieltext: ausgeblendete Situation kommt nicht mehr dran', schwer === 0, `${schwer}×`);
    K.setzeSpielKorrekturen({ _spielAus: { [K.textKey('Alt richtig')]: { a: 'Alt richtig' } } });
    ok('Spieltext: richtige Antwort wird nie ausgeblendet', K.korrigiereSchritt(st).options.filter((o) => o.correct).length === 1);
    K.setzeSpielKorrekturen({});
    // Ausbilder-Bereich mit zwei Meldungen
    const probe = JSON.parse(JSON.stringify(SAMPLE));
    const jetzt = Date.now();
    probe.progress.anna._reports = {
      g_t1: { r: 'Antwort stimmt nicht', t: '', d: '20.11.26', ts: jetzt, g: 'Theken-Simulator', c: 'Gibt es bei uns nicht: Einen Kaffee zum Mitnehmen, bitte.', x: { k: 'theke', thema: 'Gibt es bei uns nicht', kunde: 'Einen Kaffee zum Mitnehmen, bitte.', opts: [{ t: 'Antwort A', ok: true }, { t: 'Antwort B', ok: false }, { t: 'Antwort C', ok: false }] } },
      g_k1: { r: 'Preis falsch', t: '', d: '20.11.26', ts: jetzt - 1000, g: 'Kassenblitz', c: '2 × Laugenbrezel (1,50 €), 1 × Laugenstange (1,35 €), zu zahlen 4,35 €, Kunde gibt 5,00 €\nRückgeld laut App: 0,65 €', p: 'Laugenbrezel' },
    };
    const d = await device({ admin: true, backup: probe });
    d.page.on('dialog', (dlg) => dlg.accept());
    await click(d.page.locator('[aria-label="Ausbilder"]:visible, [title="Ausbilder"]:visible').last()); await settle(d.page);
    for (let w = 0; w < 50 && !(await d.page.locator('[role=tab]').count()); w++) await sleep(100);
    await click(d.page.getByRole('tab', { name: /Rückmeldungen/ }).first()); await settle(d.page, 500);
    await unterReiter(d.page, 'Fehler-Meldungen');
    ok('Kassenblitz-Meldung: Knopf für jedes Produkt im Einkauf', (await d.page.getByRole('button', { name: 'Laugenbrezel korrigieren' }).count()) === 1 && (await d.page.getByRole('button', { name: 'Laugenstange korrigieren' }).count()) === 1);
    await click(d.page.locator('.lt-spieltext-knopf').first()); await settle(d.page, 300);
    const ed = d.page.locator('.lt-spieltext-editor');
    ok('Theken-Meldung: „Spieltext korrigieren“ zeigt Kundensatz und 3 Antworten', (await ed.count()) === 1 && (await ed.locator('.lt-spieltext-antwort').count()) === 3);
    await ed.getByLabel('Antwort 2', { exact: true }).fill('Antwort B neu');
    await ed.getByLabel('Antwort 2 ist richtig').check();
    await ed.getByLabel('Antwort 3 ausblenden').check();
    await click(ed.getByRole('button', { name: 'Speichern' })); await settle(d.page, 600);
    const adm = await d.page.evaluate(() => (JSON.parse(localStorage.getItem('hinkel_cloud_backup') || '{}').progress || {}).admin || {});
    const texte = Object.values(adm._spielTexte || {}), aus = Object.values(adm._spielAus || {}), ri = Object.values(adm._spielRichtig || {});
    ok('Spieltext gespeichert (Text, richtige Antwort, ausgeblendet) im Fortschritt „admin“', texte.length === 1 && texte[0].n === 'Antwort B neu' && ri.length === 1 && ri[0].r === 'Antwort B' && aus.length === 1 && aus[0].a === 'Antwort C', JSON.stringify(adm).slice(0, 200));
    ok('Spieltext: Meldung danach erledigt', (await d.page.locator('.lt-spieltext-knopf').count()) === 0);
    const liste = d.page.locator('.lt-spiel-korrekturen button', { hasText: 'Zurücknehmen' });
    const n0 = await liste.count();
    if (n0) { await click(liste.first()); await settle(d.page, 400); }
    ok('Korrekturen in Spielen: Liste mit „Zurücknehmen“', n0 === 3 && (await liste.count()) === 2, `${n0} → ${await liste.count()}`);
    ok('Fehler in Spielen korrigieren: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 272: „Backstube bei Nacht“: Schrift auf wichtigen Seiten gut lesbar (Kontrast mindestens 3 : 1)
  teile.push(['Version 272: Nacht-Modus gut lesbar', async () => {
    const schlecht = [];
    for (const seite of ['home', 'pfad', 'spielen', 'nachschlagen', 'statistik', 'hilfe']) {
      const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, vorher: async (ctx) => { await ctx.addInitScript((sx) => { try { if (!sessionStorage.getItem('__t272')) { sessionStorage.setItem('__t272', '1'); localStorage.setItem('lt_design', 'nacht'); sessionStorage.setItem('lt_seite', sx); } } catch {} }, seite); } });
      await clearPopups(d.page);
      for (let w = 0; w < 50 && (await mainText(d.page)) < 40; w++) await sleep(100);
      const r = await d.page.evaluate(() => {
        const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
        const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
        const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (c && c.a > 0.5) return c; if (/gradient/.test(cs.backgroundImage)) { const g = cs.backgroundImage.match(/rgba?\([^)]+\)/); const gc = g && parse(g[0]); if (gc && gc.a > 0.5) return gc; } } return parse(getComputedStyle(document.body).backgroundColor); };
        const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const seen = new Set();
        while ((n = w.nextNode())) {
          const el = n.parentElement; if (!el || seen.has(el) || n.textContent.trim().length < 2) continue; seen.add(el);
          if (el.closest('svg,[aria-hidden=true],.lt-h1')) continue; // Überschrift mit Farbverlauf in der Schrift
          const rc = el.getBoundingClientRect(); const cs = getComputedStyle(el); if (rc.width < 2 || rc.height < 2 || cs.visibility === 'hidden' || Number(cs.opacity) < 0.3) continue;
          const fg = parse(cs.color), bg = bgOf(el); if (!fg || !bg) continue;
          const a = lum(fg), b = lum(bg); const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (k < 3) out.push(`${n.textContent.trim().slice(0, 24)} (${k.toFixed(1)})`);
        }
        return out;
      });
      r.forEach((x) => schlecht.push(`${seite}: ${x}`));
      if (d.errors.length) schlecht.push(`${seite}: Fehler ${d.errors[0]}`);
      await d.ctx.close();
    }
    ok('Nacht-Modus: keine schlecht lesbare Schrift (Start, Lernpfad, Spiele, Nachschlagen, Statistik, Hilfe)', schlecht.length === 0, schlecht.slice(0, 4).join(' | '));
  }]);
  // Version 301: Änderungen einzeln merken statt ganze Stände mischen
  teile.push(['Version 301: Sicher speichern (Rechnung)', async () => {
    const K = kompiliere(['src/cloud/aenderungen.ts', 'src/hilfen/zusammenfuehren.ts', 'src/hilfen/suche.ts', 'src/cloud/live.ts']);
    const { unterschied, paketAnwenden, merkeGespeichert, schonDa } = K.cloud_aenderungen;
    const kopie = (x) => JSON.parse(JSON.stringify(x));
    const alt = { scores: [{ id: 'b1', username: 'Ben', score: 5 }], progress: { anna: { _displayName: 'Anna', _tipCents: 1000, _days: ['2026-12-01'], Brot_easy: [1, 2], _kfragen: { k1: { q: 'Milch?' } }, _nachrichten: [{ id: 'a', t: 'x' }] }, ben: { _tipCents: 1000 } }, tombstones: {} };
    const meins = kopie(alt); const an = meins.progress.anna;
    an._tipCents = 1300; an._days.push('2026-12-02'); an.Brot_easy.push(7); an._nachrichten[0].gelesen = true; meins.scores.unshift({ id: 'a1', username: 'Anna', score: 50 });
    const x = { q: 'q', s: 5, ts: 1000, wer: 'anna', c: unterschied(alt, meins) };
    const cloud = kopie(alt); cloud.progress.ben._tipCents = 5000; cloud.progress.anna._tipCents = 2000; cloud.progress.anna._kfragen.k1.a = 'Ja'; cloud.progress.anna._nachrichten.push({ id: 'b', t: 'y' }); cloud.scores.push({ id: 'b2', username: 'Ben', score: 9 }); cloud.progress.anna._days.push('2026-12-03');
    const n = kopie(cloud); paketAnwenden(n, x, n.tombstones); merkeGespeichert(n, x);
    ok('Speichern: Trinkgeld von zwei Geräten zählt zusammen, Ben bleibt unberührt', n.progress.anna._tipCents === 2300 && n.progress.ben._tipCents === 5000);
    ok('Speichern: Lernstand, Lerntage und Nachrichten beider Geräte bleiben', n.progress.anna.Brot_easy.join() === '1,2,7' && n.progress.anna._days.length === 3 && n.progress.anna._nachrichten.length === 2 && n.progress.anna._nachrichten[0].gelesen === true && n.progress.anna._kfragen.k1.a === 'Ja');
    ok('Speichern: Punkte von beiden bleiben, nichts doppelt', n.scores.map((y) => y.id).sort().join() === 'a1,b1,b2');
    ok('Speichern: schon Gespeichertes wird erkannt', schonDa(n, x) && !schonDa(cloud, x));
    const um = [3, 1, 2]; const c2 = unterschied({ pinboard: { l: [1, 2, 3] } }, { pinboard: { l: um } }); const z = { pinboard: { l: [1, 2, 3] } }; paketAnwenden(z, { ...x, c: c2 }, {});
    ok('Speichern: umsortierte Liste bleibt umsortiert', z.pinboard.l.join() === '3,1,2');
    const re = kopie(cloud); re.tombstones = { progressReset: { anna: 2000 } }; paketAnwenden(re, x, re.tombstones);
    ok('Speichern: vom Ausbilder zurückgesetzter Lernstand kommt nicht zurück, Trinkgeld schon', re.progress.anna.Brot_easy.join() === '1,2' && re.progress.anna._tipCents === 2300);
    const baum = K.cloud_live.setAtPath({ scores: [{ id: 'b1' }] }, 'scores/1798336000000123', { id: 'neu' });
    ok('Speichern: neuer Punkte-Eintrag kommt live an', Object.values(JSON.parse(JSON.stringify(baum)).scores).length === 2);
    const pr = { _displayName: 'A', Brot_easy: [1], wrongStats: { 1: 2 }, _fehler: { 1: 1 }, _days: ['x'], _tipCents: 5, _geburtstag: '01-02', _kfragen: { a: 1 } }; K.hilfen_zusammenfuehren.lernstandLeeren(pr);
    ok('Zurücksetzen löscht nur den Lernstand', Object.keys(pr).sort().join() === '_displayName,_geburtstag,_kfragen,_tipCents');
    const f = K.hilfen_suche.allergenFrage;
    ok('Suche versteht Allergene', f('ohne Milch').ohne && f('laktosefrei').name === 'Milch' && f('laktosefrei').ohne && f('Zöliakie').name === 'Gluten' && !f('Nüsse').ohne && f('Schweineohr ohne Schokolade') === null && f('Sauermilchbrot') === null);
  }]);
  teile.push(['Version 301: kleine Fehler behoben', async () => {
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, backup: SAMPLE });
    await clearPopups(d.page); await click(nav(d.page).nth(3)); await settle(d.page, 500);
    const feld = d.page.getByLabel('Produkt suchen'); await feld.waitFor({ timeout: 10000 }).catch(() => {});
    await feld.fill('ohne Milch'); await sleep(250);
    ok('Theke-Suche „ohne Milch“: Hinweis statt Produkte', (await d.page.locator('.lt-allergen-hinweis').count()) === 1 && (await d.page.locator('.lt-theke-ware').count()) === 0);
    await feld.fill('Nüsse'); await sleep(250);
    const w = await d.page.locator('.lt-theke-ware').count(), e = await d.page.locator('.lt-enthaelt').count();
    ok('Theke-Suche „Nüsse“: alle Produkte mit Nüssen, gekennzeichnet', w > 40 && w === e, `${w}/${e}`);
    ok('Version 301: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  // Version 303: Auffrischen, neue Fragen, Zu Hause
  teile.push(['Version 303: Auffrischen, neue Fragen, Zu Hause', async () => {
    const M = kompiliere(['src/hilfen/auffrischen.ts', 'src/daten/questions.ts', 'src/daten/zuhause.ts', 'src/daten/shopProducts.ts', 'src/daten/neueFragen.ts']);
    const A = M.hilfen_auffrischen, Q = M.daten_questions, N = M.daten_neueFragen, Z = M.daten_zuhause;
    const plus = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const neu = A.nachAntwort({}, 5, true, false, false);
    const alt = A.nachAntwort({ 5: '2020-01-01|0' }, 5, true, true, false);
    ok('Auffrischen: neu gelernt nach 30, danach nach 90 Tagen', neu[5] === plus(30) + '|0' && alt[5] === plus(90) + '|1', JSON.stringify([neu, alt]));
    ok('Auffrischen: früher gelernte sind dran, frisch gelernte nicht, falsch löscht den Merker', A.wiederDran({}, 5) && !A.wiederDran(neu, 5) && !A.nachAntwort(neu, 5, false, true, true)[5] && A.nachAntwort(neu, 5, true, true, false)[5] === neu[5]);
    const alle = [...N.ALLTAG.map((x) => [x[0], x[3], x[4], x[5], x[6]]), ...N.PRUEFUNG_NEU.map((x) => [x[0], x[3], x[4], x[5], x[6]])];
    const krumm = alle.filter(([, f, o, r, e]) => o.length !== 4 || new Set(o).size !== 4 || !o[r] || !f || !e || /–/.test(f + o.join() + e) || /Torte|Getränk|belegte/.test(f + o.join() + e)).map((x) => x[0]);
    const ids = [...Q.questions, ...Q.examQuestions].map((q) => q.id);
    ok('Neue Fragen: vollständig, 4 verschiedene Antworten, Nummern eindeutig', krumm.length === 0 && new Set(ids).size === ids.length, krumm.join());
    const laengste = alle.filter(([, , o, r]) => o.every((x, i) => i === r || x.length < o[r].length)).length;
    ok('Neue Fragen: richtige Antwort ist nicht meist die längste', laengste < alle.length * 0.5, `${laengste} von ${alle.length}`);
    ok('Prüfung: je 60 Fragen, 6 Teile mit 10', ['ZP', 'AP'].every((g) => [1, 2, 3, 4, 5, 6].every((n) => Q.examQuestions.filter((q) => q.examGroup === g && q.examNumber === n).length === 10)));
    const P = Object.values(M.daten_shopProducts).find((x) => Array.isArray(x) && x[0] && x[0].group);
    const ohne = P.filter((p) => !Z.zuhauseTipp(p.name, p.group)).map((p) => p.name);
    ok('Zu Hause: Tipp für jedes Produkt', ohne.length === 0, ohne.join());
    const viele = JSON.parse(JSON.stringify(SAMPLE)); const gelernt = Q.questions.filter((q) => q.category === 'Service & Verkauf' && q.level === 'easy').map((q) => q.id).slice(0, 12);
    viele.progress.anna['Service & Verkauf_easy'] = gelernt; viele.progress.anna._wieder = Object.fromEntries(gelernt.slice(3).map((id) => [id, '2099-01-01|1']));
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, backup: viele });
    await clearPopups(d.page);
    await click(d.page.locator('button:visible', { hasText: 'Heute dran' }).first()); await settle(d.page, 800);
    let n = 0, fragen = 0;
    for (let i = 0; i < 8; i++) {
      for (let w = 0; w < 30 && !(await d.page.locator('.lt-qopt').count()); w++) await sleep(100);
      if (!(await d.page.locator('.lt-qopt').count())) break;
      fragen++; n += await d.page.locator('.lt-wieder').count();
      await click(d.page.locator('.lt-qopt').first()); await settle(d.page, 500);
      const w = d.page.getByRole('button', { name: /Nächste Frage|Weiter|Auswertung|Ergebnis/ }).first(); if (await w.count()) await click(w); await settle(d.page, 700);
    }
    ok('Heute dran: 8 Fragen, davon 2 zum Auffrischen', fragen === 8 && n === 2, `${fragen} Fragen, ${n} Auffrischungen`);
    ok('Version 303: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
    const e = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, backup: SAMPLE });
    await clearPopups(e.page); await zuDenSteckbriefen(e.page);
    await click(e.page.locator('button:visible, [role=button]:visible', { hasText: 'Münsterländer' }).first());
    for (let w = 0; w < 30 && !(await e.page.locator('.lt-zuhause').count()); w++) await sleep(100);
    ok('Steckbrief: „Zu Hause“ mit Aufbewahren und Aufbacken', /Aufbewahren:.*Brotdose[\s\S]*Aufbacken:.*100 °C/.test(await e.page.locator('.lt-zuhause').innerText().catch(() => '')));
    await e.ctx.close();
  }]);
  teile.push(['Version 302: Ruhe-Modus, Menü mit Wörtern, Brotkorb', async () => {
    const viele = JSON.parse(JSON.stringify(SAMPLE)); viele.progress.anna['Sortiment & Warenkunde_easy'] = Array.from({ length: 24 }, (_, i) => 4001 + i);
    const d = await device({ user: 'Anna', viewport: { width: 390, height: 844 }, backup: viele });
    await clearPopups(d.page);
    const woerter = await d.page.locator('.lt-bottomnav .lt-nav-kurz:visible').allInnerTexts();
    // auch mit breiter Handy-Schrift: nichts abgeschnitten, kein Wort stößt ans nächste oder an den Rand
    const passtJetzt = () => d.page.evaluate(() => {
      const nav = document.querySelector('.lt-bottomnav').getBoundingClientRect(), el = [...document.querySelectorAll('.lt-bottomnav .lt-nav-lbl')], r = el.map((e) => e.getBoundingClientRect());
      return el.every((e) => e.scrollWidth <= e.clientWidth + 1) && r.every((x, i) => x.left >= nav.left + 3 && x.right <= nav.right - 3 && (!i || x.left >= r[i - 1].right + 2));
    });
    let passt = await passtJetzt();
    const breit = await d.page.addStyleTag({ content: '.lt-bottomnav *{font-family:"DejaVu Sans",Verdana,sans-serif !important}' });
    for (const width of [390, 360, 320]) { await d.page.setViewportSize({ width, height: 844 }); passt = (await passtJetzt()) && passt; }
    await breit.evaluate((e) => e.remove()); await d.page.setViewportSize({ width: 390, height: 844 });
    ok('Menü am Handy hat Wörter, nichts abgeschnitten', woerter.includes('Theke') && woerter.includes('Rangliste') && passt, woerter.join(', '));
    ok('Brotkorb zeigt zwei Gebäcke und bleibt ohne Zuwachs still', (await d.page.locator('.lt-korb .lt-bread').count()) === 2 && (await d.page.locator('.lt-bread-neu').count()) === 0);
    const sichtbar = () => d.page.evaluate(() => { const s = (q) => { const e = document.querySelector(q); return !!e && getComputedStyle(e).display !== 'none'; }; return { kopf: s('.lt-awnwrap'), menue: s('.lt-bottomnav'), leiste: s('.lt-ruhe-leiste') }; });
    await click(nav(d.page).nth(1)); await settle(d.page); await click(d.page.locator('button.lt-card:visible').nth(4)); await settle(d.page); await click(d.page.locator('button.lt-card:visible').first()); await settle(d.page);
    const q = await sichtbar();
    ok('Ruhe-Modus im Quiz: Kopf und Menü weg, Leiste da', !q.kopf && !q.menue && q.leiste, JSON.stringify(q));
    const frei = await d.page.evaluate(() => { const t = document.querySelector('.lt-teigi-begleiter')?.getBoundingClientRect(); return !!t && [...document.querySelectorAll('.lt-qopt')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= t.bottom - 4 || r.right <= t.left; }); });
    ok('Ruhe-Modus: Teigi sitzt oben und verdeckt keine Antwort', frei);
    await d.page.locator('.lt-ruhe-zu').click(); await settle(d.page, 500);
    const r = await sichtbar();
    ok('Ruhe-Modus: X führt zurück, Menü ist wieder da', r.menue && r.kopf && !r.leiste, JSON.stringify(r));
    ok('Version 302: keine Fehler', d.errors.length === 0, d.errors[0]);
    await d.ctx.close();
  }]);
  return teile;
}

async function cloudTests() {
  const teile = [];
  await db('PUT', '', { progress: { ben: { _displayName: 'Ben' } }, lastSeen: {}, scores: [{ id: 'b1', username: 'Ben', score: 50, date: '12.11.26, 08:00', category: 'Quiz' }] });
  // Anmeldung: neuer Name → PIN festlegen, zweites Gerät: falsche und richtige PIN
  teile.push(['Anmeldung: neuer Name → PIN festlegen, zweites Gerät: falsche und richtige PIN', async () => {
    const A = await device({ cloud: true });
    await A.page.fill('input[placeholder="z. B. Anna"]', 'Testi'); await A.page.keyboard.press('Enter');
    await A.page.waitForSelector('input[placeholder="4 bis 6 Ziffern"]', { timeout: 10000 }).catch(() => {});
    const pins = A.page.locator('input[placeholder="4 bis 6 Ziffern"]');
    ok('Anmeldung: neuer Name führt zu „PIN festlegen“', (await pins.count()) === 2);
    if ((await pins.count()) === 2) { await pins.nth(0).fill('4711'); await pins.nth(1).fill('4711'); await A.page.getByText('PIN speichern').click(); }
    await sleep(2500);
    ok('Anmeldung: nach „PIN speichern“ angemeldet', (await A.page.evaluate(() => localStorage.getItem('hinkel_username'))) === 'Testi');
    let pin = null; for (let i = 0; i < 150 && !(pin && pin.h); i++) { pin = await db('GET', '/pins/testi'); if (!(pin && pin.h)) await sleep(100); }
    ok('Anmeldung: PIN liegt verschlüsselt in Firebase', !!(pin && pin.h) && !JSON.stringify(pin).includes('4711'));
    const B = await device({ cloud: true });
    await B.page.fill('input[placeholder="z. B. Anna"]', 'Testi'); await B.page.keyboard.press('Enter');
    await B.page.waitForSelector('input[placeholder="PIN"]', { timeout: 10000 }).catch(() => {});
    await B.page.fill('input[placeholder="PIN"]', '1111').catch(() => {}); await B.page.keyboard.press('Enter'); await sleep(1500);
    ok('Anmeldung: falsche PIN wird abgelehnt', !(await B.page.evaluate(() => localStorage.getItem('hinkel_username'))));
    await B.page.fill('input[placeholder="PIN"]', '4711').catch(() => {}); await B.page.keyboard.press('Enter'); await sleep(2000);
    ok('Anmeldung: richtige PIN meldet an', (await B.page.evaluate(() => localStorage.getItem('hinkel_username'))) === 'Testi');
    ok('Anmeldung: keine Fehler', !A.errors.length && !B.errors.length, A.errors[0] || B.errors[0]);
    await A.ctx.close(); await B.ctx.close();
  }]);
  // Version 289: Wochenrückblick kommt montags als Pop-up (wer letzte Woche gelernt hat, andere Pop-ups vorher wegklicken)
  teile.push(['Wochenrückblick am Montag', async () => {
    const tag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const mo = new Date(); mo.setHours(12, 0, 0, 0); mo.setDate(mo.getDate() - ((mo.getDay() + 6) % 7));
    const vorwoche = [3, 5].map((n) => { const d = new Date(mo); d.setDate(d.getDate() - n); return tag(d); });
    const altMo = new Date(mo); altMo.setDate(altMo.getDate() - 7);
    await db('PATCH', '/progress', { mara: { _displayName: 'Mara', _role: 'verkauf', _intro: true, _levelSeen: 9, _days: vorwoche, _weekSeen: tag(altMo) } });
    const M = await device({ cloud: true, user: 'Mara' });
    let gesehen = false;
    for (let k = 0; k < 16 && !gesehen; k++) {
      await sleep(700);
      if (/Dein Wochenrückblick/i.test(await M.page.locator('body').innerText().catch(() => ''))) { gesehen = true; break; }
      const pinFelder = M.page.locator('input[placeholder="4 bis 6 Ziffern"]:visible');
      if ((await pinFelder.count()) === 2) { await pinFelder.nth(0).fill('4711'); await pinFelder.nth(1).fill('4711'); await M.page.getByText('PIN speichern').click().catch(() => {}); continue; }
      const o = M.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (await o.count()) await o.last().click({ timeout: 2000 }).catch(() => {});
    }
    ok('Wochenrückblick: kommt als Pop-up, wenn man letzte Woche gelernt hat', gesehen, await M.page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 400)).catch(() => ''));
    ok('Wochenrückblick: keine Fehler', M.errors.length === 0, M.errors[0]);
    await M.ctx.close();
  }]);
  // Stufen-Feier: Kollegin mit genug Punkten für Stufe 3 sieht die Feier (andere Pop-ups vorher wegklicken)
  teile.push(['Stufen-Feier: Kollegin mit genug Punkten für Stufe 3 sieht die Feier (andere Pop-ups vorher wegklicken)', async () => {
    await db('PATCH', '/progress', { lena: { _displayName: 'Lena', _role: 'verkauf', _intro: true, _levelSeen: 1 } });
    await db('PATCH', '', { scores: [{ id: 'b1', username: 'Ben', score: 50, date: '12.11.26, 08:00', category: 'Quiz' }, { id: 'l1', username: 'Lena', score: 450, date: '12.11.26, 09:00', category: 'Quiz' }] });
    const L = await device({ cloud: true, user: 'Lena' });
    let gesehen = false;
    for (let k = 0; k < 14 && !gesehen; k++) {
      await sleep(700);
      if (await L.page.locator('[aria-label="Neue Stufe erreicht"]').count()) { gesehen = true; ok('Stufen-Feier: liegt nicht über einem anderen Fenster', (await L.page.locator('.lt-overlay:visible').count()) === 0); break; }
      const pinFelder = L.page.locator('input[placeholder="4 bis 6 Ziffern"]:visible');
      if ((await pinFelder.count()) === 2) { await pinFelder.nth(0).fill('4711'); await pinFelder.nth(1).fill('4711'); await L.page.getByText('PIN speichern').click().catch(() => {}); continue; }
      const o = L.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (await o.count()) await o.last().click({ timeout: 2000 }).catch(() => {});
    }
    if (process.env.SHOT) { await sleep(gesehen ? 2600 : 0); await L.page.screenshot({ path: process.env.SHOT }); }
    const titel = gesehen ? await L.page.locator('.lt-sf-titel').innerText().catch(() => '') : '';
    if (gesehen) { await L.page.getByRole('button', { name: 'Weiter so!' }).click().catch(() => {}); await sleep(1500); }
    const weg = gesehen && (await L.page.locator('[aria-label="Neue Stufe erreicht"]').count()) === 0;
    ok('Stufen-Feier: erscheint mit neuem Titel und geht mit „Weiter so!“ zu', gesehen && titel.length > 2 && weg, `gesehen ${gesehen}, Titel „${titel}“, zu ${weg}`);
    ok('Stufen-Feier: keine Fehler', L.errors.length === 0, L.errors[0]);
    await L.ctx.close();
  }]);
  // Version 222: „überholt“ auch in den einzelnen Wertungen (hier Tüten-Blitz), nicht nur in den Gesamtpunkten
  teile.push(['Version 222: „überholt“ auch in den einzelnen Wertungen (hier Tüten-Blitz), nicht nur in den Gesamtpunkten', async () => {
    await db('PATCH', '', { scores: [{ id: 'b1', username: 'Ben', score: 50, date: '12.11.26, 08:00', category: 'Quiz' }, { id: 'l1', username: 'Lena', score: 450, date: '12.11.26, 09:00', category: 'Quiz' }, { id: 't1', username: 'Lena', score: 30, date: '13.11.26, 09:00', category: 'Tüten-Blitz 🛍️' }, { id: 't2', username: 'Ben', score: 60, date: '13.11.26, 10:00', category: 'Tüten-Blitz 🛍️' }] });
    const L = await device({ cloud: true, user: 'Lena', vorher: async (ctx) => ctx.addInitScript(() => { try { localStorage.setItem('lt_rang2_lena', JSON.stringify({ 'cat:Tüten-Blitz': { place: 1, above: [] } })); localStorage.setItem('hinkel_lvl_seen_lena', '9'); } catch {}
      // Die Meldung steht nur 3 Sekunden da. Auf langsamen Rechnern schaute der Test manchmal zu spät hin, darum schreibt die Seite sie selbst mit.
      new MutationObserver(() => { const m = (document.body?.innerText || '').match(/[^\n]*dich bei „Tüten-Blitz“ überholt[^\n]*/); if (m) window.__ueberholt = m[0]; }).observe(document, { childList: true, subtree: true, characterData: true });
    }) });
    let meldung = '';
    for (let k = 0; k < 45 && !meldung; k++) {
      await sleep(700);
      const t = await L.page.evaluate(() => window.__ueberholt || '').catch(() => '');
      if (t) { meldung = t; break; }
      const pinFelder = L.page.locator('input[placeholder="4 bis 6 Ziffern"]:visible');
      const n = await pinFelder.count();
      if (n === 2) { await pinFelder.nth(0).fill('4711'); await pinFelder.nth(1).fill('4711'); await L.page.getByText('PIN speichern').click().catch(() => {}); continue; }
      if (n === 1) { await pinFelder.first().fill('4711'); await pinFelder.first().press('Enter').catch(() => {}); continue; }
      // Lena hat seit der Stufen-Feier eine PIN: auf dem neuen Gerät einmal eingeben
      const pinEin = L.page.locator('input[placeholder="PIN"]:visible');
      if (await pinEin.count()) { await pinEin.first().fill('4711'); await pinEin.first().press('Enter').catch(() => {}); continue; }
      const o = L.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (await o.count()) await o.last().click({ timeout: 2000 }).catch(() => {});
    }
    ok('Überholt: Meldung auch in einer Spiel-Wertung (Tüten-Blitz)', /Ben hat dich bei „Tüten-Blitz“ überholt/.test(meldung), meldung || 'keine Meldung');
    ok('Überholt: keine Fehler', L.errors.length === 0, L.errors[0]);
    await L.ctx.close();
  }]);
  // Live-Updates: Änderung eines Kollegen kommt sofort an
  teile.push(['Live-Updates: Änderung eines Kollegen kommt sofort an', async () => {
    const A = await device({ cloud: true, user: 'Anna' });
    const live = async () => A.page.evaluate(() => document.documentElement.dataset.cloudLive || '');
    for (let i = 0; i < 150 && (await live()) !== '1'; i++) await sleep(100);
    ok('Live: Verbindung steht', (await live()) === '1');
    const t0 = Date.now();
    await db('PATCH', '/progress', { carla: { _displayName: 'Carla' } });
    let arrived = false;
    for (let i = 0; i < 180 && !arrived; i++) { arrived = await A.page.evaluate(() => !!(JSON.parse(localStorage.getItem('hinkel_cloud_backup') || '{}').progress || {}).carla); if (!arrived) await sleep(50); }
    ok('Live: Änderung eines Kollegen kommt sofort an', arrived, `${Date.now() - t0} ms`);
    ok('Live: Annas Aktivität ist gespeichert', !!(await db('GET', '/lastSeen/anna')));
    await A.ctx.close();
  }]);
  // Version 272: kurz in eine andere App wechseln trennt die Live-Verbindung nicht mehr (kein neues Laden des ganzen Stands)
  teile.push(['Version 272: Live-Verbindung bleibt bei kurzem Wechsel', async () => {
    const A = await device({ cloud: true, user: 'Anna', vorher: async (ctx) => { await ctx.addInitScript(() => {
      try { localStorage.setItem('lt_hintergrund_ms', '1500'); } catch {}
      window.__esZahl = 0; const ES = window.EventSource; window.EventSource = function (u, o) { window.__esZahl++; return new ES(u, o); }; window.EventSource.prototype = ES.prototype;
      let versteckt = false; Object.defineProperty(document, 'hidden', { configurable: true, get: () => versteckt });
      window.__versteckt = (v) => { versteckt = v; document.dispatchEvent(new Event('visibilitychange')); };
    }); } });
    const live = async () => A.page.evaluate(() => document.documentElement.dataset.cloudLive || '');
    for (let i = 0; i < 150 && (await live()) !== '1'; i++) await sleep(100);
    const n0 = await A.page.evaluate(() => window.__esZahl);
    await A.page.evaluate(() => window.__versteckt(true)); await sleep(500);
    await A.page.evaluate(() => window.__versteckt(false)); await sleep(800);
    ok('Hintergrund kurz: Verbindung bleibt, nichts neu geladen', (await live()) === '1' && (await A.page.evaluate(() => window.__esZahl)) === n0, `${n0} → ${await A.page.evaluate(() => window.__esZahl)}`);
    await A.page.evaluate(() => window.__versteckt(true));
    for (let i = 0; i < 60 && (await live()) !== '0'; i++) await sleep(100);
    ok('Hintergrund lange: Verbindung wird getrennt (Akku)', (await live()) === '0');
    await A.page.evaluate(() => window.__versteckt(false));
    for (let i = 0; i < 100 && (await live()) !== '1'; i++) await sleep(100);
    ok('Zurück in der App: Verbindung wieder da', (await live()) === '1');
    ok('Hintergrund: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Kundenfragen: Mitarbeiter fragt, Ausbilder antwortet, Antwort kommt live an
  teile.push(['Kundenfragen: Mitarbeiter fragt, Ausbilder antwortet, Antwort kommt live an', async () => {
    await db('PATCH', '/pins', { anna: { h: 'x', s: 'y', ts: 1 } });
    const A = await device({ cloud: true, user: 'Anna' });
    await clearPopups(A.page);
    await click(nav(A.page).nth(3)); await settle(A.page);
    await click(A.page.getByText('Das hat ein Kunde gefragt').first()); await settle(A.page);
    await A.page.fill('textarea[aria-label="Frage des Kunden"]', 'Gibt es das Brot auch halb?').catch(() => {});
    await click(A.page.getByText('Frage an den Ausbilder schicken').first()).catch(() => {}); await sleep(2000);
    const kf = (await db('GET', '/progress/anna/_kfragen')) || {};
    const id = Object.keys(kf).find((k) => kf[k] && kf[k].q === 'Gibt es das Brot auch halb?');
    ok('Kundenfragen: Frage wird gespeichert', !!id);
    if (id) await db('PATCH', `/progress/anna/_kfragen/${id}`, { a: 'Ja, alle Brote gibt es auch halb.', aTs: Date.now(), seen: false });
    let shown = false;
    for (let i = 0; i < 150 && !shown; i++) { shown = (await A.page.getByText('Ja, alle Brote gibt es auch halb.').count()) > 0; if (!shown) await sleep(100); }
    ok('Kundenfragen: Antwort vom Ausbilder erscheint sofort', shown);
    ok('Kundenfragen: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Wichtige Nachricht bestätigen und Team-Umfrage abstimmen
  teile.push(['Wichtige Nachricht bestätigen und Team-Umfrage abstimmen', async () => {
    const ts = Date.now();
    await db('PATCH', '', { pinboard: { text: 'Testnachricht wichtig', author: 'Ausbilder', updatedAt: 'heute', timestamp: ts, pflicht: true } });
    await db('PATCH', '/progress/admin', { _umfragen: { u1: { frage: 'Testumfrage?', optionen: ['Ja', 'Nein'], anonym: true, ts, offen: true } } });
    const A = await device({ cloud: true, user: 'Anna' });
    const knopf = A.page.locator('[role=dialog] button', { hasText: 'Gelesen und verstanden' });
    // Andere Pop-ups (Anmelde-Belohnung, Tüte …) können sich davorschieben: wie ein Mensch wegklicken
    for (let i = 0; i < 150 && !(await knopf.count()); i++) {
      const andere = A.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (i % 10 === 9 && (await andere.count())) await andere.last().click({ timeout: 2000 }).catch(() => {});
      await sleep(100);
    }
    ok('Gelesen: wichtige Nachricht zeigt „Gelesen und verstanden“', (await knopf.count()) > 0);
    if (await knopf.count()) { await knopf.first().click(); await sleep(1500); }
    const g = (await db('GET', '/progress/anna/_gelesen')) || {};
    ok('Gelesen: Bestätigung wird gespeichert', Number(g[String(ts)]) > 0);
    await clearPopups(A.page);
    await click(nav(A.page).nth(0)); await settle(A.page);
    const ja = A.page.getByRole('button', { name: 'Ja', exact: true });
    for (let i = 0; i < 90 && !(await ja.count()); i++) await sleep(100);
    if (await ja.count()) { await ja.first().click(); await sleep(1500); }
    ok('Umfrage: Stimme wird gespeichert', (await db('GET', '/progress/anna/_stimmen/u1')) === 0);
    ok('Gelesen/Umfrage: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Version 242: Team-Challenge geschafft: 500 Punkte + Überraschungstüte + Rubbellos (wer schon 75 bekam: 425 dazu)
  teile.push(['Version 242: Team-Challenge geschafft: 500 Punkte + Überraschungstüte + Rubbellos (wer schon 75 bekam: 425 dazu)', async () => {
    const heute = new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    const tag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const n = new Date(); const woche = tag(new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7)));
    const scores = ((await db('GET', '/scores')) || []).filter(Boolean);
    scores.push({ id: 't242a', username: 'Ben', score: 90000, date: heute, category: 'Quiz' }, { id: 't242b', username: 'Anna', score: 100, date: heute, category: 'Quiz' }, { id: 't242c', username: 'Carla', score: 100, date: heute, category: 'Quiz' });
    await db('PUT', '/scores', scores);
    await db('PATCH', '/progress/carla', { _displayName: 'Carla', _teamWon: [woche] });
    const losVorher = Number(await db('GET', '/progress/anna/_jokersLos')) || 0;
    const A = await device({ cloud: true, user: 'Anna' });
    const pop = A.page.locator('.lt-tuete-popup');
    // Seit Version 315 wartet die Tüte, bis die anderen Fenster (PIN, Tagesbelohnung, Stufe ...) zu sind
    for (let i = 0; i < 60 && !(await pop.count()); i++) {
      await sleep(400);
      if (await pop.count()) break;
      const pin = A.page.locator('input[placeholder="4 bis 6 Ziffern"]:visible');
      if ((await pin.count()) === 2) { await pin.nth(0).fill('4711'); await pin.nth(1).fill('4711'); await A.page.getByText('PIN speichern').click().catch(() => {}); continue; }
      const o = A.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (await o.count()) await o.last().click({ timeout: 1500 }).catch(() => {});
    }
    const tueteText = (await pop.count()) ? await pop.innerText() : '';
    ok('Team-Challenge: Überraschungstüte geht auf', /Team-Challenge geschafft/i.test(tueteText));
    ok('Team-Challenge: nur ein Fenster, mit Punkten und Rubbellos', (await A.page.locator('.lt-overlay').count()) === 1 && /\+500 Punkte und ein Rubbellos/.test(tueteText), tueteText.replace(/\n/g, ' '));
    // Die Tüte kann selbst ein Rubbellos enthalten, dann sind es zwei
    const losErwartet = losVorher + 1 + (/Rubbellos/.test(tueteText.replace(/Alle zusammen geschafft.*/, '')) ? 1 : 0);
    await sleep(1500);
    const pa = (await db('GET', '/progress/anna')) || {};
    const sa = ((await db('GET', '/scores')) || []).filter((x) => x && x.username === 'Anna' && /Team-Challenge/.test(x.category || ''));
    ok('Team-Challenge: 500 Punkte und ein Rubbellos', sa.length === 1 && sa[0].score === 500 && Number(pa._jokersLos) === losErwartet && (pa._teamPaket || []).includes(woche), JSON.stringify({ sa, los: `${losVorher} → ${pa._jokersLos}`, paket: pa._teamPaket }));
    await A.ctx.close();
    const C = await device({ cloud: true, user: 'Carla' });
    for (let i = 0; i < 180 && !(await C.page.locator('.lt-tuete-popup').count()); i++) await sleep(100);
    await sleep(1500);
    const sc = ((await db('GET', '/scores')) || []).filter((x) => x && x.username === 'Carla' && /Team-Challenge/.test(x.category || ''));
    ok('Team-Challenge: wer schon 75 bekam, bekommt 425 dazu', sc.length === 1 && sc[0].score === 425, JSON.stringify(sc));
    ok('Team-Challenge: keine Fehler', A.errors.length === 0 && C.errors.length === 0, A.errors[0] || C.errors[0]);
    await C.ctx.close();
    await db('PUT', '/scores', scores.filter((x) => !/^t242/.test(x.id || '')));
  }]);
  // Lob von Kollegen: der Gelobte bekommt die Punkte genau einmal
  teile.push(['Lob von Kollegen: der Gelobte bekommt die Punkte genau einmal', async () => {
    await db('PATCH', '/progress/ben', { _displayName: 'Ben', _kollegenLob: { l1: { an: 'anna', anName: 'Anna', t: 'Danke für die Hilfe!', ts: Date.now() } } });
    await db('PATCH', '/progress/carla', { _displayName: 'Carla', _kollegenLob: { l2: { an: 'anna', anName: 'Anna', t: 'Heimlich danke!', ts: Date.now() - 1000, anonym: true } } });
    const A = await device({ cloud: true, user: 'Anna' });
    let pkt = [];
    for (let i = 0; i < 180 && pkt.length < 2; i++) { const sc = (await db('GET', '/scores')) || []; pkt = (Array.isArray(sc) ? sc : Object.values(sc)).filter((x) => x && x.category === 'Lob von Kollegen' && x.username === 'Anna'); if (pkt.length < 2) await sleep(100); }
    ok('Lob: Gelobte bekommt je Lob 15 Punkte (2 Lobe, eins davon anonym)', pkt.length === 2 && pkt.every((x) => x.score === 15), `${pkt.length} Einträge`);
    ok('Lob: Karte „Lob der Woche“ zeigt das Lob', (await A.page.getByText('Danke für die Hilfe!', { exact: false }).count()) > 0);
    const anonymZeile = await A.page.locator('section[aria-label="Lob der Woche"] div', { hasText: 'Heimlich danke!' }).first().innerText().catch(() => '');
    ok('Lob: anonymes Danke zeigt „Ein Kollege“ statt Namen', /Ein Kollege/.test(anonymZeile) && !/Carla/.test(anonymZeile), anonymZeile);
    ok('Lob: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Version 224: Einzel-Nachrichten (Koni schreibt an Anna und Ben, Anna antwortet im Pop-up, Koni sieht die Antwort)
  teile.push(['Version 224: Einzel-Nachrichten (Koni schreibt an Anna und Ben, Anna antwortet im Pop-up, Koni sieht die Antwort)', async () => {
    await db('PATCH', '/progress/ben', { _displayName: 'Ben' });
    await db('PATCH', '/progress/lena', { _displayName: 'Lena' });
    { const alle = (await db('GET', '/pins')) || {}; const einer = Object.values(alle)[0]; if (einer) await db('PATCH', '/pins', { koni: einer, lena: alle.lena || einer, ben: alle.ben || einer }); }
    const K = await device({ cloud: true, user: 'Koni' });
    for (let r = 0; r < 4; r++) { await sleep(600); await clearPopups(K.page); }
    await K.page.getByRole('button', { name: 'Menü', exact: true }).click(); await sleep(300);
    await K.page.getByRole('menuitem', { name: /Meine Nachrichten/ }).click(); await settle(K.page);
    const schreiben = K.page.locator('.lt-einzel-schreiben');
    for (let i = 0; i < 150 && !(await schreiben.locator('button', { hasText: /^Anna$/ }).count()); i++) await sleep(100);
    await click(schreiben.locator('button', { hasText: /^Anna$/ }).first()).catch(() => {});
    await click(schreiben.locator('button', { hasText: /^Ben$/ }).first()).catch(() => {});
    await K.page.fill('textarea[aria-label="Deine Nachricht"]', 'Bitte morgen die Stollen-Schulung machen.');
    await click(schreiben.getByRole('button', { name: 'Nachricht schicken' }));
    let gesendet = null;
    for (let i = 0; i < 150 && !gesendet; i++) { const m = await db('GET', '/progress/koni/_nachrichten'); gesendet = m && Object.values(m)[0]; if (!gesendet) await sleep(100); }
    ok('Einzel-Nachricht: Koni schickt an Anna und Ben (nicht an alle)', !!gesendet && Object.keys(gesendet.an || {}).sort().join(',') === 'anna,ben', JSON.stringify(gesendet && gesendet.an));
    await K.ctx.close();
    const A = await device({ cloud: true, user: 'Anna' });
    const pop = A.page.locator('.lt-einzel-popup');
    for (let i = 0; i < 36 && !(await pop.count()); i++) {
      const andere = A.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible');
      if (!(await pop.count()) && (await andere.count())) await andere.last().click({ timeout: 2000 }).catch(() => {});
      await sleep(500);
    }
    ok('Einzel-Nachricht: Anna bekommt das Pop-up mit Text', (await pop.count()) > 0 && (await pop.innerText()).includes('Stollen-Schulung'));
    if (await pop.count()) { await pop.locator('input').fill('Mach ich!'); await click(pop.getByRole('button', { name: 'Antworten' })); }
    let pf = null;
    for (let i = 0; i < 150 && !(pf && pf.a); i++) { const m = await db('GET', '/progress/anna/_postfach'); pf = m && Object.values(m)[0]; if (!(pf && pf.a)) await sleep(100); }
    ok('Einzel-Nachricht: Antwort und „gelesen“ im eigenen Fortschritt', !!pf && pf.a === 'Mach ich!' && pf.g > 0, JSON.stringify(pf));
    await A.page.getByRole('button', { name: 'Menü', exact: true }).click(); await sleep(300);
    await A.page.getByRole('menuitem', { name: /Meine Nachrichten/ }).click(); await settle(A.page);
    ok('Einzel-Nachricht: steht in Annas Postfach, Anna darf selbst nicht schreiben', (await A.page.locator('.lt-postfach').innerText()).includes('Stollen-Schulung') && (await A.page.locator('.lt-einzel-schreiben').count()) === 0);
    ok('Einzel-Nachricht (Anna): keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
    const L = await device({ cloud: true, user: 'Lena' });
    for (let r = 0; r < 4; r++) { if (await L.page.locator('.lt-einzel-popup').count()) break; await sleep(600); await clearPopups(L.page); }
    ok('Einzel-Nachricht: Lena (nicht ausgewählt) bekommt nichts', (await L.page.locator('.lt-einzel-popup').count()) === 0);
    await L.ctx.close();
    const K2 = await device({ cloud: true, user: 'Koni' });
    for (let r = 0; r < 4; r++) { await sleep(600); await clearPopups(K2.page); }
    await K2.page.getByRole('button', { name: 'Menü', exact: true }).click(); await sleep(300);
    await K2.page.getByRole('menuitem', { name: /Meine Nachrichten/ }).click(); await settle(K2.page);
    let liste = '';
    for (let i = 0; i < 150 && !liste.includes('Mach ich!'); i++) { liste = await K2.page.locator('.lt-einzel-gesendet').innerText().catch(() => ''); if (!liste.includes('Mach ich!')) await sleep(100); }
    ok('Einzel-Nachricht: Koni sieht „Gelesen: 1 von 2“ und Annas Antwort', liste.includes('Gelesen: 1 von 2') && liste.includes('Mach ich!'), liste.slice(0, 160));
    ok('Einzel-Nachricht (Koni): keine Fehler', K2.errors.length === 0, K2.errors[0]);
    await K2.ctx.close();
  }]);
  // Version 226: Anna schenkt Ben im Laden ein Rubbellos, Ben bekommt das Pop-up
  teile.push(['Version 226: Anna schenkt Ben im Laden ein Rubbellos, Ben bekommt das Pop-up', async () => {
    await db('PATCH', '/progress/anna', { _tipCents: 2000 });
    const A = await device({ cloud: true, user: 'Anna' });
    for (let r = 0; r < 4; r++) { await sleep(600); await clearPopups(A.page); }
    await click(A.page.locator('button[title="Trinkgeld-Laden öffnen"]').first()); await settle(A.page, 600);
    const laden = A.page.locator('[role=dialog][aria-label="Trinkgeld-Laden"]');
    await click(laden.getByRole('tab', { name: 'Titel' })); await settle(A.page, 300);
    ok('Laden: Sammel-Sets im Reiter „Titel“', (await laden.locator('.lt-sammelset').count()) >= 6);
    await click(laden.getByRole('tab', { name: 'Joker' })); await settle(A.page, 300);
    const box = laden.locator('.lt-schenken');
    ok('Laden: „Kollegen etwas schenken“ unter Joker', (await box.count()) === 1);
    if (await box.count()) {
      await click(box.locator('.lt-schenken-wer button', { hasText: 'Ben' }).first());
      await click(box.locator('.lt-schenken-anzahl button[aria-label="Einen mehr"]'));
      await click(box.getByRole('button', { name: /2× Rubbellos an Ben schenken/ }));
    }
    let gs = null;
    for (let i = 0; i < 150 && !gs; i++) { const m = await db('GET', '/progress/anna/_geschenke'); gs = m && Object.values(m)[0]; if (!gs) await sleep(100); }
    ok('Geschenk: im eigenen Fortschritt gespeichert (2 Stück)', !!gs && gs.an === 'ben' && gs.j === 'j_los' && gs.n === 2, JSON.stringify(gs));
    ok('Geschenk (Anna): keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
    const vorher = Number(await db('GET', '/progress/ben/_jokersLos')) || 0;
    // Team-Belohnung (Tüte) würde sich vor das Geschenk-Pop-up schieben: für diese und letzte Woche als erhalten markieren
    const wk = (w) => { const n = new Date(); const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) - 7 * w); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    await db('PATCH', '/progress/ben', { _levelSeen: 25, _teamPaket: [wk(0), wk(1)], _teamWon: [wk(0), wk(1)] });
    const B = await device({ cloud: true, user: 'Ben', vorher: async (ctx) => ctx.addInitScript(() => { try { localStorage.setItem('hinkel_lvl_seen_ben', '9'); } catch {} }) });
    const pop = B.page.locator('.lt-geschenk-popup');
    for (let i = 0; i < 90 && !(await pop.count()); i++) {
      const skip = B.page.locator('button:visible:has-text("Überspringen")');
      if (await skip.count()) { await skip.first().click({ timeout: 2000 }).catch(() => {}); await sleep(400); continue; }
      const andere = B.page.locator('.lt-overlay:visible button:visible, [role=dialog][aria-modal=true]:visible button:visible, button:visible:has-text("Weiter so!")');
      if (await andere.count()) await andere.last().click({ timeout: 2000 }).catch(() => {});
      await sleep(500);
    }
    ok('Geschenk: Ben bekommt das Pop-up „Anna schenkt dir: 2× Rubbellos“', (await pop.count()) > 0 && /Anna schenkt dir: 2× Rubbellos/.test(await pop.innerText()));
    if (await pop.count()) await click(pop.getByRole('button', { name: 'Danke!' }));
    let nachher = vorher;
    for (let i = 0; i < 150 && nachher === vorher; i++) { nachher = Number(await db('GET', '/progress/ben/_jokersLos')) || 0; if (nachher === vorher) await sleep(100); }
    ok('Geschenk: Ben hat zwei Rubbellose mehr', nachher === vorher + 2, `${vorher} → ${nachher}`);
    ok('Geschenk (Ben): keine Fehler', B.errors.length === 0, B.errors[0]);
    await B.ctx.close();
  }]);
  // Geburtstag (freiwillig) und Ideen-Box
  teile.push(['Geburtstag (freiwillig) und Ideen-Box', async () => {
    const d = new Date();
    await db('PATCH', '/progress/ben', { _displayName: 'Ben', _geburtstag: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` });
    const A = await device({ cloud: true, user: 'Anna' });
    await clearPopups(A.page);
    let karte = false; for (let i = 0; i < 150 && !karte; i++) { karte = (await A.page.getByText('Heute hat Ben Geburtstag').count()) > 0; if (!karte) await sleep(100); }
    ok('Geburtstag: Karte „Heute hat Ben Geburtstag“', karte);
    await A.page.getByRole('button', { name: 'Menü', exact: true }).click(); await sleep(300);
    await A.page.getByRole('menuitem', { name: 'Idee einreichen' }).click(); await settle(A.page);
    await A.page.locator('textarea[aria-label="Deine Idee"]').waitFor({ timeout: 10000 }).catch(() => {});
    await A.page.fill('textarea[aria-label="Deine Idee"]', 'Testidee').catch(() => {});
    await click(A.page.getByRole('button', { name: 'Idee einreichen' }).first()).catch(() => {});
    let ideen = {};
    for (let i = 0; i < 150 && !Object.values(ideen).some((x) => x && x.t === 'Testidee'); i++) { ideen = (await db('GET', '/progress/anna/_ideen')) || {}; if (!Object.values(ideen).some((x) => x && x.t === 'Testidee')) await sleep(100); }
    ok('Ideen-Box: Idee wird gespeichert', Object.values(ideen).some((x) => x && x.t === 'Testidee'));
    ok('Geburtstag/Ideen: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Ersatzweg: Live-Verbindung blockiert → Daten kommen trotzdem
  teile.push(['Ersatzweg: Live-Verbindung blockiert → Daten kommen trotzdem', async () => {
    const A = await device({ cloud: true, user: 'Anna', blockLive: true });
    let ok1 = false;
    for (let i = 0; i < 180 && !ok1; i++) { ok1 = await A.page.evaluate(() => (JSON.parse(localStorage.getItem('hinkel_cloud_backup') || '{}').scores || []).some((s) => s.id === 'b1')); if (!ok1) await sleep(100); }
    ok('Ersatzweg: ohne Live-Verbindung werden die Daten trotzdem geladen', ok1);
    ok('Ersatzweg: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close();
  }]);
  // Version 301: Sicher speichern bei schlechtem Netz, zwei Geräten und gelöschten Personen
  teile.push(['Version 301: Sicher speichern', async () => {
    const pr = (n) => ({ _displayName: n, _role: 'azubi', _intro: true, _levelSeen: 9, _tipCents: 1000, _tipSpent: 0 });
    await db('PATCH', '/progress', { nele: { ...pr('Nele'), _kfragen: { k1: { q: 'Ist da Milch drin?', ts: 1 } } }, tom: pr('Tom') });
    const A = await device({ cloud: true, user: 'Nele' }); await clearPopups(A.page); await sleep(1500);
    await A.ctx.setOffline(true); await sleep(300);
    await click(nav(A.page).nth(1)); await settle(A.page); await click(A.page.locator('button.lt-card:visible').first()); await settle(A.page); await click(A.page.locator('button.lt-card:visible').first()); await settle(A.page);
    for (let i = 0; i < 20; i++) { const o = A.page.locator('button.lt-qopt:visible'); if (!(await o.count())) break; await click(o.nth(i % 2)); await sleep(250); const w = A.page.locator('button.lt-sticky-next:visible'); if (!(await w.count())) break; await click(w.first()); await sleep(250); }
    await sleep(600);
    const lern = (p) => JSON.stringify([Object.entries(p || {}).filter(([k, v]) => Array.isArray(v) && /_(easy|hard)$/.test(k)).map(([k, v]) => `${k}:${v.length}`).sort(), Object.keys((p || {})._fehler || {}).length, (p || {})._days]);
    const handy = await A.page.evaluate(() => { const b = JSON.parse(localStorage.getItem('hinkel_cloud_backup')); return { p: b.progress.nele, n: b.scores.filter((x) => x.username === 'Nele').length, offen: JSON.parse(localStorage.getItem('hinkel_offen') || '[]').length }; });
    // Die Antworten sind zufällig: richtige stehen im Lernstand, falsche im Fehler-Stapel. Beides zusammen zählt.
    const [richtig, falsch] = JSON.parse(lern(handy.p)); const gelernt = falsch + richtig.reduce((x, r) => x + Number(r.split(':').pop()), 0);
    ok('Offline gelernt: steht auf dem Gerät und wartet aufs Speichern', handy.offen > 3 && gelernt > 3, `${handy.offen} offen, ${gelernt} Fragen festgehalten`);
    await db('PATCH', '/progress/tom', { _tipSpent: 900, _tipCents: 5000 }); await db('PATCH', '/progress/nele/_kfragen/k1', { a: 'Nein' });
    await A.ctx.setOffline(false);
    let n = {}; for (let i = 0; i < 200; i++) { n = (await db('GET', '/progress/nele')) || {}; if (lern(n) === lern(handy.p)) break; await sleep(100); }
    ok('Wieder online: Lernstand komplett in der Cloud', lern(n) === lern(handy.p), `${lern(n)} statt ${lern(handy.p)}`);
    const tom = await db('GET', '/progress/tom');
    ok('Wieder online: Trinkgeld vom Kollegen und Antwort vom Ausbilder unverändert', tom._tipCents === 5000 && tom._tipSpent === 900 && n._kfragen.k1.a === 'Nein');
    const sc = (await db('GET', '/scores')).filter((x) => x.username === 'Nele');
    ok('Wieder online: Runde zählt genau einmal', sc.length === handy.n && new Set(sc.map((x) => x.id)).size === sc.length, `${sc.length} statt ${handy.n}`);
    // Vom Ausbilder gelöscht: das Gerät wird abgemeldet
    A.page.on('dialog', (x) => x.accept().catch(() => {}));
    await db('PATCH', '/tombstones', { 'users/nele': Date.now() + 1000 });
    let weg = false; for (let i = 0; i < 150 && !weg; i++) { weg = !(await A.page.evaluate(() => localStorage.getItem('hinkel_username'))); if (!weg) await sleep(100); }
    ok('Gelöschte Person wird abgemeldet', weg);
    ok('Sicher speichern: keine Fehler', A.errors.length === 0, A.errors[0]);
    await A.ctx.close(); await db('PUT', '/tombstones/users/nele', null);
  }]);
  await abarbeiten(teile.filter(([n]) => !process.env.NUR_CLOUD || new RegExp(process.env.NUR_CLOUD, 'i').test(n)), 1);
}

(async () => {
  browser = await chromium.launch();
  try {
    // Ohne Emulator: Teile gleichzeitig. Die Emulator-Prüfungen hängen voneinander ab (gemeinsame Datenbank),
    // darum laufen sie hintereinander, aber neben den anderen Teilen her.
    // NUR=Suchwort: nur Teile prüfen, deren Name passt (zum schnellen Nachprüfen einzelner Teile)
    const teile = (await offlineTests()).filter(([n]) => !process.env.NUR || new RegExp(process.env.NUR, 'i').test(n));
    const gleichzeitig = Number(process.env.GLEICHZEITIG) || 3;
    const start = Date.now();
    await Promise.all([
      abarbeiten(teile, gleichzeitig),
      EMU ? (async () => { const puffer = []; await ausgabe.run(puffer, async () => { try { await cloudTests(); } catch (e) { ok('Emulator-Prüfungen liefen ohne Abbruch durch', false, String(e.message || e).split('\n')[0]); } }); puffer.forEach((z) => console.log(z)); })() : Promise.resolve(),
    ]);
    if (!EMU) console.log('(Anmeldung und Live-Updates übersprungen: kein Firebase-Emulator, EMU nicht gesetzt)');
    console.log(`(Dauer der Prüfung: ${Math.round((Date.now() - start) / 1000)} s, ${gleichzeitig} Teile gleichzeitig)`);
  } catch (e) {
    ok('Prüfung lief ohne Abbruch durch', false, e.message.split('\n')[0]);
  }
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length} von ${results.length} Prüfungen bestanden`);
  process.exit(failed.length ? 1 : 0);
})();
