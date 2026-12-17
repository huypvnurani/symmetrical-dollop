# YuhPizza – Tiệm pizza của tôi

PWA tĩnh theo chuẩn Yuh App — đọc `STANDARD.md` trước khi sửa.

- Sửa code trong `public/`; `dist/` do `deploy.sh` sinh ra.
- Tailwind Play CDN + JS module thuần; không thêm bước build.
- Giữ nguyên cơ chế chặn zoom (viewport + `base.css` + `nozoom.js`).
- Thêm file mới → thêm vào `SHELL` trong `public/sw.js`.
- Deploy: `./deploy.sh` (Firebase project `yuhpizza`).
- Không dùng emoji làm icon: nút dùng SVG inline, hình trong game vẽ bằng code (`models.js`, canvas trong `view.js`).
- `sim.js` = luật chơi (không đụng DOM/Three.js), `view.js` + `models.js` = hình 3D, `app.js` = điều khiển + giao diện,
  `cloud.js` = Firestore `saves/{mã tiệm}`, `sound.js` = âm thanh. Đổi giá/tốc độ xong chạy `node tools/simtest.mjs 45` để bot chơi thử.
- `public/firebase-config.js` do `deploy.sh` sinh, không commit. Luật Firestore ở `firestore.rules`.
