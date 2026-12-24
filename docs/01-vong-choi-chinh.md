# Vòng chơi chính

## 1.1 Dây chuyền làm bánh

```
Bột ──► Máy nhào ──► Bàn topping ──► Lò nướng ──► Quầy bán ──► Khách ăn tại bàn ──► Dọn bàn
                          ▲
            Sốt cà chua / Phô mai / Đồ lạnh (tủ đệm)
```

- **Đứng trong vòng tròn mới làm việc.** Mỗi trạm có một vòng tròn nét đứt. Người chơi phải dừng lại trong vòng tròn khoảng 0,25 giây (hoặc lững thững trong đó 0,8 giây) thì mới làm. Đi ngang qua thì không tính.
- Người chơi bưng tối đa 4 món lúc đầu. Nâng cấp hoặc dùng điểm thương hiệu để bưng được nhiều hơn.
- Bỏ đồ xuống bàn, khay, lò, quầy, tủ đệm **không giới hạn**: mang tới bao nhiêu nhận bấy nhiêu (người chơi và nhân viên). Hình chỉ vẽ tối đa bằng sức chứa của khay (vd bàn topping 10 cái), nhiều hơn thì hiện thẻ số "×N" trên đỉnh chồng. Máy tự làm / tự chuyển (máy nhào, băng chuyền, cối xay…) vẫn dừng khi khay đủ sức chứa.
- **Người chơi đi tự do khắp bản đồ** (`roam()` trong `sim.js`; khách và nhân viên vẫn đi theo `WALK`): trong tiệm chỉ đi trên sàn và qua cửa (không xuyên tường, hàng rào sân); không xuyên nhà dân, chung cư, máy móc; đường lớn có làn xe buýt thì chỉ qua ở vạch, đã mua Cầu qua đường hoặc Hầm đi bộ thì chỉ qua bằng cầu / hầm; ray tàu điện chỉ qua ở vạch (khi có sân bay); không xuống sông phía bắc, chỉ đi được trên bến tàu du lịch. Cầu qua sông chỉ dành cho xe, không có cầu đi bộ ở đó.
- **Cầm đồ mà không bỏ xuống được** (vd tay đầy bột, bàn topping và khay bánh sống đều đầy): đứng yên ở trạm làm ra món đó thì trả lại vào khay (không tự lấy lên lại tới khi bước ra khỏi vòng); hoặc đứng ở thùng rác 1 giây thì bỏ hết đồ đang cầm (rác thì bỏ ngay). Cầm đồ quá 12 giây không bỏ xuống được thì có gợi ý chỉ tới thùng rác.
- Mỗi bước đều làm tay được. Thuê người hoặc mua máy thì bước đó tự chạy:

| Bước | Làm tay | Tự động hoá |
|---|---|---|
| Nhào bột | Đứng ở máy nhào | Máy nhào tự động, Máy nhào 2 |
| Bột → bàn topping | Bưng | Băng chuyền 1 (máy nhào 2 có băng chuyền riêng) |
| Phủ topping | Đứng ở bàn | Đầu bếp; Bàn topping 2 là trạm riêng (bột từ máy nhào 2 qua Băng chuyền 3 hoặc tự bưng, khay bánh sống riêng), đầu bếp bàn 2 tự bưng bánh sang lò ít bánh nhất |
| Topping → lò | Bưng | Băng chuyền 2 (chia đều cho các lò) |
| Nướng | Lò tự nướng | Lò thứ 2 |
| Bánh chín → quầy bán | Bưng | Người bưng bánh (tối đa 2) |
| Bán | Đứng ở quầy | Thu ngân; có 3 quầy bán song song |
| Dọn bàn | Đứng ở bàn | Người dọn bàn (tối đa 2) |
| Nhặt tiền | Đi ngang chồng tiền | Quản lý (tự gom tiền, gom từ xa thì không phát tiếng xu) |

## 1.2 Khách hàng

- Khách tới từ đường lớn. Họ xếp hàng ở quầy, mua, rồi ngồi ăn ở bàn hoặc mang đi.
- Hàng chờ tối đa 5 khách đi bộ; khách từ xe buýt / tàu / máy bay chỉ ghé khi hàng dưới 6 (đoàn du lịch, du thuyền vẫn vào đủ). Tiệm max bị giới hạn bởi bếp (~3 bánh/giây), nên hàng dài hơn không bán thêm được, chỉ thêm người đứng chờ.
- **Độ vui (mood)** khởi điểm theo trang trí nội thất. Độ vui giảm khi khách chờ lâu hoặc không có chỗ ngồi. Khách vui thì boa nhiều; khách giận thì bỏ về và hiện mặt thái độ.
- **Số sao (1–5)** là trung bình độ vui của các khách gần đây. Sao cao thì có nhiều khách hơn, và sao là điều kiện để lên cấp tiệm.
- Một đơn có thể gồm nhiều loại bánh. Loại cao cấp giá cao hơn.
- **Khách VIP** (khoảng 6%, từ máy bay khoảng 18%) trả nhiều hơn nhưng mất kiên nhẫn nhanh gấp 1,8.
- Khách ngồi ăn có thể gọi thêm **món phụ**. Máy món phụ chỉ làm khi có người đứng ở máy (hoặc đã nâng cấp "Máy tự động"), và chỉ làm khi có khách đã gọi mà chưa có món. Món phụ phải bưng tới tận bàn.

