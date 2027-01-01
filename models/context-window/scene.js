// إزاي الذكاء الصناعي بيفهم الكلام؟ من دفتر ردود لحد Context window كامل، حلقة حلقة.
// الشكل هو البيانات: X = ترتيب الكلام (من اليمين)، Y = طبقات الموديل، والحجم = الجيجا بنفس المسطرة للموديل وللملاحظات.
// المراجع:
//   المقاسات: Llama 3.1 8B. 32 طبقة، 32 Head، 8 KV Heads، قاموس 128,000 (arxiv.org/abs/2407.21783 جدول 3).
//   الجيجا: الموديل 16، والـ KV cache 1.95 عند 16 ألف و15.62 عند 128 ألف، FP16 (huggingface.co/blog/llama31).
//   62 جيجا = 15.62 × 4، حساب: لو كل Head من الـ 32 ليه ملاحظات لوحده.
//   Subword: arxiv.org/abs/1508.07909. الملخص الثابت: arxiv.org/abs/1409.0473. الترتيب والـ Heads: arxiv.org/abs/1706.03762.
//   طبقة واحدة ضد طبقتين: transformer-circuits.pub/2021/framework. GQA: arxiv.org/abs/2305.13245.
//   مكان المعلومة: arxiv.org/abs/2307.03172 جدول 6 (75.8 و53.8 و63.2) وجدول 1 (56.1)، GPT-3.5-Turbo، 20 مستند.
//   Compaction وRetrieval: anthropic.com effective-context-engineering. Prompt caching: platform.claude.com.
// من غير رفرنس: سمك الخيوط ودور كل Head وأرقام الـ Tokens والجمل (أمثلة)، وكارت 32 جيجا (مثال)، وكل كارت مرسوم Token واحد بعد أول حلقة.

