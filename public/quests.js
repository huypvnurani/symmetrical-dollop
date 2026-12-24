// Giao diện phần mở rộng: nhiệm vụ, thành tích, chuyên môn hoá, điều kiện lên cấp, chi nhánh + cây kỹ năng chuỗi.
// Chỉ dựng HTML từ trạng thái Sim; app.js lo mở bảng và bắt sự kiện bấm.
import { ACHIEVEMENTS, BADGES, CHAPTERS, FORKS, FORK_LVS, META, META_GROUPS, WEATHER, forkCost, branchName, MAPS, CROPS, INGS, ING_IDS, PORTION, RACK_MAX, SKUS, RECIPES, IMPORT_ALL_LV } from './sim.js';
import { coin } from './icons.js';

export const fmt = (n) => (n < 10000 ? String(n) : n < 1e6 ? (Math.floor(n / 100) / 10).toLocaleString('vi') + 'K' : (Math.floor(n / 1e4) / 100).toLocaleString('vi') + 'M');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BTN = 'w-full rounded-xl py-3 font-semibold active:opacity-80';

// Icon vẽ tay (khung 40x40), không dùng emoji
const SVG = {
  quest: '<rect x="8" y="5" width="24" height="31" rx="3" fill="#fff" stroke="#3a2018" stroke-width="2"/><rect x="14" y="2" width="12" height="6" rx="2" fill="#d9432f"/><path d="M13 16l3 3 5-6M13 27l3 3 5-6" stroke="#2f8a45" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 17h4M24 28h4" stroke="#3a2018" stroke-width="2" stroke-linecap="round"/>',
  trophy: '<path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#ffc22e" stroke="#c9861a" stroke-width="2"/><path d="M12 9H7c0 5 2 8 6 8M28 9h5c0 5-2 8-6 8" stroke="#c9861a" stroke-width="2" fill="none"/><path d="M20 22v6" stroke="#c9861a" stroke-width="3"/><rect x="13" y="28" width="14" height="6" rx="2" fill="#8a5a3c"/>',
  lockAch: '<path d="M14 18v-4a6 6 0 0 1 12 0v4" stroke="#b8a48c" stroke-width="3" fill="none"/><rect x="10" y="18" width="20" height="15" rx="3" fill="#b8a48c"/>',
  contract: '<rect x="7" y="6" width="26" height="28" rx="3" fill="#f3e2c6" stroke="#3a2018" stroke-width="2"/><path d="M12 14h16M12 20h16M12 26h9" stroke="#3a2018" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="28" r="6" fill="#ffc22e" stroke="#c9861a" stroke-width="2"/>',
  fork: '<path d="M20 34V20M20 20L10 8M20 20l10-12" stroke="#3a2018" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="10" cy="8" r="4.5" fill="#d9432f"/><circle cx="30" cy="8" r="4.5" fill="#3b82c4"/>',
  brand: '<path d="M20 4l4.5 9.5 10.5 1.4-7.6 7.2 1.9 10.4L20 27.5l-9.3 5 1.9-10.4L5 14.9l10.5-1.4z" fill="#b4527a" stroke="#7a2f52" stroke-width="2" stroke-linejoin="round"/>',
  star: '<path d="M20 4l4.5 9.5 10.5 1.4-7.6 7.2 1.9 10.4L20 27.5l-9.3 5 1.9-10.4L5 14.9l10.5-1.4z" fill="#ffc22e" stroke="#e09a12" stroke-width="2" stroke-linejoin="round"/>',
  check: '<circle cx="20" cy="20" r="15" fill="#2f8a45"/><path d="M13 20l5 5 9-10" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};
export const ic = (id, cls = 'w-10 h-10') => `<svg viewBox="0 0 40 40" class="${cls} shrink-0" aria-hidden="true">${SVG[id]}</svg>`;

const num = (q, v) => (q.star ? v.toFixed(1) : fmt(Math.floor(v)));
const bar = (cur, need, col = '#2f8a45', label = '') => `<div class="h-2 rounded-full bg-[#ecd9bc] overflow-hidden" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${Math.min(cur, need)}"><div class="h-full" style="width:${Math.min(100, cur / need * 100)}%;background:${col}"></div></div>`;
// 1 dòng việc cần làm: ô tick + chữ + thanh tiến độ
const taskRow = (q) => `<li class="flex items-center gap-2 py-1.5">
  ${q.ok ? ic('check', 'w-6 h-6') : '<span class="w-6 h-6 shrink-0 rounded-full border-2 border-[#d8c09c]"></span>'}
  <div class="flex-1 min-w-0"><div class="flex justify-between gap-2 text-sm font-semibold ${q.ok ? 'text-[#2f7a3f]' : 'text-[#3a2018]'}"><span>${esc(q.text)}</span><span class="tabular-nums shrink-0">${num(q, q.cur)}/${num(q, q.need)}</span></div>${q.ok ? '' : bar(q.cur, q.need, '#d9432f', q.text)}</div></li>`;

// Ô điều kiện lên cấp tiệm ở đầu bảng Nhiệm vụ
export function levelBox(sim) {
  const req = sim.shopReq();
  if (!req) return `<p class="text-sm font-semibold text-[#2f7a3f]">Tiệm đã cấp cao nhất</p>`;
  return `<div class="rounded-xl bg-[#f3e2c6] px-3 py-1"><p class="pt-1 flex items-center gap-1.5 text-xs font-bold uppercase text-[#8a6a55]">Lên cấp ${sim.shopLv + 1} khi đủ cả ${req.length} <span class="rounded-full bg-brand px-2 py-0.5 text-[10px] normal-case text-white">Bắt buộc</span></p><ul>${req.map(taskRow).join('')}</ul></div>`;
}

// Chuyên môn hoá: các mốc đã mở và lựa chọn hiện tại (đổi lại tốn xu)
export function forkBox(sim) {
  const rows = FORK_LVS.filter((l) => sim.shopLv >= l).map((l) => {
    const F = FORKS[l]; const v = sim.fork(l); const c = Math.round(forkCost(l) * sim.mult);
    const opt = (k) => {
      const on = v === k;
      return `<button data-fork="${l}:${k}" ${on ? 'aria-pressed="true"' : ''} ${v && !on && sim.money < c ? 'disabled' : ''} class="flex-1 rounded-xl p-2 text-left ${on ? 'bg-[#2f8a45] text-white' : 'bg-white text-[#3a2018] border border-[#e6d5bd]'} disabled:opacity-50">
        <p class="text-sm font-bold">${esc(F[k][0])}</p><p class="text-xs ${on ? 'text-white/90' : 'text-[#7a5f4c]'}">${esc(F[k][1])}</p>${v && !on ? `<p class="mt-1 flex items-center gap-1 text-xs font-bold">Đổi: ${coin()}${fmt(c)}</p>` : ''}</button>`;
    };
    return `<div class="mt-2"><p class="text-xs font-bold uppercase text-[#8a6a55]">Cấp ${l} · ${esc(F.name)}${v ? '' : ' · chưa chọn'}</p><div class="mt-1 flex gap-2">${opt('A')}${opt('B')}</div></div>`;
  });
  return rows.length ? `<div class="mt-3 flex items-center gap-2">${ic('fork', 'w-7 h-7')}<p class="font-bold text-[#3a2018]">Chuyên môn hoá</p></div>${rows.join('')}` : '';
}

// Bảng chọn chuyên môn hiện ra khi tiệm vừa lên cấp có mốc (FORK_LVS)
export function forkSheet(sim, l) {
  const F = FORKS[l];
  const opt = (k, col) => `<button data-fork="${l}:${k}" class="w-full rounded-2xl p-4 text-left text-white active:opacity-80" style="background:${col}">
    <p class="text-lg font-extrabold">${esc(F[k][0])}</p><p class="text-sm text-white/90">${esc(F[k][1])}</p></button>`;
  return `<p class="text-[#3a2018]">Tiệm đã tới cấp ${l}! Chọn 1 hướng phát triển cho <b>${esc(F.name)}</b>. Sau này đổi lại được, tốn ${fmt(Math.round(forkCost(l) * sim.mult))} xu.</p>
    <div class="mt-3 grid gap-2">${opt('A', '#c9673e')}${opt('B', '#3b82c4')}</div>`;
}

// Bảng nhiệm vụ: chương, hợp đồng, thành tích
export function questSheet(sim) {
  const lvBox = `<div class="mb-3">${levelBox(sim)}</div>`;
  const c = sim.chapter;
  const chap = c ? `<div class="rounded-xl bg-[#f3e2c6] p-3">
      <div class="flex items-center gap-2">${ic('quest', 'w-8 h-8')}<div class="flex-1 min-w-0"><p class="flex flex-wrap items-center gap-x-1.5 font-bold text-[#3a2018]">Nhiệm vụ thưởng ${c.i + 1}/${CHAPTERS.length}<span class="whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#8a6a55]">Không bắt buộc</span></p><p class="flex items-center gap-1 text-sm font-semibold text-[#3a2018]">Thưởng ${coin()}${fmt(c.r)} + 1 nâng cấp miễn phí</p></div></div>
      <ul class="mt-1">${c.tasks.map(taskRow).join('')}</ul></div>`
    : `<p class="rounded-xl bg-[#e3f1df] p-3 font-semibold text-[#24572f]">Đã xong mọi nhiệm vụ thưởng ở chi nhánh này</p>`;
  const cts = sim.contractList();
  const contracts = cts.length ? cts.map((q) => `<li class="flex items-center gap-3 py-2 border-b border-[#ecd9bc] last:border-0">${ic('contract', 'w-8 h-8')}
      <div class="flex-1 min-w-0"><div class="flex justify-between gap-2 text-sm font-semibold text-[#3a2018]"><span>${esc(q.text)}</span><span class="tabular-nums">${q.cur}/${q.need}</span></div>${bar(q.cur, q.need, '#2f8a45', q.text)}</div>
      <span class="flex items-center gap-1 text-sm font-bold text-[#3a2018]">${coin()}${fmt(q.r)}</span></li>`).join('')
    : '<li class="py-2 text-sm text-[#7a5f4c]">Xong phần hướng dẫn sẽ có hợp đồng</li>';
  const ach = ACHIEVEMENTS.map((a) => {
    const done = sim.hasAch(a.id); const v = sim.achProgress(a);
    return `<li class="flex items-center gap-3 py-2 border-b border-[#ecd9bc] last:border-0">${ic(done ? 'trophy' : 'lockAch', 'w-9 h-9')}
      <div class="flex-1 min-w-0"><p class="font-bold leading-tight ${done ? 'text-[#3a2018]' : 'text-[#7a5f4c]'}">${esc(a.name)}</p>
      <p class="text-xs text-[#7a5f4c]">${esc(a.desc || stat(a))}: <b class="${done ? 'text-[#2f7a3f]' : ''}">${esc(a.buff)}</b></p>
      ${done ? '' : `<div class="mt-1 flex items-center gap-2">${bar(v, a.n, '#ffc22e', a.name).replace('class="h-2', 'class="flex-1 h-2')}<span class="text-xs tabular-nums text-[#7a5f4c]">${a.k === 'star5' ? Math.floor(v / 60) + "'" + String(Math.floor(v % 60)).padStart(2, '0') : fmt(v)}/${a.k === 'star5' ? "5'00" : fmt(a.n)}</span></div>`}</div></li>`;
  }).join('');
  const b = sim.bigInfo;
  const big = b ? `<div class="mt-4 rounded-xl bg-[#fff1d6] border-2 border-[#e0a43a] p-3">
      <div class="flex items-center gap-2">${ic('contract', 'w-8 h-8')}<p class="flex-1 font-bold text-[#3a2018]">Hợp đồng quản lý ca</p><span class="tabular-nums text-sm font-bold text-[#b3271a]">${clock(b.left)}</span></div>
      <div class="mt-1 flex justify-between gap-2 text-sm font-semibold text-[#3a2018]"><span>${esc(b.text)}</span><span class="tabular-nums shrink-0">${b.hold ? clock(b.cur) : b.cur}/${b.hold ? clock(b.need) : b.need}</span></div>${bar(b.cur, b.need, '#e0a43a', b.text)}
      <p class="mt-1 flex items-center gap-1 text-sm text-[#7a5f4c]">${b.hold ? 'Đứt giữa chừng thì đếm lại. ' : ''}Thưởng ${coin()}<b class="text-[#3a2018]">${fmt(b.r)}</b></p></div>`
    : sim.lateGame ? '<p class="mt-4 rounded-xl bg-[#fff1d6] px-3 py-2 text-sm text-[#7a5f4c]">Hợp đồng quản lý ca kế tiếp sắp tới</p>' : '';
  const w = sim.weekInfo;
  const week = `<div class="mb-3 rounded-xl bg-[#e8f3fb] p-3 text-[#1f4e75]"><div class="flex items-center gap-2"><p class="flex-1 font-bold">${esc(w.name)}</p><span class="text-xs font-semibold">còn ${w.days} ngày</span></div>
      <p class="text-sm">Cả tuần: ${esc(w.info)}</p>
      ${w.done ? '<p class="mt-1 text-sm font-bold text-[#2f7a3f]">Đã xong mục tiêu tuần này</p>' : `<div class="mt-1 flex justify-between gap-2 text-sm font-semibold"><span>${esc(w.text)}</span><span class="tabular-nums shrink-0">${fmt(w.cur)}/${fmt(w.need)}</span></div>${bar(w.cur, w.need, '#3b82c4', w.text)}
      <p class="mt-1 flex items-center gap-1 text-sm">Thưởng ${coin()}<b>${fmt(w.r)}</b></p>`}</div>`;
  return `${lvBox}${week}${chap}${big}
    <p class="mt-4 font-bold text-[#3a2018]">Hợp đồng ngắn hạn</p><p class="text-xs text-[#7a5f4c]">Xong là tự nhận xu và đổi hợp đồng mới</p><ul>${contracts}</ul>
    <p class="mt-4 font-bold text-[#3a2018]">Thành tích <span class="text-sm font-semibold text-[#7a5f4c]">${sim.ach.size}/${ACHIEVEMENTS.length} · giữ qua mọi chi nhánh</span></p><ul>${ach}</ul>`;
}
const clock = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const stat = (a) => ({ made: `Nướng ${a.n} bánh`, fast: `Giao ${a.n} đơn trong 40 giây`, milled: `Xay ${a.n} bao bột`, cleaned: `Dọn ${a.n} chỗ ngồi`, side: `Bán ${a.n} món phụ` })[a.k] || '';

// Tab Chi nhánh: điều kiện, tổng kết, điểm thương hiệu và cây kỹ năng chuỗi
export function branchBody(sim) {
  const goal = sim.branchGoal; const ok = sim.branchReady; const m2 = (sim.mult + 0.6).toFixed(1);
  const st = Math.floor(sim.stars * 10) / 10;
  const req = [
    { text: `Thu ${fmt(goal)} xu ở chi nhánh này`, cur: Math.min(goal, sim.earnedHere), need: goal, ok: sim.earnedHere >= goal },
    { text: `Đạt ${sim.branchStars.toFixed(1)} sao`, cur: st, need: sim.branchStars, ok: st >= sim.branchStars, star: true },
    { text: `Tiệm cấp ${sim.branchLv}`, cur: Math.min(sim.shopLv, sim.branchLv), need: sim.branchLv, ok: sim.shopLv >= sim.branchLv },
  ];
  const card = (bg, fg, title, items) => `<div class="rounded-xl ${bg} p-3 ${fg}"><p class="font-bold">${title}</p><p class="text-sm">${items}</p></div>`;
  const metaRow = (m) => {
    const l = sim.metaLv(m.id); const c = sim.metaCost(m.id); const lock = sim.metaLocked(m.id);
    const right = c == null ? '<span class="w-20 shrink-0 text-center font-extrabold text-[#2f7a3f]">MAX</span>'
      : lock ? `<span class="w-20 shrink-0 text-center text-xs font-semibold text-[#8a6a55]">${typeof lock === 'number' ? `Sau ${lock} chi nhánh` : typeof lock === 'object' ? `Xong 1 chi nhánh ${esc(MAPS[lock.map].name)}` : `Cần ${esc(META.find((q) => q.id === lock).name)}`}</span>`
        : `<button data-meta="${m.id}" ${sim.points < c ? 'disabled' : ''} class="w-20 h-11 shrink-0 flex items-center justify-center gap-1 rounded-xl bg-[#b4527a] text-white font-bold disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]" aria-label="Mua ${esc(m.name)}, ${c} điểm">${ic('brand', 'w-4 h-4')}${c}</button>`;
    return `<li class="flex items-center gap-3 py-2 border-b border-[#ecd9bc] last:border-0"><div class="flex-1 min-w-0"><p class="font-bold text-[#3a2018] leading-tight">${esc(m.name)} ${m.max > 1 ? `<span class="text-xs text-[#7a5f4c]">${l}/${m.max}</span>` : ''}</p>
      <p class="text-sm text-[#7a5f4c]">${esc(m.show(l))}${c == null ? '' : ` → <b class="text-[#2f7a3f]">${esc(m.show(l + 1))}</b>`}</p></div>${right}</li>`;
  };
  // Cây kỹ năng chia 4 nhánh nhỏ để đọc nhanh
  const meta = META_GROUPS.map(([g, name]) => `<li class="pt-3 text-xs font-bold uppercase text-[#8a6a55]">${esc(name)}</li>${META.filter((m) => m.grp === g).map(metaRow).join('')}`).join('');
  const chain = sim.chainRate > 0 ? `<p class="mt-1 text-sm text-[#7a5f4c]">Chi nhánh cũ đang gửi về ~${fmt(Math.round(sim.chainRate * 60))} xu/phút</p>` : '';
  return `<div class="flex items-center gap-3">${ic('brand', 'w-12 h-12')}<div><p class="font-bold text-[#3a2018]">${esc(branchName(sim.branch, sim.map))} → ${esc(branchName(sim.branch + 1, (sim.map + 1) % MAPS.length))}</p><p class="text-sm text-[#7a5f4c]">Chơi lại từ đầu, giá ×${m2}</p></div></div>
    <p class="mt-2 rounded-xl bg-[#e8f3fb] px-3 py-2 text-sm text-[#1f4e75]"><b>Bản đồ kế tiếp – ${esc(MAPS[(sim.map + 1) % MAPS.length].name)}:</b> ${esc(MAPS[(sim.map + 1) % MAPS.length].info)}</p>
    <div class="mt-3 grid grid-cols-3 gap-2">
      ${card('bg-[#e3f1df]', 'text-[#24572f]', 'Được', `Cảnh mới, giá ×${m2}, <b>+${sim.brandGain}</b> điểm thương hiệu`)}
      ${card('bg-[#fbe3dc]', 'text-[#8a2a1a]', 'Mất', 'Tiền, ô, nâng cấp, sao, chuyên môn')}
      ${card('bg-[#f3e2c6]', 'text-[#3a2018]', 'Giữ', 'Tên, mã, thành tích, cây kỹ năng')}
    </div>
    <ul class="mt-2">${req.map(taskRow).join('')}</ul>
    <div class="mt-2 rounded-xl bg-[#fff1f6] p-3 text-sm text-[#3a2018]"><p class="font-bold">Tổng kết chi nhánh này</p>
      <p>Thu ${fmt(sim.earnedHere)} xu · ${sim.stars.toFixed(1)} sao · bán ${fmt(sim.bs.sold)} bánh · giao ${fmt(sim.bs.deliv)} đơn</p>
      <p class="mt-1 flex items-center gap-1 font-bold text-[#7a2f52]">${ic('brand', 'w-5 h-5')}<span class="flex-1">Sẽ nhận ${sim.brandGain} Điểm Thương Hiệu</span><span class="tabular-nums">${sim.brandGain}/${sim.brandCap}</span></p>
      <div class="mt-1 h-2 rounded-full bg-[#f3d4e2]"><div class="h-2 rounded-full bg-[#b5487a]" style="width:${Math.round(100 * sim.brandGain / sim.brandCap)}%"></div></div>
      <p class="mt-1 text-xs ${sim.brandGain >= sim.brandCap ? 'font-bold text-brand' : 'text-[#7a5f4c]'}">${sim.brandGain >= sim.brandCap ? 'Đã đạt tối đa của chi nhánh này. Mở chi nhánh mới để nhận thêm!' : `Chơi tiếp để tăng điểm, chi nhánh này tối đa ${sim.brandCap} điểm`}</p></div>
    ${badgeBox(sim)}
    <button data-act="branch" ${ok ? '' : 'disabled'} class="${BTN} mt-3 bg-brand text-white disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]">${ok ? 'Mở chi nhánh mới' : 'Chưa đủ điều kiện'}</button>
    <div class="mt-5 flex items-center gap-2">${ic('brand', 'w-7 h-7')}<p class="flex-1 font-bold text-[#3a2018]">Cây kỹ năng chuỗi</p><span class="font-bold text-[#7a2f52] tabular-nums">${sim.points} điểm</span></div>
    <p class="text-xs text-[#7a5f4c]">Mua bằng Điểm Thương Hiệu, giữ mãi qua mọi chi nhánh</p>${chain}
    <ul>${meta}</ul>`;
}

// Huy hiệu chi nhánh: tuỳ chọn, thưởng xu 1 lần, không bắt buộc để mở chi nhánh
function badgeBox(sim) {
  const rows = BADGES.map((b) => {
    const done = sim.badges.has(b.id); const lock = sim.badgeLocked(b); const q = sim.badgeProg(b.id);
    const prog = done ? '<span class="text-xs font-bold text-[#2f7a3f]">Đã nhận</span>' : lock ? '<span class="text-xs text-[#8a6a55]">Cần nguyên liệu tự làm</span>'
      : q.need > 1 ? `<span class="text-xs tabular-nums text-[#7a5f4c]">${clock(q.cur)}/${clock(q.need)}</span>` : '';
    return `<li class="flex items-center gap-3 py-2 border-b border-[#ecd9bc] last:border-0">${ic(done ? 'trophy' : 'lockAch', 'w-8 h-8')}
      <div class="flex-1 min-w-0"><p class="font-bold leading-tight ${done ? 'text-[#3a2018]' : 'text-[#7a5f4c]'}">${esc(b.name)}</p><p class="text-xs text-[#7a5f4c]">${esc(b.desc)}</p>
      ${!done && !lock && q.need > 1 ? `<div class="mt-1">${bar(q.cur, q.need, '#ffc22e', b.name)}</div>` : ''}</div>${prog}</li>`;
  }).join('');
  return `<div class="mt-3 rounded-xl bg-[#fff8ec] p-3"><div class="flex items-center gap-2"><p class="flex-1 font-bold text-[#3a2018]">Huy hiệu chi nhánh <span class="text-sm font-semibold text-[#7a5f4c]">${sim.badges.size}/${BADGES.length}</span></p><span class="flex items-center gap-1 text-sm font-bold text-[#3a2018]">${coin()}${fmt(sim.badgeReward)}/cái</span></div>
    <p class="text-xs text-[#7a5f4c]">Không bắt buộc. Thưởng xu 1 lần, làm lại ở chi nhánh mới</p><ul>${rows}</ul></div>`;
}
// Hồ sơ tiệm (của mình hoặc của bạn, chỉ xem)
export function profileBody(p) {
  const row = (k, v) => `<div class="rounded-xl bg-[#f3e2c6] px-3 py-2"><p class="text-xs text-[#7a5f4c]">${k}</p><p class="font-bold text-[#3a2018]">${v}</p></div>`;
  return `<p class="text-lg font-extrabold text-[#3a2018]">${esc(p.name)}</p>
    <div class="mt-2 grid grid-cols-2 gap-2">${row('Khách đã phục vụ', fmt(p.served))}${row('Tổng doanh thu', fmt(p.earned) + ' xu')}${row('Bánh đã bán', fmt(p.sold))}${row('Chi nhánh đang chơi', 'Thứ ' + p.branch)}
    ${row('Thành tích', `${p.ach}/${p.achMax}`)}${row('Sự kiện tuần đã xong', p.week)}</div>
    <p class="mt-2 text-sm text-[#3a2018]"><b>Bản đồ đã tới:</b> ${p.maps.map(esc).join(', ')}</p>`;
}
// Chip mục tiêu chính trên HUD
export function questChip(sim) {
  if (sim.tut < 7) return '';
  const b = sim.bigInfo; // hợp đồng ca có giờ hạn nên hiện trước
  if (b) return `Ca ${clock(b.left)} · ${b.text} ${b.hold ? clock(b.cur) : b.cur}/${b.hold ? clock(b.need) : b.need}`;
  const f = sim.questFocus;
  if (f) return `Nhiệm vụ thưởng · ${f.text} ${num(f, f.cur)}/${num(f, f.need)}`;
  const c = sim.contractList()[0];
  if (c) return `Hợp đồng · ${c.text} ${c.cur}/${c.need}`;
  const r = sim.shopReq(); // hết chương, hết hợp đồng: chip vẫn hiện để mở bảng Nhiệm vụ xem điều kiện lên cấp
  return r ? `Lên cấp ${sim.shopLv + 1} · đủ ${r.filter((q) => q.ok).length}/${r.length} điều kiện` : '';
}
// Dòng ngắn trong bảng Nâng cấp: đủ mấy điều kiện lên cấp, bấm mở bảng Nhiệm vụ
export function levelLink(sim) {
  const r = sim.shopReq();
  if (!r) return '<p class="text-sm font-semibold text-[#2f7a3f]">Tiệm đã cấp cao nhất</p>';
  const ok = r.filter((q) => q.ok).length;
  return `<button data-open="quest" class="w-full flex items-center gap-2 rounded-xl bg-[#f3e2c6] px-3 py-2 text-left text-sm font-semibold text-[#3a2018] active:opacity-70">${ic('quest', 'w-6 h-6')}<span class="flex-1">Lên cấp ${sim.shopLv + 1}: đủ <b class="tabular-nums">${ok}/${r.length}</b> điều kiện</span><span class="text-[#8a6a55]">Xem ›</span></button>`;
}
// Chip sự kiện (thời tiết, lên báo)
export function eventChip(sim) {
  const out = [];
  if (sim.press > 0) out.push(`Lên báo: khách +50%, boa +30% · ${Math.ceil(sim.press)}s`);
  if (sim.weather === 'sun') out.push('Nắng: khách +25%');
  if (sim.weather === 'rain') out.push('Mưa: ít khách ngồi, đơn giao ×2, ship +30%');
  const m = sim.rideMood; // xe vừa tới trạm: báo 10 giây mức khách ghé và lý do, không lộ %
  if (m && sim.time - m.at < 10) out.push(`Khách ở trạm: ${['Vắng', 'Vừa', 'Đông'][m.lv]}${m.why.length ? ' · ' + m.why.join(', ') : ''}`);
  return out.join('\n');
}
// Thông báo ngắn cho sự kiện từ Sim (null = không báo)
// Bảng chọn cây trồng khi đứng ở biển báo đầu ruộng
export function cropSheet(sim, id) {
  const f = sim.fields.find((q) => q.id === id); if (!f) return '';
  const use = { w: sim.mill || sim.barn ? `Cho ${[sim.mill && 'cối xay', sim.barn && 'bò sữa'].filter(Boolean).join(' và ')}` : 'Cần cối xay hoặc chuồng bò', t: sim.sauceM ? 'Cho máy ép sốt' : 'Cần máy ép sốt', g: sim.barn ? 'Cho bò sữa làm phô mai' : 'Cần chuồng bò', m: 'Đặc sản Đồi thông: chở vào tủ đệm, làm pizza nấm rừng' };
  return `<p class="text-[#3a2018]">Ruộng này đang trồng <b>${esc(CROPS[f.crop].name)}</b>. Đổi cây thì nông sản trên xe bị bỏ.</p>
    <div class="mt-3 grid gap-2">${Object.entries(CROPS).filter(([c]) => sim.cropOk(c)).map(([c, v]) => `<button data-crop="${id}:${c}" ${f.crop === c ? 'aria-pressed="true"' : ''} class="${BTN} text-left px-4 ${f.crop === c ? 'bg-[#2f8a45] text-white' : 'bg-white border border-[#e6d5bd] text-[#3a2018]'}"><span class="block font-bold">${esc(v.name)}${f.crop === c ? ' (đang trồng)' : ''}</span><span class="block text-sm font-normal opacity-80">${esc(use[c])}</span></button>`).join('')}</div>`;
}
// Vừa bấm Nhập: nhớ mức cũ để vẽ phần mới nhập màu cam (chuyển dần sang xanh), hiện "+N bánh", nút chớp xanh
const FLASH_MS = 2500; const flash = {};
export function markImport(k, before) { flash[k] = { before, at: Date.now() }; }
// Bảng Nguyên liệu (nút riêng cạnh Nâng cấp): mức tủ đệm, nút nhập gấp, loại bánh đang hết hàng
export function stockBox(sim) {
  if (!sim.rack) return '';
  const rows = ING_IDS.filter((k) => sim.ingOwn(k)).map((k) => {
    const s = sim.stock(k); const full = RACK_MAX * PORTION; const pct = Math.round(Math.min(1, s / full) * 100); const c = sim.importCost(k);
    const f = flash[k]; const age = f ? Date.now() - f.at : Infinity; const fresh = age < FLASH_MS && s > f.before;
    const old = fresh ? Math.round(Math.min(1, Math.max(0, f.before) / full) * 100) : pct;
    const anim = fresh ? `style="animation-delay:-${age}ms"` : '';
    return `<li class="flex items-center gap-3 py-2"><div class="flex-1"><p class="font-semibold text-[#3a2018]">${esc(INGS[k].name)} <span class="text-sm font-normal text-[#7a5f4c]">còn ${s} bánh</span>${fresh ? ` <span class="ing-plus text-sm font-bold text-[#c26a00]" ${anim}>+${s - Math.max(0, f.before)} bánh</span>` : ''}</p>
      <div class="mt-1 h-2 rounded-full bg-[#f3e2c6] flex overflow-hidden"><div class="h-2 ${s <= 0 ? 'bg-[#d9432f]' : 'bg-[#2f8a45]'}" style="width:${old}%"></div>${fresh ? `<div class="h-2 ing-new" style="width:${pct - old}%;animation-delay:-${age}ms"></div>` : ''}</div></div>
      <button data-import="${k}" data-cost="${c}" ${sim.rackPile(k).n > RACK_MAX - 4 ? 'data-full="1"' : ''} ${sim.money < c || sim.rackPile(k).n > RACK_MAX - 4 ? 'disabled' : ''} class="w-24 h-11 shrink-0 flex items-center justify-center gap-1 rounded-xl bg-brand text-white text-sm font-bold disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c] ${fresh ? 'ing-btn' : ''}" ${anim} aria-label="Nhập gấp ${esc(INGS[k].name)}, ${c} xu">Nhập ${coin()}${fmt(c)}</button></li>`;
  }).join('');
  const out = sim.soldOut.map((i) => SKUS[i].name);
  // Nhập đều tất cả: mở ở cấp tiệm IMPORT_ALL_LV, trước đó hiện khoá
  const lock = '<svg viewBox="0 0 24 24" class="w-4 h-4" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';
  const ks = sim.importAllKeys; const ac = sim.importAllCost; const open = sim.shopLv >= IMPORT_ALL_LV;
  const all = `<li class="flex items-center gap-3 py-2 border-t border-[#f3e2c6]"><div class="flex-1"><p class="font-semibold text-[#3a2018]">Nhập đều tất cả</p>
      <p class="text-sm text-[#7a5f4c]">${open ? (ks.length ? `Mỗi loại còn chỗ thêm ${4 * PORTION} bánh, giá bằng bấm từng món` : 'Tủ đệm đã đầy') : `Mở khi tiệm lên cấp ${IMPORT_ALL_LV}`}</p></div>
      ${open ? `<button data-import-all="1" ${!ks.length || sim.money < ac ? 'disabled' : ''} class="w-24 h-11 shrink-0 flex items-center justify-center gap-1 rounded-xl bg-brand text-white text-sm font-bold disabled:bg-[#e6d5bd] disabled:text-[#7a5f4c]" aria-label="${ks.length ? `Nhập đều tất cả nguyên liệu, ${ac} xu` : 'Tủ đệm đã đầy'}">${ks.length ? `Nhập ${coin()}${fmt(ac)}` : 'Đầy'}</button>`
        : `<span class="w-24 h-11 shrink-0 flex items-center justify-center gap-1 rounded-xl bg-[#e6d5bd] text-[#7a5f4c] text-sm font-bold" aria-label="Khoá, mở ở cấp ${IMPORT_ALL_LV}">${lock}Cấp ${IMPORT_ALL_LV}</span>`}</li>`;
  return `<div class="rounded-xl bg-[#fff8ec] p-3"><p class="text-sm text-[#7a5f4c]">Mức tủ đệm cạnh bàn topping. Hết loại nào thì bánh dùng loại đó hết hàng.</p><ul>${rows}${rows ? all : ''}</ul>
    <p class="text-sm ${out.length ? 'text-[#b3271a] font-semibold' : 'text-[#7a5f4c]'}">${out.length ? 'Hết hàng: pizza ' + out.join(', ').toLowerCase() : 'Đủ hàng cho mọi loại bánh'}</p></div>`;
}
// Nút nhập gấp trên màn hình chơi khi tủ đệm sắp hết
export function importChip(sim) {
  const k = sim.shortIng; if (!k) return '';
  const s = sim.stock(k); return `${s <= 0 ? 'Hết' : 'Sắp hết'} ${INGS[k].name.toLowerCase()} · Nhập gấp ${fmt(sim.importCost(k))} xu`;
}
const F2_TIP = {
  floor2: 'Có tầng 2! Đứng yên ở chân cầu thang để lên. Bỏ pizza vào thang máy cạnh lò, bánh tự lên tầng 2',
  f2table1: 'Khách VIP trả gấp 3, boa nhiều. Chưa thuê phục vụ thì họ chỉ lên khi bạn đang ở tầng 2',
  f2waiter1: 'Phục vụ VIP tự bưng bánh, đồ uống và dọn bàn. Tầng 2 giờ đón khách cả khi bạn ở tầng 1',
  f2bar: 'Khách VIP gọi thêm đồ uống. Sốt cà chua, sữa và phô mai từ nông trại tự lên theo thang máy',
  f2grill: 'Nướng pizza thường thành Pizza Thượng Hạng, giá thêm 40%',
  f2resv: 'Vài phút có 1 đoàn đặt bàn. Bày đủ khay trước khi họ ngồi xuống để được x3 tiền',
  f2stage: 'Khách tầng 2 vui sẵn hơn. Đứng ở sân khấu để mở Giờ Nhạc Sống, boa tăng 50%',
  f2manager: 'Quản lý VIP tự gom tiền tầng 2 và tự mở Giờ Nhạc Sống',
};
export function toastText(e) {
  switch (e.type) {
    case 'reward': return `${e.what}: +${fmt(e.v)} xu`;
    case 'achievement': return `Thành tích mới: ${e.name} (${e.buff})`;
    case 'book': return `Có nhà đặt trước ${e.n} bánh, giao sau khoảng ${e.s} giây. Giao đúng giờ được gấp đôi tiền`;
    case 'bookOk': return `Giao đơn hẹn đúng giờ: +${fmt(e.v)} xu`;
    case 'bookLost': return 'Lỡ giờ đơn hẹn, nhà đó giận rồi';
    case 'lunch': return 'Giờ trưa ở khu chung cư: đơn to tới dồn dập';
    case 'regular': return 'Có thêm 1 nhà khách quen: đặt thường hơn, boa thêm';
    case 'homeMad': return 'Giao trễ, 1 nhà giận, tạm không đặt bánh';
    case 'freeUp': return 'Thưởng thêm 1 lượt nâng cấp miễn phí (bấm Nâng cấp để dùng)';
    case 'shopUp': return `Tiệm lên cấp ${e.lv}!`;
    case 'weekNew': return `Sự kiện tuần mới – ${e.name}: ${e.info}`;
    case 'bigStart': return `Hợp đồng quản lý ca: ${e.text} (thưởng ${fmt(e.r)} xu)`;
    case 'bigFail': return `Hết giờ hợp đồng ca: ${e.text}`;
    case 'partyWarn': if (e.yacht) return 'Du thuyền sắp cập bến với 8–10 khách VIP! Làm sẵn bánh';
      return e.bus ? 'Đoàn khách du lịch sắp tới sau 15 giây! Làm sẵn bánh' : 'Sắp có đơn tiệc lớn sau 15 giây! Làm sẵn bánh';
    case 'partyStart': if (e.yacht) return 'Du thuyền cập bến! Khách VIP đang lên, bán kịp trong 90 giây để được x2,5';
      return e.bus ? 'Đoàn khách du lịch tới! Bán kịp trong 90 giây để được x2,5' : 'Đơn tiệc lớn! Giao kịp trong 90 giây để được x2,5';
    case 'partyFail': return e.bus ? 'Không kịp phục vụ đoàn khách, mất thưởng' : 'Đơn tiệc trễ giờ, mất thưởng';
    case 'critic': return 'Nhà phê bình ẩm thực vừa tới! Bàn sạch, bán nhanh, có món phụ';
    case 'squad': return `${{ police: 'Xe cảnh sát', fire: 'Xe cứu hỏa', medic: 'Xe cấp cứu' }[e.kind]} ghé mua pizza mang đi! Bán nhanh để được tiếng tốt`;
    case 'squadOk': return `${{ police: 'Cảnh sát', fire: 'Lính cứu hỏa', medic: 'Đội cấp cứu' }[e.kind]} khen bánh ngon, tiệm thêm uy tín`;
    case 'press': return 'Nhà phê bình khen! Lên báo địa phương: khách +50%, boa +30% trong 60 giây';
    case 'criticBad': return 'Nhà phê bình không hài lòng lắm';
    case 'fault': return `${e.name}! Chạy tới vòng tròn để sửa`;
    case 'weather': return e.w === 'normal' ? 'Trời đẹp trở lại' : WEATHER[e.w];
    case 'truckBroke': return 'Không đủ tiền trả thùng đồ lạnh, chuyến hàng quay về';
    case 'crop': return `Ruộng đổi sang ${CROPS[e.c].name.toLowerCase()}`;
    case 'live': return 'Giờ Nhạc Sống! Boa ở tầng 2 tăng 50%';
    case 'resvWarn': return `Đoàn ${e.n} khách đặt bàn VIP tới sau 60 giây! Bày sẵn ${e.p} bánh và ${e.n} đồ uống lên khay để được x3`;
    case 'resvCome': return 'Đoàn đặt bàn tới rồi, đang lên tầng 2';
    case 'resvLate': return 'Khay chưa đủ món! Đoàn chờ thêm một lúc, bày kịp vẫn được trả giá thường';
    case 'resvOk': return `Đoàn đặt bàn rất hài lòng: +${fmt(e.v)} xu (x3)`;
    case 'resvLateOk': return `Bày kịp món cho đoàn đặt bàn: +${fmt(e.v)} xu`;
    case 'resvFail': return 'Đoàn đặt bàn chờ lâu quá, bỏ về rồi';
    case 'unlock': return F2_TIP[e.id] || (e.id === 'press' ? 'Đứng ở biển báo đầu ruộng để trồng cà chua cho máy ép sốt' : e.id === 'barn' ? 'Bò ăn cỏ hoặc lúa mì, làm ra phô mai. Trồng cỏ ở biển báo đầu ruộng' : e.id === 'coop' ? 'Gà tự đẻ trứng chậm, cho ăn lúa mì thì đẻ nhanh. Có trứng thì bán được pizza trứng bacon'
      : e.crop && e.id !== 'farm' ? `Ruộng mới trồng sẵn ${CROPS[e.crop].name.toLowerCase()}. Muốn đổi cây thì đứng ở biển báo đầu ruộng`
      : e.id === 'kitchenXL' ? 'Bếp rộng thêm: tường sau lùi ra, giữa bếp thoáng cho nhân viên đi lại. Giờ mua được lò nướng 2'
      : e.id === 'carpark' ? 'Khách đi ô tô tới theo nhóm 2–4 người. Thỉnh thoảng có xe cảnh sát, cứu hỏa, cấp cứu ghé mua'
      : e.id === 'homes1' ? 'Có thêm đơn giao. Xe chạy tới tận cửa nhà khách, ghim đỏ trên nóc là nhà đang chờ pizza'
      : e.id === 'homes2' ? 'Khu dân cư 2 xa hơn: đơn nhiều hơn, mỗi đơn trả thêm 35%'
      : e.id === 'homes3' ? 'Toà chung cư đặt đơn to 8–10 bánh, trả gần gấp đôi. Giờ trưa đơn tới dồn dập, nhớ để sẵn bánh ở quầy giao'
      : e.id === 'drone' ? 'Drone bay thẳng tới nhà khách, nhanh gấp đôi xe máy'
      : e.id === 'dairy' ? 'Bò giờ cho sữa nhanh hơn. Mang sữa ra sau bếp, máy làm phô mai đưa thẳng vào tủ đệm'
      : e.id === 'cold' ? 'Chuyến hàng lạnh dỡ thùng ra pallet sau tiệm (trả tiền theo thùng). Bưng thùng vào kho lạnh' : null);
    default: return null;
  }
}
