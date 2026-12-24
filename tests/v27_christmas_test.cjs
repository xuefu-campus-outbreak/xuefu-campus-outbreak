// v8.1 圣诞特别版：独立文件，不污染主版本；可正常载入、飘雪 Canvas/祝福条/主题标题生效；主版本保持原样。
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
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
    await page.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·圣诞特别版.html')).href);
    await page.waitForSelector('#startBtn:enabled', { timeout: 90000 });
    await page.waitForTimeout(1300);
    const d = await page.evaluate(() => ({ title: document.title, xmas: document.documentElement.classList.contains('xmas'),
      snow: !!document.getElementById('xmasSnow'), snowW: document.getElementById('xmasSnow')?.width || 0,
      hi: document.getElementById('xmasHi')?.textContent || '', badge: getComputedStyle(document.getElementById('start'), '::before').content }));
    console.log(JSON.stringify(d));
    assert(d.title.includes('圣诞特别版'), '标题应为圣诞特别版');
    assert(d.xmas && d.snow && d.snowW > 0, '应启用 xmas 主题与雪 Canvas');
    assert(d.hi.includes('圣诞快乐'), '应有圣诞祝福条');
    await page.screenshot({ path: path.resolve(__dirname, '../../../work/takeover/previews/xmas_start.png') }).catch(() => {});
    await page.locator('#startBtn').click(); await page.waitForTimeout(1800);
    await page.evaluate(() => { if (!__game.zombies.debug.S.zombies.length) __game.zombies.debug.spawnZombie('walker'); });
    await page.waitForTimeout(350);
    const st = await page.evaluate(() => {
      const g = __game, zs = g.zombies.debug.S.zombies, decor = g.scene.getObjectByName('圣诞特别版 · 校园圣诞装饰');
      return { ready: g.state.ready, started: g.state.started, xmasMode: window.__XMAS_MODE__ === true,
        decor: decor ? decor.children.reduce((o, c) => { o[c.name] = (o[c.name] || 0) + (c.name === '圣诞彩灯' ? c.count : 1); return o; }, {}) : null,
        zombies: zs.length, hats: zs.map(z => !!z.group.userData.headG.getObjectByName('santa-hat')) };
    });
    console.log('XMAS_3D', JSON.stringify(st));
    assert(st.ready && st.started, '圣诞特别版应可正常进入战斗/漫游');
    assert(st.xmasMode && st.decor, '圣诞版应加载 3D 圣诞装饰组');
    assert(st.decor['圣诞花环'] === 7 && st.decor['圣诞树'] === 3 && st.decor['圣诞彩灯'] > 100, '花环/圣诞树/彩灯数量应正确');
    assert(st.zombies > 0 && st.hats.length === st.zombies && st.hats.every(Boolean), '圣诞版所有丧尸都应戴圣诞帽（含小/中/大胖子与普通僵尸）');
    await page.screenshot({ path: path.resolve(__dirname, '../../../work/takeover/previews/xmas_play.png') }).catch(() => {});
    assert.deepEqual(errors, []);
    // 主版本不带 xmas。
    const p2 = await browser.newPage({ viewport: { width: 900, height: 600 } });
    await p2.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href);
    await p2.waitForSelector('#startBtn:enabled', { timeout: 90000 });
    const main = await p2.evaluate(() => ({ xmas: document.documentElement.classList.contains('xmas'), snow: !!document.getElementById('xmasSnow'), title: document.title,
      xmasMode: window.__XMAS_MODE__ === true, decor: !!__game.scene.getObjectByName('圣诞特别版 · 校园圣诞装饰') }));
    console.log('MAIN', JSON.stringify(main));
    assert(!main.xmas && !main.snow && !main.title.includes('圣诞') && !main.xmasMode && !main.decor, '主版本不应带圣诞主题/装饰/圣诞帽');
    await p2.close(); await page.close();
    console.log('CHRISTMAS_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
