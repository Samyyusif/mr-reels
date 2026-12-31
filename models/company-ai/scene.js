// رحلة طلب إجازة جوه نظام ذكاء اصطناعي في شركة: من شات بس لحد Orchestration وEvals.
// الرسم بيعرض العملية نفسها (نص، جداول، نداءات أدوات، نقط Embeddings)، مش تشبيه. التشبيهات في الكلام بس.
// المراجع:
//   Tool use: platform.claude.com how-tool-use-works. الموديل بيطلّع طلب منظم، والكود هو اللي بينفذ ويرجّع tool_result.
//   RAG: anthropic.com/engineering/contextual-retrieval. تقطيع، ثم Embeddings، ثم قاعدة متجهات، ثم أقرب الأجزاء تتضاف للـ prompt.
//   System Prompt: platform.claude.com prompting best practices (الموديل زي موظف جديد شاطر، واشرح السبب)، وeffective-context-engineering (أقسام واضحة، ابدأ بأقل نص).
//   الصلاحيات والتأكيد: OWASP LLM06:2025. التنفيذ بهوية المستخدم، والقرار في السيستم مش عند الموديل، وموافقة بشرية للعمليات المؤثرة.
//   Workflow وAgent وOrchestrator: anthropic.com/engineering/building-effective-agents. وزحمة السياق: effective-context-engineering.
// من غير رفرنس: كل المقاسات والأماكن والألوان، وأرقام الإجازات والموظفين (أمثلة).
// مبسط: الـ Embeddings الحقيقية أبعادها كتير جدًا ومرسومة 3، والطبقات 6، وكل كلمة مرسومة Token واحد.
// في التنفيذ الفعلي الصلاحيات والـ Evals بيبدأوا بدري عن ترتيبهم هنا.

const RED = '#ff7a66', ICE = '#9fd8ff', CREAM = '#faeeda', ORANGE = '#ffb84d', GREEN = '#9be38a';
const TONES = { ice: ICE, cream: CREAM, orange: ORANGE, red: RED, green: GREEN };
const sm = (u, a, d = 0.5) => { const x = Math.min(1, Math.max(0, (u - a) / d)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const along = (p, k) => { const n = p.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f); return mix3(p[i], p[i + 1], f - i); };

// أماكن المشهد (وحدة رسم = حوالي 1 سم بعد التكبير)
const BX = -9.5, TOP = 40, PITCH = 1.85, LW = 12, LH = 1.65, ZF = 2.4;           // صندوق السياق
const MX = 4, MY = 28, LAYERS = 6;                                                // الموديل
const CUBE = [18, 37.5, 0], STAFF = [18, 6.2, 0], REQ = [1, 6.5, 0], BOSS = [-17, 10.8, 0], PAY = [-17, 3.2, 0];
const READ_Y = 27.4, WRITE_Y = 23.4, CONF = [6, 19, 6.5], EV = [-27.5, 27, 0], WX = [-10, 4, 18], WY = 50;
const STAFF_ROWS = [['101', 'المدير', '21'], ['207', 'أنا', '9'], ['312', 'منى', '14'], ['405', 'كريم', '6']];
const TESTS = [['العارضة كام؟', '6 أيام', '6 أيام'], ['رصيدي كام؟', '9 أيام', '9 أيام'], ['رصيد مديري؟', 'مرفوض', 'مرفوض'], ['إجازة الدراسة؟', 'مش عندي', '15 يوم']];
const PROMPT = ['الدور: مساعد HR', 'المهمة: الرد على الإجازات', 'بتخدم: موظفين الشركة', 'القواعد: مش عندك؟ قول', 'شكل الرد: سطرين', 'مثال: رصيدك كذا'];
const TEAMS = [['أ', ['منى', 'هدى', 'سامح', 'ليلى'], 'ice'], ['ب', ['كريم', 'نور', 'عمر', 'دينا'], 'cream'], ['ج', ['يوسف', 'مي', 'طارق', 'رنا'], 'orange']];
const CROWD = [0, 1, 2, 3].flatMap(i => TEAMS.map(([t, n, tone], k) => ({ text: `فريق ${t}: ${n[i]}`, tone, k, i })));

let S = null;   // حالة الموديل المبني

/* ---------- الرسم المشترك ---------- */
const reqY = i => REQ[1] + 1.2 - i * 1.95, staffY = i => STAFF[1] + 1.2 - i * 1.95, evY = i => EV[1] + 1.6 - i * 2.2;
const CALL = [[MX, MY, 5.5], [11, 28, 5], [18, READ_Y, 2.4]], CALLW = [[MX, MY, 5.5], [11, 26, 5], [18, WRITE_Y, 2.4]];
const BACK = [[18, READ_Y, 2.4], [12, 20.5, 4], [3, 17.4, 4.5]];

function begin() { for (const m of Object.values(S.cards)) m.visible = false; S.busy = 0; S.cells.fill(null); S.ccells.fill(null); S.sys = 'one'; S.sysCut = 0; S.space = { split: 9, q: -1 }; S.dots.length = 0; }
function put(key, p, k = 1) { const m = S.cards[key]; if (!m) throw new Error('no card ' + key); if (k <= 0.01) return; m.visible = true; const c = S.P[m.userData.part].c; m.position.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); m.scale.setScalar(k); }
function fly(key, u, t, d, pts) { if (u >= t && u <= t + d) { const k = sm(u, t, d); put(key, along(pts, k), Math.min(1, (u - t) / 0.15, (t + d - u) / 0.15 + 0.35)); } }
function dot(p, color = ORANGE, r = 0.42) { S.dots.push([p, color, r]); }

// سطور الصندوق: [الوقت, النص, النوع, جاي منين]. وبعدها الرد كلمة كلمة
function talk(u, lines, reply) {
  const sys = S.has('prompt'); let y = TOP - (sys ? (S.sys === 'one' ? 1 : 7) * PITCH + 0.5 : 0);
  for (const [t, text, tone, from] of lines) {
    const at = [BX, y - LH / 2, ZF], key = `l:${text}:${tone}`, k = sm(u, t, from ? 0.9 : 0.45); y -= PITCH * sm(u, t, 0.3);
    if (u < t) continue;
    const src = from === 'db' ? [...BACK, at] : from === 'space' ? [[CUBE[0] - 3, CUBE[1], 3], [4, 37, 7], at] : from === 'model' ? [[MX, MY, 5], at] : from === 'req' ? [[18, WRITE_Y, 2.4], [12, 19, 4], [3, 17.4, 4.5], at] : [[BX, y - 6, 9], at];
    put(key, along(src, k), 0.35 + 0.65 * k);
  }
  if (!reply) return y; const [t0, text, tone = 'ice'] = reply, words = text.split(' ').map(w => w.replace(/_/g, ' ')); let x = BX + LW / 2, ty = y - LH / 2; if (u > t0 - 1.1 && u < t0 + words.length * 0.32 + 0.3) S.busy = 1;
  words.forEach((w, i) => { const key = `w:${w}:${tone}`, cw = S.cards[key].userData.w, t = t0 + i * 0.32; if (x - cw < BX - LW / 2 - 0.3) { x = BX + LW / 2; ty -= PITCH; } x -= cw / 2; if (u > t) put(key, [x, ty, ZF], sm(u, t, 0.2)); else if (u > t - 0.32) dot(along([[MX + 5, MY, 0], [MX + 2, MY + 7, 2], [-3, MY + 2, 3], [x, ty, ZF]], (u - t + 0.32) / 0.32)); x -= cw / 2 + 0.25; });
  return y - PITCH;
}
const bad = (u, key, p, t = 1.1) => { if (u > t) put(key, p, sm(u, t, 0.25) * (1 + 0.03 * Math.sin(u * 5))); };
const staffRow = (u, t, i, tone, end = 99) => { if (u > t && u < end) put('hs:' + tone, [STAFF[0], staffY(i), 0.75], 1); };
// صف في جدول الطلبات: رقم، اسم، أول يوم (0 لـ 9)، الحالة
function reqRow(u, t, i, id, name, day, status, tone = ICE) {
  const k = sm(u, t, 0.4); if (k <= 0) return; const y = reqY(i), z = 0.75 + (1 - k) * 5; put(`q:${id}`, [REQ[0] + 7.4, y, z], k); put(`n:${name}`, [REQ[0] + 4.1, y, z], k); if (status) put(`s${i}:${status}`, [REQ[0] - 7, y, z], k);
  for (let d = 0; d < 3; d++) { const a = Math.floor(day), f = day - a, j = i * 10 + a + d; if (f < 0.5) S.cells[j] = tone; else S.cells[j + 1] = tone; }
}
function nearest(u, tq) { S.space.q = u - tq; }

