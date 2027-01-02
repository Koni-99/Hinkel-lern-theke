# Räume und Hindernisse: Öfen, Regale, Möbel, Marktstand und alles, worüber Teigi springt.
# Nullpunkt meistens unten in der Mitte, vorn = +z
import math
import numpy as np
from werk import *
W = '#FFFFFF'; BACKSTEIN = ('#B5603E', '#A4553A', '#C47250', '#AC5A3C'); CHROM = '#D5DADF'; EISEN = '#3A3F44'


def bretter(t, n, x0, x1, y, h, z, d, farben, hoch=False, r=.8):
    """Bretterwand aus n Brettern nebeneinander"""
    b = (x1 - x0) / n
    for i in range(n): t.kasten(x0 + (i + .5) * b, y, z, b - .5, h, d, farben[i % len(farben)], r=r, art='holz', faser=1)


def mauer(t, x0, x1, y0, y1, z, b=28, h=15.4, frei=None, d=3.4, saat=1):
    z0 = np.random.default_rng(saat); r = 0; y = y0
    while y < y1 - 3:
        k = -1
        while x0 + k * b < x1:
            a = max(x0, x0 + k * b + (r % 2) * b / 2); e = min(x1, x0 + (k + 1) * b + (r % 2) * b / 2); m = (a + e) / 2
            if e - a > 4 and not (frei and frei(a, e, y, y + h)): t.kasten(m, y, z, e - a - 1.2, min(h, y1 - y) - 1.2, d + z0.random() * 1.2, BACKSTEIN[int(z0.random() * 4)], r=.9)
            k += 1
        y += h; r += 1


def oefen():
    with Teil('steinofen', ao=.12, staerke=.7) as t:   # Vorderseite z = 0, Öffnung Mitte (0, 92), Radius 46
        t.kasten(0, 0, -56, 168, 208, 110, '#7E4430', r=3)
        frei = lambda a, e, y, o: min(math.hypot(x, v - 92) for x in np.linspace(a, e, 5) for v in np.linspace(y, o, 4)) < 63
        mauer(t, -84, 84, 2, 206, 0, frei=frei)
        for s in (-1, 1):
            for i in range(14): t.kasten(s * 84, 2 + i * 14.6, -16 - (i % 2) * 8, 3, 13.4, 30, BACKSTEIN[i % 4], r=.8)
        for i in range(22): a = i * math.tau / 22; t.kasten(math.sin(a) * 56, 92 + math.cos(a) * 56, 2, 14.4, 15, 8, BACKSTEIN[(i * 3) % 4] if i else '#D9C7A8', r=1, rz=-a, mitte=True)
        t.dreh([(47, 0), (47, -30), (0, -30)], '#20100A', y=92, z=3, rx=math.pi / 2, n=28); t.ring(0, 92, 5, 48, 3, '#4A4642', n=36, m=8, art='metall'); t.kasten(0, 30, 6, 84, 7, 22, '#B9AD98', r=1.6)
        t.kasten(0, 208, -50, 180, 11, 118, '#C9B79A', r=2.4); t.kasten(0, 219, -60, 72, 232, 62, '#8E4A34', r=2); mauer(t, -36, 36, 221, 448, -29, b=24, h=16)
        t.kasten(0, 2, 4, 176, 10, 12, '#9A8C78', r=2); t.kugel(52, 150, 6, 7.4, '#F4EFE2', n=18, m=8, sz=.45, art='glanz'); t.ring(52, 150, 7, 7.4, 1.3, '#C9A03A', n=20, m=6, art='gold'); t.rohr([(52, 150, 10.4), (55.5, 154.5, 10.4)], .6, '#B4281C', n=2, m=4)
        for i in range(4): t.rohr([(-70 + i * 9, 18, 18 + i), (-70 + i * 9 + 1, 42 + i * 3, 15)], 3.6, '#8A5A30', n=3, m=7)
    with Teil('etagenofen', ao=.14, staerke=.65) as t:   # 150 breit, 250 hoch, drei Kammern, Vorderseite z = 0
        t.kasten(0, 6, -35, 150, 246, 70, '#8C959D', r=4, art='metall'); t.kasten(0, 0, -36, 140, 8, 60, '#2E3236', r=1)
        for e in range(3):
            y = 22 + e * 74; t.platte(rund2d([(-65, 0), (65, 0), (65, 62), (-65, 62)], 7), 6, '#4A5057', y=y, z=2, r=1.4, art='metall'); t.platte(rund2d([(-57, 5), (57, 5), (57, 46), (-57, 46)], 5), 3, '#1E1210', y=y, z=4.4, r=.6); t.rohr([(-50, y + 54, 6), (-50, y + 54, 13), (50, y + 54, 13), (50, y + 54, 6)], 2.3, '#EEF2F5', n=12, m=8, art='metall')
            for k in range(3): t.zyl(69, y + 14 + k * 17, 1, 3, 3, 5, '#2A2E32', rx=math.pi / 2, n=12); t.kasten(69, y + 16 + k * 17, 6.4, 1, 3, 1, '#FF6A3A', r=0)
        t.kasten(0, 246, -34, 156, 9, 76, '#5E666E', r=2, art='metall'); t.zyl(0, 254, -35, 17, 17, 220, '#AEB7BE', n=20, art='metall'); [t.ring(0, 290 + k * 60, -35, 17.6, 1.6, '#7E878E', rx=math.pi / 2, n=22, m=6, art='metall') for k in range(3)]
    # Backofen im Backstuben-Chaos: 110 breit, 118 hoch, Öffnung bleibt frei (dahinter Glut aus dem Spiel). Platzhalter blech
    with Teil('ofen_chaos', ao=.16, staerke=.6) as t:
        w, h = 110, 118; u = [(-55, 0), (55, 0), (55, h), (-55, h)]
        t.kasten(0, 90, -22, w, 28, 44, '@blech', r=3.4, art='metall'); t.kasten(0, 0, -22, w, 37, 44, '@blech', r=3.4, art='metall')
        for s in (-1, 1): t.kasten(s * 49.5, 4, -22, 11, h - 8, 44, '@blech', r=3, art='metall'); t.zyl(s * 45, -5.4, -6, 4.4, 3, 6, '#2A2E34', n=12); t.rohr([(s * 38, 27, 1), (s * 38, 27, 6.6)], 1.6, '#8A949E', n=2, m=7, art='metall'); t.kasten(s * 44, 37, 1, 2.6, 54, 2.8, '#3A424C', r=.8, art='metall')
        t.kasten(0, 36, -44, 102, 56, 3, '#24110A', r=0); t.kasten(0, 36.5, -22, 92, 2, 44, '#3A2014', r=0); t.rohr([(-39, 27, 6.6), (39, 27, 6.6)], 2.7, '#F4F7F9', n=2, m=10, art='metall')
        for k in range(13): t.rohr([(-42 + k * 7, 50, -40), (-42 + k * 7, 50, -2)], .6, '#B4BDC6', n=2, m=4, art='metall')
        for z in (-3, -38): t.rohr([(-45, 50, z), (45, 50, z)], .9, '#B4BDC6', n=2, m=5, art='metall')
        for y in (35.4, 88): t.kasten(0, y, 1, 90, 2.8, 2.8, '#3A424C', r=.8, art='metall')
        t.platte(rund2d([(-48, 0), (48, 0), (48, 15), (-48, 15)], 4), 2.6, '#1E2228', y=98, z=.6, r=.8, art='glanz'); t.platte(rund2d([(-48, 0), (48, 0), (48, 14), (-48, 14)], 4), 2.6, '#1E2228', y=8, z=.6, r=.8, art='glanz')
        for k in range(8): t.kasten(-14 + k * 4, 114, .4, 1.6, 2, 1, '#5A646E', r=0)
        for s in (-1, 1):
            for y in (5, 113): t.kugel(s * 51, y, .2, 1.2, '#8A949E', n=7, m=4, sz=.5, art='metall')


