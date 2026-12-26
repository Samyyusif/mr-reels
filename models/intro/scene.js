// انترو قناة Samy Simulation. ستة مشاهد بنفس نقط النور: ذرات، مجرة، عبور القناة، موتور، الأربعة مع بعض، الاسم.
// وحدة الرسم = 1 سم في الهولوجرام (الإطار 50 × 36).
//
// الذرات: بلورة حديد BCC، ضلع الخلية 286.65 بيكومتر، نصف قطر الذرة 126 بيكومتر (Wikipedia: Iron، وWebElements).
//   أقرب مسافة بين ذرتين = 286.65 × جذر3 ÷ 2 = 248 بيكومتر، يعني 1 مم ÷ 0.248 نانومتر = حوالي 4 مليون ذرة.
// المجرة: Reid وزملاته 2019 (arXiv 1910.03357، جدول 2): أذرع حلزونية لوغاريتمية ln(R/Rk) = -(b - bk) tan(p)، والشمس على 8.15 كيلوبارسك.
//   العارضة: Wegg وزملاته 2015 (arXiv 1504.01401): نص طولها 5.0 كيلوبارسك، وزاويتها 28 لـ33 درجة. القطر 100 ألف سنة ضوئية (NASA).
//   بتلف مع عقارب الساعة من فوق القطب الشمالي للمجرة، والأذرع متأخرة ورا اللف.
// العبور: Wikipedia: Operation Badr (1973): القناة 180 لـ220 متر، الساتر 18 لـ25 متر بميل 45 لـ60 درجة، الفتحة 7 متر. وصورة 7 أكتوبر 1973 (Egyptianbridge.jpg) لشكل الكوبري واللنشات.
//   T-55: الجسم 6.2 متر، بالمدفع 9.0، العرض 3.27، الارتفاع 2.40، المسافة بين الجنزيرين 2.64، عرض الجنزير 0.58، خمس عجلات بمسافة أوسع بعد الأولى (weaponsystems.net، FAS).
// الموتور: نسخة ثابتة من موديل car-engine (Toyota 4A-FE)، ومراجعه في engine-4afe.js.
//
// بره المقياس: القناة مرسومة 36 متر بدل حوالي 200 عشان الكوبري والدبابات تبان. نصف قطر الذرة مصغر عشان الذرات اللي ورا تبان. سمك المجرة وحركتها. هزة الذرات أكبر من الحقيقة. الزمن مضغوط.
// من غير رفرنس: عدد النقط، مقاسات عوامات الكوبري واللنشات (من الصورة بالعين)، مكان المضخات، ميل جناب الفتحة.
const N = 8000, SAND = 6500, SPRAY = N - SAND, CY = 18, GROUND = 12, WATER = 11.2, M = 0.5; // M: وحدة لكل متر في العبور
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u, fr = v => v - Math.floor(v);
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());

/* ---------- المجرة ---------- */
const DEG = Math.PI / 180, KPC = 1.57, RSUN = 8.15; // 15.3 كيلوبارسك = 24 وحدة
// [زاوية الكسر، نصف القطر عندها، الميل قبلها، الميل بعدها، العرض، من زاوية، لزاوية]. نورما وأوتر دراع واحد: امتداد أوتر بيقابل نورما بعد لفة
const ARMS = [[18, 12.24, 3.0, 9.4, 0.4, -95, 372], [23, 4.91, 14.1, 12.1, 0.3, -232, 104], [24, 6.04, 17.1, 1.0, 0.3, -152, 110], [40, 8.87, 10.3, 8.7, 0.35, -125, 370]], LOCAL = [9, 8.26, 11.4, 11.4, 0.3, -8, 34];
const armR = (a, b) => a[1] * Math.exp(-(b - a[0]) * DEG * Math.tan((b < a[0] ? a[2] : a[3]) * DEG));
const polar = (r, b, y) => [-Math.sin(b * DEG) * r * KPC, y * KPC, Math.cos(b * DEG) * r * KPC];
function starAt(i) {
  const q = i / N;
  if (q < 0.17) { const x = gauss() * 2.1, w = gauss() * 0.75; if (Math.abs(x) > 5) return starAt(i); const a = 30 * DEG, y = gauss() * 0.62 * Math.exp(-x * x / 14), sx = -Math.sin(a), cz = Math.cos(a); return { p: [(x * sx + w * cz) * KPC, y * KPC, (x * cz - w * sx) * KPC], c: 0, s: 0.75 }; }
  if (q < 0.74) { const a = rnd() < 0.035 ? LOCAL : ARMS[Math.floor(rnd() * 4)], b = mix(a[5], a[6], rnd()), r = armR(a, b) + gauss() * a[4] * 1.15; if (r > 15.6 || r < 3.2) return starAt(i); return { p: polar(r, b + gauss() * 2, gauss() * 0.1), c: rnd() < 0.3 ? 2 : 1, s: 0.7 + 0.7 * rnd() }; }
  const r = -Math.log(1 - rnd() * 0.985) * 3.4; if (r > 15.3) return starAt(i); return { p: polar(r, 360 * rnd(), gauss() * 0.17), c: 3, s: 0.65 };
}

/* ---------- الساتر الرملي ---------- */
const wob = (x, z) => 0.22 * Math.sin(x * 0.9 + z * 0.7) + 0.16 * Math.sin(x * 2.3 - z * 1.1) + 0.1 * Math.sin(x * 5.1 + 2);
function height(x, z, b) {
  const d = -7 - z; if (d <= 0) return 0; let h = Math.min(d * 1.73, 9.6 + wob(x, z), 9.6 + wob(x, z) - Math.max(0, d - 6.9) * 0.58) + 0.4 * wob(z, x) * Math.min(1, d);
  const side = Math.max(0, (Math.abs(x + 0.25 * Math.sin(z * 1.3)) - 7 * M / 2) * 2.7); return Math.max(0, Math.min(h, side + (1 - b) * 11));
}

