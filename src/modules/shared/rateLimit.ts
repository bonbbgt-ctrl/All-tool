import type { NextFunction, Request, Response } from 'express';
import { sendError } from './http';

interface Bucket {
  timestamps: number[];
}

export interface RateLimiterOptions {
  name: string;
  windowMs: number;
  maxRequests: number;
  keyFn?: (req: Request) => string;
}

const activeStores: Array<Map<string, Bucket>> = [];

export function resetAllRateLimiters(): void {
  for (const store of activeStores) {
    store.clear();
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

/**
 * In-memory sliding-window rate limiter for authentication & sensitive API endpoints.
 * Note: For multi-instance horizontal scaling in production, swap the backing Map for Redis.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const store = new Map<string, Bucket>();
  activeStores.push(store);
  let sweepCounter = 0;

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const rawKey = options.keyFn ? options.keyFn(req) : getClientIp(req);
    const key = `${options.name}:${rawKey}`;

    sweepCounter++;
    if (sweepCounter % 200 === 0 && store.size > 1000) {
      for (const [k, b] of store.entries()) {
        if (b.timestamps.every((ts) => ts <= cutoff)) {
          store.delete(k);
        }
      }
    }

    const bucket = store.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      sendError(
        req,
        res,
        429,
        'RATE_LIMITED',
        'Too many requests. Please wait before trying again.',
        { retryAfterSeconds: String(retryAfterSec) },
      );
      return;
    }

    bucket.timestamps.push(now);
    store.set(key, bucket);
    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.maxRequests - bucket.timestamps.length)));
    next();
  };
}
