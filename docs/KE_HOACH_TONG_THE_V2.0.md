# KẾ HOẠCH TỔNG THỂ DỰ ÁN
## Hệ thống bóc tách – báo giá – sản xuất nhôm kính BOSSGroup

| Hạng mục | Nội dung |
|---|---|
| Tên dự án | Webapp bóc tách nhôm kính BOSSGroup |
| Phiên bản kế hoạch | **2.0** (15/12/2026) — thay thế 1.1 |
| Backend | Java 21 + Spring Boot 4.1.x |
| Frontend | Node.js 24 LTS + Next.js 16 (React, TypeScript) |
| Cơ sở dữ liệu | PostgreSQL 18 (ghim một major duy nhất cho dev/CI/staging/prod) |
| Hạ tầng | Cloud VPS + Docker Compose |
| Mô hình tổ chức | Nội bộ nhiều chi nhánh + cổng đại lý (multi-tenant) |
| Dự kiến khởi động | Đầu T1/2027, tổng ~43 tuần (~10 tháng, gồm ~20% buffer) |

---

## 0. Thay đổi chính so với v1.1

| # | Vấn đề ở v1.1 | Quyết định ở v2.0 |
|---|---|---|
| 1 | Rule khoá theo (hệ nhánh × loại SP × kiểu mở) **không mô tả được bộ cửa ghép** (cửa + ô fix trên, vách chia ô) — đây là dạng phổ biến nhất ngoài thực tế | Thêm **mô hình bố cục (layout tree)**: bộ cửa = khung bao + cây chia ô; rule áp lên từng ô (mục 2.3) |
| 2 | Chưa định nghĩa W×H là phủ bì hay lỗ tường; chưa định nghĩa chiều dài cắt 45° | Chốt quy ước kích thước & cắt (mục 2.4) |
| 3 | Ví dụ tính kính sai số (617×1320; 1,63 m²) | Sửa: **619 × 1322 = 0,82 m²/ô; 1,64 m²** (mục 2.5) |
| 4 | ~275–400 file YAML gần như trùng nhau (11 hệ nhánh × 5 loại × nhiều kiểu mở) | **Template dùng chung + kế thừa**: ~30 template, mỗi hệ nhánh chỉ 1 file `system.yaml` (mục 4.4) |
| 5 | Mâu thuẫn nguồn chuẩn: file YAML là chuẩn, nhưng có `PUT /rules` và "màn cấu hình rule" | Phân tách rõ: **công thức/tham số → git** (Excel → sinh YAML); **giá/danh mục → DB** (mục 4.4) |
| 6 | `tenant_id` đơn giản không phục vụ: catalog dùng chung, HQ xem nhiều chi nhánh, đại lý không được thấy giá vốn/công thức | Mô hình **org → branch + dữ liệu GLOBAL + grants** (mục 4.3) |
| 7 | Công nghệ lỗi thời/rủi ro: Spring Boot 3.3 (đã hết hỗ trợ OSS; 3.5 cũng hết 30/06/2026), **MinIO CE đã archive**, iText (AGPL), "PostgreSQL 16+" lệch môi trường test | Spring Boot 4.1, bỏ MinIO, dùng OpenPDF/HTML→PDF, ghim PostgreSQL 18 (mục 4.2) |
| 8 | Phụ thuộc release sai: cắt nhôm (R2) cần đơn hàng + cập nhật tồn kho (R3/R4) | Đơn hàng tối thiểu vào R1b; đoạn dư có sổ riêng ở R2, nối kho ở R4 |
| 9 | Rủi ro dữ liệu dồn vào Sprint 0 (2 tuần, 2–3 buổi workshop) cho ~300 rule; buffer chỉ ~8% | Lát cắt dọc X55 trước + chạy song song (shadow mode); mở rộng bằng dữ liệu; buffer ~20% |
| 10 | Thiếu thực thể: khách hàng, công trình, hợp đồng, thanh toán/công nợ, thuế theo hiệu lực | Bổ sung (mục 6) |
| 11 | **VAT 8% hết hiệu lực 31/12/2026**, về 10% từ 01/01/2027 nếu không có văn bản gia hạn | `tax_rates` có hiệu lực theo ngày; cảnh báo trên báo giá (mục 2.6) |
| 12 | Hạ tầng thừa so với đội ~5 người (Redis, Keycloak, Loki, MinIO ngay từ đầu) | Tinh gọn, thêm khi có nhu cầu đo được (mục 4.2, 8) |
| 13 | Wizard 5 bước/bộ cửa quá chậm khi một báo giá có 20–50 dòng | **Bảng nhập nhanh (grid)** + wizard chỉ cho dòng đầu (mục 7.2) |
| 14 | KPI hiện trạng là "giả định"; chưa có KPI chấp nhận | Đo baseline trong Sprint 0; thêm KPI chấp nhận & shadow mode (mục 1.3) |
| 15 | Thiếu: biên lợi nhuận (giá vốn BOM vs giá bán), bản vẽ minh hoạ, PWA xưởng, RPO/RTO, quyền riêng tư dữ liệu | Bổ sung |

---

## 1. Mục tiêu dự án

### 1.1. Mục tiêu nghiệp vụ
1. Số hoá quy trình bóc tách cửa nhôm kính cho 3 hệ chính **Xingfa, BWD, TJ**, hệ **vát cạnh** và các hệ nhánh (X55, X65, X95, BWD68/75/118, TJ55A/TJ55B…). Mỗi hệ nhánh hỗ trợ đủ **5 loại sản phẩm**: cửa đi, cửa sổ, vách kính có khung, vách kính không khung, vách nhôm không kính.
2. Từ kích thước, bố cục và kiểu mở, tự động sinh **BOM** (nhôm, kính/panel, phụ kiện, vật tư) và **báo giá** theo m² hoặc bộ, có chiết khấu, phụ phí, thuế; hiển thị **giá vốn theo BOM** để biết biên lợi nhuận.
3. Tối ưu cắt nhôm, xuất phiếu cắt cho xưởng.
4. Quản lý đơn hàng: báo giá → hợp đồng/đơn → sản xuất → giao/lắp → thanh toán/quyết toán.
5. Tồn kho và đề xuất mua hàng theo BOM đơn đã chốt.
6. Đại lý/khách hàng doanh nghiệp tự báo giá theo bảng giá phân cấp, dữ liệu tách biệt tuyệt đối.

