// Cho bot chơi thử luật game (không cần trình duyệt) để bắt lỗi kẹt và xem nhịp mở khoá.
//   node tools/simtest.mjs [số phút]
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// public/ không có package.json type=module nên nạp qua data URL
const src = readFileSync(new URL('../public/sim.js', import.meta.url), 'utf8');
const { Sim, PADS, UPGRADES, DISHES, ING_IDS, newSave, BIN_AT, STAIR2 } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

const MIN = +(process.argv[2] || 40);
const FORK_PICK = process.argv[3] || null; // A / B: luôn chọn hướng này khi tới mốc chuyên môn
const DT = 1 / 30;
const MAP = +(process.argv[4] || 0); // bản đồ chi nhánh 0–4
const sim = new Sim({ ...newSave(), map: MAP });
const p = sim.player;
let path = null; let goal = null; let dwell = 0; let soldOut = 0;
const big = { start: 0, ok: 0, fail: 0 }; let lateAt = null; let lastMood = -1; const moods = [0, 0, 0];

// Việc cần làm ở tầng khác thì ra cầu thang trước (vừa đi cầu thang xong thì bước ra khỏi vòng rồi mới quay lại được)
function decide() {
  const g = pick(); const f = g[2] || 1;
  if (f === p.f) return g;
  const [x, z] = p.f === 2 ? STAIR2.b : STAIR2.a;
  return p.portalLock ? [x - 1.6, z + (p.f === 2 ? -1 : 0.4)] : [x, z];
}
// Bot ra quyết định như người chơi bình thường
function pick() {
  const z = (s) => [s.zone.x, s.zone.z];
  const pad = sim.openPads().filter((q) => sim.money >= sim.costOf(q) - (sim.paid[q.id] || 0)).sort((a, b) => a.cost - b.cost)[0];
  if (pad) return [...pad.at, pad.f];
  // Tầng 2: chưa có quản lý thì thỉnh thoảng lên gom tiền; đã ở trên thì gom hết rồi mới xuống
  const cash2 = sim.cashPiles.filter((c) => c.f === 2 && c.n > 0).sort((a, b) => b.n - a.n)[0];
  if (cash2 && !sim.has('f2manager') && cash2.n > (p.f === 2 ? 5 : 60) * sim.price) return [cash2.x, cash2.z, 2];
  if (p.item === 'trash' && (p.n >= sim.capOf(p) || !sim.tables.some((t) => t.seats.some((s) => s.trash)))) return BIN_AT;
  if (p.item === 'wheat') return sim.mill ? z(sim.mill) : sim.barn ? z(sim.barn) : BIN_AT;
  if (p.item === 'tomato' && sim.sauceM) return z(sim.sauceM);
  if (p.item === 'grass' && sim.barn) return z(sim.barn);
  if (p.item === 'cold' && sim.pallet && !p.fromStore) return z(sim.store); // thùng từ pallet xe tải → kho lạnh
  if (!p.n && sim.pallet && !sim.has('stocker') && sim.pallet.out.n >= 2 && sim.store.out.n < 4) return z(sim.pallet);
  if (ING_IDS.includes(p.item) && sim.rack) return sim.rackPile(p.item).n < 8 ? z(sim.rack) : BIN_AT;
  if (p.item && p.item !== 'pizza' && p.item !== 'raw' && p.item !== 'dough') return BIN_AT;
  // Chưa có nhân viên kho: tủ đệm sắp hết thì tự đi lấy
  const k = sim.rack && !sim.has('stocker') && ING_IDS.find((i) => sim.stock(i) < 30 && sim.ingSrc(i) && sim.ingSrc(i).out.n > 0);
  if (k && !p.n) return z(sim.ingSrc(k));
  if (!sim.has('farmer') && !p.n) {
    const f = sim.fields.find((q) => q.out.n >= 4 && sim.feedOf(q.out.item).some((d) => d.q.n < 3));
    if (f) return z(f);
  }
  if (sim.mixer.starved && !sim.has('farmer') && (!p.n || p.item === 'wheat')) return z(sim.fields.find((f) => f.crop === 'w') || sim.fields[0]);
  if (p.item === 'pizza') return z(sim.counter);
  if (p.item === 'raw') return z(sim.ovens.reduce((a, b) => (b.in.n < a.in.n ? b : a)));
  if (p.item === 'dough') return sim.prep.in.n >= sim.prep.in.max ? BIN_AT : z(sim.prep); // bàn đầy → bỏ bớt
  const cash = sim.cashPiles.filter((c) => c.f !== 2 && c.n > 0).sort((a, b) => b.n - a.n)[0];
  if (cash && cash.n > 3 * sim.price) return [cash.x, cash.z];
  const dirty = sim.tables.find((t) => t.seats.filter((s) => s.trash).length > (p.item === 'trash' ? 0 : 1));
  if (dirty && !sim.has('cleaner')) return [dirty.x - 1.3, dirty.z - 1.3];
  if (sim.counter.in.n && !sim.has('cashier')) return z(sim.counter);
  const o = sim.ovens.find((q) => q.out.n >= 2) || sim.ovens.find((q) => q.in.n || q.out.n);
  if (o && !sim.has('runner')) return z(o);
  if ((sim.prep.in.n || sim.prep.out.n) && !sim.has('belt2')) return z(sim.prep);
  if (sim.mixer2 && !sim.has('belt3') && sim.mixer2.out.n >= 6 && sim.prep.in.n < 4) return z(sim.mixer2); // bưng bột máy nhào 2 khi chưa có băng chuyền
  if (!sim.has('belt1')) return z(sim.mixer);
  return cash ? [cash.x, cash.z] : z(sim.prep);
}

