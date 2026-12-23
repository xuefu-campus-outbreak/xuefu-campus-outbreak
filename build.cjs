const fs = require('fs'), path = require('path'), zlib = require('zlib'), sharp = require('sharp');
(async () => {
  const root = __dirname;
  const data = JSON.parse(fs.readFileSync(path.join(root, 'game_data.json'), 'utf8'));
  const aerial = await sharp(path.join(root, 'aerial.png')).resize(1200, 1240, { fit: 'fill' }).webp({ quality: 82, effort: 5 }).toBuffer();
  data.aerial = 'data:image/webp;base64,' + aerial.toString('base64');
  let boot = 'window.__GAME__ = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
  const glb = zlib.gzipSync(fs.readFileSync(path.join(root, 'Xuefu.glb')), { level: 9 }).toString('base64');
  let html = fs.readFileSync(path.join(root, 'game_shell.html'), 'utf8');
  let css = fs.readFileSync(path.join(root, 'game.css'), 'utf8');
  if (fs.existsSync(path.join(root, 'sports.css'))) css += '\n' + fs.readFileSync(path.join(root, 'sports.css'), 'utf8');
  if (fs.existsSync(path.join(root, 'zombie.css'))) css += '\n' + fs.readFileSync(path.join(root, 'zombie.css'), 'utf8');
  let js = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
  const built = require('esbuild').buildSync({ entryPoints: [path.join(root, 'game_entry.js')], nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[],bundle: true, minify: true, write: false, format: 'iife', legalComments: 'none', target: ['es2020'] });
  js = built.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  html = html.replace('/*__GAME_CSS__*/', () => css).replace('__GAME_GLB__', () => glb).replace('/*__GAME_BOOT__*/', () => boot).replace('/*__GAME_JS__*/', () => js);
  const out = path.resolve(root, '学府校区·丧尸危机·实景重制版.html');
  fs.writeFileSync(out, html, 'utf8');
  console.log('WROTE', out, (fs.statSync(out).size / 1048576).toFixed(2) + 'MB', 'js', (js.length / 1024).toFixed(0) + 'KB');
})().catch(e => { console.error(e); process.exit(1); });

