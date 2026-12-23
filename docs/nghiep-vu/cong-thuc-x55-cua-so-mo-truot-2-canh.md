# Công thức bóc tách — Xingfa X55 · Cửa sổ mở trượt 2 cánh

Nguồn đối chiếu:

- Bản vẽ: `docs/anh-va-file -mau-boc-tach/Cửa sổ mở trượt 2 cánh X55.dwg` (kèm bản `Cửa sổ mở trượt 2 cánh X55.dxf` đã chuyển đổi từ DWG; bản gốc do khách hàng cung cấp ngày 2026-12-23, tên gốc `Cửa Trượt X55.dwg`).
- Rule áp dụng: `backend/src/main/resources/rules/xingfa/x55/cua-so/mo-truot-2-canh.yaml`.
- Ca mẫu vàng: `backend/src/test/resources/rule-cases/xingfa/x55/cua-so/mo-truot-2-canh/case-01.yaml` (đã PASS `RuleGoldenMasterTest`).

## 1. Phạm vi và đầu vào

Sản phẩm: 01 bộ cửa sổ mở trượt 2 cánh bằng nhau, hệ **TTS-X55** (Tân Trường Sơn, mã nhôm nội bộ `BWD-X…`), sơn màu BW059/AX0016, độ dày nhôm max 1.2 mm. Cánh trái chạy tới tâm, cánh phải đè lên cánh trái ở giữa (chập 62 mm).

| Đầu vào | Ký hiệu | Giá trị mẫu | Ghi chú |
|---|---|---|---|
| Rộng khung (kích thước sản xuất, đường ngoài) | `W` | 1210 mm | Dimension trên bản vẽ |
| Cao khung (kích thước sản xuất, đường ngoài) | `H` | 1520 mm | Dimension trên bản vẽ |
| Số cánh trượt | — | 2 | Cố định theo mẫu (2 cánh bằng nhau) |

Cấu tạo đọc từ bản vẽ:

1. Khung bao (X20532) mặt dựng 40, 4 góc cắt 45° — ô trong `W−80 × H−80`.
2. Hai cánh trượt (X20526) nằm sau khung, chụp vào rãnh ray: cánh cao hơn ô trong 2 mm (1 mm mỗi đầu), mép ngoài mỗi cánh chạm lưng mặt khung.
3. Hai cánh chập nhau 62 mm ở giữa; mặt cắt ngang có ốp cánh (X20527) chụp mối nối, dài bằng cánh đứng.

## 2. Thông số hệ (suy ra từ bản vẽ)

| Ký hiệu | Giá trị | Ý nghĩa | Cách suy ra từ bản vẽ |
|---|---|---|---|
| `mat_khung` | 40 | Mặt khung X20532 mỗi bên | Khung ngoài 1210 → ô trong 1130 (`1210 − 2×40`); cao `1520 → 1440` |
| `chup` | 62 | Chập 2 cánh ở giữa | Cánh trái 596 tính từ mép ô trong tới tâm (`202137.5 → 202733.5`); tổng 2 cánh `1192 = 1130 + 62` |
| `bu_cao` | 2 | Bù cánh chụp vào rãnh ray | Cánh đứng 1442 = ô trong 1440 + 2 (1 mm mỗi đầu chụp vào rãnh sau nẹp trong) |

Kiểm tra tổng ngang: `61.5 (thò ray) + 472.7 (cánh trái nhìn thấy) + 61.5 (vùng chập) + 472.7 (cánh phải nhìn thấy) + 61.5 (thò ray) = 1130 = ô trong` ✓.

## 3. Công thức

Quy ước: mm; góc cắt ghi 2 đầu thanh ("đầu 1-đầu 2"). Cả khung lẫn cánh đều cắt 45-45 — bản vẽ vẽ đường 45° tại mọi góc, và bảng KT CẮT cho đứng lẫn ngang đều full chiều dài (chỉ ghép míp 45 mới khớp cả hai chiều).

### 3.1. Khung bao — `BWD-X20532`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng khung | `H` | 45-45 | 2 | 1520 |
| Thanh ngang khung | `W` | 45-45 | 2 | 1210 |

### 3.2. Cánh trượt — `BWD-X20526`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Thanh đứng cánh | `canh_cao = H − 2×mat_khung + bu_cao` | 45-45 | 4 (2/cánh) | 1442 |
| Thanh ngang cánh | `canh_rong = (W − 2×mat_khung + chup) / 2` | 45-45 | 4 (2/cánh) | 596 |

