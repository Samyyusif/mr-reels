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
// النسخ الأولى (سلندر واحد وغطا سادة وكرنك ببنز واحد): محاولات مبسطة للشرح، على نفس القطر والمشوار وطول البيل. العجلة شكلها محسوب من مقاس 175/70R13 ومصغرة لـ 60% عشان ما تغطيش على الموتور، وعلبة التروس اللي بينها وبين الموتور مش مرسومة.
// ترتيب الخطوات منطق التصميم (كل حل بيطلع المشكلة اللي بعده)، مش ترتيب الاختراع في التاريخ.
// مش مرسوم: أغطية السير، المارش، الحساسات، الأسلاك، وعازل حرارة العادم.
const XC = [-131.25, -43.75, 43.75, 131.25], FIRE = [0, 540, 180, 360], R = 38.5, ROD = 122, CY = 307, CZ = 37, VX = 16.4, TILT = 11.15 * Math.PI / 180, S = Math.sin(TILT), C = Math.cos(TILT), DEG = Math.PI / 180, SEAT = 61.7;
const R1 = 24 * 8 / 2 / Math.PI, R2 = 2 * R1;
let theta = 0, run = 0, pace = 1, solo = false, open = true, camGo = 0, push = null, turn = 0;

// رفع الصباب من نفس معادلة شكل الكامة في build.py
function lift(phi, L) { const p = Math.abs(phi) * DEG, h = 61 * DEG, am = 17 * L / 7.26, v = 2 * L / h, p2 = v / am, ap = v / (h - p2); return p >= h ? 0 : p <= p2 ? L - am * p * p / 2 : ap * (h - p) ** 2 / 2; }
const wrap = a => ((a + 360) % 720 + 720) % 720 - 360, cyc = i => ((theta / DEG - FIRE[i]) % 720 + 720) % 720;
// camGo: الكامة سابقة معادها بكام درجة كرنك (من غير سير). open = false: الصبابات مقفولة لأن مفيش حاجة تفتحها
const inLift = i => open ? Math.max(0, lift(wrap(cyc(i) + camGo - 464) / 2, 7.26) - 0.2) : 0, exLift = i => open ? Math.max(0, lift(wrap(cyc(i) + camGo - 250) / 2, 6.96) - 0.25) : 0;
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
NAMES.push('petrol', 'wheel', 'tube1', 'lid1', 'lid4', 'crank1', 'belt1', 'fire', 'leak');
const RED = '#ff7a66', ICE = '#9fd8ff';
const p2 = (name, o) => ({ [name]: o, [name + 'F']: o });

