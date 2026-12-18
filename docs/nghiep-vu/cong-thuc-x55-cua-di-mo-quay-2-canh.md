# Công thức bóc tách — Xingfa X55 · Cửa đi mở quay 2 cánh + vách kính 2 bên

Nguồn đối chiếu:

- Bản vẽ: `docs/anh-va-file -mau-boc-tach/Bản vẽ Mẫu Dâng1.dxf` (mã cửa D1/D2).
- Bảng bóc tách: `docs/anh-va-file -mau-boc-tach/Bảng Bóc Tách Mẫu Dâng.xlsx`, sheet `Bảng Bóc Tách` (bản cập nhật góc cắt).
- Rule áp dụng: `backend/src/main/resources/rules/xingfa/x55/cua-di/mo-quay-2-canh.yaml`.
- Ca mẫu vàng: `backend/src/test/resources/rule-cases/xingfa/x55/cua-di/mo-quay-2-canh/case-01.yaml`.

## 1. Phạm vi và đầu vào

Sản phẩm: 01 bộ cửa đi 2 cánh mở quay ở giữa; 2 ô vách kính cố định 500 mm hai bên; khe 2 mm giữa các ô (có nối khung).

| Đầu vào | Ký hiệu | Giá trị mẫu | Ghi chú |
|---|---|---|---|
| Rộng cửa (kích thước sản xuất) | `W` | 1366 mm | Đã trừ khe hở ô chờ |
| Cao (kích thước sản xuất) | `H` | 2220 mm | Chung cho cửa và vách |
| Số cánh | `n_canh` | 2 | |
| Rộng 1 ô vách | `vach_w` | 500 mm | 2 ô, mỗi bên 1 ô |
| Số ô vách | `n_vach` | 2 | `0` nếu cửa không vách |
| Độ dày kính | `kinh_day` | 8.38 mm | Kính dán |

Tổng rộng bộ = `2×500 + 2×2 + 1366 = 2370 mm` (2 mm là khe có nối khung).

Nếu đầu vào là kích thước ô chờ: `W_sx = W_ô_chờ − khe_hở_ngang`, `H_sx = H_ô_chờ − khe_hở_dọc` (sheet `Số Đo Tính Toán`), rồi mới áp các công thức dưới.

## 2. Thông số hệ X55 (suy ra từ mẫu)

| Ký hiệu | Giá trị | Ý nghĩa | Cách suy ra từ mẫu |
|---|---|---|---|
| `a` | 45.5 | Mặt dựng khung bao (cạnh đứng) | `(W − 2×637.5)/2` |
| `a_head` | 41 | Mặt dựng ngang trên khung bao | `H − cánh_cao − g_floor` = 2220 − 2169 − 10 |
| `g_floor` | 10 | Khe chân cánh với sàn | Bản vẽ ghi 10 |
| `d_kinh_ngang` | 127.5 | Trừ kính theo chiều rộng cánh | `637.5 − 510` |
| `d_kinh_cao` | 178 | Trừ kính theo chiều cao cánh | `2169 − 1991` |
| `gia_ngang_duoi` | 36 | Ngang dưới dài hơn ngang trên | `673.5 − 637.5` (18 mm mỗi đầu, cắt 90-90) |
| `mat_dung_vach` | 26.5 | Mặt dựng khung vách | `(500 − 447)/2` = `(2220 − 2167)/2` |

Các hằng số này là đặc trưng bộ profile X55 đang dùng (mã nội bộ `BWD-X...`), không phải hằng số chung cho mọi hệ.

## 3. Công thức

Quy ước: mm; `n = n_canh`; góc cắt ghi 2 đầu thanh theo đúng thứ tự bảng bóc tách.

### 3.1. Khung bao cửa đi — `17/BWD-X3328S`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng | `H` | 45-90 | 2 | 2220 |
| Thanh ngang (đầu khung) | `W` | 45-45 | 1 | 1366 |

### 3.2. Cánh cửa đi

| Chi tiết | Profile | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|---|
| Thanh đứng cánh | `17/BWD-X3303S` | `canh_cao = H − a_head − g_floor` | 45-90 | `2n` = 4 | 2169 |
| Ngang trên cánh | `17/BWD-X3303S` | `canh_rong = (W − 2a)/n` | 45-45 | `n` = 2 | 637.5 |
| Ngang dưới cánh | `BWD-X3304S` | `canh_rong + gia_ngang_duoi` | 90-90 | `n` = 2 | 673.5 |
| Đố động | `BWD-X3323S` | `canh_cao` | 45-45 | 1 | 2169 |

### 3.3. Vách kính cố định — `17/BWD-X3209S`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng khung vách | `H` | 45-90 | `2×n_vach` = 4 | 2220 |
| Thanh ngang khung vách | `vach_w` | 45-45 | `2×n_vach` = 4 | 500 |

