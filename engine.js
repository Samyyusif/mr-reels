// Hologram reel engine. Models live in models/<id>/scene.js and receive everything through ctx.
import { THREE, GLTFLoader, OrbitControls } from './vendor.js';

export const ENGINE_VERSION = 17;
const STILL = matchMedia('(prefers-reduced-motion:reduce)').matches, V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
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
const DESK_BG = new THREE.Color('#000000');
scene.background = DESK_BG;
const camera = new THREE.PerspectiveCamera(45, 1, 0.03, 60);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enablePan = false; orbit.minDistance = 0.3; orbit.maxDistance = 6; orbit.maxPolarAngle = 1.62; orbit.enableDamping = !TEST;
// The canvas fills the page. The hologram is framed inside #focus on a model's page, and the bare emitter inside #pad on the landing page.
const atHome = () => document.body.classList.contains('home'), slot = () => $(atHome() ? 'pad' : 'focus');
function frameDesktop() {
  if (renderer.xr.isPresenting) return;
  const W = view.clientWidth || 1, H = view.clientHeight || 1, r = slot().getBoundingClientRect(), fw = Math.max(120, r.width), fh = Math.max(120, r.height);
  floorY = r.bottom + scrollY; camera.fov = 45; camera.zoom = 1; camera.aspect = W / H; camera.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + scrollY + r.height / 2), W, H);
  const home = atHome(), h = home ? 0.42 : Math.max(current?.height || 0.35, current?.def.frame || 0) + 0.1, w = home ? 0.3 : Math.max(0.36, (current?.width || 0.3) * 1.3), d = Math.max(h * H / fh, w * H / fw) / (2 * Math.tan(Math.PI / 8)) * 1.08;
  orbit.target.set(0, 0.86 + h / 2, 0); camera.position.set(0.16, 0.36, 1).normalize().multiplyScalar(d).add(orbit.target); orbit.update();
}
let seen = '', floorY = 0;
function resize() {
  if (renderer.xr.isPresenting) return;
  const w = view.clientWidth || 1, h = view.clientHeight || 1, r = slot().getBoundingClientRect(), key = [atHome(), w, h, r.width, r.height, r.left, r.top + scrollY].map(Number).map(Math.round).join();
  if (key === seen || !r.width) return; seen = key;
  if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== h) renderer.setSize(w, h); frameDesktop();
}
new ResizeObserver(() => resize()).observe($('focus'));
new ResizeObserver(() => resize()).observe($('pad'));
addEventListener('resize', resize);

/* ---------- shared look ---------- */
const shared = {
  uTime: { value: 0 }, uCut: { value: 0 }, uStageInv: { value: new M4() },
  uBlue: { value: new THREE.Color(C.blue) }, uEdge: { value: new THREE.Color(C.edge) },
  uFocusC: { value: new THREE.Color(C.focus) }, uCream: { value: new THREE.Color(C.cream) },
};
const VERT = `
uniform mat4 uStageInv; varying vec3 vN; varying vec3 vV; varying float vY; varying vec4 vLit;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vLit=vec4(0.);
#ifdef USE_INSTANCING_COLOR
 vLit=vec4(instanceColor,1.);
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
 vec4 w=modelMatrix*p; vY=(uStageInv*w).y; vec4 mv=viewMatrix*w; vV=-mv.xyz; vN=normalMatrix*n; gl_Position=projectionMatrix*mv; }`;
const FRAG = `
uniform float uTime,uCut,uFocus,uFade,uGlass,uSel; uniform vec3 uBlue,uEdge,uFocusC,uCream;
varying vec3 vN; varying vec3 vV; varying float vY; varying vec4 vLit;
void main(){ if(vY>uCut) discard;
 vec3 N=normalize(vN); vec3 V=normalize(vV); if(!gl_FrontFacing) N=-N;
 float nv=abs(dot(N,V)); float rim=pow(1.-nv,2.);
 float scan=.5+.5*sin(vY*900.-uTime*4.);
 vec3 h=mix(uBlue,uEdge,clamp(rim+.12*scan,0.,1.)); float a=(.24+.62*rim+.12*scan)*mix(1.,.5,uFade);
 vec3 f=uFocusC*(.45+.6*nv)+uCream*rim*.25;
 vec3 c=mix(h,f,uFocus); a=mix(a,mix(.96,.4+.5*rim,uGlass),uFocus);
 if(vLit.a>.5){ float m=pow(max(vLit.r,max(vLit.g,vLit.b)),.4545); c=mix(uBlue*.45,vLit.rgb*(.75+.35*nv),smoothstep(.02,.25,m)); c=mix(c,uEdge,rim*.22*(1.-uFade)); a=mix(.06+.16*rim,.97,smoothstep(0.,.7,m))*mix(1.,.4,uFade); }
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

/* the plate under the emitter. Its rings are a Gabor zone plate, the hologram of a single point of light, and its colours come
   from the grating equation, so they move with the viewing angle as on a real hologram. It is alive: the rings travel outward,
   the light sources drift, every action sends a wave, and a hand (or the pointer) near it raises ripples and bends the colours. */
const FAR = () => new V3(0, 99, 0), plateMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uFlow: { value: 0 }, uFull: { value: 0.4 }, uPulse: { value: 9 }, uBeat: { value: 1 }, uOn: { value: 1 }, uFloor: { value: new THREE.Vector2(-2, -1) }, uC: { value: new V3() }, uHand: { value: [FAR(), FAR()] } },
  transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `
uniform float uTime,uFlow,uFull,uPulse,uBeat,uOn; uniform vec2 uFloor; uniform vec3 uC; uniform vec3 uHand[2]; varying vec3 vW;
vec3 bump(vec3 x){ return max(vec3(0.),1.-x*x); }
vec3 spectrum(float nm){ float x=(nm-400.)/300.; return bump(4.*(x-vec3(.75,.5,.25))); }
void main(){
 vec3 P=vW-uC; float r=length(P); if(r<.094) discard; vec3 R=P/r, T=vec3(-R.z,0.,R.x), V=normalize(cameraPosition-vW), col=vec3(0.);
 float rip=0., warm=0.;
 for(int i=0;i<2;i++){ vec3 h=uHand[i]-vW; float up=smoothstep(.2,.02,abs(uHand[i].y-uC.y)), d=length(h.xz); rip+=sin(d*170.-uTime*mix(4.,9.,uFull))*exp(-d*11.)*up*uFull; warm+=exp(-d*d/.005)*up; }
 float sway=uTime*.35;
 for(int i=0;i<3;i++){
  vec3 L=uC+(i==0?vec3(.1*sin(sway*1.3),.42,.1*cos(sway)):i==1?vec3(-.75,.5+.12*sin(sway),-.35+.35*sin(sway*.8)):vec3(.75,.5+.12*cos(sway),-.35+.35*cos(sway*.9)));
  vec3 H=normalize(L-vW)+V; float u=abs(dot(H,R)+rip*.16), t=dot(H,T)+rip*.05, s=exp(-t*t/.035)*(i==0?1.:.8);
  float pitch=2300.-1900.*r; for(int n=1;n<=4;n++) col+=spectrum(u*pitch/float(n))*s/(.6+.4*float(n));
 }
 float ph=r*r*430.-uFlow+rip*.7*uFull, w=fwidth(ph), ring=mix(.55,smoothstep(.5-w,.5+w,abs(fract(ph)-.5)*2.),clamp(1.-w*1.1,0.,1.)); ring=mix(.5,ring,mix(.5,1.,uFull)); // quiet mode: softer lines
 col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.45,.75,1.),.22);
 col=col*(.12+.88*ring)*1.05+vec3(.012,.05,.105)*ring;
 float wave=exp(-pow((r-uPulse)/.03,2.))*uBeat; col+=vec3(.35,.62,.95)*(wave*.9+(warm*.55+max(rip,0.)*.5)*uFull)*(.25+ring);
 gl_FragColor=vec4(col*pow(smoothstep(mix(.36,.5,uFull),.1,r),1.3)*uFull*smoothstep(uFloor.x,uFloor.y,gl_FragCoord.y)*uOn,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb=min(gl_FragColor.rgb,1.); gl_FragColor.a=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.8;
}`,
});
const plate = new THREE.Mesh(new THREE.CircleGeometry(0.5, 96), plateMat); plate.rotation.x = -Math.PI / 2; plate.position.y = -0.002; plate.renderOrder = -2; base.add(plate);
const wave = (strength = 1) => { plateMat.uniforms.uPulse.value = 0.08; plateMat.uniforms.uBeat.value = strength; };
// The plate is the show only on the landing page. Under a model it steps back: dimmer, smaller, slower, no waves of its own,
// and further back while a part is in focus or the model is apart.
function livePlate(dt) {
  const u = plateMat.uniforms, home = atHome() && !renderer.xr.isPresenting, busy = current && (current.apart === 1 || !!current.def.steps[current.ctx.step]?.focus?.length);
  u.uFull.value += ((home ? 1 : busy ? 0.18 : 0.32) - u.uFull.value) * (1 - Math.exp(-dt * 4)); if (!STILL) { u.uTime.value += dt * (home ? 1 : 0.4); u.uFlow.value += dt * (home ? 0.55 : 0.12); }
  u.uPulse.value += dt * (u.uBeat.value < 0.9 ? 0.32 : 0.75); if (home && !STILL && u.uPulse.value > (u.uBeat.value < 0.9 ? 1.1 : 2)) wave(0.45); plate.getWorldPosition(u.uC.value);
}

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
// Original recordings made for this library (sounds/): thin tones between 3 and 12 kHz whose pitch jumps in steps, short puffs of air and quiet ticks.
// They sit above the band of a voice, and the longest lasts about a second. 'step' has three versions that take turns.
let audio, bus, turn = 0; const SOUNDS = ['open', 'close', 'step1', 'step2', 'step3', 'apart', 'join', 'pick', 'drop', 'press', 'show', 'hide', 'bed'], LOUD = 1.5, LOOP = 16; let files;
const fetchSounds = () => files ??= Object.fromEntries(SOUNDS.map(n => [n, fetch(new URL(`sounds/${n}.${n === 'bed' ? 'mp3' : 'wav'}?v=${ENGINE_VERSION}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).catch(e => { console.warn('sound', n, e); return null; })]));
function soundBus(a) {
  const out = a.createGain(), b = { a, out, buf: {}, ready: null }; out.gain.value = LOUD; out.connect(a.destination);
  b.ready = Promise.all(Object.entries(fetchSounds()).map(async ([n, f]) => { const d = await f; if (d) try { b.buf[n] = await a.decodeAudioData(d.slice(0)); } catch (e) { console.warn('sound', n, e); } })); return b;
}
function play(b, name, loop) { const n = b.a.createBufferSource(), g = b.a.createGain(); if (!b.buf[name]) return null; n.buffer = b.buf[name]; if (loop) { n.loop = true; if (n.buffer.duration > LOOP + 0.01) { n.loopStart = 0.02; n.loopEnd = Math.min(LOOP + 0.02, n.buffer.duration); } } n.connect(g).connect(b.out); n.start(); return { n, g }; }
function cue(name) { if (audio && bus) play(bus, name === 'step' ? 'step' + (1 + turn++ % 3) : name); }
/* the room tone: a low hum with quiet data ticks, a loop with no seam. It runs while the headset is on. */
let bedOn = true, bed = null, bedWant = false; try { bedOn = localStorage.getItem('bed') !== '0'; } catch {}
function tone(on) {
  if (!audio || !bus) return; bedWant = on; const t = audio.currentTime;
  if (on && !bed) { if (!bus.buf.bed) { bus.ready.then(() => { if (bedWant && !bed && bus.buf.bed) tone(true); }); return; } bed = play(bus, 'bed', true); bed.g.gain.setValueAtTime(0.0001, t); bed.g.gain.exponentialRampToValueAtTime(1, t + 2.5); }
  else if (!on && bed) { bed.g.gain.cancelScheduledValues(t); bed.g.gain.setTargetAtTime(0, t, 0.25); bed.n.stop(t + 1.5); bed = null; }
}
function setBed(on) { bedOn = on; try { localStorage.setItem('bed', on ? '1' : '0'); } catch {} tone(on); }

