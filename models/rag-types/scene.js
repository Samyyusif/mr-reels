// ليه الـ RAG بقى 16 نوع؟ منى بتجدد عقد مورد، وكل سؤال بيكشف عطل، وكل نوع بيعالج عطل.
// الرسم بيعرض العملية نفسها (أجزاء نص، نقط Embeddings، جداول، علاقات)، مش تشبيه.
// المراجع:
//   1 Standard: arxiv 2005.11401 (Lewis). تقطيع بـ 100 كلمة، Embeddings، أقرب K أجزاء، ونسختين RAG-Sequence وRAG-Token.
//   2 Hybrid و3 Reranker: anthropic.com/engineering/contextual-retrieval (مثال TS-999، و150 جزء يدخلوا الـ Reranker و20 يوصلوا للموديل)، وsbert.net Retrieve & Re-Rank (السؤال والجزء مع بعض).
//   4 HyDE: arxiv 2212.10496. 5 Domain: arxiv 2409.18511 وarxiv 2411.07142. 6 Multi-Modal: arxiv 2407.01449 (ColPali).
//   7 Streaming: arxiv 2508.05662. 8 Federated: arxiv 2603.25374. 9 ODQA: arxiv 2004.04906 (DPR، الأبعاد 768).
//   10 Knowledge-Enhanced: arxiv 2506.10380 (TableRAG). 11 Contextual: arxiv 2010.04898 (QReCC). 12 Memory: arxiv 2410.10813 (LongMemEval).
//   13 Multi-Step: arxiv 2212.10509 (IRCoT). 14 Graph: arxiv 2404.16130. 15 Self-RAG: arxiv 2310.11511. 16 Agentic: arxiv 2501.09136. 17 Modular: arxiv 2407.21059.
// من غير رفرنس: كل المقاسات والأماكن والألوان. منى والمورد والعقود والأرقام أمثلة، وترتيب الجزء 40 مثال.
// مبسط: الـ Embeddings الحقيقية مئات الأبعاد ومرسومة 3. من نتايج البحث الـ 150 مرسوم أول 50. الترتيب ترتيب شرح، مش تاريخ.

const RED = '#ff7a66', ICE = '#9fd8ff', CREAM = '#faeeda', ORANGE = '#ffb84d', GREEN = '#9be38a';
const TONES = { ice: ICE, cream: CREAM, orange: ORANGE, red: RED, green: GREEN }, DARKRED = 'rgba(60,10,6,.94)', BARE = 'rgba(0,0,0,0)';
const sm = (u, a, d = 0.5) => { const x = Math.min(1, Math.max(0, (u - a) / d)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), add3 = (a, b) => a.map((v, i) => v + b[i]);
const along = (p, k) => { const n = p.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f); return mix3(p[i], p[i + 1], f - i); };

/* ---------- الأماكن ---------- */
const BX = -17, TOP = 39.2, PITCH = 1.85, LW = 12.2, LH = 1.65, ZF = 2.6, MX = -3, MY = 28, LAYERS = 6, BARS = 50;
const C = { box: [BX, 28, 0], chat: [BX, 28, 0], moving: [0, 0, 0], model: [MX, MY, 0], files: [2, 2.3, 0], embed: [14, 43, 0], space: [14, 28, 0], bm25: [14, 12.4, 0], results: [31, 27.5, 0], rerank: [31, 50, 0], draft: [-3, 45.8, 1], tune: [14, 54, 0],
  scan: [49, 47, 0], vision: [49, 36, 0], stream: [5.2, 13, -2], sister: [49, 24, 0], fed: [39.4, 24, 0], open: [49, 7, 0], db: [31, 6.2, 0], rewrite: [-3, 12, 0], memory: [-37, 34, 0], loop: [-2, 28, 8], graph: [-26, 53.5, 0], judge: [-18.5, 8, 0], agent: [-37, 13, 0], ports: [31, 50, 0] };
const NAMES = Object.keys(C), CORE = ['box', 'chat', 'model', 'moving'], RAG = [...CORE, 'space', 'embed'];
// فراغ المعاني: 5 مجموعات، وكلمة اعتماد البنكية (LC) قاعدة مع الإجازات لحد ما الموديل يتدرب
const GROUPS = { عقود: [-4, 3.6, 1.5], إجازات: [4, 3.8, -1], جزاءات: [4, -4, 1.5], مالية: [-4, -4, -1], إيميلات: [0.2, -0.2, -2.5] };
const ASK = { renew: [-3.2, 2.9, 3], code: [-4.6, 4.2, 2.6], late: [0.6, 0.4, 0.4], pen: [3.6, -3.4, 3], leave: [3.4, 3.2, 1], lc: [-3.4, -3.6, 1.2], stamp: [-2.4, 0.6, 5], pay: [-4.6, -4.6, 1], law: [0.4, 6.2, 5.6], proj: [-2.4, 3.8, 0], boss: [0.6, -1.2, -0.6], cancel: [0.4, 3.2, 3.6] };
const LCN = 6, PER = 14, NP = 5 * PER + LCN, OLD = NP, NEU = NP + 1, IMG = NP + 2;
const DB = [['النقل', '50 ألف', 'مدير الإدارة'], ['النقل', '200 ألف', 'المدير المالي'], ['الصناعة', '50 ألف', 'رئيس القسم'], ['الصناعة', '200 ألف', 'المدير العام']];
const NODES = [['المخزن', -10.6, 4, 1, 'late'], ['الفرع', -11.6, -1, -1.5, 'late'], ['المصنع', -9.6, -5.4, 1.5, 'late'], ['المورد س', -3.4, -0.6, 0, 'hub'], ['C-2041', 2, -0.8, 2, 'hub'], ['المكتب', 11.2, 4, -1], ['المورد ص', 6.4, 2.2, 0], ['C-1187', 1.6, 4.2, -1.5], ['المعرض', 11.4, -4, 1], ['المورد ع', 6.6, -5, -1], ['C-3302', 1.8, -5.6, 1]];
const EDGES = [[0, 3], [1, 3], [2, 3], [3, 4], [5, 6], [6, 7], [8, 9], [9, 10]];

let S = null, S_used = 0;

/* ---------- الرسم المشترك ---------- */
const off = n => S.off[n] || [0, 0, 0], at = (n, d = [0, 0, 0]) => add3(add3(C[n], off(n)), d);
// لوحة نص على جزء. chat وmoving إحداثياتهم مطلقة، والباقي بالنسبة لنص الجزء
function txt(pn, text, p, { w = 0, h = LH, tone = 'ice', k = 1, fill, line } = {}) {
  if (k <= 0.01) return 0; const id = [pn, text, w, h, tone, fill].join('|'), n = S.used[id] = (S.used[id] || 0) + 1, m = S.cards[id + '#' + n] ||= S.make(pn, text, w, h, tone, fill, line);
  m.visible = true; const c = pn === 'chat' ? C.chat : null; m.position.set(p[0] - (c ? c[0] : 0), p[1] - (c ? c[1] : 0), p[2] - (c ? c[2] : 0)); m.scale.setScalar(k); return m.userData.w;
}
function dot(p, color = ORANGE, r = 0.45) { S.dots.push([p, color, r]); }
const run = (u, t, d, pts, color = ORANGE, r = 0.55) => { if (u > t && u < t + d) dot(along(pts, (u - t) / d), color, r); };
const pour = (u, a, b, pts, color = ORANGE, n = 6, speed = 0.9) => { if (u > a && u < b) for (let i = 0; i < n; i++) dot(along(pts, (u * speed + i / n) % 1), color, 0.36); };
const bad = (u, text, p, t = 1.3) => { if (u > t) txt('moving', text, p, { h: 2.4, tone: 'red', fill: DARKRED, k: sm(u, t, 0.25) * (1 + 0.03 * Math.sin(u * 5)) }); };
const SRC = { model: () => at('model', [0, 0, 5]), space: () => at('space', [-4, 0, 8]), files: () => at('files', [-6, 3, 2]), bm25: () => at('bm25', [-6, 2, 3]), results: () => at('results', [-4, 8, 3]), db: () => at('db', [-6, 0, 3]), sister: () => at('sister', [-4, 0, 6]), open: () => at('open', [-4, 0, 7]), memory: () => at('memory', [6, 0, 3]), graph: () => at('graph', [-4, -5, 3]), rewrite: () => at('rewrite', [-5, 0, 3]) };
// سطور الصندوق: [الوقت, النص, اللون, جاي منين]، وبعدها الرد كلمة كلمة
function talk(u, lines, reply, top = TOP) {
  let y = top; for (const [t, text, tone, from] of lines) {
    const to = [BX, y - LH / 2, ZF], k = sm(u, t, from ? 0.9 : 0.4); y -= PITCH; if (u < t) continue;
    const s = from ? SRC[from]() : [BX, y - 6, 9]; txt('chat', text, along(from ? [s, [mix(s[0], BX, 0.55), Math.max(s[1], to[1]) + 1, 8], to] : [s, to], k), { w: LW, tone, k: 0.35 + 0.65 * k });
  }
  if (!reply) return y; const [t0, text, tone = 'green'] = reply; let x = BX + LW / 2, ty = y - LH / 2; const words = text.split(' ').map(w => w.replace(/_/g, ' ')); if (u > t0 - 1 && u < t0 + words.length * 0.3 + 0.3) S.busy = 1;
  words.forEach((w, i) => { const cw = S.width(w), t = t0 + i * 0.3; if (x - cw < BX - LW / 2 - 0.3) { x = BX + LW / 2; ty -= PITCH; } if (u > t) txt('chat', w, [x - cw / 2, ty, ZF], { tone, k: sm(u, t, 0.2) }); else if (u > t - 0.3) dot(along([[MX + 5, MY, 0], [MX + 1, MY + 7, 3], [-9, MY + 3, 4], [x - cw / 2, ty, ZF]], (u - t + 0.3) / 0.3)); x -= cw + 0.25; }); return ty - PITCH;
}
// بحث: السؤال يتحول لأرقام، ينزل نقطة، وياخد الأقرب
function ask(u, t, name, k = 3, col = ORANGE, quiet) {
  if (u > t - 1 && !quiet) run(u, t - 1, 0.7, [[BX + 6, TOP - 1, 4], [-4, 42, 7], at('embed', [-3, 2.5, 0])], CREAM); if (u < t) return; if (!quiet && S.has('embed')) txt('embed', '0.21   -0.87   0.05   ...', [0, -3.3, 0.6], { h: 1.6, tone: 'cream', k: sm(u, t, 0.2) });
  S.sp.ask = ASK[name]; S.sp.t = u - t; S.sp.hits = S.near[name].slice(0, k); S.sp.col = col;
}
const spaceTag = (u, t, i, text, tone, up = 1.5) => { if (u > t) txt('space', text, add3(S.pts[i], [0, up, 1.2]), { h: 1.5, tone, k: sm(u, t, 0.25) }); };

