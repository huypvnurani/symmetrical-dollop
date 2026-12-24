# Sự kiện ngẫu nhiên

| Sự kiện | Mô tả |
|---|---|
| Giờ cao điểm | Khách đông gấp 2,2 trong khoảng 35 giây (Phố cổ: 50 giây) |
| Đoàn khách / đơn tiệc | Báo trước 15 giây. Phục vụ kịp thì được thưởng. Ở Bãi biển, du thuyền chở 8–10 khách VIP |
| Nhà phê bình | Xuất hiện khi tiệm đạt từ 3,5 sao. Rất khó tính: luôn gọi món phụ, kiên nhẫn ít hơn 25%, ngồi phải bàn sạch (mỗi chỗ bẩn trừ 40 độ vui). Làm họ vui thì lên báo: 60 giây khách ×1,5 và tiền boa ×1,3 |
| Sự cố | Ống bột nghẹt, cối xay kẹt, bãi xe ùn tắc, lò tắt lửa. Người chơi phải tới sửa |
| Thời tiết | Sau mỗi đợt trời thường (100–150 giây): 20% mưa (40–70 giây), 40% nắng, 40% vẫn trời thường – mưa khoảng 7% thời gian. Nắng: khách +25%. Mưa: ít khách ngồi ăn, đơn giao gấp đôi, phí ship +30%, ruộng mọc nhanh hơn 50% |
| Đoàn đặt bàn, Giờ Nhạc Sống | Chỉ có ở tầng 2, xem [13-tang-2.md](13-tang-2.md) |

## Sự kiện tuần

Xoay vòng theo tuần thật (bắt đầu 0h thứ Hai giờ Việt Nam), tính ngay trong game, không cần máy chủ (`WEEK_EVENTS`, `weekOf` trong `sim.js`). Mỗi tuần có 1 modifier nhỏ và 1 mục tiêu tuần; xong mục tiêu thì thưởng xu 1 lần (8% mục tiêu xu của chi nhánh) và cộng 1 vào "Sự kiện tuần đã xong" trong hồ sơ. Tiến độ tính trên bộ đếm trọn đời nên mở chi nhánh mới giữa tuần không mất.

| Sự kiện | Modifier cả tuần | Mục tiêu tuần |
|---|---|---|
| Tuần khách VIP | Khách VIP tới nhiều gấp rưỡi | Phục vụ 40 khách VIP |
| Tuần hợp đồng | Thưởng hợp đồng (cả hợp đồng ca) +25% | Xong 12 hợp đồng ngắn hạn |
| Tuần hàng lạnh giá rẻ | Thùng đồ lạnh và Nhập gấp rẻ 30% | Bán 400 bánh |
| Tuần hào phóng | Tiền boa +15% | Phục vụ kịp 4 đoàn khách / đơn tiệc |

- Mở game có thông báo sự kiện tuần; sang tuần mới khi đang chơi cũng có thông báo. Bảng Nhiệm vụ có ô sự kiện tuần ở đầu (modifier, tiến độ, thưởng, số ngày còn lại).
- Lưu ở trường `week` {w, base, done}; bản lưu khác tuần thì tự bắt đầu tuần mới.

← [Mục lục](README.md)
