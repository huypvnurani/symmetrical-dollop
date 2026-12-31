# YuhPizza – Tiệm pizza của tôi

PWA tĩnh theo chuẩn Yuh App — đọc `STANDARD.md` trước khi sửa.
Tài liệu game ở `docs/` (bắt đầu từ `docs/README.md`; bản đồ code ở `docs/09-ban-do-code.md`). Thêm tính năng thì cập nhật file chủ đề tương ứng trong `docs/`.

- Sửa code trong `public/`; `dist/` do `deploy.sh` sinh ra.
- Tailwind Play CDN + JS module thuần; không thêm bước build.
- Giữ nguyên cơ chế chặn zoom (viewport + `base.css` + `nozoom.js`).
- Thêm file mới → thêm vào `SHELL` trong `public/sw.js`.
- Deploy: `./deploy.sh` (Firebase project `yuhpizza`).
- Không dùng emoji làm icon: nút dùng SVG inline, hình trong game vẽ bằng code (`models.js`, canvas trong `view.js`).
- `sim.js` = luật chơi (không đụng DOM/Three.js), `view.js` + `models.js` = hình 3D, `app.js` = điều khiển + giao diện,
  `cloud.js` = Firestore `saves/{mã tiệm}` + bảng xếp hạng `board/{SHA-256 của mã}` (giao diện ở `board.js`), `sound.js` = âm thanh. Đổi giá/tốc độ xong chạy `node tools/simtest.mjs 45` để bot chơi thử.
- `quests.js` = giao diện phần mở rộng (nhiệm vụ, thành tích, chuyên môn hoá, điều kiện lên cấp, bảng Chi nhánh riêng + cây kỹ năng chuỗi); luật nằm hết trong `sim.js`.
- Cấp tiệm lưu ở `shopLv` (bản cũ chưa có thì tính theo số ô, không hạ cấp); lên cấp cần đủ `SHOP_REQ` (số ô + sao + mục tiêu phụ).
  Bản lưu trên mây giới hạn 4000 ký tự (`firestore.rules`), simtest kiểm tra < 3500.
- Bản lưu cũ phải nạp được: chỉ thêm trường/ô/nâng cấp mới, không đổi hay xoá id đã có trong `PADS`, `UPGRADES`, `DISHES`.
- Bản đồ: trái tiệm là nông trại (ruộng, cối xay → ống bột vào máy nhào), phải là đường, giao hàng, bãi giữ xe. Vùng đi được của khách và nhân viên ở `WALK` trong `sim.js`; người chơi đi tự do theo `roam()` (không xuyên tường/nhà, luật qua đường + cầu / hầm đi bộ, không xuống sông; cầu qua sông chỉ cho xe).
- Mọi mặt đường khai báo ở `roadSegs` trong `sim.js`, vẽ bằng `M.roads`; không vẽ đường riêng lẻ. Dời / thêm item xong chạy `node tools/reachcheck.mjs` và `tools/layoutcheck.js` (Console trình duyệt).
- Nguyên liệu: 4 ruộng dùng chung (`FIELD_Z`, đổi cây ở biển báo đầu ruộng: lúa / cà chua / cỏ), máy ép sốt (`sauceM`), chuồng bò → phô mai,
  kho lạnh + xe tải (đường đất phía nam nông trại) → đồ lạnh, tất cả chở về Tủ đệm (`rack`) cạnh bàn topping. Chưa có nguồn thì nguyên liệu mua sẵn, không giới hạn.
  Khách gọi nhiều loại bánh (`SKUS`, `pickSkus`/`sellSkus`); hết nguyên liệu thì loại đó "hết hàng". `this.press` là bộ đếm "lên báo", không phải máy ép.
- Chi nhánh có 5 bản đồ (`MAPS`, lưu ở `map`; bản cũ chưa có thì suy từ `branch`): Phố thường, Phố cổ (khách đông, xe đẩy pizza; xe cộ như mọi bản đồ), Bãi biển (du thuyền VIP),
  Phố đêm (ngày/đêm), Đồi thông (lò sưởi). Ô/món riêng bản đồ dùng `maps` / `noMaps`.
- Tầng 2 (VIP Lounge & Skybar, `docs/13-tang-2.md`): luật ở `sim.js` (mọi thứ thuộc tầng 2 có `f: 2`, lưới `grid2`), hình ở `floor2.js`, giá ô = `cost × F2_K × hệ số chi nhánh` qua `sim.costOf(pad)` — đừng đọc thẳng `pad.cost`.
- `public/firebase-config.js` do `deploy.sh` sinh, không commit. Luật Firestore ở `firestore.rules`.
