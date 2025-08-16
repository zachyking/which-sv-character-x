/**
 * Integration tests for /api/analyze endpoint
 */

import { NextRequest } from 'next/server';
import { CharacterMatch } from '../../../types/character';

// Mock all dependencies before importing the route
jest.mock('../../../services/analysis', () => ({
  analysisService: {
    analyzeUser: jest.fn(),
  },
}));

jest.mock('../../../lib/rate-limit', () => ({
  rateLimitService: {
    checkRateLimit: jest.fn(),
    recordRequest: jest.fn(),
  },
}));

// Mock config to avoid environment validation
jest.mock('../../../lib/config', () => ({
  config: {
    XAI_API_KEY: 'test-key',
    REDIS_URL: 'redis://localhost:6379',
    NODE_ENV: 'test',
    NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  },
}));

// Now import the route and services
import { POST, GET } from '../analyze/route';
import { analysisService } from '../../../services/analysis';
import { rateLimitService } from '../../../lib/rate-limit';

interface AnalysisResult {
  match: CharacterMatch;
  cached: boolean;
  processingTimeMs: number;
  metadata: {
    grokTokensUsed?: number;
    cacheHitRate?: number;
    retryCount?: number;
  };
}

const mockAnalysisService = analysisService as jest.Mocked<
  typeof analysisService
>;
const mockRateLimitService = rateLimitService as jest.Mocked<
  typeof rateLimitService
>;

// Mock character match for testing
const mockCharacterMatch: CharacterMatch = {
  character: {
    id: 'richard_hendricks',
    name: 'Richard Hendricks',
    description: 'Anxious but brilliant programmer',
    personality: {
      traits: ['perfectionist', 'anxious', 'detail-oriented'],
      strengths: ['technical expertise', 'problem-solving'],
      weaknesses: ['social anxiety', 'overthinking'],
      motivations: ['creating perfect code', 'proving himself'],
    },
    appearance: {
      imageUrl: '/images/richard.jpg',
      backgroundColor: '#4A90E2',
      textColor: '#FFFFFF',
    },
    quotes: [
      'I always thought that I would rather be a failure at something I love than a success at something I hate.',
    ],
    matchCriteria: {
      technicalLanguage: 85,
      anxietyMarkers: 70,
      perfectionism: 90,
      leadershipStyle: 30,
    },
    popularity: 85,
  },
  confidence: 87,
  explanation:
    "Your tweets show a pattern of technical perfectionism and anxiety about code quality, similar to Richard's character.",
  matchingTraits: [
    {
      name: 'Technical Perfectionism',
      userScore: 85,
      characterScore: 90,
      examples: [
        'Always worried about code quality',
        'Mentions technical debt frequently',
      ],
    },
  ],
  alternativeMatches: [
    {
      characterId: 'bertram_gilfoyle',
      confidence: 65,
      reason: 'Also shows technical expertise but less anxiety',
    },
  ],
  processingTimeMs: 1500,
  cached: false,
};

const mockAnalysisResult: AnalysisResult = {
  match: mockCharacterMatch,
  cached: false,
  processingTimeMs: 1500,
  metadata: {
    grokTokensUsed: 1200,
    cacheHitRate: 0.75,
    retryCount: 0,
  },
};

// Helper function to create mock NextRequest
function createMockRequest(
  body: any,
  headers: Record<string, string> = {}
): NextRequest {
  const url = 'http://localhost:3000/api/analyze';
  const request = new NextRequest(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });

  // Mock IP address
  Object.defineProperty(request, 'ip', {
    value: '127.0.0.1',
    writable: false,
  });

  return request;
}