/* ---------- model loading ---------- */
var current = null; let library = [], failed = false, loadToken = 0, selected = null;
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
    surface(s) { surfaces.push(s); return s; },
    /** Read a file that lies next to scene.js. */
    async bytes(file) { return (await fetch(new URL(file, ctx.baseURL).href)).arrayBuffer(); },
    async glb(file) { return (await new GLTFLoader().loadAsync(new URL(file, ctx.baseURL).href)); },
  };
  return ctx;
}
function clearModel() {
  surfaces = []; mousePen = null; for (const h of inputs) h.pen = h.touch = null;
  modelRoot.traverse(o => { o.geometry?.dispose(); });
  if (current) for (const p of Object.values(current.ctx.parts)) { p.mats.mesh.dispose(); p.mats.line.dispose(); }
  for (const o of modelRoot.children) o.traverse(x => { if (x.isSprite || x.isLineSegments) { x.material.map?.dispose(); x.material.dispose(); } }); selected = null; free.position.set(0, 0, 0); free.quaternion.identity(); free.scale.setScalar(1); modelRoot.clear(); for (const l of [...overlay.children]) l.free?.(); overlay.clear(); current = null;
}
async function loadModel(id) {
  const token = ++loadToken, entry = library.find(m => m.id === id); if (!entry) return; failed = false;
  $('say').textContent = ''; setTitle('title', entry.title); document.title = entry.title; drawSources(entry);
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
    current = { def, ctx, entry, height: 0.05 + size.y * k, width: size.x * k, k, mid: c.clone(), tall: size.y * k, span: Math.max(size.x, size.y, size.z), eye: { yaw: 0, pitch: 0, zoom: 1, at: c.clone() }, apart: 0, off: null, shrink: 1 }; frameDesktop(); nameTag.setText(def.title); setTitle('title', def.title); if (!renderer.xr.isPresenting) cut = 0;
    history.replaceState(null, '', location.pathname + location.search + '#' + entry.id); goto(renderer.xr.isPresenting ? -1 : 0, true);
  } catch (e) { console.error('MODEL_ERROR ' + entry.id + ': ' + (e.stack || e)); failed = true; $('say').textContent = 'الفكرة دي فيها خطأ وماتحملتش. ارجع للمكتبة واختار غيرها.'; }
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
  current.apart = 0; ctx.prev = ctx.step; ctx.step = i; ctx.stepT = 0; const s = def.steps[i] || {};
  for (const l of labels) { overlay.remove(l.sp); l.sp.free(); } labels = [];
  for (const p of Object.values(ctx.parts)) p.moved = false; selected = ctx.parts[s.select] || null;
  if (def.timeline) { ctx.playing = true; if (s.time || i <= 0) ctx.time = s.time ? s.time[0] : 0; } $('tl').hidden = !def.timeline;
  for (const d of s.labels || []) { const sp = makeLabel(d.color); if (d.size) sp.setSize(d.size); overlay.add(sp); labels.push({ d, sp }); }
  $('say').textContent = i < 0 ? '' : s.say || ''; $('dots').replaceChildren(...def.steps.map((_, k) => { const d = el('button', k === i ? 'on' : ''); d.ariaLabel = `خطوة ${k + 1}`; if (k === i) d.ariaCurrent = 'step'; d.onclick = () => goto(k); return d; })); $('count').textContent = i < 0 ? '' : `خطوة ${i + 1} من ${n}`; def.onStep?.(ctx, i); drawActions(); drawInfo(); drawParts();
  wave(); if (!quiet) cue(i < 0 ? 'close' : ctx.prev < 0 ? 'open' : 'step');
}
const next = () => goto(current ? current.ctx.step + 1 : 0), prev = () => goto(current ? current.ctx.step - 1 : 0);
// On the page there is no closed state, so the buttons run in a circle.
const pageStep = d => { if (!current) return; const n = current.def.steps.length; goto((Math.max(0, current.ctx.step) + d + n) % n); };
// Left pinch before starting walks through what the page is showing, so a search or a category also narrows the headset.
function cycleModel() { const l = shown.length ? shown : library; if (!current) return; const i = l.findIndex(m => m.id === current.entry.id); if (l.length < 2 && i === 0) return; cue('step'); loadModel(l[(i + 1) % l.length].id); }

/* ---------- what a part is for, and why it has that shape ---------- */
// A model may explain its parts: info: { part: { name, use, why } }, or info: { part: 'otherPart' } when two parts share one text.
// The text follows the part held by the user, then step.about, then the first focused part. step.about is a part name or its own text { name, ... }. Steps may carry a short tag for the list of parts.
const infoOf = n => { const i = current?.def.info?.[n]; return typeof i === 'string' ? infoOf(i) : i; };
function infoNow() { if (!current?.def.info || current.ctx.step < 0) return null; const s = current.def.steps[current.ctx.step]; return (selected && infoOf(selected.name)) || (s.about?.name ? s.about : infoOf(s.about)) || infoOf(s.focus?.[0]) || null; }
// infoTitles: [['key','title'],...] replaces the two titles; stepsName replaces the word for the list of parts.
// When only some steps have a tag, the list shows those, and each stands for itself and the steps after it: a problem and its fix.
const marks = def => { const l = def.steps.map((s, i) => i).filter(i => def.steps[i].tag); return l.length ? l : def.steps.map((s, i) => i); };
const markOf = (def, step) => marks(def).filter(i => i <= step).pop() ?? -1;
const infoRows = () => current?.def.infoTitles || [['use', 'فايدته'], ['why', 'ليه شكله كده']], stepsName = () => current?.def.stepsName || ['الأجزاء', 'جزء'];
function drawInfo() { const i = infoNow(); $('info').hidden = !i; if (i) $('info').replaceChildren(...infoRows().filter(([k]) => i[k]).flatMap(([k, t]) => [el('dt', '', t), el('dd', '', i[k])])); }
const actionsNow = () => (current && current.ctx.step >= 0 && current.def.actions?.(current.ctx)) || [];
function drawActions() { const l = actionsNow(); $('acts').hidden = !l.length; $('acts').replaceChildren(...l.map(a => { const b = el('button', 'lit', a.text); b.onclick = a.act; return b; })); }
function drawParts() { const { def, ctx } = current, on = def.steps.some(s => s.tag); $('parts').hidden = !on; $('parts').textContent = $('parth').textContent = 'كل ' + stepsName()[0]; $('dots').classList.toggle('many', def.steps.length > 10); if (on) $('partlist').replaceChildren(...marks(def).map(i => { const b = el('button', 'lit', def.steps[i].tag || String(i + 1)); if (i === markOf(def, ctx.step)) b.ariaCurrent = 'step'; b.onclick = () => { $('partsdlg').close(); goto(i); }; return b; })); }

