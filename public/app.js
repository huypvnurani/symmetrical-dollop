import { registerPWA } from './pwa.js';
import { Sim, UPGRADES, DISHES, TABS, PADS, NAME_MAX, newSave, cleanName, STAFF_ROLE, STAFF_MAX, staffName, profileOf, DECOR, ING_IDS, LIFT_PRI } from './sim.js';
import { levelLink, forkBox, forkSheet, questSheet, branchBody, questChip, eventChip, toastText, profileBody, cropSheet, stockBox, importChip, markImport } from './quests.js';
import { icon, coin } from './icons.js';
import { View } from './view.js';
import { confetti, levelUp } from './fx.js';
import { play, unlockSound, soundOn, setSound } from './sound.js';
import { newCode, showCode, cleanCode, pull, push, pushBoard, boardPage, boardCount, boardId } from './cloud.js';
import { boardBody } from './board.js';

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
// Bảng xếp hạng: ghi 5 phút một lần cho đỡ tốn lượt; đổi tên / đổi tiệm / mở bảng (now) thì ghi ngay
let boardSent = ''; let boardWho = ''; let boardAt = 0;
async function sendBoard(mine, s, now) {
  const r = { name: cleanName(s.name), earned: s.earned, lv: s.shopLv, branch: s.branch };
  const key = mine + JSON.stringify(r); const who = mine + '|' + r.name;
  if (key === boardSent || (!now && who === boardWho && Date.now() - boardAt < 300000)) return;
  try { await pushBoard(mine, r); boardSent = key; boardWho = who; boardAt = Date.now(); } catch (e) { console.warn('Ghi bảng xếp hạng lỗi', e); }
}
async function sync(now = false) {
  if (busy || TEST) return; busy = true;
  const mine = code;
  try {
    // Máy khác đã chơi xa hơn với cùng mã → lấy bản đó
    const c = await pull(mine);
    if (mine !== code) return;
    if (c && c.earned > sim.earned) { load(c); }
    const s = sim.toSave();
    if (s.earned > 0 && s.earned !== pushed) { await push(mine, s); pushed = s.earned; }
    if (s.earned > 0) await sendBoard(mine, s, now);
    cloudState = 'Đã lưu lên mây';
  } catch (e) { console.warn('Lưu lên mây lỗi', e); cloudState = 'Chưa lưu được lên mây, tiến trình vẫn còn trên máy này'; } finally {
    busy = false; const el = $('cloudState'); if (el) el.textContent = cloudState;
  }
}

// ---------- điều khiển ----------
const keys = new Set(); const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const stage = $('stage'); const stick = $('stick'); const knob = $('knob');
// Hai ngón chụm/mở để thu nhỏ/phóng to, lăn chuột trên máy tính
const touches = new Map(); let pinch = null;
const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
stage.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 2) { release(); pinch = { d: gap(), z: view.zoom }; } }, true);
stage.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size === 2) view.setZoom(pinch.z * pinch.d / Math.max(20, gap()));
}, true);
const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
stage.addEventListener('pointerup', lift, true); stage.addEventListener('pointercancel', lift, true);
stage.addEventListener('wheel', (e) => { e.preventDefault(); view.setZoom(view.zoom * Math.exp(e.deltaY * 0.0015)); }, { passive: false });
// Nút zoom để mờ cho đỡ che màn hình; bấm thì sáng hẳn, 2,5 giây không bấm nữa thì mờ lại
let zoomT = 0;
const zoomLit = () => { $('zoomBox').classList.replace('opacity-40', 'opacity-100'); clearTimeout(zoomT); zoomT = setTimeout(() => $('zoomBox').classList.replace('opacity-100', 'opacity-40'), 2500); };
$('zoomIn').onclick = () => { zoomLit(); view.setZoom(view.zoom / 1.25); };
$('zoomOut').onclick = () => { zoomLit(); view.setZoom(view.zoom * 1.25); };

// Xem tầng 1F / 2F bất cứ lúc nào; nút ưu tiên bánh của thang máy
for (const f of [1, 2]) $('f' + f).onclick = () => { unlockSound(); view.peek = f === (sim.player.f === 2 ? 2 : 1) ? null : f; };
$('btnPri').onclick = () => { unlockSound(); sim.setLiftPri((sim.liftPri + 1) % 3); saveLocal(); play('pop', 6); toast(['Ưu tiên T1: thang máy chỉ chở bánh khi tầng 1 đã đủ', 'Cân bằng: chia đều bánh cho 2 tầng', 'Ưu tiên T2: bánh lên tầng 2 trước'][sim.liftPri]); };

stage.addEventListener('pointerdown', (e) => {
  unlockSound(); if (joy.id !== null || pinch) return;
  Object.assign(joy, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
  stage.setPointerCapture(e.pointerId);
  stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.remove('hidden'); knob.style.transform = '';
});
stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joy.id || pinch) return;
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
  if (m > 0.05) view.peek = null; // bắt đầu đi thì camera về lại tầng của nhân vật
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
function closeSheet() { if (!sheetKind) return; if (sheetKind === 'fork') forkSnooze = performance.now() + 20000; sheetKind = null; $('shade').classList.add('hidden'); opener?.focus?.({ preventScroll: true }); }
$('btnClose').onclick = closeSheet;
$('shade').onclick = (e) => { if (e.target === $('shade')) closeSheet(); };

