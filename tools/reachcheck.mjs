// Kiểm tra người chơi đi bộ tới được mọi ô mua (lúc ô hiện ra) và mọi trạm, trên 5 bản đồ. Chạy: node tools/reachcheck.mjs [bản đồ 0–4]
import * as S from '../public/sim.js';
const bad = [];
const mine = (map) => (p) => (!p.maps || p.maps.includes(map)) && !(p.noMaps || []).includes(map);
const load = (map, lv, list, up = {}) => new S.Sim({ ...S.newSave(), map, branch: map, tut: 9, shopLv: lv, unlocked: list, up, money: 0 });
const go = (sim, x, z, r) => { // đi thật theo đường tìm được, đẩy khỏi vật cản như trong game; trả về khoảng cách gần nhất
  const p = sim.player; const path = sim.findPath(p.x, p.z, x, z) || []; let best = Math.hypot(p.x - x, p.z - z);
  for (const q of [...path.map((q) => (Array.isArray(q) ? q : [q.x, q.z])), [x, z]]) for (let i = 0; i < 400; i++) {
    const dx = q[0] - p.x; const dz = q[1] - p.z; const d = Math.hypot(dx, dz); if (d < 0.15) break;
    sim.money = 0; sim.update(0.03, { x: dx / d, z: dz / d }); const k = Math.hypot(p.x - x, p.z - z); if (k < best) best = k; if (best < r) return best;
  }
  return best;
};
for (const map of process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3, 4]) {
  const pads = [...S.PADS, ...S.DISHES].filter(mine(map)); const by = Object.fromEntries(pads.map((p) => [p.id, p]));
  const needs = (id, t, seen = new Set()) => { if (seen.has(id)) return false; seen.add(id); return ((by[id] || {}).need || []).some((n) => n === t || needs(n, t, seen)); };
  for (const p of S.PADS.filter(mine(map))) {
    const list = []; for (let n = -1; n !== list.length;) { n = list.length; for (const q of pads) if (!list.includes(q.id) && q.id !== p.id && !needs(q.id, p.id) && q.lv <= p.lv && (q.need || []).every((k) => list.includes(k))) list.push(q.id); }
    const min = []; const pull = (id) => { for (const n of (by[id] || {}).need || []) if (!min.includes(n)) { pull(n); min.push(n); } }; pull(p.id); // chỉ mua đúng các ô bắt buộc
    for (const [tag, l] of [['đã mua hết', list], ['mua tối thiểu', min], ['mua tối thiểu + sân', [...new Set([...min, 'yard'])].filter((q) => q !== p.id)]]) { const d = go(load(map, p.lv, l), p.at[0], p.at[1], 0.9); if (d >= 0.9) bad.push(`bản đồ ${map}: không tới được ô ${p.id} khi ${tag} (còn ${d.toFixed(2)})`); }
  }
  const full = load(map, 10, pads.map((p) => p.id), Object.fromEntries(S.UPGRADES.map((u) => [u.id, u.max])));
  for (const st of [...full.stations, ...full.tables, full.bin]) { const d = go(full, st.zone.x, st.zone.z, st.zone.r * 0.9); if (d >= st.zone.r * 0.9) bad.push(`bản đồ ${map}: không tới được trạm ${st.id || st.kind || JSON.stringify(st.box)} (còn ${d.toFixed(2)})`); }
}
console.log(bad.length ? bad.join('\n') : 'OK — tới được mọi ô và mọi trạm'); process.exit(bad.length ? 1 : 0);
