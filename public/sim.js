// Luật chơi của tiệm pizza — thuần logic, không đụng DOM/Three.js nên chạy được cả trong Node (tools/simtest.mjs).
// Toạ độ: mặt sàn x (phải) – z (về phía người xem), đơn vị ~ 1 mét.

export const BASE_PRICE = 5;
export const FLOOR = { x0: -10, x1: 12, z0: -9, z1: 8.4, yardZ1: 14 };
const DOOR = { x: 15, inZ: 1.7, outZ: 3.1 };
const QUEUE_MAX = 6;
const HAND_CD = 0.09;         // giây giữa 2 lần chuyền đồ
const OFFLINE_MAX = 2 * 3600; // vắng mặt tính tối đa 2 giờ

// Ô mở khoá. need: phải mua trước; at: vị trí ô trên sàn
export const PADS = [
  { id: 'table2', name: 'Bàn ăn', cost: 30, at: [1, 5.5] },
  { id: 'cashier', name: 'Thu ngân', cost: 45, at: [3.8, -1.3], need: ['table2'] },
  { id: 'mixerAuto', name: 'Máy nhào', cost: 60, at: [-8.6, -2.5], need: ['cashier'] },
  { id: 'chef', name: 'Đầu bếp', cost: 90, at: [-3.9, -2.6], need: ['cashier'] },
  { id: 'table3', name: 'Bàn ăn', cost: 110, at: [6, 5.5], need: ['mixerAuto'] },
  { id: 'cleaner', name: 'Dọn bàn', cost: 150, at: [-5.2, 1.4], need: ['chef'] },
  { id: 'belt1', name: 'Băng chuyền', cost: 220, at: [-3.9, -5.9], need: ['chef', 'mixerAuto'] },
  { id: 'runner', name: 'Bưng bánh', cost: 320, at: [6.4, -1.3], need: ['cleaner'] },
  { id: 'belt2', name: 'Băng chuyền', cost: 480, at: [1.2, -5.9], need: ['belt1'] },
  { id: 'oven2', name: 'Lò nướng', cost: 700, at: [8, -5.4], need: ['belt1'] },
  { id: 'yard', name: 'Mở sân', cost: 1500, at: [-1.5, 7.4], need: ['table3', 'runner'] },
  { id: 'table4', name: 'Bàn ăn', cost: 1200, at: [-4, 11], need: ['yard'] },
  { id: 'table5', name: 'Bàn ăn', cost: 1800, at: [1, 11], need: ['table4'] },
  { id: 'cleaner2', name: 'Dọn bàn', cost: 2200, at: [-5.2, -0.8], need: ['table4'] },
  { id: 'runner2', name: 'Bưng bánh', cost: 2800, at: [8.9, -1.7], need: ['oven2', 'yard'] },
  { id: 'table6', name: 'Bàn ăn', cost: 3500, at: [6, 11], need: ['table5'] },
  { id: 'manager', name: 'Quản lý', cost: 6000, at: [-8.4, 5.2], need: ['cleaner2', 'runner2'] },
];
const PAD = Object.fromEntries(PADS.map((p) => [p.id, p]));

export const UPGRADES = [
  { id: 'price', name: 'Công thức ngon hơn', max: 15, base: 90, k: 1.65, show: (l) => `${BASE_PRICE + 2 * l} xu/bánh` },
  { id: 'cap', name: 'Bưng nhiều hơn', max: 8, base: 60, k: 1.8, show: (l) => `${4 + 2 * l} món` },
  { id: 'speed', name: 'Đi nhanh hơn', max: 6, base: 80, k: 1.9, show: (l) => `+${l * 8}%` },
  { id: 'oven', name: 'Lò nóng hơn', max: 8, base: 120, k: 1.8, show: (l) => `${(1.5 * 0.88 ** l).toFixed(1)} giây/bánh` },
  { id: 'staff', name: 'Đào tạo nhân viên', max: 8, base: 160, k: 1.8, show: (l) => `bưng ${3 + l}, +${l * 8}% tốc độ` },
];
const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

