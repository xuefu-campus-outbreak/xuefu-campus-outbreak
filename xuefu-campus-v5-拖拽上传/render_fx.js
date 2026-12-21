import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/* World-space procedural surface detail. The old GLB has 92 flat-colour PBR materials and no UVs.
   These shader additions keep the original geometry but give masonry, paving and foliage a
   physically motivated roughness / mottling layer, so the large flat surfaces stop looking plastic. */
const VERT_HEAD = `varying vec3 vXfW; varying vec3 vXfN;`;
const FRAG_HEAD = `
varying vec3 vXfW; varying vec3 vXfN;
float xfHash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float xfNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=xfHash21(i), b=xfHash21(i+vec2(1.0,0.0)), c=xfHash21(i+vec2(0.0,1.0)), d=xfHash21(i+vec2(1.0,1.0)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float xfFbm(vec2 p){ return .52*xfNoise(p)+.28*xfNoise(p*2.07+vec2(3.1,1.7))+.13*xfNoise(p*4.13+vec2(9.2,4.8))+.07*xfNoise(p*8.7+vec2(1.1,7.4)); }
`;

function kindOf(name, m) {
  const n = String(name || '').toLowerCase();
  if (/^g[0-5]$|^(deep|glassrail|skywin|pool|blue2|display)$/.test(n)) return 'glass';
  if (/^leaf|^forest|^garden|^moss/.test(n)) return 'leaf';
  if (/^(turf|lawn|grass|groundgreen|green)/.test(n)) return 'turf';
  if (/^(brick|oldbrick|rosebrick|brickend|brickline)$/.test(n)) return 'brick';
  if (/^(clay|tile|cap|roof|earth)$/.test(n)) return 'roof';
  if (/^(plaster|ivory|white|stucco|limestone|mortar|concrete|granite|pearl|sand|chalk|stone|pave|road|walk|tilegrey|base|step|rim|hall)$/.test(n)) return 'plaster';
  return 'generic';
}

