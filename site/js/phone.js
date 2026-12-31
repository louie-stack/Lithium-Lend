// Phone behaviour: the conversation with Lix as a sheet you can drag down, the back button closing it, the keyboard, and the menu bar over the dark ending.
(() => {
  const mq = matchMedia('(max-width:760px) and (orientation:portrait)'), side = matchMedia('(max-height:500px) and (orientation:landscape)'), small = () => mq.matches || side.matches, root = document.documentElement, $ = s => document.querySelector(s); window.LLPhone = small;
  // what is really visible: the part of the screen the keyboard and the browser's bars leave free
  const vv = window.visualViewport, fit = () => { if (!vv || !root.classList.contains('has-ask')) return; root.style.setProperty('--vh', vv.height + 'px'); root.style.setProperty('--vt', vv.offsetTop + 'px'); root.classList.toggle('has-keys', innerHeight - vv.height > 140); };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  const scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.append(scrim); scrim.addEventListener('click', () => LixChat.close());
  let pushed = false, popping = false;
  addEventListener('ask', ({ detail: on }) => {
    const main = $('main'), nav = $('#nav'); if (on && !small()) return;
    if (on) { fit(); window.__lenis && __lenis.stop(); main.inert = nav.inert = true; if (!pushed) { pushed = true; history.pushState({ lix: 1 }, ''); } }
    else { main.inert = nav.inert = false; root.classList.remove('has-keys'); window.__lenis && __lenis.start(); if (pushed) { pushed = false; if (!popping) history.back(); } }
  });
  addEventListener('popstate', () => { if (!pushed) return; popping = true; LixChat.close(); popping = false; });
  [mq, side].forEach(m => m.addEventListener('change', () => { if (!small() && root.classList.contains('has-ask')) LixChat.close(); }));
  // the page behind must not move under your finger
  document.addEventListener('touchmove', e => { if (root.classList.contains('has-ask') && small() && e.cancelable && !e.target.closest('.ask__log')) e.preventDefault(); }, { passive: false });
  addEventListener('DOMContentLoaded', () => {
    // drag the sheet down by its top to put it away
    const ask = $('#ask'), top = ask && ask.querySelector('.ask__top'); let y0 = 0, t0 = 0, d = 0, drag = false; if (!top) return;
    top.addEventListener('touchstart', e => { if (!mq.matches || e.touches.length > 1) return; drag = true; y0 = e.touches[0].clientY; t0 = e.timeStamp; d = 0; }, { passive: true });
    top.addEventListener('touchmove', e => { if (!drag) return; d = Math.max(0, e.touches[0].clientY - y0); ask.style.transition = 'none'; ask.style.transform = `translateY(${d}px)`; scrim.style.opacity = Math.max(0, 1 - d / 420); }, { passive: true });
    const drop = e => { if (!drag) return; drag = false; ask.style.transition = ask.style.transform = scrim.style.opacity = ''; if (e.type === 'touchend' && (d > 110 || d > 30 && d / (e.timeStamp - t0) > .5)) LixChat.close(); }; top.addEventListener('touchend', drop); top.addEventListener('touchcancel', drop);
    // the menu bar turns dark over the dark ending
    const nav = $('#nav'), end = $('#end'), tint = () => { const r = end.getBoundingClientRect(); nav.classList.toggle('is-inv', small() && r.top < 30 && r.bottom > 30 && !nav.classList.contains('is-open')); };
    addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); $('#menuBtn').addEventListener('click', () => setTimeout(tint)); tint();
  });
})();
