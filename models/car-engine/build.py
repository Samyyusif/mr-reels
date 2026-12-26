#!/usr/bin/env python3
"""Toyota 4A-FE geometry -> engine.glb.   pip install cadquery ; python3 build.py [part ...]

Millimetres. X: front (belt side) is negative. Y: up. Z: exhaust side is positive. Origin: crankshaft axis, middle main bearing.
Sources are listed at the top of scene.js. M = measured from the two factory section drawings (about 2 mm accuracy). E = estimated.
"""
import json, math, os, pickle, struct, sys
import cadquery as cq
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get('CACHE', '/tmp/engine-cache'); os.makedirs(CACHE, exist_ok=True)
BORE, STROKE, ROD, CH = 81.0, 77.0, 122.0, 29.0
PITCH = 87.5; XC = [-131.25, -43.75, 43.75, 131.25]; XM = [-175, -87.5, 0, 87.5, 175]
DECK = 190.9; HB = 192.1  # block top, head bottom (M)
CY, CZ = 307.0, 37.0      # camshaft centres (M)
TILT = 11.15              # half of the valve angle (M)
VX = 16.4                 # valve offset from the cylinder centre along X (M)
F, B = -193.0, 198.0      # block front and rear faces (M)
c_, s_ = math.cos(math.radians(TILT)), math.sin(math.radians(TILT))
V = cq.Vector


# ---------- helpers ----------
def box(x0, x1, y0, y1, z0, z1): return cq.Solid.makeBox(x1 - x0, y1 - y0, z1 - z0, V(x0, y0, z0))
def cyl(p, d, r, h): return cq.Solid.makeCylinder(r, h, V(*p), V(*d))
def cx(x0, x1, y, z, r): return cyl((x0, y, z), (1, 0, 0), r, x1 - x0)
def extx(zy, x0, x1): return cq.Workplane('YZ', origin=(x0, 0, 0)).polyline([(y, z) for z, y in zy]).close().extrude(x1 - x0).val()
def extz(xy, z0, z1): return cq.Workplane('XY', origin=(0, 0, z0)).polyline(xy).close().extrude(z1 - z0).val()
def fuse(*a): a = [x for x in a if x is not None]; return a[0].fuse(*a[1:]).clean() if len(a) > 1 else a[0]
def cut(a, *b): return a.cut(*b) if b else a
def rev(rh): return cq.Workplane('XY').polyline(rh).close().revolve(360, (0, 0, 0), (0, 1, 0)).val()  # (radius, height) about Y
def along_x(s, x=0, y=0, z=0): return s.rotate(V(0, 0, 0), V(0, 0, 1), -90).translate(V(x, y, z))        # Y axis -> +X
def poly(n, r, rot=0): return [(r * math.cos(rot + i * 2 * math.pi / n), r * math.sin(rot + i * 2 * math.pi / n)) for i in range(n)]
def hexbolt(x, y, z, d, af, h):  # head on a face, axis d
    w = cq.Workplane(cq.Plane((x, y, z), (0, 0, 1) if abs(d[2]) < .5 else (1, 0, 0), d)).polygon(6, af / math.cos(math.pi / 6)).extrude(h).val(); return w
def sweep(pts, r, r2=None):
    p = cq.Workplane('XY').spline([V(*q) for q in pts]); t = V(*pts[1]) - V(*pts[0]); pl = cq.Plane(pts[0], None if abs(t.normalized().x) < .9 else (0, 1, 0), t)
    o = cq.Workplane(pl).circle(r).sweep(p, isFrenet=False).val(); return o
def valve_frame(s, side, dist, x=0):
    """Local +Y points from the valve head up to the cam; origin sits `dist` below the cam centre on the valve axis. side +1 exhaust."""
    return s.rotate(V(0, 0, 0), V(1, 0, 0), TILT * side).translate(V(x, CY - dist * c_, side * (CZ - dist * s_)))
def gear_pts(n, m, k=3):
    al = math.radians(20); rp = n * m / 2; rb = rp * math.cos(al); ra = rp + m; rf = rp - 1.25 * m; inv = lambda a: math.tan(a) - a; out = []
    half = lambda q: math.pi / (2 * n) * .985 + inv(al) - (inv(math.acos(rb / q)) if q > rb else 0); r0 = max(rb, rf); fl = ([(rf, half(rb))] if rf < rb else []) + [(r0 + (ra - r0) * i / k, half(r0 + (ra - r0) * i / k)) for i in range(k + 1)]
    for i in range(n):
        c = i * 2 * math.pi / n
        for q, h in fl: out.append((q * math.cos(c - h), q * math.sin(c - h)))
        for q, h in reversed(fl): out.append((q * math.cos(c + h), q * math.sin(c + h)))
    return out
def pulley_pts(n, ro, ri, land=.52):
    out = []
    for i in range(n):
        a = i * 2 * math.pi / n; w = 2 * math.pi / n
        for r, f in ((ro, -land / 2), (ro, land / 2), (ri, land / 2 + .1), (ri, 1 - land / 2 - .1)): out.append((r * math.cos(a + f * w), r * math.sin(a + f * w)))
    return out
def prism_x(pts, x0, x1): return extx([(z, y) for y, z in pts], x0, x1)  # pts are (y, z)
def halves(s):
    return s.intersect(box(-500, 500, -500, 500, -500, 0)), s.intersect(box(-500, 500, -500, 500, 0, 500))


