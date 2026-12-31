import { useCallback, useState } from 'react';
import { ArrowDownUp, Minimize2, Sparkles } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { formatJson, minifyJson, type JsonIndentOption, type JsonStats } from '../engine/json';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const DEFAULT_SAMPLE = DEV_TOOL_GUIDES['json-formatter'].examples[0].input;

export default function JsonFormatterTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('json-formatter', tool);

  const [input, setInput] = useState(DEFAULT_SAMPLE);
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<JsonIndentOption>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [stats, setStats] = useState<JsonStats | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);

  const runFormat = useCallback(
    async (mode: 'format' | 'minify', sourceOverride?: string) => {
      const target = sourceOverride ?? input;
      setStatus({
        tone: 'loading',
        message: isVi ? 'Đang xử lý JSON...' : 'Processing JSON...',
      });

      const result =
        mode === 'minify'
          ? minifyJson(target, { sortKeys, maxInputBytes: limits.maxInputBytes })
          : formatJson(target, { indent, sortKeys, maxInputBytes: limits.maxInputBytes });

      setDurationMs(result.durationMs);

      const track = await trackUsage(mode, result.ok ? 'succeeded' : 'failed', result.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setOutput('');
        setStats(null);
        setStatus({
          tone: 'error',
          message: result.error.message[locale],
          snippet: result.error.snippet,
        });
        return;
      }

      setOutput(result.data.formatted);
      setStats(result.data.stats);

      if (result.warnings && result.warnings.length > 0) {
        setStatus({
          tone: 'warning',
          message: result.warnings.map((w) => w[locale]).join(' '),
        });
      } else {
        setStatus({
          tone: 'success',
          message:
            mode === 'minify'
              ? isVi
                ? `Đã thu gọn JSON từ ${formatBytes(result.data.inputBytes)} xuống ${formatBytes(result.data.outputBytes)}.`
                : `Minified JSON from ${formatBytes(result.data.inputBytes)} to ${formatBytes(result.data.outputBytes)}.`
              : isVi
                ? `Đã định dạng JSON hợp lệ (${result.data.stats.lines} dòng, ${result.data.stats.keys} khóa).`
                : `Formatted valid JSON (${result.data.stats.lines} lines, ${result.data.stats.keys} keys).`,
        });
      }
    },
    [indent, input, isVi, limits.maxInputBytes, locale, sortKeys, trackUsage],
  );

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      pushToast({ title: isVi ? 'Đã sao chép kết quả JSON' : 'Copied JSON output', tone: 'success' });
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
    setOutput('');
    setStats(null);
    setDurationMs(null);
    setStatus(null);
  };

  const handleReset = () => {
    setInput(DEFAULT_SAMPLE);
    setIndent(2);
    setSortKeys(false);
    setOutput('');
    setStats(null);
    setDurationMs(null);
    setStatus(null);
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    setInput(example.input);
    void runFormat('format', example.input);
  };

  const inputBytes = getUtf8ByteLength(input);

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
        onClear={handleClear}
        onReset={handleReset}
        onLoadSample={() => {
          setInput(DEFAULT_SAMPLE);
          void runFormat('format', DEFAULT_SAMPLE);
        }}
      >
        {/* Options Bar */}
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>{isVi ? 'Thụt lề' : 'Indent'}</span>
              <select
                value={String(indent)}
                onChange={(e) =>
                  setIndent(e.target.value === 'tab' ? 'tab' : (Number(e.target.value) as 2 | 4))
                }
                aria-label={isVi ? 'Chọn mức thụt lề JSON' : 'Select JSON indentation'}
                className="tn-input h-8 w-auto shrink-0 px-2.5 text-xs"
              >
                <option value="2">{isVi ? '2 khoảng trắng' : '2 spaces'}</option>
                <option value="4">{isVi ? '4 khoảng trắng' : '4 spaces'}</option>
                <option value="tab">Tab</option>
              </select>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{isVi ? 'Sắp xếp khóa (A→Z)' : 'Sort keys (A→Z)'}</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void runFormat('format')}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Định dạng JSON' : 'Format JSON'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void runFormat('minify')}>
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Thu gọn' : 'Minify'}
            </Button>
            {output ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setInput(output);
                  setStatus(null);
                }}
              >
                <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                {isVi ? 'Đưa sang đầu vào' : 'Use as input'}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Input / Output Split */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="json-formatter-input"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {isVi ? 'JSON đầu vào' : 'Input JSON'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(inputBytes)} / {formatBytes(limits.maxInputBytes)}
              </span>
            </div>
            <textarea
              id="json-formatter-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runFormat('format');
                }
              }}
              spellCheck={false}
              placeholder={isVi ? '{"hello": "world"}' : '{"hello": "world"}'}
              className="tn-input min-h-[280px] resize-y p-3 font-mono text-xs leading-relaxed"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="json-formatter-output"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {isVi ? 'Kết quả JSON' : 'Formatted Output'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {output ? formatBytes(getUtf8ByteLength(output)) : '0 B'}
              </span>
            </div>
            <textarea
              id="json-formatter-output"
              value={output}
              readOnly
              spellCheck={false}
              placeholder={
                isVi
                  ? 'Nhấn "Định dạng JSON" hoặc Ctrl+Enter để xem kết quả.'
                  : 'Click "Format JSON" or press Ctrl+Enter to view output.'
              }
              className="tn-input min-h-[280px] resize-y bg-slate-50/70 p-3 font-mono text-xs leading-relaxed dark:bg-slate-950/60"
            />
          </div>
        </div>

        {/* Stats Strip */}
        {stats ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {[
              { label: isVi ? 'Kiểu gốc' : 'Root type', value: stats.rootType },
              { label: isVi ? 'Số dòng' : 'Lines', value: stats.lines.toLocaleString() },
              { label: isVi ? 'Tổng khóa' : 'Keys', value: stats.keys.toLocaleString() },
              { label: isVi ? 'Phần tử mảng' : 'Array items', value: stats.elements.toLocaleString() },
              { label: isVi ? 'Độ sâu tối đa' : 'Max depth', value: String(stats.maxDepth) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </DevToolShell>

      <ToolGuideSection slug="json-formatter" onSelectExample={handleSelectExample} />
    </div>
  );
}
