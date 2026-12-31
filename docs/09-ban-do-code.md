# Bản đồ code (dành cho agent / lập trình viên)

Đọc file này trước khi sửa code. Luật của dự án ở `../CLAUDE.md` và chuẩn chung ở `../STANDARD.md`.

## Các file trong `public/`

| File | Vai trò |
|---|---|
| `sim.js` | **Toàn bộ luật chơi**, không đụng DOM hay Three.js, chạy được trong Node. Chứa mọi bảng dữ liệu (xem bên dưới) và class `Sim` |
| `view.js` | Vẽ 3D bằng Three.js: dựng cảnh, thêm mô hình khi mở ô (`addUnlocked`), vòng vẽ mỗi khung hình (`render`), trang trí (`buildDecor`), zoom |
| `models.js` | Mô hình 3D dựng bằng code (class `Build` ghép khối): máy móc, nhân vật, xe, đồ vật (`itemGeos`, `ITEM_H`) |
| `floor2.js` | Hình 3D của tầng 2 theo 5 chủ đề (sàn, cầu thang, thang máy, bàn VIP, quầy bar, bếp, sân khấu). Xem [13-tang-2.md](13-tang-2.md) |
| `app.js` | Điều khiển và giao diện: cần gạt, bảng nâng cấp, thanh trên cùng, lưu trên máy, vòng game |
| `quests.js` | Giao diện phần mở rộng: nhiệm vụ, thành tích, chuyên môn hoá, điều kiện lên cấp, bảng Chi nhánh và cây kỹ năng chuỗi, câu thông báo sự kiện |
| `icons.js` | Icon SVG cho nâng cấp và tab (`icon(id)`, `coin()`). Không dùng emoji |
| `board.js` | Giao diện bảng xếp hạng (`boardBody`); đọc / ghi ở `cloud.js` (`pushBoard`, `boardPage`, `boardCount`), điều khiển ở `app.js` (`sendBoard`, `showBoard`) |
| `cloud.js` | Lưu lên Firestore `saves/{mã tiệm}`, bảng xếp hạng `board/{SHA-256 của mã}`. Tab thử ở `localhost` không đẩy lên mây |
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
| `CARPARK`, `CAR_ROWS`, `SQUADS` | Bãi đỗ ô tô (đường nội bộ, 4 chỗ x, chỗ 0 ưu tiên; `CAR_ROWS` = các hàng z + đường nội bộ a của hàng, `fitCars` mở hàng theo nâng cấp `carLot`, view `buildCars`) và xe ưu tiên; `updateCars`, `this.cars.slots` (state free/in/park/out). Xe chạy theo `carPath`/`carPos` trong sim: tới từ phía nam theo làn bắc (`LANE_N`), rẽ phải vào nửa nam đường nội bộ; về theo nửa bắc, rẽ trái sang làn nam (`LANE_S`). Xe nằm trong `vehicles()` nên nhường nhau với xe buýt, xe tải, xe máy; đường nội bộ có xe thì xe đỗ chờ (`aisleBusy`) |
| `DECOR` | Đồ trang trí (id chỉ thêm vào cuối). Lưu `decor` (mảng id) + `floorStyle`; `decorVui` cộng vào `moodBase` và `tipMult`; `decorCost`, `buyDecor`, `setFloor`, event `decor`. Hình: `M.painting/tablecloth/fishTank/piano/fountain`, `M.FLOOR_STYLES`, `view.layFloor()` |
| `STAFF_ROLE`, `STAFF_MAX`, `staffName` | Nhân viên có tên (theo id ô thuê, không trùng) và cấp. Agent có `pad` = id ô; cấp lưu trong `up['n.<id ô>']`; `staffLv`, `staffBoost`, `staffCost`, `buyStaff`, `crew`. Bảng tên trên đầu: `tagTex` trong view.js |
| `DISHES`, `SIDE_Z` | Máy món phụ (kể cả món riêng của từng bản đồ; `need` = ô cần có, món cấp 7+ cần `yard`). `SIDE_Z` = các chỗ đặt máy trong cột trái; món riêng thế chỗ theo `z` gốc (`dishShown` so `s.dish.z`) |
| `RECIPES`, `SKUS`, `INGS` | Loại bánh, nguyên liệu mỗi loại cần, nguồn nguyên liệu (thêm vào cuối: `egg` từ `coop`, SKU 6 Trứng bacon) |
| `F2`, `F2_K`, `F2_AT`, `STAIR2`, `LIFT2`, `BAR_DRINKS`, `RESV`, `LIVE` | Tầng 2: mặt bằng, hệ số giá (`costOf`), đồ uống, bàn đặt trước, Giờ Nhạc Sống. Vật thuộc tầng 2 có `f: 2` |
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
| **`roadSegs(sim)`, `M.roads`, `view.buildRoads`** | Bộ đường chung: đường lớn, phố dân cư, lối vào + nền bãi xe máy, bãi ô tô, chỗ tấp xe tải đều khai báo ở `roadSegs` (sim.js) và vẽ bằng một hàm (cùng màu nhựa, bó vỉa, vạch mép, vạch giữa, gạch vỉa hè). Hai đường gặp nhau thì bó vỉa / vạch / vỉa hè tự hở thành ngã rẽ. Thêm đường mới = thêm 1 dòng vào `roadSegs`, không vẽ riêng. Có thêm đường / nâng cấp bãi thì gọi `buildRoads()` |
| `WEST_WALK`, `EAST_WALK` | Vỉa hè 2 bên đường lớn (x 16,2–22,4 và 27,6–30); khách đi bộ ưu tiên đi trên vỉa hè (lưới `slow`) |
| `RIVER`, `M.riverBanks`, `M.roadBridge`, `view.overWater` | Sông chảy ngang phía bắc mọi bản đồ (z −41…−30, mặt nước thấp 2,6 m), có kè 2 bờ. Đường lớn, đường ray, đường băng qua sông (và qua biển ở Bãi biển, z < −50) bằng cùng một kiểu cầu xe; không có cầu đi bộ |
| `FLOOR`, `yardEnd`, `K_X`, `BK`, `BK2`, `CZ`, `SIDE_X`, `TABLES` | Mặt bằng tiệm: vị trí máy, quầy, bàn lấy từ đây. Đồ ngoài trời đặt theo `sim.yardEnd` (mép sân hiện tại), mở `yard` / `yard2` / `kitchenXL` thì view dựng lại nên đồ chạy ra theo |
| `STREET`, `HOUSES`, `DRONE_DOCK`, `LUNCH` | Khu dân cư: đường ngang z 40 (vỉa hè 2 bên rộng 2 m), 14 nhà chia 2 khu (`d` = 1 gần, 2 xa) + 2 toà chung cư `d` = 3 ở cuối mảng (x −20; ô `homes3`, `homePay`, getter `lunch`), bãi đỗ drone |
| `KZ`, `WZ`, `XL_AFTER`, `sim.kz` | Mở rộng bếp (ô `kitchenXL`): `sim.kz` = KZ (−3,2) khi có ô, mọi toạ độ z của hàng máy phía sau (máy nhào, bàn topping, lò, tủ đệm, quầy giao, băng chuyền 1–2) cộng thêm `kz`; tường sau / sàn / bảng tên lùi `view.wz` = WZ (−3,6). Bản cũ đã có ô trong `XL_AFTER` thì tự được mở rộng. Mua giữa chừng: `build('kitchenXL')` dời trạm, view gọi `setSim` dựng lại. Máy phô mai, kho lạnh, xe tải, pallet đặt sau tường mới |
| `WALK`, `SIDEWALKS` | Vùng đi được (cột thứ 5 là id ô cần có thì vùng đó mới đi được), vỉa hè |
| `BUS_STOP`, `BUS_LANE`, `TRAM_STOP`, `RAIL_CROSS`, `AIRPORT`, `TRUCK` | Toạ độ trạm, làn xe |
| `FERRY`, `RIDES.ferry` | Bến tàu du lịch (ô `ferry`) ở bờ nam sông x 34,6: tàu chạy dọc sông từ phía đông vào rồi quay ra (`back`), đậu ở `FERRY.berth[cấp cảng]`; `M.ferry/pier`, view `ferryMesh` |
| `BRIDGE`, `STAIRS`, `br`, `bridgeY`, `onBridge` | Cầu qua đường (ô `bridge`, z 9,4…11,2, phía nam cửa tiệm; hình `M.footBridge`). Phía tiệm: 1 cầu thang thẳng, hẹp 1,4 m (`ww`), hướng về nhà hàng. Phía bãi xe: 2 cầu thang dọc vỉa hè, 1 xuống phía nam, 1 xuống phía bắc. Vách cầu thang nằm trong `boxes` để người dưới đất chỉ lên từ chân thang. `br` = BRIDGE rộng thêm theo nâng cấp `bridgeW`. `bridgeY` trả độ cao người đi (> 0 trên cầu, < 0 dưới hầm), xe không dừng chờ người trên cầu / dưới hầm |
| `TUNNEL`, `M.tunnelGates` | Hầm đi bộ (ô `tunnel`, z −6…−4,2): 2 miệng hầm có mái kính và biển xanh, người đi vào chìm dần xuống dưới mặt đường |

