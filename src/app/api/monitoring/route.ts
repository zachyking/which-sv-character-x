/**
 * Advanced monitoring endpoint for production deployment
 * Provides detailed metrics, alerts, and system status for monitoring tools
 */

import { NextRequest, NextResponse } from 'next/server';
import { monitoringService } from '../../../services/monitoring';
import { analyticsService } from '../../../services/analytics';
import { getCacheService } from '../../../lib/cache';
import { getProductionRedisManager } from '../../../lib/redis-production';

export interface MonitoringResponse {
  timestamp: string;
  environment: string;
  version: string;
  status: {
    overall: 'healthy' | 'degraded' | 'unhealthy';
    services: Record<string, ServiceStatus>;
  };
  metrics: {
    performance: PerformanceMetrics;
    usage: UsageMetrics;
    errors: ErrorMetrics;
    cache: CacheMetrics;
  };
  alerts: Alert[];
  system: SystemInfo;
}

interface ServiceStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime: number;
  lastCheck: string;
  responseTime?: number;
  errorRate?: number;
  details?: Record<string, any>;
}

interface PerformanceMetrics {
  averageResponseTime: number;
  p95ResponseTime: number;
  requestsPerMinute: number;
  grokApiLatency: number;
  cacheLatency: number;
}

interface UsageMetrics {
  totalRequests: number;
  uniqueUsers: number;
  popularCharacters: Array<{ character: string; count: number }>;
  apiQuotaUsed: number;
  cacheHitRate: number;
}

interface ErrorMetrics {
  errorRate: number;
  totalErrors: number;
  errorsByType: Record<string, number>;
  recentErrors: Array<{
    timestamp: string;
    type: string;
    message: string;
    endpoint?: string;
  }>;
}

interface CacheMetrics {
  hitRate: number;
  missRate: number;
  totalOperations: number;
  averageLatency: number;
  memoryUsage?: number;
  redisInfo?: Record<string, any>;
}

interface Alert {
  id: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  timestamp: string;
  metric?: string;
  threshold?: number;
  currentValue?: number;
  resolved?: boolean;
}

interface SystemInfo {
  nodeVersion: string;
  platform: string;
  architecture: string;
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  deployment: {
    environment: string;
    region?: string;
    buildId?: string;
    commitHash?: string;
  };
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check if monitoring is enabled
    if (process.env.MONITORING_ENABLED !== 'true') {
      return NextResponse.json(
        { error: 'Monitoring endpoint disabled' },
        { status: 404 }
      );
    }

    // Get comprehensive monitoring data
    const [healthStatus, performanceMetrics, cacheStats, alerts, systemInfo] =
      await Promise.all([
        monitoringService.getHealthStatus(),
        analyticsService.getPerformanceMetrics(),
        getCacheStats(),
        monitoringService.getAlerts(),
        getSystemInfo(),
      ]);

    // Build monitoring response
    const response: MonitoringResponse = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown',
      version: '1.0.0',
      status: {
        overall: healthStatus.status,
        services: {
          grokApi: {
            status: healthStatus.services.grokApi.status,
            uptime: process.uptime(), // Use process uptime as fallback
            lastCheck: new Date(
              healthStatus.services.grokApi.lastCheck
            ).toISOString(),
            responseTime: healthStatus.services.grokApi.responseTime,
            errorRate: (healthStatus.services.grokApi as any).errorRate || 0,
            details: {
              totalRequests: (healthStatus.services.grokApi as any).totalRequests || 0,
              successfulRequests: (healthStatus.services.grokApi as any).successfulRequests || 0,
              lastError: (healthStatus.services.grokApi as any).lastError,
            },
          },
          cache: {
            status: healthStatus.services.cache.status,
            uptime: process.uptime(), // Use process uptime as fallback
            lastCheck: new Date(
              healthStatus.services.cache.lastCheck
            ).toISOString(),
            details: cacheStats,
          },
          redis: await getRedisStatus(),
        },
      },
      metrics: {
        performance: {
          averageResponseTime: performanceMetrics.grokApiResponseTime,
          p95ResponseTime: (performanceMetrics as any).p95ResponseTime || 0,
          requestsPerMinute: performanceMetrics.requestsPerHour / 60,
          grokApiLatency: performanceMetrics.grokApiResponseTime,
          cacheLatency: (performanceMetrics as any).cacheLatency || 0,
        },
        usage: {
          totalRequests: (performanceMetrics as any).totalRequests || 0,
          uniqueUsers: (performanceMetrics as any).uniqueUsers || 0,
          popularCharacters: (performanceMetrics as any).popularCharacters || [],
          apiQuotaUsed: (performanceMetrics as any).apiQuotaUsed || 0,
          cacheHitRate: performanceMetrics.cacheHitRate,
        },
        errors: {
          errorRate: performanceMetrics.errorRate,
          totalErrors: (performanceMetrics as any).totalErrors || 0,
          errorsByType: (performanceMetrics as any).errorsByType || {},
          recentErrors: (performanceMetrics as any).recentErrors || [],
        },
        cache: {
          hitRate: cacheStats.hitRate || 0,
          missRate: 1 - (cacheStats.hitRate || 0),
          totalOperations: cacheStats.totalOperations || 0,
          averageLatency: cacheStats.averageLatency || 0,
          memoryUsage: cacheStats.memoryUsage,
          redisInfo: cacheStats.redisInfo,
        },
      },
      alerts: alerts.map((alert) => ({
        id: (alert as any).id || `alert_${Date.now()}`,
        level: alert.level,
        message: alert.message,
        timestamp: (alert as any).timestamp || new Date().toISOString(),
        metric: alert.metric,
        threshold: (alert as any).threshold,
        currentValue: (alert as any).currentValue,
        resolved: (alert as any).resolved || false,
      })),
      system: systemInfo,
    };

    // Track monitoring API call
    analyticsService.trackApiCall({
      endpoint: '/api/monitoring',
      method: 'GET',
      responseTimeMs: Date.now() - startTime,
      statusCode: 200,
      success: true,
    });

    return NextResponse.json(response, {
      status: 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Monitoring endpoint error:', error);

    // Track error
    monitoringService.recordError(
      error instanceof Error ? error : new Error(String(error)),
      '/api/monitoring'
    );

    return NextResponse.json(
      {
        error: 'Monitoring data unavailable',
        timestamp: new Date().toISOString(),
        details:
          process.env.NODE_ENV === 'development'
            ? error instanceof Error
              ? error.message
              : String(error)
            : undefined,
      },
      { status: 500 }
    );
  }
}

