# كل أرقام الدرس طالعة من هنا. python3 experiments.py مجلد_MNIST net.bin   (numpy و opencv، من غير كارت شاشة)
import sys, gzip, numpy as np, cv2
D = sys.argv[1] + '/'
im = lambda f: np.frombuffer(gzip.open(D + f).read(), np.uint8, offset=16).reshape(-1, 28, 28)
lb = lambda f: np.frombuffer(gzip.open(D + f).read(), np.uint8, offset=8)
X, Y, Xt, Yt = im('train-images-idx3-ubyte.gz'), lb('train-labels-idx1-ubyte.gz'), im('t10k-images-idx3-ubyte.gz'), lb('t10k-labels-idx1-ubyte.gz'); r = np.random.default_rng(3)

# كتابة الصباع غير كتابة القلم: لفة وميل ومقاس وتخانة مختلفة شوية
def aug(a):
    o = np.empty_like(a)
    for i, x in enumerate(a):
        t, s, sh = r.normal(0, .13), r.normal(1, .07), r.normal(0, .12); c, q = np.cos(t) * s, np.sin(t) * s; M = np.array([[c, -q + sh, 0], [q, c, 0]], np.float32); M[:, 2] = 13.5 - M[:, :2] @ [13.5, 13.5] + r.normal(0, .7, 2); y = cv2.warpAffine(x, M, (28, 28), flags=1); k = r.random()
        if k < .3: y = np.maximum(y, (cv2.dilate(y, np.ones((2, 2), np.uint8)) * .9).astype(np.uint8))
        elif k < .4: y = cv2.erode(y, np.ones((2, 2), np.uint8))
        o[i] = y
    return o
f = lambda a: (a.reshape(len(a), -1) / 255).astype(np.float32); T = f(Xt); XX = [f(X)] + [f(aug(X)) for _ in range(5)]

def sm(z): e = np.exp(z - z.max(1, keepdims=True)); return e / e.sum(1, keepdims=True)
def forward(P, x, bend=True):
    A = [x]; n = len(P) // 2
    for i in range(n): z = A[-1] @ P[2 * i] + P[2 * i + 1]; A.append(np.maximum(z, 0) if i < n - 1 and bend else z)
    return A
