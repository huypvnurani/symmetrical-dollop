// Mô hình low-poly dựng bằng code: mỗi vật gộp thành 1 geometry có màu theo đỉnh → ít draw call, không cần tải file.
import * as THREE from 'three';

export const C = {
  cream: 0xfff1d6, tile: 0xf2d3a2, tileB: 0xe9c48c, kitchen: 0xdfe9e6, kitchenB: 0xc9dad6, wall: 0xfbe6c4, wallTrim: 0xd9432f,
  wood: 0xb9733c, woodD: 0x8a5128, woodL: 0xd99a5b, steel: 0xb8c4cc, steelD: 0x7d8b96, dark: 0x3a3033, brick: 0xc4553a, brickD: 0x94392a,
  red: 0xd9432f, teal: 0x1f8a83, white: 0xffffff, skin: 0xf3bd94, dough: 0xf7e3b5, crust: 0xd9963f, cheese: 0xffcf4d, sauce: 0xcf3a24,
  pep: 0xa8281c, basil: 0x3f9142, gold: 0xffc22e, goldD: 0xe09a12, box: 0xc98f52, grass: 0x8cc36a, path: 0xd8cbb4,
};
export const mat = new THREE.MeshLambertMaterial({ vertexColors: true });

// Bộ gộp hình
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const col = new THREE.Color(color);
    this.p.push(g.attributes.position.array); this.n.push(g.attributes.normal.array);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; }
    this.c.push(c);
    return this;
  }
  box(w, h, d, color, x, y, z, ry = 0, r = 0.07) { return this.add(rbox(w, h, d, r), color, x, y, z, 0, ry, 0); } // y = đáy
  cyl(rt, rb, h, color, x, y, z, seg = 14) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z); }
  ball(r, color, x, y, z, seg = 12) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), color, x, y, z); }
  geo() {
    const join = (l) => { const o = new Float32Array(l.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of l) { o.set(a, i); i += a.length; } return o; };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(join(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(join(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(join(this.c), 3));
    return g;
  }
  mesh(cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
}

// Hộp bo góc, đáy ở y = 0
function rbox(w, h, d, r) {
  r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const x = w / 2 - r; const y = d / 2 - r; const s = new THREE.Shape(); const c = Math.min(r * 0.8, x, y);
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c); s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y);
  s.lineTo(-x + c, y); s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 2 });
  g.rotateX(-Math.PI / 2); g.translate(0, r, 0);
  return g;
}

// ---------- món đồ (gốc ở đáy) ----------
function pizzaGeo(baked) {
  const b = new Build();
  b.cyl(0.4, 0.38, 0.07, baked ? C.crust : C.dough, 0, 0, 0, 18);
  b.add(new THREE.TorusGeometry(0.37, 0.045, 6, 18), baked ? C.crust : C.dough, 0, 0.07, 0, Math.PI / 2);
  b.cyl(0.34, 0.34, 0.03, baked ? C.cheese : C.sauce, 0, 0.065, 0, 18);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3; const r = i % 2 ? 0.22 : 0.14;
    b.cyl(0.062, 0.062, 0.022, baked ? C.pep : C.cheese, Math.cos(a) * r, 0.09, Math.sin(a) * r, 8);
  }
  b.box(0.08, 0.02, 0.05, C.basil, 0.04, 0.095, 0.02, 0.5, 0.008).box(0.08, 0.02, 0.05, C.basil, -0.2, 0.095, -0.12, 1.4, 0.008);
  return b.geo();
}
export const ITEM_H = { dough: 0.23, raw: 0.115, pizza: 0.115, trash: 0.16, coin: 0.075 };
export function itemGeos() {
  const dough = new THREE.SphereGeometry(0.27, 12, 8); dough.scale(1, 0.5, 1);
  return {
    dough: new Build().add(dough, C.dough, 0, 0.125, 0).geo(),
    raw: pizzaGeo(false), pizza: pizzaGeo(true),
    trash: new Build().cyl(0.36, 0.26, 0.05, C.white, 0, 0, 0, 14).box(0.22, 0.07, 0.15, C.crust, 0.05, 0.05, 0.04, 0.6, 0.02).box(0.16, 0.08, 0.14, 0xe9e2d6, -0.12, 0.05, -0.06, 1.1, 0.03).geo(),
    coin: new Build().cyl(0.2, 0.2, 0.06, C.gold, 0, 0, 0, 14).cyl(0.13, 0.13, 0.012, C.goldD, 0, 0.057, 0, 12).geo(),
  };
}

