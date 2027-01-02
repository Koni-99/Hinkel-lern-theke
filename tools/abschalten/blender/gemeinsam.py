# Modelle, die mehrere Spiele benutzen: Backwaren, Sack, Kiste, Korn, Maus, Menschen, Bäume, Teigis Hände und Schuhe
import math
import numpy as np
from werk import *

# ── Backwaren: Breite, Höhe, Tiefe (wie M3_BROTE in drei/modelle.js) ──
BROT = dict(laib=(44, 32, 36), krusti=(44, 28, 30), baguette=(58, 16, 17), stuten=(48, 28, 26), broetchen=(30, 20, 24), kasten=(48, 28, 26))
TON = dict(laib=('#7A4220', '#B4713A', '#D9A266'), krusti=('#7E431B', '#C07A38', '#E5AE68'), baguette=('#96551F', '#D6923F', '#F2C67C'), stuten=('#8E4B1C', '#CF8032', '#F2B565'), broetchen=('#A4642A', '#DB9A4C', '#F5CB8A'), kasten=('#5E3316', '#96592A', '#C48A50'))
SCHNITT = dict(krusti=3, baguette=5, stuten=3, broetchen=1, kasten=1)


def brot(art, name, dreiecke, n=220, m=130):
    w, h, d = BROT[art]; P, F = kugelnetz(n, m); v = P.copy(); kasten = art in ('stuten', 'kasten'); e = .42 if kasten else .72 if art == 'baguette' else .86; sg = lambda q, ex: np.sign(q) * np.abs(q) ** ex
    X = sg(v[:, 0], .5 if kasten else .62 if art == 'baguette' else e); Y = sg(v[:, 1], .62 if kasten else e); Z = sg(v[:, 2], e); u = Y < -.55; Y[u] = -.55 + (Y[u] + .55) * .25
    fl = np.stack([v[:, 0] * w, v[:, 1] * h, v[:, 2] * d], 1) / 7.5; grob, klein = rauschen(fl, 3), rauschen(fl * 3.1, 9); hub = .014 * grob + .006 * klein; oben = stufe(-.25, .35, v[:, 1])
    unten, mitte, hell = (hexf(q) for q in TON[art]); hoch = np.clip(.5 + v[:, 1] * .5 + grob * .16, 0, 1)
    C = misch(unten, mitte, stufe(0, .55, hoch)); C = misch(C, hell, stufe(.5, 1.05, hoch + klein * .1) * .55)
    C = misch(C, unten, stufe(.25, .9, grob) * .35 * oben)
    if art == 'laib':   # Bauernbrot: aufgerissene Kruste mit Mehl
        r = np.random.default_rng(5); K = r.normal(size=(34, 3)); K /= np.linalg.norm(K, axis=1)[:, None]; q = np.sort(np.linalg.norm((v + .05 * np.stack([grob, klein, -grob], 1))[:, None] - K[None], axis=2), 1); ab = q[:, 1] - q[:, 0]; riss = (1 - stufe(.0, .1, ab)) * stufe(-.05, .35, v[:, 1])
        hub -= riss * .075; hub += (1 - riss) * .018 * oben; mehl = stufe(.05, .22, ab) * oben * np.clip(.62 + klein * .55, 0, 1); C = misch(C, '#FBF3E4', mehl * .78); C = misch(C, '#8E5426', riss * .8)
    k = SCHNITT.get(art, 0)
    for i in range(k):
        if k == 1: q = v[:, 2] * 1.15 - .1 + .03 * np.sin(v[:, 0] * 5); b = .2 * np.sqrt(np.clip(1 - (v[:, 0] / .84) ** 2, 0, 1)); da = stufe(-.1, .15, v[:, 1])
        else: q = (v[:, 0] - (-1 + 2 * (i + .62) / (k + .24)) - v[:, 2] * .34) * (1 if art != 'baguette' else 1.15); b = .135 * np.sqrt(np.clip(1 - (v[:, 2] / .8) ** 2, 0, 1)) * (.8 if k > 3 else 1); da = stufe(.0, .3, v[:, 1])
        t = np.where(b > .01, q / np.maximum(b, .01), 9); innen = (1 - stufe(.72, 1, np.abs(t))) * da; grat = np.exp(-((t + 1.12) / .2) ** 2) * da * (b > .03); rille = np.exp(-((t - .95) / .16) ** 2) * da * (b > .03)
        hub += innen * (.03 + .012 * klein) + grat * .055 - rille * .035; C = misch(C, misch('#F8DFA8', '#E3AE62', .5 + .5 * np.sin(t * 9 + grob * 3)), innen * .9); C = misch(C, unten * .8, grat * .6)
    f = 1 + hub; P2 = np.stack([X * w / 2 * f, Y * h / 2 * f + h * .1, Z * d / 2 * f], 1)
    with Teil(name, ao=.12, staerke=.5) as t: t.dazu(netz(P2, F, np.clip(C, 0, 1)), None, art='kruste' if art != 'stuten' else 'krusteglanz', glatt=180, dreiecke=dreiecke)


