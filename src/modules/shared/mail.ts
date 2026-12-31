import nodemailer, { type Transporter } from 'nodemailer';
import type { Locale } from '../../types';
import { logger } from './logger';

export interface EmailSendResult {
  configured: boolean;
  sent: boolean;
  reason?: 'EMAIL_NOT_CONFIGURED' | 'EMAIL_SEND_FAILED';
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export interface SmtpDiagnosticStatus {
  configured: boolean;
  hostSet: boolean;
  port: number;
  secure: boolean;
  authConfigured: boolean;
  fromSet: boolean;
  missingEnv: string[];
}

export interface SmtpVerifyResult {
  configured: boolean;
  verified: boolean;
  reason?: 'EMAIL_NOT_CONFIGURED' | 'SMTP_VERIFY_FAILED';
  errorCode?: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim() ?? '';
  const user = process.env.SMTP_USER?.trim() ?? '';
  const pass = process.env.SMTP_PASS?.trim() ?? '';
  const from = process.env.MAIL_FROM?.trim() ?? '';
  const portRaw = Number(process.env.SMTP_PORT ?? '587');
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? Math.floor(portRaw) : 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (!host || !from) {
    return null;
  }
  return { host, port, secure, user, pass, from };
}

export function getSmtpDiagnosticStatus(): SmtpDiagnosticStatus {
  const host = process.env.SMTP_HOST?.trim() ?? '';
  const user = process.env.SMTP_USER?.trim() ?? '';
  const pass = process.env.SMTP_PASS?.trim() ?? '';
  const from = process.env.MAIL_FROM?.trim() ?? '';
  const portRaw = Number(process.env.SMTP_PORT ?? '587');
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? Math.floor(portRaw) : 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  const missingEnv: string[] = [];
  if (!host) missingEnv.push('SMTP_HOST');
  if (!from) missingEnv.push('MAIL_FROM');
  if (user && !pass) missingEnv.push('SMTP_PASS');
  if (pass && !user) missingEnv.push('SMTP_USER');

  return {
    configured: Boolean(host && from),
    hostSet: Boolean(host),
    port,
    secure,
    authConfigured: Boolean(user && pass),
    fromSet: Boolean(from),
    missingEnv,
  };
}

export function isEmailConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export function sanitizeMailErrorCode(err: unknown): string {
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && /^[A-Z0-9_]{2,40}$/.test(code)) {
    return code;
  }
  return 'SMTP_ERROR';
}

let cachedTransport: { key: string; transporter: Transporter } | null = null;

