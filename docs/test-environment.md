# ToolNova – Môi trường kiểm thử PostgreSQL & SMTP tạm thời (Phase 2.4.2)

Tài liệu này hướng dẫn chạy môi trường kiểm thử cục bộ hoàn toàn tách biệt với production. Khi triển khai lên VPS, chỉ cần thay `DATABASE_URL` và các biến `SMTP_*` bằng thông tin production (không cần sửa source code).

## 1. Chạy bằng Docker Compose (khuyến nghị trên máy local / VPS test)
1. Sao chép mẫu biến môi trường test:
   ```bash
   cp .env.test.example .env.test
   ```
2. Thay toàn bộ giá trị `REPLACE_WITH_RANDOM_*` bằng chuỗi ngẫu nhiên (`openssl rand -hex 16` hoặc `32`). Không commit `.env.test`.
3. Khởi động PostgreSQL 16 (`127.0.0.1:55432`) và Mailpit (`127.0.0.1:1025` SMTP, `http://127.0.0.1:8025` Web UI):
   ```bash
   npm run test:env:up
   ```
4. Nạp biến từ `.env.test`, chạy migration `001`–`005`, seed và kiểm tra kết nối:
   ```bash
   set -a && source .env.test && set +a
   npm run db:migrate
   npm run db:seed
   npm run db:verify
   npm run smtp:verify
   ```
5. Quản lý vòng đời an toàn:
   - Xem trạng thái: `npm run test:env:status`
   - Khởi động lại: `npm run test:env:restart`
   - Dừng (giữ dữ liệu test): `npm run test:env:down`
   - Xóa sạch **riêng volume test**: `bash scripts/test-env.sh reset --confirm-reset`

## 2. Cơ sở dữ liệu & phân quyền trong môi trường test
- `toolnova_test`: database chính cho ứng dụng test.
- `toolnova_integration_test`: database riêng cho kiểm thử tự động (`TEST_DATABASE_URL`).
- `toolnova_restore_test`: database riêng chỉ dùng để diễn tập khôi phục `pg_restore` (`RESTORE_TEST_DATABASE_URL`).
- Tài khoản `toolnova_app`: role quyền tối thiểu (`NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOINHERIT`). `pgcrypto` được init script bật sẵn bởi superuser để app user không cần quyền superuser.

## 3. SMTP tạm thời với Mailpit
- Mailpit bắt toàn bộ email gửi đi qua `127.0.0.1:1025`, **không** gửi thư thật ra ngoài.
- Mở `http://127.0.0.1:8025` để đọc nội dung email xác minh tài khoản, quên mật khẩu và đặt lại mật khẩu.

## 4. Thay thế khi không có Docker
Nếu container/máy không có Docker và không có quyền root cài `postgresql`, có thể dùng bộ nhị phân **PostgreSQL native** (`@embedded-postgres/linux-x64`) và nhị phân **Mailpit** đặt trong `/tmp/` để chạy kiểm thử TCP thật cục bộ mà không dùng PGlite và không chỉnh sửa `package.json`.

## 5. Chuyển sang Production (VPS / Supabase)
Chỉ cần cập nhật các biến môi trường server: `NODE_ENV=production`, `APP_URL`, `CORS_ORIGINS`, `SESSION_SECRET`, `DATABASE_URL`, `PG_SSL_MODE=require`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`.
