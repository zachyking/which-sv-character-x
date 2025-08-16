/**
 * Simplified integration tests for API endpoints
 * Tests core functionality without complex mocking
 */

import { NextRequest } from 'next/server';

// Mock environment variables
process.env.XAI_API_KEY = 'test-key';
process.env.NODE_ENV = 'test';

// Mock all external dependencies
jest.mock('../../../services/analysis', () => ({
  analysisService: {
    analyzeUser: jest.fn(),
    healthCheck: jest.fn(),
    getStats: jest.fn(),
  },
}));

jest.mock('../../../lib/rate-limit', () => ({
  rateLimitService: {
    checkRateLimit: jest.fn(),
    recordRequest: jest.fn(),
  },
}));

// Import after mocking
import { POST as analyzePost, GET as analyzeGet } from '../analyze/route';
import { GET as healthGet, POST as healthPost } from '../health/route';

// Helper to create mock requests
function createRequest(method: 'GET' | 'POST', body?: any): NextRequest {
  const url = 'http://localhost:3000/api/test';
  const options: RequestInit = {
    method,
    headers: { 'content-type': 'application/json' },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const request = new NextRequest(url, options);

  // Mock IP
  Object.defineProperty(request, 'ip', {
    value: '127.0.0.1',
    writable: false,
  });

  return request;
}

describe('API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mocks
    const { analysisService } = require('../../../services/analysis');
    const { rateLimitService } = require('../../../lib/rate-limit');

    rateLimitService.checkRateLimit.mockResolvedValue({
      allowed: true,
      retryAfter: 0,
      rateLimitInfo: {
        remaining: 9,
        resetTime: new Date(Date.now() + 60000),
        dailyLimit: 100,
        dailyUsed: 1,
      },
    });

    rateLimitService.recordRequest.mockResolvedValue();

    analysisService.analyzeUser.mockResolvedValue({
      match: {
        character: {
          id: 'richard_hendricks',
          name: 'Richard Hendricks',
        },
        confidence: 85,
        explanation: 'Test explanation',
      },
      cached: false,
      processingTimeMs: 1000,
      metadata: {},
    });

    analysisService.healthCheck.mockResolvedValue({
      grok: true,
      cache: true,
      overall: true,
      details: {
        grok: { status: 'ok' },
        cache: { status: 'ok' },
      },
    });

    analysisService.getStats.mockResolvedValue({
      cache: {},
      uptime: 3600,
      version: '1.0.0',
    });
  });

  describe('/api/analyze', () => {
    it('should handle valid analysis request', async () => {
      const request = createRequest('POST', { username: 'testuser' });
      const response = await analyzePost(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toBeDefined();
    });

    it('should reject invalid JSON', async () => {
      const request = new NextRequest('http://localhost:3000/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'invalid json',
      });

      const response = await analyzePost(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('INVALID_JSON');
    });

    it('should reject GET requests', async () => {
      const response = await analyzeGet();
      const data = await response.json();

      expect(response.status).toBe(405);
      expect(data.error.code).toBe('METHOD_NOT_ALLOWED');
    });

    it('should handle rate limiting gracefully when service fails', async () => {
      const { rateLimitService } = require('../../../lib/rate-limit');
      rateLimitService.checkRateLimit.mockRejectedValue(
        new Error('Rate limit service down')
      );

      const request = createRequest('POST', { username: 'testuser' });
      const response = await analyzePost(request);
      const data = await response.json();

      // Should still succeed when rate limiting fails (fail open)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe('/api/health', () => {
    it('should return health status', async () => {
      const request = createRequest('GET');
      const response = await healthGet(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
      expect(data.services).toBeDefined();
      expect(data.performance).toBeDefined();
    });

    it('should handle health check failures', async () => {
      const { analysisService } = require('../../../services/analysis');
      analysisService.healthCheck.mockRejectedValue(
        new Error('Health check failed')
      );

      const request = createRequest('GET');
      const response = await healthGet(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.status).toBe('unhealthy');
    });

    it('should support POST for detailed health checks', async () => {
      const request = createRequest('POST', {});
      const response = await healthPost(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
    });
  });

  describe('Error handling', () => {
    it('should handle analysis service errors', async () => {
      const { analysisService } = require('../../../services/analysis');
      const error = new Error('Service unavailable');
      error.name = 'AnalysisError';
      (error as any).code = 'SERVICE_UNAVAILABLE';

      analysisService.analyzeUser.mockRejectedValue(error);

      const request = createRequest('POST', { username: 'testuser' });
      const response = await analyzePost(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('SERVICE_UNAVAILABLE');
    });

    it('should validate request format', async () => {
      const request = createRequest('POST', { username: '' });
      const response = await analyzePost(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('INVALID_REQUEST');
    });
  });
});