### 1.2. Mục tiêu kỹ thuật
- **Metadata-driven:** thêm hệ nhánh hoặc kiểu mở bằng dữ liệu, không sửa code Java.
- **Truy vết được:** mỗi dòng BOM kèm công thức + giá trị biến đã dùng (`explain`).
- **Tái lập được:** báo giá lưu snapshot gồm BOM, giá, phiên bản rule, phiên bản engine.
- API-first (OpenAPI); multi-tenant an toàn ở tầng CSDL (RLS) — fail-closed.

### 1.3. KPI
Giá trị "hiện trạng" dưới đây là **giả định** và phải được **đo thật trong Sprint 0** (bấm giờ ≥ 20 bộ thực tế; thống kê hao hụt từ phiếu cắt 1 tháng gần nhất).

| Chỉ số | Hiện trạng (giả định → đo ở Sprint 0) | Mục tiêu |
|---|---|---|
| Thời gian bóc tách 1 bộ cửa | 15–30 phút | < 2 phút |
| Sai sót BOM (xưởng phải sửa tay) | 3–5% | < 0,5% (đo bằng tỷ lệ dòng BOM bị sửa) |
| Hao hụt nhôm | 8–12% | Giảm ≥ 35% so với baseline đo được; đích ≤ 5% |
| Thời gian ra báo giá PDF | 1–2 giờ | < 1 phút (báo giá 20 dòng < 10 phút) |
| Tra cứu tiến độ đơn | Gọi điện hỏi xưởng | Tức thời |

**KPI chấp nhận (mới):**
- Shadow mode: chênh lệch BOM/giá giữa hệ thống và cách làm cũ ≤ 1% trên ≥ 50 bộ thật trước khi go-live.
- Sau go-live 1 tháng: ≥ 90% báo giá của chi nhánh được lập từ hệ thống.

---

## 2. Đặc thù nghiệp vụ

### 2.1. Cấu trúc phân cấp
```
Hệ nhôm (door_system / brand)          VD: Xingfa, BWD, TJ, Vát cạnh
└── Hệ nhánh (system_variant)          VD: X55, X65, X95, BWD68/75/118, TJ55A/B
    └── Loại sản phẩm (product_category)
        CUA_DI | CUA_SO | VACH_KINH_CO_KHUNG | VACH_KINH_KHONG_KHUNG | VACH_NHOM_KHONG_KINH
        └── Kiểu mở của từng ô (opening_type)   mở quay, trượt, hất, xếp trượt, cố định…
            └── Rule bóc tách (nhôm + kính/panel + phụ kiện)
```
Mỗi hệ nhánh khác nhau ở: mặt cắt profile, bộ profile, góc cắt, khe hở, bộ phụ kiện, chiều dài cây (6m/6,4m/6,5m), đơn giá.

> **Nguyên tắc 1:** Không hard-code công thức. Tham số và công thức lưu dưới dạng dữ liệu có phiên bản và ngày hiệu lực.
> **Nguyên tắc 2:** Không nhân bản. Phần chung đặt ở template; hệ nhánh chỉ khai báo phần khác biệt.

### 2.2. Năm loại sản phẩm

| Loại | Mã | BOM chính | Kiểu mở / kết cấu phổ biến | Lưu ý |
|---|---|---|---|---|
| Cửa đi | `CUA_DI` | Profile khung + cánh, kính, phụ kiện, gioăng | Mở quay 1–2 cánh, trượt, xếp trượt, hất | Khoá đa điểm, kính an toàn, tải trọng cánh |
| Cửa sổ | `CUA_SO` | Profile khung + cánh, kính, phụ kiện, lưới (tuỳ chọn) | Mở quay, hất, trượt, trượt quay, cố định | Lưới chống muỗi |
| Vách kính có khung | `VACH_KINH_CO_KHUNG` | Profile khung/đố, kính, gioăng | Cố định, có cửa xen kẽ, trượt, xoay | |
| Vách kính không khung | `VACH_KINH_KHONG_KHUNG` | Kính cường lực 10–12mm, phụ kiện inox | Cố định (kẹp U/L), cửa kính cường lực, trượt không khung | Không dùng profile; kiểm tra tải/độ dày kính |
| Vách nhôm không kính | `VACH_NHOM_KHONG_KINH` | Profile + panel/lam nhôm | Vách đặc, vách lam, vách panel | Không có hạng mục kính; giá theo m² panel/lam |

**Nguyên tắc áp dụng:**
- Hệ nhánh **bắt buộc khai báo đủ 5 loại** (cờ `enabled` bật/tắt theo thực tế kinh doanh); không bắt buộc có mọi kiểu mở.
- **Vách kính không khung không phụ thuộc hệ nhôm** → quản lý như một "hệ" độc lập `kinh-cuong-luc/default`; các hệ nhánh **tham chiếu** (`useSystem`) thay vì nhân bản 11 bộ rule giống hệt nhau. Báo giá/thương hiệu vẫn gắn theo hệ nhánh được chọn.
- Đơn vị báo giá: cửa theo bộ hoặc m²; vách theo m²; phụ kiện theo bộ/chiếc.
- **Hệ vát cạnh:** danh sách hệ nhánh và việc có đủ 5 loại hay không **phải xác nhận ở Sprint 0** trước khi cam kết phạm vi.

### 2.3. Mô hình bố cục (layout) — bổ sung quan trọng
Một **dòng báo giá (item)** = *khung bao ngoài* + *cây chia ô*:
```
item (W × H, hệ nhánh, loại SP, màu)
└── split(ngang | dọc, vị trí/tỷ lệ)    ← đố chia ô (tối đa 2 cấp ở R1b; nhiều cấp ở bản sau)
    └── ô (cell) = kiểu mở + loại kính/panel
```
Ví dụ: "cửa đi 2 cánh + ô fix trên" = 1 split ngang → ô trên `co-dinh`, ô dưới `mo-quay-2-canh`.

Rule chạy ở 3 mức:
1. **Frame rule** (theo hệ nhánh × loại SP): thanh khung bao, đố chia ô, gioăng khung.
2. **Cell rule** (hệ nhánh × loại SP × kiểu mở): cánh, kính/panel, phụ kiện cho ô với kích thước ô.
3. **Junction rule**: trừ/cộng kích thước tại chỗ đố gặp khung.

