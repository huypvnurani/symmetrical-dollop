// Giao diện bảng xếp hạng toàn bộ người chơi (dữ liệu lấy từ cloud.js)
import { BOARD_CAP } from './cloud.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MEDAL = ['bg-[#ffc22e] text-[#3a2018]', 'bg-[#cfd6dc] text-[#3a2018]', 'bg-[#d08a4e] text-white'];
const xu = (n) => Number(n).toLocaleString('vi');

function row(r, rank, mine) {
  return `<li class="flex items-center gap-2 rounded-xl px-3 py-2 ${mine ? 'bg-[#fff3c4] border-2 border-[#ffc22e]' : 'bg-white border border-[#e6d5bd]'}"${mine ? ' aria-current="true"' : ''}>
    <span class="shrink-0 min-w-[2.25rem] h-9 px-1 grid place-items-center rounded-full font-extrabold tabular-nums ${MEDAL[rank - 1] || 'text-[#7a5f4c]'}">${rank}</span>
    <span class="flex-1 min-w-0"><span class="block truncate font-bold text-[#3a2018]">${esc(r.name || 'Tiệm chưa đặt tên')}${mine ? ' (bạn)' : ''}</span>
      <span class="block truncate text-sm text-[#7a5f4c]">Cấp ${+r.lv} · Chi nhánh ${+r.branch + 1}</span></span>
    <span class="shrink-0 font-bold tabular-nums text-[#3a2018]">${xu(r.earned)} xu</span></li>`;
}

// b: { state: 'load' | 'error' | 'ok', rows, last, more: đang tải thêm, moreErr, id, me: { name, earned }, total, above }
export function boardBody(b) {
  if (b.state === 'load') return '<p class="py-6 text-center text-[#7a5f4c]" role="status">Đang tải bảng xếp hạng…</p>';
  const btn = 'w-full h-12 rounded-xl font-semibold active:opacity-80';
  if (b.state === 'error') return `<p class="text-[#b3271a]" role="alert">Không tải được bảng xếp hạng. Kiểm tra mạng rồi thử lại.</p><button data-act="board" class="${btn} mt-3 bg-brand text-white">Thử lại</button>`;
  const at = b.rows.findIndex((r) => r.id === b.id);
  const rank = at >= 0 ? at + 1 : b.above + 1;
  const total = b.total >= BOARD_CAP ? `hơn ${xu(BOARD_CAP)}` : xu(b.total);
  const mine = !b.me.earned ? 'Bán chiếc bánh đầu tiên để có tên trên bảng.'
    : !b.listed && at < 0 ? 'Tiệm của bạn chưa lên bảng. Mở lại bảng sau ít phút.'
      : rank > BOARD_CAP ? `Tiệm của bạn đang ngoài hạng ${xu(BOARD_CAP)}, với ${xu(b.me.earned)} xu.`
        : `Bạn đang hạng <b>${xu(rank)}</b> trong ${total} tiệm, với ${xu(b.me.earned)} xu.`;
  return `<p class="rounded-xl bg-[#f3e2c6] px-3 py-2 text-[#3a2018]">${mine}</p>
    ${b.me.name ? '' : '<p class="mt-2 text-sm text-[#7a5f4c]">Tiệm của bạn chưa có tên. Đặt tên trong menu để mọi người nhận ra.</p>'}
    ${b.rows.length ? `<ol class="mt-3 grid gap-2">${b.rows.map((r, i) => row(r, i + 1, r.id === b.id)).join('')}</ol>` : '<p class="mt-3 text-[#7a5f4c]">Chưa có tiệm nào trên bảng.</p>'}
    ${b.moreErr ? '<p class="mt-2 text-sm text-[#b3271a]" role="alert">Không tải thêm được. Kiểm tra mạng rồi thử lại.</p>' : ''}
    ${b.last ? `<button data-act="boardMore" ${b.more ? 'disabled' : ''} class="${btn} mt-3 bg-[#f3e2c6] text-[#3a2018]">${b.more ? 'Đang tải…' : 'Xem thêm'}</button>` : ''}
    <p class="mt-3 text-sm text-[#7a5f4c]">Xếp theo tổng doanh thu qua mọi chi nhánh. Mọi người thấy tên tiệm, cấp, chi nhánh và doanh thu của bạn, không thấy mã tiệm.</p>`;
}
