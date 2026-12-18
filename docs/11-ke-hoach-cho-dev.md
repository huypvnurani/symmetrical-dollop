# 11. Kế hoạch mở rộng cho đội phát triển

Tài liệu này chuyển bộ góp ý gameplay thành việc có thể triển khai. Mục tiêu: tăng cảm giác “có việc để làm” ở cuối chi nhánh, làm vòng chơi lại sâu hơn, và giữ game dễ đọc trên điện thoại.

## 0. Bối cảnh nhanh (để dev nắm đúng game)

- Game: idle tycoon 3D, web/PWA, chạy tại https://yuhpizza.web.app.
- Vòng chơi: làm tay → tự động hoá → mở rộng → mở chi nhánh mới (reset nhánh, giữ tiến trình meta).
- Code chính:
  - `public/sim.js`: toàn bộ luật chơi (không đụng DOM/Three.js).
  - `public/quests.js`: UI nhiệm vụ/hợp đồng/thành tích/chuyên môn/cây kỹ năng/nhập nguyên liệu.
  - `public/app.js`: điều khiển, HUD, mở bảng, nối sự kiện Sim ↔ UI.
  - `public/view.js` + `public/models.js`: hiển thị 3D.
  - `public/cloud.js`: lưu Firestore `saves/{mã tiệm}`.
  - `public/sw.js`: danh sách file cache (`SHELL`) — thêm file mới phải cập nhật.
  - `docs/`: tài liệu game; đổi tính năng phải cập nhật file chủ đề tương ứng.
- Ràng buộc bắt buộc:
  - Không đổi/xoá id đã có trong `PADS`, `UPGRADES`, `DISHES`, `SKUS` (bản lưu cũ phải nạp được).
  - Chỉ thêm trường/ô/nâng cấp mới; có mặc định an toàn khi field thiếu.
  - Save cloud giới hạn 4000 ký tự (`firestore.rules`); bot/simtest kiểm tra save < 3500.
  - Không thêm bước build (Tailwind Play CDN + JS module thuần).
  - Không dùng emoji làm icon; icon dùng SVG inline.
  - Giữ cơ chế chống zoom (viewport + `base.css` + `nozoom.js`).

## 1. Mục tiêu ưu tiên

| Ưu tiên | Mục tiêu | KPI gợi ý |
|---|---|---|
| P0 | Cuối chi nhánh không bị “chờ tiền” | Người chơi có mục tiêu chủ động mỗi 2–4 phút; thời gian từ “gần đủ ô” tới “đủ điều kiện mở chi nhánh” giảm nhưng vẫn có thử thách |
| P0 | Người chơi hiểu vì sao khách từ xe ghé/không ghé | Không còn cảm giác trạm xe “vô dụng”; vẫn không lộ % chính xác |
| P1 | Chơi lại (mở chi nhánh mới) có lựa chọn khác nhau | Mỗi lần mở chi nhánh chọn được hướng nâng khác; có lý do quay lại bản đồ |
| P1 | Chuỗi cung ứng sâu hơn nhưng không rối mobile | Tối đa 1 chuỗi đặc sản/bản đồ; mọi nguyên liệu vẫn đổ về Tủ đệm + có Nhập gấp |
| P2 | Mục tiêu dài hạn & kiếm tiền opt-in | Có lý do quay lại ngày/tuần; monetization không chặn tiến trình |

## 2. Backlog đề xuất

### P0-A. Nhịp cuối chi nhánh: “Hợp đồng quản lý ca”

> **Đã làm** (xem `docs/06`): 4 loại (VIP, giao nhanh, giữ 4,8 sao, không hết hàng), hạn 4 phút, thưởng ≈ 75 giây thu nhập. Simtest 45 phút: 3–4 hợp đồng ca trong ~13 phút cuối nhánh.

**Vấn đề:** Khi đã mở gần hết ô, người chơi chỉ chờ xu để nâng cấp/mở chi nhánh.

