import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* =====================================================================
   学府校区 · 丧尸危机（基于实景五版）
   ---------------------------------------------------------------------
   - 沿用第四版已校正的校园地图、玩家碰撞与全部探索/篮球/足球功能。
   - 本模块只新增：丧尸 AI、波次、枪械/弹药/手榴弹/啤酒瓶/撬棍、HUD。
   - 所有模型、贴图、音效均为运行时程序生成，不依赖外部资源。
   ===================================================================== */

const DEG = Math.PI / 180, RAD = 180 / Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b = 0) => b + Math.random() * (a - b);
const SAVE_KEY = 'xuefu-zombie-v1';

const AMMO = {
  '9mm': { name: '9mm  pistol 弹药', short: '9mm', color: 0xe3bd6a, amount: 30, css: '#e3bd6a' },
  '12g': { name: '12G 霰弹', short: '12G', color: 0xc7503e, amount: 12, css: '#e07b63' },
  '556': { name: '5.56 步枪弹', short: '5.56', color: 0x7cb58a, amount: 30, css: '#93cf9d' },
  '762': { name: '7.62 狙击弹', short: '7.62', color: 0xa992d0, amount: 10, css: '#b7a4dd' },
};

const WEAPONS = {
  crowbar: { kind: 'melee', order: 0, name: '红色撬棍', short: '撬棍', typeLabel: '近战 · 挥击可命中多个丧尸', damage: 62, interval: .52, range: 2.5, arcDot: .50, head: 1.45, hint: '左键挥击 · 击退丧尸' },
  pistol: { kind: 'gun', order: 1, name: '9mm 学府哨兵', short: '哨兵手枪', typeLabel: '半自动手枪 · 9mm', ammo: '9mm', mag: 12, reserve: 24, damage: 36, interval: .24, auto: true, spread: .013, range: 75, pellets: 1, reload: 1.1, recoil: .015, kick: .52, head: 2.2, hint: '弹匣 12 发 · 9mm' },
  smg: { kind: 'gun', order: 2, name: '北庭疾风 · 冲锋枪', short: '疾风冲锋枪', typeLabel: '全自动冲锋枪 · 9mm', ammo: '9mm', mag: 24, reserve: 48, damage: 19, interval: .078, auto: true, spread: .028, range: 58, pellets: 1, reload: 1.45, recoil: .008, kick: .32, head: 1.8, hint: '按住左键连射 · 9mm' },
  shotgun: { kind: 'gun', order: 3, name: '德文守门员 · 霰弹枪', short: '守门员霰弹枪', typeLabel: '泵动霰弹枪 · 12G', ammo: '12g', mag: 6, reserve: 12, damage: 15, interval: .78, auto: false, spread: .11, range: 34, pellets: 8, reload: 1.75, recoil: .05, kick: 1.3, head: 1.5, hint: '8 颗弹丸 · 近战之王 · 12G' },
  rifle: { kind: 'gun', order: 4, name: '回字楼卫士 · 突击步枪', short: '卫士步枪', typeLabel: '全自动步枪 · 5.56', ammo: '556', mag: 30, reserve: 60, damage: 25, interval: .105, auto: true, spread: .024, range: 95, pellets: 1, reload: 1.65, recoil: .017, kick: .48, head: 2.1, hint: '30 发全自动 · 5.56' },
  sniper: { kind: 'gun', order: 5, name: '钟楼之眼 · 狙击步枪', short: '钟楼狙击枪', typeLabel: '栓动狙击枪 · 7.62', ammo: '762', mag: 5, reserve: 10, damage: 190, interval: 1.25, auto: false, spread: .0025, range: 180, pellets: 1, reload: 2.1, recoil: .065, kick: 1.6, head: 3, hint: '高伤害 · 爆头 3 倍 · 7.62' },
  grenade: { kind: 'throw', order: 6, name: '手榴弹', short: '手榴弹', typeLabel: '抛掷 · 2.2 秒引信 · 大范围爆炸', hint: '左键抛出 · 约 2.2 秒后爆炸' },
  bottle: { kind: 'throw', order: 7, name: '学府啤酒瓶', short: '啤酒瓶', typeLabel: '抛掷 · 撞击即碎 · 范围伤害与眩晕', hint: '左键抛出 · 击中立刻碎裂' },
};
const ORDER = ['crowbar', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'grenade', 'bottle'];
for (const [id, def] of Object.entries(WEAPONS)) def.id = id;

const GUN_TYPES = {
  walker: { label: '游荡者', hp: 68, speed: 1.5, damage: 10, scale: 1, reach: 1.2, atkCd: 1.08, score: 100, shirt: 0x425a4e, pants: 0x28313a, skin: 0x7d9b6d, eye: 0xff4c2d },
  runner: { label: '疾行者', hp: 44, speed: 2.75, damage: 8, scale: .93, reach: 1.08, atkCd: .76, score: 150, shirt: 0x6e5a31, pants: 0x322c2a, skin: 0x9a9b62, eye: 0xff7038 },
  brute: { label: '巨躯者', hp: 235, speed: 1.08, damage: 22, scale: 1.36, reach: 1.42, atkCd: 1.36, score: 420, shirt: 0x5b2e28, pants: 0x252025, skin: 0x8f755e, eye: 0xff2c1f },
  fat: { label: '中胖子', hp: 165, speed: 1.32, damage: 16, scale: 1.24, reach: 1.4, atkCd: 1.24, score: 330, shirt: 0x4d5159, pants: 0x2d2830, skin: 0xb29170, eye: 0xff6a2b, fat: true, bigFat: false },
  bigfat: { label: '大胖子', hp: 330, speed: 1.02, damage: 28, scale: 1.63, reach: 1.62, atkCd: 1.5, score: 720, shirt: 0x593d3a, pants: 0x262024, skin: 0xa68669, eye: 0xff3b22, fat: true, bigFat: true },
  littlefat: { label: '坤子', hp: 42, speed: 1.0, damage: 4, scale: .78, reach: 1.02, atkCd: 1.55, score: 80, shirt: 0x4a5770, pants: 0x27313f, skin: 0xb99a7b, eye: 0xffa23c, fat: true, bigFat: false, littleFat: true },
};
const WAVES = [
  { title: '课间骚动', total: 8, maxAlive: 5, interval: .9, mix: { walker: 1 } },
  { title: '走廊回响', total: 12, maxAlive: 7, interval: .8, mix: { walker: .7, runner: .3 } },
  { title: '操场合围', total: 16, maxAlive: 9, interval: .72, mix: { walker: .56, runner: .32, brute: .12 } },
  { title: '暮色逼近', total: 21, maxAlive: 10, interval: .65, mix: { walker: .48, runner: .38, brute: .14 }, specials: { 3: 'fat', 8: 'fat', 13: 'fat', 18: 'fat' } },
  { title: '终局 · 学府突围', total: 26, maxAlive: 12, interval: .58, mix: { walker: .43, runner: .39, brute: .18 }, specials: { 0: 'bigfat', 6: 'fat', 11: 'bigfat', 16: 'fat', 21: 'bigfat', 24: 'fat' } },
];

const BOUND = { x0: -112, x1: 118, y0: -120, y1: 142 };
const PICKUP_RANGE = 2.35;

function makeLabelTexture(text, color) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
  const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 112);
  g.fillStyle = 'rgba(7,24,18,.82)'; g.strokeStyle = color || '#f0d590'; g.lineWidth = 4;
  const r = 24; g.beginPath(); g.moveTo(r + 5, 8); g.arcTo(505, 8, 505, 104, r); g.arcTo(505, 104, 7, 104, r); g.arcTo(7, 104, 7, 8, r); g.arcTo(7, 8, 505, 8, r); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff4d4'; g.font = 'bold 48px "Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 56);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