const TABLES = [[-4, 5.5], [1, 5.5], [6, 5.5], [-4, 11], [1, 11], [6, 11]];
const SEATS = [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]];

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const pile = (item, max, x, y, z, cols = 1) => ({ item, max, n: 0, x, y, z, cols });

export const newSave = () => ({ v: 1, money: 0, earned: 0, served: 0, cleaned: 0, rate: 0, tut: 0, unlocked: [], paid: {}, up: {}, at: 0 });

export class Sim {
  constructor(save, now = Date.now()) {
    const s = { ...newSave(), ...save };
    this.money = s.money; this.earned = s.earned; this.served = s.served; this.cleaned = s.cleaned;
    this.rate = s.rate; this.tut = s.tut;
    this.unlocked = new Set(s.unlocked.filter((id) => PAD[id]));
    this.paid = { ...s.paid }; this.up = { ...s.up };
    this.time = 0; this.events = []; this.nextId = 1; this.rateAcc = 0; this.rateT = 0;

    this.mixer = { id: 'mixer', zone: { x: -6.4, z: -4.2, r: 1.35 }, box: [-6.4, -6, 3, 1.9], out: pile('dough', 12, -5.5, 0.75, -6, 2), t: 0 };
    this.prep = { id: 'prep', zone: { x: -1.5, z: -4.2, r: 1.35 }, box: [-1.5, -6, 2.9, 1.7], in: pile('dough', 10, -2.4, 0.95, -6), out: pile('raw', 10, -0.6, 0.95, -6), t: 0 };
    this.ovens = [];
    this.counter = { id: 'counter', zone: { x: 1, z: -1, r: 1.25 }, box: [1, 0.3, 3.2, 1], in: pile('pizza', 20, 0.2, 1.05, 0.3, 2), serveT: 0 };
    this.bin = { id: 'bin', zone: { x: -8.4, z: 1.2, r: 1.7 }, box: [-8.6, 1.2, 1, 1] };
    this.tables = [];
    this.belts = { belt1: [], belt2: [] };
    this.counterCash = { id: 'cash', x: -1.6, z: 1.3, n: 0 };
    this.customers = []; this.queue = []; this.staff = []; this.spawnT = 0.5;
    this.player = this.agent('player', -3.6, 0.8);
    this.player.still = 0;

    this.addOven(4); this.addTable(0);
    for (const id of this.unlocked) this.build(id);
    this.rebuildGrid();

    // Tiền kiếm được lúc vắng mặt: chỉ khi tiệm tự chạy được
    this.offline = s.at ? this.away((now - s.at) / 1000) : 0;
  }
  // Cộng luôn tiền kiếm được trong `sec` giây vắng mặt, trả về số tiền
  away(sec) {
    if (!this.automated || !(sec > 60)) return 0;
    const v = Math.floor(Math.min(OFFLINE_MAX, sec) * this.rate * 0.5);
    this.money += v; this.earned += v;
    return v;
  }

  // ---------- chỉ số ----------
  lv(id) { return this.up[id] || 0; }
  has(id) { return this.unlocked.has(id); }
  get price() { return BASE_PRICE + 2 * this.lv('price'); }
  get automated() { return ['mixerAuto', 'belt1', 'chef', 'belt2', 'runner', 'cashier', 'cleaner'].every((i) => this.has(i)); }
  upCost(id) { const u = UP[id]; const l = this.lv(id); return l >= u.max ? null : Math.round(u.base * u.k ** l / 5) * 5; }
  capOf(a) { return a.kind === 'player' ? 4 + 2 * this.lv('cap') : 3 + this.lv('staff'); }
  speedOf(a) {
    if (a.kind === 'player') return 4.8 * (1 + 0.08 * this.lv('speed'));
    return a.kind === 'customer' ? 3.2 : 3.4 * (1 + 0.08 * this.lv('staff'));
  }
  openPads() { return PADS.filter((p) => !this.has(p.id) && (p.need || []).every((n) => this.has(n))); }
  get cashPiles() { return [this.counterCash, ...this.tables.map((t) => t.cash)]; }

