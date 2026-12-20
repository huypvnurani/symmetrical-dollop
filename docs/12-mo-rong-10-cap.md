# 12. Mở rộng cấp tiệm 6 → 10

Mục tiêu: tiệm có 10 cấp thay vì 6. Mỗi cấp mới (7–10) phải mở ra thứ mới để mua (ô, món, cấp nâng cấp), không chỉ là con số. Bản lưu cũ phải nạp được và không bị khoá lại thứ đã mua được.

## Đã có sẵn trên main (khung)

- `SHOP_LV` có 10 mốc: cấp 7–10 cần 28 / 34 / 40 / 46 ô/món đã mở.
- `SHOP_REQ` có điều kiện cho cấp 6→7 … 9→10 (sao 4,6–4,8 + 1 mục tiêu phụ + tiền thu ở chi nhánh), đã cân bằng ở phần D.
- `shopNeed(max, k, max0)`: cấp nâng cấp cũ (k ≤ `max0`) giữ nguyên đường chia theo 6 cấp tiệm như trước. Cấp nâng cấp mới (k > `max0`) tự rải đều vào cấp tiệm 7–10. Muốn thêm cấp cho 1 nâng cấp: đặt `max0` = max hiện tại, tăng `max`.
- `lateGame` (hợp đồng quản lý ca) chuyển từ cấp 5 lên cấp 9.

## Chia việc (mỗi phần chỉ sửa phần của mình trong `sim.js`)

### A. Nâng cấp thêm cấp (`UPGRADES`) — ĐÃ LÀM
- Đã làm: +2 cấp cho Máy nhào (8), Bàn topping (8), Tốc độ băng chuyền (7), Lò nướng (10), Phân bón (7), Máy món phụ (7), Món phụ ngon (8), Bưng nhiều (10), Chạy nhanh (8), Đào tạo (10), Xe giao (8); Công thức pizza 15 → 18; +1 cấp cho Biển hiệu, Bồn hoa, Đèn đường (4), Tờ rơi (5), Quảng cáo ở trạm (5), Đèn neon (4). Không thêm: nội thất trong tiệm (hết cấp đã vui 110 > 100, đồ trang trí `DECOR` mua 1 lần lo phần cuối game) và Bãi đỗ (hết chỗ cho hàng xe thứ 5). Thanh cấp trong bảng co lại cho vừa 18 vạch trên điện thoại.
- Ghi chú cho D: với khung `shopNeed` hiện tại, 2 cấp mới rơi vào cấp tiệm 7 và 9; cấp 8 và 10 chỉ có Công thức 17/18 → ô/món phần B, C nên bù vào cấp 8 và 10.
- Thêm 2 cấp cho các nâng cấp chính: máy nhào, bàn topping, tốc độ băng chuyền, lò nướng, phân bón, máy món phụ, món phụ ngon, bưng nhiều, chạy nhanh, đào tạo, xe giao. Công thức pizza 15 → 18 (giá tăng tiếp, `tierOf` vẫn dừng ở 5 loại). Trang trí trong/ngoài, tờ rơi, bãi đỗ, quảng cáo ở trạm, đèn neon thêm 1 cấp nếu hợp với cách tính hiện tại (đọc chú thích "Trang trí" trong `sim.js` trước).
- Mỗi nâng cấp mở rộng: `max0` = max cũ. Kiểm tra `show()`, công thức tốc độ / giá và icon vẫn đúng ở cấp mới.
- Tài liệu: bảng nâng cấp trong `docs/02`.

