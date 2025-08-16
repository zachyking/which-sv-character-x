/**
 * Analysis API endpoint
 * Handles character analysis requests with validation and rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { analysisService } from '../../../services/analysis';
import {
  isValidAnalysisRequest,
  ValidationError,
} from '../../../types/validation';
import {
  AnalysisRequest,
  AnalysisResponse,
} from '../../../types/analysis';
import { rateLimitService } from '../../../lib/rate-limit';
import { analyticsService } from '../../../services/analytics';
import { monitoringService } from '../../../services/monitoring';

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse request body
    let body: any;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'Invalid JSON in request body',
            details: 'Request body must be valid JSON',
          },
          cached: false,
          processingTime: Date.now() - startTime,
          rateLimitInfo: {
            remaining: 0,
            resetTime: new Date(),
            dailyLimit: 0,
            dailyUsed: 0,
          },
        } as AnalysisResponse,
        { status: 400 }
      );
    }

    // Validate request format
    if (!isValidAnalysisRequest(body)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid request format',
            details:
              'Request must include a valid username (1-15 alphanumeric characters and underscores)',
            suggestions: [
              'Ensure username is 1-15 characters long',
              'Use only letters, numbers, and underscores',
              'Remove @ symbol if present',
            ],
          },
          cached: false,
          processingTime: Date.now() - startTime,
          rateLimitInfo: {
            remaining: 0,
            resetTime: new Date(),
            dailyLimit: 0,
            dailyUsed: 0,
          },
        } as AnalysisResponse,
        { status: 400 }
      );
    }

    const analysisRequest: AnalysisRequest = body;

    // Get client IP for rate limiting
    const clientIP = getClientIP(request);
    const clientId = analysisRequest.clientId || clientIP;

    // Check rate limits (fail open if rate limiting fails)
    let rateLimitResult;
    try {
      rateLimitResult = await rateLimitService.checkRateLimit(
        clientId,
        clientIP
      );
    } catch (error) {
      console.warn('Rate limiting failed, allowing request:', error);
      rateLimitResult = {
        allowed: true,
        retryAfter: 0,
        rateLimitInfo: {
          remaining: 10,
          resetTime: new Date(Date.now() + 60000),
          dailyLimit: 100,
          dailyUsed: 0,
        },
      };
    }

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Rate limit exceeded',
            details: `Too many requests. Try again in ${rateLimitResult.retryAfter} seconds.`,
            retryAfter: rateLimitResult.retryAfter,
            suggestions: [
              'Wait before making another request',
              'Consider caching results on your end',
              'Contact support if you need higher limits',
            ],
          },
          cached: false,
          processingTime: Date.now() - startTime,
          rateLimitInfo: rateLimitResult.rateLimitInfo,
        } as AnalysisResponse,
        {
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter.toString(),
            'X-RateLimit-Remaining':
              rateLimitResult.rateLimitInfo.remaining.toString(),
            'X-RateLimit-Reset':
              rateLimitResult.rateLimitInfo.resetTime.toISOString(),
          },
        }
      );
    }

    // Perform analysis
    const analysisResult = await analysisService.analyzeUser(
      analysisRequest.username,
      {
        forceRefresh: analysisRequest.forceRefresh,
        includeRetweets: analysisRequest.includeRetweets,
        maxTweets: analysisRequest.maxTweets,
        clientId: clientId,
      }
    );

    // Track analytics (privacy-compliant)
    analyticsService.trackCharacterMatch({
      characterId: analysisResult.match.character.id as any,
      confidence: analysisResult.match.confidence,
      processingTimeMs: analysisResult.processingTimeMs,
      cached: analysisResult.cached,
      userAgent: request.headers.get('user-agent') || undefined,
    });

    // Track API call performance
    analyticsService.trackApiCall({
      endpoint: '/api/analyze',
      method: 'POST',
      responseTimeMs: Date.now() - startTime,
      statusCode: 200,
      success: true,
    });

    // Update rate limit counters (fail silently if this fails)
    try {
      await rateLimitService.recordRequest(clientId, clientIP);
    } catch (error) {
      console.warn('Failed to record rate limit, continuing:', error);
    }

    // Format successful response
    const response: AnalysisResponse = {
      success: true,
      data: {
        id: `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
        userId: analysisResult.match.character.id,
        username: analysisRequest.username,
        characterMatch: analysisResult.match,
        personalityAnalysis: {
          traits: [],
          communicationStyle: {
            formality: 50,
            directness: 50,
            emotiveness: 50,
            technicality: 50,
            sarcasm: 50,
          },
          humorPatterns: [],
          technicalLanguageUsage: 50,
          confidence: analysisResult.match.confidence,
          analysisMetadata: {
            tweetsAnalyzed: 0,
            analysisDate: new Date(),
            aiModel: 'grok-4-0709',
            processingTimeMs: analysisResult.processingTimeMs,
            tokenUsage: {
              input: 0,
              output: 0,
              total: 0,
            },
          },
        },
        createdAt: new Date(),
        shared: false,
        shareCount: 0,
        metadata: {
          version: '1.0.0',
          totalProcessingTime: analysisResult.processingTimeMs,
          cacheHit: analysisResult.cached,
          ipAddress: hashIP(clientIP),
          userAgent: request.headers.get('user-agent') || undefined,
        },
      },
      cached: analysisResult.cached,
      processingTime: Date.now() - startTime,
      rateLimitInfo: rateLimitResult.rateLimitInfo,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: {
        'X-RateLimit-Remaining':
          rateLimitResult.rateLimitInfo.remaining.toString(),
        'X-RateLimit-Reset':
          rateLimitResult.rateLimitInfo.resetTime.toISOString(),
        'Cache-Control': analysisResult.cached
          ? 'public, max-age=3600'
          : 'no-cache',
      },
    });
  } catch (error) {
    console.error('Analysis API error:', error);

    // Track error for monitoring
    if (error instanceof Error) {
      monitoringService.recordError(error, '/api/analyze');
      analyticsService.trackError({
        error: error.message,
        endpoint: '/api/analyze',
        userAgent: request.headers.get('user-agent') || undefined,
      });
    }

    // Track failed API call
    analyticsService.trackApiCall({
      endpoint: '/api/analyze',
      method: 'POST',
      responseTimeMs: Date.now() - startTime,
      statusCode: 500,
      success: false,
    });

    // Handle specific error types
    if (error instanceof ValidationError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message,
            details: `Validation failed for field: ${error.field || 'unknown'}`,
          },
          cached: false,
          processingTime: Date.now() - startTime,
          rateLimitInfo: {
            remaining: 0,
            resetTime: new Date(),
            dailyLimit: 0,
            dailyUsed: 0,
          },
        } as AnalysisResponse,
        { status: 400 }
      );
    }

    // Handle analysis service errors
    if (error instanceof Error && error.name === 'AnalysisError') {
      const analysisError = error as any;
      const statusCode = getErrorStatusCode(analysisError.code);

      return NextResponse.json(
        {
          success: false,
          error: {
            code: analysisError.code,
            message: analysisError.message,
            details: analysisError.originalError?.message,
            retryAfter: analysisError.retryable ? 60 : undefined,
            suggestions: getErrorSuggestions(analysisError.code),
          },
          cached: false,
          processingTime: Date.now() - startTime,
          rateLimitInfo: {
            remaining: 0,
            resetTime: new Date(),
            dailyLimit: 0,
            dailyUsed: 0,
          },
        } as AnalysisResponse,
        { status: statusCode }
      );
    }

    // Generic error response
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
          details:
            process.env.NODE_ENV === 'development'
              ? error instanceof Error
                ? error.message
                : String(error)
              : 'Please try again later',
        },
        cached: false,
        processingTime: Date.now() - startTime,
        rateLimitInfo: {
          remaining: 0,
          resetTime: new Date(),
          dailyLimit: 0,
          dailyUsed: 0,
        },
      } as AnalysisResponse,
      { status: 500 }
    );
  }
}

// Only allow POST requests
export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'GET method not allowed',
        details: 'Use POST method to submit analysis requests',
      },
    },
    { status: 405 }
  );
}

/**
 * Extract client IP address from request
 */
