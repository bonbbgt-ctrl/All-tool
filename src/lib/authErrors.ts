import type { Locale } from '../types';

export function formatAuthError(
  locale: Locale,
  code?: string,
  fallback?: string,
): string {
  const isVi = locale === 'vi';
  switch (code) {
    case 'DATABASE_NOT_CONFIGURED':
      return isVi
        ? 'Cơ sở dữ liệu chưa được cấu hình (thiếu DATABASE_URL). Không thể thực hiện thao tác tài khoản thật.'
        : 'Database is not configured (missing DATABASE_URL). Live account actions are unavailable.';
    case 'EMAIL_NOT_CONFIGURED':
      return isVi
        ? 'Chưa cấu hình SMTP nên hệ thống không thể gửi email thật.'
        : 'SMTP is not configured, so real emails cannot be sent.';
    case 'INVALID_CREDENTIALS':
      return isVi
        ? 'Email hoặc mật khẩu không chính xác.'
        : 'Invalid email or password.';
    case 'ACCOUNT_LOCKED':
      return isVi
        ? 'Tài khoản tạm thời bị khóa do nhập sai mật khẩu nhiều lần. Vui lòng thử lại sau 15 phút.'
        : 'Account temporarily locked after repeated failed sign-in attempts. Please try again in 15 minutes.';
    case 'ACCOUNT_SUSPENDED':
      return isVi
        ? 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ quản trị viên.'
        : 'This account has been suspended. Please contact an administrator.';
    case 'EMAIL_ALREADY_EXISTS':
      return isVi
        ? 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng chức năng quên mật khẩu.'
        : 'An account with this email already exists. Try signing in or resetting your password.';
    case 'INVALID_OR_EXPIRED_TOKEN':
      return isVi
        ? 'Liên kết không hợp lệ, đã sử dụng hoặc đã hết hạn.'
        : 'This link is invalid, has already been used, or has expired.';
    case 'INVALID_CURRENT_PASSWORD':
      return isVi
        ? 'Mật khẩu hiện tại không chính xác.'
        : 'Your current password is incorrect.';
    case 'RATE_LIMITED':
      return isVi
        ? 'Bạn gửi quá nhiều yêu cầu. Vui lòng đợi ít phút rồi thử lại.'
        : 'Too many requests. Please wait a few minutes and try again.';
    case 'CSRF_TOKEN_INVALID':
    case 'CSRF_ORIGIN_MISMATCH':
      return isVi
        ? 'Phiên bảo mật không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang và thử lại.'
        : 'Security token expired or invalid. Please reload the page and try again.';
    case 'UNAUTHENTICATED':
    case 'SESSION_EXPIRED':
    case 'SESSION_INVALID':
      return isVi
        ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
        : 'Your session has expired. Please sign in again.';
    case 'FORBIDDEN':
      return isVi
        ? 'Bạn không có quyền thực hiện thao tác này.'
        : 'You do not have permission to perform this action.';
    case 'CANNOT_DEMOTE_SELF':
      return isVi
        ? 'Super Admin không thể tự gỡ quyền của chính mình.'
        : 'Super admins cannot remove their own super_admin role.';
    case 'CANNOT_REMOVE_LAST_SUPER_ADMIN':
      return isVi
        ? 'Không thể hạ quyền super_admin hoạt động cuối cùng của hệ thống.'
        : 'Cannot demote the last active super_admin account.';
    case 'CANNOT_SUSPEND_SELF':
      return isVi
        ? 'Bạn không thể tự khóa tài khoản của chính mình.'
        : 'You cannot suspend your own account.';
    case 'CANNOT_SUSPEND_LAST_SUPER_ADMIN':
      return isVi
        ? 'Không thể khóa tài khoản super_admin hoạt động cuối cùng.'
        : 'Cannot suspend the last active super_admin account.';
    case 'CATEGORY_IN_USE':
      return isVi
        ? 'Danh mục đang chứa công cụ. Hãy di chuyển hoặc xóa công cụ trước khi xóa danh mục.'
        : 'Move or delete tools in this category before deleting it.';
    case 'SCHEDULED_DATE_REQUIRED':
      return isVi
        ? 'Bài viết lên lịch cần chọn thời gian xuất bản.'
        : 'Scheduled posts require a publish date and time.';
    case 'AVATAR_UPLOAD_NOT_IMPLEMENTED':
      return isVi
        ? 'Tải ảnh đại diện chỉ mới chuẩn bị giao diện & API; xử lý lưu trữ tệp sẽ kích hoạt ở giai đoạn sau.'
        : 'Avatar upload UI & API contract are reserved; file storage and processing are not enabled yet.';
    case 'VALIDATION_ERROR':
      return isVi
        ? 'Thông tin nhập chưa hợp lệ. Vui lòng kiểm tra lại các trường.'
        : 'Please review the highlighted fields and try again.';
    case 'NETWORK_ERROR':
      return isVi
        ? 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'
        : 'Unable to reach the server. Please try again.';
    default:
      return (
        fallback ||
        (isVi
          ? 'Không thể hoàn tất yêu cầu lúc này.'
          : 'The request could not be completed right now.')
      );
  }
}

export function formatPasswordHint(locale: Locale): string {
  return locale === 'vi'
    ? 'Tối thiểu 10 ký tự, gồm chữ hoa, chữ thường và chữ số.'
    : 'At least 10 characters with uppercase, lowercase, and a number.';
}
