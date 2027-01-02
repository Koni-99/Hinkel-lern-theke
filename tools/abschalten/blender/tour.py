# Lieferwagen-Tour: Wagen, Autos, Laster, Straßenbahn, Häuser und Straßensachen
import math
import numpy as np
from werk import *
GLAS, CHROM, GUMMI = '#22323F', '#D5DADF', '#1E1B19'
glas = lambda P, N: misch('#1B2A36', '#7FA9C2', (P[:, 1] - P[:, 1].min()) / max(1, np.ptp(P[:, 1])) * .55 + .25 * (np.sin(P[:, 0] * .09 + P[:, 2] * .09 + P[:, 1] * .12) > .55))


def rad():
    """Rad, Achse = x, Radius 10, Breite 10"""
    for name, n in (('rad', 16),):
        with Teil(name, ao=.15, staerke=.5) as t:
            t.dreh([(6, -4.6), (9, -5), (10, -3), (10, 3), (9, 5), (6, 4.6)], GUMMI, rz=math.pi / 2, n=n, glatt=60)
            for s in (-1, 1):
                t.dreh([(0, 3.2), (2.6, 2.8), (5.4, 3.4), (6.4, 5), (6.5, 0)], CHROM, rz=-s * math.pi / 2, n=10, art='metall', glatt=40)
                for k in range(5): a = k * math.tau / 5; t.kugel(s * 3.3, math.cos(a) * 4.1, math.sin(a) * 4.1, 1.1, '#3A3F44', n=6, m=4, sx=.3)


def bogen(t, x, z, r, farbe=GUMMI, y=0):
    """Dunkler Radkasten mit Kante"""
    for s in (-1, 1):
        t.wand([(z + r * math.cos(a), y + 9 + max(-4, r * math.sin(a))) for a in np.linspace(-.3, math.pi + .3, 14)], x, s, 1.6, '#15110E', r=0)
        t.rohr([(s * (x + .7), y + 10 + r * math.sin(a), z + r * math.cos(a)) for a in np.linspace(-.2, math.pi + .2, 9)], 1.3, farbe, n=12, m=5, art='glanz')


def lampe(t, x, y, z, farbe, r=5, s=1, **k): t.kugel(x, y, z, r, farbe, n=14, m=8, sz=.45, art='glanz'); t.ring(x, y, z - .2 * s, r * 1.02, .8, CHROM, n=16, m=5, art='metall')


def wagen():
    """Unser Lieferwagen in drei Arten: hinten z = 0, Nase z = -112, fährt nach -z. Platzhalter lack"""
    for art in ('liefer', 'oldie', 'strom'):
        alt, strom = art == 'oldie', art == 'strom'
        with Teil('wagen_' + art, ao=.16, staerke=.6) as t:
            e = .42 if alt else .24
            if alt: K = [(.6, 31, 15, 66, .6), (-1.4, 35, 12, 71, e), (-5, 36.8, 11, 73, e), (-60, 37, 11, 73.4, e), (-88, 36.6, 11, 72, e), (-100, 35, 11, 66, e), (-108, 31.5, 12, 54, .5), (-112, 25, 15, 42, .6)]
            elif strom: K = [(.6, 33, 14, 66, .3), (-1, 36, 11.5, 70, e), (-4, 37, 11, 71.4, e), (-62, 37, 11, 72, e), (-78, 36.6, 11, 68, e), (-96, 35.6, 11, 50, e), (-106, 33, 12, 38, .34), (-112, 27, 15, 30, .5)]
            else: K = [(.6, 34, 14, 67, .22), (-.8, 36.4, 11.6, 70.4, e), (-3, 37, 11, 71.4, e), (-66, 37, 11, 72, e), (-77, 36.7, 11, 70.4, e), (-90, 36, 11, 46, e), (-104, 34.6, 11.6, 41, .3), (-111, 31, 14, 36, .42), (-112.4, 27, 17, 31, .5)]
            t.loft(K, '@lack', n=36, m=18, art='glanz')
            if alt:   # helle obere Hälfte wie beim alten Bulli
                t.loft([(z, w + .35, max(u, 43), o + .4, x) for z, w, u, o, x in [(.9, 31.4, 43, 66, .5), *K[1:6]]], '#FFF8E8', n=32, m=12, art='glanz')
                for s in (-1, 1): t.rohr([(s * 37.3, 42.4, -4), (s * 37.6, 42.4, -50), (s * 37.1, 42, -92), (s * 30, 38, -109)], 1, CHROM, n=14, m=5, art='metall')
                t.rohr([(-30, 38, -109), (0, 27, -113.6), (30, 38, -109)], 1, CHROM, n=12, m=5, art='metall')
            # Scheiben: vorn schräg, Seiten, hinten zwei
            fz, fy, fr = {'liefer': (-83.2, 58, .5), 'oldie': (-104, 57, .55), 'strom': (-87.5, 58.6, .85)}[art]
            t.platte(rund2d([(-30, -10.5), (30, -10.5), (26.5, 10), (-26.5, 10)], 4), 2.4, glas, x=0, y=fy, z=fz, ry=math.pi, rx=fr, art='glanz', r=.7)
            for s in (-1, 1):
                v = -76 if not alt else -93
                t.wand(rund2d([(-58, 49), (v - (10 if not alt else 2), 49), (v, 65), (-58, 65)], 3), 36.9, s, 1.6, glas, art='glanz', r=.5); t.rohr([(s * 37.3, 14, -56.4), (s * 37.5, 40, -56.4), (s * 36.7, 67, -56.4)], .45, '#3A2A1E', n=6, m=4); t.rohr([(s * 37.3, 14, -81), (s * 37.4, 46, -81)], .45, '#3A2A1E', n=4, m=4)
                t.kasten(s * 38, 42, -61, 1.6, 2, 6, CHROM, r=.7, art='metall')
                t.platte(rund2d([(0, 0), (6.4, 0), (6.4, 10.4), (0, 10.4)], 2), 3.4, '#2A221C', x=s * 41.6 - 3.2, y=45, z=v + 2, r=1.2); t.platte(rund2d([(0, 0), (5, 0), (5, 8.6), (0, 8.6)], 1.6), .6, '#A9C7D6', x=s * 41.6 - 2.5, y=45.9, z=v + 3.9, r=0, art='glanz'); t.rohr([(s * 36, 47, v + 1), (s * 40, 48, v + 2)], .9, '#2A221C', n=3, m=5)
                # Heck
                if alt: lampe(t, s * 27, 25, .9, '#E0301E', 5.4)
                else: t.platte(rund2d([(-4.4, 0), (4.4, 0), (4.4, 25), (-4.4, 25)], 2.4), 2.6, lambda P, N: np.where((P[:, 1] > 15)[:, None], hexf('#FF9E20'), np.where((P[:, 1] > 11)[:, None], hexf('#FFF1DC'), hexf('#DE2A1C'))), x=s * 31, y=18, z=.8, r=1, art='glanz')
                t.platte(rund2d([(-12, 0), (12, 0), (11.4, 15), (-11.4, 15)], 3.2), 2, '#1A1614', x=s * 14.8, y=47.6, z=.5, r=.6); t.platte(rund2d([(-10.6, 1.4), (10.6, 1.4), (10, 13.6), (-10, 13.6)], 2.4), 1.2, glas, x=s * 14.8, y=47.6, z=1.5, r=.4, art='glanz')
                t.kasten(s * 4.2, 36.6, 1.9, 2, 7.6, 2, CHROM, r=.8, art='metall')
                for y in (22, 42, 60): t.kasten(s * 26.6, y, .9, 3.4, 2, 1.6, '@lack*.8', r=.6, art='glanz')
                if alt: lampe(t, s * 22, 30, -109.6, '#FFF6D6', 6, -1)
                else: t.platte(rund2d([(-6.4, 0), (6.4, 0), (5, 8), (-7.4, 7)], 2.4), 3, '#FFF6D6', x=s * 25, y=24 if not strom else 25, z=-111.2, ry=s * -.34, r=1, art='glanz')
            t.rohr([(0, 15, 1), (0, 42, 1.2), (0, 67, .4)], .5, '#2A1E16', n=8, m=4)
            for z, d in ((1.6, 1), (-112, -1)): t.rohr([(-38, 12, z - 9 * d), (-34, 11.6, z), (0, 11.4, z + 2.4 * d), (34, 11.6, z), (38, 12, z - 9 * d)], 3.3 if not alt else 2.6, '#3E342C' if not alt else CHROM, n=16, m=8, art='metall' if alt else 'matt')
            t.kasten(0, 14.4, 4, 19, 6.4, 1.2, '#FBFBF7', r=.5); t.kasten(-8.3, 15, 4.5, 1.8, 5.2, .6, '#2A56B8', r=.1, n=1)
            for z in (-20, -88): bogen(t, 36.9 if z > -50 else 36.4, z, 14, '@lack*.72')
            t.kasten(0, 8, -54, 66, 6, 98, '#211B17', r=2)
            if not alt and not strom:
                for s in (-1, 1): t.rohr([(s * 30, 74.4, -6), (s * 30, 75.2, -38), (s * 29, 73.6, -68)], 1.1, '#4A3A2C', n=8, m=5)
                for k in range(5): t.kasten(0, 71.4, -10 - k * 13, 52, 1.5, 3, '@lack*.9', r=.6, art='glanz')
                for s in (-1, 1): t.wand([(-8, 31), (-72, 31), (-76, 35), (-8, 35)], 37.4, s, 1, '#5A3418', r=.3)
                t.kasten(0, 26, -112.6, 30, 6, 1.6, '#2A221C', r=.6)
            if alt:
                for s in (-1, 1): t.rohr([(s * 24, 77, -8), (s * 24, 77.6, -40), (s * 24, 77, -72)], 1, CHROM, n=8, m=5, art='metall')
                for k in range(7): t.kasten(0, 75.6, -11 - k * 9.6, 47, 1.6, 6, '#A06A34', r=.5, art='holz')
                for z in (-14, -66):
                    for s in (-1, 1): t.zyl(s * 22, 71, z, .8, .8, 5.4, CHROM, n=7, art='metall')
            if strom:
                t.kasten(0, 70.6, -34, 56, 2, 56, '#16263C', r=.8, art='glanz')
                for k in range(6): t.kasten(0, 72.3, -9.6 - k * 9.6, 54, .5, .7, '#86B2DC', r=0)
                for k in range(3): t.kasten(-14 + k * 14, 72.3, -34, .6, .5, 54, '#86B2DC', r=0)
                t.kasten(0, 65, 1, 54, 2.6, 2, '#FF3A28', r=1, art='glanz'); t.kasten(0, 33, -111.6, 46, 1.8, 2, '#EAFBFF', r=.8, art='glanz')
                for s in (-1, 1): t.wand([(-6, 20), (-106, 20), (-106, 23), (-6, 23)], 37.2, s, 1.2, '#7DE08A', r=.4, art='glanz')


