# Công thức bóc tách — Xingfa X93 · Cửa đi mở trượt 2 cánh (+ Fix trên)

> **Bản nhôm dày 2.0 mm.** Biến thể 1.8 mm chưa làm (cần bảng mã profile và bảng bóc tách mẫu của bản 1.8; công thức cắt của bản 1.8 khác bản 2.0).

Nguồn đối chiếu:

- Bản vẽ: `C:\Users\Admin\Desktop\mẫu bt\4. Bản vẽ sản xuất D1226-17 Npp Đường Kí - 10.12.26.pdf` (cửa D1, "01 Cửa Đi Mở Trượt 2 Cánh + Fix", nhôm dày 2.0 mm).
- Bảng bóc tách: `C:\Users\Admin\Desktop\mẫu bt\Bảng Bóc Tách D1226-17.xlsx`, sheet `Bảng Bóc Tách`.
- Rule áp dụng: `backend/src/main/resources/rules/xingfa/x93/cua-di/mo-truot-2-canh.yaml`.
- Ca mẫu vàng: `backend/src/test/resources/rule-cases/xingfa/x93/cua-di/mo-truot-2-canh/case-01.yaml` (có fix), `case-02.yaml` (không fix).

## 1. Phạm vi và đầu vào

Sản phẩm: 01 bộ cửa đi trượt 2 cánh ray đôi; phía trên là vách fix chia 2 ô kính.

| Đầu vào | Ký hiệu | Giá trị mẫu | Ghi chú |
|---|---|---|---|
| Rộng cửa (kích thước sản xuất) | `W` | 1500 mm | Đã trừ khe hở ô chờ |
| Cao (kích thước sản xuất) | `H` | 2830 mm | Tính cả vùng fix |
| Số cánh | `n_canh` | 2 | |
| Có fix trên hay không | `co_fix` | 1 | `0` = biến thể không fix |
| Cao vùng fix | `f_fix` | 530 mm | Từ mép trên phủ bì tới tim thanh ray fix |
| Số ô kính trên fix | `n_o_fix` | 2 | |
| Độ dày kính | `kinh_day` | 8.38 mm | Kính dán an toàn |

Nếu đầu vào là kích thước ô chờ: `W_sx = W_ô_chờ − khe_hở_ngang`, `H_sx = H_ô_chờ − khe_hở_dọc` (sheet `Số Đo Tính Toán`), rồi mới áp các công thức dưới.

## 2. Thông số hệ X93 (suy ra từ mẫu)

| Ký hiệu | Giá trị | Ý nghĩa | Cách suy ra từ mẫu |
|---|---|---|---|
| `a_canh` | 28 | Mỗi bên cánh thụt vào khung | `(W − 2×722)/2` |
| `g_canh` | 18 | Trừ cao cánh khi có fix | `H − f_fix − canh_cao` = 2830 − 530 − 2282 |
| `b_doc_fix` | 65 | Trừ cao các thanh đứng vùng fix | `f_fix − 465` |
| `mat_khung_fix` | 49 | Mặt khung + vách biên tại vùng fix | Đo trên bản vẽ theo tỉ lệ `W` |
| `do_giua_fix` | 33 | Đố giữa 2 ô fix (2 sập kính lưng tựa nhau) | Đo trên bản vẽ theo tỉ lệ `W` |
| `k` | 12 | Khấu kính 8.38 mỗi cạnh | Quy ước xưởng, **chờ chốt** |
| `d_kinh_ngang` | 88 | Trừ kính theo rộng cánh | `62 + 50 − 2k` (đứng trơn + đứng móc) |
| `d_kinh_cao` | 70 | Trừ kính theo cao cánh | `27 + 67 − 2k` (ngang trên + ngang dưới cánh) |
| `g_canh_khong_fix` | 47 | Trừ cao cánh khi không fix | Chưa có mẫu, **chờ xưởng chốt** |

