// توربينة بخار K-210-130 من LMZ، قدرتها 210 ميجاوات وسرعتها 3000 لفة في الدقيقة. المقاسات بالملي.
// من كتالوج LMZ (studfile.net/preview/4134822):
//   12 صف ضغط عالي (أول صف للتحكم)، 11 صف ضغط متوسط، 4 صفوف في كل ناحية من الضغط المنخفض (التدفق نصين)
//   آخر صف: طول الريشة 765 على قطر متوسط 2100. اللي قبله: دورين، 740 على قطر 2091
//   دخول 130 كجم/سم2 و540 م، خروج من العالي 26.1 و323، دخول المتوسط 23.9 و540، المكثف 0.04. البخار الداخل 605 طن/ساعة
//   السحب: 38.7/374، 12.2/447، 6.44/357، 2.77/253، 1.27/171، 0.261/65. مجموع السحب 180 طن/ساعة
// من الرسم المقطعي (رسم 1 في نفس الكتالوج): مكان كل صف، أطوال باقي الريش، أقطار العمود والأقراص والمواسير.
//   مقياس الرسم 4.414 مم للبكسل، محسوب من البعدين المكتوبين عليه 20307 و9245. دقة القياس حوالي 4 مم.
// محسوب بمعادلات IAPWS-IF97: الحجم النوعي (م3/كجم) من ضغط وحرارة كل نقطة. الخروج بفرض كفاءة 82%.
// من غير رفرنس: عدد الريش في كل صف ومقطعها ولفّتها، المسافة بين ماسورتي النقل، شكل غلاف العادم مبسط، قواعد الكراسي.
// مش مرسوم: النص العلوي من الغلاف، والريش الثابتة، والمحابس.
const S = 4.414, X = p => (p - 2300) * S, LP = 3497; // p: مكان أفقي في الرسم بالبكسل
// [مكان، نصف قطر الجذر، طول الريشة، عرض الجذر، عرض الطرف، عدد]
const HP = [[1035, 556, 26, 44, 44, 96], [978, 446, 35], [945, 446, 53], [912, 446, 57], [883, 446, 57], [853, 446, 71], [823, 446, 73], [793, 446, 75], [765, 446, 79], [735, 446, 88], [703, 446, 93], [672, 446, 93]].map(([p, r, h, a = 40, b = 40, n = 92]) => [p, r, h, a, b, n]);
const IP = [[1833, 552, 101, 44, 44, 90], [1882, 552, 101, 40, 40, 90], [1920, 552, 114, 40, 40, 90], [1957, 552, 123, 40, 40, 90], [1994, 552, 158, 42, 38, 90], [2030, 552, 167, 42, 38, 90], [2068, 552, 190, 44, 36, 90], [2105, 552, 234, 50, 35, 88], [2150, 552, 287, 56, 35, 88], [2204, 552, 371, 66, 36, 88], [2268, 552, 512, 80, 28, 88]];
const LPR = [[98.5, 667.5, 366, 58, 35, 92, 234, 90], [161.5, 667.5, 534, 80, 44, 92, 287, 100], [237, 675.5, 740, 124, 57, 90, 433, 135], [391, 667.5, 765, 140, 53, 90, 410, 190]]; // + عرض الصرة وعرض الحافة
const V = [[1085, 0.027], [765, 0.0739], [650, 0.1014]], V2 = [[1800, 0.1578], [1938, 0.2744], [2049, 0.4556], [2177, 0.8857], [2290, 1.632], [LP, 1.632], [LP + 200, 6.0], [LP + 410, 33]];
const vol = (T, p) => { let i = 1; const up = T[1][0] > T[0][0] ? 1 : -1; while (i < T.length - 1 && (p - T[i][0]) * up > 0) i++; const [a, b] = [T[i - 1], T[i]], u = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))); return a[1] * (b[1] / a[1]) ** u; };
const ball = v => Math.cbrt(3 * v / 4 / Math.PI) * 1000; // نصف قطر كيلو بخار بالملي

