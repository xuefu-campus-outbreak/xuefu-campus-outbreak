import * as THREE from 'three';

// 学府校区 · 回字楼大门上方动态 LED 点阵屏
// Physical layout kept from v4: plane centre (19.895, 6.02, -45), normal +X, world size ~9.05m × 0.94m.
export const LED_SLOGANS = [
  '立德树人，以文化人。',
  '今天我以学校为荣，明天学校以我为荣。',
  '轻声慢步走，碰撞易受伤。',
  '奋斗百日，青春无悔！',
  '拼百日，无怨无悔。',
  '让优秀成为一种习惯。',
  '不负青春，不负韶华。',
  '文明校园，从我做起。',
  '上下楼梯靠右行，课间活动讲文明。',
  '每天锻炼一小时，健康生活一辈子。',
  '星光不问赶路人，时光不负有心人。',
  '欢迎各位同学返校！',
  '学府少年，向阳生长。',
  '以梦为马，不负韶华。',
  '勤学善思，明辨笃行。',
  '读万卷书，行万里路。',
  '知者不惑，仁者不忧，勇者不惧。',
  '少年负壮气，奋烈自有时。',
  '海阔凭鱼跃，天高任鸟飞。',
  '书山有路勤为径，学海无涯苦作舟。',
  '千磨万击还坚劲，任尔东西南北风。',
  '长风破浪会有时，直挂云帆济沧海。',
  '路虽远，行则将至；事虽难，做则必成。',
  '把汗水洒在操场，把梦想写进远方。',
  '课间十分钟，文明记心中。',
  '珍爱生命，远离危险；安全第一，警钟长鸣。',
  '垃圾分类一小步，绿色校园一大步。',
  '节约粮食，从我做起；光盘行动，人人参与。',
  '说文明话，办文明事，做文明人。',
  '尊敬师长，友爱同学，感恩父母。',
  '阅读点亮人生，书香浸润校园。',
  '科技点亮梦想，创新成就未来。',
  '艺术润泽心灵，运动强健体魄。',
  '团结就是力量，合作创造精彩。',
  '认真听讲，积极思考，勇于提问。',
  '今日事今日毕，好习惯受益终身。',
  '保护环境，人人有责；美丽校园，共建共享。',
  '守法纪，讲诚信，知荣辱，树新风。',
  '不忘初心，砥砺前行；只争朝夕，不负韶华。',
  '学而不思则罔，思而不学则殆。',
  '博学之，审问之，慎思之，明辨之，笃行之。',
  '青春由磨砺而出彩，人生因奋斗而升华。',
  '愿你眼里有光，心中有梦，脚下有路。',
  '每一次努力，都在为未来积蓄力量。',
  '心有所信，方能行远。',
  '山高自有客行路，水深自有渡船人。',
  '少年易老学难成，一寸光阴不可轻。',
  '盛年不重来，一日难再晨。',
  '纸上得来终觉浅，绝知此事要躬行。',
  '宝剑锋从磨砺出，梅花香自苦寒来。',
  '黑发不知勤学早，白首方悔读书迟。',
  '少壮不努力，老大徒伤悲。',
  '盛年不重来，一日难再晨；及时当勉励，岁月不待人。',
  '读书破万卷，下笔如有神。',
  '业精于勤，荒于嬉；行成于思，毁于随。',
  '天行健，君子以自强不息。',
  '地势坤，君子以厚德载物。',
  '志当存高远，行当积跬步。',
  '青春正好，未来可期。',
  '学府校园，因你而美。'
];

const COLS = 352, ROWS = 36;
const FONT = '700 29px "Microsoft YaHei", "SimHei", "Noto Sans SC", sans-serif';
const WIPE_TIME = 0.58;

function hashInt(n) {
  let x = (n | 0) + 0x9e3779b9;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function makeGlyphCanvas(text) {
  const c = document.createElement('canvas');
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = FONT;
  const tw = Math.ceil(probe.measureText(text).width);
  c.width = Math.max(8, tw + 6); c.height = ROWS;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, c.width, c.height);
  g.font = FONT; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = '#fff';
  // Centre the measured CJK ink box vertically in the 36-row LED matrix.
  const met = g.measureText(text);
  const asc = met.actualBoundingBoxAscent || 27, desc = met.actualBoundingBoxDescent || 5;
  const baseline = (ROWS - (asc + desc)) / 2 + asc;
  g.fillText(text, 3, baseline);
  const img = g.getImageData(0, 0, c.width, c.height).data;
  const bits = new Uint8Array(c.width * ROWS);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < c.width; x++) {
    const a = img[(y * c.width + x) * 4 + 3];
    if (a > 82) bits[y * c.width + x] = 1;
  }
  return { bits, w: c.width, h: ROWS };
}

