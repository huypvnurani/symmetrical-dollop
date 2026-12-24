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
// Màu nhân theo loại bánh: cà chua, phô mai, xúc xích, hải sản, thập cẩm
const TOPS = [[C.sauce, 0xe8553a], [C.cheese, 0xffe08a], [C.pep, C.pep], [0xf08a6a, 0xf4f1ea], [C.pep, 0x3a3a2e, 0x4fa04a, 0xc9a26b]];
export function pizzaGeo(baked, tier = 2) {
  const b = new Build();
  b.cyl(0.4, 0.38, 0.07, baked ? C.crust : C.dough, 0, 0, 0, 18);
  b.add(new THREE.TorusGeometry(0.37, 0.045, 6, 18), baked ? C.crust : C.dough, 0, 0.07, 0, Math.PI / 2);
  b.cyl(0.34, 0.34, 0.03, baked ? (tier === 0 ? 0xe2683f : C.cheese) : C.sauce, 0, 0.065, 0, 18);
  const tops = TOPS[tier] || TOPS[2]; const n = tier === 1 ? 9 : tier >= 3 ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n + 0.3; const r = i % 2 ? 0.22 : 0.13;
    const col = baked ? tops[i % tops.length] : C.cheese;
    if (tier === 3 && baked && i % 2) b.add(new THREE.TorusGeometry(0.05, 0.02, 5, 10), col, Math.cos(a) * r, 0.095, Math.sin(a) * r, Math.PI / 2);
    else b.cyl(tier === 1 ? 0.05 : 0.062, tier === 1 ? 0.05 : 0.062, 0.022, col, Math.cos(a) * r, 0.09, Math.sin(a) * r, 8);
  }
  b.box(0.08, 0.02, 0.05, C.basil, 0.04, 0.095, 0.02, 0.5, 0.008).box(0.08, 0.02, 0.05, C.basil, -0.2, 0.095, -0.12, 1.4, 0.008);
  return b.geo();
}
export const ITEM_H = { dough: 0.23, raw: 0.115, pizza: 0.115, trash: 0.16, coin: 0.075, drink: 0.36, icecream: 0.36, chicken: 0.24, wheat: 0.2, flour: 0.28,
  tomato: 0.2, grass: 0.2, milk: 0.34, sauce: 0.3, cheese: 0.2, cold: 0.32, mush: 0.24, egg: 0.22, garlic: 0.16, coconut: 0.38, fruitice: 0.36, cocoa: 0.3,
  coffee: 0.34, lotustea: 0.24, smoothie: 0.4, pumpkin: 0.18, tiramisu: 0.2, skewer: 0.16, lava: 0.24, deluxe: 0.125, juice2: 0.4, shake2: 0.42, macc2: 0.36 };