// ---------- đồ đạc ----------
export function mixer() {
  const g = new THREE.Group();
  const b = new Build();
  b.box(2.9, 0.12, 1.8, C.steelD, 0, 0, 0);
  b.box(1.7, 0.75, 1.5, C.steel, -0.55, 0.1, 0).box(0.5, 1.5, 0.55, C.teal, -0.55, 0.8, -0.5, 0, 0.12).box(0.6, 0.42, 1.25, C.teal, -0.55, 1.75, -0.15, 0, 0.14);
  b.cyl(0.55, 0.38, 0.5, 0xe8eef1, -0.55, 0.83, 0.15, 18).cyl(0.46, 0.46, 0.04, C.dough, -0.55, 1.28, 0.15, 18);
  b.box(1.15, 0.65, 1.4, C.wood, 0.9, 0.1, 0); // khay bột
  b.box(0.34, 0.5, 0.3, C.white, -1.15, 0.84, 0.35, 0.2, 0.08).box(0.2, 0.14, 0.31, C.red, -1.15, 1, 0.35, 0.2, 0.02); // bao bột
  g.add(b.mesh());
  const hook = new Build().cyl(0.05, 0.05, 0.5, C.steelD, 0, -0.25, 0, 8).box(0.5, 0.08, 0.1, C.steelD, 0, -0.28, 0, 0, 0.03).mesh();
  hook.position.set(-0.55, 1.6, 0.15); g.add(hook); g.userData.hook = hook;
  return g;
}
export function prep() {
  const b = new Build();
  b.box(2.8, 0.82, 1.5, C.woodL, 0, 0, 0).box(2.9, 0.12, 1.7, C.white, 0, 0.82, 0);
  b.box(0.9, 0.02, 0.9, 0xe9dcc0, 0.9, 0.935, 0, 0, 0.01);
  const bowls = [C.sauce, C.cheese, C.basil, C.pep];
  bowls.forEach((c, i) => { const x = -0.33 + (i % 2) * 0.34; const z = -0.5 + (i > 1 ? 0.34 : 0); b.cyl(0.16, 0.11, 0.14, C.steel, x, 0.94, z, 12).cyl(0.13, 0.13, 0.03, c, x, 1.06, z, 12); });
  b.cyl(0.07, 0.07, 0.6, C.wood, 0, 0.94, 0.5, 10);
  return b.mesh();
}
export function oven() {
  const g = new THREE.Group();
  const b = new Build();
  b.box(3.7, 0.85, 1.8, C.brickD, 0, 0, 0).box(3.7, 0.1, 1.85, 0xe8d3b5, 0, 0.83, 0);
  const dome = new THREE.SphereGeometry(0.92, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  b.add(dome, C.brick, 0, 0.92, -0.05);
  b.add(new THREE.TorusGeometry(0.45, 0.12, 6, 14, Math.PI), 0xe8d3b5, 0, 0.94, 0.76);
  b.cyl(0.2, 0.24, 0.9, C.brickD, 0, 1.7, -0.35, 12).cyl(0.27, 0.27, 0.12, C.dark, 0, 2.55, -0.35, 12);
  for (let i = 0; i < 5; i++) b.cyl(0.09, 0.09, 0.5, i % 2 ? C.wood : C.woodD, -0.6 + i * 0.3, 0.12 + (i % 2) * 0.05, 0.8, 8);
  g.add(b.mesh());
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x2a1410 }));
  mouth.position.set(0, 0.95, 0.86); g.add(mouth); g.userData.mouth = mouth;
  return g;
}
export function counter() {
  const b = new Build();
  b.box(3.1, 0.9, 0.95, C.red, 0, 0, 0).box(3.3, 0.13, 1.15, C.woodL, 0, 0.9, 0);
  for (let i = 0; i < 6; i++) b.box(0.26, 0.6, 0.04, C.cream, -1.3 + i * 0.52, 0.15, 0.48, 0, 0.015);
  b.box(0.55, 0.3, 0.45, C.dark, 1.15, 1.03, -0.1, 0, 0.06).box(0.46, 0.32, 0.07, 0x9fe0d8, 1.15, 1.3, 0.05, 0, 0.03); // máy tính tiền
  b.box(1.5, 0.03, 0.9, C.steel, -0.8, 1.02, 0, 0, 0.012);
  return b.mesh();
}
export function bin() {
  const b = new Build();
  b.box(0.95, 1, 0.95, C.teal, 0, 0, 0, 0, 0.1).box(1.05, 0.14, 1.05, 0x166660, 0, 1, 0, 0, 0.06).box(0.5, 0.03, 0.4, C.dark, 0, 1.13, 0, 0, 0.01);
  return b.mesh();
}
export function table() {
  const b = new Build();
  b.cyl(0.85, 0.82, 0.1, C.woodL, 0, 0.74, 0, 22).cyl(0.7, 0.7, 0.012, C.white, 0, 0.835, 0, 22).cyl(0.55, 0.55, 0.014, C.red, 0, 0.837, 0, 22).cyl(0.42, 0.42, 0.016, C.white, 0, 0.839, 0, 22);
  b.cyl(0.11, 0.11, 0.72, C.woodD, 0, 0.02, 0, 10).cyl(0.42, 0.48, 0.07, C.woodD, 0, 0, 0, 14);
  for (const [x, z] of [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]]) {
    const a = Math.atan2(-x, -z); const bx = x * 1.2; const bz = z * 1.2;
    b.cyl(0.32, 0.3, 0.09, C.red, x, 0.4, z, 14).cyl(0.07, 0.07, 0.4, C.woodD, x, 0, z, 8).cyl(0.22, 0.25, 0.04, C.woodD, x, 0, z, 12);
    b.box(0.55, 0.4, 0.08, C.wood, bx, 0.48, bz, a, 0.04);
  }
  return b.mesh();
}
export function belt(len) {
  const g = new THREE.Group();
  const b = new Build();
  b.box(len, 0.12, 0.9, C.dark, 0, 0.72, 0, 0, 0.04).box(len, 0.2, 0.09, C.teal, 0, 0.7, 0.47, 0, 0.03).box(len, 0.2, 0.09, C.teal, 0, 0.7, -0.47, 0, 0.03);
  for (let x = -len / 2 + 0.3; x < len / 2; x += Math.max(1.4, (len - 0.6) / Math.round((len - 0.6) / 1.6 || 1))) b.box(0.14, 0.72, 0.8, C.steelD, x, 0, 0, 0, 0.03);
  g.add(b.mesh());
  const slats = []; const s = new Build().box(0.07, 0.03, 0.82, 0x6b5f63, 0, 0, 0, 0, 0.01).geo();
  const n = Math.floor(len / 0.45); const im = new THREE.InstancedMesh(s, mat, n); im.frustumCulled = false;
  for (let i = 0; i < n; i++) slats.push(i * 0.45); g.add(im);
  const m4 = new THREE.Matrix4();
  g.userData.tick = (t) => { const o = (t * 1.8) % 0.45; slats.forEach((x, i) => im.setMatrixAt(i, m4.makeTranslation(-len / 2 + x + o, 0.83, 0))); im.instanceMatrix.needsUpdate = true; };
  g.userData.tick(0);
  return g;
}

