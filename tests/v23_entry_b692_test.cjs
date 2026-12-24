// v8.1 入校弯道 b692：橙色四柱牌坊已剔除；红砖白条塔楼、教师风采墙、日新楼竖招/校徽与白色门框已落位；
// 塔楼不碰环校跑道，进校路面仍可走。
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
    await page.click('#tourBtn');
    await page.waitForTimeout(350);
    const data = await page.evaluate(() => {
      const g = __game;
      let oldGate = 0; const named = {};
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        if (o.visible && /入口砖廊及连梁/.test(o.name || '')) oldGate++;
        if (['入口 · 教师风采公示墙', '日新楼 · 竖招', '日新楼 · 圆形校徽'].includes(o.name)) {
          const p = o.getWorldPosition(o.position.clone()); named[o.name] = [+p.x.toFixed(1), +p.y.toFixed(1), +(-p.z).toFixed(1), o.visible];
        }
      });
      const towerCols = g.colliderBoxes.filter(c => c.x0 < 8.2 && c.x1 > 3 && c.y0 < -26 && c.y1 > -32 && c.h >= 16).map(c => [c.x0, c.x1, c.y0, c.y1, c.h]);
      const s = g.trackSamples; let blocked = 0;
      for (let i = 0; i < s.length; i++) {
        const [x, y] = s[i]; if (y < -42 || y > -22) continue;
        const a = s[(i - 1 + s.length) % s.length], b = s[(i + 1) % s.length];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
        for (const off of [-1.8, -1.2, -.6, 0, .6, 1.2, 1.8]) {
          const X = x - ty * off, Y = y + tx * off; g.teleport(X, Y); if (g.collidesAt(X, Y)) blocked++;
        }
      }
      g.teleport(-8, -40); const path = [];
      for (let i = 0; i < 40; i++) { g.movePlayer(.1, .25); if (i % 8 === 7) path.push([+g.state.px.toFixed(1), +g.state.py.toFixed(1), +g.state.feet.toFixed(2)]); }
      return { oldGate, named, towerCols: towerCols.length, tower: towerCols[0] || null, blocked, path };
    });
    console.log(JSON.stringify(data));
    assert.equal(data.oldGate, 0, '旧橙色四柱牌坊入口砖廊及连梁必须不可见');
    for (const k of ['入口 · 教师风采公示墙', '日新楼 · 竖招', '日新楼 · 圆形校徽']) assert(data.named[k] && data.named[k][3], '缺少 ' + k);
    assert(data.named['入口 · 教师风采公示墙'][0] > 2.5 && data.named['入口 · 教师风采公示墙'][0] < 8.8);
    assert(data.named['日新楼 · 竖招'][1] > 5, '日新楼竖招应位于塔楼上方');
    assert(data.towerCols >= 1, '应存在新红砖白条塔楼实体/碰撞');
    assert.equal(data.blocked, 0, '新塔楼不得碰环校跑道 1.8m 范围');
    assert(data.path[data.path.length - 1][1] > -32 && data.path[data.path.length - 1][2] === 0, '进校路面仍可向北走');
    assert.deepEqual(errors, []);
    console.log('ENTRY_B692_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
