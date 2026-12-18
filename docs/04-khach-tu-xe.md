# Khách từ phương tiện công cộng (bên phải tiệm)

| Phương tiện | Bao lâu 1 chuyến | Khách mỗi chuyến | Tỉ lệ VIP |
|---|---|---|---|
| Xe buýt (làn riêng 2 làn, dừng nhường người qua vạch) | 40–65 giây | 4–9 | 6% |
| Tàu điện (đường ray riêng, dừng nhường người) | 70–100 giây | 8–16 | 6% |
| Máy bay (hạ cánh, khách đi bộ theo vỉa hè qua vạch ray) | 120–170 giây | 12–22 | 18% |

- Mỗi trạm có **bảng đếm giờ** tới chuyến kế.
- Khách xuống xe **tự quyết có ghé tiệm hay không**. Tỉ lệ này ẩn với người chơi và dao động theo từng chuyến. Nó tăng theo số sao, nâng cấp "Quảng cáo ở trạm" và trang trí ngoại thất; hàng càng dài thì tỉ lệ càng giảm.
- Mỗi khi xe tới trạm, chip xanh trên màn hình hiện 10 giây **mức khách ghé: Vắng / Vừa / Đông** kèm tối đa 2 lý do (Sao cao / Sao thấp, Hàng đang dài, Quảng cáo ở trạm tốt / Chưa quảng cáo ở trạm, Mặt tiền đẹp / còn đơn sơ). Không hiện phần trăm. Mức tính theo kỳ vọng lúc xe tới (`rideMoodNow` trong `sim.js`, bỏ qua phần may rủi của từng chuyến).
- Có vỉa hè từ ga tàu và sân bay tới vạch qua đường trước tiệm. Khách không ghé tiệm thì đi bộ ra khỏi bản đồ.

← [Mục lục](README.md)
