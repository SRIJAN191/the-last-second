// Private, loopback-only static staging. TLS secrets stay outside the repository.
import { createServer as http } from 'node:http';
import { createServer as https, get } from 'node:https';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
export async function host() {
  const page = await readFile(process.env.GAME_HTML || 'dist/index.html');
  const dir = process.env.TLS_DIR;
  const payload = gzipSync(page);
  const tls = dir
    ? { key: await readFile(join(dir, 'key.pem')), cert: await readFile(join(dir, 'cert.pem')) }
    : null;
  const serve = (req, res) => {
    if (req.url === '/favicon.ico') {
      res.writeHead(204).end();
      return;
    }
    if (req.url !== '/competition/release/' && req.url !== '/competition/release/index.html') {
      res.writeHead(404).end();
      return;
    }
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      Vary: 'Accept-Encoding',
      ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src data: blob:; base-uri 'none'; form-action 'none'",
    });
    res.end(gzip ? payload : page);
  };
  const server = tls ? https(tls, serve) : http(serve);
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const url =
    (tls ? 'https' : 'http') + '://127.0.0.1:' + server.address().port + '/competition/release/';
  if (tls) {
    await new Promise((ok, fail) =>
      get(url, { ca: tls.cert }, (res) => {
        const authorized = res.socket.authorized;
        const chunks = [];
        res.on('data', (b) => chunks.push(b));
        res.on('end', () => {
          try {
            assert.ok(authorized);
            assert.equal(res.statusCode, 200);
            assert.deepEqual(Buffer.concat(chunks), page);
            ok();
          } catch (e) {
            fail(e);
          }
        });
      }).on('error', fail),
    );
    console.log(
      'HTTPS loopback verified against test certificate, body matches',
      page.length,
      'bytes, gzip',
      payload.length,
    );
  }
  return { url, tls: !!tls, close: () => server.close() };
}
