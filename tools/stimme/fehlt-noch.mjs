// Schreibt auf, welche Quiz-Texte noch keine Tondatei haben (tools/stimme/fehlt-noch.json), ohne Google.
// Nötig, wenn neue Fragen dazukommen, aber der Google-Schlüssel gerade nicht geht. Danach erzeugen.mjs und saetze.mjs
// laufen lassen, sobald er wieder geht, und dieses Skript noch einmal (die Liste ist dann leer).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = mkdtempSync(path.join(ROOT, 'node_modules', '.lt-ton-')), req = createRequire(import.meta.url);
try {
  execFileSync(path.join(ROOT, 'node_modules/.bin/tsc'), ['src/daten/questions.ts', 'src/hilfen/vorlesen.ts', 'src/daten/shopProducts.ts', 'src/daten/thekenSaetze.ts', 'src/components/karteikarten/daten.tsx', '--ignoreConfig', '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck', '--esModuleInterop', '--jsx', 'react-jsx', '--rootDir', 'src'], { cwd: ROOT, stdio: 'pipe' });
  const Q = req(path.join(out, 'daten/questions.js')), S = req(path.join(out, 'hilfen/stimme.js')), V = req(path.join(out, 'hilfen/vorlesen.js'));
  const da = new Set(JSON.parse(readFileSync(path.join(ROOT, 'public/stimme/index.json'), 'utf8'))), satz = new Set(JSON.parse(readFileSync(path.join(ROOT, 'public/stimme/saetze/index.json'), 'utf8')));
  const f = new Set();
  [...Q.questions, ...Q.examQuestions].forEach((q) => {
    const t = S.hoerTexte(q); [t.frage, t.antwort].map(S.stimmeKey).forEach((k) => { if (!da.has(k)) f.add(k); });
    V.saetze(V.quizVorherText(q.question, q.options)).map((x) => V.satzKey(x)).forEach((k) => { if (!satz.has(k)) f.add(k); });
  });
  // Version 314: auch Steckbriefe, „Gute Sätze für die Theke“ und Wörterbuch
  const merke = (t) => V.saetze(t).map((x) => V.satzKey(x)).forEach((k) => { if (!satz.has(k)) f.add(k); });
  req(path.join(out, 'daten/shopProducts.js')).SHOP_PRODUCTS.forEach((p) => { merke(V.steckbriefText(p)); merke(V.bilderText(p)); });
  req(path.join(out, 'daten/thekenSaetze.js')).THEKEN_SAETZE.flatMap((g) => g.saetze).forEach(merke);
  req(path.join(out, 'components/karteikarten/daten.js')).DICT_ALL.map((e) => V.englischKey(e.say || e.en)).forEach((k) => { if (!satz.has(k)) f.add(k); });
  writeFileSync(path.join(ROOT, 'tools/stimme/fehlt-noch.json'), JSON.stringify([...f]) + '\n');
  console.log(`${f.size} Texte haben noch keine Tondatei.`);
} finally { rmSync(out, { recursive: true, force: true }); }