/* ---------- take apart, put together ---------- */
// A model may say how it comes apart: apart: { name: [x,y,z] } in its own units, or an axis 'x' | 'y' | 'z'.
// apartAll: true also brings back the parts that the step hides, except those in apartSkip. Otherwise parts are pushed away from the centre until none of them overlap.
const isApart = () => !!current && (current.apart === 1 || (current.apart === 0 && ((!current.def.apartAll && !!current.def.steps[current.ctx.step]?.explode) || Object.values(current.ctx.parts).some(p => p.moved))));
function toggleApart() {
  if (!current) return; if (current.ctx.step < 0) goto(0, true); const open = !isApart(), parts = Object.values(current.ctx.parts); if (open) planApart(); current.apart = open ? 1 : -1;
  for (const p of parts) p.moved = false; selected = null; wave(); cue(open ? 'apart' : 'join');
}
function planApart() {
  const how = current.def.apart, hide = current.def.apartAll ? current.def.apartSkip || [] : current.def.steps[current.ctx.step]?.hide || [], all = new THREE.Box3(), off = {}, L = [];
  for (const p of Object.values(current.ctx.parts)) { if (p.object.userData.noSelect || hide.includes(p.name)) continue; const b = boxIn(p.object, p.pivot).translate(p.home), o = Array.isArray(how?.[p.name]) ? new V3(...how[p.name]) : new V3(); L.push({ n: p.name, b, o }); all.union(b); }
  const mid = all.getCenter(new V3()), size = all.getSize(new V3()), gap = Math.max(size.x, size.y, size.z) * 0.07, axes = typeof how === 'string' ? [how] : ['x', 'y', 'z'];
  if (!how || typeof how === 'string') {
    const c = q => q.c ??= q.b.getCenter(new V3()), h = q => q.h ??= q.b.getSize(new V3()).multiplyScalar(0.5);
    for (const q of L) for (const a of axes) q.o[a] = (c(q)[a] - mid[a]) * 0.4;
    for (let k = 0; k < 90; k++) { let hit = false;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const A = L[i], B = L[j]; let best = null, cost = Infinity, clear = false;
        for (const a of ['x', 'y', 'z']) { const reach = h(A)[a] + h(B)[a], d = c(B)[a] + B.o[a] - c(A)[a] - A.o[a], pen = reach + gap - Math.abs(d); if (pen <= gap * 0.05) { clear = true; break; } const w = pen * (0.4 + pen / (reach + gap)); if (axes.includes(a) && w < cost) { cost = w; best = [a, pen, d || c(B)[a] - c(A)[a] || 1]; } }
        if (clear || !best) continue; hit = true; const m = Math.sign(best[2]) * best[1] / 2; A.o[best[0]] -= m; B.o[best[0]] += m;
      } if (!hit) break; }
  }
  const out = new THREE.Box3(); for (const q of L) out.union(q.b.clone().translate(q.o)); const n = out.getCenter(new V3()), z = out.getSize(new V3()), fix = new V3(mid.x - n.x, all.min.y - out.min.y, mid.z - n.z);
  for (const q of L) off[q.n] = q.o.add(fix).toArray(); current.off = off; current.shrink = Math.min(1, 0.46 / (Math.max(z.x, z.y, z.z) * current.k));
}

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
    const b = el('a', 'item'), h = el('span', 'holo'), f = el('i', 'fig'), live = m.strip && m.strip === (m.version || 1); b.href = '#' + m.id;
    if (!live) f.classList.add('flat'); f.dataset.src = `./models/${m.id}/${live ? 'strip.webp' : 'thumb.jpg'}?v=${m.version || 1}`; h.append(f); lazy.observe(f);
    b.append(h, el('b', '', m.title), el('small', '', m.category + (m.timeline ? '، بتايملاين' : ''))); b.onclick = e => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) lift(f); }; $('list').append(b);
  }
  $('none').hidden = shown.length > 0; turned = '';
}
const lazy = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { lazy.unobserve(e.target); e.target.style.backgroundImage = `url("${e.target.dataset.src}")`; } }, { rootMargin: '200px' });
/* two pages, one address each: no hash is the library, #id is a model */
let homeScroll = 0, homeT = 0, fromHome = false, flying = null; history.scrollRestoration = 'manual';
function route() {
  const id = decodeURIComponent(location.hash.slice(1)), entry = library.find(m => m.id === id), was = atHome(), last = current?.entry.id;
  if (entry) {
    if (was) { homeScroll = scrollY; fromHome = !$('home').hidden; } document.body.classList.remove('home'); $('home').hidden = true; $('hud').hidden = false; orbit.enabled = true; seen = '';
    if (entry.id !== last) { shut(); $('dots').replaceChildren(); $('count').textContent = ''; $('tl').hidden = true; } scrollTo(0, 0); resize(); land(); $('title').focus({ preventScroll: true }); return entry.id === last ? null : loadModel(entry.id);
  }
  loadToken++; shut(); document.body.classList.add('home'); $('hud').hidden = true; $('home').hidden = false; orbit.enabled = false; document.title = 'مكتبة الهولوجرام'; seen = ''; turned = ''; homeT = 0; resize(); if (!renderer.xr.isPresenting) draw(); scrollTo(0, homeScroll);
  if (last) document.querySelector(`#list a[href="#${last}"]`)?.focus({ preventScroll: true });
}
function shut() { clearModel(); labels = []; cut = 0; nameTag.visible = timeRing.visible = false; }
addEventListener('hashchange', route);
const goHome = () => { if (fromHome) { fromHome = false; history.back(); } else location.hash = ''; };
$('back').onclick = goHome;
// The small hologram leaves its base and flies to the big emitter, where the real one is built.
function lift(f) { if (calm) return; const r = f.getBoundingClientRect(); flying = f.cloneNode(); flying.classList.add('fly'); flying.style.width = flying.style.height = r.width + 'px'; flying.r = r; document.body.append(flying); flying.style.transform = `translate(${r.left}px,${r.top}px)`; }
function land() {
  const f = flying; flying = null; if (!f) return; const a = f.r, b = $('focus').getBoundingClientRect(), k = Math.min(b.width, b.height) * 0.8 / a.width, x = b.left + b.width / 2 - a.width / 2, y = b.top + b.height * 0.5 - a.height / 2;
  f.animate([{ transform: f.style.transform, opacity: 1 }, { opacity: 0.9, offset: 0.6 }, { transform: `translate(${x}px,${y}px) scale(${k})`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished.finally(() => f.remove());
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !atHome() && !document.querySelector('dialog[open]')) goHome(); });
for (const [b, d] of [['srcbox', 'srcdlg'], ['helpbtn', 'helpdlg'], ['parts', 'partsdlg']]) { $(b).onclick = () => $(d).showModal(); $(d).onclick = e => { if (e.target === $(d) || 'close' in e.target.dataset) $(d).close(); }; }

/* ---------- page look: depth, viewing angle, glow ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, SLICES = 9, VIEWS = 24, ARC = 1.75;
function setTitle(id, t) {
  const h = $(id); h.replaceChildren(el('span', '', t)); for (let i = 1; i <= SLICES; i++) { const x = el('span', '', t); x.ariaHidden = 'true'; x.style.setProperty('--z', (-i * 0.066).toFixed(3) + 'em'); x.style.setProperty('--o', (0.62 * (1 - i / (SLICES + 1))).toFixed(2)); h.append(x); }
}
// Where the viewer stands, -1..1: pointer, phone tilt, or a slow sway when nothing moves.
const eye = { x: 0, y: 0, tx: 0, ty: 0, last: -9 }; let turned = '', tilt0 = null, clockP = 0;
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || mousePen) return; eye.tx = e.clientX / innerWidth * 2 - 1; eye.ty = e.clientY / innerHeight * 2 - 1; eye.last = clockP; });
const aim = new THREE.Raycaster(), ndc = new THREE.Vector2(), deck = new THREE.Plane();
function touchPlate(e) { if (renderer.xr.isPresenting) return; const b = view.getBoundingClientRect(), v = plateMat.uniforms.uHand.value[0]; ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); aim.setFromCamera(ndc, camera); deck.set(UP, -plateMat.uniforms.uC.value.y); if (ndc.y < -1 || !aim.ray.intersectPlane(deck, v)) v.y = 99; }
addEventListener('pointermove', touchPlate); addEventListener('pointerdown', touchPlate); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType !== 'mouse' && !renderer.xr.isPresenting) plateMat.uniforms.uHand.value[0].y = 99; });
addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt0 ??= [e.gamma, e.beta]; tilt0[0] += (e.gamma - tilt0[0]) * 0.004; tilt0[1] += (e.beta - tilt0[1]) * 0.004; const k = v => Math.max(-1, Math.min(1, v / 22)); eye.tx = k(e.gamma - tilt0[0]); eye.ty = k(e.beta - tilt0[1]); if (Math.abs(eye.tx) + Math.abs(eye.ty) > 0.08) eye.last = clockP; });
function look(dt) {
  clockP += dt; const idle = clockP - eye.last > 4, e = 1 - Math.exp(-dt * (idle ? 1.2 : 5)); eye.x += ((calm ? 0 : document.body.classList.contains('writing') ? 0 : idle ? Math.sin(clockP * 0.45) * 0.55 : eye.tx) - eye.x) * e; eye.y += ((calm || idle ? 0 : eye.ty) - eye.y) * e;
  const home = atHome(), az = home ? 0 : Math.max(-1, Math.min(1, (orbit.getAzimuthalAngle() - 0.159) * 0.7)), root = document.documentElement.style, x = Math.max(-1.4, Math.min(1.4, eye.x + az)); homeT += dt;
  if (home) beamMat.uniforms.uOn.value += (1.5 - beamMat.uniforms.uOn.value) * e;
  root.setProperty('--tx', x.toFixed(3)); root.setProperty('--ty', eye.y.toFixed(3)); root.setProperty('--rev', calm || failed ? 1 : Math.min(1, Math.max(0, home ? homeT / 0.9 : current ? cut / (current.height * 0.8) : 0)).toFixed(3));
  // Each small hologram holds 24 recorded views; the one shown is the one seen from where the viewer stands.
  const key = [eye.x.toFixed(2), scrollY | 0, innerWidth, shown.length, category].join(); if (key === turned) return; turned = key;
  const at = []; for (const f of document.querySelectorAll('.fig:not(.flat)')) { const r = f.getBoundingClientRect(); if (r.right > -50 && r.left < innerWidth + 50) at.push([f, (r.left + r.width / 2) / innerWidth - 0.5]); }
  for (const [f, p] of at) { const a = 0.22 + eye.x * 0.45 - p * 0.8, i = Math.round(Math.max(0, Math.min(1, a / ARC + 0.5)) * (VIEWS - 1)); if (f.v !== i) { f.v = i; f.style.backgroundPosition = `${(i % 6) * 20}% ${Math.floor(i / 6) * 100 / 3}%`; } }
}
const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), glow = { src: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), a: rt(), b: rt(), c: rt(), d: rt() };
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const QV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const blurMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } }, vertexShader: QV, depthTest: false, depthWrite: false, fragmentShader: `uniform sampler2D t; uniform vec2 d; uniform float k; varying vec2 u; vec3 s(vec2 p){ vec3 c=texture2D(t,p).rgb; return mix(c,c*smoothstep(.05,.55,max(c.r,max(c.g,c.b))),k); }
void main(){ gl_FragColor=vec4(s(u)*.227+(s(u+d*1.385)+s(u-d*1.385))*.316+(s(u+d*3.231)+s(u-d*3.231))*.07,1.); }` });
const glowMat = new THREE.ShaderMaterial({ uniforms: { t: { value: glow.b.texture }, w: { value: glow.d.texture } }, vertexShader: QV, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, fragmentShader: 'uniform sampler2D t,w; varying vec2 u; void main(){ vec3 c=texture2D(t,u).rgb*.2+texture2D(w,u).rgb*.24; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
const pass = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(quad, quadCam); };
const blur = (from, to, x, y, k) => { const u = blurMat.uniforms; u.t.value = from.texture; u.d.value.set(x / from.width, y / from.height); u.k.value = k; pass(blurMat, to); };
/** Draw the page view: the scene, then its glow. Never used in the headset. */
const spot = new V3(), UP = new V3(0, 1, 0);
let slow = 0, level = 0; // slower devices first lose sharpness, then the glow
function pace(dt) { slow += ((dt > 0.03 ? 1 : 0) - slow) * 0.02; if (slow > 0.6 && level < 2 && clockP > 4) { slow = 0; if (++level === 1) { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.2)); } } }
function swayed() { camera.position.sub(orbit.target).applyAxisAngle(UP, eye.x * 0.2).add(orbit.target); camera.position.y -= eye.y * 0.06; camera.lookAt(orbit.target); }
function draw() {
  spot.copy(camera.position); swayed();
  const k = renderer.getPixelRatio(), H = view.clientHeight, y = H - floorY; plateMat.uniforms.uFloor.value.set((y - 24) * k, (y + 60 + H * 0.05) * k); renderer.render(scene, camera); const info = { ...renderer.info.render }, w = Math.max(4, view.clientWidth >> 1), h = Math.max(4, view.clientHeight >> 1);
  if (level > 1) { camera.position.copy(spot); camera.lookAt(orbit.target); return info; }
  if (glow.src.width !== w || glow.src.height !== h) { glow.src.setSize(w, h); glow.a.setSize(w >> 1, h >> 1); glow.b.setSize(w >> 1, h >> 1); glow.c.setSize(w >> 3, h >> 3); glow.d.setSize(w >> 3, h >> 3); }
  plateMat.uniforms.uFloor.value.multiplyScalar(0.5 / k); renderer.setRenderTarget(glow.src); renderer.render(scene, camera); blur(glow.src, glow.a, 1, 0, 1); blur(glow.a, glow.b, 0, 1, 0); blur(glow.b, glow.c, 2, 0, 0); blur(glow.c, glow.d, 0, 1.4, 0); blur(glow.d, glow.c, 1.6, 0, 0); blur(glow.c, glow.d, 0, 1.6, 0);
  renderer.autoClear = false; pass(glowMat, null); renderer.autoClear = true; camera.position.copy(spot); camera.lookAt(orbit.target); return info;
}
/** Record the 24 views of the current model for its place in the library. Returns a WebP data URL. */
function strip(px = 256) {
  goto(0, true); for (let t = 0; t < 2.6; t += 1 / 30) update(1 / 30); const cv = document.createElement('canvas'); cv.width = px * 6; cv.height = px * 4; const g = cv.getContext('2d'), cam = new THREE.PerspectiveCamera(24, 1, 0.03, 60), box = boxIn(free, scene), c = box.getCenter(new V3()), z = box.getSize(new V3()), R = Math.max(z.y, Math.hypot(z.x, z.z) * 0.9) / 2, d = R / Math.sin(12 * Math.PI / 180) * 1.04;
  const bg = scene.background; scene.background = null; base.visible = overlay.visible = false; renderer.setSize(px, px, false);
  for (let i = 0; i < VIEWS; i++) { const a = (i / (VIEWS - 1) - 0.5) * ARC; cam.position.set(Math.sin(a) * d, d * 0.3, Math.cos(a) * d).add(c); cam.lookAt(c); renderer.render(scene, cam); g.drawImage(renderer.domElement, (i % 6) * px, Math.floor(i / 6) * px, px, px); }
  scene.background = bg; base.visible = overlay.visible = true; renderer.setSize(view.clientWidth, view.clientHeight); seen = ''; resize(); return cv.toDataURL('image/webp', 0.8);
}
function drawSources(entry) { $('src').replaceChildren(); const l = entry.sources || []; $('srcbox').hidden = !l.length; for (const x of l) { const li = el('li'), a = el('a', '', x.title); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; li.append(a, el('span', '', x.used)); $('src').append(li); } }

