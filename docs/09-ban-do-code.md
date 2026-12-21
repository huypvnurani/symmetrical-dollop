# Bản đồ code (dành cho agent / lập trình viên)

Đọc file này trước khi sửa code. Luật của dự án ở `../CLAUDE.md` và chuẩn chung ở `../STANDARD.md`.

## Các file trong `public/`

| File | Vai trò |
|---|---|
| `sim.js` | **Toàn bộ luật chơi**, không đụng DOM hay Three.js, chạy được trong Node. Chứa mọi bảng dữ liệu (xem bên dưới) và class `Sim` |
| `view.js` | Vẽ 3D bằng Three.js: dựng cảnh, thêm mô hình khi mở ô (`addUnlocked`), vòng vẽ mỗi khung hình (`render`), trang trí (`buildDecor`), zoom |
| `models.js` | Mô hình 3D dựng bằng code (class `Build` ghép khối): máy móc, nhân vật, xe, đồ vật (`itemGeos`, `ITEM_H`) |
| `app.js` | Điều khiển và giao diện: cần gạt, bảng nâng cấp, thanh trên cùng, lưu trên máy, vòng game |
| `quests.js` | Giao diện phần mở rộng: nhiệm vụ, thành tích, chuyên môn hoá, điều kiện lên cấp, bảng Chi nhánh và cây kỹ năng chuỗi, câu thông báo sự kiện |
| `icons.js` | Icon SVG cho nâng cấp và tab (`icon(id)`, `coin()`). Không dùng emoji |
| `cloud.js` | Lưu lên Firestore `saves/{mã tiệm}`. Tab thử ở `localhost` không đẩy lên mây |
| `sound.js` | Âm thanh |
| `fx.js` | Hiệu ứng toàn màn hình (canvas + chữ nổi, không chặn bấm): `confetti()` pháo giấy khi xong nhiệm vụ thưởng (sự kiện `questDone`), `levelUp()` pháo hoa + huy hiệu vàng khi tiệm lên cấp (`shopUp`); hai hiệu ứng xếp hàng chờ nhau |
| `sw.js` | Service worker. **Thêm file mới phải thêm vào `SHELL`** |
| `base.css`, `nozoom.js` | Chặn zoom trình duyệt (không được bỏ), hiệu ứng nhấp nháy `.blink` |
| `firebase-config.js` | Do `deploy.sh` sinh ra, **không commit** |

## Bảng dữ liệu trong `sim.js`