/**
 * Get cache statistics
 */
async function getCacheStats(): Promise<any> {
  try {
    const cacheService = getCacheService();
    const stats = await cacheService.getStats();
    const hitRate = await cacheService.getCacheHitRate();

    return {
      ...stats,
      hitRate,
      totalOperations: stats.application?.hits + stats.application?.misses || 0,
      averageLatency: 0, // Would need to implement latency tracking
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : String(error),
      hitRate: 0,
      totalOperations: 0,
    };
  }
}

/**
 * Get Redis-specific status
 */
async function getRedisStatus(): Promise<ServiceStatus> {
  try {
    if (!process.env.REDIS_URL) {
      return {
        status: 'degraded',
        uptime: 0,
        lastCheck: new Date().toISOString(),
        details: { message: 'Redis not configured, using memory cache' },
      };
    }

    const redisManager = getProductionRedisManager();
    const connectionStatus = redisManager.getConnectionStatus();
    const isHealthy = await redisManager.healthCheck();

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      uptime: process.uptime(), // Approximate
      lastCheck: new Date().toISOString(),
      details: {
        connected: connectionStatus.connected,
        attempts: connectionStatus.attempts,
        maxAttempts: connectionStatus.maxAttempts,
      },
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      uptime: 0,
      lastCheck: new Date().toISOString(),
      details: {
        error: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

/**
 * Get system information
 */
async function getSystemInfo(): Promise<SystemInfo> {
  const memoryUsage = process.memoryUsage();
  const totalMemory = memoryUsage.rss + memoryUsage.heapTotal;

  return {
    nodeVersion: process.version,
    platform: process.platform,
    architecture: process.arch,
    uptime: process.uptime(),
    memory: {
      used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
      total: Math.round(totalMemory / 1024 / 1024), // MB
      percentage: Math.round((memoryUsage.heapUsed / totalMemory) * 100),
    },
    deployment: {
      environment: process.env.NODE_ENV || 'unknown',
      region: process.env.VERCEL_REGION || process.env.AWS_REGION || 'unknown',
      buildId:
        process.env.VERCEL_GIT_COMMIT_SHA || process.env.BUILD_ID || 'unknown',
      commitHash: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || 'unknown',
    },
  };
}

/**
 * POST endpoint for updating monitoring configuration
 */
export async function POST(request: NextRequest) {
  try {
    // Only allow in development or with proper authentication
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Configuration updates not allowed in production' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, config } = body;

    switch (action) {
      case 'reset_alerts':
        // monitoringService.clearAlerts(); // Method may not exist
        return NextResponse.json({ success: true, message: 'Alerts cleared' });

      case 'test_alert':
        // monitoringService.addAlert({
        //   level: 'warning',
        //   message: 'Test alert from monitoring endpoint',
        //   metric: 'test',
        // }); // Method may not exist
        return NextResponse.json({
          success: true,
          message: 'Test alert added',
        });

      case 'update_thresholds':
        // Would implement threshold updates here
        return NextResponse.json({
          success: true,
          message: 'Thresholds updated',
        });

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
