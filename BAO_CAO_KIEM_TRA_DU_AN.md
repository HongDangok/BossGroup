# Báo cáo kiểm tra dự án webapp-boctach

| Hạng mục | Nội dung |
|---|---|
| Dự án | Hệ thống bóc tách vật tư – báo giá – quản lý sản xuất cửa nhôm/kính BOSSGroup |
| Ngày kiểm tra | 15/12/2026 |
| Phạm vi | Toàn bộ repo tại `D:/webapp-boctach`: backend, frontend, CSDL, rule engine, hạ tầng/CI-CD, tài liệu |
| Phương pháp | Đọc cấu trúc/code/config, chạy build kiểm tra: `./gradlew test` (backend), `tsc --noEmit` + `eslint` (frontend), đối chiếu với `docs/KE_HOACH_TONG_THE_V2.0.md` |
| Môi trường kiểm tra | Java 21.0.12.1, Node v24.21.0 / npm 11.19.0 |

---

## 1. Kết luận tổng thể

**Dự án đã có một lõi MVP chạy được ở local (đúng tinh thần lát cắt dọc R1a trong kế hoạch): đăng nhập JWT, danh mục, rule engine bóc tách theo YAML, tính giá + xuất PDF báo giá, RLS đa tenant ở tầng CSDL.**

Tuy nhiên **chưa sẵn sàng đưa lên production**: đường deploy prod còn thiếu frontend và chưa có bước build/deploy thật, cấu hình còn giá trị mặc định dạng dev, dữ liệu giá thật chưa có, và độ phủ rule/test còn mỏng so với kế hoạch v2.0.

| Khía cạnh | Đánh giá |
|---|---|
| Lõi nghiệp vụ R1 (bóc tách + báo giá) | 🟢 Có thật, chạy được, có test cho engine |
| Kiến trúc & chất lượng code | 🟢 Rõ ràng, module hoá tốt, không có TODO/FIXME dở dang |
| Độ phủ rule (thương hiệu/loại cửa) | 🔴 Mới phủ một phần Xingfa X55/X93; BWD/TJ/Vát cạnh gần như chưa có rule |
| Kiểm thử tự động | 🟡 Backend mới có 8 test unit/golden-master; chưa có integration/E2E/frontend test |
| Hạ tầng & CI/CD production | 🔴 Chưa hoàn thiện (xem mục 5 — các lỗi P0) |
| Bảo mật cho production | 🟡 Thiết kế tốt (Argon2, JWT, RLS, RBAC) nhưng còn secret mặc định + Swagger lộ ở prod |
| Tài liệu | 🟡 Kế hoạch chi tiết, nhưng còn tài liệu cũ/trùng và một số file mẫu rỗng |

---

## 2. Quy mô dự án

| Hạng mục | Số lượng |
|---|---|
| Backend (Java, `backend/src/main`) | 110 file, ~5.210 dòng |
| Backend test | 2 file, 8 test (`ExpressionEvaluatorTest`: 6, `RuleGoldenMasterTest`: 2) |
| Frontend (TypeScript/TSX, `frontend/src`) | 119 file, ~9.900 dòng |
| REST endpoint backend | 27 endpoint (6 controller) |
| Bảng CSDL (Flyway V1) | 27 bảng; Flyway V2 seed dữ liệu nền |
| Rule YAML trong `resources/rules` | 12 file (trong đó 6 rule bóc tách thật, còn lại là `_brand.yaml`/`system.yaml`) |
| File trong `docs/anh-va-file -mau-boc-tach` | Bản vẽ DWG/DXF/PDF/Bảng bóc tách mẫu, ảnh chụp — dữ liệu mẫu của xưởng |

---

## 3. Kiến trúc & công nghệ thực tế (đối chiếu kế hoạch v2.0)