/* ---------- the angle and size a step asks for ---------- */
// view: { yaw, pitch, fit, at } : turn in radians; fit 1 brings the focused parts to the size of the whole model (at most maxZoom); at is a point in model units to centre on.
const aimBox = new THREE.Box3(), aimE = new THREE.Euler(0, 0, 0, 'XYZ'), aimP = new V3();
function facePart(s, dt) {
  const c = current, e = c.eye, v = c.apart === 1 || c.ctx.step < 0 ? null : s.view, ease = 1 - Math.exp(-dt * 3.2); let zoom = 1; aimP.copy(c.mid);
  if (v?.fit) {
    aimBox.makeEmpty(); for (const n of s.focus || []) { const p = c.ctx.parts[n]; if (p) aimBox.union(tmpBox.copy(p.local).translate(p.home).translate(tmpV(s.explode?.[n] || [0, 0, 0]))); }
    if (!aimBox.isEmpty()) { aimBox.getSize(tmp); zoom = Math.min(v.maxZoom || 1.7, v.fit * c.span / Math.max(tmp.x, tmp.y, tmp.z)); aimBox.getCenter(aimP); }
  } if (v?.at) aimP.set(...v.at); if (v?.zoom) zoom = v.zoom;
  e.yaw += ((v?.yaw || 0) - e.yaw) * ease; e.pitch += ((v?.pitch || 0) - e.pitch) * ease; e.zoom += (zoom - e.zoom) * ease; e.at.lerp(aimP, ease); c.small = (c.small ?? 1) + ((c.apart === 1 ? c.shrink : 1) - (c.small ?? 1)) * (1 - Math.exp(-dt * 6));
  const k = c.k * c.small * e.zoom; modelRoot.rotation.copy(aimE.set(e.pitch, e.yaw, 0)); modelRoot.scale.setScalar(k); modelRoot.position.copy(e.at).multiplyScalar(-k).applyEuler(aimE); modelRoot.position.y += 0.05 + c.tall * c.small / 2;
}

/* ---------- frame update ---------- */
const tmpBox = new THREE.Box3();
const tmp = new V3(), tmpQ = new Q(), IDQ = new Q(); let clock = 0;
function update(dt) {
  dt = Math.min(dt, 0.1); clock += dt; shared.uTime.value = clock; ringB.rotation.z = clock * 0.8; livePlate(dt);
  if (current) {
    const { def, ctx } = current; ctx.dt = dt; ctx.t += dt; ctx.stepT += dt; const on = ctx.step >= 0, s = def.steps[ctx.step] || {}, ease = 1 - Math.exp(-dt * 6);
    const rate = (current.height + 0.05) / (def.revealTime || 1.1);
    cut = on ? (cut < current.height + 0.03 ? Math.max(cut, 0) + rate * dt : 1000) : Math.max(0, Math.min(cut, current.height + 0.03) - rate * 1.4 * dt);
    if (!on && cut <= 0.0001) { cut = -1; free.position.set(0, 0, 0); free.quaternion.identity(); free.scale.setScalar(1); }
    if (def.timeline) {
      if (on && ctx.playing && current.apart < 1) seek(ctx.time + dt * (s.speed ?? 1)); ctx.progress = ctx.time / def.timeline.duration;
      timeRing.geometry.setDrawRange(0, 6 * Math.round(RING * ctx.progress)); if (document.activeElement !== $('time')) $('time').value = ctx.progress;
    } timeRing.visible = !!def.timeline && on;
    shared.uCut.value = cut; modelRoot.visible = cut > 0; beamMat.uniforms.uOn.value += ((on ? 1 : 0.35) - beamMat.uniforms.uOn.value) * ease; nameTag.visible = !on && cut < 0;
    if ((on || cut > 0) && current.apart < 1) def.tick?.(ctx);
    facePart(s, dt);
    const focus = s.focus || [];
    for (const p of Object.values(ctx.parts)) {
      const f = focus.includes(p.name) ? 1 : 0, u = p.mats.own; u.uFocus.value += (f - u.uFocus.value) * ease; u.uFade.value += ((focus.length && !f ? 1 : 0) - u.uFade.value) * ease;
      u.uGlass.value += ((s.glass ? 1 : 0) - u.uGlass.value) * ease; u.uSel.value += ((p === selected ? 1 : 0) - u.uSel.value) * ease; const solid = u.uFocus.value > 0.5 && !s.glass; p.mats.mesh.depthWrite = solid; for (const m of p.meshes) m.renderOrder = solid ? 1 : 2;
      p.pivot.visible = (current.apart === 1 && def.apartAll || !(s.hide || []).includes(p.name)) && !(current.apart === 1 && (p.object.userData.noSelect || def.apartSkip?.includes(p.name)));
      if (!p.held && !p.moved) { const e = current.apart === 1 ? current.off[p.name] : current.apart ? null : s.explode?.[p.name]; tmp.copy(p.home); if (e) tmp.add(tmpV(e)); p.pivot.position.lerp(tmp, ease); p.pivot.quaternion.slerp(IDQ, ease); p.pivot.scale.lerp(one, ease); }
    }
  }
  updateHands(dt); updateBoard(dt); updateScript(); updateFrame(); runSurfaces(); document.body.classList.toggle('writing', !renderer.xr.isPresenting && !!surfaceNow()); stage.updateMatrixWorld(true); shared.uStageInv.value.copy(free.matrixWorld).invert();
  for (const { d, sp } of labels) {
    const p = current.ctx.parts[d.part]; sp.setText(typeof d.text === 'function' ? d.text(current.ctx) : d.text); sp.visible = cut > current.height;
    if (p) { p.local.getCenter(sp.position); sp.position.y = p.local.max.y; p.pivot.localToWorld(sp.position); stage.worldToLocal(sp.position); sp.position.y += 0.03; } else { stage.worldToLocal(free.localToWorld(sp.position.set(0, current.height, 0))); sp.position.y += 0.05; }
    if (d.at) sp.position.add(tmpV(d.at));
  }
}
const tv = new V3(); const tmpV = a => tv.set(a[0], a[1], a[2]);

/* ---------- surfaces to write on ---------- */
// ctx.surface({ on, w, h, active, stroke }): the XY plane of the object `on`, w by h around its origin, front towards +Z.
// stroke(x, y, phase) gets points in the object's own units; phase is 'start', 'move' or 'end'. A bare fingertip writes by touching it;
// a controller writes with the trigger from any distance, and so does a pinch pointed at it. On the page, the mouse or a finger writes.
let surfaces = []; const sP = new V3(), sD = new V3(), sI = new M4(), sS = new V3();
const surfaceNow = () => current && current.ctx.step >= 0 && cut > current.height && current.apart < 1 ? surfaces.find(s => s.active()) : null;
function onSurface(s, p) { s.on.updateWorldMatrix(true, false); sI.copy(s.on.matrixWorld).invert(); const k = s.on.getWorldScale(sS).x, q = p.clone().applyMatrix4(sI); return { x: q.x, y: q.y, z: q.z * k, in: Math.abs(q.x) <= s.w / 2 && Math.abs(q.y) <= s.h / 2 }; }
function rayOnSurface(s, o, d) { s.on.updateWorldMatrix(true, false); sI.copy(s.on.matrixWorld).invert(); const a = o.clone().applyMatrix4(sI), b = d.clone().transformDirection(sI); if (Math.abs(b.z) < 0.02) return null; const t = -a.z / b.z; if (t <= 0) return null; a.addScaledVector(b, t); return { x: a.x, y: a.y, z: 0, in: Math.abs(a.x) <= s.w / 2 && Math.abs(a.y) <= s.h / 2 }; }
const handRay = h => { h.ctrl.updateWorldMatrix(true, false); return [sP.setFromMatrixPosition(h.ctrl.matrixWorld), sD.set(0, 0, -1).transformDirection(h.ctrl.matrixWorld)]; };
/** True when this press starts writing, so that it does not also move the model or change the step. */
function penBegin(h) {
  const s = surfaceNow(); if (!s) return false; const n = onSurface(s, h.p0); if (h.isHand && n.in && Math.abs(n.z) < 0.09) { h.mode = 'used'; return true; }
  const q = rayOnSurface(s, ...handRay(h)); if (!q?.in) return false; h.mode = 'pen'; h.pen = s; s.stroke(q.x, q.y, 'start'); return true;
}
function runSurfaces() {
  const s = surfaceNow(); for (const h of inputs) {
    if (h.pen && (h.pen !== s || !h.down || h.mode !== 'pen')) { h.pen.stroke(0, 0, 'end'); h.pen = null; }
    if (h.pen) { const q = rayOnSurface(h.pen, ...handRay(h)); if (q?.in) h.pen.stroke(q.x, q.y, 'move'); continue; }
    const j = s && h.side && h.isHand && h.hand.joints['index-finger-tip']; if (!j || h.down) { if (h.touch) { h.touch.stroke(0, 0, 'end'); h.touch = null; } continue; }
    const q = onSurface(s, j.getWorldPosition(sP)), r = 0.006; // the joint sits inside the fingertip
    if (h.touch && (!q.in || q.z > 0.02 + r || q.z < -0.05)) { h.touch.stroke(0, 0, 'end'); h.touch = null; } else if (!h.touch && q.in && q.z < 0.004 + r && q.z > -0.03) { h.touch = s; h.poked = clock; s.stroke(q.x, q.y, 'start'); } else if (h.touch) { h.poked = clock; s.stroke(q.x, q.y, 'move'); }
  }
}
let mousePen = null;
function pageRay(e) { const b = view.getBoundingClientRect(), keep = camera.position.clone(); swayed(); camera.updateMatrixWorld(); aim.setFromCamera(ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera); camera.position.copy(keep); camera.lookAt(orbit.target); camera.updateMatrixWorld(); return [aim.ray.origin, aim.ray.direction]; }
view.addEventListener('pointerdown', e => { const s = !renderer.xr.isPresenting && surfaceNow(); if (!s) return; const q = rayOnSurface(s, ...pageRay(e)); if (!q?.in) return; e.stopPropagation(); e.preventDefault(); mousePen = { s, id: e.pointerId }; s.stroke(q.x, q.y, 'start'); }, true);
addEventListener('pointermove', e => { if (!mousePen || mousePen.id !== e.pointerId) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const q = rayOnSurface(mousePen.s, ...pageRay(c)); if (q?.in) mousePen.s.stroke(q.x, q.y, 'move'); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (mousePen?.id === e.pointerId) { mousePen.s.stroke(0, 0, 'end'); mousePen = null; } });

/* ---------- hands and controllers ---------- */
const occMat = new THREE.MeshBasicMaterial({ colorWrite: false }); const occGeo = new THREE.SphereGeometry(1, 10, 8);
const inputs = [0, 1].map(i => {
  const h = { i, ctrl: renderer.xr.getController(i), grip: renderer.xr.getControllerGrip(i), hand: renderer.xr.getHand(i), side: null, isHand: false, down: false };
  h.occ = new THREE.InstancedMesh(occGeo, occMat, 80); h.occ.frustumCulled = false; h.occ.renderOrder = -5; h.occ.count = 0; scene.add(h.ctrl, h.grip, h.hand, h.occ);
  h.ctrl.addEventListener('connected', e => { h.side = e.data.handedness; h.isHand = !!e.data.hand; });
  h.ctrl.addEventListener('disconnected', () => { release(h, true); h.side = null; h.occ.count = 0; });
  h.ctrl.addEventListener('selectstart', () => press(h)); h.ctrl.addEventListener('selectend', () => release(h, false)); return h;
});
/* A skin of light over the user's real hands (MIT hand mesh from the WebXR Input Profiles project), driven by the headset's 25 joints. */
// It also hides what is behind the hand, more exactly than the spheres, which stay as the fallback until the mesh is loaded.
const TIPS = ['thumb-tip', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip']; let glove = true; try { glove = localStorage.getItem('glove') !== '0'; } catch {}
const SKIN_V = `
#include <common>
#include <skinning_pars_vertex>
uniform vec3 uTips[5]; varying vec3 vN,vV; varying float vA,vTip,vPinch;
void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vA=position.y; vTip=0.; for(int i=0;i<5;i++){ vec3 d=position-uTips[i]; float g=exp(-dot(d,d)/.00013); vTip=max(vTip,g); if(i==0) vPinch=g; if(i==1) vPinch=max(vPinch,g); }
 vec4 mv=modelViewMatrix*vec4(transformed,1.); vV=-mv.xyz; vN=normalMatrix*objectNormal; gl_Position=projectionMatrix*mv; }`;
const SKIN_F = `
uniform float uTime,uOn,uPinch; uniform vec3 uBlue,uEdge,uFocusC; varying vec3 vN,vV; varying float vA,vTip,vPinch;
void main(){
 float nv=abs(dot(normalize(vN),normalize(vV))), rim=pow(1.-nv,1.7), lines=smoothstep(.25,.75,.5+.5*sin(vA*2600.)), wrist=smoothstep(.074,.03,vA);
 float run=exp(-pow((fract(uTime*.42)*.34-.16+vA)/.012,2.)); // a pulse that runs from the wrist to the fingertips
 vec3 c=mix(uBlue*(.55+.5*nv),uEdge,clamp(rim*1.15+.16*lines+vTip*.55+run*.4,0.,1.)); float a=.36+.12*lines+.6*rim+vTip*.4+run*.22;
 float p=vPinch*uPinch; c=mix(c,uFocusC*1.15,p*.85); a+=p*.5;
 gl_FragColor=vec4(c,min(a,.96)*wrist*uOn);
 #include <colorspace_fragment>
}`;
const gloves = {};
for (const side of ['left', 'right']) new GLTFLoader().loadAsync(new URL(`./hand-${side}.glb`, location.href).href).then(({ scene: g }) => {
  let mesh; g.traverse(o => { if (o.isSkinnedMesh) mesh = o; }); g.updateMatrixWorld(true); mesh.frustumCulled = false; const bones = {}; for (const b of mesh.skeleton.bones) bones[b.name] = b;
  // three strips characters such as dots from names; the 25 joint names have none, so they match the headset's
  const inv = mesh.matrixWorld.clone().invert(), tips = TIPS.map(n => bones[n].getWorldPosition(new V3()).applyMatrix4(inv));
  const own = { uTips: { value: tips }, uOn: { value: 0 }, uPinch: { value: 0 } }, mat = new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uBlue: shared.uBlue, uEdge: shared.uEdge, uFocusC: shared.uFocusC, ...own }, vertexShader: SKIN_V, fragmentShader: SKIN_F, transparent: true, depthWrite: false });
  const hide = new THREE.SkinnedMesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 })); hide.bind(mesh.skeleton, mesh.bindMatrix); hide.frustumCulled = false; hide.renderOrder = -5; mesh.parent.add(hide); hide.position.copy(mesh.position); hide.quaternion.copy(mesh.quaternion); hide.scale.copy(mesh.scale);
  mesh.material = mat; mesh.renderOrder = 5; g.visible = false; gloves[side] = { g, mesh, bones, own };
}).catch(e => console.warn('hand mesh not loaded: ' + e));
const pa = new V3(), pb = new V3();
/** Put the skin on the tracked hand. Returns false while there is no mesh for it. */
function wearGlove(h, dt) {
  const w = h.isHand && gloves[h.side]; if (h.worn && h.worn !== w) h.worn.g.visible = false; h.worn = w || null; if (!w) return false; const j = h.hand.joints; if (w.g.parent !== h.hand) h.hand.add(w.g);
  let seen = 0; for (const n in w.bones) { const q = j[n]; if (!q || q.visible === false) continue; w.bones[n].position.copy(q.position); w.bones[n].quaternion.copy(q.quaternion); seen++; } w.g.visible = seen > 20; if (seen <= 20) return true;
  const e = 1 - Math.exp(-dt * 10); w.own.uOn.value += ((glove ? 1 : 0) - w.own.uOn.value) * e; w.mesh.visible = w.own.uOn.value > 0.01; pa.copy(j['thumb-tip'].position); pb.copy(j['index-finger-tip'].position); const near = Math.min(1, Math.max(0, 1 - (pa.distanceTo(pb) - 0.018) / 0.035)); w.own.uPinch.value += (near - w.own.uPinch.value) * Math.min(1, e * 2); return true;
}
function setGlove(on) { glove = on; try { localStorage.setItem('glove', on ? '1' : '0'); } catch {} }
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
  if (clock - (h.poked ?? -9) < 0.6) { h.mode = 'used'; return; }
  const u = uiAt(h, h.p0), lit = clock - (h.litT ?? -9) < 0.3 ? h.lit : null; // closing the fingers shifts the hand a little: press what was lit just before
  if ((u || lit) && (u?.near || lit && h.litNear || !(h.at || h.p0.distanceTo(stage.position) < 0.12))) {
    if (lit || u?.b) { h.mode = 'ui'; h.btn = lit || u.b; } else { h.mode = 'panel'; } board.updateWorldMatrix(true, false); h.rel = m.invert().multiply(board.matrixWorld); return;
  }
  if (!h.at && onScript(h.p0)) { h.mode = 'script'; script.o0 = off.clone(); return; }
  if (penBegin(h)) return;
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
  if (h.mode === 'ui') { if (!lost && h.travel < 0.05) fire(h.btn); return; }
  if (h.mode === 'move') { if (tap) { selected = selected && distTo(selected, h.p0) <= 0.04 ? null : h.at; cue(selected ? 'pick' : 'drop'); } return; }
  if (h.mode === 'script' && !tap) { setCam('off', off.toArray().map(x => +x.toFixed(3))); return; }
  if (h.mode !== 'air' && h.mode !== 'script' || !tap || clock - lastStep < 0.7) return;
  lastStep = clock; const idle = !current || current.ctx.step < 0;
  if (h.side === 'left') { idle ? cycleModel() : prev(); return; }
  if (!idle && current.def.timeline && !current.ctx.playing) { current.ctx.playing = true; cue('press'); return; } next();
}
const hp = new V3(), hq = new Q(), one = new V3(1, 1, 1), hm = new M4(), im = new M4(), ja = new V3(), jb = new V3();
const CHAINS = ['thumb-metacarpal,thumb-phalanx-proximal,thumb-phalanx-distal,thumb-tip'].concat(['index', 'middle', 'ring', 'pinky'].map(f => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(s => `${f}-finger-${s}`).join(','))).map(s => ('wrist,' + s).split(','));
function updateHands(dt) {
  for (const h of inputs) {
    if (renderer.xr.isPresenting && wearGlove(h, dt)) h.occ.count = 0;
    else if (h.isHand && renderer.xr.isPresenting) {
      let n = 0; const j = h.hand.joints;
      if (h.hand.visible !== false) for (const c of CHAINS) for (let k = 1; k < c.length; k++) {
        const a = j[c[k - 1]], b = j[c[k]]; if (!a || !b || !b.visible) continue; const r = (b.jointRadius || 0.008) * 1.05, r0 = Math.min((a.jointRadius || 0.008) * 1.05, r * 1.6);
        for (let q = 1; q <= 3 && n < 80; q++) { const f = q / 3; ja.copy(a.position).lerp(jb.copy(b.position), f); const R = r0 + (r - r0) * f; h.occ.setMatrixAt(n++, im.makeScale(R, R, R).setPosition(ja)); }
      } h.occ.count = n; h.occ.instanceMatrix.needsUpdate = true;
    } else h.occ.count = 0;
    if (!h.down) continue; if (h.wait) { if (--h.wait === 0) begin(h); continue; } handPose(h, hp, hq); h.travel = Math.max(h.travel, hp.distanceTo(h.p0));
    // left pinch in the air held still for a second: show or hide the panel, wherever it is
    if (h.mode === 'air' && h.side === 'left' && h.travel < 0.025 && clock - h.t0 > 0.9) { h.mode = 'used'; showBoard(hidden); }
    if (h.mode === 'air' && h.side === 'left' && Math.abs(hp.y - h.p0.y) > 0.05) h.mode = 'dim';
    if (h.mode === 'dim') dimMat.opacity = Math.min(0.85, Math.max(0, h.dim0 + (h.p0.y - hp.y) * 2.5));
    if (h.mode === 'ui' && h.btn === knob.buttons[0] && h.travel > 0.03) h.mode = 'panel'; // the knob is also a handle
    if (h.mode === 'panel' && h.travel > 0.012) setWorld(board, hm.compose(hp, hq, one).multiply(h.rel));
    if (h.mode === 'script' && h.travel > 0.02) dragScript(hp.clone().sub(h.p0));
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

/* ---------- the control panel, in the headset only ---------- */
// Drawn once per change on a canvas; hover and pointer dots are separate meshes, so pointing costs nothing.
const PX = 900, PM = 0.32 / PX, board = new THREE.Group(); board.visible = false; board.rotation.order = 'YXZ'; stage.add(board);
// A sheet is three layers of light: a faint field, a blue echo of the drawing behind it for depth, and the drawing itself.
const SHEET_V = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const INK_F = `uniform sampler2D map; uniform float uTime,uShow,opacity,uEcho; uniform vec3 uBlue; varying vec2 u;
void main(){ vec4 t=texture2D(map,u); float cut=uShow*1.06; if(u.y>cut) discard; float line=.86+.14*sin(u.y*900.-uTime*3.), band=smoothstep(.05,0.,cut-u.y)*step(uShow,.995);
 vec3 c=mix(t.rgb,uBlue*1.25,uEcho); gl_FragColor=vec4(c+band*.4,t.a*opacity*mix(line,.5,uEcho));
 #include <colorspace_fragment>
}`;
const FIELD_F = `uniform float uTime,uShow,uFoot,uRatio; uniform vec3 uBlue,uEdge; varying vec2 u;
void main(){ float y=(u.y-uFoot)/(1.-uFoot), cut=uShow*1.06; if(y>cut) discard; float x=abs(u.x-.5)*2.;
 float half_=y<0.?mix(.1,.97,smoothstep(0.,1.,u.y/uFoot)):.985; float side=smoothstep(half_,half_-.05,x); if(side<=0.) discard;
 float lines=.5+.5*sin(u.y*uRatio*620.-uTime*2.2), sweep=exp(-pow((fract(uTime*.11)*1.5-.25-y)/.07,2.));
 vec2 d=vec2((u.x-.5),max(u.y*uRatio+.02,.001)); float ray=.5+.5*sin(atan(d.x,d.y)*46.+sin(uTime*.3)*1.5); // rays from the round light below
 float edge=smoothstep(.05,0.,half_-x)*step(0.,y), foot=y<0.?1.:exp(-y*9.), band=smoothstep(.04,0.,cut-y)*step(uShow,.995);
 vec3 c=mix(vec3(.006,.05,.12),uBlue,clamp(.1+.16*lines+.16*ray*(1.-.6*y)+.3*sweep+.5*foot,0.,1.)); c=mix(c,uEdge,clamp(edge*.55+band,0.,1.));
 float a=(y<0.?.26*u.y/uFoot:mix(.46,.26,y))*(.86+.14*lines)+edge*.3+band*.5+sweep*.05; gl_FragColor=vec4(c,a*side*smoothstep(1.,.985,y));
 #include <colorspace_fragment>
}`;
const showing = { value: 0 }, FOOT = 0.05;
function sheet(W, H, field) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const ink = echo => new THREE.ShaderMaterial({ uniforms: { map: { value: t }, uTime: shared.uTime, uBlue: shared.uBlue, uShow: field ? showing : { value: 1 }, opacity: { value: 1 }, uEcho: { value: echo } }, vertexShader: SHEET_V, fragmentShader: INK_F, transparent: true, depthWrite: false });
  const w = W * PM, h = H * PM, geo = new THREE.PlaneGeometry(w, h), m = new THREE.Mesh(geo, ink(0)), e = new THREE.Mesh(geo, ink(1)); e.material.uniforms.opacity = { value: 0.42 }; e.position.z = -0.006; e.renderOrder = 6.8; m.renderOrder = 7; m.add(e); const mats = [m.material, e.material], geos = [geo];
  if (field) { const fg = new THREE.PlaneGeometry(w * 1.05, h + FOOT), fm = new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uShow: showing, uBlue: shared.uBlue, uEdge: shared.uEdge, uFoot: { value: FOOT / (h + FOOT) }, uRatio: { value: (h + FOOT) / (w * 1.05) } }, vertexShader: SHEET_V, fragmentShader: FIELD_F, transparent: true, depthWrite: false }), b = new THREE.Mesh(fg, fm); b.position.set(0, -FOOT / 2, -0.014); b.renderOrder = 6.5; m.add(b); mats.push(fm); geos.push(fg); }
  board.add(m); return { m, cv, g: cv.getContext('2d'), W, H, buttons: [], set opacity(v) { m.material.uniforms.opacity.value = v; e.material.uniforms.opacity.value = v * 0.42; }, get opacity() { return m.material.uniforms.opacity.value; }, redraw() { t.needsUpdate = true; }, free() { m.removeFromParent(); t.dispose(); for (const x of [...mats, ...geos]) x.dispose(); } };
}
/* What only the user sees. The headset records one eye (the left one unless its camera settings say otherwise), and every frame is drawn
   once per eye. three.js gives the left eye layer 1 and the right eye layer 2, so a mesh on the layer of the other eye never reaches the video. */
