# Khách từ phương tiện công cộng (bên phải tiệm)

| Phương tiện | Bao lâu 1 chuyến | Khách mỗi chuyến | Tỉ lệ VIP |
|---|---|---|---|
| Xe buýt (làn riêng 2 làn, dừng nhường người qua vạch) | 40–65 giây | 4–9 | 6% |
| Tàu điện (đường ray riêng, dừng nhường người) | 70–100 giây | 8–16 | 6% |
| Máy bay (hạ cánh, khách đi bộ theo vỉa hè qua vạch ray) | 120–170 giây | 12–22 | 18% |
| Tàu du lịch (ô `ferry`, cấp 6 · 9.000, mọi bản đồ: bến ở bờ sông phía bắc bãi xe máy, tàu chạy dọc sông, chui dưới cầu ray tàu và cầu đường băng) | 80–120 giây | 6–12 | 14% |

- **Nâng cấp cảng tàu** (`port`, tab Ngoài, 2 cấp, 6.000 → 15.000): cấp 1 Bến lớn (bến bê tông, mái chờ, đèn, cờ), cấp 2 Cảng du lịch (nhà ga kính, cầu cảng phụ, hải đăng nhỏ). Mỗi cấp: +3 khách mỗi chuyến, tàu ghé dày hơn 15%, VIP +3%. Hình `M.pier(cấp)`, view `buildPier`.

- Mỗi trạm có **bảng đếm giờ** tới chuyến kế.
- Khách xuống xe **tự quyết có ghé tiệm hay không**. Tỉ lệ này ẩn với người chơi và dao động theo từng chuyến. Nó tăng theo số sao, nâng cấp "Quảng cáo ở trạm" và trang trí ngoại thất; hàng càng dài thì tỉ lệ càng giảm.
- Mỗi khi xe tới trạm, chip xanh trên màn hình hiện 10 giây **mức khách ghé: Vắng / Vừa / Đông** kèm tối đa 2 lý do (Sao cao / Sao thấp, Hàng đang dài, Quảng cáo ở trạm tốt / Chưa quảng cáo ở trạm, Mặt tiền đẹp / còn đơn sơ). Không hiện phần trăm. Mức tính theo kỳ vọng lúc xe tới (`rideMoodNow` trong `sim.js`, bỏ qua phần may rủi của từng chuyến).
- Có vỉa hè từ ga tàu và sân bay tới vạch qua đường trước tiệm. Khách không ghé tiệm thì đi bộ ra khỏi bản đồ.

← [Mục lục](README.md)

## Ô tô và xe ưu tiên

- **Bố cục lấy cầu đi bộ làm trục**: bãi xe máy ở phía trên cầu (−z, mỗi hàng 6 chỗ, nâng cấp **Bãi đỗ** thêm hàng lùi lên phía bắc), bãi ô tô to hơn ở phía dưới (+z). Mở mới vẫn là đứng vào ô; mở rộng là nâng cấp ở tab Ngoài.
- **Bãi đỗ ô tô** (cấp 5, dưới cầu đi bộ): hàng đầu 4 chỗ (1 chỗ ưu tiên, chữ thập vàng). Nâng cấp **Mở rộng bãi ô tô** (`carLot`, 3 cấp) mỗi cấp thêm 1 hàng 4 chỗ (z 23,8 rồi 28 rồi 34,8; hai hàng dùng chung một đường nội bộ, `CAR_ROWS`). Ô tô chạy xuống làn đường lớn, rẽ vào đường nội bộ rồi vào chỗ; xuống xe 2–4 người cùng vào tiệm, ăn xong quay lại xe rồi xe chạy đi. Có người giữ xe thì mỗi ô tô trả 5 xu (× chi nhánh).
- **Xe ưu tiên** (sau hướng dẫn, mỗi 70–110 giây nếu chỗ ưu tiên trống): xe cảnh sát (2 người), xe cứu hỏa (3), xe cấp cứu (2). Họ mặc đồng phục, mua mang đi 1–2 bánh, trả gấp 1,4–1,5. Bán trong 30 giây thì tiệm thêm uy tín (sao) và hiện lời khen (1 lần mỗi xe). Xe có đèn ưu tiên nhấp nháy.
- Code: `CARPARK`, `SQUADS`, `updateCars` trong sim.js (khách có `car`, `squad`, `payMul`); hình `M.car/policeCar/fireTruck/ambulance`, nền bãi vẽ bằng `M.roads`, đồng phục `person(..., 'police'|'fire'|'medic')`.
