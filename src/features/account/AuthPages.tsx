import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, MailWarning } from 'lucide-react';
import { z } from 'zod';
import {
  forgotPasswordSchema,
  loginSchema,
  passwordPolicySchema,
  registerSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
} from '../../schemas';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError, formatPasswordHint } from '../../lib/authErrors';
import type { AuthUser } from '../../types';
import { AppLink } from '../../components/layout/AppLink';
import { NoticeBanner } from '../../components/layout/NoticeBanner';
import { Button, buttonClassName } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

function StatusAlert({
  tone,
  title,
  body,
}: {
  tone: 'error' | 'success' | 'warning';
  title?: string;
  body: string;
}) {
  const styles =
    tone === 'error'
      ? 'border-red-200 bg-red-50/80 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
      : tone === 'success'
        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
        : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200';
  const Icon =
    tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : MailWarning;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed ${styles}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <p>{body}</p>
      </div>
    </div>
  );
}

function AuthShell({
  title,
  subtitle,
  children,
  footer,
  showEmailNotice = false,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  showEmailNotice?: boolean;
}) {
  const { t } = useApp();
  const { databaseConfigured, emailConfigured, loading } = useAuth();

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-md flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="tn-surface p-5 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {subtitle}
        </p>

        {!loading && !databaseConfigured ? (
          <NoticeBanner
            title={t.account.dbNotConfiguredTitle}
            body={t.account.dbNotConfiguredBody}
            className="mt-5"
          />
        ) : null}

        {!loading && databaseConfigured && showEmailNotice && !emailConfigured ? (
          <NoticeBanner
            title={t.account.emailNotConfiguredTitle}
            body={t.account.emailNotConfiguredBody}
            className="mt-4"
          />
        ) : null}

        <div className="mt-6">{children}</div>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          {footer}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { t, locale, localePath, pushToast, navigate } = useApp();
  const { apiFetch, applyAuthenticatedUser } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await apiFetch<{
        user: AuthUser;
        csrfToken: string;
        emailVerificationRequired: boolean;
      }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      if (!result.ok || !result.data) {
        setFormError(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }

      applyAuthenticatedUser(result.data.user, result.data.csrfToken);
      pushToast({
        title: locale === 'vi' ? 'Đăng nhập thành công' : 'Signed in',
        description: result.data.emailVerificationRequired
          ? locale === 'vi'
            ? 'Email của bạn chưa được xác minh. Kiểm tra mục Cài đặt & bảo mật.'
            : 'Your email is not verified yet. Check Settings & security.'
          : undefined,
        tone: 'success',
      });
      navigate(localePath('dashboard'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t.account.loginTitle}
      subtitle={t.account.loginSubtitle}
      footer={
        <>
          {t.account.noAccount}{' '}
          <AppLink
            href={localePath('register')}
            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {t.account.registerAction}
          </AppLink>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError ? <StatusAlert tone="error" body={formError} /> : null}
        <Input
          type="email"
          autoComplete="email"
          label={t.account.email}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          type="password"
          autoComplete="current-password"
          label={t.account.password}
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" className="tn-checkbox" {...register('rememberMe')} />
            {t.account.rememberMe}
          </label>
          <AppLink
            href={localePath('forgot-password')}
            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {t.account.forgotLink}
          </AppLink>
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={submitting}>
          {submitting ? t.common.loading : t.account.loginAction}
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t, locale, localePath } = useApp();
  const { apiFetch } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    email: string;
    emailVerificationSent: boolean;
    emailConfigured: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: true,
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await apiFetch<{
        user: AuthUser;
        emailVerificationSent: boolean;
        emailConfigured: boolean;
      }>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...values, preferredLocale: locale }),
      });

      if (!result.ok || !result.data) {
        setFormError(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }

      setCreatedResult({
        email: result.data.user.email,
        emailVerificationSent: result.data.emailVerificationSent,
        emailConfigured: result.data.emailConfigured,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t.account.registerTitle}
      subtitle={t.account.registerSubtitle}
      showEmailNotice
      footer={
        <>
          {t.account.haveAccount}{' '}
          <AppLink
            href={localePath('login')}
            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {t.account.loginAction}
          </AppLink>
        </>
      }
    >
      {createdResult ? (
        <div className="space-y-4">
          <StatusAlert
            tone={createdResult.emailVerificationSent ? 'success' : 'warning'}
            title={
              locale === 'vi' ? 'Đã tạo tài khoản' : 'Account created'
            }
            body={
              createdResult.emailVerificationSent
                ? locale === 'vi'
                  ? `Tài khoản ${createdResult.email} đã được tạo và email xác minh đã được gửi. Vui lòng kiểm tra hộp thư.`
                  : `Account ${createdResult.email} was created and a verification email was sent. Please check your inbox.`
                : locale === 'vi'
                  ? `Tài khoản ${createdResult.email} đã được tạo nhưng SMTP chưa cấu hình nên chưa gửi được email xác minh.`
                  : `Account ${createdResult.email} was created, but SMTP is not configured so no verification email was sent.`
            }
          />
          <AppLink
            href={localePath('login')}
            className={buttonClassName({ variant: 'primary', size: 'lg', className: 'w-full' })}
          >
            {t.account.loginAction}
          </AppLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError ? <StatusAlert tone="error" body={formError} /> : null}
          <Input
            autoComplete="name"
            label={t.account.fullName}
            placeholder="Nguyen Minh Anh"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            type="email"
            autoComplete="email"
            label={t.account.email}
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.password}
            placeholder="••••••••••"
            helper={formatPasswordHint(locale)}
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.confirmPassword}
            placeholder="••••••••••"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <div className="space-y-1">
            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" className="tn-checkbox mt-0.5" {...register('acceptTerms')} />
              <span>{t.account.acceptTerms}</span>
            </label>
            {errors.acceptTerms ? (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {errors.acceptTerms.message}
              </p>
            ) : null}
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? t.common.loading : t.account.registerAction}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { t, locale, localePath } = useApp();
  const { apiFetch } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [responseState, setResponseState] = useState<{
    emailConfigured: boolean;
    emailSent: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setFormError(null);
    setResponseState(null);
    setSubmitting(true);
    try {
      const result = await apiFetch<{
        accepted: boolean;
        emailConfigured: boolean;
        emailSent: boolean;
      }>('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      if (!result.ok || !result.data) {
        setFormError(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }

      setResponseState({
        emailConfigured: result.data.emailConfigured,
        emailSent: result.data.emailSent,
      });
      reset();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t.account.forgotTitle}
      subtitle={t.account.forgotSubtitle}
      showEmailNotice
      footer={
        <AppLink
          href={localePath('login')}
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          {t.account.loginAction}
        </AppLink>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError ? <StatusAlert tone="error" body={formError} /> : null}
        {responseState ? (
          <StatusAlert
            tone={responseState.emailConfigured ? 'success' : 'warning'}
            body={
              responseState.emailConfigured
                ? locale === 'vi'
                  ? 'Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.'
                  : 'If an account matches that email, a password reset link has been sent.'
                : locale === 'vi'
                  ? 'Yêu cầu đã được ghi nhận nhưng máy chủ chưa cấu hình SMTP nên không thể gửi email thật.'
                  : 'Request received, but SMTP is not configured on this server so no email was sent.'
            }
          />
        ) : null}
        <Input
          type="email"
          autoComplete="email"
          label={t.account.email}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" className="w-full" size="lg" disabled={submitting}>
          {submitting ? t.common.loading : t.account.forgotAction}
        </Button>
      </form>
    </AuthShell>
  );
}

