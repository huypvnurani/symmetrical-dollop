// Hình 3D của Tầng 2 (VIP Lounge & Skybar): 5 chủ đề theo bản đồ. Gốc toạ độ y = 0 là mặt sàn tầng 2; view.js đặt cả nhóm lên cao F2.h.
import * as THREE from 'three';
import { C, Build, plant, lantern, neon, person, speaker } from './models.js';
import { F2, STAIR2, F2_AT, F2_SOFAS, F2_FEATURE } from './sim.js';

// Phố thường: VIP Lounge · Phố cổ: Gác Mái Gỗ · Bãi biển: Skybar Ngắm Biển · Phố đêm: Rooftop Club Neon · Đồi thông: Lounge Lò Sưởi
const TH = [
  { a: 0x8c5a4a, b: 0x7d4e40, wall: 0x4a3350, trim: C.gold, base: 0x2f2136, seat: 0x7a2f52, top: 0xfff6e8, ring: C.gold, rail: C.gold, sofa: 0x6b2a48 },
  { a: 0xb07a45, b: 0x9c6838, wall: 0xd9a866, trim: 0x5a3420, base: 0x7a4a2a, seat: 0xc23b2a, top: 0x7a4a2a, ring: 0xd99a5b, rail: 0x5a3420, sofa: 0x9c3324, low: true },
  { a: 0xe9d0a2, b: 0xdcbf8b, wall: null, trim: 0xffffff, base: 0x2f8fc4, seat: 0x2f8fc4, top: 0xffffff, ring: 0x9fd8ea, rail: 0xffffff, sofa: 0xf4f8fa, umbrella: true },
  { a: 0x3a3158, b: 0x2f2749, wall: 0x241d3a, trim: 0xff5fa2, base: 0x2fd0c8, seat: 0x8a3fd0, top: 0x1f1a30, ring: 0xff5fa2, rail: 0xff5fa2, sofa: 0x5a2f9a, neon: true },
  { a: 0xc08a56, b: 0xae7a48, wall: 0x8f5f3a, trim: 0x5a3420, base: 0x6b4a2e, seat: 0x3f6b4a, top: 0xd99a5b, ring: 0x8a5128, rail: 0x6b4a2e, sofa: 0x4a7355, glass: true },
];
export const theme2 = (map) => TH[map % TH.length];
const glassMat = (o = 0.28, c = 0xbfe6f5) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