# ---------- block ----------
def block():
    up = box(F, B, 68, DECK, -60, 60)
    skirt = [(60, 100), (68, 78), (83, 30), (86, -38), (95, -44), (95, -52)]; outer = extx([(-z, y) for z, y in reversed(skirt)] + skirt, F, B); body = fuse(up, outer)
    inner = [(50, 68), (66, 58), (77, 26), (80, -38), (80, -60)]; cav = [(-z, y) for z, y in reversed(inner)] + inner
    cuts = [extx(cav, (F if i == 0 else XM[i - 1] + 10) + (8 if i == 0 else 0), (XM[i] - 10) if i < 5 else B - 8) for i in range(1, 5)]
    # bulkheads end at the crank centre line between the caps; beside them the skirt goes on down
    cuts += [box(x - 10.01, x + 10.01, -60, 0, -80, 80) for x in XM[1:4]] + [box(F + 8, XM[0] + 10.01, -60, 0, -80, 80), box(XM[4] - 10.01, B - 8, -60, 0, -80, 80)]
    cuts += [box(F - 1, F + 9, -60, 0, -47, 47), box(B - 9, B + 1, -60, 0, -47, 47)]
    cuts += [cyl((x, 40, 0), (0, 1, 0), BORE / 2, 200) for x in XC]
    # cylinders stand down into the crankcase
    barrel = fuse(*[cyl((x, 67.5, 0), (0, 1, 0), 46.5, 37) for x in XC]); barrel = cut(barrel, *[cyl((x, 40, 0), (0, 1, 0), BORE / 2, 200) for x in XC])
    jo = fuse(*[cyl((x, 100, 0), (0, 1, 0), 55, 83) for x in XC]); ji = fuse(*[cyl((x, 90, 0), (0, 1, 0), 46.5, 110) for x in XC]); cuts.append(jo.cut(ji))
    cuts += [cx(F - 1, B + 1, 0, 0, 26.02)]
    cuts += [cyl((x + 50.7 * math.cos(math.radians(a)), 180, 50.7 * math.sin(math.radians(a))), (0, 1, 0), 3.6, 20) for x in XC for a in (62, 90, 118, 242, 270, 298)]
    cuts += [cyl((x, 140, z), (0, 1, 0), 5, 60) for x in XM for z in (-44.5, 44.5)]
    # main oil gallery on the exhaust side, one drilling to each main bearing (M)
    boss = cx(F, B, 53, 76, 11); d = V(0, 53 - 20, 76 - 15); cuts += [cx(F - 1, B - 6, 53, 76, 5.4)] + [cyl((x, 18, 13), (0, d.y, d.z), 3, 72) for x in XM]
    add = [boss]
    for x in (-87.5, 0, 87.5): add += [extx([(60, 175), (66, 120), (89, -44), (80, -44), (58, 120)], x - 3, x + 3), extx([(-60, 175), (-58, 120), (-80, -44), (-89, -44), (-66, 120)], x - 3, x + 3)]
    for x in (XC[0], XC[1], XC[2], XC[3]):
        add.append(cyl((x, 142, 58), (0, 0, 1), 20, 6)); cuts.append(cyl((x, 142, 54), (0, 0, 1), 16, 7.5))
    # rear flange towards the gearbox
    bell = extx([(-108, -52), (-112, 20), (-104, 92), (-78, 150), (-60, 176), (60, 176), (78, 150), (104, 92), (112, 20), (108, -52)], B - 8, B); add.append(bell); cuts += [cx(186.3, B + 1, 0, 0, 46)]
    cuts += [cx(B - 9, B + 1, y, z, 5.5) for z, y in ((-98, 10), (98, 10), (-90, 90), (90, 90), (-66, 150), (66, 150))]
    body = cut(fuse(body, *add), *cuts); return fuse(body, barrel)


def caps():
    out = []
    for x in XM:
        c = extx([(-46, 0), (-46, -26), (-36, -36), (-20, -46), (20, -46), (36, -36), (46, -26), (46, 0)], x - 10, x + 10); c = cut(c, cx(x - 11, x + 11, 0, 0, 26.02)); out.append(c)
        out += [hexbolt(x, -34, z, (0, -1, 0), 14, 11) for z in (-36.5, 36.5)]
    return out


def mainbearings():
    out = []
    for x in XM:
        r = cut(cx(x - 9.5, x + 9.5, 0, 0, 26), cx(x - 10, x + 10, 0, 0, 24.03)); g = cut(cx(x - 1.8, x + 1.8, 0, 0, 25.2), cx(x - 2, x + 2, 0, 0, 23)); up = cut(r.intersect(box(x - 20, x + 20, .25, 40, -40, 40)), g, cyl((x, 0, 0), (0, 33, 61), 2.6, 40)); lo = r.intersect(box(x - 20, x + 20, -40, -.25, -40, 40)); out += [up, lo]
    for s in (-1, 1):
        a, b = sorted((s * 10.03, s * 12.45)); w = cut(cx(a, b, 0, 0, 33), cx(a - 1, b + 1, 0, 0, 26.2)); out += [w.intersect(box(-20, 20, .4, 40, -40, 40)), w.intersect(box(-20, 20, -40, -.4, -40, 40))]
    return out


# ---------- crank train ----------
def crank():
    R = STROKE / 2; parts = [cx(x - 12.6, x + 12.6, 0, 0, 24) for x in XM]; dirs = [1, -1, -1, 1]
    for x, d in zip(XC, dirs):
        parts.append(cx(x - 13.1, x + 13.1, d * R, 0, 20))
        for a, b in ((x - 31.25, x - 13), (x + 13, x + 31.25)):
            arm = fuse(cx(a, b, d * R, 0, 27.5), extx([(-27, d * 42), (27, d * 42), (35, d * 4), (35, -d * 8), (-35, -d * 8), (-35, d * 4)], a, b))
            w = cx(a, b, 0, 0, 63).intersect(extx([(-36, d * 3), (36, d * 3), (60, -d * 13), (60, -d * 64), (-60, -d * 64), (-60, -d * 13)], a, b))
            parts.append(fuse(arm, w))
            # raised collars beside the journals leave room for the fillet
            m = a if a < x - 20 else b; parts.append(cx(min(m, m - 1.0) if a < x - 20 else m, m if a < x - 20 else m + 1.0, 0, 0, 29))
    parts += [cx(-236, -187, 0, 0, 19), cx(-292, -236, 0, 0, 14.5), cx(187, 207, 0, 0, 41)]
    s = fuse(*parts); holes = []
    for x, d, m in ((XC[0], 1, XM[0]), (XC[1], -1, XM[1]), (XC[2], -1, XM[3]), (XC[3], 1, XM[4])):
        v = V(x - m, d * R, 0); u = v.normalized(); p = V(m, 0, 0) - u * 40; holes.append(cyl(p.toTuple(), u.toTuple(), 2.8, v.Length + 40 + 36))
    holes += [cx(195, 208, 0, 0, 15)] + [cx(190, 208, 30 * math.cos(a), 30 * math.sin(a), 4.5) for a in [i * math.pi / 3 for i in range(6)]] + [cx(-293, -262, 0, 0, 6), box(-292, -240, 12.2, 16, -2.5, 2.5)]
    return cut(s, *holes)


def flywheel():
    p = [(16, 207), (128, 207), (128, 233), (118, 233), (118, 231), (74, 231), (74, 219), (16, 219)]; d = along_x(rev([(r, x) for r, x in p]))
    g = cut(prism_x(pulley_pts(110, 132, 129.2, .4), 221, 231), cx(220, 232, 0, 0, 127.5)); holes = [cx(200, 240, 30 * math.cos(a), 30 * math.sin(a), 5) for a in [i * math.pi / 3 for i in range(6)]] + [cx(200, 240, 55 * math.cos(a), 55 * math.sin(a), 8) for a in [(i + .5) * math.pi / 3 for i in range(6)]]
    return [cut(d, *holes), g] + [hexbolt(219, 30 * math.cos(a), 30 * math.sin(a), (1, 0, 0), 14, 7) for a in [i * math.pi / 3 for i in range(6)]]


def grooves(r, x0, x1, n=6, depth=3):
    """ribbed belt pulley profile (radius, x)"""
    w = (x1 - x0) / n; out = []
    for i in range(n): out += [(r - depth, x0 + i * w), (r, x0 + (i + .35) * w), (r, x0 + (i + .65) * w)]
    return out + [(r - depth, x1)]