**Giải pháp:** Khi tiệm đạt ngưỡng cuối nhánh (đề xuất: `shopLv >= 5` hoặc mở >= 80% ô của bản đồ), thay 1 slot hợp đồng thường bằng hợp đồng lớn 3–5 phút.

**Ví dụ hợp đồng (chọn 1–2 cái để làm trước):**
- Phục vụ 20 khách VIP trong 4 phút.
- Giữ >= 4.8 sao liên tục 90 giây.
- Giao 10 đơn không trễ (hoặc trong 40 giây).
- Không để Tủ đệm hết hàng trong 3 phút.

**Phạm vi code:**
- `public/sim.js`: thêm loại contract mới (có `ttl`/điều kiện thời gian), chọn contract theo giai đoạn cuối nhánh, tính thưởng.
- `public/quests.js`: hiển thị timer/tiến độ hợp đồng lớn.
- `public/app.js`: toast khi nhận/thất bại (dùng hệ toast hiện có).

**Acceptance criteria:**
- Hợp đồng lớn chỉ xuất hiện ở cuối nhánh, không phá hợp đồng đầu game.
- Thưởng đủ đáng để rút ngắn “chờ xu” nhưng không vượt trần điểm thương hiệu của chi nhánh.
- Bản lưu cũ không có field mới vẫn chạy (contract mặc định như cũ).

**Lưu ý cân bằng:** thưởng nên theo `mult` và quy mô chi nhánh; không cho thưởng lặp vô hạn quá nhanh.

---

### P0-B. Phản hồi “khách ghé trạm” (ẩn số nhưng có lý do)

> **Đã làm** (xem `docs/04`): chip 10 giây mỗi khi xe tới trạm. Chưa có lý do thời tiết vì thời tiết không ảnh hưởng tỉ lệ ghé trạm (chỉ ảnh hưởng khách đi bộ).

**Vấn đề:** Tỉ lệ khách xuống xe ghé tiệm bị ảnh hưởng bởi sao, quảng cáo, trang trí, hàng dài nhưng người chơi không thấy.

**Giải pháp:** Hiển thị trạng thái mơ hồ 3 mức tại HUD/trạm: `Vắng / Vừa / Đông` + tối đa 2 lý do ngắn.

**Ví dụ lý do:**
- `Sao cao` / `Sao thấp`
- `Hàng đang dài`
- `Quảng cáo ở trạm tốt`
- `Trời mưa` / `Nắng đẹp`

**Phạm vi code:**
- `public/sim.js`: expose hàm/field tính “mức ghé” (enum 0–2) và lý do chính; không lộ %.
- `public/app.js`: chip nhỏ gần HUD hoặc panel xe/trạm.
- `public/view.js` (tuỳ chọn): icon nhỏ ở bảng trạm.

**Acceptance criteria:**
- Không hiển thị phần trăm.
- Khi nâng `stopAd` hoặc sao thay đổi rõ, trạng thái có thể đổi sau vài chuyến.
- Người chơi biết được “hàng dài làm khách ngại ghé”.

---

### P0-C. Huy hiệu hoàn hảo trước khi mở chi nhánh

> **Đã làm** (xem `docs/06`): 3 huy hiệu, thưởng xu (chốt câu hỏi 6.2 theo hướng xu, không cộng Điểm Thương Hiệu).

**Vấn đề:** Đạt trần điểm thương hiệu sớm khiến cuối nhánh mất mục tiêu.

**Giải pháp:** Thêm 2–3 huy hiệu tuỳ chọn cho chi nhánh hiện tại. Mỗi huy hiệu cho thưởng nhỏ **nhưng không vượt trần điểm thương hiệu** (hoặc cho xu/thưởng trang trí). Ưu tiên phần thưởng xu/buff tạm để không phá kinh tế meta.

**Ví dụ:**
- Không để hết hàng nguyên liệu 3 phút.
- Phục vụ kịp 1 đoàn khách/du thuyền.
- Làm nhà phê bình hài lòng.

