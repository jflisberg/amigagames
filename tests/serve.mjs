// Runs the page and the score function on this computer, with a temporary score store.
// Usage: npm run dev, then open http://127.0.0.1:8092
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';

export async function startStore() {
  const token = 'local', blobs = new BlobsServer({ directory: mkdtempSync(join(tmpdir(), 'arcade-')), token });
  const { port } = await blobs.start(), url = `http://localhost:${port}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, siteID: 'local', token })).toString('base64');
  return blobs;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startStore(); const { default: scores } = await import('../netlify/functions/scores.mjs');
  createServer(async (q, r) => {
    const url = new URL(q.url, 'http://' + q.headers.host);
    if (url.pathname === '/api/scores') {
      let body = ''; for await (const c of q) body += c;
      const a = await scores(new Request(url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? body : undefined }));
      r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text());
    }
    if (url.pathname !== '/' && url.pathname !== '/index.html') { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(readFileSync(new URL('../index.html', import.meta.url)));
  }).listen(8092, '127.0.0.1', () => console.log('http://127.0.0.1:8092'));
}
