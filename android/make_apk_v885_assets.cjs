// Stage the v8.8.5 APK assets from the repository's finished pages (ordinary index.html + newyear.html).
// The staged tree is written under android/build/staging_v885 (gitignored), then compiled with aapt2/javac/d8.
// Usage: node android/make_apk_v885_assets.cjs
const fs = require('fs'), path = require('path');
const repo = path.resolve(__dirname, '..');
const here = __dirname;
const stage = path.join(here, 'build', 'staging_v885');
const srcNormal = path.join(repo, 'index.html');
const srcNY = path.join(repo, 'newyear.html');
const chooser = path.join(here, 'apk_chooser.html');

fs.rmSync(stage, { recursive: true, force: true });
for (const d of ['assets', 'res', 'src']) fs.mkdirSync(path.join(stage, d), { recursive: true });
const snippet = `\n<!-- APK edition switch (added only in APK assets) -->\n<style id="apkSwitchStyle">#apkSwitchEdition{position:absolute;left:18px;bottom:16px;z-index:45;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,221,158,.55);background:rgba(7,22,20,.84);color:#ffe6b4;font:700 11px/1 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 22px rgba(0,0,0,.4)}#apkSwitchEdition:hover{background:rgba(255,217,146,.16);border-color:rgba(255,232,190,.9)}@media (max-height:470px){#apkSwitchEdition{left:10px;bottom:8px;padding:6px 10px;font-size:9.5px}}</style>\n<script id="apkSwitchScript">\n(function(){function add(){if(document.getElementById('apkSwitchEdition'))return;var st=document.getElementById('start');if(!st)return;var b=document.createElement('button');b.id='apkSwitchEdition';b.type='button';b.textContent='⇄ 切换版本';b.setAttribute('aria-label','切换普通版或2027元旦特别版');b.title='返回版本选择（普通版 / 2027 元旦特别版）';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();location.href='index.html';});st.appendChild(b);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();setTimeout(add,1500);})();\n</script>\n`;
for (const [name, src] of [['newyear.html', srcNY], ['normal.html', srcNormal]]) {
  let h = fs.readFileSync(src, 'utf8');
  if (h.includes('apkSwitchScript')) throw new Error(name + ' already has apkSwitchScript: ' + src);
  h = h.replace('</body>', () => snippet + '</body>');
  fs.writeFileSync(path.join(stage, 'assets', name), h);
  console.log(name, Buffer.byteLength(h));
}
fs.copyFileSync(chooser, path.join(stage, 'assets', 'index.html'));
console.log('index.html', fs.statSync(chooser).size);
for (const d of ['res', 'src']) fs.cpSync(path.join(here, d), path.join(stage, d), { recursive: true });
let man = fs.readFileSync(path.join(here, 'AndroidManifest.xml'), 'utf8');
if (!man.includes('android:versionCode="88500"') || !man.includes('android:versionName="8.8.5"')) throw new Error('manifest is not v8.8.5');
fs.writeFileSync(path.join(stage, 'AndroidManifest.xml'), man);
console.log('staged', stage, 'versionCode=88500 versionName=8.8.5');
