# Schädlinge abwehren: Fallen und Tiere. Fallen: Grundfläche Radius 15, vorn = +z
import math
import numpy as np
from werk import *
W = '#FFFFFF'


def fallen():
    with Teil('f_sockel', staerke=.5) as t: t.dreh([(0, 0), (16.6, 0), (16.6, 1.4), (15.2, 3.4), (15, 3.6)], '@rand', n=28, glatt=40, art='metall'); t.dreh([(15, 3.4), (15, 4.6), (14, 5.2), (12.6, 5.2), (12.4, 4.8)], '@ring', n=28, glatt=40, art='gold'); t.zyl(0, 3, 0, 12.5, 12.5, 2, '@mitte', n=24)
    with Teil('f_falle', staerke=.6) as t:   # Mausefalle 20 × 26, Brett y = 9; Platzhalter brett
        t.zyl(0, 4, 0, 5, 7, 5, '#6E4526', n=14); t.platte(rund2d([(-10, -13), (10, -13), (10, 13), (-10, 13)], 2), 3, '@brett', y=10.5, rx=-math.pi / 2, r=.8, art='holz'); t.rohr([(-8, 13, -9), (-8, 13, 9.6), (-7, 13, 10.6), (7, 13, 10.6), (8, 13, 9.6), (8, 13, -9)], 1, '#E8EDF2', n=18, m=6, art='metall'); t.rohr([(0, 12.6, 10), (.6, 14, 2), (0, 12.6, -6)], .6, '#C3CDD5', n=5, m=4, art='metall')
        for a, b in ((-8, -2.4), (2.4, 8)): t.rohr([(a + (b - a) * u / 24, 13.4 + 1.9 * math.sin(u * 1.57), -9 + 1.9 * math.cos(u * 1.57)) for u in range(25)], .5, '@feder', n=40, m=4, art='metall')
    with Teil('f_kaese', staerke=.45) as t:   # Käse-Ecke, r = 5
        t.platte([(-4.4, -3.6), (4.4, -3.6), (0, 5)], 4, '#FFCF3A', y=2, rx=math.pi / 2, r=.5, n=2, art='glanz')
        for x, y, z, r in ((-1.6, 2.6, -3.6, 1), (1.8, 1.4, -3.6, .7), (.4, 4, -.6, 1), (-1.6, 4, -2, .7), (1.8, 4, -2, .6)): t.kugel(x, y, z, r, '#DB9200', n=8, m=5, sy=.4 if y > 3.8 else 1, sz=.4 if y < 3.8 else 1)
    with Teil('f_laterne', staerke=.5) as t:   # Lampe r = 7, Mitte y = 21; Platzhalter licht
        t.dreh([(7, 4), (5, 6), (2, 8), (1.9, 12), (4, 13.4), (5.6, 14), (0, 14)], '#8E5A2C', n=14, glatt=50); t.kugel(0, 21, 0, 6.6, '@licht', n=18, m=12, art='licht')
        for k in range(6): a = k * math.pi / 3; t.rohr([(math.cos(a) * 5, 14, math.sin(a) * 5), (math.cos(a) * 7.8, 21, math.sin(a) * 7.8), (math.cos(a) * 5, 28, math.sin(a) * 5)], .6, '#9A6A10', n=8, m=5, art='gold')
        t.ring(0, 21, 0, 7.8, .7, '#9A6A10', rx=math.pi / 2, n=22, m=5, art='gold'); t.dreh([(6, 27.4), (5.6, 29), (2, 31), (0, 31.4)], '#8E5A2C', n=14); t.ring(0, 33, 0, 2, .6, '#9A6A10', n=12, m=5, art='gold')
    with Teil('f_topf', staerke=.55) as t: t.dreh([(0, 4), (6.4, 4), (8.4, 12), (9.8, 12.4), (9.8, 15), (8.4, 15), (8, 13), (0, 12.6)], '@topf', n=22, art='glanz')
    with Teil('f_blatt', staerke=.3) as t: t.kugel(0, 0, 0, 1, ('blatt', lambda P, N: .72 + .28 * np.clip(np.abs(P[:, 0]) * 6, 0, 1)), n=12, m=8, form=lambda P: np.stack([P[:, 0] * .5 * (1 - P[:, 1] * .35), P[:, 1] + 1, P[:, 2] * .09 + .3 * P[:, 1] ** 2 + np.abs(P[:, 0]) * .25], 1), art='glanz')
    with Teil('f_honig', staerke=.45) as t:   # Leimflasche liegt, Spitze nach +z; Mitte y = 13
        t.dreh([(0, -13), (6, -13), (7.4, -11), (7.4, 5), (6, 8), (3.4, 9.6), (3.4, 12)], '@flasche', y=13, rx=math.pi / 2, n=22, art='glanz', glatt=60); t.dreh([(7.6, -8), (7.6, 2)], '@etikett', y=13, rx=math.pi / 2, n=22); t.dreh([(4, 11), (4, 14), (1.6, 20), (1, 22), (0, 22)], '@duese', y=13, rx=math.pi / 2, n=14, art='glanz'); t.kugel(0, 20.4, -3, 2.9, '#E09A00', n=10, m=6, sy=.3, art='glanz')
        t.kasten(0, 4, -4, 12, 4, 14, '#6E4526', r=1, art='holz')
    with Teil('f_katapult', staerke=.55) as t:   # Schüssel r = 9; Platzhalter topf
        t.dreh([(0, 4), (5.4, 4), (6, 5), (8.4, 9), (9.4, 14), (9.8, 14.6), (8.8, 14.8), (7.6, 11), (0, 10)], '@topf', z=-3, n=24, art='metall', glatt=60)
    with Teil('f_loeffel', staerke=.4) as t:   # Löffel von (0,10,1) nach (0,22,15)
        t.rohr([(0, 10, 1), (0, 16, 6), (0, 21, 12)], [1.3, 1.5, 1.7], '@loeffel', n=10, m=8, art='holz'); t.dreh([(0, 0), (3.4, .6), (5, 2.6), (5.4, 3.4), (4.4, 3.2), (0, 1.6)], '@loeffel', y=21, z=15, n=18, art='glanz')
    with Teil('f_katze', ao=.16, staerke=.55) as t:   # Platzhalter fell, streifen
        bauch = lambda P: np.exp(-((P[:, 0] / 4.6) ** 2 + ((P[:, 1] - 10) / 6) ** 2) ** 2) * stufe(2, 6, P[:, 2]); st = lambda P: np.maximum(stufe(.55, .8, np.sin(P[:, 1] * 1.25 + 1)) * stufe(3.4, 6, np.abs(P[:, 0])) * (P[:, 1] < 27), stufe(.3, .8, np.cos(P[:, 0] * 1.75)) * stufe(27, 29, P[:, 1]) * (np.abs(P[:, 0]) < 4.6))
        t.weich([(0, 10, -2, 8.2, W, (1, 1.05, 1)), (0, 7, 1, 7.4, W, (1.05, .7, 1)), (0, 23, 2, 8.4, W, (1.06, .92, 1)), (-3, 20.6, 6.4, 3.7, W), (3, 20.6, 6.4, 3.7, W)] + [(s * 6, 6, 2, 4, W, (.9, 1, 1.3)) for s in (-1, 1)], ('fell+streifen', lambda P, N: st(P)), fein=.04, glaetten=3, dreiecke=900)
        t.kugel(0, 10.2, 3.4, 5.4, '#FFF6E4', n=14, m=9, sz=.66, sy=1.15); t.weich([(-1.9, 20.4, 9, 2.5, W, (1, .84, .8)), (1.9, 20.4, 9, 2.5, W, (1, .84, .8)), (0, 18.6, 8.6, 1.8, W)], '#FFF6E4', fein=.08, dreiecke=160)
        for s in (-1, 1):
            t.dreh([(3.9, 0), (3, 3.4), (.5, 8), (0, 8.2)], '@fell', x=s * 5.3, y=27.8, z=1, rz=s * -.3, n=8, sz=.6, glatt=180); t.dreh([(2.4, 0), (1.6, 2.6), (0, 5.4)], '#FFB0B4', x=s * 5.3, y=28.3, z=2.5, rz=s * -.3, n=6, sz=.4); t.kugel(s * 3.5, 24, 8.8, 2.3, '@auge', n=12, m=8, sz=.6, art='glanz'); t.kugel(s * 3.4, 24, 10.1, 1.3, '#1E1418', n=9, m=6, sz=.45, sx=.7, sy=1.2, art='glanz'); t.kugel(s * 2.9, 24.9, 10.6, .5, W, n=5, m=4)
            t.weich([(s * 4.4, 5.6, 6, 3, '#FFF6E4', (1, .8, 1.25))] + [(s * 4.4 + q, 5.2, 9, 1.3, '#FFF6E4') for q in (-1.6, 0, 1.6)], fein=.08, dreiecke=140); [t.rohr([(s * 3.6, 20.6, 10), (s * 8, 20.8 + y, 11), (s * 12, 20 + y * 2, 10)], [.2, .16, .06], '#FFF9EC', n=3, m=3, kappe=False) for y in (.8, -.4)]
        t.kugel(0, 21.8, 11, 1.1, '#F0606E', n=8, m=5, sx=1.3, art='glanz'); t.rohr([(-2, 19.6, 10.9), (-1, 19, 11.2), (0, 20.4, 11.5), (1, 19, 11.2), (2, 19.6, 10.9)], .3, '#6A3A30', n=10, m=4); t.rohr([(3, 6, -8), (11, 5.4, -9), (15, 10, -6), (13, 17, -5), (15, 21, -4)], [2.4, 2.2, 2.2, 2.4, 1.6], '@streifen', n=18, m=8)
    with Teil('f_ofen', ao=.16, staerke=.6) as t:   # Steinofen, 22 breit; Platzhalter stein
        def form(P): return P
        t.dreh([(0, 4), (11, 4), (11.4, 9), (10.8, 14), (9, 19), (6, 22.6), (2.4, 24), (0, 24.2)], ('stein', lambda P, N: .8 + .2 * np.sign(np.sin(P[:, 1] * 2.1) * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 9 + np.floor(P[:, 1] / 1.5) * 1.57))), n=40, glatt=180, art='metall'); t.ring(0, 4.6, 0, 11.4, 1, '@stein*.7', rx=math.pi / 2, n=26, m=5); t.zyl(4, 20, -4, 2.7, 2.9, 9, '@stein*.75', n=12); t.zyl(4, 28.4, -4, 3.5, 3.5, 1.6, '@stein*.6', n=12)
        u = [(-5.4, 5), (5.4, 5), (5.4, 10)] + [(5.4 * math.cos(a), 10 + 5 * math.sin(a)) for a in np.linspace(.3, math.pi - .3, 7)] + [(-5.4, 10)]; t.platte(u, 3, '#23100A', z=10.2, r=0); t.platte([(x * .8, 5 + (y - 5) * .74) for x, y in u], 2, '#FF8A1E', z=11.1, r=0, art='glut'); t.rohr([(x * 1.1, y if y > 5 else 5, 11.4) for x, y in u[1:] + []][::-1], .95, '#D9C7A8', n=18, m=6); t.kasten(0, 4, 12, 14, 1.6, 5, '#B9AD98', r=.5)
    with Teil('f_kuehl', ao=.16, staerke=.5) as t:   # Kühlschrank, 20 breit, 26 hoch ab y = 4; Platzhalter blech
        t.platte(rund2d([(-10, 4), (10, 4), (10, 30), (-10, 30)], 3.4), 16, '@blech', r=1.8, n=2, art='glanz'); t.platte(rund2d([(-8.6, 6), (8.6, 6), (8.6, 20.4), (-8.6, 20.4)], 2), 1.6, '@blech', z=8.4, r=.6, art='glanz'); t.platte(rund2d([(-8.6, 21.4), (8.6, 21.4), (8.6, 28.6), (-8.6, 28.6)], 2), 1.6, '@blech', z=8.4, r=.6, art='glanz')
        for y0, y1 in ((9, 17), (22.6, 27)): t.rohr([(6.4, y0, 9), (6.4, y0, 11), (6.4, y1, 11), (6.4, y1, 9)], .6, '#5E6E7A', n=8, m=5, art='metall')
        for k in range(3): a = k * math.pi / 3; t.rohr([(-2 + math.cos(a) * 4, 14 + math.sin(a) * 4, 9.5), (-2 - math.cos(a) * 4, 14 - math.sin(a) * 4, 9.5)], .6, '#2E7FBE', n=2, m=4)
        t.weich([(-8 + i * 4, 30.4, 2 - (i % 2) * 5, 3.4, W, (1.2, .6, 1.3)) for i in range(5)], '#F2FBFF', fein=.05, dreiecke=200, art='glanz')
    with Teil('f_korn', staerke=.6) as t:   # offenes Säckchen; Platzhalter korn
        def form(P): a = np.arctan2(P[:, 0], P[:, 2]); q = 1 + .05 * np.sin(a * 7) * stufe(12, 20, P[:, 1]); return np.stack([P[:, 0] * q, P[:, 1], P[:, 2] * q], 1)
        t.dreh([(0, 4), (8, 4.2), (10.2, 8), (10, 13), (8, 17.4), (8.2, 19.4), (10, 21), (9.6, 22.4), (8, 21.4), (6.8, 19), (0, 18.6)], lambda P, N: misch('#C2A56E', '#FBEFD2', (P[:, 1] - 4) / 15), n=30, form=form, glatt=180)
        for k in range(26): q = math.sqrt(k / 26) * 6.8; t.kugel(math.cos(k * 2.4) * q, 20 + (1 - q / 8) * 3, math.sin(k * 2.4) * q, 1.6, '@korn', n=7, m=5, sx=1.4, sy=.8, ry=k, art='gold')
        t.platte(rund2d([(-5, 7.4), (5, 7.4), (5, 14.4), (-5, 14.4)], 1), 1.4, '#C5432C', z=9.8, r=.4); t.rohr([(0, 8.4, 10.8), (0, 13.4, 10.8)], .35, '#FFE08A', n=2, m=4); [t.kugel(s * 1.1, 10 + k * 1.3, 10.9, .75, '#FFE08A', n=6, m=4, sy=1.4, rz=s * -.6) for s in (-1, 1) for k in range(3)]
        t.rohr([(2, 17.6, 8.4), (8, 24, 8), (11, 27, 7)], .9, '#B07A45', n=6, m=6); t.weich([(1, 17, 8.6, 3.4, '#C98F50', (1, .6, 1))], fein=.1, dreiecke=90)