// ---------- người ----------
const SHIRTS = [0x4d7fd0, 0xe0a030, 0x7a5bb5, 0x46a06b, 0xd86a8b, 0x50697d];
const HAIRS = [0x3b2a22, 0x6b3f22, 0x1f1b1e, 0xa8652e, 0x7d7571];
const SKINS = [0xf3bd94, 0xe3a274, 0xb97a50, 0xf7cfae];
const pick = (a, s) => a[Math.floor(s * 997) % a.length];
export function person(kind, seed) {
  const g = new THREE.Group(); const staff = kind !== 'customer';
  const skin = staff ? C.skin : pick(SKINS, seed); const hair = pick(HAIRS, seed * 3.1);
  const shirt = kind === 'player' ? C.white : staff ? C.teal : pick(SHIRTS, seed * 1.7);
  const pants = staff ? C.dark : pick([0x3d4b63, 0x6b5848, 0x2f3a3f], seed * 2.3);
  const b = new Build();
  b.cyl(0.21, 0.29, 0.5, shirt, 0, 0.34, 0, 14).ball(0.215, shirt, 0, 0.83, 0);
  if (staff) b.box(0.4, 0.4, 0.08, kind === 'player' ? C.red : C.cream, 0, 0.34, 0.235, 0, 0.03); // tạp dề
  b.ball(0.29, skin, 0, 1.16, 0, 16);
  b.ball(0.035, 0x2a2024, -0.1, 1.18, 0.268, 8).ball(0.035, 0x2a2024, 0.1, 1.18, 0.268, 8).ball(0.045, skin, 0, 1.11, 0.295, 8);
  if (staff) {
    b.cyl(0.25, 0.25, 0.16, C.white, 0, 1.33, 0, 16).ball(0.2, C.white, 0.1, 1.56, 0).ball(0.2, C.white, -0.1, 1.56, 0.02).ball(0.19, C.white, 0, 1.6, -0.1);
    b.cyl(0.255, 0.255, 0.06, kind === 'player' ? C.red : C.teal, 0, 1.33, 0, 16);
    if (kind === 'player') b.box(0.14, 0.05, 0.05, 0x3b2a22, -0.07, 1.03, 0.26, 0.25, 0.02).box(0.14, 0.05, 0.05, 0x3b2a22, 0.07, 1.03, 0.26, -0.25, 0.02);
    else b.add(new THREE.SphereGeometry(0.3, 14, 8, 0, 6.3, 1.2, 1), hair, 0, 1.17, -0.03);
  } else {
    b.add(new THREE.SphereGeometry(0.315, 14, 8, 0, 6.3, 0, 1.35), hair, 0, 1.19, -0.03, -0.35);
    if (seed > 0.5) b.ball(0.13, hair, 0, 1.36, -0.24); // búi tóc
  }
  g.add(b.mesh());
  const limb = (x, y, w, h, c, hand) => {
    const l = new Build().box(w, h, w, c, 0, -h, 0, 0, 0.05); if (hand) l.ball(0.075, skin, 0, -h, 0, 8); else l.box(w + 0.02, 0.1, w + 0.1, 0x2a2024, 0, -h, 0.04, 0, 0.03);
    const m = l.mesh(); m.position.set(x, y, 0); g.add(m); return m;
  };
  g.userData = { legs: [limb(-0.12, 0.4, 0.16, 0.4, pants), limb(0.12, 0.4, 0.16, 0.4, pants)], arms: [limb(-0.28, 0.82, 0.13, 0.36, shirt, 1), limb(0.28, 0.82, 0.13, 0.36, shirt, 1)] };
  return g;
}

