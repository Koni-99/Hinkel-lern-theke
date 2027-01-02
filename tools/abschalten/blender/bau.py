# Baut alle Blender-Modelle nach public/abschalten/modelle.bin (Version 316).
# Aufruf aus dem Hauptordner: python3 tools/abschalten/blender/bau.py   (braucht: pip install bpy==5.3.1)
# Nur nötig, wenn sich hier ein Modell ändert. Die Spiele holen die Teile mit Bau.teil(name) bzw. d3_teil(name), siehe drei/teile.js.
import importlib, os, sys, time
hier = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, hier); sys.dont_write_bytecode = True
import werk
for m in ['gemeinsam', 'tour', 'raum', 'schutz', 'grund']:
    if os.path.exists(f'{hier}/{m}.py'): t = time.time(); v = len(werk.TEILE); importlib.import_module(m).alles(); print(m, len(werk.TEILE) - v, 'Teile', round(time.time() - t, 1), 's', flush=True)
if '-v' in sys.argv:
    for n in werk.TEILE: print('  ', n, *werk.fein_punkte(n))
ziel = os.path.join(hier, '..', '..', '..', 'public', 'abschalten', 'modelle.bin'); print('gebaut: public/abschalten/modelle.bin', werk.packen(ziel) // 1024, 'KB')