/* ---------- كل تشغيل: دالة في الوقت u ---------- */
const FX = {
  first(u) { S.pages = 1; talk(u, [[0.3, 'ملف العقد C-2041', 'orange', 'files'], [1.3, 'العقد بيخلص إمتى؟', 'cream']], [2.6, 'يوم 31 مارس']); },
  over(u) { S.pages = 6; for (let i = 0; i < 17; i++) { const t = i * 0.08, y = TOP - i * PITCH - LH / 2, k = sm(u, t, 0.35), out = i > 11; if (u > t) txt('chat', out ? 'مادخلش' : 'ملف عقد', along([SRC.files(), [BX + 9, 10, 8], [BX, y, ZF]], k), { w: LW, tone: out ? 'red' : 'orange' }); } bad(u, 'عدّى حد السياق', [BX + 6, 19.6, 6], 1.5); },
  rag(u) {
    S.sp.split = u - 0.8; if (u < 2.8) S.busyE = 1; ask(u, 5.6, 'renew'); talk(u, [[4.4, 'العقد بيتجدد إزاي؟', 'cream'], [7, 'جزء 1: بند التجديد', 'orange', 'space'], [7.3, 'جزء 2: المدة', 'orange', 'space'], [7.6, 'جزء 3: الإخطار', 'orange', 'space']], [9.4, 'بموافقة كتابية قبل النهاية']);
  },
  code(u) { ask(u, 0.35, 'code', 3, RED); talk(u, [[0, 'هات العقد C-2041', 'cream'], [1, 'عقد C-1187', 'red', 'space'], [1.1, 'عقد C-3302', 'red', 'space'], [1.2, 'عقد C-2960', 'red', 'space']], null); bad(u, 'عقود تانية!', at('space', [0, -9.2, 7])); },
  hybrid(u) {
    ask(u, 2, 'code', 3, ICE); run(u, 1.2, 0.9, [[BX + 6, TOP - 2, 4], [2, 20, 7], at('bm25', [-6, 1, 1])], CREAM); if (u > 2.1) txt('bm25', '', [0, S.row.bm25(0), 0.75], { w: 16.4, h: 2.05, tone: 'orange', fill: 'none' });
    talk(u, [[0.6, 'هات العقد C-2041', 'cream'], [3.6, 'C-2041: بند التجديد', 'orange', 'bm25'], [3.9, 'C-2041: المورد س', 'orange', 'bm25'], [4.6, 'عقد C-1187', 'ice', 'space']], [6.4, 'ده عقد المورد_س']);
  },
  rank(u) { S.res.n = 50 * sm(u, 0.1, 0.9); S.res.tone = 1; talk(u, [[0, 'شروط تجديد C-2041؟', 'cream'], [0.9, 'أول 20 جزء', 'ice', 'results']], [1.4, 'مش لاقي الشروط', 'red']); if (u > 1) txt('results', 'ترتيبه 40', [0, S.barY(39), 2.2], { h: 2, tone: 'orange' }); bad(u, 'الصح تحت الخط', at('results', [0, -12.6, 5]), 1.4); },
  rerank(u) {
    S.res.n = 50; S.res.tone = 1; S.res.up = sm(u, 4.6, 1.4); const I = [3, 17, 39], a = at('results', [0, 8, 2]), b = at('rerank', [0, 0, 4.6]);
    I.forEach((n, i) => { const t = 0.8 + i * 1.2; if (u > t && u < t + 1.15) { S.busyR = 1; const k = sm(u, t, 0.45); txt('moving', `السؤال + جزء ${n + 1}`, along([add3(at('results'), [0, S.barY(n), 3]), a, b], k), { h: 1.9, tone: 'cream' }); if (u > t + 0.55) txt('rerank', ['درجة 0.31', 'درجة 0.12', 'درجة 0.97'][i], [0, -4, 3], { h: 2, tone: i === 2 ? 'green' : 'red' }); } });
    if (u > 6) txt('results', 'بقى الأول', [0, S.barY(0) + 0.1, 2.2], { h: 2, tone: 'orange' }); talk(u, [[0.2, 'شروط تجديد C-2041؟', 'cream'], [6.4, 'بند 12: شروط التجديد', 'orange', 'results'], [6.7, 'باقي الـ 20', 'ice', 'results']], [8.4, 'إخطار كتابي قبلها بشهر']);
  },
  short(u) { ask(u, 0.35, 'late', 3, RED); talk(u, [[0, 'المورد بيتأخر، أعمل إيه؟', 'cream'], [1, 'إيميل: الشحنة اتأخرت', 'red', 'space'], [1.15, 'إيميل: تأخير تاني', 'red', 'space']], null); if (u > 0.9) { S.sp.hi = { [S.near.pen[0]]: ORANGE, [S.near.pen[1]]: ORANGE }; spaceTag(u, 0.9, S.near.pen[0], 'إجراءات الجزاءات', 'orange', 1.7); } bad(u, 'بعيد عن المستند', at('space', [0, -9.2, 7])); },
  hyde(u) {
    ['عند تأخر المورد', 'يوجَّه إنذار كتابي', 'ثم توقَّع غرامة التأخير'].forEach((t, i) => { if (u > 1.4 + i * 0.8) txt('draft', t, [0, 1.4 - i * 2.3, 0.6], { w: 13, h: 2, tone: 'cream', k: sm(u, 1.4 + i * 0.8, 0.3) }); }); if (u > 0.7 && u < 4) S.busy = 1; pour(u, 0.9, 3.6, [at('model', [0, 5, 3]), at('draft', [0, -4, 1])], ICE, 4);
    run(u, 4.2, 0.9, [at('draft', [6, 0, 2]), [5, 50, 4], at('embed', [-3, 2.5, 0])], CREAM); ask(u, 5.2, 'pen', 3, ORANGE, true); if (u > 5.2) txt('embed', '0.64   -0.12   0.33   ...', [0, -3.3, 0.6], { h: 1.6, tone: 'cream' }); if (u > 6.6) txt('draft', 'للبحث بس، مش للرد', [0, -5.9, 1.4], { h: 1.8, tone: 'orange', k: sm(u, 6.6, 0.3) });
    talk(u, [[0.2, 'المورد بيتأخر، أعمل إيه؟', 'cream'], [6.8, 'إجراءات الجزاءات', 'orange', 'space'], [7.1, 'غرامة التأخير', 'orange', 'space']], [8.8, 'إنذار كتابي وبعده غرامة']);
  },
  word(u) { S.sp.tuned = 0; S.sp.ask = ASK.leave; ask(u, 0.35, 'leave', 3, RED); talk(u, [[0, 'المورد طلب فتح اعتماد', 'cream'], [1, 'اعتماد إجازة سنوية', 'red', 'space'], [1.15, 'اعتماد إجازة عارضة', 'red', 'space']], null); S.sp.hi = Object.fromEntries(S.lc.map(i => [i, GREEN])); bad(u, 'اعتماد إجازات!', at('space', [0, -9.2, 7])); },
  tune(u) {
    S.sp.tuned = sm(u, 3.4, 2); [0, 1, 2].forEach(i => { if (u > 0.6 + i * 0.8 && u < 3.6) txt('tune', '', [0, S.row.tune(i), 0.75], { w: 20.4, h: 2.05, tone: 'orange', fill: 'none' }); }); pour(u, 0.8, 3.8, [at('tune', [0, -5, 2]), at('embed', [0, 2.6, 2])], ORANGE, 5); if (u > 0.8 && u < 5) S.busyE = 1;
    S.sp.hi = Object.fromEntries(S.lc.map(i => [i, GREEN])); if (u > 4.6) txt('space', 'اعتماد بنكي', [-3.4, -6.3, 5], { h: 1.6, tone: 'green', k: sm(u, 4.6, 0.3) }); ask(u, 6.6, 'lc', 3, GREEN); talk(u, [[5.4, 'المورد طلب فتح اعتماد', 'cream'], [8, 'الاعتماد المستندي', 'orange', 'space']], [9.6, 'تعهد دفع من البنك']);
  },
  scan(u) { ask(u, 0.35, 'stamp', 1, RED); talk(u, [[0, 'العقد مختوم؟', 'cream']], [0.9, 'مش لاقي', 'red']); bad(u, 'صورة، مفيهاش نص', at('scan', [0, -6.4, 3]), 0.9); },
  vision(u) {
    pour(u, 0.6, 2.6, [at('scan', [0, -4, 1]), at('vision', [0, 2, 1])], CREAM, 5); if (u > 0.6 && u < 3.4) S.busyV = 1; S.sp.img = sm(u, 2.6, 1.2); S.sp.imgFrom = add3(at('vision', [-4, -2, 0]), at('space').map(v => -v)); if (u > 3.8) spaceTag(u, 3.8, IMG, 'صفحة 9: صورة', 'orange', 2.2);
    ask(u, 5.4, 'stamp', 1, ORANGE); if (u >= 5.4) S.sp.hits = [IMG]; talk(u, [[4.2, 'العقد مختوم؟', 'cream'], [6.8, 'صورة: صفحة 9', 'orange', 'space']], [8.4, 'أيوه، الختم في_صفحة_9']);
  },
  stale(u) { S.fileNew = 1; ask(u, 0.35, 'pay', 1, RED); if (u >= 0.35) S.sp.hits = [OLD]; S.sp.hi = { [OLD]: RED }; spaceTag(u, 0.4, OLD, 'الدفع: 30 يوم', 'red', -1.5); txt('files', 'الدفع: 60 يوم', [6, 3.6, 2.6], { h: 2, tone: 'green' }); talk(u, [[0, 'شروط الدفع إيه؟', 'cream'], [0.8, 'الدفع: 30 يوم', 'red', 'space']], [1.3, 'بعد 30 يوم', 'red']); bad(u, 'الـ index بتاع امبارح', at('space', [0, -9.2, 7]), 1.3); },
  stream(u) {
    S.fileNew = 1; const P = [at('files', [6, 4, 2]), at('stream', [-0.6, -6, 1]), at('stream', [0, 3, 1]), add3(at('space'), S.pts[NEU])]; txt('files', 'الدفع: 60 يوم', [6, 3.6, 2.6], { h: 2, tone: 'green' }); if (u > 0.8 && u < 2.8) txt('moving', 'الجزء اللي اتغير', along(P, sm(u, 0.8, 2)), { h: 1.7, tone: 'green', k: 1 - 0.5 * sm(u, 2.2, 0.6) });
    S.sp.old = 1 - sm(u, 2.6, 0.5); S.sp.neu = sm(u, 2.8, 0.5); S.sp.hi = { [OLD]: RED, [NEU]: GREEN }; spaceTag(u, 3.1, NEU, 'الدفع: 60 يوم', 'green', -1.5); ask(u, 5.2, 'pay', 1, GREEN); if (u >= 5.2) S.sp.hits = [NEU]; talk(u, [[4, 'شروط الدفع إيه؟', 'cream'], [6.4, 'الدفع: 60 يوم', 'orange', 'space']], [8, 'بعد 60 يوم']);
  },
  locked(u) { const e = at('sister'); for (let i = 0; i < 5; i++) { const k = Math.min(1, (u * 0.9 + i / 5) % 1.25); dot([e[0] - 1 - k * 4.7, e[1] + (i - 2) * 1.7, 3], k > 0.98 ? RED : ORANGE, 0.42); } talk(u, [[0, 'تجربتهم مع المورد س؟', 'cream']], [0.8, 'مفيش بيانات', 'red']); bad(u, 'ممنوع تخرج', at('sister', [0, -7.4, 5]), 0.9); },
  fed(u) {
    const go = [[BX + 6, TOP - 1, 4], [2, 38, 6], at('fed', [-3, 0, 2]), at('fed', [2, 0, 1]), at('sister', [-1, 1, 3])]; if (u > 1 && u < 3) txt('moving', 'السؤال بس', along(go, sm(u, 1, 2)), { h: 1.7, tone: 'cream' }); S.sis = u - 3; if (u > 4.4 && u < 5) txt('fed', 'مسموح', [0, -4.4, 1.2], { h: 1.8, tone: 'green' });
    talk(u, [[0.3, 'تجربتهم مع المورد س؟', 'cream'], [4.6, 'ملخص: 3 تأخيرات', 'orange', 'sister']], [6.4, 'اتأخر عندهم 3_مرات']);
  },
  outside(u) { ask(u, 0.35, 'law', 0, RED); talk(u, [[0, 'القانون بيقول إيه؟', 'cream']], [1, 'مش عندي', 'red']); bad(u, 'مش في أي ملف', at('space', [0, -9.2, 7]), 1); },
  open(u) { run(u, 1, 1.4, [[BX + 6, TOP - 1, 4], [2, 38, 6], at('open', [-2, 1, 4])], CREAM); S.pub = u - 2.4; talk(u, [[0.3, 'القانون بيقول إيه؟', 'cream'], [3.8, 'نص المادة', 'orange', 'open'], [4.1, 'المصدر: قانون منشور', 'orange', 'open']], [5.8, 'ده نص المادة، ومعاه مصدره']); },
  cut(u) {
    const p = at('space', [0, 0, 8.6]); txt('moving', 'الشركة: النقل', add3(p, [-1.5, 4.6 + sm(u, 0.1, 0.6), 0]), { h: 2, tone: 'ice' }); txt('moving', 'الشركة: الصناعة', add3(p, [2, 1.6, 0]), { h: 2, tone: 'ice' }); txt('moving', '50 ألف: رئيس القسم', add3(p, [-1, -1.8 - sm(u, 0.1, 0.6), 0]), { h: 2, tone: 'red', fill: DARKRED }); txt('moving', '50 ألف: مدير الإدارة', add3(p, [1.5, -5 - sm(u, 0.1, 0.6), 0]), { h: 2, tone: 'ice' });
    talk(u, [[0, 'مين يعتمد 50 ألف؟', 'cream'], [0.6, '50 ألف: رئيس القسم', 'red', 'space']], [1.2, 'رئيس القسم', 'red']); bad(u, 'ده في شركة تانية', [BX + 2, 24, 6], 1.4);
  },
  sql(u) { if (u > 0.9 && u < 2) S.busy = 1; if (u > 1.4 && u < 3) txt('moving', 'استعلام: النقل، 50 ألف', along([[MX, MY, 6], [3, 32, 8], at('db', [0, 7.6, 3])], sm(u, 1.4, 1)), { h: 1.9, tone: 'orange' }); if (u > 3) txt('db', '', [0, S.row.db(0), 0.75], { w: 19.4, h: 2.05, tone: 'green', fill: 'none' }); talk(u, [[0.3, 'مين يعتمد 50 ألف؟', 'cream'], [3.6, 'النقل: مدير الإدارة', 'orange', 'db']], [5.4, 'مدير الإدارة عندكم']); },
  follow(u) { talk(u, [[-1, 'مين يعتمد 50 ألف؟', 'cream'], [-1, 'مدير الإدارة', 'green'], [0.1, 'طب ولو 200؟', 'cream']], [1.1, '200 إيه؟', 'red']); if (u > 0.5) txt('moving', 'البحث عن: "200"', along([[BX + 6, 34, 5], at('db', [0, 9.4, 3])], sm(u, 0.5, 0.6)), { h: 2, tone: 'red', fill: DARKRED }); bad(u, 'سؤال ناقص', at('db', [0, -8, 3]), 1.3); },
  rewrite(u) {
    talk(u, [[-1, 'مين يعتمد 50 ألف؟', 'cream'], [-1, 'مدير الإدارة', 'green'], [0.3, 'طب ولو 200؟', 'cream'], [5.8, 'النقل: المدير المالي', 'orange', 'db']], [7.4, 'المدير المالي']); pour(u, 0.9, 2.4, [[BX + 6, 33, 4], [-9, 22, 6], at('rewrite', [-5, 2, 1])], CREAM, 5); S.rw = sm(u, 2.4, 0.4); if (u > 1.4 && u < 2.8) S.busy = 1;
    run(u, 3.6, 1, [at('rewrite', [7, -1.6, 2]), at('db', [-4, -9, 4]), at('db', [-4, S.row.db(1), 2])], GREEN); if (u > 4.6) txt('db', '', [0, S.row.db(1), 0.75], { w: 19.4, h: 2.05, tone: 'green', fill: 'none' });
  },
  newchat(u) { talk(u, [[0, 'شات جديد', 'ice'], [0.3, 'كمّل على العقد', 'cream']], [0.9, 'مين حضرتك؟ وأنهي عقد؟', 'red']); bad(u, 'السياق فاضي', [BX, 24, 6], 1.5); },
  memory(u) {
    const M = ['منى، المشتريات', 'شركة النقل', 'العقد C-2041']; if (u < 3.6) talk(u, M.map((t, i) => [-1, t, 'cream']), null); M.forEach((t, i) => { const k = sm(u, 0.8 + i * 0.6, 0.8); S.mem[i] = k > 0.95 ? 1 : 0; if (k > 0 && k <= 0.95) txt('moving', t, along([[BX, TOP - i * PITCH - 1, 5], [-27, 38, 7], at('memory', [0, S.row.memory(i), 2])], k), { h: 1.7, tone: 'orange' }); });
    if (u > 3.6) talk(u, [[3.7, 'شات جديد', 'ice'], [4, 'كمّل على العقد', 'cream'], [5.2, 'منى، المشتريات', 'orange', 'memory'], [5.5, 'العقد C-2041', 'orange', 'memory']], [7.2, 'أهلًا منى، نكمل C-2041']);
  },
  hop(u) { ask(u, 0.35, 'proj', 1, ORANGE); talk(u, [[0, 'مدير مشروع العقد؟', 'cream'], [0.9, 'المشروع: المخزن', 'orange', 'space']], [1.4, 'المدير مش مكتوب', 'red']); bad(u, 'نص الإجابة بس', at('space', [0, -9.2, 7]), 1.4); },
  multi(u) {
    const two = u > 5; txt('loop', two ? 'بحث 2 من 5' : 'بحث 1 من 5', [0, -9.6, 1.6], { h: 2.2, tone: 'orange' }); if (u < 8.6) for (let i = 0; i < 10; i++) { const v = S.loop.getPointAt((u / 4.4 + i / 10) % 1); dot([v.x, v.y, v.z], ORANGE, 0.34); }
    if (two) ask(u, 6, 'boss', 1, GREEN); else ask(u, 1.4, 'proj', 1, ORANGE); talk(u, [[0.3, 'مدير مشروع العقد؟', 'cream'], [2.8, 'المشروع: المخزن', 'orange', 'space'], [4.4, 'بحث: مدير المخزن؟', 'ice', 'model'], [7.4, 'المدير: سامح', 'orange', 'space']], [9, 'سامح، مشروع_المخزن']);
  },
  pieces(u) { ask(u, 0.3, 'proj', 3, RED); talk(u, [[0, 'المشترك بين المتأخرين؟', 'cream'], [0.8, 'المخزن: متأخر', 'red', 'space'], [0.9, 'الفرع: متأخر', 'red', 'space'], [1, 'المصنع: متأخر', 'red', 'space']], null); bad(u, 'العلاقة مش مكتوبة', at('space', [0, -9.2, 7]), 1.3); },
  graph(u) {
    S.gr = { grow: sm(u, 0.6, 2.6), walk: u - 5 }; pour(u, 0.4, 3.2, [at('space', [0, 6, 2]), at('graph', [6, -7, 2]), at('graph', [0, 0, 2])], ICE, 8); if (u > 7) txt('graph', 'كلهم مع المورد س', [-3.4, -7.9, 2.5], { h: 2.2, tone: 'orange', k: sm(u, 7, 0.3) });
    talk(u, [[3.8, 'المشترك بين المتأخرين؟', 'cream'], [7.2, 'العلاقة: المورد س', 'orange', 'graph']], [8.8, 'كلهم مورد_منى: C-2041']);
  },
  made(u) { ask(u, 0.35, 'cancel', 1, RED); talk(u, [[0, 'نلغي من غير إنذار؟', 'cream'], [0.9, 'بند 9: التعديلات', 'red', 'space']], [1.3, 'أيوه، ينفع', 'red']); bad(u, 'مفيش بند كده', at('space', [0, -9.2, 7]), 1.4); },
  judge(u) {
    ask(u, 1, 'cancel', 1, u > 4 ? RED : ORANGE); const no = u > 5.2; [[2.2, 'أيوه', 'green'], [3.6, 'لأ', 'red'], [4.8, 'لأ', 'red']].forEach(([t, a, c], i) => { if (u > t) txt('judge', a, [-7, S.row.judge(i), 0.8], { w: 3.6, h: 1.7, tone: c, k: sm(u, t, 0.25) }); }); if (u > 1.6 && u < 5.4) S.busy = 1; pour(u, 2, 5, [[BX, 24, 4], at('judge', [2, 4.4, 2])], CREAM, 4);
    if (!no) talk(u, [[0, 'نلغي من غير إنذار؟', 'cream'], [1.6, 'بند 9: التعديلات', 'orange', 'space']], [2.4, 'أيوه، ينفع', 'red']); else talk(u, [[-1, 'نلغي من غير إنذار؟', 'cream']], [6, 'مش لاقي بند بيسمح بده']);
  },
  fixed(u) { const P = [at('model', [0, 0, 6]), at('space', [0, 0, 8]), at('db', [0, 0, 3]), at('graph', [0, -4, 4]), at('model', [0, 0, 6])]; ['space', 'db', 'graph'].forEach((n, i) => txt('moving', String(i + 1), at(n, n === 'graph' ? [9, -5.8, 4] : n === 'space' ? [-6, 6, 8.4] : [-8.6, 6.4, 3]), { w: 2.8, h: 2.8, tone: 'orange' })); for (let i = 0; i < 14; i++) dot(along(P, (u * 0.35 + i / 14) % 1), RED, 0.36); talk(u, [[0, 'قارن المورد بـ 3 بدايل', 'cream']], [0.9, 'لقيت عقد_واحد بس', 'red']); bad(u, 'نفس الترتيب لكل سؤال', [-2, 21, 9], 1.3); },
  agent(u) {
    const T = [['space', 'العروض: 3 موردين'], ['graph', 'التأخيرات: 3 مشاريع'], ['db', 'الحد: المدير المالي']]; S.plan = Math.min(4, Math.floor(Math.max(0, u - 0.6) / 2.2) + 1); if (u < 9) S.busy = 1; T.forEach(([n], i) => { const t = 1 + i * 2.2; pour(u, t, t + 1.1, [at('model', [0, 0, 6]), at(n, [0, 0, n === 'space' ? 8 : 3])], ORANGE, 5, 1.2); pour(u, t + 1.1, t + 1.9, [at(n, [0, 0, n === 'space' ? 8 : 3]), at('model', [0, 0, 6])], GREEN, 5, 1.2); }); if (u > 1.2) { ask(u, 1.2, 'renew', 3, ORANGE, true); }
    talk(u, [[0.2, 'قارن المورد بـ 3 بدايل', 'cream'], ...T.map(([n, t], i) => [2.4 + i * 2.2, t, 'orange', n])], [9.2, 'المقارنة جاهزة بالمصادر']);
  },
  broke(u) { S.res.n = 50; S.res.stop = 1; S.swap = 1; txt('rerank', 'وصل: "ممتاز"', [0, -3.4, 4.6], { h: 2, tone: 'red', fill: DARKRED }); txt('results', 'مستني رقم', [0, 4, 3], { h: 2, tone: 'ice' }); talk(u, [[0, 'شروط تجديد C-2041؟', 'cream']], null); bad(u, 'الترتيب وقف', at('results', [0, -3, 5]), 0.8); bad(u, 'مفيش رد', [BX, 30, 5], 1.3); },
  ports(u) {
    S.res.n = 50; S.res.up = sm(u, 5, 1); S.res.tone = 1; S.swap = u < 1.2 ? 1 : 0; S.slide = u < 2.6 ? Math.sin(Math.PI * sm(u, 0.6, 2)) : 0; pour(u, 3, 6, [at('ports', [0, 7, 1]), at('ports', [0, 0, 2]), at('ports', [0, -6, 1])], GREEN, 7); if (u > 2.6 && u < 5.4) S.busyR = 1; if (u > 3.4) txt('rerank', 'درجة 0.97', [0, 0, 4.6], { h: 2, tone: 'green' });
    talk(u, [[0.2, 'شروط تجديد C-2041؟', 'cream'], [6.2, 'بند 12: شروط التجديد', 'orange', 'results']], [7.8, 'إخطار كتابي قبلها بشهر']);
  },
  // الجراف اتسحب: نفس سؤال آخر خطوة، والتأخيرات ناقصة
  nograph(u) { S.res.n = 50; S.res.up = 1; S.res.tone = 1; S.plan = 4; ask(u + 9, 2, 'renew', 3, ORANGE, true); talk(u, [[-1, 'أجدد ولا لأ؟', 'cream'], [-1, 'بند 12: شروط التجديد', 'orange'], [-1, 'الحد: المدير المالي', 'orange'], [-1, 'العروض: 3 موردين', 'orange'], [0.4, 'التأخيرات: مش لاقيها', 'red']], [1.1, 'شكله كويس، جدّدي', 'red']); bad(u, 'محدش قال لها إنه بيتأخر', [BX + 2, 21, 6], 2.2); },
  whole(u) {
    S.res.n = 50; S.res.up = 1; S.res.tone = 1; S.gr = { grow: 1, walk: u - 4 }; S.sp.img = 1; S.plan = Math.min(4, 1 + Math.floor(u / 2.6)); S.sis = u - 6; S.pub = u - 7; ask(u, 2, 'renew', 3, ORANGE, true); if (u > 1 && u < 11) S.busy = 1;
    if (u > 6) txt('db', '', [0, S.row.db(1), 0.75], { w: 19.4, h: 2.05, tone: 'green', fill: 'none' }); talk(u, [[0.2, 'أجدد ولا لأ؟', 'cream'], [3.4, 'بند 12: شروط التجديد', 'orange', 'results'], [5.4, 'التأخيرات: 3 مشاريع', 'orange', 'graph'], [7, 'الحد: المدير المالي', 'orange', 'db'], [8.4, 'العروض: 3 موردين', 'orange', 'space']], [11, 'القرار ليكي']);
  },
};