**Phạm vi code:**
- `public/sim.js`: theo dõi cờ huy hiệu theo chi nhánh (reset khi mở chi nhánh), thưởng một lần.
- `public/quests.js`: hiển thị trong tab Chi nhánh / mục tiêu.

**Acceptance criteria:**
- Không làm người chơi bắt buộc phải đạt huy hiệu mới mở chi nhánh.
- Không vượt `brandCap`.

---

### P1-A. Mở rộng cây kỹ năng chuỗi

> **Đã làm** (xem `docs/07`): thêm 6 kỹ năng (Sổ tay chi nhánh, Bếp ổn định, Thợ sửa lành nghề, Khách quen, Tiếng lành đồn xa, Hậu cần tốt), giao diện chia 4 nhánh. Nhánh Chuỗi chọn hướng tăng tiền gửi về.

**Vấn đề:** Cây kỹ năng mới có 5 kỹ năng, chưa đủ chiều sâu chơi lại.

**Giải pháp:** Thêm 6–8 node, chia 4 nhánh nhỏ, giữ UI đọc nhanh.

| Nhánh | Node gợi ý | Hiệu quả |
|---|---|---|
| Mở đầu | Sổ tay chi nhánh | Mở sẵn 1 ô cơ bản tuỳ bản đồ |
| Vận hành | Bếp ổn định | Giảm tần suất/tác động sự cố lò/ống/cối |
| Thương hiệu | Khách quen | +nhẹ độ vui khởi điểm hoặc giảm phạt chờ |
| Chuỗi | Hậu cần tốt | Tăng nhẹ tiền gửi về từ chi nhánh cũ / giảm nhẹ mục tiêu xu nhánh sau (chọn 1) |

**Phạm vi code:**
- `public/sim.js`: mở rộng `META`, áp dụng hiệu quả trong constructor/reset/logic liên quan.
- `public/quests.js`: render node mới.
- `docs/07-mo-chi-nhanh-moi.md`: cập nhật danh sách kỹ năng.

**Ràng buộc:** không làm node bắt buộc mua tuần tự quá dài; chi phí tính bằng Điểm Thương Hiệu.

---

### P1-B. Tinh thông bản đồ

> **Đã làm** (xem `docs/07`): 5 kỹ năng tinh thông (1 cho mỗi bản đồ, 5 điểm), mở sau khi hoàn thành chi nhánh ở bản đồ đó; lưu `mapsDone`.

**Vấn đề:** 5 bản đồ có luật riêng nhưng chưa tạo lý do “mastery”.

**Giải pháp:** 1 node/kỹ năng nhỏ cho từng bản đồ, mở khi đã hoàn thành chi nhánh ở bản đồ đó (hoặc mua sau khi hoàn thành).

**Ví dụ:**
- Phố cổ: khách mang đi kiên nhẫn hơn.
- Bãi biển: boa VIP từ du thuyền +10%.
- Phố đêm: buff boa ban đêm tăng nhẹ.
- Đồi thông: lò sưởi hiệu quả rộng hơn.

**Phạm vi code:** `sim.js` (theo `map`), `quests.js`, `docs/07`.

**Lưu ý:** chỉ buff nhẹ, không phá đặc trưng bản đồ.

---

### P1-C. Chuỗi cung ứng đặc sản (không thêm rối)

> **Đã làm** (xem `docs/03`): chế độ ruộng Nấm chỉ ở Đồi thông, nguyên liệu `mush` vào Tủ đệm (thêm ở cuối `ING_IDS`), chỉ pizza nấm rừng cần, có Nhập gấp; nguồn = có ruộng đang trồng nấm (`ingOwn`). Không thêm ô/máy mới.

**Vấn đề:** Muốn thêm chiều sâu chuỗi cung ứng nhưng màn hình mobile đã chật.

