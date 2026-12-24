# Tầng 2: VIP Lounge & Skybar

Mở ở **cấp tiệm 8** bằng ô **Xây Tầng 2** ở chỗ chân cầu thang (gần cửa trước, tách khỏi hàng chờ; cần Bãi ô tô, Mở rộng bếp, Quản lý). Ít khách hơn tầng 1, đòi hỏi cao hơn, tiền và boa cao hơn nhiều. Hai tầng chạy song song, tầng đang ẩn vẫn bán hàng bình thường.

## 13.1 Đi lại và xem tầng

- **Cầu thang**: đứng yên 0,4 giây trong vòng vàng ở chân (hoặc đầu) cầu thang thì nhân vật tự đi lên (xuống). Khách VIP cũng dùng cầu thang này.
- **Ẩn / hiện**: ở tầng 1 thì ẩn hẳn tầng 2, chỉ thấy nửa dưới cầu thang, nửa trên mờ. Lên tầng 2 thì camera nâng theo, tầng 1 tối đi làm nền (không vẽ người, món đồ và bóng đổ tầng 1).
- **Nút 2F / 1F** ngay trên cụm zoom: xem tầng kia bất cứ lúc nào; đi tiếp thì camera về lại tầng của nhân vật. **Chấm đỏ** = tầng đang ẩn có việc gấp: hết nguyên liệu, sự cố máy, thang máy kẹt bánh, khách VIP sắp bỏ về, đoàn đặt bàn sắp tới mà khay chưa đủ, bàn bẩn.

## 13.2 Thang máy đồ ăn

- Ở tường sau, giữa tủ đệm và lò nướng. Người bưng bánh (hoặc bạn) bỏ pizza vào, bánh tự lên quầy nhận tầng 2: 2 giây/chuyến, 6 bánh/chuyến; nâng cấp tới ~0,9 giây và 20 bánh. Không bưng pizza đi cầu thang.
- **Nút ưu tiên** (trên nút 2F/1F, bấm để đổi, có lưu lại): **Ưu tiên T1** (chỉ chở khi quầy tầng 1 đã đủ; khách VIP đang chờ thì 4 chuyến có 1 chuyến lên), **Cân bằng** (2 chuyến có 1 chuyến lên), **Ưu tiên T2** (lên tầng 2 trước, dự trữ nhiều hơn).
- Thang máy tự chở thêm sốt cà chua, sữa, phô mai của tầng 1 cho quầy bar. Chưa có máy ép / chuồng bò thì nguyên liệu mua sẵn, không giới hạn.

## 13.3 Khách VIP

- Khách từ ô tô, khách VIP và khách tàu điện có tỉ lệ lên thẳng tầng 2. Chưa thuê Phục vụ VIP thì họ chỉ lên khi bạn đang ở tầng 2.
- Bánh giá ×3, boa ×2,5 (khách VIP ×2 nữa). Gần như ai cũng gọi thêm 1 ly ở Skybar. Chờ quá 14 giây thì vui giảm dần, mỗi chỗ ngồi bẩn −20 vui, chờ mãi không có đồ uống −20 vui.
- Hơn nửa số ghế có khách mà chưa có Điều hoà thì vui giảm dần.

## 13.4 Bếp, quầy bar, bàn đặt trước, sân khấu

| Chỗ | Cách chạy |
|---|---|
| **Bếp Lộ Thiên** | Nướng pizza thường thành Pizza Thượng Hạng, giá +40%. Bạn hoặc Bếp trưởng phải đứng bếp |
| **Skybar** | Cocktail cà chua (sốt), Milkshake kem (sữa), Macchiato phô mai (phô mai). Chỉ pha món đang có khách gọi |
| **Bàn đặt trước** | 3–4 phút có 1 đoàn 6 khách, báo trước 60 giây. Khay đủ bánh + đồ uống trước khi họ ngồi: tiền ×3, vui 100%. Trễ thì đoàn chờ thêm 40 giây, bày kịp vẫn trả giá thường, không kịp thì bỏ về |
| **Sân khấu / DJ** | Khách tầng 2 vui sẵn +15. **Giờ Nhạc Sống**: 40 giây, boa +50%, nghỉ 150 giây; đứng ở sân khấu để mở, có Quản lý T2 thì tự mở |

