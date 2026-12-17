import { registerPWA } from './pwa.js';
import { Sim, UPGRADES, DISHES, TABS, PADS, NAME_MAX, newSave, branchName, cleanName } from './sim.js';
import { View } from './view.js';
import { play, unlockSound, soundOn, setSound } from './sound.js';
import { newCode, showCode, cleanCode, pull, push } from './cloud.js';

const $ = (id) => document.getElementById(id);
const KEY = 'yuhpizza.save'; const KEY_CODE = 'yuhpizza.code';
const fmt = (n) => (n < 10000 ? String(n) : n < 1e6 ? (Math.floor(n / 100) / 10).toLocaleString('vi') + 'K' : (Math.floor(n / 1e4) / 100).toLocaleString('vi') + 'M');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- bản lưu ----------
function readLocal() { try { return JSON.parse(localStorage.getItem(KEY)) || newSave(); } catch { return newSave(); } }
let code = cleanCode(localStorage.getItem(KEY_CODE) || '') || newCode();
localStorage.setItem(KEY_CODE, code);
let sim = new Sim(readLocal());
let cloudState = 'Đang kết nối…'; let pushed = -1; let busy = false;

function saveLocal() { localStorage.setItem(KEY, JSON.stringify(sim.toSave())); }
function load(save) { sim = new Sim(save); view.setSim(sim); saveLocal(); shown = {}; if (sim.offline) showAway(sim.offline); }

const TEST = location.hostname === 'localhost'; // tab thử khi dev: không đẩy tiệm thử lên mây
async function sync() {
  if (busy || TEST) return; busy = true;
  const mine = code;
  try {
    // Máy khác đã chơi xa hơn với cùng mã → lấy bản đó
    const c = await pull(mine);
    if (mine !== code) return;
    if (c && c.earned > sim.earned) { load(c); }
    const s = sim.toSave();
    if (s.earned > 0 && s.earned !== pushed) { await push(mine, s); pushed = s.earned; }
    cloudState = 'Đã lưu lên mây';
  } catch (e) { console.warn('Lưu lên mây lỗi', e); cloudState = 'Chưa lưu được lên mây, tiến trình vẫn còn trên máy này'; } finally {
    busy = false; const el = $('cloudState'); if (el) el.textContent = cloudState;
  }
}

// ---------- điều khiển ----------
const keys = new Set(); const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const stage = $('stage'); const stick = $('stick'); const knob = $('knob');
stage.addEventListener('pointerdown', (e) => {
  unlockSound(); if (joy.id !== null) return;
  Object.assign(joy, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
  stage.setPointerCapture(e.pointerId);
  stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.remove('hidden'); knob.style.transform = '';
});
stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.x0; let dy = e.clientY - joy.y0; const d = Math.hypot(dx, dy);
  if (d > 46) { dx *= 46 / d; dy *= 46 / d; }
  joy.x = dx / 46; joy.y = dy / 46; knob.style.transform = `translate(${dx}px,${dy}px)`;
});
function release(e) { if (e && e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; stick.classList.add('hidden'); }
stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
  if (DIR[e.code] && e.target.tagName !== 'INPUT') { unlockSound(); keys.add(e.code); e.preventDefault(); }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); release(); });
function input() {
  let { x, y } = joy;
  for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  // Camera nhìn chéo 45° → xoay hướng màn hình về hướng sàn
  return { x: (x + y) * Math.SQRT1_2, z: (y - x) * Math.SQRT1_2 };
}

// ---------- bảng trượt ----------
let sheetKind = null; let opener = null;
function openSheet(kind, title, html) {
  if (!sheetKind) opener = document.activeElement;
  sheetKind = kind; $('sheetTitle').textContent = title; $('sheetBody').innerHTML = html; $('shade').classList.remove('hidden');
  release(); keys.clear(); $('btnClose').focus({ preventScroll: true });
}
function closeSheet() { if (!sheetKind) return; sheetKind = null; $('shade').classList.add('hidden'); opener?.focus?.({ preventScroll: true }); }
$('btnClose').onclick = closeSheet;
$('shade').onclick = (e) => { if (e.target === $('shade')) closeSheet(); };

