// Luật chơi của tiệm pizza — thuần logic, không đụng DOM/Three.js nên chạy được cả trong Node (tools/simtest.mjs).
// Toạ độ: mặt sàn x (phải) – z (về phía người xem), đơn vị ~ 1 mét.
// Bên trái tiệm là nông trại (ruộng lúa mì, cối xay), bên phải là đường, quầy giao hàng và bãi giữ xe.
// Bản lưu cũ (v1) vẫn nạp được: chỉ thêm trường mới, không đổi id ô/nâng cấp đã có.

export const BASE_PRICE = 5;
export const FLOOR = { x0: -10, x1: 12, z0: -9, z1: 8.4, yardZ1: 14 };
const DOOR = { x: 15, inZ: 1.7, outZ: 3.1 };
const QUEUE_MAX = 7;
const HAND_CD = 0.09;         // giây giữa 2 lần chuyền đồ
const STOP_T = 0.25;          // đứng yên bao lâu trong vòng tròn thì bắt đầu làm
const DWELL_T = 0.8;          // hoặc lững thững trong vòng tròn bao lâu (đi ngang qua thì không tính)
const OFFLINE_MAX = 2 * 3600; // vắng mặt tính tối đa 2 giờ
const MOOD0 = 50;             // độ vui lúc khách mới vào (0–100)

// Vùng đi được [x0, x1, z0, z1]; z1 = null → mép sàn trong tiệm (tuỳ đã mở sân chưa)
const WALK = [
  [-9.6, 11.6, -8.6, null], // trong tiệm
  [11.4, 13.2, 1.1, 3.9],   // cửa chính bên phải
  [13, 25.6, -8.6, 13.6],   // đường + bãi giữ xe
  [-10.6, -9.4, -2.1, -0.7], // cửa sau bên trái
  [-25.6, -10.4, -8.6, 8],  // nông trại
];

// Công thức pizza: mỗi 3 cấp "Công thức" lên 1 loại bánh mới (đổi cả hình bánh).
// Từ Pizza xúc xích phải có cối xay bột riêng, từ Pizza hải sản phải có thêm ruộng thứ 2.
export const RECIPES = ['Pizza cà chua', 'Pizza phô mai', 'Pizza xúc xích', 'Pizza hải sản', 'Pizza thập cẩm'];
export const tierOf = (l) => Math.min(RECIPES.length - 1, Math.floor(l / 3));
const RECIPE_NEED = [null, null, 'mill', 'farm2', 'farm2'];

// Chi nhánh: mỗi chi nhánh một khung cảnh, tiền bán được nhân thêm
export const BRANCHES = ['Phố cổ', 'Bãi biển', 'Phố đêm', 'Đồi thông'];
export const branchName = (b) => BRANCHES[b % BRANCHES.length] + (b >= BRANCHES.length ? ' ' + (Math.floor(b / BRANCHES.length) + 1) : '');

// Món phụ: mua máy trong mục Thực đơn, khách ngồi ăn sẽ gọi thêm, phải mang tới tận bàn
export const DISHES = [
  { id: 'drink', lv: 2, name: 'Nước ngọt', cost: 250, price: 3, z: 3.6, t: 3 },
  { id: 'icecream', lv: 3, name: 'Kem', cost: 900, price: 5, z: 5.4, t: 4 },
  { id: 'chicken', lv: 5, name: 'Gà rán', cost: 2200, price: 8, z: 7.2, t: 5 },
];
const DISH = Object.fromEntries(DISHES.map((d) => [d.id, d]));

// Ô mở khoá trên sàn. Chỉ cần mở bàn thứ 2 (hướng dẫn), sau đó mua theo thứ tự nào cũng được.
export const PADS = [
  { id: 'table2', lv: 1, name: 'Bàn ăn', cost: 30, at: [1, 5.5] },
  { id: 'cashier', lv: 1, name: 'Thu ngân', cost: 45, at: [3.8, -1.3] },
  { id: 'mixerAuto', lv: 1, name: 'Máy nhào', cost: 60, at: [-8.6, -2.9] },
  { id: 'chef', lv: 1, name: 'Đầu bếp', cost: 90, at: [-3.9, -2.6] },
  { id: 'table3', lv: 1, name: 'Bàn ăn', cost: 110, at: [6, 5.5] },
  { id: 'cleaner', lv: 1, name: 'Dọn bàn', cost: 150, at: [-5.2, 1.4] },
  { id: 'belt1', lv: 2, name: 'Băng chuyền', cost: 220, at: [-3.9, -5.9] },
  { id: 'runner', lv: 2, name: 'Bưng bánh', cost: 320, at: [6.4, -1.3] },
  { id: 'guard', lv: 3, name: 'Người giữ xe', cost: 350, at: [20.4, -2.6], need: ['parking'] },
  { id: 'farm', lv: 3, name: 'Ruộng lúa mì', cost: 400, at: [-18, -5.5] },
  { id: 'waiter', lv: 2, name: 'Phục vụ bàn', cost: 400, at: [-6.6, 3], need: ['drink'] },
  { id: 'belt2', lv: 3, name: 'Băng chuyền', cost: 480, at: [1.2, -5.9] },
  { id: 'parking', lv: 3, name: 'Bãi giữ xe', cost: 500, at: [22.8, 2.6] },
  { id: 'farmer', lv: 4, name: 'Nông dân', cost: 500, at: [-14.4, -1.4], need: ['mill'] },
  { id: 'mill', lv: 4, name: 'Cối xay bột', cost: 600, at: [-12.2, -6.6], need: ['farm'] },
  { id: 'oven2', lv: 3, name: 'Lò nướng', cost: 700, at: [8, -5.4] },
  { id: 'delivery', lv: 4, name: 'Giao hàng', cost: 900, at: [10.9, -6.3] },
  { id: 'yard', lv: 4, name: 'Mở sân', cost: 1500, at: [-1.5, 7.4], need: ['table3'] },
  { id: 'table4', lv: 4, name: 'Bàn ăn', cost: 1200, at: [-4, 11], need: ['yard'] },
  { id: 'farm2', lv: 5, name: 'Ruộng lúa mì', cost: 1600, at: [-18, 2], need: ['farm'] },
  { id: 'table5', lv: 5, name: 'Bàn ăn', cost: 1800, at: [1, 11], need: ['yard'] },
  { id: 'cleaner2', lv: 4, name: 'Dọn bàn', cost: 2200, at: [-5.2, -0.8], need: ['cleaner'] },
  { id: 'bike2', lv: 5, name: 'Xe giao 2', cost: 2400, at: [10.6, -2.1], need: ['delivery'] },
  { id: 'runner2', lv: 5, name: 'Bưng bánh', cost: 2800, at: [8.4, -0.5], need: ['runner'] },
  { id: 'table6', lv: 6, name: 'Bàn ăn', cost: 3500, at: [6, 11], need: ['yard'] },
  { id: 'manager', lv: 6, name: 'Quản lý', cost: 6000, at: [10, 6.6] },
  { id: 'mixer2', lv: 3, name: 'Máy nhào 2', cost: 650, at: [-6.4, -2.6], need: ['mixerAuto'] },
  { id: 'cashier2', lv: 3, name: 'Quầy bán 2', cost: 600, at: [3.4, -2.4], need: ['cashier'] },
  { id: 'prep2', lv: 4, name: 'Bàn topping 2', cost: 1400, at: [-1.5, -2.6], need: ['chef'] },
  { id: 'busstop', lv: 4, name: 'Trạm xe buýt', cost: 1800, at: [14.2, 7] },
  { id: 'cashier3', lv: 5, name: 'Quầy bán 3', cost: 2000, at: [5, -2.4], need: ['cashier2'] },
];
const PAD = Object.fromEntries(PADS.map((p) => [p.id, p]));
const PAD_CHOICES = 3; // số ô được chọn cùng lúc
export const LANE_X = [1, 3.4, 5]; // chỗ khách đứng mua ở từng quầy bán
export const BUS_STOP = { x: 14.2, z: 7, road: 16.3 }; // trạm xe buýt bên đường
// Cấp tiệm: mở càng nhiều ô/món thì tiệm càng lên cấp; nâng cấp cao phải chờ tiệm đủ cấp
export const SHOP_LV = [0, 3, 7, 11, 16, 22]; // cần mở bao nhiêu ô/món để lên cấp 1…6
export const shopNeed = (max, k) => Math.min(SHOP_LV.length, 1 + Math.floor((k - 1) * SHOP_LV.length / max));

