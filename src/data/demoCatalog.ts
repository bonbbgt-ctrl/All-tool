import type {
  BlogPostRecord,
  CategoryRecord,
  DemoUserProfile,
  FaqItem,
  ToolRecord,
} from '../types';

/**
 * Structured Phase 1 demo catalog.
 * Mirrors PostgreSQL tables (`categories`, `tools`, `tool_translations`, `blog_posts`)
 * so replacing this file with database queries in Phase 2 stays seamless.
 *
 * Notice: No production claims or fake live processing are represented here.
 */

export const HERO_VISUAL_URL = '/src/assets/images/hero_toolnova_workspace_1798362823568.jpg';

export const DEMO_CATEGORIES: CategoryRecord[] = [
  {
    id: 'cat-image',
    slug: 'image-tools',
    iconName: 'Image',
    name: { vi: 'Công cụ hình ảnh', en: 'Image Tools' },
    description: {
      vi: 'Nén, cắt, đổi cỡ và chuyển định dạng ảnh.',
      en: 'Compress, resize, crop, and convert images.',
    },
    sortOrder: 1,
    toolCount: 4,
    isActive: true,
  },
  {
    id: 'cat-pdf',
    slug: 'pdf-tools',
    iconName: 'FileText',
    name: { vi: 'Công cụ PDF', en: 'PDF Tools' },
    description: {
      vi: 'Ghép, tách, nén và sắp xếp trang PDF.',
      en: 'Merge, split, compress, and reorder PDFs.',
    },
    sortOrder: 2,
    toolCount: 3,
    isActive: true,
  },
  {
    id: 'cat-text',
    slug: 'text-tools',
    iconName: 'Type',
    name: { vi: 'Công cụ văn bản', en: 'Text Tools' },
    description: {
      vi: 'Đếm từ, đổi kiểu chữ và so sánh văn bản.',
      en: 'Count words, convert case, and diff text.',
    },
    sortOrder: 3,
    toolCount: 3,
    isActive: true,
  },
  {
    id: 'cat-qr',
    slug: 'qr-tools',
    iconName: 'QrCode',
    name: { vi: 'Công cụ mã QR', en: 'QR Tools' },
    description: {
      vi: 'Tạo mã QR cho URL, Wi-Fi và danh thiếp.',
      en: 'Generate QR codes for URLs and Wi-Fi.',
    },
    sortOrder: 4,
    toolCount: 2,
    isActive: true,
  },
  {
    id: 'cat-calculator',
    slug: 'calculator',
    iconName: 'Calculator',
    name: { vi: 'Máy tính', en: 'Calculator' },
    description: {
      vi: 'Phần trăm, lãi kép và quy đổi đơn vị.',
      en: 'Percentages, interest, and unit conversion.',
    },
    sortOrder: 5,
    toolCount: 3,
    isActive: true,
  },
  {
    id: 'cat-developer',
    slug: 'developer-tools',
    iconName: 'Code2',
    name: { vi: 'Công cụ lập trình', en: 'Developer Tools' },
    description: {
      vi: 'JSON, Base64, URL, UUID, Hash, JWT và Regex.',
      en: 'JSON, Base64, URL, UUID, Hash, JWT, and Regex.',
    },
    sortOrder: 6,
    toolCount: 8,
    isActive: true,
  },
  {
    id: 'cat-ai',
    slug: 'ai-tools',
    iconName: 'Cpu',
    name: { vi: 'Công cụ AI', en: 'AI Tools' },
    description: {
      vi: 'Tóm tắt tài liệu và dịch thuật thông minh.',
      en: 'Smart summaries and contextual translation.',
    },
    sortOrder: 7,
    toolCount: 2,
    isActive: true,
  },
  {
    id: 'cat-productivity',
    slug: 'productivity',
    iconName: 'Layers',
    name: { vi: 'Năng suất', en: 'Productivity' },
    description: {
      vi: 'Pomodoro, checklist và đa múi giờ.',
      en: 'Focus timers, checklists, and time zones.',
    },
    sortOrder: 8,
    toolCount: 3,
    isActive: true,
  },
];