export function enhanceOldMaterial(m) {
  if (!m || m.userData.__xf || !m.isMeshStandardMaterial) return;
  m.userData.__xf = true;
  const name = m.name || '';
  const kind = kindOf(name, m);
  m.userData.xfKind = kind;
  if (kind === 'glass') {
    m.roughness = /^(deep|g0|g1|g5)$/.test(name.toLowerCase()) ? .11 : .15;
    m.metalness = Math.max(.52, m.metalness || 0);
    m.envMapIntensity = 1.65;
    m.needsUpdate = true;
    return;
  }
  if (kind === 'leaf') {
    // Reduce the toy palette's chroma and add mottled, non-uniform foliage colour below.
    m.color.offsetHSL(0, -0.08, -0.035);
    m.roughness = .88; m.metalness = 0; m.envMapIntensity = .34;
  } else if (kind === 'turf') {
    m.color.offsetHSL(0, -0.065, -0.055);
    m.roughness = .94; m.metalness = 0; m.envMapIntensity = .28;
  } else if (kind === 'brick' || kind === 'roof') {
    m.roughness = kind === 'roof' ? .78 : .86; m.metalness = 0; m.envMapIntensity = .42;
  } else if (kind === 'plaster') {
    m.roughness = .9; m.metalness = 0; m.envMapIntensity = .38;
  } else {
    if ((m.metalness || 0) > .1) { m.envMapIntensity = Math.max(1.15, m.envMapIntensity || 1); m.roughness = Math.min(m.roughness || .4, .32); }
    else { m.envMapIntensity = Math.max(.5, m.envMapIntensity || 1); m.roughness = Math.max(m.roughness || .77, .74); }
  }
  m.onBeforeCompile = shader => {
    let vs = shader.vertexShader, fs = shader.fragmentShader;
    vs = vs.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXfW=(modelMatrix*vec4(position,1.0)).xyz;\nvXfN=normalize(mat3(modelMatrix)*normal);');
    fs = fs.replace('#include <common>', '#include <common>\n' + FRAG_HEAD);
    let colorCode = '', roughCode = '';
    if (kind === 'leaf') {
      colorCode = `
        float xg = xfFbm(vXfW.xz*3.6 + vXfW.y*vec2(2.1,3.7));
        float xm = xfNoise(vXfW.xz*27.0 + vXfW.y*vec2(13.0,9.0));
        diffuseColor.rgb *= (0.69 + 0.55*xg) * (0.92 + 0.16*xm);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.10,1.08,.73), smoothstep(.54,.88,xg)*.34);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.71,.78,.82), smoothstep(.52,.88,1.0-xg)*.30);
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xm-.5)*.20, .05, 1.0);`;
    } else if (kind === 'turf') {
      colorCode = `
        vec2 xu = vec2(vXfW.x, vXfW.z);
        float xg = xfFbm(xu*2.4);
        float xm = xfNoise(xu*36.0);
        diffuseColor.rgb *= (0.80 + 0.34*xg) * (0.91 + 0.18*xm);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.10,1.06,.74), smoothstep(.5,.9,xg)*.16);
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xm-.5)*.1, .05, 1.0);`;
    } else if (kind === 'brick') {
      colorCode = `
        vec3 xn = abs(normalize(vXfN));
        vec2 xu = xn.y > .72 ? vXfW.xz : (xn.x > xn.z ? vXfW.zy : vXfW.xy);
        float xg = xfFbm(xu*1.1 + vec2(vXfW.y*.35,0.0));
        float xm = xfNoise(xu*19.0 + vec2(vXfW.y*23.0));
        float xs = xfNoise(vec2(xu.x*5.0, vXfW.y*.22));
        float xr = floor(xu.y/.092);
        vec2 xb = vec2((xu.x + mod(xr,2.0)*.125)/.25, xu.y/.092);
        vec2 xf = abs(fract(xb)-.5);
        float xmort = smoothstep(.46,.5,xf.x) + smoothstep(.41,.5,xf.y);
        diffuseColor.rgb *= (0.77 + 0.36*xg) * (0.91 + 0.18*xm);
        diffuseColor.rgb *= 1.0 - .105*clamp(xmort,0.0,1.0);
        diffuseColor.rgb *= 1.0 - .085*smoothstep(.52,.9,xs);
        diffuseColor.rgb *= mix(.72,1.0,smoothstep(-.1,2.3,vXfW.y));
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xm-.5)*.22 + (xg-.5)*.12, .05, 1.0);`;
    } else if (kind === 'roof') {
      colorCode = `
        vec3 xn = abs(normalize(vXfN));
        vec2 xu = xn.y > .5 ? vXfW.xz : (xn.x > xn.z ? vXfW.zy : vXfW.xy);
        float xg = xfFbm(xu*1.8);
        float xm = xfNoise(xu*31.0);
        float xs = xfNoise(vec2(xu.x*21.0,xu.y*2.1));
        diffuseColor.rgb *= (0.78 + 0.35*xg) * (0.91 + 0.18*xm) * (1.0 - .10*smoothstep(.5,.9,xs));
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xg-.5)*.22, .05, 1.0);`;
    } else if (kind === 'plaster') {
      colorCode = `
        vec3 xn = abs(normalize(vXfN));
        vec2 xu = xn.y > .72 ? vXfW.xz : (xn.x > xn.z ? vXfW.zy : vXfW.xy);
        float xg = xfFbm(xu*1.35 + vec2(vXfW.y*.6));
        float xm = xfNoise(xu*17.0 + vec2(vXfW.y*21.0));
        float xs = xfNoise(vec2(xu.x*5.7, vXfW.y*.27));
        float xh = smoothstep(.84,.93,fract(vXfW.y*.5));
        diffuseColor.rgb *= (0.83 + 0.24*xg) * (0.94 + 0.12*xm);
        diffuseColor.rgb *= 1.0 - .075*smoothstep(.52,.88,xs);
        diffuseColor.rgb *= mix(.78,1.0,smoothstep(-.2,1.8,vXfW.y));
        diffuseColor.rgb *= 1.0 - .06*xh*step(1.2,vXfW.y);
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xm-.5)*.16 + (xg-.5)*.10, .05, 1.0);`;
    } else {
      colorCode = `
        float xg = xfFbm(vXfW.xz*3.1 + vXfW.y*vec2(1.3,2.1));
        float xm = xfNoise(vXfW.xz*24.0+vXfW.y*11.0);
        diffuseColor.rgb *= (0.87 + 0.26*xg) * (0.96 + 0.09*xm);
      `;
      roughCode = `roughnessFactor = clamp(roughnessFactor + (xg-.5)*.18, .05, 1.0);`;
    }
    fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + colorCode);
    if (kind !== 'glass') fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + roughCode);
    shader.vertexShader = vs; shader.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'xf_' + kind;
  m.needsUpdate = true;
}

