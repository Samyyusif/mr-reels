// المقاسات بالملي، من كتالوج KHK (تروس حقيقية، موديول 1، زاوية ضغط 20):
//   40 سنة (SS1-40):  ثقب 10، صرة 35، قطر الخطوة 40، القطر الخارجي 42، عرض السن 10، عرض الصرة 10
//   20 سنة (KSG1-20): ثقب 6،  صرة 15، قطر الخطوة 20، القطر الخارجي 22، عرض السن 10، عرض الصرة 10
// من غير رفرنس: الحامل والأعمدة، للعرض بس.
const BIG = 40, SMALL = 20, M = 1, DIST = (BIG + SMALL) * M / 2, SPEED = 0.7;
let angle = 0, start = 0;
const turns = a => (Math.floor(a / (Math.PI * 2) * 10) / 10).toFixed(1);

export default {
  title: 'ليه الترس الصغير أسرع؟',
  size: 0.32,
  build(ctx) {
    const { THREE } = ctx, Y = 32;
    const gear = (teeth, hole, hub, x) => {
      const g = new THREE.Group(), back = new THREE.Mesh(ctx.ring(hub / 2, hole / 2, 10)); back.position.z = -10;
      g.add(new THREE.Mesh(ctx.gear({ teeth, module: M, thickness: 10, hole: hole / 2 })), back); g.position.set(x, Y, 0); return g;
    };
    ctx.big = ctx.part('big', gear(BIG, 10, 35, -DIST / 3));
    ctx.small = ctx.part('small', gear(SMALL, 6, 15, DIST * 2 / 3));
    const stand = new THREE.Group();
    for (const [x, r] of [[-DIST / 3, 5], [DIST * 2 / 3, 3]]) {
      const axle = new THREE.Mesh(ctx.ring(r * 0.97, 0, 34)); axle.position.set(x, Y, -9);
      const post = new THREE.Mesh(new THREE.BoxGeometry(12, Y + 8, 5)); post.position.set(x, (Y + 8) / 2, -21); stand.add(axle, post);
    }
    ctx.part('stand', stand);
  },
  apart: { big: [-6, 0, 30], small: [12, 0, 44], stand: [0, 0, 0] },
  steps: [
    { say: 'الاتنين لازقين في بعض. ليه الصغير أسرع؟' },
    { say: 'كل سن هنا بيزق سن واحد هناك.', focus: ['small'], pace: 0.35 },
    { say: 'الكبير 40 سنة، والصغير 20. امسك الصغير وفكه.', focus: ['small'], select: 'small', explode: { small: [14, 0, 22] }, pace: 0, labels: [{ part: 'big', text: '40 سنة' }, { part: 'small', text: '20 سنة' }] },
    { say: 'الكبير لف مرة، فالصغير لازم يلف مرتين.', focus: ['small'], pace: 1.6, labels: [{ part: 'big', text: () => turns(angle - start) + ' لفة' }, { part: 'small', text: () => turns((angle - start) * BIG / SMALL) + ' لفة' }] },
    { say: 'نص السنان، ضعف السرعة.', labels: [{ text: 'نص السنان = ضعف السرعة' }] },
  ],
  onStep() { start = angle; },
  tick(ctx) {
    angle += ctx.dt * SPEED * (this.steps[ctx.step]?.pace ?? 1);
    ctx.big.rotation.z = angle;
    ctx.small.rotation.z = -angle * BIG / SMALL + Math.PI + Math.PI / SMALL;
  },
};
