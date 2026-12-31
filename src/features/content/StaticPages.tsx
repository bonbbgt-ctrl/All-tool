import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useApp } from '../../hooks/useAppContext';
import { contactFormSchema, type ContactFormInput } from '../../schemas';
import { AppLink } from '../../components/layout/AppLink';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { NoticeBanner } from '../../components/layout/NoticeBanner';
import { PlanCard } from '../../components/layout/PlanCard';
import { Button, buttonClassName } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';

export function PricingPage() {
  const { locale, t, localePath } = useApp();

  const comparison = [
    {
      label: locale === 'vi' ? 'Danh mục công cụ cơ bản' : 'Core utility templates',
      free: locale === 'vi' ? 'Có' : 'Included',
      pro: locale === 'vi' ? 'Có' : 'Included',
    },
    {
      label: locale === 'vi' ? 'Ngôn ngữ VI / EN & Dark mode' : 'VI / EN & Dark mode',
      free: locale === 'vi' ? 'Có' : 'Included',
      pro: locale === 'vi' ? 'Có' : 'Included',
    },
    {
      label: locale === 'vi' ? 'Xử lý tệp hàng loạt' : 'Batch processing',
      free: locale === 'vi' ? 'Giới hạn' : 'Limited',
      pro: locale === 'vi' ? 'Dự kiến Phase 2' : 'Planned Phase 2',
    },
    {
      label: locale === 'vi' ? 'Công cụ AI & tự động hóa' : 'AI & automation modules',
      free: locale === 'vi' ? 'Chưa kích hoạt' : 'Not active',
      pro: locale === 'vi' ? 'Dự kiến Phase 2' : 'Planned Phase 2',
    },
  ];

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.content.pricingTitle },
        ]}
      />
      <h1 className="tn-heading-page">
        {t.content.pricingTitle}
      </h1>
      <p className="tn-subtitle max-w-2xl">
        {t.content.pricingSubtitle}
      </p>

      <NoticeBanner
        title={t.common.phase1NoticeTitle}
        body={
          locale === 'vi'
            ? 'Định hướng gói dịch vụ — chưa kích hoạt thu phí ở Phase 1.'
            : 'Planned tier model — billing is inactive in Phase 1.'
        }
        className="mt-4"
      />

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <PlanCard
          name={t.home.freePlanName}
          audience={t.home.freePlanAudience}
          price={t.home.freePlanPrice}
          period={t.home.freePlanPeriod}
          features={t.home.freePlanFeatures}
          ctaLabel={t.home.freePlanCta}
          ctaHref={localePath('register')}
          headingAs="h2"
          priceTabular
        />
        <PlanCard
          name={t.home.proPlanName}
          audience={t.home.proPlanAudience}
          price={t.home.proPlanPrice}
          period={t.home.proPlanPeriod}
          features={t.home.proPlanFeatures}
          ctaLabel={t.nav.contact}
          ctaHref={localePath('contact')}
          headingAs="h2"
          highlighted
          showSlash
        />
      </div>

      <div className="tn-surface mt-6 min-w-0 overflow-x-auto sm:mt-8">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60">
            <tr>
              <th className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                {locale === 'vi' ? 'Hạng mục' : 'Capability'}
              </th>
              <th className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">Free</th>
              <th className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">Pro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {comparison.map((row) => (
              <tr key={row.label}>
                <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">{row.label}</td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">{row.free}</td>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                  {row.pro}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { locale, t, localePath } = useApp();

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.content.aboutTitle },
        ]}
      />
      <h1 className="tn-heading-page">
        {t.content.aboutTitle}
      </h1>
      <p className="tn-subtitle max-w-2xl">
        {t.content.aboutSubtitle}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-3">
        {[
          {
            title: locale === 'vi' ? 'Rõ ràng & tối giản' : 'Clarity first',
            body:
              locale === 'vi'
                ? 'Tập trung vào khả năng đọc, khoảng cách hợp lý và thao tác nhanh trên mọi thiết bị.'
                : 'Focused typography, consistent spacing, and clean responsive ergonomics.',
          },
          {
            title: locale === 'vi' ? 'Song ngữ từ gốc' : 'Bilingual by design',
            body:
              locale === 'vi'
                ? 'Định tuyến /vi/ và /en/, schema tool_translations và bộ font tối ưu cho từng ngôn ngữ.'
                : 'Explicit /vi/ and /en/ routes, normalized translation tables, and locale-tuned fonts.',
          },
          {
            title: locale === 'vi' ? 'Sẵn sàng mở rộng' : 'Built to scale',
            body:
              locale === 'vi'
                ? 'Backend phân tách theo module dưới /api/v1 và migration SQL sẵn sàng cho PostgreSQL.'
                : 'Modular /api/v1 backend routers and PostgreSQL/Supabase-ready SQL migrations.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="tn-surface p-5"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { locale, t, localePath, pushToast } = useApp();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormInput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { fullName: '', email: '', topic: 'general', message: '' },
  });

  const onSubmit = async (values: ContactFormInput) => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/content/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        throw new Error('Request failed');
      }
      pushToast({
        title:
          locale === 'vi' ? 'Đã xác nhận biểu mẫu liên hệ' : 'Inquiry validated successfully',
        description:
          locale === 'vi'
            ? 'API /api/v1/content/contact đã kiểm tra dữ liệu (chưa gửi email thật ở Phase 1).'
            : 'Validated by /api/v1/content/contact (email dispatch deferred to Phase 2).',
        tone: 'success',
      });
      reset();
    } catch {
      pushToast({
        title: locale === 'vi' ? 'Không thể gửi yêu cầu' : 'Could not validate inquiry',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.content.contactTitle },
        ]}
      />
      <h1 className="tn-heading-page">
        {t.content.contactTitle}
      </h1>
      <p className="tn-subtitle max-w-2xl">
        {t.content.contactSubtitle}
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="tn-surface mt-6 max-w-2xl space-y-5 p-5 sm:p-6"
      >
        <Input
          label={t.account.fullName}
          placeholder="Nguyen Minh Anh"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          type="email"
          label={t.account.email}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Select label={locale === 'vi' ? 'Chủ đề' : 'Topic'} {...register('topic')}>
          <option value="general">{locale === 'vi' ? 'Câu hỏi chung' : 'General question'}</option>
          <option value="tool_request">{locale === 'vi' ? 'Đề xuất công cụ' : 'Tool request'}</option>
          <option value="partnership">{locale === 'vi' ? 'Hợp tác' : 'Partnership'}</option>
          <option value="support">{locale === 'vi' ? 'Hỗ trợ kỹ thuật' : 'Technical support'}</option>
        </Select>
        <Textarea
          label={locale === 'vi' ? 'Nội dung' : 'Message'}
          placeholder={
            locale === 'vi'
              ? 'Mô tả ngắn gọn nhu cầu hoặc đề xuất của bạn...'
              : 'Share your feedback or tool proposal...'
          }
          error={errors.message?.message}
          {...register('message')}
        />
        <Button type="submit" disabled={submitting}>
          {submitting ? t.common.loading : locale === 'vi' ? 'Gửi nội dung' : 'Send inquiry'}
        </Button>
      </form>
    </div>
  );
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { locale, t, localePath } = useApp();
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? t.content.privacyTitle : t.content.termsTitle;
  const subtitle = isPrivacy ? t.content.privacySubtitle : t.content.termsSubtitle;

  const sections = isPrivacy
    ? [
        {
          heading: locale === 'vi' ? '1. Phạm vi dữ liệu trong Phase 1' : '1. Data scope in Phase 1',
          body:
            locale === 'vi'
              ? 'Ở Phase 1, ToolNova không lưu trữ tệp người dùng, không xử lý thanh toán và chỉ lưu tùy chọn giao diện sáng/tối cục bộ trong trình duyệt.'
              : 'During Phase 1, ToolNova does not store uploaded files or process payments. Only theme preference is saved locally in your browser.',
        },
        {
          heading: locale === 'vi' ? '2. Chuẩn bị cho bảo mật dài hạn' : '2. Security readiness',
          body:
            locale === 'vi'
              ? 'Lược đồ cơ sở dữ liệu tách biệt thông tin hồ sơ, vai trò RBAC và tuyệt đối không lưu khóa bí mật phía frontend.'
              : 'The relational schema separates user profiles and RBAC roles, keeping private secrets strictly outside frontend bundles.',
        },
      ]
    : [
        {
          heading: locale === 'vi' ? '1. Mục đích nền tảng' : '1. Platform purpose',
          body:
            locale === 'vi'
              ? 'Phiên bản hiện tại là bản dựng nền tảng giao diện và kiến trúc kỹ thuật của ToolNova. Các tính năng xử lý thật sẽ được thông báo khi phát hành.'
              : 'The current release serves as the Phase 1 UI and architecture foundation of ToolNova. Live processing capabilities will be announced when enabled.',
        },
        {
          heading: locale === 'vi' ? '2. Dữ liệu minh họa' : '2. Structured demo data',
          body:
            locale === 'vi'
              ? 'Danh mục 28 công cụ (8 công cụ lập trình đang hoạt động cục bộ) và bài viết blog mẫu không đại diện cho số liệu người dùng production.'
              : 'The catalog of 28 tools (8 live client-side Developer Tools) and sample blog posts does not represent production user records.',
        },
      ];

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: title },
        ]}
      />
      <div className="max-w-3xl">
        <h1 className="tn-heading-page">{title}</h1>
        <p className="tn-subtitle max-w-2xl">{subtitle}</p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {locale === 'vi' ? 'Cập nhật gần nhất: 2026-12-27' : 'Last updated: 2026-12-27'}
        </p>

        <div className="mt-7 space-y-7 border-t border-slate-200 pt-7 dark:border-slate-800">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {section.heading}
              </h2>
              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t, localePath } = useApp();
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <p className="font-mono text-sm font-semibold text-blue-600 tabular-nums dark:text-blue-400">
        {t.notFound.code}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        {t.notFound.title}
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {t.notFound.body}
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <AppLink href={localePath()} className={buttonClassName({ variant: 'primary' })}>
          {t.notFound.ctaHome}
        </AppLink>
        <AppLink href={localePath('tools')} className={buttonClassName({ variant: 'secondary' })}>
          {t.notFound.ctaTools}
        </AppLink>
      </div>
    </div>
  );
}