def crankpulley():
    o = along_x(rev([(53, -293)] + [(65, -293), (65, -289)] + grooves(65, -289, -267) + [(65, -267), (65, -262), (53, -262)])); h = along_x(rev([(14.6, -292), (24, -292), (24, -282), (50, -282), (50, -290), (52, -290), (52, -264), (50, -264), (50, -274), (24, -274), (24, -248), (14.6, -248)]))
    h = cut(h, *[cx(-300, -240, 37 * math.cos(a), 37 * math.sin(a), 8) for a in [i * math.pi / 2 for i in range(4)]]); rub = cut(cx(-289, -265, 0, 0, 53), cx(-290, -264, 0, 0, 52)); return [o, h, rub, cx(-296, -292, 0, 0, 15), hexbolt(-296, 0, 0, (-1, 0, 0), 19, 11)]


def rod():
    w = 10.85; big = fuse(cx(-w, w, 0, 0, 29), box(-8.5, 8.5, -17, 17, -32, 32)); sm = cx(-w, w, ROD, 0, 14.5); shank = extx([(-15, 20), (15, 20), (10, ROD - 10), (-10, ROD - 10)], -8, 8); s = fuse(big, sm, shank)
    pk = [(-9.5, 36), (9.5, 36), (5.8, ROD - 19), (-5.8, ROD - 19)]; s = cut(s, cx(-20, 20, 0, 0, 20.05), cx(-20, 20, ROD, 0, 9), extx(pk, 2.3, 20), extx(pk, -20, -2.3), box(-20, 20, -.35, .35, -40, -21.6), box(-20, 20, -.35, .35, 21.6, 40), cut(cx(-20, 20, 0, 0, 21.55), cx(-20, 20, 0, 0, 21.35)))
    s = cut(s, cyl((0, 14, 0), (0, .8, .6), 1.3, 30)); bolts = [hexbolt(0, -17, z, (0, -1, 0), 12, 8) for z in (-26, 26)] + [cyl((0, 17, z), (0, 1, 0), 5.5, 5) for z in (-26, 26)]; return [s] + bolts


RY = [(22.9, 21.4), (17.9, 16.4), (13.9, 11.1)]  # ring grooves above the pin (E)
def piston():
    r = 40.47; g = 36.3; p = [(0, CH), (r - .5, CH)]
    for a, b in RY: p += [(r - .3, a), (g, a), (g, b), (r - .3, b)]
    p += [(r, 10), (r, -28), (0, -28)]; s = rev(p); s = cut(s, cyl((0, -40, 0), (0, 1, 0), 34.6, 61))
    s = cut(s, box(27.5, 60, -40, 7.5, -60, 60), box(-60, -27.5, -40, 7.5, -60, 60))
    tr = extz([(-60, -40), (-60, 7.5), (-27.4, 7.5), (-20, -40)], -60, 60); s = cut(s, tr, tr.mirror('YZ'))
    inside = cyl((0, -24, 0), (0, 1, 0), 39, 47); add = []
    for k in (-1, 1):
        a, b = sorted((k * 12.5, k * 27.4)); add += [cx(a, b, 0, 0, 13.6), box(a, b, 0, 21.5, -10, 10)]; a, b = sorted((k * 22, k * 26.5)); add.append(box(a, b, -14, 21.5, -39, 39).intersect(inside))
    s = cut(fuse(s, *add), cx(-50, 50, 0, 0, 9))
    # valve reliefs, on the real valve axes
    top = ROD + STROKE / 2
    for side, rr in ((-1, 16), (1, 14)):
        for x in (-VX, VX): s = cut(s, valve_frame(cyl((0, 0, 0), (0, 1, 0), rr, 30), side, 110.95 + 6.6, x).translate(V(0, -top, 0)))
    s = cut(s, *[cyl((0, 12.5, 0), (math.cos(a), 0, math.sin(a)), 1.2, 50) for a in [i * math.pi / 5 + .3 for i in range(10)]]); return s


def pin(): return cut(cx(-30.5, 30.5, 0, 0, 8.98), cx(-31, 31, 0, 0, 5))
def rings():
    out = []; gap = lambda a: box(30, 50, -50, 50, -.6, .6).rotate(V(0, 0, 0), V(0, 1, 0), a)
    for (a, b), ang in zip(RY[:2], (20, 200)): out.append(cut(rev([(37, b + .05), (40.5, b + .05), (40.5, a - .05), (37, a - .05)]), gap(ang)))
    a, b = RY[2]
    for lo, hi, an in ((b + .05, b + .55, 110), (a - .55, a - .05, 290)): out.append(cut(rev([(37.4, lo), (40.5, lo), (40.5, hi), (37.4, hi)]), gap(an)))
    ex = rev([(37.2, b + .6), (39.7, b + .6), (39.7, a - .6), (37.2, a - .6)]); out.append(cut(ex, *[box(36, 41, b + .9, a - .9, -1.6, 1.6).rotate(V(0, 0, 0), V(0, 1, 0), i * 15) for i in range(24)])); return out


# ---------- head ----------
def port(side, x, xs):
    d = lambda k: (x + xs, CY - k * c_, side * (CZ - k * s_)); zf = 62; r = 12.3 if side < 0 else 10.8; yf = 229 if side < 0 else 219.5; dx = 8.2 if side < 0 else 7
    a = d(107); b = d(97); p = [a, b, (x + xs * .96, (218 if side < 0 else 214), side * 27), (x + xs * .72, yf - (4 if side < 0 else 0), side * 43), (x + math.copysign(dx, xs), yf, side * (zf + 1))]
    return sweep(p, r)