Bộ cửa đơn giản = cây 1 ô → tương thích hoàn toàn với mô hình cũ. Từ cây bố cục hệ thống sinh luôn **bản vẽ SVG** (dùng cho báo giá PDF, phiếu cắt, màn xem trước).

**Giai đoạn:** R1a = 1 ô; R1b = chia ô ≤ 2 cấp; hình dạng đặc biệt (cung, vát góc) ngoài phạm vi.

### 2.4. Quy ước kích thước & cắt (phải chốt trong Sprint 0)
- `dimMode`: `OUTER` (mặc định — W×H là kích thước phủ bì khung bao) hoặc `OPENING` (lỗ tường, hệ thống tự trừ khe lắp đặt `install_gap` mỗi cạnh).
- Chiều dài thanh cắt 45° **đo theo mép ngoài (long point)**. Nếu xưởng đo khác, khai báo `miterAllowance` theo profile.
- Chiều dài đoạn cắt làm tròn **1 mm (half-up)**; không làm tròn lên cây ở BOM, chỉ ở bước tối ưu cắt.
- Kính: kích thước cắt làm tròn theo bội số cấu hình theo loại kính (vd 5 mm); kính cường lực có diện tích tối thiểu tính giá và kích thước tối đa cấu hình được.

### 2.5. Ví dụ minh hoạ (xưởng phải xác nhận trước khi dùng)
Cửa sổ mở quay 2 cánh, Xingfa X55, W = H = 1500 mm. Tham số giả định: a = 45, b = 40, k = 4.

| Hạng mục | Công thức | Kết quả |
|---|---|---|
| Khung bao | 2×W + 2×H | 6000 mm (4 thanh) |
| Rộng cánh | (W − 2a − k)/n | (1500 − 90 − 4)/2 = **703** mm |
| Cao cánh | H − 2a − k | 1500 − 90 − 4 = **1406** mm |
| Thanh cánh (mỗi cánh) | 2×1406 + 2×703 | 4218 mm → 2 cánh = 8436 mm |
| Kính (mỗi ô) | (703 − 2b − k) × (1406 − 2b − k) | **619 × 1322** = 0,82 m² → 2 ô = **1,64 m²** |
| Phụ kiện | bộ mở quay 2 cánh | bản lề ×6, tay nắm ×2, khoá đa điểm ×1, gioăng theo chu vi |

> Ví dụ chưa tính đố giữa/hèm giữa hai cánh. Các hệ số thật do kỹ thuật BOSSGroup chốt (Sprint 0).

**Minh hoạ vách:**

| Loại | BOM minh hoạ |
|---|---|
| Vách kính có khung | Khung bao/đố theo rule; kính từng khoang; gioăng theo chu vi |
| Vách kính không khung | 1 tấm cường lực (W−20)×(H−20) → m²; kẹp U/L theo chu vi; keo/gioăng; nếu là cửa: bản lề sàn, khoá, tay nắm |
| Vách nhôm không kính | Profile khung/đố; panel/lam = số khoang × diện tích khoang (m²); phụ kiện liên kết |

### 2.6. Quy tắc tính toán chung
- Chiều dài **mm**; kính/panel **m²** (2 chữ số); tiền **VND**, làm tròn nghìn đồng.
- **Thuế:** bảng `tax_rates(code, rate, effective_from, effective_to)`. Seed: VAT 8% đến hết 31/12/2026; **10% từ 01/01/2027** trừ khi có văn bản gia hạn (kiểm tra lại trước go-live). Báo giá lưu thuế suất tại thời điểm lập và ghi chú *"thuế suất áp dụng theo quy định tại thời điểm xuất hoá đơn"*; kế toán xác nhận cách xử lý báo giá lập trước 01/01/2027 nhưng xuất hoá đơn sau đó.
- **Hai phương pháp giá cùng tồn tại:**
  - *Giá bán:* đơn giá khoán theo m²/bộ, theo (hệ nhánh × loại SP × kiểu mở × màu × loại kính), có diện tích tối thiểu và bước làm tròn diện tích tính giá (cấu hình theo bảng giá).
  - *Giá vốn:* cộng từ BOM (nhôm theo kg hoặc m, kính theo m², phụ kiện, nhân công).
  - Hệ thống luôn hiển thị **biên lợi nhuận = giá bán − giá vốn BOM** (chỉ nội bộ).
- Phụ phí: màu sơn, kính đặc biệt, vận chuyển, lắp đặt, cao tầng.
- Bảng giá có phiên bản + ngày hiệu lực; báo giá cũ giữ nguyên giá đã lập; báo giá có `valid_until`.

---

## 3. Phạm vi & phân kỳ

Nguyên tắc: **đưa giá trị thật sớm** (lát cắt dọc → chạy song song → mở rộng bằng dữ liệu), không đợi xong "đủ 3 hệ × 5 loại" mới có gì chạy.

| Giai đoạn | Tuần | Nội dung | Tiêu chí ra |
|---|---|---|---|
| **Sprint 0** | 1–3 | Đo baseline; workshop tham số; chốt quy ước 2.4; spike công nghệ (mục 4.2); khung repo/CI/staging; schema Flyway đầu | Bảng tham số X55 được ký; ≥ 30 ca mẫu vàng; CI xanh |
| **R1a — Lát cắt dọc** | 4–8 | **Chỉ X55**: cửa sổ + cửa đi mở quay (1 ô); rule engine + `explain`; takeoff; báo giá PDF; auth + RLS + audit | **Shadow mode** 1 chi nhánh: chạy song song với cách làm cũ |
| **R1b — Mở rộng lõi** | 9–15 (+1) | 3 hệ chính × 5 loại (bằng dữ liệu/template); bố cục chia ô ≤ 2 cấp; bảng nhập nhanh; bảng giá phiên bản, chiết khấu & duyệt; khách hàng/công trình; **báo giá → đơn (CONFIRMED) tối thiểu**; import Excel danh mục | UAT đạt DoD; **go-live đợt 1** (1 chi nhánh) |
| **R2 — Cắt nhôm** (BE) ∥ **Cổng đại lý MVP** (FE) | 17–22 (+1) | FFD/BFD + local search; sổ đoạn dư riêng; phiếu cắt + QR. Song song: đại lý xem catalog, báo giá, tải PDF | Hao hụt đo trước/sau; đại lý pilot 2–3 đơn vị |
| **R3 — Đơn hàng & sản xuất** | 24–31 (+1) | Lệnh sản xuất, công đoạn, **PWA xưởng** (quét QR), QC, giao/lắp, thanh toán theo đợt & công nợ cơ bản | Theo dõi đơn xuyên suốt |
| **R4 — Kho, mua hàng, hoàn thiện** | 33–40 (+1) | Tồn kho (nối sổ đoạn dư), đề xuất mua, PO, báo cáo (biên lợi nhuận, hao hụt), hoàn thiện cổng đại lý | Go-live toàn hệ thống |
| **Hardening cuối** | 42–43 | UAT toàn diện, pentest cơ bản, diễn tập restore, đào tạo | Nghiệm thu |

