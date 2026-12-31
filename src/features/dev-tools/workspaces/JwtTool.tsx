import { useCallback, useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, ShieldAlert } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import type { ToolRecord } from '../../../types';
import { DevToolShell, type ShellStatusState } from '../components/DevToolShell';
import { ToolGuideSection } from '../components/ToolGuideSection';
import { decodeJwt, type DecodedJwtOutput } from '../engine/jwt';
import { SAMPLE_SYNTHETIC_JWT, type DevToolGuideExample } from '../guides';
import { formatBytes, getUtf8ByteLength } from '../types';
import { useToolUsage } from '../useToolUsage';

export default function JwtTool({ tool }: { tool: ToolRecord }) {
  const { locale, pushToast } = useApp();
  const isVi = locale === 'vi';
  const { effectiveTier, limits, quota, trackUsage } = useToolUsage('jwt-inspector', tool);

  const [input, setInput] = useState(SAMPLE_SYNTHETIC_JWT);
  const [decoded, setDecoded] = useState<DecodedJwtOutput | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [status, setStatus] = useState<ShellStatusState | null>(null);
  const [copiedPart, setCopiedPart] = useState<'header' | 'payload' | 'all' | null>(null);

  const runDecode = useCallback(
    async (sourceOverride?: string) => {
      const target = sourceOverride ?? input;
      setStatus({
        tone: 'loading',
        message: isVi ? 'Đang giải mã JWT cục bộ...' : 'Decoding JWT locally...',
      });

      const result = decodeJwt(target, { maxInputBytes: limits.maxInputBytes });
      setDurationMs(result.durationMs);

      const track = await trackUsage('decode', result.ok ? 'succeeded' : 'failed', result.durationMs);
      if (track.blockedByQuota && track.message) {
        setStatus({ tone: 'error', message: track.message });
        return;
      }

      if (!result.ok) {
        setDecoded(null);
        setStatus({ tone: 'error', message: result.error.message[locale] });
        return;
      }

      setDecoded(result.data);
      setStatus({
        tone: 'warning',
        message: result.warnings?.map((w) => w[locale]).join(' ') ?? '',
      });
    },
    [input, isVi, limits.maxInputBytes, locale, trackUsage],
  );

  const handleCopyPart = async (part: 'header' | 'payload' | 'all', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPart(part);
      pushToast({
        title:
          part === 'header'
            ? isVi ? 'Đã chép Header JSON' : 'Copied Header JSON'
            : part === 'payload'
              ? isVi ? 'Đã chép Payload JSON' : 'Copied Payload JSON'
              : isVi ? 'Đã chép Header + Payload' : 'Copied decoded JWT',
        tone: 'success',
      });
      window.setTimeout(() => setCopiedPart(null), 1600);
    } catch {
      pushToast({ title: isVi ? 'Không thể sao chép' : 'Clipboard unavailable', tone: 'warning' });
    }
  };

  const handleSelectExample = (example: DevToolGuideExample) => {
    setInput(example.input);
    void runDecode(example.input);
  };

  const timeStatusBadge = decoded
    ? decoded.timeStatus === 'valid'
      ? { tone: 'free' as const, label: isVi ? 'Chưa hết hạn (theo exp)' : 'Unexpired (per exp)' }
      : decoded.timeStatus === 'expired'
        ? { tone: 'danger' as const, label: isVi ? 'Đã hết hạn' : 'Expired' }
        : decoded.timeStatus === 'not_yet_valid'
          ? { tone: 'warning' as const, label: isVi ? 'Chưa đến thời điểm hiệu lực' : 'Not yet valid' }
          : { tone: 'neutral' as const, label: isVi ? 'Không có trường exp' : 'No exp claim' }
    : null;

  return (
    <div>
      {/* Prominent Non-Verification Security Banner */}
      <div
        role="alert"
        className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300/90 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-100"
      >
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            {isVi
              ? 'Chỉ giải mã nội dung — KHÔNG xác minh chữ ký (Signature NOT Verified)'
              : 'Local Decode Only — Cryptographic Signature Is NOT Verified'}
          </p>
          <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90">
            {isVi
              ? 'ToolNova chỉ giải mã Base64URL của Header và Payload ngay trên trình duyệt để hỗ trợ debug. Không sử dụng công cụ này để đánh giá độ tin cậy của token trong môi trường thật.'
              : 'This tool only decodes Base64URL segments locally for inspection. It does not validate cryptographic signatures, secret keys, or issuer authenticity.'}
          </p>
        </div>
      </div>

      <DevToolShell
        tier={effectiveTier}
        limits={limits}
        quota={quota}
        status={status}
        durationMs={durationMs}
        copied={copiedPart === 'all'}
        canCopy={Boolean(decoded)}
        onCopy={() => {
          if (!decoded) return;
          void handleCopyPart(
            'all',
            JSON.stringify({ header: decoded.header, payload: decoded.payload, signatureVerified: false }, null, 2),
          );
        }}
        onClear={() => {
          setInput('');
          setDecoded(null);
          setDurationMs(null);
          setStatus(null);
        }}
        onReset={() => {
          setInput(SAMPLE_SYNTHETIC_JWT);
          setDecoded(null);
          setDurationMs(null);
          setStatus(null);
        }}
        onLoadSample={() => {
          setInput(SAMPLE_SYNTHETIC_JWT);
          void runDecode(SAMPLE_SYNTHETIC_JWT);
        }}
        toolbarExtra={
          <Button size="sm" onClick={() => void runDecode()}>
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            {isVi ? 'Giải mã JWT' : 'Decode JWT'}
          </Button>
        }
        privacyNote={
          isVi
            ? 'JWT được giải mã cục bộ, không gửi lên server và KHÔNG xác minh chữ ký.'
            : 'JWT is decoded locally with zero server upload and NO signature verification.'
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="jwt-input" className="font-semibold text-slate-800 dark:text-slate-200">
                {isVi ? 'Chuỗi JWT (hỗ trợ tiền tố Bearer)' : 'Encoded JWT (Bearer prefix supported)'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(getUtf8ByteLength(input))} / {formatBytes(limits.maxInputBytes)}
              </span>
            </div>
            <textarea
              id="jwt-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void runDecode();
                }
              }}
              spellCheck={false}
              className="tn-input min-h-[110px] resize-y p-3 font-mono text-xs leading-relaxed break-all"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            />
          </div>

          {decoded ? (
            <div className="space-y-4">
              {/* Summary Badges */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50">
                <Badge tone="warning" size="md">
                  <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                  {isVi ? 'Chữ ký: CHƯA XÁC MINH' : 'Signature: NOT VERIFIED'}
                </Badge>
                <Badge tone={decoded.algorithm.toLowerCase() === 'none' ? 'danger' : 'info'} size="md">
                  alg: {decoded.algorithm}
                </Badge>
                <Badge tone="neutral" size="md">
                  typ: {decoded.tokenType}
                </Badge>
                {timeStatusBadge ? (
                  <Badge tone={timeStatusBadge.tone} size="md">
                    {timeStatusBadge.label}
                  </Badge>
                ) : null}
                <span className="ml-auto font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {isVi ? `Chữ ký thô: ${decoded.signatureLength} ký tự` : `Raw signature: ${decoded.signatureLength} chars`}
                </span>
              </div>

              {/* Header & Payload JSON */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Header (Algorithm & Type)
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => void handleCopyPart('header', decoded.headerPretty)}
                    >
                      {copiedPart === 'header' ? (
                        <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      {isVi ? 'Chép' : 'Copy'}
                    </Button>
                  </div>
                  <pre className="max-h-60 overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    {decoded.headerPretty}
                  </pre>
                </div>

                <div className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Payload (Claims Data)
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => void handleCopyPart('payload', decoded.payloadPretty)}
                    >
                      {copiedPart === 'payload' ? (
                        <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      {isVi ? 'Chép' : 'Copy'}
                    </Button>
                  </div>
                  <pre className="max-h-60 overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    {decoded.payloadPretty}
                  </pre>
                </div>
              </div>

              {/* Decoded Claims Table */}
              <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="border-b border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-900/70 dark:text-white">
                  {isVi ? 'Bảng chi tiết Claims' : 'Decoded Claims Breakdown'}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200/80 bg-slate-50/40 text-slate-500 dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-400">
                      <tr>
                        <th className="px-3.5 py-2 font-medium">Claim</th>
                        <th className="px-3.5 py-2 font-medium">{isVi ? 'Ý nghĩa' : 'Description'}</th>
                        <th className="px-3.5 py-2 font-medium">{isVi ? 'Giá trị' : 'Value'}</th>
                        <th className="px-3.5 py-2 font-medium">ISO-8601 (UTC)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {decoded.claims.map((claim) => (
                        <tr key={claim.key} className="bg-white dark:bg-slate-950/40">
                          <td className="px-3.5 py-2 font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {claim.key}
                          </td>
                          <td className="px-3.5 py-2 text-slate-600 dark:text-slate-300">
                            {isVi ? claim.labelVi : claim.labelEn}
                          </td>
                          <td className="max-w-xs break-all px-3.5 py-2 font-mono text-slate-800 dark:text-slate-200">
                            {claim.rawValue}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-2 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {claim.timestampIso ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <KeyRound className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {isVi
                  ? 'Nhấn "Giải mã JWT" để phân tích Header, Payload và các trường thời hạn (iat/nbf/exp).'
                  : 'Click "Decode JWT" to inspect Header, Payload, and time-based claims (iat/nbf/exp).'}
              </p>
            </div>
          )}
        </div>
      </DevToolShell>

      <ToolGuideSection slug="jwt-inspector" onSelectExample={handleSelectExample} />
    </div>
  );
}
