// Tests the shared score function against Netlify's own local storage server.
// Usage: npm install, then node tests/scores.mjs
import { startStore } from './serve.mjs';
// The local storage server does not check and write in one step, so let one write through at a time, as Netlify does.
const net = globalThis.fetch; let line = Promise.resolve(), refused = 0;
globalThis.fetch = (u, o) => (o?.method || '').toUpperCase() === 'PUT' ? (line = line.catch(() => {}).then(() => net(u, o)).then(r => { if (r.status === 412) refused++; return r; })) : net(u, o);
const blobs = await startStore(), { default: fn, LIMIT, SIZE } = await import('../netlify/functions/scores.mjs');
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed = true; };
const url = 'https://arcade.test/api/scores', get = async () => (await (await fn(new Request(url))).json()).lists;
const post = async (body, headers = {}) => { const r = await fn(new Request(url, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) })); return [r.status, await r.json()]; };

const empty = await get(); check(Object.keys(LIMIT).every(g => empty[g].length === 0), 'all six lists start empty');
let [st, b] = await post({ game: 'moon', name: 'JOH', score: 5000 }); check(st === 200 && b.lists.moon[0][1] === 5000, 'a score is stored and returned');
await post({ game: 'moon', name: 'JOH', score: 5000 }); check((await get()).moon.length === 1, 'sending the same score twice stores it once');
for (const [bad, why] of [[{ game: 'pong', name: 'AAA', score: 1 }, 'unknown game'], [{ game: '__proto__', name: 'AAA', score: 1 }, 'special key as game'], [{ game: 'moon', name: '<b>', score: 1 }, 'markup in name'], [{ game: 'moon', name: 'LONGER', score: 1 }, 'long name'], [{ game: 'moon', name: 'AAA', score: LIMIT.moon + 1 }, 'impossible score'], [{ game: 'moon', name: 'AAA', score: -5 }, 'negative score'], [{ game: 'moon', name: 'AAA', score: 1.5 }, 'fraction'], [{ game: 'moon', name: 'AAA', score: '99' }, 'score as text'], ['not json', 'broken data'], ['"' + 'x'.repeat(900) + '"', 'too much data']])
  check((await post(bad))[0] === 400, 'rejects ' + why);
check((await post({ game: 'moon', name: 'AAA', score: 9 }, { origin: 'https://other.test' }))[0] === 403, 'rejects other websites');
check((await fn(new Request(url, { method: 'DELETE' }))).status === 405, 'rejects other methods');
const res = await Promise.all([1, 2, 3, 4].map(i => post({ game: 'tide', name: 'P0' + i, score: i * 100 }))); const tide = (await get()).tide;
check(res.every(r => r[0] === 200) && tide.length === 4, 'four players at the same moment are all stored');
check(refused > 0, 'that really caused collisions (' + refused + ' retried)');
for (let i = 1; i <= 14; i++) await post({ game: 'post', name: 'AAA', score: i * 10 }); const top = (await get()).post;
check(top.length === SIZE && top[0][1] === 140 && top[SIZE - 1][1] === 50, 'keeps the ten best, highest first');
check((await get()).moon.length === 1, 'other games are untouched');
await blobs.stop(); process.exit(failed ? 1 : 0);
