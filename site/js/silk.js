// Hero stage: the Lithium device, path-traced in Blender as a 96-frame turntable (lit + powered-down sets + bloom),
// played back live: cursor and drag turn it, it drops onto a live water floor, powers up, and reflects in the water.
import * as THREE from 'three';

const canvas = document.getElementById('silk');
const hero = document.getElementById('hero');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 96;
const BASE = 'img/dev/';
const src = (k, f) => (window.__LLDEV && window.__LLDEV[k + f]) || BASE + k + '_' + String(f).padStart(3, '0') + (k.endsWith('glow') ? '.jpg' : '.webp');
const NF = 121, FC = 60; // dense set: 1 degree steps, centred on the rest pose

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, 1, .1, 120);
const CAM = new THREE.Vector3(0, 1.0, 18);
const LOOK = new THREE.Vector3(0, .1, 0);
const FLOOR = -2.05;
const rig = new THREE.Group(); scene.add(rig);

/* ---------------- frames ---------------- */
const sets = { lit: [], off: [], glow: [], flit: [], foff: [], fglow: [] };
const tex = () => { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
// forty at a time, in order; a frame that is on screen now goes first, and the film goes before all of them (LLHold in js/how.js)
const line = []; let busy = 0;
const send = e => { if (e.sent) return; e.sent = true; busy++; const done = () => { busy--; pump(); }; e.p.then(done); e.img.src = e.url; };
function pump() { if (window.LLHold && LLHold()) { setTimeout(pump, 200); return; } while (busy < 40 && line.length) send(line.shift()); }
function load(k, f, now) {
  if (sets[k][f]) { if (now) send(sets[k][f]); return sets[k][f].p; }
  const img = new Image(); img.decoding = 'async';
  const e = { img, ok: false };
  e.p = new Promise(r => { img.onload = () => { e.ok = true; r(); }; img.onerror = () => r(); });
  e.url = src(k, f); sets[k][f] = e; if (now) send(e); else { line.push(e); pump(); } return e.p;
}
// texture slots: each holds one frame of one set; only re-uploaded when its frame changes
const slot = () => ({ t: tex(), f: -1 });
const S = { lit: slot(), off: slot(), glow: slot() };
function bind(s, k, f) {
  const id = k + f; if (s.f === id) return true;
  const e = sets[k][f]; if (!e || !e.ok) return false;
  s.t.image = e.img; s.t.needsUpdate = true; s.f = id; return true;
}

// the turntable arrives every other frame first: until the ones between are in, use the neighbour
const near1 = f => bind(S.off, 'off', f) || bind(S.off, 'off', (f + 1) % N) || bind(S.off, 'off', (f + N - 1) % N);

/* ---------------- device sprite, its reflection and its bloom ---------------- */
// render camera: 85 mm on 36 mm at 7 m frames 2.963 m; the device is 1.77 m tall = 2.6 stage units
const SZ = 2.963 * (2.6 / 1.77);
const VS = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const devU = {
  tA: { value: S.lit.t }, oA: { value: S.off.t },
  uLit: { value: 0 }, uFloor: { value: FLOOR }, uT: { value: 0 }, uWob: { value: 0 }, uRefl: { value: 0 }, uGap: { value: 1 },
};
const devFrag = refl => `uniform sampler2D tA,oA; uniform float uLit,uFloor,uT,uWob,uRefl,uGap; varying vec2 vUv; varying vec3 vW;
  void main(){
    vec2 uv=vUv;
    ${refl ? 'float d=max(uFloor-vW.y,0.); uv.x+=sin(d*9.-uT*3.1)*.0035*(1.+uWob*3.)+sin(d*23.+uT*5.)*.0012*uWob;' : ''}
    vec4 a=texture2D(tA,uv);
    vec4 o=texture2D(oA,uv);
    vec4 c=mix(o,a,uLit);
    ${refl ? 'c.a*=exp(-max(d-uGap,0.)*1.6)*.42*uRefl; c.rgb=mix(c.rgb,vec3(.86,.9,.96),.25);' : ''}
    gl_FragColor=c;
    #include <colorspace_fragment>
  }`;
const plane = new THREE.PlaneGeometry(SZ, SZ);
const dev = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: devU, vertexShader: VS, fragmentShader: devFrag(false), transparent: true, depthWrite: false }));
const refl = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: devU, vertexShader: VS, fragmentShader: devFrag(true), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
dev.renderOrder = 3; refl.renderOrder = 1;
const glowU = { gA: { value: S.glow.t }, uK: { value: 0 } };
const glow = new THREE.Mesh(plane, new THREE.ShaderMaterial({
  uniforms: glowU, vertexShader: VS, transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  fragmentShader: 'uniform sampler2D gA; uniform float uK; varying vec2 vUv; void main(){ vec3 g=texture2D(gA,vUv).rgb; gl_FragColor=vec4(g*uK*vec3(.78,.86,1.),1.); }',
}));
glow.renderOrder = 4;
rig.add(refl, dev, glow);
refl.visible = false; // a floating object's reflection landed behind the CTA and fine print: the contact shadow carries it