def autos():
    """Entgegenkommende Autos: Front z = 0, Heck z = -118. Platzhalter lack"""
    A = {   # Haube bis, Scheibe oben, Dachende, Heckscheibe unten, Dachhöhe, Haubenhöhe, Heckhöhe
        'limo': (-38, -56, -86, -102, 58, 33, 34), 'kombi': (-34, -50, -104, -114, 62, 36, 38), 'klein': (-28, -46, -94, -112, 64, 35, 37)}
    for art, (ha, so, de, hs, dh, hh, hk) in A.items():
        with Teil('auto_' + art, ao=.16, staerke=.6) as t:
            t.loft([(-.2, 25, 15, 26, .5), (-2, 31, 11.6, 30, .42), (-8, 35.4, 9.4, hh - 1.6, .34), (-26, 36.8, 9, hh, .3), (ha, 37, 9, hh + 1.6, .3), (-70, 37, 9, hh + 3, .3), (-100, 36.6, 9, hk + 1.4, .3), (-112, 35, 10, hk, .34), (-116.6, 31, 12.6, hk - 3, .42), (-118, 26, 16, hk - 8, .5)], '@lack', n=30, m=18, art='glanz')
            t.loft([(ha + 1, 30.4, hh - 2, hh + 1.5, .3, .96), (so, 31.4, hh - 2, dh - 1, .34, .8), ((so + de) / 2, 31.8, hh - 2, dh, .34, .8), (de, 31.2, hh - 2, dh - 1.4, .34, .8), (hs, 29.4, hk - 2, hk + 1.5, .3, .94)], glas, n=26, m=8, art='glanz')
            t.loft([(so + 2.4, 24, dh - 3, dh - .2, .5), (so - 2, 26.2, dh - 4, dh + 1.2, .5), ((so + de) / 2, 26.8, dh - 4, dh + 2, .5), (de + 2, 26, dh - 4.4, dh + .8, .5), (de - 2.4, 24, dh - 4, dh - 1, .5)], '@lack', n=20, m=6, art='glanz')
            for s in (-1, 1):
                t.rohr([(s * 30, hh, ha + 1.5), (s * 28.4, (hh + dh) / 2 + 2, (ha + so) / 2 + 1), (s * 25.6, dh - 1.4, so + 1)], 1.5, '@lack', n=6, m=6, art='glanz'); t.rohr([(s * 29.4, hk, hs), (s * 28, (hk + dh) / 2 + 2, (hs + de) / 2), (s * 25.6, dh - 1.6, de)], 1.9, '@lack', n=6, m=6, art='glanz'); t.rohr([(s * 32, hh + 2, -71), (s * 29.6, 48, -71), (s * 26, dh - 1, -71)], 1.3, '@lack*.8', n=5, m=5, art='glanz')
                t.platte(rund2d([(-7.6, 0), (7.6, -1.4), (6.6, 7), (-6.4, 7.6)], 2.6), 4, '#FFFBE6', x=s * 25, y=20, z=-2.6, ry=s * .42, r=1.4, sx=s * 1., art='glanz'); t.platte(rund2d([(-5.6, 0), (5.6, 0), (5.6, 7), (-5.6, 7)], 2), 3, '#D8301E', x=s * 25.4, y=hk - 13, z=-115.8, ry=-s * .4, r=1, art='glanz')
                t.weich([(s * 40, hh + 6, ha - 6, 4, '#FFFFFF', (1, .8, .7)), (s * 36.6, hh + 4.6, ha - 6, 1.8, '#FFFFFF')], '@lack', fein=.1, dreiecke=90, art='glanz'); t.kasten(s * 37.3, 30, -76, 1.4, 1.8, 6, CHROM, r=.6, art='metall')
                for z in (-53, -71): t.rohr([(s * 37.1, 14, z), (s * 37.2, hh, z)], .4, '#201A18', n=3, m=4)
            t.platte(rund2d([(-17, 0), (17, 0), (14.6, 7.4), (-14.6, 7.4)], 2), 2, '#15181B', x=0, y=18.4, z=.2, r=.6)
            for k in range(3): t.kasten(0, 19.6 + k * 2, 1.2, 29 - k, .8, .8, CHROM, r=.3, n=1, art='metall')
            t.rohr([(-36, 13, -9), (-31, 12, -1), (0, 11.6, 1.6), (31, 12, -1), (36, 13, -9)], 2.5, '@lack*.72', n=14, m=7, art='glanz'); t.rohr([(-36, 13, -110), (-31, 12, -117), (0, 12, -119), (31, 12, -117), (36, 13, -110)], 2.5, '@lack*.72', n=10, m=7, art='glanz'); t.kasten(0, 11, 3.6, 17, 5, 1, '#FBFBF7', r=.4)
            for z in (-24, -94): bogen(t, 36.8, z, 12.6, '@lack*.8', -1)
            t.kasten(0, 7, -59, 62, 5, 104, '#1E1A18', r=1.6)


