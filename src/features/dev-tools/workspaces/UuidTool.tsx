import { useCallback, useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Fingerprint, RefreshCw, XCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import {
  formatSingleUuid,
  formatUuidList,
  generateUuidBatch,
  validateUuid,
  type UuidSeparator,
  type UuidVersion,
} from '../engine/uuid';
import { type DevToolGuideExample } from '../guides';
import { useToolUsage } from '../useToolUsage';

export default function UuidTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('uuid-generator', tool);

  const [version, setVersion] = useState<UuidVersion>('v4');
  const [count, setCount] = useState<number>(5);
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [braces, setBraces] = useState(false);
  const [quotes, setQuotes] = useState(false);
  const [separator, setSeparator] = useState<UuidSeparator>('newline');

  const [uuids, setUuids] = useState<string[]>([]);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedRow, setCopiedRow] = useState<string | null>(null);
  const [validateInput, setValidateInput] = useState('');

  const formatOptions = useMemo(
    () => ({ uppercase, hyphens, braces, quotes, separator }),
    [uppercase, hyphens, braces, quotes, separator],
  );

  const formattedOutput = useMemo(
    () => (uuids.length > 0 ? formatUuidList(uuids, formatOptions) : ''),
    [uuids, formatOptions],
  );

  const validation = useMemo(
    () => (validateInput.trim() ? validateUuid(validateInput) : null),
    [validateInput],
  );

  const runGenerate = useCallback(
    async (overrideVersion = version, overrideCount = count) => {
      setStatus({
        tone: 'loading',
        message: isVi ? 'Đang sinh UUID bằng CSPRNG...' : 'Generating UUIDs with CSPRNG...',
      });

      const result = generateUuidBatch({
        version: overrideVersion,
        count: overrideCount,
        maxBatchCount: limits.maxBatchCount,
        format: formatOptions,
      });

      setDurationMs(result.durationMs);

      const track = await trackUsage(
        `generate_${overrideVersion}`,
        result.ok ? 'succeeded' : 'failed',
        result.durationMs,
      );
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setStatus({ tone: 'error', message: result.error.message[locale] });
        return;
      }

      setUuids(result.data.uuids);
      setStatus({
        tone: 'success',
        message: isVi
          ? `Đã sinh ${result.data.count} UUID ${overrideVersion.toUpperCase()} an toàn bằng Web Crypto CSPRNG.`
          : `Generated ${result.data.count} ${overrideVersion.toUpperCase()} UUID(s) using Web Crypto CSPRNG.`,
      });
    },
    [count, formatOptions, isVi, limits.maxBatchCount, locale, trackUsage, version],
  );

  const handleCopyAll = async () => {
    if (!formattedOutput) return;
    try {
      await navigator.clipboard.writeText(formattedOutput);
      setCopied(true);
      pushToast({ title: isVi ? 'Đã sao chép danh sách UUID' : 'Copied UUID list', tone: 'success' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast({
        title: isVi ? 'Không thể sao chép tự động' : 'Clipboard unavailable',
        tone: 'warning',
      });
    }
  };

  const handleCopyOne = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedRow(value);
      window.setTimeout(() => setCopiedRow((prev) => (prev === value ? null : prev)), 1400);
    } catch {
      pushToast({
        title: isVi ? 'Không thể sao chép tự động' : 'Clipboard unavailable',
        tone: 'warning',
      });
    }
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    setValidateInput(example.input);
    setStatus({
      tone: 'success',
      message: isVi
        ? 'Đã nạp UUID mẫu vào khung kiểm tra bên dưới.'
        : 'Loaded sample UUID into the validator panel below.',
    });
  };

  return (
    <div>
      <DevToolShell
        tier={effectiveTier}
        limits={limits}
        quota={quota}
        limitSummary={
          isVi
            ? `Tối đa ${limits.maxBatchCount} UUID/lượt (Pro: 200) • ${limits.defaultDailyQuota} lượt/ngày`
            : `Up to ${limits.maxBatchCount} UUIDs/batch (Pro: 200) • ${limits.defaultDailyQuota}/day`
        }
        status={status}
        durationMs={durationMs}
        copied={copied}
        canCopy={formattedOutput.length > 0}
        onCopy={handleCopyAll}
        onClear={() => {
          setUuids([]);
          setValidateInput('');
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setVersion('v4');
          setCount(5);
          setUppercase(false);
          setHyphens(true);
          setBraces(false);
          setQuotes(false);
          setSeparator('newline');
          setUuids([]);
          setValidateInput('');
          setDurationMs(null);
          setStatus(null);
        }}
      >
        {/* Generator Controls */}
        <div className="mb-4 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setVersion('v4')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    version === 'v4'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  UUID v4 ({isVi ? 'Ngẫu nhiên' : 'Random'})
                </button>
                <button
                  type="button"
                  onClick={() => setVersion('v7')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    version === 'v7'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  UUID v7 ({isVi ? 'Theo thời gian' : 'Time-ordered'})
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{isVi ? 'Số lượng' : 'Count'}</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                  className="tn-input h-8 w-20 px-2.5 text-center font-mono text-xs tabular-nums"
                />
              </label>

              <label className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{isVi ? 'Phân tách' : 'Format'}</span>
                <select
                  value={separator}
                  onChange={(e) => setSeparator(e.target.value as UuidSeparator)}
                  className="tn-input h-8 w-auto shrink-0 px-2.5 text-xs"
                >
                  <option value="newline">{isVi ? 'Mỗi dòng' : 'Newline'}</option>
                  <option value="comma">{isVi ? 'Dấu phẩy' : 'Comma'}</option>
                  <option value="json">{isVi ? 'Mảng JSON' : 'JSON array'}</option>
                </select>
              </label>
            </div>

            <Button size="sm" onClick={() => void runGenerate()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Tạo UUID' : 'Generate UUIDs'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-200/70 pt-2.5 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => setUppercase(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <span>{isVi ? 'Chữ in hoa' : 'Uppercase'}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={hyphens}
                onChange={(e) => setHyphens(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <span>{isVi ? 'Dấu gạch nối (-)' : 'Hyphens (-)'}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={braces}
                onChange={(e) => setBraces(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <span>{isVi ? 'Ngoặc nhọn {}' : 'Braces {}'}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={quotes}
                onChange={(e) => setQuotes(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <span>{isVi ? 'Ngoặc kép ""' : 'Quotes ""'}</span>
            </label>
          </div>
        </div>

        {/* Output Area */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-1.5 lg:col-span-7">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Danh sách UUID đã tạo' : 'Generated UUIDs'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {uuids.length} {isVi ? 'mã' : 'items'}
              </span>
            </div>

            {uuids.length === 0 ? (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
                <Fingerprint className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                  {isVi
                    ? 'Nhấn "Tạo UUID" để sinh mã UUID v4 hoặc v7 ngay lập tức.'
                    : 'Click "Generate UUIDs" to create v4 or v7 identifiers locally.'}
                </p>
              </div>
            ) : separator === 'newline' && uuids.length <= 25 ? (
              <div className="max-h-[300px] divide-y divide-slate-200/80 overflow-y-auto rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/60">
                {uuids.map((id) => {
                  const formatted = formatSingleUuid(id, formatOptions);
                  const isCopied = copiedRow === formatted;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900/60"
                    >
                      <code className="min-w-0 truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                        {formatted}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyOne(formatted)}
                        aria-label={isVi ? 'Sao chép UUID' : 'Copy UUID'}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-400 cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <textarea
                value={formattedOutput}
                readOnly
                spellCheck={false}
                className="tn-input min-h-[240px] resize-y bg-slate-50/70 p-3 font-mono text-xs leading-relaxed dark:bg-slate-950/60"
              />
            )}
          </div>

          {/* Built-in Validator */}
          <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/40">
            <label
              htmlFor="uuid-validator-input"
              className="text-xs font-semibold text-slate-900 dark:text-white"
            >
              {isVi ? 'Kiểm tra UUID (Validator)' : 'UUID Validator'}
            </label>
            <input
              id="uuid-validator-input"
              value={validateInput}
              onChange={(e) => setValidateInput(e.target.value)}
              placeholder="550e8400-e29b-41d4-a716-446655440000"
              spellCheck={false}
              className="tn-input h-10 px-3 font-mono text-xs"
            />
            {validation ? (
              validation.valid ? (
                <div className="mt-1 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/25 dark:bg-emerald-500/10">
                  <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isVi ? 'UUID hợp lệ' : 'Valid UUID'}</span>
                  </div>
                  <dl className="mt-2 space-y-1.5 text-slate-700 dark:text-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Phiên bản' : 'Version'}</dt>
                      <dd>
                        <Badge tone="info" size="sm">
                          {validation.version}
                        </Badge>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Variant</dt>
                      <dd className="font-mono text-[11px]">{validation.variant}</dd>
                    </div>
                    <div className="pt-1">
                      <dt className="text-slate-500 dark:text-slate-400">{isVi ? 'Dạng chuẩn' : 'Normalized'}</dt>
                      <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-900 dark:text-white">
                        {validation.normalized}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="mt-1 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isVi
                      ? 'Định dạng UUID không hợp lệ. Hỗ trợ chuỗi 32 ký tự hex (có hoặc không có dấu gạch nối).'
                      : 'Invalid UUID format. Accepts 32 hex characters with or without hyphens.'}
                  </span>
                </div>
              )
            ) : (
              <p className="text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                {isVi
                  ? 'Dán mã UUID bất kỳ (hoặc bấm ví dụ bên dưới) để xác định phiên bản v1–v8, chuẩn variant và dạng chuẩn 8-4-4-4-12.'
                  : 'Paste any UUID (or load an example below) to verify its version, variant, and canonical 8-4-4-4-12 form.'}
              </p>
            )}
          </div>
        </div>
      </DevToolShell>

      <ToolGuideSection slug="uuid-generator" onSelectExample={handleSelectExample} />
    </div>
  );
}
