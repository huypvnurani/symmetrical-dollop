// Vẽ tiệm bằng Three.js: đọc trạng thái từ Sim mỗi khung hình, không tự quyết định luật chơi.
import * as THREE from 'three';
import * as M from './models.js';
import * as F2V from './floor2.js';

const YACHT_Z = -36.4; // du thuyền đậu cuối cầu tàu
const SEA_Z = -50; // Bãi biển: phía bắc sông là dải cát rồi tới biển
const VIP_GATE = [11.9, 13.7]; // lối vào phòng VIP trên hàng rào trái sân

export const ZOOM_MIN = 0.7, ZOOM_MAX = 2.8;
import { staffName, F2, F2_AT, LIFT2, STAIR2 } from './sim.js';
import { CARPARK, CAR_ROWS, FERRY, WZ, STAIRS, RIVER, LOT, lotRows, TUNNEL, WEST_WALK, roadSegs, DOOR, BACK_DOOR, FARM, MILL, DAIRY, HEATER, BOOTH, STALL, BIKE_AT, K_X, BK, BK2, BELT1, BELT2_Z, CZ, SIDE_X, ROAD_N, ROAD_S } from './sim.js';
import { FLOOR, PADS, DISHES, BUS_STOP, BUS_LANE, TRAM_STOP, RAIL_CROSS, AIRPORT, SIDEWALKS, STREET, HOUSES, DRONE_DOCK, branchName, TRUCK, PALLET, ING_IDS, INGS, PORTION, RACK_MAX, SKUS } from './sim.js';

const FONT = '800 {s}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const FLY = 0.24; // giây bay của món đồ
const COIN_MAX = 60;
const fl = (o) => (o && o.f === 2 ? 2 : 1); // vật / người thuộc tầng nào
const MID = 2.2; // giữa cầu thang: qua mốc này thì đổi sang vẽ tầng kia

// Khung cảnh từng chi nhánh (chi nhánh thứ 5 quay lại cảnh đầu)
const THEMES = [ // theo bản đồ: Phố thường, Phố cổ, Bãi biển, Phố đêm, Đồi thông
  { grass: 0x8cc36a, path: 0xd8cbb4, tree: 'round' },
  { grass: 0x9cbf6e, path: 0xc9b08a, tree: 'round', tile: 0xe2bf8e, tileB: 0xcfa676, wall: 0xf2d27a, trim: 0x8a2f1f, base: 0x6b4a2e, lantern: true },
  { grass: 0xeed9a4, path: 0xd9c08a, tree: 'palm', tile: 0xd6ecf2, tileB: 0xb9dbe6, yard: 0xf2e2b8, yardB: 0xe6d29f, wall: 0xe8f4f8, trim: 0x2f8fc4, base: 0xf2c14e, sea: true },
  { grass: 0x5f7a8f, path: 0x3e4752, tree: 'building', tile: 0x6b5a80, tileB: 0x5a4a6e, yard: 0x7d6f8f, yardB: 0x6f6182, wall: 0x4a3f5e, trim: 0xff5fa2, base: 0x2fd0c8, dusk: true },
  { grass: 0xeef3f5, path: 0xcfd8dc, tree: 'pine', tile: 0xe8d2b0, tileB: 0xd9bf98, yard: 0x9cae7e, yardB: 0x8fa271, wall: 0x9c6b45, trim: 0xf4f8fa, base: 0x6b4a2e, snow: true },
];
const roofY = (h) => (h.d === 3 ? 6.2 : 3.3); // độ cao ghim / tim trên nóc (toà chung cư cao hơn)
const SKU_COL = ['#e8453a', '#ffcf4d', '#c4553a', '#4d8fd0', '#6f8f3a', '#8a5a2e', '#ff9f1c']; // màu chấm từng loại bánh trên bong bóng
const PAINT = [null, 0xf7d6e0, 0xd9ecd0, 0xfff1b8];
const SCOOTER_COLS = [0xe8453a, 0x4d7fd0, 0x46a06b, 0xf2c14e, 0x7a5bb5, 0x50697d];

// Chữ / hình vẽ trên canvas → texture
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const ctx = c.getContext('2d');
  t.userData = { redraw: (...a) => { ctx.clearRect(0, 0, w, h); draw(ctx, ...a); t.needsUpdate = true; } };
  return t;
}
const font = (ctx, s) => { ctx.font = FONT.replace('{s}', s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; };
function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#e09a12'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(x, y, r * 0.74, 0, 7); ctx.fill();
}
// Thu nhỏ chữ cho vừa bề ngang
function fitText(ctx, text, size, maxW) { font(ctx, size); while (size > 20 && ctx.measureText(text).width > maxW) font(ctx, --size); }
const moodKey = (m) => (m >= 70 ? 'happy' : m >= 40 ? 'ok' : 'sad');
const MOOD_COL = { happy: '#3fae55', ok: '#f2b632', sad: '#e2513c' };
// Mặt khách vẽ bằng canvas (không dùng emoji)
function face(ctx, x, y, r, key) {
  ctx.fillStyle = MOOD_COL[key]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#3a2018';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.34, y - r * 0.18, r * 0.11, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#3a2018'; ctx.lineWidth = r * 0.13; ctx.lineCap = 'round'; ctx.beginPath();
  if (key === 'happy') ctx.arc(x, y + r * 0.08, r * 0.42, 0.2 * Math.PI, 0.8 * Math.PI);
  else if (key === 'ok') { ctx.moveTo(x - r * 0.36, y + r * 0.35); ctx.lineTo(x + r * 0.36, y + r * 0.35); }
  else ctx.arc(x, y + r * 0.72, r * 0.42, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke();
}
// Hình nhỏ của món phụ cho bong bóng gọi món
function dishIcon(ctx, id, x, y) {
  if (id === 'drink') {
    ctx.fillStyle = '#e8453a'; ctx.beginPath(); ctx.moveTo(x - 20, y - 24); ctx.lineTo(x + 20, y - 24); ctx.lineTo(x + 14, y + 28); ctx.lineTo(x - 14, y + 28); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 22, y - 30, 44, 8); ctx.fillRect(x + 4, y - 46, 5, 18);
  } else if (id === 'icecream') {
    ctx.fillStyle = '#d9a35b'; ctx.beginPath(); ctx.moveTo(x - 18, y - 4); ctx.lineTo(x + 18, y - 4); ctx.lineTo(x, y + 32); ctx.fill();
    ctx.fillStyle = '#ffc6d9'; ctx.beginPath(); ctx.arc(x, y - 12, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(x, y - 28, 13, 0, 7); ctx.fill();
  } else if (id === 'pizza') {
    ctx.fillStyle = '#d9963f'; ctx.beginPath(); ctx.arc(x, y, 36, 0, 7); ctx.fill(); ctx.fillStyle = '#ffcf4d'; ctx.beginPath(); ctx.arc(x, y, 29, 0, 7); ctx.fill();
    ctx.fillStyle = '#a8281c'; for (const [dx, dy] of [[-10, -11], [12, -5], [-2, 13]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 6.5, 0, 7); ctx.fill(); }
  } else if (id === 'juice2') { // cocktail cà chua
    ctx.fillStyle = '#e8453a'; ctx.beginPath(); ctx.moveTo(x - 28, y - 24); ctx.lineTo(x + 28, y - 24); ctx.lineTo(x, y + 8); ctx.fill();
    ctx.fillStyle = '#8fb8c8'; ctx.fillRect(x - 2.5, y + 6, 5, 22); ctx.fillRect(x - 15, y + 27, 30, 5); ctx.fillStyle = '#3f9142'; ctx.fillRect(x + 8, y - 42, 5, 26);
  } else if (id === 'shake2') { // milkshake kem
    ctx.fillStyle = '#f59ab9'; ctx.beginPath(); ctx.moveTo(x - 19, y - 14); ctx.lineTo(x + 19, y - 14); ctx.lineTo(x + 13, y + 32); ctx.lineTo(x - 13, y + 32); ctx.fill();
    ctx.fillStyle = '#ffe9c9'; ctx.beginPath(); ctx.arc(x, y - 18, 18, 0, 7); ctx.fill(); ctx.fillStyle = '#e8453a'; ctx.beginPath(); ctx.arc(x, y - 38, 6, 0, 7); ctx.fill();
  } else if (id === 'macc2') { // macchiato phô mai
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(x - 20, y - 20, 40, 50, 8); ctx.fill(); ctx.fillStyle = '#ffdf8a'; ctx.beginPath(); ctx.roundRect(x - 20, y - 26, 40, 18, 8); ctx.fill();
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + 22, y + 6, 11, -1.4, 1.4); ctx.stroke();
  } else {
    ctx.fillStyle = '#d9432f'; ctx.fillRect(x - 24, y - 2, 48, 30); ctx.fillStyle = '#fff'; ctx.fillRect(x - 24, y + 6, 48, 5);
    ctx.fillStyle = '#c4762a'; for (const [dx, dy] of [[-10, -8], [10, -10], [0, -18]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 11, 0, 7); ctx.fill(); }
  }
}

const dishIconAt = (ctx, id, x, y) => { ctx.save(); ctx.translate(x, y); ctx.scale(0.62, 0.62); dishIcon(ctx, id, 0, 0); ctx.restore(); };

