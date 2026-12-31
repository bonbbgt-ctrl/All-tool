import { formatBytes, getUtf8ByteLength, type EngineError, type EngineResult, type LocalizedText } from '../types';

export type JsonIndentOption = 2 | 4 | 'tab';

export interface JsonStats {
  bytes: number;
  lines: number;
  rootType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  keys: number;
  elements: number;
  maxDepth: number;
}

export interface JsonFormatOutput {
  formatted: string;
  inputBytes: number;
  outputBytes: number;
  stats: JsonStats;
}

export interface JsonValidationOutput {
  valid: true;
  stats: JsonStats;
  duplicateKeys: string[];
  formattedPreview: string;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function checkInputGuard(input: string, maxInputBytes: number): EngineError | null {
  if (input.trim().length === 0) {
    return {
      code: 'EMPTY_INPUT',
      message: {
        vi: 'Vui lòng nhập dữ liệu JSON trước khi xử lý.',
        en: 'Please enter JSON data before processing.',
      },
    };
  }
  const bytes = getUtf8ByteLength(input);
  if (bytes > maxInputBytes) {
    return {
      code: 'INPUT_TOO_LARGE',
      message: {
        vi: `Dung lượng dữ liệu (${formatBytes(bytes)}) vượt giới hạn ${formatBytes(maxInputBytes)} của gói hiện tại. Hãy rút gọn dữ liệu hoặc nâng cấp Pro.`,
        en: `Payload size (${formatBytes(bytes)}) exceeds your plan limit of ${formatBytes(maxInputBytes)}. Reduce the payload or upgrade to Pro.`,
      },
    };
  }
  return null;
}

function offsetToLineColumn(input: string, position: number): { line: number; column: number; snippet: string } {
  const safePos = Math.max(0, Math.min(position, input.length));
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < safePos; i += 1) {
    if (input.charCodeAt(i) === 10) {
      line += 1;
      lastNewline = i;
    }
  }
  const column = safePos - lastNewline;
  const lineStart = lastNewline + 1;
  const nextNewline = input.indexOf('\n', lineStart);
  const lineEnd = nextNewline === -1 ? input.length : nextNewline;
  const rawLine = input.slice(lineStart, lineEnd);
  const maxSnippet = 120;
  let snippet = rawLine;
  let pointerCol = Math.max(1, column);
  if (rawLine.length > maxSnippet) {
    const start = Math.max(0, column - 40);
    snippet = rawLine.slice(start, start + maxSnippet);
    pointerCol = column - start;
  }
  const pointer = `${' '.repeat(Math.max(0, pointerCol - 1))}^`;
  return { line, column, snippet: `${snippet}\n${pointer}` };
}

function findTrailingCommaOffset(source: string): number {
  let inString = false;
  let escaped = false;
  let lastComma = -1;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      lastComma = -1;
      continue;
    }
    if (ch === ',') {
      lastComma = i;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      continue;
    }
    if ((ch === '}' || ch === ']') && lastComma !== -1) {
      return i;
    }
    lastComma = -1;
  }
  return -1;
}