| Thành phần | Kế hoạch v2.0 | Thực tế trong code | Nhận xét |
|---|---|---|---|
| Backend | Java 21 + Spring Boot 4.1.x | Java 21 + Spring Boot **3.5.16** (`backend/build.gradle.kts`) | ⚠️ Lệch phiên bản — kế hoạch ghi Boot 3.5 "hết hỗ trợ OSS 30/06/2026" |
| Frontend | Node 24 LTS + Next.js 16 | Next.js **15.5** + React 19 (`frontend/package.json`) | ⚠️ Lệch phiên bản so với kế hoạch |
| CSDL | PostgreSQL 18 (ghim 1 major) | Docker dev dùng `postgres:16-alpine`; máy local chạy PostgreSQL **18.6** (có cảnh báo Flyway "mới hơn bản được hỗ trợ 17") | 🔴 Môi trường dev/prod/local không thống nhất |
| Hạ tầng thừa | "Bỏ MinIO, bỏ Redis lúc đầu" | `docker-compose.dev/prod.yml` vẫn có **Redis + MinIO** nhưng **code không dùng** (không có dependency/đoạn code nào) | ⚠️ Dư thừa, tăng bề mặt tấn công (MinIO mặc định `minioadmin/minioadmin` ở dev) |
| PDF | OpenPDF | OpenPDF 2.0.3 + font NotoSans đóng gói trong `resources/fonts` | ✅ Đúng hướng |
| Rule engine | YAML + template/kế thừa + golden-master | Đã có `RuleRegistry` nạp YAML, `ExpressionEvaluator`, golden-master test | ✅ Đúng hướng, coverage xem mục 4.4 |

**Hàm ý:** code hiện tại đi theo kiến trúc v2.0 nhưng version thực tế giống giai đoạn trước đó. Cần quyết định rõ: nâng cấp theo v2.0 (Boot 4.1/Next 16/PG18) hay sửa kế hoạch cho khớp thực tế — không nên để hai nguồn mâu thuẫn.

---

## 4. Hiện trạng theo module

### 4.1 Backend — đã có thật

- **`iam`** — Đăng nhập/refresh/logout (`/api/v1/auth`), quản lý user + roles (`/api/v1/users`), JWT stateless, mật khẩu **Argon2**, refresh token lưu hash, audit log, tự tạo admin bootstrap (chỉ tự tạo với mật khẩu mặc định `Admin@12345` khi profile `dev` — prod thiếu env thì bỏ qua, có log cảnh báo).
- **`catalog`** — Chỉ đọc: brands, systems, variants, openings, profiles, glass-types, panel-types, accessories (`/api/v1/catalog/*`, 9 endpoint). ⚠️ Thư mục `catalog/service` **trống** — logic nằm trực tiếp ở controller/repository (23 JPA repository).
- **`takeoff`** — Trái tim hệ thống: `TakeoffEngine` + `ExpressionEvaluator` (parser biểu thức an toàn tự viết), nạp rule YAML qua `RuleRegistry`, preview BOM không lưu, tạo/phân trang/xem chi tiết bóc tách (`/api/v1/takeoffs`), xem + test thử + sync rule (`/api/v1/rules`).
- **`quotation`** — Tạo báo giá từ BOM đã bóc tách, chấm giá theo bảng giá (`PricingService`), **xuất PDF** (`QuotationPdfService`), phân trang/chi tiết (`/api/v1/quotations`).
- **`common`** — `TenantContext` + `TenantRlsAspect` (set `app.tenant_id` trong transaction), đánh số chứng từ, xử lý lỗi trả `ProblemDetail` thống nhất, cấu hình CORS/JPA audit.
- **Phân quyền theo từng endpoint** rõ ràng bằng `@PreAuthorize` (ví dụ `catalog.read`, `rule.sync`, `quotation.create`, `admin.user`) — khớp ma trận role/permission seed trong Flyway V2.

### 4.2 Cơ sở dữ liệu

