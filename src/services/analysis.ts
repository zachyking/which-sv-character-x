/**
 * Main Analysis Orchestration Service
 * Coordinates Grok analysis, character enrichment, and caching
 */

import {
  GrokAnalysisService,
  GrokAnalysisOptions,
  GrokAnalysisError,
  grokAnalysisService,
} from './grok-analysis';
import {
  CharacterLookupService,
  characterLookupService,
  GrokCharacterResponse,
} from './character-lookup';
import { CacheService, getCacheService } from '../lib/cache';
import { CharacterMatch } from '../types/character';
import { GrokCharacterAnalysis } from '../types/grok-schemas';
import { TwitterValidationError } from '../types/validation';
import { analyticsService } from './analytics';

export interface AnalysisOptions extends GrokAnalysisOptions {
  forceRefresh?: boolean;
  clientId?: string; // For analytics tracking
}

export interface AnalysisResult {
  match: CharacterMatch;
  cached: boolean;
  processingTimeMs: number;
  metadata: {
    grokTokensUsed?: number;
    cacheHitRate?: number;
    retryCount?: number;
  };
}

export class AnalysisError extends Error {
  constructor(
    message: string,
    public code: string,
    public retryable: boolean = false,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'AnalysisError';
  }
}

export class AnalysisService {
  private grokService: GrokAnalysisService;
  private characterService: CharacterLookupService;
  private cacheService: CacheService;
  private readonly maxRetries = 3;
  private readonly baseRetryDelay = 1000; // 1 second

  constructor(
    grokService?: GrokAnalysisService,
    characterService?: CharacterLookupService,
    cacheService?: CacheService
  ) {
    this.grokService = grokService || grokAnalysisService;
    this.characterService = characterService || characterLookupService;
    this.cacheService = cacheService || getCacheService();
  }

