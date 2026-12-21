# Công thức bóc tách — Xingfa X55+ · Cửa sổ mở quay 2 cánh + quạt kính fix phía trên

Nguồn đối chiếu:

- Bản vẽ: `docs/anh-va-file -mau-boc-tach/Cửa sổ 2 cánh X55+ fix.dwg` (kèm bản `Cửa sổ 2 cánh X55+ fix.dxf` đã chuyển đổi từ DWG).
- Rule áp dụng: `backend/src/main/resources/rules/xingfa/x55/cua-so/mo-quay-2-canh-co-fix.yaml`.
- Ca mẫu vàng: `backend/src/test/resources/rule-cases/xingfa/x55/cua-so/mo-quay-2-canh-co-fix/case-01.yaml` (đã PASS `RuleGoldenMasterTest`).

## 1. Phạm vi và đầu vào

Sản phẩm: 01 bộ cửa sổ 2 cánh mở quay (cánh lấn khung 25 mm, mở ngoài), phía trên có 01 quạt kính cố định (fix) cao 500 mm; giữa 2 cánh có khe 5 mm, cánh 1 gắn đố động; dưới quạt fix là thanh **đố T** ngang giữ kính fix.

| Đầu vào | Ký hiệu | Giá trị mẫu | Ghi chú |
|---|---|---|---|
| Rộng khung (kích thước sản xuất) | `W` | 1387 mm | Dimension "khung <>" trên bản vẽ |
| Cao khung (kích thước sản xuất) | `H` | 2044 mm | Dimension "khung <>" trên bản vẽ |
| Số cánh mở quay | `n_canh` | 2 | Cố định theo mẫu (2 cánh) |
| Cao quạt fix | `h_fix` | 500 mm | Tính từ mép ngoài khung trên xuống đường tâm chia fix/cánh |
| Độ dày kính | `kinh_day` | 8.38 mm | Theo chuẩn hệ X55 (`system.yaml`) |

Cấu tạo đọc từ bản vẽ (trình tự từ trên xuống, tính từ mép ngoài khung trên):

1. Khung trên (chân kính fix) — mặt dựng 50.
2. Kính fix nằm trong túi khung: mép kính cách mép ngoài khung 31.2 mỗi bên, chập vào túi 18.8.
3. **Đố T** ngang (profile X3313S, cao 50): mép trên đố cách mép ngoài khung `h_fix − 37.5` = 462.5; 37.5 trên đường tâm fix, 12.5 dưới đường tâm (cánh lấn lên).
4. 2 cánh mở quay: mép ngoài cánh cách mép ngoài khung 25 (chân chủ khung 20 + khe hở cánh–khung 5) ở 3 bên; dưới quạt fix cánh đá vào mép dưới đố T.
5. Khe giữa 2 cánh 5 mm; cánh 1 gắn **đố động** (profile X3323S) chạy dọc giữa kính cánh.

Kiểm tra tổng: `2×666 + 5 + 2×25 = 1387 = W` ✓ và `500 + 12.5 + 1506.5 + 25 = 2044 = H` ✓.

## 2. Thông số hệ X55+ (suy ra từ bản vẽ)

| Ký hiệu | Giá trị | Ý nghĩa | Cách suy ra từ bản vẽ |
|---|---|---|---|
| `chan_chu` | 20 | Bề rộng chân chủ khung (cánh đá vào chân này) | Mép chân chủ khung tại +20 từ mép ngoài (mép trong mặt cắt ngang, x = 9172.9 với mép ngoài 9152.9); trùng bậc 20 trong mặt cắt profile X3318S |
| `lap` | 25 | Cánh lấn khung = `chan_chu + 5` | Mép ngoài cánh +25 từ mép ngoài khung; trùng dimension 25 ở tiết diện dọc |
| `khe` | 5 | Khe hở cánh–khung và khe giữa 2 cánh | 3 dimension 5.01 / 4.99 / 5.01 ở mặt cắt ngang |
| `cao_do_T` | 50 | Chiều cao đố T | 512.5 − 462.5 = 50 (đúng), đố T kết thúc đúng mép trên cánh |
| `lap_do` | 12.5 | Phần đố T dưới đường tâm fix (cánh lấn lên đố T) | Dimension 12.5 (mép trên cánh − đường tâm fix) |
| `tenon` | 20 | Đố T thò vào chân khung mỗi đầu | Đố T dài 1347 = W − 40, hai đầu chạm lưng chân chủ 2 bên |
| `khe_do_dong` | 30 | Khe đầu đố động mỗi đầu | Đố động 1446.1 so với cánh 1506.5, trừ ~30 mỗi đầu chờ phụ kiện đầu cánh |
| `d_kinh_canh` | 58 | Trừ kính cánh mỗi cạnh | Mép kính cánh −58 từ mép cánh (nep mo ngoai: 666 − 550 = 116); trùng bậc 58.01 trong mặt cắt profile X3202S |
| `lep_kinh_fix` | 31.2 | Lép kính fix mỗi bên | Mép kính fix −31.2 từ mép ngoài khung (nep mo trong: 1387 − 1324.6 = 124.8); trùng bậc 31.2 trong mặt cắt profile X3318S |
| `g_kinh_fix` | 18.8 | Kính fix chập vào túi khung mỗi cạnh | = `cao_do_T − lep_kinh_fix` (mép túi tại 50, mép kính tại 31.2), khớp cả 4 cạnh kính fix |

