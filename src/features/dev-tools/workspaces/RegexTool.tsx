import { useCallback, useState } from 'react';
import { Regex } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { normalizeRegexFlags, testRegex, type RegexTestOutput } from '../engine/regex';
import { DEV_TOOL_GUIDES, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

const REGEX_FLAGS: Array<{ flag: string; labelVi: string; labelEn: string }> = [
  { flag: 'g', labelVi: 'Toàn cục', labelEn: 'Global' },
  { flag: 'i', labelVi: 'Bỏ qua hoa/thường', labelEn: 'Case-insensitive' },
  { flag: 'm', labelVi: 'Đa dòng', labelEn: 'Multiline' },
  { flag: 's', labelVi: 'Dotall', labelEn: 'Dotall' },
  { flag: 'u', labelVi: 'Unicode', labelEn: 'Unicode' },
];

const REGEX_PRESETS: Array<{
  id: string;
  label: string;
  pattern: string;
  flags: string;
  sample: string;
}> = [
  {
    id: 'email',
    label: 'Email',
    pattern: '(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
    flags: 'gi',
    sample: 'Support: support@toolnova.example, billing@company.vn, bad@.',
  },
  {
    id: 'url',
    label: 'URL',
    pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*',
    flags: 'gi',
    sample: 'Docs https://toolnova.example/vi/tools and API http://localhost:3000/api/v1/health',
  },
  {
    id: 'slug',
    label: 'Slug',
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    flags: 'gm',
    sample: 'json-formatter\nuuid-generator\nInvalid Slug!\nbase64-encoder',
  },
  {
    id: 'ipv4',
    label: 'IPv4',
    pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
    flags: 'g',
    sample: 'Allowed: 127.0.0.1, 10.0.14.25 and gateway 192.168.1.1',
  },
  {
    id: 'iso-date',
    label: 'ISO Date',
    pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})',
    flags: 'g',
    sample: 'Release 2026-12-30, patch 2027-01-05, archive 2025-08-19.',
  },
  {
    id: 'semver',
    label: 'SemVer',
    pattern: '\\bv?(?<major>\\d+)\\.(?<minor>\\d+)\\.(?<patch>\\d+)\\b',
    flags: 'g',
    sample: 'Upgraded core from v1.3.0 to 2.5.1 (next 3.0.0).',
  },
];

const DEFAULT_EX = DEV_TOOL_GUIDES['regex-tester'].examples[0];

