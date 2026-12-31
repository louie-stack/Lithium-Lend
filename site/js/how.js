// "How Lithium works": one film with chapters. It grows to fill the screen as you reach it and plays muted with captions
// until you ask for sound. Pausing it, or moving between chapters, tells Lix what you are watching (js/lixdock.js).
(() => {
  const sec = document.getElementById('how'), D = window.LLHOW; if (!sec || !D) return;
  const $ = id => document.getElementById(id), fr = $('howF'), v = $('howV'), cap = $('howCap'), list = $('howCh'), play = $('howPlay'), cc = $('howCC'), snd = $('howSnd'), time = $('howT'), nav = document.getElementById('nav');
  const DEV = window.__LLDEV, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = LLClamp, phone = () => innerHeight > innerWidth;
  const small = () => Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 1500; if (DEV && DEV.fposter_how) v.poster = DEV.fposter_how;
  let loaded = false, wants = !reduce, seen = 0, capOn = true, last = -1, ci = -2, touched = false;
  const load = () => { if (loaded) return; loaded = true; v.src = DEV && DEV.film_how ? URL.createObjectURL(new Blob([Uint8Array.from(atob(DEV.film_how.split(',')[1]), c => c.charCodeAt(0))], { type: 'video/mp4' })) : small() ? 'video/how-720.mp4' : 'video/how.mp4'; };
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), at = t => { let i = 0; D.ch.forEach((c, n) => { if (t >= c[1] - .05) i = n; }); return i; };
  D.ch.forEach(([id, t, name], i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i></i><span>${name}</span>`; b.setAttribute('aria-label', `${name}, starts at ${mmss(t)}`); li.style.flexGrow = ((D.ch[i + 1] || [0, D.end])[1] - t).toFixed(1); li.append(b); list.append(li); b.addEventListener('click', () => { touched = true; seek(t + .02); }); });
  const lis = [...list.children], tell = kind => dispatchEvent(new CustomEvent('how', { detail: { kind, ch: D.ch[at(v.currentTime || 0)][0], paused: v.paused, t: v.currentTime } }));
  const go = () => { load(); return v.play().catch(() => {}); };
  const seek = t => { wants = true; load(); const f = () => { v.currentTime = t; if (wants) go(); }; v.readyState ? f() : v.addEventListener('loadedmetadata', f, { once: true }); };
  const toggle = () => { touched = true; if (v.paused && !(wants && v.readyState < 2 && loaded)) { wants = true; if (v.ended) v.currentTime = 0; go(); } else { wants = false; v.pause(); state(); tell('pause'); } };
  const sound = on => { v.muted = !on; sec.classList.toggle('has-sound', on); snd.setAttribute('aria-pressed', on); snd.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); if (on && !touched) seek(0); touched = touched || on; };
  play.addEventListener('click', toggle); $('howHit').addEventListener('click', toggle); snd.addEventListener('click', () => sound(v.muted));
  $('howGo').addEventListener('click', () => { touched = false; sound(true); });
  cc.addEventListener('click', () => { capOn = !capOn; cc.setAttribute('aria-pressed', capOn); cap.classList.toggle('is-off', !capOn); });
  // full screen: turned sideways where the phone allows it. iPhones use their own player, so the captions go along as a text track
  const cues = document.createElement('track'); cues.kind = 'captions'; cues.label = 'English'; cues.srclang = 'en'; cues.src = (DEV && DEV.cues_how) || 'video/how.vtt'; v.append(cues); cues.track.mode = 'disabled';
  v.addEventListener('webkitbeginfullscreen', () => { cues.track.mode = capOn ? 'showing' : 'disabled'; }); v.addEventListener('webkitendfullscreen', () => { cues.track.mode = 'disabled'; });
  $('howFull').addEventListener('click', () => {
    load(); if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (fr.requestFullscreen) { Promise.resolve(fr.requestFullscreen()).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); return; }
    if (!v.webkitEnterFullscreen) return; const f = () => { try { v.webkitEnterFullscreen(); } catch (e) { /* not ready yet: the next tap does it */ } }; cues.track.mode = capOn ? 'showing' : 'disabled'; v.readyState ? f() : v.addEventListener('loadedmetadata', f, { once: true });
  });
  // back from full screen: the phone may have been turned on the way, so return to the film
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && matchMedia('(hover:none)').matches) setTimeout(() => { const y = LLFilm.y(); window.__lenis ? __lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }, 450); });
  // keys work while the film fills the screen, unless you are typing
  addEventListener('keydown', e => { if (!sec.classList.contains('is-full') || /INPUT|TEXTAREA|BUTTON|A|SUMMARY/.test(document.activeElement.tagName)) return; if (e.key === 'k' || e.key === 'K') toggle(); else if (e.key === 'm' || e.key === 'M') sound(v.muted); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { touched = true; seek(clamp(v.currentTime + (e.key === 'ArrowRight' ? 5 : -5), 0, D.end - .1)); } });
  const state = () => { const p = v.paused; sec.classList.toggle('is-paused', p); play.setAttribute('aria-label', p ? 'Play' : 'Pause'); $('howHit').setAttribute('aria-label', p ? 'Play' : 'Pause'); };
  ['play', 'pause'].forEach(e => v.addEventListener(e, state)); v.addEventListener('playing', () => { sec.classList.add('has-begun'); tell('play'); }); v.addEventListener('ended', () => { wants = false; state(); tell('end'); }); state();
  const paint = () => {
    const t = v.currentTime || 0, i = at(t); time.textContent = mmss(t) + ' / ' + mmss(D.end);
    lis.forEach((li, n) => { const a = D.ch[n][1], b = (D.ch[n + 1] || [0, D.end])[1]; li.style.setProperty('--p', clamp((t - a) / (b - a)).toFixed(4)); if (i !== last) { li.classList.toggle('is-on', n === i); n === i ? li.firstChild.setAttribute('aria-current', 'step') : li.firstChild.removeAttribute('aria-current'); } });
    if (i !== last) { last = i; if (sec.classList.contains('has-begun')) tell('chapter'); }
    const k = D.cap.findIndex(c => t >= c[0] && t < c[1]); if (k !== ci) { ci = k; cap.textContent = k < 0 ? '' : D.cap[k][2]; }
  };
  // someone is waiting for the film: the scroll animations' frames let it through first (js/seq.js)
  window.LLHold = () => !!seen && loaded && wants && v.readyState < 3 && !v.error;
  // the start of the film is fetched as soon as the top of the page is in, so it is ready when you jump to it
  const early = () => setTimeout(() => { if (!window.__cubeReady && performance.now() < 6000 && !loaded) { early(); return; } if (loaded || (navigator.connection || {}).saveData) return; v.preload = 'metadata'; load(); }, 600); document.readyState === 'complete' ? early() : addEventListener('load', early, { once: true }); setTimeout(early, 2500);
  ['waiting', 'stalled', 'seeking', 'loadstart'].forEach(e => v.addEventListener(e, () => sec.classList.toggle('is-wait', wants && v.readyState < 3))); ['playing', 'pause', 'seeked', 'canplay'].forEach(e => v.addEventListener(e, () => sec.classList.remove('is-wait')));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { v.preload = 'auto'; load(); o.disconnect(); } }, { rootMargin: '120% 0px' }).observe(sec);
  // the controls fade once you leave them alone for a moment, and come back with any movement
  let calm = 0; const root = document.documentElement, wake = () => { calm = 0; root.classList.remove('film-idle'); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, wake, { passive: true }));
  const pin = fr; // the frame keeps the page's column; the menu steps aside while the two would overlap
  LLLoop(sec, dt => {
    const r = sec.getBoundingClientRect(), H = innerHeight, fb = fr.getBoundingClientRect();
    const p = pin.getBoundingClientRect(), vis = Math.max(0, Math.min(H, p.bottom) - Math.max(0, p.top)) / Math.min(H, p.height), full = !phone() && fb.top < 84 && fb.bottom > H * .5; sec.classList.toggle('is-full', full); nav.classList.toggle('is-film', full && !nav.classList.contains('is-open'));
    if (vis > .62 && !seen) { seen = 1; if (wants) go(); tell('in'); } else if (vis < .3 && seen) { seen = 0; wake(); if (!v.paused) v.pause(); tell('out'); }
    calm += dt; root.classList.toggle('film-idle', calm > 2.6 && full && !v.paused && !fr.contains(document.activeElement && document.activeElement.matches(':focus-visible') ? document.activeElement : null));
    if (loaded) paint();
  }, '40% 0px'); paint();
  window.LLFilm = { y: () => { const b = fr.getBoundingClientRect(), nb = phone() ? (innerWidth > 700 ? 90 : 80) : 0; return b.top + scrollY - (phone() ? nb : Math.max(8, (innerHeight - b.height) / 2)); }, seek: id => { const c = D.ch.find(c => c[0] === id); if (!c) return; touched = true; const y = LLFilm.y(); window.__lenis ? __lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y }); seek(c[1] + .02); } };
})();
