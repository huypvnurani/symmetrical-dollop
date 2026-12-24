// Luật chơi của tiệm pizza — thuần logic, không đụng DOM/Three.js nên chạy được cả trong Node (tools/simtest.mjs).
// Toạ độ: mặt sàn x (phải) – z (về phía người xem), đơn vị ~ 1 mét.
// Bên trái tiệm là nông trại (ruộng lúa mì, cối xay), bên phải là đường, quầy giao hàng và bãi giữ xe.
// Bản lưu cũ (v1) vẫn nạp được: chỉ thêm trường mới, không đổi id ô/nâng cấp đã có.

export const BASE_PRICE = 5;
export const IMPORT_ALL_LV = 5; // cấp tiệm mở nút Nhập đều tất cả nguyên liệu
// ---------- mặt bằng (tools/layoutcheck.mjs kiểm tra không có gì đè lên nhau) ----------
export const FLOOR = { x0: -14, x1: 16, z0: -10.2, z1: 11.4, yardZ1: 20, yardZ2: 27 }; // yardZ2: mép sân khi đã Mở rộng sân (`yard2`)
export const DOOR = { x: 19.4, inZ: 2, outZ: 3.9, z0: 0.6, z1: 5.2 }; // z0…z1: khe cửa trên hàng rào phải
export const BACK_DOOR = { z0: -3.5, z1: -1.7 }; // cửa sau trên tường trái, ra nông trại
// Mở rộng bếp: tường sau lùi WZ, hàng máy phía sau (máy nhào, bàn topping, lò, tủ đệm, quầy giao, băng chuyền) lùi KZ.
// Ô mở rộng bếp phải có trước các ô trong XL_AFTER; bản cũ đã có chúng thì tự được mở rộng.
export const KZ = -3.2; export const WZ = -3.6;
// Hàng máy sau (BK), hàng máy thứ 2 (BK2), băng chuyền 2 chạy sau lò (BELT2_Z), dãy quầy bán (CZ); K_X: vị trí ngang từng máy
export const BK = -7; export const BK2 = -5.2; export const BELT2_Z = -8.6; export const CZ = 0.6;
export const K_X = { mixer: -9.6, prep: -3.8, rack: -0.7, oven: 3.4, oven2: 8.3, deliv: 13 };
export const BELT1 = { x: -6.7, len: 2.8, from: -7.9, to: -5.3 }; // băng chuyền bột (hàng sau và hàng thứ 2): giữa máy nhào và bàn topping
export const SIDE_X = -13.1; // cột máy món phụ sát tường / hàng rào trái
export const MILL = { x: -17.6, z: -7.6 };
export const DAIRY = { x: -0.7, z: -18.6 }; // sau tường bếp, thẳng hàng Tủ đệm (ống phô mai chạy qua tường)
export const HEATER = { x: -9, z: 0.4 };
export const BIN_AT = [-11.3, 0.6]; // chỗ đứng bỏ rác
export const BOOTH = { x: 36, z: -6.2 }; // chòi giữ xe
export const STALL = { x: 34.6, z: 9.6 }; // xe đẩy pizza Phố cổ
export const BIKE_AT = (i) => [18.7, -11 + i * 2.2]; // chỗ đỗ xe giao hàng (i = -1, 0, 1)
export const ROAD_N = -66; export const ROAD_S = 74; // hai đầu đường lớn, xe hiện ra / biến mất ở đây
const XL_AFTER = ['oven2', 'belt2', 'delivery', 'dairy', 'cold', 'cashier3', 'mixer2', 'prep2']; // hàng máy thứ 2 (máy nhào 2, bàn topping 2) cũng lùi vào phần bếp mới
const QUEUE_MAX = 5;
const HAND_CD = 0.09;         // giây giữa 2 lần chuyền đồ
const SWITCH_T = 0.6;         // giây nghỉ khi đổi từ bỏ xuống sang lấy lên (hoặc ngược lại) ở cùng 1 ô
const STOP_T = 0.25;          // đứng yên bao lâu trong vòng tròn thì bắt đầu làm
const DWELL_T = 0.8;          // hoặc lững thững trong vòng tròn bao lâu (đi ngang qua thì không tính)
const OFFLINE_MAX = 2 * 3600; // vắng mặt tính tối đa 2 giờ; kỹ năng chuỗi Ca trực vắng mặt (`away`) mỗi cấp +1 giờ
const MOOD0 = 50;             // độ vui lúc khách mới vào (0–100)

// Vùng đi được [x0, x1, z0, z1]; z1 = null → mép sàn trong tiệm (tuỳ đã mở sân chưa)
const WALK = [
  [-13.6, 15.6, -9.8, null], // trong tiệm
  [-13.6, 15.6, -13.4, -9.8, 'kitchenXL'], // phần bếp mở rộng (tường sau lùi)
  [15.5, 17, 1.1, 4.7],     // cửa chính bên phải
  [16.3, 41.6, -24.5, 15],  // vỉa hè đường lớn + đường + bãi giữ xe
  [27.6, 41.6, -29.6, -24.5, 'ferry'],  // bờ sông, bến tàu du lịch
  [27.6, 41.6, 15, 37, 'carpark'],      // bãi ô tô
  [41.6, 45, -10, 8, 'tram'],           // sân trước ga tàu điện
  [45, 51, 5.4, 7.4, 'airport'],        // vạch qua đường ray tới sân bay
  [51, 57, 2.6, 10.2, 'airport'],       // sảnh nhà ga sân bay
  [-15, -13.4, -3.4, -1.8], // cửa sau bên trái
  [-36.6, -14.4, -12.2, 10],  // nông trại
  [-16.4, 9, -19.9, -15, 'barn'],       // lối sau bếp (đã mở rộng) tới máy làm phô mai
  [-16.4, -14.6, -15.2, -12, 'barn'],   // nối nông trại với lối sau bếp
  [9, 19.7, -20.2, -15],               // sân sau tiệm (mở sẵn để đi tới ô mua kho lạnh): kho lạnh + pallet xe tải
  [16.3, 22.4, 15, 44.2],               // vỉa hè dọc đường lớn xuống trạm xe buýt, khu dân cư (có sẵn để đi tới ô mua)
  [3.4, 22.4, 35.8, 44.2, 'homes1'],    // phố dân cư (dãy nhà 1)
  [-22, 3.4, 35.8, 44.2, 'homes2'],     // phố dân cư (dãy nhà 2)
];

// Công thức pizza: mỗi 3 cấp "Công thức" lên 1 loại bánh mới (đổi cả hình bánh).
// Từ Pizza xúc xích phải có cối xay bột riêng, từ Pizza hải sản phải có thêm ruộng thứ 2.
export const RECIPES = ['Pizza cà chua', 'Pizza phô mai', 'Pizza xúc xích', 'Pizza hải sản', 'Pizza thập cẩm'];
export const tierOf = (l) => Math.min(RECIPES.length - 1, Math.floor(l / 3));
const RECIPE_NEED = [null, null, 'mill', 'farm2', 'farm2'];

// Chi nhánh: mỗi chi nhánh một khung cảnh, tiền bán được nhân thêm
// Bản đồ chi nhánh: mỗi chi nhánh một bản đồ có luật riêng, hết 5 bản đồ thì lặp lại
export const MAPS = [
  { name: 'Phố thường', info: 'Tiệm tiêu chuẩn' },
  { name: 'Phố cổ', info: 'Phố nhỏ khách du lịch đông hơn 30%, đoàn khách tới dày hơn. Giờ cao điểm dài 50 giây. Món riêng: bánh mì bơ tỏi, trà sen' },
  { name: 'Bãi biển', info: 'Đồ lạnh từ bến cá rẻ một nửa, du thuyền chở 8–10 khách VIP. Món riêng: nước dừa, kem trái cây, sinh tố xoài' },
  { name: 'Phố đêm', info: 'Đêm chiếm 70% thời gian: ban đêm khách ngồi lâu hơn nhưng boa đậm hơn. Món riêng: xiên nướng' },
  { name: 'Đồi thông', info: 'Trời lạnh, phải có lò sưởi khách mới vui. Món riêng: pizza nấm rừng, socola nóng, súp bí đỏ' },
];
export const BRANCHES = MAPS.map((m) => m.name);
const OLD_MAP = [0, 2, 3, 4]; // bản lưu cũ chưa có `map`: chi nhánh b dùng cảnh thứ b % 4
export const branchName = (b, map = b % MAPS.length) => MAPS[map].name + (b >= MAPS.length ? ' ' + (Math.floor(b / MAPS.length) + 1) : '');
const CROP_ITEMS = ['wheat', 'tomato', 'grass'];
const inMap = (o, m) => (o.maps ? o.maps.includes(m) : !(o.noMaps || []).includes(m));

// Nông trại: 4 ô ruộng dùng chung, đứng ở biển báo đầu ruộng để đổi cây trồng
// maps: cây chỉ trồng được ở các bản đồ này (nấm: đặc sản Đồi thông)
export const CROPS = { w: { item: 'wheat', name: 'Lúa mì' }, t: { item: 'tomato', name: 'Cà chua' }, g: { item: 'grass', name: 'Cỏ cho bò' }, m: { item: 'mush', name: 'Nấm', maps: [4] } };
const FIELD_Z = { farm: -9, farm4: -3.4, farm2: 2.2, farm3: 7.8 };
export const FARM = { x: -25.5, cart: -21.4, sign: -29.2, x0: -37, x1: -15, z0: -12.6, z1: 10.4 }; // tâm ruộng, xe chở, biển báo, hàng rào nông trại
// Cây trồng khi mới mở ruộng: mỗi ruộng một loại (lúa, cà chua, cỏ; ruộng 4 là nấm ở Đồi thông, nơi khác là lúa vì tiệm lớn cần 2 ruộng lúa). Người chơi đổi sau ở biển báo.
const FIELD_CROP = { farm: 'w', farm2: 't', farm3: 'g', farm4: 'm' };
// Nguyên liệu topping: chưa có nguồn riêng thì mua sẵn, không giới hạn. Có máy ép / chuồng bò / kho lạnh thì phải chở tới
// Tủ đệm cạnh bàn topping; hết thì các loại bánh cần nó "hết hàng". Mỗi hũ / khối / thùng đủ cho PORTION bánh.
// src = ô làm ra nguyên liệu; crop = cây trồng làm ra (nấm: ruộng trồng nấm, chở thẳng vào tủ đệm). Chỉ thêm vào cuối ING_IDS (bản lưu).
export const INGS = { sauce: { name: 'Sốt cà chua', src: 'press' }, cheese: { name: 'Phô mai', src: 'barn' }, cold: { name: 'Đồ lạnh', src: 'cold' }, mush: { name: 'Nấm', crop: 'm' }, egg: { name: 'Trứng', src: 'coop' } };
export const ING_IDS = ['sauce', 'cheese', 'cold', 'mush', 'egg'];
export const PORTION = 10;
export const RACK_MAX = 8;
const COLD_MAX = 12;
// Loại bánh: khách gọi nhiều loại trong 1 đơn; loại cao giá hơn
export const SKUS = [
  { name: 'Cà chua', need: ['sauce'] },
  { name: 'Phô mai', need: ['sauce', 'cheese'] },
  { name: 'Xúc xích', need: ['sauce', 'cheese', 'cold'] },
  { name: 'Hải sản', need: ['sauce', 'cheese', 'cold'] },
  { name: 'Thập cẩm', need: ['sauce', 'cheese', 'cold'] },
  { name: 'Nấm rừng', need: ['sauce', 'cheese', 'mush'] }, // chỉ ở Đồi thông
  { name: 'Trứng bacon', need: ['sauce', 'cheese', 'egg'] }, // có Chuồng gà
];
// Xe tải chở đồ lạnh theo đường đất phía nam nông trại tới kho lạnh, trả tiền theo thùng
// Xe tải tiếp tế: chạy làn trong bên phải từ phía bắc xuống, đỗ sau tiệm, dỡ thùng ra pallet; người chơi / nhân viên kho bưng vào kho lạnh
export const TRUCK = { x: 20.9, stopZ: -20.6, fromZ: ROAD_N, toZ: ROAD_S + 4, crates: 4, every: 40, speed: 10 };
// Làn đường dọc: LANE_S chạy về phía nam (z tăng: xe buýt, xe tải, xe máy về), LANE_N chạy về phía bắc (xe máy đi giao)
export const LANE_S = 23.7; export const LANE_N = 26.3;
export const PALLET = { x: 18.2, z: -18.6 };

// Món phụ: mua máy trong mục Thực đơn, khách ngồi ăn sẽ gọi thêm, phải mang tới tận bàn
export const DISHES = [
  { id: 'drink', lv: 2, name: 'Nước ngọt', cost: 250, price: 3, z: 3.4, t: 3, noMaps: [2, 4] },
  { id: 'icecream', lv: 3, name: 'Kem', cost: 900, price: 5, z: 5.9, t: 4 },
  { id: 'chicken', lv: 5, name: 'Gà rán', cost: 2200, price: 8, z: 8.4, t: 5, noMaps: [1, 2] },
  // Món riêng của từng bản đồ: thế chỗ máy món phụ thường
  { id: 'garlic', lv: 4, name: 'Bánh mì bơ tỏi', cost: 1600, price: 7, z: 8.4, t: 4, maps: [1] },
  { id: 'coconut', lv: 2, name: 'Nước dừa', cost: 300, price: 4, z: 3.4, t: 3, maps: [2] },
  { id: 'fruitice', lv: 4, name: 'Kem trái cây', cost: 1600, price: 7, z: 8.4, t: 4, maps: [2] },
  { id: 'cocoa', lv: 2, name: 'Socola nóng', cost: 320, price: 4, z: 3.4, t: 3, maps: [4] },
  // Cấp 7–10: máy đặt tiếp cột trái ngoài sân (z 14,7 / 16,9 / 18,9) nên cần Mở sân. Món riêng bản đồ thế chỗ theo z như trên.
  { id: 'coffee', lv: 7, name: 'Cà phê sữa đá', cost: 14000, price: 11, z: 14.7, t: 4, need: ['yard'], noMaps: [1, 2, 4] },
  { id: 'lotustea', lv: 7, name: 'Trà sen', cost: 14000, price: 11, z: 14.7, t: 4, need: ['yard'], maps: [1] },
  { id: 'smoothie', lv: 7, name: 'Sinh tố xoài', cost: 14000, price: 11, z: 14.7, t: 4, need: ['yard'], maps: [2] },
  { id: 'pumpkin', lv: 7, name: 'Súp bí đỏ', cost: 14000, price: 12, z: 14.7, t: 5, need: ['yard'], maps: [4] },
  { id: 'tiramisu', lv: 8, name: 'Bánh tiramisu', cost: 24000, price: 15, z: 16.9, t: 5, need: ['yard'], noMaps: [3] },
  { id: 'skewer', lv: 8, name: 'Xiên nướng', cost: 24000, price: 15, z: 16.9, t: 5, need: ['yard'], maps: [3] },
  { id: 'lava', lv: 10, name: 'Bánh socola tan chảy', cost: 60000, price: 20, z: 18.9, t: 6, need: ['yard'] },
];
const SIDE_Z = [3.4, 5.9, 8.4, 14.7, 16.9, 18.9]; // các chỗ đặt máy món phụ (cột trái, x SIDE_X); z 11,9…13,7 chừa lối vào phòng VIP
const DISH = Object.fromEntries(DISHES.map((d) => [d.id, d]));

// Ô mở khoá trên sàn. Chỉ cần mở bàn thứ 2 (hướng dẫn), sau đó mua theo thứ tự nào cũng được.
export const PADS = [
  { id: 'table2', lv: 1, name: 'Bàn ăn', cost: 30, at: [1, 6.9] },
  { id: 'cashier', lv: 1, name: 'Thu ngân', cost: 45, at: [5.2, -2.3] },
  { id: 'mixerAuto', lv: 1, name: 'Máy nhào', cost: 60, at: [-12, -4.4] },
  { id: 'chef', lv: 1, name: 'Đầu bếp', cost: 90, at: [-6.7, -1.2] },
  { id: 'table3', lv: 1, name: 'Bàn ăn', cost: 110, at: [8, 6.9] },
  { id: 'cleaner', lv: 1, name: 'Dọn bàn', cost: 150, at: [-4.6, 3.2] },
  { id: 'belt1', lv: 2, name: 'Băng chuyền', cost: 220, at: [-6.7, -4.9] },
  { id: 'runner', lv: 2, name: 'Bưng bánh', cost: 320, at: [9.4, -2.3] },
  { id: 'guard', lv: 3, name: 'Người giữ xe', cost: 350, at: [36.4, -3.4], need: ['parking'] },
  { id: 'bridge', lv: 5, name: 'Cầu qua đường', cost: 3200, at: [20, 10.3], need: ['parking'] },
  { id: 'tunnel', lv: 5, name: 'Hầm đi bộ', cost: 2600, at: [20, -5.1], need: ['parking'] }, // hầm chui dưới đường từ bãi xe máy sang cạnh cửa tiệm
  { id: 'farm', lv: 3, name: 'Ruộng lúa mì', cost: 400, at: [-25.5, -9] },
  { id: 'waiter', lv: 2, name: 'Phục vụ bàn', cost: 400, at: [-9, 3.2], needAny: ['drink', 'coconut', 'cocoa'] },
  { id: 'waiter2', lv: 4, name: 'Phục vụ bàn', cost: 1800, at: [-9.6, 10], need: ['waiter'] },
  { id: 'belt2', lv: 3, name: 'Băng chuyền', cost: 480, at: [0.2, -5.2], need: ['kitchenXL'] },
  { id: 'parking', lv: 4, name: 'Bãi giữ xe', cost: 500, at: [36, -14], need: ['yard'] }, // phía trên cầu đi bộ
  { id: 'carpark', lv: 5, name: 'Bãi đỗ ô tô', cost: 3200, at: [36.2, 17], need: ['parking'] },
  { id: 'farmer', lv: 4, name: 'Nông dân', cost: 500, at: [-17.6, -1.4], need: ['mill'] },
  { id: 'farmer2', lv: 5, name: 'Nông dân', cost: 2200, at: [-17.6, -1.4], need: ['farmer', 'farm2'] },
  { id: 'mill', lv: 4, name: 'Cối xay bột', cost: 600, at: [-17.6, -7.6], need: ['farm'] },
  { id: 'kitchenXL', lv: 3, name: 'Mở rộng bếp', cost: 450, at: [-2, -2.6] }, // tường sau lùi 3 m, hàng máy phía sau lùi theo
  { id: 'oven2', lv: 3, name: 'Lò nướng', cost: 700, at: [8.3, -10.2], need: ['kitchenXL'] },
  { id: 'delivery', lv: 4, name: 'Giao hàng', cost: 1200, at: [13, -10.2], need: ['kitchenXL'] },
  { id: 'yard', lv: 4, name: 'Mở sân', cost: 2000, at: [-2.5, 9.6], need: ['table3'] },
  { id: 'table4', lv: 4, name: 'Bàn ăn', cost: 1500, at: [-6, 15.6], need: ['yard'] },
  { id: 'farm2', lv: 5, name: 'Ruộng 2', cost: 3500, at: [-25.5, 2.2], need: ['farm'] },
  { id: 'table5', lv: 5, name: 'Bàn ăn', cost: 4500, at: [1, 15.6], need: ['yard'] },
  { id: 'cleaner2', lv: 4, name: 'Dọn bàn', cost: 2800, at: [-4.6, 3.2], need: ['cleaner'] },
  { id: 'bike2', lv: 5, name: 'Xe giao 2', cost: 5500, at: [12.9, -4.6], need: ['delivery'] },
  { id: 'runner2', lv: 5, name: 'Bưng bánh', cost: 7500, at: [12.6, -1.6], need: ['runner'] },
  { id: 'table6', lv: 6, name: 'Bàn ăn', cost: 10000, at: [8, 15.6], need: ['yard'] },
  { id: 'yard2', lv: 6, name: 'Mở rộng sân', cost: 8000, at: [4.5, 18.2], need: ['table4', 'table5', 'table6'] }, // sân sâu thêm 5 m, bàn 5 lùi xuống cho thoáng
  { id: 'manager', lv: 4, name: 'Quản lý', cost: 6500, at: [12.4, 8.2] },
  { id: 'mixer2', lv: 3, name: 'Máy nhào 2', cost: 650, at: [-9.6, -5.2], need: ['mixerAuto', 'kitchenXL'] },
  { id: 'cashier2', lv: 3, name: 'Quầy bán 2', cost: 600, at: [5.2, -2.3], need: ['cashier'] },
  { id: 'prep2', lv: 4, name: 'Bàn topping 2', cost: 1400, at: [-3.8, -5.2], need: ['chef', 'kitchenXL'] },
  { id: 'busstop', lv: 4, name: 'Trạm xe buýt', cost: 1800, at: [19.6, 22.6], need: ['yard'] },
  { id: 'tram', lv: 5, name: 'Ga tàu điện', cost: 4500, at: [37, 2.6], need: ['busstop'] },
  { id: 'airport', lv: 6, name: 'Sân bay', cost: 12000, at: [37, 2.6], need: ['tram'] },
  { id: 'belt3', lv: 4, name: 'Băng chuyền', cost: 900, at: [-12.2, -3], need: ['mixer2', 'prep2'] }, // máy nhào 2 → bàn topping 2
  // Khu dân cư cho giao hàng: thêm đơn, xe chạy tới nhà; drone bay thẳng tới nhà
  { id: 'homes1', lv: 4, name: 'Khu dân cư', cost: 2500, at: [19.6, 27], need: ['delivery'] },
  { id: 'homes2', lv: 5, name: 'Khu dân cư 2', cost: 5000, at: [19.6, 27], need: ['homes1'] },
  { id: 'drone', lv: 6, name: 'Drone giao hàng', cost: 7000, at: [19.6, 27], need: ['homes2'] },
  { id: 'homes3', lv: 6, name: 'Khu chung cư', cost: 9000, at: [19.6, 27], need: ['drone'] }, // toà cao tầng: đơn 8–10 bánh, cao điểm trưa
  { id: 'cashier3', lv: 5, name: 'Quầy bán 3', cost: 2000, at: [5.2, -2.3], need: ['cashier2', 'kitchenXL'] },
  // Nguyên liệu: máy ép sốt (cà chua), chuồng bò (phô mai), kho lạnh + xe tải (đồ lạnh), thêm ruộng, nhân viên kho
  { id: 'press', lv: 2, name: 'Máy ép sốt', cost: 800, at: [-17.4, 3.7], need: ['farm'] },
  { id: 'barn', lv: 3, name: 'Chuồng bò sữa', cost: 2600, at: [-33.4, -7.4], need: ['farm'] },
  { id: 'coop', lv: 4, name: 'Chuồng gà', cost: 3000, at: [-33.4, 6.2], need: ['farm'] },
  // Máy làm phô mai sau tường bếp: có máy thì bò cho sữa (nhanh hơn), sữa vào máy, phô mai chạy theo ống thẳng vào tủ đệm
  { id: 'dairy', lv: 4, name: 'Máy làm phô mai', cost: 3200, at: [-0.7, -17.2], need: ['barn', 'kitchenXL'] },
  { id: 'farm3', lv: 5, name: 'Ruộng 3', cost: 5000, at: [-25.5, 7.8], need: ['farm2'] },
  { id: 'cold', lv: 4, name: 'Kho lạnh', cost: 4200, at: [13.2, -17.4], need: ['kitchenXL'] },
  { id: 'stocker', lv: 4, name: 'Nhân viên kho', cost: 3500, at: [-17.4, 7.6], need: ['press'] },
  { id: 'farm4', lv: 6, name: 'Ruộng 4', cost: 8000, at: [-25.5, -3.4], need: ['farm3'] },
  { id: 'heater', lv: 1, name: 'Lò sưởi', cost: 150, at: [-9, 0.5], maps: [4] },
  // Cấp tiệm 7–10: thêm người, xe giao 3, quầy bán 4, và mấy thứ kéo khách (phòng VIP, biển quảng cáo lớn, linh vật, xe đẩy Phố cổ)
  { id: 'cleaner3', lv: 7, name: 'Dọn bàn', cost: 9500, at: [11.8, 4.6], need: ['cleaner2'] },
  { id: 'runner3', lv: 7, name: 'Bưng bánh', cost: 11000, at: [9.4, -2.3], need: ['runner2'] },
  { id: 'bike3', lv: 7, name: 'Xe giao 3', cost: 13000, at: [12.9, -4.6], need: ['bike2'] },
  // Xe đạp giao Phố cổ (12/2026) đã bỏ: Phố cổ giờ có xe máy, bãi xe như mọi bản đồ. Giữ id để bản lưu cũ nạp được; ai đã mua thì hoàn tiền
  { id: 'bicycle', lv: 4, name: 'Xe đạp giao', cost: 1500, at: [12.9, -4.6], need: ['delivery'], maps: [] },
  { id: 'bicycle2', lv: 6, name: 'Xe đạp giao 2', cost: 6000, at: [12.9, -4.6], need: ['bicycle'], maps: [] },
  { id: 'stall', lv: 7, name: 'Xe đẩy pizza', cost: 12000, at: [34.6, 9.6], maps: [1] }, // Phố cổ: xe đẩy bán dạo trên phố, khách +20%
  { id: 'waiter3', lv: 8, name: 'Phục vụ bàn', cost: 14000, at: [-9.6, 10], need: ['waiter2'] },
  { id: 'sous', lv: 8, name: 'Phụ bếp', cost: 15000, at: [-6.7, -1.2], need: ['chef'] }, // đầu bếp thứ 2 ở bàn topping chính
  { id: 'stocker2', lv: 5, name: 'Nhân viên kho', cost: 6000, at: [-17.4, 7.6], need: ['stocker'] }, // thuê được cả ở bảng Nhân viên (HIRE)
  { id: 'ferry', lv: 6, name: 'Bến tàu du lịch', cost: 9000, at: [33.6, -26.6] }, // mọi bản đồ: tàu du lịch cập bến phía bắc, thả 6–12 khách
  { id: 'billboard', lv: 9, name: 'Biển quảng cáo lớn', cost: 32000, at: [38.4, -26.6] }, // khách +15% (cạnh bãi xe máy, không đè lên bãi)
  { id: 'vip', lv: 9, name: 'Phòng VIP', cost: 38000, at: [-10.2, 12.8], need: ['yard'] }, // khách VIP tới nhiều gấp rưỡi, boa thêm 40%
  { id: 'cashier4', lv: 10, name: 'Quầy bán 4', cost: 45000, at: [10.4, 0.9], need: ['cashier3'] },
  { id: 'mascot', lv: 10, name: 'Linh vật pizza', cost: 52000, at: [4.5, 15.2], need: ['yard'] }, // khách +10%, vui +3
  // Tầng 2: ô đầu ở chỗ cầu thang tầng 1, các ô f: 2 nằm trên tầng 2. Giá gốc, xem F2_K
  { id: 'floor2', lv: 8, name: 'Xây Tầng 2', cost: 25e6, at: [12.3, 8.2], need: ['carpark', 'kitchenXL', 'manager'] },
  { id: 'f2table1', f: 2, lv: 8, name: 'Bàn VIP', cost: 4e6, at: [-4, -2.6], need: ['floor2'] },
  { id: 'f2bin', f: 2, lv: 8, name: 'Thùng rác T2', cost: 3e6, at: [11.2, -8.8], need: ['floor2'] },
  { id: 'f2waiter1', f: 2, lv: 8, name: 'Phục vụ VIP', cost: 10e6, at: [4.4, 1.4], need: ['f2table1'] },
  { id: 'f2bar', f: 2, lv: 8, name: 'Quầy Skybar', cost: 8e6, at: [-9, -4.5], need: ['f2table1'] },
  { id: 'f2table2', f: 2, lv: 8, name: 'Bàn VIP', cost: 7e6, at: [2.2, -2.6], need: ['f2table1'] },
  { id: 'f2table3', f: 2, lv: 9, name: 'Bàn VIP', cost: 11e6, at: [8.4, -2.6], need: ['f2table2'] },
  { id: 'f2tender', f: 2, lv: 9, name: 'Pha chế', cost: 16e6, at: [-7.2, -0.8], need: ['f2bar'] },
  { id: 'f2grill', f: 2, lv: 9, name: 'Bếp Lộ Thiên', cost: 18e6, at: [5, -8.9], need: ['f2table1'] },
  { id: 'f2resv', f: 2, lv: 9, name: 'Bàn đặt trước', cost: 28e6, at: [-2, 4.4], need: ['f2table2', 'f2bar'] },
  { id: 'f2table4', f: 2, lv: 10, name: 'Bàn VIP', cost: 15e6, at: [8.4, 3], need: ['f2table3'] },
  { id: 'f2chef', f: 2, lv: 10, name: 'Bếp trưởng T2', cost: 24e6, at: [5, -6.8], need: ['f2grill'] },
  { id: 'f2waiter2', f: 2, lv: 10, name: 'Phục vụ VIP', cost: 35e6, at: [4.4, 1.4], need: ['f2waiter1'] },
  { id: 'f2stage', f: 2, lv: 10, name: 'Sân khấu', cost: 45e6, at: [-9.4, 6.8], need: ['f2table2'] },
  { id: 'f2manager', f: 2, lv: 10, name: 'Quản lý T2', cost: 80e6, at: [4.4, 6.6], need: ['f2waiter1'] },
];
const PAD = Object.fromEntries(PADS.map((p) => [p.id, p]));
// ---------- Tầng 2 (VIP Lounge & Skybar) ----------
// Tầng 2 nằm ngay trên tiệm, dùng chung toạ độ x, z; phân biệt bằng trường `f` (2 = tầng 2, thiếu = tầng 1) ở người, trạm, chồng đồ, tiền, ô mua.
// Giá trong PADS là giá gốc của bản thiết kế; giá thật = giá gốc × F2_K × hệ số chi nhánh (costOf). Đổi F2_K là đổi cả bảng giá tầng 2.
export const F2_K = 1 / 200;
export const F2 = { x0: -12, x1: 14.4, z0: -11, z1: 10.2, h: 4.4 };
// Cầu thang: chân ở tầng 1 (sát cửa, khác lối xếp hàng), lên tới tầng 2 ở phía bắc lỗ thang. a / b = chỗ đứng 0,4 giây để lên / xuống
export const STAIR2 = { x: 12.3, z0: 6.6, z1: 9.6, w: 1.8, a: [12.3, 10.4], b: [12.3, 5.6], r: 0.75 };
export const LIFT2 = { x: 0.85, z: -10.2 }; // thang máy đồ ăn, giữa tủ đệm và lò nướng, thẳng hàng cả 2 tầng
export const F2_TABLES = [[-4, -2.6], [2.2, -2.6], [8.4, -2.6], [8.4, 3]];
export const F2_AT = { grill: [5, -10], bar: [-9.6, -4.5], bin: [11.4, -10.2], resv: [-2, 4.4], stage: [-10, 6.8] };
export const F2_SOFAS = [[-4.6, 9.45], [1.5, 9.45], [7.6, 9.45]]; // sofa dọc lan can trước
export const F2_FEATURE = [-4.6, -10.4]; // tủ rượu / tủ trà / ván lướt / kệ neon / lò sưởi sát tường sau, tuỳ bản đồ
// Quầy Skybar: mỗi món cần 1 nguyên liệu từ nông trại (thang máy tự chở lên): sốt cà chua, sữa (máy làm phô mai), phô mai
export const BAR_DRINKS = [
  { id: 'juice2', name: 'Cocktail cà chua', price: 30, ing: 'sauce', t: 2.4 },
  { id: 'shake2', name: 'Milkshake kem', price: 36, ing: 'milk', t: 2.8 },
  { id: 'macc2', name: 'Macchiato phô mai', price: 42, ing: 'cheese', t: 3.2 },
];
const DRINK2 = Object.fromEntries(BAR_DRINKS.map((d) => [d.id, d]));
const LIFT_CAP = [6, 9, 12, 15, 18, 20];
export const LIFT_PRI = ['Ưu tiên T1', 'Cân bằng', 'Ưu tiên T2'];
export const F2_NAME = ['VIP Lounge', 'Gác Mái Gỗ', 'Skybar Ngắm Biển', 'Rooftop Club Neon', 'Lounge Lò Sưởi']; // tên tầng 2 theo bản đồ
const RESV = { every: [180, 60], warn: 60, late: 40, n: 6 }; // bàn đặt trước: nghỉ 180–240 giây, báo trước 60 giây, trễ tối đa 40 giây
const LIVE = { len: 40, cool: 150 }; // Giờ Nhạc Sống
const onF2 = (p) => p.id === 'floor2' || p.f === 2;
const PAD_CHOICES = 3; // số ô được chọn cùng lúc
export const LANE_X = [1, 3.4, 5, 6.7]; // chỗ khách đứng mua ở từng quầy bán
const LANE_PILE_X = [null, 3.9, 4.7, 6.3]; // chồng bánh riêng của quầy bán 2, 3, 4
export const BUS_STOP = { x: 21.2, z: 31.4, road: LANE_S }; // trạm xe buýt bên đường, giữa tiệm và khu dân cư
// Đường lớn: 2 làn; người đi bộ chỉ băng qua ở vạch qua đường trước cửa tiệm (cross0…cross1)
export const WEST_WALK = { x0: 16.2, x1: 22.4 }; // vỉa hè rộng trước tiệm
export const EAST_WALK = { x0: 27.6, x1: 30 }; // vỉa hè bên kia đường lớn (khách ưu tiên đi trên vỉa hè, không băng cỏ)
export const BUS_LANE = { x0: 22.4, x1: 27.6, mid: 25, cross0: 1.2, cross1: 4.8 };
// Cầu đi bộ (mua thêm): mặt cầu ở dải z0…z1, xe chạy bên dưới không phải dừng. Đặt xa cửa tiệm về phía nam cho thoáng.
// Phía tiệm: 1 cầu thang hẹp (rộng ww) thẳng theo trục x, hướng về nhà hàng. Phía bãi xe: 2 cầu thang dọc vỉa hè, xuống phía nam và phía bắc.
export const STAIRS = { wx: [18.4, 21.9], ww: 1.4, e: [27.9, 29.1], len: 4.4, both: true };
export const BRIDGE = { z0: 9.4, z1: 11.2, h: 2.8 };
// Hầm đi bộ (mua thêm): miệng hầm 2 bên đường, bậc xuống theo trục x, phần giữa nằm dưới mặt đường
export const TUNNEL = { z0: -6, z1: -4.2, w: [17.9, 22], e: [28, 32.1], h: 2.4 };
// Vỉa hè cho người đi bộ (x0, x1, z0, z1, cần ô nào): đi ngoài vỉa hè ở phía đông làn xe thì "chậm" gấp 3 nên ai cũng chọn vỉa hè
export const SIDEWALKS = [
  [30, 41.4, 1.4, 4.6, 'tram'],        // từ vạch qua đường tới ga tàu
  [41.4, 43.2, -9, 7.4, 'tram'],       // sân trước ga tàu
  [43.2, 51, 5.4, 7.4, 'airport'],     // lối qua đường ray tới sân bay
  [51, 57, 2.6, 10.2, 'airport'],      // sảnh sân bay
  [30, 34.4, -7.6, -2.4, 'tunnel'],    // sân quanh miệng hầm bên bãi xe
];
// Khu dân cư phía dưới bản đồ: đường ngang ở z = STREET.z nối với đường lớn (x = STREET.road).
// Có khu dân cư thì đơn giao gắn với 1 nhà, xe chạy tới tận cửa; khu 2 xa hơn nên trả nhiều hơn.
export const STREET = { z: 40, x0: -22, road: LANE_S, w: 4.4, lane: 1.1, walk: 2 }; // w mặt đường, lane lệch tâm mỗi làn, walk vỉa hè mỗi bên
export const HOUSES = [
  ...[6, 11, 16].flatMap((x) => [{ x, z: 34, d: 1 }, { x, z: 46, d: 1 }]),
  ...[-14, -9, -4, 1].flatMap((x) => [{ x, z: 34, d: 2 }, { x, z: 46, d: 2 }]),
  { x: -20, z: 34, d: 3 }, { x: -20, z: 46, d: 3 }, // Khu chung cư (toà cao tầng): thêm ở cuối để bản lưu cũ khớp index
];
// Bộ đường chung: mọi mặt đường (đường lớn, phố dân cư, lối vào + nền bãi xe, chỗ đỗ xe tải) khai báo ở đây, M.roads vẽ cùng một kiểu.
// ax: trục chạy, c: tâm ngang, w: rộng, a…b: chiều dài; walk: vỉa hè [bên âm, bên dương]; dash: vạch giữa; cap: bó vỉa cả 2 đầu (nền bãi)
export function roadSegs(sim) {
  const L = BUS_LANE; const out = [{ id: 'main', ax: 'z', c: L.mid, w: L.x1 - L.x0, a: ROAD_N - 30, b: ROAD_S + 30, dash: true, walk: [L.x0 - WEST_WALK.x0, EAST_WALK.x1 - L.x1] }];
  if (sim.districts) out.push({ id: 'street', ax: 'x', c: STREET.z, w: STREET.w, a: Math.min(...HOUSES.filter((h) => h.d <= sim.districts).map((h) => h.x)) - 3, b: L.x0, dash: true, walk: [STREET.walk, STREET.walk], wb: WEST_WALK.x0 });
  if (sim.lot) { // nền bãi xe máy: lối vào + các hàng chỗ đỗ
    const z0 = LOT.sz + (lotRows(sim.lv('lot')) - 1) * LOT.dz - 1.3; const z1 = LOT.drive + LOT.w / 2;
    out.push({ id: 'lotIn', ax: 'x', c: LOT.drive, w: LOT.w, a: L.x1, b: LOT.x0 }, { id: 'lot', ax: 'z', c: (LOT.x0 + LOT.x1) / 2, w: LOT.x1 - LOT.x0, a: z0, b: z1, cap: true });
  }
  if (sim.cars) { // bãi ô tô: mỗi đường nội bộ 1 lối vào + 1 nền
    const rows = CAR_ROWS.slice(0, 1 + sim.lv('carLot'));
    for (const a of new Set(rows.map((r) => r.a))) {
      const south = rows.some((r) => r.a === a && r.z > a); const h = CARPARK.w / 2;
      out.push({ id: 'carIn' + a, ax: 'x', c: a, w: CARPARK.w, a: L.x1, b: CARPARK.x0, dash: true }, { id: 'cars' + a, ax: 'z', c: (CARPARK.x0 + CARPARK.x1) / 2, w: CARPARK.x1 - CARPARK.x0, a: a - h - CARPARK.deep, b: a + h + (south ? CARPARK.deep : 0), cap: true });
    }
  }
  if (sim.truck && sim.map !== 2) out.push({ id: 'dock', ax: 'z', c: 21, w: 2.8, a: -25, b: -16.8, cap: true }); // chỗ tấp xe tải cạnh kho lạnh
  return out;
}
export const LUNCH = { every: 240, len: 50 }; // cao điểm trưa ở khu chung cư: 50 giây trong mỗi 4 phút
export const DRONE_DOCK = { x: 18.7, z: -15.6 };
// Bãi đỗ ô tô dưới bãi xe máy: ô 0 dành cho xe ưu tiên (cảnh sát, cứu hỏa, cấp cứu), 4 ô cho ô tô khách.
// Xe rẽ từ đường lớn vào đường nội bộ z = aisle rồi vào chỗ; mỗi đường nội bộ có 2 hàng chỗ 2 bên.
export const CARPARK = { aisle: 20.4, w: 3.8, xs: [32.6, 35, 37.4, 39.8], bay: 2.4, deep: 3.4, x0: 31.2, x1: 41.2, drive: 4 };
// Hàng đầu có sẵn, nâng cấp 'carLot' mở thêm hàng. a = đường nội bộ xe vào từ đó
export const CAR_ROWS = [{ z: 17, a: 20.4 }, { z: 23.8, a: 20.4 }, { z: 28, a: 31.4 }, { z: 34.8, a: 31.4 }];
// Bãi xe máy: mỗi hàng `per` chỗ, hàng mới lùi dần lên phía bắc; lối vào từ đường lớn ở z = drive
export const LOT = { x0: 31.2, x1: 40.8, drive: -10, w: 2.6, per: 6, sx: 32.7, dx: 1.3, sz: -12.9, dz: -2.7 };
export const lotRows = (lv) => Math.ceil((6 + 6 * lv) / LOT.per);
// Xe ưu tiên ghé mua pizza mang đi: người mặc đồng phục, trả thêm, phục vụ nhanh thì tiệm được tiếng tốt
export const SQUADS = { police: { name: 'Cảnh sát', n: 2, pay: 1.5 }, fire: { name: 'Lính cứu hỏa', n: 3, pay: 1.4 }, medic: { name: 'Đội cấp cứu', n: 2, pay: 1.5 } };
// Sông chảy ngang phía bắc ở mọi bản đồ (từ trên trái xuống dưới phải màn hình): mặt nước thấp y, đường xe / ray tàu / đường băng bắc cầu qua, không có cầu đi bộ
export const RIVER = { z0: -41, z1: -30, y: -2.6 };
// Bến tàu du lịch ở bờ nam sông, giữa đường lớn và đường ray. Tàu chạy dọc sông theo trục x: x = px + (z - vị trí z trong RIDES), đậu ở z = berth[cấp cảng]
export const FERRY = { x: 34.6, z: 0, shore: RIVER.z1, px: 34, berth: [-35.7, -36.4, -37.6] };
export const TRAM_STOP = { x: 43.6, z: -4, road: 47.2 };  // ga tàu điện, đường ray dọc trục z
export const RAIL_CROSS = { z0: 5.4, z1: 7.4 };          // vạch qua đường ray (tàu dừng ở ga không che vạch)
export const AIRPORT = { x: 55, z: 6.4, road: 69 };    // nhà ga sân bay, đường băng dọc trục z (cánh máy bay không chạm nhà ga)
// Xe chở khách: chạy tới trạm, thả khách rồi đi. Khách xuống tự quyết có vào tiệm hay không (tỷ lệ ẩn, dao động).
const RIDES = {
  bus: { stop: BUS_STOP, speed: 12, wait: [40, 65], first: 12, drop: [4, 9], half: 3.2, vip: 0.06, out: [[17.4, 34], [17.4, -13]],
    at: () => [BUS_LANE.x0 - 0.35 - Math.random() * 0.4, BUS_STOP.z - 2.4 + Math.random() * 0.4] },
  tram: { stop: TRAM_STOP, speed: 10, wait: [70, 100], first: 20, drop: [8, 16], half: 7.2, vip: 0.06, out: [[42.2, -8.6], [42.2, 0.6]],
    at: () => [42.7 - Math.random() * 0.5, TRAM_STOP.z + (Math.random() - 0.5) * 4] },
  // Máy bay: hạ cánh, khách đi bộ từ nhà ga, băng qua đường ray ở vạch rồi vào tiệm. Khách du lịch nhiều VIP hơn.
  // Tàu du lịch: chạy từ ngoài biển / hồ vào bến, thả khách du lịch (nhiều VIP), rồi quay ra (không chạy lên bờ)
  ferry: { stop: FERRY, speed: 7, from: -60, wait: [80, 120], first: 15, drop: [6, 12], half: 3, vip: 0.14, back: true, out: [[38.6, -28.6], [29.2, -27]],
    at: () => [FERRY.x - 0.9 + Math.random() * 1, FERRY.shore + 0.5 + Math.random() * 0.4] },
  plane: { stop: AIRPORT, speed: 20, wait: [120, 170], first: 25, drop: [12, 22], half: 6, vip: 0.18, out: [[56, 9.4], [56, 3.4]],
    at: () => [53.4 + Math.random() * 0.8, AIRPORT.z + (Math.random() - 0.5) * 2.4] },
};
// Cấp tiệm: mở càng nhiều ô/món thì tiệm càng lên cấp; nâng cấp cao phải chờ tiệm đủ cấp
export const SHOP_LV = [0, 3, 7, 11, 16, 22, 30, 38, 46, 52]; // cần mở bao nhiêu ô/món để lên cấp 1…10 (cấp 7–10 thêm từ 12/2026)
// Cấp tiệm cần cho cấp nâng cấp thứ k. Các cấp nâng cấp có từ trước (k ≤ max0, hoặc ≤ max nếu chưa mở rộng) giữ nguyên
// đường cũ chia theo 6 cấp tiệm để bản lưu cũ không bị khoá lại; cấp nâng cấp mới thêm (k > max0) rải đều vào cấp tiệm 7–10.
const OLD_TOP = 6;
export const shopNeed = (max, k, max0 = max) => (k > max0 ? Math.min(SHOP_LV.length, OLD_TOP + 1 + Math.floor((k - max0 - 1) * (SHOP_LV.length - OLD_TOP) / (max - max0)))
  : Math.min(OLD_TOP, 1 + Math.floor((k - 1) * OLD_TOP / max0)));