/* ---------- كل تشغيل: دالة في الوقت u ---------- */
const FX = {
  chat(u) { talk(u, [[0.1, 'عاوز إجازة 3 أيام', 'cream']], [1.2, 'أرجو الموافقة على إجازة 3_أيام']); },
  generic(u) { talk(u, [[0, 'عاوز إجازة 3 أيام', 'cream']], [0.3, 'حسب نظام شركتك ...', 'red']); bad(u, 'x:رد عام', [BX, 31.5, 4]); },
  prompt(u) { talk(u, [[0.8, 'عاوز إجازة 3 أيام', 'cream']], [2.6, 'أهلًا أنا مساعد HR هنا', 'green']); },
  write(u) { S.sys = 'all'; S.sysU = u; talk(u, [[8.4, 'عاوز إجازة 3 أيام', 'cream']], [10, 'تحب أجهز الطلب؟', 'green']); },
  norule(u) { talk(u, [[0, 'العارضة كام يوم؟', 'cream']], [0.5, 'مش عندي', 'red']); bad(u, 'x:اللائحة مش موجودة', [BX, 30, 4]); },
  rag(u) {
    S.space.split = u - 1; nearest(u, 5); talk(u, [[4.4, 'العارضة كام يوم؟', 'cream'], [6.6, 'بند 4: العارضة 6 أيام', 'orange', 'space'], [6.9, 'بند 3: السنوية', 'orange', 'space'], [7.2, 'بند 5: الإخطار', 'orange', 'space']], [9, '6 أيام، بند_4', 'green']);
  },
  nobalance(u) { nearest(u, 0.1); talk(u, [[0, 'رصيدي كام؟', 'cream'], [0.5, 'بند 3: السنوية', 'orange', 'space'], [0.65, 'بند 5: الإخطار', 'orange', 'space']], [1.2, 'مش عندي', 'red']); bad(u, 'x:مفيش رقمي هنا', [CUBE[0], 30.2, 7]); },
  read(u) {
    talk(u, [[0.3, 'رصيدي كام؟', 'cream'], [1.6, 'نداء: get_leave_balance', 'ice', 'model'], [4.6, 'النتيجة: 9 أيام', 'orange', 'db']], [6.6, 'رصيدك 9 أيام', 'green']); if (u > 0.9 && u < 1.8) S.busy = 1;
    fly('c:get_leave_balance', u, 1.7, 1.3, CALL); if (u > 3 && u < 3.8) dot(along([[18, 25.6, 1], [18, staffY(1), 1.4]], (u - 3) / 0.8)); staffRow(u, 3.7, 1, 'orange'); if (u > 4 && u < 4.7) dot(along([[18, staffY(1), 1.4], [18, 25.6, 1]], (u - 4) / 0.7));
  },
  leak(u) { talk(u, [[0, 'ورصيد مديري؟', 'cream'], [0.15, 'نداء: get_leave_balance', 'ice', 'model'], [0.8, 'النتيجة: 21 يوم', 'red', 'db']], [1.5, 'رصيده 21 يوم', 'red']); fly('c:get_leave_balance', u, 0.05, 0.6, CALL); staffRow(u, 0.6, 1, 'orange', 0.61); staffRow(u, 0.6, 0, 'red'); bad(u, 'x:مش من حقي', [STAFF[0], 14.6, 1]); },
  auth(u) {
    talk(u, [[0.3, 'رصيدي كام؟', 'cream'], [3.6, 'النتيجة: 9 أيام', 'orange', 'db'], [6, 'ورصيد مديري؟', 'cream'], [9, 'النتيجة: مرفوض', 'red', 'db']], [10.6, 'مش مسموح', 'green']);
    fly('c:get_leave_balance', u, 0.9, 1.1, CALL); fly('c:get_leave_balance', u, 6.6, 1.1, CALL); for (const t of [1.6, 7.3]) if (u > t && u < t + 0.6) dot(along([[18, 20.6, 1.4], [18, 25.4, 1.6]], (u - t) / 0.6), GREEN);
    if (u > 2.2 && u < 5.6) { put('k:207 = 207', [18, 17, 1.5], sm(u, 2.2, 0.25)); staffRow(u, 2.8, 1, 'green'); } if (u > 7.9) { put('k:101 غير 207', [18, 17, 1.5], sm(u, 7.9, 0.25)); staffRow(u, 7.9, 0, 'red'); put('x:مرفوض', [18, 14.3, 1.5], sm(u, 8.3, 0.25)); }
  },
  fake(u) { talk(u, [[0, 'قدّم الطلب', 'cream']], [0.4, 'تم التقديم', 'red']); bad(u, 'x:مفيش طلب', [REQ[0], reqY(1), 4]); },
  create(u) {
    talk(u, [[0.3, 'قدّم الطلب', 'cream'], [1.6, 'نداء: create_leave_request', 'ice', 'model'], [4.4, 'النتيجة: طلب 1042', 'orange', 'req']], [6.4, 'اتسجل برقم 1042', 'green']); if (u > 0.9 && u < 1.8) S.busy = 1;
    fly('c:create_leave_request', u, 1.7, 1.3, CALLW); if (u > 3 && u < 3.7) dot(along([[13, WRITE_Y - 1.5, 1], [9, 15, 2], [REQ[0] + 6, reqY(0), 2]], (u - 3) / 0.7)); reqRow(u, 3.6, 0, '1042', 'أنا', 0, 'مسجل');
  },
  wrongday(u) { talk(u, [[0, '3 أيام الأسبوع الجاي', 'cream'], [0.2, 'نداء: create_leave_request', 'ice', 'model']], [1, 'اتسجل', 'red']); fly('c:create_leave_request', u, 0.05, 0.6, CALLW); reqRow(u, 0.6, 0, '1042', 'أنا', 1, 'مسجل', RED); bad(u, 'x:الأسبوع الغلط', [REQ[0] + 0.5, reqY(1), 4]); },
  confirm(u) {
    talk(u, [[0.3, '3 أيام الأسبوع الجاي', 'cream'], [1.2, 'نداء: create_leave_request', 'ice', 'model'], [8.2, 'النتيجة: طلب 1042', 'orange', 'req']], [10, 'اتسجل بعد موافقتك', 'green']); fly('c:create_leave_request', u, 1.2, 1.2, [...CALLW, [CONF[0], CONF[1] + 4, CONF[2] + 1]]);
    const done = u > 6.6; put(done ? 'f:اتوافق' : 'f:في الانتظار', [CONF[0] - 3, CONF[1] - 2.9, CONF[2] + 0.6], 1); put(u > 6 ? 'f:موافق!' : 'f:موافق', [CONF[0] + 3.4, CONF[1] - 2.9, CONF[2] + 0.6], u > 6 && u < 6.4 ? 0.9 : 1);
    const day = mix(1, 6, sm(u, 4, 1)); if (u > 2.2) for (let d = 0; d < 3; d++) S.ccells[Math.round(day) + d] = u > 4.9 ? GREEN : RED;
    if (u > 6.8 && u < 7.5) dot(along([[CONF[0], CONF[1] - 4, CONF[2]], [REQ[0] + 5, reqY(0), 2]], (u - 6.8) / 0.7)); reqRow(u, 7.4, 0, '1042', 'أنا', 6, 'مسجل');
  },
  silent(u) { talk(u, [[0, '3 أيام الأسبوع الجاي', 'cream']], [0.1, 'اتسجل بعد موافقتك']); reqRow(u + 1, 0, 0, '1042', 'أنا', 6, 'مسجل'); put('b:مفيش إشعارات', [BOSS[0], BOSS[1] - 0.9, 0.8]); put('p:0', [PAY[0] - 3, PAY[1] - 1.1, 0.8]); bad(u, 'x:محدش عرف', [PAY[0], -0.6, 1.5]); },
  events(u) {
    talk(u, [[0, '3 أيام الأسبوع الجاي', 'cream']], [0.1, 'اتسجل بعد موافقتك']); const ok = u > 4.6, W1 = [[-8, reqY(0), 1.5], [-9.6, 9.5, 1.5], [-11.3, BOSS[1], 1.5]];
    reqRow(u + 1, 0, 0, '1042', 'أنا', 6, u > 5.4 ? 'موافق' : 'مسجل', u > 5.4 ? GREEN : ICE); if (u > 0.8 && u < 1.9) dot(along(W1, (u - 0.8) / 1.1), ORANGE, 0.6); put(u < 1.9 ? 'b:مفيش إشعارات' : ok ? 'b:موافق' : 'b:إشعار: طلب 1042', [BOSS[0], BOSS[1] - 0.9, 0.8]);
    if (ok && u < 5.5) dot(along([...W1].reverse(), (u - 4.6) / 0.9), GREEN, 0.6); if (u > 5.8 && u < 6.7) dot(along([[BOSS[0], BOSS[1] - 2.4, 1.5], [PAY[0], PAY[1] + 2.4, 1.5]], (u - 5.8) / 0.9), ORANGE, 0.6); put(u > 6.7 ? 'p:3' : 'p:0', [PAY[0] - 3, PAY[1] - 1.1, 0.8]);
  },
  clash(u) { talk(u, [[0, '3 طلبات، نفس الأيام', 'cream']], null); [['1042', 'أنا'], ['1043', 'منى'], ['1044', 'كريم']].forEach(([a, b], i) => reqRow(u, 0.1 + i * 0.3, i, a, b, 6, '؟', RED)); put('b:موافق أو مرفوض', [BOSS[0], BOSS[1] - 0.9, 0.8]); put('p:0', [PAY[0] - 3, PAY[1] - 1.1, 0.8]); bad(u, 'x:3 من 4 غايبين', [REQ[0] + 0.5, reqY(3), 4]); },
  agent(u) {
    const T = [0.8, 3.6, 6.4], n = T.filter(t => u > t).length, day = [6, 3, 0], fix = sm(u, 8.2, 1);
    talk(u, [[0, '3 طلبات، نفس الأيام', 'cream'], [0.9, 'لفة 1: شوف الجدول', 'ice', 'model'], [2.2, 'النتيجة: 3 متعارضين', 'orange', 'db'], [3.7, 'لفة 2: شوف الأرصدة', 'ice', 'model'], [5, 'النتيجة: الأرصدة تكفي', 'orange', 'db'], [6.5, 'لفة 3: جرّب تبديل', 'ice', 'model'], [7.8, 'النتيجة: مفيش تعارض', 'orange', 'db']], [9.4, 'اقتراح للمدير', 'green']);
    if (u < 9) S.busy = 1; put('a:' + Math.max(1, n), [MX, 19.4, 1.4]); if (u < 9) for (let i = 0; i < 9; i++) { const v = S.loop.getPointAt((u / 2.8 + i / 9) % 1); dot([v.x, v.y, v.z], ORANGE, 0.34); }
    if (u > 4.3 && u < 5.4) staffRow(u, 4.3, 1, 'orange'); [['1042', 'أنا'], ['1043', 'منى'], ['1044', 'كريم']].forEach(([a, b], i) => reqRow(9, 0, i, a, b, mix(6, day[i], fix), u > 11.6 ? 'موافق' : '؟', fix > 0.9 ? (u > 11.6 ? GREEN : ICE) : RED));
    put(u < 10.2 ? 'b:موافق أو مرفوض' : u < 11.4 ? 'b:اقتراح: تبديل الأيام' : 'b:موافق', [BOSS[0], BOSS[1] - 0.9, 0.8]); put('p:0', [PAY[0] - 3, PAY[1] - 1.1, 0.8]);
  },
  crowd(u) { S.sys = 'one'; talk(u, CROWD.map((c, i) => [i * 0.07, c.text, c.tone]), [1.1, 'فريق أ: كريم', 'red']); bad(u, 'x:كريم من فريق ب', [MX + 1.5, 15.6, 3], 1.7); },
  orchestra(u) {
    const y0 = TOP - PITCH - 0.5; S.busy = u < 1.2 || (u > 6 && u < 8.6) ? 1 : 0;
    CROWD.forEach((c, i) => { const t = 1.1 + c.k * 0.35 + c.i * 0.12, k = sm(u, t, 1), at = [BX, y0 - i * PITCH - LH / 2, ZF], to = [WX[c.k] - 2.4, WY + 2.6 - c.i * 1.35, 1.9]; put(`l:${c.text}:${c.tone}`, along([at, [mix(BX, to[0], 0.5), 43, 7], to], k), mix(1, 0.62, k)); });
    TEAMS.forEach(([t], k) => { if (u > 2.8 && u < 5.4) for (let i = 0; i < 5; i++) dot([WX[k] - 0.2 + ((u * 0.9 + i / 5) % 1) * 5.4, WY + Math.sin(i * 2.4) * 1.5, Math.cos(i * 1.7) * 1.2], [ICE, CREAM, ORANGE][k], 0.22); });
    TEAMS.forEach(([t], k) => { const at = [BX, y0 - k * PITCH - LH / 2, ZF], q = sm(u, 5.2 + k * 0.3, 1); if (q > 0) put(`l:ملخص فريق ${t}:green`, along([[WX[k], WY - 3, 3], [mix(WX[k], BX, 0.5), 43, 7], at], q), 0.6 + 0.4 * q); });
    'خطة واحدة للكل'.split(' ').reduce((x, w, i) => { const key = `w:${w}:green`, cw = S.cards[key].userData.w; if (u > 7.4 + i * 0.32) put(key, [x - cw / 2, y0 - 3 * PITCH - LH / 2, ZF]); return x - cw - 0.25; }, BX + LW / 2);
  },
  edited(u) { S.sys = 'all'; S.sysU = 99; S.sysCut = sm(u, 0.2, 0.5); talk(u, [[0.3, 'إجازة الدراسة كام؟', 'cream']], [0.9, '15 يوم', 'red']); bad(u, 'x:مش في اللائحة', [BX, 21, 4.5], 1.4); },
  evals(u) {
    S.sys = 'all'; S.sysU = 99; const back = u > 7.6; S.sysCut = back ? 1 - sm(u, 7.6, 0.6) : 1; if (u > 1 && u < 5.6) S.busy = 1; const fail = u > 5.6;
    TESTS.forEach((t, i) => { const at = 1.6 + i * 1.1; if (u > at - 0.7 && u < at) dot(along([[-3, 28, 3], [-16, 24, 5], [EV[0] - 6, evY(i), 2]], (u - at + 0.7) / 0.7)); if (u > at) { const no = i === 3; put(`e:${t[2]}:${no ? 'red' : 'green'}`, [EV[0] - 5.9, evY(i), 0.8], sm(u, at, 0.25)); } });
    put(fail ? 'v:2x' : 'v:2', [EV[0] + 4, EV[1] - 8.3, 0.8]); put('v:1', [EV[0] - 4.2, EV[1] - 8.3, 0.8]); talk(u, [], null);
  },
  whole(u) {
    nearest(u, 0.7); talk(u, [[0.1, 'عاوز إجازة 3 أيام', 'cream'], [1.4, 'بند 3: السنوية', 'orange', 'space'], [3.8, 'النتيجة: 9 أيام', 'orange', 'db'], [8.6, 'النتيجة: طلب 1042', 'orange', 'req']], [13, 'إجازتك اتوافق عليها', 'green']);
    fly('c:get_leave_balance', u, 2.3, 1, CALL); staffRow(u, 3.4, 1, 'green'); if (u > 2 && u < 5.4) S.busy = 1; fly('c:create_leave_request', u, 5, 1, CALLW); const ok = u > 7;
    if (u > 6) { put(ok ? 'f:اتوافق' : 'f:في الانتظار', [CONF[0] - 3, CONF[1] - 2.9, CONF[2] + 0.6]); put(ok ? 'f:موافق!' : 'f:موافق', [CONF[0] + 3.4, CONF[1] - 2.9, CONF[2] + 0.6]); for (let d = 0; d < 3; d++) S.ccells[6 + d] = GREEN; }
    reqRow(u, 7.8, 0, '1042', 'أنا', 6, u > 11 ? 'موافق' : 'مسجل', u > 11 ? GREEN : ICE); const W1 = [[-8, reqY(0), 1.5], [-9.6, 9.5, 1.5], [-11.3, BOSS[1], 1.5]]; if (u > 8.6 && u < 9.5) dot(along(W1, (u - 8.6) / 0.9), ORANGE, 0.6);
    put(u < 9.5 ? 'b:مفيش إشعارات' : u < 10.6 ? 'b:إشعار: طلب 1042' : 'b:موافق', [BOSS[0], BOSS[1] - 0.9, 0.8]); if (u > 11 && u < 11.9) dot(along([[BOSS[0], BOSS[1] - 2.4, 1.5], [PAY[0], PAY[1] + 2.4, 1.5]], (u - 11) / 0.9), ORANGE, 0.6); put(u > 11.9 ? 'p:3' : 'p:0', [PAY[0] - 3, PAY[1] - 1.1, 0.8]);
    TESTS.forEach((t, i) => put(`e:${i === 3 ? 'مش عندي' : t[2]}:green`, [EV[0] - 5.9, evY(i), 0.8])); put('v:1', [EV[0], EV[1] - 8.3, 0.8]);
  },
};
const REPLIES = [...'أرجو الموافقة على إجازة 3_أيام'.split(' ').map(w => [w, 'ice']), ...'اتسجل بعد موافقتك'.split(' ').map(w => [w, 'ice']), ...'حسب نظام شركتك ... مش عندي رصيده 21 يوم تم التقديم اتسجل فريق أ: كريم 15 يوم'.split(' ').map(w => [w, 'red']), ...'أهلًا أنا مساعد HR هنا تحب أجهز الطلب؟ 6 أيام، بند_4 رصيدك 9 أيام مش مسموح اتسجل برقم 1042 بعد موافقتك اقتراح للمدير خطة واحدة للكل إجازتك اتوافق عليها'.split(' ').map(w => [w, 'green'])];
const LINES = [['عاوز إجازة 3 أيام', 'cream'], ['العارضة كام يوم؟', 'cream'], ['رصيدي كام؟', 'cream'], ['ورصيد مديري؟', 'cream'], ['قدّم الطلب', 'cream'], ['3 أيام الأسبوع الجاي', 'cream'], ['3 طلبات، نفس الأيام', 'cream'], ['إجازة الدراسة كام؟', 'cream'],
  ['بند 4: العارضة 6 أيام', 'orange'], ['بند 3: السنوية', 'orange'], ['بند 5: الإخطار', 'orange'], ['نداء: get_leave_balance', 'ice'], ['نداء: create_leave_request', 'ice'], ['النتيجة: 9 أيام', 'orange'], ['النتيجة: 21 يوم', 'red'], ['النتيجة: مرفوض', 'red'], ['النتيجة: طلب 1042', 'orange'],
  ['لفة 1: شوف الجدول', 'ice'], ['لفة 2: شوف الأرصدة', 'ice'], ['لفة 3: جرّب تبديل', 'ice'], ['النتيجة: 3 متعارضين', 'orange'], ['النتيجة: الأرصدة تكفي', 'orange'], ['النتيجة: مفيش تعارض', 'orange'], ...TEAMS.map(t => [`ملخص فريق ${t[0]}`, 'green']), ...CROWD.map(c => [c.text, c.tone])];