  toSave(now = Date.now()) {
    const loose = this.cashPiles.reduce((s, c) => s + c.n, 0); // tiền chưa nhặt vẫn là của mình
    return {
      v: 1, money: this.money + loose, earned: this.earned, served: this.served, cleaned: this.cleaned,
      rate: Math.round(this.rate * 100) / 100, tut: this.tut, unlocked: [...this.unlocked], paid: { ...this.paid }, up: { ...this.up }, at: now,
    };
  }

  emit(type, data) { this.events.push({ type, ...data }); }

  // ---------- dựng tiệm ----------
  agent(kind, x, z) {
    return { id: this.nextId++, kind, x, z, dir: 0, moving: false, item: null, n: 0, cd: 0, path: null, goal: null, seed: Math.random() };
  }
  addOven(x) {
    this.ovens.push({ id: 'oven' + (this.ovens.length + 1), x, zone: { x, z: -4.2, r: 1.5 }, box: [x, -6, 3.7, 1.9],
      in: pile('raw', 10, x - 1.4, 0.95, -6), out: pile('pizza', 12, x + 1.4, 0.95, -6), t: 0 });
  }
  addTable(i) {
    const [x, z] = TABLES[i];
    this.tables.push({ id: 'table' + (i + 1), x, z, zone: { x, z, r: 2.2 }, box: [x, z, 1.7, 1.7],
      seats: SEATS.map(([dx, dz]) => ({ x: x + dx, z: z + dz, dx, dz, who: null, trash: 0, food: 0 })),
      cash: { id: 'cash' + (i + 1), x: x + 1.45, z: z + 1.45, n: 0 } });
  }
  build(id) {
    if (id.startsWith('table')) this.addTable(+id.slice(5) - 1);
    else if (id === 'oven2') this.addOven(8);
    else if (id === 'cashier') this.staff.push(Object.assign(this.agent('cashier', 3.8, -1.3), { home: [1, -0.9] }));
    else if (id === 'chef') this.staff.push(Object.assign(this.agent('chef', -3.9, -2.6), { home: [-1.5, -4.6] }));
    else if (id.startsWith('runner')) this.staff.push(this.agent('runner', PAD[id].at[0], PAD[id].at[1]));
    else if (id.startsWith('cleaner')) this.staff.push(this.agent('cleaner', PAD[id].at[0], PAD[id].at[1]));
  }
  unlock(id) {
    this.unlocked.add(id); delete this.paid[id];
    this.build(id); this.rebuildGrid();
    this.emit('unlock', { id });
  }
  buyUpgrade(id) {
    const c = this.upCost(id);
    if (c == null || this.money < c) return false;
    this.money -= c; this.up[id] = this.lv(id) + 1;
    this.emit('upgrade', { id });
    return true;
  }

  boxes() {
    const b = [this.mixer.box, this.prep.box, this.counter.box, this.bin.box, ...this.ovens.map((o) => o.box), ...this.tables.map((t) => t.box)];
    if (this.has('belt1')) b.push([-3.9, -6.2, 2.2, 1]);
    b.push([1, -7.7, 22, 1.6]); // dải sau bếp (băng chuyền 2 chạy ở đây)
    return b;
  }

