// Rendered frame sequences (site/img/seq/<key>_###.webp), played by scroll.
// Loads coarse to fine so any scroll position has something to show at once, decodes a small window of frames
// around the playhead to bitmaps (never the whole film), and always draws the nearest frame that is ready.
window.LLSeq = class {
  static HI = false;
  constructor(key, count, win = 14) {
    this.key = key; this.n = count; this.win = win; this.blobs = new Array(count); this.bm = new Map(); this.busy = new Set(); this.dir = 1; this.f = 0; this.started = false; this.onframe = null; this.step = 1;
  }
  url(f) { const id = this.key + f; return (window.__LLDEV && window.__LLDEV[id]) || 'img/seq/' + this.key + '_' + String(f).padStart(3, '0') + '.webp'; }
  start() {
    if (this.started) return; this.started = true;
    const order = [], seen = new Set();
    for (const s of [24, 8, 4, 2, 1].filter(s => s >= this.step)) for (let i = 0; i < this.n; i += s) if (!seen.has(i)) { seen.add(i); order.push(i); }
    if (!seen.has(this.n - 1) && (this.n - 1) % this.step === 0) order.splice(4, 0, this.n - 1);
    let k = 0; const next = async () => {
      while (k < order.length) { while (window.LLHold && LLHold()) await new Promise(r => setTimeout(r, 200)); const f = order[k++]; if (f === undefined) return; try { const r = await fetch(this.url(f), { priority: k < 14 ? 'auto' : 'low' }); if (!r.ok) continue; this.blobs[f] = await r.blob(); if (Math.abs(f - this.f) <= this.win) this.want(f); } catch (e) { /* a missing frame falls back to its neighbour */ } }
    };
    for (let i = 0; i < 6; i++) next();
  }
  // decode at the width the screen needs (native size is the ceiling), so phones never hold full-size frames
  size(px, native) { const w = px >= native * .92 ? 0 : Math.ceil(px / 64) * 64; if (w === this.fit) return; this.fit = w; this.bm.forEach(b => b.close()); this.bm.clear(); }
  // Each take exists at two sizes: [key, width] normal and sharp. The sharp one loads only where its pixels would show,
  // and the choice is made once, before loading. The single-file build carries the sharp takes only.
  pick(px, lo, hi) {
    if (!this.started) this.sharp = LLSeq.HI && !!(window.__LLDEV || (px > lo[1] * 1.1 && !(navigator.connection || {}).saveData));
    const [key, w] = this.sharp ? hi : lo; this.key = key; this.size(px, w);
  }
  want(f) {
    if (f < 0 || f >= this.n || !this.blobs[f] || this.bm.has(f) || this.busy.has(f)) return;
    this.busy.add(f);
    (this.fit ? createImageBitmap(this.blobs[f], { resizeWidth: this.fit, resizeQuality: 'medium' }) : createImageBitmap(this.blobs[f])).then(b => { this.busy.delete(f); this.bm.set(f, b); this.trim(); this.onframe && this.onframe(f); }, () => this.busy.delete(f));
  }
  trim() { const max = this.win * 2 + 6; if (this.bm.size <= max) return; [...this.bm.keys()].sort((a, b) => Math.abs(b - this.f) - Math.abs(a - this.f)).slice(0, this.bm.size - max).forEach(k => { this.bm.get(k).close(); this.bm.delete(k); }); }
  // ask for frame f: returns the closest decoded bitmap, and queues what is needed next
  get(f) {
    f = Math.max(0, Math.min(this.n - 1, Math.round(f))); if (f !== this.f) this.dir = f > this.f ? 1 : -1;
    // the faster the scroll, the fewer frames are decoded: all of them when it is slow, every second or fourth when it is quick
    this.v = (this.v || 0) * .8 + Math.abs(f - this.f) * .2; this.f = f; const g = Math.max(this.step, this.v > 1.6 ? 4 : this.v > .7 ? 2 : 1), c = Math.min(this.n - 1, Math.round(f / g) * g), cap = g > 1 ? 2 : 3;
    if (!this.bm.has(c) && this.busy.size < cap) { if (this.blobs[c]) this.want(c); else for (let d = 1; d < 25; d++) { if (this.blobs[c - d]) { this.want(c - d); break; } if (this.blobs[c + d]) { this.want(c + d); break; } } }
    for (let d = g; d <= this.win && this.busy.size < cap; d += g) { this.want(c + d * this.dir); if (d < 5) this.want(c - d * this.dir); }
    let best = null, bd = 1e9; for (const k of this.bm.keys()) { const d = Math.abs(k - f); if (d < bd) { bd = d; best = k; } }
    this.shown = best; return best === null ? null : this.bm.get(best);
  }
};
// helper: a render loop that only runs while its element is near the screen
window.LLLoop = (el, fn, margin = '20% 0px') => {
  let on = false, last = 0, id = 0; const step = now => { if (!on) return; const dt = Math.min((now - last) / 1000, .05); last = now; fn(dt, now); id = requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; last = performance.now(); id = requestAnimationFrame(step); } else if (!e.isIntersecting) { on = false; cancelAnimationFrame(id); } }, { rootMargin: margin }).observe(el);
};
window.LLClamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
window.LLSS = (a, b, x) => { const t = window.LLClamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// frames baked onto the page colour: feather their edges, so a one-level colour shift from compression can never show as a box
window.LLFeather = (g, x, y, w, h, m = .1) => {
  g.save(); g.globalCompositeOperation = 'destination-out'; const e = (x0, y0, x1, y1, rx, ry, rw, rh) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#000'); q.addColorStop(.5, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(rx, ry, rw, rh); };
  const a = w * m, b = h * m; e(x, 0, x + a, 0, x - 1, y - 1, a + 1, h + 2); e(x + w, 0, x + w - a, 0, x + w - a, y - 1, a + 1, h + 2); e(0, y, 0, y + b, x - 1, y - 1, w + 2, b + 1); e(0, y + h, 0, y + h - b, x - 1, y + h - b, w + 2, b + 1); g.restore();
};