/* ---------- مجسمات العبور ---------- */
function kit(THREE) {
  const merge = list => { const p = [], n = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), shape = pts => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.closePath(); return s; };
  const alongX = (pts, w, x = 0) => new THREE.ExtrudeGeometry(shape(pts.map(([z, y]) => [-z, y])), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, 0, 0); // شكل جانبي (z, y) بعرض w
  const tank = () => {
    const L = [alongX([[-2.45, 0.43], [-3.1, 0.88], [-2.15, 1.32], [3.0, 1.32], [3.1, 0.75], [2.7, 0.43]], 2.02), box(3.27, 0.06, 5.9, 0, 1.03, 0.05)];
    for (const s of [-1, 1]) {
      const t = new THREE.Shape(), r = 0.36, o = (q, k) => { q.absarc(2.55, 0.58, r - k, -Math.PI / 2, Math.PI / 2, false); q.absarc(-2.55, 0.58, r - k, Math.PI / 2, Math.PI * 0.82, false); q.lineTo(-2.05, 0 + k); q.lineTo(1.95, 0 + k); }; o(t, 0); const h = new THREE.Path(); o(h, 0.09); t.holes.push(h);
      L.push(new THREE.ExtrudeGeometry(t, { depth: 0.58, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.29).rotateY(-Math.PI / 2).translate(s * 1.32, 0, 0));
      for (const z of [-1.93, -0.8, 0.02, 0.84, 1.66]) L.push(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 16).rotateZ(Math.PI / 2).translate(s * 1.32, 0.49, z));
    }
    const dome = [[1.12, 0], [1.16, 0.22], [1.02, 0.52], [0.72, 0.74], [0.3, 0.82], [0, 0.83]].map(q => new THREE.Vector2(...q));
    L.push(new THREE.LatheGeometry(dome, 24).scale(1, 1, 1.1).translate(0, 1.32, -0.35), new THREE.CylinderGeometry(0.3, 0.32, 0.18, 14).translate(-0.42, 2.12, -0.05), new THREE.CylinderGeometry(0.28, 0.3, 0.14, 14).translate(0.45, 2.08, -0.05));
    L.push(new THREE.CylinderGeometry(0.075, 0.1, 4.6, 12).rotateX(Math.PI / 2).translate(0, 1.76, -3.6), new THREE.CylinderGeometry(0.13, 0.13, 0.5, 12).rotateX(Math.PI / 2).translate(0, 1.76, -5.62));
    return merge(L).scale(M, M, M);
  };
  const scow = (z, w) => { const g = new THREE.ExtrudeGeometry(shape([[-5, 0.75], [5, 0.75], [4.1, -0.1], [-4.1, -0.1]]), { depth: w, bevelEnabled: false }); return g.translate(0, 0, z - w / 2); };
  const section = () => merge([scow(-1.5, 2.2), scow(1.5, 2.2), box(6, 0.24, 5.94, 0, 0.95, 0), box(0.16, 0.22, 5.94, -2.95, 1.16, 0), box(0.16, 0.22, 5.94, 2.95, 1.16, 0)]).scale(M, M, M);
  const hull = () => { const s = shape([[-1.15, 4], [-1.15, -2.2], [-0.7, -3.4], [0, -4.1], [0.7, -3.4], [1.15, -2.2], [1.15, 4]].map(([x, z]) => [x, -z])); return new THREE.ExtrudeGeometry(s, { depth: 0.95, bevelEnabled: false }).rotateX(-Math.PI / 2); };
  const boat = () => merge([hull(), box(1.5, 0.75, 1.5, 0, 1.3, 0.9), box(1.7, 0.1, 1.7, 0, 1.72, 0.9)]).scale(M, M, M);
  const pump = () => merge([hull(), box(1.3, 0.9, 1.6, 0, 1.4, 1.4), new THREE.CylinderGeometry(0.42, 0.42, 1.4, 14).rotateX(Math.PI / 2).translate(0, 1.4, -0.1), new THREE.CylinderGeometry(0.09, 0.16, 2.2, 10).rotateX(-Math.PI / 2 + 0.5).translate(0, 1.9, -1.9)]).scale(M, M, M);
  return { merge, box, tank, section, boat, pump };
}

/* ---------- الموتور ---------- */
const EK = 0.06, SKIP = ['petrol', 'wheel', 'tube1', 'lid1', 'lid4', 'crank1', 'belt1', 'oil', 'water', 'gas', 'fire', 'leak'], DROP = ['strainer', 'oilpump', 'lifters'];
const SHELL = ['block', 'blockF', 'head', 'headF', 'cover', 'coverF', 'pan', 'panF', 'intake', 'exhaust', 'timing', 'accbelt', 'alternator', 'crankpulley', 'flywheel', 'distributor', 'waterpump', 'oilfilter', 'plugs'];

