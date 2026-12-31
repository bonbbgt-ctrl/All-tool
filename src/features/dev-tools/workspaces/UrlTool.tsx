import { useCallback, useMemo, useState } from 'react';
import { ArrowLeftRight, Link2, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import {
  buildQueryString,
  decodeUrl,
  encodeUrl,
  parseQueryString,
  type QueryPair,
} from '../engine/encoding';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const DEFAULT_SAMPLE = DEV_TOOL_GUIDES['url-encoder'].examples[0].input;

export default function UrlTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('url-encoder', tool);

  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [scope, setScope] = useState<'component' | 'full'>('full');
  const [plusAsSpace, setPlusAsSpace] = useState(true);
  const [input, setInput] = useState(DEFAULT_SAMPLE);
  const [output, setOutput] = useState('');
  const [pairs, setPairs] = useState<QueryPair[]>(() => parseQueryString(DEFAULT_SAMPLE));
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);

  const runConvert = useCallback(
    async (nextMode = mode, nextScope = scope, nextInput = input) => {
      setStatus({
        tone: 'loading',
        message:
          nextMode === 'encode'
            ? isVi ? 'Đang mã hóa URL...' : 'Encoding URL...'
            : isVi ? 'Đang giải mã URL...' : 'Decoding URL...',
      });

      const result =
        nextMode === 'encode'
          ? encodeUrl(nextInput, { mode: nextScope, maxInputBytes: limits.maxInputBytes })
          : decodeUrl(nextInput, {
              mode: nextScope,
              plusAsSpace,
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
      const parsed = parseQueryString(nextMode === 'decode' ? result.data.output : nextInput);
      if (parsed.length > 0) {
        setPairs(parsed);
      }

      setStatus({
        tone: 'success',
        message:
          nextMode === 'encode'
            ? isVi
              ? `Đã mã hóa URL (${nextScope === 'full' ? 'Full URL' : 'Component'}).`
              : `URL encoded (${nextScope === 'full' ? 'Full URL' : 'Component'}).`
            : isVi
              ? `Đã giải mã URL (${nextScope === 'full' ? 'Full URL' : 'Component'}).`
              : `URL decoded (${nextScope === 'full' ? 'Full URL' : 'Component'}).`,
      });
    },
    [input, isVi, limits.maxInputBytes, locale, mode, plusAsSpace, scope, trackUsage],
  );

  const rebuiltQuery = useMemo(() => buildQueryString(pairs), [pairs]);

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      pushToast({ title: isVi ? 'Đã sao chép kết quả URL' : 'Copied URL output', tone: 'success' });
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
    const nextScope = example.extra?.scope === 'component' ? 'component' : 'full';
    setMode(nextMode);
    setScope(nextScope);
    setInput(example.input);
    void runConvert(nextMode, nextScope, example.input);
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
        canCopy={output.length > 0}
        onCopy={handleCopy}
        onClear={() => {
          setInput('');
          setOutput('');
          setPairs([]);
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setMode('encode');
          setScope('full');
          setPlusAsSpace(true);
          setInput(DEFAULT_SAMPLE);
          setOutput('');
          setPairs(parseQueryString(DEFAULT_SAMPLE));
          setDurationMs(null);
          setStatus(null);
        }}
        onLoadSample={() => {
          setMode('encode');
          setScope('full');
          setInput(DEFAULT_SAMPLE);
          void runConvert('encode', 'full', DEFAULT_SAMPLE);
        }}
      >
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setMode('encode')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  mode === 'encode'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isVi ? 'Mã hóa' : 'Encode'}
              </button>
              <button
                type="button"
                onClick={() => setMode('decode')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  mode === 'decode'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isVi ? 'Giải mã' : 'Decode'}
              </button>
            </div>

            <select
              value={scope}
              onChange={(e) => setScope(e.target.value === 'component' ? 'component' : 'full')}
              aria-label={isVi ? 'Chế độ mã hóa URL' : 'URL encoding scope'}
              className="tn-input h-8 w-auto shrink-0 px-2.5 text-xs"
            >
              <option value="full">{isVi ? 'Full URL (encodeURI)' : 'Full URL (encodeURI)'}</option>
              <option value="component">{isVi ? 'Component (encodeURIComponent)' : 'Component (encodeURIComponent)'}</option>
            </select>

            {mode === 'decode' ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={plusAsSpace}
                  onChange={(e) => setPlusAsSpace(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
                <span>{isVi ? 'Dấu + thành khoảng trắng' : 'Treat + as space'}</span>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void runConvert()}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              {mode === 'encode' ? (isVi ? 'Mã hóa URL' : 'Encode URL') : isVi ? 'Giải mã URL' : 'Decode URL'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!output}
              onClick={() => {
                if (!output) return;
                setMode(mode === 'encode' ? 'decode' : 'encode');
                setInput(output);
                setOutput(input);
                setStatus(null);
              }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Hoán đổi' : 'Swap'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="url-input" className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'URL hoặc chuỗi đầu vào' : 'Input URL or string'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(getUtf8ByteLength(input))}
              </span>
            </div>
            <textarea
              id="url-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runConvert();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[180px] resize-y p-3 font-mono text-xs leading-relaxed"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="url-output" className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Kết quả' : 'Output'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {output ? formatBytes(getUtf8ByteLength(output)) : '0 B'}
              </span>
            </div>
            <textarea
              id="url-output"
              value={output}
              readOnly
              spellCheck={false}
              className="tn-input min-h-[180px] resize-y bg-slate-50/70 p-3 font-mono text-xs leading-relaxed break-all dark:bg-slate-950/60"
            />
          </div>
        </div>

        {/* Interactive Query String Builder */}
        <div className="mt-5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              {isVi ? 'Phân tích & Dựng Query String' : 'Query String Parser & Builder'}
            </h3>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPairs((prev) => [...prev, { key: '', value: '' }])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {isVi ? 'Thêm tham số' : 'Add param'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!rebuiltQuery}
                onClick={() => {
                  setOutput(rebuiltQuery);
                  pushToast({
                    title: isVi ? 'Đã xuất query string lên khung kết quả' : 'Applied rebuilt query string',
                    tone: 'info',
                  });
                }}
              >
                {isVi ? 'Áp dụng' : 'Apply'}
              </Button>
            </div>
          </div>

          {pairs.length === 0 ? (
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {isVi
                ? 'Nhập URL có chứa "?key=value" hoặc bấm "Thêm tham số" để dựng query string.'
                : 'Enter a URL with "?key=value" or click "Add param" to construct a query string.'}
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {pairs.map((pair, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    value={pair.key}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPairs((prev) => prev.map((p, i) => (i === idx ? { ...p, key: val } : p)));
                    }}
                    placeholder="key"
                    aria-label={`Parameter key ${idx + 1}`}
                    className="tn-input col-span-5 h-9 px-2.5 font-mono text-xs sm:col-span-4"
                  />
                  <input
                    value={pair.value}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPairs((prev) => prev.map((p, i) => (i === idx ? { ...p, value: val } : p)));
                    }}
                    placeholder="value"
                    aria-label={`Parameter value ${idx + 1}`}
                    className="tn-input col-span-5 h-9 px-2.5 font-mono text-xs sm:col-span-7"
                  />
                  <button
                    type="button"
                    onClick={() => setPairs((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={isVi ? 'Xóa tham số' : 'Remove parameter'}
                    className="col-span-2 inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-600 sm:col-span-1 dark:border-slate-700 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {rebuiltQuery ? (
                <p className="mt-2 break-all rounded border border-slate-200 bg-white px-2.5 py-2 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  ?{rebuiltQuery}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </DevToolShell>

      <ToolGuideSection slug="url-encoder" onSelectExample={handleSelectExample} />
    </div>
  );
}
