// إزاي الـAI بيفهم الكلام: سلسلة من جملة ناقصة لحد الرد. كل رقم وكل مكان هنا متقاس على نموذج عربي حقيقي (experiments.py): AraGPT2-medium، 24 طبقة، قاموس 64000، كل كلمة 1024 رقم.
//   القاموس: أقرب كلمة بالرقم من نفس النوع في 10 من 48 كلمة، وأقرب كلمة بالمكان في 46 من 48.
//   "كوبا" بعد "شرب الرجل": من -0.07 لـ +0.36 ناحية الكوبايات، وأقرب كلمة ليها "كوب". بعد "زار الرئيس": -0.68 ناحية البلاد، وأقرب كلمة "بوليفيا". 40 جملة من 40 راحت الناحية الصح.
//   لو غمّيناها عن "شرب" بترجع -0.08. لو غمّيناها عن "الرجل" بتفضل 0.38. من هنا قوة الخيطين.
//   "شرب الرجل كوبا من": الماء 73.4%، اللبن 9.5%، العصير 4.7%. "زار الرجل كوبا من": الماء 29.5% (غلطة حقيقية).
// اختيارات عرض مش حقايق: ضغط 1024 رقم في 3 أبعاد (t-SNE)، فرد الكلمات عشان تتقري، وإن "كوبا" بتقف جنب أقرب كلمة ليها. سرعة مشيها طبقة طبقة متقاسة.
// متساب من الرسم: ترتيب الكلمات بيدخل مع المكان، والكلمة الطويلة بتتقص حتت، والطبقة فيها حسابات غير البص على الجيران.
const WORDS = [['كوب',7396,0,1.1,-2.1,-1.2],['كأس',2782,0,2.5,0.5,-0.3],['فنجان',27331,0,-1.3,-4.6,-2.7],['زجاجة',32311,0,-1.6,0.3,-2.5],['أكواب',45129,0,3.3,-4.6,-2.6],['الماء',1732,1,4.3,-7.1,-0.7],['الشاي',13377,1,-0.7,-9.4,-2.7],['القهوة',12300,1,-0.6,-7,-2.3],['اللبن',1729,1,4.8,-12.3,-1.1],['العصير',44775,1,-0.5,-12,-2.7],['الحليب',13604,1,4.7,-9.6,-2.2],['كوبا',14174,2,-17.2,-7.5,-0.8],['فنزويلا',21208,2,-14.6,-10.1,-1.1],['المكسيك',12338,2,-14.6,-4.8,-0.3],['البرازيل',8562,2,-12,-7.6,0],['بوليفيا',23354,2,-14.5,-12.5,-2],['كندا',7199,2,-9.6,-10.6,0.1],['فرنسا',3619,2,-9.4,-5,0.7],['روسيا',3231,2,-11.7,-2.3,0.5],['مصر',1016,2,-7.7,-2.6,1],['الصين',3437,2,-11.9,0.2,0.5],['كلب',15553,3,1.3,7.5,-2.2],['قط',3521,3,5.9,7.2,-0.9],['أسد',22136,3,4,10,-2.6],['حصان',22812,3,-0.2,10,-3],['بقرة',48237,3,1.2,3.9,-3.4],['نمر',18975,3,4.8,12.5,-2.2],['أحمر',13448,4,13.2,-9.6,-2.2],['أصفر',44050,4,12.4,-12.4,-2.4],['أخضر',21337,4,16.4,-12.4,-2.3],['أزرق',21193,4,17.2,-9.6,-2.5],['أبيض',14487,4,13.1,-7.1,-1.8],['أسود',13185,4,14.4,-4.6,-1.5],['يد',1205,5,8.8,7.1,-0.5],['عين',2479,5,11.9,7.4,-0.4],['رأس',2494,5,11.9,5,-0.1],['أذن',20357,5,11.5,10,-1.9],['أنف',14325,5,11,12.3,-2.5],['ذراع',16452,5,15.6,8.5,-1.4],['سيارة',3969,6,-3.5,5.1,-1.7],['طائرة',7372,6,-3,7.7,-1.8],['قطار',15669,6,-4.3,12.4,-2.5],['دراجة',21176,6,-4.6,2.8,-3.3],['حافلة',13391,6,-5.2,10,-1.9],['ثلاثة',2517,7,7.9,4.3,5],['أربعة',4701,7,10.1,1.9,4.9],['خمسة',4392,7,8,-0.5,5],['ستة',5733,7,6.1,1.9,4.8]]; // الكلمة، رقمها، نوعها، ومكانها
for (const w of WORDS) w[3] *= 1.05;
const PATH = { drink: [-0.071,-0.062,-0.061,-0.052,-0.03,-0.003,0.034,0.05,0.069,0.095,0.135,0.156,0.205,0.235,0.247,0.275,0.272,0.278,0.281,0.317,0.343,0.338,0.365,0.363,0.36], visit: [-0.071,-0.069,-0.065,-0.102,-0.116,-0.109,-0.149,-0.145,-0.188,-0.232,-0.273,-0.305,-0.307,-0.319,-0.343,-0.435,-0.466,-0.51,-0.506,-0.511,-0.54,-0.615,-0.649,-0.696,-0.676], wrong: [-0.071,-0.067,-0.063,-0.07,-0.076,-0.067,-0.073,-0.061,-0.063,-0.075,-0.08,-0.104,-0.099,-0.133,-0.153,-0.196,-0.213,-0.26,-0.288,-0.288,-0.305,-0.341,-0.382,-0.425,-0.452] }, GUESS = { drink: {الماء:73.4,الشاي:1.1,القهوة:1.4,اللبن:9.5,العصير:4.7,الحليب:0.6}, wrong: {الماء:29.5,الشاي:7.6,القهوة:2.8,اللبن:0.3,العصير:0.9,الحليب:1.6} };
const SAY = { drink: ['شرب', 'الرجل', 'كوبا', 'من'], visit: ['زار', 'الرئيس', 'كوبا', ''], wrong: ['زار', 'الرجل', 'كوبا', 'من'] }, IDS = [11358, 3175, 14174, 308];
const TITLES = [['مشروبات', 1.9, -14.6, 0], ['بلاد', -12, 3.2, 1], ['حيوانات', 3.4, 15.1, -1], ['ألوان', 14.6, -2, -1], ['جسم', 12, 15.1, -1], ['مواصلات', -5, 15.1, -1]];
const at = w => WORDS.findIndex(x => x[0] === w), CUBA = at('كوبا'), WATER = at('الماء'), COFFEE = at('القهوة'), MEXICO = at('المكسيك'), DRINKS = WORDS.map((w, i) => i).filter(i => WORDS[i][2] === 1), N = WORDS.length;
const SHELF = []; WORDS.map((w, i) => i).sort((a, b) => WORDS[a][1] - WORDS[b][1]).forEach((i, k) => { SHELF[i] = [(2 - k % 5) * 7, 11.7 - Math.floor(k / 5) * 2.6, 0]; });
const HOME = WORDS[CUBA].slice(3), STOP = { drink: [-2.5, -2.1, 1], visit: [-19.7, -11.4, 0.6], wrong: [-19.7, -11.4, 0.6] };
const TX = [14.2, 7.1, 0, -7.1, -14.2], TY = -19, TZ = 5, TOP = TY + 2.1, ORANGE = [1, 0.62, 0.14], RED = [1, 0.4, 0.48], BLUE = [0.66, 0.84, 1], CREAM = [0.95, 0.98, 1], BAD = '#ff7a8a';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), pct = v => (v >= 10 ? Math.round(v) : v.toFixed(1)) + '%';
/* مشوار "كوبا" بعد عدد طبقات n: النسبة اللي قطعتها من الطريق المتقاس، وقوس لقدام عشان تعدي من قدام الكلمات */
const walk = (who, n) => { const p = PATH[who], a = Math.floor(clamp(n, 0, 24)), b = Math.min(24, a + 1), v = p[a] + (p[b] - p[a]) * (clamp(n, 0, 24) - a), k = clamp((v - p[0]) / (p[24] - p[0]), -0.05, 1.05), q = mix(HOME, STOP[who], k); q[2] += Math.sin(Math.PI * clamp(k)) * 5; return q; };