def brezel(name, n, m):
    w, h = 40, 28; r = w * .078; Q = []
    for i in range(61):
        u = i / 60; s = -1 if u < .5 else 1; v = abs(u - .5) * 2; a = lambda q: (math.cos(-math.pi / 2 + s * q * math.pi * .82) * w * .44, math.sin(-math.pi / 2 + s * q * math.pi * .82) * h * .46)
        if v < .72: x, y = a(v / .72); z = 0
        else:
            q = (v - .72) / .28; x0, y0 = a(1); x = x0 + (-s * w * .27 - x0) * q; y = y0 + (-h * .3 - y0) * (q * q * .7 + q * .3); z = math.sin(q * math.pi) * r * (1.5 if s > 0 else .5) + q * r * .9
        Q.append((x, y, z))
    dick = lambda u: r * (1.42 - .72 * stufe(.12, .5, abs(u - .5)) + .16 * math.exp(-((abs(u - .5) - .5) / .03) ** 2)); K = np.array(Q)
    def farbe(P, N):
        g = rauschen(P / 5, 4); c = misch('#5E2A0C', '#A85A20', .5 + P[:, 2] / r * .32 + g * .2); c = misch(c, '#D08A3E', stufe(.55, 1, N[:, 2]) * .45); a = np.abs(P[:, 1] + h * .46 + .5 + .25 * np.sin(P[:, 0])); riss = np.exp(-(a / .85) ** 2) * (1 - stufe(w * .2, w * .28, np.abs(P[:, 0]))) * stufe(.1, .5, N[:, 2]); return misch(c, '#F6DDA4', riss)
    with Teil(name, ao=.1, staerke=.55) as t: t.rohr(Q, dick, farbe, n=n, m=m, art='glanz', glatt=180)
    with Teil(name + '_salz', staerke=0) as t:
        z = np.random.default_rng(2)
        for i in range(8, 53, 2 if n > 60 else 4): p = K[i]; q = dick(i / 60); a = z.uniform(-.9, .9); t.kasten(p[0] + math.sin(a) * q * .5, p[1] + math.sin(a * 2.1) * q * .6, p[2] + q * .9, r * .36, r * .3, r * .32, '#FFFDF6', r=.16, n=1, mitte=True, rz=i, rx=a)


def backwaren():
    for a in BROT: brot(a, a, 3600); brot(a, a + '_f', 1000, 100, 60)
    brezel('brezel', 96, 14); brezel('brezel_f', 44, 8)


