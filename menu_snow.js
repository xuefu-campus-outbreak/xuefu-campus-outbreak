// 主菜单落雪：轻量 Canvas 雪景，只在标题/主菜单可见时绘制；不拦截点击、不改变画质。
// 圣诞特别版已有全屏雪（window.__XMAS_MODE__），此模块在圣诞版跳过，避免双层。
export function initMenuSnow() {
  if (typeof window !== 'undefined' && window.__XMAS_MODE__ === true) return null;
  const start = document.getElementById('start');
  if (!start) return null;
  const cv = document.createElement('canvas');
  cv.id = 'menuSnow'; cv.setAttribute('aria-hidden', 'true');
  start.insertBefore(cv, start.firstChild);
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  let W = 0, H = 0, flakes = [];
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  function reset() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.max(46, Math.min(128, Math.round(W * H / 10500)));
    flakes = [];
    for (let i = 0; i < n; i++) flakes.push({
      x: Math.random() * W, y: Math.random() * H,
      r: .7 + Math.random() * 2.4,
      s: 14 + Math.random() * 36,
      d: (Math.random() - .5) * .55,
      o: .28 + Math.random() * .55,
      a: Math.random() * 6.28, sw: .25 + Math.random() * .9,
    });
  }
  reset();
  window.addEventListener('resize', reset);
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (document.hidden || start.hidden || start.classList.contains('gone')) return;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.s * dt;
      f.x += f.d * 22 * dt + Math.sin(t / 1100 + f.a) * .1;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -8) f.x = W + 8; else if (f.x > W + 8) f.x = -8;
      ctx.globalAlpha = f.o; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      if (f.r > 2.4) { ctx.globalAlpha = f.o * .38; ctx.beginPath(); ctx.arc(f.x + f.sw * 2, f.y - 1, f.r * .45, 0, 6.283); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  return cv;
}