export class View {
  constructor(canvas, sim) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 120);
    this.look = new THREE.Vector3(sim.player.x, 0, sim.player.z);
    this.hemi = new THREE.HemisphereLight(0xfff6e6, 0xc9a98a, 2.1); s.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffe9c4, 2.2); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    s.add(sun, sun.target);
    // Lớp vẽ 0 = tầng 1, lớp 1 = tầng 2. Xem tầng 2 thì vẽ 2 lượt: tầng 1 → màng tối → tầng 2 (render)
    this.hemi.layers.enable(1); sun.layers.enable(1); this.vf = 1; this.peek = null; this.dimK = 0;
    this.dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x1a1016, transparent: true, opacity: 0, depthTest: false })); this.dimScene = new THREE.Scene(); this.dimScene.add(this.dim); this.dimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);

    // Món đồ: mỗi loại 1 InstancedMesh
    this.inst = {};
    for (const [k, g] of Object.entries(M.itemGeos())) {
      const m = new THREE.InstancedMesh(g, M.mat, k === 'coin' ? 900 : 300);
      m.castShadow = true; m.frustumCulled = false; m.count = 0; s.add(m); this.inst[k] = m;
    }
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.up = new THREE.Vector3(0, 1, 0);

    // Mũi tên hướng dẫn
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 4), new THREE.MeshLambertMaterial({ color: 0xffc22e, emissive: 0x8a5a00 }));
    this.arrow.rotation.x = Math.PI; this.arrow.castShadow = true; s.add(this.arrow);
    // Vòng dưới chân người chơi
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
    this.ring.rotation.x = -Math.PI / 2; s.add(this.ring);

    this.tex = {}; // texture dùng chung (mặt khách, món phụ, bong bóng)
    this.bubbles = []; // bong bóng số bánh của khách đầu mỗi quầy
    this.floatTex = new Map();
    this.setSim(sim);
    this.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +localStorage.getItem('yuhpizza.zoom') || 1.15));
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  // Dựng lại toàn cảnh theo tiến trình (lúc mở game hoặc nạp bản lưu khác)
  setSim(sim) {
    this.sim = sim; this.wz = sim.kz ? WZ : 0; // bếp mở rộng: tường sau lùi
    if (this.world) { this.scene.remove(this.world); for (const f of this.floats || []) this.scene.remove(f.s); }
    const T = this.theme = THEMES[sim.map % THEMES.length];
    this.scene.background = new THREE.Color(T.grass);
    this.hemi.intensity = T.dusk ? 1.5 : 2.1; this.sun.intensity = T.dusk ? 1.4 : 2.2; this.sun.color.setHex(T.dusk ? 0xffc8a0 : 0xffe9c4);
    const w = this.world = new THREE.Group(); this.scene.add(w);
    this.people = new Map(); this.fly = []; this.pads = new Map(); this.pops = []; this.zones = []; this.hidden = new Map(); this.time = 0; this.f2 = null; this.f2Decor = null; this.f2Parts = {}; this.resvTag = null; for (const q of this.pileTags?.values() || []) this.scene.remove(q.s); this.pileTags = new Map(); this.floats = [];
    const put = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; w.add(o); return o; };
    this.put = put;
    this.put2 = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; o.traverse((q) => q.layers.set(1)); this.f2.add(o); return o; }; // đặt lên tầng 2

    // Mặt đất chia 2 phần, giữa là lòng sông thấp chảy ngang phía bắc (mọi bản đồ); Bãi biển: xa hơn nữa là biển
    const flat = (x, z, w, d, col, y, mat = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: col, ...mat })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; w0.add(m); return m; };
    const w0 = w; const GX = 15; const GW = 260; const water = T.snow ? 0x9fd3e6 : T.dusk ? 0x3f6f8f : 0x5cc4e0;
    flat(GX, (RIVER.z1 + 130) / 2, GW, 130 - RIVER.z1, T.grass, -0.14);
    const nz = T.sea ? SEA_Z : -130; flat(GX, (nz + RIVER.z0) / 2, GW, RIVER.z0 - nz, T.grass, -0.14);
    if (T.sea) flat(GX, SEA_Z - 45, GW, 90, 0x5cc4e0, -0.3);
    flat(GX, (RIVER.z0 + RIVER.z1) / 2, GW, RIVER.z1 - RIVER.z0 + 0.4, water, RIVER.y); w.add(M.riverBanks(RIVER, GW, GX));
    this.roadMesh = null; this.buildRoads(); this.overWater(BUS_LANE.mid, BUS_LANE.x1 - BUS_LANE.x0); // đường lớn + cầu xe qua sông: có sẵn từ đầu
    w.add(new M.Build().box(1.4, 0.12, DOOR.z1 - DOOR.z0, T.path, FLOOR.x1 + 0.1, -0.14, (DOOR.z0 + DOOR.z1) / 2).mesh(false));
    w.add(new M.Build().box(1.3, 0.1, 1.8, T.path, FLOOR.x0 - 0.6, -0.13, (BACK_DOOR.z0 + BACK_DOOR.z1) / 2).mesh(false)); // bậc cửa sau
    this.floorMesh = null; this.layFloor();
    this.wallMesh = null; this.paintWalls();
    const fx = FLOOR.x1 - 0.1; const fz0 = FLOOR.z0 + this.wz; put(M.fence(DOOR.z0 - fz0), fx, (fz0 + DOOR.z0) / 2, Math.PI / 2); put(M.fence(FLOOR.z1 - 0.1 - DOOR.z1), fx, (DOOR.z1 + FLOOR.z1 - 0.1) / 2, Math.PI / 2);
    put(M.plant(1.1), 15.1, DOOR.z0 - 0.7); put(M.plant(1.1), 15.1, DOOR.z1 + 0.6); // 2 bên cửa ra vào, không chắn lối
    // Cây / toà nhà (Phố đêm) trang trí: đặt ngoài mọi chỗ chơi; lỡ che nhân vật thì mờ đi như nhà kho
    const trees = [[43.6, 14, 1.3], [43.6, 38, 1.2], [53.6, -23, 1.5], [55, 20, 1.6], [55, 34, 1.3], [-21, 25, 1.5], [-30, 27, 1.3], [-34, 36, 1.4], [-31, 46, 1.2], [-24, -21, 1.6], [-33, -22, 1.3], [-10, -25.5, 1.4], [4, -25.8, 1.2]];
    const deco = [];
    for (const [x, z, s] of trees) {
      const o = T.tree === 'palm' ? M.palm(s) : T.tree === 'pine' ? M.pine(s, T.snow) : T.tree === 'building' ? M.building(1.6 + s, 3 + s * 3, 2.6, [0x6c5b8a, 0x4b6584, 0x8a5b6c][Math.round(s * 10) % 3]) : M.tree(s);
      put(o, x, z, T.tree === 'building' ? 0 : x); deco.push(o);
    }

    this.hook = put(M.mixer(), sim.mixer.box[0], sim.mixer.box[1]).userData.hook;
    put(M.prep(), sim.prep.box[0], sim.prep.box[1]);
    put(M.counter(), sim.counter.box[0], sim.counter.box[1]);
    put(M.bin(), sim.bin.box[0], sim.bin.box[1]);
    for (const st of [sim.mixer, sim.prep, sim.counter]) this.zone(st);
    this.ovens = []; sim.ovens.slice(0, 1).forEach((o) => this.addOven(o));
    put(M.table(this.tableKind(sim.tables[0])), sim.tables[0].x, sim.tables[0].z);
    this.hook2 = null; this.busMesh = null; this.tramMesh = null; this.planeMesh = null; this.ferryMesh = null; this.pierMesh = null; this.railMesh = null; this.etas = [];
    this.belts = {}; this.bikes = []; this.slots = []; this.mascots = []; this.occluders = []; this.signPost = null; this.blades = null; this.board = null; this.carSlots = null; this.bridgeMesh = null; this.homesMesh = null; this.homePins = []; this.hearts = []; this.heartKey = null; this.bookTag = null; this.bookKey = null; this.bigMascot = null; this.bigMascotBox = null; this.adMesh = null;
    for (const o of deco) this.occluder(o); // cây / toà nhà trang trí che nhân vật thì mờ đi
    this.decor = new THREE.Group(); w.add(this.decor);
    this.fieldMeshes = {}; this.cows = []; this.fires = []; this.truckMesh = null; this.trays = null; this.trayKey = null; this.rackMesh = null; this.rackKey = null; this.yachtMesh = null; this.lightBase = null; this.nightK = 0;
    this.mapDecor();
    for (const id of sim.unlocked) this.addUnlocked(id, false);
    if (!sim.has('yard')) this.edge = put(M.fence(FLOOR.x1 - FLOOR.x0 - 0.2), (FLOOR.x0 + FLOOR.x1) / 2, FLOOR.z1 - 0.1);
    this.buildDecor();
    this.syncPads();
    this.tier = -1;
    this.look.set(sim.player.x, sim.floorY(sim.player), sim.player.z); this.peek = null; this.setFloor(this.wantFloor());
    this.faultG = null; this.rain = null; this.setWeather();
  }
  // Thời tiết: mưa thì tối trời + hạt mưa rơi quanh camera, nắng thì sáng hơn
  setWeather() {
    const w = this.sim.weather; const T = this.theme;
    const base = T.dusk ? 1.5 : 2.1; const sun = T.dusk ? 1.4 : 2.2;
    this.hemi.intensity = base * (w === 'rain' ? 0.75 : w === 'sun' ? 1.08 : 1); this.sun.intensity = sun * (w === 'rain' ? 0.45 : w === 'sun' ? 1.15 : 1);
    this.lightBase = { hemi: this.hemi.intensity, sun: this.sun.intensity, bg: new THREE.Color(T.grass).multiplyScalar(w === 'rain' ? 0.75 : 1) };
    this.scene.background = new THREE.Color(T.grass).multiplyScalar(w === 'rain' ? 0.75 : 1);
    if (w === 'rain' && !this.rain) {
      const n = 700; const pos = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60; const y = Math.random() * 18; const z = (Math.random() - 0.5) * 60; pos.set([x, y, z, x - 0.08, y - 0.6, z - 0.08], i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.55 })); this.rain.frustumCulled = false;
      this.scene.add(this.rain);
    } else if (w !== 'rain' && this.rain) { this.scene.remove(this.rain); this.rain.geometry.dispose(); this.rain = null; }
  }
  // Sự cố: vòng tròn nhấp nháy + cờ lê, vòng xanh lớn dần khi đứng sửa
  drawFault(t) {
    const f = this.sim.fault;
    if (!f) { if (this.faultG) this.faultG.visible = false; return; }
    if (!this.faultG) {
      const g = this.faultG = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 40), new THREE.MeshBasicMaterial({ color: 0xffc22e, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
      const fill = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ color: 0x2f8a45, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
      fill.rotation.x = -Math.PI / 2; fill.position.y = 0.025; g.add(fill); g.userData.fill = fill;
      const tex = canvasTex(128, 128, (ctx) => {
        ctx.fillStyle = '#ffc22e'; ctx.beginPath(); ctx.arc(64, 64, 56, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#3a2018'; ctx.stroke();
        ctx.save(); ctx.translate(64, 64); ctx.rotate(-Math.PI / 4); ctx.fillStyle = '#3a2018';
        ctx.fillRect(-7, -6, 14, 44); ctx.beginPath(); ctx.arc(0, -18, 18, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffc22e'; ctx.fillRect(-6, -40, 12, 22); ctx.restore();
      }); tex.userData.redraw();
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); sp.renderOrder = 11; sp.scale.set(0.9, 0.9, 1); g.add(sp); g.userData.icon = sp;
      this.scene.add(g);
    }
    const g = this.faultG; g.visible = true; g.position.set(f.x, 0, f.z);
    g.userData.fill.scale.setScalar(Math.max(0.01, Math.min(1, f.t / this.sim.fixTime)));
    g.userData.icon.position.y = 1.7 + Math.abs(Math.sin(t * 4)) * 0.3;
    g.children[0].material.opacity = 0.55 + Math.sin(t * 8) * 0.35;
  }
  // Sàn phòng ăn theo kiểu sàn đã chọn (trang trí); bếp giữ màu theo bản đồ
  layFloor() {
    if (this.floorMesh) this.world.remove(this.floorMesh);
    const st = M.FLOOR_STYLES[this.sim.floorStyle];
    this.floorMesh = M.floor(FLOOR.x0, FLOOR.x1, FLOOR.z0 + this.wz, FLOOR.z1, -1.2, st ? { ...this.theme, ...st } : this.theme); this.world.add(this.floorMesh);
  }
  paintWalls() {
    const T = this.theme; const p = PAINT[this.sim.lv('paint')];
    if (this.wallMesh) this.world.remove(this.wallMesh);
    this.wallMesh = M.walls(FLOOR, BACK_DOOR, p || T.wall || M.C.wall, T.trim || M.C.red, T.base || M.C.teal, this.wz); this.world.add(this.wallMesh);
    this.wallMesh.material = this.wallMesh.material.clone(); this.wallMesh.material.transparent = true; this.wallFade = 1; // để làm mờ khi đứng sau bếp
  }

  tableKind(t) { return t.z > FLOOR.z1 ? (this.sim.map === 2 ? 'beach' : this.sim.map === 4 ? 'camp' : null) : null; } // bàn ngoài sân: Bãi biển ghế dù, Đồi thông khu cắm trại
  zone(st) { // viền nét đứt: chỗ đứng để làm việc
    const geo = new THREE.BufferGeometry(); const pts = [];
    for (let i = 0; i < 14; i++) for (const k of [0, 0.6]) { const a = (i + k) / 14 * Math.PI * 2; for (const rr of [0.86, 0.95]) pts.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); }
    const idx = []; for (let i = 0; i < 14; i++) { const o = i * 4; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    (st.f === 2 ? this.put2 : this.put)(m, st.zone.x, st.zone.z).position.y = 0.015; m.scale.setScalar(Math.min(1, st.zone.r / 1.3)); this.zones.push({ m, st });
  }
  // Hàng rào trái sân: có phòng VIP thì chừa lối 1,8m ngay thảm đỏ (VIP_GATE)
  yardFenceL() {
    if (!this.sim.has('yard')) return;
    for (const f of this.fenceL || []) this.world.remove(f);
    const a0 = FLOOR.z1 + 0.2; const zEnd = this.sim.yardEnd; const seg = (a, b) => this.put(M.fence(b - a), FLOOR.x0 + 0.1, (a + b) / 2, Math.PI / 2);
    this.fenceL = this.sim.has('vip') ? [seg(VIP_GATE[0] - 0.1, VIP_GATE[0]), seg(VIP_GATE[1], zEnd)] : [seg(a0, zEnd)];
  }
  // Mặt đường: vẽ lại mỗi khi có thêm đường / bãi (bộ đường chung M.roads, khai báo ở roadSegs trong sim.js)
  buildRoads() {
    const sim = this.sim; const T = this.theme; if (this.roadMesh) this.world.remove(this.roadMesh);
    const bays = [];
    if (sim.lot) { const n = sim.lot.slots.length; for (let r = 0; r < lotRows(sim.lv('lot')); r++) for (let i = 0; i <= Math.min(LOT.per, n - r * LOT.per); i++) bays.push([LOT.sx + (i - 0.5) * LOT.dx, LOT.sz + r * LOT.dz, 0.07, 1.8]); }
    if (sim.cars) {
      for (const r of CAR_ROWS.slice(0, 1 + sim.lv('carLot'))) for (let i = 0; i <= CARPARK.xs.length; i++) bays.push([CARPARK.xs[0] + (i - 0.5) * CARPARK.bay, r.z, 0.08, CARPARK.deep - 0.5]);
      const s = CAR_ROWS[0]; bays.push([CARPARK.xs[0], s.z, 0.9, 0.18, 0xffd23f], [CARPARK.xs[0], s.z, 0.18, 0.9, 0xffd23f]); // chỗ đầu hàng đầu dành xe ưu tiên
    }
    const skip = [[RIVER.z0 - 0.3, RIVER.z1 + 0.3]]; if (T.sea) skip.push([-200, SEA_Z + 0.3]);
    this.roadMesh = M.roads(roadSegs(sim), {
      walk: T.path, seam: T.dusk ? 0x333b45 : 0xbfb29a, kerb: T.dusk ? 0x7a8592 : 0, skip, bays,
      cross: sim.has('bridge') || sim.has('tunnel') ? null : { x0: BUS_LANE.x0, x1: BUS_LANE.x1, z0: BUS_LANE.cross0, z1: BUS_LANE.cross1 }, // có cầu / hầm thì bỏ vạch qua đường
      plazas: SIDEWALKS.filter((q) => sim.has(q[4])),
    }); this.world.add(this.roadMesh);
  }
  // Đường / ray / đường băng đi qua sông (và biển ở Bãi biển) thì có cầu đỡ
  overWater(cx, w) {
    this.put(M.roadBridge(w, RIVER.z0 - 0.4, RIVER.z1 + 0.4, -RIVER.y), cx, 0); if (this.theme.sea) this.put(M.roadBridge(w, ROAD_N - 44, SEA_Z + 0.4), cx, 0);
  }
  // Nhà lớn có thể che nhân vật: tách vật liệu riêng (trong suốt được) để làm mờ khi đứng sau
  occluder(o) {
    if (!o) return; o.traverse((q) => { if (q.material && !q.material.transparent) { q.material = q.material.clone(); q.material.transparent = true; } });
    (this.occluders ||= []).push(o);
  }
  addOven(o) { const g = this.put(M.oven(), o.box[0], o.box[1]); this.ovens.push({ g, o }); this.zone(o); return g; }

  // ---------- tầng 2 ----------
  // Tầng đang vẽ: người chơi tự xem tầng kia (peek) hoặc theo nhân vật; đang đi cầu thang thì đổi ở giữa chừng
  wantFloor() { const p = this.sim.player; if (!this.f2) return 1; return this.peek || (p.climb ? (this.sim.floorY(p) > MID ? 2 : 1) : fl(p)); }
  setFloor(f) {
    if (this.vf === f) return; this.vf = f;
    for (const o of [...Object.values(this.inst), this.arrow, this.ring]) o.layers.set(f - 1);
  }
  add2(id) { // dựng phần tầng 2; trả về vật để nảy lên khi vừa mua
    const sim = this.sim; const map = sim.map; const P = this.f2Parts;
    if (id === 'floor2') {
      const o = this.put(F2V.stairs1(map), STAIR2.x, 0); P.lift1 = this.put(F2V.lift(false), LIFT2.x, LIFT2.z); this.zone(sim.lift);
      this.f2 = new THREE.Group(); this.f2.position.y = F2.h; this.world.add(this.f2);
      const base = this.put2(F2V.base(map), 0, 0); if (base.userData.fire) this.fires.push(base.userData.fire);
      P.lift2 = this.put2(F2V.lift(true), LIFT2.x, LIFT2.z); this.zone(sim.liftTop);
      // Vòng sáng ở 2 đầu cầu thang: đứng yên vào đây để lên / xuống
      P.rings = [STAIR2.a, STAIR2.b].map(([x, z], i) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, STAIR2.r, 28), new THREE.MeshBasicMaterial({ color: 0xffc22e, transparent: true, opacity: 0.8 })); (i ? this.put2 : this.put)(r, x, z).position.y = 0.02; r.rotation.x = -Math.PI / 2; return r; });
      this.buildDecor2(); this.buildDecor(); return o;
    }
    if (!this.f2) return null;
    if (id.startsWith('f2table')) { const t = sim.tables2.find((q) => q.id === id); return this.put2(F2V.table2(map), t.x, t.z); }
    if (id === 'f2bin') { this.zone(sim.bin2); return this.put2(M.bin(), ...F2_AT.bin); }
    if (id === 'f2bar') { this.zone(sim.bar); return this.put2(F2V.bar(map), ...F2_AT.bar); }
    if (id === 'f2grill') { this.zone(sim.grill); return (P.grill = this.put2(F2V.grill(), ...F2_AT.grill)); }
    if (id === 'f2resv') { const R = sim.resv; return this.put2(F2V.resvTable(map, R.seats.map((s) => [s.dx + s.x - R.x, s.z - R.z])), R.x, R.z); }
    if (id === 'f2stage') { this.zone(sim.stage); return (P.stage = this.put2(F2V.stage(map), ...F2_AT.stage)); }
    return null;
  }
  buildDecor2() {
    if (!this.f2) return; if (this.f2Decor) { this.f2.remove(this.f2Decor); this.f2Decor.traverse((o) => o.geometry?.dispose()); }
    this.f2Decor = this.put2(F2V.decor2(this.sim.map, this.sim.lv('f2decor'), this.sim.lv('f2ac')), 0, 0);
  }
  // Chồng đồ chỉ vẽ tới số này, nhiều hơn thì hiện thẻ ×N (khoang thang máy thấp, quầy bar hẹp)
  cap(p) { const s = this.sim; return p === s.lift?.in || p === s.liftTop?.out ? 9 : p.f === 2 && M.ITEM_H[p.item] > 0.25 ? 2 : p.max; }
  // Đồ ăn, khay, đèn, thẻ đếm giờ của tầng 2 (chỉ gọi khi đang xem tầng 2)
  drawF2(t) {
    const sim = this.sim; const H = F2.h; const low = sim.map === 1 ? -0.24 : 0;
    for (const tb of sim.tables2) for (const s of tb.seats) {
      const c = s.who; const x = tb.x + s.dx * 0.4; const z = tb.z + s.dz * 0.4;
      if (s.food) this.item(c && c.lux ? 'deluxe' : 'pizza', x, H + 0.86 + low, z, s.dx, 0.78);
      if (s.trash) this.item('trash', x, H + 0.86 + low, z, s.dz * 2, 0.85);
      if (c && c.drinkOk && c.drink) this.item(c.drink, x + (s.dx ? 0 : 0.36), H + 0.86 + low, z + (s.dz ? 0 : 0.36), 0, 0.8);
    }
    const R = sim.resv; if (!R) return;
    for (const s of R.seats) { const z = R.z + Math.sign(s.dz) * 0.5; if (s.food) this.item('pizza', s.x, H + 0.87, z, s.x, 0.72); if (s.trash) this.item('trash', s.x, H + 0.87, z, s.x, 0.8); }
    if (R.need && R.state !== 'eat') {
      for (let i = 0; i < R.tray.p; i++) this.item(i < R.tray.lux ? 'deluxe' : 'pizza', R.x - 0.45 + (i % 2) * 0.9, H + 0.88 + (i >> 1) * 0.125, R.z, i, 0.85);
      let k = 0; for (const [id, n] of Object.entries(R.tray.d)) for (let i = 0; i < n; i++, k++) this.item(id, R.x + (k % 2 ? 1 : -1) * (1.15 + (k >> 1) * 0.36), H + 0.88, R.z, 0, 0.85);
    }
  }
  // Thẻ trên bàn đặt trước: giây còn lại + số bánh / đồ uống đã bày
  drawResv() {
    const R = this.sim.resv; if (!R || !this.f2) return; const q = this.sim.resvInfo;
    if (!this.resvTag) {
      const tex = canvasTex(320, 128, (ctx, v) => {
        ctx.fillStyle = !v ? 'rgba(58,32,24,.7)' : v.full ? 'rgba(47,138,69,.94)' : v.state === 'late' ? 'rgba(200,50,35,.94)' : 'rgba(58,32,24,.9)'; ctx.beginPath(); ctx.roundRect(4, 4, 312, 120, 30); ctx.fill();
        ctx.fillStyle = '#fff'; font(ctx, 36);
        if (!v) { ctx.fillText('Bàn đặt trước', 160, 66); return; }
        ctx.fillStyle = '#ffe08a'; ctx.fillText(v.state === 'come' ? 'Khách đang lên' : v.state === 'late' ? `Chờ thêm ${v.t}s` : `Khách tới: ${v.t}s`, 160, 38);
        dishIconAt(ctx, 'pizza', 46, 88); dishIconAt(ctx, 'shake2', 196, 90); ctx.fillStyle = '#fff'; font(ctx, 38); ctx.fillText(`${v.p}/${v.np}`, 112, 90); ctx.fillText(`${v.d}/${v.nd}`, 258, 90);
      });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.renderOrder = 9; s.center.set(0.5, 0); s.scale.set(2.5, 1, 1);
      this.put2(s, R.x, R.z); s.position.y = 2.1; this.resvTag = { s, tex, key: null };
    }
    const eat = R.state === 'eat'; const key = q ? JSON.stringify(q) : ''; this.resvTag.s.visible = !eat;
    if (key !== this.resvTag.key) { this.resvTag.key = key; this.resvTag.tex.userData.redraw(q); }
  }
  animF2(dt, t) {
    const sim = this.sim; const P = this.f2Parts; if (!this.f2) return; const L = sim.lift;
    const col = L.jam ? 0xe2382e : L.state === 'idle' ? 0x3fae55 : Math.sin(t * 12) > 0 ? 0xffc22e : 0x8a5a00;
    for (const g of [P.lift1, P.lift2]) g.userData.lamp.material.color.setHex(col);
    for (const r of P.rings) r.material.opacity = 0.55 + Math.sin(t * 4) * 0.3;
    if (P.grill) P.grill.userData.mouth.material.color.setHex(sim.grill.on ? 0xff7a1f : 0x3a1a12);
    if (P.stage) {
      const u = P.stage.userData; const live = sim.live; u.lights.visible = live; u.ball.rotation.y += dt * 2; const a = u.player.userData.arms; const k = live ? 9 : 3;
      a[0].rotation.x = -1.1 + Math.sin(t * k) * 0.3; a[1].rotation.x = -1.2 - Math.sin(t * k + 1) * 0.3; u.player.position.y = 0.26 + (live ? Math.abs(Math.sin(t * 6)) * 0.1 : 0);
      u.lights.children.slice(0, 3).forEach((m, i) => { m.rotation.z = Math.sin(t * 2.4 + i * 2) * 0.25; m.material.opacity = 0.16 + Math.sin(t * 7 + i) * 0.08; });
    }
    this.drawResv();
  }

  addUnlocked(id, anim = true) {
    const sim = this.sim; let o = null;
    if (id === 'floor2' || id.startsWith('f2')) o = this.add2(id); else
    if (id.startsWith('table')) { const t = sim.tables.find((q) => q.id === id); o = this.put(M.table(this.tableKind(t)), t.x, t.z); }
    else if (id === 'oven2') o = this.addOven(sim.ovens[1]);
    else if (id === 'belt1') { o = this.put(M.belt(BELT1.len), BELT1.x, BK + sim.kz); this.belts.belt1 = o; }
    else if (id === 'belt2') this.makeBelt2();
    else if (DISHES.some((d) => d.id === id)) { const s = sim.sides.find((q) => q.id === id); o = this.put(M.sideMachine(id), s.box[0], s.box[1]); this.zone(s); if (s.z > 18 && this.yardPlant && !sim.has('yard2')) this.yardPlant.visible = false; }
    else if (sim.fields.some((q) => q.id === id)) {
      const f = sim.fields.find((q) => q.id === id);
      o = this.drawField(f); this.put(M.cart(), f.box[0], f.box[1]); this.zone(f);
      if (id === 'farm') { const F = FARM; this.put(M.fence(F.x1 - 3.4 - F.x0), (F.x0 + F.x1 - 3.4) / 2, F.z0); this.put(M.fence(F.z1 - F.z0), F.x0, (F.z0 + F.z1) / 2, Math.PI / 2); this.put(M.fence(F.x1 - F.x0), (F.x0 + F.x1) / 2, F.z1); }
    } else if (id === 'press') { this.addRack(); o = this.put(M.saucePress(), sim.sauceM.box[0], sim.sauceM.box[1]); this.zone(sim.sauceM); this.put(M.tomatoBed(), -15.6, 2.2); }
    else if (id === 'dairy') {
      o = this.put(M.dairy(BK + sim.kz - DAIRY.z), sim.dairy.box[0], sim.dairy.box[1]); this.zone(sim.dairy); this.occluder(o);
    }
    else if (id === 'barn') {
      this.addRack(); o = this.put(M.barn(), sim.barn.box[0], sim.barn.box[1]); this.zone(sim.barn); this.occluder(o);
      this.world.add(new M.Build().box(25.2, 0.08, 4.4, this.theme.path, -3.8, -0.12, -17.5, 0, 0.01).box(1.8, 0.08, 4, this.theme.path, -15.5, -0.12, -13.4, 0, 0.01).mesh(false)); // lối sau bếp tới máy làm phô mai
      for (let i = 0; i < 3; i++) { const c = this.put(M.cow(i / 3), -34.6 + i * 1.3, -3.4 + i * 2.2, i * 2); c.userData = { ph: i * 2.1, x: -34.6 + i * 1.3, z: -3.4 + i * 2.2 }; this.cows.push(c); }
    } else if (id === 'coop') {
      this.addRack(); o = this.put(M.coop(), sim.coop.box[0], sim.coop.box[1]); this.zone(sim.coop); this.occluder(o);
      for (let i = 0; i < 4; i++) { const x = -35.6 + (i % 2) * 4.6; const z = 7.4 + Math.floor(i / 2) * 1.4; const c = this.put(M.chicken(i / 4), x, z, i); c.userData = { ph: i * 1.7, x, z, s: 0.5 }; this.cows.push(c); }
    } else if (id === 'cold') {
      // Kho lạnh sau tường sau, góc phải; xe tải đỗ làn trong bên phải, dỡ thùng ra pallet
      this.addRack(); o = this.put(M.coldStore(), sim.store.box[0], sim.store.box[1]); this.zone(sim.store); this.occluder(o);
      this.world.add(new M.Build().box(7.4, 0.08, 4.4, this.theme.path, 12.5, -0.12, -17.5, 0, 0.01).mesh(false));
      this.put(M.pallet(), PALLET.x, PALLET.z); this.zone(sim.pallet);
      this.truckMesh = this.put(sim.map === 2 ? M.cargoBoat() : M.truck(), TRUCK.x, TRUCK.fromZ); // Bãi biển: tàu hàng chạy dưới sông thay xe tải
    } else if (id === 'heater') { o = this.put(M.heater(), HEATER.x, HEATER.z, Math.PI / 2); this.fires.push(o.userData.fire); }
    else if (id === 'mill') {
      o = this.put(M.mill(K_X.mixer - 1.3 - MILL.x), sim.mill.box[0], sim.mill.box[1]); this.blades = o.userData.blades; this.zone(sim.mill);
      if (sim.kz) this.world.add(new M.Build().box(0.26, 0.26, 3.6, M.C.steel, K_X.mixer - 1.3, 1.57, BK - 1.5, 0, 0.12).mesh(false)); // ống bột nối dài tới máy nhào đã lùi
    }
    else if (id === 'delivery') {
      o = this.put(M.shelf(), sim.deliv.box[0], sim.deliv.box[1]); this.zone(sim.deliv);
      this.board = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); this.board.renderOrder = 9; this.board.center.set(0.5, 0);
      this.boardTex = canvasTex(256, 128, (ctx, list) => {
        ctx.fillStyle = 'rgba(58,32,24,.85)'; ctx.beginPath(); ctx.roundRect(4, 4, 248, 120, 24); ctx.fill();
        ctx.fillStyle = '#fff'; font(ctx, 26); ctx.fillText('Đơn giao', 128, 30);
        fitText(ctx, list.length ? list.join('  ·  ') : 'chưa có', 46, 236); ctx.fillText(list.length ? list.join('  ·  ') : 'chưa có', 128, 82);
      });
      this.board.material.map = this.boardTex; this.board.position.set(K_X.deliv, 2.6, BK + sim.kz); this.board.scale.set(2.2, 1.1, 1); this.world.add(this.board); this.boardKey = null;
      for (const b of sim.deliv.bikes) this.addBike(b);
    } else if (id === 'bike2' && sim.deliv) { const b = sim.deliv.bikes.find((q) => q.i === 1); if (b && !this.bikes.some((q) => q.b === b)) this.addBike(b); }
    else if (id === 'drone' && sim.deliv) { const b = sim.deliv.bikes.find((q) => q.drone); if (b && !this.bikes.some((q) => q.b === b)) this.addBike(b); }
    else if (id === 'homes1' || id === 'homes2' || id === 'homes3') this.buildHomes();
    else if (id === 'parking') { o = this.put(M.booth(), BOOTH.x, BOOTH.z); this.buildLot(); }
    else if (id === 'carpark' && sim.cars) this.buildCars();
    else if (id === 'mixer2') { o = this.put(M.mixer(), K_X.mixer, BK2); this.hook2 = o.userData.hook; this.zone(sim.mixer2); } // khay bột quay về phía băng chuyền 3
    else if (id === 'belt3') { o = this.put(M.belt(BELT1.len), BELT1.x, BK2); this.belts.belt3 = o; }
    else if (id === 'prep2') { o = this.put(M.prep(), K_X.prep, BK2, Math.PI); if (sim.prep2) this.zone(sim.prep2); }
    else if (id === 'cashier2') { o = this.put(M.counter(), 4.2, CZ); this.put(M.register(), 3.1, CZ - 0.1).position.y = 1.03; }
    else if (id === 'bridge') { this.buildBridge(); this.buildRoads(); }
    else if (id === 'tunnel') { o = this.put(M.tunnelGates(TUNNEL, BUS_LANE), 0, 0); o.name = 'tunnel'; this.buildRoads(); }
    else if (id === 'busstop') { o = this.put(M.busStop(), BUS_STOP.x, BUS_STOP.z); this.busMesh = this.put(M.bus(), BUS_STOP.road, -40); this.addEta('bus', BUS_STOP.x, 3.1, BUS_STOP.z); }
    else if (id === 'bike3' && sim.deliv) { const b = sim.deliv.bikes.find((q) => q.i === -1); if (b && !this.bikes.some((q) => q.b === b)) this.addBike(b); }
    else if (id === 'cashier4') o = this.put(M.counterEnd(), 6.75, CZ);
    else if (id === 'stall' && sim.map === 1) { o = this.put(M.pushcart(), STALL.x, STALL.z); this.put(M.person('cashier', 0.4), STALL.x - 1.5, STALL.z, Math.PI / 4); }
    else if (id === 'ferry') { this.buildPier(); o = this.pierMesh; this.ferryMesh = this.put(M.ferry(), FERRY.px + 60, FERRY.berth[0]); this.addEta('ferry', FERRY.x - 2.4, 3.4, FERRY.shore + 0.9); }
    else if (id === 'billboard') { o = this.put(M.billboard(), 53, -13, Math.PI / 4); /* bên kia đường ray, không che bãi xe / bến tàu */ this.adMesh = o.userData.face; this.adFace(); }
    else if (id === 'vip') {
      o = this.put(M.vipLounge(), FLOOR.x0 - 3.3, (VIP_GATE[0] + VIP_GATE[1]) / 2);
      const tex = canvasTex(256, 100, (ctx) => {
        ctx.fillStyle = '#5b2a7a'; ctx.beginPath(); ctx.roundRect(4, 4, 248, 92, 22); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffc22e'; ctx.stroke();
        ctx.fillStyle = '#ffc22e'; font(ctx, 62); ctx.fillText('VIP', 128, 54);
      }); tex.userData.redraw(); o.userData.sign.material.map = tex;
      this.yardFenceL();
    } else if (id === 'mascot') { // linh vật pizza bơm hơi ở góc sân, ngoài hàng rào
      o = new THREE.Group(); const p = M.person('mascot', 0.55); p.scale.setScalar(1.8); o.add(p); this.put(o, 11.5, sim.yardEnd + 2.2, Math.PI / 4); this.bigMascot = p; this.bigMascotBox = o;
    }
    if (id === 'tram' || id === 'airport') this.buildRoads();
    if (id === 'airport') {
      if (this.railMesh) { this.world.remove(this.railMesh); this.railMesh = this.put(M.rails(200, RAIL_CROSS), TRAM_STOP.road, 0); }
      this.put(M.runway(220), AIRPORT.road, 0); this.overWater(AIRPORT.road, 7); o = this.put(M.terminal(), AIRPORT.x + 3.4, AIRPORT.z);
      this.planeMesh = this.put(M.plane(), AIRPORT.road, -45); this.addEta('plane', AIRPORT.x + 1.6, 3.6, AIRPORT.z);
    }
    else if (id === 'tram') {
      this.railMesh = this.put(M.rails(200, sim.has('airport') && RAIL_CROSS), TRAM_STOP.road, 0); this.overWater(TRAM_STOP.road, 3.4); o = this.put(M.tramStation(), TRAM_STOP.x + 0.7, TRAM_STOP.z);
      this.tramMesh = this.put(M.tram(), TRAM_STOP.road, -45); this.addEta('tram', TRAM_STOP.x + 0.7, 3.9, TRAM_STOP.z);
    }
    else if (id === 'yard') {
      const zEnd = sim.yardEnd; const xc = (FLOOR.x0 + FLOOR.x1) / 2; // sân sâu tới yardZ1, đã Mở rộng sân thì tới yardZ2
      o = this.put(M.floor(FLOOR.x0, FLOOR.x1, FLOOR.z1, zEnd, 'yard', this.theme), 0, 0);
      if (this.edge) { this.world.remove(this.edge); this.edge = null; }
      this.put(M.fence(FLOOR.x1 - FLOOR.x0 - 0.2), xc, zEnd - 0.1); this.yardFenceL(); this.put(M.fence(zEnd - FLOOR.z1 - 0.2), FLOOR.x1 - 0.1, (FLOOR.z1 + 0.2 + zEnd) / 2, Math.PI / 2);
      // Cây 2 góc ngoài của sân; góc trái nhường chỗ cho máy món phụ cuối cột khi sân chưa mở rộng
      if (sim.has('yard2') || !sim.sides.some((q) => q.z > 18)) this.yardPlant = this.put(M.plant(1.2), FLOOR.x0 + 1, zEnd - 1);
      this.put(M.plant(1.2), FLOOR.x1 - 1, zEnd - 1);
    }
    if (id === 'oven2' && this.belts.belt2) this.makeBelt2();
    if (o && anim) this.pops.push({ o, t: 0 });
  }
  // Mặt biển quảng cáo lớn: bánh pizza + tên tiệm
  adFace() {
    const sim = this.sim; const face = this.adMesh; if (!face) return;
    if (face.material.map) face.material.map.dispose();
    const tex = canvasTex(1024, 440, (ctx) => {
      ctx.fillStyle = '#d9432f'; ctx.fillRect(0, 0, 1024, 440); ctx.fillStyle = '#ffc22e'; ctx.fillRect(0, 380, 1024, 60);
      ctx.fillStyle = '#d9963f'; ctx.beginPath(); ctx.arc(210, 200, 160, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffcf4d'; ctx.beginPath(); ctx.arc(210, 200, 130, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8281c'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; const r = i % 2 ? 80 : 40; ctx.beginPath(); ctx.arc(210 + Math.cos(a) * r, 200 + Math.sin(a) * r, 20, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#3f9142'; for (let i = 0; i < 4; i++) { const a = i * 1.6 + 1; ctx.beginPath(); ctx.ellipse(210 + Math.cos(a) * 62, 200 + Math.sin(a) * 62, 14, 8, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#fff'; fitText(ctx, sim.title, 118, 560); ctx.fillText(sim.title, 690, 160);
      font(ctx, 58); ctx.fillStyle = '#ffe9a0'; ctx.fillText('Nóng giòn mỗi ngày', 690, 280);
      font(ctx, 40); ctx.fillStyle = '#3a2018'; ctx.fillText(branchName(sim.branch, sim.map), 512, 411);
    }); tex.userData.redraw(); face.material.map = tex; face.material.needsUpdate = true;
  }
  heartTex(k) { // tim đỏ (khách quen) hoặc mặt giận
    this.heartTexs = this.heartTexs || {};
    if (this.heartTexs[k]) return this.heartTexs[k];
    const t = this.heartTexs[k] = canvasTex(96, 96, (ctx) => {
      if (k === 'h') { ctx.fillStyle = '#e8453a'; ctx.beginPath(); ctx.moveTo(48, 82); ctx.bezierCurveTo(4, 50, 14, 10, 48, 30); ctx.bezierCurveTo(82, 10, 92, 50, 48, 82); ctx.fill(); }
      else { ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(48, 48, 38, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2018'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(26, 34); ctx.lineTo(40, 40); ctx.moveTo(70, 34); ctx.lineTo(56, 40); ctx.moveTo(32, 68); ctx.quadraticCurveTo(48, 56, 64, 68); ctx.stroke(); }
    });
    t.userData.redraw(); return t;
  }
  addEta(kind, x, y, z) {
    const tex = canvasTex(256, 96, (ctx, key) => {
      ctx.fillStyle = 'rgba(58,32,24,.85)'; ctx.beginPath(); ctx.roundRect(4, 4, 248, 88, 28); ctx.fill();
      // đồng hồ đếm ngược (viền màu theo loại xe: buýt vàng, tàu điện xanh lục, máy bay xanh dương)
      const col = kind === 'bus' ? '#ffc22e' : kind === 'plane' ? '#3b82c4' : '#1f8a83';
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(54, 50, 32, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(54, 50, 25, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(48, 10, 12, 8); ctx.fillRect(44, 6, 20, 6); // núm bấm
      ctx.strokeStyle = '#3a2018'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(54, 50); ctx.lineTo(54, 33); ctx.moveTo(54, 50); ctx.lineTo(66, 56); ctx.stroke();
      ctx.fillStyle = '#3a2018'; ctx.beginPath(); ctx.arc(54, 50, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; font(ctx, 40);
      ctx.fillText(key === 'stop' ? 'Đang đón' : key === 'go' ? 'Vừa đi' : (key || '?') + 's', 166, 50);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.renderOrder = 9; s.center.set(0.5, 0);
    s.position.set(x, y, z); s.scale.set(2.1, 0.8, 1); this.world.add(s); this.etas.push({ kind, tex, key: null });
  }
  // Ruộng + biển báo theo cây đang trồng (vẽ lại khi đổi cây)
  drawField(f) {
    const old = this.fieldMeshes[f.id]; if (old) { this.world.remove(old.m); this.world.remove(old.s); }
    this.addRack(); // ruộng nấm chở thẳng vào tủ đệm
    const m = this.put(M.field(f.crop), f.x, f.z); const s = this.put(M.cropSign(f.crop), f.sign.x, f.sign.z, Math.PI / 2);
    this.fieldMeshes[f.id] = { m, s };
    return m;
  }
  // Tủ đệm nguyên liệu cạnh bàn topping + bảng mức còn lại
  addRack() {
    if (this.rackMesh || !this.sim.rack) return;
    const r = this.sim.rack; this.rackMesh = this.put(M.rack(), r.box[0], r.box[1]); this.zone(r);
    this.rackBoard = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); this.rackBoard.renderOrder = 9; this.rackBoard.center.set(0.5, 0);
    this.rackTex = canvasTex(256, 246, (ctx, rows) => { // tối đa 5 dòng nguyên liệu
      const h = 52 + (rows || []).length * 38 + 4;
      ctx.fillStyle = 'rgba(58,32,24,.85)'; ctx.beginPath(); ctx.roundRect(4, 246 - h, 248, h - 4, 24); ctx.fill();
      const top = 246 - h; ctx.fillStyle = '#fff'; font(ctx, 24); ctx.fillText('Tủ đệm', 128, top + 22);
      (rows || []).forEach(([k, v], i) => {
        const y = top + 48 + i * 38; const col = { sauce: '#e8453a', cheese: '#ffcf4d', cold: '#5aa0e0', mush: '#c9a27a', egg: '#ff9f1c' }[k];
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(30, y + 12, 12, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.roundRect(52, y, 184, 24, 12); ctx.fill();
        ctx.fillStyle = v <= 0 ? '#ff6b5a' : col; ctx.beginPath(); ctx.roundRect(52, y, Math.max(24, 184 * v), 24, 12); ctx.fill();
        if (v <= 0) { ctx.fillStyle = '#fff'; font(ctx, 20); ctx.fillText('Hết', 144, y + 13); }
      });
    });
    this.rackBoard.material.map = this.rackTex; this.rackBoard.position.set(r.box[0], 1.9, r.box[1]); this.rackBoard.scale.set(1.5, 1.44, 1); this.world.add(this.rackBoard);
  }
  // Trang trí riêng từng bản đồ
  mapDecor() {
    const m = this.sim.map; const put = this.put;
    if (m === 2) { // bãi biển: cầu tàu cho du thuyền ở bờ sông, ghế dài + dù
      put(M.dock(5), 15.4, RIVER.z1 + 0.4); this.yachtMesh = put(M.yacht(), -50, YACHT_Z); this.yachtMesh.visible = false; this.yachtMesh.position.y = RIVER.y - 0.2;
      [[-22, -26.4, 0xff6b8a], [-17.5, -26.8, 0x2f8fc4], [-3, -26.4, 0xffc22e], [9.4, -26.4, 0xff6b8a], [-24, 15, 0x2f8fc4]].forEach(([x, z, c]) => put(M.lounger(c), x, z, Math.PI));
    } else if (m === 4) { // đồi thông: lều cắm trại + lửa trại
      [[-33, 15, 0xd9432f], [-28.6, 18.6, 0x2f8a45], [-23.6, 16, 0xf2a93b]].forEach(([x, z, c], i) => put(M.tent(c), x, z, i));
      const f = put(M.campfire(), -28.4, 14.8); this.fires.push(f.userData.fire);
    }
  }
  addBike(b) {
    if (b.drone) { this.put(M.dronePad(), DRONE_DOCK.x, DRONE_DOCK.z); const g = this.put(M.drone(), DRONE_DOCK.x, DRONE_DOCK.z); g.scale.setScalar(1.7); this.bikes.push({ g, b }); return; }
    const g = this.put(M.deliveryBike(), ...BIKE_AT(b.i)); this.bikes.push({ g, b });
  }
  // Khu dân cư: đường ngang + nhà của các khu đã mở (vẽ lại khi mở thêm khu)
  buildHomes() {
    const n = this.sim.districts; if (!n) return;
    if (this.homesMesh) this.world.remove(this.homesMesh);
    const grp = this.homesMesh = new THREE.Group(); this.homePins = [];
    this.buildRoads();
    HOUSES.forEach((h, i) => {
      if (h.d > n) { this.homePins.push(null); return; }
      const o = h.d === 3 ? M.apartment(i) : M.house(i * 3 + h.d); o.position.set(h.x, 0, h.z); o.rotation.y = h.z > STREET.z ? Math.PI : 0; grp.add(o);
      const p = M.orderPin(); p.position.set(h.x, roofY(h), h.z); p.visible = false; grp.add(p); this.homePins.push(p);
    });
    this.world.add(grp);
  }
  // Bãi ô tô: vẽ lại khi nâng cấp mở thêm hàng (giữ xe đang chạy)
  buildCars() {
    const sim = this.sim; if (!sim.cars) return;
    this.buildRoads();
    this.carSlots ||= [];
    for (const q of sim.cars.slots) if (!this.carSlots.some((v) => v.q === q)) this.carSlots.push({ q, g: null, key: null });
  }
  buildPier() { if (this.pierMesh) this.world.remove(this.pierMesh); this.pierMesh = this.put(M.pier(this.sim.lv('port')), FERRY.x, FERRY.shore); }
  buildBridge() {
    if (this.bridgeMesh) this.world.remove(this.bridgeMesh);
    this.bridgeMesh = M.footBridge(this.sim.br, BUS_LANE, STAIRS); this.world.add(this.bridgeMesh);
  }
  buildLot() {
    const sim = this.sim; if (!sim.lot) return;
    this.buildRoads();
    while (this.slots.length < sim.lot.slots.length) {
      const s = sim.lot.slots[this.slots.length];
      const g = this.put(M.scooter(SCOOTER_COLS[s.i % SCOOTER_COLS.length]), s.x, s.z); g.visible = false; this.slots.push({ g, s, k: 0 });
    }
  }
  makeBelt2() {
    if (this.belts.belt2) this.world.remove(this.belts.belt2);
    const x1 = this.sim.ovens[this.sim.ovens.length - 1].x - 0.9; const x0 = K_X.prep + 0.6;
    this.belts.belt2 = this.put(M.belt(x1 - x0), (x0 + x1) / 2, BELT2_Z + this.sim.kz);
  }

  // Trang trí theo cấp nội thất / ngoại thất
  buildDecor() {
    const sim = this.sim; const d = this.decor; const lv = (id) => sim.lv(id);
    d.traverse((o) => { if (o.material?.map) o.material.map.dispose(); }); d.clear(); this.mascots = []; this.fishes = []; this.jet = null;
    const add = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; d.add(o); return o; };
    // Trang trí đã mua
    const has = (id) => sim.decor.has(id);
    if (has('art')) [[FLOOR.x0 + 0.05, 1.9, 0, 0], [FLOOR.x0 + 0.05, -0.6, 0, 1], [9.5, FLOOR.z0 + 0.03 + this.wz, -Math.PI / 2, 2]].forEach(([x, z, ry, i]) => { const o = add(M.painting(i), x, z, ry); o.position.y = 1.3; });
    if (has('cloth')) for (const t of sim.tables) if (!this.tableKind(t)) add(M.tablecloth(), t.x, t.z);
    if (has('fish')) { const o = add(M.fishTank(), 15.35, 7.6); this.fishes = o.userData.fish; } // sát hàng rào phải phòng ăn
    if (has('piano')) add(M.piano(), 15.2, 10, Math.PI); // góc phải phòng ăn, phím quay vào trong
    if (has('fountain') && sim.has('yard')) this.jet = add(M.fountain(), 13, sim.has('yard2') ? 22 : 15.6).userData.jet;
    // Bảng tên tiệm trên tường bếp
    const nameTex = canvasTex(1024, 192, (ctx) => {
      ctx.fillStyle = '#3a2018'; ctx.beginPath(); ctx.roundRect(8, 8, 1008, 176, 40); ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#ffc22e'; ctx.stroke();
      ctx.fillStyle = '#fff'; fitText(ctx, sim.title, 112, 940); ctx.fillText(sim.title, 512, 100);
    }); nameTex.userData.redraw();
    const nameBoard = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: nameTex, transparent: true }));
    nameBoard.position.set(1, 3.05, FLOOR.z0 - 0.05 + this.wz); d.add(nameBoard); this.nameBoard = nameBoard;
    this.adFace(); // biển quảng cáo lớn cũng in tên tiệm
    // Đèn treo
    if (lv('lamp')) for (const t of sim.tables) add(M.lamp(), t.x, t.z).position.y = 0.4;
    if (lv('lamp') >= 2) for (const [x, z] of [[1, -1.6], [-3.8, -2.6], [8, -4]]) add(M.lamp(), x, z).position.y = 0.4;
    if (lv('lamp') >= 3) for (let x = -12; x <= 14; x += 2) add(new M.Build().ball(0.09, [0xffd23f, 0xff6b8a, 0x6bd3ff][Math.abs(x / 2) % 3], 0, 2.6 - Math.abs(Math.sin(x)) * 0.25, 0, 6).mesh(false), x, 4.4);
    // Cây cảnh
    const plants = [[4.5, 7.4], [-5, 10.6], [4.5, 10.6], [11.4, 10.6], [-7.2, 10.6], [0.9, 10.6], [8, 10.6], [6.2, 10.6], [-2.5, 6.9]];
    plants.slice(0, lv('plants') * 3).forEach(([x, z], i) => (x === 11.4 && sim.has('floor2')) || add(M.plant(0.8 + (i % 3) * 0.15), x, z));
    // Loa nhạc
    [[-13.4, 10.6, Math.PI / 2], [sim.has('floor2') ? 9.6 : 13, 10.8, Math.PI], [-11.7, 10.8, Math.PI]].slice(0, lv('music')).forEach(([x, z, ry], i) => add(M.speaker(), x, z, ry).scale.setScalar(i === 2 ? 1.4 : 1));
    // Biển hiệu ngoài đường
    if (lv('sign')) {
      const tex = canvasTex(512, 200, (ctx) => {
        ctx.fillStyle = '#d9432f'; ctx.beginPath(); ctx.roundRect(6, 6, 500, 188, 36); ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = lv('sign') >= 3 ? '#ffd23f' : '#fff'; ctx.stroke();
        ctx.fillStyle = '#fff'; fitText(ctx, sim.title, 92, 460); ctx.fillText(sim.title, 256, 86); font(ctx, 38); ctx.fillStyle = '#ffe9a0'; ctx.fillText(branchName(sim.branch, sim.map), 256, 154);
      }); tex.userData.redraw();
      const post = add(M.signBoard(), 19.4, 17.4, Math.PI / 4); post.scale.setScalar(0.8 + lv('sign') * 0.25);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.2), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      m.position.set(0, 2.6, 0.1); post.add(m);
      // Bảng hiệu đứng riêng phía nam cầu đi bộ, xa cửa cho thoáng; che nhân vật thì mờ đi
      if (this.signPost) this.occluders = this.occluders.filter((o) => o !== this.signPost);
      this.signPost = post; this.occluder(post);
    } else if (this.signPost) { this.occluders = this.occluders.filter((o) => o !== this.signPost); this.signPost = null; }
    if (sim.map === 1) { // phố cổ: dây đèn lồng dọc mép trước tiệm (chạy ra theo khi mở sân) và dọc vỉa hè
      for (let x = -12; x <= 14; x += 3) add(M.lantern(x % 2 ? 0xd9432f : 0xffb02e), x, sim.yardEnd + 0.3).position.y = 2.2;
      for (const z of [-10, -5, 7, 11]) add(M.lantern(0xd9432f), 16.3, z).position.y = 2.2;
    }
    if (this.bigMascotBox) this.bigMascotBox.position.z = sim.yardEnd + 2.2;
    // Bồn hoa: 4 bồn dọc hàng rào vỉa hè, 2 bồn trước mép sân (chạy ra theo khi mở sân)
    [[16.8, -7.8, Math.PI / 2], [16.8, -2.4, Math.PI / 2], [16.8, 7.2, Math.PI / 2], [16.8, 13.4, Math.PI / 2], [-7, sim.yardEnd + 0.8, 0], [6, sim.yardEnd + 0.8, 0]].slice(0, lv('flowers') * 2).forEach(([x, z, r]) => add(M.flowerBed(3), x, z, r));
    // Đèn đường
    // Phố đêm: 1 biển neon sẵn, mỗi cấp Đèn neon thêm biển
    if (sim.map === 3) {
      const zw = FLOOR.z0 - 0.1 + this.wz;
      [[1, zw, 0x2fd0c8, 3, 3.9, 0], [16.2, -3, 0xff5fa2, 2.4, 2.4, 1], [-7, zw, 0xff5fa2, 3, 3.9, 0], [16.2, 8, 0xffe14d, 2.4, 2.4, 1], [9, zw, 0xffe14d, 3, 3.9, 0], [16.2, 2.9, 0x2fd0c8, 2.4, 2.4, 1]]
        .slice(0, 1 + lv('neon') * 2 - (lv('neon') ? 1 : 0)).forEach(([x, z, c, w, y, r]) => { add(M.neon(w, c), x, z, r ? Math.PI / 2 : 0).position.y = y; });
    }
    [[29.6, -13], [21.9, 6.6], [21.9, -1.4], [29.6, 3.6], [29.6, 26], [21.9, -12.1]].slice(0, lv('lights') * 2).forEach(([x, z]) => add(M.streetLamp(), x, z, x > 25 ? Math.PI : 0));
    // Người phát tờ rơi
    [[32.4, 6.6], [31.6, 12.6], [30.4, -14.6], [30.2, 28.4]].slice(0, lv('flyer')).forEach(([x, z], i) => {
      this.mascots.push(add(M.person('mascot', 0.3 + i * 0.2), x, z, Math.PI / 4)); // quay mặt ra phía người xem
    });
  }

  // ---------- ô mở khoá ----------
  syncPads() {
    const sim = this.sim; const open = new Set(sim.openPads().map((p) => p.id)); const next = new Set(sim.nextPads().map((p) => p.id));
    // Ô đổi trạng thái (khoá → mở) thì vẽ lại
    for (const [id, p] of this.pads) if (!(open.has(id) || next.has(id)) || p.locked !== next.has(id)) { p.m.parent?.remove(p.m); p.tex.dispose(); this.pads.delete(id); }
    for (const pad of PADS) {
      if (!(open.has(pad.id) || next.has(pad.id)) || this.pads.has(pad.id)) continue;
      const locked = next.has(pad.id);
      const tex = canvasTex(256, 256, (ctx, left, k) => {
        ctx.fillStyle = locked ? 'rgba(58,32,24,.45)' : 'rgba(58,32,24,.72)'; ctx.beginPath(); ctx.roundRect(14, 14, 228, 228, 44); ctx.fill();
        if (k > 0) { ctx.save(); ctx.clip(); ctx.fillStyle = '#3f9a52'; ctx.fillRect(14, 242 - 228 * k, 228, 228 * k); ctx.restore(); }
        ctx.strokeStyle = locked ? 'rgba(255,255,255,.6)' : '#fff'; ctx.lineWidth = 8; ctx.setLineDash([34, 20]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; let size = 42; font(ctx, size);
        while (ctx.measureText(pad.name).width > 200) font(ctx, --size);
        ctx.fillText(pad.name, 128, 92);
        if (locked) { // ổ khoá vẽ tay + cấp cần có
          ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(62, 150, 13, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = '#ffd98a'; ctx.fillRect(44, 150, 36, 28);
          font(ctx, 36); ctx.fillText('Cấp ' + pad.lv, 152, 164);
          return;
        }
        fitText(ctx, left, 60, 150); const tw = ctx.measureText(left).width; coinIcon(ctx, 128 - tw / 2 - 8, 158, 25); ctx.fillText(left, 128 + 24, 161);
      });
      // Xoay 45° để chữ thẳng với màn hình
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      if (pad.f === 2) this.put2(m, ...pad.at); else this.put(m, ...pad.at); m.position.y = 0.03; m.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
      this.pads.set(pad.id, { m, tex, pad, shown: null, locked });
    }
  }

  // ---------- sự kiện từ Sim ----------
  event(e) {
    if (e.type === 'move') {
      const pend = e.to.id || e.to.max ? e.to : null;
      if (this.fly.length < 140) { this.fly.push({ item: e.item, a: this.spot(e.from, e.item, 1), to: e.to, t: 0, pend, f: Math.max(fl(e.from), fl(e.to)) }); if (pend) this.hidden.set(pend, (this.hidden.get(pend) || 0) + 1); }
    } else if (e.type === 'coin' || e.type === 'pay') {
      if (this.fly.length < 140) this.fly.push({ item: 'coin', a: this.spot(e.from, 'coin', 0), to: e.to, t: 0, coin: true, f: Math.max(fl(e.from), fl(e.to)) });
    } else if (e.type === 'unlock' && (e.id === 'kitchenXL' || e.id === 'yard' || e.id === 'yard2')) this.setSim(this.sim); // dựng lại cả tiệm với tường mới
    else if (e.type === 'unlock') { this.addUnlocked(e.id); this.syncPads(); if ((e.id.startsWith('table') && this.sim.decor.has('cloth'))) this.buildDecor(); }
    else if (e.type === 'decor') { if (e.id === 'floor' || /^fl\d/.test(e.id)) this.layFloor(); else this.buildDecor(); }
    else if (e.type === 'shopUp') this.syncPads(); // lên cấp: ô cấp mới hết khoá ngay
    else if (e.type === 'upgrade') {
      if (e.id === 'paint') this.paintWalls();
      else if (e.id === 'lot') this.buildLot();
      else if (e.id === 'carLot') this.buildCars();
      else if (e.id === 'port') this.buildPier();
      else if (e.id === 'bridgeW') this.buildBridge();
      else if (e.id === 'f2decor' || e.id === 'f2ac') this.buildDecor2();
      else if (['lamp', 'plants', 'music', 'sign', 'flowers', 'lights', 'flyer', 'neon'].includes(e.id)) this.buildDecor();
    } else if (e.type === 'crop') { const f = this.sim.fields.find((q) => q.id === e.id); if (f) this.pops.push({ o: this.drawField(f), t: 0 }); }
    else if (e.type === 'crate') this.floatText('-' + e.v, 40, PALLET.x, 2.2, PALLET.z);
    else if (e.type === 'import' && this.sim.rack) this.floatText('-' + e.v, 40, this.sim.rack.box[0], 2.6, this.sim.rack.box[1]);
    else if (e.type === 'sale' || e.type === 'tip') this.floatText('+' + e.v, e.mood, e.at.x, 1.6, e.at.z, fl(e.at));
    else if (e.type === 'angry') this.floatText('Bỏ về', 0, e.who.x, 2.2, e.who.z, fl(e.who));
    else if (e.type === 'vip') this.floatText('VIP', 100, e.who.x, 2.4, e.who.z);
    else if (e.type === 'critic') this.floatText('Phê bình', 70, e.who.x, 2.4, e.who.z);
    else if (e.type === 'press') this.floatText('Lên báo!', 100, e.who.x, 2.4, e.who.z);
    else if (e.type === 'combo') this.floatText('Combo đêm!', 100, e.x, 2.3, e.z);
    else if (e.type === 'criticBad') this.floatText('Chê', 0, e.who.x, 2.4, e.who.z);
    else if (e.type === 'fixed') this.floatText('+' + e.v, 100, e.x, 1.6, e.z);
    else if (e.type === 'weather') this.setWeather();
  }
  floatText(text, mood, x, y, z, f = 1) {
    if (this.floats.length > 24) return;
    const key = moodKey(mood ?? 70); const id = text + key;
    let tex = this.floatTex.get(id);
    if (!tex) {
      if (this.floatTex.size > 150) { for (const t of this.floatTex.values()) t.dispose(); this.floatTex.clear(); }
      tex = canvasTex(256, 96, (ctx) => {
        face(ctx, 44, 48, 30, key);
        font(ctx, 54); ctx.lineWidth = 9; ctx.strokeStyle = '#3a2018'; ctx.textAlign = 'left'; ctx.strokeText(text, 86, 52);
        ctx.fillStyle = text === 'VIP' ? '#ffc22e' : '#fff'; ctx.fillText(text, 86, 52);
      }); tex.userData.redraw(); this.floatTex.set(id, tex);
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.renderOrder = 12;
    s.position.set(x, y + (f === 2 ? F2.h : 0), z); s.scale.set(1.6, 0.6, 1); s.layers.set(f - 1); s.visible = f === this.vf; this.scene.add(s); this.floats.push({ s, t: 0, f });
  }
  // Vị trí đỉnh chồng (người hoặc kệ); extra = số món tính thêm
  spot(o, item, extra) {
    const v = new THREE.Vector3();
    if (o.max) return this.slot(o, Math.max(0, Math.min(this.cap(o), o.n + extra) - 1), v); // vượt số vẽ được thì bay vào đỉnh chồng
    if (o.kind) {
      const H = this.sim.floorY(o); if (item === 'coin') return v.set(o.x, H + 0.9, o.z);
      return v.set(o.x + Math.sin(o.dir) * 0.5, H + 0.72 + Math.max(0, o.n - 1 + extra) * M.ITEM_H[item], o.z + Math.cos(o.dir) * 0.5);
    }
    return v.set(o.x, (o.y || 0) + (o.f === 2 ? F2.h : 0), o.z);
  }
  // Thẻ số trên chồng đồ vượt số vẽ được
  pileTag(p, n, v) {
    this.pileTags = this.pileTags || new Map();
    let t = this.pileTags.get(p);
    if (!n) { if (t) t.s.visible = false; return; }
    if (!t) {
      const tex = canvasTex(128, 64, (ctx, k) => {
        ctx.clearRect(0, 0, 128, 64); ctx.fillStyle = '#3a2018'; ctx.beginPath(); ctx.roundRect(6, 8, 116, 48, 24); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke(); font(ctx, 34); ctx.fillStyle = '#ffc22e'; ctx.fillText('×' + k, 64, 33);
      });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.renderOrder = 11; s.scale.set(0.8, 0.4, 1); s.layers.set(fl(p) - 1);
      this.scene.add(s); t = { s, tex, n: 0 }; this.pileTags.set(p, t);
    }
    if (t.n !== n) { t.n = n; t.tex.userData.redraw(n); }
    this.slot(p, this.cap(p) - 1, v); t.s.position.set(v.x, v.y + 0.55, v.z); t.s.visible = true;
  }
  slot(p, i, v) {
    const c = p.cols; const k = i % (c * c); const h = M.ITEM_H[p.item]; const py = p.y + (p.f === 2 ? F2.h : 0);
    const gap = p.item === 'dough' ? 0.52 : 0.8;
    // quầy: 2 cột ngang; khay bột: 2×2
    if (p.item === 'pizza' && c === 2) return v.set(p.x - 0.42 + (i % 2) * 0.82, py + Math.floor(i / 2) * h, p.z);
    return v.set(p.x + (k % c - (c - 1) / 2) * gap, py + Math.floor(i / (c * c)) * h, p.z + (Math.floor(k / c) - (c - 1) / 2) * gap);
  }
  item(kind, x, y, z, ry = 0, s = 1) {
    const m = this.inst[kind]; if (!m || m.count >= m.instanceMatrix.count) return;
    this.q.setFromAxisAngle(this.up, ry); this.one.setScalar(s);
    m.setMatrixAt(m.count++, this.m4.compose(this.v.set(x, y, z), this.q, this.one));
  }

  // ---------- khung hình ----------
  render(dt) {
    // Ô trên nền đổi trạng thái (lên cấp, ô cần ô khác vừa đủ điều kiện…): kiểm tra lại mỗi nửa giây, chỉ vẽ lại ô thay đổi
    if ((this.padT = (this.padT || 0) - dt) <= 0) { this.padT = 0.5; this.syncPads(); }
    const sim = this.sim; this.time += dt; const t = this.time;
    this.setFloor(this.wantFloor()); const vf = this.vf; const T1 = vf === 1;
    // Tường / nhà lớn che nhân vật (nhìn từ camera) thì mờ đi để còn thấy người: dò tia từ camera tới đầu và chân nhân vật
    if (!T1) this.occHit = null;
    else if ((this.occT = (this.occT || 0) - dt) <= 0) {
      this.occT = 0.1; const list = [this.wallMesh, ...(this.occluders || [])].filter(Boolean); const hit = new Set();
      const ray = this.occRay ||= new THREE.Raycaster(); const from = this.cam.position; const to = new THREE.Vector3();
      for (const y of [0.3, 1.4]) {
        to.set(sim.player.x, y, sim.player.z); const d = to.clone().sub(from); const len = d.length(); ray.set(from, d.normalize()); ray.far = len - 0.3;
        for (const h of ray.intersectObjects(list, true)) { let o = h.object; while (o && !list.includes(o)) o = o.parent; if (o) hit.add(o); }
      }
      this.occHit = hit;
    }
    for (const m of [this.wallMesh, ...(this.occluders || [])]) {
      if (!m) continue; const p = sim.player
      const goal = (this.occHit && this.occHit.has(m)) ? 0.25 : 1; const u = m.userData;
      const f = u.fade = (u.fade ?? 1) + (goal - (u.fade ?? 1)) * Math.min(1, dt * 8);
      m.traverse((o) => { if (o.material && o.material.transparent) { o.material.opacity = f; o.material.depthWrite = f > 0.95; } });
      if (m === this.wallMesh) { m.castShadow = f > 0.95; if (this.nameBoard) this.nameBoard.material.opacity = f; }
    }
    for (const m of Object.values(this.inst)) m.count = 0;
    // Đổi hình bánh khi lên công thức mới
    if (this.tier !== sim.tier) {
      this.tier = sim.tier;
      for (const [k, baked] of [['pizza', true], ['raw', false]]) { const old = this.inst[k].geometry; this.inst[k].geometry = M.pizzaGeo(baked, sim.tier); old.dispose(); }
    }

    // Đồ đang bay
    for (const f of this.fly) {
      f.t += dt / FLY; const k = Math.min(1, f.t); const b = this.spot(f.to, f.item, 0);
      if (f.f === vf) this.item(f.item, f.a.x + (b.x - f.a.x) * k, f.a.y + (b.y - f.a.y) * k + Math.sin(k * Math.PI) * 0.9, f.a.z + (b.z - f.a.z) * k, k * 3, f.coin ? 1.1 - k * 0.4 : 1);
      if (f.t >= 1 && f.pend) { const n = this.hidden.get(f.pend) - 1; if (n > 0) this.hidden.set(f.pend, n); else this.hidden.delete(f.pend); }
    }
    this.fly = this.fly.filter((f) => f.t < 1);

    // Chồng đồ trên kệ
    const v = new THREE.Vector3();
    const piles = [sim.mixer.out, sim.prep.in, sim.prep.out, ...sim.counterPiles, ...sim.ovens.flatMap((o) => [o.in, o.out]), ...sim.sides.map((s) => s.out), ...sim.fields.map((f) => f.out)];
    if (sim.mill) piles.push(sim.mill.in, sim.mixer.in);
    if (sim.mixer2) piles.push(sim.mixer2.out);
    if (sim.prepIn2) piles.push(sim.prepIn2);
    if (sim.prep2) piles.push(sim.prep2.out);
    if (sim.deliv) piles.push(sim.deliv.in);
    for (const st of [sim.sauceM, sim.barn, sim.coop, sim.store, sim.pallet, sim.rack]) if (st) piles.push(...(st.ins || (st.in ? [st.in] : [])), ...(st.out ? [st.out] : []));
    if (sim.lift) piles.push(sim.lift.in, sim.liftTop.out);
    if (sim.grill) piles.push(sim.grill.in, sim.grill.out);
    if (sim.bar) piles.push(...sim.bar.outs, ...Object.values(sim.bar.ing));
    // Bàn nhận không giới hạn (sim.give) nhưng chỉ vẽ tối đa p.max món; nhiều hơn thì hiện thẻ số "×N" trên đỉnh chồng
    for (const p of piles) {
      if (fl(p) !== vf) { this.pileTag(p, 0); continue; } // tầng đang ẩn: không vẽ
      const cap = this.cap(p); const n = Math.min(cap, p.n - (this.hidden.get(p) || 0));
      for (let i = 0; i < n; i++) { this.slot(p, i, v); this.item(p.item, v.x, v.y, v.z, i * 1.3); }
      this.pileTag(p, p.n > cap ? p.n : 0, v);
    }
    if (T1) {
      for (const b of sim.belts.belt1) this.item(b.item, b.x, 0.86, BK + sim.kz);
      for (const b of sim.belts.belt2) this.item(b.item, b.x, 0.86, BELT2_Z + sim.kz, b.x);
      for (const b of sim.belts.belt3) this.item(b.item, b.x, 0.86, BK2);
      for (const tb of sim.tables) for (const s of tb.seats) {
        if (s.food) this.item('pizza', tb.x + s.dx * 0.4, 0.86, tb.z + s.dz * 0.4, s.dx, 0.78);
        if (s.trash) this.item('trash', tb.x + s.dx * 0.4, 0.86, tb.z + s.dz * 0.4, s.dz * 2, 0.85);
        if (s.who && s.who.sideOk && s.who.side) this.item(s.who.side, tb.x + s.dx * 0.55, 0.86, tb.z + s.dz * 0.55, 0, 0.8);
      }
    } else this.drawF2(t);
    if (sim.lift && sim.lift.load) { // bánh đang đi trong thang máy
      const k = sim.lift.k; const y = T1 ? 0.95 + k * 2.6 : F2.h + 0.95 - (1 - k) * 2.6;
      if (T1 ? k < 0.35 : k > 0.65) for (let i = 0; i < Math.min(6, sim.lift.load); i++) this.item('pizza', LIFT2.x, y + i * 0.115, LIFT2.z, i, 0.95);
    }
    for (const c of sim.cashPiles) {
      if (fl(c) !== vf) continue; const H = T1 ? 0 : F2.h;
      const n = Math.min(COIN_MAX, Math.ceil(c.n / Math.max(1, sim.price / 5)));
      for (let i = 0; i < n; i++) { const k = i % 4; this.item('coin', c.x + (k % 2 - 0.5) * 0.46, H + Math.floor(i / 4) * M.ITEM_H.coin, c.z + ((k >> 1) - 0.5) * 0.46, i); }
    }

    this.drawPeople(dt, t);
    for (const m of Object.values(this.inst)) m.instanceMatrix.needsUpdate = true;

    this.animF2(dt, t);
    // Máy móc
    if (sim.mixer.on) this.hook.rotation.y += dt * 9;
    if (this.hook2 && sim.mixer2 && sim.mixer2.on) this.hook2.rotation.y += dt * 9;
    for (const [m, r] of [[this.busMesh, sim.bus], [this.tramMesh, sim.tram], [this.planeMesh, sim.plane], [this.ferryMesh, sim.ferry]]) if (m && r) {
      m.visible = r.state !== 'away';
      if (m === this.ferryMesh) { m.position.set(FERRY.px - r.z, RIVER.y + 0.2 + Math.sin(sim.time * 1.6) * 0.06, FERRY.berth[sim.lv('port')]); m.rotation.y = r.state === 'go' ? Math.PI / 2 : -Math.PI / 2; } else m.position.z = r.z; // tàu du lịch chạy dọc sông (trục x)
    }
    if (this.planeMesh && sim.plane) { // máy bay: hạ độ cao khi tới gần, cất cánh khi đi
      const r = sim.plane; const d = r.state === 'come' ? AIRPORT.z - 14 - r.z : r.state === 'go' ? r.z - AIRPORT.z - 14 : 0;
      this.planeMesh.position.y = Math.max(0, d) * 0.35; this.planeMesh.rotation.x = r.state === 'come' && d > 0 ? 0.08 : r.state === 'go' && d > 0 ? -0.12 : 0;
    }
    for (const e of this.etas) { // bảng đếm giây xe tới
      const r = sim[e.kind]; const eta = sim.rideEta(r); const key = r.state === 'stop' ? 'stop' : r.state === 'go' ? 'go' : String(Math.ceil(eta));
      if (e.key !== key) { e.key = key; e.tex.userData.redraw(key); }
    }
    if (this.blades && sim.mill.on) this.blades.rotation.z += dt * 2.5;
    for (const { g, o } of this.ovens) g.userData.mouth.material.color.setHex(o.on ? 0xff7a1f : 0x3a1a12).multiplyScalar(o.on ? 0.85 + Math.sin(t * 11) * 0.15 : 1);
    for (const b of Object.values(this.belts)) b.userData.tick(t);
    for (const p of this.pops) { p.t += dt / 0.4; const k = Math.min(1, p.t); p.o.scale.setScalar(1 + Math.sin(k * Math.PI * 1.5) * 0.18 * (1 - k) - (1 - k) ** 3 * 0.7); if (k === 1) p.o.scale.setScalar(1); }
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const { m, st } of this.zones) { const on = sim.here.has(st); const near = !on && sim.inZone(sim.player, st); m.material.color.setHex(on ? 0xffc22e : near ? 0xfff0b8 : 0xffffff); if (on) m.rotation.y += dt; }
    (this.fishes || []).forEach((f, i) => { const a = t * (0.6 + i * 0.25) + i * 2; f.position.z = Math.sin(a) * 0.55; f.position.x = Math.cos(a * 1.3) * 0.12; f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; });
    if (this.jet) { this.jet.scale.y = 0.85 + Math.sin(t * 9) * 0.15; this.jet.material.opacity = 0.55 + Math.sin(t * 5) * 0.15; }
    if (this.bigMascot) { const u = this.bigMascot.userData; u.arms[1].rotation.x = -2.4 + Math.sin(t * 4) * 0.6; u.arms[0].rotation.x = -2.4 + Math.sin(t * 4 + 3) * 0.6; this.bigMascot.rotation.z = Math.sin(t * 2) * 0.06; }
    this.mascots.forEach((g, i) => { const u = g.userData; u.arms[1].rotation.x = -2.4 + Math.sin(t * 6 + i) * 0.5; u.arms[0].rotation.x = Math.sin(t * 3 + i) * 0.3; g.position.y = Math.abs(Math.sin(t * 3 + i)) * 0.08; });

    // Xe giao hàng: chạy ra đường rồi quay về. Đi (−z) làn ngoài, về (+z) làn sát tiệm – cùng chiều xe buýt
    // Ghim trên nhà đang chờ pizza
    if (this.homePins.length && sim.deliv) {
      const want = new Set([...sim.deliv.orders.map((o) => o.house), ...sim.deliv.bikes.filter((b) => b.state === 'out').map((b) => b.house)]);
      const bk = sim.book; if (bk) want.add(bk.house);
      this.homePins.forEach((p, i) => { if (p) { p.visible = want.has(i); p.position.y = roofY(HOUSES[i]) + Math.sin(t * 3 + i) * 0.15; p.rotation.y = t * 1.5; } });
      // Tim trên nóc nhà khách quen; nhà đang giận hiện mặt cau
      const hk = HOUSES.map((h, i) => (this.homePins[i] ? (sim.mad[i] > 0 ? 'm' : sim.love[i] >= 3 ? 'h' : '') : '')).join(',');
      if (hk !== this.heartKey) {
        this.heartKey = hk; (this.hearts || []).forEach((s) => this.world.remove(s)); this.hearts = [];
        HOUSES.forEach((h, i) => {
          const k = hk.split(',')[i]; if (!k) return;
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.heartTex(k), transparent: true, depthTest: false })); s.renderOrder = 8;
          s.position.set(h.x - 0.9, roofY(h) - 0.4, h.z); s.scale.set(0.8, 0.8, 1); this.world.add(s); this.hearts.push(s);
        });
      }
      // Đồng hồ đếm ngược trên ghim nhà có đơn hẹn
      const bkKey = bk ? Math.max(0, Math.ceil(bk.due - sim.time)) + '|' + bk.house : '';
      if (bkKey !== this.bookKey) {
        this.bookKey = bkKey;
        if (!this.bookTag) {
          this.bookTex = canvasTex(192, 80, (ctx, s) => {
            ctx.fillStyle = 'rgba(58,32,24,.88)'; ctx.beginPath(); ctx.roundRect(4, 4, 184, 72, 24); ctx.fill();
            ctx.strokeStyle = '#ffc22e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(40, 40, 20, 0, 7); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(40, 27); ctx.moveTo(40, 40); ctx.lineTo(50, 44); ctx.stroke();
            ctx.fillStyle = '#fff'; font(ctx, 38); ctx.fillText((s ?? '') + 's', 120, 42);
          });
          this.bookTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.bookTex, transparent: true, depthTest: false })); this.bookTag.renderOrder = 9; this.bookTag.center.set(0.5, 0);
          this.bookTag.scale.set(1.7, 0.7, 1); this.world.add(this.bookTag);
        }
        this.bookTag.visible = !!bk;
        if (bk) { const h = HOUSES[bk.house]; this.bookTag.position.set(h.x, roofY(h) + 0.8, h.z); this.bookTex.userData.redraw(Math.max(0, Math.ceil(bk.due - sim.time))); }
      }
    }
    for (const { g, b } of this.bikes) {
      const [px, pz] = b.drone ? [DRONE_DOCK.x, DRONE_DOCK.z] : BIKE_AT(b.i);
      if (b.drone) for (const r of g.userData.rotors) r.rotation.y += dt * (b.state === 'out' ? 40 : 4);
      if (b.state !== 'out') { g.position.set(px, b.drone ? 0.3 : 0, pz); g.rotation.y = 0; continue; }
      if (b.drone && b.route) { // drone bay thẳng tới cửa nhà rồi về
        const k = b.t / b.T; const out = b.route; const q = k < 0.5 ? k * 2 : k * 2 - 1;
        const [a, c] = k < 0.5 ? [out[0], out[out.length - 1]] : [out[out.length - 1], out[0]];
        g.position.set(a[0] + (c[0] - a[0]) * q, 0.3 + 3.2 * Math.min(1, Math.min(q, 1 - q) * 6), a[1] + (c[1] - a[1]) * q);
        g.rotation.y = Math.atan2(c[0] - a[0], c[1] - a[1]);
        continue;
      }
      if (b.drone) { g.position.set(px, 0.3, pz); continue; }
      const p = sim.bikePos(b); // vị trí theo luật làn trong sim.js
      g.position.set(p.x, Math.abs(Math.sin(t * 20)) * 0.02, p.z); g.rotation.y = Math.atan2(p.hx, p.hz);
    }
    this.renderFarm(dt, t);
    if (this.board) {
      const list = sim.deliv.orders.map((o) => (o.big ? 'Tiệc ' : '') + o.n); const key = list.join(',');
      if (this.boardKey !== key) { this.boardKey = key; this.boardTex.userData.redraw(list); }
    }
    // Ô tô + xe ưu tiên: chạy xuống làn, rẽ vào đường nội bộ rồi lùi vào chỗ; về thì ra đường nội bộ, chạy xuống phía nam
    for (const v of this.carSlots || []) {
      const q = v.q;
      if (q.state === 'free') { if (v.g) v.g.visible = false; continue; }
      const key = q.kind + q.col;
      if (v.key !== key) { if (v.g) this.world.remove(v.g); v.key = key; v.g = q.kind === 'police' ? M.policeCar() : q.kind === 'fire' ? M.fireTruck() : q.kind === 'medic' ? M.ambulance() : M.car(q.col); this.world.add(v.g); }
      const g = v.g; g.visible = true;
      const p = sim.carPos(q); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(p.hx, p.hz); // vị trí + hướng lấy từ sim (đi đúng làn, biết nhường xe)
      const L2 = g.userData.lights; if (L2) { const on = Math.sin(t * 14) > 0; L2[0].visible = on; L2[1].visible = !on || L2[0].material.color.getHex() === L2[1].material.color.getHex() && Math.sin(t * 7) > 0; }
    }
    // Xe khách trong bãi
    for (const s of this.slots) {
      s.k += ((s.s.who ? 1 : 0) - s.k) * Math.min(1, dt * 5);
      s.g.visible = s.k > 0.02; s.g.scale.setScalar(Math.max(0.01, s.k));
    }

    // Ô mở khoá
    for (const [id, p] of this.pads) {
      const paid = sim.paid[id] || 0;
      if (p.locked) { if (p.shown == null) { p.shown = 0; p.tex.userData.redraw(); p.m.scale.setScalar(0.85); p.m.material.opacity = 0.75; } continue; }
      const cost = sim.costOf(p.pad);
      if (p.shown !== paid) { p.shown = paid; p.tex.userData.redraw((cost - paid).toLocaleString('vi'), paid / cost); }
      p.m.scale.setScalar(sim.activePad === id ? 1.1 : sim.money >= cost - paid ? 1 + Math.sin(t * 5) * 0.035 : 0.94);
      p.m.material.opacity = sim.activePad === id || sim.money >= cost - paid ? 1 : 0.72;
    }

    // Bong bóng gọi món của khách đứng đầu
    while (this.bubbles.length < sim.lanes) {
      const b = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); b.renderOrder = 10; b.center.set(0.5, 0); this.scene.add(b); this.bubbles.push(b);
    }
    this.bubbles.forEach((bub, k) => {
      const head = sim.queue[k]; const show = T1 && head && head.ready && k < sim.lanes;
      bub.visible = !!show; if (!show) return;
      const key = head.noSeat ? 'full' : (head.want - head.got) + '|' + (head.skus || []).slice(head.got).join('');
      if (bub.userData.key !== key) { bub.material.map = this.tex['b' + key] ||= this.makeBubble(key); bub.material.needsUpdate = true; bub.userData.key = key; }
      bub.position.set(head.x, 2.05, head.z); bub.scale.set(key === 'full' ? 2.3 : 1.7, 1.06, 1);
    });

    // Chữ bay lên (tiền, bỏ về, VIP)
    for (const f of this.floats) { f.t += dt / 1.3; f.s.visible = f.f === vf; f.s.position.y += dt * 0.9; f.s.material.opacity = Math.min(1, (1 - f.t) * 3); }
    for (const f of this.floats) if (f.t >= 1) { this.scene.remove(f.s); f.s.material.dispose(); }
    this.floats = this.floats.filter((f) => f.t < 1);

    this.drawFault(t);
    if (this.rain) {
      this.rain.position.set(this.look.x, 0, this.look.z);
      const a = this.rain.geometry.attributes.position; const arr = a.array;
      for (let i = 0; i < arr.length; i += 6) { arr[i + 1] -= dt * 16; arr[i + 4] -= dt * 16; if (arr[i + 4] < 0) { arr[i + 1] += 18; arr[i + 4] += 18; } }
      a.needsUpdate = true;
    }
    // Mũi tên
    const h = sim.hint(); this.arrow.visible = !!h && h.x != null && (h.f === 2 ? 2 : 1) === vf; const H = T1 ? 0 : F2.h;
    if (this.arrow.visible) { this.arrow.position.set(h.x, H + 0.75 + Math.abs(Math.sin(t * 4)) * 0.4, h.z); this.arrow.rotation.y = t * 2; }

    const p = sim.player; const py = sim.floorY(p); this.ring.position.set(p.x, py + 0.02, p.z); this.ring.visible = this.shows(p, py);
    // Camera theo nhân vật; đang xem tầng nào thì nâng theo độ cao tầng đó
    this.look.lerp(v.set(p.x, this.peek ? (this.peek === 2 ? F2.h : 0) : py, p.z), 1 - Math.exp(-dt * 7)); const ly = this.look.y;
    this.cam.position.set(this.look.x + 30, 33 + ly, this.look.z + 30); this.cam.lookAt(this.look.x, 0.4 + ly, this.look.z);
    this.sun.position.set(this.look.x - 7, 17 + ly, this.look.z + 8); this.sun.target.position.copy(this.look);
    this.dimK += ((T1 ? 0 : 1) - this.dimK) * Math.min(1, dt * 6);
    const r = this.renderer; const L = this.cam.layers;
    if (T1) { L.set(0); r.render(this.scene, this.cam); return; }
    // Tầng 1 không tính bóng đổ, phủ màng tối; rồi vẽ tầng 2 đè lên
    const bg = this.scene.background; r.shadowMap.autoUpdate = false; L.set(0); r.render(this.scene, this.cam);
    r.autoClear = false; this.dim.material.opacity = 0.68 * this.dimK; r.render(this.dimScene, this.dimCam); r.clearDepth();
    this.scene.background = null; r.shadowMap.autoUpdate = true; L.set(1); r.render(this.scene, this.cam);
    this.scene.background = bg; r.autoClear = true;
  }
  // Người này có hiện ở tầng đang xem không (đang đi cầu thang thì chỉ hiện đoạn thuộc tầng đó)
  shows(a, y) { return a.climb ? (this.vf === 2 ? y > MID : y < MID) : fl(a) === this.vf; }

  // Nông trại, xe tải, tủ đệm, ngày/đêm, du thuyền
  renderFarm(dt, t) {
    const sim = this.sim;
    if (this.truckMesh && sim.truck) {
      const T = sim.truck; this.truckMesh.visible = T.state !== 'away';
      // Bãi biển: tàu hàng tới từ phía tây theo sông, đậu sát bờ cạnh kho lạnh
      if (sim.map === 2) { const k = (T.z - TRUCK.fromZ) / (TRUCK.stopZ - TRUCK.fromZ); this.truckMesh.position.set(6 - Math.abs(1 - k) * 60, RIVER.y - 0.1, RIVER.z1 - 2.2); this.truckMesh.rotation.y = k < 1 ? Math.PI : 0; }
      else { this.truckMesh.position.set(T.x ?? TRUCK.x, this.truckMesh.position.y, T.z); this.truckMesh.rotation.y = Math.atan2(T.hx ?? 0, T.hz ?? 1) + Math.PI; }
    }
    for (const c of this.cows) { const u = c.userData; const k = t * 0.25 + u.ph; const a = u.s || 1; c.position.x = u.x + Math.sin(k) * 0.8 * a; c.position.z = u.z + Math.sin(k * 0.7) * 0.6 * a; c.rotation.y = Math.atan2(-Math.cos(k * 0.7) * 0.42, Math.cos(k) * 0.8); }
    for (const f of this.fires) f.scale.setScalar(0.85 + Math.sin(t * 13 + f.id) * 0.15);
    if (this.rackBoard) {
      const rows = ING_IDS.filter((k) => sim.ingOwn(k)).map((k) => [k, Math.round(Math.min(1, sim.stock(k) / (RACK_MAX * PORTION)) * 20) / 20]);
      this.rackBoard.visible = rows.length > 0;
      const key = JSON.stringify(rows); if (key !== this.rackKey) { this.rackKey = key; this.rackTex.userData.redraw(rows); }
    }
    // Bàn topping: mỗi loại bánh đang bán có 1 khay topping; loại hết hàng thì khay trống
    const tk = sim.menu.length > 1 ? sim.menu.map((i) => i + (sim.skuOk(i) ? '' : 'x')).join() : '';
    if (tk !== this.trayKey) {
      this.trayKey = tk; if (this.trays) { this.world.remove(this.trays); this.trays.geometry?.dispose(); this.trays = null; }
      if (tk) {
        const b = new M.Build();
        sim.menu.forEach((i, k) => { const x = -1.25 + k * 0.32; b.box(0.28, 0.05, 0.24, 0xb8c4cc, x, 0, 0, 0, 0.01); if (sim.skuOk(i)) b.box(0.22, 0.03, 0.18, parseInt(SKU_COL[i].slice(1), 16), x, 0.05, 0, 0, 0.01); });
        this.trays = this.put(b.mesh(), sim.prep.box[0], sim.prep.box[1] + 0.7); this.trays.position.y = 0.94;
      }
    }
    if (this.yachtMesh) { const on = !!(sim.party && sim.party.yacht); this.yachtMesh.visible = on || this.yachtMesh.position.x > -48; this.yachtMesh.position.x += ((on ? 15.4 : -50) - this.yachtMesh.position.x) * Math.min(1, dt * 0.6); }
    if (sim.map === 3 && this.lightBase) { // phố đêm: trời tối dần khi vào đêm
      this.nightK += ((sim.night ? 1 : 0) - this.nightK) * Math.min(1, dt * 0.8);
      const k = this.nightK; const L = this.lightBase;
      this.hemi.intensity = L.hemi * (1 - 0.5 * k); this.sun.intensity = L.sun * (1 - 0.7 * k);
      this.scene.background = L.bg.clone().lerp(new THREE.Color(0x141a2e), k * 0.75);
    }
  }
  makeBubble(key) {
    const full = key === 'full'; const w = full ? 278 : 206;
    const t = canvasTex(w, 128, (ctx) => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(4, 4, w - 8, 94, 34); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w / 2 - 16, 94); ctx.lineTo(w / 2, 124); ctx.lineTo(w / 2 + 16, 94); ctx.fill();
      if (full) { ctx.fillStyle = '#d9432f'; font(ctx, 46); ctx.fillText('Hết bàn!', w / 2, 53); return; }
      for (const [r, c] of [[36, '#d9963f'], [29, '#ffcf4d']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(64, 51, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#a8281c'; for (const [x, y] of [[54, 40], [76, 46], [62, 64]]) { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); ctx.fill(); }
      const [n, skus = ''] = key.split('|');
      ctx.fillStyle = '#3a2018'; font(ctx, 62); ctx.fillText(n, 148, skus ? 44 : 54);
      // Chấm màu từng loại bánh khách gọi (đủ loại thì khách được đúng món)
      const list = [...skus].slice(0, 6); const w0 = list.length * 18;
      list.forEach((c, i) => { ctx.fillStyle = SKU_COL[+c] || '#d9963f'; ctx.beginPath(); ctx.arc(148 - w0 / 2 + 9 + i * 18, 80, 7.5, 0, 7); ctx.fill(); });
    });
    t.userData.redraw(); return t;
  }
  // Biểu tượng trên đầu khách: mặt theo độ vui, hoặc món phụ đang gọi
  headTex(key) {
    if (this.tex[key]) return this.tex[key];
    const dish = key.startsWith('d:');
    const t = canvasTex(128, 128, (ctx) => {
      if (dish) {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(6, 6, 116, 100, 30); ctx.fill();
        ctx.beginPath(); ctx.moveTo(50, 104); ctx.lineTo(64, 124); ctx.lineTo(78, 104); ctx.fill();
        dishIcon(ctx, key.slice(2), 64, 58);
      } else face(ctx, 64, 64, 44, key);
    });
    t.userData.redraw(); return (this.tex[key] = t);
  }

  // Bảng tên nhân viên (dùng chung theo tên + cấp)
  tagTex(key) {
    this.tagTexs ||= {}; if (this.tagTexs[key]) return this.tagTexs[key];
    const [nm, lv] = key.split('|');
    const t = this.tagTexs[key] = canvasTex(192, 64, (ctx) => {
      ctx.fillStyle = 'rgba(58,32,24,0.78)'; ctx.beginPath(); ctx.roundRect(4, 6, 184, 52, 26); ctx.fill();
      ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(34, 32, 20, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a2018'; font(ctx, 28); ctx.fillText(lv, 34, 33);
      ctx.fillStyle = '#fff'; fitText(ctx, nm, 30, 120); ctx.fillText(nm, 116, 33);
    });
    t.userData.redraw(); return t;
  }
  drawPeople(dt, t) {
    const sim = this.sim; const seen = new Set();
    for (const a of [sim.player, ...sim.staff, ...sim.customers]) {
      seen.add(a.id);
      let g = this.people.get(a.id);
      if (!g) {
        g = M.person(a.kind, a.seed, a.squad || a.vip || (a.critic ? 'critic' : a.party ? 'tour' : false)); g.rotation.y = a.dir; this.world.add(g); this.people.set(a.id, g); g.userData.ph = a.seed * 9; g.userData.lean = 0;
        if (a.kind === 'customer') {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 8; s.center.set(0.5, 0);
          s.position.y = a.vip ? 2.05 : 1.75; s.scale.set(0.55, 0.55, 1); g.add(s); g.userData.icon = s;
        }
        if (a.pad) { // bảng tên nhỏ trên đầu nhân viên: tên + cấp
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 7; s.center.set(0.5, 0);
          s.position.y = 1.72; s.scale.set(1.35, 0.45, 1); g.add(s); g.userData.tag = s;
        }
      }
      const u = g.userData; const H = sim.floorY(a); const on = g.visible = this.shows(a, H); if (!on) { g.rotation.y = a.dir; continue; } // ở tầng đang ẩn
      if (u.layer !== this.vf) { u.layer = this.vf; g.traverse((o) => o.layers.set(this.vf - 1)); }
      const vip2 = a.state === 'wait2' || a.state === 'eat2' || a.state === 'sit2'; const sit = a.state === 'eat' || vip2;
      let d = a.dir - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 14);
      if (a.moving) u.ph += dt * sim.speedOf(a) * 2.9;
      const sw = a.moving ? Math.sin(u.ph) * 0.75 : 0;
      g.position.set(a.x, (sit ? (vip2 && sim.map === 1 ? -0.1 : 0.13) : a.moving ? Math.abs(Math.cos(u.ph)) * 0.06 : 0) + (H || a.f === 2 ? H : sim.bridgeY(a.x, a.z)), a.z); // trên cầu qua đường thì nâng lên
      const work = !a.moving && ((a.kind === 'player' && ((sim.prep.on && sim.here.has(sim.prep)) || (sim.mixer.on && sim.here.has(sim.mixer)))) || a.busy);
      u.legs[0].rotation.x = sit ? -1.45 : sw; u.legs[1].rotation.x = sit ? -1.45 : -sw;
      const carry = a.n > 0;
      u.arms[0].rotation.x = carry ? -1.35 : sit || work ? -1.1 + Math.sin(t * 9 + u.ph) * 0.35 : -sw;
      u.arms[1].rotation.x = carry ? -1.35 : sit || work ? -1.1 - Math.sin(t * 9 + u.ph) * 0.35 : sw;
      if (u.tag) {
        const key = staffName(a.pad) + '|' + (sim.staffLv(a) + 1);
        if (u.tagKey !== key) { u.tagKey = key; u.tag.material.map = this.tagTex(key); u.tag.material.needsUpdate = true; }
      }
      if (u.icon) {
        // Đang ngồi chờ món phụ → hiện món; xếp hàng hoặc đứng dậy ra về → hiện mặt theo độ vui
        // Khách VIP ngồi chờ: luân phiên hiện pizza / đồ uống còn thiếu; sắp giận thì hiện mặt cau
        const w2 = a.state === 'wait2' ? [a.got < a.want && 'pizza', a.drink && !a.drinkOk && a.drink].filter(Boolean) : [];
        const dish2 = a.state === 'wait2' && !(a.mood < 35 && t % 2 < 0.8) ? w2[Math.floor(t / 1.3) % (w2.length || 1)] : null;
        const want = dish2 || (a.state === 'eat' && a.side && !a.sideOk);
        const head = sim.queue.indexOf(a) < sim.lanes && sim.queue.includes(a) && a.ready; // người đầu mỗi quầy đã có bong bóng số bánh
        u.icon.visible = !a.passer && !!(want || (a.state === 'queue' && !head) || a.state === 'leave' || a.state === 'wait2' || a.state === 'down' || a.angry);
        if (u.icon.visible) {
          const key = want ? 'd:' + (dish2 || a.side) : moodKey(a.mood);
          if (u.iconKey !== key) { u.iconKey = key; u.icon.material.map = this.headTex(key); u.icon.material.needsUpdate = true; }
          u.icon.scale.setScalar(want ? 0.8 + Math.sin(t * 6) * 0.05 : 0.55);
        }
      }
      // Chồng đồ trên tay: càng cao càng ngả về sau khi chạy
      if (carry) {
        u.lean += ((a.moving ? 1 : 0) - u.lean) * Math.min(1, dt * 6);
        const n = a.n - (this.hidden.get(a) || 0); const s = Math.sin(g.rotation.y); const c = Math.cos(g.rotation.y); const h = M.ITEM_H[a.item];
        for (let i = 0; i < n; i++) {
          const y = i * h; const back = 0.5 - u.lean * y * y * 0.07 + (a.moving ? Math.sin(u.ph * 2 - i * 0.2) * 0.01 * i : 0);
          this.item(a.item, a.x + s * back, 0.72 + y + g.position.y, a.z + c * back, g.rotation.y + i * 0.4);
        }
      } else u.lean = 0;
    }
    for (const [id, g] of this.people) if (!seen.has(id)) { this.world.remove(g); g.traverse((o) => { o.geometry?.dispose(); if (o.isSprite) o.material.dispose(); }); this.people.delete(id); }
  }

  // Phóng to/thu nhỏ khung nhìn (chỉ camera trong game, trang web vẫn chặn zoom)
  setZoom(z) {
    this.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
    try { localStorage.setItem('yuhpizza.zoom', String(this.zoom)); } catch { /* bộ nhớ đầy hoặc bị chặn */ }
    this.resize();
  }
  resize() {
    const w = innerWidth; const h = innerHeight; this.renderer.setSize(w, h, false);
    const a = w / h; const half = (a < 1 ? Math.max(6.2, 8.2 * a) : 8 * a) * this.zoom; // dọc: giữ bề ngang ~12m; zoom > 1 = nhìn rộng hơn
    this.cam.left = -half; this.cam.right = half; this.cam.top = half / a; this.cam.bottom = -half / a; this.cam.updateProjectionMatrix();
    const r = Math.max(half, half / a) + 5; const c = this.sun.shadow.camera;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  }
}