def laster():
    with Teil('laster_kab', ao=.18, staerke=.6) as t:   # Front z = 0, Länge 74
        t.loft([(0, 31, 16, 50, .42), (-2, 35, 13, 60, .32), (-7, 37.6, 12, 82, .26), (-14, 38.6, 12, 91, .24), (-30, 39, 12, 94, .22), (-70, 39, 12, 94, .22), (-74, 38.4, 13, 93, .22)], '@lack', n=32, m=12, art='glanz'); t.platte(rund2d([(-31, 0), (31, 0), (28, 25), (-28, 25)], 4), 2.6, glas, y=52, z=-1.8, rx=-.24, r=.8, art='glanz'); t.loft([(-3, 30, 86, 89, .5), (-16, 33, 86, 100, .5), (-60, 34, 86, 101, .5), (-70, 33, 86, 98, .5)], '@lack*.85', n=18, m=5, art='glanz')
        for k in range(5): t.kasten(0, 20 + k * 5.4, 1.4, 48 - k * .8, 2.4, 2.6, CHROM if k % 2 == 0 else '#2A2E32', r=.8, art='metall')
        for s in (-1, 1):
            lampe(t, s * 29, 25, 1, '#FFFBE0', 5.6); t.wand(rund2d([(-16, 53), (-48, 53), (-48, 78), (-22, 78)], 3), 38.7, s, 1.4, glas, art='glanz', r=.4); t.rohr([(s * 39.2, 16, -52), (s * 39.3, 80, -52)], .5, '#201A18', n=3, m=4); t.platte(rund2d([(-3.4, 0), (3.4, 0), (3.4, 21), (-3.4, 21)], 2), 4, '#22262A', x=s * 45.6, y=48, z=-5, r=1.2); t.rohr([(s * 38, 72, -9), (s * 45, 69, -6)], 1, '#22262A', n=3, m=5); t.zyl(s * 30, 90, -71, 2.4, 2.4, 16, CHROM, n=10, art='metall'); t.kugel(s * 20, 99, -8, 2.2, '#FFB02E', n=8, m=5, art='glanz')
            t.kasten(s * 38, 10, -58, 6, 12, 22, '#3A3F44', r=1.6)
        t.rohr([(-40, 14, -8), (-34, 13, 0), (0, 12.6, 3), (34, 13, 0), (40, 14, -8)], 4, CHROM, n=14, m=8, art='metall'); bogen(t, 38.8, -34, 15, '#22262A', 2)
    with Teil('laster_teil', ao=.3, staerke=.5) as t:   # Aufbau, 60 lang, Mitte z = 0
        t.kasten(0, 20, 0, 79, 79, 60, '@lack', r=0); t.kasten(0, 98.4, 0, 77, 1.8, 59, '@dach', r=.6, n=1); t.kasten(0, 8, 0, 42, 12, 60, '#2A2622', r=0)
        for z in (-20, 0, 20):
            for s in (-1, 1): t.kasten(s * 39.9, 22, z, 1.6, 74, 2.6, '@lack*.9', r=.5, n=1)
            t.kasten(0, 99.6, z, 74, 1.2, 2.4, '@dach*.9', r=.4, n=1)
        for s in (-1, 1): t.kasten(s * 39.4, 96, 0, 3, 5, 60, '#B8AD94', r=.8, n=1); t.kasten(s * 39.4, 18, 0, 3, 5, 60, '#B8AD94', r=.8, n=1); t.kasten(s * 36, 6, 0, 2, 10, 44, '#8A8F94', r=.6, n=1)
    with Teil('laster_heck', staerke=.5) as t:   # Rückwand, z = 0
        for s in (-1, 1): t.kasten(s * 19.6, 22, 0, 37, 74, 2, '@lack*.94', r=.8); t.kasten(s * 3.4, 40, -1.4, 1.6, 40, 1.4, CHROM, r=.5, art='metall'); t.kasten(s * 32, 11, -.6, 11, 6, 3, '#DE2A1C', r=1, art='glanz')
        t.kasten(0, 7, 0, 76, 5, 5, '#3A3F44', r=1)