export function createLedDisplay({ scene, low = false }) {
  const group = new THREE.Group();
  group.name = '回字楼 · 动态 LED 点阵屏';
  scene.add(group);

  // Physical frame: a slim brushed dark bezel sits just outside the old 9.12 × 1.01 display.
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x11171a, roughness: .46, metalness: .62, envMapIntensity: 1.1 });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.09, 9.24), bezelMat);
  bezel.position.set(19.884, 6.545, -45); group.add(bezel);
  const bezelB = bezel.clone(); bezelB.position.y = 5.495; group.add(bezelB);
  const bezelL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.14, 0.07), bezelMat); bezelL.position.set(19.884, 6.02, -49.63); group.add(bezelL);
  const bezelR = bezelL.clone(); bezelR.position.z = -40.37; group.add(bezelR);

  // A recessed black mounting plate behind the emissive panel.
  const backMat = new THREE.MeshStandardMaterial({ color: 0x050708, roughness: .82, metalness: .18 });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(9.12, 1.01, 0.035), backMat);
  backing.position.set(19.88, 6.02, -45); backing.rotation.y = Math.PI / 2; group.add(backing);

  // Low-res per-dot buffer (192 × 24), interpreted as 1:1 PCB pixels in the fragment shader.
  const texData = new Uint8Array(COLS * ROWS * 4);
  const tex = new THREE.DataTexture(texData, COLS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.flipY = false; tex.needsUpdate = true;

  const uniforms = {
    tLed: { value: tex }, uTime: { value: 0 }, uGrid: { value: new THREE.Vector2(COLS, ROWS) },
    uPower: { value: 1.0 }, uSweep: { value: 0.0 }, uLow: { value: low ? 1 : 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, toneMapped: false, fog: false, transparent: false, depthWrite: true, depthTest: true,
    vertexShader: [
      'varying vec2 vLedUv;',
      'void main(){ vLedUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }'
    ].join('\n'),
    fragmentShader: [
      'precision highp float;',
      'uniform sampler2D tLed; uniform vec2 uGrid; uniform float uTime; uniform float uPower; uniform float uSweep; uniform float uLow;',
      'varying vec2 vLedUv;',
      'float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
      'float ledAt(vec2 c){',
      '  if(c.x<0.0||c.y<0.0||c.x>=uGrid.x||c.y>=uGrid.y) return 0.0;',
      '  vec2 uv=(c+0.5)/uGrid; return texture2D(tLed, uv).r;',
      '}',
      'void main(){',
      // row 0 of the matrix is the top of the physical screen: flip v after scaling.
      '  vec2 p=vec2(vLedUv.x,1.0-vLedUv.y)*uGrid;',
      '  vec2 cell=floor(p); vec2 f=fract(p)-0.5;',
      '  float on=ledAt(cell);',
      // The halo samples neighbouring lamps so it spills over the black mask instead of blurring the glyph.
      '  float halo=0.0;',
      '  halo+=ledAt(cell+vec2(-1.0,0.0))*0.50; halo+=ledAt(cell+vec2(1.0,0.0))*0.50;',
      '  halo+=ledAt(cell+vec2(0.0,-1.0))*0.50; halo+=ledAt(cell+vec2(0.0,1.0))*0.50;',
      '  halo+=ledAt(cell+vec2(-1.0,-1.0))*0.22; halo+=ledAt(cell+vec2(1.0,-1.0))*0.22;',
      '  halo+=ledAt(cell+vec2(-1.0,1.0))*0.22; halo+=ledAt(cell+vec2(1.0,1.0))*0.22;',
      '  float r=length(f-vec2(0.0,0.02));',
      '  float chip=smoothstep(0.47,0.42,r);', // dark square lamp cup / soldering mask
      '  float lens=smoothstep(0.37,0.20,r);', // round lens highlight
      '  float var=0.86+0.14*h21(cell+7.13);', // natural batch-to-batch and column brightness variation
      '  float breathe=0.955+0.045*sin(uTime*2.7+cell.x*0.033);',
      '  float scan=0.965+0.035*sin(uTime*8.4+cell.y*1.41);',
      '  vec3 red=vec3(1.0,0.034,0.012);',
      '  vec3 hot=vec3(1.0,0.22,0.055);',
      '  float glow=(on*lens*1.42 + on*pow(lens,3.0)*0.62)*var*breathe + halo*chip*0.065 + halo*lens*0.17;',
      '  vec3 col=vec3(0.0013,0.0010,0.0014);',
      '  col+=red*glow*uPower; col+=hot*on*pow(lens,5.0)*0.34*uPower*var;',
      // faint epoxy dome reflection for unlit and lit chips; keeps the black face from looking flat.
      '  col+=vec3(0.016,0.005,0.004)*chip*(0.14+0.86*on)*(0.35+0.65*h21(cell+21.7));',
      // a very subtle horizontal row line (LED modules are 24 scan rows high).
      '  col*=1.0-0.055*uLow*abs(f.y)*2.0;',
      '  float footprint=max(fwidth(p.x),fwidth(p.y));',
      '  vec3 filtered=red*(on*0.98+0.095*halo)*uPower;',
      '  col=mix(col,filtered,smoothstep(0.32,0.96,footprint));',
      '  gl_FragColor=vec4(max(col,vec3(0.0)),1.0);',
      '}'
    ].join('\n')
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(9.045, 0.94), mat);
  screen.name = '动态LED · 红色点阵发光面';
  screen.position.set(19.914, 6.02, -45); screen.rotation.y = Math.PI / 2; screen.renderOrder = 4;
  group.add(screen);

  // A dim warm fill reads as the LED spill on the bezel / wall right under the sign.
  const spillMat = new THREE.MeshBasicMaterial({ color: 0xff2a12, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 0.28), spillMat); spill.position.set(19.915, 5.49, -45); spill.rotation.y = Math.PI / 2; spill.renderOrder = 3; group.add(spill);

  const cache = new Map();
  function glyphFor(text) { let g = cache.get(text); if (!g) { g = makeGlyphCanvas(text); cache.set(text, g); } return g; }

  // Deterministic per-slogan duration in the requested 8–15 second window.
  const durations = LED_SLOGANS.map((_, i) => 8.8 + hashInt(i * 97 + 31) * 5.7);
  const order = LED_SLOGANS.map((_, i) => i);
  let cursor = 0, index = 0, prevIndex = -1, segStart = 0, inited = false;
  let current = LED_SLOGANS[0], transitionTo = null, wipeStyle = 0, mode = 'page', rendered = null;
  const maskBuf = new Uint8Array(COLS * ROWS);
  const dataView = new Uint32Array(texData.buffer);

  function drawGlyphAt(bits, gw, xOff, target) {
    for (let y = 0; y < ROWS; y++) {
      const rowOff = y * COLS, srcOff = y * gw;
      const x0 = Math.max(0, xOff), x1 = Math.min(COLS, xOff + gw);
      if (x1 <= x0) continue;
      for (let x = x0; x < x1; x++) {
        if (bits[srcOff + x - xOff]) target[rowOff + x] = 1;
      }
    }
  }

  // A slogan can hold as a full page, then become a right-to-left ticker. Long slogans ticker immediately.
  function composeSlogan(idx, localT, dur, target) {
    target.fill(0);
    const text = LED_SLOGANS[idx], g = glyphFor(text);
    const fits = g.w <= COLS - 10;
    const holdFor = fits ? Math.min(4.05, dur * 0.36) : 0.2;
    let xOff, m = 'scroll';
    if (fits && localT < holdFor) { xOff = Math.round((COLS - g.w) / 2); m = 'page'; }
    else {
      const scrollDur = Math.max(1, dur - holdFor);
      const u = Math.min(1, (localT - holdFor) / scrollDur);
      // ease the first 7% of scroll slightly so the title peels away smoothly, then constant live-ticker speed.
      const e = u < .07 ? (u * u / .14) : (u - .035);
      xOff = Math.round(COLS - e * (COLS + g.w));
    }
    drawGlyphAt(g.bits, g.w, xOff, target);
    return { mode: m, fits, holdFor, textWidth: g.w, xOff };
  }

  function composeAt(idx, localT, dur, target) { return composeSlogan(idx, localT, dur, target); }

  function paintBuffer(dots, intro) {
    // Pack white LED levels into RGBA8 so the fragment shader can decide the shape of each lamp.
    const lit = intro ? 0.66 : 1.0;
    for (let i = 0, n = dots.length; i < n; i++) {
      const v = dots[i] ? 255 : 0; const j = i * 4;
      texData[j] = v; texData[j + 1] = v; texData[j + 2] = v; texData[j + 3] = 255;
    }
    tex.needsUpdate = true;
  }

  // Transition: a digital shutter wipes from one full message to the next. No cross-fade ghosting.
  function buildFrame(t) {
    segStart = inited ? segStart : t;
    if (!inited) { inited = true; segStart = t; index = 0; cursor = 0; prevIndex = -1; onSlogan(0, t); }
    const dur = durations[index];
    let local = t - segStart;
    if (local >= dur) {
      // Advance, retaining leftover time so very slow frames never lose a beat.
      let guard = 0;
      while (local >= dur && guard++ < 4) {
        segStart += dur; prevIndex = index; cursor = (cursor + 1) % order.length; index = order[cursor]; local = t - segStart;
        onSlogan(index, segStart);
      }
    }
    const d = durations[index];
    const g = glyphFor(LED_SLOGANS[index]);
    const wipeT = local < WIPE_TIME ? local / WIPE_TIME : 1;
    wipeStyle = index % 2; // center-out / left-to-right alternating
    let meta = { mode: 'transition', fits: g.w <= COLS - 10, textWidth: g.w, holdFor: 0, xOff: 0 };
    if (local < WIPE_TIME && prevIndex >= 0) {
      maskBuf.fill(0); composeAt(prevIndex, durations[prevIndex] - 0.0001, durations[prevIndex], maskBuf);
      dotsOut.fill(0);
      // old message remains visible behind the digital shutter
      const half = COLS / 2;
      const edge = wipeT * (half + 2);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        let insideNew;
        if (wipeStyle === 0) insideNew = Math.abs(x - (half - .5)) < edge;
        else insideNew = x < wipeT * (COLS + 2);
        if (maskBuf[i] && !insideNew) dotsOut[i] = 1;
      }
      tmpBuf.fill(0); composeAt(index, 0.0001, d, tmpBuf);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const insideNew = wipeStyle === 0 ? Math.abs(x - (half - .5)) < edge : x < wipeT * (COLS + 2);
        if (tmpBuf[y * COLS + x] && insideNew) dotsOut[y * COLS + x] = 1;
      }
      // Leading edge of the shutter is a bright, slightly noisy column of lamps.
      const edgeCols = wipeStyle === 0 ? [Math.floor(half - edge), Math.floor(half + edge)] : [Math.floor(wipeT * COLS)];
      for (const ex of edgeCols) for (let y = 0; y < ROWS; y++) if (ex >= 0 && ex < COLS && ((y * 7 + index * 3 + Math.floor(t * 30)) % 5 !== 0)) dotsOut[y * COLS + ex] = 1;
      meta.mode = 'transition';
    } else {
      meta = composeAt(index, local, d, dotsOut);
    }
    return meta;
  }
  const dotsOut = new Uint8Array(COLS * ROWS), tmpBuf = new Uint8Array(COLS * ROWS);
  let lastRenderedText = '';

  function onSlogan(i, when) {
    current = LED_SLOGANS[i]; lastRenderedText = current;
    if (spillMat) spillMat.opacity = 0.06;
  }

  let lastNow = 0, modeListeners = [];
  function update(now) {
    const t = now / 1000; lastNow = t;
    const meta = buildFrame(t);
    // Smooth LED PSU brightness breathing and transition energy, deterministic and subtle.
    const local = t - segStart; const d = durations[index];
    const wipe = local < WIPE_TIME ? (1 - local / WIPE_TIME) : 0;
    uniforms.uTime.value = t;
    uniforms.uPower.value = 1.0 + 0.035 * Math.sin(t * 1.9) + 0.022 * Math.sin(t * 7.3 + 1.1) + wipe * 0.18 + (local > WIPE_TIME && local < WIPE_TIME + .12 ? -0.1 : 0);
    uniforms.uSweep.value = wipe;
    paintBuffer(dotsOut, local < WIPE_TIME);
    rendered = { index, prevIndex, absoluteIndex: order[index], text: LED_SLOGANS[index], duration: d, localTime: local, mode: meta.mode, fits: meta.fits, textWidth: meta.textWidth, holdFor: meta.holdFor, wipeTime: WIPE_TIME, time: t };
    return rendered;
  }

  function state() {
    return {
      slogans: LED_SLOGANS.length, count: LED_SLOGANS.length,
      text: current, index, prevIndex, duration: durations[index] || 0,
      localTime: inited ? lastNow - segStart : 0, modes: ['page', 'scroll', 'transition'],
      cols: COLS, rows: ROWS, screenWidth: 9.045, screenHeight: 0.94,
      running: inited, rendered: rendered ? { ...rendered } : null
    };
  }
  function jumpNext() {
    // Test / accessibility helper: advance to the next message immediately, keeping normal timing afterwards.
    const now = lastNow; prevIndex = index; segStart = now; cursor = (cursor + 1) % order.length; index = order[cursor]; onSlogan(index, now);
    return update(now * 1000);
  }
  function seek(t) { // deterministic helper returning a rendered log entry without waiting
    segStart = t; inited = true; index = 0; cursor = 0; prevIndex = -1; onSlogan(0, t);
    return update(t * 1000);
  }

  const api = {
    group, screen, material: mat, uniforms, texture: tex, update, state, jumpNext, seek,
    get text() { return current; }, get index() { return index; },
    get duration() { return durations[index]; }, get clock() { return lastNow; },
    getSlogans: () => LED_SLOGANS.slice(), COLS, ROWS
  };
  return api;
}
