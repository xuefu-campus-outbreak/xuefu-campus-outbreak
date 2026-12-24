// 圣诞特别版：在不改动主版本的前提下，从 v8.1.0 单文件成品注入独立的圣诞主题（雪景/标题丝带/祝福/圣诞祝福）。
// 画质、模型、玩法完全同主版本，不做任何压缩。
const fs = require('fs'), path = require('path');
const root = __dirname;
const src = path.join(root, '学府校区·丧尸危机·实景重制版.html');
if (!fs.existsSync(src)) { console.error('先运行 node build.cjs'); process.exit(1); }
let html = fs.readFileSync(src, 'utf8');

const css = `
<style id="xmas-style">
html.xmas #start{background:radial-gradient(1200px 700px at 72% 8%,rgba(190,38,43,.34),transparent 62%),radial-gradient(850px 600px at 12% 95%,rgba(32,110,84,.44),transparent 62%),linear-gradient(160deg,#071c15,#130c0a 65%,#1e0f0d)!important}
html.xmas #start .start-title{background:linear-gradient(180deg,#fff7d6 10%,#ffd98a 55%,#e9a84e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 6px 26px rgba(169,37,45,.35)}
html.xmas #start .start-title span{color:#f35c4e;-webkit-text-fill-color:#f35c4e}
html.xmas #start .start-kicker{color:#ffdba1}
html.xmas .xmas-ribbon{display:inline-flex;align-items:center;gap:8px;margin:0 0 14px;padding:6px 15px;border-radius:999px;border:1px solid rgba(255,209,142,.55);background:rgba(118,27,31,.72);color:#ffe2a5;font:700 12px/1.35 Georgia,"Microsoft YaHei",serif;letter-spacing:.15em}
html.xmas #start:before{content:'❄';position:fixed;left:4vw;top:4vh;font-size:74px;color:rgba(255,255,255,.12);pointer-events:none}
html.xmas #start:after{content:'🎄';position:fixed;right:3vw;bottom:4vh;font-size:100px;opacity:.22;pointer-events:none;filter:drop-shadow(0 0 22px rgba(255,206,108,.35))}
#xmasSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:88;mix-blend-mode:screen}
#xmasHi{position:fixed;left:50%;top:15%;transform:translate(-50%,-8px);z-index:120;text-align:center;pointer-events:none;background:linear-gradient(150deg,rgba(127,26,31,.94),rgba(61,20,18,.94));border:1px solid rgba(255,217,152,.62);border-radius:16px;padding:10px 26px 11px;color:#ffe9bd;box-shadow:0 14px 46px rgba(0,0,0,.42),0 0 0 5px rgba(255,207,133,.08);opacity:0;transition:opacity .6s ease,transform .6s ease;max-width:90vw}
#xmasHi.on{opacity:1;transform:translate(-50%,0)}
#xmasHi b{display:block;font:700 22px/1.25 "STSong","Microsoft YaHei",serif;letter-spacing:.18em;color:#ffe6ae}
#xmasHi span{display:block;font:600 11px/1.6 Georgia,"Microsoft YaHei",serif;letter-spacing:.16em;color:#f4c98e;margin-top:3px}
#xmasHi i{font-style:normal;font-size:17px;margin:0 8px}
html.xmas .t-btn,html.xmas .round-btn{box-shadow:0 5px 18px rgba(0,0,0,.28),0 0 0 1px rgba(255,211,145,.06)}
html.xmas #start .mode-choice.mode-combat{border-color:rgba(255,147,120,.35)}
</style>`;

const js = `
<script id="xmas-script">
(function(){
  var root=document.documentElement;root.classList.add('xmas');
  // 飘雪：轻量 Canvas 覆盖层，不影响鼠标/触屏与画质
  var cv=document.createElement('canvas');cv.id='xmasSnow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
  var ctx=cv.getContext('2d'),W=0,H=0,DPR=Math.min(window.devicePixelRatio||1,2),flakes=[];
  function reset(){W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
    flakes=[];var n=Math.max(60,Math.min(170,Math.round(W*H/7500)));for(var i=0;i<n;i++)flakes.push({x:Math.random()*W,y:Math.random()*H,r:.7+Math.random()*2.5,s:.25+Math.random()*1.05,d:(Math.random()-.5)*.45,o:.3+Math.random()*.62,a:Math.random()*6.28,sw:.2+Math.random()*.9});
  }
  reset();addEventListener('resize',reset);
  var last=0;function tick(t){requestAnimationFrame(tick);if(document.hidden)return;var dt=Math.min(.05,(t-last)/1000||.016);last=t;ctx.clearRect(0,0,W,H);
    for(var i=0;i<flakes.length;i++){var f=flakes[i];f.y+=f.s*46*dt;f.x+=f.d*25*dt+Math.sin(t/900+f.a)*.13;if(f.y>H+6){f.y=-6;f.x=Math.random()*W}if(f.x<-8)f.x=W+8;if(f.x>W+8)f.x=-8;
      ctx.globalAlpha=f.o;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill();
      if(f.r>2.5){ctx.globalAlpha=f.o*.4;ctx.beginPath();ctx.arc(f.x+f.sw*2,f.y-1,f.r*.45,0,6.283);ctx.fill()}}
    ctx.globalAlpha=1;
  }requestAnimationFrame(tick);
  // 圣诞祝福条（进入后短暂出现；重开可再次看到）
  var hi=document.createElement('div');hi.id='xmasHi';hi.innerHTML='<b><i>🎄</i>圣诞快乐<i>🎁</i></b><span>愿今晚守住的不只是球场 · 泉外平安夜 2026</span>';document.body.appendChild(hi);
  var ribbon=document.createElement('div');ribbon.className='xmas-ribbon';ribbon.textContent='🎄 圣诞特别版 · MERRY CHRISTMAS 2026 🎄';
  var sub=document.querySelector('#start .start-sub');if(sub&&sub.parentNode)sub.parentNode.insertBefore(ribbon,sub);else if(sub)sub.insertAdjacentElement('beforebegin',ribbon);
  function greet(){hi.classList.add('on');clearTimeout(greet._t);greet._t=setTimeout(function(){hi.classList.remove('on')},6200)}
  addEventListener('load',function(){setTimeout(greet,900)});
  document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('#tourBtn,#startBtn');if(b)setTimeout(greet,450)},true);
})();
</script>`;

// 必须在主脚本之前设置：game.js / zombie.js 用它来加 3D 圣诞装饰与僵尸圣诞帽；主版本没有这个标记。
html = html.replace('<head>', '<head>\n<script>window.__XMAS_MODE__=true;</script>');
html = html.replace(/<title>[^<]*<\/title>/, '<title>泉外丧尸危机 · 圣诞特别版</title>');
if (!html.includes('</body>')) { console.error('no </body>'); process.exit(1); }
const out = html.replace('</body>', css + '\n' + js + '\n</body>');
const files = ['学府校区·丧尸危机·圣诞特别版.html', 'christmas.html'];
for (const f of files) fs.writeFileSync(path.join(root, f), out, 'utf8');
console.log('WROTE', files.join(', '), (out.length / 1048576).toFixed(2) + 'MB');