// صف ريش كامل. اللف موجب حوالين +x، والبطن المقعر ناحية البخار الداخل. dir اتجاه البخار
function blades(out, [p, root, h, wr, wt, n], dir, x0 = X(p)) {
  const long = h > 200, K = long ? 5 : 4, M = long ? 6 : 2, L = 2 * K - 2;
  for (let b = 0; b < n; b++) {
    const base = out.pos.length / 3, th = b / n * Math.PI * 2;
    for (let j = 0; j < M; j++) {
      const s = j / (M - 1), r = root - 4 + (h + 4) * s, w = wr + (wt - wr) * s, k = Math.min(1, h / 700) * s, tan = Math.tan((0.25 + 0.95 * k)), cam = 0.42 * (1 - 0.85 * k), thk = 0.17 * (1 - 0.55 * s * (long ? 1 : 0)) * w;
      for (let i = 0; i < L; i++) {
        const back = i >= K, c = (back ? L - i : i) / (K - 1) - 0.5, t = -c * w * tan + cam * w * (1 - 4 * c * c) + (back ? -0.5 : 0.5) * thk * (1 - 4 * c * c), a = th + t / r;
        out.pos.push(x0 + dir * c * w, r * Math.cos(a), r * Math.sin(a));
      }
    }
    const tri = (a, b, c) => dir > 0 ? out.idx.push(a, c, b) : out.idx.push(a, b, c);
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < L; i++) { const a = base + j * L + i, q = base + j * L + (i + 1) % L; tri(a, a + L, q); tri(q, a + L, q + L); }
    for (let i = 1; i < L - 1; i++) { const a = base + (M - 1) * L; tri(a, a + i + 1, a + i); }
  }
}
let angle = 0, pace = 1, turn = 0, run = 0;