// الموتور بيتبني: كل حلقة فيها مشكلة (p) وحل (f). add بيدخل مع الحل، وdrop بيخرج معاه، وfx هو العطل اللي بيبان
const PRE = { yaw: -0.42, zoom: 1.5, at: [225, 20, 0] }, MID = { yaw: 0.35, zoom: 1.2, at: [0, 90, 0] };
const LINKS = [
  { tag: 'البنزين', view: PRE, start: ['wheel', 'petrol'], f0: { say: 'العجلة دي لازم تلف. والطاقة كلها جوه البنزين.', focus: ['petrol'], about: { name: 'الغرض', what: 'عربية عايزة تتحرك، يعني عجلة عايزة تلف. ومعانا بنزين فيه طاقة كيميائية بتطلع حرارة لما يتحرق.', cause: 'الموتور كله شغلته حاجة واحدة: ياخد الحرارة دي ويحولها للف.' } },
    p: { say: 'ولّعناه: حرارة في كل ناحية، والعجلة واقفة.', focus: ['fire'], with: ['fire'], fx: 'burst', labels: [{ part: 'wheel', text: 'الحركة: صفر', color: RED, at: [0, 0.03, 0] }], about: { name: 'مشكلة: النار حرة', what: 'الغاز سخن واتمدد، بس في كل الاتجاهات.', cause: 'مفيش حاجة تمسك التمدد وتوجهه، فالحرارة راحت في الهوا.' } },
    f: { say: 'حبسنا النار في علبة، وسبنا حيطة واحدة تتحرك.', focus: ['pistons'], add: ['tube1', 'lid1', 'pistons'], drop: ['petrol'], fx: 'push', about: { name: 'السلندر والبستم', use: 'السلندر بيحبس الغاز، والبستم هو الحيطة الوحيدة اللي بتتحرك، فكل التمدد بقى زقة في اتجاه واحد.', why: 'السلندر مدور عشان الضغط يتوزع بالتساوي على جداره، وعشان البستم يقفل عليه من كل ناحية. قطره هنا 81 مم.' } } },
  { tag: 'الكرنك', view: PRE, p: { say: 'البستم اتزق لتحت. بس العجلة عايزة لف، مش زق.', focus: ['wheel'], fx: 'push', labels: [{ part: 'wheel', text: 'لسه واقفة', color: RED, at: [0, 0.03, 0] }], about: { name: 'مشكلة: زقة مستقيمة', what: 'البستم بينزل في خط مستقيم ويقف.', cause: 'مفيش حاجة تحول الخط المستقيم لدايرة، ولا حاجة ترجّع البستم لفوق تاني.' } },
    f: { say: 'بيل وكرنك، زي رجلك على بدال العجلة.', focus: ['crank1', 'rods'], add: ['rods', 'crank1'], about: 'crank' } },
  { tag: 'الحدافة', view: PRE, p: { say: 'لفّت! بس الزقة لحظة، وبعدها محدش بيزق.', focus: ['crank1'], fx: 'stall', labels: [{ part: 'wheel', text: () => turn > 0.05 ? 'بتلف' : 'وقفت', color: RED, at: [0, 0.03, 0] }], about: { name: 'مشكلة: بيقف بعد الزقة', what: 'البستم وصل تحت والكرنك وقف معاه.', cause: 'النار بتزق في شوط واحد بس. باقي الأشواط محتاجة حد يكمل اللفة ويطلّع البستم.' } },
    f: { say: 'قرص تقيل يخزن الزقة ويكمل بيها اللفة.', focus: ['flywheel'], add: ['flywheel'] } },
  { tag: '4 سلندرات', view: PRE, p: { say: 'بيلف، بس زقة واحدة كل لفتين. العربية بترعش.', focus: ['fire'], fx: 'shake', labels: [{ part: 'tube1', text: 'زقة كل لفتين', color: RED }], about: { name: 'مشكلة: رعشة وقوة قليلة', what: 'اللفة بتسرع مع الزقة وتبطأ بعدها.', cause: 'سلندر واحد بيزق نص لفة من كل لفتين. لو كبرنا الحدافة زيادة، العربية تتقل وتبطأ في الاستجابة.' } },
    f: { view: MID, say: 'أربع سلندرات بالدور: زقة كل نص لفة.', focus: ['block'], add: ['block', 'caps', 'crank', 'lid4'], drop: ['tube1', 'lid1', 'crank1', 'wheel'], labels: [{ part: 'lid4', text: () => 'الدور على سلندر ' + (FIRE.map((_, i) => i).sort((a, b) => cyc(a) - cyc(b))[0] + 1) }] } },
  { tag: 'الخلوص', view: { yaw: 0.35, zoom: 1.35, at: [0, 120, 0] }, p: { say: 'البستم على مقاس السلندر بالظبط. سخن، اتمدد، وقفش.', focus: ['pistons'], fx: 'jam', labels: [{ part: 'lid4', text: 'الخلوص: صفر', color: RED }], about: { name: 'مشكلة: البستم قفش', what: 'الموتور لف شوية، وبعدين البستم مسك في الجدار.', cause: 'الألومنيوم بيتمدد بالحرارة أكتر من حديد البلوك، والبستم في وش النار.' } },
    f: { say: 'صغّرناه قد شعراية، فبقى له مكان يتمدد.', focus: ['pistons'], labels: [{ part: 'lid4', text: 'الخلوص 0.07 مم' }] } },
  { tag: 'الشنابر', view: { yaw: 0.35, zoom: 1.35, at: [0, 120, 0] }, p: { say: 'بس الضغط بقى يهرب من الشعراية دي.', focus: ['leak'], with: ['leak'], fx: 'blowby', labels: [{ part: 'lid4', text: 'ضغط بيهرب', color: RED }], about: { name: 'مشكلة: تسريب', what: 'الغاز بينزل حوالين البستم للكارتير بدل ما يزقه.', cause: 'المسافة اللي سبناها للتمدد هي نفسها طريق للهروب.' } },
    f: { say: 'حلقات مفتوحة بتفرد على الجدار وتقفل الطريق.', focus: ['rings'], add: ['rings'], labels: [{ part: 'lid4', text: '3 شنابر لكل بستم' }] } },
  { tag: 'وش السلندر', p: { say: 'المحروق محبوس جوه، ومفيش هوا جديد يدخل.', focus: ['fire'], fx: 'stale', labels: [{ part: 'lid4', text: 'هوا جديد: صفر', color: RED }], about: { name: 'مشكلة: الموتور اتخنق', what: 'أول شحنة اتحرقت وفضلت جوه.', cause: 'الغطا سادة. النار محتاجة أكسجين جديد كل مرة، والمحروق لازم يخرج الأول.' } },
    f: { say: 'سقف بأبواب: صبابات تدخل، وصبابات تخرج.', focus: ['valvesIn', 'valvesEx'], add: ['head', 'valvesIn', 'valvesEx', 'gas'], drop: ['lid4', 'fire'], about: 'valvesIn', slow: 0.5, labels: [{ part: 'head', text: () => 'سلندر 1: ' + stroke(0) }] } },
  { tag: 'الجوان', p: { say: 'الضغط بيرفع السقف ويسرّب من تحته.', focus: ['leak'], with: ['leak'], without: ['gas'], lift: ['head', 'valvesIn', 'valvesEx'], fx: 'lift', labels: [{ part: 'head', text: 'بيسرّب', color: RED }], about: { name: 'مشكلة: السقف بيسرّب', what: 'النار بتخرج من بين البلوك ووش السلندر.', cause: 'معدن على معدن عمره ما يقفل بالكامل، والانفجار بيزق السقف لفوق كل مرة.' } },
    f: { say: 'جوان يسد، وعشر مسامير طويلة تشد.', focus: ['gasket', 'headbolts'], add: ['gasket', 'headbolts'], labels: [{ part: 'head', text: '10 مسامير' }] } },
  { tag: 'الكامات', view: { yaw: 0.6, pitch: 0.12, zoom: 1.35, at: [0, 230, 0] }, p: { say: 'الأبواب محتاجة حد يفتحها ويقفلها طول الوقت.', focus: ['valvesIn', 'valvesEx'], without: ['gas'], fx: 'shut', labels: [{ part: 'head', text: 'مقفولة', color: RED }], about: { name: 'مشكلة: مين بيفتح؟', what: 'الصبابات في مكانها، بس مفيش حاجة بتحركها.', cause: 'كل صباب لازم يفتح مرة ويقفل مرة كل لفتين، يعني 25 مرة في الثانية على 3000 لفة.' } },
    f: { say: 'كامة تزق تفتح، وسوستة ترجّع تقفل.', focus: ['camIn', 'camEx', 'springs'], add: ['camIn', 'camEx', 'camcaps', 'springs', 'lifters'], about: 'camEx', slow: 0.5 } },
  { tag: 'الكاتينة', view: { yaw: 0.95, zoom: 1.2, at: [-40, 150, 0] }, p: { say: 'بس الكامة بتفتح على مزاجها، مش مع البستم.', focus: ['camIn', 'camEx'], without: ['gas'], fx: 'drift', slow: 0.5, labels: [{ part: 'camIn', text: () => stroke(0) + '، والسحب ' + (inLift(0) > 0.5 ? 'مفتوح' : 'مقفول'), color: RED, at: [0, 0.05, 0] }], about: { name: 'مشكلة: مفيش معاد', what: 'صباب السحب بيفتح في أي شوط، حتى وقت الضغط.', cause: 'الكامة والكرنك كل واحد بيلف لوحده. لو الصباب فتح غلط، الضغط بيضيع والموتور ما يشتغلش.' } },
    f: { say: 'سير مسنن يربطهم: لفتين كرنك، لفة كامة.', focus: ['timing'], add: ['timing', 'idler'], slow: 0.6, labels: [{ part: 'camIn', text: () => 'كرنك ' + (theta / 6.283185 % 2).toFixed(1) + ' لفة، كامة ' + (theta / 12.56637 % 1).toFixed(1), at: [0, 0.05, 0], size: 0.03 }] } },
  { tag: 'السحب', view: { yaw: 2.4, zoom: 1.15, at: [0, 190, -80] }, p: { say: 'الهوا داخل لوحده، والبنزين لسه بره.', focus: ['gas'], slow: 0.5, labels: [{ part: 'head', text: 'بنزين: صفر', color: RED, at: [0, 0.05, 0] }], about: { name: 'مشكلة: هوا من غير بنزين', what: 'كل سلندر بيسحب هوا بس، ومن غير تنظيم.', cause: 'البنزين لازم يدخل بكمية محسوبة ويتبخر في الهوا قبل ما يتحرق.' } },
    f: { say: 'مواسير توزع الهوا، ورشاش يرش لكل سلندر.', focus: ['intake', 'injectors'], glass: true, add: ['intake', 'injectors'], slow: 0.5 } },
  { tag: 'البوجيه', view: { yaw: 0.35, zoom: 1.3, at: [30, 210, 0] }, p: { say: 'لحد دلوقتي فرضنا النار. مين هيولعها؟', focus: ['gas'], fx: 'dead', labels: [{ part: 'camIn', text: 'مفيش شرارة', color: RED, at: [0, 0.06, 0] }], about: { name: 'مشكلة: مين يولع؟', what: 'الخليط دخل واتضغط، وما ولعش. الموتور لف شوية ووقف.', cause: 'البنزين هنا مش بيولع من الضغط لوحده في المعاد اللي عايزينه. محتاج شرارة في لحظة محددة.' } },
    f: { say: 'بوجيه في نص السقف، وموزع يديله الدور.', focus: ['plugs', 'distributor'], add: ['plugs', 'distributor'], slow: 0.6, labels: [{ part: 'camIn', text: () => 'شرارة سلندر ' + (FIRE.map((_, i) => i).sort((a, b) => cyc(a) - cyc(b))[0] + 1), at: [0, 0.06, 0] }] } },
  { tag: 'العادم', view: { yaw: 0.45, pitch: 0.1, zoom: 1.15, at: [0, 180, 90] }, p: { say: 'نفخة كل سلندر بتزنق على اللي جنبه.', focus: ['gas'], fx: 'cross', slow: 0.5, labels: [{ part: 'camEx', text: 'العادم بيرجع', color: RED, at: [0, 0.05, 0] }], about: { name: 'مشكلة: العادم بيرجع', what: 'الغاز السخن خارج جنب الموتور على طول، ونفخة سلندر بتوصل لباب السلندر اللي جنبه.', cause: 'الفتحات قريبة من بعض، ومفيش طريق منفصل لكل واحد.' } },
    f: { say: 'ماسورة لكل واحد، ويتجمعوا بعيد.', focus: ['exhaust'], glass: true, add: ['exhaust'], slow: 0.5 } },
  { tag: 'الزيت', view: { yaw: 0.35, zoom: 1.08, at: [-10, 95, 0] }, p: { say: 'حديد بيحك في حديد: يسخن ويتاكل.', focus: ['crank'], without: ['gas'], fx: 'grind', labels: [{ part: 'crank', text: 'احتكاك', color: RED, at: [0, -0.07, 0.08] }], about: { name: 'مشكلة: احتكاك', what: 'الكرنك بيلف على الكراسي ناشف، فبيبطأ ويسخن.', cause: 'المعدنين بيلمسوا بعض تحت حمل الانفجار. من غير زيت ممكن يلحموا في بعض.' } },
    f: { say: 'سبيكة طرية، وطلمبة تحط بينهم طبقة زيت.', focus: ['mains', 'oilpump', 'oil'], add: ['mains', 'oilpump', 'oil'], without: ['gas'], about: 'mains', slow: 0.5 } },
  { tag: 'الكارتير', view: { yaw: 0.3, pitch: 0.1, zoom: 1.02, at: [0, 70, 0] }, p: { say: 'الزيت بينزل على الأرض، والطلمبة هتسحب هوا.', focus: ['leak'], with: ['leak'], without: ['gas'], fx: 'drip', slow: 0.5, labels: [{ part: 'crank', text: 'الزيت بيخلص', color: RED, at: [0, -0.09, 0.1] }], about: { name: 'مشكلة: الزيت بيضيع', what: 'الزيت عمل شغله وساح من الكراسي لتحت.', cause: 'مفيش حاجة تجمعه وترجعه للطلمبة، فالدورة مفتوحة من آخرها.' } },
    f: { say: 'حوض يجمعه، ومصفاة في أغوط حتة.', focus: ['pan', 'strainer'], add: ['pan', 'strainer'], without: ['gas'], about: 'pan', slow: 0.5, glass: true } },
  { tag: 'الفلتر', view: { yaw: 0.45, zoom: 1.08, at: [-10, 95, 20] }, p: { say: 'الزيت بيرجع بالرايش، ويلف بيه تاني.', focus: ['leak'], with: ['leak'], without: ['gas'], fx: 'chips', slow: 0.5, labels: [{ part: 'crank', text: 'رايش في الزيت', color: RED, at: [0, 0.0, 0.1] }], about: { name: 'مشكلة: زيت وسخ', what: 'حتت معدن صغيرة ماشية مع الزيت للكراسي.', cause: 'الأجزاء الجديدة بتطلّع رايش والحرق بيطلّع كربون، والمصفاة بتمسك الكبير بس.' } },
    f: { say: 'فلتر في السكة قبل ما يوصل للكراسي.', focus: ['oilfilter'], glass: true, add: ['oilfilter'], without: ['gas'], slow: 0.5 } },
  { tag: 'الغطا', view: { yaw: 0.35, pitch: 0.18, zoom: 1.3, at: [0, 270, 0] }, p: { say: 'والكامات بتطرطش الزيت من فوق.', focus: ['leak'], with: ['leak'], without: ['gas', 'oil'], fx: 'splash', labels: [{ part: 'camIn', text: 'زيت بيطير', color: RED, at: [0, 0.08, 0] }], about: { name: 'مشكلة: طرطشة', what: 'الزيت اللي بيزيت الكامات بيطير بره الموتور.', cause: 'الكامات بتلف بسرعة والوش مفتوح من فوق.' } },
    f: { say: 'غطا خفيف، شغلته يقفل بس.', focus: ['cover'], add: ['cover'], without: ['gas', 'oil'] } },
  { tag: 'المية', view: { yaw: 0.45, zoom: 1.15, at: [-20, 140, 0] }, p: { say: 'النار شغالة، والحرارة بتزيد ومحدش بيشيلها.', focus: ['leak'], with: ['leak'], without: ['gas', 'oil'], fx: 'heat', labels: [{ part: 'cover', text: () => 'الحرارة ' + '▲'.repeat(1 + Math.floor(run / 60) % 5), color: RED }], about: { name: 'مشكلة: سخونة', what: 'الحرارة بتتجمع في البلوك والوش كل دورة.', cause: 'جزء كبير من حرارة البنزين بيروح للمعدن. لو ما خرجتش، الزيت يفقد شغله والوش يتعوج.' } },
    f: { say: 'مية تلف حواليهم، وطلمبة بيلفها الكرنك.', focus: ['water', 'waterpump'], add: ['water', 'waterpump', 'waterpipes', 'crankpulley', 'belt1'], without: ['gas', 'oil'], about: 'water', slow: 0.5 } },
  { tag: 'الترموستات', view: { yaw: -0.35, pitch: 0.15, zoom: 1.15, at: [60, 120, -20] }, p: { say: 'حلينا السخونة، فطلعت العكس: الصبح بيفضل ساقع.', focus: ['water'], without: ['gas', 'oil'], slow: 0.5, labels: [{ part: 'cover', text: 'لسه ساقع', color: ICE }], about: { name: 'مشكلة: بيسخن ببطء', what: 'المية رايحة الردياتير من أول ثانية، فبتبرد موتور لسه ما سخنش.', cause: 'الموتور الساقع بيحرق بنزين أكتر ويتاكل أسرع.' } },
    f: { say: 'باب شمع: مقفول وهو ساقع، ويفتح عند 82.', focus: ['thermostat'], glass: true, add: ['thermostat'], without: ['gas', 'oil'], slow: 0.5, labels: [{ part: 'cover', text: 'يفتح عند 82 درجة' }] } },
  { tag: 'الدينامو', view: { yaw: 1.0, zoom: 1.0, at: [-90, 100, 0] }, p: { say: 'الشرارة والرشاشات بتسحب كهربا، والبطارية هتفضى.', focus: ['plugs', 'injectors'], without: ['gas', 'oil', 'water'], labels: [{ part: 'cover', text: () => 'البطارية ' + '●'.repeat(4 - Math.floor(run / 70) % 5) + '○'.repeat(Math.floor(run / 70) % 5), color: RED }], about: { name: 'مشكلة: البطارية بتفضى', what: 'كل شرارة وكل رشة بنزين بتاخد كهربا.', cause: 'البطارية بتخزن بس، مش بتولد.' } },
    f: { say: 'نفس السير يلف دينامو يشحنها.', focus: ['alternator', 'accbelt'], add: ['alternator', 'accbelt'], drop: ['belt1'], without: ['gas', 'oil', 'water'], labels: [{ part: 'cover', text: 'البطارية ●●●●' }] } },
];
const INNER = ['headbolts', 'camcaps', 'gasket', 'oil', 'water', 'rings', 'mains', 'strainer'], WHOLE = NAMES.filter(n => !['petrol', 'tube1', 'lid1', 'lid4', 'crank1', 'belt1', 'fire', 'leak', 'oil', 'water', ...INSIDE, ...INNER].includes(n)), WIDE = { yaw: -0.36, zoom: 0.86, at: [80, 90, 0] };
const less = (list, out = []) => NAMES.filter(n => !list.includes(n) || out.includes(n));
function plan(apart) {
  const steps = [], on = new Set(), far = n => (apart[n] || [0, 300, 0]).map(v => v * 0.7), add = (l, d, extra) => { const { with: w = [], without, add: a, drop, lift, ...rest } = d; steps.push({ view: l.view || MID, ...rest, ...extra, hide: less([...on, ...w], without) }); };
  steps.push({ tag: 'الموتور كله', say: 'معايا بنزين، وعايز أحرك عربية. الموتور ده طلع إزاي؟', hide: less(WHOLE), view: WIDE });
  for (const l of LINKS) {
    if (l.start) { l.start.forEach(n => on.add(n)); add(l, l.f0, { tag: 'الغرض' }); }
    // الجزء الجديد بيستنى بعيد ومستخبي في خطوة المشكلة، فبيدخل طاير في خطوة الحل
    const e = Object.fromEntries((l.f.add || []).filter(n => !FLOWS.includes(n)).map(n => [n, far(n)])); for (const n of l.p.lift || []) e[n] = [0, 9, 0];
    if (l.p.with?.includes('fire')) on.add('fire'); add(l, l.p, { tag: l.tag, explode: e }); (l.f.add || []).forEach(n => on.add(n)); (l.f.drop || []).forEach(n => on.delete(n)); add(l, l.f, { view: l.f.view || l.view || MID });
  }
  steps.push({ tag: 'النهاية', say: 'دخل بنزين، وطلعت لفة. وكل جزء حل مشكلة.', hide: less(WHOLE), labels: [{ text: 'بنزين ← حرارة ← زقة ← لفة' }], slow: 0.8, view: WIDE, about: { name: 'النهاية', what: 'رجعنا للغرض: العجلة بتلف. بينها وبين الموتور علبة تروس مش مرسومة هنا.', cause: 'مفيش جزء اتحط زيادة. شيل أي واحد، هترجع المشكلة اللي قبله.' } });
  return steps;
}

