# KẾ HOẠCH TỔNG THỂ DỰ ÁN
## Hệ thống bóc tách – báo giá – sản xuất nhôm kính BOSSGroup

| Hạng mục | Nội dung |
|---|---|
| Tên dự án | Webapp bóc tách nhôm kính BOSSGroup |
| Phiên bản kế hoạch | 1.1 (14/12/2026: chốt CSDL PostgreSQL) |
| Ngày lập | 05/12/2026 |
| Backend | Java 21 + Spring Boot 3.x |
| Frontend | Node.js + Next.js (React, TypeScript) |
| Cơ sở dữ liệu | PostgreSQL 16+ (JSONB, RLS; đã kiểm thử với PostgreSQL 18) |
| Hạ tầng | Cloud VPS + Docker (docker-compose) |
| Mô hình tổ chức | Nội bộ nhiều chi nhánh + cổng đại lý/khách hàng (multi-tenant) |

---

## 1. Mục tiêu dự án

### 1.1. Mục tiêu nghiệp vụ
1. Chuẩn hoá và số hoá toàn bộ quy trình bóc tách cửa nhôm kính của BOSSGroup cho 3 hệ chính **Xingfa, BWD, TJ**, hệ **vát cạnh** và các hệ nhánh (X55, X65, X95, BWD68/75/118, TJ55A/TJ55B…). Mỗi hệ nhánh hỗ trợ đủ **5 loại sản phẩm: cửa đi, cửa sổ, vách kính có khung, vách kính không khung, vách nhôm không kính**.
2. Từ kích thước và kiểu mở của bộ cửa, hệ thống tự động sinh **BOM** (thanh nhôm, kính, phụ kiện, vật tư phụ) và **báo giá** theo m² hoặc theo bộ, có chiết khấu và thuế.
3. Tối ưu cắt nhôm (chia thanh 6m/6.5m) để giảm hao hụt, xuất phiếu cắt cho xưởng.
4. Quản lý đơn hàng xuyên suốt: báo giá → hợp đồng → sản xuất → lắp đặt → quyết toán.
5. Quản lý tồn kho nhôm/kính/phụ kiện và đề xuất mua hàng theo BOM đơn đã chốt.
6. Cho phép đại lý/khách hàng doanh nghiệp tự bóc tách – báo giá theo bảng giá được phân cấp, dữ liệu tách biệt tuyệt đối.

### 1.2. Mục tiêu kỹ thuật
- Kiến trúc **metadata-driven**: thêm hệ nhôm mới hoặc kiểu mở mới bằng cấu hình dữ liệu, không sửa code.
- Kết quả bóc tách kiểm chứng được: mỗi con số truy vết đến công thức và tham số nào.
- API-first (OpenAPI), frontend tách biệt backend, sẵn sàng mở rộng mobile/app sau này.
- Multi-tenant an toàn ở tầng CSDL (Row-Level Security), không chỉ ở tầng ứng dụng.

### 1.3. Chỉ số thành công (KPI)
| Chỉ số | Hiện trạng (giả định) | Mục tiêu |
|---|---|---|
| Thời gian bóc tách 1 bộ cửa | 15–30 phút (thủ công) | < 2 phút |
| Sai sót BOM | 3–5% | < 0.5% |
| Tỷ lệ hao hụt nhôm | 8–12% | ≤ 5% |
| Thời gian ra báo giá PDF | 1–2 giờ | < 1 phút |
| Thời gian tra cứu tiến độ đơn | Gọi điện hỏi xưởng | Tức thời trên hệ thống |

---

## 2. Đặc thù nghiệp vụ — điểm cốt lõi của dự án

### 2.1. Cấu trúc phân cấp hệ cửa
```
Dòng sản phẩm (series)
└── Hệ nhôm (door_system)                 VD: Xingfa, BWD, TJ, Vát cạnh
    └── Hệ nhánh (system_variant)         VD: X55, X65, X95, BWD68, BWD75, BWD118, TJ55A, TJ55B
        └── Loại sản phẩm (product_category)
            CUA_DI | CUA_SO | VACH_KINH_CO_KHUNG | VACH_KINH_KHONG_KHUNG | VACH_NHOM_KHONG_KINH
            └── Kiểu mở / kết cấu (opening_type)  VD: mở quay, trượt, hất, xếp trượt, cố định, vát cạnh...
                └── Bộ quy tắc bóc tách (rule)   — thanh nhôm + kính/panel + phụ kiện
```

Mỗi hệ nhánh khác nhau ở: bề rộng mặt cắt profile, độ dày, bộ profile (khung bao, cánh, đố, hèm), góc cắt (45° / vát / vuông), khe hở kỹ thuật, bộ phụ kiện, chiều dài cây nhôm bán (6m/6.4m/6.5m), đơn giá.

> **Nguyên tắc thiết kế số 1:** *Không hard-code công thức.* Toàn bộ tham số và công thức lưu trong CSDL, có phiên bản và hiệu lực theo thời gian. Đây là yếu tố quyết định dự án có sống được 3–5 năm hay không, vì danh mục hệ cửa sẽ liên tục phát sinh.

### 2.2. Năm loại sản phẩm — mọi hệ đều phải có

Mỗi hệ nhánh **bắt buộc khai báo đủ 5 loại sản phẩm**, mỗi loại có danh sách kiểu mở/kết cấu và bộ quy tắc bóc tách riêng:

| Loại sản phẩm | Mã | Thành phần BOM chính | Kiểu mở / kết cấu phổ biến | Lưu ý |
|---|---|---|---|---|
| Cửa đi | `CUA_DI` | Profile khung + cánh, kính, phụ kiện cửa, gioăng | Mở quay 1–2 cánh, mở trượt, xếp trượt, mở hất, tự động (nếu có) | Khoá đa điểm, kính an toàn, chịu tải |
| Cửa sổ | `CUA_SO` | Profile khung + cánh, kính, phụ kiện, lưới (tuỳ chọn) | Mở quay, mở hất, trượt, trượt quay, cố định, kết hợp | Có thể thêm lưới chống muỗi |
| Vách kính có khung | `VACH_KINH_CO_KHUNG` | Profile khung/đố + kính + gioăng | Vách cố định, vách có cửa xen kẽ, vách trượt, vách xoay | Dùng hệ nhôm tương ứng |
| Vách kính không khung | `VACH_KINH_KHONG_KHUNG` | Kính cường lực 10–12mm + phụ kiện inox | Cố định (kẹp U/L), cửa kính cường lực, vách trượt không khung | Không dùng profile nhôm; cần kiểm tra tải kính |
| Vách nhôm không kính | `VACH_NHOM_KHONG_KINH` | Profile nhôm + tấm panel/lam nhôm | Vách đặc, vách lam, vách panel trang trí | Không có hạng mục kính; giá theo m² panel/lam |

**Ma trận phủ sản phẩm** (tất cả hệ đều có đủ 5 loại; hệ nhánh có thể tạm ẩn loại chưa kinh doanh):

| Hệ nhánh | Cửa đi | Cửa sổ | Vách kính có khung | Vách kính không khung | Vách nhôm không kính |
|---|:---:|:---:|:---:|:---:|:---:|
| Xingfa X55 / X65 / X95 | ✓ | ✓ | ✓ | ✓ | ✓ |
| BWD 68 / 75 / 118 | ✓ | ✓ | ✓ | ✓ | ✓ |
| TJ55A / TJ55B | ✓ | ✓ | ✓ | ✓ | ✓ |
| Hệ vát cạnh và các hệ nhánh | ✓ | ✓ | ✓ | ✓ | ✓ |

Nguyên tắc áp dụng:
- Không bắt buộc hệ nhánh phải có mọi **kiểu mở**, nhưng bắt buộc có đủ **5 loại sản phẩm** (bật/tắt bằng cờ "đang kinh doanh").
- **Vách kính không khung** không dùng profile nhôm của hệ → BOM chỉ gồm kính + phụ kiện inox, nhưng vẫn gắn hệ nhánh để thống nhất báo giá/thương hiệu.
- **Vách nhôm không kính** thay kính bằng panel/lam nhôm → BOM có profile + panel, không có kính.
- Đơn vị báo giá theo loại: cửa tính theo bộ/m², vách tính theo m², phụ kiện theo bộ/chiếc.
- Rule bóc tách dùng khoá **(hệ nhánh × loại sản phẩm × kiểu mở)**.

### 2.3. Ba loại công thức bóc tách
| Thành phần | Đầu vào | Đầu ra |
|---|---|---|
| Thanh nhôm | Kích thước W×H, số cánh, kiểu mở, tham số hệ | Danh sách đoạn cắt: mã profile, chiều dài, số lượng, góc cắt |
| Kính | Kích thước từng ô kính, loại kính (cường lực, dán, hộp, low-e…) | Diện tích m² từng tấm, quy cách, số tấm |
| Phụ kiện & vật tư | Kiểu mở, số cánh, kích thước | Bộ phụ kiện (bản lề, khóa, tay nắm, ray, bánh xe…), gioăng (m), keo, ốc, silicon |

### 2.4. Ví dụ minh hoạ công thức (cần xưởng xác nhận trước khi đưa vào hệ thống)
Cửa sổ mở quay 2 cánh, hệ Xingfa X55, W = 1500mm, H = 1500mm.
Tham số giả định: mặt cắt khung bao nhìn thấy a = 45mm, khe hở k = 4mm, mặt cắt cánh b = 40mm.

| Hạng mục | Công thức | Kết quả |
|---|---|---|
| Khung bao | 2×W + 2×H | 2×1500 + 2×1500 = 6000mm (4 thanh) |
| Chiều rộng cánh | (W − 2a − k)/2 | (1500 − 90 − 4)/2 = 703mm |
| Chiều cao cánh | H − 2a − k | 1500 − 90 − 4 = 1406mm |
| Thanh cánh (mỗi cánh) | 2×1406 + 2×703 | 4218mm → 2 cánh = 8436mm |
| Kính (mỗi ô) | (703 − 2b − k) × (1406 − 2b − k) | 617 × 1320 ≈ 0.81 m² → 2 ô = 1.63 m² |
| Phụ kiện | theo bộ mở quay 2 cánh | bản lề ×6, tay nắm ×2, khoá đa điểm ×1, gioăng = chu vi |

Các hệ số a, b, k, hao cắt, góc cắt của **từng hệ nhánh** phải do bộ phận kỹ thuật/xưởng BOSSGroup chốt thành **bảng tham số chuẩn** — đây là tài sản dữ liệu quan trọng nhất của dự án (xem mục 12, Sprint 0).

**Minh hoạ BOM cho các loại sản phẩm vách:**

| Loại sản phẩm | Thành phần BOM minh hoạ |
|---|---|
| Cửa đi / cửa sổ | Như bảng ví dụ phía trên; khác nhau ở kích thước phôi, bộ phụ kiện và tải trọng |
| Vách kính có khung (W×H) | Khung bao/đố theo rule; kính từng khoang; gioăng theo chu vi khung |
| Vách kính không khung (W×H) | 1 tấm kính cường lực 10–12mm kích thước (W−20)×(H−20) → m²; kẹp U/L theo chu vi; gioăng, keo; nếu là cửa kính: bản lề sàn, khoá, tay nắm |
| Vách nhôm không kính (W×H) | Profile khung/đố như vách có khung; tấm panel/lam nhôm: số khoang × diện tích khoang → m²; phụ kiện liên kết |

