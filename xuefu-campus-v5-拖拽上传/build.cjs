const fs = require('fs'), path = require('path'), zlib = require('zlib'), sharp = require('sharp');
(async () => {
  const root = __dirname;
  const data = JSON.parse(fs.readFileSync(path.join(root, 'game_data.json'), 'utf8'));
  const aerial = await sharp(path.join(root, 'aerial.png')).resize(1200, 1240, { fit: 'fill' }).webp({ quality: 82, effort: 5 }).toBuffer();
  data.aerial = 'data:image/webp;base64,' + aerial.toString('base64');
  let boot = 'window.__GAME__ = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
  // Accept either the raw model or a gzip-packed model. The gzip variant ( 9.4 MB )
  // keeps every file under GitHub's 25 MB browser-upload limit; gunzip restores the
  // exact original GLB bytes, so the single-file build is byte-for-byte identical.
  let glbBytes;
  if (fs.existsSync(path.join(root, 'Xuefu.glb'))) glbBytes = fs.readFileSync(path.join(root, 'Xuefu.glb'));
  else if (fs.existsSync(path.join(root, 'Xuefu.glb.gz'))) glbBytes = zlib.gunzipSync(fs.readFileSync(path.join(root, 'Xuefu.glb.gz')));
  else throw new Error('Missing campus model: add Xuefu.glb or Xuefu.glb.gz to the project root.');
  const glb = zlib.gzipSync(glbBytes, { level: 6 }).toString('base64');
  let html = fs.readFileSync(path.join(root, 'game_shell.html'), 'utf8');
  let css = fs.readFileSync(path.join(root, 'game.css'), 'utf8');
  if (fs.existsSync(path.join(root, 'sports.css'))) css += '\n' + fs.readFileSync(path.join(root, 'sports.css'), 'utf8');
  let js = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
  const built = require('esbuild').buildSync({ entryPoints: [path.join(root, 'game_entry.js')], nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[],bundle: true, minify: true, write: false, format: 'iife', legalComments: 'none', target: ['es2020'] });
  js = built.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  html = html.replace('/*__GAME_CSS__*/', () => css).replace('__GAME_GLB__', () => glb).replace('/*__GAME_BOOT__*/', () => boot).replace('/*__GAME_JS__*/', () => js);
  const out = path.resolve(root, '学府校区·第一人称探索·实景五版.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('WROTE', out, (fs.statSync(out).size / 1048576).toFixed(2) + 'MB', 'js', (js.length / 1024).toFixed(0) + 'KB');
})().catch(e => { console.error(e); process.exit(1); });

