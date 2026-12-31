import { formatBytes, getUtf8ByteLength, type EngineResult } from '../types';

export interface Base64Output {
  output: string;
  inputBytes: number;
  outputBytes: number;
  urlSafe: boolean;
}

export interface UrlOutput {
  output: string;
  inputBytes: number;
  outputBytes: number;
  mode: 'component' | 'full';
}

export interface QueryPair {
  key: string;
  value: string;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function bytesToBinaryString(bytes: Uint8Array): string {
  // Chunk conversion avoids Maximum call stack size exceeded on multi-MB payloads.
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    parts.push(String.fromCharCode(...sub));
  }
  return parts.join('');
}

function binaryStringToBytes(binary: string): Uint8Array {
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i) & 0xff;
  }
  return out;
}

export function encodeBase64(
  input: string,
  options: { urlSafe?: boolean; stripPadding?: boolean; maxInputBytes: number },
): EngineResult<Base64Output> {
  const started = nowMs();
  if (input.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng nhập chuỗi cần mã hóa Base64.',
          en: 'Please enter text to Base64-encode.',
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
          vi: `Dữ liệu (${formatBytes(inputBytes)}) vượt giới hạn ${formatBytes(options.maxInputBytes)} của gói hiện tại. Nâng cấp Pro để xử lý tới 2 MB.`,
          en: `Input size (${formatBytes(inputBytes)}) exceeds your plan limit of ${formatBytes(options.maxInputBytes)}. Upgrade to Pro for up to 2 MB.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const utf8Bytes = new TextEncoder().encode(input);
  let encoded = btoa(bytesToBinaryString(utf8Bytes));
  if (options.urlSafe) {
    encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_');
  }
  if (options.stripPadding) {
    encoded = encoded.replace(/=+$/, '');
  }

  return {
    ok: true,
    data: {
      output: encoded,
      inputBytes,
      outputBytes: getUtf8ByteLength(encoded),
      urlSafe: Boolean(options.urlSafe),
    },
    durationMs: Math.max(0, nowMs() - started),
  };
}

export function decodeBase64(
  input: string,
  options: { urlSafe?: boolean; maxInputBytes: number },
): EngineResult<Base64Output> {
  const started = nowMs();
  const compact = input.replace(/\s+/g, '');
  if (compact.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng nhập chuỗi Base64 cần giải mã.',
          en: 'Please enter a Base64 string to decode.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const inputBytes = getUtf8ByteLength(compact);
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

  let normalized = compact;
  if (options.urlSafe) {
    if (!/^[A-Za-z0-9\-_]*={0,2}$/.test(normalized)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_BASE64',
          message: {
            vi: 'Chuỗi Base64 URL-safe chứa ký tự không hợp lệ (chỉ cho phép A-Z, a-z, 0-9, -, _, =).',
            en: 'URL-safe Base64 input contains invalid characters (allowed: A-Z, a-z, 0-9, -, _, =).',
          },
        },
        durationMs: nowMs() - started,
      };
    }
    normalized = normalized.replace(/-/g, '+').replace(/_/g, '/');
  } else if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BASE64',
        message: {
          vi: 'Chuỗi Base64 chuẩn chứa ký tự không hợp lệ. Nếu đây là Base64 URL-safe, hãy bật chế độ URL-safe.',
          en: 'Standard Base64 input contains invalid characters. Enable URL-safe mode if your string uses - or _.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  if (normalized.length % 4 === 1) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BASE64_LENGTH',
        message: {
          vi: 'Độ dài chuỗi Base64 không hợp lệ (phần dư mod 4 bằng 1).',
          en: 'Invalid Base64 length (length modulo 4 cannot equal 1).',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }

  try {
    const binary = atob(normalized);
    const bytes = binaryStringToBytes(binary);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const decoded = decoder.decode(bytes);
    return {
      ok: true,
      data: {
        output: decoded,
        inputBytes,
        outputBytes: bytes.byteLength,
        urlSafe: Boolean(options.urlSafe),
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INVALID_UTF8_BASE64',
        message: {
          vi: 'Không thể giải mã thành văn bản UTF-8 hợp lệ. Kiểm tra lại chuỗi padding hoặc định dạng dữ liệu.',
          en: 'Could not decode bytes into valid UTF-8 text. Verify padding and confirm the payload is UTF-8 text.',
        },
      },
      durationMs: nowMs() - started,
    };
  }
}

export function encodeUrl(
  input: string,
  options: { mode: 'component' | 'full'; maxInputBytes: number },
): EngineResult<UrlOutput> {
  const started = nowMs();
  if (input.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng nhập URL hoặc chuỗi tham số cần mã hóa.',
          en: 'Please enter a URL or parameter string to encode.',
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
    const output = options.mode === 'component' ? encodeURIComponent(input) : encodeURI(input);
    return {
      ok: true,
      data: {
        output,
        inputBytes,
        outputBytes: getUtf8ByteLength(output),
        mode: options.mode,
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INVALID_UNICODE',
        message: {
          vi: 'Chuỗi chứa ký tự Unicode surrogate không hợp lệ nên không thể mã hóa URL.',
          en: 'Input contains a malformed Unicode surrogate sequence and cannot be URL-encoded.',
        },
      },
      durationMs: nowMs() - started,
    };
  }
}

export function decodeUrl(
  input: string,
  options: { mode: 'component' | 'full'; plusAsSpace?: boolean; maxInputBytes: number },
): EngineResult<UrlOutput> {
  const started = nowMs();
  if (input.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: {
          vi: 'Vui lòng nhập chuỗi URL đã mã hóa để giải mã.',
          en: 'Please enter an encoded URL string to decode.',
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
    const prepared = options.plusAsSpace ? input.replace(/\+/g, ' ') : input;
    const output =
      options.mode === 'component' ? decodeURIComponent(prepared) : decodeURI(prepared);
    return {
      ok: true,
      data: {
        output,
        inputBytes,
        outputBytes: getUtf8ByteLength(output),
        mode: options.mode,
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'MALFORMED_PERCENT_ENCODING',
        message: {
          vi: 'Chuỗi chứa mã phần trăm (%XX) không hợp lệ hoặc ký tự UTF-8 bị cắt.',
          en: 'Input contains malformed percent-encoding (%XX) or an incomplete UTF-8 byte sequence.',
        },
      },
      durationMs: nowMs() - started,
    };
  }
}

export function parseQueryString(raw: string): QueryPair[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const qIndex = trimmed.indexOf('?');
  const queryPart =
    qIndex >= 0 && (trimmed.includes('://') || trimmed.startsWith('?'))
      ? trimmed.slice(qIndex + 1)
      : trimmed;
  const withoutHash = queryPart.split('#')[0] ?? '';
  if (!withoutHash) return [];
  const params = new URLSearchParams(withoutHash);
  const pairs: QueryPair[] = [];
  params.forEach((value, key) => {
    pairs.push({ key, value });
  });
  return pairs;
}

export function buildQueryString(pairs: QueryPair[]): string {
  const params = new URLSearchParams();
  for (const pair of pairs) {
    if (pair.key.trim().length > 0) {
      params.append(pair.key, pair.value);
    }
  }
  return params.toString();
}
