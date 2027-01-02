# ═══ Blender-Werkstatt für „Zum Abschalten“ (Version 316) ═══
# Hilfen zum Formen der Modelle. Achsen wie in den Spielen: x rechts, y oben, z nach vorn (zum Spieler).
# Farben: '#RRGGBB', eine Funktion f(Punkte, Normalen) -> Farben 0..1, oder '@name' (Platzhalter, den das Spiel einfärbt, z. B. '@hemd').
import bpy, bmesh, gzip, json, math
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

TEILE, BILDER = {}, {}
GOLD = math.pi * (3 - math.sqrt(5))


def hexf(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def misch(a, b, u):
    a, b = (hexf(q) if isinstance(q, str) else np.asarray(q) for q in (a, b)); u = np.clip(np.asarray(u, float), 0, 1)
    return a + (b - a) * (u[..., None] if u.ndim else u)
def stufe(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def verlauf(unten, oben, a=None, b=None, rau=0, achse=1, saat=1):
    """Farbverlauf von unten nach oben, mit etwas Unruhe"""
    def f(P, N):
        v = P[:, achse]; lo = v.min() if a is None else a; hi = v.max() if b is None else b
        u = (v - lo) / max(1e-6, hi - lo)
        if rau: u = u + rau * rauschen(P / max(1e-6, np.ptp(P, axis=0).max()) * 6, saat)
        return misch(unten, oben, u)
    return f
def rauschen(P, saat=1, lagen=3):
    """Weiches Rauschen, ungefähr -1 bis 1"""
    r = np.random.default_rng(saat); s = np.zeros(len(P)); g = 1.0; n = 0
    for _ in range(lagen):
        for _ in range(5):
            k = r.normal(size=3); k *= (1.0 + r.random()) / np.linalg.norm(k); s += g * np.sin(P @ k * (2 ** _ * .0 + 1) / g * 1.0 + r.random() * 6.28); n += g * g / 2
        g *= .5
    return s / math.sqrt(n) * .6


def _szene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)


def netz(punkte, flaechen, farben=None):
    me = bpy.data.meshes.new('n'); me.from_pydata([tuple(map(float, p)) for p in punkte], [], [tuple(map(int, f)) for f in flaechen]); me.validate()
    if farben is not None:
        a = me.color_attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(me.vertices), 4), np.float32); c[:, :3] = farben; a.data.foreach_set('color', c.ravel())
    o = bpy.data.objects.new('n', me); bpy.context.collection.objects.link(o); return o


def kugelnetz(n, m):
    """Einheitskugel, Pole oben und unten"""
    P = [(0, -1, 0)]
    for j in range(1, m):
        t = -math.pi / 2 + math.pi * j / m
        P += [(math.cos(t) * math.sin(2 * math.pi * i / n), math.sin(t), math.cos(t) * math.cos(2 * math.pi * i / n)) for i in range(n)]
    P.append((0, 1, 0)); k = lambda j, i: 1 + (j - 1) * n + i % n; F = [(0, k(1, i + 1), k(1, i)) for i in range(n)]
    for j in range(1, m - 1): F += [(k(j, i), k(j, i + 1), k(j + 1, i + 1), k(j + 1, i)) for i in range(n)]
    F += [(k(m - 1, i), k(m - 1, i + 1), len(P) - 1) for i in range(n)]; return np.array(P, float), F


def rund2d(pkt, r, n=5):
    """Vieleck mit runden Ecken; r = Zahl oder Liste"""
    R = r if isinstance(r, (list, tuple)) else [r] * len(pkt); P = []
    for i, p in enumerate(pkt):
        p = np.array(p, float); a = np.array(pkt[i - 1], float) - p; b = np.array(pkt[(i + 1) % len(pkt)], float) - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); q = min(R[i], la * .49, lb * .49)
        if q < .05: P.append(tuple(p)); continue
        s, e = p + a / la * q, p + b / lb * q
        for k in range(n + 1): t = k / n; P.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e))
    return P


