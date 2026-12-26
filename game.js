import {northFlight,westStair,addNorthCourt} from './north.js';
import { loadCampus } from './map_load.js';
import {furnish,installRoomDetails} from './rooms.js';
import {addGarden} from './garden.js';
import {addCampusDetails} from './campus.js';
import {addChristmasDecor} from './xmas.js';
import {initMenuSnow} from './menu_snow.js';
import {buildDistrict} from './district.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceOldMaterial, createRealismComposer, makeEnvironmentTexture } from './render_fx.js';
import { createLedDisplay } from './led.js';
import { createCampusSports } from './sports.js';
import { createCampusZombies } from './zombie.js';

(() => {
'use strict';
const D = window.__GAME__; D.spawn=[35,41]; D.spawnHeading=-72;
const $ = s => document.querySelector(s);
const DEG = Math.PI / 180, RAD = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const params = new URLSearchParams(location.search);
const IS_TOUCH = (navigator.maxTouchPoints || 0) > 0 && !!(window.matchMedia && (matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: coarse)').matches));
if (IS_TOUCH) document.body.classList.add('touch-mode');
const QUALITY = params.get('quality') || (() => { try { return localStorage.getItem('xuefu-quality') || ''; } catch (_) { return ''; } })();
// 默认始终使用完整精细画质（手机 / 电脑一致）；仅在显式 ?quality=low 时才启用省流流畅模式。
const LOW = QUALITY === 'low';
const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TRACK_W = D.track.width, TRACK_HALF = TRACK_W / 2, TRACK_LEN = D.track.length, TRACK_S = D.track.samples, TRACK_N = TRACK_S.length;
const PLAYER_R = D.playerRadius, EYE = D.eyeHeight, BASE_FOV = IS_TOUCH ? 69 : 60;
const BOUND = { x0: -112, x1: 118, y0: -120, y1: 142 };

const els = {};
['scene','hud','trackPct','trackDesc','trackBar','stampCount','placeCount','compassBar','miniWrap','minimap','miniZone','btnSound','btnPause','btnMapKey','crosshair','prompt','promptText','promptSub','banner','bannerKicker','bannerTitle','bannerSub','staminaWrap','staminaBar','toastBottom','lockHint','touchUI','stick','knob','btnRunTouch','btnJumpTouch','btnInteractTouch','start','startBtn','startStatus','pause','pauseText','resumeBtn','restartBtn','mapModal','mapClose','bigmap','fatal','fatalText','reloadBtn','glbdata'].forEach(id => els[id] = document.getElementById(id));
const startBar = document.querySelector('.start-bar');

/* ————————————————— 声音：全部用 WebAudio 轻量合成 ————————————————— */
let AC = null, masterGain = null, noiseBuf = null;
let soundOn = (() => { try { return localStorage.getItem('xuefu-muted') !== '1'; } catch (_) { return true; } })();
let soundVolume = (() => { try { const raw = localStorage.getItem('xuefu-volume'); if (raw == null || raw === '') return .42; const v = +raw; return Number.isFinite(v) && v >= 0 ? Math.max(0, Math.min(1, v / 100)) : .42; } catch (_) { return .42; } })();
function setSoundVolume(v, persist = true) {
  soundVolume = Math.max(0, Math.min(1, +v || 0));
  if (masterGain) masterGain.gain.value = soundVolume;
  if (persist) try { localStorage.setItem('xuefu-volume', String(Math.round(soundVolume * 100))); } catch (_) {}
  const rg = document.getElementById('volumeRange'); if (rg) rg.value = String(Math.round(soundVolume * 100));
  const ov = document.getElementById('volumeVal'); if (ov) ov.textContent = String(Math.round(soundVolume * 100));
}
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try {
    AC = new C();
    masterGain = AC.createGain(); masterGain.gain.value = soundVolume; masterGain.connect(AC.destination);
    const len = AC.sampleRate * 0.7;
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } catch (_) { AC = null; }
}
function tone(freq, dur, opt = {}) {
  if (!AC || !soundOn) return;
  const t0 = AC.currentTime + (opt.delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = opt.type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
  const vol = (opt.vol || 0.05);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.025, dur * .25)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + dur + .03);
}
function noise(dur, vol, freq, q = 1) {
  if (!AC || !soundOn || !noiseBuf) return;
  const t0 = AC.currentTime, src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(masterGain); src.start(t0); src.stop(t0 + dur + .02);
}
function sfxStep(sprint) { if (!AC || !soundOn) return; noise(sprint ? .11 : .085, sprint ? .11 : .075, sprint ? 420 : 360, 0.8); tone(sprint ? 68 : 78, .075, { type: 'sine', vol: .055, to: 46 }); }
function sfxChime(n) { const base = 659.25; [0, 4, 7, 12].forEach((st, i) => tone(base * Math.pow(2, st / 12), .65, { type: 'sine', vol: .075 - i * .01, delay: i * .075 })); tone(base * 2, .9, { type: 'triangle', vol: .028, delay: .28 }); }
function sfxLap() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, .8, { type: 'triangle', vol: .09, delay: i * .12 }); tone(f / 2, .5, { type: 'sine', vol: .035, delay: i * .12 }); }); }
function sfxDiscover() { [392, 523.25, 659.25].forEach((f, i) => tone(f, .5, { type: 'sine', vol: .045, delay: i * .1 })); }
function sfxJump() { tone(170, .12, { type: 'sine', vol: .035, to: 240 }); }

/* ————————————————— 渲染器、天空与光照 ————————————————— */
let renderer, scene, camera, clockLast = performance.now();
let composer = null;
const washDoors=[],washMirrors=[];
// 隔间门使用与地形相同的平面坐标
function washFocus(){
 if(!state.started||state.paused||state.mapOpen||state.helpOpen||px<11.58||px>18.61||py<85.6||py>93.05)return null
 let best=null,score=Infinity
 for(const d of washDoors){
  const depth=(px-d.X)*d.side,dy=d.Y-py
  if(Math.abs(feet-d.Z)>.4||depth>2||depth< -1.56||Math.abs(dy)>.8)continue
  if(depth>.08&&Math.abs(dy)<.57)return d
  let dot=d.side*Math.sin(heading)*(-depth)+Math.cos(heading)*dy
  if(depth<-.22&&dot<.32*Math.hypot(depth,dy))continue
  let f=Math.abs(dy)-.22*dot
  if(f<score){score=f;best=d}
 }
 return best
}
let washTick=0
function updateWash(){
 if(!camera||!washDoors.length)return
 const p=camera.position,t=performance.now(),delta=Math.min(1,(t-washTick)/255)
 washTick=t
 for(let d of washDoors)if(d.open!==!!d.q||d.q>0&&d.q<1){d.q=d.open?Math.min(1,d.q+delta):Math.max(0,d.q-delta);d.draw()}
 if(p.x<11.2||p.x>18.5||p.z> -81.98||p.z< -86.16)return
 for(const mirror of washMirrors)mirror(p,t)
}


let fastMode=false; function renderView() {refreshDistance(); updateWash(); if (!fastMode && composer) composer.render(); else renderer.render(scene, camera); }
let sunLight, hemiLight, sky;
let model = null;
let ledDisplay = null, sports = null, zombies = null;
const colliders = [];
let stamps = [];
let trackMesh = null, trackGlow = null;
let aerialImg = null;
const stampTex = { glow: null };
let trackStart = null, pavilion = null;

