export const APP_NAME = 'Silicon Valley Crypto Matcher';
export const APP_DESCRIPTION =
  'Discover which Silicon Valley character matches your crypto Twitter personality';

export const CACHE_TTL = {
  USER_ANALYSIS: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
  CHARACTER_PROFILES: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
} as const;

export const RATE_LIMITS = {
  ANALYSES_PER_DAY: 3,
  REQUESTS_PER_HOUR: 100,
} as const;

export const TWEET_LIMITS = {
  MAX_TWEETS_TO_ANALYZE: 200,
  MIN_TWEETS_REQUIRED: 10,
} as const;