def bahn():
    """Straßenbahn, 520 lang, Front z = 0"""
    L = 520
    with Teil('bahn', ao=.1, staerke=.6) as t:
        for a, b in ((0, -258), (-264, -L)):
            v, h = a == 0, b == -L; k = [(a, 28, 14, 62, .5), (a - 4, 35, 11, 84, .34), (a - 14, 39, 9, 96, .24), (a - 24, 40, 9, 98, .2)] if v else [(a, 39, 9, 97.6, .2), (a - 2, 40, 9, 98, .2)]
            e = [(b + 24, 40, 9, 98, .2), (b + 14, 39, 9, 96, .24), (b + 4, 35, 11, 84, .34), (b, 28, 14, 62, .5)] if h else [(b + 2, 40, 9, 98, .2), (b, 39, 9, 97.6, .2)]
            farbe = '#FBF6EA'
            m = [(a + (b - a) * u, 40, 9, 98, .2) for u in (.2, .35, .5, .65, .8)]; K = k + m + e; t.loft([(z, w, u, o, q) for z, w, u, o, q in K], farbe, n=32, art='glanz'); t.loft([(z + (.5 if z > a - 6 else -.5 if z < b + 6 else 0), w + .5, u - .3, 45, .3 if q > .22 else .16) for z, w, u, o, q in K], '#D0342A', n=28, art='glanz')
            z0, z1 = a - (26 if v else 8), b + (26 if h else 8); n = 4; l = (z0 - z1) / n
            for i in range(n):
                za = z0 - i * l - 3; zb = za - l + 6; tuer = i in (1, 3)
                for s in (-1, 1):
                    t.wand(rund2d([(za, 50 if not tuer else 16), (zb, 50 if not tuer else 16), (zb, 84), (za, 84)], 3), 39.9, s, 1.8, glas if not tuer else glas, art='glanz', r=.5)
                    if tuer: t.rohr([(s * 41, 16, (za + zb) / 2), (s * 41, 84, (za + zb) / 2)], .8, '#8E1F18', n=3, m=4); t.rohr([(s * 41, 40, (za + zb) / 2 + 5), (s * 41.6, 56, (za + zb) / 2 + 5)], .7, '#FFC72C', n=3, m=4)
            t.kasten(0, 98, (a + b) / 2, 44, 6, 120, '#B9B2A2', r=2); t.kasten(0, 5, (a + b) / 2, 62, 10, 216, '#2A2622', r=2)
            for z in (a - 50, b + 50):
                for s in (-1, 1): t.zyl(s * 36, 8, z + 12, 8, 8, 4, '#5E6266', n=14, rz=math.pi / 2, mitte=True, art='metall'); t.zyl(s * 36, 8, z - 12, 8, 8, 4, '#5E6266', n=14, rz=math.pi / 2, mitte=True, art='metall')
        for k in range(4): t.loft([(-257.4 - k * 1.8, 37 - (k % 2) * 2.4, 12, 95 - (k % 2) * 2.4, .24), (-258.6 - k * 1.8, 37 - (k % 2) * 2.4, 12, 95 - (k % 2) * 2.4, .24)], '#2E2A28', n=20)
        t.platte(rund2d([(-31, 0), (31, 0), (27, 32), (-27, 32)], 6), 3, glas, y=48, z=-2.2, rx=-.19, r=1, art='glanz'); t.platte(rund2d([(-31, 0), (31, 0), (27, 32), (-27, 32)], 6), 3, glas, y=48, z=-L + 2.2, rx=.19, r=1, art='glanz')
        for s in (-1, 1): lampe(t, s * 24, 27, -.6, '#FFFBE0', 5.6); t.rohr([(s * 38, 70, -12), (s * 46, 72, -6), (s * 46, 62, -5)], 1, '#22262A', n=8, m=5); t.platte(rund2d([(-3, 0), (3, 0), (3, 13), (-3, 13)], 1.4), 2, '#22262A', x=s * 46, y=52, z=-5)
        t.rohr([(-34, 13, -6), (0, 11, 2), (34, 13, -6)], 3, '#3A3F44', n=10, m=7)
        t.rohr([(-14, 104, -120), (-10, 122, -138), (-14, 140, -118)], 1, '#3A3F44', n=8, m=5); t.rohr([(14, 104, -120), (10, 122, -138), (14, 140, -118)], 1, '#3A3F44', n=8, m=5); t.kasten(0, 139, -118, 40, 2, 4, '#3A3F44', r=.8)