const resetPasswordFormSchema = z
  .object({
    token: z.string().trim().min(16, 'Invalid reset token'),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;

export function ResetPasswordPage({ token }: { token: string }) {
  const { t, locale, localePath } = useApp();
  const { apiFetch } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { token, newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    setValue('token', token);
  }, [token, setValue]);

  const onSubmit = async (values: ResetPasswordFormInput) => {
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await apiFetch<{ passwordReset: boolean }>('/api/v1/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: values.token,
          newPassword: values.newPassword,
          confirmPassword: values.confirmPassword,
        }),
      });

      if (!result.ok) {
        setFormError(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }

      setCompleted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t.account.resetTitle}
      subtitle={t.account.resetSubtitle}
      footer={
        <AppLink
          href={localePath('login')}
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          {t.account.loginAction}
        </AppLink>
      }
    >
      {completed ? (
        <div className="space-y-4">
          <StatusAlert
            tone="success"
            body={
              locale === 'vi'
                ? 'Mật khẩu đã được đặt lại và tất cả phiên đăng nhập cũ đã bị thu hồi.'
                : 'Your password has been reset and all previous sessions were revoked.'
            }
          />
          <AppLink
            href={localePath('login')}
            className={buttonClassName({ variant: 'primary', size: 'lg', className: 'w-full' })}
          >
            {t.account.loginAction}
          </AppLink>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError ? <StatusAlert tone="error" body={formError} /> : null}
          {!token ? (
            <StatusAlert
              tone="warning"
              body={
                locale === 'vi'
                  ? 'Thiếu mã xác thực trong liên kết. Mở lại liên kết từ email hoặc yêu cầu liên kết mới.'
                  : 'Reset token is missing from the link. Open the link from your email or request a new one.'
              }
            />
          ) : null}
          <Input
            type="text"
            label={locale === 'vi' ? 'Mã đặt lại' : 'Reset token'}
            placeholder="token..."
            error={errors.token?.message}
            {...register('token')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.newPassword}
            placeholder="••••••••••"
            helper={formatPasswordHint(locale)}
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.confirmPassword}
            placeholder="••••••••••"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? t.common.loading : t.account.resetAction}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage({ token }: { token: string }) {
  const { t, locale, localePath } = useApp();
  const { apiFetch, refreshSession } = useAuth();
  const [tokenInput, setTokenInput] = useState(token);
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const runVerify = async (rawToken: string) => {
    const cleaned = rawToken.trim();
    if (!cleaned) {
      setStatus('error');
      setMessage(
        locale === 'vi'
          ? 'Vui lòng cung cấp mã xác minh email từ liên kết.'
          : 'Please provide the verification token from your email link.',
      );
      return;
    }

    setStatus('verifying');
    setMessage(null);
    const result = await apiFetch<{ verified: boolean; email: string }>(
      '/api/v1/auth/verify-email',
      {
        method: 'POST',
        body: JSON.stringify({ token: cleaned }),
      },
    );

    if (!result.ok || !result.data) {
      setStatus('error');
      setMessage(formatAuthError(locale, result.error?.code, result.error?.message));
      return;
    }

    setStatus('success');
    setMessage(
      locale === 'vi'
        ? `Email ${result.data.email} đã được xác minh thành công.`
        : `Email ${result.data.email} has been verified successfully.`,
    );
    void refreshSession();
  };

  useEffect(() => {
    setTokenInput(token);
    if (token.trim().length >= 16) {
      void runVerify(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthShell
      title={t.account.verifyTitle}
      subtitle={t.account.verifySubtitle}
      footer={
        <AppLink
          href={localePath('login')}
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          {t.account.loginAction}
        </AppLink>
      }
    >
      <div className="space-y-4">
        {status === 'success' && message ? (
          <>
            <StatusAlert tone="success" body={message} />
            <AppLink
              href={localePath('dashboard')}
              className={buttonClassName({ variant: 'primary', size: 'lg', className: 'w-full' })}
            >
              {t.nav.dashboard}
            </AppLink>
          </>
        ) : (
          <>
            {status === 'error' && message ? <StatusAlert tone="error" body={message} /> : null}
            <Input
              label={locale === 'vi' ? 'Mã xác minh' : 'Verification token'}
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              placeholder="token..."
            />
            <Button
              type="button"
              className="w-full"
              size="lg"
              disabled={status === 'verifying'}
              onClick={() => void runVerify(tokenInput)}
            >
              {status === 'verifying' ? t.common.loading : t.account.verifyAction}
            </Button>
          </>
        )}
      </div>
    </AuthShell>
  );
}