/* ---------- الحلقات ---------- */
const START = { tag: 'أبسط حل', say: 'منى أول أسبوع ليها، وكل سؤال بتسأله بيكسر الـ AI.', fx: 'first', loop: 8, see: [...CORE, 'files'], focus: ['files'], about: { name: 'موديل وملف', what: 'منى بعتت ملف العقد مع السؤال، والموديل رد منه.', cause: 'الموديل بيقرا كل اللي في الـ Context Window، وبعدها يكتب الرد.' } };
// كل حلقة: p التشغيل اللي بيكشف العطل، وf الإضافة. add الجزء الجديد، see اللي ظاهر، off أجزاء بتقرب في المشهد ده بس
const NEAR = { results: [-17, 0, 0], rerank: [-17, 0, 0], ports: [-17, 0, 0] }, TOOLS = { graph: [36, -6, 0], db: [-17, 2.6, 0], agent: [18, -3.4, 0] };
const LINKS = [
  { tag: 'Standard', add: ['space', 'embed'], p: { see: [...CORE, 'files'], say: 'جاوب! بس الملفات كترت، وعدّت الحد الأقصى.', fx: 'over', focus: ['box', 'files'], about: ['مشكلة: الملفات أكبر من الحد', 'ملفات كتير مادخلتش.', 'الـ Context Window ليها حد أقصى من النص.'] },
    f: { see: [...RAG, 'files'], say: 'نقسم الملفات، ونبعت أقرب أجزاء بس. طب أقرب يعني صح؟', fx: 'rag', loop: 14, focus: ['space', 'embed'], about: 'space' } },
  { tag: 'Hybrid', add: ['bm25'], p: { see: RAG, say: 'سألت عن رقم عقد، فرجّع عقود تانية شبهه.', fx: 'code', focus: [], about: ['مشكلة: الرقم ضاع', 'رجّع عقود معناها قريب، مش العقد المطلوب.', 'الـ Embedding بيمثل المعنى العام، وممكن يضيّع الأكواد.'] },
    f: { see: [...RAG, 'bm25'], say: 'بحث بالمعنى، وبحث بالكلمة نفسها، وندمج النتيجتين.', fx: 'hybrid', loop: 11, focus: ['bm25'], keep: ['space'], about: 'bm25' } },
  { tag: 'Reranker', add: ['rerank'], with: ['results'], off: NEAR, p: { see: CORE, say: 'الجزء الصح موجود، بس ترتيبه 40، وبنبعت أول 20.', fx: 'rank', focus: ['results'], about: ['مشكلة: الترتيب مش دقيق', 'الجزء الصح ترتيبه 40، فماوصلش للموديل.', 'كل جزء اتحسبت أرقامه لوحده، قبل ما السؤال يتكتب.'] },
    f: { see: [...CORE, 'rerank', 'results'], say: 'موديل تاني يقرا السؤال مع كل جزء، ويعيد الترتيب.', fx: 'rerank', loop: 13, focus: ['rerank'], keep: ['results'], about: 'rerank' } },
  { tag: 'HyDE', add: ['draft'], p: { see: RAG, say: 'سؤال قصير بالعامية، والمستند رسمي طويل. فطلعوا بعيد.', fx: 'short', focus: [], about: ['مشكلة: السؤال مش شبه المستند', 'رجّع إيميلات، والمستند الصح بعيد.', 'السؤال قصير وعامي، والمستند طويل ورسمي، فأرقامهم مختلفة.'] },
    f: { see: [...RAG, 'draft'], say: 'خلّيناه يألّف إجابة، عشان يعرف يدوّر على الصح.', fx: 'hyde', loop: 13.5, focus: ['draft'], keep: ['space', 'embed'], about: 'draft' } },
  { tag: 'Domain-Specific', add: ['tune'], p: { see: RAG, say: 'طلبت اعتماد بنكي، فرجّع اعتماد إجازات! أقرب، ومش صح.', fx: 'word', focus: [], about: ['مشكلة: معنى عام للكلمة', 'فهم "اعتماد" بمعناها الشائع.', 'موديل الـ Embedding متدرب على نصوص عامة.'] },
    f: { see: [...RAG, 'tune'], say: 'نكمّل تدريبه على لغة المالية والعقود.', fx: 'tune', loop: 13.5, focus: ['tune'], keep: ['space', 'embed'], about: 'tune' } },
  { tag: 'Multi-Modal', add: ['vision'], with: ['scan'], off: { scan: [-18, -3, 0], vision: [-18, -8, 0] }, p: { see: RAG, say: 'العقد متصور، فمفيش نص يدوّر فيه.', fx: 'scan', focus: ['scan'], about: ['مشكلة: الصفحة صورة', 'سألت عن الختم، ومالقاش حاجة.', 'الملف السكان بكسلات، والبحث بيتعامل مع حروف.'] },
    f: { see: [...RAG, 'scan', 'vision'], say: 'الصور والنصوص يتحولوا لأرقام تتقارن ببعضها.', fx: 'vision', loop: 12.5, focus: ['vision'], keep: ['scan', 'space'], about: 'vision' } },
  { tag: 'Streaming', add: ['stream'], p: { see: [...RAG, 'files'], say: 'الملف اتعدل الصبح، والـ index محسوب امبارح.', fx: 'stale', focus: ['files'], keep: ['space'], about: ['مشكلة: معلومة قديمة', 'رد بـ 30 يوم، والشرط بقى 60.', 'الـ Embeddings اتحسبت قبل التعديل واتخزنت.'] },
    f: { see: [...RAG, 'files', 'stream'], say: 'الجزء اللي يتغير يتحسب من جديد لحظتها.', fx: 'stream', loop: 12, focus: ['stream'], keep: ['space', 'files'], about: 'stream' } },
  { tag: 'Federated', add: ['fed'], with: ['sister'], off: { sister: [-25, 4, 0], fed: [-28.6, 4, 0] }, p: { see: CORE, say: 'الإجابة عند الشركة الشقيقة، وملفاتها ممنوع تتنقل.', fx: 'locked', focus: ['sister'], about: ['مشكلة: بيانات ممنوع تتنقل', 'الإجابة موجودة، ومش قادرين نجيبها.', 'عشان تدخل الـ index بتاعنا لازم نسخة منها تخرج.'] },
    f: { see: [...CORE, 'sister', 'fed'], say: 'سألنا ملفاتهم السرية من غير ما تخرج من عندهم.', fx: 'fed', loop: 10, focus: ['fed'], keep: ['sister'], about: 'fed' } },
  { tag: 'ODQA', add: ['open'], off: { open: [-33, 21, 0] }, p: { see: RAG, say: 'سألت عن القانون، وده مش في أي ملف عندنا.', fx: 'outside', focus: [], about: ['مشكلة: السؤال بره الملفات', 'مفيش جزء قريب من السؤال.', 'البحث مابيرجّعش غير من اللي دخل الـ index.'] },
    f: { see: [...CORE, 'open'], say: 'نضيف مصادر عامة كبيرة، ومع كل جزء مصدره.', fx: 'open', loop: 10, focus: ['open'], about: 'open' } },
  { tag: 'Knowledge-Enhanced', add: ['db'], off: { db: [-16, 22, 0] }, p: { see: RAG, say: 'الجدول اتقسم، والرقم اتفصل عن اسم الشركة.', fx: 'cut', focus: [], about: ['مشكلة: الجدول اتقطع', 'رد برئيس القسم، وده في شركة تانية.', 'معنى الرقم جاي من صفه وعموده، والتقسيم فصلهم.'] },
    f: { see: [...CORE, 'db'], say: 'الجدول يفضل بصفوفه وأعمدته، والموديل يكتب استعلام.', fx: 'sql', loop: 9.5, focus: ['db'], about: 'db' } },
  { tag: 'Contextual', add: ['rewrite'], off: { db: [-16, 22, 0] }, p: { see: [...CORE, 'db'], say: 'كتبت: طب ولو 200؟ والبحث مش عارف 200 إيه.', fx: 'follow', focus: ['chat'], keep: ['box', 'db'], about: ['مشكلة: السؤال ناقص', 'الرسالة لوحدها مفيهاش 200 إيه.', 'البحث بياخد آخر رسالة بس، مش المحادثة.'] },
    f: { see: [...CORE, 'db', 'rewrite'], say: 'الموديل يعيد كتابة السؤال كامل من المحادثة.', fx: 'rewrite', loop: 11.5, focus: ['rewrite'], keep: ['db', 'box'], about: 'rewrite' } },
  { tag: 'Memory', add: ['memory'], p: { see: CORE, say: 'شات جديد تاني يوم، فنسي منى والعقد.', fx: 'newchat', focus: ['box'], about: ['مشكلة: شات جديد فاضي', 'سألها هي مين وأنهي عقد.', 'المحادثة بتتبعت للموديل طول ما هي مفتوحة بس.'] },
    f: { see: [...CORE, 'memory'], say: 'هو ما افتكرهاش، إحنا اللي فكّرناه.', fx: 'memory', loop: 11, focus: ['memory'], about: 'memory' } },
  { tag: 'Multi-Step', add: ['loop'], p: { see: RAG, say: 'لقى اسم المشروع، واسم المدير في ملف تاني.', fx: 'hop', focus: [], about: ['مشكلة: بحث واحد مايكفيش', 'العقد فيه اسم المشروع بس.', 'السؤال التاني مايتكتبش غير لما نعرف نتيجة الأول.'] },
    f: { see: [...RAG, 'loop'], say: 'نتيجة أول بحث تدخل في سؤال البحث التاني.', fx: 'multi', loop: 13, focus: ['loop'], keep: ['space', 'embed'], about: 'loop' } },
  { tag: 'Graph', add: ['graph'], off: { graph: [36, -6, 0] }, p: { see: RAG, say: '3 أجزاء منفصلة، ومفيش جزء مكتوب فيه العلاقة.', fx: 'pieces', focus: [], about: ['مشكلة: العلاقة مش مكتوبة', 'لقى المشاريع، ومالقاش المشترك بينها.', 'البحث بيرجّع أجزاء منفصلة، من غير علاقات.'] },
    f: { see: [...CORE, 'space', 'graph'], say: 'نمشي على العلاقات: المتأخرين كلهم عند مورد منى!', fx: 'graph', loop: 13, focus: ['graph'], about: 'graph' } },
  { tag: 'Self-RAG', add: ['judge'], p: { see: RAG, say: 'البحث بيرجّع أقرب حاجة دايمًا، حتى لو الإجابة مش موجودة.', fx: 'made', focus: [], about: ['مشكلة: رد من غير سند', 'كتب "ينفع"، ومفيش بند بيقول كده.', 'البحث بيرجّع أقرب أجزاء دايمًا، حتى لو الإجابة مش موجودة.'] },
    f: { see: [...RAG, 'judge'], say: 'يقيّم شغله قبل الرد: الكلام ده مسنود؟', fx: 'judge', loop: 11, focus: ['judge'], keep: ['box'], about: 'judge' } },
  { tag: 'Agentic', add: ['agent'], off: TOOLS, p: { see: [...CORE, 'space', 'db', 'graph'], say: 'الطلب محتاج خطة، والكود ماشي بترتيب ثابت.', fx: 'fixed', focus: ['model'], keep: ['space', 'db', 'graph'], about: ['مشكلة: ترتيب ثابت', 'المقارنة محتاجة خطوات مختلفة.', 'ترتيب استخدام المصادر مكتوب في الكود.'] },
    f: { see: [...CORE, 'space', 'db', 'graph', 'agent'], say: 'الموديل يختار الأداة، يقرا النتيجة، ويقرر اللي بعدها.', fx: 'agent', loop: 13, focus: ['agent'], keep: ['space', 'db', 'graph', 'box'], about: 'agent' } },
  { tag: 'Modular', add: ['ports'], off: NEAR, p: { see: [...CORE, 'rerank', 'results'], say: 'بدّلنا الـ Reranker، فاللي بعده وقف.', fx: 'broke', focus: ['rerank'], keep: ['results'], about: ['مشكلة: تبديل جزء وقّف الباقي', 'الجديد رجّع كلمة بدل رقم.', 'كل جزء معتمد على تفاصيل اللي قبله.'] },
    f: { see: [...CORE, 'rerank', 'results', 'ports'], say: 'كل جزء ليه مدخلات ومخرجات متفق عليها.', fx: 'ports', loop: 12, focus: ['ports'], keep: ['rerank', 'results'], about: 'ports' } },
];
const END = { tag: 'النظام كامل', say: 'كل حاجة قدام منى بمصدرها. والقرار ليها.', fx: 'whole', loop: 16, see: NAMES, focus: [], about: { name: 'النظام كامل', what: 'البند والتأخيرات والحد والبدايل، وكل معلومة بمصدرها.', cause: 'شيل أي جزء، يرجع العطل بتاعه. ومفيش شركة لازم تركّبهم كلهم: ابدأ بالعطل اللي عندك.' } };
function plan() {
  const steps = [], on = new Set([...CORE, 'files']), about = a => Array.isArray(a) ? { name: a[0], what: a[1], cause: a[2] } : a;
  const add = (d, x = {}) => { const { see, focus, off: o, ...r } = { ...d, ...x }; for (const n of see) if (!on.has(n)) throw new Error(`${d.fx}: ${n} لسه ماظهرش`); steps.push({ glass: true, ...r, about: about(r.about), off: o || {}, explode: { ...(o || {}), ...(r.explode || {}) }, focus: focus.length ? [...new Set([...focus, 'chat', 'moving'])] : [], hide: NAMES.filter(n => !see.includes(n)) }); };
  add(START);
  for (const l of LINKS) { const w = l.with || [], o = l.off || {}; w.forEach(n => on.add(n)); add(l.p, { tag: l.tag, off: o, see: [...l.p.see, ...w], explode: Object.fromEntries(l.add.map(n => [n, add3(o[n] || [0, 0, 0], [0, 0, 15])])) }); l.add.forEach(n => on.add(n)); add(l.f, { off: o }); }
  for (const n of NAMES) if (!on.has(n)) throw new Error('جزء مالوش حلقة: ' + n); add(END); return steps;
}

