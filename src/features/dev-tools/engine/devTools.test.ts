import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQueryString,
  buildRegexSegments,
  checkRegexSafety,
  compareHashes,
  computeDigestHex,
  computeMd5Hex,
  decodeBase64,
  decodeJwt,
  decodeUrl,
  encodeBase64,
  encodeUrl,
  findDuplicateJsonKeys,
  formatJson,
  formatUuidList,
  generateAllHashes,
  generateUuidBatch,
  generateUuidV4,
  generateUuidV7,
  minifyJson,
  parseQueryString,
  testRegex,
  validateJson,
  validateUuid,
} from './index';
import { TOOL_SIZE_LIMITS } from '../types';

function encodeBase64Url(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

test('JSON Formatter: formats, minifies, sorts keys, handles Unicode & large payloads', () => {
  const empty = formatJson('   ', { maxInputBytes: 1024 });
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.error.code, 'EMPTY_INPUT');

  const raw = '{"z":"Xin chào 🚀","a":[3,2,1],"b":{"y":true,"x":null}}';
  const pretty = formatJson(raw, { indent: 2, sortKeys: true, maxInputBytes: 4096 });
  assert.equal(pretty.ok, true);
  if (pretty.ok) {
    assert.equal(pretty.data.stats.rootType, 'object');
    assert.equal(pretty.data.stats.keys, 5);
    assert.equal(pretty.data.stats.elements, 3);
    assert.ok(pretty.data.formatted.indexOf('"a"') < pretty.data.formatted.indexOf('"z"'));
    assert.ok(pretty.data.formatted.includes('Xin chào 🚀'));
  }

  const mini = minifyJson(pretty.ok ? pretty.data.formatted : raw, { maxInputBytes: 4096 });
  assert.equal(mini.ok, true);
  if (mini.ok) {
    assert.ok(!mini.data.formatted.includes('\n'));
    assert.ok(mini.data.outputBytes < mini.data.inputBytes);
  }

  const big = JSON.stringify({ items: Array.from({ length: 5000 }, (_, i) => ({ id: i, text: 'Dữ liệu lớn' })) });
  const freeRejected = formatJson(big, { maxInputBytes: TOOL_SIZE_LIMITS['json-formatter'].free.maxInputBytes });
  assert.equal(freeRejected.ok, false);
  if (!freeRejected.ok) assert.equal(freeRejected.error.code, 'INPUT_TOO_LARGE');

  const proAccepted = formatJson(big, { indent: 2, maxInputBytes: TOOL_SIZE_LIMITS['json-formatter'].pro.maxInputBytes });
  assert.equal(proAccepted.ok, true);
});

test('JSON Validator: pinpoints syntax errors, trailing commas, and duplicate keys', () => {
  const invalid = '{\n  "name": "ToolNova",\n  "bad": [1, 2,],\n}';
  const res = validateJson(invalid, { maxInputBytes: 4096 });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.error.code, 'INVALID_JSON');
    assert.ok((res.error.line ?? 0) >= 3);
    assert.ok(res.error.message.vi.includes('dấu phẩy thừa'));
    assert.ok(res.error.message.en.includes('trailing comma'));
  }

  const dupesInput = '{"id": 1, "name": "A", "id": 2, "nested": {"k": 1, "k": 2}}';
  assert.deepEqual(findDuplicateJsonKeys(dupesInput), ['id', 'k']);
  const validWithDupes = validateJson(dupesInput, { maxInputBytes: 4096 });
  assert.equal(validWithDupes.ok, true);
  if (validWithDupes.ok) {
    assert.deepEqual(validWithDupes.data.duplicateKeys, ['id', 'k']);
    assert.ok((validWithDupes.warnings?.length ?? 0) > 0);
  }
});

test('Base64 Encode/Decode: UTF-8 Unicode, URL-safe, invalid input & size guard', () => {
  const sample = 'ToolNova – Công cụ tiếng Việt 🌐 100%';
  const enc = encodeBase64(sample, { maxInputBytes: 4096 });
  assert.equal(enc.ok, true);
  if (enc.ok) {
    const dec = decodeBase64(enc.data.output, { maxInputBytes: 4096 });
    assert.equal(dec.ok, true);
    if (dec.ok) assert.equal(dec.data.output, sample);
  }

  const urlSafeEnc = encodeBase64('subjects?_d=1&x=>>??', {
    urlSafe: true,
    stripPadding: true,
    maxInputBytes: 4096,
  });
  assert.equal(urlSafeEnc.ok, true);
  if (urlSafeEnc.ok) {
    assert.ok(!urlSafeEnc.data.output.includes('+'));
    assert.ok(!urlSafeEnc.data.output.includes('/'));
    assert.ok(!urlSafeEnc.data.output.includes('='));
    const urlSafeDec = decodeBase64(urlSafeEnc.data.output, { urlSafe: true, maxInputBytes: 4096 });
    assert.equal(urlSafeDec.ok, true);
    if (urlSafeDec.ok) assert.equal(urlSafeDec.data.output, 'subjects?_d=1&x=>>??');
  }

  assert.equal(encodeBase64('', { maxInputBytes: 100 }).ok, false);
  assert.equal(decodeBase64('not*valid*base64', { maxInputBytes: 100 }).ok, false);
  assert.equal(decodeBase64('abcde', { maxInputBytes: 100 }).ok, false);

  const oversized = 'A'.repeat(TOOL_SIZE_LIMITS['base64-encoder'].free.maxInputBytes + 10);
  const limited = encodeBase64(oversized, { maxInputBytes: TOOL_SIZE_LIMITS['base64-encoder'].free.maxInputBytes });
  assert.equal(limited.ok, false);
  if (!limited.ok) assert.equal(limited.error.code, 'INPUT_TOO_LARGE');
});

