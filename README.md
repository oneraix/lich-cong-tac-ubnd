# Web Trình chiếu Lịch Công tác Thường trực UBND Xã

Ứng dụng web gọn nhẹ phục vụ trình chiếu lịch công tác hằng ngày tại trụ sở UBND xã, gồm 2 màn hình:
- **Trang Trình chiếu (`/`)**: Hiển thị bảng lịch công tác 4 cột (`NGƯỜI DỰ`, `NỘI DUNG`, `THỜI GIAN`, `NƠI THAM DỰ`) tối ưu cho màn hình TV / Kiosk, tự động cập nhật realtime qua SSE khi Admin chỉnh sửa.
- **Trang Quản trị (`/admin`)**: Dành cho cán bộ Văn phòng đăng nhập để nhập/sửa/xóa lịch theo ngày, sắp xếp thứ tự, sao chép lịch từ ngày khác, import Excel theo mẫu, xem trước màn hình TV 16:9 và cấu hình hiển thị.

## Công nghệ sử dụng
- **Backend**: NestJS + TypeScript + Prisma ORM (PostgreSQL / Supabase) + Server-Sent Events (`@Sse()`)
- **Frontend**: React + TypeScript + Vite + Tailwind CSS v4

## Cài đặt và Chạy thử (Development)

Cấu hình `backend/.env` theo mẫu [backend/.env.example](backend/.env.example) (điền `DATABASE_URL` và `DIRECT_URL` của Supabase PostgreSQL):

```bash
npm run install:all
npm run prisma:generate
npm run prisma:push
npm run dev
```
- Màn hình trình chiếu TV: `http://localhost:5173/`
- Trang quản trị Admin: `http://localhost:5173/admin`

## Chạy Production trên 1 Cổng duy nhất

```bash
npm run build
npm start
```
Sau khi chạy `npm start`, toàn bộ hệ thống (API + Giao diện TV + Giao diện Admin) phục vụ trên 1 cổng duy nhất (`PORT` trong `backend/.env`, mặc định `3000`).

## Deploy tự động CI/CD (GitHub → Supabase + Railway)

Repo đã cấu hình sẵn [Dockerfile](Dockerfile), [railway.json](railway.json) và GitHub Actions trong `.github/workflows/`:
- **[ci-cd.yml](.github/workflows/ci-cd.yml)**: Khi push lên `main`, tự động build kiểm tra Frontend & Backend, đồng bộ schema Prisma lên Supabase (`prisma db push`), rồi deploy lên Railway.
- **[keep-alive.yml](.github/workflows/keep-alive.yml)**: Ping định kỳ `/api/public/today` 2 lần/tuần để tránh Supabase Free bị tạm dừng sau 7 ngày không truy vấn.

### Biến & Secret cần cấu hình
1. **Trên Supabase (Region Singapore):** Lấy chuỗi **Transaction Pooler (port 6543, `?pgbouncer=true`)** làm `DATABASE_URL` và **Session Pooler (port 5432)** làm `DIRECT_URL`.
2. **Trên Railway (Service Variables):**
   - `DATABASE_URL`, `DIRECT_URL`
   - `JWT_SECRET` (chuỗi bí mật ngẫu nhiên mạnh)
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD` (đổi ngay sau lần đăng nhập đầu)
   - `ALLOWED_ORIGIN` (ví dụ `https://ten-mien-cua-ban.vn`)
   - `TZ=Asia/Ho_Chi_Minh`
   - Gắn tên miền tại **Settings → Networking → Custom Domain** và trỏ bản ghi `CNAME`.
3. **Trên GitHub (`Settings → Secrets and variables → Actions`):**
   - **Secrets:** `DATABASE_URL`, `DIRECT_URL`, `RAILWAY_TOKEN` (tạo Project Token trong Railway Project Settings → Tokens).
   - **Variables (tùy chọn):** `RAILWAY_SERVICE` (tên service nếu project Railway có nhiều service), `APP_URL` (URL tên miền thật để workflow `keep-alive.yml` ping giữ Supabase hoạt động).

## Tài khoản Quản trị Mặc định
- **Tên đăng nhập**: `admin`
- **Mật khẩu mặc định**: `Admin@123` (cấu hình trong `backend/.env` hoặc biến môi trường Railway và nên đổi ngay sau lần đăng nhập đầu tiên trong tab **Cài đặt hiển thị & Tài khoản**).