const RED = '#ff7a66', ICE = '#9fd8ff', CREAM = '#faeeda', ORANGE = '#ffb84d', GREEN = '#9be38a', TONES = { ice: ICE, cream: CREAM, orange: ORANGE, red: RED, green: GREEN };
const sm = (u, a, d = 0.5) => { const x = Math.min(1, Math.max(0, (u - a) / d)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

/* ---------- المقاسات ---------- */
const LAYERS = 32, PITCH = 0.625, Y0 = 4, H = LAYERS * PITCH, TX = -21, TW = 8;          // البرج 8 × 20 × 8 = 16 جيجا
const COLS = 16, CW = 1.95, colX = i => 15.1 - i * CW;                                     // العمود 8 آلاف Token. 16 عمود × 1.95 × 20 × 2 = نفس حجم البرج (15.6 من 16)
const MODEL_GB = 16, GB_COL = 15.62 / 16, CARD_GB = 32, GU = 0.5;                          // GU: وحدة رسم لكل جيجا في العداد
const X0 = 16.5, RZ = 6, TH = 2.2, FITW = 32.5, layerY = l => Y0 + (l + 0.5) * PITCH, MYL = 12;
const DICT = [TX, 18.5, 1], STATE = [-11, 8, 3], HIST = [23.5, 4, 2], SHELF = [23.5, 19, 0], BUB = [TX, 0.4, 8.5];
const SCORE = [[0, 75.8], [9, 53.8], [19, 63.2]], CLOSED = 56.1, docX = i => 14.6 - i * 1.55, SU = 0.25;
const WIN = { x0: -15.9, x1: 16.9, y0: -2.6, y1: 25.2, z0: -5.2, z1: 9.4 };

/* ---------- الملاحظات من قريب: طبقة واحدة، وكل كلمة ليها Key وValue ---------- */
//   Key وValue وQuery، وإن الكلمة القديمة ملاحظتها ثابتة، وإن كل طبقة ليها cache: huggingface.co/docs/transformers/main/en/cache_explanation
//   المكتوب على الكروت (مكان، شخص) مثال. في الموديل أرقام، والسؤال بياخد نسبة من كل المحتويات.
const NW = [['سامي', 'شخص', 'سامي'], ['ساكن', 'فعل', 'السكن'], ['في', 'حرف', 'جوه'], ['أسوان', 'مكان', 'أسوان'], ['ساكن', 'فعل', 'السكن'], ['فين؟', 'سؤال', 'مكان؟'], ['أسوان', 'مكان', 'أسوان'], ['يا', 'نداء', 'احترام'], ['فندم', '', '']];
const nx = i => 16.6 - i * 4.2, KY = 5.1, VY = 7.9, NK = 3.9, ASK = [nx(3), 11.9, RZ + 1.5], HIT = 3;

/* ---------- الجمل: كل كارت [نص، لون] ---------- */
const c = s => s.split(' ').map(t => [t, 'cream']), r = s => s.split(' ').map(t => [t, 'red']), g = s => s.split(' ').map(t => [t, 'green']);
const LONG = 'أنا سامي عايز أرتب رحلة لأسوان في الشتا اسمي إيه؟', MONA = 'منى مامتها هدى وهدى دكتورة مامة منى شغلها إيه؟';
const ROWS = {
  hi: [...c('إزيك عامل إيه؟'), ...g('الحمد لله')], odd: [...c('زرت أهلي'), ...r('وبيوتهم')], whole2: c('زرت أهلي وبيوتهم'),
  bits: [...c('زرت أهلي'), ['و', 'orange'], ['بيوت', 'orange'], ['هم', 'orange']],
  me: c('أنا سامي'), ask: [...c('اسمي إيه؟'), ...r('مش عارف')], all: [...c('أنا سامي أهلًا يا سامي اسمي إيه؟'), ...g('سامي')],
  long: [...c(LONG), ...r('مش فاكر')], longOk: [...c(LONG), ...g('سامي')],
  dogA: c('الكلب عض الراجل'), dogB: c('الراجل عض الكلب'), son: c('سامي بارك لأحمد عشان ابنه نجح'),
  mona: [...c(MONA), ...r('هدى؟')], monaOk: [...c(MONA), ...g('دكتورة')],
};
const NUMS = { hi: ['412', '87', '19', '150', '66'], bits: ['52', '91', '7', '640', '218'] };
const WORDS = [['إزيك', '412'], ['عامل', '87'], ['إيه؟', '19'], ['قهوة', '45'], ['قوة', '46'], ['شاي', '900']], BITS = [['زرت', '52'], ['أهلي', '91'], ['و', '7'], ['بيوت', '640'], ['هم', '218']], WH = 1.45;
/* ---------- البداية: دفتر ردود، وبعده خريطة المعاني ---------- */
//   ليه أرقام، وليه القرب بيعبر عن المعنى: developers.google.com/machine-learning/crash-course/embeddings. طول العنوان 4096 رقم: Llama 3 جدول 3.
//   أماكن الكلمات وأرقام القاموس أمثلة، والخريطة مرسومة بـ 3 أبعاد بدل 4096. تقطيع "وبيوتهم" بيختلف من موديل للتاني.
const BOOK = [0, 12.5, 0], REPLIES = [['إزيك؟', 'الحمد لله'], ['شكرًا', 'العفو'], ['صباح الخير', 'صباح النور']], bookY = i => BOOK[1] + 1.6 - i * 2.6;
const MC = [3, 11.5, 0], MAP = { قهوة: [6, 8, 6], شاي: [10.4, 9.8, 4.5], عصير: [7, 13, 1], قوة: [-7, 17, -4], عضلات: [-2, 19, -6], شدة: [-8, 13.6, -3], بيت: [13, 18.2, -4], شقة: [7.5, 16, -6], إزيك: [-7, 6.6, 4], أهلًا: [-2.5, 9, 5] }, MAP2 = { بيوت: [13.5, 14.6, -3], و: [1, 14, -7], هم: [3.5, 12.6, -8] };
const TAGS = { red: ['مش في الدفتر', 'جيران في الرقم', 'حروف؟ لأ', 'اتمسحت', 'لأ', 'مالوش رقم', 'نفس الحاجة عنده', 'سامي؟ ولا أحمد؟', 'وقف هنا', 'الذاكرة اتملت', 'مش عارف', 'رد غلط', 'بيبني من الأول'], green: ['الحمد لله', 'العفو', 'نفس الكروت بالظبط', 'أيوه، مكان', 'خطوة 2: دكتورة', 'الكلب اللي عض', 'الراجل اللي عض', 'ابن مين؟', 'سامي', 'التسليم يوم 5', 'قد الموديل'], orange: ['يضرب ويجمع', '8 آلاف Token', 'مين بارك؟', 'خطوة 1: هدى', 'التسليم: يوم 5', 'عمود واحد جديد'], cream: ['قهوة', 'قوة', 'شاي', 'إزيك', 'إزيك؟', 'عامل إيه؟', 'شكرًا', 'الحروف قريبة، والمعنى بعيد', 'المعنى قريب، والحروف بعيدة', 'بتبص وراها بس', 'كل لوح = كشكول نظرة', 'أنا سامي', 'اسمي إيه؟', 'التسليم إمتى؟', 'رسالة 1', 'رسالة 2', 'رسالة 3', 'رسالة 4'], ice: ['مكان فاضي'] };

let S = null;

/* ---------- الرسم المشترك ---------- */
function begin() { for (const m of Object.values(S.cards)) m.visible = false; S.dots.length = S.segs.length = S.dial.length = S.wall.length = 0; S.leg = ''; S.mapAt = null; S.busy = 0; S.level = -1; S.note = ''; S.gb = 0; S.hot = -1; S.pick = -1; S.fold = 0; S.pull = 0; }
function put(key, p, k = 1) { const m = S.cards[key]; if (!m) throw new Error('no card ' + key); if (k <= 0.01) return; m.visible = true; const o = S.P[m.userData.part].c; m.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); m.scale.setScalar(k); }
const tag = (text, p, k = 1) => put('t:' + text, p, k), dot = (p, color = ORANGE, q = 0.3) => S.dots.push([p, color, q]);
const pop = (u, t) => sm(u, t, 0.25) * (u < t + 0.5 ? 1 + 0.12 * Math.sin(Math.min(1, (u - t) / 0.5) * Math.PI) : 1);
// خيط بين نقطتين: ارتفاع h، ميل حوالين خط الكلام، سمك w، واللي اتمد منه k
function thread(a, b, h, w, color, k = 1, tilt = 0, n = 14) {
  const at = t => { const p = mix3(a, b, t), e = 4 * t * (1 - t) * h; return [p[0], p[1] + e * Math.cos(tilt), p[2] + e * Math.sin(tilt)]; };
  for (let i = 0; i < n; i++) if (i / n < k) S.segs.push([at(i / n), at(Math.min(k, (i + 1) / n)), w, color]);
  return at;
}
const pulse = (at, u, color, q = 0.3) => { for (let i = 0; i < 2; i++) dot(at((u * 0.55 + i / 2) % 1), color, q); };
const slot = (name, i, y = 0) => { const q = S.rows[name][i]; return [q.x, y + TH * q.k / 2 + 0.1, RZ]; };
// جملة: كل كارت بيوصل في وقته. الرد بيطلع من الموديل ويقعد في آخر الجملة
function row(name, u, o = {}) {
  const y = o.y || 0; S.rows[name].forEach((q, i) => {
    const t = o.t ? o.t(i) : i * 0.2, k = sm(u, t, 0.35); if (u < t - 0.45 || o.skip?.includes(i)) return;
    const mine = q.tone === 'cream' || q.tone === 'orange'; if (!mine && u < t) { S.busy = 1; if (!o.quiet) dot(mix3([TX + 4, 7, 4], [q.x, y, RZ], (u - t + 0.45) / 0.45), TONES[q.tone], 0.4); }
    const from = o.from ? o.from(i) : [q.x, y + (mine ? 0 : 1), RZ + (mine ? 5 : 1)]; put(q.key, mix3(from, [q.x, y, RZ], k), q.k * k * (o.k ? o.k(i) : 1));
    if (S.has('dials') && k > 0.5) S.dial.push([q.x, y - TH * q.k / 2 - 0.95, RZ, i * 0.62]);
  });
}
// الملاحظات: أعمدة. layers = خانة لكل طبقة، heads = لوح لكل Head
function cells(list, cols, color, o = {}) { for (const [x, w, k = 1, y = 0, z = 0, col] of cols) for (let l = 0; l < LAYERS; l++) { const f = o.fill ? o.fill(l) : 1; if (k * f > 0.01) list.push([x, layerY(l) + y, z, w * 0.9, PITCH * 0.66, (o.d || 2) * k * f, col || (o.hot === l ? ORANGE : color), (o.lum ? o.lum(l) : 0.55) * (l % 2 ? 1 : 0.72)]); } }
function sheets(cols, keep, open) { // open 1: كل Head لوحده، 0: كل 4 مع بعض
  for (const [x, k, z = 0, col] of cols) for (let h = 0; h < 32; h++) { const lead = h % 4 === 0, q = lead ? 1 : open; if (q * k < 0.02) continue; const zi = mix((Math.floor(h / 4) - 3.5) * 0.25, (h - 15.5) * 0.25, open) + z; S.wall.push([x, Y0 + H * k / 2, zi, CW * 0.9, H * k, 0.17 * q, col || (Math.floor(h / 4) % 2 ? ICE : CREAM), lead ? 0.5 : 0.36]); }
}
const blocks = (n, o = {}) => { for (let i = 0; i < n; i++) { const x = o.x ? o.x(i) : colX(i); if (x < 19) put('b' + (i + (o.id || 0)) % 20, [x, 0, RZ], (o.k ? o.k(i, x) : 1)); } };
const look = (ctx, n) => { const p = ctx.parts[n].pivot.position; return [p.x, p.y, p.z]; };
const inside = p => p[0] > WIN.x0 && p[0] < WIN.x1 + 0.6 && p[1] > WIN.y0 - 0.5 && p[1] < WIN.y1 + 1 && p[2] > WIN.z0 && p[2] < WIN.z1 + 2;
const says = (text, u, t) => { if (u > t - 0.8 && u < t) S.busy = 1; tag(text, BUB, pop(u, t) * 1.05); };
// الخريطة: كل كلمة في مكانها. o: المركز، q: التصغير
function place(list, k, skip = [], o = MC, q = 1) { S.mapAt = [o, q]; Object.entries(list).forEach(([w, p], i) => { if (!skip.includes(w)) put('m:' + w, mix3([DICT[0], DICT[1], 2], p.map((v, j) => o[j] + (v - MC[j]) * q), k(i)), q * Math.min(1, k(i) * 3)); }); }
function memory(u, read, list) { // الملخص الثابت: كل كلمة جديدة بتصغر اللي قبلها
  const n = Math.floor(read); for (let i = 0; i <= n && i < list.length; i++) { const age = Math.max(0, read - i - 0.5), k = Math.pow(0.76, age); if (k > 0.1) put('s:' + list[i], [STATE[0], STATE[1] - 3 + 8 * (1 - Math.pow(0.76, age)), STATE[2] + 2.2], k * 0.95); }
}

/* ---------- كل تشغيل: دالة في الوقت u ---------- */
const mine = n => S.rows[n].filter(q => q.tone === 'cream').length, full = (n = COLS) => Array.from({ length: n }, (_, i) => i);
const FX = {
  hi(u) { row('hi', u, { t: i => i < 3 ? 0.2 + i * 0.7 : 1.5 + i * 0.4 }); NUMS.hi.forEach((n, i) => { const t = i < 3 ? 0.55 + i * 0.7 : 1.9 + i * 0.4, q = S.rows.hi[i]; put('n:' + n, [q.x, -2.2, RZ], sm(u, t, 0.2)); }); const i = Math.floor((u - 0.3) / 0.7); if (u > 0.3 && i < 3) put('hd', [DICT[0], DICT[1] + 2.9 - i * WH, DICT[2] + 0.75]); memory(u, Math.min(2.4, u / 0.7 - 0.4), ['إزيك', 'عامل', 'إيه؟']); },
  ready(u) { for (const [q, t0, i] of [['إزيك؟', 0.2, 0], ['شكرًا', 4.2, 1]]) { const v = u - t0; if (v < 0 || v > 3.9) continue; const f = sm(v, 0.5, 0.6), e = 1 - sm(v, 3.5, 0.3); tag(q, mix3([12, 0, RZ], [BOOK[0] + 5.5, bookY(i), 2.4], f), pop(v, 0) * (1 - sm(v, 0.95, 0.15))); if (v > 1) put('bk', [BOOK[0], bookY(i), 1], e); const g1 = sm(v, 1.4, 0.7); if (g1 > 0) tag(REPLIES[i][1], mix3([BOOK[0] - 5, bookY(i), 1.6], [-10, 0, RZ], g1), g1 * e); } },
  letters(u) {
    if (u < 3.6) { const e = 1 - sm(u, 3.2, 0.3); tag('عامل إيه؟', [12, 0, RZ], pop(u, 0.1) * e); if (u > 0.4 && u < 1.2) put('bk', [BOOK[0], bookY(Math.min(2, Math.floor((u - 0.4) / 0.27))), 1]); if (u > 1.2) tag('مش في الدفتر', [-9, 0, RZ], pop(u, 1.2) * e); return; }
    const v = u - 3.6, a = [0, 0, RZ], l = [12.5, 0, RZ], r1 = [-12.5, 0, RZ]; tag('قهوة', a, pop(v, 0) * 1.1); tag('قوة', l, pop(v, 0.3) * 1.1); thread([0, 1.2, RZ], [12.5, 1.2, RZ], 1.2, 0.13, RED, sm(v, 0.6, 0.5)); tag('الحروف قريبة، والمعنى بعيد', [8.2, 4, RZ], sm(v, 1, 0.3) * 0.72); tag('شاي', r1, pop(v, 2.4) * 1.1); thread([0, 1.2, RZ], [-12.5, 1.2, RZ], 1.2, 0.13, GREEN, sm(v, 2.7, 0.5)); tag('المعنى قريب، والحروف بعيدة', [-8.2, 4, RZ], sm(v, 3.1, 0.3) * 0.72);
  },
  nums(u) { if (u < 2) { const go = sm(u, 0.4, 0.5), back = sm(u, 0.95, 0.5), hit = [TX + 5.5, 6.5, 4], k = go * (1 - back); tag('إزيك', mix3([6, 0, RZ], hit, k), pop(u, 0) * (1 - sm(u, 1.75, 0.2))); if (u > 0.9) tag('حروف؟ لأ', [TX + 2, 2.6, 7], pop(u, 0.9) * (1 - sm(u, 1.75, 0.2))); } else { this.hi(u - 2); if (S.busy) tag('يضرب ويجمع', [TX, 2.6, 7], 0.95); } },
  gap(u) { const X = { قهوة: [13, '45', 0.1], قوة: [5.5, '46', 0.4], شاي: [-14, '900', 0.7] }; S.segs.push([[16, -3.6, RZ], [mix(16, -17, sm(u, 0, 0.6)), -3.6, RZ], 0.1, ICE]); for (const [w, [x, n, t]] of Object.entries(X)) { tag(w, [x, 0, RZ], pop(u, t) * 1.1); put('n:' + n, [x, -2.3, RZ], sm(u, t + 0.15, 0.2)); if (u > t) dot([x, -3.6, RZ], ICE, 0.4); } thread([13, 1.3, RZ], [5.5, 1.3, RZ], 1.3, 0.2, RED, sm(u, 1, 0.4)); tag('جيران في الرقم', [9.3, 4.4, RZ], pop(u, 1.3)); if (u > 2.4) thread([13, 1.3, RZ], [-14, 1.3, RZ], 6, 0.06, GREEN, sm(u, 2.4, 0.9)); },
  near(u, ctx) {
    const home = MAP['قهوة'], part = ctx.parts.word, f = part.moved || part.held ? 1 : sm(u, 1.2, 0.8), o = mix3([DICT[0] - home[0], DICT[1] - home[1], 1], [0, 0, 0], f); S.P.word.o.children.forEach(m => m.position.set(...o)); const p = look(ctx, 'word').map((v, i) => v + o[i]); place(MAP, i => sm(u, 0.2 + i * 0.1, 0.8), ['قهوة']);
    if (u > 2) { const L = Object.entries(MAP).filter(([w]) => w !== 'قهوة').map(([w, q]) => [w, q, Math.hypot(...q.map((v, i) => v - p[i]))]).sort((x, y) => x[2] - y[2]), k = sm(u, 2, 0.6); L.forEach(([, q, d], i) => thread(p, q, 0, i ? Math.min(0.12, 0.55 / d) : 0.24, i ? ICE : GREEN, k, 0, 2)); dot(L[0][1], GREEN, 0.45); S.note = 'أقرب معنى: ' + L[0][0]; }
  },
  odd(u) { const q = S.rows.odd, f = sm(u, 1, 0.7); for (const i of [0, 1]) { put(q[i].key, [q[i].x, 0, RZ], q[i].k * sm(u, i * 0.25, 0.2)); put('n:' + ['305', '118'][i], [q[i].x, -2.2, RZ], sm(u, 0.2 + i * 0.25, 0.2)); } put(q[2].key, [q[2].x, -5.6 * f, RZ + 2 * f], q[2].k * sm(u, 0.5, 0.3)); if (u > 1.2) tag('مالوش رقم', [q[2].x, 0, RZ], pop(u, 1.2) * 0.72); memory(u, Math.min(1.4, u * 3 - 0.5), ['زرت', 'أهلي']); },
  bits(u) {
    const k = sm(u, 1.1, 0.5), B = S.rows.bits; place(MAP, () => 1); if (k < 1) S.rows.whole2.forEach((q, i) => put(q.key, [q.x, 0, RZ], q.k * sm(u, 0.1 + i * 0.25, 0.3) * (1 - k))); if (k > 0) row('bits', u, { t: () => 1.1, from: i => { const w = S.rows.whole2[Math.min(2, i)]; return [w.x, 0, RZ]; } });
    NUMS.bits.forEach((n, i) => { const t = 1.8 + i * 0.35; put('n:' + n, [B[i].x, -2.2, RZ], sm(u, t, 0.2)); if (u > t - 0.1 && u < t + 0.25) put('hb', [DICT[0], DICT[1] + 2.6 - i * 1.6, DICT[2] + 0.75]); });
    ['و', 'بيوت', 'هم'].forEach((w, j) => { const f = sm(u, 4.2 + j * 0.9, 0.9); if (f > 0) { put('m:' + w, mix3([B[j + 2].x, 0, RZ], MAP2[w], f), 1); dot(MAP2[w], ORANGE, 0.35 * f); } }); if (u > 6) { const e = sm(u, 6, 0.5), h = MAP2['بيوت']; S.segs.push([h, mix3(h, MAP['بيت'], e), 0.2, GREEN]); }
  },
  forget(u) { const a = 1 - sm(u, 0.4, 0.4); if (a > 0) S.rows.me.forEach(q => put(q.key, [q.x, 6 * (1 - a), RZ], a)); if (u > 0.6) row('ask', u, { t: i => [0.7, 0.85, 1.35, 1.6][i], quiet: true }); if (u > 0.9) memory(u, Math.min(1.4, (u - 0.8) * 3), ['اسمي', 'إيه؟']); },
  resend(u) {
    const L = ['أنا سامي', 'أهلًا يا سامي', 'اسمي إيه؟'], of = i => i < 2 ? 0 : i < 5 ? 1 : 2, T = i => i < 7 ? 1.6 + i * 0.35 : 5; L.forEach((t, i) => put('h:' + t, [HIST[0], HIST[1] + 1 - i * 2.3, HIST[2] + 0.8], sm(u, 0.2 + i * 0.35, 0.3)));
    row('all', u, { t: T, from: i => i < 7 ? [HIST[0] - 3, HIST[1] + 1 - of(i) * 2.3, HIST[2] + 2] : [S.rows.all[i].x, 1, RZ + 1] }); if (u > 2) memory(u, Math.min(6.4, (u - 1.9) / 0.35), 'أنا سامي أهلًا يا سامي اسمي إيه؟'.split(' '));
  },
  fade(u) { const w = LONG.split(' '), rd = Math.min(9.4, u * 7.5); row('long', u, { t: i => i < 10 ? i * 0.05 : 1.5 + (i - 10) * 0.2, quiet: true }); memory(u, rd, w); if (rd < 9.3) dot(mix3(slot('long', Math.floor(rd)), [STATE[0], STATE[1], 5], rd % 1), CREAM, 0.35); },
  attend(u, ctx) {
    row('longOk', u, { t: i => i < 10 ? i * 0.08 : 3.4, skip: [1] }); const nm = look(ctx, 'name'), me = slot('longOk', 9), W = [0.06, 0.3, 0.05, 0.05, 0.06, 0.07, 0.04, 0.05, 0.18];
    W.forEach((w, i) => { const to = i === 1 ? [nm[0], nm[1] + 1.1, nm[2]] : slot('longOk', i), hot = i === 1, at = thread(me, to, 3 + (9 - i) * 0.85, w, hot ? ORANGE : ICE, sm(u, 1 + (8 - i) * 0.12, 0.8)); if (hot && u > 3) pulse(at, u, CREAM, 0.42); });
  },
  twin(u) { const B = [-9, 0, RZ]; for (const [n, y] of [['dogA', 9], ['dogB', 0]]) { row(n, u, { y, t: i => i * 0.12 }); S.rows[n].forEach((q, i) => { const w = { الكلب: 0.3, عض: 0.14, الراجل: 0.21 }[q.text]; thread(slot(n, i, y), [B[0], y, RZ], 2.4, w, ICE, sm(u, 0.5, 0.6)); }); dot([B[0], y, RZ], RED, 0.9 * sm(u, 0.9, 0.3)); } S.segs.push([[B[0], 1, RZ], [B[0], 8, RZ], 0.12 * sm(u, 1, 0.3), RED]); tag('نفس الحاجة عنده', [B[0] - 0.5, 4.5, RZ + 1.5], pop(u, 1.1)); },
  order(u) { const B = [-9, 0, RZ]; for (const [n, y, t] of [['dogA', 9, 'الكلب اللي عض'], ['dogB', 0, 'الراجل اللي عض']]) { row(n, u, { y, t: i => i * 0.3 }); S.rows[n].forEach((q, i) => { const at = thread(slot(n, i, y), [B[0], y, RZ], 2.4, [0.32, 0.14, 0.14][i], [ORANGE, ICE, ICE][i], sm(u, 1.6, 0.8)); if (!i && u > 2.4) pulse(at, u, CREAM); }); tag(t, [B[0] - 6, y, RZ + 0.5], pop(u, 2.6)); } },
  mixed(u) { row('son', u, { t: i => i * 0.08 }); const me = slot('son', 4); [[0, 0.24], [1, 0.12], [2, 0.24]].forEach(([i, w]) => thread(me, slot('son', i), 4 + (4 - i) * 1.3, w, RED, sm(u, 0.6, 0.6))); tag('سامي؟ ولا أحمد؟', [me[0], 4.6, RZ + 1], pop(u, 1.2)); },
  heads(u) {
    row('son', u, { t: i => i * 0.1 }); const me = slot('son', 4); for (let h = 0; h < 32; h++) { const tilt = mix(-1.35, 1.35, h / 31), k = sm(u, 0.7 + h * 0.04, 0.6); if (h === 9) { const at = thread(me, slot('son', 0), 10.5, 0.24, ORANGE, k, tilt); if (u > 2.4) pulse(at, u, CREAM); if (u > 2.6) tag('مين بارك؟', at(0.5).map((v, i) => v + [0, 1.4, 0][i]), pop(u, 2.6)); } else if (h === 23) { const at = thread(me, slot('son', 2), 7.6, 0.24, GREEN, k, tilt); if (u > 2.4) pulse(at, u, CREAM); if (u > 3.4) tag('ابن مين؟', at(0.5).map((v, i) => v + [0, 1.3, 1][i]), pop(u, 3.4)); } else { const a = 1 + (h * 7) % 5, b = (h * 3) % a; thread(slot('son', a), slot('son', b), 3 + (a - b) * 1.7, 0.045, ICE, k, tilt, 10); } }
  },
  onehop(u) { row('mona', u, { t: i => i < 9 ? i * 0.05 : 1.5, quiet: true }); const at = thread(slot('mona', 8), slot('mona', 2), 9, 0.26, ORANGE, sm(u, 0.5, 0.7)); if (u > 1.2) dot(at(1), RED, 0.6); tag('وقف هنا', [S.rows.mona[2].x, 4.2, RZ + 1.5], pop(u, 1.1)); },
  tower(u) {
    row('monaOk', u, { t: i => i < 9 ? i * 0.08 : 6.4 }); S.level = u < 1.2 ? -1 : (u - 1.2) / 4.6 * 33; if (u < 6.2 && u > 1.2) S.busy = 1; const q = i => slot('monaOk', i), y1 = layerY(8), y2 = layerY(22), up = (p, y) => [p[0], y, p[2]], me = q(8);
    const k0 = Math.min(1, Math.max(0, S.level / 32)); S.segs.push([me, up(me, mix(me[1], Y0 + H, k0)), 0.12, CREAM]); dot(up(me, mix(me[1], Y0 + H, k0)), CREAM, 0.5);
    if (S.level > 8) { const k = sm(S.level, 8, 5), at = thread(up(me, y1), up(q(2), y1), 2, 0.26, ORANGE, k); S.segs.push([q(2), up(q(2), y1), 0.08, ORANGE]); tag('خطوة 1: هدى', [at(0.5)[0], y1 + 3.4, RZ + 0.5], sm(k, 0.7, 0.3)); if (k === 1) pulse(at, u, CREAM); }
    if (S.level > 22) { const k = sm(S.level, 22, 5), at = thread(up(me, y2), up(q(4), y2), 2, 0.26, GREEN, k); S.segs.push([q(4), up(q(4), y2), 0.08, GREEN]); tag('خطوة 2: دكتورة', [at(0.5)[0], y2 + 3.4, RZ + 0.5], sm(k, 0.7, 0.3)); if (k === 1) pulse(at, u, CREAM); }
  },
  write(u) { words(u, 6, 99, i => i * 0.12); for (let i = 0; i < 6; i++) { const t = 1 + i * 0.85; note(i, sm(u, t, 0.45), sm(u, t + 0.35, 0.45)); if (u > t - 0.1 && u < t + 0.7) { S.busy = 1; dot([nx(i), 1.2 + (u - t + 0.1) * 5, RZ + 0.4], ORANGE, 0.35); } } },
  query(u, ctx) {
    const f = i => [nx(i) - ASK[0], 0, 0], T = [[0, [nx(5) - ASK[0], -9.5, 0]], [0.9, f(5)], [1.5, f(4)], [2.1, f(2)], [2.7, f(1)], [3.3, f(0)], [4.3, [0, 0, 0]]]; let o = [0, 0, 0]; for (let i = 0; i < T.length - 1; i++) if (u < T[i + 1][0]) { o = mix3(T[i][1], T[i + 1][1], sm(u, T[i][0], T[i + 1][0] - T[i][0])); break; }
    const part = ctx.parts.ask; if (part.moved || part.held) o = [0, 0, 0]; S.P.ask.o.children.forEach(m => m.position.set(...o)); const w = look(ctx, 'ask'), p = w.map((v, i) => v + o[i]);
    let at = -1; for (let i = 0; i < 6; i++) if (Math.abs(p[0] - nx(i)) < 2.1 && p[1] > 2.5 && p[1] < 15 && Math.abs(p[2] - RZ) < 7) at = i; const on = at === HIT && (u > 3.9 || part.moved); S.hit += ((on ? 1 : 0) - S.hit) * (1 - Math.exp(-ctx.dt * 3)); words(9, 6);
    for (let i = 0; i < 6; i++) note(i, 1, 1, i === at && u > 0.9 && i < 5 ? (i === HIT ? 'green' : 'red') : 'ice', on && i === HIT ? 'green' : 'cream'); if (at >= 0 && at < 5 && u > 0.9) { thread([p[0], p[1] - 1.1, p[2]], [nx(at), VY + 1, RZ], 0.3, at === HIT ? 0.22 : 0.07, at === HIT ? GREEN : RED, 1, 0, 6); tag(at === HIT ? 'أيوه، مكان' : 'لأ', [nx(at), 14.9, RZ + 1.5], 0.95); }
    if (S.hit > 0.03) { const k = sm(S.hit, 0.05, 0.85); if (k < 0.97) dot(mix3([nx(HIT), VY, RZ + 1], [nx(6), 0, RZ], k).map((v, i) => i === 1 ? v + Math.sin(k * Math.PI) * 3 : v), GREEN, 0.6); put('q:6:green', [nx(6), 0, RZ], sm(S.hit, 0.8, 0.15)); }
  },
  erase(u) {
    const j = u < 0.9 ? 0 : u < 3 ? 1 : 2, v = u - [0, 0.9, 3][j], n = 6 + j; words(9, n, 6); put(`q:${n}:green`, [nx(n), 0, RZ], j ? sm(v, 1.3, 0.25) : 1);
    if (!j) { const f = sm(v, 0.35, 0.5); for (let i = 0; i < 6; i++) note(i, 1 - f, 1 - f, 'ice', 'cream', f * 5); } else { const f = j === 1 ? sm(v, 1.65, 0.4) : 0; for (let i = 0; i < n; i++) { const k = sm(v, 0.05 + i * 0.1, 0.2); note(i, k * (1 - f), k * (1 - f), 'red', 'red', f * 5); } S.busy = v < 1.2 ? 1 : 0; }
    if ((!j && v > 0.5) || (j === 1 && v > 1.75)) tag('اتمسحت', [nx(3), 11.6, RZ + 1.5], 1); S.note = ['اتكتب: 6', 'اتكتب: 6 + 7 = 13', 'اتكتب: 6 + 7 + 8 = 21'][j];
  },
  same(u) {
    words(9, 7, 6); const f = sm(u, 0.5, 1); for (let i = 0; i < 6; i++) { note(i, 1, 1); if (f < 1) note(i, 1, 1, 'red', 'red', (1 - f) * 9 + 0.01, 1); else if (u < 2.6) note(i, 1, 1, 'green', 'green', 0, 0.3); } if (u > 1.5) tag('نفس الكروت بالظبط', [nx(2.5), 11.6, RZ + 1.5], pop(u, 1.5) * (u < 3.2 ? 1 : 1 - sm(u, 3.2, 0.3)));
    if (u > 3.4) { const i = 1 + Math.floor((u - 3.4) / 1.1) % 5, k = sm((u - 3.4) % 1.1, 0, 0.45); for (let q = 0; q < i; q++) { const at = thread([nx(i), 1.2, RZ + 0.3], [nx(q), 1.2, RZ + 0.3], 1.4 + (i - q) * 0.25, 0.1, ORANGE, k, 0.9); if (k === 1) dot(at(1), ORANGE, 0.3); } put(`q:${i}:orange`, [nx(i), 0, RZ + 0.1]); tag('بتبص وراها بس', [nx(2.5), 11.6, RZ + 1.5], sm(u, 3.5, 0.3)); }
  },
  keep(u) { const j = u < 3 ? 0 : u < 5.2 ? 1 : 2, n = 6 + j, v = u - [0, 3, 5.2][j]; words(9, n, 6); for (let i = 0; i < n; i++) { const fresh = i > 5, k = i < 6 ? sm(u, 0.2 + i * 0.25, 0.3) : i === n - 1 ? sm(v, 0.2, 0.5) : 1; note(i, k, k, fresh && i === n - 1 ? 'orange' : 'ice', fresh && i === n - 1 ? 'orange' : 'cream'); } put(`q:${n}:green`, [nx(n), 0, RZ], sm(v, j ? 1.1 : 2.2, 0.3)); S.busy = v < (j ? 0.8 : 1.8) ? 1 : 0; S.note = ['اتكتب: 6', 'اتكتب: 6 + 1 = 7', 'اتكتب: 6 + 1 + 1 = 8'][j]; },
  stack(u) {
    const f = sm(u, 0.5, 1.3), r = sm(u, 1.9, 2.2) * 32, y = layerY(MYL); words(9, 8, 6); if (f < 1) for (let i = 0; i < 8; i++) { const e = 1 - f; put(`k:${i}:ice`, [nx(i), mix(KY, y, f), mix(RZ, 0, f)], Math.max(0.12, e)); put(`v:${i}:cream`, [nx(i), mix(VY, y, f), mix(RZ, 0, f)], Math.max(0.12, e)); }
    const hc = u > 5 ? Math.floor((u - 5) / 0.45) : -1, col = hc >= 0 && hc < 8 ? 3 : -1, line = hc >= 8 ? MYL : -1; if (f > 0.75) for (let i = 0; i < 8; i++) cells(S.wall, [[nx(i), 4.1, 1, 0, 0, i === col ? ORANGE : 0]], ICE, { fill: l => (Math.abs(l - MYL) <= r ? 1 : 0) * sm(f, 0.75, 0.25), lum: l => i === col || l === line ? 1 : 0.5, hot: line }); if (col >= 0) put('q:3:orange', [nx(3), 0, RZ + 0.1]); if (r > 20) S.leg = 'col1 row';
  },
  scale(u) {
    const f = sm(u, 0.9, 1.3), n = 14; for (let i = 0; i < 8; i++) if (f < 1) put(`q:${i}:cream`, [mix(nx(i), colX(0), f), 0, RZ], 1 - 0.85 * f); for (let i = 0; i < n; i++) { const x = i < 8 ? nx(i) : mix(-30, nx(i), 0.6); if (f < 1 || !i) cells(S.wall, [[mix(x, colX(0), f), mix(4.1, CW, f), i < 8 ? 1 : sm(u, 0.5, 0.3)]], f === 1 ? ORANGE : ICE, { lum: () => 0.55 + 0.35 * (f === 1) }); }
    const m = 1 + Math.floor(Math.max(0, u - 3.6) / 0.35), c = Math.min(8, m); if (f === 1) { blocks(c); tag('8 آلاف Token', [colX(0) - 2, 2.9, RZ + 1.5], pop(u, 2.2)); for (let i = 1; i < c; i++) cells(S.wall, [[colX(i), CW]], ICE, { lum: () => 0.5 }); } S.leg = f < 0.5 ? 'col1 row' : 'col8 row';
  },
  thick(u) { S.leg = 'col8'; tag('كل لوح = كشكول نظرة', [3, 2.6, 7], sm(u, 1.2, 0.3) * 0.95); const n = sm(u, 0.1, 1.6) * COLS; blocks(COLS, { k: i => sm(n, i, 1) }); sheets(full().map(i => [colX(i), sm(n, i, 1)]), 1, 1); S.gb = n * GB_COL * 4; },
  share(u) { S.leg = 'col8'; tag('كل لوح = كشكول نظرة', [3, 2.6, 7], 0.95); const o = 1 - sm(u, 1.4, 2); blocks(COLS); sheets(full().map(i => [colX(i), 1]), 1, o); S.gb = 15.62 * (1 + 3 * o); },
  grow(u) {
    if (u < 3) S.leg = 'col8';
    const n = mix(2, 16, sm(u, 0.2, 1.4)), f = sm(u, 3, 1.8), back = f; blocks(COLS, { k: i => sm(n, i, 1) }); S.gb = n * GB_COL;
    sheets(full().map(i => { const at = [TX + TW + 1 - 3 + (3 - i % 4) * CW, (1.5 - Math.floor(i / 4)) * 2]; return [mix(colX(i), at[0], back), sm(n, i, 1), mix(0, at[1], back) + Math.sin(f * Math.PI) * 5]; }), 1, 0); if (u > 1.7 && f < 0.5) tag('الذاكرة اتملت', [2, 14, RZ], pop(u, 1.7) * 1.3); if (f === 1) tag('قد الموديل', [TX + 9 , Y0 + H / 2, 6.5], pop(u, 4.8));
  },
  frame(u) { S.leg = 'col8'; slide(u, 1.5, COLS + 1); S.gb = 15.62; },
  gone(u) { S.leg = 'col8'; const s = slide(u, 1.4, COLS + 1, 1), x = colX(0) + s * CW, f = sm(u, 1.1, 0.5); tag('أنا سامي', [x + 2.4 * f, 2.4 - 7 * f, RZ + 1.5], 0.85 * (1 - 0.35 * f)); tag('اسمي إيه؟', [colX(14) + 0.6, 2.4, RZ + 1.5], sm(u, 0.7, 0.3) * 0.85); says('مش عارف', u, 1.6); },
  digest(u) {
    S.leg = 'col8';
    const k = sm(u, 1, 1.6), w = i => i < 4 ? mix(colX(i), colX(0) - 0.9, k) : colX(i) + 2 * CW * sm(u, 2.8, 0.8); blocks(COLS, { x: w, k: i => i < 4 ? 1 - k : 1 }); sheets(full().map(i => [w(i), i < 4 ? (i < 2 ? 1 - 0 * k : 1 - k) : 1, 0, i < 2 && k > 0.5 ? ORANGE : 0]), 1, 0);
    if (k < 1) tag('أنا سامي', [mix(colX(0), colX(0) - 1, k), 2.4, RZ + 1.5], 0.85 * (1 - k)); S.pull = k; if (u > 3.8) { const e = sm(u, 3.8, 0.4); tag('اسمي إيه؟', [colX(14) + 1.5, 2.4, RZ + 1.5], e * 0.85); } says('سامي', u, 5.2); S.gb = GB_COL * (16 - 2 * k);
  },
  middle(u, ctx) {
    const p = look(ctx, 'info'), at = [0, 9, 19].reduce((a, b) => Math.abs(docX(b) - p[0]) < Math.abs(docX(a) - p[0]) ? b : a); S.hot = at; S.rise = sm(u, 0.4, 0.9); for (let i = 0; i < 20; i++) put('d' + i, [docX(i), 0, RZ], sm(u, i * 0.02, 0.2) * 0.95); S.gb = 0;
    if (at === 9) says('رد غلط', u, 1.5); thread([TX + 4, 8, 4], [p[0], p[1] + 1.2, p[2]], 2, at === 9 ? 0.05 : 0.2, at === 9 ? RED : ORANGE, sm(u, 0.9, 0.6));
  },
  fetch(u) {
    S.leg = 'col8';
    S.pull = 1; const k = sm(u, 2.2, 1.4), K = 5, w = i => i < 2 ? colX(i) : colX(i); S.pick = u > 1.2 ? 9 : -1; tag('التسليم إمتى؟', [colX(3), 2.4, RZ + 1.5], sm(u, 0.4, 0.3) * 0.8); blocks(K, { k: i => i < 2 ? 0 : i === 2 || i === 3 ? 1 : k }); sheets([0, 1, 2, 3, 4].map(i => [w(i), i < 4 ? 1 : k, 0, i < 2 ? ORANGE : i === 4 ? GREEN : 0]), 1, 0);
    if (u > 1.2 && u < 2.3) thread([colX(3), 3.6, RZ + 1], S.file(9), 6, 0.12, ORANGE, sm(u, 1.2, 0.8)); if (u > 2) tag('التسليم: يوم 5', mix3(S.file(9), [colX(4), 11, 3], k), 0.9); says('التسليم يوم 5', u, 5); if (u > 4) tag('مكان فاضي', [-8, 12, 0], sm(u, 4, 0.4)); S.gb = GB_COL * (4 + k);
  },
  rebuild(u) { S.leg = 'col8 row'; S.pull = 1; const j = u < 0.4 ? 0 : 1, fall = u < 0.8 ? 1 - sm(u, 0.4, 0.4) : sm(u, 0.9, 1.4), red = u > 0.8, n = j ? 7 : 6; blocks(n, { k: i => i < 2 ? 0 : 1 }); cells(S.wall, full(n).map(i => [colX(i), CW]), red ? RED : ICE, { fill: l => l < fall * 32 ? 1 : 0, lum: () => red ? 0.8 : 0.5 }); S.busy = red ? 1 : 0; S.level = red ? fall * 32 : -1; tag(j ? 'رسالة 2' : 'رسالة 1', [colX(n - 1) - 0.5, 2.5, RZ + 1.5], 0.85); if (red) tag('بيبني من الأول', [-5, 14, 3], pop(u, 1.1) * 1.15); S.note = red ? `اتحسب تاني: ${n} أعمدة` : 'رسالة 1'; },
  stay(u) { S.leg = 'col8 row'; S.pull = 1; const j = Math.min(3, Math.floor(u / 2.4)), v = u - j * 2.4, n = 6 + j; blocks(n, { k: i => i < 2 ? 0 : 1 }); cells(S.wall, full(n - (j ? 1 : 0)).map(i => [colX(i), CW]), ICE, { lum: () => 0.45 }); S.keepN = n - (j ? 1 : 0); if (j) { const f = sm(v, 0.5, 1.2); cells(S.wall, [[colX(n - 1), CW]], ORANGE, { fill: l => l < f * 32 ? 1 : 0, lum: () => 0.9 }); S.level = f < 1 ? f * 32 : -1; S.busy = f < 1 ? 1 : 0; } tag('رسالة ' + (j + 1), [colX(n - 1) - 0.5, 2.5, RZ + 1.5], 0.85); S.note = j ? 'اتحسب: عمود واحد جديد' : 'رسالة 1'; },
  whole(u, ctx) {
    place({ ...MAP, ...MAP2 }, () => 1, [], [6, 35, 0], 0.5);
    S.leg = 'col8';
    S.pull = 1; const p = look(ctx, 'name'), on = inside(p); S.pick = 9; S.keepN = 5; blocks(8, { k: i => i < 2 ? 0 : 1 }); cells(S.wall, full(8).map(i => [colX(i), CW, 1, 0, 0, i < 2 ? (on ? ORANGE : '#37506a') : i === 5 ? GREEN : ICE]), ICE, { lum: () => 0.55 }); S.busy = u % 4 < 1.4 ? 1 : 0; S.level = u % 4 < 1.4 ? (u % 4) / 1.4 * 33 : -1;
    tag('اسمي إيه؟', [colX(8) - 0.2, 2.4, RZ + 1.5], sm(u, 0.3, 0.3) * 0.8); tag('التسليم: يوم 5', [colX(5), 11, 3], 0.85); [['أنا سامي', 0], ['أهلًا يا سامي', 1], ['اسمي إيه؟', 2]].forEach(([t, i]) => put('h:' + t, [HIST[0], HIST[1] + 1 - i * 2.3, HIST[2] + 0.8])); const at = thread([TX + 4, 10, 4], [p[0], p[1] + 1.1, p[2]], on ? 5 : 2, on ? 0.24 : 0.05, on ? ORANGE : RED, sm(u, 0.7, 0.7)); if (on && u > 1.4) pulse(at, u, CREAM, 0.4);
    tag(on ? 'سامي' : 'مش عارف', [BUB[0], BUB[1] + 1.4, BUB[2]], pop(u, 1.2) * 1.15); if (u > 2) { tag('التسليم إمتى؟', [colX(13), 2.4, RZ + 1.5], 0.8); tag('التسليم يوم 5', [BUB[0], BUB[1] - 1.7, BUB[2]], pop(u, 3) * 0.95); }
  },
};
// كلمات الجملة القريبة، وكارتين كل كلمة
function words(u, n, green = 99, t = () => 0) { for (let i = 0; i < n; i++) put(`q:${i}:${i >= green ? 'green' : 'cream'}`, [nx(i), 0, RZ], sm(u, t(i), 0.3)); }
function note(i, k, v, kt = 'ice', vt = 'cream', dy = 0, dz = 0) { put('hk', [22.6, KY, RZ]); put('hv', [22.6, VY, RZ]); put(`k:${i}:${kt}`, [nx(i), mix(1, KY, k) + dy, RZ + dz], k); put(`v:${i}:${vt}`, [nx(i), mix(1, VY, v) + dy, RZ + dz], v); }
// الشباك مليان: كل خانة جديدة بتزق أقدم خانة بره
function slide(u, T, n, max = 99) { const a = Math.min(max, u / T), i0 = Math.floor(a), s = i0 + sm(a - i0, 0.25, 0.6); const x = i => colX(i) + (s - i0) * CW, out = i => { const d = (x(i) - colX(0)) / CW; return d > 0 ? 1 - Math.min(1, d) : Math.min(1, (x(i) - colX(COLS)) / CW + 0.001); }; if (max < 99 && i0 >= max) { blocks(COLS, { id: 1 }); sheets(full().map(i => [colX(i), 1]), 1, 0); return s; } blocks(n, { x, id: i0, k: out }); sheets(full(n).map(i => [x(i), out(i), 0, i === n - 1 && max > 9 ? ORANGE : 0]), 1, 0); return s; }

/* ---------- الحلقات ---------- */
const V1 = { yaw: 0.16, zoom: 1.45, at: [-6, 9.5, 2] }, V2 = { yaw: 0.05, zoom: 1.3, at: [1, 8.5, 2] }, VR = { yaw: 0, zoom: 1.4, at: [-2, 8, 4] }, VO = { yaw: 0, zoom: 1.7, at: [-3, 5.5, 5] }, VH = { yaw: 0.42, pitch: 0.12, zoom: 1.6, at: [2, 5.5, 4] }, VT = { yaw: 0.3, pitch: 0.06, zoom: 1.22, at: [-4, 12.5, 2] }, VK = { yaw: 0.9, pitch: 0.16, zoom: 1.02, at: [-4, 13, 0] }, VW = { yaw: 0.28, pitch: 0.08, zoom: 1.08, at: [-3.5, 13, 1] }, VN = { yaw: 0.04, zoom: 1.42, at: [3.8, 7, 5] }, VS = { yaw: 0.12, pitch: 0.05, zoom: 1.02, at: [0.5, 12.5, 1] };
const CH1 = 'الفصل 1: من كلام لأرقام', CHM = 'الفصل 2: يفتكر', CH2 = 'الفصل 3: يفهم', CH3 = 'الفصل 4: الملاحظات وتمنها', NEAR = ['history', 'tokens', 'threads', 'dials', 'tower'], CH4 = 'الفصل 5: جوه الشباك', gbText = () => S.gb ? `الملاحظات: ${Math.round(S.gb)} جيجا` : '', noteText = () => S.note, GAUGE = [{ part: 'gauge', text: gbText, at: [0.1, 0, 0], size: 0.04 }], COUNT = [{ part: 'layer', text: () => S.note, size: 0.045, at: [0.2, 0.02, 0] }], NOTE = [{ part: 'tower', text: noteText, size: 0.04, at: [0.12, 0.01, 0] }];
const VB = { yaw: 0.1, zoom: 1.6, at: [0, 7.5, 3] }, VG = { yaw: 0.08, zoom: 1.32, at: [-4.5, 9.5, 3] }, VM = { yaw: 0.3, pitch: 0.08, zoom: 1.35, at: [-4, 11, 0] }, VP = { yaw: 0.1, pitch: 0.04, zoom: 1.22, at: [-4, 9, 0] };
const START = { tag: 'أبسط حل', say: 'أبسط حل: دفتر. كل سؤال قصاده رد جاهز.', fx: 'ready', loop: 8.4, view: VB, focus: ['book'], keep: ['book'], about: { name: CH1, what: 'السؤال مكتوب في الدفتر، فالرد طلع.', cause: 'الجهاز قارن الحروف بالحروف، ولقاها زي بعض.' } };
const LINKS = [
  { tag: 'أرقام', view: VB, p: { say: 'الحروف بتقول الشكل، مش المعنى.', fx: 'letters', loop: 10, focus: ['book'], keep: ['book'], with: ['threads'], about: ['مشكلة: بيقارن حروف', '"عامل إيه؟" نفس المعنى، بس مش في الدفتر.', 'قهوة وقوة حروفهم قريبة ومعناهم بعيد. وقهوة وشاي العكس.'] },
    f: { view: V1, say: 'الموديل بيعرف يضرب ويجمع بس. فكل كلمة خدت رقم.', fx: 'nums', loop: 9.5, focus: ['dict', 'core'], keep: ['state', 'dict'], add: ['dict', 'core', 'state'], drop: ['book'], far: [0, 12, 6], about: { name: 'ليه أرقام؟', use: 'الموديل يقدر يحسب بالكلام.', why: 'الموديل كله ضرب وجمع. ما ينفعش تضرب كلمة في كلمة، بس تنفع تضرب رقم في رقم.' } } },
  { tag: 'Embedding', view: VG, p: { say: 'قهوة 45 وقوة 46. جيران في الرقم، مش في المعنى.', fx: 'gap', focus: ['dict'], keep: ['dict'], with: ['threads'], without: ['core', 'state'], about: ['مشكلة: الرقم مالوش معنى', 'قهوة وقوة جيران، وشاي في آخر القاموس.', 'الرقم ترتيب في القاموس، زي رقم دور في طابور.'] },
    f: { view: VM, say: 'بدل رقم واحد، أرقام كتير: عنوان في خريطة المعاني.', fx: 'near', focus: ['word', 'threads'], keep: ['space', 'dict'], add: ['space'], with: ['threads', 'word'], without: ['core', 'state'], select: 'word', labels: [{ part: 'space', text: () => S.note, size: 0.045, at: [0, 0.03, 0] }], far: [0, 0, 0], about: 'space' } },
  { tag: 'Tokens', view: V1, p: { say: 'كلمة واحدة، بس جواها تلاتة. فوقعت منه.', fx: 'odd', focus: ['dict'], keep: ['state', 'dict'], without: ['space'], about: ['مشكلة: كلمة مش في القاموس', '"وبيوتهم" وقعت.', 'القاموس محدود، والكلام مالوش آخر: كلمات مركبة وأسامي وأخطاء.'] },
    f: { view: VP, say: 'نقطّعها حتت معروفة. الحتة اسمها Token.', fx: 'bits', loop: 10, focus: ['tokens'], keep: ['space', 'tokens'], with: ['threads'], without: ['core', 'state'], add: ['tokens'], drop: ['dict'], far: [0, 10, 8], about: 'tokens' } },
  { tag: 'إعادة إرسال', view: V2, p: { drop: ['space'], say: 'اسمي إيه؟ مش عارف. دي الأولى، عدّهم معايا.', fx: 'forget', focus: ['core'], keep: ['state'], about: [CHM, 'سألته عن اسمي، قال مش عارف.', 'الموديل نفسه ثابت. الرسالة اللي فاتت ماسابتش أثر.'] },
    f: { say: 'مش فاكرك: بيقرا المحادثة كلها من الأول مع كل رسالة.', fx: 'resend', loop: 8.5, focus: ['history'], keep: ['state'], add: ['history'], far: [14, 0, 8], about: 'history' } },
  { tag: 'Attention', view: VR, p: { say: 'افتكرني! بس الكلام طول، واسمي بهت. دي التانية.', fx: 'fade', focus: ['state'], without: ['history', 'tokens'], about: ['مشكلة: الملخص ضيق', 'كل كلمة جديدة بتصغّر اللي قبلها.', 'كل الكلام بيتضغط في ملخص مقاسه ثابت.'] },
    f: { say: 'نشيل العلبة، وكل كلمة تبص على اللي قبلها.', fx: 'attend', focus: ['threads', 'name'], add: ['threads'], drop: ['state'], with: ['name'], without: ['history', 'tokens'], select: 'name', about: 'threads' } },
  { tag: 'Position', view: VO, p: { say: 'الكلب عض الراجل، والراجل عض الكلب: عنده نفس الجملة.', fx: 'twin', focus: ['threads'], without: ['history', 'tokens', 'core'], about: [CH2, 'جملتين عكس بعض، ونفس الخيوط بالظبط.', 'الـ Attention بيشوف مجموعة كلمات، مش ترتيب.'] },
    f: { say: 'كل كلمة تلف بزاوية حسب مكانها. طب نظرة واحدة تكفي؟', fx: 'order', loop: 8, focus: ['dials'], keep: ['threads'], add: ['dials'], far: [0, -8, 6], without: ['history', 'tokens', 'core'], about: 'dials' } },
  { tag: 'Heads', view: VH, p: { say: 'الترتيب اتظبط، بس النظرة الواحدة بتخلط العلاقات.', fx: 'mixed', focus: ['threads'], without: ['history', 'tokens', 'core'], about: ['مشكلة: نظرة واحدة', 'خلطت "مين بارك" مع "ابن مين".', 'النظرة الواحدة بتطلع متوسط لكل العلاقات.'] },
    f: { say: '32 نظرة في نفس الوقت، وكل واحدة بتدور على حاجة.', fx: 'heads', loop: 9, focus: ['threads'], add: [], without: ['history', 'tokens', 'core'], about: { name: '32 Heads', use: '32 نظرة بالتوازي، ونتايجهم تتجمع.', why: 'كل واحدة بتتعلم علاقة لوحدها، فمفيش متوسط بيخلطهم. أدوارهم هنا أمثلة.' } } },
  { tag: '32 طبقة', view: VT, p: { say: 'وصل لهدى ووقف. السؤال محتاج خطوتين.', fx: 'onehop', focus: ['core'], keep: ['threads'], without: ['history', 'tokens'], about: ['مشكلة: خطوة واحدة', 'عرف إن مامة منى هي هدى، ووقف.', 'الطبقة الواحدة تبص مرة. ماتقدرش تبني على اللي لقته.'] },
    f: { say: '32 نظرة في 32 طبقة: 1024 نظرة.', fx: 'tower', loop: 10, focus: ['tower', 'layer'], keep: ['threads'], add: ['tower', 'layer'], drop: ['core'], far: [0, 16, 0], without: ['history', 'tokens'], select: 'layer', about: 'tower' } },
  { view: VN, seq: [
    { tag: 'Key وValue', say: 'كل كلمة بتكتب كارتين: عنوان، ومحتوى.', fx: 'write', loop: 9, focus: ['layer', 'notes'], keep: ['notes'], add: ['notes'], without: NEAR, about: { name: CH3, use: 'كل كلمة تسيب ملاحظة يستخدمها اللي بعدها.', why: 'Key: أنا إيه. Value: المعلومة اللي جوايا. المكتوب هنا مثال، والحقيقي أرقام.' } },
    { tag: 'Query', say: 'السؤال يعدي على العناوين، وياخد محتوى اللي يناسبه.', fx: 'query', focus: ['ask'], keep: ['notes'], add: ['ask'], select: 'ask', without: NEAR.filter(n => n !== 'threads'), about: 'ask' },
    { tag: 'KV cache', say: 'كتب كلمة واحدة، ومسح كل الكروت. وهيكتبها تاني!', fx: 'erase', loop: 7, focus: ['notes'], keep: ['notes'], drop: ['ask'], without: NEAR, labels: COUNT, about: ['مشكلة: الكروت بتتمسح', '3 كلمات رد، واتكتب 21 مرة كارتين.', 'الموديل بيطلع كلمة في كل تشغيلة، ومابيسيبش حاجة وراه.'] },
    { say: 'نفس الكروت! كل كلمة بتبص وراها بس، فكارتها مابيتغيرش.', fx: 'same', loop: 9, focus: ['notes', 'threads'], keep: ['notes'], without: NEAR.filter(n => n !== 'threads'), about: { name: 'ليه ينفع نحفظها؟', what: 'الكروت الجديدة طلعت زي القديمة بالظبط.', cause: 'الكلمة بتتأثر باللي قبلها بس، واللي قبلها ثابت.' } },
    { say: 'طالما مابتتغيرش، نسيبها على الرف. ده الـ KV cache.', fx: 'keep', loop: 9, focus: ['rack'], keep: ['notes'], add: ['rack'], far: [0, -9, 8], without: NEAR, labels: COUNT, about: 'rack' },
    { say: 'ده رف طبقة واحدة. 32 طبقة، يعني 32 رف: حيطة.', fx: 'stack', loop: 12, view: VT, focus: ['wall'], keep: ['notes', 'legend', 'tower'], add: ['wall', 'legend'], drop: ['rack', 'notes'], with: ['notes'], without: ['history', 'tokens', 'threads', 'dials'], about: 'wall' },
    { say: 'المحادثة الحقيقية أطول بكتير. فكل عمود هيبقى 8 آلاف Token.', fx: 'scale', loop: 9, view: VT, with: ['notes'], focus: ['wall'], keep: ['legend', 'tower', 'notes'], without: ['history', 'tokens', 'threads', 'dials'], about: { name: 'تغيير المقياس', use: 'نشوف محادثة كبيرة في نفس المساحة.', why: 'العمود الواحد بقى 8 آلاف Token. الصف لسه طبقة.' } },
  ] },
  { tag: 'مشاركة الملاحظات', view: VK, p: { say: 'ملاحظاته وصلت 62 جيجا، وهو كله 16.', fx: 'thick', focus: ['wall'], keep: ['gauge'], with: ['gauge'], without: ['history', 'tokens', 'threads', 'dials'], labels: GAUGE, about: ['مشكلة: الملاحظات تخينة', '62 جيجا عند 128 ألف Token. الموديل كله 16.', 'كل نظرة من الـ 32 بتكتب ملاحظات لوحدها.'] },
    f: { say: 'كل أربع نظرات يشاركوا نفس الملاحظات.', fx: 'share', loop: 8, focus: ['wall'], keep: ['gauge'], with: ['gauge'], add: [], without: ['history', 'tokens', 'threads', 'dials'], labels: GAUGE, about: { name: 'GQA', use: 'الملاحظات تنزل للربع: من 62 لـ 16 جيجا.', why: '8 مجموعات بدل 32. الجودة قريبة من الأصل، مش زيه بالظبط.' } } },
  { tag: 'Context window', view: VW, p: { say: 'خسّت للربع، ولسه بتطول مع كل كلمة.', fx: 'grow', focus: ['wall'], keep: ['gauge'], with: ['gauge'], without: ['history', 'tokens', 'threads', 'dials'], labels: GAUGE, about: ['مشكلة: مالهاش آخر', 'عند 128 ألف Token بقت قد الموديل، والكارت اتملى.', 'كل Token بيزود عمود، والذاكرة محدودة.'] },
    f: { say: 'نحط حد أقصى: الـ Context window. وأقدم خانة تخرج.', fx: 'frame', focus: ['window'], keep: ['gauge', 'wall'], with: ['gauge'], add: ['window'], far: [0, 0, 16], without: ['history', 'tokens', 'threads', 'dials'], labels: GAUGE, about: 'window' } },
  { tag: 'Compaction', view: VW, p: { say: 'اسمي كان أقدم حاجة، فخرج. دي التالتة.', fx: 'gone', focus: ['window'], keep: ['wall'], without: ['history', 'tokens', 'threads', 'dials'], about: [CH4, 'سألته عن اسمي، قال مش عارف.', 'الجديد زق القديم بره، واسمي كان في أول رسالة.'] },
    f: { say: 'نلخص القديم قبل ما يخرج.', fx: 'digest', loop: 9, focus: ['digest'], keep: ['wall', 'window'], add: ['digest'], far: [8, -6, 8], without: ['history', 'tokens', 'threads', 'dials'], about: 'digest' } },
  { tag: 'Retrieval', view: VS, p: { say: 'المعلومة في النص؟ أسوأ من إنه مايشوفش الملفات!', fx: 'middle', focus: ['score', 'info'], keep: ['window', 'threads'], with: ['score', 'info'], select: 'info', without: ['history', 'tokens', 'dials', 'wall', 'digest', 'legend'], about: ['مشكلة: تايه في الزحمة', 'أول الكلام 76%، النص 54%، الآخر 63%. من غير ملفات: 56%.', 'التركيز بيتوزع على كل اللي جوه. أرقام GPT-3.5-Turbo سنة 2023، والأحدث أرقامه مختلفة.'] },
    f: { say: 'الملفات تفضل بره، وتدخل الحتة المطلوبة بس.', fx: 'fetch', loop: 9.5, focus: ['shelf'], keep: ['window', 'wall', 'digest', 'threads'], add: ['shelf'], far: [12, 0, 6], without: ['history', 'tokens', 'dials'], about: 'shelf' } },
  { tag: 'Prompt caching', view: VW, p: { say: 'صح! بس بيبني نفس الحيطة مع كل رسالة.', fx: 'rebuild', focus: ['wall'], keep: ['window', 'digest'], without: ['history', 'tokens', 'threads', 'dials', 'shelf'], labels: NOTE, about: ['مشكلة: شغل متكرر بين الرسايل', 'رسالة جديدة، والحيطة كلها اتبنت تاني.', 'الملاحظات اتمسحت بعد ما الرد خلص.'] },
    f: { say: 'أول الكلام ثابت؟ يبقى نسيب حيطته مبنية.', fx: 'stay', loop: 10, focus: ['saved'], keep: ['window', 'digest', 'wall'], add: ['saved'], far: [0, -8, 6], without: ['history', 'tokens', 'threads', 'dials', 'shelf'], labels: NOTE, about: 'saved' } },
];
const NAMES = ['chat', 'moving', 'book', 'space', 'word', 'dict', 'tokens', 'core', 'state', 'history', 'threads', 'dials', 'name', 'tower', 'layer', 'notes', 'ask', 'rack', 'legend', 'wall', 'gauge', 'window', 'digest', 'score', 'info', 'shelf', 'saved'], FIRST = ['chat', 'moving', 'book'];
const NAME_END = [14.1 - 12.5, 0, 0];
function plan() {
  const steps = [], on = new Set(FIRST), txt = a => Array.isArray(a) ? { name: a[0], what: a[1], cause: a[2] } : a;
  const add = (l, d, extra) => { const { with: w = [], without = [], add: _a, far: _f, drop: _d, about, ...rest } = d, shown = new Set([...on, ...w]); without.forEach(n => shown.delete(n)); steps.push({ view: l.view, glass: true, ...rest, focus: [...rest.focus, ...(rest.keep || []).filter(n => n === 'threads' || n === 'wall'), 'chat', 'moving'], about: txt(about), ...extra, hide: NAMES.filter(n => !shown.has(n)) }); };
  add({ view: V1 }, START);
  for (const l of LINKS) {
    if (l.seq) { l.seq.forEach((d, i) => { const nx1 = l.seq[i + 1]; (d.add || []).forEach(n => on.add(n)); (d.drop || []).forEach(n => on.delete(n)); const ex = { ...(d.view ? {} : { layer: [6, 6, -2] }), ...(nx1?.far ? Object.fromEntries(nx1.add.map(n => [n, nx1.far])) : {}) }; add(l, d, { explode: ex }); }); continue; }
    (l.p.drop || []).forEach(n => on.delete(n)); add(l, l.p, { tag: l.tag, ...(l.f.far ? { explode: Object.fromEntries(l.f.add.map(n => [n, l.f.far])) } : {}) }); l.f.add.forEach(n => on.add(n)); (l.f.drop || []).forEach(n => on.delete(n)); add(l, l.f); }
  add({ view: { yaw: 0.14, pitch: 0.06, zoom: 0.84, at: [0.5, 17, 1] } }, { say: 'حوّل الكلام لأرقام، وربط بينها. من اللي جوه الشباك بس.', fx: 'whole', focus: ['name'], keep: NAMES, with: ['name', 'space'], select: 'name', without: ['dials'], about: { name: 'النظام كامل', what: 'اسمي جوه الشباك، فعرفه. طلّعه بإيدك، هيقول مش عارف.', cause: 'كل اللي عنده أرقام الكلام اللي قدامه دلوقتي، والروابط بينها.' } }, { tag: 'النظام كامل' });
  return steps;
}

const model = {
  title: 'إزاي الذكاء الصناعي بيفهم الكلام؟',
  size: 0.6, apartAll: true, apartSkip: ['book', 'word', 'dict', 'core', 'state', 'notes', 'ask', 'rack', 'legend', 'gauge', 'score', 'info', 'name', 'dials'], stepsName: ['المراحل', 'مرحلة'],
  infoTitles: [['what', 'اللي حصل'], ['cause', 'السبب'], ['use', 'فايدته'], ['why', 'بيشتغل إزاي']],
  info: {
    book: { name: 'دفتر ردود', use: 'يرد على أسئلة مكتوبة عنده.', why: 'بيقارن حروف السؤال بالحروف اللي في الدفتر.' }, space: { name: 'Embedding: خريطة المعاني', use: 'المعنى القريب يبقى قريب في الحساب.', why: 'كل كلمة ليها 4,096 رقم في Llama 3.1 8B، وهنا راسمين 3 بس. الأماكن الموديل بيتعلمها وقت التدريب.' }, word: { name: 'قهوة', use: 'امسكها وحركها، وشوف أقرب معنى ليها.', why: 'القرب مسافة بين أرقام، فبيتحسب.' },
    dict: { name: 'قاموس كلمات', use: 'كل كلمة ليها رقم.', why: 'الموديل بيحسب بأرقام.' }, tokens: { name: 'Tokens', use: 'أي كلمة تتكتب، حتى الغريبة.', why: 'القاموس فيه حتت بدل كلمات كاملة. في Llama 3.1 حوالي 128 ألف حتة.' },
    core: { name: 'الموديل: طبقة واحدة', use: 'يتوقع اللي بعده.', why: 'أرقام اتظبطت وقت التدريب، وثابتة وقت الكلام.' }, state: { name: 'ملخص ثابت', use: 'يلم اللي اتقرا.', why: 'مقاسه واحد مهما الكلام طول، فالقديم بيبهت.' },
    history: { name: 'سجل المحادثة', use: 'يدي الموديل كل اللي فات.', why: 'التطبيق هو اللي بيحفظه، ويبعته كله مع كل رسالة.' }, threads: { name: 'Attention', use: 'كل كلمة توصل لأي كلمة قبلها مباشرة.', why: 'لكل كلمة قديمة وزن. الخيط الأتخن وزنه أكبر.' },
    name: { name: 'اسمي', use: 'امسك الكارت وحركه، وشوف الخيوط والرد.', why: 'الموديل بيقرا اللي جوه الشباك بس.' }, dials: { name: 'Position', use: 'يعرف مين قبل مين.', why: 'أرقام كل كلمة بتلف بزاوية حسب مكانها. الطريقة اسمها RoPE.' },
    tower: { name: 'البرج: 32 طبقة', use: 'أسئلة محتاجة أكتر من خطوة.', why: 'نتيجة كل طبقة تدخل للي فوقها. حجم الموديل كله 16 جيجا.' }, layer: { name: 'طبقة واحدة', use: 'فيها الـ 32 نظرة.', why: 'كل نقطة هنا Head. اسحبها من البرج وبص عليها.' },
    notes: { name: 'كروت الملاحظات', use: 'اللي بعدها يدوّر فيها بدل ما يعيد القراية.', why: 'كل كلمة ليها Key وValue.' }, ask: { name: 'Query: كارت السؤال', use: 'امسكه وقربه من أي عنوان.', why: 'السؤال بيتقارن بكل الـ Keys. الأقرب بياخد أكبر نسبة، ومحتواه يدخل في الرد.' }, rack: { name: 'KV cache', use: '8 مرات كتابة بدل 21.', why: 'الكارت بيتكتب مرة ويفضل. الكلمة الجديدة بس هي اللي تكتب.' }, legend: { name: 'مفتاح الرسم', use: 'العمود كلام، والصف طبقة.', why: 'بعد تغيير المقياس، العمود بقى 8 آلاف Token.' }, wall: { name: 'KV cache', use: 'مايعيدش حساب اللي فات.', why: 'عمود لكل كلمة، وصف لكل طبقة. الحجم هنا بنفس مسطرة الموديل.' }, gauge: { name: 'ذاكرة الكارت', use: 'الموديل والملاحظات مع بعض.', why: 'مثال: كارت 32 جيجا.' },
    window: { name: 'Context window', use: 'حد أقصى للكلام اللي الموديل بيشوفه.', why: 'بيتحدد بالذاكرة والتكلفة، وبالطول اللي الموديل اتدرب عليه.' }, digest: { name: 'Compaction', use: 'المهم من القديم يفضل جوه.', why: 'القديم يتلخص، والملخص ياخد مكانه. وممكن يضيّع تفاصيل.' },
    score: { name: 'الدقة حسب المكان', use: '20 ملف، والإجابة في واحد منهم.', why: 'أرقام بحث Lost in the Middle.' }, info: { name: 'المعلومة', use: 'انقلها من النص للأول، وشوف الدقة.', why: 'نفس المعلومة ونفس الملفات. المكان بس اللي اتغير.' },
    shelf: { name: 'Retrieval', use: 'الملفات بره، والمطلوب بس يدخل.', why: 'السؤال يدوّر على أقرب جزء، والجزء ده بس يتحط في الشباك.' }, saved: { name: 'Prompt caching', use: 'رسالة جديدة، حساب للجديد بس.', why: 'لو أول الكلام ماتغيرش، ملاحظاته تتعاد زي ماهي.' },
  },
  steps: null,

  async build(ctx) {
    if (S) { S.tex.dispose(); for (const p of Object.values(S.P)) p.mat.dispose(); } const { THREE } = ctx; await Promise.all(['ابج', 'abc 123'].map(t => document.fonts.load('600 40px Alexandria', t).catch(() => 0)));
    const TWX = 2048, THX = 4096, cv = document.createElement('canvas'); cv.width = TWX; cv.height = THX; const g2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; let px = 4, py = 4, ph = 0; const seen = {}, PX = 34, bare = 'rgba(0,0,0,0)', font = s => `600 ${s}px Alexandria,system-ui,Tahoma,sans-serif`;
    const plate = (text, w, h, tone = 'ice', fill = 'rgba(4,28,53,.9)', line = true) => {
      const key = [text, w, h, tone, fill].join('|'); let q0 = seen[key];
      if (!q0) {
        let size = h * PX * 0.64; g2.font = font(size); const tw = g2.measureText(text).width; if (!w) w = Math.max(1.5, tw / PX + 0.8); const cw = Math.ceil(w * PX), ch = Math.ceil(h * PX), room = cw - 0.4 * PX; if (tw > room) size *= room / tw; if (px + cw + 4 > TWX) { px = 4; py += ph + 5; ph = 0; } if (py + ch > THX - 4) throw new Error('atlas full'); const col = TONES[tone] || tone;
        g2.fillStyle = fill; g2.beginPath(); g2.roundRect(px + 1.5, py + 1.5, cw - 3, ch - 3, 9); if (fill !== 'none') g2.fill(); if (line) { g2.strokeStyle = col; g2.lineWidth = fill === 'none' ? 8 : 2.5; g2.globalAlpha = fill === 'none' ? 1 : 0.8; g2.stroke(); g2.globalAlpha = 1; }
        g2.font = font(size); g2.fillStyle = col; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.direction = /[\u0600-\u06ff]/.test(text) ? 'rtl' : 'ltr'; g2.fillText(text, px + cw / 2, py + ch / 2 + size * 0.04); q0 = seen[key] = { w, h, u: [px / TWX, 1 - (py + ch) / THX, (px + cw) / TWX, 1 - py / THX] }; px += cw + 5; ph = Math.max(ph, ch);
      }
      const q = new THREE.PlaneGeometry(q0.w, q0.h), a = q.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? q0.u[2] : q0.u[0], a.getY(i) ? q0.u[3] : q0.u[1]); q.userData.w = q0.w; return q;
    };
    const merge = list => { const pos = [], nor = [], uv = [], idx = []; let n = 0; for (const q of list) { const p = q.attributes.position, ix = q.index; pos.push(...p.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); if (ix) for (const i of ix.array) idx.push(i + n); else for (let i = 0; i < p.count; i++) idx.push(i + n); n += p.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o; };
    const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (a, b, q = 0.13) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = v.length(), o = new THREE.CylinderGeometry(q, q, L, 8).translate(0, L / 2, 0); o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); return o.translate(...a); };
    const M = new THREE.Matrix4(), inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, undefined, n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0)); return m; };
    const P = {}, cards = {}, order = n => n === 'moving' ? 5.8 : 5;
    const part = (name, o0, solids, texts = [], extra = [], flags = {}) => {
      const o = new THREE.Group(); o.position.set(...o0); const t = q => q.translate(-o0[0], -o0[1], -o0[2]); if (solids.length) o.add(new THREE.Mesh(t(merge(solids)))); for (const e of extra) o.add(e); Object.assign(o.userData, flags); ctx.part(name, o);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); if (texts.length) { const m = new THREE.Mesh(t(merge(texts)), mat); m.renderOrder = order(name); o.add(m); } P[name] = { c: o0, o, mat };
    };
    const card = (pn, key, text, w, h, tone, fill, line) => { if (cards[key]) return cards[key].userData.w; const q = plate(text, w, h, tone, fill, line), m = new THREE.Mesh(q, P[pn].mat); m.renderOrder = order(pn) + 0.1; m.visible = false; m.userData.part = pn; m.userData.w = q.userData.w; P[pn].o.add(m); cards[key] = m; return m.userData.w; };
    const say = (text, w, h, tone, x, y, z, fill, line) => plate(text, w, h, tone, fill, line).translate(x, y, z), fxd = { noSelect: true, ignoreSize: true }, redFill = 'rgba(60,10,6,.94)';

    /* الكلام */
    part('chat', [0, 0, 0], [], [], [], fxd); const rows = {};
    for (const [n, list] of Object.entries(ROWS)) { const dup = {}, L = list.map(([text, tone]) => { const id = tone + '|' + text, d = dup[id] = (dup[id] ?? (n === 'dogB' ? 0 : -1)) + 1, key = `w:${id}|${d}`; return { text, tone, key, w: card('chat', key, text, 0, TH, tone, tone === 'red' ? redFill : undefined) }; }), GAP = 0.35, tot = L.reduce((s, q) => s + q.w + GAP, 0), k = Math.min(1.15, FITW / tot); let x = Math.min(X0, tot * k / 2 + 0.5); for (const q of L) { q.k = k; q.x = x - q.w * k / 2; x -= (q.w + GAP) * k; } rows[n] = L; }
    for (const n of new Set([...NUMS.hi, ...NUMS.bits, '305', '118', '45', '46', '900'])) card('chat', 'n:' + n, n, 0, 1.5, 'ice'); for (let i = 0; i < 20; i++) { card('chat', 'b' + i, '8K', 1.75, 1.75, 'ice'); card('chat', 'd' + i, String(i + 1), 1.45, 2.2, i === 9 ? 'cream' : 'ice'); }
    part('moving', [0, 0, 0], [], [], [inst(new THREE.SphereGeometry(1, 10, 8), 60)], fxd); for (const [tone, l] of Object.entries(TAGS)) for (const t of l) card('moving', 't:' + t, t, 0, 2.3, tone, tone === 'red' ? redFill : undefined);
    /* دفتر الردود وخريطة المعاني */
    part('book', BOOK, [slab(23, 12.4, 1, ...BOOK), rod([BOOK[0], BOOK[1] - 6.1, 0.55], [BOOK[0], BOOK[1] + 3.2, 0.55], 0.1)], [say('', 22.8, 12.2, 'ice', BOOK[0], BOOK[1], 0.53), say('دفتر ردود', 12, 2.2, 'cream', BOOK[0], BOOK[1] + 4.7, 0.62, bare, false), ...REPLIES.flatMap(([a, b], i) => [say(a, 10, 2.1, 'cream', BOOK[0] + 5.6, bookY(i), 0.62, bare, false), say(b, 10, 2.1, 'green', BOOK[0] - 5.6, bookY(i), 0.62, bare, false)])]); card('book', 'bk', '', 22, 2.4, 'orange', 'none');
    const mx = [-10.5, 17], my = [3.6, 20.8], mz = [-9, 8.5]; part('space', MC, [rod([mx[0], my[0], mz[0]], [mx[1], my[0], mz[0]], 0.12), rod([mx[0], my[0], mz[0]], [mx[0], my[1], mz[0]], 0.12), rod([mx[0], my[0], mz[0]], [mx[0], my[0], mz[1]], 0.12), ...[1, 2, 3, 4].flatMap(i => [rod([mx[0] + i * 6.87, my[0], mz[0]], [mx[0] + i * 6.87, my[0], mz[1]], 0.04), rod([mx[0], my[0], mz[0] + i * 4.37], [mx[1], my[0], mz[0] + i * 4.37], 0.04)])], [], []); for (const w of [...Object.keys(MAP), ...Object.keys(MAP2)]) card('space', 'm:' + w, w, 0, 2, w in MAP2 ? 'orange' : 'cream');
    const wh = MAP['قهوة']; part('word', wh, [slab(5, 2.3, 0.5, wh[0], wh[1], wh[2] - 0.3)], [say('قهوة', 5, 2.3, 'orange', ...wh)], [Object.assign(new THREE.Mesh(new THREE.BoxGeometry(8, 6, 4)), { visible: false })], { ignoreSize: true });
    /* القاموس */
    const book = (title, list, h, foot) => { const top = DICT[1] + 5.5, y = i => DICT[1] + (foot ? 2.6 : 2.9) - i * h; return [[slab(10, 12.6, 1.2, ...DICT)], [say('', 9.8, 12.4, 'ice', DICT[0], DICT[1], DICT[2] + 0.62), say(title, 9, 1.9, 'cream', DICT[0], top - 1, DICT[2] + 0.68, bare, false), ...list.flatMap(([w, n], i) => [say(w, 4.6, h * 0.86, 'cream', DICT[0] + 2.2, y(i), DICT[2] + 0.68, bare, false), say(n, 3.6, h * 0.86, 'ice', DICT[0] - 2.6, y(i), DICT[2] + 0.68, bare, false)]), ...(foot ? [say(foot, 9, 1.4, 'orange', DICT[0], DICT[1] - 5.4, DICT[2] + 0.68, bare, false)] : [])]]; };
    part('dict', DICT, ...book('قاموس كلمات', WORDS, WH)); card('dict', 'hd', '', 9.4, 1.4, 'orange', 'none'); part('tokens', DICT, ...book('قاموس Tokens', BITS, 1.6, '128,000 حتة')); card('tokens', 'hb', '', 9.4, 1.55, 'orange', 'none');
    /* الموديل: طبقة واحدة، وبعدها 32 */
    const neu = inst(new THREE.SphereGeometry(0.4, 8, 6), 48); for (let i = 0; i < 48; i++) neu.setMatrixAt(i, M.makeTranslation((i % 4 - 1.5) * 1.9, (Math.floor(i / 16) - 1) * 1.3, (Math.floor(i / 4) % 4 - 1.5) * 1.9)); part('core', [TX, 7, 0], [slab(TW, 5, TW, TX, 7, 0)], [say('الموديل', 0, 1.9, 'ice', TX, 10.8, 3)], [neu]);
    const words = new Set(['إزيك', 'عامل', 'إيه؟', 'اسمي', 'زرت', 'أهلي', ...LONG.split(' '), 'أهلًا', 'يا']); part('state', STATE, [slab(8.4, 9, 3.4, ...STATE)], [say('ملخص ثابت', 0, 1.7, 'ice', STATE[0], STATE[1] + 5.6, STATE[2])]); for (const w of words) card('state', 's:' + w, w, 0, 2.2, w === 'سامي' ? 'orange' : 'cream');
    const plates = inst(new THREE.BoxGeometry(TW, PITCH * 0.72, TW), LAYERS); for (let l = 0; l < LAYERS; l++) if (l !== MYL) plates.setMatrixAt(l, M.makeTranslation(0, layerY(l) - (Y0 + H / 2), 0)); part('tower', [TX, Y0 + H / 2, 0], [], [say('32 طبقة، 16 جيجا', 0, 2, 'ice', TX, Y0 + H + 1.7, 0)], [plates]);
    const heads = inst(new THREE.SphereGeometry(0.3, 10, 8), 32); for (let h = 0; h < 32; h++) heads.setMatrixAt(h, M.makeTranslation((h % 8 - 3.5) * 0.92, 0.3, (Math.floor(h / 8) - 1.5) * 1.8)); part('layer', [TX, layerY(MYL), 0], [slab(TW, PITCH * 0.72, TW, TX, layerY(MYL), 0)], [], [heads]);
    /* المحادثة والخيوط والزوايا */
    part('history', HIST, [slab(10, 10, 1.2, ...HIST), rod([HIST[0] - 5, HIST[1] - 2, HIST[2]], [17.2, 0, RZ - 1], 0.2)], [say('', 9.8, 9.8, 'ice', HIST[0], HIST[1], HIST[2] + 0.62), say('المحادثة كلها', 9, 1.9, 'cream', HIST[0], HIST[1] + 3.6, HIST[2] + 0.68, bare, false)]); for (const [t, tone] of [['أنا سامي', 'cream'], ['أهلًا يا سامي', 'green'], ['اسمي إيه؟', 'cream']]) card('history', 'h:' + t, t, 8.8, 2, tone);
    part('threads', [0, 0, 0], [], [], [inst(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), 640)], fxd);
    part('dials', [0, 0, RZ], [], [], [inst(new THREE.TorusGeometry(0.72, 0.09, 6, 24), 14), inst(new THREE.BoxGeometry(0.2, 0.78, 0.22).translate(0, 0.36, 0), 14)], fxd);
    const q1 = rows.longOk[1]; const nameHome = [q1.x, 0, RZ]; part('name', nameHome, [slab(q1.w * q1.k, TH * q1.k, 0.5, q1.x, 0, RZ - 0.3)], [say('سامي', q1.w * q1.k, TH * q1.k, 'orange', q1.x, 0, RZ + 0.05)], [], { ignoreSize: true });
    /* الملاحظات من قريب */
    part('notes', [0, 0, 0], [], [], [], fxd); card('notes', 'hk', 'العنوان: Key', 7.4, 2.2, 'ice'); card('notes', 'hv', 'المحتوى: Value', 7.4, 2.2, 'cream'); NW.forEach(([w, k, v], i) => { for (const t of ['cream', 'green', 'orange']) card('notes', `q:${i}:${t}`, w, NK, 2.5, t); if (k) { for (const t of ['ice', 'red', 'green', 'orange']) card('notes', `k:${i}:${t}`, k, NK, 2.4, t, t === 'red' ? redFill : undefined); for (const t of ['cream', 'red', 'green', 'orange']) card('notes', `v:${i}:${t}`, v, NK, 2.4, t, t === 'red' ? redFill : undefined); } });
    part('ask', ASK, [slab(5.4, 2.4, 0.5, ASK[0], ASK[1], ASK[2] - 0.3)], [say('عايز مكان', 5.4, 2.4, 'orange', ...ASK)], [Object.assign(new THREE.Mesh(new THREE.BoxGeometry(8, 7, 3)), { visible: false })], { ignoreSize: true }); // المجسم المخفي بيوسع مكان المسك
    part('rack', [0, 6.2, RZ], [slab(38, 0.3, 2.4, -0.6 + 1.5, KY - 1.45, RZ), slab(38, 0.3, 2.4, 0.9, VY - 1.42, RZ), rod([20, KY - 1.45, RZ], [20, VY + 1.6, RZ], 0.16), rod([-18.2, KY - 1.45, RZ], [-18.2, VY + 1.6, RZ], 0.16)], [say('KV cache', 0, 2.2, 'orange', 0.9, VY + 2.6, RZ)]);
    part('legend', [0, 0, 0], [], [], [], fxd); card('legend', 'l:col1', 'عمود = كلمة', 0, 2, 'cream'); card('legend', 'l:col8', 'عمود = 8 آلاف Token', 0, 2, 'cream'); card('legend', 'l:row', 'صف = طبقة', 0, 2, 'ice');
    /* الحيطة */
    const box = () => new THREE.BoxGeometry(1, 1, 1); part('wall', [0, Y0 + H / 2, 0], [], [], [inst(box(), 620)]); part('gauge', [TX - 4, 31, 0], [slab(CARD_GB * GU, 1.8, 1.8, TX - 4 + CARD_GB * GU / 2, 31, 0)], [say('كارت 32 جيجا', 0, 1.6, 'ice', TX - 4 + 5, 33.2, 0)], [inst(box(), 3)], { ignoreSize: true });
    /* الشباك */
    const { x0, x1, y0, y1, z0, z1 } = WIN, E = []; for (const y of [y0, y1]) for (const z of [z0, z1]) E.push(rod([x0, y, z], [x1, y, z], 0.17)); for (const x of [x0, x1]) for (const z of [z0, z1]) E.push(rod([x, y0, z], [x, y1, z], 0.17)); for (const x of [x0, x1]) for (const y of [y0, y1]) E.push(rod([x, y, z0], [x, y, z1], 0.17)); part('window', [0.5, 11, 2], E, [say('Context window: 128K', 0, 2.1, 'orange', -5, y1 + 1.6, z1)]);
    part('digest', [14.1, 0, RZ], [slab(3.9, 2.4, 1.6, 14.1, 0, RZ)], [say('ملخص', 3.8, 2.2, 'orange', 14.1, 0, RZ + 0.85)]);
    /* الدقة حسب مكان المعلومة */
    const line = Y0 + CLOSED * SU; part('score', [0, 12, 0], [slab(33, 0.14, 5, -0.2, line, 0)], [say('من غير ملفات: 56%', 0, 1.9, 'ice', -7.2, line + 1.3, 2.6)], [inst(box(), 3)]); SCORE.forEach(([i, v]) => { for (const t of ['ice', 'red', 'orange']) card('score', `v${i}:${t}`, Math.round(v) + '%', 0, 2.3, t, t === 'red' ? redFill : undefined); });
    part('info', [docX(9), 2.6, RZ + 2], [slab(5.6, 2.2, 0.5, docX(9), 2.6, RZ + 1.7)], [say('المعلومة', 5.6, 2.2, 'orange', docX(9), 2.6, RZ + 2.05)], [], { ignoreSize: true });
    const file = i => [SHELF[0] + 3.3 - (i % 4) * 2.2, SHELF[1] + 5 - Math.floor(i / 4) * 2.7, SHELF[2] + 0.5]; part('shelf', SHELF, [0, 1, 2, 3, 4].map(k => slab(10, 0.2, 2.6, SHELF[0], SHELF[1] + 3.75 - k * 2.7, SHELF[2] + 0.3)), [say('20 ملف بره', 0, 1.9, 'cream', SHELF[0], SHELF[1] + 7.6, SHELF[2])], [inst(box(), 20)]);
    part('saved', [8, 2.8, 0], [], [], [new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, 5).translate(-0.5, 0, 0))]); card('saved', 'keep', 'محفوظ', 0, 2, 'orange');
    tex.needsUpdate = true; const [sx] = [nameHome]; NAME_END.splice(0, 3, 14.1 - sx[0], 2.7 - sx[1], 7.6 - sx[2]);
    S = { P, cards, rows, tex, file, dots: [], segs: [], dial: [], wall: [], hit: 0, lit: 0, wave: 0, rise: 1, keepN: 5, M, col: new THREE.Color(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), a: new THREE.Vector3(), b: new THREE.Vector3(), v: new THREE.Vector3(), has: () => false, m: Object.fromEntries(['moving', 'threads', 'wall', 'gauge', 'score', 'shelf', 'saved', 'core', 'tower', 'layer'].map(n => [n, P[n].o.children.find(m => m.isInstancedMesh) || P[n].o.children[0]])), rings: P.dials.o.children.slice(0, 2) };
    S.m.saved = P.saved.o.children[0]; const st = this.steps[this.steps.length - 1]; st.explode = { name: NAME_END, tokens: [0, 15.8, 0] };
    begin(); S.gb = 15.62; S.keepN = 5; S.hot = 9; sheets(full().map(i => [colX(i), 1]), 1, 0); this.draw(ctx);
  },

  draw(ctx) {
    const { m, M, col, q, a, b, v, up } = S, flush = o => { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; };
    const fill = (mesh, list, set) => { const n = mesh.instanceMatrix.count, last = mesh.userData.n || n; for (let i = 0; i < Math.max(list.length, last) && i < n; i++) { if (i < list.length) set(list[i], i); else M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); } mesh.userData.n = Math.min(n, list.length) || 1; mesh.count = Math.max(1, Math.min(n, list.length)); flush(mesh); };
    S.lit += ((S.busy ? 1 : 0.15) - S.lit) * (1 - Math.exp(-ctx.dt * 6)); S.wave += ctx.dt * (S.busy ? 1 : 0.25);
    fill(m.moving, S.dots, ([p, c1, r1], i) => { M.makeScale(r1, r1, r1).setPosition(...p); m.moving.setColorAt(i, col.set(c1)); });
    fill(m.threads, S.segs, ([p, e, w, c1], i) => { a.set(...p); b.set(...e).sub(a); const L = b.length() || 1e-4; q.setFromUnitVectors(up, b.divideScalar(L)); M.compose(a, q, v.set(w, L * 1.03, w)); m.threads.setColorAt(i, col.set(c1)); });
    for (const n of ['wall']) fill(m[n], S[n], ([x, y, z, w, h, d, c1, lum], i) => { M.makeScale(Math.max(1e-3, w), Math.max(1e-3, h), Math.max(1e-3, d)).setPosition(x, y - (Y0 + H / 2), z); m[n].setColorAt(i, col.set(c1).multiplyScalar(lum)); });
    S.rings.forEach((mesh, j) => fill(mesh, S.dial, ([x, y, z, an], i) => { q.setFromAxisAngle(a.set(0, 0, 1), -an); M.compose(b.set(x, y, z - RZ), q, v.set(1, 1, 1)); mesh.setColorAt(i, col.set(j ? ORANGE : ICE).multiplyScalar(j ? 1 : 0.6)); }));
    for (let i = 0; i < 48; i++) { const w = 0.5 + 0.5 * Math.sin(S.wave * 9 + i * 2.7); m.core.setColorAt(i, col.set(ICE).multiplyScalar(0.05 + S.lit * w * w * 0.95)); } m.core.instanceColor.needsUpdate = true;
    for (let l = 0; l < LAYERS; l++) { const d = S.level - l, on = S.level >= 0 && d > 0 ? Math.max(0.16, 1 - d / 5) : 0.12; m.tower.setColorAt(l, col.set(on > 0.3 ? CREAM : ICE).multiplyScalar(S.level < 0 ? 0.2 + 0.05 * Math.sin(S.wave * 3 + l) : on)); } m.tower.instanceColor.needsUpdate = true;
    for (let h = 0; h < 32; h++) { const w = 0.5 + 0.5 * Math.sin(ctx.t * 2.2 + h * 1.9); m.layer.setColorAt(h, col.set(h % 8 < 4 ? ORANGE : CREAM).multiplyScalar(0.35 + 0.65 * w)); } m.layer.instanceColor.needsUpdate = true;
    if (S.has('legend') && S.leg) for (const n of S.leg.split(' ')) put('l:' + n, n === 'row' ? [21.6, 8, 2] : [9.5, Y0 + H + 1.7, 1.5], 1);
    const fr = S.P.space.o.children[0], at = S.mapAt || [MC, 1]; fr.scale.setScalar(at[1]); fr.position.set(...at[0].map((v, i) => v - MC[i]));
    /* العداد: الموديل ثم الملاحظات، والأحمر اللي زاد عن الكارت */
    const free = CARD_GB - MODEL_GB, over = S.gb - free, G = [[0, MODEL_GB, ICE, 0.45], [MODEL_GB, Math.min(S.gb, free), over > -0.6 ? RED : ORANGE, 0.85], [CARD_GB, Math.max(0, over), RED, 1]]; G.forEach(([s, w, c1, lum], i) => { M.makeScale(Math.max(1e-3, w * GU), 1.4, 1.4).setPosition((s + w / 2) * GU, 0, 0); m.gauge.setMatrixAt(i, M); m.gauge.setColorAt(i, col.set(c1).multiplyScalar(lum)); }); flush(m.gauge);
    if (S.hot >= 0) SCORE.forEach(([i, val], j) => { const h = val * SU * S.rise, on = S.hot === i, tone = on ? (i === 9 ? 'red' : 'orange') : 'ice'; M.makeScale(2.2, Math.max(0.01, h), 2.2).setPosition(docX(i), Y0 + h / 2 - 12, 0); m.score.setMatrixAt(j, M); m.score.setColorAt(j, col.set(TONES[tone]).multiplyScalar(on ? 0.95 : 0.4)); put(`v${i}:${tone}`, [docX(i) + (i ? i > 10 ? 0.8 : 0 : -0.8), Y0 + h + 1.5, 1.4], S.rise); }); flush(m.score);
    for (let i = 0; i < 20; i++) { const p = S.file(i), on = S.pick === i; M.makeScale(1.7, 2, on ? 1.2 : 0.7).setPosition(p[0] - SHELF[0], p[1] - SHELF[1], p[2] - SHELF[2] + (on ? 0.8 : 0)); m.shelf.setMatrixAt(i, M); m.shelf.setColorAt(i, col.set(on ? ORANGE : CREAM).multiplyScalar(on ? 1 : 0.32)); } flush(m.shelf);
    const right = colX(0) + CW / 2, w = S.keepN * CW; m.saved.position.x = right - 8; m.saved.scale.x = w; if (S.has('saved')) put('keep', [right - w / 2, 2.8, 3.6], 0.8);
  },
  paint(ctx, fx, u) { const s = this.steps[ctx.step]; S.has = n => !!s && !(s.hide || []).includes(n); begin(); FX[fx](u, ctx); if (!S.has('score')) S.hot = -1; this.draw(ctx); },
  tick(ctx) {
    const s = this.steps[ctx.step], t = ctx.stepT, open = !s ? Math.max(0, 1 - t * 3) : ctx.prev < 0 ? sm(t, 0.5, 0.7) : 1; for (const [n, p] of Object.entries(S.P)) p.mat.opacity = open * (1 - (s?.keep?.includes(n) || n === 'chat' || n === 'moving' || n === 'legend' ? 0 : 0.5) * ctx.parts[n].mats.own.uFade.value);
    if (s) this.paint(ctx, s.fx, s.loop ? t % s.loop : t);
  },
};

