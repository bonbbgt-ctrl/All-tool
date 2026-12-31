import { useCallback, useState } from 'react';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { validateJson, type JsonValidationOutput } from '../engine/json';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const VALID_SAMPLE = DEV_TOOL_GUIDES['json-validator'].examples[0].input;
const INVALID_SAMPLE = DEV_TOOL_GUIDES['json-validator'].examples[1].input;

export default function JsonValidatorTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('json-validator', tool);

  const [input, setInput] = useState(VALID_SAMPLE);
  const [report, setReport] = useState<JsonValidationOutput | null>(null);
  const [invalidError, setInvalidError] = useState<{
    message: string;
    line?: number;
    column?: number;
    snippet?: string;
  } | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);

  const runValidate = useCallback(
    async (sourceOverride?: string) => {
      const target = sourceOverride ?? input;
      setStatus({
        tone: 'loading',
        message: isVi ? 'Đang kiểm tra cú pháp JSON...' : 'Validating JSON syntax...',
      });

      const result = validateJson(target, { maxInputBytes: limits.maxInputBytes });
      setDurationMs(result.durationMs);

      const track = await trackUsage('validate', result.ok ? 'succeeded' : 'failed', result.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setReport(null);
        setInvalidError({
          message: result.error.message[locale],
          line: result.error.line,
          column: result.error.column,
          snippet: result.error.snippet,
        });
        setStatus({
          tone: 'error',
          message: result.error.message[locale],
          snippet: result.error.snippet,
        });
        return;
      }

      setInvalidError(null);
      setReport(result.data);

      if (result.warnings && result.warnings.length > 0) {
        setStatus({
          tone: 'warning',
          message: result.warnings.map((w) => w[locale]).join(' '),
        });
      } else {
        setStatus({
          tone: 'success',
          message: isVi
            ? `JSON hợp lệ theo chuẩn RFC 8259 (${result.data.stats.keys} khóa, độ sâu ${result.data.stats.maxDepth}).`
            : `Valid RFC 8259 JSON (${result.data.stats.keys} keys, depth ${result.data.stats.maxDepth}).`,
        });
      }
    },
    [input, isVi, limits.maxInputBytes, locale, trackUsage],
  );

  const handleCopy = async () => {
    const text = report?.formattedPreview ?? '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      pushToast({
        title: isVi ? 'Đã sao chép bản xem trước JSON' : 'Copied formatted JSON preview',
        tone: 'success',
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast({
        title: isVi ? 'Không thể sao chép tự động' : 'Clipboard unavailable',
        tone: 'warning',
      });
    }
  };

  const handleClear = () => {
    setInput('');
    setReport(null);
    setInvalidError(null);
    setDurationMs(null);
    setStatus(null);
  };

  const handleReset = () => {
    setInput(VALID_SAMPLE);
    setReport(null);
    setInvalidError(null);
    setDurationMs(null);
    setStatus(null);
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    setInput(example.input);
    void runValidate(example.input);
  };

  return (
    <div>
      <DevToolShell
        tier={effectiveTier}
        limits={limits}
        quota={quota}
        status={status}
        durationMs={durationMs}
        copied={copied}
        canCopy={Boolean(report?.formattedPreview)}
        onCopy={handleCopy}
        onClear={handleClear}
        onReset={handleReset}
        onLoadSample={() => {
          setInput(VALID_SAMPLE);
          void runValidate(VALID_SAMPLE);
        }}
        toolbarExtra={
          <>
            <Button size="sm" onClick={() => void runValidate()}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Kiểm tra JSON' : 'Validate JSON'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInput(INVALID_SAMPLE);
                void runValidate(INVALID_SAMPLE);
              }}
            >
              {isVi ? 'Thử lỗi mẫu' : 'Test invalid sample'}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-1.5 lg:col-span-7">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="json-validator-input"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {isVi ? 'Nội dung JSON cần kiểm tra' : 'JSON payload to validate'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(getUtf8ByteLength(input))} / {formatBytes(limits.maxInputBytes)}
              </span>
            </div>
            <textarea
              id="json-validator-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runValidate();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[290px] resize-y p-3 font-mono text-xs leading-relaxed"
              placeholder={isVi ? 'Dán JSON vào đây để kiểm tra...' : 'Paste JSON here to validate...'}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:col-span-5">
            {report ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold">
                      {isVi ? 'Cú pháp JSON hợp lệ' : 'Valid JSON'}
                    </span>
                  </div>
                  <Badge tone="free" size="sm">
                    {report.stats.rootType}
                  </Badge>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded border border-emerald-200/70 bg-white/80 px-2.5 py-1.5 dark:border-emerald-500/20 dark:bg-slate-950/60">
                    <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Khóa (Keys)' : 'Keys'}</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {report.stats.keys}
                    </dd>
                  </div>
                  <div className="rounded border border-emerald-200/70 bg-white/80 px-2.5 py-1.5 dark:border-emerald-500/20 dark:bg-slate-950/60">
                    <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Độ sâu' : 'Max depth'}</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {report.stats.maxDepth}
                    </dd>
                  </div>
                  <div className="rounded border border-emerald-200/70 bg-white/80 px-2.5 py-1.5 dark:border-emerald-500/20 dark:bg-slate-950/60">
                    <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Dòng' : 'Lines'}</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {report.stats.lines}
                    </dd>
                  </div>
                  <div className="rounded border border-emerald-200/70 bg-white/80 px-2.5 py-1.5 dark:border-emerald-500/20 dark:bg-slate-950/60">
                    <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Khóa trùng' : 'Duplicates'}</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {report.duplicateKeys.length}
                    </dd>
                  </div>
                </dl>

                {report.duplicateKeys.length > 0 ? (
                  <p className="mt-2.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
                    {isVi ? 'Khóa trùng lặp: ' : 'Duplicate keys: '}
                    <span className="font-mono font-semibold">{report.duplicateKeys.join(', ')}</span>
                  </p>
                ) : null}

                <div className="mt-3">
                  <p className="mb-1 text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                    {isVi ? 'Xem trước định dạng chuẩn' : 'Formatted preview'}
                  </p>
                  <pre className="max-h-48 overflow-auto rounded-md border border-emerald-200/70 bg-white/85 p-2.5 font-mono text-[11px] leading-snug text-slate-800 dark:border-emerald-500/20 dark:bg-slate-950/80 dark:text-slate-200">
                    {report.formattedPreview}
                  </pre>
                </div>
              </div>
            ) : invalidError ? (
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 dark:border-red-500/25 dark:bg-red-500/10">
                <div className="flex items-center gap-2 text-red-800 dark:text-red-200">
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-semibold">
                    {isVi ? 'Phát hiện lỗi cú pháp JSON' : 'JSON syntax error'}
                  </span>
                </div>
                {invalidError.line ? (
                  <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                    {isVi
                      ? `Vị trí ước tính: Dòng ${invalidError.line}, cột ${invalidError.column ?? 1}`
                      : `Location: Line ${invalidError.line}, column ${invalidError.column ?? 1}`}
                  </p>
                ) : null}
                <p className="mt-1.5 text-xs leading-relaxed text-red-800 dark:text-red-200">
                  {invalidError.message}
                </p>
                {invalidError.snippet ? (
                  <pre className="mt-3 overflow-x-auto rounded border border-red-200/80 bg-white/90 p-2.5 font-mono text-[11px] text-red-900 dark:border-red-500/25 dark:bg-slate-950/80 dark:text-red-200">
                    {invalidError.snippet}
                  </pre>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
                <ShieldCheck className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {isVi
                    ? 'Nhấn "Kiểm tra JSON" để xem báo cáo cú pháp, khóa trùng lặp và cấu trúc.'
                    : 'Click "Validate JSON" to inspect syntax, duplicate keys, and structural metrics.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </DevToolShell>

      <ToolGuideSection slug="json-validator" onSelectExample={handleSelectExample} />
    </div>
  );
}
