// v8.0.1 画质回归：手机默认必须是完整高画质（原始 GLB，不降画质）；?quality=low 仅手动可选。
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const assert = require('node:assert/strict');
const OUT = path.resolve('shots_work');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),
    headless: true,
    args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  });
  try {
    for (const q of ['', '?quality=low']) {
      const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', e => errs.push(String(e)));
      const t = Date.now();
      await p.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href + (q || ''));
      await p.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
      const ready = Date.now() - t;
      const s = await p.evaluate(() => ({
        shadows: __game.renderer.shadowMap.enabled,
        env: !!__game.scene.environment,
        pixelRatio: __game.renderer.getPixelRatio(),
        canvas: [document.getElementById('scene').width, document.getElementById('scene').height],
        antialias: __game.renderer.getContextAttributes ? __game.renderer.getContextAttributes().antialias : null,
        marks: window.__loadMarks,
      }));
      console.log((q || 'default'), 'ready', ready, 'errs', errs.length, JSON.stringify(s));
      assert.deepEqual(errs, []);
      if (!q) {
        assert.equal(s.shadows, true, '手机默认应开启阴影（完整高画质）');
        assert.equal(s.env, true, '手机默认应开启环境反射');
        assert.equal(s.antialias, true, '手机默认应开启抗锯齿');
        assert.equal(s.pixelRatio, 1.25, '手机默认应使用 1.25× 像素比');
        assert.deepEqual(s.canvas, [1055, 487], '844×390 @ DPR2 × 1.25 -> 1055×487 画布');
      } else {
        assert.equal(s.shadows, false, '?quality=low 手动模式应关闭阴影');
        assert.equal(s.env, false, '?quality=low 手动模式应关闭环境反射');
        assert.equal(s.pixelRatio, 1, '?quality=low 手动模式 pixelRatio=1');
        assert.deepEqual(s.canvas, [844, 390], '?quality=low 手动模式 844×390 画布');
      }
      await p.screenshot({ path: path.join(OUT, q ? 'v17_quality_low_start.png' : 'v17_quality_default_high_start.png') });
      await ctx.close();
    }
    console.log('QUALITY_DEFAULT_PASS');
  } finally {
    await b.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