// Sao nhấp nháy: khuyên mở chi nhánh mới khi tiệm đã nâng hết
const STAR = '<svg viewBox="0 0 24 24" class="blink absolute -top-2 -right-2 w-6 h-6 drop-shadow" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="#ffc22e" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const BTN = 'w-full rounded-xl py-3 font-semibold active:opacity-80';
const NEED = { ...Object.fromEntries(PADS.map((p) => [p.id, p.name])), ...Object.fromEntries(DISHES.map((d) => [d.id, d.name])), mill: 'Cối xay bột', farm2: 'Ruộng lúa mì thứ 2', sides: 'Máy món phụ' };
let tab = 'kitchen';
const buyBtn = (attr, c, name, ok = true) => `<button ${attr} data-cost="${c}" ${!ok || sim.money < c ? 'disabled' : ''} class="w-24 h-12 shrink-0 flex items-center justify-center gap-1 rounded-xl bg-[#2f8a45] text-white font-bold tabular-nums active:opacity-80 disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]" aria-label="Mua ${esc(name)}, ${c ? c + ' xu' : 'miễn phí'}">${c ? coin() + fmt(c) : 'Miễn phí'}</button>`;
// Vạch cấp: ô đặc = đã nâng
// Thanh cấp: các ô luôn chia đều hết chiều ngang (MAX hay chưa đều dài bằng nhau)
const pips = (l, max) => max > 1 ? `<span class="w-full flex gap-0.5" aria-label="cấp ${l}/${max}">${Array.from({ length: max }, (_, i) => `<span class="h-1.5 flex-1 rounded-full ${i < l ? 'bg-[#2f8a45]' : 'bg-[#e6d5bd]'}"></span>`).join('')}</span>` : '';
const row = (ic, title, sub, right, extra = '') => `<li class="flex items-center gap-3 py-2.5 border-b border-[#ecd9bc] last:border-0">${icon(ic)}<div class="flex-1 min-w-0"><p class="font-bold text-[#3a2018] leading-tight">${title}</p>${extra}<p class="text-sm text-[#7a5f4c]">${sub}</p></div>${right}</li>`;
// Mỗi loại tác dụng 1 màu: nhãn cạnh tên + chữ số liệu cùng màu, nhìn là biết nâng cái nào ảnh hưởng cái gì
const FX = {
  fast: ['Tốc độ', '#d9641a', '#fde6d3'], price: ['Giá', '#2f8a45', '#dcf2df'], guest: ['Khách', '#2f75c4', '#dbe9fa'],
  mood: ['Vui', '#d13f7f', '#fbdcea'], tip: ['Boa', '#a8750a', '#fbeec4'], carry: ['Bưng', '#7b4fc9', '#e9defa'],
};
const FX_OF = {
  mixer: ['fast'], prepSpd: ['fast'], beltSpd: ['fast'], oven: ['fast'], farmSpd: ['fast'], sideAuto: ['fast'], machine: ['fast'], speed: ['fast'], scooter: ['fast'],
  liftSpd: ['fast'], liftCap: ['carry'], barSpd: ['fast'], grillSpd: ['fast'], f2decor: ['guest'], f2ac: ['mood'],
  price: ['price'], side: ['price'], cap: ['carry'], staff: ['carry', 'fast'],
  paint: ['mood'], lamp: ['mood'], plants: ['mood'], music: ['mood'], decor: ['mood', 'tip'], crew: ['fast', 'carry'],
  sign: ['guest'], flowers: ['guest'], lights: ['guest'], flyer: ['guest'], neon: ['guest', 'tip'], lot: ['guest'], carLot: ['guest'], port: ['guest'], bridgeW: ['guest'], stopAd: ['guest'],
};
const fxChips = (id) => (FX_OF[id] || []).map((k) => `<span class="ml-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold align-middle" style="color:${FX[k][1]};background:${FX[k][2]}">${FX[k][0]}</span>`).join('');
// Tô màu số liệu: phần thứ i (tách bởi dấu phẩy) lấy màu loại thứ i
const fxText = (id, text, bold) => {
  const ks = FX_OF[id]; if (!ks || text === '—') return bold ? `<b class="text-[#2f7a3f]">${text}</b>` : text;
  return text.split(', ').map((t, i) => `<${bold ? 'b' : 'span'} style="color:${FX[ks[Math.min(i, ks.length - 1)]][1]}"${bold ? '' : ' class="font-semibold"'}>${t}</${bold ? 'b' : 'span'}>`).join(', ');
};
const fxLegend = (ids) => { const ks = [...new Set(ids.flatMap((id) => FX_OF[id] || []))]; return ks.length > 1 ? `<p class="mb-1 pt-1 flex flex-wrap gap-1 text-[11px] text-[#7a5f4c]">Ảnh hưởng tới:${ks.map((k) => `<span class="rounded-full px-2 py-0.5 font-extrabold" style="color:${FX[k][1]};background:${FX[k][2]}">${FX[k][0]}</span>`).join('')}</p>` : ''; };
const lockNote = (n) => `<span class="w-24 shrink-0 flex items-center justify-center gap-1 text-sm font-semibold text-[#8a6a55]">${icon('lock', 'w-5 h-5')}${n.startsWith('shop:') ? `Cấp ${n.slice(5)}` : esc(NEED[n] || n)}</span>`;
// Nhận xét nhanh, ngắn gọn: đang thiếu gì
function advice() {
  if (sim.has('floor2') && sim.lift.jam && sim.alertOf(2)) return ['floor2', 'Tầng 2 dồn bánh → Tầng 2'];
  const pile = sim.counterN + sim.ovens.reduce((a, o) => a + o.out.n, 0);
  if (sim.queue.length >= 5 && sim.counterN < 2) return ['kitchen', 'Thiếu bánh → Bếp'];
  if (pile > 25 && sim.queue.length <= 2) return ['outside', 'Dư bánh → Ngoài'];
  if (sim.rating < 55) return ['inside', 'Khách chưa vui → Trong'];
  return null;
}
// Tiền kiếm được trung bình (sim.rate = xu/giây, cập nhật mỗi 10 giây); chưa đo được thì ẩn
function rateText() {
  const m = (sim.rate || 0) * 60;
  if (!(m >= 1)) return '';
  return m >= 120 ? `~${fmt(Math.round(m))} xu/phút` : `~${Math.round(m)} xu/phút (~${(m / 60).toFixed(1)} xu/giây)`;
}
const upTabs = () => TABS.filter(([id]) => id !== 'branch' && (id !== 'floor2' || sim.has('floor2'))); // tab Tầng 2 hiện sau khi xây
function showUpgrades() {
  if (tab === 'floor2' && !sim.has('floor2')) tab = 'kitchen';
  if (tab === 'branch') tab = 'kitchen'; // Chi nhánh giờ là bảng riêng (nút cạnh Nâng cấp)
  const tabs = upTabs().map(([id, name]) => `<button data-tab="${id}" role="tab" aria-selected="${tab === id}" class="relative min-w-0 flex flex-col items-center justify-center gap-0.5 h-16 rounded-xl text-[11px] leading-tight font-bold text-center ${tab === id ? 'bg-brand text-white' : 'bg-[#f3e2c6] text-[#3a2018]'}"><span class="rounded-lg ${tab === id ? 'bg-white' : ''}">${icon(id, 'w-7 h-7')}</span><span class="w-full px-0.5 break-words">${name}</span></button>`).join('');
  let body = '';
  {
    let rows = UPGRADES.filter((u) => u.tab === tab && !sim.upHidden(u.id)).map((u) => {
      const l = sim.lv(u.id); const c = sim.upPrice(u.id); const lock = sim.upLocked(u.id);
      const right = c == null ? '<span class="w-24 shrink-0 text-center font-extrabold text-[#2f7a3f]">MAX</span>' : lock ? lockNote(lock) : buyBtn(`data-up="${u.id}"`, c, u.name);
      return row(u.id, esc(u.name) + fxChips(u.id), `${fxText(u.id, u.show(l, sim))}${c == null ? '' : ` <span aria-hidden="true">→</span> ${fxText(u.id, u.show(l + 1, sim), true)}`}`, right, pips(l, u.max));
    });
    const shownUps = UPGRADES.filter((u) => u.tab === tab && !sim.upHidden(u.id)).map((u) => u.id);
    if (tab === 'menu') rows = rows.concat(DISHES.filter((d) => sim.dishShown(d)).map((d) => sim.has(d.id)
      ? row(d.id, esc(d.name) + fxChips('side'), fxText('side', `${sim.sidePrice(d.id)} xu/phần`), '<span class="w-24 shrink-0 text-center font-semibold text-[#2f7a3f]">Đã có</span>')
      : row(d.id, esc(d.name) + fxChips('side') + ' <span class="ml-1 rounded-full bg-brand px-2 py-0.5 text-[10px] text-white align-middle">MỚI</span>', `${Math.round(d.price * sim.mult)} xu/phần`, sim.dishLocked(d.id) ? lockNote(sim.dishLocked(d.id)) : buyBtn(`data-dish="${d.id}"`, d.cost, d.name))));
    body = `${fxLegend(tab === 'inside' ? [...shownUps, 'decor'] : shownUps)}<ul>${rows.join('')}</ul>`;
    // Trang trí: mua 1 lần, khách vui hơn; sàn đã mua thì chọn kiểu đang lát
    if (tab === 'inside') {
      const ds = DECOR.filter((d) => sim.decorShown(d));
      const on = '<span class="w-24 shrink-0 text-center font-semibold text-[#2f7a3f]">Đang lát</span>';
      const lay = (n) => `<button data-floor="${n}" class="w-24 h-12 shrink-0 rounded-xl bg-[#f3e2c6] font-bold text-[#3a2018] active:opacity-70">Lát sàn</button>`;
      body += `<p class="mt-4 mb-1 font-extrabold text-[#3a2018]">Trang trí</p><ul>${ds.map((d) => {
        const c = sim.decorCost(d.id);
        const right = c != null ? buyBtn(`data-decor="${d.id}"`, c, d.name) : d.floor ? (sim.floorStyle === d.floor ? on : lay(d.floor)) : '<span class="w-24 shrink-0 text-center font-semibold text-[#2f7a3f]">Đã có</span>';
        return row('inside', esc(d.name) + fxChips('decor'), fxText('decor', `vui +${d.vui}, boa +${d.vui}%`), right);
      }).join('')}${DECOR.some((d) => d.floor && sim.decor.has(d.id)) ? row('inside', 'Sàn ca-rô', 'sàn ban đầu', sim.floorStyle === 0 ? on : lay(0)) : ''}</ul>`;
    }
    if (tab === 'kitchen') body += forkBox(sim);
  }
  const adv = advice();
  openSheet('up', `Cấp ${sim.shopLv}`, `
    <p id="upRate" class="${rateText() ? '' : 'hidden '}mb-2 flex items-center gap-1.5 text-sm font-bold text-[#2f7a3f] tabular-nums">${coin('w-5 h-5')}<span>${rateText()}</span></p>
    ${levelLink(sim)}
    ${sim.freeUp > 0 ? `<p class="mt-2 rounded-xl bg-[#dff1d8] px-3 py-1.5 text-sm font-bold text-[#2f7a3f]">Còn ${sim.freeUp} lượt nâng cấp miễn phí: nâng mục nào cũng không mất xu</p>` : ''}
    ${adv ? `<button data-tab="${adv[0]}" class="mt-2 w-full flex items-center gap-2 rounded-xl bg-[#f3e2c6] px-3 py-1.5 text-sm font-semibold text-[#3a2018]">${icon(adv[0], 'w-6 h-6')}${adv[1]}</button>` : ''}
    <div id="upTabsAt"></div>
    <div class="sticky top-0 z-10 -mx-5 px-5 pt-3 pb-2 bg-[#fff7ea]"><div role="tablist" class="grid ${upTabs().length > 5 ? 'grid-cols-6 gap-1' : 'grid-cols-5 gap-1.5'} rounded-2xl border border-[#ead4b2] bg-white p-1.5 shadow-sm">${tabs}</div></div>
    <div class="rounded-2xl border border-[#ead4b2] bg-white px-3 py-1 shadow-sm">${body}</div>`);
}
$('btnUp').onclick = () => { unlockSound(); showUpgrades(); };
// Bảng nguyên liệu riêng (tủ đệm): mức từng loại, nút nhập gấp, loại bánh đang hết hàng
// Bảng Nhân viên (nút riêng cạnh Nâng cấp): từng người – tên, việc, cấp; mỗi cấp nhanh thêm 12% và bưng thêm 1 món
function crewBody() {
  if (!sim.crew.length) return '<p class="text-sm text-[#7a5f4c]">Chưa có nhân viên. Thuê ở các ô trên sàn.</p>';
  return `<p class="mb-1 text-sm text-[#7a5f4c]">Nâng từng người: mỗi cấp làm nhanh hơn 12% và bưng thêm 1 món.</p><ul>${sim.crew.map((a) => {
    const l = sim.staffLv(a); const c = sim.staffPrice(a); const nm = staffName(a.pad);
    const right = c == null ? '<span class="w-24 shrink-0 text-center font-extrabold text-[#2f7a3f]">MAX</span>' : buyBtn(`data-staff="${a.pad}"`, c, nm);
    const eff = (k) => (k ? `nhanh +${k * 12}%, bưng +${k}` : 'mới vào nghề');
    return row('staff', `${esc(nm)} <span class="text-sm font-semibold text-[#7a5f4c]">· ${STAFF_ROLE[a.kind] || ''} · Cấp ${l + 1}</span>`, `${fxText('crew', eff(l))}${c == null ? '' : ` <span aria-hidden="true">→</span> ${fxText('crew', eff(l + 1), true)}`}`, right, pips(l, STAFF_MAX));
  }).join('')}</ul>${hireBody()}`;
}
// Thuê thêm ngay trong bảng (không cần đứng trên ô ngoài sàn); chưa đủ cấp / thiếu điều kiện thì hiện khoá
const HIRE = [['stocker2', 'Chở nguyên liệu vào tủ đệm cùng người kia, mỗi người lo một món']];
function hireBody() {
  const rows = HIRE.filter(([id]) => sim.hireLock(id) !== 'gone').map(([id, desc]) => {
    const lk = sim.hireLock(id); const c = sim.hireCost(id); const p = PADS.find((q) => q.id === id);
    const right = !lk ? buyBtn(`data-hire="${id}"`, c, `Thuê ${p.name}`) : lk.startsWith('shop:') ? lockNote(lk)
      : `<span class="w-24 shrink-0 text-center text-xs font-semibold text-[#8a6a55]">Cần ${esc(PADS.find((q) => q.id === lk.slice(4))?.name || '')}</span>`;
    return row('staff', `Thuê thêm ${esc(p.name.toLowerCase())}`, desc, right);
  });
  return rows.length ? `<p class="mt-4 mb-1 font-extrabold text-[#3a2018]">Thuê thêm</p><ul>${rows.join('')}</ul>` : '';
}
const crewKey = () => sim.crew.map((a) => a.pad + ':' + sim.staffLv(a)).join(',') + '|' + sim.shopLv + '|' + HIRE.map(([id]) => sim.hireLock(id)).join(',');
const crewAfford = () => sim.crew.some((a) => { const c = sim.staffCost(a); return c != null && c <= sim.money; }) || HIRE.some(([id]) => !sim.hireLock(id) && sim.hireCost(id) <= sim.money);
function showCrew() { openSheet('crew', 'Nhân viên', crewBody()); }
$('btnCrew').onclick = () => { unlockSound(); showCrew(); };
function showStock() { openSheet('stock', 'Nguyên liệu', stockBox(sim)); }
$('btnStock').onclick = () => { unlockSound(); showStock(); };
// Bảng Chi nhánh riêng: điểm thương hiệu, cây kỹ năng chuỗi, mở chi nhánh mới
function showBranch() {
  openSheet('branch', 'Chi nhánh', (sim.maxedOut ? `<p class="mb-3 flex items-center gap-2 rounded-xl bg-[#fff3c4] px-3 py-2 text-sm font-semibold text-[#3a2018]">${STAR.replace('absolute -top-2 -right-2 ', 'shrink-0 ')}${sim.branchReady ? 'Tiệm này đã nâng hết. Mở chi nhánh mới để chơi tiếp!' : 'Tiệm này đã nâng hết. Đạt đủ điều kiện bên dưới để mở chi nhánh mới.'}</p>` : '') + branchBody(sim));
}
$('btnBrand').onclick = () => { unlockSound(); showBranch(); };
$('btnBranch').onclick = () => { unlockSound(); showBranch(); };
function showQuests() { openSheet('quest', 'Nhiệm vụ', questSheet(sim)); }
$('btnQuest').onclick = () => { unlockSound(); showQuests(); };
$('btnImport').onclick = () => { unlockSound(); const k = sim.shortIng; if (k && sim.importIng(k)) saveLocal(); };
// Tiệm vừa lên cấp có mốc chuyên môn mà chưa chọn chuyên môn → hiện bảng chọn (đóng thì 20 giây sau hỏi lại)
let forkSnooze = 0;
function checkFork() {
  const l = sim.forkPending;
  if (l && !sheetKind && performance.now() > forkSnooze) openSheet('fork', 'Chọn chuyên môn', forkSheet(sim, l));
}
// Thông báo ngắn ở giữa màn hình
let toastQ = []; let toastT = 0;
function toast(text) { if (toastQ.length < 4) toastQ.push(text); }
function runToast(dt) {
  const el = $('toast');
  if (toastT > 0 && (toastT -= dt) <= 0) el.classList.add('hidden');
  if (toastT <= 0 && toastQ.length) { el.textContent = toastQ.shift(); el.classList.remove('hidden'); toastT = 3; }
}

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
    <button data-act="board" class="${BTN} mt-3 bg-[#ffc22e] text-[#3a2018]">Bảng xếp hạng</button>
    <button data-act="profile" class="${BTN} mt-2 bg-[#3b82c4] text-white">Hồ sơ tiệm</button>
    <button data-act="sound" class="${BTN} mt-2 bg-[#f3e2c6] text-[#3a2018]">${soundOn() ? 'Tắt âm thanh' : 'Bật âm thanh'}</button>
    <button data-act="reset" class="${BTN} mt-2 text-[#b3271a]">Mở tiệm mới từ đầu</button>`);
}
$('btnMenu').onclick = () => { unlockSound(); showMenu(); };
// Hồ sơ tiệm + xem tiệm bạn theo mã (chỉ đọc bản lưu trên mây, không mở tiệm đó)
function showProfile() {
  openSheet('profile', 'Hồ sơ tiệm', `${profileBody(profileOf(sim.toSave()))}
    <p class="mt-5 font-bold text-[#3a2018]">Xem tiệm bạn</p>
    <p class="text-sm text-[#7a5f4c]">Nhập mã tiệm của bạn bè để xem hồ sơ. Chỉ xem, không mở hay sửa tiệm đó. Lưu ý: ai có mã của bạn cũng mở được tiệm của bạn, chỉ đưa mã cho người tin cậy.</p>
    <form id="friendForm" class="mt-2 flex gap-2"><input id="friendInput" aria-label="Mã tiệm bạn bè" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-2345" class="flex-1 min-w-0 rounded-xl border border-[#d8c09c] bg-white px-3 h-12 text-[#3a2018]">
      <button class="h-12 px-5 rounded-xl bg-brand text-white font-semibold active:opacity-80">Xem</button></form>
    <p id="friendMsg" class="mt-1 text-sm text-[#b3271a]" role="alert"></p><div id="friendBox" class="mt-2"></div>`);
}
// Bảng xếp hạng toàn bộ người chơi
let board = null;
function drawBoard(b) { if (b !== board || sheetKind !== 'board') return; const y = $('sheetBody').scrollTop; $('sheetBody').innerHTML = boardBody(b); $('sheetBody').scrollTop = y; }
async function showBoard() {
  const b = board = { state: 'load' };
  openSheet('board', 'Bảng xếp hạng', boardBody(b));
  try {
    await sync(true); // ghi doanh thu mới nhất của mình trước khi xem
    const me = { name: sim.name, earned: sim.earned }; const mine = code;
    const [page, count, id] = await Promise.all([boardPage(), boardCount(me.earned), boardId(mine)]);
    Object.assign(b, page, count, { id, me, listed: boardWho.startsWith(mine + '|'), state: 'ok' });
  } catch (e) { console.warn('Tải bảng xếp hạng lỗi', e); b.state = 'error'; }
  drawBoard(b);
}
async function moreBoard() {
  const b = board; if (!b?.last || b.more) return;
  b.more = true; b.moreErr = false; drawBoard(b);
  try { const p = await boardPage(b.last); const has = new Set(b.rows.map((r) => r.id)); b.rows.push(...p.rows.filter((r) => !has.has(r.id))); b.last = p.last; }
  catch (e) { console.warn('Tải thêm bảng xếp hạng lỗi', e); b.moreErr = true; }
  b.more = false; drawBoard(b);
}
$('btnBoard').onclick = () => { unlockSound(); showBoard(); };
function showAway(v) {
  openSheet('away', 'Mừng bạn quay lại', `<p class="text-[#3a2018]">Nhân viên đã bán được <b>${v.toLocaleString('vi')} xu</b> trong lúc bạn vắng mặt.</p><p class="mt-1 text-sm text-[#7a5f4c]">Tính tối đa ${sim.offlineMax / 3600} giờ. Mua thêm giờ ở kỹ năng chuỗi Ca trực vắng mặt (bảng Chi nhánh).</p><button data-act="close" class="${BTN} mt-4 bg-brand text-white">Vào tiệm</button>`);
}

$('sheetBody').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.up) { if (sim.buyUpgrade(b.dataset.up)) { saveLocal(); showUpgrades(); } return; }
  if (b.dataset.decor || b.dataset.floor) { const y = $('sheetBody').scrollTop; if (b.dataset.decor ? sim.buyDecor(b.dataset.decor) : sim.setFloor(+b.dataset.floor)) { saveLocal(); showUpgrades(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.hire) { const y = $('sheetBody').scrollTop; if (sim.hire(b.dataset.hire)) { saveLocal(); showCrew(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.staff) { const y = $('sheetBody').scrollTop; if (sim.buyStaff(b.dataset.staff)) { saveLocal(); if (sheetKind === 'crew') showCrew(); else showUpgrades(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.dish) { if (sim.buyDish(b.dataset.dish)) { saveLocal(); showUpgrades(); } return; }
  if (b.dataset.fork) {
    const [l, v] = b.dataset.fork.split(':');
    if (sim.chooseFork(+l, v)) { saveLocal(); if (sheetKind === 'fork') { closeSheet(); forkSnooze = 0; checkFork(); } else { const y = $('sheetBody').scrollTop; showUpgrades(); $('sheetBody').scrollTop = y; } }
    return;
  }
  if (b.dataset.crop) { const [id, c] = b.dataset.crop.split(':'); if (sim.setCrop(id, c)) saveLocal(); closeSheet(); return; }
  if (b.dataset.importAll) { const s0 = Object.fromEntries(sim.importAllKeys.map((k) => [k, sim.stock(k)])); if (sim.importAll()) { for (const k in s0) markImport(k, s0[k]); saveLocal(); const y = $('sheetBody').scrollTop; showStock(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.import) { const k = b.dataset.import; const s0 = sim.stock(k); if (sim.importIng(k)) { markImport(k, s0); saveLocal(); const y = $('sheetBody').scrollTop; showStock(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.open === 'quest') { showQuests(); return; }
  if (b.dataset.meta) { if (sim.buyMeta(b.dataset.meta)) { saveLocal(); const y = $('sheetBody').scrollTop; if (sheetKind === 'branch') showBranch(); else showUpgrades(); $('sheetBody').scrollTop = y; } return; }
  if (b.dataset.tab) { tab = b.dataset.tab; const y = $('sheetBody').scrollTop; showUpgrades(); const at = $('upTabsAt'); $('sheetBody').scrollTop = at ? Math.min(y, at.offsetTop) : y; return; } // đổi tab: danh sách mới hiện từ đầu, tab vẫn ghim trên cùng
  const act = b.dataset.act;
  if (act === 'close') closeSheet();
  if (act === 'branch') {
    if (!sim.branchReady) return;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Bấm lần nữa để chắc chắn'; return; }
    load(sim.branchSave()); closeSheet(); sync();
  }
  if (act === 'profile') { showProfile(); return; }
  if (act === 'board') { showBoard(); return; }
  if (act === 'boardMore') { moreBoard(); return; }
  if (act === 'sound') { setSound(!soundOn()); b.textContent = soundOn() ? 'Tắt âm thanh' : 'Bật âm thanh'; }
  if (act === 'copy') { try { await navigator.clipboard.writeText(showCode(code)); b.textContent = 'Đã chép'; } catch { b.textContent = 'Không chép được'; } }
  if (act === 'reset') {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Bấm lần nữa để bỏ tiệm này (nên chép mã trước)`; return; }
    code = newCode(); localStorage.setItem(KEY_CODE, code); pushed = -1; load(newSave()); closeSheet();
  }
});
$('sheetBody').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'friendForm') {
    const c = cleanCode($('friendInput').value); const msg = $('friendMsg'); $('friendBox').innerHTML = '';
    if (!c) { msg.textContent = 'Mã gồm 12 chữ và số, ví dụ ABCD-EFGH-2345.'; return; }
    msg.textContent = 'Đang tìm tiệm…';
    try { const s = await pull(c); msg.textContent = s ? '' : 'Không có tiệm nào dùng mã này.'; if (s) $('friendBox').innerHTML = `<div class="rounded-2xl border-2 border-[#e6d5bd] p-3">${profileBody(profileOf(s))}</div>`; }
    catch { msg.textContent = 'Không kết nối được. Kiểm tra mạng rồi thử lại.'; }
    return;
  }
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
  if (sheetKind === 'up') set('upRate', rateText(), (v) => { const el = $('upRate'); if (!el) return; el.classList.toggle('hidden', !v); el.lastElementChild.textContent = v; });
  // Bảng nguyên liệu đang mở: vẽ lại mỗi khi mức tủ đệm / tiền / hàng hết thay đổi
  if (sheetKind === 'stock') set('stockView', ING_IDS.map((k) => sim.ingOwn(k) ? sim.stock(k) : '').join(',') + '|' + sim.money + '|' + sim.soldOut.join(',') + '|' + sim.shopLv, () => { const y = $('sheetBody').scrollTop; $('sheetBody').innerHTML = stockBox(sim); $('sheetBody').scrollTop = y; });
  else shown.stockView = null;
  // Bảng nhân viên đang mở: vẽ lại khi tiền / cấp / số người đổi
  if (sheetKind === 'crew') set('crewView', crewKey() + '|' + sim.money, () => { const y = $('sheetBody').scrollTop; $('sheetBody').innerHTML = crewBody(); $('sheetBody').scrollTop = y; });
  else shown.crewView = null;
  set('crewBtn', sim.crew.length > 0, (v) => $('btnCrew').classList.toggle('hidden', !v));
  set('crewDot', crewAfford(), (v) => $('crewDot').classList.toggle('hidden', !v));
  set('branchBtn', sim.shopLv >= 3 || sim.branch > 0 || sim.maxedOut, (v) => $('btnBranch').classList.toggle('hidden', !v)); // chi nhánh: hiện từ cấp 3 hoặc khi đã có chuỗi
  set('stockBtn', !!sim.rack, (v) => $('btnStock').classList.toggle('hidden', !v));
  set('stockDot', sim.soldOut.length > 0, (v) => $('stockDot').classList.toggle('hidden', !v));
  if (sheetKind === 'up' || sheetKind === 'branch') set('upMoney', sim.money, (m) => { for (const b of $('sheetBody').querySelectorAll('[data-cost]')) b.disabled = m < +b.dataset.cost || b.hasAttribute('data-full'); }); // tủ đệm đầy thì nút Nhập vẫn tắt
  set('money', fmt(sim.money), (v) => { $('money').textContent = v; });
  set('hint', sim.hint()?.text || '', (v) => { $('hint').textContent = v; $('hint').classList.toggle('hidden', !v); });
  set('star', sim.maxedOut, (v) => { $('branchStar').classList.toggle('hidden', !v); $('btnBranch').setAttribute('aria-label', v ? 'Chi nhánh, nên mở chi nhánh mới' : 'Chi nhánh'); });
  set('dot', !sim.maxedOut && (sim.freeUp > 0 || UPGRADES.some((u) => { const c = sim.upCost(u.id); return c != null && c <= sim.money && !sim.upLocked(u.id); }) || DECOR.some((d) => { const c = sim.decorCost(d.id); return c != null && c <= sim.money && sim.decorShown(d); })), (v) => $('upDot').classList.toggle('hidden', !v));
  set('stars', sim.stars.toFixed(1), (v) => { $('stars').textContent = v; });
  // Điểm Thương Hiệu sẽ nhận ở chi nhánh này / tối đa
  set('brand', `${sim.brandGain}/${sim.brandCap}`, () => {
    const full = sim.brandGain >= sim.brandCap;
    $('brandPts').innerHTML = `${sim.brandGain}<span class="text-sm font-bold opacity-70">/${sim.brandCap}</span>`;
    $('btnBrand').classList.toggle('blink', full);
    $('btnBrand').setAttribute('aria-label', `Điểm Thương Hiệu sẽ nhận: ${sim.brandGain} trên tối đa ${sim.brandCap}${full ? ', đã đạt tối đa, nên mở chi nhánh mới' : ''}`);
  });
  const f2 = sim.has('floor2');
  set('f2', f2, (v) => { $('floorBox').classList.toggle('hidden', !v); $('btnPri').classList.toggle('hidden', !v); $('btnPri').classList.toggle('flex', v); });
  if (f2) {
    set('pri', sim.liftPri, (v) => { $('priText').textContent = LIFT_PRI[v]; $('btnPri').setAttribute('aria-label', `Thang máy đồ ăn: ${LIFT_PRI[v]}. Bấm để đổi`); });
    for (const f of [1, 2]) {
      const on = view.vf === f; set('fv' + f, on, (v) => { $('f' + f).style.background = v ? '#d9432f' : ''; $('f' + f).style.color = v ? '#fff' : ''; $('f' + f).setAttribute('aria-pressed', v); });
      set('fa' + f, (!on && sim.alertOf(f)) || '', (v) => { $('f' + f).querySelector('.dot').classList.toggle('hidden', !v); $('f' + f).setAttribute('aria-label', `Xem tầng ${f}${v ? ', đang có việc: ' + v : ''}`); });
    }
  }
  set('rush', sim.rush > 0, (v) => $('rush').classList.toggle('hidden', !v));
  set('quest', questChip(sim), (v) => { $('questText').textContent = v; $('btnQuest').classList.toggle('hidden', !v); });
  set('imp', importChip(sim), (v) => { $('importText').textContent = v; $('btnImport').classList.toggle('hidden', !v); });
  set('evt', eventChip(sim), (v) => { $('evt').textContent = v; $('evt').classList.toggle('hidden', !v); });
  if (sheetKind === 'quest') set('questBody', JSON.stringify([sim.chapter, sim.contractList(), sim.ach.size, sim.bigInfo, sim.shopLv, (sim.shopReq() || []).map((q) => [q.ok, Math.floor(q.cur * 10)])]), () => { const y = $('sheetBody').scrollTop; $('sheetBody').innerHTML = questSheet(sim); $('sheetBody').scrollTop = y; });
}
function sounds(e) {
  if (e.type === 'move' && e.who === sim.player) play('pop', sim.player.n);
  else if (e.type === 'coin' && e.auto) { /* Quản lý gom tiền từ xa: im lặng, khỏi kêu liên tục */ }
  else if (e.type === 'coin' || e.type === 'pay' || e.type === 'sale' || e.type === 'unlock' || e.type === 'upgrade') play(e.type);
  else if (e.type === 'rush' || e.type === 'vip' || e.type === 'squad' || e.type === 'shopUp' || e.type === 'achievement' || e.type === 'partyStart' || e.type === 'press' || e.type === 'bigStart') play('unlock');
  else if (e.type === 'reward' || e.type === 'resvOk' || e.type === 'resvLateOk') play('sale');
  else if (e.type === 'floor') play('stairs');
  else if (e.type === 'lift' && sim.player.f === 2) play('lift');
  else if (e.type === 'live' || e.type === 'resvWarn' || e.type === 'resvCome') play('unlock');
}