Các hằng số này là đặc trưng bộ profile X93 dày 2.0 mm đang dùng (mã nội bộ `BWD-X...`), không phải hằng số chung cho mọi hệ.

## 3. Công thức

Quy ước: mm; `n = n_canh`; góc cắt ghi 2 đầu thanh theo đúng thứ tự bảng bóc tách.

Biến dẫn xuất:

| Biến | Công thức | Kết quả mẫu |
|---|---|---|
| `canh_rong` | `(W − 2×a_canh) / n_canh` | 722 |
| `canh_cao` | `H − co_fix×(f_fix + g_canh) − (1 − co_fix)×g_canh_khong_fix` | 2282 |
| `doc_fix` | `f_fix − b_doc_fix` | 465 |
| `kinh_canh_rong` | `canh_rong − d_kinh_ngang` | 634 |
| `kinh_canh_cao` | `canh_cao − d_kinh_cao` | 2212 |
| `kinh_fix_rong` | `(W − 2×mat_khung_fix − (n_o_fix − 1)×do_giua_fix) / n_o_fix + 2k` | 708.5 |
| `kinh_fix_cao` | `doc_fix + 2k` | 489 |

### 3.1. Khung bao — luôn có

| Chi tiết | Profile | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|---|
| Khung đứng | `BWD-X1543A` | `H` | 90-90 | 2 | 2830 |
| Khung ngang dưới | `BWD-X1942A` | `W` | 45-45 | 1 | 1500 |
| Khung ngang trên | `BWD-X1551A` | `W` | 45-45 | 1 | 1500 |

### 3.2. Cánh trượt

| Chi tiết | Profile | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|---|
| Đứng móc cánh | `16/BWD-X1547A` | `canh_cao` | 90-90 | `n` = 2 | 2282 |
| Đứng trơn cánh | `16/BWD-X1546A` | `canh_cao` | 90-90 | `n` = 2 | 2282 |
| Ngang dưới cánh | `16/BWD-X1555A` | `canh_rong` | 45-45 | `n` = 2 | 722 |
| Ngang trên cánh | `BWD-X1554A` | `canh_rong` | 45-45 | `n` = 2 | 722 |

### 3.3. Vùng fix phía trên — nhân `co_fix`, bằng 0 thì rơi khỏi BOM

| Chi tiết | Profile | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|---|
| Ốp khung cánh | `BWD-1549A` | `doc_fix` | 90-90 | `co_fix×2` = 2 | 465 |
| Sập kính đứng (đố giữa) | `BWD-X00101` | `doc_fix` | 45-45 | `co_fix×(n_o_fix − 1)×2` = 2 | 465 |
| Sập kính ngang | `BWD-X00101` | `W` | 90-90 | `co_fix×2` = 2 | 1500 |
| Khung vách đứng | `BWD-X1559A` | `doc_fix` | 90-90 | `co_fix×2` = 2 | 465 |
| Ray fix | `BWD-X1559A` | `W` | 90-90 | `co_fix` = 1 | 1500 |

### 3.4. Kính

| Chi tiết | Công thức | SL | Kết quả mẫu |
|---|---|---|---|
| Kính cánh | `kinh_canh_rong × kinh_canh_cao` | `n` = 2 | 634 × 2212 |
| Kính fix | `kinh_fix_rong × kinh_fix_cao` | `co_fix×n_o_fix` = 2 | 708.5 × 489 |

Diện tích kính = `rộng × cao / 1.000.000` (m²), làm tròn 2 chữ số thập phân.

### 3.5. Phụ kiện (theo bản vẽ, KinLong đen)

| Chi tiết | SL |
|---|---|
| Tay nắm đa điểm | `n` = 2 |
| Thanh đa điểm 1000 | `n` = 2 |
| Bánh xe đôi | `2n` = 4 |

## 4. Đối chiếu với bảng bóc tách mẫu