// Lên cấp tiệm phải đủ cùng lúc: số ô/món đã mở, số sao, và 1 mục tiêu phụ (đếm trong chi nhánh này).
// SHOP_REQ[l] = điều kiện để lên từ cấp l lên l+1.
export const SHOP_REQ = [null,
  { stars: 2.5, k: 'sold', n: 25 },
  { stars: 3.0, k: 'earned', n: 1500 },
  { stars: 3.5, k: 'side', n: 12 },
  { stars: 4.0, k: 'deliv', n: 8, k2: 'earned', n2: 12000 },
  { stars: 4.5, k: 'vip', n: 15 },
  // Cấp 7–10 (cân bằng bằng simtest 150 phút trên 5 bản đồ: cấp 6 ≈ 33', cấp 8 ≈ 60', cấp 10 ≈ 85–95')
  { stars: 4.6, k: 'critic', n: 2, k2: 'earned', n2: 60000 },
  { stars: 4.7, k: 'party', n: 4, k2: 'earned', n2: 110000 },
  { stars: 4.7, k: 'fast', n: 30, k2: 'earned', n2: 250000 },
  { stars: 4.8, k: 'vip', n: 80, k2: 'earned', n2: 400000 },
];
// Bộ đếm theo chi nhánh (bs) và trọn đời (life); dùng cho cấp tiệm, nhiệm vụ, thành tích
export const STAT_NAME = {
  sold: (n) => `Bán ${n} bánh`, earned: (n) => `Thu ${n.toLocaleString('vi')} xu ở chi nhánh này`, side: (n) => `Bán ${n} món phụ`,
  deliv: (n) => `Giao xong ${n} đơn`, fast: (n) => `Giao ${n} đơn trong 40 giây đầu`, vip: (n) => `Phục vụ ${n} khách VIP`,
  made: (n) => `Nướng ${n} bánh`, cleaned: (n) => `Dọn ${n} chỗ ngồi`, milled: (n) => `Xay ${n} bao bột`, fix: (n) => `Sửa ${n} sự cố`,
  party: (n) => `Phục vụ kịp ${n} đoàn khách / đơn tiệc`, critic: (n) => `Làm ${n} nhà phê bình hài lòng`,
  f2: (n) => `Phục vụ ${n} khách ở Tầng 2`, bar: (n) => `Bán ${n} ly ở Skybar`, resv: (n) => `Đón kịp ${n} đoàn đặt bàn trước`,
};
for (let i = 0; i < 7; i++) STAT_NAME['sku' + i] = (n) => `Bán ${n} pizza ${['cà chua', 'phô mai', 'xúc xích', 'hải sản', 'thập cẩm', 'nấm rừng', 'trứng bacon'][i]}`;
// Nhiệm vụ chương: làm lần lượt, đủ 3 việc thì nhận gói xu. Việc đếm (k trong STAT_NAME) tính từ lúc bắt đầu chương.
export const CHAPTERS = [
  { r: 150, tasks: [{ k: 'sold', n: 20 }, { k: 'has', id: 'cashier' }, { k: 'cleaned', n: 10 }] },
  { r: 500, tasks: [{ k: 'stars', n: 3.0 }, { k: 'up', id: 'prepSpd', n: 2 }, { k: 'side', n: 5 }] },
  { r: 1200, tasks: [{ k: 'stars', n: 3.5 }, { k: 'up', id: 'oven', n: 4 }, { k: 'side', n: 10 }] },
  { r: 2500, tasks: [{ k: 'deliv', n: 6 }, { k: 'has', id: 'mill' }, { k: 'vip', n: 3 }] },
  { r: 5000, tasks: [{ k: 'stars', n: 4.0 }, { k: 'fast', n: 5 }, { k: 'fix', n: 2 }] },
  { r: 9000, tasks: [{ k: 'party', n: 1 }, { k: 'critic', n: 1 }, { k: 'stars', n: 4.5 }] },
  // Giai đoạn cuối (cấp 7–10)
  { r: 15000, tasks: [{ k: 'side', n: 60 }, { k: 'vip', n: 8 }, { k: 'up', id: 'staff', n: 6 }] },
  { r: 24000, tasks: [{ k: 'stars', n: 4.7 }, { k: 'party', n: 3 }, { k: 'made', n: 600 }] },
  { r: 36000, tasks: [{ k: 'deliv', n: 40 }, { k: 'cleaned', n: 250 }, { k: 'fix', n: 6 }] },
  { r: 50000, tasks: [{ k: 'stars', n: 4.8 }, { k: 'has', id: 'lava' }, { k: 'sold', n: 1500 }] },
  // Tầng 2 (cấp 9–10)
  { r: 80000, tasks: [{ k: 'has', id: 'f2bar' }, { k: 'f2', n: 60 }, { k: 'bar', n: 40 }] },
  { r: 150000, tasks: [{ k: 'has', id: 'f2stage' }, { k: 'resv', n: 3 }, { k: 'f2', n: 250 }] },
];
// Hợp đồng ngắn hạn: luôn có 2 cái, xong thì tự nhận thưởng và đổi cái khác
const CONTRACTS = [
  { k: 'sold', n: 25 }, { k: 'sold', n: 40 }, { k: 'cleaned', n: 15 }, { k: 'made', n: 40 },
  { k: 'sku', n: 20 }, { k: 'side', n: 8, need: 'sides' }, { k: 'fast', n: 5, need: 'delivery' }, { k: 'deliv', n: 6, need: 'delivery' }, { k: 'vip', n: 3 },
  { k: 'f2', n: 8, need: 'f2waiter1' }, { k: 'bar', n: 6, need: 'f2tender' },
];
// Hợp đồng quản lý ca: chỉ có ở cuối chi nhánh (`lateGame`), thế chỗ 1 hợp đồng thường, có giờ hạn.
// Loại đếm (n): đạt n lần trong `ttl` giây. Loại giữ (hold): giữ điều kiện liên tục `hold` giây, đứt thì đếm lại.
export const BIG_CONTRACTS = [
  { k: 'vip', n: 8, ttl: 240, text: (n) => `Phục vụ ${n} khách VIP` },
  { k: 'fast', n: 8, ttl: 240, need: 'delivery', text: (n) => `Giao ${n} đơn trong 40 giây đầu` },
  { k: 'star', hold: 90, ttl: 240, text: () => 'Giữ từ 4,8 sao liên tục 90 giây' },
  { k: 'stock', hold: 180, ttl: 240, text: () => 'Không để hết hàng loại bánh nào 3 phút' },
];
const BIG_COOL = [90, 60]; // nghỉ bao lâu trước hợp đồng ca kế tiếp: [sau khi xong, sau khi trượt]
// Huy hiệu chi nhánh: tuỳ chọn, mỗi cái thưởng xu 1 lần, làm lại ở chi nhánh mới. Không cộng Điểm Thương Hiệu.
export const BADGES = [
  { id: 'stock', name: 'Tủ đệm đầy ắp', desc: 'Không để hết hàng loại bánh nào 3 phút liền', need: 'rack' },
  { id: 'party', name: 'Đón đoàn trọn vẹn', desc: 'Phục vụ kịp 1 đoàn khách, du thuyền hoặc đơn tiệc' },
  { id: 'critic', name: 'Được báo khen', desc: 'Làm 1 nhà phê bình hài lòng' },
];
const STOCK_HOLD = 180;
// Thành tích vĩnh viễn: giữ qua mọi chi nhánh, mỗi cái cộng 1 buff nhỏ
export const ACHIEVEMENTS = [
  { id: 'chef', name: 'Đầu bếp chăm chỉ', k: 'made', n: 500, buff: '+3% tốc độ làm việc của bạn' },
  { id: 'ship', name: 'Vua giao hàng', k: 'fast', n: 100, buff: '+5% tốc độ xe giao hàng' },
  { id: 'star5', name: 'Tiệm 5 sao', k: 'star5', n: 300, buff: '+5% tiền boa từ mọi khách', desc: 'Giữ 5 sao liên tục 5 phút' },
  { id: 'farm', name: 'Chủ nông trại', k: 'milled', n: 500, buff: '+1 món bưng được' },
  { id: 'clean', name: 'Sạch bong', k: 'cleaned', n: 1000, buff: '+5% tốc độ nhân viên' },
  { id: 'side', name: 'Món phụ trứ danh', k: 'side', n: 500, buff: '+5% giá món phụ' },
  { id: 'deal', name: 'Đối tác tin cậy', k: 'contract', n: 40, buff: '+10% thưởng hợp đồng', desc: 'Xong 40 hợp đồng ngắn hạn' },
];
// Chuyên môn hoá: tới cấp tiệm 2, 3, 4, 6, 8 chọn 1 trong 2 hướng (đổi lại tốn xu, sang chi nhánh mới thì chọn lại)
export const FORKS = {
  2: { name: 'Lò nướng', A: ['Lò củi thủ công', 'Nướng chậm hơn 20%, nhưng giá bánh +25% và khách vui +10'], B: ['Lò băng chuyền', 'Nướng nhanh +80%, khay bánh chín chứa thêm 8'] },
  3: { name: 'Mô hình tiệm', A: ['Chuyên ăn tại chỗ', 'Tiền boa +35%, khách gọi món phụ nhiều gấp 1,5'], B: ['Chuyên giao hàng', 'Tối đa 5 đơn giao, xe chạy nhanh +40%, khách ngồi ăn ít hơn 25%'] },
  4: { name: 'Nhân sự', A: ['Chuyên môn sâu', 'Nhân viên làm đúng việc của mình nhanh hơn 50%'], B: ['Nhân viên đa năng', 'Thu ngân rảnh thì ra dọn bàn, nông dân rảnh thì phụ bưng bánh'] },
  6: { name: 'Món phụ', A: ['Món phụ thượng hạng', 'Giá món phụ +40%, khách chờ món phụ lâu hơn 8 giây'], B: ['Món phụ siêu tốc', 'Máy món phụ làm nhanh gấp đôi, khách gọi món phụ nhiều hơn 30%'] },
  8: { name: 'Khách hàng', A: ['Tiệm sang trọng', 'Khách VIP nhiều gấp đôi, giá bánh +10%'], B: ['Tiệm bình dân', 'Khách tới đông hơn 30%, khách chờ bớt bực 20%'] },
};
export const FORK_LVS = Object.keys(FORKS).map(Number); // các cấp có mốc chuyên môn
export const forkCost = (lv) => 800 * lv;
// Cây kỹ năng chuỗi: mua bằng Điểm Thương Hiệu, giữ mãi. grp = nhánh nhỏ trên giao diện (META_GROUPS),
// branch = cần mở bao nhiêu chi nhánh, req = cần có kỹ năng khác trước. Chỉ thêm id mới, không đổi id cũ (bản lưu).
export const META_GROUPS = [['open', 'Mở đầu'], ['ops', 'Vận hành'], ['brand', 'Thương hiệu'], ['chain', 'Chuỗi'], ['map', 'Tinh thông bản đồ']];
export const META = [
  { id: 'start', grp: 'open', name: 'Khởi nghiệp thuận lợi', max: 3, cost: [3, 5, 8], show: (l) => (l ? `chi nhánh mới có sẵn ${[100, 600, 1500, 3000][l]} xu${l >= 3 ? ' và 1 Thu ngân' : ''}` : 'bắt đầu với 100 xu') },
  { id: 'arm', grp: 'ops', name: 'Tay khoẻ bẩm sinh', max: 5, cost: [2, 4, 6, 9, 12], show: (l) => `bạn bưng sẵn ${4 + 2 * l} món` },
  { id: 'recipe', grp: 'open', name: 'Giữ công thức tủ', max: 1, cost: [6], show: (l) => (l ? 'chi nhánh mới giữ 1 cấp Công thức' : 'Công thức về cấp 0') },
  { id: 'elite', grp: 'ops', name: 'Nhân sự tinh nhuệ', max: 1, cost: [8], show: (l) => (l ? 'chi nhánh mới có sẵn Đào tạo nhân viên cấp 2' : 'nhân viên mới chưa đào tạo') },
  { id: 'chain', grp: 'chain', name: 'Quản lý chuỗi', max: 1, cost: [10], branch: 2, show: (l) => (l ? 'mỗi chi nhánh cũ gửi về 10% thu nhập' : 'chi nhánh cũ không gửi tiền về') },
  { id: 'book', grp: 'open', name: 'Sổ tay chi nhánh', max: 1, cost: [6], show: (l) => (l ? 'chi nhánh mới có sẵn Máy nhào (Đồi thông: Lò sưởi)' : 'chi nhánh mới chưa có ô nào') },
  { id: 'steady', grp: 'ops', name: 'Bếp ổn định', max: 2, cost: [4, 7], show: (l) => (l ? `sự cố thưa hơn ${30 * l}%` : 'sự cố như thường') },
  { id: 'fixer', grp: 'ops', name: 'Thợ sửa lành nghề', max: 1, cost: [4], show: (l) => (l ? 'sửa sự cố trong 1 giây, thưởng sửa +50%' : 'đứng 2 giây để sửa') },
  { id: 'regular', grp: 'brand', name: 'Khách quen', max: 3, cost: [3, 5, 8], show: (l) => (l ? `khách vào vui sẵn +${3 * l}` : 'khách vào vui như thường') },
  { id: 'patient', grp: 'brand', name: 'Tiếng lành đồn xa', max: 2, cost: [4, 7], show: (l) => (l ? `khách chờ bớt bực ${15 * l}%` : 'khách chờ lâu thì bực') },
  { id: 'away', grp: 'chain', name: 'Ca trực vắng mặt', max: 4, cost: [3, 5, 8, 12], show: (l) => `vắng mặt tính tối đa ${2 + l} giờ (tiệm phải tự động)` },
  { id: 'logist', grp: 'chain', name: 'Hậu cần tốt', max: 2, cost: [8, 12], req: 'chain', show: (l) => `chi nhánh cũ gửi về ${10 + 5 * l}% thu nhập` },
  // Tinh thông bản đồ: mở khi đã hoàn thành 1 chi nhánh ở bản đồ đó (`map`), chỉ có tác dụng khi chơi lại bản đồ đó
  { id: 'm0', grp: 'map', map: 0, name: 'Quen phố', max: 1, cost: [5], show: (l) => (l ? 'Phố thường: khách xuống xe dễ ghé hơn' : 'Phố thường: như cũ') },
  { id: 'm1', grp: 'map', map: 1, name: 'Hàng quen phố cổ', max: 1, cost: [5], show: (l) => (l ? 'Phố cổ: khách mang đi chờ bớt bực 30%' : 'Phố cổ: như cũ') },
  { id: 'm2', grp: 'map', map: 2, name: 'Bạn của du thuyền', max: 1, cost: [5], show: (l) => (l ? 'Bãi biển: khách VIP boa +10%' : 'Bãi biển: như cũ') },
  { id: 'm3', grp: 'map', map: 3, name: 'Cú đêm', max: 1, cost: [5], show: (l) => (l ? 'Phố đêm: boa ban đêm +10%' : 'Phố đêm: như cũ') },
  { id: 'm4', grp: 'map', map: 4, name: 'Lò sưởi ấm cúng', max: 1, cost: [5], show: (l) => (l ? 'Đồi thông: có lò sưởi thì khách vui thêm +5' : 'Đồi thông: như cũ') },
];
export const BOOK_PAD = (map) => (map === 4 ? 'heater' : 'mixerAuto'); // ô Sổ tay chi nhánh mở sẵn
export const WEATHER = { normal: 'Trời đẹp', sun: 'Nắng đẹp: khách đông hơn 25%', rain: 'Trời mưa: ít khách ngồi ăn, đơn giao gấp đôi, phí ship +30%, ruộng mọc nhanh hơn' };
const FAULTS = {
  pipe: { name: 'Ống bột bị nghẹt', at: [-12.6, -6.4], need: 'mixerAuto' },
  mill: { name: 'Cối xay kẹt lúa', at: [-15.8, -4.6], need: 'mill' },
  lot: { name: 'Bãi xe ùn tắc', at: [31, -8], need: 'parking' }, // cạnh lối vào bãi xe máy
  oven: { name: 'Lò nướng bị tắt lửa', at: [3.4, -3.4] },
};
// Sự kiện tuần: xoay vòng theo tuần thật (bắt đầu 0h thứ Hai giờ Việt Nam), không cần máy chủ.
// Mỗi sự kiện có 1 modifier nhỏ và 1 mục tiêu đếm trọn đời (life[k]) tính từ đầu tuần; xong thì thưởng xu 1 lần, cộng life.week.
export const WEEK_EVENTS = [
  { id: 'vip', name: 'Tuần khách VIP', info: 'khách VIP tới nhiều gấp rưỡi', k: 'vip', n: 40, text: (n) => `Phục vụ ${n} khách VIP` },
  { id: 'deal', name: 'Tuần hợp đồng', info: 'thưởng hợp đồng +25%', k: 'contract', n: 12, text: (n) => `Xong ${n} hợp đồng ngắn hạn` },
  { id: 'cold', name: 'Tuần hàng lạnh giá rẻ', info: 'thùng đồ lạnh và nhập gấp rẻ 30%', k: 'sold', n: 400, text: (n) => `Bán ${n} bánh` },
  { id: 'tip', name: 'Tuần hào phóng', info: 'tiền boa +15%', k: 'party', n: 4, text: (n) => `Phục vụ kịp ${n} đoàn khách / đơn tiệc` },
];
const VN = 7 * 3600e3;
export const weekOf = (now) => Math.floor(((now + VN) / 864e5 + 3) / 7); // 1/1/1970 là thứ Năm → +3 để tuần bắt đầu thứ Hai
// Hồ sơ tiệm từ 1 bản lưu (dùng cho tiệm mình và tiệm bạn, chỉ đọc)
export function profileOf(s) {
  const life = s.life || {}; const maps = new Set([...(s.mapsDone || []), s.map || 0]);
  return { name: cleanName(s.name) || 'YuhPizza', served: s.served | 0, earned: s.earned | 0, sold: life.sold | 0, branch: (s.branch | 0) + 1,
    maps: [...maps].filter((m) => MAPS[m]).sort().map((m) => MAPS[m].name), ach: (s.achievements || []).length, achMax: ACHIEVEMENTS.length, week: life.week | 0 };
}
const STAT0 = () => ({ contract: 0, sold: 0, side: 0, deliv: 0, fast: 0, vip: 0, made: 0, cleaned: 0, milled: 0, fix: 0, party: 0, critic: 0, f2: 0, bar: 0, resv: 0 });

const FIELD_T = 4.2; // giây ruộng ra 1 bó (1 ruộng chỉ đủ cho tiệm vừa, tiệm lớn cần thêm ruộng hoặc Phân bón)
const MIX_T = 1.25; // giây nhào ra 1 phần bột lúc chưa nâng cấp (trước 1,0 – đầu game nhanh quá)
const MIX_K = 0.827; // mỗi cấp Máy nhào nhanh thêm: dốc hơn trước (0,85) để cấp cao nhất vẫn nhanh như cũ
const MIX_CAP = 2; // bột mua sẵn chỉ nâng máy nhào tới cấp này
const ovenT = (l) => 1.5 * 0.88 ** l;
const BELT_V = 1.8; // m/giây, mỗi món cách nhau 0,95 m → ~1,9 món/giây; nâng Tốc độ băng chuyền +30% mỗi cấp
const tripT = (l) => 18 * 0.85 ** l;
// Nội thất: mỗi cấp cộng độ vui lúc khách vào. Ngoại thất: mỗi cấp thêm % khách.
export const INSIDE = { paint: 5, lamp: 5, plants: 4, music: 6 };
// Trang trí: mua 1 lần, khách vui hơn và boa thêm (vui +N = boa +N%, vẫn có ích khi khách đã vui tối đa); giá nhân theo chi nhánh (chỗ tiêu xu khi đã nâng hết). floor = kiểu sàn, mua rồi đổi qua lại miễn phí.
// Chỉ thêm vào cuối, không đổi id (bản lưu).
export const DECOR = [
  { id: 'art', name: 'Tranh treo tường', cost: 600, vui: 3 },
  { id: 'cloth', name: 'Khăn trải bàn', cost: 900, vui: 3 },
  { id: 'fl1', name: 'Sàn gỗ', cost: 1000, vui: 2, floor: 1 },
  { id: 'fish', name: 'Bể cá', cost: 1500, vui: 4 },
  { id: 'fl2', name: 'Sàn đá hoa', cost: 1800, vui: 2, floor: 2 },
  { id: 'piano', name: 'Đàn piano', cost: 2600, vui: 5 },
  { id: 'fl3', name: 'Sàn gạch bông', cost: 2600, vui: 2, floor: 3 },
  { id: 'fountain', name: 'Đài phun nước', cost: 3800, vui: 5, need: 'yard' },
];
const DECO = Object.fromEntries(DECOR.map((d) => [d.id, d]));
export const OUTSIDE = { sign: 0.15, flowers: 0.1, lights: 0.1, flyer: 0.15, lot: 0.12, neon: 0.15 };
const BRIDGE_BASE = 0.1; // có cầu qua đường: thêm 10% khách
const LOT_BASE = 0.25; // có bãi giữ xe: thêm 25% khách

export const TABS = [['kitchen', 'Bếp'], ['menu', 'Món'], ['staff', 'Người'], ['inside', 'Trong'], ['outside', 'Ngoài'], ['floor2', 'Tầng 2'], ['branch', 'Chi nhánh']];
const vui = (id) => (l) => (l ? `vui +${l * INSIDE[id]}` : '—');
const dong = (id) => (l) => (l ? `khách +${Math.round(l * OUTSIDE[id] * 100)}%` : '—');
// max0 = số cấp trước khi mở rộng 10 cấp tiệm (12/2026): cấp ≤ max0 giữ mốc cấp tiệm cũ, cấp mới mở ở cấp tiệm 7–10 (shopNeed).
// Nội thất (sơn, đèn, cây, loa) không thêm cấp: hết cấp đã vui 110 > 100; Bãi đỗ không thêm: hết chỗ cho hàng xe thứ 5.
export const UPGRADES = [
  { id: 'mixer', tab: 'kitchen', name: 'Máy nhào', max: 8, max0: 6, base: 80, k: 1.85, show: (l, s) => `${(MIX_T * (s && s.mill ? 0.8 : 1) * MIX_K ** l / (s ? s.autoMix : 1)).toFixed(2)}s/bột${s && s.autoMix < 1 ? ' (bột mua sẵn, tự nhào chậm)' : ''}` },
  { id: 'prepSpd', tab: 'kitchen', name: 'Bàn topping', max: 8, max0: 6, base: 100, k: 1.85, show: (l) => `+${l * 18}%` },
  { id: 'beltSpd', tab: 'kitchen', name: 'Tốc độ băng chuyền', max: 7, max0: 5, base: 500, k: 2, need: 'belt1', show: (l) => `${(BELT_V * (1 + 0.3 * l) / 0.95).toFixed(1)} bánh/giây` },
  { id: 'oven', tab: 'kitchen', name: 'Lò nướng', max: 10, max0: 8, base: 120, k: 1.8, show: (l, s) => `${(s ? s.ovenAt(l) : ovenT(l)).toFixed(1)}s/bánh` },
  { id: 'farmSpd', tab: 'kitchen', name: 'Phân bón', need: 'farm', max: 7, max0: 5, base: 300, k: 1.9, show: (l) => `+${l * 25}%` },
  { id: 'sideAuto', tab: 'kitchen', name: 'Máy tự động', need: 'sides', max: 1, base: 1200, k: 1, show: (l) => (l ? 'tự làm' : 'cần người đứng') },
  { id: 'machine', tab: 'kitchen', name: 'Máy món phụ', need: 'sides', max: 7, max0: 5, base: 250, k: 1.9, show: (l) => `+${l * 25}%` },
  { id: 'price', tab: 'menu', name: 'Công thức pizza', max: 18, max0: 15, base: 90, k: 1.6, show: (l, s) => `${RECIPES[tierOf(l)].replace('Pizza c', 'C').replace('Pizza p', 'P').replace('Pizza x', 'X').replace('Pizza h', 'H').replace('Pizza t', 'T')} ${s.priceAt(l)}` },
  { id: 'side', tab: 'menu', name: 'Món phụ ngon', need: 'sides', max: 8, max0: 6, base: 300, k: 1.9, show: (l) => `giá +${l * 25}%` },
  { id: 'cap', tab: 'staff', name: 'Bưng nhiều', max: 10, max0: 8, base: 60, k: 1.8, show: (l) => `${4 + 2 * l} món` },
  { id: 'speed', tab: 'staff', name: 'Chạy nhanh', max: 8, max0: 6, base: 80, k: 1.9, show: (l) => `+${l * 8}%` },
  { id: 'staff', tab: 'staff', name: 'Đào tạo', max: 10, max0: 8, base: 160, k: 1.8, show: (l) => `${3 + l} món, +${l * 8}%` },
  { id: 'scooter', tab: 'staff', name: 'Xe giao', need: 'delivery', max: 8, max0: 6, base: 400, k: 1.8, show: (l, s) => `${Math.round(s ? s.tripAt(l) : tripT(l))}s/chuyến` },
  { id: 'paint', tab: 'inside', name: 'Sơn tường', max: 3, base: 150, k: 3, show: vui('paint') },
  { id: 'lamp', tab: 'inside', name: 'Đèn treo', max: 3, base: 250, k: 3, show: vui('lamp') },
  { id: 'plants', tab: 'inside', name: 'Cây cảnh', max: 3, base: 120, k: 3, show: vui('plants') },
  { id: 'music', tab: 'inside', name: 'Loa nhạc', max: 3, base: 400, k: 3, show: vui('music') },
  { id: 'sign', tab: 'outside', name: 'Biển hiệu', max: 4, max0: 3, base: 200, k: 3, show: dong('sign') },
  { id: 'flowers', tab: 'outside', name: 'Bồn hoa', max: 4, max0: 3, base: 150, k: 3, show: dong('flowers') },
  { id: 'lights', tab: 'outside', name: 'Đèn đường', max: 4, max0: 3, base: 350, k: 3, show: dong('lights') },
  { id: 'flyer', tab: 'outside', name: 'Tờ rơi', max: 5, max0: 4, base: 300, k: 2.6, show: dong('flyer') },
  { id: 'neon', tab: 'outside', name: 'Đèn neon', max: 4, max0: 3, base: 450, k: 2.4, show: (l) => (l ? `khách +${l * 15}%, đêm boa +${l * 10}%` : '—') }, // chỉ ở Phố đêm
  { id: 'lot', tab: 'outside', name: 'Bãi đỗ', need: 'parking', max: 3, base: 800, k: 2.5, show: (l) => `${6 + 6 * l} chỗ` },
  { id: 'carLot', tab: 'outside', name: 'Mở rộng bãi ô tô', need: 'carpark', max: 3, base: 2500, k: 2.2, show: (l) => `${4 + 4 * l} chỗ` },
  { id: 'port', tab: 'outside', name: 'Nâng cấp cảng tàu', need: 'ferry', max: 2, base: 6000, k: 2.5, show: (l) => (l ? ['', 'Bến lớn', 'Cảng du lịch'][l] + ` · +${3 * l} khách/chuyến` : 'Bến gỗ') },
  { id: 'bridgeW', tab: 'outside', name: 'Mở rộng cầu đi bộ', need: 'bridge', max: 2, base: 2400, k: 2.4, show: (l) => `cầu rộng ${(1.8 + 0.75 * l).toFixed(1).replace('.', ',')} m · +${10 + 6 * l}% khách` },
  { id: 'stopAd', tab: 'outside', name: 'Quảng cáo ở trạm', need: 'busstop', max: 5, max0: 4, base: 900, k: 2.2, show: (l) => (l ? `mức ${l}, khách xuống xe dễ ghé hơn` : '—') },
  // Tầng 2: giá nhân theo chi nhánh; lvs = cấp tiệm cần cho từng cấp
  { id: 'liftSpd', tab: 'floor2', name: 'Tốc độ thang máy', need: 'floor2', max: 5, lvs: [8, 8, 9, 9, 10], base: 25000, k: 2.2, show: (l) => `${(2 * 0.85 ** l).toFixed(1)}s/chuyến` },
  { id: 'liftCap', tab: 'floor2', name: 'Sức chứa thang máy', need: 'floor2', max: 5, lvs: [8, 8, 9, 9, 10], base: 25000, k: 2.2, show: (l) => `${LIFT_CAP[l]} bánh/chuyến` },
  { id: 'barSpd', tab: 'floor2', name: 'Tốc độ pha chế', need: 'f2bar', max: 5, lvs: [8, 9, 9, 10, 10], base: 30000, k: 2.3, show: (l) => `+${l * 25}%` },
  { id: 'grillSpd', tab: 'floor2', name: 'Bếp Lộ Thiên', need: 'f2grill', max: 5, lvs: [9, 9, 10, 10, 10], base: 35000, k: 2.3, show: (l) => `+${l * 25}%` },
  { id: 'f2decor', tab: 'floor2', name: 'Ban công & đèn chùm', need: 'f2table1', max: 4, lvs: [8, 9, 10, 10], base: 40000, k: 2.8, show: (l) => (l ? `khách lên T2 +${l * 15}%` : '—') },
  { id: 'f2ac', tab: 'floor2', name: 'Điều hoà', need: 'f2table1', max: 3, lvs: [8, 9, 10], base: 45000, k: 2.8, show: (l) => (l ? `đông vẫn mát ${Math.round(l * 100 / 3)}%` : 'đông thì bí') },
];
const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
// Nhân viên có tên (theo ô thuê) và cấp riêng, nâng trong tab Nhân viên. Cấp lưu trong `up` với khóa 'n.<id ô>'.
const STAFF_NAMES = ['Lan', 'Minh', 'Hoa', 'Tuấn', 'Mai', 'Nam', 'Thảo', 'Bình', 'Linh', 'Khoa', 'Vy', 'Phúc', 'Ngọc', 'Hùng', 'Trang', 'Đạt', 'Hà', 'Long', 'Yến', 'Sơn'];
export const STAFF_ROLE = { chef: 'Đầu bếp', cashier: 'Thu ngân', runner: 'Bưng bánh', cleaner: 'Dọn dẹp', waiter: 'Phục vụ bàn', farmer: 'Nông dân', stocker: 'Nhân viên kho', guard: 'Giữ xe', vipwaiter: 'Phục vụ VIP', bartender: 'Pha chế', grillchef: 'Bếp trưởng T2' };
export const STAFF_MAX = 4; // nâng tối đa 4 lần: Cấp 1 → Cấp 5
// Mỗi ô thuê người một tên riêng, cố định, không trùng (băm theo id ô, trùng thì lấy tên kế tiếp)
const NAME_OF = {};
const STAFF_NAMES2 = ['Quân', 'Nhi', 'Tâm', 'Huy', 'Ánh', 'Khánh']; // hết 20 tên đầu thì lấy ở đây (không thêm vào STAFF_NAMES để tên cũ không đổi)
{ const used = new Set(); let more = 0; for (const p of PADS.filter((q) => /^(cashier|chef|cleaner|runner|guard|waiter|farmer|stocker|prep2|sous|f2waiter|f2tender|f2chef)/.test(q.id))) {
  if (used.size >= STAFF_NAMES.length) { NAME_OF[p.id] = STAFF_NAMES2[more++ % STAFF_NAMES2.length]; continue; }
  let h = 7; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  let i = h % STAFF_NAMES.length; while (used.has(i) && used.size < STAFF_NAMES.length) i = (i + 1) % STAFF_NAMES.length;
  used.add(i); NAME_OF[p.id] = STAFF_NAMES[i];
} }
export const staffName = (padId) => NAME_OF[padId] || 'Bạn';