export const DEMO_TOOLS: ToolRecord[] = [
  {
    id: 'tool-img-compress',
    categoryId: 'cat-image',
    categorySlug: 'image-tools',
    slug: 'image-compressor',
    iconName: 'Minimize2',
    tier: 'free',
    status: 'planned',
    isFeatured: true,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-12',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Nén ảnh thông minh',
        shortDescription: 'Nén PNG, JPG, WebP giữ độ nét.',
        overview:
          'Giao diện mẫu cho công cụ nén ảnh hàng loạt trong Phase 1. Kiến trúc sẵn sàng kết nối worker xử lý phía server hoặc WebAssembly ở Phase 2.',
        metaTitle: 'Nén ảnh thông minh – ToolNova',
        metaDescription: 'Mẫu giao diện công cụ nén ảnh trực tuyến PNG, JPG, WebP trên ToolNova.',
        keywords: ['nén ảnh', 'tối ưu webp', 'giảm dung lượng ảnh'],
        capabilities: [
          'Hỗ trợ JPG, PNG, WebP (dự kiến Phase 2)',
          'Tùy chỉnh mức chất lượng từ 10% đến 100%',
          'So sánh dung lượng trước và sau khi nén',
        ],
        inputLabel: 'Chọn tệp hình ảnh',
        outputLabel: 'Kết quả sau khi nén',
      },
      en: {
        title: 'Image Compressor',
        shortDescription: 'Shrink PNG, JPG, and WebP files cleanly.',
        overview:
          'Phase 1 interface shell for batch image compression. Built to plug directly into server-side workers or WebAssembly codecs in Phase 2.',
        metaTitle: 'Image Compressor – ToolNova',
        metaDescription: 'Interface foundation for compressing PNG, JPG, and WebP assets on ToolNova.',
        keywords: ['compress image', 'webp optimizer', 'reduce image size'],
        capabilities: [
          'JPG, PNG, and WebP support (scheduled for Phase 2)',
          'Adjustable quality presets from 10% to 100%',
          'Side-by-side file size comparison view',
        ],
        inputLabel: 'Select image files',
        outputLabel: 'Compressed output',
      },
    },
  },
  {
    id: 'tool-img-resize',
    categoryId: 'cat-image',
    categorySlug: 'image-tools',
    slug: 'image-resizer',
    iconName: 'Maximize2',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-10-28',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Thay đổi kích thước ảnh',
        shortDescription: 'Đổi cỡ theo pixel hoặc tỷ lệ.',
        overview:
          'Trang chi tiết mẫu cho công cụ thay đổi kích thước ảnh có giữ tỷ lệ khóa khung hình và preset cho YouTube, Open Graph, Instagram.',
        metaTitle: 'Thay đổi kích thước ảnh – ToolNova',
        metaDescription: 'Mẫu công cụ thay đổi kích thước ảnh giữ tỷ lệ chuẩn trên ToolNova.',
        keywords: ['đổi kích thước ảnh', 'resize image', 'cắt ảnh'],
        capabilities: [
          'Khóa tỷ lệ khung hình tự động',
          'Preset nhanh cho mạng xã hội và banner web',
          'Xuất đa kích thước trong một lượt (dự kiến)',
        ],
        inputLabel: 'Ảnh gốc cần chỉnh kích thước',
        outputLabel: 'Cấu hình kích thước đầu ra',
      },
      en: {
        title: 'Image Resizer',
        shortDescription: 'Resize images by pixels or aspect ratios.',
        overview:
          'Phase 1 template for resizing images with aspect-ratio lock and quick presets for Open Graph, banners, and social feeds.',
        metaTitle: 'Image Resizer – ToolNova',
        metaDescription: 'Template layout for precise online image resizing inside ToolNova.',
        keywords: ['resize image', 'image dimensions', 'aspect ratio'],
        capabilities: [
          'Automatic aspect-ratio locking',
          'Presets for social media and web banners',
          'Batch multi-size export queue (planned)',
        ],
        inputLabel: 'Source image',
        outputLabel: 'Target dimensions',
      },
    },
  },
  {
    id: 'tool-img-convert',
    categoryId: 'cat-image',
    categorySlug: 'image-tools',
    slug: 'image-format-converter',
    iconName: 'ArrowLeftRight',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-10',
    sortOrder: 3,
    translations: {
      vi: {
        title: 'Chuyển đổi định dạng ảnh',
        shortDescription: 'Chuyển nhanh WebP, AVIF, PNG và JPG.',
        overview:
          'Khung giao diện chuẩn bị cho bộ chuyển đổi định dạng ảnh thế hệ mới phục vụ tối ưu Core Web Vitals.',
        metaTitle: 'Chuyển đổi định dạng ảnh – ToolNova',
        metaDescription: 'Chuyển đổi WebP, AVIF, PNG và JPG – kiến trúc mẫu ToolNova Phase 1.',
        keywords: ['chuyển đổi ảnh', 'png sang webp', 'avif'],
        capabilities: [
          'Hàng đợi nhiều tệp cùng lúc (Phase 2)',
          'Giữ hoặc loại bỏ metadata EXIF',
          'Tự động chọn hồ sơ màu sRGB chuẩn web',
        ],
        inputLabel: 'Tệp ảnh nguồn',
        outputLabel: 'Định dạng đích',
      },
      en: {
        title: 'Image Format Converter',
        shortDescription: 'Convert between WebP, AVIF, PNG, and JPG.',
        overview:
          'Phase 1 template designed for modern web image format conversions targeting fast Core Web Vitals.',
        metaTitle: 'Image Format Converter – ToolNova',
        metaDescription: 'WebP, AVIF, PNG, and JPG format converter layout on ToolNova.',
        keywords: ['image converter', 'png to webp', 'avif'],
        capabilities: [
          'Multi-file queue support (Phase 2)',
          'Optional EXIF metadata stripping',
          'Consistent sRGB web profile output',
        ],
        inputLabel: 'Source files',
        outputLabel: 'Target format',
      },
    },
  },
  {
    id: 'tool-img-bg-remove',
    categoryId: 'cat-image',
    categorySlug: 'image-tools',
    slug: 'background-remover',
    iconName: 'Scissors',
    tier: 'pro',
    status: 'planned',
    isFeatured: true,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-18',
    sortOrder: 4,
    translations: {
      vi: {
        title: 'Tách nền hình ảnh',
        shortDescription: 'Tách nền ảnh sản phẩm, chân dung.',
        overview:
          'Thiết kế khung cho công cụ Pro dự kiến sử dụng mô hình xử lý ảnh chuyên dụng ở giai đoạn sau.',
        metaTitle: 'Tách nền hình ảnh – ToolNova',
        metaDescription: 'Giao diện mẫu công cụ tách nền ảnh gói Pro trên ToolNova.',
        keywords: ['tách nền', 'xóa phông', 'background remover'],
        capabilities: [
          'Xuất PNG nền trong suốt độ phân giải cao',
          'Thay thế nền màu đơn sắc (dự kiến)',
          'Xử lý hàng loạt cho gói Pro',
        ],
        inputLabel: 'Ảnh sản phẩm hoặc chân dung',
        outputLabel: 'Xem trước nền trong suốt',
      },
      en: {
        title: 'Background Remover',
        shortDescription: 'Remove backgrounds from products and portraits.',
        overview:
          'Pro-tier template planned for dedicated server-side background removal pipelines in a future phase.',
        metaTitle: 'Background Remover – ToolNova',
        metaDescription: 'Pro-tier background remover interface template on ToolNova.',
        keywords: ['remove background', 'transparent png', 'product photo'],
        capabilities: [
          'High-resolution transparent PNG export',
          'Solid neutral backdrop replacement (planned)',
          'Batch processing for Pro workspaces',
        ],
        inputLabel: 'Product or portrait image',
        outputLabel: 'Transparent preview',
      },
    },
  },
  {
    id: 'tool-pdf-merge',
    categoryId: 'cat-pdf',
    categorySlug: 'pdf-tools',
    slug: 'pdf-merger',
    iconName: 'FilePlus2',
    tier: 'free',
    status: 'planned',
    isFeatured: true,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-05',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Ghép tệp PDF',
        shortDescription: 'Ghép nhiều file PDF theo thứ tự.',
        overview:
          'Giao diện khung cho thao tác ghép nối PDF có sắp xếp lại danh sách tệp và xem trước số trang.',
        metaTitle: 'Ghép tệp PDF – ToolNova',
        metaDescription: 'Mẫu giao diện ghép nhiều tài liệu PDF thành một tệp trên ToolNova.',
        keywords: ['ghép pdf', 'merge pdf', 'nối file pdf'],
        capabilities: [
          'Kéo thả sắp xếp thứ tự tệp (dự kiến)',
          'Hiển thị tổng số trang và dung lượng',
          'Tùy chọn đặt tên tệp xuất bản',
        ],
        inputLabel: 'Danh sách tệp PDF đầu vào',
        outputLabel: 'Cấu trúc tệp PDF sau khi ghép',
      },
      en: {
        title: 'PDF Merger',
        shortDescription: 'Combine multiple PDFs into one ordered file.',
        overview:
          'Phase 1 interface shell for reordering and combining PDF documents with clear page summaries.',
        metaTitle: 'PDF Merger – ToolNova',
        metaDescription: 'Template layout for merging PDF documents inside ToolNova.',
        keywords: ['merge pdf', 'combine pdf', 'join pdf'],
        capabilities: [
          'Drag-and-drop file ordering (planned)',
          'Combined page count and file size summary',
          'Custom output filename control',
        ],
        inputLabel: 'Input PDF documents',
        outputLabel: 'Merged document layout',
      },
    },
  },
  {
    id: 'tool-pdf-compress',
    categoryId: 'cat-pdf',
    categorySlug: 'pdf-tools',
    slug: 'pdf-compressor',
    iconName: 'FileArchive',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-18',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Nén tài liệu PDF',
        shortDescription: 'Nén gọn file PDF để gửi email nhanh hơn.',
        overview:
          'Mẫu công cụ nén PDF với ba chế độ chất lượng cân bằng giữa dung lượng và độ rõ chữ.',
        metaTitle: 'Nén tài liệu PDF – ToolNova',
        metaDescription: 'Mẫu công cụ nén dung lượng tệp PDF trên ToolNova.',
        keywords: ['nén pdf', 'compress pdf', 'giảm dung lượng pdf'],
        capabilities: [
          'Ba mức nén: Nhẹ, Cân bằng, Tối đa',
          'Giữ nguyên lớp văn bản có thể tìm kiếm',
          'Bảo mật xử lý tự động xóa sau phiên (Phase 2)',
        ],
        inputLabel: 'Tệp PDF cần nén',
        outputLabel: 'Mức nén đề xuất',
      },
      en: {
        title: 'PDF Compressor',
        shortDescription: 'Shrink large PDFs for easy email sharing.',
        overview:
          'Template layout featuring three compression profiles balancing readability and file size.',
        metaTitle: 'PDF Compressor – ToolNova',
        metaDescription: 'PDF compressor layout template in the ToolNova directory.',
        keywords: ['compress pdf', 'reduce pdf size', 'optimize pdf'],
        capabilities: [
          'Three profiles: Light, Balanced, Strong',
          'Preserves searchable text layers',
          'Auto-expiring processing storage (Phase 2)',
        ],
        inputLabel: 'PDF file to compress',
        outputLabel: 'Recommended profile',
      },
    },
  },
  {
    id: 'tool-pdf-split',
    categoryId: 'cat-pdf',
    categorySlug: 'pdf-tools',
    slug: 'pdf-splitter',
    iconName: 'SplitSquareHorizontal',
    tier: 'pro',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-12',
    sortOrder: 3,
    translations: {
      vi: {
        title: 'Tách trang PDF',
        shortDescription: 'Trích xuất khoảng trang hoặc tách lẻ PDF.',
        overview:
          'Giao diện khung cho quy trình chọn khoảng trang PDF linh hoạt dành cho nhóm văn phòng.',
        metaTitle: 'Tách trang PDF – ToolNova',
        metaDescription: 'Mẫu giao diện tách và trích xuất trang PDF trên ToolNova.',
        keywords: ['tách pdf', 'split pdf', 'trích xuất trang'],
        capabilities: [
          'Chọn khoảng trang như 1-3, 5, 8-12',
          'Tách thành nhiều tệp ZIP (dự kiến Pro)',
          'Giữ nguyên bookmark và liên kết nội bộ',
        ],
        inputLabel: 'Tệp PDF nguồn',
        outputLabel: 'Khoảng trang cần tách',
      },
      en: {
        title: 'PDF Splitter',
        shortDescription: 'Extract page ranges or split PDF pages.',
        overview:
          'Interface foundation for extracting custom PDF page ranges cleanly for document teams.',
        metaTitle: 'PDF Splitter – ToolNova',
        metaDescription: 'Template layout for splitting PDF page ranges on ToolNova.',
        keywords: ['split pdf', 'extract pdf pages', 'pdf ranges'],
        capabilities: [
          'Flexible ranges such as 1-3, 5, 8-12',
          'Export split files as ZIP archive (Pro planned)',
          'Preserves bookmarks and internal links',
        ],
        inputLabel: 'Source PDF document',
        outputLabel: 'Selected page ranges',
      },
    },
  },
  {
    id: 'tool-text-counter',
    categoryId: 'cat-text',
    categorySlug: 'text-tools',
    slug: 'word-character-counter',
    iconName: 'AlignLeft',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-10-15',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Đếm từ và ký tự',
        shortDescription: 'Đếm từ, ký tự, câu và thời lượng đọc.',
        overview:
          'Bố cục mẫu cho công cụ phân tích văn bản tiếng Việt và tiếng Anh với chỉ số rõ ràng.',
        metaTitle: 'Đếm từ và ký tự – ToolNova',
        metaDescription: 'Mẫu công cụ đếm từ, ký tự và thời gian đọc trên ToolNova.',
        keywords: ['đếm từ', 'đếm ký tự', 'word counter'],
        capabilities: [
          'Phân tích ký tự có và không có khoảng trắng',
          'Ước tính thời gian đọc bài viết',
          'Kiểm tra độ dài tiêu đề và mô tả SEO',
        ],
        inputLabel: 'Nội dung văn bản',
        outputLabel: 'Thống kê cấu trúc',
      },
      en: {
        title: 'Word & Character Counter',
        shortDescription: 'Count words, characters, and read time.',
        overview:
          'Clean template layout for analyzing Vietnamese and English copy length with structured metrics.',
        metaTitle: 'Word & Character Counter – ToolNova',
        metaDescription: 'Template layout for counting words and characters on ToolNova.',
        keywords: ['word counter', 'character count', 'reading time'],
        capabilities: [
          'Characters with and without spaces',
          'Estimated article reading duration',
          'SEO title and meta description length guide',
        ],
        inputLabel: 'Text input',
        outputLabel: 'Structural breakdown',
      },
    },
  },
  {
    id: 'tool-text-case',
    categoryId: 'cat-text',
    categorySlug: 'text-tools',
    slug: 'case-converter',
    iconName: 'CaseSensitive',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-10-20',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Chuyển đổi kiểu chữ',
        shortDescription: 'Đổi HOA, thường, Title, camelCase, slug.',
        overview:
          'Khung công cụ hỗ trợ chuẩn hóa tiêu đề, biến lập trình và đường dẫn có dấu tiếng Việt.',
        metaTitle: 'Chuyển đổi kiểu chữ – ToolNova',
        metaDescription: 'Mẫu công cụ chuyển đổi kiểu chữ và tạo slug URL trên ToolNova.',
        keywords: ['chuyển kiểu chữ', 'case converter', 'tạo slug'],
        capabilities: [
          'Hỗ trợ Title Case, Sentence case, UPPER, lower',
          'Hỗ trợ camelCase, snake_case, kebab-case',
          'Chuẩn hóa dấu tiếng Việt thành slug sạch',
        ],
        inputLabel: 'Văn bản cần chuyển đổi',
        outputLabel: 'Kiểu chữ đầu ra',
      },
      en: {
        title: 'Case Converter',
        shortDescription: 'Convert Title, UPPER, camelCase, and slugs.',
        overview:
          'Template designed for content editors and developers normalizing headings, identifiers, and slugs.',
        metaTitle: 'Case Converter – ToolNova',
        metaDescription: 'Template layout for converting text case and URL slugs on ToolNova.',
        keywords: ['case converter', 'title case', 'slug generator'],
        capabilities: [
          'Title Case, Sentence case, UPPER, and lower',
          'camelCase, snake_case, and kebab-case modes',
          'Vietnamese diacritic-safe URL slug rules',
        ],
        inputLabel: 'Input text',
        outputLabel: 'Converted format',
      },
    },
  },
  {
    id: 'tool-text-diff',
    categoryId: 'cat-text',
    categorySlug: 'text-tools',
    slug: 'text-diff-checker',
    iconName: 'GitCompare',
    tier: 'pro',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-02',
    sortOrder: 3,
    translations: {
      vi: {
        title: 'So sánh văn bản',
        shortDescription: 'Đối chiếu khác biệt từng dòng văn bản.',
        overview:
          'Mẫu giao diện hai cột rõ ràng phục vụ rà soát hợp đồng, bản dịch và tài liệu kỹ thuật.',
        metaTitle: 'So sánh văn bản – ToolNova',
        metaDescription: 'Mẫu công cụ so sánh sự khác biệt hai văn bản trên ToolNova.',
        keywords: ['so sánh văn bản', 'text diff', 'đối chiếu tài liệu'],
        capabilities: [
          'Xem khác biệt theo từng dòng hoặc từng từ',
          'Bỏ qua khoảng trắng thừa khi đối chiếu',
          'Xuất báo cáo so sánh (dự kiến Pro)',
        ],
        inputLabel: 'Phiên bản gốc',
        outputLabel: 'Phiên bản cập nhật',
      },
      en: {
        title: 'Text Diff Checker',
        shortDescription: 'Compare two text drafts line by line.',
        overview:
          'Two-column template built for reviewing translations, policy updates, and technical drafts.',
        metaTitle: 'Text Diff Checker – ToolNova',
        metaDescription: 'Template layout for comparing document versions on ToolNova.',
        keywords: ['text diff', 'compare text', 'revision checker'],
        capabilities: [
          'Line-level and word-level change highlights',
          'Optional whitespace normalization',
          'Exportable diff reports (Pro planned)',
        ],
        inputLabel: 'Original version',
        outputLabel: 'Updated version',
      },
    },
  },
  {
    id: 'tool-qr-generator',
    categoryId: 'cat-qr',
    categorySlug: 'qr-tools',
    slug: 'qr-code-generator',
    iconName: 'QrCode',
    tier: 'free',
    status: 'planned',
    isFeatured: true,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-08',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Tạo mã QR',
        shortDescription: 'Tạo mã QR cho URL, Wi-Fi và danh thiếp.',
        overview:
          'Mẫu giao diện tạo mã QR sạch sẽ với tùy chọn màu sắc thương hiệu và định dạng xuất SVG/PNG.',
        metaTitle: 'Tạo mã QR – ToolNova',
        metaDescription: 'Mẫu công cụ tạo mã QR cho URL, Wi-Fi và danh thiếp trên ToolNova.',
        keywords: ['tạo mã qr', 'qr generator', 'qr wifi'],
        capabilities: [
          'Nhiều mẫu dữ liệu: URL, Văn bản, Wi-Fi, vCard',
          'Tùy chỉnh màu tương phản và lề an toàn',
          'Xuất PNG và SVG sắc nét (Phase 2)',
        ],
        inputLabel: 'Nội dung mã QR',
        outputLabel: 'Bản xem trước mã QR',
      },
      en: {
        title: 'QR Code Generator',
        shortDescription: 'Create QR codes for URLs, Wi-Fi, and vCards.',
        overview:
          'Phase 1 template for configuring QR payloads, accessible contrast colors, and SVG/PNG exports.',
        metaTitle: 'QR Code Generator – ToolNova',
        metaDescription: 'Template layout for generating custom QR codes on ToolNova.',
        keywords: ['qr code generator', 'wifi qr', 'vcard qr'],
        capabilities: [
          'Payload presets: URL, Text, Wi-Fi, vCard',
          'Accessible contrast and quiet-zone margin controls',
          'Crisp PNG and SVG export (Phase 2)',
        ],
        inputLabel: 'QR payload',
        outputLabel: 'QR preview layout',
      },
    },
  },
  {
    id: 'tool-qr-batch',
    categoryId: 'cat-qr',
    categorySlug: 'qr-tools',
    slug: 'batch-qr-studio',
    iconName: 'LayoutGrid',
    tier: 'pro',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-15',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Tạo mã QR hàng loạt',
        shortDescription: 'Sinh nhiều mã QR từ CSV và xuất ZIP.',
        overview:
          'Khung thiết kế cho đội ngũ vận hành và sự kiện cần tạo mã QR định danh số lượng lớn.',
        metaTitle: 'Tạo mã QR hàng loạt – ToolNova',
        metaDescription: 'Mẫu công cụ tạo mã QR hàng loạt từ CSV gói Pro trên ToolNova.',
        keywords: ['qr hàng loạt', 'csv qr', 'mã qr sự kiện'],
        capabilities: [
          'Nhập dữ liệu từ bảng CSV (dự kiến)',
          'Gắn nhãn mã sản phẩm tự động',
          'Đóng gói tải xuống dạng ZIP',
        ],
        inputLabel: 'Bảng dữ liệu CSV',
        outputLabel: 'Danh sách mã QR dự kiến',
      },
      en: {
        title: 'Batch QR Studio',
        shortDescription: 'Generate labeled QR batches from CSV files.',
        overview:
          'Pro-tier template built for operations and event teams issuing large batches of labeled QR codes.',
        metaTitle: 'Batch QR Studio – ToolNova',
        metaDescription: 'Pro-tier batch QR code studio template on ToolNova.',
        keywords: ['batch qr', 'csv qr codes', 'event badges'],
        capabilities: [
          'CSV table import mapping (planned)',
          'Automatic SKU or label captions',
          'Bundled ZIP download archive',
        ],
        inputLabel: 'CSV dataset',
        outputLabel: 'Batch output queue',
      },
    },
  },
  {
    id: 'tool-calc-percent',
    categoryId: 'cat-calculator',
    categorySlug: 'calculator',
    slug: 'percentage-calculator',
    iconName: 'Percent',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-10-18',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Tính phần trăm nhanh',
        shortDescription: 'Tính tỷ lệ, chiết khấu, VAT và lợi nhuận.',
        overview:
          'Khung giao diện bảng tính số học dùng font số đều (tabular numerals) dễ đối chiếu.',
        metaTitle: 'Tính phần trăm nhanh – ToolNova',
        metaDescription: 'Mẫu công cụ tính phần trăm và chiết khấu trên ToolNova.',
        keywords: ['tính phần trăm', 'chiết khấu', 'biên lợi nhuận'],
        capabilities: [
          'Tính X% của Y và tỷ lệ tăng giảm',
          'Hỗ trợ tính nhanh thuế VAT và giảm giá',
          'Lịch sử phép tính theo phiên (Phase 2)',
        ],
        inputLabel: 'Giá trị đầu vào',
        outputLabel: 'Kết quả dự kiến',
      },
      en: {
        title: 'Percentage Calculator',
        shortDescription: 'Compute discounts, taxes, and percentages.',
        overview:
          'Structured numeric interface shell using tabular numerals for clear financial comparisons.',
        metaTitle: 'Percentage Calculator – ToolNova',
        metaDescription: 'Template layout for percentage and discount calculations on ToolNova.',
        keywords: ['percentage calculator', 'discount', 'margin'],
        capabilities: [
          'X% of Y and relative change formulas',
          'Quick tax and promotional discount modes',
          'Session calculation log (Phase 2)',
        ],
        inputLabel: 'Numeric inputs',
        outputLabel: 'Calculated breakdown',
      },
    },
  },
  {
    id: 'tool-calc-compound',
    categoryId: 'cat-calculator',
    categorySlug: 'calculator',
    slug: 'compound-interest-calculator',
    iconName: 'TrendingUp',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-06',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Tính lãi suất kép',
        shortDescription: 'Mô phỏng tích lũy theo tháng, quý, năm.',
        overview:
          'Bố cục mẫu cho máy tính tài chính cá nhân với bảng dòng tiền theo năm và biểu đồ tăng trưởng.',
        metaTitle: 'Tính lãi suất kép – ToolNova',
        metaDescription: 'Mẫu công cụ mô phỏng lãi suất kép theo kỳ hạn trên ToolNova.',
        keywords: ['lãi suất kép', 'kế hoạch tiết kiệm', 'tài chính cá nhân'],
        capabilities: [
          'Tùy chỉnh vốn gốc và khoản góp định kỳ',
          'Chọn đơn vị VND hoặc USD',
          'Xuất bảng kế hoạch theo từng năm (Phase 2)',
        ],
        inputLabel: 'Tham số tích lũy',
        outputLabel: 'Lộ trình tăng trưởng dự kiến',
      },
      en: {
        title: 'Compound Interest Calculator',
        shortDescription: 'Model savings growth across compounding terms.',
        overview:
          'Financial calculator template prepared for year-by-year amortization tables and growth views.',
        metaTitle: 'Compound Interest Calculator – ToolNova',
        metaDescription: 'Compound interest planning template inside ToolNova.',
        keywords: ['compound interest', 'savings planner', 'finance calculator'],
        capabilities: [
          'Initial principal and recurring contribution fields',
          'VND and USD formatting support',
          'Annual breakdown export (Phase 2)',
        ],
        inputLabel: 'Savings parameters',
        outputLabel: 'Projected schedule',
      },
    },
  },
  {
    id: 'tool-calc-unit',
    categoryId: 'cat-calculator',
    categorySlug: 'calculator',
    slug: 'unit-converter',
    iconName: 'Ruler',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-10-30',
    sortOrder: 3,
    translations: {
      vi: {
        title: 'Quy đổi đơn vị',
        shortDescription: 'Đổi độ dài, khối lượng, nhiệt độ, dữ liệu.',
        overview:
          'Thiết kế tối giản cho nhu cầu tra cứu đơn vị kỹ thuật và đời sống hằng ngày.',
        metaTitle: 'Quy đổi đơn vị – ToolNova',
        metaDescription: 'Mẫu công cụ quy đổi đơn vị đo lường trên ToolNova.',
        keywords: ['quy đổi đơn vị', 'unit converter', 'chuyển đổi độ dài'],
        capabilities: [
          'Hỗ trợ hệ mét và hệ đo lường Anh/Mỹ',
          'Chuyển đổi dung lượng dữ liệu (KB, MB, GB, GiB)',
          'Hiển thị công thức quy đổi rõ ràng',
        ],
        inputLabel: 'Đơn vị nguồn',
        outputLabel: 'Đơn vị đích',
      },
      en: {
        title: 'Unit Converter',
        shortDescription: 'Convert length, mass, temp, and data units.',
        overview:
          'Minimal reference layout for everyday engineering and measurement conversions.',
        metaTitle: 'Unit Converter – ToolNova',
        metaDescription: 'Template layout for converting measurement units on ToolNova.',
        keywords: ['unit converter', 'metric imperial', 'data size'],
        capabilities: [
          'Metric and imperial unit groups',
          'Binary and decimal storage (KB, MB, GB, GiB)',
          'Transparent conversion formula display',
        ],
        inputLabel: 'From unit',
        outputLabel: 'To unit',
      },
    },
  },
  {
    id: 'tool-dev-json',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'json-formatter',
    iconName: 'Braces',
    tier: 'free',
    status: 'active',
    isFeatured: true,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-11-22',
    sortOrder: 1,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Định dạng JSON',
        shortDescription: 'Làm đẹp, thu gọn và sắp xếp khóa JSON cục bộ.',
        overview:
          'Công cụ định dạng JSON xử lý 100% trong trình duyệt: tùy chọn thụt lề 2/4 khoảng trắng hoặc tab, thu gọn (minify), sắp xếp khóa theo bảng chữ cái và báo lỗi cú pháp chính xác theo dòng/cột.',
        metaTitle: 'Định dạng JSON trực tuyến (Beautify & Minify) – ToolNova',
        metaDescription:
          'Làm đẹp, thu gọn và sắp xếp khóa JSON miễn phí ngay trên trình duyệt. Hỗ trợ UTF-8, phát hiện khóa trùng lặp và không gửi dữ liệu lên server.',
        keywords: ['định dạng json', 'json formatter', 'json beautifier', 'minify json'],
        capabilities: [
          'Tùy chọn thụt lề 2/4 spaces hoặc Tab',
          'Thu gọn (Minify) và sắp xếp khóa đệ quy',
          'Báo lỗi cú pháp theo dòng/cột kèm gợi ý',
          'Xử lý cục bộ, không gửi dữ liệu lên máy chủ',
        ],
        inputLabel: 'Dữ liệu JSON thô',
        outputLabel: 'JSON đã định dạng',
      },
      en: {
        title: 'JSON Formatter',
        shortDescription: 'Beautify, minify, and sort JSON keys locally.',
        overview:
          'Client-side JSON formatter running directly in your browser with 2/4-space or tab indentation, minification, recursive alphabetical key sorting, and exact line/column syntax error hints.',
        metaTitle: 'JSON Formatter Online – Beautify & Minify | ToolNova',
        metaDescription:
          'Format, minify, and sort JSON payloads securely in your browser. Full UTF-8 support, duplicate key warnings, and zero server uploads.',
        keywords: ['json formatter', 'prettify json', 'minify json', 'sort json keys'],
        capabilities: [
          '2/4-space or Tab indentation presets',
          'One-click Minify and recursive key sorting',
          'Line/column syntax errors with snippet pointer',
          '100% local processing with no data upload',
        ],
        inputLabel: 'Raw JSON payload',
        outputLabel: 'Formatted JSON',
      },
    },
  },
  {
    id: 'tool-dev-json-validator',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'json-validator',
    iconName: 'ShieldCheck',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: true,
    isNew: true,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-12-30',
    sortOrder: 2,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Kiểm tra JSON',
        shortDescription: 'Xác thực cú pháp, dòng lỗi và khóa trùng lặp.',
        overview:
          'Bộ kiểm tra JSON nghiêm ngặt giúp phát hiện lỗi cú pháp theo vị trí dòng/cột, dấu phẩy thừa, khóa không đặt trong ngoặc kép và cảnh báo các khóa bị trùng trong cùng một đối tượng.',
        metaTitle: 'Kiểm tra cú pháp JSON (JSON Validator) chính xác – ToolNova',
        metaDescription:
          'Xác thực JSON chuẩn RFC 8259 ngay trên trình duyệt: định vị dòng/cột lỗi, thống kê cấu trúc và phát hiện khóa trùng lặp mà không gửi dữ liệu ra ngoài.',
        keywords: ['kiểm tra json', 'json validator', 'báo lỗi json', 'khóa trùng lặp json'],
        capabilities: [
          'Phát hiện lỗi dòng/cột kèm dòng mã trỏ vị trí',
          'Cảnh báo khóa trùng lặp trong cùng object',
          'Gợi ý sửa dấu phẩy thừa và ngoặc đơn',
          'Thống kê kiểu gốc, số khóa, phần tử và độ sâu',
        ],
        inputLabel: 'Chuỗi JSON cần xác thực',
        outputLabel: 'Báo cáo kiểm tra JSON',
      },
      en: {
        title: 'JSON Validator',
        shortDescription: 'Validate RFC 8259 syntax and spot duplicate keys.',
        overview:
          'Strict browser-based JSON validator that pinpoints exact line/column syntax errors, flags trailing commas or single quotes, and scans objects for silent duplicate keys.',
        metaTitle: 'JSON Validator – Line & Duplicate Key Checker | ToolNova',
        metaDescription:
          'Validate JSON syntax locally with exact line/column pointers, trailing-comma hints, duplicate-key warnings, and structural stats.',
        keywords: ['json validator', 'validate json', 'duplicate json keys', 'json lint'],
        capabilities: [
          'Exact line/column error pointer snippet',
          'Silent duplicate-key warning scanner',
          'Trailing comma & single-quote hints',
          'Root type, key, element & depth metrics',
        ],
        inputLabel: 'JSON input to validate',
        outputLabel: 'Validation report',
      },
    },
  },
  {
    id: 'tool-dev-base64',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'base64-encoder',
    iconName: 'Binary',
    tier: 'pro',
    status: 'active',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-11-01',
    sortOrder: 3,
    freeDailyLimit: 10,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Mã hóa Base64',
        shortDescription: 'Mã hóa & giải mã Base64 chuẩn UTF-8 hai chiều.',
        overview:
          'Chuyển đổi nhanh giữa văn bản UTF-8 (hỗ trợ đầy đủ tiếng Việt, emoji) và Base64 chuẩn hoặc URL-safe trực tiếp trên trình duyệt. Bản Free hỗ trợ tối đa 16 KB/lượt, gói Pro mở rộng tới 2 MB.',
        metaTitle: 'Mã hóa & Giải mã Base64 UTF-8 (URL-safe) – ToolNova',
        metaDescription:
          'Chuyển đổi Base64 hai chiều hỗ trợ đầy đủ Unicode tiếng Việt, chế độ URL-safe không padding và xử lý hoàn toàn cục bộ trên trình duyệt.',
        keywords: ['mã hóa base64', 'giải mã base64', 'base64 utf-8', 'base64 url-safe'],
        capabilities: [
          'Hỗ trợ đầy đủ UTF-8 (tiếng Việt, emoji)',
          'Chế độ chuẩn và Base64 URL-safe (-/_)',
          'Đảo chiều Input ↔ Output nhanh chóng',
          'Kiểm soát lỗi ký tự & padding rõ ràng',
        ],
        inputLabel: 'Dữ liệu đầu vào',
        outputLabel: 'Kết quả Base64 / UTF-8',
      },
      en: {
        title: 'Base64 Encode / Decode',
        shortDescription: 'Bidirectional UTF-8 and URL-safe Base64 tool.',
        overview:
          'Encode and decode UTF-8 text (including Vietnamese diacritics and emoji) to standard or URL-safe Base64 right in your browser. Free plan supports up to 16 KB per run; Pro unlocks up to 2 MB.',
        metaTitle: 'Base64 Encoder & Decoder – UTF-8 & URL-safe | ToolNova',
        metaDescription:
          'Encode and decode Base64 strings locally with full UTF-8 support, URL-safe toggle, padding control, and clear validation errors.',
        keywords: ['base64 encoder', 'base64 decoder', 'utf-8 base64', 'url-safe base64'],
        capabilities: [
          'Full UTF-8 safe TextEncoder/TextDecoder',
          'Standard and URL-safe (-/_) modes',
          'One-click swap between input and output',
          'Strict character, length & UTF-8 checks',
        ],
        inputLabel: 'Source text or Base64',
        outputLabel: 'Converted output',
      },
    },
  },
  {
    id: 'tool-dev-url',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'url-encoder',
    iconName: 'Link2',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-12-30',
    sortOrder: 4,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Mã hóa URL',
        shortDescription: 'Encode/Decode URL, tham số và tách query string.',
        overview:
          'Chuyển đổi chuỗi Unicode sang percent-encoding chuẩn RFC 3986 theo chế độ Component hoặc Full URL, kèm công cụ tách & dựng lại query string trực quan.',
        metaTitle: 'Mã hóa & Giải mã URL (Percent-Encoding) – ToolNova',
        metaDescription:
          'URL Encode/Decode trực tuyến hỗ trợ tiếng Việt UTF-8, tùy chọn dấu cộng thành khoảng trắng và phân tích tham số query string ngay trong trình duyệt.',
        keywords: ['mã hóa url', 'url encoder', 'url decoder', 'query string parser'],
        capabilities: [
          'Chế độ Component và Full URL riêng biệt',
          'Tùy chọn đổi dấu + thành khoảng trắng',
          'Phân tích tham số query string dạng bảng',
          'Báo lỗi chuỗi %XX sai định dạng chính xác',
        ],
        inputLabel: 'URL hoặc tham số cần xử lý',
        outputLabel: 'Chuỗi URL sau chuyển đổi',
      },
      en: {
        title: 'URL Encode / Decode',
        shortDescription: 'Encode URLs, decode %XX, and parse query strings.',
        overview:
          'Convert Unicode strings using component (encodeURIComponent) or full-URL (encodeURI) percent-encoding, with built-in query-string parsing and rebuilding.',
        metaTitle: 'URL Encoder & Decoder – Query String Parser | ToolNova',
        metaDescription:
          'Safely encode and decode URLs and query parameters locally with UTF-8 support, plus-as-space decoding, and malformed %XX error detection.',
        keywords: ['url encoder', 'url decoder', 'percent encoding', 'query string parser'],
        capabilities: [
          'Separate Component and Full URL modes',
          'Optional + to space decoding toggle',
          'Structured query-string table parser',
          'Detects malformed %XX byte sequences',
        ],
        inputLabel: 'URL or text input',
        outputLabel: 'Encoded or decoded output',
      },
    },
  },
  {
    id: 'tool-dev-uuid',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'uuid-generator',
    iconName: 'Fingerprint',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: true,
    isNew: true,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-12-30',
    sortOrder: 5,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Tạo mã UUID',
        shortDescription: 'Sinh UUID v4 ngẫu nhiên & v7 theo thời gian (CSPRNG).',
        overview:
          'Tạo hàng loạt mã định danh UUID v4 và RFC 9562 UUID v7 bảo mật bằng Web Crypto API ngay trên thiết bị, tùy chỉnh viết hoa, bỏ dấu gạch ngang, xuất JSON và kèm trình kiểm tra UUID.',
        metaTitle: 'Tạo mã UUID v4 & v7 hàng loạt trực tuyến – ToolNova',
        metaDescription:
          'Sinh UUID v4 và UUID v7 chuẩn RFC 9562 bằng CSPRNG ngay trong trình duyệt. Hỗ trợ định dạng JSON/CSV, sao chép từng mã và kiểm tra phiên bản UUID.',
        keywords: ['tạo uuid', 'uuid generator', 'uuid v4', 'uuid v7'],
        capabilities: [
          'Sinh UUID v4 và UUID v7 (RFC 9562) bảo mật',
          'Tạo hàng loạt (Free: 20, Pro: 200 mã/lượt)',
          'Tùy chọn chữ HOA, bỏ dấu -, ngoặc nhọn, JSON',
          'Kiểm tra tính hợp lệ, phiên bản & variant UUID',
        ],
        inputLabel: 'Tùy chọn sinh UUID',
        outputLabel: 'Danh sách UUID được tạo',
      },
      en: {
        title: 'UUID Generator',
        shortDescription: 'Generate CSPRNG UUID v4 & time-ordered v7 IDs.',
        overview:
          'Create batches of RFC 9562 UUID v4 and time-ordered UUID v7 identifiers directly in your browser using Web Crypto randomness, complete with formatting presets and a UUID inspector.',
        metaTitle: 'UUID Generator Online – v4 & RFC 9562 v7 | ToolNova',
        metaDescription:
          'Generate secure UUID v4 and sortable UUID v7 batches locally. Customize case, hyphens, braces, or JSON arrays and validate existing UUIDs.',
        keywords: ['uuid generator', 'uuid v4', 'uuid v7', 'guid generator'],
        capabilities: [
          'Secure CSPRNG UUID v4 & time-ordered v7',
          'Batch generation (Free: 20, Pro: 200 per run)',
          'Uppercase, compact, braces & JSON formatting',
          'Built-in UUID format, version & variant checker',
        ],
        inputLabel: 'Generation settings',
        outputLabel: 'Generated UUID output',
      },
    },
  },
  {
    id: 'tool-dev-hash',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'hash-generator',
    iconName: 'Hash',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-12-30',
    sortOrder: 6,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Tạo mã băm (Hash)',
        shortDescription: 'Tính MD5, SHA-1, SHA-256, SHA-384, SHA-512 cục bộ.',
        overview:
          'Tạo đồng thời 5 mã băm phổ biến bằng Web Crypto API (SHA) và RFC 1321 (MD5) trực tiếp trong trình duyệt. Có chế độ so khớp checksum và cảnh báo rõ MD5/SHA-1 không dùng cho mật khẩu.',
        metaTitle: 'Tạo mã băm SHA-256, SHA-512 & MD5 trực tuyến – ToolNova',
        metaDescription:
          'Tính toán MD5, SHA-1, SHA-256, SHA-384 và SHA-512 cục bộ bằng Web Crypto API. Hỗ trợ so sánh checksum và bảo vệ dữ liệu tuyệt đối trên trình duyệt.',
        keywords: ['tạo hash', 'hash generator', 'sha-256', 'md5 checksum'],
        capabilities: [
          'Tính đồng thời MD5, SHA-1, SHA-256, SHA-384, SHA-512',
          'Hỗ trợ UTF-8 và định dạng chữ HOA / thường',
          'So khớp checksum tự động với mã kỳ vọng',
          'Cảnh báo bảo mật với thuật toán cũ MD5/SHA-1',
        ],
        inputLabel: 'Văn bản cần băm (hash)',
        outputLabel: 'Bảng mã băm đầu ra',
      },
      en: {
        title: 'Hash Generator',
        shortDescription: 'Compute MD5, SHA-1, SHA-256, SHA-384 & SHA-512.',
        overview:
          'Generate all five standard checksum digests locally via Web Crypto SubtleCrypto (SHA family) and RFC 1321 MD5. Includes instant hash comparison and clear security notes for legacy algorithms.',
        metaTitle: 'Hash Generator – SHA-256, SHA-512 & MD5 | ToolNova',
        metaDescription:
          'Compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512 hashes locally in your browser with UTF-8 support and checksum verification.',
        keywords: ['hash generator', 'sha256 online', 'md5 checksum', 'sha512'],
        capabilities: [
          'Computes MD5, SHA-1, SHA-256, SHA-384 & SHA-512',
          'Lowercase or uppercase hexadecimal output',
          'Built-in expected-hash comparison badge',
          'Legacy warning for MD5 and SHA-1 digests',
        ],
        inputLabel: 'Text input to hash',
        outputLabel: 'Computed hash digests',
      },
    },
  },
  {
    id: 'tool-dev-jwt',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'jwt-inspector',
    iconName: 'KeyRound',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-11-10',
    sortOrder: 7,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Giải mã JWT',
        shortDescription: 'Xem Header, Payload và thời hạn JWT cục bộ.',
        overview:
          'Giải mã nhanh JSON Web Token ngay trong trình duyệt để kiểm tra claims và thời hạn exp/iat/nbf. ToolNova chỉ giải mã để quan sát và KHÔNG xác minh chữ ký số của token.',
        metaTitle: 'Giải mã JWT (JWT Decoder) cục bộ an toàn – ToolNova',
        metaDescription:
          'Giải mã Header và Payload của JWT ngay trên trình duyệt, đổi mốc thời gian iat/exp dễ đọc. Chỉ giải mã hiển thị, không xác minh chữ ký và không gửi token lên server.',
        keywords: ['giải mã jwt', 'jwt decoder', 'xem payload jwt', 'json web token'],
        capabilities: [
          'Tách rõ Header, Payload và Signature thô',
          'Hiển thị mốc thời gian iat, nbf, exp dạng ISO',
          'Cảnh báo rõ KHÔNG xác minh chữ ký token',
          'Hỗ trợ tự động cắt tiền tố Bearer',
        ],
        inputLabel: 'Chuỗi JWT cần giải mã',
        outputLabel: 'Header, Payload & Claims',
      },
      en: {
        title: 'JWT Decoder',
        shortDescription: 'Inspect JWT headers, claims, and expiry locally.',
        overview:
          'Decode JSON Web Tokens directly in your browser to inspect claims and iat/nbf/exp timestamps. ToolNova only decodes token contents and does NOT verify cryptographic signatures.',
        metaTitle: 'JWT Decoder – Local Token Inspector | ToolNova',
        metaDescription:
          'Decode JWT headers and payloads securely inside your browser with readable claim timestamps. Inspection only — signatures are never verified or sent to servers.',
        keywords: ['jwt decoder', 'decode jwt', 'jwt inspector', 'token claims'],
        capabilities: [
          'Separates Header, Payload & raw Signature',
          'Converts iat, nbf & exp to ISO timestamps',
          'Explicit notice: signature is NOT verified',
          'Automatically strips Bearer prefix',
        ],
        inputLabel: 'Encoded JWT token',
        outputLabel: 'Decoded Header & Payload',
      },
    },
  },
  {
    id: 'tool-dev-regex',
    categoryId: 'cat-developer',
    categorySlug: 'developer-tools',
    slug: 'regex-tester',
    iconName: 'Regex',
    tier: 'free',
    status: 'active',
    isFeatured: false,
    isPopular: true,
    isNew: true,
    usageLabel: { vi: 'Hoạt động', en: 'Active' },
    publishedAt: '2026-12-08',
    sortOrder: 8,
    freeDailyLimit: 20,
    proDailyLimit: 500,
    translations: {
      vi: {
        title: 'Kiểm tra Regex',
        shortDescription: 'Thử nghiệm biểu thức, nhóm khớp và thay thế.',
        overview:
          'Kiểm tra biểu thức chính quy JavaScript với cờ g, i, m, s, u, tô sáng kết quả khớp an toàn, bảng capture/named groups, xem trước replace và lớp chặn ReDoS cơ bản.',
        metaTitle: 'Kiểm tra Regex (Regex Tester) & nhóm khớp – ToolNova',
        metaDescription:
          'Thử nghiệm biểu thức chính quy trực tuyến với tô sáng khớp an toàn, capture/named groups, replace preview và bảo vệ chống ReDoS ngay trên trình duyệt.',
        keywords: ['kiểm tra regex', 'regex tester', 'biểu thức chính quy', 'capture groups'],
        capabilities: [
          'Hỗ trợ đầy đủ cờ g, i, m, s, u và replace preview',
          'Tô sáng kết quả khớp an toàn (không dùng innerHTML)',
          'Liệt kê capture groups và named groups',
          'Chặn mẫu lặp lồng nhau gây treo trình duyệt (ReDoS)',
        ],
        inputLabel: 'Biểu thức và chuỗi kiểm thử',
        outputLabel: 'Kết quả khớp Regex',
      },
      en: {
        title: 'Regex Tester',
        shortDescription: 'Test regex patterns, capture groups, and replace.',
        overview:
          'Interactive JavaScript regex workbench with g/i/m/s/u flags, safe JSX match highlighting, capture and named group breakdown, live replacement preview, and ReDoS guards.',
        metaTitle: 'Regex Tester Online – Match Groups & Replace | ToolNova',
        metaDescription:
          'Test regular expressions locally with safe highlighting, capture/named groups, replacement preview, starter presets, and ReDoS protection.',
        keywords: ['regex tester', 'regular expression', 'regex groups', 'regex replace'],
        capabilities: [
          'Supports g, i, m, s, u flags & replace preview',
          'XSS-safe JSX match highlighting',
          'Indexed & named capture group table',
          'Heuristic ReDoS nested-quantifier guard',
        ],
        inputLabel: 'Pattern & sample text',
        outputLabel: 'Matches & group details',
      },
    },
  },
  {
    id: 'tool-ai-summary',
    categoryId: 'cat-ai',
    categorySlug: 'ai-tools',
    slug: 'document-summarizer',
    iconName: 'FileSearch',
    tier: 'pro',
    status: 'planned',
    isFeatured: true,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Dự kiến', en: 'Planned' },
    publishedAt: '2026-12-20',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Tóm tắt tài liệu',
        shortDescription: 'Rút gọn báo cáo thành các ý chính rõ ràng.',
        overview:
          'Khung giao diện dành riêng cho module AI ở giai đoạn tiếp theo. Phase 1 không gọi API AI và không xử lý văn bản thật.',
        metaTitle: 'Tóm tắt tài liệu – ToolNova',
        metaDescription: 'Không gian thiết kế cho công cụ tóm tắt tài liệu trên ToolNova.',
        keywords: ['tóm tắt tài liệu', 'ai tools', 'ghi chú ngắn'],
        capabilities: [
          'Chọn độ dài: Ngắn gọn, Tiêu chuẩn, Chi tiết',
          'Hỗ trợ ngôn ngữ đầu ra VI hoặc EN',
          'Chưa kích hoạt API AI ở Phase 1',
        ],
        inputLabel: 'Nội dung cần tóm tắt',
        outputLabel: 'Khung hiển thị ý chính',
      },
      en: {
        title: 'Document Summarizer',
        shortDescription: 'Condense long reports into key bullet points.',
        overview:
          'Reserved interface template for the future AI module. Phase 1 does not call any AI API or process live content.',
        metaTitle: 'Document Summarizer – ToolNova',
        metaDescription: 'Reserved template for document summarization on ToolNova.',
        keywords: ['document summarizer', 'ai workspace', 'briefing'],
        capabilities: [
          'Length targets: Concise, Standard, Detailed',
          'Output language selection (VI / EN)',
          'AI API integration deferred past Phase 1',
        ],
        inputLabel: 'Document text',
        outputLabel: 'Structured summary shell',
      },
    },
  },
  {
    id: 'tool-ai-translate',
    categoryId: 'cat-ai',
    categorySlug: 'ai-tools',
    slug: 'smart-translator',
    iconName: 'Languages',
    tier: 'pro',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Dự kiến', en: 'Planned' },
    publishedAt: '2026-12-22',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Dịch thuật ngữ cảnh',
        shortDescription: 'Dịch Việt – Anh giữ đúng ngữ cảnh, văn phong.',
        overview:
          'Khung giao diện song song hai cột phục vụ đội ngũ nội dung quốc tế khi module AI được triển khai.',
        metaTitle: 'Dịch thuật ngữ cảnh – ToolNova',
        metaDescription: 'Giao diện mẫu cho công cụ dịch thuật song ngữ trên ToolNova.',
        keywords: ['dịch thuật', 'việt anh', 'bản địa hóa'],
        capabilities: [
          'So sánh song song hai ngôn ngữ VI / EN',
          'Tùy chọn giọng văn trang trọng hoặc thân thiện',
          'Chưa kích hoạt API AI ở Phase 1',
        ],
        inputLabel: 'Văn bản gốc',
        outputLabel: 'Bản dịch đề xuất',
      },
      en: {
        title: 'Contextual Translator',
        shortDescription: 'Translate VI and EN with tone and context.',
        overview:
          'Side-by-side workspace template designed for bilingual teams once the AI backend module ships.',
        metaTitle: 'Contextual Translator – ToolNova',
        metaDescription: 'Reserved template for contextual bilingual translation on ToolNova.',
        keywords: ['translator', 'vietnamese english', 'localization'],
        capabilities: [
          'Side-by-side VI / EN editor columns',
          'Tone presets for formal or casual prose',
          'AI API integration deferred past Phase 1',
        ],
        inputLabel: 'Source copy',
        outputLabel: 'Translated preview shell',
      },
    },
  },
  {
    id: 'tool-prod-pomodoro',
    categoryId: 'cat-productivity',
    categorySlug: 'productivity',
    slug: 'focus-timer',
    iconName: 'Timer',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: true,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-14',
    sortOrder: 1,
    translations: {
      vi: {
        title: 'Bộ đếm tập trung',
        shortDescription: 'Đếm phiên tập trung Pomodoro 25/5 phút.',
        overview:
          'Giao diện tối giản giúp giữ nhịp tập trung khi làm việc trên máy tính và điện thoại.',
        metaTitle: 'Bộ đếm tập trung – ToolNova',
        metaDescription: 'Mẫu giao diện bộ đếm Pomodoro trên ToolNova.',
        keywords: ['pomodoro', 'tập trung', 'quản lý thời gian'],
        capabilities: [
          'Preset 25/5 và 50/10 phút',
          'Nhật ký phiên hoàn thành theo ngày (Phase 2)',
          'Hỗ trợ giao diện tối dễ chịu cho mắt',
        ],
        inputLabel: 'Cấu hình phiên làm việc',
        outputLabel: 'Đồng hồ đếm ngược mẫu',
      },
      en: {
        title: 'Focus Timer',
        shortDescription: 'Run deep-work 25/5 Pomodoro focus timers.',
        overview:
          'Distraction-free timer layout crafted for calm desktop and mobile focus blocks.',
        metaTitle: 'Focus Timer – ToolNova',
        metaDescription: 'Template layout for Pomodoro focus sessions on ToolNova.',
        keywords: ['focus timer', 'pomodoro', 'time management'],
        capabilities: [
          '25/5 and 50/10 minute presets',
          'Daily completed session log (Phase 2)',
          'Calm navy dark theme for low eye strain',
        ],
        inputLabel: 'Session configuration',
        outputLabel: 'Timer frame preview',
      },
    },
  },
  {
    id: 'tool-prod-timezone',
    categoryId: 'cat-productivity',
    categorySlug: 'productivity',
    slug: 'timezone-planner',
    iconName: 'Globe',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: true,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-12-16',
    sortOrder: 2,
    translations: {
      vi: {
        title: 'Lập lịch đa múi giờ',
        shortDescription: 'So sánh giờ làm việc giữa các thành phố.',
        overview:
          'Mẫu công cụ hỗ trợ đội ngũ làm việc quốc tế nhanh chóng chọn khung giờ họp phù hợp.',
        metaTitle: 'Lập lịch đa múi giờ – ToolNova',
        metaDescription: 'Mẫu công cụ so sánh múi giờ quốc tế trên ToolNova.',
        keywords: ['múi giờ', 'time zone', 'họp quốc tế'],
        capabilities: [
          'So sánh song song tối đa 6 thành phố',
          'Đánh dấu khung giờ hành chính trùng nhau',
          'Sao chép lịch họp nhanh (Phase 2)',
        ],
        inputLabel: 'Danh sách múi giờ',
        outputLabel: 'Bảng giờ giao nhau',
      },
      en: {
        title: 'Time Zone Planner',
        shortDescription: 'Compare working hours across global cities.',
        overview:
          'Layout template built for distributed teams finding clean overlapping meeting windows.',
        metaTitle: 'Time Zone Planner – ToolNova',
        metaDescription: 'Template layout for comparing international time zones on ToolNova.',
        keywords: ['time zone', 'meeting planner', 'remote teams'],
        capabilities: [
          'Compare up to 6 cities side by side',
          'Highlight overlapping business hours',
          'Quick meeting time copy (Phase 2)',
        ],
        inputLabel: 'Selected cities',
        outputLabel: 'Overlapping window grid',
      },
    },
  },
  {
    id: 'tool-prod-checklist',
    categoryId: 'cat-productivity',
    categorySlug: 'productivity',
    slug: 'project-checklist',
    iconName: 'CheckSquare',
    tier: 'free',
    status: 'planned',
    isFeatured: false,
    isPopular: false,
    isNew: false,
    usageLabel: { vi: 'Mẫu demo', en: 'Demo entry' },
    publishedAt: '2026-11-26',
    sortOrder: 3,
    translations: {
      vi: {
        title: 'Danh sách kiểm tra dự án',
        shortDescription: 'Tạo checklist bàn giao và kiểm thử dự án.',
        overview:
          'Mẫu quản lý đầu việc gọn gàng với nhóm mục theo giai đoạn và khả năng xuất Markdown.',
        metaTitle: 'Danh sách kiểm tra dự án – ToolNova',
        metaDescription: 'Mẫu công cụ checklist bàn giao dự án trên ToolNova.',
        keywords: ['checklist', 'bàn giao dự án', 'kiểm thử'],
        capabilities: [
          'Mẫu sẵn cho SEO launch và QA release',
          'Phân nhóm đầu việc rõ ràng',
          'Xuất định dạng Markdown (Phase 2)',
        ],
        inputLabel: 'Nhóm mục kiểm tra',
        outputLabel: 'Tiến độ hoàn thiện mẫu',
      },
      en: {
        title: 'Project Checklist',
        shortDescription: 'Track launch checklists and QA handoffs.',
        overview:
          'Structured checklist template with grouped milestones and Markdown export planning.',
        metaTitle: 'Project Checklist – ToolNova',
        metaDescription: 'Template layout for project launch checklists on ToolNova.',
        keywords: ['checklist', 'launch qa', 'project handoff'],
        capabilities: [
          'Starter templates for SEO launch and QA',
          'Grouped milestone sections',
          'Markdown export support (Phase 2)',
        ],
        inputLabel: 'Checklist groups',
        outputLabel: 'Completion preview',
      },
    },
  },
];