// Phần cầu thang ở tầng 1: nửa dưới là bậc thật, nửa trên mờ dần (tầng 2 đang ẩn), gầm thang là tủ chậu cây
export function stairs1(map) {
  const T = theme2(map); const g = new THREE.Group(); const S = STAIR2; const n = 14; const L = S.z1 - S.z0; const d = L / n; const h = F2.h / n;
  const low = new Build(); const hi = new Build();
  for (let i = 0; i < n; i++) (i < 6 ? low : hi).box(S.w - 0.3, i < 6 ? h * (i + 1) : 0.1, d + 0.02, i % 2 ? C.woodL : 0xe3ab6c, 0, i < 6 ? 0 : h * (i + 1) - 0.1, S.z1 - d * (i + 0.5), 0, 0.02);
  for (const x of [-S.w / 2 + 0.08, S.w / 2 - 0.08]) {
    low.box(0.12, 1.05, 0.12, T.trim, x, 0, S.z1 + 0.02, 0, 0.03).ball(0.1, C.gold, x, 1.12, S.z1 + 0.02, 10);
    const len = Math.hypot(L, F2.h); const rx = Math.atan2(F2.h, L); const f = 6 / n;
    low.add(new THREE.BoxGeometry(0.08, 0.08, len * f), T.trim, x, 0.95 + F2.h * f / 2, S.z1 - L * f / 2, rx);
    hi.add(new THREE.BoxGeometry(0.08, 0.08, len * (1 - f)), T.trim, x, 0.95 + F2.h * (1 + f) / 2, S.z1 - L * (1 + f) / 2, rx);
  }
  low.box(S.w - 0.1, 0.85, L * 0.5, C.woodD, 0, 0, S.z0 + L * 0.26, 0, 0.04).box(S.w, 0.08, L * 0.5 + 0.1, C.woodL, 0, 0.85, S.z0 + L * 0.26, 0, 0.03);
  g.add(low.mesh()); const m = hi.mesh(false); m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.32; m.material.depthWrite = false; g.add(m);
  g.position.x = S.x; return g;
}
// Thang máy đồ ăn: tủ inox 2 cửa, đèn báo (userData.lamp); tầng 1 có ống thang chạy lên trần
export function lift(top) {
  const g = new THREE.Group(); const b = new Build();
  b.box(1.0, 0.9, 1.05, C.steelD, 0, 0, 0, 0, 0.04).box(0.12, 1.2, 1.05, C.steel, -0.44, 0.88, 0, 0, 0.03).box(0.12, 1.2, 1.05, C.steel, 0.44, 0.88, 0, 0, 0.03).box(0.9, 1.2, 0.1, 0x5b6872, 0, 0.88, -0.47, 0, 0.02).box(1.06, 0.3, 1.12, C.gold, 0, 2.05, 0, 0, 0.05);
  if (!top) b.box(0.8, 1.1, 0.8, C.steelD, 0, 2.3, -0.1, 0, 0.04);
  for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.09, 0.14, 3), C.dark, s * 0.2, 2.2, 0.58, s > 0 ? 0 : Math.PI);
  g.add(b.mesh()); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glow(0x3fae55)); lamp.position.set(0, 2.2, 0.6); g.add(lamp); g.userData.lamp = lamp;
  return g;
}
// Sàn, tường, lan can kính, lỗ cầu thang và cảnh trí riêng của từng chủ đề
export function base(map) {
  const T = theme2(map); const g = new THREE.Group(); const b = new Build(); const S = STAIR2; const F = F2; const xc = (F.x0 + F.x1) / 2; const w = F.x1 - F.x0; const L = F.z1 - F.z0; const zc = (F.z0 + F.z1) / 2;
  b.box(w + 0.3, 0.35, L + 0.3, T.base, xc, -0.37, zc, 0, 0.05);
  for (let x = F.x0, i = 0; x < F.x1 - 0.01; x++, i++) for (let z = F.z0, j = 0; z < F.z1 - 0.01; z++, j++) {
    const dx = Math.min(1, F.x1 - x); const dz = Math.min(1, F.z1 - z); const odd = T.low || T.glass || T.umbrella ? (j + (i >> 1)) % 2 : (i + j) % 2;
    b.add(new THREE.PlaneGeometry(dx, dz), odd ? T.a : T.b, x + dx / 2, 0, z + dz / 2, -Math.PI / 2);
  }
  // Lỗ thang: nền tối + vài bậc sáng dần xuống phía nam
  const L2 = S.z1 - S.z0; b.box(S.w, 0.02, L2, 0x1d1518, S.x, 0.004, (S.z0 + S.z1) / 2, 0, 0.004);
  for (let i = 0; i < 6; i++) b.box(S.w - 0.3, 0.012, 0.2, new THREE.Color(C.woodL).lerp(new THREE.Color(0x1d1518), i / 6).getHex(), S.x, 0.026, S.z0 + 0.25 + i * 0.42, 0, 0.004);
  for (const x of [-S.w / 2 - 0.06, S.w / 2 + 0.06]) b.box(0.1, 0.1, L2, T.rail, S.x + x, 0.9, (S.z0 + S.z1) / 2, 0, 0.03);
  b.box(S.w + 0.2, 0.1, 0.1, T.rail, S.x, 0.9, S.z1 + 0.04, 0, 0.03);
  for (const [x, z] of [[-1, S.z0], [1, S.z0], [-1, S.z1], [1, S.z1]]) b.box(0.1, 0.95, 0.1, T.rail, S.x + x * (S.w / 2 + 0.06), 0, z, 0, 0.03);
  // Tường sau + tường trái (Skybar biển thì để mở, chỉ có lan can)
  const zb = F.z0 - 0.12; const xl = F.x0 - 0.12;
  if (T.wall != null) {
    if (T.glass) { // vách kính lớn, cột gỗ
      b.box(w + 0.4, 0.4, 0.24, T.wall, xc, 0, zb, 0, 0.04).box(w + 0.4, 0.22, 0.28, T.trim, xc, 2.5, zb, 0, 0.05).box(0.24, 0.4, L + 0.3, T.wall, xl, 0, zc, 0, 0.04).box(0.28, 0.22, L + 0.3, T.trim, xl, 2.5, zc, 0, 0.05);
      for (let x = F.x0; x <= F.x1 + 0.1; x += w / 6) b.box(0.24, 2.6, 0.24, T.trim, x, 0, zb, 0, 0.04); for (let z = F.z0; z <= F.z1 + 0.1; z += L / 5) b.box(0.24, 2.6, 0.24, T.trim, xl, 0, z, 0, 0.04);
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.1), glassMat(0.3)); p1.position.set(xc, 1.45, zb); const p2 = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.1), glassMat(0.3)); p2.rotation.y = Math.PI / 2; p2.position.set(xl, 1.45, zc); g.add(p1, p2);
    } else {
      b.box(w + 0.4, 2.4, 0.24, T.wall, xc, 0, zb, 0, 0.04).box(w + 0.5, 0.14, 0.34, T.trim, xc, 2.4, zb, 0, 0.05).box(0.24, 2.4, L + 0.3, T.wall, xl, 0, zc, 0, 0.04).box(0.34, 0.14, L + 0.4, T.trim, xl, 2.4, zc, 0, 0.05);
      b.box(w + 0.2, 0.35, 0.05, T.base, xc, 0, zb + 0.14, 0, 0.02).box(0.05, 0.35, L, T.base, xl + 0.14, 0, zc, 0, 0.02);
      if (T.low) { for (let x = F.x0 + 2; x < F.x1; x += 4) b.box(0.22, 2.4, 0.1, T.trim, x, 0, zb + 0.15, 0, 0.03); for (let z = F.z0 + 2; z < F.z1; z += 4) b.box(0.1, 2.4, 0.22, T.trim, xl + 0.15, 0, z, 0, 0.03); }
      else for (const z of [2.2, 8.6]) b.box(0.06, 1.3, 1.9, T.trim, xl + 0.14, 0.75, z, 0, 0.03).box(0.08, 1.1, 1.7, T.neon ? 0x3b2f6b : 0x9fd8ea, xl + 0.15, 0.85, z, 0, 0.02);
    }
  }
  // Lan can kính: mặt trước, bên phải (và phía sau, bên trái nếu không có tường)
  const rail = (x, z, len, ry) => { const n = Math.max(1, Math.round(len / 3)); const c = Math.cos(ry); const s = Math.sin(ry); for (let i = 0; i <= n; i++) { const k = -len / 2 + len * i / n; b.box(0.09, 0.95, 0.09, T.rail, x + k * c, 0, z - k * s, 0, 0.02); } b.box(len + 0.1, 0.08, 0.12, T.rail, x, 0.93, z, ry, 0.03); const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.8), glassMat(0.3)); p.material.side = THREE.DoubleSide; p.position.set(x, 0.5, z); p.rotation.y = ry; g.add(p); };
  rail(xc, F.z1, w, 0); rail(F.x1, zc, L, Math.PI / 2); if (T.wall == null) { rail(xc, F.z0, w, 0); rail(F.x0, zc, L, Math.PI / 2); }
  // Ghế sofa dọc lan can trước
  for (const [x, z] of F2_SOFAS) { b.box(2.8, 0.42, 0.85, T.sofa, x, 0, z, 0, 0.1).box(2.8, 0.45, 0.22, T.sofa, x, 0.38, z + 0.36, 0, 0.08); for (const k of [-1, 1]) b.box(0.26, 0.6, 0.85, T.sofa, x + k * 1.35, 0, z, 0, 0.08).box(0.5, 0.26, 0.14, T.trim, x + k * 0.7, 0.44, z + 0.2, 0.2 * k, 0.05); }
  // Vật trang trí chính sát tường sau
  const [fx, fz] = F2_FEATURE;
  if (map === 0) { b.box(2.8, 1.9, 0.6, 0x3a2436, fx, 0, fz, 0, 0.05); for (let r = 0; r < 3; r++) { b.box(2.6, 0.06, 0.66, C.gold, fx, 0.45 + r * 0.5, fz + 0.03, 0, 0.02); for (let i = 0; i < 7; i++) b.cyl(0.05, 0.07, 0.3, [0x7a2f52, 0x2f6b4a, 0xd9a35b][(i + r) % 3], fx - 1.1 + i * 0.36, 0.5 + r * 0.5, fz + 0.18, 8); } }
  else if (map === 1) { b.box(2.8, 1.2, 0.6, 0x7a4a2a, fx, 0, fz, 0, 0.04); for (let i = 0; i < 8; i++) b.box(0.3, 0.24, 0.04, 0xb9733c, fx - 1.05 + (i % 4) * 0.7, 0.2 + Math.floor(i / 4) * 0.5, fz + 0.32, 0, 0.02); b.ball(0.2, 0xf4f1ea, fx - 0.7, 1.36, fz, 10).cyl(0.12, 0.16, 0.4, 0x2f6b8a, fx + 0.2, 1.2, fz, 10).cyl(0.16, 0.1, 0.3, 0xc23b2a, fx + 0.9, 1.2, fz, 10); }
  else if (map === 2) { for (const [i, c] of [0xff6b8a, 0xffc22e, 0x2f8fc4].entries()) b.add(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 3.4, 0.25), c, fx - 0.9 + i * 0.9, 1.05, fz, -0.12).add(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 9, 0.6), C.white, fx - 0.9 + i * 0.9, 1.05, fz + 0.06, -0.12); b.box(2.8, 0.3, 0.6, C.woodL, fx, 0, fz, 0, 0.05); }
  else if (map === 3) { b.box(2.8, 1.1, 0.7, 0x1a1530, fx, 0, fz, 0, 0.05); for (let i = 0; i < 6; i++) b.box(0.3, 0.3, 0.04, [0xff5fa2, 0x2fd0c8, 0x8a3fd0][i % 3], fx - 1.1 + i * 0.44, 0.4, fz + 0.36, 0, 0.02); const n1 = neon(3.4, 0xff5fa2); at(n1, fx, 1.35, fz - 0.4); const n2 = neon(4, 0x8a5fff); at(n2, 8.6, 1.35, F.z0 + 0.1); g.add(n1, n2); }
  else { b.box(2.6, 1.5, 0.8, C.brick, fx, 0, fz, 0, 0.06).box(2.9, 0.16, 1, 0xe8d3b5, fx, 1.5, fz, 0, 0.04).box(1.3, 0.85, 0.1, 0x2a1810, fx, 0.1, fz + 0.38, 0, 0.03).box(1.0, 1.4, 0.6, C.brickD, fx, 1.64, fz - 0.05, 0, 0.05); for (const k of [-0.25, 0.1, 0.35]) b.cyl(0.08, 0.08, 0.3, C.woodD, fx + k, 0.12, fz + 0.5, 6); const fire = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), glow(0xff8a1f)); fire.position.set(fx, 0.5, fz + 0.48); g.add(fire); g.userData.fire = fire; }
  const m = b.mesh(false); m.receiveShadow = true; g.add(m);
  if (map === 1) for (let x = -10; x <= 13; x += 3.8) g.add(at(lantern(Math.round(x) % 2 ? 0xd9432f : 0xffb02e), x, 1.75, F.z0 + 0.5));
  if (map === 3) for (const [z, c] of [[-8.4, 0x2fd0c8], [0.2, 0xff5fa2]]) g.add(at(neon(2.6, c), F.x0 + 0.1, 1.2, z, Math.PI / 2));
  return g;
}
// Bàn VIP 4 ghế: bàn thấp + đệm ngồi (Phố cổ), dù trắng (Bãi biển), viền sáng (Phố đêm)
export function table2(map) {
  const T = theme2(map); const b = new Build(); const y = T.low ? 0.5 : 0.74; const g = new THREE.Group();
  b.cyl(0.86, 0.82, 0.1, T.ring, 0, y, 0, 24).cyl(0.78, 0.78, 0.012, T.top, 0, y + 0.095, 0, 24).cyl(0.12, 0.12, y, C.dark, 0, 0, 0, 10).cyl(0.42, 0.5, 0.06, C.dark, 0, 0, 0, 14);
  for (const [x, z] of [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]]) chair(b, T, x, z, Math.atan2(-x, -z));
  if (T.umbrella) { b.cyl(0.04, 0.04, 2.0, C.white, 0, 0.8, 0, 6); for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(0.95, 0.4, 3, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? 0xf4f8fa : 0xffffff, 0, 2.6, 0); }
  else b.cyl(0.07, 0.09, 0.14, C.white, 0, y + 0.1, 0, 8).ball(0.05, 0xffb02e, 0, y + 0.29, 0, 6); // nến
  g.add(b.mesh());
  if (T.neon) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 6, 28), glow(0xff5fa2)); r.rotation.x = Math.PI / 2; r.position.y = y + 0.05; g.add(r); }
  return g;
}
function chair(b, T, x, z, ry) {
  if (T.low) { b.cyl(0.4, 0.42, 0.2, T.seat, x, 0.02, z, 16).cyl(0.3, 0.3, 0.04, 0xf2c14e, x, 0.21, z, 14); return; }
  const s = Math.sin(ry); const c = Math.cos(ry);
  b.box(0.7, 0.18, 0.66, T.seat, x, 0.34, z, ry, 0.08).box(0.7, 0.55, 0.14, T.seat, x - s * 0.32, 0.45, z - c * 0.32, ry, 0.07).cyl(0.05, 0.05, 0.34, C.dark, x, 0, z, 8).cyl(0.24, 0.26, 0.04, C.dark, x, 0, z, 12);
}
// Bàn dài đặt trước 6 ghế: khăn trải, khay bày sẵn ở giữa, biển "Đã đặt"
export function resvTable(map, seats) {
  const T = theme2(map); const b = new Build();
  b.box(4.6, 0.12, 1.5, T.ring, 0, 0.72, 0, 0, 0.05).box(4.4, 0.03, 1.34, T.top, 0, 0.835, 0, 0, 0.012).box(4.4, 0.02, 0.4, T.seat, 0, 0.855, 0, 0, 0.008);
  for (const x of [-1.9, 1.9]) b.box(0.18, 0.72, 1.1, C.dark, x, 0, 0, 0, 0.04);
  for (const [x, z] of seats) chair(b, T, x, z, z > 0 ? Math.PI : 0);
  return b.mesh();
}
// Skybar: quầy dài theo trục z, kệ rượu sát tường, đèn rọi; Bãi biển có mái lá
export function bar(map) {
  const T = theme2(map); const b = new Build(); const g = new THREE.Group();
  b.box(1.0, 0.95, 5.3, T.neon ? 0x1a1530 : T.low || T.glass ? C.woodD : T.umbrella ? 0xd9b27a : 0x4a2c3e, 0, 0, 0, 0, 0.05).box(1.25, 0.12, 5.5, T.umbrella ? C.woodL : 0xf4f1ea, 0, 0.95, 0, 0, 0.04);
  for (let i = 0; i < 6; i++) b.box(0.05, 0.6, 0.6, T.trim, 0.5, 0.18, -2.2 + i * 0.88, 0, 0.02);
  b.box(0.35, 0.3, 0.5, C.steel, -0.3, 1.07, -2.2, 0, 0.04).cyl(0.11, 0.09, 0.34, C.steel, -0.3, 1.07, 0.2, 12).cyl(0.12, 0.12, 0.05, C.steelD, -0.3, 1.41, 0.2, 12).cyl(0.13, 0.1, 0.3, 0xbfe0f5, -0.3, 1.07, 0.75, 10); // máy pha, bình lắc, máy xay
  const x = F2.x0 + 0.24 - F2_AT.bar[0];
  if (T.wall != null) for (let r = 0; r < 3; r++) { b.box(0.34, 0.07, 4.6, C.woodD, x, 0.75 + r * 0.55, 0, 0, 0.02); for (let i = 0; i < 11; i++) b.cyl(0.05, 0.075, 0.32, [0x7a2f52, 0x2f8a45, 0xd98b2f, 0x3b82c4, 0xe8453a][(i * 3 + r) % 5], x, 0.82 + r * 0.55, -2 + i * 0.4, 8); }
  for (let i = 0; i < 3; i++) b.cyl(0.27, 0.25, 0.1, T.seat, 1.0, 0.62, 1.2 + i * 0.7, 14).cyl(0.05, 0.05, 0.62, C.steelD, 1.0, 0, 1.2 + i * 0.7, 8);
  if (T.umbrella) { for (const z of [-2.5, 2.5]) b.cyl(0.07, 0.08, 2.4, C.woodL, -0.5, 0, z, 8); b.add(new THREE.ConeGeometry(1.3, 0.8, 4, 1, false, Math.PI / 4).scale(1, 1, 3.2), 0xd9b25a, -0.5, 2.7, 0); }
  g.add(b.mesh());
  if (T.neon) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 5.3), glow(0x2fd0c8)); s.position.set(0.62, 0.9, 0); g.add(s); }
  return g;
}
// Bếp Lộ Thiên / Lò Đá: bệ đá + lò vòm nhỏ, miệng lò (userData.mouth) sáng khi đang nướng
export function grill() {
  const g = new THREE.Group(); const b = new Build();
  b.box(3.3, 0.86, 1.4, 0x8a8f96, 0, 0, 0, 0, 0.06).box(3.4, 0.1, 1.5, 0x4a4f57, 0, 0.86, 0, 0, 0.03).add(new THREE.SphereGeometry(0.7, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0xb9b2a4, 0, 0.95, -0.12).cyl(0.14, 0.17, 0.7, 0x4a4f57, 0, 1.5, -0.35, 10);
  for (let i = 0; i < 7; i++) b.ball(0.13, i % 2 ? 0xa59e90 : 0xcfc8ba, Math.cos(i * Math.PI / 6) * 0.5, 0.98 + Math.sin(i * Math.PI / 6) * 0.42, 0.5, 7);
  b.box(0.7, 0.03, 0.7, C.woodL, -1.2, 0.955, 0, 0, 0.01).box(0.7, 0.03, 0.7, C.woodL, 1.2, 0.955, 0, 0, 0.01);
  g.add(b.mesh()); const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16, 0, Math.PI), glow(0x2a1410)); mouth.position.set(0, 0.97, 0.56); g.add(mouth); g.userData.mouth = mouth; return g;
}
// Sân khấu: bục tròn, nhạc công, loa; Phố đêm là bàn DJ. userData.lights chỉ hiện trong Giờ Nhạc Sống
export function stage(map) {
  const T = theme2(map); const g = new THREE.Group(); const b = new Build();
  b.box(3, 0.24, 3.4, C.dark, 0, 0, 0, 0, 0.05).box(2.8, 0.04, 3.2, T.neon ? 0x4a2f7a : 0xb9733c, 0, 0.23, 0, 0, 0.02);
  if (T.neon) { b.box(0.8, 0.9, 1.9, 0x1a1530, 0.6, 0.26, 0, 0, 0.05); for (const z of [-0.5, 0.5]) b.cyl(0.3, 0.3, 0.05, 0x111111, 0.6, 1.16, z, 18).cyl(0.1, 0.1, 0.06, 0xff5fa2, 0.6, 1.16, z, 10); }
  else b.cyl(0.03, 0.03, 1.25, C.dark, 0.75, 0.26, 0, 6).ball(0.08, C.steelD, 0.75, 1.55, 0, 8).cyl(0.2, 0.2, 0.03, C.dark, 0.75, 0.26, 0, 12);
  g.add(b.mesh());
  const pl = person('customer', 0.62); at(pl, -0.15, 0.26, 0, Math.PI / 2); g.add(pl); g.userData.player = pl;
  if (!T.neon) { const gt = new Build().ball(0.2, 0xc9762b, 0, 0, 0, 10).ball(0.15, 0xc9762b, 0, 0.24, 0, 10).box(0.07, 0.6, 0.05, C.woodD, 0, 0.3, 0, 0, 0.01).mesh(); gt.position.set(0.05, 0.42, 0.34); gt.rotation.set(1.1, 0, 0); pl.add(gt); }
  for (const z of [-1.4, 1.4]) { const s = speaker(); at(s, 1, 0.26, z, Math.PI / 2); g.add(s); }
  const L = new THREE.Group(); for (const [i, c] of [0xff5fa2, 0xffc22e, 0x2fd0c8].entries()) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.6, 14, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); m.position.set(0, 1.6, (i - 1) * 1.0); L.add(m); }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshLambertMaterial({ color: 0xdfe9f0, flatShading: true, emissive: 0x555566 })); ball.position.y = 2.95; L.add(ball);
  L.visible = false; g.add(L); g.userData.lights = L; g.userData.ball = ball; return g;
}
// Nâng cấp trang trí: ban công cây xanh → đèn chùm; điều hoà treo tường
export function decor2(map, lv, ac) {
  const g = new THREE.Group(); const T = theme2(map);
  if (lv) for (const x of [-10.8, -8, -1.7, 4.6, 10.6]) g.add(at(plant(0.85), x, 0, F2.z1 - 0.55));
  const lamp = (x, z) => {
    const o = new THREE.Group(); const b = new Build(); b.cyl(0.02, 0.02, 0.7, T.trim, 0, 0.35, 0, 5).add(new THREE.TorusGeometry(0.5, 0.045, 6, 20), T.trim, 0, 0.3, 0, Math.PI / 2).add(new THREE.TorusGeometry(0.28, 0.035, 6, 16), T.trim, 0, 0.12, 0, Math.PI / 2); o.add(b.mesh(false));
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glow(T.neon ? 0xc79bff : 0xfff0b8)); for (let i = 0; i < 8; i++) { const m = d.clone(); m.position.set(Math.cos(i * Math.PI / 4) * 0.5, 0.38, Math.sin(i * Math.PI / 4) * 0.5); o.add(m); }
    return at(o, x, 2.5, z);
  };
  if (lv >= 2) g.add(lamp(-0.9, -5.4), lamp(5.3, -5.4)); if (lv >= 3) g.add(lamp(5.3, 0.6), lamp(-6.4, 1));
  if (lv >= 3) for (const z of [-8.4, -5, -0.4, 3.4]) g.add(at(plant(0.8), F2.x1 - 0.55, 0, z));
  if (lv >= 4) { const b = new Build(); for (let i = 0; i < 24; i++) b.ball(0.07, [0xffd23f, 0xff6b8a, 0x6bd3ff][i % 3], F2.x0 + 0.6 + i * 1.1, 1.25 - Math.abs(Math.sin(i * 0.8)) * 0.2, F2.z1 - 0.02, 6); const m = b.mesh(false); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); g.add(m); }
  const b = new Build(); for (let i = 0; i < ac; i++) b.box(1.5, 0.45, 0.32, C.white, [-1.6, 8.8, 12][i], 1.85, F2.z0 + 0.2, 0, 0.08).box(1.2, 0.05, 0.05, 0x8fb8c8, [-1.6, 8.8, 12][i], 1.93, F2.z0 + 0.37, 0, 0.01); if (ac) g.add(b.mesh(false));
  return g;
}
