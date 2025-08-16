/**
 * Rate limiting service for API endpoints
 * Implements sliding window rate limiting with Redis/memory fallback
 */

import { getCacheService } from './cache';
import { RateLimitInfo } from '../types/analysis';

export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number; // seconds
  rateLimitInfo: RateLimitInfo;
}

export interface RateLimitConfig {
  windowSizeMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  dailyLimit: number; // Daily limit per client
  keyPrefix: string; // Redis key prefix
}

export class RateLimitService {
  private cacheService = getCacheService();

  // Default rate limit configurations
  private readonly configs = {
    default: {
      windowSizeMs: 60 * 1000, // 1 minute
      maxRequests: 10, // 10 requests per minute
      dailyLimit: 100, // 100 requests per day
      keyPrefix: 'rate_limit',
    },
    premium: {
      windowSizeMs: 60 * 1000, // 1 minute
      maxRequests: 30, // 30 requests per minute
      dailyLimit: 1000, // 1000 requests per day
      keyPrefix: 'rate_limit_premium',
    },
  };

  /**
   * Check if a request is allowed under rate limits
   */
  async checkRateLimit(
    clientId: string,
    clientIP: string,
    configType: 'default' | 'premium' = 'default'
  ): Promise<RateLimitResult> {
    const config = this.configs[configType];
    const now = Date.now();
    const windowStart = now - config.windowSizeMs;

    try {
      // Check sliding window rate limit
      const windowKey = `${config.keyPrefix}:window:${clientId}`;
      const dailyKey = `${config.keyPrefix}:daily:${clientId}:${this.getDayKey(now)}`;

      // Get current window requests
      const windowRequests = await this.getWindowRequests(
        windowKey,
        windowStart,
        now
      );

      // Get daily requests
      const dailyRequests = await this.getDailyRequests(dailyKey);

      // Check limits
      const windowExceeded = windowRequests >= config.maxRequests;
      const dailyExceeded = dailyRequests >= config.dailyLimit;

      if (windowExceeded || dailyExceeded) {
        const retryAfter = windowExceeded
          ? Math.ceil(config.windowSizeMs / 1000)
          : this.getSecondsUntilMidnight();

        return {
          allowed: false,
          retryAfter,
          rateLimitInfo: {
            remaining: Math.max(0, config.maxRequests - windowRequests),
            resetTime: new Date(now + config.windowSizeMs),
            dailyLimit: config.dailyLimit,
            dailyUsed: dailyRequests,
          },
        };
      }

      return {
        allowed: true,
        retryAfter: 0,
        rateLimitInfo: {
          remaining: config.maxRequests - windowRequests - 1,
          resetTime: new Date(now + config.windowSizeMs),
          dailyLimit: config.dailyLimit,
          dailyUsed: dailyRequests,
        },
      };
    } catch (error) {
      console.warn('Rate limit check failed, allowing request:', error);

      // Fail open - allow the request if rate limiting fails
      return {
        allowed: true,
        retryAfter: 0,
        rateLimitInfo: {
          remaining: config.maxRequests - 1,
          resetTime: new Date(now + config.windowSizeMs),
          dailyLimit: config.dailyLimit,
          dailyUsed: 0,
        },
      };
    }
  }

  /**
   * Record a successful request for rate limiting
   */
  async recordRequest(
    clientId: string,
    clientIP: string,
    configType: 'default' | 'premium' = 'default'
  ): Promise<void> {
    const config = this.configs[configType];
    const now = Date.now();

    try {
      const windowKey = `${config.keyPrefix}:window:${clientId}`;
      const dailyKey = `${config.keyPrefix}:daily:${clientId}:${this.getDayKey(now)}`;

      // Add request to sliding window
      await this.addToWindow(windowKey, now, config.windowSizeMs);

      // Increment daily counter
      await this.incrementDaily(dailyKey);
    } catch (error) {
      console.warn('Failed to record request for rate limiting:', error);
      // Don't throw - this shouldn't break the main request
    }
  }

  /**
   * Get current window request count using sorted sets
   */
  private async getWindowRequests(
    windowKey: string,
    windowStart: number,
    now: number
  ): Promise<number> {
    try {
      // Try Redis sorted set approach first
      const requests = await this.cacheService.get(windowKey);
      if (requests) {
        const requestList: number[] = JSON.parse(requests);
        // Filter requests within the current window
        const validRequests = requestList.filter(
          (timestamp) => timestamp > windowStart
        );
        return validRequests.length;
      }
      return 0;
    } catch (error) {
      // Fallback to simple counter approach
      const countKey = `${windowKey}:count`;
      const count = await this.cacheService.get(countKey);
      return count ? parseInt(count, 10) : 0;
    }
  }