// ---------- mặt bằng ----------
export function floor(x0, x1, z0, z1, split) {
  const b = new Build();
  b.box(x1 - x0, 0.3, z1 - z0, C.woodD, (x0 + x1) / 2, -0.32, (z0 + z1) / 2, 0, 0.05);
  for (let x = x0, i = 0; x < x1; x++, i++) for (let z = z0, j = 0; z < z1 - 0.01; z++, j++) {
    const d = Math.min(1, z1 - z); const odd = (i + j) % 2;
    const col = split === 'yard' ? (odd ? 0xd9b48a : 0xcfa678) : z < split ? (odd ? C.kitchen : C.kitchenB) : (odd ? C.tile : C.tileB);
    const pg = new THREE.PlaneGeometry(1, d); b.add(pg, col, x + 0.5, 0, z + d / 2, -Math.PI / 2);
  }
  return b.mesh(false);
}
export function walls() {
  const b = new Build();
  b.box(22.4, 2.3, 0.3, C.wall, 1, 0, -9.15, 0, 0.04).box(22.5, 0.16, 0.42, C.red, 1, 2.3, -9.15, 0, 0.05).box(22.3, 0.5, 0.06, C.teal, 1, 0, -8.98, 0, 0.02);
  b.box(0.3, 2.3, 17.6, C.wall, -10.15, 0, -0.35, 0, 0.04).box(0.42, 0.16, 17.7, C.red, -10.15, 2.3, -0.35, 0, 0.05).box(0.06, 0.5, 17.4, C.teal, -9.98, 0, -0.35, 0, 0.02);
  // cửa sổ + tranh trên tường trái, kệ trên tường bếp
  for (const z of [-5.6, 3.4, 6.6]) b.box(0.08, 1.1, 1.7, C.white, -9.98, 0.85, z, 0, 0.03).box(0.1, 0.9, 0.7, 0x9fd8ea, -9.96, 0.95, z - 0.38, 0, 0.02).box(0.1, 0.9, 0.7, 0x9fd8ea, -9.96, 0.95, z + 0.38, 0, 0.02);
  for (const x of [-7.5, -3.5, 4]) {
    b.box(2.4, 0.08, 0.4, C.wood, x, 1.5, -8.82, 0, 0.03);
    [C.sauce, C.basil, C.cheese, C.white].forEach((c, i) => b.cyl(0.13, 0.13, 0.32, c, x - 0.85 + i * 0.55, 1.58, -8.8, 10).cyl(0.1, 0.1, 0.06, C.dark, x - 0.85 + i * 0.55, 1.9, -8.8, 10));
  }
  return b.mesh();
}
export function plant(s = 1) {
  const b = new Build();
  b.cyl(0.32, 0.24, 0.45, C.brick, 0, 0, 0, 12).ball(0.42, 0x4f9a4c, 0, 0.8, 0, 9).ball(0.3, 0x68b35e, 0.22, 1.1, 0.1, 8).ball(0.28, 0x3f8742, -0.2, 1.08, -0.1, 8);
  const m = b.mesh(); m.scale.setScalar(s); return m;
}
export function tree(s = 1) {
  const b = new Build();
  b.cyl(0.16, 0.24, 1.2, C.woodD, 0, 0, 0, 8).ball(1, 0x5ea653, 0, 1.9, 0, 9).ball(0.75, 0x74bb62, 0.45, 2.5, 0.2, 8).ball(0.7, 0x4c9148, -0.5, 2.3, -0.2, 8);
  const m = b.mesh(); m.scale.setScalar(s); return m;
}
export function fence(len) {
  const b = new Build(); b.box(len, 0.1, 0.08, C.white, 0, 0.62, 0, 0, 0.03).box(len, 0.1, 0.08, C.white, 0, 0.3, 0, 0, 0.03);
  for (let x = -len / 2; x <= len / 2 + 0.01; x += len / Math.round(len)) b.box(0.14, 0.85, 0.12, C.white, x, 0, 0, 0, 0.04);
  return b.mesh();
}