function getClientIP(request: NextRequest): string {
  // Check various headers for the real IP
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  if (realIP) {
    return realIP;
  }

  if (cfConnectingIP) {
    return cfConnectingIP;
  }

  // Fallback for unknown IP
  return 'unknown';
}

/**
 * Hash IP address for privacy
 */
function hashIP(ip: string): string {
  // Simple hash for privacy - in production, use a proper hashing function
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Get HTTP status code for error types
 */
function getErrorStatusCode(errorCode: string): number {
  switch (errorCode) {
    case 'INVALID_USERNAME':
    case 'EMPTY_USERNAME':
    case 'VALIDATION_ERROR':
      return 400;
    case 'USER_NOT_FOUND':
    case 'PRIVATE_ACCOUNT':
      return 404;
    case 'RATE_LIMIT_EXCEEDED':
      return 429;
    case 'GROK_API_ERROR':
    case 'TWITTER_API_ERROR':
      return 502;
    case 'SERVICE_UNAVAILABLE':
      return 503;
    default:
      return 500;
  }
}

/**
 * Get helpful suggestions for error types
 */
function getErrorSuggestions(errorCode: string): string[] {
  switch (errorCode) {
    case 'INVALID_USERNAME':
      return [
        'Check that the username is valid (1-15 characters)',
        'Remove @ symbol if present',
        'Use only letters, numbers, and underscores',
      ];
    case 'USER_NOT_FOUND':
      return [
        'Verify the username exists on Twitter/X',
        'Check for typos in the username',
        'Try a different username',
      ];
    case 'PRIVATE_ACCOUNT':
      return [
        'This account is private and cannot be analyzed',
        'Try a public account instead',
        'Ask the user to make their account public temporarily',
      ];
    case 'RATE_LIMIT_EXCEEDED':
      return [
        'Wait before making another request',
        'Consider implementing client-side caching',
        'Contact support for higher rate limits',
      ];
    case 'GROK_API_ERROR':
      return [
        'The AI service is temporarily unavailable',
        'Try again in a few minutes',
        'Check our status page for updates',
      ];
    default:
      return [
        'Try again in a few minutes',
        'Check your internet connection',
        'Contact support if the problem persists',
      ];
  }
}
