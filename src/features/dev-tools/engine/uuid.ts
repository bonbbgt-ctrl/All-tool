import type { EngineResult } from '../types';

export type UuidVersion = 'v4' | 'v7';
export type UuidSeparator = 'newline' | 'comma' | 'json';

export interface UuidFormatOptions {
  uppercase?: boolean;
  hyphens?: boolean;
  braces?: boolean;
  quotes?: boolean;
  separator?: UuidSeparator;
}

export interface UuidBatchOutput {
  uuids: string[];
  formattedOutput: string;
  version: UuidVersion;
  count: number;
}

export interface UuidValidationOutput {
  valid: boolean;
  normalized: string | null;
  version: string | null;
  variant: string | null;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function getRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
  }
  throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable in this environment.');
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function formatUuidFromBytes(bytes: Uint8Array): string {
  const hex = bytesToHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function generateUuidV4(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = getRandomBytes(16);
  // RFC 4122 / 9562 version 4 & variant 10xx
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuidFromBytes(bytes);
}

/**
 * Generates an RFC 9562 time-ordered UUID v7 using Unix epoch milliseconds
 * in the top 48 bits and CSPRNG randomness in the remaining 74 bits.
 */
export function generateUuidV7(timestampMs = Date.now()): string {
  const bytes = getRandomBytes(16);
  let ts = BigInt(Math.max(0, Math.floor(timestampMs)));
  for (let i = 5; i >= 0; i -= 1) {
    bytes[i] = Number(ts & 0xffn);
    ts >>= 8n;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC variant 10xx
  return formatUuidFromBytes(bytes);
}

export function formatSingleUuid(uuid: string, options: UuidFormatOptions): string {
  let out = uuid.toLowerCase();
  if (options.hyphens === false) {
    out = out.replace(/-/g, '');
  }
  if (options.uppercase) {
    out = out.toUpperCase();
  }
  if (options.braces) {
    out = `{${out}}`;
  }
  if (options.quotes && options.separator !== 'json') {
    out = `"${out}"`;
  }
  return out;
}

export function formatUuidList(uuids: string[], options: UuidFormatOptions): string {
  const transformed = uuids.map((id) => formatSingleUuid(id, options));
  if (options.separator === 'json') {
    return JSON.stringify(transformed, null, 2);
  }
  if (options.separator === 'comma') {
    return transformed.join(', ');
  }
  return transformed.join('\n');
}

export function generateUuidBatch(options: {
  version: UuidVersion;
  count: number;
  maxBatchCount: number;
  format: UuidFormatOptions;
}): EngineResult<UuidBatchOutput> {
  const started = nowMs();
  if (!Number.isInteger(options.count) || options.count < 1) {
    return {
      ok: false,
      error: {
        code: 'INVALID_COUNT',
        message: {
          vi: 'Số lượng UUID phải là số nguyên lớn hơn hoặc bằng 1.',
          en: 'UUID count must be an integer greater than or equal to 1.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  if (options.count > options.maxBatchCount) {
    return {
      ok: false,
      error: {
        code: 'BATCH_LIMIT_EXCEEDED',
        message: {
          vi: `Số lượng ${options.count} vượt giới hạn ${options.maxBatchCount} UUID/lượt của gói hiện tại. Nâng cấp Pro để tạo tối đa 200 UUID.`,
          en: `Requested count (${options.count}) exceeds your plan limit of ${options.maxBatchCount} UUIDs per batch. Upgrade to Pro for up to 200.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  try {
    const baseTs = Date.now();
    const uuids: string[] = [];
    for (let i = 0; i < options.count; i += 1) {
      uuids.push(options.version === 'v7' ? generateUuidV7(baseTs) : generateUuidV4());
    }
    return {
      ok: true,
      data: {
        uuids,
        formattedOutput: formatUuidList(uuids, options.format),
        version: options.version,
        count: uuids.length,
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'CRYPTO_UNAVAILABLE',
        message: {
          vi: `Trình duyệt không hỗ trợ bộ sinh số ngẫu nhiên bảo mật: ${err instanceof Error ? err.message : String(err)}`,
          en: `Secure random generator unavailable: ${err instanceof Error ? err.message : String(err)}`,
        },
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  }
}

export function validateUuid(input: string): UuidValidationOutput {
  const cleaned = input.trim().replace(/^\{|\}$/g, '');
  if (!cleaned) {
    return { valid: false, normalized: null, version: null, variant: null };
  }
  const withHyphens = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleaned);
  const compact = /^[0-9a-f]{32}$/i.test(cleaned);
  if (!withHyphens && !compact) {
    return { valid: false, normalized: null, version: null, variant: null };
  }

  const hex = cleaned.replace(/-/g, '').toLowerCase();
  const normalized = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;

  if (normalized === '00000000-0000-0000-0000-000000000000') {
    return { valid: true, normalized, version: 'Nil UUID', variant: 'Nil' };
  }

  const versionNibble = parseInt(hex[12], 16);
  const variantByte = parseInt(hex[16], 16);
  const version =
    versionNibble >= 1 && versionNibble <= 8 ? `v${versionNibble}` : `unknown (${versionNibble})`;

  let variant = 'Reserved';
  if ((variantByte & 0x8) === 0) variant = 'NCS (0xxx)';
  else if ((variantByte & 0xc) === 0x8) variant = 'RFC 4122 / 9562 (10xx)';
  else if ((variantByte & 0xe) === 0xc) variant = 'Microsoft (110x)';

  return { valid: true, normalized, version, variant };
}