export const TABLES = [[-6, 6.9], [1, 6.9], [8, 6.9], [-6, 15.6], [1, 15.6], [8, 15.6]];
const TABLE5_WIDE = [1, 22.4]; // Mở rộng sân: bàn giữa sân lùi xuống, 3 bàn sân xếp so le cho đỡ sát
const SEATS = [[-1.25, 0], [1.25, 0], [0, -1.25], [0, 1.25]];

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const pile = (item, max, x, y, z, cols = 1) => ({ item, max, n: 0, x, y, z, cols });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const NAME_MAX = 24;
export const cleanName = (v) => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export const newSave = () => ({
  v: 3, name: '', money: 0, earned: 0, earnedHere: 0, served: 0, cleaned: 0, rate: 0, tut: 0, rating: 60, branch: 0, unlocked: [], paid: {}, up: {}, at: 0,
  // v3: cấp tiệm lưu riêng (null = bản cũ, tính lại theo số ô để không bị hạ cấp), bộ đếm, nhiệm vụ, thành tích, chuyên môn, điểm thương hiệu
  shopLv: null, bs: null, life: null, quest: null, contracts: null, achievements: [], techForkChoices: {}, branchSkillPoints: 0, meta: {}, chain: [],
  badges: [], // huy hiệu của chi nhánh đang chơi
  dumbwaiterPriority: 1, playerFloor: 1, // Tầng 2: ưu tiên bánh (0 T1 · 1 cân bằng · 2 T2), người chơi đang ở tầng nào
  decor: [], floorStyle: 0, // đồ trang trí đã mua, kiểu sàn đang dùng
});