### 2.5. Quy tắc tính toán chung
- Đơn vị chiều dài: **mm**; diện tích kính: **m²**, làm tròn 2 chữ số thập phân.
- Tiền tệ: **VND**, làm tròn nghìn đồng; VAT cấu hình được (8%/10%).
- Làm tròn cây nhôm **chỉ ở bước tối ưu cắt**, BOM luôn giữ chiều dài thực.
- Báo giá theo **m²** hoặc **bộ**, hỗ trợ phụ phí (màu sơn, kính đặc biệt, vận chuyển, lắp đặt, cao tầng…).
- Vách kính không khung báo giá theo **m² kính + bộ phụ kiện**; vách nhôm không kính báo giá theo **m² panel/lam** (không có hạng mục kính).
- Bảng giá có **phiên bản + ngày hiệu lực**; báo giá cũ giữ nguyên giá tại thời điểm lập.

---

## 3. Phạm vi & phân kỳ phát hành

Phạm vi mục tiêu gồm cả 4 nhóm nghiệp vụ đã chốt, chia thành 4 bản phát hành để kiểm soát rủi ro:

| Release | Nội dung | Thời gian | Kết quả bàn giao |
|---|---|---|---|
| **Sprint 0** | Chuẩn hoá dữ liệu, kiến trúc, CI/CD, môi trường | 2 tuần | Repo, staging, bộ dữ liệu mẫu, đặc tả công thức |
| **R1 — Lõi bóc tách & báo giá** | Danh mục hệ cửa & 5 loại sản phẩm, rule engine, bóc tách, báo giá, PDF, phân quyền đa chi nhánh, cổng đại lý cơ bản | 10–12 tuần | Bóc tách + báo giá chạy thật cho 3 hệ chính × 5 loại sản phẩm |
| **R2 — Tối ưu cắt nhôm** | Cutting optimizer, phiếu cắt, mã QR, quản lý đoạn dư | 5–6 tuần | Phiếu cắt cho xưởng, giảm hao hụt |
| **R3 — Đơn hàng & sản xuất** | Chuyển báo giá → đơn, lệnh sản xuất, trạng thái công đoạn, QC, giao/lắp đặt | 7–8 tuần | Theo dõi đơn xuyên suốt |
| **R4 — Kho, mua hàng & hoàn thiện** | Tồn kho, đề xuất mua, PO, báo cáo, hoàn thiện cổng đại lý, UAT toàn diện | 7–8 tuần | Go-live toàn hệ thống |

Tổng: ~8,5 tháng (gồm buffer 3 tuần). Mỗi release đều có UAT với dữ liệu thật và go-live tăng dần theo chi nhánh.

---

## 4. Kiến trúc hệ thống

### 4.1. Sơ đồ tổng thể
```
┌──────────────────────────── VPS (Docker) ────────────────────────────┐
│                                                                      │
│  Internet ──► Nginx (TLS, rate-limit, reverse proxy)                 │
│                  │                                                   │
│       ┌──────────┴───────────┐                                       │
│       ▼                      ▼                                       │
│  Next.js (Node 22)      Spring Boot API (Java 21)                    │
│  - Admin portal         - REST /api/v1 (OpenAPI)                     │
│  - Dealer portal        - Security (JWT, RBAC, tenant)               │
│  - BFF: cookie httpOnly - Rule engine + Cutting optimizer (OR-Tools) │
│       │                 - Job scheduler (báo cáo, nhắc việc)         │
│       └──────────┬───────────┘                                       │
│                  ▼                                                   │
│   PostgreSQL 16+ (RLS multi-tenant)  Redis 7 (cache, lock)           │
│   MinIO (bản vẽ, hợp đồng, phiếu cắt PDF)                            │
│   Prometheus + Grafana + Loki (giám sát)                             │
└──────────────────────────────────────────────────────────────────────┘
```

### 4.2. Stack công nghệ
| Tầng | Công nghệ |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, TailwindCSS + shadcn/ui, TanStack Query, react-hook-form + zod, next-intl (tiếng Việt) |
| Backend | Spring Boot 3.3+, Spring Security, Spring Data JPA, Flyway, MapStruct, springdoc-openapi, Bean Validation |
| Rule engine | Công thức dạng biểu thức an toàn (DSL giới hạn) lưu JSONB, thư viện evaluate có sandbox; unit test golden-master |
| Tối ưu cắt | Google OR-Tools (CP-SAT) + heuristic First-Fit-Decreasing cho danh sách lớn |
| Xuất file | OpenPDF/iText (báo giá, phiếu cắt), Apache POI (Excel nhập/xuất danh mục) |
| CSDL | PostgreSQL 16+ (JSONB, RLS, pg_trgm, unaccent). Đây là CSDL duy nhất của hệ thống — không dùng MySQL, SQL Server hay H2 kể cả khi test |
| Cache/khóa | Redis 7 (bảng giá, session ngắn hạn, distributed lock khi chạy tối ưu cắt) |
| Lưu trữ file | MinIO (S3-compatible) |
| Xác thực | Spring Security + JWT (access 15 phút, refresh rotation); tùy chọn Keycloak khi cần SSO |
| CI/CD | GitHub Actions → GHCR → deploy Docker Compose qua SSH |
| Giám sát | Prometheus, Grafana, Loki; Sentry (frontend + backend) |

### 4.3. Multi-tenant & phân quyền
- **Mô hình:** 1 database, mọi bảng nghiệp vụ có `tenant_id`; bật **PostgreSQL RLS** — mỗi request set `app.tenant_id` từ JWT claim, kể cả khi code quên lọc thì DB vẫn chặn.
- **Tenant:** mỗi chi nhánh nội bộ và mỗi đại lý doanh nghiệp là một tenant. Đại lý chỉ thấy dữ liệu của mình và bảng giá theo cấp đại lý.
- **RBAC:** vai trò chuẩn `ADMIN`, `SALES`, `TECHNICAL`, `FACTORY`, `WAREHOUSE`, `ACCOUNTANT`, `DEALER_ADMIN`, `DEALER_STAFF`; quyền gắn theo permission (không hard-code theo role) để cấu hình linh hoạt.
- **Audit log:** mọi thao tác tạo/sửa/xoá trên báo giá, đơn hàng, bảng giá đều ghi log (ai, khi nào, giá trị cũ/mới).