**Tổng:** 36 tuần phát triển + 7 tuần buffer (~20%) = **43 tuần (~10 tháng)**. Ước lượng thô ~45–55 người-tháng (chưa tính thời gian của xưởng/BA phía BOSSGroup).

**Ngoài phạm vi (ghi rõ để tránh scope creep):** hoá đơn điện tử, kế toán tổng hợp (chỉ **xuất dữ liệu** sang phần mềm kế toán), hình dạng cửa đặc biệt (cung/vát góc), bản vẽ thi công CAD, app native.

---

## 4. Kiến trúc hệ thống

### 4.1. Sơ đồ
```
Internet ─► Nginx (TLS, rate-limit)
              ├─► Next.js (BFF, cookie httpOnly)  ─┐
              └─► Spring Boot API (REST /api/v1) ◄─┘
                     ├─ Rule engine + Cutting optimizer (job async)
                     ├─ PostgreSQL 18 (RLS, JSONB)
                     └─ FileStorage (volume cục bộ → S3-compatible khi cần)
Quan sát: Actuator + Sentry/GlitchTip + uptime check (R1); Prometheus/Grafana (R3); Loki (khi cần)
```

### 4.2. Stack & quyết định công nghệ
| Tầng | Lựa chọn | Ghi chú |
|---|---|---|
| Backend | Java 21, **Spring Boot 4.1.x**, Security, Data JPA, Flyway, MapStruct, springdoc-openapi | Spring Boot 3.5 đã hết hỗ trợ OSS 30/06/2026; 4.0 hết cuối 2026 → chọn 4.1. **Spike Sprint 0:** kiểm tra tương thích springdoc, OpenPDF, MapStruct, Testcontainers với Boot 4 / Hibernate 7 |
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind + shadcn/ui, TanStack Query, react-hook-form + zod, next-intl | Node 24 LTS |
| CSDL | **PostgreSQL 18** duy nhất (JSONB, RLS, pg_trgm, unaccent) | Không MySQL/SQL Server/H2, kể cả test; Testcontainers dùng đúng image major 18 |
| Evaluator công thức | DSL giới hạn, **BigDecimal**, whitelist: `+ − × ÷`, so sánh, `min max round ceil floor`, `if()`, `lookup()`; không vòng lặp, không reflection | Spike 1 ngày chọn **EvalEx** hoặc **cel-java**; **không dùng SpEL** |
| Tối ưu cắt | FFD/BFD + local search (R2). **CP-SAT chỉ thêm nếu benchmark cho thấy còn chênh lệch đáng kể** so với cận dưới | Tránh phụ thuộc native OR-Tools khi chưa cần |
| PDF | **OpenPDF** hoặc HTML→PDF (OpenHTMLToPDF), nhúng font có dấu | **Không dùng iText** (AGPL) trừ khi mua giấy phép |
| Excel | Apache POI | Nhập/xuất danh mục & bảng giá |
| Cache/khoá | **Caffeine** (cache) + **PostgreSQL advisory lock** (khoá tối ưu cắt) | Bỏ Redis ở giai đoạn đầu; thêm khi chạy nhiều instance |
| Lưu file | Interface `FileStorage`; R1 dùng **volume cục bộ** + đồng bộ offsite (restic/rclone) | **MinIO Community đã archive (02/2026) — không dùng.** Cần S3 API thì PoC Garage/SeaweedFS hoặc S3 của nhà cung cấp |
| Xác thực | Spring Security + JWT (access 15 phút, refresh rotation), Argon2id | Bỏ Keycloak; xem lại nếu cần SSO |
| CI/CD | GitHub Actions → GHCR → deploy Compose qua SSH | |
| Giám sát | Xem sơ đồ 4.1 | |

### 4.3. Multi-tenant & phân quyền (thiết kế lại)
- **Phân cấp:** `tenant` = BOSSGroup **hoặc** một đại lý; BOSSGroup có nhiều `branch`. Người dùng thuộc tenant, nhân viên BOSSGroup gắn thêm danh sách chi nhánh được phép.
- **Dữ liệu GLOBAL** (`tenant_id` = hằng số GLOBAL): catalog hệ cửa, template rule, loại kính chuẩn — mọi tenant **đọc được**, chỉ quản trị hệ thống ghi.
- **RLS 2 lớp:**
  1. Bắt buộc trên mọi bảng: `tenant_id = current_setting('app.tenant_id', true)::uuid` (hoặc GLOBAL cho SELECT). Thiếu context → **không trả dòng nào** (fail-closed).
  2. Bảng có `branch_id` (đơn, kho…): thêm điều kiện `branch_id = ANY(app.branch_ids)`; vai trò HQ có tất cả chi nhánh.
- **Chia sẻ có kiểm soát:** bảng giá cấp đại lý chia qua `price_list_grants(tenant_id, price_list_id)`; đại lý không đọc trực tiếp bảng giá gốc — giá do service tính.
- **Quyền riêng tư với đại lý** (cấu hình theo tenant): mức xem BOM `NONE` (chỉ giá) / `SUMMARY` (theo nhóm) / `FULL`; **không bao giờ** lộ giá vốn, hệ số a/b/k, công thức, `explain`.
- **Quy tắc kỹ thuật bắt buộc:**
  - Gán context bằng `set_config('app.tenant_id', ?, true)` **trong transaction** (tương đương `SET LOCAL`) — tránh rò rỉ qua connection pool.
  - User ứng dụng **không** phải owner/superuser; `ALTER TABLE … FORCE ROW LEVEL SECURITY`; Flyway chạy bằng role migration riêng.
  - Job async/scheduler truyền tenant context tường minh; cache key luôn có tenant.