let view;
try { view = new View(stage, sim); } catch (e) {
  console.error(e); $('fatal').textContent = 'Máy này không mở được đồ hoạ 3D (WebGL). Thử cập nhật trình duyệt hoặc mở bằng máy khác.'; $('fatal').classList.remove('hidden'); throw e;
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  // Bảng nâng cấp mở thì tiệm vẫn chạy; các bảng khác (menu, thông báo) tạm dừng
  if (!sheetKind || sheetKind === 'up' || sheetKind === 'branch') for (let left = dt; left > 1e-4; left -= 1 / 30) sim.update(Math.min(left, 1 / 30), sheetKind ? { x: 0, z: 0 } : input());
  for (const e of sim.events) {
    view.event(e); sounds(e);
    if (e.type === 'unlock' || e.type === 'shopUp' || e.type === 'achievement' || e.type === 'reward') saveLocal();
    // Xong nhiệm vụ thưởng: pháo giấy; lên cấp: pháo hoa + huy hiệu (thay cho dòng thông báo nhỏ)
    if (e.type === 'questDone') confetti(`Xong nhiệm vụ thưởng ${e.n}!`, `+${fmt(e.v)} xu · 1 nâng cấp miễn phí`);
    else if (e.type === 'shopUp') levelUp(e.lv, 'Có thêm ô và nâng cấp mới để mở');
    const quiet = e.type === 'shopUp' || (e.type === 'reward' && e.what.startsWith('Xong nhiệm vụ thưởng'));
    const t = !quiet && toastText(e); if (t) toast(t);
    if (e.type === 'shopUp' && sheetKind === 'up') showUpgrades();
    if (e.type === 'cropPick' && !sheetKind) openSheet('crop', 'Đổi cây trồng', cropSheet(sim, e.id));
    if (e.type === 'crop') saveLocal();
  }
  sim.events.length = 0;
  checkFork(); runToast(dt);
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
if (sim.tut >= 7) toast(`${sim.weekEv.name}: ${sim.weekEv.info}`);
setInterval(() => sim.setNow(Date.now()), 30000); // sang tuần mới thì đổi sự kiện
sync();
if (location.hostname === 'localhost') window.__game = { get sim() { return sim; }, view, load, sync }; // để thử nghiệm khi dev

registerPWA();