### 4.4. Cấu trúc repository (monorepo)

```
webapp-boctach/
├── README.md
├── docker-compose.yml                 # compose gốc (include cấu hình trong infra/docker)
├── .editorconfig
├── .gitignore
│
├── docs/
│   ├── KE_HOACH_TONG_THE.md
│   ├── nghiep-vu/
│   │   ├── tham-so-he-nhom.xlsx       # bảng tham số chuẩn (a, b, k, góc cắt, khe hở)
│   │   ├── quy-trinh-bao-gia.md
│   │   └── ca-mau-vang.md             # mô tả 20–30 ca mẫu
│   ├── api/openapi.json               # export từ springdoc
│   └── van-hanh/                      # hướng dẫn deploy, backup, xử lý sự cố
│
├── backend/                            # Java 21 + Spring Boot (Gradle)
│   ├── build.gradle.kts
│   ├── Dockerfile
│   └── src/
│       ├── main/
│       │   ├── java/vn/bossgroup/boctach/
│       │   │   ├── BoctachApplication.java
│       │   │   ├── common/            # config, tenant, audit, error, utils
│       │   │   ├── iam/               # tenant, user, role, auth
│       │   │   ├── catalog/           # hệ cửa, loại SP, profile, kính, panel, phụ kiện, giá
│       │   │   │   └── domain/ · repository/ · service/ · web/
│       │   │   ├── takeoff/
│       │   │   │   ├── rule/          # RuleLoader, RuleValidator, ExpressionEvaluator
│       │   │   │   ├── engine/        # tính BOM thanh nhôm / kính / panel / phụ kiện
│       │   │   │   └── web/
│       │   │   ├── quotation/
│       │   │   ├── cutting/           # optimizer OR-Tools + heuristic
│       │   │   ├── order/             # đơn hàng, sản xuất, QC, giao lắp
│       │   │   ├── inventory/         # kho, mua hàng
│       │   │   └── report/
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-{dev,staging,prod}.yml
│       │       ├── db/migration/      # Flyway V1__init.sql, V2__catalog.sql...
│       │       └── rules/             # ⭐ RULE THEO HỆ NHÁNH — chi tiết mục 4.5
│       │           ├── _schema/rule-schema.json
│       │           ├── xingfa/
│       │           │   ├── _brand.yaml
│       │           │   ├── x55/
│       │           │   │   ├── system.yaml         # metadata + tham số mặc định
│       │           │   │   ├── cua-di/
│       │           │   │   │   ├── mo-quay-1-canh.yaml
│       │           │   │   │   ├── mo-quay-2-canh.yaml
│       │           │   │   │   ├── mo-truot-2-canh.yaml
│       │           │   │   │   └── xep-truot.yaml
│       │           │   │   ├── cua-so/
│       │           │   │   ├── vach-kinh-co-khung/
│       │           │   │   ├── vach-kinh-khong-khung/
│       │           │   │   └── vach-nhom-khong-kinh/
│       │           │   ├── x65/        # cùng cấu trúc như x55
│       │           │   └── x95/
│       │           ├── bwd/
│       │           │   ├── bwd68/      # cùng cấu trúc
│       │           │   ├── bwd75/
│       │           │   └── bwd118/
│       │           ├── tj/
│       │           │   ├── tj55a/      # cùng cấu trúc
│       │           │   └── tj55b/
│       │           └── vat-canh/
│       │               ├── _brand.yaml
│       │               └── <variant>/  # mỗi hệ vát cạnh một thư mục riêng
│       └── test/
│           ├── java/vn/bossgroup/boctach/
│           │   ├── takeoff/RuleGoldenMasterTest.java  # tự quét toàn bộ fixture
│           │   └── ...
│           └── resources/rule-cases/                  # ⭐ ca mẫu vàng, cùng cây thư mục
│               ├── xingfa/x55/cua-so/mo-quay-2-canh/
│               │   ├── case-01.yaml                    # input + BOM + giá kỳ vọng
│               │   └── case-02.yaml
│               ├── bwd/bwd75/vach-kinh-khong-khung/co-dinh/
│               └── ...
│
├── frontend/                           # Next.js 15 (TypeScript)
│   ├── package.json
│   ├── next.config.ts
│   ├── Dockerfile
│   └── src/
│       ├── app/
│       │   ├── (auth)/login/
│       │   ├── (admin)/
│       │   │   ├── layout.tsx
│       │   │   ├── dashboard/
│       │   │   ├── catalog/
│       │   │   │   ├── systems/[variantId]/   # hệ + hệ nhánh + loại SP
│       │   │   │   ├── profiles/
│       │   │   │   ├── glass/
│       │   │   │   ├── panels/
│       │   │   │   └── accessories/
│       │   │   ├── rules/[variantId]/[category]/[openingTypeId]/
│       │   │   ├── takeoff/new/               # wizard 5 bước
│       │   │   ├── quotations/
│       │   │   ├── cutting/
│       │   │   ├── orders/
│       │   │   ├── production/
│       │   │   ├── inventory/
│       │   │   ├── purchasing/
│       │   │   └── reports/
│       │   ├── (dealer)/                      # cổng đại lý
│       │   └── api/                           # BFF proxy + cookie httpOnly
│       ├── features/                          # code theo domain, khớp backend
│       │   ├── catalog/    # mỗi feature: api.ts · hooks.ts · types.ts · schema.ts
│       │   ├── takeoff/    ├── quotation/   ├── cutting/
│       │   ├── order/      ├── inventory/   └── report/
│       ├── components/
│       │   ├── ui/         # shadcn/ui
│       │   ├── forms/      ├── tables/      ├── charts/
│       │   └── layout/
│       ├── lib/            # http client, auth, format tiền/mm/m², permissions
│       ├── messages/vi.json  # next-intl
│       └── styles/
│
├── infra/
│   ├── docker/
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.dev.yml
│   │   ├── docker-compose.prod.yml
│   │   └── nginx/          # nginx.conf, conf.d/default.conf
│   ├── scripts/
│   │   ├── backup.sh       ├── restore.sh
│   │   ├── deploy.sh       └── rule-sync.sh
│   └── grafana/dashboards/
│
└── .github/workflows/
    ├── ci.yml              # lint + unit/integration test + golden-master
    ├── cd-staging.yml
    └── cd-prod.yml
```

