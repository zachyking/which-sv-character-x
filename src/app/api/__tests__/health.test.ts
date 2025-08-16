/**
 * Integration tests for /api/health endpoint
 */

import { NextRequest } from 'next/server';

// Mock all dependencies before importing the route
jest.mock('../../../services/analysis', () => ({
  analysisService: {
    healthCheck: jest.fn(),
    getStats: jest.fn(),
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
import { GET, POST } from '../health/route';
import { analysisService } from '../../../services/analysis';

const mockAnalysisService = analysisService as jest.Mocked<
  typeof analysisService
>;

// Mock health check results
const mockHealthyResult = {
  grok: true,
  cache: true,
  overall: true,
  details: {
    grok: { status: 'ok', connected: true },
    cache: { status: 'ok', stats: { hitRate: 0.85, totalRequests: 1000 } },
  },
};

const mockUnhealthyResult = {
  grok: false,
  cache: true,
  overall: false,
  details: {
    grok: { status: 'error', error: 'API key invalid' },
    cache: { status: 'ok', stats: { hitRate: 0.85, totalRequests: 1000 } },
  },
};

const mockDegradedResult = {
  grok: true,
  cache: false,
  overall: false,
  details: {
    grok: { status: 'ok', connected: true },
    cache: { status: 'error', error: 'Redis connection timeout' },
  },
};

const mockStats = {
  cache: { hitRate: 0.85, totalRequests: 1000, memoryUsage: '50MB' },
  uptime: 3600,
  version: '1.0.0',
};

// Helper function to create mock NextRequest
function createMockRequest(body?: any): NextRequest {
  const url = 'http://localhost:3000/api/health';
  const options: RequestInit = {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  return new NextRequest(url, options);
}

describe('/api/health', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock process.uptime and process.memoryUsage
    jest.spyOn(process, 'uptime').mockReturnValue(3600);
    jest.spyOn(process, 'memoryUsage').mockReturnValue({
      rss: 100 * 1024 * 1024,
      heapTotal: 80 * 1024 * 1024,
      heapUsed: 60 * 1024 * 1024,
      external: 10 * 1024 * 1024,
      arrayBuffers: 5 * 1024 * 1024,
    });

    // Default mocks
    mockAnalysisService.healthCheck.mockResolvedValue(mockHealthyResult);
    mockAnalysisService.getStats.mockResolvedValue(mockStats);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('GET /api/health', () => {
    it('should return healthy status when all services are working', async () => {
      // Arrange
      const request = createMockRequest();

      // Act
      const response = await GET(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.status).toBe('healthy');
      expect(responseData.timestamp).toBeDefined();
      expect(responseData.uptime).toBe(3600);
      expect(responseData.version).toBe('1.0.0');
      expect(responseData.services.grok.status).toBe('healthy');
      expect(responseData.services.cache.status).toBe('healthy');
      expect(responseData.performance.responseTimeMs).toBeGreaterThan(0);
      expect(responseData.performance.memoryUsage).toBeDefined();
      expect(responseData.environment).toBeDefined();

      // Verify service calls
      expect(mockAnalysisService.healthCheck).toHaveBeenCalled();
      expect(mockAnalysisService.getStats).toHaveBeenCalled();
    });

    it('should return unhealthy status when Grok API is down', async () => {
      // Arrange
      mockAnalysisService.healthCheck.mockResolvedValue(mockUnhealthyResult);
      const request = createMockRequest();

      // Act
      const response = await GET(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(503);
      expect(responseData.status).toBe('unhealthy');
      expect(responseData.services.grok.status).toBe('unhealthy');
      expect(responseData.services.grok.error).toBe('API key invalid');
      expect(responseData.services.cache.status).toBe('healthy');
    });

    it('should return degraded status when cache is down but Grok is healthy', async () => {
      // Arrange
      mockAnalysisService.healthCheck.mockResolvedValue(mockDegradedResult);
      const request = createMockRequest();

      // Act
      const response = await GET(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200); // Degraded is still 200
      expect(responseData.status).toBe('degraded');
      expect(responseData.services.grok.status).toBe('healthy');
      expect(responseData.services.cache.status).toBe('unhealthy');
      expect(responseData.services.cache.error).toBe(
        'Redis connection timeout'
      );
    });

    it('should handle health check failures gracefully', async () => {
      // Arrange
      mockAnalysisService.healthCheck.mockRejectedValue(
        new Error('Health check failed')
      );
      const request = createMockRequest();

      // Act
      const response = await GET(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(503);
      expect(responseData.status).toBe('unhealthy');
      expect(responseData.services.grok.status).toBe('unhealthy');
      expect(responseData.services.cache.status).toBe('unhealthy');
      expect(responseData.services.grok.error).toBe('Health check failed');
    });

    it('should include proper cache control headers', async () => {
      // Arrange
      const request = createMockRequest();

      // Act
      const response = await GET(request);

      // Assert
      expect(response.headers.get('Cache-Control')).toBe(
        'no-cache, no-store, must-revalidate'
      );
      expect(response.headers.get('Content-Type')).toBe('application/json');
    });

    it('should include performance metrics', async () => {
      // Arrange
      const request = createMockRequest();

      // Act
      const response = await GET(request);
      const responseData = await response.json();

      // Assert
      expect(responseData.performance).toBeDefined();
      expect(responseData.performance.responseTimeMs).toBeGreaterThan(0);
      expect(responseData.performance.memoryUsage).toEqual({
        rss: 100 * 1024 * 1024,
        heapTotal: 80 * 1024 * 1024,
        heapUsed: 60 * 1024 * 1024,
        external: 10 * 1024 * 1024,
        arrayBuffers: 5 * 1024 * 1024,
      });
    });
  });

  describe('POST /api/health', () => {
    it('should perform basic health check without detailed tests', async () => {
      // Arrange
      const request = createMockRequest({});

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.status).toBe('healthy');
      expect(responseData.detailedTests).toBeUndefined();

      expect(mockAnalysisService.healthCheck).toHaveBeenCalled();
      expect(mockAnalysisService.getStats).toHaveBeenCalled();
    });

    it('should perform detailed tests when requested', async () => {
      // Arrange
      const request = createMockRequest({
        includeDetailedTests: true,
        testGrokConnection: false,
      });

      // Mock cache service for detailed tests
      const mockCacheService = {
        set: jest.fn().mockResolvedValue(undefined),
        get: jest
          .fn()
          .mockResolvedValueOnce('health_test_value') // For get test
          .mockResolvedValueOnce(null), // For delete verification
        del: jest.fn().mockResolvedValue(undefined),
      };

      // Mock the cache import
      jest.doMock('../../../lib/cache', () => ({
        getCacheService: () => mockCacheService,
      }));

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.status).toBe('healthy');
      expect(responseData.detailedTests).toBeDefined();
      expect(responseData.detailedTests.cacheOperations).toBeDefined();
      expect(responseData.detailedTests.environmentConfig).toBeDefined();
      expect(responseData.detailedTests.systemResources).toBeDefined();
      expect(responseData.detailedTests.grokConnection).toBeUndefined(); // Not requested
    });

    it('should test Grok connection when requested', async () => {
      // Arrange
      const request = createMockRequest({
        includeDetailedTests: true,
        testGrokConnection: true,
      });

      // Mock Grok service for detailed tests
      const mockGrokService = {
        testConnection: jest.fn().mockResolvedValue(true),
      };

      jest.doMock('../../../services/grok-analysis', () => ({
        grokAnalysisService: mockGrokService,
      }));

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.detailedTests.grokConnection).toBeDefined();
      expect(responseData.detailedTests.grokConnection.status).toBe('healthy');
    });

    it('should handle invalid JSON in POST body gracefully', async () => {
      // Arrange
      const url = 'http://localhost:3000/api/health';
      const request = new NextRequest(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'invalid json',
      });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert - Should still work with default options
      expect(response.status).toBe(200);
      expect(responseData.status).toBe('healthy');
      expect(responseData.detailedTests).toBeUndefined();
    });

    it('should handle detailed test failures gracefully', async () => {
      // Arrange
      const request = createMockRequest({
        includeDetailedTests: true,
      });

      // Mock cache service to fail
      jest.doMock('../../../lib/cache', () => ({
        getCacheService: () => {
          throw new Error('Cache service unavailable');
        },
      }));

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData.detailedTests).toBeDefined();
      expect(responseData.detailedTests.error).toBeDefined();
    });

    it('should return unhealthy status when detailed tests fail completely', async () => {
      // Arrange
      mockAnalysisService.healthCheck.mockRejectedValue(
        new Error('Complete failure')
      );

      const request = createMockRequest({
        includeDetailedTests: true,
      });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(503);
      expect(responseData.status).toBe('unhealthy');
      expect(responseData.error).toBe('Detailed health check failed');
    });
  });

  describe('Status determination logic', () => {
    it('should prioritize Grok API health over cache health', async () => {
      // Test case: Grok down, cache up = unhealthy
      mockAnalysisService.healthCheck.mockResolvedValue({
        grok: false,
        cache: true,
        overall: false,
        details: {
          grok: { status: 'error', error: 'API unavailable' },
          cache: { status: 'ok' },
        },
      });

      const request = createMockRequest();
      const response = await GET(request);
      const responseData = await response.json();

      expect(responseData.status).toBe('unhealthy');
    });

    it('should return degraded when only cache is down', async () => {
      // Test case: Grok up, cache down = degraded
      mockAnalysisService.healthCheck.mockResolvedValue({
        grok: true,
        cache: false,
        overall: false,
        details: {
          grok: { status: 'ok' },
          cache: { status: 'error', error: 'Redis timeout' },
        },
      });

      const request = createMockRequest();
      const response = await GET(request);
      const responseData = await response.json();

      expect(responseData.status).toBe('degraded');
      expect(response.status).toBe(200); // Degraded still returns 200
    });
  });

  describe('Environment configuration tests', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should report healthy config when required env vars are present', async () => {
      // Arrange
      process.env.XAI_API_KEY = 'test-key';
      process.env.NODE_ENV = 'test';
      process.env.REDIS_URL = 'redis://localhost:6379';
      process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';

      const request = createMockRequest({
        includeDetailedTests: true,
      });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(responseData.detailedTests.environmentConfig.status).toBe(
        'healthy'
      );
      expect(
        responseData.detailedTests.environmentConfig.config.grokApiKey
      ).toBe(true);
      expect(responseData.detailedTests.environmentConfig.config.nodeEnv).toBe(
        true
      );
    });

    it('should report degraded config when optional env vars are missing', async () => {
      // Arrange
      process.env.XAI_API_KEY = 'test-key';
      process.env.NODE_ENV = 'test';
      delete process.env.REDIS_URL;
      delete process.env.NEXT_PUBLIC_APP_URL;

      const request = createMockRequest({
        includeDetailedTests: true,
      });

      // Act
      const response = await POST(request);
      const responseData = await response.json();

      // Assert
      expect(
        responseData.detailedTests.environmentConfig.config.grokApiKey
      ).toBe(true);
      expect(responseData.detailedTests.environmentConfig.config.redisUrl).toBe(
        false
      );
    });
  });
});
