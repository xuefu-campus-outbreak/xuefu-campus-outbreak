// v8.1 德文广场：北侧平主席台可步行上下；旗杆在草坪南侧中段；旧斜砖坡已移除。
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
      const V = g.camera.position.constructor;
      function walk(x, y, tx, ty) {
        g.teleport(x, y);
        const path = [];
        const n = Math.ceil(Math.hypot(tx - x, ty - y) / .35);
        for (let i = 0; i < n; i++) {
          g.movePlayer((tx - g.state.px) / (n - i), (ty - g.state.py) / (n - i));
          path.push([+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)]);
        }
        return path;
      }
      const measured = {
        ground: { top: g.ground(-19, 60), forecourt: g.ground(-20, 57), westMid: g.ground(-42.5, 56), eastMid: g.ground(1, 56), field: g.ground(-19, 50) },
        surfaces: { top: g.surface(-19, 65, 0), forecourt: g.surface(-20, 57, -3.6) },
      };
      const west = walk(-42.5, 51.5, -42.5, 60.2);
      const westEnd = [g.state.px, g.state.py, g.state.feet];
      const across = walk(-42.5, 60.2, -16.3, 66.7);
      const acrossEnd = [g.state.px, g.state.py, g.state.feet];
      const east = walk(1.0, 51.5, 1.0, 60.2);
      const eastEnd = [g.state.px, g.state.py, g.state.feet];
      const flagNodes = [];
      g.scene.traverse(o => {
        if (!o.isMesh || !/^(主旗杆|德文广场.*升旗台)/.test(o.name || '')) return;
        const p = new V(); o.getWorldPosition(p); flagNodes.push([o.name, +p.x.toFixed(2), +p.y.toFixed(2), +(-p.z).toFixed(2)]);
      });
      g.teleport(-23, 11); const flagBlocked = g.collidesAt(-23, 8.8);
      g.teleport(-37.3, 11); const oldFlagFree = g.collidesAt(-37.3, 8.8);
      return { measured, west, westEnd, acrossEnd, eastEnd, flagNodes, flagBlocked, oldFlagFree };
    });
    const { measured, west, westEnd, acrossEnd, eastEnd, flagNodes, flagBlocked, oldFlagFree } = data;
    console.log(JSON.stringify({ measured, westEnd, acrossEnd, eastEnd, flagNodes, flagBlocked, oldFlagFree }));
    assert.equal(measured.ground.top, 0, '主席台顶面应为平面 z=0');
    assert.equal(measured.ground.forecourt, -3.6, '台前应是平整的 -3.6 场地，而不是斜砖坡');
    assert.equal(measured.ground.field, -3.6);
    assert(Math.abs(measured.ground.westMid + 2.16) < .02, '西侧台阶应是连续下行踏步坡面');
    assert(Math.abs(measured.ground.eastMid + 2.16) < .02, '东侧台阶应是连续下行踏步坡面');
    assert(Math.abs(westEnd[2]) < .02 && Math.abs(westEnd[1] - 60.2) < .05, '应从西侧台阶走上平台');
    assert(Math.abs(acrossEnd[2]) < .02 && Math.abs(acrossEnd[0] + 16.3) < .08, '应能沿平台走到报告厅门廊前');
    assert(Math.abs(eastEnd[2]) < .02 && Math.abs(eastEnd[1] - 60.2) < .05, '应从东侧台阶走上平台');
    assert(flagNodes.length >= 6, '旗杆与升旗台网格应存在');
    assert(flagNodes.every(n => /^主旗杆/.test(n[0]) ? Math.abs(n[1] + 23.0) < .05 : Math.abs(n[1] + 23.71) < .05), '旗杆应位于草坪南侧中段 x≈-23');
    assert(flagNodes.some(n => /^主旗杆/.test(n[0]) && n[3] > 7 && n[3] < 11), '旗杆仍在草坪南侧 y≈8.8');
    assert.equal(flagBlocked, true, '旗杆台应阻挡玩家穿过');
    assert.equal(oldFlagFree, false, '西南角旧旗杆位置不应再有旗杆碰撞');
    assert.deepEqual(errors, []);
    console.log('STAGE_FLAG_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
