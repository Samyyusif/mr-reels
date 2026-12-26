// خريطة تدفق القيمة: مثال Acme Stamping من كتاب Learning to See (قطعة تثبيت الدركسيون).
// الحالة الحالية: انتظار 5 + 7.6 + 1.8 + 2.7 + 2 + 4.5 = 23.6 يوم، وتشغيل 1 + 39 + 46 + 62 + 40 = 188 ثانية
// الحالة المستقبلية: انتظار 1.5 + 1 + 2 = 4.5 يوم، واللحام والتجميع خلية واحدة 168 ثانية وجدول واحد
// ارتفاع أي كومة = أيام الانتظار. كل طبقة يوم، والكسر طبقة أقصر بنسبته.
// المكن بالمتر:
//   مكبس Komatsu E2M 200: عرض 3.15، عمق الهيكل 1.80، ارتفاع 4.166، سطح الشغل على 1.219، الفرشة 1.849 في 1.10 وسمكها 0.18، المكبس مقفول 0.45، المشوار 0.15
//   لحام نقطة TECNA 4640: 0.30 في 0.75 في 1.20، بين الدراعين 0.225، عمق الدراع من 0.23
//   ترابيزة Treston Concept: 1.00 في 0.75، سمك السطح 0.025، القايم 1.075 فوق السطح، ارتفاعها من 0.67 إلى 1.10 (هنا 0.90)
// من غير رفرنس: شكل قطعة التثبيت والقالب، الصواني، اللوحة، المسافات بين المحطات.
// المكبس متصغر عن باقي المكن (0.62 مقابل 1.4) عشان اللحام يبان.
const NOW = [5, 7.6, 1.8, 2.7, 2, 4.5], NEXT = [1.5, 1, 0, 0, 0, 2], SEC = [1, 39, 46, 62, 40], SEC2 = [1, 42, 42, 42, 42];
const PRESS = 0.62, TOOL = 1.4, DAY = 0.8, FLOOR = 0.14, WS = 1, GAP = 0.2, SIZE = 0.48;
const W = [3.15 * PRESS, 0.78 * TOOL, 0.78 * TOOL, 1.0 * TOOL, 1.0 * TOOL], ST = ['press', 'weld1', 'weld2', 'assy1', 'assy2'], WORK_Y = [1.4 * PRESS, 0.92 * TOOL, 0.92 * TOOL, 1.0 * TOOL, 1.0 * TOOL];

// مكان كل كومة ومحطة على الخط. الكومة الصفر بتختفي والمحطات بتلزق في بعض.
function layout(days) {
  const s = [], m = []; let x = 0;
  for (let i = 0; i < 6; i++) {
    if (days[i]) { s.push(x + WS / 2); x += WS + GAP; } else s.push(x - GAP / 2);
    if (i < 5) { m.push(x + W[i] / 2); x += W[i] + (days[i + 1] ? GAP : 0.12); }
  }
  const c = (x - GAP) / 2; return { s: s.map(v => v - c), m: m.map(v => v - c) };
}
const A = layout(NOW), B = layout(NEXT), K = SIZE / (A.s[5] - A.s[0] + WS), CELL = (B.m[1] - W[1] / 2 + B.m[4] + W[4] / 2) / 2;
const mix = (a, b, t) => a + (b - a) * t, top = d => FLOOR + d * DAY;
const move = { plan: [CELL, 0, 0] }; A.s.forEach((x, i) => { move['stock' + i] = [B.s[i] - x, 0, 0]; }); A.m.forEach((x, i) => { move[ST[i]] = [B.m[i] - x, 0, 0]; });
const drop = i => -(NOW[i] - NEXT[i]) * DAY * K; // العلامة تنزل مع الكومة

// رحلة قطعة واحدة: الوقت جوه الكومة بنفس نسبة أيامها، والمحطة لمحة
const PACE = 5 / 23.6, HOP = 0.13;
function trip(L, days, sec) {
  const keys = []; let t = 0, d = 0, w = 0; const add = (dt, x, y) => { t += dt; keys.push({ t, x, y, d, w }); };
  for (let i = 0; i < 6; i++) {
    if (days[i]) { add(keys.length ? HOP : 0, L.s[i], top(days[i]) - 0.1); d += days[i]; add(days[i] * PACE, L.s[i], FLOOR + 0.2); }
    if (i < 5) { add(HOP, L.m[i], WORK_Y[i]); w += sec[i]; add(HOP * 0.6, L.m[i], WORK_Y[i]); }
  }
  add(0.7, L.s[5], FLOOR + 0.2); return { keys, end: t };
}
const TRIP = [trip(A, NOW, SEC), trip(B, NEXT, SEC2)]; let e = 0, melt = 0, s = 0, days = 0, work = 0;

