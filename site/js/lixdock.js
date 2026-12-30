// Lix in the corner. He is there on every screen after the hero, looks at your cursor, offers one tip per part of the page,
// and when you pause the film he offers to explain the part you stopped on. Close him and he tucks into the edge until called.
(() => {
  if (!window.LixChat) return; const hover = matchMedia('(hover: hover)').matches, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = LLClamp;
  const S = 208, img = new Image(); img.src = (window.__LLDEV && window.__LLDEV.lixdock) || 'img/lixdock.webp';
  const el = document.createElement('aside'); el.className = 'dock'; el.setAttribute('aria-label', 'Lix, Lithium’s guide');
  el.innerHTML = `<div class="dock__b" role="status"><button type="button" class="dock__x" aria-label="Close tip"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button><p></p><div></div></div><button type="button" class="dock__l" aria-label="Ask Lix"><canvas width="${S}" height="${S}"></canvas></button><button type="button" class="dock__h" aria-label="Hide Lix"><svg viewBox="0 0 16 16"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>`;
  const phone = matchMedia('(max-width:760px) and (orientation:portrait)'), REST = 'Pause the film at any time and I’ll explain that part.', home = () => { el.classList.toggle('dock--in', phone.matches); (phone.matches ? document.getElementById('howF') : document.body).append(el); };
  home(); const cv = el.querySelector('canvas'), g = cv.getContext('2d'), bub = el.querySelector('.dock__b'), say = bub.querySelector('p'), acts = bub.querySelector('div'), hide = el.querySelector('.dock__h'), lix = document.getElementById('lix'), end = document.getElementById('end'), how = document.getElementById('how'), bar = document.querySelector('.how__bar'), vid = document.getElementById('howV');
  let x = 0, y = 0, tx = 0, ty = 0, T = 0, moved = -9, blink = 2, shut = 0, drawn = -1, tucked = sessionStorage.getItem('llTuck') === '1', timer = 0, on = false, nod = 0; const told = new Set(JSON.parse(sessionStorage.getItem('llTold') || '[]'));
  const tuck = v => { tucked = v; sessionStorage.setItem('llTuck', v ? '1' : '0'); el.classList.toggle('is-tucked', v); hide.setAttribute('aria-label', v ? 'Bring Lix back' : 'Hide Lix'); if (v) hush(); };
  const hush = () => { clearTimeout(timer); if (phone.matches) { say.textContent = REST; acts.innerHTML = ''; bub.inert = false; return; } bub.classList.remove('is-on'); bub.inert = true; };
  // one bubble: a line, up to three things to press, gone after a while unless it is about a paused film
  const tip = (text, btns = [], stay = 0) => { if (phone.matches ? !btns.length : tucked || !on || el.classList.contains('is-away') || document.documentElement.classList.contains('has-ask')) return; clearTimeout(timer); say.textContent = text; acts.innerHTML = ''; btns.forEach(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { hush(); f(); }); acts.append(b); }); bub.inert = false; bub.classList.add('is-on'); nod = .5; if (stay && !phone.matches) timer = setTimeout(hush, stay); return true; };
  const once = (k, ...a) => { if (told.has(k)) return; if (tip(...a)) { told.add(k); sessionStorage.setItem('llTold', JSON.stringify([...told])); } };
  const ask = q => [q, () => LixChat.ask(q)], topic = ch => LixChat.topics[ch];
  hush(); tuck(tucked);
  el.querySelector('.dock__x').addEventListener('click', hush); hide.addEventListener('click', () => tuck(!tucked));
  el.querySelector('.dock__l').addEventListener('click', () => { if (tucked && !phone.matches) return tuck(false); hush(); LixChat.open(); });
  if (hover) addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); moved = T; tx = clamp((e.clientX - r.left - r.width / 2) / (innerWidth * .5), -1, 1); ty = clamp((e.clientY - r.top - r.height / 2) / (innerHeight * .5), -1, 1); }, { passive: true });
  // the film tells him what is on screen
  addEventListener('how', ({ detail: d }) => {
    const t = topic(d.ch); if (d.kind === 'in') setTimeout(() => !document.getElementById('howV').paused && once('film', 'I’m Lix. Pause at any time and I’ll explain that part in more detail.', [], 7000), 1800);
    else if (d.kind === 'pause') tip(t.line, t.q.map(ask)); else if (d.kind === 'play' || d.kind === 'chapter') { if (acts.children.length) hush(); } else if (d.kind === 'end') tip('That’s all of it. Want to try some numbers?', [ask('How much can I borrow with 50 zkLTC?'), ask('How do I get started?')]); else if (d.kind === 'out') hush();
  });
  // where the page leaves no margin beside it, he also steps aside for the ending, and while the film slides in under him
  // he steps aside for his own section, but not while the film is still on screen (on phones the two overlap)
  const place = () => {
    if (phone.matches) { const r = el.getBoundingClientRect(); on = r.top < innerHeight && r.bottom > 0; el.classList.remove('is-away', 'on-film'); return; }
    const H = innerHeight, r = lix.getBoundingClientRect(), f = document.getElementById('howF').getBoundingClientRect(); on = scrollY > H * .8; const room = (innerWidth - f.width) / 2 > 112, away = r.top < H * .8 && r.bottom > H * .3 && f.bottom < H * .6 || !room && (end.getBoundingClientRect().top < H - 60 || f.top < H - 20 && f.top > H * .4), foot = document.querySelector('.foot').getBoundingClientRect().top < H * .82;
    el.classList.toggle('is-in', on); el.classList.toggle('is-away', away); if (away || !on || foot) hush(); // over the film he stands clear of its controls, and so does his bubble (on portrait screens the controls sit below the picture, so nothing moves)
    const c = bar.getBoundingClientRect(), over = c.top < vid.getBoundingClientRect().bottom - 10 && c.right > innerWidth - 340 && c.top < H && c.bottom > H - 320, at = over && c.bottom > H - 100 && f.top < H * .5, base = H - c.top + 8;
    el.classList.toggle('on-film', at); el.style.setProperty('--lift', base + 'px'); el.style.setProperty('--tip', (over && !at ? Math.max(0, base - (H <= 500 ? 96 : 122)) : 0) + 'px');
  };
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); phone.addEventListener('change', () => { home(); hush(); place(); }); place();
  let t0 = performance.now(); (function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.05, ((now || t0) - t0) / 1000); t0 = now || t0; if (!on || !img.complete || !img.naturalWidth || el.classList.contains('is-away')) return; T += dt; nod = Math.max(0, nod - dt);
    if (!reduce && T - moved > 3.5) { tx = Math.sin(T * .5) * .5; ty = Math.sin(T * .37) * .3; } const k = reduce ? 1 : 1 - Math.pow(.004, dt); x += (tx - x) * k; y += (ty - y + (nod ? .9 * Math.sin(nod * 12.6) : 0)) * k;
    if (!reduce && (blink -= dt) < 0) { shut = .13; blink = 2.4 + Math.random() * 3; } shut -= dt;
    const i = clamp(Math.round((x + 1) * 4), 0, 8), j = clamp(Math.round(y + 1), 0, 2) + (shut > 0 ? 3 : 0), id = j * 9 + i; if (id === drawn) return; drawn = id; g.clearRect(0, 0, S, S); g.drawImage(img, i * S, j * S, S, S, 0, 0, S, S);
  })();
})();
