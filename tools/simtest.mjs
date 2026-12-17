// Cho bot chơi thử luật game (không cần trình duyệt) để bắt lỗi kẹt và xem nhịp mở khoá.
//   node tools/simtest.mjs [số phút]
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// public/ không có package.json type=module nên nạp qua data URL
const src = readFileSync(new URL('../public/sim.js', import.meta.url), 'utf8');
const { Sim, PADS, UPGRADES, newSave } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

const MIN = +(process.argv[2] || 40);
const DT = 1 / 30;
const sim = new Sim(newSave());
const p = sim.player;
let path = null; let goal = null; let dwell = 0;

// Bot ra quyết định như người chơi bình thường
function decide() {
  const z = (s) => [s.zone.x, s.zone.z];
  const pad = sim.openPads().filter((q) => sim.money >= q.cost - (sim.paid[q.id] || 0)).sort((a, b) => a.cost - b.cost)[0];
  if (pad) return pad.at;
  if (p.item === 'trash' && (p.n >= sim.capOf(p) || !sim.tables.some((t) => t.seats.some((s) => s.trash)))) return [-7.4, 1.2];
  if (p.item === 'pizza') return z(sim.counter);
  if (p.item === 'raw') return z(sim.ovens.reduce((a, b) => (b.in.n < a.in.n ? b : a)));
  if (p.item === 'dough') return z(sim.prep);
  const cash = sim.cashPiles.filter((c) => c.n > 0).sort((a, b) => b.n - a.n)[0];
  if (cash && cash.n > 3 * sim.price) return [cash.x, cash.z];
  const dirty = sim.tables.find((t) => t.seats.filter((s) => s.trash).length > (p.item === 'trash' ? 0 : 1));
  if (dirty && !sim.has('cleaner')) return [dirty.x - 1.3, dirty.z - 1.3];
  if (sim.counter.in.n && !sim.has('cashier')) return z(sim.counter);
  const o = sim.ovens.find((q) => q.out.n >= 2) || sim.ovens.find((q) => q.in.n || q.out.n);
  if (o && !sim.has('runner')) return z(o);
  if ((sim.prep.in.n || sim.prep.out.n) && !sim.has('belt2')) return z(sim.prep);
  if (!sim.has('belt1')) return z(sim.mixer);
  return cash ? [cash.x, cash.z] : z(sim.prep);
}

const log = []; let last = 0; let maxGap = 0; let lastServed = 0; let lastServeT = 0; let wall = performance.now();
for (let t = 0; t < MIN * 60; t += DT) {
  dwell -= DT;
  if (dwell <= 0 && !(path && path.length)) {
    const g = decide();
    if (!goal || g[0] !== goal[0] || g[1] !== goal[1]) { goal = g; path = sim.findPath(p.x, p.z, g[0], g[1]); } else path = [];
    dwell = path.length ? 0 : 0.4;
  }
  const inp = { x: 0, z: 0 };
  if (path && path.length) {
    const [x, z] = path[0]; const d = Math.hypot(x - p.x, z - p.z);
    if (d < 0.25) { path.shift(); if (!path.length) dwell = 1.2; } else { inp.x = (x - p.x) / d; inp.z = (z - p.z) / d; }
    sim._stuck = (sim._stuck || 0) + DT; if (sim._stuck > 12) { path = []; goal = null; sim._stuck = 0; }
    if (!path.length) sim._stuck = 0;
  }
  sim.update(DT, inp);
  // Mua nâng cấp khi dư tiền
  for (const u of UPGRADES) { const c = sim.upCost(u.id); const pads = sim.openPads(); if (c && sim.money > c && (!pads.length || c < Math.min(...pads.map((q) => q.cost)) * 0.6)) sim.buyUpgrade(u.id); }
  for (const e of sim.events) if (e.type === 'unlock') { log.push(`${(t / 60).toFixed(1).padStart(5)}' ${e.id.padEnd(10)} +${((t - last) / 60).toFixed(1)}'  rate ${sim.rate.toFixed(1)}/s`); last = t; }
  sim.events.length = 0;
  if (sim.served !== lastServed) { lastServed = sim.served; lastServeT = t; }
  maxGap = Math.max(maxGap, t - lastServeT);
  assert(sim.money >= 0 && Number.isInteger(sim.money), 'tiền sai: ' + sim.money);
  assert(Number.isFinite(p.x + p.z), 'toạ độ sai');
  for (const c of sim.customers) assert(Number.isFinite(c.x + c.z), 'khách lạc');
}
wall = performance.now() - wall;
console.log(log.join('\n'));
console.log({ served: sim.served, earned: sim.earned, money: sim.money, up: sim.up, rate: sim.rate, maxGapGiay: +maxGap.toFixed(1), msMoiPhutChoi: Math.round(wall / MIN) });

// Lưu / nạp lại
const back = new Sim(JSON.parse(JSON.stringify(sim.toSave(1e12))), 1e12 + 3600e3);
assert.deepEqual([...back.unlocked], [...sim.unlocked]);
assert.equal(back.earned, sim.earned + back.offline);
if (sim.automated) assert(back.offline > 0, 'không có tiền offline');
// Tiệm tự chạy khi người chơi đứng yên
if (sim.automated) { const s0 = back.served; for (let i = 0; i < 30 * 180; i++) { back.update(DT); back.events.length = 0; } assert(back.served > s0 + 20, 'tiệm tự động bị kẹt: ' + (back.served - s0)); console.log('tự chạy 3 phút:', back.served - s0, 'khách'); }
assert(maxGap < 120, 'có lúc bị kẹt quá lâu');
console.log(`OK — mở ${sim.unlocked.size}/${PADS.length}`);