const MIX_T = 1.0;  // giây nhào ra 1 phần bột
const MIX_CAP = 2; // bột mua sẵn chỉ nâng máy nhào tới cấp này
const ovenT = (l) => 1.5 * 0.88 ** l;
const tripT = (l) => 18 * 0.85 ** l;
// Nội thất: mỗi cấp cộng độ vui lúc khách vào. Ngoại thất: mỗi cấp thêm % khách.
export const INSIDE = { paint: 5, lamp: 5, plants: 4, music: 6 };
export const OUTSIDE = { sign: 0.15, flowers: 0.1, lights: 0.1, flyer: 0.15, lot: 0.12 };
const LOT_BASE = 0.25; // có bãi giữ xe: thêm 25% khách

export const TABS = [['kitchen', 'Bếp'], ['menu', 'Món'], ['staff', 'Người'], ['inside', 'Trong'], ['outside', 'Ngoài'], ['branch', 'Chi nhánh']];
const vui = (id) => (l) => (l ? `vui +${l * INSIDE[id]}` : '—');
const dong = (id) => (l) => (l ? `khách +${Math.round(l * OUTSIDE[id] * 100)}%` : '—');
export const UPGRADES = [
  { id: 'mixer', tab: 'kitchen', name: 'Máy nhào', max: 6, base: 80, k: 1.85, show: (l, s) => `${(MIX_T * (s && s.mill ? 0.8 : 1) * 0.85 ** l).toFixed(2)}s/bột` },
  { id: 'prepSpd', tab: 'kitchen', name: 'Bàn topping', max: 6, base: 100, k: 1.85, show: (l) => `+${l * 18}%` },
  { id: 'oven', tab: 'kitchen', name: 'Lò nướng', max: 8, base: 120, k: 1.8, show: (l) => `${ovenT(l).toFixed(1)}s/bánh` },
  { id: 'farmSpd', tab: 'kitchen', name: 'Phân bón', need: 'farm', max: 5, base: 300, k: 1.9, show: (l) => `+${l * 25}%` },
  { id: 'sideAuto', tab: 'kitchen', name: 'Máy tự động', need: 'drink', max: 1, base: 1200, k: 1, show: (l) => (l ? 'tự làm' : 'cần người đứng') },
  { id: 'machine', tab: 'kitchen', name: 'Máy món phụ', need: 'drink', max: 5, base: 250, k: 1.9, show: (l) => `+${l * 25}%` },
  { id: 'price', tab: 'menu', name: 'Công thức pizza', max: 15, base: 90, k: 1.6, show: (l, s) => `${RECIPES[tierOf(l)].replace('Pizza c', 'C').replace('Pizza p', 'P').replace('Pizza x', 'X').replace('Pizza h', 'H').replace('Pizza t', 'T')} ${s.priceAt(l)}` },
  { id: 'side', tab: 'menu', name: 'Món phụ ngon', need: 'drink', max: 6, base: 300, k: 1.9, show: (l) => `giá +${l * 25}%` },
  { id: 'cap', tab: 'staff', name: 'Bưng nhiều', max: 8, base: 60, k: 1.8, show: (l) => `${4 + 2 * l} món` },
  { id: 'speed', tab: 'staff', name: 'Chạy nhanh', max: 6, base: 80, k: 1.9, show: (l) => `+${l * 8}%` },
  { id: 'staff', tab: 'staff', name: 'Đào tạo', max: 8, base: 160, k: 1.8, show: (l) => `${3 + l} món, +${l * 8}%` },
  { id: 'scooter', tab: 'staff', name: 'Xe giao', need: 'delivery', max: 6, base: 400, k: 1.8, show: (l) => `${Math.round(tripT(l))}s/chuyến` },
  { id: 'paint', tab: 'inside', name: 'Sơn tường', max: 3, base: 150, k: 3, show: vui('paint') },
  { id: 'lamp', tab: 'inside', name: 'Đèn treo', max: 3, base: 250, k: 3, show: vui('lamp') },
  { id: 'plants', tab: 'inside', name: 'Cây cảnh', max: 3, base: 120, k: 3, show: vui('plants') },
  { id: 'music', tab: 'inside', name: 'Loa nhạc', max: 3, base: 400, k: 3, show: vui('music') },
  { id: 'sign', tab: 'outside', name: 'Biển hiệu', max: 3, base: 200, k: 3, show: dong('sign') },
  { id: 'flowers', tab: 'outside', name: 'Bồn hoa', max: 3, base: 150, k: 3, show: dong('flowers') },
  { id: 'lights', tab: 'outside', name: 'Đèn đường', max: 3, base: 350, k: 3, show: dong('lights') },
  { id: 'flyer', tab: 'outside', name: 'Tờ rơi', max: 4, base: 300, k: 2.6, show: dong('flyer') },
  { id: 'lot', tab: 'outside', name: 'Bãi đỗ', need: 'parking', max: 3, base: 800, k: 2.5, show: (l) => `${6 + 6 * l} chỗ` },
];
const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

const TABLES = [[-4, 5.5], [1, 5.5], [6, 5.5], [-4, 11], [1, 11], [6, 11]];
const SEATS = [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]];

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const pile = (item, max, x, y, z, cols = 1) => ({ item, max, n: 0, x, y, z, cols });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const NAME_MAX = 24;
export const cleanName = (v) => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export const newSave = () => ({ v: 2, name: '', money: 0, earned: 0, earnedHere: 0, served: 0, cleaned: 0, rate: 0, tut: 0, rating: 60, branch: 0, unlocked: [], paid: {}, up: {}, at: 0 });