def kurve(pkt, n, zu=False):
    """Glatte Kurve durch die Punkte (Catmull-Rom)"""
    Q = np.array(pkt, float); k = len(Q); out = []; seg = k if zu else k - 1
    for i in range(n + (0 if zu else 1)):
        u = i / n * seg; j = min(int(u), seg - 1); t = u - j; g = (lambda a: Q[a % k]) if zu else (lambda a: Q[max(0, min(k - 1, a))])
        a, b, c, d = g(j - 1), g(j), g(j + 1), g(j + 2); out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


class Teil:
    """Ein fertiges Bauteil. Am Ende fertig() rufen (oder mit „with“ benutzen)."""
    def __init__(s, name, ao=.3, staerke=.62, boden=False): s.name, s.ao, s.staerke, s.boden, s.l = name, ao, staerke, boden, []; _szene()
    def __enter__(s): return s
    def __exit__(s, typ, *a):
        if typ is None: s.fertig()

    def dazu(s, o, farbe, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1, art='matt', glatt=40, form=None, dreiecke=0, faser=None, mod=()):
        """Objekt auswerten und einsammeln"""
        for typ, werte in mod:
            m = o.modifiers.new('m', typ)
            for k, v in werte.items(): setattr(m, k, v)
        if dreiecke:
            bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles); e.to_mesh_clear()
            if n > dreiecke: o.modifiers.new('d', 'DECIMATE').ratio = dreiecke / n
        bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e)
        V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float)
        if form: V = np.asarray(form(V), float); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.update()
        if not any(t == 'BEVEL' for t, _ in mod):
            me.shade_smooth()
            if glatt < 180: me.set_sharp_from_angle(angle=math.radians(glatt))
        me.calc_loop_triangles(); nt = len(me.loop_triangles); L = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', L); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi)
        cn = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3).astype(float); P, N = V[vi[L]], cn[L]; slot = ''; ton = 1.0
        if isinstance(farbe, str) and farbe[0] == '@':
            slot = farbe[1:]; C = np.ones((len(P), 3))
            if '*' in slot: slot, f = slot.split('*'); C = C * float(f)
        elif isinstance(farbe, str): C = np.tile(hexf(farbe), (len(P), 1))
        elif farbe is None: a = me.color_attributes['farbe']; c = np.empty(len(V) * 4, np.float32); a.data.foreach_get('color', c); C = c.reshape(-1, 4)[vi[L], :3].astype(float)
        elif isinstance(farbe, tuple): slot = farbe[0]; C = np.asarray(farbe[1](P, N), float); C = np.repeat(C[:, None], 3, 1) if C.ndim == 1 else C
        else: C = np.asarray(farbe(P, N), float)
        U = np.zeros((len(P), 2))
        if art in ('holz', 'kruste'):
            g = np.ptp(V, axis=0); ax = int(np.argmax(g)) if faser is None else faser; off = np.array([(len(s.l) * 37.3) % 97, (len(s.l) * 61.7) % 89])
            if art == 'kruste': D = P.reshape(-1, 3, 3); fn = np.abs(np.cross(D[:, 1] - D[:, 0], D[:, 2] - D[:, 0])); d = np.repeat(np.argmax(fn, 1), 3); U = np.stack([np.where(d == 0, P[:, 2] + 31, P[:, 0]), np.where(d == 1, P[:, 2], P[:, 1] + 17)], 1)
            else:
                an = np.abs(N).copy(); an[:, ax] *= .6; d = np.argmax(an, 1); rest = [[2, 1], [2, 0], [0, 1]]; q = np.array([[c for c in r if c != ax][0] if len([c for c in r if c != ax]) else r[0] for r in rest])[d]; U = np.stack([P[:, ax], P[np.arange(len(P)), q]], 1) + off
        M = np.array(Euler((rx, ry, rz), 'ZYX').to_matrix()); S = np.array([sx, sy, sz], float); P2 = (P * S) @ M.T + [x, y, z]; N2 = (N / S) @ M.T; N2 /= np.maximum(1e-9, np.linalg.norm(N2, axis=1))[:, None]
        if sx * sy * sz < 0:
            k = np.arange(len(P2)).reshape(-1, 3)[:, ::-1].ravel(); P2, N2, C, U = P2[k], N2[k], C[k], U[k]
        s.l.append(dict(P=P2, N=N2, C=C, U=U, art=art, slot=slot)); bpy.data.objects.remove(o, do_unlink=True); return s

    # ── Grundformen ──
    def kasten(s, x, y, z, w, h, d, farbe, r=1, n=1, mitte=False, form=None, **k):
        o = netz([(a * w / 2, b * h / 2, c * d / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); r = min(r, w * .49, h * .49, d * .49)
        mod = [('BEVEL', dict(width=r, segments=n, limit_method='NONE', harden_normals=False))] if r > .05 else []; return s._kante(o, farbe, mod, form, x=x, y=y + (0 if mitte else h / 2), z=z, **k)
    def _kante(s, o, farbe, mod, form, **k):
        if mod: o.data.shade_smooth(); mod = mod + [('WEIGHTED_NORMAL', dict(keep_sharp=False))]
        return s.dazu(o, farbe, mod=mod, form=form, **k)
    def kugel(s, x, y, z, r, farbe, n=20, m=12, form=None, **k): P, F = kugelnetz(n, m); return s.dazu(netz(P * r, F), farbe, x=x, y=y, z=z, glatt=k.pop('glatt', 180), form=form, **k)
    def dreh(s, profil, farbe, x=0, y=0, z=0, n=28, glatt=35, zu=True, **k):
        """Gedrehtes Teil; profil = (Radius, Höhe) von unten nach oben"""
        P, F, R = [], [], []
        for r, h in profil:
            if r < 1e-4: R.append([len(P)] * n); P.append((0, h, 0))
            else: R.append(list(range(len(P), len(P) + n))); P += [(r * math.sin(2 * math.pi * i / n), h, r * math.cos(2 * math.pi * i / n)) for i in range(n)]
        for a, b in zip(R, R[1:]):
            for i in range(n):
                j = (i + 1) % n; f = [a[i], a[j], b[j], b[i]]; f = [q for t, q in enumerate(f) if q not in f[:t]]
                if len(f) > 2: F.append(f)
        for q, um in ((R[0], True), (R[-1], False)):
            if zu and q[0] != q[1]: F.append(q[::-1] if um else q)
        return s.dazu(netz(P, F), farbe, x=x, y=y, z=z, glatt=glatt, **k)
    def zyl(s, x, y, z, ro, ru, h, farbe, r=0, n=20, mitte=False, **k):
        """Zylinder (oben ro, unten ru), r = runde Kante"""
        u = -h / 2 if mitte else 0; r = min(r, h * .49, *(q * .9 for q in (ro, ru) if q > 0)) if r else 0
        if r: p = [(0, u)] + [(ru - r + r * math.sin(t), u + r - r * math.cos(t)) for t in (0, .52, 1.05, 1.57)] + [(ro - r + r * math.cos(t), u + h - r + r * math.sin(t)) for t in (0, .52, 1.05, 1.57)] + [(0, u + h)]
        else: p = [(ru, u), (ro, u + h)]
        return s.dreh(p, farbe, x=x, y=y, z=z, n=n, glatt=k.pop('glatt', 50), **k)
    def rohr(s, pkt, r, farbe, n=24, m=10, zu=False, kappe=True, **k):
        """Schlauch durch die Punkte; r = Zahl, Liste oder Funktion(0..1)"""
        K = kurve(pkt, n, zu); t = (np.roll(K, -1, 0) - np.roll(K, 1, 0)) if zu else np.gradient(K, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; ref = np.array([0, 1, 0.]) if abs(t[0][1]) < .9 else np.array([1., 0, 0]); P, F = [], []; nn = np.cross(t[0], ref); nn /= np.linalg.norm(nn); R = []
        for i in range(len(K)):
            nn = nn - t[i] * (nn @ t[i]); nn /= np.linalg.norm(nn); b = np.cross(t[i], nn); u = i / max(1, len(K) - (0 if zu else 1)); q = r(u) if callable(r) else np.interp(u, np.linspace(0, 1, len(r)), r) if isinstance(r, (list, tuple)) else r; R.append(q); P += [K[i] + q * (math.cos(2 * math.pi * j / m) * nn + math.sin(2 * math.pi * j / m) * b) for j in range(m)]
        L = len(K)
        for i in range(L if zu else L - 1): F += [(i * m + j, i * m + (j + 1) % m, (i + 1) % L * m + (j + 1) % m, (i + 1) % L * m + j) for j in range(m)]
        if not zu:
            for i, v in ((0, -1), (L - 1, 1)):
                if kappe:
                    a = [i * m + j for j in range(m)]
                    for f in (.5, .87):
                        e = len(P); c = math.sqrt(1 - f * f); P += [K[i] + (P[i * m + j] - K[i]) * c + t[i] * v * R[i] * f for j in range(m)]; b = list(range(e, e + m)); F += [(a[j], a[(j + 1) % m], b[(j + 1) % m], b[j])[::v] for j in range(m)]; a = b
                    P.append(K[i] + t[i] * v * R[i]); F += [(a[j], a[(j + 1) % m], len(P) - 1)[::v] for j in range(m)]
                else: F.append([i * m + j for j in range(m)][::v])
        return s.dazu(netz(P, F), farbe, glatt=k.pop('glatt', 60), **k)
    def loft(s, schnitte, farbe, n=24, m=0, nach=None, rund=True, **k):
        """Hülle aus Querschnitten (z, halbe Breite, unten, oben, Eckigkeit 0.2 eckig .. 1 rund[, Breite oben/unten]); m = Zahl der Zwischenschnitte"""
        Q = np.array([list(q) + [1] * (6 - len(q)) for q in schnitte], float)
        if m: u = np.linspace(0, len(Q) - 1, m + 1); u = np.unique(np.concatenate([u, np.arange(len(Q))])); Q = np.stack([np.interp(u, np.arange(len(Q)), Q[:, j]) for j in range(6)], 1)
        a = np.linspace(0, 2 * math.pi, n, endpoint=False) + math.pi / n; P, F = [], []
        for z, w, u, o, e, v in Q:
            X = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; Y = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e; P += [(w * X[i] * (1 + (v - 1) * max(0, Y[i])), (u + o) / 2 + (o - u) / 2 * Y[i], z) for i in range(n)]
        L = len(Q); auf = Q[-1, 0] > Q[0, 0]
        for i in range(L - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)[::1 if auf else -1] for j in range(n)]
        for i, um in ((0, auf), (L - 1, not auf)): F.append([i * n + j for j in range(n)][::-1 if um else 1])
        return s.dazu(netz(P, F), farbe, glatt=k.pop('glatt', 50), **k)
    def wand(s, pkt, x, seite, dicke, farbe, **k):
        """Platte an einer Seitenwand: Umriss (z, y), Mitte bei x = seite * x"""
        return s.platte([(-seite * a, b) for a, b in pkt], dicke, farbe, x=seite * x, ry=seite * math.pi / 2, **k)
    def ring(s, x, y, z, r, d, farbe, n=28, m=8, **k): return s.rohr([(r * math.cos(a), r * math.sin(a), 0) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)], d, farbe, n=n, m=m, zu=True, x=x, y=y, z=z, **k)
    def platte(s, pkt, dicke, farbe, r=.8, n=1, x=0, y=0, z=0, form=None, **k):
        """Umriss (x, y) mit Dicke in z (Mitte bei z), runde Kanten"""
        if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pkt, list(pkt[1:]) + [pkt[0]])) < 0: pkt = pkt[::-1]
        k0 = len(pkt); o = netz([(a, b, -dicke / 2) for a, b in pkt] + [(a, b, dicke / 2) for a, b in pkt], [list(range(k0))[::-1], list(range(k0, 2 * k0))] + [(i, (i + 1) % k0, k0 + (i + 1) % k0, k0 + i) for i in range(k0)])
        mod = [('BEVEL', dict(width=min(r, dicke * .49), segments=n, limit_method='ANGLE', angle_limit=math.radians(50)))] if r > .05 else []; return s._kante(o, farbe, mod, form, x=x, y=y, z=z, **k)
    def seite(s, pkt, breite, farbe, x=0, y=0, z=0, **k):
        """Seitenansicht (z, y) quer über die Breite gezogen (Autos, Dächer)"""
        return s.platte([(-a, b) for a, b in pkt], breite, farbe, x=x, y=y, z=z, ry=math.pi / 2 + k.pop('ry', 0), **k)
    def weich(s, kugeln, farbe=None, fein=.06, glaetten=4, dreiecke=1500, form=None, **k):
        """Kugeln zu einer glatten Form verschmelzen: (x, y, z, Radius, Farbe[, (sx, sy, sz)[, (rx, ry, rz)]])"""
        P, F, Z = [], [], []
        for q in kugeln:
            p, f = kugelnetz(28, 18); sk = np.array(q[5] if len(q) > 5 and q[5] else (1, 1, 1), float) * q[3]; M = np.array(Euler(q[6], 'ZYX').to_matrix()) if len(q) > 6 else np.eye(3); e = len(P); P += list((p * sk) @ M.T + np.array(q[:3])); F += [[i + e for i in g] for g in f]; Z.append((np.array(q[:3], float), sk, M, q[4]))
        o = netz(P, F); gr = np.ptp(np.array(P), axis=0).max()
        for typ, w in (('REMESH', dict(mode='VOXEL', voxel_size=gr * fein / 2, use_smooth_shade=True)), ('SMOOTH', dict(factor=.5, iterations=glaetten))):
            m = o.modifiers.new('m', typ)
            for a, b in w.items(): setattr(m, a, b)
        def farbe2(Q, N):
            d = np.stack([(np.linalg.norm(((Q - c) @ M) / sk, axis=1) - 1) * sk.min() for c, sk, M, _ in Z], 1); w = np.exp(-(d - d.min(1)[:, None]) / (gr * .012)); w /= w.sum(1)[:, None]; return w @ np.stack([hexf(f) for *_, f in Z])
        k.pop('glatt', 0); return s.dazu(o, farbe or farbe2, glatt=180, dreiecke=dreiecke, form=form, **k)

    # ── Schatten in den Ecken ausrechnen und ablegen ──
    def fertig(s):
        P = np.concatenate([q['P'] for q in s.l]); n = len(P) // 3; baum = BVHTree.FromPolygons([tuple(p) for p in P], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(n)]); gr = float(np.linalg.norm(np.ptp(P, axis=0))); weit = gr * s.ao; un = P[:, 1].min()
        R = 20; ri = [(math.sqrt(1 - (i + .5) / R) * math.cos(i * GOLD), math.sqrt(1 - (i + .5) / R) * math.sin(i * GOLD), math.sqrt((i + .5) / R)) for i in range(R)]; teile = []
        for art, slot in sorted({(q['art'], q['slot']) for q in s.l}):
            L = [q for q in s.l if (q['art'], q['slot']) == (art, slot)]; A = np.concatenate([np.concatenate([q['P'], q['N'] * 100, q['C'] * 250, q['U']], 1) for q in L])
            _, erst, um = np.unique(np.round(A / np.array([gr * .0004] * 3 + [9] * 3 + [5] * 3 + [gr * .001] * 2)), axis=0, return_index=True, return_inverse=True); um = um.ravel(); A = A[erst]; d = um.reshape(-1, 3); d = d[(d[:, 0] != d[:, 1]) & (d[:, 1] != d[:, 2]) & (d[:, 0] != d[:, 2])]
            reihe = np.full(len(A), -1); k = 0   # Reihenfolge nach Gebrauch: packt besser
            for v in d.ravel():
                if reihe[v] < 0: reihe[v] = k; k += 1
            d = reihe[d]; gut = reihe >= 0; B = np.empty((k, A.shape[1])); B[reihe[gut]] = A[gut]; p, nn, c, uv = B[:, :3], B[:, 3:6] / 100, B[:, 6:9] / 250, B[:, 9:]; nn = nn / np.maximum(1e-6, np.linalg.norm(nn, axis=1))[:, None]
            if '+' in slot: c = np.stack([np.ones(k), c[:, 0], np.zeros(k)], 1)   # zwei Platzhalter: erster Wert = Schatten, zweiter = Mischung
            if art not in ('glut', 'glas', 'licht'):
                for i in range(k):
                    N = Vector(nn[i]); t = N.orthogonal().normalized(); b = N.cross(t); o = Vector(p[i]) + N * gr * .004; z = 0
                    for a1, b1, c1 in ri:
                        r = t * a1 + b * b1 + N * c1; h = baum.ray_cast(o, r, weit)[3]
                        if h is not None: z += 1 - h / weit * .7
                        elif s.boden and r.y < -.05 and (o.y - un) / -r.y < weit: z += .7
                    f = (1 - s.staerke * (z / R)) ** .75
                    if '+' in slot: c[i, 0] *= f
                    else: c[i] *= f
            teile.append(dict(a=art, s=slot, p=p, n=nn, c=np.clip(c, 0, 1), u=uv if art in ('holz', 'kruste') else None, d=d))
        TEILE[s.name] = teile