def regale():
    def regal(name, breite, hoch, pf, bo, tief=56, f1='#7A4E2A', f2='#B98450', kreuz=True):
        with Teil(name, ao=.1, staerke=.7) as t:
            for x in pf:
                for z in (-tief / 2 + 4, tief / 2 - 4): t.kasten(x, 0, z, 9, hoch, 7, f1, r=1.2, art='holz')
                for y in bo: t.kasten(x, y - 9, 0, 7, 6, tief - 12, f1, r=.8, art='holz')
            for y in bo:
                for k in range(3): t.kasten(0, y, -tief / 3 + k * tief / 3, breite, 6, tief / 3 - .7, [f2, '#AE7944', '#C28E58'][k], r=.9, art='holz')
                t.kasten(0, y - 3.4, tief / 2 - 1, breite, 4, 2, f1, r=.6, art='holz')
            t.kasten(0, hoch - 1, 0, breite + 8, 7, tief + 6, f1, r=1.8, art='holz')
    regal('regal_gross', 292, 300, (-142, 18, 142), [50 + r * 68 for r in range(4)]); regal('regal_schmal', 150, 330, (-70, 70), [60 + r * 74 for r in range(4)], 54)
    with Teil('regal_laden', ao=.1, staerke=.7) as t:   # Ladenregal, unterstes Brett y = 0, drei Böden im Abstand 62
        for x in (-160, 0, 160): t.kasten(x, -4, -20, 10, 204, 8, '#6E4422', r=1.6, art='holz'); [t.platte([(0, 0), (-42, 0), (-42, -4), (-6, -20), (0, -20)], 5, '#8E5E34', x=x, y=62 * r, z=-16, ry=math.pi / 2, r=.8, art='holz') for r in range(3)]
        for r in range(3): t.kasten(0, r * 62, 0, 330, 7, 52, '#C08A50', r=1.8, art='holz'); t.kasten(0, r * 62 + 7, 24, 330, 3, 2.4, '#D9AE70', r=.8, art='holz')
        t.platte(rund2d([(-172, 198), (172, 198), (172, 210), (90, 214), (0, 228), (-90, 214), (-172, 210)], [2, 2, 2, 30, 30, 30, 2], 4), 54, '#7A4E2A', z=0, r=1.6, art='holz'); t.platte(rund2d([(-150, 202), (150, 202), (150, 206), (-150, 206)], 2), 2, '#D9AE70', z=28, r=.5)
    with Teil('lagerregal', ao=.1, staerke=.6) as t:   # Schwerlast, vier Ebenen im Abstand 92
        for x in (-164, 0, 164):
            for z in (-30, 30):
                t.kasten(x, 0, z, 8, 360, 8, '#2F6AA8', r=1, art='glanz'); t.kasten(x, 0, z, 14, 3, 14, '#24527F', r=.6)
                for k in range(17): t.kasten(x, 12 + k * 21, z + 4.2, 3, 7, .6, '#173A5E', r=0)
            for k in range(4): t.kasten(x, 55 + k * 86, 0, 3, 74, 3, '#3E7ABA', r=.5, rx=.66 * (-1) ** k, mitte=True, art='glanz')
        for r in range(4):
            for z in (-32, 32): t.kasten(0, 8 + r * 92, z, 336, 11, 5, '#FF9A3E', r=1.2, art='glanz')
            for k in range(13): t.kasten(-150 + k * 25, 15 + r * 92, 0, 15, 3, 62, '#C79A62', r=.5, art='holz', faser=2)
    with Teil('kuehlregal', ao=.1, staerke=.5) as t:
        for x in (-150, 0, 150):
            for z in (-28, 28): t.zyl(x, 0, z, 2.8, 2.8, 300, '#C4CFD7', n=10, art='metall')
        for r in range(4):
            y = 36 + r * 78
            for z in (-28, 0, 28): t.rohr([(-152, y, z), (152, y, z)], 1.8, '#D9E2E8', n=2, m=6, art='metall')
            for k in range(25): t.rohr([(-150 + k * 12.5, y + 1.4, -28), (-150 + k * 12.5, y + 1.4, 28)], .8, '#D9E2E8', n=2, m=4, art='metall')
    with Teil('kuehlgeraet', staerke=.55) as t:
        t.kasten(0, 0, 0, 150, 52, 60, '#E4ECF0', r=5, n=2, art='metall'); t.kasten(0, 8, 30, 136, 36, 2, '#4A565E', r=1)
        for s in (-1, 1): t.ring(s * 34, 26, 31, 15, 1.6, '#C4CFD7', n=22, m=6, art='metall'); t.ring(s * 34, 26, 31, 8, 1, '#C4CFD7', n=16, m=5, art='metall'); [t.kugel(s * 34 + math.cos(a) * 7, 26 + math.sin(a) * 7, 30.4, 6, '#9DB0BC', n=8, m=5, sz=.2, sx=.7, rz=a) for a in np.arange(3) * 2.094]
        for k in range(9): x = -64 + k * 16; t.dreh([(0, -10 - (k * 5) % 9), (1.6, -5), (3, 0), (0, .2)], '#DDF3FF', x=x, z=24, n=7, art='glanz')