- **RBAC:** `ADMIN`, `SALES`, `TECHNICAL`, `FACTORY`, `WAREHOUSE`, `ACCOUNTANT`, `DEALER_ADMIN`, `DEALER_STAFF`; quyền gắn theo permission, không hard-code theo role.
- **Audit log** bất biến cho báo giá, đơn, bảng giá, duyệt chiết khấu, thay đổi rule (ai/khi nào/cũ→mới).

### 4.4. Tổ chức rule — template + kế thừa, git là nguồn chuẩn cho công thức

**Phân chia nguồn dữ liệu (mỗi loại dữ liệu có đúng một nơi sở hữu):**

| Dữ liệu | Tần suất đổi | Nơi lưu & cách sửa |
|---|---|---|
| Công thức (template), tham số hệ nhánh, ca mẫu vàng | Hiếm (theo quý), cần kiểm chứng | **Git** → PR → CI golden-master → `rule:sync` |
| Giá, chiết khấu, danh mục profile/kính/phụ kiện, tồn kho | Thường xuyên | **DB** qua UI / nhập Excel, có phiên bản & ngày hiệu lực |

Người nghiệp vụ không cần dùng git: **BA/kỹ thuật sửa `tham-so-he-nhom.xlsx` → lệnh `rule:import-params` sinh/ cập nhật `system.yaml` → tạo PR → CI**. UI quản trị chỉ **xem + chạy thử (sandbox, ghi đè tham số tạm, không lưu)** + xuất diff YAML. Không có `PUT /rules`. **Đường khẩn cấp:** nhánh `hotfix-rule`, 1 reviewer, CI chạy golden-master (< 10 phút), deploy < 2 giờ.

**Cấu trúc thư mục:**
```
backend/src/main/resources/rules/
├── _schema/rule-schema.json
├── _templates/                          # công thức dùng chung (~30 file)
│   ├── _frame/                          # khung bao + đố chia ô (mục 2.3)
│   ├── cua-di/{mo-quay-1-canh,mo-quay-2-canh,mo-truot-2-canh,xep-truot}.yaml
│   ├── cua-so/{mo-quay-1-canh,mo-quay-2-canh,mo-hat,truot-2-canh,co-dinh}.yaml
│   ├── vach-kinh-co-khung/…  vach-nhom-khong-kinh/…
│   └── vach-kinh-khong-khung/…          # độc lập hệ nhôm
├── xingfa/{x55,x65,x95}/system.yaml     # + overrides/ chỉ khi cấu trúc khác template
├── bwd/{bwd68,bwd75,bwd118}/system.yaml
├── tj/{tj55a,tj55b}/system.yaml
├── vat-canh/<variant>/system.yaml
└── kinh-cuong-luc/default/system.yaml   # "hệ" độc lập cho vách kính không khung
```
Thứ tự áp dụng: `overrides/<loại>/<kiểu mở>.yaml` > template; tham số: `rule.params` > `system.paramsByCategory` > `system.params`.

**`system.yaml` (mỗi hệ nhánh một file):**
```yaml
code: xingfa/x55
name: "Xingfa X55"
barLengths: [6000]
params: { a: 45, b: 40, k: 4, cutAngle: 45, kerf: 4 }
paramsByCategory:
  cua-di: { a: 50 }
profileMap:                       # vai trò → mã profile trong catalog
  KHUNG_BAO: XF55-001
  CANH: XF55-002
  DO_NGANG: XF55-003
categories:
  cua-di:   { enabled: true, status: APPROVED, approvedBy: "<người duyệt>", approvedAt: 2027-02-10 }
  cua-so:   { enabled: true, status: APPROVED, approvedBy: "<người duyệt>", approvedAt: 2027-02-10 }
  vach-kinh-co-khung:     { enabled: true, status: DRAFT }
  vach-kinh-khong-khung:  { enabled: true, useSystem: kinh-cuong-luc/default }
  vach-nhom-khong-kinh:   { enabled: false }
```
Chỉ rule `status: APPROVED` (có chữ ký xưởng) mới hiện cho nhân viên bán hàng; `DRAFT` chỉ chạy thử.

**Template (ví dụ):**
```yaml
# _templates/cua-so/mo-quay-2-canh.yaml
template: CS-MQ2
name: "Cửa sổ mở quay 2 cánh"
category: cua-so
opening: mo-quay-2-canh
version: 1
effectiveFrom: 2027-01-01
requires: [a, b, k, cutAngle]
vars:                                      # biến trung gian — khai báo tường minh
  n_canh: 2
  canh_w: "(W - 2*a - k) / n_canh"
  canh_h: "H - 2*a - k"
lookups:
  banLe: [ { upTo: 1800, v: 3 }, { upTo: 2400, v: 4 }, { upTo: 9999, v: 5 } ]
parts:
  - { role: KHUNG_BAO, qty: 2, length: "W", angle: "cutAngle" }
  - { role: KHUNG_BAO, qty: 2, length: "H", angle: "cutAngle" }
  - { role: CANH, qty: "2*n_canh", length: "canh_h", angle: "cutAngle" }
  - { role: CANH, qty: "2*n_canh", length: "canh_w", angle: "cutAngle" }
glass:
  - { qty: "n_canh", width: "canh_w - 2*b - k", height: "canh_h - 2*b - k" }
accessories:
  - { code: BAN_LE,  qty: "n_canh * lookup(banLe, H)" }
  - { code: TAY_NAM, qty: "n_canh" }
  - { code: KHOA_DA_DIEM, qty: 1, when: "n_canh == 2" }
```
Biến cho phép: `W`, `H` (kích thước ô), tham số hệ, `vars`, kết quả trung gian. Điều kiện `when`, bảng `lookups` cho phép số bản lề/gia cường/bánh xe thay đổi theo kích thước/tải trọng mà không cần code.

