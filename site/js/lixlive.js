// What Lix can see right now: Lithium's markets, read straight from LitVM's public test network. Read-only, no wallet connection, no key.
// Contracts and method: lithiumlend.com/docs/contracts and /docs/assets. If the network does not answer, everything falls back to the page's example figures.
(() => {
  const RPC = 'https://rpc.testnet.liteforge.zeeve.net/', EX = 43.23, YEAR = 31536000, Z = '0'.repeat(64), pad = h => h.replace(/^0x/, '').toLowerCase().padStart(64, '0');
  const USDC = '0xc4361F046d767615ea70b8C65f7740CEB775Bbed';
  const MK = [
    { id: 'usdc', sym: 'USDC', at: '0x9AAF693E76547ab9423D680890F5c8432C4c9619', dec: 6, col: Z, cdec: 18, csym: 'zkLTC', bf: '0x46F32802cEeB8509CEBEB065E391CBe8D2648e62', cf: '0x970fB75b1F2767cA2F95A6F1a42fb9aCd7309653' },
    { id: 'usdt', sym: 'USDT', at: '0x5AbB1216c61b36518a37Cd6dCC4733bf9aFe3895', dec: 6, col: Z, cdec: 18, csym: 'zkLTC', bf: '0x6F6770558A874bD53fdBd16899d0DC518003b8ED', cf: '0x9Dbe30a3b125A2336C62Dd7F484C6CeBCC45170b' },
    { id: 'zkltc', sym: 'zkLTC', at: '0x2CF2179ff3732bd681eA59b339abF86a57922d3F', dec: 18, col: pad(USDC), cdec: 6, csym: 'USDC', bf: '0x9F93D4747063bEA81986B57b7F5ef65Cd7AF7036', cf: '0xd1813223c7a84C1bA6bB7aCEDA5fa9004e5ecaCd' },
    { id: 'via', sym: 'bridged USDC', at: '0x3e05d1d899625A92c4F177214BD6c25f653f4d93', dec: 6, col: Z, cdec: 18, csym: 'zkLTC', bf: '0xc35F376B1C75728a782cd01be1150dC6b1F154a3', cf: '0x52E9DcbdF99F4a91b8263F44089281Eb99F11B0F' },
  ];
  const F = { supply: '0x18160ddd', borrow: '0x8285ef40', util: '0x7eb71131', sr: '0xd955759d', br: '0x9fa83b5a', price: '0x41976e09', bal: '0x70a08231', bor: '0x374c49b4', col: '0x5c2549ee', liq: '0x042e02cf' };
  const EV = { '0xd1cf3d156d5f8f0d50f6c122ed609cec09d35c9b9fb3fff6ea0959134dae424e': 'supply', '0x9b1bfa7fa9ee420a16e124f794c35ac9f90472acc99140eb2f6447c714cad8eb': 'withdraw', '0xfa56f7b24f17183d81894d3ac2ee654e3c26388d17a28dbd9549b8114304e1f4': 'lock', '0xd6d480d5b3068db003533b170d67561494d72e3bf9fa40a266471351ebba9e16': 'unlock' };
  const rpc = async (calls, ms = 9000) => { // one request, many questions
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, referrerPolicy: 'no-referrer', credentials: 'omit', signal: c.signal, body: JSON.stringify(calls.map(([method, params], id) => ({ jsonrpc: '2.0', id, method, params }))) }); if (!r.ok) throw new Error('network ' + r.status); const j = await r.json(), out = []; (Array.isArray(j) ? j : [j]).forEach(x => { out[x.id] = x.error ? null : x.result; }); return out; } finally { clearTimeout(t); } };
  const ask = (to, data) => ['eth_call', [{ to, data }, 'latest']], big = h => h && h !== '0x' ? BigInt(h.slice(0, 66)) : null, num = (h, d) => { const b = big(h); return b === null ? NaN : Number(b) / 10 ** d; };
  const mem = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const L = { MK, EX, ok: false, at: 0, block: 0, price: EX, m: {}, events: [], seen: null, get live() { return L.ok && Date.now() - L.at < 15 * 60e3; } }, subs = []; L.on = f => { subs.push(f); }; const tellAll = (k, v) => subs.forEach(f => { try { f(k, v); } catch (e) { console.warn('Lix live', e); } });
  let going = null;
  L.refresh = () => going || (going = (async () => {
    const M3 = MK.slice(0, 3), a = await rpc([['eth_blockNumber', []], ask(MK[0].at, F.price + pad(MK[0].cf)), ...M3.flatMap(m => [ask(m.at, F.supply), ask(m.at, F.borrow), ask(m.at, F.util)])]);
    const price = num(a[1], 8); if (!(price > 0)) throw new Error('no price'); const ut = M3.map((m, i) => a[4 + i * 3]); if (ut.some(u => !u)) throw new Error('no market'); const b = await rpc(M3.flatMap((m, i) => [ask(m.at, F.sr + ut[i].slice(2)), ask(m.at, F.br + ut[i].slice(2))]));
    M3.forEach((m, i) => { const sup = num(a[2 + i * 3], m.dec), bor = num(a[3 + i * 3], m.dec); L.m[m.id] = { ...m, sup, bor, free: Math.max(0, sup - bor), util: num(ut[i], 18), sr: num(b[i * 2], 18) * YEAR, br: num(b[i * 2 + 1], 18) * YEAR }; });
    const first = !L.ok; L.ok = true; L.price = price; L.at = Date.now(); L.block = parseInt(a[0], 16); if (first) visit(); tellAll('data', L); return L;
  })().finally(() => { going = null; }));
  // what it looked like the last time this visitor was here (kept in this browser only)
  function visit() { const now = { t: Date.now(), p: L.price, u: L.m.zkltc.util, b: L.m.zkltc.br, s: L.m.zkltc.sr }, was = mem.get('llLixSeen'); let last = was && was.now, prev = was && was.prev; if (last && now.t - last.t > 20 * 60e3) prev = last; L.seen = prev || null; mem.set('llLixSeen', { now, prev: prev || null }); }
  // what people are doing on Lithium: every supply, withdrawal and deposit, as it happens. Amounts only, never whose
  let from = 0; const SPAN = 1900;
  const read = logs => (logs || []).map(l => { const k = EV[l.topics[0]], m = MK.find(x => x.at.toLowerCase() === l.address.toLowerCase()); if (!k || !m) return null; const c = /lock/.test(k), v = num('0x' + l.data.slice(2, 66), c ? m.cdec : m.dec); return { k, v, sym: c ? m.csym : m.sym, m: m.id, who: l.topics[2], b: parseInt(l.blockNumber, 16), id: l.transactionHash + l.logIndex, usd: v * ((c ? m.csym : m.sym) === 'zkLTC' ? L.price : 1) }; }).filter(e => e && e.v > 0);
  const range = (a, b) => ['eth_getLogs', [{ address: MK.map(m => m.at), fromBlock: '0x' + a.toString(16), toBlock: '0x' + b.toString(16), topics: [Object.keys(EV)] }]];
  L.past = async () => { // the last three quarters of an hour, once
    if (!L.block || from) return; const top = L.block; from = top + 1; const Q = Array.from({ length: 6 }, (_, i) => range(top - SPAN * (i + 1) + 1, top - SPAN * i)); Q.push(['eth_getBlockByNumber', ['0x' + (top - SPAN * 6).toString(16), false]], ['eth_getBlockByNumber', ['0x' + top.toString(16), false]]);
    const r = await rpc(Q), t = x => x ? parseInt(x.timestamp, 16) : NaN; L.mins = Math.round((t(r[7]) - t(r[6])) / 60) || 0; if (r.slice(0, 6).some(x => !x)) L.mins = 0; L.events = r.slice(0, 6).reverse().flatMap(read); L.wallets = new Set(L.events.map(e => e.who)).size; tellAll('past', L.events);
  };
  L.poll = async () => { if (!from) return L.past(); const [h] = await rpc([['eth_blockNumber', []]]), top = parseInt(h, 16); if (!(top >= from)) return; const a = Math.max(from, top - SPAN + 1), [x] = await rpc([range(a, top)]); if (!x) return; from = top + 1; L.block = top; const n = read(x); L.events.push(...n); if (L.events.length > 400) L.events.splice(0, L.events.length - 400); n.forEach(e => tellAll('event', e)); };
  // any public address: what it has supplied, locked and borrowed
  L.isAddr = s => (/0x[0-9a-fA-F]{40}\b/.exec(s || '') || [])[0];
  L.wallet = async addr => {
    const w = pad(addr), r = await rpc(MK.flatMap(m => [ask(m.at, F.bal + w), ask(m.at, F.bor + w), ask(m.at, F.col + w + m.col), ask(m.at, F.liq + w), ask(m.at, F.price + pad(m.bf)), ask(m.at, F.price + pad(m.cf))]).concat([['eth_getBalance', [addr, 'latest']]]), 12000); if (r.slice(0, 24).filter((x, i) => i % 6 < 3).some(x => x === null || x === undefined)) throw new Error('could not read the wallet');
    const pos = MK.map((m, i) => { const q = r.slice(i * 6, i * 6 + 6), o = { ...m, sup: num(q[0], m.dec), debt: num(q[1], m.dec), col: num(q[2], m.cdec), liq: big(q[3]) === 1n, bp: num(q[4], 8), cp: num(q[5], 8) }; o.ltv = o.debt > 0 && o.col > 0 ? o.debt * o.bp / (o.col * o.cp) : 0; return o; }).filter(o => o.sup > 0 || o.debt > 0 || o.col > 0);
    return { addr, gas: num(r[24], 18), pos, loans: pos.filter(o => o.debt > 0), t: Date.now() };
  };
  L.keep = { get: () => mem.get('llLixWatch'), set: v => mem.set('llLixWatch', v) };
  // starts when his section is near, stops when it is out of sight
  const sec = document.getElementById('lix'); let on = false, n = 0; const tick = async () => { if (!on || document.hidden) return; try { if (!L.ok || ++n % 5 === 0) await L.refresh(); await L.poll(); } catch (e) { tellAll('miss', e); } };
  if (sec && 'IntersectionObserver' in window) { new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) tick(); }, { rootMargin: '120% 0px' }).observe(sec); setInterval(tick, 12000); }
  window.LixLive = L;
})();