## 13.5 Giá

Bảng `PADS` giữ giá gốc của bản thiết kế (25M, 4M…); giá thật = giá gốc × `F2_K` (1/200) × hệ số chi nhánh, tính ở `sim.costOf(pad)`. Tiệm cấp 8–10 kiếm khoảng 400–1.000 xu/giây, để nguyên 25M thì phải chơi hàng chục giờ; hệ số này đưa cả tầng 2 về khoảng 45–60 phút ở chi nhánh đầu.

| Ô (cấp · giá ở chi nhánh 1) | |
|---|---|
| Cấp 8 | Xây Tầng 2 125K · Bàn VIP 1 20K · Thùng rác T2 15K · Phục vụ VIP 50K · Quầy Skybar 40K · Bàn VIP 2 35K |
| Cấp 9 | Bàn VIP 3 55K · Pha chế 80K · Bếp Lộ Thiên 90K · Bàn đặt trước 140K |
| Cấp 10 | Bàn VIP 4 75K · Bếp trưởng T2 120K · Phục vụ VIP 2 175K · Sân khấu 225K · Quản lý T2 400K |

Tab **Tầng 2** trong bảng Nâng cấp (hiện sau khi xây): Tốc độ thang máy (5 cấp), Sức chứa thang máy (5), Tốc độ pha chế (5), Bếp Lộ Thiên (5), Ban công & đèn chùm (4, khách lên tầng 2 +15%/cấp), Điều hoà (3). Giá nhân theo chi nhánh.

Nhiệm vụ thưởng 11 (80.000 xu) và 12 (150.000 xu) dành cho tầng 2. Tầng 2 **không** nằm trong điều kiện lên cấp hay mở chi nhánh mới.

## 13.6 Chủ đề theo bản đồ

Phố thường: VIP Lounge (tường rượu) · Phố cổ: Gác Mái Gỗ (bàn thấp, đệm ngồi, đèn lồng) · Bãi biển: Skybar Ngắm Biển (sân mở, dù trắng, quầy mái lá) · Phố đêm: Rooftop Club Neon (bàn DJ, viền neon) · Đồi thông: Lounge Lò Sưởi (vách kính, lò sưởi gạch).

## 13.7 Cho lập trình viên

- Mặt bằng: `F2` (khung sàn, `h` = độ cao 4,4 m), `STAIR2`, `LIFT2`, `F2_TABLES`, `F2_AT`, `F2_SOFAS`, `F2_FEATURE`. Tầng 2 có lưới đường đi riêng (`grid2`, `solid2`), nối với tầng 1 qua `portal()` / `climbStep()`.
- Người, ô, chồng đồ, chồng tiền thuộc tầng 2 có `f: 2` (không có `f` là tầng 1). `sim.floorY(a)` = độ cao để vẽ.
- Hàm chính trong `sim.js`: `buildF2`, `updateF2`, `updateLift`, `updateVip`, `updateResv`, `vipWaiterStep`, `grillStep`, `liftFirst`, `alertOf(tầng)`, `hint2`.
- Hình ở `floor2.js`. `view.js` để tầng 2 trong nhóm `this.f2`, lớp vẽ (layer) 1; `view.vf` = tầng đang vẽ, `view.peek` = tầng đang xem trộm. Đang ở tầng 2 thì vẽ 2 lượt: tầng 1 không bóng → màng tối → tầng 2.
- Bản lưu thêm `dumbwaiterPriority` (0–2, mặc định 1) và `playerFloor`; bản cũ thiếu 2 trường này vẫn nạp bình thường. Bánh / khách đang ở tầng 2 không lưu.

← [Mục lục](README.md)