/* ---------- الاسم ---------- */
async function letters() {
  const S = 20, W = 50 * S, H = 36 * S, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), F = px => `800 ${px}px Alexandria, system-ui, sans-serif`;
  try { await document.fonts.load(F(100), 'Samy Simulation'); } catch { /* الخط البديل يكفي */ }
  const lines = [['Samy', 34, 16.6], ['Simulation', 48, 29.6]], box = []; let dot = null; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const [t, w, y] of lines) { g.font = F(100); const px = 100 * w * S / g.measureText(t).width; g.font = F(px); const x = W / 2 - w * S / 2; g.fillText(t, x, y * S); box.push(px); if (t === 'Simulation') dot = { x0: x + g.measureText('S').width, x1: x + g.measureText('Si').width, y1: y * S, px }; }
  const d = g.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 127;
  // نقطة حرف i الأولى بتتشال، والنقطة البرتقالي بتقعد مكانها
  let mid = Math.round((dot.x0 + dot.x1) / 2), y = Math.round(dot.y1 - dot.px * 0.05); while (on(mid, y)) y--; while (!on(mid, y) && y > 0) y--; const low = y; while (on(mid, y)) y--; const top = y, cy = (low + top) / 2, rad = (low - top) / 2, inDot = (x, q) => Math.abs(x - mid) < rad * 1.6 && q <= low + 1 && q >= top - 1;
  const face = [], edge = []; for (let q = 0; q < H; q++) for (let x = 0; x < W; x++) if (on(x, q) && !inDot(x, q)) (on(x - 2, q) && on(x + 2, q) && on(x, q - 2) && on(x, q + 2) ? face : edge).push([x, q]);
  // حدود الحروف من الصورة: كل حافة بين بكسل جوه وبكسل بره، موصلين ببعض، وبعدين تنعيم وتبسيط
  const ink = (x, q) => on(x, q) && !inDot(x, q), next = new Map(), add = (a, b, c, d) => { const k = a * 4096 + b; (next.get(k) || next.set(k, []).get(k)).push([c, d]); };
  for (let q = 0; q < H; q++) for (let x = 0; x < W; x++) if (ink(x, q)) { if (!ink(x, q - 1)) add(x, q, x + 1, q); if (!ink(x + 1, q)) add(x + 1, q, x + 1, q + 1); if (!ink(x, q + 1)) add(x + 1, q + 1, x, q + 1); if (!ink(x - 1, q)) add(x, q + 1, x, q); }
  const loops = []; for (const [k0, l0] of next) while (l0.length) { const loop = []; let k = k0; for (;;) { const l = next.get(k); if (!l || !l.length) break; const p = l.pop(); loop.push(p); k = p[0] * 4096 + p[1]; if (k === k0) break; } if (loop.length > 24) loops.push(loop); }
  const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return L < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L; };
  const slim = (l, e) => { if (l.length < 3) return l; let m = 0, at = 0; for (let i = 1; i < l.length - 1; i++) { const d = seg(l[i], l[0], l[l.length - 1]); if (d > m) { m = d; at = i; } } return m <= e ? [l[0], l[l.length - 1]] : [...slim(l.slice(0, at + 1), e).slice(0, -1), ...slim(l.slice(at), e)]; };
  const outline = loops.map(l => { const n = l.length, k = 2, f = l.map((_, i) => { let x = 0, y = 0; for (let j = -k; j <= k; j++) { const p = l[(i + j + n) % n]; x += p[0]; y += p[1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; }), h = n >> 1, s = [...slim(f.slice(0, h + 1), 0.55).slice(0, -1), ...slim([...f.slice(h), f[0]], 0.55).slice(0, -1)].map(([x, y]) => [(x - W / 2) / S, -(y - H / 2) / S]); return { s, area: s.reduce((a, p, i) => { const q = s[(i + 1) % s.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2 }; });
  const at = ([x, q], z) => [(x + rnd() - W / 2) / S, CY - (q + rnd() - H / 2) / S - CY, z], pick = (l, u) => l[Math.floor(u * l.length)], out = [];
  for (let i = 0; i < N; i++) { const u = fr(i * 0.61803398875), k = i % 20; out.push(k < 9 ? { p: at(pick(face, u), 0.9), c: 4, s: 0.6 } : k < 17 ? { p: at(pick(edge, u), 0.9 - 1.8 * Math.pow(rnd(), 1.6)), c: 5, s: 0.7 } : { p: at(pick(face, u), -0.9), c: 1, s: 0.6 }); }
  return { list: out, outline, dot: [(mid - W / 2) / S, -(cy - H / 2) / S, 0.35], r: rad / S * 1.02 };
}

const PAL = ['#fff3da', '#7db9f5', '#e6f3ff', '#4a90dd', '#f2f9ff', '#58a6f2', '#f0d29a', '#c9a061', '#bfe4ff'];
const SLOT = { atoms: [0, 0.38], galaxy: [1, 0.36], canal: [2, 0.36], engine: [3, 0.36] }, RAD = 15.5, slotA = k => SLOT[k][0] * Math.PI / 2 + 0.95;

const model = {
  title: 'حاجات عمرك ما شفتها',
  size: 0.5,
  revealTime: 0.45,
  stepsName: ['المشاهد', 'مشهد'],
  async build(ctx) {
    const { THREE } = ctx, V = THREE.Vector3, K = kit(THREE), G = (...k) => { const g = new THREE.Group(); k.forEach(c => g.add(c)); g.userData.noSelect = g.userData.ignoreSize = true; return g; };
    ctx.m = new THREE.Matrix4(); ctx.v = new V(); ctx.q = new THREE.Quaternion(); ctx.e = new THREE.Euler();
    const S = ctx.s = { P: new Float32Array(N * 3), A: new Float32Array(N * 3), Z: new Float32Array(N), ZA: new Float32Array(N), C: new Float32Array(N * 3), CA: new Float32Array(N * 3), D: new Float32Array(N), fixed: new Uint8Array(N), rx: 0, ry: 0, live: true };
    const pal = PAL.map(h => new THREE.Color(h)); for (let i = 0; i < N; i++) S.D[i] = rnd();

    // النقط: مجسم واحد بيتنقل بين المشاهد
    const dots = ctx.dots = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12, 0), undefined, N); dots.frustumCulled = false; dots.userData.noSelect = true; dots.position.set(0, CY, 0);
    for (let i = 0; i < N; i++) { dots.setMatrixAt(i, ctx.m.makeTranslation(i === 0 ? -25 : i === 1 ? 25 : 0, i === 0 ? -18 : i === 1 ? 18 : 0, i === 0 ? -16 : i === 1 ? 16 : 0)); dots.setColorAt(i, pal[2]); }
    dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dots.instanceColor.setUsage(THREE.DynamicDrawUsage); ctx.part('dots', dots); dots.position.set(0, 0, 0);

    // 1. بلورة الحديد: خليتين في كل اتجاه، والذرة اللي في النص هي البرتقالي. البلورة مايلة عشان الصفوف ما تتطبقش على بعض
    const a = 9.3, r = a * 0.27, sites = [], lean = new THREE.Euler(0.3, 0, 0.22); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (i || j || k) sites.push([i, j, k]); for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [-0.5, 0.5]) sites.push([i, j, k]);
    ctx.sites = sites.map(s => ({ p: new V(...s).multiplyScalar(a).applyEuler(lean).toArray(), f: [0, 1, 2].map(() => 5 + 5 * rnd()), h: [0, 1, 2].map(() => 6.28 * rnd()) })); ctx.rad = r;
    const balls = ctx.balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 3), undefined, sites.length); balls.frustumCulled = false; balls.position.set(0, CY, 0); ctx.sites.forEach((s, i) => balls.setMatrixAt(i, ctx.m.makeTranslation(...s.p)));
    ctx.part('atoms', G(balls)); ctx.star = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4)); ctx.star.userData.noEdges = true; const sg = G(ctx.star); ctx.part('star', sg);
    const sph = R => { const z = 2 * rnd() - 1, t = 6.2832 * rnd(), q = Math.sqrt(1 - z * z); return [R * q * Math.cos(t), R * z, R * q * Math.sin(t)]; };
    const T0 = Array.from({ length: N }, (_, i) => { const s = i % sites.length, o = sph(r * (1.04 + 0.12 * rnd())); return { p: ctx.sites[s].p.map((v, k) => v + o[k]), c: rnd() < 0.5 ? 8 : 1, s: 0.55 }; });

    // 2. المجرة
    const T1 = Array.from({ length: N }, (_, i) => starAt(i));

    // 3. العبور
    const nx = 90, nz = 26, bx = i => { const u = clamp(i, 0, nx) / nx * 2 - 1; return Math.sign(u) * 25 * Math.pow(Math.abs(u), 1.7) * 0.8; }, bz = j => mix(-7, -19, clamp(j, 0, nz) / nz), pos = [], idx = [], grid = ctx.grid = [];
    for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= nx + 1; i++) { const rim = i < 0 || j < 0 || i > nx || j > nz; grid.push([bx(i), bz(j), rim]); pos.push(bx(i), GROUND, bz(j)); } const w = nx + 3; for (let j = 0; j < nz + 2; j++) for (let i = 0; i < nx + 2; i++) { const q = j * w + i; idx.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    const bg = ctx.berm = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); const berm = new THREE.Mesh(bg); berm.userData.noEdges = true; ctx.shapeBerm = b => { const p = bg.attributes.position; grid.forEach(([x, z, rim], i) => p.setY(i, rim ? GROUND - 1 : GROUND + height(x, z, b))); p.needsUpdate = true; bg.computeVertexNormals(); }; ctx.shapeBerm(0); ctx.part('berm', G(berm));
    const sea = ctx.sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 18, 26, 11).rotateX(-Math.PI / 2).translate(0, WATER, 2)); sea.userData.noEdges = true; ctx.part('canal', G(sea, new THREE.Mesh(K.box(40, 1, 6, 0, GROUND - 0.5, 14))));
    const sec = K.section(); ctx.secs = Array.from({ length: 6 }, (_, k) => { const m = new THREE.Mesh(sec); m.position.set(0, WATER, 9.5 - 3 * k); return m; }); ctx.part('bridge', G(...ctx.secs));
    const bt = K.boat(), pm = K.pump(); ctx.boats = [[7.2, 6.4, 1.2], [-7.6, 3, -1.35]].map(([x, z, y]) => { const m = new THREE.Mesh(bt); m.position.set(x, WATER - 0.1, z); m.rotation.y = y; return m; }); ctx.pumps = [-8, -4.6, 4.6, 8].map(x => { const m = new THREE.Mesh(pm); m.position.set(x, WATER - 0.1, -3); m.rotation.y = x * 0.075; return m; }); ctx.part('boats', G(...ctx.boats, ...ctx.pumps));
    const tk = K.tank(); ctx.tanks = [0, 1, 2].map(i => { const m = new THREE.Mesh(tk); m.position.set(0, GROUND, 15.5); ctx.part('tank' + (i + 1), G(m)); return m; });
    const T2 = Array.from({ length: N }, (_, i) => i < SAND ? (() => { const x = (rnd() * 2 - 1) * (rnd() < 0.3 ? 6 : 20), z = -7 - 12 * Math.pow(rnd(), 1.25); return { p: [x, 0, z], c: rnd() < 0.6 ? 6 : 7, s: 0.95 + 0.45 * rnd() }; })() : { p: [(rnd() * 2 - 1) * 20, WATER - CY + 0.12, 2 + (rnd() * 2 - 1) * 9], c: 8, s: 0.4 });

    // 4. الموتور
    const E = ctx.E = (await import(new URL('engine-4afe.js', ctx.baseURL).href)).default, sub = ctx.sub = { THREE, glb: f => ctx.glb(f), step: 0, stepT: 0, t: 0, dt: 0, parts: {} }, own = ctx.own = {};
    sub.part = (name, obj) => { const o = obj.isBufferGeometry ? new THREE.Mesh(obj) : obj; if (SKIP.includes(name) || DROP.includes(name)) { o.position.set(0, 0, 0); return o; } const home = new THREE.Group(), frame = new THREE.Group(), g = G(frame); home.position.copy(o.position); o.position.set(0, 0, 0); home.add(o); frame.add(home); frame.scale.setScalar(EK); frame.position.y = CY - 83 * EK; own[name] = g; ctx.part('e_' + name, g); return o; };
    E.steps = [{ hide: SKIP, slow: 1.7 }]; await E.build(sub);
    ctx.away = Object.fromEntries(Object.keys(own).map(n => ['e_' + n, (E.apart[n] || [0, 120, 0]).map(v => v * 0.5 * EK)]));
    const T3 = (() => { const tri = [], cum = []; let sum = 0; const A = new V(), B = new V(), C = new V(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
      for (const n of SHELL) { const g = own[n]; if (!g) continue; g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert(); g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; rel.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, ix = o.geometry.index, k = (ix ? ix.count : p.count) / 3; for (let t = 0; t < k; t++) { const f = q => ix ? ix.getX(t * 3 + q) : t * 3 + q; A.fromBufferAttribute(p, f(0)).applyMatrix4(rel); B.fromBufferAttribute(p, f(1)).applyMatrix4(rel); C.fromBufferAttribute(p, f(2)).applyMatrix4(rel); const e = [A.x, A.y, A.z, B.x - A.x, B.y - A.y, B.z - A.z, C.x - A.x, C.y - A.y, C.z - A.z], s = Math.hypot(e[4] * e[8] - e[5] * e[7], e[5] * e[6] - e[3] * e[8], e[3] * e[7] - e[4] * e[6]); if (!(s > 0)) continue; sum += s; tri.push(e); cum.push(sum); } }); }
      return Array.from({ length: N }, () => { const x = rnd() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < x ? lo = m + 1 : hi = m; } const e = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return { p: [e[0] + e[3] * u + e[6] * v, e[1] + e[4] * u + e[7] * v - CY, e[2] + e[5] * u + e[8] * v], c: rnd() < 0.5 ? 1 : 2, s: 0.6 }; }); })();

    // 5. الأربعة مصغرين: كل واحد في مكانه على الدايرة
    const seat = (kind, p, y0 = 0) => { const [, s] = SLOT[kind], t = slotA(kind), x = p[0] * s, y = (p[1] - y0) * s, z = p[2] * s + RAD; return [x * Math.cos(t) + z * Math.sin(t), y, -x * Math.sin(t) + z * Math.cos(t)]; }, tilt = 0.32;
    const T4 = Array.from({ length: N }, (_, i) => { const k = i % 8, z = o => ({ ...o, s: o.s * 0.62 });
      if (k < 4) { const o = T1[i], [x, y, zz] = o.p; return z({ ...o, p: seat('galaxy', [x, y * Math.cos(tilt) - zz * Math.sin(tilt), y * Math.sin(tilt) + zz * Math.cos(tilt)]) }); }
      if (k < 6) { const o = T2[i % SAND]; return z({ ...o, p: seat('canal', [o.p[0], GROUND - CY + height(o.p[0], o.p[2], 1), o.p[2]], -4) }); }
      if (k < 7) return z({ ...T0[i], p: seat('atoms', T0[i].p) });
      const t = 6.2832 * rnd(), R = RAD + gauss() * 0.12; return { p: [R * Math.sin(t), -8.6 + gauss() * 0.06, R * Math.cos(t)], c: 1, s: 0.4 }; });

    // 6. الاسم
    const L = await letters(); ctx.tittle = L;
    const big = Math.sign(L.outline.reduce((m, o) => Math.abs(o.area) > Math.abs(m.area) ? o : m).area), inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, V2 = l => l.map(p => new THREE.Vector2(...p));
    const solids = L.outline.filter(o => Math.sign(o.area) === big).map(o => ({ o, shape: new THREE.Shape(V2(o.s)) })); for (const h of L.outline.filter(o => Math.sign(o.area) !== big)) solids.filter(q => inside(h.s[0], q.o.s)).sort((a, b) => Math.abs(a.o.area) - Math.abs(b.o.area))[0]?.shape.holes.push(new THREE.Path(V2(h.s)));
    ctx.word = new THREE.Mesh(new THREE.ExtrudeGeometry(solids.map(q => q.shape), { depth: 1.8, bevelEnabled: false }).translate(0, 0, -0.9)); ctx.word.position.y = CY; ctx.part('word', G(ctx.word));
    ctx.to = [T0, T1, T2, T3, T4, L.list].map(l => { const p = new Float32Array(N * 3), s = new Float32Array(N), c = new Float32Array(N * 3); l.forEach((o, i) => { p.set(o.p, i * 3); s[i] = o.s; const q = pal[o.c]; c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }); return { p, s, c }; });
    ctx.kin = { atoms: { k: 0, m: 0 }, canal: { k: 0, m: 0 }, engine: { k: 0, m: 0 } }; ctx.sun = { p: new V(0, CY, 0), a: new V(0, CY, 0), r: 0.01, ra: 0.01 }; ctx.b = 0; ctx.last = -1;
  },

  // لف النقط في كل مشهد: [ميل، دوران]
  spin(i, T) { return i === 0 ? [0, 0.5 + 0.22 * T] : i === 1 ? [0.42, 0.55 - 0.13 * T] : i === 4 ? [0, 0.55 * T] : [0, 0]; },

  onStep(ctx, i) {
    if (i < 0) return; const s = ctx.s, { THREE } = ctx;
    for (const [n, p] of Object.entries(ctx.parts)) p.object.userData.noSelect = !(i === 0 && n === 'atoms' || i === 3 && n.startsWith('e_'));
    if (i === 0 && ctx.last <= 0) { ctx.last = -1; s.P.fill(0); s.Z.fill(0); ctx.kin.atoms.k = 0; ctx.sun.p.set(0, CY, 0); ctx.sun.r = 0.02; }
    // المشهد الجديد بيبدأ من المكان اللي النقط واقفة فيه، حتى لو المشهد اللي فات كان بيلف
    const [rx, ry] = this.spin(i, 0), R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).invert().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.rx, s.ry, 0))), v = ctx.v;
    for (let k = 0; k < N; k++) { v.fromArray(s.P, k * 3).applyMatrix4(R).toArray(s.A, k * 3); } s.fixed.fill(0); s.ZA.set(s.Z); s.CA.set(s.C); s.live = true; s.rx = rx; s.ry = ry; ctx.dots.count = N;
    ctx.sun.a.copy(ctx.sun.p); ctx.sun.ra = ctx.sun.r; if (i === 2) { ctx.b = 0; ctx.shapeBerm(0); } if (i === 4 && ctx.b < 1) { ctx.b = 1; ctx.shapeBerm(1); }
    if (i === 3 && ctx.last !== 4) for (const [n, o] of Object.entries(ctx.away)) { const p = ctx.parts[n]; p.pivot.position.copy(p.home).add(v.fromArray(o).multiplyScalar(1.5)); }
    ctx.from = ctx.last; ctx.last = i;
  },

  // مكان المجسم: حجمه الكامل أو كرسيه على الدايرة
  place(ctx, kind, names, on, mini, dt, turn, y0 = CY) {
    const q = ctx.kin[kind], e = 1 - Math.exp(-dt * 5); if (q.k < 0.01 && on) q.m = mini; q.k += (on - q.k) * e; q.m += ((on ? mini : q.m) - q.m) * e; if (on && q.k > 0.999) q.k = 1;
    const flat = kind === 'canal', s = mix(1, SLOT[kind][1], q.m) * (flat && on ? 1 : q.k), a = q.m * (slotA(kind) + turn) + (kind === 'atoms' ? (1 - q.m) * turn : 0), t = slotA(kind) + turn, cx = q.m * RAD * Math.sin(t), cz = q.m * RAD * Math.cos(t);
    for (const n of names) { const o = ctx.parts[n].object; o.visible = q.k > 0.015; o.rotation.y = a; o.scale.set(s, flat ? s * Math.max(0.001, q.k) : s, s); o.position.set(cx, (flat ? mix(y0, CY - 0.2, q.m) : CY) - o.scale.y * y0, cz); }
    return q;
  },

  tick(ctx) {
    const i = ctx.step, s = ctx.s; if (i < 0) { ctx.last = -1; return; }
    const T = ctx.stepT, dt = ctx.dt, to = ctx.to[i], mesh = ctx.dots, [rx, ry] = this.spin(i, T), now = ctx.t; s.rx = rx; s.ry = ry; mesh.rotation.set(rx, ry, 0);

    // المجسمات
    const first = i === 0 && ctx.from < 0, wait = first ? 0.55 : 0.1, turn4 = ctx.wheel4 = i === 4 ? 0.55 * T : ctx.wheel4 || 0, turn0 = ctx.whirl = i === 0 ? 0.5 + 0.22 * T : ctx.whirl || 0;
    const at = this.place(ctx, 'atoms', ['atoms'], i === 0 && T > wait || i === 4 ? 1 : 0, i === 4 ? 1 : 0, dt, i === 4 || ctx.kin.atoms.m > 0.5 ? turn4 : turn0);
    if (at.k > 0.01) { const amp = 0.16; ctx.sites.forEach((q, k) => { const [x, y, z] = q.p, f = d => amp * Math.sin(now * q.f[d] + q.h[d]); ctx.balls.setMatrixAt(k, ctx.m.makeTranslation(x + f(0), y + f(1), z + f(2))); }); ctx.balls.instanceMatrix.needsUpdate = true; }
    const cn = this.place(ctx, 'canal', ['berm', 'canal', 'bridge', 'boats', 'tank1', 'tank2', 'tank3'], i === 2 && T > 0.45 || i === 4 ? 1 : 0, i === 4 ? 1 : 0, dt, turn4, GROUND);
    this.place(ctx, 'engine', Object.keys(ctx.own).map(n => 'e_' + n), i === 3 && T > 0.75 || i === 4 ? 1 : 0, i === 4 ? 1 : 0, i === 3 ? 1 : dt, turn4);
    if (i === 3 && T <= 0.75 && ctx.from !== 4) for (const n in ctx.own) ctx.own[n].visible = false;
    if (i === 3 || i === 4 || ctx.kin.engine.k > 0.02) { Object.assign(ctx.sub, { dt, t: now, stepT: T }); ctx.E.tick(ctx.sub); }
    this.steps[3].explode = i === 3 && T > 2.7 ? ctx.away : undefined; this.steps[3].view.zoom = i === 3 && T > 2.7 ? 0.8 : 1;
    if (i === 3 || i === 4) { ctx.parts.e_pistons.mats.own.uFocus.value = 1; }
    if (cn.k > 0.01) this.crossing(ctx, i === 2 ? T : 99, now);

    // النقطة البرتقالي: ذرة، شمس، أول دبابة، شرارة، مركز الدايرة، نقطة حرف i
    const u = smooth(first ? 0.5 : 0, first ? 1.4 : 1.15, T), sun = ctx.sun, g = ctx.v; let r = 0.6;
    if (i === 0) { g.set(0, CY, 0); r = first ? mix(0.3, ctx.rad, u) : ctx.rad; }
    else if (i === 1) { g.set(0, 0, RSUN * KPC).applyEuler(ctx.e.set(rx, ry, 0)); g.y += CY; r = 0.55 + 0.06 * Math.sin(now * 4); }
    else if (i === 2) { g.set(0, GROUND + 0.7, 15.5); r = 0.55 * (1 - smooth(0.95, 1.25, T)); }
    else if (i === 3) { g.set(43.75 * EK, CY + 5, 0); r = 0.9 * (1 - smooth(0.9, 1.3, T)); }
    else if (i === 4) { g.set(0, CY, 0); r = 0.85 + 0.08 * Math.sin(now * 4); }
    else { g.fromArray(ctx.tittle.dot); g.y += CY; r = ctx.tittle.r; }
    sun.p.lerpVectors(sun.a, g, u); if (i) sun.p.y += Math.sin(Math.PI * u) * (i === 5 ? 5 : 3); sun.r = i === 0 && first ? r * smooth(0, 0.3, T) : mix(sun.ra, r, u);
    ctx.star.position.copy(sun.p); ctx.star.scale.setScalar(Math.max(sun.r, 0.001)); const sp = ctx.parts.star; sp.mats.own.uFocus.value = 1; sp.object.visible = sun.r > 0.02; sp.local.setFromCenterAndSize(sun.p, g.set(1, 1, 1).multiplyScalar(2 * sun.r));

    // الحروف المصمتة بتطلع لما النقط توصل
    const wk = i === 5 ? smooth(1.15, 1.75, T) : 0; ctx.word.visible = wk > 0.01; ctx.word.scale.z = Math.max(wk, 0.01);

    // النقط
    const D0 = first ? 0.55 : 0, DUR = i === 5 ? 1.25 : 1.1, SPREAD = i === 5 ? 0.55 : 0.4, done = T > D0 + DUR + SPREAD + 0.1, b = ctx.b, flood = i === 2 && T < 5, sheen = i === 5 && T < 5.5, vib = i === 0;
    if (i === 3) { mesh.count = Math.round(N * (1 - smooth(0.8, 1.55, T))); if (!mesh.count) return; }
    if (done && !flood && !sheen && !vib && !s.live) return; s.live = !done;
    const O = mesh.instanceMatrix.array, CO = mesh.instanceColor.array, { P, A, Z, ZA, C, CA, D } = s, B = to.p, swirl = i === 1 ? 1.5 : i === 5 ? 1.1 : i === 4 ? 0.8 : 0.35, jet = i === 2 ? smooth(1.0, 1.3, T) * (1 - smooth(2.9, 3.4, T)) : 0, wave = i === 5 ? (T - 1.7) * 32 - 32 : 0;
    for (let k = 0; k < N; k++) {
      if (s.fixed[k]) continue;
      const j = k * 3, u = smooth(0, 1, (T - D0 - D[k] * SPREAD) / DUR); let x = B[j], y = B[j + 1], z = B[j + 2], q = to.s[k], cr = to.c[j], cg = to.c[j + 1], cb = to.c[j + 2];
      if (i === 2) { if (k < SAND) y = GROUND - CY + height(x, z, b) + 0.06; else { y += 0.08 * Math.sin(now * 2 + x * 1.7); if (jet > 0) {
        // المية: من فوهة المضخة لوش الساتر، وبعدها نازلة بالرمل على القناة
        const n = k % 4, x0 = [-8, -4.6, 4.6, 8][n] * 0.985, w = fr(k * 0.618 + now * 1.15), sp = D[k] * 2 - 1, sq = fr(k * 0.377) * 2 - 1, hy = GROUND - CY + 1.2 + 6.5 * (1 - b) * fr(k * 0.291); let jx, jy, jz;
        if (w < 0.6) { const h = w / 0.6; jx = mix(x0, sp * 1.1, h) + sq * 0.3 * h; jz = mix(-4.6, -9.6, h) + sp * 0.4 * h; jy = mix(WATER - CY + 1.2, hy, h) + 4.6 * h * (1 - h) + sq * 0.3 * h; } else { const h = (w - 0.6) / 0.4; jx = sp * mix(1.1, 2.6, h) + sq * 0.3; jz = mix(-9.6, -4.6, h); jy = mix(hy, WATER - CY + 0.1, h * h); cr = mix(cr, 0.75, 0.8); cg = mix(cg, 0.55, 0.8); cb = mix(cb, 0.3, 0.8); }
        x = mix(x, jx, jet); y = mix(y, jy, jet); z = mix(z, jz, jet); q = mix(q, 0.85, jet); } } }
      else if (vib && u >= 1) { const t = ctx.sites[k % ctx.sites.length]; x += 0.16 * Math.sin(now * t.f[0] + t.h[0]); y += 0.16 * Math.sin(now * t.f[1] + t.h[1]); z += 0.16 * Math.sin(now * t.f[2] + t.h[2]); }
      if (i === 2 && u >= 1 && k < SAND && Math.abs(x) > 7) s.fixed[k] = 1; // بعيد عن الفتحة: مكانه مش هيتغير تاني
      if (sheen) { const w = Math.exp(-Math.pow((x + y * 0.4 - wave) / 2.6, 2)); q *= 1 + 0.55 * w; cr = mix(cr, 1, w); cg = mix(cg, 1, w); cb = mix(cb, 1, w); z += 0.35 * w; }
      if (u < 1) { x = mix(A[j], x, u); y = mix(A[j + 1], y, u); z = mix(A[j + 2], z, u); const h = Math.sin(Math.PI * u), f = h * swirl * (0.5 + 0.5 * D[k]), c = Math.cos(f), n = Math.sin(f), g = 1 + 0.18 * h * (fr(k * 0.754) - 0.3), X = x; x = (X * c + z * n) * g; z = (z * c - X * n) * g; q = mix(ZA[k], q, u) + 0.12 * h; cr = mix(CA[j], cr, u); cg = mix(CA[j + 1], cg, u); cb = mix(CA[j + 2], cb, u); }
      P[j] = x; P[j + 1] = y; P[j + 2] = z; Z[k] = q; C[j] = CO[j] = cr; C[j + 1] = CO[j + 1] = cg; C[j + 2] = CO[j + 2] = cb;
      const m = k * 16; O[m] = O[m + 5] = O[m + 10] = q; O[m + 1] = O[m + 2] = O[m + 4] = O[m + 6] = O[m + 8] = O[m + 9] = 0; O[m + 12] = x; O[m + 13] = y; O[m + 14] = z; O[m + 15] = 1;
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  },

  // T: وقت المشهد. الفتحة 1.2 لـ2.7، الكوبري 1.9 لـ3.3، والدبابات من 3.0
  crossing(ctx, T, now) {
    const b = smooth(1.2, 2.8, T); if (b !== ctx.b) { ctx.b = b; if ((ctx.odd = !ctx.odd) || b === 1 || !b) ctx.shapeBerm(b); }
    const p = ctx.sea.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, WATER + 0.09 * Math.sin(now * 1.8 + p.getX(k) * 0.9 + p.getZ(k) * 1.4) + 0.05 * Math.sin(now * 2.7 - p.getX(k) * 1.9)); p.needsUpdate = true;
    ctx.secs.forEach((m, k) => { const u = 1 - Math.pow(1 - clamp((T - 1.9 - 0.17 * k) / 0.7), 3); m.position.x = 17 * (1 - u) * (k % 2 ? -1 : 1); m.rotation.y = (1 - u) * 0.9 * (k % 2 ? 1 : -1); m.visible = u > 0; m.position.y = WATER + 0.05 * Math.sin(now * 2 + k); });
    ctx.boats.forEach((m, k) => { m.position.y = WATER - 0.1 + 0.06 * Math.sin(now * 2.2 + k * 2); }); ctx.pumps.forEach((m, k) => { m.position.y = WATER - 0.1 + 0.06 * Math.sin(now * 2 + k); });
    const run = T > 50 ? now * 4.6 : Math.max(0, T - 3.0) * 4.6, LEN = 36;
    ctx.tanks.forEach((m, k) => { const w = k * 7.5, d = T > 50 ? (run + 36 - w) % LEN : run - w, wrap = d > 0 ? d % LEN : d, z = 15.5 - wrap; const deck = WATER + 1.05 * M + 0.12, y = z > 10.6 ? mix(deck, GROUND, clamp((z - 10.6) / 1.2)) : z > -6.6 ? deck : mix(deck, GROUND, clamp((-6.6 - z) / 1.2)); m.position.set(0, y, Math.min(z, 16.4)); const s = clamp((z + 20) / 1.5) * (d > 0 || !k ? 1 : clamp((d + 2) / 1.5)); m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.01; });
    ctx.parts.tank1.mats.own.uFocus.value = 1; ctx.parts.berm.mats.own.uFade.value = 1;
  },

  steps: null,
};
const ENG = ['block', 'blockF', 'head', 'headF', 'cover', 'coverF', 'pan', 'panF', 'gasket', 'gasketF', 'headbolts', 'camcaps', 'caps', 'plugs', 'intake', 'injectors', 'exhaust', 'oilfilter', 'thermostat', 'waterpipes', 'mains', 'distributor', 'crank', 'flywheel', 'crankpulley', 'camIn', 'camEx', 'idler', 'waterpump', 'alternator', 'rods', 'pistons', 'rings', 'valvesIn', 'valvesEx', 'timing', 'accbelt', 'springs'].map(n => 'e_' + n), INNER = ENG.filter(n => !SHELL.includes(n.slice(2)));
const ICE = '#9fd8ff';
model.steps = [
  { tag: 'الذرات', say: 'في حاجات صغيرة لدرجة إن عينك عمرها ما هتشوفها.', hide: ENG, labels: [{ part: 'atoms', text: '4 مليون ذرة = 1 مللي', at: [0, 0.012, 0], color: ICE }] },
  { tag: 'المجرة', say: 'وفي حاجات ضخمة لدرجة إن عقلك مش هيعرف يتخيلها.', hide: ENG, labels: [{ part: 'star', text: 'إحنا هنا' }] },
  { tag: 'العبور', say: 'وفي حاجات حصلت، وإنت ما كنتش هناك.', hide: ENG, view: { yaw: 0.42, pitch: 0.14, zoom: 1.22, at: [0, 16, 0] }, labels: [{ part: 'berm', text: '6 أكتوبر 1973', at: [0, 0.02, 0] }] },
  { tag: 'الموتور', say: 'وفي حاجات بتركبها كل يوم، وعمرك ما شفتها من جوه.', hide: [], view: { yaw: 0.4, zoom: 1 } },
  { tag: 'الوعد', say: 'هنا، كل ده هينزل قدامك على الترابيزة.', hide: INNER, view: { yaw: 0, pitch: 0.12, zoom: 1 } },
  { tag: 'الاسم', say: 'أنا سامي، ودي سيميوليشن.', hide: INNER, view: { yaw: 0, zoom: 1 } },
];
export default model;