export const DEMO_BLOG_POSTS: BlogPostRecord[] = [
  {
    id: 'post-bilingual-architecture',
    slug: 'building-bilingual-saas-architecture',
    categorySlug: 'developer-tools',
    coverImageUrl: '/src/assets/images/blog_developer_architecture_1798362825263.jpg',
    authorName: 'Minh Nguyen',
    authorRole: {
      vi: 'Kiến trúc sư phần mềm',
      en: 'Software Architect',
    },
    readingTimeMinutes: 5,
    publishedAt: '2026-12-18',
    status: 'published',
    content: {
      vi: {
        title: 'Thiết kế nền tảng công cụ song ngữ Việt – Anh mở rộng dài hạn',
        excerpt:
          'Cách tổ chức cấu trúc URL /vi/ và /en/, schema tool_translations và API /api/v1 để sẵn sàng tăng trưởng lên hàng trăm công cụ.',
        metaTitle: 'Thiết kế nền tảng công cụ song ngữ – ToolNova Blog',
        metaDescription:
          'Hướng dẫn kiến trúc cơ sở dữ liệu, API v1 và định tuyến song ngữ Việt – Anh cho nền tảng SaaS.',
        sections: [
          {
            heading: 'Tách biệt nội dung dịch khỏi bảng công cụ gốc',
            paragraphs: [
              'Khi xây dựng website công cụ hướng tới thị trường quốc tế, việc nhồi các cột như title_vi, title_en trực tiếp vào bảng tools sẽ nhanh chóng gây cồng kềnh khi bổ sung ngôn ngữ mới.',
              'Thay vào đó, bảng tool_translations chuẩn hóa theo cặp khóa duy nhất (tool_id, locale) giúp dễ dàng thêm tiếng Nhật, tiếng Hàn hoặc tiếng Pháp mà không phải thay đổi cấu trúc bảng chính.',
            ],
          },
          {
            heading: 'Tiền tố ngôn ngữ rõ ràng cho SEO',
            paragraphs: [
              'Cấu trúc /vi/tools/... và /en/tools/... kết hợp thẻ hreflang và canonical cho phép công cụ tìm kiếm lập chỉ mục độc lập từng phiên bản ngôn ngữ mà không bị trùng lặp nội dung.',
              'Trên giao diện người dùng, việc chuyển đổi sang tiếng Việt tự động ưu tiên font Be Vietnam Pro để hiển thị dấu sắc nét, trong khi bản tiếng Anh sử dụng Inter với tỷ lệ cân đối.',
            ],
          },
        ],
      },
      en: {
        title: 'Architecting a Bilingual Vietnamese & English Tools Platform',
        excerpt:
          'How ToolNova structures /vi/ and /en/ routes, normalized tool_translations tables, and versioned /api/v1 modules for long-term scale.',
        metaTitle: 'Bilingual Tools Platform Architecture – ToolNova Blog',
        metaDescription:
          'Architectural notes on normalized translations, API v1 boundaries, and SEO-friendly bilingual routing.',
        sections: [
          {
            heading: 'Keep translations normalized from the core catalog',
            paragraphs: [
              'Adding columns such as title_vi and title_en directly onto the core tools table slows down future expansion when adding new languages or locale-specific SEO metadata.',
              'Separating translations into tool_translations with a unique (tool_id, locale) constraint keeps queries clean and lets editorial teams localize independently.',
            ],
          },
          {
            heading: 'Explicit locale prefixes for clean SEO',
            paragraphs: [
              'Using /vi/tools/... and /en/tools/... alongside canonical links and hreflang alternates helps search engines index each language cleanly without duplicate signals.',
              'Pairing Be Vietnam Pro for Vietnamese prose with Inter for English ensures diacritics remain crisp and balanced across both light and dark navy themes.',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'post-image-pdf-prep',
    slug: 'preparing-web-images-and-pdf-packets',
    categorySlug: 'image-tools',
    coverImageUrl: '/src/assets/images/blog_image_pdf_guide_1798362823436.jpg',
    authorName: 'Linh Tran',
    authorRole: {
      vi: 'Trưởng nhóm thiết kế sản phẩm',
      en: 'Product Design Lead',
    },
    readingTimeMinutes: 4,
    publishedAt: '2026-12-10',
    status: 'published',
    content: {
      vi: {
        title: 'Nguyên tắc chọn định dạng ảnh và PDF cho website tốc độ cao',
        excerpt:
          'Hiểu rõ khi nào nên dùng WebP, PNG hay JPG và cách giữ tài liệu PDF gọn nhẹ trước khi chia sẻ cho khách hàng.',
        metaTitle: 'Chọn định dạng ảnh và PDF tối ưu – ToolNova Blog',
        metaDescription:
          'Hướng dẫn cơ bản giúp tối ưu hình ảnh và tài liệu PDF gọn nhẹ cho web và email.',
        sections: [
          {
            heading: 'Chọn đúng định dạng cho từng loại ảnh',
            paragraphs: [
              'Ảnh chụp sản phẩm hoặc phong cảnh thường đạt hiệu quả dung lượng tốt nhất với WebP hoặc JPG chất lượng 78–85%. Với biểu tượng phẳng hoặc ảnh cần nền trong suốt, PNG hoặc SVG là lựa chọn phù hợp hơn.',
              'Việc giữ đúng tỷ lệ hiển thị ngay từ khâu xuất ảnh giúp giảm hiện tượng nhảy bố cục (CLS) trên thiết bị di động.',
            ],
          },
          {
            heading: 'Tài liệu PDF gọn nhẹ nhưng vẫn tìm kiếm được',
            paragraphs: [
              'Khi nén PDF, ưu tiên giữ nguyên lớp văn bản vector thay vì chuyển toàn bộ trang sang ảnh bitmap. Điều này đảm bảo người đọc vẫn có thể sao chép nội dung và in ấn rõ nét.',
            ],
          },
        ],
      },
      en: {
        title: 'Practical Guidelines for Web Images and Lean PDF Packets',
        excerpt:
          'Knowing when to choose WebP, PNG, or JPG—and how to keep shared PDF documents crisp without bloating email attachments.',
        metaTitle: 'Web Images and Lean PDF Guide – ToolNova Blog',
        metaDescription:
          'A concise guide to selecting web image formats and preserving text clarity inside compressed PDFs.',
        sections: [
          {
            heading: 'Match the format to the asset',
            paragraphs: [
              'Photography and rich product imagery perform best in WebP or JPG around 78–85% quality. Flat diagrams and assets requiring crisp transparency belong in SVG or PNG.',
              'Matching exported dimensions to container ratios prevents layout shifts on mobile screens and saves bandwidth.',
            ],
          },
          {
            heading: 'Keep PDFs searchable when reducing size',
            paragraphs: [
              'Aim to downsample embedded photos while keeping text as vector layers so readers can still search, select, and print crisp typography.',
            ],
          },
        ],
      },
    },
  },
  {
    id: 'post-calm-saas-workspace',
    slug: 'designing-calm-utility-interfaces',
    categorySlug: 'productivity',
    coverImageUrl: '/src/assets/images/blog_productivity_workflow_1798362825878.jpg',
    authorName: 'David Pham',
    authorRole: {
      vi: 'Kỹ sư Frontend',
      en: 'Frontend Engineer',
    },
    readingTimeMinutes: 6,
    publishedAt: '2026-12-01',
    status: 'published',
    content: {
      vi: {
        title: 'Vì sao công cụ web cần giao diện gọn gàng',
        excerpt:
          'Loại bỏ banner rối mắt, giữ hệ thống khoảng cách nhất quán và hỗ trợ dark mode navy dịu mắt cho phiên làm việc dài.',
        metaTitle: 'Thiết kế giao diện công cụ gọn gàng – ToolNova Blog',
        metaDescription:
          'Tư duy thiết kế hệ thống UI/UX sạch sẽ, ưu tiên tốc độ thao tác và khả năng đọc trên ToolNova.',
        sections: [
          {
            heading: 'Tập trung vào tác vụ thay vì trang trí',
            paragraphs: [
              'Người dùng mở một trang công cụ trực tuyến để hoàn thành công việc nhanh nhất có thể. Mọi thành phần từ thanh tìm kiếm, thẻ công cụ đến nút hành động chính đều phải rõ ràng và dễ quét bằng mắt.',
              'Sử dụng đường viền mảnh, độ tương phản văn bản cao và hạn chế lạm dụng gradient giúp sản phẩm tạo cảm giác tin cậy ngay từ lần truy cập đầu tiên.',
            ],
          },
          {
            heading: 'Hỗ trợ responsive đồng đều từ iPhone đến màn hình lớn',
            paragraphs: [
              'Từ lưới 1–2 cột trên điện thoại đến 3–4 cột trên desktop, mỗi khoảng cách và kích thước nút bấm đều được kiểm soát để thao tác chạm thoải mái mà không tràn ngang.',
            ],
          },
        ],
      },
      en: {
        title: 'Why Modern Utility Platforms Benefit from Calm Interfaces',
        excerpt:
          'Removing visual clutter, maintaining consistent spacing, and pairing crisp light surfaces with a restful navy dark mode.',
        metaTitle: 'Designing Calm Utility Interfaces – ToolNova Blog',
        metaDescription:
          'Principles behind ToolNova’s restrained typography, clear hierarchy, and responsive layout grid.',
        sections: [
          {
            heading: 'Prioritize clarity over decoration',
            paragraphs: [
              'People visit an online utility platform to finish a task quickly. Clear search placement, scannable descriptions, and honest Free/Pro labeling matter far more than flashy gradients.',
              'Hairline borders, consistent card geometry, and accessible contrast establish quiet confidence across every screen.',
            ],
          },
          {
            heading: 'Consistent ergonomics across screen sizes',
            paragraphs: [
              'Scaling smoothly from single-column mobile touch targets to balanced 3–4 column desktop grids keeps browsing fast without horizontal overflow.',
            ],
          },
        ],
      },
    },
  },
];

export const DEMO_FAQS: FaqItem[] = [
  {
    id: 'faq-phase1',
    question: {
      vi: 'Phase 1 đã xử lý tệp trực tiếp chưa?',
      en: 'Does Phase 1 process files yet?',
    },
    answer: {
      vi: 'Chưa. Phase 1 hoàn thiện giao diện, định tuyến /vi/ – /en/, API /api/v1 và schema database. Bộ xử lý tệp và AI ra mắt ở Phase 2.',
      en: 'Not yet. Phase 1 delivers the UI, bilingual /vi/ and /en/ routes, /api/v1 foundation, and SQL schema. Live processing ships in Phase 2.',
    },
  },
  {
    id: 'faq-pricing',
    question: {
      vi: 'Gói Free và Pro khác nhau thế nào?',
      en: 'How do Free and Pro plans differ?',
    },
    answer: {
      vi: 'Free dành cho tiện ích hằng ngày (nén ảnh, ghép PDF, JSON, máy tính). Pro bổ sung xử lý hàng loạt, tệp lớn hơn và AI khi ra mắt.',
      en: 'Free covers everyday utilities (image, PDF, JSON, calculators). Pro adds batch processing, larger limits, and AI workflows at launch.',
    },
  },
  {
    id: 'faq-languages',
    question: {
      vi: 'Chuyển đổi Việt – Anh hoạt động ra sao?',
      en: 'How does VI / EN switching work?',
    },
    answer: {
      vi: 'Mỗi trang có tiền tố /vi/ hoặc /en/ riêng, tự động đồng bộ nội dung, metadata SEO và font chữ (Be Vietnam Pro / Inter).',
      en: 'Every route uses /vi/ or /en/ prefixes, automatically updating copy, SEO metadata, and fonts (Be Vietnam Pro / Inter).',
    },
  },
  {
    id: 'faq-database',
    question: {
      vi: 'Có thay dữ liệu mẫu bằng PostgreSQL được không?',
      en: 'Can I swap demo data for PostgreSQL?',
    },
    answer: {
      vi: 'Có. Migration SQL nằm sẵn trong database/migrations/ cùng tầng service tách biệt để kết nối PostgreSQL hoặc Supabase.',
      en: 'Yes. SQL migrations in database/migrations/ and a decoupled service layer allow a clean swap to PostgreSQL or Supabase.',
    },
  },
];

export const DEMO_USER_PROFILE: DemoUserProfile = {
  id: '00000000-0000-4000-8000-000000000101',
  fullName: 'Nguyen Minh Anh',
  email: 'demo@toolnova.example',
  role: 'admin',
  planTier: 'free',
  preferredLocale: 'vi',
  preferredTheme: 'system',
  createdAt: '2026-10-12',
};

export function getCategoryBySlug(slug: string): CategoryRecord | undefined {
  return DEMO_CATEGORIES.find((cat) => cat.slug === slug);
}

export function getToolBySlug(slug: string): ToolRecord | undefined {
  return DEMO_TOOLS.find((tool) => tool.slug === slug);
}

export function getBlogPostBySlug(slug: string): BlogPostRecord | undefined {
  return DEMO_BLOG_POSTS.find((post) => post.slug === slug);
}