const log = []; let last = 0; let maxGap = 0; let lastServed = 0; let lastServeT = 0; let wall = performance.now();
for (let t = 0; t < MIN * 60; t += DT) {
  dwell -= DT;
  if (dwell <= 0 && !(path && path.length)) {
    const g = decide();
    if (!goal || g[0] !== goal[0] || g[1] !== goal[1]) { goal = g; path = sim.findPath(p.x, p.z, g[0], g[1], p.f === 2 ? sim.grid2 : sim.grid); } else path = [];
    dwell = path.length ? 0 : 0.4;
  }
  const inp = { x: 0, z: 0 };
  if (path && path.length) {
    const [x, z] = path[0]; const d = Math.hypot(x - p.x, z - p.z);
    if (d < 0.15) { path.shift(); if (!path.length) dwell = 1.2; } else { const k = Math.min(1, d / (sim.speedOf(p) * DT)) / d; inp.x = (x - p.x) * k; inp.z = (z - p.z) * k; } // sát đích thì đi chậm lại, không bước quá rồi lắc qua lắc lại
    sim._stuck = (sim._stuck || 0) + DT; if (sim._stuck > 12) { path = []; goal = null; sim._stuck = 0; }
    if (!path.length) sim._stuck = 0;
    // Đứng im 2 giây (vd. bám đúng mép vùng đi được, lệch ra ngoài 1 chút do làm tròn) → bước lệch 1 chút rồi đi tiếp
    if (Math.hypot(p.x - (sim._px ?? 0), p.z - (sim._pz ?? 0)) > 0.05) { sim._px = p.x; sim._pz = p.z; sim._still = 0; }
    else if ((sim._still = (sim._still || 0) + DT) > 2) {
      sim._still = 0;
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; const x = p.x + Math.cos(a) * 0.5; const z = p.z + Math.sin(a) * 0.5; if (p.f === 2 ? sim.walkable2(x, z) : sim.walkable(x, z)) { path = [[x, z]]; goal = null; break; } }
    }
  }
  if (p.climb) { path = null; goal = null; }
  sim.update(DT, inp);
  if (sim.inZone(p, sim.bin) && p.item && p.item !== 'trash') p.still = 2; // bỏ đồ thừa
  for (const d of DISHES) if (!sim.has(d.id) && sim.dishShown(d) && sim.money > d.cost * 1.5) sim.buyDish(d.id);
  // Đổi cây: ruộng 2 trồng cà chua khi có máy ép, ruộng 3 trồng cỏ khi có chuồng bò; tủ đệm hết sạch thì nhập gấp
  if (sim.sauceM && sim.fields[1] && sim.fields[1].crop === 'w') sim.setCrop(sim.fields[1].id, 't');
  if (sim.barn && sim.fields[2] && sim.fields[2].crop === 'w') sim.setCrop(sim.fields[2].id, 'g');
  // Đồi thông: menu có pizza nấm rừng thì ruộng 4 trồng nấm
  if (sim.map === 4 && sim.menu.includes(5) && sim.fields[3] && sim.fields[3].crop === 'w') sim.setCrop(sim.fields[3].id, 'm');
  for (const i of ING_IDS) if (sim.stock(i) <= 0 && sim.money > sim.importCost(i) * 2) sim.importIng(i);
  if (sim.forkPending) sim.chooseFork(sim.forkPending, FORK_PICK || (Math.random() < 0.5 ? 'A' : 'B'));
  // Mua nâng cấp khi dư tiền
  for (const u of UPGRADES) { const c = sim.upCost(u.id); const pads = sim.openPads(); if (c && sim.money > c && (!pads.length || c < Math.min(...pads.map((q) => sim.costOf(q))) * 0.6)) sim.buyUpgrade(u.id); }
  for (const e of sim.events) if (e.type === 'soldOut') soldOut++;
  for (const e of sim.events) if (e.type === 'shopUp' || e.type === 'partyWin' || e.type === 'partyFail' || e.type === 'press' || e.type === 'achievement') log.push(`${(t / 60).toFixed(1).padStart(5)}' ** ${e.type} ${e.lv || e.name || ''} ★${sim.stars.toFixed(2)}`);
  for (const e of sim.events) if (e.type === 'bigStart') big.start++; else if (e.type === 'bigFail') big.fail++; else if (e.type === 'reward' && e.what.startsWith('Xong hợp đồng ca')) big.ok++;
  for (const e of sim.events) if (e.type === 'reward' && e.what.startsWith('Huy hiệu')) log.push(`${(t / 60).toFixed(1).padStart(5)}' ** ${e.what} +${e.v}`);
  if (sim.lateGame && lateAt == null) { lateAt = t; log.push(`${(t / 60).toFixed(1).padStart(5)}' ** cuối chi nhánh`); }
  if (sim.rideMood && sim.rideMood.at > lastMood) { lastMood = sim.rideMood.at; moods[sim.rideMood.lv]++; }
  for (const e of sim.events) if (e.type === 'unlock') { log.push(`${(t / 60).toFixed(1).padStart(5)}' ${e.id.padEnd(10)} +${((t - last) / 60).toFixed(1)}'  rate ${sim.rate.toFixed(1)}/s`); last = t; }
  sim.events.length = 0;
  if (sim.served !== lastServed) { lastServed = sim.served; lastServeT = t; }
  maxGap = Math.max(maxGap, t - lastServeT);
  if (t - lastServeT > 90 && !sim._dbg) { sim._dbg = 1; console.log('KẸT', { phut: (t / 60).toFixed(1), x: p.x.toFixed(2), z: p.z.toFixed(2), item: p.item, n: p.n, goal, path: path && path.slice(0, 3), money: sim.money, queue: sim.queue.length, counter: sim.counter.in.n, ovens: sim.ovens.map((o) => [o.in.n, o.out.n]), prep: [sim.prep.in.n, sim.prep.out.n], mixer: sim.mixer.out.n, flour: sim.mixer.in.n, starved: sim.mixer.starved, mill: sim.mill && sim.mill.in.n, barn: sim.barn && sim.barn.ins.map((q) => q.n), fields: sim.fields.map((f) => f.crop + f.out.n), farmers: sim.staff.filter((a) => a.kind === 'farmer').map((a) => [a.state, a.item, a.n, a.x.toFixed(1), a.z.toFixed(1), a.helping]), fault: sim.fault && sim.fault.k }); }
  assert(sim.money >= 0 && Number.isInteger(sim.money), 'tiền sai: ' + sim.money);
  assert(Number.isFinite(p.x + p.z), 'toạ độ sai');
  for (const c of sim.customers) assert(Number.isFinite(c.x + c.z), 'khách lạc');
}
wall = performance.now() - wall;
const f2 = { lên: 0 }; for (const c of sim.customers) if (c.up2) f2.lên++;
console.log(log.join('\n'));
if (sim.has('floor2')) console.log('tầng 2:', { ...f2, khách: sim.bs.f2, ly: sim.bs.bar, đặtBàn: sim.bs.resv, bánhTrênQuầy: sim.liftTop.out.n, bếp: sim.grill && [sim.grill.in.n, sim.grill.out.n], tiền2: sim.cashPiles.filter((c) => c.f === 2).reduce((n, c) => n + c.n, 0) });
if (sim.map === 4) console.log('nấm:', { soRuong: sim.fields.map((f) => f.crop).join(''), ruộng: sim.fields.filter((f) => f.crop === 'm').length, kho: sim.stock('mush'), menu: sim.menu });
console.log('hợp đồng ca:', big, 'huy hiệu:', [...sim.badges], 'mức khách ở trạm (vắng/vừa/đông):', moods);
console.log({ map: sim.map, soldOut, stock: ING_IDS.map((i) => sim.stock(i)), crops: sim.crops, truck: sim.truck && sim.truck.state, shopLv: sim.shopLv, stars: +sim.stars.toFixed(2), chapter: sim.quest.ch, bs: sim.bs, branchReady: sim.branchReady, brandGain: sim.brandGain, served: sim.served, earned: sim.earned, money: sim.money, up: sim.up, rate: sim.rate, maxGapGiay: +maxGap.toFixed(1), msMoiPhutChoi: Math.round(wall / MIN) });