| Hằng | Nội dung |
|---|---|
| `PADS` | Ô mở khoá trên sàn: `id`, `lv` (cấp tiệm cần), `cost`, `at` (toạ độ ô), `need` / `needAny`, `maps` / `noMaps`. Ô cấp 7–10 ở cuối mảng; tác dụng kéo khách ở getter `padAttract`, phòng VIP ở `vipMult`. Hình: `M.counterEnd/billboard/vipLounge/pushcart`, linh vật to `view.bigMascot` |
| `UPGRADES`, `TABS` | Nâng cấp theo cấp, chia tab |
| `CARPARK`, `CAR_ROWS`, `SQUADS` | Bãi đỗ ô tô (làn, đường nội bộ, 4 chỗ x, chỗ 0 ưu tiên; `CAR_ROWS` = các hàng z + đường nội bộ a của hàng, `fitCars` mở hàng theo nâng cấp `carLot`, view `buildCars`) và xe ưu tiên; `updateCars`, `this.cars.slots` (state free/in/park/out). Xe chạy theo `carPath`/`carPos` trong sim: tới từ phía nam theo làn bắc (`LANE_N`), rẽ phải vào nửa nam đường nội bộ; về theo nửa bắc, rẽ trái sang làn nam (`LANE_S`). Xe nằm trong `vehicles()` nên nhường nhau với xe buýt, xe tải, xe máy; đường nội bộ có xe thì xe đỗ chờ (`aisleBusy`) |
| `DECOR` | Đồ trang trí (id chỉ thêm vào cuối). Lưu `decor` (mảng id) + `floorStyle`; `decorVui` cộng vào `moodBase` và `tipMult`; `decorCost`, `buyDecor`, `setFloor`, event `decor`. Hình: `M.painting/tablecloth/fishTank/piano/fountain`, `M.FLOOR_STYLES`, `view.layFloor()` |
| `STAFF_ROLE`, `STAFF_MAX`, `staffName` | Nhân viên có tên (theo id ô thuê, không trùng) và cấp. Agent có `pad` = id ô; cấp lưu trong `up['n.<id ô>']`; `staffLv`, `staffBoost`, `staffCost`, `buyStaff`, `crew`. Bảng tên trên đầu: `tagTex` trong view.js |
| `DISHES`, `SIDE_Z`, `SIDE_TURN` | Máy món phụ (kể cả món riêng của từng bản đồ; `need` = ô cần có, món cấp 7+ cần `yard`). `SIDE_Z` = các chỗ đặt máy trong cột trái; món riêng thế chỗ theo `z` gốc (`dishShown` so `s.dish.z`) |
| `RECIPES`, `SKUS`, `INGS` | Loại bánh, nguyên liệu mỗi loại cần, nguồn nguyên liệu (thêm vào cuối: `egg` từ `coop`, SKU 6 Trứng bacon) |
| `CROPS` | Cây trồng ở ruộng (lúa mì, cà chua, cỏ, nấm); `maps` = chỉ trồng ở các bản đồ này (`cropOk`) |
| `SHOP_LV`, `SHOP_REQ` | Điều kiện lên cấp tiệm |
| `CHAPTERS`, `CONTRACTS`, `ACHIEVEMENTS` | Nhiệm vụ chương, hợp đồng ngắn hạn, thành tích |
| `BIG_CONTRACTS`, `BADGES` | Hợp đồng quản lý ca cuối chi nhánh (có giờ hạn), huy hiệu chi nhánh (lưu ở `badges`, reset khi mở chi nhánh) |
| `FORKS`, `FORK_LVS` | Chuyên môn hoá ở cấp 2, 3, 4, 6, 8 (`FORK_LVS` = các cấp có mốc, dùng cho `forkPending` và `forkBox`) |
| `META`, `META_GROUPS` | Cây kỹ năng chuỗi (Điểm Thương Hiệu), chia 4 nhánh; `req` = kỹ năng cần có trước, `branch` = số chi nhánh cần mở. `BOOK_PAD` = ô Sổ tay chi nhánh mở sẵn. Kỹ năng tinh thông `m0`…`m4` có `map`, kiểm tra bằng `mastery(map)`, bản đồ đã xong lưu ở `mapsDone` |
| `MAPS` | 5 bản đồ chi nhánh |
| `WEEK_EVENTS`, `weekOf`, `profileOf` | Sự kiện tuần xoay theo giờ thật (`week` trong bản lưu, `setNow` gọi mỗi 30 giây), hồ sơ tiệm dựng từ 1 bản lưu |
| `RIDES` | Xe buýt, tàu điện, máy bay (tốc độ, thời gian chờ, số khách, tỉ lệ VIP) |
| Cây / toà nhà trang trí | Danh sách `trees` trong `setSim` (view.js): đặt ngoài chỗ chơi và không đứng trước ô mua nào (camera nhìn từ phía x, z lớn); là `occluder` nên che nhân vật thì mờ |
| Vỉa hè đường lớn | Nền lát gạch x 11,9–15,1 (sát tường tiệm, bó vỉa ở mép đường x 15,05) vẽ ở `setSim` trong view.js; vùng đi được `WALK` từ x 12,3 . Bên kia đường: `EAST_WALK` (x 19,3–21), khách đi bộ ưu tiên đi trên vỉa hè (lưới `slow`) |
| `STREET`, `HOUSES`, `DRONE_DOCK`, `LUNCH` | Khu dân cư: đường ngang z 28 (vỉa hè 2 bên rộng 1,6 m, cửa nhà ở STREET.z ± 2,1), 14 nhà chia 2 khu (`d` = 1 gần, 2 xa) + 2 toà chung cư `d` = 3 ở cuối mảng (x −15,5; ô `homes3`, `homePay`, getter `lunch`), bãi đỗ drone |
| `KZ`, `WZ`, `XL_AFTER`, `sim.kz` | Mở rộng bếp (ô `kitchenXL`): `sim.kz` = KZ (−2,5) khi có ô, mọi toạ độ z của hàng máy phía sau (máy nhào, bàn topping, lò, tủ đệm, quầy giao, băng chuyền 1–2) cộng thêm `kz`; tường sau / sàn / bảng tên lùi `view.wz` = WZ (−3). Bản cũ đã có ô trong `XL_AFTER` thì tự được mở rộng. Mua giữa chừng: `build('kitchenXL')` dời trạm, view gọi `setSim` dựng lại. Máy phô mai, kho lạnh, xe tải, pallet đặt sau tường mới |
| `WALK`, `SIDEWALKS` | Vùng đi được (cột thứ 5 là id ô cần có thì vùng đó mới đi được), vỉa hè |
| `BUS_STOP`, `BUS_LANE`, `TRAM_STOP`, `RAIL_CROSS`, `AIRPORT`, `TRUCK` | Toạ độ trạm, làn xe |
| `FERRY`, `RIDES.ferry` | Bến tàu du lịch (ô `ferry`): tàu chạy dọc x 23,6 tới z −21,6 rồi quay ra (`back`); mặt nước phía bắc z < −18,4 (biển ở Bãi biển, hồ ở bản đồ khác); `M.ferry/pier`, view `ferryMesh` |
| `M.seaBridge`, `view.seaBridge` | Bãi biển: làn xe buýt, đường ray, đường băng bắc qua biển vẽ thành cầu (dầm, thành cầu, lan can, trụ) |
| `BRIDGE`, `STAIRS`, `br`, `bridgeY`, `onBridge` | Cầu qua đường (ô `bridge`; hình `M.footBridge`: mái vòm ống xanh + vòng tròn, viền 7 màu, cột chữ Y, bậc thang viền đỏ/xanh, cầu thang 2 đầu chạy dọc vỉa hè vuông góc với cầu (`STAIRS`, từ mép nam mặt cầu xuống phía nam; vách cầu thang trong `boxes` để người dưới đất chỉ lên từ chân thang, bên tây chừa lối x 13…14,1); `br` = BRIDGE rộng thêm theo nâng cấp `bridgeW`, view `buildBridge`): qua 2 làn chỉ ở dải z −0,6…1,2, người trên cầu được nâng lên (`bridgeY`), xe không dừng chờ người trên cầu |

