// 圣诞特别版专属 3D 装饰：仅当 window.__XMAS_MODE__ === true 时由 game.js 调用。
// 花环、圣诞树、彩灯、礼物盒 —— 无碰撞、不改原建筑、不改变画质（标准材质/现有光照）。
export function addChristmasDecor({ THREE: T, scene, box, mats, rearPoint }) {
  const root = new T.Group(); root.name = '圣诞特别版 · 校园圣诞装饰'; scene.add(root);
  let seed = 1225; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const mGreen = new T.MeshStandardMaterial({ color: 0x1f6b3f, roughness: .82 });
  const mDark = new T.MeshStandardMaterial({ color: 0x15472c, roughness: .88 });
  const mRed = new T.MeshStandardMaterial({ color: 0xb52a31, roughness: .58 });
  const mGold = new T.MeshStandardMaterial({ color: 0xecc05a, roughness: .35, metalness: .32 });
  const mWhite = new T.MeshStandardMaterial({ color: 0xf5f2e8, roughness: .86 });
  const mTrunk = new T.MeshStandardMaterial({ color: 0x6e4b30, roughness: .9 });
  const mPot = new T.MeshStandardMaterial({ color: 0x8a3c2e, roughness: .75 });

  function wreath(x, gy, h, r = .55) {
    const g = new T.Group(); g.name = '圣诞花环'; g.position.set(x, h, -gy); root.add(g);
    g.add(new T.Mesh(new T.TorusGeometry(r, .095, 9, 26), mGreen));
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      const leaf = new T.Mesh(new T.SphereGeometry(r * .19, 6, 4), i % 2 ? mGreen : mDark);
      leaf.position.set(Math.cos(a) * r, Math.sin(a) * r, .035); leaf.scale.set(1.18, .82, .55); leaf.rotation.z = a; g.add(leaf);
    }
    for (const s of [-1, 1]) {
      const bow = new T.Mesh(new T.SphereGeometry(r * .24, 8, 5), mRed);
      bow.position.set(s * r * .18, r * .93, .14); bow.scale.set(.68, 1.05, .44); bow.rotation.z = s * .55; g.add(bow);
    }
    const knot = new T.Mesh(new T.SphereGeometry(r * .16, 8, 6), mRed); knot.position.set(0, r * .86, .17); g.add(knot);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283 + .4, b = new T.Mesh(new T.SphereGeometry(r * .07, 6, 4), mGold);
      b.position.set(Math.cos(a) * r, Math.sin(a) * r, .1); g.add(b);
    }
  }

  function tree(x, gy, base = 0, sc = 1) {
    const g = new T.Group(); g.name = '圣诞树'; g.position.set(x, base, -gy); root.add(g);
    const pot = new T.Mesh(new T.CylinderGeometry(.72 * sc, .58 * sc, .6 * sc, 12), mPot); pot.position.y = .3 * sc; g.add(pot);
    const trunk = new T.Mesh(new T.CylinderGeometry(.15 * sc, .21 * sc, 1.0 * sc, 8), mTrunk); trunk.position.y = .85 * sc; g.add(trunk);
    const tiers = [[.98, 1.05, 1.62], [.78, .9, 2.4], [.55, .74, 3.12]];
    tiers.forEach(([rr, hh, cy], i) => {
      const c = new T.Mesh(new T.ConeGeometry(rr * sc, hh * sc, 16), i % 2 ? mGreen : mDark); c.position.y = cy * sc; c.castShadow = true; g.add(c);
    });
    for (let i = 0; i < 22; i++) {
      const lev = i % 3, rr = [.84, .64, .43][lev] * sc, a = rnd() * 6.28, yy = [1.26, 2.05, 2.83][lev] * sc;
      const orn = new T.Mesh(new T.SphereGeometry(.085 * sc, 7, 5), [mRed, mGold, mWhite][i % 3]); orn.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); g.add(orn);
    }
    const star = new T.Mesh(new T.OctahedronGeometry(.2 * sc, 0), mGold); star.position.y = 3.72 * sc; star.rotation.y = .4; g.add(star);
  }

  // 花环：报告厅门廊 4 根方柱、回字楼 E1 内院、北庭 N3、日新楼入口。
  for (const x of [-25.65, -19.45, -13.25, -7.05]) wreath(x, 68.08, 3.78, .34);
  wreath(33.3, 60.22, 5.2, .7);
  wreath(-16.35, 96.82, 5.6, .62);
  wreath(10.35, -32.99, 3.05, .48);
  // 圣诞树：主席台两角、回字楼内院一角（无碰撞）。
  tree(-42.7, 65.2, .0, 1.05); tree(.6, 65.0, .0, 1.05); tree(23.2, 59.2, 0, 1.0);
  // 树下礼物盒（吃现有 box 批次/材质）。
  for (const [tx, ty] of [[-41.8, 64.3], [.25, 64.3], [22.4, 58.6]]) {
    for (let i = 0; i < 3; i++) {
      const w = .3 + rnd() * .22, gx = tx + (i - 1) * .58, gy = ty + (i % 2 ? .42 : -.35);
      box(gx, gy, 0, w, w, w, [0xb62931, 0x1d6a42, 0xe3b14c][i % 3]);
      box(gx, gy, w - .012, .065, w + .015, .02, 0xf3d47d);
      box(gx, gy, w - .012, w + .015, .065, .02, 0xf3d47d);
    }
  }

  // 彩灯串：沿报告厅檐下、回字楼立面、北庭外廊、入校塔楼、后操场灰格栅场馆。
  const pts = [];
  function swag(x0, x1, gy, h, n = 10, sag = .42, seedI = 0) {
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, h - Math.sin(Math.PI * t) * sag, gy, (i + seedI) % 4]); }
  }
  const cols = [-25.65, -19.45, -13.25, -7.05];
  for (let i = 0; i < 3; i++) swag(cols[i], cols[i + 1], 68.0, 5.02, 8, .35, i);
  for (let i = 0; i < 6; i++) swag(9.1 + i * 8.1, 9.1 + (i + 1) * 8.1, 60.22, 5.15, 10, .55, i);
  for (let i = 0; i < 5; i++) swag(-39.4 + i * 9.0, -39.4 + (i + 1) * 9.0, 96.8, 5.05, 10, .55, i);
  swag(3.3, 14.6, -33.02, 5.45, 15, .65, 1);
  for (let j = 0; j < 3; j++) {
    const v0 = -15.5 + j * 7.7, v1 = v0 + 7.7;
    for (let i = 0; i <= 10; i++) { const t = i / 10; const [x, y] = rearPoint(25.55, v0 + (v1 - v0) * t); pts.push([x, 8.35 - Math.sin(Math.PI * t) * .55, y, (i + j) % 4]); }
  }
  const palette = [0xffd36b, 0xff5f4e, 0x7be3a0, 0xfff4d8];
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(.085, 7, 5), new T.MeshBasicMaterial({ color: 0xffffff }), pts.length);
  bulbs.name = '圣诞彩灯'; const dummy = new T.Object3D(), col = new T.Color();
  pts.forEach(([x, h, gy, ci], i) => {
    dummy.position.set(x, h, -gy); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix); bulbs.setColorAt(i, col.setHex(palette[ci % 4]));
  });
  bulbs.instanceMatrix.needsUpdate = true; if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  bulbs.castShadow = false; bulbs.receiveShadow = false; root.add(bulbs);
  return root;
}
