// Bündelt Three.js klein nach public/abschalten/drei.js. Aufruf: node tools/abschalten/drei/bau-engine.mjs (nur nötig, wenn engine.mjs oder die Version sich ändert)
import { rolldown } from 'rolldown';
import { fileURLToPath } from 'node:url';
const hier = (p) => fileURLToPath(new URL(p, import.meta.url));
const b = await rolldown({ input: hier('./engine.mjs'), treeshake: true });
const { output } = await b.write({ file: hier('../../../public/abschalten/drei.js'), format: 'iife', name: 'THREE', minify: true });
console.log('gebaut: public/abschalten/drei.js', output[0].code.length, 'Zeichen');
