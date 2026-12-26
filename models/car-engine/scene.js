// موتور Toyota 4A-FE (كورولا وكارينا، 1587 سي سي، 4 سلندر، 16 صباب). المقاسات بالملي. المجسمات في engine.glb ومتولدة من build.py.
// كتيب صيانة تويوتا للموتور ده (apps.techcollege.dk، سبتمبر 1989):
//   قطر السلندر 81، قطر البستم 80.93 لـ 80.96، بنز الكرنك 40، كرسي الكرنك 48، صباب السحب 91.45 والعادم 91.90، ساق الصباب 6
//   سوستة الصباب 43.8 حرة و34.7 متركبة، التكية 28، كراسي الكامات 23 (والأمامي للعادم 25)، ارتفاع الكامة 35.26 و34.96، ترتيب الإشعال 1-3-4-2
//   ترتيب الأجزاء وشكلها من رسومات الصفحات EM-2 وEM-39 وEM-56 وCO-2 وCO-6 وLU-2 وLU-9
// toyotaman.ru: السحب يفتح 18 درجة قبل فوق ويقفل 46 بعد تحت، والعادم يفتح 52 قبل تحت ويقفل 12 بعد فوق
// Wikipedia: المشوار 77، ونسبة الانضغاط 9.5. MaXpeedingRods: طول البيل 122.
// متقاسة من رسمتين القطاع في EM-2 (الدقة حوالي 2 مم): المسافة بين السلندرات 87.5، سطح البلوك 190.9 فوق الكرنك، مكان الكامات، زاوية الصبابات 22.3،
//   أقطار رؤوس الصبابات 29.5 و25.5، أثقال الكرنك، الحدافة 264، الطنابير، الكارتير، مواسير السحب والعادم، طلمبة المية.
// محسوبة: 48 سنة للكامة و24 للكرنك و117 للسير (خطوة 8 مم) لأنها بتقفل على المسافة المتقاسة، وشكل الكامة من ارتفاعها وتوقيتها.
// من غير رفرنس: سمك الشنابر، عدد سنان ترسين الكامات وروتور الزيت والحدافة، الدينامو كله، جسم الإسبراتير، التجويفات الداخلية في وش السلندر، وشكل السطح الخارجي للبلوك.
// مش مرسوم: أغطية السير، المارش، الحساسات، الأسلاك، وعازل حرارة العادم.
const XC = [-131.25, -43.75, 43.75, 131.25], FIRE = [0, 540, 180, 360], R = 38.5, ROD = 122, CY = 307, CZ = 37, VX = 16.4, TILT = 11.15 * Math.PI / 180, S = Math.sin(TILT), C = Math.cos(TILT), DEG = Math.PI / 180, SEAT = 61.7;
const R1 = 24 * 8 / 2 / Math.PI, R2 = 2 * R1;
let theta = 0, run = 0, pace = 1;

// رفع الصباب من نفس معادلة شكل الكامة في build.py
function lift(phi, L) { const p = Math.abs(phi) * DEG, h = 61 * DEG, am = 17 * L / 7.26, v = 2 * L / h, p2 = v / am, ap = v / (h - p2); return p >= h ? 0 : p <= p2 ? L - am * p * p / 2 : ap * (h - p) ** 2 / 2; }
const wrap = a => ((a + 360) % 720 + 720) % 720 - 360, cyc = i => ((theta / DEG - FIRE[i]) % 720 + 720) % 720;
const inLift = i => Math.max(0, lift(wrap(cyc(i) - 464) / 2, 7.26) - 0.2), exLift = i => Math.max(0, lift(wrap(cyc(i) - 250) / 2, 6.96) - 0.25);
const pinY = i => { const a = theta + (i === 1 || i === 2 ? Math.PI : 0), z = R * Math.sin(a), y = R * Math.cos(a); return [y, z, y + Math.sqrt(ROD * ROD - z * z)]; };
const STROKES = [[0, 'انفجار'], [180, 'طرد'], [360, 'سحب'], [540, 'ضغط']], stroke = i => STROKES[Math.floor(cyc(i) / 180)][1];

// سير على مجموعة طنابير في مستوى z,y. الاتجاه مع عقارب الساعة من قدام. s = -1 يعني البكرة بتزق السير من بره
function beltPath(list) {
  const n = list.length, seg = []; const T = list.map((a, i) => { const b = list[(i + 1) % n], dx = b.z - a.z, dy = b.y - a.y, d = Math.hypot(dx, dy), f = Math.atan2(dy, dx) + Math.asin((b.s * b.r - a.s * a.r) / d), r = [Math.sin(f), -Math.cos(f)]; return { a: [a.z - a.s * a.r * r[0], a.y - a.s * a.r * r[1]], b: [b.z - b.s * b.r * r[0], b.y - b.s * b.r * r[1]], f }; });
  list.forEach((c, i) => { const p = T[(i + n - 1) % n], q = T[i]; let sweep = p.f - q.f; sweep = c.s > 0 ? ((sweep % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) : -((((-sweep) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)); seg.push({ c, f0: p.f, w: sweep, L: Math.abs(sweep) * c.r }, { p: q.a, q: q.b, f: q.f, L: Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) }); });
  const L = seg.reduce((a, g) => a + g.L, 0);
  return { L, seg, at(s) { s = ((s % L) + L) % L; for (const g of seg) { if (s <= g.L) { if (g.p) { const u = s / g.L; return [g.p[0] + (g.q[0] - g.p[0]) * u, g.p[1] + (g.q[1] - g.p[1]) * u, g.f]; } const f = g.f0 - g.w * s / g.L, r = [Math.sin(f), -Math.cos(f)]; return [g.c.z - g.c.s * g.c.r * r[0], g.c.y - g.c.s * g.c.r * r[1], f]; } s -= g.L; } return this.at(0); } };
}
// مكان بكرة الشد: على الناحية المرخية، وبعدها محسوب عشان طول السير يطلع 117 سنة
const PH = Math.atan2(CZ, CY), idlerAt = p => ({ z: 93 * Math.sin(PH) - p * Math.cos(PH), y: 93 * Math.cos(PH) + p * Math.sin(PH), r: 26.6, s: -1 });
const crankC = { z: 0, y: 0, r: R1, s: 1 }, camC = { z: CZ, y: CY, r: R2, s: 1 }; let lo = 30, hi = 62; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; beltPath([crankC, idlerAt(m), camC]).L > 936 ? lo = m : hi = m; }
const IDLER = idlerAt(lo), BELT = beltPath([crankC, IDLER, camC]), ACC = beltPath([{ z: 0, y: 0, r: 65.5, s: 1 }, { z: -67, y: 120, r: 55.5, s: 1 }, { z: 150, y: 55, r: 33.5, s: 1 }]);