def moebel():
    with Teil('haengelampe', staerke=.5) as t:   # Schirm unten bei y = 0; Platzhalter schirm
        t.dreh([(23.4, -.6), (24, .4), (20, 9), (12, 17), (6.4, 22), (5.6, 27), (3, 29), (0, 30)], '@schirm', n=26, glatt=60, art='glanz'); t.dreh([(22.6, -.4), (19, 8), (11, 15.6), (0, 20)], '#FFF4D2', n=22, glatt=90); t.zyl(0, 28, 0, .9, .9, 92, '#3A2414', n=6)
    with Teil('fenster_raum', ao=.1, staerke=.55) as t:   # 110 × 130, Glasfläche frei (Aussicht kommt aus dem Spiel), Blick auf z = 0
        for s in (-1, 1): t.kasten(s * 51.5, 0, 0, 8, 130, 9, '#FFFBF0', r=1.6); t.rohr([(s * 50, 122, 9), (s * 44, 90, 11), (s * 51, 58, 9), (s * 53, 26, 9)], lambda u: 7 - 2.4 * math.sin(u * math.pi), '#FFF3DA', n=10, m=8, sz=.7)
        for y in (0, 122): t.kasten(0, y, 0, 110, 8, 9, '#FFFBF0', r=1.6)
        t.kasten(0, 6, 1, 4.6, 118, 6, '#FFFBF0', r=1); t.kasten(0, 72, 1, 96, 4.4, 6, '#FFFBF0', r=1); t.kasten(0, -8, 8, 128, 8, 27, '#C98A52', r=2, art='holz'); t.rohr([(-62, 128, 11), (62, 128, 11)], 1.8, '#8E5A2C', n=2, m=8); [t.kugel(s * 63, 128, 11, 3.4, '#C98A52', n=10, m=7) for s in (-1, 1)]
        def falten(P): return P + np.stack([0 * P[:, 0], 0 * P[:, 0], 2.2 * np.sin(P[:, 0] * .55)], 1)
        o = [(-52 + i * 2.6, y, 0) for y in (106, 128) for i in range(41)]; n = 41; t.dazu(netz(falten(np.array([(x, y + (2.4 * math.sin(i * .9) if y < 110 else 0), 11) for i, (x, y, _) in enumerate(o)])), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), lambda P, N: np.where((np.sin(P[:, 0] * .6) > 0)[:, None], hexf('#FFF6E4'), hexf('#E5735C')), glatt=180)
    with Teil('blumentopf', staerke=.6) as t:   # 24 breit, 34 hoch
        t.dreh([(0, 0), (6.6, 0), (8.6, 11), (10, 11.4), (10, 15), (8.8, 15), (8.4, 13), (0, 12.6)], '#C7603E', n=18); r = np.random.default_rng(6)
        for i in range(13): a, q = i * 2.4, r.uniform(3, 9); t.kugel(math.cos(a) * q, 18 + r.uniform(0, 9), math.sin(a) * q, 5, '#4C9A46' if i % 2 else '#6DB855', n=7, m=5, sz=.45, ry=a, rz=.5)
        for i in range(6): a = i * 1.05 + .3; t.kugel(math.cos(a) * 7.4, 25 + (i % 3) * 3, math.sin(a) * 6 + 3, 2.9, ['#E8402E', '#FFC72C', '#FFFFFF'][i % 3], n=8, m=5, sz=.7)
    with Teil('buchs', staerke=.7) as t:   # Kübelpflanze 44 breit, 78 hoch
        t.dreh([(0, 0), (14, 0), (19, 30), (21, 30.6), (21, 36), (18.6, 36), (18, 32), (0, 31)], '#C7603E', n=22); t.weich([(0, 56, 0, 20, W), (0, 74, 0, 13, W), (9, 48, 6, 13, W), (-10, 48, -4, 13, W)], lambda P, N: misch('#2F7038', '#86CB62', (P[:, 1] - 34) / 54 + rauschen(P / 2.4, 4, 2) * .26), fein=.05, glaetten=1, dreiecke=620, form=lambda P: P + np.stack([rauschen(P / 2.2, s, 2) * 1.5 for s in (1, 2, 3)], 1))
    with Teil('schrank', ao=.16, staerke=.65) as t:   # 96 × 66 + Platte 8, tief 70
        t.kasten(0, 5, 0, 96, 62, 68, '#B98450', r=1.6, art='holz'); t.kasten(0, 0, -2, 88, 6, 60, '#6E4526', r=.6); t.kasten(0, 66, 0, 106, 8, 78, '#E3B47A', r=2.4, art='holz')
        for s in (-1, 1): t.platte(rund2d([(-21, 0), (21, 0), (21, 50), (-21, 50)], 2), 3, '#C99660', x=s * 23.6, y=11, z=35, r=1, art='holz', faser=1); t.platte(rund2d([(-14, 6), (14, 6), (14, 43), (-14, 43)], 3), 2, '#D9AC74', x=s * 23.6, y=11, z=36.4, r=.8, art='holz', faser=1); t.kugel(s * 6, 38, 38.6, 2.7, '#E0B84A', n=12, m=8, art='gold')
    with Teil('theke', ao=.1, staerke=.6) as t:   # 330 breit, 78 hoch, tief 50, darauf Glas bis 120
        t.kasten(0, 0, 0, 330, 70, 46, '#7A4422', r=1.6, art='holz'); t.kasten(0, 0, 2, 334, 8, 48, '#4A2A14', r=1.4); t.kasten(0, 70, 0, 338, 8, 56, '#F5E6C8', r=2.4, art='glanz')
        for k in range(6): t.platte(rund2d([(-23, 0), (23, 0), (23, 46), (-23, 46)], 3), 2.4, '#9A6036', x=-137.5 + k * 55, y=14, z=23.6, r=1, art='holz', faser=1); t.platte(rund2d([(-16, 7), (16, 7), (16, 39), (-16, 39)], 4), 2, '#B5763F', x=-137.5 + k * 55, y=14, z=25, r=.8, art='holz', faser=1)
        t.kasten(0, 118, -4, 328, 5, 48, '#D9B070', r=1.6, art='gold')
        for x in (-161, 0, 161): t.kasten(x, 78, 17, 4, 40, 4, '#D9B070', r=.8, art='gold')
        t.kasten(0, 78, 19, 320, 41, 1, '#DDF1F8', r=0, art='glas'); t.kasten(0, 78, -20, 322, 41, 2, '#FFF6E0', r=0)
    with Teil('tisch', ao=.14, staerke=.6) as t:   # 212 × 59
        t.kasten(0, 50, 0, 212, 9, 68, '#E3B47A', r=2, art='holz'); t.kasten(0, 40, 0, 190, 11, 54, '#A9713C', r=1, art='holz')
        for a in (-1, 1):
            for s in (-1, 1): t.dreh([(3.4, 0), (4.6, 3), (3.2, 7), (5.8, 24), (4, 34), (6, 38), (6, 42), (0, 42)], '#8E5E34', x=a * 90, z=s * 24, n=12, glatt=50)
    with Teil('bank', ao=.2, staerke=.6) as t:
        for s in (-1, 1): t.rohr([(s * 30, 0, 12), (s * 30, 22, 10), (s * 30, 25, -6), (s * 30, 58, -14)], 2.3, '#2F3438', n=14, m=7); t.rohr([(s * 30, 0, -12), (s * 30, 24, -5)], 2.3, '#2F3438', n=5, m=7); t.rohr([(s * 30, 24, 10), (s * 30, 40, 10), (s * 30, 41, -8)], 1.9, '#2F3438', n=10, m=6)
        for k in range(4): t.kasten(0, 25.4, 9 - k * 5.4, 82, 3, 4.8, ['#B98450', '#C6935C'][k % 2], r=.9, art='holz')
        for k in range(3): t.kasten(0, 35 + k * 8, -7.4 - k * 2, 82, 6.4, 2.6, ['#C6935C', '#B98450'][k % 2], r=.9, rx=-.24, art='holz')
    with Teil('stehtisch', staerke=.6) as t:
        t.zyl(0, 34, 0, 31, 30, 4, '#B97C42', r=1, n=26, art='holz'); t.dreh([(13, 0), (12, 2), (4, 5), (2.8, 10), (2.8, 30), (9, 34)], EISEN, n=16, glatt=50)
        for s in (-1, 1): t.kasten(s * 44, 17, 0, 23, 4, 23, '#A66E3A', r=1.4, art='holz'); [t.kasten(s * 44 + a * 8.4, 0, b * 8.4, 3.4, 18, 3.4, '#7E4E28', r=.6, art='holz') for a in (-1, 1) for b in (-1, 1)]; t.platte(rund2d([(-11, 0), (11, 0), (10, 24), (-10, 24)], 5), 3, '#A66E3A', x=s * 54.6, y=20, ry=math.pi / 2, rz=0, r=1, art='holz')
    with Teil('marktstand', ao=.1, staerke=.6) as t:   # 160 breit, Tisch 61 hoch, Dach vorn bei y = 170; Platzhalter tuch
        for k in range(7): t.kasten(-66 + k * 22, 4, 31, 20.6, 48, 3, ['#C98A50', '#B97C42', '#D0965E'][k % 3], r=.8, art='holz', faser=1)
        t.kasten(0, 52, 2, 162, 8, 74, '#D7A266', r=1.8, art='holz'); t.kasten(0, 4, 0, 150, 48, 56, '#8E5E34', r=0)
        for s in (-1, 1):
            for z, h in ((-30, 196), (36, 176)): t.kasten(s * 74, 0, z, 6, h, 6, '#8E5A2C', r=1, art='holz')
        for k in range(8):
            f = '@tuch' if k % 2 else '#FFFDF6'; x = -77 + k * 22; t.platte([(-54, 15), (54, -13), (54, -16), (-54, 12)], 22.1, f, x=x, y=184, z=4, ry=-math.pi / 2, r=0); t.platte([(-11, 0)] + [(11 * math.cos(a), -11 * abs(math.sin(a)) - 5) for a in np.linspace(math.pi, 0, 7)] + [(11, 0)], 2, f, x=x, y=171.4, z=57.6, r=0)
        for k in range(8): t.kasten(-77 + k * 22, 53, 39.6, 22, 7, 1, '#FFF6E0' if k % 2 else '@tuch', r=0)
    with Teil('silo', ao=.14, staerke=.55) as t:
        t.dreh([(16, 34), (18, 34), (74, 90), (75, 92), (75, 336), (70, 346), (20, 362), (0, 364)], '#D2DBE1', n=34, glatt=40, art='metall'); t.zyl(0, 24, 0, 14, 12, 12, '#7E8B94', n=18, art='metall')
        for k in range(5): t.ring(0, 94 + k * 58, 0, 75.4, 2.4, '#96A3AD', rx=math.pi / 2, n=34, m=6, art='metall')
        for a in range(4): x, z = math.cos(a * 1.571 + .785) * 70, math.sin(a * 1.571 + .785) * 50; t.zyl(x, 0, z, 4.4, 4.4, 130, '#59646C', n=10); t.zyl(x, 0, z, 9, 9, 3, '#59646C', n=12)
        for s in (-1, 1): t.rohr([(58 + s * 6, 92, 50), (58 + s * 6, 340, 50)], 1.3, '#59646C', n=2, m=5)
        for k in range(15): t.rohr([(52, 100 + k * 16, 50), (64, 100 + k * 16, 50)], .9, '#59646C', n=2, m=4)
    with Teil('palette', staerke=.65) as t:   # 130 × 14 × 90
        for k in range(6): t.kasten(0, 11, -37.5 + k * 15, 130, 3, 12.6, ['#C79A62', '#B98A52'][k % 2], r=.5, art='holz')
        for x in (-58, 0, 58): t.kasten(x, 3, 0, 12, 8, 88, '#A9784A', r=.5, art='holz'); t.kasten(x, 0, 0, 12, 3, 88, '#B98A52', r=.4, art='holz')
    with Teil('tanne', ao=.14, staerke=.75) as t:   # 198 hoch, geschmückt
        t.zyl(0, 0, 0, 6.6, 8.6, 30, '#5A3A1E', n=10)
        for k in range(6):
            r0 = 56 - k * 8.4; y = 20 + k * 27; n = 22; prof = [(0, y + 46)]; P = [(0, y + 50, 0)]; F = []
            for q, (rr, yy) in enumerate(((.38, 30), (1, 4), (.3, 9))):
                for i in range(n): f = rr * r0 * (1 + (.14 if i % 2 else -.06) * (q == 1)); P.append((math.sin(i * math.tau / n) * f, y + yy - (4 if i % 2 and q == 1 else 0), math.cos(i * math.tau / n) * f))
            F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + q * n + i, 1 + (q + 1) * n + i, 1 + (q + 1) * n + (i + 1) % n, 1 + q * n + (i + 1) % n) for q in range(2) for i in range(n)]
            t.dazu(netz(P, F), lambda P, N: misch('#1F5A38', '#4C9A5E', (P[:, 1] - P[:, 1].min()) / 50 + .15), glatt=60)
            for i in range(5): a = i * 1.257 + k * .7; t.kugel(math.cos(a) * r0 * .94, y + 2, math.sin(a) * r0 * .94, 4.4, ['#FFD84A', '#E8402E', '#8CC8F0'][(i + k) % 3], n=10, m=7, art='glanz')
        t.platte([(math.sin(i * math.pi / 5) * (11 if i % 2 == 0 else 4.6), math.cos(i * math.pi / 5) * (11 if i % 2 == 0 else 4.6)) for i in range(10)], 4, '#FFD95A', y=204, r=1, art='gold')
    with Teil('weihnachtsbude', ao=.1, staerke=.65) as t:   # 178 breit; Platzhalter dach
        bretter(t, 12, -85, 85, 2, 176, -34, 5, ['#7E5228', '#6E4522', '#8A5A2E']); bretter(t, 12, -84, 84, 2, 58, 30, 4, ['#A06A34', '#8E5A2C', '#B0783E']); t.kasten(0, 2, 0, 166, 56, 58, '#5A381C', r=0); t.kasten(0, 60, 4, 180, 7, 74, '#D7A266', r=1.8, art='holz')
        for s in (-1, 1): t.kasten(s * 82, 0, 32, 7, 176, 7, '#6A4220', r=1, art='holz')
        for z in (-50, -28, -6, 16, 38): t.kasten(0, 198 - (z + 50) * .2, z, 194, 4, 23, '@dach', r=1, rx=.2)
        t.weich([(-90 + i * 15, 204 - (i % 2), -4 + (i % 3) * 6, 12, W, (1, .45, 3.4)) for i in range(13)], '#F6FAFF', fein=.022, dreiecke=700)
        for i in range(13): t.dreh([(0, -8 - (i * 5) % 7), (1.2, -4), (2.6, 2), (0, 3)], '#EAF6FF', x=-88 + i * 14.6, y=180, z=51, n=6, art='glanz')
        t.rohr([(-90, 172, 50), (-45, 164, 52), (0, 172, 50), (45, 164, 52), (90, 172, 50)], 3.4, '#2F7A42', n=26, m=6)
        for i in range(11): t.kugel(-82 + i * 16.4, 165 + 4 * abs(math.cos(i * .57)), 54, 4, ['#FFE07A', '#FF8A6E', '#9CF08A'][i % 3], n=9, m=6, art='glut')
    with Teil('rheinschiff', ao=.14, staerke=.55) as t:   # 200 breit
        t.loft([(-100, 9, 0, 22, .6), (-92, 18, -5, 20, .5), (-60, 22, -7, 17, .4), (70, 22, -7, 17, .4), (90, 16, -5, 21, .5), (102, 4, 2, 27, .8)], '#8A3226', n=20, m=12, ry=math.pi / 2, art='glanz'); t.loft([(-99, 9.6, 17, 23, .6), (-60, 22.8, 13.6, 17.6, .4), (70, 22.8, 13.6, 17.6, .4), (90, 16.8, 17, 21.6, .5)], '#FFF6E0', n=16, m=8, ry=math.pi / 2)
        t.kasten(-72, 17, 0, 34, 18, 30, '#FFFDF6', r=1.6); t.kasten(-72, 35, 0, 28, 13, 24, '#22384A', r=1.4, art='glanz'); t.kasten(-72, 48, 0, 33, 3, 29, '#D0342A', r=1); t.zyl(-62, 51, 0, 3, 3.4, 11, '#D0342A', n=10)
        for k in range(4):
            x = -36 + k * 29; f = ['#E0A526', '#3E6FB5', '#D0453A', '#3F8F4E'][k]; t.kasten(x, 14, 0, 27, 17, 30, f, r=.8)
            for q in range(6): t.kasten(x - 10 + q * 4, 15.6, 15.2, 1.4, 14, .8, f, r=0)
        t.rohr([(92, 20, 0), (92, 40, 0)], .7, '#FFFDF6', n=2, m=4); t.platte([(0, 0), (14, 0), (14, 9), (0, 9)], .8, '#FFC72C', x=78, y=30, r=0)
    with Teil('moewe', staerke=.35) as t:   # schaut nach -x
        t.weich([(0, 0, 0, 7, W, (1.9, .85, .9)), (-12, 4, 0, 5, W), (13, 1, 0, 3, W, (1.8, .5, 1.2))], '#FFFFFF', fein=.045, dreiecke=300); t.dreh([(2, 0), (1.2, 5), (0, 8)], '#F0A020', x=-16, y=3.4, rz=math.pi / 2, n=8)
        for s in (-1, 1): t.kugel(-14, 5.4, s * 3.8, 1, '#2B170A', n=6, m=5); t.platte(kurve([(-6, 0, 0), (-4, 14, 0), (2, 27, 0), (8, 30, 0), (7, 14, 0), (6, 0, 0)], 16, True)[:, :2].tolist(), 1.4, lambda P, N: misch('#C3D0DA', '#4A545E', stufe(18, 28, P[:, 1])), x=2, y=3, z=s * 3, rx=s * (math.pi / 2 - .45), r=.4)
    with Teil('busch', staerke=.7) as t:   # Busch ohne Topf, 40 breit, 30 hoch
        t.weich([(0, 13, 0, 13, W), (-11, 9, 3, 10, W), (11, 9, -2, 10, W), (2, 11, 8, 10, W), (4, 20, -3, 9, W)], lambda P, N: misch('#2F7038', '#86CB62', P[:, 1] / 30 + rauschen(P / 2, 4, 2) * .25), fein=.05, glaetten=1, dreiecke=420, form=lambda P: P * [1, 1, 1] + np.stack([rauschen(P / 1.8, s, 2) * 1.2 for s in (1, 2, 3)], 1))
    with Teil('busch_blumen', staerke=.3) as t:
        for i in range(13): a = i * 2.4; q = 5 + (i % 5) * 3; t.kugel(math.cos(a) * q, 25 - q * .55, math.sin(a) * q * .8 + 4, 2.7, ['#FFE05A', '#F7A8B8', '#FFFFFF'][i % 3], n=8, m=5)
    with Teil('stehlampe', staerke=.5) as t: t.dreh([(8, 0), (8, 3), (4, 6), (2, 9), (2, 27), (7, 28), (7.6, 30), (0, 30)], '#3D4052', n=14, glatt=45); t.dreh([(5.4, 30), (7.6, 35), (6.6, 42), (0, 43)], '#FFE9A8', n=12, art='glut'); t.dreh([(9, 42), (6, 46), (1.6, 49), (0, 52)], '#3D4052', n=12); [t.rohr([(math.cos(a) * 6, 30, math.sin(a) * 6), (math.cos(a) * 8.4, 36, math.sin(a) * 8.4), (math.cos(a) * 7.6, 42, math.sin(a) * 7.6)], .5, '#3D4052', n=4, m=4) for a in np.arange(4) * 1.571 + .785]
    with Teil('tafel', staerke=.5) as t:   # Schild mit Holzrahmen, 100 × 60, Mitte im Nullpunkt
        t.platte(rund2d([(-50, -30), (50, -30), (50, 30), (-50, 30)], 5), 7, '#7C5128', r=2, n=2, art='holz')


