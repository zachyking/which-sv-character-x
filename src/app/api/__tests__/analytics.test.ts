/**
 * Analytics API endpoint tests
 */

import { NextRequest } from 'next/server';

// Mock analytics service
const mockGetMetrics = jest.fn();
const mockGetPerformanceMetrics = jest.fn();

jest.mock('../../../services/analytics', () => ({
  analyticsService: {
    getMetrics: mockGetMetrics,
    getPerformanceMetrics: mockGetPerformanceMetrics,
    trackApiCall: jest.fn(),
  },
}));

// Mock monitoring service
const mockGetAlerts = jest.fn();
const mockGetHealthStatus = jest.fn();

jest.mock('../../../services/monitoring', () => ({
  monitoringService: {
    getAlerts: mockGetAlerts,
    getHealthStatus: mockGetHealthStatus,
    recordError: jest.fn(),
  },
}));

// Import the route handler after mocking
import { GET } from '../analytics/route';

describe('/api/analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mock responses
    mockGetMetrics.mockReturnValue({
      totalAnalyses: 100,
      characterDistribution: { richard_hendricks: 50, erlich_bachman: 30 },
      popularCharacters: [
        { character: 'richard_hendricks', count: 50 },
        { character: 'erlich_bachman', count: 30 },
      ],
      averageResponseTime: 2500,
      cacheHitRate: 0.75,
      errorRate: 0.05,
    });

    mockGetPerformanceMetrics.mockReturnValue({
      grokApiResponseTime: 2500,
      requestsPerHour: 25,
      cacheHitRate: 0.75,
      errorRate: 0.05,
    });

    mockGetAlerts.mockReturnValue([]);
  });

  it('should return analytics data successfully', async () => {
    const request = new NextRequest('http://localhost/api/analytics');

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.metrics.totalAnalyses).toBe(100);
    expect(data.data.metrics.characterDistribution.richard_hendricks).toBe(50);
    expect(data.data.timeRange).toBe('24 hours');
  });

  it('should handle custom time range', async () => {
    const request = new NextRequest('http://localhost/api/analytics?hours=48');

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.timeRange).toBe('48 hours');
    expect(mockGetMetrics).toHaveBeenCalledWith(48 * 60 * 60 * 1000);
  });

  it('should include alerts when details requested', async () => {
    mockGetAlerts.mockReturnValue([
      {
        level: 'warning',
        message: 'High response time',
        metric: 'responseTime',
      },
    ]);

    mockGetHealthStatus.mockResolvedValue({
      status: 'healthy',
      timestamp: Date.now(),
      services: {
        grokApi: { status: 'healthy', lastCheck: Date.now() },
        cache: { status: 'healthy', lastCheck: Date.now() },
        analytics: { status: 'healthy', lastCheck: Date.now() },
      },
    });

    const request = new NextRequest(
      'http://localhost/api/analytics?details=true'
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.metrics.alerts).toHaveLength(1);
    expect(data.data.metrics.systemHealth).toBeDefined();
  });

  it('should reject invalid time range', async () => {
    const request = new NextRequest('http://localhost/api/analytics?hours=200');

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toContain('Invalid time range');
  });

  it('should handle errors gracefully', async () => {
    mockGetMetrics.mockImplementation(() => {
      throw new Error('Analytics service error');
    });

    const request = new NextRequest('http://localhost/api/analytics');

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe('Failed to retrieve analytics data');
  });
});
