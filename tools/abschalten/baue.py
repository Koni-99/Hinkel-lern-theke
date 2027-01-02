# Baut public/abschalten/index.html aus den Dateien in diesem Ordner (Version 266, ergänzt 268, 298).
# Aufruf aus dem Hauptordner: python3 tools/abschalten/baue.py [andere-zieldatei.html]
# Zusatzdateien eines Spiels heißen <spiel>-<name>.js (z. B. lauf-orte.js) und kommen automatisch vor dem Spiel dazu.
import glob, os, sys
d = os.path.dirname(os.path.abspath(__file__))
spiele = ['lauf', 'chaos', 'tour', 'schutz', 'schleuder', 'stapler']
teile = [open(f'{d}/teigi.js').read(), open(f'{d}/core.js').read(), open(f'{d}/drei/basis.js').read(), open(f'{d}/drei/licht.js').read(), open(f'{d}/drei/teile.js').read(), open(f'{d}/drei/modelle.js').read()]
for s in spiele:
    teile += [open(p).read() for p in sorted(glob.glob(f'{d}/spiele/{s}-*.js'))] + [open(f'{d}/spiele/{s}.js').read()]
# Version 300: 3D-Welten (drei/<spiel>.js); Three.js selbst liegt gebündelt in public/abschalten/drei.js (drei/bau-engine.mjs)
teile += [open(f'{d}/drei/{s}.js').read() for s in spiele if os.path.exists(f'{d}/drei/{s}.js')]
teile += [open(f'{d}/runde.js').read(), open(f'{d}/dauer.js').read(), open(f'{d}/rand.js').read(), open(f'{d}/einbettung.js').read()]
html = open(f'{d}/rahmen.html').read().replace('<!--SKRIPTE-->', '<script>\n' + '\n'.join(teile) + '\n</script>')
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(d, '..', '..', 'public', 'abschalten', 'index.html')
os.makedirs(os.path.dirname(os.path.abspath(ziel)), exist_ok=True)
open(ziel, 'w').write(html)
print('gebaut:', os.path.relpath(ziel), len(html), 'Zeichen')
