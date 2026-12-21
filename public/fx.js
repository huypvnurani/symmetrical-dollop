// Hiệu ứng toàn màn hình (vẽ bằng canvas, không chặn bấm):
//   confetti(): pháo giấy rơi từ 2 góc trên + dải băng chữ xanh – khi xong 1 nhiệm vụ thưởng
//   levelUp(): pháo hoa nổ nhiều đợt + huy hiệu vàng giữa màn hình có tia sáng xoay – khi tiệm lên cấp
// Hai hiệu ứng xếp hàng, cái sau chờ cái trước xong. Máy bật "giảm chuyển động" thì ít hạt hơn.
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let cv = null; let ctx = null; let parts = []; let raf = 0; let last = 0; const queue = []; let busy = false;

function setup() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
  document.body.appendChild(cv);
  const css = document.createElement('style');
  css.textContent = `
@keyframes fxDrop{0%{transform:translate(-50%,-140%)}12%{transform:translate(-50%,0)}88%{transform:translate(-50%,0);opacity:1}100%{transform:translate(-50%,-140%);opacity:0}}
@keyframes fxPop{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}14%{transform:translate(-50%,-50%) scale(1.12);opacity:1}22%{transform:translate(-50%,-50%) scale(1)}86%{opacity:1}100%{transform:translate(-50%,-50%) scale(.9);opacity:0}}
@keyframes fxSpin{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes fxDim{0%,100%{opacity:0}15%,85%{opacity:1}}`;
  document.head.appendChild(css);
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
}

const CONF = ['#ffc22e', '#e8453a', '#2f8a45', '#3b82c4', '#f08ab8', '#7b4fc9', '#ffffff'];
const rnd = (a, b) => a + Math.random() * (b - a);

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of parts) {
    p.t += dt; if (p.t < 0) continue;
    p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    const a = Math.max(0, 1 - p.t / p.life); ctx.globalAlpha = a;
    if (p.kind === 'paper') { // mảnh giấy lật: co chiều rộng theo cos để trông như đang xoay
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(Math.cos(p.t * p.flip), 1); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    } else { // tia pháo hoa: chấm sáng + vệt ngắn
      ctx.strokeStyle = p.c; ctx.lineWidth = p.w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  parts = parts.filter((p) => p.t < p.life && p.y < innerHeight + 40);
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}
function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

// Chữ nổi (DOM) tự gỡ sau `ms`
function overlay(html, style, ms) {
  const el = document.createElement('div'); el.setAttribute('role', 'status'); el.style.cssText = style; el.innerHTML = html;
  document.body.appendChild(el); setTimeout(() => el.remove(), ms); return el;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function next() {
  busy = false; const job = queue.shift(); if (job) { busy = true; job(); }
}
function enqueue(job) { setup(); queue.push(job); if (!busy) next(); }

// Pháo giấy: 2 khẩu bắn chéo từ 2 góc dưới lên + mưa giấy từ trên, dải băng xanh trượt xuống
export function confetti(title, sub = '') {
  enqueue(() => {
    const W = innerWidth; const H = innerHeight; const n = reduce ? 40 : 160;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0; const rain = i % 5 === 0;
      parts.push({ kind: 'paper', t: -rnd(0, rain ? 0.6 : 0.15), life: rnd(2.4, 3.4), c: CONF[i % CONF.length], w: rnd(6, 11), h: rnd(9, 15), r: rnd(0, 6), vr: rnd(-8, 8), flip: rnd(6, 14), g: 520, drag: 1.1,
        ...(rain ? { x: rnd(0, W), y: -20, vx: rnd(-40, 40), vy: rnd(40, 140) }
          : { x: left ? -10 : W + 10, y: H * 0.72, vx: (left ? 1 : -1) * rnd(260, 620), vy: -rnd(520, 900) }) });
    }
    run();
    overlay(`<div style="font-size:20px;font-weight:800">${esc(title)}</div>${sub ? `<div style="font-size:14px;font-weight:700;opacity:.92">${esc(sub)}</div>` : ''}`,
      'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 76px);z-index:61;pointer-events:none;text-align:center;padding:10px 22px;border-radius:18px;background:#2f8a45;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);border:3px solid #fff;max-width:88vw;animation:fxDrop 2.6s ease-out forwards', 2600);
    setTimeout(next, 1800);
  });
}

// Pháo hoa: 5 đợt nổ tròn ở nửa trên màn hình, nền tối nhẹ, huy hiệu vàng "Lên cấp N" bật ra giữa, tia sáng xoay phía sau
export function levelUp(lv, sub = '') {
  enqueue(() => {
    const W = innerWidth; const H = innerHeight; const bursts = reduce ? 2 : 6; const per = reduce ? 24 : 60;
    for (let b = 0; b < bursts; b++) {
      const cx = rnd(W * 0.15, W * 0.85); const cy = rnd(H * 0.12, H * 0.45); const c = ['#ffc22e', '#ff6b5a', '#7fd6ff', '#b98cff', '#8ef08e', '#ffffff'][b % 6]; const delay = b * 0.32;
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + rnd(-0.05, 0.05); const v = rnd(180, 330);
        parts.push({ kind: 'spark', t: -delay, life: rnd(1.1, 1.6), c, w: rnd(2, 3.5), x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0, vr: 0, g: 160, drag: 1.6 });
      }
    }
    run();
    overlay('', 'position:fixed;inset:0;z-index:60;pointer-events:none;background:radial-gradient(circle at 50% 45%,rgba(58,32,24,.15),rgba(58,32,24,.55));animation:fxDim 3.2s ease-out forwards', 3200);
    overlay('', 'position:fixed;left:50%;top:45%;width:min(150vw,900px);height:min(150vw,900px);z-index:60;pointer-events:none;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,90,.35) 0 10deg,transparent 10deg 20deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 60%);mask:radial-gradient(circle,#000 0,transparent 60%);animation:fxSpin 6s linear infinite,fxDim 3.2s ease-out forwards', 3200);
    overlay(`<div style="font-size:14px;font-weight:800;letter-spacing:.12em;opacity:.85">TIỆM LÊN CẤP</div><div style="font-size:72px;line-height:1;font-weight:900;text-shadow:0 4px 0 #c98a00">${lv}</div>${sub ? `<div style="margin-top:6px;font-size:14px;font-weight:700">${esc(sub)}</div>` : ''}`,
      'position:fixed;left:50%;top:45%;z-index:61;pointer-events:none;text-align:center;padding:18px 34px 16px;border-radius:28px;background:linear-gradient(#ffd75a,#ffb21e);color:#3a2018;border:4px solid #fff;box-shadow:0 12px 40px rgba(0,0,0,.35);min-width:200px;max-width:86vw;animation:fxPop 3.2s ease-out forwards', 3200);
    setTimeout(next, 2900);
  });
}