export function extractJsonErrorLocation(
  input: string,
  err: unknown,
): { line?: number; column?: number; position?: number; snippet?: string; rawMessage: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  // Format 1: V8 / Node 20+: "... at position 123 (line 4 column 5)"
  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  const posMatch = rawMessage.match(/position\s+(\d+)/i);

  if (lineColMatch) {
    const line = Number(lineColMatch[1]);
    const column = Number(lineColMatch[2]);
    let pos = posMatch ? Number(posMatch[1]) : 0;
    if (!posMatch) {
      const lines = input.split('\n');
      for (let i = 0; i < Math.min(line - 1, lines.length); i += 1) {
        pos += lines[i].length + 1;
      }
      pos += Math.max(0, column - 1);
    }
    const loc = offsetToLineColumn(input, pos);
    return { line, column, position: pos, snippet: loc.snippet, rawMessage };
  }

  if (posMatch) {
    const position = Number(posMatch[1]);
    const loc = offsetToLineColumn(input, position);
    return { line: loc.line, column: loc.column, position, snippet: loc.snippet, rawMessage };
  }

  // Fallback for engines reporting "at line X column Y" (Firefox/Safari)
  const ffMatch = rawMessage.match(/at line\s+(\d+)\s+column\s+(\d+)/i);
  if (ffMatch) {
    const line = Number(ffMatch[1]);
    const column = Number(ffMatch[2]);
    const lines = input.split('\n');
    let pos = 0;
    for (let i = 0; i < Math.min(line - 1, lines.length); i += 1) {
      pos += lines[i].length + 1;
    }
    pos += Math.max(0, column - 1);
    const loc = offsetToLineColumn(input, pos);
    return { line, column, position: pos, snippet: loc.snippet, rawMessage };
  }

  // Format 2: Node 22+ / modern V8 omits numeric offset for trailing commas & unexpected tokens
  const trailingPos = findTrailingCommaOffset(input);
  if (trailingPos !== -1 && /unexpected token|double-quoted property/i.test(rawMessage)) {
    const loc = offsetToLineColumn(input, trailingPos);
    return { line: loc.line, column: loc.column, position: trailingPos, snippet: loc.snippet, rawMessage };
  }

  const v8SnippetMatch = rawMessage.match(/Unexpected token\s+'([^']+)'[^"]*"(?:\.\.\.)?([^"]+)"/);
  if (v8SnippetMatch) {
    const token = v8SnippetMatch[1];
    const needle = v8SnippetMatch[2].replace(/\\n/g, '\n');
    const compactNeedle = needle.slice(0, Math.min(needle.length, 24));
    const idx = input.indexOf(compactNeedle);
    if (idx !== -1) {
      const tokenIdx = needle.indexOf(token);
      const pos = tokenIdx !== -1 ? idx + tokenIdx : idx;
      const loc = offsetToLineColumn(input, pos);
      return { line: loc.line, column: loc.column, position: pos, snippet: loc.snippet, rawMessage };
    }
  }

  // Provide helpful hint for unexpected end of input
  if (/unexpected end/i.test(rawMessage)) {
    const loc = offsetToLineColumn(input, input.length);
    return { line: loc.line, column: loc.column, position: input.length, snippet: loc.snippet, rawMessage };
  }

  return { rawMessage };
}

function buildJsonSyntaxError(input: string, err: unknown): EngineError {
  const loc = extractJsonErrorLocation(input, err);
  const whereVi = loc.line && loc.column ? ` (dòng ${loc.line}, cột ${loc.column})` : '';
  const whereEn = loc.line && loc.column ? ` (line ${loc.line}, column ${loc.column})` : '';

  let hintVi = '';
  let hintEn = '';
  if (/,\s*[}\]]/.test(input)) {
    hintVi = ' Gợi ý: JSON chuẩn không cho phép dấu phẩy thừa (trailing comma) trước } hoặc ].';
    hintEn = ' Hint: Standard JSON does not allow trailing commas before } or ].';
  } else if (/'[^']*'\s*:/.test(input)) {
    hintVi = ' Gợi ý: tên thuộc tính trong JSON phải đặt trong dấu ngoặc kép (").';
    hintEn = ' Hint: JSON property names must use double quotes (").';
  }

  return {
    code: 'INVALID_JSON',
    message: {
      vi: `Cú pháp JSON không hợp lệ${whereVi}: ${loc.rawMessage}.${hintVi}`,
      en: `Invalid JSON syntax${whereEn}: ${loc.rawMessage}.${hintEn}`,
    },
    line: loc.line,
    column: loc.column,
    position: loc.position,
    snippet: loc.snippet,
  };
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort((a, b) =>
      a.localeCompare(b),
    )) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function analyzeJsonValue(parsed: unknown, serialized: string): JsonStats {
  let keys = 0;
  let elements = 0;
  let maxDepth = 0;

  const stack: Array<{ val: unknown; depth: number }> = [{ val: parsed, depth: 1 }];
  let visited = 0;
  const maxNodes = 250_000;

  while (stack.length > 0 && visited < maxNodes) {
    const current = stack.pop()!;
    visited += 1;
    if (current.depth > maxDepth) {
      maxDepth = current.depth;
    }

    if (Array.isArray(current.val)) {
      elements += current.val.length;
      for (let i = 0; i < current.val.length; i += 1) {
        const item = current.val[i];
        if (item !== null && typeof item === 'object') {
          stack.push({ val: item, depth: current.depth + 1 });
        }
      }
    } else if (current.val !== null && typeof current.val === 'object') {
      const obj = current.val as Record<string, unknown>;
      const objKeys = Object.keys(obj);
      keys += objKeys.length;
      for (let i = 0; i < objKeys.length; i += 1) {
        const item = obj[objKeys[i]];
        if (item !== null && typeof item === 'object') {
          stack.push({ val: item, depth: current.depth + 1 });
        }
      }
    }
  }

  let rootType: JsonStats['rootType'] = 'null';
  if (parsed === null) rootType = 'null';
  else if (Array.isArray(parsed)) rootType = 'array';
  else {
    const t = typeof parsed;
    if (t === 'object' || t === 'string' || t === 'number' || t === 'boolean') {
      rootType = t;
    }
  }

  return {
    bytes: getUtf8ByteLength(serialized),
    lines: serialized.length === 0 ? 0 : serialized.split('\n').length,
    rootType,
    keys,
    elements,
    maxDepth: rootType === 'object' || rootType === 'array' ? maxDepth : 1,
  };
}

