/**
 * Tests for environment configuration
 */

import { describe, it, expect, beforeEach } from '@jest/globals';

// Mock environment variables for testing
const mockEnv = {
  XAI_API_KEY: 'test-api-key',
  REDIS_URL: '',
  NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  NODE_ENV: 'test',
  MAX_REQUESTS_PER_DAY: '1000',
  RATE_LIMIT_WINDOW_MS: '86400000',
  CACHE_TTL_MULTIPLIER: '1.0',
  CACHE_DEFAULT_TTL: '3600',
  ANALYTICS_ENABLED: 'true',
  TWITTER_RATE_LIMIT_PER_HOUR: '100',
};

describe('Configuration', () => {
  beforeEach(() => {
    // Reset modules to ensure fresh config loading
    jest.resetModules();

    // Set mock environment variables
    Object.entries(mockEnv).forEach(([key, value]) => {
      process.env[key] = value;
    });
  });

  it('should load and validate environment configuration', async () => {
    const { env, grokConfig, cacheConfig } = await import('../config');

    expect(env.XAI_API_KEY).toBe('test-api-key');
    expect(env.NODE_ENV).toBe('test');
    expect(grokConfig.apiKey).toBe('test-api-key');
    expect(cacheConfig.defaultTTL).toBe(3600);
  });

  it('should calculate cache TTL based on follower count', async () => {
    const { getCacheTTL } = await import('../config');

    // Small account (<1K followers)
    expect(getCacheTTL(500)).toBe(3600);

    // Medium account (1K-100K followers)
    expect(getCacheTTL(50000)).toBe(21600); // 6 hours

    // Large account (>100K followers)
    expect(getCacheTTL(500000)).toBe(86400); // 24 hours
  });

  it('should detect Redis availability', async () => {
    const { isRedisEnabled } = await import('../config');

    // Should be false with empty REDIS_URL
    expect(isRedisEnabled()).toBe(false);
  });

  it('should throw error for missing required environment variables', async () => {
    delete process.env.XAI_API_KEY;

    expect(() => {
      jest.isolateModules(() => {
        require('../config');
      });
    }).toThrow('Environment validation failed');
  });
});