def tiere():
    with Teil('t_krone', staerke=.4) as t:   # r = 10 (innen 5), Nullpunkt unten
        n = 14; t.platte([(0, 0)], 1, W) if False else None
        P, F = [], []
        for i in range(28): a = i * math.tau / 28; h = 7.4 if i % 4 == 0 else 3 if i % 2 == 0 else 4.6; P += [(math.sin(a) * 5, 0, math.cos(a) * 5), (math.sin(a) * (5.5 + h * .08), h, math.cos(a) * (5.5 + h * .08)), (math.sin(a) * 4.3, 0, math.cos(a) * 4.3), (math.sin(a) * (4.8 + h * .08), h, math.cos(a) * (4.8 + h * .08))]
        for i in range(28): a, b = i * 4, (i + 1) % 28 * 4; F += [(a, b, b + 1, a + 1), (b + 2, a + 2, a + 3, b + 3), (a + 1, b + 1, b + 3, a + 3)]
        t.dazu(netz(P, F), '@krone', glatt=40, art='gold'); t.ring(0, .6, 0, 5, .8, '@krone', rx=math.pi / 2, n=24, m=6, art='gold')
        for i in range(7): a = i * math.tau / 7; t.kugel(math.sin(a) * 6.1, 7.8, math.cos(a) * 6.1, .9, '#FFF0B0', n=7, m=5, art='gold'); t.kugel(math.sin(a) * 5.1, 2, math.cos(a) * 5.1, .8, ['#E0352A', '#3E8FDC'][i % 2], n=7, m=5, art='glanz')
    with Teil('t_umhang', staerke=.55) as t:   # für r = 10, hinter der Maus; Platzhalter tuch
        n, m = 16, 7; P = [(math.sin(a) * (5 + j * 1.35) * (1 + .05 * math.cos(i * 2.2) * j / 4), 11.5 - j * 2.1, -abs(math.cos(a)) * (6 + j * 1.1) - 1.6 + .5 * math.cos(i * 2.2) * j / 3) for j in range(m) for i, a in enumerate(np.linspace(-1.5, 1.5, n))]; F = [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(m - 1) for i in range(n - 1)]; t.dazu(netz(P, F), '@tuch', glatt=180, mod=[('SOLIDIFY', dict(thickness=.7))])
        t.rohr([tuple(P[(m - 1) * n + i]) for i in range(n)], 1.1, '#FFF6E4', n=20, m=6); t.rohr([tuple(P[i]) for i in range(n)], 1.2, '#FFF6E4', n=16, m=6)
    with Teil('t_tuch', staerke=.5) as t: t.ring(0, 11.6, .6, 6.6, 1.9, '#D8342A', rx=math.pi / 2, n=20, m=7); t.weich([(-5.4, 11.4, -5, 1.8, '#D8342A'), (-8, 10.4, -7, 2.1, '#D8342A', (.9, .6, 1.5)), (-5.6, 9, -8, 2, '#D8342A', (.9, .6, 1.5))], fein=.07, dreiecke=140)
    with Teil('t_stachel', staerke=.4) as t: [t.dreh([(3.6, 0), (3.4, 1.6), (2, 3.4), (1.2, 3.6), (0, 8)], '#C4CDD5', x=s * 8.6, y=11.5, z=-1, rz=s * -.9, n=12, art='metall') for s in (-1, 1)]; [t.rohr([(s * 8.6, 11.5, -1), (0, 9, 8.6)], .9, '#5A3A28', n=3, m=5) for s in (-1, 1)]
    with Teil('t_motte', staerke=.5) as t:   # Platzhalter leib, kopf
        t.weich([(0, 0, 2, 4, W, (1, 1, 1.2)), (0, -.2, -4, 3.3, W, (1, .9, 1.9))], ('leib', lambda P, N: .78 + .22 * np.sin(P[:, 2] * 2.4)), fein=.06, dreiecke=300); t.kugel(0, 1, 8, 3.8, '@kopf', n=14, m=9); t.ring(0, .4, 5, 3.4, 1.5, '#FFF6E4', n=14, m=6)
        for s in (-1, 1): t.kugel(s * 2, 2.6, 10.6, 1.4, '#1E1418', n=9, m=7, art='glanz'); t.kugel(s * 1.6, 3.2, 11.7, .45, W, n=5, m=4); t.rohr([(s * 1.4, 4, 9), (s * 3, 8, 12), (s * 5.5, 9, 14)], .45, '#5A3A20', n=6, m=5); [t.rohr([(s * (1.8 + q * .9), 5.6 + q, 10 + q), (s * (3.6 + q * .9), 5 + q, 11.4 + q)], .25, '#5A3A20', n=2, m=3) for q in (0, 1.4, 2.8)]
    with Teil('t_fluegel', staerke=.3) as t:   # rechter Flügel (x > 0); Platzhalter a (oben), b (unten)
        o = kurve([(1, 1, 0), (8, 11, 0), (17, 12, 0), (19.4, 6, 0), (14, -2, 0), (3, -2, 0)], 20, True)[:, :2].tolist(); u = kurve([(1, 0, 0), (9, -1, 0), (14, -6, 0), (11, -12, 0), (5, -11, 0)], 16, True)[:, :2].tolist()
        t.platte(o, 1, '@a', rx=math.pi / 2, sy=1, y=.4, r=.3, form=lambda P: P * [1, -1, -1] + 0); t.platte(u, 1, '@b', rx=math.pi / 2, y=-.4, r=.3, form=lambda P: P * [1, -1, -1])
        for x, z, r, f in ((11.6, 6, 3, '#C4703A'), (11.6, 6, 1.6, '#3A2414'), (9, -6, 2, '#C4703A')): t.zyl(x, .6 if r != 1.6 else .9, z, r, r, .6, f, n=14)
    with Teil('t_kaefer', ao=.16, staerke=.55) as t:   # Platzhalter panzer
        def farbe(P, N): return np.where(np.abs(P[:, 0]) < .55, .3, .82 + .18 * np.sin(P[:, 0] * 1.5) ** 2)
        t.kugel(0, 6, -2, 10, ('panzer', farbe), n=34, m=16, form=lambda P: np.stack([P[:, 0], np.where(P[:, 1] > 0, P[:, 1] * .78 - .7 * np.exp(-(P[:, 0] / .7) ** 2), P[:, 1] * .36), P[:, 2] * 1.2], 1), art='metall'); t.kugel(0, 6.4, 7.4, 6.8, '@panzer*.7', n=18, m=10, sy=.66, sz=.6, art='metall'); t.kugel(0, 5, 11, 4.9, '#4A2A16', n=16, m=10, art='glanz')
        for s in (-1, 1):
            t.kugel(s * 2.4, 7.4, 13.8, 1.8, W, n=10, m=7, art='glanz'); t.kugel(s * 2.5, 7.6, 15.2, .95, '#1E1418', n=8, m=5, art='glanz'); t.rohr([(s * 1.6, 9, 12), (s * 4, 13, 15), (s * 7, 13, 18)], .5, '#2A1A10', n=6, m=5); t.kugel(s * 7, 13, 18, 1, '#2A1A10', n=6, m=5); t.rohr([(s * 1.6, 3.4, 14.6), (s * 2.6, 3, 17), (s * .8, 3, 18)], .6, '#2A1A10', n=5, m=4)
            for k in range(3): t.rohr([(s * 6, 4, -7 + k * 6), (s * 11.4, 7.4, -8 + k * 7), (s * 14.5, 0, -9 + k * 8), (s * 16, 0, -8 + k * 8)], [1.2, 1, .7, .5], '#2A1A10', n=9, m=5)
            for z in (-7, 1): t.kugel(s * 5.4, 12.4, z, 1.6, '@punkt', n=8, m=5, sy=.4, art='gold')
    with Teil('t_rad', staerke=.5) as t:   # Holzrad r = 6, Achse x
        t.ring(0, 0, 0, 5.2, .9, '#4A2C14', ry=math.pi / 2, n=20, m=6, sz=1); t.zyl(0, 0, 0, 1.7, 1.7, 3.4, '#FFC72C', rz=math.pi / 2, mitte=True, n=10, art='gold'); [t.rohr([(0, math.cos(a) * 5, math.sin(a) * 5), (0, -math.cos(a) * 5, -math.sin(a) * 5)], .6, '#7E4E28', n=2, m=5) for a in np.arange(3) * math.pi / 3]
    with Teil('vorrat', ao=.16, staerke=.7) as t:   # Vorratslager am Ende des Weges, 74 breit
        t.kasten(0, 0, -8, 72, 30, 22, '#8A5030', r=1.6, art='holz'); t.kasten(0, 2, 4, 60, 21, 3, '#2A160A', r=0); t.kasten(0, 0, 8, 66, 3, 14, '#B98450', r=.8, art='holz')
        for s in (-1, 1): t.kasten(s * 34, 0, 8, 7, 32, 7, '#C98A50', r=1.2, art='holz', faser=1)
        t.kasten(0, 24, 9, 76, 7, 7, '#C98A50', r=1.2, art='holz')
        for k in range(6): f = '#FFFBF0' if k % 2 else '#D0453A'; x = -32.5 + k * 13; t.kasten(x, 33, 3, 13.1, 2.4, 36, f, rx=.3, r=0); t.zyl(x, 25.4, 20.6, 6.5, 6.5, 1.6, f, n=12, rx=math.pi / 2)


def alles(): fallen(); tiere()
