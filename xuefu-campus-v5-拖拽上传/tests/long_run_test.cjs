const { chromium } = require('playwright-core'); const { pathToFileURL } = require('url'); const path = require('path'), fs = require('fs');
const DURATION = Number(process.argv[2] || 120) * 1000;
(async () => {
  const errs = [];
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => { errs.push(String(e)); console.log('PAGEERR', String(e)); });
    p.on('console', m => { if (m.type() === 'error') console.log('CERR', m.text().slice(0, 240)); });
    await p.goto(pathToFileURL(path.resolve('学府校区·第一人称探索·实景五版.html')).href);
    await p.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    await p.click('#startBtn'); await p.waitForTimeout(900);
    await p.evaluate(() => {
      const G = window.__game, S = G.sports; const start = performance.now();
      window.__long = { start, samples: [], errors: [], actions: 0, frames: 0, lastFrame: start, worstFrame: 0, phase: -1, phaseTick: 0, lastHeld: null };
      window.__longLog = window.__long;
      function frame(t) { const L = window.__long; if (L.lastFrame) L.worstFrame = Math.max(L.worstFrame, t - L.lastFrame); L.lastFrame = t; L.frames++; requestAnimationFrame(frame); }
      requestAnimationFrame(frame);
      function sample() {
        const L = window.__long, s = S.state, r = G.renderer.info.memory;
        const now = performance.now(), mem = performance.memory ? performance.memory.usedJSHeapSize : null;
        L.samples.push({ t: +((now - start) / 1000).toFixed(1), fps: +(L.frames / ((now - (L.lastSample || start)) / 1000)).toFixed(1), frames: L.frames, worstFrameMs: +L.worstFrame.toFixed(1), heapMB: mem == null ? null : +(mem / 1048576).toFixed(2), geometries: r.geometries, textures: r.textures, calls: G.renderer.info.render.calls, triangles: G.renderer.info.render.triangles, maxStepMs: +s.stats.maxStepMs.toFixed(2), actions: L.actions, ledIndex: G.led.state().index, ledText: G.led.state().text, bb: { shots: s.basketball.totals.shots, goals: s.basketball.totals.goals, score: s.saved.basketball.best.timed.score, roundOver: s.basketball.roundOver }, soccer: { shots: s.soccer.totals.shots, goals: s.soccer.totals.goals, roundOver: s.soccer.roundOver, mode: s.soccer.mode }, activeBalls: s.balls.filter(b => b.state === 'flying' || b.state === 'recovering').length, saved: s.stats });
        L.frames = 0; L.worstFrame = 0; L.lastSample = now;
      }
      window.__longSample = setInterval(sample, 10000);
      // Continuous mixed workload: real shooting methods, AI keeper, plus the normal rebound loop
      // (the test harness teleports to the landed ball and calls the same tryPickup() as pressing E,
      // then walks back to the shooting spot — the ball itself never auto-returns).
      window.__longWork = setInterval(() => {
        const L = window.__long, now = performance.now(), elapsed = (now - start) / 1000, phase = Math.floor(elapsed / 30) % 2;
        if (phase !== window.__long.phase) { window.__long.phase = phase; window.__long.phaseTick = 0;
          if (phase === 0) { G.teleport(34, 54.4); G.setHeading(0); G.view(.35); }
          else { G.teleport(-23, 30); G.setHeading(270); G.view(.11); }
        }
        const k = window.__long.phaseTick++;
        try {
          if (phase === 0) {
            let s = S.state;
            if (k === 0) { G.teleport(34, 54.4); G.setHeading(0); G.view(.35); S.selectBasketMode('free'); }
            s = S.state;
            if (s.heldBallId) {
              S.shootBasketball(k % 6 === 5 ? .46 : .34);
            } else {
              const b = s.balls.find(x => x.kind === 'basketball' && x.zone === 'inner' && x.visible && (x.state === 'free' || x.state === 'ready') && (!x.shot || x.shot.result));
              if (b) { G.teleport(b.x, b.gy - .45); S.tryPickup(Infinity); if (S.state.heldBallId) { G.teleport(34, 54.4); G.setHeading(0); G.view(.35); } }
            }
          } else {
            let s = S.state;
            if (k === 0 || s.soccer.roundOver) { G.teleport(-23, 30); G.setHeading(270); G.view(.11); S.setKeeper(true); S.setKeeperDifficulty(1); S.selectSoccerMode('penalty'); }
            const target = S.state.soccer.targetGoalId || 'west';
            S.debug.launchSoccer(target, { dist: 9, aimHeight: .8, aimLateral: k % 3 === 1 ? 2.9 : .7, time: .62 });
          }
          L.actions++;
        } catch (e) { L.errors.push(String(e)); }
      }, 2250);
    });
    // Wait in small slices, letting the model see nothing until the test finishes.
    await p.waitForTimeout(DURATION + 1500);
    const result = await p.evaluate(() => { const L = window.__long; clearInterval(window.__longWork); clearInterval(window.__longSample); const G = window.__game, S = G.sports.state; return { samples: L.samples, actions: L.actions, errors: L.errors, final: { clock: +S.clock.toFixed(1), basketball: S.basketball.totals, soccer: S.soccer.totals, saved: S.saved, balls: S.balls.map(b => ({ id: b.id, state: b.state, x: b.x, gy: b.gy, y: b.y })), ledIndex: G.led.state().index, ledText: G.led.state().text, rendererMemory: G.renderer.info.memory, programCount: G.renderer.info.programs ? G.renderer.info.programs.length : null }, pageErrors: window.__long.errors, durationSec: +((performance.now() - L.start) / 1000).toFixed(1) }; });
    result.nodeErrors = errs;
    fs.writeFileSync('shots_work/long_run_result.json', JSON.stringify(result, null, 2));
    console.log('LONG_RUN', JSON.stringify({ actions: result.actions, durationSec: result.durationSec, errors: result.errors, nodeErrors: errs, samples: result.samples, finalTotals: { bb: result.final.basketball, soc: result.final.soccer, led: result.final.ledText, memory: result.final.rendererMemory } }, null, 1));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
