# Hướng dẫn chạy dự án webapp-boctach (local)

> Đã kiểm chứng chạy thật ngày 15/12/2026: đăng nhập `admin` thành công, dashboard và API variants trả 200.
> File liên quan: báo cáo tổng thể nằm ở `BAO_CAO_KIEM_TRA_DU_AN.md`.

## 1. Kiến trúc khi chạy local

```
Trình duyệt ──► Frontend Next.js (cổng 3000) ──BFF proxy + cookie httpOnly──► Backend Spring Boot (cổng 8090)
                                                                                     │
                                                                        PostgreSQL 18 local (cổng 5432, DB: boctach)
```

| Thành phần | Cổng | Ghi chú |
|---|---|---|
| PostgreSQL (cài local, không dùng Docker) | 5432 | Windows service `postgresql-x64-18`, thư mục `C:\Program Files\PostgreSQL\18\bin` |
| Backend Spring Boot | **8090** | Cố ý tránh cổng 8080 — máy này có Apache httpd (`httpd.exe`) đang chiếm 8080 |
| Frontend Next.js | 3000 | BFF đọc `BACKEND_URL=http://127.0.0.1:8090` từ `frontend/.env.local` |

⚠️ **Máy này không có Docker** (`docker` không có trong PATH) nên không chạy bằng docker-compose được ở local hiện tại. Cách chạy dưới đây dùng PostgreSQL cài sẵn trên Windows.

## 2. Điều kiện tiên quyết

| Cần | Kiểm tra | Máy hiện tại |
|---|---|---|
| Java 21 (JDK) | `java -version` | ✅ 21.0.12.1 |
| Node.js + npm | `node -v && npm -v` | ✅ Node 24.21.0 / npm 11.19.0 |
| PostgreSQL 18 đang chạy (service) | `netstat -ano \| findstr :5432` | ✅ Đang LISTENING |
| Dependencies frontend đã cài | thư mục `frontend/node_modules` | ✅ Đã có (chưa có thì chạy `npm install` trong `frontend/`) |

## 3. Các bước chạy (từ đầu, máy mới)

### Bước 1 — Tạo role + database (chỉ làm 1 lần đầu)

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\scripts\setup-local-postgres.ps1
```

Script sẽ hỏi mật khẩu tài khoản siêu người dùng `postgres` (ẩn khi gõ), rồi tạo role `boctach` + database `boctach` nếu chưa có.

> ⚠️ **Lưu ý quan trọng về mật khẩu DB:** script mặc định đặt mật khẩu role là `boctach`, nhưng giá trị `boctach` đó **không đúng với máy hiện tại**. Ngày 16/12/2026 kiểm tra thấy role `boctach` không còn tồn tại trong cụm PostgreSQL của Windows service (chỉ còn `erp_san_xuat`, `management`) và backend cũ đã dừng — nên role `boctach` + database `boctach` đã được tạo lại với mật khẩu mạnh. Lệnh khởi chạy ở Bước 2 sẽ hỏi mật khẩu này (ký tự không hiện khi gõ).

### Bước 2 — Chạy toàn bộ dự án bằng một lệnh

Chạy từ thư mục gốc `D:\webapp-boctach`:

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\scripts\start-project-local-personal.ps1
powershell -ExecutionPolicy Bypass -File .\infra\scripts\start-project-local.ps1
```

Lệnh tự mở hai cửa sổ PowerShell riêng cho backend và frontend, không hỏi mật khẩu. Đây là launcher cá nhân, lưu mật khẩu PostgreSQL dạng chữ thường trong `infra/scripts/start-project-local-personal.ps1`; không chia sẻ file này hoặc đưa nó lên Git. Nếu terminal đang ở `D:\webapp-boctach\backend`, chạy `cd ..` trước. Không chạy lệnh này khi các server cũ vẫn đang dùng cổng 8090 hoặc 3000.

Backend chạy `gradlew bootRun` trong thư mục `backend/`. **Không cần đặt JWT secret khi chạy local**: profile `dev` dùng secret mặc định có sẵn trong `application.yml` (chỉ dùng cho máy dev). Chỉ production mới bắt buộc đặt `APP_JWT_SECRET` riêng (dài ≥ 32 ký tự) — thiếu là backend dừng khởi động ngay (xem `application-prod.yml`).