  /**
   * Main analysis method - orchestrates the complete workflow
   */
  async analyzeUser(
    username: string,
    options: AnalysisOptions = {}
  ): Promise<AnalysisResult> {
    const startTime = Date.now();
    let retryCount = 0;

    // Validate username first
    if (!username || typeof username !== 'string') {
      throw new AnalysisError(
        'Username is required and must be a string',
        'INVALID_USERNAME',
        false
      );
    }

    const cleanUsername = username.replace(/^@/, '').trim();
    if (!cleanUsername) {
      throw new AnalysisError(
        'Username cannot be empty',
        'EMPTY_USERNAME',
        false
      );
    }

    try {
      // Step 1: Check cache first (unless force refresh is requested)
      if (!options.forceRefresh) {
        const cachedResult = await this.getCachedResult(cleanUsername, options);
        if (cachedResult) {
          const processingTimeMs = Date.now() - startTime;
          return {
            match: cachedResult.result,
            cached: true,
            processingTimeMs,
            metadata: {
              cacheHitRate: await this.cacheService.getCacheHitRate(),
            },
          };
        }
      }

      // Step 2: Perform fresh analysis with retry logic
      let grokResult: {
        analysis: GrokCharacterAnalysis;
        processingTimeMs: number;
        tokensUsed?: number;
      };
      let lastError: Error | null = null;

      for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
        try {
          grokResult = await this.grokService.analyzeUserCharacter(
            cleanUsername,
            options
          );
          break; // Success, exit retry loop
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          retryCount = attempt;

          // Check if error is retryable
          if (error instanceof GrokAnalysisError && !error.retryable) {
            throw this.convertGrokError(error);
          }

          if (error instanceof TwitterValidationError) {
            throw new AnalysisError(
              `Invalid Twitter username: ${error.message}`,
              'INVALID_USERNAME',
              false,
              error
            );
          }

          // If this was the last attempt, throw the error
          if (attempt === this.maxRetries) {
            throw this.convertGrokError(error);
          }

          // Wait before retrying (exponential backoff)
          const delay = this.baseRetryDelay * Math.pow(2, attempt - 1);
          await this.sleep(delay);
        }
      }

      // Step 3: Enrich Grok response with character data
      const grokResponse: GrokCharacterResponse = {
        character: grokResult!.analysis.character as any,
        explanation: grokResult!.analysis.explanation,
        traits: grokResult!.analysis.traits,
        alternativeMatches: grokResult!.analysis.alternativeMatches,
      };

      const enrichedMatch = await this.characterService.enrichGrokResponse(
        grokResponse,
        grokResult!.processingTimeMs
      );

      // Step 4: Cache the result
      await this.setCachedResult(cleanUsername, enrichedMatch, options);

      // Step 5: Return final result
      const totalProcessingTime = Date.now() - startTime;

      return {
        match: enrichedMatch,
        cached: false,
        processingTimeMs: totalProcessingTime,
        metadata: {
          grokTokensUsed: grokResult!.tokensUsed,
          cacheHitRate: await this.cacheService.getCacheHitRate(),
          retryCount: retryCount > 0 ? retryCount : undefined,
        },
      };
    } catch (error) {
      // Convert any remaining errors to AnalysisError
      if (error instanceof AnalysisError) {
        throw error;
      }

      throw new AnalysisError(
        `Analysis failed: ${error instanceof Error ? error.message : String(error)}`,
        'ANALYSIS_FAILED',
        false,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  /**
   * Get cached analysis result
   */
  async getCachedResult(
    username: string,
    options: AnalysisOptions = {}
  ): Promise<{
    result: CharacterMatch;
    metadata: { timestamp: number; followerCount?: number; cached: boolean };
  } | null> {
    try {
      const cacheOptions = {
        includeRetweets: options.includeRetweets,
        maxTweets: options.maxTweets,
      };

      const result = await this.cacheService.getAnalysisResult(
        username,
        cacheOptions
      );

      // Track cache operation
      analyticsService.trackCacheOperation({
        operation: result ? 'hit' : 'miss',
        key: `analysis:${username}:${JSON.stringify(cacheOptions)}`,
      });

      return result;
    } catch (error) {
      // Log cache errors but don't fail the analysis
      console.warn('Cache retrieval failed:', error);

      // Track cache miss on error
      analyticsService.trackCacheOperation({
        operation: 'miss',
        key: `analysis:${username}:error`,
      });

      return null;
    }
  }

  /**
   * Cache analysis result
   */
  async setCachedResult(
    username: string,
    result: CharacterMatch,
    options: AnalysisOptions = {},
    followerCount?: number
  ): Promise<void> {
    try {
      const cacheOptions = {
        includeRetweets: options.includeRetweets,
        maxTweets: options.maxTweets,
      };

      await this.cacheService.setAnalysisResult(
        username,
        result,
        followerCount,
        cacheOptions
      );

      // Track successful cache set operation
      analyticsService.trackCacheOperation({
        operation: 'set',
        key: `analysis:${username}:${JSON.stringify(cacheOptions)}`,
        ttl: 3600, // 1 hour default TTL
      });
    } catch (error) {
      // Log cache errors but don't fail the analysis
      console.warn('Cache storage failed:', error);
    }
  }

  /**
   * Invalidate cached results for a user
   */
  async invalidateUserCache(username: string): Promise<void> {
    try {
      const cleanUsername = username.replace(/^@/, '').trim();
      await this.cacheService.invalidateUserCache(cleanUsername);
    } catch (error) {
      console.warn('Cache invalidation failed:', error);
    }
  }

  /**
   * Test the health of all services
   */
  async healthCheck(): Promise<{
    grok: boolean;
    cache: boolean;
    overall: boolean;
    details: Record<string, any>;
  }> {
    const results = {
      grok: false,
      cache: false,
      overall: false,
      details: {} as Record<string, any>,
    };

    // Test Grok API connection
    try {
      results.grok = await this.grokService.testConnection();
      results.details.grok = { status: 'ok', connected: results.grok };
    } catch (error) {
      results.details.grok = {
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      };
    }

    // Test cache connection
    try {
      await this.cacheService.set('health_check', 'ok', 60);
      const testValue = await this.cacheService.get('health_check');
      results.cache = testValue === 'ok';
      await this.cacheService.del('health_check');

      const cacheStats = await this.cacheService.getStats();
      results.details.cache = { status: 'ok', stats: cacheStats };
    } catch (error) {
      results.details.cache = {
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      };
    }

    results.overall = results.grok && results.cache;

    return results;
  }

  /**
   * Get service statistics
   */
  async getStats(): Promise<{
    cache: any;
    uptime: number;
    version: string;
  }> {
    const cacheStats = await this.cacheService.getStats();

    return {
      cache: cacheStats,
      uptime: process.uptime(),
      version: '1.0.0',
    };
  }

  /**
   * Batch analyze multiple users (for future use)
   */
  async analyzeMultipleUsers(
    usernames: string[],
    options: AnalysisOptions = {}
  ): Promise<
    Array<{ username: string; result?: AnalysisResult; error?: AnalysisError }>
  > {
    const results = await Promise.allSettled(
      usernames.map(async (username) => {
        try {
          const result = await this.analyzeUser(username, options);
          return { username, result };
        } catch (error) {
          return {
            username,
            error:
              error instanceof AnalysisError
                ? error
                : new AnalysisError(
                    error instanceof Error ? error.message : String(error),
                    'BATCH_ANALYSIS_ERROR',
                    false,
                    error instanceof Error ? error : undefined
                  ),
          };
        }
      })
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          username: usernames[index],
          error: new AnalysisError(
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason),
            'BATCH_ANALYSIS_ERROR',
            false,
            result.reason instanceof Error ? result.reason : undefined
          ),
        };
      }
    });
  }

  /**
   * Convert GrokAnalysisError to AnalysisError
   */
  private convertGrokError(error: any): AnalysisError {
    if (error instanceof GrokAnalysisError) {
      return new AnalysisError(
        error.message,
        error.code,
        error.retryable,
        error.originalError
      );
    }

    return new AnalysisError(
      error instanceof Error ? error.message : String(error),
      'GROK_ERROR',
      false,
      error instanceof Error ? error : undefined
    );
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    try {
      await this.cacheService.disconnect();
    } catch (error) {
      console.warn('Error during cleanup:', error);
    }
  }
}

// Export singleton instance
export const analysisService = new AnalysisService();
