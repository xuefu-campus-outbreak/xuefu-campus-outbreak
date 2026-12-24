import * as THREE from 'three';

/* =====================================================================
   学府校区 · 实景五版 · 校园运动系统
   ---------------------------------------------------------------------
   - 篮球 / 足球均使用独立的固定步长球体物理，不改动玩家的 spatial 碰撞网格。
   - 篮球场地取自第四版 GLB 中已有的 11 个篮架，足球门是新增的可编辑程序模型。
   - 所有模型、贴图、音效、HUD 均为离线内嵌，无任何外部请求。
   ===================================================================== */

const RAD = 180 / Math.PI, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const FIXED = 1 / 120;
const BB_R = 0.122, FB_R = 0.11;
const BB_G = 9.81, FB_G = 9.81;

export const SPORT_SAVE_KEY = 'xuefu-sports-v1';

const BB_MODE_NAMES = { free: '自由投篮', timed: '60秒投篮', three: '三分挑战', streak: '连续命中' };
const FB_MODE_NAMES = { free: '自由带球射门', penalty: '点球挑战', grid: '九宫格精准射门', timed: '60秒射门' };
const GRID_NAMES = ['左上', '中上', '右上', '左中', '正中', '右中', '左下', '中下', '右下'];

/* ————————————————— 场景数据 ————————————————— */
// floor is the top of the existing sports surfaces. recover bounds are generous: rolling out means recall.
const BASE_ZONES = [
  { id: 'inner', kind: 'basketball', name: '中央篮球广场', short: '中央篮球广场', sub: '回字形教学楼 · 内院', x0: 22.3, x1: 45.9, y0: 30.1, y1: 60.5, recover: { x0: 22.45, x1: 45.55, y0: 31.1, y1: 59.65 }, floor: 0.148, homes: [[32.55, 43.75], [37.15, 50.2]], enter: '中央篮球广场 · 按 E 拾取篮球，左键蓄力投篮' },
  { id: 'north', kind: 'basketball', name: '北庭篮球场', short: '北庭篮球场', sub: '北侧教学楼前 · 庭院球场', x0: -29.7, x1: -5.35, y0: 81.9, y1: 96.6, recover: { x0: -29.35, x1: -5.65, y0: 82.25, y1: 96.25 }, floor: 0.172, homes: [[-21.9, 86.45], [-12.65, 92.4]], enter: '北庭篮球场 · 两个篮筐均开放投篮' },
  { id: 'outer', kind: 'basketball', name: '外操场 · 篮球场', short: '外操场篮球场', sub: '三片全场 · 六副篮架', x0: 55.7, x1: 94.8, y0: -85.1, y1: -26.3, recover: { x0: 56.25, x1: 94.25, y0: -84.35, y1: -27.05 }, floor: 0.132, homes: [[65.65, -59.7], [83.35, -62.25], [78.35, -36.55]], enter: '外操场篮球场 · 三片球场均可自由投篮' },
  { id: 'west', kind: 'basketball', name: '西区练习半场', short: '西区练习半场', sub: '钟楼西侧 · 林荫半场', x0: -73.3, x1: -64.7, y0: 21.2, y1: 41.0, recover: { x0: -73.0, x1: -65.0, y0: 21.7, y1: 40.7 }, floor: -3.545, homes: [[-69.15, 31.6]], enter: '西区练习半场 · 篮板与篮筐沿用原模型' },
  { id: 'field', kind: 'soccer', name: '德文广场 · 条纹足球场', short: '条纹足球场', sub: '西区下沉草坪 · 标准白线', x0: -49.2, x1: 2.0, y0: 7.7, y1: 52.3, recover: { x0: -46.25, x1: 1.25, y0: 8.0, y1: 52.0 }, floor: -3.535, homes: [[-23, 30], [-39.2, 30.75], [-6.75, 29.25]], enter: '条纹足球场 · 靠近足球按 E 控球，左键蓄力射门' }
];
// Rim centres, heights and directions were read from the actual v4 GLB vertex clusters / manual west hoop.
// normal = horizontal direction from backboard toward the playing court (game x,y).
const BASE_HOOP_DEFS = [
  ['inner-n', 'inner', 34, 57.79, 3.17, .25, .022, 0, -1, {}],
  ['inner-s', 'inner', 34, 32.71, 3.17, .25, .022, 0, 1, {}],
  ['north-w', 'north', -24.69, 89.24, 3.21, .25, .022, 1, 0, {}],
  ['north-e', 'north', -10.31, 89.24, 3.21, .25, .022, -1, 0, {}],
  ['outer-left-n', 'outer', 67.91, -47.135, 3.165, .25, .022, -.156, -.988, {}],
  ['outer-left-s', 'outer', 63.985, -71.91, 3.165, .25, .022, .156, .988, {}],
  ['outer-right-n', 'outer', 85.55, -49.93, 3.165, .25, .022, -.156, -.988, {}],
  ['outer-right-s', 'outer', 81.625, -74.70, 3.165, .25, .022, .156, .988, {}],
  ['outer-top-w', 'outer', 66.23, -34.66, 3.165, .25, .022, .988, -.156, {}],
  ['outer-top-e', 'outer', 91.00, -38.58, 3.165, .25, .022, -.988, .156, {}],
  ['west', 'west', -69, 39.06, -.54, .23, .026, 0, -1, { boardGap: .28, boardW: 1.83, boardH: 1.05, boardLift: .39 }]
];

const GOAL_HEIGHT = 2.2, GOAL_HALF_W = 2.6, GOAL_DEPTH = 1.55, GOAL_TUBE = .065;

function makeDefaultSave() {
  return {
    version: 1,
    basketball: {
      best: { free: { score: 0, goals: 0 }, timed: { score: 0, goals: 0 }, three: { score: 0, goals: 0 }, streak: { score: 0, goals: 0, bestStreak: 0 } },
      totals: { shots: 0, goals: 0, score: 0, bestStreak: 0 }
    },
    soccer: {
      best: { free: { score: 0, goals: 0 }, penalty: { score: 0, goals: 0 }, grid: { score: 0, goals: 0 }, timed: { score: 0, goals: 0 } },
      totals: { shots: 0, goals: 0, score: 0 },
      settings: { keeper: false, difficulty: 1 }
    },
    updatedAt: 0
  };
}

function mergeSave(raw) {
  const base = makeDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  try {
    for (const game of ['basketball', 'soccer']) {
      if (!raw[game]) continue;
      for (const m of Object.keys(base[game].best)) {
        const b = raw[game].best && raw[game].best[m];
        if (b && typeof b === 'object') for (const k of Object.keys(base[game].best[m])) if (Number.isFinite(+b[k])) base[game].best[m][k] = Math.max(0, +b[k]);
      }
      for (const k of Object.keys(base[game].totals)) if (Number.isFinite(+(raw[game].totals || {})[k])) base[game].totals[k] = Math.max(0, +raw[game].totals[k]);
      if (game === 'soccer' && raw.soccer.settings) {
        base.soccer.settings.keeper = !!raw.soccer.settings.keeper;
        base.soccer.settings.difficulty = clamp(Math.round(+(raw.soccer.settings.difficulty) || 0), 0, 2);
      }
    }
    if (Number.isFinite(+raw.updatedAt)) base.updatedAt = +raw.updatedAt;
  } catch (_) {}
  return base;
}

function msgHash(n) { let x = (n | 0) + 0x9e3779b9; x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }

/* ————————————————— 可编辑入口 ————————————————— */
export function createCampusSports(ctx) {
  const { THREE: T, scene, camera, renderer, els, state, IS_TOUCH, LOW, reduced } = ctx;
  const getPlayer = ctx.getPlayer, ground = ctx.ground, setPlayer = ctx.setPlayer;
  // GLB coordinates for the outside courts are local to their raised terrace.
  // Derive the six rims and all ball homes from the same floor as the player.
  const rearLevel = ground(73, -42);
  const ZONES = BASE_ZONES.map(z => z.id === 'outer' ? { ...z, floor: z.floor + rearLevel } : z);
  const ZONE_BY_ID = Object.fromEntries(ZONES.map(z => [z.id, z]));
  const HOOP_DEFS = BASE_HOOP_DEFS.map(d => {
    if (d[1] !== 'outer') return d;
    const hoop = d.slice();
    hoop[4] += rearLevel;
    return hoop;
  });
  const saveKey = SPORT_SAVE_KEY;
  let save = makeDefaultSave();
  try { save = mergeSave(JSON.parse(localStorage.getItem(saveKey) || 'null')); } catch (_) { save = makeDefaultSave(); }
  let saveDirty = false, saveAt = 0;
  function persist(force = false) {
    save.updatedAt = Date.now(); saveDirty = true;
    if (!force && saveAt && performance.now() - saveAt < 250) return;
    try { localStorage.setItem(saveKey, JSON.stringify(save)); saveDirty = false; saveAt = performance.now(); } catch (_) {}
  }
  setInterval(() => { if (saveDirty) persist(true); }, 1200);

  /* ————————————————— DOM ————————————————— */
  const $ = id => document.getElementById(id);
  const ui = {
    panel: $('sportsPanel'), open: $('sportsOpen'), collapse: $('sportsCollapse'), zoneName: $('sportsZoneName'), zoneSub: $('sportsZoneSub'),
    icon: $('sportsBallIcon'), basketTabs: $('basketTabs'), soccerTabs: $('soccerTabs'), shots: $('sportsShots'), goals: $('sportsGoals'), acc: $('sportsAcc'), score: $('sportsScore'),
    shotsLabel: $('sportsShotsLabel'), goalsLabel: $('sportsGoalsLabel'), best: $('sportsBest'), sub: $('sportsSub'), soccerOptions: $('soccerOptions'),
    keeperToggle: $('keeperToggle'), keeperDiff: $('keeperDiff'), grid: $('sportsGrid'), reset: $('sportsReset'), tip: $('sportsTip'),
    hud: $('sportsHud'), hudMode: $('sportHudMode'), hudScore: $('sportHudScore'), powerBar: $('sportsPowerBar'), powerVal: $('sportsPowerVal'), hudAim: $('sportsHudAim'), hudHint: $('sportsHudHint'),
    aim: $('sportAim'), aimLabel: $('sportAimLabel'), callout: $('sportCallout'), sportTouch: $('sportTouch'), tDrop: $('tSportDrop'), tPass: $('tSportPass'), tShoot: $('tSportShoot'), tShootLabel: $('tSportShootLabel'), prompt: els.prompt, promptText: els.promptText, promptSub: els.promptSub, crosshair: els.crosshair, interactTouch: els.btnInteractTouch
  };
  const bbTabBtns = [...ui.basketTabs.querySelectorAll('[data-bbmode]')];
  const fbTabBtns = [...ui.soccerTabs.querySelectorAll('[data-smode]')];
  const diffBtns = [...ui.keeperDiff.querySelectorAll('[data-diff]')];
  const gridCells = [];
  for (let i = 0; i < 9; i++) { const c = document.createElement('i'); c.textContent = GRID_NAMES[i]; ui.grid.appendChild(c); gridCells.push(c); }

  /* ————————————————— 声音：复用游戏内的 WebAudio 与静音开关，按位置声像与距离衰减 ————————————————— */
  let panSupported = typeof window !== 'undefined' && !!(window.StereoPannerNode || (window.AudioContext && window.AudioContext.prototype && window.AudioContext.prototype.createStereoPanner));
  function audioInfo() { return ctx.getAudio ? ctx.getAudio() : null; }
  let noiseCursor = 0;
  function pannerFor(pos, gainScale = 1) {
    const a = audioInfo(); if (!a || !a.AC || !a.soundOn) return null;
    const AC = a.AC; if (AC.state === 'suspended' && AC.resume) AC.resume().catch(() => {});
    const p = getPlayer(); const lx = p.px, lz = -p.py;
    let dx = lx, dz = lz;
    if (pos) { dx = pos.x - lx; dz = pos.z - lz; }
    const dist = Math.hypot(dx, dz);
    const atten = clamp(1 / (1 + dist * (ctx.IS_TOUCH ? .11 : .075)), .08, 1);
    const h = p.heading;
    // right unit vector in world for heading: (cos h, 0, sin h)
    const pan = pos ? clamp((dx * Math.cos(h) + dz * Math.sin(h)) / Math.max(1.2, dist), -1, 1) : 0;
    const out = AC.createGain(); out.gain.value = gainScale * atten;
    let tail = out;
    if (panSupported) { try { const sp = AC.createStereoPanner(); sp.pan.value = pan * .72; out.connect(sp); tail = sp; } catch (_) { tail = out; } }
    tail.connect((a.masterGain || AC.destination));
    return out;
  }
  function sTone(pos, freq, dur, opt = {}) {
    const a = audioInfo(); if (!a || !a.AC || !a.soundOn) return; const AC = a.AC; const out = pannerFor(pos, opt.vol || .08); if (!out) return;
    const t0 = AC.currentTime + (opt.delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = opt.type || 'sine'; o.frequency.setValueAtTime(freq, t0); if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1, t0 + Math.min(.012, dur * .25)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + .03);
  }
  function sNoise(pos, dur, freq, q = 1, opt = {}) {
    const a = audioInfo(); if (!a || !a.AC || !a.soundOn || !a.noiseBuf) return; const AC = a.AC; const out = pannerFor(pos, opt.vol || .09); if (!out) return;
    const t0 = AC.currentTime + (opt.delay || 0), src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    src.buffer = a.noiseBuf; src.loop = true; f.type = opt.type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); if (opt.to) f.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur); f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1, t0 + .008); g.gain.exponentialRampToValueAtTime(.18, t0 + dur * .5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(out); src.start(t0, noiseCursor % .6); src.stop(t0 + dur + .03); noiseCursor += .137;
  }
  function sfx(kind, pos, strength = 1) {
    const s = clamp(strength, .08, 2.2);
    switch (kind) {
      case 'bounce': sTone(pos, 98, .13, { type: 'sine', to: 47, vol: .115 * s }); sNoise(pos, .055, 230, .8, { vol: .055 * s }); break;
      case 'dribble': sTone(pos, 90, .095, { type: 'sine', to: 50, vol: .075 * s }); sNoise(pos, .04, 280, .9, { vol: .032 * s }); break;
      case 'rim': sTone(pos, 610, .24, { type: 'triangle', vol: .085 * s }); sTone(pos, 990, .18, { type: 'triangle', vol: .045 * s, delay: .011 }); sTone(pos, 1510, .12, { type: 'sine', vol: .028 * s }); sNoise(pos, .055, 2400, 2.2, { vol: .035 * s }); break;
      case 'board': sTone(pos, 126, .14, { type: 'sine', to: 62, vol: .11 * s }); sNoise(pos, .08, 340, .7, { vol: .06 * s }); break;
      case 'swish': sNoise(pos, .19, 3600, .9, { type: 'bandpass', vol: .1 * s, to: 2400 }); sNoise(pos, .11, 6200, 1.5, { type: 'highpass', vol: .03 * s }); break;
      case 'net': sNoise(pos, .24, 700, .8, { type: 'bandpass', vol: .085 * s, to: 1250 }); sNoise(pos, .13, 1400, 1.1, { vol: .05 * s }); break;
      case 'kick': sTone(pos, 155, .11, { type: 'sine', to: 58, vol: .15 * s }); sNoise(pos, .065, 520, .8, { vol: .06 * s }); break;
      case 'pass': sTone(pos, 130, .085, { type: 'sine', to: 66, vol: .1 * s }); sNoise(pos, .05, 470, .8, { vol: .04 * s }); break;
      case 'fbbounce': sTone(pos, 112, .12, { type: 'sine', to: 54, vol: .09 * s }); sNoise(pos, .062, 300, .9, { vol: .04 * s }); break;
      case 'post': sTone(pos, 380, .32, { type: 'triangle', vol: .085 * s }); sTone(pos, 760, .23, { type: 'triangle', vol: .045 * s, delay: .012 }); sTone(pos, 1200, .15, { type: 'sine', vol: .025 * s }); break;
      case 'save': sTone(pos, 95, .14, { type: 'sine', to: 52, vol: .11 * s }); sNoise(pos, .07, 430, .8, { vol: .05 * s }); break;
      case 'whistle': sTone(pos, 1980, .22, { type: 'sine', vol: .06 * s }); sTone(pos, 2045, .22, { type: 'sine', vol: .04 * s, delay: .02 }); break;
      case 'release': sNoise(pos, .11, 820, .6, { vol: .025 * s }); break;
      default: break;
    }
  }

  /* ————————————————— 程序贴图 ————————————————— */
  function makeBasketballTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, '#d96723'); grd.addColorStop(.5, '#e37a2d'); grd.addColorStop(1, '#c95b1c');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    let seed = 71; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    // pebbled leather: countless tiny high/low points
    for (let i = 0; i < 14000; i++) { const x = rnd() * 512, y = rnd() * 256, r = .45 + rnd() * .85; g.fillStyle = rnd() > .5 ? 'rgba(255,188,118,.1)' : 'rgba(80,28,4,.13)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const seam = (fn, lw) => { g.beginPath(); for (let y = 0; y <= 256; y += 2) { const x = fn(y); if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.strokeStyle = '#2b170f'; g.lineWidth = lw; g.stroke(); g.strokeStyle = 'rgba(100,45,16,.55)'; g.lineWidth = lw * .26; g.stroke(); };
    // equator + two meridians (wrapping at UV seam)
    g.strokeStyle = '#2b170f'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
    for (const x of [0, 256, 512]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    seam(y => 128 + 70 * Math.sin(y / 256 * Math.PI), 8);
    seam(y => 384 - 70 * Math.sin(y / 256 * Math.PI), 8);
    // the two sweeping side panels near the poles
    seam(y => 128 - 48 * Math.sin(y / 256 * Math.PI), 8);
    seam(y => 384 + 48 * Math.sin(y / 256 * Math.PI), 8);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
  }
  function makeSoccerTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(256, 112, 10, 256, 128, 300); grd.addColorStop(0, '#fffdf5'); grd.addColorStop(.64, '#f1f0e7'); grd.addColorStop(1, '#c9ccc2'); g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    let seed = 122; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.32)' : 'rgba(75,86,80,.09)'; g.beginPath(); g.arc(rnd() * 512, rnd() * 256, .4 + rnd() * .8, 0, TAU); g.fill(); }
    function pent(cx, cy, r, rot) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + i * TAU / 5; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fillStyle = '#182321'; g.fill(); g.strokeStyle = 'rgba(70,85,77,.75)'; g.lineWidth = 2; g.stroke(); }
    // Staggered black pentagons cover the sphere; the repeat keeps the UV seam invisible.
    for (let row = 0; row < 4; row++) { const y = 30 + row * 64; const off = row % 2 ? 64 : 0; for (let x = -64 + off; x < 512 + 64; x += 128) { pent(x, y, 27, Math.PI / 5 + (row % 2) * .1); pent(x + 64, y + 34, 13, .2); } }
    // light seams between panels
    g.strokeStyle = 'rgba(73,88,82,.3)'; g.lineWidth = 2.2;
    for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(64 * k, 0); g.lineTo(64 * k + 128, 256); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
  }
  function makeShadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.78)'); gr.addColorStop(.45, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  const bbTex = makeBasketballTexture(), fbTex = makeSoccerTexture(), shadowTex = makeShadowTexture();
  const bbMat = new THREE.MeshStandardMaterial({ map: bbTex, bumpMap: bbTex, bumpScale: .008, roughness: .7, metalness: 0, envMapIntensity: .45 });
  const fbMat = new THREE.MeshStandardMaterial({ map: fbTex, roughness: .46, metalness: 0, envMapIntensity: .55 });
  const bbGeo = new THREE.SphereGeometry(BB_R, 32, 22), fbGeo = new THREE.SphereGeometry(FB_R, 32, 22);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: .4, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  /* ————————————————— 篮架、篮网与球门 ————————————————— */
  const hoops = [], goals = [];
  function buildBasketNet(hoop) {
    const seg = 14, rows = 6, height = .43, topY = hoop.center.y - .014;
    const base = [], meta = [], idx = [];
    const ring = (k, j) => {
      const u = k / seg, v = j / rows, a = u * TAU, rad = hoop.radius * .93 * (1 - .48 * v) + .012;
      return [hoop.center.x + Math.cos(a) * rad, topY - v * height, hoop.center.z + Math.sin(a) * rad, u, v];
    };
    const add = (p, q) => { base.push(p[0], p[1], p[2], q[0], q[1], q[2]); meta.push(p[3], p[4], q[3], q[4]); idx.push(base.length / 3 - 2, base.length / 3 - 1); };
    for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { add(ring(k, j), ring(k + 1, j + 1)); add(ring(k + 1, j), ring(k, j + 1)); }
    for (let k = 0; k < seg; k++) add(ring(k, rows), ring(k + 1, rows));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(base, 3)); geo.setIndex(idx);
    // LineSegments + index turns every diagonal pair into one crisp thread.
    const mat = new THREE.LineBasicMaterial({ color: 0xf4f6ef, transparent: true, opacity: .62, depthWrite: false, fog: true });
    const mesh = new THREE.LineSegments(geo, mat); mesh.name = '篮网 · ' + hoop.id; mesh.renderOrder = 3; scene.add(mesh);
    hoop.net = { mesh, geo, base: new Float32Array(base), pos: geo.attributes.position, meta: new Float32Array(meta), amp: 0, ampVel: 0, sx: 0, svx: 0, sz: 0, svz: 0, phase: 0, height, active: false };
  }
  function kickBasketNet(hoop, strength, dir) {
    const n = hoop.net; if (!n) return;
    const s = clamp(strength, 0, 16);
    n.amp = Math.min(.23, n.amp + s * .011); n.ampVel += s * .33;
    if (dir) { n.sx += (dir.x || 0) * s * .006; n.sz += (dir.z || 0) * s * .006; n.svx += (dir.x || 0) * s * .055; n.svz += (dir.z || 0) * s * .055; }
    n.phase = clock * 1.0; n.active = true;
  }
  function updateBasketNet(n, dt) {
    if (!n.active) return;
    n.ampVel += (-170 * n.amp - 11 * n.ampVel) * dt; n.amp += n.ampVel * dt;
    n.svx += (-46 * n.sx - 6.2 * n.svx) * dt; n.sx += n.svx * dt;
    n.svz += (-46 * n.sz - 6.2 * n.svz) * dt; n.sz += n.svz * dt;
    if (Math.abs(n.amp) + Math.abs(n.ampVel) + Math.abs(n.sx) + Math.abs(n.svx) + Math.abs(n.sz) + Math.abs(n.svz) < .0009) { n.amp = n.ampVel = n.sx = n.svx = n.sz = n.svz = 0; n.active = false; }
    const a = n.pos.array, base = n.base, meta = n.meta, t = clock * 1.0;
    for (let i = 0; i < a.length / 3; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2], u = meta[i * 2], v = meta[i * 2 + 1];
      const env = Math.pow(v, 1.25), bell = Math.sin(Math.PI * v);
      const ripple = Math.sin(t * 19 - v * 7.4 + u * TAU * 2) * n.amp * .55 + Math.sin(t * 13 + u * TAU) * n.amp * .22;
      const side = Math.sin(t * 15 - v * 6 + u * TAU) * n.sx * .35;
      a[i * 3] = bx + (n.sx * env + side) + Math.cos(u * TAU) * (n.amp * .25 * bell + ripple * .24);
      a[i * 3 + 1] = by - n.amp * .16 * env + Math.sin(t * 17 + u * TAU * 2 + v * 5) * n.amp * .055 * bell;
      a[i * 3 + 2] = bz + (n.sz * env + side * .7) + Math.sin(u * TAU) * (n.amp * .25 * bell + ripple * .24);
    }
    n.pos.needsUpdate = true;
  }
  for (const d of HOOP_DEFS) {
    const [id, zoneId, gx, gy, h, radius, tube, nx, ny, opt] = d;
    const center = new THREE.Vector3(gx, h, -gy);
    const normal = new THREE.Vector3(nx, 0, -ny).normalize();
    const right = new THREE.Vector3().crossVectors(UP, normal).normalize();
    const boardGap = opt.boardGap ?? .25, boardLift = opt.boardLift ?? .495, boardW = opt.boardW ?? 1.84, boardH = opt.boardH ?? 1.05;
    const boardCenter = center.clone().addScaledVector(normal, -boardGap).addScaledVector(UP, boardLift);
    const hoop = { id, zoneId, center, radius, tube, normal, right, board: { center: boardCenter, right, up: UP, normal, hw: boardW / 2, hh: boardH / 2, ht: .036 }, net: null };
    hoops.push(hoop); buildBasketNet(hoop);
  }

  // Goals: west goal opens to the east (+x), east goal opens to the west (-x).
  function buildGoal(id, mouthX, dir) {
    const floor = ZONE_BY_ID.field.floor;
    const zC = -30, zL = zC - GOAL_HALF_W, zR = zC + GOAL_HALF_W;
    const backX = mouthX + dir * GOAL_DEPTH;
    const g = new THREE.Group(); g.name = '足球门 · ' + id; scene.add(g);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf2f3ea, roughness: .42, metalness: .18, envMapIntensity: .7 });
    const shadowMatPost = new THREE.MeshStandardMaterial({ color: 0x9da5a1, roughness: .5, metalness: .2 });
    const postGeo = new THREE.CylinderGeometry(GOAL_TUBE, GOAL_TUBE, GOAL_HEIGHT, 12);
    for (const z of [zL, zR]) { const p = new THREE.Mesh(postGeo, frameMat); p.position.set(mouthX, floor + GOAL_HEIGHT / 2, z); p.castShadow = !LOW; g.add(p); }
    const barGeo = new THREE.CylinderGeometry(GOAL_TUBE, GOAL_TUBE, GOAL_HALF_W * 2 + GOAL_TUBE * 2, 12); barGeo.rotateX(Math.PI / 2);
    const bar = new THREE.Mesh(barGeo, frameMat); bar.position.set(mouthX, floor + GOAL_HEIGHT, zC); bar.castShadow = !LOW; g.add(bar);
    // thin back frame, slightly lower and set behind the net so the white mouth frame remains readable
    const bp = new THREE.CylinderGeometry(.028, .028, GOAL_HEIGHT - .25, 8);
    for (const z of [zL, zR]) { const p = new THREE.Mesh(bp, shadowMatPost); p.position.set(backX, floor + (GOAL_HEIGHT - .25) / 2, z); g.add(p); }
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, GOAL_HALF_W * 2, 8), shadowMatPost); bb.rotation.x = Math.PI / 2; bb.position.set(backX, floor + GOAL_HEIGHT - .25, zC); g.add(bb);
    const bb2 = bb.clone(); bb2.position.y = floor + .035; g.add(bb2);
    const topRails = [];
    for (const z of [zL, zR]) { const len = Math.hypot(GOAL_DEPTH, .25); const r = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, len, 8), shadowMatPost); r.position.set((mouthX + backX) / 2, floor + GOAL_HEIGHT - .125, z); r.rotation.z = Math.PI / 2 - Math.atan2(.25, GOAL_DEPTH) * dir * -1; topRails.push(r); g.add(r); }
    const cols = 14, rows = 8;
    const back = [];
    function netPos(u, v) { return [backX, floor + .05 + v * (GOAL_HEIGHT - .32), zL + .02 + u * (GOAL_HALF_W * 2 - .04)]; }
    const positions = [], meta = [], tris = [];
    function addNetLine(a, b) { positions.push(...a, ...b); meta.push((a[2] - zL) / (2 * GOAL_HALF_W), (a[1] - floor - .05) / (GOAL_HEIGHT - .32), (b[2] - zL) / (2 * GOAL_HALF_W), (b[1] - floor - .05) / (GOAL_HEIGHT - .32)); }
    for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) { addNetLine(netPos(i / cols, j / rows), netPos((i + 1) / cols, j / rows)); }
    for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) { addNetLine(netPos(i / cols, j / rows), netPos(i / cols, (j + 1) / rows)); }
    // side and roof nets: static, subtle
    const sidePos = [];
    for (const z of [zL + .01, zR - .01]) {
      for (let j = 0; j <= rows; j++) { const v = j / rows; const y = floor + .05 + v * (GOAL_HEIGHT - .32); sidePos.push(mouthX, y, z, backX, y, z); }
      for (let i = 0; i <= cols; i++) { const u = i / cols; const x = lerp(mouthX, backX, u); sidePos.push(x, floor + .05, z, x, floor + GOAL_HEIGHT - .02, z); }
    }
    for (let i = 0; i <= cols; i++) { const u = i / cols; const z = lerp(zL, zR, u); sidePos.push(mouthX, floor + GOAL_HEIGHT, z, backX, floor + GOAL_HEIGHT - .25, z); }
    for (let k = 0; k <= 8; k++) { const u = k / 8; const z = lerp(zL, zR, u); sidePos.push(lerp(mouthX, backX, .33), floor + GOAL_HEIGHT - .08, z, lerp(mouthX, backX, .66), floor + GOAL_HEIGHT - .16, z); }
    const netLineMat = new THREE.LineBasicMaterial({ color: 0xf2f4ec, transparent: true, opacity: .58, depthWrite: false });
    const backGeo = new THREE.BufferGeometry(); backGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); const backAttr = backGeo.attributes.position;
    const backNet = new THREE.LineSegments(backGeo, netLineMat); backNet.name = '球网 · 后网'; g.add(backNet);
    const sideGeo = new THREE.BufferGeometry(); sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3)); const sideNet = new THREE.LineSegments(sideGeo, netLineMat.clone()); sideNet.material.opacity = .38; sideNet.name = '球网 · 侧网顶网'; g.add(sideNet);
    const goal = { id, mouthX, dir, backX, centerY: 30, wz: zC, zL, zR, floor, height: GOAL_HEIGHT, halfW: GOAL_HALF_W, tube: GOAL_TUBE, depth: GOAL_DEPTH, group: g, backNet, sideNet, netBase: new Float32Array(positions), netMeta: new Float32Array(meta), netPos: backAttr, netAmp: 0, netVel: 0, netSway: 0, swayVel: 0, netPhase: 0, netActive: false, cooldown: 0, keeper: null };
    goals.push(goal);
  }
  buildGoal('west', -44, -1); buildGoal('east', -2, 1);
  const GOAL_BY_ID = Object.fromEntries(goals.map(g => [g.id, g]));

  function kickGoalNet(goal, strength, ballVel) {
    const s = clamp(strength, 0, 10);
    goal.netAmp = Math.min(.75, goal.netAmp + s * .052); goal.netVel += s * .42; goal.netPhase = clock;
    if (ballVel) { goal.netSway = clamp(goal.netSway + (ballVel.z || 0) * .03, -.4, .4); goal.swayVel += (ballVel.z || 0) * .25; }
    goal.netActive = true;
  }
  function updateGoalNet(goal, dt) {
    if (!goal.netActive) return;
    goal.netVel += (-185 * goal.netAmp - 10.5 * goal.netVel) * dt; goal.netAmp += goal.netVel * dt;
    goal.swayVel += (-65 * goal.netSway - 6.8 * goal.swayVel) * dt; goal.netSway += goal.swayVel * dt;
    if (Math.abs(goal.netAmp) + Math.abs(goal.netVel) + Math.abs(goal.netSway) + Math.abs(goal.swayVel) < .001) { goal.netAmp = goal.netVel = goal.netSway = goal.swayVel = 0; goal.netActive = false; goal.netPos.array.set(goal.netBase); goal.netPos.needsUpdate = true; return; }
    const a = goal.netPos.array, base = goal.netBase, meta = goal.netMeta, t = clock;
    for (let i = 0; i < a.length / 3; i++) {
      const u = meta[i * 2], v = meta[i * 2 + 1];
      const env = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, .98)), .75) * Math.pow(Math.sin(Math.PI * clamp(v, .02, .98)), .7);
      const ripple = Math.sin(t * 23 - v * 7 + u * 5) * goal.netAmp * .08 + Math.sin(t * 15 + u * 13 + v * 3) * goal.netAmp * .035;
      const bulge = goal.netAmp * env + ripple * (.3 + env);
      a[i * 3] = base[i * 3] + goal.dir * bulge;
      a[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 20 + u * 10) * goal.netAmp * .03 * env - Math.abs(bulge) * .025;
      a[i * 3 + 2] = base[i * 3 + 2] + goal.netSway * env + Math.sin(t * 17 + v * 6 + u * 8) * goal.netAmp * .09 * env;
    }
    goal.netPos.needsUpdate = true;
  }

  // soccer grid target overlay (only visible in the nine-grid challenge)
  const gridPlaneMat = new THREE.MeshBasicMaterial({ color: 0xffd776, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const gridTargetMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gridPlaneMat); gridTargetMesh.name = '九宫格目标 · 高亮区'; gridTargetMesh.renderOrder = 5; scene.add(gridTargetMesh);
  const gridEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: .95 }));
  gridTargetMesh.add(gridEdges); gridTargetMesh.visible = false;
  // Broad corners with contrasting outlines stay readable against the bright net.
  const cornerCanvas=document.createElement('canvas');cornerCanvas.width=256;cornerCanvas.height=104;
  const cc=cornerCanvas.getContext('2d');
  for(const x of [-1,1])for(const y of [-1,1]){
    cc.save();cc.translate(128,52);cc.scale(x,y);
    cc.beginPath();cc.moveTo(77,45);cc.lineTo(121,45);cc.lineTo(121,15);
    cc.strokeStyle='#483109';cc.lineWidth=12;cc.stroke();cc.strokeStyle='#ffd050';cc.lineWidth=7;cc.stroke();cc.restore();
  }
  const cornerMap=new THREE.CanvasTexture(cornerCanvas);cornerMap.colorSpace=THREE.SRGBColorSpace;
  const corners=new THREE.Mesh(gridTargetMesh.geometry,new THREE.MeshBasicMaterial({map:cornerMap,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
  corners.position.z=.009;corners.renderOrder=6;gridTargetMesh.add(corners);

  /* ————————————————— 守门员 ————————————————— */
  const keeperMats = {
    kit: new THREE.MeshStandardMaterial({ color: 0xd9f25f, roughness: .77 }), shorts: new THREE.MeshStandardMaterial({ color: 0x183a32, roughness: .8 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xd7a27a, roughness: .8 }), glove: new THREE.MeshStandardMaterial({ color: 0xff8b32, roughness: .62 }),
    sock: new THREE.MeshStandardMaterial({ color: 0xf1f2e3, roughness: .85 }), boot: new THREE.MeshStandardMaterial({ color: 0x1f2c2d, roughness: .55 }), hair: new THREE.MeshStandardMaterial({ color: 0x2b211b, roughness: .9 })
  };
  function buildKeeper(goal) {
    const root = new THREE.Group(); root.name = 'AI 守门员 · ' + goal.id; root.rotation.order = 'YXZ';
    const inner = new THREE.Group(); root.add(inner); inner.rotation.y = goal.dir * Math.PI / 2;
    function part(geo, mat, x, y, z, parent = inner) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !LOW; parent.add(m); return m; }
    const torso = part(new THREE.CapsuleGeometry(.235, .42, 5, 10), keeperMats.kit, 0, 1.24, 0); torso.scale.z = .74;
    part(new THREE.SphereGeometry(.205, 14, 10), keeperMats.kit, 0, 1.49, 0).scale.set(1.22, .65, .76);
    part(new THREE.CylinderGeometry(.09, .11, .26, 10), keeperMats.skin, 0, 1.58, 0);
    const head = part(new THREE.SphereGeometry(.155, 16, 12), keeperMats.skin, 0, 1.76, 0); head.scale.set(.9, 1.04, .92);
    part(new THREE.SphereGeometry(.159, 14, 10), keeperMats.hair, 0, 1.815, .03).scale.set(.93, .66, .94);
    for (const s of [-1, 1]) {
      part(new THREE.CapsuleGeometry(.105, .43, 4, 8), keeperMats.shorts, s * .125, .79, 0);
      part(new THREE.CapsuleGeometry(.085, .37, 4, 8), keeperMats.skin, s * .13, .42, 0);
      part(new THREE.CylinderGeometry(.085, .092, .25, 8), keeperMats.sock, s * .13, .21, 0);
      part(new THREE.BoxGeometry(.16, .1, .29), keeperMats.boot, s * .13, .065, -.055);
    }
    part(new THREE.CapsuleGeometry(.11, .12, 4, 8), keeperMats.shorts, 0, .93, 0).scale.set(1.8, 1, .85);
    const arms = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * .27, 1.45, 0); inner.add(pivot);
      const upper = part(new THREE.CapsuleGeometry(.078, .28, 4, 8), keeperMats.kit, 0, -.18, 0, pivot);
      const lower = part(new THREE.CapsuleGeometry(.067, .27, 4, 8), keeperMats.skin, 0, -.49, 0, pivot);
      part(new THREE.CylinderGeometry(.068, .068, .13, 8), keeperMats.sock, 0, -.38, 0, pivot);
      const glove = part(new THREE.SphereGeometry(.105, 12, 9), keeperMats.glove, 0, -.69, -.01, pivot); glove.scale.set(.95, 1.15, .62);
      pivot.rotation.z = s * .58; arms.push({ pivot, s });
    }
    root.visible = false; scene.add(root);
    goal.keeper = { root, inner, arms, wz: -30, targetWz: -30, speed: 0, vz: 0, armLift: 0, armTarget: 0, predZ: 0, predH: 0, predAt: 0, reactAt: 0, active: false, saveCooldown: 0, lean: 0, side: 0 };
  }
  buildKeeper(goals[0]); buildKeeper(goals[1]);
  const KEEPER_DIFF = [{ name: '轻松', speed: 2.45, react: .36, span: .34 }, { name: '标准', speed: 3.85, react: .22, span: .5 }, { name: '职业', speed: 5.25, react: .09, span: .66 }];

  /* ————————————————— 运行状态 ————————————————— */
  let clock = 0, accumulator = 0, nextBallId = 1, shotSeq = 0;
  const balls = [], ballMap = new Map();
  let heldBallId = null;
  const charge = { active: false, kind: null, startedAt: 0, source: '', displayed: 0, displayedAt: -1, guide: null };
  let activeZoneId = null, insideZoneId = null, uiCollapsed = true;
  let lastTour=null;
  function defaultCollapsed(){return IS_TOUCH||!document.body.classList.contains('z-safe');}
  let uiDirty = true, lastSubAt = 0, lastNow = 0, lastFrameDt = 0;
  let calloutTimer = 0, calloutUntil = 0;
  let prevPlayer = null;
  const playerVel = new THREE.Vector3();
  const stat = { steps: 0, lastStepMs: 0, maxStepMs: 0, fixedStep: FIXED, staticBoxes: 0, ballCount: 0 };

  function newBasketSession(mode) {
    return { mode, shots: 0, goals: 0, score: 0, streak: 0, bestStreak: 0, started: false, endsAt: 0, roundOver: false, lastPoints: 0 };
  }
  function newSoccerSession(mode) {
    return { mode, shots: 0, goals: 0, score: 0, started: false, endsAt: 0, roundOver: false, roundTaken: 0, roundsTotal: mode === 'penalty' ? 5 : mode === 'grid' ? 9 : 0, gridSeq: [], gridResults: [], gridTaken: 0, gridHits: 0, lastResult: '' };
  }
  const bball = { mode: 'free', session: newBasketSession('free') };
  const soccer = { mode: 'free', controlledId: null, targetGoalId: 'west', session: newSoccerSession('free'), respawnAt: 0, pendingBallId: null, controlCooldown: 0, lastKickAt: 0 };

  function zoneAt(gx, gy) {
    for (const z of ZONES) if (gx >= z.x0 && gx <= z.x1 && gy >= z.y0 && gy <= z.y1) return z;
    return null;
  }
  function floorAtWorld(x, z) {
    const gy = -z;
    let floor = ground(x, gy);
    for (const zone of ZONES) {
      const b = zone.boundsFloor || zone.recover;
      const m = zone.kind === 'soccer' ? .5 : .45;
      if (x >= b.x0 - m && x <= b.x1 + m && gy >= b.y0 - m && gy <= b.y1 + m) { floor = Math.max(floor, zone.floor); break; }
    }
    return floor;
  }
  function ballZone(ball) { return ZONE_BY_ID[ball.zoneId]; }
  function inRecover(ball) {
    const z = ballZone(ball), b = z.recover, d = ball.radius + .02;
    return ball.pos.x >= b.x0 + d && ball.pos.x <= b.x1 - d && -ball.pos.z >= b.y0 + d && -ball.pos.z <= b.y1 - d;
  }

  /* ————————————————— 篮球 / 足球模型 ————————————————— */
  function createBall(kind, zoneId, index, gx, gy) {
    const zone = ZONE_BY_ID[zoneId], r = kind === 'basketball' ? BB_R : FB_R;
    const mesh = new THREE.Mesh(kind === 'basketball' ? bbGeo : fbGeo, kind === 'basketball' ? bbMat : fbMat);
    mesh.name = (kind === 'basketball' ? '篮球 ' : '足球 ') + (index + 1) + ' · ' + zone.short;
    mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(r * 5.0, r * 5.0), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 2; shadow.name = '球影'; scene.add(shadow);
    const id = 'b' + (nextBallId++);
    const homeY = floorAtWorld(gx, -gy) + r;
    const ball = {
      id, kind, zoneId, index, radius: r, mesh, shadow, home: new THREE.Vector3(gx, homeY, -gy),
      pos: new THREE.Vector3(gx, homeY, -gy), prevPos: new THREE.Vector3(gx, homeY, -gy), vel: new THREE.Vector3(), angVel: new THREE.Vector3(),
      state: 'ready', grounded: true, shot: null, returnAt: 0, returnAction: null, outTime: 0, restTime: 0, rollAcc: 0, bounceCool: 0, physicsReady: true,
      lastScoredAt: -10, lastGoalClock: -10, inGoalId: null, totalKicks: 0
    };
    mesh.position.copy(ball.pos); ballMap.set(id, ball); balls.push(ball);
    return ball;
  }
  for (const z of ZONES) z.homes.forEach(([gx, gy], i) => createBall(z.kind, z.id, i, gx, gy));
  stat.ballCount = balls.length;

  function resetBallHome(ball, gx, gy) {
    const x = gx ?? ball.home.x, gyG = gy ?? -ball.home.z;
    const floor = floorAtWorld(x, -gyG);
    ball.pos.set(x, floor + ball.radius, -gyG); ball.prevPos.copy(ball.pos);
    ball.vel.set(0, 0, 0); ball.angVel.set(0, 0, 0);
    ball.state = 'ready'; ball.grounded = true; ball.shot = null; ball.returnAt = 0; ball.returnAction = null; ball.outTime = 0; ball.restTime = 0; ball.rollAcc = 0;
    ball.inGoalId = null; ball.lastGoalClock = -10;
    ball.mesh.visible = true; ball.shadow.visible = true; ball.mesh.scale.setScalar(1);
    ball.mesh.position.copy(ball.pos); ball.mesh.quaternion.set(0.1 + ball.index * .3, ball.index * 1.7 + (ball.kind === 'basketball' ? .2 : 1), .06, 1).normalize();
  }

  /* ————————————————— 第一人称持球模型 ————————————————— */
  const heldRig = new THREE.Group(); heldRig.name = '第一人称持球模型'; camera.add(heldRig); heldRig.visible = false;
  const heldBallMesh = new THREE.Mesh(bbGeo, bbMat.clone()); heldBallMesh.scale.setScalar(1.16); heldBallMesh.name = '手中篮球'; heldRig.add(heldBallMesh);
  const armMat = new THREE.MeshStandardMaterial({ color: 0xcf9f79, roughness: .84, metalness: 0 }), wristMat = new THREE.MeshStandardMaterial({ color: 0x1d7f70, roughness: .82 });
  function makeArm() {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(.034, .046, 1, 10), armMat); limb.name = '前臂'; heldRig.add(limb);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .06, 10), wristMat); heldRig.add(wrist);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.064, 12, 9), armMat); hand.scale.set(.9, .72, .96); heldRig.add(hand);
    return { limb, wrist, hand };
  }
  const armR = makeArm(), armL = makeArm();
  const heldAnim = { pos: new THREE.Vector3(.34, -.3, -.58), phase: 0, chargeT: 0, lastGrounded: true, initialized: false };
  const _ha = new THREE.Vector3(), _hb = new THREE.Vector3(), _hdir = new THREE.Vector3(), _hq = new THREE.Quaternion();
  function placeArm(arm, start, end) {
    _hdir.subVectors(end, start); const len = _hdir.length() || 1;
    arm.limb.position.copy(start).add(end).multiplyScalar(.5); arm.limb.quaternion.setFromUnitVectors(UP, _hdir.multiplyScalar(1 / len)); arm.limb.scale.set(1, len, 1);
    arm.wrist.position.copy(end).lerp(start, .10); arm.wrist.quaternion.copy(arm.limb.quaternion);
    arm.hand.position.copy(end).addScaledVector(_hdir, -.028);
  }
  function setArmVisible(which, visible) { which.limb.visible = visible; which.wrist.visible = visible; which.hand.visible = visible; }
  setArmVisible(armL, false);
  function hideHeldVisuals() { heldRig.visible = false; setArmVisible(armL, false); }
  function showHeldVisuals() { heldRig.visible = true; }

  /* ————————————————— 物理用静态碰撞网格（与玩家碰撞完全独立） ————————————————— */
  const staticGrid = new Map();
  const staticBoxes = [];
  const ckey = (i, j) => (i + 512) * 4096 + (j + 512);
  function addStaticBox(b) {
    staticBoxes.push(b);
    const i0 = Math.floor((b.x0-BB_R) / 5), i1 = Math.floor((b.x1+BB_R) / 5), j0 = Math.floor((b.z0-BB_R) / 5), j1 = Math.floor((b.z1+BB_R) / 5);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = ckey(i, j); let arr = staticGrid.get(k); if (!arr) { arr = []; staticGrid.set(k, arr); } arr.push(b); }
  }
  function buildStaticGrid() {
    for (const c of (ctx.colliders || [])) {
      const x0 = Math.min(c.x0, c.x1), x1 = Math.max(c.x0, c.x1), z0 = -Math.max(c.y0, c.y1), z1 = -Math.min(c.y0, c.y1);
      if (!Number.isFinite(x0) || !Number.isFinite(x1) || !Number.isFinite(z0) || !Number.isFinite(z1)) continue;
      const hasH = Number.isFinite(c.h) && Number.isFinite(c.b);
      const y0 = hasH ? Math.min(c.b, c.h) : -100, y1 = hasH ? Math.max(c.b, c.h) : 100;
      if (hasH && y1 < -7) continue;
      addStaticBox({ x0, x1, z0, z1, y0, y1, e: .44, kind: 'wall', name: c.name || '' });
    }
    // The inner courtyard chain-link enclosure from the original model. These are ball-only walls;
    // the player's own collision grid is never touched, so no new walking air-wall can appear.
    const fe = .39, fz0 = -58.40, fz1 = -32.10, fx0 = 22.72, fx1 = 45.28, fy0 = .12, fy1 = 5.04, ft = .045;
    addStaticBox({ x0: fx0, x1: fx1, z0: fz0 - ft, z1: fz0, y0: fy0, y1: fy1, e: fe, kind: 'fence', name: '内院围网 · 北' });
    addStaticBox({ x0: fx0, x1: fx1, z0: fz1, z1: fz1 + ft, y0: fy0, y1: fy1, e: fe, kind: 'fence', name: '内院围网 · 南' });
    addStaticBox({ x0: fx0 - ft, x1: fx0, z0: fz0, z1: fz1, y0: fy0, y1: fy1, e: fe, kind: 'fence', name: '内院围网 · 西' });
    addStaticBox({ x0: fx1, x1: fx1 + ft, z0: fz0, z1: fz1, y0: fy0, y1: fy1, e: fe, kind: 'fence', name: '内院围网 · 东' });
    stat.staticBoxes = staticBoxes.length;
  }
  buildStaticGrid();

  function collideStatic(ball) {
    const arr = staticGrid.get(ckey(Math.floor(ball.pos.x / 5), Math.floor(ball.pos.z / 5))); if (!arr) return;
    const r = ball.radius, p = ball.pos, v = ball.vel, r2 = r * r;
    for (let bi = 0; bi < arr.length; bi++) {
      const b = arr[bi];
      if (p.x + r < b.x0 || p.x - r > b.x1 || p.z + r < b.z0 || p.z - r > b.z1 || p.y + r < b.y0 || p.y - r > b.y1) continue;
      // Ignore the ground-hugging paving / floor slabs: terrain itself handles those contact planes.
      if (b.kind === 'wall' && b.y1 < 100 && b.y1 - b.y0 <= .34 && p.y - r >= b.y0 - .08) continue;
      const qx = clamp(p.x, b.x0, b.x1), qy = clamp(p.y, b.y0, b.y1), qz = clamp(p.z, b.z0, b.z1);
      let dx = p.x - qx, dy = p.y - qy, dz = p.z - qz; const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2 - 1e-9) continue;
      let nx, ny, nz, depth;
      if (d2 > 1e-10) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; nz = dz / d; depth = r - d; }
      else {
        // Centre is inside the box: exit through the nearest face (never through a corner).
        const px0 = p.x - b.x0, px1 = b.x1 - p.x, py0 = p.y - b.y0, py1 = b.y1 - p.y, pz0 = p.z - b.z0, pz1 = b.z1 - p.z;
        const m = Math.min(px0, px1, py0, py1, pz0, pz1);
        if (m === px0) { nx = -1; ny = 0; nz = 0; depth = px0 + r; } else if (m === px1) { nx = 1; ny = 0; nz = 0; depth = px1 + r; }
        else if (m === py0) { nx = 0; ny = -1; nz = 0; depth = py0 + r; } else if (m === py1) { nx = 0; ny = 1; nz = 0; depth = py1 + r; }
        else if (m === pz0) { nx = 0; ny = 0; nz = -1; depth = pz0 + r; } else { nx = 0; ny = 0; nz = 1; depth = pz1 + r; }
      }
      p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
      const vn = v.x * nx + v.y * ny + v.z * nz;
      if (vn < 0) {
        const imp = -vn, e = b.kind === 'fence' ? .42 : .46;
        v.x -= (1 + e) * vn * nx; v.y -= (1 + e) * vn * ny; v.z -= (1 + e) * vn * nz;
        // tangent friction after contact
        const tx = v.x - (v.x * nx + v.y * ny + v.z * nz) * nx, ty = v.y - (v.x * nx + v.y * ny + v.z * nz) * ny, tz = v.z - (v.x * nx + v.y * ny + v.z * nz) * nz;
        v.x -= tx * .08; v.y -= ty * .08; v.z -= tz * .08;
        if (imp > .8) {
          if (b.kind === 'fence') { if (imp > 1.7) sfx('post', p, clamp(imp * .18, .25, 1.1)); }
          else if (ball.kind === 'soccer') sfx('fbbounce', p, clamp(imp * .15, .2, .9));
          else sfx('board', p, clamp(imp * .13, .18, .8));
        }
      }
    }
  }

  // Local-space oriented-box test for the three angled outer-court backboards and every other bank board.
  const _o1 = new THREE.Vector3(), _o2 = new THREE.Vector3();
  function collideOBB(ball, obb, e) {
    const r = ball.radius, p = ball.pos, v = ball.vel, c = obb.center, rt = obb.right, nm = obb.normal;
    const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z;
    const lx = dx * rt.x + dz * rt.z, ly = dy, ln = dx * nm.x + dz * nm.z;
    const qx = clamp(lx, -obb.hw, obb.hw), qy = clamp(ly, -obb.hh, obb.hh), qn = clamp(ln, -obb.ht, obb.ht);
    const ex = lx - qx, ey = ly - qy, en = ln - qn; const d2 = ex * ex + ey * ey + en * en;
    if (d2 >= r * r - 1e-9) return false;
    let ldx, ldy, ldn, depth;
    if (d2 > 1e-10) { const d = Math.sqrt(d2); ldx = ex / d; ldy = ey / d; ldn = en / d; depth = r - d; }
    else { const mx = obb.hw - Math.abs(lx), my = obb.hh - Math.abs(ly), mn = obb.ht - Math.abs(ln); if (mx < my && mx < mn) { ldx = Math.sign(lx) || 1; ldy = 0; ldn = 0; depth = mx + r; } else if (my < mn) { ldx = 0; ldy = Math.sign(ly) || 1; ldn = 0; depth = my + r; } else { ldx = 0; ldy = 0; ldn = Math.sign(ln) || 1; depth = mn + r; } }
    // transform the local normal back to world
    const nx = rt.x * ldx + nm.x * ldn, ny = ldy, nz = rt.z * ldx + nm.z * ldn;
    p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
    const vn = v.x * nx + v.y * ny + v.z * nz;
    if (vn < 0) {
      const imp = -vn; v.x -= (1 + e) * vn * nx; v.y -= (1 + e) * vn * ny; v.z -= (1 + e) * vn * nz;
      // slight energy loss in the plane of the glass
      const vn2 = v.x * nx + v.y * ny + v.z * nz;
      v.x = nx * vn2 + (v.x - nx * vn2) * .92; v.y = ny * vn2 + (v.y - ny * vn2) * .92; v.z = nz * vn2 + (v.z - nz * vn2) * .92;
      if (ball.shot) ball.shot.touchedBoard = true;
      if (imp > .9) sfx('board', p, clamp(imp * .16, .25, 1.25));
    }
    return true;
  }

  const _rimN = new THREE.Vector3();
  function collideRim(ball, hoop) {
    const r = ball.radius, p = ball.pos, v = ball.vel, c = hoop.center;
    const hx = p.x - c.x, hz = p.z - c.z, hy = p.y - c.y;
    const rad = Math.hypot(hx, hz); if (rad > hoop.radius + hoop.tube + r + .08 || Math.abs(hy) > hoop.tube + r + .09) return false;
    const ux = rad > 1e-6 ? hx / rad : 1, uz = rad > 1e-6 ? hz / rad : 0;
    const qx = c.x + ux * hoop.radius, qz = c.z + uz * hoop.radius;
    let dx = p.x - qx, dy = hy, dz = p.z - qz; const dist = Math.hypot(dx, dy, dz), sum = r + hoop.tube;
    if (dist >= sum - 1e-7) return false;
    let nx, ny, nz, depth;
    if (dist > 1e-7) { nx = dx / dist; ny = dy / dist; nz = dz / dist; depth = sum - dist; }
    else { nx = -uz * .5; ny = 1; nz = ux * .5; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; depth = sum; }
    p.x += nx * depth; p.y += ny * depth; p.z += nz * depth;
    const vn = v.x * nx + v.y * ny + v.z * nz;
    if (vn < 0) {
      const imp = -vn, e = .57;
      const tx = v.x - vn * nx, ty = v.y - vn * ny, tz = v.z - vn * nz;
      v.x = nx * (-vn * e) + tx * .945; v.y = ny * (-vn * e) + ty * .945; v.z = nz * (-vn * e) + tz * .945;
      // rim contact bleeds some spin; give a small tangential kick from the ball's spin for lively rolls.
      ball.angVel.x += (-v.z * .07 - ball.angVel.x * .06); ball.angVel.z += (v.x * .07 - ball.angVel.z * .06);
      if (ball.shot) ball.shot.touchedRim = true;
      if (imp > .65) sfx('rim', p, clamp(imp * .16, .24, 1.35));
      kickBasketNet(hoop, imp * .25, null);
    }
    return true;
  }

  function collideHoops(ball) {
    for (let i = 0; i < hoops.length; i++) {
      const h = hoops[i];
      const dx = ball.pos.x - h.center.x, dz = ball.pos.z - h.center.z, dy = ball.pos.y - h.center.y;
      if (dx * dx + dz * dz > 4.4 || Math.abs(dy) > 1.8) continue;
      collideOBB(ball, h.board, .64);
      collideRim(ball, h);
      // The net drapes under the ring: only balls that are descending inside its mouth feel the drag.
      const rh = Math.hypot(ball.pos.x - h.center.x, ball.pos.z - h.center.z);
      if (rh < h.radius * .84 && ball.pos.y < h.center.y + .015 && ball.pos.y > h.center.y - .56 && ball.vel.y < 0) {
        // The cord net absorbs almost all of the horizontal speed (otherwise a clean swish would drift on
        // into the underside of the board after already passing through the ring).
        ball.vel.y += 5.2 * FIXED; const netDamp = Math.max(0, 1 - 30 * FIXED); ball.vel.x *= netDamp; ball.vel.z *= netDamp;
        if (ball.prevPos.y >= h.center.y - .02) kickBasketNet(h, Math.abs(ball.vel.y) * .55, ball.vel);
      }
    }
  }

  /* ————————————————— 足球门框 / 球网物理 ————————————————— */
  const _capA = new THREE.Vector3(), _capB = new THREE.Vector3(), _capP = new THREE.Vector3();
  function sphereCapsule(ball, ax, ay, az, bx, by, bz, rad) {
    const p = ball.pos, r = ball.radius, abx = bx - ax, aby = by - ay, abz = bz - az, apx = p.x - ax, apy = p.y - ay, apz = p.z - az;
    const t = clamp((apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz || 1), 0, 1);
    const qx = ax + abx * t, qy = ay + aby * t, qz = az + abz * t; let dx = p.x - qx, dy = p.y - qy, dz = p.z - qz;
    const d = Math.hypot(dx, dy, dz), sum = rad + r; if (d >= sum - 1e-7) return null;
    let nx, ny, nz; if (d > 1e-7) { nx = dx / d; ny = dy / d; nz = dz / d; } else { nx = 0; ny = 1; nz = 0; }
    return { nx, ny, nz, depth: sum - d, qx, qy, qz };
  }
  function collideGoalFrame(ball, goal) {
    const f = goal.floor, h = goal.height, zl = goal.zL, zr = goal.zR, x = goal.mouthX, tube = goal.tube;
    if (Math.abs(ball.pos.x - x) > ball.radius + tube + 1.0 || ball.pos.y - f > h + 1.0) return;
    for (const [ax, ay, az, bx, by, bz] of [[x, f, zl, x, f + h, zl], [x, f, zr, x, f + h, zr], [x, f + h, zl, x, f + h, zr]]) {
      const hit = sphereCapsule(ball, ax, ay, az, bx, by, bz, tube); if (!hit) continue;
      ball.pos.x += hit.nx * hit.depth; ball.pos.y += hit.ny * hit.depth; ball.pos.z += hit.nz * hit.depth;
      const vn = ball.vel.x * hit.nx + ball.vel.y * hit.ny + ball.vel.z * hit.nz;
      if (vn < 0) {
        const imp = -vn; ball.vel.x -= (1 + .68) * vn * hit.nx; ball.vel.y -= (1 + .68) * vn * hit.ny; ball.vel.z -= (1 + .68) * vn * hit.nz;
        if (imp > .8) sfx('post', ball.pos, clamp(imp * .16, .28, 1.3));
        if (ball.shot) ball.shot.hitFrame = true;
      }
    }
  }
  function collideGoalNets(ball, goal, dt) {
    const r = ball.radius, p = ball.pos, v = ball.vel, f = goal.floor, top = f + goal.height, dir = goal.dir, back = goal.backX, mouth = goal.mouthX, tube = goal.tube;
    const between = dir < 0 ? (p.x < mouth + r && p.x > back - r - .15) : (p.x > mouth - r && p.x < back + r + .15);
    if (!between) return;
    // Back net, soft and absorbent: the ball sags it visibly before dropping.
    if (dir < 0) {
      if (p.x - r < back && p.x > back - .4) { const imp = Math.max(0, -v.x); p.x = back + r; if (v.x < 0) v.x = -v.x * .16; v.y *= .62; v.z *= .62; if (imp > .8) { kickGoalNet(goal, imp, v); sfx('net', p, clamp(imp * .15, .2, 1.2)); } }
    } else {
      if (p.x + r > back && p.x < back + .4) { const imp = Math.max(0, v.x); p.x = back - r; if (v.x > 0) v.x = -v.x * .16; v.y *= .62; v.z *= .62; if (imp > .8) { kickGoalNet(goal, imp, v); sfx('net', p, clamp(imp * .15, .2, 1.2)); } }
    }
    // Side nets keep the ball from passing through the posts, with damped restitution.
    if (p.z - r < goal.zL + tube && p.z > goal.zL - .25 && p.y < top && p.y > f) { p.z = goal.zL + tube + r; if (v.z < 0) v.z = -v.z * .18; v.x *= .68; v.y *= .72; kickGoalNet(goal, Math.abs(v.z) * .35 + 1, v); }
    if (p.z + r > goal.zR - tube && p.z < goal.zR + .25 && p.y < top && p.y > f) { p.z = goal.zR - tube - r; if (v.z > 0) v.z = -v.z * .18; v.x *= .68; v.y *= .72; kickGoalNet(goal, Math.abs(v.z) * .35 + 1, v); }
    // Roof net.
    if (p.y + r > top - .02 && p.y - r < top + .35 && p.z > goal.zL && p.z < goal.zR) { const imp = Math.max(0, v.y); p.y = top - .02 - r; if (v.y > 0) v.y = -v.y * .16; v.x *= .72; v.z *= .72; kickGoalNet(goal, imp * .4, v); }
  }
  function predictKeeperShot(goal, origin, vel) {
    const k = goal.keeper; if (!k) return;
    const dx = goal.mouthX - origin.x, vx = vel.x;
    if (Math.abs(vx) < .5 || dx * vx <= 0) { k.active = false; return; }
    const t = dx / vx; if (t < .08 || t > 2.4) { k.active = false; return; }
    const y = origin.y + vel.y * t - .5 * 9.81 * t * t, z = origin.z + vel.z * t;
    if (z < goal.zL - .5 || z > goal.zR + .5 || y < goal.floor - .2 || y > goal.floor + goal.height + 1.0) { k.active = false; return; }
    const diff = KEEPER_DIFF[save.soccer.settings.difficulty];
    k.predZ = z; k.predH = y - goal.floor; k.predAt = clock + t; k.reactAt = clock + diff.react; k.active = true; k.armTarget = 0;
  }
  function updateKeeper(goal, dt) {
    const k = goal.keeper; if (!k) return;
    const on = save.soccer.settings.keeper; if (k.root.visible !== on) { k.root.visible = on; if (on) k.wz = goal.wz; }
    if (!on) return;
    const diff = KEEPER_DIFF[save.soccer.settings.difficulty];
    if (k.active) {
      // A shot that has been resolved (goal / save / miss) no longer pulls the goalkeeper around.
      if (clock > k.predAt + .5) k.active = false;
      if (soccer.controlledId && clock > k.predAt) k.active = false;
    }
    if (k.active && clock >= k.reactAt) {
      k.targetWz = clamp(k.predZ, goal.wz - (goal.halfW - .36), goal.wz + (goal.halfW - .36));
      k.armTarget = clamp((k.predH - .95) / .95, 0, 1);
      const d = diff.speed * dt, delta = k.targetWz - k.wz; k.wz += clamp(delta, -d, d); k.vz = lerp(k.vz, delta / Math.max(dt, 1e-4), .3);
    } else {
      k.targetWz = goal.wz; k.armTarget = 0;
      const delta = goal.wz - k.wz, d = 1.4 * dt; k.wz += clamp(delta, -d, d); k.vz = lerp(k.vz, delta / Math.max(dt, 1e-4) * .35, .25);
    }
    k.armLift = lerp(k.armLift, k.armTarget, clamp(dt * 9, 0, 1));
    k.root.position.set(goal.mouthX - goal.dir * .58, goal.floor, k.wz);
    k.root.rotation.x = clamp((k.targetWz - k.wz) * .36 + k.vz * .055, -.62, .62);
    for (const a of k.arms) a.pivot.rotation.z = a.s * (.58 + k.armLift * 1.95);
    if (k.saveCooldown > 0) k.saveCooldown -= dt;
  }
  function collideKeeper(ball, dt) {
    if (!save.soccer.settings.keeper) return;
    for (const g of goals) {
      const k = g.keeper; if (!k || !k.root.visible || k.saveCooldown > 0) continue;
      if (Math.abs(ball.pos.x - (g.mouthX - g.dir * .58)) > 1.2 || Math.abs(ball.pos.z - k.wz) > 2.2) continue;
      let hit = sphereCapsule(ball, k.root.position.x, g.floor + .34, k.wz, k.root.position.x, g.floor + 1.56, k.wz, .29);
      const armY = g.floor + 1.36 + k.armLift * .5, span = KEEPER_DIFF[save.soccer.settings.difficulty].span;
      const hitArm = sphereCapsule(ball, k.root.position.x, armY, k.wz - span, k.root.position.x, armY, k.wz + span, .115);
      const useArm = hitArm && !hit; if (!hit && !hitArm) continue; const h = hit || hitArm;
      ball.pos.x += h.nx * h.depth; ball.pos.y += h.ny * h.depth; ball.pos.z += h.nz * h.depth;
      const vn = ball.vel.x * h.nx + ball.vel.y * h.ny + ball.vel.z * h.nz;
      if (vn < 0) {
        const imp = -vn; ball.vel.x -= (1 + .42) * vn * h.nx; ball.vel.y -= (1 + .42) * vn * h.ny; ball.vel.z -= (1 + .42) * vn * h.nz;
        // A goalkeeper pushes/parries the ball back toward the field side, never vacuums it into the hands.
        ball.vel.x += -g.dir * 2.4; ball.vel.y = Math.max(ball.vel.y, 1.4 + k.armLift * .8); ball.vel.z += (ball.pos.z - k.wz) * 1.2 - k.vz * .35;
        k.wz += clamp((ball.pos.z - k.wz) * .15, -.15, .15);
        sfx('save', ball.pos, clamp(imp * .18 + .35, .35, 1.2));
        k.saveCooldown = .55; k.active = false;
        if (ball.shot && !ball.shot.result) resolveSoccerShot(ball, 'saved', g, { cell: null, savedBy: g.id });
      }
    }
  }

  /* ————————————————— 球体物理步进 ————————————————— */
  function currentForward(p) { return new THREE.Vector3(Math.sin(p.heading), 0, -Math.cos(p.heading)); }
  function currentRight(p) { return new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading)); }

  function applyDribbleControl(ball, dt, p) {
    if (ball.id !== soccer.controlledId) return;
    const f = currentForward(p), right = currentRight(p);
    const ahead = p.sprinting ? .82 : .58, side = .12;
    const tx = p.px + f.x * ahead + right.x * side, tz = -p.py + f.z * ahead + right.z * side;
    const ex = tx - ball.pos.x, ez = tz - ball.pos.z, dist = Math.hypot(ex, ez);
    const floor = floorAtWorld(ball.pos.x, ball.pos.z);
    if (dist > 3.6 || ball.pos.y - ball.radius > floor + .5) { releaseSoccerControl(false); return; }
    const grounded = ball.pos.y - ball.radius < floor + .11;
    if (grounded) {
      const kp = 8.5;
      const wantX = playerVel.x * 1.04 + clamp(ex * kp, -3.2, 3.2), wantZ = playerVel.z * 1.04 + clamp(ez * kp, -3.2, 3.2);
      const blend = clamp(dt * (p.sprinting ? 19 : 16), 0, 1);
      ball.vel.x = lerp(ball.vel.x, wantX, blend); ball.vel.z = lerp(ball.vel.z, wantZ, blend);
      // A controlled ball is never teleported: it is nudged by foot contact forces and keeps rolling.
      const hs = Math.hypot(ball.vel.x, ball.vel.z);
      if (hs > .75) {
        ball.rollAcc += hs * dt;
        if (ball.rollAcc > (p.sprinting ? .82 : 1.04)) { ball.rollAcc = 0; if (clock - soccer.lastKickAt > .075) { soccer.lastKickAt = clock; sfx('pass', ball.pos, p.sprinting ? .36 : .25); ball.totalKicks++; } }
      }
      // Foot touches: gently align the ball's centre with the leading foot rather than suspending it in air.
      if (dist < .12 && hs < .25) { ball.vel.x *= .2; ball.vel.z *= .2; }
    }
  }

  function integrateBall(ball, dt) {
    const kind = ball.kind, r = ball.radius;
    if (kind === 'soccer' && ball.id === soccer.controlledId) applyDribbleControl(ball, dt, getPlayer());
    ball.prevPos.copy(ball.pos);
    if (ball.state === 'held' || ball.state === 'recovering') return;
    const g = kind === 'basketball' ? BB_G : FB_G;
    integrateFlight(ball.pos,ball.vel,ball.angVel,kind,dt);
    // integrate rotation using the current angular velocity
    const ang = ball.angVel.length();
    if (ang > 1e-4) { _o1.copy(ball.angVel).multiplyScalar(1 / ang); ball.mesh.rotateOnWorldAxis(_o1, ang * dt); }

    /* ——— ground: terrace height, friction, bounce, rolling resistance ——— */
    const floor = floorAtWorld(ball.pos.x, ball.pos.z);
    const wasGrounded = ball.grounded;
    ball.grounded = false;
    if (ball.pos.y - r < floor + .00001) {
      const imp = ball.vel.y < 0 ? -ball.vel.y : 0;
      ball.pos.y = floor + r; ball.grounded = true;
      const rest = kind === 'basketball' ? .765 : .57;
      if (imp > 1.12) {
        ball.vel.y = imp * rest;
        const hd = kind === 'basketball' ? .885 : .80; ball.vel.x *= hd; ball.vel.z *= hd;
        if (clock >= ball.bounceCool) {
          ball.bounceCool = clock + .055;
          sfx(kind === 'basketball' ? 'bounce' : 'fbbounce', ball.pos, clamp(imp * .18, .22, kind === 'basketball' ? 1.15 : .9));
        }
        if (kind === 'basketball' && !wasGrounded && ball.shot && !ball.shot.result) resolveBasketShot(ball, 'miss', { floor: true });
      } else ball.vel.y = 0;
      const hs0 = Math.hypot(ball.vel.x, ball.vel.z);
      if (hs0 > 1e-5) {
        // rolling resistance: basketball rolls farther and livelier than a grass football
        const dec = (kind === 'basketball' ? .19 : .43) * dt;
        const sc = Math.max(0, hs0 - dec) / hs0; ball.vel.x *= sc; ball.vel.z *= sc;
        if (kind === 'basketball' && hs0 < .028 && Math.abs(ball.vel.y) < .06) { ball.vel.x = 0; ball.vel.z = 0; }
        if (kind === 'soccer' && hs0 < .025 && Math.abs(ball.vel.y) < .1 && ball.id !== soccer.controlledId) { ball.vel.x = 0; ball.vel.z = 0; }
      }
      const hs = Math.hypot(ball.vel.x, ball.vel.z);
      // rolling without slipping: ω = (v × up)/r; blend smoothly so spin stores/release energy naturally.
      const twx = -ball.vel.z / r, twz = ball.vel.x / r, bl = clamp(dt * 18, 0, 1);
      ball.angVel.x = lerp(ball.angVel.x, twx, bl); ball.angVel.z = lerp(ball.angVel.z, twz, bl); ball.angVel.y *= Math.max(0, 1 - dt * 4.5);
      if (hs < .03) { ball.angVel.x *= .7; ball.angVel.z *= .7; }
    } else {
      // in flight: spin slowly decays; the rotation is rendered every frame
      ball.angVel.multiplyScalar(Math.max(0, 1 - .045 * dt));
    }
  }

  function collideBallsPairwise() {
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (a.state === 'held' || a.state === 'recovering') continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]; if (b.state === 'held' || b.state === 'recovering' || b.zoneId!==a.zoneId) continue;
        const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, dz = b.pos.z - a.pos.z, sum = a.radius + b.radius;
        const d2 = dx * dx + dy * dy + dz * dz; if (d2 >= sum * sum || d2 < 1e-12) continue;
        if(a.state==='ready')a.state='free';
        if(b.state==='ready')b.state='free';
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, pen = sum - d;
        a.pos.x -= nx * pen * .5; a.pos.y -= ny * pen * .5; a.pos.z -= nz * pen * .5;
        b.pos.x += nx * pen * .5; b.pos.y += ny * pen * .5; b.pos.z += nz * pen * .5;
        const rvx = b.vel.x - a.vel.x, rvy = b.vel.y - a.vel.y, rvz = b.vel.z - a.vel.z, vn = rvx * nx + rvy * ny + rvz * nz;
        if (vn < 0) {
          const e = .55, jj = -(1 + e) * vn * .5;
          a.vel.x -= nx * jj; a.vel.y -= ny * jj; a.vel.z -= nz * jj; b.vel.x += nx * jj; b.vel.y += ny * jj; b.vel.z += nz * jj;
          if (-vn > .8) { a.angVel.x += nz * jj * .5; a.angVel.z -= nx * jj * .5; b.angVel.x -= nz * jj * .5; b.angVel.z += nx * jj * .5; }
        }
      }
    }
  }

  function detectBasketScore(ball) {
    if (ball.kind !== 'basketball' || !ball.shot || ball.shot.result) return;
    const prev = ball.prevPos, pos = ball.pos;
    if (ball.vel.y > -.08) return;
    for (const h of hoops) {
      const c = h.center; if (Math.abs(pos.x - c.x) > .8 || Math.abs(pos.z - c.z) > .8) continue;
      if (prev.y > c.y + .004 && pos.y <= c.y + .004) {
        const t = clamp((prev.y - c.y) / Math.max(1e-6, prev.y - pos.y), 0, 1);
        const x = lerp(prev.x, pos.x, t), z = lerp(prev.z, pos.z, t), dh = Math.hypot(x - c.x, z - c.z);
        if (dh <= h.radius - h.tube - ball.radius * .5) { registerBasketMade(ball, h); return; }
      }
    }
  }

  function gridCellForCrossing(goal, y, z) {
    const r = ballRadiusForGoalGrid;
    const lat = (z - goal.wz) * goal.dir; // + is shooter's right
    const col = clamp(Math.floor((lat + goal.halfW) / (goal.halfW * 2) * 3), 0, 2);
    const rowBottom = clamp(Math.floor((y - goal.floor) / goal.height * 3), 0, 2);
    const row = 2 - rowBottom; // row 0 = top row of the visible 3×3 panel
    return row * 3 + col;
  }
  const ballRadiusForGoalGrid = FB_R;

  function detectSoccerGoal(ball) {
    if (ball.kind !== 'soccer' || clock - ball.lastGoalClock < 1.25) return;
    const prev = ball.prevPos, pos = ball.pos, r = ball.radius;
    for (const goal of goals) {
      const crossX = goal.mouthX + goal.dir * r;
      const a = prev.x - crossX, b = pos.x - crossX;
      if (!((a > 0 && b <= 0) || (a < 0 && b >= 0))) continue;
      if (goal.dir * ball.vel.x <= .25) continue;
      const t = a / (a - b || 1e-6); const y = lerp(prev.y, pos.y, t), z = lerp(prev.z, pos.z, t);
      if (z <= goal.zL + r || z >= goal.zR - r) continue;
      if (y <= goal.floor + .02 || y >= goal.floor + goal.height - r) continue;
      ball.lastGoalClock = clock;
      const cell = gridCellForCrossing(goal, y, z);
      kickGoalNet(goal, Math.max(2.4, Math.abs(ball.vel.x) * .82 + Math.abs(ball.vel.y) * .28), ball.vel);
      goal.keeper.active = false;
      if (ball.shot && !ball.shot.result) {
        ball.shot.crossCell = cell; ball.shot.crossY = y; ball.shot.crossZ = z;
        resolveSoccerShot(ball, 'goal', goal, { cell, y, z });
      } else {
        // Dribbling the ball over the line is a real goal physically, but not a counted shot.
        sfx('net', pos, .8); sfx('swish', pos, .66);
        showCallout('球进啦！', 'small');
      }
      return;
    }
  }

  function stepBalls(dt) {
    for (const g of goals) updateKeeper(g, dt);
    for (const ball of balls) {
      if (ball.state === 'held' || ball.state === 'recovering') continue;
      if(ball.state==='ready' && ball.grounded && !ball.vel.lengthSq() && !ball.angVel.lengthSq() && !ball.outTime)continue;
      integrateBall(ball, dt);
      collideStatic(ball);
      if (ball.kind === 'basketball') collideHoops(ball);
      else {
        for (const g of goals) collideGoalFrame(ball,g);
        collideKeeper(ball,dt);
      }
    }
    collideBallsPairwise();
    for (const ball of balls) {
      if (ball.state === 'held' || ball.state === 'recovering') continue;
      if (ball.kind === 'basketball') detectBasketScore(ball);
      else {
        for (const g of goals) collideGoalNets(ball, g, dt);
        detectSoccerGoal(ball);
      }
      if(ball.kind==='basketball'&&ball.shot?.result&&ball.shot.mode!=='free'&&ball.shot.mode===bball.mode&&clock-ball.shot.resolvedAt>.58 && !bball.session.roundOver && !basketTimeUp()){
        scheduleBallReturn(ball,.23,'autoControl');continue;
      }
      const hs = Math.hypot(ball.vel.x, ball.vel.z);
      if (ball.grounded && hs < .13 && Math.abs(ball.vel.y) < .12) ball.restTime += dt; else ball.restTime = 0;
      // Shot attempts resolve after a fair flight/roll window; stale spin shots can't stay "pending" forever.
      if (ball.shot && !ball.shot.result) {
        const age = clock - ball.shot.startClock;
        if (ball.kind === 'soccer') {
          const missAfter = (ball.shot.mode === 'penalty' || ball.shot.mode === 'grid') ? 3.4 : (ball.shot.mode === 'timed' ? 4.6 : 9);
          if ((ball.restTime > 1.25 && hs < .13) || age > missAfter) resolveSoccerShot(ball, 'miss', null, { timeout: age > missAfter });
          // Dribbling after a rebound ends the rebound attempt cleanly.
          if (ball.id === soccer.controlledId) resolveSoccerShot(ball, 'miss', null, {});
        } else if (age > 8) resolveBasketShot(ball, 'miss', { timeout: true });
      } else if (ball.kind === 'soccer' && ball.shot && ball.shot.result && ball.restTime > 1.5 && ball.state === 'free' && ball.id !== soccer.controlledId) {
        // rolled to rest after an attempt: keep it on the lawn, ready for a new pickup
        ball.state = 'ready';
      } else if (ball.kind === 'basketball' && ball.shot && ball.shot.result && ball.restTime > .75 && ball.state === 'free') {
        // came to rest after a real bounce/roll: stays right there on the court for the player to run and collect
        ball.state = 'ready';
      }
      if (ball.state !== 'held' && ball.state !== 'recovering') {
        if (!inRecover(ball) || ball.pos.y < floorAtWorld(ball.pos.x, ball.pos.z) - 3 || !Number.isFinite(ball.pos.x + ball.pos.y + ball.pos.z)) {
          ball.outTime += dt;
          if (ball.outTime > .16) recoverBall(ball, 'out');
        } else ball.outTime = 0;
      }
    }
    // net animations
    for (const h of hoops) updateBasketNet(h.net, dt);
    for (const g of goals) updateGoalNet(g, dt);
  }

  /* ————————————————— 进球 / 投失 / 回合结算 ————————————————— */
  function showCallout(text, cls = '', dur = 1500) {
    ui.callout.textContent = text; ui.callout.className = 'sport-callout show' + (cls ? ' ' + cls : '');
    calloutUntil = performance.now() + dur; clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => { ui.callout.classList.remove('show'); }, dur);
  }
  function fmtPct(a, b) { return b > 0 ? Math.round(a / b * 100) + '%' : '0%'; }
  function showBanner(kicker, title, sub, gold = false, dur = 3600, priority = 2) { if (ctx.showBanner) ctx.showBanner(kicker, title, sub, gold, dur, priority); }
  function toast(text, dur = 1900) { if (ctx.toast) ctx.toast(text, dur); }

  function basketPendingCount() { let n = 0; for (const b of balls) if (b.kind === 'basketball' && b.shot && !b.shot.result && b.shot.counted) n++; return n; }
  function registerBasketMade(ball, hoop) {
    const sh = ball.shot; if (!sh || sh.result) return;
    sh.result = 'made'; sh.hoopId = hoop.id; sh.resolvedAt = clock;
    const mode = sh.mode, ses = bball.session;
    const releasePoint=sh.feetPoint || sh.origin;
    let actualThree = Math.hypot(releasePoint.x - hoop.center.x, releasePoint.z - hoop.center.z) >= 6.75;
    if (mode === 'three' && !actualThree) sh.counted = false;
    const pts = actualThree ? 3 : 2, swish = !sh.touchedRim && !sh.touchedBoard, bank = sh.touchedBoard && !swish;
    sh.style = swish ? 'swish' : bank ? 'bank' : 'rim';
    if (sh.counted) {
      ses.goals++; ses.score += pts; ses.streak++; ses.bestStreak = Math.max(ses.bestStreak, ses.streak); ses.lastPoints = pts;
      const tot = save.basketball.totals; tot.goals++; tot.score += pts; tot.bestStreak = Math.max(tot.bestStreak || 0, ses.streak);
      const best = save.basketball.best[mode]; if (best) { best.score = Math.max(best.score, ses.score); best.goals = Math.max(best.goals, ses.goals); if (mode === 'streak') best.bestStreak = Math.max(best.bestStreak || 0, ses.bestStreak); }
      showCallout((swish ? '空心入网' : bank ? '打板命中' : '稳稳命中') + '  +' + pts + (actualThree ? '  三分！' : ''), '', 1600);
    } else {
      showCallout(mode === 'three' ? '踩线球 · 本次不计分' : '进球有效', 'small', 1400);
    }
    ball.lastScoredAt = clock;
    sfx(swish ? 'swish' : 'net', hoop.center, swish ? 1.25 : .9);
    kickBasketNet(hoop, Math.abs(ball.vel.y) * 1.3 + 2.2, ball.vel);
    if (ball.vel.y < -2.4) ball.vel.y *= .7; // visible net drag after the make
    // Real-world rebound: the ball stays in play. A made shot drops through the net, bounces and rolls;
    // retrieving it is part of the game. (Only a ball that actually leaves the court is recycled.)
    ball.state = 'free';
    uiDirty = true; persist(); updateUI();
  }

  function resolveBasketShot(ball, result, opts = {}) {
    const sh = ball.shot; if (!sh || sh.result) return;
    sh.result = result; sh.resolvedAt = clock;
    const ses = bball.session, mode = sh.mode;
    if (sh.counted && result !== 'made') {
      ses.streak = 0;
      if (opts.rimOut || sh.touchedRim) showCallout('弹框而出', 'small', 1050);
      else if (sh.touchedBoard) showCallout(opts.timeout ? '未命中' : '打板未中', 'small', 1050);
      else if (mode !== 'free') showCallout('偏出', 'small', 900);
    }
    // Same for a miss: it hits the floor and remains a real, pickable ball on the court.
    ball.state = 'free';
    uiDirty = true; persist(); updateUI();
  }

  function finishBasketRound() {
    const ses = bball.session, mode = bball.mode;
    if (ses.roundOver) return; ses.roundOver = true;
    cancelCharge();
    if (heldBallId) releaseHeldBasketball(true);
    const best = save.basketball.best[mode] || {};
    sfx('whistle', null, .9);
    if (mode === 'streak') showBanner('连续命中挑战 · 已结束', '最高连中 ' + ses.bestStreak + ' 球', '本次命中 ' + ses.goals + ' 球 · 得分 ' + ses.score + ' 分', true, 4200, 2);
    else showBanner('挑战结束 · ' + BB_MODE_NAMES[mode], '命中 ' + ses.goals + ' 球 · ' + ses.score + ' 分', '投篮 ' + ses.shots + ' 次 · 命中率 ' + fmtPct(ses.goals, ses.shots) + ' · 个人最佳 ' + (mode === 'streak' ? (best.bestStreak || 0) + ' 连中' : (best.score || 0) + ' 分'), true, 4400, 2);
    persist(true); uiDirty = true; updateUI();
  }
  function checkBasketTimer() {
    const ses = bball.session, mode = bball.mode;
    if ((mode === 'timed' || mode === 'three') && ses.started && !ses.roundOver && clock >= ses.endsAt) {
      if (basketPendingCount() === 0) { cancelCharge(); finishBasketRound(); }
    }
  }

  function finishSoccerRound() {
    const ses = soccer.session, mode = soccer.mode;
    if (ses.roundOver) return; ses.roundOver = true;
    cancelCharge(); releaseSoccerControl(false);
    sfx('whistle', null, .95);
    let title, sub;
    if (mode === 'penalty') { title = '点球 ' + ses.score + ' / ' + ses.roundsTotal; sub = '命中率 ' + fmtPct(ses.goals, ses.shots) + ' · 个人最佳 ' + save.soccer.best.penalty.score + ' 球'; }
    else if (mode === 'grid') { title = '九宫格 ' + ses.score + ' 分'; sub = '九次射门 · 精准命中 ' + ses.gridHits + ' 格 · 个人最佳 ' + save.soccer.best.grid.score + ' 分'; }
    else { title = '限时射门 · ' + ses.score + ' 球'; sub = '60 秒内射门 ' + ses.shots + ' 次 · 个人最佳 ' + save.soccer.best.timed.score + ' 球'; }
    showBanner('挑战结束 · ' + FB_MODE_NAMES[mode], title, sub, true, 4400, 2);
    persist(true); uiDirty = true; updateUI();
  }
  function soccerPendingCount() { let n = 0; for (const b of balls) if (b.kind === 'soccer' && b.shot && !b.shot.result) n++; return n; }
  function checkSoccerTimer() {
    const ses = soccer.session;
    if (soccer.mode === 'timed' && ses.started && !ses.roundOver && clock >= ses.endsAt) {
      if (soccerPendingCount() === 0) finishSoccerRound();
    }
  }
  function updateSoccerBest(mode) {
    const ses = soccer.session, best = save.soccer.best[mode]; if (!best) return;
    best.score = Math.max(best.score, ses.score); best.goals = Math.max(best.goals, ses.goals);
  }
  function resolveSoccerShot(ball, outcome, goal, meta = {}) {
    const sh = ball.shot; if (!sh || sh.result) return;
    sh.result = outcome; sh.resolvedAt = clock; if (goal) sh.actualGoalId = goal.id;
    const ses = soccer.session, mode = sh.mode;
    let targetCell = null;
    if(goal&&mode!=='free'&&goal.id!==sh.targetGoalId&&outcome==='goal'){sh.result=outcome='off-target';}
    if (mode === 'grid' && ses.gridSeq.length) targetCell = ses.gridSeq[clamp(ses.gridTaken - 1, 0, ses.gridSeq.length - 1)];
    if (outcome === 'goal') {
      ses.goals++; save.soccer.totals.goals++;
      let points = 1;
      if (mode === 'grid') {
        const hit = meta.cell === targetCell; points = hit ? 10 : 0; ses.score += points; if (hit) ses.gridHits++;
        ses.gridResults.push({ target: targetCell, cell: meta.cell ?? null, hit, outcome: 'goal' });
        save.soccer.totals.score += points;
        if (hit) { showCallout('精准命中 ' + GRID_NAMES[targetCell] + '  +10', '', 1800); sfx('swish', ball.pos, 1.2); }
        else showCallout('进了 ' + (meta.cell != null ? GRID_NAMES[meta.cell] : '其他格') + ' · 目标 ' + GRID_NAMES[targetCell], 'small', 1500);
      } else {
        ses.score += points; save.soccer.totals.score += points;
        if (mode === 'penalty' || mode === 'timed') showCallout('球进啦！  +1', '', 1600); else showCallout('漂亮的进球！', '', 1500);
      }
      if (sh.origin) { const dist = Math.hypot(sh.origin.x - ball.pos.x, sh.origin.z - ball.pos.z); sh.distance = +dist.toFixed(2); }
    } else {
      if (mode === 'grid') ses.gridResults.push({ target: targetCell, cell: meta.cell ?? null, hit: false, outcome });
      if (outcome === 'saved') showCallout('被守门员扑出！', 'small', 1350);
      else if (sh.hitFrame) showCallout('击中门框', 'small', 1150);
      else if (mode !== 'free') showCallout(outcome === 'out' ? '偏出球门' : '未命中', 'small', 1000);
    }
    ses.lastResult = outcome;
    if (mode === 'penalty' || mode === 'grid') {
      if (ses.roundTaken >= ses.roundsTotal && !ses.roundOver) {
        updateSoccerBest(mode); finishSoccerRound();
        scheduleBallReturn(ball, 1.9, 'home'); updateUI(); persist(); return;
      }
    }
    updateSoccerBest(mode);
    ball.state = 'free';
    if (mode !== 'free' && !ses.roundOver) {
      if (mode === 'timed' && ses.started && clock >= ses.endsAt) {
        if (soccerPendingCount() === 0) { finishSoccerRound(); scheduleBallReturn(ball, 1.55, 'home'); updateUI(); persist(); return; }
      }
      // Challenge formats re-serve the ball; in free play the struck ball stays out there to be chased.
      scheduleBallReturn(ball, outcome === 'goal' ? 1.15 : .95, 'autoControl');
    }
    uiDirty = true; persist(); updateUI();
  }

  /* ————————————————— 回收 / 自动回球 ————————————————— */
  function scheduleBallReturn(ball, delay, action) {
    if (ball.id === heldBallId) return;
    if (ball.id === soccer.controlledId) releaseSoccerControl(false);
    ball.state = 'recovering'; ball.returnAt = clock + delay; ball.returnAction = action;
    ball.mesh.visible = false; ball.shadow.visible = false; ball.outTime = 0;
  }
  function frontSpotForBall(ball, ahead = .82, side = .16) {
    const p = getPlayer(), f = currentForward(p), rt = currentRight(p), zone = ballZone(ball);
    let gx = p.px + f.x * ahead + rt.x * side, gy = p.py - f.z * ahead - rt.z * side;
    const rec = zone.recover, d = ball.radius + .06;
    if (gx < rec.x0 + d || gx > rec.x1 - d || gy < rec.y0 + d || gy > rec.y1 - d) { gx = ball.home.x; gy = -ball.home.z; }
    return [gx, gy];
  }
  function finishBallReturn(ball) {
    const action = ball.returnAction; ball.returnAction = null;
    if (action==='autoControl' && ball.kind==='basketball' && bball.mode!=='free' && !bball.session.roundOver && !basketTimeUp() && !heldBallId && !soccer.controlledId && insideZoneId===ball.zoneId){
      resetBallHome(ball);giveHeld(ball,true);
    }else if (action === 'autoControl' && !heldBallId && !soccer.controlledId && insideZoneId==='field' && ball.kind === 'soccer' && soccer.mode !== 'free' && !soccer.session.roundOver) {
      if (soccer.mode === 'timed' && soccer.session.started && clock >= soccer.session.endsAt) { resetBallHome(ball); checkSoccerTimer(); return; }
      const [gx, gy] = frontSpotForBall(ball, .74, .1); resetBallHome(ball, gx, gy); giveSoccerControl(ball, true);
    } else resetBallHome(ball);
    uiDirty = true;
  }
  function recoverBall(ball, reason) {
    if (ball.state === 'recovering' || ball.state === 'held') return;
    if (ball.shot && !ball.shot.result) {
      if (ball.kind === 'basketball') resolveBasketShot(ball, 'miss', { out: true });
      else resolveSoccerShot(ball, 'out', null, { out: true });
    }
    if (ball.state === 'recovering') return;
    if (ball.kind === 'soccer' && ball.id === soccer.controlledId) releaseSoccerControl(false);
    scheduleBallReturn(ball, .52, ball.kind==='basketball'&&bball.mode!=='free'&&ball.shot?'autoControl':'home');
  }
  function releaseSoccerControl(showToast = true) {
    if (!soccer.controlledId) return;
    const ball = ballMap.get(soccer.controlledId); soccer.controlledId = null; soccer.controlCooldown = clock + .35;
    if (ball && ball.shot && !ball.shot.result) resolveSoccerShot(ball, 'miss', null, { released: true });
    if (!heldBallId && !soccer.controlledId) document.body.classList.remove('sports-held','sports-soccer-held');
    uiDirty = true; if (showToast) toast('已放下足球 · 校园漫步继续');
  }
  function releaseHeldBasketball(forceDrop = true, velocity = null) {
    if (!heldBallId) return null;
    const ball = ballMap.get(heldBallId); heldBallId = null; if (charge.active) cancelCharge();
    hideHeldVisuals(); document.body.classList.remove('sports-basket-held');
    if (!soccer.controlledId) document.body.classList.remove('sports-held');
    if (ball) {
      ball.state = 'free'; ball.shot = null; ball.mesh.visible = true; ball.shadow.visible = true;
      if (velocity) ball.vel.copy(velocity); else {
        const p = getPlayer(), f = currentForward(p), rt = currentRight(p);
        const floor = floorAtWorld(p.px + f.x * .58, -p.py + f.z * .58);
        ball.pos.set(p.px + f.x * .58 + rt.x * .18, Math.max(floor + ball.radius + .02, p.feet + p.jumpY + 1.02), -p.py + f.z * .58 + rt.z * .18);
        ball.prevPos.copy(ball.pos); ball.vel.set(f.x * .22, -.1, f.z * .22); ball.angVel.set(1.2, .5, -1.2); ball.grounded = false;
      }
      ball.mesh.position.copy(ball.pos); ball.shadow.visible = true;
    }
    uiDirty = true; return ball;
  }
  function giveHeld(ball, silent = false) {
    if (!ball || ball.kind !== 'basketball') return;
    if (heldBallId && heldBallId !== ball.id) releaseHeldBasketball(true);
    if (soccer.controlledId) releaseSoccerControl(false);
    cancelCharge(); heldBallId = ball.id; ball.state = 'held'; ball.vel.set(0, 0, 0); ball.angVel.set(0, 0, 0); ball.shot = null;
    ball.mesh.visible = false; ball.shadow.visible = false; heldAnim.initialized = false; heldAnim.phase = .42; heldAnim.prevHf = 1;
    showHeldVisuals(); document.body.classList.add('sports-held', 'sports-basket-held'); document.body.classList.remove('sports-soccer-held');
    if (IS_TOUCH) uiCollapsed = true; // on phones the mode sheet gets out of the way of the shoot controls
    if (ctx.initAudio) { try { ctx.initAudio(); } catch (_) {} }
    if (!silent) toast(IS_TOUCH?'拖动视角瞄准，长按投篮，力度到白线时松开':'已持球 · 左键蓄力，到白线时松开 · Q 放下');
    uiDirty = true; updateUI();
  }
  function giveSoccerControl(ball, silent = false) {
    if (!ball || ball.kind !== 'soccer') return;
    if (heldBallId) releaseHeldBasketball(true);
    if (soccer.controlledId && soccer.controlledId !== ball.id) releaseSoccerControl(false);
    cancelCharge(); soccer.controlledId = ball.id; ball.state = 'free'; ball.shot = null;
    document.body.classList.add('sports-held', 'sports-soccer-held'); document.body.classList.remove('sports-basket-held');
    if (IS_TOUCH) uiCollapsed = true;
    if (ctx.initAudio) { try { ctx.initAudio(); } catch (_) {} }
    if (!silent) toast(IS_TOUCH?'摇杆带球，长按射门，力度到白线时松开':'已控球 · WASD 带球，左键蓄力射门，右键短传');
    uiDirty = true; updateUI();
  }

  /* ————————————————— 投篮 / 射门参数与弹道预览 ————————————————— */
  const BB_MIN_SPEED = 5.2, BB_MAX_SPEED = 11.7, FB_MIN_SPEED = 5.5, FB_MAX_SPEED = 25.0, CHARGE_MS = 1150;
  function chooseHoop(p) {
    const fx = Math.sin(p.heading), fy = Math.cos(p.heading); let best = null, bc = 1e18;
    const zone = ballMap.get(heldBallId)?.zoneId || zoneAt(p.px,p.py)?.id;
    for (const h of hoops) {
      if(zone && zone!=="field" && h.zoneId!==zone)continue;
      const dx = h.center.x - p.px, dy = -h.center.z - p.py, dist = Math.hypot(dx, dy) || .001, dot = (dx * fx + dy * fy) / dist;
      // Favour nearby rings strongly; turning straight toward another ring easily overrides the distance term.
      // (A pure angle cost can select a ring 70 m away through several buildings when facing a blank wall.)
      const cost = (dot<0 ? 75 : 0) + dist * (1 + 4 * (1 - dot));
      if (cost < bc) { bc = cost; best = h; }
    }
    return best;
  }
  function chooseGoal(p) {
    const fx = Math.sin(p.heading), fy = Math.cos(p.heading); let best = null, bc = 1e18;
    for (const g of goals) {
      const dx = g.mouthX - p.px, dy = 30 - p.py, dist = Math.hypot(dx, dy) || .001, dot = (dx * fx + dy * fy) / dist;
      const cost = (dot<0 ? 65 : 0) + dist * (1 + 2.3 * (1 - dot));
      if (cost < bc) { bc = cost; best = g; }
    }
    return best;
  }
  function basketballShotParams(p, power, target) {
    // Rainbow arc: pitch .28 rad (the exploration default) gives a realistic 60° shot. The steep arc
    // gives a forgiving make window from close range as well as enough range from behind the 3-point line.
    const loft = clamp(p.pitch * RAD + 44, 26, 80) * DEG;
    const speed = lerp(BB_MIN_SPEED, BB_MAX_SPEED, clamp(power, 0, 1));
    const sh = Math.sin(p.heading), ch = Math.cos(p.heading), cl = Math.cos(loft), sl = Math.sin(loft);
    const origin = new THREE.Vector3(p.px + sh * .46 + ch * .19, p.feet + p.jumpY + p.eyeHeight - .16, -p.py - ch * .46 + sh * .19);
    let dirX = sh, dirZ = -ch;
    if (target) {
      // The ball leaves from the right hand, not from the eye. Converge it onto the centre-screen
      // aiming ray at the target's distance so "reticle on the rim" really means aimed at the rim.
      // This is only the initial direction: gravity, drag, rim and board decide the rest.
      const dzTarget = target.center ? (target.center.x - p.px) : (target.mouthX - p.px), dyTarget = target.center ? (-target.center.z - p.py) : (30 - p.py);
      const dAim = Math.max(1.1, Math.hypot(dzTarget, dyTarget));
      const ax = p.px + sh * dAim, az = -p.py - ch * dAim, dl = Math.hypot(ax - origin.x, az - origin.z) || 1;
      dirX = (ax - origin.x) / dl; dirZ = (az - origin.z) / dl;
    }
    const vel = new THREE.Vector3(dirX * cl * speed, sl * speed + Math.max(0, p.vy) * .22, dirZ * cl * speed);
    return { origin, vel, loft, speed };
  }
  function soccerShotParams(p, power, ball, target) {
    const loft = clamp(p.pitch * RAD + 20.5, 3, 54) * DEG;
    const speed = lerp(FB_MIN_SPEED, FB_MAX_SPEED, clamp(power, 0, 1));
    const sh = Math.sin(p.heading), ch = Math.cos(p.heading), cl = Math.cos(loft), sl = Math.sin(loft);
    const origin = ball ? ball.pos.clone() : new THREE.Vector3(p.px + sh * .5, p.feet + .2, -p.py - ch * .5);
    let dirX = sh, dirZ = -ch;
    if (target) {
      const dAim = Math.max(1.1, Math.hypot(target.mouthX - p.px, 30 - p.py));
      const ax = p.px + sh * dAim, az = -p.py - ch * dAim, dl = Math.hypot(ax - origin.x, az - origin.z) || 1;
      dirX = (ax - origin.x) / dl; dirZ = (az - origin.z) / dl;
    }
    const vel = new THREE.Vector3(dirX * cl * speed, sl * speed + Math.max(0, p.vy) * .1, dirZ * cl * speed);
    return { origin, vel, loft, speed };
  }
  // Keep the guide and actual shot on the same 120 Hz drag and spin model.
  function integrateFlight(pos,vel,spin,kind,dt){
    const bb=kind==='basketball', damp=1-(bb?.018:.038)*dt;
    vel.y-=(bb?BB_G:FB_G)*dt;
    vel.multiplyScalar(damp);
    if(spin.lengthSq()>.1){
      const mag=(bb?.0022:.0009)*dt;
      const {x,y,z}=vel;
      vel.x+=(spin.y*z-spin.z*y)*mag;
      vel.y+=(spin.z*x-spin.x*z)*mag;
      vel.z+=(spin.x*y-spin.y*x)*mag;
    }
    pos.addScaledVector(vel,dt);
  }
  const previewBuffer=new THREE.BufferAttribute(new Float32Array(3*124),3).setUsage(THREE.DynamicDrawUsage);
  const pp=new THREE.Vector3(),vv=new THREE.Vector3(),ww=new THREE.Vector3(),lastP=new THREE.Vector3();
  function trajectoryPreview(kind,params,target,p,power,quick=false) {
    const bb=kind==='basketball',r=bb?BB_R:FB_R;
    pp.copy(params.origin);vv.copy(params.vel);
    if(bb)ww.set(Math.cos(p.heading),0,Math.sin(p.heading)).multiplyScalar(10+power*6);
    else ww.set(-vv.z,0,vv.x).multiplyScalar(.45/r);
    let n=0,crossed=false,hit=quick?null:new THREE.Vector3(),best=Infinity;
    if(!quick)previewBuffer.setXYZ(n++,pp.x,pp.y,pp.z);
    for(let i=1;i<=360;i++){
      lastP.copy(pp);integrateFlight(pp,vv,ww,kind,FIXED);ww.multiplyScalar(1-.045*FIXED);
      if(bb){
        if(!quick && !crossed){
          const d=pp.distanceToSquared(target.center);
          if(d<best){hit.copy(pp);best=d;}
        }
        const y=target.center.y;
        if(lastP.y>=y&&pp.y<=y&&vv.y<0){
          const t=(lastP.y-y)/Math.max(.000001,lastP.y-pp.y);
          if(quick)return Math.hypot(lerp(lastP.x,pp.x,t)-params.origin.x,lerp(lastP.z,pp.z,t)-params.origin.z);
          hit.lerpVectors(lastP,pp,t);crossed=true;
          previewBuffer.setXYZ(n++,hit.x,hit.y,hit.z);break;
        }
        if(quick&&vv.y<0&&pp.y<y)return -1;
      }else{
        const edge=target.mouthX+target.dir*FB_R;
        if((lastP.x-edge)*target.dir<=0&&(pp.x-edge)*target.dir>=0&&vv.x*target.dir>0){
          const t=(edge-lastP.x)/(pp.x-lastP.x);
          if(quick)return lerp(lastP.y,pp.y,t)-target.floor;
          hit.lerpVectors(lastP,pp,t);crossed=true;
          previewBuffer.setXYZ(n++,hit.x,hit.y,hit.z);break;
        }
      }
      if(quick){
        if(!bb&&(pp.y<=target.floor+r||vv.x*target.dir<=0))return -1;
        continue;
      }
      const floor=floorAtWorld(pp.x,pp.z)+r;
      if(pp.y<=floor){
        pp.y=floor; if(!bb)hit.copy(pp);
        previewBuffer.setXYZ(n++,pp.x,pp.y,pp.z);break;
      }
      if(i%3===0)previewBuffer.setXYZ(n++,pp.x,pp.y,pp.z);
    }
    if(quick)return -1;
    return {pts:n,target:hit,crossed};
  }
  function guideStrength(p,target,dist){
    let lo=0,hi=1;
    for(let i=0;i<11;i++){
      const mid=i===0?1:(lo+hi)*.5;
      const shot=basketballShotParams(p,mid,target);
      const range=trajectoryPreview('basketball',shot,target,p,mid,true);
      if(i===0&&range<dist)return null;
      if(range<dist)lo=mid;else hi=mid;
    }
    return (lo+hi)*.5;
  }
  // Find the power that places a direct kick at the marked row's centre.
  // Wall, keeper and frame contacts are deliberately left to live ball physics.
  function gridTarget(){
    return soccer.mode==='grid'?soccer.session.gridSeq[soccer.session.gridResults.length]??null:null;
  }
  function kickGuide(p,ball,goal){
    if(!ball||!goal||Math.sin(p.heading)*goal.dir<.55||(goal.mouthX-ball.pos.x)*goal.dir<.25)return null;
    const k=gridTarget();
    const height=k==null?goal.height*.38:goal.height*(2.5-Math.floor(k/3))/3;
    let lo=0,hi=1;
    for(let i=0;i<11;i++){
      const mid=i===0?1:(lo+hi)*.5;
      const shot=soccerShotParams(p,mid,ball,goal);
      const y=trajectoryPreview('soccer',shot,goal,p,mid,true);
      if(i===0&&y<height)return null;
      if(y<height)lo=mid;else hi=mid;
    }
    return (lo+hi)*.5;
  }
  const previewMat = new THREE.LineBasicMaterial({ color: 0xffdc82, transparent: true, opacity: .58, depthWrite: false, depthTest: true });
  const previewLine = new THREE.Line(new THREE.BufferGeometry(), previewMat); previewLine.frustumCulled = false; previewLine.renderOrder = 6; previewLine.visible = false; scene.add(previewLine);
  const dotCv = document.createElement('canvas'); dotCv.width = dotCv.height = 64; const dg = dotCv.getContext('2d');
  const dgr = dg.createRadialGradient(32, 32, 1, 32, 32, 31); dgr.addColorStop(0, 'rgba(255,247,214,1)'); dgr.addColorStop(.3, 'rgba(255,222,147,.96)'); dgr.addColorStop(.68, 'rgba(255,181,86,.52)'); dgr.addColorStop(1, 'rgba(255,160,70,0)');
  dg.fillStyle = dgr; dg.fillRect(0, 0, 64, 64);
  const previewDotTex = new THREE.CanvasTexture(dotCv); previewDotTex.colorSpace = THREE.SRGBColorSpace;
  const previewDots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: previewDotTex, color: 0xffe8b0, size: .075, sizeAttenuation: true, transparent: true, opacity: .96, depthWrite: false, depthTest: true, alphaTest: .015 })); previewDots.frustumCulled = false; previewDots.renderOrder = 6; previewDots.visible = false; scene.add(previewDots);
  for(const obj of [previewLine,previewDots])obj.geometry.setAttribute('position',previewBuffer);
  function updateTrajectoryLines(count, show) {
    previewLine.visible=previewDots.visible=show;
    if(!show)return;
    previewBuffer.needsUpdate=true;
    previewLine.geometry.setDrawRange(0,count);
    previewDots.geometry.setDrawRange(0,count);
  }
  const powerGuide=document.createElement('span');
  powerGuide.className='sports-guide';
  ui.powerBar.parentElement.appendChild(powerGuide);
  /* ————————————————— 蓄力 / 出手 ————————————————— */
  function currentPower(now=performance.now()){
    if(!charge.active)return 0;
    const f=clamp((now-charge.startedAt)/CHARGE_MS,0,1),guide=charge.guide;
    if(guide==null||guide<.1||guide>.9)return f;
    // A slower manual release window. No launch direction or score correction.
    const a=guide-.075,b=guide+.075;
    if(f<=a||f>=b)return f;
    const x=(f-guide)/.075;
    return guide+.075*x*(.12+.88*x*x);
  }
  function beginCharge(source = 'mouse') {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || (!heldBallId && !soccer.controlledId)) return false;
    if (charge.active) return true;
    charge.guide=null;charge.displayedAt=-1;
    if(heldBallId){
      const p=getPlayer(),h=chooseHoop(p);
      if(h){const shot=basketballShotParams(p,.5,h);
        charge.guide=guideStrength(p,h,Math.hypot(shot.origin.x-h.center.x,shot.origin.z-h.center.z));}
    }
    if(soccer.controlledId){
      const p=getPlayer(),goal=soccer.mode==='free'?chooseGoal(p):GOAL_BY_ID[soccer.targetGoalId];
      charge.guide=kickGuide(p,ballMap.get(soccer.controlledId),goal);
    }
    charge.active = true; charge.kind = heldBallId ? 'basketball' : 'soccer'; charge.startedAt = performance.now(); charge.source = source;
    document.body.classList.add('sports-charging'); ui.aim.classList.add('charging'); uiDirty = true;
    return true;
  }
  function cancelCharge() {
    if (!charge.active) return; charge.active = false; charge.kind = null; charge.source = '';
    document.body.classList.remove('sports-charging'); ui.aim.classList.remove('charging'); updateTrajectoryLines([], false); uiDirty = true;
  }
  function releaseCharge() {
    if (!charge.active) return false;
    // On a slow display the last visible bar can trail the pointer-up event by
    // a complete frame. Use exactly the value shown for normal rendering delays.
    const now=performance.now();
    const power=charge.displayedAt>=charge.startedAt && now-charge.displayedAt<115 ? charge.displayed : currentPower(now);
    const kind = charge.kind;
    charge.active = false; charge.kind = null; charge.source = '';
    document.body.classList.remove('sports-charging'); ui.aim.classList.remove('charging'); updateTrajectoryLines([], false);
    if (kind === 'basketball' && heldBallId) shootBasketball(power);
    else if (kind === 'soccer' && soccer.controlledId) shootSoccer(power);
    uiDirty = true; return true;
  }
  function basketTimeUp() { const s = bball.session, m = bball.mode; return (m === 'timed' || m === 'three') && s.started && clock >= s.endsAt; }

  function releaseSoccerToShot(ball) {
    soccer.controlledId = null; soccer.controlCooldown = clock + .5;
    document.body.classList.remove('sports-held', 'sports-soccer-held');
  }
  function registerSoccerRelease(ball, goal, info = {}) {
    const sh = { id: ++shotSeq, kind: 'soccer', mode: soccer.mode, targetGoalId: goal ? goal.id : soccer.targetGoalId, origin: ball.pos.clone(), startClock: clock, counted: info.counted !== false, power: info.power || 0, loftDeg: info.loftDeg || 0, speed: info.speed || 0, touchedRim: false, hitFrame: false, result: null, debug: !!info.debug };
    ball.shot = sh;
    const ses = soccer.session;
    if (sh.counted) {
      ses.shots++; save.soccer.totals.shots++;
      if (ses.mode === 'timed' && !ses.started) { ses.started = true; ses.endsAt = clock + 60; }
      if (ses.mode === 'penalty' || ses.mode === 'grid') ses.roundTaken++;
      if (ses.mode === 'grid') ses.gridTaken++;
    }
    return sh;
  }

  function shootBasketball(power) {
    if (!heldBallId) return false;
    const ball = ballMap.get(heldBallId), p = getPlayer(), ses = bball.session, mode = bball.mode;
    if (state.paused || state.mapOpen || state.helpOpen || !state.started) return false;
    if (ses.roundOver) { cancelCharge(); toast('本轮挑战已结束，点击当前模式可重新开始'); return false; }
    if (basketTimeUp()) { cancelCharge(); toast('时间到！'); return false; }
    const target = chooseHoop(p); if (!target) return false;
    const params = basketballShotParams(p, power, target);
    const dist = Math.hypot(p.px-target.center.x,-p.py-target.center.z);
    let counted = true, invalidReason = '';
    if (mode === 'three' && dist < 6.75) { counted = false; invalidReason = 'inside'; }
    if (counted && (mode === 'timed' || mode === 'three') && !ses.started) { ses.started = true; ses.endsAt = clock + 60; }
    const sh = { id: ++shotSeq, kind: 'basketball', mode, counted, invalidReason, feetPoint:{x:p.px,z:-p.py}, origin: params.origin.clone(), hoopId: target.id, targetId: target.id, distance: dist, startClock: clock, power, loftDeg: params.loft * RAD, speed: params.speed, points: dist >= 6.75 ? 3 : 2, touchedRim: false, touchedBoard: false, result: null };
    releaseHeldBasketball(false);
    ball.pos.copy(params.origin); ball.prevPos.copy(params.origin); ball.vel.copy(params.vel); ball.state = 'flying'; ball.grounded = false; ball.outTime = 0; ball.shot = sh;
    const right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading)); ball.angVel.copy(right).multiplyScalar(10 + power * 6);
    ball.mesh.visible = true; ball.shadow.visible = true; ball.mesh.position.copy(ball.pos);
    if (counted) { ses.shots++; save.basketball.totals.shots++; }
    if (!counted) showCallout('三分线内出手 · 不计数', 'small', 1400);
    sfx('release', ball.pos, .9);
    uiDirty = true; persist(); updateUI(); return true;
  }

  function shootSoccer(power) {
    if (!soccer.controlledId) return false;
    const ball = ballMap.get(soccer.controlledId), p = getPlayer(), ses = soccer.session, mode = soccer.mode;
    if (state.paused || state.mapOpen || state.helpOpen || !state.started) return false;
    if (ses.roundOver) { cancelCharge(); toast('本轮挑战已结束，点击当前模式可重新开始'); return false; }
    if (mode === 'timed' && ses.started && clock >= ses.endsAt) { cancelCharge(); toast('时间到！'); return false; }
    const target = (mode !== 'free' && GOAL_BY_ID[soccer.targetGoalId]) ? GOAL_BY_ID[soccer.targetGoalId] : chooseGoal(p);
    const params = soccerShotParams(p, power, ball, target);
    releaseSoccerToShot(ball);
    ball.pos.copy(params.origin); ball.prevPos.copy(ball.pos); ball.vel.copy(params.vel); ball.state = 'flying'; ball.grounded = false; ball.outTime = 0;
    // top-spin in the direction of travel
    ball.angVel.set(-params.vel.z, 0, params.vel.x).multiplyScalar(.45 / ball.radius);
    registerSoccerRelease(ball, target, { counted: true, power, loftDeg: params.loft * RAD, speed: params.speed });
    if (save.soccer.settings.keeper) predictKeeperShot(target, params.origin, params.vel);
    sfx('kick', ball.pos, clamp(.45 + power * .7, .4, 1.3));
    uiDirty = true; persist(); updateUI(); return true;
  }

  function passSoccer() {
    if (!soccer.controlledId || !state.started || state.paused || state.mapOpen || state.helpOpen) return false;
    const ball = ballMap.get(soccer.controlledId), p = getPlayer(), mode = soccer.mode, ses = soccer.session;
    if (ses.roundOver && mode !== 'free') { toast('本轮挑战已结束，点击模式重新开始'); return false; }
    cancelCharge();
    const shin = Math.sin(p.heading), ch = Math.cos(p.heading);
    const speed = p.sprinting ? 6.8 : 5.6, loft = (5.5 + Math.max(0, p.pitch) * 8) * DEG;
    releaseSoccerToShot(ball);
    // A pass is not a shot: it never increments shooting stats, and it is low, short and rolling.
    ball.shot = null; ball.state = 'free'; ball.outTime = 0;
    ball.pos.y = Math.max(ball.pos.y, floorAtWorld(ball.pos.x, ball.pos.z) + ball.radius + .005);
    ball.vel.set(shin * Math.cos(loft) * speed, Math.sin(loft) * speed, -ch * Math.cos(loft) * speed);
    ball.angVel.set(-ball.vel.z, 0, ball.vel.x).multiplyScalar(.35 / ball.radius);
    sfx('pass', ball.pos, 1.0);
    toast('短传 · 再靠近按 E 可重新控球', 1400);
    uiDirty = true; updateUI(); return true;
  }

  function dropOrRelease() {
    if (heldBallId) { cancelCharge(); releaseHeldBasketball(true); toast('已放下篮球 · 校园漫步继续'); uiDirty = true; return true; }
    if (soccer.controlledId) { cancelCharge(); releaseSoccerControl(true); uiDirty = true; return true; }
    return false;
  }

  /* ————————————————— 拾取与互动提示 ————————————————— */
  function pickupInfo() {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || heldBallId || soccer.controlledId) return null;
    const p = getPlayer(); let best = null, bd = 2.15;
    for (const b of balls) {
      if (b.state !== 'ready' && b.state !== 'free') continue;
      const group=b.kind==='basketball'?bball:soccer;
      if(group.session.roundOver)continue;
      if(b.kind==='basketball'&&group.mode!=='free'&&(basketPendingCount()||balls.some(q=>q.kind==='basketball'&&q.returnAction==='autoControl')))continue;
      const d = Math.hypot(b.pos.x - p.px, b.pos.z + p.py);
      if (d >= bd) continue;
      const floor = floorAtWorld(b.pos.x, b.pos.z);
      if(Math.abs(floor-p.feet)>1.3)continue;
      if(b.kind==='soccer'&&soccer.mode!=='free'&&(soccerPendingCount()||balls.some(q=>q.kind==='soccer'&&q.returnAction==='autoControl')))continue;
      if (b.pos.y - floor > b.radius + 1.25) continue;
      if (b.shot && !b.shot.result) continue;
      bd = d; best = b;
    }
    if (!best) return null;
    const z = ballZone(best);
    return { id: best.id, dist: bd, kind: best.kind, text: best.kind === 'basketball' ? '拾取篮球 · ' + z.short : '带球 · ' + z.short, sub: best.kind === 'basketball' ? '按 E 持球投篮 · 松开鼠标出手' : '按 E 开始带球 · 左键射门' };
  }
  function tryPickup(stampDist = Infinity) {
    const info = pickupInfo(); if (!info) return false;
    if (Number.isFinite(stampDist) && stampDist <= info.dist + .08) return false;
    const ball = ballMap.get(info.id); if (!ball) return false;
    if (ball.kind === 'basketball') {
      cancelCharge(); ball.state = 'held'; giveHeld(ball);
    } else {
      if (ball.shot && !ball.shot.result) resolveSoccerShot(ball, 'miss', null, { picked: true });
      ball.state = 'free'; giveSoccerControl(ball);
    }
    if (insideZoneId === null) activeZoneId = ball.zoneId;
    return true;
  }

  /* ————————————————— 模式切换与用球重置 ————————————————— */
  function displayedZone() {
    if (heldBallId && ballMap.get(heldBallId)) return ballZone(ballMap.get(heldBallId));
    if (soccer.controlledId && ballMap.get(soccer.controlledId)) return ballZone(ballMap.get(soccer.controlledId));
    if (state.started && insideZoneId && ZONE_BY_ID[insideZoneId]) return ZONE_BY_ID[insideZoneId];
    return null;
  }
  function recallBalls(zoneId, kind) {
    cancelCharge();
    if (heldBallId && (!zoneId || ballMap.get(heldBallId)?.zoneId === zoneId)) releaseHeldBasketball(false);
    if (soccer.controlledId && (!zoneId || ballMap.get(soccer.controlledId)?.zoneId === zoneId)) releaseSoccerControl(false);
    for (const b of balls) if ((!zoneId || b.zoneId === zoneId) && (!kind || b.kind === kind)) resetBallHome(b);
    uiDirty = true;
  }
  function resetActiveBalls() {
    cancelCharge();
    const z = displayedZone() || zoneAt(getPlayer().px, getPlayer().py);
    if(z?.kind==='basketball'&&bball.mode!=='free')return selectBasketMode(bball.mode);
    if(z?.kind==='soccer'&&soccer.mode!=='free')return selectSoccerMode(soccer.mode);
    recallBalls(z ? z.id : null, z ? z.kind : null);
    toast(z ? '已重置' + z.short + '用球' : '已重置全部用球', 1400);
    updateUI(); return true;
  }
  function selectBasketMode(mode) {
    if (!BB_MODE_NAMES[mode]) return false;
    const live = zoneAt(getPlayer().px, getPlayer().py), dz0 = displayedZone();
    const z = (live && live.kind === 'basketball') ? live : dz0; if (!z || z.kind !== 'basketball') { toast('请先进入篮球场，再选择篮球模式'); return false; }
    cancelCharge();
    if (soccer.controlledId) releaseSoccerControl(false);
    // A loose free-play ball from another court must never post to a new match.
    for(const b of balls)if(b.kind==='basketball'&&b.zoneId!==z.id&&(b.returnAction||b.shot&&!b.shot.result))resetBallHome(b);
    recallBalls(z.id, 'basketball');
    bball.mode = mode; bball.session = newBasketSession(mode);
    if (mode !== 'free') {
      // Start within shooting range, facing the court's own basket.
      const hoop=chooseHoop(getPlayer());
      if(hoop){
        const d=mode==='three'?7.35:5.25;
        setPlayer(hoop.center.x+hoop.normal.x*d,-hoop.center.z-hoop.normal.z*d,Math.atan2(-hoop.normal.x,hoop.normal.z)*RAD,Math.atan2(1.45,d));
      }
      const ball = balls.find(b => b.zoneId === z.id && b.kind === 'basketball');
      if (ball) {
        const [gx, gy] = frontSpotForBall(ball, .82, .16); resetBallHome(ball, gx, gy); giveHeld(ball, true);
      }
      showCallout(BB_MODE_NAMES[mode] + ' · 开始', 'small', 1350);
      if (mode === 'timed' || mode === 'three') toast('60 秒计时将在第一次出手后开始', 2300);
      else if (mode === 'streak') toast('连续命中挑战：投失即清零，点击「自由」可结束挑战', 2300);
    } else {
      showCallout('自由投篮', 'small', 1100);
      toast(IS_TOUCH?'走近篮球点互动拾球':'走近篮球按 E 拾取', 1800);
    }
    uiDirty = true; updateUI(); persist(); return true;
  }
  function soccerAnchor(goal, mode) {
    const dist = mode === 'penalty' ? 9 : mode === 'grid' ? 10 : 12;
    return { x: goal.mouthX - goal.dir * dist, y: 30, headingDeg: goal.dir * 90, pitch: ((mode==='grid'?18.8:mode==='penalty'?13:14)-20.5)*DEG };
  }
  function selectSoccerMode(mode) {
    if (!FB_MODE_NAMES[mode]) return false;
    const live = zoneAt(getPlayer().px, getPlayer().py), dz0 = displayedZone();
    const z = (live && live.kind === 'soccer') ? live : dz0; if (!z || z.kind !== 'soccer') { toast('请先进入条纹足球场，再选择足球模式'); return false; }
    cancelCharge();
    if (heldBallId) releaseHeldBasketball(false);
    if (soccer.controlledId) releaseSoccerControl(false);
    const p = getPlayer();
    soccer.mode = mode; soccer.session = newSoccerSession(mode);
    const nearest = chooseGoal(p) || goals[0];
    soccer.targetGoalId = nearest.id;
    for(const g of goals){g.keeper.active=false;g.keeper.wz=g.wz;g.keeper.vz=0;g.keeper.saveCooldown=0}
    for (const b of balls) if (b.kind === 'soccer') resetBallHome(b);
    if (mode === 'free') {
      showCallout('自由带球射门', 'small', 1100);
      toast(IS_TOUCH?'靠近足球点互动控球，长按射门蓄力':'靠近足球按 E 控球 · 左键射门 · 右键短传', 2300);
    } else {
      const goal = GOAL_BY_ID[soccer.targetGoalId], anchor = soccerAnchor(goal, mode);
      setPlayer(anchor.x, anchor.y, anchor.headingDeg, anchor.pitch);
      const ses = soccer.session;
      if (mode === 'grid') {
        const seq = [0, 1, 2, 3, 4, 5, 6, 7, 8], seedBase = (Date.now() & 0xffff) + 123;
        for (let i = seq.length - 1; i > 0; i--) { const j = Math.floor(msgHash(seedBase + i * 37) * (i + 1)); [seq[i], seq[j]] = [seq[j], seq[i]]; }
        ses.gridSeq = seq;
      }
      const ball = balls.find(b => b.kind === 'soccer');
      if (ball) { const [gx, gy] = frontSpotForBall(ball, .82, .12); resetBallHome(ball, gx, gy); giveSoccerControl(ball, true); }
      showCallout(FB_MODE_NAMES[mode] + ' · 准备', 'small', 1500);
      toast(mode === 'penalty' ? '点球挑战 · 5 次射门，命中后自动回球' : mode === 'grid' ? '九宫格挑战 · 9 次射门，瞄准高亮格' : '限时射门 · 60 秒计时在第一次射门后开始', 2600);
    }
    uiDirty = true; updateGridUI(); updateUI(); persist(); return true;
  }
  function setKeeper(on) { save.soccer.settings.keeper = !!on; for (const g of goals) g.keeper.root.visible = !!on; if (on) for (const g of goals) g.keeper.wz = g.wz; uiDirty = true; updateUI(); persist(); }
  function setKeeperDifficulty(d) { save.soccer.settings.difficulty = clamp(Math.round(d), 0, 2); uiDirty = true; updateUI(); persist(); }

  /* ————————————————— 画面同步：球、球影、第一人称运球与持球手臂 ————————————————— */
  function updateBallVisuals(dt, now, active) {
    for (const b of balls) {
      if (b.state === 'held' || b.state === 'recovering') { b.shadow.visible = false; if (b.state === 'held') b.mesh.visible = false; continue; }
      b.mesh.position.copy(b.pos);
      const fl = floorAtWorld(b.pos.x, b.pos.z), height = Math.max(0, b.pos.y - b.radius - fl);
      b.shadow.position.set(b.pos.x, fl + .018, b.pos.z);
      b.shadow.visible = b.mesh.visible;
      const fade = clamp(1 - height * .17, .1, 1); b.shadow.material.opacity = .36 * fade;
      const sc = 1 + height * .075; b.shadow.scale.setScalar(sc);
    }
    if (heldBallId) {
      const p = getPlayer();
      const narrow = clamp((1.08 - window.innerWidth / Math.max(1, window.innerHeight)) / .58, 0, 1);
      const meshScale = lerp(1.16, 1.02, narrow); heldBallMesh.scale.setScalar(meshScale); const radius = BB_R * meshScale;
      const physicalFloorY = -p.eyeHeight - p.jumpY + radius + .004;
      // While looking level/up keep the dribble in the lower-right of the view; looking down lets it
      // travel all the way to the physically correct ground position instead of hovering in mid-air.
      const lookDown = clamp((-p.pitch) / .72, 0, 1), floorY = lerp(-.45, physicalFloorY, lookDown);
      const charging = charge.active, cp = charging ? currentPower(now) : 0;
      const air = p.jumpY > .055 && !p.grounded;
      // On portrait phones the horizontal field of view is much narrower, so bring the first-person
      // rig toward the optical axis; on widescreen it keeps the classic lower-right sports-game framing.
      const handPos = _ha.set(lerp(.42, .11, narrow), -.16, -.78), pocket = _hb.set(lerp(.235, .065, narrow) + Math.sin(now * .022) * .012 * cp, -.045 + .02 * cp - narrow * .16, -.70), tuck = new THREE.Vector3(lerp(.2, .06, narrow), -.05 - narrow * .14, -.68);
      let want;
      if (charging) want = pocket;
      else if (air) want = tuck;
      else {
        const rate = p.sprinting ? 2.08 : (p.speedNow > .25 ? 1.55 : .94);
        heldAnim.phase = (heldAnim.phase + dt * rate) % 1;
        const hf = 1 - Math.pow(2 * heldAnim.phase - 1, 2);
        if (dt > 0 && hf < .035 && heldAnim.prevHf >= .035 && active) {
          sfx('dribble', new THREE.Vector3(p.px, p.feet + radius, -p.py), p.sprinting ? 1.0 : .74);
        }
        heldAnim.prevHf = hf;
        want = new THREE.Vector3(lerp(lerp(.29, .075, narrow), handPos.x, hf), lerp(floorY, handPos.y, hf), lerp(-.82, handPos.z, hf));
      }
      if (!heldAnim.initialized) { heldAnim.pos.copy(want); heldAnim.initialized = true; heldAnim.prevHf = .8; }
      else heldAnim.pos.lerp(want, clamp(dt * (charging ? 16 : 30), 0, 1));
      heldBallMesh.position.copy(heldAnim.pos);
      if (dt > 0) { heldBallMesh.rotation.x -= dt * (charging ? .9 : 6.8); heldBallMesh.rotation.y += dt * .35; }
      // First-person forearms: the right forearm follows the ball; the guide hand appears while shooting / gathering.
      _hb.copy(heldBallMesh.position).add(_ha.set(.075, -.036, .085));
      _ha.set(lerp(.49, .22, narrow), -.64, -.36); placeArm(armR, _ha, _hb);
      const useLeft = charging || air;
      if (useLeft) { _hb.copy(heldBallMesh.position).add(_ha.set(-.078, -.018, .04)); _ha.set(lerp(-.37, -.22, narrow), -.50, -.40); placeArm(armL, _ha, _hb); }
      setArmVisible(armL, useLeft);
    } else if (heldRig.visible) hideHeldVisuals();
  }

  /* ————————————————— 瞄准点、弹道与顶部力度 HUD ————————————————— */
  let aimTarget = null, aimVisible = false;
  function updateAim(now) {
    const p = getPlayer();
    const activeKind = heldBallId ? 'basketball' : soccer.controlledId ? 'soccer' : null;
    if (!activeKind || !state.started || state.paused || state.mapOpen || state.helpOpen) {
      ui.aim.classList.remove('show'); updateTrajectoryLines([], false); aimVisible = false;
      return;
    }
    let holding = charge.active ? currentPower(now) : .62;
    let params, target, dist;
    if (activeKind === 'basketball') {
      target = chooseHoop(p); params = basketballShotParams(p, holding, target); dist = Math.hypot(params.origin.x - target.center.x, params.origin.z - target.center.z);
    } else {
      const b = ballMap.get(soccer.controlledId); target = (soccer.mode !== 'free' && GOAL_BY_ID[soccer.targetGoalId]) ? GOAL_BY_ID[soccer.targetGoalId] : chooseGoal(p); params = soccerShotParams(p, holding, b, target);
      dist = Math.hypot(b.pos.x - target.mouthX, b.pos.z - target.wz);
    }
    const bb=activeKind==='basketball';
    const guide=bb?guideStrength(p,target,dist):kickGuide(p,ballMap.get(soccer.controlledId),target);
    powerGuide.hidden=guide===null;
    if(guide!==null){
      powerGuide.style.left=(guide*100).toFixed(1)+'%';
      if(!charge.active){holding=guide;params=bb?basketballShotParams(p,holding,target):soccerShotParams(p,holding,ballMap.get(soccer.controlledId),target);}
    }
    if(charge.active)charge.guide=guide;
    const pre=trajectoryPreview(activeKind,params,target,p,holding);
    const lateral=bb?(target.center.x-p.px)*Math.cos(p.heading)+(target.center.z+p.py)*Math.sin(p.heading):0;
    const facing=!bb?Math.sin(p.heading)*target.dir>.05:((target.center.x-p.px)*Math.sin(p.heading)-(target.center.z+p.py)*Math.cos(p.heading))>0;
    const insideGoal=!bb&&pre.crossed&&pre.target.y<target.floor+target.height-FB_R-target.tube&&Math.abs(pre.target.z-target.wz)<target.halfW-FB_R-target.tube;
    const grid=bb?null:gridTarget();
    const predicted=insideGoal?gridCellForCrossing(target,pre.target.y,pre.target.z):null;
    const onGrid=grid==null || predicted===grid;
    const aimGood=bb?pre.crossed&&pre.target.distanceTo(target.center)<target.radius-target.tube-BB_R:insideGoal&&onGrid;
    let kickHelp='';
    if(!bb){
      const desiredZ=target.wz+(grid==null?0:((grid%3)-1)*target.halfW*2/3*target.dir);
      const err=(target.mouthX-p.px)*Math.cos(p.heading)+(desiredZ+p.py)*Math.sin(p.heading);
      kickHelp=!facing?'转向球门':Math.abs(err)>(grid==null?target.halfW-.22:target.halfW/3-.13)
        ?(err>0?'向右调整':'向左调整'):guide==null?'抬高视角或靠近':aimGood?'方向已对准':'调整力度';
    }
    previewMat.color.setHex(aimGood?0x60ffc5:0xffdc82);
    ui.aim.classList.toggle('on-course',aimGood);
    ui.powerBar.classList.toggle('on-course',aimGood&&charge.active);
    const aimHelp=bb?(!facing?'转向篮筐':Math.abs(lateral)>.106?(lateral>0?'向右调整':'向左调整'):guide===null?'调整仰角或靠近':'方向已对准'):insideGoal?GRID_NAMES[predicted]:'';
    const releaseLabel=guide===null?'':('参考 '+Math.round(100*guide)+'%');
    
    const ndc = pre.target.clone().project(camera);
    const dx = ndc.x * .5 * window.innerWidth, dy = -ndc.y * .5 * window.innerHeight;
    const inView = ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 1.16 && Math.abs(ndc.y) < 1.16;
    aimTarget = { kind: activeKind, target, point: pre.target.clone(), dx, dy, visible: inView };
    aimVisible = inView;
    ui.aim.classList.toggle('show', inView);
    ui.aim.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    const cur = charge.active ? holding : 0;
    const aimWord=bb?(pre.crossed?'过筐高度':'弧线最近点'):(insideGoal?aimHelp:pre.crossed?'偏出':'首次落地');
    ui.aimLabel.textContent = charge.active ? (aimGood?(bb?'松开投篮':'松开射门'):aimWord+' · '+Math.round(cur*100)+'%') : bb?aimHelp:aimGood?'预计'+aimWord:kickHelp;
    updateTrajectoryLines(pre.pts, charge.active);
    if(charge.active){charge.displayedAt=now;charge.displayed=cur;}
    ui.powerBar.style.transform = 'scaleX(' + cur.toFixed(3) + ')';
    ui.powerVal.textContent = Math.round(cur * 100) + '%';
    const sesB = bball.session, sesS = soccer.session;
    if (activeKind === 'basketball') {
      ui.hudMode.textContent = '篮球 · ' + BB_MODE_NAMES[bball.mode] + ((bball.mode === 'timed' || bball.mode === 'three') ? ' · ' + (sesB.started ? Math.max(0, sesB.endsAt - clock).toFixed(1) + 's' : '待开始') : '');
      ui.hudScore.textContent = '得分 ' + sesB.score + ' · 连中 ' + sesB.streak;
      ui.hudAim.textContent = '仰角 ' + Math.round(params.loft * RAD) + '° · 距篮 ' + dist.toFixed(1) + 'm';
      ui.hudHint.textContent = bball.mode==='three'&&Math.hypot(p.px-target.center.x,p.py+target.center.z)<6.75?'退到三分线外再投':releaseLabel+(guide!==null?' · ':'')+(charge.active?(aimGood?'松开投篮':aimHelp):guide===null?aimHelp:IS_TOUCH?'长按投篮':'按住左键');
    } else {
      ui.hudMode.textContent = '足球 · ' + FB_MODE_NAMES[soccer.mode] + (soccer.mode === 'timed' ? ' · ' + (sesS.started ? Math.max(0, sesS.endsAt - clock).toFixed(1) + 's' : '待开始') : '');
      ui.hudScore.textContent = soccer.mode === 'grid' ? '目标分 ' + sesS.score : '得分 ' + sesS.score;
      ui.hudAim.textContent = '仰角 ' + Math.round(params.loft * RAD) + '° · 距门 ' + dist.toFixed(1) + 'm';
      const instruction=aimGood?(charge.active?'松开射门':IS_TOUCH?'长按射门':'左键蓄力'):kickHelp;
      ui.hudHint.textContent=(grid!=null?GRID_NAMES[grid]+' · ':'' )+(guide!=null?Math.round(100*guide)+'% · ':'')+instruction;
    }
  }
  function endMatch(kind){
    const group=kind==='basketball'?bball:soccer;
    if(group.mode==='free')return;
    group.mode='free';
    group.session=kind==='basketball'?newBasketSession('free'):newSoccerSession('free');
    for(const b of balls)if(b.kind===kind&&(b.returnAction||b.shot&&!b.shot.result))resetBallHome(b);
    uiDirty=true;
  }
  function updateZoneState() {
    const tour=state.started&&document.body.classList.contains('z-safe');
    if(state.started && tour!==lastTour){
      lastTour=tour;uiCollapsed=defaultCollapsed();uiDirty=true;
    }
    const p = getPlayer(), z = zoneAt(p.px, p.py), nid = z&&Math.abs(z.floor-p.feet)<1.3 ? z.id : null;
    if(insideZoneId && nid!==insideZoneId){
      cancelCharge();
      if(heldBallId && ballMap.get(heldBallId).zoneId!==nid)releaseHeldBasketball(true);
      if(soccer.controlledId&&nid!=='field')releaseSoccerControl(false);
      if(insideZoneId==='field' && soccer.mode!=='free')endMatch('soccer');
      else if(insideZoneId!=='field'&&bball.mode!=='free')endMatch('basketball');
    }
    if (nid !== insideZoneId) {
      insideZoneId = nid;
      if (nid) { uiCollapsed = defaultCollapsed(); if (state.started && !state.paused) { const nz = ZONE_BY_ID[nid]; toast(IS_TOUCH?nz.enter.replace('按 E','点互动').replace('左键蓄力投篮','长按投篮蓄力').replace('左键蓄力射门','长按射门蓄力'):nz.enter, 2800); } }
    }
    const dz = displayedZone(); const nid2 = dz ? dz.id : null;
    if (nid2 !== activeZoneId) { activeZoneId = nid2; uiDirty = true; }
  }

  /* ————————————————— 互动面板文字与数据 ————————————————— */
  function basketBestText(mode) {
    const best = save.basketball.best[mode] || {};
    if (mode === 'streak') return '个人最佳 · 最高连中 ' + (best.bestStreak || 0) + ' 球 · 得分 ' + (best.score || 0);
    if (mode === 'timed') return '个人最佳 · ' + (best.score || 0) + ' 分 / ' + (best.goals || 0) + ' 球（60 秒）';
    if (mode === 'three') return '个人最佳 · ' + (best.score || 0) + ' 分 / ' + (best.goals || 0) + ' 球（三分挑战）';
    return '个人最佳 · 得分 ' + (best.score || 0) + ' / 命中 ' + (best.goals || 0) + ' 球';
  }
  function soccerBestText(mode) {
    const best = save.soccer.best[mode] || {};
    if (mode === 'penalty') return '个人最佳 · ' + (best.score || 0) + ' / 5 球';
    if (mode === 'grid') return '个人最佳 · ' + (best.score || 0) + ' / 90 分';
    if (mode === 'timed') return '个人最佳 · ' + (best.score || 0) + ' 球（60 秒）';
    return '个人最佳 · 单轮连续进球 ' + (best.score || 0) + ' 球';
  }
  function basketSubText() {
    const ses = bball.session, mode = bball.mode;
    if (mode === 'free') return document.body.classList.contains('touch-mode') ? '靠近篮球点互动拾球，拖动视角瞄准，长按投篮，力度条到白线时松开。' : 'E 拾取 · 左键蓄力松开投篮 · 空格跳投 · Q 放下 · 球落地后跑过去按 E 捡起再投';
    if (mode === 'streak') {
      if (ses.roundOver) return '连续命中挑战已结束 · 点击「连中」重新开始';
      return '当前连中 ' + ses.streak + ' 球 · 本轮最高 ' + ses.bestStreak + ' 球 · 投失清零 · 自动回球';
    }
    if (ses.roundOver) return '挑战结束 · 点击「' + (mode === 'timed' ? '60秒' : '三分') + '」重新开始';
    const tl = ses.started ? Math.max(0, ses.endsAt - clock) : 60;
    const prefix = (ses.started ? '剩余 ' + tl.toFixed(1) + ' 秒' : '60 秒计时 · 第一次出手后开始') + ' · ';
    return prefix + (mode === 'three' ? '只在三分线外（≥6.75m）出手才计分' : '每次命中按 2 / 3 分计') + ' · 自动回球 · T 重试';
  }
  function soccerSubText() {
    const ses = soccer.session, mode = soccer.mode;
    if (mode === 'free') return document.body.classList.contains('touch-mode') ? '靠近足球点互动控球，摇杆带球，拖动视角瞄准，长按射门蓄力后松开。' : 'E 控球 · WASD 带球 · Shift 加速 · 左键蓄力射门 · 右键短传 · 射门后自己跑去捡球';
    if (mode === 'penalty') {
      if (ses.roundOver) return '点球结束 · 点击「点球」重新开始';
      return '第 ' + Math.min(ses.roundTaken + 1, ses.roundsTotal) + ' / ' + ses.roundsTotal + ' 球 · 已进 ' + ses.score + ' 球 · 左键蓄力射门';
    }
    if (mode === 'grid') {
      if (ses.roundOver) return '九宫格结束 · 点击「九宫格」重新开始';
      const target = ses.gridSeq[Math.min(ses.gridResults.length, 8)];
      return '第 ' + Math.min(ses.gridResults.length + 1, 9) + ' / 9 球 · 目标「' + GRID_NAMES[target] + '」· 命中 ' + ses.gridHits + ' 格';
    }
    if (ses.roundOver) return '限时结束 · 点击「限时」重新开始';
    const tl = ses.started ? Math.max(0, ses.endsAt - clock) : 60;
    return (ses.started ? '剩余 ' + tl.toFixed(1) + ' 秒' : '60 秒计时 · 第一次射门后开始') + ' · 进球 +1 · 自动回球';
  }
  function refreshTimerText() {
    const z = displayedZone(); if (!z) { if (ui.sub.textContent) ui.sub.textContent = ''; return; }
    let txt = z.kind === 'basketball' ? basketSubText() : soccerSubText();
    if (document.body.classList.contains('touch-mode')) txt = txt.replace('T 重试', '点重新挑战').replace('左键蓄力射门', '长按射门蓄力');
    if (ui.sub.textContent !== txt) ui.sub.textContent = txt;
  }
  function updateGridUI() {
    const show = !!displayedZone() && displayedZone().kind === 'soccer' && soccer.mode === 'grid';
    ui.grid.classList.toggle('show', show); if (!show) { gridTargetMesh.visible = false; return; }
    const ses = soccer.session;
    for (let i = 0; i < 9; i++) gridCells[i].className = '';
    const byTarget = new Map(); ses.gridResults.forEach(r => { if (r.target != null) byTarget.set(r.target, r); });
    for (let i = 0; i < 9; i++) {
      const r = byTarget.get(i); if (r) gridCells[i].classList.add(r.hit ? 'hit' : 'miss');
    }
    if (!ses.roundOver && ses.gridResults.length < 9 && ses.gridSeq.length) {
      const target = ses.gridSeq[ses.gridResults.length]; gridCells[target].classList.add('target');
      const goal = GOAL_BY_ID[soccer.targetGoalId] || goals[0];
      const col = target % 3, row = Math.floor(target / 3), cw = goal.halfW * 2 / 3, ch = goal.height / 3;
      const lat = -goal.halfW + (col + .5) * cw; // positive = shooter's right
      const zc = goal.wz + lat * goal.dir, yc = goal.floor + goal.height - (row + .5) * ch;
      gridTargetMesh.visible = true; gridTargetMesh.position.set(goal.mouthX - goal.dir * .035, yc, zc);
      gridTargetMesh.rotation.set(0, -goal.dir * Math.PI / 2, 0); gridTargetMesh.scale.set(cw - .09, ch - .09, 1);
    } else gridTargetMesh.visible = false;
  }
  function updateUI() {
    uiDirty = false;syncTouchLabels();
    const z = displayedZone(); activeZoneId = z ? z.id : null;
    const started = state.started, panelOn = started && !!z && !uiCollapsed;
    if(!IS_TOUCH)ui.open.innerHTML='校园运动 <b>U / Z</b>';
    ui.panel.classList.toggle('show', panelOn); ui.open.hidden = !(started && !!z && uiCollapsed);
    document.body.classList.toggle('sports-active', !!(started && (z || heldBallId || soccer.controlledId)));
    if (!z) { updateTrajectoryLines([], false); ui.aim.classList.remove('show'); return; }
    ui.zoneName.textContent = IS_TOUCH&&z.kind==='soccer'?z.short:z.name; ui.zoneSub.textContent = z.sub;
    ui.icon.className = 'sports-ball-icon ' + (z.kind === 'basketball' ? 'bball' : 'soccer');
    const isB = z.kind === 'basketball';
    const isMatch=(isB?bball:soccer).mode!=='free';
    ui.reset.innerHTML=(isMatch?'重新挑战':'重置用球')+' <kbd>T</kbd>';
    ui.basketTabs.style.display = isB ? 'grid' : 'none'; ui.soccerTabs.style.display = isB ? 'none' : 'grid';
    ui.soccerOptions.style.display = isB ? 'none' : 'block';
    for (const b of bbTabBtns) b.classList.toggle('active', b.dataset.bbmode === bball.mode);
    for (const b of fbTabBtns) b.classList.toggle('active', b.dataset.smode === soccer.mode);
    ui.keeperToggle.textContent = 'AI ' + (save.soccer.settings.keeper ? '开启' : '关闭');
    ui.keeperToggle.setAttribute('aria-pressed', String(save.soccer.settings.keeper));
    for (const b of diffBtns) b.classList.toggle('active', +b.dataset.diff === save.soccer.settings.difficulty);
    if (isB) {
      const s = bball.session;
      ui.shotsLabel.textContent = '投篮'; ui.goalsLabel.textContent = '命中';
      ui.shots.textContent = s.shots; ui.goals.textContent = s.goals; ui.acc.textContent = fmtPct(s.goals, s.shots); ui.score.textContent = s.score;
      ui.best.textContent = basketBestText(bball.mode); ui.tip.textContent = 'Z 切模式 · U 鼠标点面板'; refreshTimerText();
    } else {
      const s = soccer.session;
      ui.shotsLabel.textContent = '射门'; ui.goalsLabel.textContent = '进球';
      ui.shots.textContent = s.shots; ui.goals.textContent = s.goals; ui.acc.textContent = fmtPct(s.goals, s.shots); ui.score.textContent = s.score;
      ui.best.textContent = soccerBestText(soccer.mode); ui.tip.textContent = 'Z 切模式 · X 守门员'; refreshTimerText();
    }
    if(document.body.classList.contains('touch-mode')) ui.tip.textContent = '点上方选项切换玩法';
    updateGridUI();
    if (!heldBallId && !soccer.controlledId) { ui.aim.classList.remove('show'); updateTrajectoryLines([], false); }
  }

  /* ————————————————— 主更新循环 ————————————————— */
  function stepFixed(dt) {
    const t0 = performance.now();
    clock += dt; stat.steps++;
    stepBalls(dt);
    checkBasketTimer(); checkSoccerTimer();
    for (const b of balls) {
      if (b.state === 'recovering' && clock >= b.returnAt) finishBallReturn(b);
    }
    if (soccer.mode === 'timed' && soccer.session.started && !soccer.session.roundOver && clock >= soccer.session.endsAt) {
      if (soccerPendingCount() === 0) finishSoccerRound();
    }
    stat.lastStepMs = performance.now() - t0; if (stat.lastStepMs > stat.maxStepMs) stat.maxStepMs = stat.lastStepMs;
  }

  function update(dt, now) {
    lastNow = now; lastFrameDt = dt;
    const active = state.started && !state.paused && !state.mapOpen && !state.helpOpen;
    const p = getPlayer();
    if (!prevPlayer) prevPlayer = { x: p.px, y: p.py };
    if (active && dt > 1e-4) {
      const mdx = p.px - prevPlayer.x, mdy = p.py - prevPlayer.y;
      if (Math.hypot(mdx, mdy) < 5) playerVel.set(mdx / dt, 0, -mdy / dt); else playerVel.set(0, 0, 0);
    } else playerVel.set(0, 0, 0);
    prevPlayer.x = p.px; prevPlayer.y = p.py;
    updateZoneState();
    if (active) {
      accumulator += clamp(dt, 0, .1); let n = 0;
      while (accumulator >= FIXED && n < 16) { stepFixed(FIXED); accumulator -= FIXED; n++; }
      if (n >= 16) accumulator = 0;
    }
    if (!heldBallId && !soccer.controlledId && charge.active) cancelCharge();
    updateBallVisuals(active ? dt : 0, now, active);
    updateAim(now);
    if (uiDirty) updateUI();
    if (now - lastSubAt > 95) { lastSubAt = now; refreshTimerText(); updateGridUI(); }
    // The grid overlay pulses gently; it is only a target indicator, never a physics actor.
    if (gridTargetMesh.visible) gridPlaneMat.opacity = .16 + .11 * (.5 + .5 * Math.sin(now / 170));
  }

  /* ————————————————— 输入绑定与交互接口 ————————————————— */
  function handleKeyDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return false;
    if (e.code === 'KeyU' && !IS_TOUCH) {
      cancelCharge();
      if (document.pointerLockElement === els.scene) {
        if(displayedZone()){uiCollapsed=false;uiDirty=true;updateUI();}
        state.uiFree = true;
        try { document.exitPointerLock(); } catch (_) {}
        toast('鼠标已释放 · 可点击运动面板，点击画面或按 U 继续环顾', 2600);
        return true;
      }
      if (state.uiFree) { if(defaultCollapsed()){uiCollapsed=true;uiDirty=true;} if (ctx.requestLock) ctx.requestLock(); else toast('点击画面继续环顾'); return true; }
    }
    const dz = displayedZone();
    if (e.code === 'KeyZ' && dz) {
      const list = dz.kind === 'basketball' ? ['free', 'timed', 'three', 'streak'] : ['free', 'penalty', 'grid', 'timed'];
      if (dz.kind === 'basketball') { const cur = list.indexOf(bball.mode); selectBasketMode(list[(cur + 1) % list.length]); }
      else { const cur = list.indexOf(soccer.mode); selectSoccerMode(list[(cur + 1) % list.length]); }
      return true;
    }
    if (e.code === 'KeyX' && dz && dz.kind === 'soccer') { setKeeper(!save.soccer.settings.keeper); toast('AI 守门员已' + (save.soccer.settings.keeper ? '开启' : '关闭'), 1400); return true; }
    if (e.code === 'KeyQ') return dropOrRelease();
    if (e.code === 'KeyT') return resetActiveBalls();
    return false;
  }
  function pointerDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || state.uiFree || e.pointerType === 'touch') return false;
    if (e.button === 0 && (heldBallId || soccer.controlledId)) { beginCharge('mouse'); return true; }
    if (e.button === 2 && soccer.controlledId) { passSoccer(); return true; }
    return false;
  }
  function pointerUp(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || e.pointerType === 'touch') return false;
    if (state.uiFree || e.type==='pointercancel') {cancelCharge();return false;}
    if (e.button === 0 && charge.active && charge.source === 'mouse') { releaseCharge(); return true; }
    return false;
  }
  function onPlayerReset() { endMatch("soccer");endMatch("basketball");
    cancelCharge();
    if (heldBallId) releaseHeldBasketball(true);
    if (soccer.controlledId) releaseSoccerControl(false);
    uiCollapsed = defaultCollapsed(); uiDirty = true;
  }
  function onPlayerTeleport() { endMatch("soccer");endMatch("basketball"); if (heldBallId) releaseHeldBasketball(true); if (soccer.controlledId) releaseSoccerControl(false); cancelCharge(); uiCollapsed = defaultCollapsed(); uiDirty = true; }
  function cancelAllInputs() { cancelCharge(); }
  function onVisibilityLost() { cancelCharge(); }

  function clickBind(el, fn) { if (!el) return; el.addEventListener('click', e => { fn(e); try { el.blur(); } catch (_) {} }); }
  clickBind(ui.collapse, () => { uiCollapsed = true; cancelCharge(); uiDirty = true; updateUI(); });
  clickBind(ui.open, () => { uiCollapsed = false; uiDirty = true; updateUI(); });
  clickBind(ui.reset, () => resetActiveBalls());
  for (const b of bbTabBtns) clickBind(b, () => selectBasketMode(b.dataset.bbmode));
  for (const b of fbTabBtns) clickBind(b, () => selectSoccerMode(b.dataset.smode));
  clickBind(ui.keeperToggle, () => setKeeper(!save.soccer.settings.keeper));
  for (const b of diffBtns) clickBind(b, () => setKeeperDifficulty(+b.dataset.diff));
  // Touch controls for held ball. Pointer events cover both real touch screens and Playwright touch taps.
  if (ui.tShoot) {
    let shootId=null;
    ui.tShoot.addEventListener('pointerdown', e => {
      if(shootId!==null||charge.active)return;
      if (!state.started || state.paused || state.mapOpen || state.helpOpen) return; e.preventDefault();
      shootId=e.pointerId;
      try { ui.tShoot.setPointerCapture(e.pointerId); } catch (_) {}
      ui.tShoot.classList.add('down'); beginCharge('touch');
    });
    const endTouch = e => { if(e.pointerId!==shootId)return;shootId=null; ui.tShoot.classList.remove('down'); if (e) { try { e.preventDefault(); } catch (_) {} } if (charge.active && charge.source === 'touch') { if(e.type==='pointerup')releaseCharge();else cancelCharge(); } };
    ui.tShoot.addEventListener('pointerup', endTouch); ui.tShoot.addEventListener('pointercancel', endTouch); ui.tShoot.addEventListener('lostpointercapture', endTouch);
    window.addEventListener('blur',()=>{shootId=null;ui.tShoot.classList.remove('down')});
    ui.tShoot.addEventListener('contextmenu', e => e.preventDefault());
  }
  clickBind(ui.tDrop, () => dropOrRelease());
  clickBind(ui.tPass, () => passSoccer());
  // Keep the touch label in sync with the current ball kind.
  function syncTouchLabels() {
    const label = heldBallId ? '投篮' : soccer.controlledId ? '射门' : '持球';
    if (ui.tShootLabel.textContent !== label) ui.tShootLabel.textContent = label;
    if (ui.tDrop) ui.tDrop.textContent = heldBallId ? '放下' : '放球';
    if (ui.tPass) ui.tPass.style.display = soccer.controlledId ? 'grid' : 'none';
  }

  /* ————————————————— 可测试 API（页面内 window.__game.sports） ————————————————— */
  function solveLaunch(origin, target, T, drag, g) {
    // Exact inverse of the fixed-step integrator used below: v <- (v - g*dt) * (1-drag*dt); p += v*dt.
    const n = Math.max(1, Math.round(T / FIXED)), dt = FIXED, a = 1 - drag * dt, an = Math.pow(a, n), S1 = a * (1 - an) / (1 - a);
    const vx = (target.x - origin.x) / (dt * S1), vz = (target.z - origin.z) / (dt * S1);
    const vy = ((target.y - origin.y) + g * dt * dt * a / (1 - a) * (n - S1)) / (dt * S1);
    return new THREE.Vector3(vx, vy, vz);
  }
  const debugApi = {
    // Launches the real physics ball from a chosen on-court point with a solved ballistic velocity aimed at a rim/board offset.
    launchBasket(hoopId, opts = {}) {
      const h = hoops.find(x => x.id === hoopId); if (!h) return { ok: false, error: 'no-hoop' };
      const mode = bball.mode, ses = bball.session;
      if (ses.roundOver) { bball.session = newBasketSession(mode); }
      cancelCharge(); if (heldBallId) releaseHeldBasketball(false);
      if (soccer.controlledId) releaseSoccerControl(false);
      let ball = opts.ballId ? ballMap.get(opts.ballId) : balls.find(b => b.kind === 'basketball' && b.zoneId === h.zoneId);
      if (!ball) ball = balls.find(b => b.kind === 'basketball');
      resetBallHome(ball);
      const dist = opts.dist ?? 4.6, lateral = opts.lateral ?? 0, time = Math.max(FIXED, Math.round((opts.time ?? Math.max(.68, dist / 6.2 + .25)) / FIXED) * FIXED);
      const origin = h.center.clone().addScaledVector(h.normal, dist).addScaledVector(h.right, lateral);
      origin.y = floorAtWorld(origin.x, origin.z) + (opts.height ?? 1.52);
      const target = h.center.clone().addScaledVector(h.right, opts.aimDx ?? 0).addScaledVector(UP, opts.aimDy ?? 0).addScaledVector(h.normal, -(opts.aimN ?? 0));
      const vel = solveLaunch(origin, target, time, .018, BB_G);
      const dHor = Math.hypot(origin.x - h.center.x, origin.z - h.center.z), actualThree = dHor >= 6.75;
      const counted = opts.counted !== false && !(mode === 'three' && !actualThree);
      const sh = { id: ++shotSeq, kind: 'basketball', mode, counted, invalidReason: counted ? '' : 'inside', origin: origin.clone(), hoopId: h.id, targetId: h.id, distance: dHor, startClock: clock, power: opts.power ?? .7, loftDeg: Math.asin(clamp(vel.y / vel.length(), -1, 1)) * RAD, speed: vel.length(), points: actualThree ? 3 : 2, touchedRim: false, touchedBoard: false, result: null, debug: true };
      ball.pos.copy(origin); ball.prevPos.copy(origin); ball.vel.copy(vel); ball.angVel.copy(h.right).multiplyScalar(opts.spin ?? .15); ball.state = 'flying'; ball.grounded = false; ball.outTime = 0; ball.restTime = 0; ball.shot = sh;
      ball.mesh.visible = true; ball.shadow.visible = true; ball.mesh.position.copy(ball.pos);
      if (counted) { ses.shots++; save.basketball.totals.shots++; if ((mode === 'timed' || mode === 'three') && !ses.started) { ses.started = true; ses.endsAt = clock + 60; } }
      uiDirty = true; updateUI();
      return { ok: true, ballId: ball.id, origin: origin.toArray(), target: target.toArray(), vel: vel.toArray(), time, counted, mode };
    },
    launchSoccer(goalId, opts = {}) {
      const goal = GOAL_BY_ID[goalId]; if (!goal) return { ok: false, error: 'no-goal' };
      const mode = soccer.mode, ses = soccer.session;
      if (ses.roundOver) return { ok: false, error: 'round-over' };
      cancelCharge(); if (heldBallId) releaseHeldBasketball(false);
      let ball = soccer.controlledId ? ballMap.get(soccer.controlledId) : balls.find(b => b.kind === 'soccer');
      if (!ball) return { ok: false, error: 'no-ball' };
      if (ball.shot && !ball.shot.result) return { ok: false, error: 'shot-pending' };
      if (soccer.controlledId) releaseSoccerToShot(ball); else ball.testReset = true;
      resetBallHome(ball);
      const dist = opts.dist ?? 9, lateral = opts.lateral ?? 0, time = Math.max(FIXED, Math.round((opts.time ?? Math.max(.38, dist / (opts.pace ?? 15))) / FIXED) * FIXED);
      const origin = new THREE.Vector3(goal.mouthX - goal.dir * dist, 0, goal.wz + lateral * goal.dir);
      origin.y = goal.floor + ball.radius + (opts.height ?? .04);
      const target = new THREE.Vector3(goal.mouthX + goal.dir * .12, goal.floor + (opts.aimHeight ?? .7), goal.wz + (opts.aimLateral ?? 0) * goal.dir);
      const vel = solveLaunch(origin, target, time, .038, FB_G);
      ball.pos.copy(origin); ball.prevPos.copy(origin); ball.vel.copy(vel); ball.angVel.set(-vel.z, 0, vel.x).multiplyScalar(.3 / ball.radius); ball.state = 'flying'; ball.grounded = false; ball.restTime = 0; ball.outTime = 0; ball.shot = null;
      registerSoccerRelease(ball, goal, { counted: true, power: opts.power ?? .6, loftDeg: Math.asin(clamp(vel.y / vel.length(), -1, 1)) * RAD, speed: vel.length(), debug: true });
      ball.shot.debug = true;
      if (save.soccer.settings.keeper) predictKeeperShot(goal, origin, vel);
      sfx('kick', origin, .9); uiDirty = true; updateUI();
      return { ok: true, ballId: ball.id, origin: origin.toArray(), target: target.toArray(), vel: vel.toArray(), time, goalId, mode };
    },
    placePlayer(gx, gy, headingDeg = 0, pitch = .15) { setPlayer(gx, gy, headingDeg, pitch); }
  };

  // Public state snapshot (JSON-safe). Used by the in-page playtest suite and useful for QA in DevTools.
  function snapshot() {
    const z = displayedZone();
    return {
      clock, active: { zone: z ? z.id : null, inside: insideZoneId, collapsed: uiCollapsed },
      heldBallId, controlledBallId: soccer.controlledId, charging: charge.active, chargePower: charge.active ? currentPower(performance.now()) : 0,
      heldLocal: heldRig.visible ? heldBallMesh.position.toArray().map(v => +v.toFixed(3)) : null,
      basketball: { mode: bball.mode, ...bball.session, best: save.basketball.best[bball.mode], totals: { ...save.basketball.totals } },
      soccer: { mode: soccer.mode, targetGoalId: soccer.targetGoalId, ...soccer.session, gridResults: soccer.session.gridResults.map(r => ({ ...r })), best: save.soccer.best[soccer.mode], totals: { ...save.soccer.totals }, keeper: save.soccer.settings.keeper, keeperOn: save.soccer.settings.keeper, difficulty: save.soccer.settings.difficulty, goalKeeperPositions: goals.map(g => ({ id: g.id, wz: g.keeper.wz, active: g.keeper.active, visible: g.keeper.root.visible })) },
      aim: aimTarget ? { kind: aimTarget.kind, visible: aimVisible, target: aimTarget.target.id || aimTarget.target.mouthX, point: aimTarget.point.toArray(), dx: aimTarget.dx, dy: aimTarget.dy } : null,
      balls: balls.map(b => ({ id: b.id, kind: b.kind, zone: b.zoneId, number: b.index + 1, state: b.state, visible: b.mesh.visible, x: +b.pos.x.toFixed(3), y: +b.pos.y.toFixed(3), gy: +(-b.pos.z).toFixed(3), vx: +b.vel.x.toFixed(3), vy: +b.vel.y.toFixed(3), vgz: +(-b.vel.z).toFixed(3), spin: +b.angVel.length().toFixed(2), grounded: b.grounded, shot: b.shot ? { id: b.shot.id, kind: b.shot.kind, result: b.shot.result, counted: b.shot.counted, touchedRim: !!b.shot.touchedRim, touchedBoard: !!b.shot.touchedBoard, style: b.shot.style || null, hoopId: b.shot.hoopId || b.shot.actualGoalId || null, crossCell: b.shot.crossCell ?? null, frame: !!b.shot.hitFrame } : null, returnAt: +b.returnAt.toFixed(2) })).map(b => b),
      hoops: hoops.map(h => ({ id: h.id, zone: h.zoneId, center: [+h.center.x.toFixed(3), +h.center.y.toFixed(3), +(-h.center.z).toFixed(3)], normals: [+h.normal.x.toFixed(3), 0, +(-h.normal.z).toFixed(3)], netAmp: +h.net.amp.toFixed(3), netActive: h.net.active })),
      goals: goals.map(g => ({ id: g.id, mouthX: g.mouthX, dir: g.dir, backX: g.backX, centerY: g.centerY, zL: g.zL, zR: g.zR, floor: g.floor, height: g.height, halfW: g.halfW, netAmp: +g.netAmp.toFixed(3), netActive: g.netActive })),
      stats: { ...stat }, saved: { basketball: JSON.parse(JSON.stringify(save.basketball)), soccer: JSON.parse(JSON.stringify(save.soccer)) },
      ui: { panelShown: ui.panel.classList.contains('show'), aimShown: ui.aim.classList.contains('show'), hudMode: ui.hudMode.textContent, hudScore: ui.hudScore.textContent, hudAim: ui.hudAim.textContent, sub: ui.sub.textContent, best: ui.best.textContent, power: ui.powerVal.textContent }
    };
  }

  const api = {
    update, handleKeyDown, pointerDown, pointerUp, pickupInfo, tryPickup, dropOrRelease, resetActiveBalls,
    selectBasketMode, selectSoccerMode, setKeeper, setKeeperDifficulty,
    beginCharge, cancelCharge, releaseCharge, currentPower, shootBasketball, shootSoccer, passSoccer,
    onPlayerReset, onPlayerTeleport, cancelAllInputs, onVisibilityLost,
    get state() { syncTouchLabels(); return snapshot(); },
    get playingSport(){
      return !!(heldBallId || soccer.controlledId || balls.some(b=>b.shot&&!b.shot.result||b.returnAction==='autoControl') ||
        (insideZoneId==='field' ? soccer.mode!=='free'&&!soccer.session.roundOver : insideZoneId&&bball.mode!=='free'&&!bball.session.roundOver));
    },
    get heldBallId() { return heldBallId; }, get controlledBallId() { return soccer.controlledId; },
    get zones() { return ZONES.map(z => ({ id: z.id, kind: z.kind, name: z.name, x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1, floor: z.floor })); },
    get hoops() { return hoops; }, get goals() { return goals; }, get balls() { return balls; },
    simulate(seconds) { let left = Math.max(0, seconds); while (left > 1e-9) { const d = Math.min(FIXED, left); stepFixed(d); left -= d; } uiDirty = true; updateUI(); return snapshot(); },
    recomputeUI() { uiDirty = true; updateUI(); return snapshot(); },
    debug: debugApi,
    releaseSoccerControl, releaseHeldBasketball, recoverBall, recallBalls,
    get _internals() { return { staticBoxes, ZONES, HOOP_DEFS, GOALS: goals.map(g => ({ id: g.id, mouthX: g.mouthX, dir: g.dir })) }; }
  };

  // initial sync
  uiDirty = true; updateZoneState(); updateUI(); updateBallVisuals(0, performance.now(), false); syncTouchLabels();
  window.addEventListener('pagehide', () => { if (saveDirty) persist(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveDirty) persist(true); });
  // Refresh labels when the ball kind changes, even on frames with no UI state change.

  return api;
}