## Các hàm chính của `Sim`

| Nhóm | Hàm |
|---|---|
| Khởi tạo, mở ô | `constructor`, `build(id)` (tạo trạm khi mở ô), `unlock`, `boxes` (vật cản), `rebuildGrid` |
| Mỗi khung hình | `update` → `updatePlayer`, `updateStations`, `updateCounter`, `updateCustomer`, `updateStaff`, `updateDelivery`, `updateRide`, `updateTruck`, `updateEvents` |
| Nhân viên | `runnerStep` (bưng bánh), `waiterStep`, `cleanerStep`, `farmerStep` (nông dân, dùng `feedOf`), `stockerStep` (nhân viên kho, dùng `stockDst`) |
| Tìm đường | `walkable`, `findPath` (A* trên lưới 0,5 m: x −37…57,5, z −30…44,5), `walk` |
| Chuyền đồ | `give` (người → chồng), `take` (chồng → người), `dump` (thùng rác) |
| Tiền, tiến trình | `buyUpgrade`, `buyDish`, `shopReq`, `checkProgress`, `brandGain` / `brandCap`, `branchReady`, `maxedOut` |
| Gợi ý | `goal` (mục tiêu kế tiếp), `hint` (việc nên làm ngay) |
| Cuối chi nhánh | `lateGame`, `newBig` / `updateBig` / `bigInfo` (hợp đồng ca), `badgeProg` / `badgeReward`, `stockT` (thời gian không hết hàng) |
| Khách ở trạm | `rideBase` (dùng chung cho `rideChance`), `rideMoodNow` → `rideMood` {lv, why, at} |
| Lưu | `toSave`, `branchSave` |