**Kiểm chứng & quy trình:**
- `rule:validate`: kiểm schema, mã profile/phụ kiện tồn tại trong catalog seed, biến chưa khai báo, thử dải kích thước biên (không âm, không chia 0).
- `rule:sync`: upsert vào `rule_versions` kèm commit hash; **dry-run** mặc định in danh sách thay đổi; chạy tự động trong pipeline deploy sau khi duyệt.
- **Golden-master** tự quét `src/test/resources/rule-cases/<brand>/<variant>/<category>/<opening>/case-*.yaml`; ngày hiệu lực ghim trong ca mẫu để test ổn định. **Tối thiểu mỗi template 3 ca** (điển hình, biên nhỏ, biên lớn) **+ mỗi (hệ nhánh × loại SP) 1 ca** kiểm tra phần khác biệt về tham số (~150 ca toàn dự án, tăng dần theo release).
- **Thêm hệ nhánh mới:** (1) tạo `system.yaml`; (2) khai báo 5 loại (bật/tắt hoặc `useSystem`); (3) override chỉ nơi cấu trúc khác; (4) thêm ca mẫu; (5) `./gradlew ruleValidate test`; (6) `rule:sync` staging → UAT → prod. Không sửa Java/migration.
- Quy ước: tên thư mục/file ASCII kebab-case; tên hiển thị tiếng Việt trong `name`. Frontend **không** có code riêng theo hệ nhánh.

### 4.5. Cấu trúc repo (rút gọn)
```
webapp-boctach/
├── docs/            # KE_HOACH_TONG_THE.md, nghiep-vu/ (tham-so-he-nhom.xlsx, ca-mau-vang.md), van-hanh/, api/openapi.json
├── backend/         # Gradle (Kotlin DSL), package vn.bossgroup.boctach.{common,iam,catalog,takeoff,quotation,cutting,order,inventory,report}
│   └── src/main/resources/{db/migration, rules/}   +  src/test/resources/rule-cases/
├── frontend/        # Next.js: app/{(auth),(admin),(dealer),api}, features/<domain>, components, lib, messages/vi.json
├── infra/           # docker/{docker-compose*.yml, nginx}, scripts/{backup,restore,deploy,rule-sync}.sh, grafana/
├── Makefile         # lệnh tắt (dev, test, rule-validate…); compose chỉ đặt trong infra/docker
└── .github/workflows/{ci,cd-staging,cd-prod}.yml
```

---

## 5. Thiết kế nghiệp vụ lõi

### 5.1. Danh mục nền
Hệ cửa/hệ nhánh/màu; 5 loại SP (+ cờ kinh doanh); **profile** (mã, vai trò, kg/m, giá theo màu — tính theo kg hoặc theo m, cấu hình theo hệ); **kính** (loại, độ dày, giá/m², quy cách tấm, bội số làm tròn, min area); **panel/lam**; **phụ kiện** (tách nhóm inox cho vách kính không khung); **vật tư phụ** (định mức theo m/bộ); **nhân công & dịch vụ**; **bảng giá** (phiên bản, hiệu lực, cấp đại lý, `price_list_grants`); **thuế** (`tax_rates`); **chính sách chiết khấu**.

### 5.2. Rule engine
- Đầu vào: item (W, H, hệ nhánh, loại SP, màu, **layout**, loại kính/panel, tuỳ chọn). Đầu ra: BOM (nhôm / kính hoặc panel / phụ kiện / vật tư).
- **`explain=true`:** mỗi dòng BOM trả `{ruleCode, ruleVersion, formula, resolvedVars}` — dùng cho kiểm tra của kỹ thuật và tra soát khi xưởng báo sai.
- Snapshot báo giá lưu: BOM + giá + `ruleVersion` + `engineVersion` + `priceListVersion` + `taxRate`.
- Vách kính không khung: `parts: []`, kính cường lực + phụ kiện inox. Vách nhôm không kính: `panels` thay `glass`.

### 5.3. Luồng bóc tách & báo giá
```
Chọn hệ nhánh → loại SP → bố cục & kiểu mở → nhập W×H, màu, kính/panel, tuỳ chọn
 → rule → BOM (+ bản vẽ SVG) → giá bán + giá vốn + biên LN → điều chỉnh
 → lưu BG-YYYY-xxxxx → PDF → duyệt chiết khấu vượt hạn mức (nếu có)
```
Báo giá nhiều dòng nhập bằng **bảng nhập nhanh**; nhân bản dòng/báo giá; so sánh phương án.

### 5.4. Tối ưu cắt nhôm (R2)
- Đầu vào: đoạn cắt (profile, dài, SL, góc), chiều dài cây, kerf 3–5 mm, đoạn dư được phép dùng. Ràng buộc: không trộn profile; tôn trọng góc cắt; ưu tiên đoạn dư; giới hạn thời gian.
- **Thuật toán:** FFD/BFD + local search; tải benchmark từ đơn thật, so với cận dưới; thêm CP-SAT chỉ khi còn chênh lệch đáng kể. Chạy async nếu đơn lớn.
- Đầu ra: phiếu cắt theo cây, nhãn QR (mã đơn, cửa, vị trí, STT). **Đoạn dư lưu ở sổ `remnants` riêng ở R2**; nối vào kho ở R4.
- Áp dụng cho loại có profile; **vách kính không khung bỏ bước cắt nhôm** (chỉ cắt kính + lên phụ kiện inox).

### 5.5. Đơn hàng → sản xuất (R3)
- Trạng thái: `DRAFT → QUOTED → CONFIRMED → IN_PRODUCTION (CUTTING → MACHINING → ASSEMBLY → GLAZING → QC) → READY → DELIVERED → INSTALLED → CLOSED`.
- Công đoạn có người phụ trách + thời hạn; **PWA xưởng** quét QR, chịu được mạng chập chờn (hàng đợi offline đồng bộ lại).
- QC checklist, biên bản giao nhận, nghiệm thu lắp đặt, **thanh toán theo đợt & công nợ cơ bản**.

### 5.6. Kho & mua hàng (R4)
Tồn kho nhôm theo cây + đoạn dư, kính theo tấm, panel, phụ kiện; giá vốn bình quân; nhập/xuất theo lệnh/trả/điều chỉnh/hao hụt. **Đề xuất mua = Σ BOM đơn đã xác nhận − tồn khả dụng − đang về**, gộp theo NCC; cảnh báo tồn tối thiểu.

---

## 6. Thiết kế dữ liệu (PostgreSQL)

