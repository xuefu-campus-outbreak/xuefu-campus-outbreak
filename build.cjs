const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
const { packCampus } = require('./campus_pack.cjs');

const root = __dirname;
const offlineName = '学府校区·丧尸危机·实景重制版.html';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
function publishAsset(base, extension, bytes) {
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const file = 'assets/' + base + '-' + hash + '.' + extension;
  fs.writeFileSync(path.join(root, file), bytes);
  return file;
}

async function build() {
  const data = JSON.parse(read('game_data.json'));
  const aerial = await sharp(path.join(root, 'aerial.png')).resize(1200, 1240, {fit: 'fill'}).webp({quality: 82, effort: 5}).toBuffer();
  const { bytes, deltaStart } = packCampus(fs.readFileSync(path.join(root, 'Xuefu.glb')), data);
  const js = require('esbuild').buildSync({
    entryPoints: [path.join(root, 'game_entry.js')],
    nodePaths: process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : [],
    bundle: true, minify: true, write: false, format: 'iife', legalComments: 'none', target: ['es2020']
  }).outputFiles[0].text;
  const css = ['game.css', 'sports.css', 'zombie.css'].map(read).join('\n');
  const shell = read('game_shell.html')
    .replace('/*__GAME_CSS__*/', () => css)
    .replace('id="glbdata"', 'id="glbdata" data-delta="' + deltaStart + '"');
  function boot(aerialUrl) {
    return 'window.__GAME__=' + JSON.stringify({ ...data, aerial: aerialUrl }).replace(/</g, '\\u003c') + ';';
  }

  // The standalone HTML doubles as the offline APK payload.
  const offline = shell
    .replace('__GAME_GLB__', () => bytes.toString('base64'))
    .replace('/*__GAME_BOOT__*/', () => boot('data:image/webp;base64,' + aerial.toString('base64')))
    .replace('/*__GAME_JS__*/', () => js.replace(/<\/script/gi, '<\\/script'));
  fs.writeFileSync(path.join(root, offlineName), offline);

  // Start the model transfer in parallel with the small aerial image and the app.
  fs.mkdirSync(path.join(root, 'assets'), {recursive: true});
  // Remove stale content-hashed files; index.html is the only manifest.
  for (const file of fs.readdirSync(path.join(root, 'assets'))) {
    if (/^(app|aerial|campus)-[0-9a-f]{16}\.(js|webp|bin)$/.test(file)) fs.rmSync(path.join(root, 'assets', file), { force: true });
  }
  const model = publishAsset('campus', 'bin', bytes);
  const image = publishAsset('aerial', 'webp', aerial);
  const script = publishAsset('app', 'js', js);
  const online = shell
    .replace('</head>', () => [
      '<script>if(location.protocol==="file:")location.replace("' + offlineName + '"+location.search+location.hash)</script>',
      '<link rel="preload" href="' + model + '" as="fetch" crossorigin>',
      '<link rel="preload" href="' + image + '" as="image">',
      '<link rel="preload" href="' + script + '" as="script">',
      '</head>'
    ].join('\n'))
    .replace('id="glbdata"', 'id="glbdata" data-url="' + model + '" data-length="' + bytes.length + '"')
    .replace('__GAME_GLB__', '')
    .replace('/*__GAME_BOOT__*/', () => boot(image))
    .replace('<script>/*__GAME_JS__*/</script>', '<script src="' + script + '"></script>');
  fs.writeFileSync(path.join(root, 'index.html'), online);
  console.log('Standalone bytes', Buffer.byteLength(offline));
  console.log('Web bytes', {page: Buffer.byteLength(online), model: bytes.length, image: aerial.length, code: Buffer.byteLength(js)});
}
build().catch(error => { console.error(error); process.exitCode = 1; });