def fein_punkte(name): return sum(len(t['p']) for t in TEILE[name]), sum(len(t['d']) for t in TEILE[name])


def packen(ziel):
    """Alles in eine Datei: Länge des Kopfs, Kopf (JSON), dann die Zahlenreihen; zusammen mit gzip gepackt"""
    kopf, roh = {'teile': {}, 'bilder': {}}, bytearray()
    def reihe(a):   # Unterschiede zum Vorgänger, unteres und oberes Byte getrennt
        d = np.diff(a.astype(np.int64), axis=0, prepend=0).astype(np.int64) & 0xFFFF; d = d.T; roh.extend((d & 255).astype(np.uint8).tobytes()); roh.extend((d >> 8).astype(np.uint8).tobytes())
    for name, teile in TEILE.items():
        P = np.concatenate([t['p'] for t in teile]); lo = P.min(0); gr = float(np.ptp(P, axis=0).max()) or 1; T = []
        for t in teile:
            e = dict(a=t['a'], v=len(t['p']), d=len(t['d']), o=len(roh));
            if t['s']: e['s'] = t['s']
            reihe(np.round((t['p'] - lo) / gr * 8191)); roh.extend((np.round(t['n'] * 127).astype(np.int8)).T.tobytes()); roh.extend(np.round(t['c'] * 255).astype(np.uint8).T.tobytes())
            if t['u'] is not None: ul = t['u'].min(0); ug = float(np.ptp(t['u'], axis=0).max()) or 1; e['u'] = [round(float(q), 3) for q in (*ul, ug)]; reihe(np.round((t['u'] - ul) / ug * 8191))
            assert len(t['p']) < 65536, name; reihe(t['d'].reshape(-1, 1)); T.append(e)
        kopf['teile'][name] = dict(b=[round(float(q), 3) for q in lo] + [round(gr, 3)], t=T)
    for name, b in BILDER.items(): kopf['bilder'][name] = dict(n=b.shape[0], o=len(roh)); roh.extend(b.astype(np.uint8).tobytes())
    j = json.dumps(kopf, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); daten = gzip.compress(len(j).to_bytes(4, 'little') + j + bytes(roh), 9, mtime=0); open(ziel, 'wb').write(daten); return len(daten)