**Quyết định thiết kế:**
- **Không** thêm heo/cá/nấm như 3 chuỗi vật lý toàn cục.
- Chỉ thêm **1 chuỗi đặc sản theo bản đồ**, ưu tiên Đồi thông (nấm) vì đã có món nấm rừng.
- Tái dùng hạ tầng: ruộng đổi cây / ô nhỏ gần ruộng + đi vào **Tủ đệm** + có **Nhập gấp**.

**MVP đề xuất (Đồi thông):**
- Thêm chế độ ruộng `Nấm` (hoặc 1 ô nấm nhỏ) chỉ có ý nghĩa ở Đồi thông / khi có món nấm.
- Nấm vào Tủ đệm như nguyên liệu `mushroom` (tên hiển thị “Nấm”), chỉ dùng cho SKU nấm rừng.
- Khi chưa có nguồn: vẫn cho nhập gấp.

**Phạm vi code:**
- `public/sim.js`: `CROPS`/`INGS`/`SKUS`/luật rack/import; cần mặc định tương thích save cũ.
- `public/quests.js`: hiển thị nguyên liệu mới.
- `public/view.js` + `public/models.js`: hình nấm/biển báo.
- `docs/03-chuoi-cung-ung.md`, `docs/07-mo-chi-nhanh-moi.md`.

**Acceptance criteria:**
- Không thêm quá 1 nguồn vật lý mới.
- Không bắt người chơi học chuỗi mới ở bản đồ không liên quan.
- Save cũ load bình thường.

---

### P2-A. Sự kiện tuần/mùa

> **Đã làm** (xem `docs/05`): 4 sự kiện xoay theo tuần, mỗi cái 1 modifier + 1 mục tiêu tuần thưởng xu.

**Vấn đề:** Thiếu mục tiêu dài hạn.

**MVP không cần backend mới:**
- Lịch sự kiện theo ngày/tuần cố định trong code (xoay theo thời gian thực).
- Modifier nhỏ: boa đêm, khách VIP, giá đồ lạnh, thưởng hợp đồng.
- Phần thưởng: xu, huy hiệu hồ sơ, hoặc điểm thương hiệu nhỏ (cẩn thận trần).

**Phạm vi:** `sim.js` (modifier), `app.js/quests.js` (banner nhỏ), `docs/05-su-kien.md`.

---

### P2-B. Hồ sơ tiệm + chia sẻ mã tiệm

> **Đã làm** (xem `docs/08`): màn Hồ sơ trong menu, xem hồ sơ tiệm bạn theo mã (chỉ đọc). Không đổi `firestore.rules`. Còn hạn chế: mã tiệm vừa để xem vừa để mở tiệm.

**MVP:**
- Màn “Hồ sơ”: tổng bánh, tổng doanh thu, chi nhánh cao nhất, bản đồ đã mở, số thành tích.
- Nút copy mã tiệm / xem tiệm bạn (async, chỉ xem). Không làm realtime co-op.

**Phạm vi:** `app.js`, `cloud.js` (đọc public/profile nếu cần), cân nhắc rules.

---

### P2-C. Monetization opt-in (chỉ khi team muốn làm)

> **Chưa làm**: chờ chốt câu hỏi 6.3 (có làm không, rewarded ads hay IAP).

**Đề xuất an toàn:**
- Xem quảng cáo để x2 tiền vắng mặt (màn “Mừng bạn quay lại”).
- Xem quảng cáo để boost 5 phút (+25% tốc độ bếp/xe/nhân viên), có cooldown.
- IAP một lần: bỏ quảng cáo.

**Không làm:**
- Không khóa bản đồ/cây kỹ năng.
- Không bán nguyên liệu bắt buộc.
- Không quảng cáo chen giữa lúc điều khiển.

**Phạm vi:** cần SDK ads/IAP phù hợp PWA/mobile wrapper; tách module riêng, không nhét logic vào `sim.js`.

## 3. Thứ tự triển khai (đề xuất)

