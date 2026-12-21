const { chromium }=require('playwright-core'); const {pathToFileURL}=require('url'); const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});try{const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>{errs.push(String(e));console.log('PAGEERR',String(e))});p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text().slice(0,300))});await p.goto(pathToFileURL(path.resolve('学府校区·第一人称探索·实景五版.html')).href);await p.waitForFunction(()=>window.__game&&window.__game.state.ready,null,{timeout:120000});await p.click('#startBtn');await p.waitForTimeout(500);await p.evaluate(()=>{const G=window.__game;G.teleport(-23,30);G.setHeading(270);G.view(.104);G.refresh();});await p.waitForTimeout(250);
const res=await p.evaluate(()=>{const G=window.__game,S=G.sports,out={};const snap=()=>{let s=S.state;return {mode:s.soccer.mode,shots:s.soccer.shots,goals:s.soccer.goals,score:s.soccer.score,gridHits:s.soccer.gridHits,roundTaken:s.soccer.roundTaken,gridTaken:s.soccer.gridTaken,roundOver:s.soccer.roundOver,started:s.soccer.started,endsAt:+s.soccer.endsAt.toFixed(2),clock:+s.clock.toFixed(2),controlled:s.controlledBallId,keeper:s.soccer.keeper,target:s.soccer.targetGoalId,sub:s.ui.sub,best:s.ui.best,kp:s.soccer.goalKeeperPositions};};
 S.setKeeper(false); out.penaltyStart=(S.selectSoccerMode('penalty'),snap());
 for(let i=0;i<5;i++){ let s0=S.state; if(!s0.soccer.roundOver && !s0.controlledBallId){ console.log('no control before',i); } const l=S.debug.launchSoccer('west',{dist:9,aimHeight:.8,aimLateral:i===4?4.0:0,time:.62}); S.simulate(4.0); let sn=snap(); out['pen'+i]={launch:l.ok,err:l.error,...sn}; if(i===3) out.penAfter4=sn; }
 out.penaltyEnd=snap();
 // grid
 out.gridStart=(S.selectSoccerMode('grid'),snap()); let seq=out.gridStart.seq||S.state.soccer.gridSeq; out.seq=seq;
 for(let i=0;i<9;i++){ let st=S.state; let target=seq[i]; let col=target%3,row=Math.floor(target/3); let lat=-2.6+(col+.5)*5.2/3; let h=2.2-(row+.5)*2.2/3; let l=S.debug.launchSoccer('west',{dist:10,aimHeight:h,aimLateral:lat,time:.68}); S.simulate(4.0); let sn=snap(); out['grid'+i]={target,lat:+lat.toFixed(2),h:+h.toFixed(2),ok:l.ok,err:l.error,shots:sn.shots,goals:sn.goals,gridHits:sn.gridHits,score:sn.score,roundOver:sn.roundOver,controlled:sn.controlled,sub:sn.sub,best:sn.best,results:S.state.soccer.gridResults}; }
 out.gridEnd=snap();
 // timed
 out.timedStart=(S.selectSoccerMode('timed'),snap());
 for(let i=0;i<3;i++){ let l=S.debug.launchSoccer('west',{dist:12,time:.78,aimHeight:.9}); S.simulate(4.0); }
 out.timedAfter3=snap(); S.simulate(61.5); out.timedEnd=snap();
 // keeper standard center
 S.setKeeper(true); S.setKeeperDifficulty(1); out.keeperStart=(S.selectSoccerMode('penalty'),snap());
 let store=out.keeperStart; let l=S.debug.launchSoccer('west',{dist:9,aimHeight:.7,time:.62}); S.simulate(.5); out.keeperMid=snap(); S.simulate(1.7); out.keeperAfterCenter=snap();
 // keeper next: far corner
 let l2=S.debug.launchSoccer('west',{dist:9,aimHeight:.45,aimLateral:2.15,time:.62}); S.simulate(4.0); out.keeperAfterCorner=snap();
 return out;}); for(const [k,v] of Object.entries(res)) console.log(k,JSON.stringify(v)); console.log('ERRS',errs.length); fs.writeFileSync('shots_work/soccer_modes_result.json',JSON.stringify(res,null,2));}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});

