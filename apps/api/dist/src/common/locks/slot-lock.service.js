"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var SlotLockService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlotLockService = void 0;
const common_1 = require("@nestjs/common");
const ioredis_1 = require("ioredis");
let SlotLockService = SlotLockService_1 = class SlotLockService {
    constructor() {
        this.logger = new common_1.Logger(SlotLockService_1.name);
        this.redis = null;
        this.memoryLocks = new Map();
    }
    async onModuleInit() {
        const host = process.env.REDIS_HOST || 'localhost';
        const port = parseInt(process.env.REDIS_PORT || '6379', 10);
        try {
            this.redis = new ioredis_1.default({
                host,
                port,
                maxRetriesPerRequest: 1,
                retryStrategy: () => null,
                lazyConnect: true,
            });
            await this.redis.connect();
            this.logger.log(`Connected to Redis at ${host}:${port} for distributed locking`);
        }
        catch (err) {
            this.logger.warn(`Redis not available (${err.message}). Falling back to high-concurrency In-Memory Lock engine.`);
            this.redis = null;
        }
    }
    async onModuleDestroy() {
        if (this.redis) {
            try {
                await this.redis.quit();
            }
            catch (err) {
            }
        }
    }
    async acquireLock(doctorId, startAtIso, ttlMs = 5000) {
        const key = `lock:slot:${doctorId}:${startAtIso}`;
        const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
        if (this.redis) {
            try {
                const result = await this.redis.set(key, token, 'PX', ttlMs, 'NX');
                return result === 'OK' ? token : null;
            }
            catch (err) {
                this.logger.warn(`Redis lock acquisition error, using fallback: ${err.message}`);
            }
        }
        const now = Date.now();
        const existing = this.memoryLocks.get(key);
        if (existing && existing.expiresAt > now) {
            return null;
        }
        this.memoryLocks.set(key, { token, expiresAt: now + ttlMs });
        return token;
    }
    async releaseLock(doctorId, startAtIso, token) {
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
            }
            catch (err) {
                this.logger.warn(`Redis lock release error: ${err.message}`);
            }
        }
        const existing = this.memoryLocks.get(key);
        if (existing && existing.token === token) {
            this.memoryLocks.delete(key);
            return true;
        }
        return false;
    }
};
exports.SlotLockService = SlotLockService;
exports.SlotLockService = SlotLockService = SlotLockService_1 = __decorate([
    (0, common_1.Injectable)()
], SlotLockService);
//# sourceMappingURL=slot-lock.service.js.map