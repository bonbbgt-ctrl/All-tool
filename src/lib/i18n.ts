import type { Locale } from '../types';

export interface TranslationDict {
  brand: string;
  nav: {
    tools: string;
    categories: string;
    pricing: string;
    blog: string;
    signIn: string;
    dashboard: string;
    admin: string;
    about: string;
    contact: string;
  };
  theme: {
    light: string;
    dark: string;
    system: string;
    toggleLabel: string;
  };
  common: {
    free: string;
    pro: string;
    all: string;
    exploreTools: string;
    viewAll: string;
    searchPlaceholder: string;
    searchPlaceholderShort: string;
    searchAction: string;
    clearFilters: string;
    backHome: string;
    backToTools: string;
    backToBlog: string;
    phase1NoticeTitle: string;
    phase1NoticeBody: string;
    plannedLabel: string;
    demoCatalogNote: string;
    readArticle: string;
    minutesRead: string;
    resultsCount: string;
    noResultsTitle: string;
    noResultsBody: string;
    loading: string;
    save: string;
    cancel: string;
    close: string;
    copyLink: string;
    linkCopied: string;
    openMenu: string;
    closeMenu: string;
    switchLanguage: string;
  };
  home: {
    metaTitle: string;
    metaDescription: string;
    heroHeadline: string;
    heroDescription: string;
    heroDescriptionShort: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    popularTitle: string;
    popularSubtitle: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    recentTitle: string;
    recentSubtitle: string;
    featuredTitle: string;
    featuredSubtitle: string;
    plansTitle: string;
    plansSubtitle: string;
    freePlanName: string;
    freePlanAudience: string;
    freePlanPrice: string;
    freePlanPeriod: string;
    freePlanFeatures: string[];
    freePlanCta: string;
    proPlanName: string;
    proPlanAudience: string;
    proPlanPrice: string;
    proPlanPeriod: string;
    proPlanFeatures: string[];
    proPlanCta: string;
    blogTitle: string;
    blogSubtitle: string;
    faqTitle: string;
    faqSubtitle: string;
    finalCtaTitle: string;
    finalCtaBody: string;
    finalCtaButton: string;
  };
  tools: {
    directoryTitle: string;
    directorySubtitle: string;
    allCategories: string;
    tierLabel: string;
    categoryLabel: string;
    sortLabel: string;
    popularTab: string;
    featuredTab: string;
    recentTab: string;
    searchTitle: string;
    searchSubtitle: string;
    relatedTitle: string;
    capabilitiesTitle: string;
    workspacePlaceholderTitle: string;
    workspacePlaceholderBody: string;
    toolNotFoundTitle: string;
    toolNotFoundBody: string;
    categoryNotFoundTitle: string;
    categoryNotFoundBody: string;
  };
  account: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    forgotTitle: string;
    forgotSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
    verifyTitle: string;
    verifySubtitle: string;
    fullName: string;
    email: string;
    password: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    rememberMe: string;
    acceptTerms: string;
    loginAction: string;
    registerAction: string;
    forgotAction: string;
    resetAction: string;
    verifyAction: string;
    resendVerification: string;
    logoutAction: string;
    changePasswordAction: string;
    forgotLink: string;
    noAccount: string;
    haveAccount: string;
    verifiedBadge: string;
    unverifiedBadge: string;
    securityTitle: string;
    securitySubtitle: string;
    avatarTitle: string;
    avatarSubtitle: string;
    dbNotConfiguredTitle: string;
    dbNotConfiguredBody: string;
    emailNotConfiguredTitle: string;
    emailNotConfiguredBody: string;
    dashboardNav: {
      overview: string;
      profile: string;
      settings: string;
      subscription: string;
      adminConsole: string;
    };
    dashboardTitle: string;
    dashboardSubtitle: string;
    profileTitle: string;
    profileSubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    subscriptionTitle: string;
    subscriptionSubtitle: string;
  };
  content: {
    blogTitle: string;
    blogSubtitle: string;
    aboutTitle: string;
    aboutSubtitle: string;
    contactTitle: string;
    contactSubtitle: string;
    privacyTitle: string;
    privacySubtitle: string;
    termsTitle: string;
    termsSubtitle: string;
    pricingTitle: string;
    pricingSubtitle: string;
  };
  admin: {
    title: string;
    subtitle: string;
    backToSite: string;
    nav: {
      overview: string;
      tools: string;
      users: string;
      content: string;
      seo: string;
      settings: string;
    };
  };
  notFound: {
    code: string;
    title: string;
    body: string;
    ctaHome: string;
    ctaTools: string;
  };
  footer: {
    description: string;
    productHeading: string;
    companyHeading: string;
    legalHeading: string;
    accountHeading: string;
    copyright: string;
    phaseNote: string;
  };
}