def head():
    y1 = 300; s = fuse(box(F, 209, HB, y1, -62, 62), box(F, -166, 258, y1, -82, 82), cx(-207, F, CY, CZ, 20).intersect(box(-300, 300, 0, y1 + 7, -99, 99)))
    cuts = [box(-162, 203, 280, 400, -57.6, 57.6), box(F + 4, -168, 264, 400, -78.5, 78.5), box(-170, -160, 272, 400, -52, 52)]
    for x in XC:
        k = 7.9; ap = 198.2 + 15.6 * s_ / c_; ch = extx([(-40, HB - 1), (-40, ap - 40 * s_ / c_), (0, ap), (40, ap - 40 * s_ / c_), (40, HB - 1)], x - 41, x + 41).intersect(cyl((x, 180, 0), (0, 1, 0), 39.2, 60)); cuts.append(ch)
        cuts += [cyl((x, 195, 0), (0, 1, 0), 7.02, 30), cyl((x, 219, 0), (0, 1, 0), 11.6, 90)]
        for side, rv in ((-1, 14.75), (1, 12.75)):
            for xs in (-VX, VX):
                X = x + xs; rt = rv - 2.3
                cuts += [valve_frame(rev([(0, 0), (rv + .3, 0), (rv + .3, 1.2), (rt, 3.4), (rt, 6), (0, 6)]), side, 110.95, X), port(side, x, xs), valve_frame(cyl((0, 0, 0), (0, 1, 0), 3.05, 70), side, 105, X), valve_frame(cyl((0, 0, 0), (0, 1, 0), 14.05, 50), side, 61.7, X)]
    # cooling jacket: over the bore bridges, and the wedge between intake and exhaust ports
    for x in XM[1:4]: cuts += [box(x - 11.5, x + 11.5, 207, 256, -34, 34), box(x - 11, x + 11, 238, 268, -56, -50), box(x - 11, x + 11, 238, 268, 50, 56)]
    cuts += [box(F + 7, -166, 205, 250, -40, 40)]
    for a, b in zip(XC[:-1], XC[1:]): cuts.append(extx([(-12, 252), (12, 252), (3, 219), (-3, 219)], a + 14.5, b - 14.5))
    cuts += [cyl((x, HB - 1, z), (0, 1, 0), 5.6, 100) for x in XM for z in (-44.5, 44.5)] + [cyl((x + 50.7 * math.cos(math.radians(a)), HB - 1, 50.7 * math.sin(math.radians(a))), (0, 1, 0), 3.4, 12) for x in XC for a in (62, 90, 118, 242, 270, 298)]
    cuts += [cx(195, 210, 225, 32, 13), cx(195, 210, 215, -30, 13)]
    s = cut(s, *cuts); add = []
    for z in (-CZ, CZ):
        for x in XC: add.append(cut(box(x - 7, x + 7, 279, CY, z - 18, z + 18), *[valve_frame(cyl((0, 0, 0), (0, 1, 0), 14.05, 50), 1 if z > 0 else -1, 61.7, x + q) for q in (-VX, VX)]))
        add.append(box(-206, F + 6, 262, CY, z - 20, z + 20) if z > 0 else box(-168.5, -162.5, 262, CY, z - 20, z + 20))
    for x in XC: add.append(cut(cyl((x, 276, 0), (0, 1, 0), 13.6, 70), cyl((x, 270, 0), (0, 1, 0), 11.6, 90)))
    s = fuse(s, *add); s = cut(s, cx(-210, 200, CY, -CZ, 11.6), cx(-210, 200, CY, CZ, 11.6), cx(-215, F + 7, CY, CZ, 12.6))
    # injector bosses above the intake ports
    for x in XC: s = cut(fuse(s, cyl((x, 242, -50), (0, .77, -.637), 13, 18)), cyl((x, 232, -41.7), (0, .77, -.637), 7.2, 50))
    return s


def camcaps():
    out = []
    for z in (-CZ, CZ):
        for x, w in [(x, 7) for x in XC] + [(-196.5 if z > 0 else -165.5, 9.5 if z > 0 else 3)]:
            r = 11.6 if w == 7 or z < 0 else 12.6; c = extx([(z - 18, CY), (z + 18, CY), (z + 18, CY + 9), (z + 10, CY + 17), (z - 10, CY + 17), (z - 18, CY + 9)], x - w, x + w); out += [cut(c, cx(x - 20, x + 20, CY, z, r))]
            if w > 2: out += [hexbolt(x, CY + 9, z + q, (0, 1, 0), 8, 7) for q in (-14, 14)]
    return out


def gasket():
    s = box(F, B, DECK, HB, -61, 61); s = cut(s, *[cyl((x, 180, 0), (0, 1, 0), 41.3, 30) for x in XC], *[cyl((x, 180, z), (0, 1, 0), 5.8, 30) for x in XM for z in (-44.5, 44.5)], *[cyl((x + 50.7 * math.cos(math.radians(a)), 180, 50.7 * math.sin(math.radians(a))), (0, 1, 0), 2.6, 30) for x in XC for a in (62, 90, 118, 242, 270, 298)])
    return [s] + [cut(cyl((x, DECK - .15, 0), (0, 1, 0), 43, 1.5), cyl((x, 180, 0), (0, 1, 0), 40.9, 30)).intersect(box(x - 43.7, x + 43.7, 180, 200, -50, 50)) for x in XC]
def headbolts(): return [fuse(cyl((x, 143, z), (0, 1, 0), 4.9, 137), cyl((x, 280, z), (0, 1, 0), 10, 2.5), hexbolt(x, 282, z, (0, 1, 0), 12, 9)) for x in XM for z in (-44.5, 44.5)]


# flat follower cam: constant acceleration ramps, lift 7.26 / 6.96 from the lobe heights 35.26 / 34.96 on a 28 mm base circle (E)
def lift(phi, L, H=61.0):
    p = abs(math.radians(phi)); h = math.radians(H); am = 17.0 * L / 7.26; v = 2 * L / h; p2 = v / am; p1 = h - p2; ap = v / p1
    if p >= h: return 0, 0
    if p <= p2: return L - am * p * p / 2, -am * p * (1 if phi >= 0 else -1)
    q = h - p; return ap * q * q / 2, -ap * q * (1 if phi >= 0 else -1)
def lobe(nose, L):
    pts = []; N = 72
    for i in range(N):
        a = i * 360 / N; d = (a + 180) % 360 - 180; l, dl = lift(d, L); t = math.radians(d); r = 14 + l; x = r * math.cos(t) - dl * math.sin(t); y = r * math.sin(t) + dl * math.cos(t); n = math.radians(nose); pts.append((x * math.cos(n) - y * math.sin(n), x * math.sin(n) + y * math.cos(n)))
    return pts
FIRE = [0, 540, 180, 360]
def cam(side):
    L = 6.96 if side > 0 else 7.26; parts = [cx(-188.5 if side < 0 else -224, 192, 0, 0, 10.2)]
    for x, f in zip(XC, FIRE):
        n = 180 + TILT - (f + 250) / 2 if side > 0 else 180 - TILT + (f + 464) / 2; parts.append(cx(x - 7.4, x + 7.4, 0, 0, 11.48)); parts += [prism_x(lobe(n, L), x + q - 6.6, x + q + 6.6) for q in (-VX, VX)]
    parts.append(cx(-206, -187, 0, 0, 12.48) if side > 0 else cx(-169.5, -162, 0, 0, 11.48)); parts.append(prism_x(poly(6, 13.8), -94, -84))
    s = fuse(*parts); s = cut(s, cx(-230, 193, 0, 0, 3.2)); rot = 0 if side > 0 else 180 / 37  # half a pitch, so the two gears mesh
    g = cut(prism_x(gear_pts(37, 2), -185, -174).rotate(V(0, 0, 0), V(1, 0, 0), rot), cx(-186, -173, 0, 0, 9), *[cx(-186, -173, 23 * math.cos(a), 23 * math.sin(a), 6) for a in [i * math.pi / 3 for i in range(6)]]); out = [s, g]
    if side < 0: out.append(cut(prism_x(gear_pts(37, 2, 1), -173.4, -170.4).rotate(V(0, 0, 0), V(1, 0, 0), rot), cx(-180, -165, 0, 0, 14)))
    return out


