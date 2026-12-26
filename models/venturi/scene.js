// أنبوبة فنشوري كلاسيك، المقاسات بالملي:
//   مدخل 50، زاوية التضييق 21، طول العنق = قطره، زاوية التوسيع 15 (المعتاد من 7 إلى 15)
//   نسبة القطرين 0.5 (جوه المدى 0.2 إلى 0.8) عشان المساحة تطلع الربع بالظبط
// من غير رفرنس: سمك الجدار 3، طول المدخل والمخرج، الحوامل.
const D = 25, d = 12.5, tan = g => Math.tan(g * Math.PI / 180), IN = 30, CON = (D - d) / tan(10.5), TH = 25, DIV = (D - d) / tan(7.5), OUT = 30;
const X = [0, IN, IN + CON, IN + CON + TH, IN + CON + TH + DIV, IN + CON + TH + DIV + OUT], L = X[5], Y = 48;
const radius = x => x <= X[1] ? D : x < X[2] ? D - (x - X[1]) * tan(10.5) : x <= X[3] ? d : x < X[4] ? d + (x - X[3]) * tan(7.5) : D;
// A1*v1 = A2*v2: الوقت في كل حتة بيتناسب مع مساحتها
const N = 500, time = [0]; for (let i = 1; i <= N; i++) time.push(time[i - 1] + radius(L * (i - 0.5) / N) ** 2);
const map = u => { const t = u * time[N]; let i = 1; while (i < N && time[i] < t) i++; return (i - 1 + (t - time[i - 1]) / (time[i] - time[i - 1])) / N; };

export default {
  title: 'ليه المية بتسرع في الماسورة الضيقة؟',
  size: 0.42,
  build(ctx) {
    const { THREE } = ctx, V = (r, x) => new THREE.Vector2(r, x), W = 3;
    const piece = (name, xs) => { const p = [...xs.map(x => V(radius(x), x)), ...[...xs].reverse().map(x => V(radius(x) + W, x))]; p.push(p[0].clone()); const m = new THREE.Mesh(new THREE.LatheGeometry(p, 48).rotateZ(-Math.PI / 2)); m.position.set(-L / 2, Y, 0); ctx.part(name, m); };
    piece('inlet', [X[0], X[1], X[2]]); piece('throat', [X[2], X[3]]); piece('outlet', [X[3], X[4], X[5]]);
    ctx.lines = [[0, 0], [0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]].map(([a, b], i) => ctx.flow('water' + i, { points: Array.from({ length: 91 }, (_, k) => { const x = L * k / 90, r = radius(x); return [x - L / 2, Y + a * r, b * r]; }), count: 26, radius: 1.9, map }));
    const st = new THREE.Group(); for (const x of [X[1] / 2, X[5] - OUT / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, Y - D - W, 36)); b.position.set(x - L / 2, (Y - D - W) / 2, 0); st.add(b); } ctx.part('stand', st);
  },
  apart: { inlet: [-30, 26, 0], throat: [0, 26, 0], outlet: [30, 26, 0], stand: [0, 0, 0] },
  steps: [
    { say: 'بص على النقط. ليه بتجري في النص؟' },
    { say: 'نفس كمية المية لازم تعدي من مكان أضيق.', focus: ['throat'], glass: true },
    { say: 'القطر النص، يعني المساحة الربع.', focus: ['throat'], glass: true, select: 'throat', explode: { throat: [0, 62, 0] }, labels: [{ part: 'inlet', text: 'مساحة 4' }, { part: 'throat', text: 'مساحة 1' }] },
    { say: 'فالسرعة لازم تبقى أربع أضعاف.', focus: ['throat'], glass: true, labels: [{ part: 'inlet', text: 'سرعة 1' }, { part: 'throat', text: 'سرعة 4', at: [0, 0.02, 0] }] },
    { say: 'المكان يضيق، السرعة تزيد.', labels: [{ text: 'أضيق = أسرع' }] },
  ],
  tick(ctx) { for (const l of ctx.lines) l.move(ctx.dt * 0.09); },
};