def sack():
    """56 × 70, Mitte unten, Vorderseite z = 24 (Schild)"""
    def form(P):
        a = np.arctan2(P[:, 0], P[:, 2]); y = P[:, 1]; k = np.exp(-((y - 60) / 6) ** 2); falte = 1 + (.05 * np.sin(a * 9) + .03 * np.sin(a * 5 + 1)) * np.exp(-((y - 55) / 11) ** 2) * 2.2 + .018 * np.sin(a * 3 + y * .12); eck = 1 + .05 * np.cos(a * 4 + math.pi) * (1 - stufe(0, 40, y)); return np.stack([P[:, 0] * falte * eck, y + 1.6 * np.sin(a * 2) * stufe(58, 70, y), P[:, 2] * falte * eck * .86], 1)
    with Teil('sack', ao=.25, staerke=.7) as t:
        p = [(0, 0), (20, 0), (24.5, 2), (27.5, 8), (28.5, 18), (28, 30), (26, 41), (21, 50), (13.5, 56.5), (10, 59.6), (10.4, 62), (14, 66), (17.5, 70), (15, 69.4), (8, 64), (0, 63)]; k = kurve([(a, b, 0) for a, b in p], 44)
        t.dreh([(max(0, a), b) for a, b, _ in k], lambda P, N: misch('#C9B589', '#FAF1DE', .35 + P[:, 1] / 75 * .6 + rauschen(P / 9, 2) * .16), n=44, glatt=180, form=form, dreiecke=1500)
        t.ring(0, 60, 0, 10.6, 1.7, '#B4472A', rx=math.pi / 2, sy=.9, n=26, m=7); t.rohr([(3, 60, 9.4), (5, 55, 12), (3.4, 50, 13.6)], .9, '#B4472A', n=8, m=6); t.rohr([(0, 60, 9.6), (-3.4, 55.5, 12), (-5.4, 52, 12.6)], .9, '#B4472A', n=8, m=6)


def kisten():
    """28 × 26 × 26 (voll: Boden tiefer, damit Ware hineinpasst)"""
    F = ['#D6A060', '#C68C4A', '#DEAA6A']
    for name, h0 in (('kiste', 21), ('kiste_voll', 11)):
        with Teil(name, ao=.3, staerke=.75) as t:
            t.kasten(0, 0, 0, 25.4, h0, 23.6, '#8A5426', r=.3, n=1, art='holz')
            for i in range(3):
                for s in (-1, 1): t.kasten(0, 1 + i * 8.45, s * 11.9, 28, 7.5, 2.3, F[i], r=.7, art='holz'); t.kasten(s * 12.9, 1 + i * 8.45, 0, 2.3, 7.5, 22, F[(i + 1) % 3], r=.7, art='holz')
            for a in (-1, 1):
                for s in (-1, 1):
                    t.kasten(a * 11.6, 0, s * 13.3, 4, 26, 1.8, '#A9713A', r=.6, art='holz', faser=1)
                    for y in (4.6, 13, 21.5): t.kugel(a * 11.6, y, s * 14.1, .62, '#5E5148', n=8, m=5, sz=.6, art='metall')


def korn():
    with Teil('korn', staerke=.35) as t:
        def form(P): y = P[:, 1]; k = 1 - .18 * stufe(0, 10, y); r = np.exp(-(P[:, 0] / 1.1) ** 2) * stufe(0, 2, P[:, 2]); return np.stack([P[:, 0] * k, y, P[:, 2] * k - r * 1.3], 1)
        t.kugel(0, 0, 0, 1, lambda P, N: misch('#F2B21C', '#A86A08', np.exp(-(P[:, 0] / .9) ** 2) * stufe(0, 2, P[:, 2]) * (1 - stufe(7, 9.4, np.abs(P[:, 1])))), n=14, m=9, form=lambda P: form(P * [5.9, 10, 4.9]), rz=-.35, art='gold')


