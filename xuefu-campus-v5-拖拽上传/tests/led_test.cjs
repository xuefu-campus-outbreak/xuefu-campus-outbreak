const { chromium } = require('playwright-core'); const { pathToFileURL } = require('url'); const path = require('path'), fs = require('fs');
(async()=>{
 const out=path.resolve(__dirname,'shots_work'); fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
  page.on('pageerror',e=>console.log('PAGEERROR',String(e)));
  page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE_ERR',m.text().slice(0,400));});
  await page.goto(pathToFileURL(path.resolve(__dirname,'学府校区·第一人称探索·实景五版.html')).href);
  await page.waitForFunction(()=>window.__game&&window.__game.state.ready,null,{timeout:120000});
  console.log('LED0',JSON.stringify(await page.evaluate(()=>{let s=window.__game.led.state();return {text:s.text,index:s.index,count:s.count,duration:s.duration,mode:s.rendered&&s.rendered.mode,cols:s.cols,rows:s.rows};})));
  await page.waitForTimeout(800); await page.screenshot({path:path.join(out,'v5_start.png')});
  await page.click('#startBtn'); await page.waitForTimeout(900);
  await page.screenshot({path:path.join(out,'v5_led_spawn.png')});
  // Move close to the sign and look up, same physical position as v4.
  await page.evaluate(()=>{const G=window.__game;G.teleport(31,45);G.setHeading(-90);G.view(.34);G.refresh();}); await page.waitForTimeout(700);
  await page.screenshot({path:path.join(out,'v5_led_close.png')});
  const log=[]; const t0=Date.now();
  for(let i=0;i<18;i++){await page.waitForTimeout(1000);log.push(await page.evaluate(()=>{let s=window.__game.led.state();return {t:s.localTime,text:s.text,index:s.index,mode:s.rendered&&s.rendered.mode,duration:s.duration};}));}
  console.log('LOG',JSON.stringify(log.filter((x,i)=>i%2===0)));
  console.log('ELAPSED',Date.now()-t0);
  await page.screenshot({path:path.join(out,'v5_led_later.png')});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