// Bản lưu phải vừa giới hạn 4000 ký tự của Firestore (firestore.rules)
const size = JSON.stringify(sim.toSave()).length; console.log('bản lưu', size, 'ký tự');
assert(size < 3500, 'bản lưu quá lớn: ' + size);
// Lưu / nạp lại
const back = new Sim(JSON.parse(JSON.stringify(sim.toSave(1e12))), 1e12 + 3600e3);
assert.deepEqual([...back.unlocked], [...sim.unlocked]);
assert.equal(back.earned, sim.earned + back.offline);
if (sim.automated) assert(back.offline > 0, 'không có tiền offline');
// Tiệm tự chạy khi người chơi đứng yên
if (sim.automated) { const s0 = back.served; for (let i = 0; i < 30 * 180; i++) { back.update(DT); back.events.length = 0; } assert(back.served > s0 + 20, 'tiệm tự động bị kẹt: ' + (back.served - s0)); console.log('tự chạy 3 phút:', back.served - s0, 'khách'); }
assert(maxGap < 120, 'có lúc bị kẹt quá lâu');
// Hết nguyên liệu khi khách đang được bán dở: khách phải được bán nốt, quầy không bị chặn
{
  const t = new Sim({ ...newSave(), tut: 9, unlocked: ['table2', 'farm', 'press', 'cashier', 'cashier2'], shopLv: 3 });
  t.rackPile('sauce').n = 1; t.rack.used.sauce = 9; t.counter.in.n = 20; t.spawnT = 1e9;
  const a = t.addCustomer(1, -0.5); a.want = 8; a.skus = Array(8).fill(0);
  const b = t.addCustomer(2.3, -0.5); b.want = 1; b.skus = [0];
  for (let i = 0; i < 30 * 30; i++) { t.update(DT); t.events.length = 0; }
  assert(t.stock('sauce') <= 0 && a.got === a.want && !t.queue.includes(a), `khách đang mua dở bị kẹt khi hết sốt: ${a.got}/${a.want}`);
}
if (sim.openPads().some((q) => sim.money > 3 * sim.costOf(q))) console.log('bot dư tiền mà chưa mua:', sim.openPads().map((q) => [q.id, sim.costOf(q) - (sim.paid[q.id] || 0)].join(' ')).join(', '), { x: p.x, z: p.z, f: p.f, goal, path, item: p.item, n: p.n, still: p.still });
console.log(`OK — mở ${sim.unlocked.size}/${PADS.length}`);
