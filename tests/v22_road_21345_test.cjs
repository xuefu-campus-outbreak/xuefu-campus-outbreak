// v8.1 北庭→回字楼路（21345）：照片墙在右（西侧 N2），绿玻璃雨棚在左（东侧 E1），过桥右侧灰圆柱柱廊；
// 环校跑道双向各 1.8m 范围仍然净空，道路可走通。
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
      let panel = null;
      const cols = [];
      g.scene.traverse(o => {
        if (o.name === '身边榜样 · 学生肖像墙') panel = { x: o.position.x, y: -o.position.z, z: o.position.y, rot: o.rotation.y, visible: o.visible, w: o.geometry.parameters.width, h: o.geometry.parameters.height };
        if (o.name === '回字楼侧廊 · 灰色圆柱') cols.push({ x: +o.position.x.toFixed(2), y: +(-o.position.z).toFixed(2), top: +(o.position.y + 1.89).toFixed(2) });
      });
      cols.sort((a, b) => a.y - b.y);
      // 沿 21345 路段检查环校跑道（3.6m 宽）双向 1.8m 以及 ±1.2m 采样是否被新构件碰撞。
      const s = g.trackSamples; let blocked = 0;
      for (let i = 0; i < s.length; i++) {
        const [x, y] = s[i]; if (y < 60 || y > 83 || x < 0) continue;
        const a = s[(i - 1 + s.length) % s.length], b = s[(i + 1) % s.length];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
        for (const off of [-1.8, -1.2, -.6, 0, .6, 1.2, 1.8]) {
          const X = x - ty * off, Y = y + tx * off;
          g.teleport(X, Y); if (g.collidesAt(X, Y)) blocked++;
        }
      }
      g.teleport(5.5, 80); const path = [];
      for (let i = 0; i < 80; i++) { g.movePlayer(0, -.25); if (i % 16 === 15) path.push([+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)]); }
      g.teleport(2.72, 55.1); const columnBlocks = g.collidesAt(2.72, 55.1);
      g.teleport(2.72, 53.2); const nearColumnFree = !g.collidesAt(2.72, 53.2);
      return { panel, cols, blocked, path, columnBlocks, nearColumnFree };
    });
    console.log(JSON.stringify(data));
    assert(data.panel, '应有“身边榜样”照片墙');
    assert(data.panel.visible && data.panel.x < 3.3 && data.panel.x > 2.8, '照片墙应贴在道路右侧（西侧 N2）外墙 x≈3.04');
    assert(Math.abs(data.panel.y - 65.35) < .1 && data.panel.rot > 1.4, '照片墙应面朝东（朝道路）');
    assert(data.cols.length === 4, '道路右侧过桥后应有 4 根灰圆柱');
    assert(data.cols.every(c => Math.abs(c.x - 2.72) < .05 && c.y < 60 && c.y > 45), '柱廊应沿道路西侧 y45..60 布置');
    assert.equal(data.columnBlocks, true, '灰圆柱应有真实碰撞');
    assert.equal(data.nearColumnFree, true);
    assert.equal(data.blocked, 0, '新增雨棚/柱廊/照片墙不得碰撞环校跑道双向 1.8m');
    assert(Math.abs(data.path[data.path.length - 1][1] - 60) < .1 && Math.abs(data.path[data.path.length - 1][2]) < .02, '21345 路面应可从 y80 走到 y60');
    assert.deepEqual(errors, []);
    console.log('ROAD_21345_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