export const DICT: Record<Locale, TranslationDict> = {
  vi: {
    brand: 'ToolNova',
    nav: {
      tools: 'Công cụ',
      categories: 'Danh mục',
      pricing: 'Bảng giá',
      blog: 'Blog',
      signIn: 'Đăng nhập',
      dashboard: 'Bảng điều khiển',
      admin: 'Quản trị',
      about: 'Giới thiệu',
      contact: 'Liên hệ',
    },
    theme: {
      light: 'Sáng',
      dark: 'Tối',
      system: 'Hệ thống',
      toggleLabel: 'Chuyển chế độ sáng hoặc tối',
    },
    common: {
      free: 'Miễn phí',
      pro: 'Pro',
      all: 'Tất cả',
      exploreTools: 'Khám phá công cụ',
      viewAll: 'Xem tất cả',
      searchPlaceholder: 'Tìm công cụ: nén ảnh, PDF, JSON, mã QR...',
      searchPlaceholderShort: 'Tìm ảnh, PDF, JSON, QR...',
      searchAction: 'Tìm kiếm',
      clearFilters: 'Xóa bộ lọc',
      backHome: 'Về trang chủ',
      backToTools: 'Quay lại danh mục công cụ',
      backToBlog: 'Quay lại Blog',
      phase1NoticeTitle: 'Bản nền tảng Phase 1',
      phase1NoticeBody: 'Giao diện & API khung — xử lý tệp, AI và thanh toán mở ở Phase 2.',
      plannedLabel: 'Giao diện mẫu',
      demoCatalogNote: 'Dữ liệu mẫu chuẩn hóa, sẵn sàng thay bằng PostgreSQL/Supabase.',
      readArticle: 'Đọc bài viết',
      minutesRead: 'phút đọc',
      resultsCount: 'công cụ',
      noResultsTitle: 'Không tìm thấy công cụ phù hợp',
      noResultsBody: 'Thử từ khóa ngắn hơn hoặc xóa bộ lọc danh mục.',
      loading: 'Đang tải...',
      save: 'Lưu thay đổi',
      cancel: 'Hủy',
      close: 'Đóng',
      copyLink: 'Sao chép liên kết',
      linkCopied: 'Đã sao chép liên kết',
      openMenu: 'Mở menu điều hướng',
      closeMenu: 'Đóng menu điều hướng',
      switchLanguage: 'Chuyển ngôn ngữ',
    },
    home: {
      metaTitle: 'ToolNova – Nền tảng công cụ trực tuyến song ngữ Việt – Anh',
      metaDescription:
        'Nền tảng công cụ trực tuyến cho hình ảnh, PDF, văn bản, mã QR, máy tính và lập trình. Hỗ trợ tiếng Việt và tiếng Anh.',
      heroHeadline: 'Công cụ trực tuyến gọn nhẹ cho mỗi ngày',
      heroDescription:
        'Ảnh, PDF, văn bản, mã QR, máy tính và lập trình trong một không gian song ngữ Việt – Anh.',
      heroDescriptionShort:
        'Ảnh, PDF, văn bản, QR, máy tính và lập trình song ngữ Việt – Anh.',
      heroPrimaryCta: 'Khám phá công cụ',
      heroSecondaryCta: 'Xem danh mục',
      popularTitle: 'Công cụ phổ biến',
      popularSubtitle: 'Các tiện ích cốt lõi trong danh mục ToolNova.',
      categoriesTitle: 'Danh mục công cụ',
      categoriesSubtitle: '8 nhóm chức năng chính.',
      recentTitle: 'Mới bổ sung',
      recentSubtitle: 'Cập nhật mới nhất trong danh mục.',
      featuredTitle: 'Công cụ nổi bật',
      featuredSubtitle: 'Các mẫu giao diện tiêu biểu.',
      plansTitle: 'Gói Free và Pro',
      plansSubtitle: 'Định hướng gói dịch vụ. Chưa thu phí ở Phase 1.',
      freePlanName: 'Free',
      freePlanAudience: 'Cá nhân hằng ngày',
      freePlanPrice: '0₫',
      freePlanPeriod: '/ tháng',
      freePlanFeatures: [
        'Đầy đủ công cụ cơ bản',
        'Song ngữ Việt – Anh, Dark mode',
        'Lưu giao diện trên trình duyệt',
        'Không cần thẻ thanh toán',
      ],
      freePlanCta: 'Tạo tài khoản miễn phí',
      proPlanName: 'Pro',
      proPlanAudience: 'Đội ngũ & nâng cao',
      proPlanPrice: 'Dự kiến',
      proPlanPeriod: 'Phase 2',
      proPlanFeatures: [
        'Xử lý tệp hàng loạt, dung lượng lớn',
        'Tự động hóa & AI khi ra mắt',
        'Đồng bộ lịch sử đa thiết bị',
        'Hỗ trợ ưu tiên & nhóm làm việc',
      ],
      proPlanCta: 'Xem chi tiết gói',
      blogTitle: 'Blog ToolNova',
      blogSubtitle: 'Kỹ thuật, thiết kế & quy trình.',
      faqTitle: 'Câu hỏi thường gặp',
      faqSubtitle: 'Giải đáp nhanh về Phase 1.',
      finalCtaTitle: 'Sẵn sàng khám phá ToolNova?',
      finalCtaBody: 'Duyệt 28 công cụ (8 công cụ lập trình đang hoạt động) hoặc xem API /api/v1.',
      finalCtaButton: 'Mở danh mục',
    },
    tools: {
      directoryTitle: 'Danh mục công cụ',
      directorySubtitle: 'Lọc theo danh mục, gói và từ khóa.',
      allCategories: 'Tất cả danh mục',
      tierLabel: 'Gói',
      categoryLabel: 'Danh mục',
      sortLabel: 'Nhóm hiển thị',
      popularTab: 'Phổ biến',
      featuredTab: 'Nổi bật',
      recentTab: 'Mới thêm',
      searchTitle: 'Kết quả tìm kiếm',
      searchSubtitle: 'Tìm không dấu tiếng Việt theo tên và mô tả.',
      relatedTitle: 'Công cụ liên quan',
      capabilitiesTitle: 'Tính năng dự kiến',
      workspacePlaceholderTitle: 'Giao diện mẫu (Phase 1)',
      workspacePlaceholderBody: 'Bố cục hiển thị mẫu — bộ xử lý tệp sẽ kích hoạt ở Phase 2.',
      toolNotFoundTitle: 'Không tìm thấy công cụ',
      toolNotFoundBody: 'Đường dẫn công cụ bạn yêu cầu không tồn tại hoặc đã được thay đổi.',
      categoryNotFoundTitle: 'Không tìm thấy danh mục',
      categoryNotFoundBody: 'Danh mục này không tồn tại trong hệ thống ToolNova.',
    },
    account: {
      loginTitle: 'Đăng nhập ToolNova',
      loginSubtitle: 'Đăng nhập bằng email và mật khẩu qua phiên cookie bảo mật phía server.',
      registerTitle: 'Tạo tài khoản mới',
      registerSubtitle: 'Đăng ký tài khoản ToolNova lưu trữ trực tiếp trên PostgreSQL.',
      forgotTitle: 'Khôi phục mật khẩu',
      forgotSubtitle: 'Nhập địa chỉ email đã đăng ký để nhận liên kết đặt lại mật khẩu.',
      resetTitle: 'Đặt lại mật khẩu',
      resetSubtitle: 'Tạo mật khẩu mới mạnh hơn cho tài khoản ToolNova của bạn.',
      verifyTitle: 'Xác minh email',
      verifySubtitle: 'Xác nhận địa chỉ email để hoàn tất bảo mật tài khoản.',
      fullName: 'Họ và tên',
      email: 'Địa chỉ email',
      password: 'Mật khẩu',
      currentPassword: 'Mật khẩu hiện tại',
      newPassword: 'Mật khẩu mới',
      confirmPassword: 'Xác nhận mật khẩu',
      rememberMe: 'Ghi nhớ phiên đăng nhập',
      acceptTerms: 'Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật',
      loginAction: 'Đăng nhập',
      registerAction: 'Tạo tài khoản',
      forgotAction: 'Gửi hướng dẫn đặt lại',
      resetAction: 'Cập nhật mật khẩu',
      verifyAction: 'Xác minh ngay',
      resendVerification: 'Gửi lại email xác minh',
      logoutAction: 'Đăng xuất',
      changePasswordAction: 'Đổi mật khẩu',
      forgotLink: 'Quên mật khẩu?',
      noAccount: 'Chưa có tài khoản?',
      haveAccount: 'Đã có tài khoản?',
      verifiedBadge: 'Đã xác minh',
      unverifiedBadge: 'Chưa xác minh',
      securityTitle: 'Bảo mật tài khoản',
      securitySubtitle: 'Quản lý xác minh email, mật khẩu, phiên đăng nhập và nhật ký bảo mật.',
      avatarTitle: 'Ảnh đại diện',
      avatarSubtitle: 'Giao diện & API /api/v1/users/me/avatar đã sẵn sàng. Xử lý lưu trữ tệp sẽ kích hoạt ở giai đoạn sau.',
      dbNotConfiguredTitle: 'Cơ sở dữ liệu chưa được cấu hình',
      dbNotConfiguredBody: 'Máy chủ chưa có biến môi trường DATABASE_URL nên chưa thể đăng ký, đăng nhập hoặc lưu tài khoản thật.',
      emailNotConfiguredTitle: 'Chưa cấu hình dịch vụ email (SMTP)',
      emailNotConfiguredBody: 'Hệ thống chưa thiết lập máy chủ SMTP nên không thể gửi email xác minh hoặc đặt lại mật khẩu thật.',
      dashboardNav: {
        overview: 'Tổng quan',
        profile: 'Hồ sơ',
        settings: 'Cài đặt',
        subscription: 'Gói',
        adminConsole: 'Quản trị',
      },
      dashboardTitle: 'Bảng điều khiển người dùng',
      dashboardSubtitle: 'Thông tin tài khoản, trạng thái gói và các công cụ truy cập nhanh.',
      profileTitle: 'Hồ sơ cá nhân',
      profileSubtitle: 'Cập nhật tên hiển thị và ngôn ngữ ưu tiên của tài khoản.',
      settingsTitle: 'Cài đặt & bảo mật',
      settingsSubtitle: 'Quản lý giao diện sáng/tối, ngôn ngữ, mật khẩu và phiên đăng nhập.',
      subscriptionTitle: 'Tổng quan gói dịch vụ',
      subscriptionSubtitle: 'Trạng thái gói hiện tại của tài khoản. Thanh toán chưa kích hoạt.',
    },
    content: {
      blogTitle: 'Blog & Hướng dẫn',
      blogSubtitle: 'Chia sẻ về kiến trúc phần mềm, thiết kế trải nghiệm và quy trình làm việc số.',
      aboutTitle: 'Về ToolNova',
      aboutSubtitle:
        'Xây dựng nền tảng công cụ trực tuyến chuẩn quốc tế, ưu tiên tốc độ, rõ ràng và song ngữ.',
      contactTitle: 'Liên hệ & Đề xuất công cụ',
      contactSubtitle: 'Gửi góp ý hoặc yêu cầu bổ sung tiện ích mới cho lộ trình phát triển.',
      privacyTitle: 'Chính sách bảo mật',
      privacySubtitle: 'Cam kết minh bạch về dữ liệu và quyền riêng tư của người dùng.',
      termsTitle: 'Điều khoản sử dụng',
      termsSubtitle: 'Quy định sử dụng nền tảng ToolNova trong giai đoạn hiện tại và tương lai.',
      pricingTitle: 'Bảng giá & Định hướng gói',
      pricingSubtitle: 'So sánh rõ ràng giữa gói Free và gói Pro dự kiến khi ToolNova phát hành chính thức.',
    },
    admin: {
      title: 'Quản trị ToolNova',
      subtitle: 'Khung giao diện điều hành Phase 1 (dữ liệu cấu trúc mẫu, chưa ghi database).',
      backToSite: 'Về trang người dùng',
      nav: {
        overview: 'Tổng quan',
        tools: 'Quản lý công cụ',
        users: 'Quản lý người dùng',
        content: 'Quản lý nội dung',
        seo: 'Quản lý SEO',
        settings: 'Cài đặt hệ thống',
      },
    },
    notFound: {
      code: '404',
      title: 'Không tìm thấy trang',
      body: 'Trang bạn đang tìm có thể đã bị di chuyển hoặc đường dẫn chưa chính xác.',
      ctaHome: 'Quay về trang chủ',
      ctaTools: 'Xem danh mục công cụ',
    },
    footer: {
      description: 'Nền tảng công cụ trực tuyến song ngữ Việt – Anh, gọn nhẹ và dễ mở rộng.',
      productHeading: 'Sản phẩm',
      companyHeading: 'Thông tin',
      legalHeading: 'Pháp lý',
      accountHeading: 'Tài khoản',
      copyright: '© 2026 ToolNova. Bảo lưu mọi quyền.',
      phaseNote: 'Phase 1 – Nền tảng giao diện & kiến trúc hệ thống.',
    },
  },
  en: {
    brand: 'ToolNova',
    nav: {
      tools: 'Tools',
      categories: 'Categories',
      pricing: 'Pricing',
      blog: 'Blog',
      signIn: 'Sign in',
      dashboard: 'Dashboard',
      admin: 'Admin',
      about: 'About',
      contact: 'Contact',
    },
    theme: {
      light: 'Light',
      dark: 'Dark',
      system: 'System',
      toggleLabel: 'Toggle light or dark mode',
    },
    common: {
      free: 'Free',
      pro: 'Pro',
      all: 'All',
      exploreTools: 'Explore tools',
      viewAll: 'View all',
      searchPlaceholder: 'Search tools: image compressor, PDF, JSON, QR...',
      searchPlaceholderShort: 'Search image, PDF, JSON, QR...',
      searchAction: 'Search',
      clearFilters: 'Clear filters',
      backHome: 'Back home',
      backToTools: 'Back to tools directory',
      backToBlog: 'Back to blog',
      phase1NoticeTitle: 'Phase 1 Foundation',
      phase1NoticeBody: 'UI & API shell — live processing, AI, and billing arrive in Phase 2.',
      plannedLabel: 'Template',
      demoCatalogNote: 'Structured catalog ready to swap with PostgreSQL/Supabase.',
      readArticle: 'Read article',
      minutesRead: 'min read',
      resultsCount: 'tools',
      noResultsTitle: 'No matching tools found',
      noResultsBody: 'Try a shorter keyword or clear active filters.',
      loading: 'Loading...',
      save: 'Save changes',
      cancel: 'Cancel',
      close: 'Close',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      switchLanguage: 'Switch language',
    },
    home: {
      metaTitle: 'ToolNova – Bilingual Online Tools Platform Foundation',
      metaDescription:
        'Clean online tools for image, PDF, text, QR, calculator, developer, AI, and productivity workflows in English and Vietnamese.',
      heroHeadline: 'Clean web tools for everyday work',
      heroDescription:
        'Image, PDF, text, QR, calculator, and developer tools in one bilingual workspace.',
      heroDescriptionShort:
        'Image, PDF, text, QR, calculator, and dev tools in VI & EN.',
      heroPrimaryCta: 'Explore tools',
      heroSecondaryCta: 'Browse categories',
      popularTitle: 'Popular tools',
      popularSubtitle: 'Core utilities prioritized in the ToolNova catalog.',
      categoriesTitle: 'Tool categories',
      categoriesSubtitle: '8 focused groups for daily workflows.',
      recentTitle: 'Recently added',
      recentSubtitle: 'Latest templates added to the catalog.',
      featuredTitle: 'Featured tools',
      featuredSubtitle: 'Representative workspace templates.',
      plansTitle: 'Free and Pro plans',
      plansSubtitle: 'Planned tier structure. Billing is inactive in Phase 1.',
      freePlanName: 'Free',
      freePlanAudience: 'For everyday individual use',
      freePlanPrice: '$0',
      freePlanPeriod: '/ month',
      freePlanFeatures: [
        'Full access to core tools',
        'VI / EN & dark navy theme',
        'Saved browser preferences',
        'No credit card required',
      ],
      freePlanCta: 'Create free account',
      proPlanName: 'Pro',
      proPlanAudience: 'For teams and heavy workflows',
      proPlanPrice: 'Planned',
      proPlanPeriod: 'Phase 2',
      proPlanFeatures: [
        'Batch workflows & larger uploads',
        'AI and automation at launch',
        'Cross-device history sync',
        'Priority support & teams',
      ],
      proPlanCta: 'View plan details',
      blogTitle: 'ToolNova blog',
      blogSubtitle: 'Architecture, calm UI design, and file workflows.',
      faqTitle: 'Frequently asked questions',
      faqSubtitle: 'Quick answers about Phase 1 scope and scale.',
      finalCtaTitle: 'Ready to explore ToolNova?',
      finalCtaBody: 'Browse 28 tools (8 live Developer Tools) or inspect the /api/v1 layout.',
      finalCtaButton: 'Open directory',
    },
    tools: {
      directoryTitle: 'Tools directory',
      directorySubtitle: '8 utility groups with category, tier, and instant search filters.',
      allCategories: 'All categories',
      tierLabel: 'Tier',
      categoryLabel: 'Category',
      sortLabel: 'View filter',
      popularTab: 'Popular',
      featuredTab: 'Featured',
      recentTab: 'Recent',
      searchTitle: 'Search results',
      searchSubtitle: 'Matches titles, descriptions, slugs, and keywords in VI & EN.',
      relatedTitle: 'Related tools',
      capabilitiesTitle: 'Planned capabilities',
      workspacePlaceholderTitle: 'Template view (Phase 1)',
      workspacePlaceholderBody: 'Structured layout preview — processing engines launch in Phase 2.',
      toolNotFoundTitle: 'Tool not found',
      toolNotFoundBody: 'The requested tool slug does not exist in the ToolNova catalog.',
      categoryNotFoundTitle: 'Category not found',
      categoryNotFoundBody: 'This category does not exist in the ToolNova directory.',
    },
    account: {
      loginTitle: 'Sign in to ToolNova',
      loginSubtitle: 'Sign in with your email and password using secure server-side HttpOnly sessions.',
      registerTitle: 'Create an account',
      registerSubtitle: 'Create a real ToolNova account stored in PostgreSQL.',
      forgotTitle: 'Reset your password',
      forgotSubtitle: 'Enter your registered email address to request a password reset link.',
      resetTitle: 'Set a new password',
      resetSubtitle: 'Choose a strong new password for your ToolNova account.',
      verifyTitle: 'Verify your email',
      verifySubtitle: 'Confirm your email address to complete account security setup.',
      fullName: 'Full name',
      email: 'Email address',
      password: 'Password',
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmPassword: 'Confirm password',
      rememberMe: 'Keep me signed in',
      acceptTerms: 'I agree to the Terms of Service and Privacy Policy',
      loginAction: 'Sign in',
      registerAction: 'Create account',
      forgotAction: 'Send reset instructions',
      resetAction: 'Update password',
      verifyAction: 'Verify email now',
      resendVerification: 'Resend verification email',
      logoutAction: 'Sign out',
      changePasswordAction: 'Change password',
      forgotLink: 'Forgot password?',
      noAccount: 'Need an account?',
      haveAccount: 'Already have an account?',
      verifiedBadge: 'Verified',
      unverifiedBadge: 'Unverified',
      securityTitle: 'Account security',
      securitySubtitle: 'Manage email verification, password updates, active sessions, and security history.',
      avatarTitle: 'Profile avatar',
      avatarSubtitle: 'UI and /api/v1/users/me/avatar API contract are prepared. File storage and processing are not enabled yet.',
      dbNotConfiguredTitle: 'Database not configured',
      dbNotConfiguredBody: 'DATABASE_URL is not set on this server, so real registration, sign-in, and account persistence are currently unavailable.',
      emailNotConfiguredTitle: 'Email delivery (SMTP) not configured',
      emailNotConfiguredBody: 'SMTP environment variables are missing, so real verification and password reset emails cannot be sent yet.',
      dashboardNav: {
        overview: 'Overview',
        profile: 'Profile',
        settings: 'Settings',
        subscription: 'Subscription',
        adminConsole: 'Admin console',
      },
      dashboardTitle: 'User dashboard',
      dashboardSubtitle: 'Your account summary, active plan status, and quick-access tools.',
      profileTitle: 'Profile',
      profileSubtitle: 'Update your display name and preferred language.',
      settingsTitle: 'Settings & security',
      settingsSubtitle: 'Configure theme, language, password, and active sessions.',
      subscriptionTitle: 'Subscription overview',
      subscriptionSubtitle: 'Your current account plan status. Billing checkout is not active yet.',
    },
    content: {
      blogTitle: 'Blog & Guides',
      blogSubtitle: 'Articles on software architecture, calm interface design, and digital workflows.',
      aboutTitle: 'About ToolNova',
      aboutSubtitle:
        'Building a clear, fast, bilingual online utility platform designed for long-term growth.',
      contactTitle: 'Contact & Tool Requests',
      contactSubtitle: 'Share feedback or propose a utility for future ToolNova releases.',
      privacyTitle: 'Privacy Policy',
      privacySubtitle: 'Clear commitments on user privacy and data handling.',
      termsTitle: 'Terms of Service',
      termsSubtitle: 'Guidelines covering current Phase 1 foundation access and future releases.',
      pricingTitle: 'Pricing & Plan Overview',
      pricingSubtitle: 'Compare the Free tier and planned Pro capabilities for ToolNova.',
    },
    admin: {
      title: 'ToolNova Admin',
      subtitle: 'Phase 1 admin console shell backed by structured demo catalog data.',
      backToSite: 'Back to site',
      nav: {
        overview: 'Overview',
        tools: 'Tools management',
        users: 'Users management',
        content: 'Content management',
        seo: 'SEO management',
        settings: 'System settings',
      },
    },
    notFound: {
      code: '404',
      title: 'Page not found',
      body: 'The page you are looking for may have moved or the URL may be incorrect.',
      ctaHome: 'Return home',
      ctaTools: 'Browse tools',
    },
    footer: {
      description: 'Bilingual Vietnamese & English online tools, built clean and ready to scale.',
      productHeading: 'Product',
      companyHeading: 'Company',
      legalHeading: 'Legal',
      accountHeading: 'Account',
      copyright: '© 2026 ToolNova. All rights reserved.',
      phaseNote: 'Phase 1 – Foundation UI & architecture.',
    },
  },
};
