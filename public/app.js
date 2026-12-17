import { registerPWA } from './pwa.js';
import { Sim, UPGRADES, newSave } from './sim.js';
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

async function sync() {
  if (busy) return; busy = true;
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
function showUpgrades() {
  const rows = UPGRADES.map((u) => {
    const l = sim.lv(u.id); const c = sim.upCost(u.id);
    const btn = c == null
      ? '<span class="w-24 text-center font-semibold text-[#8a6a55]">Tối đa</span>'
      : `<button data-up="${u.id}" ${sim.money < c ? 'disabled' : ''} class="w-24 h-12 rounded-xl bg-[#2f8a45] text-white font-bold tabular-nums active:opacity-80 disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]" aria-label="Mua ${esc(u.name)}, ${c} xu">${fmt(c)} xu</button>`;
    return `<li class="flex items-center gap-3 py-3 border-b border-[#ecd9bc] last:border-0"><div class="flex-1 min-w-0"><p class="font-bold text-[#3a2018]">${esc(u.name)}</p>
      <p class="text-sm text-[#7a5f4c]">${u.show(l)}${c == null ? '' : ` <span aria-hidden="true">→</span> <b class="text-[#2f7a3f]">${u.show(l + 1)}</b>`}</p></div>${btn}</li>`;
  }).join('');
  openSheet('up', 'Nâng cấp', `<ul>${rows}</ul>`);
}
$('btnUp').onclick = () => { unlockSound(); showUpgrades(); };

function showMenu() {
  openSheet('menu', 'Tiệm của bạn', `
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
  const act = b.dataset.act;
  if (act === 'close') closeSheet();
  if (act === 'sound') { setSound(!soundOn()); b.textContent = soundOn() ? 'Tắt âm thanh' : 'Bật âm thanh'; }
  if (act === 'copy') { try { await navigator.clipboard.writeText(showCode(code)); b.textContent = 'Đã chép'; } catch { b.textContent = 'Không chép được'; } }
  if (act === 'reset') {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Bấm lần nữa để bỏ tiệm này (nên chép mã trước)`; return; }
    code = newCode(); localStorage.setItem(KEY_CODE, code); pushed = -1; load(newSave()); closeSheet();
  }
});
$('sheetBody').addEventListener('submit', async (e) => {
  e.preventDefault(); const c = cleanCode($('codeInput').value); const msg = $('codeMsg');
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
  set('money', fmt(sim.money), (v) => { $('money').textContent = v; });
  set('hint', sim.hint()?.text || '', (v) => { $('hint').textContent = v; $('hint').classList.toggle('hidden', !v); });
  set('dot', UPGRADES.some((u) => { const c = sim.upCost(u.id); return c != null && c <= sim.money; }), (v) => $('upDot').classList.toggle('hidden', !v));
}
function sounds(e) {
  if (e.type === 'move' && e.who === sim.player) play('pop', sim.player.n);
  else if (e.type === 'coin' || e.type === 'pay' || e.type === 'sale' || e.type === 'unlock' || e.type === 'upgrade') play(e.type);
}

let view;
try { view = new View(stage, sim); } catch (e) {
  console.error(e); $('fatal').textContent = 'Máy này không mở được đồ hoạ 3D (WebGL). Thử cập nhật trình duyệt hoặc mở bằng máy khác.'; $('fatal').classList.remove('hidden'); throw e;
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  if (!sheetKind) for (let left = dt; left > 1e-4; left -= 1 / 30) sim.update(Math.min(left, 1 / 30), input()); // mở bảng = tạm dừng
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