// آخر خطوة: الجزء اللي يتسحب بالإيد، العطل بتاعه يرجع. ولو رجع قريب من مكانه يركب لوحده والنظام يشتغل
const TORN = { space: 'over', embed: 'over', bm25: 'code', rerank: 'rank', results: 'rank', draft: 'short', tune: 'word', vision: 'scan', stream: 'stale', fed: 'locked', sister: 'locked', open: 'outside', db: 'cut', rewrite: 'follow', memory: 'newchat', loop: 'hop', graph: 'nograph', judge: 'made', agent: 'fixed', ports: 'broke' };
let gone = null, goneT = 0, back = 0, still = {};
function tear(ctx, on) {
  let out = null; if (on) for (const [n, p] of Object.entries(ctx.parts)) {
    if (!p.moved) { delete still[n]; continue; } const k = still[n] ??= { p: p.pivot.position.clone(), t: 0 }, d = p.pivot.position.distanceTo(p.home);
    if (k.p.distanceTo(p.pivot.position) > 0.1) { k.p.copy(p.pivot.position); k.t = 0; } else k.t += ctx.dt;
    if (d < 4) { if (k.t > 0.35) p.moved = false; } else if (TORN[n] && (!out || n === gone)) out = n;
  } else still = {};
  if (out !== gone) { if (gone) back = ctx.stepT; gone = out; goneT = 0; } else goneT += ctx.dt; if (back > ctx.stepT) back = 0;
}