/* HDR post stack: depth-aware ground-truth ambient occlusion + a restrained highlight bloom,
   then ACES filmic output. GTAO is the main contributor to grounding the old scene's geometry. */
export function createRealismComposer(renderer, scene, camera, width, height) {
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(width * pr, height * pr, { type: THREE.HalfFloatType, samples: 4 });
  rt.texture.name = 'XfHDR';
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, width, height);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = .82;
  gtao.updateGtaoMaterial({ radius: .42, distanceExponent: 1.05, thickness: 1.15, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2.5, normalPhi: 3.2, radius: 5, radiusExponent: 1.15, rings: 2, samples: 16 });
  // GTAOPass already hides points/lines for its depth pass; its stock filter misses Sprites,
  // which would otherwise inject the additive collectible halos into the AO depth buffer as black cards.
  const origVis = gtao._overrideVisibility.bind(gtao);
  gtao._overrideVisibility = function () {
    origVis();
    this.scene.traverse(o => { if (o.isSprite && o.visible) { o.visible = false; this._visibilityCache.push(o); } });
  };
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), .115, .38, .93);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // A restrained display-space finishing pass: gentle local contrast lift, cool-shadow/warm-highlight
  // split tone, slight clarity (unsharp mask), natural vignette and very fine photographic grain.
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(width, height) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453123); }
      void main(){
        vec2 px=1.0/uRes;
        vec3 c=texture2D(tDiffuse,vUv).rgb;
        vec3 soft=(texture2D(tDiffuse,vUv+vec2(px.x,0.0)).rgb+texture2D(tDiffuse,vUv-vec2(px.x,0.0)).rgb+texture2D(tDiffuse,vUv+vec2(0.0,px.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.0,px.y)).rgb)*0.25;
        c=max(c+(c-soft)*0.20,vec3(0.0));
        float l=dot(c,vec3(0.2126,0.7152,0.0722));
        vec3 graymix=vec3(l); c=mix(graymix,c,1.045);
        c=clamp(c,0.0,1.0); c=mix(c,c*c*(3.0-2.0*c),0.16);
        l=dot(c,vec3(0.2126,0.7152,0.0722));
        c*=mix(vec3(0.965,0.988,1.035),vec3(1.032,1.004,0.968),smoothstep(0.22,0.82,l));
        c+=vec3(0.003,0.007,0.011)*(1.0-smoothstep(0.0,0.35,l));
        vec2 q=vUv-0.5; float vig=1.0-dot(q,q)*0.24; c*=vig;
        c+=(hash(floor(gl_FragCoord.xy))-0.5)*0.012;
        gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);
      }`
  });
  composer.addPass(grade);
  composer.__xf = { gtao, bloom, grade };
  return composer;
}

export function makeEnvironmentTexture(THREE_NS, renderer) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, '#5b98d2'); grad.addColorStop(.38, '#a7c9e8'); grad.addColorStop(.5, '#eef1e8'); grad.addColorStop(.58, '#a7aa98'); grad.addColorStop(1, '#4d5146');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  // soft warm solar lobe and cool sky fills make the glazing read as reflective rather than flat navy.
  let rg = g.createRadialGradient(372, 78, 2, 372, 78, 110); rg.addColorStop(0, 'rgba(255,247,220,1)'); rg.addColorStop(.12, 'rgba(255,237,202,.92)'); rg.addColorStop(.48, 'rgba(255,230,195,.23)'); rg.addColorStop(1, 'rgba(255,235,210,0)'); g.fillStyle = rg; g.fillRect(0, 0, 512, 256);
  rg = g.createRadialGradient(88, 56, 1, 88, 56, 90); rg.addColorStop(0, 'rgba(234,247,255,.8)'); rg.addColorStop(.4, 'rgba(203,232,255,.22)'); rg.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 18; i++) { const x = (i * 97 + 23) % 512, y = 54 + ((i * 37) % 54), r = 2 + (i % 4); g.globalAlpha = .08 + (i % 5) * .018; g.beginPath(); g.ellipse(x, y, r * 2.6, r, 0, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1;
  const t = new THREE_NS.CanvasTexture(c); t.mapping = THREE_NS.EquirectangularReflectionMapping; t.colorSpace = THREE_NS.SRGBColorSpace; t.needsUpdate = true;
  const pmrem = new THREE_NS.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();
  const rt = pmrem.fromEquirectangular(t); t.dispose(); pmrem.dispose();
  return rt.texture;
}
