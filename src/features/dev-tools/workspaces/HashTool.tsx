import { useCallback, useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Hash, XCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { compareHashes, generateAllHashes, type HashEntry } from '../engine/hash';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const DEFAULT_SAMPLE = DEV_TOOL_GUIDES['hash-generator'].examples[0].input;

export default function HashTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('hash-generator', tool);

  const [input, setInput] = useState(DEFAULT_SAMPLE);
  const [uppercase, setUppercase] = useState(false);
  const [expectedHash, setExpectedHash] = useState('');
  const [hashes, setHashes] = useState<HashEntry[]>([]);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copiedAlgo, setCopiedAlgo] = useState<string | null>(null);

  const matchedEntry = useMemo(
    () => (expectedHash.trim() && hashes.length > 0 ? compareHashes(expectedHash, hashes) : null),
    [expectedHash, hashes],
  );

  const runHash = useCallback(
    async (sourceOverride?: string, upperOverride?: boolean) => {
      const target = sourceOverride ?? input;
      const useUpper = upperOverride ?? uppercase;

      setStatus({
        tone: 'loading',
        message: isVi
          ? 'Đang tính toán MD5, SHA-1, SHA-256, SHA-384, SHA-512...'
          : 'Computing MD5, SHA-1, SHA-256, SHA-384, SHA-512...',
      });

      const result = await generateAllHashes(target, {
        uppercase: useUpper,
        maxInputBytes: limits.maxInputBytes,
      });

      setDurationMs(result.durationMs);

      const track = await trackUsage('hash', result.ok ? 'succeeded' : 'failed', result.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setHashes([]);
        setStatus({ tone: 'error', message: result.error.message[locale] });
        return;
      }

      setHashes(result.data.hashes);
      setStatus({
        tone: 'success',
        message: isVi
          ? `Đã sinh 5 mã băm cho ${formatBytes(result.data.inputBytes)} dữ liệu.`
          : `Generated 5 digests for ${formatBytes(result.data.inputBytes)} input.`,
      });
    },
    [input, isVi, limits.maxInputBytes, locale, trackUsage, uppercase],
  );

  const handleCopyOne = async (algo: string, digest: string) => {
    try {
      await navigator.clipboard.writeText(digest);
      setCopiedAlgo(algo);
      pushToast({ title: `${isVi ? 'Đã chép' : 'Copied'} ${algo}`, tone: 'success' });
      window.setTimeout(() => setCopiedAlgo((prev) => (prev === algo ? null : prev)), 1500);
    } catch {
      pushToast({
        title: isVi ? 'Không thể sao chép tự động' : 'Clipboard unavailable',
        tone: 'warning',
      });
    }
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    setInput(example.input);
    setExpectedHash(example.extra?.expected ?? '');
    void runHash(example.input);
  };

  const copyAllText = hashes.map((h) => `${h.algorithm}: ${h.digest}`).join('\n');

  return (
    <div>
      <DevToolShell
        tier={effectiveTier}
        limits={limits}
        quota={quota}
        status={status}
        durationMs={durationMs}
        canCopy={hashes.length > 0}
        onCopy={async () => {
          if (!copyAllText) return;
          try {
            await navigator.clipboard.writeText(copyAllText);
            pushToast({ title: isVi ? 'Đã sao chép toàn bộ mã băm' : 'Copied all digests', tone: 'success' });
          } catch {
            pushToast({ title: isVi ? 'Không thể sao chép' : 'Clipboard unavailable', tone: 'warning' });
          }
        }}
        onClear={() => {
          setInput('');
          setExpectedHash('');
          setHashes([]);
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setInput(DEFAULT_SAMPLE);
          setUppercase(false);
          setExpectedHash('');
          setHashes([]);
          setDurationMs(null);
          setStatus(null);
        }}
        onLoadSample={() => {
          setInput(DEFAULT_SAMPLE);
          setExpectedHash(DEV_TOOL_GUIDES['hash-generator'].examples[0].extra?.expected ?? '');
          void runHash(DEFAULT_SAMPLE);
        }}
        toolbarExtra={
          <Button size="sm" onClick={() => void runHash()}>
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            {isVi ? 'Tạo mã băm' : 'Generate Hashes'}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label htmlFor="hash-input" className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Nội dung đầu vào (UTF-8)' : 'Input text (UTF-8)'}
              </label>
              <div className="flex items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={uppercase}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setUppercase(next);
                      setHashes((prev) =>
                        prev.map((h) => ({
                          ...h,
                          digest: next ? h.digest.toUpperCase() : h.digest.toLowerCase(),
                        })),
                      );
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>{isVi ? 'Hiển thị chữ in hoa (HEX)' : 'Uppercase HEX'}</span>
                </label>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {formatBytes(getUtf8ByteLength(input))} / {formatBytes(limits.maxInputBytes)}
                </span>
              </div>
            </div>
            <textarea
              id="hash-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runHash();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[120px] resize-y p-3 font-mono text-xs leading-relaxed"
              placeholder={isVi ? 'Nhập văn bản cần tính mã băm...' : 'Enter text to hash...'}
            />
          </div>

          {/* Hash Output Table */}
          {hashes.length > 0 ? (
            <div className="space-y-2.5">
              {hashes.map((entry) => {
                const isMatched = matchedEntry?.algorithm === entry.algorithm;
                return (
                  <div
                    key={entry.algorithm}
                    className={`rounded-lg border p-3 ${
                      isMatched
                        ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                        : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {entry.algorithm}
                        </span>
                        <Badge tone="neutral" size="sm">
                          {entry.bits}-bit
                        </Badge>
                        {entry.legacyWarning ? (
                          <Badge tone="warning" size="sm">
                            <AlertTriangle className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                            {isVi ? 'Cũ — không dùng cho mật khẩu' : 'Legacy — not for passwords'}
                          </Badge>
                        ) : null}
                        {isMatched ? (
                          <Badge tone="free" size="sm">
                            {isVi ? 'Trùng khớp' : 'Exact match'}
                          </Badge>
                        ) : null}
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() => void handleCopyOne(entry.algorithm, entry.digest)}
                      >
                        {copiedAlgo === entry.algorithm ? (
                          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        {copiedAlgo === entry.algorithm
                          ? isVi ? 'Đã chép' : 'Copied'
                          : isVi ? 'Chép' : 'Copy'}
                      </Button>
                    </div>
                    <code className="mt-2 block break-all rounded border border-slate-200/70 bg-white px-2.5 py-2 font-mono text-[11.5px] leading-snug text-slate-800 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-200">
                      {entry.digest}
                    </code>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <Hash className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {isVi
                  ? 'Nhấn "Tạo mã băm" để sinh MD5, SHA-1, SHA-256, SHA-384 và SHA-512 đồng thời.'
                  : 'Click "Generate Hashes" to compute MD5, SHA-1, SHA-256, SHA-384, and SHA-512.'}
              </p>
            </div>
          )}

          {/* Hash Comparison */}
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
            <label
              htmlFor="hash-compare-input"
              className="text-xs font-semibold text-slate-900 dark:text-white"
            >
              {isVi ? 'So sánh với mã băm kỳ vọng (Checksum Verify)' : 'Compare expected hash (Checksum Verify)'}
            </label>
            <input
              id="hash-compare-input"
              value={expectedHash}
              onChange={(e) => setExpectedHash(e.target.value)}
              spellCheck={false}
              placeholder={isVi ? 'Dán chuỗi MD5 / SHA-256 cần đối chiếu...' : 'Paste expected MD5 / SHA-256 hex digest...'}
              className="tn-input mt-2 h-10 px-3 font-mono text-xs"
            />
            {expectedHash.trim() && hashes.length > 0 ? (
              matchedEntry ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isVi
                      ? `Trùng khớp chính xác với thuật toán ${matchedEntry.algorithm}.`
                      : `Exact match found for ${matchedEntry.algorithm}.`}
                  </span>
                </p>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-300">
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isVi
                      ? 'Không trùng khớp với bất kỳ mã băm nào trong 5 thuật toán trên.'
                      : 'Does not match any of the 5 generated digests.'}
                  </span>
                </p>
              )
            ) : null}
          </div>
        </div>
      </DevToolShell>

      <ToolGuideSection slug="hash-generator" onSelectExample={handleSelectExample} />
    </div>
  );
}
