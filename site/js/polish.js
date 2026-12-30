// Small interaction polish: smooth FAQ accordion (one open at a time) and the footer mark rising as you reach it.
(() => {
  const items = [...document.querySelectorAll('.faq__list details')];
  items.forEach(d => {
    const s = d.querySelector('summary'), p = d.querySelector('p');
    const wrap = document.createElement('div'); wrap.className = 'faq__ans'; p.replaceWith(wrap); wrap.appendChild(p);
    s.addEventListener('click', e => {
      e.preventDefault();
      const open = !d.open;
      if (open) {
        items.forEach(o => { if (o !== d && o.open) o.querySelector('summary').click(); });
        d.open = true; const h = wrap.scrollHeight;
        wrap.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.1,1)' });
      } else {
        const h = wrap.scrollHeight;
        const a = wrap.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
        a.onfinish = () => { d.open = false; };
      }
    });
  });
  const mk = document.querySelector('.foot__mark svg');
  if (mk) {
    const upd = () => { const r = mk.parentElement.getBoundingClientRect(); const k = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height * 1.6))); mk.style.setProperty('--rise', (30 - k * 22).toFixed(2) + '%'); };
    addEventListener('scroll', upd, { passive: true }); upd();
  }
})();