def hindernisse():
    """Breite 60, Höhe 60 (das Spiel streckt sie auf die richtige Größe), Mitte unten"""
    def geflecht(t, x0, y0, ru, ro, h, tief=.8, reihen=6, n=18, z=0):
        for r in range(reihen):
            q = ru + (ro - ru) * (r + .5) / reihen; t.rohr([(x0 + q * (1 + (.035 if (i + r) % 2 else -.035)) * math.cos(i * math.tau / n), y0 + (r + .5) * h / reihen, z + q * tief * (1 + (.035 if (i + r) % 2 else -.035)) * math.sin(i * math.tau / n)) for i in range(n)], h / reihen * .56, ['#D9A860', '#B97C3E'][r % 2], n=n, m=5, zu=True)
        t.ring(x0, y0 + h, z, ro * 1.03, h / reihen * .62, '#9A6430', rx=math.pi / 2, sy=tief, n=26, m=6)
    with Teil('h_korb', staerke=.65) as t: geflecht(t, 0, 1, 22, 28.5, 33); t.zyl(0, 2, 0, 26, 21, 26, '#6E4526', n=18, sz=.8); [t.rohr([(s * 28, 30, -6), (s * 33, 38, 0), (s * 28, 30, 6)], 1.9, '#9A6430', n=8, m=6) for s in (-1, 1)]
    with Teil('h_kundenkorb', staerke=.6) as t:
        t.loft([(0, 23, -14, 14, .3), (34, 27, -17, 17, .3)], '#C22C22', n=24, rx=-math.pi / 2, art='glanz'); t.kasten(0, 3, 0, 48, 30, 28, '#5E120C', r=0); t.kasten(0, 32, 0, 60, 5, 39, '#E8584A', r=1.8, art='glanz')
        for k in range(6): t.platte(rund2d([(-2, 0), (2, 0), (2, 19), (-2, 19)], 1.9), 1, '#7A1810', x=-19 + k * 7.6, y=8, z=16.6, rx=.1, r=0)
        t.rohr([(-29, 34, 0), (-26, 52, 4), (0, 59, 6), (26, 52, 4), (29, 34, 0)], 1.9, '#3A3F44', n=18, m=7); t.rohr([(-10, 57.6, 6), (10, 57.6, 6)], 3, '#1E1B19', n=2, m=8)
    with Teil('h_wagen', ao=.15, staerke=.55) as t:   # Stikkenwagen
        for s in (-1, 1):
            for z in (-20, 20): t.zyl(s * 27, 7, z, 1.7, 1.7, 52, '#C3CBD2', n=8, art='metall'); t.zyl(s * 27, 4, z, 4, 4, 3, '#2A2724', n=12, rx=math.pi / 2, mitte=True)
            t.rohr([(s * 27, 58, -20), (s * 27, 60, 0), (s * 27, 58, 20)], 1.7, '#C3CBD2', n=6, m=6, art='metall')
        for r in range(3): y = 12 + r * 17.4; t.kasten(0, y, 0, 56, 1.4, 44, '#DDE3E8', r=.4, art='metall'); t.kasten(0, y, 22, 56, 3, 1.2, '#EEF2F5', r=.4, art='metall')
    with Teil('h_aufsteller', staerke=.5) as t:
        for s in (-1, 1): t.platte(rund2d([(-29, 0), (29, 0), (29, 56), (16, 60), (-16, 60), (-29, 56)], [1, 1, 4, 10, 10, 4]), 3.4, '#7C5128', z=s * 13.4, rx=s * -.2, r=1, art='holz', faser=1)
        t.platte(rund2d([(-24, 6), (24, 6), (24, 52), (-24, 52)], 2), 1.4, '#2C3833', z=16, rx=-.2, r=.4)
    with Teil('h_kuebel', staerke=.65) as t:
        bretter_ = 12; [t.kasten(math.sin(a) * 22, 0, math.cos(a) * 18, 12.4, 28, 2.6, ['#B97C42', '#A9713C', '#C98A50'][i % 3], r=.6, ry=a, art='holz', faser=1) for i, a in enumerate(np.arange(bretter_) * math.tau / bretter_)]; [t.ring(0, y, 0, 23.6, 1, '#4A4440', rx=math.pi / 2, sy=.84, n=24, m=5, art='metall') for y in (7, 21)]; t.zyl(0, 2, 0, 20, 20, 24, '#4A2C18', n=14, sz=.8)
        t.weich([(0, 38, 0, 14, W), (-12, 34, 3, 11, W), (12, 34, -2, 11, W), (4, 46, 0, 9, W)], lambda P, N: misch('#2F7038', '#86CB62', (P[:, 1] - 24) / 32 + rauschen(P / 2, 4, 2) * .25), fein=.05, glaetten=1, dreiecke=520, form=lambda P: P + np.stack([rauschen(P / 1.8, s, 2) * 1.2 for s in (1, 2, 3)], 1))
        for i in range(12): a = i * 2.4; q = 8 + (i % 4) * 4; x, z = math.cos(a) * q, abs(math.sin(a)) * q * .7 + 6; t.kugel(x, 36 + (i % 5) * 3.6, z, 3.4, ['#FFC72C', '#E8402E', '#FFFDF6', '#F08AB4'][i % 4], n=8, m=5, sz=.7); t.kugel(x, 36 + (i % 5) * 3.6, z + 2, 1.2, '#E09A00', n=5, m=4)
    with Teil('h_rad', staerke=.5) as t:   # Fahrrad 60 × 60
        r = 20.4
        for x in (-38, 38):
            t.ring(x, r + 1, 0, r, 1.7, '#2A2724', n=30, m=6); t.ring(x, r + 1, 0, r - 2, .7, CHROM, n=26, m=5, art='metall'); t.zyl(x, r + 1, 0, 2.4, 2.4, 5, CHROM, n=10, rx=math.pi / 2, mitte=True, art='metall')
            for k in range(6): a = k * math.pi / 6; t.rohr([(x + math.cos(a) * r, r + 1 + math.sin(a) * r, 0), (x - math.cos(a) * r, r + 1 - math.sin(a) * r, 0)], .32, '#C3CBD2', n=2, m=3, art='metall')
            t.rohr([(x + math.cos(a) * (r + 3.4), r + 1 + math.sin(a) * (r + 3.4), 0) for a in np.linspace(.3, 2.84, 9)], 1.4, '#D0342A', n=14, m=6, sz=2, art='glanz')
        rot = '#D0342A'; S, L, T, H = (-14, 46), (24, 50), (-4, 19), (-38, 21.4)
        for a, b in ((S, L), (S, T), (L, T), (H, S), (H, T)): t.rohr([(*a, 0), (*b, 0)], 1.7, rot, n=2, m=7, art='glanz')
        t.rohr([(23, 56, 0), (26, 44, 0), (38, 21.4, 0)], 1.6, rot, n=8, m=7, art='glanz'); t.rohr([(-14, 46, 0), (-16, 53, 0)], 1.2, CHROM, n=2, m=6, art='metall'); t.weich([(-20, 55, 0, 4.4, '#5A3418', (1.3, .6, 1.3)), (-11, 55, 0, 2.6, '#5A3418', (2, .7, .9))], fein=.08, dreiecke=120); t.rohr([(18, 60, -15), (23, 59, -8), (23, 57, 0), (23, 59, 8), (18, 60, 15)], 1.1, CHROM, n=12, m=6, art='metall'); [t.rohr([(13, 60, s * 15), (19, 60, s * 15)], 1.8, '#3A2414', n=2, m=6) for s in (-1, 1)]
        t.ring(-4, 19, 2, 5, .8, '#8A9096', n=16, m=5, art='metall'); t.rohr([(-4, 19, 3), (0, 12, 4)], .9, '#8A9096', n=2, m=5); t.kasten(1, 10.6, 6, 5, 1.6, 5, '#2A2724', r=.4)
        geflecht(t, 42, 42, 8, 11, 15, 1, 4, 12)
    with Teil('h_kuerbis', staerke=.7) as t:
        def form(P): a = np.arctan2(P[:, 0], P[:, 2]); q = 1 - .13 * np.abs(np.cos(a * 4.5)) ** 3; d = np.exp(-(P[:, 0] ** 2 + P[:, 2] ** 2) / 90); return np.stack([P[:, 0] * q, P[:, 1] - d * np.sign(P[:, 1]) * 6, P[:, 2] * q], 1)
        t.kugel(0, 23.5, 0, 29.6, lambda P, N: misch('#C9560E', '#FF9A34', np.abs(np.cos(np.arctan2(P[:, 0], P[:, 2]) * 4.5)) ** .6 * -.5 + .8 + P[:, 1] / 90), n=54, m=16, form=lambda P: form(P * [1, .78, 1]), art='glanz'); t.rohr([(0, 38, 0), (1, 47, 0), (-4, 56, 1), (-9, 58, 2)], [5, 3, 2.6, 3.2], '#5E7A34', n=10, m=7); t.rohr([(2, 42, 2), (12, 47, 5), (16, 42, 9), (12, 40, 12)], .8, '#5E8A3A', n=14, m=5)
    with Teil('h_marktkarre', staerke=.6) as t:
        for s in (-1, 1): bretter(t, 5, -27, 27, 17, 17, s * 19, 2.4, ['#C98A50', '#B97C42', '#D0965E']); t.kasten(s * 27, 16, 0, 2.6, 19, 40, '#A9713C', r=.6, art='holz'); t.rohr([(-26, 16, s * 15), (26, 16, s * 15), (38, 23, s * 15)], 1.8, '#8E5A2C', n=10, m=6); t.kasten(20, 0, s * 15, 4, 17, 4, '#8E5A2C', r=.7, art='holz')
        t.kasten(0, 16, 0, 52, 12, 36, '#6E4526', r=0)
        for z in (-24, 24):
            t.ring(-12, 13, z, 12, 1.9, '#5A3418', n=24, m=6); t.zyl(-12, 13, z, 3, 3, 4, '#8E5A2C', n=10, rx=math.pi / 2, mitte=True)
            for k in range(4): a = k * math.pi / 4; t.rohr([(-12 + math.cos(a) * 12, 13 + math.sin(a) * 12, z), (-12 - math.cos(a) * 12, 13 - math.sin(a) * 12, z)], .9, '#8E5A2C', n=2, m=4)
        r = np.random.default_rng(3)
        for i in range(20): t.kugel(-22 + (i % 5) * 11 + r.uniform(-1, 1), 34 + (5.6 if i > 14 else 0), -13 + (i // 5 % 3) * 12, 6.6, ['#E8602A', '#7FB83E', '#D8392C', '#FFB02E'][(i * 3) % 4], n=10, m=7, art='glanz')
    with Teil('h_apfel', staerke=.4) as t:   # einzelner Apfel, r = 7.6; Platzhalter apfel
        t.kugel(0, 0, 0, 7.6, ('apfel', lambda P, N: .84 + .16 * np.clip(P[:, 1] / 7 + .5, 0, 1)), n=14, m=9, art='glanz', form=lambda P: P * np.stack([1 + P[:, 1] * .012, 1 - .3 * np.exp(-(P[:, 0] ** 2 + P[:, 2] ** 2) / 7) * (P[:, 1] > 0), 1 + P[:, 1] * .012], 1)); t.rohr([(0, 4.6, 0), (.8, 9.4, 0)], .55, '#5A3A1E', n=2, m=4); t.kugel(2.6, 8.4, 0, 2.4, '#5E9A3A', n=6, m=4, sy=.25, rz=.5)
    with Teil('h_eimer', staerke=.55) as t:
        t.dreh([(0, 0), (22, 0), (23, 1), (27.6, 47), (29, 47.4), (29, 50), (27, 50), (26, 46), (0, 45)], lambda P, N: np.where((P[:, 1] > 44)[:, None] & (np.hypot(P[:, 0], P[:, 2]) < 26.4)[:, None], hexf('#EAF6FB'), hexf('#4F98D2')), n=26, art='glanz'); t.ring(0, 34, 0, 26.6, .9, '#3A7FB8', rx=math.pi / 2, n=26, m=5)
        for i in range(12): a = i * 2.4; t.kugel(math.cos(a) * (5 + i * 1.4), 46.6, math.sin(a) * (5 + i * 1.4), 5.4 - (i % 3), '#FFFFFF', n=9, m=6, art='glanz')
        t.rohr([(-28, 46, 0), (-22, 58, 8), (0, 61, 12), (22, 58, 8), (28, 46, 0)], 1, CHROM, n=16, m=6, art='metall'); t.rohr([(-8, 60.6, 11.6), (8, 60.6, 11.6)], 2.4, '#FFF3DA', n=2, m=8); t.weich([(20, 44, 16, 8, '#FFC72C', (1.2, .7, .9))], fein=.1, dreiecke=100)
    with Teil('h_sackkarre', staerke=.55) as t:   # ohne Säcke
        for z in (-11, 11): t.rohr([(12, 4, z), (17, 30, z), (22, 54, z), (28, 59, z)], 1.7, '#D0342A', n=10, m=7, art='glanz')
        for y, x in ((16, 14.6), (30, 17), (44, 20)): t.rohr([(x, y, -11), (x, y, 11)], 1.4, '#D0342A', n=2, m=6, art='glanz')
        t.rohr([(28, 59, -11), (30, 60, 0), (28, 59, 11)], 1.9, '#2A2724', n=6, m=7); t.kasten(-7, 2, 0, 40, 2.4, 28, '#8D99A3', r=.6, art='metall')
        for z in (-17, 17): t.ring(18, 8, z, 6, 2.4, '#2A2724', n=18, m=7); t.zyl(18, 8, z, 4.4, 4.4, 3, '#FFC72C', n=12, rx=math.pi / 2, mitte=True)
        t.rohr([(18, 8, -17), (18, 8, 17)], 1.3, '#8D99A3', n=2, m=6, art='metall')
    with Teil('h_geschenk', staerke=.55) as t:   # Platzhalter papier
        t.kasten(0, 0, 0, 56, 38, 50, '@papier', r=1.6, art='glanz'); t.kasten(0, 37, 0, 60, 12, 54, '@papier*.9', r=1.8, art='glanz'); t.kasten(0, -.2, 0, 9, 50, 56, '#FFD84A', r=.8, art='glanz'); t.kasten(0, -.2, 0, 62, 50, 9, '#FFD84A', r=.8, art='glanz')
        for s in (-1, 1): t.rohr([(0, 50, 0), (s * 11, 60, 0), (s * 21, 55, 0), (s * 11, 50, 0), (0, 50, 0)], [2, 3.4, 3.4, 3.4, 2], '#FFE27A', n=14, m=8, sz=1.5, art='glanz'); t.platte([(0, 0), (s * 15, -5), (s * 18, 1), (s * 13, 3)], 3, '#FFD84A', y=51, z=6, ry=s * .2, r=.5, art='glanz')
        t.kugel(0, 52, 0, 4, '#FFD84A', n=10, m=7, art='glanz')
    with Teil('h_schneeball', staerke=.3) as t: t.kugel(0, 30, 0, 30, lambda P, N: misch('#D6E4F6', '#FFFFFF', .5 + P[:, 1] / 50 + rauschen(P / 6, 3) * .2), n=26, m=16, form=lambda P: P * (1 + .025 * rauschen(P / 7, 5))[:, None])
    with Teil('h_schneemann', staerke=.45) as t:
        t.weich([(0, 15, 0, 17.4, W, (1, .92, 1)), (0, 35, 0, 12.4, W), (0, 50, 0, 8.8, W)], lambda P, N: misch('#CFDFF4', '#FFFFFF', .55 + N[:, 1] * .4), fein=.04, glaetten=2, dreiecke=800)
        for s in (-1, 1): t.kugel(s * 3, 52, 8, 1.2, '#2B170A', n=8, m=5); t.rohr([(s * 11, 36, 0), (s * 22, 42, 3), (s * 28, 47, 2)], [1.1, .9, .6], '#6A4426', n=8, m=5); t.rohr([(s * 22, 42, 3), (s * 27, 41, 5)], .6, '#6A4426', n=2, m=4)
        for y in (30, 36): t.kugel(0, y, 12, 1.5, '#2B170A', n=8, m=5)
        t.dreh([(1.9, 0), (1.1, 6), (0, 12)], '#F08A2E', y=49, z=7.6, rx=math.pi / 2, n=8); t.ring(0, 43, 0, 8.6, 2.5, '#C2362B', rx=math.pi / 2, n=22, m=7); t.platte(rund2d([(-3, 0), (3, 0), (3.6, -17), (-3.6, -17)], 1), 2, '#C2362B', x=6, y=43, z=9, rz=.16, r=.6); t.zyl(0, 56, 0, 12, 12, 1.8, '#33323A', r=.6, n=20); t.zyl(0, 57.6, 0, 7.6, 7.2, 11, '#33323A', r=.8, n=18); t.zyl(0, 58, 0, 7.7, 7.6, 2.8, '#C2362B', n=18)
    with Teil('h_wecker', staerke=.5) as t:
        t.zyl(0, 31, 0, 24, 24, 20, '#E0609A', rx=math.pi / 2, mitte=True, r=3, n=32, art='glanz'); t.ring(0, 31, 10, 21, 2, '#FFC72C', n=32, m=7, art='gold'); t.zyl(0, 31, 10, 20, 20, 1.4, '#FFFDF6', rx=math.pi / 2, n=30)
        for k in range(12): a = k * math.pi / 6; t.kasten(math.sin(a) * 16.6, 31 + math.cos(a) * 16.6, 11.8, 1.8 if k % 3 == 0 else 1, 4 if k % 3 == 0 else 2.6, .7, '#2B170A', rz=-a, mitte=True, r=0)
        t.platte([(-1.3, -3), (1.3, -3), (.8, 11), (-.8, 11)], 1, '#2B170A', y=31, z=12.6, rz=.9, r=0); t.platte([(-1.1, -3), (1.1, -3), (.6, 15), (-.6, 15)], 1, '#2B170A', y=31, z=13.2, rz=-.5, r=0); t.kugel(0, 31, 13.4, 1.8, '#E8402E', n=10, m=6)
        for s in (-1, 1): t.dreh([(8.4, 0), (8, 4), (5, 7.4), (0, 9)], '#FFC72C', x=s * 13, y=50, rz=s * -.5, n=18, glatt=90, art='gold'); t.dreh([(0, 0), (2.4, 1), (3.2, 9), (0, 12)], '#C98A00', x=s * 17, y=-.6, rz=s * .5, n=10)
        t.rohr([(-9, 56, 0), (0, 64, 0), (9, 56, 0)], 1.6, '#C98A00', n=10, m=6)
    with Teil('h_rolle', staerke=.5) as t: t.kugel(0, 0, 0, 1, W, n=4, m=3)   # Platzhalter


def chaos():
    """Kunden (Nullpunkt = Hals, Kopfmitte y = 0 im eigenen Teil) und Sachen im Laden"""
    with Teil('k_koerper', ao=.15, staerke=.6) as t:
        t.weich([(0, -24, 0, 21, W, (1.06, .74, .66)), (0, -40, 0, 22, W, (1, 1.2, .68)), (0, -62, 0, 23, W, (1, 1, .68))], '@hemd', fein=.045, dreiecke=620); t.zyl(0, -11, 0, 6.6, 7.4, 15, '@haut', n=14); t.rohr([(math.sin(a) * 9.6, -7.6 - 2.6 * math.cos(a), math.cos(a) * 9) for a in np.arange(10) * math.tau / 10], 2.7, '@kragen', n=20, m=7, zu=True)
        for s in (-1, 1): t.rohr([(s * 20, -18, 0), (s * 29, -32, 3), (s * 28, -47, 11), (s * 22, -52, 15)], [7.8, 7.2, 6.4, 5.8], '@hemd', n=14, m=10); t.rohr([(s * 24.4, -50, 13.4), (s * 21, -52.6, 15.8)], 6.4, '@kragen', n=3, m=9); t.weich([(s * 18.4, -53.4, 17, 5.2, W, (1.1, .9, .9)), (s * 15, -50.4, 19, 2.2, W, (1, 1.3, 1))], '@haut', fein=.08, dreiecke=150)
        t.platte([(-1.6, -16), (1.6, -16), (1.6, -66), (-1.6, -66)], 1.4, '@kragen', z=15.2, r=0)
        for i in range(4): t.kugel(0, -21 - i * 11, 16.2, 1.8, '#FFF6E4', n=8, m=5, sz=.5)
    with Teil('k_kopf', ao=.1, staerke=.4) as t:
        t.kugel(0, 0, 0, 18.5, '@haut', n=30, m=20, form=lambda P: P * np.stack([1 + .05 * np.exp(-((P[:, 1] + 7) / 7) ** 2), 1 + 0 * P[:, 1], 1 + 0 * P[:, 1]], 1)); t.weich([(0, -3, 18.6, 2.9, W, (1.1, 1, 1))], '@haut', fein=.1, dreiecke=110)
        for s in (-1, 1): t.ring(s * 18.4, -1.6, -.4, 3.3, 1.5, '@haut', ry=s * 1.2, n=14, m=6, sy=1.2); t.kugel(s * 18, -1.6, -.6, 3, '@haut*.84', n=10, m=6, sx=.5); t.kugel(s * 11.4, -6.4, 13.6, 3.9, '@wange', n=12, m=6, sz=.34, sy=.8, ry=s * .68)
    def haar(name, K, drei=620, fein=.045, staerke=.45):
        with Teil(name, ao=.1, staerke=staerke) as t: t.weich(K, ('haar', lambda P, N: .8 + .2 * np.sin(np.arctan2(P[:, 0], P[:, 2] + 6) * 15 + P[:, 1] * .25)), fein=fein, glaetten=3, dreiecke=drei)
    kappe = [(0, 5, -4.4, 19, W, (1.01, .86, .96)), (-7, 15, 7.6, 7.6, W, (1.3, .62, .9)), (6, 15.6, 7, 8, W, (1.3, .6, .9))] + [(s * 16.6, 3, -3, 5.4, W, (.55, 1.5, 1.1)) for s in (-1, 1)]
    haar('k_haar0', kappe + [(11.6, 14.6, 5, 5.6, W)]); haar('k_haar1', kappe + [(0, 23, -6, 8.8, W)], 700); haar('k_haar2', kappe + [(s * 16.4, -9, -5, 7.4, W, (.7, 2, .95)) for s in (-1, 1)] + [(0, -6, -12, 14, W, (1.2, 1.3, .5))], 760)
    haar('k_haar3', [(math.cos(i * 2.4) * 17 * math.sqrt(i / 28), 6 + 13 * (1 - i / 28), math.sin(i * 2.4) * 15.6 * math.sqrt(i / 28) - 3, 7, W) for i in range(28)], 1000, .035); haar('k_haar4', kappe); haar('k_haar5', [(s * 17, 1, -3, 5.4, W, (.7, 1.7, 1.2)) for s in (-1, 1)] + [(math.cos(a) * 16, 0, -3 + math.sin(a) * 15, 6, W, (1, 1.5, 1)) for a in np.linspace(math.pi * 1.05, math.pi * 1.95, 7)], 460)
    with Teil('k_muetze', ao=.1, staerke=.45) as t:   # Platzhalter muetze, rand
        t.kugel(0, .6, -1.4, 20.8, ('muetze', lambda P, N: 1 - .12 * (np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2]) * 3)) < .08)), n=36, m=16, form=lambda P: np.stack([P[:, 0], np.maximum(P[:, 1], 5.5 + 0 * P[:, 1]), P[:, 2]], 1), rx=-.12); t.kugel(0, 21, -3.6, 2.6, '@rand', n=10, m=6)
        t.platte(kurve([(-17, 0, 0), (-15, -10, 0), (-7, -17, 0), (0, -18.4, 0), (7, -17, 0), (15, -10, 0), (17, 0, 0), (0, 3, 0)], 26, True)[:, :2].tolist(), 2.4, '@rand', y=8, z=13, rx=-math.pi / 2 + .2, r=.9, form=lambda P: P - np.stack([0 * P[:, 0], 0 * P[:, 0], P[:, 0] ** 2 * .012], 1))
    with Teil('k_hut', ao=.1, staerke=.5) as t:
        t.dreh([(15, 1.4), (26, -.6), (28, .4), (27, 2), (17, 3.4), (16.6, 12), (14, 19), (8, 22.4), (0, 21.4)], lambda P, N: np.where(((P[:, 1] > 3) & (P[:, 1] < 8))[:, None], hexf('#FFE08A'), hexf('#CC4F74')), y=9, z=-2, n=30, glatt=70)
        for k in range(6): a = k * math.pi / 3; t.kugel(13 + math.cos(a) * 3, 16 + math.sin(a) * 3, 10.6, 2.4, '#FFFFFF', n=8, m=5, sz=.6)
        t.kugel(13, 16, 12, 1.8, '#FFC72C', n=8, m=5)
    with Teil('k_brille', staerke=.2) as t:
        for s in (-1, 1): t.ring(s * 6.8, 0, 18, 5.3, .8, '#3A2A20', n=20, m=5); t.rohr([(s * 12, .6, 17.4), (s * 17.4, 1.4, 10), (s * 19, 0, 0)], .7, '#3A2A20', n=5, m=5)
        t.rohr([(-1.6, .4, 18.6), (0, 1.4, 19.2), (1.6, .4, 18.6)], .7, '#3A2A20', n=4, m=5)
    with Teil('k_bart', staerke=.3) as t: [t.rohr([(0, -6.4, 19), (s * 5, -5.8, 18.6), (s * 9, -7.8, 16.4), (s * 11, -5.6, 15.8)], [2.1, 2, 1.2, .5], '@haar', n=10, m=7) for s in (-1, 1)]
    with Teil('k_fliege', staerke=.4) as t: [t.weich([(s * 3, -7, 14, 2.2, '#C0392B'), (s * 8, -7, 13.4, 4.2, '#C0392B', (.9, 1.1, .6))], fein=.08, dreiecke=120) for s in (-1, 1)]; t.kugel(0, -7, 14.6, 2.6, '#8E2418', n=9, m=6)
    with Teil('k_ranzen', staerke=.5) as t:
        t.platte(rund2d([(-18, -50), (18, -50), (18, -14), (-18, -14)], 8), 13, '#F0B43C', z=-20, r=3, n=2); [t.rohr([(s * 13, -12, -14), (s * 14.4, -6, 0), (s * 14, -18, 14), (s * 15, -38, 15), (s * 18, -46, 4)], 2.3, '#C98A1E', n=14, m=6) for s in (-1, 1)]
    with Teil('glas_koernung', staerke=.4) as t:   # Vorratsglas mit Streuung, Platzhalter a und b
        t.zyl(0, 1, 0, 12.4, 12.4, 22, '@a', r=2, n=22); r = np.random.default_rng(5)
        for k in range(60): a = k * 2.4; t.kugel(math.cos(a) * 12.4, 2 + r.random() * 20, math.sin(a) * 12.4, 1.4, '@b' if k % 2 else '@a*.8', n=5, m=4, sy=.8)
        for k in range(20): a = k * 2.4; q = math.sqrt(k / 20) * 11; t.kugel(math.cos(a) * q, 23, math.sin(a) * q, 1.5, '@b' if k % 2 else '@a', n=5, m=4)
        t.dreh([(13, 0), (14.4, 1), (14.4, 26), (12.8, 28), (12.8, 30)], '#DDF0F8', n=24, art='glas'); t.zyl(0, 29, 0, 14.6, 14.6, 6.6, '#C08A50', r=1.4, n=26, art='holz'); t.zyl(0, 35, 0, 11.6, 12.6, 2, '#A9713C', r=.8, n=22, art='holz'); t.kugel(0, 39, 0, 3.6, '#8A5A2C', n=12, m=8)
    with Teil('teigkiste', ao=.16, staerke=.7) as t:   # 116 breit, 33 hoch, tief 56 nach hinten
        t.kasten(0, 0, -28, 112, 17, 50, '#5A3417', r=0)
        for i in range(2):
            t.kasten(0, i * 16.6, 0, 116, 15.6, 4, ['#C98F50', '#D9A263'][i], r=1.2, art='holz'); t.kasten(0, i * 16.6, -54, 116, 20, 4, '#A8703A', r=1.2, art='holz'); [t.kasten(s * 56, i * 16.6, -27, 4, 15.6, 54, '#B87E44', r=1, art='holz') for s in (-1, 1)]
        for s in (-1, 1): t.kasten(s * 53, 0, 2.6, 7, 33.4, 2.4, '#8E5A2C', r=.8, art='holz', faser=1); [t.kugel(s * 53, y, 4, 1.4, '#E8EDF2', n=8, m=5, sz=.6, art='metall') for y in (7, 25)]
        t.platte(rund2d([(-49, 8), (49, 8), (49, 29), (-49, 29)], 3), 2, '#FFFBF0', z=3.2, r=.7); t.weich([(-50 + i * 10, 32.4 + (i % 2), -2 + (i % 3), 5, W, (1.5, .5, 1.3)) for i in range(11)], '#FBF4E4', fein=.03, dreiecke=420)
    with Teil('schublade', staerke=.5) as t:   # 108 × 46, Mitte im Nullpunkt
        t.platte(rund2d([(-54, -23), (54, -23), (54, 23), (-54, 23)], 2), 6, '#754926', r=1.4, art='holz'); t.platte(rund2d([(-46, -16), (46, -16), (46, 16), (-46, 16)], 2), 3, '#8A592F', z=3.4, r=1.2, art='holz'); t.rohr([(-13, 2, 4), (-12, 1, 10), (0, 0, 11.4), (12, 1, 10), (13, 2, 4)], 2.3, '#FFC72C', n=14, m=8, art='gold'); [t.zyl(s * 13, 2, 5, 3.4, 3.4, 1.4, '#E0A526', n=12, rx=math.pi / 2, art='gold') for s in (-1, 1)]