def acc(P, x=T, y=Yt, bend=True): return float((forward(P, x, bend)[-1].argmax(1) == y).mean())
def loss(P, x, y): q = sm(forward(P, x)[-1]); return float(-np.log(q[np.arange(len(y)), y] + 1e-9).mean())
def grads(P, x, y, bend=True):  # توزيع اللوم: من الآخر للأول
    A = forward(P, x, bend); d = sm(A[-1]); d[np.arange(len(y)), y] -= 1; d /= len(y); G = [None] * len(P)
    for j in range(len(P) // 2 - 1, -1, -1):
        G[2 * j] = A[j].T @ d; G[2 * j + 1] = d.sum(0)
        if j: d = (d @ P[2 * j].T) * ((A[j] > 0) if bend else 1)
    return G
def init(S, g): return [p for a, b in zip(S, S[1:]) for p in (g.normal(0, np.sqrt(2 / a), (a, b)).astype(np.float32), np.zeros(b, np.float32))]
flat = lambda P: np.concatenate([p.ravel() for p in P])
def un(v): return [v[:12544].reshape(784, 16).astype(np.float32), v[12544:12560].astype(np.float32), v[12560:12720].reshape(16, 10).astype(np.float32), v[12720:].astype(np.float32)]
MARK = [0, 10, 30, 80, 200, 500, 1200, 3000, 8000, 20000]
def fit(S, bend, seed, keep=None, epochs=40):
    g = np.random.default_rng(seed); P = init(S, g); n = 0; tot = epochs * 937
    for e in range(epochs):
        d = XX[e % 6] if e < epochs - 1 else XX[1]; o = g.permutation(60000)
        for i in range(0, 60000 - 63, 64):
            if keep is not None and n in MARK: keep.append(flat(P))
            k = o[i:i + 64]; G = grads(P, d[k], Y[k], bend); h = .12 * (.5 * (1 + np.cos(np.pi * n / tot)) * .97 + .03)
            for j in range(len(P)): P[j] -= h * (G[j] + (2e-4 * P[j] if j % 2 == 0 else 0))
            n += 1
    if keep is not None: keep.append(flat(P))
    return P

# الصور المعروضة: مثالين لكل رقم، وبعدهم 3 غريبة، 8 شبه الـ3 المحفوظة، 5 بتعدي من غير حد، 3 واضحة بتغلط فيها طبقة واحدة، 8 بيتغلط فيها بثقة
IDS = [5008, 5081, 4889, 505, 698, 8855, 7409, 2671, 6297, 2244, 3215, 3922, 1891, 2853, 8947, 5020, 6707, 8144, 5376, 7236, 1298, 1093, 120, 4785, 2896]
on = (T > .35).astype(np.float32); K = on[IDS[:10]]; both = on @ K.T; like = both / (on.sum(1)[:, None] + K.sum(1)[None] - both)
print('10 صور محفوظة: صح', (like.argmax(1) == Yt).mean(), '| الـ3 الغريبة', like[1298, 3].round(2), 'الـ8', like[1093, 3].round(2))

g = np.random.default_rng(1); w = np.zeros(784, np.float32); b = np.float32(0); n = 0; tot = 12 * 937
for e in range(12):
    o = g.permutation(60000); d = XX[e % 6] if e < 11 else XX[1]
    for i in range(0, 60000 - 63, 64): k = o[i:i + 64]; q = 1 / (1 + np.exp(-(d[k] @ w + b))) - (Y[k] == 3); h = .12 * (.5 * (1 + np.cos(np.pi * n / tot)) * .97 + .03); w -= h * (d[k].T @ q / 64 + 2e-4 * w); b -= h * q.mean(); n += 1
z = T @ w; print('خلية واحدة: الحد', b, '| إنذار كذاب من غير حد', int((z[Yt != 3] > 0).sum()), 'وبالحد', int((z[Yt != 3] + b > 0).sum()), 'من', int((Yt != 3).sum()))

lin = fit([784, 10], False, 1); print('طبقة واحدة', acc(lin, bend=False))
lin16 = fit([784, 16, 10], False, 1); print('طبقتين من غير كسرة', acc(lin16, bend=False))
C = []; P = fit([784, 16, 10], True, 3, C); C = np.array(C); E = C[-1]; print('بالكسرة', acc(P), 'مذاكرة', acc(P, XX[0], Y), '| أرقام', len(E)); print('عند كل علامة', [round(acc(un(c)) * 100, 1) for c in C])
print('بطبقة مخفية تانية', acc(fit([784, 16, 16, 10], True, 1)))

q = init([784, 16, 10], np.random.default_rng(5)); g = np.random.default_rng(6)
for m in range(4000):
    k = g.integers(0, 300, 32); G = grads(q, XX[0][k], Y[k])
    for j in range(4): q[j] -= .08 * G[j]
print('300 صورة: مذاكرة', acc(q, XX[0][:300], Y[:300]), 'امتحان', acc(q))
x, y = XX[0][:4000], Y[:4000]; v = C[0].copy(); l = l0 = loss(un(v), x, y); g = np.random.default_rng(1)
for m in range(100):
    t = v + g.normal(0, .01, len(v)); a = loss(un(t), x, y)
    if a < l: l, v = a, t
q = un(C[0].copy())
for m in range(100):
    G = grads(q, x, y)
    for j in range(4): q[j] -= .12 * G[j]
print('100 محاولة بالبخت', round(l0, 2), '->', round(l, 2), '| 100 خطوة بالميل ->', round(loss(q, x, y), 2))
a = [acc(P, f(np.array([cv2.warpAffine(t, np.float32([[1, 0, i], [0, 1, j]]), (28, 28)) for t in Xt]))) for i in (5, -5) for j in (5, -5)]; print('مزقوقة 5 نقط للركن', round(np.mean(a), 4))

# الأرض: أحدّ اتجاه (power iteration على المشتقة التانية) مع أهم اتجاه في الرحلة (PCA)
B = np.linalg.svd(C[:-1] - E, full_matrices=False)[2][0]; g = np.random.default_rng(0); v = g.normal(size=len(E)); v /= np.linalg.norm(v); G0 = lambda t: flat(grads(un(t), x, y))
for i in range(40): t = (G0(E + .05 * v) - G0(E - .05 * v)) / .1; cur = v @ t; v = t / np.linalg.norm(t)
u = v - (v @ B) * B; BB = np.array([u / np.linalg.norm(u), B]); print('انحناء', round(float(cur), 2), '-> أكبر خطوة تستقر', round(2 / float(cur), 2))
for p0, lr, n in (((-3, -8), .12, 8), ((2, -12), .12, 9), ((2, -12), 1, 5)):
    p = np.array(p0, float); o = []
    for k in range(n): Q = un(E + p @ BB); o.append((*p.round(2).tolist(), round(loss(Q, x, y), 2))); p = p - lr * (BB @ flat(grads(Q, x, y)))
    print('خطوة', lr, o)
L = np.array([[loss(un(E + np.array([i, j]) @ BB), x, y) for i in np.linspace(-7.5, 7.5, 49)] for j in np.linspace(-18.5, 4, 49)])

parts = [p for c in C for p in un(c)] + [w, np.array([b])] + lin + lin16; sc = []; bd = []
for t in parts: t = np.asarray(t, np.float32).ravel(); k = max(abs(t).max(), 1e-6) / 32767; sc.append(k); bd.append(np.round(t / k).astype('<i2').tobytes())
open(sys.argv[2], 'wb').write(np.array([len(sc)] + sc, '<f4').tobytes() + L.astype('<f4').tobytes() + b''.join(bd) + Xt[IDS].tobytes())