export function itemGeos() {
  const dough = new THREE.SphereGeometry(0.27, 12, 8); dough.scale(1, 0.5, 1);
  return {
    dough: new Build().add(dough, C.dough, 0, 0.125, 0).geo(),
    raw: pizzaGeo(false), pizza: pizzaGeo(true),
    trash: new Build().cyl(0.36, 0.26, 0.05, C.white, 0, 0, 0, 14).box(0.22, 0.07, 0.15, C.crust, 0.05, 0.05, 0.04, 0.6, 0.02).box(0.16, 0.08, 0.14, 0xe9e2d6, -0.12, 0.05, -0.06, 1.1, 0.03).geo(),
    coin: new Build().cyl(0.2, 0.2, 0.06, C.gold, 0, 0, 0, 14).cyl(0.13, 0.13, 0.012, C.goldD, 0, 0.057, 0, 12).geo(),
    drink: new Build().cyl(0.15, 0.11, 0.3, 0xe8453a, 0, 0, 0, 12).cyl(0.155, 0.155, 0.05, C.white, 0, 0.3, 0, 12).box(0.035, 0.3, 0.035, C.white, 0.04, 0.3, 0, 0, 0.01).box(0.2, 0.06, 0.02, C.white, 0, 0.12, 0.13, 0, 0.01).geo(),
    icecream: new Build().cyl(0.15, 0.06, 0.24, 0xd9a35b, 0, 0, 0, 10).ball(0.15, 0xffc6d9, 0, 0.27, 0, 10).ball(0.12, 0xfff3d6, 0, 0.36, 0, 10).ball(0.04, C.red, 0, 0.47, 0, 6).geo(),
    chicken: new Build().box(0.42, 0.2, 0.32, C.red, 0, 0, 0, 0, 0.03).box(0.44, 0.04, 0.34, C.white, 0, 0.08, 0, 0, 0.01).ball(0.09, 0xc4762a, -0.08, 0.24, 0, 8).ball(0.09, 0xb5651f, 0.09, 0.23, 0.04, 8).ball(0.08, 0xd08a3a, 0.02, 0.27, -0.06, 8).geo(),
    wheat: new Build().cyl(0.09, 0.12, 0.42, 0xe3b94f, 0, 0, 0, 8).box(0.36, 0.06, 0.14, 0xb98a2e, 0, 0.16, 0, 0, 0.02).ball(0.13, 0xf0cf6a, 0, 0.4, 0, 8).geo(),
    flour: new Build().box(0.5, 0.26, 0.36, C.white, 0, 0, 0, 0, 0.1).box(0.3, 0.1, 0.37, C.red, 0, 0.08, 0, 0, 0.02).geo(),
    // Nông sản + nguyên liệu topping
    tomato: new Build().box(0.46, 0.12, 0.34, C.woodL, 0, 0, 0, 0, 0.03).ball(0.1, 0xe8453a, -0.11, 0.17, 0, 8).ball(0.1, 0xd93a2f, 0.11, 0.17, 0.03, 8).ball(0.1, 0xf0553f, 0, 0.17, -0.08, 8).ball(0.03, 0x3f8a3a, 0, 0.28, -0.08, 5).geo(),
    milk: new Build().cyl(0.14, 0.16, 0.26, 0xf4f6f8, 0, 0, 0, 12).cyl(0.08, 0.14, 0.06, 0xf4f6f8, 0, 0.26, 0, 12).cyl(0.085, 0.085, 0.04, 0x4d8fd0, 0, 0.31, 0, 10).box(0.22, 0.08, 0.02, 0x4d8fd0, 0, 0.1, 0.15, 0, 0.01).geo(),
    grass: new Build().cyl(0.2, 0.22, 0.12, 0x9a7a3a, 0, 0, 0, 10).add(new THREE.ConeGeometry(0.2, 0.18, 8), 0x7cbf4a, 0, 0.21, 0).box(0.42, 0.03, 0.05, 0x6b4a2e, 0, 0.06, 0, 0, 0.01).geo(),
    sauce: new Build().cyl(0.13, 0.13, 0.26, 0xcf3a24, 0, 0, 0, 12).cyl(0.14, 0.14, 0.05, C.white, 0, 0.25, 0, 12).box(0.2, 0.1, 0.02, 0xfff1d6, 0, 0.09, 0.13, 0, 0.01).geo(),
    cheese: new Build().add(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 3), 0xffcf4d, 0, 0.09, 0, 0, 0.5, 0).ball(0.04, 0xe6a92f, 0.05, 0.18, 0.02, 6).ball(0.03, 0xe6a92f, -0.08, 0.18, -0.04, 6).geo(),
    cold: new Build().box(0.5, 0.28, 0.38, 0x4d8fd0, 0, 0, 0, 0, 0.04).box(0.52, 0.05, 0.4, C.white, 0, 0.26, 0, 0, 0.02).box(0.22, 0.08, 0.02, C.white, 0, 0.12, 0.19, 0, 0.01).geo(),
    // Rổ nấm: rổ mây + 3 cây nấm mũ nâu
    mush: new Build().cyl(0.24, 0.18, 0.12, C.woodL, 0, 0, 0, 10).cyl(0.035, 0.04, 0.1, 0xf3ead8, -0.09, 0.1, 0, 6).add(new THREE.SphereGeometry(0.09, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a5a34, -0.09, 0.19, 0)
      .cyl(0.035, 0.04, 0.12, 0xf3ead8, 0.08, 0.1, 0.04, 6).add(new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xb36b3c, 0.08, 0.21, 0.04)
      .cyl(0.03, 0.035, 0.08, 0xf3ead8, 0.01, 0.1, -0.1, 6).add(new THREE.SphereGeometry(0.075, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a4a2a, 0.01, 0.17, -0.1).geo(),
    // Rổ trứng: rổ mây + 4 quả trứng
    egg: new Build().cyl(0.24, 0.18, 0.12, C.woodL, 0, 0, 0, 10).ball(0.07, 0xfff6e6, -0.08, 0.15, 0.04, 8).ball(0.07, 0xf3dcc0, 0.08, 0.15, 0.05, 8).ball(0.07, 0xfff6e6, 0.02, 0.15, -0.09, 8).ball(0.065, 0xf3dcc0, -0.04, 0.22, -0.01, 8).geo(),
    garlic: new Build().box(0.44, 0.12, 0.18, 0xe0a050, 0, 0, 0, 0, 0.06).box(0.38, 0.03, 0.16, 0x8fb84a, 0, 0.11, 0, 0, 0.01).geo(),
    coconut: new Build().ball(0.17, 0x8a5a2e, 0, 0.16, 0, 10).cyl(0.13, 0.13, 0.04, 0xfff8ea, 0, 0.28, 0, 10).box(0.025, 0.3, 0.025, 0xff6b8a, 0.05, 0.28, 0, 0, 0.01).geo(),
    fruitice: new Build().cyl(0.15, 0.08, 0.2, C.white, 0, 0, 0, 10).ball(0.13, 0xff8a3d, -0.05, 0.25, 0, 8).ball(0.12, 0x7cc94a, 0.07, 0.26, 0.03, 8).ball(0.04, C.red, 0, 0.36, 0, 6).geo(),
    cocoa: new Build().cyl(0.14, 0.12, 0.24, 0xf4f1ea, 0, 0, 0, 12).cyl(0.12, 0.12, 0.02, 0x5a3420, 0, 0.23, 0, 12).ball(0.05, C.white, 0.02, 0.26, 0, 6).geo(),
    // Món cấp 7–10
    coffee: new Build().cyl(0.12, 0.1, 0.18, 0x5a3420, 0, 0, 0, 12).cyl(0.125, 0.12, 0.1, 0xe8cfa8, 0, 0.18, 0, 12).box(0.025, 0.2, 0.025, C.white, 0.05, 0.2, 0, 0, 0.01).geo(),
    lotustea: new Build().cyl(0.18, 0.18, 0.03, C.white, 0, 0, 0, 12).cyl(0.12, 0.09, 0.15, 0xf4f1ea, 0, 0.03, 0, 12).cyl(0.11, 0.11, 0.01, 0xc8b04a, 0, 0.17, 0, 12).ball(0.04, 0xf28ab2, 0.12, 0.06, 0.1, 6).geo(),
    smoothie: new Build().cyl(0.13, 0.1, 0.28, 0xffb52e, 0, 0, 0, 12).ball(0.11, 0xfff3d6, 0, 0.29, 0, 10).box(0.025, 0.3, 0.025, 0x7cc94a, 0.05, 0.22, 0, 0, 0.01).ball(0.04, 0xff8a3d, -0.06, 0.37, 0.03, 6).geo(),
    pumpkin: new Build().cyl(0.19, 0.11, 0.14, 0xf4f1ea, 0, 0, 0, 12).cyl(0.175, 0.175, 0.02, 0xf08a24, 0, 0.12, 0, 12).ball(0.035, 0xfff3d6, 0.03, 0.14, 0.02, 6).box(0.08, 0.01, 0.04, C.basil, -0.06, 0.14, -0.05, 0.5, 0.005).geo(),
    tiramisu: new Build().box(0.36, 0.05, 0.3, 0xe9d8b4, 0, 0, 0, 0, 0.02).box(0.36, 0.04, 0.3, 0x6b3f22, 0, 0.05, 0, 0, 0.01).box(0.36, 0.06, 0.3, 0xf4ead2, 0, 0.09, 0, 0, 0.02).box(0.36, 0.03, 0.3, 0x5a3420, 0, 0.15, 0, 0, 0.01).geo(),
    skewer: new Build().box(0.48, 0.03, 0.22, C.white, 0, 0, 0, 0, 0.01).box(0.5, 0.02, 0.02, C.woodL, 0, 0.07, 0, 0, 0.005)
      .ball(0.05, 0x8a4a2a, -0.15, 0.08, 0, 7).ball(0.045, C.red, -0.05, 0.08, 0, 7).ball(0.05, 0x8a4a2a, 0.05, 0.08, 0, 7).ball(0.045, 0x7cc94a, 0.15, 0.08, 0, 7).geo(),
    // Tầng 2: Pizza Thượng Hạng (viền vàng, lá thơm, đĩa đen) + 3 món Skybar
    deluxe: new Build().cyl(0.43, 0.4, 0.03, 0x2a2228, 0, 0, 0, 18).cyl(0.38, 0.37, 0.06, C.crust, 0, 0.03, 0, 18).add(new THREE.TorusGeometry(0.355, 0.045, 6, 18), C.gold, 0, 0.09, 0, Math.PI / 2).cyl(0.32, 0.32, 0.03, 0xffe08a, 0, 0.08, 0, 18)
      .ball(0.06, C.sauce, 0.14, 0.12, 0.08, 7).ball(0.06, C.sauce, -0.15, 0.12, 0.04, 7).ball(0.06, 0xf4f1ea, 0, 0.12, -0.16, 7).box(0.12, 0.02, 0.06, C.basil, -0.02, 0.115, 0.03, 0.6, 0.008).box(0.1, 0.02, 0.05, C.basil, 0.1, 0.115, -0.1, 1.8, 0.008).geo(),
    juice2: new Build().cyl(0.09, 0.1, 0.02, 0xdfeef5, 0, 0, 0, 12).cyl(0.02, 0.02, 0.14, 0xdfeef5, 0, 0.02, 0, 6).cyl(0.16, 0.05, 0.16, 0xe8453a, 0, 0.15, 0, 14).box(0.02, 0.24, 0.02, C.basil, 0.06, 0.25, 0, 0, 0.005).ball(0.05, 0xff6b5a, -0.12, 0.33, 0, 7).geo(),
    shake2: new Build().cyl(0.13, 0.09, 0.28, 0xffc6d9, 0, 0, 0, 12).cyl(0.14, 0.13, 0.03, C.white, 0, 0.27, 0, 12).ball(0.12, 0xfff8ee, 0, 0.32, 0, 9).ball(0.04, C.red, 0, 0.45, 0, 6).box(0.025, 0.26, 0.025, 0x3b82c4, 0.07, 0.3, 0, 0, 0.005).geo(),
    macc2: new Build().cyl(0.13, 0.1, 0.2, 0xb07a4a, 0, 0, 0, 12).cyl(0.135, 0.13, 0.08, 0xfff3d6, 0, 0.2, 0, 12).cyl(0.1, 0.1, 0.01, 0xffcf4d, 0, 0.28, 0, 10).box(0.03, 0.24, 0.03, C.dark, 0.05, 0.22, 0, 0, 0.005).geo(),
    lava: new Build().cyl(0.18, 0.18, 0.03, C.white, 0, 0, 0, 12).cyl(0.1, 0.12, 0.13, 0x4a2a18, 0, 0.03, 0, 12).cyl(0.07, 0.1, 0.02, 0x6b3a1f, 0, 0.16, 0, 10).ball(0.04, C.red, 0.03, 0.2, 0, 6).geo(),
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
// Bàn ngoài sân theo bản đồ: 'beach' = bàn nhựa + dù che nắng + ghế bãi biển, 'camp' = bàn gỗ cắm trại + ghế gốc cây + đèn bão
export function table(kind) {
  const b = new Build();
  if (kind === 'beach') {
    b.cyl(0.8, 0.8, 0.06, C.white, 0, 0.74, 0, 22).cyl(0.06, 0.06, 0.74, C.steel, 0, 0, 0, 8).cyl(0.04, 0.04, 2.1, C.white, 0, 0.8, 0, 6);
    const ring = [0xff6b8a, C.white, 0x2f8fc4, C.white];
    for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.45, 0.55, 3, 1, true, i * Math.PI / 4, Math.PI / 4), ring[i % 4], 0, 2.62, 0);
    for (const [x, z] of [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]]) {
      const a = Math.atan2(-x, -z);
      b.box(0.6, 0.08, 0.6, 0x2f8fc4, x, 0.36, z, a, 0.04).box(0.6, 0.5, 0.07, 0x2f8fc4, x * 1.22, 0.4, z * 1.22, a, 0.03).cyl(0.03, 0.03, 0.36, C.white, x, 0, z, 6);
    }
    return b.mesh();
  }
  if (kind === 'camp') {
    b.box(1.6, 0.08, 1.6, C.wood, 0, 0.72, 0, 0, 0.02);
    for (const [x, z] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) b.box(0.12, 0.72, 0.12, C.woodD, x, 0, z, 0, 0.01);
    for (const [x, z] of [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]]) b.cyl(0.26, 0.3, 0.42, C.woodD, x, 0, z, 10).cyl(0.26, 0.26, 0.02, C.woodL, x, 0.42, z, 10);
    b.cyl(0.1, 0.12, 0.26, C.dark, 0.45, 0.8, -0.45, 8).cyl(0.07, 0.07, 0.14, 0xffc86b, 0.45, 0.88, -0.45, 8);
    return b.mesh();
  }
  b.cyl(0.85, 0.82, 0.1, C.woodL, 0, 0.74, 0, 22).cyl(0.7, 0.7, 0.012, C.white, 0, 0.835, 0, 22).cyl(0.55, 0.55, 0.014, C.red, 0, 0.837, 0, 22).cyl(0.42, 0.42, 0.016, C.white, 0, 0.839, 0, 22);
  b.cyl(0.11, 0.11, 0.72, C.woodD, 0, 0.02, 0, 10).cyl(0.42, 0.48, 0.07, C.woodD, 0, 0, 0, 14);
  for (const [x, z] of [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]]) {
    const a = Math.atan2(-x, -z); const bx = x * 1.2; const bz = z * 1.2;
    b.cyl(0.32, 0.3, 0.09, C.red, x, 0.4, z, 14).cyl(0.07, 0.07, 0.4, C.woodD, x, 0, z, 8).cyl(0.22, 0.25, 0.04, C.woodD, x, 0, z, 12);
    b.box(0.55, 0.4, 0.08, C.wood, bx, 0.48, bz, a, 0.04);
  }
  return b.mesh();
}
// ---------- trang trí ----------
// Tranh treo tường (mặt tranh quay theo +x khi ry = 0): khung gỗ + phong cảnh đơn giản
const ART = [[0x8fd3f0, 0x5aa04a, 0xffd23f], [0xf7c59f, 0xe2513c, 0xfff1d6], [0x2f3a66, 0x6bd3ff, 0xfff4b0]];
export function painting(seed = 0) {
  const [sky, land, sun] = ART[seed % ART.length]; const b = new Build();
  b.box(0.08, 0.95, 1.25, C.woodD, 0, 0, 0, 0, 0.02).box(0.04, 0.75, 1.05, sky, 0.04, 0.1, 0, 0, 0.005).box(0.045, 0.3, 1.05, land, 0.045, 0.1, 0, 0, 0.005).ball(0.11, sun, 0.07, 0.62, 0.25, 10);
  return b.mesh(false);
}
// Khăn trải bàn ca-rô phủ mặt bàn tròn
export function tablecloth() {
  const b = new Build(); b.cyl(0.93, 0.96, 0.16, 0xfff6e8, 0, 0.7, 0, 22).cyl(0.94, 0.94, 0.012, 0xe2513c, 0, 0.862, 0, 22).cyl(0.72, 0.72, 0.014, 0xfff6e8, 0, 0.865, 0, 22).cyl(0.14, 0.12, 0.2, C.white, 0, 0.87, 0, 10).ball(0.08, 0xff6b8a, 0, 1.12, 0, 8);
  return b.mesh(false);
}
// Bể cá dài theo trục z, có tủ đỡ
export function fishTank() {
  const g = new THREE.Group(); const b = new Build();
  b.box(0.55, 0.7, 1.5, C.woodD, 0, 0, 0, 0, 0.04).box(0.5, 0.06, 1.44, 0xd9c79a, 0, 0.72, 0, 0, 0.01).box(0.58, 0.08, 1.54, C.dark, 0, 1.38, 0, 0, 0.01);
  b.cyl(0.03, 0.03, 0.35, 0x3f9a4a, 0, 0.74, -0.45, 6).cyl(0.03, 0.03, 0.45, 0x3f9a4a, 0.05, 0.74, 0.4, 6);
  g.add(b.mesh(false));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 1.46), new THREE.MeshLambertMaterial({ color: 0x6fd0ea, transparent: true, opacity: 0.45 }));
  glass.position.y = 1.08; g.add(glass);
  const fish = []; for (const [c, y] of [[0xff8c2e, 1.0], [0xffd23f, 1.2], [0xff6b8a, 0.9]]) { const f = new Build().ball(0.06, c, 0, 0, 0, 8).add(new THREE.ConeGeometry(0.05, 0.08, 6), c, 0, 0, -0.08, -Math.PI / 2).mesh(false); f.position.y = y; g.add(f); fish.push(f); }
  g.userData.fish = fish; return g;
}
// Đàn piano đứng, mặt phím quay theo +x
export function piano() {
  const b = new Build();
  b.box(0.55, 1.25, 1.5, 0x2a2228, 0, 0, 0, 0, 0.05).box(0.38, 0.08, 1.42, 0x2a2228, 0.42, 0.7, 0, 0, 0.02).box(0.3, 0.03, 1.36, C.white, 0.42, 0.78, 0, 0, 0.005);
  for (let i = 0; i < 9; i++) b.box(0.16, 0.04, 0.06, 0x111111, 0.36, 0.8, -0.6 + i * 0.15, 0, 0.005);
  b.box(0.5, 0.45, 0.8, 0x2a2228, 1.05, 0, 0, 0, 0.04).box(0.06, 0.3, 0.4, C.white, -0.28, 0.85, 0.3, 0, 0.01);
  for (const z of [-0.6, 0.6]) b.box(0.08, 0.7, 0.08, 0x2a2228, 0.55, 0, z, 0, 0.01);
  return b.mesh();
}
// Đài phun nước: bể tròn 2 tầng, tia nước nhấp nháy (userData.jet)
export function fountain() {
  const g = new THREE.Group(); const b = new Build();
  b.cyl(0.95, 1.0, 0.4, 0xd9d2c3, 0, 0, 0, 24).cyl(0.82, 0.82, 0.02, 0x5cc4e0, 0, 0.36, 0, 24).cyl(0.12, 0.16, 0.8, 0xd9d2c3, 0, 0.36, 0, 12).cyl(0.42, 0.3, 0.14, 0xd9d2c3, 0, 1.1, 0, 18).cyl(0.36, 0.36, 0.02, 0x5cc4e0, 0, 1.2, 0, 18);
  g.add(b.mesh());
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xbfeaf6, transparent: true, opacity: 0.7 }));
  jet.rotation.x = Math.PI; jet.position.y = 1.52; g.add(jet); g.userData.jet = jet; return g;
}
// Màu sàn phòng ăn theo kiểu sàn đã chọn (0 = ca-rô theo bản đồ)
export const FLOOR_STYLES = [null, { tile: 0xc98f55, tileB: 0xb07a45, plank: true }, { tile: 0xf4f1ea, tileB: 0xdcd6ca }, { tile: 0x6fb3b0, tileB: 0xf3e6c9 }];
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
const OUTFIT = { shipper: C.red, waiter: 0x2b2b33, farmer: 0x6f8f3a, guard: 0x2f5d9c, mascot: C.red, stocker: 0x3f6fa8, vipwaiter: 0x5b2a7a, bartender: 0xf4f1ea, grillchef: 0x2a2228 };
// Đồng phục người trên xe ưu tiên (person(..., vip = 'police' | 'fire' | 'medic'))
const UNIFORM = {
  police: { shirt: 0x2f4f8f, pants: 0x1f2f55, hat: (b) => b.cyl(0.3, 0.27, 0.14, 0x1f2f55, 0, 1.36, -0.02, 16).box(0.36, 0.04, 0.2, 0x111111, 0, 1.36, 0.22, 0, 0.02).ball(0.05, 0xffd23f, 0, 1.46, 0.25, 8) },
  fire: { shirt: 0x3b3a36, pants: 0x3b3a36, hat: (b) => b.ball(0.32, 0xd9302b, 0, 1.27, -0.04, 14).box(0.5, 0.04, 0.5, 0xd9302b, 0, 1.25, -0.02, 0, 0.04).box(0.44, 0.08, 0.06, 0xffd23f, 0, 0.45, 0.23, 0, 0.01) },
  medic: { shirt: 0xf4f4f0, pants: 0x3a7d6a, hat: (b) => b.cyl(0.28, 0.3, 0.1, 0xf4f4f0, 0, 1.37, -0.02, 16).box(0.18, 0.05, 0.05, 0xe2382e, 0, 0.62, 0.23, 0, 0.01).box(0.05, 0.18, 0.05, 0xe2382e, 0, 0.55, 0.23, 0, 0.01) },
};
export function person(kind, seed, vip) {
  // vip = true (khách VIP), 'critic' (nhà phê bình: nón nồi + kính), 'tour' (khách du lịch: mũ vàng)
  const critic = vip === 'critic'; const tour = vip === 'tour'; const uni = UNIFORM[vip]; if (critic || tour || uni) vip = false;
  const g = new THREE.Group(); const cook = ['player', 'cashier', 'chef', 'runner', 'cleaner'].includes(kind);
  const skin = cook ? C.skin : pick(SKINS, seed); const hair = pick(HAIRS, seed * 3.1);
  const shirt = uni ? uni.shirt : vip ? 0x2a2a35 : kind === 'player' ? C.white : cook ? C.teal : OUTFIT[kind] || pick(SHIRTS, seed * 1.7);
  const pants = uni ? uni.pants : cook || vip ? C.dark : kind === 'farmer' ? 0x5a6fa0 : pick([0x3d4b63, 0x6b5848, 0x2f3a3f], seed * 2.3);
  const staff = cook;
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
    if (seed > 0.5 && kind === 'customer') b.ball(0.13, hair, 0, 1.36, -0.24); // búi tóc
    if (critic) b.cyl(0.3, 0.32, 0.1, 0x7a2f52, 0, 1.4, -0.02, 16).ball(0.06, 0x7a2f52, 0, 1.5, -0.02, 8).box(0.46, 0.06, 0.04, 0x1f1b1e, 0, 1.19, 0.28, 0, 0.02).box(0.14, 0.1, 0.04, 0xbfe0f5, -0.1, 1.19, 0.3, 0, 0.03).box(0.14, 0.1, 0.04, 0xbfe0f5, 0.1, 1.19, 0.3, 0, 0.03);
    if (tour) b.ball(0.31, 0xffc22e, 0, 1.26, -0.04, 14).box(0.34, 0.04, 0.22, 0xffc22e, 0, 1.3, 0.24, 0, 0.02);
    if (uni) uni.hat(b);
    if (vip) b.cyl(0.24, 0.24, 0.05, C.goldD, 0, 1.4, 0, 14).cyl(0.17, 0.17, 0.3, C.gold, 0, 1.42, 0, 14).box(0.08, 0.3, 0.04, C.gold, 0, 0.45, 0.25, 0, 0.02);
    if (kind === 'farmer') b.cyl(0.46, 0.5, 0.04, 0xe8c873, 0, 1.38, 0, 16).cyl(0.2, 0.24, 0.2, 0xe8c873, 0, 1.4, 0, 12);
    if (kind === 'shipper') b.ball(0.31, C.red, 0, 1.27, -0.06, 14).box(0.46, 0.05, 0.12, C.white, 0, 1.36, 0.22, 0, 0.02); // mũ bảo hiểm
    if (kind === 'stocker') b.ball(0.31, 0xf2a93b, 0, 1.25, -0.04, 14).box(0.36, 0.04, 0.2, 0xf2a93b, 0, 1.3, 0.24, 0, 0.02).box(0.42, 0.3, 0.06, 0xf2c14e, 0, 0.2, 0.24, 0, 0.02); // mũ + yếm kho
    if (kind === 'guard') b.cyl(0.3, 0.3, 0.12, 0x23477a, 0, 1.38, 0, 14).box(0.3, 0.04, 0.2, C.dark, 0, 1.37, 0.24, 0, 0.02);
    if (kind === 'waiter') b.box(0.12, 0.08, 0.04, C.red, 0, 0.82, 0.22, 0, 0.02).box(0.38, 0.32, 0.06, C.white, 0, 0.18, 0.24, 0, 0.02);
    if (kind === 'vipwaiter' || kind === 'bartender') b.box(0.14, 0.08, 0.05, C.gold, 0, 0.82, 0.22, 0, 0.02).box(0.4, 0.34, 0.06, 0x2a2228, 0, 0.18, 0.24, 0, 0.02); // nơ vàng + tạp dề đen
    if (kind === 'grillchef') b.box(0.4, 0.4, 0.08, C.gold, 0, 0.34, 0.235, 0, 0.03).cyl(0.25, 0.25, 0.3, 0x2a2228, 0, 1.33, 0, 16).cyl(0.255, 0.255, 0.05, C.gold, 0, 1.33, 0, 16);
    if (kind === 'mascot') b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), C.crust, 0, 0.55, 0.3, Math.PI / 2).add(new THREE.CylinderGeometry(0.35, 0.35, 0.02, 16), C.cheese, 0, 0.55, 0.34, Math.PI / 2);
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
export function floor(x0, x1, z0, z1, split, T = {}) {
  const tile = T.tile || C.tile; const tileB = T.tileB || C.tileB; const kit = T.kitchen || C.kitchen; const kitB = T.kitchenB || C.kitchenB;
  const b = new Build();
  b.box(x1 - x0, 0.3, z1 - z0, C.woodD, (x0 + x1) / 2, -0.32, (z0 + z1) / 2, 0, 0.05);
  for (let x = x0, i = 0; x < x1; x++, i++) for (let z = z0, j = 0; z < z1 - 0.01; z++, j++) {
    const d = Math.min(1, z1 - z); const odd = T.plank && z >= split ? (j + (i >> 1)) % 2 : (i + j) % 2; // sàn gỗ: ván so le
    const col = split === 'yard' ? (odd ? T.yard || 0xd9b48a : T.yardB || 0xcfa678) : z < split ? (odd ? kit : kitB) : (odd ? tile : tileB);
    const pg = new THREE.PlaneGeometry(1, d); b.add(pg, col, x + 0.5, 0, z + d / 2, -Math.PI / 2);
  }
  return b.mesh(false);
}
export function walls(F, door, wall = C.wall, trim = C.red, base = C.teal, dz = 0) { // F = FLOOR, door = cửa sau trên tường trái, dz: tường sau lùi khi mở rộng bếp
  const b = new Build(); const w = F.x1 - F.x0; const xc = (F.x0 + F.x1) / 2; const zb = F.z0 + dz; const xl = F.x0;
  b.box(w + 0.4, 2.3, 0.3, wall, xc, 0, zb - 0.15, 0, 0.04).box(w + 0.5, 0.16, 0.42, trim, xc, 2.3, zb - 0.15, 0, 0.05).box(w + 0.3, 0.5, 0.06, base, xc, 0, zb + 0.02, 0, 0.02);
  // tường trái có cửa sau ra nông trại
  for (const [z0, z1] of [[zb - 0.3, door.z0], [door.z1, F.z1 + 0.2]]) {
    const L = z1 - z0; const zc = (z0 + z1) / 2;
    b.box(0.3, 2.3, L, wall, xl - 0.15, 0, zc, 0, 0.04).box(0.42, 0.16, L, trim, xl - 0.15, 2.3, zc, 0, 0.05).box(0.06, 0.5, L - 0.2, base, xl + 0.02, 0, zc, 0, 0.02);
  }
  b.box(0.42, 0.4, door.z1 - door.z0 + 0.2, trim, xl - 0.15, 1.9, (door.z0 + door.z1) / 2, 0, 0.05); // khung cửa
  // cửa sổ trên tường trái, kệ trên tường bếp
  for (const z of [-7.4, 4.6, 7.2]) b.box(0.08, 1.1, 1.7, C.white, xl + 0.02, 0.85, z, 0, 0.03).box(0.1, 0.9, 0.7, 0x9fd8ea, xl + 0.04, 0.95, z - 0.38, 0, 0.02).box(0.1, 0.9, 0.7, 0x9fd8ea, xl + 0.04, 0.95, z + 0.38, 0, 0.02);
  for (const x of [-10, -5.5, 7, 12]) {
    b.box(2.4, 0.08, 0.4, C.wood, x, 1.5, zb + 0.18, 0, 0.03);
    [C.sauce, C.basil, C.cheese, C.white].forEach((c, i) => b.cyl(0.13, 0.13, 0.32, c, x - 0.85 + i * 0.55, 1.58, zb + 0.2, 10).cyl(0.1, 0.1, 0.06, C.dark, x - 0.85 + i * 0.55, 1.9, zb + 0.2, 10));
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
  const m = b.mesh(); m.name = 'fence'; return m;
}

// ---------- máy mới, xe, trang trí ----------
const DISH_COL = { drink: [0xe8453a, 0x9fe0d8], icecream: [0xf7a8c4, 0xfff3d6], chicken: [0xe0a030, 0x8a5128],
  garlic: [0xd99a5b, 0x8fb84a], coconut: [0x6fbf5a, 0x8a5a2e], fruitice: [0xff8a3d, 0xfff3d6], cocoa: [0x6b3f2a, 0xf4f1ea],
  coffee: [0x3a2a24, 0xe8cfa8], lotustea: [0x6fa86a, 0xf28ab2], smoothie: [0xffb52e, 0x7cc94a], pumpkin: [0xc9673e, 0xf08a24],
  tiramisu: [0xe9d8b4, 0x6b3f22], skewer: [0x3a3033, 0xff7a2e], lava: [0x6b3a1f, 0xf4f1ea] };
export function sideMachine(id) {
  const [a, c] = DISH_COL[id]; const b = new Build();
  b.box(1.2, 0.95, 1.4, a, 0, 0, 0, 0, 0.08).box(0.2, 0.05, 1.3, C.steel, 0.55, 0.95, 0, 0, 0.02);
  if (id === 'drink') b.box(0.7, 1.1, 1.2, a, -0.2, 0.95, 0, 0, 0.1).box(0.06, 0.6, 0.9, c, 0.16, 1.2, 0, 0, 0.03).cyl(0.06, 0.06, 0.2, C.steelD, 0.25, 1.5, -0.3, 8).cyl(0.06, 0.06, 0.2, C.steelD, 0.25, 1.5, 0.3, 8);
  if (id === 'icecream') b.box(0.8, 0.5, 1.3, C.white, -0.15, 0.95, 0, 0, 0.1).ball(0.25, a, -0.2, 1.6, -0.3, 10).ball(0.25, c, -0.2, 1.6, 0.3, 10).cyl(0.2, 0.08, 0.4, 0xd9a35b, -0.2, 1.1, 0, 10);
  if (id === 'garlic') b.box(0.9, 0.45, 1.2, C.steelD, -0.1, 0.95, 0, 0, 0.06).box(0.7, 0.06, 1.0, 0xe0a050, -0.1, 1.4, 0, 0, 0.02).box(0.08, 0.9, 1.3, c, -0.55, 0.95, 0, 0, 0.03);
  if (id === 'coconut') b.box(0.8, 0.12, 1.2, C.wood, -0.15, 0.95, 0, 0, 0.03).ball(0.22, 0x8a5a2e, -0.2, 1.3, -0.35, 10).ball(0.22, 0x6fbf5a, -0.2, 1.3, 0.05, 10).ball(0.22, 0x8a5a2e, -0.2, 1.3, 0.42, 10);
  if (id === 'fruitice') b.box(0.8, 0.5, 1.3, C.white, -0.15, 0.95, 0, 0, 0.1).ball(0.22, a, -0.2, 1.6, -0.3, 10).ball(0.22, 0x7cc94a, -0.2, 1.6, 0.3, 10);
  if (id === 'cocoa') b.box(0.7, 1.0, 1.0, a, -0.2, 0.95, 0, 0, 0.1).cyl(0.06, 0.06, 0.2, C.steelD, 0.2, 1.45, 0, 8).box(0.06, 0.3, 0.7, c, 0.16, 1.3, 0, 0, 0.03);
  if (id === 'coffee') b.box(0.7, 0.85, 1.1, a, -0.2, 0.95, 0, 0, 0.1).box(0.06, 0.4, 0.8, c, 0.16, 1.25, 0, 0, 0.03).box(0.35, 0.08, 0.9, C.steelD, 0.05, 1.12, 0, 0, 0.03)
    .cyl(0.05, 0.05, 0.14, C.steel, 0.15, 0.98, -0.25, 8).cyl(0.05, 0.05, 0.14, C.steel, 0.15, 0.98, 0.25, 8).cyl(0.07, 0.06, 0.12, C.white, -0.25, 1.8, 0.3, 10);
  if (id === 'lotustea') b.box(0.8, 0.1, 1.2, C.wood, -0.15, 0.95, 0, 0, 0.03).ball(0.2, 0xf4f1ea, -0.2, 1.25, -0.25, 10).box(0.25, 0.04, 0.04, 0xf4f1ea, 0.05, 1.27, -0.25, 0, 0.01)
    .ball(0.06, 0x6fa86a, -0.2, 1.47, -0.25, 6).cyl(0.22, 0.24, 0.06, a, -0.2, 1.05, 0.3, 12).ball(0.1, c, -0.2, 1.17, 0.3, 8).ball(0.07, 0xffd1e0, -0.12, 1.2, 0.36, 6);
  if (id === 'smoothie') b.box(0.6, 0.25, 0.6, C.steelD, -0.2, 0.95, -0.25, 0, 0.05).cyl(0.17, 0.13, 0.5, 0xffd58a, -0.2, 1.2, -0.25, 12).cyl(0.18, 0.18, 0.05, C.dark, -0.2, 1.7, -0.25, 12)
    .ball(0.13, a, -0.25, 1.08, 0.3, 10).ball(0.12, 0xff8a3d, -0.1, 1.06, 0.45, 10).ball(0.05, c, -0.25, 1.22, 0.3, 6);
  if (id === 'pumpkin') b.cyl(0.4, 0.34, 0.45, C.steelD, -0.15, 0.95, -0.15, 14).cyl(0.37, 0.37, 0.03, c, -0.15, 1.37, -0.15, 14).box(0.05, 0.5, 0.05, C.wood, -0.05, 1.3, -0.1, 0, 0.01)
    .ball(0.2, c, -0.2, 1.12, 0.45, 10).box(0.05, 0.1, 0.05, 0x5a7a2e, -0.2, 1.28, 0.45, 0, 0.01);
  if (id === 'tiramisu') b.box(0.8, 0.55, 1.3, C.white, -0.15, 0.95, 0, 0, 0.1).box(0.06, 0.4, 1.1, 0xbfe0f5, 0.26, 1.02, 0, 0, 0.02)
    .box(0.5, 0.08, 0.45, a, -0.2, 1.5, -0.3, 0, 0.02).box(0.5, 0.05, 0.45, c, -0.2, 1.58, -0.3, 0, 0.01).box(0.5, 0.08, 0.45, a, -0.2, 1.5, 0.3, 0, 0.02).box(0.5, 0.05, 0.45, c, -0.2, 1.58, 0.3, 0, 0.01);
  if (id === 'skewer') { b.box(0.9, 0.3, 1.2, C.steelD, -0.1, 0.95, 0, 0, 0.05).box(0.7, 0.04, 1.0, c, -0.1, 1.24, 0, 0, 0.01);
    for (const z of [-0.3, 0, 0.3]) b.box(0.8, 0.03, 0.03, C.woodL, -0.1, 1.32, z, 0, 0.005).ball(0.06, 0x8a4a2a, -0.3, 1.34, z, 7).ball(0.055, C.red, -0.12, 1.34, z, 7).ball(0.06, 0x8a4a2a, 0.06, 1.34, z, 7); }
  if (id === 'lava') b.box(0.8, 0.5, 1.3, c, -0.15, 0.95, 0, 0, 0.1).box(0.06, 0.4, 1.1, 0xbfe0f5, 0.26, 1.02, 0, 0, 0.02)
    .cyl(0.14, 0.16, 0.2, a, -0.2, 1.45, -0.3, 12).cyl(0.14, 0.16, 0.2, a, -0.2, 1.45, 0.3, 12).ball(0.05, C.red, -0.2, 1.68, -0.3, 6).ball(0.05, C.red, -0.2, 1.68, 0.3, 6);
  if (id === 'chicken') b.box(0.9, 0.35, 1.2, C.steel, -0.1, 0.95, 0, 0, 0.05).box(0.7, 0.05, 1.0, 0xc4762a, -0.1, 1.28, 0, 0, 0.02).box(0.08, 0.9, 1.3, c, -0.55, 0.95, 0, 0, 0.03);
  return b.mesh();
}
export function shelf() {
  const b = new Build();
  b.box(1.3, 0.9, 1.9, C.woodL, 0, 0, 0, 0, 0.06).box(1.4, 0.1, 2, C.red, 0, 0.9, 0, 0, 0.03).box(0.1, 1.6, 1.9, C.red, 0.6, 0.9, 0, 0, 0.03);
  return b.mesh();
}
export function scooter(color = C.red) {
  const b = new Build();
  b.add(new THREE.TorusGeometry(0.22, 0.08, 6, 12), C.dark, 0, 0.3, -0.55, 0, Math.PI / 2).add(new THREE.TorusGeometry(0.22, 0.08, 6, 12), C.dark, 0, 0.3, 0.55, 0, Math.PI / 2);
  b.box(0.42, 0.35, 1.2, color, 0, 0.3, 0, 0, 0.12).box(0.4, 0.14, 0.6, C.dark, 0, 0.65, -0.2, 0, 0.06).box(0.2, 0.7, 0.18, color, 0, 0.3, 0.5, 0, 0.06).box(0.7, 0.06, 0.06, C.dark, 0, 1.0, 0.52, 0, 0.02);
  return b.mesh();
}
// Nhà dân trong khu dân cư: tường màu, mái dốc, cửa quay ra đường (hướng +z), bậc thềm
const HOUSE_COL = [[0xf2d7a6, 0xc0503c], [0xcfe3ef, 0x3f6f9a], [0xf3c6c0, 0x8a4f3a], [0xdfe9c8, 0x5a7d3a], [0xf6e7b0, 0x9a5b2e]];
export function house(seed = 0) {
  const [wall, roof] = HOUSE_COL[seed % HOUSE_COL.length]; const b = new Build();
  b.box(2.2, 1.5, 1.8, wall, 0, 0, 0, 0, 0.06);
  const r = new THREE.CylinderGeometry(1.35, 1.35, 2.4, 3, 1); r.rotateZ(Math.PI / 2); r.scale(1, 0.55, 1);
  b.add(r, roof, 0, 1.5 + 0.35, 0);
  b.box(0.55, 0.95, 0.06, 0x7a4a2e, 0.35, 0, 0.92, 0, 0.02).box(0.5, 0.45, 0.06, 0x9fd8ea, -0.5, 0.65, 0.92, 0, 0.02);
  b.box(0.8, 0.1, 0.5, 0xd9d2c3, 0.35, 0, 1.15, 0, 0.02).box(0.12, 0.7, 0.12, C.white, 0.95, 0, 1.35, 0, 0.02).box(0.26, 0.22, 0.2, C.red, 0.95, 0.7, 1.35, 0, 0.03);
  return b.mesh();
}
// Toà chung cư 4 tầng: tường kem, cửa sổ sáng, sảnh kính, mái phẳng có bồn nước
export function apartment(seed = 0) {
  const wall = [0xe9dcc4, 0xcfd8e3][seed % 2]; const b = new Build();
  b.box(2.8, 5, 2.2, wall, 0, 0, 0, 0, 0.06).box(3, 0.16, 2.4, 0x8a8f96, 0, 5, 0, 0, 0.02);
  for (let f = 0; f < 4; f++) for (const x of [-0.9, 0, 0.9]) if (f || x) b.box(0.5, 0.6, 0.05, (f + x * 2 + seed) % 3 ? 0xffe39a : 0x9fd8ea, x, 0.55 + f * 1.15, 1.12, 0, 0.02);
  b.box(0.9, 0.9, 0.06, 0x6fb3cf, 0, 0, 1.12, 0, 0.02).box(1.4, 0.08, 0.6, 0xc4553a, 0, 1.0, 1.35, 0, 0.02);
  b.cyl(0.32, 0.32, 0.6, 0x5a7d9a, 0.8, 5.16, -0.4, 10).box(0.5, 0.4, 0.5, 0x8a8f96, -0.8, 5.16, -0.3, 0, 0.03);
  return b.mesh();
}
// Đường ngang khu dân cư (vạch giữa) + vỉa hè 2 bên (mỗi bên rộng 1,6 m) có bó vỉa
// Ghim đơn hàng nổi trên nóc nhà
export function orderPin() {
  const b = new Build(); b.add(new THREE.ConeGeometry(0.28, 0.55, 12), C.red, 0, 0, 0, Math.PI, 0, 0).ball(0.34, C.red, 0, 0.4, 0, 12).ball(0.17, C.white, 0, 0.42, 0.2, 10);
  return b.mesh(false);
}
// Drone giao hàng: thân + 4 cánh quạt + thùng pizza treo dưới
export function drone() {
  const b = new Build(); b.box(0.6, 0.16, 0.6, C.white, 0, 0, 0, 0, 0.06).box(0.62, 0.05, 0.62, C.red, 0, 0.16, 0, 0, 0.02);
  for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) b.box(0.42, 0.04, 0.06, C.dark, x * 0.5, 0.08, z * 0.5, Math.atan2(z, x), 0.01).cyl(0.06, 0.06, 0.08, C.dark, x, 0.08, z, 8);
  b.box(0.5, 0.12, 0.5, 0xf4efe6, 0, -0.3, 0, 0, 0.03).box(0.02, 0.2, 0.02, C.dark, 0, -0.18, 0, 0, 0.005);
  const m = b.mesh();
  const rotors = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([x, z]) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.015, 14), new THREE.MeshLambertMaterial({ color: 0x9aa6ad, transparent: true, opacity: 0.55 })); r.position.set(x, 0.14, z); m.add(r); return r; });
  m.userData.rotors = rotors; return m;
}
export function dronePad() {
  const b = new Build(); b.cyl(0.7, 0.7, 0.05, 0x3a3f45, 0, -0.08, 0, 20).box(0.12, 0.02, 0.6, C.white, -0.18, -0.02, 0, 0, 0.005).box(0.12, 0.02, 0.6, C.white, 0.18, -0.02, 0, 0, 0.005).box(0.3, 0.02, 0.12, C.white, 0, -0.02, 0, 0, 0.005);
  return b.mesh(false);
}
export function deliveryBike() { // xe giao: thùng hàng phía sau + người giao ngồi lái
  const m = scooter(C.red); const box = new Build().box(0.55, 0.45, 0.55, C.white, 0, 0.72, -0.78, 0, 0.06).box(0.57, 0.12, 0.57, C.red, 0, 0.95, -0.78, 0, 0.03).mesh();
  const rider = person('shipper', 0.4); rider.position.set(0, 0.36, -0.2);
  const u = rider.userData; u.legs.forEach((l) => { l.rotation.x = -1.35; }); u.arms.forEach((a) => { a.rotation.x = -1.15; });
  const g = new THREE.Group(); g.add(m, box, rider); return g;
}
export function mill(reach = 4.5) { // reach: ống bột chạy tới x này (tính từ tâm cối)
  const g = new THREE.Group(); const b = new Build();
  b.cyl(0.85, 1.05, 2.4, 0xf1e4cc, 0, 0, 0, 10).add(new THREE.ConeGeometry(1.05, 1, 10), C.brick, 0, 2.9, 0).box(0.6, 0.9, 0.1, C.woodD, 0, 0, 1.0, 0, 0.04);
  b.box(0.7, 0.35, 0.5, C.wood, 0, 0, 1.25, 0, 0.04); // máng đổ lúa
  g.add(b.mesh());
  const pipe = new Build().cyl(0.13, 0.13, reach - 0.9, C.steel, 0, -(reach - 0.9) / 2, 0, 8).mesh(); pipe.rotation.z = Math.PI / 2; pipe.position.set((reach + 0.9) / 2, 1.7, 0.6); g.add(pipe);
  const blades = new Build(); for (let i = 0; i < 4; i++) blades.add(new THREE.BoxGeometry(0.28, 1.6, 0.05), C.white, Math.sin(i * Math.PI / 2) * 0.85, Math.cos(i * Math.PI / 2) * 0.85, 0, 0, 0, -i * Math.PI / 2);
  blades.cyl(0.14, 0.14, 0.2, C.woodD, 0, -0.1, 0, 8);
  const bm = blades.mesh(); bm.position.set(0, 2.6, 1.05); g.add(bm); g.userData.blades = bm;
  return g;
}
export function field(crop = 'w') { // ruộng 5 × 3.2: lúa mì, cà chua, cỏ cho bò hoặc nấm (khúc gỗ mọc nấm)
  const b = new Build();
  b.box(5, 0.12, 3.2, 0x8a5a33, 0, -0.06, 0, 0, 0.04);
  for (let x = -2.2; x <= 2.21; x += 0.55) for (let z = -1.3; z <= 1.31; z += 0.52) {
    const h = 0.55 + ((x * 7 + z * 13) % 0.2);
    if (crop === 't') { b.ball(0.22, 0x4f9a3a, x, 0.3, z, 7); b.ball(0.07, 0xe8453a, x + 0.12, 0.38, z + 0.1, 6).ball(0.07, 0xe8453a, x - 0.1, 0.26, z + 0.13, 6); }
    else if (crop === 'g') b.add(new THREE.ConeGeometry(0.16, h * 0.7, 5), (x + z) % 1 > 0.5 ? 0x7cbf4a : 0x6aad3d, x, h * 0.35, z);
    else if (crop === 'm') { // khúc gỗ nằm, mọc 2 cây nấm mũ nâu to
      const cap = (dx, dz, r, col) => b.cyl(0.04, 0.05, 0.12, 0xf3ead8, x + dx, 0.12, z + dz, 5).add(new THREE.SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), col, x + dx, 0.23, z + dz);
      b.box(0.42, 0.13, 0.24, 0x6b4a2e, x, 0, z, 0, 0.05); cap(-0.1, 0.02, 0.13, 0xb36b3c); cap(0.11, -0.03, 0.1, (x + z) % 1 > 0.5 ? 0x8a4a2a : 0xd08a50);
    }
    else b.cyl(0.04, 0.05, h, 0x8fae3e, x, 0.05, z, 5).add(new THREE.ConeGeometry(0.1, 0.3, 6), 0xe3b94f, x, h + 0.18, z);
  }
  return b.mesh();
}
export function cropSign(crop) { // biển báo đầu ruộng: cọc gỗ + bảng có hình cây đang trồng
  const b = new Build();
  b.cyl(0.06, 0.07, 1.2, C.woodD, 0, 0, 0, 6).box(0.9, 0.62, 0.08, C.woodL, 0, 1.0, 0, 0, 0.04).box(0.78, 0.5, 0.02, 0xfff1d6, 0, 1.06, 0.045, 0, 0.02);
  if (crop === 't') b.ball(0.15, 0xe8453a, 0, 1.31, 0.08, 10).ball(0.05, 0x3f8a3a, 0, 1.46, 0.08, 6);
  else if (crop === 'm') b.cyl(0.04, 0.05, 0.14, 0xf3ead8, 0, 1.12, 0.08, 6).add(new THREE.SphereGeometry(0.16, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a5a34, 0, 1.24, 0.08);
  else if (crop === 'g') b.add(new THREE.ConeGeometry(0.1, 0.32, 5), 0x6aad3d, -0.12, 1.32, 0.08).add(new THREE.ConeGeometry(0.1, 0.38, 5), 0x7cbf4a, 0.06, 1.35, 0.08).add(new THREE.ConeGeometry(0.08, 0.28, 5), 0x6aad3d, 0.2, 1.3, 0.08);
  else b.cyl(0.03, 0.03, 0.3, 0x8fae3e, 0, 1.12, 0.08, 5).add(new THREE.ConeGeometry(0.09, 0.26, 6), 0xe3b94f, 0, 1.38, 0.08);
  return b.mesh();
}
export function dairy(reach = 5.35) { // máy làm phô mai: bồn sữa inox + khuôn ép, ống vàng chạy qua tường vào tủ đệm
  const b = new Build();
  b.box(2.4, 0.95, 1.2, 0xb8c4cc, 0, 0, 0, 0, 0.08).box(2.42, 0.08, 1.22, 0xffcf4d, 0, 0.9, 0, 0, 0.03);
  b.cyl(0.42, 0.42, 0.8, 0xdfe6ea, 0.55, 0.95, -0.1, 14).cyl(0.44, 0.44, 0.06, 0x4d8fd0, 0.55, 1.75, -0.1, 14);
  b.box(0.7, 0.3, 0.6, C.woodL, -0.55, 0.95, 0.1, 0, 0.04).box(0.06, 0.6, 0.06, C.dark, -0.55, 1.25, 0.1, 0, 0.01).box(0.5, 0.06, 0.5, C.steelD, -0.55, 1.6, 0.1, 0, 0.02);
  // ống: lên cao, vắt qua tường sau, xuống tủ đệm
  b.cyl(0.09, 0.09, 1.8, 0xe0a92f, 0.05, 0.95, 0.45, 8);
  b.box(0.18, 0.18, reach - 0.3, 0xe0a92f, 0.05, 2.7, 0.375 + (reach - 0.3) / 2, 0, 0.06);
  b.cyl(0.09, 0.09, 1.1, 0xe0a92f, 0.05, 1.6, reach, 8);
  return b.mesh();
}
export function tomatoBed() { // luống cà chua nhỏ cạnh máy ép
  const b = new Build();
  b.box(0.8, 0.14, 1.5, 0x7a4a2a, 0, 0, 0, 0, 0.04);
  for (let i = 0; i < 3; i++) {
    const z = -0.48 + i * 0.48; b.add(new THREE.SphereGeometry(0.22, 8, 6), 0x3f8f3a, 0, 0.32, z);
    b.add(new THREE.SphereGeometry(0.07, 6, 5), 0xe23b2a, 0.15, 0.36, z + 0.08).add(new THREE.SphereGeometry(0.06, 6, 5), 0xe23b2a, -0.12, 0.42, z - 0.1);
  }
  return b.mesh();
}
export function saucePress() { // máy ép sốt: phễu cà chua + nồi nấu + hũ sốt
  const b = new Build();
  b.box(1.5, 0.95, 1.3, 0xb8c4cc, 0, 0, 0, 0, 0.08).box(1.52, 0.08, 1.32, 0xcf3a24, 0, 0.9, 0, 0, 0.03);
  b.cyl(0.32, 0.18, 0.5, C.steelD, -0.35, 1.25, -0.25, 12).cyl(0.34, 0.34, 0.06, 0xcf3a24, -0.35, 1.72, -0.25, 12);
  b.cyl(0.05, 0.05, 0.8, C.dark, 0.55, 0.95, -0.4, 6).box(0.12, 0.12, 0.12, 0xffc22e, 0.55, 1.75, -0.4, 0, 0.03);
  return b.mesh();
}
export function barn() { // chuồng bò: nhà gỗ đỏ, mái xám, cửa chữ X trắng, máng ăn phía trước
  const b = new Build();
  b.box(3.4, 1.9, 2.4, 0xb8402f, 0, 0, 0, 0, 0.06);
  b.add(new THREE.CylinderGeometry(0.01, 2.0, 1.1, 4, 1), 0x5a5f66, 0, 2.45, 0, 0, Math.PI / 4, 0);
  b.box(1.3, 1.4, 0.06, 0x8a2f22, 0, 0, 1.2, 0, 0.03);
  b.add(new THREE.BoxGeometry(0.08, 1.85, 0.04), C.white, 0, 0.7, 1.25, 0, 0, 0.75).add(new THREE.BoxGeometry(0.08, 1.85, 0.04), C.white, 0, 0.7, 1.25, 0, 0, -0.75);
  b.box(3.2, 0.3, 0.6, C.woodD, 0, 0, 1.45, 0, 0.04); // máng ăn
  return b.mesh();
}
export function cow(seed = 0) { // bò sữa: thân trắng đốm đen
  const g = new THREE.Group(); const b = new Build();
  b.box(1.1, 0.55, 0.55, C.white, 0, 0.45, 0, 0, 0.18).box(0.35, 0.3, 0.02, 0x2a2024, 0.15, 0.62, 0.28, 0, 0.05).box(0.3, 0.25, 0.02, 0x2a2024, -0.25, 0.55, -0.28, 0, 0.05);
  b.box(0.38, 0.34, 0.34, C.white, 0.68, 0.7, 0, 0, 0.1).box(0.16, 0.16, 0.3, 0xf3b5b0, 0.88, 0.62, 0, 0, 0.05);
  b.box(0.08, 0.1, 0.06, 0xe9e2d6, 0.66, 0.92, 0.14, 0, 0.02).box(0.08, 0.1, 0.06, 0xe9e2d6, 0.66, 0.92, -0.14, 0, 0.02);
  for (const [x, z] of [[0.4, 0.2], [0.4, -0.2], [-0.4, 0.2], [-0.4, -0.2]]) b.box(0.12, 0.45, 0.12, x > 0 && seed > 0.5 ? 0x2a2024 : C.white, x, 0, z, 0, 0.03);
  g.add(b.mesh()); return g;
}
export function coop() { // chuồng gà: nhà gỗ nhỏ mái đỏ, cầu thang gà, ô cửa
  const b = new Build();
  b.box(2.4, 1.1, 1.5, C.wood, 0, 0.35, 0, 0, 0.06);
  for (const [x, z] of [[-1.1, -0.65], [1.1, -0.65], [-1.1, 0.65], [1.1, 0.65]]) b.box(0.14, 0.4, 0.14, C.woodD, x, 0, z, 0, 0.02);
  b.add(new THREE.CylinderGeometry(0.01, 1.25, 0.7, 4, 1), 0xc4553a, 0, 1.8, 0, 0, Math.PI / 4, 0);
  b.box(0.5, 0.55, 0.04, 0x3a2018, 0.5, 0.5, 0.76, 0, 0.03).box(0.4, 0.06, 0.9, C.woodL, 0.5, 0.2, 1.1, 0, 0.01);
  b.box(2.6, 0.08, 0.2, C.woodL, 0, 0.35, 0.85, 0, 0.01);
  return b.mesh();
}
export function chicken(seed = 0) { // gà mái trắng (hoặc nâu), mào đỏ, mỏ vàng
  const g = new THREE.Group(); const b = new Build(); const col = seed > 0.5 ? 0xc9874a : C.white;
  b.ball(0.2, col, 0, 0.26, 0, 8).ball(0.12, col, 0.18, 0.42, 0, 8).box(0.06, 0.08, 0.03, 0xe23b2a, 0.2, 0.54, 0, 0, 0.01).box(0.07, 0.04, 0.04, 0xf2b233, 0.3, 0.42, 0, 0, 0.01);
  b.box(0.04, 0.12, 0.04, 0xf2b233, 0.02, 0, 0.07, 0, 0.01).box(0.04, 0.12, 0.04, 0xf2b233, 0.02, 0, -0.07, 0, 0.01).box(0.14, 0.12, 0.1, col, -0.2, 0.34, 0, 0, 0.04);
  g.add(b.mesh()); return g;
}
export function coldStore() { // kho lạnh: thùng trắng, cửa xanh, máy nén trên nóc
  const b = new Build();
  b.box(2.2, 1.9, 1.6, 0xe8f1f5, 0, 0, 0, 0, 0.08).box(0.9, 1.5, 0.06, 0x4d8fd0, -0.3, 0, -0.81, 0, 0.03).box(0.08, 0.3, 0.06, C.steelD, 0.05, 0.75, -0.86, 0, 0.02);
  b.box(2.24, 0.12, 1.64, 0x4d8fd0, 0, 1.84, 0, 0, 0.03); // mái cao hơn nóc thùng 1.9 (trùng mặt thì bị chớp)
  b.box(0.9, 0.45, 0.7, C.steelD, 0.4, 1.96, 0.1, 0, 0.05).cyl(0.18, 0.18, 0.04, C.dark, 0.4, 2.42, 0.1, 12);
  return b.mesh();
}
export function truck() { // xe tải chở đồ lạnh: đầu xe hướng -z
  const b = new Build();
  b.box(1.9, 1.7, 3.2, 0xe8f1f5, 0, 0.45, 0.9, 0, 0.08).box(1.92, 0.3, 3.22, 0x4d8fd0, 0, 1.0, 0.9, 0, 0.03);
  b.box(1.8, 1.25, 1.3, 0x4d8fd0, 0, 0.45, -1.4, 0, 0.12).box(1.6, 0.55, 0.06, 0xbfe6f6, 0, 1.05, -2.06, 0, 0.03);
  for (const [x, z] of [[-0.9, -1.4], [0.9, -1.4], [-0.9, 1.6], [0.9, 1.6]]) b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12), C.dark, x, 0.35, z, 0, 0, Math.PI / 2);
  return b.mesh();
}
export function pallet() { // pallet gỗ cạnh chỗ xe tải đỗ
  const b = new Build();
  for (let i = 0; i < 3; i++) b.box(1.3, 0.08, 0.14, C.wood, 0, 0, -0.5 + i * 0.5, 0, 0.01);
  for (let i = 0; i < 5; i++) b.box(0.22, 0.06, 1.3, C.wood, -0.52 + i * 0.26, 0.08, 0, 0, 0.01);
  return b.mesh();
}
export function rack() { // tủ đệm nguyên liệu cạnh bàn topping: 3 ngăn (sốt, phô mai, đồ lạnh)
  const b = new Build();
  b.box(1.5, 0.95, 1, C.steel, 0, 0, 0, 0, 0.06);
  [0xcf3a24, 0xffcf4d, 0x4d8fd0].forEach((c, i) => b.box(0.4, 0.06, 0.9, c, -0.45 + i * 0.45, 0.95, 0, 0, 0.02));
  return b.mesh();
}
export function heater() { // lò sưởi gạch, ống khói, lửa
  const b = new Build();
  b.box(0.9, 0.8, 0.9, C.brick, 0, 0, 0, 0, 0.08).box(0.5, 0.35, 0.05, 0x2a1810, 0, 0.12, 0.45, 0, 0.03).cyl(0.12, 0.12, 1.6, C.dark, 0, 0.8, -0.2, 8);
  const g = new THREE.Group(); g.add(b.mesh());
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a1f })); fire.position.set(0, 0.26, 0.42); g.add(fire); g.userData.fire = fire;
  return g;
}
export function tent(col) { const b = new Build(); b.add(new THREE.ConeGeometry(1.2, 1.5, 4), col, 0, 0.75, 0, 0, Math.PI / 4, 0).box(0.5, 0.7, 0.02, 0x3a2018, 0, 0, 0.86, 0, 0.02); return b.mesh(); }
export function campfire() {
  const g = new THREE.Group(); const b = new Build();
  for (let i = 0; i < 6; i++) b.ball(0.13, 0x8a8f96, Math.cos(i) * 0.45, 0.06, Math.sin(i) * 0.45, 6);
  b.add(new THREE.BoxGeometry(0.7, 0.1, 0.1), C.woodD, 0, 0.1, 0, 0, 0.6, 0).add(new THREE.BoxGeometry(0.7, 0.1, 0.1), C.woodD, 0, 0.1, 0, 0, -0.6, 0);
  g.add(b.mesh());
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), new THREE.MeshBasicMaterial({ color: 0xff8a1f })); fire.position.y = 0.35; g.add(fire); g.userData.fire = fire;
  return g;
}
export function lounger(col) { // ghế dài + dù che nắng
  const b = new Build();
  b.box(0.7, 0.12, 1.7, col, 0, 0.3, 0, 0, 0.04).box(0.7, 0.5, 0.1, col, 0, 0.35, -0.8, 0, 0.03).cyl(0.03, 0.03, 2.2, C.white, 0.6, 0, 0.3, 6);
  b.add(new THREE.ConeGeometry(1.1, 0.45, 10), col, 0.6, 2.25, 0.3).add(new THREE.ConeGeometry(1.0, 0.4, 10), C.white, 0.6, 2.22, 0.3, 0, 0.3, 0);
  return b.mesh();
}
export function dock(len) { // cầu tàu gỗ chạy ra biển (về phía -z)
  const b = new Build();
  b.box(2.2, 0.12, len, C.woodL, 0, 0.1, -len / 2, 0, 0.02);
  for (let z = 0; z < len; z += 2.5) b.cyl(0.1, 0.1, 3, C.woodD, -1.05, -2.9, -z, 6).cyl(0.1, 0.1, 3, C.woodD, 1.05, -2.9, -z, 6);
  return b.mesh();
}
export function cargoBoat() { // tàu hàng chở thùng đồ lạnh, mũi hướng -x
  const b = new Build();
  b.box(5, 0.8, 2, 0x2f6f9a, 0, 0, 0, 0, 0.3).box(5.05, 0.12, 2.05, C.white, 0, 0.7, 0, 0, 0.04).box(1.3, 1, 1.5, C.white, 1.6, 0.8, 0, 0, 0.12).box(1.2, 0.25, 1.52, 0x2a3a4a, 1.6, 1.45, 0, 0, 0.04);
  for (let i = 0; i < 4; i++) b.box(0.6, 0.5, 0.6, i % 2 ? 0x9fd0ef : C.white, -1.5 + (i % 2) * 0.7, 0.8 + Math.floor(i / 2) * 0.5, 0, 0, 0.05);
  return b.mesh();
}
export function yacht() { // du thuyền trắng, mũi hướng +x
  const b = new Build();
  b.box(7, 0.9, 2.4, C.white, 0, 0, 0, 0, 0.4).box(7.05, 0.15, 2.45, 0x2f8fc4, 0, 0.3, 0, 0, 0.05).box(3.2, 0.8, 1.8, C.white, -0.6, 0.9, 0, 0, 0.2).box(3.0, 0.3, 1.82, 0x2a3a4a, -0.6, 1.25, 0, 0, 0.05).box(1.6, 0.6, 1.4, C.white, -0.8, 1.7, 0, 0, 0.15);
  return b.mesh();
}
export function lantern(col = 0xd9432f) { // đèn lồng phố cổ
  const g = new THREE.Group(); const b = new Build(); b.cyl(0.02, 0.02, 0.4, C.dark, 0, 0.45, 0, 4); g.add(b.mesh(false));
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: col })); m.scale.y = 1.25; m.position.y = 0.3; g.add(m);
  return g;
}
export function neon(w, col) { // biển neon phố đêm: khung phát sáng
  const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: col });
  for (const [x, y, sx, sy] of [[0, 0, w, 0.08], [0, 0.9, w, 0.08], [-w / 2, 0.45, 0.08, 0.98], [w / 2, 0.45, 0.08, 0.98]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.06), mat); m.position.set(x, y, 0); g.add(m); }
  return g;
}
export function cart() {
  const b = new Build();
  b.box(1.1, 0.3, 1.5, C.wood, 0, 0.3, 0, 0, 0.04).add(new THREE.TorusGeometry(0.25, 0.06, 6, 12), C.woodD, 0.58, 0.28, 0, 0, Math.PI / 2).add(new THREE.TorusGeometry(0.25, 0.06, 6, 12), C.woodD, -0.58, 0.28, 0, 0, Math.PI / 2);
  return b.mesh();
}
export function booth() {
  const b = new Build();
  b.box(1.6, 1.1, 1.2, 0x2f5d9c, 0, 0, 0, 0, 0.06).box(1.5, 0.7, 1.1, 0x9fd8ea, 0, 1.1, 0, 0, 0.03).box(1.9, 0.15, 1.5, C.white, 0, 1.8, 0, 0, 0.05);
  return b.mesh();
}
export function lamp() { const b = new Build(); b.cyl(0.02, 0.02, 1.4, C.dark, 0, 2.0, 0, 6).cyl(0.12, 0.42, 0.35, 0xf2c14e, 0, 1.75, 0, 14).ball(0.12, 0xfff6c8, 0, 1.75, 0, 8); return b.mesh(false); }
export function speaker() { const b = new Build(); b.box(0.5, 0.8, 0.45, C.dark, 0, 0, 0, 0, 0.05).cyl(0.16, 0.16, 0.04, 0x55555f, 0, 0.45, 0.24, 12); const m = b.mesh(); return m; }
export function flowerBed(len = 3) {
  const b = new Build(); b.box(len, 0.35, 0.7, C.brick, 0, 0, 0, 0, 0.05).box(len - 0.1, 0.05, 0.6, 0x6b4a2e, 0, 0.33, 0, 0, 0.02);
  const cols = [0xff6b8a, 0xffd23f, 0xffffff, 0xb76bff];
  for (let i = 0; i < len * 3; i++) b.ball(0.12, i % 2 ? 0x4f9a4c : cols[i % 4], -len / 2 + 0.2 + i * 0.33, 0.45, (i % 3 - 1) * 0.15, 6);
  return b.mesh();
}
export function streetLamp() { const b = new Build(); b.cyl(0.07, 0.1, 3.2, C.dark, 0, 0, 0, 8).box(0.8, 0.08, 0.1, C.dark, 0.35, 3.1, 0, 0, 0.02).ball(0.2, 0xfff1b0, 0.7, 2.95, 0, 8); return b.mesh(); }
export function signBoard() { const b = new Build(); b.cyl(0.09, 0.09, 2.6, C.dark, -1.3, 0, 0, 8).cyl(0.09, 0.09, 2.6, C.dark, 1.3, 0, 0, 8); return b.mesh(); }
export function palm(s = 1) {
  const b = new Build(); for (let i = 0; i < 6; i++) b.cyl(0.16 - i * 0.012, 0.18 - i * 0.012, 0.5, 0xa0743f, i * 0.06, i * 0.5, 0, 8);
  for (let i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(1.6, 0.06, 0.4), 0x4fa04a, 0.3 + Math.cos(i) * 0.7, 3.05, Math.sin(i) * 0.7, 0.25, -i, 0);
  const m = b.mesh(); m.scale.setScalar(s); return m;
}
export function pine(s = 1, snow) {
  const b = new Build(); b.cyl(0.14, 0.2, 0.8, C.woodD, 0, 0, 0, 8);
  for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(1.1 - i * 0.28, 1.2, 9), i === 2 && snow ? 0xf4f8fa : 0x2f6f45, 0, 1.3 + i * 0.75, 0);
  const m = b.mesh(); m.scale.setScalar(s); return m;
}
export function building(w, h, d, col) {
  const b = new Build(); b.box(w, h, d, col, 0, 0, 0, 0, 0.08);
  for (let y = 1; y < h - 0.6; y += 1.4) for (let x = -w / 2 + 0.7; x < w / 2 - 0.4; x += 1.2) b.box(0.6, 0.7, 0.05, 0xffe9a0, x, y, d / 2, 0, 0.02);
  return b.mesh();
}
export function register() { // máy tính tiền rời đặt trên quầy nối dài
  const b = new Build();
  b.box(0.55, 0.3, 0.45, C.dark, 0, 0, 0, 0, 0.06).box(0.46, 0.32, 0.07, 0x9fe0d8, 0, 0.27, 0.15, 0, 0.03);
  return b.mesh();
}
// Cầu đi bộ qua đường: mặt cầu trắng viền 7 màu, mái vòm ống xanh + vòng tròn trang trí, lưới dây dọc, cột chữ Y.
// Cầu thang 2 đầu chạy dọc vỉa hè (vuông góc với cầu), bậc trắng viền đỏ / xanh + tay vịn. S = STAIRS trong sim.js;
// không có S (cầu qua sông) thì bậc thang nối thẳng 2 đầu theo trục x (B.x0…L.x0, L.x1…B.x1)
// Cầu đi bộ. S (không bắt buộc) = kiểu cầu thang qua đường lớn:
//   wx [chân, đỉnh]: phía tiệm là cầu thang thẳng theo trục x, hướng về nhà hàng; không có wx thì S.w = cầu thang chạy dọc vỉa hè xuống phía nam
//   e [x0, x1]: phía bãi xe, cầu thang chạy dọc vỉa hè xuống phía nam; both: thêm 1 cầu thang nữa xuống phía bắc
export function footBridge(B, L, S) {
  const b = new Build(); const w = B.z1 - B.z0 + 0.4; const zc = (B.z0 + B.z1) / 2; const x0 = S ? (S.wx ? S.wx[1] : S.w[0]) : L.x0; const x1 = S ? S.e[1] : L.x1; const len = x1 - x0; const xc = (x0 + x1) / 2;
  const blue = 0x4f8fd6; const white = 0xf4f4f0; const r = w / 2 + 0.05; const steel = 0xc9d3da;
  b.box(len, 0.3, w, white, xc, B.h - 0.3, zc, 0, 0.05); // mặt cầu (gồm chiếu nghỉ trên vỉa hè)
  [0xe0533d, 0xf2c14e, 0x3fae55, 0x2f8fc4].forEach((c, k) => { for (const s of [-1, 1]) b.box(len, 0.06, 0.04, c, xc, B.h - 0.3 + k * 0.07, zc + s * (w / 2 + 0.01), 0, 0); }); // viền 7 màu 2 bên
  const rail = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az); const ry = Math.atan2(bx - ax, bz - az); b.add(new THREE.BoxGeometry(0.05, 0.06, l), steel, (ax + bx) / 2, B.h + 0.9, (az + bz) / 2, 0, ry, 0); for (let t = 0.15; t < l; t += 0.3) b.box(0.03, 0.9, 0.03, steel, ax + (bx - ax) * t / l, B.h, az + (bz - az) * t / l, 0, 0); };
  rail(x0, B.z0 - 0.15, S && S.both ? S.e[0] : x1, B.z0 - 0.15); // lan can phía bắc
  rail(S && !S.wx ? S.w[1] : x0, B.z1 + 0.15, S ? S.e[0] : x1, B.z1 + 0.15); // phía nam (chừa lối xuống cầu thang)
  if (S) { rail(x1, B.z0, x1, B.z1); if (!S.wx) rail(x0, B.z0, x0, B.z1); } // chắn đầu cầu không có bậc
  if (S && S.wx && S.ww) { const e = S.ww / 2 + 0.05; rail(x0, B.z0 - 0.15, x0, zc - e); rail(x0, zc + e, x0, B.z1 + 0.15); } // cầu thang hẹp hơn mặt cầu: chắn 2 bên
  const xa = S && S.both ? S.e[0] - 0.1 : x1; const la = xa - x0; // mái vòm: chừa trống chiếu nghỉ có 2 cầu thang
  for (let x = x0 + 0.1; x <= xa - 0.05; x += 0.6) b.add(new THREE.TorusGeometry(r, 0.06, 6, 18, Math.PI), blue, x, B.h, zc, 0, Math.PI / 2, 0); // vòm ống xanh
  for (const a of [0.35, 0.8, 1.2, 1.57, 1.94, 2.34, 2.79]) b.box(la, 0.03, 0.03, 0xdfe7ec, x0 + la / 2, B.h + Math.sin(a) * r, zc + Math.cos(a) * r, 0, 0); // lưới dây dọc
  let k = 0; for (let x = x0 + 0.4; x < xa - 0.2; x += 0.6, k++) for (const s of [-1, 1]) { const rr = [0.28, 0.2, 0.32, 0.22][(k + (s > 0 ? 1 : 0)) % 4]; b.add(new THREE.TorusGeometry(rr, 0.035, 5, 16), 0x7fb8e8, x, B.h + 0.55 + (k % 2) * 0.25, zc + s * (r - 0.12)); } // vòng tròn trang trí
  for (const x of [L.x0 - 0.3, L.x1 + 0.3]) { b.cyl(0.18, 0.22, B.h - 0.9, white, x, 0, zc); for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.18, 1.0, 0.18), white, x, B.h - 0.75, zc + s * 0.35, s * 0.6, 0, 0); } // cột chữ Y
  if (!S) { // bậc thang theo trục x ở cả 2 đầu
    for (const [a, e] of [[B.x0, L.x0], [B.x1, L.x1]]) { const d = (e - a) / 7; for (let i = 0; i < 7; i++) b.box(Math.abs(d) + 0.02, (B.h * (i + 1)) / 7, w, i % 2 ? 0xe8e4da : white, a + d * (i + 0.5), 0, zc, 0, 0.02); }
    return b.mesh();
  }
  const steps = 10;
  // Một cầu thang: đi xuống từ điểm (tx, tz) ở mép mặt cầu theo hướng (dx, dz), dài l, rộng sw
  const flight = (tx, tz, dx, dz, l, sw) => {
    const sl = Math.hypot(l, B.h); const ang = Math.atan2(B.h, l); const d = l / steps; const ry = Math.atan2(dx, dz);
    const at = (geo, col, side, along, y) => { geo.rotateX(ang); geo.rotateY(ry); b.add(geo, col, tx + dx * along + dz * side, y, tz + dz * along - dx * side); };
    for (let i = 0; i < steps; i++) { const h = (B.h * (steps - i)) / steps; const q = d * (i + 0.5); b.box(dx ? d + 0.02 : sw, h, dx ? sw : d + 0.02, i % 2 ? 0xe8e4da : white, tx + dx * q, 0, tz + dz * q, 0, 0.02); }
    for (const s of [-1, 1]) {
      const o = s * (sw / 2 + 0.03);
      at(new THREE.BoxGeometry(0.06, 0.16, sl), 0xe0533d, o, l / 2, B.h / 2 + 0.05); at(new THREE.BoxGeometry(0.06, 0.12, sl), 0x2f8fc4, o, l / 2, B.h / 2 - 0.1); // viền đỏ / xanh
      at(new THREE.BoxGeometry(0.04, 0.04, sl), steel, o, l / 2, B.h / 2 + 0.9); // tay vịn
      for (const t of [0.05, 0.25, 0.5, 0.75, 0.95]) b.box(0.03, 0.9, 0.03, steel, tx + dx * l * t + dz * o, B.h * (1 - t), tz + dz * l * t - dx * o, 0, 0);
    }
  };
  const mid = (q) => (q[0] + q[1]) / 2; const wid = (q) => q[1] - q[0];
  if (S.wx) flight(S.wx[1], zc, -1, 0, S.wx[1] - S.wx[0], S.ww || w - 0.1); else { flight(mid(S.w), B.z1, 0, 1, S.len, wid(S.w)); b.box(0.2, B.h - 0.3, 0.2, white, mid(S.w), 0, B.z1 + 0.15, 0, 0.03); }
  flight(mid(S.e), B.z1, 0, 1, S.len, wid(S.e)); if (S.both) flight(mid(S.e), B.z0, 0, -1, S.len, wid(S.e));
  return b.mesh();
}
export function busStop() { // mái chờ + biển xe buýt
  const b = new Build();
  b.box(0.9, 0.08, 2.6, 0xd8d8d8, 0, 0, 0, 0, 0.02);
  for (const z of [-1.1, 1.1]) b.box(0.1, 2.1, 0.1, C.steelD, -0.3, 0, z);
  b.box(0.06, 1.6, 2.2, 0x9fd8ea, -0.35, 0.3, 0, 0, 0.01).box(1.1, 0.1, 2.8, 0x2f5d9c, 0, 2.1, 0, 0, 0.03);
  b.box(0.9, 0.12, 2, C.woodL, -0.05, 0.45, 0, 0, 0.03);
  b.cyl(0.05, 0.05, 2.4, C.steelD, 0.5, 0, -1.5, 8).box(0.08, 0.5, 0.5, 0x2f5d9c, 0.5, 2.1, -1.5, 0, 0.04).box(0.09, 0.3, 0.3, C.white, 0.5, 2.2, -1.5, 0, 0.02);
  return b.mesh();
}
// ---------- ô tô (đầu xe hướng +z, dài theo trục z) ----------
export const CAR_COLS = [0xe2513c, 0x2f8fc4, 0xf2c14e, 0x3fae55, 0xf4f4f0, 0x55606b];
const wheels = (b, w, zs, r = 0.3) => { for (const z of zs) for (const x of [-w, w]) b.add(new THREE.CylinderGeometry(r, r, 0.22, 12).rotateZ(Math.PI / 2), C.dark, x, r, z); };
export function car(col = 0) {
  const c = CAR_COLS[col % CAR_COLS.length]; const b = new Build();
  b.box(1.2, 0.5, 2.4, c, 0, 0.22, 0, 0, 0.14).box(1.05, 0.45, 1.25, c, 0, 0.68, -0.15, 0, 0.14);
  b.box(0.98, 0.34, 0.04, 0x7fc4e6, 0, 0.74, 0.48, 0, 0.01).box(0.04, 0.3, 1.0, 0x7fc4e6, -0.53, 0.76, -0.15, 0, 0.01).box(0.04, 0.3, 1.0, 0x7fc4e6, 0.53, 0.76, -0.15, 0, 0.01);
  b.box(0.22, 0.1, 0.04, 0xfff6c8, -0.38, 0.45, 1.2, 0, 0.01).box(0.22, 0.1, 0.04, 0xfff6c8, 0.38, 0.45, 1.2, 0, 0.01).box(0.22, 0.1, 0.04, 0xe2382e, -0.38, 0.45, -1.2, 0, 0.01).box(0.22, 0.1, 0.04, 0xe2382e, 0.38, 0.45, -1.2, 0, 0.01);
  wheels(b, 0.58, [-0.8, 0.8], 0.26);
  return b.mesh();
}
// Đèn ưu tiên trên nóc: 2 bóng đỏ/xanh nhấp nháy (userData.lights)
function sirens(g, y, z, cols = [0xe2382e, 0x2f6fe0]) {
  const lights = cols.map((col, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), new THREE.MeshBasicMaterial({ color: col })); m.position.set(i ? 0.2 : -0.2, y, z); g.add(m); return m; });
  g.userData.lights = lights;
}
export function policeCar() {
  const g = new THREE.Group(); const b = new Build();
  b.box(1.25, 0.5, 2.5, C.white, 0, 0.22, 0, 0, 0.14).box(1.27, 0.2, 2.52, 0x23477a, 0, 0.34, 0, 0, 0.04).box(1.08, 0.45, 1.3, C.white, 0, 0.68, -0.15, 0, 0.14);
  b.box(1.0, 0.34, 0.04, 0x7fc4e6, 0, 0.74, 0.5, 0, 0.01).box(0.04, 0.3, 1.0, 0x7fc4e6, -0.55, 0.76, -0.15, 0, 0.01).box(0.04, 0.3, 1.0, 0x7fc4e6, 0.55, 0.76, -0.15, 0, 0.01);
  b.box(0.6, 0.06, 0.24, C.dark, 0, 1.12, -0.15, 0, 0.02);
  wheels(b, 0.6, [-0.82, 0.82], 0.27);
  g.add(b.mesh()); sirens(g, 1.22, -0.15); return g;
}
export function ambulance() {
  const g = new THREE.Group(); const b = new Build();
  b.box(1.35, 1.45, 2.1, C.white, 0, 0.25, -0.45, 0, 0.12).box(1.3, 0.9, 0.95, C.white, 0, 0.25, 1.05, 0, 0.12).box(1.37, 0.16, 3.0, 0xe2382e, 0, 0.6, 0, 0, 0.03);
  b.box(1.1, 0.4, 0.04, 0x7fc4e6, 0, 0.78, 1.52, 0, 0.01);
  for (const x of [-0.69, 0.69]) b.box(0.04, 0.5, 0.14, 0xe2382e, x, 1.0, -0.45, 0, 0.005).box(0.04, 0.14, 0.5, 0xe2382e, x, 1.18, -0.45, 0, 0.005);
  b.box(0.5, 0.04, 0.14, 0xe2382e, 0, 1.7, -0.45, 0, 0.005).box(0.14, 0.04, 0.5, 0xe2382e, 0, 1.7, -0.45, 0, 0.005);
  wheels(b, 0.62, [-1.0, 0.95], 0.3);
  g.add(b.mesh()); sirens(g, 1.78, 0.45, [0xe2382e, 0xe2382e]); return g;
}
export function fireTruck() {
  const g = new THREE.Group(); const b = new Build();
  b.box(1.45, 1.1, 3.4, 0xd9302b, 0, 0.3, -0.25, 0, 0.12).box(1.45, 1.35, 1.0, 0xd9302b, 0, 0.3, 1.65, 0, 0.12);
  b.box(1.2, 0.45, 0.04, 0x7fc4e6, 0, 1.05, 2.16, 0, 0.01).box(1.47, 0.1, 4.42, 0xf4f4f0, 0, 0.7, 0.25, 0, 0.02);
  b.box(0.5, 0.08, 3.2, 0xc9ccd2, 0, 1.45, -0.4, 0, 0.02);
  for (let z = -1.8; z <= 1.1; z += 0.4) b.box(0.5, 0.05, 0.05, 0xc9ccd2, 0, 1.5, z, 0, 0.005);
  b.cyl(0.25, 0.25, 0.6, 0xf2c14e, 0.45, 0.4, -1.5, 10);
  wheels(b, 0.68, [-1.3, 0.1, 1.6], 0.34);
  g.add(b.mesh()); sirens(g, 1.72, 1.65); return g;
}
// Nền bãi đỗ ô tô: 4 chỗ + 1 chỗ ưu tiên (chữ thập vàng), đường nội bộ phía nam
export function bus() { // xe buýt chạy dọc trục z
  const b = new Build();
  b.box(2, 2, 6.4, C.gold, 0, 0.45, 0, 0, 0.18).box(2.04, 0.3, 6.44, C.red, 0, 0.75, 0, 0, 0.05);
  for (let i = 0; i < 4; i++) for (const x of [-1.02, 1.02]) b.box(0.04, 0.6, 1.1, 0x7fc4e6, x, 1.45, -2.2 + i * 1.35, 0, 0.02);
  b.box(1.7, 0.7, 0.04, 0x7fc4e6, 0, 1.4, 3.2, 0, 0.02).box(0.5, 1.4, 0.04, 0x55606b, -1.02, 0.55, 1.6, 0, 0.01);
  for (const z of [-2.1, 2.1]) for (const x of [-0.95, 0.95]) b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 14).rotateZ(Math.PI / 2), C.dark, x, 0.45, z);
  return b.mesh();
}
export function ferry() { // tàu du lịch nhỏ: thân trắng sọc xanh, cabin kính, mái che boong, phao cứu sinh; mũi hướng +z
  const b = new Build();
  b.box(1.9, 0.7, 5.6, 0xf7f5ef, 0, -0.35, 0, 0, 0.3).box(1.94, 0.18, 5.64, 0x2f6fb0, 0, -0.1, 0, 0, 0.08);
  b.box(1.1, 0.6, 1.2, 0xf7f5ef, 0, -0.35, 3.0, Math.PI / 4, 0.2); // mũi nhọn
  b.box(1.5, 0.9, 2.2, 0xffffff, 0, 0.35, 0.6, 0, 0.15).box(1.54, 0.4, 2.0, 0x7fc4e6, 0, 0.7, 0.6, 0, 0.05);
  b.box(1.7, 0.1, 2.0, 0xe0533d, 0, 1.6, -1.4, 0, 0.04); for (const x of [-0.75, 0.75]) for (const z of [-2.3, -0.5]) b.box(0.07, 1.25, 0.07, C.steelD, x, 0.35, z, 0, 0);
  b.box(1.6, 0.12, 0.08, C.steelD, 0, 0.85, -2.55, 0, 0);
  for (const x of [-0.98, 0.98]) b.add(new THREE.TorusGeometry(0.2, 0.07, 6, 14).rotateY(Math.PI / 2), 0xff7a3d, x, 0.45, -0.6);
  b.cyl(0.12, 0.14, 0.5, 0xe0533d, 0, 1.25, 1.2);
  return b.mesh();
}
// Bến tàu du lịch theo cấp nâng cấp 'port' (gốc = mép nước, −z ra nước; tàu cập phía +x ở x +1,2):
// 0 = cầu gỗ + chòi vé, 1 = bến bê tông + mái chờ + đèn + cờ, 2 = cảng du lịch: nhà ga kính, cầu cảng đôi, hải đăng nhỏ
export function pier(lv = 0) {
  const b = new Build(); const post = (x, z) => b.box(0.16, 3.0, 0.16, C.woodD, x, -2.95, z, 0, 0.03);
  if (lv === 0) {
    b.box(1.3, 0.12, 5.2, C.woodL, -0.4, -0.04, -1.6, 0, 0.03); // cầu gỗ: bắt đầu trên bờ (z +1) chìa ra nước
    for (let z = 0.6; z > -4.2; z -= 0.45) b.box(1.3, 0.02, 0.04, C.woodD, -0.4, 0.08, z, 0, 0);
    for (const z of [-0.4, -2.2, -4.0]) for (const x of [-1.0, 0.2]) post(x, z);
    for (const z of [-1.3, -3.4]) b.cyl(0.09, 0.11, 0.3, C.dark, 0.15, 0.08, z);
    b.box(1.0, 1.2, 0.7, 0x2f6fb0, -2.0, 0, 0.9, 0, 0.06).box(1.2, 0.12, 0.9, 0xf7f5ef, -2.0, 1.2, 0.9, 0, 0.03).box(0.6, 0.35, 0.05, 0x7fc4e6, -2.0, 0.6, 0.53, 0, 0.02);
    return b.mesh();
  }
  const conc = 0xd8d2c4; const edge = 0xf2c14e;
  const deckW = lv === 1 ? 2.2 : 2.6; const deckX = 0.2 - deckW / 2; const len = lv === 1 ? 6.2 : 7.4;
  b.box(deckW, 0.2, len, conc, deckX, -0.12, 1.2 - len / 2, 0, 0.04); // bến bê tông nối liền bờ
  b.box(0.12, 0.03, len - 1.2, edge, 0.08, 0.08, 0.6 - len / 2, 0, 0.01); // vạch vàng mép bến
  for (let z = 0.2; z > 1.2 - len; z -= 2) for (const x of [deckX - deckW / 2 + 0.2, 0.0]) b.box(0.3, 3.0, 0.3, 0x9aa3ab, x, -3.1, z, 0, 0.04);
  for (let z = -0.8; z > 1.4 - len; z -= 1.8) b.cyl(0.1, 0.13, 0.32, C.dark, -0.05, 0.08, z); // cột neo
  for (let z = 0.4; z > 1.6 - len; z -= 0.8) b.box(0.06, 0.5, 0.06, 0x2f5d9c, deckX - deckW / 2 + 0.08, 0.08, z, 0, 0); // lan can phía tây
  b.box(0.06, 0.06, len - 1, 0x2f5d9c, deckX - deckW / 2 + 0.08, 0.58, 1.3 - len / 2 - 0.2, 0, 0);
  for (const z of [-1.6, 1.4 - len]) { b.cyl(0.04, 0.05, 2.0, C.dark, deckX - deckW / 2 + 0.25, 0.08, z, 6); b.ball(0.16, 0xfff6c8, deckX - deckW / 2 + 0.25, 2.1, z, 8); } // đèn bến
  b.box(0.05, 1.6, 0.05, C.white, -0.6, 0.08, 2.0 - len, 0, 0).box(0.6, 0.38, 0.03, 0xe0533d, -0.9, 1.25, 2.0 - len, 0, 0.01); // cờ cuối bến
  if (lv === 1) { // mái chờ trên bờ: cột, mái xanh, băng ghế, quầy vé
    for (const x of [-2.6, -1.2]) for (const z of [0.4, 1.8]) b.box(0.1, 1.7, 0.1, C.steelD, x, 0.02, z, 0, 0);
    b.box(1.9, 0.12, 2.0, 0x2f6fb0, -1.9, 1.72, 1.1, 0, 0.05).box(1.6, 0.08, 0.4, C.woodL, -1.9, 0.42, 1.6, 0, 0.02).box(0.8, 0.9, 0.5, 0xf7f5ef, -2.3, 0.02, 0.6, 0, 0.05);
  } else { // nhà ga cảng: tường kính, mái cong xanh, bảng tên, hàng rào chờ + cầu cảng phụ, hải đăng nhỏ
    b.box(1.7, 1.6, 3.0, 0xf7f5ef, -1.8, 0.02, 1.9, 0, 0.08).box(1.74, 0.9, 2.6, 0x7fc4e6, -1.8, 0.45, 1.9, 0, 0.04);
    b.box(2.1, 0.22, 3.4, 0x2f6fb0, -1.8, 1.62, 1.9, 0, 0.1).box(0.05, 0.4, 1.6, 0xe0533d, -0.93, 1.1, 1.9, 0, 0.02);
    b.box(1.0, 0.16, 2.6, conc, 3.0, -0.12, -2.4, 0, 0.04); for (const z of [-1.4, -3.4]) b.box(0.3, 3.0, 0.3, 0x9aa3ab, 3.0, -3.1, z, 0, 0.04); // cầu cảng phụ phía đông
    b.cyl(0.32, 0.4, 2.6, C.white, 3.0, 0.04, -3.4, 12).cyl(0.34, 0.34, 0.5, 0xe0533d, 3.0, 1.0, -3.4, 12).cyl(0.22, 0.22, 0.4, 0xfff6c8, 3.0, 2.64, -3.4, 10).cyl(0.02, 0.32, 0.3, 0xe0533d, 3.0, 3.04, -3.4, 10);
  }
  return b.mesh();
}
export function tram() { // tàu điện 2 toa chạy dọc trục z
  const b = new Build();
  for (const z0 of [-3.6, 3.6]) {
    b.box(2.3, 2.3, 6.8, 0xf4f4f0, 0, 0.35, z0, 0, 0.3).box(2.34, 0.5, 6.84, C.teal, 0, 0.35, z0, 0, 0.1).box(2.34, 0.12, 6.84, C.teal, 0, 2.45, z0, 0, 0.04);
    for (let i = 0; i < 4; i++) for (const x of [-1.16, 1.16]) b.box(0.05, 0.85, 1.2, 0x7fc4e6, x, 1.25, z0 - 2.4 + i * 1.6, 0, 0.03);
    for (const z of [z0 - 2.4, z0 + 2.4]) for (const x of [-0.9, 0.9]) b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 12).rotateZ(Math.PI / 2), C.dark, x, 0.32, z);
  }
  b.box(1.9, 0.9, 0.05, 0x7fc4e6, 0, 1.3, 7.02, 0, 0.03).box(0.06, 1.1, 0.06, C.dark, 0, 2.6, 0, 0, 0).box(1.4, 0.06, 0.06, C.dark, 0, 3.7, 0, 0, 0);
  return b.mesh();
}
export function tramStation() { // sân ga + mái che + đường ray dài
  const b = new Build();
  b.box(2.2, 0.4, 7, 0xc9c2b4, 0, 0, 0, 0, 0.04).box(0.15, 0.06, 7, C.gold, 0.95, 0.4, 0);
  for (const z of [-3, 3]) b.box(0.15, 2.6, 0.15, C.steelD, -0.6, 0.4, z);
  b.box(2.6, 0.12, 7.6, C.teal, 0, 3, 0, 0, 0.04).box(0.8, 0.14, 2.6, C.woodL, -0.45, 0.85, 0, 0, 0.03);
  b.box(0.1, 0.7, 1.4, C.teal, -0.85, 2.1, 0, 0, 0.03).box(0.11, 0.4, 1, C.white, -0.85, 2.25, 0, 0, 0.02);
  return b.mesh();
}
// ---------- bộ đường chung ----------
// Mọi con đường trong game vẽ từ đây: cùng màu nhựa, bó vỉa, vạch mép, vạch giữa, gạch vỉa hè. Chỗ 2 đường gặp nhau thì bó vỉa / vạch / vỉa hè tự hở ra thành ngã rẽ.
const ROAD = { asphalt: 0x55595e, kerb: 0xcfc8b8, line: 0xffffff, bay: 0xf4f4f0, w: 0.14 };
// segs: xem roadSegs trong sim.js. o: { walk, seam: màu gạch và ron, kerb, skip: [z0, z1] các đoạn không có vỉa hè (trên cầu), cross: vạch qua đường, bays: vạch chỗ đỗ, plazas: sân lát gạch }
export function roads(segs, o) {
  const b = new Build(); const kerb = o.kerb || ROAD.kerb;
  const rect = (q) => (q.ax === 'z' ? [q.c - q.w / 2, q.c + q.w / 2, q.a, q.b] : [q.a, q.b, q.c - q.w / 2, q.c + q.w / 2]);
  const R = segs.map(rect);
  const put = (ax, u0, u1, v, w, h, col, y) => { if (u1 - u0 > 0.02) { if (ax === 'z') b.box(w, h, u1 - u0, col, v, y, (u0 + u1) / 2, 0, 0.01); else b.box(u1 - u0, h, w, col, (u0 + u1) / 2, y, v, 0, 0.01); } };
  // cắt đoạn [a, b] trên đường thẳng v (trục ax) bởi các mặt đường khác; pad: chừa thêm
  const cut = (ax, a, z, v0, v1, me, pad = 0, extra = []) => {
    const holes = [...extra]; R.forEach((r, i) => { if (i === me) return; const [u0, u1, w0, w1] = ax === 'z' ? [r[2], r[3], r[0], r[1]] : [r[0], r[1], r[2], r[3]]; if (w1 >= v0 - 0.01 && w0 <= v1 + 0.01) holes.push([u0 - pad, u1 + pad]); });
    let out = [[a, z]]; for (const [h0, h1] of holes) out = out.flatMap(([p, q]) => (h1 <= p || h0 >= q ? [[p, q]] : [[p, Math.max(p, h0)], [Math.min(q, h1), q]].filter(([x, y]) => y - x > 0.02)));
    return out;
  };
  const tiles = (x0, x1, z0, z1) => { // vỉa hè lát gạch
    const w = x1 - x0; const d = z1 - z0; if (w < 0.05 || d < 0.05) return; const cx = (x0 + x1) / 2; const cz = (z0 + z1) / 2;
    b.box(w, 0.08, d, o.walk, cx, -0.12, cz, 0, 0.01);
    for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1 - 0.1; x += 1.2) b.box(0.04, 0.02, d, o.seam, x, -0.05, cz, 0, 0.005);
    for (let z = Math.ceil(z0 / 1.2) * 1.2; z < z1 - 0.1; z += 1.2) b.box(w, 0.02, 0.04, o.seam, cx, -0.05, z, 0, 0.005);
  };
  segs.forEach((q, i) => {
    const h = q.w / 2; put(q.ax, q.a, q.b, q.c, q.w, 0.06, ROAD.asphalt, -0.13);
    for (const s of [-1, 1]) {
      const e = q.c + s * h; const skip = q.ax === 'z' ? o.skip || [] : [];
      for (const [u0, u1] of cut(q.ax, q.a, q.b, e, e, i)) { put(q.ax, u0, u1, e + s * 0.07, ROAD.w, 0.13, kerb, -0.13); put(q.ax, u0 + 0.05, u1 - 0.05, e - s * 0.16, 0.08, 0.02, ROAD.line, -0.075); } // bó vỉa + vạch mép
      const wk = q.walk && q.walk[s < 0 ? 0 : 1]; if (!wk) continue;
      const v0 = s < 0 ? e - wk : e + ROAD.w; const v1 = s < 0 ? e - ROAD.w : e + wk;
      for (const [u0, u1] of cut(q.ax, q.a, q.wb ?? q.b, v0, v1, i, 0.07, skip)) if (q.ax === 'z') tiles(v0, v1, u0, u1); else tiles(u0, u1, v0, v1);
    }
    if (q.cap) for (const u of [q.a, q.b]) for (const [v0, v1] of cut(q.ax === 'z' ? 'x' : 'z', q.c - h, q.c + h, u, u, i)) { const s = u === q.a ? -1 : 1; const ax = q.ax === 'z' ? 'x' : 'z'; put(ax, v0 - 0.14, v1 + 0.14, u + s * 0.07, ROAD.w, 0.13, kerb, -0.13); put(ax, v0 + 0.05, v1 - 0.05, u - s * 0.16, 0.08, 0.02, ROAD.line, -0.075); }
    if (q.dash) for (let u = q.a + 1; u < q.b - 1; u += 3) if (!(q.id === 'main' && o.cross && u + 1.5 > o.cross.z0 - 0.3 && u < o.cross.z1 + 0.3)) put(q.ax, u, u + 1.5, q.c, 0.1, 0.02, ROAD.line, -0.075);
  });
  if (o.cross) for (let z = o.cross.z0 + 0.1; z < o.cross.z1; z += 0.6) b.box(o.cross.x1 - o.cross.x0 - 0.7, 0.02, 0.32, ROAD.line, (o.cross.x0 + o.cross.x1) / 2, -0.072, z + 0.16, 0, 0.005);
  for (const [x, z, w, d, col] of o.bays || []) b.box(w, 0.02, d, col || ROAD.bay, x, -0.07, z, 0, 0.005);
  for (const [x0, x1, z0, z1] of o.plazas || []) tiles(x0, x1, z0, z1);
  return b.mesh(false);
}
export const roadKerb = ROAD.kerb;
// Hầm đi bộ: 2 miệng hầm (bậc tối dần xuống phía đường, thành thấp 2 bên, mái kính, biển xanh). Người đi vào thì chìm dần xuống dưới mặt đất.
export function tunnelGates(T, L) {
  const b = new Build(); const zc = (T.z0 + T.z1) / 2; const w = T.z1 - T.z0; const steps = 9;
  for (const [mouth, deep, road] of [[T.w[0], T.w[1], L.x0], [T.e[1], T.e[0], L.x1]]) {
    const s = Math.sign(deep - mouth); const len = Math.abs(deep - mouth); const d = len / steps; const all = Math.abs(road - mouth);
    b.box(all, 0.06, w + 0.5, 0xd8d2c4, mouth + s * all / 2, -0.05, zc, 0, 0.01);
    for (let i = 0; i < steps; i++) { const k = 1 - i / steps; const g = Math.round(40 + 165 * k); b.box(d - 0.03, 0.02, w, (g << 16) | (g << 8) | Math.round(g * 0.95), mouth + s * d * (i + 0.5), 0.012, zc, 0, 0.004).box(0.05, 0.02, w, 0x3a3f45, mouth + s * d * (i + 1), 0.014, zc, 0, 0.002); }
    b.box(all - len + 0.1, 0.02, w, 0x1c1f24, mouth + s * (len + (all - len) / 2), 0.012, zc, 0, 0.004);
    for (const z of [T.z0 - 0.12, T.z1 + 0.12]) { b.box(all, 0.75, 0.2, 0xe8e4da, mouth + s * all / 2, 0, z, 0, 0.03).box(all, 0.08, 0.26, 0x2f6fb0, mouth + s * all / 2, 0.75, z, 0, 0.02); }
    b.box(0.2, 0.75, w + 0.4, 0xe8e4da, road - s * 0.12, 0, zc, 0, 0.03).box(0.26, 0.08, w + 0.4, 0x2f6fb0, road - s * 0.12, 0.75, zc, 0, 0.02);
    for (const z of [T.z0 - 0.12, T.z1 + 0.12]) for (const q of [0.55, 1]) b.box(0.09, 1.5, 0.09, C.steelD, mouth + s * (all * q - 0.12), 0.8, z, 0, 0.01);
    b.box(all * 0.52, 0.1, w + 0.7, 0x2f6fb0, mouth + s * all * 0.77, 2.3, zc, 0, 0.04);
    // biển hầm: bảng xanh, hình người trắng
    const x = mouth + s * 0.1; const z = T.z1 + 0.45; b.cyl(0.05, 0.05, 1.7, C.steelD, x, 0, z, 6).box(0.8, 0.8, 0.08, 0x2f6fb0, x, 1.6, z, 0, 0.04).ball(0.09, C.white, x, 2.2, z + 0.05, 8).box(0.16, 0.26, 0.05, C.white, x, 1.86, z + 0.04, 0, 0.02).box(0.07, 0.2, 0.05, C.white, x - 0.07, 1.68, z + 0.04, 0, 0.01).box(0.07, 0.2, 0.05, C.white, x + 0.07, 1.68, z + 0.04, 0, 0.01);
  }
  return b.mesh();
}
export function rails(len, cross) { // làn ray riêng: nền đá, bó vỉa hai bên, vạch qua đường (nếu có)
  const b = new Build();
  b.box(3.2, 0.05, len, 0x8a8172, 0, -0.06, 0, 0, 0.01);
  for (const x of [-1.62, 1.62]) b.box(0.14, 0.14, len, ROAD.kerb, x, -0.06, 0, 0, 0.02);
  for (let z = -len / 2; z < len / 2; z += 1.1) b.box(2, 0.05, 0.25, C.woodD, 0, -0.03, z);
  for (const x of [-0.75, 0.75]) b.box(0.1, 0.08, len, C.steelD, x, 0, 0);
  if (cross) { // tấm gỗ lát ngang ray + vạch trắng
    b.box(3.3, 0.1, cross.z1 - cross.z0, C.woodL, 0, -0.02, (cross.z0 + cross.z1) / 2, 0, 0.01);
    for (let z = cross.z0 + 0.15; z < cross.z1; z += 0.5) b.box(3, 0.02, 0.22, C.white, 0, 0.08, z + 0.1);
  }
  return b.mesh(false);
}
export function terminal() { // nhà ga sân bay + tháp điều khiển
  const b = new Build();
  b.box(3.6, 0.15, 7, 0xd8d8d8, 0, 0, 0, 0, 0.03);
  b.box(3.4, 2.6, 6.8, 0xeef3f6, 0, 0.15, 0, 0, 0.1).box(0.06, 1.8, 6.2, 0x7fc4e6, -1.72, 0.6, 0, 0, 0.02);
  b.box(3.8, 0.25, 7.4, 0x2f5d9c, 0, 2.75, 0, 0, 0.06).box(0.08, 2.1, 1.4, 0x55606b, -1.73, 0.15, 0, 0, 0.02);
  b.box(0.1, 0.5, 3, 0x2f5d9c, -1.95, 2.3, 0, 0, 0.04).box(0.11, 0.25, 2.2, C.white, -1.95, 2.42, 0, 0, 0.02);
  b.cyl(0.45, 0.6, 3.6, 0xd8d8d8, 1, 3, -2.6, 12).cyl(0.95, 0.75, 0.8, 0x7fc4e6, 1, 6.6, -2.6, 12).cyl(1, 1, 0.12, 0x2f5d9c, 1, 7.4, -2.6, 12);
  return b.mesh();
}
// Đoạn đường / đường ray / đường băng bắc qua biển (Bãi biển): thành cầu bê tông, lan can, trụ cầu dưới nước
// Cầu xe bắc qua nước (đường lớn, đường ray, đường băng dùng chung): dầm + thành cầu + tay vịn + trụ xuống tới đáy (deep)
export function roadBridge(w, z0, z1, deep = 1.6) {
  const b = new Build(); const len = z1 - z0; const zc = (z0 + z1) / 2; const hw = w / 2 + 0.15;
  b.box(w + 0.5, 0.45, len, 0x9aa3ab, 0, -0.56, zc, 0, 0.02); // dầm cầu (mặt trên ngay dưới mặt đường)
  for (const s of [-1, 1]) {
    b.box(0.22, 0.5, len, 0xd8d2c4, s * hw, -0.3, zc, 0, 0.02); // thành cầu bê tông
    b.box(0.08, 0.08, len, 0x2f5d9c, s * hw, 0.62, zc, 0, 0.01); // tay vịn
    for (let z = z0 + 0.5; z < z1; z += 2) b.box(0.08, 0.62, 0.08, 0x2f5d9c, s * hw, 0.02, z, 0, 0.01);
  }
  const n = Math.max(1, Math.round(len / 8)); for (let i = 1; i < n + 1; i++) b.box(w * 0.7, deep, 0.7, 0x7d868e, 0, -0.5 - deep, z0 + (len * i) / (n + 1), 0, 0.05); // trụ cầu
  return b.mesh();
}
// Lòng sông thấp hơn mặt đất: bờ kè 2 bên + mặt nước (vẽ riêng vì trong)
export function riverBanks(R, w, x) {
  const b = new Build(); const h = -R.y + 0.4;
  for (const [z, s] of [[R.z0, 1], [R.z1, -1]]) { b.box(w, h, 0.3, 0x9a9384, x, -0.14 - h, z - s * 0.15, 0, 0.01).box(w, 0.2, 0.55, 0xc9c2b2, x, -0.24, z - s * 0.05, 0, 0.02); } // kè đá + gờ
  for (let i = -w / 2 + 2; i < w / 2; i += 4) b.box(0.4, h, 0.2, 0x86806f, x + i, -0.24 - h, R.z0 + 0.12, 0, 0.02);
  return b.mesh(false);
}
export function runway(len) { // đường băng dọc trục z
  const b = new Build();
  b.box(7, 0.05, len, ROAD.asphalt, 0, -0.07, 0, 0, 0.01);
  for (const x of [-3.3, 3.3]) b.box(0.12, 0.02, len, C.white, x, -0.03, 0);
  for (let z = -len / 2; z < len / 2; z += 5) b.box(0.25, 0.02, 2.8, C.white, 0, -0.03, z);
  b.box(5.4, 0.04, 9, ROAD.asphalt, -6.1, -0.07, 6.4, 0, 0.01); // đường lăn nối nhà ga
  return b.mesh(false);
}
export function plane() { // máy bay chở khách, mũi hướng +z
  const b = new Build();
  b.add(new THREE.CylinderGeometry(0.85, 0.85, 10, 16).rotateX(Math.PI / 2), C.white, 0, 1.6, 0);
  b.add(new THREE.SphereGeometry(0.85, 16, 10), C.white, 0, 1.6, 5).add(new THREE.ConeGeometry(0.85, 2.2, 16).rotateX(-Math.PI / 2), C.white, 0, 1.6, -6.1);
  b.box(11, 0.16, 2.2, 0xdfe6ea, 0, 1.25, 0.4, 0, 0.06).box(4.2, 0.12, 1.2, 0xdfe6ea, 0, 1.9, -6, 0, 0.04).box(0.14, 2, 1.6, C.red, 0, 1.9, -6.2, 0, 0.04);
  for (const x of [-2.6, 2.6]) b.add(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 12).rotateX(Math.PI / 2), 0x8a96a0, x, 0.9, 0.9);
  for (let i = 0; i < 9; i++) for (const x of [-0.84, 0.84]) b.box(0.04, 0.25, 0.4, 0x3b82c4, x, 1.9, -3.6 + i * 0.9, 0, 0.02);
  b.box(1.72, 0.18, 9.6, C.red, 0, 1.3, 0, 0, 0.02);
  for (const [x, z] of [[-1.4, 0.6], [1.4, 0.6], [0, 4]]) b.cyl(0.08, 0.08, 0.7, C.steelD, x, 0.3, z, 6).add(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 12).rotateZ(Math.PI / 2), C.dark, x, 0.3, z);
  return b.mesh();
}

