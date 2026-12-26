// شبكة عصبية حقيقية بتقرا أرقام مكتوبة بخط الإيد: 784 مدخل، 16 خلية، 16 خلية، 10 مخارج. مجموع الأرقام اللي اتعلمتها 13002.
// اتدربت بـ train.py على MNIST (60 ألف صورة للتعليم و10 آلاف للامتحان) بنزول تدريجي بدفعات من 64 صورة، 37480 خطوة.
// كل رقم معروض محسوب هنا لحظيًا من net.bin، أو متقاس وقت التدريب ومكتوب تحت:
//   الدقة على صور الامتحان عند كل محطة في ACC، ودقة المذاكرة 96.62% والامتحان 96.56%.
//   نفس الشبكة على 300 صورة بس: 100% في المذاكرة و76.1% في الامتحان.
//   الأرض في محطة النزول: الغلط الحقيقي على 4000 صورة، على أهم اتجاهين في رحلة التدريب (طريقة Li وزملاته، PCA)، والاتجاهين دول فيهم 97.6% من الحركة.
// شكل الشبكة 784-16-16-10 من درس 3Blue1Brown. الـ softmax والغلط (سالب لوغاريتم احتمال الإجابة الصح) من CS231n.
// اختيارات عرض مش حقايق: أماكن الخلايا في الفراغ، ارتفاع الأعمدة، إن الوصلات المعروضة هي الأقوى بس، وارتفاع الأرض مضغوط شوية عشان القاع يبان.
const STEPS_DONE = [0, 10, 30, 80, 200, 500, 1200, 3000, 8000, 20000, 37480], ACC = [10.4, 29.1, 58.9, 79.9, 89.3, 91.7, 92.7, 92.8, 95.2, 96.2, 96.6], LABELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 6, 6, 8];
const LAST = 10, HERO = 1, N = 49, SHAPE = [784 * 16, 16, 256, 16, 160, 10]; // HERO: الخلية اللي بنشرح عليها. بتدور على خط تحت
const Z = { input: 48, h1: 14, h2: -14, out: -44 }, grid = k => [(k % 4 - 1.5) * 7.6, (1.5 - Math.floor(k / 4)) * 7.6], outY = d => 15.75 - d * 3.5;
const px = i => [i % 28 - 13.5, 13.5 - Math.floor(i / 28)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const NET = ['input', 'c1', 'h1', 'c2', 'h2', 'c3', 'out', 'bars'], ONE = ['input', 'wmap', 'prod', 'cone', 'soma'], ALL = [...NET, 'maps', 'wmap', 'prod', 'cone', 'soma', 'graph', 'dot', 'goal', 'land', 'ball', 'trail', 'ball2', 'trail2', 't1', 't2', 't3', 't4'];
const only = (...a) => ALL.filter(n => !a.includes(n)), pct = v => (v > 0.985 ? Math.min(99.9, Math.floor(v * 1000) / 10).toFixed(1) : Math.round(v * 100)) + '%', f1 = v => (Math.abs(v) < 0.05 ? '0' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(1));

/* ---- الشبكة نفسها: ضرب وجمع، والسالب يبقى صفر، وفي الآخر نسب مجموعها 100% ---- */
function run(P, x) {
  const [w1, b1, w2, b2, w3, b3] = P, z1 = new Float32Array(16), a1 = new Float32Array(16), a2 = new Float32Array(16), s = new Float32Array(10), p = new Float32Array(10);
  for (let j = 0; j < 16; j++) { let v = 0; for (let i = 0; i < 784; i++) v += x[i] * w1[i * 16 + j]; z1[j] = v; a1[j] = Math.max(0, v + b1[j]); }
  for (let j = 0; j < 16; j++) { let v = b2[j]; for (let i = 0; i < 16; i++) v += a1[i] * w2[i * 16 + j]; a2[j] = Math.max(0, v); }
  let m = -1e9; for (let j = 0; j < 10; j++) { let v = b3[j]; for (let i = 0; i < 16; i++) v += a2[i] * w3[i * 10 + j]; s[j] = v; m = Math.max(m, v); }
  let q = 0; for (let j = 0; j < 10; j++) q += p[j] = Math.exp(s[j] - m); for (let j = 0; j < 10; j++) p[j] /= q; let best = 0; for (let j = 1; j < 10; j++) if (p[j] > p[best]) best = j; return { z1, a1, a2, p, best };
}
// توزيع اللوم: مشتقة الغلط بالنسبة لكل وصلة، من الآخر للأول
function blame(P, x, r, y) {
  const d3 = r.p.map((v, j) => v - (j === y ? 1 : 0)), d2 = new Float32Array(16), d1 = new Float32Array(16);
  for (let i = 0; i < 16; i++) { let v = 0; for (let j = 0; j < 10; j++) v += P[4][i * 10 + j] * d3[j]; d2[i] = r.a2[i] > 0 ? v : 0; }
  for (let i = 0; i < 16; i++) { let v = 0; for (let j = 0; j < 16; j++) v += P[2][i * 16 + j] * d2[j]; d1[i] = r.a1[i] > 0 ? v : 0; } return { d1, d2, d3 };
}
/* ---- الكتابة بالإيد: خط بسمك ثابت، وبعدها الصورة تتوسط وتتظبط زي صور MNIST ---- */
function paint(strokes, tf = p => p) {
  const x = new Float32Array(784); for (const s of strokes) { const q = s.map(tf); for (let k = 0; k < q.length; k++) {
    const a = q[Math.max(0, k - 1)], b = q[k], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, c0 = Math.floor(Math.min(a[0], b[0]) - 2 + 13.5), c1 = Math.ceil(Math.max(a[0], b[0]) + 2 + 13.5), r0 = Math.floor(13.5 - Math.max(a[1], b[1]) - 2), r1 = Math.ceil(13.5 - Math.min(a[1], b[1]) + 2);
    for (let r = Math.max(0, r0); r <= Math.min(27, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(27, c1); c++) { const X = c - 13.5, Y = 13.5 - r, t = L ? clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / L) : 0, d = Math.hypot(X - a[0] - dx * t, Y - a[1] - dy * t), v = clamp(1.95 - d); if (v > x[r * 28 + c]) x[r * 28 + c] = v; }
  } } return x;
}
function centred(strokes) {
  const all = strokes.flat(); if (!all.length) return new Float32Array(784); const X = all.map(p => p[0]), Y = all.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min(2.4, 17.5 / Math.max(x1 - x0, y1 - y0, 1)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const go = (ox, oy) => paint(strokes, p => [(p[0] - cx) * k + ox, (p[1] - cy) * k + oy]), a = go(0, 0); let m = 0, mx = 0, my = 0; a.forEach((v, i) => { const [u, w] = px(i); m += v; mx += v * u; my += v * w; }); return m ? go(-mx / m, -my / m) : a;
}

const info = {
  q: { name: 'السؤال', what: 'صورة رقم داخلة من اليمين، وإجابة طالعة من الشمال. اللي في النص ضرب وجمع بس، مفيش حد كاتب شكل الـ3 إيه.', like: 'طفل بيتعلم الأرقام: محدش شرحله قواعد، شاف أمثلة كتير لحد ما لقطها.', why: 'خط كل واحد مختلف. مستحيل تكتب قاعدة لكل شكل، فبنسيب الشبكة تتعلم من الأمثلة.' },
  write: { name: 'اكتب رقم', what: 'المس اللوح بصباعك واكتب رقم إنجليزي من 0 لـ 9. الإجابة بتتغير وانت لسه بتكتب.', like: 'زي ما بتخمن الكلمة قبل ما صاحبك يخلص كتابتها.', why: 'الصورة بتتوسط لوحدها بعد ما تخلص، عشان الشبكة اتدربت على أرقام في نص الصورة. لو سبت اللوح 3 ثواني، الرقم اللي بعده يبدأ من جديد.' },
  pixel: { name: 'الصورة أرقام', what: 'الصورة 28 في 28 مربع، يعني 784. كل مربع رقم من 0 (ضلمة) لـ 1 (نور). ارتفاع العمود هو الرقم.', like: 'لوحة لمبات: كل لمبة وليها درجة نور.', why: 'الكمبيوتر مابيشوفش. هو بيحسب، فلازم الصورة تتحول لأرقام الأول.' },
  neuron: { name: 'الخلية', what: 'الخلية مش مخ صغير. هي حسبة: تاخد أرقام كتير، وتطلع رقم واحد.', like: 'مدرس بيجمع درجات 784 سؤال ويطلع مجموع واحد.', why: 'الرقم ده معناه: "لقيت اللي بدور عليه قد إيه؟". كبير يعني لقيته، وصفر يعني لأ.' },
  weight: { name: 'الأوزان', what: 'لكل مربع في الصورة رقم اسمه وزن. الأزرق: "عاوز نور هنا". الوردي: "مش عاوز نور هنا". الضلمة: "مش فارقة".', like: 'فلتر بتشوف من خلاله. الخلية دي بتدور على خط تحت ومساحة فاضية فوقيه.', why: 'الأوزان هي كل اللي الشبكة اتعلمته. محدش رسم الشكل ده، طلع لوحده من التدريب.' },
  sum: { name: 'الضرب والجمع', what: 'كل مربع في الصورة يتضرب في الوزن اللي قصاده، وبعدين الـ784 ناتج يتجمعوا في رقم واحد.', like: 'تحط ورقة شفافة عليها رسمة فوق الصورة، وتشوف ركبوا على بعض قد إيه.', why: 'لو الصورة شبه اللي الخلية بتدور عليه، الأزرق بيكسب والمجموع يعلى.' },
  bias: { name: 'الانحياز', what: 'رقم واحد ثابت بيتزود على المجموع قبل ما الخلية ترد. جرب تزوده أو تقلله من الزراير.', like: 'واحد بيوافق بسهولة، وواحد لازم تقنعه جامد.', why: 'بيخلي كل خلية تختار هي ترد بسهولة ولا بصعوبة، من غير ما تغير اللي بتدور عليه.' },
  relu: { name: 'التنشيط', what: 'لو المجموع سالب، الخلية تسكت وتطلع صفر. لو موجب، يعدي زي ما هو. اسمها ReLU.', like: 'باب بيفتح في اتجاه واحد.', why: 'من غير الكسرة دي، مية طبقة ورا بعض هيساووا طبقة واحدة. الكسرة هي اللي بتسمح بأشكال معقدة.' },
  layer1: { name: 'الطبقة الأولى', what: '16 خلية بيبصوا على نفس الصورة، وكل واحدة بتدور على حاجة مختلفة. اللي منورة لقت اللي بتدور عليه.', like: '16 محقق في نفس الأوضة، كل واحد بيدور على دليل.', why: 'خط أو قوس لوحده مايقولش الرقم إيه. بس 16 دليل مع بعض بيضيقوا الاحتمالات.' },
  layer2: { name: 'الطبقة التانية', what: 'دي مابتشوفش الصورة خالص. بتشوف الـ16 رقم اللي طلعوا من اللي قبلها، وتعمل نفس الحسبة.', like: 'رئيس المباحث: مابيشوفش مسرح الجريمة، بيقرا تقارير المحققين.', why: 'بتركب الأدلة على بعض. ومعنى كل خلية هنا مش دايمًا مفهوم لينا، ودي مشكلة حقيقية لسه بتتبحث.' },
  soft: { name: 'الخرج', what: '10 خلايا، واحدة لكل رقم. النتايج بتتحول لنسب مجموعها 100%، والأعلى هو الإجابة. اسمها softmax.', like: 'تصويت: كل رقم خد كام في المية من الأصوات.', why: 'النسبة بتقولك الإجابة، وكمان متأكدة قد إيه مقارنة بباقي الأرقام.' },
  trip: { name: 'الرحلة كاملة', what: 'النور بيعدي من الصورة، للطبقة الأولى، للتانية، للإجابة. الخط الأزرق بيشجع والوردي بيمنع.', like: 'خط إنتاج: كل محطة بتستلم من اللي قبلها وتسلم للي بعدها.', why: 'المعلومة بتمشي في اتجاه واحد، وكل طبقة بتلخص اللي قبلها: 784 رقم، بعدين 16، بعدين 16، بعدين 10.' },
  before: { name: 'قبل التعليم', what: 'نفس الشبكة بأوزان عشوائية. بتجاوب، بس بتخمن: 10.4% صح في الامتحان، يعني زي الحظ.', like: 'طالب دخل الامتحان من غير ما يفتح الكتاب.', why: 'الشكل لوحده مايعملش حاجة. الـ13002 رقم اللي جواها هما الفرق، ولسه محدش ظبطهم.' },
  loss: { name: 'الغلط', what: 'البرتقالي هو المفروض: الرقم الصح ياخد 100%. المسافة الناقصة بنحولها لرقم واحد اسمه الغلط (loss).', like: 'لعبة "سخن ولا بارد": محدش بيقولك مكان الحاجة، بس تعرف انت بتقرب ولا بتبعد.', why: 'مش كفاية نقول "غلط". لازم نعرف غلط قد إيه، عشان نعرف التعديل نفع ولا ضر.' },
  descent: { name: 'النزول', what: 'كل نقطة على الأرض دي هي شبكة بأوزان مختلفة، والارتفاع هو الغلط. التعليم هو النزول لتحت، خطوة خطوة.', like: 'نازل جبل في ضباب: مش شايف القاع، بس حاسس الميل تحت رجلك.', why: 'دي أرض شبكتنا بجد، بس من اتجاهين. الحقيقية ليها 13002 اتجاه ومحدش يقدر يرسمها. المس أي مكان وابدأ منه.' },
  rate: { name: 'حجم الخطوة', what: 'الاتنين بدأوا من نفس المكان. الأبيض خطوته صغيرة فوصل. البرتقالي خطوته أكبر 6 مرات: كل نطة بتقع أعلى من اللي قبلها، لحد ما يطير بره الخريطة.', like: 'بتظبط سخونة الدش: لفة صغيرة بتظبط، ولفة كبيرة تتنقل من تلج لنار.', why: 'صغيرة قوي: التعليم بياخد عمر. كبيرة قوي: الغلط بيزيد بدل ما يقل. اسمها learning rate.' },
  back: { name: 'توزيع اللوم', what: 'الغلط بيرجع من الآخر للأول. كل وصلة بتاخد نصيبها من اللوم، والأنور هي اللي غلطت أكتر.', like: 'ماتش خسرناه: بنرجع الفيديو ونشوف كل لعيب مسئول قد إيه.', why: 'كده نعرف نعدل الـ13002 رقم مرة واحدة، كل واحد في اتجاهه وبقدر غلطه. اسمها backpropagation.' },
  train: { name: 'التدريب', what: 'قدامك التعليم بجد: خمن، شوف الغلط، وزع اللوم، عدل شوية، وكرر 37480 مرة. الأشكال بتطلع من التشويش.', like: 'تمرين جيم: كل مرة فرق صغير مايبانش، والمجموع هو اللي بيعمل الجسم.', why: 'محدش قال لأي خلية تدور على إيه. الأشكال دي ظهرت لأنها بتقلل الغلط.' },
  overfit: { name: 'الحفظ', what: 'نفس الشبكة بالظبط. لما ذاكرت 300 صورة بس، حفظتهم 100% وجابت 76% في صور جديدة. مع 60 ألف صورة جابت 96.6% في الاتنين.', like: 'طالب حفظ إجابات امتحان السنة اللي فاتت، والأسئلة اتغيرت.', why: 'عشان كده دايمًا بنمتحنها في صور ماشافتهاش. درجة المذاكرة لوحدها بتخدع.' },
  wrong: { name: 'لما تغلط', what: 'دي 6 مكتوبة بخط غريب، والشبكة قالت 0 وهي متأكدة 99.7%. غلطت في 344 صورة من 10 آلاف.', like: 'واحد بيفتي بثقة في حاجة عمره ما شافها.', why: 'النسبة معناها "الأقرب من اللي أعرفه"، مش "الصح". عشان كده الثقة العالية مش دليل.' },
  end: { name: 'الإجابة', what: 'أرقام داخلة، ضرب وجمع في طبقات، ونسب طالعة. والتعليم هو تظبيط الأرقام اللي في النص بالغلط.', like: 'مكسر صوت فيه 13002 زرار، والتدريب هو اللي لفهم واحد واحد.', why: 'نفس الفكرة دي هي اللي جوه الموديلات الكبيرة، بس بمليارات الأرقام وترتيب مختلف للطبقات.' },
};

export default {
  title: 'إزاي الشبكة العصبية بتقرا خط إيدك؟', size: 0.44, frame: 0.36, revealTime: 1.2, info, stepsName: ['المحطات', 'محطة'], infoTitles: [['what', 'يعني إيه'], ['like', 'زي إيه'], ['why', 'ليه']],
  apart: { input: [0, 0, 16], h1: [0, 0, 4], h2: [0, 0, -4], out: [0, 0, -14], bars: [0, 0, -14], maps: [0, 0, 4], wmap: [0, 0, 0], prod: [0, 0, -6], soma: [0, 0, -12], graph: [0, 0, 0], dot: [0, 0, 6], goal: [0, 0, -14], land: [0, 0, 0], ball: [0, 10, 0], trail: [0, 10, 0], ball2: [0, 10, 0], trail2: [0, 10, 0], t1: [0, 0, 0], t2: [0, 0, 0], t3: [0, 0, 0], t4: [0, 0, 0] },

  async build(ctx) {
    const { THREE } = ctx, SR = ctx.SR = THREE.SRGBColorSpace, B = await ctx.bytes('net.bin'), M = new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z); let o = 0; const F = n => { const a = new Float32Array(B.slice(o, o + n * 4)); o += n * 4; return a; };
    const scale = F(66); ctx.L = F(N * N); const path = F(22), [gx0, gx1, gy0, gy1] = F(4); ctx.G = { gx0, gx1, gy0, gy1 };
    ctx.ck = STEPS_DONE.map((_, c) => SHAPE.map((n, k) => { const q = new Int16Array(B.slice(o, o + n * 2)), a = new Float32Array(n), m = scale[c * 6 + k]; o += n * 2; for (let i = 0; i < n; i++) a[i] = q[i] * m; return a; }));
    ctx.pics = LABELS.map(() => { const q = new Uint8Array(B, o, 784); o += 784; return Float32Array.from(q, v => v / 255); });
    const lit = (name, geo, n, at, extra) => { const m = new THREE.InstancedMesh(geo, undefined, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, at(i)); const c = new THREE.Color(0, 0, 0); for (let i = 0; i < n; i++) m.setColorAt(i, c); m.frustumCulled = false; Object.assign(m.userData, extra); return m; };
    const put = (name, m, z = 0) => { m.position.z = z; ctx.part(name, m); return m; }, off = { ignoreSize: true };
    // الصورة
    ctx.input = put('input', lit('input', new THREE.BoxGeometry(0.88, 0.88, 1).translate(0, 0, 0.5), 784, i => { const [x, y] = px(i); return M.makeScale(1, 1, 0.35).setPosition(x, y, 0); }), Z.input); ctx.pop = 0;
    // الخلايا
    const ball = r => new THREE.SphereGeometry(r, 18, 12);
    ctx.h1 = put('h1', lit('h1', ball(2.1), 16, k => { const [x, y] = grid(k); return M.makeTranslation(x, y, 0); }), Z.h1); ctx.h2 = put('h2', lit('h2', ball(2.1), 16, k => { const [x, y] = grid(k); return M.makeTranslation(x, y, 0); }), Z.h2);
    const outG = lit('out', ball(1.45), 10, d => M.makeTranslation(0, outY(d), 0)); for (let d = 0; d < 10; d++) { const s = this.digit(THREE, String(d)); s.position.set(3.6, outY(d), 0); s.scale.setScalar(3.6); outG.add(s); } ctx.out = put('out', outG, Z.out);
    ctx.bars = put('bars', lit('bars', new THREE.BoxGeometry(1, 2.2, 2.2).translate(-0.5, 0, 0), 10, d => M.makeScale(0.2, 1, 1).setPosition(-2.4, outY(d), 0), off), Z.out);
    ctx.goal = put('goal', new THREE.Mesh(new THREE.BoxGeometry(20, 3, 3).translate(-10, 0, 0)), Z.out); ctx.goal.userData.ignoreSize = true;
    // خرايط الأوزان: 16 خريطة، كل واحدة مكان خليتها
    const quad = new THREE.PlaneGeometry(1, 1); ctx.maps = put('maps', lit('maps', quad, 12544, i => { const [gx, gy] = grid(Math.floor(i / 784)), [x, y] = px(i % 784); return M.makeScale(0.25, 0.25, 1).setPosition(gx + x * 0.25, gy + y * 0.25, 0); }, off), Z.h1);
    ctx.wmap = put('wmap', lit('wmap', quad, 784, i => { const [x, y] = px(i); return M.makeScale(0.94, 0.94, 1).setPosition(x, y, 0); }, off), 8); ctx.prod = put('prod', lit('prod', quad, 784, i => { const [x, y] = px(i); return M.makeScale(0.94, 0.94, 1).setPosition(x, y, 0); }, off), -20);
    ctx.soma = put('soma', lit('soma', ball(5), 1, () => M.identity(), off), -52);
    // الوصلات: خطوط بنور ماشي عليها. الأزرق بيشجع، الوردي بيمنع، البرتقالي لوم
    const wires = (name, n) => {
      const g = new THREE.BufferGeometry(), t = new Float32Array(n * 2); for (let i = 0; i < n; i++) t[i * 2 + 1] = 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('aw', new THREE.BufferAttribute(new Float32Array(n * 2), 1)); g.setAttribute('at', new THREE.BufferAttribute(t, 1));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uP: { value: 2 }, uOn: { value: 1 }, uBack: { value: 0 } }, vertexShader: 'attribute float aw,at; varying float w,t; void main(){ w=aw; t=at; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float uP,uOn,uBack; varying float w,t; void main(){ float d=(t-uP)*7., b=exp(-d*d), lit=mix(step(t,uP),step(uP,t),uBack); vec3 c=mix(w>0.?vec3(.13,.5,1.):vec3(1.,.05,.24),vec3(1.,.36,.02),uBack); gl_FragColor=vec4(c+b*.5,min(1.,abs(w)*(.3*lit+1.1*b))*uOn);\n#include <colorspace_fragment>\n}' });
      const l = new THREE.LineSegments(g, m), box = new THREE.Group(); l.frustumCulled = false; l.renderOrder = 3; box.add(l); box.userData.noSelect = box.userData.ignoreSize = true; ctx.part(name, box); return { l, g, m, n, set(i, a, b, w) { const p = g.attributes.position.array, q = g.attributes.aw.array; p.set(a, i * 6); p.set(b, i * 6 + 3); q[i * 2] = q[i * 2 + 1] = w; }, done() { g.attributes.position.needsUpdate = g.attributes.aw.needsUpdate = true; } };
    };
    ctx.c1 = wires('c1', 16 * 26); ctx.c2 = wires('c2', 256); ctx.c3 = wires('c3', 160); ctx.cone = wires('cone', 260);
    // رسم التنشيط: أفقي المجموع بعد الانحياز، ورأسي اللي الخلية بتطلعه
    const bar = (a, b, r) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 8); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); };
    const G = new THREE.Group(); for (const [a, b, r] of [[V(-20, -8, 0), V(20, -8, 0), 0.12], [V(0, -8, 0), V(0, 14, 0), 0.12], [V(-20, -8, 0), V(0, -8, 0), 0.5], [V(0, -8, 0), V(20, 12, 0), 0.5]]) G.add(new THREE.Mesh(bar(a, b, r))); G.userData.ignoreSize = true; ctx.part('graph', G); ctx.dot = put('dot', lit('dot', ball(1.6), 1, () => M.identity(), off));
    // الأرض: الغلط الحقيقي
    ctx.span = 60; ctx.high = l => 26 * Math.pow(clamp((l - 0.09) / 15), 0.5) - 12; const land = new THREE.PlaneGeometry(60, 60, N - 1, N - 1).rotateX(-Math.PI / 2), P = land.attributes.position, at = (i, j) => V(-30 + i * 60 / (N - 1), ctx.high(ctx.L[j * N + i]), 30 - j * 60 / (N - 1));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const v = at(c, N - 1 - r); P.setXYZ(r * N + c, v.x, v.y, v.z); } land.computeVertexNormals(); const LM = new THREE.Mesh(land), seg = []; LM.userData.noEdges = true; for (let i = 0; i < N; i += 2) for (let j = 0; j < N - 1; j++) seg.push(at(i, j), at(i, j + 1), at(j, i), at(j + 1, i));
    LM.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: '#8cc4f5', transparent: true, opacity: 0.38, depthWrite: false }))); LM.userData.ignoreSize = LM.userData.noSelect = false; LM.userData.ignoreSize = true; ctx.part('land', LM); const deck = new THREE.Group(); deck.rotation.x = -Math.PI / 2; deck.position.y = -4; LM.add(deck);
    for (const n of ['', '2']) { ctx['ball' + n] = put('ball' + n, lit('ball', ball(1.5), 1, () => M.identity(), off)); ctx['trail' + n] = put('trail' + n, lit('trail', ball(0.6), 16, () => M.makeScale(0, 0, 0), off)); }
    ctx.path = path;
    // أعمدة الدرجات
    [[1, -22, 100], [2, -12, 76.1], [3, 8, 96.6], [4, 18, 96.6]].forEach(([k, x, v]) => { const h = v * 0.26, m = lit('t', new THREE.BoxGeometry(6, h, 6).translate(0, h / 2, 0), 1, () => M.identity(), off); m.position.set(x, -13, 0); m.setColorAt(0, new THREE.Color().setRGB(k % 2 ? 0.45 : 0.94, k % 2 ? 0.76 : 0.62, k % 2 ? 1 : 0.15, SR)); ctx.part('t' + k, m); });

    /* الحالة */
    ctx.P = ctx.ck[LAST].map(a => a.slice()); ctx.strokes = []; ctx.shift = 0; ctx.sig = 9; ctx.col = new THREE.Color(); ctx.M = M; ctx.idle = 9; this.pick(ctx, 3);
    ctx.surface({ on: ctx.input, w: 29, h: 29, active: () => !!this.steps[ctx.step]?.pad, stroke: (x, y, ph) => {
      if (ph === 'end') { ctx.drawing = false; ctx.idle = 0; return; } if (ph === 'start') { if (ctx.idle > 3 || ctx.sample >= 0) ctx.strokes = []; ctx.sample = -1; ctx.drawing = true; ctx.settled = false; ctx.strokes.push([]); } const s = ctx.strokes.at(-1), p = s.at(-1); if (p && Math.hypot(p[0] - x, p[1] - y) < 0.35) return; s.push([x, y]); ctx.idle = 0; ctx.show = paint(ctx.strokes); ctx.x = centred(ctx.strokes); this.think(ctx); } });
    ctx.surface({ on: deck, w: 58, h: 58, active: () => !!this.steps[ctx.step]?.roll, stroke: (x, y, ph) => { if (ph === 'end') return; this.drop(ctx, x, y); } });
  },
  digit(THREE, t) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.font = '700 80px Alexandria,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#eaf4ff'; g.fillText(t, 48, 52); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false })); s.renderOrder = 5; return s; },

  /* ---- تغيير المدخل والحساب من جديد ---- */
  pick(ctx, k) { ctx.sample = k; ctx.strokes = []; ctx.x = ctx.show = ctx.pics[k]; ctx.settled = true; this.think(ctx); ctx.sig = 0; },
  think(ctx) {
    const P = ctx.P.slice(); if (ctx.shift) { P[1] = P[1].slice(); P[1][HERO] += ctx.shift; } const r = ctx.r = run(P, ctx.x), s = this.steps[ctx.step], back = s?.back ? blame(P, ctx.x, r, LABELS[ctx.sample] ?? r.best) : null; ctx.dirty = true;
    // أقوى 26 وصلة لكل خلية في الأولى، وكل الوصلات بعد كده. قوة النور هي تأثير الوصلة على الصورة دي بالذات
    const top = [], all = []; let m = 1e-6; for (let j = 0; j < 16; j++) { const v = []; for (let i = 0; i < 784; i++) if (ctx.x[i] > 0.02) { const e = ctx.x[i] * (back ? back.d1[j] : P[0][i * 16 + j]); v.push([i, e]); m = Math.max(m, Math.abs(e)); } v.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); top.push(v); }
    for (let j = 0; j < 16; j++) for (let q = 0; q < 26; q++) { const e = top[j][q], k = j * 26 + q; if (!e) { ctx.c1.set(k, [0, 0, 0], [0, 0, 0], 0); continue; } const [x, y] = px(e[0]), [u, w] = grid(j); ctx.c1.set(k, [x, y, Z.input], [u, w, Z.h1], e[1] / m); } ctx.c1.done();
    const link = (c, n, a, g, W, d, p, q) => { let mx = 1e-6; const v = []; for (let i = 0; i < 16; i++) for (let j = 0; j < n; j++) { const e = a[i] * (d ? d[j] : W[i * n + j]); v.push(e); mx = Math.max(mx, Math.abs(e)); } for (let i = 0; i < 16; i++) for (let j = 0; j < n; j++) { const [x, y] = grid(i), t = g(j); c.set(i * n + j, [x, y, p], [t[0], t[1], q], v[i * n + j] / mx); } c.done(); };
    link(ctx.c2, 16, r.a1, grid, P[2], back?.d2, Z.h1, Z.h2); link(ctx.c3, 10, r.a2, d => [0, outY(d)], P[4], back?.d3, Z.h2, Z.out);
    const v = []; for (let i = 0; i < 784; i++) { const e = ctx.x[i] * P[0][i * 16 + HERO]; if (Math.abs(e) > 0.01) v.push([i, e]); } v.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); const mm = Math.abs(v[0]?.[1]) || 1; for (let k = 0; k < 260; k++) { const e = v[k]; if (!e) { ctx.cone.set(k, [0, 0, 0], [0, 0, 0], 0); continue; } const [x, y] = px(e[0]); ctx.cone.set(k, [x, y, -20], [0, 0, -52], e[1] / mm); } ctx.cone.done();
  },
  // أزرق للموجب ووردي للسالب، والشدة هي الحجم
  sign(ctx, m, i, v) { const k = clamp(Math.abs(v)); v >= 0 ? ctx.col.setRGB(0.4 * k, 0.76 * k, k, ctx.SR) : ctx.col.setRGB(k, 0.22 * k, 0.5 * k, ctx.SR); m.setColorAt(i, ctx.col); },
  drawMaps(ctx) {
    const W = ctx.P[0], F = ctx.ck[LAST][0]; ctx.peak ??= Array.from({ length: 16 }, (_, j) => { let m = 0; for (let i = 0; i < 784; i++) m = Math.max(m, Math.abs(F[i * 16 + j])); return m; });
    const am = Math.max(...ctx.r.a1, 0.01), live = !!this.steps[ctx.step]?.live; for (let j = 0; j < 16; j++) { const g = live ? 0.22 + 0.95 * ctx.r.a1[j] / am : 1; for (let i = 0; i < 784; i++) this.sign(ctx, ctx.maps, j * 784 + i, W[i * 16 + j] / ctx.peak[j] * 2.1 * g); } ctx.maps.instanceColor.needsUpdate = true;
  },
  drawOne(ctx) { const W = ctx.P[0]; let m = 0.01, q = 0.01; for (let i = 0; i < 784; i++) { m = Math.max(m, Math.abs(W[i * 16 + HERO])); q = Math.max(q, Math.abs(W[i * 16 + HERO] * ctx.x[i])); } for (let i = 0; i < 784; i++) { this.sign(ctx, ctx.wmap, i, W[i * 16 + HERO] / m * 1.4); this.sign(ctx, ctx.prod, i, W[i * 16 + HERO] * ctx.x[i] / q * 1.3); } ctx.wmap.instanceColor.needsUpdate = ctx.prod.instanceColor.needsUpdate = true; },

  /* ---- النزول على الأرض ---- */
  height(ctx, u, v) { u = clamp(u, 0, N - 1.001); v = clamp(v, 0, N - 1.001); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, L = ctx.L; return (L[j * N + i] * (1 - a) + L[j * N + i + 1] * a) * (1 - b) + (L[(j + 1) * N + i] * (1 - a) + L[(j + 1) * N + i + 1] * a) * b; },
  start(ctx, k) { const [a, b] = this.STARTS[ctx.start = k % this.STARTS.length], g = ctx.G; this.drop(ctx, (a - g.gx0) / (g.gx1 - g.gx0) * 60 - 30, (b - g.gy0) / (g.gy1 - g.gy0) * 60 - 30); },
  drop(ctx, x, y) { const u = (x + 30) / 60 * (N - 1), v = (y + 30) / 60 * (N - 1); for (const n of ['', '2']) ctx['s' + n] = { at: [u, v], from: [u, v], t: 0, log: [[u, v]], rest: 0, gone: 0 }; },
  roll(ctx, n, rate) {
    const s = ctx['s' + n], cell = (ctx.G.gx1 - ctx.G.gx0) / (N - 1), inside = q => q[0] >= 0 && q[1] >= 0 && q[0] <= N - 1 && q[1] <= N - 1; if (!s) return; s.t += ctx.dt / (n ? 0.9 : 0.6); if (s.gone) s.gone += ctx.dt; if (s.t >= 1 && !inside(s.at)) { s.t = 1; s.gone ||= 0.01; } else if (s.t >= 1) { s.t = 0; s.from = s.at; const e = 0.8, [u, v] = s.at, gu = (this.height(ctx, u + e, v) - this.height(ctx, u - e, v)) / (2 * e * cell), gv = (this.height(ctx, u, v + e) - this.height(ctx, u, v - e)) / (2 * e * cell); s.at = [u - rate * gu / cell, v - rate * gv / cell]; if (inside(s.at)) s.log.push(s.at); else { const f = Math.min(1, 26 / Math.hypot(s.at[0] - u, s.at[1] - v)); s.at = [u + (s.at[0] - u) * f, v + (s.at[1] - v) * f]; if (inside(s.at)) s.at = [u + (s.at[0] - u) * 3, v + (s.at[1] - v) * 3]; } if (s.log.length > 16) s.log.shift(); s.rest += Math.hypot(s.at[0] - s.from[0], s.at[1] - s.from[1]) < 0.12 ? 1 : 0; }
    const k = smooth(0, 1, s.t), u = s.from[0] + (s.at[0] - s.from[0]) * k, v = s.from[1] + (s.at[1] - s.from[1]) * k, l = this.height(ctx, u, v), W = (a, b) => [a / (N - 1) * 60 - 30, ctx.high(this.height(ctx, a, b)), 30 - b / (N - 1) * 60], p = W(u, v); s.loss = l; s.off = !!s.gone; const live = s.gone ? Math.max(0, 1 - s.gone * 2) : 1; ctx.M.makeScale(live, live, live).setPosition(p[0], p[1] + 1.5 + Math.sin(k * Math.PI) * Math.min(7, Math.hypot(s.at[0] - s.from[0], s.at[1] - s.from[1]) * 0.3), p[2]); const b = ctx['ball' + n], t = ctx['trail' + n]; b.setMatrixAt(0, ctx.M); b.setColorAt(0, n ? ctx.col.setRGB(1, 0.6, 0.12, ctx.SR) : ctx.col.setRGB(0.92, 0.97, 1, ctx.SR)); b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
    for (let i = 0; i < 16; i++) { const q = s.log[i]; if (q) { const w = W(...q); ctx.M.makeTranslation(w[0], w[1] + 0.5, w[2]); } else ctx.M.makeScale(0, 0, 0); t.setMatrixAt(i, ctx.M); t.setColorAt(i, n ? ctx.col.setRGB(0.8, 0.45, 0.08, ctx.SR) : ctx.col.setRGB(0.55, 0.72, 0.9, ctx.SR)); } t.instanceMatrix.needsUpdate = t.instanceColor.needsUpdate = true;
  },
  STARTS: [[-14, -9], [-5, -6], [-4, -12], [3, 9], [-20, -6]], // نفس وحدات الخريطة

  onStep(ctx, i) {
    const s = this.steps[i]; if (!s || !ctx.ck) return; ctx.shift = 0; ctx.P = ctx.ck[s.ck ?? LAST].map(a => a.slice()); ctx.clockT = 0; ctx.sig = s.pad ? 9 : 0; if (s.sample != null) this.pick(ctx, s.sample); else this.think(ctx); ctx.mapsDirty = ctx.oneDirty = true; if (s.roll) this.start(ctx, s.roll === 2 ? 1 : 0);
  },
  actions(ctx) {
    const s = this.steps[ctx.step], again = { text: 'رقم تاني', act: () => { this.pick(ctx, ((ctx.sample < 0 || ctx.sample > 29 ? 3 : ctx.sample) + 1) % 30); ctx.mapsDirty = ctx.oneDirty = true; } }; if (!s) return [];
    if (s.pad) return [{ text: 'امسح', act: () => { ctx.strokes = []; ctx.sample = -1; ctx.show = ctx.x = new Float32Array(784); ctx.idle = 9; this.think(ctx); } }, again];
    if (s.knob) return [{ text: 'زوّد الانحياز', act: () => { ctx.shift = Math.min(8, ctx.shift + 2); this.think(ctx); } }, { text: 'قلّل الانحياز', act: () => { ctx.shift = Math.max(-10, ctx.shift - 2); this.think(ctx); } }]; if (s.roll) return [{ text: 'ابدأ من مكان تاني', act: () => this.start(ctx, ctx.start + 1) }]; return s.again ? [again] : [];
  },

  steps: [
    { tag: 'السؤال', about: 'q', say: 'إزاي شوية أرقام يعرفوا إن ده رقم 3؟', sample: 3, again: true, hide: only(...NET), labels: [{ part: 'input', text: 'صورة' }, { part: 'out', text: c => 'ده ' + c.r.best }], view: { yaw: 1.02 } },
    { tag: 'اكتب رقم', about: 'write', say: 'اكتب رقم بصباعك، وشوف الشبكة هتقول إيه.', pad: true, hide: only('input', 'out', 'bars'), labels: [{ part: 'input', text: c => c.sample < 0 && !c.strokes.length ? 'اكتب هنا' : `شايفاه ${c.r.best}، متأكدة ${pct(c.r.p[c.r.best])}` }], view: { yaw: 0.12, zoom: 1.42, at: [-13, -2, 48] } },
    { tag: 'الصورة أرقام', about: 'pixel', say: 'الكمبيوتر مابيشوفش صورة. شايف 784 رقم.', pop: 9, again: true, hide: only('input'), labels: [{ part: 'input', text: '784 رقم', at: [0, 0.05, 0] }], view: { yaw: -0.45, pitch: -1.02, zoom: 1.75, at: [0, -1, 51] } },
    { tag: 'الخلية', about: 'neuron', say: 'الخلية حسبة: أرقام كتير تدخل، ورقم واحد يطلع.', again: true, hide: only(...ONE), labels: [{ part: 'soma', text: c => 'طلّعت ' + f1(c.r.a1[HERO]) }], view: { yaw: 0.95, zoom: 1.05, at: [0, 0, -3] } },
    { tag: 'الأوزان', about: 'weight', say: 'الأزرق: عاوز نور هنا. الوردي: مش عاوزه.', hide: only('wmap'), labels: [{ part: 'wmap', text: 'خلية بتدور على خط تحت' }], view: { yaw: 0.2, zoom: 1.8, at: [0, -2, 8] } },
    { tag: 'الضرب والجمع', about: 'sum', say: 'كل مربع في وزنه، والكل يتجمع في رقم.', again: true, hide: only(...ONE), labels: [{ part: 'input', text: 'الصورة' }, { part: 'wmap', text: '× الأوزان' }, { part: 'prod', text: '= الناتج' }, { part: 'soma', text: c => 'المجموع ' + f1(c.r.z1[HERO]), at: [-0.02, 0.05, 0] }], view: { yaw: 0.95, zoom: 1.05, at: [0, 0, -3] } },
    { tag: 'الانحياز', about: 'bias', say: 'رقم ثابت بيخلي الخلية ترد بسهولة أو بصعوبة.', knob: true, hide: only('graph', 'dot'), labels: [{ part: 'graph', text: c => `${f1(c.r.z1[HERO])} + انحياز ${f1(c.P[1][HERO] + c.shift)} = ${f1(c.r.z1[HERO] + c.P[1][HERO] + c.shift)}`, at: [0, 0.03, 0] }], view: { yaw: 0.15, zoom: 1.75, at: [0, -1, 0] } },
    { tag: 'التنشيط', about: 'relu', say: 'لو المجموع سالب، الخلية تسكت خالص.', sweep: true, hide: only('graph', 'dot'), labels: [{ part: 'graph', text: c => `دخل ${f1(c.sw)}، طلع ${f1(Math.max(0, c.sw))}`, at: [0, 0.03, 0] }], view: { yaw: 0.15, zoom: 1.75, at: [0, -1, 0] } },
    { tag: 'الطبقة الأولى', about: 'layer1', say: '16 خلية، وكل واحدة بتدور على حاجة مختلفة.', live: true, again: true, hide: only('maps'), labels: [{ part: 'maps', text: c => `${c.r.a1.filter(v => v > 0.3).length} خلية لقت حاجة` }], view: { yaw: 0.2, zoom: 1.95, at: [0, -3, 14] } },
    { tag: 'الطبقة التانية', about: 'layer2', say: 'دي مابتشوفش الصورة. بتقرا تقارير اللي قبلها.', again: true, hide: only('h1', 'c2', 'h2'), labels: [{ part: 'h1', text: 'أدلة' }, { part: 'h2', text: 'تركيب' }], view: { yaw: 0.85, zoom: 1.7, at: [0, -3, 0] } },
    { tag: 'الخرج', about: 'soft', say: 'عشر إجابات، وكل واحدة واخدة نسبة. الأعلى يكسب.', again: true, hide: only('h2', 'c3', 'out', 'bars'), labels: [{ part: 'out', text: c => `${c.r.best} بنسبة ${pct(c.r.p[c.r.best])}` }], view: { yaw: 0.45, zoom: 1.6, at: [-5, -3, -34] } },
    { tag: 'الرحلة كاملة', about: 'trip', say: 'من الصورة للإجابة: ضرب وجمع، طبقة ورا طبقة.', loop: true, again: true, hide: only(...NET), labels: [{ part: 'out', text: c => c.sig > 5.2 ? 'ده ' + c.r.best : '؟' }], view: { yaw: 1.02, zoom: 1.05 } },
    { tag: 'قبل التعليم', about: 'before', say: 'نفس الشبكة قبل التعليم: بتخمن وخلاص.', ck: 0, sample: 3, again: true, hide: only(...NET.filter(n => n !== 'h1'), 'maps'), labels: [{ part: 'out', text: c => `قالت ${c.r.best}` }, { part: 'maps', text: 'تشويش' }], view: { yaw: 0.8, zoom: 1.05 } },
    { tag: 'الغلط', about: 'loss', say: 'مش كفاية "غلط". لازم نعرف غلط قد إيه.', ck: 2, sample: 3, target: true, again: true, focus: ['goal'], glass: true, hide: only('h2', 'c3', 'out', 'bars', 'goal'), labels: [{ part: 'out', text: c => `${LABELS[c.sample]} خدت ${pct(c.r.p[LABELS[c.sample]])} بس. الغلط ${(-Math.log(c.r.p[LABELS[c.sample]] + 1e-9)).toFixed(2)}` }], view: { yaw: 0.35, zoom: 1.6, at: [-7, -3, -36] } },
    { tag: 'النزول', about: 'descent', say: 'الارتفاع هو الغلط. التعليم هو إنك تنزل.', roll: 1, hide: only('land', 'ball', 'trail'), labels: [{ part: 'land', text: c => 'الغلط ' + (c.s?.loss ?? 0).toFixed(2), at: [0, 0.06, 0] }], view: { yaw: 2.55, pitch: 0.16, zoom: 1.4, at: [0, -3, 0] } },
    { tag: 'حجم الخطوة', about: 'rate', say: 'خطوة كبيرة قوي بتعدي القاع وتطير.', roll: 2, hide: only('land', 'ball', 'trail', 'ball2', 'trail2'), labels: [{ part: 'land', text: c => `الأبيض ${(c.s?.loss ?? 0).toFixed(2)}، البرتقالي ${c.s2?.off ? 'طار' : (c.s2?.loss ?? 0).toFixed(2)}`, at: [0, 0.06, 0] }], view: { yaw: 2.55, pitch: 0.16, zoom: 1.4, at: [0, -3, 0] } },
    { tag: 'توزيع اللوم', about: 'back', say: 'الغلط بيرجع لورا، وكل وصلة تاخد نصيبها.', ck: 2, sample: 3, back: true, loop: true, hide: only(...NET), labels: [{ part: 'out', text: 'الغلط بدأ هنا' }], view: { yaw: 0.9, zoom: 1.05 } },
    { tag: 'التدريب', about: 'train', say: 'خمن، اغلط، عدّل، وكرر 37 ألف مرة.', ck: 0, sample: 3, film: true, hide: only('maps'), labels: [{ part: 'maps', text: c => `بعد ${STEPS_DONE[c.stage]} خطوة: صح ${ACC[c.stage]}%` }], view: { yaw: 0.2, zoom: 1.95, at: [0, -3, 14] } },
    { tag: 'الحفظ', about: 'overfit', say: 'ذاكرت 300 صورة؟ حفظت. ذاكرت 60 ألف؟ فهمت.', hide: only('t1', 't2', 't3', 't4'), labels: [{ part: 't1', text: 'مذاكرة 100%', size: 0.024 }, { part: 't2', text: 'امتحان 76%', size: 0.024 }, { part: 't3', text: 'مذاكرة 96.6%', size: 0.024, at: [-0.004, 0.018, 0] }, { part: 't4', text: 'امتحان 96.6%', size: 0.024, at: [0.004, -0.004, 0] }, { part: 't1', text: '300 صورة', at: [0.03, 0.055, 0] }, { part: 't3', text: '60 ألف صورة', at: [0.03, 0.055, 0] }], view: { yaw: 0.25, pitch: 0.12, zoom: 1.3, at: [-2, 0, 0] } },
    { tag: 'لما تغلط', about: 'wrong', say: 'متأكدة 99.7%، وغلطانة. الثقة مش دليل.', sample: 30, hide: only(...NET), labels: [{ part: 'input', text: 'دي 6' }, { part: 'out', text: c => `قالت ${c.r.best} بنسبة ${pct(c.r.p[c.r.best])}` }], view: { yaw: 0.8, zoom: 1.05 } },
    { tag: 'الإجابة', about: 'end', say: 'أرقام، ضرب وجمع، وغلط بيظبط الأرقام. دي كل الحكاية.', sample: 7, loop: true, again: true, hide: only(...NET), labels: [{ text: 'مفيش سحر، في 13002 رقم' }], view: { yaw: 1.02 } },
  ],

  tick(ctx) {
    const s = this.steps[ctx.step]; if (!s) return; const dt = ctx.dt, r = ctx.r, M = ctx.M, col = ctx.col, set = (m, i, k, a = 0.62, b = 0.86, c = 1) => m.setColorAt(i, col.setRGB(a * k, b * k, c * k, ctx.SR)), shown = n => !(s.hide || []).includes(n); ctx.idle += ctx.drawing ? 0 : dt; ctx.clockT = (ctx.clockT || 0) + dt;
    // بعد الكتابة بلحظة، اللوح يعرض الصورة المتوسطة اللي الشبكة شافتها فعلًا
    if (ctx.sample < 0 && ctx.strokes.length && !ctx.drawing && !ctx.settled && ctx.idle > 0.9) { ctx.show = ctx.x; ctx.settled = true; ctx.dirty = true; }
    ctx.sig += dt * (s.loop ? 0.8 : 1.6); if (s.loop && ctx.sig > 8) ctx.sig = 0;
    // الإشارة: 0-1 الصورة، 1-2 الوصلات الأولى، وهكذا لحد النسب
    const g = ctx.sig, B = !!s.back, e1 = B ? 1 : smooth(1.7, 2.2, g), e2 = B ? 1 : smooth(3.2, 3.7, g), e3 = B ? 1 : smooth(4.7, 5.3, g), wave = (c, a) => { const q = B ? 1.15 - (g - a) / 1.3 : (g - a) / 1.3 - 0.1; c.m.uniforms.uP.value = clamp(q, -0.4, 1.4); c.m.uniforms.uBack.value = B ? 1 : 0; c.m.uniforms.uOn.value = Math.min(1, ctx.stepT * 1.5); };
    wave(ctx.c1, B ? 3.6 : 0.5); wave(ctx.c2, 2); wave(ctx.c3, B ? 0.4 : 3.5); wave(ctx.cone, 0.6);
    const pop = s.pop || 0.6, ease = 1 - Math.exp(-dt * 3.5); if (Math.abs(ctx.pop - pop) > 0.01) { ctx.pop += (pop - ctx.pop) * ease; ctx.dirty = true; }
    if (ctx.dirty) { ctx.dirty = false; for (let i = 0; i < 784; i++) { const v = ctx.show[i], [x, y] = px(i); set(ctx.input, i, v * 1.05); ctx.input.setMatrixAt(i, M.makeScale(1, 1, 0.35 + v * ctx.pop).setPosition(x, y, 0)); } ctx.input.instanceColor.needsUpdate = ctx.input.instanceMatrix.needsUpdate = true; }
    const m1 = Math.max(...r.a1, 0.01), m2 = Math.max(...r.a2, 0.01); for (let k = 0; k < 16; k++) { set(ctx.h1, k, e1 * r.a1[k] / m1); set(ctx.h2, k, e2 * r.a2[k] / m2); } ctx.h1.instanceColor.needsUpdate = ctx.h2.instanceColor.needsUpdate = true;
    ctx.wide ??= new Float32Array(10); for (let d = 0; d < 10; d++) { const w = e3 * r.p[d]; ctx.wide[d] += (w - ctx.wide[d]) * (1 - Math.exp(-dt * 9)); set(ctx.out, d, d === r.best ? 0.25 + 0.75 * e3 : 0.12); set(ctx.bars, d, d === r.best ? 1 : 0.5); ctx.bars.setMatrixAt(d, M.makeScale(0.15 + ctx.wide[d] * 19.8, 1, 1).setPosition(-2.4, outY(d), 0)); } ctx.out.instanceColor.needsUpdate = ctx.bars.instanceColor.needsUpdate = ctx.bars.instanceMatrix.needsUpdate = true;
    // في محطة الكتابة، الإجابات تقف جنب اللوح
    for (const m of [ctx.out, ctx.bars]) { const k = s.pad ? 1 : 0; m.position.x += (-22 * k - m.position.x) * ease; m.position.z += (92 * k - m.position.z) * ease; }
    if (s.target) ctx.goal.position.set(-2.4, outY(LABELS[Math.max(0, ctx.sample)]), 0);
    if (shown('wmap') && ctx.oneDirty) { ctx.oneDirty = false; this.drawOne(ctx); } if (shown('soma')) { set(ctx.soma, 0, smooth(1.8, 2.4, g) * clamp(r.a1[HERO] / 5, 0.12)); ctx.soma.instanceColor.needsUpdate = true; }
    if (s.film) { const T = ctx.clockT % 14, q = Math.min(LAST, T * 0.95), a = Math.floor(q), b = Math.min(LAST, a + 1), f = smooth(0.25, 1, q - a), A = ctx.ck[a][0], C = ctx.ck[b][0], P = ctx.P[0]; ctx.stage = f > 0.5 ? b : a; if (a !== b || ctx.last !== a) { for (let i = 0; i < 12544; i++) P[i] = A[i] + (C[i] - A[i]) * f; ctx.mapsDirty = true; } ctx.last = a; }
    if (shown('maps') && ctx.mapsDirty) { ctx.mapsDirty = false; this.drawMaps(ctx); }
    if (shown('dot')) { const z = s.sweep ? (ctx.sw = Math.sin(ctx.clockT * 0.9) * 11) : r.z1[HERO] + ctx.P[1][HERO] + ctx.shift; ctx.gz = (ctx.gz ?? 0) + (z - (ctx.gz ?? 0)) * (s.sweep ? 1 : ease); const x = clamp(ctx.gz * 1.5, -20, 20); ctx.dot.setMatrixAt(0, M.makeTranslation(x, -8 + Math.max(0, x), 0)); x > 0 ? ctx.dot.setColorAt(0, col.setRGB(1, 0.62, 0.14, ctx.SR)) : ctx.dot.setColorAt(0, col.setRGB(0.3, 0.42, 0.55, ctx.SR)); ctx.dot.instanceMatrix.needsUpdate = ctx.dot.instanceColor.needsUpdate = true; }
    if (s.roll) { this.roll(ctx, '', 6); if (s.roll === 2) this.roll(ctx, '2', 36); if (s.roll === 1 && ctx.s.rest > 6) this.start(ctx, ctx.start + 1); if (s.roll === 2 && (ctx.s2.gone > 3.5 || ctx.s2.rest > 8)) this.start(ctx, 1); }
  },
};