function fail(msg) {
  console.error(msg);
  els.fatal.hidden = false;
  document.getElementById('start').classList.add('gone');
  els.fatalText.textContent = typeof msg === 'string' ? msg : '你的浏览器可能没有启用 WebGL 2。请使用新版 Edge 或 Chrome，并确认已开启硬件加速后重试。';
}

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: !LOW, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1 : (IS_TOUCH ? 1.25 : 1.45)));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene = new THREE.Scene();
  if (!LOW) { scene.environment = makeEnvironmentTexture(THREE, renderer); scene.environmentIntensity = 0.38; }
  scene.fog = new THREE.Fog(0xc5d7dc, 79, 355);
  camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.075, 1500);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  sky = new Sky();
  sky.scale.setScalar(2200);
  // Keep the horizon hazy, with a clear blue upper sky and the physical sun.
  sky.material.fragmentShader=sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );', `
    float altitude = smoothstep(-0.04,0.92,direction.y);
    vec3 daySky=mix(vec3(.76,.92,1.14),vec3(.064,.254,.77),pow(altitude,.41));
    float disk=smoothstep(.977,1.,dot(direction,vSunDirection));
    gl_FragColor=vec4(mix(retColor,daySky,.84*(1.-disk)),1.);
  `);
  const su = sky.material.uniforms;
  su.turbidity.value = 3.45;
  su.rayleigh.value = 1.66;
  su.mieCoefficient.value = 0.0032;
  su.mieDirectionalG.value = 0.82;
  const elev = 48 * DEG, azim = 314 * DEG;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - elev, azim);
  su.sunPosition.value.copy(sunDir);
  scene.add(sky);

  sunLight = new THREE.DirectionalLight(0xffead3, LOW ? 2.55 : 3.02);
  sunLight.position.copy(sunDir).multiplyScalar(260);
  sunLight.target.position.set(-6, 0, -6);
  scene.add(sunLight, sunLight.target);
  hemiLight = new THREE.HemisphereLight(0xd2e5ff, 0xb5a68b, LOW ? 1.35 : 1.26);
  scene.add(hemiLight);
  const fill = new THREE.DirectionalLight(0xb9d4ff, 0.28);
  fill.position.set(120, 90, 140);
  scene.add(fill);
  if (!LOW) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(3072, 3072);
    const sc = sunLight.shadow.camera;
    sc.left = -154; sc.right = 154; sc.top = 155; sc.bottom = -155; sc.near = 10; sc.far = 640;
    sc.updateProjectionMatrix();
    sunLight.shadow.bias = -0.00013;
    sunLight.shadow.normalBias = 0.085;
  }

  // A soft ground skirt under the old diorama so the new ring track and garden sit on land.
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 1, 1), new THREE.MeshStandardMaterial({ color: 0x8da082, roughness: 1, metalness: 0 }));
  skirt.rotation.x = -Math.PI / 2; skirt.position.set(4, -0.055, -4); skirt.receiveShadow = !LOW;
  skirt.position.y=-4;scene.add(skirt);
}

function isHiddenName(n) {
  return D.hiddenPrefixes.some(p => n.startsWith(p)) || D.hiddenExact.includes(n);
}
function isSolidName(n) {
  if (n.endsWith('主体')) return true;
  return ['C1 · 八角楼','C2 · 钟楼','M · 弧形门厅','北庭 · 砖墙转角','北庭 · 白色斜梯与蓝篷','北庭 · 蓝灰窗墙','砖柱长廊','德文广场 · 司令台'].includes(n);
}
// Three's GLTFLoader splits multi-material meshes into several Mesh children and sanitises
// spaces in node names (`E1 · 主体` becomes `E1_·_主体_1`, ...). Recover the authored label.
function cleanName(raw) {
  return String(raw || '').replace(/_\d+$/, '').replace(/_·_/g, ' · ').replace(/_+/g, ' ').trim();
}

async function loadWorld() {
  const buffer = await loadCampus(els.glbdata, els.startStatus);
  els.startStatus.textContent = '正在解析 3D 校园模型（约 40%）…'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  const gltf = await new GLTFLoader().parseAsync(buffer, '');
  model = gltf.scene;
  scene.add(model);
  model.updateMatrixWorld(true);
  const hidden = new Set(), solidBoxes = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    const nm = cleanName(o.name); o.userData.cleanName = nm;
    // 主旗杆由西南角移到德文广场南侧中段；旗杆与升旗台作为一组平移。
    if (/^(主旗杆|德文广场 · 升旗台)/.test(nm)) {
      const wp = new THREE.Vector3(); o.getWorldPosition(wp);
      const targetX = nm.startsWith('主旗杆') ? -23.0 : -23.71;
      o.position.x += targetX - wp.x;
    }
    if (/^品.*学.*力.*行/.test(nm)&&o.matrixWorld.elements[14]<-40){o.visible=false;return} if (removeOld(nm) || isHiddenName(nm)) { o.visible = false; hidden.add(nm); return; }
    const materialName=(o.material?.name||'').split('.')[0];
    if (nm.startsWith('内院')&&['fence','forest'].includes(materialName)){o.visible=false;return}
    if(nm.startsWith('北侧教学楼前球场') && ['groundgreen','centerred'].includes(materialName)){
      o.material=o.material.clone();o.material.color.setHex(materialName==='groundgreen'?0x4a735d:0xa54940)
    }
    if(nm.startsWith('S1 · 屋面')&&materialName==='cap'){o.material=o.material.clone();o.material.color.setHex(0xb62340)}
    lowerOld(o,nm); if (!/^C[12] ·/.test(nm)&&isSolidName(nm)) { let b = solidBoxes.get(nm); if (!b) { b = new THREE.Box3(); solidBoxes.set(nm, b); } b.expandByObject(o); }
    o.castShadow = !LOW; o.receiveShadow = !LOW;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) if (m) { enhanceOldMaterial(m); m.shadowSide = THREE.DoubleSide; if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; }
    // The authored foliage meshes carry split/flat face normals. Weld coincident vertices and rebuild
    // smooth normals so canopies shade as rounded masses rather than faceted crystals.
    if (mats.some(m => m && m.userData.xfKind === 'leaf') && o.geometry) {
      try { const src = o.geometry.clone(); src.deleteAttribute('normal'); const g2 = mergeVertices(src, 1e-4); g2.computeVertexNormals(); o.geometry = g2; src.dispose(); for (const m of mats) if (m) { m.flatShading = false; m.needsUpdate = true; } } catch (err) { console.warn('foliage smooth skipped', err); }
    }
  });
  // collision boxes come from the actual exported main volumes, after the obsolete buildings are removed
  for (const [name, box] of solidBoxes) {
    if (hidden.has(name)) continue;
    colliders.push({ name, x0: box.min.x, x1: box.max.x, y0: -box.max.z, y1: -box.min.z });
  }
  els.startStatus.textContent = '正在铺设绿白相间的环校跑道（约 55%）…';
  await new Promise(r => requestAnimationFrame(r));
}

/* ————————————————— 修正后的环校跑道 ————————————————— */
function makeTrackTexture() {
  const W = 256, H = 640, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // Teal-green rubber surface, like the school's official “环校跑道” photographs.
  const grd = g.createLinearGradient(0, 0, W, 0); grd.addColorStop(0, '#36574c'); grd.addColorStop(0.5, '#416557'); grd.addColorStop(1, '#324f45');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // subtle rubber granules and worn streaks
  let seed = 820; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 5200; i++) { const x = rnd() * W, y = rnd() * H, r = .4 + rnd() * 1.2; g.fillStyle = rnd() > .48 ? 'rgba(180,232,210,.09)' : 'rgba(8,53,47,.11)'; g.fillRect(x, y, r, r); }
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(220,244,225,.018)'; g.fillRect(rnd() * W, 0, 3 + rnd() * 8, H); }
  // three lanes: two edge lines + two lane dividers
  g.shadowColor = 'rgba(255,245,215,.38)'; g.shadowBlur = 3;
  const lines = [.04, .346, .654, .96];
  for (const u of lines) { g.fillStyle = 'rgba(250,242,214,.96)'; const w = u === .04 || u === .96 ? 9 : 6; g.fillRect(u * W - w / 2, 0, w, H); }
  g.shadowBlur = 0;
  // tiny scuffs on the paint, not enough to hide the lanes
  for (let i = 0; i < 240; i++) { g.fillStyle = 'rgba(42,110,98,.25)'; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
}
function buildTrack() {
  const N = TRACK_N, half = TRACK_HALF, y = 0.145;
  const pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), idx = new Uint32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const a = TRACK_S[(i - 1 + N) % N], p = TRACK_S[i], b = TRACK_S[(i + 1) % N];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = -ty, ny = tx;
    pos[(i * 2) * 3] = p[0] + nx * half; pos[(i * 2) * 3 + 1] = y; pos[(i * 2) * 3 + 2] = -(p[1] + ny * half);
    pos[(i * 2 + 1) * 3] = p[0] - nx * half; pos[(i * 2 + 1) * 3 + 1] = y; pos[(i * 2 + 1) * 3 + 2] = -(p[1] - ny * half);
    uv[(i * 2) * 2] = 0; uv[(i * 2) * 2 + 1] = p[2] / 7.2;
    uv[(i * 2 + 1) * 2] = 1; uv[(i * 2 + 1) * 2 + 1] = p[2] / 7.2;
    const j = (i + 1) % N, a0 = i * 2, b0 = i * 2 + 1, c0 = j * 2, d0 = j * 2 + 1, o = i * 6;
    idx[o] = a0; idx[o + 1] = c0; idx[o + 2] = b0; idx[o + 3] = b0; idx[o + 4] = c0; idx[o + 5] = d0;
  }
  const geo = new THREE.BufferGeometry();
  drape(pos); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: makeTrackTexture(), roughness: .87, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  trackMesh = new THREE.Mesh(geo, mat); trackMesh.name = '环校跑道 · 实景重制版（474m）'; trackMesh.receiveShadow = !LOW; trackMesh.renderOrder = 2; scene.add(trackMesh);
  // a slightly raised, very soft warm trim makes the loop readable from afar
  const trimGeo = new THREE.BufferGeometry(), tp = new Float32Array(N * 2 * 3), ti = new Uint32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const a = TRACK_S[(i - 1 + N) % N], p = TRACK_S[i], b = TRACK_S[(i + 1) % N];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty, ny = tx;
    tp[(i * 2) * 3] = p[0] + nx * (half + .06); tp[(i * 2) * 3 + 1] = y - .035; tp[(i * 2) * 3 + 2] = -(p[1] + ny * (half + .06));
    tp[(i * 2 + 1) * 3] = p[0] - nx * (half + .06); tp[(i * 2 + 1) * 3 + 1] = y - .035; tp[(i * 2 + 1) * 3 + 2] = -(p[1] - ny * (half + .06));
    const j = (i + 1) % N, a0 = i * 2, b0 = i * 2 + 1, c0 = j * 2, d0 = j * 2 + 1, o = i * 6;
    ti[o] = a0; ti[o + 1] = c0; ti[o + 2] = b0; ti[o + 3] = b0; ti[o + 4] = c0; ti[o + 5] = d0;
  }
  drape(tp);trimGeo.setAttribute('position', new THREE.BufferAttribute(tp, 3)); trimGeo.setIndex(new THREE.BufferAttribute(ti, 1));
  trackGlow = new THREE.Mesh(trimGeo, new THREE.MeshBasicMaterial({ color: 0xd5c693, transparent: true, opacity: .25, depthWrite: false }));
  trackGlow.renderOrder = 1; scene.add(trackGlow);
}

/* ————————————————— 西区小花园与亭子（环校跑道西环内侧） ————————————————— */
function buildGarden() {
  const [gx, gy] = D.pavilion;
  // garden lawn
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(17.5, 56), new THREE.MeshStandardMaterial({ color: 0x6e9869, roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2; lawn.scale.set(1.08, .91, 1); lawn.position.set(-69.8, 0.025, -1.5); lawn.receiveShadow = !LOW; scene.add(lawn);
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xcdbfa5, roughness: .95 });
  const ringPath = new THREE.Mesh(new THREE.RingGeometry(19.8, 21.3, 64), pathMat); ringPath.rotation.x = -Math.PI / 2; ringPath.scale.set(1.02, .84, 1); ringPath.position.set(-69.8, 0.031, -1.5); ringPath.receiveShadow = !LOW; scene.add(ringPath);
  // six-sided garden pavilion
  const g = new THREE.Group(); g.position.set(gx, 0, -gy); g.name = '西区花园亭';
  const stone = new THREE.MeshStandardMaterial({ color: 0xc3b497, roughness: .9 });
  const brick = new THREE.MeshStandardMaterial({ color: 0x7e3d30, roughness: .82 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xa64a31, roughness: .72 });
  const roofDark = new THREE.MeshStandardMaterial({ color: 0x6e2c22, roughness: .8 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, .34, 6), stone); base.position.y = .17; g.add(base);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.3, .08, 6), new THREE.MeshStandardMaterial({ color: 0xb8a98f, roughness: .9 })); floor.position.y = .37; g.add(floor);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; const col = new THREE.Mesh(new THREE.CylinderGeometry(.145, .18, 2.65, 8), brick); col.position.set(Math.cos(a) * 1.85, 1.72, Math.sin(a) * 1.85); g.add(col); }
  const lintel = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, .25, 6), roofDark); lintel.position.y = 3.04; g.add(lintel);
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(3.42, 2.5, .28, 6), roofDark); eave.position.y = 3.28; g.add(eave);
  const top = new THREE.Mesh(new THREE.ConeGeometry(3.26, 1.9, 6), roof); top.position.y = 4.31; g.add(top);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.21, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd9ad5c, roughness: .45, metalness: .35 })); tip.position.y = 5.32; g.add(tip);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !LOW; o.receiveShadow = !LOW; } });
  scene.add(g); pavilion = g;
  colliders.push({ name: '西区花园亭', x0: gx - 2.5, x1: gx + 2.5, y0: gy - 2.5, y1: gy + 2.5 });
  // a few low-poly trees in the sheltered west garden
  const leafMats = [new THREE.MeshStandardMaterial({ color: 0x3c7b56, roughness: .95 }), new THREE.MeshStandardMaterial({ color: 0x4f9162, roughness: .95 }), new THREE.MeshStandardMaterial({ color: 0x2f6951, roughness: .95 })];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4631, roughness: 1 });
  const spots = [[-75.5, 7], [-75, -7.5], [-69, -8.5], [-67.5, 8.2], [-73, 10], [-65, .5]];
  spots.forEach(([x, y], i) => {
    const t = new THREE.Group(); t.position.set(x, 0, -y);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17 + i % 2 * .04, .24, 2.6, 7), trunkMat); trunk.position.y = 1.3; t.add(trunk);
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55 + (i % 3) * .2, 1), leafMats[i % 3]); c1.position.y = 3.55; c1.scale.y = 1.04; t.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 + (i % 2) * .22, 1), leafMats[(i + 2) % 3]); c2.position.set(.95, 3.05, .35); t.add(c2);
    t.traverse(o => { if (o.isMesh) { o.castShadow = !LOW; o.receiveShadow = !LOW; } }); scene.add(t);
  });
}

/* ————————————————— 可拾取的校园印记 ————————————————— */
function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,170,.94)'); gr.addColorStop(.16, 'rgba(255,207,116,.76)'); gr.addColorStop(.4, 'rgba(255,172,74,.3)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  // four-point star glint
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,245,205,.72)';
  g.beginPath(); g.moveTo(64, 12); g.quadraticCurveTo(68, 58, 113, 64); g.quadraticCurveTo(68, 68, 64, 114); g.quadraticCurveTo(60, 68, 15, 64); g.quadraticCurveTo(60, 58, 64, 12); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildStamps() {
  stampTex.glow = makeGlowTexture();
  const coreGeo = new THREE.OctahedronGeometry(.105, 0);
  const ringGeo = new THREE.TorusGeometry(.25, .014, 6, 36);
  for (const s of D.stamps) {
    const g = new THREE.Group(); g.name = '印记 · ' + s.title; g.position.set(s.x, ground(s.x,s.y)+1.32, -s.y);
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xff9434, emissiveIntensity: 1.35, roughness: .28, metalness: .3 });
    const core = new THREE.Mesh(coreGeo, coreMat); g.add(core);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffdf99, transparent: true, opacity: .82, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = Math.PI / 2; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(.39, .007, 5, 36), ringMat.clone()); ring2.material.opacity = .4; ring2.rotation.x = 0.62; g.add(ring2);
    const sm = new THREE.SpriteMaterial({ map: stampTex.glow, color: 0xffc76a, transparent: true, opacity: .78, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, fog: false });
    const halo = new THREE.Sprite(sm); halo.scale.set(1.08, 1.08, 1); g.add(halo);
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: stampTex.glow, color: 0xffc46b, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, fog: false })); beam.scale.set(.5, 3.2, 1); beam.position.y = .8; g.add(beam);
    g.userData = { stamp: s, core, ring, ring2, halo, beam, baseY: 1.32+ground(s.x,s.y), phase: stamps.length * 1.17 };
    scene.add(g); stamps.push(g);
  }
}

/* ————————————————— 状态与玩家 ————————————————— */
const state = { ready: false, started: false, paused: false, mapOpen: false, locked: false, everLocked: false, fallback: true, sprinting: false, onTrack: false, uiFree: false, helpOpen: false };
let px = D.spawn[0], py = D.spawn[1], heading = D.spawnHeading * DEG, pitch = 0.015;
let jumpY = 0, vy = 0, grounded = true, stamina = 1, bobT = 0, bobAmp = 0, stepAcc = 0, speedNow = 0;
let prevPx = px, prevPy = py;
const keys = new Set();
const touch = { x: 0, y: 0, active: 0, lookId: null, lastX: 0, lastY: 0, sprint: false };
let nearestStamp = null;
const touchHelpEl = document.getElementById('touchHelp');
let touchHelpOpen = false, touchHelpShownAt = 0;
let bannerUntil = 0, bannerTimer = 0, bannerPriority = 0, toastTimer = 0, lockHintTimer = 0;
const stampsGot = new Set(), placesFound = new Set();
const trackState = { dir: 0, progress: 0, done: false, on: false };
const saveKey = 'xuefu3d-progress-v1';

function updateHudCounts() {
  els.stampCount.textContent = stampsGot.size + '/' + D.stamps.length;
  els.placeCount.textContent = placesFound.size + '/' + D.places.length;
}
let lastTrackText=-1;
function updateTrackHud() {
  let key=trackState.done?-2:Math.round(trackState.progress*TRACK_LEN*2);if(key===lastTrackText)return;lastTrackText=key;
  const pct = Math.floor((trackState.done ? 1 : trackState.progress) * 100 + 1e-6);
  els.trackPct.textContent = trackState.done ? '完成' : pct + '%';
  els.trackBar.style.width = (trackState.done ? 100 : clamp(pct, 0, 100)) + '%';
  if (trackState.done) els.trackDesc.textContent = '一圈完成！474 m 的环校风景已经收进记忆';
  else if (trackState.progress > 0.005) els.trackDesc.textContent = '正在沿绿白相间的环校跑道前进 · 已走 ' + Math.round(trackState.progress * TRACK_LEN) + ' m';
  else els.trackDesc.textContent = '找到绿白相间的环校跑道，沿它走完一整圈';
}
function showBanner(kicker, title, sub, gold = false, dur = 2900, priority = 1) {
  if (performance.now() < bannerUntil && priority < bannerPriority) return;
  clearTimeout(bannerTimer);
  bannerPriority = priority;
  els.bannerKicker.textContent = kicker; els.bannerTitle.textContent = title; els.bannerSub.textContent = sub || '';
  document.body.classList.toggle('banner-gold', gold);
  els.banner.classList.add('show'); bannerUntil = performance.now() + dur;
  bannerTimer = setTimeout(() => { els.banner.classList.remove('show'); bannerPriority = 0; }, dur);
}
function toast(msg, dur = 1800) { els.toastBottom.textContent = msg; els.toastBottom.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => els.toastBottom.classList.remove('show'), dur); }
function showLockHint(show) { clearTimeout(lockHintTimer); if (show) { els.lockHint.classList.add('show'); lockHintTimer = setTimeout(() => els.lockHint.classList.remove('show'), 5200); } else els.lockHint.classList.remove('show'); }
function showTouchHelp() {
  if (!state.started || state.paused || state.mapOpen || touchHelpOpen) return false;
  sports?.cancelAllInputs(); zombies?.cancelAllInputs();
  keys.clear(); touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; els.knob.style.transform = '';
  touchHelpOpen = true; touchHelpShownAt = performance.now(); state.helpOpen = true; touchHelpEl.hidden = false; document.body.classList.add('help-open'); showLockHint(false);
  return true;
}
function hideTouchHelp() {
  if (!touchHelpOpen) return false;
  touchHelpOpen = false; state.helpOpen = false; touchHelpEl.hidden = true; document.body.classList.remove('help-open'); clockLast = performance.now();
  try { if (document.activeElement && touchHelpEl.contains(document.activeElement)) document.activeElement.blur(); } catch (_) {}
  return true;
}

function persistProgress() {
  try { localStorage.setItem(saveKey, JSON.stringify({ stamps: [...stampsGot], places: [...placesFound], lapDone: trackState.done })); } catch (_) {}
}
function restoreProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(saveKey) || 'null'); if (!p) return;
    // Only restore non-position exploration badges. A refresh lets you walk around again with your collection.
    if (Array.isArray(p.stamps)) p.stamps.forEach(id => { if (D.stamps.some(s => s.id === id)) stampsGot.add(id); });
    if (Array.isArray(p.places)) p.places.forEach(id => { if (D.places.some(s => s.id === id)) placesFound.add(id); });
    if (p.lapDone) { trackState.done = true; trackState.progress = 1; }
  } catch (_) {}
}

function resetPlayer() {
  if (sports) sports.onPlayerReset();
  px = D.spawn[0]; py = D.spawn[1]; prevPx = px; prevPy = py; heading = D.spawnHeading * DEG; pitch = .28;
  jumpY = 0; vy = 0; grounded = true; stamina = 1; speedNow = 0; trackState.dir = 0; trackState.on = false;
  touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; keys.clear();
  feet=0;toast('已回到蓝球场');
}
function look(dx, dy, sens = 0.00225) {
  heading += dx * sens; pitch = clamp(pitch - dy * sens, -1.08, 1.08);
  if (heading > Math.PI) heading -= TAU; if (heading < -Math.PI) heading += TAU;
}
function jump() { if (grounded && state.started && !state.paused && !state.mapOpen && !state.helpOpen) { vy = 4.8; grounded = false; sfxJump(); } }

let feet=0
const classrooms=[]
const spatial=new Map()
function indexWalls(){
 for(let c of colliders){
 for(let i=Math.floor((c.x0-.5)/5);i<=Math.floor((c.x1+.5)/5);i++)
 for(let j=Math.floor((c.y0-.5)/5);j<=Math.floor((c.y1+.5)/5);j++){
 let k=i*100+j;if(!spatial.has(k))spatial.set(k,[]);spatial.get(k).push(c)
 }
 }
}
const jumps={KeyJ:[-30.08,91.6,180,.102,'北庭西桥 · 三楼至四楼'],KeyG:[4.48,38.3,35,.29,'厚德楼 · 回字楼门厅'],KeyB:[7.31,80.49,98,.151,'北庭东侧 · 双层卫生间'],Digit1:[35,41,-72,.28,'蓝球场'],Digit2:[5.8,45,-90,-.4,'穿楼通道'],Digit3:[-6,21,-63,.07,'德文广场'],Digit4:[30,59,0,.16,'东楼楼梯'],Digit5:[17.48,66.55,-90,-.11,'东楼教室 · 西侧讲台'],Digit6:[73,-42,173,.04,'外操场'],Digit7:[5.55,32,9,.09,'东段跑道'],Digit8:[-16,84,15,.19,'北庭连桥'],Digit9:[2.64,75.45,180,.13,'二层连桥'],Digit0:[-11,38,62,.1,'草坪东侧']}
let lastVisit=-5000;function visit(code){zombies?.cancelAllInputs();lastVisit=performance.now();if(sports)sports.onPlayerTeleport();let [x,y,h,p,label]=jumps[code];px=x;py=y;heading=h*DEG;pitch=p;feet=code==='KeyJ'?7.2:code=='Digit9'?3.6:surface(x,y,ground(x,y));jumpY=vy=0;grounded=true;keys.clear();toast(label)}
// 后操场与主席台按 9° 实测坐标统一抬高 2m；主席台东侧再抬 1.5m，两处坡道经台阶上去。
const REAR={x:75.95,y:-54.18,c:Math.cos(Math.PI/20),s:Math.sin(Math.PI/20),level:2,west:-28.3,east:29.1,south:-36.9,north:36.6,stair:30.5,run:4.08,width:5}
function rearPoint(u,v){
 const {x,y,c,s}=REAR
 return [x+c*u+s*v,y-s*u+c*v]
}
function rearHeight(x,y,stage=false){
 const r=REAR,u=r.c*(x-r.x)-r.s*(y-r.y),v=r.s*(x-r.x)+r.c*(y-r.y)
 if(v<r.south||v>r.north)return 0
 if(u<r.west){
   if(u<r.west-r.run||Math.abs(v-r.stair)>r.width/2)return 0
   return r.level*(1+(u-r.west)/r.run)
 }
 if(u>r.east&&!(u<=29.8&&v>=-16.39&&v<=7.91))return 0
 if(stage&&u>=20.75&&v>=-16.39&&v<=7.91){
   if(u>=22.77)return r.level+1.5
   if((v>=1.95&&v<=4.04)||(v>=-12.53&&v<=-10.44))return r.level+1.5*(u-20.75)/2.02
 }
 return r.level
}
function ground(x,y){
 if(x>41&&y< -7)return rearHeight(x,y)
 // 德文广场北侧：平主席台（顶面与 N1 首层同高），两侧各有下行台阶。
 if(x>-45&&x<3&&y>=59&&y<70.35)return 0
 if(x>-45&&x<3&&y>=50&&y<59)return y>=54&&((x>-45&&x<-40)||(x>-1&&x<3))?-3.6*(59-y)/5:-3.6
 if(x>=3||x>=-9&&y<10)return 0
 if(x>=-3.6&&[14,45].some(r=>Math.abs(y-r)<=1.8))return (x-3)*3.6/6.6
 if(x>=-9&&y<55)return -3.6
 if(x>=-10&&x<3&&y>=55)return -3.6*clamp(1-(y-55)/(6+2*clamp((-8.4-x)/1.6,0,1)),0,1);const k=clamp((-x-48)/18,0,1)
 return -3.6*Math.min((y>=10?1:clamp((y+5+18*k)/10,0,1)*clamp((-x-9)/22,0,1)),clamp((63-y-5*clamp(1-Math.max(0,Math.abs(x+36.7)-8)/4,0,1))/8,0,1))
}
function drape(a){for(let i=0;i<a.length;i+=3)a[i+1]+=ground(a[i],-a[i+2])}
function removeOld(n){return /^([EMNSW][0-9]|NW) · (主体|立面)/.test(n)||/^(E[1-6] · 屋面|外场绿化|北庭树列|N6 · 屋面|切面底座|校内步道|E · 连桥|M · 弧形|北庭 · |北庭爬藤|拼 百|砖柱长廊|入口砖廊及连梁|外场 · 主席台与灯架|德文广场 · (草皮|司令)|球场与庭院植栽|步道灯|品 学 力 行.002|福建泉州外国语学校)/.test(n)||/^S3 ·/.test(n)}
// Replant individual contiguous shrubs, trunks and curbside props, not their
// enclosing meshes. Signed clearance follows the same samples as buildTrack.
const relocatedTrunks=new Map()
function clearTrackPlants(o,n){
 const geo=o.geometry,A=geo.attributes.position,I=geo.index.array
 const m=o.material.name.split('.')[0]
 const x0=o.matrixWorld.elements[12],y0=-o.matrixWorld.elements[14],h0=o.matrixWorld.elements[13]
 if(n.startsWith('孔子树林植被')&&(m==='limestone'||m==='garden')){
   // Recess the old raised beds along the south strip beneath the rubber.
   for(let i=0;i<A.count;i++){
     let x=x0+A.getX(i),y=y0-A.getZ(i)
     if(x< -16&&y< -9)A.setY(i,A.getY(i)-.249*clamp((-9-y)/4,0,1))
   }
   return
 }
 if(n.startsWith('学府街行道树')){
   // A complete slatted bench with two cast-iron supports.
   for(let i=0;i<A.count;i++){
     let x=x0+A.getX(i),y=y0-A.getZ(i),h=h0+A.getY(i)
     if(x>-48&&x< -41&&y> -33&&y< -25&&h<1.1)A.setZ(i,A.getZ(i)-3.85)
   }
   return
 }
 if(n.startsWith('门前绿岛')){
   for(let i=0;i<A.count;i++)if(y0-A.getZ(i)<-24)A.setZ(i,A.getZ(i)-1.65)
   return
 }
 if(n.startsWith('入口景观石')&&!m.startsWith('leaf'))return
 const ids=new Int32Array(A.count),weld=new Map(),parts=new Map()
 function find(i){while(i!==ids[i])i=ids[i]=ids[ids[i]];return i}
 for(let i=0;i<A.count;i++){
   let key=[A.getX(i),A.getY(i),A.getZ(i)].map(k=>Math.round(k*1000)).join(',')
   ids[i]=weld.get(key)??i;weld.set(key,ids[i])
 }
 for(let k=0;k<I.length;k+=3){const j=find(I[k]);ids[find(I[k+1])]=j;ids[find(I[k+2])]=j}
 for(let i=0;i<A.count;i++){
   let j=find(i);if(!parts.has(j))parts.set(j,[])
   parts.get(j).push(i)
 }
 let stems=relocatedTrunks.get(o.parent)
 if(!stems){stems=[];relocatedTrunks.set(o.parent,stems)}
 let pieces=[]
 for(let part of parts.values()){
   let l=Infinity,r=-Infinity,s=Infinity,t=-Infinity,z=Infinity
   for(let i of part){let x=x0+A.getX(i),y=y0-A.getZ(i)
     l=Math.min(l,x);r=Math.max(r,x);s=Math.min(s,y);t=Math.max(t,y);z=Math.min(z,h0+A.getY(i))
   }
   let x=(l+r)/2,y=(s+t)/2
   if(y> -9||x>1||x< -87)continue
   pieces.push({part,l,r,s,t,x,y,z})
 }
 for(let {part,l,r,s,t,x,y,z} of pieces.sort((a,b)=>a.z-b.z)){
   if(z>2.55){
     let best=10.24,move=null
     for(let q of stems){let d=(q.x-x)**2+(q.y-y)**2;if(d<best){best=d;move=q}}
     if(move)for(let i of part){A.setX(i,A.getX(i)+move.u);A.setZ(i,A.getZ(i)-move.v)}
     continue
   }
   let best=100,ref=-1
   for(let i=710;i<=1210;i++){const [a,b]=TRACK_S[i],d=(x-a)**2+(y-b)**2;if(d<best){best=d;ref=i}}
   if(ref===-1)continue
   let [a,b]=TRACK_S[ref],[a1,b1]=TRACK_S[ref+1],[a0,b0]=TRACK_S[ref-1]
   let len=Math.hypot(b1-b0,a1-a0),dx=(b0-b1)/len,dy=(a1-a0)/len
   let dist=(x-a)*dx+(y-b)*dy
   if(dist<0){dx=-dx;dy=-dy;dist=-dist}
   let offset=TRACK_HALF+.42+(Math.abs(dx)*(r-l)+Math.abs(dy)*(t-s))*.5-dist
   if(m==='wood')stems.push({x,y,u:dx*Math.max(0,offset),v:dy*Math.max(0,offset)})
   if(offset<=0)continue
   for(let i of part){A.setX(i,A.getX(i)+dx*offset);A.setZ(i,A.getZ(i)-dy*offset)}
 }
}


function lowerOld(o,n){
 if(/^外场 · /.test(n)||/^品 学 力 行/.test(n))o.position.y+=REAR.level
 if(/^品 学 力 行/.test(n)&&o.matrixWorld.elements[12]>90)o.visible=false
 // 旧“品学力行”金字原挂在旧舞台上；旧舞台已换成灰格栅场馆，这组字（含下划线版）在南侧会浮空 → 统一隐藏，由真实题词石墙替代。
 if(/^品[ _]学[ _]力[ _]行/.test(n)&&o.position.x>40)o.visible=false
 if(/^街角 · 燕尾脊/.test(n)){
   // 把邻庙屋面向南退到围栏外，避免屋顶压住弯道。
   const r=REAR,a=o.geometry.attributes.position,m=o.matrixWorld.elements
   for(let i=0;i<a.count;i++){
     const x=m[12]+a.getX(i)-r.x,y=-m[14]-a.getZ(i)-r.y,v=r.s*x+r.c*y
     const dv=-6.88-.42*(v+35)
     a.setX(i,a.getX(i)+r.c*3+r.s*dv)
     a.setZ(i,a.getZ(i)+r.s*3-r.c*dv)
   }
   a.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()
 }
 if(/^校园围栏/.test(n)){
   // 删掉被侧台遮住/穿过主席台地板的整段旧围栏。
   const r=REAR,a=o.geometry.attributes.position,m=o.matrixWorld.elements
   const ix=o.geometry.index.array,keep=[],skip=new Set()
   for(let i=0;i<a.count;i+=24){
     let x=0,y=0
     for(let j=i;j<i+24;j++){x+=a.getX(j);y-=a.getZ(j)}
     x=x/24+m[12]-r.x;y=y/24-m[14]-r.y
     const u=r.c*x-r.s*y,v=r.s*x+r.c*y
     if(u>26&&v>=-16.16&&v<=7.68)skip.add(i/24)
   }
   for(let j=0;j<ix.length;j+=3)if(!skip.has(Math.floor(ix[j]/24)))keep.push(ix[j],ix[j+1],ix[j+2])
   o.geometry.setIndex(keep)
 }
 if(/^校园围栏/.test(n))removeCrossingBays(o)
 if(/^(孔子树林植被|入口绿化|学府街行道树|门前绿岛|入口景观石)/.test(n))clearTrackPlants(o,n)

 if(/^C[12] ·/.test(n)){
 let a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,Math.max(a.getY(i),3.55-o.matrixWorld.elements[13]));a.needsUpdate=true;o.geometry.computeBoundingSphere()
 }
 if(/^(主旗杆|德文广场|W3 ·|C2 ·)/.test(n))o.position.y-=3.6
 if(/^(孔子树林植被|学府街行道树|校园围栏|入口绿化|门前绿岛|学府街$)/.test(n)){
 let a=o.geometry.attributes.position,p=new THREE.Vector3();for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(/^校园围栏/.test(n)&&p.x>19&&p.x<37&&-p.z>76)a.setX(i,a.getX(i)+5.9*clamp((37-p.x)/13,0,1));a.setY(i,a.getY(i)+ground(p.x,-p.z))}a.needsUpdate=true; o.geometry.computeBoundingSphere()}
}
const halls=[], nearDetail=[]
let detailAnchor=null
function refreshDistance(){
 const {x,y,z}=camera.position
 if(detailAnchor&&Math.hypot(x-detailAnchor.x,y-detailAnchor.y,z-detailAnchor.z)<2.5)return
 detailAnchor=camera.position.clone()
 const all=y>29
 for(const [o,limit] of nearDetail){
   let p=o.boundingSphere?.center||o.position
   o.visible=all||Math.hypot(p.x-x,p.y-y,p.z-z)<limit
 }
}
const joins=[[19,29.7,29.8],[19,60.2,60.8],[47.3,29.7,30],[47.3,60.5,60.8]]
function surface(east,northing,z){
 const x=east,y=northing
 if(east>=-31.12&&east<=-29.08&&northing>=westStair.end&&northing<=westStair.start&&z>6.4&&z<12.4){
  const {start,door,turn,end,lo,mid,hi}=westStair
  return northing>=door?lo+(start-northing)*(mid-lo)/(start-door):northing>turn?mid:mid+(turn-northing)*(hi-mid)/(turn-end)
 }

 if(z>2.65&&z<9.6&&east>=1.81&&east<=10.13&&northing>=60.81&&northing<=72.5){
  const {north,south,low,high}=northFlight
  if(east<=3.63&&northing>=south&&northing<=north)return low+(north-northing)*(high-low)/(north-south)
  if(z>6.12&&((northing<=south&&east>=1.81)||(east>=7.69&&northing>=south)))return high
 }
if(z>2.8&&joins.some(([ee,ye,Ge])=>east>=ee-.001&&east<=ee+2.001&&northing>=ye-.001&&northing<=Ge+.001))return clamp(Math.round(z/3.6),1,5)*3.6;
if(east>7.13&&east<19.33&&northing>74.45&&northing<99){
 const x=east-11.38,y=northing-82.6,dx=x-1.95,dy=y+1.25,r=Math.hypot(dx,dy)
 if(x>=0&&x<=7.4&&y>=0&&y<=10.6){let up=z>2.95;return (up?4:.54)+(y>3.16&&(up?(x<=2.26||x>=5.14):x>=5.14)?.136:0)}
 if(dx>=0&&dy<=0&&r>=2.68&&r<=4.32)return .54+3.46*Math.atan2(dx,-dy)/(Math.PI/2)
 if(y>=-1.25&&y<=0&&x>=4.6&&x<=6.32)return 4
 if(y>=-5.6&&y<=0&&x>=-.98&&x<=6.35&&(dx<=0||dy>=0||r<2.76))return .54
 if(x>=-1.94&&x<-.98&&y>=-5.6&&y<=0)return y>-.98?.1+(x+1.94)*.44/.96:.1+.44*Math.ceil((x+1.94)/.32)/3
 if(y>=10.6&&y<=15.09&&x>1.42&&x<7.4)return .185
 if(x>=-3.82&&x<=1.43&&y>=-7.7&&y<=15.14)return .1
}
if(east>41&&northing<-7)return rearHeight(east,northing,true);if(z>2.6&&z<5.71&&east>=1.3&&east<=3.56&&northing>=69&&northing<=87.34)return 3.6;

 if(z>6&&z<9&&x>=8&&x<18.9&&y>=40.3&&y<=49.7)return 7.2; if(z>6&&x>=18.9&&x<=21.1&&y>=40&&y<=50)return clamp(Math.round(z/3.6),2,5)*3.6
 for(const b of halls){
 let u=(x-b.x)*b.ax+(y-b.y)*b.ay,v=(x-b.x)*b.bx+(y-b.y)*b.by
 if(Math.abs(u)>b.w/2||v<0||v>b.d)continue
 let t=z-b.base
 if(b.id!=='N3'&&u>-4.5&&u< -2.1&&v>=2&&v<=b.d-2){
 let f=(v-2)/(b.d-4),i=clamp(Math.round(t/b.h-f),0,b.n-2)
 return b.base+(i+f)*b.h
 }
 return b.base+clamp(Math.round(t/b.h),0,b.n-1)*b.h
 }
 return ground(x,y)
}
// The GLB stores each fence box as 24 independent vertices. Replace just
// the old north and west runs. Keep the gates and all other bays intact.
function removeCrossingBays(o){
 const key=o.material.name.split('.')[0], bands={
   brick:[46,108,125], limestone:[5,9,11], mortar:[41,99,114], fence:[486,1221,1389]
 }[key]
 if(!bands)return
 const [start,low,high]=bands,geo=o.geometry,index=geo.index.array,kept=[]
 for(let j=0;j<index.length;j+=3){
   const part=Math.floor(index[j]/24)
   if(part>=start&&(part<low||part>=high))kept.push(index[j],index[j+1],index[j+2])
 }
 geo.setIndex(kept)
}
function alignPerimeter(box,ground,colliders){
 const north=[[-85.8,78.8],[-50.55,79.46],[-49.12,107.5],[-48.2,112.6],[-45.4,117.3],[-39.8,121.4],[-34,123.05],[-22,124.48],[-9,123.7],[-3.5,122.95],[1.5,134.3]]
 const west=[[-96.3,-22.1],[-98.2,-13.45],[-98.75,-5.2],[-98.46,1.6],[-97.6,6.8],[-95.5,12.43],[-92.4,18.1],[-87.9,23.3]]
 const metal=0x2b514c,stone=0xded7be
 for(const path of [north,west]){
   for(let i=1;i<path.length;i++){
     let [x,y]=path[i-1],[X,Y]=path[i],len=Math.hypot(X-x,Y-y),angle=Math.atan2(Y-y,X-x),n=Math.max(1,Math.round(len/3.8))
     let pt=t=>[x+(X-x)*t,y+(Y-y)*t]
     for(let j=0;j<n;j++){
       let [a,b]=pt(j/n),[c,d]=pt((j+1)/n),z=ground(a,b)
       if(i!==1||j!==0){
         box(a,b,z-.1,.445,.445,2.29,'brick',true,0,angle)
         box(a,b,z+2.18,.57,.57,.15,stone,false,0,angle)
       }
       let m=Math.ceil(len/n/.275)
       const level=Math.abs(ground(c,d)-z)<.0001&&Math.abs(ground((a+c)/2,(b+d)/2)-z)<.0001
       if(level)span(a,b,c,d,z,z)
       for(let k=0;k<m;k++){
         const [u,v]=pt((j+k/m)/n),[U,V]=pt((j+(k+1)/m)/n),p=ground(u,v),q=ground(U,V)
         // Use short sections where grade changes so both trim and footings follow the ramp.
         if(k)box(u,v,p+.53,.043,.053,1.47,metal,false,0,angle)
         
         if(!level)span(u,v,U,V,p,q)
       }
     }
     function span(u,v,U,V,p,q){
       let L=Math.hypot(U-u,V-v),D=Math.hypot(L,q-p),r=Math.atan2(q-p,L)
       function bar(h,w,H,col,solid=false){box((u+U)/2,(v+V)/2,(p+q)/2+h,D+.003,w,H,col,solid,r,angle)}
       bar(-.10,.30,.565,'brick')
       bar(.454,.35,.106,stone)
       bar(.724,.096,.078,metal)
       bar(1.84,.096,.078,metal)
       // Match the collision run to the visible ironwork.
       const n=Math.ceil(L/.27)
       for(let k=0;k<n;k++){
         let t=(k+.5)/n
         let x=u+(U-u)*t,y=v+(V-v)*t,z=p+(q-p)*t
         colliders.push({x0:x-.15,x1:x+.15,y0:y-.15,y1:y+.15,b:z-.1,h:z+1.96})
       }
     }
   }
 }
}


function construct(){
let batch=new Map(),mats={},seed=752,roomDetail=false
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function texture(kind,color){
 let c=document.createElement('canvas');c.width=c.height=512;let g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,512)
 if(kind=='roofStone'){
 for(let i=0;i<5200;i++){
  let x=rnd()*512,y=rnd()*512,r=2+rnd()*16
  g.fillStyle=rnd()<.57?'#fffcef17':'#4c453927';g.beginPath();g.ellipse(x,y,r*.86,r*.48,rnd()*2.5,0,6.29);g.fill()
 }
}
 let brick=kind=='brick'||kind=='umber'||kind=='sandbrick',pave=kind=='pave'||kind=='tile'
 if(brick||pave){let w=brick?64:128,h=brick?20.48:128;for(let j=0;j<512/h;j++)for(let i=-1;i<512/w;i++){let x=w*(i+(brick&&j%2?.5:0));g.fillStyle='rgba(10,12,15,'+rnd()*.12+')';g.fillRect(x,j*h,w,h);g.strokeStyle=brick?'#ebc8ac77':'#59463866';g.lineWidth=brick?1.8:2;g.strokeRect(x,j*h,w,h);if(kind=='pave'){g.fillStyle='#776458';g.fillRect(x-6,j*h-6,12,12)}}}
 for(let i=0;i<44000;i++){g.fillStyle=rnd()<.5?'#ffffff1d':'#08070822';g.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*2)}
 let map=new THREE.CanvasTexture(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8
 let m=mats[kind]=new THREE.MeshStandardMaterial({map,roughness:kind=='tile'?.48:.91})
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vec3 wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vMapUv=abs(normal.y)>.5?wp.xz/2.4:vec2(abs(normal.x)>.5?wp.z:wp.x,wp.y)/2.4;')}
}
texture('brick','#8c5041');texture('tile','#d9d6c9');texture('pave','#bcaf9b');texture('sandbrick','#c9b189');texture('turf','#497649');texture('grass','#809745')
texture('trackfill','#a84b45');mats.trackfill.roughness=.96
mats.courtBrick=mats.brick.clone()
mats.courtBrick.onBeforeCompile=mats.brick.onBeforeCompile
mats.courtBrick.color.setHex(0xadbbc1)
mats.classglass=new THREE.MeshStandardMaterial({color:0xa6cacc,transparent:true,opacity:.22,depthWrite:false})
mats.glass=new THREE.MeshStandardMaterial({color:0x317d81,transparent:true,opacity:.55,roughness:.16,metalness:.3,depthWrite:false})
mats.light=new THREE.MeshBasicMaterial({color:0xfff6dc})
const chalk=0x174f48,white=0xeae9e2,steel=0x68777b,wood=0xbb8144
let northGallery=false
function box(x,y,z,w,d,h,c,solid=false,rot=0,yaw=0){
 if(northGallery){
  const limit=y>=60.77&&y<70.23&&z>=6.82&&z<10.52?1.806:z>=3.58&&z<6.82&&y>60.96&&y<81.15?1.59:Infinity
  const left=x-w*.5
  if(left>=limit)return
  if(x+w*.5>limit){x=(left+limit)/2;w=limit-left}
 }
 if(w<=0||h<=0||d<=0)return
 let k=(c in mats?c:"color")+"|"+Math.floor((x+8)/32)+"|"+Math.floor((y+8)/32)+"|"+Math.floor(z/9)
 if(roomDetail)k+="|near"
 if(!batch.has(k))batch.set(k,[])
 batch.get(k).push([x,y,z,w,d,h,c,rot,yaw])
 if(yaw&&solid){
   // A line of overlapping small rectangles follows the oblique street wall.
   const cs=Math.cos(yaw),sn=Math.sin(yaw),nw=Math.ceil(w/.33),nd=Math.ceil(d/.33)
   for(let i=0;i<nw;i++)for(let j=0;j<nd;j++){
     const u=w*((i+.5)/nw-.5),v=d*((j+.5)/nd-.5),a=x+u*cs-v*sn,b=y+u*sn+v*cs
     let W=w/nw*.5,D=d/nd*.5
     colliders.push({x0:a-W,x1:a+W,y0:b-D,y1:b+D,h:z+h,b:z})
   }
 }else if(solid)colliders.push({x0:x-w/2,x1:x+w/2,y0:y-d/2,y1:y+d/2,h:z+h,b:z})
}
alignPerimeter(box,ground,colliders)
 let labels={}
function sign(x,y,z,a,b,t,w=2,h=.48){
 if(northGallery&&x>1.55&&z>3.6&&(z<6.86||y<70.3&&z<10.52))return
 if(!labels[t]){let c=document.createElement('canvas');c.width=512;c.height=112;let g=c.getContext('2d');g.fillStyle='#164b4b';g.fillRect(0,0,512,112);g.strokeStyle='#dcbe82';g.lineWidth=4;g.strokeRect(6,6,500,100);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffae7';g.font='bold 58px Microsoft YaHei';g.fillText(t,256,55,468);let map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;labels[t]=new THREE.MeshBasicMaterial({map})}
 let o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),labels[t]);o.position.set(x,z,-y);o.rotation.y=Math.atan2(a,-b);scene.add(o);if(w<2.5)nearDetail.push([o,LOW?29:48])
}
// Terrain follows the green circuit, with a cut in the upper terrace for the stair.
let geo=new THREE.PlaneGeometry(340,340,340,340);geo.rotateX(-Math.PI/2)
let a=geo.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=-a.getZ(i),gy=(x>41&&y< -7)?0:ground(x===3?2.99:x, (y===9&&x>=-31)?10:y);if(x>-45&&x<3&&y>=58.2&&y<=59.2)gy=-3.6;a.setY(i,gy - (x>=-4&&x<=3&&[14,45].some(v=>Math.abs(y-v)<=2)?3.6:0)-.015)}
geo.computeVertexNormals();let t=mats.pave.map.clone();t.repeat.set(120,120);t.needsUpdate=true
let land=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:t}));land.receiveShadow=true;scene.add(land)
box(-3,9.61,-.23,12.1,1.18,.23,'pave')
for(let [a,b] of [[10,12.2],[15.8,43.2],[46.8,55]]){
 box(3.07,(a+b)/2,-3.69,.22,b-a,4.34,0xabaea3,true)
 box(3.07,(a+b)/2,.65,.35,b-a,.09,0xc9c7b8)
}
for(let j=0;j<8;j++){box(3.08,55+j+.5,-3.65,.21,1.01,4.2-j*.45,0xaaa99c,true)}
for(let j=0;j<34;j++){let x=2.5-j,k=clamp((x+30.5)/21,0,1);box(x,10.15,-3.65,1.002,.24,3.65*k+.54,0xa5a8a0,true)}
for(let Y of [14,45]){
 for(let i=0;i<22;i++){
 let x=-3.6+.3*i,z=-3.6+(i+1)*3.6/22
 box(x+.15,Y,-7.35,.302,3.6,z+7.36,'tile');box(x+.025,Y,z+.01,.045,3.6,.012,steel)
 }
 for(let s of [-1,1]){
 for(let j=0;j<=22;j++)box(-3.6+j*.3,Y+s*1.77,-3.55+j*3.6/22,.044,.044,1,steel,true)
 for(let h of [.49,1.04])box(-.3,Y+s*1.77,h-1.8,7.52,.063,.063,steel,false,Math.atan2(3.6,6.6))
 box(-.3,Y+s*1.9,-7.28,6.6,.21,3.69,steel)
 }
}
for(let y=16;y<30;y+=3.8){if(y>40&&y<50)continue
 box(8.14,y,0,.57,.61,3.65,'brick',true)
 box(7.82,y,2.17,.045,.4,.57,0xa92d2c)
 box(7.72,y,3.11,.74,.038,.038,steel)
 let col=[0xa32b24,0x234389,0x116947][Math.floor(y)%3]
 for(let j=0;j<3;j++)box(7.41,y+.15*j,2.77,.024,.15,.35,[col,white,0xba3f39][j])
}
box(7.98,23,3.47,.95,14,.25,0xbfbfb6)
for(let i=0;i<480;i++){
 let y=13+rnd()*40,x=3.49+rnd()*4.18
 box(x,y,.17,.08*rnd()+.055,.048,.008,[0xb68732,0xe1b04c,0x987546,0xd7b660][i%4])
}
for(let y of [18,32,48]){
 box(3.59,y,.147,.35,.6,.01,steel)
 for(let k=0;k<8;k++)box(3.59,y-.25+k*.07,.16,.29,.03,.01,0x293738)
}

for(let i=0;i<11;i++)box(-46.5+i*4.7,30,-3.6,4.701,40,.06,i%2?'grass':'turf')
function line(x,y,w,d){box(x,y,-3.531,w,d,.016,white)}
line(-23,30,.1,24)
for(let s of [-1,1]){
 line(-23,30+s*12,42,.09);let x=-23+s*21;line(x,30,.09,24)
 for(let j of [-1,1])box(x,30+j*1.8,-3.54,.1,.1,2.1,white)
 box(x,30,-1.44,.1,3.7,.1,white)
 for(let i=0;i<=20;i++)box(x+s*.7,28.2+i*.18,-3.54,.018,.016,2,0xc4d3d2)
 for(let i=0;i<=12;i++)box(x+s*.7,30,-3.54+i*.163,.018,3.6,.015,0xc4d3d2)
 for(let i=0;i<=100;i++)line(x-s*6*Math.sin(Math.PI*i/100),30+8*Math.cos(Math.PI*i/100),.21,.255)
}
for(let i=0;i<100;i++)line(-23+3.2*Math.sin(i*TAU/100),30+3.2*Math.cos(i*TAU/100),.19,.19)
for(let x of [-49,1.45])for(let y of [10.7,51]){
 box(x,y,-3.6,.16,.16,13,steel,true)
 for(let i=0;i<18;i++)box(x+1.17*Math.sin(i*TAU/18),y+1.17*Math.cos(i*TAU/18),9.38,.39,.35,.18,white)
 for(let s of [-1,1])box(x,y,9.3,s>0?2.4:.08,s>0?.08:2.4,.1,steel)
}
// Local u runs along the facade. v runs from the gallery to the rear wall.
function hall(id,x,y,w,d,dir,n,h,base=0){
 northGallery=id==='N1'||id==='N2'
 let [bx,by]=[[0,1],[0,-1],[-1,0],[1,0]][dir],ax=by,ay=-bx,L=w/2,cut=false,wing=id=='E5'||id=='E6'
 const yaw=id==='S3'?-Math.atan(37.9/72):0
 if(yaw){ax=-Math.cos(yaw);ay=-Math.sin(yaw);bx=-ay;by=ax}
 // The north gallery serves uninterrupted classrooms. The stairwells are
 // in its west and east returns, connected by open corners at every level.
 const northCourt=id==='N3', courtWing=id==='N4'||id==='N5'
 let bays=northCourt?[[-L+.16,L-.16]]:[[-L+.16,-4.55],[2.12,L-.16]]
 halls.push({id,x,y,w,d,ax,ay,bx,by,n,h,base,bays})
 function B(u,v,z,l,f,k,c,s=false){box(x+ax*u+bx*v,y+ay*u+by*v,z+base,ax?l:f,ax?f:l,k,c,s,0,yaw)}
 function S(u,v,z,t,l=2,side=-1){sign(x+ax*u+bx*v,y+ay*u+by*v,z+base,bx*side,by*side,t,l)}
 function cross(l,r,v,z,k,c,solid=true){B((l+r)/2,v,z,r-l,.16,k,c,solid)}
 
 for(let i=0;i<n;i++){
 if(id==='E1'&&i===2){x+=.91;w-=1.82;L=w/2;bays=[[-L+.16,-4.55],[2.12,L-.16]]}
 let z=i*h
 const wall=northCourt&&!i?'courtBrick':white
 // leave stair void and separate return corridor
 B(0,1,z-.19,w,2,.21,'tile')
 if(northCourt){
   B(0,d/2,z-.19,w,d-4,.21,'tile')
   B(0,d-1,z-.19,w,2,.21,'tile')
   if(!i){
     B(.65,.84,0,25.5,2.18,.205,'tile')
     B(.65,-.23,.185,25.5,.12,.035,0xe7d6b8)
   }
 }else{
 for(let [l,r] of [[-L,-4.5],[-2.1,cut&&!i?-2.05:L],...(cut&&!i?[[2.05,L]]:[])])B((l+r)/2,d/2,z-.19,r-l,d-4,.21,'tile')
 if(!i)B(-3.3,d/2,z-.19,2.4,d-4,.21,'tile')
 if(!cut||i)B(0,d-1,z-.19,w,2,.21,'tile')
 else for(let s of [-1,1])B(s*(L+2.05)/2,d-1,z-.19,L-2.05,2,.21,'tile')
 if(i==n-1)B(-3.3,2,z,2.38,.12,1.1,steel,true);if(i<n-1){
 for(let j=0;j<21;j++){
 let v=2+(j+.5)*(d-4)/21,r=(j+1)/21*h
 B(-3.3,v,z+r-.17,2.4,(d-4)/21+.003,.19,'tile')
 B(-3.3,v-(d-4)/42+.02,z+r+.02,2.35,.04,.012,steel)
 for(let u of [-4.38,-2.22]){B(u,v,z+r,.042,.042,.95,steel);B(u,v,z+r+.92,.075,(d-4)/21+.02,.09,steel)}
 }
 S(-3.3,1.87,z+2.46,'↑ '+(i+2)+'F',courtWing?1.35:.69)
 B(-3.3,2,z+h-.62,2.4,.15,.6,white)
 }
 if(!i)B(-3.3,d-2,z,2.38,.13,1.13,steel,true);if(i)S(-3.3,d-1.88,z+2.5,'楼梯  ↓  '+i+'F',2,1)
 for(let u of [-4.5,-2.1])B(u,d/2,z,.15,d-4,h,white,true)
 }
 for(let u of [-L+.1,L-.1]){let link=id==="E4"||(id==="E5"&&u<0)||(id==="E6"&&u>0)||(id=='N1'&&i==1&&u<0)||(i>=2&&((id=='E5'&&u>0)||(id=='E6'&&u<0)))
 if((id==='N4'&&(u>0||i===2))||(id==='N5'&&u<0))link=true
 if(i===2&&id==='E1'&&u<0)link=true
 if(i===0&&id==='E2'&&u<0)link=true
 if(i===1&&(id==='N2'&&u<0||id==='N5'&&u>0)){B(u,(d-2)/2,z,.2,d-2,h,'brick',true);continue}
 let start=link?2:0;B(u,(d+start)/2,z,.2,d-start,h,wing?white:"brick",true)}
 // balcony and two-level glazing
 let count=Math.ceil(w/3.7)
 for(let j=0;j<count;j++){
 let len=w/count,u=-L+(j+.5)*len
 if(!northCourt&&!courtWing&&!(id==="E2"&&Math.abs(x+ax*(u-len/2)-20)<1)&&(!id.startsWith("E")||j%2===0)&&Math.abs(u-len/2)>1.8&&Math.abs(u-len/2+3.3)>1.14)B(u-len/2,.03,z,.49,.53,h,white,true)
 if(i){
 let pieces=[[u-len/2,u+len/2]]
 if(id==='N1'&&i===3){let l=x+29.1,r=x+31.1;pieces=pieces.flatMap(([a,b])=>[[a,Math.min(l,b)],[Math.max(r,a),b]]).filter(([a,b])=>b-a>.001)}
 if(northCourt){
   for(const start of [-31.1,-6.6]){
     const opening=start-x
     pieces=pieces.flatMap(([l,r])=>[[l,Math.min(r,opening)],[Math.max(l,opening+2),r]]).filter(([l,r])=>r-l>.001)
   }
 }
 if(id==='E1'||id==='E2')for(let [a,b] of [[19,21],[47.3,49.3]]){
 let p=Math.min((a-x)/ax,(b-x)/ax),q=p+2
 pieces=pieces.flatMap(([l,r])=>[[l,Math.min(r,p)],[Math.max(l,q),r]]).filter(([l,r])=>r-l>.001)
 }
 for(let [l,r] of pieces){let u=(l+r)/2,len=r-l;B(u,.12,z,len,.06,1.02,'glass',true);B(u,.12,z,len,.13,.15,0xbac1c3);B(u,.12,z,.043,.085,1.05,0xc7d4d8);B(u,.12,z+1.02,len,.08,.08,steel);B(u-len/2,.12,z,.06,.08,1.07,steel)}}
 B(u,.09,z+h-.41,len,.32,.45,id[0]=='E'?0xb6bdc3:white)
 if(northCourt||courtWing){
   B(u,1,z+h-.232,len,2,.045,0xf8f8f3)
   B(u,.54,z+h-.307,len,.065,.078,0x858a86)
   B(u+.81,1.16,z+h-.26,.22,.22,.03,'light')
   if(northCourt){
     for(let k=0;k<6;k++){
       const height=.07+k*.055
       B(u,.42+k*.244,z+h-.51-height,.125,.25,height,0xe7e6df)
     }
   }
 }else{
   B(u,1.1,z+h-.28,1.21,.146,.065,0xcaccc8)
   B(u,1.1,z+h-.3,1.12,.09,.022,'light')
 }
 if(id.startsWith('E')||id.startsWith('N')){
 B(u,1.87,z+h-.32,len,.068,.12,0x586367)
 B(u,1.12,z+h-.52,.12,1.71,.31,0xcdcfcc)
 B(u,.1,z+h-.57,len,.29,.11,0x949ea6)
 }
 }
 if(!northCourt){
   if(i)cross(-2.1,2.1,d-.1,z,h,'brick')
   else if(!id.startsWith('E')&&!courtWing)S(0,-.018,h-.68,'入口  ·  '+id,1.24)
 }
 if(cut&&!i){
 for(let s of [-1,1]){
 B(s*2.07,4.5,0,.14,5,h,'brick',true)
 for(let j=0;j<2;j++){B(s*1.96,3.2+2.3*j,.79,.1,2.08,1.33,white);for(let p=0;p<5;p++)B(s*1.89,3.2+2.3*j,1.04+p*.16,.045,1.7,.056,p==4?chalk:0x91aba2)}
 }
 B(0,9,2.83,4,8,.12,0x2caba9)
 for(let j=0;j<8;j++)B(0,5+j,2.76,4,.06,.09,steel)
 S(0,5,2.44,'↓  草坪  /  环校跑道',3)
 }else if(!i&&!wing&&!northCourt)S(0,d+.04,h-.62,'入口  ·  '+id,1.22,1)
 const rearSpans=northCourt?[[-L,L]]:[[-L,-2.12],[2.12,L]]
 for(const [l,r] of rearSpans){
 let m=Math.max(1,Math.round((r-l)/3.4))
 for(let j=0;j<m;j++){
 let a=(r-l)/m,u=l+a*(j+.5);
 B(u,d-.12,z,a,.24,.93,'brick',true);B(u,d-.12,z+2.74,a,.24,h-2.74,'brick')
 B(u,d-.12,z+.93,a-.44,.06,1.81,'glass',true)
 B(u-a/2+.19,d-.12,z+.93,.4,.25,1.81,'brick',true)
 for(let t of [-.5,0,.5])B(u+(a-.48)*t,d-.15,z+.9,.075,.14,1.86,white)
 B(u,d-.12,z+2.23,a,.16,.08,white);B(u,d-.12,z+.84,a,.43,.1,white)
 if(!wing&&j%2==0){B(u,d+.16,z+.21,.95,.38,.57,0xd9dacf);for(let k=0;k<6;k++)B(u,d+.36,z+.26+k*.077,.76,.03,.035,steel)}
 }
 }
 // classroom bays and washroom
 for(let [a,b] of bays){
 if(b-a<1.8)continue
 if(id==='N5'&&i===1&&a>0){B(a,d/2,z,.15,d-4,h,white,true);for(let v of [2.8,5,7.2])B(3.43,v,z+h-.31,.21,.43,.07,'light');continue}
 let num=Math.max(1,Math.round((b-a)/9.6)),len=(b-a)/num
 const hasWashroom=(a>0||northCourt)&&len>4.2&&w>=18
 for(let j=0;j<num;j++){
 let u=a+j*len,v=u+len, wc=hasWashroom&&j===num-1
 B(u,d/2,z,.12,d-4,h,white,true);if(j==num-1)B(v,d/2,z,.12,d-4,h,white,true)
  let two=len>6.3&&!wc,lo=u+.24,hi=lo+1.08,end=two?v-1.32:v
 function door(t,num){
 const trim=northCourt?0x547d80:steel
 cross(t,t+1.08,2,z+2.16,h-2.16,wall,false)
 for(let off of [0,1.08])B(t+off,2,z,.072,.2,2.2,trim,true)
 B(t+.54,1.96,z+2.12,1.11,.22,.08,trim)
 B(t+.038,2.53,z,.06,1,2.1,northCourt?0x558688:0x65757e,true)
 B(t+.072,2.89,z+1.05,.05,.18,.04,0xcfb981)
 if(num){
   const label=wc?'卫生间':(i+1)+'0'+(j+1+(a>0?4:0))
   if(northCourt){
     sign(x+t+.54,y+1.836,z+2.295,0,-1,label,.67,.19)
     B(t+1.37,1.895,z+1.17,.425,.043,.625,0x557a71)
     B(t+1.37,1.869,z+1.195,.382,.02,.575,0xf5edcd)
     for(let k=0;k<5;k++)B(t+1.37,1.852,z+1.29+.086*k,.3,.016,k===4?.051:.013,0x498c80)
   }else S(t+.54,1.855,z+2.24,label,.56)
 }
 }
 cross(u,lo,2,z,h,wall);door(lo,true)
 if(two){door(end,false);cross(end+1.08,v,2,z,h,wall)}
 let groups=two?2:1
 for(let q=0;q<groups;q++){
 let f=(end-hi)/groups,l=hi+q*f,mid=l+f/2
 if(northCourt){
   const pane=f-1.04
   cross(l,l+.52,2,z,h,wall)
   cross(l+f-.52,l+f,2,z,h,wall)
   B(mid,2,z,pane,.17,.89,wall,true)
   B(mid,2,z+2.78,pane,.17,h-2.78,wall)
   B(mid,2,z+.89,pane,.046,1.4,wc?'glass':'classglass',true)
   B(mid,2,z+2.29,pane,.052,.49,0x428d9b)
   for(let m=0;m<=4;m++)B(mid+pane*(m/4-.5),2,z+.89,.063,.177,m%2?1.4:1.89,white)
   for(let sill of [.89,2.27,2.75])B(mid,2,z+sill,pane+.085,.212,.067,white)
   continue
 }
 cross(l,l+.21,2,z,h,white);cross(l+f-.21,l+f,2,z,h,white)
 if(!wc&&!ax){cross(l+.21,l+f-.21,2,z,h,white);continue}
 B(mid,2,z,f,.17,.89,white,true);B(mid,2,z+2.78,f,.17,h-2.78,white)
 B(mid,2,z+.89,f-.42,.046,1.89,wc?'glass':'classglass',true)
 for(let m=0;m<5;m++)B(l+.21+(f-.42)*m/4,2,z+.89,.056,.145,1.89,white)
 for(let m of [.89,2.35,2.77])B(mid,2,z+m,f-.4,.17,.067,white)
 if(wc)B(mid,2.096,z+2.4,f-.42,.024,.356,0x739abd)
 }
 if(wc)for(let k of [.28,.72])B(u+len*k,d/2,z+h-.27,1.6,.22,.05,'light')

roomDetail=true
if(wc){
 for(let k=u+.18;k<v-1.35;k+=1.35){B(k,d-3,z,.08,2,2.05,0x92b6ae,true);B(k+.6,d-2.78,z,.5,.71,.46,white,true);B(k+.6,d-2.46,z,.52,.18,.88,white)}
 B(v-.43,3.36,z+.68,.7,2,.19,white,true);B(v-.1,3.36,z+1.05,.06,2,.89,0x7eaaaa)
  }else{
   const length=ax?len:d-4
   const room={id,floor:i,index:j,L:length,W:ax?d-4:len,H:h,X:x+ax*(u+v)/2+bx*d/2-Math.cos(yaw)*length/2,Y:y+ay*(u+v)/2+by*d/2-Math.sin(yaw)*length/2,Z:base+z,yaw,cross:!ax,dir,two,gap:a>0&&j===0}
   if(id==='N1'&&i===1&&room.X+room.L>1.59)room.L=1.54-room.X
   classrooms.push(room);furnish(room,box)
   // The old building advanced the landscape generator for three rooms.
   if((id==='E1'||northCourt&&j<3)&&len>8.5&&i<2)for(let rr=0;rr<42;rr++)rnd()
 }
 }
 roomDetail=false
 if(ax){
 const from=a>0?a+1.8:a, to=hasWashroom?b-len:b
 if(to<b)cross(Math.max(from,to),b,d-2,z,h,white)
 if(to<=from)continue
 cross(from,to,d-2,z,.89,white);cross(from,to,d-2,z+2.75,h-2.75,white,false)
 B((from+to)/2,d-2,z+.89,to-from,.06,1.86,'classglass',true)
 for(let k=from;k<to;k+=1.22)B(k,d-2,z+.89,.058,.16,1.9,white)
 B((from+to)/2,d-2,z+2.34,to-from,.142,.067,white)
 }else if(a<0)cross(a,b,d-2,z,h,white)
 else {cross(a+(len<3?1.08:1.8),b,d-2,z,h,white);B(a,d/2,z,.14,d-4,h,white,true)}
 }
 }
 if(id==='N4'){
   B(-1.51,1.95,.02,1.08,.41,1.77,0xa62d2c,true)
   for(const u of [-1.76,-1.26]){
     B(u,1.735,.22,.465,.03,1.466,0xcc4039)
     B(u,1.705,.73,.384,.024,.594,0x8b3531)
     B(u,1.685,.958,.044,.018,.14,0xccccba)
   }
   sign(x-1.67,y-1.51,1.51,1,0,'消火栓',.79,.208)
 }
 if(/^N[1-5]$/.test(id)){
 for(let u=-L+.16;u<L;u+=.25)B(u,.09,n*h+.46,.034,.036,.59,steel)
 B(0,.09,n*h+1,w,.074,.055,white)
 }
 B(0,d/2,n*h-.2,w+.34,d+.3,.32,white)
 for(let s of [-1,1])B(0,d/2+s*(d/2-.14),n*h,w,.23,.6,white)
}
hall('E1',33.3,60.8,50,11.5,0,6,3.6)
hall('E2',29,29.7,40,11.4,1,6,3.6)
hall('E3',22,18.25,26,9.35,1,6,3.6)
hall('E4',47.3,45.25,30.5,9,3,6,3.6)
hall('E5',21,35,10.4,12.98,2,6,3.6)
hall('E6',21,55,10.4,12.98,2,6,3.6)
hall('N1',-16.4,80.8,38.8,10.5,1,5,3.6)
hall('N2',-2.7,70.2,11.4,9.15,1,5,3.6)
hall('N3',-18.5,97,42.6,13,0,5,3.6)
hall('N4',-29.1,91.975,10.05,10.6,2,5,3.6)
hall('N5',-6.6,92.15,9.7,10,3,5,3.6)
hall('NW',-66.5,66.8,32,11.8,0,5,3.36)
hall('W3',-73,38.6,30.2,12.7,2,4,3.6,-3.6)
hall('M1',28,5.9,39,11.35,1,5,3.66)
hall('M2',26,-20,34,12.4,1,5,3.66)
hall('M3',8.3,-12.75,14.4,12,3,5,3.66)
hall('S1',30,-35.3,30,22.2,1,5,3.96)
hall('S2',11.6,-53.3,24.6,9.5,2,5,3.46)
hall('S3',23.9,-69.9,23.6,7.9,1,5,3.46)
hall('S4',32.8,-58.65,14.6,11.5,1,5,3.46)
 // Green belts around the field. Small clusters of individual leaf silhouettes break up the crowns.
let leaves=[],crowns=[],branches=[]
function tree(x,y,r=3.4){
 const base=ground(x,y),h=(x===1.44?y===55.32?13.58:8.45:5.45)+rnd()*3
 box(x,y,base,.36,.4,h*.74,0x665440,true); if(y<60&&y>5)box(x,y,base,.368,.41,1.09,0xddd8c8)
 let tint=new THREE.Color().setHSL(.225+rnd()*.058,.36+rnd()*.26,.24+rnd()*.09)
 for(let i=0;i<10;i++){
 let a=i*2.4,l=i<8?r*(.45+rnd()*.45):.3,X=x+l*Math.cos(a),Y=y+l*Math.sin(a),Z=base+h+(i<8?rnd()*2:r*.65),R=r*(.45+.23*rnd())
 let p=new THREE.Vector3(X,Z,-Y),v=new THREE.Vector3(x,base+h*.48,-y)
 branches.push([p,v]);crowns.push([p,R,tint.clone().multiplyScalar(.57+.32*rnd())])
 for(let j=0;j<34;j++){
 let b=rnd()*TAU,f=2*rnd()-1,q=Math.sqrt(1-f*f),s=R*(.83+.27*rnd())
 leaves.push([new THREE.Vector3(X+s*q*Math.cos(b),Math.max(base+2.7+R*.73,Z+s*f*.85),-Y+s*q*Math.sin(b)),R*1.01,tint.clone().multiplyScalar(.8+.4*f+rnd()*.53)])
 }
 }
}
// 德文广场北侧只保留报告厅门廊两侧的大榕树；原整排树冠会把新主席台完全遮住。
for(let [x,y,r] of [[-36.6,51.7,4.35],[-4.1,51.3,4.2]])tree(x,y,r)
// 主席台背后按航拍保留一排成熟乔木，遮住报告厅高层并还原低矮台廊的实景层次。
for(const [x,r] of [[-36.5,3.05],[-28.5,3.25],[-20.5,3.15],[-12.5,3.2],[-4.5,3.0]])tree(x,73.25,r)
for(let x of [-49,-43.8])tree(x,7,3.7)
for(let y=12;y<50;y+=5.4){if(y<23||y>38)tree(-48.19,y,4.52);if(Math.abs(y-45)>5&&Math.abs(y-14)>4&&y>10)tree(1.44,y,4.6)}
for(let y=25;y<44;y+=6.6)tree(-59,y,5.2)
for(let x=-93;x< -53;x+=6)tree(x===-57?-55.8:x,57,4.4)

// 外场树列按 9° 边线退到跑道外，不在跑道上留树干。
for(let y=-63;y<90;y+=7)tree(y< -19?75.95+(-27.58+REAR.s*(y+54.18))/REAR.c:61,y===-21?-24:y,3.7)
for(let x=-87;x<68;x+=7)tree(x,128,5.4)
for(let y=-20;y<125;y+=8)tree(-101,y,5.4)
for(let x of [17.4,22.7,28.4])for(let y of [79.4,87,94,101,108,115,122])if(x>26||y<86)tree(x+rnd()*2+(x===17.4?10:0),x===17.4?87.1:y,3.8)
 
{let oldSeed=seed;tree(1.44,55.32,3.94);for(let [x,y,r] of [[-41.59,83.43,2.7],[-43.34,82.73,2.38],[-42.98,88.31,2.14],[-42.99,95,2.18],[-25.25,81.69,2.18],[-20.1,81.57,1.92]]){let begin=crowns.length;tree(x,y,r);for(let j=begin;j<crowns.length;j++)crowns[j][1]*=.45}seed=oldSeed}
 for(let [x,y,r] of [[-75,8,5.2],[-75,-4,5.4],[-63,-4,5.1],[-61,5,4.9],[-26,84,3.6],[-8,84,2.7],[46,-83,6],[53,-89,6],[50,-87,4.8],[98,-85,6],[99,-81,5.2],[56.4,-13,4.4],[63,-91.4,4.82],[57,-88.6,4.9],[82,-96,4.1],[104,-89,5],[101,-78,4.5],[109,-32,5.2],[96,-20.2,5.8],[69,-15.8,5.1],[77,-17.2,4.9],[84,-18,5.6],[45.3,-72,4.2]])if(y!==70&&y!==84)tree(x,y,r)
 let leaf=document.createElement('canvas');leaf.width=leaf.height=256;let ctx=leaf.getContext('2d')
for(let i=0;i<320;i++){let a=rnd()*TAU,r=Math.sqrt(rnd())*110;ctx.fillStyle='hsl(76,17%,'+(42+rnd()*52)+'%)';ctx.beginPath();ctx.ellipse(128+Math.cos(a)*r,128+Math.sin(a)*r,4+rnd()*3,8+rnd()*9,a+rnd(),0,TAU);ctx.fill()}
let lm=new THREE.CanvasTexture(leaf);lm.colorSpace=THREE.SRGBColorSpace
function plant(list,geo,mat,fn){
 let mesh=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Object3D()
 list.forEach(([p,r,c],i)=>{fn(o,p,r);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(c)mesh.setColorAt(i,c)})
 mesh.castShadow=!LOW;mesh.receiveShadow=!LOW;scene.add(mesh)
}
plant(branches,new THREE.CylinderGeometry(.049,.139,1,6),new THREE.MeshStandardMaterial({color:0x60503b}),(o,p,v)=>{o.position.lerpVectors(p,v,.5);o.scale.y=p.distanceTo(v);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),p.clone().sub(v).normalize())})
plant(crowns,new THREE.SphereGeometry(1,7,5),new THREE.MeshStandardMaterial(),(o,p,r)=>{o.position.copy(p);o.scale.set(.78*r,.67*r,.78*r)})
plant(LOW?leaves.filter((_,i)=>i%2===0):leaves,new THREE.PlaneGeometry(),new THREE.MeshLambertMaterial({map:lm,side:THREE.DoubleSide,alphaTest:.26}),(o,p,r)=>{o.position.copy(p);o.scale.setScalar(r);o.rotation.set(rnd()*6,rnd()*6,rnd()*6)})
// ——— 德文广场北侧：平主席台 + 多功能报告厅门廊 ———
// 航拍校准：北侧是连续平整平台，南缘为红色嵌板挡墙，两端各有下行台阶。
{
 const PX=-16.35, PY=68.85, FASCIA=66.82;
 // 台面与 N1 首层齐平，整块浅灰方砖铺地，南北边线保持水平。
 box(-21,64.65,-.07,48,11.3,.08,'tile');
 box(-20,70.05,-.01,38,.12,.08,0xd9d3c4,true);
 // 前沿连续挡土体，使用砖、石和红色嵌板分层，避免无纹理的整面灰墙。
 box(-20,59.42,-3.6,38,.5,3.58,'brick',true);
 box(-20,59.11,-3.6,38.05,.08,.27,0x8b877e,true);
 box(-20,59.05,-.09,38.1,.1,.15,0xd8d2c5,true);
 const panels=[[-34.6,10.05],[-23.95,10.05],[-13.3,10.05],[-2.65,5.05]];
 for(const [x,w] of panels){
   box(x,59.00,-2.33,w-.28,.055,1.52,0x8e4038);
   box(x,58.955,-1.56,w-.20,.026,.06,0xd8c8b2);
   box(x,58.955,-3.12,w-.20,.026,.06,0xd8c8b2);
 }
 for(const x of [-39.5,-29.3,-18.65,-8.0,-.0]){
   box(x,58.98,-3.42,.28,.12,3.34,0xd7d0c1,true);
   box(x,58.91,-.09,.46,.20,.13,0xf1ece1);
 }
 // 低矮石基线和台面边缘压顶。
 box(-20,58.86,-3.52,38.3,.16,.16,0xb5b0a6,true);
 box(-20,59.02,.02,38.28,.16,.10,0xe2ddd0,true);
 // 两端十五级下行踏步，宽度和坡向与 terrain/ground 一致。
 for(const [x0,x1] of [[-45,-40],[-1,3]]){
   const sx=(x0+x1)/2, sw=x1-x0-.14;
   for(let j=0;j<15;j++){
     const top=-j*.24, y=59-(j+.5)*(5/15);
     box(sx,y,-3.6,sw,5/15+.012,top+3.6,'tile');
     box(sx,y-(5/30)+.03,top-.015,sw+.025,.05,.03,0xb7b3a6);
   }
   for(const x of [x0+.07,x1-.07]){
     box(x,59.06,.04,.11,.11,1.05,0xb9c0bd,true);
     box(x,54.92,-3.58,.11,.11,1.05,0xb9c0bd,true);
   }
 }
 // 实景中的银色横杆栏杆与浅色球形柱头。
 {
   const xs=[]; for(let x=-39.2;x<=-1.8+1e-6;x+=38.4/15)xs.push(x);
   for(const x of xs)box(x,59.28,.09,.12,.12,1.0,0xaeb6b4,true);
   for(const z of [.52,1.02])box(-20.5,59.28,z,38.3,.08,.06,0x879291,true);
   for(let x=-38.9;x<-1.9;x+=.37)box(x,59.28,.16,.028,.028,.83,0x879291);
   const balls=new THREE.InstancedMesh(new THREE.SphereGeometry(.145,12,8),new THREE.MeshStandardMaterial({color:0xd6d0c0,roughness:.8}),xs.length);
   const o=new THREE.Object3D(); xs.forEach((x,i)=>{o.position.set(x,1.235,-59.28);o.updateMatrix();balls.setMatrixAt(i,o.matrix)});
   balls.castShadow=!LOW;balls.receiveShadow=!LOW;balls.name='德文广场主席台 · 石球栏杆';scene.add(balls);
   colliders.push({name:'德文广场主席台栏杆',x0:-39.6,x1:-1.4,y0:58.95,y1:59.6,b:0,h:1.25});
 }
 // 四根米黄砖方柱、红砖嵌条和开放门厅。
 const cols=[-25.65,-19.45,-13.25,-7.05];
 {
  const pc=document.createElement('canvas');pc.width=pc.height=256;const pcx=pc.getContext('2d');
  pcx.fillStyle='#c9c3b2';pcx.fillRect(0,0,256,256);pcx.fillStyle='#7e9b9a';pcx.fillRect(16,16,224,224);
  pcx.fillStyle='#d8c9a0';pcx.beginPath();pcx.arc(170,76,28,0,TAU);pcx.fill();
  pcx.fillStyle='#567d5a';pcx.beginPath();pcx.moveTo(16,240);pcx.lineTo(88,104);pcx.lineTo(150,176);pcx.lineTo(186,140);pcx.lineTo(240,240);pcx.closePath();pcx.fill();
  pcx.fillStyle='#315d69';pcx.beginPath();pcx.moveTo(16,160);pcx.lineTo(78,188);pcx.lineTo(140,160);pcx.lineTo(240,210);pcx.lineTo(240,240);pcx.lineTo(16,240);pcx.closePath();pcx.fill();
  const pm=new THREE.CanvasTexture(pc);pm.colorSpace=THREE.SRGBColorSpace;const pmat=new THREE.MeshBasicMaterial({map:pm});
  for(const x of cols){
   box(x,PY,0,1.95,1.72,.34,'pave',true); box(x,PY,.32,1.5,1.28,4.72,'sandbrick',true); box(x,PY,5.04,1.86,1.62,.26,white,true);
   box(x,PY-.655,.7,.46,.075,3.62,'brick'); box(x,PY-.70,2.07,.85,.07,.85,0x4b372d);
   const q=new THREE.Mesh(new THREE.PlaneGeometry(.65,.65),pmat);q.position.set(x,2.495,-(PY-.755));q.name='报告厅 · 柱面小画框';scene.add(q);
   for(const dx of [-.83,.83])box(x+dx,PY-.68,.35,.07,.075,4.7,0xe4dfcf);
  }
 }
 // 深檐口、白色檐底与实景题字。
 box(PX,68.85,5.3,25.9,4.02,.17,white); box(PX,68.85,5.48,26.0,4.05,.14,0x6a4e3d);
 box(PX,FASCIA,5.43,25.95,.32,1.14,0x584035); box(PX-12.98,68.85,5.43,.32,3.95,1.14,0x584035); box(PX+12.98,68.85,5.43,.32,3.95,1.14,0x584035); box(PX,68.75,6.57,26.2,4.16,.15,0x6d5040);
 for(const x of [-27.5,-22.8,-18.1,-13.4,-8.7])box(x,68.45,5.285,1.0,.22,.03,'light');
 {
  const c=document.createElement('canvas');c.width=2048;c.height=96;const g=c.getContext('2d');
  const grd=g.createLinearGradient(0,0,0,96);grd.addColorStop(0,'#5d4336');grd.addColorStop(.55,'#543b2f');grd.addColorStop(1,'#47332f');g.fillStyle=grd;g.fillRect(0,0,2048,96);
  for(let i=0;i<700;i++){g.fillStyle=i%2?'#ffffff09':'#0000000c';g.fillRect(rnd()*2048,rnd()*96,1+rnd()*6,1);}
  const txt='FIGHT FOR A POWERFUL AND PROSPEROUS COUNTRY';g.font='600 58px Georgia, "Times New Roman", serif';g.textBaseline='middle';g.fillStyle='#d3bc96';g.textAlign='center';g.fillText(txt,1024,52,1700);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(20.0,.9375),new THREE.MeshBasicMaterial({map}));mesh.position.set(PX-.8,5.99,-(FASCIA-.165));mesh.name='多功能报告厅 · 英文檐口题字';scene.add(mesh);
 }
 // 入口玻璃门厅，保留原 N1 首层窗的分格和三组开门。
 for(const [cx,w] of [[-22.45,4.4],[-16.35,4.65],[-10.15,4.65]]){
  box(cx,70.24,.24,w,.07,4.52,0x243b38);box(cx,70.205,.3,w,.02,4.4,'glass');
  for(const dx of [-w/2+.09,0,w/2-.09])box(cx+dx,70.16,.22,.09,.06,4.52,white);
  for(const z of [1.58,3.25])box(cx,70.16,z,w,.06,.1,0xe2ddce);
  box(cx,70.12,.25,.1,.08,2.0,0xb99f6e);box(cx,70.12,1.5,.13,.08,.13,0xe7d7a5);
 }
 sign(-27.25,69.35,2.86,0,-1,'多功能报告厅',2.6,.42);
}
for(let y of [19,28,37]){
 for(let x of [-48,1.5]){
 box(x,y,-3.19,.57,2,.09,wood,true)
 for(let s of [-1,1])box(x,y+s*.8,-3.6,.42,.15,.42,steel)
 }
}
for(let [x,y,end] of joins)for(let i=1;i<=6;i++){
 box(x+1,(y+end)/2,i*3.6-.19,2,end-y,.21,'tile')
 if(i<6)for(let a of [x,x+2])box(a,(y+end)/2,i*3.6,.06,end-y,1.05,'glass',true)
}
// Double-height central bay and the open upper galleries.
for(let j=2;j<6;j++){
 let z=j*3.6
 box(20,45,z-.46,2.1,9.6,.48,0xb3bbbf)
 for(let x of j===2?[21]:[19,21]){
 box(x,45,z,.065,9.6,1.04,'glass',true)
 box(x,45,z+1.04,.085,9.6,.065,steel)
 for(let k=0;k<=7;k++)box(x,40.2+k*9.6/7,z,.07,.048,1.06,0xc4cacc)
 }
}
box(20,45,21.2,2.27,9.7,.5,white)
for(let y of [40.18,49.82]){
 box(21.06,y,0,.55,.58,22.2,white,true)
 box(8.5,y,0,1.15,.55,22,'brick',true)
 for(let j=0;j<6;j++)box(14.6,y,j*3.6+3.1,12.6,.38,.42,white);for(let k=0;k<7;k++)box(15.2+k*.56,y+(y>45?-.19:.19),.15,.43,.04,4.61,0x65818a);for(let k=0;k<9;k++)box(16.89,y+(y>45?-.24:.24),.2+.54*k,4,.06,.057,white)
}
for(let y of [29.95,60.1]){
 box(21.04,y,0,.55,.58,22,white,true)
}
box(19.68,45,5.46,.38,9.39,1.13,0x190f16)
for(let y of [40.18,49.82])box(20.99,y,21.6,.7,.7,1,white)
// 动态 LED 点阵屏由 led.js 在 construct() 之后挂到同一位置、同一比例（9.045m × 0.94m，法线 +X）。

for(let y of [29.75,60.7]){
 box(34,y,22.56,26,.06,.07,steel)
 for(let x=21;x<=47;x+=.21)box(x,y,21.68,.036,.045,.87,white)
}
// Shide Road west portico
texture('umber','#784d40');texture('roofStone','#a7a499')
box(14.5,45,-.13,13.4,9.6,.18,'tile')
box(13.4,45,6.72,11.35,9.64,.49,'tile')
for(let s of [-1,1]){
 const y=45+s*4.71
 box(8.32,y,0,1.22,.78,21.7,'umber',true)
 box(14.4,y-s*.23,0,10.98,.25,6.75,'tile',true)
 for(let x of [11.14,17.25]){
 box(x,y-s*.38,.14,3.87,.06,4.88,0x534540)
 for(let j=0;j<=8;j++)box(x-1.91+j*.478,y-s*.45,.14,.048,.15,4.88,0xd4bfa0)
 for(let j=0;j<=10;j++)box(x,y-s*.45,.14+j*.483,3.88,.16,.054,0xe1ceb0)
 }
 for(let x of [10,14,18])box(x,45+s*3.28,6.63,.26,.26,.1,'light')
 for(let j=0;j<3;j++){
 let x=8.12,Y=45+s*(8.23+3.48*j)
 box(x,Y,0,.82,.52,7.2,'umber',true)
 box(x-.42,Y,1.44,.04,.45,.79,0xad362a)
 for(let a of [-1,1]){
 let col=[[0xc62c26,0xc62c26,0xc62c26],[0x233e81,white,0xb0262e],[0x378456,white,0xc4362b],[0x202235,0xc53b32,0xe5b837]][(j+(a>0?1:0)+(s>0?2:0))%4]
 let pt=(t,z)=>new THREE.Vector3(7.69-t,z,-Y-a*(.14+t*.47))
 let pole=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(pt(0,3.23),pt(1,4.06)),1,.023,6),new THREE.MeshStandardMaterial({color:0xbac1be}));scene.add(pole)
 for(let n=0;n<3;n++){
 let g=new THREE.BufferGeometry(),p=[]
 for(let i=0;i<=10;i++){let t=.2+i*.08;for(let k of [n,n+1]){let v=pt(t,3.23+t*.83-k*.26);v.z+=.08*Math.sin(t*8+k*.45);p.push(...v.toArray())}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));let ix=[];for(let i=0;i<20;i+=2)ix.push(i,i+1,i+2,i+1,i+3,i+2);g.setIndex(ix);g.computeVertexNormals();scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col[n],side:THREE.DoubleSide})))
 }
 }
 }
}
box(10.64,48.32,.035,1.4,2.13,.19,steel,true)
let rock=new THREE.Shape()
;[[-1,0],[-.99,1.54],[-.63,2.58],[-.31,2.86],[.26,2.71],[.88,1.19],[1,.55],[.73,0]].forEach(([x,y],i)=>i?rock.lineTo(x,y):rock.moveTo(x,y))
let stone=new THREE.Mesh(new THREE.ExtrudeGeometry(rock,{depth:.86,bevelSegments:2,bevelSize:.085,bevelThickness:.1}),new THREE.MeshStandardMaterial({color:0x635044,flatShading:true}))
stone.rotation.y=-Math.PI/2;stone.position.set(11.1,.25,-48.32);stone.castShadow=true;scene.add(stone)
colliders.push({x0:10,x1:11.3,y0:47.3,y1:49.4,b:0,h:3})
for(let [i,t] of [...'至高石'].entries()){
 sign(10.12,48.39,2.48-i*.72,-1,0,t,.59,.59)
 let c=labels[t].map.image.getContext('2d');c.clearRect(0,0,512,112);c.fillStyle='#edbc66';c.font='bold 103px KaiTi';c.save();c.scale(4,1);c.fillText(t,64,56);c.restore();labels[t].transparent=true
}
box(3.48,50.1,0,.18,.49,2.51,0x163435,true)

for(let k=0;k<5;k++)box(14.8+k*1.02,45,6.4,.18,9.3,.33,white)
for(let i=0;i<=56;i++)box(21,29.8+i*.545,21.68,.04,.04,.91,white)
box(21,45,22.57,.065,30.45,.07,steel)


addNorthCourt({worldBox:box,mats,LOW,scene,sign,labels,renderer,colliders,player:()=>({x:px,y:py}),toast,washDoors,washMirrors})

for(let j=0;j<10;j++)box(-5.4+j*.62,82,0,.21,.21,.45,0x9e998a,true)

// 西侧 N2 东立面（x≈3.0，y61.05..70.2）：“身边榜样”大幅照片墙 + 白门洞（21345 0–8s 右侧）
{
 const x=3.04, wy=65.35, wz=1.68, ww=4.9, wh=2.4
 const c=document.createElement('canvas');c.width=1024;c.height=640;const q=c.getContext('2d')
 q.fillStyle='#e9e4d6';q.fillRect(0,0,1024,640)
 q.fillStyle='#9f2633';q.fillRect(0,0,1024,108);q.fillStyle='#f6e3b1';q.fillRect(0,104,1024,5)
 q.textAlign='left';q.textBaseline='middle';q.fillStyle='#ffe9b7';q.font='bold 70px "Microsoft YaHei",sans-serif';q.fillText('身边榜样',26,55)
 q.textAlign='right';q.font='600 25px Georgia, serif';q.fillText('ROLE MODELS AROUND US',1002,58)
 const skins=['#efc7a2','#e8b48d','#f2d1ad','#d9a67f','#f0c8aa'], hairs=['#2a211c','#352721','#1d1c1c','#3c2a22']
 for(let r=0;r<4;r++)for(let col=0;col<8;col++){
  const cw=118,ch=118,x0=24+col*124,y0=126+r*124,k=r*8+col
  q.fillStyle=['#cddcde','#d9d3c0','#d6dce8','#e5d9cb'][k%4];q.fillRect(x0,y0,cw,ch)
  q.fillStyle='#ffffff';q.fillRect(x0+4,y0+4,cw-8,ch-8)
  q.fillStyle=['#9dbbcb','#b3c9d5','#c4d6cc','#d8c6ac'][(k+1)%4];q.fillRect(x0+8,y0+8,cw-16,ch-16)
  // 白衬衫、肩线、领带、头肩剪影（示意肖像，不写真实姓名）
  q.fillStyle='#f3f1e8';q.beginPath();q.moveTo(x0+20,y0+ch-8);q.quadraticCurveTo(x0+cw*.5,y0+78,x0+cw-20,y0+ch-8);q.closePath();q.fill()
  q.fillStyle=['#8d2d3a','#274b77','#325e49','#7c4d2c'][k%4];q.beginPath();q.moveTo(x0+cw*.5-8,y0+95);q.lineTo(x0+cw*.5+8,y0+95);q.lineTo(x0+cw*.5+12,y0+ch-10);q.lineTo(x0+cw*.5-12,y0+ch-10);q.closePath();q.fill()
  q.fillStyle=skins[k%skins.length];q.beginPath();q.ellipse(x0+cw*.5,y0+61,24,29,0,0,TAU);q.fill()
  q.fillStyle='#2d2420';q.beginPath();q.ellipse(x0+cw*.5,y0+38,27,21,0,Math.PI,TAU);q.fill()
  q.fillStyle=hairs[k%hairs.length];q.beginPath();q.ellipse(x0+cw*.5-6,y0+32,29,18,-.15,Math.PI,TAU);q.fill()
  q.fillStyle='#5a4636';q.beginPath();q.ellipse(x0+cw*.5-8,y0+61,2.3,2.8,0,0,TAU);q.ellipse(x0+cw*.5+8,y0+61,2.3,2.8,0,0,TAU);q.fill()
  q.strokeStyle='#a45b55';q.lineWidth=2;q.beginPath();q.arc(x0+cw*.5,y0+71,8,.18,Math.PI-.18);q.stroke()
  if(k%7===0){q.strokeStyle='#3f3d38';q.lineWidth=1.8;q.beginPath();q.arc(x0+cw*.5-8,y0+61,6.5,0,TAU);q.arc(x0+cw*.5+8,y0+61,6.5,0,TAU);q.moveTo(x0+cw*.5-1.5,y0+61);q.lineTo(x0+cw*.5+1.5,y0+61);q.stroke()}
  q.fillStyle='#f7f4ea';q.fillRect(x0+20,y0+ch-14,cw-40,8);q.fillStyle='#9a9b96';q.fillRect(x0+29,y0+ch-11,cw-58,3)
  q.fillStyle='#c9b98f';q.fillRect(x0+5,y0+ch-5,cw-10,3)
 }
 q.fillStyle='#9f2633';q.fillRect(0,627,1024,13)
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(ww,wh),new THREE.MeshBasicMaterial({map:tex}))
 panel.position.set(x,wz,-wy);panel.rotation.y=Math.PI/2;panel.name='身边榜样 · 学生肖像墙';scene.add(panel)
 {let board=panel.clone();board.position.set(3.19,1.66,-76.54);board.scale.set(.836,.94,1);scene.add(board);box(3.1,76.54,.45,.148,4.25,2.43,0x4a3328)}
 // 深色木边框
 box(x+.04,wy,wz-wh/2-.08,.09,ww+.25,.13,0x4a3328)
 box(x+.04,wy,wz+wh/2+.08,.09,ww+.25,.13,0x4a3328)
 for(const y of [wy-ww/2-.1,wy+ww/2+.1])box(x+.04,y,wz-.08,.09,.16,wh+.25,0x4a3328)
 // 白门洞 + 深色玻璃门（照片墙北侧）
 const dy=69.65
 for(const oy of [-1.05,1.05])box(x+.05,dy+oy,.02,.11,.14,2.78,white)
 box(x+.05,dy,2.67,.11,2.24,.13,white)
 box(x+.02,dy,.02,.075,1.84,2.62,0x1b3331)
 box(x+.07,dy,1.05,.045,.045,2.48,0xcaccc5)
 box(x+.075,dy-.4,1.05,.03,.035,.34,0xcfb475)
}
// 过桥后道路西侧（屏幕右侧）：灰色圆柱柱廊（21345 12–23s），外仍为草地/树/跑道。
{
 const colMat=new THREE.MeshStandardMaterial({color:0xaab0ad,roughness:.58,metalness:.08})
 for(const y of [46.7,50.9,55.1,59.3]){
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.31,.35,3.78,20),colMat)
  c.position.set(2.72,1.89,-y);c.castShadow=!LOW;c.receiveShadow=!LOW;c.name='回字楼侧廊 · 灰色圆柱';scene.add(c)
  box(2.72,y,0,.86,.86,.16,0xb9bdb8,true);box(2.72,y,3.76,.84,.84,.18,0xc5c8c0,true)
  colliders.push({name:'回字楼侧廊圆柱',x0:2.32,x1:3.12,y0:y-.38,y1:y+.38,b:0,h:3.95})
 }
 // 薄板雨廊：白色廊底 + 浅灰压顶 + 边梁；不挡跑道，只占 x0.65..3.7。
 box(2.15,52.95,3.82,3.02,15.5,.14,white)
 box(2.15,52.95,3.96,3.14,15.62,.24,0xb8b9b0)
 box(0.72,52.95,3.66,.17,15.55,.29,0xbfc2bb)
 box(2.15,45.26,3.66,3.1,.17,.29,0xbfc2bb)
 for(const y of [48.8,53,57.2])box(2.2,y,3.79,.99,.2,.035,'light')
}

// ——— b692：入校弯道 / 日新楼建筑组 ———
// 旧 GLB 的橙色四柱“入口砖廊及连梁”已在 removeOld 中剔除。
// 新塔楼：红砖塔身、上部白横条；塔底左侧教师风采墙，右侧灰格栅暗门厅；檐口一排彩旗。
{
 const tx=5.6,ty=-29.3,tw=5.0,td=5.2,th=16.2,sf=ty-td/2
 box(tx,ty,0,tw,td,th,'brick',true)
 for(let k=0;k<6;k++){
  const z=6.75+k*1.56
  box(tx,sf-.04,z,tw+.04,.09,.72,white)
  box(tx+tw/2+.04,ty,z,.09,td+.04,.72,white)
  box(tx-tw/2-.04,ty,z,.09,td+.04,.72,white)
 }
 box(tx,ty,th,5.42,5.62,.32,white)
 box(tx,ty,th+.32,5.2,5.4,.16,0x2f312e)
 // 塔底右侧：灰白格栅暗门厅
 box(7.1,sf-.02,.03,1.35,.12,3.15,0x1b2b28)
 for(let x=6.5;x<7.77;x+=.155)box(x,sf-.1,.1,.035,.08,3.02,0x8d938a)
 for(const z of [.35,1.65,2.95])box(7.1,sf-.1,z,1.42,.09,.09,0xa1a79d)
 box(7.1,sf-.1,1.04,1.35,.07,.045,0xc7c9bb)
 box(6.19,sf-.09,.05,.24,.2,3.25,0xc3bdad)
 // 塔底左侧：教师风采 / 公示墙（Canvas，灰白底 + 红标题 + 小肖像格）
 {
  const c=document.createElement('canvas');c.width=1024;c.height=512;const q=c.getContext('2d')
  q.fillStyle='#e4e2d8';q.fillRect(0,0,1024,512)
  q.fillStyle='#a52831';q.fillRect(0,0,1024,76);q.fillStyle='#f9e6b4';q.fillRect(0,72,1024,4)
  q.fillStyle='#fff1c9';q.font='bold 46px "Microsoft YaHei",sans-serif';q.textAlign='left';q.textBaseline='middle';q.fillText('教师风采',22,38)
  q.textAlign='right';q.font='600 21px Georgia';q.fillText('FACULTY · QUANWAI',1002,42)
  for(let r=0;r<6;r++)for(let col=0;col<14;col++){
   const x=14+col*72,y=92+r*68,k=r*14+col
   q.fillStyle=k%5===0?'#c9d5d6':'#eceae0';q.fillRect(x,y,64,58)
   q.strokeStyle='#b9b9ad';q.lineWidth=1;q.strokeRect(x+.5,y+.5,63,57)
   q.fillStyle=['#8ca5a9','#b2a58a','#a8b9b0','#c4b3a0'][k%4];q.fillRect(x+17,y+5,30,30)
   q.fillStyle='#d1b69b';q.beginPath();q.arc(x+32,y+20,8,0,TAU);q.fill()
   q.fillStyle='#f5f2e8';q.fillRect(x+23,y+28,18,11)
   for(let j=0;j<2;j++){q.fillStyle='#8d9089';q.fillRect(x+8,y+39+j*7,48-j*11,3)}
  }
  q.fillStyle='#a52831';q.fillRect(0,0,1024,3);q.fillRect(0,509,1024,3)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.78,1.75),new THREE.MeshBasicMaterial({map:tex}))
  panel.position.set(4.48,2.82,-(sf-.1));panel.name='入口 · 教师风采公示墙';scene.add(panel)
  box(4.48,sf-.06,1.86,2.91,.1,.1,0x4a352a)
  box(4.48,sf-.06,3.78,2.91,.1,.1,0x4a352a)
 }
 // 塔南檐口彩旗
 box(tx,sf-.55,5.06,tw+.25,.06,.06,steel)
 for(let i=0;i<7;i++){
  const x=3.42+i*.72,cols=[[0xcc312c,0xf0d36a,0x2f6b4f],[0x2f559a,0xf5f0dc,0xc1332e],[0xbd302b,0xbd302b,0xf2d16a],[0x2e6d4e,0xf5f0dc,0xc1332e],[0xd2a72c,0x2c4c7e,0xf5f0dc]][i%5]
  box(x,sf-.64,4.25,.16,.035,.78,cols[0]);box(x,sf-.65,4.03,.16,.04,.22,cols[1]);box(x,sf-.65,3.88,.16,.04,.15,cols[2])
 }
 // 红底告示牌
 box(6.32,sf-.11,2.3,.27,.07,.61,0xa62d2c)
 box(6.32,sf-.13,2.36,.19,.04,.38,0xf5e8ca)
}
// 右侧“日新楼”入口附楼：红砖 + 深棕挑檐 + 竖招 + 圆形校徽；上连白色混凝土门框。
{
 const ax=10.35, ay=-30.45, ww=4.5, dd=4.9
 box(ax,ay,0,ww,dd,5.35,'brick',true)
 box(ax,ay-dd/2-.06,3.45,ww+.22,.18,.78,0x5d4135)
 box(ax,ay-.5,4.28,ww+.4,2.4,.32,0x674a38)
 box(ax+.2,ay-dd/2-.1,.05,2.15,.12,2.9,0x1b2b28)
 for(let x=8.05;x<10.1;x+=.36)box(x,ay-dd/2-.16,.1,.05,.08,2.72,0x68766f)
 // “日新楼”竖招（棕底米字，逐字竖排）
 {
  const c=document.createElement('canvas');c.width=256;c.height=1024;const q=c.getContext('2d')
  q.fillStyle='#4c352b';q.fillRect(0,0,256,1024);q.strokeStyle='#c7aa7a';q.lineWidth=7;q.strokeRect(10,10,236,1004)
  q.fillStyle='#e8cb94';q.textAlign='center';q.textBaseline='middle';q.font='bold 139px KaiTi,"STKaiti",serif'
  ;['日','新','楼'].forEach((ch,i)=>q.fillText(ch,128,190+i*250))
  q.font='600 28px Georgia';q.fillText('R I  X I N',128,937);q.font='600 24px Georgia';q.fillText('L O U',128,977)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
  const signPanel=new THREE.Mesh(new THREE.PlaneGeometry(1.02,4.08),new THREE.MeshBasicMaterial({map:tex}))
  signPanel.position.set(8.72,7.45,-(ay-dd/2-.16));signPanel.name='日新楼 · 竖招';scene.add(signPanel)
  box(8.72,ay-dd/2-.07,5.35,1.16,.15,4.24,0x33251f)
 }
 // 圆形校徽
 {
  const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d')
  q.clearRect(0,0,256,256);q.fillStyle='#e1d3ac';q.beginPath();q.arc(128,128,117,0,TAU);q.fill()
  q.strokeStyle='#6c5432';q.lineWidth=10;q.beginPath();q.arc(128,128,104,0,TAU);q.stroke()
  q.fillStyle='#4f4d39';q.beginPath();q.moveTo(128,56);q.quadraticCurveTo(188,138,171,182);q.quadraticCurveTo(128,205,85,182);q.quadraticCurveTo(68,138,128,56);q.fill()
  q.fillStyle='#d3c291';q.font='bold 31px KaiTi';q.textAlign='center';q.fillText('学府',128,151)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),new THREE.MeshBasicMaterial({map:tex,transparent:true}))
  m.position.set(11.2,4.35,-(ay-dd/2-.1));m.name='日新楼 · 圆形校徽';scene.add(m)
 }
 // 白色清水混凝土门框（竖向柱 + 横梁），跨接塔楼与日新楼并延伸到 S1 前。
 box(16.0,-34.85,10.25,14.6,.7,.95,white)
 box(22.9,-34.85,0,.72,.86,11.2,white,true)
 box(22.9,-34.85,10.0,.98,1.08,.3,0xd6d4c8)
 box(8.7,-34.85,10.25,.5,.7,.95,white)
 box(16.0,-34.85,9.37,14.6,.42,.2,0xb8b7ab)
 for(const x of [8.6,12.1])box(x,ay-dd/2-.32,.06,.55,.55,3.42,'brick',true)
}
// West practice court
box(-69,31,-3.61,7.42,18,.049,0x377e6c)
box(-69,37,-3.56,4.32,5.6,.015,0xb6654a)
for(let x of [-72.45,-65.55])box(x,31,-3.55,.055,17,.018,white)
for(let y of [22.5,31,39.5])box(-69,y,-3.55,7,.055,.018,white)
box(-69,40.6,-3.6,.18,.18,3.45,steel,true);box(-69,40,-.27,.11,1.4,.14,steel)
box(-69,39.34,-.69,1.83,.08,1.05,white)
let hoop=new THREE.Mesh(new THREE.TorusGeometry(.23,.026,8,30),new THREE.MeshStandardMaterial({color:0xb43f24}));hoop.rotation.x=Math.PI/2;hoop.position.set(-69,-.54,-39.06);scene.add(hoop)

// Arcaded entrances beneath the two original landmark upper storeys.
for(let [x,y,r,z,N] of [[-36.7,65.35,7.65,0,8],[-56.9,19.55,3.23,-3.6,4]]){
 let floor=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.26,N,1,false,Math.PI/N),new THREE.MeshStandardMaterial({color:0xded5bf}))
 floor.position.set(x,z-.095,-y);floor.receiveShadow=true;scene.add(floor)
 for(let i=0;i<N;i++){
 let a=(i+.5)*TAU/N,X=x+Math.sin(a)*r,Y=y+Math.cos(a)*r
 box(X,Y,z-.28,.62,.62,3.89,'brick',true)
 box(X,Y,z,.77,.77,.34,steel);box(X,Y,z+3.14,.8,.8,.31,white)
 }
 box(x,y,z+.83,r*.88,.77,.12,wood,true)
 for(let s of [-1,1])box(x+s*r*.32,y,z,.16,.64,.84,steel,true)
 sign(x,y-r*.91,z+2.93,0,-1,N==8?'八 角 楼':'钟 楼',2.35)
 box(x,y-r*.91+.1,z+2.68,2.42,.15,.92,chalk)
}
// The existing GLB contains all steps and the white columns of the rostrum.
box(105.85,-52.57,0,.34,23.4,9.72,'brick',true)

colliders.push({name:'德文广场 · 升旗台',x0:-28.1,x1:-19.35,y0:7.25,y1:10.4,b:-3.6,h:-2.78});
// ——— 后操场：2m 抬高后的灰色竖格栅场馆 / 红看台 / 灯架（6524、72a4c）———
{
 const yawR=Math.atan2(REAR.c,REAR.s)
 const R=(u,v,z,lu,lv,h,c,solid=false)=>{const [x,y]=rearPoint(u,v);box(x,y,z,lv,lu,h,c,solid,0,yawR)}
 // 舞台前缘挡墙：留出两个上人坡道（v 1.95..4.04 / -12.53..-10.44）。
 for(const [a,b] of [[-16.39,-12.53],[-10.44,1.95],[4.04,7.91]])R(22.83,(a+b)/2,2.0,.2,b-a,1.5,0x98443b)
 for(const [a,b] of [[-16.39,-12.53],[-10.44,1.95],[4.04,7.91]])R(22.8,(a+b)/2,3.44,.27,b-a+.02,.09,0xd6cfbb)
 // 抬高舞台的红铺垫与两侧红色看台条凳
 R(25.9,-4.24,3.46,6.12,23.7,.065,0xa3473e)
 for(const [v,w] of [[-14.4,3.2],[6.0,3.4]]){R(23.5,v,3.5,1.0,w,.42,0xb14a3f);R(24.15,v,3.5,.62,w,.3,0xc1594c)}
 // 灰色场馆：深灰背墙 + 竖向灰/白格栅 + 深色门洞 + 檐口
 R(26.45,-4.24,3.5,.36,23.8,7.5,0x5c6565)
 R(25.98,-4.24,3.5,.34,24.15,.62,0x89918d)
 R(26.0,-4.24,10.35,.62,24.4,.5,0x6c7574)
 R(26.65,-4.24,10.85,1.7,24.7,.28,0x8e9592)
 for(let i=0;i<50;i++){
  const v=-15.86+i*.48
  if(v>-6.0&&v<-1.5)continue
  R(25.95,v,4.7,.24,.125,5.65,i%2?0xaeb4ae:0x8f9794)
 }
 R(26.1,-3.75,3.55,.22,4.45,4.7,0x192627)
 R(25.88,-3.75,5.7,.1,4.5,.1,0xb5bbb3)
 // 红底白字标语“立德树人 · 以文化人”
 {
  const c=document.createElement('canvas');c.width=1024;c.height=160;const q=c.getContext('2d')
  q.fillStyle='#a3262d';q.fillRect(0,0,1024,160);q.fillStyle='#f6e5b6';q.fillRect(0,0,1024,5);q.fillRect(0,155,1024,5)
  q.fillStyle='#ffedc3';q.font='bold 84px "Microsoft YaHei",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('立德树人 · 以文化人',512,82)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
  const m=new THREE.Mesh(new THREE.PlaneGeometry(4.35,.82),new THREE.MeshBasicMaterial({map:tex}))
  const [x,y]=rearPoint(25.7,5.55);m.position.set(x,4.95,-y);m.rotation.y=yawR+Math.PI;m.name='后操场 · 红底标语';scene.add(m)
 }
 // 后场四角灯架（原 GLB 灯架随旧主席台移除）
 for(const [u,v] of [[-24,-31],[25,-31],[-24,29],[25,29]]){
  const [x,y]=rearPoint(u,v)
  box(x,y,2,.24,.24,11.3,steel,true)
  for(let i=0;i<12;i++){const a=i*TAU/12;box(x+1.05*Math.cos(a),y+1.05*Math.sin(a),13.05,.31,.26,.35,steel);box(x+1.05*Math.cos(a),y+1.05*Math.sin(a),13.2,.26,.2,.13,white)}
  box(x,y,12.9,2.3,.38,.12,steel)
 }
 // 后操场 2m 抬高后的实体挡土墙：封住抬高台面四周（含东侧连接口），不再让红色场地面悬空/露底。
 // 墙顶/压顶与球场面 2.132m 齐平；西北楼梯处留 5m 开口，与梯侧砖墙对接。
const RW_TOP=2.079, RW_TH=.36, RW_CAP=.14, RW_W=REAR.west, RW_E=REAR.east, RW_S=REAR.south, RW_N=REAR.north;
const FILL_TOP=2.077;
 {
  const wt=new THREE.Object3D();wt.name='后操场 · 高差挡土墙';wt.userData={perimeter:true,top:RW_TOP};scene.add(wt)
  const rwU=(u0,u1,vC)=>{const c=(u0+u1)/2,L=u1-u0;R(c,vC,0,L,RW_TH,RW_TOP-RW_CAP,'brick');R(c,vC,RW_TOP-RW_CAP,L+.08,RW_TH+.16,RW_CAP,0xe8e2d3);R(c,vC,0,L+.06,RW_TH+.07,.36,0x9e9a8e)}
  const rwV=(uC,v0,v1)=>{const c=(v0+v1)/2,L=v1-v0;R(uC,c,0,RW_TH,L,RW_TOP-RW_CAP,'brick');R(uC,c,RW_TOP-RW_CAP,RW_TH+.16,L+.08,RW_CAP,0xe8e2d3);R(uC,c,0,RW_TH+.07,L+.06,.36,0x9e9a8e)}
  const stairV0=30.5-2.62, stairV1=30.5+2.62;
  rwU(RW_W,RW_E,RW_N+.18); rwU(RW_W,RW_E,RW_S-.18);
  rwV(RW_W-.18,RW_S,stairV0); rwV(RW_W-.18,stairV1,RW_N);
  rwV(RW_E+.18,RW_S,-16.39); rwV(RW_E+.18,7.91,RW_N);
  // 东侧窄连接口（u 29.1..29.8, v -16.39..7.91）同样做实体挡墙。
  rwU(RW_E,29.99,-16.39-.18); rwU(RW_E,29.99,7.91+.18); rwV(29.99,-16.39,7.91);
  // 台面填实层：把挡土墙内缘到红色环场跑道(2.079m)之间原本露天/露土的 ~1.5m 环带与内部空腔全部盖成实心，
  // 用红跑道同色纹理 'trackfill' 与跑道融为一体；顶面 2.077m 仅低于跑道 2mm，避免 z-fighting 也看不到接缝。
  R((RW_W+RW_E)/2,(RW_S+RW_N)/2,0,RW_E-RW_W,RW_N-RW_S,FILL_TOP,'trackfill');
  R((RW_E+29.99)/2,-4.24,0,29.99-RW_E,24.3,FILL_TOP,'trackfill');
  {const ft=new THREE.Object3D();ft.name='后操场 · 台面填实层';ft.userData={top:FILL_TOP,fills:true};scene.add(ft)}
 }
 // 上后操场的实体楼梯：与 rearHeight 的西北坡道（u -32.38..-28.3,v=30.5±2.5）严格对齐。
 // 10 级 × 0.2079m 高、0.408m 深、5m 宽；最上级与 2.079m 环形跑道面齐平，两侧砖砌矮墙 + 钢柱。
 {
  {const t=new THREE.Object3D();t.name='后操场 · 上台阶楼梯';t.userData={steps:10,width:5,rise:2,landing:2.079};scene.add(t)}
  const H=2.079
  for(let i=0;i<10;i++){
   const uc=-32.38+(i+.5)*.408, top=H*(i+1)/10
   R(uc,30.5,0,.408,5.0,top,i%2?0xc9c3b3:0xd4cebc)
   R(uc-.163,30.5,top-.018,.052,5.02,.034,0xe8e2d3)
  }
  for(const side of [-1,1]){
   const vv=30.5+side*2.62
   for(let i=0;i<10;i++){
    const uc=-32.38+(i+.5)*.408, top=H*(i+1)/10
    R(uc,vv,0,.408,.24,top+.42,0x98594b)
    if(i%2===0){const [px,py]=rearPoint(uc,vv);box(px,py,top+.35,.06,.06,.85,steel)}
   }
   for(const [u,stepIndex] of [[-32.05,1],[-30.6,4],[-29.15,8],[-28.45,10]]){
    const [px,py]=rearPoint(u,vv);box(px,py,H*stepIndex/10+.2,.07,.07,.92,steel)
   }
  }
 }
}
// ——— 后操场南侧：真实题词石墙（发展体育运动 增强人民体质 毛泽东）+ 球场边界围栏 ———
// 对照用户给的实景照片：深红磨光石面、浅色石框/石柱、石压顶，右侧/两侧深色铁艺围栏；
// 替换原先悬空的旧“品学力行”金字（旧舞台已移除）。无碰撞，位于后操场南边界内的跑道上。
{
 const yawR=Math.atan2(REAR.c,REAR.s)
 const R=(u,v,z,lu,lv,h,c,solid=false)=>{const [x,y]=rearPoint(u,v);box(x,y,z,lv,lu,h,c,solid,0,yawR)}
 const WV=-36.66, WB=2.079
 // 石墙主体：深红石面 + 花岗岩/浅石框、柱、压顶
 R(0,WV,WB,11.75,.44,2.66,0x5a2729)
 R(0,WV-.02,WB,12.35,.64,.35,0xb3a993)
 R(0,WV-.02,WB+2.40,12.35,.68,.29,0xc4bba5)
 R(0,WV-.02,WB+2.69,12.62,.84,.16,0xd7d0be)
 R(-6.02,WV-.02,WB,.46,.70,2.68,0xb8ae98); R(6.02,WV-.02,WB,.46,.70,2.68,0xb8ae98)
 R(-6.02,WV-.02,WB+2.68,.56,.80,.10,0xdad4c4); R(6.02,WV-.02,WB+2.68,.56,.80,.10,0xdad4c4)
 // 题词面：Canvas 1536×300（深红磨光石 + 金色毛体 + 石框），与实景照片同文。
 const cv=document.createElement('canvas');cv.width=1536;cv.height=300;const g=cv.getContext('2d')
 g.fillStyle='#b8ad96';g.fillRect(0,0,1536,300)
 for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(255,250,235,.16)':'rgba(70,58,42,.16)';g.fillRect(Math.random()*1536,Math.random()*300,1+Math.random()*2,1+Math.random()*2)}
 g.strokeStyle='rgba(55,45,32,.42)';g.lineWidth=2
 for(let x=0;x<1536;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,38);g.moveTo(x,262);g.lineTo(x,300);g.stroke()}
 for(let x=64;x<1536;x+=148){g.beginPath();g.moveTo(x,38);g.lineTo(x,262);g.stroke()}
 g.strokeRect(1,1,1534,298); g.strokeRect(38,38,1460,224)
 const gr=g.createLinearGradient(0,48,0,252);gr.addColorStop(0,'#5c2327');gr.addColorStop(.5,'#4d1c21');gr.addColorStop(1,'#60292b')
 g.fillStyle=gr;g.fillRect(62,48,1412,204)
 g.strokeStyle='rgba(20,7,9,.32)';g.lineWidth=1.6
 for(let x=62;x<=1474;x+=168){g.beginPath();g.moveTo(x,48);g.lineTo(x,252);g.stroke()}
 for(let y of [116,185]){g.beginPath();g.moveTo(62,y);g.lineTo(1474,y);g.stroke()}
 g.fillStyle='rgba(255,210,175,.045)';g.fillRect(62,48,1412,26)
 function brush(text,cx,cy,size,step){
  g.save();g.font='bold '+size+'px KaiTi, STKaiti, STXingkai, "Microsoft YaHei", serif';g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<text.length;i++){
   g.save();g.translate(cx+(i-(text.length-1)/2)*step,cy+Math.sin(i*1.9)*size*.035);g.rotate((i%2?1:-1)*.026)
   g.fillStyle='#e7c77d';g.shadowColor='rgba(15,5,5,.65)';g.shadowBlur=5;g.shadowOffsetY=4;g.fillText(text[i],0,0);g.restore()
  }
  g.restore()
 }
 brush('发展体育运动',652,106,92,126);brush('增强人民体质',606,204,92,126);brush('毛泽东',1322,230,52,64)
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
 const [fx,fy]=rearPoint(0,WV+.225)
 const mm=new THREE.Mesh(new THREE.PlaneGeometry(10.9,2.04),new THREE.MeshBasicMaterial({map:tex}))
 mm.position.set(fx,WB+.355+1.02,-fy);mm.rotation.y=yawR+Math.PI/2;mm.name='后操场 · 毛主席题词墙'
 mm.userData.inscription='发展体育运动 增强人民体质 毛泽东';scene.add(mm)
 // ——— 球场边界围栏：深色铁艺立柱 + 上下横杆 + 密排竖杆，坐在挡土墙压顶上；楼梯口/东侧通道/题词墙处留口 ———
 const steelF=0x354d49, capW=0xd8d2c4, gapHalf=6.72
 let posts=0,pickets=0
 function postAt(u,v){R(u,v,WB,.075,.075,1.05,steelF);R(u,v,WB+1.05,.11,.11,.045,capW);R(u,v,WB+1.03,.055,.055,.11,steelF);posts++}
 function railU(a,b,v){
  if(b-a<.5)return
  const n=Math.max(1,Math.round((b-a)/2.7));for(let i=0;i<=n;i++)postAt(a+(b-a)*i/n,v)
  for(let z of [.52,.93])R((a+b)/2,v,WB+z,b-a,.052,.055,0x4b6660)
  for(let u=a+.13;u<b-.08;u+=.23){R(u,v,WB+.17,.027,.027,.73,steelF);pickets++}
 }
 function railV(u,a,b){
  if(b-a<.5)return
  const n=Math.max(1,Math.round((b-a)/2.7));for(let i=0;i<=n;i++)postAt(u,a+(b-a)*i/n)
  for(let z of [.52,.93])R(u,(a+b)/2,WB+z,.052,b-a,.055,0x4b6660)
  for(let v=a+.13;v<b-.08;v+=.23){R(u,v,WB+.17,.027,.027,.73,steelF);pickets++}
 }
 railU(REAR.west,REAR.east,REAR.north+.18)
 railU(REAR.west,-gapHalf,REAR.south-.18);railU(gapHalf,REAR.east,REAR.south-.18)
 railV(REAR.west-.18,REAR.south,30.5-2.62);railV(REAR.west-.18,30.5+2.62,REAR.north)
 railV(REAR.east+.18,REAR.south,-16.39);railV(REAR.east+.18,7.91,REAR.north)
 const fm=new THREE.Object3D();fm.name='后操场 · 边界围栏';fm.userData={posts,pickets,height:1.05,steel:true};scene.add(fm)
}
// ——— 回字楼内院（051b2）：E1 南立面深红褐竖肋 + 米白条 + 顶部白女儿墙/细栏杆 ———
{
 {const tag=new THREE.Object3D();tag.name='回字楼内院 · 红褐竖肋立面';scene.add(tag)}
 for(let x=9.42;x<57.9;x+=1.86){
  box(x,60.62,.35,.66,.34,21.2,'brick')
  box(x,60.44,4.05,.76,.12,.22,0xa0735b)
 }
 // 层间浅色横带（沿原楼层板下沿）
 for(let k=0;k<6;k++)box(33.3,60.6,.44+k*3.6,49.3,.36,.17,0xe7dfcd)
 // 白色女儿墙 + 细金属栏杆
 box(33.3,60.55,21.6,50.1,.4,.55,0xe9e3d3)
 for(let x=8.6;x<58.1;x+=1.55)box(x,60.45,22.28,.045,.045,.6,0x879396)
 for(const z of [22.28,22.57])box(33.3,60.45,z,49.8,.055,.055,0x879396)
}
if (typeof window !== 'undefined' && window.__XMAS_MODE__ === true) addChristmasDecor({THREE,scene,box,mats,rearPoint});
addCampusDetails({THREE,scene,box,sign,labels,mats,white,steel,LOW});
addGarden({THREE,scene,box,white,steel,LOW,mats});buildDistrict(THREE,scene,LOW,colliders);
indexWalls();
 let cube=new THREE.BoxGeometry()
for(let [key,list] of batch){let k=key.split("|")[0];
 let m=mats[k]||(mats[k]=new THREE.MeshStandardMaterial({roughness:.68}))
 let mesh=new THREE.InstancedMesh(cube,m,list.length),o=new THREE.Object3D()
 list.forEach(([x,y,z,w,d,h,c,r,turn],i)=>{o.position.set(x,z+h/2,-y);o.scale.set(w,h,d);o.rotation.set(0,turn,r,"YXZ");o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(k=='color')mesh.setColorAt(i,new THREE.Color(c))})
 const detail=key.endsWith('|near');if(detail){mesh.computeBoundingSphere();nearDetail.push([mesh,(LOW?21:34)+mesh.boundingSphere.radius])}
 mesh.castShadow=!LOW&&k!='glass'&&!detail;mesh.receiveShadow=!LOW;scene.add(mesh)
}
}


let freeWalk=false
function toggleWalk(){
 if(freeWalk && collidesAt(px,py)){
   let found=false
   for(let i=1;i<=40&&!found;i++)for(let j=0;j<32;j++){
    const x=px+.1*i*Math.cos(j*TAU/32),y=py+.1*i*Math.sin(j*TAU/32)
    if(!collidesAt(x,y)){px=x;py=y;feet=surface(x,y,feet);found=true;break}
   }
   if(!found)resetPlayer()
 }
 freeWalk=!freeWalk
 document.getElementById('walkMode').textContent=freeWalk?'恢复碰撞 (F)':'自由穿行 (F)'
 toast(freeWalk?'自由穿行已开启 · F 恢复碰撞':'已恢复正常行走')
}
function insideCampus(x,y){
 return x>=BOUND.x0&&x<=BOUND.x1&&y>=BOUND.y0&&y<=BOUND.y1
}
function collidesAt(x,y){
 if(!insideCampus(x,y))return true
 const floor=surface(x,y,feet)
 if(Math.abs(floor-feet)>.31)return true


 
 const nearby=spatial.get(Math.floor(x/5)*100+Math.floor(y/5))
 if(!nearby)return false
 for(const c of nearby){
   if(c.h!=null&&(floor+.16>=c.h||floor+1.74<=c.b))continue
   const dx=Math.max(c.x0-x,0,x-c.x1),dy=Math.max(c.y0-y,0,y-c.y1)
   if(dx*dx+dy*dy<PLAYER_R*PLAYER_R)return true
 }
 return false
}
function stepTo(x,y){
 if(freeWalk?!insideCampus(x,y):collidesAt(x,y))return false
 px=x;py=y;feet=surface(px,py,feet);return true
}
function movePlayer(dx,dy){
 const dist=Math.hypot(dx,dy)
 if(dist<1e-6)return
 const n=Math.ceil(dist/.075),ax=dx/n,ay=dy/n
 for(let i=0;i<n;i++){
   if(stepTo(px+ax,py+ay))continue
   if(ax&&stepTo(px+ax,py))continue
   if(ay&&stepTo(px,py+ay))continue
   // Slide around rounded jambs, never through a wall.
   for(let theta of [.48,-.48,.94,-.94]){
     let a=Math.cos(theta),b=Math.sin(theta)
     if(stepTo(px+(ax*a-ay*b)*a,py+(ax*b+ay*a)*a))break
   }
 }
}

function updatePlayer(dt, now) {
  if (!state.started || state.paused || state.mapOpen || state.helpOpen) { speedNow *= Math.max(0, 1 - dt * 10); return; }
  let fwd = 0, str = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) str += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) str -= 1;
  if (touch.active && Math.hypot(touch.x, touch.y) > 0.08) { fwd += -touch.y; str += touch.x; }
  const mag = Math.hypot(fwd, str); if (mag > 1) { fwd /= mag; str /= mag; }
  const moving = Math.hypot(fwd, str) > 0.06;
  const wantsSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.sprint) && moving && stamina > 0.015;
  state.sprinting = wantsSprint;
  if (wantsSprint) stamina = Math.max(0, stamina - dt * .105); else stamina = Math.min(1, stamina + dt * .17);
  const speed = wantsSprint ? 4.6 : 1.75;
  const sinH = Math.sin(heading), cosH = Math.cos(heading);
  const dx = (fwd * sinH + str * cosH) * speed * dt, dy = (fwd * cosH - str * sinH) * speed * dt;
  const ox = px, oy = py;
  if (moving) movePlayer(dx, dy);
  const moved = Math.hypot(px - ox, py - oy);
  speedNow = lerp(speedNow, moving ? speed : 0, clamp(dt * 9, 0, 1));
  // jump / gravity
  if (!grounded) { vy -= 12.5 * dt; jumpY += vy * dt; if (jumpY <= 0) { jumpY = 0; vy = 0; grounded = true; } }
  // head bob + footsteps
  if (moved > 0.0005 && grounded) {
    bobT += dt * (wantsSprint ? 13.2 : 8.6) + moved * 1.4;
    bobAmp = lerp(bobAmp, wantsSprint ? 1.4 : 0.85, clamp(dt * 8, 0, 1));
    stepAcc += moved;
    if (stepAcc > (wantsSprint ? 1.72 : 1.48)) { stepAcc = 0; sfxStep(wantsSprint); }
  } else { bobAmp = lerp(bobAmp, 0, clamp(dt * 6, 0, 1)); stepAcc = 0; }
  // run-lap progress, measured along the nearest track tangent
  let bi = -1, best = 1e9;
  for (let i = 0; i < TRACK_N; i++) {
    const s = TRACK_S[i], d = (px - s[0]) ** 2 + (py - s[1]) ** 2; if (d < best) { best = d; bi = i; }
  }
  const distToTrack = Math.sqrt(best);
  trackState.on = distToTrack < TRACK_HALF + 0.95;
  if (!trackState.done && trackState.on && moved > 0.001) {
    const a = TRACK_S[(bi - 1 + TRACK_N) % TRACK_N], b = TRACK_S[(bi + 1) % TRACK_N];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const proj = (px - ox) * tx + (py - oy) * ty;
    if (Math.abs(proj) > 0.00015) {
      if (!trackState.dir || trackState.progress===0) trackState.dir = Math.sign(proj);
      const inc = proj / TRACK_LEN * trackState.dir;
      trackState.progress = clamp(trackState.progress + inc, 0, 1);
      if (trackState.progress >= 0.997 && !trackState.done) {
        trackState.done = true; trackState.progress = 1; updateTrackHud(); persistProgress(); sfxLap();
        showBanner('挑战完成 · 环校一圈', '474 米，把学府跑成一圈', '绿白相间的环校跑道已完整走过', true, 5200, 3);
        setTimeout(() => { if (state.started) toast('环校一圈完成！继续自由探索校园吧'); }, 3000);
      }
    }
  }
  updateTrackHud();
}

function pickStamp(g) {
  const s = g.userData.stamp; if (stampsGot.has(s.id)) return;
  stampsGot.add(s.id); g.visible = false; persistProgress(); updateHudCounts(); sfxChime();
  showBanner('获得校园印记 · ' + String(stampsGot.size).padStart(2, '0') + ' / ' + D.stamps.length + '　' + s.tag, '「' + s.title + '」', s.desc, true, 3600, 2);
  if (stampsGot.size === D.stamps.length) setTimeout(() => { showBanner('印记收集完成', '十枚印记，十段学府时光', '整个校园的回忆都被你带走了', true, 4200, 3); sfxLap(); }, 4200);
  updateStamps();
}
function updateStamps() {
  for (const g of stamps) if (stampsGot.has(g.userData.stamp.id)) g.visible = false;
  els.stampCount.textContent = stampsGot.size + '/' + D.stamps.length;
}
function updateNearestStamp() {
  let best = null, bd = 2.45;
  if (state.started && !state.paused && !state.mapOpen && !state.helpOpen && (!zombies || zombies.isRoamMode())) {
    for (const g of stamps) { if (!g.visible) continue; const s = g.userData.stamp; const d = Math.hypot(px - s.x, py - s.y); if (d < bd) { bd = d; best = g; } }
  }
  nearestStamp = best;
  syncPrompt();
}
function syncPrompt() {
  // 两套界面完全分离：战斗只显示武器/弹药互动；安全漫游才显示印记与球类互动。
  const roam = !zombies || zombies.isRoamMode();
  let stampDist = Infinity;
  if (roam && nearestStamp) { const s = nearestStamp.userData.stamp; stampDist = Math.hypot(px - s.x, py - s.y); }
  const ball = (roam && state.started && !state.paused && !state.mapOpen && !state.helpOpen && sports) ? sports.pickupInfo() : null;
  const zpick = (!roam && state.started && !state.paused && !state.mapOpen && !state.helpOpen && zombies) ? zombies.pickupInfo() : null;
  let pick = null;
  if (ball) pick = { kind: 'sport', dist: ball.dist, text: ball.text, sub: ball.sub };
  if (zpick && (!pick || zpick.dist < pick.dist)) pick = { kind: 'zombie', dist: zpick.dist, text: zpick.text, sub: zpick.sub };
  const usePick = pick && !(roam && nearestStamp && stampDist <= pick.dist + .08);
  let show = false;
  if (usePick) { els.promptText.textContent = pick.text; els.promptSub.textContent = pick.sub; show = true; }
  else if (roam && nearestStamp) { els.promptText.textContent = '拾取校园印记 · ' + nearestStamp.userData.stamp.title; els.promptSub.textContent = nearestStamp.userData.stamp.tag; show = true; }
  const door=washFocus();if(door){els.promptText.textContent=door.open?'关闭隔间门':'打开隔间门';els.promptSub.textContent='卫生间';show=true}
  els.prompt.classList.toggle('show', show); els.crosshair.classList.toggle('near', show);
  els.btnInteractTouch.disabled = !show; els.btnInteractTouch.classList.toggle('ready', show);
}
function interact() {
  if (!state.started || state.paused || state.mapOpen || state.helpOpen) return;
  const door=washFocus();if(door){door.toggle();updateNearestStamp();return}
  if (zombies && !zombies.isRoamMode()) {
    if (zombies.tryPickup(Infinity, Infinity)) updateNearestStamp();
    return;
  }
  let stampDist = Infinity; if (nearestStamp) { const s = nearestStamp.userData.stamp; stampDist = Math.hypot(px - s.x, py - s.y); }
  const ballInfo = sports ? sports.pickupInfo() : null;
  if (zombies && zombies.tryPickup(stampDist, ballInfo ? ballInfo.dist : Infinity)) { updateNearestStamp(); return; }
  if (sports && sports.tryPickup(stampDist)) { updateNearestStamp(); return; }
  if (nearestStamp) { pickStamp(nearestStamp); updateNearestStamp(); }
}
function checkPlaces() {
  if (!state.started || state.helpOpen) return;
  if (zombies && !zombies.isRoamMode()) return;
  let found = null, nd = 1e9;
  for (const p of D.places) {
    if (placesFound.has(p.id)) continue;
    const d = Math.hypot(px - p.x, py - p.y);
    if (d < p.r && d < nd) { nd = d; found = p; }
  }
  if (found) {
    placesFound.add(found.id); persistProgress(); updateHudCounts(); els.miniZone.textContent = found.name; sfxDiscover();
    if(found.x===40||performance.now()-lastVisit<2000)return; if (placesFound.size > 1) showBanner('发现新地点 · ' + String(placesFound.size).padStart(2, '0') + ' / ' + D.places.length, found.name, '已记录在校园地图上', false, 2200, 1);
    else { setTimeout(() => showBanner('发现新地点 · 01 / ' + D.places.length, found.name, '已记录在校园地图上', false, 1800, 1), 280); }
  }
}

/* ————————————————— 相机与 HUD ————————————————— */
function updateCamera(now) {
  if (window.__debugCam) { const d = window.__debugCam; camera.position.set(d.x, d.y, d.z); camera.rotation.set(d.pitch || 0, d.yaw || 0, 0, 'YXZ'); camera.fov = d.fov || 60; camera.updateProjectionMatrix(); return; }
  let h = heading, p = pitch;
  if (!state.started) { const sway = reduced ? 0 : Math.sin(now / 7200) * 0.05; h = -64*DEG + sway; p = 0.36 + (reduced ? 0 : Math.sin(now / 5100) * 0.008); }
  const bob = Math.sin(bobT) * 0.026 * bobAmp + Math.abs(Math.sin(bobT * .5)) * .012 * bobAmp;
  const eyeY = feet + EYE + jumpY + bob;
  camera.position.set(px, eyeY, -py);
  camera.rotation.set(p + Math.cos(bobT) * .0025 * bobAmp, -h, Math.sin(bobT * .5) * .0035 * bobAmp, 'YXZ');
  const adsZoom = zombies && typeof zombies.adsBlend === 'number' ? zombies.adsBlend : 0;
  const wantFov = BASE_FOV + (state.started && state.sprinting ? 4.8 : 0) - adsZoom * 16;
  if (Math.abs(camera.fov - wantFov) > 0.02) { camera.fov = lerp(camera.fov, wantFov, 0.09); camera.updateProjectionMatrix(); }
}

const canvas2d = {};
function setupCanvases() { canvas2d.cb = els.compassBar.getContext('2d'); canvas2d.mm = els.minimap.getContext('2d'); canvas2d.big = els.bigmap.getContext('2d'); }
const DIRS = { 0: '北', 45: '东北', 90: '东', 135: '东南', 180: '南', 225: '西南', 270: '西', 315: '西北' };
function drawCompassBar() {
  const c = canvas2d.cb, W = els.compassBar.width, H = els.compassBar.height; c.clearRect(0, 0, W, H);
  const hd = ((heading * RAD) % 360 + 360) % 360;
  const span = 104, pxPerDeg = W / span;
  // soft dark ribbon with fading ends
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(5,24,18,0)'); g.addColorStop(.15, 'rgba(5,24,18,.62)'); g.addColorStop(.5, 'rgba(5,24,18,.71)'); g.addColorStop(.85, 'rgba(5,24,18,.62)'); g.addColorStop(1, 'rgba(5,24,18,0)');
  c.fillStyle = g; roundRect(c, 40, 14, W - 80, H - 28, 38); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const start = Math.floor((hd - 70) / 5) * 5;
  for (let d = start; d <= hd + 70; d += 5) {
    const dd = ((d % 360) + 360) % 360, off = d - hd, x = W / 2 + off * pxPerDeg;
    const fade = clamp(1 - Math.abs(off) / 58, 0, 1);
    if (fade <= 0) continue;
    const major = dd % 15 === 0;
    c.globalAlpha = fade * (major ? .72 : .34);
    c.strokeStyle = '#fff0cf'; c.lineWidth = major ? 2.2 : 1.3;
    c.beginPath(); c.moveTo(x, H * .69); c.lineTo(x, H * .69 + (major ? 13 : 6)); c.stroke();
    if (dd % 45 === 0) {
      c.globalAlpha = fade; c.fillStyle = dd === 0 ? '#ffd174' : '#fff4d9'; c.font = (dd % 90 === 0 ? '600 29px ' : '500 22px ') + 'STSong,SimSun,serif';
      c.fillText(DIRS[dd], x, H * .345);
    } else if (dd % 15 === 0 && Math.abs(off) < 30) {
      c.globalAlpha = fade * .58; c.fillStyle = '#e8d9b8'; c.font = '500 17px Georgia,serif'; c.fillText(String(dd), x, H * .32);
    }
  }
  c.globalAlpha = 1;
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const AP = { cx: 600, cy: 620, s: 1240 / 274 };
function aerialPoint(x, y) { return [AP.cx + (x - 5) * AP.s, AP.cy - (y - 9) * AP.s]; }

let lastMiniDraw=-200;
function drawMinimap() {
  const time=performance.now();if(time-lastMiniDraw<(LOW?90:60)||document.body.classList.contains("clean"))return;lastMiniDraw=time;
  if (!aerialImg || !canvas2d.mm) return;
  const c = canvas2d.mm, S = 400, R = S / 2 - 3; c.clearRect(0, 0, S, S);
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, R, 0, TAU); c.clip();
  c.fillStyle = '#183a30'; c.fillRect(0, 0, S, S);
  const [ux, uy] = aerialPoint(px, py), radiusM = 62, rad = radiusM * AP.s, sx = ux - rad, sy = uy - rad, k = S / (2 * rad);
  try { c.drawImage(aerialImg, sx, sy, 2 * rad, 2 * rad, 0, 0, S, S); } catch (_) {}
  // gently darken the imagery for HUD readability
  c.fillStyle = 'rgba(4,24,18,.16)'; c.fillRect(0, 0, S, S);
  const toS = (x, y) => { const p = aerialPoint(x, y); return [(p[0] - sx) * k, (p[1] - sy) * k]; };
  // ring track
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = 'rgba(6,36,29,.7)'; c.lineWidth = 12; c.beginPath();
  for (let i = 0; i < TRACK_N; i += 6) { const q = toS(TRACK_S[i][0], TRACK_S[i][1]); if (i === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.closePath(); c.stroke();
  c.strokeStyle = '#5ed0ad'; c.lineWidth = 7; c.stroke();
  c.strokeStyle = 'rgba(246,236,196,.8)'; c.lineWidth = 1.2; c.stroke();
  // uncollected stamps
  for (const g of stamps) { if (!g.visible) continue; const s = g.userData.stamp, q = toS(s.x, s.y); const tw = .5 + .5 * Math.sin(performance.now() / 380 + s.x); c.beginPath(); c.arc(q[0], q[1], 5 + tw * 1.4, 0, TAU); c.fillStyle = '#ffd27a'; c.shadowColor = '#ffb94a'; c.shadowBlur = 10; c.fill(); c.shadowBlur = 0; c.lineWidth=1.3; c.strokeStyle='rgba(61,46,21,.8)'; c.stroke(); }
  {let [x,y]=toS(15.08,87.9);c.fillStyle='#124b4b';c.fillRect(x-14,y-10,28,20);c.fillStyle='white';c.textAlign='center';c.font='bold 14px Arial';c.fillText('WC',x,y+5)}
  // view cone + player arrow, north-up
  c.save(); c.translate(S / 2, S / 2); c.rotate(heading);
  const co = c.createRadialGradient(0, 0, 0, 0, 0, 98); co.addColorStop(0, 'rgba(255,232,170,.31)'); co.addColorStop(1, 'rgba(255,232,170,0)');
  c.fillStyle = co; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 98, -Math.PI / 2 - .55, -Math.PI / 2 + .55); c.closePath(); c.fill();
  c.restore();
  c.save(); c.translate(S / 2, S / 2); c.rotate(heading);
  c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 8; c.fillStyle = '#fff3c8'; c.strokeStyle = '#1b4539'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(0, -17); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.stroke(); c.fill(); c.restore();
  c.restore();
  // north tick
  c.save(); c.translate(S / 2, 18); c.font = '700 23px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe3a1'; c.shadowColor='rgba(0,0,0,.8)'; c.shadowBlur=6; c.fillText('N', 0, 0); c.restore();
}

function drawBigMap() {
  if (!aerialImg || !canvas2d.big) return;
  const c = canvas2d.big, W = els.bigmap.width, H = els.bigmap.height; c.clearRect(0, 0, W, H);
  // draw aerial with cover fit to full map box
  c.fillStyle = '#15352b'; c.fillRect(0, 0, W, H);
  const k = Math.max(W / aerialImg.width, H / aerialImg.height), iw = aerialImg.width * k, ih = aerialImg.height * k, ox = (W - iw) / 2, oy = (H - ih) / 2;
  c.drawImage(aerialImg, ox, oy, iw, ih);
  c.fillStyle = 'rgba(4,24,18,.14)'; c.fillRect(0, 0, W, H);
  const toS = (x, y) => { const p = aerialPoint(x, y); return [ox + p[0] * (iw / 1200), oy + p[1] * (ih / 1240)]; };
  // garden lobe / park indicator maybe rendered as translucent lawn over old removed buildings
  // ring track as visible bold mint line
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); for (let i = 0; i < TRACK_N; i += 4) { const q = toS(TRACK_S[i][0], TRACK_S[i][1]); if (!i) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); } c.closePath();
  c.strokeStyle = 'rgba(2,28,21,.82)'; c.lineWidth = 31; c.stroke(); c.strokeStyle = '#50c5a3'; c.lineWidth = 22; c.stroke(); c.strokeStyle = '#d6cf9f'; c.lineWidth = 3; c.setLineDash([22, 13]); c.stroke(); c.setLineDash([]);
  // places
  for (const p of D.places) { const q = toS(p.x, p.y), got = placesFound.has(p.id); c.beginPath(); c.arc(q[0], q[1], got ? 11 : 8, 0, TAU); c.fillStyle = got ? '#5bd2ad' : 'rgba(255,245,220,.26)'; c.fill(); c.lineWidth = 3; c.strokeStyle = got ? '#edf5d5' : 'rgba(255,240,205,.55)'; c.stroke(); }
  // stamps
  for (const g of stamps) { if (!g.visible) continue; const s = g.userData.stamp, q = toS(s.x, s.y); c.beginPath(); c.arc(q[0], q[1], 14, 0, TAU); c.fillStyle = '#ffd27a'; c.shadowColor = '#ffb544'; c.shadowBlur = 20; c.fill(); c.shadowBlur = 0; c.lineWidth=3; c.strokeStyle='#4e3a18'; c.stroke(); c.beginPath(); c.arc(q[0], q[1], 5, 0, TAU); c.fillStyle='#8e5c20'; c.fill(); }
  {c.save();
   c.beginPath();
   c.moveTo(...toS(2.44,87.3));
   c.lineTo(...toS(2.44,61.94));
   c.lineTo(...toS(8.78,61.94));
   c.lineTo(...toS(8.78,71.75));
   c.moveTo(...toS(-30.1,88.13));
   c.lineTo(...toS(-30.1,79.74));
   c.strokeStyle="#204743";
   c.lineWidth=10;
   c.stroke();
   c.strokeStyle="#e7e3bd";
   c.lineWidth=5;
   c.stroke();
   let[stx,sty]=toS(2.65,66);
   c.beginPath();
   for(let j=-2;
   j<=2;
   j++){c.moveTo(stx-6,sty+5.4*j);
   c.lineTo(stx+6,sty+5.4*j)}c.strokeStyle="#fff7bf";
   c.lineWidth=2;
   c.stroke();
   {let[x,y]=toS(-30.1,83.7);
   c.beginPath();
   for(let i=-2;
   i<=2;
   i++){c.moveTo(x-5,y+i*4.6);
   c.lineTo(x+5,y+i*4.6)}c.stroke()}let[a,b]=toS(15.5,95.8);
   c.fillStyle="#18504a";
   c.fillRect(a-12,b-10,24,20);
   c.font="bold 18px Microsoft YaHei";
   c.textAlign="left";
   c.lineWidth=5;
   c.strokeStyle="#15403e";
   c.strokeText("垃圾分类站",a+18,b+6);
   c.fillStyle="#d9f6e9";
   c.fillText("垃圾分类站",a+18,b+6);
   c.fillRect(a-6,b-4,12,10);
   c.restore()}
  {let [x,y]=toS(15.08,87.9);c.fillStyle='#15403e';c.fillRect(x-20,y-20,40,40);c.fillStyle='white';c.font='bold 21px Arial';c.textAlign='left';c.fillText('B',x-7,y+7);c.lineWidth=6;c.strokeStyle='#15403e';c.strokeText('双层卫生间',x+24,y+6);c.fillText('双层卫生间',x+24,y+6)}
  let start=toS(-4,45),end=toS(33,45);c.lineWidth=13;c.strokeStyle='#ffe58b';c.beginPath();c.moveTo(...start);c.lineTo(...end);c.stroke();c.font='bold 25px Microsoft YaHei';c.textAlign='center';c.lineWidth=7;c.strokeStyle='#15403e';c.fillStyle='#fff5cc';c.strokeText('穿楼通道',(start[0]+end[0])/2,end[1]-17);c.fillText('穿楼通道',(start[0]+end[0])/2,end[1]-17);
 // player arrow
  const q = toS(px, py); c.save(); c.translate(q[0], q[1]); c.rotate(heading);
  c.beginPath(); c.moveTo(0, -34); c.lineTo(23, 26); c.lineTo(0, 14); c.lineTo(-23, 26); c.closePath(); c.fillStyle = '#fff1b9'; c.shadowColor='rgba(0,0,0,.75)'; c.shadowBlur=10; c.fill(); c.lineWidth=4; c.strokeStyle='#174236'; c.stroke(); c.restore();
  // labels for discovered places
  c.font = '600 22px "Microsoft YaHei",sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
  for (const p of D.places) { if (!placesFound.has(p.id)) continue; const z = toS(p.x, p.y); c.lineWidth=5; c.strokeStyle='rgba(4,25,18,.8)'; c.strokeText(p.name.split(' · ')[0], z[0] + 16, z[1] - 12); c.fillStyle='#fff3d2'; c.fillText(p.name.split(' · ')[0], z[0] + 16, z[1] - 12); }
}

/* ————————————————— 输入 ————————————————— */
function updatePointerLockUi() {
  const locked = document.pointerLockElement === els.scene; state.locked = locked;
  if (locked) { state.everLocked = true; state.fallback = false; state.uiFree = false; showLockHint(false); }
  else if (state.started && !IS_TOUCH && !state.mapOpen && state.everLocked && !state.uiFree) pauseGame('鼠标已解锁，校园还在原地等你。');
}
function requestLock() {
  if ((IS_TOUCH && !matchMedia("(any-pointer:fine)").matches) || state.mapOpen) return;
  if (!els.scene.requestPointerLock) { state.fallback = true; return; }
  try { const p = els.scene.requestPointerLock(); if (p && p.catch) p.catch(() => { state.fallback = true; showLockHint(true); }); } catch (_) { state.fallback = true; showLockHint(true); }
}
function pauseGame(reason) {
  if (!state.started || state.paused || state.mapOpen) return;
  sports?.cancelAllInputs(); zombies?.cancelAllInputs();
  state.uiFree = false;
  state.paused = true; keys.clear(); touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; els.knob.style.transform = '';
  if (reason) els.pauseText.textContent = reason;
  els.pause.hidden = false; els.pause.classList.remove('gone');
  if (document.pointerLockElement === els.scene) { try { document.exitPointerLock(); } catch (_) {} }
}
function resumeGame() {
  initAudio(); els.pause.classList.add('gone'); setTimeout(() => { if (state.paused) return; els.pause.hidden = true; }, 10);
  state.paused = false; els.pause.hidden = true; clockLast = performance.now();
  state.uiFree = false;
  if (!IS_TOUCH) requestLock();
}
function returnToMenu() {
  if (!state.started) return;
  state.started = false; state.paused = false; state.uiFree = false; state.mapOpen = false; state.helpOpen = false; state.sprinting = false;
  keys.clear(); touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; if (els.knob) els.knob.style.transform = '';
  if (document.pointerLockElement === els.scene) { try { document.exitPointerLock(); } catch (_) {} }
  try { sports?.cancelAllInputs(); sports?.onPlayerReset(); } catch (_) {}
  zombies?.leaveToMenu();
  if (touchHelpOpen) { touchHelpOpen = false; touchHelpEl.hidden = true; document.body.classList.remove('help-open'); }
  if (els.pause) { els.pause.classList.add('gone'); els.pause.hidden = true; }
  if (els.mapModal) { els.mapModal.classList.add('gone'); els.mapModal.hidden = true; }
  const sportsOpenEl = document.getElementById('sportsOpen'); if (sportsOpenEl) sportsOpenEl.hidden = true;
  if (els.banner) els.banner.classList.remove('show');
  document.body.classList.remove('playing', 'clean', 'help-open', 'banner-gold', 'sports-active', 'sports-held', 'sports-soccer-held', 'sports-basket-held');
  els.start.hidden = false; els.start.classList.remove('gone'); els.start.classList.add('start-ready');
  els.startStatus.textContent = IS_TOUCH ? '横屏游玩 · 左侧移动，右侧环顾滑屏' : '选择入口 · 进入后可在暂停菜单切换模式';
  showLockHint(false);
  clockLast = performance.now();
}
function openMap() {
  if (!state.started || state.paused || state.helpOpen || state.mapOpen || zombies?.state.dead) return;
  if (zombies && !zombies.isRoamMode()) { toast('战斗中无法查看校园地图 · 暂停菜单可切到安全漫游', 1900); return; }
  sports?.cancelAllInputs(); zombies?.cancelAllInputs();
  keys.clear();touch.active=touch.x=touch.y=0;touch.lookId=null;els.knob.style.transform="";state.mapOpen = true; els.mapModal.hidden = false; els.mapModal.classList.remove('gone'); drawBigMap();
  // Release the pointer so the mouse can use the map close button; pointerlockchange sees mapOpen and does not pause.
  if (document.pointerLockElement === els.scene) { try { document.exitPointerLock(); } catch (_) {} }
}
function closeMap() { if (!state.mapOpen) return; state.mapOpen = false; els.mapModal.classList.add('gone'); setTimeout(() => { if (!state.mapOpen) els.mapModal.hidden = true; }, 10); clockLast = performance.now(); if (!IS_TOUCH && state.everLocked && !document.pointerLockElement) showLockHint(true); }
function bindInput() {
  window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight, false); camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(window.innerWidth, window.innerHeight); } });
  document.addEventListener('pointerlockchange', updatePointerLockUi);
  document.addEventListener('pointerlockerror', () => { state.fallback = true; showLockHint(true); });
  window.addEventListener('keydown', e => {
    if (touchHelpOpen) { e.preventDefault(); hideTouchHelp(); return; }
    if (e.code === 'Tab') { if (state.started && !state.paused && !state.mapOpen && !state.helpOpen && zombies && zombies.handleKeyDown(e)) e.preventDefault(); return; }
    if (state.mapOpen&&jumps[e.code]&&!e.repeat){e.preventDefault();closeMap();visit(e.code);if(!IS_TOUCH)requestLock();return;}
    if (e.code === 'KeyM') { e.preventDefault();if(e.repeat)return; if (state.started) { if (zombies && !zombies.isRoamMode()) { toast('战斗中无法查看校园地图 · 暂停菜单可切到安全漫游', 1900); return; } state.mapOpen ? closeMap() : openMap(); } return; }
    if (e.code === 'KeyI') { toast('数字 0–9 直达 · P 切换画质 · M 地图'); return; }
    if (e.code === 'Escape') { if (state.mapOpen) { closeMap(); e.preventDefault(); } else if (state.started && !state.locked) { pauseGame('已暂停，校园还在原地等你。'); e.preventDefault(); } return; }
    if (e.code === 'Enter' && state.started && state.paused) { if (zombies && zombies.state.dead) return; resumeGame(); return; }
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return;
    if (!e.repeat && sports && ((zombies && zombies.isRoamMode()) || e.code === 'KeyU') && sports.handleKeyDown(e)) { e.preventDefault(); return; }
    if (!e.repeat && zombies && zombies.handleKeyDown(e)) { e.preventDefault(); return; }
    if(e.code==='KeyF'&&!e.repeat)toggleWalk(); if(e.code==="KeyP"&&!e.repeat){fastMode=!fastMode;renderer.setPixelRatio(fastMode ? .75:Math.min(devicePixelRatio,LOW?1:IS_TOUCH?1.25:1.45));toast(fastMode?"流畅模式":"精细模式")} if(!e.repeat&&e.code=='KeyH')document.body.classList.toggle('clean');if(!e.repeat && jumps[e.code])visit(e.code);keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jump(); }
    if (e.code === 'KeyE' && !e.repeat) interact();
    
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  let touchTap = null;
  window.addEventListener('blur', () => { keys.clear(); touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; touchTap = null; sports?.cancelAllInputs(); zombies?.cancelAllInputs(); if (zombies) zombies.cancelAllInputs(); });
  document.addEventListener('mousemove', e => { if (state.started && !state.paused && !state.mapOpen && !state.uiFree && !state.helpOpen && (document.pointerLockElement === els.scene || !IS_TOUCH || matchMedia("(any-pointer:fine)").matches)) look(e.movementX || 0, e.movementY || 0); });
  function endTouchTap(e) {
    if (!touchTap || touchTap.id !== e.pointerId) return;
    const t = touchTap; touchTap = null;
    // 触屏随机轻点不再弹出指南（避免瞄准/移动时误触）；改由右下「指南」按钮或暂停菜单打开。
  }
  let drag = null;
  els.scene.addEventListener('pointerdown', e => {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return;
    if (e.pointerType !== 'touch' && sports && sports.pointerDown(e)) { e.preventDefault(); return; }
    if (e.pointerType !== 'touch' && zombies && zombies.pointerDown(e)) { e.preventDefault(); return; }
    if (e.pointerType === 'touch') {
      if (touch.lookId === null) { touch.lookId = e.pointerId; touch.lastX = e.clientX; touch.lastY = e.clientY; touchTap = { id: e.pointerId, x: e.clientX, y: e.clientY, started: performance.now(), moved: false }; }
    } else if (e.button === 0) {
      drag = { x: e.clientX, y: e.clientY };
      if (!state.locked) requestLock();
    }
  });
  els.scene.addEventListener('pointermove', e => {
    if (!state.started || state.paused || state.mapOpen || state.helpOpen) return;
    if (e.pointerType === 'touch') {
      if (touch.lookId === e.pointerId) { const dx = e.clientX - touch.lastX, dy = e.clientY - touch.lastY; touch.lastX = e.clientX; touch.lastY = e.clientY; look(dx, dy, 0.0036); }
      if (touchTap && touchTap.id === e.pointerId && Math.hypot(e.clientX - touchTap.x, e.clientY - touchTap.y) > 12) touchTap.moved = true;
    } else if (IS_TOUCH && !matchMedia("(any-pointer:fine)").matches && drag && !state.locked) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; look(dx, dy, .0031); }
  });
  const endDrag = e => {
    if (sports && e.pointerType !== 'touch') sports.pointerUp(e);
    if (zombies && e.pointerType !== 'touch') zombies.pointerUp(e);
    if (e.pointerType === 'touch') {
      if (touch.lookId === e.pointerId) touch.lookId = null;
      if (e.type === 'pointerup') endTouchTap(e); else if (touchTap && touchTap.id === e.pointerId) touchTap = null;
    } else if (e.pointerId === undefined || e.pointerType !== 'touch') drag = null;
  };
  els.scene.addEventListener('pointerup', endDrag); els.scene.addEventListener('pointercancel', endDrag);
  els.scene.addEventListener('lostpointercapture', e => { if (touch.lookId === e.pointerId) touch.lookId = null; });
  window.addEventListener('pointerup', e => { if (sports && e.pointerType !== 'touch') sports.pointerUp(e); if (zombies && e.pointerType !== 'touch') zombies.pointerUp(e); if (e.pointerType === 'touch') { if (touch.lookId === e.pointerId) touch.lookId = null; endTouchTap(e); } });
  window.addEventListener('pointercancel', e => { sports?.cancelAllInputs(); zombies?.cancelAllInputs(); if (zombies) zombies.cancelAllInputs(); if (e.pointerType === 'touch') { if (touch.lookId === e.pointerId) touch.lookId = null; if (touchTap && touchTap.id === e.pointerId) touchTap = null; } });
  els.scene.addEventListener('contextmenu', e => { if (state.started) e.preventDefault(); });
  touchHelpEl.addEventListener('click', e => {
    if (!(e.target === touchHelpEl || e.target.closest('.th-item'))) return;
    e.preventDefault();
    // The same finger tap that opened the sheet emits a click right after pointerup, now landing on
    // this freshly-shown overlay. Ignore that opener click so the guide doesn't close itself instantly.
    if (performance.now() - touchHelpShownAt < 340) return;
    hideTouchHelp();
  });
  const helpTouchBtn = document.getElementById('btnHelpTouch');
  if (helpTouchBtn) helpTouchBtn.addEventListener('click', e => { e.preventDefault(); if (!touchHelpOpen) showTouchHelp(); });
  const backMenuBtn = document.getElementById('backMenuBtn');
  if (backMenuBtn) backMenuBtn.addEventListener('click', e => { e.preventDefault(); returnToMenu(); });
  // wheel zoom is intentionally absent in the walkable tour; the eyes are your zoom.
  els.btnSound.addEventListener('click', () => { initAudio(); soundOn = !soundOn; try { localStorage.setItem('xuefu-muted', soundOn ? '0' : '1'); } catch (_) {} els.btnSound.setAttribute('aria-pressed', String(soundOn)); if (soundOn) tone(660, .12, { vol: .03 }); syncMuteUI(); });
  els.btnPause.addEventListener('click', () => { if (state.started) { if(zombies?.state.dead)return; if (state.paused) resumeGame(); else pauseGame(); } });
  els.btnMapKey.addEventListener('click', () => { if (state.started) { if (zombies && !zombies.isRoamMode()) { toast('战斗中无法查看校园地图 · 暂停菜单可切到安全漫游', 1900); return; } state.mapOpen ? closeMap() : openMap(); } });

  const targets=document.getElementById('targets')
  for(const [key,label] of Object.entries({KeyG:'厚德楼',Digit1:'回字广场',Digit3:'足球场',Digit6:'外操场',Digit8:'北庭',KeyB:'双层卫生间',Digit9:'东侧连桥',KeyJ:'西侧连桥',Digit4:'楼梯',Digit5:'教室',Digit7:'师德路',Digit2:'通道',Digit0:'草坪东侧'})){
    let b=document.createElement('button');b.type='button';b.dataset.key=key;b.innerHTML='<b>'+key.at(-1)+'</b>'+label
    b.addEventListener('click',()=>{if(!state.mapOpen)return;closeMap();visit(key);if(!IS_TOUCH)requestLock()})
    targets.appendChild(b)
  }
  // Let the native touch click land before opening a modal under the finger.
  // If a browser suppresses it after a look gesture, activate once on timeout.
  function bindMapTouch(el, action){
    let id=0
    const clear=()=>{clearTimeout(id);id=0}
    el.addEventListener('pointerup',e=>{
      if(e.pointerType!=='touch')return
      clear();id=setTimeout(()=>{id=0;action()},320)
    })
    el.addEventListener('pointercancel',clear)
    el.addEventListener('click',()=>{clear();action()})
  }
  bindMapTouch(els.miniWrap,openMap)
  bindMapTouch(els.mapClose,closeMap)
  let backdropPress=false
  els.mapModal.addEventListener('pointerdown',e=>{backdropPress=e.target===els.mapModal})
  els.mapModal.addEventListener('click',e=>{if(backdropPress&&e.target===els.mapModal)closeMap();backdropPress=false})
  els.resumeBtn.addEventListener('click', resumeGame);
  document.getElementById('walkMode').addEventListener('click',toggleWalk); els.restartBtn.addEventListener('click', () => { resetPlayer(); resumeGame(); });
  els.reloadBtn.addEventListener('click', () => location.reload());
  els.btnInteractTouch.addEventListener('click', interact);
  els.btnJumpTouch.addEventListener('click', jump);
  const ts = els.btnRunTouch;
  const setRun = v => { touch.sprint = v; ts.classList.toggle('down', v); };
  ts.addEventListener('pointerdown', e => { e.preventDefault(); try { ts.setPointerCapture(e.pointerId); } catch (_) {} setRun(true); });
  ts.addEventListener('pointerup', () => setRun(false)); ts.addEventListener('pointercancel', () => setRun(false)); ts.addEventListener('lostpointercapture', () => setRun(false));
  // virtual stick
  let stickId = null, stickCx = 0, stickCy = 0;
  const setKnob = (dx, dy) => { els.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
  els.stick.addEventListener('pointerdown', e => { e.preventDefault(); if (stickId !== null) return; stickId = e.pointerId; const r = els.stick.getBoundingClientRect(); stickCx = r.left + r.width / 2; stickCy = r.top + r.height / 2; els.stick.setPointerCapture(e.pointerId); touch.active = 1; touchMove(e); });
  function touchMove(e) { if (e.pointerId !== stickId) return; const dx = e.clientX - stickCx, dy = e.clientY - stickCy, max = 38, len = Math.hypot(dx, dy) || 1, ff = Math.min(1, len / max); touch.x = dx / len * ff; touch.y = dy / len * ff; setKnob(dx / len * ff * max, dy / len * ff * max); }
  els.stick.addEventListener('pointermove', touchMove);
  const stickEnd = e => { if (e.pointerId !== stickId) return; stickId = null; touch.active = 0; touch.x = touch.y = 0; setKnob(0, 0); };
  els.stick.addEventListener('pointerup', stickEnd); els.stick.addEventListener('pointercancel', stickEnd); els.stick.addEventListener('lostpointercapture', stickEnd);
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.started) { keys.clear(); if (sports) sports.onVisibilityLost(); if (zombies) zombies.cancelAllInputs(); } clockLast = performance.now(); });

  // ——— 设置：原画质/流畅 · 主音量 · 触屏键位自定义（拖拽、持久化、恢复默认）———
  const settingsEl=document.getElementById('settingsModal'), layoutEl=document.getElementById('touchLayout');
  const TOUCH_KEY='xuefu-touch-layout-v1';
  const TOUCH_ITEMS=[['stick','移动'],['btnRunTouch','疾跑'],['btnJumpTouch','跳跃'],['btnHelpTouch','指南'],['btnInteractTouch','互动'],['tSportShoot','投篮'],['tSportPass','传球'],['tSportDrop','放下']];
  const TOUCH_FALLBACK={stick:[.105,.762],btnRunTouch:[.801,.687],btnJumpTouch:[.878,.687],btnHelpTouch:[.953,.687],btnInteractTouch:[.937,.869],tSportShoot:[.942,.479],tSportPass:[.868,.496],tSportDrop:[.802,.496]};
  let touchLayout=null, layoutDraft=null, layoutGhosts=[];
  try{const raw=JSON.parse(localStorage.getItem(TOUCH_KEY)||'null');if(raw&&typeof raw==='object')touchLayout=raw}catch(_){}
  function layoutEls(){return TOUCH_ITEMS.map(([id,label])=>({id,label,el:document.getElementById(id)}))}
  function clearLayoutStyles(){
    for(const {el} of layoutEls())if(el){el.style.position='';el.style.left='';el.style.top='';el.style.right='';el.style.bottom='';el.style.margin='';el.style.transform='';el.style.zIndex=''}
    document.body.classList.remove('touch-layout-custom');
  }
  function applyTouchLayout(){
    clearLayoutStyles();
    if(!touchLayout)return;
    document.body.classList.add('touch-layout-custom');
    for(const {el} of layoutEls()){
      if(!el)continue;const p=touchLayout[el.id];if(!Array.isArray(p))continue;
      el.style.position='fixed';el.style.left=(p[0]*innerWidth).toFixed(1)+'px';el.style.top=(p[1]*innerHeight).toFixed(1)+'px';
      el.style.right='auto';el.style.bottom='auto';el.style.margin='0';el.style.transform='translate(-50%,-50%)';el.style.zIndex='32';
    }
  }
  function updateLayoutState(){const s=document.getElementById('layoutState');if(s)s.textContent=touchLayout?'当前：自定义键位（已保存）':'当前：默认键位'}
  function currentTouchCenter(id){
    if(touchLayout&&Array.isArray(touchLayout[id]))return touchLayout[id].slice();
    const el=document.getElementById(id);
    if(el){const r=el.getBoundingClientRect();if(r.width>2&&r.height>2)return [Math.max(.03,Math.min(.97,(r.left+r.width/2)/innerWidth)),Math.max(.2,Math.min(.9,(r.top+r.height/2)/innerHeight))]}
    return (TOUCH_FALLBACK[id]||[.5,.5]).slice();
  }
  function buildLayoutGhosts(){
    for(const g of layoutGhosts)g.remove();layoutGhosts=[];
    for(const [id,label] of TOUCH_ITEMS){
      const pos=(layoutDraft&&layoutDraft[id])||currentTouchCenter(id);
      layoutDraft[id]=[pos[0],Math.max(.2,Math.min(.9,pos[1]))];
      const g=document.createElement('button');g.type='button';g.className='layout-ghost';g.dataset.id=id;g.textContent=label;
      g.style.left=(layoutDraft[id][0]*innerWidth)+'px';g.style.top=(layoutDraft[id][1]*innerHeight)+'px';
      g.addEventListener('pointerdown',ev=>{
        ev.preventDefault();try{g.setPointerCapture(ev.pointerId)}catch(_){}
        g.classList.add('dragging');
        const move=e=>{const fx=Math.max(.04,Math.min(.96,e.clientX/innerWidth)),fy=Math.max(.2,Math.min(.9,e.clientY/innerHeight));layoutDraft[id]=[fx,fy];g.style.left=(fx*innerWidth)+'px';g.style.top=(fy*innerHeight)+'px'};
        const up=()=>{g.classList.remove('dragging');g.removeEventListener('pointermove',move);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up)};
        g.addEventListener('pointermove',move);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
      });
      layoutEl.appendChild(g);layoutGhosts.push(g);
    }
  }
  function syncQualityUI(){
    const cur=LOW?'low':'high';
    for(const b of document.querySelectorAll('#qualitySeg [data-q]')){const on=b.dataset.q===cur;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
  }
  function syncMuteUI(){
    const mb=document.getElementById('muteBtn');if(mb){mb.textContent=soundOn?'静音':'取消静音';mb.setAttribute('aria-pressed',String(!soundOn))}
    els.btnSound.setAttribute('aria-pressed',String(soundOn));
    const rg=document.getElementById('volumeRange');if(rg)rg.value=String(Math.round(soundVolume*100));
    const ov=document.getElementById('volumeVal');if(ov)ov.textContent=String(Math.round(soundVolume*100));
  }
  function openSettings(){settingsEl.hidden=false;settingsEl.classList.remove('gone');syncQualityUI();syncMuteUI();updateLayoutState()}
  function closeSettings(){settingsEl.classList.add('gone');setTimeout(()=>{if(settingsEl.classList.contains('gone'))settingsEl.hidden=true},10)}
  function openLayoutEditor(){
    if(!IS_TOUCH){toast('触屏键位仅对触屏设备生效');return}
    layoutDraft=touchLayout?JSON.parse(JSON.stringify(touchLayout)):{};
    settingsEl.classList.add('gone');settingsEl.hidden=true;
    layoutEl.hidden=false;layoutEl.classList.remove('gone');document.body.classList.add('layout-edit');
    buildLayoutGhosts();
  }
  function closeLayoutEditor(reopen=true){
    layoutEl.classList.add('gone');setTimeout(()=>{if(layoutEl.classList.contains('gone'))layoutEl.hidden=true},10);
    document.body.classList.remove('layout-edit');
    for(const g of layoutGhosts)g.remove();layoutGhosts=[];
    if(reopen)openSettings();
  }
  function saveTouchLayout(){
    const obj={};for(const g of layoutGhosts){obj[g.dataset.id]=[Math.max(.04,Math.min(.96,parseFloat(g.style.left)/innerWidth)),Math.max(.2,Math.min(.9,parseFloat(g.style.top)/innerHeight))]}
    touchLayout=obj;try{localStorage.setItem(TOUCH_KEY,JSON.stringify(obj))}catch(_){}
    applyTouchLayout();updateLayoutState();closeLayoutEditor();toast('触屏键位已保存 · 可在设置里恢复默认');
  }
  function resetTouchLayout(){
    touchLayout=null;try{localStorage.removeItem(TOUCH_KEY)}catch(_){}
    applyTouchLayout();updateLayoutState();if(layoutGhosts.length){layoutDraft={};buildLayoutGhosts()}
  }
  const settingsBtn=document.getElementById('settingsBtn');if(settingsBtn)settingsBtn.addEventListener('click',e=>{e.preventDefault();openSettings()});
  const settingsCloseBtn=document.getElementById('settingsCloseBtn');if(settingsCloseBtn)settingsCloseBtn.addEventListener('click',closeSettings);
  for(const b of document.querySelectorAll('#qualitySeg [data-q]'))b.addEventListener('click',()=>{
    const q=b.dataset.q;if(q===(LOW?'low':'high'))return;
    try{localStorage.setItem('xuefu-quality',q)}catch(_){}
    const u=new URL(location.href);if(q==='low')u.searchParams.set('quality','low');else u.searchParams.delete('quality');location.href=u.href;
  });
  const volumeRange=document.getElementById('volumeRange');if(volumeRange)volumeRange.addEventListener('input',()=>{initAudio();setSoundVolume((+volumeRange.value||0)/100)});
  const muteBtn=document.getElementById('muteBtn');if(muteBtn)muteBtn.addEventListener('click',()=>{initAudio();soundOn=!soundOn;try{localStorage.setItem('xuefu-muted',soundOn?'0':'1')}catch(_){};syncMuteUI();if(soundOn)tone(660,.12,{vol:.03})});
  const openLayoutBtn=document.getElementById('openLayoutBtn');if(openLayoutBtn)openLayoutBtn.addEventListener('click',openLayoutEditor);
  const resetLayoutBtn=document.getElementById('resetLayoutBtn');if(resetLayoutBtn)resetLayoutBtn.addEventListener('click',()=>{resetTouchLayout();toast('已恢复默认触屏键位')});
  const layoutSaveBtn=document.getElementById('layoutSaveBtn');if(layoutSaveBtn)layoutSaveBtn.addEventListener('click',saveTouchLayout);
  const layoutResetBtn2=document.getElementById('layoutResetBtn2');if(layoutResetBtn2)layoutResetBtn2.addEventListener('click',resetTouchLayout);
  const layoutCancelBtn=document.getElementById('layoutCancelBtn');if(layoutCancelBtn)layoutCancelBtn.addEventListener('click',()=>closeLayoutEditor());
  window.addEventListener('resize',()=>{if(touchLayout)applyTouchLayout()});
  syncQualityUI();syncMuteUI();updateLayoutState();applyTouchLayout();
}

/* ————————————————— 主循环 ————————————————— */
let lastPaint=0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!state.ready) return;
  if(document.hidden || ((state.paused||state.mapOpen||state.helpOpen)&&now-lastPaint<250)||(!state.started&&now-lastPaint<40)){clockLast=now;return}lastPaint=now;
  let dt = (now - clockLast) / 1000; clockLast = now;
  if (!(dt > 0) || dt > 0.6) dt = 0.016;
  dt = Math.min(dt, 0.1);
  if (state.started) {
    updatePlayer(dt, now);
    if (sports) sports.update(dt, now);
    if (zombies) zombies.update(dt, now);
    updateNearestStamp();
    checkPlaces();
  }
  if (ledDisplay) ledDisplay.update(now, dt);
  // animated collectibles
  const sec = now / 1000;
  // 战斗界面不显示探索印记/收集标记；切回安全漫游时再原地出现。
  if (zombies) for (const g of stamps) { const want = zombies.isRoamMode() && !stampsGot.has(g.userData.stamp.id); if (g.visible !== want) g.visible = want; }
  for (const g of stamps) {
    if (!g.visible) continue;
    const u = g.userData, yy = u.baseY + Math.sin(sec * 1.7 + u.phase) * .085; g.position.y = u.baseY + Math.sin(sec * 1.7 + u.phase) * .085;
    u.core.rotation.y += dt * 1.7; u.core.rotation.x = Math.sin(sec * .8 + u.phase) * .25;
    u.ring.rotation.z += dt * .8; u.ring2.rotation.y += dt * 1.05;
    const tw = .78 + .22 * Math.sin(sec * 3.2 + u.phase);
    // Glow fades out as you get very close, so a collectible never blinds the camera in a narrow lane.
    const prox = state.started ? Math.hypot(px - u.stamp.x, py - u.stamp.y) : 99;
    const nearFade = clamp((prox - .55) / 1.65, 0, 1), glowOn = nearFade > .015;
    const ringFade = clamp((prox - 1.35) / 1.25, 0, 1), ringOn = ringFade > .015;
    u.halo.visible = glowOn; u.beam.visible = ringOn; u.ring.visible = ringOn; u.ring2.visible = ringOn;
    u.halo.scale.setScalar((.96 + tw * .17) * (.45 + .55 * nearFade)); u.halo.material.opacity = (.38 + tw * .12) * nearFade;
    u.beam.material.opacity = (.059 + tw * .03) * ringFade; u.ring.material.opacity = .82 * ringFade; u.ring2.material.opacity = .4 * ringFade;
    u.core.scale.setScalar(.76 + .24 * nearFade); u.core.material.emissiveIntensity = 1.35 * (.55 + .45 * nearFade);
  }
  // HUD canvas redraw
  updateCamera(now);
  if (zombies) zombies.applyCamera(now);
  if (state.started && !state.paused && !state.helpOpen && !state.mapOpen) {
    drawCompassBar(); drawMinimap();
    if (Math.abs(stamina - 1) > .004 || state.sprinting) { els.staminaWrap.classList.add('show'); els.staminaBar.style.transform = 'scaleX(' + clamp(stamina, .001, 1).toFixed(3) + ')'; } else els.staminaWrap.classList.remove('show');
  }
  renderView();
}

/* ————————————————— 启动 ————————————————— */
async function startGame(tour=false) {
  if (!state.ready || state.started) return;
  initAudio();
  state.started = true; state.paused = false; state.uiFree = false;
  els.start.classList.add('gone'); setTimeout(() => { if (state.started) els.start.hidden = true; }, 800);
  document.body.classList.add('playing');
  heading = D.spawnHeading * DEG; pitch = 0.28; px = D.spawn[0]; py = D.spawn[1]; prevPx = px; prevPy = py;
  clockLast = performance.now();
  updateTrackHud(); updateHudCounts(); updateStamps();
  // 每次从主菜单进入「丧尸危机」都开启一轮新局：重新随机 26 件装备、满血、并生成开局坤子。
  if (!tour && zombies) zombies.restartRun();
  if (!tour && (!IS_TOUCH || matchMedia("(any-pointer:fine)").matches)) requestLock(); else showLockHint(false);
  if (IS_TOUCH) { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (_) {} }
  if (IS_TOUCH) setTimeout(() => { if (state.started && !state.helpOpen && !state.paused) toast('右下「指南」可看触屏操作 · 横屏游玩更顺手', 2600); }, 700);
}
async function boot() {
  const loadMarks = window.__loadMarks = []; const mark = n => loadMarks.push([n, Math.round(performance.now())]); mark('boot');
  try {
    if (!window.WebGL2RenderingContext) throw new Error('no-webgl2');
    const apkDownloadEl = document.getElementById('apkDownload');
    if (apkDownloadEl && location.protocol === 'file:') apkDownloadEl.style.display = 'none';
    setupCanvases();
    initRenderer();
    // aerial map bitmap
    aerialImg = new Image(); aerialImg.src = D.aerial; await new Promise((res, rej) => { aerialImg.onload = res; aerialImg.onerror = () => rej(new Error('map-load')); }); 
    mark('aerial'); els.startStatus.textContent = '正在载入 3D 校园（约 20%）…'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    await loadWorld(); mark('world'); els.startStatus.textContent = '正在铺设环校跑道与建筑（60%）…'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    buildTrack(); const gi=scene.children.length;buildGarden(); scene.children.slice(gi).forEach(o=>o.position.y-=3.6); colliders.pop();construct(); mark('construct'); els.startStatus.textContent = '正在布置 172 间教室与课桌（78%）…'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    installRoomDetails(THREE,scene,classrooms);buildStamps(); mark('rooms'); els.startStatus.textContent = '正在点亮 LED 与准备交互（92%）…'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    ledDisplay = createLedDisplay({ scene, camera, renderer, low: LOW });
    sports = createCampusSports({
      THREE, scene, camera, renderer, els, state, IS_TOUCH, LOW, reduced, ground, surface, colliders, initAudio, showBanner, toast, requestLock,
      getPlayer: () => ({ px, py, feet, heading, pitch, jumpY, vy, grounded, eyeHeight: EYE, stamina, speedNow, sprinting: state.sprinting }),
      setPlayer(x, y, headingDeg, pitchValue) {
        feet = surface(x, y, ground(x, y)); px = x; py = y; prevPx = x; prevPy = y; heading = headingDeg * DEG; pitch = clamp(pitchValue, -1.08, 1.08);
        jumpY = 0; vy = 0; grounded = true; speedNow = 0; stamina = Math.max(stamina, .55); keys.clear();
        touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; if (els.knob) els.knob.style.transform = ''; state.sprinting = false;
      },
      getAudio: () => ({ get AC() { return AC; }, get masterGain() { return masterGain; }, get noiseBuf() { return noiseBuf; }, get soundOn() { return soundOn; } })
    });
    zombies = createCampusZombies({
      THREE, scene, camera, renderer, els, state, IS_TOUCH, LOW, reduced, ground, surface, colliders, initAudio, showBanner, toast, requestLock,
      requestRelock: requestLock, sports,
      getPlayer: () => ({ px, py, feet, heading, pitch, jumpY, vy, grounded, eyeHeight: EYE, stamina, speedNow, sprinting: state.sprinting }),
      setPlayer(x, y, headingDeg, pitchValue) {
        feet = surface(x, y, ground(x, y)); px = x; py = y; prevPx = x; prevPy = y; heading = headingDeg * DEG; pitch = clamp(pitchValue, -1.08, 1.08);
        jumpY = 0; vy = 0; grounded = true; speedNow = 0; stamina = Math.max(stamina, .55); keys.clear();
        touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; if (els.knob) els.knob.style.transform = ''; state.sprinting = false;
      },
      addRecoil(dh, dp) { heading += dh; if (heading > Math.PI) heading -= TAU; if (heading < -Math.PI) heading += TAU; pitch = clamp(pitch + dp, -1.08, 1.08); },
      clearInputs() { keys.clear(); touch.x = touch.y = 0; touch.active = 0; touch.lookId = null; if (els.knob) els.knob.style.transform = ''; },
      setAim(h, p) { heading = h * DEG; pitch = clamp(p, -1.08, 1.08); },
      getAudio: () => ({ get AC() { return AC; }, get masterGain() { return masterGain; }, get noiseBuf() { return noiseBuf; }, get soundOn() { return soundOn; } })
    });
    mark('systems');
    if (!LOW && !IS_TOUCH && params.get('quality')!=='fast') composer = createRealismComposer(renderer, scene, camera, window.innerWidth, window.innerHeight);
    restoreProgress(); updateHudCounts(); updateTrackHud(); updateStamps();
    bindInput();
    els.startBtn.addEventListener('click', ()=>startGame());
    document.getElementById('tourBtn').addEventListener('click',()=>{if(!state.ready||state.started)return;startGame(true);zombies.continueExplore()});
    const rotateEnterEl = document.getElementById('rotateEnter');
    if (rotateEnterEl) rotateEnterEl.addEventListener('click', async () => {
      try { if (document.documentElement.requestFullscreen && !document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch (_) {}
      try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (_) {}
    });
    // precompile shaders, then paint the first frame behind the menu
    clockLast = performance.now();
    updateCamera(clockLast);
    renderer.compile(scene, camera);
    mark('compiled');
    if (!LOW) renderer.shadowMap.needsUpdate = true;
    renderView();
    state.ready = true;
    mark('ready');
    els.startBtn.disabled = false; const tourBtnEl = document.getElementById('tourBtn'); if (tourBtnEl) tourBtnEl.disabled = false;
    els.startStatus.textContent = IS_TOUCH ? '横屏游玩 · 左侧移动，右侧环顾滑屏' : '选择入口 · 进入后可在暂停菜单切换模式';
    document.getElementById('start').classList.add('start-ready');
    requestAnimationFrame(loop);
    window.__game = {
      get state() { return { ...state, px, py,feet, headingDeg: heading * RAD, pitch, stamina, trackProgress: trackState.progress, trackDone: trackState.done, trackDir: trackState.dir, onTrack: trackState.on, stamps: [...stampsGot], places: [...placesFound], stampObjects: stamps.map(g => ({ x: g.userData.stamp.x, y: g.userData.stamp.y, visible: g.visible })), colliders: colliders.length, triangles: renderer.info.render.triangles }; },
      get classrooms(){return classrooms},get names() { const a = []; if (model) model.traverse(o => { if (o.isMesh) a.push(o.name); }); return a; },
      get colliderBoxes() { return colliders; },
      get trackSamples() { return TRACK_S; },
      get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; }, ground, surface, collidesAt,
      get led() { return ledDisplay; }, get sports() { return sports; }, get zombies() { return zombies; },
      get post() { return composer && composer.__xf; },
      get quality() { return LOW ? 'low' : 'high'; }, get volume() { return Math.round(soundVolume * 100); }, get soundOn() { return soundOn; }, get audioGain() { return masterGain ? +masterGain.gain.value.toFixed(3) : null; },
      start: startGame, pause: pauseGame, resume: resumeGame, returnToMenu, openMap, closeMap, reset: resetPlayer, interact, showTouchHelp, hideTouchHelp,
      simulate(seconds, doRender = true) { let left = seconds; while (left > 0) { const d = Math.min(.05, left); updatePlayer(d, performance.now()); updateNearestStamp(); checkPlaces(); left -= d; } if (doRender) { updateCamera(performance.now()); drawCompassBar(); drawMinimap(); renderView(); } },
      refresh() { updateCamera(performance.now()); drawCompassBar(); drawMinimap(); renderView(); },
      visit,movePlayer,view(a){pitch=a},teleport(x, y) {feet=surface(x,y,ground(x,y)); px = x; py = y; prevPx = x; prevPy = y; }, setHeading(deg) { heading = deg * DEG; }, setProgress(v) { trackState.progress = v; updateTrackHud(); }
    };
  } catch (err) {
    console.error(err);
    fail(err && err.message === 'no-webgl2' ? '' : '3D 校园没能成功载入：' + (err && err.message ? err.message : '未知错误') + '。请刷新重试，或换用最新版 Edge / Chrome。');
  }
}
initMenuSnow();
boot();
})();
