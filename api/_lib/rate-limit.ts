import { ApiHttpError } from "./errors.js";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_ENTRIES = 5000;

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Fixed-window limiter kept in module memory. Serverless instances are not
 * shared, so this blunts bursts and accidental loops rather than providing a
 * global quota. Put a durable limiter (Upstash, WAF) in front for stricter needs.
 */
export function enforceRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_ENTRIES) prune(now);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new ApiHttpError(429, "Too many requests. Wait a moment and try again.");
  }

  existing.count += 1;
}
