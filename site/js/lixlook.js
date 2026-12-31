// Lix sits beside the questions and looks at your cursor: 17 x 5 rendered head turns (blender/lixlook.py), each also with eyes shut.
(() => {
  const cv = document.getElementById('lixCv'), sec = document.getElementById('lix'); if (!cv) return;
  const g = cv.getContext('2d'), NX = 17, NY = 5, AR = 900 / 1000, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches, clamp = LLClamp;
  const seq = new LLSeq('lk', NX * NY * 2, 9); let W = 1, H = 1, D = 1, tx = 0, ty = 0, x = 0, y = 0, T = 0, blink = 2.4, shut = 0, last = -1, moved = -9, drawn = -1;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { seq.start(); o.disconnect(); } }, { rootMargin: '200% 0px' }).observe(sec);
  const size = () => { D = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); seq.size(Math.min(W, H * AR) * D, 900); drawn = -1; }; size(); new ResizeObserver(size).observe(cv);
  // look at a point on screen: measured from between his eyes
  const lookAt = (px, py) => { const r = cv.getBoundingClientRect(), cx = r.left + r.width * .5, cy = r.top + r.height * .36; tx = clamp((px - cx) / (innerWidth * .42), -1, 1); ty = clamp((py - cy) / (innerHeight * .5), -1, 1); };
  if (hover) addEventListener('pointermove', e => { moved = T; lookAt(e.clientX, e.clientY); }, { passive: true });
  const inp = document.getElementById('lixIn'), form = document.getElementById('lixForm'), _ = innerWidth < 480 && (inp.placeholder = 'Borrow against 50 LTC?'), at = el => { const r = el.getBoundingClientRect(); moved = T + 2; lookAt(r.left + r.width * .4, r.top + r.height / 2); };
  inp.addEventListener('focus', () => at(inp)); inp.addEventListener('input', () => at(inp));
  form.addEventListener('submit', e => { e.preventDefault(); const q = inp.value.trim() || inp.placeholder; inp.value = ''; inp.blur(); say(q); });
  // he answers right here: a conversation that keeps its place, with questions to pick from by topic
  const box = document.getElementById('lixA'), tabs = document.getElementById('lixTabs'), picks = document.getElementById('lixQ'), OPEN = 'Hey, I’m Lix. Ask me how lending works here, or give me numbers and I’ll do the maths.'; let turn = 0;
  const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; if (text) p.textContent = text; box.append(p); return p; }, speak = (p, text, ms = 22) => { p.textContent = ''; text.split(' ').forEach((w, i) => { const s = document.createElement('span'); s.textContent = w + ' '; s.style.animationDelay = i * ms + 'ms'; p.append(s); }); };
  const down = p => box.scrollTo({ top: Math.max(0, p.offsetTop - 14), behavior: reduce ? 'auto' : 'smooth' });
  const offer = L => { picks.innerHTML = ''; L.slice(0, 3).forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => say(t)); picks.append(b); }); };
  const NAMES = { intro: 'Basics', earn: 'Earn', borrow: 'Borrow', limit: 'The limit', vault: 'The vault', security: 'Security' };
  const tab = k => { [...tabs.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); offer(LixChat.topics[k].q); };
  Object.keys(NAMES).forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = NAMES[k]; b.addEventListener('click', () => { tab(k); at(picks); tabs.scrollTo({ left: b.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }); tabs.append(b); });
  line('lix__open', OPEN); tab('intro');
  const say = async q => {
    if (window.LLPhone && LLPhone()) { play('hop'); LixChat.ask(q); return; } // phones: the conversation opens as a sheet, with room for the keyboard
    const id = ++turn; shut = .16; box.querySelectorAll('.is-wait').forEach(e => e.remove()); const mine = line('lix__q', q), out = line('lix__r is-wait'); out.innerHTML = '<i></i><i></i><i></i>'; down(mine);
    const [r] = await Promise.all([LixChat.answer(q), new Promise(f => setTimeout(f, reduce ? 0 : 520))]); if (id !== turn) return; out.classList.remove('is-wait'); speak(out, r.text); at(out);
    if (r.href) { const a = document.createElement('a'); a.href = 'https://www.lithiumlend.com' + r.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Read more in the docs'; out.append(a); }
    if (r.more && r.more.length) offer(r.more); down(mine);
  };
  // press him: he hops (or waves), then asks what you want to know. Rendered takes that begin and end on his centre pose (blender/lixact.py)
  const ACT = { hop: [0, 36], wave: [36, 48] }, aseq = new LLSeq('la', 84, 6), poke = document.getElementById('lixPoke'); let act = null, af = 0, greeted = false; const ready = (a, n) => { aseq.get(a); for (let i = a; i < a + n; i++) if (!aseq.blobs[i]) return false; return aseq.bm.has(a); };
  const play = n => { if (reduce || act) return; aseq.start(); act = n; af = -1; };
  const greet = () => { if (box.lastElementChild.dataset.hi) return; ++turn; const p = line('lix__r'); p.dataset.hi = 1; speak(p, 'What would you like to know?', 40); down(p); };
  let hops = 0; poke.addEventListener('click', () => { play(hops++ % 2 ? 'wave' : 'hop'); setTimeout(greet, reduce ? 0 : 700); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !greeted) { greeted = true; play('wave'); } }, { threshold: .7 }).observe(cv);
  LLLoop(sec, dt => {
    T += dt; if (!reduce && T - moved > 3.5) { tx = Math.sin(T * .5) * .55 + Math.sin(T * 1.13) * .2; ty = Math.sin(T * .37) * .35; }
    if (act) { if (af < 0) { tx = 0; ty = 0; if (Math.abs(x) < .09 && Math.abs(y) < .2 && ready(...ACT[act])) af = 0; } else {
      af += dt * 24; const [a, n] = ACT[act], i = Math.min(n - 1, Math.floor(af)), im = aseq.bm.get(a + i) || aseq.get(a + i); if (im && im !== cv._i) { cv._i = im; paint(im); } if (af >= n) { act = null; drawn = -1; x = y = tx = ty = 0; last = -1; blink = 1.4; } return; } }
    const k = reduce ? 1 : 1 - Math.pow(.0025, dt); x += (tx - x) * k; y += (ty - y) * k;
    if (!reduce && (blink -= dt) < 0) { shut = .13; blink = 2.2 + Math.random() * 3.4; if (Math.random() < .2) blink = .28; } shut -= dt;
    // hold the current view until the turn is clearly past half way, so he never flickers between two frames
    const fx = (x + 1) / 2 * (NX - 1), fy = (y + 1) / 2 * (NY - 1), ox = last < 0 ? fx : last % NX, oy = last < 0 ? fy : Math.floor(last / NX), ix = Math.abs(fx - ox) > .62 ? Math.round(fx) : Math.round(ox), iy = Math.abs(fy - oy) > .62 ? Math.round(fy) : Math.round(oy); last = iy * NX + ix;
    const want = last + (shut > 0 ? NX * NY : 0); seq.want(last + NX * NY); let im = seq.bm.get(want); if (!im) { seq.get(want); im = seq.bm.get(want) || seq.bm.get(last) || (drawn < 0 && seq.get(want)); } if (!im || drawn === want && im === cv._i) return; drawn = want; cv._i = im; seq.f = last;
    paint(im);
  }, '10% 0px');
  function paint(im) {
    const w = Math.min(W, H * AR), h = w / AR; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - w) / 2, H - h, w, h); LLFeather(g, (W - w) / 2, H - h, w, h, .14);
  }
})();
