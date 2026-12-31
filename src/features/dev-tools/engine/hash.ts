import { formatBytes, getUtf8ByteLength, type EngineResult } from '../types';

export type HashAlgorithm = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export interface HashEntry {
  algorithm: HashAlgorithm;
  digest: string;
  bits: number;
  legacyWarning: boolean;
}

export interface HashBatchOutput {
  inputBytes: number;
  uppercase: boolean;
  hashes: HashEntry[];
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function bytesToHex(bytes: Uint8Array, uppercase = false): string {
  const lut = uppercase ? '0123456789ABCDEF' : '0123456789abcdef';
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    out += lut[b >>> 4] + lut[b & 0x0f];
  }
  return out;
}

/**
 * Pure TypeScript RFC 1321 MD5 digest for non-cryptographic checksum verification.
 * Never use MD5 for password hashing or security signatures.
 */
export function computeMd5Hex(input: string, uppercase = false): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const padLen = (((bytes.length + 8) >> 6) + 1) << 6;
  const padded = new Uint8Array(padLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const lowBits = bitLen >>> 0;
  const highBits = Math.floor(bitLen / 0x100000000) >>> 0;
  view.setUint32(padLen - 8, lowBits, true);
  view.setUint32(padLen - 4, highBits, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const k = [
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee,
    0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be,
    0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa,
    0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed,
    0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c,
    0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05,
    0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039,
    0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1,
    0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ];

  const m = new Uint32Array(16);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let j = 0; j < 16; j += 1) {
      m[j] = view.getUint32(offset + j * 4, true);
    }

    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i += 1) {
      let f = 0;
      let g = 0;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      f = (f + a + k[i] + m[g]) >>> 0;
      a = d;
      d = c;
      c = b;
      const rotated = ((f << s[i]) | (f >>> (32 - s[i]))) >>> 0;
      b = (b + rotated) >>> 0;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return bytesToHex(out, uppercase);
}

export async function computeDigestHex(
  algorithm: Exclude<HashAlgorithm, 'MD5'>,
  input: string,
  uppercase = false,
): Promise<string> {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable in this context (requires HTTPS or localhost).');
  }
  const bytes = new TextEncoder().encode(input);
  const buffer = await globalThis.crypto.subtle.digest(algorithm, bytes);
  return bytesToHex(new Uint8Array(buffer), uppercase);
}

export async function generateAllHashes(
  input: string,
  options: { uppercase?: boolean; allowEmpty?: boolean; maxInputBytes: number },
): Promise<EngineResult<HashBatchOutput>> {
  const started = nowMs();
  if (input.length === 0 && !options.allowEmpty) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng nhập nội dung cần tạo mã băm.',
          en: 'Please enter text to hash.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const inputBytes = getUtf8ByteLength(input);
  if (inputBytes > options.maxInputBytes) {
    return {
      ok: false,
      error: {
        code: 'INPUT_TOO_LARGE',
        message: {
          vi: `Dữ liệu (${formatBytes(inputBytes)}) vượt giới hạn ${formatBytes(options.maxInputBytes)} của gói hiện tại.`,
          en: `Input size (${formatBytes(inputBytes)}) exceeds your plan limit of ${formatBytes(options.maxInputBytes)}.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  try {
    const upper = Boolean(options.uppercase);
    const md5 = computeMd5Hex(input, upper);
    const [sha1, sha256, sha384, sha512] = await Promise.all([
      computeDigestHex('SHA-1', input, upper),
      computeDigestHex('SHA-256', input, upper),
      computeDigestHex('SHA-384', input, upper),
      computeDigestHex('SHA-512', input, upper),
    ]);

    return {
      ok: true,
      data: {
        inputBytes,
        uppercase: upper,
        hashes: [
          { algorithm: 'MD5', digest: md5, bits: 128, legacyWarning: true },
          { algorithm: 'SHA-1', digest: sha1, bits: 160, legacyWarning: true },
          { algorithm: 'SHA-256', digest: sha256, bits: 256, legacyWarning: false },
          { algorithm: 'SHA-384', digest: sha384, bits: 384, legacyWarning: false },
          { algorithm: 'SHA-512', digest: sha512, bits: 512, legacyWarning: false },
        ],
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'HASH_UNAVAILABLE',
        message: {
          vi: `Không thể tính toán mã băm: ${err instanceof Error ? err.message : String(err)}`,
          en: `Unable to compute digest: ${err instanceof Error ? err.message : String(err)}`,
        },
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  }
}

export function compareHashes(expected: string, hashes: HashEntry[]): HashEntry | null {
  const normalized = expected.trim().toLowerCase();
  if (!normalized) return null;
  return hashes.find((entry) => entry.digest.toLowerCase() === normalized) ?? null;
}