/**
 * Lightweight tokenizer scanner that detects duplicate keys inside the same JSON object.
 * Runs iteratively without recursion to remain safe on deeply nested payloads.
 */
export function findDuplicateJsonKeys(source: string): string[] {
  const duplicates = new Set<string>();
  const frames: Array<{ type: 'object' | 'array'; expectKey: boolean; keys: Set<string>; path: string }> = [];
  let i = 0;
  const len = source.length;
  let lastString = '';
  let lastStringWasKey = false;

  const readString = (): string => {
    // Assumes source[i] === '"'
    i += 1;
    let out = '';
    while (i < len) {
      const ch = source[i];
      if (ch === '\\') {
        out += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === '"') {
        i += 1;
        break;
      }
      out += ch;
      i += 1;
    }
    return out;
  };

  while (i < len) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '{') {
      frames.push({ type: 'object', expectKey: true, keys: new Set(), path: frames.length > 0 ? frames[frames.length - 1].path : '$' });
      i += 1;
      lastStringWasKey = false;
      continue;
    }
    if (ch === '[') {
      frames.push({ type: 'array', expectKey: false, keys: new Set(), path: frames.length > 0 ? frames[frames.length - 1].path : '$' });
      i += 1;
      lastStringWasKey = false;
      continue;
    }
    if (ch === '}' || ch === ']') {
      frames.pop();
      i += 1;
      lastStringWasKey = false;
      continue;
    }
    if (ch === '"') {
      const str = readString();
      const top = frames[frames.length - 1];
      if (top && top.type === 'object' && top.expectKey) {
        lastString = str;
        lastStringWasKey = true;
      } else {
        lastStringWasKey = false;
      }
      continue;
    }
    if (ch === ':') {
      const top = frames[frames.length - 1];
      if (top && top.type === 'object' && lastStringWasKey) {
        if (top.keys.has(lastString)) {
          duplicates.add(lastString);
        } else {
          top.keys.add(lastString);
        }
        top.expectKey = false;
        lastStringWasKey = false;
      }
      i += 1;
      continue;
    }
    if (ch === ',') {
      const top = frames[frames.length - 1];
      if (top && top.type === 'object') {
        top.expectKey = true;
      }
      lastStringWasKey = false;
      i += 1;
      continue;
    }
    i += 1;
  }

  return Array.from(duplicates);
}