const BTN = 'w-full rounded-xl py-3 font-semibold active:opacity-80';
const NEED = { ...Object.fromEntries(PADS.map((p) => [p.id, p.name])), ...Object.fromEntries(DISHES.map((d) => [d.id, d.name])), mill: 'Cối xay bột', farm2: 'Ruộng lúa mì thứ 2' };
let tab = 'kitchen';
const buyBtn = (attr, c, name, ok = true) => `<button ${attr} data-cost="${c}" ${!ok || sim.money < c ? 'disabled' : ''} class="w-24 h-12 shrink-0 rounded-xl bg-[#2f8a45] text-white font-bold tabular-nums active:opacity-80 disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]" aria-label="Mua ${esc(name)}, ${c} xu">${fmt(c)} xu</button>`;
const row = (title, sub, right) => `<li class="flex items-center gap-3 py-3 border-b border-[#ecd9bc] last:border-0"><div class="flex-1 min-w-0"><p class="font-bold text-[#3a2018]">${title}</p><p class="text-sm text-[#7a5f4c]">${sub}</p></div>${right}</li>`;
const lockNote = (n) => `<span class="w-24 shrink-0 text-center text-xs font-semibold text-[#8a6a55]">${n.startsWith('shop:') ? `Cần tiệm cấp ${n.slice(5)}` : `Cần mở ${esc(NEED[n] || n)}`}</span>`;
// Nhận xét nhanh: đang dư bánh hay thiếu bánh → nên nâng mục nào
function advice() {
  const st = sim.stat; const pile = sim.counter.in.n + sim.ovens.reduce((a, o) => a + o.out.n, 0);
  if (sim.queue.length >= 5 && sim.counter.in.n < 2) return 'Khách đang chờ đông mà quầy hết bánh: nên nâng <b>Bếp</b> hoặc thuê thêm người.';
  if (pile > 25 && sim.queue.length <= 2) return 'Bánh đang dư mà ít khách: nên nâng <b>Ngoại thất</b> để có thêm khách, hoặc mở <b>Giao hàng</b>.';
  if (sim.rating < 55) return 'Khách chưa vui lắm: nâng <b>Nội thất</b>, dọn bàn nhanh và bán nhanh để khách boa nhiều hơn.';
  return `Làm ra ~${Math.round(st.makeRate)} bánh/phút, bán ~${Math.round(st.sellRate)} bánh/phút.`;
}
function showUpgrades() {
  const tabs = TABS.map(([id, name]) => `<button data-tab="${id}" role="tab" aria-selected="${tab === id}" class="shrink-0 h-10 px-4 rounded-full font-semibold ${tab === id ? 'bg-brand text-white' : 'bg-[#f3e2c6] text-[#3a2018]'}">${name}</button>`).join('');
  let body = '';
  if (tab === 'branch') {
    const goal = sim.branchGoal; const ok = sim.earnedHere >= goal;
    const next = esc(branchName(sim.branch + 1)); const m2 = (sim.mult + 0.6).toFixed(1);
    const li = (t) => `<li class="flex gap-2"><span aria-hidden="true" class="mt-2 w-1.5 h-1.5 shrink-0 rounded-full bg-current"></span><span>${t}</span></li>`;
    body = `<p class="text-[#3a2018]">Đang ở chi nhánh <b>${esc(branchName(sim.branch))}</b>, tiền bán được nhân <b>${sim.mult.toFixed(1)}</b> lần.</p>
      <p class="mt-3 font-bold text-[#3a2018]">Mở chi nhánh mới là gì?</p>
      <p class="text-sm text-[#7a5f4c]">Khi tiệm này đã mua gần hết, bạn chuyển sang mở tiệm ở nơi khác và chơi lại từ đầu, nhưng kiếm tiền nhanh hơn.</p>
      <div class="mt-3 grid gap-2 text-sm">
        <div class="rounded-xl bg-[#e3f1df] p-3 text-[#24572f]"><p class="font-bold">Được</p><ul class="mt-1 space-y-0.5">
          ${li(`Khung cảnh mới: <b>${next}</b>`)}
          ${li(`Mọi món bán đắt hơn: nhân <b>${m2}</b> lần (bánh, món phụ, giao hàng, gửi xe)`)}
          ${li('Bỏ qua phần hướng dẫn, có sẵn 100 xu để bắt đầu')}</ul></div>
        <div class="rounded-xl bg-[#fbe3dc] p-3 text-[#8a2a1a]"><p class="font-bold">Mất (làm lại từ đầu)</p><ul class="mt-1 space-y-0.5">
          ${li('Tiền đang có, các ô đã mở, nhân viên, máy móc')}
          ${li('Mọi nâng cấp (bếp, thực đơn, nội thất, ngoại thất…)')}
          ${li('Số sao quay về 3.4')}
          ${li('Tiệm cũ không chạy tiếp, không gửi tiền về')}</ul></div>
        <div class="rounded-xl bg-[#f3e2c6] p-3 text-[#3a2018]"><p class="font-bold">Giữ nguyên</p><ul class="mt-1 space-y-0.5">
          ${li('Tên tiệm và mã tiệm')}
          ${li('Tổng tiền đã kiếm, số khách đã phục vụ')}
          ${li('Hệ số nhân tiền cộng dồn qua mỗi chi nhánh')}</ul></div>
      </div>
      <p class="mt-3 text-sm font-semibold text-[#3a2018]">Điều kiện: kiếm đủ ${fmt(goal)} xu ở chi nhánh này${ok ? '' : ' (mỗi chi nhánh sau cần gấp đôi)'}</p>
      <div class="mt-1 h-3 rounded-full bg-[#ecd9bc] overflow-hidden" role="progressbar" aria-label="Tiến độ mở chi nhánh" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(goal, sim.earnedHere)}"><div class="h-full bg-[#2f8a45]" style="width:${Math.min(100, sim.earnedHere / goal * 100)}%"></div></div>
      <p class="mt-1 text-sm text-[#7a5f4c] tabular-nums">Đã kiếm ở đây ${fmt(sim.earnedHere)} / ${fmt(goal)} xu</p>
      <button data-act="branch" ${ok ? '' : 'disabled'} class="${BTN} mt-3 bg-brand text-white disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]">${ok ? 'Mở chi nhánh mới' : 'Chưa đủ tiền để mở'}</button>
      ${ok ? '<p class="mt-1 text-center text-xs text-[#7a5f4c]">Bấm 2 lần để chắc chắn</p>' : ''}`;
  } else {
    let rows = UPGRADES.filter((u) => u.tab === tab).map((u) => {
      const l = sim.lv(u.id); const c = sim.upCost(u.id); const lock = sim.upLocked(u.id);
      const right = c == null ? '<span class="w-24 shrink-0 text-center font-semibold text-[#8a6a55]">Tối đa</span>' : lock ? lockNote(lock) : buyBtn(`data-up="${u.id}"`, c, u.name);
      return row(esc(u.name), `${u.show(l, sim)}${c == null ? '' : ` <span aria-hidden="true">→</span> <b class="text-[#2f7a3f]">${u.show(l + 1, sim)}</b>`}`, right);
    });
    if (tab === 'menu') rows = rows.concat(DISHES.map((d) => sim.has(d.id)
      ? row(esc(d.name), `Đang bán, ${sim.sidePrice(d.id)} xu/phần`, '<span class="w-24 shrink-0 text-center font-semibold text-[#2f7a3f]">Đã có</span>')
      : row('Món mới: ' + esc(d.name), `Thêm máy ${esc(d.name.toLowerCase())}, khách ngồi ăn sẽ gọi thêm, mang tới bàn để bán`, sim.dishLocked(d.id) ? lockNote(sim.dishLocked(d.id)) : buyBtn(`data-dish="${d.id}"`, d.cost, d.name))));
    body = `<ul>${rows.join('')}</ul>`;
  }
  const stars = sim.stars.toFixed(1);
  openSheet('up', 'Nâng cấp', `
    <div class="rounded-2xl bg-[#3a2018] px-3 py-2 text-sm text-white"><b>Tiệm cấp ${sim.shopLv}</b>${sim.shopNext ? ` · mở thêm ${sim.shopNext} ô nữa (bàn, máy, nhân viên, món mới…) để lên cấp ${sim.shopLv + 1}.<br><span class="text-[#ffd98a]">Cấp ${sim.shopLv + 1} mở khoá: ${esc([...new Set(sim.nextUnlocks().map((q) => q.name))].join(', '))} và nâng cấp cao hơn</span>` : ' · cấp cao nhất'}</div>
    <div class="mt-2 rounded-2xl bg-[#f3e2c6] px-3 py-2 text-sm text-[#3a2018]"><b>${stars} sao</b> · ${advice()}</div>
    <div role="tablist" class="mt-3 -mx-5 px-5 flex gap-2 overflow-x-auto pb-1">${tabs}</div>
    <div class="mt-1">${body}</div>`);
}
$('btnUp').onclick = () => { unlockSound(); showUpgrades(); };