- Flyway **V1 `__init.sql`**: 27 bảng — IAM (tenants, users, roles, permissions, refresh_tokens, audit_logs, dealer_levels), catalog (brands → door_systems → system_variants → profiles/glass/panel/accessories), rule (`system_opening_rules`), pricing (`price_lists`, `price_list_items`), `takeoffs`/`takeoff_items`, `quotations`/`quotation_items`, `document_counters`. Trạng thái chạy thật đã được xác nhận trong `backend-run.log`: migration V1→V2 thành công trên PostgreSQL 18.6, Hibernate `ddl-auto: validate` khớp schema.
- **RLS bật cho 7 bảng nghiệp vụ theo tenant** (`price_lists`, `price_list_items`, `takeoffs`, `takeoff_items`, `quotations`, `quotation_items`, `audit_logs`) với policy fail-closed theo `app.tenant_id` — thiết kế đúng yêu cầu chống rò rỉ chéo tenant.
- Flyway **V2 `__seed_base.sql`**: tenant HQ, 8 role, 15 permission, 5 loại sản phẩm, dealer levels, danh mục kính/panel/phụ kiện mẫu, bảng giá `BANG_GIA_2026`.
  - ⚠️ **Giá seed đều = 0** (ghi rõ trong comment: "chờ nhập bảng giá thật"). Nghĩa là báo giá tạo ra hiện tại sẽ ra số 0 — **chưa thể dùng nghiệp vụ thật** cho tới khi nhập bảng giá.
  - ⚠️ Chưa thấy bảng/thực thể theo kế hoạch v2.0: khách hàng/công trình, `tax_rates` theo hiệu lực (VAT 8%→10% từ 01/01/2027), `rule_versions` kèm commit hash/phê duyệt. `sys_opening_rules` mới có bảng rule hiện hành.

### 4.3 Frontend — đã có thật / còn stub

Kiến trúc BFF đúng như kế hoạch: Next.js route handler `/api/proxy/[...path]` gắn JWT từ cookie httpOnly, tự refresh khi 401, middleware chặn trang khi chưa đăng nhập. UI dùng Radix + Tailwind + TanStack Query + react-hook-form/zod, vẽ bản vẽ thử bằng Konva (`takeoff-drawing`).

| Nhóm màn hình | Trạng thái |
|---|---|
| Login, Dashboard, Takeoff (wizard 5 bước + bảng nhập + chi tiết BOM + xem bản vẽ), Quotations (danh sách/chi tiết/dialog/PDF), Catalog (systems/variants/glass/panels/accessories), Rules (danh sách/chi tiết + test thử + sync), Accounts/Settings | 🟢 Có giao diện thật gọi API |
| Cổng đại lý (`/dealer/*`): trang chủ, catalog, takeoff mới, quotations, settings | 🟢 Có giao diện (dùng lại feature của admin) |
| `cutting` (tối ưu cắt nhôm) | 🔴 Chỉ là trang "Coming Soon" (R2) |
| `orders`, `production` | 🔴 Coming Soon (R3) |
| `inventory`, `purchasing` | 🔴 Coming Soon (R4) |
| `reports` | 🔴 Coming Soon (R4) |

Tương ứng ở backend: các package `cutting/`, `inventory/`, `order/`, `report/` **tồn tại nhưng trống hoàn toàn** (không có domain/service/controller). Điều này khớp phân kỳ R2–R4 trong kế hoạch — không phải lỗi, nhưng cần hiểu đúng phạm vi hiện tại là **R1**.

Thư mục trống khác: `features/{cutting,inventory,order,report}`, `components/{charts,forms,tables}`, `app/(admin)/catalog/profiles`, `frontend/frontend/...` (một bản sao lẻ `drawing.json` lạc trong `frontend/frontend/src/features/takeoff-drawing/sample/` — nên xoá để tránh nhầm lẫn).

### 4.4 Rule engine & dữ liệu rule

