'use strict';

// Run from the directory containing the final HTML. Uses a fresh, nonpersistent Edge context.
// NODE_PATH may point to the project's shared node_modules directory.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

async function run() {
  const file = path.resolve(process.cwd(), '学府校区·丧尸危机·实景重制版.html');
  fs.accessSync(file, fs.constants.R_OK);
  const browser = await chromium.launch({
    channel: 'msedge', headless: true,
    args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu']
  });
  const errors = [];
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    page.on('pageerror', e => errors.push(e.stack || e.message));
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(() => window.__game?.state?.ready && !!window.__game.sports, null, {timeout: 120000});
    await page.click('#startBtn');
    await page.waitForFunction(() => {
      const st = window.__game.state;
      return st.started && !st.paused && !st.mapOpen && !st.helpOpen;
    });

    // Run in one JS task so real-time animation and combat cannot change a test mid-shot.
    // simulate() advances the production fixed-step physics. No score or ball state is injected.
    const report = await page.evaluate(() => {
      const s = window.__game.sports;
      const results = [];
      let checks = 0;
      const ensure = (ok, label, data) => {
        checks++;
        if (!ok) throw Error(label + (data === undefined ? '' : ' ' + JSON.stringify(data)));
      };
      function test(name, fn) {
        const before = checks;
        try { fn(); results.push({name, checks: checks - before}); }
        catch (e) { results.push({name, error: e.message}); }
      }
      const refresh = () => { s.update(0, performance.now()); return s.state; };
      const advance = seconds => { s.simulate(seconds); return refresh(); };
      function move(zone, x, y, heading = 0, pitch = .15) {
        s.debug.placePlayer(x, y, heading, pitch);
        const st = refresh();
        ensure(st.active.inside === zone, '场地识别失败', st.active);
      }
      function click(selector) {
        const el = document.querySelector(selector);
        ensure(el && !el.disabled, '缺少可用控件 ' + selector);
        el.click();
        return refresh();
      }
      function mode(kind, m) {
        const key = kind === 'basketball' ? 'bbmode' : 'smode';
        const st = click('[data-' + key + '="' + m + '"]');
        ensure(st[kind].mode === m && !st.charging && !st[kind].roundOver, '模式切换失败 ' + m, st[kind]);
        ensure(!st[kind].shots && !st[kind].score, '换模式未清空本轮成绩', st[kind]);
        return st;
      }
      const bb = m => mode('basketball', m);
      const fb = m => mode('soccer', m);
      function score(kind, shots, goals, points) {
        const a = s.state[kind];
        const expected = [shots, goals, points];
        const actual = [a.shots, a.goals, a.score];
        const display = ['Shots','Goals','Score'].map(k => Number(document.getElementById('sports' + k).textContent));
        ensure(expected.every((n,i) => actual[i] === n && display[i] === n), '计分或面板不一致', {kind, mode:a.mode, expected, actual, display});
      }
      const basketScore = (...args) => score('basketball', ...args);
      const soccerScore = (...args) => score('soccer', ...args);
      function guidedShot(expectCount = true) {
        const st = refresh(), guide = document.querySelector('.sports-guide');
        const power = parseFloat(guide?.style.left) / 100;
        ensure(st.heldBallId && guide && !guide.hidden && power > 0 && power < 1, '无参考力度', {held:st.heldBallId,power});
        ensure(s.shootBasketball(power) && !s.heldBallId && !s.shootBasketball(power), '投篮释放异常');
        const ball = s.state.balls.find(b => b.id === st.heldBallId);
        ensure(ball?.shot?.counted === expectCount && ball.shot.hoopId === st.aim.target, '投篮目标或计次异常', ball);
        ensure(s.playingSport, '球在空中时运动状态丢失');
      }
      function kick(opts = {}) {
        const target = s.state.soccer.targetGoalId;
        const launch = s.debug.launchSoccer(target, opts);
        ensure(launch.ok, '无法射门', launch);
      }
      const cell = k => ({aimLateral: (k % 3 - 1) * 1.6, aimHeight: 1.85 - Math.floor(k / 3) * .7});
      function enterField() {
        move('field', -23, 30, -90);
        s.setKeeper(false);
      }

      test('迎战模式进场折叠与运动面板开合',()=>{
        const init=refresh();
        ensure(init.active.zone==='inner'&&init.active.collapsed&&!init.ui.panelShown,'迎战模式运动面板未折叠',init.active);
        ensure(click('#sportsOpen').ui.panelShown,'展开面板失败');
        ensure(!click('#sportsCollapse').ui.panelShown,'收起面板失败');
      });
      test('自由投篮、拾取、取消蓄力与放球', () => {
        move('inner', 32.55, 43.75);
        bb('free');
        ensure(!s.playingSport && s.tryPickup() && !!s.heldBallId, '未能拾球或路过触发运动');
        ensure(s.beginCharge() && s.state.charging, '不能蓄力');
        s.cancelCharge();
        ensure(!s.releaseCharge() && !!s.heldBallId, '取消蓄力时意外投球');
        ensure(s.handleKeyDown({code:'KeyQ'}) && !s.heldBallId, 'Q 放球失败');
        click('#sportsReset');
        basketScore(0,0,0);
        ensure(s.debug.launchBasket('inner-n', {dist:4.6}).ok, '无法投篮');
        advance(3);
        basketScore(1,1,2);
        ensure(!s.heldBallId, '自由模式不应自动回球');
      });

      test('计时投篮、自动回球、压哨球与 T 重试', () => {
        move('inner', 34, 48);
        bb('timed');
        ensure(!advance(1).basketball.started, '首投前计时已开始');
        guidedShot();
        const first = advance(3);
        basketScore(1,1,2);
        ensure(first.heldBallId && first.basketball.started, '首投后未回球或未计时');
        advance(first.basketball.endsAt - first.clock - .1);
        guidedShot();
        ensure(!advance(.2).basketball.roundOver, '出手在先的压哨球未等待落筐');
        const done = advance(3);
        basketScore(2,2,4);
        ensure(done.basketball.roundOver && !s.heldBallId && !s.shootBasketball(.5), '限时结束后仍可投球');
        ensure(s.handleKeyDown({code:'KeyT'}), 'T 重试未响应');
        const r = refresh();
        basketScore(0,0,0);
        ensure(r.heldBallId && !r.basketball.started && !r.basketball.roundOver && r.basketball.best.score >= 4, '重试状态或最佳纪录错误', r.basketball);
      });

      test('三分线内不计次、线外计三分', () => {
        move('inner', 34, 52.54, 0, Math.atan2(1.45,5.25));
        bb('three');
        move('inner', 34, 52.54, 0, Math.atan2(1.45,5.25));
        guidedShot(false);
        const invalid = advance(3);
        basketScore(0,0,0);
        ensure(!invalid.basketball.started && invalid.heldBallId, '无效球触发倒计时或未回球');
        click('#sportsReset');
        guidedShot();
        advance(3);
        basketScore(1,1,3);
      });

      test('连中、投失清零、切换时取消飞行中的旧球', () => {
        move('inner', 34, 48);
        bb('streak');
        for (let n=1; n<=2; n++) {
          guidedShot(); advance(3); basketScore(n,n,2*n);
          ensure(s.state.basketball.streak === n, '连中次数不符');
        }
        ensure(s.shootBasketball(.01), '无法投出短球');
        const miss = advance(10);
        basketScore(3,2,4);
        ensure(miss.basketball.streak === 0 && miss.basketball.bestStreak === 2 && miss.heldBallId, '投失后连中或回球异常', miss.basketball);
        guidedShot();
        bb('free'); advance(3);
        basketScore(0,0,0);
        ensure(!s.heldBallId && !s.playingSport, '换模式后仍在回球');
      });

      for (const [zone,x,y,heading] of [['outer',65.65,-59.7,0],['north',-18,89.24,-90],['west',-69,31.6,0]]) {
        test('分场瞄准与进球 ' + zone, () => {
          move(zone,x,y,heading);
          const st = bb('timed');
          ensure(st.hoops.some(h => h.zone === zone && h.id === st.aim?.target), '瞄准了其他球场', st.aim);
          guidedShot();
          advance(3);
          basketScore(1,1,2);
          bb('free');
        });
      }

      test('自由足球、守门员切换与双向球门', () => {
        enterField();
        fb('free');
        ensure(s.tryPickup() && !!s.controlledBallId, '未能控球');
        ensure(s.handleKeyDown({code:'KeyQ'}) && !s.controlledBallId, '放足球失败');
        click('#sportsReset');
        click('#keeperToggle');
        const keeper = click('#keeperDiff [data-diff="2"]').soccer;
        ensure(keeper.keeper && keeper.difficulty === 2 && keeper.goalKeeperPositions.every(g => g.visible), '守门员显示或难度不正确', keeper);
        ensure(s.handleKeyDown({code:'KeyX'}) && !s.state.soccer.keeper, 'X 关闭守门员失败');
        ensure(s.state.goals.length === 2, '球门数量错误');
        let goals = 0;
        for (const g of s.state.goals) {
          ensure(s.debug.launchSoccer(g.id, {aimHeight:1.2}).ok, '自由射门失败 ' + g.id);
          advance(3); goals++;
          soccerScore(goals,goals,goals);
          ensure(!s.controlledBallId, '自由足球不应自动回球');
          click('#sportsReset');
        }
      });

      test('五次点球、偏出不计、结算与重试', () => {
        enterField();
        fb('penalty');
        advance(.6);
        ensure(s.shootSoccer(.6) && !s.controlledBallId && !s.shootSoccer(.6), '射门重复释放');
        ensure(advance(3).controlledBallId, '点球未回球');
        soccerScore(1,1,1);
        kick({aimLateral:4});
        ensure(advance(6).controlledBallId, '偏出未回球');
        soccerScore(2,1,1);
        for (let n=3; n<=5; n++) {
          kick({aimHeight:1.2}); advance(3); soccerScore(n,n-1,n-1);
        }
        const done = s.state.soccer;
        ensure(done.roundOver && done.roundTaken === 5 && !s.controlledBallId && !s.debug.launchSoccer(done.targetGoalId).ok, '点球未正常结束', done);
        const r = click('#sportsReset');
        soccerScore(0,0,0);
        ensure(r.controlledBallId && !r.soccer.roundOver && r.soccer.roundTaken === 0 && r.soccer.best.score >= 4, '点球重试异常',r.soccer);
      });

      test('九宫格、错误格不加分、逐格命中与满分结算', () => {
        enterField();
        const wrong = fb('grid').soccer.gridSeq[0];
        kick(cell((wrong+1)%9));
        const first = advance(3).soccer;
        soccerScore(1,1,0);
        ensure(first.gridResults.length === 1 && !first.gridResults[0].hit, '进错格仍命中', first.gridResults);
        const seq = click('#sportsReset').soccer.gridSeq;
        ensure(seq.length === 9 && new Set(seq).size === 9 && seq.every(k => k>=0 && k<9), '目标格未覆盖全部格子', seq);
        for (const [i,k] of seq.entries()) {
          kick(cell(k));
          const marked = [...document.querySelectorAll('#sportsGrid i')].findIndex(el => el.classList.contains('target'));
          ensure(marked === k, '飞行时过早切换目标格', {i,k,marked});
          const st = advance(3).soccer;
          soccerScore(i+1,i+1,(i+1)*10);
          ensure(st.gridResults[i]?.cell === k && st.gridResults[i].hit && st.gridHits === i+1, '格子判定失败', st.gridResults);
        }
        ensure(s.state.soccer.roundOver && s.state.soccer.best.score === 90, '九宫格结算失败', s.state.soccer);
      });

      test('足球限时、回球、换模式与离场清理', () => {
        enterField();
        fb('timed');
        ensure(!advance(1).soccer.started, '射门前计时已开始');
        kick({aimHeight:1.2});
        const made = advance(3);
        soccerScore(1,1,1);
        ensure(made.soccer.started && made.controlledBallId, '限时射门未计时或回球');
        const done = advance(58);
        ensure(done.soccer.roundOver && !s.controlledBallId, '限时射门未结束');
        fb('penalty');
        kick();
        fb('grid'); advance(3);
        soccerScore(0,0,0);
        move('inner',34,48);
        ensure(!s.controlledBallId && s.state.soccer.mode === 'free' && !s.playingSport, '离场后仍控球或挑战未结束');
        ensure(s.state.balls.every(b => [b.x,b.y,b.gy,b.vx,b.vy,b.vgz].every(Number.isFinite)), '存在非有限球体位置或速度');
      });
      test('鼠标取消、离场、重新拾球与跨场计分隔离',()=>{
        move('inner',32.55,43.75);
        bb('free');
        ensure(s.tryPickup() && s.beginCharge('mouse'),'未能蓄力');
        s.pointerUp({button:0,pointerType:'mouse',type:'pointercancel'});
        ensure(!s.state.charging&&s.heldBallId,'取消鼠标事件意外投篮');
        basketScore(0,0,0);
        move('north',-18,89.24,-90);
        ensure(!s.heldBallId,'离场后仍在控球');
        ensure(s.debug.launchBasket('inner-n',{dist:4.6}).ok,'无法启动旧球');
        bb('timed');advance(3);
        basketScore(0,0,0);
        guidedShot();
        const r=advance(3);
        basketScore(1,1,2);
        ensure(r.heldBallId,'跨场后未回球');
        bb('free');
      });
      for(const dir of [-1,1])test('九宫格实投 · '+(dir<0?'西门':'东门'),()=>{
        move('field',-23,30,dir*90);
        s.setKeeper(false);
        const seq=fb('grid').soccer.gridSeq, goal=s.state.goals.find(g=>g.dir===dir);
        const x=goal.mouthX-dir*10;
        const pitch=window.__game.state.pitch;
        for(const [i,k] of seq.entries()){
          const lateral=(k%3-1)*goal.halfW*2/3;
          move('field',x,30,dir*90+Math.atan2(lateral,10)*180/Math.PI,pitch);
          const st=advance(.6);
          const guide=document.querySelector('.sports-guide');
          const power=parseFloat(guide.style.left)/100;
          ensure(st.controlledBallId && !guide.hidden && power>.01 && power<.995,'没有合适的射门力度',{k,power,pitch,aim:st.aim});
          ensure(document.querySelector('#sportAim').classList.contains('on-course'),'瞄准提示错误',{k,power,pitch,aim:st.aim});
          ensure(s.shootSoccer(power),'无法射门');
          const made=advance(3);
          ensure(made.soccer.gridResults[i]?.hit,'参考力度未命中目标格',{k,power,pitch,aim:st.aim,actual:made.soccer.gridResults[i]});
          soccerScore(i+1,i+1,(i+1)*10);
        }
        ensure(s.state.soccer.roundOver&&s.state.soccer.score===90,'九宫格实投未得满分');
        fb('free');
      });
      return {checks, results};
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
    const failed = report.results.filter(row => row.error).length;
    console.log(JSON.stringify({file,...report, failed, errors}, null, 2));
    if (failed || errors.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode = 1;});
