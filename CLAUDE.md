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
- `quests.js` = giao diện phần mở rộng (nhiệm vụ, thành tích, chuyên môn hoá, điều kiện lên cấp, tab Chi nhánh + cây kỹ năng chuỗi); luật nằm hết trong `sim.js`.
- Cấp tiệm lưu ở `shopLv` (bản cũ chưa có thì tính theo số ô, không hạ cấp); lên cấp cần đủ `SHOP_REQ` (số ô + sao + mục tiêu phụ).
  Bản lưu trên mây giới hạn 4000 ký tự (`firestore.rules`), simtest kiểm tra < 3500.
- Bản lưu cũ phải nạp được: chỉ thêm trường/ô/nâng cấp mới, không đổi hay xoá id đã có trong `PADS`, `UPGRADES`, `DISHES`.
- Bản đồ: trái tiệm là nông trại (ruộng, cối xay → ống bột vào máy nhào), phải là đường, giao hàng, bãi giữ xe. Vùng đi được ở `WALK` trong `sim.js`.
- `public/firebase-config.js` do `deploy.sh` sinh, không commit. Luật Firestore ở `firestore.rules`.
