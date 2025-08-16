/**
 * Analysis result and caching data models
 */

import { CharacterMatch } from './character';
import { PersonalityAnalysis } from './personality';

export interface AnalysisResult {
  id: string;
  userId: string;
  username: string;
  characterMatch: CharacterMatch;
  personalityAnalysis: PersonalityAnalysis;
  createdAt: Date;
  shared: boolean;
  shareCount: number;
  metadata: ResultMetadata;
}

export interface ResultMetadata {
  version: string; // Analysis algorithm version
  totalProcessingTime: number; // Total time in milliseconds
  cacheHit: boolean;
  ipAddress?: string; // For rate limiting (hashed)
  userAgent?: string;
}

export interface CachedResult {
  result: CharacterMatch;
  personalityAnalysis: PersonalityAnalysis;
  timestamp: Date;
  expiresAt: Date;
  hitCount: number; // How many times this cached result was served
}

export interface AnalysisRequest {
  username: string;
  forceRefresh?: boolean; // Skip cache if true
  includeRetweets?: boolean;
  maxTweets?: number;
  clientId?: string; // For tracking and rate limiting
}

export interface AnalysisResponse {
  success: boolean;
  data?: AnalysisResult;
  error?: AnalysisError;
  cached: boolean;
  processingTime: number;
  rateLimitInfo: RateLimitInfo;
}

export interface AnalysisError {
  code: string;
  message: string;
  details?: string;
  retryAfter?: number; // Seconds until retry is allowed
  suggestions?: string[];
}

export interface RateLimitInfo {
  remaining: number; // Requests remaining in current window
  resetTime: Date; // When the rate limit resets
  dailyLimit: number;
  dailyUsed: number;
}