function makeGlowTexture(inner = 'rgba(255,220,150,1)', outer = 'rgba(255,170,90,0)') {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, inner); gr.addColorStop(.4, inner.replace(/[\d.]+\)$/, '.6)')); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createCampusZombies(ctx) {
  const { scene, camera, renderer, state, IS_TOUCH, els, ground, surface, colliders, getPlayer, setPlayer, initAudio, showBanner, toast, requestLock, requestRelock, addRecoil, clearInputs, pauseGame, resumeGame } = ctx;
  const sports = ctx.sports;
  const D = window.__GAME__;

  /* ————————————————— 存档 ————————————————— */
  let saved = { bestWave: 0, bestKills: 0, totalKills: 0, bestScore: 0, runs: 0 };
  try { const x = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (x && typeof x === 'object') saved = { ...saved, ...x }; } catch (_) {}
  function persistSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (_) {} }

  /* ————————————————— 状态 ————————————————— */
  const S = {
    time: 0, wave: 1, waveActive: false, waveTotal: 0, spawned: 0, spawnRemaining: 0, maxAlive: 5, spawnT: 0, intermission: 7.0, waveTitle: WAVES[0].title,
    kills: 0, headshots: 0, score: 0, health: 100, maxHealth: 100, lastHurt: -99, hurtFlash: 0, camShake: 0, hitFlash: 0, hitHead: 0,
    owned: new Set(), mag: {}, reserve: {}, hasCrowbar: false, counts: { grenade: 0, bottle: 0 }, current: null, lastGun: null, lastMelee: null,
    reload: null, fireCooldown: 0, trigger: false, touchFire: false, recoil: 0, muzzle: 0, muzzleId: null, shotCount: 0, hitCount: 0, headCount: 0,
    spread: 0, sport:false, resumeDelay:0, dead: false, passive: false, victory: false, startedOnce: false, ended: false,
    ads: false, adsBlend: 0, hitDir: 0,
    lootSeed: 0, lootLayout: [], openingSpawned: false,
    pickups: [], zombies: [], tracers: [], projectiles: [], blasts: [], particles: [], floaters: [], shells: [], suppliesGiven: 0,
  };
  const rng = () => Math.random();

  /* ————————————————— 碰撞索引（用于丧尸/子弹，不改玩家 colliders） ————————————————— */
  const grid = new Map();
  const cell = (i, j) => (i + 256) * 1024 + (j + 256);
  for (const c of colliders || []) {
    for (let i = Math.floor((c.x0 - .6) / 5); i <= Math.floor((c.x1 + .6) / 5); i++)
      for (let j = Math.floor((c.y0 - .6) / 5); j <= Math.floor((c.y1 + .6) / 5); j++) {
        const k = cell(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c);
      }
  }
  function freeAt(x, y, floor, rad = .32) {
    if (!(x >= BOUND.x0 && x <= BOUND.x1 && y >= BOUND.y0 && y <= BOUND.y1)) return false;
    let f; try { f = surface(x, y, floor); } catch (_) { return false; }
    if (!Number.isFinite(f) || Math.abs(f - floor) > .36) return false;
    const arr = grid.get(cell(Math.floor(x / 5), Math.floor(y / 5)));
    if (!arr) return true;
    for (const c of arr) {
      if (c.h != null && (floor + .16 >= c.h || floor + 1.74 <= c.b)) continue;
      const dx = Math.max(c.x0 - x, 0, x - c.x1), dy = Math.max(c.y0 - y, 0, y - c.y1);
      if (dx * dx + dy * dy < rad * rad) return false;
    }
    return true;
  }
  function floorAt(x, y) { let g = 0; try { g = ground(x, y); return surface(x, y, g); } catch (_) { return g || 0; } }
  function findFreeNear(x0, y0, floor, r0 = 0, r1 = 3, rad = .3) {
    if (r0 <= 0 && freeAt(x0, y0, floor, rad)) return [x0, y0];
    for (let r = Math.max(.35, r0 || .35); r <= r1; r += .38) {
      for (let a = 0; a < TAU; a += TAU / 12) { const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; if (freeAt(x, y, floor, rad)) return [x, y]; }
    }
    return null;
  }
  function isVisibleHeld() { return !!(sports && (sports.playingSport || sports.heldBallId || sports.controlledBallId)); }

  /* ————————————————— 共享材质/几何 ————————————————— */
  const matCache = new Map(), sharedMaterials = new WeakSet();
  function mat(color, rough = .65, metal = .25, opts = {}) {
    const key = color + '|' + rough + '|' + metal + '|' + JSON.stringify(opts);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...opts });
    matCache.set(key, m); sharedMaterials.add(m); return m;
  }
  function part(parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
  }
  const box = (p, w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0, rough = .55, metal = .45) => part(p, new THREE.BoxGeometry(w, h, d), mat(color, rough, metal), x, y, z, rx, ry, rz);
  const cyl = (p, r, len, color, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, rough = .45, metal = .6, radial = 10) => part(p, new THREE.CylinderGeometry(r, r, len, radial), mat(color, rough, metal), x, y, z, rx, ry, rz);
  const sph = (p, r, color, x, y, z, sx = 1, sy = 1, sz = 1, rough = .6, metal = .2) => { const m = part(p, new THREE.SphereGeometry(r, 12, 8), mat(color, rough, metal), x, y, z); m.scale.set(sx, sy, sz); return m; };

  /* ————————————————— 武器模型（朝向 -Z；圆角、金属/木纹、瞄具与贴花细化） ————————————————— */
  function rbox(p, w, h, d, r, color, x, y, z, rx = 0, ry = 0, rz = 0, rough = .5, metal = .55) {
    const rr = Math.min(r, Math.min(w, h, d) * .48);
    return part(p, new RoundedBoxGeometry(w, h, d, 3, rr), mat(color, rough, metal), x, y, z, rx, ry, rz);
  }
  function capsule(p, r, len, color, x, y, z, rx = 0, ry = 0, rz = 0, rough = .55, metal = .35) {
    return part(p, new THREE.CapsuleGeometry(r, len, 4, 10), mat(color, rough, metal), x, y, z, rx, ry, rz);
  }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function woodMaterial(base, dark, light, seed = 1) {
    const tex = canvasTex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, light); gr.addColorStop(.45, base); gr.addColorStop(1, dark); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { const y = (i * 17 + seed * 29) % h; g.strokeStyle = i % 3 ? 'rgba(40,17,7,.16)' : 'rgba(255,196,126,.12)'; g.lineWidth = i % 4 === 0 ? 2 : 1; g.beginPath(); for (let x = -4; x <= w + 4; x += 8) { const yy = y + Math.sin(x * .035 + i * 2.7 + seed) * 4 + Math.sin(x * .085 + i) * 1.3; x === -4 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
      g.fillStyle = 'rgba(18,8,3,.16)'; g.beginPath(); g.ellipse(w * .72, h * .28, 18, 5, .25, 0, TAU); g.fill();
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.2, 1.8);
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .56, metalness: .05, color: 0xffffff }); sharedMaterials.add(m); return m;
  }
  const woodWarm = woodMaterial('#7a4b2b', '#3c2011', '#a66a3c', 2), woodDeep = woodMaterial('#54331f', '#28140b', '#8b5732', 5);
  const decalCache = new Map();
  function addDecal(parent, text, color = '#efe0bf', w = .16, h = .035, x = 0, y = 0, z = 0, ry = 0, rx = 0) {
    const key = text + '|' + color + '|' + w + '|' + h;
    if (!decalCache.has(key)) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 128); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = text.length > 12 ? 'bold 48px Arial' : 'bold 66px "Arial Black",Arial'; g.fillText(text, 256, 67);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); sharedMaterials.add(material); decalCache.set(key, material);
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), decalCache.get(key)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m;
  }
  function gunFlash(g, y, z, r = .095, stretch = 1.7) { const f = sph(g, r, 0xffe5a0, 0, y, z, .72, .72, stretch, .25, .05); f.material = mat(0xffe6a2, .25, .05, { emissive: 0xffc55c, emissiveIntensity: 4 }); const c = new THREE.Mesh(new THREE.ConeGeometry(r * .72, r * 2.2, 8, 1, true), mat(0xffd58a, .3, .1, { emissive: 0xffb63f, emissiveIntensity: 3, transparent: true, opacity: .85, depthWrite: false })); c.position.set(0, y, z - r * 1.1); c.rotation.x = -Math.PI / 2; f.add(c); f.visible = false; return f; }

  function buildWeaponModel(id) {
    const g = new THREE.Group(); g.userData.weaponId = id;
    const PI = Math.PI;
    if (id === 'pistol') {
      // 套筒座 / 防尘盖 / 下导轨
      rbox(g, .142, .062, .33, .019, 0x293338, 0, .03, -.04, 0, 0, 0, .5, .58);
      rbox(g, .078, .026, .265, .008, 0x1a2226, 0, -.014, -.16, 0, 0, 0, .44, .72);
      for (const z of [-.235, -.19, -.145]) box(g, .079, .011, .022, 0x283338, 0, -.026, z, 0, 0, 0, .45, .7);
      // 套筒（后部防滑纹 + 抛壳窗）
      rbox(g, .144, .088, .39, .024, 0x5b6872, 0, .096, -.07, 0, 0, 0, .28, .86);
      rbox(g, .070, .018, .30, .006, 0x768590, 0, .146, -.075, 0, 0, 0, .25, .88);
      rbox(g, .136, .038, .08, .012, 0x3c474e, 0, .067, -.243, 0, 0, 0, .34, .8);
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) rbox(g, .0055, .064, .012, .002, 0x1d272c, sx * .073, .093, .034 + i * .021, 0, 0, 0, .5, .65);
      rbox(g, .008, .032, .135, .004, 0x0c1317, .074, .115, -.03, 0, 0, 0, .45, .6);
      // 枪管、枪口套与复进杆
      cyl(g, .028, .30, 0x1d252a, 0, .099, -.31, PI / 2, 0, 0, .28, .88, 14);
      cyl(g, .035, .055, 0x73818a, 0, .099, -.443, PI / 2, 0, 0, .26, .95, 14);
      cyl(g, .021, .012, 0x040809, 0, .099, -.472, PI / 2, 0, 0, .9, .1, 12);
      cyl(g, .014, .31, 0x46535b, 0, .058, -.30, PI / 2, 0, 0, .32, .82, 10);
      cyl(g, .011, .055, 0xa99877, -.035, .061, -.34, PI / 2, 0, 0, .32, .8, 8);
      // 握把（防滑纹木片、螺丝、弹匣底座）
      rbox(g, .112, .262, .155, .035, 0x1a2024, 0, -.112, .073, .24, 0, 0, .78, .12);
      for (const sx of [-1, 1]) { rbox(g, .012, .205, .12, .008, 0x5a3b24, sx * .059, -.117, .07, .24, 0, 0, .7, .04); for (let i = 0; i < 4; i++) box(g, .007, .01, .09, 0x24130a, sx * .065, -.08 - i * .03, .062 + i * .007, .24, 0, 0, .85, .05); }
      for (const sx of [-1, 1]) cyl(g, .008, .009, 0xbaaa85, sx * .064, -.085, .068, 0, 0, PI / 2, .3, .8, 8);
      rbox(g, .103, .038, .11, .013, 0x262f34, 0, -.233, .09, .24, 0, 0, .5, .7);
      // 扳机护圈 / 扳机 / 击锤 / 保险 / 空仓挂机
      part(g, new THREE.TorusGeometry(.052, .008, 6, 18), mat(0x1b2225, .4, .8), 0, -.006, -.006, 0, PI / 2, 0);
      box(g, .018, .055, .012, 0x343e43, 0, 0, .008, .22, 0, 0, .5, .7);
      rbox(g, .034, .075, .046, .01, 0x2c363b, 0, .145, .122, -.38, 0, 0, .36, .78);
      box(g, .026, .022, .06, 0x2a3439, -.073, .109, -.118, 0, 0, 0, .4, .7);
      sph(g, .012, 0xc4422d, -.077, .085, -.085, 1, 1, .55, .4, .1);
      for (const sx of [-1, 1]) box(g, .024, .033, .024, 0x1a2125, sx * .031, .156, .096, 0, 0, 0, .55, .5);
      box(g, .016, .03, .035, 0x1a2125, 0, .148, -.35, 0, 0, 0, .55, .5);
      sph(g, .008, 0x89e5b3, 0, .168, -.35, 1, 1, 1, .3, .1);
      addDecal(g, 'SENTINEL 9mm', '#e7d9b0', .16, .03, -.0735, .093, -.10, -PI / 2);
      g.add(gunFlash(g, .099, -.50, .085, 1.7));
    } else if (id === 'smg') {
      // 机匣、下机匣、护木
      rbox(g, .154, .145, .45, .025, 0x303b42, 0, .025, -.11, 0, 0, 0, .42, .72);
      rbox(g, .139, .10, .34, .022, 0x212a2f, 0, -.087, -.075, 0, 0, 0, .48, .6);
      rbox(g, .132, .112, .32, .032, 0x29343a, 0, .02, -.35, 0, 0, 0, .47, .58);
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) rbox(g, .007, .03, .045, .004, 0x0e171b, sx * .067, .035, -.26 - i * .055, 0, 0, 0, .8, .2);
      rbox(g, .055, .024, .55, .008, 0x1b2429, 0, .119, -.1, 0, 0, 0, .44, .65);
      for (let i = 0; i < 11; i++) box(g, .056, .008, .014, 0x344248, 0, .136, -.32 + i * .044, 0, 0, 0, .35, .7);
      // 枪管 + 枪口制退器 + 准星环
      cyl(g, .026, .42, 0x1a2227, 0, .04, -.58, PI / 2, 0, 0, .28, .88, 14);
      cyl(g, .038, .105, 0x56636b, 0, .04, -.79, PI / 2, 0, 0, .28, .9, 14);
      cyl(g, .026, .018, 0x050a0c, 0, .04, -.845, PI / 2, 0, 0, .8, .1, 12);
      for (const z of [-.765, -.81]) cyl(g, .040, .008, 0x181f23, 0, .04, z, PI / 2, 0, 0, .55, .45, 14);
      part(g, new THREE.TorusGeometry(.043, .009, 6, 18), mat(0x1d262b, .4, .78), 0, .041, -.60, 0, 0, 0);
      box(g, .007, .065, .01, 0x1a2226, 0, .105, -.59, 0, 0, 0, .5, .65);
      // 弯曲弹匣（两段圆角盒 + 底板）
      rbox(g, .09, .22, .135, .024, 0x1b2429, 0, -.165, -.045, .10, 0, 0, .6, .35);
      rbox(g, .09, .15, .13, .024, 0x1b2429, 0, -.318, -.075, .26, 0, 0, .6, .35);
      rbox(g, .10, .035, .15, .012, 0x344147, 0, -.397, -.105, .26, 0, 0, .52, .65);
      // 握把 / 扳机 / 护圈
      rbox(g, .089, .23, .122, .025, 0x171d21, 0, -.155, .11, .28, 0, 0, .78, .12);
      for (let i = 0; i < 4; i++) box(g, .092, .012, .02, 0x0e1215, 0, -.10 - i * .03, .085 + i * .007, .28, 0, 0, .9, .05);
      part(g, new THREE.TorusGeometry(.055, .008, 6, 18), mat(0x20292d, .4, .75), 0, -.035, -.012, 0, PI / 2, 0);
      box(g, .017, .055, .012, 0x3c494e, 0, -.025, .003, .22, 0, 0, .5, .7);
      // 枪托
      cyl(g, .039, .19, 0x222b30, 0, .045, .255, PI / 2, 0, 0, .36, .78, 12);
      rbox(g, .11, .135, .29, .028, 0x283338, 0, .02, .30, 0, 0, 0, .48, .6);
      rbox(g, .12, .18, .055, .018, 0x13181b, 0, -.005, .455, 0, 0, 0, .72, .18);
      rbox(g, .085, .075, .20, .022, 0x2d3b40, 0, .09, .305, 0, 0, 0, .55, .35);
      // 拉机柄、快慢机、销钉
      cyl(g, .012, .075, 0x83939a, .097, .065, -.18, 0, 0, PI / 2, .32, .8, 10);
      sph(g, .022, 0x1b2226, .14, .065, -.18, 1, 1, 1, .5, .3);
      box(g, .012, .016, .045, 0xb84032, -.075, .052, .015, 0, 0, 0, .45, .3);
      for (const z of [-.02, .075]) for (const sx of [-1, 1]) cyl(g, .009, .006, 0x9a9e9b, sx * .073, -.04, z, 0, 0, PI / 2, .35, .75, 8);
      addDecal(g, 'NORTHWIND 9mm', '#e5d4a9', .18, .03, -.0775, .026, -.18, -PI / 2);
      g.add(gunFlash(g, .04, -.865, .09, 1.9));
    } else if (id === 'shotgun') {
      // 上下双管（枪管 + 弹仓管）
      cyl(g, .035, 1.03, 0x1c242a, 0, .083, -.45, PI / 2, 0, 0, .26, .88, 16);
      cyl(g, .028, .76, 0x2a3439, 0, -.005, -.32, PI / 2, 0, 0, .34, .82, 14);
      for (const z of [-.35, -.455, -.56, -.73]) cyl(g, .041, .018, 0x141c20, 0, .083, z, PI / 2, 0, 0, .4, .75, 14);
      cyl(g, .041, .09, 0x2b353a, 0, .083, -.995, PI / 2, 0, 0, .4, .8, 14);
      cyl(g, .028, .012, 0x040809, 0, .083, -1.042, PI / 2, 0, 0, .85, .1, 14);
      for (const z of [-.46, -.68]) part(g, new THREE.TorusGeometry(.038, .010, 6, 18), mat(0x202a2f, .4, .7), 0, .083, z, 0, 0, 0);
      // 机匣
      rbox(g, .15, .132, .35, .025, 0x2b353b, 0, .024, -.06, 0, 0, 0, .36, .78);
      rbox(g, .11, .065, .16, .016, 0x3f4c53, 0, .105, -.03, 0, 0, 0, .3, .82);
      rbox(g, .009, .035, .125, .004, 0x0b1215, .077, .09, -.055, 0, 0, 0, .55, .5);
      // 木质护木 / 泵动前握把
      rbox(g, .142, .105, .27, .032, 0x5b422d, 0, .002, -.36, 0, 0, 0, .6, .05).material = woodWarm;
      rbox(g, .132, .085, .26, .028, 0x5b422d, 0, -.04, -.36, 0, 0, 0, .6, .05).material = woodWarm;
      for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) rbox(g, .007, .078, .015, .004, 0x2e1a0e, sx * .072, -.035, -.28 - i * .045, 0, 0, 0, .8, .05);
      // 木质枪托（独立贴图）+ 橡胶托底
      const stock = rbox(g, .14, .205, .56, .045, 0xffffff, 0, -.092, .27, -.13, 0, 0, .6, .05); stock.material = woodDeep;
      const comb = rbox(g, .11, .075, .27, .03, 0xffffff, 0, .01, .09, -.1, 0, 0, .6, .05); comb.material = woodWarm;
      rbox(g, .15, .235, .055, .02, 0x131719, 0, -.13, .575, -.13, 0, 0, .78, .06);
      for (let i = 0; i < 3; i++) box(g, .152, .012, .03, 0x24292b, 0, -.09 - i * .05, .58, -.13, 0, 0, .85, .05);
      // 扳机护圈 / 扳机 / 击锤
      part(g, new THREE.TorusGeometry(.056, .008, 6, 18), mat(0x1e272a, .4, .78), 0, -.055, .045, 0, PI / 2, 0);
      box(g, .018, .06, .014, 0x7b5c3e, 0, -.045, .05, .22, 0, 0, .45, .25);
      rbox(g, .037, .065, .045, .01, 0x303b41, 0, .115, .10, -.4, 0, 0, .36, .78);
      // 顶部导轨与珠状准星
      rbox(g, .05, .022, .38, .008, 0x1a2227, 0, .143, -.09, 0, 0, 0, .48, .6);
      for (let i = 0; i < 8; i++) box(g, .054, .008, .014, 0x354148, 0, .158, -.24 + i * .043, 0, 0, 0, .36, .7);
      sph(g, .015, 0xd4ad63, 0, .132, -.9, 1, 1, 1, .25, .7);
      box(g, .018, .032, .03, 0x1e272b, 0, .128, -.84);
      // 机匣左侧 5 发备用霰弹（红壳 + 铜底）
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) { const z = -.02 + i * .05; cyl(g, .019, .075, 0xa33c2d, sx * .084, .105 - i * .033, z, 0, 0, 0, .52, .15, 10); cyl(g, .022, .02, 0xb69a53, sx * .084, .065 - i * .033, z, 0, 0, 0, .25, .78, 10); }
      addDecal(g, '12 GAUGE', '#e5d7b4', .14, .028, -.0775, .028, -.11, -PI / 2);
      g.add(gunFlash(g, .083, -1.055, .13, 2.1));
    } else if (id === 'rifle') {
      // 上下机匣
      rbox(g, .14, .108, .43, .022, 0x2b353b, 0, .066, -.05, 0, 0, 0, .35, .8);
      rbox(g, .132, .10, .30, .022, 0x1c2429, 0, -.045, -.08, 0, 0, 0, .42, .72);
      rbox(g, .012, .04, .13, .005, 0x070d10, .073, .095, -.06, 0, 0, 0, .55, .55);
      box(g, .03, .042, .06, 0x344148, .077, .06, .07, 0, 0, .2, .35, .75);
      addDecal(g, 'GUARDIAN 5.56', '#e8d7ae', .18, .03, -.0735, .034, -.1, -PI / 2);
      // 护木（顶部连续导轨 + 两侧散热槽）
      rbox(g, .121, .122, .37, .032, 0x1e272b, 0, .056, -.4, 0, 0, 0, .42, .65);
      for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) rbox(g, .006, .032, .056, .005, 0x0a1215, sx * .061, .054, -.25 - i * .055, 0, 0, 0, .75, .15);
      rbox(g, .054, .025, .77, .009, 0x1a2226, 0, .128, -.31, 0, 0, 0, .42, .62);
      for (let i = 0; i < 14; i++) box(g, .058, .008, .016, 0x303c42, 0, .144, -.65 + i * .049, 0, 0, 0, .34, .72);
      // 枪管 / 导气箍 / 消焰器
      cyl(g, .024, .5, 0x181f23, 0, .06, -.69, PI / 2, 0, 0, .28, .88, 14);
      rbox(g, .052, .07, .10, .012, 0x2e383e, 0, .064, -.535, 0, 0, 0, .35, .8);
      cyl(g, .033, .15, 0x3b474e, 0, .06, -.83, PI / 2, 0, 0, .3, .85, 14);
      for (const z of [-.80, -.855]) cyl(g, .035, .012, 0x0a1115, 0, .06, z, PI / 2, 0, 0, .45, .55, 14);
      cyl(g, .019, .018, 0x04080a, 0, .06, -.91, PI / 2, 0, 0, .8, .1, 12);
      // 准星塔 + 照门
      box(g, .016, .085, .028, 0x263137, 0, .13, -.69, 0, 0, 0, .45, .65);
      box(g, .032, .018, .035, 0x283338, 0, .172, -.69, 0, 0, 0, .4, .7);
      box(g, .07, .03, .06, 0x222b30, 0, .134, .085, 0, 0, 0, .45, .65);
      // 红点镜：底座、镜筒、镜片、红点
      rbox(g, .075, .03, .22, .008, 0x1c2428, 0, .154, -.065, 0, 0, 0, .45, .6);
      rbox(g, .085, .078, .09, .02, 0x1e272c, 0, .208, -.095, 0, 0, 0, .42, .66);
      part(g, new THREE.TorusGeometry(.036, .009, 6, 18), mat(0x323f46, .38, .8), 0, .211, -.143, 0, 0, 0);
      const lens = part(g, new THREE.CircleGeometry(.032, 20), mat(0x3e9dc1, .12, .45, { emissive: 0x2d8fb2, emissiveIntensity: .45, transparent: true, opacity: .5, side: THREE.DoubleSide }), 0, .211, -.146, 0, 0, 0);
      sph(g, .0065, 0xff3b2e, 0, .214, -.15, 1, 1, .25, .25, .05).material = mat(0xff3b2e, .3, .1, { emissive: 0xff2a20, emissiveIntensity: 3 });
      // 弹匣（上直下弯两段）+ 快拔底板
      rbox(g, .082, .17, .135, .02, 0x222b30, 0, -.11, -.035, -.05, 0, 0, .52, .4);
      rbox(g, .082, .175, .13, .02, 0x222b30, 0, -.25, -.075, .17, 0, 0, .52, .4);
      rbox(g, .098, .032, .145, .01, 0x171e22, 0, -.342, -.135, .17, 0, 0, .65, .35);
      for (const z of [-.08, -.20]) box(g, .085, .012, .012, 0x10181d, 0, -.05, z, 0, 0, 0, .5, .6);
      // 握把、扳机、枪托
      rbox(g, .088, .235, .125, .026, 0x171d21, 0, -.14, .09, .27, 0, 0, .78, .12);
      for (let i = 0; i < 4; i++) box(g, .091, .011, .024, 0x0b1114, 0, -.09 - i * .032, .068 + i * .008, .27, 0, 0, .9, .05);
      part(g, new THREE.TorusGeometry(.055, .008, 6, 18), mat(0x1e282c, .4, .78), 0, -.036, -.01, 0, PI / 2, 0);
      box(g, .018, .052, .012, 0x47545a, 0, -.024, 0, .22, 0, 0, .5, .7);
      cyl(g, .036, .23, 0x20292e, 0, .047, .28, PI / 2, 0, 0, .38, .78, 14);
      rbox(g, .105, .15, .3, .03, 0x222c31, 0, .015, .32, 0, 0, 0, .48, .6);
      rbox(g, .115, .185, .05, .018, 0x111619, 0, -.006, .482, 0, 0, 0, .75, .16);
      for (let i = 0; i < 3; i++) box(g, .117, .012, .033, 0x252d31, 0, -.045 + i * .04, .484, 0, 0, 0, .85, .05);
      // 拉机柄 / 抛壳窗盖 / 销
      rbox(g, .09, .025, .05, .008, 0x313d43, 0, .103, .145, 0, 0, 0, .4, .78);
      for (const z of [-.07, .045]) for (const sx of [-1, 1]) cyl(g, .009, .006, 0x929b9c, sx * .072, -.04, z, 0, 0, PI / 2, .35, .8, 8);
      g.add(gunFlash(g, .06, -.925, .10, 1.9));
    } else if (id === 'sniper') {
      // 枪托（木纹）与腮垫
      const butt = rbox(g, .13, .215, .43, .04, 0xffffff, 0, -.085, .31, -.10, 0, 0, .62, .05); butt.material = woodDeep;
      const cheek = rbox(g, .105, .095, .25, .032, 0xffffff, 0, .018, .20, -.08, 0, 0, .6, .05); cheek.material = woodWarm;
      rbox(g, .146, .24, .06, .02, 0x121618, 0, -.11, .525, -.10, 0, 0, .8, .06);
      rbox(g, .125, .13, .27, .032, 0xffffff, 0, -.06, .01, -.03, 0, 0, .58, .05).material = woodWarm;
      // 机匣、枪管、枪口制退器
      rbox(g, .116, .118, .39, .022, 0x2d373d, 0, .038, -.07, 0, 0, 0, .33, .82);
      cyl(g, .026, 1.07, 0x172024, 0, .047, -.68, PI / 2, 0, 0, .26, .88, 16);
      cyl(g, .041, .24, 0x303b42, 0, .047, -1.255, PI / 2, 0, 0, .3, .85, 16);
      for (const z of [-1.20, -1.265, -1.33]) { cyl(g, .042, .018, 0x0a1115, 0, .047, z, PI / 2, 0, 0, .45, .6, 16); }
      cyl(g, .026, .018, 0x04080a, 0, .047, -1.385, PI / 2, 0, 0, .85, .1, 12);
      // 拉机柄、枪机尾、弹仓底板
      cyl(g, .042, .24, 0x5a666d, 0, .048, .065, PI / 2, 0, 0, .32, .86, 14);
      cyl(g, .014, .16, 0x66757b, .085, .045, .075, 0, 0, PI / 2 - .32, .3, .84, 10);
      sph(g, .029, 0x2e393e, .155, .022, .075, 1, 1, 1, .4, .8);
      rbox(g, .10, .026, .22, .009, 0x1c2428, 0, -.03, -.17, 0, 0, 0, .42, .66);
      // 瞄准镜：镜身、前后镜筒、镜片、调节旋钮、镜环
      cyl(g, .057, .36, 0x1b2328, 0, .186, -.10, PI / 2, 0, 0, .34, .84, 20);
      cyl(g, .074, .115, 0x1b2328, 0, .186, -.33, PI / 2, 0, 0, .32, .86, 20);
      cyl(g, .071, .10, 0x1b2328, 0, .186, .115, PI / 2, 0, 0, .32, .86, 20);
      const glass = mat(0x3b97bc, .12, .35, { emissive: 0x2d83a0, emissiveIntensity: .45, transparent: true, opacity: .55, side: THREE.DoubleSide });
      for (const z of [-.390, .168]) { const lens = part(g, new THREE.CircleGeometry(.064, 24), glass, 0, .186, z, 0, z < 0 ? 0 : Math.PI, 0); }
      cyl(g, .030, .06, 0x11181c, 0, .265, -.1, 0, 0, 0, .36, .76, 16);
      cyl(g, .026, .055, 0x11181c, .073, .186, -.1, 0, 0, PI / 2, .36, .76, 16);
      for (const z of [-.235, .035]) part(g, new THREE.TorusGeometry(.068, .013, 6, 20), mat(0x242d32, .38, .82), 0, .186, z, Math.PI / 2, 0, 0);
      for (const z of [-.235, .035]) box(g, .072, .07, .036, 0x1c2429, 0, .116, z, 0, 0, 0, .4, .72);
      // 两脚架折叠于护木下 + 枪口小准星
      for (const sx of [-1, 1]) { cyl(g, .011, .42, 0x283239, sx * .045, -.005, -.45, PI / 2, 0, 0, .35, .72, 8); sph(g, .021, 0x141b1f, sx * .045, -.005, -.66, 1, 1, 1, .5, .5); }
      box(g, .016, .055, .025, 0x242e33, 0, .09, -.97, 0, 0, 0, .45, .7);
      sph(g, .011, 0xd8b05a, 0, .122, -.97, 1, 1, 1, .3, .4);
      // 扳机护圈、扳机、腮垫带
      part(g, new THREE.TorusGeometry(.057, .009, 6, 18), mat(0x1b2428, .4, .78), 0, -.04, .04, 0, PI / 2, 0);
      box(g, .019, .065, .014, 0xbd9a57, 0, -.035, .043, .22, 0, 0, .35, .7);
      for (let i = 0; i < 3; i++) box(g, .108, .009, .018, 0x2a170d, 0, .046, .135 + i * .05, -.08, 0, 0, .85, .05);
      addDecal(g, '7.62 · TOWER EYE', '#e5d4ae', .16, .028, -.0605, .058, -.07, -PI / 2);
      g.add(gunFlash(g, .047, -1.40, .12, 2.0));
    } else if (id === 'crowbar') {
      // 红色锻钢撬棍：主杆、弯曲撬头、扁平尖头、防滑握把
      cyl(g, .034, 1.04, 0xa6382e, 0, 0, -.19, PI / 2, 0, 0, .46, .6, 12);
      cyl(g, .028, .22, 0xb5483a, .045, .015, -.735, 0, 0, .45, .48, .58, 12);
      const hook = part(g, new THREE.TorusGeometry(.078, .031, 8, 18, PI * 1.08), mat(0x9f392f, .48, .56), .04, .086, -.744, 0, PI / 2, 0); hook.scale.set(1, 1, .9);
      rbox(g, .105, .048, .22, .018, 0xb34839, .055, .162, -.795, 0, 0, .36, .45, .58);
      rbox(g, .092, .036, .16, .015, 0x8d8576, 0, 0, .345, 0, 0, 0, .38, .72);
      rbox(g, .076, .12, .05, .02, 0x8d8576, 0, -.045, .39, .35, 0, 0, .4, .7);
      cyl(g, .044, .27, 0x1f262a, 0, 0, .14, PI / 2, 0, 0, .84, .08, 12);
      for (let i = 0; i < 5; i++) part(g, new THREE.TorusGeometry(.046, .007, 6, 18), mat(0x2a3337, .8, .1), 0, 0, .03 + i * .055, 0, 0, 0);
      for (let i = 0; i < 4; i++) sph(g, .011, 0xd1b587, .026, .029, -.45 + i * .065, 1, 1, 1, .4, .75);
    } else if (id === 'grenade') {
      // 现代破片手雷：橄榄绿铸纹弹体 + 压铸引信、保险销与拉环
      const body = sph(g, .126, 0x4a5e3c, 0, -.055, 0, 1, 1.16, .95, .66, .35);
      for (const y of [-.112, -.055, .004]) { const ring = part(g, new THREE.TorusGeometry(.124 - Math.abs(y + .055) * .16, .009, 6, 24), mat(0x2c3b26, .7, .28), 0, y, 0, PI / 2, 0, 0); ring.scale.set(1, 1, .95); }
      cyl(g, .071, .028, 0xc7aa55, 0, -.012, 0, 0, 0, 0, .55, .35, 24);
      cyl(g, .052, .075, 0x252d26, 0, .13, 0, 0, 0, 0, .45, .7, 16);
      cyl(g, .058, .028, 0x8e9a77, 0, .172, 0, 0, 0, 0, .4, .76, 16);
      rbox(g, .06, .03, .17, .012, 0x8d9c72, 0, .135, .052, -.35, 0, 0, .4, .75);
      rbox(g, .06, .025, .23, .01, 0xa5b183, 0, .04, .122, 0, 0, 0, .4, .75);
      rbox(g, .07, .027, .07, .01, 0x4e5a3e, 0, .038, .236, 0, 0, 0, .4, .75);
      part(g, new THREE.TorusGeometry(.028, .007, 6, 18), mat(0xb5b6a0, .28, .85), -.075, .164, -.02, .3, .1, 0);
      rbox(g, .062, .014, .022, .006, 0xbfc1ac, -.048, .167, 0, 0, 0, .1, .25, .84);
      addDecal(g, 'FRAG', '#e2d9b4', .085, .02, .0, -.055, .121, 0);
    } else if (id === 'bottle') {
      // 棕色玻璃啤酒瓶：LatheGeometry 瓶身 + 淡金标签 + 压纹瓶盖
      const prof = [[0.001, -.255], [.063, -.255], [.072, -.235], [.074, -.16], [.073, -.07], [.069, .015], [.058, .075], [.041, .125], [.03, .17], [.029, .235], [.034, .252], [.033, .268], [.027, .278]].map(([x, y]) => new THREE.Vector2(x, y));
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x5c3219, roughness: .10, metalness: .18, transparent: true, opacity: .68, side: THREE.DoubleSide }); sharedMaterials.add(glassMat);
      const bottle = part(g, new THREE.LatheGeometry(prof, 20), glassMat, 0, 0, -.08, 0, 0, 0); bottle.scale.set(1, 1, .93);
      const inner = part(g, new THREE.LatheGeometry([[.001, -.23], [.058, -.23], [.065, -.19], [.064, -.08], [.06, 0], [.05, .055], [.032, .105], [.026, .11]].map(([x, y]) => new THREE.Vector2(x, y)), 16), mat(0x8b4b1e, .12, .35, { transparent: true, opacity: .88 }), 0, 0, -.08, 0, 0, 0); inner.scale.set(1, 1, .9);
      const labelTex = canvasTex(512, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d9bb79'); gr.addColorStop(.5, '#f2d89a'); gr.addColorStop(1, '#b78747'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#43250f'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = '#4a170e'; c.textAlign = 'center'; c.font = 'bold 76px "KaiTi","STKaiti","Microsoft YaHei",serif'; c.fillText('学府啤酒', w / 2, 122); c.font = 'bold 32px Georgia,serif'; c.fillStyle = '#5f3018'; c.fillText('XUEFU · BEER', w / 2, 189); c.beginPath(); c.arc(w / 2, 216, 11, 0, TAU); c.fillStyle = '#a23d2e'; c.fill(); });
      const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: .8, metalness: .02 }); sharedMaterials.add(labelMat);
      const label = part(g, new THREE.CylinderGeometry(.0745, .0755, .145, 24, 1, true), labelMat, 0, -.032, -.08, 0, Math.PI + .12, 0);
      cyl(g, .036, .055, 0xb68f45, 0, .24, -.08, 0, 0, 0, .3, .72, 18);
      cyl(g, .037, .025, 0x3a2819, 0, .269, -.08, 0, 0, 0, .46, .8, 20);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box(g, .006, .027, .008, 0x8d6c35, Math.cos(a) * .034, .268, -.08 + Math.sin(a) * .033, 0, -a, 0, .4, .55); }
      for (let i = 0; i < 2; i++) part(g, new THREE.TorusGeometry(.03 + i * .002, .0035, 6, 20), mat(0x3c2819, .3, .3), 0, .15 + i * .015, -.08, Math.PI / 2, 0, 0);
    }
    g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    return g;
  }

  /* ————————————————— 第一人称武器 ————————————————— */
  if (!camera.parent) scene.add(camera);
  const viewRoot = new THREE.Group(); viewRoot.name = 'zombieViewRoot'; camera.add(viewRoot);
  const viewModels = {}, viewMuzzles = {}, viewBase = {};
  for (const id of ORDER) {
    const m = buildWeaponModel(id); m.visible = false; viewRoot.add(m); viewModels[id] = m;
    m.scale.setScalar(WEAPONS[id].kind === 'gun' ? .52 : .76);
    viewBase[id] = id === 'head' ? null : {
      crowbar: [.26, -.25, -.67, .02, -.58, -.1], pistol: [.25, -.225, -.78, .015, -.075, .015], smg: [.26, -.235, -.76, .012, -.07, .01],
      shotgun: [.28, -.25, -.72, .025, -.075, .012], rifle: [.26, -.24, -.75, .015, -.08, .015], sniper: [.26, -.225, -.76, .015, -.08, .01],
      grenade: [.235, -.215, -.69, 0, -.15, .02], bottle: [.20, -.20, -.68, 0, -.08, .06],
    }[id];
    const mm = Object.assign(m.userData, { __muzzleMarker: null });
    m.traverse(o => { if (o.isMesh && o.position && !o.userData.flashRoot) { /* keep */ } });
    // The muzzle flash meshes were created as emissive spheres above; identify the last sphere at z < -.4 in gun models by userData marker if present.
  }
  // Mark muzzle flash meshes robustly by scanning children: those with emissive yellow material are flashes.
  for (const id of Object.keys(viewModels)) {
    let found = null; viewModels[id].traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0xffc55c) found = o; });
    viewMuzzles[id] = found;
  }
  // A shared forearm so the weapon does not float.
  const viewArm = new THREE.Group(); viewRoot.add(viewArm);
  box(viewArm, .13, .14, .56, 0x224b3d, .04, -.10, .10, .32, -.08, -.05, .86, .05);
  box(viewArm, .105, .11, .22, 0xb68e70, .015, -.035, -.18, .32, -.08, -.05, .8, .05);
  box(viewArm, .14, .07, .1, 0x194c3f, .025, -.035, .01, .32, -.08, -.05, .8, .05);
  viewArm.scale.setScalar(.52);
  viewArm.visible = false;

  function setViewWeapon(id) {
    for (const k of Object.keys(viewModels)) viewModels[k].visible = k === id && !S.dead;
    viewArm.visible = false;
    if (id && viewModels[id]) { const b = viewBase[id]; const m = viewModels[id]; m.position.set(b[0], b[1], b[2]); m.rotation.set(b[3], b[4], b[5]); }
  }

  /* ————————————————— 音效（WebAudio 程序合成） ————————————————— */
  function audio() { try { return ctx.getAudio ? ctx.getAudio() : null; } catch (_) { return null; } }
  function sfxTone(freq, dur, opt = {}) {
    const A = audio(); if (!A || !A.AC || !A.soundOn) return;
    try {
      const o = A.AC.createOscillator(), g = A.AC.createGain(); o.type = opt.type || 'sine'; o.frequency.setValueAtTime(freq, A.AC.currentTime);
      if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), A.AC.currentTime + dur);
      g.gain.setValueAtTime(0.0001, A.AC.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(.0002, opt.vol == null ? .06 : opt.vol), A.AC.currentTime + .012); g.gain.exponentialRampToValueAtTime(.0001, A.AC.currentTime + dur);
      let tail = g; if (A.AC.createStereoPanner && opt.pan != null) { const p = A.AC.createStereoPanner(); p.pan.value = clamp(opt.pan, -1, 1); g.connect(p); tail = p; }
      o.connect(g); tail.connect(A.masterGain || A.AC.destination); o.start(); o.stop(A.AC.currentTime + dur + .03);
    } catch (_) {}
  }
  function sfxNoise(dur, vol, freq = 900, q = 1, pan = 0) {
    const A = audio(); if (!A || !A.AC || !A.soundOn || !A.noiseBuf) return;
    try {
      const s = A.AC.createBufferSource(); s.buffer = A.noiseBuf; const f = A.AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = A.AC.createGain();
      g.gain.setValueAtTime(.0001, A.AC.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), A.AC.currentTime + .006); g.gain.exponentialRampToValueAtTime(.0001, A.AC.currentTime + dur);
      let tail = g; if (A.AC.createStereoPanner) { const p = A.AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); tail = p; }
      s.connect(f); f.connect(g); tail.connect(A.masterGain || A.AC.destination); s.start(A.AC.currentTime, 0, dur + .02);
    } catch (_) {}
  }
  function sfx(name, pan = 0) {
    switch (name) {
      case 'pistol': sfxNoise(.15, .16, 1600, .8, pan); sfxTone(165, .1, { type: 'square', vol: .055, to: 65, pan }); break;
      case 'smg': sfxNoise(.085, .12, 2300, 1.1, pan); sfxTone(190, .055, { type: 'square', vol: .035, to: 95, pan }); break;
      case 'shotgun': sfxNoise(.34, .26, 550, .6, pan); sfxTone(105, .24, { type: 'sawtooth', vol: .075, to: 38, pan }); break;
      case 'rifle': sfxNoise(.16, .19, 1350, .75, pan); sfxTone(140, .12, { type: 'sawtooth', vol: .055, to: 52, pan }); break;
      case 'sniper': sfxNoise(.5, .28, 700, .5, pan); sfxTone(88, .4, { type: 'sawtooth', vol: .09, to: 30, pan }); break;
      case 'dry': sfxTone(760, .035, { type: 'square', vol: .025 }); break;
      case 'reload': sfxTone(430, .06, { type: 'triangle', vol: .035 }); setTimeout(() => sfxTone(610, .06, { type: 'triangle', vol: .03 }), 120); break;
      case 'reloadDone': sfxTone(720, .08, { type: 'triangle', vol: .04, to: 920 }); break;
      case 'switch': sfxTone(330, .045, { type: 'triangle', vol: .03, to: 430 }); break;
      case 'pickup': sfxTone(660, .14, { type: 'sine', vol: .05, to: 990 }); break;
      case 'hit': sfxNoise(.09, .08, 440, 1.2); sfxTone(130, .07, { type: 'sine', vol: .04, to: 60 }); break;
      case 'head': sfxTone(1320, .09, { type: 'triangle', vol: .045, to: 880 }); sfxNoise(.07, .06, 1600, 1.4); break;
      case 'swing': sfxNoise(.13, .055, 380, .7); break;
      case 'hurt': sfxNoise(.18, .12, 190, .8); sfxTone(88, .16, { type: 'sawtooth', vol: .06, to: 45 }); break;
      case 'growl': sfxTone(62 + Math.random() * 22, .38, { type: 'sawtooth', vol: .022, to: 36, pan }); break;
      case 'explode': sfxNoise(.9, .32, 130, .5); sfxTone(58, .7, { type: 'sawtooth', vol: .12, to: 22 }); break;
      case 'glass': sfxNoise(.28, .11, 4100, 1.5); sfxTone(2100, .12, { type: 'triangle', vol: .03, to: 1300 }); break;
      case 'heal': sfxTone(523, .16, { type: 'sine', vol: .04 }); setTimeout(() => sfxTone(784, .2, { type: 'sine', vol: .035 }), 90); break;
      case 'victory': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => sfxTone(f, .5, { type: 'triangle', vol: .06 }), i * 130)); break;
    }
  }

  /* ————————————————— HUD / DOM ————————————————— */
  document.body.insertAdjacentHTML('beforeend', `
  <div id="zHud" class="z-hud" aria-label="丧尸危机状态">
    <div class="z-hud-head"><span class="z-kicker"><i></i>学府危机</span><span id="zWave">第 1 / 5 波 · 准备</span></div>
    <div class="z-vitals"><span class="z-cross">+</span><div class="z-hp"><i id="zHealthBar"></i></div><b id="zHealthNum">100</b></div>
    <div class="z-weapon-row"><div class="z-wmeta"><small id="zWeaponType">尚未武装</small><b id="zWeaponName">空手</b></div><div class="z-ammo"><b id="zAmmoMag">—</b><i>/</i><span id="zAmmoReserve">—</span></div></div>
    <div class="z-status-row"><span id="zReloadHint">先按 E 拾取身边发光的武器</span><span id="zKills">击杀 0</span></div>
    <div class="z-inventory" id="zInventory"></div>
    <div class="z-hint-row"><span id="zHint">左键 射击/挥击 · Tab/滚轮 切换 · R 换弹</span><button id="zRestartBtn" type="button" hidden>再来一轮</button></div>
  </div>
  <div id="zCrosshair" class="z-crosshair" aria-hidden="true"><i class="zch t"></i><i class="zch r"></i><i class="zch b"></i><i class="zch l"></i><i class="zch dot"></i></div>
  <div id="zHitmarker" class="z-hitmarker" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div id="zDamageFlash" class="z-damage-flash" aria-hidden="true"></div>
  <div id="zHitDir" class="z-hit-dir" aria-hidden="true"></div>
  <div id="zKillFeed" class="z-kill-feed" aria-label="击杀播报"></div>
  <div id="zReloadUI" class="z-reload-ui" aria-hidden="true"><span>换弹中</span><div><i id="zReloadFill"></i></div></div>
  <div id="zTouch" class="z-touch" aria-label="丧尸危机触屏操作">
    <button type="button" id="zTouchSwitch" class="z-tbtn small">切枪</button>
    <button type="button" id="zTouchReload" class="z-tbtn small">换弹</button>
    <button type="button" id="zTouchFire" class="z-tbtn fire">开火</button>
  </div>
  <div id="zEnd" class="z-end" hidden role="dialog" aria-modal="true" aria-labelledby="zEndTitle">
    <div class="z-end-card"><div class="z-end-kicker">OUTBREAK REPORT · 校园感染报告</div><h2 id="zEndTitle">感染倒下了</h2><p id="zEndSub"></p><div class="z-end-stats" id="zEndStats"></div><div class="z-end-btns"><button id="zEndRetry" class="z-end-primary" type="button">重新迎战</button><button id="zEndExplore" class="z-end-secondary" type="button">安全漫游</button></div></div>
  </div>`);
  const $ = id => document.getElementById(id);
  const hud = { root: $('zHud'), wave: $('zWave'), hpBar: $('zHealthBar'), hpNum: $('zHealthNum'), type: $('zWeaponType'), name: $('zWeaponName'), mag: $('zAmmoMag'), reserve: $('zAmmoReserve'), hint: $('zReloadHint'), kills: $('zKills'), inv: $('zInventory'), footHint: $('zHint'), restart: $('zRestartBtn'), cross: $('zCrosshair'), hit: $('zHitmarker'), flash: $('zDamageFlash'), reloadUI: $('zReloadUI'), reloadFill: $('zReloadFill'), touch: $('zTouch'), touchFire: $('zTouchFire'), touchReload: $('zTouchReload'), touchSwitch: $('zTouchSwitch'), end: $('zEnd'), endTitle: $('zEndTitle'), endSub: $('zEndSub'), endStats: $('zEndStats'), endRetry: $('zEndRetry'), endExplore: $('zEndExplore') };
  const hitDirEl = $('zHitDir'), killFeedEl = $('zKillFeed');
  let lastHudKey = '';
  function updateBodyClasses() {
    document.body.classList.toggle('z-safe',S.passive); document.body.classList.toggle('z-won',S.victory); const held = isVisibleHeld() || S.passive;
    document.body.classList.toggle('z-combat', state.started && !S.passive);
    document.body.classList.toggle('zombie-live', state.started && !S.passive);
    document.body.classList.toggle('z-gun', state.started && !held && !!S.current && WEAPONS[S.current] && WEAPONS[S.current].kind !== 'melee');
    document.body.classList.toggle('z-melee', state.started && !held && S.current === 'crowbar');
    document.body.classList.toggle('z-throw', state.started && !held && !!S.current && WEAPONS[S.current] && WEAPONS[S.current].kind === 'throw');
    document.body.classList.toggle('z-sports-held', held);
    document.body.classList.toggle('z-dead', S.dead);
    document.body.classList.toggle('z-ads', (S.adsBlend || 0) > .25 && state.started && !S.passive);
  }
  function weaponHud(def) {
    if (!def) return { type: '尚未武装', name: '空手', mag: '—', reserve: '—', hint: S.pickups.some(p=>!p.taken && p.pickupKind==='weapon') ? '附近有发光武器：走过去按 E 拾取' : '靠近发光武器按 E 拾取' };
    if (def.kind === 'gun') {
      const mag = S.mag[def.id] ?? 0, reserve = S.reserve[def.ammo] ?? 0;
      return { type: def.typeLabel, name: def.short, mag: String(mag), reserve: String(reserve), hint: S.reload ? '换弹中…' : (mag === 0 ? (reserve ? '弹匣已空 · 按 R 换弹' : '弹药耗尽 · Tab 切换武器') : def.hint) };
    }
    if (def.kind === 'melee') return { type: def.typeLabel, name: def.short, mag: '∞', reserve: '近战', hint: def.hint };
    return { type: def.typeLabel, name: def.short + ' ×' + (S.counts[def.id] || 0), mag: String(S.counts[def.id] || 0), reserve: '可投掷', hint: def.hint };
  }
  function inventoryKey() {
    return ORDER.filter(id => WEAPONS[id].kind === 'gun' ? S.owned.has(id) : id === 'crowbar' ? S.hasCrowbar : S.counts[id] > 0).map(id => id + ':' + (WEAPONS[id].kind === 'gun' ? (S.mag[id] || 0) + '/' + (S.reserve[WEAPONS[id].ammo] || 0) : WEAPONS[id].kind === 'throw' ? S.counts[id] : S.current === id ? 'on' : '')).join('|') + '#' + S.current;
  }
  let lastInvKey = '';
  function refreshHUD() {
    if (!hud.root) return;
    const def = currentDef();
    const hpRatio = clamp(S.health / S.maxHealth, 0, 1);
    const waveInfo = S.passive ? '安全漫游' : S.victory ? '危机解除' : S.resumeDelay>0 ? '恢复倒计时 '+Math.ceil(S.resumeDelay)+' 秒' : !state.started ? '准备中' : S.waveActive ? `第 ${S.wave} / ${WAVES.length} 波 · 余 ${S.spawnRemaining + aliveCount()}` : `第 ${S.wave} / ${WAVES.length} 波 · ${Math.max(0,Math.ceil(S.intermission))} 秒`;
    const h = weaponHud(def);
    const key = [waveInfo, Math.round(S.health), h.type, h.name, h.mag, h.reserve, h.hint, S.kills, S.score, S.current, S.reload ? 'r' : '', S.victory ? 'v' : '', S.passive ? 'p' : ''].join('¦');
    if (key !== lastHudKey) {
      lastHudKey = key;
      hud.wave.textContent = waveInfo;
      hud.hpBar.style.transform = `scaleX(${hpRatio.toFixed(3)})`;
      hud.hpNum.textContent = Math.max(0, Math.round(S.health));
      hud.root.classList.toggle('low-hp', hpRatio <= .32);
      hud.type.textContent = h.type; hud.name.textContent = h.name; hud.mag.textContent = h.mag; hud.reserve.textContent = h.reserve; hud.hint.textContent = h.hint;
      hud.kills.textContent = `击杀 ${S.kills} · ${S.score} 分`;
      hud.restart.hidden = !(S.victory || S.passive);
      hud.footHint.textContent = S.passive ? '已关闭感染潮' : S.victory ? '最高分 ' + saved.bestScore : IS_TOUCH ? '暂停可切换安全漫游' : 'Tab 切换 · R 换弹 · 暂停可切换安全漫游';
    }
    const ik = inventoryKey();
    if (ik !== lastInvKey) {
      lastInvKey = ik;
      hud.inv.innerHTML = ORDER.filter(id => WEAPONS[id].kind === 'gun' ? S.owned.has(id) : id === 'crowbar' ? S.hasCrowbar : S.counts[id] > 0).map(id => {
        const d = WEAPONS[id]; let tail = '';
        if (d.kind === 'gun') tail = `${S.mag[id] || 0}/${S.reserve[d.ammo] || 0}`; else if (d.kind === 'throw') tail = `×${S.counts[id]}`; else tail = '近战';
        return `<span class="zi ${S.current === id ? 'on' : ''} zi-${d.kind}"><b>${d.short.replace(/ ·.*/, '')}</b><em>${tail}</em></span>`;
      }).join('') || '<span class="zi empty">背包空 · 找一把武器</span>';
    }
    hud.reloadUI.classList.toggle('show', !!S.reload);
    if (S.reload) { const d = WEAPONS[S.reload.id]; hud.reloadFill.style.transform = `scaleX(${clamp(1 - S.reload.t / S.reload.dur, 0, 1).toFixed(3)})`; hud.reloadUI.querySelector('span').textContent = `换弹中 · ${d ? d.short : ''} · ${Math.max(0, S.reload.t).toFixed(1)}s`; }
    hud.hit.style.opacity = String(clamp(S.hitFlash * 3.2, 0, 1));
    hud.hit.classList.toggle('head', S.hitHead > 0);
    hud.flash.style.opacity = String(clamp(S.hurtFlash * .8, 0, .85));
    const spreadPx = 8 + (def && def.kind === 'gun' ? (S.spread * 800 + (S.recoil * 28)) : 0);
    hud.cross.style.setProperty('--gap', spreadPx.toFixed(1) + 'px');
    hud.cross.style.opacity = state.started && !S.dead ? '1' : '0';
  }
  function updateHudFast() {
    if (hud.root) hud.root.classList.toggle('z-visible', state.started && !S.dead && !isVisibleHeld() && !state.mapOpen && !state.helpOpen && !state.paused);
    const def = currentDef();
    const showZCross = !state.paused && !state.mapOpen && !state.helpOpen && state.started && !isVisibleHeld() && !S.passive && !S.dead && (def && (def.kind === 'gun' || def.kind === 'melee'));
    hud.cross.classList.toggle('show', !!showZCross);
    hud.cross.classList.toggle('melee', S.current === 'crowbar');
    hud.touch.classList.toggle('show', !!(state.started && IS_TOUCH && !S.dead && !S.passive && !state.paused && !state.mapOpen && !state.helpOpen && !isVisibleHeld()));
    const label = def && def.kind === 'throw' ? '投掷' : S.current === 'crowbar' ? '挥棍' : '开火';
    if (hud.touchFire.textContent !== label) hud.touchFire.textContent = label;
    if (hitDirEl) hitDirEl.style.opacity = String(clamp(S.hitDir || 0, 0, 1));
  }
  function updateBodyClassesOnce() { updateBodyClasses(); }

  /* ————————————————— 拾取物 ————————————————— */
  const pickupGroup = new THREE.Group(); pickupGroup.name = 'zombiePickups'; scene.add(pickupGroup);
  const glowTex = makeGlowTexture();
  // 每轮重新洗牌的装备：每个区域有若干已验证可站立的候选锚点。每轮先随机抽出生点初始枪械，
  // 再把其余枪械、弹药箱、手榴弹/啤酒瓶、急救包分布到随机锚点与小范围偏移位置。
  const LOOT_REGIONS = {
    inner: [
      { x: 34.2, y: 39.6, floor: 0 }, { x: 36.4, y: 39.5, floor: 0 }, { x: 37.4, y: 45.4, floor: 0 }, { x: 31.2, y: 41.8, floor: 0 },
      { x: 37.6, y: 39.3, floor: 0 }, { x: 32.0, y: 40.4, floor: 0 }, { x: 30.0, y: 48.3, floor: 0 },
    ],
    field: [
      { x: -24.7, y: 29.6, floor: -3.6 }, { x: -26.5, y: 28.7, floor: -3.6 }, { x: -20.0, y: 31.3, floor: -3.6 },
      { x: -22.8, y: 28.6, floor: -3.6 }, { x: -26.0, y: 31.0, floor: -3.6 },
    ],
    north: [
      { x: -15.4, y: 89.0, floor: 0 }, { x: -11.0, y: 87.2, floor: 0 }, { x: -17.0, y: 87.2, floor: 0 },
      { x: -10.4, y: 86.0, floor: 0 }, { x: -17.6, y: 85.5, floor: 0 }, { x: -13.4, y: 84.4, floor: 0 },
    ],
    // 后操场整体抬高 2m（v24）；拾取点 floor 必须随新地形，否则 7 个外场点会被落点校验丢弃（26→19）。
    outer: [
      { x: 67.1, y: -55.2, floor: 2 }, { x: 63.0, y: -52.0, floor: 2 }, { x: 69.0, y: -55.5, floor: 2 }, { x: 64.2, y: -50.0, floor: 2 },
      { x: 69.0, y: -57.0, floor: 2 }, { x: 65.5, y: -56.5, floor: 2 }, { x: 70.0, y: -53.0, floor: 2 },
    ],
    track: [{ x: 5.4, y: 48.2, floor: 0 }],
  };
  function shuffleLoot(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function randomAmmoAmount(type) {
    return { '9mm': [24, 30, 36][Math.floor(Math.random() * 3)], '12g': [8, 10, 12][Math.floor(Math.random() * 3)], '556': [24, 30, 36][Math.floor(Math.random() * 3)], '762': [8, 10, 12][Math.floor(Math.random() * 3)] }[type] || AMMO[type].amount;
  }
  function buildRandomLoot() {
    // 以轮次随机种子洗牌，保持总拾取物 26 件：5 把枪 + 撬棍、8 箱弹药、8 个投掷物、4 个急救包。
    S.lootSeed = Math.floor(Math.random() * 0x7fffffff);
    const regions = Object.fromEntries(Object.entries(LOOT_REGIONS).map(([k, a]) => [k, a.map(v => ({ ...v }))]));
    for (const arr of Object.values(regions)) shuffleLoot(arr);
    const allUsed = [];
    const takePoint = (region) => { const a = regions[region]; const pt = a.shift(); if (!pt) return null; allUsed.push(pt); return pt; };
    const specs = [];
    // 起手区：随机一把主武器 + 红色撬棍；其余枪械随机铺到球场/北庭/外操场/跑道。
    const starterPool = ['pistol', 'smg', 'shotgun']; shuffleLoot(starterPool);
    const starter = starterPool[0]; const starterAmmo = WEAPONS[starter].ammo;
    const gunPool = ['pistol', 'smg', 'shotgun', 'rifle', 'sniper'].filter(g => g !== starter); shuffleLoot(gunPool);
    let pt = takePoint('inner'); specs.push({ kind: 'weapon', id: starter, x: pt.x, y: pt.y, floor: pt.floor });
    pt = takePoint('inner'); specs.push({ kind: 'weapon', id: 'crowbar', x: pt.x, y: pt.y, floor: pt.floor });
    const gunRegions = shuffleLoot(['field', 'north', 'outer', 'track']);
    for (let i = 0; i < gunPool.length; i++) { const id = gunPool[i], rgn = gunRegions[i]; pt = takePoint(rgn); if (pt) specs.push({ kind: 'weapon', id, x: pt.x, y: pt.y, floor: pt.floor }); }
    // 剩下的空位 -> 按背包物品数分配：8 弹药、8 投掷、4 急救。
    const leftover = [];
    for (const arr of Object.values(regions)) while (arr.length) leftover.push(arr.shift());
    shuffleLoot(leftover);
    const ammoBag = [...new Set(Object.values(WEAPONS).filter(w => w.kind === 'gun').map(w => w.ammo))];
    while (ammoBag.length < 8) ammoBag.push(shuffleLoot(['9mm', '9mm', '12g', '556', '556', '762'])[0]);
    shuffleLoot(ammoBag);
    for (const type of ammoBag) { pt = leftover.pop(); specs.push({ kind: 'ammo', ammo: type, amount: randomAmmoAmount(type), x: pt.x, y: pt.y, floor: pt.floor }); }
    const throwBag = [];
    const grenadePickups = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < 8; i++) throwBag.push(i < grenadePickups ? { kind: 'throw', id: 'grenade', amount: 1 + (Math.random() < .38 ? 1 : 0) } : { kind: 'throw', id: 'bottle', amount: 2 + (Math.random() < .45 ? 1 : 0) });
    shuffleLoot(throwBag);
    for (const item of throwBag) { pt = leftover.pop(); specs.push({ ...item, x: pt.x, y: pt.y, floor: pt.floor }); }
    for (let i = 0; i < 4; i++) { pt = leftover.pop(); specs.push({ kind: 'health', amount: 35, x: pt.x, y: pt.y, floor: pt.floor }); }
    // 小范围随机抖动 + 校验落点，避免每局都在同一个像素点。
    const placed = [];
    for (const sp of specs) {
      let bx = sp.x, by = sp.y; let ok = false;
      for (let k = 0; k < 12 && !ok; k++) {
        const a = Math.random() * TAU, r = k === 0 ? 0 : rand(.82, .28), cx = sp.x + Math.cos(a) * r, cy = sp.y + Math.sin(a) * r;
        if (!freeAt(cx, cy, sp.floor, .22)) continue;
        if (Math.abs(floorAt(cx, cy) - sp.floor) > .18) continue;
        if (placed.some(q => Math.hypot(q.x - cx, q.y - cy) < 1.05)) continue;
        bx = cx; by = cy; ok = true;
      }
      sp.x = +bx.toFixed(2); sp.y = +by.toFixed(2);
      placed.push({ x: bx, y: by });
    }
    S.lootLayout = specs.map(s => ({ kind: s.kind, id: s.id || s.ammo || 'x', x: +s.x.toFixed(2), y: +s.y.toFixed(2) }));
    return specs;
  }
  let pickupSeq = 0;
  function pickColor(spec) {
    if (spec.kind === 'weapon') return { crowbar: '#e46a58', pistol: '#f0c16e', smg: '#86c7a1', shotgun: '#e4936d', rifle: '#a7c77d', sniper: '#bc9de0' }[spec.id] || '#f2d491';
    if (spec.kind === 'ammo') return AMMO[spec.ammo].css;
    if (spec.kind === 'throw') return spec.id === 'grenade' ? '#c6d586' : '#e3ad6c';
    return '#ff8f88';
  }
  function pickLabel(spec) {
    if (spec.kind === 'weapon') return WEAPONS[spec.id].name;
    if (spec.kind === 'ammo') return AMMO[spec.ammo].short + ' 弹药 +' + spec.amount;
    if (spec.kind === 'throw') return WEAPONS[spec.id].name + ' ×' + spec.amount;
    return '急救包 +' + spec.amount;
  }
  // 升级版弹药箱：圆角金属箱、开盖托盘、环带、铜/黄铜弹药与纸标签（不同弹种弹壳造型不同）。
  function buildAmmoPickupModel(ammo) {
    const g = new THREE.Group(); const c = AMMO[ammo].color;
    rbox(g, .46, .205, .30, .035, 0x30382f, 0, 0, 0, 0, 0, 0, .64, .22);
    rbox(g, .472, .052, .312, .018, 0x454d3a, 0, .105, 0, 0, 0, 0, .56, .32);
    rbox(g, .39, .018, .235, .008, 0x13180f, 0, .135, 0, 0, 0, 0, .82, .05);
    box(g, .468, .032, .306, c, 0, -.066, 0, 0, 0, 0, .55, .25);
    rbox(g, .10, .05, .035, .01, 0xb8a064, 0, .115, .16, 0, 0, 0, .35, .72);
    rbox(g, .07, .027, .036, .008, 0x22251e, 0, .115, .178, 0, 0, 0, .5, .5);
    for (const sx of [-1, 1]) rbox(g, .075, .034, .315, .012, 0x1b1f19, sx * .195, -.095, 0, 0, 0, 0, .7, .12);
    part(g, new THREE.TorusGeometry(.08, .012, 6, 18, Math.PI), mat(0x1f251f, .55, .5), 0, .045, .15, 0, 0, 0);
    addDecal(g, ammo === '9mm' ? '9mm · 30' : ammo === '12g' ? '12G · SHOT' : ammo === '556' ? '5.56 · 30' : '7.62 · 10', '#f2e4b9', .25, .078, 0, -.005, .1525);
    addDecal(g, 'XUEFU AMMO', '#d8c592', .17, .022, -.155, -.075, -.152, Math.PI);
    if (ammo === '12g') {
      for (let i = 0; i < 5; i++) { const x = -.15 + i * .074, z = -.015 + (i % 2) * .055; cyl(g, .026, .098, 0xa4392a, x, .185, z, 0, 0, 0, .55, .12, 12); cyl(g, .029, .034, 0xb79a50, x, .145, z, 0, 0, 0, .28, .78, 12); cyl(g, .025, .009, 0xd6b35d, x, .238, z, 0, 0, 0, .3, .72, 12); }
    } else {
      const n = ammo === '762' ? 4 : ammo === '556' ? 6 : 5, len = ammo === '762' ? .105 : .077, brass = ammo === '9mm' ? 0xb58e45 : 0xb99a54, tip = ammo === '9mm' ? 0xc27d3f : ammo === '556' ? 0xa86642 : 0x976e47, rr = ammo === '762' ? .0205 : .018;
      for (let i = 0; i < n; i++) { const x = -.15 + i * (ammo === '762' ? .079 : .058), z = -.015 + (i % 2) * .04 - (ammo === '762' ? 0 : .0); cyl(g, rr, len, brass, x, .182, z, 0, 0, 0, .25, .82, 12); cyl(g, rr * 1.12, .014, 0xd3b05f, x, .139, z, 0, 0, 0, .3, .78, 12); part(g, new THREE.ConeGeometry(rr * .82, rr * 2.5, 10), mat(tip, .3, .72), x, .225 + len * .12 + rr * .7, z); part(g, new THREE.ConeGeometry(rr * .5, rr * .7, 8), mat(ammo === '9mm' ? 0x9b3d2d : tip, .5, .45), x, .243 + len * .12 + rr * .7, z); }
    }
    g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return g;
  }
  function buildMedkitModel() {
    const g = new THREE.Group();
    rbox(g, .36, .225, .255, .045, 0x8e2f2c, 0, 0, 0, 0, 0, 0, .62, .18);
    rbox(g, .372, .045, .267, .018, 0x6f2321, 0, .105, 0, 0, 0, 0, .66, .15);
    for (const sx of [-1, 1]) rbox(g, .042, .24, .267, .012, 0x2f2b25, sx * .13, 0, 0, 0, 0, 0, .8, .1);
    rbox(g, .15, .032, .042, .012, 0x23231d, 0, .155, 0, 0, 0, 0, .68, .25);
    rbox(g, .068, .15, .025, .01, 0x23231d, -.095, .145, 0, 0, 0, 0, .68, .25);
    for (const zz of [.131, -.131]) { box(g, .16, .05, .006, 0xffebd5, 0, .01, zz, 0, 0, 0, .8, 0); box(g, .055, .15, .006, 0xffebd5, 0, .01, zz, 0, 0, 0, .8, 0); }
    box(g, .16, .05, .006, 0xffebd5, 0, .13, 0, Math.PI / 2, 0, 0, .8, 0); box(g, .055, .15, .006, 0xffebd5, 0, .13, 0, Math.PI / 2, 0, 0, .8, 0);
    rbox(g, .055, .045, .018, .006, 0xc1a263, 0, .10, .139, 0, 0, 0, .35, .75);
    g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return g;
  }
  function addPickup(spec, dynamic = false) {
    let floor = spec.floor != null ? spec.floor : floorAt(spec.x, spec.y);
    let x = spec.x, y = spec.y;
    if (!freeAt(x, y, floor, .18)) { const near = findFreeNear(x, y, floor, 0, 3.5, .22); if (!near) return null; x = near[0]; y = near[1]; floor = surface(x,y,floor); }
    floor=surface(x,y,floor);
    const root = new THREE.Group(); root.name = 'pickup_' + spec.kind + '_' + (spec.id || spec.ammo || '');
    const baseY = floor + .72;
    root.position.set(x, baseY, -y);
    // glow ring + soft beam
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.kind === 'weapon' ? .42 : .3, spec.kind === 'weapon' ? .028 : .022, 8, 32), new THREE.MeshBasicMaterial({ color: pickColor(spec), transparent: true, opacity: .8, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = -(baseY - floor) + .05; root.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(spec.kind === 'weapon' ? .56 : .42, .012, 6, 40), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .35, depthWrite: false }));
    ring2.rotation.x = Math.PI / 2; ring2.position.y = ring.position.y + .01; root.add(ring2);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: pickColor(spec), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(spec.kind === 'weapon' ? 1.7 : 1.15); glow.position.y = -.25; root.add(glow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.03, spec.kind === 'weapon' ? .32 : .2, 1.3, 10, 1, true), new THREE.MeshBasicMaterial({ color: pickColor(spec), transparent: true, opacity: .11, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = .22; root.add(beam);
    // physical miniature
    let prop;
    if (spec.kind === 'weapon' || spec.kind === 'throw') prop = buildWeaponModel(spec.id);
    else if (spec.kind === 'ammo') prop = buildAmmoPickupModel(spec.ammo);
    else prop = buildMedkitModel();
    prop.position.set(0, .02, 0);
    if (spec.kind === 'weapon' && WEAPONS[spec.id].kind === 'gun') prop.scale.setScalar(1.02); else if (spec.kind === 'throw') prop.scale.setScalar(.95);
    root.add(prop);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabelTexture(pickLabel(spec), pickColor(spec)), transparent: true, depthWrite: false })); label.scale.set(1.25, .275, 1); label.position.y = 1.02; label.visible = false; root.add(label);
    root.userData = { name: 'pickup', spec, baseY, phase: Math.random() * TAU, ring, ring2, prop, glow };
    pickupGroup.add(root);
    const p = { ...spec, spec, id: spec.id || spec.ammo || 'x', key: ++pickupSeq, x, y, floor, root, ring, ring2, prop, label, taken: false, dynamic, baseY, phase: Math.random() * TAU };
    S.pickups.push(p); return p;
  }
  // Only release instance-owned resources, preserving shared geometries and materials.
  const sharedGeometry = new WeakSet()
  function releaseObject(root) {
    if (!root) return
    root.removeFromParent()
    const local = new Set()
    root.traverse(o=>{
      if(o.geometry && !o.isSprite && !sharedGeometry.has(o.geometry))local.add(o.geometry)
      if(o.material && !sharedMaterials.has(o.material))local.add(o.material)
    })
    for(const item of local)item.dispose()
  }
  function clearPickups() { for (const p of S.pickups) { p.label.material.map.dispose(); releaseObject(p.root) } S.pickups.length = 0; }
  function buildInitialPickups() { clearPickups(); for (const sp of buildRandomLoot()) addPickup({ ...sp }, false); }
  function animatePickups(dt, now) {
    const t = now / 1000, player=getPlayer();
    for (const p of S.pickups) {
      if (p.taken) { continue; }
      const prox = Math.hypot(player.px-p.x, player.py-p.y)
      p.root.visible = prox < (ctx.LOW ? 38 : 56)
      if(!p.root.visible)continue
      p.prop.visible = prox < 18
      const u = p.root.userData; p.root.position.y = p.baseY + Math.sin(t * 2.1 + p.phase) * .065;
      p.prop.rotation.y += dt * (p.spec.kind === 'weapon' ? .55 : .85); if (p.spec.kind === 'weapon') p.prop.rotation.z = Math.sin(t * 1.2 + p.phase) * .08;
      p.ring.rotation.z += dt * .6; p.ring2.rotation.z -= dt * .35; const pulse = .86 + .14 * Math.sin(t * 2.7 + p.phase); p.ring.scale.setScalar(pulse); p.ring2.scale.setScalar(1.06 / pulse);
      u.glow.material.opacity = clamp((prox - .4) / 2.2, .16, 1) * .55;
      p.label.visible = state.started && prox > 4.8 && prox < 28;
    }
  }
  function pickupInfo() {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || S.dead || S.passive || isVisibleHeld()) return null;
    const p = getPlayer(); let best = null, bd = PICKUP_RANGE;
    for (const q of S.pickups) {
      if (q.taken || Math.abs(q.floor - p.feet) > 1.5) continue;
      const d = Math.hypot(q.x - p.px, q.y - p.py); if (d >= bd || (q.kind==="health"&&S.health>=S.maxHealth)) continue;
      if (!walkable(p.px,p.py,p.feet,q.x,q.y,q.floor,.07))continue;
      bd = d; best = q;
    }
    if (!best) return null;
    const spec = best.spec; let text, sub;
    if (spec.kind === 'weapon') { const d = WEAPONS[spec.id]; text = '拾取 ' + d.name; sub = d.kind === 'gun' ? `左键开火 · R 装弹 · ${d.mag} 发弹匣` : d.kind === 'melee' ? '左键挥击近战丧尸' : '靠近后按 E 拾取'; }
    else if (spec.kind === 'ammo') { const a = AMMO[spec.ammo]; text = '拾取 ' + a.name + ' +' + spec.amount; sub = '为已拥有的 ' + a.short + ' 枪械补充备弹'; }
    else if (spec.kind === 'throw') { const d = WEAPONS[spec.id]; text = '拾取 ' + d.name + ' ×' + spec.amount; sub = d.kind === 'throw' ? '切枪后左键抛出' : '按 E 拾取'; }
    else { text = '拾取急救包 +' + spec.amount; sub = '恢复生命值，最多 100'; }
    return { id: best.key, dist: bd, kind: best.spec.kind, text, sub };
  }
  function consumePickup(p) {
    const spec = p.spec;
    if (spec.kind === 'weapon') {
      const id = spec.id, def = WEAPONS[id];
      if (def.kind === 'gun') {
        if (!S.owned.has(id)) { S.owned.add(id); S.mag[id] = def.mag; S.reserve[def.ammo] = (S.reserve[def.ammo] || 0) + def.reserve; S.score += 60; toast(`获得武器 · ${def.name} · ${def.mag} 发`, 2200); }
        else { S.reserve[def.ammo] = (S.reserve[def.ammo] || 0) + Math.ceil(def.reserve * .5); toast(`${def.name} 已拥有 · ${AMMO[def.ammo].short} 备弹 +${Math.ceil(def.reserve * .5)}`, 1900); }
        S.lastGun = id; equip(id); addFloatText('+ ' + def.short, '#ffe1a0');
      } else if (def.kind === 'melee') {
        if (!S.hasCrowbar) { S.hasCrowbar = true; toast('获得近战武器 · 红色撬棍 · 左键挥击', 2300); addFloatText('+ 红色撬棍', '#ff9a82'); }
        S.lastMelee = 'crowbar'; equip('crowbar');
      } else {
        const qty = spec.amount || 1; S.counts[id] = (S.counts[id] || 0) + qty; toast(`获得 ${def.name} ×${qty} · Tab 切换后左键投掷`, 2200); addFloatText('+ ' + def.name + ' ×' + qty, '#ffe1a0');
      }
    } else if (spec.kind === 'ammo') {
      S.reserve[spec.ammo] = (S.reserve[spec.ammo] || 0) + spec.amount; toast(`${AMMO[spec.ammo].name} +${spec.amount}`, 1500); addFloatText('+ ' + AMMO[spec.ammo].short + ' ×' + spec.amount, '#ffe1a0');
    } else if (spec.kind === 'throw') {
      const id = spec.id, qty = spec.amount || 1; S.counts[id] = (S.counts[id] || 0) + qty; toast(`${WEAPONS[id].name} ×${qty}`, 1700); addFloatText('+ ' + WEAPONS[id].short + ' ×' + qty, '#ffe1a0');
    } else if (spec.kind === 'health') {
      const amount = Math.min(S.maxHealth-S.health,spec.amount); S.health += amount; sfx('heal'); toast(`急救包 · 生命 +${amount}`, 1500); addFloatText('+ 生命 ' + amount, '#9be6aa');
    }
    p.taken = true; p.root.visible = false; sfx('pickup'); S.score += 10; refreshHUD();
  }
  function tryPickup(stampDist = Infinity, ballDist = Infinity) {
    const info = pickupInfo(); if (!info) return false;
    if (Number.isFinite(stampDist) && stampDist <= info.dist + .08) return false;
    if (Number.isFinite(ballDist) && ballDist <= info.dist + .08) return false;
    const p = S.pickups.find(q => q.key === info.id && !q.taken); if (!p) return false;
    consumePickup(p); return true;
  }
  function addDynamicPickup(spec) { const p = addPickup({ ...spec, floor: spec.floor }, true); return p; }
  function dropSupplyNear(kind, x = null, y = null, ammo = '9mm', amount = 20, id = null) {
    const p = getPlayer(); const baseX = x == null ? p.px : x, baseY = y == null ? p.py : y;
    let spot = null; for (let i = 0; i < 40; i++) {
      const a = Math.random() * TAU, r = rand(2.7, 1.4); const cx = baseX + Math.cos(a) * r, cy = baseY + Math.sin(a) * r;
      if (freeAt(cx, cy, p.feet, .22)) { spot = [cx, cy]; break; }
    }
    if (!spot) { const n = findFreeNear(baseX, baseY, p.feet, .8, 3.2, .22); if (n) spot = n; }
    if (!spot) return null;
    const spec = { kind, x: spot[0], y: spot[1], floor: p.feet }; if (kind === 'ammo') { spec.ammo = ammo; spec.amount = amount; } if (kind === 'throw') { spec.id = id || 'grenade'; spec.amount = amount; } if (kind === 'health') spec.amount = amount;
    return addDynamicPickup(spec);
  }

  /* ————————————————— 当前武器与装备 ————————————————— */
  function currentDef() { return S.current ? WEAPONS[S.current] : null; }
  function hasAnyChoice() { return S.owned.size > 0 || S.hasCrowbar || S.counts.grenade > 0 || S.counts.bottle > 0; }
  function equip(id) {
    if (!id) { S.current = null; setViewWeapon(null); refreshHUD(); return; }
    S.current = id; S.trigger = false; S.touchFire = false; S.reload = null; S.spread = 0; setViewWeapon(id); sfx('switch'); refreshHUD();
  }
  function cycleWeapon(dir = 1) {
    if (S.dead) return;
    const list = ORDER.filter(id => WEAPONS[id].kind === 'gun' ? S.owned.has(id) : id === 'crowbar' ? S.hasCrowbar : S.counts[id] > 0);
    if (!list.length) { toast('背包里还没有武器 · 找发光武器按 E 拾取', 1800); return; }
    let i = list.indexOf(S.current); i = (i + (dir >= 0 ? 1 : -1) + list.length) % list.length; equip(list[i]);
  }
  function quickCrowbar() {
    if (!S.hasCrowbar) { toast('还没找到撬棍 · 它在中央篮球场附近', 1700); return; }
    if (S.current === 'crowbar') equip(S.lastGun && S.owned.has(S.lastGun) ? S.lastGun : (S.owned.values().next().value || 'crowbar'));
    else { if (S.current && WEAPONS[S.current] && WEAPONS[S.current].kind === 'gun') S.lastGun = S.current; equip('crowbar'); }
  }
  function startReload() {
    const def = currentDef(); if (!def || def.kind !== 'gun' || S.reload || S.dead) return false;
    const mag = S.mag[def.id] || 0, res = S.reserve[def.ammo] || 0;
    if (mag >= def.mag) { toast('弹匣已满', 900); return true; }
    if (res <= 0) { toast('没有备用弹药 · 找弹药箱或切换武器', 1500); sfx('dry'); return true; }
    S.reload = { id: def.id, t: def.reload, dur: def.reload }; S.trigger = false; sfx('reload'); refreshHUD(); return true;
  }
  function finishReload() {
    const r = S.reload; if (!r) return; const def = WEAPONS[r.id]; if (!def) { S.reload = null; return; }
    const need = def.mag - (S.mag[r.id] || 0), take = Math.min(need, S.reserve[def.ammo] || 0); S.mag[r.id] = (S.mag[r.id] || 0) + take; S.reserve[def.ammo] = (S.reserve[def.ammo] || 0) - take; S.reload = null; sfx('reloadDone'); refreshHUD();
  }

  /* ————————————————— 特效（曳光、粒子、爆炸、飘字） ————————————————— */
  const fxGroup = new THREE.Group(); fxGroup.name = 'zombieFx'; scene.add(fxGroup);
  const hitsplatTex = makeGlowTexture('rgba(255,228,180,1)', 'rgba(255,110,70,0)');
  const tracerMatBase = new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 20; i++) { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const m = new THREE.Line(g, tracerMatBase.clone()); m.frustumCulled = false; m.visible = false; fxGroup.add(m); S.tracers.push({ line: m, life: 0, max: .09 }); }
  // 抛壳：真实开火时从枪侧弹出的小黄铜弹壳（霰弹枪为红色塑料弹壳），落在地面弹跳后消失。
  const shellGeo = new THREE.CylinderGeometry(.0105, .012, .058, 8); const shellBrassMat = mat(0xd6b35d, .25, .9), shellHullMat = mat(0xb64532, .55, .25);
  for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(shellGeo, shellBrassMat); m.visible = false; m.frustumCulled = false; fxGroup.add(m); S.shells.push({ mesh: m, life: 0, max: .78, vx: 0, vy: 0, vz: 0, spin: 0, baseY: 0 }); }
  function ejectShell(def) {
    const p = getPlayer(); const s = S.shells.find(q => q.life <= 0); if (!s) return;
    const shotgun = def.id === 'shotgun';
    const fwd = new THREE.Vector3(Math.sin(p.heading), 0, -Math.cos(p.heading)), right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading));
    s.mesh.material = shotgun ? shellHullMat : shellBrassMat; s.mesh.scale.setScalar(shotgun ? 1.38 : 1);
    s.mesh.position.set(p.px, camera.position.y - .16, -p.py).addScaledVector(fwd, .34).addScaledVector(right, .20);
    s.mesh.rotation.set(rand(1.4, -.4), rand(TAU, 0), rand(1.1, .1)); s.baseY = p.feet + .035;
    s.vx = right.x * rand(2.0, .85) + fwd.x * rand(.35, -.2); s.vy = rand(2.3, 1.25); s.vz = right.z * rand(2.0, .85) + fwd.z * rand(.35, -.2);
    s.spin = rand(24, 10); s.life = s.max = .86; s.mesh.visible = true;
  }
  function updateShells(dt) {
    for (const s of S.shells) {
      if (s.life <= 0) continue; s.life -= dt; if (s.life <= 0) { s.mesh.visible = false; continue; }
      s.vy -= 8.8 * dt; s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
      if (s.mesh.position.y < s.baseY) { s.mesh.position.y = s.baseY; s.vy = Math.abs(s.vy) * .28; s.vx *= .55; s.vz *= .55; s.spin *= .35; }
      s.mesh.rotation.x += s.spin * dt; s.mesh.rotation.z += s.spin * .55 * dt;
    }
  }
  function addTracer(from, to, color = 0xffe9b0, life = .075) {
    let t = S.tracers.find(x => x.life <= 0) || S.tracers[0]; if (!t) return; const a = t.line.geometry.attributes.position; a.setXYZ(0, from.x, from.y, from.z); a.setXYZ(1, to.x, to.y, to.z); a.needsUpdate = true; t.line.material.color.setHex(color); t.line.material.opacity = .9; t.line.visible = true; t.life = life; t.max = life;
  }
  function addParticles(pos, color, count = 6, speed = 2.2, life = .45, size = .09) {
    for (let i = 0; i < count; i++) {
      if (S.particles.length > 110) break;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: hitsplatTex, color, transparent: true, opacity: .95, depthWrite: false })); const s = size * rand(1.4, .6); sp.scale.setScalar(s); sp.position.copy(pos); fxGroup.add(sp);
      const a = Math.random() * TAU, e = rand(1, -.1); S.particles.push({ sp, vx: Math.cos(a) * speed * rand(1, .25), vy: rand(speed, .2) * (.35 + e * .45), vz: Math.sin(a) * speed * rand(1, .25), life, max: life, size: s });
    }
  }
  function addFloater(text, color = '#ffe3a3', world = null) { addFloatText(text, color, world); }
  function addFloatText(text, color = '#ffe3a3', world = null) { S.floaters.push({ text, color, life: 1.15, max: 1.15, world: world ? world.clone() : null }); }
  function updateParticles(dt) {
    for (let i = S.particles.length - 1; i >= 0; i--) { const p = S.particles[i]; p.life -= dt; p.vy -= 7.5 * dt; p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt; p.sp.material.opacity = clamp(p.life / p.max, 0, 1); const s = p.size * (1 + (1 - p.life / p.max) * 1.6); p.sp.scale.setScalar(s); if (p.life <= 0) { fxGroup.remove(p.sp); p.sp.material.dispose(); S.particles.splice(i, 1); } }
    for (const t of S.tracers) { if (t.life > 0) { t.life -= dt; t.line.material.opacity = clamp(t.life / t.max, 0, 1) * .85; if (t.life <= 0) t.line.visible = false; } }
    updateShells(dt);
    for (let i = S.floaters.length - 1; i >= 0; i--) { const f = S.floaters[i]; f.life -= dt; if (f.life <= 0) S.floaters.splice(i, 1); }
    updateFloatersDom();
  }
  const floatLayer = document.createElement('div'); floatLayer.id = 'zFloaters'; floatLayer.className = 'z-floaters'; document.body.appendChild(floatLayer);
  let floaterEls = [];
  function updateFloatersDom() {
    // simple DOM floating toasts for pickups/damage — keeps screen feedback legible
    const c = floatLayer; const active = S.floaters.filter(f => f.life > 0).slice(-3);
    // We only render a max of 6, rebuild cheaply when changed by count/ids
    if (active.length === 0) { if (floaterEls.length) { c.innerHTML = ''; floaterEls = []; } return; }
    if (floaterEls.length !== active.length) { c.innerHTML = ''; floaterEls = active.map(f => { const d = document.createElement('div'); d.className = 'z-floater'; d.textContent = f.text; if (f.world) d.classList.add('world'); c.appendChild(d); return d; }); }
    active.forEach((f, i) => { const d = floaterEls[i]; if (!d) return; d.textContent = f.text; d.style.color = f.color; d.style.opacity = String(clamp(f.life / f.max * 1.5, 0, 1)); d.style.top = (24.5 + i * 4.2) + '%'; d.style.transform = `translate(-50%, ${(-((1 - f.life / f.max) * 30)).toFixed(1)}px)`; });
  }
  // World-position floating labels: use center top notification rather than projecting off-screen; anchored by leaving CSS hidden unless world set.
  // (World floaters are converted to a single screen banner-like layer; DOM projection keeps them above the action.)
  function projectToScreen(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * window.innerWidth, (-p.y * .5 + .5) * window.innerHeight, p.z < 1]; }

  /* ————————————————— 丧尸实体（更圆润的躯体、头部五官、学校细节 + 两种“戴”字大肚丧尸） ————————————————— */
  const zGeo = {
    torso: new THREE.CapsuleGeometry(.27, .5, 5, 10), torsoFat: new THREE.CapsuleGeometry(.36, .42, 5, 12), abdomen: new THREE.SphereGeometry(.235, 12, 8), belly: new THREE.SphereGeometry(.4, 20, 14),
    pelvis: new THREE.SphereGeometry(.25, 10, 8), leg: new THREE.CapsuleGeometry(.105, .47, 4, 9), sleeve: new THREE.CapsuleGeometry(.095, .20, 3, 9), arm: new THREE.CapsuleGeometry(.071, .28, 4, 9), hand: new THREE.SphereGeometry(.086, 9, 6),
    head: new THREE.SphereGeometry(.235, 18, 13), jaw: new RoundedBoxGeometry(.195, .085, .145, 3, .035), ear: new THREE.SphereGeometry(.055, 8, 6), eyeSocket: new THREE.SphereGeometry(.055, 9, 7), eye: new THREE.SphereGeometry(.031, 8, 6), nose: new THREE.SphereGeometry(.047, 9, 6),
    hair: new THREE.SphereGeometry(.242, 14, 7, 0, TAU, 0, Math.PI * .54), brow: new RoundedBoxGeometry(.095, .024, .05, 2, .01), tooth: new RoundedBoxGeometry(.03, .036, .026, 2, .008), mouth: new RoundedBoxGeometry(.155, .058, .05, 2, .019),
    shoe: new RoundedBoxGeometry(.19, .105, .31, 3, .035), sole: new RoundedBoxGeometry(.20, .026, .32, 2, .012), collar: new THREE.TorusGeometry(.166, .027, 6, 18), button: new THREE.SphereGeometry(.018, 7, 5),
    badge: new RoundedBoxGeometry(.068, .05, .018, 2, .008), blood: new THREE.SphereGeometry(.12, 10, 7), cuff: new THREE.TorusGeometry(.09, .018, 6, 16), daiPlane: new THREE.PlaneGeometry(.365, .40),
  };
  for (const g of Object.values(zGeo)) sharedGeometry.add(g);
  const daiTexture = canvasTex(384, 384, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 292px "KaiTi","STKaiti","SimSun","Microsoft YaHei",serif';
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(55,17,13,.72)'; g.strokeText('戴', w / 2, h / 2 + 11);
    g.fillStyle = '#5a1511'; g.fillText('戴', w / 2, h / 2 + 11);
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,224,188,.25)'; g.strokeText('戴', w / 2, h / 2 + 11);
  });
  const daiMat = new THREE.MeshBasicMaterial({ map: daiTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); sharedMaterials.add(daiMat);
  function makeZombieModel(type) {
    const cfg = GUN_TYPES[type]; const fat = !!cfg.fat, big = !!cfg.bigFat; const root = new THREE.Group(); root.name = 'zombie_' + type;
    const skin = mat(cfg.skin, .86, .03), skinDark = mat(0x6d6252, .92, .02), shirt = mat(cfg.shirt, .94, .02), pants = mat(cfg.pants, .95, .02), eyeMat = new THREE.MeshBasicMaterial({ color: cfg.eye }), dark = mat(0x1d1313, .95, 0), bone = mat(0xd9cfb4, .8, .02), shoeMat = mat(0x17191b, .86, .12), bloodMat = mat(type === 'brute' ? 0x3a1414 : 0x4d1b1b, .85, .05);
    const body = new THREE.Group(); root.add(body);
    const torso = new THREE.Mesh(fat ? zGeo.torsoFat : zGeo.torso, shirt); torso.position.set(0, fat ? 1.0 : .98, 0); torso.scale.set(fat ? 1.02 : 1.02, 1.05, .80); body.add(torso);
    // 腰胯、衣服下摆
    const pelvis = new THREE.Mesh(zGeo.pelvis, pants); pelvis.position.set(0, .58, 0); pelvis.scale.set(fat ? 1.3 : 1.06, .75, fat ? .92 : .8); body.add(pelvis);
    // 腹腔：普通丧尸衣下小腹，胖子则露出圆滚滚的大肚皮
    let belly;
    if (fat) {
      const bellyMat = mat(cfg.bigFat ? 0xd2ae8b : 0xc5a17e, .8, .02);
      belly = new THREE.Mesh(zGeo.belly, bellyMat); belly.position.set(0, .92, .125); belly.scale.set(big ? 1.13 : 1.02, big ? 1.12 : 1.02, big ? .88 : .8); body.add(belly);
      // 只有后期中/大胖子肚皮写“戴”；开局的小胖子只保留大肚皮，不写“戴”字。
      if (!cfg.littleFat) { const dai = new THREE.Mesh(zGeo.daiPlane, daiMat); dai.position.set(0, .925, big ? .125 + .4 * .88 + .009 : .125 + .4 * .8 + .007); dai.rotation.x = -.06; body.add(dai); }
      // 被撑开的衬衫破边 / 背心带 / 学校徽章
      for (const sx of [-1, 1]) { const lapel = new THREE.Mesh(new RoundedBoxGeometry(.13, .38, .055, 2, .025), shirt); lapel.position.set(sx * (big ? .39 : .35), 1.05, .245); lapel.rotation.z = -sx * .24; lapel.rotation.y = -sx * .25; body.add(lapel); }
      const hemL = new THREE.Mesh(new THREE.ConeGeometry(.12, .24, 3), shirt); hemL.position.set(-.28, .62, .32); hemL.rotation.x = .16; body.add(hemL); const hemR = hemL.clone(); hemR.position.x = .28; hemR.rotation.z = .25; body.add(hemR);
      const navel = new THREE.Mesh(zGeo.button, dark); navel.position.set(0, .76, big ? .469 : .448); navel.scale.set(.8, 1.1, .3); body.add(navel);
    } else {
      belly = new THREE.Mesh(zGeo.abdomen, shirt); belly.position.set(.015, .91, .105); belly.scale.set(.96, .8, .63); body.add(belly);
    }
    // 领口、校徽、纽扣、血渍
    const collar = new THREE.Mesh(zGeo.collar, shirt); collar.position.set(0, 1.43, .01); collar.rotation.x = Math.PI / 2; collar.scale.set(fat ? 1.18 : 1, 1, fat ? .9 : .86); body.add(collar);
    if (!fat) for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(zGeo.button, mat(0x9a8a6e, .6, .2)); b.position.set(0, 1.26 - i * .16, .332 - i * .015); body.add(b); }
    const badge = new THREE.Mesh(zGeo.badge, mat(0xb7975d, .4, .56)); badge.position.set(fat ? .19 : .115, fat ? 1.3 : 1.27, fat ? .322 : .272); badge.rotation.x = -.06; body.add(badge);
    const blood = new THREE.Mesh(zGeo.blood, bloodMat); blood.position.set(fat ? -.22 : .13, fat ? 1.24 : 1.02, fat ? .30 : .245); blood.scale.set(1.2, .66, .25); body.add(blood);
    // 双腿：上端为髋关节枢轴
    const hipX = fat ? (big ? .205 : .17) : .135; const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-hipX, .74, 0); legR.position.set(hipX, .74, 0);
    for (const [grp, sign] of [[legL, -1], [legR, 1]]) {
      const leg = new THREE.Mesh(zGeo.leg, pants); leg.position.y = -.345; leg.scale.set(fat ? 1.28 : 1, 1, fat ? 1.2 : 1); grp.add(leg);
      const knee = new THREE.Mesh(zGeo.blood, bloodMat); knee.position.set(0, -.36, fat ? .113 : .094); knee.scale.set(.45, .45, .16); grp.add(knee);
      const shoe = new THREE.Mesh(zGeo.shoe, shoeMat); shoe.position.set(0, -.70, .045); shoe.scale.x = fat ? 1.15 : 1; grp.add(shoe);
      const sole = new THREE.Mesh(zGeo.sole, mat(0x3b3a34, .8, .05)); sole.position.set(0, -.745, .045); sole.scale.x = fat ? 1.15 : 1; grp.add(sole);
    }
    body.add(legL, legR);
    // 双臂：袖口 + 前臂 + 手掌；从肩部枢轴向前伸出
    const shoulderX = fat ? (big ? .50 : .44) : .345; const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-shoulderX, 1.30, .02); armR.position.set(shoulderX, 1.30, .02);
    for (const [grp, sign] of [[armL, -1], [armR, 1]]) {
      const up = new THREE.Mesh(zGeo.sleeve, shirt); up.position.y = -.16; up.scale.set(fat ? 1.26 : 1, 1, fat ? 1.26 : 1); grp.add(up);
      const cuff = new THREE.Mesh(zGeo.cuff, shirt); cuff.position.y = -.35; cuff.rotation.x = Math.PI / 2; cuff.scale.set(fat ? 1.25 : 1, 1, fat ? 1.25 : 1); grp.add(cuff);
      const fore = new THREE.Mesh(zGeo.arm, skin); fore.position.y = -.49; fore.scale.set(fat ? 1.2 : 1, 1, fat ? 1.2 : 1); grp.add(fore);
      const hand = new THREE.Mesh(zGeo.hand, skin); hand.position.y = -.685; hand.scale.set(fat ? 1.18 : 1, 1.1, fat ? 1.18 : 1); grp.add(hand);
      const wound = new THREE.Mesh(zGeo.blood, bloodMat); wound.position.set(sign * .078, -.48, .025); wound.scale.set(.35, .55, .18); grp.add(wound);
      grp.rotation.x = -Math.PI / 2; grp.rotation.z = -.1; grp.scale.setScalar(fat ? 1.08 : 1); body.add(grp);
    }
    // 头颈与脸部
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.088, .105, .14, 10), skin); neck.position.set(0, 1.46, .01); body.add(neck);
    const headG = new THREE.Group(); headG.position.set(0, fat ? 1.59 : 1.6, .02); body.add(headG);
    const head = new THREE.Mesh(zGeo.head, skin); head.scale.set(fat ? 1.08 : 1, 1.06, .95); headG.add(head);
    const jaw = new THREE.Mesh(zGeo.jaw, skinDark); jaw.position.set(0, -.13, .045); jaw.scale.set(fat ? 1.13 : 1, 1, 1); headG.add(jaw);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(zGeo.ear, skin); ear.position.set(sx * .232, -.006, .012); ear.scale.set(.55, .95, .78); headG.add(ear);
      const socket = new THREE.Mesh(zGeo.eyeSocket, dark); socket.position.set(sx * .086, .036, .197); socket.scale.set(1, 1.02, .48); headG.add(socket);
      const brow = new THREE.Mesh(zGeo.brow, skinDark); brow.position.set(sx * .088, .094, .20); brow.rotation.z = sx * -.13; brow.rotation.x = -.16; headG.add(brow);
    }
    const nose = new THREE.Mesh(zGeo.nose, skinDark); nose.position.set(0, -.014, .222); nose.scale.set(.92, 1.25, 1.1); headG.add(nose);
    const mouth = new THREE.Mesh(zGeo.mouth, dark); mouth.position.set(0, -.083, .198); headG.add(mouth);
    const teeth = new THREE.Mesh(zGeo.brow, bone); teeth.scale.set(1.42, .6, .44); teeth.position.set(0, -.052, .224); headG.add(teeth);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(zGeo.tooth, bone); t.position.set(-.048 + i * .032, -.057, .229); t.scale.set(.72, .82, .58); headG.add(t); }
    const lowerLip = new THREE.Mesh(zGeo.jaw, skinDark); lowerLip.position.set(0, -.127, .166); lowerLip.scale.set(.72, .38, .44); headG.add(lowerLip);
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(zGeo.eye, eyeMat); eye.position.set(sx * .086, .036, .223); headG.add(eye); }
    const hair = new THREE.Mesh(zGeo.hair, mat(type === 'runner' ? 0x292826 : 0x30342d, .95, 0)); hair.scale.set(fat ? 1.08 : 1, fat ? 1.12 : 1.02, .98); hair.position.y = .02; headG.add(hair);
    if (fat) { const chin = new THREE.Mesh(zGeo.abdomen, skinDark); chin.position.set(0, -.19, .09); chin.scale.set(.9, .45, .6); headG.add(chin); }
    // 圣诞特别版：全部丧尸戴红色圣诞帽（白绒边 + 白绒球），随头部转动；主版本不触发。
    if (typeof window !== 'undefined' && window.__XMAS_MODE__ === true) {
      const hat = new THREE.Group(); hat.name = 'santa-hat';
      const hatRed = new THREE.MeshStandardMaterial({ color: 0xbf282f, roughness: .78 });
      const hatFur = new THREE.MeshStandardMaterial({ color: 0xf5f0e4, roughness: .93 });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(.275, .43, 14), hatRed);
      cone.position.set(.025, .47, -.015); cone.rotation.set(-.16, 0, .17); cone.castShadow = true; hat.add(cone);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(.228, .072, 9, 22), hatFur);
      brim.rotation.x = Math.PI / 2; brim.position.set(0, .275, .005); brim.castShadow = true; hat.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(.082, 8, 6), hatFur);
      pom.position.set(.105, .675, -.085); pom.castShadow = true; hat.add(pom);
      hat.scale.set(fat ? 1.07 : 1, fat ? 1.06 : 1, fat ? 1.07 : 1);
      headG.add(hat);
    }
    const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: cfg.eye, transparent: true, opacity: .30, blending: THREE.AdditiveBlending, depthWrite: false })); eyeGlow.scale.setScalar(fat ? .62 : .52); eyeGlow.position.set(0, 1.6, .2); body.add(eyeGlow);
    root.userData = { body, legL, legR, armL, armR, headG, eyeL: headG.children.find(o => o.material === eyeMat), eyeR: null, torso, cfg, phase: Math.random() * TAU, belly: fat ? belly : null, bellyBase: fat ? belly.scale.clone() : null };
    // 动画代码通过 eyeL / eyeR 做瞳孔缩放（只需要存在即可）
    root.userData.eyeL = headG.children.find(o => o.material === eyeMat); root.userData.eyeR = headG.children.filter(o => o.material === eyeMat)[1] || root.userData.eyeL;
    root.scale.setScalar(cfg.scale);
    return root;
  }
    // A short walkability trace checks vertical continuity as well as ground obstacles.
  function walkable(x,y,z,X,Y,Z,r=.255){
    const n=Math.max(1,Math.ceil(Math.hypot(x-X,y-Y)/.28))
    for(let k=1;k<=n;k++){
      const a=lerp(x,X,k/n),b=lerp(y,Y,k/n)
      if(!freeAt(a,b,z,r))return false
      z=surface(a,b,z)
    }
    return Math.abs(Z-z)<.38
  }
  // Bounded local A* around doorways, trees and corners. A single actor plans per turn.
  // Cells include floor height so the ground and the upper landing can share x/y.
  function detour(z,p){
    const w=.41, open=[], cost=new Map()
    function add(i,j,height,parent,g){
      const key=((i+256)*512+j+256)*128+Math.round(height/1.2)
      if(cost.get(key)<=g)return
      const x=z.x+i*w,y=z.y+j*w
      if(parent&&!freeAt(x,y,height,.258))return
      const h=surface(x,y,height)
      if(parent&&i!==parent.i&&j!==parent.j&&!freeAt((x+parent.x)*.5,(y+parent.y)*.5,(height+h)*.5,.255))return
      const d=Math.hypot(p.px-x,p.py-y,p.feet-h)
      const entry={key,i,j,x,y,h,parent,g,d,score:g+d*1.18}
      cost.set(key,g)
      let q=open.length
      while(q>0){
        const up=(q-1)>>1
        if(open[up].score<=entry.score)break
        open[q]=open[up]; q=up
      }
      open[q]=entry
    }
    add(0,0,z.floor,null,0)
    for(let n=0;n<550&&open.length;n++){
      const node=open[0], last=open.pop()
      if(open.length){
        let i=0
        while(i*2+1<open.length){
          let c=i*2+1
          if(c+1<open.length&&open[c+1].score<open[c].score)c++
          if(last.score<=open[c].score)break
          open[i]=open[c];i=c
        }
        open[i]=last
      }
      if(cost.get(node.key)<node.g)continue
      if(node.d<.85&&walkable(node.x,node.y,node.h,p.px,p.py,p.feet,.115)){
        const route=[]
        for(let at=node;at.parent;at=at.parent)route.push(at)
        const result=[]
        while(route.length){
          const start=result.length?result.at(-1):{x:z.x,y:z.y,h:z.floor}
          let j=Math.max(0,route.length-15)
          for(;j<route.length-1;j++){
            const end=route[j]
            if(walkable(start.x,start.y,start.h,end.x,end.y,end.h))break
          }
          result.push({x:route[j].x,y:route[j].y,h:route[j].h})
          route.length=j
        }
        return result
      }
      for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
        if(i||j)add(node.i+i,node.j+j,node.h,node,node.g+w*(i&&j?Math.SQRT2:1))
      }
    }
    return null
  }
  // 从校园远端的空地/入口出现；rMin 保证不在玩家身边刷出（默认至少 20 米）。
  function spawnPoint(p, rMin = 20, rMax = 34, tries = 64) {
    let fallback = null;
    const phase = Math.random() * TAU;
    for (let i = 0; i < tries; i++) {
      const a = phase + i * 2.39996, r = rand(rMax, rMin), x = p.px + Math.cos(a) * r, y = p.py + Math.sin(a) * r;
      if (Math.hypot(x - p.px, y - p.py) < rMin - .01) continue;
      if (!freeAt(x, y, p.feet, .34) || S.zombies.some(q => q.alive && Math.hypot(q.x - x, q.y - y) < 1.55)) continue;
      const h = surface(x, y, p.feet);
      if (walkable(x, y, h, p.px, p.py, p.feet, .21)) return [x, y, h];
      fallback ??= [x, y, h];
    }
    if (!fallback) {
      // 周围是建筑/围栏时扩大搜索到更远的校园空地；绝不缩到玩家身边。
      for (let d = rMin; d <= rMax + 10; d += 2) for (let i = 0; i < 24; i++) {
        const a = phase + i * TAU / 24, x = p.px + Math.cos(a) * d, y = p.py + Math.sin(a) * d;
        if (!freeAt(x, y, p.feet, .32)) continue;
        const h = surface(x, y, p.feet); if (Math.abs(h - p.feet) > 3.9) continue;
        fallback ??= [x, y, h];
        if (walkable(x, y, h, p.px, p.py, p.feet, .21)) return [x, y, h];
      }
    }
    return fallback;
  }
  // 开局的小胖子：从玩家面前 13.5–19m 的远处出现，并保证可直接走到玩家附近。
  function openingSpot(p) {
    for (const off of [0, .22, -.22, .45, -.45, .7, -.7, .95, -.95, 1.2, -1.2, 1.5, -1.5, 1.8, -1.8]) for (const d of [15.5, 17.5, 13.8, 19]) {
      const a = p.heading + off, x = p.px + Math.sin(a) * d, y = p.py + Math.cos(a) * d;
      if (S.zombies.some(q => q.alive && Math.hypot(q.x - x, q.y - y) < 2)) continue;
      if (!freeAt(x, y, p.feet, .28)) continue;
      const h = surface(x, y, p.feet);
      if (walkable(x, y, h, p.px, p.py, p.feet, .14)) return [x, y, h];
    }
    return spawnPoint(p, 13.5, 19, 40);
  }
  const steering=[0,.38,-.38,.76,-.76,1.18,-1.18]
  function steer(z,p,dt,canPlan){
    const dx=p.px-z.x,dy=p.py-z.y,dist=Math.hypot(dx,dy)
    let path=z.path
    if(path?.length&&(Math.hypot(p.px-z.destX,p.py-z.destY)>2.75||Math.abs(p.feet-z.destH)>1.3))path=z.path=null
    while(path?.length&&Math.hypot(path[0].x-z.x,path[0].y-z.y)<.075)path.shift()
    const close=dist<z.cfg.reach*.86
    if(close&&Math.abs(p.feet-z.floor)<.85&&walkable(z.x,z.y,z.floor,p.px,p.py,p.feet,.09)){
      z.stuckT=0;z.path=null;z.attackCd-=dt
      if(z.attackCd<=0){z.attackCd=z.cfg.atkCd;z.attackAnim=.36;damagePlayer(z.cfg.damage,z)}
      return false
    }
    let planned=false
    if(canPlan&&z.stuckT>.16&&!(S.time<z.planAfter)){
      z.planAfter=S.time+1.25; planned=true
      path=z.path=detour(z,p)
      z.destX=p.px;z.destY=p.py;z.destH=p.feet
    }
    const wp=path?.[0],vx=wp?wp.x-z.x:dx,vy=wp?wp.y-z.y:dy
    const step=Math.min(z.cfg.speed*dt,wp?Math.hypot(vx,vy):Math.max(0,dist-z.cfg.reach*.8))
    if(step<.0001){z.stuckT+=dt;return planned}
    const base=Math.atan2(vx,vy)
    for(const off of steering){
      const a=base+off,nx=z.x+Math.sin(a)*step,ny=z.y+Math.cos(a)*step
      if(!freeAt(nx,ny,z.floor,.255))continue
      z.x=nx;z.y=ny;z.floor=surface(nx,ny,z.floor);z.stuckT=0;z.stepAcc+=step;z.lastD=dist
      if(wp)z.angle=Math.atan2(vx,-vy)
      if(z.stepAcc>.95){z.stepAcc=0;if(Math.random()<.22)sfx('growl',panFor(z.x,z.y))}
      return planned
    }
    z.stuckT+=dt
    return planned
  }


  function spawnZombie(type, spotOverride = null) {
    const cfg = GUN_TYPES[type],p=getPlayer(),spot=spotOverride || spawnPoint(p)
    if(!spot)return null
    const floor=spot[2]
    const group = makeZombieModel(type); group.position.set(spot[0], floor - 1.0, -spot[1]); scene.add(group);
    const hpMul = 1 + (S.wave - 1) * .10; const hp = Math.round(cfg.hp * hpMul); const z = { type, cfg, hp, maxHp: hp, x: spot[0], y: spot[1], floor, group, parts: group.userData, angle: Math.atan2(p.px - spot[0], -(p.py - spot[1])), spawnT: 0, state: 'spawn', phase: Math.random() * TAU, attackCd: .4, attackAnim: 0, hitFlash: 0, stun: 0, deadT: 0, alive: true, age: 0, spawnDist: Math.hypot(spot[0] - p.px, spot[1] - p.py), lastGrowl: rand(9, 2), bar: null, barFill: null, stepAcc: 0, stuckT: 0, lastD: Math.hypot(p.px - spot[0], p.py - spot[1]), knockX: 0, knockY: 0 };
    // floating health bar (world-facing, only visible after damage / near)
    const bar = new THREE.Group(); const bg = new THREE.Mesh(new THREE.PlaneGeometry(.95, .085), new THREE.MeshBasicMaterial({ color: 0x0b1712, transparent: true, opacity: .78, depthTest: true, depthWrite: false })); bar.add(bg);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(.9, .047), new THREE.MeshBasicMaterial({ color: 0xf16a4e, depthTest: true, depthWrite: false, transparent: true })); fill.position.z = .001; bar.add(fill); bar.visible = false; bar.renderOrder = 20; scene.add(bar); z.bar = bar; z.barFill = fill;
    S.zombies.push(z); return z;
  }
  // 开局：从远处走来一只又小又弱、不写“戴”字的「坤子」，作为试枪目标。
  function spawnOpeningZombie() {
    if (S.openingSpawned) return null;
    const p = getPlayer(); const spot = openingSpot(p);
    if (!spot) return null;
    const z = spawnZombie('littlefat', spot); if (!z) return null;
    S.openingSpawned = true; z.spawnT = .16; z.attackCd = .9;
    toast('坤子出现了 · 又小又慢，先拿它练枪', 3200);
    return z;
  }
  function aliveZombies() { return S.zombies.filter(z => z.alive); }
  function aliveCount() { let n = 0; for (const z of S.zombies) if (z.alive) n++; return n; }
  function removeZombieArtifacts(z) { releaseObject(z.group);releaseObject(z.bar);const i = S.zombies.indexOf(z); if (i >= 0) S.zombies.splice(i, 1); }
  function clearZombies() { for (const z of [...S.zombies]) removeZombieArtifacts(z); }
  function damageZombie(z, dmg, opts = {}) {
    if (!z.alive) return; z.hp -= dmg; S.hitCount++; if(opts.head)S.headCount++; z.hitFlash = .2; if (opts.knock) { z.knockX += opts.knock * Math.sin((opts.angle || 0)); z.knockY += opts.knock * Math.cos((opts.angle || 0)); }
    if (opts.stun) z.stun = Math.max(z.stun, opts.stun);
    if (z.hp <= 0) killZombie(z, opts.head ? 'head' : 'shot', opts); else { S.hitFlash = .16; S.hitHead = opts.head ? .15 : 0; }
    refreshHUD();
  }
  function killZombie(z, cause, opts = {}) {
    if (!z.alive) return; z.alive = false; z.state = 'dead'; z.deadT = 0; z.hp = 0; if (z.bar) z.bar.visible = false; S.kills++; S.score += z.cfg.score + (cause === 'head' ? 40 : 0); if (cause === 'head') S.headshots++; S.lastKill = z.type;
    pushKillFeed(z, cause);
    addParticles(new THREE.Vector3(z.x, z.floor + 1.2 * z.cfg.scale, -z.y), 0xb32622, 12, 3.3, .65, .13);
    addFloatText(z.cfg.label + ' 已击倒', cause === 'head' ? '#ffd37a' : '#f4d1a0', null);
    sfx('hit');
    const dropRoll = Math.random();
    if (dropRoll < .16 && hasAnyChoice()) { const ammo = currentDef() && currentDef().kind === 'gun' ? currentDef().ammo : (S.owned.has('pistol') ? '9mm' : '9mm'); addDynamicPickup({ kind: 'ammo', ammo, amount: AMMO[ammo].amount, x: z.x, y: z.y, floor: z.floor }); }
    else if (dropRoll > .93) addDynamicPickup({ kind: 'health', amount: 20, x: z.x, y: z.y, floor: z.floor });
    else if (dropRoll > .88) addDynamicPickup({ kind: 'throw', id: 'bottle', amount: 1, x: z.x, y: z.y, floor: z.floor });
    if (S.kills % 5 === 0) { const c = currentDef(); const ammo = c && c.kind === 'gun' ? c.ammo : '9mm'; dropSupplyNear('ammo', z.x, z.y, ammo, Math.min(18, AMMO[ammo].amount)); }
  }
  function pushKillFeed(z, cause) {
    if (!killFeedEl) return;
    const head = cause === 'head', row = document.createElement('div'); row.className = 'zk-row' + (head ? ' head' : '');
    row.innerHTML = `<i></i><span>${z.cfg.label}</span><b>+${z.cfg.score + (head ? 40 : 0)}</b>${head ? '<em>爆头</em>' : ''}`;
    killFeedEl.prepend(row); while (killFeedEl.children.length > 4) killFeedEl.lastElementChild.remove();
    setTimeout(() => { row.classList.add('out'); setTimeout(() => row.remove(), 340); }, 2600);
  }
  function showHitDirFrom(z) {
    if (!hitDirEl || !z) return; const p = getPlayer(), dx = z.x - p.px, dy = z.y - p.py;
    const f = dx * Math.sin(p.heading) + dy * Math.cos(p.heading), r = dx * Math.cos(p.heading) - dy * Math.sin(p.heading);
    hitDirEl.style.transform = `rotate(${(Math.atan2(r, f) * RAD).toFixed(0)}deg)`; S.hitDir = 1.1;
  }
  function updateZombieBar(z) {
    if (!z.bar) return; if (!z.alive) { z.bar.visible = false; return; }
    const p = getPlayer(), d = Math.hypot(z.x - p.px, z.y - p.py);
    const show = z.hp < z.maxHp && d < 32; z.bar.visible = show; if (!show) return;
    const sc = z.cfg.scale; z.bar.position.set(z.x, z.floor + (z.cfg.fat ? 1.95 : 2.14) * sc + .1, -z.y); z.bar.quaternion.copy(camera.quaternion);
    const ratio = clamp(z.hp / z.maxHp, 0, 1); z.barFill.scale.x = Math.max(.001, ratio); z.barFill.position.x = -.45 * (1 - ratio); z.barFill.material.color.setHex(z.cfg.bigFat ? 0xc13c2f : z.cfg.fat ? 0xd9663d : z.type === 'brute' ? 0xd2523e : ratio < .35 ? 0xff4a3b : 0xf0a45a);
  }
  function updateZombies(dt, now) {
    const p = getPlayer(); const t = now / 1000; let planned=false;
    for (let i = S.zombies.length - 1; i >= 0; i--) {
      const z = S.zombies[i];
      if (!z.alive) {
        z.deadT += dt; const fall = clamp(z.deadT / .34, 0, 1); z.group.rotation.x = -fall * 1.35; z.group.position.y = z.floor + fall * .1 - clamp((z.deadT - .55) * .8, 0, .45); if (z.deadT > 1.05) removeZombieArtifacts(z); continue;
      }
      z.age = (z.age || 0) + dt;
      const parts = z.parts, cfg = z.cfg;
      if (z.spawnT < .6) { z.spawnT += dt; const rise = clamp(z.spawnT / .55, 0, 1); z.group.position.y = z.floor - (1 - rise * rise * (3 - 2 * rise)) * .95; z.group.scale.y = lerp(.88, 1, rise); }
      const rise = clamp(z.spawnT / .55, 0, 1); z.group.scale.setScalar(cfg.scale * (0.86 + rise * .14)); z.group.scale.y *= lerp(.88, 1, rise);
      if (z.hitFlash > 0) z.hitFlash -= dt; if (z.attackAnim > 0) z.attackAnim -= dt; if (z.stun > 0) z.stun -= dt;
      // 卡住的丧尸绝不会被传送到玩家身边。若它已在远处持续卡住，就按远距脱战直接清理；
      // 近处的继续绕障/追踪，玩家也可以主动去找它。
      if (z.stuckT > 8 && Math.hypot(p.px - z.x, p.py - z.y) > 32) { removeZombieArtifacts(z); continue; }
      // 玩家快速传送/奔跑离开很远之后，远处掉队的丧尸按脱战清理，不传送到玩家附近。
      if (z.age > 4 && Math.hypot(p.px - z.x, p.py - z.y) > 55) { removeZombieArtifacts(z); continue; }
      const dx=p.px-z.x,dy=p.py-z.y,dist=Math.hypot(dx,dy)||.001
      z.angle=Math.atan2(dx,-dy)
      if(rise>=1&&z.stun<=0){
        if(steer(z,p,dt,!planned))planned=true
        if(S.dead)return
      }else z.attackCd=Math.max(z.attackCd,.15)
      // knockback / separation small
      if (z.knockX || z.knockY) { const kx = z.knockX * dt * 7, ky = z.knockY * dt * 7; z.knockX -= kx; z.knockY -= ky; const nx = z.x + kx, ny = z.y + ky; if (freeAt(nx, ny, z.floor, .25)) { z.x = nx; z.y = ny; } else { z.knockX = z.knockY = 0; } }
      // separation from other zombies
      for (let j = i - 1; j >= 0; j--) { const o = S.zombies[j]; if (!o.alive || Math.abs(z.floor-o.floor)>.65) continue; const ox = z.x - o.x, oy = z.y - o.y, od = Math.hypot(ox, oy); const min = (z.cfg.scale + o.cfg.scale) * .3; if (od > .0001 && od < min) { const push = (min - od) * .5; const nx = z.x + ox / od * push, ny = z.y + oy / od * push, mx = o.x - ox / od * push, my = o.y - oy / od * push; if (freeAt(nx, ny, z.floor, .25)) { z.x = nx; z.y = ny; } if (freeAt(mx, my, o.floor, .25)) { o.x = mx; o.y = my; } } }
      z.phase += dt * (cfg.speed * (dist > cfg.reach ? 3.8 : 1.3));
      z.state = rise < 1 ? "spawn" : z.attackAnim>0 ? "attack" : "walk"; z.group.position.set(z.x, z.floor - (1-rise)*(1-rise)*.95, -z.y); z.group.rotation.y = z.angle + Math.sin(z.phase * .5) * .06;
      updateZombieBar(z);
      const sw = Math.sin(z.phase) * (dist > cfg.reach ? (cfg.fat ? .43 : .62) : .22), reach = z.attackAnim > 0 ? .55 : Math.sin(z.phase * .5 + 1) * .12;
      parts.legL.rotation.x = sw; parts.legR.rotation.x = -sw; parts.armL.rotation.x = -Math.PI / 2 + reach - .08 + Math.sin(z.phase * .5) * .1; parts.armR.rotation.x = -Math.PI / 2 + reach + .08 - Math.sin(z.phase * .5) * .1; parts.armL.rotation.z = -.12; parts.armR.rotation.z = .12;
      parts.armL.position.z = z.attackAnim > 0 ? .26 : .02; parts.armR.position.z = z.attackAnim > 0 ? .26 : .02;
      parts.body.position.y = Math.sin(z.phase * 2) * .025 + (z.attackAnim > 0 ? Math.sin(z.attackAnim * 28) * .02 : 0);
      parts.headG.rotation.z = Math.sin(z.phase * .9) * .12; parts.headG.rotation.x = z.attackAnim > 0 ? .25 : Math.sin(z.phase) * .04;
      // 胖子独有的晃动大肚皮与左右摇摆步态（“戴”字随肚皮一起呼吸）
      if (cfg.fat && parts.belly) { const bb = parts.bellyBase, jig = 1 + Math.sin(z.phase * 2.2) * .038 + Math.max(0, Math.sin(z.attackAnim * 24)) * .025; parts.belly.scale.set(bb.x * jig, bb.y * jig, bb.z * (1 + (jig - 1) * .8)); parts.body.rotation.z = Math.sin(z.phase) * .06; } else parts.body.rotation.z = 0;
      if (z.type === 'runner') parts.body.rotation.x = .12; else if (z.type === 'brute') parts.body.rotation.x = .04; else if (cfg.bigFat) parts.body.rotation.x = .055; else if (cfg.fat) parts.body.rotation.x = .03;
      const glow = Math.sin(t * 5 + z.phase) * .1; parts.eyeL.scale.setScalar(1 + glow); parts.eyeR.scale.setScalar(1 + glow);
      z.lastGrowl -= dt; if (z.lastGrowl <= 0 && dist < 24) { z.lastGrowl = rand(10, 5); if (Math.random() < .55) sfx('growl', panFor(z.x, z.y)); }
    }
  }
  function panFor(x, y) { const p = getPlayer(); const dx = x - p.px, dy = y - p.py; const rx = Math.cos(p.heading), ry = Math.sin(p.heading); return clamp((dx * rx + dy * ry) / (Math.hypot(dx, dy) + 1), -1, 1); }

  /* ————————————————— 受伤 / 死亡 ————————————————— */
  function damagePlayer(dmg, z = null) {
    if (S.dead || S.passive || S.victory || isVisibleHeld() || state.paused || state.mapOpen || state.helpOpen) return; if (S.time - S.lastHurt < .28) return; S.lastHurt = S.time; S.health -= dmg; S.hurtFlash = 1; S.camShake = Math.max(S.camShake, .85); sfx('hurt'); if (z) { const dx = z.x - getPlayer().px, dy = z.y - getPlayer().py; addFloatText('受到 ' + dmg + ' 伤害', '#ff8373'); }
    if (z) showHitDirFrom(z);
    if (S.health <= 0) { S.health = 0; playerDie(); }
    refreshHUD();
  }
  function playerDie() {
    if (S.dead) return; S.dead = true; S.trigger = false; S.touchFire = false; S.ended = true;
    saveRun();
    state.paused = true; state.uiFree = true; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
    if (clearInputs) clearInputs();
    hud.endTitle.textContent = '本轮结束'; hud.endSub.textContent = `你倒在了第 ${S.wave} 波「${WAVES[S.wave - 1].title}」· 撑住的时间 ${S.time.toFixed(1)} 秒`;
    hud.endStats.innerHTML = `<span><b>${S.kills}</b>击杀</span><span><b>${S.headshots}</b>爆头</span><span><b>${S.score}</b>得分</span><span><b>${S.wave}</b>波次</span>`;
    hud.endExplore.hidden = false; hud.end.hidden = false; requestAnimationFrame(() => {if(S.dead){hud.end.classList.add('show');hud.endRetry.focus({preventScroll:true})}});
    updateBodyClassesOnce(); refreshHUD(); updateHudFast();
  }
  
  function saveRun() { if (S._savedRun) return; S._savedRun = true; saved.bestWave = Math.max(saved.bestWave || 0, S.wave); saved.totalKills = (saved.totalKills || 0) + S.kills; saved.bestScore = Math.max(saved.bestScore || 0, S.score); saved.bestKills = Math.max(saved.bestKills || 0, S.kills); saved.runs = (saved.runs || 0) + 1; persistSave(); }
  function finishVictory() {
    if (S.victory) return; S.victory = true; S.ended = true; S.trigger = false; S.touchFire = false; saveRun();
    sfx('victory'); showBanner('危机解除 · 学府守住了', '你撑过了全部五波感染潮', `击杀 ${S.kills} · 爆头 ${S.headshots} · 得分 ${S.score} · 按 Y 或暂停菜单「重新迎战」再开一轮`, true, 6500, 3); refreshHUD();
    // 通关后自动切到安全漫游界面：探索任务、印记、篮球/足球重新出现，战斗 HUD 与武器收起。
    continueExplore(true);
  }
  function clearRunEntities() {
    clearZombies()
    while(S.projectiles.length)removeProjectile(S.projectiles.length-1)
    for(const b of S.blasts){releaseObject(b.mesh);b.light?.removeFromParent()}
    S.blasts.length=0
    for(const p of S.particles)releaseObject(p.sp)
    S.particles.length=0
    for(const t of S.tracers){t.life=0;t.line.visible=false}
    for(const s of S.shells){s.life=0;s.mesh.visible=false}
    if (killFeedEl) killFeedEl.innerHTML = '';
    S.floaters.length=0
    updateFloatersDom()
  }
  function resetLoadout() { S.owned = new Set(); S.mag = {}; S.reserve = {}; S.hasCrowbar = false; S.counts = { grenade: 0, bottle: 0 }; S.current = null; S.lastGun = null; S.lastMelee = null; S.reload = null; S.fireCooldown = 0; S.trigger = false; S.touchFire = false; S.recoil = 0; S.muzzle = 0; S.spread = 0; S.ads = false; S.adsBlend = 0; S.hitDir = 0; setViewWeapon(null); }
  function restartRun() {
    if (state.mapOpen) return;
    if(!S.passive && !S.dead && !S.victory && S.time>0)saveRun()
    sports?.onPlayerReset()
    setPlayer(...D.spawn,D.spawnHeading,.28)
    clearRunEntities(); resetLoadout(); buildInitialPickups();
    S.waveTitle = WAVES[0].title; S.maxAlive = WAVES[0].maxAlive
    S.startedOnce = true; S.sport=false; S.suppliesGiven=0; S.lastKill=null; S.resumeDelay=0
    pickupGroup.visible=true;fxGroup.visible=true;viewRoot.visible=false
    closePause()
    S.health = S.maxHealth; S.time = 0; S.wave = 1; S.waveActive = false; S.waveTotal = 0; S.spawned = 0; S.spawnRemaining = 0; S.spawnT = 0; S.intermission = 5.5; S.kills = 0; S.headshots = 0; S.score = 0; S.shotCount = 0; S.hitCount = 0; S.headCount = 0; S.lastHurt = -99; S.hurtFlash = 0; S.camShake = 0; S.hitFlash = 0; S.hitHead = 0; S.dead = false; S.passive = false; S.victory = false; S.ended = false; S._savedRun = null; S.openingSpawned = false;
    state.paused = false; state.uiFree = false; hideEnd(); if (clearInputs) clearInputs(); if (requestRelock || requestLock) (requestRelock || requestLock)(); updateBodyClassesOnce(); lastHudKey = ''; lastInvKey = ''; spawnOpeningZombie(); refreshHUD(); updateHudFast();
  }
  function closePause(){
    if(els.pause){ els.pause.classList.add('gone');els.pause.hidden=true }
  }
  function continueExplore(keepVictory = false) {
    if (state.mapOpen) return
    if (!S.dead && !S.passive && !S.victory && S.time>0)saveRun()
    clearRunEntities()
    resetLoadout()
    clearPickups()
    Object.assign(S,{dead:false,passive:true,victory:!!keepVictory,ended:true,waveActive:false,spawnRemaining:0,health:S.maxHealth,hurtFlash:0,camShake:0,hitFlash:0,hitHead:0,resumeDelay:0})
    state.paused=false;state.uiFree=false;closePause();hideEnd()
    clearInputs?.();(requestRelock||requestLock)?.()
    toast(keepVictory ? '危机解除 · 已切换到安全漫游，可继续打球与探索；暂停菜单可重新迎战' : '安全漫游 · 暂停菜单可重新迎战', 3200)
    updateBodyClassesOnce();refreshHUD();updateHudFast()
  }
  // 暂停菜单「返回主菜单」：保存成绩、清场、清空装备与本轮随机物资；由 game.js 把 state.started 置 false 后调用。
  function leaveToMenu() {
    if (!S.passive && !S.dead && !S.victory && S.time > 0) saveRun();
    clearRunEntities(); resetLoadout(); clearPickups();
    Object.assign(S, {
      dead: false, passive: false, victory: false, ended: false, waveActive: false, wave: 1, waveTotal: 0,
      spawned: 0, spawnRemaining: 0, spawnT: 0, intermission: 0, health: S.maxHealth, kills: 0, headshots: 0, score: 0,
      shotCount: 0, hitCount: 0, headCount: 0, lastHurt: -99, hurtFlash: 0, camShake: 0, hitFlash: 0, hitHead: 0,
      resumeDelay: 0, openingSpawned: false, startedOnce: false, sport: false, trigger: false, touchFire: false,
      ads: false, adsBlend: 0, hitDir: 0, lastKill: null, lootSeed: 0, lootLayout: [],
    });
    state.paused = false; state.uiFree = false;
    hideEnd(); closePause(); clearInputs?.(); cancelAllInputs();
    viewRoot.visible = false; pickupGroup.visible = true; fxGroup.visible = true;
    refreshHUD(); updateHudFast(); updateBodyClasses();
  }
  const modeBar=document.createElement('div')
  modeBar.id='zModeBar'
  modeBar.innerHTML='<button id="zSafe" type="button">安全漫游</button><button id="zNewRound" type="button">重新迎战</button>'
  $('pauseText')?.after(modeBar)
  modeBar.firstElementChild.addEventListener('click',()=>{ if(state.paused)continueExplore() })
  modeBar.lastElementChild.addEventListener('click',()=>{ if(state.paused)restartRun() })
  function hideEnd() { hud.end.classList.remove('show'); hud.end.hidden = true; }
  hud.endRetry.addEventListener('click', e => { e.preventDefault(); restartRun(); });
  hud.endExplore.addEventListener('click', e => { e.preventDefault(); continueExplore(); });
  hud.restart.addEventListener('click', e => { e.preventDefault(); if (S.victory || S.passive) restartRun(); });

  /* ————————————————— 波次控制 ————————————————— */
  function chooseType(mix) { let r = Math.random(); for (const k of Object.keys(mix)) { r -= mix[k]; if (r <= 0) return k; } return 'walker'; }
  function startWave(n) {
    const w = WAVES[n - 1]; S.wave = n; S.waveActive = true; S.waveTotal = w.total; S.spawned = 0; S.spawnRemaining = w.total; S.maxAlive = w.maxAlive; S.spawnT = 0; S.waveTitle = w.title; S.spawnInterval = w.interval;
    showBanner(`第 ${n} / ${WAVES.length} 波 · ${w.title}`, `感染潮来袭 · 共 ${w.total} 只丧尸`, n === WAVES.length ? '守住这一波，学府就能恢复平静' : '使用武器与手雷，别让它们靠近', false, 2600, 2);
    sfx('growl', 0); refreshHUD();
  }
  function updateWaves(dt) {
    if (S.passive || S.victory || S.dead) return;
    if (!S.waveActive) {
      if (S.intermission > 0) { S.intermission -= dt; if (S.intermission <= 0) startWave(S.wave); }
      return;
    }
    const al = aliveCount();
    S.spawnT -= dt;
    if (S.spawnRemaining > 0 && al < S.maxAlive && S.spawnT <= 0) {
      const w = WAVES[S.wave - 1]; let type = (w.specials && w.specials[S.spawned]) || chooseType(w.mix);
      const z = spawnZombie(type); if (z) { S.spawned++; S.spawnRemaining--; S.spawnT = w.interval * rand(1.16, .82); }
    }
    if (S.spawnRemaining === 0 && aliveCount() === 0) {
      S.waveActive = false;
      if (S.wave >= WAVES.length) { finishVictory(); return; }
      S.wave++; S.intermission = 6;
      // supply drop near player after each cleared wave
      const p = getPlayer(); const ammo = S.owned.has('rifle') ? '556' : S.owned.has('shotgun') ? '12g' : '9mm'; dropSupplyNear('ammo', p.px, p.py, ammo, AMMO[ammo].amount); dropSupplyNear('health', p.px, p.py, null, 25); if (S.wave % 2 === 0) dropSupplyNear('throw', p.px, p.py, null, 2, 'grenade');
      S.health = Math.min(S.maxHealth, S.health + 18); sfx('heal');
      showBanner(`第 ${S.wave - 1} 波已清除 · 补给到达`, `下一波 ${WAVES[S.wave - 1].title} · ${S.intermission} 秒后到来`, '已掉落弹药与急救包，趁机捡起周围的发光补给', true, 3600, 2);
      refreshHUD();
    }
  }

  /* ————————————————— 射击 / 近战 / 投掷 ————————————————— */
  function directionFromAngles(h, p) { return new THREE.Vector3(Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)); }
  function raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z; const b = ox * d.x + oy * d.y + oz * d.z; const c2 = ox * ox + oy * oy + oz * oz - r * r; const disc = b * b - c2; if (disc < 0) return -1; const t = -b - Math.sqrt(disc); if (t >= 0) return t; const t2 = -b + Math.sqrt(disc); return t2 >= 0 ? 0 : -1; }
  function zombieHit(o, d, range) {
    let best = null, bt = range;
    for (const z of S.zombies) {
      if (!z.alive || z.spawnT < .22) continue; const s = z.cfg.scale, wx = z.x, wy = z.floor, wz = -z.y;
      const spheres = [[wy + 1.63 * s, .245 * s, 'head'], [wy + 1.08 * s, .38 * s, 'body'], [wy + .55 * s, .27 * s, 'legs']];
      if (z.cfg.fat) {
        // 大胖子/中胖子的肚皮向前隆起：额外增加朝前的受击球，正对肚皮时能清楚打中“戴”字。
        const ang = z.angle || 0, off = (z.cfg.bigFat ? .27 : .21) * s, fx = Math.sin(ang) * off, fz = Math.cos(ang) * off;
        spheres.push([wy + 1.02 * s, (z.cfg.bigFat ? .46 : .40) * s, 'body', fx, fz], [wy + .76 * s, (z.cfg.bigFat ? .40 : .35) * s, 'body', fx * .86, fz * .86]);
      }
      for (const [cy, rad, part, ox = 0, oz = 0] of spheres) { const c = new THREE.Vector3(wx + ox, cy, wz + oz); const t = raySphere(o, d, c, rad); if (t >= 0 && t < bt) { bt = t; best = { z, t, head: part === 'head', part }; } }
    }
    return best;
  }
  // Use the actual height of the effect, rather than the player's capsule.
  function blockedAt(x,y,h,r){
    const span=grid.get(cell(Math.floor(x/5),Math.floor(y/5)))
    if(!span)return false
    for(const c of span){
      if(c.h!=null&&(h-r>c.h||h+r<c.b))continue
      if(x>c.x0-r&&x<c.x1+r&&y>c.y0-r&&y<c.y1+r)return true
    }
    return false
  }
  function wallHit(o, d, range, floor) {
    const step = .16;
    for(let t=step;t<=range;t+=step){
      const x=o.x+d.x*t,y=-o.z-d.z*t,h=o.y+d.y*t
      if(h<ground(x,y))return t
      if(blockedAt(x,y,h,.075))return Math.max(.05,t-.09)
    }
    return Infinity;
  }
  function muzzlePosition(dir) {
    const p = getPlayer(); const right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading));
    return new THREE.Vector3(p.px, camera.position.y, -p.py).add(dir.clone().multiplyScalar(.62)).add(right.multiplyScalar(.17)).add(new THREE.Vector3(0, -.11, 0));
  }
  function fireGunShot(def) {
    const p = getPlayer(); const floor = p.feet;
    const origin = new THREE.Vector3(p.px, camera.position.y, -p.py);
    let baseDir = directionFromAngles(p.heading, p.pitch);
    const right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading));
    const up = new THREE.Vector3(0, 1, 0);
    // 触屏辅助瞄准：准星附近锥形范围内自动吸附到最近的丧尸身体中心，弥补手机触控精度。
    if (IS_TOUCH) {
      let best = null, bestDot = Math.cos(.16);
      for (const z of S.zombies) {
        if (!z.alive || z.spawnT < .22) continue;
        const tx = z.x - p.px, ty = z.floor + 1.05 * z.cfg.scale - camera.position.y, tz = p.py - z.y, len = Math.hypot(tx, ty, tz);
        if (len < .4 || len > def.range) continue;
        const dot = (tx * baseDir.x + ty * baseDir.y + tz * baseDir.z) / len;
        if (dot > bestDot) { bestDot = dot; best = { x: tx / len, y: ty / len, z: tz / len }; }
      }
      if (best) { const k = .62; baseDir.set(baseDir.x * (1 - k) + best.x * k, baseDir.y * (1 - k) + best.y * k, baseDir.z * (1 - k) + best.z * k).normalize(); }
    }
    const muzzle = muzzlePosition(baseDir);
    let anyHit = false, anyHead = false;
    for (let pellet = 0; pellet < (def.pellets || 1); pellet++) {
      const dir = baseDir.clone();
      if (def.spread > 0) {
        const spread = (def.spread + S.spread + (S.recoil * .012)) * (1 - (S.adsBlend || 0) * .56); const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * spread;
        dir.addScaledVector(right, Math.tan(r) * Math.cos(a)).addScaledVector(up, Math.tan(r) * Math.sin(a)).normalize();
      }
      const hit = zombieHit(origin, dir, def.range);
      let hitT = hit ? hit.t : def.range; const wallT = wallHit(origin, dir, hitT, floor);
      if (wallT < hitT) { const pt = origin.clone().addScaledVector(dir, wallT); addTracer(muzzle, pt, 0xffe5b0); addParticles(pt, 0xd7bda1, 3, 1.3, .3, .07); continue; }
      if (hit) {
        const pt = origin.clone().addScaledVector(dir, hit.t);
        const falloff = 1; let dmg = def.damage; if (hit.part === 'head') dmg *= (def.head || 2); if (hit.part === 'legs') dmg *= .72;
        // shotgun pellet distance falloff
        if (def.pellets > 1) dmg *= clamp(1 - hit.t / def.range * .45, .45, 1);
        damageZombie(hit.z, dmg, { head: hit.head, knock: def.kind === 'gun' ? (def.pellets > 1 ? .35 : .45) : 0, angle: p.heading });
        addTracer(muzzle, pt, hit.head ? 0xffd27e : 0xffefc2); addParticles(pt, 0x9e2721, hit.head ? 8 : 4, 2.4, .48, .085); anyHit = true; anyHead = anyHead || hit.head;
      } else { const pt = origin.clone().addScaledVector(dir, def.range); addTracer(muzzle, pt, 0xffe5b0, .055); }
    }
    if (anyHit) { S.hitFlash = .22; S.hitHead = anyHead ? .22 : 0; sfx(anyHead ? 'head' : 'hit'); }
    S.muzzle = .055; S.muzzleId = S.current; S.recoil = Math.min(1.7, S.recoil + def.kick * .45 * (1 - (S.adsBlend || 0) * .3)); S.spread = Math.min(.075, S.spread + def.spread * .9 + .002);
  }
  function fireGun() {
    const def = currentDef(); if (!def || def.kind !== 'gun' || S.dead) return false;
    if (S.reload) return false; if (S.fireCooldown > 0) return false;
    const mag = S.mag[def.id] || 0;
    if (mag <= 0) { S.fireCooldown = .25; sfx('dry'); if ((S.reserve[def.ammo] || 0) > 0) startReload(); else { toast('弹药耗尽 · 切换武器或找弹药', 1200); } return true; }
    S.mag[def.id] = mag - 1; S.fireCooldown = def.interval; S.shotCount++; S.trigger = !!def.auto;
    fireGunShot(def); ejectShell(def); sfx(def.id === 'shotgun' ? 'shotgun' : def.id === 'sniper' ? 'sniper' : def.id === 'rifle' ? 'rifle' : def.id === 'smg' ? 'smg' : 'pistol');
    addRecoil(rand(.006, -.006) + (def.recoil || .012) * rand(.4, -.4), def.recoil + def.recoil * rand(.3, -.15));
    if (S.mag[def.id] === 0 && (S.reserve[def.ammo] || 0) > 0) { S.trigger = false; startReload(); }
    refreshHUD(); return true;
  }
  function swingCrowbar() {
    const def = WEAPONS.crowbar; if (S.fireCooldown > 0 || S.dead) return false; S.fireCooldown = def.interval; S.shotCount++;
    const p = getPlayer(); const fwd = new THREE.Vector3(Math.sin(p.heading), 0, -Math.cos(p.heading)); let hits = 0;
    for (const z of S.zombies) {
      if (!z.alive || z.spawnT < .22) continue; const dx = z.x - p.px, dy = z.y - p.py, d = Math.hypot(dx, dy); if (d > def.range || Math.abs(z.floor - p.feet) > 1.15) continue;
      const dot = (dx * fwd.x + (-dy) * fwd.z) / (d || .001); if (dot < def.arcDot || !walkable(p.px,p.py,p.feet,z.x,z.y,z.floor,.09)) continue;
      const eyeY = p.feet + 1.6, zHeadY = z.floor + 1.62 * z.cfg.scale; const head = Math.abs(eyeY - zHeadY) < .55 && d < 2.2;
      damageZombie(z, def.damage * (head ? def.head : 1), { head, knock: 1.4, angle: Math.atan2(dx, dy), stun: .28 }); hits++;
      const pt = new THREE.Vector3(z.x, z.floor + 1.15 * z.cfg.scale, -z.y); addParticles(pt, 0xa12b23, 5, 2.2, .42, .09);
    }
    sfx('swing'); if (hits) { sfx('hit'); S.hitFlash = .2; S.hitHead = 0; } S.recoil = Math.max(S.recoil, .55); S.muzzle = 0; addRecoil(rand(.02, -.02), rand(.02, .005)); refreshHUD(); return true;
  }
  function throwWeapon(id) {
    const def = WEAPONS[id]; if (!def || def.kind !== 'throw' || S.dead) return false;
    if ((S.counts[id] || 0) <= 0) { equip(null); return false; }
    if (S.fireCooldown > 0) return false; S.fireCooldown = .55; S.counts[id]--; S.shotCount++;
    const p = getPlayer(); const dir = directionFromAngles(p.heading, p.pitch);
    const origin = new THREE.Vector3(p.px, camera.position.y - .13, -p.py).add(dir.clone().multiplyScalar(.5));
    const mesh = buildWeaponModel(id); mesh.scale.setScalar(id === 'bottle' ? 1.25 : 1.4); fxGroup.add(mesh); mesh.position.copy(origin);
    const vel = dir.clone().multiplyScalar(id === 'grenade' ? 11.8 : 17.5).add(new THREE.Vector3(0, id === 'grenade' ? 1.9 : 2.6, 0));
    S.projectiles.push({ kind: id, mesh, pos: origin, vel, fuse: id === 'grenade' ? 2.2 : 99, floor: p.feet, spin: rand(7, 3), broke: false, ownerTime: S.time, speedScale: 1 });
    S.muzzle = 0; S.recoil = Math.max(S.recoil, .5); addRecoil(0, .018); sfx(id === 'grenade' ? 'reload' : 'swing'); S.trigger = false; if (S.counts[id] <= 0) { const fallback = S.lastGun && S.owned.has(S.lastGun) ? S.lastGun : S.hasCrowbar ? 'crowbar' : firstOwned(); equip(fallback); } else refreshHUD();
    return true;
  }
  function firstOwned() { return ORDER.find(id => WEAPONS[id].kind === 'gun' ? S.owned.has(id) : id === 'crowbar' ? S.hasCrowbar : S.counts[id] > 0) || null; }
  function explode(pos, radius, maxDmg, kind) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: kind === 'bottle' ? 0xd9e4ba : 0xffb34c, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); mesh.position.copy(pos); mesh.scale.setScalar(.2); fxGroup.add(mesh);
    const light = new THREE.PointLight(kind === 'bottle' ? 0xfff0c0 : 0xff8f38, 7, radius * 2.4, 2); light.position.copy(pos); fxGroup.add(light);
    S.blasts.push({ mesh, light, t: 0, dur: kind === 'bottle' ? .38 : .6, radius, kind });
    addParticles(pos, kind === 'bottle' ? 0xe2e8c2 : 0xffa13c, kind === 'bottle' ? 18 : 28, 7, .7, .22); if (kind === 'bottle') addParticles(pos, 0x9ed7d0, 12, 4, .55, .08);
    sfx(kind === 'bottle' ? 'glass' : 'explode'); S.camShake = Math.max(S.camShake, kind === 'bottle' ? .6 : 1.35);
    let hitAny = false;
    for (const z of [...S.zombies]) { if (!z.alive) continue; const d = Math.hypot(z.x - pos.x, (z.floor + .85 * z.cfg.scale) - pos.y, -z.y - pos.z); if (d > radius || Math.abs(pos.y-z.floor) > 3.35) continue;
      const dir=new THREE.Vector3(z.x-pos.x,z.floor+.85*z.cfg.scale-pos.y,-z.y-pos.z).normalize(); if(wallHit(pos,dir,d,z.floor)<d)continue;
      const fall = clamp(1 - d / radius, 0, 1); const dmg = maxDmg * (.25 + .75 * fall); const ang = Math.atan2(z.x - pos.x,z.y + pos.z); damageZombie(z, dmg, { knock: 2.5 * fall, angle: ang, stun: kind === 'bottle' ? .85 : .4, head: false }); hitAny = true; }
    if (hitAny) { S.hitFlash = .2; }
    if (kind === 'grenade') S.score += 25;
    refreshHUD();
  }
  function updateProjectiles(dt) {
    if(!S.projectiles.length)return
    const n=Math.max(1,Math.ceil(dt*100))
    for(let j=0;j<n;j++)projectileStep(dt/n)
  }
  function projectileStep(dt) {
    for (let i = S.projectiles.length - 1; i >= 0; i--) {
      const p = S.projectiles[i]; p.fuse -= dt; p.vel.y -= 12.5 * dt; p.pos.addScaledVector(p.vel, dt);
      // floor collision
      const floorY = surface(p.pos.x, -p.pos.z, p.floor); if (Math.abs(floorY-p.floor)<.36) p.floor=floorY; // approximate world floor under projectile
      if (p.pos.y < floorY + .09) { p.pos.y = floorY + .09; if (Math.abs(p.vel.y) > 1.2) p.vel.y = Math.abs(p.vel.y) * (p.kind === 'bottle' ? .2 : .3); else p.vel.y = 0; p.vel.x *= p.kind === 'bottle' ? .72 : .5; p.vel.z *= p.kind === 'bottle' ? .72 : .5; if (p.kind === 'bottle') { explode(p.pos.clone(), 2.5, 95, 'bottle'); removeProjectile(i); continue; } }
      // hit zombie
      let touched = false; for (const z of S.zombies) { if (!z.alive) continue; const dz = p.pos.z + z.y; if (Math.hypot(p.pos.x - z.x, p.pos.y - (z.floor + .95 * z.cfg.scale), dz) < .55 + z.cfg.scale * .18) { touched = true; break; } }
      // world bounds / wall collision
      if (blockedAt(p.pos.x,-p.pos.z,p.pos.y,.1)) { if (p.kind === 'bottle') { explode(p.pos.clone(), 2.5, 100, 'bottle'); removeProjectile(i); continue; } else { p.vel.x *= -.35; p.vel.z *= -.35; p.pos.x += p.vel.x * dt * 2; p.pos.z += p.vel.z * dt * 2; } }
      p.mesh.position.copy(p.pos); p.mesh.rotation.x += dt * p.spin; p.mesh.rotation.z += dt * p.spin * .6;
      if (p.kind === 'bottle' && (touched || p.pos.y < floorY + .16)) { explode(p.pos.clone(), 2.55, 100, 'bottle'); removeProjectile(i); continue; }
      if (p.kind === 'grenade' && p.fuse <= 0) { explode(p.pos.clone(), 6.2, 260, 'grenade'); removeProjectile(i); continue; }
      if (p.pos.y < -30 || S.time - p.ownerTime > 8) { if (p.kind === 'grenade') explode(p.pos.clone(), 6.2, 260, 'grenade'); removeProjectile(i); continue; }
    }
  }
  function removeProjectile(i) { const p = S.projectiles[i]; if (!p) return; releaseObject(p.mesh); S.projectiles.splice(i, 1); }
  function updateBlasts(dt) { for (let i = S.blasts.length - 1; i >= 0; i--) { const b = S.blasts[i]; b.t += dt; const k = clamp(b.t / b.dur, 0, 1); b.mesh.scale.setScalar(.25 + k * b.radius * .85); b.mesh.material.opacity = (1 - k) * .6; b.light.intensity = (1 - k) * 8; if (b.t >= b.dur) { releaseObject(b.mesh); if (b.light.parent) b.light.parent.remove(b.light); S.blasts.splice(i, 1); } } }

  /* ————————————————— 输入 ————————————————— */
  function weaponPrimary() {
    if (S.dead || S.passive || state.paused || state.mapOpen || state.helpOpen || isVisibleHeld()) return false;
    const def = currentDef(); if (!def) { toast('空手 · 先按 E 拾取发光武器', 1400); return false; }
    if (def.kind === 'gun') return fireGun(); if (def.kind === 'melee') return swingCrowbar(); if (def.kind === 'throw') return throwWeapon(S.current);
    return false;
  }
  function pointerDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || state.uiFree || S.dead || S.passive || isVisibleHeld() || e.pointerType === 'touch') return false;
    if (e.button === 2) { const gd = currentDef(); if (gd && gd.kind === 'gun' && !S.reload) { S.ads = true; return true; } return false; }
    if (e.button !== 0) return false;
    const def = currentDef(); if (!def) return false;
    if (def.kind === 'gun') { if (fireGun()) { S.trigger = !!def.auto; } else S.trigger = !!def.auto && !S.reload; return true; }
    if (def.kind === 'melee') { swingCrowbar(); return true; }
    if (def.kind === 'throw') { throwWeapon(S.current); return true; }
    return false;
  }
  function pointerUp(e) { if (!e) return; if (e.button === 0) S.trigger = false; if (e.button === 2) S.ads = false; }
  function cancelAllInputs() {
    S.trigger=false;S.touchFire=false;S.ads=false
    if(hud.touchFire.classList.contains('down'))hud.touchFire.classList.remove('down')
  }
  function handleKeyDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return false;
    if(isVisibleHeld()|| (S.passive && e.code!=='KeyY'))return false;
    if (e.code === 'Tab') { if (!e.repeat) cycleWeapon(e.shiftKey ? -1 : 1); return true; }
    if (e.code === 'KeyR') { const d = currentDef(); if (d && d.kind === 'gun') { if (!e.repeat) startReload(); return true; } if (d) {toast('当前道具无需装填',1000);return true} return false; }
    if (e.code === 'KeyC') { if (!e.repeat) quickCrowbar(); return true; }
    if (e.code === 'KeyY') { if (!e.repeat && (S.victory || S.passive)) { restartRun(); return true; } return S.victory || S.passive; }
    return false;
  }
  window.addEventListener('wheel', e => { if (!state.started || state.paused || state.mapOpen || state.helpOpen || state.uiFree || S.dead) return; if (isVisibleHeld() || S.passive || !hasAnyChoice()) return; e.preventDefault(); cycleWeapon(e.deltaY >= 0 ? 1 : -1); }, { passive: false });
  window.addEventListener('blur', cancelAllInputs);
  // Touch fire / reload / switch
  function bindTouchBtn(el, down, up) {
    if (!el) return; el.addEventListener('pointerdown', e => { e.preventDefault(); if (!state.started || state.paused || state.mapOpen || state.helpOpen || S.dead || S.passive || isVisibleHeld()) return; try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('down'); down && down(e); }, { passive: false });
    const end = e => { if (e) { try { e.preventDefault(); } catch (_) {} } el.classList.remove('down'); up && up(e); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  bindTouchBtn(hud.touchFire, e => { const def = currentDef(); if (!def) { toast('空手 · 先拾取武器', 1200); return; } if (def.kind === 'gun') { if (fireGun()) S.touchFire = !!def.auto; else if (!S.reload) S.touchFire = !!def.auto; } else if (def.kind === 'melee') swingCrowbar(); else if (def.kind === 'throw') throwWeapon(S.current); }, () => { S.touchFire = false; });
  hud.touchReload.addEventListener('click', e => { e.preventDefault(); startReload(); });
  hud.touchSwitch.addEventListener('click', e => { e.preventDefault(); cycleWeapon(1); });
  // touch guide additions
  try {
    const grid = document.querySelector('#touchHelp .touch-help-grid'); if (grid && !document.getElementById('zHelpAdded')) {
      const extra = IS_TOUCH ? [['动作', '右侧圆键', '轻按操作，连续动作可长按'],['投掷','切换后轻按','选择投掷物后点投掷'],['切换', '右侧切换', '轮换已拾取的道具'],['换弹', '右侧换弹', '给当前道具补充弹药'],['安全漫游','暂停菜单', '关闭感染潮，保留探索'],['重新迎战', '暂停菜单', '回到起点开始新一轮']] : [['开火 / 挥棍', '左键', '枪械射击 · 撬棍近战'], ['右键瞄准', '按住右键', '缩小视野并减少散布'], ['投掷', 'Tab 选雷瓶', '手榴弹 / 啤酒瓶 · 再点左键'], ['切换武器', 'Tab / 滚轮', '枪械 / 撬棍 / 投掷物'], ['换弹', 'R', '为当前枪械装填'], ['快速撬棍', 'C', '枪械与撬棍之间切换'], ['再来一轮', 'Y', '通关或安全漫游后重开']];
      const wrap = document.createElement('div'); wrap.id = 'zHelpAdded'; wrap.style.display = 'contents';
      wrap.innerHTML = extra.map(([a, b, c]) => `<button class="th-item" type="button"><span class="th-keys"><kbd>${a}</kbd><em>${b}</em></span><b>${c}</b></button>`).join(''); grid.appendChild(wrap);
    }
  } catch (_) {}

  /* ————————————————— 主更新 ————————————————— */
  function update(dt, now) {
    if (!state.started) return;
    const active = !state.paused && !state.mapOpen && !state.helpOpen && !S.dead
    const sport = isVisibleHeld()
    const gm = currentDef();
    if (!active || !gm || gm.kind !== 'gun') S.ads = false;
    const adsWanted = S.ads && active && !sport && !S.passive && gm && gm.kind === 'gun' && !S.reload;
    S.adsBlend = lerp(S.adsBlend || 0, adsWanted ? 1 : 0, Math.min(1, dt * 13));
    if (S.sport !== sport) {
      S.sport=sport
      cancelAllInputs()
      if(!sport && !S.passive && !S.victory){
        S.resumeDelay=3
        toast('运动结束 · 3 秒后恢复感染潮',2300)
      }
      for(const z of S.zombies){ z.group.visible=!sport; if(z.bar)z.bar.visible=false }
      fxGroup.visible=!sport
      pickupGroup.visible=!sport
      viewRoot.visible=false
      updateBodyClasses()
      refreshHUD()
    }
    if(!active||sport||S.passive){
      viewRoot.visible=false
      cancelAllInputs()
      updateHudFast()
      return
    }
    if(S.resumeDelay>0) S.resumeDelay=Math.max(0,S.resumeDelay-dt)
    now=S.time*1000
    // decay feedback even while paused? keep freeze.
    if (active) {
      if (!S.startedOnce) { S.startedOnce = true; S.intermission = 7.0; spawnOpeningZombie(); }
      S.time += dt; S.fireCooldown = Math.max(0, S.fireCooldown - dt); S.spread = Math.max(0, S.spread - dt * .075); S.recoil = Math.max(0, S.recoil - dt * 1.9); S.muzzle = Math.max(0, S.muzzle - dt); S.hurtFlash = Math.max(0, S.hurtFlash - dt * 1.2); S.hitFlash = Math.max(0, S.hitFlash - dt); S.hitHead = Math.max(0, S.hitHead - dt); S.camShake = Math.max(0, S.camShake - dt * 2.4);
      S.hitDir = Math.max(0, (S.hitDir || 0) - dt * 1.1);

      if (S.reload) { S.reload.t -= dt; if (S.reload.t <= 0) finishReload(); }

      // holding the mouse fires automatic weapons continuously; semi-auto guns need a fresh click
      if (!IS_TOUCH && S.trigger) { const td = currentDef(); if (td && td.kind === 'gun') { if (!fireGun()) { if (S.reload || !td.auto) S.trigger = false; } } else S.trigger = false; }
      // touch auto fire
      if (IS_TOUCH) { const def = currentDef(); if (S.touchFire && def && def.kind === 'gun' && !S.reload) { if (fireGun()) S.touchFire = !!def.auto; else if (S.fireCooldown <= 0) S.touchFire = false; } }
      if(!S.resumeDelay){updateWaves(dt); updateZombies(dt, now)} if(S.dead)return; if(!S.resumeDelay)updateProjectiles(dt); updateBlasts(dt); updateParticles(dt);
      // move floaters projected above world for damage numbers? simple centered top; clear anchors fine
      animatePickups(dt, now); updateViewmodel(dt, now);
    } else { animatePickups(0, now); }
    refreshHUD(); updateHudFast(); updateBodyClasses();
  }
  function updateViewmodel(dt, now) {
    const id = S.current, def = currentDef();
    for (const k of Object.keys(viewModels)) { if (k !== id) viewModels[k].visible = false; }
    if (!id || !def) { viewArm.visible = false; viewRoot.visible = false; return; }
    viewRoot.visible = !isVisibleHeld() && !S.dead && state.started && !state.mapOpen && !state.helpOpen;
    const m = viewModels[id]; m.visible = true; viewArm.visible = false;
    const b = viewBase[id];
    const ad = def.kind === 'gun' ? (S.adsBlend || 0) : 0;
    const rec = S.recoil; const sway = Math.sin(now / 850) * .006, swy = Math.cos(now / 1100) * .004;
    viewRoot.position.set(sway + rec * .014, swy - Math.max(0, rec) * .008, rec * .018);
    viewRoot.rotation.set(-rec * .08, rec * .015, rec * .02);
    m.position.set(b[0] * (1 - .68 * ad) + Math.sin(now / 650) * .004, b[1] + ad * .062 + Math.cos(now / 780) * .005 - rec * .025, b[2] + ad * .105 + rec * .06);
    m.rotation.set(b[3] - rec * .12 + ad * .014, b[4] + Math.sin(now / 900) * .012 - ad * .019, b[5] + rec * .03 - ad * .035);
    if (viewArm.visible) { viewArm.position.set(b[0] * .8, b[1] * .82 - recoilArm, b[2] - .045); viewArm.rotation.x = -.12 - rec * .1; }
    for (const k of Object.keys(viewMuzzles)) { const fm = viewMuzzles[k]; if (fm) fm.visible = S.muzzle > 0 && S.muzzleId === k && k === id; }
    if (S.muzzle > 0 && viewMuzzles[id]) { const fm = viewMuzzles[id]; fm.material.opacity = 1; fm.scale.setScalar(rand(1.5, .85)); fm.rotation.z += dt * 24; }
  }
  let recoilArm = 0;
  function applyCamera(now) {
    if (!state.started) return;
    if (!state.paused && !state.mapOpen && !state.helpOpen && !isVisibleHeld() && !ctx.reduced && S.camShake > .001) { const t = now / 1000, k = S.camShake; camera.position.x += Math.sin(t * 93) * k * .038; camera.position.y += Math.sin(t * 127) * k * .026; camera.rotation.z += Math.sin(t * 71) * k * .015; camera.rotation.x += Math.sin(t * 113) * k * .006; }
  }
  function postUpdate(dt, now) { if (!state.started) return; S.recoil = Math.max(0, S.recoil - dt * 1.9); S.muzzle = Math.max(0, S.muzzle - dt); recoilArm = S.recoil * .04; }

  /* ————————————————— 初始化 ————————————————— */
  buildInitialPickups();
  
  // Periodic update of HUD even when nothing calls update? update is called each frame after start; interval helps init labels.
  updateBodyClassesOnce(); refreshHUD(); updateHudFast();

  const api = {
    update, applyCamera, handleKeyDown, pointerDown, pointerUp, cancelAllInputs, pickupInfo, tryPickup,
    damagePlayer, damageZombie, explode, restartRun, continueExplore, leaveToMenu,
    isRoamMode() { return !!S.passive; },
    get adsBlend() { return S.adsBlend || 0; },
    get state() {
      const p = getPlayer(), def = currentDef();
      return {
        started: state.started, time: +S.time.toFixed(2), resumeDelay: +(S.resumeDelay||0).toFixed(2), sport: !!S.sport, wave: S.wave, waveActive: S.waveActive, waveTitle: S.waveTitle, waveTotal: S.waveTotal, spawned: S.spawned, spawnRemaining: S.spawnRemaining, intermission: +S.intermission.toFixed(2), maxAlive: S.maxAlive,
        ads: +(S.adsBlend || 0).toFixed(2), openingSpawned: !!S.openingSpawned,
        kills: S.kills, headshots: S.headshots, score: S.score, health: S.health, maxHealth: S.maxHealth, dead: S.dead, passive: S.passive, victory: S.victory,
        current: S.current, owned: [...S.owned], hasCrowbar: S.hasCrowbar, counts: { ...S.counts }, mag: { ...S.mag }, reserve: { ...S.reserve }, reload: S.reload ? { id: S.reload.id, t: +S.reload.t.toFixed(2), dur: S.reload.dur } : null, fireCooldown: +S.fireCooldown.toFixed(2), trigger: S.trigger, touchFire: S.touchFire, spread: +S.spread.toFixed(3), recoil: +S.recoil.toFixed(3), shots: S.shotCount, hits: S.hitCount,
        weapons: ORDER.reduce((o, id) => { o[id] = { name: WEAPONS[id].name, kind: WEAPONS[id].kind }; return o; }, {}),
        zombies: S.zombies.map(z => ({ type: z.type, hp: +z.hp.toFixed(1), maxHp: z.maxHp, x: +z.x.toFixed(2), y: +z.y.toFixed(2), floor: +z.floor.toFixed(2), alive: z.alive, spawnT: +z.spawnT.toFixed(2), state: z.state, dist: +Math.hypot(z.x - p.px, z.y - p.py).toFixed(2), spawnDist: +(z.spawnDist || 0).toFixed(2), age: +(z.age || 0).toFixed(2), angle: +z.angle.toFixed(2) })),
        pickups: S.pickups.filter(q => !q.taken).map(q => ({ key: q.key, kind: q.spec.kind, id: q.id, ammo: q.spec.ammo || null, amount: q.spec.amount || 0, x: +q.x.toFixed(2), y: +q.y.toFixed(2), floor: +q.floor.toFixed(2), taken: q.taken })),
        projectiles: S.projectiles.map(q => ({ kind: q.kind, x: +q.pos.x.toFixed(2), y: +q.pos.y.toFixed(2), z: +q.pos.z.toFixed(2), fuse: +q.fuse.toFixed(2) })),
        floaters: S.floaters.length, shells: S.shells.filter(q => q.life > 0).length, lootSeed: S.lootSeed, lootLayout: S.lootLayout, saved: { ...saved },
        caches: { viewWeapon: S.current, visiblePickups: S.pickups.filter(q => !q.taken).length, zVisible: document.body.classList.contains('zombie-live') }, hud: { wave: hud.wave.textContent, weaponName: hud.name.textContent, ammoMag: hud.mag.textContent, ammoReserve: hud.reserve.textContent, hp: hud.hpNum.textContent, hint: hud.hint.textContent, kills: hud.kills.textContent, inv: hud.inv.textContent, restartHidden: hud.restart.hidden }
      };
    },
    debug: {
      addPickup, dropSupplyNear, spawnZombie, startWave, finishVictory, playerDie, get S() { return S; }, setCurrent(id) { equip(id); }, give(id, qty = 1) { if (WEAPONS[id].kind === 'gun') { S.owned.add(id); S.mag[id] = S.mag[id] ?? WEAPONS[id].mag; S.reserve[WEAPONS[id].ammo] = (S.reserve[WEAPONS[id].ammo] || 0) + qty * WEAPONS[id].reserve; S.lastGun = id; } else if (id === 'crowbar') S.hasCrowbar = true; else S.counts[id] = (S.counts[id] || 0) + qty; equip(id); refreshHUD(); },
      fireAt(x, y, z) { /* aim helper: set heading/pitch toward world point */ const p = getPlayer(); const dx = x - p.px, dy = y - p.py, d = Math.hypot(dx, dy); const dxw = dx, dzw = -dy; const eye = p.feet + 1.62; const dyw = z - eye; const len = Math.hypot(dxw, dzw, dyw) || 1; ctx.setAim(Math.atan2(dxw, -dzw) * RAD, Math.asin(dyw / len)); return weaponPrimary(); },
      teleport(x, y) { setPlayer(x, y, 0, 0); },
      giveAmmo(type, n) { S.reserve[type] = (S.reserve[type] || 0) + n; refreshHUD(); },
      killAll() { for (const z of [...S.zombies]) if (z.alive) killZombie(z, 'debug', {}); refreshHUD(); },
      completeWave() { if (S.waveActive) { S.spawnRemaining = 0; for (const z of [...S.zombies]) if (z.alive) killZombie(z, 'debug', {}); } },
      aimAt(x, y, z) { const p = getPlayer(); const dx = x - p.px, dy = y - p.py; const eye = p.feet + 1.6; const len = Math.hypot(dx, dy, z - eye) || 1; ctx.setAim(Math.atan2(dx, dy) * RAD, Math.asin((z - eye) / len)); },
    },
  };
  return api;
}