- Lần đầu chạy sẽ tự chạy Flyway migration V1→V2 (chỉ khi DB trống), tự tạo tài khoản admin `admin` (mật khẩu từ tham số/script mặc định `Admin@12345`, chỉ áp dụng ở profile `dev`), tự đồng bộ rule YAML vào CSDL.
- Chờ thấy dòng: `Tomcat started on port 8090` và `Started BoctachApplication`.
- Kiểm tra nhanh: mở http://127.0.0.1:8090/actuator/health → `{"status":"UP"}`; Swagger UI ở http://127.0.0.1:8090/swagger-ui.html.

Chạy thay thế bằng tay (Git Bash), đặt biến môi trường rồi bootRun:

```bash
cd backend
DB_PASSWORD='BtDev2026_kKA6qKHddy1N3hOSrw' \
APP_ADMIN_PASSWORD='Admin@12345' SERVER_PORT=8090 ./gradlew bootRun --no-daemon
```


> 🔐 **ĐÃ ĐIỀN SẴN mật khẩu DB thật** (tạo ngày 16/12/2026 — xem ghi chú ở Bước 1). JWT secret không cần đặt ở local như trên. File này vẫn chứa mật khẩu DB dạng chữ thường: **không commit/push, không gửi cho người khác, không chia sẻ màn hình khi mở mục này**. Muốn đổi mật khẩu thì đặt lại trong PostgreSQL (mục 7.1) và sửa dòng `DB_PASSWORD=BtDev2026_kKA6qKHddy1N3hOSrw` ở trên.

### Bước 3 — Xác nhận frontend (cổng 3000)

Launcher ở Bước 2 tự chạy frontend. Trước đó bảo đảm file `frontend/.env.local` có đúng dòng (đang có sẵn trên máy):

```
BACKEND_URL=http://127.0.0.1:8090
```

- Chờ cửa sổ frontend báo `✓ Ready` và `Local: http://localhost:3000`.
- **Lần compile đầu tiên của mỗi trang rất chậm** (đã ghi nhận ~20 giây cho POST login đầu, ~17 giây cho API đầu) — đây là đặc trưng của `next dev`, các lần sau nhanh (<1s).
- Mở trình duyệt: **http://localhost:3000** → tự chuyển tới `/login`.

### Bước 4 — Đăng nhập

| Trường | Giá trị |
|---|---|
| Tên đăng nhập | `admin` |
| Mật khẩu | `Admin@12345` |

Đăng nhập thành công sẽ vào `/dashboard`. Kiểm tra toàn tuyến bằng lệnh (tuỳ chọn):

```bash
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@12345"}' http://127.0.0.1:3000/api/auth/login
curl -b cookies.txt "http://127.0.0.1:3000/api/proxy/catalog/variants?page=0&size=2"
```


Cả hai đều phải trả `200` là chạy đúng.

## 4. Cách tắt dự án

- Frontend: `Ctrl+C` tại terminal đang chạy `npm run dev`.
- Backend: `Ctrl+C` tại terminal đang chạy `bootRun`.
- Tắt bằng PID (PowerShell):

```powershell
# Xem process đang giữ cổng
netstat -ano | findstr ":3000 :8090"
Stop-Process -Id <PID> -Force
```

## 5. Trạng thái đang chạy tại thời điểm viết hướng dẫn (15/12/2026 ~16:05)

| Thành phần | Process | Cổng | Log |
|---|---|---|---|
| PostgreSQL 18 | service hệ thống (PID gốc 6532) | 5432 | — |
| Backend Spring Boot | Java PID **18196** (chạy từ 09:12, qua `run-backend-local.ps1 -ServerPort 8090`) | 8090 | `backend-run.log` (ở thư mục gốc) |
| Frontend Next.js dev | Node PID **15192** (khởi động lại lúc ~16:04) | 3000 | `frontend-dev.log` (ở thư mục gốc) |

**Lý do phải khởi động lại frontend:** tiến trình cũ là `next start` (production) chạy từ 13:43, trong khi thư mục `.next` đã được build lại lúc 14:23–14:27 ở dưới nó — server production giữ bản build cũ trong bộ nhớ nên đăng nhập qua BFF trả **HTTP 500** (đã tái hiện). Backend lúc đó vẫn login trực tiếp bình thường (200 ở cổng 8090), nên chỉ khởi động lại frontend ở chế độ `dev` là toàn bộ hệ thống hoạt động lại (login/dashboard/variants đều 200).