const model = {
  title: 'ليه الـ RAG بقى 16 نوع؟',
  size: 0.72, apartAll: true, stepsName: ['الأنواع', 'نوع'],
  infoTitles: [['what', 'اللي حصل'], ['cause', 'السبب'], ['how', 'بيشتغل إزاي'], ['use', 'بيستخدم في إيه'], ['tools', 'أدوات']],
  // الاستخدامات والأدوات من الصورة اللي بعتها صاحب الفكرة، بعد تصحيح الأسامي اللي قفلت أو مكتوبة غلط
  info: {
    box: { name: 'Context Window', how: 'كل النص اللي الموديل بيقراه قبل الرد، وليه حد أقصى.' }, chat: 'box', files: { name: 'ملفات الشركة', how: 'عقود وسياسات وتقارير. بتتقسم أجزاء، اسمها Chunks.' },
    model: { name: 'الموديل', how: 'يقرا اللي في الـ Context Window، ويكتب الرد كلمة كلمة.' },
    space: { name: 'Standard RAG', how: 'كل جزء يتحول لأرقام بتمثل معناه. السؤال كمان، والأقرب يتبعت. RAG-Sequence: نفس المستند للرد كله. RAG-Token: ممكن مستند مختلف لكل Token.', use: 'أسئلة وأجوبة عامة، وأول تطبيقات RAG.', tools: 'Hugging Face Transformers، RAG من Facebook، LangChain.' }, embed: { name: 'موديل Embedding', how: 'يحوّل النص لقايمة أرقام. المعنى القريب أرقامه قريبة.' },
    bm25: { name: 'Hybrid RAG', how: 'BM25 بيطابق الكلمات نفسها، والكلمة النادرة وزنها أعلى. وبعدها ندمج مع بحث المعنى.', use: 'أسئلة معقدة، وبحث محتاج الكلمة والمعنى.', tools: 'Elasticsearch مع kNN، FAISS.' },
    results: { name: 'نتايج البحث', how: '150 جزء مرتبين. مرسوم أول 50، وأول 20 بس بيوصلوا للموديل.' }, rerank: { name: 'Reranker', how: 'ياخد السؤال والجزء مع بعض ويدّي درجة. أدق وأبطأ، فبيشتغل على نتايج البحث بس.', use: 'زيادة عن الـ 16. بيتحط بعد أي بحث.' },
    draft: { name: 'HyDE', how: 'الموديل يكتب إجابة افتراضية، وندوّر بأرقامها. ممكن تكون غلط، فمابتظهرش في الرد.', use: 'أسئلة معناها مش مباشر، وبحث في مجالات ضيقة.', tools: 'Transformers، Haystack Pipelines.' },
    tune: { name: 'Domain-Specific RAG', how: 'Fine-tuning: نكمّل التدريب على أسئلة ومستندات من المجال نفسه.', use: 'بحث قانوني، دعم التشخيص الطبي، تحليل مالي.', tools: 'LexPredict، أدوات Financial NLP، Merative (كانت Watson Health).' },
    scan: { name: 'صفحة سكانر', how: 'صورة بكسلات، مفيهاش حروف يتدوّر فيها.' }, vision: { name: 'Multi-Modal RAG', how: 'موديل متدرب على صور ونصوص مع بعض، فأرقامهم تتقارن.', use: 'وصف الصور، تلخيص الفيديو، مساعد بيفهم صور وصوت.', tools: 'CLIP، TensorFlow Hub، مكتبات PyTorch.' },
    stream: { name: 'Streaming RAG', how: 'كل تعديل يتبعت لحظتها، والجزء اللي اتغير بس يتحسب من جديد.', use: 'تقارير مباشرة، أسعار مالية، متابعة السوشيال ميديا.', tools: 'Kafka Streams، Amazon Kinesis، Spark Streaming.' },
    sister: { name: 'سيرفر الشركة الشقيقة', how: 'عندهم index خاص بيهم، وملفاتهم مابتخرجش.' }, fed: { name: 'Federated RAG', how: 'السؤال يتبعت، والبحث يتنفذ عندهم، ويرجع المسموح بس.', use: 'بيانات صحية حساسة، وتعاون بين مؤسسات.', tools: 'TensorFlow Federated، PySyft.' },
    open: { name: 'ODQA RAG', how: 'Open-Domain Question Answering: بحث في مصادر عامة كبيرة، ومع كل جزء مصدره.', use: 'محركات بحث، ومساعد لأسئلة متنوعة.', tools: 'Elasticsearch، Haystack، Hugging Face.' },
    db: { name: 'Knowledge-Enhanced RAG', how: 'المعرفة المنظمة تفضل بشكلها: جدول أو Ontology. والموديل يكتب استعلام يرجّع الصف الصح.', use: 'أدوات تعليم، وتطبيقات قانونية وطبية.', tools: 'OWL API، Apache Jena، مكتبات Knowledge Graph Embeddings.' },
    rewrite: { name: 'Contextual Retrieval RAG', how: 'السؤال يتكتب من جديد كامل من تاريخ المحادثة، وبعدها البحث. Anthropic بتستخدم نفس الاسم لحاجة تانية: سطر سياق مع كل جزء.', use: 'شات خدمة العملاء.', tools: 'Dialogflow، Rasa. (Bot Framework SDK دعمه خلص آخر 2025)' },
    memory: { name: 'Memory-Augmented RAG', how: 'معلومات مهمة تتخزن بره المحادثة، وتترجع حسب السؤال.', use: 'شات بيفتكر على المدى الطويل، وترشيحات شخصية.', tools: 'Redis، DynamoDB، Pinecone.' },
    loop: { name: 'Recursive / Multi-Step RAG', how: 'كذا بحث ورا بعض. نتيجة كل بحث تكتب سؤال اللي بعده، وليه حد أقصى.', use: 'تحليل وحل مسائل، وحوار على مراحل.', tools: 'LangChain. (AlphaCode اللي في الصورة نظام كتابة كود، مش أداة RAG)' },
    graph: { name: 'Graph RAG', how: 'نستخرج الأسماء والعلاقات من الأجزاء، ونتبع العلاقات بدل ما ندوّر على نص.', use: 'أنظمة خبيرة في الطب والقانون والهندسة، وبحث دلالي.', tools: 'Neo4j، Apache Jena، Stardog.' },
    judge: { name: 'Self-RAG', how: 'الموديل متدرب يطلّع علامات تقييم: محتاج بحث؟ الجزء له علاقة؟ الرد مسنود؟', use: 'كتابة محتوى، ومنصات تعليم محتاجة دقة.', tools: 'موديل متدرب للمهمة، ومراجعة بشرية.' },
    agent: { name: 'Agentic RAG', how: 'الموديل يختار الأداة، يقرا النتيجة، ويقرر يكمل ولا يقف.', use: 'مساعد شخصي، مساعد بحث، خدمة عملاء.', tools: 'LangChain Agents، Semantic Kernel. (GPT-4 Plugins القديمة اتقفلت في 2024)' },
    ports: { name: 'Modular RAG', how: 'كل جزء وحدة مستقلة بمدخلات ومخرجات ثابتة. نبدّل اللي جواها، والباقي مايتأثرش.', use: 'مشاريع كبيرة بفرق كتير، وتحديثات متكررة.', tools: 'Microservices، Docker وKubernetes، Kafka.' },
  },
  steps: null,

  async build(ctx) {
    if (S) { S.tex.dispose(); for (const p of Object.values(S.P)) p.mat.dispose(); } const { THREE } = ctx, V = (x, y, z) => new THREE.Vector3(x, y, z); await Promise.all(['ابج', 'abc 123'].map(t => document.fonts.load('600 40px Alexandria', t).catch(() => 0)));
    /* كل النصوص في صورة واحدة */
    const AW = 2048, AH = 4096, PX = 34, cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; let py = 4; const shelves = {}, seen = {}, font = s => `600 ${s}px Alexandria,system-ui,Tahoma,sans-serif`;
    const natural = (text, h) => { g.font = font(h * PX * 0.64); return g.measureText(text).width / PX + 0.7; }, widths = {};
    const plate = (text, w, h, tone = 'ice', fill = 'rgba(4,28,53,.9)', line = true) => {
      const key = [text, w, h, tone, fill].join('|'); let r = seen[key];
      if (!r) {
        let size = h * PX * 0.64; g.font = font(size); const tw = g.measureText(text).width, R = text ? PX : 13; if (!w) w = tw / PX + 0.7; const cw = Math.ceil(w * R), ch = Math.ceil(h * R), room = cw - 0.45 * PX; if (tw > room) size *= room / tw;
        // رف لكل ارتفاع، عشان المساحة ماتضيعش
        let sh = shelves[ch]; if (!sh || sh.x + cw + 4 > AW) { if (py + ch > AH - 4) throw new Error('atlas full'); sh = shelves[ch] = { x: 4, y: py }; py += ch + 4; } const px = sh.x, c = TONES[tone] || tone; S_used = py; const py0 = sh.y;
        g.fillStyle = fill; g.beginPath(); g.roundRect(px + 1.5, py0 + 1.5, cw - 3, ch - 3, 9); if (fill !== 'none') g.fill(); if (line) { g.strokeStyle = c; g.lineWidth = fill === 'none' ? 4 : text ? 2.5 : 1.2; g.globalAlpha = fill === 'none' ? 1 : 0.75; g.stroke(); g.globalAlpha = 1; }
        g.font = font(size); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0600-\u06ff]/.test(text) ? 'rtl' : 'ltr'; g.fillText(text, px + cw / 2, py0 + ch / 2 + size * 0.04); tex.needsUpdate = true;
        r = seen[key] = { w, h, u: [px / AW, 1 - (py0 + ch) / AH, (px + cw) / AW, 1 - py0 / AH] }; sh.x += cw + 4;
      }
      const q = new THREE.PlaneGeometry(r.w, r.h), a = q.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? r.u[2] : r.u[0], a.getY(i) ? r.u[3] : r.u[1]); q.userData.w = r.w; return q;
    };
    const merge = list => { const pos = [], nor = [], uv = [], idx = []; let n = 0; for (const q of list) { const p = q.attributes.position, ix = q.index; pos.push(...p.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); if (ix) for (const i of ix.array) idx.push(i + n); else for (let i = 0; i < p.count; i++) idx.push(i + n); n += p.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o; };
    // من هنا كل الإحداثيات بالنسبة لنص الجزء
    const slab = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), wire = (pts, r = 0.14, n = 40) => ctx.tube(pts, r, n), inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, undefined, n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); return m; };
    const P = {}, order = n => n === 'moving' ? 5.8 : n === 'chat' ? 5.4 : 5, box3 = new THREE.Box3();
    const part = (name, solids, texts = [], extra = [], flags = {}) => {
      const o = new THREE.Group(); o.position.set(...C[name]); const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), b = new THREE.Box3().makeEmpty();
      for (const list of [solids, texts]) if (list.length) { const q = merge(list); q.computeBoundingBox(); b.union(q.boundingBox); if (list === solids) { const b3 = new THREE.Mesh(q); if (flags.plain) b3.userData.noEdges = true; o.add(b3); } else flags.t = q; } for (const e of extra) o.add(e); const t = flags.t; delete flags.t; delete flags.plain; Object.assign(o.userData, flags); ctx.part(name, o); if (t) { const m = new THREE.Mesh(t, mat); m.renderOrder = order(name); o.add(m); } P[name] = { o, mat, b };
    };
    const say = (text, w, h, tone, x, y, z, fill, line) => plate(text, w, h, tone, fill, line).translate(x, y, z), title = (t, y, tone = 'ice', h = 2) => say(t, 0, h, tone, 0, y, 0);
    const row = {}, table = (name, w, head, rows, cols, rh = 2) => { const n = rows.length, H = 2 + n * rh, y0 = H / 2, y = row[name] = i => y0 - 2 - (i + 0.5) * rh; return [[slab(w, 1.8, 1.1, 0, y0 - 0.9, 0), ...rows.map((_, i) => slab(w, rh - 0.25, 1.1, 0, y(i), 0))], [say('', w - 0.2, 1.7, 'cream', 0, y0 - 0.9, 0.58), say(head, w - 0.6, 1.8, 'cream', 0, y0 - 0.9, 0.62, BARE, false), ...rows.map((_, i) => say('', w - 0.2, rh - 0.35, 'ice', 0, y(i), 0.58)), ...rows.flatMap((r, i) => r.map((t, j) => t ? say(t, cols[j][1], rh * 0.88, 'cream', cols[j][0], y(i), 0.62, BARE, false) : null).filter(Boolean))]]; };

    part('box', [slab(13.6, 24, 5)], [title('Context Window', 14)]); part('chat', []); const neurons = inst(new THREE.SphereGeometry(0.42, 8, 6), LAYERS * 16), M = new THREE.Matrix4(); for (let l = 0; l < LAYERS; l++) for (let i = 0; i < 16; i++) neurons.setMatrixAt(l * 16 + i, M.makeTranslation(-3.75 + l * 1.5, (i % 4 - 1.5) * 2.2, (Math.floor(i / 4) - 1.5) * 2.2));
    part('model', Array.from({ length: LAYERS }, (_, l) => slab(0.3, 9.4, 9.4, -3.75 + l * 1.5)), [title('الموديل', 6.6)], [neurons]); const dots = inst(new THREE.SphereGeometry(1, 10, 8), 90); part('moving', [], [], [dots], { noSelect: true, ignoreSize: true });
    const pages = inst(new THREE.BoxGeometry(3.1, 4.2, 0.35), 6), ink = inst(new THREE.BoxGeometry(2.2, 0.22, 0.1), 24); part('files', [slab(24, 0.25, 4, 0, -2.4, 0)], [say('ملفات الشركة', 0, 1.8, 'cream', 0, -4, 1)], [pages, ink]);
    /* الـ Embedding والفراغ. الأقرب محسوب بالمسافة */
    const e3 = inst(new THREE.SphereGeometry(0.34, 8, 6), 30); for (let i = 0; i < 30; i++) e3.setMatrixAt(i, M.makeTranslation((i % 5 - 2) * 1.8, 1.3 - Math.floor(i / 10) * 1.3, (Math.floor(i / 5) % 2 - 0.5) * 2.4)); part('embed', [1.3, 0, -1.3].map(y => slab(9.6, 0.3, 5.4, 0, y, 0)), [title('موديل Embedding', 3.4, 'ice', 1.8)], [e3]);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, blob = (c, s = 2.6) => c.map(v => Math.max(-6.9, Math.min(6.9, v + (rnd() + rnd() + rnd() - 1.5) * s))), G = Object.values(GROUPS), pts = G.flatMap(c => Array.from({ length: PER }, () => blob(c))), lcA = Array.from({ length: LCN }, () => blob([3.6, 2.6, 0.6], 2)), lcB = Array.from({ length: LCN }, () => blob([-3.2, -3.2, 2], 1.8)); pts.push(...lcB, [-5.4, -5, 0.2], [-5.4, -5, 0.2], [-4.4, -0.8, 4]);
    const near = Object.fromEntries(Object.entries(ASK).map(([n, a]) => [n, pts.slice(0, NP).map((p, i) => [Math.hypot(...p.map((v, k) => v - a[k])), i]).filter(([, i]) => n === 'lc' || i < 5 * PER).sort((x, y) => x[0] - y[0]).slice(0, 4).map(v => v[1])])); near.lc = near.lc.filter(i => i >= 5 * PER).concat(near.lc).slice(0, 3);
    const chunks = inst(new THREE.BoxGeometry(1, 1, 1), NP + 3), links = inst(new THREE.CylinderGeometry(0.1, 0.1, 1, 6).translate(0, 0.5, 0), 4), probe = inst(new THREE.SphereGeometry(0.62, 14, 10), 1); part('space', [slab(15, 15, 15)], [title('فراغ المعاني (index)', 8.6)], [chunks, links, probe]);
    let t = table('bm25', 16, 'فهرس الكلمات: BM25', [['C-2041', '2 جزء'], ['تجديد', '31 جزء'], ['عقد', '480 جزء']], [[3.6, 7.6], [-4, 7]]); part('bm25', ...t);
    const barY = i => 10.9 - i * 0.44, bars = inst(new THREE.BoxGeometry(1, 0.26, 0.9), BARS); part('results', [slab(12, 24, 0.5, 0, 0, -0.8), slab(12.6, 0.16, 1.4, 0, barY(19.5), 0.2)], [title('نتايج البحث: 150', 13.2, 'ice', 1.9), say('أول 20', 0, 1.6, 'green', 8.4, barY(19.5), 0.4)], [bars]);
    const r3 = inst(new THREE.SphereGeometry(0.36, 8, 6), 27); for (let i = 0; i < 27; i++) r3.setMatrixAt(i, M.makeTranslation((Math.floor(i / 9) - 1) * 2.6, (i % 3 - 1) * 1.6, (Math.floor(i / 3) % 3 - 1) * 2)); part('rerank', [-2.6, 0, 2.6].map(x => slab(0.35, 5, 6.4, x)), [title('Reranker', 4)], [r3]);
    part('draft', [slab(14, 10, 0.6)], [say('', 13.6, 9.6, 'orange', 0, 0, 0.36), say('إجابة افتراضية', 12, 1.9, 'orange', 0, 3.7, 0.42, BARE, false)]);
    t = table('tune', 20, 'أزواج تدريب من المجال', [['فتح اعتماد', 'اعتماد مستندي'], ['خطاب ضمان', 'ضمان بنكي'], ['غرامة تأخير', 'توقيع الجزاءات']], [[5, 9], [-5, 9]]); part('tune', ...t);
    const stamp = new THREE.TorusGeometry(1.5, 0.2, 8, 28).translate(-1.8, -2.4, 0.5); part('scan', [slab(8, 10, 0.5), stamp, ...Array.from({ length: 5 }, (_, i) => slab(i === 4 ? 3.4 : 6, 0.3, 0.2, i === 4 ? 1.3 : 0, 3.6 - i * 1.1, 0.35))], [title('عقد متصور سكانر', 6.2, 'cream', 1.8)]);
    const v3 = inst(new THREE.SphereGeometry(0.34, 8, 6), 24); for (let i = 0; i < 24; i++) v3.setMatrixAt(i, M.makeTranslation((i % 4 - 1.5) * 2, i < 12 ? 0.8 : -0.8, (Math.floor(i / 4) % 3 - 1) * 1.8)); part('vision', [0.8, -0.8].map(y => slab(9.4, 0.35, 6, 0, y, 0)), [say('صور + نصوص', 0, 1.8, 'ice', 0, -2.7, 1)], [v3]);
    part('stream', [wire([[0.8, -8.6, 1], [-0.4, -4, -1], [0, 4, 0], [2.4, 8, 1]], 0.3)], [say('تحديث لحظي', 0, 1.7, 'orange', -1.6, 6, 1.5)], [], { plain: true });
    const mini = (n, half, s) => { const p = Array.from({ length: n }, () => [0, 0, 0].map(() => (rnd() * 2 - 1) * half)), m = inst(new THREE.BoxGeometry(s, s, s), n); p.forEach((v, i) => m.setMatrixAt(i, M.makeTranslation(...v))); return [m, p]; }, [sis, sisP] = mini(30, 4.4, 0.7), [pub, pubP] = mini(110, 5.6, 0.55);
    part('sister', [slab(11, 11, 11)], [title('سيرفر الشركة الشقيقة', 6.6, 'cream', 1.8)], [sis]); part('fed', [slab(1.2, 6, 4), wire([[-6, 0, 0], [-0.6, 0, 0]], 0.22), wire([[0.6, 0, 0], [4, 0, 0]], 0.22)], [say('المسموح بس', 0, 1.7, 'orange', 0, 4, 0.8)]);
    part('open', [slab(13, 13, 13)], [title('مصادر عامة', 7.6, 'cream'), say('قوانين منشورة', 0, 1.5, 'ice', 2.2, 4.4, 6.8), say('موسوعات', 0, 1.5, 'ice', -2.6, -4.6, 6.8)], [pub]);
    t = table('db', 19, 'مين يعتمد الشراء', DB, [[6.4, 5.4], [0.6, 5.6], [-5.8, 6.6]]); part('db', ...t);
    part('rewrite', [slab(16, 8, 1)], [say('', 15.6, 7.6, 'ice', 0, 0, 0.55), say('إعادة كتابة السؤال', 14, 1.9, 'cream', 0, 2.6, 0.6, BARE, false), say('طب ولو 200؟', 14, 1.8, 'cream', 0, 0.3, 0.6)]);
    part('memory', [slab(15, 1.8, 1.2, 0, 4.1, 0), ...[0, 1, 2].map(i => slab(15, 1.9, 1.2, 0, 2 - i * 2.2, 0))], [say('ذاكرة بره المحادثة', 14.6, 1.8, 'cream', 0, 4.1, 0.65), ...[0, 1, 2].map(i => say('', 14.8, 1.75, 'ice', 0, 2 - i * 2.2, 0.62))]); row.memory = i => 2 - i * 2.2;
    const lp = [[-1, 11.6, 0], [9, 13.6, 0], [23, 9, 1], [24, -1, 1], [15, -9.6, 1], [0, -8.6, 0], [-14, -8.4, -1], [-21, -1, -1], [-14, 9.6, -1]], loop = new THREE.CatmullRomCurve3(lp.map(p => V(...add3(p, C.loop))), true); part('loop', [ctx.tube(lp, 0.24, 140, true)], [], [], { plain: true });
    const nodes = inst(new THREE.SphereGeometry(1, 16, 12), NODES.length), gl = inst(new THREE.SphereGeometry(0.4, 8, 6), EDGES.length * 4); part('graph', EDGES.map(([a, b]) => wire([NODES[a].slice(1, 4), mix3(NODES[a].slice(1, 4), NODES[b].slice(1, 4), 0.5), NODES[b].slice(1, 4)], 0.13, 8)), [title('Graph: أسماء وعلاقات', 8, 'cream'), ...NODES.map(([n, x, y, z, k]) => say(n, 0, 1.6, k === 'late' ? 'red' : k === 'hub' ? 'orange' : 'ice', x, y + 1.9, z + 0.8))], [nodes, gl], { plain: true });
    t = table('judge', 18, 'تقييم قبل الرد', [['', 'محتاج بحث؟'], ['', 'الجزء له علاقة؟'], ['', 'الرد مسنود؟']], [[0, 1], [2, 12]]); part('judge', ...t);
    t = table('agent', 17, 'خطة الـ Agent', [['1. هات العروض: بحث'], ['2. هات التأخيرات: Graph'], ['3. هات الحد: جدول'], ['4. كفاية؟ اكتب الرد']], [[0, 16]]); part('agent', ...t);
    part('ports', [...[5.6, -4.9].map(y => slab(13, 1.1, 7, 0, y, 0)), ...[-6, 6].map(x => slab(0.5, 10, 0.5, x, 0.3, 0))], [say('يدخل: سؤال + أجزاء', 13, 1.8, 'orange', 0, 7.2, 1), say('يخرج: جزء + درجة رقم', 13, 1.8, 'orange', 0, -4.9, 3.6)]);

    const make = (pn, text, w, h, tone, fill, line) => { const q = plate(text, w, h, tone, fill, line), m = new THREE.Mesh(q, P[pn].mat); m.renderOrder = order(pn) + 0.1; m.userData.w = q.userData.w; m.userData.noEdges = true; P[pn].o.add(m); return m; };
    S = globalThis.__rag = { P, row, tex, make, width: w => widths[w] ??= natural(w, LH), cards: {}, used: {}, off: {}, dots: [], busy: 0, wave: 0, lit: 0, loop, barY, pts, lcA, lcB, lc: Array.from({ length: LCN }, (_, i) => 5 * PER + i), near, sisP, pubP, m: { neurons, dots, pages, ink, e3, chunks, links, probe, bars, r3, v3, sis, pub, nodes, gl }, V, M, col: new THREE.Color(), q: new THREE.Quaternion(), has: () => true };
    /* نرسم كل خطوة مرة عشان كل النصوص تتجهز قبل العرض */
    for (const s of this.steps) { S.off = s.off; S.has = n => !s.hide.includes(n); for (let u = 0; u <= (s.loop || 2.6); u += 0.2) { this.reset(); FX[s.fx](u); this.fixed(s.fx); } }
    /* الزاوية والحجم محسوبين من الأجزاء الظاهرة */
    const all = new THREE.Box3(); for (const n of NAMES) if (!P[n].b.isEmpty()) all.union(P[n].b.clone().translate(V(...C[n]))); const z = all.getSize(V(0, 0, 0)), span = Math.max(z.x, z.y, z.z);
    for (const s of this.steps) { const b = new THREE.Box3(); for (const n of NAMES) if (!s.hide.includes(n) && !P[n].b.isEmpty()) b.union(P[n].b.clone().translate(V(...add3(C[n], s.off[n] || [0, 0, 0])))); const d = b.getSize(V(0, 0, 0)), c = b.getCenter(V(0, 0, 0)); const zoom = Math.min(2.3, 0.93 * span / Math.max(d.x, d.y * 1.12)); s.view = { yaw: c.x > 1 ? -0.1 : 0.12, zoom, at: [c.x, Math.min(c.y, b.min.y + z.y / 2 / zoom - 2.5), 0] }; }
    S.off = {}; S.atlas = S_used; this.paint(ctx, 'whole', 14);
  },
  reset() { for (const m of Object.values(S.cards)) m.visible = false; S.used = {}; S.dots.length = 0; S.busy = S.busyE = S.busyR = S.busyV = 0; S.sp = { split: 9, tuned: 1, ask: null, t: -1, hits: [], col: ORANGE, img: 0, old: 1, neu: 0, hi: {} }; S.res = { n: 50, up: 0, tone: 0 }; S.gr = { grow: 1, walk: -1 }; S.sis = S.pub = -1; S.mem = [1, 1, 1]; S.rw = 1; S.plan = 0; S.swap = 0; S.slide = 0; S.pages = 6; S.fileNew = 0; },
  // نصوص بتظهر مع الجزء نفسه في أي خطوة
  fixed(fx) {
    if (S.has('space') && S.sp.split > 1.9 && fx !== 'cut' && fx !== 'whole') Object.entries(GROUPS).forEach(([n, c], i) => { if (i < 4) txt('space', n, [c[0], c[1] > 0 ? 6.7 : -6.9, 7.7], { h: 1.5 }); });
    if (S.has('memory')) ['منى، المشتريات', 'شركة النقل', 'العقد C-2041'].forEach((t, i) => { if (S.mem[i]) txt('memory', t, [0, S.row.memory(i), 0.7], { h: 1.7, tone: 'orange' }); }); if (S.has('rewrite')) txt('rewrite', 'مين يعتمد شراء بـ 200 ألف؟', [0, -2.2, 0.62], { w: 15, h: 2, tone: 'green', k: S.rw });
    if (S.has('agent') && S.plan) txt('agent', '', [0, S.row.agent(S.plan - 1), 0.75], { w: 17.4, h: 2.05, tone: 'orange', fill: 'none' }); if (S.swap) txt('rerank', 'جديد', [6, 3.2, 1], { h: 1.7, tone: 'orange' });
  },
  paint(ctx, fx, u) {
    const s = this.steps[ctx.step], { m, M, V, col, q, pts } = S, shown = n => n !== gone && (fx === 'whole' || (!!s && !s.hide.includes(n))); S.has = shown; S.off = s?.off || {}; this.reset(); FX[fx](u); this.fixed(fx); const up = (x, c) => { x.instanceMatrix.needsUpdate = true; if (c !== false) x.instanceColor.needsUpdate = true; };
    /* الموديل والنقط المتحركة */
    S.lit += ((S.busy ? 1 : 0.12) - S.lit) * (1 - Math.exp(-ctx.dt * 6)); S.wave += ctx.dt * (S.busy ? 1 : 0.25); const list = [...S.dots]; if (S.busy) for (let i = 0; i < 30; i++) { const k = (S.wave * 0.8 + i / 30) % 1, a = i * 2.399, r = 3.4 * Math.sqrt(((i * 7) % 30) / 30); list.push([[mix(-10, MX + 4.4, k), MY + Math.sin(a) * r, Math.cos(a) * r], ICE, 0.2]); }
    for (let i = 0; i < 90; i++) { const d = list[i]; if (d) { M.makeScale(d[2], d[2], d[2]).setPosition(...d[0]); m.dots.setColorAt(i, col.set(d[1])); } else { M.makeScale(0, 0, 0); m.dots.setColorAt(i, col.set(ICE)); } m.dots.setMatrixAt(i, M); } up(m.dots);
    const glow = (mesh, n, on, k) => { for (let i = 0; i < n; i++) { const w = 0.5 + 0.5 * Math.sin(ctx.t * 8 - i * k); mesh.setColorAt(i, col.set(on ? ORANGE : ICE).multiplyScalar(on ? 0.15 + 0.85 * w * w : 0.16)); } mesh.instanceColor.needsUpdate = true; };
    for (let i = 0; i < LAYERS * 16; i++) { const l = Math.floor(i / 16), w = 0.5 + 0.5 * Math.sin(S.wave * 9 - l * 1.1 + i * 2.7); m.neurons.setColorAt(i, col.set(ICE).multiplyScalar(0.05 + S.lit * w * w * 0.95)); } m.neurons.instanceColor.needsUpdate = true; if (shown('embed')) glow(m.e3, 30, S.busyE || (S.sp.t > -0.3 && S.sp.t < 0.8), 0.9); if (shown('rerank')) glow(m.r3, 27, S.busyR, 1.3); if (shown('vision')) glow(m.v3, 24, S.busyV, 1.1);
    if (shown('files')) { for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 4, k = i < S.pages ? 1 : 0, fresh = S.fileNew && i === 4; M.makeScale(k, k, k).setPosition(x, 0, 0); m.pages.setMatrixAt(i, M); m.pages.setColorAt(i, col.set(fresh ? GREEN : CREAM).multiplyScalar(0.34)); for (let j = 0; j < 4; j++) { M.makeScale(k * (j === 3 ? 0.6 : 1), k, k).setPosition(x + (j === 3 ? 0.44 : 0), 1.3 - j * 0.85, 0.24); m.ink.setMatrixAt(i * 4 + j, M); m.ink.setColorAt(i * 4 + j, col.set(fresh ? GREEN : CREAM)); } } up(m.pages); up(m.ink); }
    /* فراغ المعاني */
    if (shown('space')) {
      const sp = S.sp, hit = sp.t > 0.6, home = i => add3(at('files', [((i % 6) - 2.5) * 4, 1.6 - (Math.floor(i / 6) % 5) * 0.8, 0.6]), at('space').map(v => -v)), where = i => i >= 5 * PER && i < NP ? mix3(S.lcA[i - 5 * PER], S.lcB[i - 5 * PER], sp.tuned) : pts[i];
      for (let i = 0; i < NP + 3; i++) {
        const p = where(i), k = sm(sp.split, (i % 6) * 0.05 + (i % 11) * 0.12, 1.1), on = hit && sp.hits.includes(i), c = sp.hi[i], r = i === OLD ? 0.8 * sp.old : i === NEU ? 1.1 * sp.neu : i === IMG ? sp.img : on ? 1.2 : c ? 1 : 0.72, a = home(i);
        if (i === IMG) { const w = mix3(sp.imgFrom || p, p, sp.img); M.makeScale(1.9 * r, 2.4 * r, 0.25 * r).setPosition(...w); } else M.makeScale(mix(2.4, 1, k) * r, mix(0.35, 1, k) * r, mix(0.2, 1, k) * r).setPosition(...along([a, [mix(a[0], p[0], 0.4), mix(a[1], p[1], 0.6), 11], p], k));
        m.chunks.setMatrixAt(i, M); m.chunks.setColorAt(i, col.set(on ? sp.col : c || (k < 0.6 || i === IMG ? CREAM : ICE)).multiplyScalar(on || c || k < 0.6 || i === IMG ? 1 : 0.5));
      } up(m.chunks);
      const a = sp.ask && sp.t > 0 ? mix3([sp.ask[0], 11, sp.ask[2]], sp.ask, sm(sp.t, 0, 0.6)) : null; M.makeScale(...(a ? [1, 1, 1] : [0, 0, 0])).setPosition(...(a || [0, 0, 0])); m.probe.setMatrixAt(0, M); m.probe.setColorAt(0, col.set(CREAM)); up(m.probe);
      for (let i = 0; i < 4; i++) { const n = sp.hits[i]; if (a && n !== undefined && sp.t > 0.6) { const A = V(...sp.ask), d = V(...where(n)).sub(A), L = Math.max(0.01, d.length()) * sm(sp.t, 0.6, 0.35); q.setFromUnitVectors(V(0, 1, 0), d.normalize()); M.compose(A, q, V(1, L, 1)); } else M.makeScale(0, 0, 0); m.links.setMatrixAt(i, M); m.links.setColorAt(i, col.set(sp.col)); } up(m.links);
    }
    if (shown('results')) { const R = S.res; for (let i = 0; i < BARS; i++) { const to = i === 39 ? 0 : i < 39 ? i + 1 : i, y = S.barY(mix(i, to, R.up)), k = i < R.n ? 1 : 0, w = 10.6 - i * 0.09, z = i === 39 ? Math.sin(Math.PI * R.up) * 4 : 0; M.makeScale(w * k, k, k).setPosition((10.6 - w) / 2, y, z); m.bars.setMatrixAt(i, M); m.bars.setColorAt(i, col.set(R.stop ? RED : i === 39 && R.tone ? ORANGE : ICE).multiplyScalar(i === 39 && R.tone ? 1 : (mix(i, to, R.up) < 19.6 ? 0.7 : 0.3) * (i % 2 ? 1 : 0.55))); } up(m.bars); }
    for (const x of [m.e3, m.r3, m.v3]) x.visible = fx !== 'whole' && s?.fx !== 'whole'; const o = S.P.rerank.o; o.position.set(S.slide * 11, 0, S.slide * 3);
    const glint = (mesh, p, t, n, tone) => { const h = p.map((v, i) => [Math.hypot(...v), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(v => v[1]); for (let i = 0; i < n; i++) { const on = t > 0.5 && h.includes(i); mesh.setColorAt(i, col.set(on ? ORANGE : tone).multiplyScalar(on ? 1 : 0.45)); } mesh.instanceColor.needsUpdate = true; }; if (shown('sister')) glint(m.sis, S.sisP, S.sis, 30, CREAM); if (shown('open')) glint(m.pub, S.pubP, S.pub, 110, ICE);
    if (shown('graph')) {
      const G = S.gr; NODES.forEach(([, x, y, z, kind], i) => { const k = sm(G.grow * 1.6, i * 0.05, 0.5), hub = kind === 'hub' && G.walk > 1.4; M.makeScale(k * (hub ? 1.35 : 1), k * (hub ? 1.35 : 1), k * (hub ? 1.35 : 1)).setPosition(x, y, z); m.nodes.setMatrixAt(i, M); m.nodes.setColorAt(i, col.set(kind === 'late' ? RED : hub ? ORANGE : ICE).multiplyScalar(kind === 'late' || hub ? 1 : 0.55)); }); up(m.nodes);
      EDGES.forEach(([a, b], e) => { for (let j = 0; j < 4; j++) { const live = e < 4 && G.walk > (e === 3 ? 1.6 : 0), k = (G.walk * 0.6 + j / 4) % 1, p = mix3(NODES[a].slice(1, 4), NODES[b].slice(1, 4), k); M.makeScale(live ? 1 : 0, live ? 1 : 0, live ? 1 : 0).setPosition(...p); m.gl.setMatrixAt(e * 4 + j, M); m.gl.setColorAt(e * 4 + j, col.set(ORANGE)); } }); up(m.gl);
    }
  },
  tick(ctx) {
    const s = this.steps[ctx.step], t = ctx.stepT, open = !s ? Math.max(0, 1 - t * 3) : ctx.prev < 0 ? sm(t, 0.5, 0.7) : 1; for (const [n, p] of Object.entries(S.P)) p.mat.opacity = open * (1 - (s?.keep?.includes(n) || n === 'chat' || n === 'moving' ? 0 : 0.5) * ctx.parts[n].mats.own.uFade.value);
    tear(ctx, s?.fx === 'whole'); if (s && gone) this.paint(ctx, TORN[gone], goneT); else if (s) this.paint(ctx, s.fx, s.loop ? (t - back) % s.loop : t);
  },
};