## Các hàm chính của `Sim`

| Nhóm | Hàm |
|---|---|
| Khởi tạo, mở ô | `constructor`, `build(id)` (tạo trạm khi mở ô), `unlock`, `boxes` (vật cản), `rebuildGrid` |
| Mỗi khung hình | `update` → `updatePlayer`, `updateStations`, `updateCounter`, `updateCustomer`, `updateStaff`, `updateDelivery`, `updateRide`, `updateTruck`, `updateEvents` |
| Nhân viên | `runnerStep` (bưng bánh), `waiterStep`, `cleanerStep`, `farmerStep` (nông dân, dùng `feedOf`), `stockerStep` (nhân viên kho, dùng `stockDst`) |
| Tìm đường | `walkable`, `findPath` (A* trên lưới 0,5 m: x −26…42, z −13…14), `walk` |
| Chuyền đồ | `give` (người → chồng), `take` (chồng → người), `dump` (thùng rác) |
| Tiền, tiến trình | `buyUpgrade`, `buyDish`, `shopReq`, `checkProgress`, `brandGain` / `brandCap`, `branchReady`, `maxedOut` |
| Gợi ý | `goal` (mục tiêu kế tiếp), `hint` (việc nên làm ngay) |
| Cuối chi nhánh | `lateGame`, `newBig` / `updateBig` / `bigInfo` (hợp đồng ca), `badgeProg` / `badgeReward`, `stockT` (thời gian không hết hàng) |
| Khách ở trạm | `rideBase` (dùng chung cho `rideChance`), `rideMoodNow` → `rideMood` {lv, why, at} |
| Lưu | `toSave`, `branchSave` |

Trạm có các chồng đồ dạng `pile(item, max, x, y, z)`: `in` / `ins` là khay vào, `out` là khay ra. Người chơi dừng trong `zone` của trạm thì tự chuyền đồ.

## Toạ độ bản đồ (đơn vị mét, trục z dương là phía dưới màn hình)

