// v8.1 后操场：整体抬高 2m，经西北侧楼梯上去；主席台再抬 1.5m；外场篮球地板/篮筐/球均随地形同步；
// 灰色竖格栅场馆 + 红底标语 + 红色看台已替代旧红砖“品学力行”主席台。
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
      const c = Math.cos(Math.PI / 20), s = Math.sin(Math.PI / 20);
      const P = (u, v) => [75.95 + c * u + s * v, -54.18 - s * u + c * v];
      // 西北侧坡道：u -32.38..-28.3, v=30.5；走上去应到 2m。
      const [sx, sy] = P(-33.6, 30.5), [ex, ey] = P(-27.2, 30.5);
      g.teleport(sx, sy); const start = [+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)];
      for (let i = 0; i < 60; i++) { g.movePlayer((ex - g.state.px) * .2, (ey - g.state.py) * .2); }
      const top = [+g.state.px.toFixed(2), +g.state.py.toFixed(2), +g.state.feet.toFixed(2)];
      const zones = Object.fromEntries(g.sports.zones.map(z => [z.id, z]));
      const outerHoops = g.sports.hoops.filter(h => h.zoneId === 'outer').map(h => [+h.center.x.toFixed(2), +h.center.y.toFixed(2), +(-h.center.z).toFixed(2)]);
      let oldStage = 0, banner = null, stair = null, wall = null, fill = null, oldMotto = 0, mottoWall = null, fence = null;
      g.scene.traverse(o => {
        if (o.name === '后操场 · 上台阶楼梯') stair = { steps: o.userData.steps, width: o.userData.width, rise: o.userData.rise, landing: o.userData.landing };
        if (o.name === '后操场 · 高差挡土墙') wall = { top: o.userData.top, perimeter: o.userData.perimeter };
        if (o.name === '后操场 · 台面填实层') fill = { top: o.userData.top, fills: o.userData.fills };
        if (o.name === '后操场 · 毛主席题词墙') mottoWall = { text: o.userData.inscription, x: +o.position.x.toFixed(1), h: +o.position.y.toFixed(2), gy: +(-o.position.z).toFixed(1) };
        if (o.name === '后操场 · 边界围栏') fence = o.userData;
        if (/^品[ _]学[ _]力[ _]行/.test(o.name || '') && o.visible) oldMotto++;
        if (!o.isMesh || !o.visible) return;
        if (/^外场 · 主席台与灯架/.test(o.name || '')) oldStage++;
        if (o.name === '后操场 · 红底标语') banner = [+o.position.x.toFixed(1), +o.position.y.toFixed(2), +(-o.position.z).toFixed(1)];
      });
      const [tx, ty] = P(26, -2);
      return { start, top, grounds: [g.ground(75.95, -54.18), g.ground(73, -42), g.surface(101, -62, 3.5)], surfaces: [g.surface(101, -62, 3.5), g.surface(73, -42, 2)],
        outerFloor: zones.outer.floor, outerHoops, oldStage, banner, stair, wall, fill, oldMotto, mottoWall, fence, stagePos: [+tx.toFixed(1), +ty.toFixed(1)] };
    });
    console.log(JSON.stringify(data));
    assert(Math.abs(data.top[2] - 2) < .08 && Math.abs(data.start[2]) < .05, '后操场应能从西/西北侧楼梯从 0 上到 2m');
    assert(Math.abs(data.grounds[0] - 2) < .03 && Math.abs(data.grounds[1] - 2) < .03, '后操场基准高差应为 2m');
    assert(Math.abs(data.grounds[2] - 3.5) < .05, '主席台顶面应为 2+1.5=3.5m');
    assert(Math.abs(data.surfaces[0] - 3.5) < .05 && Math.abs(data.surfaces[1] - 2) < .05, 'surface() 应同步后场/主席台高度');
    assert(Math.abs(data.outerFloor - 2.132) < .02, '外场篮球场地板应提高 2m（0.132→2.132）');
    assert(data.outerHoops.length === 6 && data.outerHoops.every(h => Math.abs(h[1] - 5.165) < .03), '外场 6 副篮筐应整体提高 2m');
    assert.equal(data.oldStage, 0, '旧红砖“品学力行”主席台/灯架 GLB 应已隐藏');
    assert(data.banner, '新灰格栅场馆的红底标语应存在');
    assert(data.stair && data.stair.steps === 10 && data.stair.width === 5 && data.stair.rise === 2, '必须有实体楼梯与坡道对齐连接（10 级、5m 宽、2m 升至后操场）');
    assert(Math.abs(data.stair.landing - 2.079) < .005, '楼梯最上级应与 2.079m 环形跑道面齐平');
    assert(data.wall && data.wall.perimeter === true && Math.abs(data.wall.top - 2.079) < .005, '后操场抬高台面四周应有实体挡土墙（顶面 2.079m 与跑道齐平，封住 2m 高差）');
    assert(data.fill && data.fill.fills === true && Math.abs(data.fill.top - 2.077) < .005, '挡土墙内缘到跑道之间的环带/空腔应有红跑道同色填实层（顶面 2.077m，仅低于跑道 2mm）');
    assert.equal(data.oldMotto, 0, '旧“品学力行”浮空金字应已全部隐藏（后场南侧）');
    assert(data.mottoWall && data.mottoWall.text === '发展体育运动 增强人民体质 毛泽东', '应按实景照片建毛主席题词石墙（发展体育运动 增强人民体质 毛泽东）');
    assert(Math.abs(data.mottoWall.gy + 88.9) < 1.5 && Math.abs(data.mottoWall.h - 3.5) < 1.0, '题词墙应立在后操场南边界跑道上，不再浮空');
    assert(data.fence && data.fence.posts >= 40 && data.fence.pickets >= 500 && data.fence.height >= 1, '后操场边界应加实体铁艺围栏（立柱/密排竖杆/上下横杆）');
    assert.deepEqual(errors, []);
    console.log('REAR_FIELD_PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