- Từ cấp 8 có **tầng 2** cho khách VIP (giá ×3, boa cao): xem [13-tang-2.md](13-tang-2.md).

## 1.3 Tiền

- Tiền nằm thành chồng ở quầy, ở bàn (tiền boa), ở quầy giao hàng và ở bãi xe. Người chơi đi ngang qua để nhặt.
- **Thu nhập khi vắng mặt**: chỉ khi tiệm đã tự động hoàn toàn (`automated`), chưa đủ thì không có gì, kể cả tiền chi nhánh cũ gửi về. Nhân viên vẫn bán, tính tối đa 2 giờ; kỹ năng chuỗi **Ca trực vắng mặt** (4 cấp, 3/5/8/12 Sao) mỗi cấp +1 giờ, tối đa 6 giờ. Lúc quay lại game hiện bảng "Mừng bạn quay lại".
- Bảng nâng cấp hiện số xu kiếm được trung bình mỗi phút (~xu/phút).
- Mỗi nâng cấp có nhãn màu theo thứ nó ảnh hưởng: cam = Tốc độ, xanh lá = Giá, xanh dương = Khách, hồng = Vui, vàng = Boa, tím = Bưng. Số liệu tô cùng màu (`FX`, `FX_OF` trong app.js); tab có từ 2 loại trở lên thì hiện dòng chú thích.
- Điều kiện lên cấp tiệm nằm đầu bảng Nhiệm vụ (mở từ chip nhiệm vụ). Bảng nâng cấp chỉ còn 1 dòng "Lên cấp X: đủ a/b điều kiện · Xem" bấm sang đó. Hết chương và hợp đồng thì chip hiện điều kiện lên cấp.

## Giao hàng và khu dân cư

Phố dân cư nằm xa tiệm (đường ngang z 40, chừa chỗ cho Mở rộng sân), vỉa hè 2 bên rộng 2 m. Trạm xe buýt ở z 31 sát đầu phố.

- Có ô **Giao hàng** thì đơn giao hiện trên bảng ở quầy giao. Nhân viên bưng bánh đặt đủ số bánh, xe giao chở đi, về thì có tiền ở quầy giao. Đơn giao trả gấp 1,5 so với bán tại quầy, giao trong 40 giây đầu được thêm 20%.
- **Khu dân cư** (phía dưới bên trái bản đồ, dọc một đường ngang nối với đường lớn):
  - Mở **Khu dân cư** thì mỗi đơn gắn với một nhà, có ghim đỏ trên nóc nhà đang chờ. Xe chạy theo đường tới tận cửa rồi quay về. Đơn tới dày hơn 35%, mỗi đơn thêm 1 bánh, trả thêm 25%.
  - **Khu dân cư 2** xa hơn: thêm nhà, đơn tới dày hơn nữa, đơn ở khu xa trả thêm 60% nhưng xe đi lâu hơn.
  - **Drone giao hàng**: bay thẳng từ bãi đỗ cạnh tiệm tới nhà, nhanh gấp 2,2 xe máy, nhận thêm 2 đơn chờ cùng lúc. Drone không chở đơn từ 8 bánh.
  - **Khu chung cư** (mở sau Drone): 2 toà cao tầng cuối đường ngang phía tây. Mỗi đơn 8–10 bánh, trả ×1,9 (khu 1 ×1,25, khu 2 ×1,6). Quầy giao chứa được 20 bánh thay vì 14.
  - **Giờ trưa**: 50 giây trong mỗi 4 phút, đơn tới nhanh gấp 2,2 và phần lớn là đơn chung cư (có thông báo khi bắt đầu).
  - **Nhà khách quen**: mỗi nhà có 0–5 tim (lưu trong bản lưu ở trường `homes`, chuỗi 14 chữ số). Giao nhanh (dưới 40 giây) thì +1 tim; từ 3 tim là khách quen, có tim đỏ trên nóc. Nhà nhiều tim đặt thường hơn, mỗi tim boa thêm 6%, mỗi nhà khách quen làm đơn tới dày thêm 8%. Giao trễ (đơn chờ quá 60 giây) hoặc để đơn quá hạn thì −2 tim và nhà đó giận 90 giây (mặt cau trên nóc, tạm không đặt).
  - **Đơn hẹn giờ**: khoảng 100–160 giây một lần, một nhà đặt trước 4–6 bánh, nhận sau 75–105 giây (đồng hồ đếm ngược trên ghim). Xe tự đi khi tới lúc nếu quầy giao đủ bánh; tới đúng giờ (trễ tối đa 10 giây) được gấp đôi tiền. Lỡ giờ thì nhà đó −2 tim, tiệm −1 điểm đánh giá. Sắp tới giờ, quầy giao giữ lại số bánh của đơn hẹn.
  - Đo thử (5 phút, nâng cấp cấp 5): không có khu dân cư ~13.800 xu, khu 1 ~15.500, khu 2 ~16.900, thêm drone ~17.900.

← [Mục lục](README.md)