/* ---- السلسلة: الغرض، وبعده مشكلة وحل، 3 مرات ---- */
const NAMES = ['t0', 't1', 't2', 't3', 'slot', 'words', 'hero', 'trail', 'gaze', 'rays'], ROW = ['t0', 't1', 't2', 't3', 'slot'], only = (...l) => NAMES.filter(n => !l.includes(n));
const ALL = { yaw: 0.2, zoom: 1, at: [0, -4, 0] }, LINE = { yaw: 0.15, zoom: 1.05, at: [0, -15, 5] }, LOOK = { yaw: 0.14, zoom: 1.04, at: [-0.6, -9, 2] }, ANSWER = { yaw: -0.12, zoom: 1.1, at: [-1.2, -8.5, 3] };
const STEPS = [
  { tag: 'الفكرة كلها', say: 'كتبتله: «شرب الرجل كوبا من». قال: الماء. فهمها إزاي؟', fx: 'loop', view: ALL, hide: [], labels: [{ part: 'slot', text: c => c.f > 0.95 ? 'الماء 73%' : '' }], about: { name: 'اللي قدامك', what: 'نموذج لغة عربي حقيقي اسمه AraGPT2، بيقرا جملة ناقصة ويكمّلها. ChatGPT من نفس العيلة، بس أكبر بكتير.', cause: 'كل مكان ونسبة هنا متقاسين عليه، مش متألفين.' } },
  { tag: 'الغرض', say: 'معايا جملة ناقصة، وعايز الكمبيوتر يفهمها ويكمّلها.', fx: 'row', view: LINE, hide: only(...ROW), labels: [{ part: 'slot', text: 'يكمّل هنا' }], about: { name: 'الغرض', what: 'جملة ناقصها كلمة. عايزين جهاز يقراها ويقول الكلمة الجاية.', cause: 'انت كمّلتها في دماغك من غير تفكير. الكمبيوتر لأ: هو بيحسب أرقام بس.' } },

  { tag: 'المكان', say: 'رقّمنا كل الكلمات. القهوة طلعت جنب المكسيك!', fx: 'shelf', view: { ...ALL, yaw: 0.12 }, hide: only(...ROW, 'words'), labels: [{ part: 'hero', text: 'القهوة جنب المكسيك؟!', color: BAD }], about: { name: 'مشكلة: الرقم مالوش معنى', what: 'القاموس فيه 64 ألف كلمة، وكل واحدة خدت رقم. دول 48 منهم بترتيب أرقامهم الحقيقي.', cause: 'رقم الكلمة زي رقم الجلوس: بيقول هي مين، ومابيقولش هي شبه مين. 10 كلمات بس من الـ48 طلع جارهم من نوعهم.' } },
  { say: 'فادّينا كل كلمة مكان، والشبه يقعد جنب شبهه.', fx: 'fly', view: { ...ALL, yaw: -0.16 }, hide: only(...ROW, 'words'), about: { name: 'المكان (embedding)', use: 'كل كلمة خدت 1024 رقم، زي عنوان ليها على خريطة. هنا ضغطناهم في 3 أبعاد عشان نشوفهم.', like: 'سوبر ماركت: مكان المنتج على الرف بيقولك هو إيه.', why: '46 من الـ48 بقى أقرب جار ليهم من نوعهم. ومحدش رتّبهم: قرا 8.6 مليار كلمة وهو بيخمّن الجاية، فاللي بييجوا في نفس الكلام قعدوا جنب بعض.' } },

  { tag: 'الجيران', say: 'بس «كوبا» قاعدة جنب فنزويلا. الراجل شرب البلد؟!', fx: 'stuck', view: LOOK, hide: only(...ROW, 'words', 'hero', 'gaze'), labels: [{ part: 'hero', text: 'كوبا البلد؟!', color: BAD, at: [0.045, -0.125, 0] }], about: { name: 'مشكلة: كلمة بمعنيين', what: 'كوبا بلد، وكوبا كوباية. القاموس فيه مكان واحد بس، وأقرب بلد ليه فنزويلا.', cause: 'المكان محفوظ للكلمة لوحدها، قبل ما نبص هي قاعدة في أنهي جملة.' } },
  { say: 'فخلّيناها تبص على اللي قبلها: «شرب». راحت للكوبايات!', fx: 'look', view: LOOK, hide: only(...ROW, 'words', 'hero', 'gaze', 'trail'), labels: [{ part: 'hero', text: c => c.n < 23.9 ? `طبقة ${Math.floor(c.n)} من 24` : c.who === 'drink' ? 'كوبا = كوباية' : 'كوبا = بلد', size: 0.033, at: [0, -0.045, 0] }], about: { name: 'البص على الجيران (attention)', use: 'كل كلمة بتاخد من معنى اللي قبلها وتتحرك، 24 مرة ورا بعض. كل خرزة برتقالي طبقة.', like: '«عين المية» غير «عين الولد».', why: 'لو غمّيناها عن «شرب» بترجع. ومع «زار الرئيس» بتفضل بلد. جربنا 40 جملة، والـ40 راحوا الناحية الصح.' } },

  { tag: 'الرد', say: 'فهم الجملة. بس ساكت! المكان مش كلام.', fx: 'mute', view: ANSWER, hide: only(...ROW, 'words', 'hero'), labels: [{ part: 'slot', text: 'هيقول إيه؟', color: BAD }], about: { name: 'مشكلة: معنى من غير رد', what: 'كل كلمة وصلت مكانها الصح، والخانة لسه فاضية.', cause: 'اللي جواه أرقام أماكن. وإحنا عايزين كلمة تتقري.' } },
  { say: 'قاس آخر كلمة على الـ64 ألف كلمة. الأقرب: الماء.', fx: 'answer', view: ANSWER, hide: only(...ROW, 'words', 'hero', 'rays'), labels: [{ part: 'slot', text: c => c.f > 0.95 ? `الماء ${pct(GUESS[c.who === 'wrong' ? 'wrong' : 'drink']['الماء'])}` : '' }], about: { name: 'اختيار الكلمة', use: '«من» لمّت معنى الجملة اللي قبلها. بنقيس قربها من كل كلمة، ونحوّله لنسب، والأعلى يتكتب.', like: 'لعبة «سخن ولا بارد» مع 64 ألف كلمة في لحظة واحدة.', why: 'الخريطة اللي دخلنا بيها هي اللي طلعنا بيها. ونحط الكلمة الجديدة ونعيد، فيطلع كلام كامل.' } },

  { tag: 'الرحلة كاملة', say: 'الكلمة بقت مكان، وجيرانها حرّكوها، والأقرب بقى الرد.', fx: 'loop', view: ALL, hide: [], labels: [{ part: 'slot', text: c => c.f > 0.95 ? `الماء ${pct(GUESS[c.who === 'wrong' ? 'wrong' : 'drink']['الماء'])}` : '' }], about: { name: 'رجعنا للغرض', what: 'الجملة اكتملت. «بيفهم» هنا معناها: بيحط الكلمة في مكانها الصح وسط الكلام، ومنه يخمّن الجاية. عمره ما عطش ولا مسك كوباية.', cause: 'عشان كده بيغلط: «زار الرجل كوبا من» كمّلها «الماء» برضه. وسيبنا حاجتين من الرسم: ترتيب الكلمات بيدخل مع المكان، والكلمة الطويلة بتتقص حتت.' } },
];