function showMenu() {
  openSheet('menu', sim.title, `
    <form id="nameForm" class="flex gap-2"><input id="nameInput" aria-label="Tên tiệm" maxlength="${NAME_MAX}" autocomplete="off" value="${esc(sim.name)}" placeholder="Đặt tên tiệm của bạn" class="flex-1 min-w-0 rounded-xl border border-[#d8c09c] bg-white px-3 h-12 font-semibold" />
      <button class="h-12 px-5 rounded-xl bg-[#2f8a45] text-white font-semibold active:opacity-80">Lưu tên</button></form>
    <p id="nameMsg" class="mt-1 mb-3 text-sm text-[#2f7a3f]" role="status"></p>
    <p class="text-[#3a2018]">Đã phục vụ <b>${sim.served.toLocaleString('vi')}</b> khách, kiếm được <b>${sim.earned.toLocaleString('vi')}</b> xu.</p>
    <p class="mt-4 text-sm text-[#7a5f4c]">Mã tiệm</p>
    <div class="flex items-center gap-2"><code class="flex-1 text-lg font-bold text-[#3a2018]">${showCode(code)}</code>
      <button data-act="copy" class="h-11 px-4 rounded-xl bg-[#f3e2c6] font-semibold text-[#3a2018] active:opacity-70">Chép mã</button></div>
    <p class="text-sm text-[#7a5f4c]">Nhập mã này trên máy khác để chơi tiếp. Ai có mã đều mở được tiệm của bạn.</p>
    <p id="cloudState" class="mt-1 text-sm font-semibold text-[#3a2018]" role="status">${cloudState}</p>
    <form id="codeForm" class="mt-4 flex gap-2"><input id="codeInput" aria-label="Mã tiệm muốn mở" autocomplete="off" autocapitalize="characters" placeholder="Nhập mã tiệm khác" class="flex-1 min-w-0 rounded-xl border border-[#d8c09c] bg-white px-3 h-12" />
      <button class="h-12 px-5 rounded-xl bg-brand text-white font-semibold active:opacity-80">Mở tiệm</button></form>
    <p id="codeMsg" class="mt-1 text-sm text-[#b3271a]" role="alert"></p>
    <button data-act="sound" class="${BTN} mt-3 bg-[#f3e2c6] text-[#3a2018]">${soundOn() ? 'Tắt âm thanh' : 'Bật âm thanh'}</button>
    <button data-act="reset" class="${BTN} mt-2 text-[#b3271a]">Mở tiệm mới từ đầu</button>`);
}
$('btnMenu').onclick = () => { unlockSound(); showMenu(); };
function showAway(v) {
  openSheet('away', 'Mừng bạn quay lại', `<p class="text-[#3a2018]">Nhân viên đã bán được <b>${v.toLocaleString('vi')} xu</b> trong lúc bạn vắng mặt.</p><button data-act="close" class="${BTN} mt-4 bg-brand text-white">Vào tiệm</button>`);
}

