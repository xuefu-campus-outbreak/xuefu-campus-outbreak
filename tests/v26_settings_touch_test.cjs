// v8.1 设置与手机触屏：默认不再让指南/投篮重叠；触屏键位可拖动+持久化+恢复默认；
// 画质设置默认原画质、可切流畅（重载生效）；音量滑杆+静音持久化。
const { chromium } = require('playwright-core');
const path = require('path');
const { pathToFileURL } = require('url');
const assert = require('node:assert/strict');
const URL = pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href;

const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'],
  });
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    await page.goto(URL); await ready(); await page.waitForTimeout(250);
    await page.locator('#tourBtn').tap(); await page.waitForTimeout(700);

    // 拿球，显示投篮/传球/放下三个键，检查与指南、跳跃、疾跑都不重叠。
    const ball = await page.evaluate(() => { const b = __game.sports.state.balls.find(x => x.id === 'b1'); return { x: b.x, y: b.gy }; });
    await page.evaluate(({ x, y }) => __game.teleport(x, y), ball); await page.waitForTimeout(450);
    await page.locator('#btnInteractTouch').tap(); await page.waitForTimeout(550);
    const boxes = await page.evaluate(() => {
      const ids = ['btnHelpTouch', 'tSportShoot', 'tSportPass', 'tSportDrop', 'btnJumpTouch', 'btnRunTouch', 'btnInteractTouch'];
      return Object.fromEntries(ids.map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, { x: r.x, y: r.y, w: r.width, h: r.height, display: getComputedStyle(document.getElementById(id)).display }]; }));
    });
    console.log('BALL_LAYOUT', JSON.stringify(boxes));
    assert(boxes.tSportShoot.w > 0 && boxes.tSportShoot.y > 0, '拿球后投篮键应显示');
    assert(!overlap(boxes.btnHelpTouch, boxes.tSportShoot), '默认键位下指南与投篮不得重叠');
    assert(!overlap(boxes.btnHelpTouch, boxes.tSportPass) && !overlap(boxes.btnHelpTouch, boxes.tSportDrop), '指南不得盖住传球/放下');
    assert(!overlap(boxes.tSportShoot, boxes.btnJumpTouch) && !overlap(boxes.tSportShoot, boxes.btnRunTouch), '投篮不得盖住跳跃/疾跑');

    // 暂停 → 设置。
    await page.locator('#btnPause').tap(); await page.waitForTimeout(400);
    await page.locator('#settingsBtn').tap(); await page.waitForTimeout(300);
    assert(await page.locator('#settingsModal').isVisible(), '设置面板应打开');
    let s = await page.evaluate(() => ({ q: __game.quality, vol: __game.volume, highActive: document.getElementById('qualityHigh').classList.contains('active'), lowActive: document.getElementById('qualityLow').classList.contains('active'), range: document.getElementById('volumeRange').value }));
    console.log('SETTINGS_INIT', JSON.stringify(s));
    assert.equal(s.q, 'high'); assert(s.highActive && !s.lowActive); assert.equal(s.vol, 42); assert.equal(s.range, '42');
    await page.locator('#volumeRange').evaluate(el => { el.value = '30'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(120);
    s = await page.evaluate(() => ({ vol: __game.volume, saved: localStorage.getItem('xuefu-volume'), gain: __game.audioGain }));
    console.log('VOLUME_30', JSON.stringify(s));
    assert.equal(s.vol, 30); assert.equal(s.saved, '30');
    assert.equal(await page.locator('#volumeVal').innerText(), '30');
    await page.locator('#muteBtn').tap(); await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => __game.soundOn), false, '静音按钮应关闭声音');
    assert.equal(await page.evaluate(() => localStorage.getItem('xuefu-muted')), '1');
    await page.locator('#muteBtn').tap(); await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => __game.soundOn), true);

    // 自定义键位：拖指南到左上，保存。
    await page.locator('#openLayoutBtn').tap(); await page.waitForTimeout(300);
    const ghosts = await page.locator('#touchLayout .layout-ghost').count();
    console.log('LAYOUT_DEBUG', ghosts, JSON.stringify(errors), await page.evaluate(() => ({ hidden: document.getElementById('touchLayout').hidden, cls: document.body.className, disp: getComputedStyle(document.getElementById('touchLayout')).display })));
    assert.equal(ghosts, 8, '应有 8 个可拖动键位（摇杆+7键）');
    const gbox = await page.locator('#touchLayout .layout-ghost[data-id="btnHelpTouch"]').boundingBox();
    await page.mouse.move(gbox.x + gbox.width / 2, gbox.y + gbox.height / 2);
    await page.mouse.down(); await page.mouse.move(120, 96, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(150);
    await page.locator('#layoutSaveBtn').tap(); await page.waitForTimeout(450);
    let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('xuefu-touch-layout-v1') || 'null'));
    console.log('LAYOUT_SAVED', JSON.stringify(saved && { help: saved.btnHelpTouch, shoot: saved.tSportShoot }));
    assert(saved && saved.btnHelpTouch && Math.abs(saved.btnHelpTouch[0] * 844 - 120) < 12 && Math.abs(saved.btnHelpTouch[1] * 390 - 96) < 12, '指南拖拽位置应保存');
    let styled = await page.evaluate(() => { const e = document.getElementById('btnHelpTouch'), r = e.getBoundingClientRect(); return { pos: e.style.position, l: parseFloat(e.style.left), t: parseFloat(e.style.top), cx: r.x + r.width / 2, cy: r.y + r.height / 2, body: document.body.className }; });
    console.log('LAYOUT_APPLIED', JSON.stringify(styled));
    assert.equal(styled.pos, 'fixed'); assert(Math.abs(styled.cx - 120) < 15 && Math.abs(styled.cy - 96) < 15); assert(styled.body.includes('touch-layout-custom'));

    // 持久化：刷新后再进。
    await page.reload(); await ready(); await page.waitForTimeout(250);
    await page.locator('#tourBtn').tap(); await page.waitForTimeout(600);
    styled = await page.evaluate(() => { const e = document.getElementById('btnHelpTouch'); return { pos: e.style.position, l: parseFloat(e.style.left), t: parseFloat(e.style.top) }; });
    assert.equal(styled.pos, 'fixed'); assert(Math.abs(styled.l - saved.btnHelpTouch[0] * 844) < 12 && Math.abs(styled.t - saved.btnHelpTouch[1] * 390) < 12, '刷新后键位应保留');
    assert.equal(await page.evaluate(() => __game.volume), 30, '音量设置应保留');

    // 恢复默认 + 画质切换。
    await page.locator('#btnPause').tap(); await page.waitForTimeout(350);
    await page.locator('#settingsBtn').tap(); await page.waitForTimeout(250);
    await page.locator('#resetLayoutBtn').tap(); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => localStorage.getItem('xuefu-touch-layout-v1')), null);
    assert.equal(await page.evaluate(() => document.getElementById('btnHelpTouch').style.position), '');
    await page.locator('#qualityLow').tap();
    await page.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    let qd = await page.evaluate(() => ({ q: __game.quality, shadows: __game.renderer.shadowMap.enabled, dpr: __game.renderer.getPixelRatio(), url: location.search }));
    console.log('QUALITY_LOW', JSON.stringify(qd));
    assert.equal(qd.q, 'low'); assert.equal(qd.shadows, false); assert.equal(qd.dpr, 1); assert(qd.url.includes('quality=low'));
    await page.waitForTimeout(250); await page.locator('#tourBtn').tap(); await page.waitForTimeout(550);
    await page.locator('#btnPause').tap(); await page.waitForTimeout(350);
    await page.locator('#settingsBtn').tap(); await page.waitForTimeout(250);
    assert(await page.locator('#qualityLow').evaluate(el => el.classList.contains('active')));
    await page.locator('#qualityHigh').tap();
    await page.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    qd = await page.evaluate(() => ({ q: __game.quality, shadows: __game.renderer.shadowMap.enabled, dpr: __game.renderer.getPixelRatio(), url: location.search, vol: __game.volume }));
    console.log('QUALITY_HIGH', JSON.stringify(qd));
    assert.equal(qd.q, 'high'); assert.equal(qd.shadows, true); assert.equal(qd.dpr, 1.25); assert.equal(qd.url, ''); assert.equal(qd.vol, 30);
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log('SETTINGS_TOUCH_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