// الكلام اللي بيتقري وقت التسجيل، بنفس ترتيب الخطوات
const READ = [
  "بيرد عليك كأنه فاهمك. وهو جهاز، مايعرفش يعني إيه كلمة أصلًا. نبنيه من الأول، ونشوف بيعملها إزاي. أبسط حل: دفتر، وكل سؤال قصاده رد جاهز. إزيك؟ الحمد لله. شغال!",
  "لحد ما سألته: عامل إيه؟ نفس المعنى، بس مش مكتوب في الدفتر، فسكت. هو بيقارن حروف بحروف. طب بص: قهوة وقوة، حروفهم قريبة ومعناهم بعيد. وقهوة وشاي، العكس. الحروف بتقول الشكل، مش المعنى.",
  "طب الجهاز بيعرف يعمل إيه؟ يضرب ويجمع. وما ينفعش تضرب كلمة في كلمة، بس ينفع تضرب رقم في رقم. فعملنا قاموس، وكل كلمة خدت رقم. والموديل يحسب بالأرقام دي، ويتوقع الكلمة اللي بعدها.",
  "بقى بيحسب. بس بيحسب إيه؟ قهوة رقمها 45، وقوة 46: جيران! وشاي 900، في آخر القاموس. الرقم ده زي رقم دورك في الطابور: بيقول إنت مين، ومابيقولش أي حاجة عنك. (سكتة ثانيتين)",
  "فبدل رقم واحد، كل كلمة خدت أرقام كتير، زي العنوان: مكانها في خريطة المعاني. قهوة سكنت جنب شاي، وقوة بعيد. أهو، بحرك قهوة بإيدي، وأقرب معنى ليها بيتغير. القرب بقى بيتحسب! هنا راسمين 3 أرقام لكل كلمة، والموديل عنده أكتر من 4 آلاف، واتعلمهم وقت التدريب.",
  "وكل كلمة في القاموس بقى ليها مكان. طب واللي مش في القاموس؟ كتبت له: زرت أهلي وبيوتهم. آخر كلمة وقعت منه. هي كلمة واحدة، بس جواها تلاتة: و، وبيوت، وهم. ومستحيل نكتب كل تركيبة ممكنة.",
  "التركيبة جديدة عليه، بس الحتت اللي فيها مش جديدة. فالقاموس بقى حتت، وأي كلمة غريبة تتقطع. وكل حتة ليها مكانها: بيوت راحت جنب بيت. الحتة اسمها توكن، ومن هنا ورايح كل كارت هيبقى توكن. كده عرف كل كلمة. بس هيفتكرها؟",
  "لأ. قلت له أنا سامي، ورد. وفي الرسالة اللي بعدها سألته: اسمي إيه؟ قال مش عارف. الموديل نفسه مابيتغيرش بكلامك، والرسالة الأولى راحت. اسمي هيضيع مني كذا مرة. دي الأولى، عدّهم معايا. (سكتة ثانيتين)",
  "هو مش هيحفظها، بس التطبيق يقدر. بيخزّن المحادثة، ويبعتهاله كلها من الأول مع كل رسالة. يعني هو مش فاكرك، ده بيقرا كل اللي فات من جديد كل مرة. طب ولو طولت؟",
  "هنا رجع ينسى. كل اللي بيقراه بيتضغط في ملخص مقاسه ثابت، وكل كلمة جديدة بتاكل من مكان القديم. بص على اسمي وهو بيصغر. دي التانية.",
  "العيب في الملخص نفسه، فشلناه خالص. كل كلمة بقت تبص بنفسها على كل اللي قبلها، والخيط الأتخن معناه أهم. دي اسمها أتنشن. أهو، بمسك اسمي بإيدي، والخيط ماشي معاه. بقى شايف كل الكلام. بس فاهمه؟",
  "جرّبته في جملتين: الكلب عض الراجل، والراجل عض الكلب. قال: نفس الجملة! شايف الكلمات، ومش شايف ترتيبها. فمش عارف مين اللي عض.",
  "لو كل كلمة شالت مكانها معاها، الترتيب يبان. فبقت تاخد زاوية حسب مكانها، زي عقرب ساعة بيتحرك خطوة مع كل كلمة. دلوقتي الجملتين مختلفين. وكل ده وهو بيبص على الكلام مرة واحدة. نظرة واحدة تكفي؟",
  "مع جملة أصعب، لأ. سامي بارك لأحمد عشان ابنه نجح. النظرة الواحدة خلطت مين اللي بارك مع ابن مين، وطلعت متوسط مالوش معنى. (سكتة ثانيتين)",
  "ونظرة لكل علاقة؟ خلّيناه يبص 32 مرة في نفس اللحظة. واحدة تدور على مين بارك، وواحدة على ابن مين، والباقي على حاجات تانية. الأدوار دي مثال، الموديل بيتعلمها لوحده. كده يفهم أي سؤال؟",
  "لسه. منى مامتها هدى، وهدى دكتورة. مامة منى شغلها إيه؟ وصل لهدى ووقف. السؤال محتاج خطوتين ورا بعض، والـ 32 نظرة كلهم في خطوة واحدة.",
  "خطوتين ورا بعض، يعني طبقتين فوق بعض. وإحنا رصّينا 32. طبقة تعرف إنها هدى، واللي فوقها تسأل: هدى شغلها إيه؟ 32 نظرة في 32 طبقة: ألف وأربعة وعشرين نظرة. وأقدر أسحب طبقة من البرج وأشوفهم. بس كل نظرة بتلاقي اللي محتاجاه إزاي؟",
  "من ملاحظات بيكتبها عن كلامك، وممكن تبقى أكبر منه هو نفسه. نقرّب على طبقة واحدة، ونشوف بتتكتب إزاي. سامي ساكن في أسوان، ساكن فين؟ كل كلمة بتكتب كارتين: عنوان بيقول أنا إيه، ومحتوى فيه المعلومة.",
  "وكلمة فين بتطلع كارت تالت، كارت سؤال: عايز مكان. يعدي على العناوين. فعل؟ لأ. شخص؟ لأ. مكان؟ أيوه! ياخد المحتوى ويكتب أسوان. المقارنة دي ضرب أرقام في أرقام، زي ما بدأنا. وبياخد نسبة من كل كارت، بس النسبة الأكبر من أسوان. والكروت دي بتروح فين بعدها؟",
  "بتتمسح كلها! وعشان يكتب الكلمة الجاية، بيكتبها من الأول. ستة، وبعدها سبعة، وبعدها تمانية. واحد وعشرين مرة، عشان تلات كلمات. (سكتة ثانيتين)",
  "طب هي بتتغير؟ حطيت القديمة على الجديدة: نفس الكروت بالظبط. والسبب إن كل كلمة بتبص على اللي قبلها بس. فمهما كتبنا بعدها، كارتها زي ما هو. يبقى بنعيده ليه؟",
  "ركنّاها على رف بدل ما نمسحها. الستة الأولانيين اتكتبوا مرة، وبعد كده كل كلمة جديدة تكتب كارتينها بس. تمانية بدل واحد وعشرين. الرف ده اسمه كيه في كاش: كيه يعني كي، وفي يعني فاليو.",
  "وده رف طبقة واحدة. والموديل فيه 32 طبقة، وكل طبقة ليها كروتها. يعني 32 رف فوق بعض، والرفوف دي عملت حيطة. اقراها كده: العمود كلمة، والصف طبقة. والحيطة دي طولها كام؟",
  "هنا تمن كلمات بس. والمحادثة الحقيقية ممكن توصل لمية ألف. فهنصغّر الصورة: كل 8 آلاف توكن يتضغطوا في عمود واحد. من هنا ورايح، العمود يعني 8 آلاف توكن، والصف لسه طبقة.",
  "وجوه كل صف فيه الـ 32 نظرة، فاكرهم؟ كل نظرة ليها كشكول كروت لوحدها، وكل لوح هنا كشكول. فعند 128 ألف توكن، ملاحظاته وصلت لحوالي 62 جيجا. وهو كله 16!",
  "ومين قال إن كل نظرة محتاجة كشكول لوحدها؟ كل أربعة يذاكروا من واحد. بدل 32 كشكول بقوا 8، والحيطة خسّت للربع: من 62 لـ 16 جيجا، والجودة فضلت قريبة. بس لسه بتطول. لحد فين؟",
  "لحد ما محادثة طويلة تملا كارت الشاشة كله. الحيطة دي ملاحظات الموديل عن كلامك، وكل كلمة بتزوّدها. وأهي بتتطوي جنبه: بقت نفس حجمه! والكارت اتملى.",
  "كارت الشاشة مش هيكبر، فالكلام هو اللي ياخد حد أقصى. الإطار ده هو الكونتكست ويندو: خانة جديدة تدخل، وأقدم خانة تخرج. والموديل كمان لازم يتدرب على الطول ده. أقدم خانة... فاكر كان فيها إيه؟",
  "اسمي! كان في أول رسالة، فخرج قبل أي حاجة. سألته عليه: مش عارف. دي التالتة. (سكتة ثانيتين)",
  "لو كنا كتبنا سطرين عنه قبل ما يخرج، كان فضل. وده اللي عملناه: نلخص القديم، والمهم يفضل جوه في مساحة صغيرة، ومنه اسمي. بس خد بالك، الملخص ممكن يضيّع تفصيلة إنت محتاجها. طب واللي جوه الشباك، مضمون؟",
  "مش دايمًا. رمينا جواه 20 ملف، والإجابة في واحد. لو في الأول، 76 في المية صح. في النص؟ 54. أسوأ من إنه ما يشوفش الملفات خالص! بنقلها بإيدي للأول، والدقة بتطلع. دي أرقام موديل من 2023، والأحدث أرقامه مختلفة.",
  "كل ما ندخّل أقل، يتوه أقل. الملفات تفضل بره، والسؤال يدوّر على أقرب حتة، والحتة دي بس هي اللي تدخل. الشباك فيه مكان، والمعلومة مش تايهة. بس ابعت رسالة كمان، وبص على الحيطة.",
  "كلها بتتهد وتتبني من تاني! وده بيحصل مع كل رسالة، مع إن أول الكلام هو هو، ما اتغيرش فيه حرف.",
  "اللي ما اتغيرش، ما يتبنيش تاني. نسيب حيطته زي ما هي، ونحسب الجديد بس. رسالة جديدة، عمود جديد. ده اسمه برومبت كاشينج. كده كله شغال. نرجع لأول سؤال: هو فاهمني؟",
  "نسأله. اسمي إيه؟ سامي. شكله فاهمني، صح؟ هشيل اسمي من الشباك... (اسحبه) مش عارف. أرجّعه... (رجّعه) سامي. هو حوّل كلامي لأرقام، وربط بينها، من اللي جوه الشباك بس. ده اسمه فهم؟ العلماء نفسهم مختلفين.",
];
model.steps = plan().map((s, i) => ({ ...s, read: READ[i] }));
if (model.steps.length !== READ.length) throw new Error('READ and steps differ: ' + model.steps.length);
export default model;