Trạm có các chồng đồ dạng `pile(item, max, x, y, z)`: `in` / `ins` là khay vào, `out` là khay ra. Người chơi dừng trong `zone` của trạm thì tự chuyền đồ.

## Toạ độ bản đồ (đơn vị mét, trục z dương là phía dưới màn hình)

- Tiệm: x −14…16, z −10,2…11,4. Sân tới z 20, đã Mở rộng sân thì tới z 27. Cửa trước trên hàng rào phải z 0,6…5,2, cửa sau trên tường trái z −3,5…−1,7.
- Bếp (hàng sau, z −7): máy nhào x −9,6 · bàn topping x −3,8 · tủ đệm x −0,7 · lò x 3,4 và 8,3 · quầy giao x 13. Hàng thứ 2 z −5,2. Quầy bán z 0,6. Máy món phụ dọc tường trái x −13,1.
- **Trái tiệm (x −37…−15)**: nông trại (`FARM`; 4 ruộng ở x −25,5, cối xay, máy ép, chuồng bò, chuồng gà).
- **Chuồng gà** (`coop`): box (−33,4; 8,2) 2,6×1,8, đứng ở (−33,4; 6,2); lúa vào bên trái, rổ trứng ra bên phải.
- **Sau tiệm, góc phải**: kho lạnh (13,2; −18,6), pallet (`PALLET` 18,2; −18,6). Xe tải (`TRUCK`) chạy làn nam từ phía bắc, tấp vào chỗ đỗ x 20,9 z −20,6, dỡ xong tấp ra làn chạy tiếp về phía nam, không quay đầu. Bãi biển: tàu hàng đậu dưới sông thay xe tải.
- **Phố dân cư** (z 35,8…44,2): có Khu dân cư thì đi bộ được từ vỉa hè dọc đường lớn xuống phố, dãy nhà 1 (x 3,4…22,4); Khu dân cư 2 mở thêm dãy nhà 2 (x −22…3,4).
- **Che nhân vật**: tường tiệm (sau bếp, trái) và nhà lớn (kho lạnh, chuồng bò, chuồng gà, máy làm phô mai, gọi `view.occluder(o)`) nằm giữa camera và nhân vật thì mờ đi (dò tia mỗi 0,1 giây trong `render`).
- **Sau bếp (z −19,9…−15)**: lối đi và máy làm phô mai (−0,7; −18,6), có ống qua tường vào tủ đệm.
- **Luật làn** (`LANE_S` 23,7 chạy về nam, `LANE_N` 26,3 chạy về bắc; `vehicles()`, `vehBlocked()`, `bikePos()` trong sim.js): xe buýt, xe tải, xe máy giao hàng cùng làn thì xe sau dừng chờ xe trước; xe ra/vào làn hoặc rẽ phải nhường xe đang trên làn (cả 2 làn phố dân cư); xe buýt / xe tải chỉ xuất hiện ở đầu đường khi chỗ đó trống. Xe máy dừng chờ thì chuyến giao lâu hơn tương ứng.
- **Phải tiệm**: vỉa hè, đường lớn (x 22,4…27,6), bãi xe máy (x 31,2…40,8, z từ −8,7 lên bắc), bãi ô tô (z từ 15 xuống nam), ga tàu (x 43,6), đường ray (x 47,2), sân bay (nhà ga x 55, đường băng x 69).