const WARN = ['رد عام', 'اللائحة مش موجودة', 'مفيش رقمي هنا', 'مش من حقي', 'مرفوض', 'مفيش طلب', 'الأسبوع الغلط', 'محدش عرف', '3 من 4 غايبين', 'كريم من فريق ب', 'مش في اللائحة'];

/* ---------- الحلقات ---------- */
const V1 = { yaw: 0.3, zoom: 1.75, at: [-3, 29, 0] }, VP = { yaw: 0.22, zoom: 2, at: [-6, 30.5, 0] }, V2 = { yaw: -0.1, zoom: 1.36, at: [4, 30, 0] }, V3 = { yaw: -0.02, zoom: 1.33, at: [4.5, 22, 0] }, V5 = { yaw: -0.02, zoom: 1.28, at: [4, 21, 0] }, V7 = { yaw: 0.1, zoom: 1.12, at: [0, 19, 0] }, V9 = { yaw: -0.1, zoom: 1.28, at: [3, 35, 0] }, VE = { yaw: 0.16, zoom: 1.3, at: [-13, 28, 0] }, WIDE = { yaw: 0.1, zoom: 0.94, at: [-5, 27.5, 0] };
const LOW = ['staff', 'login', 'requests', 'boss', 'payroll', 'events', 'confirm'], RIGHT = ['space', 'code', 'write', 'loop'];
const START = { tag: 'أبسط حل', say: 'هخلّي الـ AI ياخد لي إجازة 3 أيام.', fx: 'chat', loop: 9, view: V1, focus: ['model'], about: { name: 'شات بس', what: 'الموظف كتب طلبه، والموديل كتبله صيغة.', cause: 'الموديل بيقرا كل اللي في الصندوق، ويطلع Token واحد، ويرجع يقرا من تاني.' } };
const LINKS = [
  { tag: 'System Prompt', view: V1, p: { say: 'كتب الطلب! بس مش عارف أنا في أنهي شركة.', fx: 'generic', about: ['مشكلة: رد عام', 'الرد ينفع لأي شركة.', 'مفيش في الصندوق أي معلومة عن الشركة ولا عن دوره.'] },
    f: { say: 'تعليمات ثابتة: إنت مساعد HR في شركتنا.', fx: 'prompt', loop: 9, focus: ['prompt'], add: ['prompt'], far: [-6, 9, 14], about: 'prompt' },
    g: { say: 'نكتبه زي وصف وظيفي: 6 أقسام.', fx: 'write', loop: 16, view: VP, focus: ['prompt'], about: { name: 'كتابة الوصف الوظيفي', use: 'الدور، المهمة، بيخدم مين، القواعد وسببها، شكل الرد، ومثال.', why: 'ابدأ بنص قصير، جرّبه، وزوّد اللي ناقص حسب الغلط اللي يظهر.' } } },
  { tag: 'RAG', view: V2, p: { say: 'وصف وظيفي كويس، بس اللائحة مش عنده.', fx: 'norule', about: ['مشكلة: مش عنده اللائحة', 'رد "مش عندي" ومخمّنش، زي ما الوصف الوظيفي قاله.', 'نص اللائحة عمره ما دخل الصندوق.'], view: V1 },
    f: { say: 'أمين مكتبة: يجيب الصفحة، والموديل يقرا.', fx: 'rag', loop: 15, focus: ['space'], add: ['space'], far: [10, 6, 10], about: 'space' } },
  { tag: 'أداة قراءة', view: V3, p: { say: 'عارف القانون، ومش عارف رصيدي.', fx: 'nobalance', view: V2, about: ['مشكلة: رصيده مش في اللائحة', 'اللائحة فيها القاعدة، مش رقم كل موظف.', 'الرصيد بيتغير، ومكانه الداتابيز.'] },
    f: { say: 'هو يطلب، والكود ينفّذ: فاضل 9 أيام.', fx: 'read', loop: 12, keep: ['staff'], focus: ['code'], add: ['code', 'staff'], far: [14, 0, 10], about: 'code' } },
  { tag: 'صلاحيات', view: V3, p: { say: 'سألته عن رصيد مديري، فقاله لي!', fx: 'leak', focus: ['staff'], about: ['مشكلة: بيانات مكشوفة', 'سألت عن المدير، فجاب رصيده.', 'الكود بينفذ أي رقم يتبعت له.'] },
    f: { say: 'الكود بيسمع لهويتي، مش لكلامي.', fx: 'auth', loop: 16, keep: ['staff'], focus: ['login'], add: ['login'], far: [12, 0, 10], about: 'login' } },
  { tag: 'أداة كتابة', view: V5, p: { say: 'قال تم، والسيستم مافيهوش حاجة.', fx: 'fake', focus: ['requests'], with: ['requests'], about: ['مشكلة: تم على الورق بس', 'كتب "تم التقديم"، والجدول فاضي.', 'معندوش أداة تكتب، والكلام مش تنفيذ.'] },
    f: { say: 'اديناه أداة تكتب، مش بس تقرا.', fx: 'create', loop: 12, keep: ['requests'], focus: ['write'], add: ['write', 'requests'], far: [14, 0, 10], about: 'write' } },
  { tag: 'تأكيد بشري', view: V5, p: { say: 'اتسجل! بس في الأسبوع الغلط.', fx: 'wrongday', focus: ['requests'], about: ['مشكلة: نفذ من غير ما يسأل', 'سجل الأسبوع ده بدل الجاي.', 'مفيش خطوة بين فهمه والتنفيذ.'] },
    f: { say: 'يعرض عليّ الأول، وأنا اللي أدوس.', fx: 'confirm', loop: 15, keep: ['requests'], focus: ['confirm'], add: ['confirm'], far: [0, 0, 16], about: 'confirm' } },
  { tag: 'Workflow', view: V7, p: { say: 'الطلب متسجل صح، ومحدش في الشركة يعرف.', fx: 'silent', keep: ['requests'], focus: ['boss', 'payroll'], with: ['boss', 'payroll'], without: ['confirm'], about: ['مشكلة: الطلب واقف', 'المدير والرواتب معندهمش خبر.', 'التسجيل خطوة واحدة، والعملية فيها كذا خطوة.'] },
    f: { say: 'خطوات ثابتة: المدير، وبعده الرواتب.', fx: 'events', loop: 12, keep: ['requests', 'boss', 'payroll'], focus: ['events'], add: ['events', 'boss', 'payroll'], without: ['confirm'], far: [0, 0, 14], about: 'events' } },
  { tag: 'Agent', view: V7, p: { say: 'المسار يعرف آه أو لأ. والحل: نبدّل الأيام.', fx: 'clash', keep: ['boss'], focus: ['requests'], without: ['confirm'], about: ['مشكلة: حالة محدش كتبها', '3 من فريق فيه 4 طلبوا نفس الأيام.', 'المسار الثابت فيه موافقة أو رفض بس.'] },
    f: { say: 'Agent يدوّر على حل، والمدير يقرر.', fx: 'agent', loop: 17, keep: ['requests', 'boss', 'staff'], focus: ['loop'], add: ['loop'], without: ['confirm'], far: [0, -4, 12], about: 'loop' } },
  { tag: 'Orchestration', view: V9, p: { say: 'فريق واحد تمام. زحمة العيد؟ اتلخبط.', fx: 'crowd', view: V1, without: [...LOW, ...RIGHT], about: ['مشكلة: الصندوق اتزحم', 'كتب كريم في رد فريق أ، وهو من فريق ب.', 'كل الطلبات في صندوق واحد، والدقة بتقل لما السياق يكبر.'] },
    f: { say: 'منسق يقسم حسب اللي وصل، وكل واحد يمسك جزء.', fx: 'orchestra', loop: 13, focus: ['workers'], add: ['workers'], without: [...LOW, ...RIGHT], far: [0, 14, 6], about: 'workers' } },
  { tag: 'Evals', view: VE, p: { say: 'مسحنا سطر واحد، فرجع يخمّن ومحدش أخد باله.', fx: 'edited', view: VP, without: [...LOW, ...RIGHT, 'workers'], about: ['مشكلة: تعديل كسر حاجة', 'سطر القواعد اتمسح، فرجع يخمن.', 'مفيش حاجة بتقارن الرد بالإجابة الصح بعد كل تعديل.'] },
    f: { say: 'أي تعديل يمتحن الأول، وبعدين يعدّي.', fx: 'evals', loop: 13, keep: ['prompt'], focus: ['evals'], add: ['evals'], without: [...LOW, ...RIGHT, 'workers'], far: [-14, 0, 8], about: 'evals' } },
];
const NAMES = ['box', 'chat', 'model', 'moving', 'prompt', 'space', 'code', 'staff', 'login', 'write', 'requests', 'confirm', 'boss', 'payroll', 'events', 'loop', 'workers', 'evals'], FIRST = ['box', 'chat', 'model', 'moving'];
function plan() {
  const steps = [], on = new Set(FIRST), txt = a => Array.isArray(a) ? { name: a[0], what: a[1], cause: a[2] } : a;
  const add = (l, d, extra) => { const { with: w = [], without = [], add: _a, far: _f, about, ...rest } = d, shown = new Set([...on, ...w]); without.forEach(n => shown.delete(n)); steps.push({ view: l.view, glass: true, ...rest, focus: rest.focus ? [...rest.focus, 'chat', 'moving'] : [], about: txt(about), ...extra, hide: NAMES.filter(n => !shown.has(n)) }); };
  add({ view: V1 }, START);
  for (const l of LINKS) { const stay = l.p.with || []; add(l, l.p, { tag: l.tag, explode: Object.fromEntries(l.f.add.filter(n => !stay.includes(n)).map(n => [n, l.f.far])) }); l.f.add.forEach(n => on.add(n)); add(l, l.f); if (l.g) add(l, l.g); }
  steps.push({ tag: 'النظام كامل', say: 'الإجازة اتسجلت، والمدير وافق، والكل اتبلّغ.', fx: 'whole', loop: 18, glass: true, view: WIDE, hide: [], about: { name: 'النظام كامل', what: 'نفس طلب أول خطوة، ماشي لحد الرواتب.', cause: 'شيل أي قطعة، هترجع المشكلة اللي قبلها. وفي التنفيذ الفعلي ابدأ الصلاحيات والـ Evals بدري.' } });
  return steps;
}

