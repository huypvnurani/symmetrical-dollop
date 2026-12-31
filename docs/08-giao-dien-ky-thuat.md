# Giao diện và kỹ thuật

- Điều khiển bằng cần gạt ảo; zoom bằng chụm 2 ngón, lăn chuột hoặc nút + −.
- Mở bảng nâng cấp thì game vẫn chạy; mở menu thì game tạm dừng.
- Icon đều là hình SVG vẽ tay, không dùng emoji. Mỗi mục nâng cấp có icon riêng, chữ ngắn.
- Nhân vật đi ra sau bếp thì tường tự mờ đi.
- Có tầng 2 thì thêm nút **2F / 1F** (xem tầng, chấm đỏ khi tầng đang ẩn có việc gấp) và nút ưu tiên thang máy, ngay trên cụm zoom.
- Thông tin trên màn hình (nhiệm vụ, giờ cao điểm, nhập gấp, sự kiện / thời tiết, gợi ý) xếp thành 1 cột gọn ở góc trên bên trái, rộng tối đa 24rem (80% màn điện thoại), không che giữa màn hình.
- **Lưu tiến trình**: lưu trên máy và lưu trên mây (Firebase) theo **mã tiệm**, nhập mã là chơi tiếp được trên máy khác. Bản lưu cũ luôn nạp được.
- **Hồ sơ tiệm** (menu → Hồ sơ tiệm): khách đã phục vụ, tổng doanh thu, bánh đã bán, chi nhánh đang chơi, thành tích, số sự kiện tuần đã xong, bản đồ đã tới. Ô **Xem tiệm bạn**: nhập mã tiệm của bạn bè để xem hồ sơ (chỉ đọc bản lưu trên mây, không mở tiệm đó). Vì mã tiệm cũng là chìa khoá mở tiệm, màn hình nhắc chỉ đưa mã cho người tin cậy; muốn chia sẻ an toàn hơn cần thêm hồ sơ công khai riêng (chưa làm).
- **Bảng xếp hạng** (nút cúp ở góc trên bên trái, hoặc menu → Bảng xếp hạng): mọi tiệm đã có doanh thu, xếp theo tổng doanh thu qua mọi chi nhánh, 50 tiệm một trang, có dòng báo hạng của mình.
  - Lưu ở Firestore `board/{SHA-256 của mã tiệm}` gồm tên, doanh thu, cấp, chi nhánh; không lộ mã tiệm. Tự ghi khi chơi (5 phút một lần, đổi tên hoặc mở bảng thì ghi ngay).
  - `boardKeys/{uid}` giữ mã tiệm máy đó đang chơi (không ai đọc được) để luật kiểm tra người ghi có đúng mã; doanh thu trên bảng không được cao hơn bản lưu `saves`. Bản lưu do máy người chơi gửi lên nên chưa chặn được người cố tình sửa bản lưu.
  - Tiệm cũ có tên trên bảng sau khi người chơi mở lại game một lần.
- **Công nghệ**: web tĩnh (PWA), Three.js để vẽ 3D, không cần bước build.
  - Luật chơi tách riêng khỏi phần hình nên chạy thử được bằng bot: bot tự chơi 45 phút để kiểm tra cân bằng.
  - Hiện tại bot mở được khoảng 34/42 ô trong 45 phút.

← [Mục lục](README.md)