export default {
  title: 'ليه شغل 3 دقايق بياخد 24 يوم؟',
  size: SIZE,
  build(ctx) {
    const { THREE } = ctx;
    const merge = list => { const p = [], n = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
    const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
    const rod = (r, h, x, y, z) => new THREE.CylinderGeometry(r, r, h, 16).translate(x, y + h / 2, z);
    const mesh = list => new THREE.Mesh(merge(list)), group = (x, k, ...m) => { const g = new THREE.Group(); g.position.x = x; const q = new THREE.Group(); q.scale.setScalar(k); q.add(...m); g.add(q); return g; };

    // الأكوام: الأولى لفات صاج، والباقي صواني على بالتة
    ctx.layers = NOW.map((d, i) => {
      const g = new THREE.Group(), list = []; g.position.x = A.s[i];
      g.add(mesh([box(WS, 0.05, WS, 0, 0.09), ...[-0.42, 0, 0.42].map(z => box(WS, 0.09, 0.12, 0, 0, z))]));
      for (let k = 0; k < d; k++) {
        const h = Math.min(1, d - k) * DAY, y = FLOOR + k * DAY; let m;
        if (i === 0) m = new THREE.Mesh(ctx.ring(WS / 2, 0.25, h - 0.05).rotateX(-Math.PI / 2).translate(0, y + h / 2, 0));
        else m = mesh([-1, 1].flatMap(a => [-1, 1].map(b => box(WS / 2 - 0.05, h - 0.04, WS / 2 - 0.05, a * WS / 4, y, b * WS / 4))));
        m.userData.day = k; list.push(m); g.add(m);
      }
      ctx.part('stock' + i, g); return list;
    });

    // المكبس
    const colX = (3.15 + 1.849) / 4, colW = (3.15 - 1.849) / 2, bolster = 1.219;
    const frame = mesh([
      ...[-1, 1].flatMap(a => [box(colW, 4.02, 0.575, a * colX, 0, 0.6125), box(colW, 4.02, 0.575, a * colX, 0, -0.6125), box(colW, bolster, 0.65, a * colX), box(colW, 2.35, 0.65, a * colX, 1.67)]),
      box(1.849, 1.12, 1.7, 0, 2.95), box(1.849, bolster - 0.3, 1.5, 0, 0.12), box(1.849, 0.18, 1.1, 0, bolster - 0.18),
      box(0.4, 0.5, 0.05, colX, 2.35, 0.92), box(0.3, 0.8, 0.05, colX, 1.25, 0.92),
      ctx.ring(0.62, 0.12, 0.3).translate(0.75, 3.45, -1.2), box(1.0, 0.146, 0.9, 0, 4.02), box(0.9, 0.225, 0.7, 0, bolster),
    ]);
    ctx.ram = mesh([box(1.8, 0.75, 0.9, 0, bolster + 0.45), box(0.9, 0.2, 0.7, 0, bolster + 0.25), ...[-0.55, 0, 0.55].map(x => rod(0.12, 0.62, x, bolster + 1.2, 0))]);
    ctx.part('press', group(A.m[0], PRESS, frame, ctx.ram));

    // لحام النقطة: جسم مشطوف من فوق، ودراعين نحاس، وبدال
    const prof = new THREE.Shape([[0, 0.03], [0.42, 0.03], [0.42, 1.2], [0.12, 1.2], [0, 1.08]].map(p => new THREE.Vector2(...p)));
    ctx.arms = [1, 2].map(i => {
      const body = mesh([new THREE.ExtrudeGeometry(prof, { depth: 0.3, bevelEnabled: false }).translate(-0.05, 0, -0.15), box(0.62, 0.03, 0.42, 0.1), box(0.05, 0.42, 0.14, -0.07, 0.7), box(0.26, 0.02, 0.1, -0.19, 0.2), box(0.02, 0.2, 0.1, -0.06, 0.14),
        new THREE.CylinderGeometry(0.02, 0.02, 0.3, 14).rotateZ(Math.PI / 2).translate(-0.22, 0.8, 0), rod(0.013, 0.15, -0.34, 0.74, 0),
        ...[0.03, -0.03].map(z => ctx.tube([[-0.34, 0.76, z], [-0.26, 0.6, z * 2], [-0.12, 0.56, z * 2], [-0.06, 0.74, z * 2]], 0.008, 16))]);
      const arm = mesh([new THREE.CylinderGeometry(0.02, 0.02, 0.3, 14).rotateZ(Math.PI / 2).translate(-0.22, 0, 0), rod(0.013, 0.26, -0.34, -0.1, 0), ...[0.03, -0.03].map(z => ctx.tube([[-0.34, 0.14, z], [-0.24, 0.16, z * 2], [-0.12, 0.08, z * 2], [-0.06, -0.04, z * 2]], 0.008, 16))]);
      arm.position.y = 1.025; const g = group(A.m[i], TOOL, body, arm); g.children[0].rotation.y = 0.45; g.children[0].position.x = 0.02; ctx.part(ST[i], g); return arm;
    });

    // ترابيزة التجميع: قايمين، لوحة عدة، رف وعلب، ومثبّت في النص
    for (const i of [3, 4]) ctx.part(ST[i], group(A.m[i], TOOL, mesh([
      box(1.0, 0.025, 0.75, 0, 0.875), ...[-0.45, 0.45].flatMap(x => [box(0.06, 0.87, 0.08, x, 0, -0.25), box(0.06, 0.05, 0.7, x), box(0.04, 1.075, 0.04, x, 0.9, -0.34)]),
      box(0.86, 0.06, 0.04, 0, 0.3, -0.25), box(0.871, 0.39, 0.02, 0, 1.25, -0.32), box(0.89, 0.02, 0.3, 0, 1.72, -0.2),
      ...[-0.33, -0.11, 0.11, 0.33].map(x => box(0.15, 0.1, 0.2, x, 1.74, -0.2)), i === 3 ? box(0.3, 0.07, 0.22, 0, 0.9, 0.05) : ctx.ring(0.15, 0.05, 0.07).rotateX(-Math.PI / 2).translate(0, 0.935, 0.05),
    ])));

    // مكتب التخطيط: لوحة جدول أسبوعي، وسهم لكل محطة
    const py = 7.5, bus = 6.95, plan = new THREE.Group(), head = [4.166 * PRESS, 1.2 * TOOL, 1.2 * TOOL, 1.98 * TOOL, 1.98 * TOOL];
    const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) if ((r * 2 + c) % 3 !== 1) cells.push(box(0.5, 0.2, 0.06, -1.24 + c * 0.62, py + 0.14 + r * 0.32, 0.1));
    plan.add(mesh([box(3.4, 1.3, 0.12, 0, py), box(3.2, 0.06, 0.06, 0, py + 1.12, 0.08), ...cells]));
    const down = (x, from, to) => [box(0.06, from - to - 0.26, 0.06, x, to + 0.26), new THREE.ConeGeometry(0.16, 0.28, 16).rotateX(Math.PI).translate(x, to + 0.14, 0)];
    ctx.push = mesh([box(0.06, py - bus, 0.06, 0, bus), box(A.m[4] - A.m[0] + 0.06, 0.06, 0.06, (A.m[4] + A.m[0]) / 2, bus - 0.03), ...A.m.flatMap((x, i) => down(x, bus, head[i] + 0.12))]);
    ctx.pull = mesh(down(0, py, 1.98 * TOOL + 0.12)); ctx.pull.visible = false; plan.add(ctx.push, ctx.pull); ctx.part('plan', plan);

    // خط الزمن: فوق انتظار، وتحت شغل
    ctx.line = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), undefined, 21); ctx.line.frustumCulled = false; ctx.line.userData.noSelect = true; ladder(ctx, 0); ctx.part('line', ctx.line);

    // قطعة التثبيت: صاج على شكل U وفيه فتحتين
    const u = new THREE.Shape([[-0.2, 0.2], [-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [0.13, 0.2], [0.13, -0.13], [-0.13, -0.13], [-0.13, 0.2]].map(p => new THREE.Vector2(...p)));
    const ear = x => ctx.ring(0.16, 0.07, 0.07).rotateY(Math.PI / 2).translate(x, 0.24, 0);
    const piece = mesh([new THREE.ExtrudeGeometry(u, { depth: 0.32, bevelEnabled: false }).translate(0, 0, -0.16), ear(-0.165), ear(0.165)]); piece.userData.noSelect = true; ctx.piece = ctx.part('piece', piece);
  },
  apart: { stock0: [0, 0, 2.2], stock1: [0, 0, 2.2], stock2: [0, 0, 2.2], stock3: [0, 0, 2.2], stock4: [0, 0, 2.2], stock5: [0, 0, 2.2], plan: [0, 1.6, 0] },
  steps: [
    { say: 'القطعة دي شغلها 3 دقايق، وقعدت 24 يوم. ليه؟', focus: ['piece'], labels: [{ text: () => 'فات ' + days.toFixed(1) + ' يوم', at: [0.1, 0, 0] }, { text: () => 'شغل ' + work + ' ثانية', at: [-0.1, 0, 0] }] },
    { say: 'الخريطة بتعد الانتظار. أطول كومة 7.6 يوم.', focus: ['stock1'], labels: NOW.map((d, i) => ({ part: 'stock' + i, text: i === 1 ? d + ' يوم' : String(d), size: i === 1 ? 0.036 : 0.028 })) },
    { say: 'كل محطة بجدول لوحدها، فالشغل بيتكوم بينهم. شيل الكومة.', focus: ['stock1'], select: 'stock1', explode: { stock1: [0, 4.6, 1] }, hide: ['piece'], labels: [{ part: 'press', text: '1 ثانية', size: 0.028, at: [-0.004, 0, 0] }, { part: 'weld1', text: '39 ثانية', size: 0.028 }, { part: 'plan', text: 'جدول أسبوعي', size: 0.032 }] },
    { say: 'لحام وتجميع في خلية واحدة، وجدول واحد. بقت 4.5 يوم.', focus: ['weld1', 'weld2', 'assy1', 'assy2'], explode: move, labels: [{ part: 'plan', text: () => mix(23.6, 4.5, melt).toFixed(1) + ' يوم' }, ...[0, 1, 5].map(i => ({ part: 'stock' + i, text: String(NEXT[i]), size: 0.028, at: [0, drop(i), 0] }))] },
    { say: 'الخريطة بتوريك الانتظار، مش المكن بس.', focus: ['line'], explode: move, labels: [{ text: 'Value Stream Map', at: [0, 0.045, 0] }, { text: 'من 23.6 لـ 4.5 يوم' }] },
  ],
  onStep() { s = 0; },
  tick(ctx) {
    const next = ctx.step >= 3 ? 1 : 0; e += (next - e) * (1 - Math.exp(-ctx.dt * 6)); melt = Math.min(1, Math.max(0, melt + (next ? ctx.dt / 1.8 : -ctx.dt * 4)));
    // الأكوام بتقصر من فوق، طبقة طبقة
    ctx.layers.forEach((list, i) => { const d = mix(NOW[i], NEXT[i], melt); for (const m of list) { const k = Math.min(1, Math.max(0, (d - m.userData.day) / Math.min(1, NOW[i] - m.userData.day))), y = FLOOR + m.userData.day * DAY; m.visible = k > 0.02; m.scale.y = Math.max(k, 0.02); m.position.y = y * (1 - m.scale.y); } list[0].parent.visible = d > 0.02; });
    ctx.push.visible = e < 0.5; ctx.pull.visible = !ctx.push.visible; ladder(ctx, e);
    // المكن شغال
    ctx.ram.position.y = 0.075 * (1 + Math.cos(ctx.t * 6)); ctx.arms.forEach((a, i) => { a.rotation.z = -0.05 * (1 + Math.cos(ctx.t * 3 + i * 1.7)); });
    // القطعة
    const T = TRIP[next], k = T.keys; s = (s + ctx.dt) % T.end; let i = 1; while (i < k.length - 1 && k[i].t < s) i++;
    const a = k[i - 1], b = k[i], f = Math.min(1, Math.max(0, (s - a.t) / (b.t - a.t || 1)));
    ctx.piece.position.set(mix(a.x, b.x, f), mix(a.y, b.y, f) + (Math.abs(b.x - a.x) > 0.01 ? Math.sin(f * Math.PI) * 0.5 : 0), 0); ctx.piece.rotation.y = ctx.t; days = mix(a.d, b.d, f); work = Math.round(mix(a.w, b.w, f));
  },
};

