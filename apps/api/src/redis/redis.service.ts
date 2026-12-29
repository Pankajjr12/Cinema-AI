
import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from "@nestjs/common";

import { Redis } from "ioredis";

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(RedisService.name);
    private readonly redis: Redis;

    constructor() {
        const redisUrl = process.env.REDIS_URL;

        if (!redisUrl?.trim()) {
            throw new Error("REDIS_URL is missing from environment variables");
        }

        try {
            const parsedUrl = new URL(redisUrl);

            if (!["redis:", "rediss:"].includes(parsedUrl.protocol)) {
                throw new Error("Invalid Redis protocol");
            }
        } catch {
            throw new Error("REDIS_URL must be a valid Redis connection URL");
        }

        this.redis = new Redis(redisUrl, {
            lazyConnect: true,
            connectTimeout: 10000,
            maxRetriesPerRequest: 1,
            enableOfflineQueue: false,
            retryStrategy: (times: number) => Math.min(times * 500, 5000),
        });

        this.redis.on("connect", () => {
            this.logger.log("Redis connection established");
        });

        this.redis.on("ready", () => {
            this.logger.log("Redis is ready");
        });

        this.redis.on("error", (error: Error) => {
            this.logger.error(`Redis connection error: ${error.message}`);
        });

        this.redis.on("reconnecting", () => {
            this.logger.warn("Redis reconnecting...");
        });
    }

    async onModuleInit(): Promise<void> {
        try {
            await this.redis.connect();
            await this.redis.ping();

            this.logger.log("Redis health check successful");
        } catch (error) {
            const message =
                error instanceof Error ? error.message : String(error);

            this.logger.error(`Redis initialization failed: ${message}`);
        }
    }

    async get<T>(key: string): Promise<T | null> {
        try {
            const value = await this.redis.get(key);

            if (value === null) {
                return null;
            }

            return JSON.parse(value) as T;
        } catch (error) {
            this.logCacheError("GET", key, error);
            return null;
        }
    }

    async set(
        key: string,
        value: unknown,
        ttlSeconds = 60,
    ): Promise<boolean> {
        try {
            if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
                throw new Error("Cache TTL must be a positive integer");
            }

            await this.redis.set(
                key,
                JSON.stringify(value),
                "EX",
                ttlSeconds,
            );

            return true;
        } catch (error) {
            this.logCacheError("SET", key, error);
            return false;
        }
    }

    async del(key: string): Promise<boolean> {
        try {
            await this.redis.del(key);
            return true;
        } catch (error) {
            this.logCacheError("DEL", key, error);
            return false;
        }
    }

    async delByPattern(pattern: string): Promise<number> {
        let cursor = "0";
        let deletedCount = 0;

        try {
            do {
                const [nextCursor, keys] = await this.redis.scan(
                    cursor,
                    "MATCH",
                    pattern,
                    "COUNT",
                    100,
                );

                cursor = nextCursor;

                if (keys.length > 0) {
                    deletedCount += await this.redis.del(...keys);
                }
            } while (cursor !== "0");

            return deletedCount;
        } catch (error) {
            this.logCacheError("SCAN/DEL", pattern, error);
            return deletedCount;
        }
    }

    async ping(): Promise<string> {
        return this.redis.ping();
    }

    isReady(): boolean {
        return this.redis.status === "ready";
    }

    async onModuleDestroy(): Promise<void> {
        try {
            if (this.redis.status === "ready") {
                await this.redis.quit();
            } else {
                this.redis.disconnect();
            }

            this.logger.log("Redis connection closed");
        } catch (error) {
            this.redis.disconnect();

            const message =
                error instanceof Error ? error.message : String(error);

            this.logger.warn(`Redis shutdown warning: ${message}`);
        }
    }

    private logCacheError(
        operation: string,
        key: string,
        error: unknown,
    ): void {
        const message =
            error instanceof Error ? error.message : String(error);

        this.logger.warn(
            `Redis ${operation} failed: ${message}`
        );
    }
}