- Đã chạy thật (log backend): *"Đã nạp 6 rule (2 rule đủ BOM), 2 hệ nhánh, 4 dòng sản phẩm"* và lần sync đầu tạo 43 bản ghi `system_opening_rules`.
- Rule thật hiện có: Xingfa X55 (cửa đi mở quay 1/2 cánh, mở trượt 2 cánh, xếp trượt; cửa sổ mở quay 2 cánh), Xingfa X93 (cửa đi mở trượt 2 cánh).
- 🔴 **Chưa có rule** cho: BWD (68/75/118 — thư mục trống), TJ (55A/55B — trống), vát cạnh (trống), Xingfa X65/X95 (trống), các loại vách kính có/không khung và vách nhôm không kính của X55 (thư mục trống). Các thương hiệu này mới có file `_brand.yaml` rỗng nội dung nghiệp vụ.
- Golden-master: 5 file case mẫu (`src/test/resources/rule-cases/...`) cho X55/X93/BWD75 — trong đó case BWD75 **chưa có rule thật tương ứng** trong `resources/rules` (chỉ có thư mục trống `bwd/bwd75`). Kế hoạch yêu cầu ≥30 ca mẫu vàng ở Sprint 0 → đang thiếu xa.
- Chưa thấy cơ chế `status: APPROVED`/ký duyệt của xưởng và snapshot `ruleVersion` trong báo giá như kế hoạch (mục 4.4/5.3 bản v2.0) — cần kiểm tra lại trong `Quotation`/`Takeoff` snapshot nếu muốn truy vết công thức theo thời gian.

---

## 5. Vấn đề phát hiện (theo mức độ)

### 🔴 P0 — Chặn đưa lên production

1. **Chưa có git repository.** Thư mục dự án không có `.git` (`git status` → "not a git repository"), trong khi đã có sẵn `.github/workflows/*` và `.gitignore`. CI/CD trên GitHub sẽ không chạy được cho tới khi repo được khởi tạo/push; rủi ro mất code và không truy vết thay đổi.
2. **Docker production thiếu frontend.** `infra/docker/docker-compose.prod.yml` chỉ có postgres/redis/minio/backend/nginx — **không có service frontend**, và nginx (`conf.d/default.conf`) chỉ proxy `/api/`, `/actuator/health`, swagger tới backend, **không có route nào cho giao diện Next.js** và không có TLS (chỉ `listen 80`). Triển khai prod theo compose hiện tại sẽ không có gì để người dùng truy cập.
3. **Dockerfile không tự build được:**
   - Backend (`backend/Dockerfile`) chỉ `COPY build/libs/*.jar` — cần build jar tay trước; máy mới/clone sạch sẽ lỗi (thư mục `build/libs` hiện không tồn tại). Chưa có multi-stage build.
   - Frontend (`frontend/Dockerfile`) có `npm run build` nhưng **không có `CMD`/`EXPOSE`** và không dùng `output: "standalone"` — container build xong không tự chạy được gì.
4. **Workflow deploy là stub rỗng.** `.github/workflows/cd-staging.yml` và `cd-prod.yml` mỗi file 4 dòng, chỉ có `on: workflow_dispatch`, không có job nào. Tương tự `infra/scripts/backup.sh`, `deploy.sh`, `restore.sh` là stub 2 dòng (`set -eu` rồi hết) — chưa có backup/restore/deploy thật, trái với yêu cầu diễn tập restore/RPO-RTO trong kế hoạch.
5. **Còn secret/mật khẩu mặc định nguy hiểm nếu quên đặt env:**
   - `application.yml`: `jwt-secret` mặc định `dev-only-secret-change-me-0123456789abcdef`, DB password mặc định `boctach`. Compose prod có bắt buộc `APP_JWT_SECRET`/`DB_PASSWORD` (tốt), nhưng nếu chạy jar trực tiếp với profile `prod` mà quên env, app vẫn âm thầm dùng secret dev.
   - React admin dev mặc định `Admin@12345` (chỉ áp dụng ở profile dev — đã có chặn, nhưng script `infra/scripts/run-backend-local.ps1` cũng đặt sẵn mật khẩu này).
   - **Swagger/OpenAPI mở ở cả production**: `SecurityConfig` cho phép `/v3/api-docs/**`, `/swagger-ui/**` không cần đăng nhập, nginx cũng proxy ra ngoài, và `application-prod.yml` không tắt `springdoc` (log backend đã cảnh báo). Nên tắt ở prod hoặc chỉ mở nội bộ.
