-- ToolNova Phase 2.5 – Real Developer Tools Engine
-- Migration: 006_developer_tools_phase25.sql
-- Purpose: Activate the 8 Developer Tools (4 existing + 4 new), set distinct VI/EN SEO
--          metadata, and configure default Free/Pro daily usage limits.
-- Safety:  Additive & idempotent only. Does NOT drop tables or delete existing data.

DO $$
DECLARE
  v_cat_id UUID;
  v_tool_id UUID;
BEGIN
  SELECT id INTO v_cat_id
  FROM public.categories
  WHERE slug = 'developer-tools'
  LIMIT 1;

  IF v_cat_id IS NULL THEN
    INSERT INTO public.categories (
      slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order, is_active
    )
    VALUES (
      'developer-tools',
      'Code2',
      'Công cụ lập trình',
      'Developer Tools',
      'Định dạng & kiểm tra JSON, Base64, URL, UUID, Hash, giải mã JWT và Regex chạy cục bộ.',
      'Format & validate JSON, Base64, URL, UUID, Hash, decode JWTs, and test Regex locally.',
      6,
      TRUE
    )
    RETURNING id INTO v_cat_id;
  END IF;

  -- Helper upsert pattern for each of the 8 active Developer Tools
  -- 1. json-formatter
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'json-formatter', 'Braces', 'free', 'active',
    TRUE, TRUE, FALSE, 'Hoạt động', 'Active',
    20, 500, 1, '2026-11-22T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Định dạng JSON', 'Làm đẹp, thu gọn và sắp xếp khóa JSON cục bộ.',
     'Công cụ định dạng JSON xử lý 100% trong trình duyệt: tùy chọn thụt lề 2/4 khoảng trắng hoặc tab, thu gọn (minify), sắp xếp khóa theo bảng chữ cái và báo lỗi cú pháp chính xác theo dòng/cột.',
     'Định dạng JSON trực tuyến (Beautify & Minify) – ToolNova',
     'Làm đẹp, thu gọn và sắp xếp khóa JSON miễn phí ngay trên trình duyệt. Hỗ trợ UTF-8, phát hiện khóa trùng lặp và không gửi dữ liệu lên server.',
     '["định dạng json","json formatter","json beautifier","minify json"]'::jsonb,
     '["Tùy chọn thụt lề 2/4 spaces hoặc Tab","Thu gọn (Minify) và sắp xếp khóa đệ quy","Báo lỗi cú pháp theo dòng/cột kèm gợi ý","Xử lý cục bộ, không gửi dữ liệu lên máy chủ"]'::jsonb,
     'Dữ liệu JSON thô', 'JSON đã định dạng'),
    (v_tool_id, 'en', 'JSON Formatter', 'Beautify, minify, and sort JSON keys locally.',
     'Client-side JSON formatter running directly in your browser with 2/4-space or tab indentation, minification, recursive alphabetical key sorting, and exact line/column syntax error hints.',
     'JSON Formatter Online – Beautify & Minify | ToolNova',
     'Format, minify, and sort JSON payloads securely in your browser. Full UTF-8 support, duplicate key warnings, and zero server uploads.',
     '["json formatter","prettify json","minify json","sort json keys"]'::jsonb,
     '["2/4-space or Tab indentation presets","One-click Minify and recursive key sorting","Line/column syntax errors with snippet pointer","100% local processing with no data upload"]'::jsonb,
     'Raw JSON payload', 'Formatted JSON')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 2. json-validator
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'json-validator', 'ShieldCheck', 'free', 'active',
    FALSE, TRUE, TRUE, 'Hoạt động', 'Active',
    20, 500, 2, '2026-12-30T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Kiểm tra JSON', 'Xác thực cú pháp, dòng lỗi và khóa trùng lặp.',
     'Bộ kiểm tra JSON nghiêm ngặt giúp phát hiện lỗi cú pháp theo vị trí dòng/cột, dấu phẩy thừa, khóa không đặt trong ngoặc kép và cảnh báo các khóa bị trùng trong cùng một đối tượng.',
     'Kiểm tra cú pháp JSON (JSON Validator) chính xác – ToolNova',
     'Xác thực JSON chuẩn RFC 8259 ngay trên trình duyệt: định vị dòng/cột lỗi, thống kê cấu trúc và phát hiện khóa trùng lặp mà không gửi dữ liệu ra ngoài.',
     '["kiểm tra json","json validator","báo lỗi json","khóa trùng lặp json"]'::jsonb,
     '["Phát hiện lỗi dòng/cột kèm dòng mã trỏ vị trí","Cảnh báo khóa trùng lặp trong cùng object","Gợi ý sửa dấu phẩy thừa và ngoặc đơn","Thống kê kiểu gốc, số khóa, phần tử và độ sâu"]'::jsonb,
     'Chuỗi JSON cần xác thực', 'Báo cáo kiểm tra JSON'),
    (v_tool_id, 'en', 'JSON Validator', 'Validate RFC 8259 syntax and spot duplicate keys.',
     'Strict browser-based JSON validator that pinpoints exact line/column syntax errors, flags trailing commas or single quotes, and scans objects for silent duplicate keys.',
     'JSON Validator – Line & Duplicate Key Checker | ToolNova',
     'Validate JSON syntax locally with exact line/column pointers, trailing-comma hints, duplicate-key warnings, and structural stats.',
     '["json validator","validate json","duplicate json keys","json lint"]'::jsonb,
     '["Exact line/column error pointer snippet","Silent duplicate-key warning scanner","Trailing comma & single-quote hints","Root type, key, element & depth metrics"]'::jsonb,
     'JSON input to validate', 'Validation report')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 3. base64-encoder (keeps tier = 'pro' with safe Free preview limit)
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'base64-encoder', 'Binary', 'pro', 'active',
    FALSE, TRUE, FALSE, 'Hoạt động', 'Active',
    10, 500, 3, '2026-11-01T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    tier = 'pro',
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Mã hóa Base64', 'Mã hóa & giải mã Base64 chuẩn UTF-8 hai chiều.',
     'Chuyển đổi nhanh giữa văn bản UTF-8 (hỗ trợ đầy đủ tiếng Việt, emoji) và Base64 chuẩn hoặc URL-safe trực tiếp trên trình duyệt. Bản Free hỗ trợ tối đa 16 KB/lượt, gói Pro mở rộng tới 2 MB.',
     'Mã hóa & Giải mã Base64 UTF-8 (URL-safe) – ToolNova',
     'Chuyển đổi Base64 hai chiều hỗ trợ đầy đủ Unicode tiếng Việt, chế độ URL-safe không padding và xử lý hoàn toàn cục bộ trên trình duyệt.',
     '["mã hóa base64","giải mã base64","base64 utf-8","base64 url-safe"]'::jsonb,
     '["Hỗ trợ đầy đủ UTF-8 (tiếng Việt, emoji)","Chế độ chuẩn và Base64 URL-safe (-/_)","Đảo chiều Input ↔ Output nhanh chóng","Kiểm soát lỗi ký tự & padding rõ ràng"]'::jsonb,
     'Dữ liệu đầu vào', 'Kết quả Base64 / UTF-8'),
    (v_tool_id, 'en', 'Base64 Encode / Decode', 'Bidirectional UTF-8 and URL-safe Base64 tool.',
     'Encode and decode UTF-8 text (including Vietnamese diacritics and emoji) to standard or URL-safe Base64 right in your browser. Free plan supports up to 16 KB per run; Pro unlocks up to 2 MB.',
     'Base64 Encoder & Decoder – UTF-8 & URL-safe | ToolNova',
     'Encode and decode Base64 strings locally with full UTF-8 support, URL-safe toggle, padding control, and clear validation errors.',
     '["base64 encoder","base64 decoder","utf-8 base64","url-safe base64"]'::jsonb,
     '["Full UTF-8 safe TextEncoder/TextDecoder","Standard and URL-safe (-/_) modes","One-click swap between input and output","Strict character, length & UTF-8 checks"]'::jsonb,
     'Source text or Base64', 'Converted output')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 4. url-encoder
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'url-encoder', 'Link2', 'free', 'active',
    FALSE, FALSE, TRUE, 'Hoạt động', 'Active',
    20, 500, 4, '2026-12-30T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Mã hóa URL', 'Encode/Decode URL, tham số và tách query string.',
     'Chuyển đổi chuỗi Unicode sang percent-encoding chuẩn RFC 3986 theo chế độ Component hoặc Full URL, kèm công cụ tách & dựng lại query string trực quan.',
     'Mã hóa & Giải mã URL (Percent-Encoding) – ToolNova',
     'URL Encode/Decode trực tuyến hỗ trợ tiếng Việt UTF-8, tùy chọn dấu cộng thành khoảng trắng và phân tích tham số query string ngay trong trình duyệt.',
     '["mã hóa url","url encoder","url decoder","query string parser"]'::jsonb,
     '["Chế độ Component và Full URL riêng biệt","Tùy chọn đổi dấu + thành khoảng trắng","Phân tích tham số query string dạng bảng","Báo lỗi chuỗi %XX sai định dạng chính xác"]'::jsonb,
     'URL hoặc tham số cần xử lý', 'Chuỗi URL sau chuyển đổi'),
    (v_tool_id, 'en', 'URL Encode / Decode', 'Encode URLs, decode %XX, and parse query strings.',
     'Convert Unicode strings using component (encodeURIComponent) or full-URL (encodeURI) percent-encoding, with built-in query-string parsing and rebuilding.',
     'URL Encoder & Decoder – Query String Parser | ToolNova',
     'Safely encode and decode URLs and query parameters locally with UTF-8 support, plus-as-space decoding, and malformed %XX error detection.',
     '["url encoder","url decoder","percent encoding","query string parser"]'::jsonb,
     '["Separate Component and Full URL modes","Optional + to space decoding toggle","Structured query-string table parser","Detects malformed %XX byte sequences"]'::jsonb,
     'URL or text input', 'Encoded or decoded output')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 5. uuid-generator
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'uuid-generator', 'Fingerprint', 'free', 'active',
    FALSE, TRUE, TRUE, 'Hoạt động', 'Active',
    20, 500, 5, '2026-12-30T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Tạo mã UUID', 'Sinh UUID v4 ngẫu nhiên & v7 theo thời gian (CSPRNG).',
     'Tạo hàng loạt mã định danh UUID v4 và RFC 9562 UUID v7 bảo mật bằng Web Crypto API ngay trên thiết bị, tùy chỉnh viết hoa, bỏ dấu gạch ngang, xuất JSON và kèm trình kiểm tra UUID.',
     'Tạo mã UUID v4 & v7 hàng loạt trực tuyến – ToolNova',
     'Sinh UUID v4 và UUID v7 chuẩn RFC 9562 bằng CSPRNG ngay trong trình duyệt. Hỗ trợ định dạng JSON/CSV, sao chép từng mã và kiểm tra phiên bản UUID.',
     '["tạo uuid","uuid generator","uuid v4","uuid v7"]'::jsonb,
     '["Sinh UUID v4 và UUID v7 (RFC 9562) bảo mật","Tạo hàng loạt (Free: 20, Pro: 200 mã/lượt)","Tùy chọn chữ HOA, bỏ dấu -, ngoặc nhọn, JSON","Kiểm tra tính hợp lệ, phiên bản & variant UUID"]'::jsonb,
     'Tùy chọn sinh UUID', 'Danh sách UUID được tạo'),
    (v_tool_id, 'en', 'UUID Generator', 'Generate CSPRNG UUID v4 & time-ordered v7 IDs.',
     'Create batches of RFC 9562 UUID v4 and time-ordered UUID v7 identifiers directly in your browser using Web Crypto randomness, complete with formatting presets and a UUID inspector.',
     'UUID Generator Online – v4 & RFC 9562 v7 | ToolNova',
     'Generate secure UUID v4 and sortable UUID v7 batches locally. Customize case, hyphens, braces, or JSON arrays and validate existing UUIDs.',
     '["uuid generator","uuid v4","uuid v7","guid generator"]'::jsonb,
     '["Secure CSPRNG UUID v4 & time-ordered v7","Batch generation (Free: 20, Pro: 200 per run)","Uppercase, compact, braces & JSON formatting","Built-in UUID format, version & variant checker"]'::jsonb,
     'Generation settings', 'Generated UUID output')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 6. hash-generator
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'hash-generator', 'Hash', 'free', 'active',
    FALSE, FALSE, TRUE, 'Hoạt động', 'Active',
    20, 500, 6, '2026-12-30T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Tạo mã băm (Hash)', 'Tính MD5, SHA-1, SHA-256, SHA-384, SHA-512 cục bộ.',
     'Tạo đồng thời 5 mã băm phổ biến bằng Web Crypto API (SHA) và RFC 1321 (MD5) trực tiếp trong trình duyệt. Có chế độ so khớp checksum và cảnh báo rõ MD5/SHA-1 không dùng cho mật khẩu.',
     'Tạo mã băm SHA-256, SHA-512 & MD5 trực tuyến – ToolNova',
     'Tính toán MD5, SHA-1, SHA-256, SHA-384 và SHA-512 cục bộ bằng Web Crypto API. Hỗ trợ so sánh checksum và bảo vệ dữ liệu tuyệt đối trên trình duyệt.',
     '["tạo hash","hash generator","sha-256","md5 checksum"]'::jsonb,
     '["Tính đồng thời MD5, SHA-1, SHA-256, SHA-384, SHA-512","Hỗ trợ UTF-8 và định dạng chữ HOA / thường","So khớp checksum tự động với mã kỳ vọng","Cảnh báo bảo mật với thuật toán cũ MD5/SHA-1"]'::jsonb,
     'Văn bản cần băm (hash)', 'Bảng mã băm đầu ra'),
    (v_tool_id, 'en', 'Hash Generator', 'Compute MD5, SHA-1, SHA-256, SHA-384 & SHA-512.',
     'Generate all five standard checksum digests locally via Web Crypto SubtleCrypto (SHA family) and RFC 1321 MD5. Includes instant hash comparison and clear security notes for legacy algorithms.',
     'Hash Generator – SHA-256, SHA-512 & MD5 | ToolNova',
     'Compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512 hashes locally in your browser with UTF-8 support and checksum verification.',
     '["hash generator","sha256 online","md5 checksum","sha512"]'::jsonb,
     '["Computes MD5, SHA-1, SHA-256, SHA-384 & SHA-512","Lowercase or uppercase hexadecimal output","Built-in expected-hash comparison badge","Legacy warning for MD5 and SHA-1 digests"]'::jsonb,
     'Text input to hash', 'Computed hash digests')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 7. jwt-inspector (existing slug preserved)
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'jwt-inspector', 'KeyRound', 'free', 'active',
    FALSE, TRUE, FALSE, 'Hoạt động', 'Active',
    20, 500, 7, '2026-11-10T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Giải mã JWT', 'Xem Header, Payload và thời hạn JWT cục bộ.',
     'Giải mã nhanh JSON Web Token ngay trong trình duyệt để kiểm tra claims và thời hạn exp/iat/nbf. ToolNova chỉ giải mã để quan sát và KHÔNG xác minh chữ ký số của token.',
     'Giải mã JWT (JWT Decoder) cục bộ an toàn – ToolNova',
     'Giải mã Header và Payload của JWT ngay trên trình duyệt, đổi mốc thời gian iat/exp dễ đọc. Chỉ giải mã hiển thị, không xác minh chữ ký và không gửi token lên server.',
     '["giải mã jwt","jwt decoder","xem payload jwt","json web token"]'::jsonb,
     '["Tách rõ Header, Payload và Signature thô","Hiển thị mốc thời gian iat, nbf, exp dạng ISO","Cảnh báo rõ KHÔNG xác minh chữ ký token","Hỗ trợ tự động cắt tiền tố Bearer"]'::jsonb,
     'Chuỗi JWT cần giải mã', 'Header, Payload & Claims'),
    (v_tool_id, 'en', 'JWT Decoder', 'Inspect JWT headers, claims, and expiry locally.',
     'Decode JSON Web Tokens directly in your browser to inspect claims and iat/nbf/exp timestamps. ToolNova only decodes token contents and does NOT verify cryptographic signatures.',
     'JWT Decoder – Local Token Inspector | ToolNova',
     'Decode JWT headers and payloads securely inside your browser with readable claim timestamps. Inspection only — signatures are never verified or sent to servers.',
     '["jwt decoder","decode jwt","jwt inspector","token claims"]'::jsonb,
     '["Separates Header, Payload & raw Signature","Converts iat, nbf & exp to ISO timestamps","Explicit notice: signature is NOT verified","Automatically strips Bearer prefix"]'::jsonb,
     'Encoded JWT token', 'Decoded Header & Payload')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;

  -- 8. regex-tester
  INSERT INTO public.tools (
    category_id, slug, icon_name, tier, status,
    is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
    free_daily_limit, pro_daily_limit, sort_order, published_at, deleted_at
  )
  VALUES (
    v_cat_id, 'regex-tester', 'Regex', 'free', 'active',
    FALSE, TRUE, TRUE, 'Hoạt động', 'Active',
    20, 500, 8, '2026-12-08T00:00:00Z', NULL
  )
  ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    icon_name = EXCLUDED.icon_name,
    status = 'active',
    usage_label_vi = EXCLUDED.usage_label_vi,
    usage_label_en = EXCLUDED.usage_label_en,
    free_daily_limit = COALESCE(public.tools.free_daily_limit, EXCLUDED.free_daily_limit),
    pro_daily_limit = COALESCE(public.tools.pro_daily_limit, EXCLUDED.pro_daily_limit),
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL
  RETURNING id INTO v_tool_id;

  INSERT INTO public.tool_translations (
    tool_id, locale, title, short_description, overview,
    meta_title, meta_description, keywords, capabilities, input_label, output_label
  )
  VALUES
    (v_tool_id, 'vi', 'Kiểm tra Regex', 'Thử nghiệm biểu thức, nhóm khớp và thay thế.',
     'Kiểm tra biểu thức chính quy JavaScript với cờ g, i, m, s, u, tô sáng kết quả khớp an toàn, bảng capture/named groups, xem trước replace và lớp chặn ReDoS cơ bản.',
     'Kiểm tra Regex (Regex Tester) & nhóm khớp – ToolNova',
     'Thử nghiệm biểu thức chính quy trực tuyến với tô sáng khớp an toàn, capture/named groups, replace preview và bảo vệ chống ReDoS ngay trên trình duyệt.',
     '["kiểm tra regex","regex tester","biểu thức chính quy","capture groups"]'::jsonb,
     '["Hỗ trợ đầy đủ cờ g, i, m, s, u và replace preview","Tô sáng kết quả khớp an toàn (không dùng innerHTML)","Liệt kê capture groups và named groups","Chặn mẫu lặp lồng nhau gây treo trình duyệt (ReDoS)"]'::jsonb,
     'Biểu thức và chuỗi kiểm thử', 'Kết quả khớp Regex'),
    (v_tool_id, 'en', 'Regex Tester', 'Test regex patterns, capture groups, and replace.',
     'Interactive JavaScript regex workbench with g/i/m/s/u flags, safe JSX match highlighting, capture and named group breakdown, live replacement preview, and ReDoS guards.',
     'Regex Tester Online – Match Groups & Replace | ToolNova',
     'Test regular expressions locally with safe highlighting, capture/named groups, replacement preview, starter presets, and ReDoS protection.',
     '["regex tester","regular expression","regex groups","regex replace"]'::jsonb,
     '["Supports g, i, m, s, u flags & replace preview","XSS-safe JSX match highlighting","Indexed & named capture group table","Heuristic ReDoS nested-quantifier guard"]'::jsonb,
     'Pattern & sample text', 'Matches & group details')
  ON CONFLICT (tool_id, locale) DO UPDATE SET
    title = EXCLUDED.title,
    short_description = EXCLUDED.short_description,
    overview = EXCLUDED.overview,
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    keywords = EXCLUDED.keywords,
    capabilities = EXCLUDED.capabilities,
    input_label = EXCLUDED.input_label,
    output_label = EXCLUDED.output_label;
END $$;
