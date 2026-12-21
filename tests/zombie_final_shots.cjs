const { chromium } = require('playwright-core'); const { pathToFileURL } = require('url'); const path = require('path'), fs = require('fs');
(async () => {
  const out = path.resolve(__dirname, '..', '..', 'outputs', '丧尸危机运行截图'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = []; p.on('pageerror', e => { errs.push(String(e)); console.log('PAGEERR', String(e).slice(0, 500)); });
    await p.goto(pathToFileURL(path.resolve('学府校区·丧尸危机.html')).href); await p.waitForFunction(() => window.__game && window.__game.state.ready, null, { timeout: 120000 }); await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(out, '00_学府校区·丧尸危机_开始界面.png') }); await p.click('#startBtn'); await p.waitForTimeout(800);
    await p.evaluate(() => { const S = window.__game.zombies.debug.S; S.intermission = 999; S.waveActive = false; window.__game.teleport(35, 41); window.__game.setHeading(-72); window.__game.view(.25); window.__game.refresh(); });
    await p.waitForTimeout(250); await p.keyboard.press('KeyE'); await p.waitForTimeout(350);
    const spawn = async (arr) => p.evaluate(arr => { const G = window.__game, Z = G.zombies, S = Z.debug.S, pg = G.state; for (const o of arr) { const z = Z.debug.spawnZombie(o.type || 'walker'); const h = pg.headingDeg * Math.PI / 180; const rx = Math.cos(h), ry = -Math.sin(h); z.x = pg.px + Math.sin(h) * o.dist + rx * o.off; z.y = pg.py + Math.cos(h) * o.dist + ry * o.off; z.floor = pg.feet; z.spawnT = 1; z.stun = o.stun == null ? 999 : o.stun; z.attackCd = 999; z.group.position.set(z.x, z.floor, -z.y); } G.refresh(); }, arr);
    const aim = async (idx, off = 1.08) => p.evaluate(({ idx, off }) => { const G = window.__game, Z = G.zombies, z = Z.debug.S.zombies[idx]; if (!z) return null; Z.debug.aimAt(z.x, z.y, z.floor + off * z.cfg.scale); G.refresh(); return { id: idx, type: z.type, x: z.x, y: z.y }; }, { idx, off });
    const freeze = async on => p.evaluate(v => { window.__game.state.paused = v; }, on);
    await spawn([{ type: 'walker', dist: 4.8, off: -1.65 }, { type: 'runner', dist: 5.4, off: .15 }, { type: 'brute', dist: 6.6, off: 1.75 }]); await p.waitForTimeout(650);
    await p.screenshot({ path: path.join(out, '01_第一人称_手枪与三种丧尸.png') });
    // shotgun: one real mouse press, freeze the frame for the muzzle/tracer
    const freshWeapon = async id => { await p.evaluate(() => window.__game.zombies.restartRun()); await p.waitForTimeout(480); await p.keyboard.press('KeyE'); await p.waitForTimeout(280); await p.evaluate(id => { const Z = window.__game.zombies; Z.debug.S.intermission = 999; Z.debug.S.fireCooldown = 0; if (id) Z.debug.give(id, 1); }, id); await p.waitForTimeout(260); };
    await freshWeapon('shotgun');
    await spawn([{ type: 'walker', dist: 3.6, off: -1.15 }, { type: 'walker', dist: 3.8, off: .05 }, { type: 'runner', dist: 4.1, off: 1.2 }]); await aim(1, 1.0); await p.waitForTimeout(300);
    await p.mouse.down(); await p.waitForTimeout(45); await freeze(true); await p.waitForTimeout(60); await p.screenshot({ path: path.join(out, '02_守门员霰弹枪_真实开火.png') }); await p.mouse.up(); await p.waitForTimeout(80); await freeze(false); await p.waitForTimeout(700);
    // grenade: real mouse throw, wait for explosion, freeze the blast
    await freshWeapon('grenade');
    await spawn([{ type: 'walker', dist: 5.0, off: -1.4 }, { type: 'walker', dist: 5.1, off: -.45 }, { type: 'runner', dist: 5.1, off: .55 }, { type: 'walker', dist: 5.2, off: 1.45 }]); await aim(1, 1.0); await p.waitForTimeout(300);
    await p.mouse.down(); await p.waitForTimeout(45); await p.mouse.up();
    let blast = false; for (let i = 0; i < 180; i++) { await p.waitForTimeout(25); blast = await p.evaluate(() => window.__game.zombies.debug.S.blasts.length > 0); if (blast) break; }
    await p.waitForTimeout(55); await freeze(true); await p.waitForTimeout(70); await p.screenshot({ path: path.join(out, '03_手榴弹_爆炸范围伤害.png') }); await freeze(false); await p.waitForTimeout(450);
    console.log('grenade exploded', blast, await p.evaluate(() => ({ kills: window.__game.zombies.state.kills, cur: window.__game.zombies.state.current })));
    // crowbar: real swing close range
    await freshWeapon('crowbar');
    await spawn([{ type: 'walker', dist: 1.8, off: 0 }, { type: 'runner', dist: 2.2, off: 1.2 }]); await aim(0, 1.05); await p.waitForTimeout(300);
    await p.mouse.down(); await p.waitForTimeout(40); await freeze(true); await p.waitForTimeout(60); await p.screenshot({ path: path.join(out, '04_红色撬棍_近战击退.png') }); await p.mouse.up(); await freeze(false); await p.waitForTimeout(500);
    // all weapons inventory / assault rifle
    await freshWeapon('crowbar'); await p.evaluate(() => { const Z = window.__game.zombies; for (const id of ['smg', 'shotgun', 'rifle', 'sniper', 'grenade', 'bottle']) Z.debug.give(id, 1); Z.debug.setCurrent('rifle'); Z.debug.S.health = 74; Z.debug.S.fireCooldown = 0; Z.debug.S.intermission = 999; }); await p.waitForTimeout(400);
    await spawn([{ type: 'walker', dist: 5.2, off: -1.8 }, { type: 'runner', dist: 5.8, off: -0.5 }, { type: 'brute', dist: 6.3, off: 1.1 }, { type: 'walker', dist: 6.1, off: 2.2 }]); await p.waitForTimeout(650);
    await p.screenshot({ path: path.join(out, '05_五把枪械与投掷物_完整武器栏.png') });
    // natural first wave banner
    await p.evaluate(() => { window.__game.zombies.restartRun(); }); await p.waitForTimeout(650); await p.keyboard.press('KeyE'); await p.waitForTimeout(200); await p.evaluate(() => { window.__game.zombies.debug.S.intermission = .08; }); await p.waitForTimeout(520);
    await p.screenshot({ path: path.join(out, '06_第一波感染潮_课间骚动.png') });
    // victory
    await p.evaluate(() => { const Z = window.__game.zombies; Z.restartRun(); }); await p.waitForTimeout(380); await p.evaluate(() => { const Z = window.__game.zombies; Z.debug.startWave(5); Z.debug.completeWave(); }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, '07_五波通关_危机解除.png') });
    // death screen
    await p.evaluate(() => { const Z = window.__game.zombies; Z.restartRun(); }); await p.waitForTimeout(350); await p.evaluate(() => { const Z = window.__game.zombies; Z.debug.S.kills = 37; Z.debug.S.headshots = 19; Z.debug.S.score = 4260; Z.debug.S.wave = 4; Z.debug.S.health = 5; Z.debug.S.lastHurt = -99; Z.damagePlayer(20); }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, '08_感染倒下_结算界面.png') });
    fs.writeFileSync(path.join(out, '丧尸危机截图数据.json'), JSON.stringify({ title: await p.title(), errors: errs }, null, 2)); console.log('shots done errors', errs.length);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