/* ---------------- water floor: ripples, contact shadow, light pool ---------------- */
const MAXR = 6;
const impacts = Array.from({ length: MAXR }, () => new THREE.Vector3(0, 0, -100));
let impI = 0;
const floorU = { uTime: { value: 0 }, uImp: { value: impacts }, uShadow: { value: 0 }, uPool: { value: 0 }, uRing: { value: -100 } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({
  uniforms: floorU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uTime, uShadow, uPool, uRing; uniform vec3 uImp[${MAXR}]; varying vec3 vW;
    void main(){
      vec2 p=vW.xz; float h=0.;
      for(int i=0;i<${MAXR};i++){ vec3 im=uImp[i]; float age=uTime-im.z; if(age<0.||age>9.) continue;
        float r=length(p-im.xy); float front=age*2.3; float env=exp(-age*.42)*smoothstep(front+.3,front-1.8,r)*smoothstep(0.,.6,r)*exp(-r*.12);
        h+=sin(r*7.5-age*13.)*env; }
      vec2 q=p/vec2(1.45,.9); float sh=exp(-dot(q,q))*uShadow;
      vec2 q2=p/vec2(3.6,2.1); float pool=exp(-dot(q2,q2))*uPool;
      float fade=smoothstep(22.,6.,length(p));
      vec3 col=h>0.?vec3(1.):vec3(.42,.48,.58); float a=clamp(abs(h)*.5,0.,.5)*fade;
      col=mix(col,vec3(.12,.16,.24),clamp(sh/(sh+a+1e-4),0.,1.)); a=a+sh*.3*(1.-a);
      col=mix(col,vec3(.55,.72,1.),clamp(pool*.8,0.,1.)*(1.-sh)); a=max(a,pool*.1);
      // power-on: a ring of azure light runs out across the water
      float ra=uTime-uRing; if(ra>0.&&ra<4.){ float rr=length(p/vec2(1.,.62)); float band=exp(-pow((rr-ra*5.2-1.2)/(.35+ra*.5),2.))*exp(-ra*1.1)*fade;
        col=mix(col,vec3(.45,.66,1.),clamp(band*1.4,0.,1.)); a=max(a,band*.55); }
      gl_FragColor=vec4(col,a);
    }`,
}));
floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.renderOrder = 2; scene.add(floor);
const ripple = (x = 0, z = 0) => { impacts[impI].set(x, z, floorU.uTime.value); impI = (impI + 1) % MAXR; };
let wob = 0;

/* ---------------- layout ---------------- */
let Wpx = 1, Hpx = 1;
function resize() {
  Wpx = hero.clientWidth; Hpx = hero.clientHeight;
  renderer.setSize(Wpx, Hpx, false); camera.aspect = Wpx / Hpx;
  const narrow = Wpx / Hpx < .8;
  camera.fov = narrow ? 28 : 22; camera.updateProjectionMatrix();
  const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * CAM.distanceTo(LOOK), vw = vh * camera.aspect;
  rig.userData.s = Math.min(vh * .44 / 2.9, vw * (narrow ? .68 : .4) / 2.9);
  camera.position.copy(CAM); camera.lookAt(LOOK); base = rig.userData.s; fitPhone();
}
// phones: the device sits in the space between the name and the words, whatever the height of the screen
let base = 1, lift = 0, ready = false; const phone = matchMedia('(max-width:760px) and (orientation:portrait)');
function fitPhone() {
  if (!ready) return; rig.userData.s = base; lift = 0; camera.clearViewOffset(); if (!phone.matches) return;
  const r = hero.getBoundingClientRect(), a = document.getElementById('heroWord').getBoundingClientRect(), b = hero.querySelector('.hero__say').getBoundingClientRect(), top = a.bottom - r.top + 6, bot = b.top - r.top - 26; let d = window.__heroDev(); rig.userData.s = base * Math.min(1.12, (bot - top) / d.size); d = window.__heroDev();
  lift = d.y - (top + bot) / 2; hero.style.setProperty('--say', Math.round(bot + 26) + 'px'); camera.setViewOffset(Wpx, Hpx, 0, lift, Wpx, Hpx);
}
resize(); addEventListener('resize', resize);

/* ---------------- interaction ---------------- */
const ptr = { x: 0, y: 0, tx: 0, ty: 0 }, drag = { on: false, x: 0, v: 0, rot: 0, moved: 0 };
const state = { phase: reduce ? 'idle' : 'wait', hop: -1, lit: reduce ? 1 : 0, spin: 0, on: reduce ? 9 : -1 };
hero.addEventListener('pointermove', e => {
  ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1;
  if (drag.on) { const dx = e.clientX - drag.x; drag.x = e.clientX; drag.v = dx * .007; drag.rot += drag.v; drag.moved += Math.abs(dx); }
});
canvas.addEventListener('pointerdown', e => { drag.on = true; drag.moved = 0; drag.x = e.clientX; canvas.setPointerCapture(e.pointerId); hero.classList.add('is-drag'); });
addEventListener('pointerup', () => { if (drag.on && drag.moved < 6 && state.phase === 'idle' && state.hop < 0) state.hop = 0; drag.on = false; hero.classList.remove('is-drag'); });
// pin progress: in the first strip of scroll the device settles to its rest pose, then machine.js takes over with a take that starts on exactly this view
let scrollP = 0; addEventListener('scroll', () => { scrollP = Math.min(1, Math.max(0, scrollY / (Hpx || 1))); }, { passive: true });
const HAND = .14; // screens of scroll at which the take replaces the live sprite
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

/* ---------------- motion ---------------- */
const REST = .12, YAW0 = -.56;
let y = reduce ? REST : 9, vy = 0;
window.__dropHero = () => { if (state.phase === 'wait') { state.phase = 'drop'; state.spin = Math.PI * 2.5; } };
const clock = new THREE.Clock();
let lastF = -1;
const frameOf = yaw => { const f = (-yaw / (Math.PI * 2)) * N; return ((f % N) + N) % N; };
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  floorU.uTime.value += dt;
  if (!visible && state.phase === 'idle') return;
  const T = floorU.uTime.value;
  if (state.phase === 'drop') {
    vy -= 26 * dt; y += vy * dt;
    if (y <= REST && vy < 0) { y = REST; if (vy < -4) { ripple(0, 0); setTimeout(() => ripple(0, 0), 160); wob = 1; vy = -vy * .2; } else { vy = 0; state.phase = 'idle'; } }
  } else if (state.phase === 'idle') {
    if (state.hop >= 0) { state.hop += dt; const h = state.hop; y = REST + Math.sin(Math.min(h / .7, 1) * Math.PI) * .7; if (h > .7 && h - dt <= .7) { ripple(0, 0); wob = 1; } if (h > .75) state.hop = -1; }
    else y += (REST + Math.sin(T * 1.1) * .05 * (1 - sstep(0, HAND * .8, scrollP)) - y) * (scrollP > .02 ? .3 : .08);
  }
  // the spin unwinds as it falls, so it lands at its rest pose
  if (state.phase !== 'wait') state.spin *= Math.pow(state.phase === 'drop' ? .3 : .02, dt);
  // power-up after landing: a hesitant flicker, then the cell catches and surges
  if (state.phase === 'idle' && state.on < 0) state.on = 0;
  let surge = 0;
  if (state.on >= 0 && state.on < 9) {
    const was = state.on; state.on += dt; const t = state.on - .35;
    state.lit = t < 0 ? 0 : t < .07 ? .55 : t < .16 ? .08 : t < .22 ? .7 : t < .3 ? .2 : Math.min(1, .2 + (t - .3) * 3.2);
    if (was < .65 && state.on >= .65) { floorU.uRing.value = floorU.uTime.value; ripple(0, 0); }
    surge = t > .3 ? Math.max(0, 1 - (t - .3) / 1.4) : 0;
  }
  wob *= Math.pow(.25, dt);
  const L = state.lit, pulse = .9 + .1 * Math.sin(T * 1.6);

  ptr.x += (ptr.tx - ptr.x) * .05; ptr.y += (ptr.ty - ptr.y) * .05;
  if (!drag.on) { drag.v *= .94; drag.rot += drag.v; drag.rot *= .985; }
  const lockK = sstep(0, HAND * .85, scrollP), free = 1 - lockK;
  const yaw = YAW0 + (Math.sin(T * .3) * .2 + ptr.x * .45 + drag.rot + state.spin) * (1 - lockK);
  // nearest rendered view: the dense set near the rest pose, the 96-frame turntable elsewhere
  const dy = Math.atan2(Math.sin(yaw - YAW0), Math.cos(yaw - YAW0)), fi = Math.round(FC + dy * 180 / Math.PI);
  let p = fi >= 0 && fi < NF ? 'f' : '', f = p ? fi : Math.round(frameOf(yaw)) % N;
  if (p && !(sets.flit[f] && sets.flit[f].ok)) { p = ''; f = Math.round(frameOf(yaw)) % N; }
  const key = p + f;
  // while it falls it is powered down, so the lit frames it spins past are not asked for
  if (key !== lastF && (L > 0 || state.phase === 'idle')) { lastF = key; load(p + 'lit', f, true); load(p + 'glow', f, true); }
  const okL = bind(S.lit, p + 'lit', f);
  bind(S.glow, p + 'glow', f);
  if (L < 1) bind(S.off, p + 'off', f) || near1(Math.round(frameOf(yaw)) % N);
  devU.uLit.value = okL ? L : 0;
  devU.uT.value = T; devU.uWob.value = wob;
  glowU.uK.value = L * pulse * .42 + surge * surge * .6;

  const s = rig.userData.s;
  rig.scale.setScalar(s);
  rig.position.y = y * s;
  rig.rotation.z = -ptr.x * .02 * free;
  // reflection: the sprite mirrored about the water line
  const floorLocal = (FLOOR - rig.position.y) / s;
  refl.scale.y = -1; refl.position.y = 2 * floorLocal; devU.uFloor.value = FLOOR;
  const near = Math.max(0, 1 - (y - REST) / 6);
  devU.uRefl.value = near; devU.uGap.value = Math.max(0, rig.position.y - 1.3 * s - FLOOR); floorU.uShadow.value = near * near; floorU.uPool.value = near * L * pulse;
  // lock-on brackets follow the device on screen
  hero.classList.toggle('is-lit', L > .6 && state.hop < 0 && scrollP < .12);
  camera.position.set(CAM.x + ptr.x * .3 * free, CAM.y - ptr.y * .18 * free, CAM.z); camera.lookAt(LOOK);
  const gone = !reduce && window.__machineOn === true; dev.visible = !gone; glowU.uK.value *= 1 - sstep(HAND * .5, HAND, scrollP); glow.visible = refl.visible = !gone; if (gone) floorU.uShadow.value = floorU.uPool.value = 0;
  renderer.render(scene, camera);
  placeLock(s);
}
// where the sprite sits on screen, in px: centre and size. The take is drawn over it at the same scale.
window.__heroDev = () => { const s = rig.userData.s, p = (x, y) => { const v = new THREE.Vector3(x, y + REST * s, 0).project(cam0); return [(v.x + 1) / 2 * Wpx, (1 - v.y) / 2 * Hpx]; }; cam0.fov = camera.fov; cam0.aspect = camera.aspect; cam0.updateProjectionMatrix(); cam0.position.copy(CAM); cam0.lookAt(LOOK); cam0.updateMatrixWorld(); const h = SZ * s / 2, c = p(0, 0), a = p(0, h), b = p(0, -h); return { x: c[0], y: (a[1] + b[1]) / 2 - lift, size: b[1] - a[1] }; };
const cam0 = new THREE.PerspectiveCamera(22, 1, .1, 120);
ready = true; fitPhone(); document.fonts && document.fonts.ready.then(() => setTimeout(() => { fitPhone(); dispatchEvent(new Event('herofit')); }, 60));
const lockEl = document.querySelector('.hero__lock'), pv = new THREE.Vector3();
let lockKey = '';
function placeLock(s) {
  if (!lockEl) return;
  const cy = rig.position.y - .17 * s, hw = 1.5 * s, hh = 1.5 * s;
  pv.set(-hw, cy + hh, 0).project(camera); const x0 = (pv.x + 1) / 2 * Wpx, y0 = (1 - pv.y) / 2 * Hpx;
  pv.set(hw, cy - hh, 0).project(camera); const x1 = (pv.x + 1) / 2 * Wpx, y1 = (1 - pv.y) / 2 * Hpx;
  const k = [x0, y0, x1 - x0, y1 - y0].map(v => Math.round(v)).join();
  if (k === lockKey) return; lockKey = k;
  lockEl.style.cssText = `--lx:${Math.round(x0)}px;--ly:${Math.round(y0)}px;--lw:${Math.round(x1 - x0)}px;--lh:${Math.round(y1 - y0)}px`;
}

// preload what the landing needs (powered-down set, lit frames round the rest pose), then stream the rest
const fRest = Math.round(frameOf(YAW0));
const dist = f => Math.min(Math.abs(f - fRest), N - Math.abs(f - fRest));
const order = [...Array(N).keys()].sort((a, b) => dist(a) - dist(b));
const first = [], CORE = 14; // what the drop and the landing need: half the turntable and the views round the rest pose
for (let k = 0; k <= CORE; k++) (k ? [FC - k, FC + k] : [FC]).forEach(f => first.push(load('foff', f), load('flit', f), load('fglow', f)));
order.filter(f => f % 2 === 0).forEach(f => first.push(load('off', f)));
let got = 0; first.forEach(q => q.then(() => { window.__cubeP = ++got / first.length; })); // the start-up bar shows this
Promise.all(first).then(() => {
  window.__cubeReady = true;
  const rest = [];
  for (let k = CORE + 1; k <= FC; k++) [FC - k, FC + k].forEach(f => rest.push(['flit', f], ['fglow', f], ['foff', f]));
  order.forEach(f => rest.push(['off', f], ['lit', f], ['glow', f]));
  rest.forEach(([k, f], i) => setTimeout(() => load(k, f), i * 12));
});
if (reduce) { y = REST; state.spin = 0; }
requestAnimationFrame(frame);

addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !visible || scrollY > Hpx * .5) return;
  const a = document.activeElement; if (a && a !== document.body && a.tagName !== 'HTML') return;
  const cta = document.querySelector('.hero__cta'); cta.classList.add('is-press'); ripple(0, 0); wob = 1; setTimeout(() => { location.href = cta.href; }, 260);
});
