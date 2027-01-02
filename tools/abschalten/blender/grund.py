# ═══ Böden, Wände, Decken, Spielfeld und Kleinteile (Version 316) ═══
# g_…: überall, b_…: Böden 360 breit (x 0..360, Oberkante y = 0), l_…: Teigi-Lauf, c_…: Chaos, z_…: Schädlinge, x_…: Schleuder, y_…: Stapler, t_…: Tour
from werk import *

def wie(slot, v): return (slot, lambda P, N, v=v: np.full(len(P), v))          # Platzhalter-Farbe, etwas dunkler
def mix(v): return ('a+b', lambda P, N, v=v: np.full(len(P), v))               # zwischen zwei Platzhaltern
def feld(x0, x1, y0, y1, nx, ny, hoehe, flach=False):
    """Gitter mit Höhe: stehend (vorn = z) oder flach = True liegend (x, z; oben = y). hoehe(X, Y) -> Werte"""
    X, Y = np.meshgrid(np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1)); X, Y = X.ravel(), Y.ravel(); H = hoehe(X, Y); P = np.stack([X, H, Y] if flach else [X, Y, H], 1); k = lambda a, b: b * (nx + 1) + a
    F = [(k(a, b), k(a + 1, b), k(a + 1, b + 1), k(a, b + 1))[::-1 if flach else 1] for b in range(ny) for a in range(nx)]; return netz(P, F)
def wellen(L, saat=1, stark=1, n=7):
    """Unruhe, die nach L Einheiten in x von vorn beginnt (Stücke passen nahtlos aneinander)"""
    r = np.random.default_rng(saat); W = [(r.integers(1, 6), r.uniform(-.05, .05), r.random() * 6.28, r.uniform(.4, 1)) for _ in range(n)]
    return lambda X, Y: stark * sum(g * np.sin(k * math.tau * X / L + q * Y * 1.0 + p) for k, q, p, g in W) / n * 1.6
def profil(t, pkt, breite, farbe, x=0, y=0, z=0, r=.5, **k): t.seite(pkt, breite, farbe, x=x, y=y, z=z, r=r, **k)   # Leiste quer: Umriss (z, y)


def bausteine():
    # Lassen sich strecken, ohne dass sich die Kanten verziehen (B.strecke, siehe drei/teile.js). Mitte unten, Platzhalter f
    with Teil('g_balken', ao=.1, staerke=.4) as t:
        t.kasten(0, 0, 0, 100, 16, 16, '@f', r=1.8, n=2, art='holz', faser=0)
        for x, y, l in ((-22, 11.5, 24), (14, 5, 30), (34, 12.4, 14)): t.kasten(x, y, 7.9, l, .5, .5, '@f*.5', r=0)
        for x in (-45.5, 45.5): t.zyl(x, 8, 8, 1.5, 1.7, .9, '@f*.62', r=.3, n=10, rx=math.pi / 2, mitte=True)
    with Teil('g_pfosten', ao=.1, staerke=.4) as t:
        t.kasten(0, 0, 0, 16, 100, 16, '@f', r=1.8, n=2, art='holz', faser=1)
        for x, y, l in ((-3, 30, 26), (3.4, 62, 30), (-1, 86, 12)): t.kasten(x, y, 7.9, .5, l, .5, '@f*.5', r=0, mitte=True)
    with Teil('g_bohle', ao=.12, staerke=.45) as t:
        for i, z in enumerate((-12.8, 0, 12.8)): t.kasten(0, 0, z, 100, 6, 12.5, wie('f', [.9, .97, 1][i]), r=.7 if i < 2 else 1.6, n=1 if i < 2 else 3, art='holz', faser=0)
        for x in (-46, 46): [t.zyl(x, 6, z, .9, .9, .4, '@f*.55', n=8) for z in (-12, 0, 11)]
    with Teil('g_stoff', ao=.05, staerke=.2) as t: t.kasten(0, 0, 0, 20, 4, 80, '@f', r=1.2, n=2)
    with Teil('l_rahmen', ao=.15, staerke=.4) as t:       # Holzrahmen 100 × 100, strecken
        for s in (-1, 1): t.kasten(s * 45, 0, 0, 10, 100, 8, '@f', r=1.6, n=2, art='holz', faser=1); t.kasten(0, 45 + s * 45, 0, 100, 10, 7.4, '@f*.94', r=1.6, n=2, mitte=True, art='holz', faser=0)
        t.kasten(0, 4, -2, 92, 92, 2, '@f*.8', r=0)
    with Teil('g_konsole', ao=.3) as t:
        t.seite(rund2d([(-10, 14), (10, 14), (10, 11.5), (4, 9), (-1, 4.5), (-4, 0), (-10, 0)], [0, 1, 1, 4, 4, 3, 0], 4), 4.2, '@f', r=.6, art='holz', faser=1); t.kasten(0, 0, -9.4, 5.6, 14, 1.4, '@f*.9', r=.4)
    with Teil('g_leiste', ao=.12, staerke=.45) as t: profil(t, [(-4.5, 0), (4.5, 0), (4.5, 1.6), (3.4, 2.4), (2.2, 3.6), (2.2, 5.4), (3, 6.2), (3.8, 7.2), (3.4, 8.4), (2, 9), (-4.5, 9)], 100, '@f', r=.3, art='holz', faser=0)
    with Teil('g_kassette', ao=.06, staerke=.6) as t:   # Thekenfront 520 × 34
        t.kasten(0, 0, 0, 520, 34, 4, '@f*.92', r=.4)
        for i in range(8): t.platte(rund2d([(-28, 5), (28, 5), (28, 29), (-28, 29)], 3, 3), 3, '@f', x=-227.5 + i * 65, z=2, r=1.3, n=2)
        t.kasten(0, 30.6, 2, 520, 2.6, 2.6, '@f*.86', r=.8)
    with Teil('g_blech', ao=.1, staerke=.4) as t:
        t.kasten(0, 0, 0, 100, 5, 40, '@f', r=1.2, n=2, art='metall'); t.rohr([(-49, 4.6, 19), (49, 4.6, 19)], .9, '@f', n=2, m=6, art='metall'); [t.kasten(x, 4.7, 0, 1.4, .8, 34, '@f*.8', r=.3, art='metall') for x in (-30, -10, 10, 30)]
    with Teil('g_stange', ao=.05, staerke=.3) as t: t.zyl(0, 0, 0, 2.2, 2.2, 100, '@f', r=.5, n=10, art='metall'); [t.zyl(0, y, 0, 3, 3, 3, '@f*.85', r=.6, n=10, art='metall') for y in (1, 96)]
    with Teil('g_ziegel', ao=.04, staerke=.6) as t:     # Ziegelwand 360 × 204, endlos; a hell, b dunkel
        r = np.random.default_rng(5); t.kasten(180, 0, -2.4, 360, 204, 2, mix(1.0), r=0)
        for z in range(12):
            for k in range(10):
                x = k * 36 + (z % 2) * 18; v = float(r.uniform(.1, .8)); t.kasten(x + 18 * 0, z * 17 + .8, float(r.uniform(-.35, .35)) - .4, 34.2, 15.4, 3.4, mix(v), r=1.1, rz=float(r.uniform(-.006, .006)))
    with Teil('g_kacheln', ao=.05, staerke=.5) as t:    # Kacheln 360 × 146 mit gewölbter Fläche
        t.kasten(180, 0, -1.2, 360, 146, 1.4, '#D8CFBC', r=0)
        for z in range(6):
            for k in range(10):
                f = '#CFE3DE' if (k * 7 + z * 5) % 13 == 0 else ['#FBF7EC', '#F6F1E3', '#FDFAF2'][(k * 3 + z) % 3]; t.kasten(18 + k * 36, 2 + z * 24, 0, 34.6, 22.6, 2.4, f, r=1.2, n=2, art='glanz')
                if f == '#CFE3DE': t.platte([(math.cos(a) * (6 if i % 2 else 2.4), math.sin(a) * (6 if i % 2 else 2.4)) for i, a in enumerate(np.arange(8) * math.pi / 4)], .5, '#8DB8B0', x=18 + k * 36, y=13.3 + z * 24, z=1.3, r=0, art='glanz')
    with Teil('g_putz', ao=.02, staerke=.2) as t:       # Putzwand 360 × 420, Platzhalter f
        w = wellen(360, 3, 1.3); s = wellen(360, 9, .035, 9); t.dazu(feld(0, 360, 0, 420, 30, 34, lambda X, Y: w(X, Y * 1.0) * .8), ('f', lambda P, N: np.clip(.965 + s(P[:, 0], P[:, 1]) - .05 * stufe(70, 0, P[:, 1]), 0, 1)), glatt=180)
    with Teil('g_decke', ao=.08, staerke=.5) as t:      # Holzdecke 360 tief 220, Unterkante Balken y = 0, Bretter ab y 24
        for i in range(9): t.kasten(180, 24, -98 + i * 24.4, 360, 12, 24, misch('#8E5E36', '#7C4F2B', (i * 5 % 3) / 2).__class__ and ['#8E5E36', '#835530', '#966640'][i * 2 % 3], r=1, art='holz', faser=0)
        for x in (60, 240):
            t.kasten(x, 0, 0, 22, 26, 220, '#6E4526', r=3, n=2, art='holz', faser=2); t.seite(rund2d([(-110, 0), (-66, 0), (-88, -12), (-104, -34), (-110, -34)], [0, 2, 12, 2, 0], 4), 15, '#5F3A1F', x=x, r=1.4, art='holz', faser=0)
            for z in (-60, 20, 90): t.zyl(x - 11.2, 13, z, 2, 2, 1, '#4B2C16', r=.4, n=8, rz=math.pi / 2, mitte=True)