def maus():
    """Maus mit r = 10, Bauch im Nullpunkt, schaut nach +z. Platzhalter: fell, bauch"""
    f, b, o = '#FFFFFF', '#000000', '#F0A4A2'
    with Teil('maus', ao=.16, staerke=.6) as t:
        K = [(0, -1.6, -.6, 8.4, f, (1, 1, .95)), (0, 6.2, 2.2, 6.9, f, (1.02, .96, 1)), (0, 4.6, 7.2, 4.1, f, (.95, .82, 1.15)), (0, -5.4, -1.5, 7.6, f, (1.02, .6, 1))] + [(s * 6.3, -6.6, 2.4, 3.9, f, (.8, .95, 1.1)) for s in (-1, 1)]
        bauch = lambda P: np.maximum(np.exp(-((P[:, 0] / 5.4) ** 2 + ((P[:, 1] + 2.6) / 6.2) ** 2) ** 2) * stufe(1, 5, P[:, 2]), np.exp(-((P[:, 0] / 3.6) ** 2 + ((P[:, 1] - 3.3) / 2.6) ** 2) ** 2) * stufe(7, 9.5, P[:, 2]))
        t.weich(K, ('fell+bauch', lambda P, N: bauch(P)), fein=.05, dreiecke=900)
        for s in (-1, 1):
            t.dreh([(0, -.7), (3.4, -.7), (4.5, .1), (4.7, .9), (4.1, 1.2), (3.3, .5), (0, -.05)], '@fell', x=s * 5.9, y=12, z=.8, rx=1.32, rz=s * -.28, n=14, glatt=180, sz=.92)
            t.dreh([(0, .04), (3.35, .58), (0, .3)], o, x=s * 5.9, y=12, z=.95, rx=1.32, rz=s * -.28, n=12, sz=.9)
            t.kugel(s * 2.9, 7.9, 8, 1.55, '#1D120C', n=10, m=7, sy=1.2, sz=.7, art='glanz'); t.kugel(s * 2.5, 8.7, 9, .5, '#FFFFFF', n=8, m=6, art='glanz')
            t.weich([(s * 4.9, -.2, 7, 1.5, o), (s * 4.1, .1, 8.3, 1.25, o), (s * 5.4, -1.2, 5.6, 1.5, o)], fein=.1, dreiecke=70)
            t.weich([(s * 4.6, -9.2, 4.8, 2.1, o, (.95, .5, 1.3)), (s * 5.7, -9.3, 7.2, .95, o, (1, .8, 1)), (s * 4.5, -9.3, 7.7, 1, o, (1, .8, 1)), (s * 3.3, -9.3, 7.2, .95, o, (1, .8, 1))], fein=.09, dreiecke=110)
            for y, z in ((.35, 1), (-.1, .4)): t.rohr([(s * 1.9, 4.3 + y, 10.9), (s * 5, 4.8 + y * 3, 11.6), (s * 7.6, 4.7 + y * 6, 11)], [.16, .1, .05], '#F7F1EC', n=3, m=3, kappe=False)
        t.kugel(0, 5.9, 11.8, 1.35, '#E5686A', n=10, m=6, sx=1.15, art='glanz'); t.kasten(0, 1.9, 10.5, 1.9, 1.7, .7, '#FFFDF6', r=.3); t.rohr([(-1.7, 3.3, 10.5), (-.8, 2.9, 11.2), (0, 3.5, 11.5), (.8, 2.9, 11.2), (1.7, 3.3, 10.5)], .24, '#6A3A30', n=12, m=5)
        t.rohr([(0, -6.4, -7), (4, -8.6, -11), (10, -6.5, -12.5), (13.4, -1, -11), (11.6, 4, -9.6)], [1.25, 1, .8, .55, .3], o, n=14, m=5)
    with Teil('maus_topf', staerke=.5) as t:
        t.dreh([(7.2, 10.4), (7.9, 10.6), (8, 16), (7.6, 17), (0, 17.6)], '#A9BBC6', n=28, z=1.5, art='metall'); t.ring(0, 10.6, 1.5, 8.4, .8, '#DCE6EC', rx=math.pi / 2, art='metall')
        for s in (-1, 1): t.rohr([(s * 7.8, 14.4, 3.4), (s * 11, 14.6, 2.6), (s * 11, 14.6, .4), (s * 7.8, 14.4, -.4)], .7, '#DCE6EC', n=10, m=6, art='metall')
    with Teil('maus_koch', staerke=.5) as t:
        t.zyl(0, 11.2, 1, 5.3, 4.9, 4, '#FFFFFF', r=.5); t.weich([(0, 17.5, 1, 4.6, '#FFFFFF')] + [(math.cos(a) * 4, 16.6, 1 + math.sin(a) * 4, 3.2, '#FFFFFF') for a in np.arange(6) * math.pi / 3], fein=.06, dreiecke=500)