def schleuder():
    with Teil('schleuder', ao=.14, staerke=.65) as t:   # Nullpunkt = Auflage (SCHL_A), Fuß bei y = -90
        h = lambda P, N: misch('#8E5A2E', '#D09A5C', .5 + .35 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 5 + P[:, 1] * .12) + P[:, 1] / 120)
        t.rohr([(0, -90, 0), (.8, -66, 0), (0, -38, 0)], [9, 7.6, 8.6], h, n=12, m=12)
        for s in (-1, 1): t.rohr([(0, -44, 0), (s * 6, -28, s * 7), (s * 13, -8, s * 11), (s * 15, 9, s * 12)], [8, 6.2, 5.2, 5.6], h, n=14, m=10); t.rohr([(s * 15 + 5.8 * math.cos(a), 1 + a * .62, s * 12 + 5.8 * math.sin(a)) for a in np.linspace(0, 12.6, 26)], 1.2, '#A83020', n=34, m=5)
        t.rohr([(8 * math.cos(a), -40 + a * .62, 8 * math.sin(a)) for a in np.linspace(0, 18.8, 36)], 1.3, '#E3C48E', n=48, m=5)
    with Teil('schleuder_fuss', staerke=.6) as t: t.platte(rund2d([(-24, 0), (24, 0), (18, 13), (-18, 13)], 4), 44, '#8E5A2E', r=2.4, n=2, art='holz'); [t.kugel(a * 16, 13, b * 15, 1.8, '#4A4440', n=8, m=5, sy=.5, art='metall') for a in (-1, 1) for b in (-1, 1)]
    with Teil('brotkorb', ao=.16, staerke=.65) as t:   # 64 breit, oben y = 0, unten y = -28
        for r in range(6):
            y = -2.6 - r * 4.5; q = 1 - r * .03; a, b = 31 * q, 19 * q; n = 30; P = []
            for i in range(n): w = i * math.tau / n; x, z = (math.copysign(abs(math.cos(w)) ** .4, math.cos(w)) * a, math.copysign(abs(math.sin(w)) ** .5, math.sin(w)) * b); g = 1 + (.03 if (i + r) % 2 else -.03); P.append((x * g, y, z * g))
            t.rohr(P, 2.5, ['#D9A860', '#BC8042'][r % 2], n=n, m=5, zu=True)
        t.kasten(0, -28, 0, 54, 24, 30, '#6E4526', r=0); t.rohr([(math.copysign(abs(math.cos(w)) ** .4, math.cos(w)) * 32, -.4, math.copysign(abs(math.sin(w)) ** .5, math.sin(w)) * 20) for w in np.arange(30) * math.tau / 30], 2.7, '#A06A34', n=30, m=6, zu=True)
        t.platte(rund2d([(-10, -7), (10, -7), (10, 7), (-10, 7)], 1), 1.4, '#FBF5E8', x=-13, y=-13, z=22.6, r=.3); t.kasten(-13, -9, 23.6, 20, 2.2, 1, '#C8453A', r=0)
    with Teil('backform', ao=.16, staerke=.55) as t:   # 60 breit, oben y = 0, unten y = -26; Platzhalter form, kante
        a = [(-22, -26), (22, -26), (30, 0), (-30, 0)]
        for z in (-16, 16): t.platte(a, 2.2, '@form', z=z * .96, rx=math.copysign(.12, -z), r=.5, art='metall')
        for s in (-1, 1): t.platte([(-15, -26), (15, -26), (17.5, 0), (-17.5, 0)], 2.2, '@form', x=s * 25.6, ry=math.pi / 2, rz=0, r=.5, art='metall', form=lambda P, s=s: P + np.stack([0 * P[:, 0], 0 * P[:, 0], s * (P[:, 1] + 13) * .3], 1))
        t.kasten(0, -26, 0, 45, 2.4, 29, '@form*.8', r=.6, art='metall'); t.rohr([(-31, -.6, -19), (31, -.6, -19), (31, -.6, 19), (-31, -.6, 19)], 2, '@kante', n=4, m=7, zu=True, art='metall') if False else [t.rohr(q, 2, '@kante', n=2, m=7, art='metall') for q in ([(-31, -.6, -18), (31, -.6, -18)], [(-31, -.6, 18), (31, -.6, 18)], [(-31, -.6, -18), (-31, -.6, 18)], [(31, -.6, -18), (31, -.6, 18)])]
    with Teil('ventilator', ao=.16, staerke=.5) as t:   # bläst nach +x, Rad extra
        t.dreh([(0, 0), (9, 1), (11, 6), (11, 22), (7, 28), (0, 30)], '#E4EAEF', x=-26, rz=-math.pi / 2, n=20, glatt=70, art='metall')
        for q, x in ((27, 6), (21, 8.4), (14, 10), (7, 11)): t.ring(x, 0, 0, q, 2 if q > 25 else .7, '#5E6872', ry=math.pi / 2, n=30, m=6, art='metall')
        t.ring(-3, 0, 0, 26.6, 1.1, '#5E6872', ry=math.pi / 2, n=28, m=5, art='metall')
        for k in range(16): a = k * math.tau / 16; t.rohr([(-7, math.cos(a) * 11, math.sin(a) * 11), (-3, math.cos(a) * 26.6, math.sin(a) * 26.6), (6, math.cos(a) * 27, math.sin(a) * 27), (10, math.cos(a) * 14, math.sin(a) * 14), (11, math.cos(a) * 4, math.sin(a) * 4)], .5, '#8D99A3', n=8, m=4, art='metall')
    with Teil('ventilator_rad', staerke=.3) as t: [t.kugel(0, math.cos(a) * 13, math.sin(a) * 13, 10.4, '#4E8FC6', n=12, m=7, sx=.14, sz=.66, rx=-a + .25, art='glanz') for a in np.arange(3) * 2.0944]; t.dreh([(5, -3), (5, 1), (3, 4), (0, 5)], '#E0A526', rz=-math.pi / 2, n=14, art='gold')
    with Teil('wippe', ao=.2, staerke=.5) as t: t.kasten(0, 0, 0, 100, 6, 40, '#C98F50', r=1.6, art='holz'); [t.kasten(s * 47, -1, 0, 4, 11, 42, '#C9D3DA', r=1.2, art='metall') for s in (-1, 1)]; [t.kasten(x, 5.6, 0, 3, 1.6, 36, '#A9713C', r=.6, art='holz') for x in (-30, -15, 15, 30)]


