// "Work out a loan": two sliders and what they mean. Same example price and limits as Lix's own sums (js/lixchat.js).
(() => {
  const el = document.getElementById('loan'); if (!el) return;
  const P = 43.23, MAX = .6, LIQ = .7, $ = id => document.getElementById(id), c = $('loanC'), d = $('loanD'), fmt = (n, f = 0) => n.toLocaleString('en-US', { minimumFractionDigits: f, maximumFractionDigits: f });
  const paint = () => {
    const ltc = +c.value, worth = ltc * P, most = Math.floor(worth * MAX), usd = Math.round(most * d.value / 1000), l = usd / worth, fall = 1 - l / LIQ;
    $('loanCo').textContent = fmt(ltc) + ' LTC'; $('loanDo').textContent = fmt(usd) + ' USDC'; $('loanW').textContent = 'Worth $' + fmt(worth); $('loanM').textContent = 'Up to ' + fmt(most) + ' USDC';
    $('loanL').textContent = fmt(l * 100) + '%'; $('loanP').textContent = usd ? '$' + fmt(usd / (ltc * LIQ), 2) : 'No loan'; $('loanF').textContent = usd ? fmt(Math.floor(fall * 100)) + '%' : 'No loan';
    el.style.setProperty('--l', l.toFixed(4)); c.style.setProperty('--v', (ltc - c.min) / (c.max - c.min)); d.style.setProperty('--v', d.value / 1000);
    c.setAttribute('aria-valuetext', fmt(ltc) + ' Litecoin'); d.setAttribute('aria-valuetext', fmt(usd) + ' USDC, ' + fmt(l * 100) + ' percent of the Litecoin’s value');
    el.q = usd ? `Borrow ${fmt(usd)} USDC against ${ltc} zkLTC` : `How much can I borrow with ${ltc} zkLTC?`;
  };
  d.value = Math.round(.4 / MAX * 1000); // the slider is a share of the limit, so the loan follows when the collateral changes
  [c, d].forEach(i => i.addEventListener('input', paint)); paint();
  // hand the same loan to Lix, in his chat above
  $('loanAsk').addEventListener('click', () => {
    const inp = $('lixIn'), form = $('lixForm'), desk = document.querySelector('.chat'), y = desk.getBoundingClientRect().top + scrollY - Math.max(84, (innerHeight - desk.offsetHeight) / 2);
    window.__lenis ? __lenis.scrollTo(y, { duration: .9 }) : scrollTo({ top: y }); inp.value = el.q; form.requestSubmit();
  });
})();
