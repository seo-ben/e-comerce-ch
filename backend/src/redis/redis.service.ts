import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
    private client: Redis | null = null;
    private memoryFallback = new Map<string, { value: string; expiresAt?: number }>();

    constructor() {
        if (process.env.NODE_ENV !== 'test' && process.env.REDIS_HOST) {
            try {
                this.client = new Redis({
                    host: process.env.REDIS_HOST || 'localhost',
                    port: Number(process.env.REDIS_PORT || 6379),
                    password: process.env.REDIS_PASSWORD || undefined,
                    lazyConnect: true,
                    maxRetriesPerRequest: 1,
                });
                this.client.on('error', () => {
                    // Fallback gracefully to in-memory cache if Redis is unavailable
                });
            } catch {
                this.client = null;
            }
        }
    }

    async get<T>(key: string): Promise<T | null> {
        if (this.client && this.client.status === 'ready') {
            const raw = await this.client.get(key);
            return raw ? (JSON.parse(raw) as T) : null;
        }
        const entry = this.memoryFallback.get(key);
        if (!entry) return null;
        if (entry.expiresAt && Date.now() > entry.expiresAt) {
            this.memoryFallback.delete(key);
            return null;
        }
        return JSON.parse(entry.value) as T;
    }

    async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
        const serialized = JSON.stringify(value);
        if (this.client && this.client.status === 'ready') {
            await this.client.set(key, serialized, 'EX', ttlSeconds);
            return;
        }
        this.memoryFallback.set(key, {
            value: serialized,
            expiresAt: Date.now() + ttlSeconds * 1000,
        });
    }

    async del(key: string): Promise<void> {
        if (this.client && this.client.status === 'ready') {
            await this.client.del(key);
        }
        this.memoryFallback.delete(key);
    }

    async delByPrefix(prefix: string): Promise<void> {
        for (const k of this.memoryFallback.keys()) {
            if (k.startsWith(prefix)) this.memoryFallback.delete(k);
        }
        if (this.client && this.client.status === 'ready') {
            const keys = await this.client.keys(`${prefix}*`);
            if (keys.length > 0) await this.client.del(...keys);
        }
    }

    async onModuleDestroy() {
        if (this.client) {
            await this.client.quit().catch(() => {});
        }
    }
}