def valve(side):
    r, L = (14.75, 91.45) if side < 0 else (12.75, 91.9); st = 2.985; p = [(0, 0), (r, 0), (r, 1.2), (r - 2.4, 3.6)]
    r0 = r - 2.4
    for i in range(1, 7): t = i / 6; p.append((st + (r0 - st) * (1 - t) ** 2.4, 3.6 + 13 * t))
    p += [(st, L - 7), (st - .7, L - 6.6), (st - .7, L - 5.2), (st, L - 4.8), (st, L - .4), (st - .4, L), (0, L)]; v = rev(p); ret = rev([(3.1, L - 8.5), (6.5, L - 8.5), (7, L - 6.2), (11.6, L - 6.2), (11.6, L - 3.8), (7.5, L - 3.8), (7, L - 2.2), (3.1, L - 2.2)]); return [v, ret]
def valve_pair(side): return [valve_frame(s, side, 110.95 + (0 if side < 0 else .45), x) for x in (-VX, VX) for s in valve(side)]
def lifter_pair(side):
    k = 38; b = rev([(0, k - 19.5), (3.5, k - 19.5), (3.5, k - 17.6), (13, k - 17.6), (13, 0), (14, 0), (14, k - 15.2), (12.8, k - 15.2), (12.8, k - 17), (0, k - 17)]); sh = cyl((0, k - 17, 0), (0, 1, 0), 12.6, 2.8); return [valve_frame(s, side, k, x) for x in (-VX, VX) for s in (b, sh)]


def cover():
    o = [(-63, 300), (-63, 336), (-54, 355), (-24, 361), (-17, 353), (17, 353), (24, 361), (54, 355), (63, 336), (63, 300)]; i = [(-59.5, 299), (-59.5, 335), (-52, 351.5), (-25, 357.3), (-18.5, 349.5), (18.5, 349.5), (25, 357.3), (52, 351.5), (59.5, 335), (59.5, 299)]
    f = [(-82, 300), (-82, 332), (-66, 352), (-24, 361), (24, 361), (66, 352), (82, 332), (82, 300)]; fi = [(-79, 299), (-79, 331), (-64, 348.5), (-24, 357.4), (24, 357.4), (64, 348.5), (79, 331), (79, 299)]
    s = fuse(extx(o, F, 209), extx(f, F, -166)); s = cut(s, extx(i, -166.5, 205.5), extx(fi, F + 3.5, -169.5), extx(i, -172, -160)); s = fuse(s, box(-166, 209, 300, 304, -67, -60), box(-166, 209, 300, 304, 60, 67))
    tb = [cut(cyl((x, 344, 0), (0, 1, 0), 15.5, 11), cyl((x, 330, 0), (0, 1, 0), 13.6, 40)) for x in XC]; s = cut(s, *[cyl((x, 330, 0), (0, 1, 0), 13.6, 40) for x in XC], box(F - 1, F + 5, 299, 325, CZ - 18.5, CZ + 18.5), cx(204, 210, CY, -CZ, 13), cyl((-110, 340, -38), (0, 1, 0), 15, 40))
    n = cut(cyl((-110, 352, -38), (0, 1, 0), 18.5, 16), cyl((-110, 340, -38), (0, 1, 0), 15, 40)); cap = cut(cyl((-110, 366, -38), (0, 1, 0), 22, 11), *[cyl((-110 + 23.5 * math.cos(a), 360, -38 + 23.5 * math.sin(a)), (0, 1, 0), 3.4, 30) for a in [i * math.pi / 5 for i in range(10)]]); return fuse(s, *tb, n, cap)


def plugs():
    out = []
    for x in XC:
        b = rev([(2.4, 200.5), (6.95, 200.5), (6.95, 219.5), (8.6, 219.5), (8.6, 222), (0, 222), (0, 200.5 + 4), (2.4, 200.5 + 4)]); h = hexbolt(0, 222, 0, (0, 1, 0), 16, 9); ins = rev([(0, 231), (6, 231), (5, 233), (5, 246), (4.2, 254), (2.2, 254), (3, 256), (3, 262), (0, 262)]); el = cyl((0, 199.6, 0), (0, 1, 0), 1.25, 8); g = fuse(box(-1.3, 1.3, 197.4, 198.7, -1.4, 5.9), box(-1.3, 1.3, 197.4, 201, 4.6, 5.9)); out += [s.translate(V(x, 0, 0)) for s in (b, h, ins, el, g)]
    return out


# ---------- breathing ----------
def intake():
    pts = [(-73, 229), (-112, 227), (-165, 225), (-203, 229), (-229, 245), (-248, 270), (-261, 300), (-268, 330)]; o, i = [], []
    for x in XC: q = [(x, y, z) for z, y in pts]; o.append(sweep(q, 18)); i.append(sweep([(x, 229.2, -60)] + q, 15))
    fl = fuse(box(-160, 160, 212, 246, -73, -64), *[cyl((x, 229, -73), (0, 0, 1), 26, 9) for x in XC]); pl = fuse(cx(-155, 152, 345, -270, 34), *o, fl); s = cut(pl, cx(-151, 148, 345, -270, 30.5), *i, cx(140, 160, 345, -270, 25), *[cyl((x + dx, 229 + dy, -80), (0, 0, 1), 4.5, 30) for x in XC for dx, dy in ((-21, 8), (21, -8))])
    tb = cut(fuse(cx(152, 205, 345, -270, 31), extx([(-302, 313), (-238, 313), (-238, 377), (-302, 377)], 152, 159)), cx(150, 210, 345, -270, 25)); pl = cx(178, 180, 345, -270, 24.7).rotate(V(179, 345, -270), V(179, 345, -269), 62); sh = cyl((179, 345, -308), (0, 0, 1), 4, 76); lev = cut(cyl((179, 345, -312), (0, 0, 1), 16, 4), box(170, 200, 325, 341, -320, -300)); return [s, tb, pl, sh, lev]


def injectors():
    d = V(0, .77, -.637); out = [];
    for x in XC:
        p = V(x, 234.3, -43.6); at = lambda k: (p + d * k).toTuple(); out += [cyl(at(0), d.toTuple(), 4, 12), cyl(at(12), d.toTuple(), 7, 12), cyl(at(24), d.toTuple(), 10.5, 26), cyl(at(50), d.toTuple(), 6, 14), box(x - 6, x + 6, -7, 7, -9, 9).rotate(V(0, 0, 0), V(1, 0, 0), -39.6).translate(V(0, *(p + d * 40 + V(0, 8, 9)).toTuple()[1:]))]
    q = p + d * 66; rail = cut(cx(-152, 160, q.y, q.z, 10), cx(-148, 156, q.y, q.z, 7)); out += [rail, cx(160, 178, q.y, q.z, 19), cx(-166, -152, q.y, q.z, 6)]; return out


