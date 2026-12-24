// v8.1 北庭：N3 中段连续教室（无中梯/无缺口），两侧 N4/N5 楼梯可上到各层，外廊贯通。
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
      function go(points) {
        for (const [tx, ty] of points) {
          const n = Math.max(1, Math.ceil(Math.hypot(tx - g.state.px, ty - g.state.py) / .3));
          for (let i = 0; i < n; i++) g.movePlayer((tx - g.state.px) / (n - i), (ty - g.state.py) / (n - i));
        }
        return [+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)];
      }
      const n3 = g.classrooms.filter(r => r.id === 'N3');
      const perFloor = [0, 1, 2, 3, 4].map(f => n3.filter(r => r.floor === f).length);
      const n3sizes = [...new Set(n3.map(r => r.L.toFixed(3) + 'x' + r.W.toFixed(3)))];
      const n3gaps = n3.filter(r => r.gap).length;
      const top = [-37.5, 88.675];
      const transfer = [[-38.1, 89.3], [-38.1, 90.3], [-30.8, 90.3], [-31.0, 88.68]];
      const toGallery = [[-38.1, 89.3], [-38.1, 90.3], [-30.8, 90.3], [-30.6, 96.9], [-30.6, 97.5], [-30.0, 98.0]];
      const floors = [];
      for (let target = 1; target <= 4; target++) {
        g.teleport(-31.1, 88.675);
        for (let f = 1; f <= target; f++) { go([top]); if (f < target) go(transfer); }
        const topPos = [+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)];
        const entry = go(toGallery);
        const end = go([[2.0, 98.0]]);
        floors.push({ target, top: topPos, entry, end });
      }
      // East side stair (N5): climb from courtyard to 2F, then follow the link back into N3 gallery.
      g.teleport(-1.6, 95.45);
      const eastTop = go([[5.9, 95.45]]);
      const eastLink = go([[4.8, 93.9], [2.1, 93.9], [-0.6, 93.9], [-3.0, 94.2], [-3.0, 96.9], [-5.1, 97.5], [-25.2, 97.5]]);
      // Central point where the old stair void used to be must be solid walkable gallery on every floor.
      const oldCentre = [1, 2, 3, 4].map(f => g.surface(-20.3, 98.0, f * 3.6));
      return { total: g.classrooms.length, n3: n3.length, perFloor, n3sizes, n3gaps,
        oldCentre, floors, eastTop, eastLink,
        oldStairSign: g.scene.children.some(o => o.isMesh && o.visible && o.material && o.material.map && false) };
    });
    console.log(JSON.stringify(data));
    assert.equal(data.total, 179);
    assert.equal(data.n3, 20, 'N3 连续后每层 4 间、共 5 层');
    assert.deepEqual(data.perFloor, [4, 4, 4, 4, 4]);
    assert.deepEqual(data.n3sizes, ['9.056x9.000'], 'N3 四间教室同尺寸，与统一教室模型一致');
    assert.equal(data.n3gaps, 0, 'N3 教室之间不应再有楼梯缺口');
    assert.deepEqual(data.oldCentre, [3.6, 7.2, 10.8, 14.4], '原中梯位置各层都应为连续外廊');
    for (const f of data.floors) {
      console.log('floor', f.target, 'top', f.top, 'entry', f.entry, 'end', f.end);
      assert(Math.abs(f.end[2] - f.target * 3.6) < .08, `应沿 N4 侧梯到达 ${f.target + 1}F`);
      assert(f.end[0] > 1.8 && Math.abs(f.end[1] - 98.0) < .08, `N3 ${f.target + 1}F 外廊应贯通到东端`);
    }
    console.log('east', data.eastTop, data.eastLink);
    assert(Math.abs(data.eastTop[2] - 3.6) < .08, '东侧 N5 楼梯应能上到 2F');
    assert(data.eastLink[0] > -26 && Math.abs(data.eastLink[2] - 3.6) < .08, '东侧楼梯应能经连廊进入 N3 2F 外廊');
    assert.deepEqual(errors, []);
    console.log('NORTH_CONTINUOUS_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