6. **Bảng giá thật chưa có** (mọi giá seed = 0, xem mục 4.2) — báo giá đúng luồng kỹ thuật nhưng vô giá trị nghiệp vụ.

### 🟡 P1 — Nên xử lý trong đợt tới

7. **Lệch phiên bản so với kế hoạch v2.0** (Boot 3.5.16 thay vì 4.1, Next 15.5 thay vì 16, PostgreSQL 16 trong Docker thay vì 18). Cần một quyết định nâng cấp/chốt lại kế hoạch để CI, môi trường và tài liệu khớp nhau.
8. **Thiếu kiểm thử tích hợp:** Chưa có Testcontainers/PostgreSQL test, test RLS 2 tenant (chống rò rỉ chéo), test API/controller, test frontend và E2E — trong khi kế hoạch (mục 10) coi chúng là bắt buộc nghiệm thu. Hiện chỉ có test đơn vị cho biểu thức + 2 golden-master chạy trên dữ liệu rule thật.
9. **Phủ rule còn rất hẹp:** mới Xingfa X55/X93 một vài kiểu mở (mục 4.4). BWD75 đã có golden case nhưng chưa có rule chạy thật.
10. **Redis/MinIO trong compose nhưng không dùng** — nên bỏ khỏi compose dev/prod cho đến khi có nhu cầu (đúng tinh thần v2.0), hoặc ghi rõ lý do giữ.
11. **Tài liệu trùng/mâu thuẫn:**
    - Còn cả `docs/KE_HOACH_TONG_THE.md` (v1) lẫn `KE_HOACH_TONG_THE_V2.0.md` (41KB), trong khi `README.md` vẫn trỏ tới bản cũ.
    - `docs/api/openapi.json` là file rỗng (`paths: {}`, version `0.0.0`) — trong khi backend có sẵn SpringDoc tự sinh `/v3/api-docs`; nên bỏ file tĩnh này hoặc sinh tự động.
    - `docs/van-hanh/README.md` mới 2 dòng mô tả.
12. **Cấu hình cổng môi trường dễ nhầm:** `frontend/.env.example` để `BACKEND_URL=http://localhost:8080`, nhưng `.env.local` thực tế dùng `http://127.0.0.1:8090` (backend chạy cổng 8090 ở local). Người mới clone sẽ đăng nhập lỗi nếu không sửa.
13. **Script `lint` frontend dùng `next lint`** (`package.json`) — đã deprecated ở Next 15 và bị loại ở Next 16; eslint vẫn dùng cấu hình `.eslintrc.json` cũ. Nên chuyển sang `eslint` trực tiếp khi nâng cấp.
14. **Rác build trong cây thư mục:** `backend/bin/` (2MB output của IDE), `backend/build/`, `frontend/.next/` (~266MB), `backend-run.log`, `dev.log`, `frontend/tsconfig.tsbuildinfo` nằm ngay trong dự án. `.gitignore` chưa chặn `bin/` và `*.tsbuildinfo` — nếu `git init` ngay bây giờ sẽ có nguy cơ commit rác (đặc biệt `frontend/.env.local` dù đã có trong ignore).
15. **Prometheus/actuator:** `management.endpoints` mở `health,info,prometheus`; health đã giới hạn `show-details: when_authorized` (tốt) nhưng `/actuator/prometheus` chỉ được bảo vệ bởi rule "authenticated" chung — cân nhắc tách quyền riêng hoặc không expose qua nginx ở prod.

### 🟢 P2 — Điểm tốt nên giữ / cải thiện nhỏ