export class Sim {
  constructor(save, now = Date.now()) {
    const s = { ...newSave(), ...save };
    this.money = s.money; this.earned = s.earned; this.served = s.served; this.cleaned = s.cleaned;
    this.earnedHere = save && save.earnedHere != null ? s.earnedHere : s.earned; // bản cũ: cả tiệm là chi nhánh đầu
    this.rate = s.rate; this.tut = s.tut; this.rating = s.rating; this.branch = s.branch; this.name = cleanName(s.name);
    this.unlocked = new Set(s.unlocked.filter((id) => PAD[id] || DISH[id]));
    for (const id of ['bicycle', 'bicycle2']) if (this.unlocked.delete(id)) this.money += PAD[id].cost; // xe đạp Phố cổ đã bỏ: hoàn tiền
    // Bản cũ đã có lò 2 / băng chuyền 2 / giao hàng / máy phô mai / kho lạnh / quầy 3 thì coi như đã mở rộng bếp (miễn phí)
    if (!this.unlocked.has('kitchenXL') && XL_AFTER.some((id) => this.unlocked.has(id))) this.unlocked.add('kitchenXL');
    this.kz = this.unlocked.has('kitchenXL') ? KZ : 0; // hàng máy phía sau bếp lùi theo tường
    this.paid = { ...s.paid }; this.up = { ...s.up };
    // Cấp tiệm: bản cũ chưa lưu thì lấy theo luật cũ (đủ số ô) để không bị hạ cấp
    this.slv = s.shopLv != null ? clamp(s.shopLv | 0, 1, SHOP_LV.length) : this.oldShopLv();
    this.bs = { ...STAT0(), ...(s.bs || {}) };
    this.life = { ...STAT0(), star5: 0, ...(s.life || {}) };
    this.now = now; this.week = s.week && s.week.w === weekOf(now) ? { ...s.week } : this.newWeek(now);
    this.ach = new Set((s.achievements || []).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)));
    this.freeUp = Math.max(0, Math.min(9, s.freeUp | 0)); // lượt nâng cấp miễn phí (thưởng xong chương)
    // Khách quen ở khu dân cư: mỗi nhà 0…5 tim (lưu thành chuỗi số ngắn); nhà đang giận thì tạm không đặt
    this.love = HOUSES.map((_, i) => clamp(+String(s.homes || '')[i] || 0, 0, 5)); this.mad = HOUSES.map(() => 0);
    this.book = null; this.bookT = 80; // đơn hẹn giờ
    this.forks = Object.fromEntries(Object.entries(s.techForkChoices || {}).filter(([l, v]) => FORKS[l] && (v === 'A' || v === 'B')));
    this.points = Math.max(0, s.branchSkillPoints | 0); this.meta = { ...(s.meta || {}) }; this.chain = (s.chain || []).filter((v) => v > 0);
    // Bản cũ đã xong hết chương (base rỗng): chương mới thêm sau đếm từ lúc nạp
    this.quest = s.quest && CHAPTERS[s.quest.ch] !== undefined ? { ch: s.quest.ch, base: s.quest.base && Object.keys(s.quest.base).length ? { ...s.quest.base } : this.snap() } : s.quest && s.quest.ch >= CHAPTERS.length ? { ch: CHAPTERS.length, base: {} } : { ch: 0, base: this.snap() };
    this.contracts = Array.isArray(s.contracts) ? s.contracts.filter((c) => STAT_NAME[c.k]).slice(0, 2) : [];
    this.decor = new Set((Array.isArray(s.decor) ? s.decor : []).filter((id) => DECO[id])); this.floorStyle = DECOR.some((d) => d.floor === s.floorStyle && this.decor.has(d.id)) ? s.floorStyle : 0;
    this.badges = new Set((Array.isArray(s.badges) ? s.badges : []).filter((id) => BADGES.some((b) => b.id === id)));
    // Hợp đồng ca (không lưu: tải lại thì mất hợp đồng đang chạy), đồng hồ không hết hàng, mức khách ghé trạm
    this.big = null; this.bigT = 30; this.stockT = 0; this.rideMood = null;
    this.map = s.map != null ? clamp(s.map | 0, 0, MAPS.length - 1) : s.branch ? OLD_MAP[s.branch % 4] : 0;
    // Bản đồ đã hoàn thành chi nhánh (mở khoá tinh thông). Bản cũ chưa lưu: suy ra từ số chi nhánh, mỗi chi nhánh sang bản đồ kế
    this.mapsDone = new Set(Array.isArray(s.mapsDone) ? s.mapsDone.filter((m) => MAPS[m]) : Array.from({ length: Math.min(MAPS.length, s.branch | 0) }, (_, i) => (this.map - 1 - i + 10 * MAPS.length) % MAPS.length));
    this.crops = {}; for (const [k, v] of Object.entries(s.farmPlotTypes || {})) if (CROPS[v] && FIELD_Z[k] != null && this.cropOk(v)) this.crops[k] = v;
    this.time = 0; this.events = []; this.nextId = 1; this.rateAcc = 0; this.rateT = 0; this.chainAcc = 0; this.star5T = 0; this.checkT = 0;
    // Sự kiện trên bản đồ (không lưu): đoàn khách/đơn tiệc, nhà phê bình, sự cố, thời tiết, buff "lên báo"
    this.party = null; this.partyT = 200; this.criticT = 140; this.critic = false; this.fault = null; this.faultT = 250 * (1 + 0.3 * this.metaLv('steady'));
    this.weather = 'normal'; this.weatherT = 110; this.press = 0;
    this.stat = { made: 0, sold: 0, makeRate: 0, sellRate: 0, lost: 0 };
    this.rush = 0; this.rushT = 150;

    const K = this.kz;
    this.mixer = { id: 'mixer', zone: { x: K_X.mixer, z: BK + 1.8 + K, r: 1.35 }, box: [K_X.mixer, BK + K, 3, 1.9], out: pile('dough', 12, K_X.mixer + 0.9, 0.75, BK + K, 2), in: pile('flour', 6, K_X.mixer - 1.05, 0.95, BK - 0.55 + K), t: 0, use: 0 };
    this.prep = { id: 'prep', zone: { x: K_X.prep, z: BK + 1.8 + K, r: 1.35 }, box: [K_X.prep, BK + K, 2.9, 1.7], in: pile('dough', 10, K_X.prep - 0.9, 0.95, BK + K), out: pile('raw', 10, K_X.prep + 0.9, 0.95, BK + K), t: 0 };
    this.ovens = [];
    this.counter = { id: 'counter', zone: { x: 1, z: CZ - 1.4, r: 1.25 }, box: [1, CZ, 3.2, 1], in: pile('pizza', 20, 0.2, 1.05, CZ, 2), serveT: 0, lanes: [] };
    this.counter.lanes[0] = this.counter.in;
    // Người chơi đặt bánh ở quầy: vào chồng của quầy đang ít bánh nhất
    Object.defineProperty(this.counter, 'ins', { get: () => this.counterPiles.sort((a, b) => a.n / a.max - b.n / b.max) });
    this.bin = { id: 'bin', zone: { x: -12.4, z: BIN_AT[1], r: 1.7 }, box: [-12.7, BIN_AT[1], 1, 1] };
    this.tables = []; this.sides = []; this.fields = [];
    this.sauceM = null; this.barn = null; this.coop = null; this.dairy = null; this.store = null; this.pallet = null; this.rack = null; this.truck = null; this.signAt = null;
    this.mill = null; this.deliv = null; this.lot = null; this.cars = null; this.bus = null; this.tram = null; this.plane = null; this.ferry = null;
    this.belts = { belt1: [], belt2: [], belt3: [] };
    this.mixer2 = null; this.prepIn2 = null; this.prep2 = null;
    this.lift = null; this.liftTop = null; this.grill = null; this.bar = null; this.bin2 = null; this.tables2 = []; this.resv = null; this.stage = null;
    this.liftPri = s.dumbwaiterPriority == null ? 1 : clamp(s.dumbwaiterPriority | 0, 0, 2); this.f2Seen = -99;
    this.counterCash = { id: 'cash', x: -1.8, z: 1.7, n: 0 };
    this.customers = []; this.queue = []; this.staff = []; this.spawnT = 0.5;
    this.player = this.agent('player', -3.6, 0.2);
    this.player.still = 0;
    this.dwell = new Map(); this.here = new Set(); // chỗ người chơi đang đứng làm

    this.addOven(K_X.oven); this.addTable(0);
    for (const id of this.unlocked) this.build(id);
    if (s.playerFloor === 2 && this.has('floor2')) Object.assign(this.player, { f: 2, x: STAIR2.b[0], z: STAIR2.b[1] - 1.2 });
    this.rebuildGrid();
    // Nguyên liệu còn trong tủ đệm / máy / kho
    const sb = s.storageBuffers; const bp = this.bufferPiles();
    if (sb && Array.isArray(sb.n)) bp.forEach((q, i) => { if (q && sb.n[i] != null) q.n = clamp(sb.n[i] | 0, 0, 999); });
    if (sb && Array.isArray(sb.u) && this.rack) ING_IDS.forEach((k, i) => { this.rack.used[k] = clamp(sb.u[i] | 0, 0, PORTION - 1); });

    // Tiền kiếm được lúc vắng mặt: chỉ khi tiệm tự chạy được
    this.offline = s.at ? this.away((now - s.at) / 1000) : 0;
  }
  // Cộng luôn tiền kiếm được trong `sec` giây vắng mặt, trả về số tiền
  away(sec) {
    if (!(sec > 60)) return 0;
    const t = Math.min(this.offlineMax, sec);
    if (!this.automated) return 0; // tiệm chưa tự chạy được thì vắng mặt không có tiền gì (kể cả tiền chi nhánh cũ gửi về)
    const v = Math.floor(t * this.rate * 0.5);
    const c = Math.floor(t * this.chainRate); // chi nhánh cũ vẫn gửi tiền về
    this.money += v + c; this.earned += v + c; this.earnedHere += v;
    return v + c;
  }

  // ---------- sự kiện tuần ----------
  newWeek(now) { const w = weekOf(now); return { w, base: this.life[WEEK_EVENTS[w % WEEK_EVENTS.length].k] || 0, done: false }; }
  get weekEv() { return WEEK_EVENTS[this.week.w % WEEK_EVENTS.length]; }
  weekIs(id) { return this.weekEv.id === id; }
  // Gọi định kỳ với giờ thật: sang tuần mới thì đổi sự kiện
  setNow(now) { this.now = now; if (weekOf(now) !== this.week.w) { this.week = this.newWeek(now); this.emit('weekNew', { name: this.weekEv.name, info: this.weekEv.info }); } }
  get weekReward() { return Math.round(0.08 * this.branchGoal / 5) * 5; }
  get weekInfo() {
    const e = this.weekEv; const cur = Math.max(0, (this.life[e.k] || 0) - this.week.base);
    const left = Math.max(0, (this.week.w + 1) * 7 - 3 - (this.now + VN) / 864e5); // ngày còn lại
    return { name: e.name, info: e.info, text: e.text(e.n), cur: Math.min(e.n, cur), need: e.n, done: this.week.done, r: this.weekReward, days: Math.ceil(left) };
  }
  // ---------- chỉ số ----------
  lv(id) { return this.up[id] || 0; }
  has(id) { return this.unlocked.has(id); }
  get mult() { return 1 + 0.6 * this.branch; }
  // ---------- trang trí ----------
  get decorVui() { let v = 0; for (const id of this.decor) v += DECO[id].vui; return v; }
  decorShown(d) { return !d.need || this.has(d.need); }
  decorCost(id) { return this.decor.has(id) ? null : Math.round((DECO[id].cost * this.mult) / 5) * 5; }
  buyDecor(id) {
    const d = DECO[id]; const c = d && this.decorCost(id);
    if (c == null || !this.decorShown(d) || this.money < c) return false;
    this.money -= c; this.decor.add(id);
    if (d.floor) this.floorStyle = d.floor; // mua sàn mới thì lát luôn
    this.emit('decor', { id });
    return true;
  }
  setFloor(n) {
    if (n !== 0 && !DECOR.some((d) => d.floor === n && this.decor.has(d.id))) return false;
    this.floorStyle = n; this.emit('decor', { id: 'floor' }); return true;
  }
  fork(l) { return this.forks[l] || null; }
  metaLv(id) { return this.meta[id] || 0; }
  get offlineMax() { return OFFLINE_MAX + 3600 * this.metaLv('away'); } // giây vắng mặt tối đa được tính tiền
  hasAch(id) { return this.ach.has(id); }
  get chainRate() { return this.metaLv('chain') ? (0.1 + 0.05 * this.metaLv('logist')) * this.chain.reduce((a, b) => a + b, 0) : 0; } // xu/giây từ chi nhánh cũ
  priceAt(l) { return Math.round((BASE_PRICE + 2 * l) * this.mult * (this.fork(2) === 'A' ? 1.25 : 1) * (this.fork(8) === 'A' ? 1.1 : 1)); }
  get price() { return this.priceAt(this.lv('price')); }
  get tier() { return tierOf(this.lv('price')); }
  sidePrice(id) { return Math.round(DISH[id].price * (1 + 0.25 * this.lv('side')) * this.mult * (this.hasAch('side') ? 1.05 : 1) * (this.fork(6) === 'A' ? 1.4 : 1)); }
  get stars() { return 1 + this.rating * 0.04; }
  get moodBase() { return MOOD0 + Object.entries(INSIDE).reduce((s, [id, v]) => s + this.lv(id) * v, 0) + this.decorVui + (this.fork(2) === 'A' ? 10 : 0) - (this.chilly ? 15 : 0) + (this.map === 4 && this.fork(2) === 'A' ? 5 : 0) + 3 * this.metaLv('regular') + (this.mastery(4) && this.has('heater') ? 5 : 0) + (this.has('mascot') ? 3 : 0); }
  get tipMult() { return (1 + this.decorVui / 100) * (this.fork(3) === 'A' ? 1.35 : 1) * (this.hasAch('star5') ? 1.05 : 1) * (this.press > 0 ? 1.3 : 1) * (this.night ? 1.5 + 0.1 * this.lv('neon') + (this.mastery(3) ? 0.15 : 0) : 1) * (this.weekIs('tip') ? 1.15 : 1); }
  ovenAt(l) { const f = this.fork(2); return ovenT(l) * (f === 'A' ? 1.25 : f === 'B' ? 1 / 1.8 : 1); }
  get ovenTime() { return this.ovenAt(this.lv('oven')); }
  tripAt(l) { return tripT(l) / ((this.fork(3) === 'B' ? 1.4 : 1) * (this.hasAch('ship') ? 1.05 : 1)); }
  get tripTime() { return this.tripAt(this.lv('scooter')); }
  get handWork() { return this.hasAch('chef') ? 1.03 : 1; } // tốc độ làm việc của người chơi
  get attract() { // hệ số lượng khách
    let out = Object.entries(OUTSIDE).reduce((s, [id, v]) => s + this.lv(id) * v, 0);
    if (this.lot) out += LOT_BASE;
    if (this.has('bridge')) out += BRIDGE_BASE + 0.06 * this.lv('bridgeW'); // cầu qua đường: khách bên kia đường sang tiệm dễ hơn
    return (0.5 + 0.15 * this.stars) * (1 + out) * (this.map === 1 ? 1.3 : 1) * this.padAttract * (this.rush > 0 ? 2.2 : 1) * (this.weather === 'sun' ? 1.25 : 1) * (this.press > 0 ? 1.5 : 1) * (this.fork(8) === 'B' ? 1.3 : 1);
  }
  // Ô cấp 7–10 kéo thêm khách: biển quảng cáo lớn +15%, linh vật +10%, xe đẩy Phố cổ +20%
  get padAttract() { return (this.has('billboard') ? 1.15 : 1) * (this.has('mascot') ? 1.1 : 1) * (this.has('stall') && this.map === 1 ? 1.2 : 1); }
  get vipMult() { return this.has('vip') ? 1.5 : 1; } // phòng VIP: khách VIP tới nhiều gấp rưỡi
  get dineMult() { return (this.weather === 'rain' ? 0.6 : 1) * (this.fork(3) === 'B' ? 0.75 : 1) * (this.chilly ? 0.75 : 1); } // khách tới ngồi ăn
  get automated() {
    return ['mixerAuto', 'belt1', 'chef', 'belt2', 'runner', 'cashier', 'cleaner'].every((i) => this.has(i)) && (!(this.mill || this.sauceM || this.barn || this.coop) || this.has('farmer'))
      && (!this.rack || this.has('stocker'));
  }
  // ---------- nguyên liệu, loại bánh ----------
  get crateCost() { return Math.max(1, Math.round(6 * this.mult * (this.map === 2 ? 0.5 : 1) * (this.weekIs('cold') ? 0.7 : 1))); } // Bãi biển: đồ lạnh từ bến cá rẻ một nửa
  importCost(k) { return Math.round(4 * 9 * this.mult * (k === 'cold' && this.map === 2 ? 0.5 : 1) * (this.weekIs('cold') ? 0.7 : 1)); } // nhập gấp 4 hũ/khối/thùng
  // Còn bao nhiêu phần (bánh) của 1 nguyên liệu; chưa có nguồn riêng thì mua sẵn, không giới hạn
  // Đã có nguồn tự làm (máy / ruộng) cho nguyên liệu này chưa
  ingOwn(k) { const g = INGS[k]; return g.crop ? this.fields.some((f) => f.crop === g.crop) : this.has(g.src); }
  cropOk(c) { return !CROPS[c].maps || CROPS[c].maps.includes(this.map); }
  stock(k) { if (!this.rack || !this.ingOwn(k)) return Infinity; const q = this.rackPile(k); return q.n * PORTION - this.rack.used[k]; }
  useIng(k) {
    if (!(this.stock(k) > 0)) return false;
    if (this.stock(k) === Infinity) return true;
    if (++this.rack.used[k] >= PORTION) { this.rack.used[k] = 0; this.rackPile(k).n--; }
    return true;
  }
  // Nhập đều: mỗi nguyên liệu tự làm còn chỗ thì nhập 4 phần, gộp 1 lần trả (giá = tổng bấm từng món). Mở ở cấp tiệm IMPORT_ALL_LV
  get importAllKeys() { return ING_IDS.filter((k) => this.ingOwn(k) && this.rackPile(k) && this.rackPile(k).n <= RACK_MAX - 4); }
  get importAllCost() { return this.importAllKeys.reduce((s, k) => s + this.importCost(k), 0); }
  importAll() {
    const ks = this.importAllKeys; const c = this.importAllCost;
    if (this.shopLv < IMPORT_ALL_LV || !ks.length || this.money < c) return false;
    this.money -= c; for (const k of ks) this.rackPile(k).n += 4;
    this.emit('import', { k: 'all', v: c, ks });
    return true;
  }
  importIng(k) {
    const q = this.rackPile(k); const c = this.importCost(k);
    if (!q || !this.ingOwn(k) || q.n > RACK_MAX - 4 || this.money < c) return false;
    this.money -= c; q.n += 4;
    this.emit('import', { k, v: c });
    return true;
  }
  // Nguyên liệu đang thiếu (có nguồn riêng mà tủ đệm sắp hết)
  get shortIng() { return ING_IDS.find((k) => this.stock(k) < PORTION && this.menu.some((i) => SKUS[i].need.includes(k))) || null; }
  get menu() { const t = this.tier; const m = []; for (let i = 0; i <= t; i++) m.push(i); if (this.map === 4 && t >= 1) m.push(5); if (this.coop && t >= 1) m.push(6); return m; }
  skuOk(i) { return SKUS[i].need.every((k) => this.stock(k) > 0); }
  get soldOut() { return this.menu.filter((i) => !this.skuOk(i)); } // loại bánh đang hết hàng
  skuPrice(i) {
    const fresh = SKUS[i].need.filter((k) => this.ingOwn(k)).length; // nguyên liệu tự làm: bánh ngon hơn, giá cao hơn
    return this.price * (i === 5 ? 1.2 : i === 6 ? 1.25 : 1 + 0.06 * (i - this.tier / 2)) * (1 + 0.08 * fresh);
  }
  pickSkus(n) {
    const ok = this.menu.filter((i) => this.skuOk(i)); const out = [];
    // Tỉ lệ gọi theo spec khi đủ món: 15% cà chua, 20% phô mai, 25% xúc xích, 20% hải sản, 20% thập cẩm (nấm rừng 20)
    const w = (i) => [15, 20, 25, 20, 20, 20, 20][i] * (this.map === 2 && i === 3 ? 2.5 : 1); const sum = ok.reduce((s, i) => s + w(i), 0);
    for (let k = 0; k < n; k++) {
      let r = Math.random() * sum; let pick = ok[0] ?? 0;
      for (const i of ok) { if ((r -= w(i)) < 0) { pick = i; break; } }
      out.push(pick);
    }
    return out;
  }
  // Bán 1 đơn nhiều loại: trừ nguyên liệu; loại đã hết thì đổi sang loại khác còn hàng (khách hơi tiếc), hết sạch thì bán rẻ
  sellSkus(skus, c = null) {
    let v = 0; let swap = 0;
    // Hết sạch nguyên liệu: bánh đang bán là bánh đã phủ topping từ trước → bán đủ giá, không trừ thêm nguyên liệu
    if (!this.menu.some((i) => this.skuOk(i))) { for (const i of skus) { v += this.skuPrice(i); this.count('sku' + i); } return Math.round(v); }
    for (let i of skus) {
      if (!this.skuOk(i)) { const alt = this.menu.filter((j) => this.skuOk(j)).pop(); if (alt != null) { i = alt; swap++; } }
      const ok = this.skuOk(i);
      for (const k of SKUS[i].need) this.useIng(k);
      v += this.skuPrice(i) * (ok ? 1 : 0.7);
      if (!ok) swap++;
      this.count('sku' + i);
    }
    if (swap && c) c.mood = clamp(c.mood - 10, 0, 100); // gọi trúng món hết hàng
    if (swap) this.emit('soldOut', {});
    return Math.round(v);
  }
  get night() { return this.map === 3 && this.time % 200 >= 60; } // Phố đêm: 60 giây ngày, 140 giây đêm
  get chilly() { return this.map === 4 && !this.has('heater'); } // Đồi thông chưa có lò sưởi
  upCost(id) { const u = UP[id]; const l = this.lv(id); return l >= u.max ? null : Math.round(u.base * u.k ** l * (u.tab === 'floor2' ? this.mult : 1) / 5) * 5; }
  costOf(p) { return onF2(p) ? Math.round(p.cost * F2_K * this.mult / 50) * 50 : p.cost; } // giá thật của ô mua
  // Bột mua sẵn: máy nhào chỉ nhanh tới cấp 2. Có cối xay (bột tự xay) mới nâng tiếp được và nhanh thêm 20%.
  // Máy nhào tự chạy với bột mua sẵn (chưa có cối xay): cấp tiệm 1–2 nhanh như người đứng, cấp 3 còn 60%, cấp 4+ còn 40%.
  // Người đứng ở máy luôn nhào đủ tốc độ; có cối xay (bột tự xay) thì hết bị chậm.
  get autoMix() { return this.mill ? 1 : this.shopLv <= 2 ? 1 : this.shopLv === 3 ? 0.6 : 0.4; }
  get mixT() { return this.mill ? MIX_T * 0.8 * MIX_K ** this.lv('mixer') : MIX_T * MIX_K ** Math.min(MIX_CAP, this.lv('mixer')); }
  oldShopLv() { let l = 1; while (l < SHOP_LV.length && this.unlocked.size >= SHOP_LV[l]) l++; return l; }
  get shopLv() { return this.slv; }
  get shopNext() { return this.shopLv < SHOP_LV.length ? Math.max(0, SHOP_LV[this.shopLv] - this.unlocked.size) : 0; } // còn mấy ô nữa
  statOf(k) { return k === 'earned' ? this.earnedHere : this.bs[k] || 0; }
  // Điều kiện lên cấp kế tiếp: [{text, cur, need, ok}], null nếu đã cấp cao nhất
  shopReq() {
    const l = this.shopLv; const r = SHOP_REQ[l]; if (!r) return null;
    const st = Math.floor(this.stars * 10) / 10;
    return [
      { text: `Mở ${SHOP_LV[l]} ô/món`, cur: this.unlocked.size, need: SHOP_LV[l], ok: this.unlocked.size >= SHOP_LV[l] },
      { text: `Đạt ${r.stars.toFixed(1)} sao`, cur: st, need: r.stars, ok: st >= r.stars, star: true },
      { text: STAT_NAME[r.k](r.n), cur: Math.min(r.n, this.statOf(r.k)), need: r.n, ok: this.statOf(r.k) >= r.n },
      ...(r.k2 ? [{ text: STAT_NAME[r.k2](r.n2), cur: Math.min(r.n2, this.statOf(r.k2)), need: r.n2, ok: this.statOf(r.k2) >= r.n2 }] : []),
    ];
  }
  // Cấp tiệm cần chọn chuyên môn mà chưa chọn (null = không có)
  get forkPending() { for (const l of FORK_LVS) if (this.shopLv >= l && !this.forks[l]) return l; return null; }
  chooseFork(l, v) {
    if (!FORKS[l] || this.shopLv < l || (v !== 'A' && v !== 'B') || this.forks[l] === v) return false;
    if (this.forks[l]) { const c = Math.round(forkCost(l) * this.mult); if (this.money < c) return false; this.money -= c; }
    this.forks[l] = v;
    if (l === 2) for (const o of this.ovens) o.out.max = v === 'B' ? 20 : 12;
    this.emit('fork', { lv: l, v });
    return true;
  }
  // Còn thiếu gì mới mua được nâng cấp này (null = mua được; 'shop:3' = cần tiệm cấp 3)
  upLocked(id) {
    if (this.upHidden(id)) return 'map';
    const u = UP[id]; const k = this.lv(id) + 1;
    const n = id === 'price' ? RECIPE_NEED[tierOf(k)] : id === 'mixer' && k > MIX_CAP ? 'mill' : u.need;
    if (n && !this.needOk(n)) return n;
    const lvNeed = id === 'sideAuto' ? 3 : u.lvs ? u.lvs[Math.min(k, u.max) - 1] : shopNeed(u.max, k, u.max0);
    return k <= u.max && this.shopLv < lvNeed ? 'shop:' + lvNeed : null;
  }
  // Món riêng bản đồ thế chỗ món thường; tiệm cũ đã có món ở chỗ đó thì giữ món cũ
  dishShown(d) { return this.has(d.id) || (inMap(d, this.map) && !this.sides.some((s) => s.dish.z === d.z)); }
  needOk(n) { return n === 'sides' ? this.sides.length > 0 : this.has(n); } // 'sides' = có máy món phụ bất kỳ (Bãi biển, Đồi thông không có Nước ngọt)
  upHidden(id) { return id === 'neon' && this.map !== 3; } // Phố cổ không có xe giao, bãi xe; neon chỉ ở Phố đêm
  dishLocked(id) { const d = DISH[id]; return !this.has('table2') ? 'table2' : d.lv > this.shopLv ? 'shop:' + d.lv : (d.need || []).find((n) => !this.has(n)) || null; }
  capOf(a) { return a.kind === 'player' ? 4 + 2 * this.lv('cap') + 2 * this.metaLv('arm') + (this.hasAch('farm') ? 1 : 0) : 3 + this.lv('staff') + this.staffLv(a); }
  // ---------- cấp từng nhân viên ----------
  staffLv(a) { return a && a.pad ? this.lv('n.' + a.pad) : 0; }
  staffBoost(a) { return 1 + 0.12 * this.staffLv(a); } // mỗi cấp nhanh thêm 12%
  get crew() { return this.staff.filter((a) => a.pad); }
  staffCost(a) { const l = this.staffLv(a); return l >= STAFF_MAX ? null : Math.round((120 * ((PAD[a.pad] && PAD[a.pad].lv) || 1) + 80) * 2.1 ** l / 5) * 5; }
  staffPrice(a) { const c = this.staffCost(a); return c != null && this.freeUp > 0 ? 0 : c; }
  buyStaff(padId) {
    const a = this.staff.find((q) => q.pad === padId); const c = a && this.staffPrice(a);
    if (c == null || this.money < c) return false;
    if (c === 0) this.freeUp--;
    this.money -= c; this.up['n.' + padId] = this.staffLv(a) + 1;
    this.emit('staffUp', { id: padId, name: staffName(padId), lv: this.staffLv(a) + 1 });
    return true;
  }
  speedOf(a) {
    if (a.kind === 'player') return 5.8 * (1 + 0.08 * this.lv('speed'));
    if (a.kind === 'customer') return 4.2 * (a.x > FLOOR.x1 ? 1.15 + (this.has('bridge') ? 0.25 + 0.1 * this.lv('bridgeW') : 0) + (this.has('tunnel') ? 0.1 : 0) : 1); // có cầu / hầm qua đường: khách ngoài tiệm đi nhanh hơn
    return 4.3 * (1 + 0.08 * this.lv('staff')) * this.staffBoost(a) * (this.hasAch('clean') ? 1.05 : 1) * (this.fork(4) === 'A' && !a.helping ? 1.3 : 1);
  }
  padReady(p) { return !this.has(p.id) && inMap(p, this.map) && (p.id === 'table2' || this.has('table2')) && (p.need || []).every((n) => this.has(n)) && (!p.needAny || p.needAny.some((n) => this.has(n))); }
  // Mỗi đợt chỉ cho chọn tối đa PAD_CHOICES ô: ô đang trả dở trước, rồi tới ô rẻ hơn
  openPads() {
    const l = this.shopLv;
    const all = PADS.filter((p) => p.lv <= l && this.padReady(p)).sort((a, b) => !!this.paid[b.id] - !!this.paid[a.id] || a.cost - b.cost);
    // Mỗi tầng có 3 ô riêng; ô Xây Tầng 2 luôn hiện thêm để tiệm cấp 8 nào cũng thấy
    return [...all.filter((p) => !onF2(p)).slice(0, PAD_CHOICES), ...all.filter((p) => p.id === 'floor2'), ...all.filter((p) => p.f === 2).slice(0, PAD_CHOICES)];
  }
  // Ô của cấp tiệm kế tiếp: hiện mờ trên sàn (chỉ khi còn chỗ trong 3 ô) để biết sắp mở được gì
  nextPads() {
    const open = this.openPads(); const l = this.shopLv + 1; const next = PADS.filter((p) => p.lv === l && this.padReady(p)).sort((a, b) => a.cost - b.cost);
    const of = (ok) => next.filter(ok).slice(0, Math.max(0, PAD_CHOICES - open.filter(ok).length));
    return [...of((p) => !onF2(p)), ...next.filter((p) => p.id === 'floor2'), ...of((p) => p.f === 2)];
  }
  nextUnlocks() { const l = this.shopLv + 1; return [...PADS.filter((p) => p.lv === l && !this.has(p.id) && inMap(p, this.map)), ...DISHES.filter((d) => d.lv === l && !this.has(d.id) && this.dishShown(d))]; }
  get cashPiles() { return [this.counterCash, ...this.tables.map((t) => t.cash), ...(this.deliv ? [this.deliv.cash] : []), ...(this.lot ? [this.lot.cash] : []), ...this.tables2.map((t) => t.cash), ...(this.resv ? [this.resv.cash] : [])]; }
  get title() { return this.name || 'YuhPizza'; }
  get branchGoal() { return 45000 * 2 ** this.branch; }
  get branchStars() { return 4.5; }
  get branchLv() { return 9; } // tiệm phải tới cấp 9 mới mở được chi nhánh mới (để kịp thấy nội dung cấp 7–10)
  get branchReady() { return this.earnedHere >= this.branchGoal && this.stars >= this.branchStars && this.shopLv >= this.branchLv; }
  // Điểm Thương Hiệu nhận được khi mở chi nhánh mới: theo tiền kiếm được + số sao ở chi nhánh này
  get brandRaw() { return Math.floor(Math.sqrt(this.earnedHere / 1500)) + Math.max(0, Math.round((this.stars - 3) * 2)); }
  // Mỗi chi nhánh chỉ cho tối đa ngần này điểm (đủ thu gấp đôi mục tiêu + 5 sao); đạt trần thì nên mở chi nhánh mới
  get brandCap() { return Math.floor(Math.sqrt(2 * this.branchGoal / 1500)) + 4; }
  get brandGain() { return Math.min(this.brandRaw, this.brandCap); }
  metaCost(id) { const m = META.find((q) => q.id === id); const l = this.metaLv(id); return m && l < m.max ? m.cost[l] : null; }
  // Còn khoá: số chi nhánh cần mở (number) hoặc id kỹ năng cần có trước (string); null = mua được
  metaLocked(id) {
    const m = META.find((q) => q.id === id); if (!m) return null;
    if (m.map != null && !this.mapsDone.has(m.map)) return { map: m.map }; // chưa xong chi nhánh ở bản đồ này
    return m.branch && this.branch < m.branch ? m.branch : m.req && !this.metaLv(m.req) ? m.req : null;
  }
  mastery(map) { return this.map === map && this.metaLv('m' + map) > 0; } // đang ở bản đồ đã tinh thông
  buyMeta(id) {
    const c = this.metaCost(id); if (c == null || this.points < c || this.metaLocked(id)) return false;
    this.points -= c; this.meta[id] = this.metaLv(id) + 1; this.emit('upgrade', { id: 'meta' });
    return true;
  }
  // Người chơi đi tự do khắp bản đồ (khách, nhân viên vẫn đi theo WALK):
  // trong tiệm chỉ đi trên sàn + qua cửa; đường lớn theo luật vạch / cầu / hầm; ray tàu chỉ qua ở vạch; không xuống sông (cầu qua sông chỉ dành cho xe)
  roam(x, z) {
    if (this.player.f === 2) return this.walkable2(x, z);
    if (x < -40 || x > 60 || z > 50) return false;
    if (z < RIVER.z1 + 0.3) return this.onPier(x, z); // mặt nước
    const back = FLOOR.z0 + (this.has('kitchenXL') ? WZ : 0); const front = this.yardEnd;
    if (x > FLOOR.x0 - 0.35 && x < FLOOR.x1 + 0.25 && z > back - 0.35 && z < front + 0.35) return this.walkable(x, z); // khối tiệm: tường, hàng rào sân
    if (x > BUS_LANE.x0 && x < BUS_LANE.x1) return this.roadOk(x, z);
    if (this.has('tram') && Math.abs(x - TRAM_STOP.road) < 1.7) return this.has('airport') && z >= RAIL_CROSS.z0 && z <= RAIL_CROSS.z1; // ray tàu điện
    return true;
  }
  // Mép trước của tiệm lúc này (chưa mở sân / đã mở sân / đã mở rộng sân): đồ trang trí ngoài trời đặt theo mép này
  get yardEnd() { return this.has('yard2') ? FLOOR.yardZ2 : this.has('yard') ? FLOOR.yardZ1 : FLOOR.z1; }
  onPier(x, z) { // mặt bến tàu du lịch theo cấp 'port' (khớp M.pier)
    if (!this.has('ferry')) return false;
    const [a, b, len] = [[-0.95, 0.15, 4.1], [-1.9, 0.1, 5.0], [-2.3, 0.1, 6.0]][this.lv('port')];
    return x >= FERRY.x + a && x <= FERRY.x + b && z >= FERRY.shore - len;
  }
  roadOk(x, z) {
    // Có cầu hoặc hầm thì qua đường bằng cầu / hầm; chưa có mà đã có xe buýt thì chỉ qua ở vạch
    if (this.has('tunnel') && z >= TUNNEL.z0 && z <= TUNNEL.z1) return true;
    if (this.has('bridge') && z >= this.br.z0 && z <= this.br.z1) return true;
    if (this.has('bridge') || this.has('tunnel')) return false;
    return !this.bus || (z >= BUS_LANE.cross0 && z <= BUS_LANE.cross1);
  }
  walkable(x, z) {
    const z1 = this.yardEnd - 0.3;
    if (x > BUS_LANE.x0 && x < BUS_LANE.x1 && !this.roadOk(x, z)) return false;
    return WALK.some(([a, b, c, d, need]) => (!need || this.has(need)) && x >= a && x <= b && z >= c && z <= (d ?? z1));
  }

  toSave(now = Date.now()) {
    const loose = this.cashPiles.reduce((s, c) => s + c.n, 0); // tiền chưa nhặt vẫn là của mình
    return {
      v: 3, name: this.name, money: this.money + loose, earned: this.earned, earnedHere: this.earnedHere, served: this.served, cleaned: this.cleaned,
      rate: Math.round(this.rate * 100) / 100, tut: this.tut, rating: Math.round(this.rating * 10) / 10, branch: this.branch,
      unlocked: [...this.unlocked], paid: { ...this.paid }, up: { ...this.up }, at: now,
      shopLv: this.slv, bs: { ...this.bs }, life: { ...this.life }, quest: { ch: this.quest.ch, base: { ...this.quest.base } }, contracts: this.contracts.map((c) => ({ ...c })),
      freeUp: this.freeUp || undefined, homes: this.love.some(Boolean) ? this.love.join('') : undefined, achievements: [...this.ach], techForkChoices: { ...this.forks }, branchSkillPoints: this.points, meta: { ...this.meta }, chain: [...this.chain],
      week: { ...this.week }, badges: [...this.badges], decor: [...this.decor], floorStyle: this.floorStyle, dumbwaiterPriority: this.liftPri, playerFloor: this.player.f === 2 ? 2 : 1, mapsDone: [...this.mapsDone], map: this.map, farmPlotTypes: { ...this.crops },
      storageBuffers: this.rack ? { n: this.bufferPiles().map((q) => (q ? q.n : null)), u: ING_IDS.map((k) => this.rack.used[k]) } : null,
    };
  }
  // Bản lưu cho chi nhánh mới: giữ tổng tiền, thành tích, điểm thương hiệu và cây kỹ năng; còn lại làm lại từ đầu
  branchSave() {
    const st = this.metaLv('start');
    const up = {}; if (this.metaLv('recipe')) up.price = 1; if (this.metaLv('elite')) up.staff = 2;
    return {
      ...newSave(), name: this.name, money: [100, 600, 1500, 3000][st], earned: this.earned, served: this.served, cleaned: this.cleaned, tut: 7, branch: this.branch + 1, map: (this.map + 1) % MAPS.length,
      unlocked: [...(st >= 3 ? ['cashier'] : []), ...(this.metaLv('book') ? [BOOK_PAD((this.map + 1) % MAPS.length)] : [])], up, shopLv: 1, life: { ...this.life }, achievements: [...this.ach], meta: { ...this.meta },
      branchSkillPoints: this.points + this.brandGain, week: { ...this.week }, mapsDone: [...new Set([...this.mapsDone, this.map])], chain: [...this.chain, Math.round(this.rate * 100) / 100],
    };
  }
  // ---------- nhiệm vụ, thành tích ----------
  snap() { const o = {}; for (const k of Object.keys(STAT0())) o[k] = this.bs ? this.bs[k] : 0; return o; }
  count(k, n = 1) { this.bs[k] = (this.bs[k] || 0) + n; this.life[k] = (this.life[k] || 0) + n; }
  // Tiến độ 1 việc: {text, cur, need, ok}
  task(t, base = {}) {
    if (t.k === 'stars') { const st = Math.floor(this.stars * 10) / 10; return { text: `Đạt ${t.n.toFixed(1)} sao`, cur: st, need: t.n, ok: st >= t.n, star: true }; }
    if (t.k === 'has') { const ok = this.has(t.id); return { text: `Mở ${(PAD[t.id] || DISH[t.id]).name}`, cur: ok ? 1 : 0, need: 1, ok }; }
    if (t.k === 'up') { const l = this.lv(t.id); return { text: `Nâng ${UP[t.id].name} lên cấp ${t.n}`, cur: Math.min(l, t.n), need: t.n, ok: l >= t.n }; }
    const cur = this.statOf(t.k) - (base[t.k] || 0);
    return { text: STAT_NAME[t.k](t.n), cur: clamp(cur, 0, t.n), need: t.n, ok: cur >= t.n };
  }
  get chapter() { const c = CHAPTERS[this.quest.ch]; return c ? { i: this.quest.ch, r: Math.round(c.r * this.mult), tasks: c.tasks.map((t) => this.task(t, this.quest.base)) } : null; }
  contractList() { return this.contracts.map((c) => ({ ...this.task(c, { [c.k]: c.base }), r: c.r })); }
  newContract() {
    const used = new Set(this.contracts.map((c) => (c.k.startsWith('sku') ? 'sku' : c.k)));
    const pool = CONTRACTS.filter((c) => !used.has(c.k) && (!c.need || this.needOk(c.need)) && (c.k !== 'vip' || this.tut >= 7) && (c.k !== 'sku' || this.menu.length > 1));
    let t = pool[Math.floor(Math.random() * pool.length)];
    if (!t) return;
    // Hợp đồng bán 1 loại bánh cụ thể (VD Bán 25 pizza xúc xích)
    if (t.k === 'sku') { const m = this.menu.filter((i) => i > 0); t = { k: 'sku' + m[Math.floor(Math.random() * m.length)], n: t.n }; }
    const n = Math.round(t.n * (1 + 0.25 * (this.shopLv - 1)));
    this.contracts.push({ k: t.k, n, base: this.statOf(t.k), r: Math.round(n * this.price * (t.k === 'sold' || t.k === 'made' ? 0.6 : t.k.startsWith('sku') ? 0.9 : 2.5) * (this.hasAch('deal') ? 1.1 : 1) * (this.weekIs('deal') ? 1.25 : 1) / 5) * 5 + 20 });
  }
  // Cuối chi nhánh: tiệm từ cấp 9, hoặc đã mở từ 80% số ô của bản đồ này
  get lateGame() {
    if (this.tut < 7) return false;
    if (this.shopLv >= 9) return true;
    const pads = PADS.filter((p) => inMap(p, this.map) && !onF2(p));
    return pads.filter((p) => this.has(p.id)).length >= 0.8 * pads.length;
  }
  // Có nguồn nguyên liệu riêng (tủ đệm có giới hạn) thì mới có chuyện hết hàng
  get stockable() { return !!this.rack && ING_IDS.some((k) => this.ingOwn(k)); }
  bigText(b) { return BIG_CONTRACTS.find((t) => t.k === b.k).text(b.n); }
  newBig() {
    const pool = BIG_CONTRACTS.filter((t) => t.k !== this.lastBig && (!t.need || this.has(t.need))
      && (t.k !== 'stock' || this.stockable) && (t.k !== 'star' || this.stars >= 4.3));
    const t = pool[Math.floor(Math.random() * pool.length)];
    if (!t) { this.bigT = 30; return; }
    // Thưởng ≈ 75 giây thu nhập (ít nhất 60 bánh), không tính vào tiền của chi nhánh nên không đổi Điểm Thương Hiệu
    const r = Math.round(Math.max(60 * this.price, 75 * this.rate) * (this.weekIs('deal') ? 1.25 : 1) / 5) * 5;
    this.big = { k: t.k, n: t.n || 0, hold: t.hold || 0, ttl: t.ttl, t: t.ttl, base: t.n ? this.statOf(t.k) : 0, cur: 0, r };
    this.lastBig = t.k;
    this.emit('bigStart', { text: this.bigText(this.big), r });
  }
  updateBig(dt) {
    if (!this.big) { if (this.lateGame && (this.bigT -= dt) <= 0) this.newBig(); return; }
    const b = this.big; b.t -= dt;
    if (b.hold) { const ok = b.k === 'star' ? this.stars >= 4.8 : !this.soldOut.length; b.cur = ok ? b.cur + dt : 0; }
    else b.cur = this.statOf(b.k) - b.base;
    if (b.cur >= (b.hold || b.n)) { this.big = null; this.bigT = BIG_COOL[0]; this.reward(b.r, 'Xong hợp đồng ca: ' + this.bigText(b)); }
    else if (b.t <= 0) { this.big = null; this.bigT = BIG_COOL[1]; this.emit('bigFail', { text: this.bigText(b) }); }
  }
  // Hợp đồng ca đang chạy cho giao diện: {text, cur, need, left, r, hold}
  get bigInfo() {
    const b = this.big; if (!b) return null;
    const need = b.hold || b.n;
    return { text: this.bigText(b), cur: Math.min(need, Math.floor(b.cur)), need, left: Math.max(0, Math.ceil(b.t)), r: b.r, hold: !!b.hold };
  }
  // ---------- huy hiệu chi nhánh ----------
  get badgeReward() { return Math.round(0.04 * this.branchGoal / 5) * 5; }
  badgeProg(id) {
    if (id === 'stock') return { cur: Math.min(STOCK_HOLD, Math.floor(this.stockT)), need: STOCK_HOLD };
    return { cur: Math.min(1, this.bs[id] || 0), need: 1 };
  }
  badgeLocked(b) { return b.need === 'rack' && !this.stockable; }
  // Mục tiêu chính hiện trên HUD: việc chưa xong đầu tiên của chương
  get questFocus() {
    const c = this.chapter; if (!c) return null;
    const t = c.tasks.find((q) => !q.ok);
    return t ? { ch: c.i + 1, ...t } : null;
  }
  reward(v, what) { this.money += v; this.earned += v; this.emit('reward', { v, what }); }
  checkProgress() {
    // Lên cấp tiệm khi đủ cả 3 điều kiện
    const req = this.shopReq();
    if (req && this.tut >= 7 && req.every((q) => q.ok)) { this.slv++; this.emit('shopUp', { lv: this.slv }); }
    // Chương
    const c = this.chapter;
    if (c && this.tut >= 7 && c.tasks.every((t) => t.ok)) {
      this.reward(c.r, `Xong nhiệm vụ thưởng ${c.i + 1}`); this.quest = { ch: c.i + 1, base: this.snap() };
      this.freeUp++; this.emit('freeUp', {}); // kèm 1 lượt nâng cấp miễn phí
      this.emit('questDone', { n: c.i + 1, v: c.r }); // app.js: pháo giấy toàn màn hình
    }
    // Hợp đồng
    if (this.tut >= 7) {
      // Cuối chi nhánh: 1 chỗ nhường cho hợp đồng ca
      while (this.contracts.length < (this.lateGame ? 1 : 2)) { const n = this.contracts.length; this.newContract(); if (this.contracts.length === n) break; }
      for (const k of this.contractList().map((q, i) => (q.ok ? i : -1)).filter((i) => i >= 0).reverse()) {
        const ct = this.contracts.splice(k, 1)[0]; this.reward(ct.r, 'Xong hợp đồng: ' + STAT_NAME[ct.k](ct.n)); this.count('contract');
      }
    }
    // Sự kiện tuần
    const wk = this.weekInfo;
    if (this.tut >= 7 && !wk.done && wk.cur >= wk.need) { this.week.done = true; this.life.week = (this.life.week || 0) + 1; this.reward(wk.r, 'Xong sự kiện tuần: ' + wk.name); }
    // Huy hiệu chi nhánh
    if (this.tut >= 7) for (const b of BADGES) {
      if (this.badges.has(b.id) || this.badgeLocked(b)) continue;
      const q = this.badgeProg(b.id);
      if (q.cur >= q.need) { this.badges.add(b.id); this.reward(this.badgeReward, 'Huy hiệu ' + b.name); }
    }
    // Thành tích
    for (const a of ACHIEVEMENTS) {
      const v = a.k === 'cleaned' ? this.cleaned : this.life[a.k] || 0;
      if (!this.ach.has(a.id) && v >= a.n) { this.ach.add(a.id); this.emit('achievement', { id: a.id, name: a.name, buff: a.buff }); }
    }
  }
  achProgress(a) { return Math.min(a.n, Math.floor(a.k === 'cleaned' ? this.cleaned : this.life[a.k] || 0)); }

  emit(type, data) { this.events.push({ type, ...data }); }

  // ---------- dựng tiệm ----------
  agent(kind, x, z) {
    return { id: this.nextId++, kind, f: 1, x, z, dir: 0, moving: false, item: null, n: 0, cd: 0, path: null, goal: null, seed: Math.random() };
  }
  addOven(x) {
    const K = this.kz;
    this.ovens.push({ id: 'oven' + (this.ovens.length + 1), x, zone: { x, z: BK + 1.8 + K, r: 1.5 }, box: [x, BK + K, 3.7, 1.9],
      in: pile('raw', 10, x - 1.4, 0.95, BK + K), out: pile('pizza', this.fork(2) === 'B' ? 20 : 12, x + 1.4, 0.95, BK + K), t: 0 });
  }
  addTable(i) {
    const [x, z] = i === 4 && this.has('yard2') ? TABLE5_WIDE : TABLES[i];
    this.tables.push({ id: 'table' + (i + 1), x, z, zone: { x, z, r: 2.2 }, box: [x, z, 1.7, 1.7],
      seats: SEATS.map(([dx, dz]) => ({ x: x + dx, z: z + dz, dx, dz, who: null, trash: 0, food: 0 })),
      cash: { id: 'cash' + (i + 1), x: x + 1.45, z: z + 1.45, n: 0 } });
  }
  // Mở rộng sân: dời bàn 5 xuống chỗ mới (khách đang ngồi, tiền trên bàn đi theo)
  moveTable5() {
    const t = this.tables.find((q) => q.id === 'table5'); if (!t) return;
    const [x, z] = TABLE5_WIDE; const dx = x - t.x; const dz = z - t.z; if (!dx && !dz) return;
    t.x = x; t.z = z; t.zone.x = x; t.zone.z = z; t.box[0] = x; t.box[1] = z; t.cash.x += dx; t.cash.z += dz;
    for (const s of t.seats) { s.x += dx; s.z += dz; if (s.who) { s.who.x += dx; s.who.z += dz; s.who.goal = null; } }
  }
  addField(id) { // ruộng ở FARM.x, xe chở nông sản đứng cạnh phía cối xay, biển báo đổi cây ở đầu ruộng bên trái
    const z = FIELD_Z[id]; const crop = this.crops[id] || 'w';
    if (crop === 'm') this.ensureRack();
    this.fields.push({ id, x: FARM.x, z, crop, zone: { x: FARM.cart, z: z + 1.8, r: 1.1 }, box: [FARM.cart, z, 1.1, 1.5], out: pile(CROPS[crop].item, 10, FARM.cart, 0.62, z), t: 0, sign: { x: FARM.sign, z } });
  }
  setCrop(id, c) {
    const f = this.fields.find((q) => q.id === id);
    if (!f || !CROPS[c] || f.crop === c || !this.cropOk(c)) return false;
    // Ruộng nấm đầu tiên: tủ đệm có sẵn 4 rổ nấm để pizza nấm rừng không hết hàng ngay
    if (c === 'm' && !this.ingOwn('mush')) { this.ensureRack(); const q = this.rackPile('mush'); q.n = Math.max(q.n, 4); }
    f.crop = c; f.out.item = CROPS[c].item; f.out.n = 0; f.t = 0;
    this.crops[id] = c; // lưu cả lúa: ruộng mới mở có cây mặc định khác nhau (bản lưu cũ thiếu = lúa)
    this.emit('crop', { id, c });
    return true;
  }
  ensureRack() {
    if (this.rack) return;
    const K = this.kz;
    this.rack = { id: 'rack', zone: { x: K_X.rack, z: BK + 1.4 + K, r: 0.95 }, box: [K_X.rack, BK + K, 1.5, 1],
      ins: ING_IDS.map((k, i) => pile(k, RACK_MAX, K_X.rack - 0.6 + i * 0.3, 1.02, BK + K)), used: { sauce: 0, cheese: 0, cold: 0, mush: 0, egg: 0 } };
  }
  rackPile(k) { return this.rack ? this.rack.ins[ING_IDS.indexOf(k)] : null; }
  // Nhân viên kho chở món này tới đâu: sữa → máy làm phô mai, nguyên liệu → tủ đệm
  stockDst(item) {
    if (item === 'milk') return this.dairy ? { st: this.dairy, q: this.dairy.in } : null;
    const q = ING_IDS.includes(item) && this.rackPile(item); return q ? { st: this.rack, q } : null;
  }
  ingSrc(k) {
    if (k === 'mush') return this.fields.filter((f) => f.crop === 'm').sort((a, b) => b.out.n - a.out.n)[0] || null; // ruộng nấm nhiều nhất
    return k === 'sauce' ? this.sauceM : k === 'cheese' ? this.barn : k === 'egg' ? this.coop : this.store;
  }
  // Các chồng nguyên liệu cần lưu (thứ tự cố định)
  bufferPiles() {
    const r = this.rack; const P = this.sauceM; const B = this.barn;
    return [r && r.ins[0], r && r.ins[1], r && r.ins[2], P && P.in, P && P.out, B && B.ins[0], B && B.ins[1], B && B.out, this.store && this.store.out, this.pallet && this.pallet.out, r && r.ins[3], r && r.ins[4], this.coop && this.coop.in, this.coop && this.coop.out];
  }
  fitLot() {
    const n = 6 + 6 * this.lv('lot');
    while (this.lot.slots.length < n) { const i = this.lot.slots.length; this.lot.slots.push({ i, x: LOT.sx + (i % LOT.per) * LOT.dx, z: LOT.sz + Math.floor(i / LOT.per) * LOT.dz, who: null }); }
  }
  fitCars() {
    const C = this.cars; const rows = CAR_ROWS.slice(0, 1 + this.lv('carLot'));
    rows.forEach((r, ri) => CARPARK.xs.forEach((x, k) => { if (!C.slots.some((q) => q.x === x && q.z === r.z)) C.slots.push({ i: C.slots.length, x, z: r.z, a: r.a, sq: ri === 0 && k === 0, state: 'free', t: 0, who: [], n: 0, kind: 'car', col: 0 }); }));
  }
  build(id) {
    if (id.startsWith('table')) this.addTable(+id.slice(5) - 1);
    else if (id === 'yard2') this.moveTable5();
    else if (id === 'oven2') this.addOven(K_X.oven2);
    else if (DISH[id]) {
      const d = DISH[id];
      // Chỗ đã có máy khác (tiệm cũ mua trước khi đổi món riêng bản đồ) thì đặt sang chỗ trống
      let z = d.z; if (this.sides.some((s) => s.z === z)) z = SIDE_Z.find((v) => !this.sides.some((s) => s.z === v)) ?? z;
      this.sides.push({ id, dish: d, z, zone: { x: SIDE_X + 1.4, z, r: 1.1 }, box: [SIDE_X, z, 1.2, 1.4], out: pile(id, 6, SIDE_X + 0.55, 1.02, z), t: 0 });
    } else if (id === 'delivery') {
      this.deliv = { id: 'deliv', zone: { x: K_X.deliv, z: BK + 1.8 + this.kz, r: 1.2 }, box: [K_X.deliv, BK + this.kz, 1.3, 1.9], in: pile('pizza', 14, K_X.deliv, 1.0, BK + 0.2 + this.kz),
        orders: [], orderT: 4, bikes: [], cash: { id: 'cashD', x: 10.7, z: -7.2, n: 0 } };
      this.deliv.bikes.push({ i: 0, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
      if (this.has('bike2')) this.deliv.bikes.push({ i: 1, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
      if (this.has('homes3')) this.deliv.in.max = 20;
      if (this.has('drone')) this.deliv.bikes.push({ i: 2, drone: true, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
      if (this.has('bike3')) this.deliv.bikes.push({ i: -1, state: 'park', t: 0, T: 1, n: 0, pay: 0 });
    } else if (id === 'bike3') { if (this.deliv && !this.deliv.bikes.some((b) => b.i === -1)) this.deliv.bikes.push({ i: -1, state: 'park', t: 0, T: 1, n: 0, pay: 0 }); } // xe 3 đỗ phía bắc xe 1 (i = −1)
    else if (id === 'bike2') { if (this.deliv && !this.deliv.bikes.some((b) => b.i === 1)) this.deliv.bikes.push({ i: 1, state: 'park', t: 0, T: 1, n: 0, pay: 0 }); }
    else if (id === 'homes3') { if (this.deliv) this.deliv.in.max = 20; } // quầy giao chứa thêm cho đơn chung cư
    else if (id === 'drone') { if (this.deliv && !this.deliv.bikes.some((b) => b.drone)) this.deliv.bikes.push({ i: 2, drone: true, state: 'park', t: 0, T: 1, n: 0, pay: 0 }); }
    else if (FIELD_Z[id] != null) this.addField(id);
    else if (id === 'press') { this.ensureRack(); this.sauceM = { id, zone: { x: -17.4, z: 3.7, r: 0.95 }, box: [-17.4, 2.2, 1.5, 1.3], in: pile('tomato', 8, -17.8, 1.02, 2.2), out: pile('sauce', 8, -16.95, 1.02, 2.2), t: 0 }; }
    else if (id === 'barn') { this.ensureRack(); this.barn = { id, zone: { x: -33.4, z: -7.4, r: 1.1 }, box: [-33.4, -9.9, 3.4, 2.4], ins: [pile('grass', 10, -34.5, 0.02, -8), pile('wheat', 10, -33.4, 0.02, -8)], out: pile(this.has('dairy') ? 'milk' : 'cheese', 8, -32.3, 0.02, -8), t: 0 }; }
    else if (id === 'coop') { this.ensureRack(); this.coop = { id, zone: { x: -33.4, z: 6.2, r: 1.1 }, box: [-33.4, 8.2, 2.6, 1.8], in: pile('wheat', 10, -34.6, 0.02, 6.5), out: pile('egg', 10, -32.2, 0.02, 6.5), t: 0 }; }
    else if (id === 'dairy') { this.dairy = { id, zone: { x: DAIRY.x, z: DAIRY.z + 1.4, r: 1.1 }, box: [DAIRY.x, DAIRY.z, 2.4, 1.2], in: pile('milk', 8, DAIRY.x - 1.3, 1.05, DAIRY.z), t: 0 }; if (this.barn) this.barn.out.item = 'milk'; }
    else if (id === 'cold') {
      this.ensureRack();
      this.store = { id, zone: { x: 13.2, z: -17.4, r: 0.95 }, box: [13.2, -18.6, 2.2, 1.6], in: pile('cold', 4, 13.2, 1.3, -18.6), out: pile('cold', COLD_MAX, 11, 0.02, -18.4, 2) };
      this.pallet = { id: 'pallet', zone: { x: PALLET.x, z: PALLET.z, r: 0.8 }, out: pile('cold', 8, PALLET.x, 0.14, PALLET.z, 2) };
      this.truck = { state: 'away', t: 6, z: TRUCK.fromZ, x: LANE_S, hx: 0, hz: 1, k: 0 };
    }
    else if (id === 'stocker' || id === 'stocker2') this.staff.push(this.agent('stocker', PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'heater') this.heater = true;
    else if (id === 'mill') this.mill = { id: 'mill', zone: { x: MILL.x, z: MILL.z + 2.3, r: 1.2 }, box: [MILL.x, MILL.z, 2, 2], in: pile('wheat', 10, MILL.x, 0.25, MILL.z + 1.35), t: 0 };
    else if (id === 'parking') { this.lot = { slots: [], cash: { id: 'cashP', x: 34.8, z: -8.2, n: 0 } }; this.fitLot(); }
    else if (id === 'carpark') { this.cars = { slots: [], carT: 4, sqT: 25 }; this.fitCars(); }
    else if (id === 'cashier') this.staff.push(Object.assign(this.agent('cashier', 3.8, -1.3), { home: [1, CZ - 1.2], lane: 0 }));
    else if (id === 'cashier2' || id === 'cashier3' || id === 'cashier4') { const k = +id.slice(7) - 1; this.counter.lanes[k] = pile('pizza', 12, LANE_PILE_X[k], 1.05, CZ); this.staff.push(Object.assign(this.agent('cashier', PAD[id].at[0], PAD[id].at[1]), { home: [LANE_X[k], CZ - 1.2], lane: k })); }
    else if (id === 'mixer2') this.mixer2 = { id: 'mixer2', zone: { x: K_X.mixer, z: BK2 + 1.7, r: 1.2 }, box: [K_X.mixer, BK2, 2.9, 1.8], out: pile('dough', 12, K_X.mixer + 0.9, 0.75, BK2, 2), t: 0, use: 0 };
    else if (id === 'prep2') {
      // Bàn topping 2: trạm riêng, bột vào bên trái (băng chuyền từ máy nhào 2 hoặc tự bưng), bánh sống ra khay bên phải
      this.prepIn2 ||= pile('dough', 10, K_X.prep - 0.9, 0.95, BK2);
      this.prep2 = { id: 'prep2', zone: { x: K_X.prep, z: BK2 + 1.6, r: 1.2 }, box: [K_X.prep, BK2, 2.9, 1.7], in: this.prepIn2, out: pile('raw', 8, K_X.prep + 0.9, 0.95, BK2), t: 0 };
      this.staff.push(Object.assign(this.agent('chef', PAD[id].at[0], PAD[id].at[1] + 1.4), { home: [K_X.prep, BK2 + 1.4], second: true }));
    }
    else if (onF2(PAD[id])) this.buildF2(id);
    else if (id === 'busstop') this.bus = this.newRide('bus');
    else if (id === 'tram') this.tram = this.newRide('tram');
    else if (id === 'ferry') this.ferry = this.newRide('ferry');
    else if (id === 'airport') this.plane = this.newRide('plane');
    else if (id === 'chef') this.staff.push(Object.assign(this.agent('chef', PAD.chef.at[0], PAD.chef.at[1]), { home: [K_X.prep, BK + 1.4 + this.kz] }));
    else if (id === 'sous') this.staff.push(Object.assign(this.agent('chef', PAD[id].at[0], PAD[id].at[1]), { home: [K_X.prep + 1.1, BK + 1.5 + this.kz] })); // phụ bếp đứng cạnh đầu bếp, cùng phủ topping bàn chính
    else if (id === 'guard') this.staff.push(Object.assign(this.agent('guard', PAD.guard.at[0], PAD.guard.at[1]), { home: [BOOTH.x, BOOTH.z + 1.5] }));
    else if (id.startsWith('runner')) this.staff.push(this.agent('runner', PAD[id].at[0], PAD[id].at[1]));
    else if (id.startsWith('cleaner')) this.staff.push(this.agent('cleaner', PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'waiter' || id === 'farmer') this.staff.push(this.agent(id, PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'farmer2') this.staff.push(this.agent('farmer', PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'waiter2' || id === 'waiter3') this.staff.push(this.agent('waiter', PAD[id].at[0], PAD[id].at[1]));
    else if (id === 'kitchenXL' && !this.kz) { // mở giữa chừng: dời hàng máy phía sau lùi vào phần bếp mới
      const K = this.kz = KZ; const mv = (st) => { if (!st) return; st.zone.z += K; st.box[1] += K; for (const p of [st.in, st.out, ...(st.ins || [])]) if (p) p.z += K; };
      [this.mixer, this.prep, this.rack, this.deliv, ...this.ovens].forEach(mv);
      for (const a of this.staff) if (a.home && a.kind === 'chef' && !a.second) a.home[1] += K;
    }
    for (const a of this.staff) if (!a.pad) a.pad = id; // nhân viên vừa thuê mang id ô (tên + cấp)
  }
  // Thuê nhân viên ngay ở bảng Nhân viên (không cần đứng trên ô): trả phần còn lại của ô, cần đủ cấp tiệm + điều kiện như ô
  hireLock(id) { const p = PAD[id]; if (!p || this.has(id) || !inMap(p, this.map)) return 'gone'; if (p.lv > this.shopLv) return 'shop:' + p.lv; const n = (p.need || []).find((k) => !this.has(k)); return n ? 'pad:' + n : null; }
  hireCost(id) { const p = PAD[id]; return p ? this.costOf(p) - (this.paid[id] || 0) : 0; }
  hire(id) {
    if (this.hireLock(id) || this.money < this.hireCost(id)) return false;
    this.money -= this.hireCost(id); this.unlock(id); return true;
  }
  unlock(id) {
    this.unlocked.add(id); delete this.paid[id];
    if (FIELD_CROP[id] && !this.crops[id]) { const c = this.cropOk(FIELD_CROP[id]) ? FIELD_CROP[id] : 'w'; this.crops[id] = c; if (c === 'm' && !this.ingOwn('mush')) { this.ensureRack(); const q = this.rackPile('mush'); q.n = Math.max(q.n, 4); } }
    this.build(id); this.rebuildGrid();
    // Nguồn nguyên liệu mới: tặng đầy tủ đệm món đó để kịp chuẩn bị
    for (const k of ING_IDS) if (INGS[k].src === id) this.rackPile(k).n = RACK_MAX;
    this.emit('unlock', { id, crop: FIELD_CROP[id] ? this.crops[id] : undefined });
  }
  upPrice(id) { const c = this.upCost(id); return c != null && this.freeUp > 0 ? 0 : c; } // giá phải trả (có lượt miễn phí thì 0)
  buyUpgrade(id) {
    const c = this.upPrice(id);
    if (c == null || this.money < c || this.upLocked(id)) return false;
    if (c === 0) this.freeUp--;
    this.money -= c; this.up[id] = this.lv(id) + 1;
    if (id === 'lot' && this.lot) this.fitLot();
    if (id === 'carLot' && this.cars) this.fitCars();
    if (id === 'bridgeW' || id === 'port') this.rebuildGrid();
    this.emit('upgrade', { id });
    return true;
  }
  buyDish(id) {
    const d = DISH[id];
    if (!d || this.has(id) || !this.dishShown(d) || this.money < d.cost || this.dishLocked(id)) return false;
    this.money -= d.cost; this.unlock(id);
    return true;
  }

  boxes() {
    const b = [this.mixer.box, this.prep.box, this.counter.box, this.bin.box, ...this.ovens.map((o) => o.box), ...this.tables.map((t) => t.box),
      ...this.sides.map((s) => s.box), ...this.fields.map((f) => f.box)];
    if (this.deliv) b.push(this.deliv.box);
    if (this.mill) b.push(this.mill.box);
    for (const st of [this.sauceM, this.barn, this.coop, this.store, this.rack, this.dairy]) if (st) b.push(st.box);
    if (this.has('floor2')) b.push([STAIR2.x, (STAIR2.z0 + STAIR2.z1) / 2, STAIR2.w, STAIR2.z1 - STAIR2.z0], this.lift.box);
    if (this.has('heater')) b.push([HEATER.x, HEATER.z, 0.9, 0.9]);
    if (this.has('parking')) b.push([BOOTH.x, BOOTH.z, 1.6, 1.2]); // chòi giữ xe
    if (this.has('bridge')) { // vách 2 bên cầu thang: người dưới đất không bước ngang lên cầu, chỉ lên từ chân cầu thang
      const B = this.br; const S = STAIRS; const zc = (B.z0 + B.z1) / 2; const xm = (S.wx[0] + S.wx[1]) / 2; const wl = S.wx[1] - S.wx[0];
      for (const k of [-1, 1]) b.push([xm, zc + k * (S.ww / 2 + 0.2), wl, 0.1], [(S.wx[1] + BUS_LANE.x0) / 2, k < 0 ? B.z0 - 0.2 : B.z1 + 0.2, BUS_LANE.x0 - S.wx[1], 0.1]);
      b.push([S.e[1] + 0.2, zc, 0.1, B.z1 - B.z0 + 2 * S.len], [S.e[0] - 0.2, B.z1 + S.len / 2, 0.1, S.len], [S.e[0] - 0.2, B.z0 - S.len / 2, 0.1, S.len]);
    }
    if (this.has('tunnel')) for (const [a, e] of [[TUNNEL.w[0], BUS_LANE.x0], [BUS_LANE.x1, TUNNEL.e[1]]]) for (const z of [TUNNEL.z0 - 0.15, TUNNEL.z1 + 0.15]) b.push([(a + e) / 2, z, e - a, 0.1]); // thành miệng hầm
    if (this.has('belt1')) b.push([BELT1.x, BK + this.kz, BELT1.len, 1]);
    if (this.has('mixer2')) b.push([K_X.mixer, BK2, 2.9, 1.8]);
    if (this.has('belt3')) b.push([BELT1.x, BK2, BELT1.len, 1]);
    if (this.has('prep2')) b.push([K_X.prep, BK2, 2.9, 1.7]);
    if (this.has('cashier2')) b.push([4.2, CZ, 3.2, 1]); // quầy nối dài
    if (this.has('cashier4')) b.push([6.75, CZ, 1.6, 1]); // quầy bán 4 nối tiếp
    if (this.has('stall') && this.map === 1) b.push([STALL.x, STALL.z, 2.4, 1.1]); // xe đẩy pizza Phố cổ + người bán
    if (this.has('busstop')) b.push([BUS_STOP.x + 0.4, BUS_STOP.z, 0.9, 2.4]); // mái chờ xe buýt
    if (this.has('tram')) b.push([TRAM_STOP.x + 0.7, TRAM_STOP.z, 1.2, 6]); // sân ga
    if (this.has('ferry')) { const L = this.lv('port'); b.push(L === 2 ? [FERRY.x - 1.8, FERRY.shore + 1.9, 1.8, 3.1] : L === 1 ? [FERRY.x - 2.3, FERRY.shore + 0.6, 0.9, 0.6] : [FERRY.x - 2.0, FERRY.shore + 0.9, 1, 0.7]); } // chòi vé / quầy vé / nhà ga cảng
    if (this.has('airport')) b.push([AIRPORT.x + 3.4, AIRPORT.z, 3.6, 7]); // nhà ga sân bay
    b.push([1, BELT2_Z - 0.1 + this.kz, 30, 1.6]); // dải sau bếp (băng chuyền 2 chạy ở đây)
    return b;
  }

  // ---------- tìm đường: A* trên lưới 0.5m ----------
  // Độ cao người đang đi: cầu đi bộ > 0 (bậc thang, mặt cầu), hầm đi bộ < 0, còn lại 0
  // Cầu đi bộ: nâng cấp 'bridgeW' mỗi cấp rộng thêm 0,75 m (0,15 m phía bắc, 0,6 m phía nam) → 1,8 m lên 3,3 m
  get br() { const l = this.lv('bridgeW'); return l ? { ...BRIDGE, z0: BRIDGE.z0 - 0.15 * l, z1: BRIDGE.z1 + 0.6 * l } : BRIDGE; }
  bridgeY(x, z) {
    const m = 0.3; // người đi lệch mép một chút vẫn coi là trên cầu
    if (this.has('tunnel') && z > TUNNEL.z0 - 0.1 && z < TUNNEL.z1 + 0.1 && x > TUNNEL.w[0] && x < TUNNEL.e[1]) return -TUNNEL.h * Math.min(1, (x - TUNNEL.w[0]) / (TUNNEL.w[1] - TUNNEL.w[0]), (TUNNEL.e[1] - x) / (TUNNEL.e[1] - TUNNEL.e[0]));
    if (!this.has('bridge')) return 0;
    const B = this.br; const S = STAIRS;
    if (x < S.wx[0] || x > S.e[1] + m) return 0;
    if (x < S.wx[1]) return Math.abs(z - (B.z0 + B.z1) / 2) < S.ww / 2 + m ? B.h * (x - S.wx[0]) / (S.wx[1] - S.wx[0]) : 0; // cầu thang phía tiệm
    if (z >= B.z0 - 0.1 && z <= B.z1 + 0.1) return B.h; // mặt cầu
    const d = z > B.z1 ? z - B.z1 : B.z0 - z; // 2 cầu thang phía bãi xe
    return x > S.e[0] - m && d < S.len ? B.h * (1 - d / S.len) : 0;
  }
  onBridge(a) { return Math.abs(this.bridgeY(a.x, a.z)) > 1; } // trên cầu hoặc dưới hầm: xe không phải dừng
  rebuildGrid() {
    const g = this.grid = { x0: -37, z0: -30, w: 190, h: 150 }; // x -37..57,5 (nông trại tới sân bay), z -30..44,5 (bờ sông tới phố dân cư)
    g.block = new Uint8Array(g.w * g.h); g.slow = new Uint8Array(g.w * g.h);
    this.solid = this.boxes();
    // Người chơi đi khắp bản đồ nên va thêm nhà dân / chung cư
    this.pSolid = [...this.solid, ...HOUSES.filter((h) => h.d <= this.districts).map((h) => (h.d === 3 ? [h.x, h.z, 3, 2.4] : [h.x, h.z, 2.4, 2]))];
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const x = g.x0 + i * 0.5; const z = g.z0 + j * 0.5;
      let no = !this.walkable(x, z);
      if (!no) for (const [bx, bz, w, d] of this.solid) if (Math.abs(x - bx) < w / 2 + 0.3 && Math.abs(z - bz) < d / 2 + 0.3) { no = true; break; }
      g.block[j * g.w + i] = no ? 1 : 0;
      g.slow[j * g.w + i] = !no && x > EAST_WALK.x1 && !SIDEWALKS.some(([a, b, c, d, need]) => this.has(need) && x >= a && x <= b && z >= c && z <= d) ? 1 : 0;
    }
    this.rebuildGrid2();
    for (const a of [...this.staff, ...this.customers]) a.goal = null;
  }
  cell(x, z, g = this.grid) {
    const ci = Math.max(0, Math.min(g.w - 1, Math.round((x - g.x0) * 2)));
    const cj = Math.max(0, Math.min(g.h - 1, Math.round((z - g.z0) * 2)));
    for (let r = 0; r < 6; r++) { // ô bị chặn → lấy ô trống gần nhất
      let best = -1; let bd = 1e9;
      for (let j = Math.max(0, cj - r); j <= Math.min(g.h - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(g.w - 1, ci + r); i++) {
        const k = j * g.w + i;
        if (g.block[k]) continue;
        const d = dist(g.x0 + i / 2, g.z0 + j / 2, x, z);
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) return best;
    }
    return cj * g.w + ci;
  }
  findPath(x, z, tx, tz, g = this.grid) {
    const s = this.cell(x, z, g); const e = this.cell(tx, tz, g);
    const N = g.w * g.h;
    const cost = g.cost ||= new Float32Array(N); const from = g.from ||= new Int32Array(N);
    cost.fill(1e9); from.fill(-1);
    const ex = e % g.w; const ez = (e / g.w) | 0;
    const h = (k) => Math.hypot((k % g.w) - ex, ((k / g.w) | 0) - ez);
    // hàng đợi ưu tiên (binary heap)
    const hf = [h(s)]; const hk = [s]; cost[s] = 0;
    const push = (f, k) => {
      let i = hf.length; hf.push(f); hk.push(k);
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hk[i] = hk[p]; i = p; }
      hf[i] = f; hk[i] = k;
    };
    const pop = () => {
      const k = hk[0]; const lf = hf.pop(); const lk = hk.pop();
      if (hf.length) {
        let i = 0; const n = hf.length;
        for (;;) {
          let c = 2 * i + 1; if (c >= n) break;
          if (c + 1 < n && hf[c + 1] < hf[c]) c++;
          if (hf[c] >= lf) break;
          hf[i] = hf[c]; hk[i] = hk[c]; i = c;
        }
        hf[i] = lf; hk[i] = lk;
      }
      return k;
    };
    while (hf.length) {
      const k = pop();
      if (k === e) break;
      const ci = k % g.w; const cj = (k / g.w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di; const j = cj + dj;
        if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
        const q = j * g.w + i;
        if (g.block[q] || (di && dj && (g.block[cj * g.w + i] || g.block[j * g.w + ci]))) continue;
        const c = cost[k] + (di && dj ? 1.414 : 1) * (g.slow[q] ? 3 : 1);
        if (c < cost[q] - 1e-4) { cost[q] = c; from[q] = k; push(c + h(q), q); }
      }
    }
    const pts = [];
    for (let k = e; k !== -1 && k !== s; k = from[k]) pts.push([g.x0 + (k % g.w) / 2, g.z0 + ((k / g.w) | 0) / 2]);
    pts.reverse();
    // Bỏ điểm thừa khi đi thẳng được, cho dáng đi tự nhiên
    const out = []; let cur = [x, z];
    for (let i = 0; i < pts.length;) {
      let j = pts.length - 1;
      while (j > i && !this.clear(cur, pts[j], g)) j--;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    out.push([tx, tz]);
    return out;
  }
  clear(a, b, g = this.grid) {
    const n = Math.ceil(dist(a[0], a[1], b[0], b[1]) / 0.2);
    const at = (x, z) => Math.round((z - g.z0) * 2) * g.w + Math.round((x - g.x0) * 2);
    const rough = g.slow[at(a[0], a[1])] || g.slow[at(b[0], b[1])]; // đang ở ngoài vỉa hè thì được đi tắt
    for (let i = 1; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n; const z = a[1] + (b[1] - a[1]) * i / n;
      const k = at(x, z);
      if (g.block[k] || (g.slow[k] && !rough)) return false; // đừng đi tắt rời vỉa hè
    }
    return true;
  }
  walk(a, x, z, dt) {
    const key = x + ',' + z;
    if (a.goal !== key) { a.goal = key; a.path = this.findPath(a.x, a.z, x, z, a.f === 2 ? this.grid2 : this.grid); }
    let left = this.speedOf(a) * dt;
    a.moving = false;
    while (a.path.length && left > 0) {
      const [px, pz] = a.path[0]; const d = dist(a.x, a.z, px, pz);
      if (d > 0.02) { a.dir = Math.atan2(px - a.x, pz - a.z); a.moving = true; }
      if (d <= left) { a.x = px; a.z = pz; left -= d; a.path.shift(); } else {
        a.x += (px - a.x) / d * left; a.z += (pz - a.z) / d * left; left = 0;
      }
    }
    return !a.path.length;
  }

  // ---------- chuyền đồ ----------
  // Bỏ xuống bàn/khay không giới hạn: mang tới bao nhiêu nhận bấy nhiêu. p.max chỉ là số món vẽ ra (view.js) và mức máy tự làm / tự chuyển tới
  give(a, p) { // người → chồng
    if (a.cd > 0 || !a.n || a.item !== p.item) return false;
    a.n--; p.n++; a.cd = HAND_CD;
    this.emit('move', { item: p.item, from: a, to: p, who: a });
    if (!a.n) a.item = null;
    return true;
  }
  take(a, p) { // chồng → người
    if (a.cd > 0 || p.n < 1 || a.n >= this.capOf(a) || (a.n && a.item !== p.item)) return false;
    p.n--; a.n++; a.item = p.item; a.cd = HAND_CD;
    this.emit('move', { item: p.item, from: p, to: a, who: a });
    return true;
  }
  cleanSeat(a, t) {
    if (a.cd > 0 || a.n >= this.capOf(a) || (a.n && a.item !== 'trash')) return false;
    const s = t.seats.find((q) => q.trash);
    if (!s) return false;
    s.trash = 0; a.n++; a.item = 'trash'; a.cd = HAND_CD * 1.6;
    this.emit('move', { item: 'trash', from: { x: s.x - s.dx * 0.6, y: 0.9, z: s.z - s.dz * 0.6, f: t.f }, to: a, who: a });
    return true;
  }
  // Mang món phụ tới đúng khách đang chờ món đó ở bàn t
  serveSide(a, t) {
    if (a.cd > 0 || !a.n || !DISH[a.item]) return false;
    const s = t.seats.find((q) => q.who && q.who.state === 'eat' && q.who.side === a.item && !q.who.sideOk);
    if (!s) return false;
    const c = s.who; a.n--; a.cd = HAND_CD * 2;
    this.emit('move', { item: a.item, from: a, to: { x: t.x + s.dx * 0.55, y: 0.88, z: t.z + s.dz * 0.55 }, who: a });
    if (!a.n) a.item = null;
    c.sideOk = true; c.mood = clamp(c.mood + 12, 0, 100); c.t += 2;
    // Phố đêm: ban đêm gà rán / đồ uống đi kèm pizza thành combo, giá ×1,4
    const combo = this.night && (c.side === 'drink' || c.side === 'chicken');
    const v = Math.round(this.sidePrice(c.side) * (combo ? 1.4 : 1));
    if (combo) this.emit('combo', { x: t.x, z: t.z });
    t.cash.n += v; this.income(v); this.count('side');
    this.emit('sale', { at: t.cash, v, mood: c.mood });
    return true;
  }
  sideOrders(item) {
    let n = 0;
    for (const t of this.tables) for (const s of t.seats) if (s.who && s.who.state === 'eat' && s.who.side === item && !s.who.sideOk) n++;
    return n;
  }
  dump(a, bin = a.f === 2 ? this.bin2 : this.bin) {
    if (a.cd > 0 || !a.n) return false;
    if (a.item === 'trash') { this.cleaned++; this.bs.cleaned++; }
    this.emit('move', { item: a.item, from: a, to: { x: bin.box[0], y: 1, z: bin.box[1], f: bin.f }, who: a });
    a.n--; a.cd = HAND_CD; if (!a.n) a.item = null;
    return true;
  }
  inZone(a, st) { return (a.f === 2) === (st.f === 2) && dist(a.x, a.z, st.zone.x, st.zone.z) < st.zone.r; }
  get stations() { return [this.mixer, ...(this.mixer2 ? [this.mixer2] : []), this.prep, ...(this.prep2 ? [this.prep2] : []), ...this.ovens, this.counter, ...this.sides, ...this.fields, ...[this.mill, this.deliv, this.sauceM, this.barn, this.dairy, this.coop, this.store, this.pallet, this.rack, this.lift, this.liftTop, this.grill].filter(Boolean)]; }

  // ---------- vòng lặp ----------
  update(dt, input = { x: 0, z: 0 }) {
    this.time += dt;
    this.updatePlayer(dt, input);
    this.updateStations(dt);
    this.updateCounter(dt);
    this.updateDelivery(dt);
    if (this.has('floor2')) this.updateF2(dt);
    for (const a of this.staff) { a.cd -= dt; this.updateStaff(a, dt); }
    for (const c of this.customers) this.updateCustomer(c, dt);
    this.customers = this.customers.filter((c) => !c.gone);
    this.updateTutorial();
    // Giờ cao điểm: khách đông gấp đôi trong ít phút
    if (this.tut >= 7) {
      if (this.rush > 0) { this.rush -= dt; if (this.rush <= 0) this.emit('rushEnd', {}); }
      else if ((this.rushT -= dt) <= 0) { this.rush = this.map === 1 ? 50 : 35; this.rushT = 140 + Math.random() * 80; this.emit('rush', {}); }
      this.updateEvents(dt);
      this.updateBig(dt);
      if (this.stockable) this.stockT = this.soldOut.length ? 0 : this.stockT + dt;
    }
    // Chi nhánh cũ gửi tiền về (Quản lý chuỗi)
    if (this.chainRate > 0) {
      this.chainAcc += this.chainRate * dt;
      if (this.chainAcc >= 1) { const v = Math.floor(this.chainAcc); this.chainAcc -= v; this.money += v; this.earned += v; }
    }
    // Giữ 5 sao liên tục
    this.star5T = this.stars >= 4.95 ? this.star5T + dt : 0;
    if (this.star5T > this.life.star5) this.life.star5 = this.star5T;
    if ((this.checkT -= dt) <= 0) { this.checkT = 0.5; this.checkProgress(); }
    if ((this.rateT += dt) >= 10) {
      const k = 60 / this.rateT; const st = this.stat;
      st.makeRate = st.makeRate * 0.6 + st.made * k * 0.4; st.sellRate = st.sellRate * 0.6 + st.sold * k * 0.4; st.made = 0; st.sold = 0;
      this.rate = this.rate * 0.7 + this.rateAcc / this.rateT * 0.3; this.rateAcc = 0; this.rateT = 0;
    }
  }

  updatePlayer(dt, input) {
    const p = this.player; p.cd -= dt;
    if (p.climb) { this.climbStep(p, dt); this.activePad = null; this.here.clear(); return; } // đang đi cầu thang: chờ lên tới nơi
    const m = Math.hypot(input.x, input.z);
    p.moving = m > 0.12;
    const ox0 = p.x; const oz0 = p.z;
    if (p.moving) {
      const k = Math.min(1, m) / m * this.speedOf(p) * dt;
      const nx = p.x + input.x * k; const nz = p.z + input.z * k;
      if (this.roam(nx, p.z)) p.x = nx;
      if (this.roam(p.x, nz)) p.z = nz;
      p.dir = Math.atan2(input.x, input.z); p.still = 0;
    } else p.still += dt;
    // Va chạm: đẩy ra khỏi đồ vật
    const solid = p.f === 2 ? this.solid2 : this.pSolid;
    for (const [bx, bz, w, d] of solid) {
      const ox = w / 2 + 0.32 - Math.abs(p.x - bx); const oz = d / 2 + 0.32 - Math.abs(p.z - bz);
      if (ox > 0 && oz > 0) {
        // Đẩy ra theo hướng gần nhất; hướng đó là tường thì đẩy theo hướng còn lại (vd. vừa mở ô sát tường mà đang đứng trên ô)
        const nx = p.x + (p.x < bx ? -ox : ox); const nz = p.z + (p.z < bz ? -oz : oz);
        if ((ox < oz && this.roam(nx, p.z)) || !this.roam(p.x, nz)) p.x = nx; else p.z = nz;
      }
    }
    if (!this.roam(p.x, p.z)) { p.x = ox0; p.z = oz0; }
    // Vẫn nằm trong đồ vật (vừa mở ô ngay chỗ đang đứng, kẹt giữa đồ và tường) → ra ô trống gần nhất
    if (solid.some(([bx, bz, w, d]) => Math.abs(p.x - bx) < w / 2 + 0.05 && Math.abs(p.z - bz) < d / 2 + 0.05)) {
      const g = p.f === 2 ? this.grid2 : this.grid; const k = this.cell(p.x, p.z, g);
      if (!g.block[k]) { p.x = g.x0 + (k % g.w) / 2; p.z = g.z0 + Math.floor(k / g.w) / 2; }
    }

    if (this.has('floor2')) this.portal(p);
    const bin = p.f === 2 ? this.bin2 : this.bin;
    // Phải dừng lại trong vòng tròn mới làm việc, đi ngang qua thì thôi
    this.here.clear();
    for (const st of [...this.stations, ...this.tables, this.bin, ...this.stations2]) {
      if (!this.inZone(p, st)) { this.dwell.delete(st); if (p.noTake === st) p.noTake = null; if (p.act && p.act.st === st) p.act = null; continue; }
      const d = (this.dwell.get(st) || 0) + dt; this.dwell.set(st, d);
      if (p.still >= STOP_T || d >= DWELL_T) this.here.add(st);
    }
    for (const st of this.stations) {
      if (!this.here.has(st)) continue;
      // Thùng lấy từ kho lạnh (để mang ra tủ đệm) thì không bỏ ngược vào kho
      if (!p.n) p.fromStore = false;
      const ins = st === this.store && p.fromStore ? [] : st.ins || (st.in ? [st.in] : []);
      // Cùng 1 ô có 2 việc (bỏ xuống rồi lấy lên): xong việc này nghỉ SWITCH_T giây mới sang việc kia
      const last = p.act && p.act.st === st ? p.act : null;
      const wait = (k) => last && last.k !== k && this.time - last.t < SWITCH_T;
      if (!wait('give') && ins.some((q) => this.give(p, q))) p.act = { st, k: 'give', t: this.time };
      // Trả lại: cầm đồ đúng loại trạm này làm ra mà không bỏ đi đâu được (vd tay đầy bột, bàn topping đầy) → đứng yên thì trả về khay.
      // Không áp dụng khi vừa lấy ở đây; đã trả thì không tự lấy lên lại cho tới khi bước ra khỏi vòng
      else if (st.out && p.n && p.item === st.out.item && p.still > 0.6 && !(last && last.k === 'take') && st.out.n < st.out.max && this.give(p, st.out)) {
        p.act = { st, k: 'back', t: this.time }; p.noTake = st;
      }
      else if (!wait('take') && p.noTake !== st && st.out && this.take(p, st.out)) {
        p.act = { st, k: 'take', t: this.time };
        p.fromStore = st === this.store || (st !== this.pallet && p.fromStore);
      }
    }
    // Biển báo đầu ruộng: đứng yên một chút để chọn cây trồng
    const sign = p.f !== 2 && this.fields.find((f) => dist(p.x, p.z, f.sign.x, f.sign.z) < 0.8);
    if (!sign) this.signAt = null;
    else if (p.still > 0.5 && this.signAt !== sign.id) { this.signAt = sign.id; this.emit('cropPick', { id: sign.id }); }
    for (const t of this.tables) if (this.here.has(t)) { if (!this.serveSide(p, t)) this.cleanSeat(p, t); }
    if (p.f === 2) this.playerF2(p);
    // Thùng rác: rác bỏ ngay; đồ còn dùng được (bột, bánh…) thì đứng ở thùng thêm 1 giây là bỏ hết đồ đang cầm
    if (!bin || !this.here.has(bin) || !p.n) p.binT = 0;
    else if (p.item === 'trash') this.dump(p);
    else if ((p.binT = (p.binT || 0) + dt) >= 1) { const n = p.n; for (let i = 0; i < n; i++) { p.cd = 0; this.dump(p); } p.binT = 0; this.emit('dumpAll', { n }); }
    // Cầm đồ mãi không bỏ xuống được đâu (để gợi ý thùng rác)
    p.holdT = p.n && p.n === p.lastN ? (p.holdT || 0) + dt : 0; p.lastN = p.n;

    // Nhặt tiền
    for (const c of this.cashPiles) {
      const near = (p.f === 2) === (c.f === 2) && dist(p.x, p.z, c.x, c.z) < 1.5;
      if (c.n <= 0 || !(near || this.has(c.f === 2 ? 'f2manager' : 'manager'))) { c.step = 0; continue; }
      c.step = c.step || Math.max(1, Math.ceil(c.n / 10));
      if ((c.t = (c.t || 0) - dt) > 0) continue;
      c.t = 0.04;
      const v = Math.min(c.n, c.step); c.n -= v; this.money += v;
      this.emit('coin', { from: { x: c.x, y: 0.4, z: c.z, f: c.f }, to: p, auto: !near }); // auto: Quản lý gom hộ từ xa → không kêu
    }

    // Trả tiền mở khoá
    this.activePad = null;
    for (const pad of this.openPads()) {
      if ((p.f === 2) !== (pad.f === 2) || dist(p.x, p.z, pad.at[0], pad.at[1]) > 1.05 || p.still < 0.25) continue;
      this.activePad = pad.id;
      const paid = this.paid[pad.id] || 0; const cost = this.costOf(pad);
      this.payAcc = (this.payAcc || 0) + Math.max(40, cost / 1.2) * dt;
      const v = Math.min(Math.floor(this.payAcc), this.money, cost - paid);
      this.payAcc = Math.min(1, this.payAcc - Math.floor(this.payAcc));
      if (v > 0) {
        this.money -= v; this.paid[pad.id] = paid + v;
        this.emit('pay', { from: p, to: { x: pad.at[0], y: 0, z: pad.at[1], f: pad.f } });
        if (this.paid[pad.id] >= cost) this.unlock(pad.id);
      }
      break;
    }
  }

  updateStations(dt) {
    const p = this.player; const { mixer, prep, mill } = this;
    // Ruộng lúa mì tự lớn, gặt sẵn lên xe
    for (const f of this.fields) {
      f.on = f.out.n < f.out.max;
      if (f.on && (f.t += dt * (1 + 0.25 * this.lv('farmSpd')) * (this.weather === 'rain' ? 1.5 : 1)) >= FIELD_T) { f.t = 0; f.out.n++; } // mưa: ruộng mọc nhanh hơn
    }
    // Cối xay: lúa → bột, chạy theo ống vào máy nhào
    if (mill) {
      mill.on = mill.in.n > 0 && mixer.in.n < mixer.in.max && !this.isFault('mill');
      if (mill.on && (mill.t += dt) >= 0.9) { mill.t = 0; mill.in.n--; mixer.in.n++; this.count('milled'); this.emit('made', { item: 'flour', at: mixer.in }); }
    }
    // Máy ép: cà chua → sốt; bò sữa: cỏ hoặc lúa → phô mai
    const P = this.sauceM;
    // Vườn cà chua nhỏ cạnh máy ép và bãi cỏ cạnh chuồng bò: tự ra chậm, đủ để không kẹt khi mới có 1 ruộng; muốn nhiều hơn thì trồng ở ruộng
    if (P && P.in.n < 2 && (P.grow = (P.grow || 0) + dt) >= 10) { P.grow = 0; P.in.n++; }
    if (this.barn && this.barn.ins[0].n < 2 && (this.barn.grow = (this.barn.grow || 0) + dt) >= 12) { this.barn.grow = 0; this.barn.ins[0].n++; }
    // Chuồng gà: gà tự đẻ chậm (1 rổ / 12 giây), cho ăn lúa mì thì đẻ nhanh (1 rổ / 2 giây, ăn 1 bao)
    const G = this.coop;
    if (G && G.out.n < G.out.max) {
      if (G.in.n > 0) { G.on = true; if ((G.t += dt) >= 2) { G.t = 0; G.in.n--; G.out.n++; this.emit('made', { item: 'egg', at: G.out }); } }
      else { G.on = false; if ((G.grow = (G.grow || 0) + dt) >= 12) { G.grow = 0; G.out.n++; } }
    } else if (G) G.on = false;
    if (P) { P.on = P.in.n > 0 && P.out.n < P.out.max; if (P.on && (P.t += dt) >= 1.6) { P.t = 0; P.in.n--; P.out.n++; this.emit('made', { item: 'sauce', at: P.out }); } }
    const B = this.barn;
    if (B) {
      const feed = B.ins[0].n >= B.ins[1].n ? B.ins[0] : B.ins[1];
      B.on = feed.n > 0 && B.out.n < B.out.max;
      if (B.on && (B.t += dt) >= (this.dairy ? 1.4 : 2.2)) { B.t = 0; feed.n--; B.out.n++; this.emit('made', { item: B.out.item, at: B.out }); }
    }
    // Máy làm phô mai: sữa → phô mai, chạy theo ống qua tường vào tủ đệm
    const D = this.dairy;
    if (D) {
      const q = this.rackPile('cheese');
      D.on = D.in.n > 0 && q.n < q.max;
      if (D.on && (D.t += dt) >= 1.0) { D.t = 0; D.in.n--; q.n++; this.emit('move', { item: 'cheese', from: { x: 1, y: 2.7, z: -9.2 + WZ }, to: q }); }
    }
    this.updateTruck(dt);
    // Nhào bột (có cối xay thì cần bột xay: 1 bao ra 3 phần bột, máy nhào 2 lấy chung bột từ ống)
    const mixAt = (m, auto) => {
      const flourOk = !mill || m.use > 0 || mixer.in.n > 0;
      const mix = (this.here.has(m) ? this.handWork : 0) + auto;
      m.on = mix > 0 && m.out.n < m.out.max && flourOk;
      m.starved = mix > 0 && !flourOk;
      if (m.on && (m.t += dt * mix) >= this.mixT) {
        m.t = 0; m.out.n++;
        if (mill) { if (m.use <= 0) { mixer.in.n--; m.use = 3; } m.use--; }
        this.emit('made', { item: 'dough', at: m.out });
      }
    };
    mixAt(mixer, this.has('mixerAuto') && !this.isFault('pipe') ? this.autoMix : 0);
    // Máy nhào 2 làm bột ra khay riêng; có băng chuyền thì chạy sang bàn topping 2, chưa có thì phải tự bưng
    if (this.mixer2) mixAt(this.mixer2, this.autoMix);
    // Phủ topping
    // Mỗi bàn topping có đầu bếp riêng (đầu bếp cấp cao làm nhanh hơn); người chơi đứng ở bàn nào thì phụ bàn đó
    const chefMul = (1 + 0.08 * this.lv('staff')) * (this.fork(4) === 'A' ? 1.5 : 1);
    const chefAt = (second) => this.staff.filter((a) => a.kind === 'chef' && a.ready && !!a.second === second).reduce((t, a) => t + this.staffBoost(a), 0) * chefMul;
    // Hết nguyên liệu cho mọi loại bánh thì chỉ bàn topping dừng; bánh đã phủ vẫn nướng và bán bình thường
    const canTop = this.menu.some((i) => this.skuOk(i));
    const topping = (st, cook) => {
      st.on = canTop && cook > 0 && st.in.n > 0 && st.out.n < st.out.max;
      if (st.on && (st.t += dt * cook * (1 + 0.18 * this.lv('prepSpd'))) >= 0.7) { st.t = 0; st.in.n--; st.out.n++; this.emit('made', { item: 'raw', at: st.out }); }
    };
    topping(prep, (this.here.has(prep) ? this.handWork : 0) + chefAt(false));
    if (this.prep2) topping(this.prep2, (this.here.has(this.prep2) ? this.handWork : 0) + chefAt(true));
    // Nướng
    // Khay lò luôn chứa hơn số bánh người chơi bưng được 2 cái (nâng Tay bưng nhiều thì khay to theo)
    const trayMin = this.capOf(this.player) + 2;
    for (const o of this.ovens) {
      o.in.max = Math.max(10, trayMin); o.out.max = Math.max(this.fork(2) === 'B' ? 20 : 12, trayMin);
      o.out.cols = o.out.max > 14 ? 2 : 1; o.in.cols = o.in.max > 14 ? 2 : 1; // khay lớn: xếp 2 cột cho đỡ cao
      o.on = o.in.n > 0 && o.out.n < o.out.max && !(o === this.ovens[0] && this.isFault('oven'));
      if (o.on && (o.t += dt) >= this.ovenTime) { o.t = 0; o.in.n--; o.out.n++; this.stat.made++; this.count('made'); this.emit('made', { item: 'pizza', at: o.out }); }
    }
    // Máy món phụ: phải có người đứng ở máy (người chơi hoặc phục vụ bàn) mới làm
    for (const s of this.sides) {
      s.manned = this.lv('sideAuto') > 0 || this.here.has(s) || this.staff.some((a) => a.kind === 'waiter' && a.at === s);
      // Chỉ làm khi còn khách gọi mà chưa có món (trừ phần đã làm sẵn và đang cầm trên tay)
      const held = [this.player, ...this.staff].reduce((n, a) => n + (a.item === s.id ? a.n : 0), 0);
      s.want = this.sideOrders(s.id) - s.out.n - held;
      s.on = s.manned && s.want > 0 && s.out.n < s.out.max;
      if (s.on && (s.t += dt * (1 + 0.25 * this.lv('machine')) * (this.fork(6) === 'B' ? 2 : 1)) >= s.dish.t) { s.t = 0; s.out.n++; }
    }
    // Băng chuyền
    if (this.has('belt1')) this.runBelt(this.belts.belt1, dt, mixer.out, () => prep.in, BELT1.from, () => BELT1.to);
    if (this.mixer2 && this.has('belt3')) {
      this.prepIn2 ||= pile('dough', 10, K_X.prep - 0.9, 0.95, BK2);
      this.runBelt(this.belts.belt3, dt, this.mixer2.out, () => this.prepIn2, BELT1.from, () => BELT1.to);
    }
    if (this.has('belt2')) {
      this.runBelt(this.belts.belt2, dt, prep.out, () => {
        const load = (o) => o.in.n + this.belts.belt2.filter((b) => b.to === o.in).length;
        return this.ovens.reduce((a, b) => (load(b) < load(a) ? b : a)).in;
      }, K_X.prep + 0.9, (to) => to.x);
    }
  }
  runBelt(items, dt, src, pick, x0, x1) {
    const v = BELT_V * (1 + 0.3 * this.lv('beltSpd'));
    for (const b of items) b.x = Math.min(x1(b.to), b.x + v * dt);
    const last = items[items.length - 1];
    if (src.n > 0 && (!last || last.x > x0 + 0.95)) {
      const to = pick();
      if (to.n + items.filter((b) => b.to === to).length < to.max) { src.n--; items.push({ item: src.item, x: x0, to }); }
    }
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      if (b.x >= x1(b.to) - 0.01 && b.to.n < b.to.max) { b.to.n++; items.splice(i--, 1); }
    }
  }

  updateCounter(dt) {
    // Khách vào xếp hàng: nhiều hay ít tuỳ ngoại thất, số sao và giờ cao điểm
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.queue.length < QUEUE_MAX) {
      this.spawnT = (2.4 + Math.random() * 1.6) / (this.attract * this.dineMult);
      // Có bãi giữ xe thì một nửa khách đi xe máy tới; bãi đầy hoặc ùn tắc thì khách đó đi quán khác
      let slot = null;
      if (this.lot && Math.random() < 0.5) {
        const free = this.isFault('lot') ? [] : this.lot.slots.filter((q) => !q.who);
        if (!free.length) { this.stat.lost++; return; }
        slot = free[Math.floor(Math.random() * free.length)];
      }
      const c = this.spawnCustomer(slot);
      if (c.vip && Math.random() < this.upChance(0.6)) this.goUp(c);
      if (this.critic && !c.vip) { this.critic = false; c.critic = true; c.togo = false; c.mood = clamp(this.moodBase - 5, 0, 100); this.emit('critic', { who: c }); }
      if (slot && this.has('guard')) { const fee = Math.round(2 * this.mult); this.lot.cash.n += fee; this.income(fee); this.emit('sale', { at: this.lot.cash, v: fee, mood: 70 }); }
    }
    this.updateRide(this.bus, dt); this.updateRide(this.tram, dt); this.updateRide(this.plane, dt); this.updateRide(this.ferry, dt);
    if (this.cars) this.updateCars(dt);
    // Khách chờ lâu thì bực, hết kiên nhẫn thì bỏ về
    const slow = this.tut < 7 ? 0.5 : 1;
    for (const c of this.queue) {
      c.wait += dt;
      // Đoàn khách du lịch kiên nhẫn hơn; nhà phê bình khắt khe (chờ ít hơn 25%)
      if (c.wait > (c.critic ? 6 : c.party ? 30 : 8) && !c.got) c.mood -= dt * 1.5 * slow * (c.vip ? 1.8 : c.critic ? 1.33 : c.party ? 0.4 : 1) * (1 - 0.15 * this.metaLv('patient')) * (c.togo && this.mastery(1) ? 0.7 : 1) * (this.fork(8) === 'B' ? 0.8 : 1);
      if (c.noSeat) c.mood -= dt * 3 * slow;
      c.mood = Math.max(0, c.mood);
      if (c.mood <= 0 && !c.got) {
        c.state = 'leave'; c.angry = true; c.ready = false; this.stat.lost++;
        this.queue.splice(this.queue.indexOf(c), 1); this.rateMood(c);
        if (c.critic) this.criticDone(c);
        this.emit('angry', { who: c });
        break;
      }
    }
    // Phục vụ khách đứng đầu ở từng quầy bán (mỗi quầy một người bán)
    const ct = this.counter; const lanes = this.lanes;
    if (!Array.isArray(ct.serveT)) ct.serveT = [0, 0, 0, 0];
    ct.manned = false; const done = [];
    for (let k = 0; k < lanes; k++) {
      const head = this.queue[k];
      const manned = (k === 0 && this.here.has(ct)) || this.staff.some((a) => a.kind === 'cashier' && a.lane === k && a.ready);
      if (k === 0) ct.manned = manned;
      ct.serveT[k] = (ct.serveT[k] || 0) - dt;
      if (!head || !head.ready) continue;
      if (head.got < head.want) {
        // Hết nguyên liệu không chặn quầy: bánh đã nướng xong vẫn bán (bàn topping mới là chỗ dừng)
        const lp = this.lanePile(k);
        if (manned && lp.n > 0 && ct.serveT[k] <= 0) {
          lp.n--; head.got++; head.n++; head.item = 'pizza'; ct.serveT[k] = 0.28 * 0.93 ** this.lv('staff') / (k === 0 && this.here.has(ct) ? 1 : this.staffBoost(this.staff.find((a) => a.kind === 'cashier' && a.lane === k))) / (this.fork(4) === 'A' && !(k === 0 && this.here.has(ct)) ? 1.5 : 1);
          this.emit('move', { item: 'pizza', from: lp, to: head, who: head });
          if (head.got === head.want) {
            if (head.wait < 10) head.mood = clamp(head.mood + 8, 0, 100); // được bán nhanh → vui
            const v = Math.round(this.sellSkus(head.skus || this.pickSkus(head.want), head) * (head.payMul || 1)); // xe ưu tiên trả thêm
            if (head.squad && head.wait < 30) { this.rating = Math.min(100, this.rating + 0.5); if (head.car && !head.car.praised) { head.car.praised = true; this.emit('squadOk', { kind: head.squad, who: head }); } }
            this.counterCash.n += v; this.income(v); this.served++; this.stat.sold += head.want; this.count('sold', head.want);
            if (head.vip) this.count('vip');
            if (head.party && this.party) this.party.pay += v;
            this.emit('sale', { at: this.counterCash, v, mood: head.mood });
          }
        }
        continue;
      }
      // Đã trả tiền: tìm chỗ ngồi; hết bàn lâu quá thì khách mang về
      let seat = null; let table = null;
      const tables = head.critic ? [...this.tables].sort((a, b) => a.seats.filter((q) => q.trash).length - b.seats.filter((q) => q.trash).length) : this.tables;
      if (!head.togo) for (const t of tables) { const s = t.seats.find((q) => !q.who && !q.trash); if (s) { seat = s; table = t; break; } }
      if (seat) { seat.who = head; head.seat = seat; head.table = table; head.state = 'toSeat'; }
      else if (head.togo || head.wait > 14) { head.state = 'leave'; this.rateMood(head); }
      else { head.noSeat = true; continue; }
      head.noSeat = false; head.ready = false; done.push(head);
    }
    for (const c of done) this.queue.splice(this.queue.indexOf(c), 1);
  }
  // Khách mới xếp hàng; party = khách đoàn du lịch (kiên nhẫn hơn, mua 1–2 bánh)
  addCustomer(x, z, party = false, plain = false) {
    const c = this.agent('customer', x, z);
    c.vip = !party && !plain && this.tut >= 7 && Math.random() < 0.06 * this.vipMult * (this.weekIs('vip') ? 1.5 : 1) * (this.fork(8) === 'A' ? 2 : 1); c.party = party;
    c.want = party ? 1 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * Math.min(4, 1 + this.tables.length / 2 + 0.5)) + (c.vip ? 2 : 0);
    c.skus = this.pickSkus(c.want);
    c.got = 0; c.state = 'queue'; c.togo = party ? Math.random() < 0.5 : Math.random() < 0.2; c.wait = 0; c.mood = clamp(this.moodBase - (c.vip ? 10 : 0) + (party ? 10 : 0), 0, 100);
    this.customers.push(c); this.queue.push(c);
    if (c.vip) this.emit('vip', { who: c });
    return c;
  }
  // Tiệm này đã mở hết ô/món và nâng hết (hoặc đủ tiền mở chi nhánh) → khuyên mở chi nhánh mới
  get maxedOut() {
    if (!PADS.every((p) => this.has(p.id) || onF2(p) || !inMap(p, this.map)) || !DISHES.every((d) => this.has(d.id) || !this.dishShown(d))) return false;
    if (this.branchReady && this.brandGain >= this.brandCap) return true;
    return this.branchReady || (UPGRADES.every((u) => u.tab === 'floor2' || this.upCost(u.id) == null || this.upLocked(u.id) || this.upHidden(u.id)) && this.crew.every((a) => this.staffCost(a) == null) && DECOR.every((d) => this.decor.has(d.id) || !this.decorShown(d)));
  }
  get lanes() { return 1 + (this.has('cashier2') ? 1 : 0) + (this.has('cashier3') ? 1 : 0) + (this.has('cashier4') && this.has('cashier3') ? 1 : 0); }
  newRide(kind) { const r = RIDES[kind]; return { kind, state: 'away', t: r.first, z: r.from ?? ROAD_N, drop: 0 }; }
  // Thời gian còn lại tới khi xe tới trạm (để hiện đồng hồ đếm ngược)
  rideEta(b) { if (!b) return null; const r = RIDES[b.kind]; return b.state === 'away' ? b.t + (r.stop.z - (r.from ?? ROAD_N)) / r.speed : b.state === 'come' ? (r.stop.z - b.z) / r.speed : 0; }
  // Tỷ lệ một hành khách ghé tiệm: không cho người chơi thấy, mỗi chuyến dao động ngẫu nhiên
  rideBase() {
    const ad = this.lv('stopAd'); const out = Math.min(0.15, Object.entries(OUTSIDE).reduce((n, [id, v]) => n + this.lv(id) * v, 0) * 0.3);
    const crowd = Math.max(0.15, 1 - this.queue.length / (QUEUE_MAX + 2)); // hàng dài quá thì ngại vào
    return { base: 0.22 + 0.06 * this.stars + 0.07 * ad + out + (this.mastery(0) ? 0.05 : 0), crowd, ad, out };
  }
  rideChance(b) { const r = this.rideBase(); return clamp(r.base * b.luck * r.crowd * (this.fork(8) === 'B' ? 1.3 : 1), 0.05, 0.92); }
  // Mức khách ghé cho người chơi xem (không lộ %): lv 0 Vắng, 1 Vừa, 2 Đông + tối đa 2 lý do. Tính lại mỗi khi xe tới trạm.
  rideMoodNow() {
    const { base, crowd, ad, out } = this.rideBase(); const p = base * crowd;
    const lv = p < 0.4 ? 0 : p < 0.6 ? 1 : 2;
    const bad = []; const good = [];
    if (crowd < 0.7) bad.push('Hàng đang dài');
    if (this.stars < 3) bad.push('Sao thấp'); else if (this.stars >= 4.2) good.push('Sao cao');
    if (ad >= 2) good.push('Quảng cáo ở trạm tốt'); else if (!ad && this.has('busstop')) bad.push('Chưa quảng cáo ở trạm');
    if (out >= 0.12) good.push('Mặt tiền đẹp'); else if (out < 0.05) bad.push('Mặt tiền còn đơn sơ');
    return { lv, why: (lv === 2 ? [...good, ...bad] : [...bad, ...good]).slice(0, 2) };
  }
  // Xe buýt / tàu điện: chạy dọc trục z, dừng ở trạm thả khách rồi đi tiếp
  updateRide(b, dt) {
    if (!b) return;
    const r = RIDES[b.kind]; const S = r.stop;
    // Có người phía trước đầu xe thì dừng chờ, không chạy xuyên qua
    const blocked = () => [this.player, ...this.staff, ...this.customers].some((a) => !this.onBridge(a) && Math.abs(a.x - S.road) < 1.5 && a.z > b.z + r.half - 0.6 && a.z < b.z + r.half + 3)
      || (b.kind === 'bus' && this.vehBlocked({ ref: b, x: S.road, z: b.z, hx: 0, hz: 1, half: r.half }));
    const ease = (d) => (!r.back && blocked() ? 0 : r.speed * dt * Math.min(1, d / 6 + 0.25));
    if (b.state === 'away') { if ((b.t -= dt) <= 0) { if (b.kind === 'bus' && this.laneBusy(S.road, ROAD_N - r.half - 2, ROAD_N + r.half + 2, b)) b.t = 0.5; else { b.state = 'come'; b.z = r.from ?? ROAD_N; } } } // đầu đường có xe thì chờ
    else if (b.state === 'come') {
      b.z = Math.min(S.z, b.z + ease(S.z - b.z));
      if (b.z >= S.z - 0.01) {
        b.state = 'stop'; b.t = 2.5; b.dropT = 0.4;
        b.drop = r.drop[0] + Math.floor(Math.random() * (r.drop[1] - r.drop[0] + 1)) + (b.kind === 'ferry' ? 3 * this.lv('port') : 0); // cảng lớn: tàu chở đông hơn
        b.luck = 0.6 + Math.random() * 0.8; // chuyến này đông khách ghé hay vắng: dao động, không cố định
        this.rideMood = { ...this.rideMoodNow(), at: this.time };
        this.emit(b.kind, {});
      }
    } else if (b.state === 'stop') {
      if (b.drop > 0 && (b.dropT -= dt) <= 0) {
        b.dropT = 0.3; b.drop--;
        const [x, z] = r.at();
        const want = Math.random() < this.rideChance(b) * (0.8 + Math.random() * 0.4) && this.queue.length < QUEUE_MAX + 1; // bếp làm có hạn: hàng dài hơn không bán thêm được, chỉ thêm người đứng chờ
        if (want) { const c = this.addCustomer(x, z); if (!c.vip && this.tut >= 7 && Math.random() < (r.vip - 0.06 + (b.kind === 'ferry' ? 0.03 * this.lv('port') : 0)) * this.vipMult * (this.weekIs('vip') ? 1.5 : 1) * (this.fork(8) === 'A' ? 2 : 1)) { c.vip = true; c.want += 2; this.emit('vip', { who: c }); }
          if (Math.random() < this.upChance(c.vip ? 0.7 : 0.35)) this.goUp(c); } // khách xuống tàu, xe: một phần lên thẳng tầng 2
        else { // đi thẳng, không ghé tiệm
          const c = this.agent('customer', x, z); c.state = 'leave'; c.passer = true; c.mood = 60;
          c.exit = r.out[Math.floor(Math.random() * r.out.length)]; this.customers.push(c);
        }
      }
      if (!b.drop && (b.t -= dt) <= 0) b.state = 'go';
    } else if (b.state === 'go') {
      if (r.back) b.z -= r.speed * dt * Math.min(1, (S.z - b.z) / 6 + 0.25); else b.z += ease(b.z - S.z); // tàu quay ra hướng cũ
      if (b.z > ROAD_S || b.z < (r.from ?? ROAD_N) - 1) { b.state = 'away'; b.t = (r.wait[0] + Math.random() * (r.wait[1] - r.wait[0])) * (b.kind === 'ferry' ? 0.85 ** this.lv('port') : 1); } // cảng lớn: tàu ghé dày hơn
    }
  }
  income(v) { this.earned += v; this.earnedHere += v; this.rateAcc += v; }
  // ---------- bãi đỗ ô tô ----------
  // Ô tô khách: 2–4 người một xe, tới khi hàng chờ còn chỗ. Xe ưu tiên: mỗi 70–110 giây một xe, mua mang đi.
  updateCars(dt) {
    const C = this.cars;
    if ((C.carT -= dt) <= 0) {
      C.carT = (7 + Math.random() * 5) / this.attract;
      const free = C.slots.filter((q) => !q.sq && q.state === 'free'); const n = 2 + Math.floor(Math.random() * 3);
      if (free.length && (this.queue.length + n <= QUEUE_MAX + 2 || (this.f2Open && this.freeSeats2.length >= n + 2)) && !this.carSpawnBusy()) Object.assign(free[Math.floor(Math.random() * free.length)], { state: 'in', t: 0, d: 0, n, kind: 'car', col: Math.floor(Math.random() * 6) });
    }
    const S = C.slots[0];
    if (this.tut >= 7 && (C.sqT -= dt) <= 0) {
      C.sqT = 70 + Math.random() * 40;
      const kind = ['police', 'fire', 'medic'][Math.floor(Math.random() * 3)];
      if (S.state === 'free' && !this.carSpawnBusy()) { Object.assign(S, { state: 'in', t: 0, d: 0, n: SQUADS[kind].n, kind, praised: false }); this.emit('squad', { kind }); } else if (S.state === 'free') C.sqT = 1;
    }
    for (const q of C.slots) {
      // Xe chạy theo đường (carPath), đúng làn; có xe phía trước / xe chắn ngang thì dừng chờ như xe buýt, xe tải
      if (q.state === 'in' || q.state === 'out') {
        const P = this.carPath(q); const left = P.len - (q.d || 0);
        const v = 10 * (q.state === 'in' ? Math.min(1, left / 4 + 0.3) : Math.min(1, (q.d || 0) / 4 + 0.3));
        const p = this.carPos(q); if (!this.vehBlocked({ ref: q, x: p.x, z: p.z, hx: p.hx, hz: p.hz, half: 1.6 })) q.d = Math.min(P.len, (q.d || 0) + v * dt);
        q.t = q.d >= P.len ? CARPARK.drive : 0;
      }
      if (q.state === 'in' && q.t >= CARPARK.drive) { // đỗ xong: mọi người xuống xe đi vào tiệm
        q.state = 'park';
        // Cả xe cùng lên tầng 2 (hoặc quầy tầng 1 đang quá đông mà tầng 2 còn bàn)
        const up = q.kind === 'car' && this.f2Open && this.freeSeats2.length >= q.n && (this.queue.length + q.n > QUEUE_MAX + 2 || Math.random() < this.upChance(0.5));
        for (let k = 0; k < q.n; k++) {
          const c = this.addCustomer(q.x + (k - (q.n - 1) / 2) * 0.5, q.a, false, q.kind !== 'car'); // xuống xe ra đường nội bộ
          c.car = q; q.who.push(c);
          if (up) this.goUp(c);
          if (q.kind !== 'car') { const sq = SQUADS[q.kind]; c.squad = q.kind; c.togo = true; c.want = 1 + Math.floor(Math.random() * 2); c.skus = this.pickSkus(c.want); c.mood = clamp(c.mood + 15, 0, 100); c.payMul = sq.pay; }
        }
        if (this.has('guard')) { const fee = Math.round((q.kind === 'car' ? 5 : 0) * this.mult); if (fee) { this.lot.cash.n += fee; this.income(fee); this.emit('sale', { at: this.lot.cash, v: fee, mood: 70 }); } }
      } else if (q.state === 'park' && q.who.every((c) => c.gone) && !this.aisleBusy(q)) { q.state = 'out'; q.t = 0; q.d = 0; q.who = []; } // đường nội bộ trước chỗ đỗ có xe thì chờ rồi mới ra
      else if (q.state === 'out' && q.t >= CARPARK.drive) q.state = 'free';
    }
  }
  // Đường ô tô: tới từ phía nam theo làn bắc (LANE_N, đi lên), rẽ phải vào đường nội bộ, vào chỗ;
  // về: ra đường nội bộ, rẽ trái sang làn nam (LANE_S), chạy xuống phía nam
  carPath(q) {
    const A = q.a ?? CARPARK.aisle; // mỗi hàng có đường nội bộ riêng (CAR_ROWS)
    // đường nội bộ 2 chiều: xe vào (đi sang phải, +x) chạy nửa nam, xe ra (sang trái) chạy nửa bắc → không đâm đầu nhau
    const pts = q.state === 'in' ? [[LANE_N, ROAD_S], [LANE_N, A + 0.95], [q.x, A + 0.95], [q.x, q.z]] : [[q.x, q.z], [q.x, A - 0.95], [LANE_S, A - 0.95], [LANE_S, ROAD_S]];
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, len };
  }
  carPos(q) {
    if (q.state !== 'in' && q.state !== 'out') return { x: q.x, z: q.z, hx: 0, hz: q.z > (q.a ?? CARPARK.aisle) ? 1 : -1 }; // đầu xe quay ra phía trong chỗ đỗ
    const { pts } = this.carPath(q); let d = q.d || 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1]; const [bx, bz] = pts[i]; const l = Math.hypot(bx - ax, bz - az);
      if (d <= l || i === pts.length - 1) { const u = l ? Math.min(1, d / l) : 1; return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, hx: (bx - ax) / (l || 1), hz: (bz - az) / (l || 1) }; }
      d -= l;
    }
  }
  aisleBusy(q) { return this.cars.slots.some((o) => o !== q && (o.state === 'in' || o.state === 'out') && (() => { const p = this.carPos(o); const A = q.a ?? CARPARK.aisle; return Math.abs(p.z - A) < 3 && Math.abs(p.x - q.x) < 3.8; })()); }
  carSpawnBusy() { return this.laneBusy(LANE_N, ROAD_S - 5, ROAD_S + 5); } // đầu đường phía nam có xe thì chờ
  spawnCustomer(slot, party = false) {
    const c = this.addCustomer(slot ? slot.x : DOOR.x, slot ? slot.z + 1.2 : DOOR.inZ, party); // xuống xe ở lối đi giữa 2 hàng
    if (slot) { slot.who = c; c.slot = slot; }
    return c;
  }
  // Khu dân cư
  get districts() { return (this.has('homes1') ? 1 : 0) + (this.has('homes2') ? 1 : 0) + (this.has('homes3') ? 1 : 0); }
  get lunch() { return this.has('homes3') && this.time % LUNCH.every < LUNCH.len; }
  homePay(h) { return h.d === 3 ? 1.9 : h.d === 2 ? 1.6 : 1.25; }
  get homes() { const n = this.districts; return HOUSES.map((h, i) => (h.d <= n ? i : -1)).filter((i) => i >= 0); }
  get regulars() { return this.homes.filter((i) => this.love[i] >= 3).length; } // số nhà khách quen (từ 3 tim)
  // Chọn nhà đặt đơn: nhà nhiều tim đặt thường hơn, nhà đang giận / đang có đơn hẹn thì bỏ qua
  pickHouse() {
    const hs = this.homes.filter((i) => this.mad[i] <= 0 && !(this.book && this.book.house === i)); if (!hs.length) return -1;
    const w = (i) => (1 + 0.6 * this.love[i]) * (HOUSES[i].d === 3 && this.lunch ? 8 : 1); let r = Math.random() * hs.reduce((s, i) => s + w(i), 0);
    return hs.find((i) => (r -= w(i)) < 0) ?? hs[0];
  }
  homeLove(i, k) {
    if (i < 0 || !HOUSES[i]) return;
    const was = this.love[i]; this.love[i] = clamp(was + k, 0, 5);
    if (k > 0 && was < 3 && this.love[i] >= 3) this.emit('regular', { house: i });
    if (k < 0) { this.mad[i] = 90; this.emit('homeMad', { house: i }); }
  }
  // Đường xe tới nhà: ra đường lớn, xuống đường ngang, tới cửa. Drone bay thẳng, nhanh gấp 2,2.
  routeTo(b, h) {
    const door = [h.x, h.z < STREET.z ? STREET.z - STREET.w / 2 - 1 : STREET.z + STREET.w / 2 + 1]; // giữa vỉa hè trước cửa nhà
    const v = 125 / this.tripTime; // tốc độ xe (một chuyến quy ước 125 m)
    if (b.drone) { const s = [DRONE_DOCK.x, DRONE_DOCK.z]; return { pts: [s, door], T: 2 * dist(s[0], s[1], door[0], door[1]) / (v * 2.2) + 1 }; }
    const p = BIKE_AT(b.i);
    const pts = [p, [STREET.road, p[1]], [STREET.road, STREET.z - STREET.lane], [h.x, STREET.z - STREET.lane], door]; // đi làn trên, về làn dưới
    let L = 0; for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    return { pts, T: (2 * L) / v + 1 };
  }
  get maxOrders() { return (this.fork(3) === 'B' ? 5 : 3) + this.districts + (this.has('drone') ? 2 : 0); }
  get fixTime() { return this.metaLv('fixer') ? 1 : 2; } // giây đứng trong vòng để sửa sự cố
  isFault(k) { return !!this.fault && this.fault.k === k; }
  get faultInfo() { return this.fault ? { ...FAULTS[this.fault.k], ...this.fault } : null; }

  // ---------- sự kiện động ----------
  updateEvents(dt) {
    const lvOk = this.shopLv >= 2;
    // Đoàn khách du lịch / đơn tiệc: báo trước 15 giây, 90 giây để làm xong
    const P = this.party;
    if (!P && this.shopLv >= 3 && (this.partyT -= dt) <= 15) {
      const bus = !this.deliv || Math.random() < 0.55;
      const yacht = bus && this.map === 2;
      this.party = { state: 'warn', t: 15, bus, yacht, pay: 0 };
      this.emit('partyWarn', { bus, yacht });
    } else if (P && P.state === 'warn' && (P.t -= dt) <= 0) {
      Object.assign(P, { state: 'on', t: 90 });
      if (P.bus) {
        const n = Math.min(8, 3 + this.shopLv + Math.floor(Math.random() * 2));
        P.members = [];
        // Bãi biển: du thuyền cập bến, 8–10 khách VIP đi bộ lên tiệm
        if (P.yacht) { for (let i = 0; i < 8 + Math.floor(Math.random() * 3); i++) { const c = this.addCustomer(17.4, -23.6 - Math.random() * 0.5, true); c.vip = true; c.want += 1; c.skus = this.pickSkus(c.want); P.members.push(c); } }
        else for (let i = 0; i < n; i++) P.members.push(this.spawnCustomer(null, true));
        P.need = P.members.reduce((a, c) => a + c.want, 0);
      } else {
        const n = 10 + Math.floor(Math.random() * 4);
        P.order = { n, age: 0, big: true, skus: this.pickSkus(n) }; P.need = n;
        this.deliv.orders.unshift(P.order);
      }
      this.emit('partyStart', { bus: P.bus, yacht: P.yacht });
    } else if (P && P.state === 'on') {
      P.t -= dt;
      if (P.bus) {
        P.got = P.members.reduce((a, c) => a + c.got, 0);
        if (P.members.every((c) => c.got >= c.want)) this.partyEnd(true, Math.round(P.pay * 1.5 + 20 * this.shopLv * this.mult));
        else if (P.members.every((c) => c.angry || c.got >= c.want || c.gone)) this.partyEnd(false);
      } else P.got = Math.min(P.need, this.deliv ? this.deliv.in.n : 0);
      if (this.party && P.t <= 0) this.partyEnd(false);
    }
    // Nhà phê bình ẩm thực: chỉ tới khi tiệm từ 3.5 sao
    if (!this.critic && this.stars >= 3.5 && !this.customers.some((c) => c.critic) && (this.criticT -= dt) <= 0) {
      this.critic = true; this.criticT = 150 + Math.random() * 110;
    }
    if (this.press > 0 && (this.press -= dt) <= 0) this.emit('pressEnd', {});
    // Sự cố nhẹ: người chơi đứng vào vòng tròn 2 giây để sửa, bỏ mặc 60 giây thì tự hết (không có thưởng)
    if (!this.fault && lvOk && (this.faultT -= dt) <= 0) {
      this.faultT = (240 + Math.random() * 60) * (1 + 0.3 * this.metaLv('steady'));
      const ks = Object.keys(FAULTS).filter((k) => !FAULTS[k].need || this.has(FAULTS[k].need));
      const k = ks[Math.floor(Math.random() * ks.length)];
      this.fault = { k, x: FAULTS[k].at[0], z: FAULTS[k].at[1], t: 0, life: 60 };
      this.emit('fault', { k, name: FAULTS[k].name });
    } else if (this.fault) {
      const f = this.fault; const p = this.player;
      if (p.f !== 2 && dist(p.x, p.z, f.x, f.z) < 1.1) f.t += dt; else f.t = Math.max(0, f.t - dt);
      if (f.t >= this.fixTime) {
        const v = Math.round((15 + 15 * this.shopLv) * this.mult * (this.metaLv('fixer') ? 1.5 : 1));
        this.fault = null; this.count('fix'); this.reward(v, 'Sửa xong: ' + FAULTS[f.k].name);
        this.emit('fixed', { x: f.x, z: f.z, v });
      } else if ((f.life -= dt) <= 0) { this.fault = null; this.emit('fixAuto', {}); }
    }
    // Thời tiết: trời đẹp ↔ nắng / mưa
    if ((this.weatherT -= dt) <= 0) {
      // Hết trời thường: 20% mưa (ngắn hơn), 40% nắng, còn lại vẫn trời thường (trước 50% mưa → mưa quá nhiều)
      const r = Math.random();
      if (this.weather === 'normal' && lvOk && r < 0.6) { this.weather = r < 0.2 ? 'rain' : 'sun'; this.weatherT = this.weather === 'rain' ? 40 + Math.random() * 30 : 60 + Math.random() * 40; }
      else { this.weather = 'normal'; this.weatherT = 100 + Math.random() * 50; }
      this.emit('weather', { w: this.weather });
    }
  }
  partyEnd(ok, bonus = 0) {
    const P = this.party; if (!P) return;
    this.party = null; this.partyT = (180 + Math.random() * 60) * (this.map === 1 ? 0.75 : 1); // Phố cổ: khách du lịch tới dày hơn
    // Hết giờ: khách đoàn chưa được bán thì lên xe đi tiếp, không bực, không đánh giá
    if (P.members) for (const c of P.members) {
      c.party = false;
      if (!ok && c.state === 'queue' && !c.got) { c.state = 'leave'; c.ready = false; c.quiet = true; this.queue.splice(this.queue.indexOf(c), 1); }
    }
    if (ok) { this.count('party'); if (bonus > 0) this.reward(bonus, P.bus ? 'Phục vụ kịp đoàn khách' : 'Giao kịp đơn tiệc'); }
    this.emit(ok ? 'partyWin' : 'partyFail', { bus: P.bus });
  }
  criticDone(c) {
    if (c.mood >= 80 && !c.angry) { this.count('critic'); this.press = 60; this.emit('press', { who: c }); }
    else this.emit('criticBad', { who: c });
  }
  // Mỗi khách ra về để lại đánh giá; khách VIP nặng ký hơn
  rateMood(c) { if (this.tut >= 7) this.rating += (c.mood - this.rating) * (c.vip || c.critic ? 0.12 : c.party ? 0.02 : 0.04); }

  updateDelivery(dt) {
    const d = this.deliv; if (!d) return;
    if ((d.orderT -= dt) <= 0 && d.orders.filter((q) => !q.big).length < this.maxOrders) {
      const house = this.homes.length ? this.pickHouse() : -1;
      const n = house >= 0 && HOUSES[house].d === 3 ? 8 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4) + Math.min(2, this.districts); // chung cư: đơn 8–10 bánh
      d.orders.push({ n, age: 0, skus: this.pickSkus(n), house });
      d.orderT = (12 + Math.random() * 10) / Math.sqrt(this.attract) / (this.weather === 'rain' ? 2 : 1) / (this.night ? 1.5 : 1) / (1 + 0.35 * this.districts + (this.has('drone') ? 0.5 : 0)) / (1 + 0.08 * this.regulars) / (this.lunch ? 2.2 : 1);
    }
    if (this.lunch !== !!this.lunchOn) { this.lunchOn = this.lunch; if (this.lunchOn) this.emit('lunch', {}); }
    for (let i = 0; i < this.mad.length; i++) if (this.mad[i] > 0) this.mad[i] -= dt;
    this.updateBooking(dt);
    for (const o of d.orders) o.age += dt;
    // Đơn tiệc quá 90 giây thì thành đơn thường (mất thưởng, không bị trừ sao)
    for (const o of d.orders) if (o.big && o.age > 90) { o.big = false; o.age = 0; if (this.party && this.party.order === o) this.partyEnd(false); }
    if (d.orders.length && !d.orders[0].big && d.orders[0].age > 120) { const lost = d.orders.shift(); this.homeLove(lost.house, -2); this.rating = Math.max(0, this.rating - 1); this.emit('orderLost', {}); }
    const o = d.orders[0]; const bike = d.bikes.find((b) => b.state === 'park' && !b.drone) || (o && o.n < 8 ? d.bikes.find((b) => b.state === 'park') : null); // drone không chở đơn to
    if (o && bike && d.in.n >= o.n + (this.book && !this.book.out && this.book.due - this.time < 40 ? this.book.n : 0)) {
      d.in.n -= o.n; d.orders.shift();
      const pay = Math.round(this.sellSkus(o.skus || this.pickSkus(o.n)) * 1.5 * (o.age < 40 ? 1.2 : 1) * (this.weather === 'rain' ? 1.3 : 1));
      const h = HOUSES[o.house];
      Object.assign(bike, { state: 'out', t: 0, T: this.tripTime, n: o.n, pay, fast: o.age < 40, big: o.big, house: h ? o.house : -1, route: null });
      if (h) { const r = this.routeTo(bike, h); bike.route = r.pts; bike.T = r.T; bike.pay = Math.round(pay * this.homePay(h) * (1 + 0.06 * this.love[o.house])); bike.late = o.age > 60; } // khách quen boa thêm
      if (o.big && this.party && this.party.order === o) { bike.pay = Math.round(o.n * this.price * 2.5); this.partyEnd(true, Math.round(bike.pay * 0.4)); }
      for (let i = 0; i < o.n; i++) this.emit('move', { item: 'pizza', from: { x: d.in.x, y: 1.1, z: d.in.z }, to: { x: BIKE_AT(bike.i)[0], y: 0.9, z: BIKE_AT(bike.i)[1] } });
      this.emit('bike', { bike });
    }
    for (const b of d.bikes) {
      if (b.state !== 'out') continue;
      if (!b.drone) { const p = this.bikePos(b); if (this.vehBlocked({ ref: b, x: p.x, z: p.z, hx: p.hx, hz: p.hz, half: 0.7 })) continue; } // có xe phía trước thì chờ
      if ((b.t += dt) < b.T) continue;
      b.state = 'park'; d.cash.n += b.pay; this.income(b.pay); this.served++; this.stat.sold += b.n; this.count('sold', b.n); this.count('deliv');
      if (b.fast) this.count('fast');
      if (b.book) { this.homeLove(b.house, b.onTime ? 1 : -1); if (b.onTime) this.emit('bookOk', { v: b.pay }); b.book = false; }
      else if (b.house >= 0) { if (b.late) this.homeLove(b.house, -2); else if (b.fast) this.homeLove(b.house, 1); }
      b.late = false;
      this.emit('sale', { at: d.cash, v: b.pay, mood: 80 });
    }
  }

  // Đơn hẹn giờ: 1 nhà đặt trước N bánh nhận vào giờ cố định. Xe tự đi khi tới lúc (cần đủ bánh ở quầy giao); tới đúng giờ thưởng ×2
  updateBooking(dt) {
    const d = this.deliv; const B = this.book;
    if (!B) {
      if (this.districts && this.tut >= 7 && (this.bookT -= dt) <= 0) {
        this.bookT = 100 + Math.random() * 60; const house = this.pickHouse(); if (house < 0) return;
        const n = 4 + Math.floor(Math.random() * 3);
        this.book = { house, n, due: this.time + 75 + Math.random() * 30, skus: this.pickSkus(n), out: false };
        this.emit('book', { n, s: Math.round(this.book.due - this.time) });
      }
      return;
    }
    if (B.out) return;
    const h = HOUSES[B.house]; const bike = d.bikes.find((b) => b.state === 'park' && !b.drone) || d.bikes.find((b) => b.state === 'park');
    if (this.time > B.due + 10) { this.book = null; this.homeLove(B.house, -2); this.rating = Math.max(0, this.rating - 1); this.emit('bookLost', {}); return; }
    if (!bike || d.in.n < B.n) return;
    const r = this.routeTo(bike, h);
    if (this.time + r.T / 2 < B.due - 12) return; // chưa tới lúc đi
    d.in.n -= B.n; B.out = true;
    const onTime = this.time + r.T / 2 <= B.due + 10;
    const pay = Math.round(this.sellSkus(B.skus) * 1.5 * this.homePay(h) * (onTime ? 2 : 1) * (1 + 0.06 * this.love[B.house]));
    Object.assign(bike, { state: 'out', t: 0, T: r.T, route: r.pts, n: B.n, pay, fast: false, big: false, house: B.house, book: true, onTime, late: false });
    for (let i = 0; i < B.n; i++) this.emit('move', { item: 'pizza', from: { x: d.in.x, y: 1.1, z: d.in.z }, to: { x: BIKE_AT(bike.i)[0], y: 0.9, z: BIKE_AT(bike.i)[1] } });
    this.emit('bike', { bike });
    this.book = null;
  }

  updateCustomer(c, dt) {
    if (c.climb) { this.climbStep(c, dt); return; }
    if (c.up2) { this.updateVip(c, dt); return; }
    if (c.state === 'queue') {
      const i = this.queue.indexOf(c); const n = this.lanes;
      const x = i < n ? LANE_X[i] : LANE_X[n - 1] + (i - n + 1) * 1.15;
      const ok = this.walk(c, x, DOOR.inZ, dt);
      if (ok) c.dir = i < n ? Math.PI : -Math.PI / 2;
      c.ready = ok && i < n;
    } else if (c.state === 'toSeat') {
      if (this.walk(c, c.seat.x, c.seat.z, dt)) {
        c.state = 'eat'; c.moving = false; c.dir = Math.atan2(-c.seat.dx, -c.seat.dz);
        c.seat.food = c.n; c.ate = c.n; c.n = 0; c.item = null; c.t = (4 + c.ate * 1.4) * (this.night ? 1.4 : 1);
        c.mood = clamp(c.mood - (c.critic ? 40 : 10) * c.table.seats.filter((s) => s.trash).length, 0, 100); // bàn bẩn → bực
        const menu = this.sides.map((s) => s.id);
        const want = c.critic ? 1 : (0.3 + 0.12 * menu.length) * (this.fork(3) === 'A' ? 1.5 : 1) * (this.fork(6) === 'B' ? 1.3 : 1);
        // Bãi biển khách thích kem, Phố đêm ban đêm thích gà rán + đồ uống
        const fav = (id) => (this.map === 2 && (id === 'icecream' || id === 'fruitice' || id === 'smoothie')) || (this.night && (id === 'chicken' || id === 'drink' || id === 'skewer')) || (this.map === 4 && id === 'pumpkin') ? 2.5 : 1;
        if (menu.length && Math.random() < want) { let r = Math.random() * menu.reduce((s, id) => s + fav(id), 0); c.side = menu.find((id) => (r -= fav(id)) < 0) || menu[0]; c.sideT = (c.critic ? 14 : 18) + (this.fork(6) === 'A' ? 8 : 0); c.sideOk = false; }
      }
    } else if (c.state === 'eat') {
      if (c.side && !c.sideOk && (c.sideT -= dt) <= 0) { c.side = null; c.mood = clamp(c.mood - 20, 0, 100); }
      if ((c.t -= dt) <= 0 && !(c.side && !c.sideOk)) {
        // Tiền boa theo độ vui: vui thì boa nhiều trên mỗi bánh
        const tip = Math.ceil(c.ate * this.price * (0.05 + 0.55 * c.mood / 100) * (c.vip ? 3 * (this.mastery(2) ? 1.1 : 1) * (this.has('vip') ? 1.4 : 1) : 1) * this.tipMult);
        c.table.cash.n += tip; this.income(tip);
        this.emit('tip', { at: c.table.cash, v: tip, mood: c.mood, who: c });
        this.rateMood(c);
        if (c.critic) this.criticDone(c);
        c.seat.food = 0; c.seat.trash = 1; c.seat.who = null; c.state = 'leave';
      }
    } else {
      // Ra về: đi xe thì quay lại bãi lấy xe
      const [x, z] = c.exit ? c.exit : c.car ? [c.car.x, c.car.a] : c.slot ? [c.slot.x, c.slot.z + 1.2] : [DOOR.x, DOOR.outZ];
      if (this.walk(c, x, z, dt)) { c.gone = true; if (c.slot) c.slot.who = null; }
    }
  }

  updateStaff(a, dt) {
    a.moving = false;
    if (a.f === 2) { this.staffF2(a, dt); return; }
    // Nhân viên đa năng: thu ngân hết khách thì ra dọn bàn
    if (a.kind === 'cashier' && this.fork(4) === 'B') {
      const dirty = this.tables.some((t) => t.seats.some((q) => q.trash));
      if (a.helping || (!this.queue.length && dirty && !this.here.has(this.counter))) {
        a.helping = true; a.ready = false; a.busy = false;
        if (this.queue.length && !a.n) { a.helping = false; a.state = null; a.target = null; } else { this.cleanerStep(a, dt); if (!a.n && !dirty) a.helping = false; return; }
      }
    }
    if (a.kind === 'chef' && a.second && this.prep2) { this.chef2Step(a, dt); return; }
    if (a.kind === 'cashier' || a.kind === 'chef' || a.kind === 'guard') {
      a.ready = this.walk(a, a.home[0], a.home[1], dt);
      if (a.ready) a.dir = a.kind === 'chef' ? Math.PI : 0;
      a.busy = a.ready && (a.kind === 'chef' ? this.prep.on : a.kind === 'cashier' && this.lanePile(a.lane || 0).n > 0);
      return;
    }
    if (a.kind === 'runner') { this.runnerStep(a, dt); return; }
    if (a.kind === 'stocker') { this.stockerStep(a, dt); return; }
    if (a.kind === 'waiter') this.waiterStep(a, dt);
    else if (a.kind === 'farmer') this.farmerStep(a, dt);
    else this.cleanerStep(a, dt);
  }
  // Chồng bánh của từng quầy bán đang mở; tổng số bánh trên các quầy
  get counterPiles() { return this.counter.lanes.filter(Boolean); }
  get counterN() { return this.counterPiles.reduce((s, q) => s + q.n, 0); }
  lanePile(k) { return this.counter.lanes[k] || this.counter.in; }
  // Số bánh quầy giao hàng còn thiếu cho các đơn đang chờ
  delivNeed() { const d = this.deliv; return d ? d.orders.reduce((s, o) => s + o.n, 0) - d.in.n : 0; }
  runnerStep(a, dt) {
    {
      if (a.state !== 'deliver') {
        const others = this.staff.filter((b) => b !== a && b.kind === 'runner').map((b) => b.target);
        if (!a.target || (a.target.out.n === 0 && !a.n)) {
          a.target = this.ovens.filter((o) => o.out.n > 0).sort((x, y) => others.includes(x) - others.includes(y) || y.out.n - x.out.n)[0] || a.target || this.ovens[0];
        }
        if (this.walk(a, a.target.x + (a.id % 2 ? 0.5 : -0.5), BK + 1.5 + this.kz, dt)) {
          a.dir = Math.PI; this.take(a, a.target.out);
          if (a.n >= this.capOf(a) || (a.n && a.target.out.n === 0)) {
            a.state = 'deliver'; a.target = null;
            // Có đơn giao còn thiếu bánh → mang ra quầy giao hàng khi quầy bán còn đủ, vắng khách,
            // hoặc đơn đầu đã chờ lâu (không thì xe buýt/tàu đông khách làm đơn giao bị bỏ đói tới lúc huỷ)
            const need = this.delivNeed();
            const busy = this.staff.some((b) => b !== a && b.dest === 'deliv');
            const o0 = need > 0 && this.deliv.orders[0]; const late = o0 && o0.age > 30 && this.deliv.in.n < o0.n;
            a.dest = this.liftFirst(a) ? 'lift' : need > 0 && !busy && (this.counterN >= 6 || this.queue.length < 2 || late) ? 'deliv' : 'counter';
          }
        }
      } else if (a.dest === 'lift') { // bỏ bánh vào thang máy đồ ăn lên tầng 2, đủ rồi thì phần dư mang về quầy
        if (this.walk(a, LIFT2.x, LIFT2.z + 1.5, dt)) {
          a.dir = Math.PI; if (this.liftNeed(a) > 0) this.give(a, this.lift.in); else if (a.cd <= 0) a.dest = 'counter';
          if (!a.n) { a.state = 'fetch'; a.dest = null; }
        }
      } else if (a.dest === 'deliv' && this.deliv) {
        if (this.walk(a, K_X.deliv, BK + 1.6 + this.kz, dt)) {
          a.dir = Math.PI; if (this.delivNeed() > 0) this.give(a, this.deliv.in);
          if (a.n && (this.deliv.in.n >= this.deliv.in.max || this.delivNeed() <= 0)) a.dest = 'counter'; // đủ đơn → phần dư mang về quầy bán
          if (!a.n) { a.state = 'fetch'; a.dest = null; }
        }
      } else {
        // Mang tới quầy bán đang ít bánh nhất (mỗi quầy có chồng riêng)
        if (!a.drop || !this.counterPiles.includes(a.drop) || a.drop.n >= a.drop.max) a.drop = this.counter.ins[0];
        const x = a.drop === this.counter.in ? (a.id % 2 ? -0.1 : 2.1) : a.drop.x;
        if (this.walk(a, x, CZ - 1.3, dt)) {
          a.dir = 0; this.give(a, a.drop);
          if (!a.n) { a.state = 'fetch'; a.dest = null; a.drop = null; }
        }
      }
    }
  }
  waiterStep(a, dt) {
    {
      // Có 2 phục vụ bàn: món người kia đang cầm / đang đi lấy thì không tranh, mỗi người đứng lệch chỗ nhau
      const others = this.staff.filter((b) => b !== a && b.kind === 'waiter');
      const covered = (item) => others.reduce((n, b) => n + (b.item === item ? b.n : 0) + (!b.n && b.fetch === item ? 1 : 0), 0);
      const open = (item) => this.sideOrders(item) - covered(item);
      const dz = others.length ? (others.some((b) => b.id < a.id) ? 0.45 : -0.45) : 0;
      if (a.state !== 'serve') {
        // Lấy món phụ mà khách đã chờ lâu nhất (bỏ qua món người kia đã lo đủ)
        let best = null;
        for (const t of this.tables) for (const s of t.seats) { const c = s.who; if (c && c.state === 'eat' && c.side && !c.sideOk && (a.item === c.side || open(c.side) > 0) && (!best || c.sideT < best.sideT)) best = c; }
        const m = best && this.sides.find((q) => q.id === best.side);
        a.fetch = m ? m.id : null;
        if (a.n && (!m || a.item !== m.id)) { a.state = 'serve'; return; }
        a.at = null;
        if (!m) { // rảnh: về chỗ đứng chờ khách gọi món
          const idle = this.sides.find((q) => q.want > 0);
          if (!idle) { if (this.walk(a, -9, 3.6 + dz * 2.5, dt)) a.dir = Math.PI / 2; return; }
          if (this.walk(a, SIDE_X + 1.7, idle.z + dz, dt)) { a.dir = -Math.PI / 2; a.at = idle; a.busy = idle.on; }
          return;
        }
        if (this.walk(a, SIDE_X + 1.7, m.z + dz, dt)) {
          a.at = m; a.busy = m.on;
          a.dir = -Math.PI / 2; this.take(a, m.out);
          if (a.n >= Math.min(this.capOf(a), Math.max(1, open(m.id)))) { a.state = 'serve'; a.fetch = null; }
        }
        return;
      }
      a.at = null; a.busy = false; a.fetch = null;
      if (!a.n) { a.state = 'fetch'; a.tbl = null; return; }
      // Bàn đang có khách chờ món này; ưu tiên bàn người kia không đang mang tới
      const want = (q) => q.seats.some((s) => s.who && s.who.state === 'eat' && s.who.side === a.item && !s.who.sideOk);
      const busyT = others.map((b) => b.tbl);
      if (!a.tbl || !want(a.tbl)) a.tbl = this.tables.filter(want).sort((x, y) => busyT.includes(x) - busyT.includes(y))[0] || null;
      const t = a.tbl;
      if (!t) { if ((a.idle = (a.idle || 0) + dt) > 4 && this.walk(a, ...BIN_AT, dt)) this.dump(a); return; }
      a.idle = 0;
      if (this.walk(a, t.x - 1.4, t.z - 1.4 + dz, dt)) { a.dir = Math.PI / 4; this.serveSide(a, t); }
    }
  }
  // Nơi nhận từng loại nông sản: lúa → cối xay hoặc chuồng bò, cà chua → máy ép, cỏ → chuồng bò
  feedOf(item) {
    const o = [];
    if (item === 'wheat') { if (this.mill) o.push({ st: this.mill, q: this.mill.in }); if (this.barn) o.push({ st: this.barn, q: this.barn.ins[1] }); if (this.coop) o.push({ st: this.coop, q: this.coop.in }); }
    if (item === 'tomato' && this.sauceM) o.push({ st: this.sauceM, q: this.sauceM.in });
    if (item === 'grass' && this.barn) o.push({ st: this.barn, q: this.barn.ins[0] });
    return o;
  }
  farmerStep(a, dt) {
    // Cối xay được ưu tiên (thiếu bột là cả bếp dừng), bò ăn lúa sau
    const rank = (d) => d.q.n / d.q.max - (d.st === this.mill ? 0.5 : 0);
    const drops = (item) => this.feedOf(item).filter((d) => d.q.n < d.q.max);
    const fill = (item) => Math.min(...drops(item).map(rank));
    const jobs = this.fields.filter((f) => f.out.n > 0 && drops(f.out.item).length);
    // Nhân viên đa năng: không có gì để chở thì phụ bưng bánh, có máy sắp đói thì quay lại ruộng
    if (this.fork(4) === 'B') {
      if (a.helping || (!jobs.length && (!a.n || a.item === 'pizza') && this.ovens.some((o) => o.out.n >= 3))) {
        if (!a.helping) { a.helping = true; a.state = 'fetch'; a.target = null; }
        this.runnerStep(a, dt);
        if (!a.n && a.state === 'fetch' && jobs.some((f) => drops(f.out.item).some((d) => d.q.n < 3))) { a.helping = false; a.state = 'field'; a.target = null; }
        return;
      }
    }
    if (a.state !== 'drop') {
      if (a.n && !CROP_ITEMS.includes(a.item)) { a.state = 'drop'; return; }
      // Có 2 nông dân: ruộng người kia đang gặt thì nhường, chọn ruộng khác (hết ruộng khác mới gặt chung)
      const taken = (q) => this.staff.some((b) => b !== a && b.kind === 'farmer' && b.state !== 'drop' && b.field === q);
      const f = a.field && jobs.includes(a.field) && (!a.n || a.item === a.field.out.item) && !(taken(a.field) && jobs.some((q) => !taken(q))) ? a.field
        : jobs.filter((q) => !a.n || q.out.item === a.item).sort((x, y) => taken(x) - taken(y) || fill(x.out.item) - fill(y.out.item) || y.out.n - x.out.n)[0];
      if (!f) { if (a.n) a.state = 'drop'; else this.walk(a, -19, 0.4, dt); return; }
      a.field = f;
      if (this.walk(a, f.zone.x, f.zone.z, dt)) {
        a.dir = Math.PI; this.take(a, f.out);
        if (a.n >= this.capOf(a) || (a.n && !f.out.n)) { a.state = 'drop'; a.dq = null; }
      }
    } else {
      // Đổ vào máy còn trống nhiều nhất; máy đầy hết hoặc không ai nhận thì bỏ phần dư vào thùng rác rồi làm việc khác
      if (!a.dq || a.dq.q.item !== a.item) a.dq = drops(a.item).sort((x, y) => rank(x) - rank(y))[0] || null;
      if (!a.dq) {
        if (this.walk(a, ...BIN_AT, dt)) this.dump(a);
        if (!a.n) a.state = 'field';
        return;
      }
      if (this.walk(a, a.dq.st.zone.x, a.dq.st.zone.z, dt)) {
        a.dir = Math.PI;
        if (!this.give(a, a.dq.q) && a.dq.q.n >= a.dq.q.max) a.dq = null;
        if (!a.n) { a.state = 'field'; a.field = null; a.dq = null; }
      }
    }
  }
  // Nhân viên kho: chở sốt / phô mai / đồ lạnh tới tủ đệm, món nào còn ít chở trước
  stockerStep(a, dt) {
    if (!this.rack) return;
    if (a.state === 'fill') {
      const d = this.stockDst(a.item);
      if (!d) { if (this.walk(a, ...BIN_AT, dt)) this.dump(a); if (!a.n) a.state = null; return; }
      if (this.walk(a, d.st.zone.x + (a.id % 2 ? 0.3 : -0.3), d.st.zone.z, dt)) { a.dir = Math.PI; this.give(a, d.q); if (!a.n) a.state = null; }
      return;
    }
    // Bưng thùng từ pallet xe tải vào kho lạnh
    const S = this.store; const pal = this.pallet;
    if (a.state === 'crate') {
      if (this.walk(a, S.zone.x + (a.id % 2 ? 0.4 : -0.4), S.zone.z, dt)) { a.dir = Math.PI; this.give(a, S.in); if (!a.n) a.state = null; }
      return;
    }
    if (!a.n && !a.state && pal && pal.out.n > 0 && S.out.n + S.in.n < S.out.max - 1 && (S.out.n < 4 || this.stock('cold') > 20)) a.state = 'pallet';
    if (a.state === 'pallet') {
      if (this.walk(a, pal.zone.x - 0.3, pal.zone.z, dt)) {
        a.dir = 0; this.take(a, pal.out);
        if (a.n >= Math.min(this.capOf(a), S.out.max - S.out.n) || !pal.out.n) a.state = a.n ? 'crate' : null;
      }
      return;
    }
    if (a.n && !this.stockDst(a.item)) { if (this.walk(a, ...BIN_AT, dt)) this.dump(a); return; }
    const room = (i) => { const d = this.stockDst(this.ingSrc(i).out.item); return d ? d.q.max - d.q.n : 0; };
    const others = this.staff.filter((b) => b !== a && b.kind === 'stocker').map((b) => b.k); // 2 nhân viên kho: ưu tiên món người kia chưa đi lấy
    const k = a.n ? (a.item === 'milk' ? 'cheese' : a.item) : ING_IDS.filter((i) => { const st = this.ingSrc(i); return st && st.out.n > 0 && room(i) > 1; })
      .sort((x, y) => others.includes(x) - others.includes(y) || this.stock(x) - this.stock(y))[0];
    a.k = k;
    if (!k) { const h = (PAD[a.pad] || PAD.stocker).at; if (a.n) a.state = 'fill'; else this.walk(a, h[0], h[1], dt); return; }
    const st = this.ingSrc(k);
    if (this.walk(a, st.zone.x, st.zone.z, dt)) {
      a.dir = Math.PI; this.take(a, st.out);
      if (a.n >= Math.min(this.capOf(a), room(k)) || (a.n && !st.out.n)) a.state = 'fill';
    }
  }
  // Xe tải: tới kho lạnh khi kho còn chỗ, mỗi thùng trả tiền lúc dỡ; hết tiền thì xe đi về
  updateTruck(dt) {
    const T = this.truck; if (!T) return; const q = this.pallet.out;
    // Thùng đã bưng vào kho lạnh: chuyển vào chồng hàng trong kho
    const S = this.store; while (S.in.n > 0 && S.out.n < S.out.max) { S.in.n--; S.out.n++; }
    if (T.state === 'away') {
      if ((T.t -= dt) <= 0) { if (q.n <= q.max - 2 && S.out.n < S.out.max && (this.map === 2 || !this.laneBusy(LANE_S, TRUCK.fromZ - 4, TRUCK.fromZ + 5, T))) { T.state = 'come'; T.k = TRUCK.crates + (this.map === 2 ? 2 : 0); } else T.t = q.n <= q.max - 2 && S.out.n < S.out.max ? 0.5 : 8; }
    } else if (T.state === 'come') {
      if (this.map === 2) T.z = Math.min(TRUCK.stopZ, T.z + TRUCK.speed * dt); // Bãi biển: tàu hàng cập cảng, không đi đường
      else this.truckMove(T, Math.min(TRUCK.stopZ, T.z + this.truckSpeed(T, dt)));
      if (T.z >= TRUCK.stopZ) { T.state = 'unload'; T.t = 0.6; }
    } else if (T.state === 'unload') {
      if ((T.t -= dt) <= 0) {
        T.t = 0.5; const c = this.crateCost;
        if (T.k > 0 && q.n < q.max && this.money >= c) {
          T.k--; q.n++; this.money -= c;
          this.emit('move', { item: 'cold', from: this.map === 2 ? { x: 6, y: 0.4, z: -31 } : { x: TRUCK.x, y: 1.3, z: TRUCK.stopZ + 1.5 }, to: q }); // Bãi biển: tàu hàng đậu dưới sông
          this.emit('crate', { v: c });
        } else if (this.map === 2 || !this.laneBusy(LANE_S, T.z - 8, T.z + 3, T)) { // ra làn: chờ làn trống mới tấp ra
          if (T.k > 0 && this.money < c) this.emit('truckBroke', {}); T.state = 'go';
        }
      }
    } else if (this.map === 2) { if ((T.z -= TRUCK.speed * dt) <= TRUCK.fromZ) { T.state = 'away'; T.t = TRUCK.every * 0.65; } }
    else { // dỡ xong chạy tiếp về phía nam theo làn, không quay đầu
      this.truckMove(T, T.z + this.truckSpeed(T, dt));
      if (T.z >= TRUCK.toZ) { T.state = 'away'; T.t = TRUCK.every; T.z = TRUCK.fromZ; T.x = LANE_S; }
    }
  }
  // Xe tải: chạy làn phía nam, 5 m cuối tấp vào chỗ đỗ cạnh kho lạnh, dỡ xong tấp ra lại làn
  truckMove(T, z) {
    const s = TRUCK.stopZ; const k = T.state === 'come' ? clamp((z - (s - 5)) / 5, 0, 1) : clamp(1 - (z - s) / 5, 0, 1);
    const x = LANE_S + (TRUCK.x - LANE_S) * k; const L = Math.hypot(x - (T.x ?? LANE_S), z - T.z);
    if (L > 1e-4) { T.hx = (x - (T.x ?? LANE_S)) / L; T.hz = (z - T.z) / L; }
    T.x = x; T.z = z;
  }
  truckSpeed(T, dt) {
    const me = { ref: T, x: T.x ?? LANE_S, z: T.z, hx: T.hx ?? 0, hz: T.hz ?? 1, half: 2.2 };
    const ppl = [this.player, ...this.staff, ...this.customers].some((a) => !this.onBridge(a) && Math.abs(a.x - me.x) < 1.3 && a.z > T.z + 1.6 && a.z < T.z + 4.5);
    return ppl || this.vehBlocked(me) ? 0 : TRUCK.speed * dt;
  }
  // Các xe đang chạy trên đường: vị trí, hướng, nửa chiều dài
  vehicles() {
    const v = [];
    const b = this.bus; if (b && b.state !== 'away') v.push({ ref: b, x: BUS_STOP.road, z: b.z, hx: 0, hz: 1, half: RIDES.bus.half });
    const T = this.truck; if (T && T.state !== 'away' && this.map !== 2) v.push({ ref: T, x: T.x ?? LANE_S, z: T.z, hx: T.hx ?? 0, hz: T.hz ?? 1, half: 2.2 });
    if (this.cars) for (const q of this.cars.slots) if (q.state === 'in' || q.state === 'out') { const p = this.carPos(q); v.push({ ref: q, x: p.x, z: p.z, hx: p.hx, hz: p.hz, half: 1.6 }); }
    if (this.deliv) for (const k of this.deliv.bikes) if (k.state === 'out' && !k.drone) { const p = this.bikePos(k); v.push({ ref: k, x: p.x, z: p.z, hx: p.hx, hz: p.hz, half: 0.7 }); }
    return v;
  }
  // Có xe phía trước cùng làn (hoặc xe chắn ngang đường mình sắp đi) thì dừng chờ
  vehBlocked(me) {
    for (const o of this.vehicles()) {
      if (o.ref === me.ref) continue;
      const same = o.hx * me.hx + o.hz * me.hz;
      if (same < -0.5) continue; // xe ngược chiều ở làn bên kia
      if (same > 0.5) { // cùng chiều: chỉ xe phía sau mới chờ
        const ahead = (o.x - me.x) * me.hx + (o.z - me.z) * me.hz; const lat = Math.abs((o.x - me.x) * me.hz - (o.z - me.z) * me.hx);
        if (ahead > 0 && ahead < me.half + o.half + 1.2 && lat < 0.9) return true;
        continue;
      }
      // Xe chạy ngang (ra / vào làn, rẽ): xe đang trên làn chính được ưu tiên, xe đang ra làn phải nhường.
      // Xe trên làn chỉ dừng khi xe ngang đã vào hẳn làn của mình; 2 xe cùng chạy ngang thì không chờ nhau (tránh kẹt).
      const meLane = this.onLane(me); const oLane = this.onLane(o);
      if (meLane === oLane) continue;
      const side = Math.abs((o.x - me.x) * o.hz - (o.z - me.z) * o.hx); // khoảng lệch ngang so với làn xe kia
      if (meLane) { const lat = Math.abs((o.x - me.x) * me.hz - (o.z - me.z) * me.hx); const ahead = (o.x - me.x) * me.hx + (o.z - me.z) * me.hz; if (lat < 0.5 && ahead > -me.half && ahead < me.half + 1.4) return true; continue; }
      if (side < 0.6) continue; // mình đã vào làn rồi thì đi tiếp cho thoát
      for (let s = -o.half; s <= o.half + 1e-6; s += 0.7) { // xe chắn ngang: xét dọc thân xe kia
        const px = o.x + o.hx * s; const pz = o.z + o.hz * s;
        const ahead = (px - me.x) * me.hx + (pz - me.z) * me.hz; const lat = Math.abs((px - me.x) * me.hz - (pz - me.z) * me.hx);
        if (ahead > 0 && ahead < me.half + 1.2 && lat < 0.9) return true;
      }
    }
    return false;
  }
  onLane(o) { // làn chính dọc đường lớn, hoặc 2 làn của phố dân cư
    if (Math.abs(o.hx) < 0.3) return Math.abs(o.x - LANE_S) < 0.5 || Math.abs(o.x - LANE_N) < 0.5;
    return Math.abs(o.hz) < 0.3 && Math.abs(Math.abs(o.z - STREET.z) - STREET.lane) < 0.3;
  }
  laneBusy(x, z0, z1, self) { return this.vehicles().some((o) => o.ref !== self && Math.abs(o.x - x) < 0.8 && o.z > z0 && o.z < z1); }
  // Vị trí xe máy giao hàng đang chạy (dùng cho hình và luật làn): ra làn bắc đi giao, về làn nam
  bikePos(b) {
    const [px, pz] = BIKE_AT(b.i); const k = Math.min(1, b.t / b.T);
    const along = (path, q) => {
      const segs = []; let L = 0; for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(l); L += l; }
      let s = q * L; let i = 0; while (i < segs.length - 1 && s > segs[i]) { s -= segs[i]; i++; }
      const a = path[i]; const c = path[i + 1]; const f = segs[i] ? Math.min(1, s / segs[i]) : 1; const l = segs[i] || 1;
      return { x: a[0] + (c[0] - a[0]) * f, z: a[1] + (c[1] - a[1]) * f, hx: (c[0] - a[0]) / l, hz: (c[1] - a[1]) / l };
    };
    if (b.route) {
      const out = b.route; const [hx, hz] = out[out.length - 1];
      const back = [[hx, hz], [hx, STREET.z + STREET.lane], [LANE_N, STREET.z + STREET.lane], [LANE_N, pz], [px, pz]];
      return k < 0.5 ? along(out, k * 2) : along(back, k * 2 - 1);
    }
    return along([[px, pz], [LANE_N, pz], [LANE_N, pz - 45], [LANE_S, pz - 45], [LANE_S, pz], [px, pz]].map(([x, z]) => [x, z]), k);
  }
  // Đầu bếp bàn topping 2: phủ topping ở bàn, khay đủ vài bánh (hoặc hết bột) thì bưng sang lò đang ít bánh nhất
  chef2Step(a, dt) {
    const st = this.prep2;
    if (a.n && !a.loading) {
      a.ready = false; a.busy = false;
      const load = (o) => o.in.n + this.belts.belt2.filter((b) => b.to === o.in).length;
      const o = a.oven && a.oven.in.n < a.oven.in.max ? a.oven : (a.oven = this.ovens.filter((q) => q.in.n < q.in.max).sort((x, y) => load(x) - load(y))[0]);
      if (!o) { if (this.walk(a, a.home[0], a.home[1], dt)) a.dir = Math.PI; return; } // lò nào cũng đầy: đứng chờ ở bàn
      if (this.walk(a, o.x - 1.4, BK + 1.7 + this.kz, dt)) { a.dir = Math.PI; this.give(a, o.in); }
      return;
    }
    a.oven = null;
    a.ready = this.walk(a, a.home[0], a.home[1], dt);
    if (!a.ready) { a.busy = false; return; }
    a.dir = Math.PI; a.busy = st.on;
    const go = st.out.n >= Math.min(4, this.capOf(a)) || (st.out.n > 0 && !st.on);
    if (go) a.loading = true;
    if (a.loading) { this.take(a, st.out); if (a.n >= this.capOf(a) || !st.out.n) a.loading = false; } // lấy hết khay (tới sức bưng) rồi mới đi
  }
  cleanerStep(a, dt) {
    if (a.state !== 'dump') {
      const dirty = (t) => t.seats.filter((s) => s.trash).length;
      const others = this.staff.filter((b) => b !== a && b.kind === 'cleaner').map((b) => b.target);
      if (!a.target || !dirty(a.target)) a.target = this.tables.filter((t) => dirty(t) && !others.includes(t)).sort((x, y) => dirty(y) - dirty(x))[0] || null;
      if (a.n && (!a.target || a.n >= this.capOf(a))) { a.state = 'dump'; a.target = null; return; }
      if (a.target && this.walk(a, a.target.x - 1.4, a.target.z - 1.4, dt)) { a.dir = Math.PI / 4; this.cleanSeat(a, a.target); }
    } else if (this.walk(a, ...BIN_AT, dt)) {
      a.dir = -Math.PI / 2; this.dump(a);
      if (!a.n) a.state = 'clean';
    }
  }

  // ---------- hướng dẫn ----------
  updateTutorial() {
    const p = this.player;
    const done = [
      () => (p.item === 'dough' && p.n >= 3) || this.tut > 0,
      () => p.item === 'raw' || this.ovens.some((o) => o.in.n + o.out.n > 0),
      () => p.item === 'pizza' || this.counterN > 0,
      () => this.served > 0,
      () => this.money > 0,
      () => this.cleaned > 0,
      () => this.unlocked.size > 0,
    ];
    if (this.tut < done.length && done[this.tut]()) { this.tut++; this.emit('tut', {}); }
  }
  // Mục tiêu kế tiếp sau phần hướng dẫn: luôn nói rõ cần làm gì để tiệm lên cấp
  goal() {
    const req = this.shopReq(); const miss = req && req.find((q) => !q.ok);
    const lvl = !req ? `Cấp ${this.shopLv} (tối đa)\n` : miss ? `Lên cấp ${this.shopLv + 1}: ${miss.text} (${miss.star ? miss.cur.toFixed(1) : miss.cur}/${miss.star ? miss.need.toFixed(1) : miss.need})\n` : `Cấp ${this.shopLv}\n`;
    const pad = this.openPads().map((q) => ({ q, left: this.costOf(q) - (this.paid[q.id] || 0) })).sort((a, b) => a.left - b.left)[0];
    const dish = DISHES.filter((d) => !this.has(d.id) && this.dishShown(d) && !this.dishLocked(d.id)).sort((a, b) => a.cost - b.cost)[0];
    if (pad && (!dish || pad.left <= dish.cost)) {
      return this.money >= pad.left ? { text: lvl + `Mở ${pad.q.name}`, x: pad.q.at[0], z: pad.q.at[1], f: pad.q.f }
        : { text: lvl + `Cần ${pad.left - this.money} xu → ${pad.q.name}` };
    }
    if (dish) return { text: lvl + (this.money >= dish.cost ? `Mua ${dish.name} (mục Món)` : `Cần ${dish.cost - this.money} xu → ${dish.name}`) };
    const up = UPGRADES.filter((u) => !this.upLocked(u.id) && this.upCost(u.id) != null).sort((a, b) => this.upCost(a.id) - this.upCost(b.id))[0];
    return { text: lvl + (up ? `Nâng ${up.name}` : 'Mở chi nhánh mới') };
  }

  // Gợi ý hiện tại; chỗ cần tới ở tầng kia thì mũi tên chỉ ra cầu thang
  hint() {
    const p = this.player; const h = (p.f === 2 && this.hint2()) || this.hint1();
    if (h && h.x != null && (h.f === 2) !== (p.f === 2)) { const [x, z] = p.f === 2 ? STAIR2.b : STAIR2.a; return { ...h, x, z, f: p.f, stair: true }; }
    return h;
  }
  hint1() {
    const p = this.player; const at = (text, x, z) => ({ text, x, z });
    const { mixer, prep, ovens: [oven], counter, mill } = this;
    const mix = () => at('Đứng cạnh máy nhào để làm bột', mixer.zone.x, mixer.zone.z);
    if (p.n && p.item !== 'trash' && p.holdT > 12) return at('Không bỏ đồ xuống được? Đứng ở thùng rác 1 giây để bỏ hết, hoặc đứng yên ở chỗ đã lấy để trả lại', this.bin.zone.x, this.bin.zone.z);
    switch (this.tut) {
      case 0: return mix();
      case 1: return p.item === 'dough' || prep.in.n || prep.out.n ? at('Mang bột qua bàn và phủ topping', prep.zone.x, prep.zone.z) : mix();
      case 2: return at(p.item === 'raw' ? 'Cho bánh vào lò' : 'Chờ bánh chín rồi bưng ra', oven.zone.x, oven.zone.z);
      case 3:
        if (p.item === 'pizza' || this.counterN) return at('Ra quầy bán bánh cho khách', counter.zone.x, counter.zone.z);
        if (p.item === 'raw' || oven.in.n || oven.out.n) return at('Nướng thêm bánh cho đủ khách', oven.zone.x, oven.zone.z);
        if (p.item === 'dough' || prep.in.n || prep.out.n) return at('Phủ topping thêm bánh', prep.zone.x, prep.zone.z);
        return mix();
      case 4: return at('Nhặt tiền khách trả', this.counterCash.x, this.counterCash.z);
      case 5: {
        if (p.item === 'trash') return at('Bỏ rác vào thùng', ...BIN_AT);
        const t = this.tables.find((q) => q.seats.some((s) => s.trash));
        if (!t) return { text: 'Bán tiếp, lát nữa khách ăn xong thì dọn bàn' };
        return p.n ? { text: 'Đặt đồ đang bưng xuống rồi dọn bàn' } : at('Dọn bàn cho khách mới ngồi', t.x - 1.4, t.z);
      }
      case 6: {
        const pad = PAD.table2; const left = pad.cost - (this.paid[pad.id] || 0);
        return this.money >= left ? at('Đứng lên ô này để mở thêm bàn', ...pad.at) : { text: `Kiếm đủ ${left} xu để mở thêm bàn` };
      }
      default: {
        if (p.item && DISH[p.item]) {
          const t = this.tables.find((q) => q.seats.some((s) => s.who && s.who.side === p.item && !s.who.sideOk));
          return t ? at('Mang tới khách đang gọi món', t.x, t.z) : { text: 'Chưa ai gọi món này' };
        }
        const { sauceM, barn, rack } = this; const z = (st) => [st.zone.x, st.zone.z];
        if (p.item === 'wheat' && mill) return at('Đổ lúa vào cối xay', mill.zone.x, mill.zone.z);
        if (p.item === 'tomato' && sauceM) return at('Đổ cà chua vào máy ép sốt', ...z(sauceM));
        if ((p.item === 'grass' || p.item === 'wheat') && barn) return at('Cho bò sữa ăn', ...z(barn));
        if (p.item === 'milk' && this.dairy) return at('Đổ sữa vào máy làm phô mai sau bếp', ...z(this.dairy));
        if (rack && ING_IDS.includes(p.item)) return at('Mang tới tủ đệm cạnh bàn topping', ...z(rack));
        if (this.chilly) {
          const pad = this.openPads().find((q) => q.id === 'heater');
          if (pad) return this.money >= pad.cost - (this.paid.heater || 0) ? at('Trời lạnh, khách run! Mở Lò sưởi', ...pad.at) : { text: `Trời lạnh, khách bực! Kiếm ${pad.cost - (this.paid.heater || 0) - this.money} xu mở Lò sưởi` };
        }
        if (!p.n && !this.lv('sideAuto') && !this.has('waiter')) {
          const m = this.sides.find((q) => !q.out.n && this.sideOrders(q.id) > 0);
          if (m) return at(`Đứng ở máy ${m.dish.name.toLowerCase()} để làm món`, m.zone.x, m.zone.z);
        }
        if (mixer.starved && !this.has('farmer')) {
          const f = this.fields.find((q) => q.crop === 'w' && q.out.n) || this.fields.find((q) => q.crop === 'w');
          return f ? at('Hết bột xay! Ra ruộng lấy lúa mì', f.zone.x, f.zone.z) : at('Hết bột xay! Đổi 1 ruộng sang lúa mì ở biển báo', this.fields[0].sign.x, this.fields[0].sign.z);
        }
        // Đơn hẹn giờ sắp tới mà quầy giao chưa đủ bánh
        const bk = this.book;
        if (bk && !bk.out && bk.due - this.time < 35 && this.deliv.in.n < bk.n) return at(`Đơn hẹn giờ: cần ${bk.n} bánh ở quầy giao, còn ${Math.max(0, Math.round(bk.due - this.time))} giây`, this.deliv.zone.x, this.deliv.zone.z);
        // Xe tải đã dỡ thùng mà chưa có nhân viên kho: bưng vào kho lạnh
        if (this.pallet && !this.has('stocker')) {
          if (p.item === 'cold' && this.store.out.n < 4) return at('Bưng thùng đồ lạnh vào kho lạnh', this.store.zone.x, this.store.zone.z);
          if (!p.n && this.pallet.out.n >= 2 && this.store.out.n < 3) return at(`${this.map === 2 ? 'Tàu hàng' : 'Xe tải'} đã dỡ hàng → bưng thùng vào kho lạnh`, this.pallet.zone.x, this.pallet.zone.z);
        }
        // Tủ đệm sắp hết nguyên liệu
        const k = this.shortIng;
        if (k) {
          const st = this.ingSrc(k); const nm = INGS[k].name.toLowerCase();
          if (!this.has('stocker') && st.out.n) return at(k === 'cheese' && this.dairy ? 'Tủ đệm sắp hết phô mai → lấy sữa ở chuồng bò' : `Tủ đệm sắp hết ${nm} → lấy ở ${k === 'sauce' ? 'máy ép' : k === 'cheese' ? 'chuồng bò' : k === 'mush' ? 'ruộng nấm' : k === 'egg' ? 'chuồng gà' : 'kho lạnh'}`, ...z(st));
          const crop = k === 'sauce' ? 't' : k === 'cheese' ? 'g' : null;
          if (crop && !this.fields.some((f) => f.crop === crop) && !(k === 'cheese' && barn.ins[1].n)) {
            const f = this.fields.find((q) => q.crop === 'w' && q.id !== 'farm') || this.fields[this.fields.length - 1];
            return at(`Sắp hết ${nm}! Đứng ở biển báo đầu ruộng để trồng ${crop === 't' ? 'cà chua' : 'cỏ cho bò'}`, f.sign.x, f.sign.z);
          }
          if (this.stock(k) <= 0) return { text: `Hết ${nm}: vài loại bánh tạm ngưng. Bấm "Nhập gấp" hoặc chờ ${k === 'cold' ? (this.map === 2 ? 'tàu hàng' : 'xe tải') : k === 'mush' ? 'ruộng nấm' : k === 'egg' ? 'gà đẻ' : 'máy làm'}` };
        }
        const m2 = this.mixer2;
        if (m2 && !this.has('belt3') && m2.out.n >= m2.out.max && !p.n) return at('Khay máy nhào 2 đầy bột, bưng qua bàn topping', m2.zone.x, m2.zone.z);
        if (this.fault) return at(`${FAULTS[this.fault.k].name}! Chạy tới đứng 2 giây để sửa`, this.fault.x, this.fault.z);
        if (this.party && this.party.state === 'warn') return { text: `${this.party.yacht ? 'Du thuyền' : this.party.bus ? 'Đoàn khách du lịch' : 'Đơn tiệc lớn'} tới sau ${Math.ceil(this.party.t)} giây! Làm sẵn bánh` };
        if (this.party) return { text: `${this.party.yacht ? 'Du thuyền' : this.party.bus ? 'Đoàn khách' : 'Đơn tiệc'}: ${this.party.got || 0}/${this.party.need} bánh, còn ${Math.ceil(this.party.t)} giây (thưởng x2,5)` };
        if (this.rush > 0) return { text: 'Giờ cao điểm! Khách đông gấp đôi' };
        return this.goal();
      }
    }
  }

  // ---------- Tầng 2: VIP Lounge & Skybar ----------
  buildF2(id) {
    const p2 = (...q) => Object.assign(pile(...q), { f: 2 }); const st = (key, zone, box, more = {}) => ({ id: key, f: 2, zone, box, ...more });
    if (id === 'floor2') {
      const { x, z } = LIFT2;
      this.lift = { id: 'lift', zone: { x, z: z + 1.45, r: 0.6 }, box: [x, z, 1.2, 1.2], in: pile('pizza', 20, x, 0.95, z, 1), load: 0, ings: [], k: 0, state: 'idle', wait: 0 };
      this.liftTop = st('liftTop', { x, z: z + 1.5, r: 1 }, [x, z, 1.4, 1.2], { out: p2('pizza', 20, x, 0.95, z, 1) });
    } else if (id.startsWith('f2table')) {
      const [x, z] = F2_TABLES[+id.slice(7) - 1];
      this.tables2.push(st(id, { x, z, r: 2.2 }, [x, z, 1.7, 1.7], { x, z, stand: [x - 1.4, z - 1.4],
        seats: SEATS.map(([dx, dz]) => ({ x: x + dx, z: z + dz, dx, dz, who: null, trash: 0, food: 0 })), cash: { id: 'cash' + id, f: 2, x: x + 1.45, z: z + 1.45, n: 0 } }));
    } else if (id === 'f2bin') { const [x, z] = F2_AT.bin; this.bin2 = st('bin2', { x: x - 0.1, z: z + 1.2, r: 1.2 }, [x, z, 1, 1]); }
    else if (id === 'f2bar') {
      const [x, z] = F2_AT.bar;
      this.bar = st('bar', { x: x + 1.6, z, r: 1.35 }, [x, z, 1.2, 5.4], { outs: BAR_DRINKS.map((d, i) => p2(d.id, 8, x + 0.1, 1.12, z - 1.6 + i * 1.1, 1)),
        ing: Object.fromEntries(BAR_DRINKS.map((d, i) => [d.ing, p2(d.ing, 3, x, 1.12, z + 1.45 + i * 0.4, 1)])), used: { sauce: 0, milk: 0, cheese: 0 }, t: 0, cur: null });
      for (const q of Object.values(this.bar.ing)) q.n = 2; // mở quầy có sẵn ít nguyên liệu
    } else if (id === 'f2grill') { const [x, z] = F2_AT.grill; this.grill = st('grill', { x, z: z + 1.6, r: 1.3 }, [x, z, 3.2, 1.5], { in: p2('pizza', 12, x - 1.2, 0.98, z, 1), out: p2('deluxe', 12, x + 1.2, 0.98, z, 1), t: 0 }); }
    else if (id === 'f2resv') {
      const [x, z] = F2_AT.resv;
      this.resv = st('resv', { x, z, r: 2.9 }, [x, z, 4.6, 1.5], { x, z, stand: [x + 2.9, z], cash: { id: 'cashR', f: 2, x: x + 2.7, z: z + 1.5, n: 0 }, state: 'idle', t: 75, tray: { p: 0, lux: 0, d: {} }, need: null, members: [],
        seats: [-1.5, 0, 1.5].flatMap((d) => [-1, 1].map((k) => ({ x: x + d, z: z + k * 1.2, dx: 0, dz: k * 1.2, who: null, trash: 0, food: 0 }))) });
    } else if (id === 'f2stage') { const [x, z] = F2_AT.stage; this.stage = st('stage', { x: x + 2.6, z: z - 0.6, r: 1.1 }, [x, z, 3, 3.4], { live: 0, cool: 8 }); }
    else if (id === 'f2manager') return;
    else { // nhân viên tầng 2
      const kind = id === 'f2tender' ? 'bartender' : id === 'f2chef' ? 'grillchef' : 'vipwaiter';
      const a = this.agent(kind, PAD[id].at[0], PAD[id].at[1]); a.f = 2;
      if (kind === 'bartender') a.home = [F2_AT.bar[0] - 1.35, F2_AT.bar[1]]; else if (kind === 'grillchef') a.home = [F2_AT.grill[0], F2_AT.grill[1] + 1.35];
      this.staff.push(a);
    }
  }
  walkable2(x, z) { return x > F2.x0 + 0.35 && x < F2.x1 - 0.35 && z > F2.z0 + 0.35 && z < F2.z1 - 0.35; }
  rebuildGrid2() {
    this.solid2 = [];
    if (!this.has('floor2')) { this.grid2 = null; return; }
    this.solid2 = [[STAIR2.x, (STAIR2.z0 + STAIR2.z1) / 2, STAIR2.w + 0.2, STAIR2.z1 - STAIR2.z0], ...[this.liftTop, this.grill, this.bar, this.bin2, this.resv, this.stage, ...this.tables2].filter(Boolean).map((s) => s.box),
      ...F2_SOFAS.map(([x, z]) => [x, z, 3, 0.9]), [...F2_FEATURE, 3, 1]];
    const g = this.grid2 = { x0: F2.x0, z0: F2.z0, w: Math.round((F2.x1 - F2.x0) * 2) + 1, h: Math.round((F2.z1 - F2.z0) * 2) + 1 };
    g.block = new Uint8Array(g.w * g.h); g.slow = new Uint8Array(g.w * g.h);
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const x = g.x0 + i / 2; const z = g.z0 + j / 2;
      g.block[j * g.w + i] = !this.walkable2(x, z) || this.solid2.some(([bx, bz, w, d]) => Math.abs(x - bx) < w / 2 + 0.3 && Math.abs(z - bz) < d / 2 + 0.3) ? 1 : 0;
    }
  }
  get stations2() { return [this.bar, this.bin2, this.resv, this.stage, ...this.tables2].filter(Boolean); } // trạm tầng 2 có cách làm riêng
  // ---------- cầu thang nối 2 tầng ----------
  startClimb(a, up) { a.climb = { k: 0, up }; a.goal = null; a.path = null; a.moving = true; a.dir = up ? Math.PI : 0; }
  climbStep(a, dt) {
    const c = a.climb; c.k = Math.min(1, c.k + dt / (a.kind === 'player' ? 0.8 : 1.5)); const k = c.up ? c.k : 1 - c.k;
    a.x = STAIR2.x; a.z = STAIR2.a[1] + (STAIR2.b[1] - STAIR2.a[1]) * k; a.moving = true;
    if (c.k < 1) return;
    a.climb = null; a.f = c.up ? 2 : 1; a.moving = false;
    if (a.kind === 'player') { a.portalLock = true; a.still = 0; this.dwell.clear(); this.emit('floor', { f: a.f }); }
    else a.state = c.up ? 'toSeat2' : 'leave';
    if (!c.up && a.kind === 'customer') a.up2 = false;
  }
  // Độ cao để vẽ: tầng 2 cao F2.h, đang đi cầu thang thì ở giữa
  floorY(a) { const c = a.climb; if (!c) return a.f === 2 ? F2.h : 0; const z = clamp((STAIR2.z1 - a.z) / (STAIR2.z1 - STAIR2.z0), 0, 1); return z * F2.h; }
  // Người chơi đứng yên 0,4 giây ở chân / đầu cầu thang thì đi; vừa tới nơi phải bước ra khỏi vòng rồi mới đi tiếp được
  portal(p) {
    const [x, z] = p.f === 2 ? STAIR2.b : STAIR2.a;
    if (dist(p.x, p.z, x, z) > STAIR2.r) { p.portalLock = false; return; }
    if (!p.portalLock && p.still >= 0.4) this.startClimb(p, p.f !== 2);
  }
  // ---------- chỉ số tầng 2 ----------
  get liftT() { return 2 * 0.85 ** this.lv('liftSpd'); }
  get liftCap() { return LIFT_CAP[this.lv('liftCap')]; }
  setLiftPri(v) { this.liftPri = clamp(v | 0, 0, 2); this.emit('liftPri', { v: this.liftPri }); }
  drinkPrice(id) { return Math.round(DRINK2[id].price * (1 + 0.25 * this.lv('side')) * this.mult); }
  get freeSeats2() { return this.tables2.flatMap((t) => t.seats.filter((s) => !s.who && !s.trash).map((s) => ({ s, t }))); }
  // Chưa thuê phục vụ thì tầng 2 chỉ đón khách khi chủ tiệm đang ở trên (hoặc vừa xuống)
  get f2Open() { return this.tables2.length > 0 && (this.has('f2waiter1') || this.time - this.f2Seen < 20); }
  upChance(base) { return this.f2Open ? Math.min(0.95, base * (1 + 0.15 * this.lv('f2decor'))) : 0; }
  // Đưa khách vừa tới (đang ở hàng chờ) lên thẳng tầng 2; hết bàn thì ở lại xếp hàng như thường
  goUp(c) {
    if (c.party || c.critic || c.squad) return false;
    const free = this.freeSeats2; if (!free.length) return false;
    const mate = c.car && free.find((q) => q.t.seats.some((s) => s.who && s.who.car === c.car)); // đi chung xe ngồi chung bàn
    const { s, t } = mate || free.sort((a, b) => a.t.seats.filter((q) => q.trash).length - b.t.seats.filter((q) => q.trash).length)[0];
    const i = this.queue.indexOf(c); if (i >= 0) this.queue.splice(i, 1);
    s.who = c; Object.assign(c, { up2: true, seat: s, table: t, state: 'goUp', togo: false, ready: false, wait: 0, got: 0, n: 0, item: null, lux: 0, want: 1 + Math.floor(Math.random() * 2) + (c.vip ? 1 : 0) });
    c.skus = this.pickSkus(c.want); c.mood = clamp(this.moodBase2 - (c.vip ? 10 : 0), 0, 100);
    return true;
  }
  get moodBase2() { return this.moodBase + (this.stage ? 15 : 0); }
  // ---------- quầy Skybar ----------
  barOwn(k) { return k === 'milk' ? !!this.dairy : this.ingOwn(k); } // chưa có nguồn riêng thì mua sẵn, không giới hạn
  barOk(id) { const k = DRINK2[id].ing; return !this.barOwn(k) || this.bar.ing[k].n > 0; }
  trayDrinks(id) { const R = this.resv; return R && R.need ? Math.max(0, (R.need.d[id] || 0) - (R.tray.d[id] || 0)) : 0; }
  drinkOrders(id) { let n = this.trayDrinks(id); for (const t of this.tables2) for (const s of t.seats) { const c = s.who; if (c && c.state === 'wait2' && c.drink === id && !c.drinkOk) n++; } return n; }
  held2(items) { return [this.player, ...this.staff].reduce((n, a) => n + (a.f === 2 && items.includes(a.item) ? a.n : 0), 0); }
  drinkWant(id) { return this.drinkOrders(id) - this.bar.outs.find((q) => q.item === id).n - this.held2([id]); }
  // ---------- bánh cho tầng 2 ----------
  get trayPizza() { const R = this.resv; return R && R.need ? Math.max(0, R.need.p - R.tray.p) : 0; }
  // coming: tính cả khách đang trên đường lên
  pizzaOrders2(coming) { let n = this.trayPizza; for (const t of this.tables2) for (const s of t.seats) { const c = s.who; if (c && (c.state === 'wait2' || (coming && (c.state === 'goUp' || c.state === 'toSeat2')))) n += c.want - c.got; } return n; }
  // Thang máy còn cần thêm mấy bánh: đơn đang chờ + phần dự trữ theo mức ưu tiên − bánh đã có trên đường
  liftNeed(me = null) {
    if (!this.lift || !this.tables2.length) return 0;
    const L = this.lift; const G = this.grill;
    const way = this.staff.reduce((n, a) => n + (a !== me && a.dest === 'lift' && a.item === 'pizza' ? a.n : 0), 0);
    const have = L.in.n + L.load + this.liftTop.out.n + (G ? G.in.n + G.out.n : 0) + this.held2(['pizza', 'deluxe']) + way;
    return this.pizzaOrders2(true) + (this.f2Open ? [0, 6, 14][this.liftPri] : 0) - have;
  }
  // Người bưng bánh vừa lấy đủ bánh: có mang vào thang máy không
  liftFirst(a) {
    if (!this.lift || this.liftNeed(a) <= 0) return false;
    if (this.liftPri === 2) return true;
    const calm = this.counterN >= 4 * this.lanes; // quầy tầng 1 đang đủ bánh
    if (calm) return true;
    // Quầy đang thiếu: Cân bằng thì cứ 2 chuyến 1 chuyến lên tầng 2; Ưu tiên T1 thì 4 chuyến mới 1 (chỉ khi có khách VIP đang chờ) để tầng 2 không bị bỏ đói
    if (this.liftPri === 0 && !this.pizzaOrders2(false)) return false;
    a.liftTurn = ((a.liftTurn || 0) + 1) % (this.liftPri === 0 ? 4 : 2); return a.liftTurn === 1;
  }
  updateLift(dt) {
    const L = this.lift; const top = this.liftTop.out;
    if (L.state === 'idle') {
      const n = Math.min(this.liftCap, L.in.n, Math.max(0, top.max - top.n)); const ings = this.liftIngs();
      L.jam = L.in.n > 0 && top.n >= top.max;
      if (!n && !ings.length) { L.wait = 0; return; }
      if ((L.wait += dt) < 0.5 && n < this.liftCap) return; // chờ nửa giây cho đủ mẻ
      L.in.n -= n; L.load = n; L.ings = ings; L.wait = 0; L.state = 'up';
      for (const k of ings) (k === 'milk' ? this.dairy.in : this.rackPile(k)).n--;
    } else if (L.state === 'up') {
      if ((L.k += dt / this.liftT) < 1) return;
      L.k = 1; top.n += L.load; for (const k of L.ings) this.bar.ing[k].n++;
      if (L.load || L.ings.length) this.emit('lift', { n: L.load }); L.load = 0; L.ings = []; L.state = 'down';
    } else if ((L.k -= dt / (this.liftT * 0.5)) <= 0) { L.k = 0; L.state = 'idle'; }
  }
  // Nguyên liệu quầy bar đang thiếu mà tầng 1 còn dư: tự đi chung chuyến thang máy. Ưu tiên T1 thì chừa lại nhiều hơn
  liftIngs() {
    if (!this.bar) return []; const keep = [5, 3, 1][this.liftPri];
    return Object.keys(this.bar.ing).filter((k) => this.barOwn(k) && this.bar.ing[k].n < 2 && (k === 'milk' ? this.dairy.in.n > Math.min(2, keep - 1) : this.rackPile(k).n > keep));
  }
  updateF2(dt) {
    const p = this.player; if (p.f === 2) this.f2Seen = this.time;
    this.updateLift(dt);
    const G = this.grill; const B = this.bar; const S = this.stage;
    const boost = (a) => (1 + 0.08 * this.lv('staff')) * this.staffBoost(a);
    if (G) { // Bếp Lộ Thiên: pizza thường → Pizza Thượng Hạng, phải có người đứng bếp
      const cook = (this.here.has(G) ? this.handWork : 0) + this.staff.filter((a) => a.kind === 'grillchef' && a.ready).reduce((n, a) => n + boost(a), 0);
      G.on = cook > 0 && G.in.n > 0 && G.out.n < G.out.max;
      if (G.on && (G.t += dt * cook * (1 + 0.25 * this.lv('grillSpd'))) >= 1.5) { G.t = 0; G.in.n--; G.out.n++; this.emit('made', { item: 'deluxe', at: G.out }); }
    }
    if (B) { // Skybar: pha theo món khách gọi, phải có người đứng quầy
      const work = (this.here.has(B) ? this.handWork : 0) + this.staff.filter((a) => a.kind === 'bartender' && a.ready).reduce((n, a) => n + boost(a), 0);
      const want = BAR_DRINKS.filter((d) => this.drinkWant(d.id) > 0); B.short = want.find((d) => !this.barOk(d.id)) || null;
      const cur = want.find((d) => d === B.cur && this.barOk(d.id)) || want.filter((d) => this.barOk(d.id)).sort((x, y) => this.drinkWant(y.id) - this.drinkWant(x.id))[0] || null;
      if (cur !== B.cur) { B.cur = cur; B.t = 0; }
      B.on = !!cur && work > 0;
      if (B.on && (B.t += dt * work * (1 + 0.25 * this.lv('barSpd'))) >= cur.t) {
        B.t = 0; const q = B.outs.find((o) => o.item === cur.id); q.n++;
        if (this.barOwn(cur.ing) && ++B.used[cur.ing] >= PORTION) { B.used[cur.ing] = 0; B.ing[cur.ing].n--; }
        this.emit('made', { item: cur.id, at: q });
      }
    }
    if (S) { // Giờ Nhạc Sống
      if (S.live > 0) { if ((S.live -= dt) <= 0) this.emit('liveEnd', {}); }
      else if ((S.cool -= dt) <= 0 && (this.here.has(S) || this.has('f2manager'))) { S.live = LIVE.len; S.cool = LIVE.cool; this.emit('live', {}); }
    }
    if (this.resv) this.updateResv(dt);
  }
  get live() { return !!this.stage && this.stage.live > 0; }
  // ---------- khách tầng 2 ----------
  updateVip(c, dt) {
    if (c.state === 'goUp') { if (this.walk(c, STAIR2.a[0] - 0.2, STAIR2.a[1], dt)) this.startClimb(c, true); return; }
    if (c.state === 'down') { if (this.walk(c, STAIR2.b[0] + 0.2, STAIR2.b[1], dt)) this.startClimb(c, false); return; }
    if (c.state === 'toSeat2') {
      if (!this.walk(c, c.seat.x, c.seat.z, dt)) return;
      c.moving = false; c.dir = Math.atan2(-c.seat.dx, -c.seat.dz); c.wait = 0;
      if (c.resv) { c.state = 'sit2'; return; }
      c.state = 'wait2'; c.mood = clamp(c.mood - 20 * c.table.seats.filter((s) => s.trash).length, 0, 100); // bàn bẩn: khách VIP rất bực
      const ok = this.bar ? BAR_DRINKS.filter((d) => this.barOk(d.id)) : []; // gần như ai cũng gọi 1 ly
      if (this.bar && Math.random() < 0.92) { const m = ok.length ? ok : BAR_DRINKS; c.drink = m[Math.floor(Math.random() * m.length)].id; c.drinkT = 32; c.drinkOk = false; }
      return;
    }
    if (c.state === 'sit2') return;
    // Tầng 2 đông (hơn nửa số ghế) mà chưa có điều hoà thì bí, vui giảm dần
    const seats = this.tables2.length * 4; const full = seats - this.tables2.reduce((n, t) => n + t.seats.filter((s) => !s.who).length, 0);
    if (full > seats / 2) c.mood = Math.max(0, c.mood - dt * 0.5 * (1 - this.lv('f2ac') / 3));
    if (c.state === 'wait2') {
      c.wait += dt;
      if (c.wait > 14) c.mood -= dt * 1.3 * (1 - 0.15 * this.metaLv('patient')) * (this.fork(8) === 'B' ? 0.8 : 1);
      if (c.drink && !c.drinkOk && (c.drinkT -= dt) <= 0) { c.drink = null; c.mood -= 20; } // chờ mãi không có đồ uống
      c.mood = Math.max(0, c.mood);
      if (c.mood <= 0) { c.angry = true; this.stat.lost++; this.rateMood(c); this.emit('angry', { who: c }); c.seat.trash = c.got ? 1 : 0; this.leave2(c); return; }
      if (c.got >= c.want && (!c.drink || c.drinkOk)) this.payVip(c);
    } else if (c.state === 'eat2' && (c.t -= dt) <= 0) { this.tipVip(c, c.table); this.rateMood(c); c.seat.trash = 1; this.leave2(c); }
  }
  leave2(c) { c.seat.food = 0; c.seat.who = null; c.state = 'down'; }
  payVip(c) {
    if (c.wait < 14) c.mood = clamp(c.mood + 8, 0, 100);
    const v = Math.round(this.sellSkus(c.skus, c) * 3 * (1 + 0.4 * c.lux / c.want)) + (c.drink ? this.drinkPrice(c.drink) : 0);
    c.ate = c.want; c.state = 'eat2'; c.t = 5 + c.ate * 1.6; c.table.cash.n += v; this.income(v); this.soldVip(c.want, c.vip); if (c.drink) this.count('bar');
    this.emit('sale', { at: c.table.cash, v, mood: c.mood });
  }
  soldVip(n, vip) { this.served++; this.stat.sold += n; this.count('sold', n); this.count('f2'); if (vip) this.count('vip'); }
  tipVip(c, t) {
    const tip = Math.ceil(c.ate * this.price * (0.05 + 0.55 * c.mood / 100) * 2.5 * (c.vip ? 2 * (this.has('vip') ? 1.4 : 1) : 1) * this.tipMult * (this.live ? 1.5 : 1));
    t.cash.n += tip; this.income(tip); this.emit('tip', { at: t.cash, v: tip, mood: c.mood, who: c });
  }
  // Bàn t còn cần món này không (bánh thường và Thượng Hạng đều được)
  needAt(t, item) {
    const pz = item === 'pizza' || item === 'deluxe';
    if (t === this.resv) return pz ? this.trayPizza : this.trayDrinks(item);
    return t.seats.reduce((n, s) => { const c = s.who; return n + (c && c.state === 'wait2' ? (pz ? c.want - c.got : c.drink === item && !c.drinkOk ? 1 : 0) : 0); }, 0);
  }
  // Đặt 1 món xuống bàn: khách chờ lâu nhất trước; bàn đặt trước thì xếp lên khay chung
  serveVip(a, t) {
    if (a.cd > 0 || !a.n || a.item === 'trash' || !this.needAt(t, a.item)) return false;
    const item = a.item; const pz = item === 'pizza' || item === 'deluxe'; let to;
    if (t === this.resv) {
      const y = t.tray; if (pz) { y.p++; if (item === 'deluxe') y.lux++; } else y.d[item] = (y.d[item] || 0) + 1;
      to = { x: t.x, y: 1, z: t.z, f: 2 };
    } else {
      const s = t.seats.filter((q) => q.who && q.who.state === 'wait2' && (pz ? q.who.got < q.who.want : q.who.drink === item && !q.who.drinkOk)).sort((x, y) => y.who.wait - x.who.wait)[0]; const c = s.who;
      if (pz) { c.got++; s.food++; if (item === 'deluxe') { c.lux++; c.mood = clamp(c.mood + 4, 0, 100); } } else { c.drinkOk = true; c.mood = clamp(c.mood + 10, 0, 100); }
      to = { x: s.x - s.dx * 0.55, y: 0.9, z: s.z - s.dz * 0.55, f: 2 };
    }
    a.n--; a.cd = HAND_CD * 1.5; if (!a.n) a.item = null;
    this.emit('move', { item, from: a, to, who: a });
    return true;
  }
  playerF2(p) {
    for (const t of [...this.tables2, this.resv]) if (t && this.here.has(t) && !this.serveVip(p, t)) this.cleanSeat(p, t);
    // Lấy ly đã pha: ưu tiên món đang có khách chờ
    if (this.bar && this.here.has(this.bar)) for (const q of [...this.bar.outs].sort((x, y) => this.drinkOrders(y.item) - this.drinkOrders(x.item))) if (this.take(p, q)) break;
  }
  // ---------- bàn đặt trước ----------
  get trayFull() { const R = this.resv; return !!R && !!R.need && !this.trayPizza && BAR_DRINKS.every((d) => !this.trayDrinks(d.id)); }
  get resvInfo() { // cho giao diện: { state, t, cur, need }
    const R = this.resv; if (!R || !R.need || R.state === 'eat') return null; const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    return { state: R.state, t: Math.max(0, Math.ceil(R.t)), p: Math.min(R.tray.p, R.need.p), np: R.need.p, d: Math.min(sum(R.tray.d), sum(R.need.d)), nd: sum(R.need.d), full: this.trayFull };
  }
  updateResv(dt) {
    const R = this.resv;
    if (R.state === 'idle') {
      if ((R.t -= dt) > 0 || !this.f2Open || R.seats.some((s) => s.who || s.trash)) return;
      const ok = BAR_DRINKS.filter((q) => this.barOk(q.id)); const m = ok.length ? ok : BAR_DRINKS; // chỉ đặt món quầy đang pha được
      const d = {}; for (let i = 0; i < RESV.n; i++) { const id = m[i % m.length].id; d[id] = (d[id] || 0) + 1; }
      R.state = 'warn'; R.t = RESV.warn; R.need = { p: RESV.n + Math.floor(Math.random() * 4), d }; R.tray = { p: 0, lux: 0, d: {} };
      this.emit('resvWarn', { n: RESV.n, p: R.need.p });
    } else if (R.state === 'warn') {
      if ((R.t -= dt) > 0) return;
      R.state = 'come'; R.members = R.seats.map((s, i) => {
        const c = this.agent('customer', DOOR.x + (i % 3) * 0.5, DOOR.inZ + (i % 2) * 0.6);
        Object.assign(c, { up2: true, resv: true, seat: s, table: R, state: 'goUp', want: 0, got: 0, skus: [], mood: 70, wait: 0 }); s.who = c; this.customers.push(c); return c;
      });
      this.emit('resvCome', {});
    } else if (R.state === 'come') {
      if (!R.members.every((c) => c.state === 'sit2')) return;
      if (this.trayFull) this.resvPay(true); else { R.state = 'late'; R.t = RESV.late; this.emit('resvLate', {}); }
    } else if (R.state === 'late') {
      R.t -= dt; if (this.trayFull) this.resvPay(false);
      else if (R.t <= 0) { // không kịp: cả đoàn bỏ về
        for (const c of R.members) { c.angry = true; this.leave2(c); }
        this.rating = Math.max(0, this.rating - 2); this.stat.lost += R.members.length; this.resvReset(); this.emit('resvFail', {});
      }
    } else if (R.state === 'eat' && (R.t -= dt) <= 0) {
      for (const c of R.members) { this.tipVip(c, R); this.rateMood(c); c.seat.trash = 1; this.leave2(c); }
      this.resvReset();
    }
  }
  resvReset() { const R = this.resv; R.state = 'idle'; R.t = RESV.every[0] + Math.random() * RESV.every[1]; R.need = null; R.members = []; R.tray = { p: 0, lux: 0, d: {} }; }
  // Đủ bánh + đồ uống trước khi đoàn ngồi vào bàn: tiền ×3, vui 100%; bày kịp trong lúc chờ thêm thì trả giá thường
  resvPay(ok) {
    const R = this.resv; const n = R.need.p; const bar = Object.entries(R.need.d).reduce((v, [id, k]) => v + k * this.drinkPrice(id), 0);
    const v = Math.round((this.sellSkus(this.pickSkus(n)) * 3 * (1 + 0.4 * Math.min(1, R.tray.lux / n)) + bar) * (ok ? 3 : 1));
    R.cash.n += v; this.income(v); this.count('sold', n); this.stat.sold += n; this.count('bar', RESV.n);
    for (const c of R.members) { c.mood = ok ? 100 : 60; c.ate = n / R.members.length; c.seat.food = 1; this.served++; this.count('f2'); }
    R.state = 'eat'; R.t = 14; if (ok) this.count('resv');
    this.emit('sale', { at: R.cash, v, mood: ok ? 100 : 60 }); this.emit(ok ? 'resvOk' : 'resvLateOk', { v });
  }
  // ---------- nhân viên tầng 2 ----------
  staffF2(a, dt) {
    if (a.kind === 'bartender') { a.ready = this.walk(a, a.home[0], a.home[1], dt); if (a.ready) a.dir = Math.PI / 2; a.busy = a.ready && this.bar.on; return; }
    if (a.kind === 'grillchef') { this.grillStep(a, dt); return; }
    this.vipWaiterStep(a, dt);
  }
  // Bếp trưởng: tự lấy pizza ở thang máy về bếp, rồi đứng nướng thành Pizza Thượng Hạng
  grillStep(a, dt) {
    const G = this.grill; const src = this.liftTop.out;
    if (a.n && a.state !== 'load') { a.ready = false; a.busy = false; if (this.walk(a, G.box[0] - 0.8, G.zone.z, dt)) { a.dir = Math.PI; this.give(a, G.in); } return; }
    const room = Math.min(this.capOf(a), G.in.max - G.in.n);
    if (a.state !== 'load' && G.in.n < 2 && src.n > 0 && G.out.n < 8) a.state = 'load';
    if (a.state === 'load') {
      a.ready = false; a.busy = false;
      if (this.walk(a, LIFT2.x + 0.5, LIFT2.z + 1.5, dt)) { a.dir = Math.PI; this.take(a, src); if (a.n >= room || !src.n) a.state = null; }
      return;
    }
    a.ready = this.walk(a, a.home[0], a.home[1], dt); if (a.ready) a.dir = Math.PI; a.busy = a.ready && G.on;
  }
  // Phục vụ VIP: đồ uống đã pha → bánh → dọn bàn. Món người kia đang cầm thì không tranh
  vipWaiterStep(a, dt) {
    const mates = this.staff.filter((b) => b !== a && b.kind === 'vipwaiter'); const PZ = ['pizza', 'deluxe'];
    const same = (x, y) => x === y || (PZ.includes(x) && PZ.includes(y));
    const tables = [...this.tables2, ...(this.resv ? [this.resv] : [])];
    const open = (item) => tables.reduce((n, t) => n + this.needAt(t, item), 0) - mates.reduce((n, b) => n + (b.item && same(b.item, item) ? b.n : 0) + (!b.n && b.src && same(b.src.item, item) ? this.capOf(b) : 0), 0);
    const side = mates.length ? (mates[0].id < a.id ? 0.4 : -0.4) : 0;
    if (a.item === 'trash' || (!a.n && a.clean)) { // dọn bàn: gom đủ rồi mới ra thùng rác
      if (a.n < this.capOf(a) && a.clean && a.clean.seats.some((s) => s.trash)) { if (this.walk(a, a.clean.stand[0], a.clean.stand[1], dt)) { a.dir = Math.PI / 4; this.cleanSeat(a, a.clean); } return; }
      a.clean = a.n && a.n < this.capOf(a) ? tables.find((t) => t.seats.some((s) => s.trash) && !mates.some((b) => b.clean === t)) || null : null;
      if (a.clean || !a.n) return;
      if (this.walk(a, this.bin2.zone.x + side, this.bin2.zone.z, dt)) { a.dir = Math.PI; this.dump(a); }
      return;
    }
    if (a.src) { // đang đi lấy
      const q = a.src; const want = Math.min(this.capOf(a), open(q.item));
      if ((!q.n && !a.n) || (!a.n && want <= 0)) { a.src = null; return; }
      if (this.walk(a, a.srcAt[0] + (a.srcAt[2] ? 0 : side), a.srcAt[1] + (a.srcAt[2] ? side : 0), dt)) { a.dir = a.srcAt[2] ? -Math.PI / 2 : Math.PI; this.take(a, q); if (a.n >= want || !q.n) { if (a.n) a.src = null; } }
      return;
    }
    if (a.n) { // mang tới bàn: bàn có khách chờ lâu nhất, tránh bàn người kia đang tới
      const age = (t) => (t === this.resv ? 20 : Math.max(0, ...t.seats.map((s) => (s.who && s.who.state === 'wait2' ? s.who.wait : 0))));
      if (!a.tbl || !this.needAt(a.tbl, a.item)) a.tbl = tables.filter((t) => this.needAt(t, a.item) > 0).sort((x, y) => mates.some((b) => b.n && b.tbl === x) - mates.some((b) => b.n && b.tbl === y) || age(y) - age(x))[0] || null;
      if (a.tbl) { a.idle = 0; if (this.walk(a, a.tbl.stand[0], a.tbl.stand[1] + side, dt)) { a.dir = Math.atan2(a.tbl.x - a.x, a.tbl.z - a.z); this.serveVip(a, a.tbl); } return; }
      if ((a.idle = (a.idle || 0) + dt) < 2) return;
      const q = a.item === 'pizza' ? this.liftTop.out : a.item === 'deluxe' ? this.grill.out : this.bar.outs.find((o) => o.item === a.item); // không ai cần nữa: trả lại chỗ cũ
      const at = a.item === 'pizza' ? this.liftTop.zone : a.item === 'deluxe' ? this.grill.zone : this.bar.zone;
      if (this.walk(a, at.x, at.z, dt)) this.give(a, q);
      return;
    }
    a.tbl = null;
    const go = (q, at) => { a.src = q; a.srcAt = at; };
    if (this.bar) { const q = this.bar.outs.filter((o) => o.n > 0 && open(o.item) > 0).sort((x, y) => y.n - x.n)[0]; if (q) { go(q, [this.bar.zone.x, q.z, 1]); return; } }
    if (open('pizza') > 0) {
      const G = this.grill; const L = this.liftTop.out; const cook = G && (this.has('f2chef') || this.here.has(G));
      if (G && G.out.n) { go(G.out, [G.box[0] + 1.2, G.zone.z]); return; }
      // Có bếp trưởng thì chờ bánh Thượng Hạng; khách chờ quá 12 giây thì mang bánh thường
      if (L.n && (!cook || this.tables2.some((t) => t.seats.some((s) => s.who && s.who.state === 'wait2' && s.who.wait > 12 && s.who.got < s.who.want)))) { go(L, [LIFT2.x - 0.3, LIFT2.z + 1.5]); return; }
    }
    if (this.bin2) { a.clean = tables.filter((t) => t.seats.some((s) => s.trash) && !mates.some((b) => b.clean === t)).sort((x, y) => y.seats.filter((s) => s.trash).length - x.seats.filter((s) => s.trash).length)[0] || null; if (a.clean) return; }
    if (this.walk(a, 4.4 + side * 2, 0.6, dt)) a.dir = 0;
  }
  // ---------- cảnh báo tầng, gợi ý tầng 2 ----------
  // Việc gấp ở 1 tầng (chữ ngắn) để hiện dấu đỏ trên nút 1F / 2F; null = ổn
  alertOf(f) {
    if (f === 2) {
      if (!this.has('floor2')) return null; const R = this.resvInfo;
      if (R && !R.full && (R.state !== 'warn' || R.t < 30)) return R.state === 'warn' ? 'Đoàn đặt bàn sắp tới' : 'Đoàn đặt bàn đang chờ';
      if (this.tables2.some((t) => t.seats.some((s) => s.who && s.who.state === 'wait2' && s.who.mood < 25))) return 'Khách VIP sắp bỏ về';
      if (this.bar && this.bar.short) return 'Skybar hết nguyên liệu';
      if (this.lift.jam && this.pizzaOrders2(false) > 0) return 'Thang máy kẹt bánh';
      if (this.bin2 && this.tables2.length && this.tables2.every((t) => t.seats.filter((s) => s.trash).length >= 2)) return 'Bàn VIP đang bẩn';
      return null;
    }
    if (this.fault) return FAULTS[this.fault.k].name;
    if (this.soldOut.length) return 'Bếp hết nguyên liệu';
    if (this.party && this.party.state === 'on' && this.party.t < 30) return 'Đoàn khách sắp hết giờ';
    if (this.book && !this.book.out && this.book.due - this.time < 25 && this.deliv.in.n < this.book.n) return 'Đơn hẹn giờ sắp trễ';
    if (this.queue.some((c) => !c.got && c.mood < 15)) return 'Khách sắp bỏ về';
    return null;
  }
  hint2() {
    const p = this.player; const at = (text, x, z) => ({ text, x, z, f: 2 }); const zs = (s) => [s.zone.x, s.zone.z];
    if (p.n && p.item !== 'trash' && p.holdT > 12 && this.bin2) return at('Không bỏ đồ xuống được? Đứng ở thùng rác 1 giây để bỏ hết', ...zs(this.bin2));
    if (p.item === 'trash') return this.bin2 ? at('Bỏ rác vào thùng', ...zs(this.bin2)) : { text: 'Chưa có thùng rác ở tầng 2: mang rác xuống tầng 1', x: BIN_AT[0], z: BIN_AT[1] };
    const all = [...(this.resv ? [this.resv] : []), ...this.tables2];
    if (p.n) {
      const t = all.find((q) => this.needAt(q, p.item) > 0); if (t) return at(t === this.resv ? 'Xếp lên khay của bàn đặt trước' : 'Mang tới bàn khách đang chờ', t.x, t.z);
      if (p.item === 'pizza' && this.grill) return at('Đặt pizza lên Bếp Lộ Thiên', ...zs(this.grill));
    }
    const R = this.resvInfo; const s = R && (R.state === 'warn' ? `Đoàn đặt bàn tới sau ${R.t} giây` : R.state === 'late' ? `Đoàn đặt bàn chờ thêm ${R.t} giây` : 'Đoàn đặt bàn đang lên');
    if (R) return { text: `${s}: bánh ${R.p}/${R.np}, đồ uống ${R.d}/${R.nd}${R.full ? ' · đã đủ' : ''}` };
    if (!p.n && this.bar && !this.has('f2tender') && BAR_DRINKS.some((d) => this.drinkOrders(d.id) > 0)) return this.bar.short ? { text: 'Skybar hết nguyên liệu: chờ thang máy chở lên' } : at('Đứng ở Skybar để pha đồ uống', ...zs(this.bar));
    if (!p.n && !this.has('f2waiter1') && this.pizzaOrders2(false) > 0) return this.liftTop.out.n || (this.grill && this.grill.out.n) ? at('Lấy pizza ở thang máy mang cho khách VIP', ...zs(this.liftTop)) : { text: 'Hết bánh ở tầng 2: bỏ pizza vào thang máy ở bếp tầng 1', x: this.lift.zone.x, z: this.lift.zone.z };
    if (this.stage && this.stage.live <= 0 && this.stage.cool <= 0 && !this.has('f2manager')) return at('Sân khấu sẵn sàng! Đứng vào để mở Giờ Nhạc Sống', ...zs(this.stage));
    if (this.fault || this.party) return null;
    const pad = this.openPads().filter((q) => q.f === 2).map((q) => ({ q, left: this.costOf(q) - (this.paid[q.id] || 0) })).sort((x, y) => x.left - y.left)[0];
    return pad ? (this.money >= pad.left ? at(`Mở ${pad.q.name}`, ...pad.q.at) : { text: `Cần ${(pad.left - this.money).toLocaleString('vi')} xu → ${pad.q.name}` }) : null;
  }
}