export class Sim {
  constructor(save, now = Date.now()) {
    const s = { ...newSave(), ...save };
    this.money = s.money; this.earned = s.earned; this.served = s.served; this.cleaned = s.cleaned;
    this.earnedHere = save && save.earnedHere != null ? s.earnedHere : s.earned; // bản cũ: cả tiệm là chi nhánh đầu
    this.rate = s.rate; this.tut = s.tut; this.rating = s.rating; this.branch = s.branch; this.name = cleanName(s.name);
    this.unlocked = new Set(s.unlocked.filter((id) => PAD[id] || DISH[id]));
    this.paid = { ...s.paid }; this.up = { ...s.up };
    this.time = 0; this.events = []; this.nextId = 1; this.rateAcc = 0; this.rateT = 0;
    this.stat = { made: 0, sold: 0, makeRate: 0, sellRate: 0, lost: 0 };
    this.rush = 0; this.rushT = 150;

    this.mixer = { id: 'mixer', zone: { x: -6.4, z: -4.2, r: 1.35 }, box: [-6.4, -6, 3, 1.9], out: pile('dough', 12, -5.5, 0.75, -6, 2), in: pile('flour', 6, -7.45, 0.95, -6.55), t: 0, use: 0 };
    this.prep = { id: 'prep', zone: { x: -1.5, z: -4.2, r: 1.35 }, box: [-1.5, -6, 2.9, 1.7], in: pile('dough', 10, -2.4, 0.95, -6), out: pile('raw', 10, -0.6, 0.95, -6), t: 0 };
    this.ovens = [];
    this.counter = { id: 'counter', zone: { x: 1, z: -1, r: 1.25 }, box: [1, 0.3, 3.2, 1], in: pile('pizza', 20, 0.2, 1.05, 0.3, 2), serveT: 0 };
    this.bin = { id: 'bin', zone: { x: -8.4, z: 1.2, r: 1.7 }, box: [-8.6, 1.2, 1, 1] };
    this.tables = []; this.sides = []; this.fields = [];
    this.mill = null; this.deliv = null; this.lot = null; this.bus = null;
    this.belts = { belt1: [], belt2: [] };
    this.counterCash = { id: 'cash', x: -1.6, z: 1.3, n: 0 };
    this.customers = []; this.queue = []; this.staff = []; this.spawnT = 0.5;
    this.player = this.agent('player', -3.6, 0.8);
    this.player.still = 0;
    this.dwell = new Map(); this.here = new Set(); // chỗ người chơi đang đứng làm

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
    this.money += v; this.earned += v; this.earnedHere += v;
    return v;
  }

