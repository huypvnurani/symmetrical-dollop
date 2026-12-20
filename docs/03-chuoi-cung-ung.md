# Chuỗi cung ứng (nông trại bên trái tiệm, máy làm phô mai sau bếp)

```
Ruộng (đổi cây ở biển báo đầu ruộng)
 ├─ Lúa mì ──► Cối xay ──(ống)──► Máy nhào           [bột tự xay: máy nhào nhanh hơn 20% và mở khoá nâng cấp cao]
 ├─ Cà chua ─► Máy ép sốt ──────► Tủ đệm (sốt)
 ├─ Nấm (chỉ Đồi thông) ──(bưng tay / nhân viên kho)──► Tủ đệm (nấm)
 ├─ Lúa mì ──► Chuồng gà ─► Trứng ──(bưng tay / nhân viên kho)──► Tủ đệm (trứng)
 └─ Cỏ / lúa ► Chuồng bò ─► Sữa ─► Máy làm phô mai ──(ống qua tường)──► Tủ đệm (phô mai)
                         └─ (chưa có máy làm phô mai: bò cho phô mai trực tiếp, phải bưng vào tủ)
Xe tải (đỗ sau tiệm, trả tiền theo thùng) ──► Pallet ──(bưng tay / nhân viên kho)──► Kho lạnh ──► Tủ đệm (đồ lạnh)
```

- Có 4 ô ruộng dùng chung. Mới mở ra mỗi ruộng trồng sẵn một loại khác nhau (`FIELD_CROP`): ruộng 1 lúa mì, ruộng 2 cà chua, ruộng 3 cỏ, ruộng 4 lúa mì (Đồi thông: nấm). Bản lưu cũ giữ nguyên cây đang trồng. Đứng ở biển báo đầu ruộng để đổi cây trồng: lúa mì, cà chua, cỏ cho bò, hoặc **nấm** (chỉ ở Đồi thông, chuỗi đặc sản duy nhất, không thêm máy mới).
- Mỗi ruộng ra 1 bó / 4,2 giây (Phân bón +25%/cấp, mưa ×1,5). 1 ruộng lúa đủ cho tiệm vừa; tiệm lớn (2 máy nhào, 2 lò) cần 2 ruộng lúa có Phân bón, ruộng còn lại để trồng cà chua / cỏ.
- Máy ép có sẵn **luống cà chua nhỏ** (1 quả / 10 giây), chuồng bò có **bãi cỏ** (1 bó / 12 giây), nên lúc mới có 1 ruộng vẫn không bị hết sạch sốt / phô mai. Muốn đủ cho tiệm đông thì phải trồng thêm ở ruộng.
- **Chuồng gà** (cấp 4, 3.000 xu, góc trái dưới nông trại): gà tự đẻ 1 rổ trứng / 12 giây; nông dân chở lúa mì tới thì đẻ 1 rổ / 2 giây (mỗi rổ ăn 1 bao). Có chuồng gà thì menu thêm **pizza trứng bacon** (giá ×1,25, cần sốt, phô mai, trứng).
- **Tủ đệm** cạnh bàn topping chứa 5 loại nguyên liệu (nấm chỉ có ở Đồi thông). Mỗi hũ, khối hoặc thùng đủ cho 10 bánh.
  - Loại bánh nào cần nguyên liệu đã hết thì **tạm hết hàng** (khay của loại đó trên bàn topping trống). Khách gọi trúng món hết hàng bị trừ 10 độ vui và được đổi sang loại khác.
  - Hết nguyên liệu cho **mọi** loại bánh thì **chỉ bàn topping dừng** (bột nằm chờ trên bàn). Bánh đã phủ topping, đang nướng hay đã ra quầy vẫn nướng và bán đủ giá như thường, tới khi hết bánh.
  - Có nút **Nhập gấp**: trả xu để lấy ngay 4 phần.
  - Từ **cấp tiệm 5** (`IMPORT_ALL_LV`), bảng Nguyên liệu có thêm **Nhập đều tất cả**: mỗi nguyên liệu tự làm còn chỗ được nhập 4 phần, gộp 1 lần trả, giá bằng tổng bấm từng món. Dưới cấp 5 dòng này hiện khoá.
- Chưa mua nguồn riêng (máy ép, chuồng bò, kho lạnh, ruộng nấm; trứng chỉ có khi có chuồng gà) thì nguyên liệu coi như mua sẵn, không giới hạn.
- **Nấm (Đồi thông)**: đổi 1 ruộng sang nấm thì tủ đệm có sẵn 4 rổ; nấm chín ở ruộng được bưng thẳng vào tủ đệm (nhân viên kho tự chở, nông dân không chở). Pizza nấm rừng có nấm tự trồng thì giá cao hơn như các nguyên liệu tự làm khác; tủ đệm thiếu nấm thì có Nhập gấp. Bỏ hết ruộng nấm thì nấm lại coi như mua sẵn.
- **Nông dân** chở nông sản tới máy đang thiếu nhất. **Nhân viên kho** chở nguyên liệu tới tủ đệm, chở sữa tới máy làm phô mai, ưu tiên thứ sắp hết.

| Loại bánh | Cần nguyên liệu |
|---|---|
| Cà chua | Sốt |
| Phô mai | Sốt, phô mai |
| Xúc xích / Hải sản / Thập cẩm | Sốt, phô mai, đồ lạnh |
| Nấm rừng (chỉ ở Đồi thông) | Sốt, phô mai, nấm |
| Trứng bacon (có chuồng gà) | Sốt, phô mai, trứng |

Khi đã mở đủ 5 loại, khách gọi theo tỉ lệ 15% cà chua, 20% phô mai, 25% xúc xích, 20% hải sản, 20% thập cẩm (Bãi biển: hải sản ×2,5). Chưa mở đủ thì chia lại theo cùng trọng số.

Ở Bãi biển, hàng lạnh do **tàu hàng** cập cầu cảng chở tới thay xe tải: mỗi chuyến 6 thùng, tới dày hơn và giá thùng rẻ một nửa.

← [Mục lục](README.md)