def fenster():
    """Fenster und Türen: Mitte unten im Nullpunkt, Wand bei z = 0, schauen nach +z. Platzhalter rahmen, laden"""
    gl = lambda P, N: misch('#2B4558', '#A9D2E6', .15 + (P[:, 1] - P[:, 1].min()) / max(1, np.ptp(P[:, 1])) * .55 + .28 * (np.abs(P[:, 0] * .8 + P[:, 1] * .5 - 12) < 4))
    def rahmen(t, w, h, rund=False, sprossen=(0,), quer=(.6,)):
        r = w * .46 if rund else .8; u = rund2d([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], [0, 0, r, r], 4); t.platte(u, 1, gl, z=.6, r=0, art='glanz', dreiecke=0)
        t.rohr([(a, b, 1) for a, b in ([(-w / 2, 0), (-w / 2, h * .5), (-w / 2, h * .74), (-w * .3, h * .95), (0, h), (w * .3, h * .95), (w / 2, h * .74), (w / 2, h * .5), (w / 2, 0)])], 1.7, '@rahmen', n=16, m=4, kappe=False) if rund else [t.kasten(s * w / 2, 0, 1, 3, h, 3.4, '@rahmen', r=0) for s in (-1, 1)] and t.kasten(0, h - 1.4, 1, w + 3, 3, 3.4, '@rahmen', r=0)
        for s in sprossen: t.kasten(s * w, 0, 1.2, 1.8, h - 1, 2, '@rahmen', r=0)
        for q in quer: t.kasten(0, h * q, 1.2, w, 1.6, 2, '@rahmen', r=0)
        t.kasten(0, -3, 2.4, w + 8, 3.4, 6.4, '@rahmen', r=.7, n=1)
    def kaestchen(t, w, y, z, saat=0):
        t.kasten(0, y, z, w, 6, 6, '#8A4B2C', r=.6, n=1)
        for i in range(7): x = -w / 2 + 2 + i * (w - 4) / 6; t.kugel(x, y + 7, z + (i % 2) * 1.6, 3.2, '#4E9A46', n=6, m=4); t.kugel(x + 1, y + 9.6, z + 1.6, 1.9, ['#E8402E', '#FFC72C', '#F08AB4'][(i + saat) % 3], n=5, m=4)
    with Teil('fenster_laden', staerke=.5) as t:
        rahmen(t, 26, 38)
        for s in (-1, 1):
            t.kasten(s * 20, 0, .9, 9.6, 38, 1.8, '@laden', r=.4, n=1)
            for k in range(5): t.kasten(s * 20, 4 + k * 6.6, 2, 6.8, 3.6, .9, '@laden*.8', r=0)
    with Teil('fenster_laden_blume', staerke=.5) as t:
        rahmen(t, 26, 38); kaestchen(t, 30, -7, 6)
        for s in (-1, 1): t.kasten(s * 20, 0, .9, 9.6, 38, 1.8, '@laden', r=.4, n=1); t.kasten(s * 20, 5, 2, 6, 28, .9, '@laden*.82', r=0)
    with Teil('fenster_hoch', staerke=.5) as t: rahmen(t, 28, 42, quer=(.68,)); t.kasten(0, 43.4, 2, 38, 4, 5, '@rahmen', r=.8, n=1); t.platte([(-16, 47.4), (16, 47.4), (0, 54)], 4, '@rahmen', z=1.6, r=.5, n=1)
    with Teil('fenster_bogen', staerke=.5) as t: rahmen(t, 29, 42, True); t.kasten(0, 40.6, 2, 5, 7, 4, '@rahmen', r=.6, n=1)
    with Teil('balkon', staerke=.5) as t:
        t.kasten(0, -4, 8, 46, 4, 17, '#D9CDB6', r=.8); t.kasten(0, 14, 15.4, 46, 1.8, 1.8, '#2E3338', r=.5, n=1)
        for k in range(9): t.kasten(-21.6 + k * 5.4, 0, 15.4, .9, 14, .9, '#2E3338', r=0)
        for s in (-1, 1):
            t.kasten(s * 22.2, 14, 8, 1.6, 1.8, 15, '#2E3338', r=.4, n=1); t.kasten(s * 15, -12, 4, 3, 9, 7, '#D9CDB6', r=.8, n=1)
            for z in (4, 10): t.kasten(s * 22.2, 0, z, .9, 14, .9, '#2E3338', r=0)
    with Teil('fenster_kasten', staerke=.45) as t: t.kasten(0, -2, 3, 34, 40, 7, '@rahmen', r=1, n=1); t.kasten(0, 1.6, 6.4, 27, 33, 1, gl, r=0, art='glanz'); t.kasten(0, 1.6, 7, 1.4, 33, 1, '@rahmen', r=0)
    with Teil('tuer', staerke=.55) as t:
        u = rund2d([(-21, 0), (21, 0), (21, 78), (-21, 78)], [0, 0, 19, 19], 5); t.platte(u, 3, '#D9CDB8', z=1, r=.8, n=1); v = rund2d([(-16, 0), (16, 0), (16, 72), (-16, 72)], [0, 0, 15, 15], 5); t.platte(v, 2, '@tuer', z=2.4, r=.4, n=1, art='holz', faser=1)
        for k in range(3): t.kasten(-10 + k * 10, 4, 3.6, .8, 62, .5, '@tuer*.6', r=0)
        for y in (14, 50): t.kasten(0, y, 3.8, 29, 3, .9, '#2E2A28', r=.3, n=1)
        t.platte(rund2d([(-6, 0), (6, 0), (6, 13), (-6, 13)], [0, 0, 5, 5], 3), 1, gl, y=52, z=4, r=0, art='glanz'); t.kugel(11, 33, 5, 1.8, '#FFC72C', n=8, m=5, art='gold'); t.kasten(0, 0, 6, 50, 4, 14, '#B9B0A0', r=1, n=1)
    def auslage(t, w, h, was):
        t.kasten(0, 4, -5, w, h, 1, '#F3DDB0', r=0); t.kasten(0, 4, -2, w, 3, 9, '#8A5426', r=0)
        for s in (-1, 1): t.kasten(s * w / 2, 0, 1, 5, h + 8, 6, '@rahmen', r=.8, n=1)
        t.kasten(0, 0, 1, w + 5, 6, 7, '@rahmen', r=.8, n=1); t.kasten(0, h + 3, 1, w + 5, 5, 6, '@rahmen', r=.8, n=1); was(t); t.kasten(0, 5, 2, w - 3, h, .6, '#CFE6F0', r=0, art='glas')
    def brot_(t):
        for i in range(5): t.kugel(-24 + i * 12, 12, -1, 6, ['#C98240', '#A8632C', '#E0A050'][i % 3], n=10, m=6, sy=.7, sz=.7)
        t.kasten(0, 24, -2, 62, 2, 7, '#8A5426', r=0)
        for i in range(4): t.kugel(-22 + i * 15, 30, -1, 6.4, ['#E0A050', '#C98240'][i % 2], n=10, m=6, sy=.66, sz=.7)
    with Teil('schau_brot', staerke=.5) as t: auslage(t, 66, 52, brot_)
    def kleid(t):
        for x, f in ((-16, '#7E2B3A'), (16, '#2F4A6B')): t.dreh([(8, 8), (7, 18), (4, 27), (5.4, 35), (4.4, 42), (1.8, 44.4), (1.8, 47)], f, x=x, z=-1, n=14, sz=.6); t.kugel(x, 50, -1, 3.6, '#E8D9B0', n=10, m=7); t.zyl(x, 3, -1, .8, .8, 6, '#8A8F94', n=6)
    with Teil('schau_mode', staerke=.5) as t: auslage(t, 66, 56, kleid)
    def blume(t):
        for i in range(5): x = -24 + i * 12; t.zyl(x, 7, -1, 4.6, 3.4, 8, ['#C46A3E', '#8FA9B8'][i % 2], n=10); t.kugel(x, 20, -1, 6.4, '#4E9A46', n=8, m=6); [t.kugel(x + math.cos(a) * 4.6, 23 + math.sin(a) * 4, 2, 2.3, ['#E8402E', '#FFC72C', '#F08AB4', '#FFFFFF', '#8C5AC8'][i], n=6, m=4) for a in (0, 2, 4)]
    with Teil('schau_blume', staerke=.5) as t: auslage(t, 66, 52, blume)
    with Teil('laden_tuer', staerke=.5) as t: auslage(t, 34, 66, lambda t: None); t.kasten(0, 30, 4, 30, 2.4, 2, '#D9B65A', r=.6, n=1, art='gold')
    # einfache Fassungen für weit entfernte Häuser
    for name, w, h, l in (('fenster_f', 28, 42, 0), ('fenster_laden_f', 26, 38, 1)):
        with Teil(name, staerke=.3) as t:
            t.platte([(-w / 2 - 2, -2), (w / 2 + 2, -2), (w / 2 + 2, h + 2), (-w / 2 - 2, h + 2)], 1, '@rahmen', z=.6, r=0)
            for s in (-1, 1): t.platte([(-w * .21, 0), (w * .21, 0), (w * .21, h), (-w * .21, h)], .6, gl, x=s * w * .24, z=1.4, r=0, art='glanz'); l and t.platte([(-4.8, 0), (4.8, 0), (4.8, h), (-4.8, h)], 1, '@laden', x=s * 20, z=.9, r=0)
            if l: t.kasten(0, -7, 5, 30, 7, 6, '#7E6A3C', r=0)
    with Teil('balkon_f', staerke=.3) as t: t.kasten(0, -4, 8, 46, 4, 17, '#D9CDB6', r=0); t.kasten(0, 0, 15.4, 46, 15, 1, '#5A5E60', r=0)
    with Teil('schau_f', staerke=.3) as t: t.kasten(0, 0, 1, 71, 62, 5, '@rahmen', r=0); t.kasten(0, 6, 2, 62, 48, 5, '#E8CFA0', r=0, art='glanz')
    with Teil('tuer_f', staerke=.3) as t: t.kasten(0, 0, 0, 42, 78, 4, '#D9CDB8', r=0); t.kasten(0, 0, 1.4, 32, 70, 4, '@tuer', r=0)
    # Gaube mit Dach, vorn z = 0
    with Teil('gaube', staerke=.55) as t:
        t.kasten(0, 0, -16, 32, 26, 32, '@wand', r=0); t.kasten(0, 4, .4, 17, 18, .8, gl, r=0, art='glanz')
        for s in (-1, 1): t.kasten(s * 9, 3, .8, 2.4, 20, 2, '@rahmen', r=0); t.platte([(-21, 0), (21, 0), (21, 2.6), (-21, 2.6)], 40, '@dach', x=s * 9.6, y=31.6, z=-16, rz=-s * .74, r=.6, n=1, sx=.66)
        t.kasten(0, 3, .8, 20, 2.4, 2.4, '@rahmen', r=0); t.kasten(0, 21, .8, 20, 2.4, 2.4, '@rahmen', r=0); t.kasten(0, 4, .9, 1.6, 18, 1.6, '@rahmen', r=0); t.platte([(-16, 26), (16, 26), (0, 41)], 2, '@wand', z=-1, r=0)
    with Teil('kamin', staerke=.5) as t:
        t.kasten(0, 0, 0, 20, 54, 20, lambda P, N: misch('#8E4A34', '#C4704E', .5 + .5 * np.sign(np.sin(P[:, 1] * .8) * np.sin((P[:, 0] + P[:, 2]) * .5))), r=0); t.kasten(0, 54, 0, 25, 5, 25, '#9A9184', r=1, n=1)
        for s in (-1, 1): t.zyl(s * 5, 59, 0, 3, 3.6, 9, '#B4603A', n=10)