test('URL Encode/Decode & Query Parser: handles component, full URL, Unicode, malformed %XX', () => {
  const value = 'Xin chào thế giới & a=1/b?c=🚀';
  const encComp = encodeUrl(value, { mode: 'component', maxInputBytes: 4096 });
  assert.equal(encComp.ok, true);
  if (encComp.ok) {
    assert.ok(encComp.data.output.includes('%26'));
    const decComp = decodeUrl(encComp.data.output, { mode: 'component', maxInputBytes: 4096 });
    assert.equal(decComp.ok, true);
    if (decComp.ok) assert.equal(decComp.data.output, value);
  }

  const fullUrl = 'https://toolnova.example/vi/search?q=định dạng json';
  const encFull = encodeUrl(fullUrl, { mode: 'full', maxInputBytes: 4096 });
  assert.equal(encFull.ok, true);
  if (encFull.ok) {
    assert.ok(encFull.data.output.startsWith('https://toolnova.example/vi/search?q='));
  }

  const plusDecoded = decodeUrl('Xin+ch%C3%A0o+ToolNova', {
    mode: 'component',
    plusAsSpace: true,
    maxInputBytes: 4096,
  });
  assert.equal(plusDecoded.ok, true);
  if (plusDecoded.ok) assert.equal(plusDecoded.data.output, 'Xin chào ToolNova');

  const malformed = decodeUrl('%E0%A4%A', { mode: 'component', maxInputBytes: 4096 });
  assert.equal(malformed.ok, false);
  if (!malformed.ok) assert.equal(malformed.error.code, 'MALFORMED_PERCENT_ENCODING');

  const pairs = parseQueryString('https://example.com/?q=tiếng+việt&page=2#top');
  assert.deepEqual(pairs, [
    { key: 'q', value: 'tiếng việt' },
    { key: 'page', value: '2' },
  ]);
  assert.equal(buildQueryString(pairs), 'q=ti%E1%BA%BFng+vi%E1%BB%87t&page=2');
});

