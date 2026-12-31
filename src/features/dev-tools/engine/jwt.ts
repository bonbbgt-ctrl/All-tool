import { formatBytes, getUtf8ByteLength, type EngineResult } from '../types';

export type JwtTimeStatus = 'valid' | 'expired' | 'not_yet_valid' | 'no_exp';

export interface JwtClaimRow {
  key: string;
  rawValue: string;
  labelVi: string;
  labelEn: string;
  timestampIso?: string;
}

export interface DecodedJwtOutput {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  headerPretty: string;
  payloadPretty: string;
  signatureRaw: string;
  signatureLength: number;
  algorithm: string;
  tokenType: string;
  signatureVerified: false; // Explicitly ALWAYS false — ToolNova never verifies signatures locally.
  timeStatus: JwtTimeStatus;
  claims: JwtClaimRow[];
}

const STANDARD_CLAIM_LABELS: Record<string, { vi: string; en: string; isTime?: boolean }> = {
  iss: { vi: 'Bên phát hành (Issuer)', en: 'Issuer' },
  sub: { vi: 'Chủ thể (Subject)', en: 'Subject' },
  aud: { vi: 'Đối tượng (Audience)', en: 'Audience' },
  exp: { vi: 'Hết hạn (Expiration)', en: 'Expiration time', isTime: true },
  nbf: { vi: 'Hiệu lực từ (Not Before)', en: 'Not before', isTime: true },
  iat: { vi: 'Phát hành lúc (Issued At)', en: 'Issued at', isTime: true },
  jti: { vi: 'Mã định danh token (JWT ID)', en: 'JWT ID' },
  scope: { vi: 'Phạm vi quyền (Scope)', en: 'Scope' },
  role: { vi: 'Vai trò (Role)', en: 'Role' },
};

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function decodeBase64UrlToUtf8(segment: string): string {
  if (!/^[A-Za-z0-9\-_]+$/.test(segment)) {
    throw new Error('INVALID_BASE64URL');
  }
  let base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  if (base64.length % 4 === 1) {
    throw new Error('INVALID_BASE64URL_LEN');
  }
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i) & 0xff;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/**
 * Decodes JWT header and payload locally for inspection ONLY.
 * Does NOT perform cryptographic signature verification.
 */
export function decodeJwt(
  input: string,
  options: { maxInputBytes: number; nowEpochSeconds?: number },
): EngineResult<DecodedJwtOutput> {
  const started = nowMs();
  const trimmed = input.trim().replace(/^Bearer\s+/i, '');
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng dán chuỗi JWT cần giải mã.',
          en: 'Please paste a JWT token to decode.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const inputBytes = getUtf8ByteLength(trimmed);
  if (inputBytes > options.maxInputBytes) {
    return {
      ok: false,
      error: {
        code: 'INPUT_TOO_LARGE',
        message: {
          vi: `Token (${formatBytes(inputBytes)}) vượt giới hạn ${formatBytes(options.maxInputBytes)} của gói hiện tại.`,
          en: `Token size (${formatBytes(inputBytes)}) exceeds your plan limit of ${formatBytes(options.maxInputBytes)}.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      error: {
        code: 'INVALID_JWT_FORMAT',
        message: {
          vi: `JWT phải gồm đúng 3 phần ngăn cách bởi dấu chấm (header.payload.signature). Hiện phát hiện ${parts.length} phần.`,
          en: `A JWT must contain exactly 3 dot-separated segments (header.payload.signature). Found ${parts.length}.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const [headerSeg, payloadSeg, signatureSeg] = parts;
  if (!headerSeg || !payloadSeg) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_JWT_SEGMENT',
        message: {
          vi: 'Phần Header hoặc Payload của JWT bị rỗng.',
          en: 'JWT Header or Payload segment is empty.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  let headerJson: Record<string, unknown>;
  try {
    const parsed = JSON.parse(decodeBase64UrlToUtf8(headerSeg)) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('NOT_OBJECT');
    }
    headerJson = parsed as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      error: {
        code: 'INVALID_JWT_HEADER',
        message: {
          vi: 'Không thể giải mã phần Header (Base64URL hoặc JSON không hợp lệ).',
          en: 'Failed to decode JWT Header (invalid Base64URL or JSON object).',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  let payloadJson: Record<string, unknown>;
  try {
    const parsed = JSON.parse(decodeBase64UrlToUtf8(payloadSeg)) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('NOT_OBJECT');
    }
    payloadJson = parsed as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      error: {
        code: 'INVALID_JWT_PAYLOAD',
        message: {
          vi: 'Không thể giải mã phần Payload (Base64URL hoặc JSON không hợp lệ).',
          en: 'Failed to decode JWT Payload (invalid Base64URL or JSON object).',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const nowSec = options.nowEpochSeconds ?? Math.floor(Date.now() / 1000);
  const exp = typeof payloadJson.exp === 'number' && Number.isFinite(payloadJson.exp) ? payloadJson.exp : null;
  const nbf = typeof payloadJson.nbf === 'number' && Number.isFinite(payloadJson.nbf) ? payloadJson.nbf : null;

  let timeStatus: JwtTimeStatus = 'no_exp';
  if (nbf !== null && nowSec < nbf) {
    timeStatus = 'not_yet_valid';
  } else if (exp !== null) {
    timeStatus = nowSec >= exp ? 'expired' : 'valid';
  }

  const claims: JwtClaimRow[] = Object.entries(payloadJson).map(([key, value]) => {
    const meta = STANDARD_CLAIM_LABELS[key];
    const isNumericTime = Boolean(meta?.isTime && typeof value === 'number' && Number.isFinite(value));
    const timestampIso = isNumericTime ? new Date((value as number) * 1000).toISOString() : undefined;
    return {
      key,
      rawValue: typeof value === 'string' ? value : JSON.stringify(value),
      labelVi: meta?.vi ?? key,
      labelEn: meta?.en ?? key,
      timestampIso,
    };
  });

  const algorithm = typeof headerJson.alg === 'string' ? headerJson.alg : 'unknown';
  const warnings = [
    {
      vi: 'Chỉ giải mã cục bộ — KHÔNG xác minh chữ ký (signature) hoặc nguồn phát hành token.',
      en: 'Decoded locally only — cryptographic signature and token authenticity are NOT verified.',
    },
  ];
  if (algorithm.toLowerCase() === 'none') {
    warnings.push({
      vi: 'Cảnh báo: thuật toán "alg: none" không có chữ ký bảo vệ.',
      en: 'Warning: token declares "alg: none" (unsigned token).',
    });
  }

  return {
    ok: true,
    data: {
      header: headerJson,
      payload: payloadJson,
      headerPretty: JSON.stringify(headerJson, null, 2),
      payloadPretty: JSON.stringify(payloadJson, null, 2),
      signatureRaw: signatureSeg,
      signatureLength: signatureSeg.length,
      algorithm,
      tokenType: typeof headerJson.typ === 'string' ? headerJson.typ : 'JWT',
      signatureVerified: false,
      timeStatus,
      claims,
    },
    warnings,
    durationMs: Math.max(0, nowMs() - started),
  };
}