  /**
   * Add request timestamp to sliding window
   */
  private async addToWindow(
    windowKey: string,
    timestamp: number,
    windowSizeMs: number
  ): Promise<void> {
    try {
      // Try to maintain a list of timestamps
      const requests = await this.cacheService.get(windowKey);
      const requestList: number[] = requests ? JSON.parse(requests) : [];

      // Add new timestamp
      requestList.push(timestamp);

      // Remove old timestamps outside the window
      const windowStart = timestamp - windowSizeMs;
      const validRequests = requestList.filter((ts) => ts > windowStart);

      // Store updated list with TTL
      await this.cacheService.set(
        windowKey,
        JSON.stringify(validRequests),
        Math.ceil(windowSizeMs / 1000) + 60 // TTL slightly longer than window
      );
    } catch (error) {
      // Fallback to simple counter
      const countKey = `${windowKey}:count`;
      try {
        const current = await this.cacheService.get(countKey);
        const count = current ? parseInt(current, 10) + 1 : 1;
        await this.cacheService.set(
          countKey,
          count.toString(),
          Math.ceil(windowSizeMs / 1000)
        );
      } catch (fallbackError) {
        console.warn('Rate limit fallback also failed:', fallbackError);
      }
    }
  }

  /**
   * Get daily request count
   */
  private async getDailyRequests(dailyKey: string): Promise<number> {
    try {
      const count = await this.cacheService.get(dailyKey);
      return count ? parseInt(count, 10) : 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Increment daily request counter
   */
  private async incrementDaily(dailyKey: string): Promise<void> {
    try {
      const current = await this.cacheService.get(dailyKey);
      const count = current ? parseInt(current, 10) + 1 : 1;

      // Set with TTL until end of day
      const ttl = this.getSecondsUntilMidnight();
      await this.cacheService.set(dailyKey, count.toString(), ttl);
    } catch (error) {
      console.warn('Failed to increment daily counter:', error);
    }
  }

  /**
   * Get day key for daily rate limiting
   */
  private getDayKey(timestamp: number): string {
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  /**
   * Get seconds until midnight UTC
   */
  private getSecondsUntilMidnight(): number {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setUTCHours(24, 0, 0, 0);
    return Math.ceil((midnight.getTime() - now.getTime()) / 1000);
  }

  /**
   * Clear rate limits for a client (admin function)
   */
  async clearRateLimit(
    clientId: string,
    configType: 'default' | 'premium' = 'default'
  ): Promise<void> {
    const config = this.configs[configType];
    const now = Date.now();

    try {
      const windowKey = `${config.keyPrefix}:window:${clientId}`;
      const dailyKey = `${config.keyPrefix}:daily:${clientId}:${this.getDayKey(now)}`;

      await Promise.all([
        this.cacheService.del(windowKey),
        this.cacheService.del(`${windowKey}:count`),
        this.cacheService.del(dailyKey),
      ]);
    } catch (error) {
      console.warn('Failed to clear rate limits:', error);
    }
  }

  /**
   * Get rate limit status for a client
   */
  async getRateLimitStatus(
    clientId: string,
    configType: 'default' | 'premium' = 'default'
  ): Promise<{
    windowRequests: number;
    dailyRequests: number;
    windowLimit: number;
    dailyLimit: number;
    windowResetTime: Date;
    dailyResetTime: Date;
  }> {
    const config = this.configs[configType];
    const now = Date.now();
    const windowStart = now - config.windowSizeMs;

    const windowKey = `${config.keyPrefix}:window:${clientId}`;
    const dailyKey = `${config.keyPrefix}:daily:${clientId}:${this.getDayKey(now)}`;

    const [windowRequests, dailyRequests] = await Promise.all([
      this.getWindowRequests(windowKey, windowStart, now),
      this.getDailyRequests(dailyKey),
    ]);

    return {
      windowRequests,
      dailyRequests,
      windowLimit: config.maxRequests,
      dailyLimit: config.dailyLimit,
      windowResetTime: new Date(now + config.windowSizeMs),
      dailyResetTime: new Date(now + this.getSecondsUntilMidnight() * 1000),
    };
  }
}

// Export singleton instance
export const rateLimitService = new RateLimitService();