// خط الزمن المدرج: 11 قطعة أفقية و10 رأسية
function ladder(ctx, t) {
  const { THREE } = ctx, m = new THREE.Matrix4(), Z = 1.5, r = 0.11, seg = [];
  for (let i = 0; i < 6; i++) {
    seg.push({ x: mix(A.s[i], B.s[i], t), w: NEXT[i] ? WS : mix(WS, 0, t), y: NEXT[i] ? 0.75 : mix(0.75, 0.06, t) });
    if (i < 5) seg.push({ x: mix(A.m[i], B.m[i], t), w: W[i], y: 0.06 });
  }
  const edge = seg.slice(1).map((b, i) => (seg[i].x + seg[i].w / 2 + b.x - b.w / 2) / 2), L = [seg[0].x - WS / 2, ...edge, seg[10].x + WS / 2]; let n = 0;
  const put = (x, y, w, h) => ctx.line.setMatrixAt(n++, m.makeScale(Math.max(w, 0.001), Math.max(h, 0.001), r).setPosition(x, y, Z));
  seg.forEach((q, i) => { put((L[i] + L[i + 1]) / 2, q.y, L[i + 1] - L[i] + r, r); if (i) put(L[i], (q.y + seg[i - 1].y) / 2, r, Math.abs(q.y - seg[i - 1].y)); }); ctx.line.instanceMatrix.needsUpdate = true;
}
