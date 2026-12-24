// Kiểm tra không có item nào đè lên nhau, trên mọi bản đồ và mọi giai đoạn mở khoá.
// Dán cả file vào Console của trang game (chạy từ localhost), hoặc: await (await import('/…/layoutcheck.js')).run()
// runPads(map): soi thêm từng ô mua lúc nó hiện ra (không đè đồ vật đã có, không đè ô khác có thể hiện cùng lúc).
// Đo khung bao thật của từng hình 3D trong cảnh (nên thêm item mới cũng tự được kiểm tra) + ô mua đang hiện.
// Mỗi hình chia theo lưới 0,2 m ở các khối cao hơn mặt đất; 2 hình cùng có khối ở chung ô lưới VÀ chung độ cao thì tính là đè nhau.
export async function run(game = globalThis.__game, only) {
  const S = await import('/sim.js'); const out = {}; const G = 0.2;
  const all = (m) => [...S.PADS, ...S.DISHES].filter((p) => (!p.maps || p.maps.includes(m)) && !(p.noMaps || []).includes(m));
  const up = (k) => Object.fromEntries(S.UPGRADES.map((u) => [u.id, k ? u.max : 0]));
  const stages = [['đầu', 1, []], ['chưa mở sân', 3, ['yard', 'yard2', 'kitchenXL']], ['sân nhỏ', 6, ['yard2']], ['hết', 10, []]];
  for (let map = 0; map < 5; map++) for (const [name, lv, skip] of stages) {
    if (only && !only.includes(map + name)) continue;
    const gone = new Set(skip); const list = [];
    for (let n = -1; n !== list.length;) { n = list.length; for (const p of all(map)) if (!list.includes(p.id) && p.lv <= lv && !gone.has(p.id) && name !== 'đầu' && (p.need || []).every((q) => list.includes(q))) list.push(p.id); }
    game.load({ ...S.newSave(), map, branch: map, tut: 9, shopLv: lv, unlocked: list, up: up(name === 'hết' || name === 'sân nhỏ'), decor: name === 'đầu' ? [] : S.DECOR.map((d) => d.id), money: 0, techForkChoices: { 2: 'A', 3: 'A', 4: 'A', 6: 'A', 8: 'A' } });
    out[map + ' ' + S.MAPS[map].name + ' / ' + name] = check(game.view, S, G);
  }
  return out;
}
import * as THREE from 'three';
function check(view, S, G, only1) {
  const V = view.cam.position.constructor; const items = []; const v = new V(); const sim = view.sim;
  view.world.updateMatrixWorld(true);
  const moving = new Set([...view.people.values(), ...view.cows, view.busMesh, view.tramMesh, view.planeMesh, view.ferryMesh, view.truckMesh, view.yachtMesh, ...view.bikes.filter((b) => b.b.drone).map((b) => b.g)]);
  const flat = new Set([view.floorMesh, view.roadMesh, view.homesMesh, view.decor, view.f2, ...view.zones.map((z) => z.m), ...[...view.pads.values()].map((p) => p.m)]);
  const add = (o, tag) => {
    if (only1) { // chỉ soi 1 ô mua: bỏ qua hình có khung bao nằm xa ô
      const bb = new THREE.Box3().setFromObject(o); if (bb.min.x > only1.at[0] + 2 || bb.max.x < only1.at[0] - 2 || bb.min.z > only1.at[1] + 2 || bb.max.z < only1.at[1] - 2) return;
    }
    const cells = new Map(); let n = 0; const c = new V();
    o.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || (m.material && m.material.type === 'MeshBasicMaterial')) return;
      const p = m.geometry.attributes.position; if (!p) return; const idx = m.geometry.index; const N = idx ? idx.count : p.count;
      for (let i = 0; i < N; i += 3) { // rải điểm trên từng tam giác
        const t = [0, 1, 2].map((k) => new V().fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
        if (Math.max(t[0].y, t[1].y, t[2].y) < 0.12) continue;
        const e = Math.max(t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])); const k = Math.min(60, Math.ceil(e / (G * 0.7)));
        for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { v.copy(t[0]).multiplyScalar(a / k).addScaledVector(t[1], b / k).addScaledVector(t[2], (k - a - b) / k); if (v.y < 0.12) continue; cells.set(Math.floor(v.x / G) + ',' + Math.floor(v.y / 0.4) + ',' + Math.floor(v.z / G), 1); c.add(v); n++; }
      }
    });
    if (n) items.push({ o, tag, cells, x: +(c.x / n).toFixed(1), z: +(c.z / n).toFixed(1), top: true });
  };
  for (const o of view.world.children) if (!moving.has(o) && !flat.has(o) && !o.isSprite && o.visible) add(o, 'v');
  for (const o of view.decor.children) if (!o.isSprite && o.visible) add(o, 'd');
  // Tầng 2: mọi vật đặt trên sàn tầng 2 (sàn + tường là f2.children[0], đo riêng bằng va chạm trong sim), trừ ô mua / vòng tròn
  if (view.f2 && (!only1 || only1.f === 2)) for (const o of view.f2.children) if (o !== view.f2.children[0] && !flat.has(o) && !o.isSprite && o.visible) for (const q of o === view.f2Decor ? o.children : [o]) add(q, 't2');
  if (view.homesMesh) for (const o of view.homesMesh.children) if (o.visible) add(o, 'h');
  const label = (it) => { const near = (x, z) => Math.hypot(x - it.x, z - it.z) < 1.3; const st = [...S.PADS].find((p) => sim.has(p.id) && near(p.at[0], p.at[1])); return `${it.tag}(${it.x}, ${it.z})${st ? ' ~' + st.id : ''}`; };
  // Chỗ cố ý nối liền nhau: băng chuyền – máy, các quầy bán nối dài, ống bột, hàng rào ở góc, khăn / tranh / biển trên bàn, tường
  const kin = (a, b) => {
    const belt = Object.values(view.belts); const cnt = (q) => Math.abs(q.z - S.CZ) < 0.3 && q.x > 0 && q.x < 7.6; const p = [a.o, b.o];
    if (p.some((o) => belt.includes(o)) || (cnt(a) && cnt(b)) || (a.o.name === 'fence' && b.o.name === 'fence')) return true;
    if (p.some((o) => o === view.wallMesh) && (a.tag === 'd' || b.tag === 'd' || [a, b].some((q) => q.x < S.K_X.mixer && q.z < S.BK + 1))) return true; // tranh treo tường, ống bột chạy qua tường
    if (sim.mill && [a, b].every((q) => q.z < -6.5 && q.z > -9 && q.x > -16 && q.x < -10.5)) return true; // 2 đoạn ống bột
    return a.tag !== b.tag && sim.tables.some((t) => [a, b].every((q) => Math.hypot(q.x - t.x, q.z - t.z) < 0.4)); // khăn trải bàn, đèn
  };
  const bad = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    if ((items[i].tag === 't2') !== (items[j].tag === 't2')) continue; // khác tầng
    const [a, b] = items[i].cells.size < items[j].cells.size ? [items[i], items[j]] : [items[j], items[i]]; let n = 0;
    for (const k of a.cells.keys()) if (b.cells.has(k)) n++;
    if (n > 3 && !kin(a, b)) bad.push(`${label(a)} × ${label(b)}: ${n}`);
  }
  // Mặt đường không được chạy dưới đồ vật (trừ xe, cầu, hầm, ray, máy trên nền bãi); ô mua không đè nhau, không đè đồ vật
  const segs = S.roadSegs(sim).map((q) => ({ id: q.id, r: q.ax === 'z' ? [q.c - q.w / 2, q.c + q.w / 2, q.a, q.b] : [q.a, q.b, q.c - q.w / 2, q.c + q.w / 2] }));
  const own = new Set([view.bridgeMesh, view.railMesh, ...view.slots.map((s) => s.g), view.pierMesh, ...view.world.children.filter((o) => o.name === 'tunnel')]);
  for (const it of items) if (!own.has(it.o)) for (const q of segs) {
    let n = 0; for (const k of it.cells.keys()) { const [x, y, z] = k.split(',').map(Number); if (y < 5 && (x + 0.5) * G > q.r[0] && (x + 0.5) * G < q.r[1] && (z + 0.5) * G > q.r[2] && (z + 0.5) * G < q.r[3]) n++; }
    if (n > 3 && !(it.cells.size > 3000 && q.id === 'main')) bad.push(`${label(it)} đứng trên đường ${q.id}: ${n}`);
  }
  // Ô mua: hình thoi nửa cạnh 1,15 × 1,5 xoay 45°
  const inPad = (p, x, z) => { const dx = x - p.at[0]; const dz = z - p.at[1]; return Math.abs((dx - dz) * Math.SQRT1_2) < 1.05 && Math.abs((dx + dz) * Math.SQRT1_2) < 1.4; };
  const shown = only1 ? [only1] : [...view.pads.values()].map((p) => p.pad);
  for (let i = 0; i < shown.length; i++) {
    for (let j = i + 1; j < shown.length; j++) if (Math.hypot(shown[i].at[0] - shown[j].at[0], shown[i].at[1] - shown[j].at[1]) < 2.4 && shown[i].f === shown[j].f) bad.push(`ô ${shown[i].id} × ô ${shown[j].id}`);
    for (const it of items) { let n = 0; for (const k of it.cells.keys()) { const [x, y, z] = k.split(',').map(Number); if ((shown[i].f === 2 ? y >= 11 && y < 14 : y < 3) && inPad(shown[i], (x + 0.5) * G, (z + 0.5) * G)) n++; } if (n > 6) bad.push(`ô ${shown[i].id} × ${label(it)}: ${n}`); }
  }
  return only1 ? bad.filter((t) => t.startsWith('ô ')) : bad;
}
export async function runPads(map, game = globalThis.__game) {
  const S = await import('/sim.js'); const mine = (p) => (!p.maps || p.maps.includes(map)) && !(p.noMaps || []).includes(map);
  const pads = S.PADS.filter(mine); const by = Object.fromEntries(S.PADS.map((p) => [p.id, p])); const needs = (id, t, seen = new Set()) => { if (seen.has(id)) return false; seen.add(id); return ((by[id] || {}).need || []).some((n) => n === t || needs(n, t, seen)); };
  const bad = [];
  for (let i = 0; i < pads.length; i++) for (let j = i + 1; j < pads.length; j++) { const [a, b] = [pads[i], pads[j]]; const d = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]); if (a.f === b.f && d < 2.6 && !needs(a.id, b.id) && !needs(b.id, a.id)) bad.push(`ô ${a.id} × ô ${b.id} (cách ${d.toFixed(1)})`); }
  for (const p of pads) {
    const list = []; const ok = (q) => q.id !== p.id && !needs(q.id, p.id) && q.lv <= p.lv;
    for (let n = -1; n !== list.length;) { n = list.length; for (const q of [...S.PADS, ...S.DISHES].filter(mine)) if (!list.includes(q.id) && ok(q) && (q.need || []).every((k) => list.includes(k))) list.push(q.id); }
    game.load({ ...S.newSave(), map, branch: map, tut: 9, shopLv: p.lv, unlocked: list, decor: S.DECOR.map((d) => d.id), money: 0, up: { plants: 3, music: 3, flowers: 3, sign: 3, lights: 3, flyer: 3 } });
    bad.push(...check(game.view, S, 0.2, p));
  }
  return bad;
}