export default function RegexTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('regex-tester', tool);

  const [pattern, setPattern] = useState(DEFAULT_EX.extra?.pattern ?? '');
  const [flags, setFlags] = useState(DEFAULT_EX.extra?.flags ?? 'gi');
  const [text, setText] = useState(DEFAULT_EX.input);
  const [replacement, setReplacement] = useState('');
  const [result, setResult] = useState<RegexTestOutput | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copied, setCopied] = useState(false);

  const toggleFlag = (flag: string) => {
    setFlags((prev) =>
      prev.includes(flag) ? prev.replace(flag, '') : normalizeRegexFlags(prev + flag),
    );
  };

  const runTest = useCallback(
    async (overrides?: { pattern?: string; flags?: string; text?: string; replacement?: string }) => {
      const nextPattern = overrides?.pattern ?? pattern;
      const nextFlags = overrides?.flags ?? flags;
      const nextText = overrides?.text ?? text;
      const nextReplacement = overrides?.replacement ?? replacement;

      setStatus({
        tone: 'loading',
        message: isVi ? 'Đang kiểm thử biểu thức chính quy...' : 'Testing regular expression...',
      });

      const res = testRegex({
        pattern: nextPattern,
        flags: nextFlags,
        text: nextText,
        replacement: nextReplacement,
        maxInputBytes: limits.maxInputBytes,
        maxMatches: limits.maxRegexMatches,
      });

      setDurationMs(res.durationMs);

      const track = await trackUsage('test', res.ok ? 'succeeded' : 'failed', res.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!res.ok) {
        setResult(null);
        setStatus({ tone: 'error', message: res.error.message[locale] });
        return;
      }

      setResult(res.data);

      if (res.warnings && res.warnings.length > 0) {
        setStatus({
          tone: 'warning',
          message: res.warnings.map((w) => w[locale]).join(' '),
        });
      } else {
        setStatus({
          tone: 'success',
          message: isVi
            ? `Tìm thấy ${res.data.matchCount} kết quả khớp (${res.durationMs.toFixed(1)} ms).`
            : `Found ${res.data.matchCount} match(es) (${res.durationMs.toFixed(1)} ms).`,
        });
      }
    },
    [flags, isVi, limits.maxInputBytes, limits.maxRegexMatches, locale, pattern, replacement, text, trackUsage],
  );

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(result.matches, null, 2));
      setCopied(true);
      pushToast({
        title: isVi ? 'Đã sao chép danh sách kết quả khớp (JSON)' : 'Copied matches JSON',
        tone: 'success',
      });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      pushToast({ title: isVi ? 'Không thể sao chép' : 'Clipboard unavailable', tone: 'warning' });
    }
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    const nextPattern = example.extra?.pattern ?? pattern;
    const nextFlags = example.extra?.flags ?? flags;
    const nextReplacement = example.extra?.replacement ?? '';
    setPattern(nextPattern);
    setFlags(nextFlags);
    setText(example.input);
    setReplacement(nextReplacement);
    void runTest({
      pattern: nextPattern,
      flags: nextFlags,
      text: example.input,
      replacement: nextReplacement,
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
            ? `Tối đa ${formatBytes(limits.maxInputBytes)} • ${limits.maxRegexMatches} match/lượt`
            : `Max ${formatBytes(limits.maxInputBytes)} • ${limits.maxRegexMatches} matches/run`
        }
        status={status}
        durationMs={durationMs}
        copied={copied}
        canCopy={Boolean(result && result.matches.length > 0)}
        onCopy={handleCopy}
        onClear={() => {
          setPattern('');
          setText('');
          setReplacement('');
          setResult(null);
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setPattern(DEFAULT_EX.extra?.pattern ?? '');
          setFlags(DEFAULT_EX.extra?.flags ?? 'gi');
          setText(DEFAULT_EX.input);
          setReplacement('');
          setResult(null);
          setDurationMs(null);
          setStatus(null);
        }}
        onLoadSample={() => {
          handleSelectExample(DEFAULT_EX);
        }}
      >
        {/* Presets */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isVi ? 'Mẫu nhanh:' : 'Presets:'}
          </span>
          {REGEX_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setPattern(preset.pattern);
                setFlags(preset.flags);
                setText(preset.sample);
                void runTest({ pattern: preset.pattern, flags: preset.flags, text: preset.sample });
              }}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-300 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Pattern & Flags */}
        <div className="mb-4 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-1.5">
              <label htmlFor="regex-pattern" className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Biểu thức chính quy (Pattern)' : 'Regular Expression Pattern'}
              </label>
              <div className="flex h-10 items-center rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-950">
                <span className="font-mono text-sm text-slate-400">/</span>
                <input
                  id="regex-pattern"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void runTest();
                    }
                  }}
                  spellCheck={false}
                  placeholder="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}"
                  className="h-full min-w-0 flex-1 bg-transparent px-1.5 font-mono text-xs text-slate-900 outline-none dark:text-white"
                />
                <span className="font-mono text-sm text-slate-400">/{flags}</span>
              </div>
            </div>

            <Button size="md" className="h-10 shrink-0" onClick={() => void runTest()}>
              <Regex className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Kiểm thử' : 'Test Regex'}
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isVi ? 'Cờ (Flags):' : 'Flags:'}
            </span>
            {REGEX_FLAGS.map((item) => {
              const active = flags.includes(item.flag);
              return (
                <button
                  key={item.flag}
                  type="button"
                  onClick={() => toggleFlag(item.flag)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                    active
                      ? 'border-blue-500 bg-blue-600/10 text-blue-700 dark:border-blue-400/50 dark:bg-blue-500/20 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                  }`}
                >
                  <code className="font-mono font-bold">{item.flag}</code>
                  <span>{isVi ? item.labelVi : item.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Text & Replacement */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="regex-text" className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Văn bản kiểm thử' : 'Test text'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(getUtf8ByteLength(text))} / {formatBytes(limits.maxInputBytes)}
              </span>
            </div>
            <textarea
              id="regex-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runTest();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[170px] resize-y p-3 font-mono text-xs leading-relaxed"
            />

            <div className="mt-2 space-y-1.5">
              <label htmlFor="regex-replace" className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Chuỗi thay thế (tùy chọn)' : 'Replacement pattern (optional)'}
              </label>
              <input
                id="regex-replace"
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                spellCheck={false}
                placeholder={isVi ? 'Ví dụ: $<day>/$<month>/$<year>' : 'Example: $<day>/$<month>/$<year>'}
                className="tn-input h-9 px-3 font-mono text-xs"
              />
            </div>
          </div>

          {/* Safe JSX Highlighted Output */}
          <div className="flex min-w-0 flex-col gap-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {isVi ? 'Tô sáng kết quả khớp (an toàn)' : 'Highlighted matches'}
                </span>
                {result ? (
                  <Badge tone={result.matchCount > 0 ? 'free' : 'neutral'} size="sm">
                    {result.matchCount} {isVi ? 'khớp' : 'matches'}
                  </Badge>
                ) : null}
              </div>
              <div className="min-h-[170px] whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50/70 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
                {result
                  ? result.segments.map((seg, idx) =>
                      seg.isMatch ? (
                        <mark
                          key={idx}
                          className="rounded bg-blue-200/90 px-0.5 text-blue-950 dark:bg-blue-500/40 dark:text-white"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={idx}>{seg.text}</span>
                      ),
                    )
                  : text || (isVi ? 'Nhấn "Kiểm thử" để tô sáng đoạn khớp.' : 'Click "Test Regex" to highlight matches.')}
              </div>
            </div>

            {result?.replacedText !== null && result?.replacedText !== undefined ? (
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {isVi ? 'Kết quả sau khi thay thế' : 'Replacement preview'}
                </p>
                <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {result.replacedText}
                </pre>
              </div>
            ) : null}
          </div>
        </div>

        {/* Matches & Capture Groups Table */}
        {result && result.matches.length > 0 ? (
          <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-900/70 dark:text-white">
              <span>{isVi ? 'Danh sách Match & Capture Groups' : 'Matches & Capture Groups'}</span>
              {result.truncated ? (
                <Badge tone="warning" size="sm">
                  {isVi ? `Giới hạn ${limits.maxRegexMatches}` : `Capped at ${limits.maxRegexMatches}`}
                </Badge>
              ) : null}
            </div>
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200/80 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">#</th>
                    <th className="px-3.5 py-2 font-medium">Index</th>
                    <th className="px-3.5 py-2 font-medium">Match</th>
                    <th className="px-3.5 py-2 font-medium">{isVi ? 'Nhóm bắt (Groups)' : 'Groups'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {result.matches.map((m, idx) => {
                    const namedKeys = Object.keys(m.namedGroups);
                    return (
                      <tr key={`${m.index}-${idx}`} className="bg-white dark:bg-slate-950/40">
                        <td className="px-3.5 py-2 font-mono text-slate-400">{idx + 1}</td>
                        <td className="px-3.5 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {m.index}
                        </td>
                        <td className="max-w-xs break-all px-3.5 py-2 font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {m.value || '""'}
                        </td>
                        <td className="px-3.5 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {namedKeys.length > 0
                            ? namedKeys.map((k) => `${k}="${m.namedGroups[k]}"`).join(', ')
                            : m.groups.length > 0
                              ? m.groups.map((g, gi) => `$${gi + 1}="${g}"`).join(', ')
                              : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </DevToolShell>

      <ToolGuideSection slug="regex-tester" onSelectExample={handleSelectExample} />
    </div>
  );
}
