(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap && window.ScrollTrigger;
  if (G) gsap.registerPlugin(ScrollTrigger);

  // smooth scroll
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    if (G) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }

  // nav
  const nav = $('#nav'), sheet = $('#sheet'), menuBtn = $('#menuBtn');
  const setMenu = open => { nav.classList.toggle('is-open', open); sheet.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); sheet.setAttribute('aria-hidden', !open); sheet.inert = !open; lenis && (open ? lenis.stop() : lenis.start()); };
  sheet.inert = true; addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  const go = href => { const el = $(href); if (!el) return; lenis ? lenis.scrollTo(href === '#how' && window.LLFilm ? LLFilm.y() : el, { offset: href === '#lix' ? -20 : 0 }) : el.scrollIntoView({ behavior: 'smooth' }); };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const h = a.getAttribute('href'); if (h.length < 2) return; e.preventDefault(); setMenu(false); go(h); }));
  const spots = $$('.nav__links a[href^="#"]').map(a => ({ a, el: $(a.getAttribute('href')) }));
  const navState = () => {
    nav.classList.toggle('is-scrolled', scrollY > 30);
    // the link for the chapter you are in
    let on = null; spots.forEach(s => { if (s.el.getBoundingClientRect().top < innerHeight * .45) on = s; }); if ($('#end').getBoundingClientRect().top < innerHeight * .45) on = null;
    spots.forEach(s => s === on && scrollY > innerHeight * .8 ? s.a.setAttribute('aria-current', 'true') : s.a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', navState, { passive: true }); navState();

  // range fill helper
  $$('input[type=range]').forEach(r => { const f = () => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); r.addEventListener('input', f); f(); });

  // hero word: one span per letter, sized so the word runs edge to edge
  const hw = $('#heroWord');
  hw.innerHTML = hw.textContent.trim().split(' ').map(w => '<span class="wd">' + [...w].map(ch => '<span class="ch">' + ch + '</span>').join('') + '</span>').join('<span class="sp"></span>');
  const chars = $$('#heroWord .ch');
  const fitWord = () => {
    const stack = innerWidth < 760 && innerHeight > 500; hw.classList.toggle('is-stack', stack); hw.style.fontSize = '100px';
    const last = stack ? chars[6] : chars[chars.length - 1];
    const w = last.getBoundingClientRect().right - chars[0].getBoundingClientRect().left;
    hw.style.fontSize = (100 * $('#lix .wrap').querySelector('.desk').clientWidth / w) + 'px';
  };
  // reticle: three points that trail the cursor across the stage, like the reference's markers
  const ret = document.createElement('div'); ret.className = 'hero__ret'; ret.innerHTML = '<i></i><i></i><i></i>'; $('#hero').appendChild(ret);
  let rx = innerWidth * .7, ry = innerHeight * .4, rtx = rx, rty = ry;
  $('#hero').addEventListener('pointermove', e => { const b = $('#hero').getBoundingClientRect(); rtx = e.clientX - b.left; rty = e.clientY - b.top; ret.classList.add('is-on'); });
  $('#hero').addEventListener('pointerleave', () => ret.classList.remove('is-on'));
  (function rl() { rx += (rtx - rx) * .12; ry += (rty - ry) * .12; ret.style.transform = 'translate(' + rx + 'px,' + ry + 'px) rotate(' + (performance.now() / 40 % 360) + 'deg)'; requestAnimationFrame(rl); })();
  fitWord(); document.fonts.ready.then(fitWord); addEventListener('resize', fitWord);
  // nav stays off-stage while the hero owns the screen
  // and through the push into its window
  const heroNav = () => { nav.classList.toggle('is-hero', scrollY < innerHeight * .8 && !nav.classList.contains('is-open')); };
  addEventListener('scroll', heroNav, { passive: true }); heroNav();

  // boot: a short system start-up, then the object drops onto the floor
  const boot = $('#boot');
  const seen = sessionStorage.getItem('llBoot') === '1';
  const scramble = (el, txt, dur) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; const t0 = performance.now(); (function f() { const p = Math.min(1, (performance.now() - t0) / dur); const k = Math.floor(txt.length * p); el.textContent = txt.slice(0, k) + [...txt.slice(k)].map(ch => ch === ' ' || ch === '.' ? ch : A[Math.random() * 36 | 0]).join(''); if (p < 1) requestAnimationFrame(f); })(); };
  const type = (el, txt, dur) => new Promise(res => { let i = 0; const step = dur / txt.length; const id = setInterval(() => { el.textContent = txt.slice(0, ++i); if (i >= txt.length) { clearInterval(id); res(); } }, step); });
  const reveal = () => {
    document.documentElement.classList.add('is-booted');
    window.__introGo = true; window.__dropHero && window.__dropHero();
    if (!G || reduce) return;
    gsap.from('.hero__arcs .arc', { scale: .9, opacity: 0, rotate: -8, duration: 2.6, ease: 'expo.out', delay: .4 });
    gsap.from('.hero__arcs .hz', { opacity: 0, duration: 1.5, delay: .9 });
    gsap.from('.hero__cta', { opacity: 0, y: 14, duration: 1.2, ease: 'expo.out', delay: 1.25 });
    gsap.from('.hero__fine', { opacity: 0, duration: 1.4, ease: 'power2.out', delay: 1.4 });
  };
  const runBoot = async () => {
    if (reduce || seen || !G) { boot.remove(); reveal(); return; }
    lenis && lenis.stop();
    const bars = $$('.boot__bar i'), left = $('#bootLeft');
    gsap.from('.boot__panel', { opacity: 0, scale: .8, duration: 1.4, ease: 'expo.out', stagger: .15 });
    gsap.to('.boot__panel--a', { x: 40, y: -18, duration: 3.2, ease: 'none' });
    gsap.to('.boot__panel--b', { x: -30, y: -24, duration: 3.2, ease: 'none' });
    gsap.to('.boot__panel--c', { x: -20, y: 14, duration: 3.2, ease: 'none' });
    scramble(left, 'MAPPING COLLATERAL...', 1600);
    bars.forEach((b, i) => setTimeout(() => b.classList.add('on'), 300 + i * 150));
    await type($('#bootType'), 'ENTER LITHIUM', 900);
    await new Promise(r => setTimeout(r, 1100));
    sessionStorage.setItem('llBoot', '1');
    gsap.to(boot, { opacity: 0, duration: .7, ease: 'power2.inOut', onComplete: () => { boot.remove(); lenis && lenis.start(); } });
    setTimeout(reveal, 250);
  };
  // wait for the 3D stage (or 2.5 s) before starting
  const t0 = performance.now();
  (function wait() { if (window.__cubeReady || performance.now() - t0 > 2500) { document.documentElement.classList.remove('is-loading'); runBoot(); } else requestAnimationFrame(wait); })();

  if (!G || reduce) return;

  // hero copy drifts and fades as the cube rises
  gsap.to('.hero__ui', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: '+=' + innerHeight * .22, scrub: true } });
  // the big type never fades: it stays solid and leaves with the page
  gsap.to('.hero__word', { y: () => -innerHeight * .5, ease: 'none', scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: () => '+=' + innerHeight * .5, scrub: true, invalidateOnRefresh: true } });
  gsap.to('.hero__arcs .arc', { scale: 1.25, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: '+=' + innerHeight * .5, scrub: true } });

  // generic reveals
  const rv = (sel, opts = {}) => $$(sel).forEach(el => gsap.from(el, { y: 14, opacity: 0, duration: .9, ease: 'expo.out', ...opts, scrollTrigger: { trigger: el, start: 'top 88%' } }));
  $$('.h2').filter(h => !h.closest('.mach, .vault, .end')).forEach(h => gsap.from(h, { y: 16, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
  rv('.lead, .prod__card, .base__n', { delay: .1 });

  $$('.base__l').forEach(l => gsap.from(l.children, { y: 14, opacity: 0, duration: .9, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 84%' } }));
  gsap.from('.faq__list details', { y: 20, opacity: 0, duration: 1, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: '.faq__list', start: 'top 88%' } });

})();
