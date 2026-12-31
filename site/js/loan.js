// "Work out a loan": two sliders and what they mean. Same example price and limits as Lix's own sums (js/lixchat.js).
(() => {
  const el = document.getElementById('loan'); if (!el) return;
  let P = 43.23; const MAX = .6, LIQ = .7, $ = id => document.getElementById(id), c = $('loanC'), d = $('loanD'), fmt = (n, f = 0) => n.toLocaleString('en-US', { minimumFractionDigits: f, maximumFractionDigits: f });
  const paint = () => {
    const ltc = +c.value, worth = ltc * P, most = Math.floor(worth * MAX), usd = Math.min(most, Math.round(most * d.value / 1000)), l = usd / worth, fall = 1 - l / LIQ;
    $('loanCo').textContent = fmt(ltc) + ' LTC'; $('loanDo').textContent = fmt(usd) + ' USDC'; $('loanW').textContent = 'Worth $' + fmt(worth); $('loanM').textContent = 'Up to ' + fmt(most) + ' USDC';
    $('loanL').textContent = fmt(l * 100) + '%'; $('loanP').textContent = usd ? '$' + fmt(usd / (ltc * LIQ), 2) : 'No loan'; $('loanF').textContent = usd ? fmt(Math.floor(fall * 100)) + '%' : 'No loan';
    el.style.setProperty('--l', l.toFixed(4)); c.style.setProperty('--v', (ltc - c.min) / (c.max - c.min)); d.style.setProperty('--v', d.value / 1000);
    c.setAttribute('aria-valuetext', fmt(ltc) + ' Litecoin'); d.setAttribute('aria-valuetext', fmt(usd) + ' USDC, ' + fmt(l * 100) + ' percent of the Litecoin’s value');
    el.q = usd ? `Borrow ${fmt(usd)} USDC against ${ltc} zkLTC` : `How much can I borrow with ${ltc} zkLTC?`;
  };
  d.value = Math.round(.4 / MAX * 1000); // the slider is a share of the limit, so the loan follows when the collateral changes
  [c, d].forEach(i => i.addEventListener('input', paint)); paint();
  window.LixLive && LixLive.on(k => { if (k === 'data' && Math.abs(LixLive.price - P) > .004) { P = LixLive.price; const n = $('loanN'); if (n) n.textContent = '$' + fmt(P, 2); el.classList.add('is-live'); paint(); } });
  // minus and plus beside each slider (phones): 5 LTC, or the next round 50 USDC. Hold to keep going
  const near = (i, dir) => { if (i === c) c.value = +c.value + 5 * dir; else { const most = Math.floor(c.value * P * MAX), now = most * d.value / 1000, to = dir > 0 ? Math.floor(now / 50 + 1.001) * 50 : Math.ceil(now / 50 - 1.001) * 50; d.step = 'any'; d.value = Math.max(0, Math.min(most, to)) / most * 1000; } paint(); };
  d.addEventListener('keydown', () => { d.step = 5; });
  el.querySelectorAll('[data-by]').forEach(b => { const i = $(b.dataset.for), by = +b.dataset.by; let t = 0, held = false; const stop = () => { clearInterval(t); clearTimeout(t); };
    b.addEventListener('pointerdown', () => { held = false; stop(); t = setTimeout(() => { held = true; t = setInterval(() => near(i, by), 90); }, 420); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(e => b.addEventListener(e, stop)); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { e.preventDefault(); if (held) { held = false; return; } near(i, by); }); });
  // hand the same loan to Lix, in his chat above
  $('loanAsk').addEventListener('click', () => {
    const inp = $('lixIn'), form = $('lixForm'), y = document.querySelector('.desk').getBoundingClientRect().top + scrollY - 84;
    window.__lenis ? __lenis.scrollTo(y, { duration: .9 }) : scrollTo({ top: y, behavior: 'smooth' }); inp.value = el.q; form.requestSubmit();
  });
})();