Các hằng số này là đặc trưng bộ profile X55+ đang dùng (mã nội bộ `BWD-X…`), không phải hằng số chung cho mọi hệ.

## 3. Công thức

Quy ước: mm; góc cắt ghi 2 đầu thanh ("đầu 1-đầu 2"); `n = n_canh`.

### 3.1. Khung bao — `BWD-X3318S`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng khung | `H` | 45-45 | 2 | 2044 |
| Thanh ngang khung | `W` | 45-45 | 2 | 1387 |

### 3.2. Đố T — `BWD-X3313S` (profile chữ T 75×54.8)

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đố T ngang | `do_T = W − 2×tenon` | 90-90 | 1 | 1347 |

Đố T dài đúng bằng khoảng cách giữa 2 lưng chân chủ khung (`W − 2×20`), hai đầu cắt phẳng đá vào chân khung.

### 3.3. Cánh mở quay — `BWD-X3202S`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng cánh | `canh_cao = H − h_fix − (cao_do_T − lap_do)` | 45-90 | `2n` = 4 | 1506.5 |
| Ngang trên cánh | `canh_rong = (W − 2×lap − khe_giua) / n` | 45-45 | `n` = 2 | 666 |
| Ngang dưới cánh | `canh_rong` | 90-90 | `n` = 2 | 666 |

Trong đó: `cao_do_T − lap_do = 37.5` là phần đố T nằm trên đường tâm fix (phần cánh không dùng được).

Quy ước góc cắt chốt bởi xưởng (2026-12-19): **lép kính (sập kính X3295 + nẹp kính fix X3296) cắt 90° toàn bộ**; **ngang dưới cánh cắt 90-90 hai đầu**; thanh đứng cánh cắt 45-90 (45 phía trên, 90 phía dưới) để ghép với ngang dưới cắt phẳng — giống chuẩn cánh cửa đi mẫu Dâng (`X3303S` 45-90). Chiều dài ngang dưới giữ bằng ngang trên theo bản vẽ (cánh hình chữ nhật); nếu xưởng bào mộng 2 đầu như cửa đi (+36) thì cần chốt số bù.

### 3.4. Đố động — `BWD-X3323S` (gắn cánh 1, chạy dọc giữa kính cánh)

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đố động | `do_dong = canh_cao − 2×khe_do_dong` | 90-90 | 1 | 1446.5 |

### 3.5. Kính và sập kính — `BWD-X3295`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Kính cánh — rộng | `kinh_canh_rong = canh_rong − 2×d_kinh_canh` | — | `n` = 2 | 550 |
| Kính cánh — cao | `kinh_canh_cao = canh_cao − 2×d_kinh_canh` | — | `n` = 2 | 1390.5 |
| Sập kính cánh — dọc | `kinh_canh_cao` | 90-90 | `2n` = 4 | 1390.5 |
| Sập kính cánh — ngang | `kinh_canh_rong` | 90-90 | `2n` = 4 | 550 |

Sập kính: mỗi tấm kính cánh dùng 2 dọc + 2 ngang (2 cánh = 4 + 4).

### 3.6. Kính fix và nẹp giữ kính — `BWD-X3296`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Kính fix — rộng | `kinh_fix_rong = W − 2×lep_kinh_fix` | — | 1 | 1324.6 |
| Kính fix — cao | `kinh_fix_cao = h_fix − cao_do_T` | — | 1 | 450 |
| Nẹp kính fix (trên + dưới) | `nep_fix = W − 2×cao_do_T` | 90-90 | 2 | 1287 |

Kính fix: mép trên nằm trong túi khung trên, mép dưới chập vào đố T 18.8; chiều cao suy ra `= (h_fix − 37.5 + 18.8) − 31.2 = h_fix − 49.9 ≈ h_fix − 50` (bản vẽ ghi 450.1). Hai bên kính fix nằm trong túi chân khung (không nẹp), cố định bằng silicone.

Diện tích kính = `rộng × cao / 1.000.000` (m²), làm tròn 2 chữ số thập phân.

## 4. Đối chiếu với bản vẽ mẫu

Chạy công thức với `W=1387, H=2044, h_fix=500, n=2` — khớp **100%** các kích thước ghi trên bản vẽ (dimension override):