1. **Sprint 1 (P0):** P0-B phản hồi khách ghé trạm + P0-A hợp đồng cuối nhánh.
2. **Sprint 2 (P0/P1):** P0-C huy hiệu hoàn hảo + đo cân bằng bằng simtest.
3. **Sprint 3 (P1):** P1-A mở rộng cây kỹ năng + cập nhật docs.
4. **Sprint 4 (P1):** P1-B tinh thông bản đồ.
5. **Sprint 5 (P1/P2):** P1-C chuỗi đặc sản Đồi thông (nếu còn budget UI).
6. **Sprint 6 (P2):** sự kiện tuần + hồ sơ tiệm; monetization sau cùng.

## 4. Checklist kỹ thuật khi implement

- [ ] Đọc `docs/09-ban-do-code.md` và file chủ đề liên quan trước khi sửa.
- [ ] Đổi luật game trong `public/sim.js`, không nhét luật vào `view.js`.
- [ ] Nếu thêm file mới: thêm vào `SHELL` trong `public/sw.js`.
- [ ] Nếu thêm field save: có giá trị mặc định khi load bản cũ; không đổi nghĩa field cũ.
- [ ] Không đổi/xoá id trong `PADS/UPGRADES/DISHES/SKUS`.
- [ ] Chạy `node --check` cho file JS đã sửa.
- [ ] Chạy `node tools/simtest.mjs 45` sau khi đổi cân bằng/luật.
- [ ] Kiểm tra save JSON vẫn nhỏ (mục tiêu < 3500 ký tự).
- [ ] Cập nhật `docs/` và `docs/README.md` nếu có tính năng mới.
- [ ] Kiểm tra mobile: không tràn chữ, không che nút, không làm rối màn hình.

## 5. Cân bằng cần đo

Chạy simtest và ghi lại theo từng thay đổi:

| Mốc | Cần đo |
|---|---|
| Tiến độ 45 phút | Số ô mở được, cấp tiệm, xu còn lại |
| Cấp 3 / 5 | Thời điểm đạt |
| Mở chi nhánh | Thời điểm đủ tiền + đủ 4.5 sao |
| Điểm thương hiệu | Thời điểm đạt 70%, 90%, 100% trần |
| Cuối nhánh | Có bao nhiêu mục tiêu chủ động trong 10 phút cuối |

Ngưỡng cảm giác mong muốn:
- Giữa game: mỗi 2–4 phút có một lần mua/nâng cấp rõ ràng.
- Cuối nhánh: vẫn có hợp đồng/huy hiệu để làm, không chỉ đứng chờ.
- Nhánh 3+ không dài gấp đôi một cách khó chịu so với nhánh 2.

## 6. Quyết định cần PO/anh chốt trước khi dev làm

1. P0 ưu tiên cái nào trước: hợp đồng cuối nhánh hay phản hồi khách ghé trạm?
2. Huy hiệu hoàn hảo thưởng **xu/buff** hay thưởng **Điểm Thương Hiệu** (nhưng không vượt trần)?
3. Có làm monetization không? Nếu có: chỉ rewarded ads hay có IAP bỏ ads?
4. Chuỗi cung ứng mới: chốt MVP là “Nấm ở Đồi thông” hay hoãn?
5. Có cần bảng xếp hạng online không, hay chỉ hồ sơ cá nhân + mã tiệm?
6. Mục tiêu cảm giác độ dài 1 chi nhánh: bao nhiêu phút là “vừa”?

## 7. Định nghĩa xong (DoD)

Một tính năng coi là xong khi:
- Có hành vi đúng trên bản lưu cũ và bản mới.
- Không làm hỏng các id dữ liệu cũ.
- Có cập nhật docs chủ đề.
- Qua simtest (nếu đụng luật/cân bằng).
- Chơi thử được trên mobile: rõ mục tiêu, không che điều khiển, không rối mắt.
- Đã commit/push theo quy tắc repo.
