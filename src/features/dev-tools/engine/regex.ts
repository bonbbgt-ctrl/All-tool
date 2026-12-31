import { formatBytes, getUtf8ByteLength, type EngineResult, type LocalizedText } from '../types';

export interface RegexMatchEntry {
  index: number;
  length: number;
  value: string;
  groups: string[];
  namedGroups: Record<string, string>;
}

export interface RegexHighlightSegment {
  text: string;
  isMatch: boolean;
  matchOrder?: number;
}

export interface RegexTestOutput {
  pattern: string;
  flags: string;
  matchCount: number;
  truncated: boolean;
  matches: RegexMatchEntry[];
  segments: RegexHighlightSegment[];
  replacedText: string | null;
}

const ALLOWED_FLAGS = ['g', 'i', 'm', 's', 'u'] as const;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function normalizeRegexFlags(flags: string): string {
  const unique = new Set<string>();
  for (const ch of flags) {
    if ((ALLOWED_FLAGS as readonly string[]).includes(ch)) {
      unique.add(ch);
    }
  }
  return ALLOWED_FLAGS.filter((f) => unique.has(f)).join('');
}

/**
 * Heuristic safety check to reject common catastrophic-backtracking (ReDoS) patterns
 * before executing against user input on the main thread.
 */
export function checkRegexSafety(pattern: string): LocalizedText | null {
  if (pattern.length > 500) {
    return {
      vi: 'Biểu thức Regex quá dài (tối đa 500 ký tự).',
      en: 'Regex pattern is too long (maximum 500 characters).',
    };
  }

  // Strip escaped characters & character classes so checks focus on group quantifiers
  const stripped = pattern
    .replace(/\\./g, 'X')
    .replace(/\[[^\]]*\]/g, 'C');

  // Detects nested quantifiers such as (a+)+, (.*)*, ([a-z]+){2,}
  const nestedQuantifier = /\([^()]*[+*][^()]*\)\s*(?:[+*]|\{\d+,?\d*\})/;
  if (nestedQuantifier.test(stripped)) {
    return {
      vi: 'Phát hiện mẫu lặp lồng nhau có nguy cơ treo trình duyệt (ReDoS), ví dụ (a+)+ hoặc (.*)*. Hãy đơn giản hóa biểu thức.',
      en: 'Detected a potentially unsafe nested quantifier (ReDoS risk), such as (a+)+ or (.*)*. Please simplify the pattern.',
    };
  }

  // Detects duplicate alternation inside quantified group like (a|a)+
  const repeatedGroup = /\(([^|()]+)\|\1\)\s*[+*]/;
  if (repeatedGroup.test(stripped)) {
    return {
      vi: 'Phát hiện nhóm luân phiên trùng lặp có nguy cơ backtracking chậm (ReDoS).',
      en: 'Detected duplicate alternation inside a quantified group (ReDoS risk).',
    };
  }

  return null;
}

export function buildRegexSegments(
  source: string,
  matches: RegexMatchEntry[],
): RegexHighlightSegment[] {
  if (matches.length === 0) {
    return [{ text: source, isMatch: false }];
  }
  const segments: RegexHighlightSegment[] = [];
  let cursor = 0;

  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    if (match.index < cursor) continue;
    if (match.index > cursor) {
      segments.push({ text: source.slice(cursor, match.index), isMatch: false });
    }
    if (match.length > 0) {
      segments.push({
        text: source.slice(match.index, match.index + match.length),
        isMatch: true,
        matchOrder: i + 1,
      });
      cursor = match.index + match.length;
    }
  }

  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), isMatch: false });
  }
  return segments;
}

export function testRegex(options: {
  pattern: string;
  flags: string;
  text: string;
  replacement?: string;
  maxInputBytes: number;
  maxMatches: number;
}): EngineResult<RegexTestOutput> {
  const started = nowMs();

  if (options.pattern.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_PATTERN',
        message: {
          vi: 'Vui lòng nhập biểu thức chính quy (pattern).',
          en: 'Please enter a regular expression pattern.',
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const textBytes = getUtf8ByteLength(options.text);
  if (textBytes > options.maxInputBytes) {
    return {
      ok: false,
      error: {
        code: 'INPUT_TOO_LARGE',
        message: {
          vi: `Văn bản kiểm thử (${formatBytes(textBytes)}) vượt giới hạn ${formatBytes(options.maxInputBytes)} của gói hiện tại.`,
          en: `Test text (${formatBytes(textBytes)}) exceeds your plan limit of ${formatBytes(options.maxInputBytes)}.`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const safetyIssue = checkRegexSafety(options.pattern);
  if (safetyIssue) {
    return {
      ok: false,
      error: {
        code: 'UNSAFE_REGEX_PATTERN',
        message: safetyIssue,
      },
      durationMs: nowMs() - started,
    };
  }

  const normalizedFlags = normalizeRegexFlags(options.flags);
  let regex: RegExp;
  try {
    regex = new RegExp(options.pattern, normalizedFlags);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'INVALID_REGEX',
        message: {
          vi: `Biểu thức Regex không hợp lệ: ${err instanceof Error ? err.message : String(err)}`,
          en: `Invalid regular expression: ${err instanceof Error ? err.message : String(err)}`,
        },
      },
      durationMs: nowMs() - started,
    };
  }

  const matches: RegexMatchEntry[] = [];
  let truncated = false;
  const warnings: LocalizedText[] = [];

  if (normalizedFlags.includes('g')) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(options.text)) !== null) {
      if (matches.length >= options.maxMatches) {
        truncated = true;
        break;
      }
      matches.push({
        index: m.index,
        length: m[0].length,
        value: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v ?? ''])) : {},
      });
      // Prevent infinite loop on zero-length matches
      if (m[0].length === 0) {
        regex.lastIndex += 1;
        if (regex.lastIndex > options.text.length) break;
      }
    }
  } else {
    const m = regex.exec(options.text);
    if (m) {
      matches.push({
        index: m.index,
        length: m[0].length,
        value: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v ?? ''])) : {},
      });
    }
  }

  if (truncated) {
    warnings.push({
      vi: `Đã đạt giới hạn hiển thị ${options.maxMatches} kết quả khớp của gói hiện tại.`,
      en: `Display capped at ${options.maxMatches} matches for your current plan.`,
    });
  }

  let replacedText: string | null = null;
  if (typeof options.replacement === 'string' && options.replacement.length > 0) {
    const replaceRegex = new RegExp(options.pattern, normalizedFlags);
    replacedText = options.text.replace(replaceRegex, options.replacement);
  }

  return {
    ok: true,
    data: {
      pattern: options.pattern,
      flags: normalizedFlags,
      matchCount: matches.length,
      truncated,
      matches,
      segments: buildRegexSegments(options.text, matches),
      replacedText,
    },
    warnings: warnings.length > 0 ? warnings : undefined,
    durationMs: Math.max(0, nowMs() - started),
  };
}