def menschen():
    """Mensch 80 hoch, Füße im Nullpunkt, schaut nach +z. Platzhalter: haut, hemd, haar, hose"""
    for beine in (1, 0):
        with Teil('mensch' if beine else 'mensch_halb', ao=.14, staerke=.6) as t:
            w = '#FFFFFF'
            if beine:
                for s in (-1, 1): t.rohr([(s * 5.4, 27, 0), (s * 5.9, 15, .8), (s * 6, 5, 0)], [5.6, 4.7, 4.2], '@hose', n=5, m=9); t.weich([(s * 6.3, 2.7, .4, 4, w, (1, .8, 1)), (s * 6.6, 2.1, 5.6, 3.9, w, (1, .68, 1.2))], '#4B2A14', fein=.08, dreiecke=120); t.kasten(s * 6.4, 0, 3, 8, 1.3, 14.4, '#2A1710', r=.6)
            t.weich([(0, 31, 0, 11.4, w, (1, .78, .78)), (0, 39, .4, 11.3, w, (1, 1, .78)), (0, 47, 0, 11, w, (1.06, .7, .76))], '@hemd', fein=.055, dreiecke=400); t.zyl(0, 51, 0, 4, 4.6, 6, '@haut', n=12); t.ring(0, 53, 0, 5, 1.3, '@hemd*.8', rx=math.pi / 2, n=14, m=5)
            for s in (-1, 1):
                t.rohr([(s * 10.4, 48.5, 0), (s * 15, 41, .8), (s * 16.6, 32.5, 4.6)], [4.2, 3.9, 3.5], '@hemd', n=6, m=9); t.ring(s * 16.6, 32.2, 4.8, 3.3, .7, '@hemd*.8', rx=math.pi / 2 - .35, n=10, m=5); t.weich([(s * 16.9, 29, 6.2, 3.5, w, (.85, 1.1, .8)), (s * 15.2, 29.6, 8.2, 1.3, w, (1, 1.5, 1))], '@haut', fein=.09, dreiecke=100)
            t.weich([(0, 66, 0, 12.3, w, (1, 1, .97)), (-5.5, 61.5, 4.6, 6.6, w), (5.5, 61.5, 4.6, 6.6, w), (0, 58.6, 4, 6.2, w, (1, .8, 1)), (0, 64.2, 12.2, 2, w, (1, .9, .9))] + [(s * 12.2, 64.6, -.4, 2.9, w, (.55, 1.1, .9)) for s in (-1, 1)], '@haut', fein=.04, glaetten=3, dreiecke=620)
            for s in (-1, 1):
                t.kugel(s * 4.5, 67, 11, 1.65, '#2B170A', n=9, m=6, sy=1.25, sz=.55, art='glanz'); t.kugel(s * 4.1, 67.9, 11.8, .5, '#FFFFFF', n=6, m=5, art='glanz'); t.kugel(s * 7.5, 61.8, 9, 2.3, '#F09A80', n=9, m=5, sz=.35, sy=.75, ry=s * .6); t.rohr([(s * 2.9, 70.5, 11.3), (s * 4.7, 71.3, 11), (s * 6.4, 70.6, 10.1)], .55, '@haar', n=6, m=5)
            t.rohr([(-3.4, 60.6, 11), (0, 59.1, 11.7), (3.4, 60.6, 11)], .6, '#8A3A24', n=10, m=5)
    def haar(name, kugeln, schnitt, drei=520):
        with Teil(name, ao=.1, staerke=.5) as t: t.weich(kugeln, ('haar', lambda P, N: .8 + .2 * np.sin(np.arctan2(P[:, 0], P[:, 2] + 4) * 16 + P[:, 1] * .3)), fein=.045, glaetten=3, dreiecke=drei)
    w = '#FFFFFF'; kappe = [(0, 69.4, -2.6, 13, w, (1, .86, .98)), (-5, 76, 5, 5.6, w, (1.2, .7, .9)), (4, 76.8, 4.6, 6, w, (1.3, .68, .9))] + [(s * 11.2, 68, -1.4, 4, w, (.55, 1.4, 1)) for s in (-1, 1)]
    haar('haar0', kappe + [(7.4, 76.6, 4, 4, w)], 0); haar('haar1', kappe + [(s * 11.4, 60, -3, 5, w, (.72, 2, .95)) for s in (-1, 1)] + [(0, 62, -9, 9, w, (1.2, 1.4, .5))], 0, 640); haar('haar2', kappe + [(0, 81.4, -6, 6, w)], 0, 600)
    with Teil('mensch_schuerze', staerke=.4) as t:
        t.platte(rund2d([(-8, 24), (8, 24), (7.4, 42), (5, 49), (-5, 49), (-7.4, 42)], 1.6), 1.4, '#FFF6E0', r=.5, z=0, form=lambda P: P + np.stack([0 * P[:, 0], 0 * P[:, 0], 10.9 - P[:, 0] ** 2 * .035], 1)); t.kasten(0, 30, 10.3, 7, 6, 2.6, '#F0E2C2', r=.4)
    with Teil('mensch_muetze', staerke=.5) as t: t.zyl(0, 74, 0, 11.4, 11, 6, '#FFFFFF', r=.8, n=26); t.weich([(0, 84, 0, 9.5, w, (1, .7, 1))] + [(math.cos(a) * 7.5, 83.4, math.sin(a) * 7.5, 6.4, w, (1, .84, 1)) for a in np.arange(7) * math.tau / 7], '#FFFFFF', fein=.05, dreiecke=520)