def boeden():
    r = np.random.default_rng(11)
    for name, lager in (('b_dielen', False), ('b_lager', True)):
        with Teil(name, ao=.035, staerke=.55) as t:
            F = ['#A9A297', '#A09A8F', '#B1AA9F'] if lager else ['#C98F56', '#BD8049', '#D29A60']
            for z in range(9):
                v = float(r.uniform(4, 116))
                for k in range(-1, 3):
                    a, e = max(0, k * 150 + v), min(360, k * 150 + v + 149)
                    if e - a < 1: continue
                    if lager:
                        P = rund2d([(a + .6, -23), (e - .6, -23), (e - .6, 23), (a + .6, 23)], [float(q) for q in r.uniform(1.5, 7, 4)], 3); t.platte(P, 7, F[(z * 2 + k + 3) % 3], r=1.5, n=2, rx=math.pi / 2, y=-3.5 + float(r.uniform(-.3, 0)), z=250 - z * 48)
                    else:
                        t.kasten((a + e) / 2, -7, 250 - z * 48, e - a, 7, 47.2, F[(z * 2 + k + 3) % 3], r=.9, n=2, art='holz', faser=0)
                        for s in (-1, 1):
                            for q in (a + 6, e - 6):
                                if e - a > 24: t.zyl(q, -.1, 250 - z * 48 + s * 15, 1.3, 1.3, .35, '#7A4E2A', n=8)
                        if r.random() > .4 and e - a > 50: t.zyl(float(r.uniform(a + 20, e - 20)), -.1, 250 - z * 48 + float(r.uniform(-14, 14)), 2.6, 2.6, .25, '#9A6234', n=12, sx=1.7)
            f = '#6E675C' if lager else '#6E4526'; t.kasten(180, -12, 40, 360, 6, 480, f, r=0)
            if lager:
                for k in range(9): a = float(r.uniform(20, 330)); z = float(r.uniform(-140, 240)); t.rohr([(a, .1, z), (a + 7, .1, z + 4), (a + 12, .1, z + 1), (a + 20, .1, z + 7)], .35, '#7E776B', n=5, m=4, kappe=False)
            # Kante vorn: dunkle Balken bis unten
            for k in range(7): t.kasten(180, -58 - k * 46, 268, 360, 45, 8, ['#6E4526', '#644022', '#754B2A'][k % 3], r=1, art='holz', faser=0)
    with Teil('b_fliesen', ao=.035, staerke=.5) as t:
        for z in range(9):
            for k in range(7):
                x = (k + .5) * 360 / 7; hell = (z + k) & 1; t.kasten(x, -7 + float(r.uniform(-.25, 0)), 250 - z * 48, 360 / 7 - 1.2, 7, 46.8, '#F5EAD2' if hell else '#D9B98C', r=1.4, n=2, art='glanz')
                if not hell and z % 2 == k % 2 == 0: t.platte([(math.cos(a) * (9 if i % 2 else 4), math.sin(a) * (9 if i % 2 else 4)) for i, a in enumerate(np.arange(8) * math.pi / 4)], .4, '#C79F6B', x=x, y=.1, z=250 - z * 48, rx=-math.pi / 2, r=0, art='glanz')
        t.kasten(180, -12, 40, 360, 6, 480, '#A98A62', r=0)
        for k in range(7): t.kasten(180, -58 - k * 46, 268, 360, 45, 8, ['#A98A62', '#A0825B', '#B2936B'][k % 3], r=1)
    with Teil('b_gehweg', ao=.035, staerke=.55) as t:
        for z in range(6):
            for k in range(6): t.kasten(30 + k * 60, -7 + float(r.uniform(-.4, 0)), 50 - z * 46, 58.8, 7, 44.8, ['#DDD2BE', '#D4C8B2', '#E3D9C6', '#CFC2AB'][int(r.integers(0, 4))], r=1.6, n=2, ry=float(r.uniform(-.004, .004)))
        for k in range(4): t.kasten(45 + k * 90, -9, 77, 89, 10, 9, ['#F4EEE2', '#EAE2D2'][k % 2], r=1.8, n=2)
        for k in range(18): t.kasten(10 + k * 20, -12, 87, 19, 4, 9, ['#8E9097', '#84868D', '#989AA0'][k % 3], r=1.2)   # Rinne
        w = wellen(360, 4, .5); s = wellen(360, 7, .05, 11); t.dazu(feld(0, 360, 90, 440, 40, 34, lambda X, Y: -8.6 + w(X, Y), True), lambda P, N: np.clip(hexf('#6A6D73') * (1 + s(P[:, 0], P[:, 2])[:, None] + .05 * rauschen(P / 5, 3)[:, None]), 0, 1), glatt=180)
        for k in range(3): t.kasten(50 + k * 120, -8.6, 178, 60, 1, 7, '#F4EFE2', r=.3); t.kasten(50 + k * 120 + 14, -8.5, 180, 9, 1, 3, '#C9C5BB', r=0)
        t.kasten(180, -9, 290, 360, 1.4, 8, '#F4EEE2', r=.3); t.zyl(250, -8.6, 130, 15, 15, 1.2, '#4E5157', r=.4, n=24, art='metall'); t.ring(250, -7.2, 130, 12, .7, '#7D8188', rx=math.pi / 2, n=20, m=5, art='metall'); [t.kasten(250, -7.5, 130 + q * 5, 15, .8, 1.6, '#7D8188', r=.2, art='metall') for q in (-1, 0, 1)]
        t.kasten(180, -20, -60, 360, 12, 280, '#A99D88', r=0); t.kasten(180, -20, 260, 360, 6, 360, '#5A5D63', r=0)
    with Teil('b_platz', ao=.03, staerke=.5) as t:       # Platz hinter dem Gehweg, z -490..-170
        for z in range(7):
            for k in range(6): t.kasten(30 + k * 60, -7 + float(r.uniform(-.4, 0)), -193 - z * 45.7, 58.8, 7, 44.5, ['#CFC2AC', '#C6B89F', '#D6CAB5'][int(r.integers(0, 3))], r=1.6)
        t.kasten(180, -14, -330, 360, 8, 320, '#A99D88', r=0)
    with Teil('b_schnee', ao=.04, staerke=.3) as t:      # Schneedecke über dem Gehweg, nach hinten und auf der Straße
        w = wellen(360, 6, 1); b = wellen(360, 21, 1, 9); blau = lambda P, N: misch('#CBD9F2', '#FFFFFF', .55 + .5 * np.clip((N[:, 1] - .96) * 25, -1, 1) + .1 * rauschen(P / 8, 2))
        t.dazu(feld(0, 360, -500, 74, 40, 50, lambda X, Y: 1.2 + w(X, Y) * (1.2 + 3 * stufe(-60, -260, Y)) + 1.2 * np.clip(b(X, Y * 2), 0, 1), True), blau, glatt=180)
        t.dazu(feld(0, 360, 74, 440, 40, 30, lambda X, Y: -5 + 6.2 * stufe(84, 74, Y) + w(X, Y) * 1.1 + 3 * np.clip(b(X, Y), 0, 1), True), blau, glatt=180)
        for k in range(9): t.zyl(30 + k * 38, -6 + (k % 3) * .2, 190 + (k % 2) * 16, 7, 6, 1, '#C3D2EC', r=.4, n=12, sx=.7, ry=.3)
    with Teil('b_wolken', ao=.06, staerke=.35) as t:     # Traumwelt: Wolkenboden
        K = []; q = np.random.default_rng(8)
        for z in range(4):
            for k in range(8): K.append((22.5 + k * 45, -22 - (6 if z == 0 else 0) + float(q.uniform(-3, 2)), 34 - z * 52, 31 + float(q.uniform(-3, 4)), '#FFFFFF' if (k + z) & 1 else '#FBDDF2', (1, .74, 1)))
        for e in (0, 1):   # Hälften, damit das Verschmelzen fein bleibt
            t.weich([c for c in K if (c[0] > 180) == bool(e)], fein=.022, dreiecke=2600)
        t.kasten(180, -8, 0, 360, 8, 66, '#FFF2FA', r=2.5, n=2); t.kasten(180, -330, 60, 360, 316, 20, '#B08AD8', r=0)
        for k in range(18): t.zyl(10 + k * 20, -.4, [20, -18, 4][k % 3], 2, 2, .8, ['#F7A8D0', '#FFD95A', '#A8D8F7'][k % 3], r=.3, n=5)


