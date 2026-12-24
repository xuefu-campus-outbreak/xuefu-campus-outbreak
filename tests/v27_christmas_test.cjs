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
    await page.locator('#tourBtn').click(); await page.waitForTimeout(900);
    const st = await page.evaluate(() => ({ ready: __game.state.ready, started: __game.state.started, err: window.__xmasErr || null }));
    assert(st.ready && st.started, '圣诞特别版应可正常进入漫游');
    await page.screenshot({ path: path.resolve(__dirname, '../../../work/takeover/previews/xmas_play.png') }).catch(() => {});
    assert.deepEqual(errors, []);
    // 主版本不带 xmas。
    const p2 = await browser.newPage({ viewport: { width: 900, height: 600 } });
    await p2.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href);
    await p2.waitForSelector('#startBtn:enabled', { timeout: 90000 });
    const main = await p2.evaluate(() => ({ xmas: document.documentElement.classList.contains('xmas'), snow: !!document.getElementById('xmasSnow'), title: document.title }));
    console.log('MAIN', JSON.stringify(main));
    assert(!main.xmas && !main.snow && !main.title.includes('圣诞'), '主版本不应带圣诞主题');
    await p2.close(); await page.close();
    console.log('CHRISTMAS_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
