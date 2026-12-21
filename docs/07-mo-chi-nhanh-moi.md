# Chơi lại: mở chi nhánh mới

- **Điều kiện**: thu 45.000 xu ở chi nhánh này (gấp đôi sau mỗi chi nhánh), đạt 4,5 sao và tiệm cấp 9 (`branchLv`; trước 12/2026 không cần cấp, người chơi rời đi từ cấp 6).
- **Được**: bản đồ mới, giá bánh ×1,6 mỗi chi nhánh, và **Điểm Thương Hiệu**.
- **Mất**: tiền, ô đã mở, nâng cấp, sao, chuyên môn.
- **Giữ**: tên tiệm, mã tiệm, thành tích, cây kỹ năng chuỗi.

**Điểm Thương Hiệu** tính theo tiền đã thu và số sao. Điểm tăng dần trong lúc chơi nhưng **mỗi chi nhánh có trần** để khuyến khích mở chi nhánh mới:

| Chi nhánh | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Điểm tối đa | 11 | 14 | 19 | 25 |

- Màn hình chính hiện "điểm sẽ nhận / trần". Đạt trần thì ô điểm nhấp nháy.
- Chi nhánh là bảng riêng (`showBranch` trong app.js), mở bằng nút Chi nhánh (hình ghim, cạnh nút Nhân viên, hiện từ cấp 3) hoặc nút điểm thương hiệu trên cùng; không còn là tab trong bảng Nâng cấp.
- Khi tiệm đã nâng hết, nút Chi nhánh có ngôi sao nhấp nháy, nhắc mở chi nhánh mới.

**Cây kỹ năng chuỗi** (mua bằng Điểm Thương Hiệu), chia 4 nhánh nhỏ (`META_GROUPS`, trường `grp` trong `META`). Chỉ Hậu cần tốt cần mua kỹ năng khác trước (`req`):

| Nhánh | Kỹ năng | Giá (điểm) | Hiệu quả |
|---|---|---|---|
| Mở đầu | Khởi nghiệp thuận lợi (3 cấp) | 3 / 5 / 8 | Chi nhánh mới có sẵn 600 / 1.500 / 3.000 xu, cấp 3 có thêm 1 thu ngân |
| Mở đầu | Giữ công thức tủ | 6 | Chi nhánh mới giữ 1 cấp Công thức |
| Mở đầu | Sổ tay chi nhánh | 6 | Chi nhánh mới có sẵn Máy nhào (Đồi thông: Lò sưởi) |
| Vận hành | Tay khoẻ bẩm sinh (5 cấp) | 2 / 4 / 6 / 9 / 12 | Bưng sẵn 6 / 8 / 10 / 12 / 14 món |
| Vận hành | Nhân sự tinh nhuệ | 8 | Chi nhánh mới có sẵn Đào tạo nhân viên cấp 2 |
| Vận hành | Bếp ổn định (2 cấp) | 4 / 7 | Sự cố thưa hơn 30% / 60% |
| Vận hành | Thợ sửa lành nghề | 4 | Sửa sự cố trong 1 giây thay vì 2, thưởng sửa +50% |
| Thương hiệu | Khách quen (3 cấp) | 3 / 5 / 8 | Khách vào vui sẵn +3 / +6 / +9 |
| Thương hiệu | Tiếng lành đồn xa (2 cấp) | 4 / 7 | Khách chờ lâu bớt bực 15% / 30% |
| Chuỗi | Quản lý chuỗi (từ chi nhánh 3) | 10 | Mỗi chi nhánh cũ gửi về 10% thu nhập |
| Chuỗi | Hậu cần tốt (2 cấp, cần Quản lý chuỗi) | 8 / 12 | Chi nhánh cũ gửi về 15% / 20% thu nhập |
| Chuỗi | Ca trực vắng mặt (4 cấp) | 3 / 5 / 8 / 12 | Tiền lúc vắng mặt tính tối đa 3 / 4 / 5 / 6 giờ (mặc định 2 giờ; tiệm phải tự động hoàn toàn mới có tiền) |
| Tinh thông | Quen phố | 5 | Phố thường: khách xuống xe dễ ghé hơn |
| Tinh thông | Hàng quen phố cổ | 5 | Phố cổ: khách mang đi chờ bớt bực 30% |
| Tinh thông | Bạn của du thuyền | 5 | Bãi biển: khách VIP boa +10% |
| Tinh thông | Cú đêm | 5 | Phố đêm: boa ban đêm +10% |
| Tinh thông | Lò sưởi ấm cúng | 5 | Đồi thông: có lò sưởi thì khách vui thêm +5 |

**Tinh thông bản đồ**: mỗi kỹ năng chỉ mua được sau khi đã hoàn thành (mở chi nhánh mới từ) 1 chi nhánh ở bản đồ đó, và chỉ có tác dụng khi chơi lại bản đồ đó. Bản đồ đã hoàn thành lưu ở `mapsDone`; bản lưu cũ chưa có thì suy ra từ số chi nhánh (mỗi chi nhánh sang bản đồ kế).

**5 bản đồ chi nhánh**, đi hết thì lặp lại:

| Bản đồ | Luật riêng |
|---|---|
| Phố thường | Tiệm tiêu chuẩn |
| Phố cổ | Xe máy giao, bãi xe, ô tô, khu dân cư như mọi bản đồ. Khách đông hơn 30%, đoàn khách du lịch tới dày hơn, giờ cao điểm 50 giây. Món riêng: bánh mì bơ tỏi, trà sen (cấp 7) |
| Bãi biển | Đồ lạnh rẻ một nửa, khách gọi pizza hải sản và kem nhiều hơn, du thuyền chở khách VIP, tàu hàng cập cầu cảng chở hải sản (6 thùng/chuyến). Bàn ngoài sân là bàn ghế dù. Không có gà rán; món riêng: nước dừa, kem trái cây, sinh tố xoài (cấp 7) |
| Phố đêm | Ban đêm chiếm 70% thời gian; ban đêm khách ngồi lâu nhưng boa đậm (×1,5), đơn giao nhiều hơn, khách thích gà rán + đồ uống; ban đêm gà rán / đồ uống bán kèm thành **Combo đêm** (giá ×1,4). Mục Ngoại thất có **Đèn neon** (3 cấp: khách +15%, boa đêm +10% mỗi cấp). Món riêng: xiên nướng (cấp 8, thế chỗ tiramisu; ban đêm khách thích) |
| Đồi thông | Trời lạnh, phải có lò sưởi khách mới vui. Sân ngoài là khu cắm trại (bàn gỗ, ghế gốc cây). Chọn Lò củi (chuyên môn cấp 2 hướng A) được thêm +5 độ vui. Món riêng: pizza nấm rừng, socola nóng, súp bí đỏ (cấp 7) |

← [Mục lục](README.md)