const cam = { script: true, follow: true, board: true, left: true, frame: 'tall', tall: [35, 35, 20], wide: [20, 20, 35] }; try { Object.assign(cam, JSON.parse(localStorage.getItem('cam') || '{}')); } catch {}
function setCam(k, on) { cam[k] = on; try { localStorage.setItem('cam', JSON.stringify(cam)); } catch {} }
/** With the eyes, then below the model, then off. */
function nextScript() { if (!cam.script) { setCam('script', true); setCam('follow', true); } else if (cam.follow) setCam('follow', false); else setCam('script', false); }
const SW = 1400, SH = 500, SX = 0.46 / SW, off = new THREE.Vector3(...(cam.off || [0, -0.075, 0.2])), dirU = new THREE.Vector3(), toS = new THREE.Vector3(), unseen = () => cam.left ? 2 : 1,
  AWAY = 0.7, eyeOff = new THREE.Vector2(...(cam.eyeOff || [0, -0.145])), gaze = new THREE.Quaternion(); // with the eyes: metres right and up of the middle of the view, AWAY from the eye
const script = (() => { const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SW * SX, SH * SX), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = 20; m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t, g: cv.getContext('2d'), key: '' }; })();
// A step's full narration is `read`; without it the short `say` is shown.
function updateScript() {
  const m = script.m, d = current?.def, i = current?.ctx.step ?? -1, st = d?.steps[Math.max(0, i)], text = st?.read || st?.say; m.visible = cam.script && !(tune && frame.ruler.visible) && renderer.xr.isPresenting && !!text; if (!m.visible) { script.key = ''; return; }
  const key = current.entry.id + i + cam.follow, g = script.g; if (key !== script.key) {
    script.key = key; let size = 62, l; do { size -= 2; pen(g, size, '#fff', 500); l = wrap(g, text, SW - 100); } while (l.length * size * 1.5 > SH - 90 && size > 34);
    const lh = size * 1.5, H = l.length * lh + 86; g.clearRect(0, 0, SW, SH); g.fillStyle = `rgba(2,14,30,${cam.follow ? .62 : .88})`; g.beginPath(); g.roundRect(0, 0, SW, H, 36); g.fill();
    pen(g, size, '#fff', 500); g.textAlign = 'right'; l.forEach((x, k) => g.fillText(x, SW - 50, 28 + (k + 0.5) * lh)); pen(g, 30, C.edge, 500); g.textAlign = 'left'; g.fillText(i < 0 ? 'اقرص باليمين عشان تبدأ' : `${i + 1} من ${d.steps.length}`, 50, H - 32); script.t.needsUpdate = true;
  }
  m.layers.set(unseen());
  // with the eyes: fixed in the view of the eye that is not recorded, so that looking down at the text cannot tilt the picture
  if (cam.follow) { const x = renderer.xr.getCamera(), e = x.cameras?.[unseen() - 1] || x; gaze.copy(e.quaternion); m.scale.setScalar(AWAY); m.quaternion.copy(gaze); m.position.set(eyeOff.x, eyeOff.y, -AWAY).applyQuaternion(gaze).add(e.position); return; }
  m.scale.setScalar(1);
  // below the model, between it and the user, wherever the user stands; off = sideways, up, towards the user
  stage.getWorldPosition(toS); dirU.copy(eyeAt).sub(toS).setY(0); if (dirU.lengthSq() < 1e-4) dirU.set(0, 0, 1); dirU.normalize(); m.position.set(toS.x + dirU.z * off.x + dirU.x * off.z, toS.y + off.y, toS.z - dirU.x * off.x + dirU.z * off.z); m.lookAt(eyeAt);
}
/** Is a hand touching the script? Only from close by, so that pinches in the air still change the step. */
function onScript(p) { if (!script.m.visible || cam.follow) return false; script.m.updateWorldMatrix(true, false); const q = script.m.worldToLocal(p.clone()); return Math.abs(q.z) < 0.045 && Math.abs(q.x) < SW * SX / 2 && Math.abs(q.y) < SH * SX / 2; }
function dragScript(d) {
  off.set(d.x * dirU.z - d.z * dirU.x, d.y, d.x * dirU.x + d.z * dirU.z).add(script.o0);
}
/* The edges of the recording, in degrees from the middle of the view: up, down, sideways. The headset publishes no such numbers, so the
   first ones are a careful guess and the user sets the real ones: a ruler that is recorded once shows where the video was cut.
   The frame belongs to the recorded eye and is drawn, at the model's distance, only for the other one. */