function getTransporter(cfg: SmtpConfig): Transporter {
  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}:${cfg.pass ? 'auth' : 'noauth'}`;
  if (cachedTransport && cachedTransport.key === key) {
    return cachedTransport.transporter;
  }
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user && cfg.pass ? { user: cfg.user, pass: cfg.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  cachedTransport = { key, transporter };
  return transporter;
}

export function resetMailTransportCache(): void {
  cachedTransport = null;
}

export async function verifySmtpConnection(): Promise<SmtpVerifyResult> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    return { configured: false, verified: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }
  try {
    const transporter = getTransporter(cfg);
    await transporter.verify();
    return { configured: true, verified: true };
  } catch (err) {
    const errorCode = sanitizeMailErrorCode(err);
    logger.error('smtp_verify_failed', { errorCode });
    return { configured: true, verified: false, reason: 'SMTP_VERIFY_FAILED', errorCode };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendMail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  template: string;
}): Promise<EmailSendResult> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    // Intentionally never fake email delivery success when SMTP is not configured.
    logger.warn('email_skipped_not_configured', { template: params.template });
    return { configured: false, sent: false, reason: 'EMAIL_NOT_CONFIGURED' };
  }

  try {
    const transporter = getTransporter(cfg);
    await transporter.sendMail({
      from: cfg.from,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    logger.info('email_sent', { template: params.template });
    return { configured: true, sent: true };
  } catch (err) {
    // Never log raw SMTP errors, recipient URLs, or auth tokens.
    logger.error('email_send_failed', {
      template: params.template,
      errorCode: sanitizeMailErrorCode(err),
    });
    return { configured: true, sent: false, reason: 'EMAIL_SEND_FAILED' };
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  fullName: string;
  locale: Locale;
  verifyUrl: string;
}): Promise<EmailSendResult> {
  const isVi = params.locale === 'vi';
  const subject = isVi
    ? 'Xác minh địa chỉ email ToolNova của bạn'
    : 'Verify your ToolNova email address';
  const safeName = escapeHtml(params.fullName);
  const safeUrl = escapeHtml(params.verifyUrl);

  const text = isVi
    ? `Xin chào ${params.fullName},\n\nVui lòng mở liên kết sau để xác minh email ToolNova (hết hạn sau 24 giờ):\n${params.verifyUrl}\n\nNếu bạn không đăng ký tài khoản này, hãy bỏ qua email.`
    : `Hello ${params.fullName},\n\nPlease open the following link to verify your ToolNova email (expires in 24 hours):\n${params.verifyUrl}\n\nIf you did not create this account, you can ignore this email.`;

  const html = isVi
    ? `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Nhấn vào nút bên dưới để xác minh địa chỉ email tài khoản ToolNova của bạn (liên kết có hiệu lực trong 24 giờ):</p>
        <p style="margin:20px 0"><a href="${safeUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Xác minh email</a></p>
        <p style="font-size:12px;color:#64748b">Nếu bạn không yêu cầu đăng ký tài khoản này, vui lòng bỏ qua email.</p>
      </div>`
    : `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>Click the button below to verify your ToolNova email address (link expires in 24 hours):</p>
        <p style="margin:20px 0"><a href="${safeUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Verify email</a></p>
        <p style="font-size:12px;color:#64748b">If you did not create this account, you can safely ignore this email.</p>
      </div>`;

  return sendMail({ to: params.to, subject, text, html, template: 'email_verification' });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  fullName: string;
  locale: Locale;
  resetUrl: string;
}): Promise<EmailSendResult> {
  const isVi = params.locale === 'vi';
  const subject = isVi
    ? 'Đặt lại mật khẩu tài khoản ToolNova'
    : 'Reset your ToolNova password';
  const safeName = escapeHtml(params.fullName);
  const safeUrl = escapeHtml(params.resetUrl);

  const text = isVi
    ? `Xin chào ${params.fullName},\n\nBạn vừa yêu cầu đặt lại mật khẩu ToolNova. Mở liên kết sau (hết hạn sau 30 phút):\n${params.resetUrl}\n\nNếu không phải bạn thực hiện, hãy bỏ qua email này.`
    : `Hello ${params.fullName},\n\nA password reset was requested for your ToolNova account. Open the following link (expires in 30 minutes):\n${params.resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;

  const html = isVi
    ? `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Nhấn vào nút bên dưới để đặt lại mật khẩu của bạn (liên kết có hiệu lực trong 30 phút và chỉ sử dụng được một lần):</p>
        <p style="margin:20px 0"><a href="${safeUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Đặt lại mật khẩu</a></p>
        <p style="font-size:12px;color:#64748b">Nếu bạn không yêu cầu thao tác này, tài khoản của bạn vẫn an toàn và bạn có thể bỏ qua email.</p>
      </div>`
    : `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>Click the button below to reset your password (this one-time link expires in 30 minutes):</p>
        <p style="margin:20px 0"><a href="${safeUrl}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Reset password</a></p>
        <p style="font-size:12px;color:#64748b">If you did not request this, your account remains safe and you can ignore this email.</p>
      </div>`;

  return sendMail({ to: params.to, subject, text, html, template: 'password_reset' });
}

export async function sendPasswordChangedEmail(params: {
  to: string;
  fullName: string;
  locale: Locale;
}): Promise<EmailSendResult> {
  const isVi = params.locale === 'vi';
  const subject = isVi
    ? 'Mật khẩu ToolNova của bạn vừa được thay đổi'
    : 'Your ToolNova password was changed';
  const safeName = escapeHtml(params.fullName);

  const text = isVi
    ? `Xin chào ${params.fullName},\n\nMật khẩu tài khoản ToolNova của bạn vừa được thay đổi thành công. Các phiên đăng nhập cũ đã được thu hồi.\nNếu không phải bạn thực hiện, hãy đặt lại mật khẩu ngay lập tức.`
    : `Hello ${params.fullName},\n\nYour ToolNova account password was just changed. Previous sessions have been revoked.\nIf you did not perform this change, please reset your password immediately.`;

  const html = isVi
    ? `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Mật khẩu tài khoản ToolNova của bạn vừa được cập nhật thành công và các phiên đăng nhập cũ đã được thu hồi.</p>
        <p style="font-size:12px;color:#64748b">Nếu không phải bạn thực hiện thay đổi này, vui lòng sử dụng chức năng Quên mật khẩu ngay lập tức.</p>
      </div>`
    : `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:520px;margin:0 auto">
        <h2 style="color:#2563EB;margin:0 0 12px">ToolNova</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>Your ToolNova password was updated successfully and previous sessions have been revoked.</p>
        <p style="font-size:12px;color:#64748b">If you did not make this change, please reset your password immediately.</p>
      </div>`;

  return sendMail({ to: params.to, subject, text, html, template: 'password_changed' });
}
