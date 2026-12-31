import { useCallback, useState } from 'react';
import { ArrowLeftRight, LockOpen, Shield } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { decodeBase64, encodeBase64 } from '../engine/encoding';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const DEFAULT_SAMPLE = DEV_TOOL_GUIDES['base64-encoder'].examples[0].input;

export default function Base64Tool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('base64-encoder', tool);

  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [urlSafe, setUrlSafe] = useState(false);
  const [stripPadding, setStripPadding] = useState(false);
  const [input, setInput] = useState(DEFAULT_SAMPLE);
  const [output, setOutput] = useState('');
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);

  const runConvert = useCallback(
    async (nextMode = mode, nextInput = input, opts?: { urlSafe?: boolean; stripPadding?: boolean }) => {
      const useUrlSafe = opts?.urlSafe ?? urlSafe;
      const useStripPadding = opts?.stripPadding ?? stripPadding;

      setStatus({
        tone: 'loading',
        message:
          nextMode === 'encode'
            ? isVi ? 'Đang mã hóa Base64...' : 'Encoding Base64...'
            : isVi ? 'Đang giải mã Base64...' : 'Decoding Base64...',
      });

      const result =
        nextMode === 'encode'
          ? encodeBase64(nextInput, {
              urlSafe: useUrlSafe,
              stripPadding: useStripPadding,
              maxInputBytes: limits.maxInputBytes,
            })
          : decodeBase64(nextInput, {
              urlSafe: useUrlSafe,
              maxInputBytes: limits.maxInputBytes,
            });

      setDurationMs(result.durationMs);

      const track = await trackUsage(nextMode, result.ok ? 'succeeded' : 'failed', result.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setOutput('');
        setStatus({ tone: 'error', message: result.error.message[locale] });
        return;
      }

      setOutput(result.data.output);
      setStatus({
        tone: 'success',
        message:
          nextMode === 'encode'
            ? isVi
              ? `Đã mã hóa ${formatBytes(result.data.inputBytes)} UTF-8 → ${formatBytes(result.data.outputBytes)} Base64.`
              : `Encoded ${formatBytes(result.data.inputBytes)} UTF-8 → ${formatBytes(result.data.outputBytes)} Base64.`
            : isVi
              ? `Đã giải mã ${formatBytes(result.data.inputBytes)} Base64 → ${formatBytes(result.data.outputBytes)} UTF-8.`
              : `Decoded ${formatBytes(result.data.inputBytes)} Base64 → ${formatBytes(result.data.outputBytes)} UTF-8.`,
      });
    },
    [input, isVi, limits.maxInputBytes, locale, mode, stripPadding, trackUsage, urlSafe],
  );

  const handleSwap = () => {
    if (!output) return;
    const nextMode = mode === 'encode' ? 'decode' : 'encode';
    setMode(nextMode);
    setInput(output);
    setOutput(input);
    setStatus(null);
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      pushToast({ title: isVi ? 'Đã sao chép kết quả Base64' : 'Copied Base64 output', tone: 'success' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast({
        title: isVi ? 'Không thể sao chép tự động' : 'Clipboard unavailable',
        tone: 'warning',
      });
    }
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    const nextMode = example.extra?.mode === 'decode' ? 'decode' : 'encode';
    setMode(nextMode);
    setInput(example.input);
    void runConvert(nextMode, example.input);
  };

  return (
    <div>
      <DevToolShell
        tier={effectiveTier}
        limits={limits}
        quota={quota}
        limitSummary={
          isVi
            ? `Giới hạn: ${formatBytes(limits.maxInputBytes)} (Pro: 2 MB) • ${limits.defaultDailyQuota} lượt/ngày`
            : `Limit: ${formatBytes(limits.maxInputBytes)} (Pro: 2 MB) • ${limits.defaultDailyQuota}/day`
        }
        status={status}
        durationMs={durationMs}
        copied={copied}
        canCopy={output.length > 0}
        onCopy={handleCopy}
        onClear={() => {
          setInput('');
          setOutput('');
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setMode('encode');
          setUrlSafe(false);
          setStripPadding(false);
          setInput(DEFAULT_SAMPLE);
          setOutput('');
          setDurationMs(null);
          setStatus(null);
        }}
        onLoadSample={() => {
          setMode('encode');
          setInput(DEFAULT_SAMPLE);
          void runConvert('encode', DEFAULT_SAMPLE);
        }}
      >
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setMode('encode')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'encode'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isVi ? 'Mã hóa (Encode)' : 'Encode'}
              </button>
              <button
                type="button"
                onClick={() => setMode('decode')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'decode'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isVi ? 'Giải mã (Decode)' : 'Decode'}
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={urlSafe}
                onChange={(e) => setUrlSafe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <span>URL-safe (- / _)</span>
            </label>

            {mode === 'encode' ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={stripPadding}
                  onChange={(e) => setStripPadding(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
                <span>{isVi ? 'Bỏ dấu =' : 'Strip padding (=)'}</span>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void runConvert()}>
              {mode === 'encode' ? (
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {mode === 'encode' ? (isVi ? 'Mã hóa Base64' : 'Encode Base64') : isVi ? 'Giải mã Base64' : 'Decode Base64'}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleSwap} disabled={!output}>
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Hoán đổi' : 'Swap'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="base64-input" className="font-semibold text-slate-800 dark:text-slate-200">
                {mode === 'encode' ? (isVi ? 'Văn bản gốc (UTF-8)' : 'Plain text (UTF-8)') : isVi ? 'Chuỗi Base64' : 'Base64 string'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(getUtf8ByteLength(input))} / {formatBytes(limits.maxInputBytes)}
              </span>
            </div>
            <textarea
              id="base64-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runConvert();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[250px] resize-y p-3 font-mono text-xs leading-relaxed"
              placeholder={
                mode === 'encode'
                  ? isVi ? 'Nhập văn bản cần mã hóa Base64...' : 'Enter UTF-8 text to encode...'
                  : isVi ? 'Dán chuỗi Base64 cần giải mã...' : 'Paste Base64 string to decode...'
              }
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="base64-output" className="font-semibold text-slate-800 dark:text-slate-200">
                {mode === 'encode' ? (isVi ? 'Chuỗi Base64 kết quả' : 'Encoded Base64') : isVi ? 'Văn bản đã giải mã' : 'Decoded UTF-8 text'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {output ? formatBytes(getUtf8ByteLength(output)) : '0 B'}
              </span>
            </div>
            <textarea
              id="base64-output"
              value={output}
              readOnly
              spellCheck={false}
              className="tn-input min-h-[250px] resize-y bg-slate-50/70 p-3 font-mono text-xs leading-relaxed break-all dark:bg-slate-950/60"
              placeholder={isVi ? 'Kết quả chuyển đổi sẽ hiển thị tại đây.' : 'Converted output will appear here.'}
            />
          </div>
        </div>
      </DevToolShell>

      <ToolGuideSection slug="base64-encoder" onSelectExample={handleSelectExample} />
    </div>
  );
}
