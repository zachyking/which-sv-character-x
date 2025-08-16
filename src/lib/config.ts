/**
 * Environment configuration and validation
 * Centralizes all environment variable access and validation
 */

import { z } from 'zod';

// Environment schema validation
const EnvSchema = z.object({
  // Grok API Configuration (using XAI API key)
  XAI_API_KEY: z.string().min(1, 'XAI_API_KEY is required for Grok API access'),

  // Redis Configuration
  REDIS_URL: z.string().optional(),

  // Application Configuration
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  // Rate Limiting
  MAX_REQUESTS_PER_DAY: z.coerce.number().positive().default(1000),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(86400000), // 24 hours

  // Cache Configuration
  CACHE_TTL_MULTIPLIER: z.coerce.number().positive().default(1.0),
  CACHE_DEFAULT_TTL: z.coerce.number().positive().default(3600), // 1 hour in seconds

  // Analytics Configuration
  ANALYTICS_ENABLED: z.coerce.boolean().default(true),

  // Twitter Configuration (for future use)
  TWITTER_RATE_LIMIT_PER_HOUR: z.coerce.number().positive().default(100),
});

// Validate and parse environment variables
function validateEnv() {
  try {
    return EnvSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.errors.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      throw new Error(
        `Environment validation failed:\n${missingVars.join('\n')}`
      );
    }
    throw error;
  }
}

// Export validated environment configuration
export const env = validateEnv();

// Configuration objects for different services
export const grokConfig = {
  apiKey: env.XAI_API_KEY,
  baseURL: 'https://api.x.ai/v1',
  model: 'grok-4-0709',
  maxTokens: 4000,
  temperature: 0.7,
  timeout: 30000, // 30 seconds
} as const;

export const cacheConfig = {
  redisUrl: env.REDIS_URL,
  defaultTTL: env.CACHE_DEFAULT_TTL,
  ttlMultiplier: env.CACHE_TTL_MULTIPLIER,
  // Cache duration tiers based on follower count
  cacheTiers: {
    small: env.CACHE_DEFAULT_TTL, // <1K followers: 1 hour
    medium: env.CACHE_DEFAULT_TTL * 6, // 1K-100K followers: 6 hours
    large: env.CACHE_DEFAULT_TTL * 24, // >100K followers: 24 hours
  },
} as const;

export const rateLimitConfig = {
  maxRequestsPerDay: env.MAX_REQUESTS_PER_DAY,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  twitterRateLimit: env.TWITTER_RATE_LIMIT_PER_HOUR,
} as const;

export const appConfig = {
  url: env.NEXT_PUBLIC_APP_URL,
  environment: env.NODE_ENV,
  analyticsEnabled: env.ANALYTICS_ENABLED,
  isDevelopment: env.NODE_ENV === 'development',
  isProduction: env.NODE_ENV === 'production',
} as const;

// Helper functions
export function getGrokApiKey(): string {
  if (!grokConfig.apiKey) {
    throw new Error('XAI_API_KEY environment variable is not set');
  }
  return grokConfig.apiKey;
}

export function getCacheTTL(followerCount: number): number {
  const { cacheTiers, ttlMultiplier } = cacheConfig;

  let baseTTL: number;
  if (followerCount < 1000) {
    baseTTL = cacheTiers.small;
  } else if (followerCount < 100000) {
    baseTTL = cacheTiers.medium;
  } else {
    baseTTL = cacheTiers.large;
  }

  return Math.floor(baseTTL * ttlMultiplier);
}

export function isRedisEnabled(): boolean {
  return Boolean(cacheConfig.redisUrl && cacheConfig.redisUrl.length > 0);
}

// Type exports
export type Environment = z.infer<typeof EnvSchema>;
export type CacheConfig = typeof cacheConfig;
export type GrokConfig = typeof grokConfig;