def exhaust():
    o, i = [], []; col = (45, 160, 222)
    for x in XC:
        k = (45 - x); q = [(x, 219.5, 71), (x + k * .10, 217, 100), (x + k * .42, 203, 145), (x + k * .82, 182, 190), (45 + (x - 45) * .06, 160, 222)]; o.append(sweep(q, 17.5)); i.append(sweep([(x, 219.5, 60)] + q, 14.2))
    fl = fuse(box(-156, 156, 206, 233, 63, 72), *[cyl((x, 219.5, 63), (0, 0, 1), 25, 9) for x in XC]); c = cyl((45, 168, 221), (0, -1, .28), 27, 36); s = fuse(*o, fl, c, cyl((45, 135, 230), (0, -1, .28), 40, 9)); return cut(s, *i, cyl((45, 172, 220), (0, -1, .28), 22, 60), *[cyl((45 + dx, 140, 229), (0, -1, .28), 5, 30) for dx in (-32, 32)], *[cyl((x + dx, 219.5 + dy, 60), (0, 0, 1), 4.6, 20) for x in XC for dx, dy in ((-20, 9), (20, -9))])


def distributor():
    y, z = CY, -CZ; b = fuse(cx(203, 240, y, z, 24), cx(236, 292, y, z, 45), box(236, 292, y - 20, y + 60, z - 26, z + 26)); cap = along_x(rev([(0, 292), (43, 292), (43, 300), (37, 318), (0, 320)]), 0, y, z); t = [cx(312, 334, y + 25 * math.cos(a), z + 25 * math.sin(a), 6) for a in [math.pi / 4 + i * math.pi / 2 for i in range(4)]] + [cx(312, 330, y, z, 7)]; fl = extx([(z - 40, y - 12), (z + 40, y - 12), (z + 40, y + 6), (z - 40, y + 6)], 209, 216); return [fuse(b, cap, *t, fl)]
def leads():
    out = []
    for k, x in enumerate(XC):
        a = math.pi / 4 + k * math.pi / 2; e = (334, CY + 25 * math.cos(a), -CZ + 25 * math.sin(a)); zz = -5 + k * 5; out += [cyl((x, 256, 0), (0, 1, 0), 8, 92), cyl((x, 348, 0), (0, 1, 0), 14.5, 8), sweep([(x, 355, 0), (x + 4, 372, zz * .3), (x + 24, 380 + k * 1.5, zz), ((x + 290) / 2, 384 + k, zz - 10), (300, 384 - k * 2, zz - 22), (350, 362 - k * 3, e[2] * .8 - 5), (356, e[1] + 8, e[2]), (e[0] - 2, e[1], e[2])], 3.5)]
    return out


# ---------- oil ----------
def pan():
    pr = [(-233, -52), (-233, -166), (-222, -186), (-203, -195), (-78, -195), (-55, -183), (-36, -158), (-22, -134), (-8, -125), (25, -105), (105, -92), (165, -83), (188, -68), (188, -52)]
    def solid(g):
        r = cq.Workplane('XZ', origin=(0, 0, 0)).center(-22.5, 0).rect(421 - 2 * g, 176 - 2 * g).extrude(260, both=True).edges('|Y').fillet(34 - g).val()
        c = [(x + (g if x < -200 else -g if x > 150 else 0), y + (g if y < -60 else 1)) for x, y in pr]; a = extz(c, -90, 90); w = 87 - g; n = 74 - g; return a.intersect(r).intersect(extx([(-w, -40), (-w, -112), (-n, -124), (-n, -180), (-n + 14, -199), (n - 14, -199), (n, -180), (n, -124), (w, -112), (w, -40)], -300, 300))
    s = cut(solid(0), solid(2.6)); rr = lambda a, b, w, f: cq.Workplane('XZ', origin=(0, -52, 0)).center((a + b) / 2, 0).rect(b - a, 2 * w).extrude(2.6).edges('|Y').fillet(f).val(); fl = cut(rr(-240, 198, 98, 40), rr(-229, 184, 84, 31)); s = fuse(s, fl); s = cut(s, *[cyl((x, -60, z), (0, 1, 0), 3.2, 12) for x in range(-220, 190, 50) for z in (-91.5, 91.5)])
    baffle = cut(box(-229, -8, -122.5, -120.5, -72, 72), cyl((-116, -140, -5), (0, 1, 0), 36, 40), *[box(x, x + 6, -130, -110, -45, 45) for x in (-200, -180, -60, -40)]); return [s, baffle, hexbolt(-78, -180, 73, (0, 0, 1), 19, 9)]
def strainer():
    b = cut(cyl((-116, -147, -5), (0, 1, 0), 34, 3), cyl((-116, -160, -5), (0, 1, 0), 11, 40)); cup = rev([(28.5, 0), (24, -26), (20, -30), (0, -30), (0, -27), (19, -27), (22, -24), (26, 0)]).translate(V(-116, -147, -5)); cup = cut(cup, *[cyl((-116 + 7.5 * i, -190, -5 + 7.5 * j), (0, 1, 0), 2.6, 22) for i in range(-2, 3) for j in range(-2, 3) if i * i + j * j < 8]); t = sweep([(-116, -146, -5), (-118, -122, -5), (-135, -106, -4), (-165, -102, -2), (-196, -94, 0), (-211, -76, 2), (-213, -50, 3)], 9.5)
    st = [cq.Workplane(cq.Plane((-116, -146, k * 14), (1, 0, 0), (0, .69 * 1, k * .72))).rect(16, 4).extrude(118).val() for k in (-1, 1)]; return [b, cup, t] + st


E_, A_, RC, N1 = 2.6, 33.0, 5.5, 9
def rotor_in():
    pts = []; M = 360; z2 = N1 + 1
    P = [(E_ * math.cos(2 * math.pi * z2 * k / M) + A_ * math.cos(2 * math.pi * k / M), E_ * math.sin(2 * math.pi * z2 * k / M) + A_ * math.sin(2 * math.pi * k / M)) for k in range(M)]
    # rolling: outer orbits by psi, turns psi/z2 -> the curve closes after z2 orbits with N1 lobes
    P = [(E_ * math.cos(t * z2) + A_ * math.cos(t), E_ * math.sin(t * z2) + A_ * math.sin(t)) for t in [2 * math.pi * k / M for k in range(M)]]
    for k in range(M):
        (x0, y0), (x1, y1) = P[k - 1], P[(k + 1) % M]; tx, ty = x1 - x0, y1 - y0; n = math.hypot(tx, ty); pts.append((P[k][0] - ty / n * (RC + .06) * 1 if False else P[k][0] - (ty / n) * (RC + .06), P[k][1] + (tx / n) * (RC + .06)))
    return cut(prism_x(pts, -213, -199), cx(-214, -198, 0, 0, 19.1))
def rotor_out():
    r = cut(cx(-213, -199, 0, 0, 42), cx(-214, -198, 0, 0, A_ + 2 * E_ - RC + .4)); return fuse(r, *[cx(-213, -199, A_ * math.cos(a), A_ * math.sin(a), RC).intersect(cx(-213, -199, 0, 0, 41)) for a in [i * 2 * math.pi / 10 for i in range(10)]])
