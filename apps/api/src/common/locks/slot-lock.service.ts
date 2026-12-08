import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class SlotLockService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SlotLockService.name);
  private redis: Redis | null = null;
  private readonly memoryLocks = new Map<string, { token: string; expiresAt: number }>();

  async onModuleInit() {
    const host = process.env.REDIS_HOST || 'localhost';
    const port = parseInt(process.env.REDIS_PORT || '6379', 10);

    try {
      this.redis = new Redis({
        host,
        port,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null, // Do not hang if redis is not available
        lazyConnect: true,
      });

      await this.redis.connect();
      this.logger.log(`Connected to Redis at ${host}:${port} for distributed locking`);
    } catch (err) {
      this.logger.warn(`Redis not available (${err.message}). Falling back to high-concurrency In-Memory Lock engine.`);
      this.redis = null;
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch (err) {
        // ignore on exit
      }
    }
  }

  /**
   * Acquire an exclusive lock on a doctor's slot for a given start time.
   * Returns a lockToken string if acquired, or null if already locked.
   */
  async acquireLock(doctorId: string, startAtIso: string, ttlMs = 5000): Promise<string | null> {
    const key = `lock:slot:${doctorId}:${startAtIso}`;
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);

    if (this.redis) {
      try {
        const result = await this.redis.set(key, token, 'PX', ttlMs, 'NX');
        return result === 'OK' ? token : null;
      } catch (err) {
        this.logger.warn(`Redis lock acquisition error, using fallback: ${err.message}`);
      }
    }

    // In-memory fallback mutex
    const now = Date.now();
    const existing = this.memoryLocks.get(key);
    if (existing && existing.expiresAt > now) {
      return null; // Lock held by concurrent request
    }

    this.memoryLocks.set(key, { token, expiresAt: now + ttlMs });
    return token;
  }

  /**
   * Safely release an acquired lock using the unique token.
   */
  async releaseLock(doctorId: string, startAtIso: string, token: string): Promise<boolean> {
    const key = `lock:slot:${doctorId}:${startAtIso}`;

    if (this.redis) {
      try {
        const luaScript = `
          if redis.call("get", KEYS[1]) == ARGV[1] then
            return redis.call("del", KEYS[1])
          else
            return 0
          end
        `;
        const res = await this.redis.eval(luaScript, 1, key, token);
        return res === 1;
      } catch (err) {
        this.logger.warn(`Redis lock release error: ${err.message}`);
      }
    }

    // In-memory fallback release
    const existing = this.memoryLocks.get(key);
    if (existing && existing.token === token) {
      this.memoryLocks.delete(key);
      return true;
    }
    return false;
  }
}
