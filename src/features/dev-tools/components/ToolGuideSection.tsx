import { BookOpen, Lightbulb, Play, ShieldAlert } from 'lucide-react';
import { useApp } from '../../../hooks/useAppContext';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import type { DevToolSlug } from '../types';

interface ToolGuideSectionProps {
  slug: DevToolSlug;
  onSelectExample?: (example: DevToolGuideExample) => void;
}

export function ToolGuideSection({ slug, onSelectExample }: ToolGuideSectionProps) {
  const { locale } = useApp();
  const isVi = locale === 'vi';
  const guide = DEV_TOOL_GUIDES[slug];

  return (
    <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Usage Steps & Tips */}
      <div className="tn-surface p-4 sm:p-5 lg:col-span-7">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {isVi ? 'Hướng dẫn sử dụng' : 'How to use'}
          </h2>
        </div>

        <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {guide.steps[locale].map((step, index) => (
            <li key={step} className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-600/10 font-mono text-[11px] font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>{isVi ? 'Mẹo thực tế' : 'Practical tips'}</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {guide.tips[locale].map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-600" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
          <ShieldAlert
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
            aria-hidden="true"
          />
          <p>{guide.securityNote[locale]}</p>
        </div>
      </div>

      {/* Runnable Examples */}
      <div className="tn-surface flex flex-col p-4 sm:p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {isVi ? 'Ví dụ thử nhanh' : 'Runnable examples'}
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isVi ? 'Bấm để nạp vào công cụ' : 'Click to load'}
          </span>
        </div>

        <div className="mt-3 flex flex-1 flex-col gap-3">
          {guide.examples.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => onSelectExample?.(example)}
              className="group flex flex-col rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-500/40 dark:hover:bg-blue-500/5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300">
                  {example.label[locale]}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-blue-600 border border-slate-200 dark:bg-slate-950 dark:text-blue-400 dark:border-slate-700">
                  <Play className="h-2.5 w-2.5" aria-hidden="true" />
                  {isVi ? 'Nạp mẫu' : 'Load'}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                {example.description[locale]}
              </p>
              <pre className="mt-2 max-h-20 overflow-hidden whitespace-pre-wrap break-all rounded border border-slate-200/80 bg-white px-2.5 py-1.5 font-mono text-[10.5px] leading-snug text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                {example.input.slice(0, 160)}
                {example.input.length > 160 ? '…' : ''}
              </pre>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