def oilpump():
    s = extx([(-84, -52), (84, -52), (84, -44), (62, -34), (56, 20), (40, 46), (-40, 46), (-56, 20), (-62, -34), (-84, -44)], -222, F); s = cut(s, cx(-213.4, -190, 0, E_, 42.2), cx(-230, -190, 0, 0, 19.6), box(-214, -196, -53, -30, -8, 16)); s = fuse(s, cut(cx(-227, -221, 0, 0, 29), cx(-230, -190, 0, 0, 19.6))); v = cyl((-207, -52, 66), (0, 1, 0), 9, 26); return [fuse(s, cut(cyl((-207, -54, 66), (0, 1, 0), 12, 40), v))]
def oilfilter():
    ax = lambda s: s.rotate(V(0, 0, 0), V(1, 0, 0), 90 + 5).translate(V(-20, 90, 96)); can = rev([(33, 0), (33.5, 4), (33.5, 62), (30, 70), (0, 71), (0, 69.5), (29, 68.5), (32.3, 61.5), (32.3, 4), (31.8, 1.2), (10, 1.2), (10, 0)]); st = []
    for i in range(36): a = i * math.pi / 36 * 2; st += [(28 * math.cos(a), 28 * math.sin(a)), (17 * math.cos(a + math.pi / 36), 17 * math.sin(a + math.pi / 36))]
    pl = cut(cq.Workplane('XZ', origin=(0, 6, 0)).polyline(st).close().extrude(-52).val(), cyl((0, 0, 0), (0, 1, 0), 15.5, 70)); base = cut(cyl((-20, 88, 58), (0, .05, 1), 30, 37), cyl((-20, 88, 50), (0, .05, 1), 9, 60)); return [ax(can), ax(pl), base]


# ---------- water, belts ----------
WZ, WY = -67.0, 120.0
def waterpump():
    s = fuse(cx(-217, F, WY, WZ, 38), cx(-222, -216, WY, WZ, 26), cx(-262, -216, WY, WZ, 13.5), extx([(WZ - 30, WY + 20), (WZ + 62, WY + 44), (WZ + 66, WY + 20), (WZ + 30, WY - 24)], -206, F)); s = cut(s, cx(-211, -190, WY, WZ, 33), cx(-270, -200, WY, WZ, 8.2)); neck = cut(cyl((-203, WY, WZ - 30), (0, 0, -1), 17, 26), cyl((-203, WY, WZ - 20), (0, 0, -1), 13.5, 50)); return [s, neck]
def impeller():
    d = cut(cx(-199, -196.5, 0, 0, 29), cx(-220, -190, 0, 0, 7.9)); bl = [box(-209, -198, -1.4, 1.4, 9, 29.5).rotate(V(0, 0, 9), V(1, 0, 9), 28).rotate(V(0, 0, 0), V(1, 0, 0), i * 360 / 7) for i in range(7)]; return [d, cx(-272, -195, 0, 0, 7.9), cx(-207, -198, 0, 0, 12)] + bl + [cx(-270, -266, 0, 0, 27)]
def wppulley():
    s = along_x(rev([(12, -270), (12, -274), (45, -274), (45, -292), (49, -293), (55, -293), (55, -289)] + grooves(55, -289, -267) + [(55, -267), (55, -264), (49, -264), (49, -270)])); return [cut(s, *[cx(-280, -260, 19 * math.cos(a), 19 * math.sin(a), 3.5) for a in [i * math.pi / 2 for i in range(4)]])]
def thermostat():
    y, z = 215, -30; h = cut(fuse(cx(209, 262, y, z, 28), extx([(z - 42, y - 12), (z + 34, y - 12), (z + 34, y + 12), (z - 42, y + 12)], 209, 217), cx(262, 290, y, z, 17), cyl((236, y - 6, z - 20), (0, -.25, -1), 17, 34)), cx(205, 256, y, z, 24.5), cx(250, 295, y, z, 13.5), cyl((236, y - 6, z - 20), (0, -.25, -1), 13.5, 40))
    fr = cut(cx(247, 249, y, z, 24), cx(240, 255, y, z, 16)); dv = cx(245, 247.2, y, z, 16.6); wax = fuse(cx(222, 246, y, z, 5.5), cx(214, 222, y, z, 2.5), cx(212, 214, y, z, 13)); sp = [cut(cx(x, x + 1.6, y, z, 11 + i * .8), cx(x - 1, x + 3, y, z, 9.3 + i * .8)) for i, x in enumerate((226, 230.5, 235, 239.5))]; return [h, fr, dv, wax] + sp
def inletpipe(): return [cut(sweep([(236, 200, -86), (210, 178, -96), (170, 150, -92), (90, 128, -82), (0, 123, -80), (-110, 121, -84), (-180, 120, -104), (-203, 120, -122)][:7] + [(-203, 120, -122)], 15), sweep([(236, 200, -86), (210, 178, -96), (170, 150, -92), (90, 128, -82), (0, 123, -80), (-110, 121, -84), (-180, 120, -104), (-203, 120, -122)], 12.8)), cut(fuse(cx(209, 250, 225, 32, 16.5), extx([(5, 214), (59, 214), (59, 236), (5, 236)], 209, 216)), cx(200, 255, 225, 32, 13))]
def campulley(): return [cut(fuse(cut(prism_x(pulley_pts(48, 60.4, 57.6), -245, -224), cx(-246, -223, 0, 0, 54)), cx(-238, -231, 0, 0, 55), cx(-243, -224, 0, 0, 17)), *[cx(-250, -220, 35 * math.cos(a), 35 * math.sin(a), 11.5) for a in [i * math.pi / 3 for i in range(6)]]), hexbolt(-243, 0, 0, (-1, 0, 0), 17, 9)]
def cranktiming(): return [cut(prism_x(pulley_pts(24, 29.85, 27.05), -245, -224), cx(-250, -220, 0, 0, 19.05)), cut(cx(-224, -222.5, 0, 0, 34), cx(-250, -220, 0, 0, 19.05)), cut(cx(-247.5, -246, 0, 0, 34), cx(-250, -220, 0, 0, 14.6))]
def idler(): return [cut(cx(-246, -223, 0, 0, 25), cx(-250, -240, 0, 0, 20), cx(-250, -220, 0, 0, 7)), cut(cx(-243, -224, 0, 0, 14), cx(-250, -220, 0, 0, 7)), hexbolt(-243, 0, 0, (-1, 0, 0), 14, 8), cx(-243, -215, 0, 0, 7)]
def alternator():
    y, z = 55, 150; b = along_x(rev([(0, -246), (30, -246), (52, -240), (62, -226), (62, -166), (52, -152), (0, -150)]), 0, y, z); st = cx(-212, -180, y, z, 63.5); s = cut(fuse(b, st), *[box(-245, -224, -3, 3, 36, 70).rotate(V(0, 0, 0), V(1, 0, 0), i * 24).translate(V(0, y, z)) for i in range(15)], *[box(-168, -145, -3, 3, 30, 70).rotate(V(0, 0, 0), V(1, 0, 0), i * 24).translate(V(0, y, z)) for i in range(15)]); ear = fuse(extx([(z - 74, y - 4), (z - 40, y - 14), (z - 40, y + 14), (z - 74, y + 6)], -205, -190), extx([(z - 12, y + 40), (z + 12, y + 40), (z + 8, y + 78), (z - 8, y + 78)], -232, -224)); return [s, ear, cx(-300, -246, y, z, 8.5)]