def lauf():
    with Teil('l_gelaender', ao=.08) as t:
        t.seite(rund2d([(-4, 58), (4, 58), (4, 61), (2, 63.4), (-2, 63.4), (-4, 61)], 1, 3), 360, '#F4ECDC', x=180, r=.3); t.kasten(180, 9, 0, 360, 3, 3, '#E3D9C6', r=.6)
        for k in range(18):
            x = 10 + k * 20
            if k % 6 == 0: t.kasten(x, 0, 0, 8, 62, 8, '#EFE6D4', r=1.2, n=2); t.kugel(x, 67, 0, 5, '#F7F1E4', n=14, m=10)
            else: t.dreh([(1.4, 11), (1.4, 20), (2.6, 28), (3.1, 34), (2.4, 41), (1.3, 46), (1.3, 57)], '#EFE6D4', x=x, n=10, glatt=180)
    with Teil('l_rhein', ao=.02, staerke=.2) as t:       # Wasser 360 × 470 mit Wellen, dahinter das grüne Ufer
        w = wellen(360, 2, 1); q = wellen(360, 12, 1, 12); t.dazu(feld(0, 360, -560, -96, 44, 60, lambda X, Y: -11 + 1.6 * np.sin(Y * .22 + 2 * w(X, Y)) + 1.5 * q(X, Y * 3), True), lambda P, N: misch('#4C87A8', '#8CC3DA', .45 + (P[:, 1] + 11) * .17 + .1 * rauschen(P / 14, 5)), glatt=180, art='glanz')
        u = np.random.default_rng(4)
        for k in range(16): t.rohr([(float(a := u.uniform(10, 320)), -8.6, float(z := u.uniform(-400, -130))), (a + 12, -8, z + 1.5), (a + 26, -8.6, z)], [.2, .9, .2], '#DDF0F7', n=6, m=5)
        t.dazu(feld(0, 360, -440, -396, 30, 4, lambda X, Y: 8 + 5 * w(X, Y * 0) - (Y + 418) ** 2 / 40, True), verlauf('#6F9A68', '#A8C98E', rau=.2), glatt=180)
        for k in range(15): t.kugel(12 + k * 24, 12 + (k * 7) % 5, -404, 9 + (k * 5) % 5, ['#7FAE74', '#6F9F68', '#93BD80'][k % 3], n=10, m=7, sy=.8)
    with Teil('l_bruecke', ao=.08) as t:                 # Rheinkniebrücke: Fahrbahn, Pylon, Seile (Mitte bei x = 180)
        t.seite([(-20, 150), (20, 150), (20, 156), (16, 160), (-16, 160), (-20, 156)], 360, '#97A3AD', x=180, r=.6); t.kasten(180, 160, 19, 360, 5, 1.4, '#C9D2D8', r=.3); [t.kasten(9 + k * 18, 146, 0, 3, 5, 38, '#7E8A94', r=.5) for k in range(20)]
        for z in (-12, 12): t.kasten(180, -10, z, 11, 334, 9, '#B6C0C8', r=2, n=2, form=lambda V: V * np.stack([1.25 - .5 * (V[:, 1] + 167) / 334, np.ones(len(V)), np.ones(len(V))], 1))
        for y in (140, 226, 306): t.kasten(180, y, 0, 9, 8, 26, '#A3AEB8', r=1)
        t.kasten(180, -12, 0, 40, 16, 50, '#8D8A82', r=4, n=2)
        for d, y in ((40, 236), (74, 256), (108, 276), (142, 296), (176, 314)):
            for s in (-1, 1): t.rohr([(180, y, 12), (180 + s * d / 2, (y + 158) / 2 - 2, 12), (180 + s * d, 158, 14)], .9, '#7E8C98', n=5, m=5)
    with Teil('l_skyline', ao=.1) as t:                  # Hochhäuser am anderen Ufer
        for i, (a, b, h) in enumerate(((150, 34, 80), (190, 30, 130), (226, 40, 70), (290, 36, 100), (328, 26, 60))):
            f = ['#B9C7CF', '#A9BAC5', '#C6D0D5', '#AEBEC8', '#BECAD0'][i]; t.kasten(a, 0, 0, b, h, 24, f, r=1.2); t.kasten(a, h, 0, b * .5, 5, 12, '#9AAAB4', r=.8); t.kasten(a + b * .18, h + 5, 0, 1, 9, 1, '#8595A0', r=0)
            for y in range(8, int(h) - 7, 11):
                n = int(b // 8)
                for k in range(n): t.kasten(a - b / 2 + b * (k + .5) / n, y, 12, b / n * .6, 6.4, .8, '#7FA0B4' if (k + y) % 3 else '#E9EEF0', r=.15, art='glanz')
    with Teil('l_tor', ao=.2, staerke=.55) as t:          # Torbogen zwischen zwei Orten, quer zur Bahn
        r = np.random.default_rng(3)
        t.kasten(0, -6, -120, 33, 720, 132, '#B98450', r=0)
        for y in range(22):
            for k in range(4): t.kasten(0, -4 + y * 33, -171 + k * 34 + (y % 2) * 0, 36, 31.4, 32.6, misch('#C28E5A', '#A97644', float(r.random())).tolist() and ['#C08B57', '#B58049', '#AC7743', '#C7965F'][int(r.integers(0, 4))], r=2.2)
        t.kasten(0, -6, -50, 44, 330, 16, '#7A4E2A', r=4, n=2, art='holz', faser=1); t.kasten(0, 316, 60, 44, 34, 230, '#7A4E2A', r=5, n=2, art='holz', faser=2); t.kasten(0, 350, 60, 32, 380, 224, '#B98450', r=0)
        for y in range(11):
            for k in range(6): t.kasten(0, 352 + y * 34, -35 + k * 38, 35, 32.4, 36.6, ['#C08B57', '#B58049', '#AC7743', '#C7965F'][int(r.integers(0, 4))], r=2.2)
        t.seite(rund2d([(-44, 250), (-42, 250), (-36, 288), (-12, 312), (26, 316), (26, 318), (-44, 318)], [0, 0, 14, 14, 0, 0, 0], 4), 24, '#6A4220', r=1.6, n=1)
        for y in (0, 306): t.kasten(0, y, -46, 56, 20, 24, '#9A6A3C', r=4, n=2); t.kasten(0, y + 20, -46, 50, 4, 20, '#8A5C32', r=1.6)
    with Teil('l_gestell', ao=.2) as t:                   # Backblech-Gestell, hängt (100 × 100, strecken); Bleche kommen im Spiel dazu
        for x in (-48, 48):
            for z in (-20, 20): t.kasten(x, 0, z, 4, 100, 4, '#AEB9C1', r=1.2, n=2, art='metall')
            t.rohr([(x, 97, -20), (x, 99, 0), (x, 97, 20)], 1.8, '#C7D0D6', n=8, m=6, art='metall')
    with Teil('l_gabel', ao=.2) as t:                     # Ladeplatte mit Warnstreifen 100 × 9 × 50
        t.kasten(0, 0, 0, 100, 9, 50, '#FFC72C', r=2, n=2); [t.platte([(-4, 0.9), (1, .9), (5, 8.1), (0, 8.1)], .8, '#2E2A28', x=-43 + k * 14.4, z=25.2, r=0) for k in range(7)]; [t.zyl(x, 9, 0, 3, 3.4, 3, '#59646C', r=.6, n=12, art='metall') for x in (-36, 36)]
    with Teil('l_brettschild', ao=.2) as t:               # Holzschild 100 × 100
        t.platte(rund2d([(-50, 0), (50, 0), (50, 92), (30, 100), (-30, 100), (-50, 92)], [6, 6, 6, 14, 14, 6], 4), 11, '#7C5128', r=2, n=2, art='holz', faser=0); [t.kugel(x, y, 5.6, 2, '#E0B040', n=10, m=6, sz=.5, art='gold') for x in (-43, 43) for y in (8, 88)]; [t.ring(x, 101, 0, 3.4, 1, '#C7A04A', n=14, m=6, art='metall') for x in (-36, 36)]
    with Teil('l_volant', ao=.25) as t:                   # Stoffbahn mit rundem Saum 20 × 24, Platzhalter f
        P = [(-9.9, 24), (-9.9, 9.6)] + [(-9.9 * math.cos(a), 9.6 - 9.6 * math.sin(a)) for a in np.linspace(.15, math.pi - .15, 10)] + [(9.9, 9.6), (9.9, 24)]; t.platte(P, 1.8, '@f', r=.7, n=2, form=lambda V: V + np.stack([V[:, 0] * 0, V[:, 1] * 0, .8 * np.cos(V[:, 0] / 9.9 * 1.57)], 1)); t.rohr([(-9.4 * math.cos(a), 9.8 - 8.6 * math.sin(a), 1.9) for a in np.linspace(.1, math.pi - .1, 9)], .35, '@f*.75', n=12, m=4)
    with Teil('l_bonus', ao=.25) as t:                    # Bonus-Tafel, Mitte x = 50
        for s in (-1, 1): t.kasten(50 + s * 30, 0, -34, 6.4, 80, 6.4, '#6A4220', r=1.4, n=2, art='holz', faser=1); t.kasten(50 + s * 30, 0, -34, 11, 4, 16, '#5A3418', r=1.2)
        t.platte(rund2d([(-48, 0), (48, 0), (48, 66), (34, 74), (-34, 74), (-48, 66)], [6, 6, 8, 10, 10, 8], 4), 8.4, '#7C5128', x=50, y=56, z=-32, r=2, n=2, art='holz', faser=0); t.platte(rund2d([(-43, 5), (43, 5), (43, 69), (-43, 69)], 5, 4), 1.4, '#5A3418', x=50, y=56, z=-28, r=.6)
        t.kugel(50, 146, -30, 15, '#FFC72C', n=26, m=18, art='gold'); t.ring(50, 146, -30, 15.4, 1.4, '#FFE28A', n=30, m=6, art='gold'); t.zyl(50, 128, -30, 5, 8, 6, '#D99A1E', r=1, n=16, art='gold')
    with Teil('l_pfuetze', ao=.05, staerke=.2) as t:      # 2 breit, 2 tief, strecken
        U = lambda a: 1 + .1 * math.sin(3 * a + 1) + .07 * math.sin(5 * a); n = 40; A = [i * math.tau / n for i in range(n)]; P, F = [(0, 1.3, 0)], []
        for q, y in ((.5, 1.25), (.86, 1.15), (.97, .8), (1, 0)): P += [(math.cos(a) * q * U(a) * .9, y, math.sin(a) * q * U(a) * .9) for a in A]
        F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j + 1) * n + (i + 1) % n, 1 + (j + 1) * n + i) for j in range(3) for i in range(n)]; t.dazu(netz(P, F), lambda P, N: misch('#5E97C6', '#A9D3EE', np.hypot(P[:, 0], P[:, 2])), glatt=180)


def chaos():
    with Teil('c_theke', ao=.05, staerke=.5) as t:        # Thekenplatte 520 × 10 × 74, Vorderkante profiliert, Platzhalter f
        for i in range(3): t.kasten(0, 0, -25 + i * 21, 520, 9.6, 20.8, wie('f', [.9, .96, 1][i]), r=.6, art='holz', faser=0)
        t.seite(rund2d([(28, 0), (33, 0), (34, 2.6), (37, 4.4), (37, 7.6), (34, 10), (28, 10)], [0, 1, 1.4, 1.4, 2, 2, 0], 4), 520, '@f', r=0, art='holz', faser=0)
    with Teil('c_teller', ao=.15) as t: t.dreh([(0, 0), (13, 0), (14, .5), (23.4, 2), (24, 2.5), (23.2, 2.7), (15, 1.5), (13.5, 1.1), (0, 1.1)], '#FFFFFF', n=36, glatt=60, art='glanz'); t.ring(0, 2.5, 0, 22, .35, '#D9A441', rx=math.pi / 2, n=36, m=4, art='glanz')
    with Teil('c_trinkgeld', ao=.1, staerke=.2) as t: t.dreh([(0, 0), (9.4, 0), (10.6, 1.2), (11, 4), (11, 18), (9.6, 21), (9.6, 24), (10.6, 25)], '#DDF0F8', n=28, glatt=60, zu=False, art='glas'); t.ring(0, 25, 0, 10.4, 1.1, '#BFD8E2', rx=math.pi / 2, n=28, m=7, art='glanz')
    with Teil('c_muenze', ao=.2) as t: t.zyl(0, 0, 0, 3.4, 3.4, 1.2, '#FFC72C', r=.35, n=16, art='gold'); t.zyl(0, 1.1, 0, 2.3, 2.3, .3, '#E5A51C', n=14, art='gold')
    with Teil('c_werkbank', ao=.03, staerke=.5) as t:     # Arbeitsplatte 620 × 10 × 190 (z -95..95), Mehl darauf
        r = np.random.default_rng(6)
        for i in range(9): t.kasten(0, 0, -84.4 + i * 21.1, 620, 10, 20.8, ['#DDB07A', '#D2A067', '#D8A970'][i * 2 % 3], r=1, n=2, art='holz', faser=0)
        for x in (-250, -120, 20, 160, 270): [t.zyl(x, 9.9, z, 1.4, 1.4, .3, '#A8703A', n=8) for z in (-86, -44, 40, 82)]
        for i in range(34): t.kugel(float(r.uniform(-190, 190)), 10, float(r.uniform(-62, -36)), float(r.uniform(1, 3.4)), '#FFFBF0', n=9, m=5, sy=.16)
        t.seite(rund2d([(95, -6), (103, -6), (103, 7), (100, 10), (95, 10)], [0, 1, 3, 1, 0], 3), 620, '#A8703A', r=0, art='holz', faser=0)
    with Teil('c_teigbrett', ao=.1) as t:
        t.platte(rund2d([(-37, -36), (37, -36), (37, 36), (-37, 36)], 7, 4), 6, '#F3D9A8', y=3, rx=-math.pi / 2, r=1.6, n=2, art='holz', faser=0); t.platte(rund2d([(-31, -30), (31, -30), (31, 30), (-31, 30)], 5, 4), .8, '#E8C88E', y=6.1, rx=-math.pi / 2, r=.3); [t.kugel(x, 6.5, z, q, '#FFFBF0', n=9, m=5, sy=.14) for x, z, q in ((-22, 18, 4), (20, -20, 5), (24, 14, 2.6), (-16, -24, 3))]
    with Teil('c_ofenplatz', ao=.1) as t:                 # leerer Ofenplatz 100 × 102, strecken
        t.kasten(0, 0, 20, 100, 5, 46, '#6A7580', r=1.4, n=2, art='metall')
        for s in (-1, 1): t.kasten(s * 46, 4, 0, 4, 96, 4, '#8A949E', r=1, n=2, art='metall'); t.kasten(s * 46, 0, 0, 9, 6, 9, '#5E6872', r=1, art='metall'); t.kugel(s * 46, 98, 0, 3.2, '#B9C4CD', n=12, m=8, art='metall')
        t.kasten(0, 96, 0, 98, 4, 4, '#8A949E', r=1, n=2, art='metall')
    with Teil('c_schrank', ao=.02, staerke=.5) as t:      # Rückseite unten, 620 × 598, dunkles Holz
        t.kasten(0, 0, -4, 620, 598, 40, '#2E190B', r=0)
        for i in range(12): t.kasten(-284 + i * 51.6, 0, 0, 51, 598, 40, ['#4A2A14', '#432611', '#512F18'][i % 3], r=1.2, art='holz', faser=1)


