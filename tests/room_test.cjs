const {chromium}=require('playwright-core'),path=require('path'),url=require('url').pathToFileURL,assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']})
 try{
 const page=await browser.newPage({viewport:{width:1360,height:850},offline:true}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url(path.resolve(process.argv[2]||'学府校区·丧尸危机·实景重制版.html')).href)
 await page.waitForSelector('#startBtn:enabled',{timeout:90000})
 await page.click('#tourBtn');await page.waitForTimeout(380)
 await page.keyboard.press('Digit5');await page.waitForTimeout(500)
 const data=await page.evaluate(()=>{
   const g=__game,rooms=g.classrooms,gs=g.state
   const front=g.camera.getWorldDirection(g.camera.position.clone())
   const seen=()=>g.scene.children.filter(o=>o.visible&&o.name==='教室 · 西侧讲台')
   const ivy=g.scene.getObjectByName('厚德楼垂藤'),northern=[]
   for(let i=0;i<ivy.count;i++)if(-ivy.instanceMatrix.array[i*16+14]>75)northern.push(i)
   return {count:rooms.length,regular:rooms.filter(r=>r.yaw===0).length,oblique:rooms.filter(r=>r.yaw!==0).length,
     invalid:rooms.filter(r=>Math.cos(r.yaw)<.87||!r.desks.length||!r.bins.length||!r.lamps.length||r.lectern[0]<=.21||r.desks.some(([x,y,w])=>x<=r.lectern[0]||x+.5>r.L||Math.abs(y)+w*.5>r.W/2)).map(r=>r.id),
     northIvy:northern.length,remainingIvy:ivy.count,forwardX:front.x,position:[gs.px,gs.py,gs.feet],active:seen().length,heading:gs.headingDeg}
 })
 console.log(JSON.stringify(data))
 // 北庭连续化后 N3 为 4 间连续教室+东端卫生间/层（15→20），N4/N5 由 4 层增为 5 层（各 +1）；
 // 其余 167 间正西讲台教室与 S3 的 5 间斜课堂全部保持不变，统一套用同一教室模型。
 assert.equal(data.count,179);assert.equal(data.regular,174);assert.equal(data.oblique,5);assert.deepEqual(data.invalid,[]);assert.equal(data.northIvy,0);assert(data.remainingIvy>0)
 assert(data.forwardX<-.98);assert.equal(data.active,1)
 const check=await page.evaluate(()=>{
   const g=__game
   let coords=[]
   for(let x of [9.25,17.48]){g.movePlayer(x-g.state.px,0);coords.push([g.state.px,g.state.py])}
   g.refresh()
   return coords
 })
 console.log('center aisle',check)
 assert(Math.abs(check[0][0]-9.25)<.02&&Math.abs(check[1][0]-17.48)<.02)
 await page.keyboard.press('Digit8');await page.waitForTimeout(380)
 assert.equal(await page.evaluate(()=>__game.scene.children.filter(o=>o.visible&&o.name==='教室 · 西侧讲台').length),0)
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await browser.close()}
})()