- Tiệm: x −10…12, z −9…8,4. Sân mở rộng tới z 14. Tường sau bếp ở z −9.
- Bếp (hàng trên cùng, z ≈ −6): máy nhào x −6,4 · bàn topping x −1,5 · tủ đệm x 1,05 · lò x 4 và 8.
- **Trái tiệm (x < −10,4)**: nông trại (4 ruộng, cối xay, máy ép, chuồng bò).
- **Chuồng gà** (`coop`): box (−23,8; 5,6) 2,6×1,8, đứng ở (−23,8; 3,6); lúa vào bên trái, rổ trứng ra bên phải.
- **Sau tiệm, góc phải**: kho lạnh (10,4; −10,8), pallet (`PALLET` 12,35; −11,2). Xe tải (`TRUCK`) chạy làn nam (x 16,2) từ phía bắc (z −60), 5 m cuối tấp vào chỗ đỗ x 13,9 z −13, dỡ xong tấp ra làn chạy tiếp về phía nam (z 60), không quay đầu. Vùng đi `[3, 12.9, −12.6, −9.4, 'cold']` + lối nối lề phải `[12.2, 13.4, −9.6, −8.4]`.
- **Phố dân cư** (z 20,3…23,7): có Khu dân cư thì đi bộ được từ vỉa hè dọc đường lớn (x 13…15,1, z 13,6…20,3) xuống phố, dãy nhà 1 (x 2,4…15,1); Khu dân cư 2 mở thêm dãy nhà 2 (x −14…2,4).
- **Che nhân vật**: tường tiệm (sau bếp, trái) và nhà lớn (kho lạnh, chuồng bò, chuồng gà, máy làm phô mai, gọi `view.occluder(o)`) nằm giữa camera và nhân vật thì mờ đi (dò tia mỗi 0,1 giây trong `render`).
- **Sau bếp (z −12,6…−9,4)**: lối đi và máy làm phô mai (1, −11,6), có ống qua tường vào tủ đệm.
- **Luật làn** (`LANE_S` 16,2 chạy về nam, `LANE_N` 18,2 chạy về bắc; `vehicles()`, `vehBlocked()`, `bikePos()` trong sim.js): xe buýt, xe tải, xe máy giao hàng cùng làn thì xe sau dừng chờ xe trước; xe ra/vào làn hoặc rẽ phải nhường xe đang trên làn (cả 2 làn phố dân cư); xe buýt / xe tải chỉ xuất hiện ở đầu đường khi chỗ đó trống. Xe máy dừng chờ thì chuyến giao lâu hơn tương ứng.
- **Phải tiệm**: đường + bãi giữ xe (x 13…25,6), làn xe buýt 2 làn (x 15,1…19,3), ga tàu (x ≈ 28,6), đường ray (x 31), sân bay (nhà ga x ≈ 43, đường băng x 52).

## Quy tắc khi sửa

- **Bản lưu cũ phải nạp được**: chỉ thêm trường, ô hoặc nâng cấp mới. Không đổi hay xoá `id` đã có trong `PADS`, `UPGRADES`, `DISHES`.
- Bản lưu trên mây giới hạn 4.000 ký tự; simtest kiểm tra dưới 3.500.
- Đổi giá hoặc tốc độ xong chạy `node tools/simtest.mjs 45` để bot chơi thử 45 phút.
- Thử trên trình duyệt: phục vụ thư mục `public/` ở `localhost` (có biến `window.__game` để nạp bản lưu thử).
- Đưa lên web: `./deploy.sh hosting` (Firebase project `yuhpizza`).
- **Nhiều phiên cùng sửa một thư mục**: làm trong git worktree riêng, rebase lên `origin/main` rồi mới push, để không gom nhầm phần đang sửa dở của phiên khác.

← [Mục lục](README.md)
- **Phòng VIP** (−13,2; 11,3) cửa quay ra sân: chỗ máy món phụ z 11,1 (ngay thảm đỏ) chuyển xuống sát hàng rào dưới sân (`SIDE_TURN`, x −7,6, quay mặt lên); có phòng VIP thì hàng rào trái sân chừa lối z 10,4…12,2 (`view.yardFenceL`).