### B. Ô mới cấp 7–10 (`PADS`, `build`, nhân viên mới, `view.js`, `models.js`)
- **Đã xong (12/2026)**: 11 ô (xem bảng trong `docs/02`): cấp 7 Dọn bàn 3, Bưng bánh 3, Xe giao 3, Xe đẩy pizza (Phố cổ); cấp 8 Phục vụ bàn 3, Phụ bếp (Nhân viên kho 2 đã dời xuống cấp 5); cấp 9 Biển quảng cáo lớn, Phòng VIP; cấp 10 Quầy bán 4, Linh vật pizza. Tới cấp 10 (tính cả món phần C): Phố thường / Bãi biển / Phố đêm 67, Phố cổ 59, Đồi thông 68 ô/món. Giá tạm 9.500–30.000, phần D chỉnh.
- Ghi chú kỹ thuật: `LANE_X` có 4 quầy; xe giao 3 dùng `i = −1` (đỗ z −8, chỗ `i = 3` vướng biển hiệu); kéo khách gom ở `padAttract`, VIP ở `vipMult`; hết 20 tên nhân viên thì lấy `STAFF_NAMES2` (không đổi tên cũ).
- Thêm khoảng 10–12 ô ở cấp 7–10, có cả ô riêng bản đồ. Gợi ý: lò nướng 3, đầu bếp 2, quầy bán 4, bưng bánh 3, dọn bàn 3, nhân viên kho 2, xe giao 3, phòng VIP (khách VIP boa đậm hơn), biển quảng cáo lớn, khu bàn mới (sân thượng / sân mở rộng).
- Mỗi bản đồ phải có đủ ít nhất 46 ô/món tính tới cấp 10 (Phố cổ hiện chỉ có 45, cần ô riêng cho Phố cổ). Ô mới đặt ở chỗ trống, không đè lối đi (`WALK`) hay ô cũ.
- Id mới, không đổi id cũ. Tài liệu: bảng ô trong `docs/02`.

### C. Món và mục tiêu cấp 7–10 (`DISHES`, `FORKS`, `CHAPTERS`) — **đã xong**
- Thêm món phụ cấp 7–10 (mỗi bản đồ ít nhất 1 món mới), cần chỗ đặt máy món phụ mới.
- Thêm 2 mốc chuyên môn hoá ở cấp 6 và 8 (`FORKS`, `forkPending`, `forkBox` đang cứng `[2, 3, 4]`).
- Thêm chương nhiệm vụ 7–10 cho giai đoạn cuối.
- Tài liệu: `docs/02`, `docs/06`.
- Đã làm: 7 món mới (cấp 7 / 8 / 10, mỗi bản đồ 3 món, máy ngoài sân cột trái, xem bảng 2.5 trong `docs/02`), mốc chuyên môn 6 (Món phụ) và 8 (Khách hàng), chương 7–10 (15.000 → 50.000 xu). Giá món là số tạm cho phần D.

### D. Cân bằng (làm sau khi A, B, C đã lên main)
- Chỉnh `SHOP_LV`, `SHOP_REQ`, giá ô mới, `branchGoal` bằng `node tools/simtest.mjs 60` trên cả 5 bản đồ.
- Nhịp mong muốn ở chi nhánh 1: cấp 6 ≈ 30', cấp 8 ≈ 45', cấp 10 ≈ 60'; mỗi 2–4 phút có 1 thứ đáng mua; đủ điều kiện mở chi nhánh khoảng cấp 9–10.

- **Đã xong (12/2026)**:
  - Bot simtest bị đứng im khi bám đúng mép vùng đi được (x = 13, lệch ra ngoài do làm tròn) → bot bước lệch 0,5 m khi đứng im 2 giây. Lỗi chỉ ở bot, người chơi dùng cần điều khiển vẫn trượt dọc mép.
  - `SHOP_LV` cấp 7–10 = 30 / 38 / 46 / 52; 8→9 cần thu 250.000 xu, 9→10 cần 80 khách VIP + 400.000 xu.
  - Ô cấp 9–10 đắt hơn (thu nhập cuối chi nhánh ~300 xu/giây): Biển quảng cáo 32.000, Phòng VIP 38.000, Quầy bán 4 45.000, Linh vật 52.000, Bánh socola tan chảy 60.000.
  - Mở chi nhánh mới cần thêm tiệm cấp 9 (`branchLv`); trước đó đủ điều kiện từ phút ~40 (cấp 6) nên người chơi có thể bỏ qua cấp 7–10.
  - Kết quả 150 phút: cấp 6 ≈ 31–35', cấp 7 ≈ 42–52', cấp 8 ≈ 52–65', cấp 9 ≈ 66–82', cấp 10 ≈ 83–97'; mở hết ô ở phút 109–139.

## Quy tắc chung
- Đọc `docs/09-ban-do-code.md` trước. Không đổi / xoá id cũ trong `PADS`, `UPGRADES`, `DISHES`; trường mới có mặc định an toàn.
- Thêm vào mảng thì đặt ngay sau mục cuối cùng của nhóm mình để ít xung đột với phần khác.
- Chạy `node tools/simtest.mjs 45` (bản lưu < 3500 ký tự) trước khi push. Rebase lên `origin/main` rồi push thẳng vào `main`.

← [Mục lục](README.md)
