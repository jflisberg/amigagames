// Shared top lists for Seaside Arcade.
// GET  /api/scores                        -> { lists: { dune: [[name, score], ...], ... } }
// POST /api/scores { game, name, score }  -> the same, with the new score added if it is good enough
// Only three-character names and scores are stored: no addresses, dates or device details.
import { getStore } from '@netlify/blobs';

// Highest score the server believes, well above what a full playthrough gives.
export const LIMIT = { dune: 400000, tide: 100000, beacon: 300000, moon: 120000, clock: 40000, post: 300000 };
export const SIZE = 10;
const RUDE = /^(ASS|FAG|FUC|FUK|FUX|HOR|KKK|KUK|NAZ|NIG|SEX|TIT)$/;

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const tidy = data => Object.fromEntries(Object.keys(LIMIT).map(g => [g, Array.isArray(data?.[g]) ? data[g] : []]));

export default async req => {
  try {
    const store = getStore({ name: 'arcade-scores', consistency: 'strong' });
    if (req.method === 'GET') return json({ lists: tidy(await store.get('top', { type: 'json' })) });
    if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin) return json({ error: 'wrong site' }, 403);

    const raw = await req.text(); let b;
    try { b = raw.length < 300 ? JSON.parse(raw) : null; } catch { b = null; }
    if (!b || typeof b.game !== 'string' || !Object.hasOwn(LIMIT, b.game)) return json({ error: 'unknown game' }, 400);
    if (typeof b.name !== 'string' || !/^[A-Z0-9.]{3}$/.test(b.name)) return json({ error: 'bad name' }, 400);
    if (!Number.isInteger(b.score) || b.score < 1 || b.score > LIMIT[b.game]) return json({ error: 'bad score' }, 400);
    const name = RUDE.test(b.name) ? '...' : b.name;

    // Write only if nobody else has written since we read; otherwise read again and retry.
    for (let i = 0; i < 8; i++) {
      const cur = await store.getWithMetadata('top', { type: 'json' }), lists = tidy(cur?.data), list = lists[b.game];
      if (list.some(e => e[0] === name && e[1] === b.score)) return json({ lists });   // a resend of the same score
      const next = [...list, [name, b.score]].sort((x, y) => y[1] - x[1]).slice(0, SIZE);
      if (!next.some(e => e[0] === name && e[1] === b.score)) return json({ lists });
      lists[b.game] = next;
      const res = await store.setJSON('top', lists, cur?.etag ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
      if (res.modified) return json({ lists });
      await new Promise(r => setTimeout(r, 30 + Math.random() * 120));
    }
    return json({ error: 'busy, try again' }, 503);
  } catch (err) {
    console.error(err);
    return json({ error: 'server error' }, 500);
  }
};

export const config = { path: '/api/scores', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