| Nhóm | Bảng |
|---|---|
| IAM | `tenants`, `branches`, `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_branches`, `audit_logs` |
| Catalog | `brands`, `door_systems`, `system_variants`, `product_categories`, `opening_types`, `colors`, `profiles`, `profile_roles`, `glass_types`, `panel_types`, `accessories`, `accessory_sets`, `consumables`, `labor_rates` |
| Rule | `system_opening_rules` (JSONB), `rule_versions` (kèm commit hash, status, approved_by), `rule_test_cases` |
| Giá & thuế | `price_lists`, `price_list_items`, `price_list_grants`, `dealer_levels`, `discount_policies`, `surcharges`, `tax_rates` |
| Khách hàng | `customers`, `contacts`, `projects` (công trình) |
| Bóc tách/Báo giá | `takeoffs`, `takeoff_items` (có `layout` JSONB), `takeoff_bom_lines` (có `trace` JSONB), `quotations`, `quotation_items`, `quotation_snapshots`, `approvals` |
| Cắt | `cutting_runs`, `cutting_bars`, `cutting_parts`, `remnants` |
| Đơn/Sản xuất | `contracts`, `orders`, `order_items`, `production_orders`, `work_orders`, `qc_records`, `deliveries`, `installation_jobs`, `payment_schedules`, `payments` |
| Kho/Mua | `warehouses`, `inventory_items`, `stock_movements`, `suppliers`, `purchase_orders`, `purchase_order_lines` |
| Hệ thống | `attachments`, `number_sequences`, `notifications`, `settings` |

**Quy ước:** mọi bảng nghiệp vụ có `id UUID`, `tenant_id`, (`branch_id` nếu theo chi nhánh), `created_at/by`, `updated_at/by`, `version` (optimistic lock); `snake_case`; index bắt đầu bằng `tenant_id`; RLS theo mục 4.3; Flyway, không sửa migration đã chạy; mỗi rule duy nhất theo `(system_variant_id, product_category_id, opening_type_id)`.

---

## 7. API & Frontend