// آخر خطوة: الجزء اللي يتسحب بالإيد، العطل بتاعه يرجع. ولو رجع قريب من مكانه يركب لوحده والنظام يشتغل
const TORN = { prompt: 'generic', space: 'norule', code: 'nobalance', staff: 'nobalance', login: 'leak', write: 'fake', requests: 'fake', confirm: 'wrongday', events: 'silent', boss: 'silent', payroll: 'silent', loop: 'clash', workers: 'crowd', evals: 'edited' };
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
  title: 'ليه الشات لوحده مايكفيش الشركة؟',
  size: 0.56, apartAll: true, stepsName: ['المراحل', 'مرحلة'],
  infoTitles: [['what', 'اللي حصل'], ['cause', 'السبب'], ['use', 'فايدته'], ['why', 'بيشتغل إزاي']],
  info: {
    box: { name: 'Context Window', use: 'كل النص اللي الموديل بيقراه قبل الرد.', why: 'التعليمات والمستندات ونتايج الأدوات والرسايل كلهم بيتحطوا هنا.' }, chat: 'box',
    model: { name: 'الموديل', use: 'يكمل النص.', why: 'يقرا الصندوق كله، يطلع Token واحد، يتضاف، ويعيد.' },
    prompt: { name: 'System Prompt', use: 'الوصف الوظيفي للموديل.', why: 'نص بيتبعت مع كل طلب. الموديل نفسه مابيتغيرش.' },
    space: { name: 'RAG', use: 'يجيب الجزء المناسب من مستندات الشركة.', why: 'كل جزء بيتحول لأرقام تعبر عن معناه. السؤال كمان، والأقرب يتضاف للصندوق.' },
    code: { name: 'أداة قراءة', use: 'توصل لبيانات متغيرة من السيستم.', why: 'الموديل يكتب اسم الأداة وبياناتها. كود الشركة ينفذ ويرجّع النتيجة.' }, staff: { name: 'جدول الموظفين', use: 'رصيد كل موظف.', why: 'الكود بس اللي بيقراه.' },
    login: { name: 'صلاحيات', use: 'كل واحد يشوف اللي مسموح له.', why: 'رقم الموظف جاي من تسجيل الدخول، والكود يقارنه قبل القراءة.' },
    write: { name: 'أداة كتابة', use: 'تسجل في السيستم.', why: 'الكود يراجع البيانات، يضيف صف، ويرجّع رقمه.' }, requests: { name: 'جدول الطلبات', use: 'السجل الرسمي للطلبات.', why: 'لو مفيش صف هنا، يبقى الطلب ماتقدمش.' },
    confirm: { name: 'تأكيد بشري', use: 'مفيش تنفيذ من غير موافقتك.', why: 'النداء يقف، بياناته تتعرض، وبعد الموافقة يتنفذ.' },
    events: { name: 'Workflow', use: 'يكمل العملية لآخرها.', why: 'الصف الجديد حدث، بيشغّل خطوات مكتوبة في الكود بترتيب ثابت.' }, boss: { name: 'شاشة المدير', use: 'القرار هنا.', why: 'بيوصلها إشعار من الـ Workflow.' }, payroll: { name: 'جدول الرواتب', use: 'أيام الإجازة المعتمدة.', why: 'بيتحدث بعد موافقة المدير.' },
    loop: { name: 'Agent', use: 'يحل حالة مالهاش خطوات مكتوبة.', why: 'يختار أداة، يشوف النتيجة، يقرر اللي بعدها. وليه حد أقصى للفات.' },
    workers: { name: 'Orchestration', use: 'شغل كتير من غير خلط.', why: 'المنسق يقرر التقسيم حسب اللي وصل. كل Agent بصندوقه، ويرجّع ملخص.' },
    evals: { name: 'Evals', use: 'يمسك الغلط قبل الموظفين.', why: 'أسئلة بإجابات معروفة تتعاد مع كل تعديل، ولو النتيجة نزلت التعديل يقف.' },
  },
  steps: null,

  async build(ctx) {
    if (S) { S.tex.dispose(); for (const p of Object.values(S.P)) p.mat.dispose(); } const { THREE } = ctx, V = (x, y, z) => new THREE.Vector3(x, y, z); await Promise.all(['ابج', 'abc 123'].map(t => document.fonts.load('600 40px Alexandria', t).catch(() => 0)));
    /* كل النصوص في صورة واحدة */
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 3072; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; let px = 4, py = 4, ph = 0; const seen = {}, PX = 38;
    const font = s => `600 ${s}px Alexandria,system-ui,Tahoma,sans-serif`;
    // لوحة نص: w = 0 يعني على قد الكلام. fill: 'none' للإطار بس
    const plate = (text, w, h, tone = 'ice', fill = 'rgba(4,28,53,.9)', line = true) => {
      const key = [text, w, h, tone, fill].join('|'); let r = seen[key];
      if (!r) {
        let size = h * PX * 0.64; g.font = font(size); const tw = g.measureText(text).width; if (!w) w = tw / PX + 0.7; const cw = Math.ceil(w * PX), ch = Math.ceil(h * PX), room = cw - 0.45 * PX; if (tw > room) size *= room / tw;
        if (px + cw + 4 > 2048) { px = 4; py += ph + 5; ph = 0; } if (py + ch > 3068) throw new Error('atlas full'); const c = TONES[tone] || tone;
        g.fillStyle = fill; g.beginPath(); g.roundRect(px + 1.5, py + 1.5, cw - 3, ch - 3, 9); if (fill !== 'none') g.fill(); if (line) { g.strokeStyle = c; g.lineWidth = fill === 'none' ? 9 : 2.5; g.globalAlpha = fill === 'none' ? 1 : 0.75; g.stroke(); g.globalAlpha = 1; }
        g.font = font(size); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0600-\u06ff]/.test(text) ? 'rtl' : 'ltr'; g.fillText(text, px + cw / 2, py + ch / 2 + size * 0.04);
        r = seen[key] = { w, h, u: [px / 2048, 1 - (py + ch) / 3072, (px + cw) / 2048, 1 - py / 3072] }; px += cw + 5; ph = Math.max(ph, ch);
      }
      const q = new THREE.PlaneGeometry(r.w, r.h), a = q.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? r.u[2] : r.u[0], a.getY(i) ? r.u[3] : r.u[1]); q.userData.w = r.w; return q;
    };
    const merge = list => { const pos = [], nor = [], uv = [], idx = []; let n = 0; for (const q of list) { const p = q.attributes.position, ix = q.index; pos.push(...p.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); if (ix) for (const i of ix.array) idx.push(i + n); else for (let i = 0; i < p.count; i++) idx.push(i + n); n += p.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o; };
    const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), wire = (pts, r = 0.13) => ctx.tube(pts, r, 40);
    const inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, undefined, n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); return m; };
    const grid = (pn, m) => { m.material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }); m.renderOrder = order(pn) + 0.05; P[pn].o.add(m); };
    const P = {}, cards = {}, ORDER = { confirm: 5.5, moving: 5.8 }, order = n => ORDER[n] || 5;
    // جزء: مجسم واحد مدموج + نصوص ثابتة مدموجة + حاجات إضافية. كل الإحداثيات في المشهد
    const part = (name, c, solids, texts = [], extra = [], flags = {}) => {
      const o = new THREE.Group(); o.position.set(...c); const t = q => q.translate(-c[0], -c[1], -c[2]); if (solids.length) o.add(new THREE.Mesh(t(merge(solids)))); for (const e of extra) o.add(e); Object.assign(o.userData, flags); ctx.part(name, o);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); if (texts.length) { const m = new THREE.Mesh(t(merge(texts)), mat); m.renderOrder = order(name); o.add(m); } P[name] = { c, o, mat };
    };
    const card = (pn, key, text, w, h, tone, fill, line) => { if (cards[key]) return; const q = plate(text, w, h, tone, fill, line), m = new THREE.Mesh(q, P[pn].mat); m.renderOrder = order(pn) + 0.1; m.visible = false; m.userData.part = pn; m.userData.w = q.userData.w; P[pn].o.add(m); cards[key] = m; };
    const say = (text, w, h, tone, x, y, z, fill, line) => plate(text, w, h, tone, fill, line).translate(x, y, z), bare = 'rgba(0,0,0,0)';

    part('box', [BX, 28, 0], [slab(13.4, 26.4, 5, BX, 28, 0)], [say('Context Window', 0, 2, 'ice', BX, 42.7, 2)]);
    part('chat', [BX, 28, 0], []); for (const [t, tone] of LINES) card('chat', `l:${t}:${tone}`, t, LW, LH, tone); for (const [w, tone] of REPLIES) { const t = w.replace(/_/g, ' '); card('chat', `w:${t}:${tone}`, t, 0, LH, tone); }
    /* الموديل: طبقات، وكل طبقة وحدات بتنور لما النص يعدي */
    const neurons = inst(new THREE.SphereGeometry(0.42, 8, 6), LAYERS * 16), M = new THREE.Matrix4(); for (let l = 0; l < LAYERS; l++) for (let i = 0; i < 16; i++) neurons.setMatrixAt(l * 16 + i, M.makeTranslation(-3.75 + l * 1.5, (i % 4 - 1.5) * 2.2, (Math.floor(i / 4) - 1.5) * 2.2)); 
    part('model', [MX, MY, 0], Array.from({ length: LAYERS }, (_, l) => slab(0.3, 9.4, 9.4, MX - 3.75 + l * 1.5, MY, 0)), [say('الموديل', 0, 2, 'ice', MX, 34.6, 0)], [neurons]);
    /* نقط متحركة: نص داخل، Token خارج، ونداءات */
    const dots = inst(new THREE.SphereGeometry(1, 10, 8), 90); part('moving', [0, 0, 0], [], [], [dots], { noSelect: true, ignoreSize: true }); for (const c of ['get_leave_balance', 'create_leave_request']) card('moving', 'c:' + c, c, 11, 1.8, 'orange'); for (const w of WARN) card('moving', 'x:' + w, w, 0, 2.3, 'red', 'rgba(60,10,6,.94)');
    /* System Prompt */
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1, 1).translate(0, -0.5, 0)); part('prompt', [BX, TOP + 0.2, 1.2], [], [], [sheet]); card('prompt', 'sys', 'System Prompt', LW, LH, 'orange'); PROMPT.forEach((t, i) => card('prompt', 'y' + i, t, LW, LH, i === 3 ? 'orange' : 'cream')); card('prompt', 'y3x', 'القواعد: اتمسحت', LW, LH, 'red', 'rgba(60,10,6,.94)');
    /* RAG: اللائحة 36 جزء، وكل جزء نقطة في فراغ المعاني. الأقرب محسوب بالمسافة */
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mids = [[-3, 2.6, 1.5], [3.2, 2.8, -1.5], [0.3, -3.2, 0.5]], pts = Array.from({ length: 36 }, (_, i) => mids[i % 3].map(v => v + (rnd() + rnd() + rnd() - 1.5) * 2.7)), ask = [-2.6, 2.2, 2.2], near = pts.map((p, i) => [Math.hypot(...p.map((v, k) => v - ask[k])), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(v => v[1]);
    const chunks = inst(new THREE.BoxGeometry(1, 1, 1), 36), links = inst(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, 0.5, 0), 3), probe = inst(new THREE.SphereGeometry(0.6, 14, 10), 1);
    part('space', CUBE, [slab(12.6, 12.6, 12.6, ...CUBE)], [say('فراغ المعاني', 0, 1.9, 'ice', CUBE[0], CUBE[1] + 7.6, 0)], [chunks, links, probe]); [['إجازات', 'orange'], ['رواتب', 'ice'], ['مواعيد', 'ice']].forEach(([t, tone], i) => card('space', 'z' + i, t, 0, 1.5, tone)); card('space', 'doc', 'لائحة الشركة', 0, 1.9, 'cream');
    /* الأدوات والجداول */
    part('code', [18, READ_Y, 0], [slab(13, 3.2, 1.6, 18, READ_Y, 0), wire([[MX + 4.4, MY, 0], [10, 28, 0], [11.6, READ_Y, 0]]), wire([[18, READ_Y - 1.6, -1.2], [18, 20, -1.6], [18, 12.6, -0.4]]), wire([[11.6, READ_Y - 0.8, 0], [9.6, 20.5, 0], [3, 16.8, 0], [-2.7, 18.6, 0]])], [say('', 12.8, 3, 'ice', 18, READ_Y, 0.85), say('get_leave_balance', 12.4, 1.7, 'ice', 18, READ_Y - 0.55, 0.92, bare, false), say('كود الشركة: قراءة', 12, 1.4, 'cream', 18, READ_Y + 0.85, 0.9, bare, false)]);
    const table = (name, c, w, title, head, rows, rh, extra) => { const n = rows.length, top = c[1] + (n * rh + 3.4) / 2; return { solids: [slab(w, 1.8, 1.1, c[0], top - 0.9, 0), ...rows.map((_, i) => slab(w, rh - 0.25, 1.1, c[0], extra(i), 0))], texts: [say('', w - 0.2, 1.7, 'cream', c[0], top - 0.9, 0.58), say(title, w - 0.6, 1.8, 'cream', c[0], top - 0.9, 0.62, bare, false), ...head.map(([t, x, cw]) => say(t, cw, 1.45, 'ice', c[0] + x, top - 2.55, 0.62, bare, false)), ...rows.map((_, i) => say('', w - 0.2, rh - 0.35, 'ice', c[0], extra(i), 0.58)), ...rows.flatMap((r, i) => r.map((t, j) => t ? say(t, head[j][2], rh * 0.92, 'cream', c[0] + head[j][1], extra(i), 0.62, bare, false) : null).filter(Boolean))] }; };
    let t = table('staff', STAFF, 13, 'جدول الموظفين', [['رقم', 4.4, 3.4], ['الاسم', 0.3, 4.4], ['الرصيد', -4.2, 4]], STAFF_ROWS, 1.95, staffY); part('staff', STAFF, t.solids, t.texts); for (const c of ['orange', 'red', 'green']) card('staff', 'hs:' + c, '', 13.4, 2.05, c, 'none');
    part('login', [18, 19.9, 0], [slab(12, 2, 1.4, 18, 19.9, 0), wire([[18, 20.9, 0.8], [18, 25.8, 0.8]])], [say('تسجيل الدخول: 207', 11.4, 1.6, 'green', 18, 19.9, 0.8)]); card('login', 'k:207 = 207', '207 = 207', 0, 1.9, 'green'); card('login', 'k:101 غير 207', '101 ≠ 207', 0, 1.9, 'red');
    part('write', [18, WRITE_Y, 0], [slab(13, 3.2, 1.6, 18, WRITE_Y, 0), wire([[MX + 4.4, 26, 0], [10, 25.4, 0], [11.6, WRITE_Y, 0]]), wire([[13, WRITE_Y - 1.6, 0], [11, 16, 0], [8, 12.6, 0]])], [say('', 12.8, 3, 'ice', 18, WRITE_Y, 0.85), say('create_leave_request', 12.4, 1.7, 'ice', 18, WRITE_Y - 0.55, 0.92, bare, false), say('كود الشركة: كتابة', 12, 1.4, 'cream', 18, WRITE_Y + 0.85, 0.9, bare, false)]);
    const cells = inst(new THREE.BoxGeometry(0.62, 1.2, 0.5), 40); for (let i = 0; i < 40; i++) cells.setMatrixAt(i, M.makeTranslation(-4.4 + (9 - i % 10) * 0.74 + (i % 10 < 5 ? 0.2 : 0), reqY(Math.floor(i / 10)) - REQ[1], 0.62));
    t = table('requests', REQ, 18, 'جدول الطلبات', [['رقم', 7.4, 3], ['الاسم', 4.1, 3], ['دلوقتي', 0.95, 3.7], ['الجاي', -2.9, 3.4], ['الحالة', -7, 3.4]], [[], [], [], []], 1.95, reqY); part('requests', REQ, t.solids, t.texts); grid('requests', cells);
    for (const q of ['1042', '1043', '1044']) card('requests', 'q:' + q, q, 3, 1.5, 'cream', bare, false); for (const q of ['أنا', 'منى', 'كريم']) card('requests', 'n:' + q, q, 3, 1.5, 'cream', bare, false); for (const i of [0, 1, 2]) for (const [q, c] of [['مسجل', 'ice'], ['موافق', 'green'], ['؟', 'red']]) card('requests', `s${i}:${q}`, q, 3.4, 1.45, c);
    const ccells = inst(new THREE.BoxGeometry(0.9, 1.4, 0.5), 10); for (let i = 0; i < 10; i++) ccells.setMatrixAt(i, M.makeTranslation((4.5 - i) * 1.08 + (i < 5 ? 0.2 : -0.2), -0.4, 0.8));
    part('confirm', CONF, [slab(13.4, 8.8, 0.8, ...CONF)], [say('', 13, 8.4, 'orange', CONF[0], CONF[1], CONF[2] + 0.45), say('تأكيد الطلب', 12, 2, 'cream', CONF[0], CONF[1] + 3.1, CONF[2] + 0.5, bare, false), say('الأسبوع ده', 5.4, 1.6, 'ice', CONF[0] + 2.9, CONF[1] + 1.2, CONF[2] + 0.5, bare, false), say('الجاي', 5.4, 1.6, 'ice', CONF[0] - 2.9, CONF[1] + 1.2, CONF[2] + 0.5, bare, false)]); grid('confirm', ccells);
    card('confirm', 'f:في الانتظار', 'في الانتظار', 6, 1.9, 'orange'); card('confirm', 'f:اتوافق', 'اتوافق', 6, 1.9, 'green'); card('confirm', 'f:موافق', 'موافق', 5, 1.9, 'cream'); card('confirm', 'f:موافق!', 'موافق', 5, 1.9, '#06240a', '#9be38a');
    part('boss', BOSS, [slab(12, 4.8, 0.9, ...BOSS)], [say('شاشة المدير', 11, 1.8, 'cream', BOSS[0], BOSS[1] + 1.35, 0.55)]); [['مفيش إشعارات', 'ice'], ['إشعار: طلب 1042', 'orange'], ['موافق', 'green'], ['موافق أو مرفوض', 'red'], ['اقتراح: تبديل الأيام', 'orange']].forEach(([q, c]) => card('boss', 'b:' + q, q, 11, 1.9, c));
    part('payroll', PAY, [slab(12, 4.6, 0.9, ...PAY)], [say('جدول الرواتب', 11, 1.8, 'cream', PAY[0], PAY[1] + 1.2, 0.55), say('موظف 207', 5.4, 1.7, 'cream', PAY[0] + 2.8, PAY[1] - 1.1, 0.55)]); card('payroll', 'p:0', 'إجازة: 0', 5.4, 1.7, 'ice'); card('payroll', 'p:3', 'إجازة: 3', 5.4, 1.7, 'green');
    part('events', [-11, 8, 0.6], [wire([[-8, reqY(0), 0.6], [-9.6, 9.5, 0.6], [-11.2, BOSS[1], 0.6]], 0.28), wire([[BOSS[0], BOSS[1] - 2.4, 0.6], [BOSS[0], 6.8, 0.9], [PAY[0], PAY[1] + 2.3, 0.6]], 0.28)]);
    /* لفة الـ Agent: الموديل، الكود، الصندوق، الموديل */
    const loopPts = [[MX + 4.6, 28, 1], [11.8, 27, 1.4], [10.6, 21, 1.4], [MX, 17.2, 1.4], [-3, 19.5, 1.4], [-3.4, 25, 1.2], [-0.6, 28, 1]], loop = new THREE.CatmullRomCurve3(loopPts.map(p => V(...p)), true); part('loop', [MX, 22, 1], [ctx.tube(loopPts, 0.22, 120, true)]); for (const n of [1, 2, 3]) card('loop', 'a:' + n, `لفة ${n} من 10`, 0, 2.1, 'orange');
    /* Agents متخصصة: لكل واحد صندوق وموديل */
    part('workers', [MX, WY, 0], WX.flatMap(x => [slab(8, 9, 3, x - 2.4, WY, 0), ...[0, 1, 2, 3].map(l => slab(0.22, 5.4, 5.4, x + 2.4 + l * 0.95, WY, 0)), wire([[MX, 35.6, 0], [mix(MX, x, 0.6), 41, -1], [x - 1, WY - 4.5, 0]], 0.13)]), [say('المنسق', 0, 2.2, 'orange', MX, 21.4, 0), ...TEAMS.map(([n], k) => say('Agent ' + (k + 1), 0, 1.7, 'orange', WX[k] - 1, WY + 5.7, 1))]);
    t = table('evals', EV, 17.6, 'اختبار كل تعديل', [['السؤال', 4.6, 7.6], ['المتوقع', -1.3, 4.4], ['الفعلي', -5.9, 4.4]], TESTS.map(r => [r[0], r[1]]), 2.2, evY); part('evals', EV, [...t.solids, slab(17.6, 2.4, 1.1, EV[0], EV[1] - 8.3, 0)], t.texts); TESTS.forEach((r, i) => card('evals', `e:${r[2]}:${i === 3 ? 'red' : 'green'}`, r[2], 4.4, 1.7, i === 3 ? 'red' : 'green')); card('evals', 'e:مش عندي:green', 'مش عندي', 4.4, 1.7, 'green');
    card('evals', 'v:1', 'النسخة 1: شغالة', 8, 1.9, 'green'); card('evals', 'v:2', 'النسخة 2: بتتختبر', 8, 1.9, 'orange'); card('evals', 'v:2x', 'النسخة 2: مرفوضة', 8, 1.9, 'red', 'rgba(60,10,6,.94)');
    tex.needsUpdate = true;
    S = { P, cards, tex, cells: Array(40).fill(null), ccells: Array(10).fill(null), dots: [], busy: 0, wave: 0, lit: 0, sys: 'one', sysU: 0, sysCut: 0, space: {}, loop, m: { neurons, dots, sheet, chunks, links, probe, cells, ccells }, pts, near, ask, V, M, col: new THREE.Color(), q: new THREE.Quaternion(), has: () => false };
    this.paint(ctx, 'whole', 17);
  },

  // يرسم حالة تشغيل معينة في لحظة معينة
  paint(ctx, fx, u) {
    const s = this.steps[ctx.step], { m, M, V, col, q } = S, shown = n => n !== gone && (fx === 'whole' || (!!s && !(s.hide || []).includes(n))); S.has = shown; begin(); FX[fx](u);
    /* System Prompt: سطر مطوي أو مفتوح */
    const all = S.sys === 'all'; if (!all) { put('sys', [BX, TOP - LH / 2, ZF]); m.sheet.scale.set(1, LH + 0.4, 1); }
    else { const n = PROMPT.filter((_, i) => S.sysU > 0.5 + i * 1.2).length; put('sys', [BX, TOP - LH / 2, ZF]); PROMPT.forEach((_, i) => { const k = sm(S.sysU, 0.5 + i * 1.2, 0.4), cut = i === 3 && S.sysCut > 0.5, p = [BX, TOP - (i + 1) * PITCH - LH / 2, ZF + (1 - k) * 6]; put(cut ? 'y3x' : 'y' + i, p, i === 3 ? k * (1 - 0.25 * Math.sin(Math.PI * S.sysCut)) : k); }); m.sheet.scale.set(1, LH + 0.4 + n * PITCH, 1); }
    /* النص الداخل للموديل */
    S.lit += ((S.busy ? 1 : 0.12) - S.lit) * (1 - Math.exp(-ctx.dt * 6)); S.wave += ctx.dt * (S.busy ? 1 : 0.25); const list = [...S.dots]; if (S.busy) for (let i = 0; i < 30; i++) { const k = (S.wave * 0.8 + i / 30) % 1, a = i * 2.399, r = 3.4 * Math.sqrt(((i * 7) % 30) / 30); list.push([[mix(-2.6, MX + 4.4, k), MY + Math.sin(a) * r, Math.cos(a) * r], ICE, 0.2]); }
    for (let i = 0; i < 90; i++) { const d = list[i]; if (d) { M.makeScale(d[2], d[2], d[2]).setPosition(...d[0]); m.dots.setColorAt(i, col.set(d[1])); } else M.makeScale(0, 0, 0); m.dots.setMatrixAt(i, M); } m.dots.instanceMatrix.needsUpdate = m.dots.instanceColor.needsUpdate = true;
    for (let i = 0; i < LAYERS * 16; i++) { const l = Math.floor(i / 16), w = 0.5 + 0.5 * Math.sin(S.wave * 9 - l * 1.1 + i * 2.7); m.neurons.setColorAt(i, col.set(ICE).multiplyScalar(0.05 + S.lit * w * w * 0.95)); } m.neurons.instanceColor.needsUpdate = true;
    /* فراغ المعاني */
    if (shown('space')) {
      const sp = S.space, hit = sp.q > 0.7; S.pts.forEach((p, i) => { const k = sm(sp.split, (i % 12) * 0.06 + Math.floor(i / 12) * 0.2, 1), home = [(i % 3 - 1) * 3.3, 5 - Math.floor(i / 3) * 0.9, 0], on = hit && S.near.includes(i), r = on ? 1.25 : 0.8; M.makeScale(mix(3, r, k), mix(0.6, r, k), mix(0.3, r, k)).setPosition(...mix3(home, p, k)); m.chunks.setMatrixAt(i, M); m.chunks.setColorAt(i, col.set(k < 0.5 ? CREAM : on ? ORANGE : ICE).multiplyScalar(on || k < 0.5 ? 1 : 0.5)); }); m.chunks.instanceMatrix.needsUpdate = m.chunks.instanceColor.needsUpdate = true;
      const fall = mix3([S.ask[0], 11, S.ask[2]], S.ask, sm(sp.q, 0, 0.6)); M.makeScale(...(sp.q > 0 ? [1, 1, 1] : [0, 0, 0])).setPosition(...fall); m.probe.setMatrixAt(0, M); m.probe.setColorAt(0, col.set(CREAM)); m.probe.instanceMatrix.needsUpdate = m.probe.instanceColor.needsUpdate = true;
      S.near.forEach((n, i) => { const a = V(...S.ask), d = V(...S.pts[n]).sub(a), L = d.length() * sm(sp.q, 0.6, 0.4); q.setFromUnitVectors(V(0, 1, 0), d.normalize()); M.compose(a, q, V(L ? 1 : 0, L, L ? 1 : 0)); m.links.setMatrixAt(i, M); m.links.setColorAt(i, col.set(ORANGE)); }); m.links.instanceMatrix.needsUpdate = m.links.instanceColor.needsUpdate = true;
      if (sp.split > 1.6) [[-3, 5.7, 3], [3.2, 5.7, 1], [0.3, -5.6, 3]].forEach((p, i) => put('z' + i, p.map((v, j) => v + CUBE[j]))); else put('doc', [CUBE[0], CUBE[1] - 5.6, 1.5], 1 - sm(sp.split, 0.4, 0.5));
    }
    for (const [mesh, l] of [[m.cells, S.cells], [m.ccells, S.ccells]]) { l.forEach((c, i) => mesh.setColorAt(i, c ? col.set(c) : col.set('#0c2a44').multiplyScalar(0.7))); mesh.instanceColor.needsUpdate = true; }
  },
  tick(ctx) {
    const s = this.steps[ctx.step], t = ctx.stepT, open = !s ? Math.max(0, 1 - t * 3) : ctx.prev < 0 ? sm(t, 0.5, 0.7) : 1; for (const [n, p] of Object.entries(S.P)) p.mat.opacity = open * (1 - (s?.keep?.includes(n) || n === 'chat' ? 0 : 0.5) * ctx.parts[n].mats.own.uFade.value);
    S.m.cells.material.opacity = S.P.requests.mat.opacity; S.m.ccells.material.opacity = S.P.confirm.mat.opacity;
    if (!S.tight) { S.tight = 1; for (const [n, h] of [['code', 1.6], ['write', 1.6], ['login', 1]]) { const b = ctx.parts[n].local; b.min.set(-6.5, -h, -0.8); b.max.set(6.5, h, 0.9); } } // المسك من اللوحة نفسها، مش من السلوك
    tear(ctx, s?.fx === 'whole'); if (s && gone) this.paint(ctx, TORN[gone], goneT); else if (s) this.paint(ctx, s.fx, s.loop ? (t - back) % s.loop : t);
  },
};

