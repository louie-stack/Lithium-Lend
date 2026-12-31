// Ask Lix: a small guide in Lithium's own voice. Answers come from the page's facts, plain loan maths, and Lithium's public docs.
// Everything runs in the browser. The only thing ever sent is a wallet address someone asks about, to LitVM's public network (js/lixlive.js). To use Lithium's hosted assistant instead, set
// window.LIX_ASK = async question => ({ text, href }) before this script; it is tried first.
(() => {
  const LV = window.LixLive, MAX = .6, LIQ = .7, DOC = 'https://www.lithiumlend.com', fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), pct = n => fmt(n * 100, n * 100 % 1 ? 1 : 0) + '%';
  const num = s => { const m = /([\d][\d,]*\.?\d*)\s*(k|m)?/i.exec(s || ''); return m ? parseFloat(m[1].replace(/,/g, '')) * ({ k: 1e3, m: 1e6 }[(m[2] || '').toLowerCase()] || 1) : NaN; };
  let last = null; // the loan being talked about, so follow-up questions work
  const maths = q => {
    const on = LV && LV.live, P = on ? LV.price : 43.23, eg = on ? '' : ` Example price: $${fmt(P, 2)}.`, big = (v, post) => ({ t: 'data', d: { k: 'num', v, post, dp: v < 100 && v % 1 ? 1 : 0 } }), bar = (v, from) => ({ t: 'data', d: { k: 'loan', v, from } }), share = x => fmt(x * 100, x * 100 < 10 ? 1 : 0) + '%', again = /^(and|what about|how about|or|with|at)\b/i.test(q) && last && last.k;
    const ltc = num((/([\d][\d,.]*\s*k?)\s*(?:zk)?-?(?:ltc|litecoins?)\b/i.exec(q) || [])[1]), usd = num((/\$\s*([\d][\d,.]*\s*k?)/i.exec(q) || /([\d][\d,.]*\s*k?)\s*(?:usdc|usdt|dollars?|usd)\b/i.exec(q) || [])[1]);
    const drop = +(/(\d+(?:\.\d+)?)\s*(?:%|percent)/i.exec(q) || [])[1] || (/\bhal(f|ves?)\b/i.test(q) ? 50 : NaN), falls = /drop|fall|fell|crash|down|dump|lose|decline|dip|halve/i.test(q), D = 'What if the price drops 30%?', S = 'What’s a safe amount?';
    // how much can I borrow and still get through a fall of so much
    if (/surviv|withstand|\bsafe(ly)? (amount|loan|borrow)|a safe\b|can i safely|sleep/i.test(q)) { const c = ltc || (last && last.c) || 100, x = drop && drop < 100 ? drop / 100 : .5, l = Math.min(MAX, LIQ * (1 - x)), v = Math.floor(c * P * l); last = { c, d: v }; return { act: big(v, 'USDC'), text: `With ${fmt(c)} LTC, borrow under ${fmt(v)} USDC to get through a ${fmt(x * 100)}% fall, before interest.${eg}`, href: '/docs/risk', more: [D, 'How do I avoid liquidation?'] }; }
    if (falls && drop && drop < 100) { const c = ltc || (last && last.c) || 100, d = usd || (last && last.d) || Math.round(c * P * .45), a = d / (c * P), b = a / (1 - drop / 100), own = ltc || usd || last; last = { c, d }; return { act: bar(b, a), text: `${own ? 'Your loan goes' : 'A loan goes'} from ${share(a)} to ${share(b)}. ${b > LIQ ? 'Past 70%, it can be liquidated.' : b > MAX ? 'Close to the 70% line.' : 'Still under the 70% line.'}`, href: '/docs/risk', more: [S, 'How do I avoid liquidation?'] }; }
    // "I have $5,000 of Litecoin": the dollar figure is the collateral, not the loan
    if (!ltc && usd && /(of|in) (my )?(zk)?-?(ltc|litecoins?)\b/i.test(q)) { last = { c: usd / P, d: Math.round(usd * .45), k: 1 }; return { act: big(usd * MAX, 'USDC'), text: `Up to ${fmt(usd * MAX)} USDC. Borrowing less is safer.`, href: '/docs/borrow-usdc', more: [D, S] }; }
    if ((/borrow|loan/i.test(q) || again) && ltc && usd) { const l = usd / (ltc * P); last = { c: ltc, d: Math.min(usd, Math.floor(ltc * P * MAX)), k: 1 }; return { act: bar(Math.min(l, .999)), text: l > MAX ? `That’s too much. The most is ${fmt(ltc * P * MAX)} USDC.${eg}` : `That’s ${share(l)} of its value. It can be liquidated below $${fmt(usd / (ltc * LIQ), 2)}.${eg}`, href: '/docs/borrow-usdc', more: [D, S] }; }
    if ((/borrow|loan/i.test(q) || again || /^i('ve| have|'ve got| have got| own| hold)\b/i.test(q)) && ltc) { last = { c: ltc, d: Math.round(ltc * P * .45), k: 1 }; return { act: big(ltc * P * MAX, 'USDC'), text: `Up to ${fmt(ltc * P * MAX)} USDC. Borrowing less is safer.${eg}`, href: '/docs/borrow-usdc', more: [D, S] }; }
    if (/borrow|loan/i.test(q) && usd && /need|how much|collateral/i.test(q)) return { act: big(usd / MAX / P, 'LTC'), text: `At least ${fmt(usd / MAX / P, 1)} LTC. More is safer.${eg}`, href: '/docs/borrow-usdc', more: [D] };
    const rate = (r, w) => ({ act: { t: 'data', d: { k: 'num', v: usd * r, pre: '$', dp: usd * r < 1000 ? 2 : 0 } }, text: `About $${fmt(usd * r, 2)} a year at ${on ? 'today’s' : 'the docs’ example'} ${fmt(r * 100, 1)}%. It moves with demand.`, href: '/docs/rates', more: ['Why do rates change?', w] });
    if (/\b(pay|cost|owe|borrow)/i.test(q) && /interest|cost|rate/i.test(q) && usd) return rate(on ? LV.m.usdc.br : .0582, 'How do I repay?');
    if (/earn|supply|lend|interest/i.test(q) && usd) return on && LV.m.usdc.sr < .0005 ? { text: 'Almost nothing right now. Hardly anyone is borrowing USDC.', href: '/docs/rates', more: ['Why do rates change?', 'What are the rates?'] } : rate(on ? LV.m.usdc.sr : .0288, 'Can I withdraw any time?');
  };
  // [pattern, answer, docs page, follow-ups]
  const B50 = 'How much can I borrow with 50 LTC?', D30 = 'What if the price drops 30%?', KNOW = [
    [/^(hi|hey|hello|yo|gm|sup|howdy|meow)\b/i, 'Hey. Ask me anything.', null, [B50, 'Surprise me']],
    [/who are you|what are you|are you (a |an )?(cat|robot|bot|ai|real|human|lynx)|your name|who (are|made|built) (you|this)|what is lix/i, 'I’m Lix, Lithium’s robot lynx.', null, ['What can you do?', 'Surprise me']],
    [/(ltc|litecoin).*(to zero|crash|collapse|tank)/i, 'Loans get liquidated on the way down, starting with the most stretched.', '/docs/risk', ['What if the price drops 50%?', 'How do I avoid liquidation?']],
    [/why.*(60|sixty)|(60|sixty)\s*(%|percent)/i, 'It leaves a cushion. You borrow up to 60%, and liquidation starts above 70%.', '/docs/risk', [D30, B50]],
    [/why.*borrow.*(instead|sell)|instead of sell|not (just )?sell/i, 'Sell, and your Litecoin is gone. Borrow, and it comes back when you repay.', '/docs/borrow-usdc', [B50, 'What are the risks?']],
    [/vault.*(different|differ|versus|vs|instead)|(different|difference).*vault/i, 'Same market. The vault runs it for you and keeps 10% of the interest.', '/docs/faq', ['Can I withdraw any time?', 'What is the vault?']],
    [/vault.*(charge|fee|cost|take|keep)/i, '10% of the interest it earns. Nothing to deposit or withdraw.', '/docs/vaults', ['What is the vault?', 'Can I withdraw any time?']],
    [/who (pays|sets)|where.*interest.*(come|go|from)/i, 'Borrowers pay it, and lenders receive it. Demand sets the rate.', '/docs/rates', ['How is the rate set?', 'What are the rates?']],
    [/what is.*compound|compound (iii|3|three)|comet/i, 'The lending system Lithium is built on. It has run on Ethereum for years.', '/docs/security', ['Has it been audited?', 'Where do prices come from?']],
    [/approve|sign|permission|custody|keys/i, 'Your wallet asks before anything moves, and only for the amount you typed.', '/docs/security', ['Has it been audited?', 'How do I connect my wallet?']],
    [/get(ting)? started|where do i start|how do i (start|begin|use)|first step/i, 'Connect a wallet, get free test tokens, then lend or borrow.', '/docs/architecture', ['How do I get test USDC?', 'How do I connect my wallet?']],
    [/\bfees?\b|charge|what does it cost/i, 'Small network fees, paid in zkLTC. Borrowers also pay interest.', '/docs/vaults', ['What are the rates?', 'What is the vault?']],
    [/thank|thanks|cheers|\bty\b/i, 'Any time.', null, ['Surprise me']],
    [/should i|good idea|worth it|financial advice|recommend|best (token|coin)|price prediction|will (ltc|litecoin|zkltc) (go|rise|moon)/i, 'That’s your call. I can show you how a loan behaves if the price falls.', '/docs/risk', [D30, 'What’s a safe amount?']],
    [/scam|legit|rug|trust you/i, 'It runs on free test tokens, so nothing of value is at stake. It isn’t audited yet.', '/docs/security', ['Has it been audited?']],
    [/audit|safe|secure|hack|trust/i, 'Not audited yet. That comes before mainnet, so for now it’s test tokens only.', '/docs/security', ['What are the risks?', 'When is mainnet?']],
    [/before mainnet|mainnet|launch date|when (does|is|will)/i, 'No date yet. An audit comes first.', '/docs/security', ['Has it been audited?']],
    [/\b(lose|losing|loss|risk)/i, 'If a loan passes 70%, you can lose most of the Litecoin behind it.', '/docs/risk', ['How do I avoid liquidation?', D30]],
    [/\bcaps?\b|deposit limit/i, 'Each dollar market takes up to 1,000 zkLTC as collateral, across everyone.', '/docs/collateral-caps', ['How do I borrow?']],
    [/watch|view|see.*(wallet|address)|another wallet/i, 'Paste a public address here and I’ll read it.', '/docs/dashboard', ['How do I connect my wallet?']],
    [/reserve/i, 'The market’s own cushion, for debts that collateral doesn’t cover.', '/docs/risk', ['What happens if I am liquidated?']],
    [/avoid|prevent|stay safe|protect|safer/i, 'Borrow less. If the price falls, repay some or add more Litecoin.', '/docs/risk', ['What’s a safe amount?', D30]],
    [/liquidat/i, 'Past 70%, the market takes your Litecoin to clear the debt. You keep only what’s left.', '/docs/risk', ['How do I avoid liquidation?', D30]],
    [/ltv|loan.to.value|collateral factor|(max|maximum|limit).*(borrow)|how much can i borrow/i, 'Up to 60% of what your Litecoin is worth. How much do you have?', '/docs/risk', [B50, 'What’s a safe amount?']],
    [/oracle|price feed|\bdia\b|(price|priced).*(decided|set|come|calculated|from|work)|where.*price/i, 'From DIA price feeds. Anything over an hour old is rejected.', '/docs/oracles', ['What’s Litecoin worth?']],
    [/tokens?.*(value|worth)|real money|worth anything|(cost|free)\b/i, 'No real money. Everything here is test tokens with no value.', '/docs/faucet', ['How do I get test USDC?']],
    [/what.*utili[sz]ation/i, 'How much of a pool is borrowed. The higher it is, the higher the rates.', '/docs/rates', ['Show me the pools', 'Why do rates change?']],
    [/vault|lvzkltc|shares?\b/i, 'Put zkLTC in and it’s lent for you. Your share grows as borrowers pay interest.', '/docs/vaults', ['What does the vault charge?', 'Can I withdraw any time?']],
    [/withdraw|take out|get (my )?(money|funds) (out|back)|redeem/i, 'Yes, as long as the pool has enough free. If not, you wait for repayments.', '/docs/withdraw-usdc', ['Show me the pools', 'How do I repay?']],
    [/repay|pay (it |my loan )?back|close.*loan/i, 'Any time, in part or in full. Clear it and all your Litecoin unlocks.', '/docs/repay-usdc', ['Can I withdraw any time?']],
    [/faucet|test (usdc|token|money)|get (some )?(usdc|zkltc|tokens)|no (gas|money)/i, 'The faucet gives you 100 test USDC and 100 test USDT a day.', '/docs/faucet', ['How do I connect my wallet?', 'How do I get started?']],
    [/connect|wallet|metamask|rabby|network|chain id|rpc/i, 'Press connect in the app. It adds the LitVM network for you.', '/docs/network', ['How do I get test USDC?', 'Check a wallet']],
    [/rates?\b|apr|apy|utili[sz]ation|interest/i, 'Rates follow demand. The more of a pool is borrowed, the higher they go.', '/docs/rates', ['What are the rates?', 'Who pays the interest?']],
    [/^what('s| is) (litecoin|ltc)\??$/i, 'A cryptocurrency from 2011, made for quick, cheap payments.', null, ['What is zkLTC?', 'What’s Litecoin worth?']],
    [/zkltc|wrapped|bridge|litecoin/i, 'zkLTC is Litecoin on LitVM. You borrow against it, and pay network fees with it.', '/docs/deposit-collateral', ['How do I borrow?', B50]],
    [/compound|comet|built on|fork/i, 'Lithium is built on Compound III.', '/docs/lending-markets', ['Has it been audited?']],
    [/borrow/i, 'Lock your Litecoin, borrow up to 60% of its value, and get it back when you repay.', '/docs/borrow-usdc', [B50, 'What are the risks?']],
    [/supply|lend|earn/i, 'Lend USDC and borrowers pay you interest. No collateral needed.', '/docs/supply-usdc', ['What are the rates?', 'Can I withdraw any time?']],
    [/team|discord|contact|support|human|help me/i, 'The team is in Discord: discord.gg/4BBBCYaV38', null, ['How does Lithium work?']],
    [/lithium|how (does|do) (it|this)|what is this|explain|start/i, 'Lend dollars and earn interest, or borrow dollars against your Litecoin.', '/docs/architecture', ['How do I borrow?', 'How do I earn?']],
  ];
  const STOP = new Set('a an the is are was be to of in on for and or my i me it its this that do does did can could will would how what why when where which who if with from at by as you your have has not no there so just about get use'.split(' '));
  const stem = w => w.replace(/(ations?|ing|ed|es|s)$/, ''), words = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
  let idx = null;
  const search = q => {
    if (!window.LIXDOCS) return; if (!idx) { idx = LIXDOCS.map(d => ({ d, h: new Set(words(d[1] + ' ' + d[2])), t: words(d[3]) })); idx.df = {}; idx.forEach(e => new Set([...e.h, ...e.t]).forEach(w => { idx.df[w] = (idx.df[w] || 0) + 1; })); }
    const Q = [...new Set(words(q))], rare = w => Math.log(1 + idx.length / (idx.df[w] || idx.length * 3)); if (!Q.length) return; let best = null, bs = 0;
    idx.forEach(e => { let s = 0, hit = 0; Q.forEach(w => { const n = e.t.filter(x => x === w).length; if (n || e.h.has(w)) hit++; s += rare(w) * (Math.min(n, 3) * .6 + (e.h.has(w) ? 1.8 : 0)); }); s *= hit / Q.length; if (s > bs) { bs = s; best = { e, hit }; } });
    if (!best || bs < 3.2 || best.hit / Q.length < .5) return;
    const S = best.e.d[3].replace(/(^| )- /g, ' ').replace(/ \d\. /g, ' ').match(/[^.!?]+[.!?]+/g) || [best.e.d[3]], sc = S.map((s, i) => [words(s).filter(w => Q.includes(w)).length, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1]; const one = S[sc].trim(); return { text: one.length > 170 ? one.slice(0, 165).replace(/[\s,;:]+\S*$/, '') + '…' : one, href: best.e.d[0], more: ['How does Lithium work?'] };
  };
  let vocab = null; const near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2); };
  const fix = q => { if (!vocab) { const n = {}; (window.LIXDOCS || []).forEach(d => (d[1] + ' ' + d[2] + ' ' + d[3]).toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).forEach(w => { if (w.length > 4) n[w] = (n[w] || 0) + 1; })); 'litecoin surprise paper scissors borrow borrowing liquidated liquidation interest wallet lithium collateral supply withdraw vault repay audited noughts crosses backflip moonwalk dance learned score remember halving'.split(' ').forEach(w => { n[w] = 99; }); vocab = n; } return q.replace(/[a-z]{6,}/gi, w => { const l = w.toLowerCase(); if (vocab[l] || vocab[l.replace(/(s|ed|ing|es)$/, '')]) return w; let b = null; for (const k in vocab) if (vocab[k] > 3 && k[0] === l[0] && near1(l, k) && (!b || vocab[k] > vocab[b])) b = k; return b || w; }); };
  const answer = async q => {
    if (window.LIX_ASK) { try { const r = await window.LIX_ASK(q); if (r && r.text) return r; } catch (e) { /* the built-in guide answers instead */ } }
    const raw = q; if (!/0x[0-9a-f]{8}|^(write|spell|say|build|my name|i am|i'm|call me)\b/i.test(q)) q = fix(q); if (window.LixMind) { const x = await LixMind(q); if (x) return x; } const m = maths(q); if (m) return m;
    const k = KNOW.find(e => e[0].test(q)); const d = search(q);
    if (k && !(d && words(q).length > 6 && !/how|what/i.test(q))) return { text: k[1], href: k[2], more: k[3] };
    return d || { text: 'I don’t know that one. The team might: discord.gg/4BBBCYaV38', href: null, more: ['What can you do?', 'How does Lithium work?'] };
  };

  // ---- panel
  const face = (window.__LLDEV && window.__LLDEV.poster_lixface) || 'img/loops/lixface.jpg';
  const el = document.createElement('section'); el.className = 'ask'; el.id = 'ask'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ask Lix'); el.inert = true;
  el.innerHTML = `<header class="ask__top"><img src="${face}" alt="" width="44" height="44"><div><b>Lix</b><span>Lithium’s guide</span></div><button type="button" class="ask__x" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></header><div class="ask__log" role="log" aria-live="polite" data-lenis-prevent></div><form class="ask__f"><input type="text" maxlength="300" autocomplete="off" placeholder="Ask about lending or a loan" aria-label="Your question"><button type="submit" aria-label="Send"><svg viewBox="0 0 16 16"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></form><p class="ask__n">Not financial advice.</p>`;
  document.body.append(el);
  const log = el.querySelector('.ask__log'), inp = el.querySelector('input'), wait = ms => new Promise(r => setTimeout(r, ms)); let back = null, busy = false, begun = false;
  const add = (cls, text) => { const p = document.createElement('p'); p.className = 'ask__m ' + cls; p.textContent = text; log.append(p); log.scrollTop = log.scrollHeight; return p; };
  const chips = L => { log.querySelectorAll('.ask__c').forEach(c => c.remove()); if (!L || !L.length) return; const c = document.createElement('div'); c.className = 'ask__c'; L.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => send(t)); c.append(b); }); log.append(c); log.scrollTop = log.scrollHeight; };
  async function send(q) {
    q = q.trim(); if (!q || busy) return; busy = true; inp.value = ''; chips(); const mine = add('is-me', q);
    const p = add('is-lix is-wait', ''); p.innerHTML = '<i></i><i></i><i></i>'; const [r] = await Promise.all([answer(q), wait(420)]);
    p.classList.remove('is-wait'); p.textContent = r.text; if (r.ask) p.append(document.createElement('br'), document.createElement('br'), r.ask); if (r.href) { const a = document.createElement('a'); a.href = DOC + r.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Docs'; p.append(a); }
    chips(r.more); log.scrollTop = Math.max(0, mine.offsetTop - log.offsetTop - 14); busy = false;
  }
  el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); send(inp.value); });
  const open = () => { back = document.activeElement; el.inert = false; el.classList.add('is-on'); document.documentElement.classList.add('has-ask'); dispatchEvent(new CustomEvent('ask', { detail: true })); if (!begun) { begun = true; add('is-lix', 'Hey, I’m Lix.'); chips(['How does Lithium work?', 'What if the price drops 30%?', 'How much can I borrow with 50 LTC?']); } if (matchMedia('(hover: hover)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 60); };
  const close = () => { el.classList.remove('is-on'); el.inert = true; document.documentElement.classList.remove('has-ask'); dispatchEvent(new CustomEvent('ask', { detail: false })); back && back.focus && back.focus({ preventScroll: true }); };
  el.querySelector('.ask__x').addEventListener('click', close); addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('is-on')) close(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) { e.preventDefault(); open(); } });
  // one line and three questions for each part of the film
  const topics = {
    intro: { line: 'Ask me anything about Lithium.', q: ['How does Lithium work?', 'What is zkLTC?', 'How do I get started?'] },
    earn: { line: 'Paused on earning. Want more on this part?', q: ['How is the rate set?', 'Can I withdraw any time?', 'What are the rates?'] },
    borrow: { line: 'Paused on borrowing. Want more on this part?', q: ['Why borrow instead of selling?', 'Why is the limit 60%?', 'How much can I borrow with 50 LTC?'] },
    limit: { line: 'This is the part to get right. What would help?', q: ['What if the price drops 30%?', 'What happens if I am liquidated?', 'How do I avoid liquidation?'] },
    vault: { line: 'Paused on the vault. Want more on this part?', q: ['How is the vault different?', 'What does the vault charge?', 'Can I withdraw any time?'] },
    security: { line: 'Paused on security. Want more on this part?', q: ['Has it been audited?', 'What is Compound III?', 'Where do prices come from?'] },
  };
  window.LixChat = { about: l => { last = { ...l, k: 1 }; }, topics, open, close, answer, ask: q => { open(); send(q); } };
})();