export default {
  title: 'ليه ريش التربينة بتكبر كل ما البخار يمشي؟',
  size: 0.6,
  build(ctx) {
    const { THREE } = ctx, v2 = (r, x) => new THREE.Vector2(r, x);
    // LatheGeometry بتلف حوالين Y، فبنقلب المحور لـ X
    const lathe = (pts, seg = 56, start = 0, len = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, r]) => v2(r, x)), seg, start, len).rotateZ(-Math.PI / 2);
    const solid = (g, x = 0) => { const m = new THREE.Mesh(g); m.position.x = x; return m; };
    const row = (rows, dir, at) => { const o = { pos: [], idx: [] }; for (const r of rows) blades(o, r, dir, at?.(r)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setIndex(o.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g); m.userData.noEdges = true; return m; };
    const hoop = (x, w, r, t = 6) => solid(lathe([[-w / 2, r], [-w / 2, r + t], [w / 2, r + t], [w / 2, r], [-w / 2, r]]), x);
    // قرص بصرة وحافة، مخروم للعمود
    const disc = (hub, rim, bore, root) => lathe([[-hub / 2, bore], [hub / 2, bore], [hub / 2, bore + 110], [rim * 0.42, bore + 200], [rim * 0.42, root - 70], [rim / 2, root - 45], [rim / 2, root], [-rim / 2, root], [-rim / 2, root - 45], [-rim * 0.42, root - 70], [-rim * 0.42, bore + 200], [-hub / 2, bore + 110], [-hub / 2, bore]].reverse());
    const shaft = list => { const p = [[X(list[0][0]), 0]]; for (const [a, b, r] of list) p.push([X(a), r], [X(b), r]); p.push([X(list.at(-1)[1]), 0]); return new THREE.Mesh(lathe(p.map(([x, r]) => [x, Math.max(r, 0.01)]))); };
    // أقراص الضغط العالي والمتوسط حتة واحدة مع العمود
    const wheel = (p, w, r0, r1) => [[p - w / S / 2 - 0.01, p - w / S / 2, r0], [p - w / S / 2, p + w / S / 2, r1]];

    const hp = new THREE.Group(), hpS = [[425, 490, 181], [490, 660, 238]];
    for (const [p, r, , w] of [...HP].reverse()) hpS.push(...wheel(p, p === 1035 ? 60 : w + 4, 238, r));
    hpS.push([1035 + 60 / S / 2, 1320, 245], [1320, 1375, 300]);
    hp.add(shaft(hpS), row(HP.slice(1), -1)); for (const [p, r, h, w] of HP.slice(1)) hp.add(hoop(X(p), w, r + h));
    ctx.hp = ctx.part('hp', hp);
    const first = new THREE.Group(); first.add(row([HP[0]], -1), hoop(X(1035), 44, 582)); first.userData.noSelect = true; first.position.x = X(1035); for (const c of first.children) c.position.x -= X(1035); ctx.first = ctx.part('first', first);

    const ip = new THREE.Group(), ipS = [[1375, 1440, 199], [1440, 1470, 290], [1470, 1600, 180], [1600, 1690, 235], [1690, 1818, 335]];
    for (const [p, r, , w] of IP.slice(0, 7)) ipS.push(...wheel(p, w + 8, 238, r));
    ipS.push([2075, 2290, 238], [2290, 2400, 270], [2400, 2470, 240], [2470, 2578, 190], [2578, 2720, 400]);
    ip.add(shaft(ipS), row(IP, 1)); for (const [p, , , w] of IP.slice(7)) ip.add(solid(disc({ 2105: 165, 2150: 175, 2204: 205, 2268: 240 }[p], w + 16, 238, 552), X(p)));
    for (const [p, r, h, w] of IP.slice(0, 7)) ip.add(hoop(X(p), w, r + h));
    ctx.ip = ctx.part('ip', ip);

    const lp = new THREE.Group(); lp.add(shaft([[2724, 2868, 400], [2868, 3010, 240], [3010, LP - 70, 285], [LP - 70, LP + 70, 388], [LP + 70, 3985, 285], [3985, 4110, 240]]));
    const at = s => ([d]) => X(LP + s * d);
    lp.add(row(LPR, -1, at(-1)), row(LPR.slice(0, 3), 1, at(1)));
    for (const s of [-1, 1]) for (const [d, r, , , , , hub, rim] of LPR) { if (s > 0 && d === 391) continue; lp.add(solid(disc(hub, rim, 288, r), X(LP + s * d))); if (d === 237) lp.add(hoop(X(LP + s * d), 95, 1121, 16)); }
    lp.position.x = X(LP); for (const c of lp.children) c.position.x -= X(LP); ctx.lp = ctx.part('lp', lp);
    const last = new THREE.Group(), l0 = LPR[3]; const fan = row([l0], 1, () => 0); fan.userData.noEdges = false; ctx.fan = fan; last.add(fan, solid(disc(l0[6], l0[7], 288, l0[1]))); last.position.x = X(LP + 391); last.rotation.order = 'YXZ'; ctx.last = ctx.part('last', last);

    // نص الغلاف السفلي: السطح الداخلي بس، فالناحية القريبة من العين بتفضل مفتوحة
    const casing = new THREE.Group();
    const shell = pts => {
      const p = pts.map(([a, r]) => [X(a), r]), g = lathe(p, 40, 0, Math.PI); const n = g.attributes.position, xs = new THREE.Vector3(); let low = 0; for (let i = 0; i < n.count; i++) low += n.getY(i); if (low > 0) g.rotateX(Math.PI);
      let face = 0; const a = xs.fromBufferAttribute(n, g.index.getX(0)).clone(), q = i => new THREE.Vector3().fromBufferAttribute(n, g.index.getX(i));
      const mid = Math.floor(g.index.count / 6) * 3; const A = q(mid), nor = q(mid + 1).sub(A).cross(q(mid + 2).sub(A)); face = nor.y * A.y + nor.z * A.z; if (face > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; } g.computeVertexNormals();
      casing.add(new THREE.Mesh(g));
      for (const s of [-1, 1]) { const sh = new THREE.Shape([...p.map(([x, r]) => v2(x, r)), ...[...p].reverse().map(([x, r]) => v2(x, r + 90))]); const f = new THREE.ExtrudeGeometry(sh, { depth: 50, bevelEnabled: false }).rotateX(Math.PI / 2); if (s < 0) f.scale(1, 1, -1), f.index || flip(f); casing.add(new THREE.Mesh(f)); }
    };
    const flip = g => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + 3 + k], a[i + 6 + k]] = [a[i + 6 + k], a[i + 3 + k]]; g.computeVertexNormals(); };
    shell([[500, 437], [560, 459], [590, 658], [620, 900], [660, 1010], [740, 967], [1080, 843], [1130, 812], [1165, 547], [1290, 481]]);
    shell([[1650, 481], [1740, 547], [1765, 945], [1830, 967], [2040, 1187], [2190, 1342], [2230, 1430], [2465, 1430], [2472, 481]]);
    shell([[2983, 450], [2878, 1350], [2874, 2990], [3257, 2990], [3272, 2035], [3722, 2035], [3737, 2990], [4120, 2990], [4116, 1350], [4011, 450]]);
    ctx.part('casing', casing);

    // ماسورتين من المتوسط للمنخفض
    const cross = new THREE.Group(); for (const z of [-950, 950]) { const a = X(2345), b = X(LP), T = 4720; const m = new THREE.Mesh(ctx.tube([[a, 1100, z], [a, 2300, z], [a, 3200, z], [a + 440, 4280, z], [a + 1500, T, z], [(a + b) / 2, T, z], [b - 1500, T, z], [b - 440, 4280, z], [b, 3200, z], [b, 2300, z], [b, 1800, z]], 780, 60)); m.userData.noEdges = true; cross.add(m); } ctx.part('pipes', cross);

    // كراسي المحور
    const feet = new THREE.Group(); for (const [p, w, r] of [[458, 260, 186], [1535, 480, 186], [2520, 220, 196], [2938, 220, 246], [4060, 220, 246]]) { const s = new THREE.Shape(); s.moveTo(-600, -975); s.lineTo(600, -975); s.lineTo(600, 0); s.lineTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, true); s.lineTo(-600, 0); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2)); m.position.x = X(p); feet.add(m); } ctx.part('bearings', feet);

    // البخار: نقط بتكبر بنفس نسبة تمدد البخار (الجذر التكعيبي للحجم النوعي)، بمقياس السدس
    const mean = (rows, p) => { let i = 1; const up = rows[1][0] > rows[0][0] ? 1 : -1; while (i < rows.length - 1 && (p - rows[i][0]) * up > 0) i++; const [a, b] = [rows[i - 1], rows[i]], u = Math.min(1.3, Math.max(0, (p - a[0]) / (b[0] - a[0]))), m = r => r[1] + r[2] / 2; return m(a) + (m(b) - m(a)) * u; };
    const lines = [], TH = [0.35, 1.25, 2.3, 3.6, 4.6, 5.7];
    for (const t of TH) {
      const c = Math.cos(t), s = Math.sin(t), a = []; for (let p = 1075; p >= 655; p -= 20) { const r = mean(HP, p); a.push([X(p), r * c, r * s, vol(V, p)]); } a.push([X(635), Math.min(-300, 500 * c), 400 * s, 0.1014], [X(622), -850, 250 * s, 0.1014]); lines.push([a, 9]);
      for (const d of [-1, 1]) {
        const z = Math.sign(s) * 950, A = X(2345), B = X(LP), q = []; for (let p = 1805; p <= 2285; p += 24) { const r = mean(IP, p); q.push([X(p), r * c, r * s, vol(V2, p)]); }
        const off = 330 * d * c, k = 1.632; q.push([A - 40, 900 * c + 250, 900 * s, k], [A, 1500, z + off, k], [A, 3200, z + off, k], [A + 440, 4280, z + off, k], [A + 1500, 4720, z + off, k], [B - 1500, 4720, z + off, k], [B - 440, 4280, z + off, k], [B, 3200, z + off, k], [B, 2000, z * 0.95 + off, k], [B + d * 90, 1010 * c + 150, 1010 * s, k]);
        for (let e = 60; e <= 400; e += 34) { const r = mean(LPR, e); q.push([B + d * e * S, r * c, r * s, vol(V2, LP + e)]); } q.push([B + d * 480 * S, 1100 * c - 500, 1150 * s, 33], [B + d * 500 * S, -2550, 900 * s, 33]); lines.push([q, 13, d]);
      }
    }
    const total = lines.reduce((n, l) => n + l[1], 0), steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), undefined, total); steam.frustumCulled = false; steam.userData.noSelect = steam.userData.ignoreSize = true;
    const paths = lines.map(([p, n], i) => { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal'); c.arcLengthDivisions = 400; return { n, i, table: Array.from({ length: 161 }, (_, k) => { const u = k / 160, w = c.getUtoTmapping(u), f = w * (p.length - 1), j = Math.min(p.length - 2, Math.floor(f)), P = c.getPoint(w); return [P.x, P.y, P.z, ball(p[j][3] * (p[j + 1][3] / p[j][3]) ** (f - j)) / 6]; }) }; });
    const m4 = new THREE.Matrix4(); ctx.steam = s => { let k = 0; for (const P of paths) for (let i = 0; i < P.n; i++) { const u = (((i + P.i * 0.37) / P.n + s * (P.n === 9 ? 2.6 : 1)) % 1) * 160, a = Math.floor(u), f = u - a, A = P.table[a], B = P.table[Math.min(160, a + 1)], g = j => A[j] + (B[j] - A[j]) * f, r = g(3); steam.setMatrixAt(k++, m4.makeScale(r, r, r).setPosition(g(0), g(1), g(2))); } steam.instanceMatrix.needsUpdate = true; }; ctx.steam(0); ctx.part('steam', steam);

    // كيلو بخار واحد بحجمه الحقيقي جنب التربينة
    const kg = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32)); kg.scale.setScalar(ball(0.027)); kg.userData.noEdges = kg.userData.noSelect = kg.userData.ignoreSize = true; ctx.kg = ctx.part('kg', kg); ctx.v = 0.027;
  },
  apart: { hp: [-900, 1800, 0], ip: [0, 1800, 0], lp: [900, 1800, 0], last: [2700, 1800, 0], pipes: [0, 2700, 0], bearings: [0, 0, 0], casing: [0, -1300, 0] },
  steps: [
    { say: 'أول ريشة قد الصباع، وآخر ريشة قد دراعك. ليه؟', hide: ['kg'] },
    { say: 'ده كيلو بخار. ضغطه بيقل، فحجمه بيكبر 1200 مرة.', focus: ['kg'], glass: true, hide: ['pipes', 'steam'], labels: [{ text: ctx => 'كيلو بخار: ' + (ctx.v < 0.1 ? ctx.v.toFixed(3) : ctx.v < 10 ? ctx.v.toFixed(1) : ctx.v.toFixed(0)) + ' م³' }] },
    { say: 'عشان يعدّي، الريشة كبرت من 3 سنتي لـ 76.', focus: ['last'], select: 'last', explode: { last: [-500, 1500, 3400] }, hide: ['kg', 'steam', 'pipes'], still: true, labels: [{ part: 'first', text: '3 سم تقريبًا', at: [0, 0.015, 0] }, { part: 'last', text: '76.5 سم' }] },
    { say: 'وده مش كفاية، فالبخار بيتقسم على ناحيتين.', focus: ['lp', 'last'], hide: ['kg'], labels: [{ part: 'first', text: 'داخل 4.5 م³/ث', at: [0, 0.03, 0] }, { part: 'lp', text: 'خارج 3900 م³/ث', at: [0, 0.155, 0] }] },
    { say: 'البخار يتمدد، فالريش تطول.', hide: ['kg'], labels: [{ text: 'البخار يكبر، الريش تطول' }] },
  ],
  tick(ctx) {
    const s = this.steps[ctx.step], e = 1 - Math.exp(-ctx.dt * 5); pace += ((s?.still ? 0 : 1) - pace) * e; turn += ((s?.still ? 1 : 0) - turn) * e;
    angle = (angle + ctx.dt * 1.1 * pace) % (Math.PI * 2); for (const p of [ctx.hp, ctx.first, ctx.ip, ctx.lp, ctx.last]) p.rotation.x = angle;
    for (const l of ctx.fan.children) l.visible = ctx.step === 2; // خطوط الريش في خطوة الفك بس
    ctx.last.rotation.y = 1.3 * turn; run += ctx.dt * 0.055 * pace; ctx.steam(run % 1000);
    // رحلة الكيلو: العالي ناحية الشمال، يرجع يسخن في الغلاية، المتوسط، وبعدين المنخفض. 6 ثواني وثانيتين واقف
    if (ctx.step === 1) {
      const t = Math.min(1, (ctx.stepT % 8) / 6), P = [[0, 1085], [0.24, 650], [0.42, 1800], [0.66, 2290], [0.8, LP], [1, LP + 410]]; let i = 1; while (i < 5 && t > P[i][0]) i++;
      const u = (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), p = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u; ctx.v = i === 1 ? vol(V, p) : i === 2 ? 0.1014 * (0.1578 / 0.1014) ** u : vol(V2, p);
      const r = ball(ctx.v); ctx.kg.scale.setScalar(r); ctx.kg.position.set(X(p), 1500 + r, 0);
    }
  },
};