### 3.4. Kính và sập kính — `BWD-X3295`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Kính cánh — rộng | `kinh_canh_rong = canh_rong − d_kinh_ngang` | — | 1 tấm/cánh = 2 | 510 |
| Kính cánh — cao | `kinh_canh_cao = canh_cao − d_kinh_cao` | — | 1 tấm/cánh = 2 | 1991 |
| Sập kính cánh — dọc | `kinh_canh_cao` | 90-90 | `2n` = 4 | 1991 |
| Sập kính cánh — ngang | `kinh_canh_rong` | 90-90 | `2n` = 4 | 510 |
| Kính vách — rộng | `kinh_vach_rong = vach_w − 2×mat_dung_vach` | — | `n_vach` = 2 | 447 |
| Kính vách — cao | `kinh_vach_cao = H − 2×mat_dung_vach` | — | `n_vach` = 2 | 2167 |
| Sập kính vách — dọc | `kinh_vach_cao` | 45-45 | `n_vach` = 2 | 2167 |
| Sập kính vách — ngang | `kinh_vach_rong` | 45-45 | `n_vach` = 2 | 447 |

Sập kính: mỗi tấm cánh dùng 2 dọc + 2 ngang (2 cánh = 4+4); mỗi ô vách dùng 1 dọc + 1 ngang (2 ô = 2+2, đã xác nhận theo xưởng).

Diện tích kính = `rộng × cao / 1.000.000` (m²), làm tròn 2 chữ số thập phân.

### 3.5. Phụ kiện nhôm

| Chi tiết | Profile | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|---|
| Ốp chân cửa đi | `BWD-X3329S` | `W − 2a − 2` | 90-90 | 1 | 1273 |
| Nối khung | `BWD-X03300` | `H − 20` | 45-45 | số mối nối = `n_vach` = 2 | 2200 |

`nối khung`: 1 thanh cho mỗi mối nối giữa cửa và vách (khe 2 mm), ngắn hơn `H` 10 mm mỗi đầu.

## 4. Đối chiếu với bảng bóc tách mẫu

Chạy công thức với `W=1366, H=2220, n=2, vach_w=500, n_vach=2` cho kết quả khớp **100%** 14 dòng BOM (kể cả góc cắt):

| # | Tên gọi | Mã nhôm | Công thức | Góc cắt | Dài (mm) | SL |
|---|---|---|---|---|---|---|
| 1 | Khung cánh cửa đi 55 | 17/BWD-X3328S | `H` | 45-90 | 2220 | 2 |
| 2 | Khung cánh cửa đi 55 | 17/BWD-X3328S | `W` | 45-45 | 1366 | 1 |
| 3 | Cánh cửa đi 55 | 17/BWD-X3303S | `H − 41 − 10` | 45-90 | 2169 | 4 |
| 4 | Cánh cửa đi 55 | 17/BWD-X3303S | `(W − 91)/2` | 45-45 | 637.5 | 2 |
| 5 | Ngang cánh dưới 55 | BWD-X3304S | `637.5 + 36` | 90-90 | 673.5 | 2 |
| 6 | Đố động cửa đi 55 | BWD-X3323S | `H − 51` | 45-45 | 2169 | 1 |
| 7 | Khung bao vách | 17/BWD-X3209S | `H` | 45-90 | 2220 | 4 |
| 8 | Khung bao vách | 17/BWD-X3209S | `vach_w` | 45-45 | 500 | 4 |
| 9 | Sập kính cửa đi | BWD-X3295 | `2169 − 178` | 90-90 | 1991 | 4 |
| 10 | Sập kính cửa đi | BWD-X3295 | `637.5 − 127.5` | 90-90 | 510 | 4 |
| 11 | Sập kính vách kính | BWD-X3295 | `2220 − 53` | 45-45 | 2167 | 2 |
| 12 | Sập kính vách kính | BWD-X3295 | `500 − 53` | 45-45 | 447 | 2 |
| 13 | Ốp chân cửa đi 55 | BWD-X3329S | `1366 − 91 − 2` | 90-90 | 1273 | 1 |
| 14 | Nối khung | BWD-X03300 | `2220 − 20` | 45-45 | 2200 | 2 |

## 5. Trường hợp biên

- **Không vách** (`n_vach = 0`): bỏ toàn bộ dòng khung vách, kính vách, sập kính vách, nối khung; cửa vẫn đủ 1 bộ như trên.
- **1 vách**: `n_vach = 1` → khung vách 2 dọc + 2 ngang, kính 1 tấm, nối khung 1 thanh.
- **Khác 2 cánh**: `canh_rong` vẫn tính theo `n_canh`; đố động và khe giữa chỉ áp dụng cho cửa 2 cánh.
- **Kích thước âm**: chặn khi `W ≤ 2a` hoặc `H ≤ a_head + g_floor` hoặc `vach_w ≤ 53`.

## 6. Điểm cần xưởng xác nhận

1. `gia_ngang_duoi = 36`: ngang dưới cắt 90-90, dài hơn ngang trên 36 mm (18 mm mỗi đầu) — đã khớp với góc cắt cập nhật; cần chốt lại nếu đổi quy cách profile.
2. Các hằng số 45.5 / 41 / 127.5 / 178 / 26.5 là đặc trưng bộ profile X55 nội bộ, nên chốt thành bảng tham số chuẩn của xưởng.
3. Bộ phụ kiện (bản lề, tay nắm, khoá đa điểm, gioăng) chưa có trong bảng mẫu nên chưa đưa vào rule.