const INSIDE = ['blockF', 'headF', 'coverF', 'panF', 'gasketF'], FLOWS = ['gas', 'oil', 'water'], OUTER = ['intake', 'injectors', 'exhaust', 'distributor', 'waterpipes', 'thermostat', 'waterpump', 'accbelt', 'alternator', 'oilfilter', 'crankpulley'];
const NAMES = ['block', 'blockF', 'head', 'headF', 'cover', 'coverF', 'pan', 'panF', 'gasket', 'gasketF', 'headbolts', 'camcaps', 'caps', 'mains', 'crank', 'flywheel', 'crankpulley', 'rods', 'pistons', 'rings', 'camIn', 'camEx', 'valvesIn', 'valvesEx', 'springs', 'lifters', 'plugs', 'timing', 'idler', 'intake', 'injectors', 'exhaust', 'distributor', 'strainer', 'oilpump', 'oilfilter', 'waterpump', 'waterpipes', 'thermostat', 'accbelt', 'alternator', ...FLOWS];
const only = (...n) => NAMES.filter(x => !n.includes(x)), hide = (...n) => n.flat();
const TRAIN = ['crank', 'rods', 'pistons', 'rings'], VALVES = ['valvesIn', 'valvesEx', 'springs', 'lifters'], CAMS = ['camIn', 'camEx'];
const p2 = (name, o) => ({ [name]: o, [name + 'F']: o });