export function formatJson(
  input: string,
  options: { indent?: JsonIndentOption; sortKeys?: boolean; maxInputBytes: number },
): EngineResult<JsonFormatOutput> {
  const started = nowMs();
  const guardError = checkInputGuard(input, options.maxInputBytes);
  if (guardError) {
    return { ok: false, error: guardError, durationMs: nowMs() - started };
  }

  try {
    const parsedRaw = JSON.parse(input) as unknown;
    const target = options.sortKeys ? sortJsonKeysDeep(parsedRaw) : parsedRaw;
    const indent = options.indent === 'tab' ? '\t' : options.indent ?? 2;
    const formatted = JSON.stringify(target, null, indent);
    const dupes = findDuplicateJsonKeys(input);
    const warnings: LocalizedText[] = [];
    if (dupes.length > 0) {
      warnings.push({
        vi: `Phát hiện khóa trùng lặp trong JSON gốc (${dupes.slice(0, 5).join(', ')}). Kết quả sau định dạng chỉ giữ lại giá trị sau cùng.`,
        en: `Duplicate keys detected in input JSON (${dupes.slice(0, 5).join(', ')}). Formatting retains only the last value for each key.`,
      });
    }

    return {
      ok: true,
      data: {
        formatted,
        inputBytes: getUtf8ByteLength(input),
        outputBytes: getUtf8ByteLength(formatted),
        stats: analyzeJsonValue(target, formatted),
      },
      warnings: warnings.length > 0 ? warnings : undefined,
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch (err) {
    return {
      ok: false,
      error: buildJsonSyntaxError(input, err),
      durationMs: Math.max(0, nowMs() - started),
    };
  }
}

export function minifyJson(
  input: string,
  options: { sortKeys?: boolean; maxInputBytes: number },
): EngineResult<JsonFormatOutput> {
  const started = nowMs();
  const guardError = checkInputGuard(input, options.maxInputBytes);
  if (guardError) {
    return { ok: false, error: guardError, durationMs: nowMs() - started };
  }

  try {
    const parsedRaw = JSON.parse(input) as unknown;
    const target = options.sortKeys ? sortJsonKeysDeep(parsedRaw) : parsedRaw;
    const formatted = JSON.stringify(target);
    return {
      ok: true,
      data: {
        formatted,
        inputBytes: getUtf8ByteLength(input),
        outputBytes: getUtf8ByteLength(formatted),
        stats: analyzeJsonValue(target, formatted),
      },
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch (err) {
    return {
      ok: false,
      error: buildJsonSyntaxError(input, err),
      durationMs: Math.max(0, nowMs() - started),
    };
  }
}

export function validateJson(
  input: string,
  options: { maxInputBytes: number },
): EngineResult<JsonValidationOutput> {
  const started = nowMs();
  const guardError = checkInputGuard(input, options.maxInputBytes);
  if (guardError) {
    return { ok: false, error: guardError, durationMs: nowMs() - started };
  }

  try {
    const parsed = JSON.parse(input) as unknown;
    const formattedPreview = JSON.stringify(parsed, null, 2);
    const duplicateKeys = findDuplicateJsonKeys(input);
    const warnings: LocalizedText[] = [];
    if (duplicateKeys.length > 0) {
      warnings.push({
        vi: `Cú pháp hợp lệ nhưng phát hiện ${duplicateKeys.length} khóa bị trùng: ${duplicateKeys.slice(0, 6).join(', ')}.`,
        en: `Syntax is valid, but ${duplicateKeys.length} duplicate key(s) were found: ${duplicateKeys.slice(0, 6).join(', ')}.`,
      });
    }
    return {
      ok: true,
      data: {
        valid: true,
        stats: analyzeJsonValue(parsed, input),
        duplicateKeys,
        formattedPreview,
      },
      warnings: warnings.length > 0 ? warnings : undefined,
      durationMs: Math.max(0, nowMs() - started),
    };
  } catch (err) {
    return {
      ok: false,
      error: buildJsonSyntaxError(input, err),
      durationMs: Math.max(0, nowMs() - started),
    };
  }
}