def schutz():
    # Spielfeld liegt in der Ebene x/y wie im Spiel (Oberkante z = 0), a hell, b dunkel
    Z = lambda i: (math.sin(i * 127.1 + 311.7) * 43758.5453) % 1
    with Teil('z_fliesen', ao=.02, staerke=.5) as t:
        for r in range(11):
            for k in range(-1, 12): t.kasten(k * 34 + 9, -(79 + r * 34), -2 - Z(r * 9 + k) * .3, 32.9, 32.9, 4, mix((0 if (r + k) % 2 else 1) * .9 + Z(r * 5 + k * 3) * .1), r=1.3, n=2, mitte=True)
    with Teil('z_stein', ao=.02, staerke=.55) as t:
        for r in range(13):
            x = -30 - ((r * 19) % 40); k = 0
            while x < 390:
                w = 34 + Z(r * 31 + k) * 24; P = rund2d([(-w / 2 + .9, -13), (w / 2 - .9, -13), (w / 2 - .9, 13), (-w / 2 + .9, 13)], [1.5 + Z(r * 3 + k * 7 + e) * 5 for e in range(4)], 3); t.platte(P, 5, mix(Z(r * 7 + k * 3)), x=x + w / 2, y=-(80 + r * 28), z=-3.6 + Z(r + k * 5) * 1.1, r=1.6, n=2); x += w; k += 1
    with Teil('z_halle', ao=.02, staerke=.5) as t:
        for r in range(24):
            x = -30 - ((r * 47) % 90); k = 0
            while x < 390: w = 78 + Z(r * 13 + k) * 30; t.kasten(x + w / 2, -(72 + r * 15), -2, w - .8, 14.4, 4, mix(Z(r * 5 + k * 11)), r=.8, mitte=True, art='holz', faser=0); [t.zyl(x + e, -(72 + r * 15) + s * 4, -.1, .7, .7, .3, mix(1.6), n=6, rx=math.pi / 2) for e in (4, w - 4) for s in (-1, 1)]; x += w; k += 1
    with Teil('z_wiese', ao=.01, staerke=.2) as t:        # sanfte Hügel, Flecken heller und dunkler
        t.dazu(feld(-270, 630, -470, -62, 60, 34, lambda X, Y: -.9 + .7 * rauschen(np.stack([X / 26, Y / 26, X * 0], 1), 4)), lambda P, N: misch('#73A63F', '#9CC95A', .5 + .55 * rauschen(P / 30, 6) + .2 * rauschen(P / 7, 3)), glatt=180)
    with Teil('z_halme', ao=.3, staerke=.5) as t:         # ein Grasbüschel (steht in y), Platzhalter f
        for i in range(5):
            a = i * 2.4; x, z = math.cos(a) * 1.2, math.sin(a) * 1.2; h = 5.4 + (i * 3 % 4); P = [(x - .7, 0, z), (x + .7, 0, z), (x * 1.6 + .5, h * .55, z * 1.6), (x * 1.6 - .5, h * .55, z * 1.6), (x * 2.8, h, z * 2.8)]; t.dazu(netz(P, [(0, 1, 2, 3), (3, 2, 4), (3, 2, 1, 0), (4, 2, 3)]), ('f', lambda P, N: .78 + .22 * np.clip(P[:, 1] / 6, 0, 1)), glatt=180)
    with Teil('z_blume', ao=.2, staerke=.3) as t:         # Blume, von oben (z) zu sehen, Platzhalter f
        for k in range(6): a = k * math.tau / 6; t.kugel(math.cos(a) * 2.3, math.sin(a) * 2.3, 4, 1.5, '@f', n=8, m=6, sx=1.35, sy=.85, sz=.4, rz=a)
        t.kugel(0, 0, 4.5, 1.3, '#E09A00', n=9, m=6, sz=.7); t.zyl(0, 0, 2, .4, .5, 4, '#5E9A3A', n=5, rx=math.pi / 2, mitte=True)
    q = np.random.default_rng(9)
    for i in range(4):
        with Teil(f'z_kiesel{i}', ao=.2, staerke=.35) as t:   # Pflasterstein 9 breit, flach gewölbt
            n = 9; R = [float(q.uniform(4, 4.9)) for _ in range(n)]; t.platte(rund2d([(R[k] * math.cos(k * math.tau / n), R[k] * math.sin(k * math.tau / n)) for k in range(n)], 2, 2), 2.6, '@f', z=1, r=1.1, n=2)
    with Teil('z_randstein', ao=.2, staerke=.4) as t: t.kasten(0, 0, 1.6, 10.6, 4.4, 3.6, '@f', r=1.1, n=2, mitte=True)
    with Teil('z_mehl', ao=.1, staerke=.2) as t: t.kugel(0, 0, 0, 1, '#FFFBF0', n=9, m=6, form=lambda V: V * (1 + .18 * np.sin(V[:, :1] * 4 + V[:, 1:2] * 3)) * [1, 1, .6])
    with Teil('z_zaun', ao=.06, staerke=.5) as t:         # Gartenzaun 360 breit
        r = np.random.default_rng(2)
        for i in range(18): h = 46 + float(r.uniform(-1.5, 2.5)); t.platte([(-8.8, 0), (8.8, 0), (8.8, h), (0, h + 9), (-8.8, h)], 4.6, ['#C6935C', '#B98450', '#CF9E68'][i % 3], x=10 + i * 20, r=1, rz=float(r.uniform(-.012, .012)), art='holz', faser=1); [t.zyl(10 + i * 20, y, 2.6, 1, 1, .8, '#6E4526', n=7, rx=math.pi / 2, mitte=True) for y in (13, 35)]
        for y in (10, 32): t.kasten(180, y, 4.6, 360, 6, 4, '#8E5C34', r=1, art='holz', faser=0)
    with Teil('z_mauer', ao=.15, staerke=.5) as t:        # Seitenmauer 13 × 40 (in y), 29 hoch (in z), a hell, b dunkel
        for z in range(3):
            for k in range(3 if z % 2 else 2): a, l = ((-20, 10), (-10, 20), (10, 10))[k] if z % 2 else ((-20, 20), (0, 20))[k]; t.kasten(0, a + l / 2, 4.2 + z * 8.4, 13, l - .8, 7.8, mix([.15, .55, .35][(z + k) % 3]), r=1, mitte=True)
        t.kasten(0, 0, 27, 16, 40, 4, mix(-0.0), r=1.3, n=2, mitte=True)
    with Teil('z_holz', ao=.15, staerke=.5) as t:         # Seitenwand aus Holz, gleiches Maß
        for k in range(2): t.kasten(0, -10 + k * 20, 12.5, 12, 19.2, 25, ['#B98450', '#C08D58'][k], r=1.2, mitte=True, art='holz', faser=2)
        t.kasten(0, 0, 27, 16, 40, 4, '#D2A46C', r=1.3, n=2, mitte=True, art='holz', faser=1)
    with Teil('z_mauseloch', ao=.25, staerke=.7) as t:    # Torbogen an der Seitenwand, Öffnung nach ±x
        bo = [(math.cos(a) * 17, math.sin(a) * 22) for a in np.linspace(0, math.pi, 12)]; t.dazu(netz([(x, a, b) for x in (-7.4, 7.4) for a, b in bo], [list(range(12)), list(range(12, 24))[::-1]] + [(i, i + 1, 13 + i, 12 + i)[::-1] for i in range(11)]), '#1A0F08', glatt=30)
        for i in range(9): a = (i + .5) * math.pi / 9; t.kasten(0, math.cos(a) * 19.5, math.sin(a) * 25, 17, 8.4, 7.2, wie('f', .85 + .15 * (i % 2)), r=1.4, n=2, mitte=True, rx=a - math.pi / 2)
        t.kasten(0, 0, 32.6, 17.4, 42, 5, '@f', r=1.6, n=2, mitte=True)