Chạy công thức với `W=1500, H=2830, n_canh=2, co_fix=1, f_fix=530, n_o_fix=2` cho kết quả khớp **100%** 12 dòng BOM nhôm (kể cả góc cắt):

| # | Tên gọi | Mã nhôm | Công thức | Góc cắt | Dài (mm) | SL |
|---|---|---|---|---|---|---|
| 1 | Khung Đứng | BWD-X1543A | `H` | 90-90 | 2830 | 2 |
| 2 | Khung ngang dưới | BWD-X1942A | `W` | 45-45 | 1500 | 1 |
| 3 | Đứng Móc | 16/BWD-X1547A | `H − 530 − 18` | 90-90 | 2282 | 2 |
| 4 | Đứng Trơn | 16/BWD-X1546A | `H − 530 − 18` | 90-90 | 2282 | 2 |
| 5 | Ngang Dưới Cánh | 16/BWD-X1555A | `(W − 56)/2` | 45-45 | 722 | 2 |
| 6 | Ngang Trên Cánh | BWD-X1554A | `(W − 56)/2` | 45-45 | 722 | 2 |
| 7 | Khung Ngang Trên Fix | BWD-X1551A | `W` | 45-45 | 1500 | 1 |
| 8 | Ốp Khung Cánh | BWD-1549A | `530 − 65` | 90-90 | 465 | 2 |
| 9 | Sập Kính | BWD-X00101 | `530 − 65` | 45-45 | 465 | 2 |
| 10 | Sập Kính | BWD-X00101 | `W` | 90-90 | 1500 | 2 |
| 11 | Khung Vách | BWD-X1559A | `530 − 65` | 90-90 | 465 | 2 |
| 12 | Khung Vách | BWD-X1559A | `W` | 90-90 | 1500 | 1 |

## 5. Biến thể không fix (`co_fix = 0`)

- Bỏ toàn bộ dòng vùng fix (ốp khung, sập kính, khung vách, ray fix) và kính fix; khung bao + 2 cánh giữ nguyên.
- Cao cánh đổi sang `H − g_canh_khong_fix` (mẫu ca 02: `2200 − 47 = 2153`).
- Khung ngang trên vẫn dùng `BWD-X1551A` (profile có ray dẫn hướng trên) — **chờ xưởng chốt**.

## 6. Trường hợp biên

- **Khác 2 cánh**: `canh_rong` vẫn chia theo `n_canh`; đứng móc chỉ có ý nghĩa khi 2 cánh gặp nhau.
- **Fix 1 ô** (`n_o_fix = 1`): sập kính đứng = 0, kính fix 1 tấm rộng `W − 2×mat_khung_fix + 2k`.
- **Kích thước âm**: chặn khi `W ≤ 2×a_canh` hoặc `H ≤ co_fix×(f_fix + g_canh) + (1 − co_fix)×g_canh_khong_fix` hoặc `f_fix ≤ b_doc_fix`.

## 7. Điểm cần xưởng xác nhận

1. Kích thước kính cánh (`d_kinh_ngang = 88`, `d_kinh_cao = 70`, khấu `k = 12`): bảng bóc tách mẫu không có dòng kính, số liệu suy từ mặt profile và bản vẽ — cần chốt lại.
2. Kích thước kính fix (`mat_khung_fix = 49`, `do_giua_fix = 33`) đo theo tỉ lệ bản vẽ, chưa có số đo xưởng.
3. Biến thể không fix: `g_canh_khong_fix = 47` và việc dùng `BWD-X1551A` làm khung ngang trên — chưa có bảng bóc tách mẫu.
4. Cách đo `f_fix`: đang tính tới **tim** thanh ray fix; nếu xưởng đo tới mép dưới ray thì `b_doc_fix` phải đổi tương ứng.
5. Bộ phụ kiện (tay nắm, thanh đa điểm, bánh xe đôi) lấy theo ghi chú bản vẽ, chưa có bảng phụ kiện.