def stapler():
    with Teil('kranwagen', staerke=.55) as t:
        t.platte(rund2d([(-22, -9), (22, -9), (20, 9), (-20, 9)], 5), 36, '#7A4A26', r=2.4, n=2, art='glanz'); t.kasten(0, 7, 0, 34, 4, 30, '#5A3418', r=1.4)
        for s in (-1, 1):
            for z in (-18, 18): t.zyl(s * 12, -7, z, 6.8, 6.8, 5, '#2B2624', n=18, rx=math.pi / 2, mitte=True, r=1); t.zyl(s * 12, -7, z * 1.05, 3.2, 3.2, 5, '#FFC72C', n=12, rx=math.pi / 2, mitte=True, art='gold')
        t.ring(0, -13, 0, 5, 1.5, '#8A9096', n=16, m=6, art='metall')
    with Teil('s_ballon', ao=.1, staerke=.35) as t:   # Platzhalter a, b
        n = 24
        for w in (0, 1): t.dreh([(0, 46), (14, 44), (26, 36), (34, 22), (36, 6), (31, -12), (20, -28), (12, -36), (8, -38)][::-1], ('a' if w else 'b', lambda P, N: np.ones(len(P))), n=n, glatt=180, art='glanz', form=None) if w == 0 else None
        for k in range(6):
            a0 = k * math.tau / 6; Q = kurve([(0, 46.4, 0), (14.3, 44.3, 0), (26.4, 36.2, 0), (34.4, 22, 0), (36.4, 6, 0), (31.4, -12, 0), (20.4, -28, 0), (12.3, -36, 0), (8.3, -38, 0)], 14); P = [(r * math.sin(a0 + j * math.tau / 48), y, r * math.cos(a0 + j * math.tau / 48)) for r, y, _ in Q for j in range(5)]; t.dazu(netz(P, [(i * 5 + j, i * 5 + 5 + j, i * 5 + 6 + j, i * 5 + 1 + j) for i in range(14) for j in range(4)]), '@a', glatt=180, art='glanz')
        for a in (-1, 1):
            for b in (-1, 1): t.rohr([(a * 7, -38, b * 7), (a * 8.6, -54, b * 8.6)], .6, '#6B4A2A', n=2, m=4)
        for r in range(4): t.rohr([(math.copysign(abs(math.cos(w)) ** .4, math.cos(w)) * (10 - r * .4), -55.6 - r * 3.2, math.copysign(abs(math.sin(w)) ** .4, math.sin(w)) * (10 - r * .4)) for w in np.arange(16) * math.tau / 16], 1.9, ['#8E5A2C', '#C08A46'][r % 2], n=16, m=5, zu=True)
        t.kasten(0, -68, 0, 17, 10, 17, '#6E4526', r=0); t.kugel(-4, -53, 0, 5, '#E0A45E', n=12, m=8, sy=.8); t.kugel(5, -54, 2, 4.4, '#C98A3E', n=12, m=8)
    with Teil('s_flugzeug', ao=.14, staerke=.45) as t:   # fliegt nach +x
        t.loft([(-3, 2, -1, 4, 1), (4, 3.6, -3, 5, .9), (20, 7.6, -8, 8, .8), (38, 8.4, -8.6, 8.6, .8), (48, 7, -7, 7, .8), (50.6, 4, -4, 4, .9)], '#D0412C', n=18, m=12, ry=math.pi / 2, art='glanz')
        for y in (-7, 11): t.platte(rund2d([(-7, -37), (7, -37), (7, 37), (-7, 37)], 6), 1.8, '#FFF1D6', x=32, y=y, rx=-math.pi / 2, r=.6)
        for z in (-26, 26): [t.rohr([(x, -7, z), (x, 11, z)], .6, '#6B4A2A', n=2, m=4) for x in (28, 36)]; t.platte([(0, 0), (5, 0), (5, 1.4), (0, 1.4)], 74, '#D0412C', x=30, y=12, r=0)
        t.platte(rund2d([(-5, 0), (5, 0), (3, 14), (-4, 14)], 3), 1.6, '#D0412C', x=1, y=4, r=.5); t.platte(rund2d([(-5, -13), (5, -13), (5, 13), (-5, 13)], 3), 1.4, '#FFF1D6', x=1, y=3, rx=-math.pi / 2, r=.4); t.kugel(28, 9, 0, 5, '#E0A45E', n=12, m=8); t.kugel(33, 9, 0, 3.6, '#BFE3F4', n=10, m=6, art='glanz'); t.kugel(51, 0, 0, 2.6, '#FFC72C', n=10, m=7, art='gold'); t.kasten(52, 0, 0, 1.4, 27, 3, '#4A4A4A', r=.5, mitte=True, rx=.5)
        for s in (-1, 1): t.ring(36, -15, s * 8, 3, 1.5, '#2A2724', n=14, m=6); t.rohr([(34, -7, s * 4), (36, -15, s * 7)], .8, '#6B4A2A', n=2, m=5)
    with Teil('stadthaus', ao=.12, staerke=.4) as t:   # 100 × 100 × 90, Dach 52; Platzhalter wand, dach
        t.kasten(0, 0, 0, 100, 100, 90, '@wand', r=0); t.platte([(-56, 99), (56, 99), (0, 152)], 96, '@dach', r=1); t.kasten(28, 118, 10, 11, 34, 11, '#8E4A34', r=.6)


def alles(): oefen(); regale(); moebel(); hindernisse(); chaos(); schleuder(); stapler()
