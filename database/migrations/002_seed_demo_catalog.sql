-- ToolNova Phase 1 – Demo Catalog Seed (NON-PRODUCTION)
-- Migration: 002_seed_demo_catalog.sql
-- Purpose: Deterministic baseline roles, categories, and public settings.

INSERT INTO public.roles (code, name, description, permissions, is_system)
VALUES
  ('super_admin', 'Super Admin', 'Full platform and security administration', '["*"]'::jsonb, TRUE),
  ('admin', 'Admin', 'Manage tools, categories, users, and editorial content', '["tools:*","categories:*","content:*","users:read","settings:read"]'::jsonb, TRUE),
  ('editor', 'Editor', 'Create and update blog posts and tool translations', '["content:*","tools:translate"]'::jsonb, TRUE),
  ('user', 'Member', 'Standard ToolNova user account', '["profile:self","tools:use"]'::jsonb, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.categories (slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order)
VALUES
  ('image-tools', 'Image', 'Công cụ hình ảnh', 'Image Tools', 'Nén, đổi kích thước, chuyển đổi định dạng và tối ưu ảnh trực tuyến.', 'Compress, resize, convert formats, and optimize web imagery.', 1),
  ('pdf-tools', 'FileText', 'Công cụ PDF', 'PDF Tools', 'Ghép, tách, nén và quản lý tài liệu PDF gọn nhẹ.', 'Merge, split, compress, and organize PDF documents cleanly.', 2),
  ('text-tools', 'Type', 'Công cụ văn bản', 'Text Tools', 'Đếm từ, chuyển kiểu chữ, so sánh và chuẩn hóa nội dung.', 'Count words, transform casing, compare, and normalize copy.', 3),
  ('qr-tools', 'QrCode', 'Công cụ mã QR', 'QR Tools', 'Tạo và tùy biến mã QR cho liên kết, Wi-Fi và danh thiếp.', 'Generate and customize QR codes for links, Wi-Fi, and vCards.', 4),
  ('calculator', 'Calculator', 'Máy tính', 'Calculator', 'Tính toán phần trăm, tài chính cá nhân, thuế và quy đổi đơn vị.', 'Calculate percentages, personal finance, taxes, and unit conversions.', 5),
  ('developer-tools', 'Code2', 'Công cụ lập trình', 'Developer Tools', 'Định dạng JSON, kiểm tra Regex, giải mã JWT và tiện ích API.', 'Format JSON, test regular expressions, decode JWTs, and inspect APIs.', 6),
  ('ai-tools', 'Cpu', 'Công cụ AI', 'AI Tools', 'Không gian chờ tích hợp trợ lý tóm tắt, dịch thuật và xử lý thông minh.', 'Reserved workspace for upcoming summarization, translation, and smart helpers.', 7),
  ('productivity', 'Layers', 'Năng suất', 'Productivity', 'Bộ đếm tập trung, checklist, lịch trình và ghi chú nhanh.', 'Focus timers, checklists, planners, and lightweight note utilities.', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.system_settings (setting_key, setting_group, setting_value, description, is_public)
VALUES
  ('site.brand_name', 'general', '"ToolNova"'::jsonb, 'Primary platform display name', TRUE),
  ('site.default_locale', 'i18n', '"vi"'::jsonb, 'Fallback locale when path omits language prefix', TRUE),
  ('site.supported_locales', 'i18n', '["vi","en"]'::jsonb, 'Enabled URL locale prefixes', TRUE),
  ('features.billing_enabled', 'features', 'false'::jsonb, 'Phase 1 placeholder flag — billing not yet active', FALSE),
  ('features.ai_enabled', 'features', 'false'::jsonb, 'Phase 1 placeholder flag — AI API not yet active', FALSE)
ON CONFLICT (setting_key) DO NOTHING;
