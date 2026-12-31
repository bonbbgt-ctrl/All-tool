const SENSITIVE_KEY_PATTERN =
  /pass(word)?|secret|token|cookie|authorization|api[-_]?key|smtp[-_]?pass|database[-_]?url|hash|credential/i;

/**
 * Recursively strips any secret, token, password, cookie, or hash fields before
 * persisting or returning audit log JSON payloads.
 */
export function sanitizeAuditPayload(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined) {
    return value ?? null;
  }
  if (typeof value === 'string') {
    if (value.startsWith('$argon2')) {
      return '[REDACTED]';
    }
    return value.length > 500 ? `${value.slice(0, 500)}…` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeAuditPayload(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        clean[key] = '[REDACTED]';
      } else {
        clean[key] = sanitizeAuditPayload(val, depth + 1);
      }
    }
    return clean;
  }
  return String(value);
}

export function sanitizeAuditRecord(
  input: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!input) {
    return {};
  }
  const result = sanitizeAuditPayload(input);
  return result && typeof result === 'object' && !Array.isArray(result)
    ? (result as Record<string, unknown>)
    : {};
}