const model = {
  title: 'إزاي البنزين بيحرك العربية؟',
  size: 0.5,
  stepsName: ['المراحل', 'مرحلة'],
  infoTitles: [['what', 'اللي حصل'], ['cause', 'السبب'], ['use', 'فايدته'], ['why', 'ليه شكله كده']],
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

    // النسخ الأولى: سلندر لوحده، غطا سادة، كرنك ببنز واحد، والعجلة
    const lathe = (p, n = 56) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n), X3 = XC[3], bar = (r, x0, x1, y = 0, n = 32) => new THREE.CylinderGeometry(r, r, x1 - x0, n).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, 0), M = g => new THREE.Mesh(g);
    const at = (g, x, y = 0, z = 0) => { const m = M(g); m.position.set(x, y, z); return m; };
    ctx.tube = part('tube1', at(lathe([[40.5, 68], [48, 68], [48, 191], [40.5, 191], [40.5, 68]]), X3)); part('lid1', at(new THREE.CylinderGeometry(50, 50, 11, 56), X3, 197)); part('lid4', at(new THREE.BoxGeometry(388, 11, 112), 0, 197));
    const web = x => { const h = new THREE.Shape(); h.absarc(0, 0, 33, Math.PI, 0); h.absarc(0, R, 27, 0, Math.PI); h.closePath(); return new THREE.ExtrudeGeometry(h, { depth: 13, bevelEnabled: false, curveSegments: 20 }).rotateY(Math.PI / 2).translate(x, 0, 0); };
    c.one = G(M(bar(24, X3 - 60, X3 - 27)), M(web(X3 - 27)), M(bar(20, X3 - 14, X3 + 14, R)), M(web(X3 + 14)), M(bar(24, X3 + 27, 207))); part('crank1', c.one);
    // 175/70R13: نص قطر 287.6 وعرض 175، والجنط 13 بوصة
    const disc = new THREE.Shape(); disc.absarc(0, 0, 150, 0, Math.PI * 2); for (let i = 0; i < 8; i++) { const h = new THREE.Path(), a = i * Math.PI / 4; h.absarc(Math.cos(a) * 112, Math.sin(a) * 112, 21, 0, Math.PI * 2, true); disc.holes.push(h); }
    const tyre = lathe([[160, -66], [172, -74], [215, -87.5], [252, -84], [278, -70], [287.6, -55], [287.6, 55], [278, 70], [252, 84], [215, 87.5], [172, 74], [160, 66], [150, 60], [150, -60], [160, -66]], 72).rotateZ(-Math.PI / 2), nuts = Array.from({ length: 4 }, (_, i) => at(new THREE.CylinderGeometry(10, 10, 16, 6).rotateZ(Math.PI / 2), 36, 50 * Math.cos(i * Math.PI / 2 + 0.4), 50 * Math.sin(i * Math.PI / 2 + 0.4)));
    const wheel = c.wheel = G(M(tyre), M(new THREE.ExtrudeGeometry(disc, { depth: 9, bevelEnabled: false, curveSegments: 28 }).rotateY(Math.PI / 2).translate(18, 0, 0)), M(bar(32, 26, 62)), ...nuts, M(bar(22, -290, 27))); wheel.position.x = 400; wheel.scale.setScalar(0.6); ctx.part('wheel', G(wheel)).userData.ignoreSize = true;
    const can = new THREE.Shape(); can.moveTo(-52, -78); can.lineTo(52, -78); can.lineTo(52, 48); can.lineTo(22, 78); can.lineTo(-52, 78); can.closePath(); const rib = a => { const g = new THREE.BoxGeometry(128, 9, 5).rotateZ(a); return at(g, 0, -14, 34); };
    ctx.part('petrol', (() => { const g = G(at(new THREE.ExtrudeGeometry(can, { depth: 56, bevelEnabled: true, bevelSize: 6, bevelThickness: 6, bevelSegments: 3 }), 0, 0, -28), rib(0.85), rib(-0.85), at(new THREE.CylinderGeometry(13, 13, 22, 20).rotateZ(-0.78), 47, 74), at(new THREE.TorusGeometry(24, 6, 8, 20, Math.PI), -20, 84)); g.position.set(60, -80, 0); return g; })());

    // سوست الصبابات: اللفات أقرب لبعض تحت. الطول المتركب 34.7
    const pts = []; for (let i = 0; i <= 78; i++) { const u = i / 78, a = u * 6.5 * Math.PI * 2; pts.push(V(10.2 * Math.cos(a), 1.7 + 31.3 * (0.62 * u + 0.38 * u * u), 10.2 * Math.sin(a))); }
    const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 78, 1.7, 5, false); ctx.sp = [];
    for (const side of [-1, 1]) XC.forEach((x, i) => { for (const q of [-VX, VX]) ctx.sp.push({ i, side, p: V(x + q, CY - SEAT * C, side * (CZ - SEAT * S)), q: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), side * TILT), s: V(1, 1, 1) }); }); ctx.coils = new THREE.InstancedMesh(coil, undefined, 16); ctx.coils.frustumCulled = false;

    // السيور
    const band = (path, x0, x1, inn, out, M) => { const pos = [], idx = []; for (let i = 0; i < M; i++) { const [z, y, f] = path.at(i / M * path.L), rz = Math.sin(f), ry = -Math.cos(f); for (const [o, x] of [[inn, x0], [inn, x1], [-out, x1], [-out, x0]]) pos.push(x, y + ry * o, z + rz * o); for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = ((i + 1) % M) * 4 + k, d = ((i + 1) % M) * 4 + (k + 1) % 4; idx.push(a, c, b, b, c, d); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return new THREE.Mesh(flat); };
    const teeth = ctx.teeth = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.9, 1.35, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 7.2), undefined, 117); teeth.frustumCulled = false;
    part('timing', c.ctim, c.cam, band(BELT, -244, -225, 0.7, 1.6, 180), teeth); part('accbelt', band(ACC, -288, -268, 1.2, 2.4, 140)); part('belt1', band(beltPath([{ z: 0, y: 0, r: 65.5, s: 1 }, { z: -67, y: 120, r: 55.5, s: 1 }]), -288, -268, 1.2, 2.4, 100));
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
    const W = 12, gas = dots('gas', 4 * 2 * W, 5.2), rnd = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const IN = new THREE.CatmullRomCurve3([V(0, 330, -268), V(0, 270, -248), V(0, 229, -203), V(0, 227, -112), V(0, 229, -62), V(0, 218, -27), V(0, 200, -14)]), EX = new THREE.CatmullRomCurve3([V(0, 200, 14), V(0, 214, 27), V(0, 219, 62), V(0, 217, 100), V(0, 203, 145), V(0, 182, 190), V(0, 160, 222), V(0, 136, 230)]);
    ctx.gas = () => { let j = 0; for (let i = 0; i < 4; i++) for (let b = 0; b < 2; b++) for (let k = 0; k < W; k++, j++) {
      const id = i * 40 + b * 17 + k, t0 = theta / DEG - FIRE[i] - 360 - b * 720, u = ((t0 + 130) % 1440 + 1440) % 1440 - 130, enter = 14 + 170 * (k + 0.5) / W, leave = 540 + 175 * (1 - rnd(id + 3)) , xs = rnd(id + 9) > 0.5 ? 1 : -1; let p = null, r = 1;
      if (u < enter) { const w = 1 - (enter - u) / 130; if (w > 0) { p = IN.getPoint(w); p.x = XC[i] + xs * VX * Math.max(0, (w - 0.62) / 0.38); } }
      else if (u < leave) { const [, , top] = pinY(i), h0 = top + 33, h1 = 199, a = rnd(id) * 6.283, q = 33 * Math.sqrt(rnd(id + 5)), y = h0 + (h1 - h0) * (0.05 + 0.9 * rnd(id + 7)), m = Math.min(1, (u - enter) / 30), e = Math.max(0, 1 - (leave - u) / 30); p = V(XC[i] + q * Math.cos(a) * m, y, -14 * (1 - m) + q * Math.sin(a) * m); if (e > 0) p.lerp(V(XC[i] + xs * VX, 200, 14), e); r = u < 360 ? 1 : 1 + 0.75 * Math.min(1, (u - 360) / 40); }
      else { const w = (u - leave) / 130; if (w < 1) { p = EX.getPoint(w); p.x = XC[i] + xs * VX * Math.max(0, 1 - w / 0.3); const v = Math.max(0, (w - 0.35) / 0.5); if (ctx.noEx) { const n = i % 2 ? -1 : 1, q = Math.min(1, v * 1.3); p.x += n * 87.5 * q; p.y = 219 + 10 * Math.sin(q * 3.14); p.z = 62 + 62 * Math.sin(q * 3.14); } else p.x += (45 - XC[i]) * Math.min(1, v * v * (3 - 2 * Math.min(1, v))); r = 1.6; } }
      gas.setMatrixAt(j, p ? m4.makeScale(r, r, r).setPosition(p) : m4.makeScale(0, 0, 0)); } gas.instanceMatrix.needsUpdate = true; };
    // النار قبل ما يبقى فيه صبابات، والأعطال: تسريب ونقط زيت ورايش وحرارة
    const F = 26, fire = dots('fire', 4 * F, 4.6), LK = 120, leak = dots('leak', LK, 4), put = (m, j, x, y, z, r) => m.setMatrixAt(j, r > 0 ? m4.makeScale(r, r, r).setPosition(x, y, z) : m4.makeScale(0, 0, 0)), fr = v => v - Math.floor(v);
    ctx.fire = fx => { let j = 0; for (let i = 0; i < 4; i++) for (let k = 0; k < F; k++, j++) {
      const id = i * 50 + k, a = rnd(id) * 6.283, h = rnd(id + 7);
      if (fx === 'burst') { const u = fr(ctx.stepT / 1.7 + h), b = Math.acos(1 - 1.7 * rnd(id + 3)), d = 30 + 150 * u; put(fire, j, 60 + d * Math.sin(b) * Math.cos(a), 0 + d * Math.cos(b) + 40 * u, d * Math.sin(b) * Math.sin(a), 3.2 * (1 - u) + 0.3); continue; }
      if (solo && i !== 3) { put(fire, j, 0, 0, 0, 0); continue; }
      const top = push ? push.y : pinY(i)[2], q = 34 * Math.sqrt(rnd(id + 5)), y = top + 33 + (188 - top - 33) * (0.06 + 0.88 * h), hot = push ? push.hot : fx === 'stale' ? 0.35 : cyc(i) < 180 ? 1 - cyc(i) / 200 : 0; put(fire, j, XC[i] + q * Math.cos(a), y, q * Math.sin(a), fx === 'stale' ? 1.1 : 0.7 + (solo ? 1.3 : 1.1) * hot); } fire.instanceMatrix.needsUpdate = true; };
    ctx.leak = fx => { const t = ctx.t; for (let j = 0; j < LK; j++) { const i = j % 4, a = rnd(j) * 6.283, h = rnd(j + 7), g = rnd(j + 31), hot = cyc(i) < 170 || cyc(i) > 660;
      if (fx === 'blowby') { const u = fr(t * 0.9 + h), top = pinY(i)[2] + 30; put(leak, j, XC[i] + 41.5 * Math.cos(a), top - 105 * u, 41.5 * Math.sin(a), hot ? 1.9 * (1 - u * 0.5) : 0); }
      else if (fx === 'lift') { const u = fr(t * 1.1 + h), z = (g > 0.5 ? 1 : -1) * (36 + 105 * u); put(leak, j, XC[i] + 34 * Math.cos(a), 196 + 10 * u, z, hot ? 2.3 * (1 - u * 0.7) : 0); }
      else if (fx === 'drip') { const u = fr(t * 0.55 + h), x = [-175, -87.5, 0, 87.5, 175][j % 5]; put(leak, j, x + 16 * Math.cos(a), -40 - 190 * u * u, 26 * Math.sin(a), 1.15 * (1 - 0.35 * u)); }
      else if (fx === 'chips') { const u = fr(t * 0.13 + h), x = -175 + 350 * u; g > 0.5 ? put(leak, j, x, 53 + 5 * Math.sin(a), 76 + 5 * Math.cos(a), 0.8) : put(leak, j, [-175, -87.5, 0, 87.5, 175][j % 5], 53 - 45 * u, 76 - 66 * u, 0.8); }
      else if (fx === 'splash') { const u = fr(t * 0.8 + h), v = g > 0.5 ? 1 : -1; put(leak, j, -170 + 340 * rnd(j + 13), 330 + 170 * u - 190 * u * u, v * (37 + 95 * u), 1.0 * (1 - u * 0.5)); }
      else { const u = fr(t * 0.35 + h); put(leak, j, XC[i] + 46 * Math.cos(a), 90 + 330 * u, 56 * Math.sin(a), 2.6 * (1 - u * 0.8)); } } leak.instanceMatrix.needsUpdate = true; };
    theta = 0.6; this.move(ctx); part('springs', ctx.coils);
  },

  info: {
    wheel: { name: 'العجلة', use: 'الغرض اللي بدأنا منه: لو دي لفت، العربية اتحركت.', why: 'مدورة ومطاط عشان تمسك في الأرض. في العربية الحقيقية فيه علبة تروس بينها وبين الموتور، وهنا متشالة عشان الفكرة تبان. والعجلة مصغرة لـ 60% من حجمها.' },
    petrol: { name: 'البنزين', use: 'مخزن الطاقة. لما يتحرق بيطلع حرارة تسخن الغاز فيتمدد.', why: 'سايل، فبيتخزن ويتنقل بسهولة، وبيتبخر بسرعة فيختلط بالهوا.' },
    tube1: { name: 'السلندر، أول نسخة', use: 'ماسورة بتحبس الغاز وتسيب له اتجاه واحد.', why: 'مدور عشان الضغط يتوزع بالتساوي. لسه من غير مية ولا زيت ولا أبواب.' }, lid1: { name: 'غطا سادة', use: 'بيقفل السلندر من فوق عشان النار تزق البستم بس.', why: 'أبسط قفل ممكن. عيبه هيبان بعدين: مفيش باب يدخل هوا أو يخرج عادم.' }, lid4: 'lid1', crank1: 'crank', belt1: 'waterpump',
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
  apartSkip: ['petrol', 'tube1', 'lid1', 'lid4', 'crank1', 'belt1', 'wheel'], // النسخ الأولى مش من الموتور النهائي
  apart: { ...p2('block', [0, 0, 0]), cover: [0, 420, 0], coverF: [0, 420, 0], camcaps: [0, 330, 0], camIn: [0, 290, -40], camEx: [0, 290, 40], lifters: [0, 215, 0], springs: [0, 165, 0], head: [0, 105, 0], headF: [0, 105, 0], headbolts: [0, 420, 300], plugs: [0, 400, 0], distributor: [260, 300, 0], gasket: [0, 40, 0], gasketF: [0, 40, 0], valvesIn: [0, 40, -300], valvesEx: [0, 40, 300], pistons: [0, -10, 330], rings: [0, 60, 330], rods: [0, -90, 330], crank: [0, -170, 0], mains: [0, -170, 200], caps: [0, -250, 0], pan: [0, -330, 0], panF: [0, -330, 0], strainer: [0, -230, 0], flywheel: [190, -170, 0], oilpump: [-120, -60, 0], timing: [-240, 0, 0], idler: [-180, 0, -120], crankpulley: [-380, 0, 0], accbelt: [-450, 0, 0], waterpump: [-230, 20, -180], alternator: [-330, 0, 200], oilfilter: [0, 0, 230], exhaust: [0, 60, 240], intake: [0, 60, -260], injectors: [0, 130, -130], waterpipes: [60, -60, -240], thermostat: [220, 60, -100] },

  steps: null,

  move(ctx) {
    const c = ctx.spin; c.crank.rotation.x = c.one.rotation.x = c.wheel.rotation.x = c.fly.rotation.x = c.cpul.rotation.x = c.ctim.rotation.x = c.ri.rotation.x = theta; const w = theta / 2 + camGo * DEG / 2; c.cex.rotation.x = w; c.cin.rotation.x = -w; c.cam.rotation.x = theta / 2 + ctx.camOff; c.ro.rotation.x = 0.9 * theta + 9 * DEG;
    c.idl.rotation.x = -theta * R1 / 25; c.imp.rotation.x = c.wpp.rotation.x = theta * 65 / 55; c.alt.rotation.x = theta * 65 / 33;
    for (let i = 0; i < 4; i++) {
      const [y, z, top] = pinY(i); ctx.rods[i].position.set(XC[i], y, z); ctx.rods[i].rotation.x = -Math.atan2(z, top - y); ctx.pis[i].position.y = ctx.rin[i].position.y = push ? push.y : top; ctx.pis[i].visible = ctx.rods[i].visible = !solo || i === 3;
      const a = inLift(i), b = exLift(i); for (const g of [ctx.vi[i], ctx.li[i]]) g.position.set(XC[i], -a * C, a * S); for (const g of [ctx.ve[i], ctx.le[i]]) g.position.set(XC[i], -b * C, -b * S);
    }
    const m = ctx.m ??= new ctx.THREE.Matrix4(); ctx.sp.forEach((k, j) => { k.s.y = 1 - (k.side < 0 ? inLift(k.i) : exLift(k.i)) / 34.7; ctx.coils.setMatrixAt(j, m.compose(k.p, k.q, k.s)); }); ctx.coils.instanceMatrix.needsUpdate = true;
    const q = ctx.q ??= new ctx.THREE.Matrix4(), s = ctx.s0 + theta * R1;
    for (let j = 0; j < 117; j++) { const [z, y, f] = BELT.at(s + j * BELT.L / 117), rz = Math.sin(f), ry = -Math.cos(f); q.makeBasis(new ctx.THREE.Vector3(0, Math.sin(f), Math.cos(f)), new ctx.THREE.Vector3(0, -ry, -rz), new ctx.THREE.Vector3(1, 0, 0)); m.copy(q).setPosition(-234.5, y + ry * 1.7, z + rz * 1.7); ctx.teeth.setMatrixAt(j, m); } ctx.teeth.instanceMatrix.needsUpdate = true;
  },

  onStep(ctx, i) { const s = this.steps[i]; if (s?.fx === 'stall') theta = FIRE[3] * DEG; },

  tick(ctx) {
    const s = this.steps[ctx.step], fx = ctx.fx = s?.fx, dt = ctx.dt, e = 1 - Math.exp(-dt * 4), t = ctx.stepT, shown = n => !!s && !(s.hide || []).includes(n), before = theta, c = ctx.spin, T = 3.2;
    solo = shown('tube1'); open = fx !== 'shut' && fx !== 'lift'; push = null; ctx.tube.position.x = 0; let goal = s?.slow ?? 1;
    if (fx === 'push') { const u = t % T, d = 1 - Math.pow(1 - Math.min(1, u / 0.55), 3), back = Math.max(0, (u - T + 0.6) / 0.6), k = d * (1 - back * back * (3 - 2 * back)); push = { y: ROD + R - 77 * k, hot: u < 0.55 ? 1 - u : back > 0 ? 0 : 0.3 }; }
    // من غير حدافة: الزقة بتوصّله تحت ويقف، وبعدها بنرجّعه للأول
    if (fx === 'stall') { const u = t % 4, d = 1 - Math.pow(1 - Math.min(1, u / 0.9), 3), back = Math.max(0, (u - 3.2) / 0.8); theta = FIRE[3] * DEG + Math.PI * (d - back * back * (3 - 2 * back)); }
    else if (fx === 'push') theta = FIRE[3] * DEG;
    else {
      if (fx === 'shake') { goal = cyc(3) < 180 ? 2.1 : 0.45; ctx.tube.position.x = 2.2 * Math.sin(t * 46); }
      if (fx === 'jam' || fx === 'dead') { const u = t % 5.5; goal = u < 2 ? 1 - u / 2 : 0; if (fx === 'jam' && u > 2 && u < 2.6) theta += 0.012 * Math.sin(u * 60); }
      if (fx === 'grind') goal = 0.3 + 0.12 * Math.sin(t * 9);
      pace += (goal - pace) * (goal > 0 ? e : 1 - Math.exp(-dt * 9)); theta = (theta + dt * T * pace) % (Math.PI * 2 * 1440);
    }
    camGo = fx === 'drift' ? (camGo + dt * 75) % 720 : camGo + (Math.round(camGo / 720) * 720 - camGo) * e; if (Math.abs(camGo % 720) < 0.01) camGo = 0; turn = dt > 0 ? Math.abs(theta - before) / dt : 0; ctx.noEx = !shown('exhaust');
    this.move(ctx); c.wheel.rotation.x = fx === 'burst' || fx === 'push' || !shown('crank1') && !shown('crank') ? 0 : theta;
    run += dt * pace * 90; if (shown('oil')) ctx.oil(run); if (shown('water')) ctx.water(run); if (shown('gas')) ctx.gas(); if (shown('fire')) ctx.fire(fx); if (shown('leak')) ctx.leak(fx);
  },
};
model.steps = plan(model.apart);
export default model;