### 4.5. Quy ước tổ chức rule theo hệ nhánh (bắt buộc)

Mục tiêu: **mỗi hệ nhánh là một thư mục độc lập**, sửa công thức của hệ nào chỉ đụng dữ liệu của hệ đó; thêm hệ nhánh mới không phải sửa code Java hay migration CSDL.

1. **Một hệ nhánh = một thư mục**: `backend/src/main/resources/rules/<brand>/<variant>/` — VD `xingfa/x55`, `xingfa/x65`, `bwd/bwd75`, `bwd/bwd118`, `tj/tj55a`, `vat-canh/<variant>`. Không file nào chứa rule của nhiều hệ nhánh.
2. **Cấu trúc cố định bên trong mỗi hệ nhánh:**
   - `system.yaml` — metadata hệ nhánh: mã, tên hiển thị, chiều dài cây nhôm, danh sách màu/sơn, tham số mặc định (`a`, `b`, `k`, góc cắt), cờ bật/tắt từng loại sản phẩm.
   - Đúng **5 thư mục loại sản phẩm** với slug cố định: `cua-di/`, `cua-so/`, `vach-kinh-co-khung/`, `vach-kinh-khong-khung/`, `vach-nhom-khong-kinh/`. Loại chưa kinh doanh vẫn giữ thư mục nhưng đặt `enabled: false` trong `_category.yaml`.
   - **Mỗi kiểu mở = một file YAML riêng**, tên slug không dấu: `mo-quay-1-canh.yaml`, `mo-quay-2-canh.yaml`, `mo-truot-2-canh.yaml`, `co-dinh.yaml`, `xep-truot.yaml`…
3. **Mẫu file rule:**
```yaml
# rules/xingfa/x55/cua-so/mo-quay-2-canh.yaml
code: X55-CS-MQ2
name: "Cửa sổ mở quay 2 cánh"
system: xingfa/x55
category: cua-so
opening: mo-quay-2-canh
version: 1
effectiveFrom: 2026-12-01
params: { a: 45, b: 40, k: 4, cutAngle: 45 }
parts:
  - { role: KHUNG_BAO, qty: 2, length: "W", angle: 45 }
  - { role: KHUNG_BAO, qty: 2, length: "H", angle: 45 }
  - { role: CANH, qty: "2*n_canh", length: "H - 2*a - k", angle: 45 }
  - { role: CANH, qty: "2*n_canh", length: "(W - 2*a - k)/n_canh", angle: 45 }
glass: { qty: "n_canh", width: "canh_w - 2*b - k", height: "canh_h - 2*b - k" }
accessories:
  - { code: BAN_LE, qty: "3*n_canh" }
  - { code: TAY_NAM, qty: "n_canh" }
  - { code: KHOA_DA_DIEM, qty: 1 }
```
4. **File là nguồn chuẩn duy nhất (single source of truth):**
   - Backend có lệnh `rule:validate` (kiểm schema JSON + thử dải kích thước biên) và `rule:sync` (upsert vào bảng `system_opening_rules` kèm hash/version, bỏ qua file không đổi).
   - UI quản trị chỉ **xem và chạy test** rule. Mọi thay đổi công thức phải sửa file → commit → CI golden-master xanh → `rule:sync`. Không sửa trực tiếp DB production để tránh lệch git ↔ DB.
   - Quy trình `rule:sync` có chế độ dry-run in ra danh sách rule thay đổi trước khi ghi.
5. **Golden-master test tự quét thư mục**: `src/test/resources/rule-cases/<brand>/<variant>/<category>/<opening>/case-*.yaml`. Thêm hệ nhánh mới = thêm thư mục ca mẫu, **không viết code test mới**.
6. **Checklist thêm hệ nhánh mới (không cần code):**
   1) Tạo `rules/<brand>/<variant>/system.yaml`.
   2) Tạo đủ 5 thư mục loại sản phẩm, bật/tắt theo thực tế kinh doanh.
   3) Thêm file cho từng kiểu mở của mỗi loại sản phẩm.
   4) Thêm ca mẫu vàng tương ứng dưới `rule-cases/`.
   5) Chạy `./gradlew rule:validate test` — CI phải xanh.
   6) Chạy `rule:sync` (dry-run → thật) lên staging, UAT, rồi production.
7. **Quy ước tên:** thư mục/tên file dùng ASCII không dấu, kebab-case; tên hiển thị tiếng Việt đặt trong trường `name` của YAML.
8. **Frontend không tạo file riêng cho từng hệ nhánh** — hệ nhánh là dữ liệu, giao diện dùng chung; tránh nhân bản code và lệch hành vi giữa các hệ.

---

## 5. Thiết kế nghiệp vụ lõi

### 5.1. Danh mục nền (catalog)
- **Hệ cửa:** dòng, hệ, hệ nhánh, màu/sơn, loại ray, chiều dài cây nhôm mặc định.
- **Loại sản phẩm:** cửa đi, cửa sổ, vách kính có khung, vách kính không khung, vách nhôm không kính; cờ "đang kinh doanh" theo từng hệ nhánh.
- **Profile nhôm:** mã, tên, hệ, vai trò (khung bao / cánh / đố / hèm / nẹp), trọng lượng/m, đơn giá theo màu.
- **Kính:** loại (đơn, hộp, cường lực, dán, low-e), độ dày, đơn giá/m², quy cách tấm.
- **Panel/lam nhôm:** loại, độ dày, màu, đơn giá/m² (cho vách nhôm không kính).
- **Phụ kiện:** mã, bộ (bộ mở quay, bộ trượt, bộ xếp trượt…), đơn giá, đơn vị; tách nhóm **phụ kiện inox cho vách kính không khung** (kẹp U/L, bản lề sàn, khoá, tay nắm).
- **Vật tư phụ:** gioăng, keo, silicon, ốc, định mức theo m dài hoặc theo bộ.
- **Nhân công & dịch vụ:** lắp đặt/m², vận chuyển, phụ phí cao tầng.
- **Bảng giá:** nhiều phiên bản, ngày hiệu lực, giá theo cấp đại lý; không sửa phiên bản cũ.

