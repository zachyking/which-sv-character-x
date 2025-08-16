/**
 * Health check API endpoint
 * Monitors Grok API connectivity and system health
 */

import { NextRequest, NextResponse } from 'next/server';
import { analysisService } from '../../../services/analysis';
import { monitoringService } from '../../../services/monitoring';
import { analyticsService } from '../../../services/analytics';

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  services: {
    grok: ServiceHealth;
    cache: ServiceHealth;
    database?: ServiceHealth;
  };
  performance: {
    responseTimeMs: number;
    memoryUsage: NodeJS.MemoryUsage;
    cpuUsage?: number;
  };
  environment: string;
}

export interface ServiceHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTimeMs?: number;
  lastChecked: string;
  error?: string;
  details?: Record<string, any>;
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Use monitoring service for comprehensive health check
    const healthStatus = await monitoringService.getHealthStatus();
    const alerts = monitoringService.getAlerts();
    const performanceMetrics = analyticsService.getPerformanceMetrics();

    // Get memory usage
    const memoryUsage = process.memoryUsage();
    const responseTimeMs = Date.now() - startTime;

    const response: HealthCheckResponse & {
      alerts?: Array<{ level: string; message: string; metric?: string }>;
      analytics?: any;
    } = {
      status: healthStatus.status,
      timestamp: healthStatus.timestamp.toString(),
      uptime: process.uptime(),
      version: '1.0.0',
      services: {
        grok: {
          status: healthStatus.services.grokApi.status,
          responseTimeMs: healthStatus.services.grokApi.responseTime,
          lastChecked: new Date(
            healthStatus.services.grokApi.lastCheck
          ).toISOString(),
          error: healthStatus.services.grokApi.lastError,
        },
        cache: {
          status: healthStatus.services.cache.status,
          lastChecked: new Date(
            healthStatus.services.cache.lastCheck
          ).toISOString(),
          details: {
            hitRate: healthStatus.metrics.cacheHitRate,
          },
        },
      },
      performance: {
        responseTimeMs,
        memoryUsage,
      },
      environment: process.env.NODE_ENV || 'unknown',
      alerts: alerts.length > 0 ? alerts : undefined,
      analytics: {
        requestsPerHour: performanceMetrics.requestsPerHour,
        averageResponseTime: performanceMetrics.grokApiResponseTime,
        cacheHitRate: performanceMetrics.cacheHitRate,
        errorRate: performanceMetrics.errorRate,
      },
    };

    // Set appropriate HTTP status code
    const httpStatus = getHttpStatusForHealth(healthStatus.status);

    // Track health check API call
    analyticsService.trackApiCall({
      endpoint: '/api/health',
      method: 'GET',
      responseTimeMs,
      statusCode: httpStatus,
      success: true,
    });

    return NextResponse.json(response, {
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Health check failed:', error);

    // Track error
    monitoringService.recordError(
      error instanceof Error ? error : new Error(String(error)),
      '/api/health'
    );

    analyticsService.trackApiCall({
      endpoint: '/api/health',
      method: 'GET',
      responseTimeMs: Date.now() - startTime,
      statusCode: 503,
      success: false,
    });

    const errorResponse: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
      services: {
        grok: {
          status: 'unhealthy',
          lastChecked: new Date().toISOString(),
          error: 'Health check failed',
        },
        cache: {
          status: 'unhealthy',
          lastChecked: new Date().toISOString(),
          error: 'Health check failed',
        },
      },
      performance: {
        responseTimeMs: Date.now() - startTime,
        memoryUsage: process.memoryUsage(),
      },
      environment: process.env.NODE_ENV || 'unknown',
    };

    return NextResponse.json(errorResponse, {
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  }
}

/**
 * Detailed health check endpoint with more comprehensive testing
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse request body for detailed check options
    let options: {
      includeDetailedTests?: boolean;
      testGrokConnection?: boolean;
    } = {};

    try {
      const body = await request.json();
      options = body || {};
    } catch {
      // Ignore JSON parsing errors for POST health checks
    }

    // Perform basic health checks
    const healthResult = await analysisService.healthCheck();
    const stats = await analysisService.getStats();

    // Perform detailed tests if requested
    let detailedTests: Record<string, any> = {};

    if (options.includeDetailedTests) {
      detailedTests = await performDetailedHealthTests(
        options.testGrokConnection
      );
    }

    // Determine overall status
    const overallStatus = determineOverallStatus(healthResult, detailedTests);

    // Get performance metrics
    const memoryUsage = process.memoryUsage();
    const responseTimeMs = Date.now() - startTime;

    const response: HealthCheckResponse & {
      detailedTests?: Record<string, any>;
    } = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: stats.uptime,
      version: stats.version,
      services: {
        grok: {
          status: healthResult.grok ? 'healthy' : 'unhealthy',
          lastChecked: new Date().toISOString(),
          error: healthResult.details.grok?.error,
          details: healthResult.details.grok,
        },
        cache: {
          status: healthResult.cache ? 'healthy' : 'unhealthy',
          lastChecked: new Date().toISOString(),
          error: healthResult.details.cache?.error,
          details: healthResult.details.cache,
        },
      },
      performance: {
        responseTimeMs,
        memoryUsage,
      },
      environment: process.env.NODE_ENV || 'unknown',
      detailedTests: options.includeDetailedTests ? detailedTests : undefined,
    };

    const httpStatus = getHttpStatusForHealth(overallStatus);

    return NextResponse.json(response, {
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Detailed health check failed:', error);

    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: 'Detailed health check failed',
        details:
          process.env.NODE_ENV === 'development'
            ? error instanceof Error
              ? error.message
              : String(error)
            : 'Internal server error',
      },
      { status: 503 }
    );
  }
}

/**
 * Perform detailed health tests
 */
async function performDetailedHealthTests(
  testGrokConnection: boolean = false
): Promise<Record<string, any>> {
  const tests: Record<string, any> = {};

  try {
    // Test cache operations
    tests.cacheOperations = await testCacheOperations();

    // Test Grok connection if requested (this might use API quota)
    if (testGrokConnection) {
      tests.grokConnection = await testGrokApiConnection();
    }

    // Test environment variables
    tests.environmentConfig = testEnvironmentConfig();

    // Test system resources
    tests.systemResources = testSystemResources();
  } catch (error) {
    tests.error = error instanceof Error ? error.message : String(error);
  }

  return tests;
}

/**
 * Test cache operations
 */
async function testCacheOperations(): Promise<{
  status: string;
  operations: Record<string, boolean>;
}> {
  const operations = {
    set: false,
    get: false,
    delete: false,
  };

  try {
    const { getCacheService } = await import('../../../lib/cache');
    const cache = getCacheService();

    // Test set operation
    await cache.set('health_test_key', 'health_test_value', 60);
    operations.set = true;

    // Test get operation
    const value = await cache.get('health_test_key');
    operations.get = value === 'health_test_value';

    // Test delete operation
    await cache.del('health_test_key');
    const deletedValue = await cache.get('health_test_key');
    operations.delete = deletedValue === null;

    const allPassed = Object.values(operations).every(Boolean);

    return {
      status: allPassed ? 'healthy' : 'degraded',
      operations,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      operations,
      error: error instanceof Error ? error.message : String(error),
    } as any;
  }
}

/**
 * Test Grok API connection (use sparingly as it consumes API quota)
 */
async function testGrokApiConnection(): Promise<{
  status: string;
  responseTimeMs?: number;
  error?: string;
}> {
  const startTime = Date.now();

  try {
    const { grokAnalysisService } = await import(
      '../../../services/grok-analysis'
    );

    // Test connection without making a full analysis request
    const connected = await grokAnalysisService.testConnection();
    const responseTimeMs = Date.now() - startTime;

    return {
      status: connected ? 'healthy' : 'unhealthy',
      responseTimeMs,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Test environment configuration
 */
function testEnvironmentConfig(): {
  status: string;
  config: Record<string, boolean>;
} {
  const config = {
    grokApiKey: !!process.env.XAI_API_KEY,
    redisUrl: !!process.env.REDIS_URL,
    nodeEnv: !!process.env.NODE_ENV,
    nextPublicAppUrl: !!process.env.NEXT_PUBLIC_APP_URL,
  };

  const requiredConfigPresent = config.grokApiKey && config.nodeEnv;

  return {
    status: requiredConfigPresent ? 'healthy' : 'degraded',
    config,
  };
}

/**
 * Test system resources
 */
function testSystemResources(): {
  status: string;
  resources: Record<string, any>;
} {
  const memoryUsage = process.memoryUsage();
  const memoryUsageMB = {
    rss: Math.round(memoryUsage.rss / 1024 / 1024),
    heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
    heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
    external: Math.round(memoryUsage.external / 1024 / 1024),
  };

  // Simple thresholds for memory usage (adjust based on your deployment)
  const memoryHealthy = memoryUsageMB.heapUsed < 512; // Less than 512MB heap usage

  return {
    status: memoryHealthy ? 'healthy' : 'degraded',
    resources: {
      uptime: process.uptime(),
      memoryUsageMB,
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
    },
  };
}

/**
 * Determine overall system status
 */
function determineOverallStatus(
  healthResult: { grok: boolean; cache: boolean; overall: boolean },
  detailedTests?: Record<string, any>
): 'healthy' | 'degraded' | 'unhealthy' {
  // Critical services must be healthy
  if (!healthResult.grok) {
    return 'unhealthy';
  }

  // Cache issues are degraded, not unhealthy
  if (!healthResult.cache) {
    return 'degraded';
  }

  // Check detailed tests if available
  if (detailedTests) {
    const hasUnhealthyTests = Object.values(detailedTests).some(
      (test: any) => test?.status === 'unhealthy'
    );

    if (hasUnhealthyTests) {
      return 'unhealthy';
    }

    const hasDegradedTests = Object.values(detailedTests).some(
      (test: any) => test?.status === 'degraded'
    );

    if (hasDegradedTests) {
      return 'degraded';
    }
  }

  return 'healthy';
}

/**
 * Get HTTP status code for health status
 */
function getHttpStatusForHealth(
  status: 'healthy' | 'degraded' | 'unhealthy'
): number {
  switch (status) {
    case 'healthy':
      return 200;
    case 'degraded':
      return 200; // Still operational
    case 'unhealthy':
      return 503;
    default:
      return 503;
  }
}
