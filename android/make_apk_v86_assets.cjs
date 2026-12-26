const fs=require('fs'),path=require('path');
const work='E:/AI/2026-12-26/e-ai-2026-12-21-1/work';
const stage=path.join(work,'apk_v86_build');
const srcNY=path.join(work,'preview_ny','学府校区·丧尸危机·2027元旦特别版.html');
const srcNormal=path.join(work,'preview_plain_night','学府校区·丧尸危机_普通版_昼夜开关.html');
const snippet=`\n<!-- APK edition switch (added only in APK assets) -->\n<style id="apkSwitchStyle">#apkSwitchEdition{position:absolute;left:18px;bottom:16px;z-index:45;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,221,158,.55);background:rgba(7,22,20,.84);color:#ffe6b4;font:700 11px/1 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 22px rgba(0,0,0,.4)}#apkSwitchEdition:hover{background:rgba(255,217,146,.16);border-color:rgba(255,232,190,.9)}@media (max-height:470px){#apkSwitchEdition{left:10px;bottom:8px;padding:6px 10px;font-size:9.5px}}</style>\n<script id="apkSwitchScript">\n(function(){function add(){if(document.getElementById('apkSwitchEdition'))return;var st=document.getElementById('start');if(!st)return;var b=document.createElement('button');b.id='apkSwitchEdition';b.type='button';b.textContent='⇄ 切换版本';b.setAttribute('aria-label','切换普通版或2027元旦特别版');b.title='返回版本选择（普通版 / 2027 元旦特别版）';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();location.href='index.html';});st.appendChild(b);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();setTimeout(add,1500);})();\n</script>\n`;
for(const [name,src] of [['newyear.html',srcNY],['normal.html',srcNormal]]){let h=fs.readFileSync(src,'utf8'); if(h.includes('apkSwitchScript')) throw new Error('already'); h=h.replace('</body>',()=>snippet+'</body>'); fs.writeFileSync(path.join(stage,'assets',name),h); console.log(name,h.length);}
// stage android source/res/manifest
const repo=path.join(work,'publish','android');
for(const d of ['res','src']) fs.cpSync(path.join(repo,d),path.join(stage,d),{recursive:true});
let man=fs.readFileSync(path.join(repo,'AndroidManifest.xml'),'utf8');
man=man.replace('android:versionCode="81007"','android:versionCode="86000"').replace('android:versionName="8.1.7"','android:versionName="8.6.0"');
fs.writeFileSync(path.join(stage,'AndroidManifest.xml'),man);
console.log('staged android; manifest',man.match(/versionCode="(\d+)"/)[1],man.match(/versionName="([^"]+)"/)[1]);