### 5.2. Rule engine bóc tách
Mỗi **rule** gắn với bộ ba **(hệ nhánh × loại sản phẩm × kiểu mở)**, gồm các khối cấu hình JSONB (`parts`, `glass` hoặc `panels`, `accessories`). Ví dụ rule cho cửa sổ mở quay 2 cánh:

```jsonc
{
  "params": { "a": 45, "b": 40, "k": 4, "cutAngle": 45 },
  "parts": [
    { "role": "KHUNG_BAO", "qty": 2, "length": "W", "angle": 45 },
    { "role": "KHUNG_BAO", "qty": 2, "length": "H", "angle": 45 },
    { "role": "CANH",      "qty": "2*n_canh", "length": "H - 2*a - k", "angle": 45 },
    { "role": "CANH",      "qty": "2*n_canh", "length": "(W - 2*a - k)/n_canh", "angle": 45 }
  ],
  "glass": { "qty": "n_canh", "width": "canh_w - 2*b - k", "height": "canh_h - 2*b - k" },
  "accessories": [
    { "code": "BAN_LE",  "qty": "3*n_canh" },
    { "code": "TAY_NAM", "qty": "n_canh" },
    { "code": "KHOA_DA_DIEM", "qty": 1 }
  ]
}
```

Với **vách kính không khung**: `parts: []`, `glass` là kính cường lực 10–12mm, `accessories` gồm kẹp U/L, bản lề sàn, khoá, tay nắm. Với **vách nhôm không kính**: giữ `parts`, thay `glass` bằng `panels` (số khoang, kích thước khoang).

Yêu cầu kỹ thuật:
- Biến cho phép: `W`, `H`, `n_canh`, tham số hệ, kết quả trung gian (ví dụ `canh_w`).
- Expression evaluator chạy trong sandbox (whitelist hàm toán học), **không** eval mã tuỳ ý.
- Validate rule khi lưu (biến chưa khai báo, công thức âm khi thử nghiệm dải kích thước).
- **Golden-master test:** mỗi rule có bộ ca mẫu (kích thước + BOM kỳ vọng) do xưởng xác nhận; CI chạy lại toàn bộ khi sửa rule.
- Tổ chức file rule theo từng hệ nhánh và quy trình `validate/sync`: xem mục 4.5.

### 5.3. Luồng bóc tách & báo giá
```
Chọn hệ → Chọn loại sản phẩm → Chọn kiểu mở → Nhập W×H, số cánh/khoang, màu, loại kính/panel, phụ kiện tuỳ chọn
   → Hệ thống chạy rule → BOM chi tiết (nhôm / kính hoặc panel / phụ kiện / vật tư)
   → Tính giá (bảng giá hiệu lực + chiết khấu + VAT + phụ phí)
   → Xem trước & điều chỉnh → Lưu báo giá (mã BG-YYYY-xxxxx) → PDF gửi khách
```
- Báo giá lưu **snapshot** BOM + giá tại thời điểm lập (không phụ thuộc bảng giá sau này).
- Hỗ trợ nhân bản báo giá, so sánh phương án, duyệt nội bộ (workflow duyệt chiết khấu vượt hạn mức).

### 5.4. Tối ưu cắt nhôm (R2)
- **Đầu vào:** danh sách đoạn cắt (mã profile, dài, SL, góc cắt), chiều dài cây (6m/6.5m), kerf (3–5mm), tồn đoạn dư được phép dùng.
- **Ràng buộc:** không trộn mã profile; tôn trọng góc cắt; ưu tiên tận dụng đoạn dư; hạn mức thời gian tính toán.
- **Thuật toán:** FFD/BFD + local search cho đơn lớn (nhanh); OR-Tools CP-SAT cho bài toán nhỏ cần tối ưu tuyệt đối. Hàm mục tiêu: số cây → tỷ lệ hao → cân bằng.
- **Đầu ra:** phiếu cắt theo cây (danh sách đoạn + phần dư), nhãn dán có QR (mã đơn, mã cửa, vị trí, số thứ tự), cập nhật tồn kho khi xác nhận cắt.
- **KPI:** hao hụt ≤ 5–8% tuỳ hệ; đo được trước/sau bằng báo cáo.

Áp dụng cho cửa đi, cửa sổ, vách kính có khung và vách nhôm không kính (có profile nhôm). **Vách kính không khung bỏ qua bước cắt nhôm** — chỉ cắt kính theo kích thước và lên bộ phụ kiện inox.

### 5.5. Đơn hàng → sản xuất (R3)
- Trạng thái: `DRAFT → QUOTED → CONFIRMED → IN_PRODUCTION (CUTTING → MACHINING → ASSEMBLY → GLAZING → QC) → READY → DELIVERED → INSTALLED → CLOSED`.
- Lệnh sản xuất sinh từ đơn đã xác nhận; công đoạn có người phụ trách, thời hạn, quét QR cập nhật trạng thái tại xưởng.
- Kiểm tra chất lượng (QC checklist), biên bản giao nhận, nghiệm thu lắp đặt.