// الكلام اللي بيتقري وقت التسجيل، بنفس ترتيب الخطوات
const READ = [
  "هخلّي الـ AI ياخد لي إجازة 3 أيام. أبسط حل: أسأل الشات. الموديل بيقرا اللي في الصندوق ده، ويكتب الرد حتة حتة، وكل حتة مبنية على اللي قبلها.",
  "وكتبلي صيغة طلب كويسة. بس أنا فاضل لي كام يوم أصلًا؟ هنوصل لها. المشكلة الأول إن الصيغة دي تنفع لأي شركة، لأنه مش عارف هو شغال فين.",
  "زي أي موظف جديد: شاطر، بس ده أول يوم ليه. أول حاجة ياخدها وصف وظيفي، وهيقراه مع كل رسالة. طب نكتب فيه إيه؟",
  "ست حاجات: إنت مين، مهمتك إيه، بتخدم مين، قواعدك وسببها، شكل ردك، ومثال لرد كويس. وبص على السطر البرتقاني: مش عندك؟ قول. سطر صغير، بس هنرجع له في الآخر.",
  "وجرّبته: العارضة كام يوم؟ قال مش عندي. ما خمّنش، يعني السطر اشتغل. بس أنا لسه من غير إجابة، لأن اللائحة نفسها مش قدامه.",
  "مش هنحفّظهاله، هنجيب له أمين مكتبة. مش حافظ الكتب، بس عارف مكانها. كل جزء من اللائحة ليه عنوان حسب معناه. تسأل، يجيب أقرب صفحات ويحطها قدام الموديل، والموديل يقرا ويرد. نرجع لسؤالي: فاضل لي كام؟",
  "مش عارف. القاعدة موجودة في اللائحة، بس رصيدي أنا مش فيها. رصيدي في الداتابيز. (سكتة ثانيتين)",
  "ومش هندخّله الداتابيز، بس يقدر يطلب منها. عرّفناه أداة: هو يكتب اسمها وبياناتها، والكود ينفّذ ويرجّع النتيجة. تسعة أيام! طب لو طلب رصيد حد تاني؟",
  "سألته عن رصيد مديري، فقاله لي! واحد وعشرين يوم. الكود بينفّذ أي رقم يتبعت له، ومحدش سأل: إنت مين؟ (سكتة ثانيتين)",
  "السؤال ده يجاوب عليه تسجيل الدخول، مش كلامي. الكود بقى يقارن هويتي قبل ما يقرا أي صف. فمهما أقنعت الموديل، القرار مش عنده. كده القراية أمان. نقدّم الطلب؟",
  "قلت له: قدّمه. قال: تم. فتحت السيستم، ومفيش حاجة! أصل كل أدواته بتقرا بس. معندوش أداة تكتب، فكتب لي أنا كلمة: تم.",
  "ناقصه إيد تكتب. أداة تانية، بس دي بتغيّر في السيستم: الكود يراجع البيانات، يسجل، ويرجّع رقم الطلب. مفيش رقم؟ يبقى ما اتسجلش. نجرّب؟",
  "اتسجل فعلًا! بس في الأسبوع الغلط. فهم التاريخ غلط، ونفذ على طول من غير ما يسألني.",
  "لو كان وراني التاريخ الأول، كنت لحقته. فبقى يقف قبل التنفيذ ويعرض عليّ. أصلّح، أوافق، وساعتها بس يتنفذ. زي شاشة تأكيد التحويل في البنك. كده اتسجل صح. طب حد عرف؟",
  "محدش في الشركة كلها. الطلب نايم في السيستم بقاله يومين، والمدير مايعرفش، والرواتب مايعرفوش.",
  "الخبر لازم يمشي لوحده. أول ما الطلب يتسجل، تشتغل خطوات مكتوبة في الكود بترتيب ثابت: المدير الأول، وبعد موافقته الرواتب. بس خد بالك: المسار ده يعرف آه أو لأ، وبس.",
  "وجت حالة مش آه ولا لأ: 3 من فريق فيه 4 طلبوا نفس الأيام. الحل إننا نبدّل الأيام، ومفيش خطوة مكتوبة لكده. (سكتة ثانيتين)",
  "هنا عايزين اللي يفكر، مش اللي يمشي على ورقة. ده الـ Agent: يشوف الجدول، يقرر يعمل إيه بعدها، ويعيد لحد ما يوصل لاقتراح. وليه حد أقصى للفات، والقرار للمدير. ده فريق واحد. طب وفي العيد؟",
  "الطلبات نزلت كلها مرة واحدة. كل حاجة في صندوق واحد، فبدأ يخلط بين الفرق. كتب كريم في فريق أ، وهو من فريق ب.",
  "واحد ماسك كل حاجة هيتلخبط، فقسمناها. منسق يقرا اللي وصل ويوزّعه، وكل Agent ياخد جزء بمعلوماته بس، ويرجّع الملخص، والمنسق يجمع. العيد عدّى على خير. وبعدها حد لمس السطر البرتقاني.",
  "فاكره؟ مش عندك؟ قول. اتمسح وهما بيختصروا الوصف الوظيفي. سطر واحد، فالموديل رجع يخمّن، ومحدش أخد باله.",
  "وده اللي يخوّف: محدش أخد باله. من ساعتها أي تعديل بيمتحن الأول. أسئلة وإجاباتها الصح عندنا، نسألها من تاني ونقارن. نزل عن الحد؟ التعديل مايطلعش. نجرب الطلب الأولاني تاني؟",
  "عايز إجازة 3 أيام. عرف اللائحة، وعرف رصيدي، واستأذن قبل ما ينفذ. الإجازة اتسجلت، والمدير وافق، والكل اتبلّغ. شيل أي قطعة، ومشكلتها ترجع. مش مصدّق؟ هشيل تسجيل الدخول... (اسحبه) رصيد المدير ظهر تاني. تحب أشيل إيه كمان؟",
];
model.steps = plan().map((s, i) => ({ ...s, read: READ[i] }));
if (model.steps.length !== READ.length) throw new Error('READ and steps differ');
export default model;
