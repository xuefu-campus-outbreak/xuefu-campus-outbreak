// v8.1 mobile loading regression: split hashed assets, cold/warm cache, adaptive gzip.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright-core');

const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  webp: 'image/webp', bin: 'application/octet-stream',
};
let forceGzipBin = false;
let requests = [];
let server;
const allowed = /^(index\.html|assets\/[a-z]+-[0-9a-f]{16}\.(bin|js|webp))$/;

function startServer() {
  return new Promise(resolve => {
    server = http.createServer((req, res) => {
      const file = req.url === '/' ? 'index.html' : decodeURIComponent(req.url.slice(1).split('?')[0]);
      if (!allowed.test(file) || !fs.existsSync(file)) return res.writeHead(404).end();
      const ext = file.split('.').pop();
      const raw = fs.readFileSync(file);
      const compress = types[ext].startsWith('text') || forceGzipBin && ext === 'bin';
      const body = compress ? zlib.gzipSync(raw, { level: 9 }) : raw;
      requests.push({ path: file, size: body.length });
      res.writeHead(200, {
        'Content-Type': types[ext], 'Content-Length': body.length,
        'Cache-Control': 'public, max-age=600',
        ...(compress ? { 'Content-Encoding': 'gzip' } : {}),
      });
      res.end(body);
    });
    server.listen(0, '127.0.0.1', resolve);
  });
}

(async () => {
  await startServer();
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  async function pageWithThrottle() {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 1250000, uploadThroughput: 500000 });
    return { ctx, page, errors };
  }
  try {
    const { ctx, page, errors } = await pageWithThrottle();
    for (const phase of ['cold', 'warm']) {
      requests = [];
      const started = Date.now();
      await page.goto(base + '/');
      await page.waitForFunction(() => window.__game?.state?.ready, null, { timeout: 60000 });
      const elapsed = Date.now() - started;
      const total = requests.reduce((sum, r) => sum + r.size, 0);
      const bins = requests.filter(r => r.path.endsWith('.bin')).length;
      console.log(JSON.stringify({ phase, elapsed, bytes: total, requests }));
      if (phase === 'cold') {
        assert.equal(bins, 1, 'cold load should request the packed campus exactly once');
        assert(total < 3_000_000, 'cold first transfer should be under 3 MB');
        assert(requests.some(r => r.path === 'index.html') && requests.some(r => /app-.*\.js$/.test(r.path)), 'should use split assets');
      } else {
        assert.equal(bins, 0, 'warm load should hit cached campus map');
        assert(total <= 50_000, 'warm load should not refetch large assets');
      }
      await page.tap('#tourBtn');
      await page.waitForFunction(() => window.__game?.state?.started, null, { timeout: 15000 });
      assert.deepEqual(errors, []);
      await page.goto('about:blank');
    }
    await ctx.close();

    // A host may add Content-Encoding: gzip to .bin itself. fetch() then decodes it;
    // the loader must not try to inflate it a second time.
    forceGzipBin = true;
    const gz = await pageWithThrottle();
    requests = [];
    await gz.page.goto(base + '/');
    await gz.page.waitForFunction(() => window.__game?.state?.ready, null, { timeout: 60000 });
    console.log(JSON.stringify({ phase: 'gzip-bin', bytes: requests.reduce((s, r) => s + r.size, 0), binGzip: true }));
    assert(requests.some(r => r.path.endsWith('.bin')));
    assert.deepEqual(gz.errors, []);
    await gz.ctx.close();
    console.log('MOBILE_LOAD_PASS');
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exit(1); });