### 5.6. Kho & mua hàng (R4)
- Tồn kho: nhôm theo cây + đoạn dư, kính theo tấm, panel/lam nhôm, phụ kiện (nhôm và inox) theo chiếc; lô nhập, giá vốn bình quân.
- Giao dịch: nhập, xuất sản xuất (theo lệnh), trả lại, điều chỉnh, hao hụt.
- **Đề xuất mua hàng** = Σ BOM đơn đã xác nhận − tồn khả dụng − lượng đang về; gộp theo nhà cung cấp; PO có lịch sử giá.
- Cảnh báo tồn tối thiểu, báo cáo vòng quay tồn.

---

## 6. Thiết kế dữ liệu (PostgreSQL)

### 6.1. Nhóm bảng chính
| Nhóm | Bảng |
|---|---|
| IAM | `tenants`, `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `audit_logs` |
| Catalog | `brands`, `door_systems`, `system_variants`, `product_categories`, `opening_types`, `profiles`, `profile_roles`, `glass_types`, `panel_types`, `accessories`, `accessory_sets`, `consumables`, `labor_rates` |
| Rule | `system_opening_rules` (khoá `variant × category × opening_type`, JSONB), `rule_versions`, `rule_test_cases` |
| Giá | `price_lists`, `price_list_items`, `dealer_levels`, `discount_policies` |
| Bóc tách/Báo giá | `takeoffs`, `takeoff_items`, `takeoff_bom_lines`, `quotations`, `quotation_items`, `quotation_snapshots` |
| Cắt | `cutting_runs`, `cutting_bars`, `cutting_parts`, `remnants` |
| Đơn/Sản xuất | `orders`, `order_items`, `production_orders`, `work_orders`, `qc_records`, `deliveries` |
| Kho/Mua | `warehouses`, `inventory_items`, `stock_movements`, `suppliers`, `purchase_orders`, `purchase_order_lines` |

### 6.2. Quy ước
- Mọi bảng nghiệp vụ: `id UUID`, `tenant_id`, `created_at/by`, `updated_at/by`, `version` (optimistic lock).
- Tên cột `snake_case`, index trên `(tenant_id, ...)`; RLS policy theo `tenant_id`.
- Dữ liệu công thức/BOM chi tiết dùng `JSONB` để linh hoạt, kèm cột chuẩn hoá cho phần cần truy vấn/báo cáo.
- Mỗi rule duy nhất theo khoá `(system_variant_id, product_category_id, opening_type_id)`; mỗi hệ nhánh có cờ bật/tắt từng loại sản phẩm.
- Migration bằng **Flyway**, không sửa migration đã chạy.

---

## 7. Thiết kế API & Frontend

### 7.1. API (REST, `/api/v1`)
| Nhóm | Endpoint tiêu biểu |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| Catalog | `GET/POST /systems`, `/systems/{id}/variants`, `/profiles`, `/glass-types`, `/accessories` |
| Rule | `GET /rules?variantId=&category=&openingType=`, `PUT /rules/{variantId}/{categoryCode}/{openingTypeId}`, `POST /rules/{id}/test` |
| Bóc tách | `POST /takeoffs/preview` (không lưu), `POST /takeoffs`, `GET /takeoffs/{id}` |
| Báo giá | `POST /quotations`, `GET /quotations`, `GET /quotations/{id}/pdf` |
| Cắt | `POST /cutting-runs`, `GET /cutting-runs/{id}/sheet.pdf` |
| Đơn/SX | `POST /orders`, `PATCH /orders/{id}/status`, `GET /production/board` |
| Kho/Mua | `GET /inventory`, `POST /stock-movements`, `POST /purchase-orders/suggest` |
| Đại lý | `GET /dealer/catalog`, `POST /dealer/quotations` (scope theo tenant) |

Quy ước: phân trang `page/size/sort`, lỗi theo RFC 7807, OpenAPI tự sinh, idempotency-key cho tạo đơn.

### 7.2. Frontend Next.js
- **Route groups:** `(admin)` và `(dealer)`; BFF route `/api/*` giữ token trong cookie `httpOnly`, không lưu token ở localStorage.
- **Màn hình chính (admin):** Dashboard; Danh mục hệ cửa, 5 loại sản phẩm & profile; Cấu hình rule theo (hệ nhánh × loại sản phẩm × kiểu mở) kèm màn test với hình minh hoạ; Bóc tách/Báo giá (wizard 5 bước: hệ → loại sản phẩm → kiểu mở → kích thước → BOM/giá); Tối ưu cắt; Bảng đơn & kanban sản xuất; Kho; Mua hàng; Báo cáo; Cài đặt.
- **Cổng đại lý:** danh mục đủ 5 loại sản phẩm + giá theo cấp, tạo báo giá, theo dõi đơn, tải PDF.
- **UI/UX:** tiếng Việt, đơn vị mm/m², bàn phím số nhanh cho nhập kích thước, in PDF khổ A4.

---

## 8. Hạ tầng, DevOps & bảo mật

### 8.1. Môi trường & sizing
| Môi trường | Mục đích | Cấu hình đề xuất |
|---|---|---|
| Local | Dev | docker-compose profile `dev`, hoặc dùng PostgreSQL cài sẵn trên máy (`infra/scripts/setup-local-postgres.ps1` + `run-backend-local.ps1`) |
| Staging | UAT, demo | VPS 4 vCPU / 8GB / 100GB |
| Production | Chạy thật | VPS 8 vCPU / 16GB / 200GB SSD (nâng cấp khi > 100 user đồng thời) |

- Docker volume cho PostgreSQL/MinIO; **backup nightly** (`pg_dump` + WAL archiving) đẩy lên object storage, giữ 30 ngày; diễn tập restore hàng tháng.
- Nginx: TLS (Let's Encrypt), rate-limit, giới hạn upload, header bảo mật.

### 8.2. CI/CD
- GitHub Actions: lint → unit test (JUnit, Vitest) → integration test (Testcontainers) → build image → push GHCR.
- Deploy staging tự động khi merge `develop`; production cần approval thủ công, tag phiên bản.
- Rollback: giữ 3 image gần nhất, script rollback trong `infra/`.

### 8.3. Bảo mật
- Mật khẩu Argon2id; JWT access 15 phút + refresh rotation; khoá tài khoản sau N lần sai.
- RLS bắt buộc; test tự động chống rò rỉ dữ liệu chéo tenant (integration test 2 tenant).
- Audit log bất biến cho nghiệp vụ tài chính; mã hoá backup; secrets qua biến môi trường/secret manager, không commit.
- Quét phụ thuộc (Dependabot) và kiểm tra OWASP Top 10 trước go-live.

---

## 9. Kế hoạch triển khai

### 9.1. Tiến độ (8,5 tháng)
```
Tháng 1      : Sprint 0 (2 tuần) + khởi động R1
Tháng 2–3    : R1 — lõi bóc tách & báo giá
Tháng 4      : R1 UAT + go-live đợt 1 (1 chi nhánh) + khởi động R2
Tháng 5      : R2 — tối ưu cắt
Tháng 6–7    : R3 — đơn hàng & sản xuất
Tháng 8–9    : R4 — kho/mua hàng, hoàn thiện cổng đại lý, go-live toàn bộ
```

### 9.2. Đội hình đề xuất
| Vai trò | Số lượng | Ghi chú |
|---|---|---|
| Tech Lead / Fullstack | 1 | Kiến trúc, review, tích hợp |
| Backend Java | 1–2 | Rule engine, optimizer, nghiệp vụ |
| Frontend Next.js | 1 | Admin + dealer portal |
| BA / chuyên gia nghiệp vụ nhôm kính | 1 | **Bắt buộc** — chuẩn hoá công thức, UAT |
| QA | 0.5–1 | Golden-master test, e2e |
| DevOps (kiêm) | 0.3 | Hạ tầng, CI/CD, backup |
| UI/UX (giai đoạn đầu) | 0.3 | Design system, màn hình chính |

### 9.3. Nghiệm thu từng release (DoD)
- Rule mới có golden-master test và được xưởng ký xác nhận.
- API có tài liệu OpenAPI, integration test pass, không lỗi cross-tenant.
- Frontend chạy được trên Chrome/Edge, in PDF đúng khổ, có hướng dẫn sử dụng.
- UAT: ≥ 95% test case nghiệp vụ pass, không còn lỗi blocker/critical.

---

## 10. Kiểm thử & chất lượng
- **Unit:** công thức, tính giá, làm tròn, optimizer.
- **Integration:** Testcontainers (Postgres + Redis), test RLS 2 tenant.
- **E2E:** Playwright cho luồng bóc tách → báo giá → đơn → phiếu cắt.
- **Golden-master:** bộ ca mẫu do xưởng duyệt, chạy trong CI mỗi lần sửa rule.
- **Hiệu năng:** bóc tách < 300ms; tối ưu cắt đơn 50 bộ < 10s (chạy async nếu lớn hơn).

---

## 11. Rủi ro & biện pháp

| Rủi ro | Mức độ | Biện pháp |
|---|---|---|
| Công thức bóc tách sai/không thống nhất giữa các xưởng | **Cao** | BA + xưởng chốt bảng tham số; golden-master test; versioning rule; UAT với 20–30 bộ thật mỗi hệ |
| Phụ kiện vách kính không khung (inox, bản lề sàn) nằm ngoài hệ nhôm | Trung bình | Danh mục phụ kiện inox riêng; kiểm tra tải kính và tư vấn nhà cung cấp |
| Danh mục hệ cửa phình to, thay đổi liên tục | Cao | Metadata-driven + màn hình cấu hình rule; không hard-code |
| Rò rỉ dữ liệu giữa đại lý/chi nhánh | Cao | RLS ở DB + test tự động + audit log |
| Bảng giá thay đổi làm sai báo giá cũ | Trung bình | Snapshot giá khi lập báo giá; phiên bản bảng giá có hiệu lực |
| Optimizer chậm với đơn lớn | Trung bình | Async job + giới hạn thời gian + heuristic trước, CP-SAT sau |
| Scope creep (thêm hệ, thêm báo cáo…) | Trung bình | Chốt phạm vi theo release, thay đổi qua change request |
| Thiếu dữ liệu đầu vào (mã nhôm, giá) | Cao | Sprint 0 thu thập; template Excel chuẩn để nhập hàng loạt |

---

## 12. Việc cần làm ngay (Sprint 0)

1. **Thu thập danh mục:** bảng mã profile nhôm, kính, phụ kiện, bảng giá hiện hành của từng hệ (Excel theo template thống nhất).
2. **Workshop công thức (2–3 buổi với xưởng/kỹ thuật):** chốt tham số a/b/k, góc cắt, cách tính kính/panel, bộ phụ kiện cho từng bộ (hệ nhánh × loại sản phẩm × kiểu mở) — gồm cả vách kính không khung (kính + phụ kiện inox) và vách nhôm không kính (panel/lam); bắt đầu từ 3 hệ chính, đủ 5 loại sản phẩm và 1–2 kiểu mở phổ biến mỗi loại.
3. **Bộ ca mẫu vàng:** 20–30 sản phẩm thật (cửa đi, cửa sổ, vách kính có khung, vách kính không khung, vách nhôm không kính; kèm kích thước + BOM kỳ vọng + giá) làm chuẩn kiểm thử.
4. **Quy trình báo giá & chính sách giá:** cấp đại lý, chiết khấu, VAT, phụ phí, mẫu PDF.
5. **Dựng khung kỹ thuật:** repo monorepo, docker-compose, CI/CD, môi trường staging, schema Flyway phiên bản đầu.
6. **Chốt mô hình tenant:** danh sách chi nhánh, đại lý, vai trò và quyền tương ứng.

> Ghi chú: các con số công thức trong tài liệu này là **minh hoạ**; bảng tham số chính thức do bộ phận kỹ thuật BOSSGroup xác nhận trước khi cấu hình vào hệ thống.