test('UUID Generator: v4, v7 ordering, formatting, batch limit & validator', () => {
  const v4 = generateUuidV4();
  assert.match(v4, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const v4Check = validateUuid(v4);
  assert.equal(v4Check.valid, true);
  assert.equal(v4Check.version, 'v4');

  const olderV7 = generateUuidV7(1_700_000_000_000);
  const newerV7 = generateUuidV7(1_700_000_005_000);
  assert.match(olderV7, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(olderV7 < newerV7, 'UUID v7 must be lexicographically time-ordered');
  assert.equal(validateUuid(olderV7).version, 'v7');

  const batch = generateUuidBatch({
    version: 'v4',
    count: 5,
    maxBatchCount: 20,
    format: { uppercase: true, hyphens: false, separator: 'comma' },
  });
  assert.equal(batch.ok, true);
  if (batch.ok) {
    assert.equal(new Set(batch.data.uuids).size, 5);
    assert.equal(batch.data.formattedOutput.split(', ').length, 5);
    assert.ok(!batch.data.formattedOutput.includes('-'));
  }

  const jsonFormatted = formatUuidList([v4], { braces: true, separator: 'json' });
  assert.deepEqual(JSON.parse(jsonFormatted), [`{${v4}}`]);

  const overLimit = generateUuidBatch({ version: 'v4', count: 50, maxBatchCount: 20, format: {} });
  assert.equal(overLimit.ok, false);
  if (!overLimit.ok) assert.equal(overLimit.error.code, 'BATCH_LIMIT_EXCEEDED');

  assert.equal(validateUuid('invalid-uuid').valid, false);
  assert.equal(validateUuid('00000000-0000-0000-0000-000000000000').version, 'Nil UUID');
});

test('Hash Generator: RFC 1321 MD5 and Web Crypto SHA test vectors + compare', async () => {
  // Known standard vectors for "" and "abc"
  assert.equal(computeMd5Hex(''), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(computeMd5Hex('abc'), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(
    await computeDigestHex('SHA-256', 'abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(
    await computeDigestHex('SHA-1', 'abc'),
    'a9993e364706816aba3e25717850c26c9cd0d89d',
  );

  // Unicode hash consistency
  const unicodeRes = await generateAllHashes('ToolNova tiếng Việt 🔐', {
    uppercase: false,
    maxInputBytes: 4096,
  });
  assert.equal(unicodeRes.ok, true);
  if (unicodeRes.ok) {
    assert.equal(unicodeRes.data.hashes.length, 5);
    const sha256 = unicodeRes.data.hashes.find((h) => h.algorithm === 'SHA-256');
    assert.ok(sha256 && sha256.digest.length === 64);
    assert.equal(compareHashes(sha256.digest.toUpperCase(), unicodeRes.data.hashes)?.algorithm, 'SHA-256');
    assert.equal(compareHashes('deadbeef', unicodeRes.data.hashes), null);
  }

  const emptyRes = await generateAllHashes('', { maxInputBytes: 4096 });
  assert.equal(emptyRes.ok, false);
  if (!emptyRes.ok) assert.equal(emptyRes.error.code, 'EMPTY_INPUT');
});

test('JWT Decoder: decodes Unicode claims locally and NEVER claims signature verification', () => {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: 'user-123',
    name: 'Nguyễn Minh',
    iat: 1_700_000_000,
    exp: 1_900_000_000,
  };
  const validToken = `${encodeBase64Url(JSON.stringify(header))}.${encodeBase64Url(JSON.stringify(payload))}.fake_sig_abc`;

  const res = decodeJwt(`Bearer ${validToken}`, { maxInputBytes: 8192, nowEpochSeconds: 1_750_000_000 });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.signatureVerified, false);
    assert.equal(res.data.timeStatus, 'valid');
    assert.equal(res.data.payload.name, 'Nguyễn Minh');
    assert.equal(res.data.algorithm, 'HS256');
    assert.ok(res.warnings?.some((w) => w.en.includes('NOT verified')));
  }

  const expired = decodeJwt(validToken, { maxInputBytes: 8192, nowEpochSeconds: 1_950_000_000 });
  assert.equal(expired.ok, true);
  if (expired.ok) assert.equal(expired.data.timeStatus, 'expired');

  const wrongParts = decodeJwt('only.two', { maxInputBytes: 8192 });
  assert.equal(wrongParts.ok, false);
  if (!wrongParts.ok) assert.equal(wrongParts.error.code, 'INVALID_JWT_FORMAT');

  const badHeader = decodeJwt('!!!.e30.sig', { maxInputBytes: 8192 });
  assert.equal(badHeader.ok, false);
  if (!badHeader.ok) assert.equal(badHeader.error.code, 'INVALID_JWT_HEADER');
});

test('Regex Tester: groups, named groups, replace preview, Unicode, zero-length & ReDoS guard', () => {
  const res = testRegex({
    pattern: '(?<user>[a-z0-9._-]+)@(?<domain>[a-z0-9.-]+\\.[a-z]{2,})',
    flags: 'gi',
    text: 'Liên hệ: dev@toolnova.io và ADMIN@EXAMPLE.COM',
    replacement: '$<user> [at] $<domain>',
    maxInputBytes: 4096,
    maxMatches: 50,
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.matchCount, 2);
    assert.deepEqual(res.data.matches[0]?.namedGroups, { user: 'dev', domain: 'toolnova.io' });
    assert.equal(res.data.replacedText, 'Liên hệ: dev [at] toolnova.io và ADMIN [at] EXAMPLE.COM');
    const segments = buildRegexSegments('Liên hệ: dev@toolnova.io và ADMIN@EXAMPLE.COM', res.data.matches);
    assert.equal(segments.filter((s) => s.isMatch).length, 2);
  }

  // Zero-length match must terminate cleanly without hanging
  const zeroLen = testRegex({
    pattern: '^',
    flags: 'gm',
    text: 'line1\nline2',
    maxInputBytes: 4096,
    maxMatches: 50,
  });
  assert.equal(zeroLen.ok, true);
  if (zeroLen.ok) assert.equal(zeroLen.data.matchCount, 2);

  // ReDoS guard rejects nested quantifiers
  assert.ok(checkRegexSafety('(a+)+$') !== null);
  const redos = testRegex({
    pattern: '(a+)+',
    flags: 'g',
    text: 'aaaaaaaaaa!',
    maxInputBytes: 4096,
    maxMatches: 50,
  });
  assert.equal(redos.ok, false);
  if (!redos.ok) assert.equal(redos.error.code, 'UNSAFE_REGEX_PATTERN');

  // Invalid regex syntax
  const badSyntax = testRegex({
    pattern: '[unclosed',
    flags: 'g',
    text: 'abc',
    maxInputBytes: 4096,
    maxMatches: 50,
  });
  assert.equal(badSyntax.ok, false);
  if (!badSyntax.ok) assert.equal(badSyntax.error.code, 'INVALID_REGEX');
});
