// v8.1.2 主菜单落雪：主版本标题页有可见飘雪 Canvas、不挡点击；圣诞版仍用全屏 xmasSnow（不重复叠加）。
const { chromium } = require('playwright-core');
const path = require('path');
const { pathToFileURL } = require('url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href);
    await page.waitForSelector('#startBtn:enabled', { timeout: 90000 });
    await page.waitForTimeout(600);
    const sample = () => page.evaluate(() => {
      const c = document.getElementById('menuSnow'); if (!c) return null;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0, s = 0; for (let i = 3; i < d.length; i += 4 * 43) { if (d[i] > 0) n++; s += d[i]; }
      return { w: c.width, h: c.height, ptr: getComputedStyle(c).pointerEvents, z: getComputedStyle(c).zIndex, n, s };
    });
    const a = await sample(); await page.waitForTimeout(550); const b = await sample();
    console.log('MENU_SNOW', JSON.stringify({ a, b }));
    assert(a && a.w > 0 && b && b.w === a.w, '主版本主菜单应有 #menuSnow 且随视口初始化');
    assert(a.ptr === 'none', '雪 Canvas 不得拦截点击');
    assert(a.n > 0 || a.s > 0, '主菜单应有可见雪花像素');
    assert(a.s !== b.s || a.n !== b.n, '雪花应在飘落（两帧像素统计不同）');
    // 在主菜单点按仍可进入（雪层不挡按钮）。
    await page.locator('#tourBtn').click(); await page.waitForTimeout(900);
    assert(await page.evaluate(() => __game.state.started), '雪层下主菜单按钮应仍可点击并进入游戏');
    assert(await page.evaluate(() => document.getElementById('start').hidden), '进入后主菜单应隐藏，雪随之停绘');
    assert.deepEqual(errors, []);
    // 圣诞版：仍有全屏 xmasSnow；menuSnow 跳过避免双层。
    const p2 = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    await p2.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·圣诞特别版.html')).href);
    await p2.waitForSelector('#startBtn:enabled', { timeout: 90000 });
    const xm = await p2.evaluate(() => ({ xmas: !!document.getElementById('xmasSnow'), menu: !!document.getElementById('menuSnow') }));
    console.log('XMAS_SNOW', JSON.stringify(xm));
    assert(xm.xmas && !xm.menu, '圣诞版只保留全屏 xmasSnow，不重复叠加 menuSnow');
    await p2.close(); await page.close();
    console.log('MENU_SNOW_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