  // ---------- tìm đường: A* trên lưới 0.5m ----------
  rebuildGrid() {
    const g = this.grid = { x0: -10, z0: -9, w: 54, h: 46 };
    g.block = new Uint8Array(g.w * g.h);
    this.solid = this.boxes();
    const z1 = this.has('yard') ? FLOOR.yardZ1 : FLOOR.z1;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const x = g.x0 + i * 0.5; const z = g.z0 + j * 0.5;
      let no = x < FLOOR.x0 + 0.4 || z < FLOOR.z0 + 0.4 || z > z1 - 0.3 || (x > FLOOR.x1 - 0.4 && (z < 1 || z > 4));
      for (const [bx, bz, w, d] of this.solid) if (Math.abs(x - bx) < w / 2 + 0.3 && Math.abs(z - bz) < d / 2 + 0.3) no = true;
      g.block[j * g.w + i] = no ? 1 : 0;
    }
    for (const a of [...this.staff, ...this.customers]) a.goal = null;
  }
  cell(x, z) {
    const g = this.grid;
    const ci = Math.max(0, Math.min(g.w - 1, Math.round((x - g.x0) * 2)));
    const cj = Math.max(0, Math.min(g.h - 1, Math.round((z - g.z0) * 2)));
    for (let r = 0; r < 6; r++) { // ô bị chặn → lấy ô trống gần nhất
      let best = -1; let bd = 1e9;
      for (let j = Math.max(0, cj - r); j <= Math.min(g.h - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(g.w - 1, ci + r); i++) {
        const k = j * g.w + i;
        if (g.block[k]) continue;
        const d = dist(g.x0 + i / 2, g.z0 + j / 2, x, z);
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) return best;
    }
    return cj * g.w + ci;
  }
  findPath(x, z, tx, tz) {
    const g = this.grid; const s = this.cell(x, z); const e = this.cell(tx, tz);
    const cost = new Float32Array(g.w * g.h).fill(1e9); const from = new Int32Array(g.w * g.h).fill(-1);
    const ex = e % g.w; const ez = (e / g.w) | 0;
    const h = (k) => Math.hypot((k % g.w) - ex, ((k / g.w) | 0) - ez);
    const open = [[h(s), s]]; cost[s] = 0;
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, k] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (k === e) break;
      const ci = k % g.w; const cj = (k / g.w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di; const j = cj + dj;
        if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
        const q = j * g.w + i;
        if (g.block[q] || (di && dj && (g.block[cj * g.w + i] || g.block[j * g.w + ci]))) continue;
        const c = cost[k] + (di && dj ? 1.414 : 1);
        if (c < cost[q] - 1e-4) { cost[q] = c; from[q] = k; open.push([c + h(q), q]); }
      }
    }
    const pts = [];
    for (let k = e; k !== -1 && k !== s; k = from[k]) pts.push([g.x0 + (k % g.w) / 2, g.z0 + ((k / g.w) | 0) / 2]);
    pts.reverse();
    // Bỏ điểm thừa khi đi thẳng được, cho dáng đi tự nhiên
    const out = []; let cur = [x, z];
    for (let i = 0; i < pts.length;) {
      let j = pts.length - 1;
      while (j > i && !this.clear(cur, pts[j])) j--;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    out.push([tx, tz]);
    return out;
  }
  clear(a, b) {
    const g = this.grid; const n = Math.ceil(dist(a[0], a[1], b[0], b[1]) / 0.2);
    for (let i = 1; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n; const z = a[1] + (b[1] - a[1]) * i / n;
      if (g.block[Math.round((z - g.z0) * 2) * g.w + Math.round((x - g.x0) * 2)]) return false;
    }
    return true;
  }
  walk(a, x, z, dt) {
    const key = x + ',' + z;
    if (a.goal !== key) { a.goal = key; a.path = this.findPath(a.x, a.z, x, z); }
    let left = this.speedOf(a) * dt;
    a.moving = false;
    while (a.path.length && left > 0) {
      const [px, pz] = a.path[0]; const d = dist(a.x, a.z, px, pz);
      if (d > 0.02) { a.dir = Math.atan2(px - a.x, pz - a.z); a.moving = true; }
      if (d <= left) { a.x = px; a.z = pz; left -= d; a.path.shift(); } else {
        a.x += (px - a.x) / d * left; a.z += (pz - a.z) / d * left; left = 0;
      }
    }
    return !a.path.length;
  }

  // ---------- chuyền đồ ----------
  give(a, p) { // người → chồng
    if (a.cd > 0 || !a.n || a.item !== p.item || p.n >= p.max) return false;
    a.n--; p.n++; a.cd = HAND_CD;
    this.emit('move', { item: p.item, from: a, to: p, who: a });
    if (!a.n) a.item = null;
    return true;
  }
  take(a, p) { // chồng → người
    if (a.cd > 0 || p.n < 1 || a.n >= this.capOf(a) || (a.n && a.item !== p.item)) return false;
    p.n--; a.n++; a.item = p.item; a.cd = HAND_CD;
    this.emit('move', { item: p.item, from: p, to: a, who: a });
    return true;
  }
  cleanSeat(a, t) {
    if (a.cd > 0 || a.n >= this.capOf(a) || (a.n && a.item !== 'trash')) return false;
    const s = t.seats.find((q) => q.trash);
    if (!s) return false;
    s.trash = 0; a.n++; a.item = 'trash'; a.cd = HAND_CD * 1.6;
    this.emit('move', { item: 'trash', from: { x: t.x + s.dx * 0.4, y: 0.9, z: t.z + s.dz * 0.4 }, to: a, who: a });
    return true;
  }
  dump(a) {
    if (a.cd > 0 || !a.n) return false;
    if (a.item === 'trash') this.cleaned++;
    this.emit('move', { item: a.item, from: a, to: { x: this.bin.box[0], y: 1, z: this.bin.box[1] }, who: a });
    a.n--; a.cd = HAND_CD; if (!a.n) a.item = null;
    return true;
  }
  inZone(a, st) { return dist(a.x, a.z, st.zone.x, st.zone.z) < st.zone.r; }

  // ---------- vòng lặp ----------
  update(dt, input = { x: 0, z: 0 }) {
    this.time += dt;
    this.updatePlayer(dt, input);
    this.updateStations(dt);
    this.updateCounter(dt);
    for (const a of this.staff) { a.cd -= dt; this.updateStaff(a, dt); }
    for (const c of this.customers) this.updateCustomer(c, dt);
    this.customers = this.customers.filter((c) => !c.gone);
    this.updateTutorial();
    if ((this.rateT += dt) >= 10) { this.rate = this.rate * 0.7 + this.rateAcc / this.rateT * 0.3; this.rateAcc = 0; this.rateT = 0; }
  }

  updatePlayer(dt, input) {
    const p = this.player; p.cd -= dt;
    const m = Math.hypot(input.x, input.z);
    p.moving = m > 0.12;
    if (p.moving) {
      const k = Math.min(1, m) / m * this.speedOf(p) * dt;
      p.x += input.x * k; p.z += input.z * k; p.dir = Math.atan2(input.x, input.z); p.still = 0;
    } else p.still += dt;
    // Va chạm: đẩy ra khỏi đồ vật rồi giữ trong sàn
    for (const [bx, bz, w, d] of this.solid) {
      const ox = w / 2 + 0.32 - Math.abs(p.x - bx); const oz = d / 2 + 0.32 - Math.abs(p.z - bz);
      if (ox > 0 && oz > 0) { if (ox < oz) p.x += p.x < bx ? -ox : ox; else p.z += p.z < bz ? -oz : oz; }
    }
    p.x = Math.max(FLOOR.x0 + 0.5, Math.min(FLOOR.x1 - 0.5, p.x));
    p.z = Math.max(FLOOR.z0 + 0.5, Math.min((this.has('yard') ? FLOOR.yardZ1 : FLOOR.z1) - 0.4, p.z));

    for (const st of [this.mixer, this.prep, ...this.ovens, this.counter]) {
      if (!this.inZone(p, st)) continue;
      if (!(st.in && this.give(p, st.in)) && st.out) this.take(p, st.out);
    }
    for (const t of this.tables) if (this.inZone(p, t)) this.cleanSeat(p, t);
    // Thùng rác nhận mọi thứ, nhưng đồ còn dùng được thì phải đứng yên một lúc mới bỏ
    if (this.inZone(p, this.bin) && (p.item === 'trash' || p.still > 1)) this.dump(p);

    // Nhặt tiền
    for (const c of this.cashPiles) {
      if (c.n <= 0 || !(this.has('manager') || dist(p.x, p.z, c.x, c.z) < 1.5)) { c.step = 0; continue; }
      c.step = c.step || Math.max(1, Math.ceil(c.n / 10));
      if ((c.t = (c.t || 0) - dt) > 0) continue;
      c.t = 0.04;
      const v = Math.min(c.n, c.step); c.n -= v; this.money += v;
      this.emit('coin', { from: { x: c.x, y: 0.4, z: c.z }, to: p });
    }

    // Trả tiền mở khoá
    this.activePad = null;
    for (const pad of this.openPads()) {
      if (dist(p.x, p.z, pad.at[0], pad.at[1]) > 1.05 || p.still < 0.25) continue;
      this.activePad = pad.id;
      const paid = this.paid[pad.id] || 0;
      this.payAcc = (this.payAcc || 0) + Math.max(40, pad.cost / 1.2) * dt;
      const v = Math.min(Math.floor(this.payAcc), this.money, pad.cost - paid);
      this.payAcc = Math.min(1, this.payAcc - Math.floor(this.payAcc));
      if (v > 0) {
        this.money -= v; this.paid[pad.id] = paid + v;
        this.emit('pay', { from: p, to: { x: pad.at[0], y: 0, z: pad.at[1] } });
        if (this.paid[pad.id] >= pad.cost) this.unlock(pad.id);
      }
      break;
    }
  }

  updateStations(dt) {
    const p = this.player; const { mixer, prep } = this;
    // Nhào bột
    const mix = (this.inZone(p, mixer) ? 1 : 0) + (this.has('mixerAuto') ? 1 : 0);
    mixer.on = mix > 0 && mixer.out.n < mixer.out.max;
    if (mixer.on && (mixer.t += dt * mix) >= 0.6) { mixer.t = 0; mixer.out.n++; this.emit('made', { item: 'dough', at: mixer.out }); }
    // Phủ topping
    const chef = this.staff.find((a) => a.kind === 'chef' && a.ready);
    const cook = (this.inZone(p, prep) ? 1 : 0) + (chef ? 1 + 0.08 * this.lv('staff') : 0);
    prep.on = cook > 0 && prep.in.n > 0 && prep.out.n < prep.out.max;
    if (prep.on && (prep.t += dt * cook) >= 0.7) { prep.t = 0; prep.in.n--; prep.out.n++; this.emit('made', { item: 'raw', at: prep.out }); }
    // Nướng
    for (const o of this.ovens) {
      o.on = o.in.n > 0 && o.out.n < o.out.max;
      if (o.on && (o.t += dt) >= 1.5 * 0.88 ** this.lv('oven')) { o.t = 0; o.in.n--; o.out.n++; this.emit('made', { item: 'pizza', at: o.out }); }
    }
    // Băng chuyền
    if (this.has('belt1')) this.runBelt(this.belts.belt1, dt, mixer.out, () => prep.in, -4.9, () => -2.9);
    if (this.has('belt2')) {
      this.runBelt(this.belts.belt2, dt, prep.out, () => {
        const load = (o) => o.in.n + this.belts.belt2.filter((b) => b.to === o.in).length;
        return this.ovens.reduce((a, b) => (load(b) < load(a) ? b : a)).in;
      }, -0.6, (to) => to.x);
    }
  }
  runBelt(items, dt, src, pick, x0, x1) {
    for (const b of items) b.x = Math.min(x1(b.to), b.x + 1.8 * dt);
    const last = items[items.length - 1];
    if (src.n > 0 && (!last || last.x > x0 + 0.95)) {
      const to = pick();
      if (to.n + items.filter((b) => b.to === to).length < to.max) { src.n--; items.push({ item: src.item, x: x0, to }); }
    }
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      if (b.x >= x1(b.to) - 0.01 && b.to.n < b.to.max) { b.to.n++; items.splice(i--, 1); }
    }
  }

  updateCounter(dt) {
    // Khách vào xếp hàng
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.queue.length < QUEUE_MAX) {
      const c = this.agent('customer', DOOR.x, DOOR.inZ);
      c.want = 1 + Math.floor(Math.random() * Math.min(4, 1 + this.tables.length / 2 + 0.5));
      c.got = 0; c.state = 'queue'; c.togo = Math.random() < 0.2; c.wait = 0;
      this.customers.push(c); this.queue.push(c);
      this.spawnT = 1.1 + Math.random() * 1.4;
    }
    // Phục vụ người đứng đầu
    const ct = this.counter; const head = this.queue[0];
    const manned = this.inZone(this.player, ct) || this.staff.some((a) => a.kind === 'cashier' && a.ready);
    ct.manned = manned; ct.serveT -= dt;
    if (!head || !head.ready) return;
    if (head.got < head.want) {
      if (manned && ct.in.n > 0 && ct.serveT <= 0) {
        ct.in.n--; head.got++; head.n++; head.item = 'pizza'; ct.serveT = 0.28;
        this.emit('move', { item: 'pizza', from: ct.in, to: head, who: head });
        if (head.got === head.want) {
          const v = head.want * this.price;
          this.counterCash.n += v; this.income(v); this.served++;
          this.emit('sale', { at: this.counterCash, v });
        }
      }
      return;
    }
    // Đã trả tiền: tìm chỗ ngồi; hết bàn lâu quá thì khách mang về
    let seat = null; let table = null;
    if (!head.togo) for (const t of this.tables) { const s = t.seats.find((q) => !q.who && !q.trash); if (s) { seat = s; table = t; break; } }
    head.wait += dt;
    if (seat) { seat.who = head; head.seat = seat; head.table = table; head.state = 'toSeat'; }
    else if (head.togo || head.wait > 9) head.state = 'leave';
    else { head.noSeat = true; return; }
    head.noSeat = false; head.ready = false;
    this.queue.shift();
  }
  income(v) { this.earned += v; this.rateAcc += v; }

  updateCustomer(c, dt) {
    if (c.state === 'queue') {
      const i = this.queue.indexOf(c);
      const ok = this.walk(c, 1 + i * 1.15, DOOR.inZ, dt);
      if (ok) c.dir = i === 0 ? Math.PI : -Math.PI / 2;
      c.ready = ok && i === 0;
    } else if (c.state === 'toSeat') {
      if (this.walk(c, c.seat.x, c.seat.z, dt)) {
        c.state = 'eat'; c.moving = false; c.dir = Math.atan2(-c.seat.dx, -c.seat.dz);
        c.seat.food = c.n; c.ate = c.n; c.n = 0; c.item = null; c.t = 4 + c.ate * 1.4;
      }
    } else if (c.state === 'eat') {
      if ((c.t -= dt) <= 0) {
        const tip = Math.ceil(c.ate * this.price * 0.25);
        c.table.cash.n += tip; this.income(tip);
        this.emit('tip', { at: c.table.cash, v: tip });
        c.seat.food = 0; c.seat.trash = 1; c.seat.who = null; c.state = 'leave';
      }
    } else if (this.walk(c, DOOR.x, DOOR.outZ, dt)) c.gone = true;
  }

  updateStaff(a, dt) {
    a.moving = false;
    if (a.kind === 'cashier' || a.kind === 'chef') {
      a.ready = this.walk(a, a.home[0], a.home[1], dt);
      if (a.ready) a.dir = a.kind === 'chef' ? Math.PI : 0;
      a.busy = a.ready && (a.kind === 'chef' ? this.prep.on : this.counter.in.n > 0);
      return;
    }
    if (a.kind === 'runner') {
      if (a.state !== 'deliver') {
        const others = this.staff.filter((b) => b !== a && b.kind === 'runner').map((b) => b.target);
        if (!a.target || (a.target.out.n === 0 && !a.n)) {
          a.target = this.ovens.filter((o) => o.out.n > 0).sort((x, y) => others.includes(x) - others.includes(y) || y.out.n - x.out.n)[0] || a.target || this.ovens[0];
        }
        if (this.walk(a, a.target.x + (a.id % 2 ? 0.5 : -0.5), -4.5, dt)) {
          a.dir = Math.PI; this.take(a, a.target.out);
          if (a.n >= this.capOf(a) || (a.n && a.target.out.n === 0)) { a.state = 'deliver'; a.target = null; }
        }
      } else if (this.walk(a, a.id % 2 ? -0.1 : 2.1, -1, dt)) {
        a.dir = 0; this.give(a, this.counter.in);
        if (!a.n) a.state = 'fetch';
      }
      return;
    }
    // cleaner
    if (a.state !== 'dump') {
      const dirty = (t) => t.seats.filter((s) => s.trash).length;
      const others = this.staff.filter((b) => b !== a && b.kind === 'cleaner').map((b) => b.target);
      if (!a.target || !dirty(a.target)) a.target = this.tables.filter((t) => dirty(t) && !others.includes(t)).sort((x, y) => dirty(y) - dirty(x))[0] || null;
      if (a.n && (!a.target || a.n >= this.capOf(a))) { a.state = 'dump'; a.target = null; return; }
      if (a.target && this.walk(a, a.target.x - 1.4, a.target.z - 1.4, dt)) { a.dir = Math.PI / 4; this.cleanSeat(a, a.target); }
    } else if (this.walk(a, -7.4, 1.2, dt)) {
      a.dir = -Math.PI / 2; this.dump(a);
      if (!a.n) a.state = 'clean';
    }
  }

  // ---------- hướng dẫn ----------
  updateTutorial() {
    const p = this.player;
    const done = [
      () => (p.item === 'dough' && p.n >= 3) || this.tut > 0,
      () => p.item === 'raw' || this.ovens.some((o) => o.in.n + o.out.n > 0),
      () => p.item === 'pizza' || this.counter.in.n > 0,
      () => this.served > 0,
      () => this.money > 0,
      () => this.cleaned > 0,
      () => this.unlocked.size > 0,
    ];
    if (this.tut < done.length && done[this.tut]()) { this.tut++; this.emit('tut', {}); }
  }
  hint() {
    const p = this.player; const at = (text, x, z) => ({ text, x, z });
    const { mixer, prep, ovens: [oven], counter } = this;
    const mix = () => at('Đứng cạnh máy nhào để làm bột', mixer.zone.x, mixer.zone.z);
    switch (this.tut) {
      case 0: return mix();
      case 1: return p.item === 'dough' || prep.in.n || prep.out.n ? at('Mang bột qua bàn và phủ topping', prep.zone.x, prep.zone.z) : mix();
      case 2: return at(p.item === 'raw' ? 'Cho bánh vào lò' : 'Chờ bánh chín rồi bưng ra', oven.zone.x, oven.zone.z);
      case 3:
        if (p.item === 'pizza' || counter.in.n) return at('Ra quầy bán bánh cho khách', counter.zone.x, counter.zone.z);
        if (p.item === 'raw' || oven.in.n || oven.out.n) return at('Nướng thêm bánh cho đủ khách', oven.zone.x, oven.zone.z);
        if (p.item === 'dough' || prep.in.n || prep.out.n) return at('Phủ topping thêm bánh', prep.zone.x, prep.zone.z);
        return mix();
      case 4: return at('Nhặt tiền khách trả', this.counterCash.x, this.counterCash.z);
      case 5: {
        if (p.item === 'trash') return at('Bỏ rác vào thùng', -7.4, 1.2);
        const t = this.tables.find((q) => q.seats.some((s) => s.trash));
        if (!t) return { text: 'Bán tiếp, lát nữa khách ăn xong thì dọn bàn' };
        return p.n ? { text: 'Đặt đồ đang bưng xuống rồi dọn bàn' } : at('Dọn bàn cho khách mới ngồi', t.x - 1.4, t.z);
      }
      case 6: {
        const pad = this.openPads()[0];
        const left = pad.cost - (this.paid[pad.id] || 0);
        return this.money >= left ? at('Đứng lên ô này để mở thêm bàn', ...pad.at) : { text: `Kiếm đủ ${left} xu để mở thêm bàn` };
      }
      default: { // hết hướng dẫn: chỉ vào ô rẻ nhất khi đã đủ tiền
        const pad = this.openPads().map((q) => ({ q, left: q.cost - (this.paid[q.id] || 0) })).sort((a, b) => a.left - b.left)[0];
        return pad && this.money >= pad.left ? { x: pad.q.at[0], z: pad.q.at[1] } : null;
      }
    }
  }
}
