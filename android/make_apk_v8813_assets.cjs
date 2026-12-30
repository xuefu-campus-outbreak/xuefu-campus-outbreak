// Stage the v8.8.13 APK assets from the repository's current single-file pages.
// Usage: node android/make_apk_v8813_assets.cjs
'use strict';
const fs = require('fs'), path = require('path');
const repo = path.resolve(__dirname, '..');
const stage = path.join(__dirname, 'build', 'staging_v8813');

if (!/android[\\/]build[\\/]staging_v8813$/.test(stage)) throw new Error('unexpected staging path');
fs.rmSync(stage, { recursive: true, force: true });
for (const d of ['assets', 'compiled', 'dexout', 'gen', 'classes', 'build']) fs.mkdirSync(path.join(stage, d), { recursive: true });

// APK-only button: returns from either edition to the local chooser.
const snippet = `\n<!-- APK edition switch (added only in APK assets) -->\n<style id="apkSwitchStyle">#apkSwitchEdition{position:absolute;left:18px;bottom:16px;z-index:45;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,221,158,.55);background:rgba(7,22,20,.84);color:#ffe6b4;font:700 11px/1 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 22px rgba(0,0,0,.4)}#apkSwitchEdition:hover{background:rgba(255,217,146,.16);border-color:rgba(255,232,190,.9)}@media (max-height:470px){#apkSwitchEdition{left:10px;bottom:8px;padding:6px 10px;font-size:9.5px}}</style>\n<script id="apkSwitchScript">\n(function(){function add(){if(document.getElementById('apkSwitchEdition'))return;var st=document.getElementById('start');if(!st)return;var b=document.createElement('button');b.id='apkSwitchEdition';b.type='button';b.textContent='⇄ 切换版本';b.setAttribute('aria-label','切换普通版或2027元旦特别版');b.title='返回版本选择（普通版 / 2027 元旦特别版）';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();location.href='index.html';});st.appendChild(b);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();setTimeout(add,1500);})();\n</script>\n`;

for (const [name, src] of [['newyear.html', 'newyear.html'], ['normal.html', 'index.html']]) {
  let h = fs.readFileSync(path.join(repo, src), 'utf8');
  const markers = (h.match(/linjialiang/g) || []).length;
  if (markers !== 13) throw new Error(`${src}: unexpected linjialiang count ${markers}`);
  if (!h.includes('id="gh8813-rebrand-script"')) throw new Error(`${src}: not a v8.8.13 branded page`);
  if (h.includes('apkSwitchScript')) throw new Error(`${src}: already has an APK switch snippet`);
  if (!h.includes('供娱乐，禁止恶意传播，非现实建筑。')) throw new Error(`${src}: missing disclaimer notice`);
  h = h.replace('</body>', () => snippet + '</body>');
  if ((h.match(/linjialiang/g) || []).length !== 13) throw new Error(`${src}: marker count changed after injection`);
  fs.writeFileSync(path.join(stage, 'assets', name), h);
  console.log(name, Buffer.byteLength(h), 'markers=' + markers);
}

fs.copyFileSync(path.join(__dirname, 'apk_chooser.html'), path.join(stage, 'assets', 'index.html'));
const chooser = fs.readFileSync(path.join(__dirname, 'apk_chooser.html'), 'utf8');
if (!chooser.includes('纽约六十七学校') || !chooser.includes('v8.8.13')) throw new Error('chooser is not v8.8.13');
fs.copyFileSync(path.join(__dirname, 'AndroidManifest.xml'), path.join(stage, 'AndroidManifest.xml'));
fs.cpSync(path.join(__dirname, 'res'), path.join(stage, 'res'), { recursive: true });
fs.cpSync(path.join(__dirname, 'src'), path.join(stage, 'src'), { recursive: true });
const manifest = fs.readFileSync(path.join(stage, 'AndroidManifest.xml'), 'utf8');
if (!manifest.includes('android:versionCode="881300"') || !manifest.includes('android:versionName="8.8.13"') || !manifest.includes('linjialiang')) throw new Error('manifest provenance/version mismatch');
const strings = fs.readFileSync(path.join(stage, 'res', 'values', 'strings.xml'), 'utf8');
if (!strings.includes('>纽约六十七学校</string>') || !strings.includes('linjialiang')) throw new Error('strings provenance/label mismatch');

console.log('staged', stage);
console.log('app label 纽约六十七学校, versionName 8.8.13, versionCode 881300, author marker retained');