def baeume():
    """Baum 100 hoch, drei Sorten"""
    for fern in ('', '_f'):
      for i, (a, b) in enumerate([('#2F7534', '#86C95C'), ('#3E8040', '#9AD266'), ('#2A6B33', '#72B954')]):
        r = np.random.default_rng(i + 4)
        with Teil(f'baum{i}{fern}', ao=.22, staerke=.78) as t:
            t.rohr([(0, 0, 0), (.8, 18, .6), (-.6, 36, 0), (0, 58, 0)], [5.6, 3.6, 3, 1.8], lambda P, N: misch('#5E3A20', '#9A6A3E', .5 + .5 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 7 + P[:, 1] * .12)), n=3 if fern else 12, m=6 if fern else 10)
            for s, h in ((-1, 34), (1, 40)): t.rohr([(0, h, 0), (s * 7, h + 9, s * 2), (s * 13, h + 20, s * 3)], [2, 1.5, .9], '#7A4E2A', n=2 if fern else 6, m=4 if fern else 6)
            K = [(0, 74, 0, 23)] + [(math.cos(k * 1.257 + i) * 17, 61 + r.uniform(-4, 5), math.sin(k * 1.257 + i) * 16, r.uniform(14.5, 18.5)) for k in range(5)] + [(r.uniform(-5, 5), 87, r.uniform(-4, 4), 14)]
            def form(P): n = rauschen(P / 3.4, i + 2, 2); q = P - [0, 70, 0]; l = np.linalg.norm(q, axis=1)[:, None]; return P + q / np.maximum(l, 1) * n[:, None] * 2.4
            t.weich([(*k, '#FFFFFF') for k in K], lambda P, N: misch(a, b, .42 + (P[:, 1] - 66) / 60 + N[:, 1] * .28 + rauschen(P / 2.6, 5, 2) * .2), fein=.05, glaetten=2, dreiecke=420 if fern else 1500, form=form, glatt=180)


