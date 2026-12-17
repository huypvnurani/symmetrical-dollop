// Vẽ tiệm bằng Three.js: đọc trạng thái từ Sim mỗi khung hình, không tự quyết định luật chơi.
import * as THREE from 'three';
import * as M from './models.js';
import { FLOOR, PADS } from './sim.js';

const FONT = '800 {s}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const FLY = 0.24; // giây bay của món đồ
const COIN_MAX = 60;

// Chữ / hình vẽ trên canvas → texture
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const ctx = c.getContext('2d');
  t.userData = { redraw: (...a) => { ctx.clearRect(0, 0, w, h); draw(ctx, ...a); t.needsUpdate = true; } };
  return t;
}
const font = (ctx, s) => { ctx.font = FONT.replace('{s}', s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; };
function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#e09a12'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(x, y, r * 0.74, 0, 7); ctx.fill();
}

export class View {
  constructor(canvas, sim) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(M.C.grass);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 120);
    this.look = new THREE.Vector3(sim.player.x, 0, sim.player.z);
    s.add(new THREE.HemisphereLight(0xfff6e6, 0xc9a98a, 2.1));
    const sun = this.sun = new THREE.DirectionalLight(0xffe9c4, 2.2); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    s.add(sun, sun.target);

    // Món đồ: mỗi loại 1 InstancedMesh
    this.inst = {};
    for (const [k, g] of Object.entries(M.itemGeos())) {
      const m = new THREE.InstancedMesh(g, M.mat, k === 'coin' ? 700 : 260);
      m.castShadow = true; m.frustumCulled = false; m.count = 0; s.add(m); this.inst[k] = m;
    }
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.up = new THREE.Vector3(0, 1, 0);

    // Mũi tên hướng dẫn
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 4), new THREE.MeshLambertMaterial({ color: 0xffc22e, emissive: 0x8a5a00 }));
    this.arrow.rotation.x = Math.PI; this.arrow.castShadow = true; s.add(this.arrow);
    // Vòng dưới chân người chơi
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
    this.ring.rotation.x = -Math.PI / 2; s.add(this.ring);

    this.bubbleTex = {};
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); this.bubble.renderOrder = 10; this.bubble.center.set(0.5, 0); s.add(this.bubble);
    this.setSim(sim);
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  // Dựng lại toàn cảnh theo tiến trình (lúc mở game hoặc nạp bản lưu khác)
  setSim(sim) {
    this.sim = sim;
    if (this.world) this.scene.remove(this.world);
    const w = this.world = new THREE.Group(); this.scene.add(w);
    this.people = new Map(); this.fly = []; this.pads = new Map(); this.pops = []; this.zones = []; this.hidden = new Map(); this.time = 0;
    const put = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; w.add(o); return o; };
    this.put = put;

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshLambertMaterial({ color: M.C.grass }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.14; ground.receiveShadow = true; w.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 160), new THREE.MeshLambertMaterial({ color: M.C.path }));
    path.rotation.x = -Math.PI / 2; path.position.set(16, -0.13, 0); path.receiveShadow = true; w.add(path);
    const step = new M.Build().box(2, 0.12, 4, M.C.path, 13, -0.14, 2.4).mesh(false); w.add(step);
    w.add(M.floor(FLOOR.x0, FLOOR.x1, FLOOR.z0, FLOOR.z1, -2), M.walls());
    put(M.fence(8.6), 11.9, -4.4, Math.PI / 2); put(M.fence(4), 11.9, 6.3, Math.PI / 2);
    put(M.plant(1.1), 11.2, 0.7); put(M.plant(1.1), 11.2, 4.4); put(M.plant(), -9.3, 7.6); put(M.plant(0.9), 11.2, -8.2);
    for (const [x, z, s] of [[21, -8, 1.5], [22, 3, 1.2], [21, 13, 1.6], [-14, 2, 1.5], [-13.5, 12, 1.3], [-4, 19, 1.4], [5, 20, 1.2], [4, -13, 1.6], [-8, -13, 1.3]]) put(M.tree(s), x, z, x);

    this.hook = put(M.mixer(), sim.mixer.box[0], sim.mixer.box[1]).userData.hook;
    put(M.prep(), sim.prep.box[0], sim.prep.box[1]);
    put(M.counter(), sim.counter.box[0], sim.counter.box[1]);
    put(M.bin(), sim.bin.box[0], sim.bin.box[1]);
    for (const st of [sim.mixer, sim.prep, sim.counter]) this.zone(st);
    this.ovens = []; sim.ovens.slice(0, 1).forEach((o) => this.addOven(o));
    put(M.table(), sim.tables[0].x, sim.tables[0].z);
    this.belts = {};
    for (const id of sim.unlocked) this.addUnlocked(id, false);
    if (!sim.has('yard')) this.edge = put(M.fence(22), 1, FLOOR.z1 - 0.1);
    this.syncPads();
    this.look.set(sim.player.x, 0, sim.player.z);
  }

  zone(st) { // viền nét đứt: chỗ đứng để làm việc
    const geo = new THREE.BufferGeometry(); const pts = [];
    for (let i = 0; i < 14; i++) for (const k of [0, 0.6]) { const a = (i + k) / 14 * Math.PI * 2; for (const rr of [0.86, 0.95]) pts.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); }
    const idx = []; for (let i = 0; i < 14; i++) { const o = i * 4; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    this.put(m, st.zone.x, st.zone.z).position.y = 0.015; this.zones.push({ m, st });
  }
  addOven(o) { const g = this.put(M.oven(), o.box[0], o.box[1]); this.ovens.push({ g, o }); this.zone(o); return g; }

  addUnlocked(id, anim = true) {
    const sim = this.sim; let o = null;
    if (id.startsWith('table')) { const t = sim.tables.find((q) => q.id === id); o = this.put(M.table(), t.x, t.z); }
    else if (id === 'oven2') o = this.addOven(sim.ovens[1]);
    else if (id === 'belt1') { o = this.put(M.belt(2.1), -3.9, -6); this.belts.belt1 = o; }
    else if (id === 'belt2') this.makeBelt2();
    else if (id === 'yard') {
      o = this.put(M.floor(FLOOR.x0, FLOOR.x1, FLOOR.z1, FLOOR.yardZ1, 'yard'), 0, 0);
      if (this.edge) { this.world.remove(this.edge); this.edge = null; }
      this.put(M.fence(22), 1, FLOOR.yardZ1 - 0.1); this.put(M.fence(5.4), -9.9, 11.3, Math.PI / 2); this.put(M.fence(5.4), 11.9, 11.3, Math.PI / 2);
      this.put(M.plant(1.2), -9.2, 13.3); this.put(M.plant(1.2), 11.2, 13.3);
    }
    if (id === 'oven2' && this.belts.belt2) this.makeBelt2();
    if (o && anim) this.pops.push({ o, t: 0 });
  }
  makeBelt2() {
    if (this.belts.belt2) this.world.remove(this.belts.belt2);
    const x1 = this.sim.ovens[this.sim.ovens.length - 1].x - 0.9; const x0 = -1;
    this.belts.belt2 = this.put(M.belt(x1 - x0), (x0 + x1) / 2, -7.6);
  }

  // ---------- ô mở khoá ----------
  syncPads() {
    const open = new Set(this.sim.openPads().map((p) => p.id));
    for (const [id, p] of this.pads) if (!open.has(id)) { this.world.remove(p.m); p.tex.dispose(); this.pads.delete(id); }
    for (const pad of PADS) {
      if (!open.has(pad.id) || this.pads.has(pad.id)) continue;
      const tex = canvasTex(256, 256, (ctx, left, k) => {
        ctx.fillStyle = 'rgba(58,32,24,.72)'; ctx.beginPath(); ctx.roundRect(14, 14, 228, 228, 44); ctx.fill();
        if (k > 0) { ctx.save(); ctx.clip(); ctx.fillStyle = '#3f9a52'; ctx.fillRect(14, 242 - 228 * k, 228, 228 * k); ctx.restore(); }
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.setLineDash([34, 20]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; let size = 42; font(ctx, size);
        while (ctx.measureText(pad.name).width > 200) font(ctx, --size);
        ctx.fillText(pad.name, 128, 92);
        font(ctx, 60); const tw = ctx.measureText(left).width; coinIcon(ctx, 128 - tw / 2 - 8, 158, 25); ctx.fillText(left, 128 + 24, 161);
      });
      // Xoay 45° để chữ thẳng với màn hình
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.set(-Math.PI / 2, 0, Math.PI / 4); m.position.set(pad.at[0], 0.03, pad.at[1]); this.world.add(m);
      this.pads.set(pad.id, { m, tex, pad, shown: null });
    }
  }

  // ---------- sự kiện từ Sim ----------
  event(e) {
    if (e.type === 'move') {
      const pend = e.to.id || e.to.max ? e.to : null;
      if (this.fly.length < 120) { this.fly.push({ item: e.item, a: this.spot(e.from, e.item, 1), to: e.to, t: 0, pend }); if (pend) this.hidden.set(pend, (this.hidden.get(pend) || 0) + 1); }
    } else if (e.type === 'coin' || e.type === 'pay') {
      if (this.fly.length < 120) this.fly.push({ item: 'coin', a: this.spot(e.from, 'coin', 0), to: e.to, t: 0, coin: true });
    } else if (e.type === 'unlock') { this.addUnlocked(e.id); this.syncPads(); }
  }
  // Vị trí đỉnh chồng (người hoặc kệ); extra = số món tính thêm
  spot(o, item, extra) {
    const v = new THREE.Vector3();
    if (o.max) return this.slot(o, Math.max(0, o.n - 1 + extra), v);
    if (o.kind) {
      if (item === 'coin') return v.set(o.x, 0.9, o.z);
      return v.set(o.x + Math.sin(o.dir) * 0.5, 0.72 + Math.max(0, o.n - 1 + extra) * M.ITEM_H[item], o.z + Math.cos(o.dir) * 0.5);
    }
    return v.set(o.x, o.y || 0, o.z);
  }
  slot(p, i, v) {
    const c = p.cols; const k = i % (c * c); const h = M.ITEM_H[p.item];
    const gap = p.item === 'dough' ? 0.52 : 0.8;
    // quầy: 2 cột ngang; khay bột: 2×2
    if (p.item === 'pizza' && c === 2) return v.set(p.x - 0.42 + (i % 2) * 0.82, p.y + Math.floor(i / 2) * h, p.z);
    return v.set(p.x + (k % c - (c - 1) / 2) * gap, p.y + Math.floor(i / (c * c)) * h, p.z + (Math.floor(k / c) - (c - 1) / 2) * gap);
  }
  item(kind, x, y, z, ry = 0, s = 1) {
    const m = this.inst[kind]; if (m.count >= m.instanceMatrix.count) return;
    this.q.setFromAxisAngle(this.up, ry); this.one.setScalar(s);
    m.setMatrixAt(m.count++, this.m4.compose(this.v.set(x, y, z), this.q, this.one));
  }

  // ---------- khung hình ----------
  render(dt) {
    const sim = this.sim; this.time += dt; const t = this.time;
    for (const m of Object.values(this.inst)) m.count = 0;

    // Đồ đang bay
    for (const f of this.fly) {
      f.t += dt / FLY; const k = Math.min(1, f.t); const b = this.spot(f.to, f.item, 0);
      this.item(f.item, f.a.x + (b.x - f.a.x) * k, f.a.y + (b.y - f.a.y) * k + Math.sin(k * Math.PI) * 0.9, f.a.z + (b.z - f.a.z) * k, k * 3, f.coin ? 1.1 - k * 0.4 : 1);
      if (f.t >= 1 && f.pend) { const n = this.hidden.get(f.pend) - 1; if (n > 0) this.hidden.set(f.pend, n); else this.hidden.delete(f.pend); }
    }
    this.fly = this.fly.filter((f) => f.t < 1);

    // Chồng đồ trên kệ
    const v = new THREE.Vector3();
    for (const p of [sim.mixer.out, sim.prep.in, sim.prep.out, sim.counter.in, ...sim.ovens.flatMap((o) => [o.in, o.out])]) {
      const n = p.n - (this.hidden.get(p) || 0);
      for (let i = 0; i < n; i++) { this.slot(p, i, v); this.item(p.item, v.x, v.y, v.z, i * 1.3); }
    }
    for (const b of sim.belts.belt1) this.item(b.item, b.x, 0.86, -6);
    for (const b of sim.belts.belt2) this.item(b.item, b.x, 0.86, -7.6, b.x);
    for (const tb of sim.tables) for (const s of tb.seats) {
      if (s.food) this.item('pizza', tb.x + s.dx * 0.4, 0.86, tb.z + s.dz * 0.4, s.dx, 0.78);
      if (s.trash) this.item('trash', tb.x + s.dx * 0.4, 0.86, tb.z + s.dz * 0.4, s.dz * 2, 0.85);
    }
    for (const c of sim.cashPiles) {
      const n = Math.min(COIN_MAX, Math.ceil(c.n / Math.max(1, sim.price / 5)));
      for (let i = 0; i < n; i++) { const k = i % 4; this.item('coin', c.x + (k % 2 - 0.5) * 0.46, Math.floor(i / 4) * M.ITEM_H.coin, c.z + ((k >> 1) - 0.5) * 0.46, i); }
    }

    this.drawPeople(dt, t);
    for (const m of Object.values(this.inst)) m.instanceMatrix.needsUpdate = true;

    // Máy móc
    if (sim.mixer.on) this.hook.rotation.y += dt * 9;
    for (const { g, o } of this.ovens) g.userData.mouth.material.color.setHex(o.on ? 0xff7a1f : 0x3a1a12).multiplyScalar(o.on ? 0.85 + Math.sin(t * 11) * 0.15 : 1);
    for (const b of Object.values(this.belts)) b.userData.tick(t);
    for (const p of this.pops) { p.t += dt / 0.4; const k = Math.min(1, p.t); p.o.scale.setScalar(1 + Math.sin(k * Math.PI * 1.5) * 0.18 * (1 - k) - (1 - k) ** 3 * 0.7); if (k === 1) p.o.scale.setScalar(1); }
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const { m, st } of this.zones) { const on = sim.inZone(sim.player, st); m.material.color.setHex(on ? 0xffc22e : 0xffffff); if (on) m.rotation.y += dt; }

    // Ô mở khoá
    for (const [id, p] of this.pads) {
      const paid = sim.paid[id] || 0;
      if (p.shown !== paid) { p.shown = paid; p.tex.userData.redraw(String(p.pad.cost - paid), paid / p.pad.cost); }
      p.m.scale.setScalar(sim.activePad === id ? 1.1 : sim.money >= p.pad.cost - paid ? 1 + Math.sin(t * 5) * 0.035 : 0.94);
      p.m.material.opacity = sim.activePad === id || sim.money >= p.pad.cost - paid ? 1 : 0.72;
    }

    // Bong bóng gọi món của khách đứng đầu
    const head = sim.queue[0]; const show = head && head.ready;
    this.bubble.visible = !!show;
    if (show) {
      const key = head.noSeat ? 'full' : String(head.want - head.got);
      this.bubble.material.map = this.bubbleTex[key] ||= this.makeBubble(key); this.bubble.material.needsUpdate = this.bubbleKey !== key; this.bubbleKey = key;
      this.bubble.position.set(head.x, 1.75, head.z); this.bubble.scale.set(key === 'full' ? 2.3 : 1.7, 1.06, 1);
    }

    // Mũi tên
    const h = sim.hint(); this.arrow.visible = !!h && h.x != null;
    if (this.arrow.visible) { this.arrow.position.set(h.x, 0.75 + Math.abs(Math.sin(t * 4)) * 0.4, h.z); this.arrow.rotation.y = t * 2; }

    const p = sim.player; this.ring.position.set(p.x, 0.02, p.z);
    this.look.lerp(v.set(p.x, 0, p.z), 1 - Math.exp(-dt * 7));
    this.cam.position.set(this.look.x + 30, 33, this.look.z + 30); this.cam.lookAt(this.look.x, 0.4, this.look.z);
    this.sun.position.set(this.look.x - 7, 17, this.look.z + 8); this.sun.target.position.copy(this.look);
    this.renderer.render(this.scene, this.cam);
  }

  makeBubble(key) {
    const full = key === 'full'; const w = full ? 278 : 206;
    const t = canvasTex(w, 128, (ctx) => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(4, 4, w - 8, 94, 34); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w / 2 - 16, 94); ctx.lineTo(w / 2, 124); ctx.lineTo(w / 2 + 16, 94); ctx.fill();
      if (full) { ctx.fillStyle = '#d9432f'; font(ctx, 46); ctx.fillText('Hết bàn!', w / 2, 53); return; }
      for (const [r, c] of [[36, '#d9963f'], [29, '#ffcf4d']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(64, 51, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#a8281c'; for (const [x, y] of [[54, 40], [76, 46], [62, 64]]) { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#3a2018'; font(ctx, 62); ctx.fillText(key, 148, 54);
    });
    t.userData.redraw(); return t;
  }

  drawPeople(dt, t) {
    const sim = this.sim; const seen = new Set();
    for (const a of [sim.player, ...sim.staff, ...sim.customers]) {
      seen.add(a.id);
      let g = this.people.get(a.id);
      if (!g) { g = M.person(a.kind, a.seed); g.rotation.y = a.dir; this.world.add(g); this.people.set(a.id, g); g.userData.ph = a.seed * 9; g.userData.lean = 0; }
      const u = g.userData; const sit = a.state === 'eat';
      let d = a.dir - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 14);
      if (a.moving) u.ph += dt * sim.speedOf(a) * 2.9;
      const sw = a.moving ? Math.sin(u.ph) * 0.75 : 0;
      g.position.set(a.x, sit ? 0.13 : a.moving ? Math.abs(Math.cos(u.ph)) * 0.06 : 0, a.z);
      const work = !a.moving && ((a.kind === 'player' && ((sim.prep.on && sim.inZone(a, sim.prep)) || (sim.mixer.on && sim.inZone(a, sim.mixer)))) || a.busy);
      u.legs[0].rotation.x = sit ? -1.45 : sw; u.legs[1].rotation.x = sit ? -1.45 : -sw;
      const carry = a.n > 0;
      u.arms[0].rotation.x = carry ? -1.35 : sit || work ? -1.1 + Math.sin(t * 9 + u.ph) * 0.35 : -sw;
      u.arms[1].rotation.x = carry ? -1.35 : sit || work ? -1.1 - Math.sin(t * 9 + u.ph) * 0.35 : sw;
      // Chồng đồ trên tay: càng cao càng ngả về sau khi chạy
      if (carry) {
        u.lean += ((a.moving ? 1 : 0) - u.lean) * Math.min(1, dt * 6);
        const n = a.n - (this.hidden.get(a) || 0); const s = Math.sin(g.rotation.y); const c = Math.cos(g.rotation.y); const h = M.ITEM_H[a.item];
        for (let i = 0; i < n; i++) {
          const y = i * h; const back = 0.5 - u.lean * y * y * 0.07 + (a.moving ? Math.sin(u.ph * 2 - i * 0.2) * 0.01 * i : 0);
          this.item(a.item, a.x + s * back, 0.72 + y + g.position.y, a.z + c * back, g.rotation.y + i * 0.4);
        }
      } else u.lean = 0;
    }
    for (const [id, g] of this.people) if (!seen.has(id)) { this.world.remove(g); g.traverse((o) => o.geometry?.dispose()); this.people.delete(id); }
  }

  resize() {
    const w = innerWidth; const h = innerHeight; this.renderer.setSize(w, h, false);
    const a = w / h; const half = a < 1 ? Math.max(6.2, 8.2 * a) : 8 * a; // dọc: giữ bề ngang ~12m
    this.cam.left = -half; this.cam.right = half; this.cam.top = half / a; this.cam.bottom = -half / a; this.cam.updateProjectionMatrix();
    const r = Math.max(half, half / a) + 5; const c = this.sun.shadow.camera;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  }
}
