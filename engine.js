// Hologram reel engine. Models live in models/<id>/scene.js and receive everything through ctx.
import { THREE, GLTFLoader, OrbitControls } from './vendor.js';

export const ENGINE_VERSION = 3;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const $ = id => document.getElementById(id);
const C = { blue: '#378add', edge: '#b5d4f4', focus: '#ef9f27', cream: '#faeeda' };

/* ---------- renderer ---------- */
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: TEST });
renderer.setPixelRatio(TEST ? 1 : Math.min(devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(0.3);
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const DESK_BG = new THREE.Color('#071d33');
scene.background = DESK_BG;
const camera = new THREE.PerspectiveCamera(45, 1, 0.03, 60);
const orbit = new OrbitControls(camera, renderer.domElement);
function frameDesktop() {
  if (renderer.xr.isPresenting) return;
  const h = (current?.height || 0.35) + 0.1, w = Math.max(0.36, (current?.width || 0.3) * 1.65), d = Math.max(h / 2, w / 2 / camera.aspect) / Math.tan(Math.PI / 8) * 1.12;
  orbit.target.set(0, 0.88 + h / 2, 0); camera.position.set(0.16, 0.3, 1).normalize().multiplyScalar(d).add(orbit.target); orbit.update();
}
function resize() {
  if (renderer.xr.isPresenting) return;
  const w = view.clientWidth || 1, h = view.clientHeight || 1;
  if (renderer.domElement.clientWidth === w && renderer.domElement.clientHeight === h) return;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); frameDesktop();
}
addEventListener('resize', resize);

/* ---------- shared look ---------- */
const shared = {
  uTime: { value: 0 }, uCut: { value: 0 }, uStageInv: { value: new M4() },
  uBlue: { value: new THREE.Color(C.blue) }, uEdge: { value: new THREE.Color(C.edge) },
  uFocusC: { value: new THREE.Color(C.focus) }, uCream: { value: new THREE.Color(C.cream) },
};
const VERT = `
uniform mat4 uStageInv; varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
 vec4 w=modelMatrix*p; vY=(uStageInv*w).y; vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalMatrix*n; gl_Position=projectionMatrix*mv; }`;
const FRAG = `
uniform float uTime,uCut,uFocus,uFade,uGlass,uSel; uniform vec3 uBlue,uEdge,uFocusC,uCream;
varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ if(vY>uCut) discard;
 vec3 N=normalize(vN); vec3 V=normalize(vV); if(!gl_FrontFacing) N=-N;
 float nv=abs(dot(N,V)); float rim=pow(1.-nv,2.);
 float scan=.5+.5*sin(vY*900.-uTime*4.);
 vec3 h=mix(uBlue,uEdge,clamp(rim+.12*scan,0.,1.)); float a=(.24+.62*rim+.12*scan)*mix(1.,.5,uFade);
 vec3 f=uFocusC*(.45+.6*nv)+uCream*rim*.25;
 vec3 c=mix(h,f,uFocus); a=mix(a,mix(.96,.4+.5*rim,uGlass),uFocus);
 c=mix(c,uCream,uSel*rim*.7); a=max(a,uSel*(.35+.5*rim));
 float band=smoothstep(.02,0.,uCut-vY); c=mix(c,uEdge,band*.9); a=max(a,band*.9);
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;
const LFRAG = `
uniform float uCut,uFocus,uFade,uSel; uniform vec3 uEdge,uCream; varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ if(vY>uCut) discard; gl_FragColor=vec4(mix(uEdge,uCream,max(uFocus,uSel)),mix(mix(.55,.25,uFade),1.,max(uFocus*.9,uSel)));
 #include <colorspace_fragment>
}`;
function partMaterials() {
  const own = { uFocus: { value: 0 }, uFade: { value: 0 }, uGlass: { value: 0 }, uSel: { value: 0 } };
  const uniforms = { ...shared, ...own };
  const mesh = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
  const line = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: LFRAG, transparent: true, depthWrite: false });
  return { mesh, line, own };
}

/* ---------- stage: emitter base + model ---------- */
const stage = new THREE.Group(); stage.position.set(0, 0.9, 0); scene.add(stage);
const basic = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const base = new THREE.Group(); stage.add(base);
const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.002, 8, 64), basic(C.edge, 0.95));
const ringB = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.056, 48, 1, 0, Math.PI * 1.6), basic(C.blue, 0.9));
const disc = new THREE.Mesh(new THREE.CircleGeometry(0.083, 48), basic('#0c447c', 0.45));
for (const m of [ringA, ringB, disc]) { m.rotation.x = -Math.PI / 2; base.add(m); }
ringA.position.y = ringB.position.y = 0.003;
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uBlue: shared.uBlue, uOn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 uBlue; uniform float uOn; varying float h; void main(){ gl_FragColor=vec4(uBlue,(1.-h)*.22*uOn);\n#include <colorspace_fragment>\n}',
});
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.08, 0.26, 48, 1, true), beamMat);
beam.position.y = 0.13; base.add(beam);
const free = new THREE.Group(); stage.add(free);
const modelRoot = new THREE.Group(); free.add(modelRoot);
/* timeline ring on the emitter, only for models that ask for a timeline */
const RING = 120, timeRing = new THREE.Mesh(new THREE.RingGeometry(0.066, 0.076, RING, 1, 0, Math.PI * 2), basic(C.focus, 0.95));
timeRing.rotation.x = -Math.PI / 2; timeRing.rotation.z = Math.PI / 2; timeRing.scale.y = -1; timeRing.position.y = 0.004; timeRing.visible = false; base.add(timeRing);
const overlay = new THREE.Group(); stage.add(overlay);

/* room dimmer: drawn first, never hides the hologram */
const dimMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false, side: THREE.BackSide });
const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), dimMat);
dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false; scene.add(dome);

/* ---------- labels ---------- */
function makeLabel(color = C.cream) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
  const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.renderOrder = 6; let last = null;
  sp.setText = (t, col = color) => {
    t = String(t ?? ''); if (t === last) return; last = t;
    g.clearRect(0, 0, 1024, 192); if (t) {
      g.direction = /[\u0600-\u06ff]/.test(t) ? 'rtl' : 'ltr'; let size = 110; const font = s => `600 ${s}px Alexandria,system-ui,Tahoma,sans-serif`;
      g.font = font(size); const w0 = g.measureText(t).width; if (w0 > 920) { size *= 920 / w0; g.font = font(size); }
      const w = g.measureText(t).width + 64; g.fillStyle = 'rgba(4,28,53,.82)'; g.beginPath(); g.roundRect(512 - w / 2, 16, w, 160, 28); g.fill();
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 100);
    } tex.needsUpdate = true;
  };
  sp.setSize = h => sp.scale.set(h * 1024 / 192, h, 1); sp.setSize(0.036);
  sp.free = () => { tex.dispose(); sp.material.dispose(); };
  return sp;
}
const nameTag = makeLabel(); nameTag.position.y = 0.12; stage.add(nameTag);

/* ---------- sound ---------- */
let audio;
function beep(f = 660, f2 = 990, d = 0.12, v = 0.05) {
  if (!audio) return; const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d);
}

/* ---------- model loading ---------- */
var current = null; let library = [], loadToken = 0, selected = null;
class Part {
  constructor(name, object) {
    this.name = name; this.object = object; this.mats = partMaterials(); this.offset = new V3(); this.rot = new Q(); this.held = false; this.moved = false;
    this.pivot = new THREE.Group(); this.meshes = [];
    const found = []; object.traverse(o => { if (o.isMesh) found.push(o); });
    for (const m of found) {
      m.material = this.mats.mesh; this.meshes.push(m);
      if (m.isInstancedMesh || m.userData.noEdges) continue;
      const g = m.geometry, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (tris < 30000 && !m.isSkinnedMesh) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), this.mats.line); l.renderOrder = 4; m.add(l); }
    }
  }
}
function makeCtx() {
  const ctx = {
    THREE, parts: {}, step: -1, stepT: 0, t: 0, dt: 0, time: 0, progress: 0, playing: true,
    /** Register an Object3D (or geometry) as a named part. Its position is its home. */
    part(name, obj) {
      const o = obj.isBufferGeometry ? new THREE.Mesh(obj) : obj; const p = new Part(name, o);
      p.pivot.position.copy(o.position); o.position.set(0, 0, 0); p.home = p.pivot.position.clone(); p.pivot.add(o);
      modelRoot.add(p.pivot); ctx.parts[name] = p; return o;
    },
    /** Real involute spur gear: 20 degree pressure angle, addendum 1 m, dedendum 1.25 m. */
    gear({ teeth = 20, module: m = 1, thickness = 10, hole = 3, pressure = 20 } = {}) {
      const al = pressure * Math.PI / 180, rp = teeth * m / 2, rb = rp * Math.cos(al), ra = rp + m, rf = rp - 1.25 * m, inv = x => Math.tan(x) - x, step = Math.PI * 2 / teeth;
      const half = q => Math.PI / (2 * teeth) * 0.985 + inv(al) - (q > rb ? inv(Math.acos(rb / q)) : 0), r0 = Math.max(rb, rf), flank = [];
      if (rf < rb) flank.push([rf, half(rb)]); for (let i = 0; i <= 5; i++) { const q = r0 + (ra - r0) * i / 5; flank.push([q, half(q)]); }
      const s = new THREE.Shape(); let first = true; const add = (q, t) => { const x = Math.cos(t) * q, y = Math.sin(t) * q; first ? s.moveTo(x, y) : s.lineTo(x, y); first = false; };
      for (let i = 0; i < teeth; i++) { const c = i * step; for (const [q, h] of flank) add(q, c - h); add(ra, c); for (const [q, h] of [...flank].reverse()) add(q, c + h); add(rf, c + step / 2); }
      s.closePath(); if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); }
      return new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -thickness / 2);
    },
    /** Cylinder with a bore, along Z. */
    ring(outer, inner, depth) { const s = new THREE.Shape(); s.absarc(0, 0, outer, 0, Math.PI * 2, false); if (inner) { const h = new THREE.Path(); h.absarc(0, 0, inner, 0, Math.PI * 2, true); s.holes.push(h); } return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -depth / 2); },
    tube: (points, radius = 0.05, segments = 80, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new V3(...p)), closed), segments, radius, 14, closed),
    arrow(length = 0.5, radius = 0.025) {
      const g = new THREE.Group(), L = length * 0.72, a = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, L, 14)), b = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, length * 0.28, 18));
      a.position.y = L / 2; b.position.y = L + length * 0.14; g.add(a, b); return g;
    },
    /** Moving dots along a path (water, blood, current). Update with flow.move(distance). */
    flow(name, { points, count = 24, radius = 0.03, closed = false, map = u => u }) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new V3(...p)), closed), mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 10, 8), undefined, count), m = new M4();
      mesh.frustumCulled = false; mesh.userData.noSelect = true; const o = ctx.part(name, mesh); let s = 0;
      o.move = d => { s = (((s + d) % 1) + 1) % 1; for (let i = 0; i < count; i++) { const p = curve.getPointAt(Math.min(1, Math.max(0, map((i / count + s) % 1)))); mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)); } mesh.instanceMatrix.needsUpdate = true; }; o.move(0); return o;
    },
    async glb(file) { return (await new GLTFLoader().loadAsync(new URL(file, ctx.baseURL).href)); },
  };
  return ctx;
}
function clearModel() {
  modelRoot.traverse(o => { o.geometry?.dispose(); });
  if (current) for (const p of Object.values(current.ctx.parts)) { p.mats.mesh.dispose(); p.mats.line.dispose(); }
  selected = null; free.position.set(0, 0, 0); free.quaternion.identity(); free.scale.setScalar(1); modelRoot.clear(); for (const l of [...overlay.children]) l.free?.(); overlay.clear(); current = null;
}
async function loadModel(id) {
  const token = ++loadToken, entry = library.find(m => m.id === id) || library[0];
  if (!entry) { $('title').textContent = 'المكتبة فاضية'; $('enter').textContent = 'مفيش أفكار لسه'; return; }
  $('say').textContent = ''; document.querySelectorAll('#list button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === entry.id)); drawSources(entry);
  try {
    const url = new URL(`./models/${entry.id}/scene.js?v=${entry.version || 1}`, location.href), def = (await import(url.href)).default;
    if (token !== loadToken) return; clearModel();
    const ctx = makeCtx(); ctx.baseURL = url.href; await def.build(ctx);
    if (token !== loadToken) return;
    modelRoot.position.set(0, 0, 0); modelRoot.scale.setScalar(1); modelRoot.rotation.set(0, 0, 0); modelRoot.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const p of Object.values(ctx.parts)) { p.local = boxIn(p.object, p.pivot); if (!p.object.userData.ignoreSize) box.union(boxIn(p.object, modelRoot)); }
    const size = box.getSize(new V3()), k = (def.size || 0.3) / Math.max(size.x, size.y, size.z), c = box.getCenter(new V3());
    modelRoot.scale.setScalar(k); modelRoot.position.set(-c.x * k, 0.05 - box.min.y * k, -c.z * k);
    current = { def, ctx, entry, height: 0.05 + size.y * k, width: size.x * k }; frameDesktop(); nameTag.setText(def.title); $('title').textContent = def.title;
    history.replaceState(null, '', location.pathname + location.search + '#' + entry.id); goto(renderer.xr.isPresenting ? -1 : 0, true);
  } catch (e) { console.error('MODEL_ERROR ' + entry.id + ': ' + (e.stack || e)); $('say').textContent = 'الفكرة دي فيها خطأ وماتحملتش.'; }
}
function boxIn(obj, frame) {
  frame.updateWorldMatrix(true, true); const inv = frame.matrixWorld.clone().invert(), out = new THREE.Box3(), b = new THREE.Box3(), m = new M4();
  obj.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { o.computeBoundingBox(); b.copy(o.boundingBox); } else { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); } out.union(b.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
  return out;
}

/* ---------- steps ---------- */
let labels = [], cut = 0;
const span = () => { const { def, ctx } = current; return def.steps[ctx.step]?.time || [0, def.timeline.duration]; };
function seek(t) { const [a, b] = span(), d = b - a; current.ctx.time = current.def.timeline.loop === false ? Math.min(b, Math.max(a, t)) : a + ((((t - a) % d) + d) % d); }
function goto(i, quiet) {
  if (!current) return; const { def, ctx } = current, n = def.steps.length; if (i >= n) i = -1; if (i < -1) i = -1;
  ctx.prev = ctx.step; ctx.step = i; ctx.stepT = 0; const s = def.steps[i] || {};
  for (const l of labels) { overlay.remove(l.sp); l.sp.free(); } labels = [];
  for (const p of Object.values(ctx.parts)) p.moved = false; selected = ctx.parts[s.select] || null;
  if (def.timeline) { ctx.playing = true; if (s.time || i <= 0) ctx.time = s.time ? s.time[0] : 0; } $('tl').hidden = !def.timeline;
  for (const d of s.labels || []) { const sp = makeLabel(d.color); if (d.size) sp.setSize(d.size); overlay.add(sp); labels.push({ d, sp }); }
  $('say').textContent = i < 0 ? '' : s.say || ''; $('dots').replaceChildren(...def.steps.map((_, k) => { const d = el('i'); d.className = k === i ? 'on' : ''; return d; })); $('count').textContent = i < 0 ? '' : `خطوة ${i + 1} من ${n}`; def.onStep?.(ctx, i);
  if (!quiet) (i < 0 ? beep(880, 330, 0.25) : beep());
}
const next = () => goto(current ? current.ctx.step + 1 : 0), prev = () => goto(current ? current.ctx.step - 1 : 0);
// Left pinch before starting walks through what the page is showing, so a search or a category also narrows the headset.
function cycleModel() { const l = shown.length ? shown : library; if (!current) return; const i = l.findIndex(m => m.id === current.entry.id); if (l.length < 2 && i === 0) return; beep(520, 700); loadModel(l[(i + 1) % l.length].id); }

/* ---------- library: search and categories ---------- */
let shown = [], category = '';
const norm = t => String(t).toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640\u0300-\u036f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
function drawChips() {
  const count = {}; for (const m of library) count[m.category] = (count[m.category] || 0) + 1; $('chips').replaceChildren();
  for (const [name, n] of [['', library.length], ...Object.entries(count).sort((a, b) => b[1] - a[1])]) { const b = el('button', 'chip', name || 'الكل'); b.append(el('span', '', String(n))); b.setAttribute('aria-pressed', name === category); b.onclick = () => { category = name; drawChips(); drawList(); }; $('chips').append(b); }
}
function drawList() {
  const words = norm($('q').value).split(/\s+/).filter(Boolean); $('list').replaceChildren();
  shown = library.filter(m => (!category || m.category === category) && words.every(w => norm([m.title, m.category, m.id, ...(m.tags || [])].join(' ')).includes(w)));
  for (const m of shown) {
    const b = el('button', 'item'), im = el('img'), t = el('span', 'txt'); im.src = `./models/${m.id}/thumb.jpg?v=${m.version || 1}`; im.alt = ''; im.width = im.height = 88; im.loading = 'lazy'; im.onerror = () => { im.style.visibility = 'hidden'; };
    t.append(el('b', '', m.title), el('small', '', m.category + (m.timeline ? '، بتايملاين' : ''))); b.append(im, t); b.dataset.id = m.id; b.setAttribute('aria-pressed', current?.entry.id === m.id); b.onclick = () => { loadModel(m.id); if (innerWidth < 900) scrollTo({ top: 0, behavior: 'smooth' }); }; $('list').append(b);
  }
  $('none').hidden = shown.length > 0;
}
function drawSources(entry) { $('src').replaceChildren(); const l = entry.sources || []; $('srcbox').hidden = !l.length; for (const x of l) { const li = el('li'), a = el('a', '', x.title); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; li.append(a, el('span', '', x.used)); $('src').append(li); } }

/* ---------- frame update ---------- */
const tmp = new V3(), tmpQ = new Q(), IDQ = new Q(); let clock = 0;
function update(dt) {
  dt = Math.min(dt, 0.1); clock += dt; shared.uTime.value = clock; ringB.rotation.z = clock * 0.8;
  if (current) {
    const { def, ctx } = current; ctx.dt = dt; ctx.t += dt; ctx.stepT += dt; const on = ctx.step >= 0, s = def.steps[ctx.step] || {}, ease = 1 - Math.exp(-dt * 6);
    const rate = (current.height + 0.05) / (def.revealTime || 1.1);
    cut = on ? (cut < current.height + 0.03 ? Math.max(cut, 0) + rate * dt : 1000) : Math.max(0, Math.min(cut, current.height + 0.03) - rate * 1.4 * dt);
    if (!on && cut <= 0.0001) { cut = -1; free.position.set(0, 0, 0); free.quaternion.identity(); free.scale.setScalar(1); }
    if (def.timeline) {
      if (on && ctx.playing) seek(ctx.time + dt * (s.speed ?? 1)); ctx.progress = ctx.time / def.timeline.duration;
      timeRing.geometry.setDrawRange(0, 6 * Math.round(RING * ctx.progress)); if (document.activeElement !== $('time')) $('time').value = ctx.progress;
    } timeRing.visible = !!def.timeline && on;
    shared.uCut.value = cut; modelRoot.visible = cut > 0; beamMat.uniforms.uOn.value += ((on ? 1 : 0.35) - beamMat.uniforms.uOn.value) * ease; nameTag.visible = !on && cut < 0;
    if (on || cut > 0) def.tick?.(ctx);
    const focus = s.focus || [];
    for (const p of Object.values(ctx.parts)) {
      const f = focus.includes(p.name) ? 1 : 0, u = p.mats.own; u.uFocus.value += (f - u.uFocus.value) * ease; u.uFade.value += ((focus.length && !f ? 1 : 0) - u.uFade.value) * ease;
      u.uGlass.value += ((s.glass ? 1 : 0) - u.uGlass.value) * ease; u.uSel.value += ((p === selected ? 1 : 0) - u.uSel.value) * ease; const solid = u.uFocus.value > 0.5 && !s.glass; p.mats.mesh.depthWrite = solid; for (const m of p.meshes) m.renderOrder = solid ? 1 : 2;
      p.pivot.visible = !(s.hide || []).includes(p.name);
      if (!p.held && !p.moved) { const e = s.explode?.[p.name]; tmp.copy(p.home); if (e) tmp.add(tmpV(e)); p.pivot.position.lerp(tmp, ease); p.pivot.quaternion.slerp(IDQ, ease); p.pivot.scale.lerp(one, ease); }
    }
  }
  updateHands(dt); stage.updateMatrixWorld(true); shared.uStageInv.value.copy(free.matrixWorld).invert();
  for (const { d, sp } of labels) {
    const p = current.ctx.parts[d.part]; sp.setText(typeof d.text === 'function' ? d.text(current.ctx) : d.text); sp.visible = cut > current.height;
    if (p) { p.local.getCenter(sp.position); sp.position.y = p.local.max.y; p.pivot.localToWorld(sp.position); stage.worldToLocal(sp.position); sp.position.y += 0.03; } else { stage.worldToLocal(free.localToWorld(sp.position.set(0, current.height, 0))); sp.position.y += 0.05; }
    if (d.at) sp.position.add(tmpV(d.at));
  }
}
const tv = new V3(); const tmpV = a => tv.set(a[0], a[1], a[2]);

/* ---------- hands and controllers ---------- */
const occMat = new THREE.MeshBasicMaterial({ colorWrite: false }); const occGeo = new THREE.SphereGeometry(1, 10, 8);
const inputs = [0, 1].map(i => {
  const h = { i, ctrl: renderer.xr.getController(i), grip: renderer.xr.getControllerGrip(i), hand: renderer.xr.getHand(i), side: null, isHand: false, down: false };
  h.occ = new THREE.InstancedMesh(occGeo, occMat, 80); h.occ.frustumCulled = false; h.occ.renderOrder = -5; h.occ.count = 0; scene.add(h.ctrl, h.grip, h.hand, h.occ);
  h.ctrl.addEventListener('connected', e => { h.side = e.data.handedness; h.isHand = !!e.data.hand; });
  h.ctrl.addEventListener('disconnected', () => { release(h, true); h.side = null; h.occ.count = 0; });
  h.ctrl.addEventListener('selectstart', () => press(h)); h.ctrl.addEventListener('selectend', () => release(h, false)); return h;
});
function handPose(h, pos, quat) {
  const j = h.hand.joints; const a = j['index-finger-tip'], b = j['thumb-tip'], w = j['wrist'];
  if (h.isHand && a && b && w) { a.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false); a.getWorldPosition(pos); pos.add(b.getWorldPosition(new V3())).multiplyScalar(0.5); w.getWorldQuaternion(quat); }
  else { h.grip.updateWorldMatrix(true, false); h.grip.getWorldPosition(pos); h.grip.getWorldQuaternion(quat); }
}
let two = null, lastStep = -1;
// The select event arrives before this frame's finger joints, so read the hand two frames later.
function press(h) { h.down = true; h.t0 = clock; h.mode = 'air'; h.travel = 0; h.wait = 2; h.dim0 = dimMat.opacity; h.p0 = new V3(); h.q0 = new Q(); handPose(h, h.p0, h.q0); }
// What moves: the selected part, or the whole model when nothing is selected.
const target = () => selected ? selected.pivot : free;
const handM = (h, p, q) => { handPose(h, p, q); return new M4().compose(p, q, one); };
function setWorld(obj, m) { obj.parent.updateWorldMatrix(true, false); m.premultiply(im.copy(obj.parent.matrixWorld).invert()).decompose(obj.position, obj.quaternion, obj.scale); if (selected?.pivot === obj) selected.moved = true; }
const distTo = (q, p) => { q.pivot.updateWorldMatrix(true, false); return q.local.distanceToPoint(q.pivot.worldToLocal(p.clone())) * q.pivot.getWorldScale(new V3()).x; };
function partAt(p) {
  let best = null, score = Infinity; if (!current || current.ctx.step < 0) return null;
  for (const q of Object.values(current.ctx.parts)) {
    if (!q.pivot.visible || q.object.userData.noSelect) continue; q.pivot.updateWorldMatrix(true, false); const w = q.pivot.getWorldScale(new V3()).x, d = q.local.distanceToPoint(q.pivot.worldToLocal(p.clone())) * w; if (d > 0.04) continue;
    const z = q.local.getSize(new V3()), v = d * 10 + Math.cbrt(z.x * z.y * z.z) * w; if (v < score) { score = v; best = q; }
  } return best;
}
function begin(h) {
  const m = handM(h, h.p0, h.q0), o = inputs[1 - h.i], on = current && current.ctx.step >= 0; h.travel = 0; h.at = partAt(h.p0);
  renderer.xr.getCamera().getWorldQuaternion(tmpQ); h.right = new V3(1, 0, 0).applyQuaternion(tmpQ).setY(0).normalize();
  if (on && o.down && !o.wait && (o.mode === 'air' || o.mode === 'move')) {
    h.mode = o.mode = 'two'; handPose(o, o.p0, o.q0); const obj = target(); obj.updateWorldMatrix(true, false); const [a, b] = inputs;
    two = { obj, m0: obj.matrixWorld.clone(), c: a.p0.clone().add(b.p0).multiplyScalar(0.5), v: b.p0.clone().sub(a.p0), s: obj.getWorldScale(new V3()).x }; two.k0 = obj === free ? stage.scale.x : two.s / obj.scale.x; if (selected) selected.held = true; return;
  }
  if (h.at) { h.mode = 'move'; h.obj = target(); h.obj.updateWorldMatrix(true, false); h.rel = m.invert().multiply(h.obj.matrixWorld); h.part = selected; if (selected) selected.held = true; return; }
  if (h.p0.distanceTo(stage.position) < 0.12) { h.mode = 'stage'; h.s0 = stage.position.clone(); }
}
function release(h, lost) {
  if (!h.down) return; h.down = false; h.wait = 0; const o = inputs[1 - h.i], tap = !lost && clock - h.t0 <= 0.6 && h.travel <= 0.03;
  for (const p of Object.values(current?.ctx.parts || {})) p.held = false;
  if (h.mode === 'two') { two = null; o.mode = 'used'; return; }
  if (h.mode === 'move') { if (tap) { selected = selected && distTo(selected, h.p0) <= 0.04 ? null : h.at; beep(selected ? 620 : 440, selected ? 820 : 330, 0.07); } return; }
  if (h.mode !== 'air' || !tap || clock - lastStep < 0.7) return;
  lastStep = clock; const idle = !current || current.ctx.step < 0;
  if (h.side === 'left') { idle ? cycleModel() : prev(); return; }
  if (!idle && current.def.timeline && !current.ctx.playing) { current.ctx.playing = true; beep(500, 640, 0.07); return; } next();
}
const hp = new V3(), hq = new Q(), one = new V3(1, 1, 1), hm = new M4(), im = new M4(), ja = new V3(), jb = new V3();
const CHAINS = ['thumb-metacarpal,thumb-phalanx-proximal,thumb-phalanx-distal,thumb-tip'].concat(['index', 'middle', 'ring', 'pinky'].map(f => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(s => `${f}-finger-${s}`).join(','))).map(s => ('wrist,' + s).split(','));
function updateHands() {
  for (const h of inputs) {
    if (h.isHand && renderer.xr.isPresenting) {
      let n = 0; const j = h.hand.joints;
      if (h.hand.visible !== false) for (const c of CHAINS) for (let k = 1; k < c.length; k++) {
        const a = j[c[k - 1]], b = j[c[k]]; if (!a || !b || !b.visible) continue; const r = (b.jointRadius || 0.008) * 1.05, r0 = Math.min((a.jointRadius || 0.008) * 1.05, r * 1.6);
        for (let q = 1; q <= 3 && n < 80; q++) { const f = q / 3; ja.copy(a.position).lerp(jb.copy(b.position), f); const R = r0 + (r - r0) * f; h.occ.setMatrixAt(n++, im.makeScale(R, R, R).setPosition(ja)); }
      } h.occ.count = n; h.occ.instanceMatrix.needsUpdate = true;
    } else h.occ.count = 0;
    if (!h.down) continue; if (h.wait) { if (--h.wait === 0) begin(h); continue; } handPose(h, hp, hq); h.travel = Math.max(h.travel, hp.distanceTo(h.p0));
    if (h.mode === 'air' && h.side === 'left' && Math.abs(hp.y - h.p0.y) > 0.05) h.mode = 'dim';
    if (h.mode === 'dim') dimMat.opacity = Math.min(0.85, Math.max(0, h.dim0 + (h.p0.y - hp.y) * 2.5));
    if (h.mode === 'stage') stage.position.copy(h.s0).add(hp).sub(h.p0);
    if (h.mode === 'move' && h.travel > 0.012) setWorld(h.obj, hm.compose(hp, hq, one).multiply(h.rel));
    if (current?.def.timeline && h.side !== 'left' && (h.mode === 'air' || h.mode === 'scrub')) {
      const d = hp.clone().sub(h.p0).dot(h.right);
      if (h.mode === 'air' && current.ctx.step >= 0 && Math.abs(d) > 0.04) { h.mode = 'scrub'; h.time0 = current.ctx.time; h.dead = Math.sign(d) * 0.04; current.ctx.playing = false; }
      if (h.mode === 'scrub') seek(h.time0 + (d - h.dead) / 0.4 * current.def.timeline.duration);
    }
  }
  if (two) {
    const [a, b] = inputs; handPose(a, ja, tmpQ); handPose(b, jb, tmpQ); const v = jb.clone().sub(ja), k = Math.min(6 * two.k0 / two.s, Math.max(0.3 * two.k0 / two.s, v.length() / Math.max(two.v.length(), 0.02)));
    const q = new Q().setFromUnitVectors(two.v.clone().normalize(), v.clone().normalize()), c = ja.clone().add(jb).multiplyScalar(0.5);
    setWorld(two.obj, new M4().compose(c, q, new V3(k, k, k)).multiply(new M4().makeTranslation(-two.c.x, -two.c.y, -two.c.z)).multiply(two.m0));
  }
}

/* ---------- mixed reality session ---------- */
let needPlace = false;
async function enter() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
  renderer.xr.setFramebufferScaleFactor(Number(params.get('q')) || 1.2); await renderer.xr.setSession(session);
  scene.background = null; dome.visible = true; needPlace = true; goto(-1, true);
  session.addEventListener('end', () => { scene.background = DESK_BG; dome.visible = false; stage.position.set(0, 0.9, 0); stage.rotation.set(0, 0, 0); stage.scale.setScalar(1); for (const h of inputs) { h.down = false; h.occ.count = 0; } two = null; resize(); frameDesktop(); goto(0, true); });
}
function place(frame) {
  const pose = frame.getViewerPose(renderer.xr.getReferenceSpace()); if (!pose) return; const { position: p, orientation: o } = pose.transform; const f = new V3(0, 0, -1).applyQuaternion(new Q(o.x, o.y, o.z, o.w)); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
  stage.position.set(p.x + f.x * 0.55, p.y - 0.45, p.z + f.z * 0.55); stage.rotation.y = Math.atan2(-f.x, -f.z); needPlace = false;
}
let lastT = 0;
function loop(t, frame) {
  const dt = lastT ? (t - lastT) / 1000 : 0.016; lastT = t; if (frame && needPlace) place(frame);
  if (!renderer.xr.isPresenting) orbit.update(); else dome.position.copy(renderer.xr.getCamera().position);
  update(dt); renderer.render(scene, camera);
}

/* ---------- start ---------- */
$('time').oninput = e => { if (!current?.def.timeline) return; current.ctx.playing = false; $('play').textContent = 'تشغيل'; seek(e.target.value * current.def.timeline.duration); };
$('play').onclick = () => { if (!current) return; const c = current.ctx; c.playing = !c.playing; $('time').blur(); $('play').textContent = c.playing ? 'إيقاف' : 'تشغيل'; };
$('next').onclick = next; $('prev').onclick = prev;
$('enter').onclick = () => enter().catch(e => { console.error('XR_ERROR ' + e); $('say').textContent = 'النظارة رفضت فتح الـ Mixed Reality. اسمح للموقع بالصلاحيات وجرب تاني.'; });
addEventListener('keydown', e => { if (/BUTTON|INPUT|SUMMARY|A/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft' || e.key === ' ') next(); if (e.key === 'ArrowRight') prev(); });
resize(); frameDesktop();
if (!TEST) renderer.setAnimationLoop(loop);
library = (await (await fetch('./models.json?t=' + Date.now(), { cache: 'no-store' })).json()).models;
await Promise.all([document.fonts.load('600 40px Alexandria', 'ليه'), document.fonts.load('600 40px Alexandria', '12')]).catch(() => {});
drawChips(); drawList(); $('q').oninput = drawList;
await loadModel(decodeURIComponent(location.hash.slice(1)));
const ok = await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false);
$('enter').disabled = !ok || !library.length; $('enter').textContent = ok ? 'ادخل Mixed Reality' : 'افتح اللينك من متصفح نظارة Quest';
window.__mr = {
  goto, next, prev, loadModel, enter, stage, free, seek, get selected() { return selected; }, inputs, dimMat, renderer, startLoop: () => renderer.setAnimationLoop(loop),
  get current() { return current; }, get library() { return library; }, get shown() { return shown.map(m => m.id); }, get cut() { return cut; },
  frame(seconds = 0) { resize(); for (let t = 0; t < seconds; t += 1 / 30) update(1 / 30); orbit.update(); renderer.render(scene, camera); return { ...renderer.info.render }; },
};
window.__ready = true;