def daecher():
    """Ziegeldach-Stück: 62.5 breit (x), 20 hoch in y (wird gedreht), Wellen; Dachfläche ganz = 4 x 6 Stück"""
    for name, reihen, n in (('ziegel', 7, 20), ('ziegel_f', 5, 1)):
        with Teil(name, ao=.06, staerke=.35) as t:
            W, H = 125, 105; P, F, C = [], [], []; h = H / reihen; z = np.random.default_rng(4)
            for r in range(reihen):
                e = len(P); ton = .8 + z.random(n + 1) * (.25 if n > 1 else .1)
                for k, (y, d) in enumerate(((r * h - 1.5, 4.4), (r * h + h, 1.1))):
                    for i in range(n * 2 + 1): P.append((-W / 2 + W * i / (n * 2), y, d + (1.8 if i % 2 == r % 2 else 0))); C.append([ton[i // 2] * (.82 if k else 1)] * 3)
                for i in range(n * 2): a = e + i; b = a + n * 2 + 1; F.append((a, a + 1, b + 1, b))
                for i in range(n * 2 + 1): P.append((-W / 2 + W * i / (n * 2), r * h - 1.5, 0)); C.append([.5] * 3)
                q = e + 2 * (n * 2 + 1); F += [(q + i, q + i + 1, e + i + 1, e + i) for i in range(n * 2)]
            t.dazu(netz(P, F, np.array(C)), ('dach', lambda P, N: 1.02 - .2 * ((P[:, 1] + 1.5) % h) / h - .1 * np.sin(np.floor((P[:, 0] + 80) / (6.25 if n > 1 else 400)) * 2.3 + np.floor((P[:, 1] + 1.5) / h) * 1.9)), glatt=25)


def strasse():
    with Teil('laterne', staerke=.5) as t:   # Mast x = 0, Lampe x = 28
        g = '#27352F'; t.dreh([(6.4, 0), (6.4, 3), (4.4, 5), (4.8, 9), (3.4, 12), (3.8, 20), (2.5, 24), (2.2, 90), (3.1, 92), (3.1, 95), (2, 97), (1.7, 156), (2.4, 158), (0, 162)], g, n=12, glatt=45); t.rohr([(0, 150, 0), (5, 168, 0), (18, 173, 0), (28, 168, 0), (28, 164, 0)], 1.5, g, n=16, m=7); t.rohr([(1, 140, 0), (10, 146, 0), (13, 156, 0), (7, 160, 0), (5, 155, 0)], .9, g, n=14, m=5)
        t.dreh([(3, 0), (7.6, 10), (8, 13), (0, 13.5)], '#FFF0C0', x=28, y=147, n=12, art='licht'); t.dreh([(11, 0), (9.4, 3), (4, 6), (1.6, 9), (0, 10)], g, x=28, y=159.6, n=14, glatt=60); t.zyl(28, 145.6, 0, 3.2, 2, 2, g, n=10)
    with Teil('hecke', ao=.15, staerke=.75) as t:
        r = np.random.default_rng(3); K = [(-12 + r.uniform(-4, 4), 20 + r.uniform(-3, 8), -116 + i * 16.6, r.uniform(17, 21), '#FFFFFF') for i in range(15)]
        t.weich(K, lambda P, N: misch('#2A5F2C', '#8ACB66', P[:, 1] / 52 + rauschen(P / 3, 5, 2) * .24), fein=.014, glaetten=1, dreiecke=1000, form=lambda P: P + np.stack([rauschen(P / 3.2, 7, 2) * 2.2, rauschen(P / 3.2, 8, 2) * 2.2, 0 * P[:, 0]], 1))
        for i in range(12): t.kugel(6 + r.uniform(-1, 2), 16 + r.uniform(0, 24), -112 + i * 20 + r.uniform(-5, 5), 3, ['#FFE9F0', '#FFC72C', '#F08AB4'][i % 3], n=7, m=5)
    with Teil('gelaender', staerke=.5) as t:
        g = '#3F6E5E'; t.kasten(0, 0, 0, 13, 8, 250, '#C9C2B4', r=1.4, n=1); t.rohr([(0, 50, -125), (0, 50, 0), (0, 50, 125)], 3.2, '#7FB09E', n=4, m=8, art='glanz')
        for y in (14, 42): t.kasten(0, y, 0, 2.4, 2.4, 250, g, r=0)
        for k in range(5): t.dreh([(3.6, 8), (3.6, 11), (2.2, 13), (2.2, 48), (4, 50), (4, 54), (2.4, 57), (0, 60)], g, z=-100 + k * 50, n=10, glatt=45)
        for k in range(25): z = -120 + k * 10; t.kasten(0, 14, z, 1.5, 28, 1.5, g, r=0)
        for k in range(5): t.ring(0, 28, -75 + k * 50 - 0, 8, 1, g, n=14, m=5, ry=math.pi / 2)
    with Teil('brueckenbogen', ao=.1, staerke=.5) as t:
        f, d = '#7FB09E', '#4E8573'
        for s in (-1, 1):
            t.kasten(s * 224, -80, 0, 20, 425, 22, f, r=2); t.kasten(s * 224, 300, 0, 28, 14, 30, d, r=2); t.kasten(s * 224, 340, 0, 24, 8, 26, d, r=2); t.kugel(s * 224, 354, 0, 9, '#E0B84A', n=14, m=9, art='gold'); t.kasten(s * 224, 0, 0, 30, 30, 32, '#B9B0A0', r=3)
            t.rohr([(s * 214, 230, 0), (s * 190, 290, 0), (s * 130, 318, 0)], 6, f, n=10, m=8)
        t.kasten(0, 306, 0, 440, 8, 18, f, r=2); t.kasten(0, 344, 0, 440, 8, 18, f, r=2)
        for k in range(14): t.kasten(-208 + k * 32, 329, 0, 4, 44, 5, d, r=.6, n=1, mitte=True, rz=(.8 if k % 2 else -.8))
    with Teil('rheinturm', ao=.1, staerke=.4) as t:
        t.dreh([(26, 0), (20, 120), (14, 420), (12, 700), (15, 720), (34, 744), (70, 790), (84, 812), (88, 820)], '#DDE4E8', n=26, glatt=60); t.dreh([(87, 820), (88, 824), (88, 850), (85, 856)], lambda P, N: misch('#3E6E8C', '#BFE4F6', .5 + .5 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 13)), n=52, art='glanz'); t.dreh([(90, 855), (90, 861), (72, 872), (64, 880), (24, 886), (22, 918), (10, 922), (6, 950), (4, 1000), (0, 1046)], lambda P, N: np.where((P[:, 1] > 940)[:, None], hexf('#D0453A'), hexf('#E9EEF1')), n=26, glatt=40)
        for k in range(12): t.kugel(0, 150 + k * 42, 21 - k * .7, 2.8, '#FFE9A0', n=6, m=4)
    with Teil('baustelle', staerke=.5) as t:
        for s in (-1, 1): t.kasten(s * 34, 0, 0, 5, 42, 4, '#8A5A30', r=.8, art='holz'); t.kasten(s * 34, 0, 0, 9, 4, 34, '#5A4030', r=1, art='holz'); t.zyl(s * 34, 42, 0, 4, 4.4, 4, '#3A3F44', n=12); t.kugel(s * 34, 50, 0, 5, '#FFB02E', n=12, m=8, sy=1.1, art='glut')
        for y in (9, 25): t.kasten(0, y, 3, 92, 12, 3.4, lambda P, N: np.where((((P[:, 0] + P[:, 1] * .9) % 30) < 15)[:, None], hexf('#E0452E'), hexf('#FFFDF6')), r=.8, mod=()) if False else [t.platte([(-45 + k * 15 + (6 if o else -6) * 0, 0), (-30 + k * 15, 0), (-26 + k * 15 if k < 5 else 45, 12), (-41 + k * 15 if k else -45, 12)], 3.4, '#E0452E' if k % 2 == (y > 10) else '#FFFDF6', y=y, z=3, r=0) for k in range(6) for o in (0,)]
    with Teil('schranke', staerke=.5) as t:
        for s in (-1, 1): t.kasten(s * 45, 6, 0, 7, 106, 7, '#D9DEE2', r=1.2, art='metall'); t.kasten(s * 45, 0, 0, 16, 8, 24, '#4A4F54', r=2); t.zyl(s * 45, 111, 0, 4, 4.4, 4, '#3A3F44', n=12); t.kugel(s * 45, 119, 0, 5, '#FF4A36', n=12, m=8, art='glut')
        for k in range(6): a, b = -47 + k * 15.7, -31.3 + k * 15.7; t.platte([(a, 58), (b, 58), (min(47, b + 9), 104), (min(47, a + 9) if k else -47, 104)], 7, '#FFFDF6' if k % 2 else '#E0452E', r=0)
        t.kasten(0, 104, 0, 102, 6, 11, '#FFC72C', r=1.6); t.kasten(0, 54, 0, 98, 5, 10, '#FFC72C', r=1.6)
        for k in range(7): t.platte([(-4, 0), (4, 0), (0, -9)], 2, '#3A3F44', x=-36 + k * 12, y=54, r=0)
    with Teil('tor', ao=.12, staerke=.45) as t:
        for s in (-1, 1):
            t.dreh([(15, 0), (15, 6), (10, 10), (8, 16), (7.4, 130), (9, 132), (9, 138), (7.4, 140), (7, 240), (11, 246), (11, 252), (4, 256), (0, 256)], '#FFCB3A', x=s * 168, n=18, glatt=45, art='gold'); t.kugel(s * 168, 266, 0, 11, '#FFCB3A', n=16, m=10, art='gold'); t.rohr([(s * 176, 40, 0), (s * 168, 60, 9), (s * 160, 80, 0), (s * 168, 100, -9), (s * 176, 120, 0), (s * 168, 140, 9), (s * 160, 160, 0), (s * 168, 180, -9), (s * 176, 200, 0)], 3, '#4E9A46', n=40, m=6)
            for k in range(8): a = k * 1.571; t.kugel(s * 168 + math.cos(a) * 10, 44 + k * 21, math.sin(a) * 10 + 3, 4.6, ['#E8402E', '#FFFFFF', '#F08AB4'][k % 3], n=8, m=6)
        t.platte(rund2d([(-172, 206), (172, 206), (172, 260), (60, 264), (0, 282), (-60, 264), (-172, 260)], [6, 6, 6, 40, 40, 40, 6], 5), 12, '#FFD44A', r=3, art='glanz')
        for k in range(12): t.platte([(-13, 0), (13, 0), (0, -26)], 1.8, ['#D0453A', '#FFFDF6', '#3F8F4E'][k % 3], x=-152 + k * 27.6, y=208, r=.4, n=1, rx=.1 * (-1) ** k)
    with Teil('gold_paket', staerke=.5) as t:
        t.kasten(0, 0, 0, 44, 34, 40, '#FFC72C', r=2.4, mitte=True, art='gold'); t.kasten(0, 12, 0, 47, 9, 43, '#FFD95A', r=2, mitte=True, art='gold'); t.kasten(0, 0, 0, 7, 36, 44, '#C2321F', r=.6, n=1, mitte=True); t.kasten(0, 0, 0, 48, 36, 7, '#C2321F', r=.6, n=1, mitte=True)
        for s in (-1, 1): t.rohr([(0, 17, 0), (s * 9, 27, 0), (s * 17, 22, 0), (s * 9, 17, 0), (0, 17, 0)], [2, 3, 3, 3, 2], '#DE4630', n=14, m=8, sz=1)
        t.loft([(0, 1, 50, 51, 1), (.01, 1, 50, 51, 1)], '#C2321F', n=6) if False else None
        t.dreh([(0, 48), (2.4, 48), (1.4, 51), (8, 56), (16, 66), (20, 78), (18, 90), (10, 98), (0, 100)], '#FFD95A', n=22, glatt=70, art='gold'); t.rohr([(0, 17, 0), (1.5, 30, 0), (-1, 40, 0), (0, 49, 0)], .6, '#7A4E06', n=10, m=4)
    with Teil('taube', staerke=.45) as t: t.weich([(0, 0, 0, 8.6, '#9AA7B5', (.9, .9, 1.5)), (0, 6, -9, 5.4, '#4E8A7A'), (0, 11, -12, 4.8, '#6E8A9C'), (0, -1, 12, 5, '#8795A4', (1, .5, 1.3))], fein=.05, dreiecke=420); t.kasten(0, -1, 19, 9, 1.6, 12, '#5E6C7C', r=.6, n=1); t.dreh([(1.8, 0), (1, 3), (0, 5.4)], '#E9A23A', y=10.6, z=-16, rx=-math.pi / 2, n=8); [t.kugel(s * 4, 12.4, -13.6, 1, '#E0561E', n=6, m=5, art='glanz') for s in (-1, 1)]; [t.rohr([(s * 3, -6, 2), (s * 3, -9, 4)], .7, '#E07A5A', n=3, m=4) for s in (-1, 1)]
    with Teil('fluegel', staerke=.3) as t: t.platte(kurve([(0, -7, 0), (14, -8, 0), (28, -2, 0), (26, 4, 0), (18, 8, 0), (0, 8, 0)], 18, True)[:, :2].tolist(), 1.6, lambda P, N: misch('#A8B4C0', '#4E5A68', P[:, 0] / 28), rx=-math.pi / 2, r=.5, n=1)
    with Teil('wolke', ao=.2, staerke=.25) as t: t.weich([(0, 0, 0, 40, '#FFFFFF'), (38, -8, 4, 33, '#FFFFFF'), (-38, -6, 0, 32, '#FFFFFF'), (70, -16, 0, 22, '#FFFFFF'), (-66, -16, 0, 21, '#FFFFFF'), (14, 18, -4, 28, '#FFFFFF')], fein=.03, dreiecke=900, form=lambda P: np.stack([P[:, 0], np.maximum(P[:, 1], -28 + P[:, 1] * .12), P[:, 2]], 1))
    with Teil('schlagloch', staerke=.3) as t:
        r = np.random.default_rng(2); U = [1 + r.uniform(-.16, .1) for _ in range(18)]; k = lambda q, y: [(math.sin(i * math.tau / 18) * 42 * q * U[i], y, math.cos(i * math.tau / 18) * 31 * q * U[i]) for i in range(18)]; P = k(1, .2) + k(.95, 1.8) + k(.84, 1.5) + k(.74, .6) + k(.4, .4) + [(0, .4, 0)]; F = [(a * 18 + i, a * 18 + (i + 1) % 18, a * 18 + 18 + (i + 1) % 18, a * 18 + 18 + i) for a in range(4) for i in range(18)] + [(72 + i, 72 + (i + 1) % 18, 90) for i in range(18)]
        C = np.concatenate([np.tile(hexf(c), (n, 1)) for c, n in (('#8D9097', 36), ('#6E6A66', 18), ('#2E2926', 18), ('#1B1614', 19))]); t.dazu(netz(P, F, C), None, glatt=30)
        for i in range(7): a = i * .9; t.kugel(math.sin(a) * 39, 2, math.cos(a) * 29, 2.4, '#7C7A78', n=6, m=4, sy=.7)
    with Teil('power_rahmen', staerke=.4) as t: t.kugel(0, 0, 0, 25, '#4A2A12', n=26, m=14, art='glanz'); t.ring(0, 0, 0, 27, 3.2, '#FFC72C', n=36, m=9, art='gold'); [t.kugel(math.cos(a) * 30, math.sin(a) * 30, 0, 3, '#FFE08A', n=8, m=6, art='gold') for a in np.arange(8) * math.tau / 8]
    with Teil('buch', staerke=.4) as t: t.platte(rund2d([(-23, -24), (23, -24), (23, 24), (-23, 24)], 7), 12, '#FFC72C', r=2.6, n=3, art='gold'); [t.platte(rund2d([(-18.6, -19.6), (18.6, -19.6), (18.6, 19.6), (-18.6, 19.6)], 5), 1.4, '#FFE18A', z=s * 6, r=.5, n=1, art='glanz') for s in (-1, 1)]
    with Teil('rampe', staerke=.55) as t:
        a = math.atan2(100, 210)
        for s in (-1, 1): t.platte([(0, 0), (210, 0), (210, 96)], 4, '#B87E44', x=s * 33, z=210, ry=math.pi / 2, r=0, art='holz', faser=0); t.kasten(s * 37, 50, 105, 4, 5, 233, '#FFC72C', r=1, mitte=True, rx=a)
        for k in range(12): u = (k + .5) / 12; t.kasten(0, u * 100 - .5, 210 - u * 210, 74, 3.4, 18, '#E0B47A' if k % 2 else '#CE9C5E', rx=a, r=.8, n=1, mitte=True, art='holz')
        for k in range(3): z = 60 + k * 50; t.kasten(0, 0, z, 62, max(6, (210 - z) * .44), 5, '#8A5426', r=0, art='holz')
        for k in range(3): u = .25 + k * .22; t.platte([(-13, -7), (0, 5), (13, -7), (13, 0), (0, 12), (-13, 0)], 1, '#FFFDF6', y=u * 100 + 3, z=210 - u * 210 - 1, rx=a - math.pi / 2, r=0)


def alles(): rad(); wagen(); autos(); laster(); bahn(); fenster(); daecher(); strasse()