## Quy tắc khi sửa

- **Bản lưu cũ phải nạp được**: chỉ thêm trường, ô hoặc nâng cấp mới. Không đổi hay xoá `id` đã có trong `PADS`, `UPGRADES`, `DISHES`.
- Bản lưu trên mây giới hạn 4.000 ký tự; simtest kiểm tra dưới 3.500.
- Đổi giá hoặc tốc độ xong chạy `node tools/simtest.mjs 45` để bot chơi thử 45 phút.
- Dời hoặc thêm item xong chạy đủ 2 phép kiểm tra: `node tools/reachcheck.mjs` (tới được mọi ô mua, mọi trạm trên 5 bản đồ) và `tools/layoutcheck.js` (dán vào Console: `run()` soi item đè nhau ở 4 giai đoạn × 5 bản đồ, `runPads(map)` soi từng ô mua lúc hiện ra).
- Thử trên trình duyệt: phục vụ thư mục `public/` ở `localhost` (có biến `window.__game` để nạp bản lưu thử).
- Đưa lên web: `./deploy.sh hosting` (Firebase project `yuhpizza`).
- **Nhiều phiên cùng sửa một thư mục**: làm trong git worktree riêng, rebase lên `origin/main` rồi mới push, để không gom nhầm phần đang sửa dở của phiên khác.

← [Mục lục](README.md)
- **Phòng VIP** (−13,2; 11,3) cửa quay ra sân: chỗ máy món phụ z 11,1 (ngay thảm đỏ) chuyển xuống sát hàng rào dưới sân (`SIDE_TURN`, x −7,6, quay mặt lên); có phòng VIP thì hàng rào trái sân chừa lối z 10,4…12,2 (`view.yardFenceL`).