def teigi():
    with Teil('teigi_hand', staerke=.4) as t: t.weich([(0, 0, 0, 5, '#FFE9B8', (1, .95, .8)), (3.9, 2.6, 1, 2.1, '#FFE9B8', (1, 1.5, 1)), (-2.6, -4, .6, 2.3, '#FFE9B8', (.9, 1.3, .9)), (.2, -4.8, .6, 2.4, '#FFE9B8', (.9, 1.3, .9)), (2.8, -3.9, .6, 2.2, '#FFE9B8', (.9, 1.3, .9))], fein=.07, dreiecke=420, art='glanz')
    with Teil('teigi_schuh', ao=.2, staerke=.5) as t: t.weich([(0, .6, -3.4, 5, '#8E4A22', (1, .9, 1)), (0, -.4, 4, 5.8, '#A85C2C', (1.02, .72, 1.15))], fein=.06, dreiecke=420, art='glanz'); t.weich([(0, -3.6, -3, 5.4, '#FFF3DA', (1.02, .32, 1.05)), (0, -3.6, 4.4, 6, '#FFF3DA', (1.06, .29, 1.18))], fein=.06, dreiecke=240); t.rohr([(-2.8, 2.9, 1.6), (0, 4, 1.8), (2.8, 2.9, 1.6)], .6, '#FFC72C', n=8, m=6); t.ring(0, 4, -3.6, 3.7, .9, '#FFF3DA', rx=math.pi / 2, n=18, m=6)


def bilder():
    """Fein-Struktur für Holz und Kruste (nahtlos, 256 × 256, grau)"""
    n = 256; y, x = np.mgrid[0:n, 0:n] / n * 2 * math.pi; r = np.random.default_rng(8)
    def welle(fx, fy, k): return sum(np.sin(r.integers(-fx, fx + 1) * x + r.integers(1, fy + 1) * y + r.random() * 6.28) for _ in range(k)) / math.sqrt(k / 2)
    wurf = welle(2, 3, 6) * .55; h = .5 * np.sin(y * 9 + wurf * 2.4) + .32 * np.sin(y * 22 + wurf * 4 + welle(1, 4, 5)) + .18 * welle(3, 60, 24); korn_ = r.random((n, n)); korn_ = sum(np.roll(korn_, i, 1) for i in range(14)) / 14; h = h * .42 + (korn_ - .5) * 2.2; BILDER['holz'] = np.clip(214 + h * 30, 120, 255)
    g = r.random((n, n)); f = np.fft.fft2(g); ky, kx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij'); k = np.hypot(kx, ky); a = np.real(np.fft.ifft2(f * np.exp(-((k - 12) / 8) ** 2))); b = np.real(np.fft.ifft2(f * np.exp(-((k - 44) / 22) ** 2))); a /= a.std(); b /= b.std(); blase = np.clip(a - 1.1, 0, 2); BILDER['kruste'] = np.clip(222 + a * 7 + b * 9 - blase * 26, 110, 255)
    fein = r.random((n, n)) - .5; rund = np.real(np.fft.ifft2(np.fft.fft2(r.random((n, n))) * np.exp(-((k - 20) / 9) ** 2))); rund /= rund.std(); flach = np.real(np.fft.ifft2(np.fft.fft2(r.random((n, n))) * np.exp(-((k - 3) / 2) ** 2))); flach = (flach - flach.mean()) / flach.std(); BILDER['stein'] = np.round(np.clip(226 + flach * 5 + b * 4 + fein * 8 - np.clip(rund - 1.5, 0, 1.5) * 48, 110, 254) / 2) * 2


def alles():
    backwaren(); sack(); kisten(); korn(); maus(); menschen(); baeume(); teigi(); bilder()