$('sheetBody').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.up) { if (sim.buyUpgrade(b.dataset.up)) { saveLocal(); showUpgrades(); } return; }
  if (b.dataset.dish) { if (sim.buyDish(b.dataset.dish)) { saveLocal(); showUpgrades(); } return; }
  if (b.dataset.tab) { tab = b.dataset.tab; const y = $('sheetBody').scrollTop; showUpgrades(); $('sheetBody').scrollTop = y; return; }
  const act = b.dataset.act;
  if (act === 'close') closeSheet();
  if (act === 'branch') {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Bấm lần nữa: bỏ tiệm này, mở chi nhánh mới'; return; }
    load(sim.branchSave()); closeSheet(); sync();
  }
  if (act === 'sound') { setSound(!soundOn()); b.textContent = soundOn() ? 'Tắt âm thanh' : 'Bật âm thanh'; }
  if (act === 'copy') { try { await navigator.clipboard.writeText(showCode(code)); b.textContent = 'Đã chép'; } catch { b.textContent = 'Không chép được'; } }
  if (act === 'reset') {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Bấm lần nữa để bỏ tiệm này (nên chép mã trước)`; return; }
    code = newCode(); localStorage.setItem(KEY_CODE, code); pushed = -1; load(newSave()); closeSheet();
  }
});
$('sheetBody').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'nameForm') {
    sim.name = cleanName($('nameInput').value); $('nameInput').value = sim.name;
    $('sheetTitle').textContent = sim.title; $('nameMsg').textContent = sim.name ? 'Đã đổi tên tiệm' : 'Đã bỏ tên, dùng tên mặc định';
    view.buildDecor(); saveLocal(); pushed = -1; sync(); return;
  } const c = cleanCode($('codeInput').value); const msg = $('codeMsg');
  if (!c) { msg.textContent = 'Mã gồm 12 chữ và số, ví dụ ABCD-EFGH-2345.'; return; }
  msg.textContent = 'Đang tìm tiệm…';
  try {
    const s = await pull(c);
    if (!s) { msg.textContent = 'Không có tiệm nào dùng mã này.'; return; }
    await sync(); // cất tiệm hiện tại trước khi đổi
    code = c; localStorage.setItem(KEY_CODE, code); pushed = s.earned; closeSheet(); load(s);
  } catch { msg.textContent = 'Không kết nối được. Kiểm tra mạng rồi thử lại.'; }
});

// ---------- vòng lặp ----------
let shown = {};
function set(k, v, fn) { if (shown[k] !== v) { shown[k] = v; fn(v); } }
function hud() {
  // Bảng nâng cấp đang mở: tiền thay đổi thì bật/tắt nút mua cho đúng
  if (sheetKind === 'up') set('upMoney', sim.money, (m) => { for (const b of $('sheetBody').querySelectorAll('[data-cost]')) b.disabled = m < +b.dataset.cost; });
  set('money', fmt(sim.money), (v) => { $('money').textContent = v; });
  set('hint', sim.hint()?.text || '', (v) => { $('hint').textContent = v; $('hint').classList.toggle('hidden', !v); });
  set('dot', UPGRADES.some((u) => { const c = sim.upCost(u.id); return c != null && c <= sim.money && !sim.upLocked(u.id); }), (v) => $('upDot').classList.toggle('hidden', !v));
  set('stars', sim.stars.toFixed(1), (v) => { $('stars').textContent = v; });
  set('rush', sim.rush > 0, (v) => $('rush').classList.toggle('hidden', !v));
}
function sounds(e) {
  if (e.type === 'move' && e.who === sim.player) play('pop', sim.player.n);
  else if (e.type === 'coin' || e.type === 'pay' || e.type === 'sale' || e.type === 'unlock' || e.type === 'upgrade') play(e.type);
  else if (e.type === 'rush' || e.type === 'vip') play('unlock');
}

let view;
try { view = new View(stage, sim); } catch (e) {
  console.error(e); $('fatal').textContent = 'Máy này không mở được đồ hoạ 3D (WebGL). Thử cập nhật trình duyệt hoặc mở bằng máy khác.'; $('fatal').classList.remove('hidden'); throw e;
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  // Bảng nâng cấp mở thì tiệm vẫn chạy; các bảng khác (menu, thông báo) tạm dừng
  if (!sheetKind || sheetKind === 'up') for (let left = dt; left > 1e-4; left -= 1 / 30) sim.update(Math.min(left, 1 / 30), sheetKind ? { x: 0, z: 0 } : input());
  for (const e of sim.events) { view.event(e); sounds(e); if (e.type === 'unlock') saveLocal(); }
  sim.events.length = 0;
  hud(); view.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

setInterval(saveLocal, 5000);
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60000);
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); saveLocal(); sync(); return; }
  const v = hiddenAt ? sim.away((Date.now() - hiddenAt) / 1000) : 0; hiddenAt = 0;
  if (v) { saveLocal(); showAway(v); }
  sync();
});
addEventListener('pagehide', saveLocal);
if (sim.offline) showAway(sim.offline);
sync();
if (location.hostname === 'localhost') window.__game = { get sim() { return sim; }, view, load, sync }; // để thử nghiệm khi dev

registerPWA();