def schleuder():
    r = np.random.default_rng(12)
    # Bausteine 100 × 10 × 20 liegend (stehen gedreht), strecken mit festen Enden
    with Teil('x_holz', ao=.1, staerke=.45) as t:
        t.kasten(0, 0, 0, 100, 10, 20, '@f', r=1.3, n=2, mitte=True, art='holz', faser=0)
        for s in (-1, 1): t.kasten(s * 47, 0, 0, 3.4, 10.5, 20.5, '@f*.72', r=.8, mitte=True, art='holz', faser=1); t.zyl(s * 42, 0, 10, 1.5, 1.5, .8, '#5A4A3E', r=.3, n=10, rx=math.pi / 2, mitte=True, art='metall')
        for x, y, l in ((-16, 2.3, 30), (14, -2, 34), (26, 2.8, 12), (-30, -2.8, 14)): t.kasten(x, y, 10, l, .55, .5, '@f*.55', r=0, mitte=True)
        t.zyl(4, .6, 10, 1.9, 1.9, .5, '@f*.62', n=12, rx=math.pi / 2, mitte=True, sx=1.5)
    with Teil('x_glas', ao=.1, staerke=.2) as t:          # Zuckerglas
        t.kasten(0, 0, 0, 100, 10, 20, '#BFE8FA', r=1.5, n=3, mitte=True, art='glas')
        for s in (-1, 1): t.kasten(s * 48.8, 0, 0, 2.2, 10.3, 20.3, '#8FD0EC', r=.7, n=2, mitte=True, art='glanz')
        for y, z in ((4.7, 9.7), (-4.7, 9.7)): t.kasten(0, y, z, 97, .7, .7, '#E4F6FF', r=.2, mitte=True, art='glanz')
        for k in range(4): x = -33 + k * 22; t.platte([(-3, -3.6), (0, -3.6), (3.6, 3.6), (.6, 3.6)], .3, '#FFFFFF', x=x, z=10.1, r=0, art='glanz'); t.kugel(x + 9, float(r.uniform(-2.4, 2.4)), 4, .9, '#F4FCFF', n=8, m=6, art='glanz')
    with Teil('x_blech', ao=.1, staerke=.5) as t:         # Doppel-T-Träger
        for s in (-1, 1): t.kasten(0, s * 4, 0, 100, 2, 22, '#B9C4CD', r=.7, n=2, mitte=True, art='metall')
        t.kasten(0, 0, 7.6, 99, 7, 2, '#9DA9B3', r=.3, mitte=True, art='metall'); t.kasten(0, 0, -7.6, 99, 7, 2, '#9DA9B3', r=.3, mitte=True, art='metall'); [t.kasten(s * 48.6, 0, 0, 2.6, 9.9, 22, '#C9D3DA', r=.7, n=2, mitte=True, art='metall') for s in (-1, 1)]
        for k in range(7): t.kugel(-42 + k * 14, 0, 8.8, 1.5, '#EEF3F6', n=10, m=6, sz=.7, art='metall')
    with Teil('x_blechplatte', ao=.1, staerke=.5) as t:   # große Blechkiste 50 × 40
        t.kasten(0, 0, 0, 50, 40, 36, '#B9C4CD', r=2, n=2, mitte=True, art='metall'); [t.rohr([(-19 if a else -21 * s, 15 * s if a else -12, 18), (19 if a else -21 * s, 15 * s if a else 12, 18)], .9, '#D5DEE4', n=2, m=6, art='metall') for a in (0, 1) for s in (-1, 1)]; [t.kugel(x, y, 18.2, 1.7, '#EEF3F6', n=10, m=6, sz=.6, art='metall') for x in (-21, 21) for y in (-16, 16)]; t.platte(rund2d([(-13, -8), (13, -8), (13, 8), (-13, 8)], 3, 3), 1, '#A3AFB9', z=18.3, r=.4, art='metall')
    with Teil('x_ziegel', ao=.15, staerke=.35) as t: t.kasten(0, 0, 0, 20, 10, 37, '@f', r=1.1, n=2, mitte=True, form=lambda V: V + .18 * np.sin(V[:, [1, 2, 0]] * 1.3)); [t.kugel(x, y, 18.4, .6, '@f*.75', n=6, m=4, sz=.4) for x, y in ((-5, 2), (3, -2), (7, 2.4))]
    with Teil('x_mauer', ao=.1, staerke=.4) as t: t.kasten(0, 0, 0, 20, 20, 36, '#CDB79C', r=.5, mitte=True)
    for i in (1, 2):
        with Teil(f'x_riss{i}', ao=.1, staerke=.1) as t:   # Risse in 1 × 1, strecken; Platzhalter f
            for q in range(i * 2):
                x = (q + .5) / (i * 2) - .5; y = .5; P = [(x, y)]
                for k in range(5): x += float(r.uniform(-.09, .09)); y -= (.24 if i == 2 else .17); P.append((x, max(-.5, y)))
                B = [.02, .016, .012, .012, .008, .001]; t.platte([(a - b, c) for (a, c), b in zip(P, B)] + [(a + b, c) for (a, c), b in list(zip(P, B))[::-1]], .5, '@f', r=0); a, c = P[2]; t.platte([(a, c + .02), (a + .1, c - .13), (a + .012, c - .02)], .5, '@f', r=0)
    # Teigkugeln, Radius 10
    teig = lambda hell, tief: lambda P, N: misch(tief, hell, .5 + .45 * N[:, 1] + .12 * rauschen(P / 4, 3))
    falte = lambda V: V * (1 - .05 * np.exp(-((V[:, 0] * .5 + V[:, 2] - 1.5) / 1.3) ** 2) * (V[:, 1] > 2))[:, None] * [1.02, .98, 1.02]
    for n, (h, d, art) in dict(n=('#FDEFCF', '#E6C48C', 'glanz'), r=('#96602F', '#6A3C1A', 'matt'), s=('#E3C48E', '#B98D50', 'matt'), k=('#F0CF94', '#C7964F', 'glanz'), h=('#FFFAF0', '#EBD9B6', 'glanz')).items():
        with Teil(f'x_teig_{n}', ao=.15, staerke=.3) as t:
            t.kugel(0, 0, 0, 10, teig(h, d), n=30, m=20, art=art, form=falte)
            if n == 'r':
                for i in range(40): a = i * GOLD; u = 1 - i / 75; q = math.sqrt(max(0, 1 - u * u)); t.kugel(math.cos(a) * q * 9.9, u * 9.9, math.sin(a) * q * 9.9, .7 + (i % 3) * .5, '#F3E3C8', n=7, m=4, sy=.35)
            if n == 'k':
                for i in range(46):
                    a = i * 2.4; u = 1 - i / 23; q = math.sqrt(max(0, 1 - u * u))
                    if math.sin(a) * q > .72 and abs(u) < .6: continue
                    t.kugel(math.cos(a) * q * 9.9, u * 9.9, math.sin(a) * q * 9.9, 1.3, ['#5A3A18', '#F7EFD8', '#C98A1E'][i % 3], n=8, m=6, sx=1.6, sy=.7, ry=a)
            if n == 's':
                for a, b, c, q in ((-6, 6, 5, 2), (5, 7.4, 4, 2.4), (8, -2, 5, 1.8), (-7.6, -4, 4.4, 2), (0, 9, 3, 1.4), (3, -8, 5, 1.8)): t.ring(a * .98, b * .98, c * .98, q * .8, .55, '#F0D9AC', n=12, m=5, rx=-math.atan2(b, c), ry=math.atan2(a, c)); t.kugel(a * .95, b * .95, c * .95, q * .8, '#8A6232', n=10, m=7)
            if n == 'h':
                for a, b, c, q in ((-6, 6, 5, 2.4), (5, 7.6, 3, 1.8), (7.4, -4, 5, 2), (-7, -5, 5, 2.2), (1, 8.6, 5, 1.5)): t.kugel(a, b, c, q, '#FFFFFF', n=14, m=10, art='glanz')
    with Teil('x_fuell0', ao=.1, staerke=.2) as t: t.kugel(0, 0, 0, 1, verlauf('#E9C78C', '#FBEBC6'), n=26, m=16, art='glanz', form=lambda V: V * (1 + .04 * np.sin(V[:, :1] * 5 + 1) * (V[:, 1:2] > 0)))
    with Teil('x_fuell1', ao=.1, staerke=.3) as t:
        t.kugel(0, 0, 0, 1, lambda P, N: misch('#A8602A', '#E0A050', .5 + .5 * N[:, 1] + .15 * rauschen(P * 4, 2)), n=30, m=18, art='kruste')
        for p in (-.45, 0, .45): t.rohr([(p - .12, .8 - abs(p) * .25, .5), (p, .97 - abs(p) * .24, .05), (p + .12, .8 - abs(p) * .25, -.42)], [.02, .09, .02], '#F6DBA4', n=8, m=6)
    with Teil('x_wandbrett', ao=.1) as t:                 # 100 × 10 × 46 mit Winkeln, Oberkante y = 0
        for i, z in enumerate((-16.6, -1.2, 14.2)): t.kasten(0, -10, z - .8, 100, 10, 15.2, ['#C48B4B', '#CF9654', '#D59E5D'][i], r=1.4, n=2, art='holz', faser=0)
        for s in (-1, 1): t.kasten(s * 36, -33, -21, 6, 24, 3, '#4A4440', r=.9, art='metall'); t.rohr([(s * 36, -31, -19), (s * 36, -24, -16), (s * 36, -14, -4), (s * 36, -11, 12)], 1.8, '#4A4440', n=10, m=7, art='metall'); [t.zyl(s * 36, y, -19.2, 1, 1, .8, '#8D8680', n=7, rx=math.pi / 2, mitte=True, art='metall') for y in (-30, -15)]; t.zyl(s * 44, -5, 21.8, 1.4, 1.4, .8, '#7A4E28', n=8, rx=math.pi / 2, mitte=True)
    with Teil('x_schiene', ao=.1) as t:
        for z in (-10, 8): t.seite([(-2, 0), (2, 0), (1, 1.2), (1.6, 2.6), (-1.6, 2.6), (-1, 1.2)], 88, '#A3AFB9', z=z, r=.1, art='metall')
        for k in range(7): t.kasten(-39 + k * 13, 0, -1, 4, .9, 26, '#8A5A30', r=.3)
        for s in (-1, 1): t.kasten(s * 44, 0, -1, 4.4, 7, 28, '#D0452E', r=1.4, n=2)
    with Teil('x_wagen', ao=.1) as t:                     # Rollwagen 64 × 100, Oberkante y = 0, unten strecken
        t.kasten(0, -10, 0, 64, 10, 44, '#C3CDD5', r=2.2, n=2, art='metall'); t.kasten(0, -1.4, 21, 62, 2.4, 2, '#E6ECF0', r=.6, art='metall'); t.kasten(0, -78, 0, 56, 3, 38, '#9AA6B2', r=1, art='metall')
        for s in (-1, 1):
            for z in (-17, 17): t.kasten(s * 25.5, -92, z, 4.6, 84, 4.6, '#AEB9C2', r=1.2, n=2, art='metall'); t.zyl(s * 25.5, -95, z, 5, 5, 4, '#2E2B29', r=1, n=18, rx=math.pi / 2, mitte=True); t.zyl(s * 25.5, -95, z, 2, 2, 4.8, '#C3CDD5', n=10, rx=math.pi / 2, mitte=True, art='metall')
        t.rohr([(-30, -8, 16), (-36, -6, 14), (-36, -6, -14), (-30, -8, -16)], 1.5, '#4A5058', n=14, m=7)
    with Teil('x_stikken', ao=.1) as t:                   # Gestell 44 × 110 ohne Böden, Oberkante y = 0
        for s in (-1, 1):
            t.kasten(s * 19, -102, 0, 5, 104, 3, '#AAB6BF', r=1, art='metall'); [t.kasten(s * 19, -102, z, 5.6, 104, 4, '#C3CDD5', r=1.2, n=2, art='metall') for z in (-15, 15)]; [t.kasten(s * 19, -94 + k * 9, 0, 6.4, 1.4, 30, '#8D99A3', r=.3, art='metall') for k in range(10)]
            for z in (-14, 14): t.zyl(s * 19, -105, z, 5, 5, 4, '#2E2B29', r=1, n=18, rx=math.pi / 2, mitte=True); t.zyl(s * 19, -105, z, 2, 2, 4.8, '#DDE4EA', n=10, rx=math.pi / 2, mitte=True, art='metall')
    with Teil('x_kette', ao=.1) as t:                     # 10 Glieder, 70 hoch
        for q in range(10): t.ring(0, 4 + q * 7, 0, 2.9, .95, '#7A726B', ry=(q % 2) * 1.57, n=14, m=6, sy=1.4, art='metall')
    with Teil('x_bodenluefter', ao=.12) as t:
        t.kasten(0, 0, 0, 68, 15, 50, '#C3CDD5', r=3.6, n=3, art='metall'); t.kasten(0, 14, 0, 56, 3, 42, '#2A2F35', r=1); [t.rohr([(-24 + q * 6, 21, -21), (-24 + q * 6, 22.4, 0), (-24 + q * 6, 21, 21)], .8, '#EEF3F6', n=6, m=6, art='metall') for q in range(9)]; [t.kasten(0, 14, z, 66, 9, 3, '#DDE4EA', r=1.2, n=2, art='metall') for z in (-25, 25)]; [t.kasten(x, 14, 0, 3, 9, 50, '#DDE4EA', r=1.2, n=2, art='metall') for x in (-32, 32)]
        for k in range(6): t.platte([(-4, 0), (0, 4), (4, 0), (4, 2.6), (0, 6.6), (-4, 2.6)], .8, '#58A8D8', x=-25 + k * 10, y=4.5, z=25.3, r=0)
    with Teil('x_bodenrad', ao=.2) as t:
        t.zyl(0, -2, 0, 4, 4.6, 4, '#4E87AC', r=1, n=14)
        for q in range(4): a = q * math.pi / 2; t.platte(rund2d([(2, -2.4), (20, -5.4), (21, 2), (16, 5), (2, 2.4)], [0, 3, 3, 3, 0], 3), 1.4, '#6FA9CE', rx=-math.pi / 2 + .22, ry=a, r=.5)
    with Teil('x_wippfuss', ao=.1) as t:                  # Achse y = 0, Boden y = -100
        t.zyl(0, -94, 0, 3.6, 4.6, 92, '#C3CDD5', r=.5, n=16, art='metall'); t.zyl(0, 0, 0, 6, 6, 36, '#FFC93A', r=1.4, n=20, rx=math.pi / 2, mitte=True, art='gold'); [t.zyl(0, 0, z, 3, 3, 1.4, '#B07A12', r=.4, n=12, rx=math.pi / 2, mitte=True, art='gold') for z in (-18, 18)]
        for q in range(4): c, s = math.cos(q * 1.57 + .5), math.sin(q * 1.57 + .5); t.rohr([(0, -82, 0), (c * 12, -90, s * 12), (c * 23, -98, s * 23)], 2.1, '#8D99A3', n=8, m=8, art='metall'); t.kugel(c * 23, -98, s * 23, 3, '#4B4440', n=10, m=7, sy=.7)
    with Teil('x_kissen', ao=.1) as t:                    # Sprungkissen 40 breit, Oberkante y = 0
        t.kasten(0, -8, 0, 40, 8, 42, '#E2573E', r=3.6, n=4, art='glanz'); t.rohr([(-18, -4, 21.3), (18, -4, 21.3)], .8, '#FFD95A', n=2, m=6); t.kasten(0, -18, 0, 36, 2, 38, '#5E6872', r=.8, art='metall')
        for s in (-.36, 0, .36): t.rohr([(s * 40 + math.cos(a) * 4, -16 + a * .42, 14 + math.sin(a) * 4) for a in np.linspace(0, 18.8, 30)], .9, '#AEB9C2', n=44, m=5, art='metall')
    with Teil('x_seil', ao=.05, staerke=.3) as t:         # Seil 1 hoch
        for k in range(3): t.rohr([(math.cos(a + k * 2.09) * .8, a / (math.tau * 26), math.sin(a + k * 2.09) * .8) for a in np.linspace(0, math.tau * 26, 120)], .9, ['#C9A06A', '#BC9058', '#D3AD79'][k], n=150, m=4, kappe=False, form=None)
    with Teil('x_splitter0', ao=.1, staerke=.3) as t: t.platte([(-7, -1.4), (4, -2), (7, -.4), (5.4, 1.8), (-2, 1.5), (-5, 2.2)], 4, '@f', r=.4, art='holz', faser=0)
    with Teil('x_splitter1', ao=.1, staerke=.3) as t: t.platte([(-4.5, -2), (1, -3.2), (4.6, -1.6), (4, 2.4), (-1, 3.2), (-4, 1.8)], 6.4, '@f', r=.9, n=2)
    with Teil('x_splitter2', ao=.1, staerke=.1) as t: t.platte([(-4.5, -4), (4.4, -2.4), (-.6, 5)], 1.7, '@f', r=.3, art='glanz')
    with Teil('x_topf', ao=.3) as t: t.dreh([(0, -5), (7, -5), (7.8, -4), (8.4, 5), (9.2, 5.4), (9.2, 6), (8, 6), (7.2, -3.6), (0, -3.8)], '#B4C4CE', n=26, glatt=50, art='metall'); [t.rohr([(s * 8.2, 3, -2.4), (s * 11, 3.4, -2), (s * 11, 3.4, 2), (s * 8.2, 3, 2.4)], .8, '#6A737A', n=10, m=6, art='metall') for s in (-1, 1)]
    with Teil('x_fluegel', ao=.2, staerke=.3) as t:       # Flügel der goldenen Form, zeigt nach +x
        for i, (l, a) in enumerate(((20, .5), (19, .2), (16, -.1), (12, -.4))): t.kugel(l / 2 * math.cos(a), l / 2 * math.sin(a), i * .7, l / 2, ['#FFFDF4', '#FFF8E2', '#FBEFD0', '#F5E4BC'][i], n=14, m=8, sy=.3, sz=.16, rz=a)
    with Teil('x_leder', ao=.25) as t: t.kasten(0, 0, 0, 5, 9, 17, '#5A2E18', r=2.3, n=3, mitte=True); [t.rohr([(2.4, s * 3, -6), (2.7, s * 3, 6)], .3, '#D9B98C', n=3, m=4) for s in (-1, 1)]
    with Teil('x_kuehlwand', ao=.03, staerke=.4) as t:    # Kühlraum-Wand 360 × 400
        for k in range(6):
            t.kasten(30 + k * 60, 0, 0, 58.6, 400, 4, ['#DDECF2', '#E9F3F7'][k & 1], r=1.6, n=2, art='glanz')
            for y in (100, 200, 300): t.kasten(30 + k * 60, y, 2, 54, 1.4, .8, '#C8DCE5', r=.3)
        for k in range(14): t.dreh([(0, 0), (1.3, 5), (2.4, 12)], '#F4FCFF', x=8 + k * 26.5, y=386 - (k * 7) % 5, z=3, n=8, glatt=180, art='glanz', sy=.8 + (k * 5 % 4) * .3)
    with Teil('x_kuehlbox', ao=.15) as t: t.kasten(0, 0, 0, 42, 20, 44, '#6FA9CE', r=3, n=3, art='glanz'); t.kasten(0, 16, 0, 44, 4, 46, '#8CC0DF', r=1.4, n=2, art='glanz'); t.kugel(0, 20, 0, 17, teig('#FFF8E6', '#E9D2A2'), n=22, m=12, sy=.5); [t.kasten(x, 5, 22, 12, 5, 1, '#5690B6', r=1) for x in (-10, 10)]
    with Teil('x_dachwand', ao=.03, staerke=.5) as t:     # Dachboden 360 × 432 aus Brettern
        for y in range(18):
            v = float(r.uniform(60, 300)); f = ['#9A6A3E', '#8E6036', '#A57446']
            for a, e, i in ((0, v, 0), (v, 360, 1)): t.kasten((a + e) / 2, y * 24, 0, e - a - .6, 23.4, 4, f[(y * 2 + i) % 3], r=1, art='holz', faser=0); [t.zyl(q, y * 24 + 12, 2, 1, 1, .6, '#4B2C16', n=7, rx=math.pi / 2, mitte=True) for q in (a + 5, e - 5)]
    with Teil('x_mondfenster', ao=.1, staerke=.4) as t:   # rundes Fenster, Mitte im Nullpunkt
        t.ring(0, 0, 4, 78, 7, '#5A3820', n=44, m=10, art='holz'); t.zyl(0, 0, 1, 74, 74, 3, '#24386E', n=44, rx=math.pi / 2, mitte=True, art='glanz')
        t.kugel(26, 24, 4, 20, '#FFF1B8', n=26, m=18, sz=.1, art='glut'); t.kugel(34, 29, 5.4, 16, '#24386E', n=24, m=16, sz=.08, art='glanz')
        for k in range(12): a, b = -44 + (k * 37) % 88, -46 + (k * 29) % 90; t.platte([(math.cos(q * math.pi / 4) * (2.6 if q % 2 == 0 else 1), math.sin(q * math.pi / 4) * (2.6 if q % 2 == 0 else 1)) for q in range(8)], .6, '#FFFFFF', x=a, y=b, z=4, r=0, art='glut')
        t.kasten(0, 0, 6, 6, 146, 5, '#5A3820', r=1.4, mitte=True, art='holz', faser=1); t.kasten(0, 0, 6, 146, 6, 5, '#5A3820', r=1.4, mitte=True, art='holz', faser=0)


