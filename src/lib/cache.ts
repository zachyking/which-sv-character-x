/**
 * Caching infrastructure with Redis and in-memory fallback
 * Provides a unified interface for caching with automatic fallback
 */

import { createClient, RedisClientType } from 'redis';
import { cacheConfig, isRedisEnabled, getCacheTTL } from './config';
import { analyticsService } from '../services/analytics';

// Cache interface for consistent API
export interface CacheClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  disconnect(): Promise<void>;
}

// In-memory cache implementation for fallback
class MemoryCache implements CacheClient {
  private cache = new Map<string, { value: string; expiresAt: number }>();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(
      () => {
        this.cleanup();
      },
      5 * 60 * 1000
    );
  }

  async get(key: string): Promise<string | null> {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  async set(
    key: string,
    value: string,
    ttlSeconds = cacheConfig.defaultTTL
  ): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    if (!entry) return false;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  async disconnect(): Promise<void> {
    clearInterval(this.cleanupInterval);
    this.cache.clear();
  }

  private cleanup(): void {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    for (const [key, entry] of entries) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  // Get cache stats for monitoring
  getStats() {
    return {
      size: this.cache.size,
      type: 'memory' as const,
    };
  }
}

// Redis cache implementation
class RedisCache implements CacheClient {
  private client: RedisClientType;
  private connected = false;

  constructor(redisUrl: string) {
    this.client = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000,
      },
    });

    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
      this.connected = false;
    });

    this.client.on('connect', () => {
      console.log('Redis Client Connected');
      this.connected = true;
    });

    this.client.on('disconnect', () => {
      console.log('Redis Client Disconnected');
      this.connected = false;
    });
  }

  private async ensureConnected(): Promise<void> {
    if (!this.connected) {
      await this.client.connect();
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      await this.ensureConnected();
      const result = await this.client.get(key);
      return result as string | null;
    } catch (error) {
      console.error('Redis GET error:', error);
      throw error;
    }
  }

  async set(
    key: string,
    value: string,
    ttlSeconds = cacheConfig.defaultTTL
  ): Promise<void> {
    try {
      await this.ensureConnected();
      await this.client.setEx(key, ttlSeconds, value);
    } catch (error) {
      console.error('Redis SET error:', error);
      throw error;
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.ensureConnected();
      await this.client.del(key);
    } catch (error) {
      console.error('Redis DEL error:', error);
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.ensureConnected();
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Redis EXISTS error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.client.quit();
    }
  }

  // Get cache stats for monitoring
  async getStats() {
    try {
      await this.ensureConnected();
      const info = await this.client.info('memory');
      return {
        type: 'redis' as const,
        connected: this.connected,
        info,
      };
    } catch (error) {
      return {
        type: 'redis' as const,
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Cache service with automatic fallback
export class CacheService {
  private primaryCache: CacheClient;
  private fallbackCache: MemoryCache;
  private useRedis: boolean;

  constructor() {
    this.fallbackCache = new MemoryCache();
    this.useRedis = isRedisEnabled();

    if (this.useRedis && cacheConfig.redisUrl) {
      this.primaryCache = new RedisCache(cacheConfig.redisUrl);
    } else {
      this.primaryCache = this.fallbackCache;
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      const result = await this.primaryCache.get(key);

      // Track cache operation for analytics
      analyticsService.trackCacheOperation({
        operation: result ? 'hit' : 'miss',
        key,
      });

      return result;
    } catch (error) {
      console.warn(
        'Primary cache failed, falling back to memory cache:',
        error
      );

      // Track cache miss due to error
      analyticsService.trackCacheOperation({
        operation: 'miss',
        key,
      });

      if (this.useRedis) {
        const fallbackResult = await this.fallbackCache.get(key);

        // Track fallback cache operation
        analyticsService.trackCacheOperation({
          operation: fallbackResult ? 'hit' : 'miss',
          key,
        });

        return fallbackResult;
      }
      throw error;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      await this.primaryCache.set(key, value, ttlSeconds);

      // Track cache set operation
      analyticsService.trackCacheOperation({
        operation: 'set',
        key,
        ttl: ttlSeconds,
      });

      // Also set in fallback cache if using Redis
      if (this.useRedis) {
        await this.fallbackCache.set(key, value, ttlSeconds);
      }
    } catch (error) {
      console.warn('Primary cache failed, using fallback cache:', error);
      if (this.useRedis) {
        await this.fallbackCache.set(key, value, ttlSeconds);

        // Track fallback cache set operation
        analyticsService.trackCacheOperation({
          operation: 'set',
          key,
          ttl: ttlSeconds,
        });
      } else {
        throw error;
      }
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.primaryCache.del(key);
      if (this.useRedis) {
        await this.fallbackCache.del(key);
      }
    } catch (error) {
      console.warn('Primary cache delete failed:', error);
      if (this.useRedis) {
        await this.fallbackCache.del(key);
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      return await this.primaryCache.exists(key);
    } catch (error) {
      console.warn('Primary cache exists check failed, using fallback:', error);
      if (this.useRedis) {
        return await this.fallbackCache.exists(key);
      }
      return false;
    }
  }

  async disconnect(): Promise<void> {
    await Promise.all([
      this.primaryCache.disconnect(),
      this.fallbackCache.disconnect(),
    ]);
  }

  // Cache key generation utilities with versioning
  generateAnalysisKey(
    username: string,
    options?: { includeRetweets?: boolean; maxTweets?: number }
  ): string {
    const normalizedUsername = username.toLowerCase().replace(/[^a-z0-9]/g, '');
    const version = 'v1';
    const baseKey = `${version}:analysis:${normalizedUsername}`;

    if (options && Object.keys(options).length > 0) {
      // Create deterministic hash for options
      const sortedKeys = Object.keys(options).sort();
      const optionsStr = JSON.stringify(options, sortedKeys);

      // Simple hash function for better distribution
      let hash = 0;
      for (let i = 0; i < optionsStr.length; i++) {
        const char = optionsStr.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      const optionsHash = Math.abs(hash).toString(36).slice(0, 8);
      return `${baseKey}:${optionsHash}`;
    }
    return baseKey;
  }

  generateUserKey(username: string): string {
    const normalizedUsername = username.toLowerCase().replace(/[^a-z0-9]/g, '');
    return `v1:user:${normalizedUsername}`;
  }

  generateStatsKey(): string {
    return 'v1:stats:cache';
  }

  // Determine cache TTL based on username patterns and follower count
  private determineCacheTTL(username: string, followerCount?: number): number {
    // If we have follower count, use it for precise TTL calculation
    if (followerCount !== undefined) {
      return getCacheTTL(followerCount);
    }

    // Fallback: estimate based on username patterns
    const normalizedUsername = username.toLowerCase();

    // Popular crypto accounts (longer cache)
    const cryptoInfluencers = [
      'elonmusk',
      'vitalikbuterin',
      'cz_binance',
      'saylor',
      'aantonop',
    ];
    if (
      cryptoInfluencers.some((influencer) =>
        normalizedUsername.includes(influencer)
      )
    ) {
      return getCacheTTL(1000000); // Treat as large account
    }

    // Verified-looking accounts (medium cache)
    if (
      normalizedUsername.length <= 15 &&
      !normalizedUsername.includes('_') &&
      !normalizedUsername.match(/\d{4,}/)
    ) {
      return getCacheTTL(50000); // Treat as medium account
    }

    // Default to small account TTL
    return getCacheTTL(500);
  }

  // Cache with automatic TTL based on follower count and username patterns
  async setAnalysisResult(
    username: string,
    result: any,
    followerCount?: number,
    options?: { includeRetweets?: boolean; maxTweets?: number }
  ): Promise<void> {
    const key = this.generateAnalysisKey(username, options);
    const ttl = this.determineCacheTTL(username, followerCount);

    const cacheData = {
      result,
      timestamp: Date.now(),
      followerCount: followerCount || null,
      expiresAt: Date.now() + ttl * 1000,
      version: '1.0',
      username: username.toLowerCase(),
      options: options || null,
    };

    const value = JSON.stringify(cacheData);
    await this.set(key, value, ttl);

    // Update cache statistics
    await this.updateCacheStats('analysis', 'set');
  }

  async getAnalysisResult(
    username: string,
    options?: { includeRetweets?: boolean; maxTweets?: number }
  ): Promise<{
    result: any;
    metadata: { timestamp: number; followerCount?: number; cached: boolean };
  } | null> {
    const key = this.generateAnalysisKey(username, options);
    const cached = await this.get(key);

    if (!cached) {
      await this.updateCacheStats('analysis', 'miss');
      return null;
    }

    try {
      const parsed = JSON.parse(cached);

      // Validate cache structure
      if (!parsed.result || !parsed.timestamp || !parsed.version) {
        console.warn('Invalid cache structure, removing entry');
        await this.del(key);
        await this.updateCacheStats('analysis', 'miss');
        return null;
      }

      await this.updateCacheStats('analysis', 'hit');

      return {
        result: parsed.result,
        metadata: {
          timestamp: parsed.timestamp,
          followerCount: parsed.followerCount,
          cached: true,
        },
      };
    } catch (error) {
      console.warn('Failed to parse cached result:', error);
      await this.del(key); // Remove corrupted cache entry
      await this.updateCacheStats('analysis', 'miss');
      return null;
    }
  }

  // Cache invalidation by pattern
  async invalidateUserCache(username: string): Promise<void> {
    const patterns = [
      this.generateAnalysisKey(username),
      this.generateUserKey(username),
    ];

    for (const pattern of patterns) {
      await this.del(pattern);
    }
  }

  // Batch cache operations for efficiency
  async setMultiple(
    entries: Array<{ key: string; value: string; ttl?: number }>
  ): Promise<void> {
    const promises = entries.map((entry) =>
      this.set(entry.key, entry.value, entry.ttl)
    );
    await Promise.all(promises);
  }

  async getMultiple(keys: string[]): Promise<Record<string, string | null>> {
    const promises = keys.map(async (key) => ({
      key,
      value: await this.get(key),
    }));
    const results = await Promise.all(promises);

    return results.reduce(
      (acc, { key, value }) => {
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string | null>
    );
  }

  // Cache statistics tracking
  private async updateCacheStats(
    operation: string,
    type: 'hit' | 'miss' | 'set'
  ): Promise<void> {
    try {
      const statsKey = this.generateStatsKey();
      const existing = await this.get(statsKey);

      let stats = {
        hits: 0,
        misses: 0,
        sets: 0,
        operations: {} as Record<
          string,
          { hits: number; misses: number; sets: number }
        >,
      };

      if (existing) {
        try {
          stats = JSON.parse(existing);
        } catch {
          // Reset stats if corrupted
        }
      }

      // Update global stats
      const statKey = `${type}s` as keyof typeof stats;
      if (typeof stats[statKey] === 'number') {
        (stats[statKey] as number) += 1;
      }

      // Update operation-specific stats
      if (!stats.operations[operation]) {
        stats.operations[operation] = { hits: 0, misses: 0, sets: 0 };
      }
      const opStatKey =
        `${type}s` as keyof (typeof stats.operations)[typeof operation];
      stats.operations[operation][opStatKey] += 1;

      // Cache stats for 24 hours
      await this.set(statsKey, JSON.stringify(stats), 86400);
    } catch (error) {
      // Don't fail the main operation if stats update fails
      console.warn('Failed to update cache stats:', error);
    }
  }

  // Get comprehensive cache statistics
  async getStats() {
    const memoryStats = this.fallbackCache.getStats();

    // Get application-level cache statistics
    let appStats = null;
    try {
      const statsKey = this.generateStatsKey();
      const cached = await this.get(statsKey);
      if (cached) {
        appStats = JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Failed to retrieve cache stats:', error);
    }

    if (this.useRedis && this.primaryCache !== this.fallbackCache) {
      const redisStats = await (this.primaryCache as RedisCache).getStats();
      return {
        primary: redisStats,
        fallback: memoryStats,
        application: appStats,
        cacheType: 'redis-with-fallback' as const,
      };
    }

    return {
      primary: memoryStats,
      application: appStats,
      cacheType: 'memory-only' as const,
    };
  }

  // Get cache hit rate
  async getCacheHitRate(): Promise<number> {
    try {
      const stats = await this.getStats();
      if (stats.application) {
        const { hits, misses } = stats.application;
        const total = hits + misses;
        return total > 0 ? hits / total : 0;
      }
    } catch (error) {
      console.warn('Failed to calculate hit rate:', error);
    }
    return 0;
  }

  // Clear all cache entries (use with caution)
  async clearAll(): Promise<void> {
    if (this.useRedis && this.primaryCache !== this.fallbackCache) {
      // For Redis, we can't easily clear all our keys without affecting others
      // This would require a more sophisticated approach in production
      console.warn(
        'clearAll() not implemented for Redis to avoid affecting other applications'
      );
    } else {
      // For memory cache, we can clear everything
      this.fallbackCache = new MemoryCache();
      this.primaryCache = this.fallbackCache;
    }
  }
}

// Singleton instance
let cacheService: CacheService | null = null;

export function getCacheService(): CacheService {
  if (!cacheService) {
    cacheService = new CacheService();
  }
  return cacheService;
}

// Cleanup function for graceful shutdown
export async function closeCacheConnections(): Promise<void> {
  if (cacheService) {
    await cacheService.disconnect();
    cacheService = null;
  }
}
