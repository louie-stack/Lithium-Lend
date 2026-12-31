// Lix's conversation, and what happens around him. He himself is live 3D (lix3d.js, reached through window.LixBody); flat() below is the stand-in where 3D is not available.
(() => {
  const sec = document.getElementById('lix'), poke = document.getElementById('lixPoke'); if (!sec || !poke) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches, clamp = LLClamp; let body = null; const play = n => body && body.play(n), $ = id => document.getElementById(id);
  addEventListener('lixready', () => { body = window.LixBody; sec.classList.add('is-live'); }); addEventListener('lixflat', () => { body = flat(); });
  const inp = $('lixIn'), form = $('lixForm'), box = $('lixA'), picks = $('lixQ'), at = (el, k) => body && body.at(el, k), hint = $('lixHint'), wait = ms => new Promise(f => setTimeout(f, ms));
  inp.addEventListener('focus', () => at(inp, .1)); inp.addEventListener('input', () => body && (body.type || body.at)(inp, Math.min(.9, .06 + inp.value.length * .022)));
  form.addEventListener('submit', e => { e.preventDefault(); const q = inp.value.trim(); if (!q) { inp.focus(); return; } inp.value = ''; inp.blur(); say(q); });
  // one thing at a time: what you asked, what he says, and two or three things to press next. The last answer leaves when the next one comes
  let turn = 0; const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  picks.addEventListener('pointermove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) picks.classList.add('is-warm'); }); const offer = L => { picks.innerHTML = ''; picks.classList.remove('is-warm'); (L || []).slice(0, 3).forEach(t => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => say(t)); b.addEventListener('pointerenter', () => body && body.hover && body.hover(b)); picks.append(b); }); };
  const put = (q, r) => {
    box.innerHTML = ''; if (q) box.append(el('p', 'talk__q', q)); const a = el('p', 'talk__a' + (r.text.length > 105 ? ' is-long' : '')); a.setAttribute('aria-label', r.text); const W = r.text.split(' '), ms = Math.min(45, 700 / W.length);
    W.forEach((w, i) => { const s = el('span', '', w); s.setAttribute('aria-hidden', 'true'); s.style.animationDelay = i * ms + 'ms'; a.append(s, i < W.length - 1 ? ' ' : ''); }); box.append(a); const end = W.length * ms + 120;
    if (r.ask) { const k = el('p', 'talk__ask', r.ask); k.style.animationDelay = end + 'ms'; box.append(k); } if (r.href) { const l = el('a', 'talk__l', 'Docs'); l.href = 'https://www.lithiumlend.com' + r.href; l.target = '_blank'; l.rel = 'noopener'; l.style.animationDelay = end + 'ms'; box.append(l); }
    offer(r.more); return a;
  };
  put('', { text: 'Hey, I’m Lix.', more: ['How much can I borrow with 50 LTC?', 'What’s Litecoin worth?', 'Surprise me'] });
  const show = (q, r) => { const a = put(q, r); body && (body.talk || body.at)(a, r.text, r.act); };
  const tells = r => { if (!r) return; ++turn; show('', r); };
  let helloed = false; window.LixLive && LixLive.on(k => { if (k !== 'data') return; if (helloed) return tells(LixMind.hit()); helloed = true; LixMind.hello().then(r => { if (r && !turn) { const go = () => !turn && tells(r); body && body.live ? setTimeout(go, 6500) : addEventListener('lixready', () => setTimeout(go, 7000), { once: true }); } }); });
  const say = async q => {
    const id = ++turn; if (hint) hint.classList.add('is-gone'); const raw = q; q = q.replace(/0x([0-9a-f]{4})[0-9a-f]{32}([0-9a-f]{4})/i, '0x$1…$2'); box.innerHTML = ''; box.append(el('p', 'talk__q', q)); const w = el('div', 'talk__w'); w.innerHTML = '<i></i><i></i><i></i>'; box.append(w); picks.querySelectorAll('button').forEach(b => { b.disabled = true; }); body && (body.think || body.at)(w);
    // on a phone he has to be in the picture to answer
    const d = sec.querySelector('.desk').getBoundingClientRect(), top = d.top + scrollY - 76; if (innerWidth < 761 && innerHeight > innerWidth && (d.top < 40 || d.top > innerHeight * .4)) window.__lenis ? __lenis.scrollTo(top, { duration: .7 }) : scrollTo({ top, behavior: 'smooth' });
    const [r] = await Promise.all([LixChat.answer(raw), wait(reduce ? 0 : /^(rock|paper|scissors)$/i.test(q) ? 120 : 950)]); if (id !== turn) return;
    if (r.late && body && body.live && !reduce) { body.talk(w, '', r.act); await wait(r.late); if (id !== turn) return; put(q, r); } else show(q, r);
    inp.placeholder = r.fill ? '0x…' : 'Ask Lix'; if (r.fill && hover) inp.focus({ preventScroll: true });
  };
  poke.addEventListener('click', () => { if (body && !body.live) play('hop'); });
  // one quiet line under him, until you have touched him once or twice, or asked him something
  const TRY = hover ? ['Move your cursor. He’ll hunt it', 'Hold him to pick him up'] : ['Tap the floor. He’ll go there', 'Hold him to pick him up'], done = new Set(); let now = 0;
  if (hint) { hint.textContent = TRY[0]; window.LixHint = id => { const n = /lift|shake|pull/.test(id) ? 1 : /catch|come|pet/.test(id) ? 0 : -1; if (n < 0 || done.has(n)) return; done.add(n); hint.classList.add('is-out'); const left = [0, 1].find(i => !done.has(i)); if (left === undefined) return; setTimeout(() => { hint.textContent = TRY[left]; hint.classList.remove('is-out'); }, 2600); }; }
  // no 3D here: 17 x 5 rendered head turns (blender/lixlook.py), each also with eyes shut, and two rendered actions
  function flat() {
  const cv = document.getElementById('lixCv'), g = cv.getContext('2d'), NX = 17, NY = 5, AR = 900 / 1000;
    const seq = new LLSeq('lk', NX * NY * 2, 9); let W = 1, H = 1, D = 1, tx = 0, ty = 0, x = 0, y = 0, T = 0, blink = 2.4, shut = 0, last = -1, moved = -9, drawn = -1;
    seq.start();
    const size = () => { D = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); seq.size(Math.min(W, H * AR) * D, 900); drawn = -1; }; size(); new ResizeObserver(size).observe(cv);
    // look at a point on screen: measured from between his eyes
    const lookAt = (px, py) => { const r = cv.getBoundingClientRect(), cx = r.left + r.width * .5, cy = r.top + r.height * .36; tx = clamp((px - cx) / (innerWidth * .42), -1, 1); ty = clamp((py - cy) / (innerHeight * .5), -1, 1); };
    if (hover) addEventListener('pointermove', e => { moved = T; lookAt(e.clientX, e.clientY); }, { passive: true });
  // press him: he hops (or waves), then asks what you want to know. Rendered takes that begin and end on his centre pose (blender/lixact.py)
    const ACT = { hop: [0, 36], wave: [36, 48] }, aseq = new LLSeq('la', 84, 6); let act = null, af = 0, greeted = false; const ready = (a, n) => { aseq.get(a); for (let i = a; i < a + n; i++) if (!aseq.blobs[i]) return false; return aseq.bm.has(a); };
    const hop = n => { if (reduce || act) return; aseq.start(); act = n; af = -1; };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !greeted) { greeted = true; hop('wave'); } }, { threshold: .7 }).observe(cv);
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
    return { at(el, k = .4) { const r = el.getBoundingClientRect(); moved = T + 2; lookAt(r.left + r.width * k, r.top + r.height / 2); }, play: hop };
  }
})();