  // ---------- chỉ số ----------
  lv(id) { return this.up[id] || 0; }
  has(id) { return this.unlocked.has(id); }
  get mult() { return 1 + 0.6 * this.branch; }
  priceAt(l) { return Math.round((BASE_PRICE + 2 * l) * this.mult); }
  get price() { return this.priceAt(this.lv('price')); }
  get tier() { return tierOf(this.lv('price')); }
  sidePrice(id) { return Math.round(DISH[id].price * (1 + 0.25 * this.lv('side')) * this.mult); }
  get stars() { return 1 + this.rating * 0.04; }
  get moodBase() { return MOOD0 + Object.entries(INSIDE).reduce((s, [id, v]) => s + this.lv(id) * v, 0); }
  get attract() { // hệ số lượng khách
    let out = Object.entries(OUTSIDE).reduce((s, [id, v]) => s + this.lv(id) * v, 0);
    if (this.lot) out += LOT_BASE;
    return (0.5 + 0.15 * this.stars) * (1 + out) * (this.rush > 0 ? 2.2 : 1);
  }
  get automated() {
    return ['mixerAuto', 'belt1', 'chef', 'belt2', 'runner', 'cashier', 'cleaner'].every((i) => this.has(i)) && (!this.has('mill') || this.has('farmer'));
  }
  upCost(id) { const u = UP[id]; const l = this.lv(id); return l >= u.max ? null : Math.round(u.base * u.k ** l / 5) * 5; }
  // Bột mua sẵn: máy nhào chỉ nhanh tới cấp 2. Có cối xay (bột tự xay) mới nâng tiếp được và nhanh thêm 20%.
  get mixT() { return this.mill ? MIX_T * 0.8 * 0.85 ** this.lv('mixer') : MIX_T * 0.85 ** Math.min(MIX_CAP, this.lv('mixer')); }
  get shopLv() { let l = 1; while (l < SHOP_LV.length && this.unlocked.size >= SHOP_LV[l]) l++; return l; }
  get shopNext() { return this.shopLv < SHOP_LV.length ? SHOP_LV[this.shopLv] - this.unlocked.size : 0; } // còn mấy ô nữa lên cấp
  // Còn thiếu gì mới mua được nâng cấp này (null = mua được; 'shop:3' = cần tiệm cấp 3)
  upLocked(id) {
    const u = UP[id]; const k = this.lv(id) + 1;
    const n = id === 'price' ? RECIPE_NEED[tierOf(k)] : id === 'mixer' && k > MIX_CAP ? 'mill' : u.need;
    if (n && !this.has(n)) return n;
    const lvNeed = id === 'sideAuto' ? 3 : shopNeed(u.max, k);
    return k <= u.max && this.shopLv < lvNeed ? 'shop:' + lvNeed : null;
  }
  dishLocked(id) { return !this.has('table2') ? 'table2' : DISH[id].lv > this.shopLv ? 'shop:' + DISH[id].lv : null; }
  capOf(a) { return a.kind === 'player' ? 4 + 2 * this.lv('cap') : 3 + this.lv('staff'); }
  speedOf(a) {
    if (a.kind === 'player') return 4.8 * (1 + 0.08 * this.lv('speed'));
    return a.kind === 'customer' ? 3.2 : 3.4 * (1 + 0.08 * this.lv('staff'));
  }
  padReady(p) { return !this.has(p.id) && (p.id === 'table2' || this.has('table2')) && (p.need || []).every((n) => this.has(n)); }
  // Mỗi đợt chỉ cho chọn tối đa PAD_CHOICES ô: ô đang trả dở trước, rồi tới ô rẻ hơn
  openPads() {
    const l = this.shopLv;
    return PADS.filter((p) => p.lv <= l && this.padReady(p))
      .sort((a, b) => !!this.paid[b.id] - !!this.paid[a.id] || a.cost - b.cost).slice(0, PAD_CHOICES);
  }
  // Ô của cấp tiệm kế tiếp: hiện mờ trên sàn (chỉ khi còn chỗ trong 3 ô) để biết sắp mở được gì
  nextPads() {
    const left = PAD_CHOICES - this.openPads().length; const l = this.shopLv + 1;
    return left > 0 ? PADS.filter((p) => p.lv === l && this.padReady(p)).sort((a, b) => a.cost - b.cost).slice(0, left) : [];
  }
  nextUnlocks() { const l = this.shopLv + 1; return [...PADS.filter((p) => p.lv === l && !this.has(p.id)), ...DISHES.filter((d) => d.lv === l && !this.has(d.id))]; }
  get cashPiles() { return [this.counterCash, ...this.tables.map((t) => t.cash), ...(this.deliv ? [this.deliv.cash] : []), ...(this.lot ? [this.lot.cash] : [])]; }
  get title() { return this.name || 'YuhPizza'; }
  get branchGoal() { return 25000 * 2 ** this.branch; }
  walkable(x, z) {
    const z1 = (this.has('yard') ? FLOOR.yardZ1 : FLOOR.z1) - 0.3;
    return WALK.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= (d ?? z1));
  }

  toSave(now = Date.now()) {
    const loose = this.cashPiles.reduce((s, c) => s + c.n, 0); // tiền chưa nhặt vẫn là của mình
    return {
      v: 2, name: this.name, money: this.money + loose, earned: this.earned, earnedHere: this.earnedHere, served: this.served, cleaned: this.cleaned,
      rate: Math.round(this.rate * 100) / 100, tut: this.tut, rating: Math.round(this.rating * 10) / 10, branch: this.branch,
      unlocked: [...this.unlocked], paid: { ...this.paid }, up: { ...this.up }, at: now,
    };
  }
  // Bản lưu cho chi nhánh mới: giữ tổng tiền đã kiếm và số chi nhánh, còn lại làm lại từ đầu
  branchSave() {
    return { ...newSave(), name: this.name, money: 100, earned: this.earned, served: this.served, cleaned: this.cleaned, tut: 7, branch: this.branch + 1 };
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
  addField(id, z) { // ruộng ở x -20.5…-15.5, xe chở lúa đứng cạnh phía cối xay
    this.fields.push({ id, x: -18, z, zone: { x: -14.4, z: z + 1.6, r: 1.2 }, box: [-14.4, z, 1.1, 1.5], out: pile('wheat', 10, -14.4, 0.62, z), t: 0 });
  }
  fitLot() {
    const n = 6 + 6 * this.lv('lot');
    while (this.lot.slots.length < n) { const i = this.lot.slots.length; this.lot.slots.push({ i, x: 20 + (i % 6) * 1.1, z: 1.4 + Math.floor(i / 6) * 2.4, who: null }); }
  }
  build(id) {
    if (id.startsWith('table')) this.addTable(+id.slice(5) - 1);
    else if (id === 'oven2') this.addOven(8);
    else if (DISH[id]) {
      const d = DISH[id];
      this.sides.push({ id, dish: d, zone: { x: -7.9, z: d.z, r: 1.1 }, box: [-9.3, d.z, 1.2, 1.4], out: pile(id, 6, -8.75, 1.02, d.z), t: 0 });
    } else if (id === 'delivery') {
      this.deliv = { id: 'deliv', zone: { x: 10.9, z: -4.5, r: 1.2 }, box: [10.9, -6.3, 1.3, 1.9], in: pile('pizza', 14, 10.9, 1.0, -6.1),
        orders: [], orderT: 4, bikes: [], cash: { id: 'cashD', x: 9.4, z: -3.1, n: 0 } };
      this.deliv.bikes.push({ i: 0, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
      if (this.has('bike2')) this.deliv.bikes.push({ i: 1, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
    } else if (id === 'bike2') { if (this.deliv && this.deliv.bikes.length < 2) this.deliv.bikes.push({ i: 1, state: 'park', t: 0, T: 1, n: 0, pay: 0 }); }
    else if (id === 'farm') this.addField('farm', -5.5);
    else if (id === 'farm2') this.addField('farm2', 2);
    else if (id === 'mill') this.mill = { id: 'mill', zone: { x: -12.2, z: -4.4, r: 1.2 }, box: [-12.2, -6.6, 2, 2], in: pile('wheat', 10, -12.2, 0.25, -5.25), t: 0 };
    else if (id === 'parking') { this.lot = { slots: [], cash: { id: 'cashP', x: 19.2, z: -1.2, n: 0 } }; this.fitLot(); }
    else if (id === 'cashier') this.staff.push(Object.assign(this.agent('cashier', 3.8, -1.3), { home: [1, -0.9], lane: 0 }));
    else if (id === 'cashier2' || id === 'cashier3') { const k = id === 'cashier2' ? 1 : 2; this.staff.push(Object.assign(this.agent('cashier', PAD[id].at[0], PAD[id].at[1]), { home: [LANE_X[k], -0.9], lane: k })); }
    else if (id === 'prep2') this.staff.push(Object.assign(this.agent('chef', PAD[id].at[0], PAD[id].at[1] + 1.4), { home: [-1.5, -1.2], second: true }));
    else if (id === 'busstop') this.bus = { state: 'away', t: 12, z: -40, n: 0 };
    else if (id === 'chef') this.staff.push(Object.assign(this.agent('chef', -3.9, -2.6), { home: [-1.5, -4.6] }));
    else if (id === 'guard') this.staff.push(Object.assign(this.agent('guard', 20.4, -2.6), { home: [20.4, -2.4] }));
    else if (id.startsWith('runner')) this.staff.push(this.agent('runner', PAD[id].at[0], PAD[id].at[1]));
    else if (id.startsWith('cleaner')) this.staff.push(this.agent('cleaner', PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'waiter' || id === 'farmer') this.staff.push(this.agent(id, PAD[id].at[0], PAD[id].at[1]));
  }
  unlock(id) {
    this.unlocked.add(id); delete this.paid[id];
    this.build(id); this.rebuildGrid();
    this.emit('unlock', { id });
  }
  buyUpgrade(id) {
    const c = this.upCost(id);
    if (c == null || this.money < c || this.upLocked(id)) return false;
    this.money -= c; this.up[id] = this.lv(id) + 1;
    if (id === 'lot' && this.lot) this.fitLot();
    this.emit('upgrade', { id });
    return true;
  }
  buyDish(id) {
    const d = DISH[id];
    if (!d || this.has(id) || this.money < d.cost || this.dishLocked(id)) return false;
    this.money -= d.cost; this.unlock(id);
    return true;
  }

  boxes() {
    const b = [this.mixer.box, this.prep.box, this.counter.box, this.bin.box, ...this.ovens.map((o) => o.box), ...this.tables.map((t) => t.box),
      ...this.sides.map((s) => s.box), ...this.fields.map((f) => f.box)];
    if (this.deliv) b.push(this.deliv.box);
    if (this.mill) b.push(this.mill.box);
    if (this.has('parking')) b.push([20.4, -3.9, 1.6, 1.2]); // chòi giữ xe
    if (this.has('belt1')) b.push([-3.9, -6.2, 2.2, 1]);
    if (this.has('mixer2')) b.push([-6.4, -2.6, 2.9, 1.8]);
    if (this.has('prep2')) b.push([-1.5, -2.6, 2.9, 1.7]);
    if (this.has('cashier2')) b.push([4.2, 0.3, 3.2, 1]); // quầy nối dài
    if (this.has('busstop')) b.push([BUS_STOP.x + 0.4, BUS_STOP.z, 0.9, 2.4]); // mái chờ xe buýt
    b.push([1, -7.7, 22, 1.6]); // dải sau bếp (băng chuyền 2 chạy ở đây)
    return b;
  }

  // ---------- tìm đường: A* trên lưới 0.5m ----------
  rebuildGrid() {
    const g = this.grid = { x0: -26, z0: -9, w: 104, h: 46 };
    g.block = new Uint8Array(g.w * g.h);
    this.solid = this.boxes();
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const x = g.x0 + i * 0.5; const z = g.z0 + j * 0.5;
      let no = !this.walkable(x, z);
      if (!no) for (const [bx, bz, w, d] of this.solid) if (Math.abs(x - bx) < w / 2 + 0.3 && Math.abs(z - bz) < d / 2 + 0.3) { no = true; break; }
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
    const N = g.w * g.h;
    const cost = this._cost ||= new Float32Array(N); const from = this._from ||= new Int32Array(N);
    cost.fill(1e9); from.fill(-1);
    const ex = e % g.w; const ez = (e / g.w) | 0;
    const h = (k) => Math.hypot((k % g.w) - ex, ((k / g.w) | 0) - ez);
    // hàng đợi ưu tiên (binary heap)
    const hf = [h(s)]; const hk = [s]; cost[s] = 0;
    const push = (f, k) => {
      let i = hf.length; hf.push(f); hk.push(k);
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hk[i] = hk[p]; i = p; }
      hf[i] = f; hk[i] = k;
    };
    const pop = () => {
      const k = hk[0]; const lf = hf.pop(); const lk = hk.pop();
      if (hf.length) {
        let i = 0; const n = hf.length;
        for (;;) {
          let c = 2 * i + 1; if (c >= n) break;
          if (c + 1 < n && hf[c + 1] < hf[c]) c++;
          if (hf[c] >= lf) break;
          hf[i] = hf[c]; hk[i] = hk[c]; i = c;
        }
        hf[i] = lf; hk[i] = lk;
      }
      return k;
    };
    while (hf.length) {
      const k = pop();
      if (k === e) break;
      const ci = k % g.w; const cj = (k / g.w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di; const j = cj + dj;
        if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
        const q = j * g.w + i;
        if (g.block[q] || (di && dj && (g.block[cj * g.w + i] || g.block[j * g.w + ci]))) continue;
        const c = cost[k] + (di && dj ? 1.414 : 1);
        if (c < cost[q] - 1e-4) { cost[q] = c; from[q] = k; push(c + h(q), q); }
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
  // Mang món phụ tới đúng khách đang chờ món đó ở bàn t
  serveSide(a, t) {
    if (a.cd > 0 || !a.n || !DISH[a.item]) return false;
    const s = t.seats.find((q) => q.who && q.who.state === 'eat' && q.who.side === a.item && !q.who.sideOk);
    if (!s) return false;
    const c = s.who; a.n--; a.cd = HAND_CD * 2;
    this.emit('move', { item: a.item, from: a, to: { x: t.x + s.dx * 0.55, y: 0.88, z: t.z + s.dz * 0.55 }, who: a });
    if (!a.n) a.item = null;
    c.sideOk = true; c.mood = clamp(c.mood + 12, 0, 100); c.t += 2;
    const v = this.sidePrice(c.side);
    t.cash.n += v; this.income(v);
    this.emit('sale', { at: t.cash, v, mood: c.mood });
    return true;
  }
  sideOrders(item) {
    let n = 0;
    for (const t of this.tables) for (const s of t.seats) if (s.who && s.who.state === 'eat' && s.who.side === item && !s.who.sideOk) n++;
    return n;
  }
  dump(a) {
    if (a.cd > 0 || !a.n) return false;
    if (a.item === 'trash') this.cleaned++;
    this.emit('move', { item: a.item, from: a, to: { x: this.bin.box[0], y: 1, z: this.bin.box[1] }, who: a });
    a.n--; a.cd = HAND_CD; if (!a.n) a.item = null;
    return true;
  }
  inZone(a, st) { return dist(a.x, a.z, st.zone.x, st.zone.z) < st.zone.r; }
  get stations() { return [this.mixer, this.prep, ...this.ovens, this.counter, ...this.sides, ...this.fields, ...(this.mill ? [this.mill] : []), ...(this.deliv ? [this.deliv] : [])]; }

  // ---------- vòng lặp ----------
  update(dt, input = { x: 0, z: 0 }) {
    this.time += dt;
    this.updatePlayer(dt, input);
    this.updateStations(dt);
    this.updateCounter(dt);
    this.updateDelivery(dt);
    for (const a of this.staff) { a.cd -= dt; this.updateStaff(a, dt); }
    for (const c of this.customers) this.updateCustomer(c, dt);
    this.customers = this.customers.filter((c) => !c.gone);
    this.updateTutorial();
    // Giờ cao điểm: khách đông gấp đôi trong ít phút
    if (this.tut >= 7) {
      if (this.rush > 0) { this.rush -= dt; if (this.rush <= 0) this.emit('rushEnd', {}); }
      else if ((this.rushT -= dt) <= 0) { this.rush = 35; this.rushT = 140 + Math.random() * 80; this.emit('rush', {}); }
    }
    if ((this.rateT += dt) >= 10) {
      const k = 60 / this.rateT; const st = this.stat;
      st.makeRate = st.makeRate * 0.6 + st.made * k * 0.4; st.sellRate = st.sellRate * 0.6 + st.sold * k * 0.4; st.made = 0; st.sold = 0;
      this.rate = this.rate * 0.7 + this.rateAcc / this.rateT * 0.3; this.rateAcc = 0; this.rateT = 0;
    }
  }

  updatePlayer(dt, input) {
    const p = this.player; p.cd -= dt;
    const m = Math.hypot(input.x, input.z);
    p.moving = m > 0.12;
    const ox0 = p.x; const oz0 = p.z;
    if (p.moving) {
      const k = Math.min(1, m) / m * this.speedOf(p) * dt;
      const nx = p.x + input.x * k; const nz = p.z + input.z * k;
      if (this.walkable(nx, p.z)) p.x = nx;
      if (this.walkable(p.x, nz)) p.z = nz;
      p.dir = Math.atan2(input.x, input.z); p.still = 0;
    } else p.still += dt;
    // Va chạm: đẩy ra khỏi đồ vật
    for (const [bx, bz, w, d] of this.solid) {
      const ox = w / 2 + 0.32 - Math.abs(p.x - bx); const oz = d / 2 + 0.32 - Math.abs(p.z - bz);
      if (ox > 0 && oz > 0) { if (ox < oz) p.x += p.x < bx ? -ox : ox; else p.z += p.z < bz ? -oz : oz; }
    }
    if (!this.walkable(p.x, p.z)) { p.x = ox0; p.z = oz0; }

    // Phải dừng lại trong vòng tròn mới làm việc, đi ngang qua thì thôi
    this.here.clear();
    for (const st of [...this.stations, ...this.tables, this.bin]) {
      if (!this.inZone(p, st)) { this.dwell.delete(st); continue; }
      const d = (this.dwell.get(st) || 0) + dt; this.dwell.set(st, d);
      if (p.still >= STOP_T || d >= DWELL_T) this.here.add(st);
    }
    for (const st of this.stations) {
      if (!this.here.has(st)) continue;
      if (!(st.in && this.give(p, st.in)) && st.out) this.take(p, st.out);
    }
    for (const t of this.tables) if (this.here.has(t)) { if (!this.serveSide(p, t)) this.cleanSeat(p, t); }
    // Thùng rác nhận mọi thứ, nhưng đồ còn dùng được thì phải đứng yên một lúc mới bỏ
    if (this.here.has(this.bin) && (p.item === 'trash' || p.still > 1)) this.dump(p);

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
    const p = this.player; const { mixer, prep, mill } = this;
    // Ruộng lúa mì tự lớn, gặt sẵn lên xe
    for (const f of this.fields) {
      f.on = f.out.n < f.out.max;
      if (f.on && (f.t += dt * (1 + 0.25 * this.lv('farmSpd'))) >= 1.3) { f.t = 0; f.out.n++; }
    }
    // Cối xay: lúa → bột, chạy theo ống vào máy nhào
    if (mill) {
      mill.on = mill.in.n > 0 && mixer.in.n < mixer.in.max;
      if (mill.on && (mill.t += dt) >= 0.9) { mill.t = 0; mill.in.n--; mixer.in.n++; this.emit('made', { item: 'flour', at: mixer.in }); }
    }
    // Nhào bột (có cối xay thì cần bột xay: 1 bao ra 3 phần bột)
    const flourOk = !mill || mixer.use > 0 || mixer.in.n > 0;
    const mix = (this.here.has(mixer) ? 1 : 0) + (this.has('mixerAuto') ? 1 : 0) + (this.has('mixer2') ? 1 : 0);
    mixer.on = mix > 0 && mixer.out.n < mixer.out.max && flourOk;
    mixer.starved = mix > 0 && !flourOk;
    if (mixer.on && (mixer.t += dt * mix) >= this.mixT) {
      mixer.t = 0; mixer.out.n++;
      if (mill) { if (mixer.use <= 0) { mixer.in.n--; mixer.use = 3; } mixer.use--; }
      this.emit('made', { item: 'dough', at: mixer.out });
    }
    // Phủ topping
    const chefs = this.staff.filter((a) => a.kind === 'chef' && a.ready).length; // bàn topping 2 có đầu bếp riêng
    const cook = (this.here.has(prep) ? 1 : 0) + chefs * (1 + 0.08 * this.lv('staff'));
    prep.on = cook > 0 && prep.in.n > 0 && prep.out.n < prep.out.max;
    if (prep.on && (prep.t += dt * cook * (1 + 0.18 * this.lv('prepSpd'))) >= 0.7) { prep.t = 0; prep.in.n--; prep.out.n++; this.emit('made', { item: 'raw', at: prep.out }); }
    // Nướng
    for (const o of this.ovens) {
      o.on = o.in.n > 0 && o.out.n < o.out.max;
      if (o.on && (o.t += dt) >= ovenT(this.lv('oven'))) { o.t = 0; o.in.n--; o.out.n++; this.stat.made++; this.emit('made', { item: 'pizza', at: o.out }); }
    }
    // Máy món phụ: phải có người đứng ở máy (người chơi hoặc phục vụ bàn) mới làm
    for (const s of this.sides) {
      s.manned = this.lv('sideAuto') > 0 || this.here.has(s) || this.staff.some((a) => a.kind === 'waiter' && a.at === s);
      // Chỉ làm khi còn khách gọi mà chưa có món (trừ phần đã làm sẵn và đang cầm trên tay)
      const held = [this.player, ...this.staff].reduce((n, a) => n + (a.item === s.id ? a.n : 0), 0);
      s.want = this.sideOrders(s.id) - s.out.n - held;
      s.on = s.manned && s.want > 0 && s.out.n < s.out.max;
      if (s.on && (s.t += dt * (1 + 0.25 * this.lv('machine'))) >= s.dish.t) { s.t = 0; s.out.n++; }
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
    // Khách vào xếp hàng: nhiều hay ít tuỳ ngoại thất, số sao và giờ cao điểm
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.queue.length < QUEUE_MAX) {
      this.spawnT = (2.4 + Math.random() * 1.6) / this.attract;
      // Có bãi giữ xe thì một nửa khách đi xe máy tới; bãi đầy thì khách đó đi quán khác
      let slot = null;
      if (this.lot && Math.random() < 0.5) {
        const free = this.lot.slots.filter((q) => !q.who);
        if (!free.length) { this.stat.lost++; return; }
        slot = free[Math.floor(Math.random() * free.length)];
      }
      const c = this.addCustomer(slot ? slot.x : DOOR.x, slot ? slot.z - 0.9 : DOOR.inZ);
      if (slot) {
        slot.who = c; c.slot = slot;
        if (this.has('guard')) { const fee = Math.round(2 * this.mult); this.lot.cash.n += fee; this.income(fee); this.emit('sale', { at: this.lot.cash, v: fee, mood: 70 }); }
      }
    }
    this.updateBus(dt);
    // Khách chờ lâu thì bực, hết kiên nhẫn thì bỏ về
    const slow = this.tut < 7 ? 0.5 : 1;
    for (const c of this.queue) {
      c.wait += dt;
      if (c.wait > 8 && !c.got) c.mood -= dt * 1.5 * slow * (c.vip ? 1.8 : 1);
      if (c.noSeat) c.mood -= dt * 3 * slow;
      c.mood = Math.max(0, c.mood);
      if (c.mood <= 0 && !c.got) {
        c.state = 'leave'; c.angry = true; c.ready = false; this.stat.lost++;
        this.queue.splice(this.queue.indexOf(c), 1); this.rateMood(c);
        this.emit('angry', { who: c });
        break;
      }
    }
    // Phục vụ khách đứng đầu ở từng quầy bán (mỗi quầy một người bán)
    const ct = this.counter; const lanes = this.lanes;
    if (!Array.isArray(ct.serveT)) ct.serveT = [0, 0, 0];
    ct.manned = false; const done = [];
    for (let k = 0; k < lanes; k++) {
      const head = this.queue[k];
      const manned = (k === 0 && this.here.has(ct)) || this.staff.some((a) => a.kind === 'cashier' && a.lane === k && a.ready);
      if (k === 0) ct.manned = manned;
      ct.serveT[k] -= dt;
      if (!head || !head.ready) continue;
      if (head.got < head.want) {
        if (manned && ct.in.n > 0 && ct.serveT[k] <= 0) {
          ct.in.n--; head.got++; head.n++; head.item = 'pizza'; ct.serveT[k] = 0.28 * 0.93 ** this.lv('staff');
          this.emit('move', { item: 'pizza', from: ct.in, to: head, who: head });
          if (head.got === head.want) {
            if (head.wait < 10) head.mood = clamp(head.mood + 8, 0, 100); // được bán nhanh → vui
            const v = head.want * this.price;
            this.counterCash.n += v; this.income(v); this.served++; this.stat.sold += head.want;
            this.emit('sale', { at: this.counterCash, v, mood: head.mood });
          }
        }
        continue;
      }
      // Đã trả tiền: tìm chỗ ngồi; hết bàn lâu quá thì khách mang về
      let seat = null; let table = null;
      if (!head.togo) for (const t of this.tables) { const s = t.seats.find((q) => !q.who && !q.trash); if (s) { seat = s; table = t; break; } }
      if (seat) { seat.who = head; head.seat = seat; head.table = table; head.state = 'toSeat'; }
      else if (head.togo || head.wait > 14) { head.state = 'leave'; this.rateMood(head); }
      else { head.noSeat = true; continue; }
      head.noSeat = false; head.ready = false; done.push(head);
    }
    for (const c of done) this.queue.splice(this.queue.indexOf(c), 1);
  }
  addCustomer(x, z) {
    const c = this.agent('customer', x, z);
    c.vip = this.tut >= 7 && Math.random() < 0.06;
    c.want = 1 + Math.floor(Math.random() * Math.min(4, 1 + this.tables.length / 2 + 0.5)) + (c.vip ? 2 : 0);
    c.got = 0; c.state = 'queue'; c.togo = Math.random() < 0.2; c.wait = 0; c.mood = clamp(this.moodBase - (c.vip ? 10 : 0), 0, 100);
    this.customers.push(c); this.queue.push(c);
    if (c.vip) this.emit('vip', { who: c });
    return c;
  }
  get lanes() { return 1 + (this.has('cashier2') ? 1 : 0) + (this.has('cashier3') ? 1 : 0); }
  // Xe buýt: chạy dọc đường, dừng ở trạm thả một nhóm khách rồi đi tiếp
  updateBus(dt) {
    const b = this.bus; if (!b) return;
    const SPEED = 9;
    if (b.state === 'away') { if ((b.t -= dt) <= 0) { b.state = 'come'; b.z = -40; } }
    else if (b.state === 'come') { b.z = Math.min(BUS_STOP.z, b.z + SPEED * dt * Math.min(1, (BUS_STOP.z - b.z) / 6 + 0.25)); if (b.z >= BUS_STOP.z - 0.01) { b.state = 'stop'; b.t = 3; b.drop = 3 + Math.floor(Math.random() * 3) + Math.floor(this.attract); b.dropT = 0.3; this.emit('bus', {}); } }
    else if (b.state === 'stop') {
      if (b.drop > 0 && (b.dropT -= dt) <= 0) {
        b.dropT = 0.35; b.drop--;
        if (this.queue.length < QUEUE_MAX + 6) this.addCustomer(BUS_STOP.x + 0.6, BUS_STOP.z + (Math.random() - 0.5) * 1.6);
        else this.stat.lost++;
      }
      if (!b.drop && (b.t -= dt) <= 0) b.state = 'go';
    } else if (b.state === 'go') { b.z += SPEED * dt * Math.min(1, (b.z - BUS_STOP.z) / 6 + 0.25); if (b.z > 45) { b.state = 'away'; b.t = 40 + Math.random() * 25; } }
  }
  income(v) { this.earned += v; this.earnedHere += v; this.rateAcc += v; }
  // Mỗi khách ra về để lại đánh giá; khách VIP nặng ký hơn
  rateMood(c) { if (this.tut >= 7) this.rating += (c.mood - this.rating) * (c.vip ? 0.12 : 0.04); }

  updateDelivery(dt) {
    const d = this.deliv; if (!d) return;
    if ((d.orderT -= dt) <= 0 && d.orders.length < 3) {
      d.orders.push({ n: 2 + Math.floor(Math.random() * 4), age: 0 });
      d.orderT = (12 + Math.random() * 10) / Math.sqrt(this.attract);
    }
    for (const o of d.orders) o.age += dt;
    if (d.orders.length && d.orders[0].age > 120) { d.orders.shift(); this.rating = Math.max(0, this.rating - 1); this.emit('orderLost', {}); }
    const o = d.orders[0]; const bike = d.bikes.find((b) => b.state === 'park');
    if (o && bike && d.in.n >= o.n) {
      d.in.n -= o.n; d.orders.shift();
      Object.assign(bike, { state: 'out', t: 0, T: tripT(this.lv('scooter')), n: o.n, pay: Math.round(o.n * this.price * 1.5 * (o.age < 40 ? 1.2 : 1)) });
      for (let i = 0; i < o.n; i++) this.emit('move', { item: 'pizza', from: { x: d.in.x, y: 1.1, z: d.in.z }, to: { x: 13.6, y: 0.9, z: -6.3 + bike.i * 1.7 } });
      this.emit('bike', { bike });
    }
    for (const b of d.bikes) {
      if (b.state !== 'out' || (b.t += dt) < b.T) continue;
      b.state = 'park'; d.cash.n += b.pay; this.income(b.pay); this.served++; this.stat.sold += b.n;
      this.emit('sale', { at: d.cash, v: b.pay, mood: 80 });
    }
  }

  updateCustomer(c, dt) {
    if (c.state === 'queue') {
      const i = this.queue.indexOf(c); const n = this.lanes;
      const x = i < n ? LANE_X[i] : LANE_X[n - 1] + (i - n + 1) * 1.15;
      const ok = this.walk(c, x, DOOR.inZ, dt);
      if (ok) c.dir = i < n ? Math.PI : -Math.PI / 2;
      c.ready = ok && i < n;
    } else if (c.state === 'toSeat') {
      if (this.walk(c, c.seat.x, c.seat.z, dt)) {
        c.state = 'eat'; c.moving = false; c.dir = Math.atan2(-c.seat.dx, -c.seat.dz);
        c.seat.food = c.n; c.ate = c.n; c.n = 0; c.item = null; c.t = 4 + c.ate * 1.4;
        c.mood = clamp(c.mood - 10 * c.table.seats.filter((s) => s.trash).length, 0, 100); // bàn bẩn → bực
        const menu = this.sides.map((s) => s.id);
        if (menu.length && Math.random() < 0.3 + 0.12 * menu.length) { c.side = menu[Math.floor(Math.random() * menu.length)]; c.sideT = 18; c.sideOk = false; }
      }
    } else if (c.state === 'eat') {
      if (c.side && !c.sideOk && (c.sideT -= dt) <= 0) { c.side = null; c.mood = clamp(c.mood - 20, 0, 100); }
      if ((c.t -= dt) <= 0 && !(c.side && !c.sideOk)) {
        // Tiền boa theo độ vui: vui thì boa nhiều trên mỗi bánh
        const tip = Math.ceil(c.ate * this.price * (0.05 + 0.55 * c.mood / 100) * (c.vip ? 3 : 1));
        c.table.cash.n += tip; this.income(tip);
        this.emit('tip', { at: c.table.cash, v: tip, mood: c.mood, who: c });
        this.rateMood(c);
        c.seat.food = 0; c.seat.trash = 1; c.seat.who = null; c.state = 'leave';
      }
    } else {
      // Ra về: đi xe thì quay lại bãi lấy xe
      const [x, z] = c.slot ? [c.slot.x, c.slot.z - 0.9] : [DOOR.x, DOOR.outZ];
      if (this.walk(c, x, z, dt)) { c.gone = true; if (c.slot) c.slot.who = null; }
    }
  }

  updateStaff(a, dt) {
    a.moving = false;
    if (a.kind === 'cashier' || a.kind === 'chef' || a.kind === 'guard') {
      a.ready = this.walk(a, a.home[0], a.home[1], dt);
      if (a.ready) a.dir = a.kind === 'chef' ? Math.PI : 0;
      a.busy = a.ready && (a.kind === 'chef' ? this.prep.on : a.kind === 'cashier' && this.counter.in.n > 0);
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
          if (a.n >= this.capOf(a) || (a.n && a.target.out.n === 0)) {
            a.state = 'deliver'; a.target = null;
            // Quầy còn nhiều bánh mà có đơn giao → mang ra quầy giao hàng
            const d = this.deliv; const need = d ? d.orders.reduce((s, o) => s + o.n, 0) - d.in.n : 0;
            const busy = this.staff.some((b) => b !== a && b.dest === 'deliv');
            a.dest = need > 0 && !busy && (this.counter.in.n >= 6 || this.queue.length < 2) ? 'deliv' : 'counter';
          }
        }
      } else if (a.dest === 'deliv' && this.deliv) {
        if (this.walk(a, 10.9, -4.6, dt)) {
          a.dir = Math.PI; this.give(a, this.deliv.in);
          if (a.n && this.deliv.in.n >= this.deliv.in.max) a.dest = 'counter';
          if (!a.n) { a.state = 'fetch'; a.dest = null; }
        }
      } else if (this.walk(a, a.id % 2 ? -0.1 : 2.1, -1, dt)) {
        a.dir = 0; this.give(a, this.counter.in);
        if (!a.n) { a.state = 'fetch'; a.dest = null; }
      }
      return;
    }
    if (a.kind === 'waiter') {
      if (a.state !== 'serve') {
        // Lấy món phụ mà khách đã chờ lâu nhất
        let best = null;
        for (const t of this.tables) for (const s of t.seats) { const c = s.who; if (c && c.state === 'eat' && c.side && !c.sideOk && (!best || c.sideT < best.sideT)) best = c; }
        const m = best && this.sides.find((q) => q.id === best.side);
        if (a.n && (!m || a.item !== m.id)) { a.state = 'serve'; return; }
        a.at = null;
        if (!m) { // rảnh: về chỗ đứng chờ khách gọi món
          const idle = this.sides.find((q) => q.want > 0);
          if (!idle) { if (this.walk(a, -6.6, 3, dt)) a.dir = Math.PI / 2; return; }
          if (this.walk(a, -7.6, idle.dish.z, dt)) { a.dir = -Math.PI / 2; a.at = idle; a.busy = idle.on; }
          return;
        }
        if (this.walk(a, -7.6, m.dish.z, dt)) {
          a.at = m; a.busy = m.on;
          a.dir = -Math.PI / 2; this.take(a, m.out);
          if (a.n >= Math.min(this.capOf(a), this.sideOrders(m.id))) a.state = 'serve';
        }
        return;
      }
      a.at = null; a.busy = false;
      if (!a.n) { a.state = 'fetch'; return; }
      const t = this.tables.find((q) => q.seats.some((s) => s.who && s.who.state === 'eat' && s.who.side === a.item && !s.who.sideOk));
      if (!t) { if ((a.idle = (a.idle || 0) + dt) > 4 && this.walk(a, -7.4, 1.2, dt)) this.dump(a); return; }
      a.idle = 0;
      if (this.walk(a, t.x - 1.4, t.z - 1.4, dt)) { a.dir = Math.PI / 4; this.serveSide(a, t); }
      return;
    }
    if (a.kind === 'farmer') {
      const mill = this.mill;
      if (a.state !== 'mill') {
        const f = [...this.fields].sort((x, y) => y.out.n - x.out.n)[0];
        if (!f) return;
        if (this.walk(a, f.zone.x, f.zone.z, dt)) {
          a.dir = Math.PI; this.take(a, f.out);
          if (a.n >= this.capOf(a) || (a.n && !f.out.n && mill.in.n < 3)) a.state = 'mill';
        }
      } else if (this.walk(a, mill.zone.x, mill.zone.z, dt)) {
        a.dir = Math.PI; this.give(a, mill.in);
        if (!a.n) a.state = 'field';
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
  // Mục tiêu kế tiếp sau phần hướng dẫn: luôn nói rõ cần làm gì để tiệm lên cấp
  goal() {
    const lvl = this.shopNext ? `Cấp ${this.shopLv} · còn ${this.shopNext} ô lên cấp ${this.shopLv + 1}\n` : `Cấp ${this.shopLv} (tối đa)\n`;
    const pad = this.openPads().map((q) => ({ q, left: q.cost - (this.paid[q.id] || 0) })).sort((a, b) => a.left - b.left)[0];
    const dish = DISHES.filter((d) => !this.has(d.id) && !this.dishLocked(d.id)).sort((a, b) => a.cost - b.cost)[0];
    if (pad && (!dish || pad.left <= dish.cost)) {
      return this.money >= pad.left ? { text: lvl + `Mở ${pad.q.name}`, x: pad.q.at[0], z: pad.q.at[1] }
        : { text: lvl + `Cần ${pad.left - this.money} xu → ${pad.q.name}` };
    }
    if (dish) return { text: lvl + (this.money >= dish.cost ? `Mua ${dish.name} (mục Món)` : `Cần ${dish.cost - this.money} xu → ${dish.name}`) };
    const up = UPGRADES.filter((u) => !this.upLocked(u.id) && this.upCost(u.id) != null).sort((a, b) => this.upCost(a.id) - this.upCost(b.id))[0];
    return { text: lvl + (up ? `Nâng ${up.name}` : 'Mở chi nhánh mới') };
  }

  hint() {
    const p = this.player; const at = (text, x, z) => ({ text, x, z });
    const { mixer, prep, ovens: [oven], counter, mill } = this;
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
        const pad = PAD.table2; const left = pad.cost - (this.paid[pad.id] || 0);
        return this.money >= left ? at('Đứng lên ô này để mở thêm bàn', ...pad.at) : { text: `Kiếm đủ ${left} xu để mở thêm bàn` };
      }
      default: {
        if (p.item && DISH[p.item]) {
          const t = this.tables.find((q) => q.seats.some((s) => s.who && s.who.side === p.item && !s.who.sideOk));
          return t ? at('Mang tới khách đang gọi món', t.x, t.z) : { text: 'Chưa ai gọi món này' };
        }
        if (p.item === 'wheat' && mill) return at('Đổ lúa vào cối xay', mill.zone.x, mill.zone.z);
        if (!p.n && !this.lv('sideAuto') && !this.has('waiter')) {
          const m = this.sides.find((q) => !q.out.n && this.sideOrders(q.id) > 0);
          if (m) return at(`Đứng ở máy ${m.dish.name.toLowerCase()} để làm món`, m.zone.x, m.zone.z);
        }
        if (mixer.starved && !this.has('farmer')) {
          const f = this.fields[0];
          return at('Hết bột xay! Ra ruộng lấy lúa mì', f.zone.x, f.zone.z);
        }
        if (this.rush > 0) return { text: 'Giờ cao điểm! Khách đông gấp đôi' };
        return this.goal();
      }
    }
  }
}