Với mẫu 1210×1520: `canh_cao = 1520 − 80 + 2 = 1442`; `canh_rong = (1210 − 80 + 62)/2 = 596`.

### 3.3. Ốp cánh — `BWD-X20527`

| Chi tiết | Công thức | Góc cắt | SL | Kết quả mẫu |
|---|---|---|---|---|
| Ốp chập cánh | `canh_cao` | 90-90 (cần chốt) | 2 (1/cánh) | 1442 |

## 4. Đối chiếu với bản vẽ mẫu

Chạy công thức với `W=1210, H=1520` — khớp **100%** bảng KT CẮT trên bản vẽ:

| Kích thước trên bản vẽ | Giá trị bản vẽ | Công thức | Kết quả | Chênh |
|---|---|---|---|---|
| khung ngang (SL 2) | 1210 | `W` | 1210 | 0 |
| khung đứng (SL 2) | 1520 | `H` | 1520 | 0 |
| cánh đứng (SL 4) | 1442 | `1520 − 80 + 2` | 1442 | 0 |
| cánh ngang (SL 4) | 596 | `(1210 − 80 + 62)/2` | 596 | 0 |
| ốp cánh (SL 2) | 1442 | `= canh_cao` | 1442 | 0 |

## 5. Kính và phụ kiện

**Kính**: bảng kê bản vẽ ghi cột **KÍNH** là "CĐT CẤP" (chủ đầu tư cấp), không có kích thước kính trên bản vẽ — rule chưa phát sinh kính; khi chốt lép kính sẽ bổ sung mục `glass:` (tham khảo rule `mo-quay-2-canh-co-fix.yaml`).

**Phụ kiện**: bản vẽ ghi "CĐT CẤP" nhưng đã có BOM chuẩn trong dự án — khớp nguyên bộ **"CỬA SỔ TRƯỢT DÙNG THANH CHỐT + CHỐT SẬP"** (`backend/src/main/resources/accessories/x93.yaml`, biến thể "CST 2 cánh"), đã ghép vào rule với SL theo bộ chuẩn:

| Mã | Tên | ĐVT | SL |
|---|---|---|---|
| TLG01-600 | Thanh chốt cửa trượt 600 | thanh | 1 |
| CZS319 | Tay nắm cửa sổ mở quay/hất | bộ | 1 |
| U03C | Vấu đa điểm cửa trượt | cái | 2 |
| TLS12K | Chốt sập cửa trượt | cái | 1 |
| SDS-1A | Vấu chốt sập cửa trượt | cái | 1 |
| CL50G33K24 | Con lăn đơn KINLONG-XINGFA | con | 4 |
| FKD | Chống đập cánh | cái | 2 |
| FKA+B | Vấu chống rung | đôi | 4 |
| DG03 / DG04 | Chống lắc cửa trượt | cái | 2 + 2 |
| DG01 / DG02 | Dẫn hướng cửa trượt | cái | 2 + 2 |
| FDK | Chống nhấc cánh cửa trượt XINGFA | cái | 1 |
| VID32 | Vít INOX đầu dù M4.2*32 | con | 8 |
| VIT32 | Vít INOX đầu tròn M4.2*32 | con | 8 |
| VIB19 | Vít INOX đầu bằng M4.2*19 | con | 2 |
| VIB13 | Vít INOX đầu bằng M4.2*13 | con | 4 |

Các dòng SL = 0 trong bộ chuẩn (TLG01-1000/1200, TLK-11A, LSL2001, ML10) không đưa vào rule; thanh chốt 600/1000/1200 chọn theo cao cánh, đổi tay khi cần.

## 6. Điểm cần xưởng xác nhận

1. **Góc cắt ốp cánh (X20527)**: bản vẽ không ghi; rule đang tạm để 90-90.
2. **Mã hệ**: bản vẽ ghi hệ **TTS-X55** (Tân Trường Sơn) trong khi rule để dưới nhánh `xingfa/x55` — cần đối chiếu catalog để chốt có chung bộ profile hay tách hệ riêng.
3. **Kích thước kính**: chưa có số liệu trên bản vẽ (CĐT cấp) — cần lép kính của profile X20526 để tính khi có yêu cầu.
4. **Chiều mở**: bản vẽ vẽ cánh phải đè cánh trái (nhìn từ ngoài); nếu công trình yêu cầu ngược lại thì công thức không đổi, chỉ đảo cánh lắp.