| Kích thước trên bản vẽ | Giá trị bản vẽ | Công thức | Kết quả | Chênh |
|---|---|---|---|---|
| khung ngang | 1387 | `W` | 1387 | 0 |
| khung đứng | 2044 | `H` | 2044 | 0 |
| đố T | 1347 | `1387 − 40` | 1347 | 0 |
| cánh (rộng, ×2) | 666 | `(1387 − 50 − 5)/2` | 666 | 0 |
| Cánh (cao) | 1506.5 | `2044 − 500 − 37.5` | 1506.5 | 0 |
| đố động | 1446.08 | `1506.5 − 60` | 1446.5 | 0.42 |
| khe cánh–khung / khe giữa | 5.01 / 4.99 / 5.01 | `khe = 5` | 5 | ≤ 0.01 |
| mép cánh trên đường tâm fix | 12.5 | `lap_do` | 12.5 | 0 |
| mép cánh dưới so mép khung | 25 | `lap` | 25 | 0 |
| kính fix (rộng × cao, vẽ) | 1324.6 × 450.1 | `1387 − 62.4` × `500 − 50` | 1324.6 × 450 | ≤ 0.1 |
| kính cánh (rộng × cao, vẽ) | 550.1 × 1390.1 | `666 − 116` × `1506.5 − 116` | 550 × 1390.5 | ≤ 0.4 |
| nẹp kính fix (vẽ) | 1287 (x = 50→1337) | `1387 − 100` | 1287 | 0 |

## 5. Trường hợp biên

- **Đổi cao quạt fix**: chỉ cần đổi `h_fix` (ví dụ 400/600) — mọi công thức tự scale; cánh cao/thấp theo, kính fix đổi chiều cao.
- **Kích thước tối thiểu**: cần `W > 2×lap + khe_giua + 2×d_kinh_canh` (mẫu 1387 thoả) và `H > h_fix + (cao_do_T − lap_do) + lap + 2×d_kinh_canh + chiều cao cánh tối thiểu`.
- **Kính fix = 0** (không có fix): không áp dụng rule này — dùng rule cửa sổ mở quay 2 cánh thường (`mo-quay-2-canh.yaml`); công thức trong rule này giả định luôn có đố T + quạt fix.
- **Kích thước âm**: engine chặn khi bất kỳ chiều dài tính ra ≤ 0 (`Chiều dài không hợp lệ`).

## 6. Phụ kiện (chưa đưa vào rule — chờ xưởng chốt)

Bản vẽ có vẽ phụ kiện nhưng số lượng/loại cần xác nhận trước khi đưa vào BOM:

1. **Khóa** `CZS319.1` (36 × 178.6): vẽ 01 bộ — khả năng cho cánh chính; cánh đố động có thể cần chốt nhấn.
2. **Gioăng kính** `EP041H` ×8 + `EP017E` ×8: cặp gioăng ở mép kính; bản vẽ thể hiện 4 vị trí ở tiết diện dọc + 4 vị trí ở mặt cắt ngang, có thể thiếu gioăng 2 bên kính fix (2 cặp).
3. **`SN-EP163K`** ×10 (6 × 7): nhận diện chưa chắc chắn (bản lề/đế đố/vít) — cần xưởng xác nhận tên và số lượng.

## 7. Điểm cần xưởng xác nhận

1. **`d_kinh_canh = 58`**: suy ra từ mép kính vẽ (550.1/1390.1 so với cánh 666/1506.5) và bậc 58.01 trong mặt cắt profile X3202S — chênh lệch ±0.4 so với hình vẽ.
2. **`khe_do_dong = 30`**: đố động vẽ 1446.08, công thức cho 1446.5 (chênh 0.42) — cần chốt ý đồ 30 hay 30.2 mỗi đầu.
3. **Góc cắt khung 45-45 toàn bộ**: bản vẽ vẽ đường 45° tại 4 góc khung; khác với cửa đi (chân khung 90) vì cửa sổ treo trong ô chờ. Góc lép kính (90 toàn bộ) và ngang dưới cánh (90-90) đã chốt bởi xưởng ngày 2026-12-19; riêng khung chưa được phản hồi — tạm giữ 45-45 theo bản vẽ.
4. **Mã profile đầy đủ**: bản vẽ ghi ngắn `X3318S / X3202S / X3313S / X3296`; rule đang dùng `BWD-X…` theo quy ước dự án (cửa đi có mã dạng `17/BWD-X3328S`) — cần đối chiếu catalog nhà cung cấp để chốt tiền tố.
5. **`lep_kinh_fix = 31.2` / `g_kinh_fix = 18.8`**: khớp hình vẽ và mặt cắt profile X3318S, nhưng là số lẻ — có thể ý đồ thiết kế là 30/20; cần chốt trước khi chuẩn hoá bảng tham số hệ.
6. Cánh 1 (mang đố động) và cánh 2 trong bản vẽ không ghi rõ bên nào nhận bản lề/khóa — khi tách BOM phụ kiện cần bổ sung quy ước cánh trái/phải.
