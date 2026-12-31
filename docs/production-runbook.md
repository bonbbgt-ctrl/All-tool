# ToolNova – Hướng dẫn vận hành Production (Phase 2.4)

Tài liệu này mô tả quy trình cấu hình hạ tầng production cho ToolNova. Tuyệt đối **không** commit file `.env` hoặc credentials thật vào Git.

## 1. Biến môi trường bắt buộc (server-side)
- `NODE_ENV="production"`
- `APP_URL="https://ten-mien-cua-ban.com"`
- `CORS_ORIGINS="https://ten-mien-cua-ban.com"` (không dùng `*`)
- `SESSION_SECRET`: chuỗi ngẫu nhiên tối thiểu 32 byte (`openssl rand -hex 32`)
- `DATABASE_URL`: chuỗi kết nối Supabase PostgreSQL (Transaction Pooler cổng `6543` hoặc Session Pooler `5432`, kèm `?sslmode=require`)
- `PG_SSL_MODE="require"` và `PG_SSL_REJECT_UNAUTHORIZED="true"`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`

## 2. Khởi tạo & kiểm tra PostgreSQL / Supabase
1. Chạy migration an toàn (chỉ bổ sung, chạy lặp lại không xóa dữ liệu):
   ```bash
   npm run db:migrate
   ```
2. Seed dữ liệu danh mục cơ bản (không tạo tài khoản admin mặc định):
   ```bash
   npm run db:seed
   ```
3. Kiểm tra kết nối, bảng, khóa ngoại, index, ràng buộc và transaction:
   ```bash
   npm run db:verify
   ```

## 3. Kiểm tra SMTP
```bash
npm run smtp:verify
```
Lệnh chỉ xác minh kết nối SMTP (`transporter.verify()`), không in mật khẩu hoặc token ra log.

## 4. Cấp quyền `super_admin` đầu tiên
1. Đăng ký tài khoản thật qua giao diện `/vi/register` (hoặc `/en/register`).
2. Cấp quyền qua CLI bảo mật (yêu cầu xác nhận email + `YES`):
   ```bash
   npm run admin:grant -- --email=ban@ten-mien.com
   ```
3. Thao tác này không tạo mật khẩu mặc định và luôn ghi sự kiện `cli.super_admin_granted` vào bảng `audit_logs`.

## 5. Quy trình Backup & Restore thử nghiệm
- Tạo bản sao lưu nén định dạng custom ghi nguyên tử (`.tmp` → `.dump`) kèm checksum SHA-256 tương đối (có thể ghi đè `PG_DUMP_BIN`):
  ```bash
  DATABASE_URL="..." BACKUP_DIR="./backups" npm run db:backup
  ```
- Kiểm thử khôi phục trên **database thử nghiệm hoàn toàn tách biệt** (script bắt buộc tên DB đích chứa `test` hoặc `restore`, chuẩn hóa `host/port/db` để chặn trùng `DATABASE_URL`, kiểm tra SHA-256, và tự bỏ qua DDL extension `pgcrypto` khi `PG_RESTORE_SKIP_EXTENSIONS=true` để role quyền tối thiểu khôi phục không lỗi):
  ```bash
  RESTORE_TEST_DATABASE_URL="..." npm run db:restore-test -- ./backups/toolnova_YYYYMMDDTHHMMSSZ.dump --confirm-test-restore
  ```
- Yêu cầu cài sẵn `postgresql-client` (`pg_dump`, `pg_restore`, `psql`) trên máy vận hành hoặc CI/CD.
- **Kiểm thử tích hợp (`npm run test:integration`)**: tự cô lập biến `SMTP_*`/`MAIL_FROM` khỏi shell và chỉ reset schema `public` trên `TEST_DATABASE_URL` đã xác thực (không bao giờ tác động `DATABASE_URL`). Nếu không đặt `TEST_DATABASE_URL`, bộ test tự chạy ở chế độ fallback `pglite-test`.

## 6. Kiểm tra SEO & Bảo mật sau triển khai
- `/robots.txt` và `/sitemap.xml` đọc trực tiếp từ `system_settings`, `categories`, `tools`, `blog_posts` trong PostgreSQL.
- Bài viết `is_indexable = false` không xuất hiện trong `sitemap.xml`.
- `/thuybgt` luôn trả `X-Robots-Tag: noindex, nofollow, noarchive` và không xuất hiện trong `robots.txt` / `sitemap.xml`.
- Cookie phiên (`tn_session`, `tn_refresh`) dùng `HttpOnly; Secure; SameSite=None; Partitioned` khi chạy HTTPS/production.