def altpulley(): return [along_x(rev([(8.6, -292), (33, -292), (33, -289)] + grooves(33, -289, -267) + [(33, -267), (33, -264), (8.6, -264)]))]


# name: (builder, linear tolerance, angular tolerance)
PARTS = dict(block=(block, .25, .4), caps=(caps, .25, .45), mainbearings=(mainbearings, .2, .42), crank=(crank, .15, .4), flywheel=(flywheel, .25, .3), crankpulley=(crankpulley, .2, .3), rod=(rod, .2, .4), piston=(lambda: [piston(), pin()], .2, .42), rings=(rings, .15, .3),
  head=(head, .9, .48), camcaps=(camcaps, .3, .45), gasket=(gasket, .2, .35), headbolts=(headbolts, .3, .47), camIn=(lambda: cam(-1), .2, .45), camEx=(lambda: cam(1), .2, .45), valvesIn=(lambda: valve_pair(-1), .12, .42), valvesEx=(lambda: valve_pair(1), .12, .42), liftersIn=(lambda: lifter_pair(-1), .2, .42), liftersEx=(lambda: lifter_pair(1), .2, .42), cover=(cover, .3, .45), plugs=(plugs, .15, .47),
  intake=(intake, .6, .31), injectors=(injectors, .25, .47), exhaust=(exhaust, .6, .31), distributor=(distributor, .3, .4), leads=(leads, .9, .8), pan=(pan, .3, .45), strainer=(strainer, .4, .42), rotorIn=(rotor_in, .15, .4), rotorOut=(rotor_out, .15, .4), oilpump=(oilpump, .3, .4), oilfilter=(oilfilter, .3, .4),
  waterpump=(waterpump, .3, .4), impeller=(impeller, .3, .4), wppulley=(wppulley, .2, .35), thermostat=(thermostat, .3, .42), waterpipes=(inletpipe, .3, .33), campulley=(campulley, .2, .35), cranktiming=(cranktiming, .2, .35), idler=(idler, .2, .35), alternator=(alternator, .3, .4), altpulley=(altpulley, .2, .35))
SPLIT = {'block', 'head', 'cover', 'pan', 'camcaps', 'gasket'}  # front half (z > 0) becomes <name>F


def mesh(shapes, tol, ang):
    P, N, I = [], [], []; n = 0
    for s in shapes:
        s = s.val() if isinstance(s, cq.Workplane) else s; s.mesh(tol, ang)
        for f in s.Faces():
            v, t = f.tessellate(tol, ang)
            if not t: continue
            p = np.array([q.toTuple() for q in v]); t = np.array(t); k = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); m = np.zeros_like(p)
            for j in range(3): np.add.at(m, t[:, j], k)
            l = np.linalg.norm(m, axis=1, keepdims=True); l[l == 0] = 1; P.append(p); N.append(m / l); I.append(t + n); n += len(p)
    return np.vstack(P), np.vstack(N), np.vstack(I)


def glb(meshes, out):
    """positions as 16 bit, normals as 8 bit (KHR_mesh_quantization); the node carries the scale back"""
    js = dict(asset=dict(version='2.0', generator='build.py, Toyota 4A-FE'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[]); b = bytearray()
    def view(data, target, stride=None):
        while len(b) % 4: b.append(0)
        v = dict(buffer=0, byteOffset=len(b), byteLength=len(data), target=target);
        if stride: v['byteStride'] = stride
        b.extend(data); js['bufferViews'].append(v); return len(js['bufferViews']) - 1
    for name, (p, n, i) in meshes.items():
        c = (p.max(0) + p.min(0)) / 2; k = float((p.max(0) - p.min(0)).max() / 2 / 32767); q = np.zeros((len(p), 4), '<i2'); q[:, :3] = np.round((p - c) / k); m = np.zeros((len(p), 4), 'i1'); m[:, :3] = np.round(n * 127); wide = len(p) > 65535
        a = len(js['accessors']); js['accessors'] += [dict(bufferView=view(q.tobytes(), 34962, 8), componentType=5122, count=len(p), type='VEC3', min=q[:, :3].min(0).tolist(), max=q[:, :3].max(0).tolist()), dict(bufferView=view(m.tobytes(), 34962, 4), componentType=5120, normalized=True, count=len(p), type='VEC3'), dict(bufferView=view(i.astype('<u4' if wide else '<u2').tobytes(), 34963), componentType=5125 if wide else 5123, count=i.size, type='SCALAR')]
        js['scenes'][0]['nodes'].append(len(js['nodes'])); js['nodes'].append(dict(name=name, mesh=len(js['meshes']), translation=c.tolist(), scale=[k] * 3)); js['meshes'].append(dict(name=name, primitives=[dict(attributes=dict(POSITION=a, NORMAL=a + 1), indices=a + 2)]))
    while len(b) % 4: b.append(0)
    js['buffers'] = [dict(byteLength=len(b))]; j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x004E4942) + bytes(b))


if __name__ == '__main__':
    import time; want = sys.argv[1:]; M = {}; total = 0
    for name, (fn, tol, ang) in PARTS.items():
        f = os.path.join(CACHE, name + '.pkl')
        if name in want or not os.path.exists(f):
            t = time.time(); s = fn(); s = s if isinstance(s, list) else [s]; r = {}
            if name in SPLIT:
                h = [halves(x) for x in s]; r[name] = mesh([a for a, _ in h if a.Volume() > .01], tol, ang); r[name + 'F'] = mesh([a for _, a in h if a.Volume() > .01], tol, ang)
            else: r[name] = mesh(s, tol, ang)
            ok = all(x.isValid() for x in s); pickle.dump(r, open(f, 'wb')); print(f'{name:14s} {time.time() - t:6.1f}s valid={ok} ' + ' '.join(f'{k}:{len(v[2])}' for k, v in r.items()), flush=True)
        M.update(pickle.load(open(f, 'rb')))
    total = {k: len(v[2]) for k, v in M.items()}; glb(M, os.path.join(HERE, 'engine.glb')); reps = dict(rod=4, piston=4, rings=4, valvesIn=4, valvesEx=4, liftersIn=4, liftersEx=4); print('triangles', sum(n * reps.get(k, 1) for k, n in total.items()), 'file', os.path.getsize(os.path.join(HERE, 'engine.glb')) // 1024, 'KB')
