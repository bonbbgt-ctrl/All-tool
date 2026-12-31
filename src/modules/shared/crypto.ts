import crypto from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// OWASP-aligned Argon2id parameters: 19 MiB memory, 2 iterations, 1 lane.
const ARGON2ID_OPTIONS = {
  algorithm: 2 as const, // Algorithm.Argon2id
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

let dummyHashPromise: Promise<string> | null = null;

export async function hashPasswordArgon2id(plainPassword: string): Promise<string> {
  return hash(plainPassword, ARGON2ID_OPTIONS);
}

export async function verifyPasswordArgon2id(
  passwordHash: string,
  plainPassword: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, plainPassword);
  } catch {
    return false;
  }
}

/**
 * Performs a real Argon2id verification against a cached random dummy hash
 * when an email is not found, narrowing timing differences on login.
 */
export async function verifyDummyPassword(plainPassword: string): Promise<void> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPasswordArgon2id(crypto.randomBytes(32).toString('hex'));
  }
  const dummyHash = await dummyHashPromise;
  await verifyPasswordArgon2id(dummyHash, plainPassword);
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signCsrfValue(nonce: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(nonce, 'utf8').digest('base64url');
}

export function createCsrfToken(secret: string): string {
  const nonce = crypto.randomBytes(24).toString('base64url');
  const sig = signCsrfValue(nonce, secret);
  return `${nonce}.${sig}`;
}

export function verifyCsrfTokenFormat(token: string, secret: string): boolean {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) {
    return false;
  }
  const nonce = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!nonce || !sig) {
    return false;
  }
  const expected = signCsrfValue(nonce, secret);
  return timingSafeEqualStrings(sig, expected);
}