16. **Không tìm thấy TODO/FIXME** trong code backend/frontend — code gọn, không có "nợ chú thích" tích tụ.
17. Thiết kế bảo mật nền tốt: Argon2, JWT access ngắn hạn (15 phút) + refresh token hash + rotation, cookie httpOnly qua BFF, CSRF tắt đúng ngữ cảnh stateless API, lỗi trả `ProblemDetail` không lộ stacktrace.
18. RLS fail-closed ở 7 bảng + Hibernate `validate` + optimistic lock/audit theo quy ước schema — đúng thiết kế phòng thủ theo chiều sâu.
19. `rule-sync.sh` chạy được (curl gọi API sync kèm dry-run) — sẵn sàng nối vào pipeline khi có CD thật.
20. Kiểm tra tĩnh sạch: `tsc --noEmit` và `eslint` trên frontend đều pass không lỗi (xem mục 6).

---

## 6. Kết quả chạy kiểm tra thực tế

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Backend unit + golden-master | `cd backend && ./gradlew test --no-daemon` | ✅ **BUILD SUCCESSFUL** (~53s); 8/8 test pass (`ExpressionEvaluatorTest` 6, `RuleGoldenMasterTest` 2), 0 failure/error |
| Frontend typecheck | `cd frontend && npx tsc --noEmit` | ✅ Pass (exit 0, không lỗi output) |
| Frontend lint | `cd frontend && npx eslint src --ext .ts,.tsx` | ✅ Pass (exit 0) |
| Frontend production build | — | ⚠️ Không chạy lại trong đợt này; thư mục `.next` cũ tồn tại kèm `BUILD_ID` cho thấy đã từng build thành công trước đó |
| Backend khởi động + Flyway | (đối chiếu `backend-run.log` 15/12) | ✅ Đã từng chạy thật: Spring Boot 3.5.16, Tomcat cổng 8090, Flyway V1→V2 thành công trên PostgreSQL 18.6, nạp 6 rule, tạo admin/seed rule thành công. Có 1 WARN: Flyway khuyến nghị không dùng PostgreSQL 18.6 (hỗ trợ tới 17) |
| Frontend dev + đăng nhập qua BFF | (đối chiếu `dev.log`) | ✅ Đã từng chạy thật: Next dev sẵn sàng, `POST /api/auth/login 200`, các trang dashboard/takeoff-drawing và API proxy trả 200 |

Lưu ý: kiểm tra này mang tính tĩnh/unit-level. Chưa kiểm chứng end-to-end trên cơ sở dữ liệu trống hoàn toàn (clone sạch → docker compose → đăng nhập → bóc tách → báo giá PDF) vì hạ tầng prod còn thiếu (mục 5).

---

## 7. Đánh giá mức độ hoàn thành so với kế hoạch phân kỳ

| Giai đoạn kế hoạch | Trạng thái thực tế |
|---|---|
| Sprint 0 (khung repo/CI/staging, Flyway đầu) | 🟡 Có khung code + Flyway + CI backend; chưa có git repo, staging và CD thật |
| R1a — Lát cắt dọc X55 (rule engine, takeoff, báo giá PDF, auth + RLS + audit) | 🟢 Về cơ bản đạt: chạy được end-to-end ở local, thiếu shadow mode/UAT với xưởng và bảng giá thật |
| R1b — Mở rộng lõi (3 hệ × 5 loại, bảng giá phiên bản, báo giá → đơn tối thiểu, khách hàng/công trình) | 🔴 Chưa bắt đầu đáng kể: rule mới X55/X93 một phần, chưa có thực thể khách hàng/công trình/đơn hàng, chưa có duyệt chiết khấu |
| R2 — Cắt nhôm ∥ Cổng đại lý MVP | 🟡 Cổng đại lý đã có giao diện; tối ưu cắt nhôm mới trang "Coming Soon", backend trống |
| R3 — Đơn hàng & sản xuất | 🔴 Mới placeholder giao diện, backend trống |
| R4 — Kho, mua hàng, báo cáo | 🔴 Mới placeholder giao diện, backend trống |

---

## 8. Đề xuất ưu tiên xử lý

**Ngay (P0, trước khi demo/go-live nội bộ):**