// ---------- ô cấp tiệm 7–10 ----------
export function counterEnd() { // quầy bán 4: đoạn quầy ngắn nối tiếp quầy nối dài, có máy tính tiền riêng
  const b = new Build();
  b.box(1.5, 0.9, 0.95, C.red, 0, 0, 0).box(1.7, 0.13, 1.15, C.woodL, 0, 0.9, 0);
  for (let i = 0; i < 3; i++) b.box(0.26, 0.6, 0.04, C.cream, -0.52 + i * 0.52, 0.15, 0.48, 0, 0.015);
  b.box(0.55, 0.3, 0.45, C.dark, 0.35, 1.03, -0.1, 0, 0.06).box(0.46, 0.32, 0.07, 0x9fe0d8, 0.35, 1.3, 0.05, 0, 0.03);
  return b.mesh();
}
// Biển quảng cáo lớn: 2 cột thép, khung, sàn thao tác + đèn rọi; mặt biển (userData.face) để view dán hình
export function billboard() {
  const g = new THREE.Group(); const b = new Build();
  for (const x of [-2.2, 2.2]) b.cyl(0.14, 0.18, 4.2, C.steelD, x, 0, 0, 10).box(0.6, 0.2, 0.6, 0x8d8a84, x, 0, 0, 0, 0.03);
  b.box(6.6, 3.0, 0.3, C.dark, 0, 4.0, -0.05, 0, 0.06).box(6.4, 0.08, 0.7, C.steelD, 0, 3.9, 0.35, 0, 0.02);
  for (const x of [-2.4, 0, 2.4]) b.cyl(0.03, 0.03, 0.5, C.dark, x, 3.95, 0.6, 6).box(0.34, 0.16, 0.24, C.dark, x, 4.4, 0.62, 0, 0.03).box(0.26, 0.04, 0.04, 0xfff1b0, x, 4.42, 0.75, 0, 0.01);
  g.add(b.mesh());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 2.7), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  face.position.set(0, 5.5, 0.11); g.add(face); g.userData.face = face;
  return g;
}
// Phòng VIP: nhà kính nhỏ có mái tím viền vàng, sofa đỏ, thảm đỏ + cột dây nhung trước cửa (cửa quay về phía +x)
export function vipLounge() {
  const g = new THREE.Group(); const b = new Build();
  const W = 3.4; const D = 3.6; const H = 2.3;
  b.box(W + 0.4, 0.2, D + 0.4, 0xe8e0d0, 0, 0, 0, 0, 0.04).box(W, 0.03, D, 0x7a2f52, 0, 0.2, 0, 0, 0.01);
  for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) b.box(0.18, H, 0.18, C.gold, x, 0.2, z, 0, 0.03);
  b.box(0.06, H - 0.1, D - 0.2, 0xbfe6f2, -W / 2, 0.25, 0, 0, 0.01).box(W - 0.2, H - 0.1, 0.06, 0xbfe6f2, 0, 0.25, -D / 2, 0, 0.01).box(W - 0.2, H - 0.1, 0.06, 0xbfe6f2, 0, 0.25, D / 2, 0, 0.01);
  b.box(0.06, H - 0.1, 0.9, 0xbfe6f2, W / 2, 0.25, -1.25, 0, 0.01).box(0.06, H - 0.1, 0.9, 0xbfe6f2, W / 2, 0.25, 1.25, 0, 0.01); // mặt trước có cửa ở giữa
  b.box(W + 0.5, 0.22, D + 0.5, C.goldD, 0, H + 0.2, 0, 0, 0.05).add(new THREE.ConeGeometry(2.7, 1.1, 4), 0x5b2a7a, 0, H + 0.95, 0, 0, Math.PI / 4, 0).ball(0.2, C.gold, 0, H + 1.55, 0, 10);
  b.box(0.9, 0.42, 2.2, 0xc0283a, -1.05, 0.2, 0, 0, 0.1).box(0.3, 0.5, 2.2, 0xc0283a, -1.4, 0.6, 0, 0, 0.1); // sofa
  b.cyl(0.42, 0.42, 0.05, C.white, 0.15, 0.62, 0, 16).cyl(0.06, 0.06, 0.42, C.gold, 0.15, 0.2, 0, 8).cyl(0.07, 0.06, 0.22, 0xf0f0f0, 0.15, 0.67, 0.15, 8).ball(0.08, 0xff8fb0, 0.15, 0.95, 0.15, 8); // bàn + bình hoa
  b.box(1.6, 0.03, 1.0, C.red, W / 2 + 0.8, 0.01, 0, 0, 0.01); // thảm đỏ ra cửa
  for (const z of [-0.75, 0.75]) for (const x of [W / 2 + 0.4, W / 2 + 1.3]) b.cyl(0.05, 0.08, 0.8, C.gold, x, 0, z, 8).ball(0.08, C.gold, x, 0.85, z, 8);
  for (const z of [-0.75, 0.75]) b.box(0.9, 0.05, 0.05, 0xb0122a, W / 2 + 0.85, 0.7, z, 0, 0.02);
  g.add(b.mesh());
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.55), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  sign.position.set(W / 2 + 0.27, H + 0.05, 0); sign.rotation.y = Math.PI / 2; g.add(sign); g.userData.sign = sign;
  return g;
}
// Xe đẩy pizza Phố cổ: thân xe gỗ, lò nhỏ, dù sọc đỏ trắng, 2 bánh (dài theo trục x)
export function pushcart() {
  const b = new Build();
  b.box(1.7, 0.75, 0.9, C.red, 0, 0.35, 0, 0, 0.05).box(1.8, 0.08, 1.0, C.woodL, 0, 1.1, 0, 0, 0.02);
  for (let i = 0; i < 4; i++) b.box(0.3, 0.45, 0.03, C.cream, -0.6 + i * 0.4, 0.5, 0.46, 0, 0.01);
  b.add(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 14).rotateX(Math.PI / 2), C.dark, -0.45, 0.38, 0.5).add(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 14).rotateX(Math.PI / 2), C.dark, -0.45, 0.38, -0.5);
  b.box(0.08, 0.5, 0.08, C.dark, 0.75, 0, 0.3).box(0.08, 0.5, 0.08, C.dark, 0.75, 0, -0.3);
  b.box(0.55, 0.45, 0.6, C.brick, 0.45, 1.18, 0, 0, 0.08).box(0.3, 0.18, 0.04, 0x3a1a12, 0.45, 1.25, 0.31, 0, 0.02).cyl(0.06, 0.06, 0.5, C.dark, 0.6, 1.6, -0.15, 8);
  b.cyl(0.33, 0.32, 0.05, C.crust, -0.35, 1.18, 0, 16).cyl(0.29, 0.29, 0.02, C.cheese, -0.35, 1.22, 0, 16);
  b.cyl(0.03, 0.03, 1.6, C.steelD, -0.75, 1.15, 0, 6);
  for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.2, 0.45, 3, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? C.white : C.red, -0.75, 2.75, 0);
  return b.mesh();
}