def stapler():
    with Teil('y_tisch', ao=.05) as t:                    # 560 breit, Oberkante y = 77
        for i, z in enumerate((-60, -30, 0, 30, 60)): t.kasten(0, 60, z, 560, 17, 29.7, ['#D09D5C', '#D7A266', '#DBA96E', '#D29F60', '#D9A66A'][i], r=1.4 if i < 4 else 4.5, n=2 if i < 4 else 4, art='holz', faser=0)
        t.kasten(0, 40, 0, 530, 20, 130, '#A9713C', r=2, n=2, art='holz', faser=0); [t.kasten(-180 + k * 120, 44, 65.4, 84, 12, 2, '#9A6534', r=1.6, n=2) for k in range(4)]; [t.kugel(-180 + k * 120, 50, 68, 2.6, '#E0B040', n=12, m=8, art='gold') for k in range(4)]
        for x in (-240, 240): t.dreh([(11, 0), (11, 6), (8, 9), (10, 20), (11, 30), (8, 37), (11, 40), (11, 44)], '#8E5A2C', x=x, z=40, n=18, glatt=40)
    with Teil('y_boden', ao=.02, staerke=.5) as t:        # Dielen 900 × 420, Oberkante y = 0
        r = np.random.default_rng(3)
        t.kasten(0, -12, 0, 900, 6, 418, '#7E5430', r=0)
        for k in range(14): t.kasten(-420 + k * 65, -8, 0, 64.2, 8, 420, ['#A8794E', '#9E7046', '#B28257'][int(r.integers(0, 3))], r=1, art='holz', faser=2)
    with Teil('y_dach', ao=.05, staerke=.55) as t:        # Ziegeldach vor dem Himmel, First oben
        t.platte([(-280, 20), (640, 20), (470, 190), (-110, 190)], 14, '#8E3E2B', z=-190, r=0); r = np.random.default_rng(4); w = [(math.cos(a) * 11.6, math.sin(a) * 4) for a in np.linspace(0, math.pi, 7)]
        for q in range(8):
            for k in range(40):
                x = -276 + q * 21 + k * 24 + (q % 2) * 12
                if x < 640 - q * 21: P = rund2d([(-11.5, 21), (-11.5, 4), (0, -3), (11.5, 4), (11.5, 21)], [0, 5, 7, 5, 0], 3); t.platte(P, 4.6, ['#C2603F', '#B4553A', '#CE6C48', '#BC5A3C'][int(r.integers(0, 4))], x=x, y=22 + q * 21, z=-176 + float(r.uniform(-.5, .5)), rx=-.1, r=1.5)
        for k in range(25): t.zyl(-106 + k * 24, 192, -180, 8.6, 9.6, 23, '#B4553A', r=2, n=12, rz=math.pi / 2, mitte=True)
        t.rohr([(-284, 18, -164), (644, 18, -164)], 7, '#8A8F94', n=2, m=10, art='metall')
        for y in range(9):
            for k in range(3): t.kasten(315 + k * 15 + (y % 2) * 0, 126 + y * 12, -218, 14.2, 11.2, 44, ['#A4553A', '#B2624A', '#984C33'][(y * 2 + k) % 3], r=1.2)
        t.kasten(330, 234, -218, 54, 10, 54, '#8A4430', r=2.4, n=2); [t.dreh([(6, 0), (7, 10), (5.4, 14), (6.4, 15), (4, 15)], '#7A3A28', x=330 + s * 11, y=244, z=-218, n=14) for s in (-1, 1)]
    with Teil('y_kran', ao=.03, staerke=.45) as t:        # Gitterträger 900 breit
        t.kasten(180, 5, 0, 900, 5, 6, '#FFC72C', r=1, art='glanz')
        for z in (-14, 14): t.kasten(180, -8, z, 900, 5, 5, '#F2B92E', r=1, art='glanz')
        for k in range(60):
            s = 1 if k & 1 else -1
            for zz, f in ((-7, '#C98A0E'), (7, '#D9981A')): t.zyl(-260 + k * 15, -1, zz, 1.3, 1.3, 20, f, n=6, rz=(s if zz < 0 else -s) * .75, mitte=True)
            if k % 4 == 0: t.kasten(-260 + k * 15, -8, 0, 3, 3, 30, '#D9981A', r=.5); t.kugel(-260 + k * 15, -5.5, 16.8, 1.3, '#FFF1B0', n=7, m=5)
    with Teil('y_haken', ao=.2) as t: t.kasten(0, 0, 0, 9, 9, 40, '#FFC72C', r=2.8, n=3, mitte=True, art='gold'); t.ring(0, 7, 0, 3.6, 1.3, '#E5A51C', n=16, m=7, art='gold'); [t.zyl(0, 0, z, 5.4, 5.4, 2, '#D9981A', r=.6, n=14, rx=math.pi / 2, mitte=True, art='gold') for z in (-19, 19)]
    with Teil('y_schirm', ao=.1, staerke=.2) as t:        # Fallschirm, Radius 1
        n = 40; P, F = [(0, 1, 0)], []
        for j in range(1, 10): a = j / 9 * 1.35; P += [(math.sin(a) * math.cos(i * math.tau / n) * (1 - .035 * abs(math.sin(i * math.pi * 5 / n)) * j / 3), math.cos(a) - .05 * (j / 9) ** 3 * abs(math.sin(i * math.pi * 10 / n)), math.sin(a) * math.sin(i * math.tau / n)) for i in range(n)]
        F = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + (j - 1) * n + i, 1 + (j - 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n, 1 + j * n + i) for j in range(1, 9) for i in range(n)]
        for z in (0, 1): t.dazu(netz(P, [f for f in F if (min(q for q in f if q > 0) - 1 + (0)) % n * 0 == 0 and (((max(f) - 1) % n) if not ((max(f) - 1) % n == n - 1 and min((q - 1) % n for q in f if q) == 0) else n - 1) // 4 % 2 == z]), ['#FFF3D8', '#E0523A'][z], glatt=180)
    with Teil('y_kirche', ao=.03) as t:
        t.kasten(0, 0, 0, 60, 330, 60, '#E2CCA4', r=1.4); [t.kasten(s * 29, 0, z, 8, 330, 8, '#CDB48A', r=1) for s in (-1, 1) for z in (-29, 29)]; [t.kasten(0, y, 0, 66, 6, 66, '#DCC7A2', r=1.6) for y in (110, 230, 324)]
        t.dreh([(46, 330), (40, 344), (26, 376), (30, 392), (22, 420), (6, 500), (0, 522)], '#5E7A6E', n=8, glatt=20); t.ring(0, 530, 0, 5, 1.2, '#E5B23A', n=16, m=6, art='gold'); t.kasten(0, 520, 0, 2, 26, 2, '#E5B23A', r=.3, art='gold'); t.kasten(0, 538, 0, 12, 2, 2, '#E5B23A', r=.3, art='gold')
        t.zyl(0, 282, 31, 17, 17, 3, '#F7EFD8', r=.8, n=26, rx=math.pi / 2, mitte=True); t.kasten(0, 288, 33, 2, 12, 1.4, '#3A2A1C', r=.3, mitte=True); t.kasten(4, 282, 33, 9, 2, 1.4, '#3A2A1C', r=.3, mitte=True)
        for y in (40, 150): t.platte([(-9, 0), (9, 0), (9, 30)] + [(9 * math.cos(a), 30 + 13 * math.sin(a)) for a in np.linspace(.3, math.pi - .3, 7)] + [(-9, 30)], 3, '#4E6A80', y=y, z=30.6, r=.6, art='glanz')
    with Teil('y_fenster', ao=.1) as t: t.kasten(0, 0, 0, 15.4, 22.4, 1.4, '#F4ECDC', r=0); t.kasten(0, -1, .8, 18, 2, 3.4, '#E0D5BF', r=0)   # klein und fern: wenig Ecken
    with Teil('y_scheibe', ao=0, staerke=0) as t: [t.kasten(s * 3.3, 1.4, .9, 6, 19.6, .8, '#6E93AC', r=0, art='glanz') for s in (-1, 1)]
    with Teil('y_scheibe_an', ao=0, staerke=0) as t: [t.kasten(s * 3.3, 1.4, .9, 6, 19.6, .8, '#FFE9A8', r=0, art='licht') for s in (-1, 1)]
    with Teil('y_huegel', ao=.02, staerke=.2) as t: t.dazu(feld(-1300, 1300, -1150, -250, 50, 16, lambda X, Y: -3 + 9 * rauschen(np.stack([X / 150, Y / 150, X * 0], 1), 5), True), lambda P, N: misch('#8DB872', '#BAD79A', .5 + .5 * rauschen(P / 160, 3)), glatt=180)
    with Teil('y_drachen', ao=.05, staerke=.2) as t:      # Platzhalter f
        t.platte([(0, 24), (17, 0), (0, -30)], 2, '#FFC72C', r=.6); t.platte([(0, 24), (0, -30), (-17, 0)], 2, '@f', r=.6); t.rohr([(0, 25, 1.4), (0, -31, 1.4)], .7, '#8A5A2C', n=2, m=6); t.rohr([(-17.6, 0, 1.4), (17.6, 0, 1.4)], .7, '#8A5A2C', n=2, m=6); t.rohr([(0, -30, 0), (5, -46, 0), (-5, -62, 0), (3, -84, 0)], .5, '#6A4220', n=16, m=5)
        for i, (x, y) in enumerate(((4.6, -42), (0, -54), (-4.6, -64), (0, -76))): [t.platte([(0, 0), (s * 6, 3), (s * 6, -3)], 1.4, '#E0452E' if i % 2 else '#FFC72C', x=x, y=y, r=.4) for s in (-1, 1)]
    with Teil('y_gondel', ao=.15) as t:                   # Anbauten am Brot-Zeppelin
        t.loft([(-8, 15, -12, 0, .5), (0, 18, -13, 0, .5), (8, 15, -12, 0, .5)], '#5A3820', n=20, x=6, y=-18, art='holz'); [t.zyl(-6 + i * 8, -23, 8.6, 2.6, 2.6, 1, '#FFE28E', n=14, rx=math.pi / 2, mitte=True, art='glut') for i in range(4)]
        for a in (0, math.pi / 2, math.pi, -math.pi / 2): t.platte(rund2d([(12, 4), (-12, 8), (-14, 24), (-4, 24)], [2, 2, 5, 5], 3), 2.6, '#B04A32', x=-50, rx=a, r=.8)
        t.zyl(-64, 0, 0, 3, 3, 3, '#4A4440', r=.8, n=12, rz=math.pi / 2, mitte=True); [t.kugel(-66, math.cos(a) * 6, math.sin(a) * 6, 6, '#D9C7A2', n=10, m=6, sx=.14, sz=.3, rx=a) for a in (0, 2.09, 4.19)]
    with Teil('y_satellit', ao=.1) as t:
        for s in (-1, 1):
            t.kasten(s * 34, -1, 0, 30, 2, 20, '#3F66AE', r=.5, art='glanz'); [t.kasten(s * (22 + i * 6), 1, 0, .8, .6, 20, '#CFE0FF', r=0) for i in range(5)]; [t.kasten(s * 34, 1, z, 30, .6, .8, '#CFE0FF', r=0) for z in (-5, 5)]; t.zyl(s * 17, 0, 0, 1.4, 1.4, 6, '#C9D2DC', n=10, rz=math.pi / 2, mitte=True, art='metall')
        t.zyl(0, 8, 0, 1, 1, 12, '#C9D2DC', n=8, art='metall'); t.kugel(0, 22, 0, 3, '#FF6B4A', n=14, m=10, art='glut'); t.dreh([(0, 0), (4, 1), (7.5, 4), (8, 5), (7, 4.6), (0, 2)], '#E9EEF2', x=-10, y=9, z=5, n=18, rx=.7, rz=.4, glatt=180)
    with Teil('y_ring', ao=.05, staerke=.2) as t:         # Ring des Brot-Planeten
        for a, b, f in ((48, 55, '#E9C07A'), (56, 62, '#F4D9A6'), (63, 66, '#D9A65A')): t.dreh([(a, -.5), (b, -.5), (b, .5), (a, .5), (a, -.5)], f, n=60, glatt=30, zu=False)
    with Teil('y_rakete', ao=.12) as t:                   # Anbauten an der Brot-Rakete
        for k in range(3): t.platte(rund2d([(10, 8), (-12, 10), (-17, 24), (-7, 22)], [2, 2, 4, 5], 3), 2.6, '#C0392B', x=-30, rx=k * math.tau / 3, r=.8, n=2)
        t.ring(16, 6, 11, 5.6, 1.3, '#D9E2E8', n=20, m=7, art='metall', rx=-.5); t.kugel(16, 6, 10.6, 5, '#9FD6F2', n=18, m=12, sz=.5, art='glanz'); t.zyl(-40, 0, 0, 6, 9, 7, '#8A949E', r=1, n=18, rz=-math.pi / 2, mitte=True, art='metall'); t.dreh([(0, 0), (6.4, 6), (7, 11), (3.6, 20), (0, 31)], '#FFB23E', x=-43, n=16, rz=math.pi / 2, glatt=180, art='glut'); t.dreh([(0, 0), (3.6, 5), (3.6, 9), (0, 19)], '#FFF1B0', x=-44, z=3, n=12, rz=math.pi / 2, glatt=180, art='glut')
    with Teil('y_mond', ao=.03, staerke=.3) as t:         # Radius 1, Krater
        q = np.random.default_rng(7); K = [(v / np.linalg.norm(v), float(q.uniform(.08, .32))) for v in q.normal(size=(34, 3))]; P, F = kugelnetz(90, 60); k = np.ones(len(P)); f = 1 + .06 * rauschen(P * 3, 4)
        for c, r in K: d = np.linalg.norm(P - c, axis=1) / r; k -= np.where(d < 1, .2 * r * (1 - d ** 2), 0); k += .05 * r * np.exp(-((d - 1.08) / .14) ** 2); f = f * np.where(d < 1, .82 + .12 * d, 1)
        t.dazu(netz(P * k[:, None], F, np.clip(hexf('#FFF1CC') * f[:, None], 0, 1)), None, glatt=180)
    with Teil('y_wolke', ao=.15, staerke=.2) as t: t.weich([(a, b, z, q, '#FFFFFF') for a, b, z, q in ((0, 0, 0, 34), (32, -6, 6, 27), (-32, -5, 4, 26), (58, -12, 0, 17), (-56, -12, 0, 17), (14, 16, -6, 22), (-14, 10, 8, 24))], fein=.028, dreiecke=900, form=lambda V: np.stack([V[:, 0], np.maximum(V[:, 1], -22 + V[:, 1] * .2), V[:, 2]], 1))


HAFEN = [(330, 383, 346, 399, 362), ('#F2F2EE', '#B9C2C8', '#B4573F', '#DDE3E6', '#8E9AA2')]
def tour():
    # Hauswände: Blick von vorn (x = -125..125), Front z = 0, Höhe 100 (oben und unten bleiben beim Strecken fest), Platzhalter wand
    for name, fern in (('t_wand', False), ('t_wand_f', True)):
        with Teil(name, ao=.03, staerke=.4) as t:
            w = wellen(250, 5, .5); N1 = (2, 2) if fern else (10, 6); t.dazu(feld(-125, 125, 0, 100, *N1, lambda X, Y: 0 * X if fern else w(X, Y * .6) * .5), ('wand', lambda P, N: np.clip(.8 + .2 * np.clip(P[:, 1] / 60, 0, 1) + (0 if fern else .025 * rauschen(P / 9, 3)), 0, 1)), glatt=180)
            t.kasten(0, 0, -75, 249.6, 100, 149, '@wand*.78', r=0); t.kasten(0, 0, 0, 250, 12, 4, '#A79C8A', r=0 if fern else .8)
            if not fern:
                for k in range(5): t.kasten(-100 + k * 50, .4, 1, 49, 11, 4, ['#AEA390', '#9F9482', '#B5AB98'][k % 3], r=1.2)
    with Teil('t_ecksteine', ao=.1, staerke=.4) as t:     # Eckquader 20 × 28, zwei Lagen, Platzhalter wand
        for s, l in ((0, 18), (1, 12)): t.kasten(l / 2, s * 14, 0, l, 13.2, 4, wie('wand', [1, .94][s]), r=1, n=1)
    with Teil('t_giebel', ao=.05) as t: t.seite([(0, 0), (-76, 100), (-152, 0)], 248, '@wand*.78', r=0)
    with Teil('t_first', ao=.05) as t: [t.zyl(-115 + k * 20.9, 0, 0, 5.6, 6.2, 20.6, '@dach', n=8, rz=math.pi / 2, mitte=True) for k in range(12)]
    with Teil('t_gesims', ao=.05) as t:                   # Gesims mit Dachrinne, 250 breit
        t.seite([(-1, 0), (3, 0), (4, 2), (7, 3), (8, 5.4), (11, 6.4), (11, 8), (-1, 8)], 251, '@rahmen', r=.3); [t.kasten(-120 + k * 20, 1, 5, 5, 5, 6, '@rahmen*.93', r=0) for k in range(13)]; t.rohr([(-125.6, 8.6, 12.4), (125.6, 8.6, 12.4)], 2.8, '#8A8F94', n=2, m=8, art='metall'); t.zyl(-121, -100, 6, 1.9, 1.9, 104, '#8A8F94', n=8, art='metall') if False else None
    with Teil('t_gurt', ao=.05) as t: t.seite([(0, 0), (3, 0), (4.6, 1.8), (4.6, 3.6), (3, 5), (0, 5)], 251, '@rahmen', r=.3)
    with Teil('t_balken', ao=.06, staerke=.35) as t: t.kasten(0, 0, 0, 100, 5, 3, '#5E3A20', r=.8, n=1, mitte=True, art='holz', faser=0); [t.zyl(x, 0, 1.5, .8, .8, .6, '#3E2412', n=6, rx=math.pi / 2, mitte=True) for x in (-46, 46)]
    with Teil('t_ladenband', ao=.05) as t: t.platte(rund2d([(-122, 0), (122, 0), (122, 13), (-122, 13)], 2, 2), 9, '@laden', z=3, r=1.6, n=2, art='matt'); t.seite([(3, 12.4), (9.6, 12.4), (11, 14), (11, 15.4), (3, 15.4)], 246, '@laden*.8', r=.3); [t.kasten(s * 118, 1.5, 7.6, 4, 10, 1.4, '@laden*.8', r=.6) for s in (-1, 1)]
    with Teil('t_markise', ao=.1, staerke=.35) as t:      # 90 breit, oben an der Wand (z 2, y 87), Platzhalter f
        for k in range(6):
            x = -37.5 + k * 15; f = '#FFFDF6' if k & 1 else '@f'; t.seite([(2, 86), (18, 80.6), (34, 73), (34, 71), (18, 78.6), (2, 84)], 15, f, x=x, r=.3); P = [(-7.4, 9), (-7.4, 3)] + [(-7.4 * math.cos(a), 3 - 4.4 * math.sin(a)) for a in np.linspace(.3, math.pi - .3, 6)] + [(7.4, 3), (7.4, 9)]; t.platte(P, 1.4, f, x=x, y=63, z=34, r=.4)
        t.rohr([(-45, 72, 34), (45, 72, 34)], 1, '#D9D3C6', n=2, m=6, art='metall'); [t.rohr([(s * 44, 60, 2), (s * 44, 68, 20), (s * 44, 72, 33)], .9, '#8A8F94', n=5, m=5, art='metall') for s in (-1, 1)]
    for i, (h, farbe) in enumerate(zip(*HAFEN)):          # Medienhafen: geschwungene Fassaden mit Blechfugen (Formel wie in drei/tour.js)
        with Teil(f't_hafen{i}', ao=.05, staerke=.5) as t:
            tief = lambda U, Y, i=i: 5 * np.sin(U * .05 + i) + 6 * np.sin(Y * .018 + U * .021 + i * 2) - 9; d = hexf(farbe) * .78; art = 'glanz' if i % 5 in (1, 3) else 'matt'
            def fa(P, N, i=i, farbe=farbe, h=h):
                u = .5 - .5 * np.cos(P[:, 0] * .05 + i + 1.57); return misch(farbe, d, u) * (1 - .07 * ((np.floor((P[:, 1] - 84) / 17.5) + np.floor((P[:, 0] + 125) / 25)) % 2))[:, None]
            if i == 2:
                for z in range(int((h - 84) // 9)):   # Klinker-Fassade: Lagen stehen leicht vor
                    Y = 84 + z * 9; t.dazu(feld(-125, 125, Y, Y + 8.4, 30, 1, lambda U, V: tief(U, V) + .5), fa, glatt=180)
                t.dazu(feld(-125, 125, 84, h, 30, 8, lambda U, V: tief(U, V) - .3), lambda P, N: np.tile(hexf('#7E3A2A'), (len(P), 1)), glatt=180)
            else:
                t.dazu(feld(-125, 125, 84, h, 40, 14, tief), fa, glatt=180, art=art)
                for Y in range(119, h - 6, 35): t.rohr([(u, Y, float(tief(u, Y)) + .2) for u in np.linspace(-125, 125, 9)], .55, misch(farbe, '#3A444C', .35).tolist() and '#8A959D', n=18, m=4, kappe=False)
            t.kasten(0, 0, -99, 249, h - 2, 150, '#%02X%02X%02X' % tuple(int(q * 255) for q in d), r=0); t.rohr([(u, h, float(tief(u, h)) - 1) for u in np.linspace(-125, 125, 9)], 4, '#8E979E', n=18, m=8, kappe=False, art='metall'); t.kasten(0, h - 6, -78, 250, 8, 146, '#8E979E', r=1)
            t.kasten(-30, h + 2, -90, 50, 24, 44, '#A9A193', r=2); t.zyl(40, h + 2, -80, 9, 9, 20, '#B9C2C8', r=1.4, n=16, art='metall'); [t.zyl(70 + k * 14, h + 2, -60, 3, 3, 16 + k * 5, '#C9D2D8', r=.8, n=10, art='metall') for k in range(2)]
            t.kasten(0, 78, -4, 252, 7, 16, '#E9EEF1', r=2, n=2); [t.kasten(-100 + k * 50, 4, -3, 45, 72, 3, '#2A3C4A' if k == 2 else '#7FA9C2', r=.6, art='glanz') for k in range(5)]; [t.kasten(-125 + k * 50, 0, 0, 4, 80, 6, '#39434A', r=1) for k in range(6)]; [t.kasten(-100 + k * 50, 30, -1, 45, 2, 3, '#39434A', r=.4) for k in range(5)]
    with Teil('t_filiale', ao=.05, staerke=.45) as t:     # Hinkel-Filiale 330 breit, Front z = 0 (Schaufenster, Tür und Schrift kommen im Spiel dazu)
        r = np.random.default_rng(8); w = wellen(330, 5, .5); t.dazu(feld(-165, 165, 0, 204, 24, 16, lambda X, Y: w(X, Y * .5) * .5), lambda P, N: misch('#D9BE88', '#F6E5BC', .25 + P[:, 1] / 190 + .05 * rauschen(P / 9, 2)), glatt=180); t.kasten(0, 0, -80, 329, 204, 159, '#CDB27C', r=0)
        for k in range(7): t.kasten(-141.4 + k * 47.1, 0, 0, 46.4, 15, 6, ['#AEA390', '#9F9482', '#B5AB98'][k % 3], r=1.4, n=2)
        for s in (-1, 1): [t.kasten(s * (165 - (9 if k % 2 else 6)), 15 + k * 12.6, 0, 18 if k % 2 else 12, 12, 4.6, ['#EBD6A4', '#E2CB95'][k % 2], r=1.2) for k in range(14) if 15 + k * 12.6 < 190]
        t.seite([(-2, 196), (4, 196), (6, 199), (11, 200), (14, 204), (14, 206), (-2, 206)], 334, '#FFFBF2', r=.4); [t.kasten(-155 + k * 20.66, 190, 5, 6, 8, 8, '#F1E8D4', r=1) for k in range(16)]; t.seite([(-2, 204), (-78, 246), (-158, 204)], 328, '#9A7A4E', r=0); [t.zyl(-152 + k * 20.3, 247, -75, 5.6, 6.2, 20, '#B4553B', r=1.4, n=10, rz=math.pi / 2, mitte=True) for k in range(16)]
        t.platte(rund2d([(-150, 0), (150, 0), (150, 26), (-150, 26)], 6, 4), 10, '#5A3418', y=116, z=5, r=2, n=2, art='glanz'); [t.rohr([(-144, 118.6 + q * 20.8, 10.3), (144, 118.6 + q * 20.8, 10.3)], .6, '#E0A72C', n=2, m=5, art='gold') for q in (0, 1)]
        for k in range(16):
            x = -150 + k * 20; f = '#FFFDF6' if k & 1 else '#FFC72C'; t.seite([(1, 115), (24, 106), (46, 95), (46, 92.6), (24, 103.6), (1, 112.6)], 20, f, x=x, r=.3); P = [(-9.8, 13), (-9.8, 5)] + [(-9.8 * math.cos(a), 5 - 6.4 * math.sin(a)) for a in np.linspace(.25, math.pi - .25, 8)] + [(9.8, 5), (9.8, 13)]; t.platte(P, 1.6, f, x=x, y=81, z=46, r=.5)
        t.rohr([(-160, 94, 46), (160, 94, 46)], 1.2, '#D9D3C6', n=2, m=6, art='metall')
        for x in (-154, 62, 154): t.dreh([(7, 0), (8, 1), (9.4, 13), (11.4, 14), (11.4, 17), (9.6, 17), (9, 14.6), (0, 14.6)], '#B4603A', x=x, z=26, n=20, glatt=40); t.zyl(x, 14.4, 26, 9, 9, .8, '#4A3220', n=16)
        for s in (-1, 1): t.rohr([(34 + s * 30, 92, 2), (34 + s * 30, 96, 10), (34 + s * 30, 90, 14)], 1, '#3A3532', n=8, m=6, art='metall'); t.kugel(34 + s * 30, 86, 14, 4.6, '#FFE9A8', n=12, m=8, art='glut')


def alles(): bausteine(); boeden(); lauf(); chaos(); schutz(); schleuder(); stapler(); tour()