let tune = false; const TAN = d => Math.tan(d * Math.PI / 180), edges = () => cam[cam.frame || 'tall'], frameAt = new THREE.Vector3(), corner = new THREE.Vector3(), inv = new THREE.Matrix4();
const frame = (() => {
  const g = new THREE.Group(), line = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false }), geo = new THREE.PlaneGeometry(1, 1);
  const bars = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(geo, line); m.renderOrder = 21; m.frustumCulled = false; g.add(m); return m; });
  const cv = document.createElement('canvas'), N = 2048, W = 2 * TAN(56), px = d => N / 2 * (1 + TAN(d) / TAN(56)); cv.width = cv.height = N; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); ruler.renderOrder = 19; ruler.frustumCulled = false; g.add(ruler); g.visible = false; g.frustumCulled = false; scene.add(g);
  return { g, line, bars, ruler, key: '', out: false, draw() {
    const c = cv.getContext('2d'); c.clearRect(0, 0, N, N); c.textAlign = 'center';
    for (let d = 10; d <= 55; d += 2.5) { const big = d % 5 === 0, col = d % 10 ? '#ef9f27' : '#ffffff', a = px(d), b = N - a, L = big ? 150 : 70; c.strokeStyle = c.fillStyle = col; c.lineWidth = big ? 5 : 3; c.beginPath();
      for (const y of [a, b]) { c.moveTo(N / 2 - L, y); c.lineTo(N / 2 + L, y); } for (const x of [a, b]) { c.moveTo(x, N / 2 - L); c.lineTo(x, N / 2 + L); } c.stroke();
      if (big) { pen(c, 44, col, 700); c.textAlign = 'center'; for (const y of [a, b]) for (const x of [-190, 190]) c.fillText(String(d), N / 2 + x, y); for (const x of [a, b]) for (const y of [-190, 190]) c.fillText(String(d), x, N / 2 + y); } }
    pen(c, 44, '#fff', 600); c.textAlign = 'center'; ['سجّل 5 ثواني', 'وشوف آخر رقم', 'باين في الفيديو'].forEach((x, i) => c.fillText(x, N / 2, N / 2 - 60 + i * 60)); t.needsUpdate = true;
  } };
})();
function updateFrame() {
  const f = frame, g = f.g; g.visible = renderer.xr.isPresenting && !!(cam.frame || tune); if (!g.visible) return;
  const x = renderer.xr.getCamera(), e = x.cameras?.[cam.left ? 0 : 1] || x, [up, down, side] = edges().map(TAN), key = [up, down, side, tune, cam.left].join();
  frameAt.set(0, current ? current.height / 2 : 0.15, 0); free.localToWorld(frameAt); inv.compose(e.position, e.quaternion, one1).invert(); corner.copy(frameAt).applyMatrix4(inv);
  g.position.copy(e.position); g.quaternion.copy(e.quaternion); g.scale.setScalar(Math.max(0.35, Math.min(1.5, -corner.z)));
  if (key !== f.key) {
    if (tune && !f.drawn) { f.drawn = true; f.draw(); } f.key = key; f.ruler.visible = tune; f.ruler.position.z = -1; f.ruler.layers.set(0);
    const w = side * 2, h = up + down, my = (up - down) / 2, k = Math.min(w, h) * 0.13, T = 0.006, t = 0.002, put = (m, X, Y, a, b) => { m.position.set(X, Y, -1); m.scale.set(a, b, 1); m.layers.set(tune ? 0 : unseen()); };
    [[0, up, w, t], [0, -down, w, t], [side, my, t, h], [-side, my, t, h]].forEach((a, i) => put(f.bars[i], ...a)); let i = 4;
    for (const X of [-side, side]) for (const Y of [up, -down]) { put(f.bars[i++], X - Math.sign(X) * k / 2, Y, k, T); put(f.bars[i++], X, Y - Math.sign(Y) * k / 2, T, k); }
  }
  // the ruler makes way for the panel that sets it, and the text shows there again
  if (tune) { board.getWorldPosition(corner).applyMatrix4(inv); f.ruler.visible = !(board.visible && corner.z < 0 && Math.hypot(corner.x, corner.y) < 0.6 * -corner.z); }
  // red when the hologram itself reaches outside
  if ((f.n = (f.n || 0) + 1) % 8) return; let out = false; if (current && current.ctx.step >= 0 && !tune) for (const p of Object.values(current.ctx.parts)) {
    if (out) break; if (!p.pivot.visible || p.object.userData.ignoreSize || p.local.isEmpty()) continue; p.pivot.updateWorldMatrix(true, false);
    for (let i = 0; i < 8 && !out; i++) { corner.set(i & 1 ? p.local.max.x : p.local.min.x, i & 2 ? p.local.max.y : p.local.min.y, i & 4 ? p.local.max.z : p.local.min.z).applyMatrix4(p.pivot.matrixWorld).applyMatrix4(inv); const z = -corner.z; out = z < 0.05 || Math.abs(corner.x) > side * z || corner.y > up * z || corner.y < -down * z; }
  }
  if (out !== f.out) { f.out = out; f.line.color.set(out ? '#ff5a4f' : '#ffffff'); }
}
const one1 = new THREE.Vector3(1, 1, 1);
function nextFrame() { setCam('frame', cam.frame === 'tall' ? 'wide' : cam.frame === 'wide' ? false : 'tall'); if (!cam.frame) tune = false; }
function liftText(d) { eyeOff.y = Math.max(-0.3, Math.min(0.25, eyeOff.y + d)); setCam('eyeOff', eyeOff.toArray().map(x => +x.toFixed(3))); }
function setEdge(i, d) { const a = [...edges()]; a[i] = Math.max(10, Math.min(55, a[i] + d)); setCam(cam.frame, a); }
let main = null, mainKey = '', hidden = false,  lastUI = -1; const knob = sheet(170, 170);
const lightAt = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C.edge, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); lightAt.renderOrder = 8; lightAt.visible = false; board.add(lightAt);
const pen = (g, size, color, weight = 500) => { g.font = `${weight} ${size}px Alexandria,system-ui,Tahoma,sans-serif`; g.fillStyle = color; g.direction = 'rtl'; g.textBaseline = 'middle'; };
// Only light is drawn; each letter carries a soft dark halo so that it stays readable in a bright room.
function backing(q) { const g = q.g; g.clearRect(0, 0, q.W, q.H); g.shadowColor = 'rgba(0,10,26,.95)'; g.shadowBlur = 12; }
function litButton(q, x, y, w, h, text, act, rgb = '55,138,221') {
  const g = q.g, l = g.createLinearGradient(0, y + h, 0, y); l.addColorStop(0, `rgba(${rgb},.62)`); l.addColorStop(0.55, `rgba(${rgb},.2)`); l.addColorStop(1, `rgba(${rgb},.03)`); g.fillStyle = l; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 14, y + h); g.lineTo(x + 14, y + h); g.fill();
  g.fillStyle = `rgb(${rgb})`; g.fillRect(x + 14, y + h - 5, w - 28, 5); let z = 41; do pen(g, --z, '#fff', 600); while (g.measureText(text).width > w - 44 && z > 26); g.textAlign = 'center'; g.fillText(text, x + w / 2, y + h / 2); q.buttons.push({ x, y, w, h, act });
}
function wrap(g, text, max) { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + w : w; if (g.measureText(t).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; }
const FOOTER = 118 + 20 + 94 + 16 + 94 + 16 + 94 + 40, extra = () => (current.def.actions ? 114 : 0) + 110 + (tune ? 440 : 0);
function footer(q, y, open) {
  const w = PX / 2 - 50, L = 40, Rr = PX / 2 + 10, more = actionsNow(); more.forEach((a, i) => { const k = (PX - 80 - 20 * (more.length - 1)) / more.length; litButton(q, PX - 40 - k - i * (k + 20), y, k, 98, a.text, a.act, '181,212,244'); }); y += current.def.actions ? 114 : 0; litButton(q, L, y, PX - 80, 118, open ? 'جمّع الموديل' : 'فك الموديل', toggleApart, '239,159,39'); y += 138;
  litButton(q, Rr, y, w, 94, bedOn ? 'اقفل صوت الخلفية' : 'شغّل صوت الخلفية', () => setBed(!bedOn)); litButton(q, L, y, w, 94, glove ? 'إيدي عادية' : 'إيدي هولوجرام', () => setGlove(!glove)); y += 110;
  litButton(q, Rr, y, w, 94, 'رجوع للموقع', leave); litButton(q, L, y, w, 94, 'إخفاء اللوحة', () => showBoard(false)); y += 110;
  const k = (PX - 120) / 3; litButton(q, PX - 40 - k, y, k, 94, !cam.script ? 'السكريبت: مقفول' : cam.follow ? 'السكريبت: مع نظرك' : 'السكريبت: تحت الموديل', nextScript); litButton(q, 60 + k, y, k, 94, cam.board ? 'اللوحة: بتتسجل' : 'اللوحة: مش بتتسجل', () => setCam('board', !cam.board)); litButton(q, 40, y, k, 94, cam.left ? 'التسجيل: عين شمال' : 'التسجيل: عين يمين', () => setCam('left', !cam.left)); y += 110;
  litButton(q, Rr, y, w, 94, cam.frame === 'tall' ? 'الكادر: طولي' : cam.frame === 'wide' ? 'الكادر: عرضي' : 'الكادر: مقفول', nextFrame); litButton(q, L, y, w, 94, tune ? 'خلصت المعايرة' : 'معايرة الكادر', () => { tune = !tune; if (tune && !cam.frame) setCam('frame', 'tall'); }, tune ? '93,202,165' : '55,138,221');
  if (tune) ['حد فوق', 'حد تحت', 'حد الجنب', 'ارتفاع النص'].forEach((n, i) => { y += 110; litButton(q, PX - 40 - 200, y, 200, 94, '+', () => i < 3 ? setEdge(i, 2.5) : liftText(0.02)); litButton(q, 40, y, 200, 94, '−', () => i < 3 ? setEdge(i, -2.5) : liftText(-0.02)); pen(q.g, 44, '#fff', 600); q.g.textAlign = 'center'; q.g.fillText(i < 3 ? `${n}: ${edges()[i]}` : n, PX / 2, y + 47); });
  q.redraw();
}
function drawBoard() {
  if (!current) return; const { def, ctx, entry } = current, open = isApart(), info = infoNow(), key = [entry.id, ctx.step, open, info?.name, glove, bedOn, tune, ...Object.values(cam), actionsNow().map(a => a.text)].join(); if (key === mainKey) return; mainKey = key; if (def.info) return drawInfoBoard(info, open);
  const n = def.steps.length, ROW = 106, TOP = 104, H = TOP + n * ROW + 24 + FOOTER + extra();
  if (!main || main.H !== H) { main?.free(); main = sheet(PX, H, true); }
  const q = main, g = q.g; q.buttons = []; backing(q); pen(g, 38, '#93b4d4'); g.textAlign = 'right'; g.fillText(ctx.step < 0 ? 'اختار مرحلة عشان تبدأ' : 'المراحل', PX - 40, 58);
  def.steps.forEach((s, i) => {
    const y = TOP + i * ROW, on = i === ctx.step; if (on) { g.fillStyle = 'rgba(239,159,39,.2)'; g.fillRect(24, y + 4, PX - 48, ROW - 8); g.fillStyle = C.focus; g.fillRect(PX - 32, y + 4, 8, ROW - 8); }
    pen(g, 46, on ? C.focus : C.edge, 700); g.textAlign = 'center'; g.fillText(String(i + 1), PX - 78, y + ROW / 2); let size = 35, l; do { pen(g, size, on ? '#fff' : '#cfe2f5', on ? 600 : 400); l = wrap(g, s.say || '', PX - 175); size -= 2; } while (l.length > 2 && size > 24);
    g.textAlign = 'right'; l.forEach((t, k) => g.fillText(t, PX - 128, y + ROW / 2 + (k - (l.length - 1) / 2) * 44)); q.buttons.push({ x: 24, y, w: PX - 48, h: ROW, act: () => goto(i) });
  });
  footer(q, TOP + n * ROW + 24, open);
}
// Models that explain their parts have many steps: a grid of short names, then the text of the part in hand.
function drawInfoBoard(info, open) {
  const { def, ctx } = current, list = marks(def), cur = markOf(def, ctx.step), n = list.length, COLS = 4, CW = (PX - 48) / COLS, CH = 80, TOP = 92, rows = Math.ceil(n / COLS), CARD = TOP + rows * CH + 14, H = CARD + 500 + FOOTER + extra();
  if (!main || main.H !== H) { main?.free(); main = sheet(PX, H, true); }
  const q = main, g = q.g; q.buttons = []; backing(q); pen(g, 36, '#93b4d4'); g.textAlign = 'right'; g.fillText(ctx.step < 0 ? `اختار ${stepsName()[1]} عشان تبدأ` : stepsName()[0], PX - 40, 50);
  list.forEach((k, i) => {
    const x = PX - 24 - (i % COLS + 1) * CW, y = TOP + Math.floor(i / COLS) * CH, on = k === cur; if (on) { g.fillStyle = 'rgba(239,159,39,.24)'; g.fillRect(x + 4, y + 4, CW - 8, CH - 8); } g.fillStyle = on ? C.focus : 'rgba(55,138,221,.7)'; g.fillRect(x + 12, y + CH - 8, CW - 24, on ? 5 : 2);
    let size = 31; const t = def.steps[k].tag || String(k + 1); do { pen(g, size, on ? '#fff' : '#cfe2f5', on ? 600 : 400); size -= 1; } while (g.measureText(t).width > CW - 20 && size > 18); g.textAlign = 'center'; g.fillText(t, x + CW / 2, y + CH / 2 - 2); q.buttons.push({ x, y, w: CW, h: CH, act: () => goto(k) });
  });
  let y = CARD + 34; g.textAlign = 'right'; const say = def.steps[ctx.step]?.say;
  if (info) {
    pen(g, 40, C.focus, 700); g.textAlign = 'right'; g.fillText(info.name, PX - 40, y); let size = 33, L; do { size -= 1; pen(g, size, '#fff', 400); L = infoRows().filter(([k]) => info[k]).map(([k, t]) => [t, wrap(g, info[k], PX - 80)]); } while (L.reduce((a, [, l]) => a + l.length * size * 1.42 + size * 1.7, 0) > 430 && size > 20);
    y += 48; for (const [t, l] of L) { pen(g, size - 2, C.edge, 600); g.textAlign = 'right'; g.fillText(t, PX - 40, y); y += size * 1.45; pen(g, size, '#fff', 400); for (const x of l) { g.fillText(x, PX - 40, y); y += size * 1.42; } y += size * 0.35; }
  } else if (say) { pen(g, 38, '#fff', 500); g.textAlign = 'right'; wrap(g, say, PX - 80).forEach((t, k) => g.fillText(t, PX - 40, y + 10 + k * 54)); }
  footer(q, CARD + 500, open);
}
{ // a round light under the panel: moves with it, and stays in its place when the panel is hidden
  const g = knob.g; g.beginPath(); g.arc(85, 85, 76, 0, Math.PI * 2); const l = g.createRadialGradient(85, 85, 10, 85, 85, 76); l.addColorStop(0, 'rgba(6,34,66,.62)'); l.addColorStop(1, 'rgba(55,138,221,.5)'); g.fillStyle = l; g.fill(); g.lineWidth = 6; g.strokeStyle = C.edge; g.stroke(); pen(g, 39, '#fff', 600); g.textAlign = 'center'; g.fillText('اللوحة', 85, 88); knob.buttons.push({ x: 0, y: 0, w: 170, h: 170, act: () => showBoard(hidden, true) });
}
let hidAt = -9; // after hiding, the knob beats for two seconds
// From the knob the panel opens where it was left; from the held pinch it comes to the user.
function showBoard(on, stay) { hidden = !on; cue(on ? 'show' : 'hide'); if (on && !stay) placeBoard(); if (!on) hidAt = clock; }
// Left of the model as seen from where the user stands now, within reach, facing the eyes.
const eyeAt = new V3(), sideV = new V3(), backV = new V3();
function placeBoard() {
  stage.updateMatrixWorld(true); backV.copy(eyeAt).sub(stage.position).setY(0); if (backV.lengthSq() < 1e-4) backV.set(0, 0, 1); backV.normalize(); sideV.set(-backV.z, 0, backV.x);
  board.position.copy(stage.position).addScaledVector(sideV, current?.def.info ? 0.52 : 0.36).addScaledVector(backV, 0.03); board.position.y += 0.29; stage.worldToLocal(board.position); board.scale.setScalar(1); board.lookAt(eyeAt);
}
function placeKnob() { if (main) knob.m.position.set(0, -main.H / 2 * PM - 0.042, 0.004); knob.m.lookAt(eyeAt); }
const leave = () => { cue('close'); renderer.xr.getSession()?.end(); };
const uiP = new V3(), uiD = new V3(), uiI = new M4(), sheets = () => hidden || !main ? [knob] : [knob, main];
/** What a hand is on: near (touching) or by its ray. b is the button there, or null on the bare panel. */
function uiAt(h, p) {
  if (!board.visible) return null; let far = null;
  for (const q of sheets()) {
    q.m.updateWorldMatrix(true, false); uiI.copy(q.m.matrixWorld).invert(); const pad = q === knob ? 45 : 0;
    const find = (x, y) => { const u = x / PM + q.W / 2, v = q.H / 2 - y / PM; if (u < -pad || v < -pad || u > q.W + pad || v > q.H + pad) return null; return { q, x, y, b: q === knob ? q.buttons[0] : q.buttons.find(b => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h) || null }; };
    uiP.copy(p).applyMatrix4(uiI); if (uiP.z > -0.05 && uiP.z < (q === knob ? 0.07 : 0.11)) { const r = find(uiP.x, uiP.y); if (r) return { ...r, near: true }; } if (far) continue;
    h.ctrl.updateWorldMatrix(true, false); uiP.setFromMatrixPosition(h.ctrl.matrixWorld).applyMatrix4(uiI); uiD.set(0, 0, -1).transformDirection(h.ctrl.matrixWorld).transformDirection(uiI);
    if (uiP.z <= 0 || uiD.z > -0.05) continue; const t = -uiP.z / uiD.z; // a hand close to the panel touches it; its ray only counts from further away, so air gestures beside the panel still work
    if (t < 2 && !(h.isHand && t < (q === knob ? 0.12 : 0.24))) far = find(uiP.x + uiD.x * t, uiP.y + uiD.y * t);
  } return far;
}
function fire(b) { if (clock - lastUI < 0.35) return; lastUI = clock; cue('press'); b.act(); }
const tip = new V3();
function updateBoard(dt) {
  board.visible = renderer.xr.isPresenting && !!current; knob.m.visible = board.visible; if (!board.visible) return; drawBoard(); showing.value += Math.sign((hidden ? 0 : 1) - showing.value) * Math.min(Math.abs((hidden ? 0 : 1) - showing.value), dt * 3.2); main.m.visible = showing.value > 0.01; let hot = null, hotQ = null, close = false;
  eyeAt.copy(renderer.xr.getCamera().position); inputs.forEach((h, i) => {
    const hand = plateMat.uniforms.uHand.value[i]; h.dot.visible = false; if (!h.side) { hand.y = 99; return; } handPose(h, tip, tmpQ); hand.copy(tip); knob.m.getWorldPosition(uiD); if (tip.distanceTo(uiD) < 0.14) close = true;
    const u = h.wait || h.mode === 'move' && h.down || h.mode === 'two' && h.down ? null : uiAt(h, tip);
    if (!h.down) { h.lit = u?.b || null; h.litNear = !!u?.near; h.litT = clock; }
    if (u) { if (u.b) { hot = h.down && h.mode === 'ui' ? h.btn : u.b; hotQ = u.q; } if (!u.near) { u.q.m.add(h.dot); h.dot.visible = true; h.dot.position.set(u.x, u.y, 0.002); } }
    const j = h.isHand && h.hand.joints['index-finger-tip']; if (!j) { h.z = null; return; }
    // a fingertip pushed through a button presses it
    j.getWorldPosition(tip); hand.copy(tip); let b = null, z = null;
    for (const q of sheets()) { uiP.copy(tip).applyMatrix4(uiI.copy(q.m.matrixWorld).invert()); const x = uiP.x / PM + q.W / 2, y = q.H / 2 - uiP.y / PM; b = q.buttons.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (b && Math.abs(uiP.z) < 0.09) { z = uiP.z - 0.006; if (z < 0.05 && z > -0.04) { hot = b; hotQ = q; } break; } b = null; }
    if (b && h.zb === b && h.z > 0 && z <= 0 && z > -0.06) { h.poked = clock; fire(b); } h.z = z; h.zb = b;
  });
  if (!close) placeKnob(); const k = hotQ === knob; knob.opacity += ((k ? 1 : hidden ? 0.8 : 0.7) - knob.opacity) * (1 - Math.exp(-dt * 12)); const call = clock - hidAt < 2; if (call) knob.opacity = 1; knob.m.scale.setScalar(call ? 1.15 + 0.2 * Math.sin((clock - hidAt) * 9) : k ? 1.15 : 1);
  const eye = cam.board ? 0 : unseen(); if (board.layers.mask !== 1 << eye || board.userData.main !== main) { board.userData.main = main; board.traverse(o => o.layers.set(eye)); }
  lightAt.visible = !!hot && hotQ === main; if (lightAt.visible) { main.m.add(lightAt); lightAt.scale.set(hot.w * PM, hot.h * PM, 1); lightAt.position.set((hot.x + hot.w / 2 - PX / 2) * PM, (main.H / 2 - hot.y - hot.h / 2) * PM, 0.001); }
}
for (const h of inputs) { h.dot = new THREE.Mesh(new THREE.RingGeometry(0.003, 0.0055, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); h.dot.renderOrder = 9; h.dot.visible = false; board.add(h.dot); }

/* ---------- mixed reality session ---------- */
let needPlace = false;
async function enter() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)(); bus ??= soundBus(audio); audio.resume();
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] });
  renderer.xr.setFramebufferScaleFactor(Number(params.get('q')) || 1.2); await renderer.xr.setSession(session);
  scene.background = null; dome.visible = true; plateMat.uniforms.uFloor.value.set(-2, -1); for (const v of plateMat.uniforms.uHand.value) v.y = 99; needPlace = true; hidden = false; showing.value = 0; tone(bedOn); goto(-1, true);
  session.addEventListener('visibilitychange', () => { if (bedOn) tone(session.visibilityState !== 'hidden'); });
  session.addEventListener('end', () => { tone(false); scene.background = DESK_BG; dome.visible = false; for (const v of plateMat.uniforms.uHand.value) v.y = 99; seen = ''; stage.position.set(0, 0.9, 0); stage.rotation.set(0, 0, 0); stage.scale.setScalar(1); for (const h of inputs) { h.down = false; h.occ.count = 0; } two = null; resize(); frameDesktop(); goto(0, true); });
}
function place(frame) {
  const pose = frame.getViewerPose(renderer.xr.getReferenceSpace()); if (!pose) return; const { position: p, orientation: o } = pose.transform; const f = new V3(0, 0, -1).applyQuaternion(new Q(o.x, o.y, o.z, o.w)); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
  stage.position.set(p.x + f.x * 0.55, p.y - 0.45, p.z + f.z * 0.55); stage.rotation.y = Math.atan2(-f.x, -f.z); needPlace = false; eyeAt.set(p.x, p.y, p.z); placeBoard();
}
let lastT = 0;
function loop(t, frame) {
  const dt = lastT ? (t - lastT) / 1000 : 0.016; lastT = t; if (frame && needPlace) place(frame);
  if (renderer.xr.isPresenting) { dome.position.copy(renderer.xr.getCamera().position); update(dt); renderer.render(scene, camera); return; }
  look(Math.min(dt, 0.1)); if (dt < 0.5) pace(dt); if (atHome() && scrollY > $('hero').offsetHeight) return; orbit.update(); update(dt); draw();
}

