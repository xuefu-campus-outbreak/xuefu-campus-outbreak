const { chromium } = require('playwright-core'); const { pathToFileURL } = require('url'); const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  try {
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = [];
    p.on('pageerror', e => { errs.push(String(e)); console.log('PAGEERR', String(e)); });
    await p.goto(pathToFileURL(path.resolve('学府校区·第一人称探索·实景五版.html')).href);
    await p.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    await p.click('#startBtn'); await p.waitForTimeout(400);
    const res = await p.evaluate(() => {
      const S = window.__game.sports, out = { bank: [], rim: [], air: [] };
      function tryShot(opts) {
        const before = S.state.basketball.goals;
        const l = S.debug.launchBasket('inner-n', opts); const s = S.simulate(3.1); const bb = s.balls.find(x => x.id === l.ballId), sh = bb.shot;
        return { result: sh && sh.result, style: sh && sh.style, rim: sh && sh.touchedRim, board: sh && sh.touchedBoard, goals: s.basketball.goals - before, pos: [+bb.x.toFixed(2), +bb.y.toFixed(2), +bb.gy.toFixed(2)] };
      }
      for (const time of [.9, .98, 1.05, 1.12]) for (const aimDy of [.18, .25, .32, .4]) out.bank.push({ time, aimDy, ...tryShot({ dist: 4.6, time, aimN: .25, aimDy }) });
      for (const aimDx of [.22, .28, .34, .4, .46, .52]) for (const time of [.9, 1.0]) out.rim.push({ aimDx, time, ...tryShot({ dist: 4.6, time, aimDx }) });
      for (const aimDx of [1.2, 1.6]) out.air.push({ aimDx, ...tryShot({ dist: 4.6, time: .92, aimDx, aimDy: .2 }) });
      return out;
    });
    for (const k of ['bank', 'rim', 'air']) {
      console.log('---' + k);
      const rows = res[k];
      const best = rows.filter(r => k === 'bank' ? r.style === 'bank' : k === 'rim' ? r.result === 'miss' && r.rim : r.result === 'miss').slice(0, 12);
      console.log(best.map(r => JSON.stringify(r)).join('\n'));
      console.log('summary', JSON.stringify(rows.map(r => ({ time: r.time, aimDx: r.aimDx, aimDy: r.aimDy, result: r.result, style: r.style, rim: r.rim, board: r.board }))));
    }
    console.log('ERRS', errs.length);
    fs.writeFileSync('shots_work/basket_variants_result.json', JSON.stringify(res, null, 2));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