export default {
  title: 'إزاي الـAI بيفهم الكلام؟', size: 0.42, frame: 0.36, revealTime: 1.2, stepsName: ['المراحل', 'مرحلة'], infoTitles: [['what', 'اللي حصل'], ['cause', 'السبب'], ['use', 'الحل'], ['like', 'زي إيه'], ['why', 'ليه نفع']],
  info: { words: { name: 'خريطة الكلام', use: '48 كلمة من قاموس فيه 64 ألف. القريبين من بعض بييجوا في نفس الكلام.', why: 'المكان هو المعنى عند النموذج.' }, t0: { name: 'كلمة من الجملة', use: 'أول كلمة. هي اللي بتحدد «كوبا» بلد ولا كوباية.' }, t1: { name: 'كلمة من الجملة', use: 'مش بتأثر تقريبًا على معنى «كوبا».' }, t2: { name: 'كوبا', use: 'نفس الحروف ومعنيين. الجملة هي اللي بتختار.' }, t3: { name: 'آخر كلمة', use: 'مكانها في الآخر هو اللي بيتقاس على القاموس عشان يطلع الرد.' }, slot: { name: 'الخانة الفاضية', use: 'هنا بتتكتب الكلمة الأقرب.' }, hero: { name: 'مكان «كوبا» دلوقتي', use: 'بيتحرك على حسب الكلام اللي قبلها.' } },
  apartAll: true, apartSkip: ['hero', 'trail', 'gaze', 'rays'], apart: { words: [0, 3, -8], t0: [3, 0, 4], t1: [1.5, 0, 4], t2: [0, 0, 4], t3: [-1.5, 0, 4], slot: [-3, 0, 4] }, steps: STEPS,

  async build(ctx) {
    const { THREE } = ctx, M = ctx.M = new THREE.Matrix4(); ctx.col = new THREE.Color(); this.THREE = THREE; try { await document.fonts.load('600 72px Alexandria', 'كوبا 0123%'); } catch {}
    /* كل الكتابة في صورة واحدة: الأحمر حروف، الأخضر إطار، الأزرق خلفية */
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: false }), S = 2048, H = 112, cell = {}; cv.width = cv.height = S; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.textAlign = 'center'; g.textBaseline = 'middle'; let x = 0, y = 0;
    const write = (key, t, card) => { g.direction = /[\u0600-\u06ff]/.test(t) ? 'rtl' : 'ltr'; g.font = '600 72px Alexandria,system-ui,Tahoma,sans-serif'; const w = Math.ceil(g.measureText(t).width) + 60; if (x + w > S) { x = 0; y += H; } if (card) { g.beginPath(); g.roundRect(x + 5, y + 5, w - 10, H - 10, 22); g.fillStyle = '#00f'; g.fill(); g.strokeStyle = '#0f0'; g.lineWidth = 4; g.stroke(); } g.fillStyle = '#f00'; g.fillText(t, x + w / 2, y + H / 2 + 2); cell[key] = [x / S, 1 - (y + H) / S, w / S, H / S, w * 0.01875, H * 0.01875]; x += w; };
    for (const w of WORDS) write('w' + w[0], w[0], true); for (const w of new Set([...SAY.drink, ...SAY.visit, 'الماء', '؟'])) if (w) write('t' + w, w); for (const n of IDS) write('n' + n, String(n)); for (const t of TITLES) write('h' + t[0], t[0]); for (const q of Object.values(GUESS)) for (const v of Object.values(q)) if (v >= 1 && !cell['p' + pct(v)]) write('p' + pct(v), pct(v));
    ctx.cell = cell; const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    /* لوحة كتابة: بتلف ناحية اللي بيبص (face)، أو مثبتة على وش القطعة */
    const cards = (n, face) => {
      const geo = new THREE.PlaneGeometry(1, 1), A = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; }, uv = A('aUv', 4), size = A('aSize', 2), col = A('aCol', 4), m = new THREE.InstancedMesh(geo, undefined, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0));
      m.put = (i, key, p, s, c, on) => { const q = cell[key]; if (!q || on < 0.01) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; return; } uv.setXYZW(i, q[0], q[1], q[2], q[3]); size.setXY(i, q[4], q[5]); col.setXYZW(i, c[0], c[1], c[2], on); m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p[0], p[1], p[2])); for (const a of [uv, size, col, m.instanceMatrix]) a.needsUpdate = true; };
      m.dress = u => { m.material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: tex }, uCut: u.uCut, uStageInv: u.uStageInv },
        vertexShader: `attribute vec4 aUv,aCol; attribute vec2 aSize; uniform mat4 uStageInv; varying vec2 vU; varying vec4 vC; varying float vY;
void main(){ vU=aUv.xy+uv*aUv.zw; vC=aCol; mat4 m=modelMatrix*instanceMatrix; vec4 w;
 ${face ? 'vec3 c=m[3].xyz, f=normalize(cameraPosition-c), r=normalize(cross(vec3(0.,1.,0.),f)), u=cross(f,r); float s=length(m[0].xyz); w=vec4(c+(r*position.x*aSize.x+u*position.y*aSize.y)*s,1.);' : 'w=m*vec4(position.xy*aSize,0.,1.);'}
 vY=(uStageInv*w).y; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform sampler2D map; uniform float uCut; varying vec2 vU; varying vec4 vC; varying float vY;
void main(){ if(vY>uCut) discard; vec3 t=texture2D(map,vU).rgb; float l=max(t.r,t.g*.55); gl_FragColor=vec4(mix(vC.rgb*.1+vec3(0.,.012,.03),vC.rgb,l),vC.a*max(l,t.b*.62)); if(gl_FragColor.a<.01) discard;
 #include <colorspace_fragment>
}` }); };
      geo.addEventListener('dispose', () => { m.material.dispose(); tex.dispose(); }); return m;
    };
    /* الجملة: 4 قطع وخانة فاضية */
    ctx.face = []; for (let i = 0; i < 5; i++) { const name = ROW[i], b = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 1.2)); b.position.set(TX[i], TY, TZ); ctx.part(name, b); const c = cards(2, false); c.position.z = 0.64; b.add(c); c.dress(ctx.parts[name].mats.mesh.uniforms); c.renderOrder = 5; ctx.face.push(c); }
    /* الخريطة: الكلمات، وبعدها مكان "كوبا" القديم، والكلمة الطايرة، والعناوين، والنسب */
    const words = ctx.words = cards(N + 2 + TITLES.length + DRINKS.length, true); WORDS.forEach((w, i) => words.setMatrixAt(i, M.makeTranslation(w[3], w[4], w[5]))); ctx.part('words', words); words.dress(ctx.parts.words.mats.mesh.uniforms); WORDS.forEach((w, i) => words.put(i, 'w' + w[0], w.slice(3), 1, BLUE, 0.8)); ctx.tint = WORDS.map(() => [...BLUE, 0.6]);
    const beads = (name, n, r) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 9, 7), undefined, n), z = M.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { m.setMatrixAt(i, z); m.setColorAt(i, ctx.col.setRGB(0, 0, 0)); } m.frustumCulled = false; m.userData.ignoreSize = m.userData.noSelect = true; ctx.part(name, m); return ctx[name] = m; };
    ctx.hero = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14)); ctx.hero.userData.ignoreSize = ctx.hero.userData.noEdges = true; ctx.hero.position.set(HOME[0], HOME[1] - 1.5, HOME[2]); ctx.part('hero', ctx.hero); beads('trail', 24, 0.24); beads('gaze', 60, 0.23); beads('rays', DRINKS.length * 16 + N * 2, 0.2); this.start(ctx, 'drink');
  },

  /* جملة جديدة من الأول */
  start(ctx, who) { ctx.who = who; ctx.now = 0; ctx.n = 0; ctx.f = 0; },
  onStep(ctx, i) { const s = this.steps[i]; if (!s || !ctx.words) return; ctx.mix = s.fx === 'fly' ? 0 : ctx.mix ?? 1; ctx.hand = false; this.start(ctx, 'drink'); if (s.fx !== 'fly') ctx.mix = s.fx === 'shelf' ? 0 : 1; },
  actions(ctx) {
    const fx = this.steps[ctx.step]?.fx, to = (text, who) => ({ text, act: () => { ctx.hand = true; this.start(ctx, who); } });
    if (fx === 'look') return [to('شرب الرجل', 'drink'), to('زار الرئيس', 'visit')]; if (fx === 'answer' || (fx === 'loop' && ctx.step > 0)) return [to('الجملة', 'drink'), to('ورّيني غلطة', 'wrong')]; return [];
  },

  /* حبات نور على قوس من a لـ b */
  string(ctx, m, from, n, a, b, up, c, lit, speed = 0.45) { const M = ctx.M; for (let i = 0; i < n; i++) { const u = (i / n + ctx.now * speed) % 1, h = 4 * u * (1 - u) * up, k = lit * (0.45 + 0.55 * Math.sin(Math.PI * u)); if (k < 0.03) M.makeScale(0, 0, 0); else M.makeTranslation(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + h, a[2] + (b[2] - a[2]) * u + Math.abs(up) * 0.25 * 4 * u * (1 - u)); m.setMatrixAt(from + i, M); m.setColorAt(from + i, ctx.col.setRGB(c[0] * k, c[1] * k, c[2] * k, this.THREE.SRGBColorSpace)); } },

  tick(ctx) {
    const s = this.steps[ctx.step]; if (!s) return; const { dt, words } = ctx, fx = s.fx, loop = fx === 'loop'; ctx.now += dt; let now = ctx.now;
    if (fx === 'look' && now > 7 && !ctx.hand) { this.start(ctx, ctx.who === 'drink' ? 'visit' : 'drink'); now = 0; } if (loop && now > 11) { this.start(ctx, ctx.who); now = 0; }
    /* n: كام طبقة عدّت، r: وقت القياس، f: الكلمة وهي طايرة للخانة */
    const who = ctx.who, base = loop ? 0.8 : 1, n = ctx.n = fx === 'look' || loop ? 24 * clamp((now - base) / 3) : fx === 'mute' || fx === 'answer' ? 24 : 0, r = loop ? now - 4.2 : fx === 'answer' ? now - 0.3 : -1, f = ctx.f = smooth(2, 3.2, r), guess = GUESS[who] || GUESS.drink; ctx.mix = Math.min(2, (ctx.mix ?? 1) + (fx === 'shelf' ? 0 : dt / 1.7));
    const pos = walk(who, n), slotAt = [TX[4], TY, TZ + 1.2], ease = 1 - Math.exp(-dt * 6), place = i => i === CUBA && fx !== 'shelf' && fx !== 'fly' ? pos : fx === 'shelf' ? SHELF[i] : fx === 'fly' ? (() => { const k = smooth(0, 1, ctx.mix * 1.5 - 0.3 - (i % 12) * 0.03), q = mix(SHELF[i], WORDS[i].slice(3), k); q[2] += Math.sin(Math.PI * k) * (4 + i % 5); return q; })() : WORDS[i].slice(3);
    for (let i = 0; i < N; i++) {
      const k = WORDS[i][2]; let c = BLUE, on = 0.7, big = 1.06;
      if (fx === 'shelf') { on = 0.5; if (i === COFFEE) { c = ORANGE; on = 1; big = 1.12; } if (i === MEXICO) { c = RED; on = 1; big = 1.12; } }
      else if (fx === 'fly') { on = 0.85; if (k < 2) { c = ORANGE; on = 1; } }
      else if (fx === 'stuck' || fx === 'look') { on = k === (fx === 'look' && who === 'drink' ? 0 : 2) ? 1 : k === 2 || k === 0 ? 0.55 : 0.28; }
      else if (fx === 'mute') on = 0.4;
      else if (r > 0) { on = 0.5 + 0.45 * Math.exp(-(((r - 0.15 - (i % 16) * 0.05) / 0.16) ** 2)); if (k === 1) { const p = Math.sqrt((guess[WORDS[i][0]] || 0) / guess['الماء']), z = smooth(1, 1.7, r); on += (0.6 + 0.4 * p - on) * z; big = 1 + 0.35 * p * z; if (i === WATER) c = mix(BLUE, ORANGE, z); } }
      if (i === CUBA && fx !== 'shelf' && fx !== 'fly') { c = ORANGE; on = r > 1 ? 0.55 : 1; big = 1.25; }
      const t = ctx.tint[i], goal = [...c, on]; for (let q = 0; q < 4; q++) t[q] += (goal[q] - t[q]) * ease; words.put(i, 'w' + WORDS[i][0], place(i), big, t, t[3]);
    }
    words.put(N, 'wكوبا', HOME, 1, BLUE, (fx === 'look' || loop) && n > 1 ? 0.3 : 0); const wp = WORDS[WATER].slice(3), fly = mix(wp, slotAt, f); fly[2] += Math.sin(Math.PI * f) * 4; words.put(N + 1, 'wالماء', fly, 1.35 + f * 0.7, ORANGE, f > 0 && f < 1 ? 1 : 0);
    TITLES.forEach((t, i) => words.put(N + 2 + i, 'h' + t[0], t.slice(1), 1.35, i ? CREAM : ORANGE, fx === 'fly' ? smooth(1.05, 1.5, ctx.mix) : 0));
    DRINKS.forEach((d, i) => { const w = WORDS[d], v = guess[w[0]], left = w[3] < 1; words.put(N + 2 + TITLES.length + i, 'p' + pct(v), [w[3] + (left ? -4.1 : 4.3), w[4], w[5]], 1, d === WATER ? ORANGE : CREAM, v >= 1 && r > 0 ? smooth(1.2, 1.8, r) : 0); });
    /* الجملة */
    for (let i = 0; i < 5; i++) { const c = ctx.face[i], num = fx === 'shelf', t = i < 4 ? SAY[who][i] : f >= 1 ? 'الماء' : '؟', hot = i === 4 ? f >= 1 : i === 2 && ['stuck', 'look'].includes(fx) || i === 0 && fx === 'look' || i === 3 && r > 0 && r < 2.6; c.put(0, 't' + t, [0, num && i < 4 ? 0.8 : 0.15, 0], i === 4 && f < 1 ? 2.3 : Math.min(1.95, 6.6 / (ctx.cell['t' + t]?.[4] || 1)), i === 4 && fx === 'mute' ? RED : hot ? ORANGE : CREAM, t ? 1 : 0); c.put(1, 'n' + IDS[i], [0, -0.95, 0], 1.05, BLUE, num && i < 4 ? 1 : 0); }
    /* العلامة تحت "كوبا"، وهي كمان مكان التعليق */
    const hp = ctx.parts.hero; if (!hp.held) hp.home.set(...(fx === 'shelf' ? [0, 13, 0] : [pos[0], pos[1] - 1.55, pos[2]])); if (fx === 'shelf' || (ctx.stepT < 0.1 && fx !== 'look')) hp.pivot.position.copy(hp.home);
    const paint = m => { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }, shown = q => !s.hide.includes(q);
    if (shown('trail')) { for (let i = 0; i < 24; i++) { const q = walk(who, i + 1); if (i + 1 <= n) ctx.M.makeTranslation(q[0], q[1] - 1.55, q[2]); else ctx.M.makeScale(0, 0, 0); ctx.trail.setMatrixAt(i, ctx.M); ctx.trail.setColorAt(i, ctx.col.setRGB(0.95, 0.52, 0.1, this.THREE.SRGBColorSpace)); } paint(ctx.trail); }
    if (shown('gaze')) { const go = fx === 'look' ? smooth(0.1, 0.7, now) : loop ? smooth(0.1, 0.7, now) * (1 - smooth(4, 4.6, now)) : 0, top = i => [TX[i], TOP, TZ]; this.string(ctx, ctx.gaze, 0, 24, top(0), top(2), 3.4, ORANGE, go); this.string(ctx, ctx.gaze, 24, 10, top(1), top(2), 1.5, BLUE, go * 0.3); this.string(ctx, ctx.gaze, 34, 26, top(2), [pos[0], pos[1] - 1.6, pos[2]], 0, fx === 'stuck' ? RED : ORANGE, fx === 'stuck' ? 0.9 : go, 0.3); paint(ctx.gaze); }
    if (shown('rays')) { const from = [TX[3], TOP, TZ], z = smooth(0.8, 1.6, r) * (1 - smooth(2.4, 3.4, r) * 0.6); DRINKS.forEach((d, i) => { const w = WORDS[d], p = Math.sqrt((guess[w[0]] || 0) / guess['الماء']); this.string(ctx, ctx.rays, i * 16, 16, from, [w[3], w[4] - 0.9, w[5]], 0.6, d === WATER ? ORANGE : BLUE, z * (0.12 + 0.88 * p)); });
      for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const u = (r - (i % 16) * 0.05 + k * 0.06) / 0.45, w = WORDS[i], j = DRINKS.length * 16 + i * 2 + k; if (u > 0 && u < 1) ctx.M.makeTranslation(from[0] + (w[3] - from[0]) * u, from[1] + (w[4] - 0.9 - from[1]) * u, from[2] + (w[5] - from[2]) * u); else ctx.M.makeScale(0, 0, 0); ctx.rays.setMatrixAt(j, ctx.M); ctx.rays.setColorAt(j, ctx.col.setRGB(0.6, 0.85, 1, this.THREE.SRGBColorSpace)); } paint(ctx.rays); }
  },
};
