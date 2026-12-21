import * as THREE from 'three';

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
  bottle: { kind: 'throw', order: 7, name: '啤酒瓶', short: '啤酒瓶', typeLabel: '抛掷 · 撞击即碎 · 范围伤害与眩晕', hint: '左键抛出 · 击中立刻碎裂' },
};
const ORDER = ['crowbar', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'grenade', 'bottle'];
for (const [id, def] of Object.entries(WEAPONS)) def.id = id;

const GUN_TYPES = {
  walker: { label: '游荡者', hp: 68, speed: 1.5, damage: 10, scale: 1, reach: 1.2, atkCd: 1.08, score: 100, shirt: 0x425a4e, pants: 0x28313a, skin: 0x7d9b6d, eye: 0xff4c2d },
  runner: { label: '疾行者', hp: 44, speed: 2.75, damage: 8, scale: .93, reach: 1.08, atkCd: .76, score: 150, shirt: 0x6e5a31, pants: 0x322c2a, skin: 0x9a9b62, eye: 0xff7038 },
  brute: { label: '巨躯者', hp: 235, speed: 1.08, damage: 22, scale: 1.36, reach: 1.42, atkCd: 1.36, score: 420, shirt: 0x5b2e28, pants: 0x252025, skin: 0x8f755e, eye: 0xff2c1f },
};
const WAVES = [
  { title: '课间骚动', total: 8, maxAlive: 5, interval: .9, mix: { walker: 1 } },
  { title: '走廊回响', total: 12, maxAlive: 7, interval: .8, mix: { walker: .7, runner: .3 } },
  { title: '操场合围', total: 16, maxAlive: 9, interval: .72, mix: { walker: .56, runner: .32, brute: .12 } },
  { title: '暮色逼近', total: 21, maxAlive: 10, interval: .65, mix: { walker: .48, runner: .38, brute: .14 } },
  { title: '终局 · 学府突围', total: 26, maxAlive: 12, interval: .58, mix: { walker: .43, runner: .39, brute: .18 } },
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
    spread: 0, dead: false, passive: false, victory: false, startedOnce: false, ended: false,
    pickups: [], zombies: [], tracers: [], projectiles: [], blasts: [], particles: [], floaters: [], suppliesGiven: 0,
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
    if (freeAt(x0, y0, floor, rad)) return [x0, y0];
    for (let r = Math.max(.35, r0 || .35); r <= r1; r += .38) {
      for (let a = 0; a < TAU; a += TAU / 12) { const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; if (freeAt(x, y, floor, rad)) return [x, y]; }
    }
    return null;
  }
  function isVisibleHeld() { return !!(sports && (sports.heldBallId || sports.controlledBallId)); }

  /* ————————————————— 共享材质/几何 ————————————————— */
  const matCache = new Map();
  function mat(color, rough = .65, metal = .25, opts = {}) {
    const key = color + '|' + rough + '|' + metal + '|' + JSON.stringify(opts);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...opts });
    matCache.set(key, m); return m;
  }
  function part(parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
  }
  const box = (p, w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0, rough = .55, metal = .45) => part(p, new THREE.BoxGeometry(w, h, d), mat(color, rough, metal), x, y, z, rx, ry, rz);
  const cyl = (p, r, len, color, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, rough = .45, metal = .6, radial = 10) => part(p, new THREE.CylinderGeometry(r, r, len, radial), mat(color, rough, metal), x, y, z, rx, ry, rz);
  const sph = (p, r, color, x, y, z, sx = 1, sy = 1, sz = 1, rough = .6, metal = .2) => { const m = part(p, new THREE.SphereGeometry(r, 12, 8), mat(color, rough, metal), x, y, z); m.scale.set(sx, sy, sz); return m; };

  /* ————————————————— 武器模型（朝向 -Z） ————————————————— */
  function buildWeaponModel(id) {
    const g = new THREE.Group(); g.userData.weaponId = id;
    if (id === 'pistol') {
      box(g, .15, .115, .42, 0x6e7a82, 0, .035, -.06, 0, 0, 0, .36, .82);
      box(g, .105, .235, .13, 0x1e252b, 0, -.135, .075, .25, 0, 0, .78, .25);
      box(g, .13, .04, .26, 0x3d474e, 0, -.045, -.055);
      cyl(g, .026, .22, 0x20272c, 0, .04, -.31);
      box(g, .045, .055, .05, 0xd3b569, 0, .105, -.19);
      const flash = sph(g, .09, 0xffe5a0, 0, .045, -.49, .8, .8, 1.7, .1, 0); flash.material = mat(0xffe6a2, .3, .1, { emissive: 0xffc55c, emissiveIntensity: 4 }); flash.visible = false; flash.userData.flashRoot = true;
    } else if (id === 'smg') {
      box(g, .155, .15, .52, 0x46525a, 0, .02, -.12, 0, 0, 0, .42, .72);
      box(g, .095, .29, .12, 0x232b31, 0, -.2, -.07, -.12, 0, 0, .78, .2);
      cyl(g, .027, .36, 0x22292e, 0, .035, -.55);
      box(g, .105, .12, .22, 0x51625c, 0, .025, .29);
      box(g, .08, .16, .08, 0x262e33, 0, -.09, -.05, 0, 0, 0);
      box(g, .04, .055, .045, 0xd3b569, 0, .108, .07);
      box(g, .14, .035, .22, 0x2b3338, 0, .11, -.17);
      const flash = sph(g, .085, 0xffe5a0, 0, .035, -.78, .8, .8, 1.9); flash.material = mat(0xffe6a2, .3, .1, { emissive: 0xffc55c, emissiveIntensity: 4 }); flash.visible = false;
    } else if (id === 'shotgun') {
      cyl(g, .036, 1.0, 0x2b3238, 0, .045, -.48);
      cyl(g, .031, .86, 0x525d64, 0, -.01, -.41);
      box(g, .125, .105, .28, 0x2e373d, 0, .015, -.12);
      box(g, .13, .115, .26, 0x855a33, 0, -.07, -.37, 0, 0, 0, .8, .06);
      box(g, .14, .19, .42, 0x7a4c29, 0, -.095, .27, -.1, 0, 0, .8, .05);
      box(g, .125, .14, .2, 0x353c42, 0, .01, .02);
      cyl(g, .04, .09, 0xbfb48e, 0, .015, -.99, Math.PI / 2, 0, 0, .6, .2);
      const flash = sph(g, .13, 0xffe5a0, 0, .042, -1.02, .8, .8, 2.1); flash.material = mat(0xffe6a2, .3, .1, { emissive: 0xffc55c, emissiveIntensity: 4 }); flash.visible = false;
    } else if (id === 'rifle') {
      box(g, .135, .14, .5, 0x34434b, 0, .01, -.12, 0, 0, 0, .4, .75);
      box(g, .115, .11, .32, 0x52645a, 0, .015, -.4);
      cyl(g, .024, .6, 0x20282e, 0, .035, -.64);
      cyl(g, .04, .17, 0x2d363c, 0, .035, -.77);
      box(g, .085, .27, .13, 0x20292e, 0, -.18, -.06, -.2, 0, 0, .76, .25);
      box(g, .1, .16, .1, 0x273239, 0, -.11, .13, .05, 0, 0);
      box(g, .11, .145, .37, 0x48554f, 0, .005, .29);
      box(g, .08, .065, .08, 0x1d2429, 0, .118, -.1);
      box(g, .04, .05, .045, 0xd3b569, 0, .108, .02);
      const flash = sph(g, .1, 0xffe5a0, 0, .035, -.88, .8, .8, 1.9); flash.material = mat(0xffe6a2, .3, .1, { emissive: 0xffc55c, emissiveIntensity: 4 }); flash.visible = false;
    } else if (id === 'sniper') {
      cyl(g, .027, 1.08, 0x20282e, 0, .035, -.55);
      cyl(g, .045, .22, 0x2b343a, 0, .035, -1.04);
      box(g, .115, .115, .46, 0x29383d, 0, .02, -.12, 0, 0, 0, .4, .75);
      box(g, .12, .2, .55, 0x6d4b32, 0, -.09, .34, -.12, 0, 0, .82, .05);
      box(g, .14, .23, .16, 0x5b3b26, 0, -.07, .62, -.5, 0, 0, .82, .05);
      cyl(g, .058, .32, 0x1d252a, 0, .16, -.13);
      cyl(g, .07, .05, 0x11181c, 0, .16, -.31);
      cyl(g, .067, .05, 0x39484e, 0, .16, .045);
      box(g, .055, .12, .07, 0x1e272c, 0, .09, -.12);
      box(g, .09, .1, .1, 0x2a3238, 0, -.075, .04);
      box(g, .03, .055, .05, 0xcbb073, 0, .09, .06);
      const flash = sph(g, .11, 0xffe5a0, 0, .035, -1.17, .75, .75, 2.0); flash.material = mat(0xffe6a2, .3, .1, { emissive: 0xffc55c, emissiveIntensity: 4 }); flash.visible = false;
    } else if (id === 'crowbar') {
      cyl(g, .033, 1.04, 0x8d2d28, 0, 0, -.2, Math.PI / 2, 0, 0, .45, .55, 8);
      box(g, .11, .065, .2, 0xa33a33, .035, .02, -.73, 0, 0, .5, .45, .55);
      cyl(g, .036, .2, 0x9e3a32, .065, .085, -.79, 0, 0, .95, .45, .55, 8);
      cyl(g, .043, .18, 0x2c2828, 0, 0, .34, Math.PI / 2, 0, 0, .9, .05, 8);
    } else if (id === 'grenade') {
      sph(g, .115, 0x445b39, 0, .0, -.08, .92, 1.15, .92, .62, .42);
      box(g, .06, .085, .06, 0x8e8e78, 0, .15, -.08, 0, 0, 0, .5, .6);
      box(g, .15, .035, .04, 0xb8a66a, .05, .115, -.08, 0, 0, -.35, .6, .4);
      cyl(g, .035, .03, 0x717b65, .09, .07, -.08, 0, 0, Math.PI / 2);
      box(g, .18, .02, .02, 0x2b2b25, 0, 0, -.08);
    } else if (id === 'bottle') {
      cyl(g, .071, .3, 0x5a3a22, 0, -.01, -.08, 0, 0, 0, .3, .15, 10);
      cyl(g, .038, .17, 0x68462a, 0, .16, -.08, 0, 0, 0, .3, .15, 10);
      cyl(g, .04, .06, 0x201c16, 0, .265, -.08, 0, 0, 0, .5, .2, 10);
      cyl(g, .074, .11, 0xbf9b58, 0, -.015, -.08, 0, 0, 0, .55, .05, 10);
      box(g, .13, .085, .005, 0xd5c6a0, 0, -.01, -.151, 0, 0, 0, .8, 0);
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
      grenade: [.25, -.21, -.72, 0, -.15, .02], bottle: [.26, -.21, -.7, 0, -.12, .04],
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
    <div class="z-hud-head"><span class="z-kicker"><i></i>CAMPUS OUTBREAK</span><span id="zWave">第 1 / 5 波 · 准备</span></div>
    <div class="z-vitals"><span class="z-cross">+</span><div class="z-hp"><i id="zHealthBar"></i></div><b id="zHealthNum">100</b></div>
    <div class="z-weapon-row"><div class="z-wmeta"><small id="zWeaponType">尚未武装</small><b id="zWeaponName">空手</b></div><div class="z-ammo"><b id="zAmmoMag">—</b><i>/</i><span id="zAmmoReserve">—</span></div></div>
    <div class="z-status-row"><span id="zReloadHint">先按 E 拾取身边发光的武器</span><span id="zKills">击杀 0</span></div>
    <div class="z-inventory" id="zInventory"></div>
    <div class="z-hint-row"><span id="zHint">左键 射击/挥击 · Tab/滚轮 切换 · R 换弹</span><button id="zRestartBtn" type="button" hidden>再来一轮</button></div>
  </div>
  <div id="zCrosshair" class="z-crosshair" aria-hidden="true"><i class="zch t"></i><i class="zch r"></i><i class="zch b"></i><i class="zch l"></i><i class="zch dot"></i></div>
  <div id="zHitmarker" class="z-hitmarker" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div id="zDamageFlash" class="z-damage-flash" aria-hidden="true"></div>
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
  let lastHudKey = '';
  function updateBodyClasses() {
    const held = isVisibleHeld();
    document.body.classList.toggle('zombie-live', state.started && !S.passive);
    document.body.classList.toggle('z-gun', state.started && !held && !!S.current && WEAPONS[S.current] && WEAPONS[S.current].kind !== 'melee');
    document.body.classList.toggle('z-melee', state.started && !held && S.current === 'crowbar');
    document.body.classList.toggle('z-throw', state.started && !held && !!S.current && WEAPONS[S.current] && WEAPONS[S.current].kind === 'throw');
    document.body.classList.toggle('z-sports-held', held);
    document.body.classList.toggle('z-dead', S.dead);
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
    const waveInfo = S.passive ? '安全漫游' : S.victory ? '危机解除' : !state.started ? '准备中' : S.waveActive ? `第 ${S.wave} / ${WAVES.length} 波 · ${S.waveTitle}` : `第 ${S.wave} / ${WAVES.length} 波 · ${S.intermission.toFixed(1)} 秒后来袭`;
    const h = weaponHud(def);
    const key = [waveInfo, Math.round(S.health), h.type, h.name, h.mag, h.reserve, h.hint, S.kills, S.score, S.current, S.reload ? 'r' : '', S.victory ? 'v' : '', S.passive ? 'p' : ''].join('¦');
    if (key !== lastHudKey) {
      lastHudKey = key;
      hud.wave.textContent = waveInfo;
      hud.hpBar.style.transform = `scaleX(${hpRatio.toFixed(3)})`;
      hud.hpNum.textContent = Math.max(0, Math.round(S.health));
      hud.root.classList.toggle('low-hp', hpRatio <= .32);
      hud.type.textContent = h.type; hud.name.textContent = h.name; hud.mag.textContent = h.mag; hud.reserve.textContent = h.reserve; hud.hint.textContent = h.hint;
      hud.kills.textContent = `击杀 ${S.kills}`;
      hud.restart.hidden = !(S.victory || S.passive);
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
    if (hud.root) hud.root.classList.toggle('z-visible', state.started);
    const def = currentDef();
    const showZCross = state.started && !isVisibleHeld() && !S.dead && (def && (def.kind === 'gun' || def.kind === 'melee'));
    hud.cross.classList.toggle('show', !!showZCross);
    hud.cross.classList.toggle('melee', S.current === 'crowbar');
    hud.touch.classList.toggle('show', !!(state.started && IS_TOUCH && !S.dead && !S.passive));
    const label = def && def.kind === 'throw' ? '投掷' : S.current === 'crowbar' ? '挥棍' : '开火';
    if (hud.touchFire.textContent !== label) hud.touchFire.textContent = label;
  }
  function updateBodyClassesOnce() { updateBodyClasses(); }

  /* ————————————————— 拾取物 ————————————————— */
  const pickupGroup = new THREE.Group(); pickupGroup.name = 'zombiePickups'; scene.add(pickupGroup);
  const glowTex = makeGlowTexture();
  const PICKUP_SPECS = [
    { kind: 'weapon', id: 'pistol', x: 34.2, y: 39.6 }, { kind: 'weapon', id: 'crowbar', x: 36.4, y: 39.5 },
    { kind: 'weapon', id: 'smg', x: 5.4, y: 48.2 }, { kind: 'weapon', id: 'shotgun', x: -24.7, y: 29.6 }, { kind: 'weapon', id: 'rifle', x: 67.1, y: -55.2 }, { kind: 'weapon', id: 'sniper', x: -15.4, y: 89.0 },
    { kind: 'ammo', ammo: '9mm', amount: 30, x: 37.4, y: 45.4 }, { kind: 'ammo', ammo: '9mm', amount: 30, x: -11.0, y: 87.2 }, { kind: 'ammo', ammo: '9mm', amount: 30, x: 63.0, y: -52.0 },
    { kind: 'ammo', ammo: '12g', amount: 12, x: -26.5, y: 28.7 }, { kind: 'ammo', ammo: '12g', amount: 12, x: 69.0, y: -55.5 },
    { kind: 'ammo', ammo: '556', amount: 30, x: 64.2, y: -50.0 }, { kind: 'ammo', ammo: '556', amount: 30, x: 30.0, y: 48.3 },
    { kind: 'ammo', ammo: '762', amount: 10, x: -17.0, y: 87.2 },
    { kind: 'throw', id: 'grenade', amount: 2, x: 31.2, y: 41.8 }, { kind: 'throw', id: 'grenade', amount: 2, x: -20.0, y: 31.3 }, { kind: 'throw', id: 'grenade', amount: 2, x: 69.0, y: -57.0 }, { kind: 'throw', id: 'grenade', amount: 2, x: -10.4, y: 86.0 },
    { kind: 'throw', id: 'bottle', amount: 3, x: 37.6, y: 39.3 }, { kind: 'throw', id: 'bottle', amount: 2, x: -22.8, y: 28.6 }, { kind: 'throw', id: 'bottle', amount: 2, x: -17.6, y: 85.5 }, { kind: 'throw', id: 'bottle', amount: 2, x: 65.5, y: -56.5 },
    { kind: 'health', amount: 35, x: 32.0, y: 40.4 }, { kind: 'health', amount: 35, x: -26.0, y: 31.0 }, { kind: 'health', amount: 35, x: -13.4, y: 84.4 }, { kind: 'health', amount: 35, x: 70.0, y: -53.0 },
  ];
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
  function addPickup(spec, dynamic = false) {
    let floor = spec.floor != null ? spec.floor : floorAt(spec.x, spec.y);
    let x = spec.x, y = spec.y;
    if (!freeAt(x, y, floor, .18)) { const near = findFreeNear(x, y, floor, 0, 3.5, .22); if (!near) return null; x = near[0]; y = near[1]; floor = floorAt(x, y); }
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
    else if (spec.kind === 'ammo') {
      prop = new THREE.Group();
      box(prop, .42, .23, .28, 0x263c34, 0, 0, 0, 0, 0, 0, .62, .25); box(prop, .43, .045, .29, AMMO[spec.ammo].color, 0, .07, 0); box(prop, .3, .08, .04, 0xf3e6bd, 0, -.01, .15, 0, 0, 0, .7, .05);
      part(prop, new THREE.TorusGeometry(.13, .018, 6, 20), mat(AMMO[spec.ammo].color, .4, .4, { emissive: AMMO[spec.ammo].color, emissiveIntensity: .25 }), -.11, .17, 0, Math.PI / 2, 0, 0);
    } else {
      prop = new THREE.Group();
      box(prop, .34, .24, .25, 0x7d322d, 0, 0, 0, 0, 0, 0, .65, .2); box(prop, .19, .05, .02, 0xffe0d2, 0, .025, .126, 0, 0, 0, .7, 0); box(prop, .05, .13, .02, 0xffe0d2, 0, .025, .126, 0, 0, 0, .7, 0);
      box(prop, .14, .045, .08, 0x331d19, -.11, .14, 0, 0, 0, .15, .8, .05);
    }
    prop.position.set(0, .02, 0);
    if (spec.kind === 'weapon' && WEAPONS[spec.id].kind === 'gun') prop.scale.setScalar(1.02); else if (spec.kind === 'throw') prop.scale.setScalar(.95);
    root.add(prop);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabelTexture(pickLabel(spec), pickColor(spec)), transparent: true, depthWrite: false })); label.scale.set(1.25, .275, 1); label.position.y = 1.02; label.visible = false; root.add(label);
    root.userData = { name: 'pickup', spec, baseY, phase: Math.random() * TAU, ring, ring2, prop, glow };
    pickupGroup.add(root);
    const p = { ...spec, spec, id: spec.id || spec.ammo || 'x', key: ++pickupSeq, x, y, floor, root, ring, ring2, prop, label, taken: false, dynamic, baseY, phase: Math.random() * TAU };
    S.pickups.push(p); return p;
  }
  function clearPickups() { for (const p of S.pickups) { if (p.root.parent) p.root.parent.remove(p.root); } S.pickups.length = 0; }
  function buildInitialPickups() { clearPickups(); for (const sp of PICKUP_SPECS) addPickup({ ...sp }, false); }
  function animatePickups(dt, now) {
    const t = now / 1000;
    for (const p of S.pickups) {
      if (p.taken) { continue; }
      const u = p.root.userData; p.root.position.y = p.baseY + Math.sin(t * 2.1 + p.phase) * .065;
      p.prop.rotation.y += dt * (p.spec.kind === 'weapon' ? .55 : .85); if (p.spec.kind === 'weapon') p.prop.rotation.z = Math.sin(t * 1.2 + p.phase) * .08;
      p.ring.rotation.z += dt * .6; p.ring2.rotation.z -= dt * .35; const pulse = .86 + .14 * Math.sin(t * 2.7 + p.phase); p.ring.scale.setScalar(pulse); p.ring2.scale.setScalar(1.06 / pulse);
      const prox = state.started ? Math.hypot(getPlayer().px - p.x, getPlayer().py - p.y) : 99; u.glow.material.opacity = clamp((prox - .4) / 2.2, .16, 1) * .55;
      p.label.visible = state.started && prox > 4.8 && prox < 28;
    }
  }
  function pickupInfo() {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || S.dead || S.passive || isVisibleHeld()) return null;
    const p = getPlayer(); let best = null, bd = PICKUP_RANGE;
    for (const q of S.pickups) {
      if (q.taken || Math.abs(q.floor - p.feet) > 1.5) continue;
      const d = Math.hypot(q.x - p.px, q.y - p.py); if (d >= bd) continue; bd = d; best = q;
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
      S.health = Math.min(S.maxHealth, S.health + spec.amount); sfx('heal'); toast(`急救包 · 生命 +${spec.amount}`, 1500); addFloatText('+ 生命 ' + spec.amount, '#9be6aa');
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

  /* ————————————————— 丧尸实体 ————————————————— */
  const zGeo = {
    torso: new THREE.CapsuleGeometry(.27, .5, 4, 8), leg: new THREE.BoxGeometry(.17, .7, .2), arm: new THREE.CylinderGeometry(.07, .08, .72, 6).translate(0, -.36, 0), head: new THREE.SphereGeometry(.23, 12, 9), eye: new THREE.SphereGeometry(.038, 6, 5), mouth: new THREE.BoxGeometry(.18, .045, .06), hair: new THREE.SphereGeometry(.238, 8, 5, 0, TAU, 0, Math.PI * .5)
  };
  function makeZombieModel(type) {
    const cfg = GUN_TYPES[type]; const root = new THREE.Group(); root.name = 'zombie_' + type;
    const skin = mat(cfg.skin, .9, .03), shirt = mat(cfg.shirt, .95, .02), pants = mat(cfg.pants, .95, .02), eyeMat = new THREE.MeshBasicMaterial({ color: cfg.eye }), dark = mat(0x281917, .9, 0);
    const body = new THREE.Group(); root.add(body);
    const torso = new THREE.Mesh(zGeo.torso, shirt); torso.position.y = .96; torso.scale.set(1.02, 1.02, .8); body.add(torso);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), shirt); belly.position.set(.02, .89, .11); belly.scale.set(.92, .75, .6); body.add(belly);
    const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-.135, .46, 0); legR.position.set(.135, .46, 0);
    const legML = new THREE.Mesh(zGeo.leg, pants); legML.position.y = -.34; legL.add(legML); const legMR = legML.clone(); legR.add(legMR); body.add(legL, legR);
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(.19, .1, .3), dark); shoeL.position.set(0, -.69, .04); legL.add(shoeL); const shoeR = shoeL.clone(); legR.add(shoeR);
    const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-.34, 1.3, .02); armR.position.set(.34, 1.3, .02);
    const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(.17, .31, .18), shirt); sleeveL.position.y = -.08; armL.add(sleeveL); const sleeveR = sleeveL.clone(); armR.add(sleeveR);
    const armML = new THREE.Mesh(zGeo.arm, skin); armML.position.y = -.14; armL.add(armML); const armMR = armML.clone(); armR.add(armMR);
    const handL = new THREE.Mesh(new THREE.SphereGeometry(.085, 7, 5), skin); handL.position.y = -.75; armL.add(handL); const handR = handL.clone(); armR.add(handR);
    armL.rotation.x = -Math.PI / 2; armR.rotation.x = -Math.PI / 2; body.add(armL, armR);
    const headG = new THREE.Group(); headG.position.set(0, 1.6, .02); body.add(headG);
    const head = new THREE.Mesh(zGeo.head, skin); head.scale.set(1, 1.03, .94); headG.add(head);
    const hair = new THREE.Mesh(zGeo.hair, mat(0x30342d, .95, 0)); hair.scale.set(.99, .96, .96); hair.position.y = .02; headG.add(hair);
    const eyeL = new THREE.Mesh(zGeo.eye, eyeMat); eyeL.position.set(-.085, .04, .205); const eyeR = eyeL.clone(); eyeR.position.x = .085; headG.add(eyeL, eyeR);
    const mouth = new THREE.Mesh(zGeo.mouth, dark); mouth.position.set(0, -.07, .205); headG.add(mouth);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(.13, .02, .025), mat(0xd8d0b5, .8, 0)); teeth.position.set(0, -.052, .234); headG.add(teeth);
    // torn cloth patch / blood stain
    const patch = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 5), mat(type === 'brute' ? 0x3a1414 : 0x5e2524, .9, 0)); patch.position.set(.08, .92, .2); patch.scale.set(1.2, .6, .35); body.add(patch);
    const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: cfg.eye, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false })); eyeGlow.scale.setScalar(.55); eyeGlow.position.set(0, 1.61, .2); body.add(eyeGlow);
    root.userData = { body, legL, legR, armL, armR, headG, eyeL, eyeR, torso, cfg, phase: Math.random() * TAU };
    root.scale.setScalar(cfg.scale);
    return root;
  }
  const ZOMBIE_POOL = 40;
  function spawnZombie(type) {
    const cfg = GUN_TYPES[type]; const p = getPlayer(); let spot = null, floor = p.feet;
    for (let tries = 0; tries < 80 && !spot; tries++) {
      const a = Math.random() * TAU, r = rand(26, 12); const x = p.px + Math.cos(a) * r, y = p.py + Math.sin(a) * r;
      if (Math.hypot(x - p.px, y - p.py) < 7) continue;
      if (freeAt(x, y, p.feet, .34)) { spot = [x, y]; floor = p.feet; }
    }
    if (!spot) { const n = findFreeNear(p.px, p.py, p.feet, 5, 20, .34); if (!n) return null; spot = n; }
    const group = makeZombieModel(type); group.position.set(spot[0], floor - 1.0, -spot[1]); scene.add(group);
    const hpMul = 1 + (S.wave - 1) * .10; const hp = Math.round(cfg.hp * hpMul); const z = { type, cfg, hp, maxHp: hp, x: spot[0], y: spot[1], floor, group, parts: group.userData, angle: Math.atan2(p.px - spot[0], -(p.py - spot[1])), spawnT: 0, state: 'spawn', phase: Math.random() * TAU, attackCd: .4, attackAnim: 0, hitFlash: 0, stun: 0, deadT: 0, alive: true, lastGrowl: rand(9, 2), bar: null, barFill: null, stepAcc: 0, stuckT: 0, lastD: Math.hypot(p.px - spot[0], p.py - spot[1]), knockX: 0, knockY: 0 };
    // floating health bar (world-facing, only visible after damage / near)
    const bar = new THREE.Group(); const bg = new THREE.Mesh(new THREE.PlaneGeometry(.95, .085), new THREE.MeshBasicMaterial({ color: 0x0b1712, transparent: true, opacity: .78, depthTest: false, depthWrite: false })); bar.add(bg);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(.9, .047), new THREE.MeshBasicMaterial({ color: 0xf16a4e, depthTest: false, depthWrite: false, transparent: true })); fill.position.z = .001; bar.add(fill); bar.visible = false; bar.renderOrder = 20; scene.add(bar); z.bar = bar; z.barFill = fill;
    S.zombies.push(z); return z;
  }
  function aliveZombies() { return S.zombies.filter(z => z.alive); }
  function aliveCount() { let n = 0; for (const z of S.zombies) if (z.alive) n++; return n; }
  function removeZombieArtifacts(z) { if (z.group.parent) z.group.parent.remove(z.group); if (z.bar && z.bar.parent) z.bar.parent.remove(z.bar); const i = S.zombies.indexOf(z); if (i >= 0) S.zombies.splice(i, 1); }
  function clearZombies() { for (const z of [...S.zombies]) { if (z.group.parent) z.group.parent.remove(z.group); if (z.bar && z.bar.parent) z.bar.parent.remove(z.bar); } S.zombies.length = 0; }
  function damageZombie(z, dmg, opts = {}) {
    if (!z.alive) return; z.hp -= dmg; z.hitFlash = .2; if (opts.knock) { z.knockX += opts.knock * Math.sin((opts.angle || 0)); z.knockY += opts.knock * Math.cos((opts.angle || 0)); }
    if (opts.stun) z.stun = Math.max(z.stun, opts.stun);
    if (z.hp <= 0) killZombie(z, opts.head ? 'head' : 'shot', opts); else { S.hitCount++; if (opts.head) S.headCount++; S.hitFlash = .16; S.hitHead = opts.head ? .15 : 0; }
    refreshHUD();
  }
  function killZombie(z, cause, opts = {}) {
    if (!z.alive) return; z.alive = false; z.state = 'dead'; z.deadT = 0; z.hp = 0; if (z.bar) z.bar.visible = false; S.kills++; S.score += z.cfg.score + (cause === 'head' ? 40 : 0); if (cause === 'head') S.headshots++; S.lastKill = z.type;
    addParticles(new THREE.Vector3(z.x, z.floor + 1.2 * z.cfg.scale, -z.y), 0xb32622, 12, 3.3, .65, .13);
    addFloatText(z.cfg.label + ' 已击倒', cause === 'head' ? '#ffd37a' : '#f4d1a0', null);
    sfx('hit');
    const dropRoll = Math.random();
    if (dropRoll < .16 && hasAnyChoice()) { const ammo = currentDef() && currentDef().kind === 'gun' ? currentDef().ammo : (S.owned.has('pistol') ? '9mm' : '9mm'); addDynamicPickup({ kind: 'ammo', ammo, amount: AMMO[ammo].amount, x: z.x, y: z.y, floor: z.floor }); }
    else if (dropRoll > .93) addDynamicPickup({ kind: 'health', amount: 20, x: z.x, y: z.y, floor: z.floor });
    else if (dropRoll > .88) addDynamicPickup({ kind: 'throw', id: 'bottle', amount: 1, x: z.x, y: z.y, floor: z.floor });
    if (S.kills % 5 === 0) { const c = currentDef(); const ammo = c && c.kind === 'gun' ? c.ammo : '9mm'; dropSupplyNear('ammo', z.x, z.y, ammo, Math.min(18, AMMO[ammo].amount)); }
  }
  function updateZombieBar(z) {
    if (!z.bar) return; if (!z.alive) { z.bar.visible = false; return; }
    const p = getPlayer(), d = Math.hypot(z.x - p.px, z.y - p.py);
    const show = z.hp < z.maxHp && d < 32; z.bar.visible = show; if (!show) return;
    const sc = z.cfg.scale; z.bar.position.set(z.x, z.floor + 2.14 * sc + .1, -z.y); z.bar.quaternion.copy(camera.quaternion);
    const ratio = clamp(z.hp / z.maxHp, 0, 1); z.barFill.scale.x = Math.max(.001, ratio); z.barFill.position.x = -.45 * (1 - ratio); z.barFill.material.color.setHex(z.type === 'brute' ? 0xd2523e : ratio < .35 ? 0xff4a3b : 0xf0a45a);
  }
  function updateZombies(dt, now) {
    const p = getPlayer(); const t = now / 1000;
    for (let i = S.zombies.length - 1; i >= 0; i--) {
      const z = S.zombies[i];
      if (!z.alive) {
        z.deadT += dt; const fall = clamp(z.deadT / .34, 0, 1); z.group.rotation.x = -fall * 1.35; z.group.position.y = z.floor + fall * .1 - clamp((z.deadT - .55) * .8, 0, .45); if (z.deadT > 1.05) removeZombieArtifacts(z); continue;
      }
      const parts = z.parts, cfg = z.cfg;
      if (z.spawnT < .6) { z.spawnT += dt; const rise = clamp(z.spawnT / .55, 0, 1); z.group.position.y = z.floor - (1 - rise * rise * (3 - 2 * rise)) * .95; z.group.scale.y = lerp(.88, 1, rise); }
      const rise = clamp(z.spawnT / .55, 0, 1); z.group.scale.setScalar(cfg.scale * (0.86 + rise * .14)); z.group.scale.y *= lerp(.88, 1, rise);
      updateZombieBar(z); if (z.hitFlash > 0) z.hitFlash -= dt; if (z.attackAnim > 0) z.attackAnim -= dt; if (z.stun > 0) z.stun -= dt;
      const dx = p.px - z.x, dy = p.py - z.y, dist = Math.hypot(dx, dy) || .001;
      if (z.stuckT > 4 && dist > 8) { // relocate hopelessly stuck zombies to a nearby free tile
        const spot = findFreeNear(p.px, p.py, p.feet, 6, 22, .32); if (spot) { z.x = spot[0]; z.y = spot[1]; z.floor = p.feet; z.stuckT = 0; }
      }
      z.angle = Math.atan2(dx, -dy);
      if (rise >= 1 && z.stun <= 0) {
        if (dist > cfg.reach * .86) {
          const step = Math.min(cfg.speed * dt, Math.max(0, dist - cfg.reach * .8));
          // direct toward player, with wall sliding angles
          const cand = [0, .38, -.38, .76, -.76, 1.18, -1.18];
          let moved = false; const base = Math.atan2(dx, dy);
          for (const off of cand) { const a = base + off, nx = z.x + Math.sin(a) * step, ny = z.y + Math.cos(a) * step; if (z.knockX || z.knockY) { /* handled below */ } if (freeAt(nx, ny, z.floor, .3)) { z.x = nx; z.y = ny; moved = true; break; } }
          if (moved) { z.stepAcc += step; z.stuckT = 0; z.lastD = dist; } else z.stuckT += dt;
          const sp = freeAt(z.x, z.y, z.floor, .2) ? surface(z.x, z.y, z.floor) : z.floor; z.floor = Number.isFinite(sp) ? sp : z.floor;
          if (z.stepAcc > .95) { z.stepAcc = 0; if (Math.random() < .22) sfx('growl', panFor(z.x, z.y)); }
        } else {
          z.attackCd -= dt;
          if (z.attackCd <= 0) { z.attackCd = cfg.atkCd; z.attackAnim = .36; damagePlayer(cfg.damage, z); }
        }
      } else z.attackCd = Math.min(z.attackCd, .15);
      // knockback / separation small
      if (z.knockX || z.knockY) { const kx = z.knockX * dt * 7, ky = z.knockY * dt * 7; z.knockX -= kx; z.knockY -= ky; const nx = z.x + kx, ny = z.y + ky; if (freeAt(nx, ny, z.floor, .25)) { z.x = nx; z.y = ny; } else { z.knockX = z.knockY = 0; } }
      // separation from other zombies
      for (let j = i - 1; j >= 0; j--) { const o = S.zombies[j]; if (!o.alive) continue; const ox = z.x - o.x, oy = z.y - o.y, od = Math.hypot(ox, oy); const min = (z.cfg.scale + o.cfg.scale) * .3; if (od > .0001 && od < min) { const push = (min - od) * .5; const nx = z.x + ox / od * push, ny = z.y + oy / od * push, mx = o.x - ox / od * push, my = o.y - oy / od * push; if (freeAt(nx, ny, z.floor, .25)) { z.x = nx; z.y = ny; } if (freeAt(mx, my, o.floor, .25)) { o.x = mx; o.y = my; } } }
      z.phase += dt * (cfg.speed * (dist > cfg.reach ? 3.8 : 1.3));
      z.group.position.set(z.x, z.floor, -z.y); z.group.rotation.y = z.angle + Math.sin(z.phase * .5) * .06;
      const sw = Math.sin(z.phase) * (dist > cfg.reach ? .62 : .22), reach = z.attackAnim > 0 ? .55 : Math.sin(z.phase * .5 + 1) * .12;
      parts.legL.rotation.x = sw; parts.legR.rotation.x = -sw; parts.armL.rotation.x = -Math.PI / 2 + reach - .08 + Math.sin(z.phase * .5) * .1; parts.armR.rotation.x = -Math.PI / 2 + reach + .08 - Math.sin(z.phase * .5) * .1; parts.armL.rotation.z = -.12; parts.armR.rotation.z = .12;
      parts.armL.position.z = z.attackAnim > 0 ? .26 : .02; parts.armR.position.z = z.attackAnim > 0 ? .26 : .02;
      parts.body.position.y = Math.sin(z.phase * 2) * .025 + (z.attackAnim > 0 ? Math.sin(z.attackAnim * 28) * .02 : 0);
      parts.headG.rotation.z = Math.sin(z.phase * .9) * .12; parts.headG.rotation.x = z.attackAnim > 0 ? .25 : Math.sin(z.phase) * .04;
      if (z.type === 'runner') parts.body.rotation.x = .12; else if (z.type === 'brute') parts.body.rotation.x = .04;
      const glow = Math.sin(t * 5 + z.phase) * .1; parts.eyeL.scale.setScalar(1 + glow); parts.eyeR.scale.setScalar(1 + glow);
      z.lastGrowl -= dt; if (z.lastGrowl <= 0 && dist < 24) { z.lastGrowl = rand(10, 5); if (Math.random() < .55) sfx('growl', panFor(z.x, z.y)); }
    }
  }
  function panFor(x, y) { const p = getPlayer(); const dx = x - p.px, dy = y - p.py; const rx = Math.cos(p.heading), ry = Math.sin(p.heading); return clamp((dx * rx + dy * ry) / (Math.hypot(dx, dy) + 1), -1, 1); }

  /* ————————————————— 受伤 / 死亡 ————————————————— */
  function damagePlayer(dmg, z = null) {
    if (S.dead || S.passive || S.victory) return; if (S.time - S.lastHurt < .28) return; S.lastHurt = S.time; S.health -= dmg; S.hurtFlash = 1; S.camShake = Math.max(S.camShake, .85); sfx('hurt'); if (z) { const dx = z.x - getPlayer().px, dy = z.y - getPlayer().py; addFloatText('受到 ' + dmg + ' 伤害', '#ff8373'); }
    if (S.health <= 0) { S.health = 0; playerDie(); }
    refreshHUD();
  }
  function playerDie() {
    if (S.dead) return; S.dead = true; S.trigger = false; S.touchFire = false; S.ended = true;
    updateBest(); persistSave();
    state.paused = true; state.uiFree = true; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
    if (clearInputs) clearInputs();
    hud.endTitle.textContent = '感染倒下了'; hud.endSub.textContent = `你倒在了第 ${S.wave} 波「${WAVES[S.wave - 1].title}」· 撑住的时间 ${S.time.toFixed(1)} 秒`;
    hud.endStats.innerHTML = `<span><b>${S.kills}</b>击杀</span><span><b>${S.headshots}</b>爆头</span><span><b>${S.score}</b>得分</span><span><b>${S.wave}</b>波次</span>`;
    hud.endExplore.hidden = false; hud.end.hidden = false; requestAnimationFrame(() => hud.end.classList.add('show'));
    updateBodyClassesOnce(); refreshHUD(); updateHudFast();
  }
  function updateBest() {
    const reached = S.waveActive && S.spawnRemaining === 0 && aliveCount() === 0 && S.wave >= WAVES.length ? S.wave : Math.max(1, S.wave - (S.waveActive ? 0 : 1));
    saved.bestWave = Math.max(saved.bestWave || 0, S.wave - (S.victory ? 0 : 1)); saved.bestKills = Math.max(saved.bestKills || 0, S.kills); saved.totalKills = (saved.totalKills || 0) + 0; saved.bestScore = Math.max(saved.bestScore || 0, S.score);
  }
  function saveRun() { if (S._savedRun === S.time) return; S._savedRun = S.time; saved.bestWave = Math.max(saved.bestWave || 0, S.wave); saved.totalKills = (saved.totalKills || 0) + S.kills; saved.bestScore = Math.max(saved.bestScore || 0, S.score); saved.bestKills = Math.max(saved.bestKills || 0, S.kills); saved.runs = (saved.runs || 0) + 1; persistSave(); }
  function finishVictory() {
    if (S.victory) return; S.victory = true; S.ended = true; S.trigger = false; S.touchFire = false; saved.bestWave = WAVES.length; saved.bestKills = Math.max(saved.bestKills || 0, S.kills); saved.bestScore = Math.max(saved.bestScore || 0, S.score); saved.totalKills = (saved.totalKills || 0) + S.kills; saved.runs = (saved.runs || 0) + 1; persistSave();
    sfx('victory'); showBanner('危机解除 · 学府守住了', '你撑过了全部五波感染潮', `击杀 ${S.kills} · 爆头 ${S.headshots} · 得分 ${S.score} · 按 Y 或点 HUD「再来一轮」重开`, true, 6500, 3); toast('危机解除！可以继续探索 / 打篮球 / 踢足球，按 Y 再来一轮', 4600); refreshHUD();
  }
  function clearRunEntities() {
    clearZombies(); for (const p of S.projectiles) { if (p.mesh.parent) p.mesh.parent.remove(p.mesh); } S.projectiles.length = 0; for (const b of S.blasts) { if (b.mesh) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); } if (b.light) { if (b.light.parent) b.light.parent.remove(b.light); } } S.blasts.length = 0;
    for (const p of S.particles) { if (p.sp.parent) p.sp.parent.remove(p.sp); } S.particles.length = 0; for (const t of S.tracers) { t.life = 0; t.line.visible = false; } S.floaters.length = 0; updateFloatersDom();
  }
  function resetLoadout() { S.owned = new Set(); S.mag = {}; S.reserve = {}; S.hasCrowbar = false; S.counts = { grenade: 0, bottle: 0 }; S.current = null; S.lastGun = null; S.lastMelee = null; S.reload = null; S.fireCooldown = 0; S.trigger = false; S.touchFire = false; S.recoil = 0; S.muzzle = 0; S.spread = 0; setViewWeapon(null); }
  function restartRun() {
    if (state.mapOpen) return; clearRunEntities(); resetLoadout(); buildInitialPickups();
    S.health = S.maxHealth; S.time = 0; S.wave = 1; S.waveActive = false; S.waveTotal = 0; S.spawned = 0; S.spawnRemaining = 0; S.spawnT = 0; S.intermission = 5.5; S.kills = 0; S.headshots = 0; S.score = 0; S.shotCount = 0; S.hitCount = 0; S.headCount = 0; S.lastHurt = -99; S.hurtFlash = 0; S.camShake = 0; S.hitFlash = 0; S.hitHead = 0; S.dead = false; S.passive = false; S.victory = false; S.ended = false; S._savedRun = null;
    state.paused = false; state.uiFree = false; hideEnd(); if (clearInputs) clearInputs(); if (requestRelock || requestLock) (requestRelock || requestLock)(); updateBodyClassesOnce(); lastHudKey = ''; lastInvKey = ''; refreshHUD(); updateHudFast();
  }
  function continueExplore() {
    if (!S.dead) return; clearRunEntities(); S.dead = false; S.passive = true; S.trigger = false; S.touchFire = false; S.health = S.maxHealth; state.paused = false; state.uiFree = false; hideEnd(); if (clearInputs) clearInputs(); if (requestRelock || requestLock) (requestRelock || requestLock)(); toast('安全漫游 · 丧尸危机已关闭，可以继续探索和运动', 3200); updateBodyClassesOnce(); refreshHUD();
  }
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
      const w = WAVES[S.wave - 1]; let type = chooseType(w.mix); if (S.wave === WAVES.length && S.spawned === 0) type = 'brute';
      const z = spawnZombie(type); if (z) { S.spawned++; S.spawnRemaining--; S.spawnT = w.interval * rand(1.16, .82); }
    }
    if (S.spawnRemaining === 0 && al === 0) {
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
      for (const [cy, rad, part] of spheres) { const c = new THREE.Vector3(wx, cy, wz); const t = raySphere(o, d, c, rad); if (t >= 0 && t < bt) { bt = t; best = { z, t, head: part === 'head', part }; } }
    }
    return best;
  }
  function wallHit(o, d, range, floor) {
    const step = .38; let prev = .7;
    for (let t = 1.0; t <= range; t += step) { const x = o.x + d.x * t, z = o.z + d.z * t, py = -z; if (!freeAt(x, py, floor, .1)) return Math.max(.4, t - .18); }
    return Infinity;
  }
  function muzzlePosition(dir) {
    const p = getPlayer(); const right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading));
    return new THREE.Vector3(p.px, camera.position.y, -p.py).add(dir.clone().multiplyScalar(.62)).add(right.multiplyScalar(.17)).add(new THREE.Vector3(0, -.11, 0));
  }
  function fireGunShot(def) {
    const p = getPlayer(); const floor = p.feet;
    const origin = new THREE.Vector3(p.px, camera.position.y, -p.py);
    const baseDir = directionFromAngles(p.heading, p.pitch);
    const right = new THREE.Vector3(Math.cos(p.heading), 0, Math.sin(p.heading));
    const up = new THREE.Vector3(0, 1, 0);
    const muzzle = muzzlePosition(baseDir);
    let anyHit = false, anyHead = false;
    for (let pellet = 0; pellet < (def.pellets || 1); pellet++) {
      const dir = baseDir.clone();
      if (def.spread > 0) {
        const spread = def.spread + S.spread + (S.recoil * .012); const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * spread;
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
    S.muzzle = .055; S.muzzleId = S.current; S.recoil = Math.min(1.7, S.recoil + def.kick * .45); S.spread = Math.min(.075, S.spread + def.spread * .9 + .002);
  }
  function fireGun() {
    const def = currentDef(); if (!def || def.kind !== 'gun' || S.dead) return false;
    if (S.reload) return false; if (S.fireCooldown > 0) return false;
    const mag = S.mag[def.id] || 0;
    if (mag <= 0) { S.fireCooldown = .25; sfx('dry'); if ((S.reserve[def.ammo] || 0) > 0) startReload(); else { toast('弹药耗尽 · 切换武器或找弹药', 1200); } return true; }
    S.mag[def.id] = mag - 1; S.fireCooldown = def.interval; S.shotCount++; S.trigger = !!def.auto;
    fireGunShot(def); sfx(def.id === 'shotgun' ? 'shotgun' : def.id === 'sniper' ? 'sniper' : def.id === 'rifle' ? 'rifle' : def.id === 'smg' ? 'smg' : 'pistol');
    addRecoil(rand(.006, -.006) + (def.recoil || .012) * rand(.4, -.4), def.recoil + def.recoil * rand(.3, -.15));
    if (S.mag[def.id] === 0 && (S.reserve[def.ammo] || 0) > 0) { S.trigger = false; startReload(); }
    refreshHUD(); return true;
  }
  function swingCrowbar() {
    const def = WEAPONS.crowbar; if (S.fireCooldown > 0 || S.dead) return false; S.fireCooldown = def.interval; S.shotCount++;
    const p = getPlayer(); const fwd = new THREE.Vector3(Math.sin(p.heading), 0, -Math.cos(p.heading)); let hits = 0;
    for (const z of S.zombies) {
      if (!z.alive || z.spawnT < .22) continue; const dx = z.x - p.px, dy = z.y - p.py, d = Math.hypot(dx, dy); if (d > def.range || Math.abs(z.floor - p.feet) > 1.15) continue;
      const dot = (dx * fwd.x + (-dy) * fwd.z) / (d || .001); if (dot < def.arcDot) continue;
      const eyeY = p.feet + 1.6, zHeadY = z.floor + 1.62 * z.cfg.scale; const head = Math.abs(eyeY - zHeadY) < .55 && d < 2.2;
      damageZombie(z, def.damage * (head ? def.head : 1), { head, knock: 1.4, angle: Math.atan2(dx, -dy), stun: .28 }); hits++;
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
    for (const z of [...S.zombies]) { if (!z.alive) continue; const d = Math.hypot(z.x - pos.x, (z.floor + .85 * z.cfg.scale) - pos.y, -z.y - pos.z); if (d > radius) continue; const fall = clamp(1 - d / radius, 0, 1); const dmg = maxDmg * (.25 + .75 * fall); const ang = Math.atan2(z.x - pos.x, -(z.y + z.posZ || z.y)); damageZombie(z, dmg, { knock: 2.5 * fall, angle: ang, stun: kind === 'bottle' ? .85 : .4, head: false }); hitAny = true; }
    if (hitAny) { S.hitFlash = .2; }
    if (kind === 'grenade') S.score += 25;
    refreshHUD();
  }
  function updateProjectiles(dt) {
    for (let i = S.projectiles.length - 1; i >= 0; i--) {
      const p = S.projectiles[i]; p.fuse -= dt; p.vel.y -= 12.5 * dt; p.pos.addScaledVector(p.vel, dt);
      // floor collision
      const fl = floorAt(p.pos.x, -p.pos.z); let floorY = fl; // approximate world floor under projectile
      if (p.pos.y < floorY + .09) { p.pos.y = floorY + .09; if (Math.abs(p.vel.y) > 1.2) p.vel.y = Math.abs(p.vel.y) * (p.kind === 'bottle' ? .2 : .3); else p.vel.y = 0; p.vel.x *= p.kind === 'bottle' ? .72 : .5; p.vel.z *= p.kind === 'bottle' ? .72 : .5; if (p.kind === 'bottle') { explode(p.pos.clone(), 2.5, 95, 'bottle'); removeProjectile(i); continue; } }
      // hit zombie
      let touched = false; for (const z of S.zombies) { if (!z.alive) continue; const dz = p.pos.z + z.y; if (Math.hypot(p.pos.x - z.x, p.pos.y - (z.floor + .95 * z.cfg.scale), dz) < .55 + z.cfg.scale * .18) { touched = true; break; } }
      // world bounds / wall collision
      if (!freeAt(p.pos.x, -p.pos.z, p.feet, .1) && p.pos.y < p.feet + 1.8) { if (p.kind === 'bottle') { explode(p.pos.clone(), 2.5, 100, 'bottle'); removeProjectile(i); continue; } else { p.vel.x *= -.35; p.vel.z *= -.35; p.pos.x += p.vel.x * dt * 2; p.pos.z += p.vel.z * dt * 2; } }
      p.mesh.position.copy(p.pos); p.mesh.rotation.x += dt * p.spin; p.mesh.rotation.z += dt * p.spin * .6;
      if (p.kind === 'bottle' && (touched || p.pos.y < floorY + .16)) { explode(p.pos.clone(), 2.55, 100, 'bottle'); removeProjectile(i); continue; }
      if (p.kind === 'grenade' && p.fuse <= 0) { explode(p.pos.clone(), 6.2, 260, 'grenade'); removeProjectile(i); continue; }
      if (p.pos.y < -30 || S.time - p.ownerTime > 8) { if (p.kind === 'grenade') explode(p.pos.clone(), 6.2, 260, 'grenade'); removeProjectile(i); continue; }
    }
  }
  function removeProjectile(i) { const p = S.projectiles[i]; if (!p) return; if (p.mesh.parent) p.mesh.parent.remove(p.mesh); S.projectiles.splice(i, 1); }
  function updateBlasts(dt) { for (let i = S.blasts.length - 1; i >= 0; i--) { const b = S.blasts[i]; b.t += dt; const k = clamp(b.t / b.dur, 0, 1); b.mesh.scale.setScalar(.25 + k * b.radius * .85); b.mesh.material.opacity = (1 - k) * .6; b.light.intensity = (1 - k) * 8; if (b.t >= b.dur) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); if (b.light.parent) b.light.parent.remove(b.light); S.blasts.splice(i, 1); } } }

  /* ————————————————— 输入 ————————————————— */
  function weaponPrimary() {
    if (S.dead || state.paused || state.mapOpen || state.helpOpen) return false;
    const def = currentDef(); if (!def) { toast('空手 · 先按 E 拾取发光武器', 1400); return false; }
    if (def.kind === 'gun') return fireGun(); if (def.kind === 'melee') return swingCrowbar(); if (def.kind === 'throw') return throwWeapon(S.current);
    return false;
  }
  function pointerDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen || state.uiFree || S.dead || e.pointerType === 'touch') return false;
    if (e.button !== 0) return false;
    const def = currentDef(); if (!def) return false;
    if (def.kind === 'gun') { if (fireGun()) { S.trigger = !!def.auto; } else S.trigger = !!def.auto && !S.reload; return true; }
    if (def.kind === 'melee') { swingCrowbar(); return true; }
    if (def.kind === 'throw') { throwWeapon(S.current); return true; }
    return false;
  }
  function pointerUp(e) { if (e && e.button === 0) { S.trigger = false; } }
  function cancelAllInputs() { S.trigger = false; S.touchFire = false; }
  function handleKeyDown(e) {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return false;
    if (e.code === 'Tab') { if (!e.repeat) cycleWeapon(e.shiftKey ? -1 : 1); return true; }
    if (e.code === 'KeyR') { const d = currentDef(); if (d && d.kind === 'gun') { if (!e.repeat) startReload(); return true; } return false; }
    if (e.code === 'KeyC') { if (!e.repeat) quickCrowbar(); return true; }
    if (e.code === 'KeyY') { if (!e.repeat && (S.victory || S.passive)) { restartRun(); return true; } return S.victory || S.passive; }
    return false;
  }
  window.addEventListener('wheel', e => { if (!state.started || state.paused || state.mapOpen || state.helpOpen || state.uiFree || S.dead) return; if (!hasAnyChoice()) return; e.preventDefault(); cycleWeapon(e.deltaY >= 0 ? 1 : -1); }, { passive: false });
  window.addEventListener('blur', cancelAllInputs);
  // Touch fire / reload / switch
  function bindTouchBtn(el, down, up) {
    if (!el) return; el.addEventListener('pointerdown', e => { e.preventDefault(); if (!state.started || state.paused || state.mapOpen || state.helpOpen || S.dead) return; try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('down'); down && down(e); }, { passive: false });
    const end = e => { if (e) { try { e.preventDefault(); } catch (_) {} } el.classList.remove('down'); up && up(e); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  bindTouchBtn(hud.touchFire, e => { const def = currentDef(); if (!def) { toast('空手 · 先拾取武器', 1200); return; } if (def.kind === 'gun') { if (fireGun()) S.touchFire = !!def.auto; else if (!S.reload) S.touchFire = !!def.auto; } else if (def.kind === 'melee') swingCrowbar(); else if (def.kind === 'throw') throwWeapon(S.current); }, () => { S.touchFire = false; });
  hud.touchReload.addEventListener('click', e => { e.preventDefault(); startReload(); });
  hud.touchSwitch.addEventListener('click', e => { e.preventDefault(); cycleWeapon(1); });
  // touch guide additions
  try {
    const grid = document.querySelector('#touchHelp .touch-help-grid'); if (grid && !document.getElementById('zHelpAdded')) {
      const extra = [['开火 / 挥棍', '左键', '枪械射击 · 撬棍近战'], ['投掷', 'Tab 选雷瓶', '手榴弹 / 啤酒瓶 · 再点左键'], ['切换武器', 'Tab / 滚轮', '枪械 / 撬棍 / 投掷物'], ['换弹', 'R', '为当前枪械装填'], ['快速撬棍', 'C', '枪械与撬棍之间切换'], ['再来一轮', 'Y', '通关或安全漫游后重开']];
      const wrap = document.createElement('div'); wrap.id = 'zHelpAdded'; wrap.style.display = 'contents';
      wrap.innerHTML = extra.map(([a, b, c]) => `<button class="th-item" type="button"><span class="th-keys"><kbd>${a}</kbd><em>${b}</em></span><b>${c}</b></button>`).join(''); grid.appendChild(wrap);
    }
  } catch (_) {}

  /* ————————————————— 主更新 ————————————————— */
  function update(dt, now) {
    if (!state.started) return;
    const active = !state.paused && !state.mapOpen && !state.helpOpen;
    // decay feedback even while paused? keep freeze.
    if (active) {
      if (!S.startedOnce) { S.startedOnce = true; S.intermission = 7.0; }
      S.time += dt; S.fireCooldown = Math.max(0, S.fireCooldown - dt); S.spread = Math.max(0, S.spread - dt * .075); S.recoil = Math.max(0, S.recoil - dt * 1.9); S.muzzle = Math.max(0, S.muzzle - dt); S.hurtFlash = Math.max(0, S.hurtFlash - dt * 1.2); S.hitFlash = Math.max(0, S.hitFlash - dt); S.hitHead = Math.max(0, S.hitHead - dt); S.camShake = Math.max(0, S.camShake - dt * 2.4);
      if (S.dead) { refreshHUD(); updateHudFast(); animatePickups(dt, now); return; }
      if (S.reload) { S.reload.t -= dt; if (S.reload.t <= 0) finishReload(); }
      if (S.passive) { animatePickups(dt, now); updateParticles(dt); updateBlasts(dt); updateViewmodel(dt, now); refreshHUD(); updateHudFast(); return; }
      // holding the mouse fires automatic weapons continuously; semi-auto guns need a fresh click
      if (!IS_TOUCH && S.trigger) { const td = currentDef(); if (td && td.kind === 'gun') { if (!fireGun()) { if (S.reload || !td.auto) S.trigger = false; } } else S.trigger = false; }
      // touch auto fire
      if (IS_TOUCH) { const def = currentDef(); if (S.touchFire && def && def.kind === 'gun' && !S.reload) { if (fireGun()) S.touchFire = !!def.auto; else if (S.fireCooldown <= 0) S.touchFire = false; } }
      updateWaves(dt); updateZombies(dt, now); updateProjectiles(dt); updateBlasts(dt); updateParticles(dt);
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
    const rec = S.recoil; const sway = Math.sin(now / 850) * .006, swy = Math.cos(now / 1100) * .004;
    viewRoot.position.set(sway + rec * .014, swy - Math.max(0, rec) * .008, rec * .018);
    viewRoot.rotation.set(-rec * .08, rec * .015, rec * .02);
    m.position.set(b[0] + Math.sin(now / 650) * .004, b[1] + Math.cos(now / 780) * .005 - rec * .025, b[2] + rec * .06);
    m.rotation.set(b[3] - rec * .12, b[4] + Math.sin(now / 900) * .012, b[5] + rec * .03);
    if (viewArm.visible) { viewArm.position.set(b[0] * .8, b[1] * .82 - recoilArm, b[2] - .045); viewArm.rotation.x = -.12 - rec * .1; }
    for (const k of Object.keys(viewMuzzles)) { const fm = viewMuzzles[k]; if (fm) fm.visible = S.muzzle > 0 && S.muzzleId === k && k === id; }
    if (S.muzzle > 0 && viewMuzzles[id]) { const fm = viewMuzzles[id]; fm.material.opacity = 1; fm.scale.setScalar(rand(1.5, .85)); fm.rotation.z += dt * 24; }
  }
  let recoilArm = 0;
  function applyCamera(now) {
    if (!state.started) return;
    if (S.camShake > .001) { const t = now / 1000, k = S.camShake; camera.position.x += Math.sin(t * 93) * k * .038; camera.position.y += Math.sin(t * 127) * k * .026; camera.rotation.z += Math.sin(t * 71) * k * .015; camera.rotation.x += Math.sin(t * 113) * k * .006; }
  }
  function postUpdate(dt, now) { if (!state.started) return; S.recoil = Math.max(0, S.recoil - dt * 1.9); S.muzzle = Math.max(0, S.muzzle - dt); recoilArm = S.recoil * .04; }

  /* ————————————————— 初始化 ————————————————— */
  buildInitialPickups();
  window.setInterval(() => { refreshHUD(); }, 150);
  // Periodic update of HUD even when nothing calls update? update is called each frame after start; interval helps init labels.
  updateBodyClassesOnce(); refreshHUD(); updateHudFast();

  const api = {
    update, applyCamera, handleKeyDown, pointerDown, pointerUp, cancelAllInputs, pickupInfo, tryPickup,
    damagePlayer, damageZombie, explode, restartRun, continueExplore,
    get state() {
      const p = getPlayer(), def = currentDef();
      return {
        started: state.started, time: +S.time.toFixed(2), wave: S.wave, waveActive: S.waveActive, waveTitle: S.waveTitle, waveTotal: S.waveTotal, spawned: S.spawned, spawnRemaining: S.spawnRemaining, intermission: +S.intermission.toFixed(2), maxAlive: S.maxAlive,
        kills: S.kills, headshots: S.headshots, score: S.score, health: S.health, maxHealth: S.maxHealth, dead: S.dead, passive: S.passive, victory: S.victory,
        current: S.current, owned: [...S.owned], hasCrowbar: S.hasCrowbar, counts: { ...S.counts }, mag: { ...S.mag }, reserve: { ...S.reserve }, reload: S.reload ? { id: S.reload.id, t: +S.reload.t.toFixed(2), dur: S.reload.dur } : null, fireCooldown: +S.fireCooldown.toFixed(2), trigger: S.trigger, touchFire: S.touchFire, spread: +S.spread.toFixed(3), recoil: +S.recoil.toFixed(3), shots: S.shotCount, hits: S.hitCount,
        weapons: ORDER.reduce((o, id) => { o[id] = { name: WEAPONS[id].name, kind: WEAPONS[id].kind }; return o; }, {}),
        zombies: S.zombies.map(z => ({ type: z.type, hp: +z.hp.toFixed(1), maxHp: z.maxHp, x: +z.x.toFixed(2), y: +z.y.toFixed(2), floor: +z.floor.toFixed(2), alive: z.alive, spawnT: +z.spawnT.toFixed(2), state: z.state, dist: +Math.hypot(z.x - p.px, z.y - p.py).toFixed(2), angle: +z.angle.toFixed(2) })),
        pickups: S.pickups.filter(q => !q.taken).map(q => ({ key: q.key, kind: q.spec.kind, id: q.id, ammo: q.spec.ammo || null, amount: q.spec.amount || 0, x: +q.x.toFixed(2), y: +q.y.toFixed(2), floor: +q.floor.toFixed(2), taken: q.taken })),
        projectiles: S.projectiles.map(q => ({ kind: q.kind, x: +q.pos.x.toFixed(2), y: +q.pos.y.toFixed(2), z: +q.pos.z.toFixed(2), fuse: +q.fuse.toFixed(2) })),
        floaters: S.floaters.length, saved: { ...saved },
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
