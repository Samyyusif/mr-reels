// المقاسات بالملي، من محرك Toyota 2JZ:
//   قطر الأسطوانة 86، المشوار 86 (يعني نص قطر الكرنك 43)، طول الذراع 142
//   من مركز البنز لسطح المكبس 34، قطر البنز 22، طول البنز 57، شنبرين ضغط وشنبر زيت (1.0 و1.2 و2.8)
// تقريبي من غير رفرنس: قطر بنز الكرنك 52، طول جسم المكبس تحت البنز 26، شكل أثقال الكرنك، سمك جدار الأسطوانة.
const R = 43, ROD = 142, CY = 78, T = 4;
const deg = t => Math.round(t / T * 360) % 360;

export default {
  title: 'إزاي المكبس بيلف عمود الكرنك؟',
  size: 0.4,
  timeline: { duration: T },
  build(ctx) {
    const { THREE } = ctx, V = (x, y) => new THREE.Vector2(x, y), at = (g, x, y, z) => { const m = new THREE.Mesh(g); m.position.set(x, y, z); return m; };
    // الكرنك: خدين بأثقال، وبنز بعيد 43 عن المركز
    const web = new THREE.Shape(); web.moveTo(-30, 44); web.absarc(0, R, 34, Math.PI * 0.95, Math.PI * 0.05, true); web.lineTo(36, 0); web.lineTo(58, -14); web.absarc(0, 0, 62, -Math.PI * 0.08, -Math.PI * 0.92, true); web.lineTo(-36, 0); web.closePath();
    const webG = z => new THREE.ExtrudeGeometry(web, { depth: 16, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, z), crank = new THREE.Group();
    crank.add(new THREE.Mesh(webG(-31)), new THREE.Mesh(webG(15)), at(ctx.ring(26, 0, 30), 0, R, 0), at(ctx.ring(31, 0, 26), 0, 0, -44), at(ctx.ring(31, 0, 26), 0, 0, 44)); crank.position.y = CY; ctx.crank = ctx.part('crank', crank);
    // الذراع: عين كبيرة، عين صغيرة، وساق بتضيق لفوق
    const sh = new THREE.Shape([V(-15, 34), V(15, 34), V(10, ROD - 13), V(-10, ROD - 13)]), cut = new THREE.Shape([V(-9, 44), V(9, 44), V(5.5, ROD - 24), V(-5.5, ROD - 24)]); sh.holes.push(new THREE.Path(cut.getPoints().reverse()));
    const rod = new THREE.Group(); rod.add(at(ctx.ring(38, 26, 24), 0, 0, 0), at(ctx.ring(16, 11, 24), 0, ROD, 0), new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 18, bevelEnabled: false }).translate(0, 0, -9)), at(new THREE.BoxGeometry(18, 80, 5), 0, 82, 0)); rod.position.y = CY; ctx.rod = ctx.part('rod', rod);
    // المكبس: نقطة الأصل عند البنز
    const p = [V(0, 34), V(42.9, 34), V(42.9, 27), V(39, 27), V(39, 26), V(42.9, 26), V(42.9, 21.2), V(39, 21.2), V(39, 20), V(42.9, 20), V(42.9, 15.8), V(39, 15.8), V(39, 13), V(42.9, 13), V(42.9, -26), V(38.5, -26), V(38.5, 11), V(0, 25)];
    const pis = new THREE.Group(); pis.add(new THREE.Mesh(new THREE.LatheGeometry(p, 48)), at(ctx.ring(11, 6.4, 57), 0, 0, 0));
    for (const [y, h] of [[26.5, 0.9], [20.6, 1.1], [14.4, 2.6]]) pis.add(at(new THREE.CylinderGeometry(43, 43, h, 48, 1, true), 0, y, 0));
    pis.position.y = CY; ctx.pis = ctx.part('piston', pis);
    ctx.part('cylinder', at(new THREE.LatheGeometry([V(43.1, -76), V(49, -76), V(49, 60), V(43.1, 60), V(43.1, -76)], 48), 0, CY + ROD + 24, 0));
  },
  apart: 'y',
  steps: [
    { say: 'المكبس بيتحرك في خط، والعمود بيلف. إزاي؟' },
    { say: 'الذراع ماسك المكبس من فوق، والكرنك من تحت.', focus: ['rod'] },
    { say: 'الانفجار بيزق المكبس لتحت.', focus: ['piston'], select: 'piston', explode: { cylinder: [0, 150, 0] }, time: [0.6, 1.2], speed: 0, labels: [{ part: 'piston', text: 'قطر 86 مم', at: [0.1, -0.02, 0] }] },
    { say: 'نقطة الربط بعيدة عن المركز، فالزقة بتلف الكرنك.', focus: ['crank'], speed: 0.6, labels: [{ part: 'cylinder', text: ctx => deg(ctx.time) + ' درجة' }] },
    { say: 'نص لفة تنزله، ونص لفة تطلعه.', focus: ['piston'], glass: true, labels: [{ part: 'cylinder', text: 'المشوار 86 مم' }] },
  ],
  tick(ctx) {
    const a = ctx.time / T * Math.PI * 2, x = -R * Math.sin(a), y = R * Math.cos(a), top = y + Math.sqrt(ROD * ROD - x * x);
    ctx.crank.rotation.z = a; ctx.rod.position.set(x, y, 0); ctx.rod.rotation.z = Math.atan2(x, top - y); ctx.pis.position.y = top;
  },
};
