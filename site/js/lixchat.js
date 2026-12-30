// Ask Lix: a small guide in Lithium's own voice. Answers come from the page's facts, plain loan maths, and Lithium's public docs.
// Everything runs in the browser and nothing typed here is sent anywhere. To use Lithium's hosted assistant instead, set
// window.LIX_ASK = async question => ({ text, href }) before this script; it is tried first.
(() => {
  const P = 43.23, MAX = .6, LIQ = .7, DOC = 'https://www.lithiumlend.com', fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), pct = n => fmt(n * 100, n * 100 % 1 ? 1 : 0) + '%';
  const num = s => { const m = /([\d][\d,]*\.?\d*)\s*(k|m)?/i.exec(s || ''); return m ? parseFloat(m[1].replace(/,/g, '')) * ({ k: 1e3, m: 1e6 }[(m[2] || '').toLowerCase()] || 1) : NaN; };
  const verdict = l => l > LIQ ? 'That is above 70%, so the position could be liquidated.' : l > MAX ? 'That is over the 60% borrowing limit but not above 70%: you could not borrow more, and a further fall could mean liquidation.' : 'That is within the 60% limit.';
  let last = null; // the loan being talked about, so follow-up questions work
  const maths = q => {
    const ltc = num((/([\d][\d,.]*\s*k?)\s*(?:zk)?-?(?:ltc|litecoins?)\b/i.exec(q) || [])[1]), usd = num((/\$\s*([\d][\d,.]*\s*k?)/i.exec(q) || /([\d][\d,.]*\s*k?)\s*(?:usdc|usdt|dollars?|usd)\b/i.exec(q) || [])[1]);
    const drop = (/(\d+(?:\.\d+)?)\s*(?:%|percent)/i.exec(q) || [])[1], falls = /drop|fall|fell|crash|down|dump|lose|decline|dip/i.test(q);
    if (falls && drop && +drop < 100) {
      const c = ltc || (last && last.c) || 100, d = usd || (last && last.d) || 2000, a = d / (c * P), b = d / (c * P * (1 - drop / 100)); last = { c, d };
      return { text: `Take ${fmt(c)} zkLTC at $${fmt(P, 2)} backing a ${fmt(d)} USDC loan. That is a loan to value of ${pct(Math.round(a * 1000) / 1000)}. If zkLTC falls ${drop}%, it rises to ${pct(Math.round(b * 1000) / 1000)}. ${verdict(b)}${/sleep|asleep|away|overnight/i.test(q) ? ' It can happen while you are away, so leave room below the limit.' : ''}`, href: '/docs/risk', more: ['How do I avoid liquidation?', 'What happens if I am liquidated?'] };
    }
    // "I have $5,000 of Litecoin": the dollar figure is the collateral, not the loan
    if (!ltc && usd && /(of|in) (my )?(zk)?-?(ltc|litecoins?)\b/i.test(q)) { last = { c: Math.round(usd / P), d: Math.round(usd * .45) }; return { text: `$${fmt(usd)} of Litecoin could back a loan of up to ${fmt(usd * MAX)} USDC. That is the 60% limit. Borrowing less leaves more room if the price falls.`, href: '/docs/borrow-usdc', more: ['What if the price drops 30%?', 'How do I avoid liquidation?'] }; }
    if (/borrow|loan/i.test(q) && ltc && usd) { const l = usd / (ltc * P); last = { c: ltc, d: usd }; return { text: `${fmt(ltc)} zkLTC is worth $${fmt(ltc * P)} at $${fmt(P, 2)}. Borrowing ${fmt(usd)} USDC against it is a loan to value of ${pct(Math.round(l * 1000) / 1000)}. ${l > MAX ? `The most you could borrow is ${fmt(ltc * P * MAX)} USDC.` : `It could be liquidated if zkLTC falls below $${fmt(usd / (ltc * LIQ), 2)}.`}`, href: '/docs/borrow-usdc', more: ['What if the price drops 30%?', 'How do I repay?'] }; }
    if (/borrow|loan/i.test(q) && ltc) { last = { c: ltc, d: ltc * P * .45 }; return { text: `At $${fmt(P, 2)}, ${fmt(ltc)} zkLTC is worth $${fmt(ltc * P)}, so you could borrow up to ${fmt(ltc * P * MAX)} USDC. Borrowing less leaves more room if the price falls.`, href: '/docs/borrow-usdc', more: ['What if the price drops 30%?', 'How do I avoid liquidation?'] }; }
    if (/borrow|loan/i.test(q) && usd && /need|how much|collateral/i.test(q)) return { text: `To borrow ${fmt(usd)} USDC you need collateral worth at least $${fmt(usd / MAX)}. At $${fmt(P, 2)} that is about ${fmt(usd / MAX / P, 1)} zkLTC, and more is safer.`, href: '/docs/borrow-usdc', more: ['What if the price drops 30%?'] };
    if (/\b(pay|cost|owe|borrow)/i.test(q) && /interest|cost|rate/i.test(q) && usd) return { text: `At 80% utilization the docs give borrowers about 5.82% a year, so a ${fmt(usd)} USDC loan would cost roughly ${fmt(usd * .0582, 2)} USDC over a year at that rate. The rate moves with demand, so treat it as an example.`, href: '/docs/rates', more: ['Why do rates change?', 'How do I repay?'] };
    if (/earn|supply|lend|interest/i.test(q) && usd) return { text: `At 80% utilization the docs give suppliers about 2.88% a year, so ${fmt(usd)} USDC would earn roughly ${fmt(usd * .0288, 2)} USDC over a year at that rate. The rate moves with demand, so treat it as an example.`, href: '/docs/rates', more: ['Why do rates change?', 'Can I withdraw any time?'] };
  };
  // [pattern, answer, docs page, follow-ups]
  const KNOW = [
    [/^(hi|hey|hello|yo|gm|sup|howdy|meow)\b/i, 'Hey, I’m Lix. Ask me how lending works here, or give me numbers and I’ll do the maths.', null, ['How does Lithium work?', 'How much can I borrow with 50 zkLTC?']],
    [/who are you|what are you|are you (a |an )?(cat|robot|bot|ai|real|human|lynx)|your name/i, 'I’m Lix, Lithium’s robot lynx. I answer from Lithium’s docs and do loan maths. I’m a guide, not a person, and I can’t see your wallet.', null, ['How does Lithium work?']],
    [/who (are|made|built) (you|this)|what is lix|what are you|your name/i, 'I’m Lix, Lithium’s robot lynx. I answer from Lithium’s docs and can work out loan examples.', null, ['How does Lithium work?', 'How much can I borrow with 50 zkLTC?']],
    // asked from the film, part by part
    [/why.*(60|sixty)|(60|sixty)\s*(%|percent)/i, 'The gap is your cushion. You can borrow up to 60%, and the loan can only be liquidated above 70%, so there is some room if the price of Litecoin falls. Borrow less than 60% and you have more.', '/docs/risk', ['What if the price drops 30%?', 'How much can I borrow with 50 zkLTC?']],
    [/why.*borrow.*(instead|sell)|instead of sell|not (just )?sell/i, 'If you sell, your Litecoin is gone. If you borrow against it, it stays yours and comes back when you repay. The trade is that you pay interest, and you can lose it if the loan goes above 70% of its value.', '/docs/borrow-usdc', ['How much can I borrow with 50 zkLTC?', 'What happens if I am liquidated?']],
    [/vault.*(different|differ|versus|vs|instead)|(different|difference).*vault/i, 'Both lend your zkLTC in the same market. Supply it directly and you manage the position yourself. Use the vault and you hold lvzkLTC shares you can transfer, and it takes 10% of the interest.', '/docs/faq', ['Can I withdraw any time?', 'What does the vault charge?']],
    [/vault.*(charge|fee|cost|take|keep)/i, 'The vault keeps 10% of the interest it earns. There is no separate fee to deposit, to withdraw or to stay in.', '/docs/vaults', ['What is the vault?', 'Can I withdraw any time?']],
    [/who (pays|sets)|where.*interest.*(come|go|from)/i, 'Borrowers pay it. It goes to the people who supplied the pool, in proportion to what they put in. Nobody sets the rate by hand: it follows how much of the pool is borrowed.', '/docs/rates', ['How is the rate set?', 'How much would 1,000 USDC earn?']],
    [/what is.*compound|compound (iii|3|three)|comet/i, 'Compound III is a lending system that has been running on Ethereum and other networks for years. Lithium builds on its contracts, so the core lending rules are not new. Lithium’s own changes have not been audited yet.', '/docs/security', ['Has it been audited?', 'Where do prices come from?']],
    [/approve|sign|permission|custody|keys/i, 'Your wallet asks you before anything moves. USDC approvals are limited to the amount you typed, and approving and lending are two separate confirmations. Check the amount and network each time.', '/docs/security', ['Has it been audited?', 'How do I connect my wallet?']],
    [/get(ting)? started|where do i start|how do i (start|begin|use)|first step/i, 'Connect a wallet to LitVM, get test USDC from the faucet and a little zkLTC for network fees. Then supply USDC to earn, or deposit zkLTC and borrow against it.', '/docs/architecture', ['How do I get test USDC?', 'How do I connect my wallet?']],
    [/\bfees?\b|charge|what does it cost/i, 'You pay network fees in zkLTC when you sign something. Borrowers pay interest, which moves with demand. The vault keeps 10% of the interest it earns.', '/docs/vaults', ['Why do rates change?', 'What is the vault?']],
    [/thank|thanks|cheers|\bty\b/i, 'Any time.', null, []],
    [/should i|good idea|worth it|financial advice|recommend|best (token|coin)|price prediction|will (ltc|litecoin|zkltc) (go|rise|moon)/i, 'I can’t tell you what to do with your money or where the price will go. I can show you how a loan behaves at different prices, so you can judge it yourself.', '/docs/risk', ['What if the price drops 30%?', 'How do I avoid liquidation?']],
    [/audit|safe|secure|hack|trust|rug/i, 'Lithium has not had an independent audit yet, and one is planned before mainnet. It builds on Compound III, which has been audited, but Lithium’s own changes have not. For now it runs on testnet with test tokens only.', '/docs/security', ['Do test tokens have value?', 'What is still to do before mainnet?']],
    [/before mainnet|mainnet|launch date|when (does|is|will)/i, 'Lithium is on the LiteForge testnet today. Before mainnet come an independent audit, multisig upgrades, an upgrade timelock and a separate pause guardian. I don’t have a date.', '/docs/security', ['Has it been audited?']],
    [/\b(lose|losing|loss|risk)/i, 'Yes, there is real risk in borrowing. If your debt goes above 70% of your collateral’s value, the market can take the collateral to clear the loan, and only what is left after a 10% cut comes back to you, as USDC. Right now it is all test tokens, so nothing of value is at stake.', '/docs/risk', ['How do I avoid liquidation?', 'What if the price drops 30%?']],
    [/\bcaps?\b|deposit limit/i, 'The USDC, USDT and bridged USDC markets each take up to 1,000 zkLTC as collateral across all wallets. The zkLTC market takes up to 1,000,000 USDC. A deposit that goes over the cap is rejected in full.', '/docs/collateral-caps', ['How do I borrow?']],
    [/watch|view|see.*(wallet|address)|another wallet/i, 'Yes. Choose Watch wallet in the app’s settings and enter a public address. It is read-only, so you can look but not transact.', '/docs/dashboard', ['How do I connect my wallet?']],
    [/reserve/i, 'Reserves are the market’s own cushion. If liquidated collateral does not cover a debt, reserves absorb the shortfall.', '/docs/risk', ['What happens if I am liquidated?']],
    [/avoid|prevent|stay safe|protect|safer/i, 'Borrow less than the 60% limit so there is room for the price to fall. If it does fall, repay some of the loan or add more zkLTC. Both bring your loan to value down. Interest also adds to the debt over time.', '/docs/risk', ['What if the price drops 30%?', 'How do I repay?']],
    [/liquidat/i, 'If your debt goes above 70% of what your collateral is worth, the market can take the collateral at a 10% discount and clear the debt. If anything is left over, it stays in your account as USDC. You can lose most of your Litecoin this way, so watch that line.', '/docs/risk', ['How do I avoid liquidation?', 'What if the price drops 30%?']],
    [/ltv|loan.to.value|collateral factor|(max|maximum|limit).*(borrow)|how much can i borrow/i, 'Loan to value is your debt divided by the value of your collateral. You can borrow up to 60%. Above 70% the position can be liquidated. Tell me how much zkLTC you have and I’ll work it out.', '/docs/risk', ['How much can I borrow with 50 zkLTC?']],
    [/oracle|price feed|\bdia\b|(price|priced).*(decided|set|come|calculated|from|work)|where.*price/i, 'Prices come from DIA feeds. Lithium accepts a price up to one hour old and rejects anything missing, invalid or older, rather than guess.', '/docs/oracles', ['What happens if I am liquidated?']],
    [/tokens?.*(value|worth)|real money|worth anything|(cost|free)\b/i, 'No real money is involved. Everything on LiteForge uses test tokens, and they have no value.', '/docs/faucet', ['How do I get test USDC?']],
    [/what.*utili[sz]ation/i, 'Utilization is how much of the supplied money is currently borrowed. If 100 USDC is supplied and 80 is borrowed, it is 80%. The higher it goes, the higher the rates.', '/docs/rates', ['Why do rates change?', 'How much would 1,000 USDC earn?']],
    [/vault|lvzkltc|shares?\b/i, 'Put zkLTC in the vault and it is lent out in the zkLTC market for you. You hold lvzkLTC shares, and as borrowers pay interest each share becomes worth more. The vault never borrows, takes a 10% fee on interest, and is capped at 10,000 zkLTC.', '/docs/vaults', ['Can I withdraw any time?']],
    [/withdraw|take out|get (my )?(money|funds) (out|back)|redeem/i, 'You can withdraw what you supplied, plus interest, as long as the market has that much free. If most of it is borrowed, you may need to wait for repayments. Collateral unlocks as you repay your loan.', '/docs/withdraw-usdc', ['Why do rates change?', 'How do I repay?']],
    [/repay|pay (it |my loan )?back|close.*loan/i, 'Open Markets, find your borrow, choose Repay and confirm. Pay part of it or all of it, any time. Once the debt is zero, all of your zkLTC can be withdrawn.', '/docs/repay-usdc', ['Can I withdraw any time?']],
    [/faucet|test (usdc|token|money)|get (some )?(usdc|zkltc|tokens)|no (gas|money)/i, 'The faucet gives each wallet 100 test USDC and 100 test USDT every 24 hours. You also need a little zkLTC for network fees, from the LitVM testnet portal.', '/docs/faucet', ['How do I connect my wallet?', 'Do test tokens have value?']],
    [/connect|wallet|metamask|rabby|network|chain id|rpc/i, 'Use a wallet that supports custom networks, then add LitVM LiteForge: chain ID 4441, currency zkLTC. The app can add it for you when you connect.', '/docs/network', ['How do I get test USDC?']],
    [/rates?\b|apr|apy|utili[sz]ation|interest/i, 'Rates follow demand. At 80% of the pool borrowed, borrowers pay about 5.82% a year and suppliers earn about 2.88%. Past 90% both climb steeply, which brings in repayments and new supply.', '/docs/rates', ['How much would 1,000 USDC earn?']],
    [/zkltc|wrapped|bridge|what is ltc|litecoin/i, 'zkLTC is Litecoin on LitVM. It goes into Lithium as it is, with no wrapped token in between. You use it as collateral, and it also pays network fees.', '/docs/deposit-collateral', ['How do I borrow?', 'How much can I borrow with 50 zkLTC?']],
    [/compound|comet|built on|fork/i, 'Lithium is built on Compound III, also known as Comet: one asset to borrow per market, with collateral kept separate.', '/docs/lending-markets', ['Has it been audited?']],
    [/borrow/i, 'Deposit zkLTC as collateral, choose Borrow in the USDC market, and take up to 60% of its value. You keep your Litecoin exposure, and you get the zkLTC back when you repay.', '/docs/borrow-usdc', ['How much can I borrow with 50 zkLTC?', 'What if the price drops 30%?']],
    [/supply|lend|earn/i, 'Supply USDC to the market and it earns a variable rate paid by borrowers. No collateral needed. You can withdraw whenever the market has enough free.', '/docs/supply-usdc', ['How much would 1,000 USDC earn?', 'Can I withdraw any time?']],
    [/team|discord|contact|support|human|help me/i, 'The team answers questions in Discord: discord.gg/4BBBCYaV38', null, ['How does Lithium work?']],
    [/joke|funny|purr|treat|play|game/i, 'Why did the lynx like lending? The interest kept growing on him.', null, ['How does Lithium work?']],
    [/lithium|how (does|do) (it|this)|what is this|explain|start/i, 'Lithium is a lending market on LitVM. Some people supply USDC and earn interest. Others lock zkLTC as collateral and borrow that USDC without selling their Litecoin. When they repay, the zkLTC unlocks.', '/docs/architecture', ['How do I borrow?', 'How do I earn?', 'How do I get test USDC?']],
  ];
  const STOP = new Set('a an the is are was be to of in on for and or my i me it its this that do does did can could will would how what why when where which who if with from at by as you your have has not no there so just about get use'.split(' '));
  const stem = w => w.replace(/(ations?|ing|ed|es|s)$/, ''), words = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
  let idx = null;
  const search = q => {
    if (!window.LIXDOCS) return; if (!idx) { idx = LIXDOCS.map(d => ({ d, h: new Set(words(d[1] + ' ' + d[2])), t: words(d[3]) })); idx.df = {}; idx.forEach(e => new Set([...e.h, ...e.t]).forEach(w => { idx.df[w] = (idx.df[w] || 0) + 1; })); }
    const Q = [...new Set(words(q))], rare = w => Math.log(1 + idx.length / (idx.df[w] || idx.length * 3)); if (!Q.length) return; let best = null, bs = 0;
    idx.forEach(e => { let s = 0, hit = 0; Q.forEach(w => { const n = e.t.filter(x => x === w).length; if (n || e.h.has(w)) hit++; s += rare(w) * (Math.min(n, 3) * .6 + (e.h.has(w) ? 1.8 : 0)); }); s *= hit / Q.length; if (s > bs) { bs = s; best = { e, hit }; } });
    if (!best || bs < 3.2 || best.hit / Q.length < .5) return;
    const S = best.e.d[3].replace(/(^| )- /g, ' ').replace(/ \d\. /g, ' ').match(/[^.!?]+[.!?]+/g) || [best.e.d[3]], sc = S.map((s, i) => [words(s).filter(w => Q.includes(w)).length, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1]; return { text: S.slice(sc, sc + 2).join('').trim(), href: best.e.d[0], more: [] };
  };
  const answer = async q => {
    if (window.LIX_ASK) { try { const r = await window.LIX_ASK(q); if (r && r.text) return r; } catch (e) { /* the built-in guide answers instead */ } }
    const m = maths(q); if (m) return m;
    const k = KNOW.find(e => e[0].test(q)); const d = search(q);
    if (k && !(d && words(q).length > 6 && !/how|what/i.test(q))) return { text: k[1], href: k[2], more: k[3] };
    return d || { text: 'I don’t have a good answer for that one. The team does, in Discord. I can explain how lending works, or run numbers on a loan.', href: null, more: ['How does Lithium work?', 'What if the price drops 30%?'] };
  };

  // ---- panel
  const face = (window.__LLDEV && window.__LLDEV.poster_lixface) || 'img/loops/lixface.jpg';
  const el = document.createElement('section'); el.className = 'ask'; el.id = 'ask'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ask Lix'); el.inert = true;
  el.innerHTML = `<header class="ask__top"><img src="${face}" alt="" width="44" height="44"><div><b>Lix</b><span>Lithium’s guide</span></div><button type="button" class="ask__x" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></header><div class="ask__log" role="log" aria-live="polite" data-lenis-prevent></div><form class="ask__f"><input type="text" maxlength="300" autocomplete="off" placeholder="Ask about lending or a loan" aria-label="Your question"><button type="submit" aria-label="Send"><svg viewBox="0 0 16 16"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></form><p class="ask__n">Answers from Lithium’s docs. Not financial advice.</p>`;
  document.body.append(el);
  const log = el.querySelector('.ask__log'), inp = el.querySelector('input'), wait = ms => new Promise(r => setTimeout(r, ms)); let back = null, busy = false, begun = false;
  const add = (cls, text) => { const p = document.createElement('p'); p.className = 'ask__m ' + cls; p.textContent = text; log.append(p); log.scrollTop = log.scrollHeight; return p; };
  const chips = L => { log.querySelectorAll('.ask__c').forEach(c => c.remove()); if (!L || !L.length) return; const c = document.createElement('div'); c.className = 'ask__c'; L.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => send(t)); c.append(b); }); log.append(c); log.scrollTop = log.scrollHeight; };
  async function send(q) {
    q = q.trim(); if (!q || busy) return; busy = true; inp.value = ''; chips(); add('is-me', q);
    const p = add('is-lix is-wait', ''); p.innerHTML = '<i></i><i></i><i></i>'; const [r] = await Promise.all([answer(q), wait(420)]);
    p.classList.remove('is-wait'); p.textContent = r.text; if (r.href) { const a = document.createElement('a'); a.href = DOC + r.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Read more in the docs'; p.append(a); }
    log.scrollTop = Math.max(0, p.offsetTop - log.offsetTop - 60); chips(r.more); busy = false;
  }
  el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); send(inp.value); });
  const open = () => { back = document.activeElement; el.inert = false; el.classList.add('is-on'); document.documentElement.classList.add('has-ask'); if (!begun) { begun = true; add('is-lix', 'Hey, I’m Lix. Ask me how lending works here, or give me numbers and I’ll do the maths.'); chips(['How does Lithium work?', 'What if the price drops 30%?', 'How much can I borrow with 50 zkLTC?']); } if (matchMedia('(hover: hover)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 60); };
  const close = () => { el.classList.remove('is-on'); el.inert = true; document.documentElement.classList.remove('has-ask'); back && back.focus && back.focus({ preventScroll: true }); };
  el.querySelector('.ask__x').addEventListener('click', close); addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('is-on')) close(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) { e.preventDefault(); open(); } });
  // one line and three questions for each part of the film
  const topics = {
    intro: { line: 'Ask me anything about Lithium.', q: ['How does Lithium work?', 'What is zkLTC?', 'How do I get started?'] },
    earn: { line: 'Paused on earning. Want more on this part?', q: ['How is the rate set?', 'Can I withdraw any time?', 'How much would 1,000 USDC earn?'] },
    borrow: { line: 'Paused on borrowing. Want more on this part?', q: ['Why borrow instead of selling?', 'Why is the limit 60%?', 'How much can I borrow with 50 zkLTC?'] },
    limit: { line: 'This is the part to get right. What would help?', q: ['What if the price drops 30%?', 'What happens if I am liquidated?', 'How do I avoid liquidation?'] },
    vault: { line: 'Paused on the vault. Want more on this part?', q: ['How is the vault different?', 'What does the vault charge?', 'Can I withdraw any time?'] },
    security: { line: 'Paused on security. Want more on this part?', q: ['Has it been audited?', 'What is Compound III?', 'Where do prices come from?'] },
  };
  window.LixChat = { topics, open, close, answer, ask: q => { open(); send(q); } };
})();