describe('/api/analyze', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default rate limit mock - allow requests
    mockRateLimitService.checkRateLimit.mockResolvedValue({
      allowed: true,
      retryAfter: 0,
      rateLimitInfo: {
        remaining: 9,
        resetTime: new Date(Date.now() + 60000),
        dailyLimit: 100,
        dailyUsed: 1,
      },
    });

    mockRateLimitService.recordRequest.mockResolvedValue();
  });

  describe('POST /api/analyze', () => {
    it('should successfully analyze a valid username', async () => {
      // Arrange
      const requestBody = {
        username: 'testuser',
        forceRefresh: false,
        includeRetweets: true,
        maxTweets: 100,
      };

      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const request = createMockRequest(requestBody);

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.success).toBe(true);
      expect(responseData.data).toBeDefined();
      expect(responseData.data.characterMatch).toEqual(mockCharacterMatch);
      expect(responseData.cached).toBe(false);
      expect(responseData.processingTime).toBeGreaterThan(0);

      // Verify service calls
      expect(mockAnalysisService.analyzeUser).toHaveBeenCalledWith('testuser', {
        forceRefresh: false,
        includeRetweets: true,
        maxTweets: 100,
        clientId: '127.0.0.1',
      });

      expect(mockRateLimitService.checkRateLimit).toHaveBeenCalledWith(
        '127.0.0.1',
        '127.0.0.1'
      );
      expect(mockRateLimitService.recordRequest).toHaveBeenCalledWith(
        '127.0.0.1',
        '127.0.0.1'
      );
    });

    it('should handle cached results', async () => {
      // Arrange
      const cachedResult: AnalysisResult = {
        ...mockAnalysisResult,
        cached: true,
        processingTimeMs: 50,
      };

      mockAnalysisService.analyzeUser.mockResolvedValue(cachedResult);

      const request = createMockRequest({ username: 'cacheduser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.success).toBe(true);
      expect(responseData.cached).toBe(true);
      expect(response.headers.get('Cache-Control')).toBe(
        'public, max-age=3600'
      );
    });

    it('should reject invalid JSON', async () => {
      // Arrange
      const request = new NextRequest('http://localhost:3000/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'invalid json',
      });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('INVALID_JSON');
    });

    it('should reject invalid username format', async () => {
      // Arrange
      const invalidRequests = [
        { username: '' },
        { username: 'toolongusernamethatexceedslimit' },
        { username: 'invalid-chars!' },
        { username: 123 },
        {},
      ];

      for (const requestBody of invalidRequests) {
        const request = createMockRequest(requestBody);

        // Act
        const response = await POST(request);
        const responseData = await response.json();

        // Assert
        expect(response.status).toBe(400);
        expect(responseData.success).toBe(false);
        expect(responseData.error.code).toBe('INVALID_REQUEST');
        expect(responseData.error.suggestions).toBeDefined();
      }
    });

    it('should handle rate limiting', async () => {
      // Arrange
      mockRateLimitService.checkRateLimit.mockResolvedValue({
        allowed: false,
        retryAfter: 60,
        rateLimitInfo: {
          remaining: 0,
          resetTime: new Date(Date.now() + 60000),
          dailyLimit: 100,
          dailyUsed: 100,
        },
      });

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(429);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(responseData.error.retryAfter).toBe(60);
      expect(response.headers.get('Retry-After')).toBe('60');
      expect(response.headers.get('X-RateLimit-Remaining')).toBe('0');

      // Should not call analysis service when rate limited
      expect(mockAnalysisService.analyzeUser).not.toHaveBeenCalled();
    });

    it('should handle analysis service errors', async () => {
      // Arrange
      const analysisError = new Error('Grok API unavailable');
      analysisError.name = 'AnalysisError';
      (analysisError as any).code = 'GROK_API_ERROR';
      (analysisError as any).retryable = true;

      mockAnalysisService.analyzeUser.mockRejectedValue(analysisError);

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(502);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('GROK_API_ERROR');
      expect(responseData.error.retryAfter).toBe(60);
      expect(responseData.error.suggestions).toBeDefined();
    });

    it('should handle validation errors', async () => {
      // Arrange
      const validationError = new Error('Invalid username format');
      validationError.name = 'ValidationError';
      (validationError as any).field = 'username';

      mockAnalysisService.analyzeUser.mockRejectedValue(validationError);

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('VALIDATION_ERROR');
    });

    it('should handle unexpected errors gracefully', async () => {
      // Arrange
      mockAnalysisService.analyzeUser.mockRejectedValue(
        new Error('Unexpected error')
      );

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('INTERNAL_ERROR');
    });

    it('should extract client IP from various headers', async () => {
      // Arrange
      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const testCases = [
        {
          headers: { 'x-forwarded-for': '192.168.1.1, 10.0.0.1' },
          expectedIP: '192.168.1.1',
        },
        { headers: { 'x-real-ip': '192.168.1.2' }, expectedIP: '192.168.1.2' },
        {
          headers: { 'cf-connecting-ip': '192.168.1.3' },
          expectedIP: '192.168.1.3',
        },
      ];

      for (const testCase of testCases) {
        jest.clearAllMocks();

        const request = createMockRequest(
          { username: 'testuser' },
          testCase.headers
        );

        // Act
        await POST(request);

        // Assert
        expect(mockRateLimitService.checkRateLimit).toHaveBeenCalledWith(
          testCase.expectedIP,
          testCase.expectedIP
        );
      }
    });

    it('should use clientId when provided', async () => {
      // Arrange
      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const request = createMockRequest({
        username: 'testuser',
        clientId: 'custom-client-123',
      });

      // Act
      await POST(request);

      // Assert
      expect(mockRateLimitService.checkRateLimit).toHaveBeenCalledWith(
        'custom-client-123',
        '127.0.0.1'
      );

      expect(mockAnalysisService.analyzeUser).toHaveBeenCalledWith('testuser', {
        forceRefresh: undefined,
        includeRetweets: undefined,
        maxTweets: undefined,
        clientId: 'custom-client-123',
      });
    });

    it('should include rate limit headers in successful responses', async () => {
      // Arrange
      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);

      // Assert
      expect(response.headers.get('X-RateLimit-Remaining')).toBe('9');
      expect(response.headers.get('X-RateLimit-Reset')).toBeDefined();
    });
  });

  describe('GET /api/analyze', () => {
    it('should reject GET requests', async () => {
      // Act
      const response = await GET();
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(405);
      expect(responseData.success).toBe(false);
      expect(responseData.error.code).toBe('METHOD_NOT_ALLOWED');
    });
  });

  describe('Error handling edge cases', () => {
    it('should handle rate limit service failures gracefully', async () => {
      // Arrange
      mockRateLimitService.checkRateLimit.mockRejectedValue(
        new Error('Redis connection failed')
      );
      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert - Should still succeed when rate limiting fails
      expect(response.status).toBe(200);
      expect(responseData.success).toBe(true);
    });

    it('should handle rate limit recording failures gracefully', async () => {
      // Arrange
      mockRateLimitService.recordRequest.mockRejectedValue(
        new Error('Redis write failed')
      );
      mockAnalysisService.analyzeUser.mockResolvedValue(mockAnalysisResult);

      const request = createMockRequest({ username: 'testuser' });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert - Should still succeed when rate limit recording fails
      expect(response.status).toBe(200);
      expect(responseData.success).toBe(true);
    });
  });
});
