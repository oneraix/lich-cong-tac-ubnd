import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface RateLimitBucket {
  failures: number;
  windowStartedAt: number;
  blockedUntil: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_DURATION_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_IP_USER = 5;
const MAX_FAILURES_PER_IP = 15;
const MAX_TRACKED_KEYS = 2000;

@Injectable()
export class LoginRateLimiterService {
  private readonly ipUserBuckets = new Map<string, RateLimitBucket>();
  private readonly ipBuckets = new Map<string, RateLimitBucket>();

  assertAllowed(ip: string, username: string): void {
    const now = Date.now();
    this.pruneIfNeeded(now);

    const ipUserKey = this.makeIpUserKey(ip, username);
    const retryAfterSeconds = Math.max(
      this.getRetryAfterSeconds(this.ipUserBuckets.get(ipUserKey), now),
      this.getRetryAfterSeconds(this.ipBuckets.get(ip), now),
    );

    if (retryAfterSeconds > 0) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau ${Math.ceil(retryAfterSeconds / 60)} phút.`,
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  recordFailure(ip: string, username: string): void {
    const now = Date.now();
    this.incrementBucket(
      this.ipUserBuckets,
      this.makeIpUserKey(ip, username),
      MAX_FAILURES_PER_IP_USER,
      now,
    );
    this.incrementBucket(this.ipBuckets, ip, MAX_FAILURES_PER_IP, now);
  }

  recordSuccess(ip: string, username: string): void {
    this.ipUserBuckets.delete(this.makeIpUserKey(ip, username));
  }

  private makeIpUserKey(ip: string, username: string): string {
    return `${ip}:${username.trim().toLowerCase()}`;
  }

  private getRetryAfterSeconds(bucket: RateLimitBucket | undefined, now: number): number {
    if (!bucket || bucket.blockedUntil <= now) {
      return 0;
    }
    return Math.ceil((bucket.blockedUntil - now) / 1000);
  }

  private incrementBucket(
    store: Map<string, RateLimitBucket>,
    key: string,
    maxFailures: number,
    now: number,
  ): void {
    const existing = store.get(key);
    if (!existing || now - existing.windowStartedAt > WINDOW_MS) {
      store.set(key, {
        failures: 1,
        windowStartedAt: now,
        blockedUntil: maxFailures <= 1 ? now + BLOCK_DURATION_MS : 0,
      });
      return;
    }

    existing.failures += 1;
    if (existing.failures >= maxFailures) {
      existing.blockedUntil = now + BLOCK_DURATION_MS;
    }
  }

  private pruneIfNeeded(now: number): void {
    if (
      this.ipUserBuckets.size <= MAX_TRACKED_KEYS &&
      this.ipBuckets.size <= MAX_TRACKED_KEYS
    ) {
      return;
    }
    for (const store of [this.ipUserBuckets, this.ipBuckets]) {
      for (const [key, bucket] of store.entries()) {
        const isExpired =
          now - bucket.windowStartedAt > WINDOW_MS && bucket.blockedUntil <= now;
        if (isExpired) {
          store.delete(key);
        }
      }
    }
  }
}
