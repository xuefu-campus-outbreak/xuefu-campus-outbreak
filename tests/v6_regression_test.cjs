const { chromium } = require('playwright-core'); const { pathToFileURL } = require('url'); const path = require('path'), fs = require('fs');
(async () => {
  const out = path.resolve('shots_work'); const errs = [], results = {};
  const b = await chromium.launch({ executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'), headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
    p.on('pageerror', e => { errs.push(String(e)); console.log('PAGEERR', String(e)); });
    p.on('console', m => { if (m.type() === 'error') console.log('CERR', m.text().slice(0, 300)); });
    await p.goto(pathToFileURL(path.resolve('学府校区·丧尸危机·实景重制版.html')).href);
    await p.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 });
    await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'reg_start.png') });
    await p.click('#startBtn'); await p.waitForTimeout(900); await p.evaluate(()=>{const S=window.__game.zombies.debug.S;S.intermission=99999;S.waveActive=false;S.pickups.forEach(p=>{p.taken=true;p.root.visible=false;});});
    results.start = await p.evaluate(() => { const s = window.__game.state, sp = window.__game.sports.state; return { started: s.started, paused: s.paused, onTrack: s.onTrack, places: s.places, zone: sp.active.zone, balls: sp.balls.length }; });

    // --- stamp still picks with E at its pedestal ---
    await p.evaluate(() => { const G = window.__game; G.teleport(39.7, 36.6); G.setHeading(165); G.view(.05); G.refresh(); });
    await p.waitForTimeout(450);
    results.stampPrompt = await p.evaluate(() => ({ text: document.getElementById('promptText').textContent, show: document.getElementById('prompt').classList.contains('show'), stampN: window.__game.state.stampObjects.filter(s => s.visible).length }));
    await p.keyboard.press('KeyE'); await p.waitForTimeout(500);
    results.stampAfter = await p.evaluate(() => ({ stamps: window.__game.state.stamps, s07: window.__game.state.stampObjects.find(s => s.x === 40).visible, banner: document.getElementById('bannerTitle').textContent }));
    await p.screenshot({ path: path.join(out, 'reg_stamp.png') });

    // --- ball E pickup, Q drop, jump while holding ---
    await p.evaluate(() => { const G = window.__game; G.teleport(33.2, 42.3); G.setHeading(15); G.view(.12); G.refresh(); });
    await p.waitForTimeout(350);
    results.ballPrompt = await p.evaluate(() => ({ text: document.getElementById('promptText').textContent, show: document.getElementById('prompt').classList.contains('show') }));
    await p.keyboard.press('KeyE'); await p.waitForTimeout(400);
    results.held = await p.evaluate(() => { const sp = window.__game.sports.state; return { held: sp.heldBallId, cls: document.body.className, hudShown: document.getElementById('sportsHud') && getComputedStyle(document.getElementById('sportsHud')).visibility }; });
    const y0 = await p.evaluate(() => window.__game.camera.position.y);
    await p.keyboard.press('Space'); await p.waitForTimeout(140);
    const y1 = await p.evaluate(() => window.__game.camera.position.y); await p.waitForTimeout(800);
    results.jumpHeld = { y0: +y0.toFixed(3), y1: +y1.toFixed(3), rose: y1 > y0 + .15, stillHeld: await p.evaluate(() => window.__game.sports.state.heldBallId) };
    await p.keyboard.press('KeyQ'); await p.waitForTimeout(700);
    results.afterQ = await p.evaluate(() => { const sp = window.__game.sports.state; return { held: sp.heldBallId, ball: sp.balls.find(b => b.id === 'b1'), cls: document.body.className }; });

    // --- sprint and walk ---
    await p.evaluate(() => { const G = window.__game; G.reset(); G.teleport(35, 43); G.setHeading(90); G.refresh(); });
    await p.waitForTimeout(250);
    const p0 = await p.evaluate(() => ({ x: window.__game.state.px, y: window.__game.state.py, st: window.__game.state.stamina }));
    await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); await p.waitForTimeout(700); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await p.waitForTimeout(250);
    const p1 = await p.evaluate(() => ({ x: window.__game.state.px, y: window.__game.state.py, st: window.__game.state.stamina }));
    results.sprint = { moved: +Math.hypot(p1.x - p0.x, p1.y - p0.y).toFixed(2), staminaDropped: p1.st < p0.st - .02 };

    // --- existing E6 wall collision, F free walk, F restore ---
    await p.evaluate(() => { const G = window.__game; G.teleport(6.0, 36.75); G.setHeading(90); G.refresh(); }); await p.waitForTimeout(200);
    await p.keyboard.down('KeyW'); await p.waitForTimeout(950); await p.keyboard.up('KeyW'); await p.waitForTimeout(200);
    const wallBlocked = await p.evaluate(() => window.__game.state.px);
    await p.keyboard.press('KeyF'); await p.waitForTimeout(180); const modeOn = await p.textContent('#walkMode');
    await p.evaluate(() => { const G = window.__game; G.teleport(8.0, 36.75); G.setHeading(90); G.refresh(); });
    await p.keyboard.down('KeyW'); await p.waitForTimeout(900); await p.keyboard.up('KeyW'); await p.waitForTimeout(200);
    const wallFree = await p.evaluate(() => window.__game.state.px);
    await p.keyboard.press('KeyF'); await p.waitForTimeout(200); const modeOff = await p.textContent('#walkMode');
    results.wallAndF = { blockedAt: +wallBlocked.toFixed(2), freeAt: +wallFree.toFixed(2), modeOn, modeOff, passedWhenFree: wallFree > wallBlocked + 1.0 };

    // --- map and pause ---
    await p.keyboard.press('KeyM'); await p.waitForTimeout(420); const mapOpen = await p.evaluate(() => window.__game.state.mapOpen);
    await p.screenshot({ path: path.join(out, 'reg_map.png') });
    await p.keyboard.press('KeyM'); await p.waitForTimeout(250); const mapClosed = !(await p.evaluate(() => window.__game.state.mapOpen));
    await p.evaluate(() => document.getElementById('btnPause').click()); await p.waitForTimeout(350);
    const paused = await p.evaluate(() => ({ paused: window.__game.state.paused, shown: !document.getElementById('pause').hidden }));
    await p.click('#resumeBtn'); await p.waitForTimeout(550);
    const resumed = await p.evaluate(() => ({ paused: window.__game.state.paused, locked: window.__game.state.locked }));
    results.mapPause = { mapOpen, mapClosed, paused, resumed };

    // --- full 473 m lap using the real track samples and player update code ---
    await p.evaluate(() => window.__game.reset()); await p.waitForTimeout(180);
    await p.keyboard.down('KeyW');
    const lap = await p.evaluate(() => {
      const G = window.__game, S = G.trackSamples, N = S.length; let st = G.state, idx = 0, best = 1e9;
      for (let i = 0; i < N; i++) { const d = (S[i][0] - st.px) ** 2 + (S[i][1] - st.py) ** 2; if (d < best) { best = d; idx = i; } }
      for (let step = 0; step < N + 16; step++) {
        const i = (idx - step + N) % N, j = (i - 1 + N) % N, a = S[i], c = S[j];
        G.teleport(a[0], a[1]); G.setHeading(Math.atan2(c[0] - a[0], c[1] - a[1]) * 180 / Math.PI); G.simulate(.14, false);
      }
      G.refresh(); st = G.state;
      return { progress: st.trackProgress, done: st.trackDone, dir: st.trackDir, kicker: document.getElementById('bannerKicker').textContent, title: document.getElementById('bannerTitle').textContent };
    });
    await p.keyboard.up('KeyW');
    results.lap = lap; await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'reg_lap.png') });
    results.errors = errs.length;
    fs.writeFileSync('shots_work/regression_result.json', JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 1));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });

