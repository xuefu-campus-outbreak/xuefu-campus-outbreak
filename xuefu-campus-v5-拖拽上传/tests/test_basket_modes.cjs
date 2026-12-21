const { chromium }=require('playwright-core'); const {pathToFileURL}=require('url'); const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});try{const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>{errs.push(String(e));console.log('PAGEERR',String(e))});p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text().slice(0,300))});await p.goto(pathToFileURL(path.resolve('学府校区·第一人称探索·实景五版.html')).href);await p.waitForFunction(()=>window.__game&&window.__game.state.ready,null,{timeout:120000});await p.click('#startBtn');await p.waitForTimeout(500);
const res=await p.evaluate(()=>{const G=window.__game,S=G.sports, out={}; const snap=()=>{let s=S.state; return {mode:s.basketball.mode,shots:s.basketball.shots,goals:s.basketball.goals,score:s.basketball.score,streak:s.basketball.streak,bestStreak:s.basketball.bestStreak,started:s.basketball.started,endsAt:+s.basketball.endsAt.toFixed(2),roundOver:s.basketball.roundOver,held:s.heldBallId,clock:+s.clock.toFixed(2),best:s.basketball.best,ui:s.ui};};
 // timed
 out.timed0=(S.selectBasketMode('timed'),snap());
 let l=S.debug.launchBasket('inner-n',{dist:4.7}); S.simulate(1.2); out.timedAfterFirst=snap(); S.simulate(1.6); out.timedAfterReturn={...snap(),heldBall:S.balls.find(b=>b.id===S.state.heldBallId)?.state};
 l=S.debug.launchBasket('inner-n',{dist:4.7,aimDx:.75,aimDy:.2}); S.simulate(2.9); out.timedAfterMiss=snap();
 S.simulate(60.5); out.timedEnd=snap();
 // three
 out.three0=(S.selectBasketMode('three'),snap());
 l=S.debug.launchBasket('inner-n',{dist:7.0,time:1.16}); out.threeLaunch=l; S.simulate(1.25); out.threeAfterMake=snap(); S.simulate(1.5);
 l=S.debug.launchBasket('inner-n',{dist:4.6}); out.invalidLaunch={counted:l.counted}; S.simulate(2.5); out.threeAfterInvalid=snap();
 // streak
 S.selectBasketMode('streak');
 const shot=()=>{let l=S.debug.launchBasket('inner-n',{dist:4.7}); S.simulate(2.5);};
 shot(); shot(); shot(); out.streakAfter3=snap(); S.debug.launchBasket('inner-n',{dist:4.7,aimDx:.8,aimDy:.2}); S.simulate(2.5); out.streakAfterMiss=snap(); shot(); shot(); out.streakAfter5=snap();
 return out; }); for(const [k,v] of Object.entries(res)) console.log(k,JSON.stringify(v)); console.log('ERRS',errs.length); fs.writeFileSync('shots_work/basket_modes_result.json',JSON.stringify(res,null,2));}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
