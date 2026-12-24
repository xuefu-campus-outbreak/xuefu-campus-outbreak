// v8.1 回字楼内院立面（051b2）：E1 南立面红褐竖肋/米白横带/白女儿墙+金属栏杆已落位；E1 18 间教室不变，内院篮球场可玩。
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
    await page.click('#tourBtn'); await page.waitForTimeout(350);
    const d = await page.evaluate(() => {
      const g = __game;
      const tag = g.scene.getObjectByName('回字楼内院 · 红褐竖肋立面');
      const e1 = g.classrooms.filter(r => r.id === 'E1');
      const inner = g.sports.zones.find(z => z.id === 'inner');
      const hoop = g.sports.hoops.find(h => h.id === 'inner-n');
      g.teleport(34, 45); const p0 = [g.state.px, g.state.py, g.state.feet];
      for (let i = 0; i < 30; i++) g.movePlayer(0, -.25);
      return { tag: !!tag, e1: e1.length, e1uniq: new Set(e1.map(r => r.L.toFixed(2) + 'x' + r.W.toFixed(2))).size,
        innerFloor: inner.floor, hoopY: +hoop.center.y.toFixed(3), p0, p1: [+g.state.px.toFixed(1), +g.state.py.toFixed(1), +g.state.feet.toFixed(2)] };
    });
    console.log(JSON.stringify(d));
    assert(d.tag, '应存在回字楼内院红褐竖肋立面');
    assert.equal(d.e1, 18, 'E1 原有 18 间教室不得改变');
    assert(d.e1uniq <= 2, 'E1 教室统一建模');
    assert(Math.abs(d.innerFloor - .148) < .01 && Math.abs(d.hoopY - 3.17) < .01, '内院球场数据不动');
    assert(d.p1[1] < d.p0[1] && Math.abs(d.p1[2] - .148) < .02, '内院球场仍可通行');
    assert.deepEqual(errors, []);
    console.log('COURT_FACADE_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