// الكلام اللي بيتقري وقت التسجيل، بنفس ترتيب الخطوات
const READ = [
  "منى أول أسبوع ليها، وكل سؤال بتسأله بيكسر الـ AI. قدامها عقد مورد، رقمه C-2041: تجدده ولا لأ؟ الموديل بيكتب كويس، بس ما اتدربش على ملفات الشركة. أبسط حل: نبعتله الملف مع السؤال.",
  "وجاوب صح. فبعتنا عقود الشركة كلها، وعدّينا الحد. الموديل بيقرا اللي بيتبعت مع السؤال، والمساحة دي ليها آخر، اسمها كونتكست ويندو.",
  "بس السؤال ده مش محتاج كل العقود، محتاج حتة منهم. قسّمنا الملفات أجزاء صغيرة، اسمها تشانكس. كل جزء يتحول لـ إمبيدنج، يعني قايمة أرقام بتمثل معناه، والسؤال كمان. نقارن الأرقام، ونبعت أقرب أجزاء. ده الـ RAG: استرجاع، وبعده كتابة. بس أقرب، يعني صح؟ خليك فاكر.",
  "أول تجربة: منى سألت عن عقدها بالرقم، C-2041، فرجّع عقود تانية. الإمبيدنج بيمسك المعنى العام، وممكن يضيّع التفاصيل الدقيقة زي الأكواد. قريبين، بس مش هو.",
  "الرقم يتدوّر عليه بالحرف، مش بالمعنى. BM25 بحث بيطابق الكلمات نفسها، والكلمة النادرة وزنها أعلى. رقم العقد موجود في جزئين بس، فطلع على طول. نشغّل الاتنين وندمج النتيجتين: ده الـ Hybrid. كده الصح بيتلاقى. بس ترتيبه كام؟",
  "أربعين! وإحنا بنبعت أول 20 بس. البحث رجّع 150 جزء، وكل واحد فيهم اتحسب لوحده، قبل ما السؤال يتكتب أصلًا.",
  "ولو حد قراهم مع السؤال، الترتيب يتغير. الـ Reranker موديل تاني، ياخد السؤال والجزء مع بعض، ويدّي درجة للعلاقة بينهم. بند التجديد خد أعلى درجة، فبقى الأول. هو أدق بس أبطأ، فبيشتغل على الـ 150 بس. طب ولو الصح مش فيهم أصلًا؟",
  "وده حصل. منى كتبت بالعامية: المورد بيتأخر، أعمل إيه؟ والمستند عنوانه: إجراءات الجزاءات. سؤال قصير وعامي، ومستند طويل ورسمي، فأرقامهم طلعت بعيدة. وما ظهرش. (سكتة ثانيتين)",
  "طب لو دوّرنا بحاجة شبه المستند؟ خلّيناه يألّف إجابة، ويدوّر بيها هي! ممكن تكون غلط، بس مكتوبة بنفس الأسلوب الرسمي، فأرقامها قريبة منه. ومابنعرضهاش على منى. ده اسمه HyDE. وكده بقى يلاقي الأقرب.",
  "فاكر السؤال؟ أقرب، يعني صح؟ المورد طلب فتح اعتماد، يعني تعهد دفع من البنك. فرجّع: اعتماد إجازة سنوية! الموديل متدرب على نصوص عامة، فأخد المعنى الشائع.",
  "نعلّمه لغة شغلنا. كمّلنا تدريبه على أسئلة ومستندات مالية وعقود، وده اسمه فاين تيونينج. بص على النقط الخضرا: الاعتماد البنكي بعد عن الإجازات، وراح جنب المالية. دلوقتي الأقرب هو الصح. بس كل ده نص. طب واللي مش نص؟",
  "زي العقد ده. قدامه، ومش قادر يقراه. منى سألت: مختوم؟ وهو متصور سكانر، يعني بكسلات، مفيش حروف يدوّر فيها. وعندها سؤال أهم: المورد ده اتأخر مع حد قبلنا؟ جايين له.",
  "الأول نخلّيه يشوف. جبنا موديل متدرب على صور ونصوص مع بعض، يحوّل الاتنين لأرقام تتقارن ببعضها. فالصفحة المتصورة خدت مكان وسط النصوص، والسؤال المكتوب وصل لصفحة الختم. بس الأرقام دي محسوبة من إمتى؟",
  "من امبارح. والمالية غيّرت شروط الدفع الصبح من 30 لـ 60 يوم، وهو رد: 30. الإمبيدنج بيتحسب مرة ويتخزن في إندكس، والبحث بيقرا من الإندكس، مش من الملف.",
  "التعديل بقى يوصل للإندكس لحظتها. الجزء اللي اتغير بس يتحسب من جديد، ويحل محل القديم، من غير ما نحسب الملفات كلها تاني. نرجع للسؤال الأهم: المورد اتأخر مع حد قبلنا؟",
  "اتعامل مع شركة شقيقة، والإجابة عندهم. بس ملفاتهم سرية، وممنوع تتنقل بره سيرفراتهم. وإحنا عشان نبحث فيها، لازم ناخد نسخة. (سكتة ثانيتين)",
  "فبدل ما الملفات تيجي لنا، السؤال هو اللي راح. البحث اتنفذ عندهم، ورجع المسموح بس: المورد اتأخر تلات مرات. سألنا ملفات سرية من غير ما تخرج من مكانها. ومنى بدأت تقلق.",
  "فسألت: القانون بيقول إيه في غرامة التأخير؟ وده مش عندنا ولا عندهم. والبحث مابيرجّعش غير من اللي دخل الإندكس.",
  "يبقى القانون نفسه يدخل. ضفنا مصادر عامة كبيرة، زي القوانين المنشورة والموسوعات. ومع كل جزء بنسجّل مصدره، عشان منى تعرف الكلام ده جاي منين. كده كل المصادر موجودة. فاضل يفهم السؤال.",
  "وأول سؤال وقّعه: مين يعتمد 50 ألف؟ رد برئيس قسم في شركة تانية. الرقم في الجدول معناه جاي من صفه وعموده. ولما قسّمنا الملفات، الجدول اتقسم معاها، فالرقم اتفصل عن اسم الشركة.",
  "الجداول ما تتقسمش. تتخزن في داتابيز بصفوفها وأعمدتها، والموديل يكتب استعلام: شركة النقل، 50 ألف. فيرجع الصف الصح: مدير الإدارة. ومنى كمّلت كلامها عادي.",
  "كتبت: طب ولو 200؟ إحنا فاهمين من الكلام اللي قبلها. بس البحث بياخد آخر رسالة بس، والرسالة لوحدها مفيهاش 200 إيه.",
  "فقبل البحث، الموديل بقى يعيد كتابة السؤال من المحادثة: مين يعتمد شراء بـ 200 ألف؟ سؤال كامل، والبحث جاب صفه الصح. منى قفلت، وقالت نكمل بكرة. هيفتكرها؟",
  "جه بكرة. منى فتحت شات جديد، وكتبت: كمّل على العقد. فسألها: مين حضرتك؟ وأنهي عقد؟ المحادثة بتتبعت طول ما هي مفتوحة بس، والشات الجديد بيبدأ فاضي. (سكتة ثانيتين)",
  "المهم بقى يتخزن بره المحادثة: منى، المشتريات، العقد C-2041. وفي أي شات جديد نرجّع اللي يخص السؤال. يعني هو ما افتكرهاش، إحنا اللي فكّرناه. كده فاهم السؤال. هيعرف يربط؟",
  "سألته: مين مدير المشروع بتاع العقد؟ فوقف في النص. العقد فيه اسم المشروع، واسم المدير في ملف تاني، وهو فتح واحد بس. ومدير منى عنده سؤال أصعب: المشاريع المتأخرة، إيه المشترك بينها؟",
  "نحل الأسهل الأول: خلّيناه يبحث على مراحل. أول بحث طلّع اسم المشروع: المخزن. والاسم ده دخل في سؤال البحث التاني، فطلع المدير: سامح. وبنحط حد أقصى لعدد المرات. نجرب السؤال الأصعب؟",
  "رجّع تلات أجزاء، كل واحد عن مشروع متأخر. ومفيش جزء مكتوب فيه إيه اللي بينهم. (سكتة ثانيتين)",
  "طالما محدش كتب العلاقة، نكتبها إحنا. المشروع ده، مورده ده، وعقده ده. خزّنّاها كلها في جراف، ومشينا عليها من المشاريع المتأخرة. كلهم رايحين لنفس المورد. العقد C-2041. المورد اللي منى هتجددله!",
  "ففكّرت تلغي. سألت: ينفع نلغي من غير إنذار؟ قال: أيوه، ينفع. ومفيش بند بيقول كده! البحث بيرجّع أقرب حاجة دايمًا، حتى لو الإجابة مش موجودة. فأخد أقرب بند، وكتب منه.",
  "رد زي ده كان ممكن يوقّعها في مشكلة. جبنا موديل متدرب يراجع نفسه قبل ما يرد: الجزء ده ليه علاقة بالسؤال؟ والرد مسنود بيه؟ الاتنين لأ. فمسح الرد، وقال إنه مش لاقي بند بيسمح بده. يبقى منى تقارن قبل ما تقرر.",
  "فطلبت: قارنلي المورد بـ 3 بدايل. رجع بعقد واحد. عندنا إندكس وداتابيز وجراف، بس ترتيب استخدامهم مكتوب ثابت في الكود. والطلب ده محتاج خطوات مختلفة.",
  "والخطوات ما تتكتبش من بدري، الموديل يقررها وهو شغال. يختار أداة، يقرا نتيجتها، ويشوف محتاج إيه تاني: العروض من البحث، والتأخيرات من الجراف، والحد من الجدول. لحد ما المعلومات تكفي. ده الـ Agentic. طب ولو حبينا نغيّر جزء فيه؟",
  "جرّبنا. بدّلنا الـ Reranker بواحد أحسن. بس بيرجّع كلمة بدل رقم، فاللي بعده وقف، ومفيش رد. كل جزء هنا معتمد على تفاصيل اللي قبله.",
  "لو كانوا متفقين على شكل التسليم، ما كانش وقف. فصلنا كل جزء في وحدة ليها مدخلات ومخرجات ثابتة: يدخل سؤال وأجزاء، ويخرج درجة رقم. نبدّل اللي جواها زي ما إحنا عايزين، والباقي مايتأثرش. فاضل السؤال اللي بدأنا بيه.",
  "أجدد ولا لأ؟ البند، والتأخيرات، ومين يعتمد، والبدايل، كله قدام منى بمصدره. والقرار ليها. وكل نوع هنا دخل عشان عطل محدد. مش مصدّق؟ هشيل خريطة العلاقات... (اسحبها) التأخيرات راحت من الرد. كانت ممكن تجدد وهي مش عارفة. تحب أشيل إيه كمان؟",
];
model.steps = plan().map((s, i) => ({ ...s, read: READ[i] }));
if (model.steps.length !== READ.length) throw new Error('READ and steps differ');
export default model;