**Backend không bị khởi động lại** trong đợt này vì mật khẩu DB hiện tại của role `boctach` không còn là `boctach` mặc định (xem cảnh báo ở Bước 1) — tắt backend đi sẽ không khởi động lại được nếu không biết/đặt lại mật khẩu đó. Khi nào cần restart backend thật, hãy làm theo mục 7.1 trước.

> Quy tắc tránh lỗi trên: **nếu có chạy `npm run build` thì phải tắt `next start` cũ và khởi động lại**, không build đè lên thư mục `.next` của server đang chạy.

## 6. Chạy bản production ở local (nếu cần)

Frontend:

```powershell
cd frontend
npm run build   # xong phải khởi động lại server
npm start       # cổng 3000, vẫn đọc BACKEND_URL từ .env.local
```

Backend:

```bash
cd backend && ./gradlew bootJar --no-daemon
java -jar build/libs/boctach-0.1.0.jar   # kèm các biến môi trường như mục Bước 2
```

## 7. Xử lý sự cố thường gặp

### 7.1 Backend báo lỗi kết nối PostgreSQL / `password authentication failed`

Nguyên nhân: mật khẩu role `boctach` đã đổi khác mặc định. Đặt lại bằng tài khoản siêu người dùng (script sẽ hỏi mật khẩu `postgres`):

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\scripts\reset-app-db-password.ps1 -AppPassword 'BtDev2026_kKA6qKHddy1N3hOSrw'
```

Script kiểm tra kết nối thử ngay sau khi đặt. Sau đó chạy backend cho khớp mật khẩu (local không cần JWT secret — xem Bước 2):

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\scripts\run-backend-local.ps1 -ServerPort 8090 -DbPassword 'BtDev2026_kKA6qKHddy1N3hOSrw'
```

### 7.2 Đăng nhập ở giao diện báo lỗi 500 / "Không kết nối được máy chủ nghiệp vụ"

1. Kiểm tra backend còn sống: `curl http://127.0.0.1:8090/actuator/health` → phải là `{"status":"UP"}`.
2. Kiểm tra `frontend/.env.local` có `BACKEND_URL=http://127.0.0.1:8090` và khởi động lại frontend sau khi sửa (Next chỉ đọc env lúc khởi động).
3. Nếu frontend đang chạy bằng `next start` mà vừa có ai chạy `npm run build` → khởi động lại frontend (lỗi mục 5).

### 7.3 Cổng 3000 / 8090 đã bị chiếm

```powershell
netstat -ano | findstr ":3000 :8090 :8080"
```

Cổng 8080 trên máy này do Apache (`httpd.exe`) chiếm — **đừng** đặt backend vào 8080. Nếu 8090 bận, đổi cổng backend bằng `-ServerPort` ở Bước 2 và sửa `BACKEND_URL` trong `frontend/.env.local` tương ứng, rồi khởi động lại cả hai.

### 7.4 Trang trắng / compile rất lâu ở lần đầu

Bình thường ở `next dev`. Đợi 10–30 giây cho lần tải đầu mỗi trang; xem log trực tiếp ở terminal frontend (`✓ Compiled ...`) để biết tiến độ. Nếu đứng quá lâu, kiểm tra backend còn sống (7.2) vì trang sẽ chờ API.

### 7.5 Đã đổi code backend mà không thấy thay đổi

`bootRun` mặc định không tự nạp lại code. Tắt backend (`Ctrl+C`) và chạy lại, hoặc dùng thêm tuỳ chọn devtools (dự án chưa cấu hình sẵn).

## 8. Tóm tắt lệnh chạy nhanh hằng ngày

```powershell
# Terminal 1 — backend (chỉ khi chưa chạy)
powershell -ExecutionPolicy Bypass -File .\infra\scripts\run-backend-local.ps1 -ServerPort 8090

# Terminal 2 — frontend (chỉ khi chưa chạy)
cd frontend; npm run dev

# Trình duyệt: http://localhost:3000  →  admin / Admin@12345
```