1. `git init` + push lên GitHub, bổ sung `.gitignore` cho `bin/`, `*.tsbuildinfo`, `.env.local`, `*.log`; loại các thư mục rác (`backend/bin`, `frontend/frontend`) khỏi cây dự án.
2. Thêm service `frontend` vào `docker-compose.prod.yml`, thêm `location /` trong nginx trỏ tới frontend, cấu hình TLS; viết Dockerfile multi-stage cho backend (tự build jar trong image) và thêm `CMD`/đảm bảo frontend chạy bằng `next start` (hoặc `standalone`).
3. Bỏ giá trị mặc định cho `APP_JWT_SECRET` và mật khẩu DB ở `application.yml` theo hướng fail-fast ở profile prod; tắt SpringDoc/Swagger ở prod; đổi mật khẩu admin bootstrap và xoá mặc định trong script local.
4. Viết job thật cho `cd-staging.yml`/`cd-prod.yml` và các script `deploy.sh`/`backup.sh`/`restore.sh` (hoặc xoá stub, ghi rõ chưa làm).

**Đợt tới (P1):**

5. Nhập **bảng giá thật** thay cho giá = 0; bổ sung thực thể `tax_rates` theo hiệu lực và trường snapshot phiên bản rule/giá trên báo giá.
6. Chốt **một** phiên bản stack (nâng Boot 4.1/Next 16/PostgreSQL 18 như v2.0 hoặc sửa kế hoạch) và ghim PostgreSQL trong Docker khớp với môi trường test.
7. Bổ sung test tích hợp: Testcontainers + test RLS hai tenant + test API cho luồng login → takeoff → quotation; ít nhất 1 smoke test frontend; mở rộng golden-master lên ≥30 ca khi có tham số xưởng ký.
8. Hoàn thiện rule cho BWD75 (đã có case mẫu) và các hệ/loại cửa còn trống theo thứ tự ưu tiên của xưởng; xoá thư mục rule trống hoặc đánh dấu rõ "chưa triển khai".
9. Dọn tài liệu: để lại một bản kế hoạch chuẩn (v2.0), cập nhật `README.md`, xoá/xuất tự động `docs/api/openapi.json`, viết tiếp `docs/van-hanh/README.md`.
10. Bỏ Redis/MinIO khỏi compose (hoặc ghi minh bạch lý do giữ) cho tới khi code dùng thật; chuyển script lint sang `eslint` trực tiếp.

---

## 9. Phụ lục — Lệnh & cấu trúc đã đối chiếu

- Backend: `backend/build.gradle.kts`, 6 controller (`CatalogController`, `AuthController`, `UserAccountController`, `TakeoffController`, `RuleController`, `QuotationController`), 23 repository, Flyway `V1__init.sql` (27 bảng, RLS 7 bảng) + `V2__seed_base.sql`.
- Frontend: route groups `(admin)`, `(dealer)`, `(auth)`, BFF `/api/proxy/[...path]`, `/api/auth/{login,logout,refresh,me}`; tính năng theo `src/features/{auth,catalog,takeoff,takeoff-drawing,quotation,rules}`.
- Hạ tầng: `infra/docker/docker-compose{,.dev,.prod}.yml`, `infra/docker/nginx/`, `infra/scripts/*.sh|ps1`, `.github/workflows/{ci,cd-staging,cd-prod}.yml`.
- Tài liệu: `docs/KE_HOACH_TONG_THE_V2.0.md` (chuẩn đối chiếu), `docs/KE_HOACH_TONG_THE.md` (bản cũ, còn tồn tại), `docs/nghiep-vu/*.md`, `docs/api/openapi.json` (rỗng), `docs/van-hanh/README.md` (sơ khai).

*Báo cáo được lập từ việc đọc trực tiếp mã nguồn, cấu hình và chạy thử kiểm tra tự động trong môi trường local tại thời điểm nêu trên; các nhận xét về "đã từng chạy" dựa trên `backend-run.log`/`dev.log` và thư mục build sẵn có trong dự án.*