/* ---------- start ---------- */
$('time').oninput = e => { if (!current?.def.timeline) return; current.ctx.playing = false; $('play').textContent = 'تشغيل'; seek(e.target.value * current.def.timeline.duration); };
$('play').onclick = () => { if (!current) return; const c = current.ctx; c.playing = !c.playing; $('time').blur(); $('play').textContent = c.playing ? 'إيقاف' : 'تشغيل'; };
$('next').onclick = () => pageStep(1); $('prev').onclick = () => pageStep(-1);
$('enter').onclick = () => enter().catch(e => { console.error('XR_ERROR ' + e); $('say').textContent = 'النظارة رفضت فتح الـ Mixed Reality. اسمح للموقع بالصلاحيات وجرب تاني.'; });
addEventListener('keydown', e => { if (/^(BUTTON|INPUT|A)$/.test(e.target.tagName) || document.querySelector('dialog[open]') || atHome()) return; if (e.key === 'ArrowLeft' || e.key === ' ') pageStep(1); if (e.key === 'ArrowRight') pageStep(-1); });
resize();
if (!TEST) renderer.setAnimationLoop(loop);
library = (await (await fetch('./models.json?t=' + Date.now(), { cache: 'no-store' })).json()).models;
await Promise.all([document.fonts.load('600 40px Alexandria', 'ليه'), document.fonts.load('600 40px Alexandria', '12')]).catch(() => {});
setTitle('brand', 'مكتبة الهولوجرام'); if (!library.length) $('none').textContent = 'المكتبة لسه فاضية.'; drawChips(); drawList(); $('q').oninput = drawList;
await route();
const ok = await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false); if (ok) fetchSounds();
$('enter').disabled = $('enter').hidden = !ok || !library.length; $('noxr').hidden = ok; resize();
window.__mr = {
  goto, next, prev, loadModel, enter, stage, free, seek, get selected() { return selected; }, inputs, dimMat, renderer, startLoop: () => renderer.setAnimationLoop(loop),
  get current() { return current; }, get library() { return library; }, get shown() { return shown.map(m => m.id); }, get cut() { return cut; },
  cam, setCam, nextScript, script, off, eyeOff, edgeBox: frame, nextFrame, setEdge, get tune() { return tune; }, set tune(v) { tune = v; }, eyeAt, onScript, strip, look, draw, eye, route, toggleApart, toScreen(v) { const keep = camera.position.clone(); swayed(); camera.updateMatrixWorld(); v.project(camera); camera.position.copy(keep); camera.lookAt(orbit.target); camera.updateMatrixWorld(); const b = view.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }, board, get main() { return main; }, knob, plateMat, gloves, cue, get sound() { return { audio, bus, bed }; }, setBed, get bed() { return !!bed; }, get audio() { return audio; }, setGlove, get glove() { return glove; }, get panelHidden() { return hidden; }, get apart() { return isApart(); },
  frame(seconds = 0) { resize(); for (let t = 0; t < seconds; t += 1 / 30) { look(1 / 30); update(1 / 30); } orbit.update(); return draw(); },
};
window.__ready = true;