### 7.1. API (`/api/v1`)
| Nhóm | Endpoint tiêu biểu |
|---|---|
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout` |
| Catalog | `GET/POST /systems`, `/systems/{id}/variants`, `/profiles`, `/glass-types`, `/accessories`; nhập Excel `POST /catalog/import` |
| Rule (chỉ đọc + thử) | `GET /rules?variantId=&category=&openingType=`, `POST /rules/{id}/sandbox` (ghi đè tham số tạm, không lưu) |
| Bóc tách | `POST /takeoffs/preview?explain=true`, `POST /takeoffs`, `GET /takeoffs/{id}` |
| Báo giá | `POST /quotations`, `PUT /quotations/{id}/items:batch`, `GET /quotations/{id}/pdf`, `POST /quotations/{id}/convert-to-order` |
| Cắt | `POST /cutting-runs`, `GET /cutting-runs/{id}/sheet.pdf` |
| Đơn/SX | `POST /orders`, `PATCH /orders/{id}/status`, `GET /production/board` |
| Kho/Mua | `GET /inventory`, `POST /stock-movements`, `POST /purchase-orders/suggest` |
| Đại lý | `GET /dealer/catalog`, `POST /dealer/quotations` (scope theo tenant) |

Quy ước: phân trang `page/size/sort`, lỗi RFC 7807, OpenAPI tự sinh, `Idempotency-Key` cho tạo báo giá/đơn.

### 7.2. Frontend
- Route group `(admin)`, `(dealer)`; BFF `/api/*` giữ token trong cookie `httpOnly`.
- **Báo giá:** *bảng nhập nhanh* kiểu bảng tính (nhân bản dòng, dán từ Excel, phím số, Tab/Enter) + *wizard* cho dòng đầu hoặc bố cục phức tạp; xem trước **bản vẽ SVG** và BOM; hiển thị biên LN cho nội bộ.
- Màn rule: xem, chạy thử sandbox, so sánh với ca mẫu; **không sửa lưu**.
- **PWA xưởng** (R3): quét QR, cập nhật công đoạn, chịu mất mạng.
- Cổng đại lý: catalog đủ 5 loại, giá theo cấp, báo giá, theo dõi đơn, tải PDF.
- UI tiếng Việt, mm/m², in A4.

---

## 8. Hạ tầng, DevOps & bảo mật

### 8.1. Môi trường
| Môi trường | Cấu hình |
|---|---|
| Local | docker-compose profile `dev` hoặc PostgreSQL 18 cài sẵn |
| Staging | VPS 4 vCPU / 8 GB / 100 GB (máy riêng, tách khỏi prod) |
| Production | VPS 8 vCPU / 16 GB / 200 GB SSD |

- **Backup:** `pgBackRest` hoặc WAL-G (full + WAL, PITR), mã hoá, đẩy **offsite khác nhà cung cấp VPS**, giữ 30 ngày; **RPO ≤ 15 phút, RTO ≤ 4 giờ**; diễn tập restore hàng tháng; runbook ở `docs/van-hanh/`. Một VPS là điểm lỗi đơn: chấp nhận ở R1–R3, đánh giá VPS dự phòng lạnh ở R4.
- Nginx: TLS (Let's Encrypt), rate-limit, giới hạn upload, header bảo mật.

### 8.2. CI/CD
Lint → unit (JUnit, Vitest) → **golden-master** → integration (Testcontainers PostgreSQL 18) → build image → GHCR. Staging tự động khi merge `develop`; production cần duyệt thủ công + tag; giữ 3 image gần nhất, script rollback.

### 8.3. Bảo mật
- Argon2id; JWT access 15 phút + refresh rotation; khoá tài khoản sau N lần sai.
- RLS bắt buộc, kiểm thử tự động: 2 tenant không thấy nhau; **không có context → 0 dòng**; role ứng dụng không bypass RLS.
- Audit log bất biến; mã hoá backup; secrets qua biến môi trường/secret manager.
- Dependabot, OWASP Top 10 trước go-live; tuân thủ Luật Bảo vệ dữ liệu cá nhân (hiệu lực 01/01/2026) với dữ liệu khách hàng/đại lý: giới hạn truy cập, nhật ký truy cập, quy trình xoá/xuất dữ liệu.

---

## 9. Triển khai

### 9.1. Đội hình
| Vai trò | SL | Ghi chú |
|---|---|---|
| Tech Lead / Fullstack | 1 | Kiến trúc, review, RLS, engine |
| Backend Java | 1–2 | Rule engine, optimizer, nghiệp vụ |
| Frontend Next.js | 1 | Admin + dealer + PWA |
| BA / chuyên gia nhôm kính | 1 | **Bắt buộc** |
| **Chủ sở hữu nghiệp vụ phía xưởng** | 1 (được chỉ định) | Có quyền **ký duyệt tham số**, cam kết SLA phản hồi ≤ 2 ngày làm việc — nút thắt lớn nhất của dự án |
| QA | 0,5–1 | Golden-master, e2e |
| DevOps (kiêm) | 0,3 | |
| UI/UX | 0,3 (giai đoạn đầu) | |

### 9.2. Nghiệm thu mỗi release (DoD)
- Rule mới: có golden-master, `status: APPROVED` (xưởng ký).
- API có OpenAPI, integration test pass, **không lỗi cross-tenant**.
- Shadow mode đạt ngưỡng chênh lệch ≤ 1% (R1) trước khi go-live.
- UAT ≥ 95% test case pass, không còn blocker/critical; có hướng dẫn sử dụng; in PDF đúng khổ.

---

## 10. Kiểm thử
- **Unit:** công thức, làm tròn, giá, thuế, optimizer.
- **Golden-master:** theo mục 4.4, chạy mỗi lần sửa rule.
- **Property test** cho engine: kích thước hợp lệ → không có đoạn/kính âm; BOM kính ≤ diện tích ô.
- **Integration:** Testcontainers (PostgreSQL 18), test RLS 2 tenant + fail-closed.
- **E2E:** Playwright: bóc tách → báo giá → đơn → phiếu cắt.
- **Hiệu năng:** bóc tách 1 item < 300 ms; báo giá 50 dòng < 3 s; tối ưu cắt 50 bộ < 10 s (async nếu lớn hơn).

---

## 11. Rủi ro

| Rủi ro | Mức | Biện pháp |
|---|---|---|
| Công thức/tham số sai hoặc không thống nhất giữa xưởng | **Cao** | Chủ sở hữu nghiệp vụ ký duyệt; golden-master; `explain`; **shadow mode**; rule `DRAFT` không bán |
| Nghẽn vì chuyên gia xưởng thiếu thời gian | **Cao** | Chỉ định người + SLA; làm theo lát cắt X55 trước; nhập tham số qua Excel |
| Bộ cửa ghép/chia ô phức tạp hơn dự kiến | Cao | Layout tree từ R1a (1 ô), R1b (≤ 2 cấp); thu thập 30 ca ghép thật ở Sprint 0 |
| Thiếu dữ liệu đầu vào (mã nhôm, giá) | Cao | Template Excel chuẩn; thu thập ở Sprint 0 |
| Rò rỉ dữ liệu giữa tenant / lộ công thức, giá vốn cho đại lý | Cao | RLS fail-closed + test; mức xem BOM; audit |
| Thay đổi VAT 01/01/2027 | Trung bình | `tax_rates` theo hiệu lực; kế toán xác nhận; kiểm tra văn bản mới trước go-live |
| Nâng cấp lớn của framework (Boot 4 / Hibernate 7) làm hỏng thư viện | Trung bình | Spike Sprint 0; ghim phiên bản; plan B Boot 3.5 + hỗ trợ thương mại không khuyến nghị |
| Phụ thuộc dự án OSS ngừng bảo trì (vd MinIO) | Trung bình | Trừu tượng `FileStorage`; tránh phụ thuộc cứng |
| Optimizer chậm/kém hiệu quả | Trung bình | Async + giới hạn thời gian + benchmark trước khi thêm CP-SAT |
| Mất dữ liệu / sự cố VPS | Trung bình | RPO/RTO, backup offsite, diễn tập restore |
| Scope creep | Trung bình | Phạm vi theo release; change request; mục "ngoài phạm vi" ở mục 3 |
| Người dùng không chuyển sang hệ thống mới | Trung bình | Shadow mode, đào tạo, KPI chấp nhận 90% |

---

## 12. Việc cần làm ngay (Sprint 0 — 3 tuần)

1. **Đo baseline** KPI: bấm giờ ≥ 20 bộ; thống kê hao hụt 1 tháng.
2. **Chốt quy ước**: `dimMode`, chiều dài cắt 45°, làm tròn kính, diện tích tối thiểu, phương pháp giá (khoán m² vs cộng từ BOM), mức xem BOM của đại lý, bảng giá dùng chung hay riêng theo chi nhánh, danh sách hệ nhánh vát cạnh.
3. **Thu thập danh mục** (profile, kính, phụ kiện, bảng giá) theo template Excel.
4. **Workshop tham số** (3–4 buổi): ưu tiên **X55 × cửa sổ/cửa đi mở quay + 1 bộ cửa ghép**; sau đó 3 hệ chính × 5 loại × 1–2 kiểu mở phổ biến.
5. **Ca mẫu vàng:** ≥ 30 bộ thật (đủ 5 loại, có ≥ 8 bộ ghép/chia ô) kèm kích thước + BOM + giá.
6. **Spike công nghệ (≤ 3 ngày):** Boot 4.1 + springdoc/OpenPDF/MapStruct; chọn EvalEx vs cel-java; PDF tiếng Việt; RLS + connection pool.
7. **Khung kỹ thuật:** repo, compose, CI/CD, staging, Flyway V1 (gồm RLS + role ứng dụng không owner).
8. **Chốt tenant:** danh sách chi nhánh, đại lý, vai trò/quyền; **chỉ định chủ sở hữu nghiệp vụ phía xưởng**.
9. **Kế toán:** xác nhận cách xử lý VAT (8%→10%), mẫu báo giá, dữ liệu xuất sang phần mềm kế toán.

> Mọi con số công thức trong tài liệu là **minh hoạ**; bảng tham số chính thức do kỹ thuật BOSSGroup xác nhận trước khi cấu hình.

---

## Phụ lục A — Đánh giá bản 1.1 (tóm tắt)

**Điểm mạnh giữ lại:** metadata-driven, golden-master, snapshot báo giá, RLS ở tầng CSDL, 5 loại sản phẩm bắt buộc, phân kỳ theo release, danh sách rủi ro thực tế.

**Điểm yếu đã xử lý:** mô hình rule không phủ bộ cửa ghép; quy ước kích thước/cắt chưa chốt; ví dụ số liệu sai; rule nhân bản quá nhiều; nguồn chuẩn mâu thuẫn; tenant model quá đơn giản; phụ thuộc giữa các release sai thứ tự; công nghệ lỗi thời/rủi ro (Spring Boot, MinIO, iText); hạ tầng thừa so với quy mô đội; thiếu thực thể (khách hàng, hợp đồng, thanh toán, thuế theo hiệu lực); UX nhập liệu chậm; KPI chưa có baseline; buffer quá mỏng.