export default {
  title: 'ليه كل جزء في موتور العربية شكله كده؟',
  size: 0.5,
  revealTime: 1.8,
  async build(ctx) {
    const { THREE } = ctx, { scene } = await ctx.glb('engine.glb'), N = Object.fromEntries(scene.children.map(c => [c.name, c])), G = (...k) => { const g = new THREE.Group(); for (const c of k) g.add(typeof c === 'string' ? N[c] : c); return g; };
    const spin = (name, y, z) => { const g = G(name); g.position.set(0, y, z); return g; }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const part = (name, ...k) => ctx.part(name, G(...k)); N.leads.userData.noEdges = true;
    for (const n of ['block', 'blockF', 'head', 'headF', 'cover', 'coverF', 'pan', 'panF', 'gasket', 'gasketF', 'headbolts', 'camcaps', 'caps', 'plugs', 'intake', 'injectors', 'exhaust', 'strainer', 'oilfilter', 'thermostat', 'waterpipes']) part(n, n);
    part('mains', 'mainbearings'); part('distributor', 'distributor', 'leads');
    // اللي بيلف مع الكرنك
    const c = ctx.spin = { crank: spin('crank', 0, 0), fly: spin('flywheel', 0, 0), cpul: spin('crankpulley', 0, 0), ctim: spin('cranktiming', 0, 0), cin: spin('camIn', CY, -CZ), cex: spin('camEx', CY, CZ), cam: spin('campulley', CY, CZ), idl: spin('idler', IDLER.y, IDLER.z), ri: spin('rotorIn', 0, 0), ro: spin('rotorOut', 0, 2.6), imp: spin('impeller', 120, -67), wpp: spin('wppulley', 120, -67), alt: spin('altpulley', 55, 150) };
    part('crank', c.crank); part('flywheel', c.fly); part('crankpulley', c.cpul); part('camIn', c.cin); part('camEx', c.cex); part('idler', c.idl); part('oilpump', 'oilpump', c.ri, c.ro); part('waterpump', 'waterpump', c.imp, c.wpp); part('alternator', 'alternator', c.alt);
    const four = (...names) => XC.map((x, i) => { const g = new THREE.Group(); for (const n of names) g.add(i ? N[n].clone() : N[n]); g.position.x = x; return g; });
    ctx.rods = four('rod'); ctx.pis = four('piston'); ctx.rin = four('rings'); ctx.vi = four('valvesIn'); ctx.ve = four('valvesEx'); ctx.li = four('liftersIn'); ctx.le = four('liftersEx');
    part('rods', ...ctx.rods); part('pistons', ...ctx.pis); part('rings', ...ctx.rin); part('valvesIn', ...ctx.vi); part('valvesEx', ...ctx.ve); part('lifters', ...ctx.li, ...ctx.le);

    // سوست الصبابات: اللفات أقرب لبعض تحت. الطول المتركب 34.7
    const pts = []; for (let i = 0; i <= 78; i++) { const u = i / 78, a = u * 6.5 * Math.PI * 2; pts.push(V(10.2 * Math.cos(a), 1.7 + 31.3 * (0.62 * u + 0.38 * u * u), 10.2 * Math.sin(a))); }
    const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 78, 1.7, 5, false); ctx.sp = [];
    for (const side of [-1, 1]) XC.forEach((x, i) => { for (const q of [-VX, VX]) ctx.sp.push({ i, side, p: V(x + q, CY - SEAT * C, side * (CZ - SEAT * S)), q: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), side * TILT), s: V(1, 1, 1) }); }); ctx.coils = new THREE.InstancedMesh(coil, undefined, 16); ctx.coils.frustumCulled = false;

    // السيور
    const band = (path, x0, x1, inn, out, M) => { const pos = [], idx = []; for (let i = 0; i < M; i++) { const [z, y, f] = path.at(i / M * path.L), rz = Math.sin(f), ry = -Math.cos(f); for (const [o, x] of [[inn, x0], [inn, x1], [-out, x1], [-out, x0]]) pos.push(x, y + ry * o, z + rz * o); for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = ((i + 1) % M) * 4 + k, d = ((i + 1) % M) * 4 + (k + 1) % 4; idx.push(a, c, b, b, c, d); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return new THREE.Mesh(flat); };
    const teeth = ctx.teeth = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.9, 1.35, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 7.2), undefined, 117); teeth.frustumCulled = false;
    part('timing', c.ctim, c.cam, band(BELT, -244, -225, 0.7, 1.6, 180), teeth); part('accbelt', band(ACC, -288, -268, 1.2, 2.4, 140));
    // سن الطنبورة لازم يقابل فراغ في السير: نقطة أسفل الكرنك هي البداية
    ctx.s0 = (() => { let best = 0, d = 1e9; for (let s = 0; s < BELT.L; s += 0.1) { const [z, y] = BELT.at(s), e = Math.hypot(z, y + R1); if (e < d) { d = e; best = s; } } return best + 4; })();
    ctx.camOff = (() => { let best = 0, d = 1e9; for (let s = 0; s < BELT.L; s += 0.1) { const [z, y] = BELT.at(s), e = Math.hypot(z - CZ, y - CY - R2); if (e < d) { d = e; best = s; } } const k = (((ctx.s0 - best) % 8) + 8) % 8; return (k + 4) / R2; })();

    // السوايل والغازات: نقط ماشية على مسارات
    const dots = (name, n, r) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), undefined, n); m.frustumCulled = false; m.userData.noSelect = m.userData.ignoreSize = true; ctx.part(name, m); return m; }, m4 = new THREE.Matrix4();
    const stream = (name, paths, gap, r) => { const P = paths.map(p => { const k = new THREE.CatmullRomCurve3(p.map(q => V(...q)), false, 'centripetal'); const L = k.getLength(), n = Math.round(L / gap); return { n, L, table: k.getSpacedPoints(Math.ceil(L / 6)) }; }), m = dots(name, P.reduce((a, p) => a + p.n, 0), r); return s => { let j = 0; for (const p of P) for (let i = 0; i < p.n; i++) { const u = ((i + s / gap) % p.n) / p.n * (p.table.length - 1), a = Math.floor(u), f = u - a, A = p.table[a], B = p.table[Math.min(p.table.length - 1, a + 1)]; m.setMatrixAt(j++, m4.makeTranslation(A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, A.z + (B.z - A.z) * f)); } m.instanceMatrix.needsUpdate = true; }; };
    const up = [[-116, -172, -5], [-118, -122, -5], [-165, -102, -2], [-196, -94, 0], [-212, -70, 3], [-206, -38, 10], [-206, -20, 38], [-207, -25, 66], [-170, 40, 80], [-60, 88, 84], [-24, 90, 104], [-20, 88, 140], [-20, 104, 146], [-18, 90, 120], [-20, 70, 88], [0, 53, 76]];
    ctx.oil = stream('oil', [up, ...[-175, -87.5, 0, 87.5, 175].map((x, k) => [[0, 53, 76], [x * 0.5, 53, 76], [x, 53, 76], [x, 32, 38], [x, 18, 16], [x, -12, 6], ...(k === 2 ? [] : [[x + (k < 2 ? 1 : -1) * 24, 12, 0], [XC[k < 2 ? k : k - 1], (k === 0 || k === 4 ? 1 : -1) * 38, 0]])]),
      [[0, 53, 76], [-175, 53, 76], [-184, 120, 58], [-184, 200, 58], [-186, 286, 50], [-180, 307, 37], [-90, 307, 37], [60, 307, 37], [180, 307, 37]], [[-186, 286, 50], [-188, 300, 0], [-180, 307, -37], [-90, 307, -37], [60, 307, -37], [180, 307, -37]],
      ...[-80, 5, 90].map(x => [[x, 296, 48], [x + 6, 276, 50], [x + 6, 200, 57], [x + 6, 100, 57], [x + 4, 10, 70], [x, -60, 60], [x * 0.5 - 60, -130, 30], [-116, -172, 0]])], 14, 4);
    const side = z => XC.flatMap((x, i) => [[[-186, 128, z * 0.8], ...XC.slice(0, i + 1).flatMap((q, k) => [[q, 135 + 6 * k, z]]), [x + 6, 188, z], [x + 8, 212, z * 0.7], [Math.min(190, x + 60), 226, z * 0.35], [196, 225, 28], [250, 225, 32]]]);
    ctx.water = stream('water', [[[292, 215, -30], [256, 215, -30], [236, 214, -34], [236, 206, -70], [210, 178, -96], [170, 150, -92], [90, 128, -82], [0, 123, -80], [-110, 121, -84], [-180, 120, -104], [-203, 120, -100], [-204, 120, -72], [-203, 142, -60], [-196, 146, -30], [-186, 128, 0]], ...side(-51), ...side(51)], 16, 4.6);
    // الشحنة: كل نقطة بتدخل من السحب وتتضغط وتتمدد وتخرج من العادم
    const W = 12, gas = dots('gas', 4 * 2 * W, 4.2), rnd = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const IN = new THREE.CatmullRomCurve3([V(0, 330, -268), V(0, 270, -248), V(0, 229, -203), V(0, 227, -112), V(0, 229, -62), V(0, 218, -27), V(0, 200, -14)]), EX = new THREE.CatmullRomCurve3([V(0, 200, 14), V(0, 214, 27), V(0, 219, 62), V(0, 217, 100), V(0, 203, 145), V(0, 182, 190), V(0, 160, 222), V(0, 136, 230)]);
    ctx.gas = () => { let j = 0; for (let i = 0; i < 4; i++) for (let b = 0; b < 2; b++) for (let k = 0; k < W; k++, j++) {
      const id = i * 40 + b * 17 + k, t0 = theta / DEG - FIRE[i] - 360 - b * 720, u = ((t0 + 130) % 1440 + 1440) % 1440 - 130, enter = 14 + 170 * (k + 0.5) / W, leave = 540 + 175 * (1 - rnd(id + 3)) , xs = rnd(id + 9) > 0.5 ? 1 : -1; let p = null, r = 1;
      if (u < enter) { const w = 1 - (enter - u) / 130; if (w > 0) { p = IN.getPoint(w); p.x = XC[i] + xs * VX * Math.max(0, (w - 0.62) / 0.38); } }
      else if (u < leave) { const [, , top] = pinY(i), h0 = top + 33, h1 = 199, a = rnd(id) * 6.283, q = 33 * Math.sqrt(rnd(id + 5)), y = h0 + (h1 - h0) * (0.05 + 0.9 * rnd(id + 7)), m = Math.min(1, (u - enter) / 30), e = Math.max(0, 1 - (leave - u) / 30); p = V(XC[i] + q * Math.cos(a) * m, y, -14 * (1 - m) + q * Math.sin(a) * m); if (e > 0) p.lerp(V(XC[i] + xs * VX, 200, 14), e); r = u < 360 ? 1 : 1 + 0.75 * Math.min(1, (u - 360) / 40); }
      else { const w = (u - leave) / 130; if (w < 1) { p = EX.getPoint(w); p.x = XC[i] + xs * VX * Math.max(0, 1 - w / 0.3); const v = Math.max(0, (w - 0.35) / 0.5); p.x += (45 - XC[i]) * Math.min(1, v * v * (3 - 2 * Math.min(1, v))); r = 1.6; } }
      gas.setMatrixAt(j, p ? m4.makeScale(r, r, r).setPosition(p) : m4.makeScale(0, 0, 0)); } gas.instanceMatrix.needsUpdate = true; };
    theta = 0.6; this.move(ctx); part('springs', ctx.coils);
  },

  info: {
    block: { name: 'البلوك', use: 'جسم الموتور. فيه السلندرات، ومجاري المية والزيت، وكراسي الكرنك.', why: 'حديد زهر عشان يستحمل احتكاك الشنابر والحرارة. السلندرات لازقة في بعض عشان الموتور يقصر، والمية حواليهم من بره. تحت فيه 5 حواجز عرضية: الانفجار بيزق وش السلندر لفوق والكرنك لتحت، والحواجز هي اللي ماسكة الاتنين في بعض.' }, blockF: 'block',
    crank: { name: 'عمود الكرنك', use: 'بيحول طلوع ونزول البساتم للف.', why: 'البنوز بعيدة 38.5 مم عن المحور، والبعد ده هو دراع العزم، وضعفه هو المشوار 77 مم. بنز 1 و4 ناحية، و2 و3 الناحية التانية، فبستمين يطلعوا وبستمين ينزلوا ويوازنوا بعض. الـ 8 أثقال بتقلل الحمل على الكراسي، والخروم بتوصل الزيت من الكراسي للبنوز.' },
    mains: { name: 'السبايك وكراسي الكرنك', use: 'السبايك الطبقة اللي الكرنك بيلف عليها، والكراسي بتمسكه من تحت.', why: 'السبيكة أطرى من الكرنك عن قصد: لو حصل تآكل، تتآكل هي وتتغير برخص. نصين عشان تتركب على عمود حتة واحدة. المجرى اللي جواها بيوزع الزيت، والكرنك بيعوم على طبقة زيت أرفع من شعرة. الهلالين في النص بيمنعوا الكرنك يتحرك قدام وورا.' }, caps: 'mains',
    rods: { name: 'البيل (ذراع التوصيل)', use: 'بيوصل قوة البستم للكرنك.', why: 'مقطعه حرف I: المعدن في الأطراف اللي بتقاوم الانحناء، ومتشال من النص عشان يخف. كل جرام فيه بيتشد ويتزق مع كل لفة. العين الكبيرة بتتفك نصين عشان تلبس على بنز الكرنك، وطوله 122 مم بين المركزين.' },
    pistons: { name: 'البستم', use: 'بياخد ضغط الانفجار ويزق البيل.', why: 'ألومنيوم عشان يبقى خفيف وينقل الحرارة. أصغر من السلندر بـ 0.06 لـ 0.08 مم عشان لما يسخن يتمدد وما يقفش. الجنب مقطوع عند البنز لأن القوة الجانبية بتيجي من ناحيتين بس. والتجاويف اللي فوق بتبعده عن الصبابات.' },
    rings: { name: 'الشنابر', use: 'أول اتنين بيحبسوا الضغط، والتالت بيكشط الزيت من على جدار السلندر.', why: 'مفتوحة من مكان واحد وأوسع من السلندر شوية، فبتفضل فاردة على الجدار زي السوستة. ضغط الانفجار كمان بيدخل وراها ويزقها أكتر. الفتحات بتتوزع بعيد عن بعض عشان الضغط ما يلاقيش طريق مستقيم. الشنبر الأول ستانلس لأنه أقرب واحد للنار.' },
    gasket: { name: 'جوان وش السلندر والمسامير', use: 'بيقفل بين البلوك والوش، ويمنع النار والمية والزيت يختلطوا.', why: 'حوالين كل سلندر حلقة أسمك شوية، فقوة المسامير بتتركز عندها هي. المسامير 10 وطويلة: الطويل بيتمط زي السوستة ويفضل شادد لما الموتور يسخن ويبرد. عشان كده لو الموتور سخن زيادة الوش بيتعوج والجوان بيسرب.' }, gasketF: 'gasket', headbolts: 'gasket',
    head: { name: 'وش السلندر', use: 'سقف السلندرات. فيه غرف الاحتراق ومداخل الهوا ومخارج العادم.', why: 'ألومنيوم عشان يسرّب الحرارة بسرعة. سقف الغرفة مايل من الناحيتين زي الجمالون، فيساع 4 صبابات كبار والبوجيه في النص. الهوا يدخل من ناحية والعادم يخرج من التانية، فالغازات بتمشي في اتجاه واحد.' }, headF: 'head',
    valvesIn: { name: 'الصبابات (البلوف)', use: 'السحب بيدخل الهوا والبنزين، والعادم بيخرج المحروق.', why: 'راسها مخروط 45 درجة: كل ما الضغط يزيد تقفل أحسن، وبتتوسط مكانها لوحدها. السحب (حوالي 29 مم) أكبر من العادم (25) لأن اللي بيدخله ضغط الجو بس، والعادم بيطلع بضغطه. صبابين صغيرين بدل واحد كبير: فتحة أوسع ووزن أخف.' }, valvesEx: 'valvesIn',
    springs: { name: 'السوست والتكيهات', use: 'السوستة بتقفل الصباب، والتكية بتستقبل زقة الكامة.', why: 'لفات السوستة مش متساوية المسافات عشان ما ترنش وتسيب الصباب يرجّع في السرعات العالية. التكية كوباية قطرها 28 مم لأن نقطة لمس الكامة بتبعد عن النص لحد 13.6 مم. فوقها قرص بيتغير سمكه لظبط الخلوص: 0.15 لـ 0.25 مم للسحب.' }, lifters: 'springs',
    camEx: { name: 'عمود الكامات', use: 'بيفتح الصبابات في معادها.', why: 'شكل البيضة هو البرنامج: جنبها بيحدد سرعة الفتح، وارتفاعها 35.26 مم بيحدد الفتحة، وعرض قمتها بيحدد المدة. السير بيلف كامة العادم، وترس صغير منها بيلف كامة السحب، فاحتاجوا طنبورة واحدة والوش بقى أضيق. ترس السحب نصين بينهم سوستة عشان ما يخبطش.' }, camIn: 'camEx', camcaps: 'camEx',
    timing: { name: 'سير الكاتينة', use: 'بيربط الكرنك بالكامات عشان كل صباب يفتح والبستم في مكانه الصح.', why: 'مسنن عشان ما يزحلقش ولا درجة. طنبورة الكامة 48 سنة والكرنك 24، فالكامة بتلف لفة كل لفتين كرنك، لأن الدورة أربع أشواط. مطاط عشان أهدى وأخف من الجنزير ومش محتاج زيت، بس له عمر ولازم يتغير.' }, idler: { name: 'بكرة الشد', use: 'بتشد السير.', why: 'على الناحية المرخية من السير. الكرنك بيشد الناحية التانية، فلو اتحطت هناك كانت هتقاوم قوة الموتور. وبتزق من ضهر السير الناعم مش من ناحية السنان.' },
    plugs: { name: 'البوجيه', use: 'بيطلع الشرارة اللي بتولع الخليط.', why: 'في نص السقف بالظبط، فالنار توصل لكل الأطراف في وقت قريب من بعضه. فتحة الشرارة 0.8 مم: أوسع من كده الشرارة ما تعديش، وأضيق تبقى ضعيفة. البورسلين الأبيض عازل عشان الكهربا ما تهربش لجسم الموتور.' },
    distributor: { name: 'الإسبراتير', use: 'بيوزع الكهربا على البوجيهات بالدور: 1، 3، 4، 2.', why: 'راكب في آخر كامة السحب لأنها بتلف نص سرعة الكرنك، يعني شرارة واحدة لكل سلندر كل لفتين. الترتيب مش 1، 2، 3، 4 عشان الضربات تتوزع على طول الكرنك. الموديلات الجديدة لغته وحطت كويل فوق كل بوجيه.' },
    intake: { name: 'مانيفولد السحب وبوابة الهوا', use: 'بيوزع الهوا على السلندرات بالتساوي. البوابة هي اللي دواسة البنزين بتفتحها.', why: 'أربع مواسير طويلة ومتساوية: الهوا الماشي جواها له وزن، فلما الصباب يقرب يقفل بيكمل جري ويحشر نفسه جوه السلندر. ده بيزود العزم في السرعات الواطية والمتوسطة. الخزان اللي فوق بيمنع سلندر يسحب هوا سلندر تاني.' },
    injectors: { name: 'الرشاشات وماسورة البنزين', use: 'بترش البنزين رذاذ قدام صبابات السحب.', why: 'مايلة ومتوجهة على ضهر الصباب السخن عشان البنزين يتبخر قبل ما يدخل. كل رشاش صباب كهربا الكمبيوتر بيفتحه كام ملي ثانية. والماسورة الواسعة بتخلي الضغط ثابت حوالين 3 كجم/سم² لكل الرشاشات.' },
    exhaust: { name: 'مانيفولد العادم', use: 'بيجمع العادم من الأربع سلندرات لماسورة واحدة.', why: 'كل سلندر له ماسورة لوحده في الأول، عشان نفخة سلندر ما ترجعش على اللي جنبه وهو لسه فاتح. معدن تخين عشان يستحمل مئات الدرجات. والمنحنيات واسعة عشان الغاز يخرج من غير ما يتخنق.' },
    cover: { name: 'غطا التكيهات', use: 'بيحبس الزيت المتطاير من الكامات، ومنه بتزود الزيت.', why: 'رفيع لأنه مش شايل أي حمل، شغلته يقفل بس. ضهره مرفوع في خطين فوق الكامتين. والأربع خروم في النص بتعدي البوجيهات في مواسير مقفولة عشان الزيت ما يوصلهاش.' }, coverF: 'cover',
    oil: { name: 'دورة الزيت', use: 'بتفصل المعادن عن بعض بطبقة زيت، وبتشيل حرارة ورايش.', why: 'الترتيب مقصود: مصفاة، طلمبة، فلتر، وبعدين الأجزاء. يعني كل نقطة بتتفلتر قبل ما تلمس كرسي. الكرنك بياخد الأول لأنه الأتقل حمل، وبعده الكامات فوق، والزيت بيرجع لوحده بالجاذبية. الضغط 2.5 لـ 5 كجم/سم² على 3000 لفة.' },
    pan: { name: 'الكارتير والمصفاة', use: 'خزان الزيت، 3 لتر، والمصفاة بتسحب من قاعه.', why: 'غويط من قدام وضحل من ورا: الزيت بيتجمع في حفرة واحدة فوق المصفاة. اللوح اللي جواه بيمنع الزيت يتزحلق بعيد لما تفرمل أو تلف، لأن لحظة سحب هوا بدل الزيت كفاية تبوظ السبايك. صاج رفيع عشان يبرد الزيت.' }, panF: 'pan', strainer: 'pan',
    oilpump: { name: 'طلمبة الزيت', use: 'بتسحب الزيت من الكارتير وتضغطه في الموتور كله.', why: 'ترس جوه ترس، والاتنين مركزهم مختلف واللي بره زايد سنة. الفراغ بينهم بيوسع فيسحب، وبعدين يضيق فيعصر. راكبة على الكرنك مباشرة من غير سير، فطول ما الموتور بيلف فيه زيت.' },
    oilfilter: { name: 'فلتر الزيت', use: 'بيمسك الرايش والكربون قبل ما يوصلوا للكراسي.', why: 'ورق متني زي الأكورديون عشان مساحة كبيرة تدخل في علبة صغيرة. الزيت بيدخل من بره الورق ويطلع من النص. وفيه صباب أمان: لو الورق اتسد، الزيت بيعدي من غير فلترة، لأن زيت وسخ أرحم من مفيش زيت.' },
    water: { name: 'دورة المية', use: 'بتشيل الحرارة الزايدة وتوديها للردياتير.', why: 'المية بتدخل حوالين السلندرات من تحت، وتطلع من خروم صغيرة لوش السلندر لأنه الأسخن، وتخرج من آخره. الهدف إن كل السلندرات تبرد زي بعض، لأن السلندر الأسخن هو اللي بيخبط الأول.' },
    waterpump: { name: 'طلمبة المية', use: 'بتلف المية في الموتور والردياتير.', why: 'ريش بتحدف المية لبره بقوة الطرد. أبسط من طلمبة الزيت لأنها محتاجة كمية كبيرة مش ضغط عالي. بتلف بسير الكرنك، فكل ما الموتور يسرع ويسخن تزود لوحدها.' },
    thermostat: { name: 'الترموستات', use: 'بيقفل طريق الردياتير لحد ما الموتور يسخن، فيوصل لحرارته بسرعة.', why: 'جواه شمع بيتمدد عند 80 لـ 84 درجة ويفتح الصباب من غير كهربا. ناس كتير بتشيله في الحر، وده غلط: في الموتور ده الكتيب بيقول إن شيله بيقلل كفاءة التبريد، لأنه كمان بيقفل السكة المختصرة.' }, waterpipes: 'thermostat',
    flywheel: { name: 'الحدافة', use: 'بتخزن طاقة وتكمل اللف بين كل انفجار والتاني.', why: 'تقيلة ووزنها في الأطراف، لأن الوزن البعيد عن المركز بيقاوم تغيير السرعة أكتر. من غيرها الموتور يهز ويطفي وهو واقف. السنان اللي على الحافة بيمسك فيها المارش، ووشها الأملس بيحك فيه الدبرياج.' },
    accbelt: { name: 'طنبورة الكرنك والدينامو', use: 'بتاخد لفة من الكرنك وتشغل طلمبة المية والدينامو.', why: 'السير مضلع: الضلوع بتزود مساحة المسك من غير ما السير يعرض. بين جسم الطنبورة وحافتها حلقة مطاط بتبلع رعشة الكرنك. طنبورة الدينامو صغيرة عشان يلف حوالي ضعف سرعة الكرنك ويشحن حتى على السلانسيه.' }, crankpulley: 'accbelt', alternator: 'accbelt',
  },

  // يتفك بترتيب التركيب الحقيقي: كل جزء في اتجاه خروجه
  apartAll: true,
  apart: { ...p2('block', [0, 0, 0]), cover: [0, 420, 0], coverF: [0, 420, 0], camcaps: [0, 330, 0], camIn: [0, 290, -40], camEx: [0, 290, 40], lifters: [0, 215, 0], springs: [0, 165, 0], head: [0, 105, 0], headF: [0, 105, 0], headbolts: [0, 420, 300], plugs: [0, 400, 0], distributor: [260, 300, 0], gasket: [0, 40, 0], gasketF: [0, 40, 0], valvesIn: [0, 40, -300], valvesEx: [0, 40, 300], pistons: [0, -10, 330], rings: [0, 60, 330], rods: [0, -90, 330], crank: [0, -170, 0], mains: [0, -170, 200], caps: [0, -250, 0], pan: [0, -330, 0], panF: [0, -330, 0], strainer: [0, -230, 0], flywheel: [190, -170, 0], oilpump: [-120, -60, 0], timing: [-240, 0, 0], idler: [-180, 0, -120], crankpulley: [-380, 0, 0], accbelt: [-450, 0, 0], waterpump: [-230, 20, -180], alternator: [-330, 0, 200], oilfilter: [0, 0, 230], exhaust: [0, 60, 240], intake: [0, 60, -260], injectors: [0, 130, -130], waterpipes: [60, -60, -240], thermostat: [220, 60, -100] },

  steps: [
    { tag: 'الموتور كله', say: 'ده موتور كورولا بمقاساته. ليه كل جزء شكله كده؟', hide: [...FLOWS, 'rings', 'mains', 'caps', 'camcaps', 'springs', 'lifters', 'headbolts', 'valvesIn', 'valvesEx', 'gasket', 'gasketF', 'strainer'], view: { yaw: -0.35 } },
    { tag: 'الأربع أشواط', say: 'سحب، ضغط، انفجار، طرد. كل ده في لفتين.', hide: hide(INSIDE, 'exhaust', 'oilfilter', 'alternator', 'accbelt', 'headbolts', 'oil', 'water', 'waterpump', 'crankpulley'), focus: ['gas'], slow: 0.5, labels: XC.map((x, i) => ({ text: () => stroke(i), at: [x * 0.00077 + 0.02, 0.025, 0], size: 0.026 })), view: { yaw: 0.12, zoom: 1.15 } },
    { tag: 'البلوك', say: 'البلوك حديد زهر، وبيمسك الوش والكرنك في بعض.', focus: ['block'], hide: only('block', 'caps', 'mains', 'crank'), labels: [{ part: 'block', text: 'قطر السلندر 81 مم' }], view: { yaw: 0.3, fit: 0.95 } },
    { tag: 'الكرنك', say: 'البنز بعيد عن المحور، والبعد ده هو العزم.', focus: ['crank'], hide: only('crank', 'block', 'rods', 'pistons'), explode: { crank: [0, -40, 170], rods: [0, -40, 170], pistons: [0, -40, 170] }, labels: [{ part: 'crank', text: 'المشوار 77 مم', at: [0.13, -0.09, 0.05] }], slow: 0.6, view: { yaw: 0.3, fit: 1.0 } },
    { tag: 'السبايك', say: 'السبيكة أطرى من الكرنك عشان تتآكل بداله.', focus: ['mains', 'caps'], hide: only('mains', 'caps', 'crank'), explode: { mains: [0, -30, 130], caps: [0, -80, 130], crank: [0, 30, 0] }, labels: [{ part: 'mains', text: '5 كراسي، 48 مم' }], slow: 0.5, view: { yaw: 0.45, pitch: 0.1, fit: 0.95 } },
    { tag: 'البيل', say: 'مقطعه حرف I: أخف وزن بأعلى مقاومة.', focus: ['rods'], hide: only('rods', 'crank', 'pistons'), select: 'rods', explode: { rods: [0, 0, 190] }, labels: [{ part: 'rods', text: '122 مم' }], slow: 0.5, view: { yaw: 0.55, fit: 0.95 } },
    { tag: 'البستم', say: 'أصغر من السلندر شوية عشان ياخد راحته وهو سخن.', focus: ['pistons'], hide: only('pistons', 'rods', 'crank', 'block', 'rings'), select: 'pistons', explode: { pistons: [0, 10, 170] }, labels: [{ part: 'pistons', text: 'الخلوص 0.07 مم' }], slow: 0.5, view: { yaw: 0.45, pitch: 0.12, fit: 0.95 } },
    { tag: 'الشنابر', say: 'اتنين للضغط، وواحد يكشط الزيت.', focus: ['rings'], hide: only('pistons', 'rods', 'crank', 'rings'), explode: { rings: [0, 62, 0] }, labels: [{ part: 'rings', text: '3 شنابر لكل بستم' }], slow: 0.5, view: { yaw: 0.35, pitch: 0.25, fit: 0.95 } },
    { tag: 'الجوان', say: 'الجوان بيمنع النار والمية والزيت يختلطوا.', focus: ['gasket', 'gasketF', 'headbolts'], hide: only('block', 'blockF', 'gasket', 'gasketF', 'head', 'headF', 'headbolts'), explode: { gasket: [0, 45, 0], gasketF: [0, 45, 0], head: [0, 130, 0], headF: [0, 130, 0], headbolts: [0, 215, 0] }, still: true, labels: [{ part: 'headbolts', text: '10 مسامير' }], view: { yaw: 0.35, pitch: 0.15, zoom: 1.1 } },
    { tag: 'وش السلندر', say: 'سقفه مايل عشان ياخد 4 صبابات والبوجيه.', focus: ['head'], hide: only('head', 'valvesIn', 'valvesEx', 'plugs'), explode: { head: [0, 70, 60], valvesIn: [0, 70, 60], valvesEx: [0, 70, 60], plugs: [0, 70, 60] }, slow: 0.5, view: { yaw: 0.3, pitch: -0.75, fit: 0.95 } },
    { tag: 'الصبابات', say: 'المخروط بيقفل أحسن كل ما الضغط يزيد.', focus: ['valvesIn', 'valvesEx'], hide: only('valvesIn', 'valvesEx', 'springs', 'lifters', 'camIn', 'camEx', 'head'), slow: 0.35, labels: [{ part: 'valvesIn', text: () => 'السحب مفتوح ' + inLift(0).toFixed(1) + ' مم', at: [-0.13, 0.045, 0], size: 0.03 }], view: { yaw: 0.95, fit: 1, maxZoom: 1.6 } },
    { tag: 'السوست', say: 'الكامة تفتح، والسوستة تقفل.', focus: ['springs', 'lifters'], hide: only('valvesIn', 'valvesEx', 'springs', 'lifters', 'camIn', 'camEx'), slow: 0.35, view: { yaw: 0.8, fit: 1, maxZoom: 1.7 } },
    { tag: 'الكامات', say: 'شكل البيضة هو برنامج فتح الصباب.', focus: ['camEx', 'camIn'], hide: only('camIn', 'camEx', 'camcaps', 'valvesIn', 'valvesEx', 'springs', 'lifters', 'head'), slow: 0.4, labels: [{ part: 'camIn', text: 'الكامة 35.26 مم' }], view: { yaw: 0.6, pitch: 0.12, fit: 1 } },
    { tag: 'الكاتينة', say: 'لفتين كرنك يساووا لفة كامة، بالمسطرة.', focus: ['timing'], hide: only('timing', 'idler', 'crank', 'camEx', 'camIn', 'pistons', 'rods', 'block'), slow: 0.6, labels: [{ part: 'timing', text: () => 'كرنك ' + (theta / 6.283185 % 2).toFixed(1) + ' لفة، كامة ' + (theta / 12.56637 % 1).toFixed(1), at: [0, 0.01, 0], size: 0.03 }], view: { yaw: 1.05, zoom: 1.2 } },
    { tag: 'بكرة الشد', say: 'بتشد السير من ناحيته المرخية.', focus: ['idler'], hide: only('timing', 'idler', 'crank', 'camEx', 'block'), slow: 0.6, view: { yaw: 1.15, zoom: 1.5, at: [-235, 130, 0] } },
    { tag: 'البوجيه', say: 'في نص السقف عشان النار توصل للكل.', focus: ['plugs'], hide: only('plugs', 'head', 'valvesIn', 'valvesEx', 'pistons', 'rods', 'crank', 'block', 'distributor'), slow: 0.5, labels: [{ part: 'plugs', text: 'الفتحة 0.8 مم', at: [0, 0.05, 0] }], view: { yaw: 0.35, zoom: 1.45, at: [0, 230, 0] } },
    { tag: 'الإسبراتير', say: 'بيوزع الشرارة: واحد، تلاتة، أربعة، اتنين.', focus: ['distributor'], hide: only('distributor', 'plugs', 'camIn', 'head', 'pistons', 'rods', 'crank', 'block'), slow: 0.6, labels: [{ part: 'distributor', text: () => 'سلندر ' + (FIRE.map((_, i) => i).sort((a, b) => cyc(a) - cyc(b))[0] + 1), at: [-0.05, 0.03, 0] }], view: { yaw: -0.4, zoom: 1.25, at: [60, 260, 0] } },
    { tag: 'السحب', say: 'مواسير طويلة، فالهوا يكمل جري ويحشر نفسه.', focus: ['intake'], glass: true, hide: only('intake', 'head', 'block', 'valvesIn', 'valvesEx', 'pistons', 'rods', 'crank', 'gas', 'injectors'), slow: 0.5, view: { yaw: 2.4, zoom: 1.2, at: [0, 240, -110] } },
    { tag: 'الرشاشات', say: 'بترش على ضهر الصباب السخن عشان يتبخر.', focus: ['injectors'], hide: only('injectors', 'intake', 'head', 'valvesIn', 'valvesEx', 'camIn'), slow: 0.5, view: { yaw: 2.3, zoom: 1.45, at: [0, 270, -90] } },
    { tag: 'العادم', say: 'كل سلندر له ماسورة لوحده في الأول.', focus: ['exhaust'], glass: true, hide: only('exhaust', 'head', 'headF', 'block', 'valvesIn', 'valvesEx', 'pistons', 'rods', 'crank', 'gas'), slow: 0.5, view: { yaw: 0.35, zoom: 1.2, at: [0, 180, 90] } },
    { tag: 'الغطا', say: 'بيحبس الزيت، وشغلته يقفل بس.', focus: ['cover', 'coverF'], hide: only('cover', 'coverF', 'camIn', 'camEx', 'camcaps', 'head', 'headF', 'plugs'), explode: { cover: [0, 95, 0], coverF: [0, 95, 0] }, slow: 0.6, view: { yaw: 0.35, pitch: 0.2, zoom: 1.35, at: [0, 360, 0] } },
    { tag: 'دورة الزيت', say: 'مصفاة، طلمبة، فلتر، وبعدين الأجزاء.', focus: ['oil'], hide: only('oil', 'block', 'head', 'crank', 'pistons', 'rods', 'camIn', 'camEx', 'pan', 'strainer', 'oilpump', 'oilfilter'), slow: 0.5, labels: [{ part: 'strainer', text: '1 المصفاة', at: [0.09, -0.05, 0.03], size: 0.026 }, { part: 'oilpump', text: '2 الطلمبة', at: [-0.05, 0.01, 0.02], size: 0.026 }, { part: 'oilfilter', text: '3 الفلتر', at: [0.02, 0.0, 0.02], size: 0.026 }], view: { yaw: 0.35, zoom: 1.05 } },
    { tag: 'الكارتير', say: 'غويط من قدام عشان الزيت يتجمع فوق المصفاة.', focus: ['pan', 'panF', 'strainer'], glass: true, hide: only('pan', 'panF', 'strainer', 'crank', 'block', 'oilpump'), explode: { pan: [0, -70, 0], panF: [0, -70, 0] }, slow: 0.4, labels: [{ part: 'pan', text: '3 لتر زيت', at: [0.09, -0.03, 0] }], view: { yaw: 0.3, pitch: 0.12, zoom: 1.35, at: [0, -110, 0] } },
    { tag: 'طلمبة الزيت', say: 'فراغ يوسع فيسحب، ويضيق فيعصر.', focus: ['oilpump'], glass: true, hide: only('oilpump'), slow: 0.35, view: { yaw: -1.0, pitch: 0.12, zoom: 2.6, at: [-208, -4, 0] } },
    { tag: 'فلتر الزيت', say: 'ورق متني عشان مساحة كبيرة في علبة صغيرة.', focus: ['oilfilter'], glass: true, hide: only('oilfilter', 'block', 'blockF', 'crank', 'oilpump', 'oil'), slow: 0.4, view: { yaw: 0.5, zoom: 1.6, at: [-20, 80, 80] } },
    { tag: 'دورة المية', say: 'السلندرات الأول، وبعدها الوش لأنه أسخن.', focus: ['water'], hide: only('water', 'block', 'head', 'pistons', 'rods', 'crank', 'waterpump', 'waterpipes', 'thermostat'), slow: 0.5, view: { yaw: 0.2, zoom: 1.15, at: [10, 150, 0] } },
    { tag: 'طلمبة المية', say: 'ريش بتحدف المية لبره بقوة الطرد.', focus: ['waterpump'], glass: true, hide: only('waterpump', 'accbelt', 'crankpulley', 'crank', 'block', 'waterpipes', 'water'), slow: 0.5, view: { yaw: 1.5, zoom: 1.5, at: [-240, 90, 0] } },
    { tag: 'الترموستات', say: 'شمع بيتمدد عند 82 درجة ويفتح الطريق.', focus: ['thermostat'], glass: true, hide: only('thermostat', 'waterpipes', 'head', 'water'), slow: 0.4, view: { yaw: 0.75, pitch: 0.2, zoom: 2.2, at: [215, 200, -45] } },
    { tag: 'الحدافة', say: 'بتخزن طاقة وتكمل بين كل انفجار والتاني.', focus: ['flywheel'], hide: only('flywheel', 'crank', 'pistons', 'rods', 'block'), explode: { flywheel: [60, 0, 0] }, slow: 0.7, view: { yaw: -0.95, zoom: 1.2, at: [120, 40, 0] } },
    { tag: 'الدينامو', say: 'لفة من الكرنك بتشغل المية والكهربا.', focus: ['accbelt', 'crankpulley', 'alternator'], hide: only('accbelt', 'crankpulley', 'alternator', 'waterpump', 'crank', 'block', 'blockF'), slow: 0.6, view: { yaw: 1.0, zoom: 1.25, at: [-180, 90, 20] } },
    { tag: 'الإجابة', say: 'كل شكل هنا إجابة على قوة أو حرارة أو احتكاك.', hide: hide(INSIDE, 'exhaust', 'oilfilter', 'alternator', 'headbolts', 'oil', 'water'), labels: [{ text: 'قوة، حرارة، احتكاك' }], slow: 0.8, view: { yaw: -0.2 } },
  ],

  move(ctx) {
    const c = ctx.spin; c.crank.rotation.x = c.fly.rotation.x = c.cpul.rotation.x = c.ctim.rotation.x = c.ri.rotation.x = theta; c.cex.rotation.x = theta / 2; c.cin.rotation.x = -theta / 2; c.cam.rotation.x = theta / 2 + ctx.camOff; c.ro.rotation.x = 0.9 * theta + 9 * DEG;
    c.idl.rotation.x = -theta * R1 / 25; c.imp.rotation.x = c.wpp.rotation.x = theta * 65 / 55; c.alt.rotation.x = theta * 65 / 33;
    for (let i = 0; i < 4; i++) {
      const [y, z, top] = pinY(i); ctx.rods[i].position.set(XC[i], y, z); ctx.rods[i].rotation.x = -Math.atan2(z, top - y); ctx.pis[i].position.y = ctx.rin[i].position.y = top;
      const a = inLift(i), b = exLift(i); for (const g of [ctx.vi[i], ctx.li[i]]) g.position.set(XC[i], -a * C, a * S); for (const g of [ctx.ve[i], ctx.le[i]]) g.position.set(XC[i], -b * C, -b * S);
    }
    const m = ctx.m ??= new ctx.THREE.Matrix4(); ctx.sp.forEach((k, j) => { k.s.y = 1 - (k.side < 0 ? inLift(k.i) : exLift(k.i)) / 34.7; ctx.coils.setMatrixAt(j, m.compose(k.p, k.q, k.s)); }); ctx.coils.instanceMatrix.needsUpdate = true;
    const q = ctx.q ??= new ctx.THREE.Matrix4(), s = ctx.s0 + theta * R1;
    for (let j = 0; j < 117; j++) { const [z, y, f] = BELT.at(s + j * BELT.L / 117), rz = Math.sin(f), ry = -Math.cos(f); q.makeBasis(new ctx.THREE.Vector3(0, Math.sin(f), Math.cos(f)), new ctx.THREE.Vector3(0, -ry, -rz), new ctx.THREE.Vector3(1, 0, 0)); m.copy(q).setPosition(-234.5, y + ry * 1.7, z + rz * 1.7); ctx.teeth.setMatrixAt(j, m); } ctx.teeth.instanceMatrix.needsUpdate = true;
  },

  tick(ctx) {
    const s = this.steps[ctx.step], e = 1 - Math.exp(-ctx.dt * 4), k = 1 - Math.exp(-ctx.dt * 2.5); pace += ((s?.still ? 0 : s?.slow ?? 1) - pace) * e; theta = (theta + ctx.dt * 3.2 * pace) % (Math.PI * 2 * 1440); this.move(ctx);
    const shown = n => s && !(s.hide || []).includes(n); run += ctx.dt * pace * 90; if (shown('oil')) ctx.oil(run); if (shown('water')) ctx.water(run); if (shown('gas')) ctx.gas();
  },
};
