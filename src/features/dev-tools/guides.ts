import type { DevToolSlug, LocalizedText } from './types';

export interface DevToolGuideExample {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  input: string;
  extra?: Record<string, string>;
}

export interface DevToolGuide {
  steps: {
    vi: string[];
    en: string[];
  };
  tips: {
    vi: string[];
    en: string[];
  };
  securityNote: LocalizedText;
  examples: DevToolGuideExample[];
}

// Clearly synthetic, non-secret sample JWT (unsigned demonstration signature)
export const SAMPLE_SYNTHETIC_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyX2RlbW9fMjUiLCJuYW1lIjoiTmd1eeG7hW4gTWluaCIsInJvbGUiOiJkZXZlbG9wZXIiLCJpc3MiOiJ0b29sbm92YS5sb2NhbCIsImF1ZCI6InRvb2xub3ZhLXdlYiIsImlhdCI6MTczNTUyMDAwMCwiZXhwIjoxODkzNDU2MDAwfQ.DEMO_SIGNATURE_NOT_VERIFIED_LOCALLY';

export const DEV_TOOL_GUIDES: Record<DevToolSlug, DevToolGuide> = {
  'json-formatter': {
    steps: {
      vi: [
        'Dán chuỗi JSON thô hoặc rút gọn từ API/log vào khung nhập liệu.',
        'Chọn kiểu thụt lề (2 dấu cách, 4 dấu cách hoặc Tab) và tùy chọn sắp xếp khóa theo bảng chữ cái.',
        'Nhấn "Định dạng" để làm đẹp hoặc "Thu gọn" để nén JSON trước khi sao chép.',
      ],
      en: [
        'Paste raw or minified JSON from an API response or log into the input area.',
        'Choose indentation (2 spaces, 4 spaces, or Tab) and optionally sort object keys alphabetically.',
        'Click "Format" to beautify or "Minify" to compact before copying the result.',
      ],
    },
    tips: {
      vi: [
        'Công cụ cảnh báo khóa trùng lặp trong JSON gốc vì JSON.stringify chỉ giữ giá trị sau cùng.',
        'Nếu JSON sai cú pháp, vị trí dòng/cột và mũi tên chỉ lỗi giúp bạn sửa nhanh.',
      ],
      en: [
        'Duplicate keys in the input are flagged because serialization retains only the last value.',
        'Syntax errors report the exact line, column, and snippet pointer for fast debugging.',
      ],
    },
    securityNote: {
      vi: 'Toàn bộ dữ liệu JSON được định dạng trực tiếp trên trình duyệt và không gửi lên máy chủ ToolNova.',
      en: 'All JSON formatting executes locally in your browser and never leaves your device.',
    },
    examples: [
      {
        id: 'api-response',
        label: { vi: 'Phản hồi API thu gọn', en: 'Minified API response' },
        description: { vi: 'Object lồng nhau có tiếng Việt UTF-8', en: 'Nested object with UTF-8 fields' },
        input: '{"service":"ToolNova","status":"ok","meta":{"region":"ap-southeast-1","locale":"vi-VN"},"items":[{"id":1,"name":"Định dạng JSON","tier":"free"},{"id":2,"name":"Mã hóa Base64","tier":"pro"}]}',
      },
      {
        id: 'duplicate-key',
        label: { vi: 'JSON có khóa trùng', en: 'JSON with duplicate key' },
        description: { vi: 'Minh họa cảnh báo khóa bị ghi đè', en: 'Demonstrates duplicate-key warning' },
        input: '{\n  "env": "staging",\n  "timeout": 3000,\n  "env": "production"\n}',
      },
    ],
  },
  'json-validator': {
    steps: {
      vi: [
        'Nhập hoặc dán nội dung JSON cần kiểm tra tính hợp lệ theo chuẩn RFC 8259.',
        'Nhấn "Kiểm tra JSON" để phân tích cú pháp, khóa trùng lặp và thống kê cấu trúc.',
        'Xem thông báo lỗi dòng/cột (nếu có) hoặc xem trước bản JSON đã định dạng chuẩn.',
      ],
      en: [
        'Enter or paste any JSON payload you want to validate against RFC 8259.',
        'Click "Validate JSON" to inspect syntax, duplicate keys, and structural metrics.',
        'Review line/column error pointers if invalid, or inspect the clean formatted preview.',
      ],
    },
    tips: {
      vi: [
        'Lỗi phổ biến nhất là dấu phẩy thừa trước } hoặc ] và tên khóa dùng nháy đơn thay vì nháy kép.',
        'Kiểm tra độ sâu (max depth) giúp tránh payload quá sâu gây chậm khi parse phía backend.',
      ],
      en: [
        'Common errors include trailing commas before } or ] and single-quoted property names.',
        'Checking max nesting depth helps prevent slow parsing or recursion issues on API servers.',
      ],
    },
    securityNote: {
      vi: 'Tất cả bước kiểm tra cú pháp chạy hoàn toàn cục bộ (client-side), an toàn cho payload nội bộ.',
      en: 'Validation executes strictly client-side with zero payload transmission.',
    },
    examples: [
      {
        id: 'valid-config',
        label: { vi: 'Cấu hình hợp lệ', en: 'Valid config JSON' },
        description: { vi: 'JSON sạch, đầy đủ kiểu dữ liệu', en: 'Clean JSON with mixed value types' },
        input: '{\n  "app": "ToolNova",\n  "version": "2.5.0",\n  "features": ["json", "base64", "jwt"],\n  "limits": { "free": 20, "pro": 500 },\n  "active": true,\n  "notes": null\n}',
      },
      {
        id: 'trailing-comma',
        label: { vi: 'Lỗi dấu phẩy thừa', en: 'Trailing comma error' },
        description: { vi: 'JSON sai cú pháp chuẩn RFC 8259', en: 'Invalid syntax with trailing comma' },
        input: '{\n  "service": "billing",\n  "enabled": true,\n  "tags": ["saas", "vn",]\n}',
      },
    ],
  },
  'base64-encoder': {
    steps: {
      vi: [
        'Chọn chế độ "Mã hóa (Encode)" hoặc "Giải mã (Decode)".',
        'Tùy chọn chuẩn Base64 URL-safe (thay +/ bằng -_) và bỏ dấu padding (=) nếu dùng cho token/URL.',
        'Nhấn nút thực thi hoặc nhấn "Hoán đổi" để chuyển nhanh kết quả về ô nhập liệu.',
      ],
      en: [
        'Select "Encode" or "Decode" mode.',
        'Optionally enable URL-safe Base64 (- and _ instead of + and /) and strip padding (=).',
        'Run the conversion or click "Swap" to move output back into the input box.',
      ],
    },
    tips: {
      vi: [
        'Engine xử lý UTF-8 đầy đủ nên văn bản tiếng Việt có dấu và emoji luôn giữ nguyên khi giải mã.',
        'Lưu ý: Base64 chỉ là mã hóa biểu diễn dữ liệu, KHÔNG phải mã hóa bảo mật (encryption).',
      ],
      en: [
        'UTF-8 byte encoding ensures Vietnamese diacritics and emojis round-trip accurately.',
        'Note: Base64 is an encoding scheme, NOT cryptographic encryption.',
      ],
    },
    securityNote: {
      vi: 'Chuyển đổi Base64 chạy cục bộ bằng chunking an toàn cho dữ liệu lớn; gói Free hỗ trợ tối đa 16 KB, Pro tới 2 MB.',
      en: 'Base64 encoding runs locally using chunked buffers; Free allows up to 16 KB, Pro up to 2 MB.',
    },
    examples: [
      {
        id: 'utf8-encode',
        label: { vi: 'Văn bản tiếng Việt UTF-8', en: 'UTF-8 Vietnamese text' },
        description: { vi: 'Kiểm tra mã hóa ký tự có dấu & emoji', en: 'Test multibyte Unicode encoding' },
        input: 'Xin chào ToolNova 🚀 — Mã hóa Base64 chuẩn UTF-8!',
        extra: { mode: 'encode' },
      },
      {
        id: 'utf8-decode',
        label: { vi: 'Chuỗi Base64 cần giải mã', en: 'Sample Base64 to decode' },
        description: { vi: 'Giải mã về JSON cấu hình ban đầu', en: 'Decode back to JSON payload' },
        input: 'eyJ0b29sIjoiVG9vbE5vdmEiLCJsYW5nIjoidmkiLCJyZWFkeSI6dHJ1ZX0=',
        extra: { mode: 'decode' },
      },
    ],
  },
  'url-encoder': {
    steps: {
      vi: [
        'Chọn chế độ "Mã hóa" hoặc "Giải mã" và chọn phạm vi Component (encodeURIComponent) hoặc Full URL (encodeURI).',
        'Khi giải mã query string dạng form, bật tùy chọn hiểu dấu "+" là khoảng trắng.',
        'Sử dụng bảng Query String bên dưới để tách, chỉnh sửa và dựng lại tham số URL trực quan.',
      ],
      en: [
        'Select "Encode" or "Decode" and choose Component (encodeURIComponent) or Full URL (encodeURI).',
        'Enable "+ as space" when decoding application/x-www-form-urlencoded query strings.',
        'Use the Query String panel below to inspect, edit, and rebuild URL parameters cleanly.',
      ],
    },
    tips: {
      vi: [
        'Dùng Component cho giá trị tham số (?q=...) để mã hóa cả &, =, /, ? và #.',
        'Dùng Full URL khi chỉ muốn mã hóa khoảng trắng và ký tự UTF-8 mà vẫn giữ nguyên cấu trúc https://.',
      ],
      en: [
        'Use Component mode for parameter values so &, =, /, ?, and # are safely escaped.',
        'Use Full URL mode when keeping URL delimiters like https://, /, and ? intact.',
      ],
    },
    securityNote: {
      vi: 'Chuỗi URL và tham số truy vấn được xử lý hoàn toàn trong trình duyệt, không lưu lại lịch sử phía máy chủ.',
      en: 'URLs and query parameters are processed exclusively in your browser with no server logging.',
    },
    examples: [
      {
        id: 'full-url',
        label: { vi: 'URL đầy đủ có tiếng Việt', en: 'Full URL with query' },
        description: { vi: 'Tự động tách tham số sang bảng Query String', en: 'Includes UTF-8 search parameters' },
        input: 'https://toolnova.example/vi/tools?q=định dạng json&page=1&sort=popular',
        extra: { mode: 'encode', scope: 'full' },
      },
      {
        id: 'encoded-query',
        label: { vi: 'Chuỗi đã mã hóa phần trăm', en: 'Percent-encoded query' },
        description: { vi: 'Giải mã UTF-8 và dấu + thành khoảng trắng', en: 'Decodes UTF-8 and + spaces' },
        input: 'q=m%C3%A3+h%C3%B3a+URL&redirect=https%3A%2F%2Ftoolnova.example%2Fpricing',
        extra: { mode: 'decode', scope: 'component' },
      },
    ],
  },
  'uuid-generator': {
    steps: {
      vi: [
        'Chọn phiên bản UUID v4 (ngẫu nhiên chuẩn CSPRNG) hoặc UUID v7 (sắp xếp theo thời gian RFC 9562).',
        'Nhập số lượng cần tạo (Free tối đa 20, Pro tối đa 200) và định dạng xuất (hoa/thường, gạch nối, JSON...).',
        'Nhấn "Tạo UUID" để sinh loạt mới, sao chép từng dòng hoặc sao chép toàn bộ.',
      ],
      en: [
        'Pick UUID v4 (CSPRNG random) or UUID v7 (RFC 9562 time-ordered).',
        'Set batch count (up to 20 on Free, 200 on Pro) and formatting options (case, hyphens, JSON...).',
        'Click "Generate UUIDs" and copy individual entries or the complete batch.',
      ],
    },
    tips: {
      vi: [
        'UUID v7 có 48 bit timestamp ở đầu nên rất tốt cho khóa chính cơ sở dữ liệu (giảm phân mảnh index B-tree).',
        'Dùng khung "Kiểm tra UUID" ở bên dưới để xác thực phiên bản và chuẩn variant của một mã bất kỳ.',
      ],
      en: [
        'UUID v7 embeds a 48-bit Unix millisecond timestamp, ideal for indexed database primary keys.',
        'Use the built-in UUID Validator panel below to inspect version and variant bits of any ID.',
      ],
    },
    securityNote: {
      vi: 'Tất cả UUID được sinh bằng Web Crypto CSPRNG (crypto.getRandomValues / randomUUID) ngay trên thiết bị.',
      en: 'Every UUID is generated locally using Web Crypto CSPRNG (crypto.getRandomValues / randomUUID).',
    },
    examples: [
      {
        id: 'validate-v7',
        label: { vi: 'Kiểm tra UUID mẫu v4', en: 'Sample UUID v4 to validate' },
        description: { vi: 'Dán vào bộ kiểm tra UUID RFC 4122 / 9562', en: 'Verify version & variant metadata' },
        input: '550e8400-e29b-41d4-a716-446655440000',
      },
      {
        id: 'validate-compact',
        label: { vi: 'UUID không gạch nối', en: 'Compact UUID without hyphens' },
        description: { vi: 'Chuẩn hóa về dạng 8-4-4-4-12', en: 'Normalizes to canonical 8-4-4-4-12' },
        input: '6ba7b8109dad11d180b400c04fd430c8',
      },
    ],
  },
  'hash-generator': {
    steps: {
      vi: [
        'Nhập chuỗi văn bản hoặc checksum payload cần tính mã băm.',
        'Nhấn "Tạo mã băm" để sinh đồng thời MD5, SHA-1, SHA-256, SHA-384 và SHA-512.',
        'Dán mã băm đối chiếu vào ô "So sánh mã băm kỳ vọng" để kiểm tra trùng khớp tức thì.',
      ],
      en: [
        'Enter the text or payload string you want to digest.',
        'Click "Generate Hashes" to compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512 simultaneously.',
        'Paste an expected digest into the comparison box to verify an exact match.',
      ],
    },
    tips: {
      vi: [
        'Luôn ưu tiên SHA-256 hoặc SHA-512 cho kiểm tra toàn vẹn dữ liệu hiện đại.',
        'MD5 và SHA-1 chỉ giữ lại cho tương thích checksum cũ — tuyệt đối không dùng để lưu mật khẩu.',
      ],
      en: [
        'Prefer SHA-256 or SHA-512 for modern integrity checks and fingerprints.',
        'MD5 and SHA-1 carry collision risks and should never be used for password storage or signatures.',
      ],
    },
    securityNote: {
      vi: 'Mã băm SHA tính bằng Web Crypto SubtleCrypto cục bộ; MD5 tính bằng RFC 1321 thuần TypeScript trong trình duyệt.',
      en: 'SHA digests run via native Web Crypto SubtleCrypto; MD5 runs via local RFC 1321 TypeScript code.',
    },
    examples: [
      {
        id: 'hello-vector',
        label: { vi: 'Chuỗi chuẩn "hello"', en: 'Standard "hello" vector' },
        description: { vi: 'Kiểm chứng với test vector MD5 & SHA-256', en: 'Verify against known RFC vectors' },
        input: 'hello',
        extra: { expected: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824' },
      },
      {
        id: 'vietnamese-hash',
        label: { vi: 'Chuỗi tiếng Việt UTF-8', en: 'UTF-8 Vietnamese string' },
        description: { vi: 'Tạo dấu vân tay cho dữ liệu Unicode', en: 'Hash multibyte UTF-8 text' },
        input: 'ToolNova — Công cụ lập trình viên an toàn 🔒',
      },
    ],
  },
  'jwt-inspector': {
    steps: {
      vi: [
        'Dán chuỗi JWT (tự động bỏ tiền tố "Bearer " nếu có) vào ô nhập liệu.',
        'Nhấn "Giải mã JWT" để tách riêng Header, Payload, Signature và bảng Claims.',
        'Kiểm tra trạng thái thời hạn (iat, nbf, exp) được chuyển đổi sang định dạng ISO-8601 UTC.',
      ],
      en: [
        'Paste a JWT token (any leading "Bearer " prefix is stripped automatically).',
        'Click "Decode JWT" to inspect Header, Payload, raw Signature, and decoded Claims.',
        'Review time-based claims (iat, nbf, exp) converted to ISO-8601 UTC timestamps.',
      ],
    },
    tips: {
      vi: [
        'Nếu token có thuật toán "alg: none", hãy kiểm tra lại cấu hình bảo mật phía backend ngay lập tức.',
        'Chỉ dán token thử nghiệm hoặc đã hết hạn nếu bạn đang làm việc trên máy tính dùng chung.',
      ],
      en: [
        'Flag any token reporting "alg: none" — unsigned JWTs should never be accepted by APIs.',
        'Avoid pasting active production secrets on shared machines.',
      ],
    },
    securityNote: {
      vi: 'QUAN TRỌNG: Công cụ này CHỈ giải mã Base64URL để đọc nội dung — KHÔNG xác minh chữ ký (signature) hay tính xác thực của token.',
      en: 'IMPORTANT: This tool ONLY decodes Base64URL locally for inspection — it does NOT verify cryptographic signatures or authenticity.',
    },
    examples: [
      {
        id: 'demo-jwt',
        label: { vi: 'JWT mẫu (chỉ để xem cấu trúc)', en: 'Synthetic sample JWT' },
        description: { vi: 'Token giả lập không chứa khóa bí mật thật', en: 'Non-secret demonstration token' },
        input: SAMPLE_SYNTHETIC_JWT,
      },
      {
        id: 'bearer-jwt',
        label: { vi: 'JWT có tiền tố Bearer', en: 'JWT with Bearer prefix' },
        description: { vi: 'Tự động cắt tiền tố Authorization header', en: 'Automatically strips Bearer prefix' },
        input: `Bearer ${SAMPLE_SYNTHETIC_JWT}`,
      },
    ],
  },
  'regex-tester': {
    steps: {
      vi: [
        'Nhập biểu thức chính quy (pattern) hoặc chọn nhanh từ danh sách mẫu phổ biến.',
        'Bật/tắt các cờ g, i, m, s, u và nhập văn bản kiểm thử (cũng như chuỗi thay thế nếu cần).',
        'Xem các đoạn khớp được tô sáng an toàn, danh sách capture/named group và kết quả thay thế.',
      ],
      en: [
        'Enter a regex pattern or select a ready-made preset chip.',
        'Toggle flags (g, i, m, s, u) and enter test text plus an optional replacement string.',
        'Inspect highlighted matches, indexed/named capture groups, and live replacement output.',
      ],
    },
    tips: {
      vi: [
        'Hỗ trợ named capture groups như (?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2}).',
        'Hệ thống tự chặn mẫu lặp lồng nhau nguy hiểm (như (a+)+) để tránh treo trình duyệt (ReDoS).',
      ],
      en: [
        'Named capture groups like (?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2}) are shown cleanly.',
        'Potentially catastrophic nested quantifiers (such as (a+)+) are blocked to prevent ReDoS freezes.',
      ],
    },
    securityNote: {
      vi: 'Nội dung khớp được render bằng React JSX an toàn (không dùng innerHTML) và không gửi lên server.',
      en: 'Highlighted output renders via safe React text nodes (no raw HTML injection) entirely client-side.',
    },
    examples: [
      {
        id: 'email-extract',
        label: { vi: 'Trích xuất Email', en: 'Extract Emails' },
        description: { vi: 'Tìm email trong văn bản hỗ trợ', en: 'Find email addresses in logs' },
        input: 'Liên hệ: support@toolnova.example, dev-team+ops@sub.company.vn hoặc invalid@.',
        extra: { pattern: '(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})', flags: 'gi' },
      },
      {
        id: 'iso-date',
        label: { vi: 'Ngày ISO (Named Groups)', en: 'ISO Dates (Named Groups)' },
        description: { vi: 'Tách năm, tháng, ngày và thay thế định dạng', en: 'Capture year/month/day and reformat' },
        input: 'Release 2026-12-30, hotfix 2027-01-05, legacy 2025-08-19.',
        extra: { pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})', flags: 'g', replacement: '$<day>/$<month>/$<year>' },
      },
    ],
  },
};
