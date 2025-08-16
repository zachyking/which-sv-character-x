import { analyticsService } from './analytics';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: number;
  services: {
    grokApi: ServiceHealth;
    cache: ServiceHealth;
    analytics: ServiceHealth;
  };
  metrics: {
    responseTime: number;
    errorRate: number;
    cacheHitRate: number;
    requestsPerHour: number;
  };
}

export interface ServiceHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  lastError?: string;
  lastCheck: number;
}

class MonitoringService {
  private healthChecks: Map<string, ServiceHealth> = new Map();
  private readonly thresholds = {
    responseTime: 10000, // 10 seconds
    errorRate: 0.1, // 10%
    cacheHitRate: 0.3, // 30% minimum
  };

  /**
   * Perform health check and return status
   */
  async getHealthStatus(): Promise<HealthStatus> {
    const metrics = analyticsService.getPerformanceMetrics();

    // Check individual services
    const grokApiHealth = await this.checkGrokApiHealth();
    const cacheHealth = this.checkCacheHealth(metrics);
    const analyticsHealth = this.checkAnalyticsHealth();

    // Determine overall status
    const services = {
      grokApi: grokApiHealth,
      cache: cacheHealth,
      analytics: analyticsHealth,
    };
    const overallStatus = this.determineOverallStatus(services, metrics);

    return {
      status: overallStatus,
      timestamp: Date.now(),
      services,
      metrics: {
        responseTime: metrics.grokApiResponseTime,
        errorRate: metrics.errorRate,
        cacheHitRate: metrics.cacheHitRate,
        requestsPerHour: metrics.requestsPerHour,
      },
    };
  }

  /**
   * Check Grok API health
   */
  private async checkGrokApiHealth(): Promise<ServiceHealth> {
    const cached = this.healthChecks.get('grokApi');

    // Use cached result if recent (within 5 minutes)
    if (cached && Date.now() - cached.lastCheck < 5 * 60 * 1000) {
      return cached;
    }

    const startTime = Date.now();
    let health: ServiceHealth;

    try {
      // Simple health check - just verify API key is configured
      const hasApiKey = !!process.env.XAI_API_KEY;
      const responseTime = Date.now() - startTime;

      if (!hasApiKey) {
        health = {
          status: 'unhealthy',
          lastError: 'Grok API key not configured',
          lastCheck: Date.now(),
        };
      } else {
        // Check recent performance metrics
        const metrics = analyticsService.getPerformanceMetrics();
        const status =
          metrics.grokApiResponseTime > this.thresholds.responseTime
            ? 'degraded'
            : 'healthy';

        health = {
          status,
          responseTime: metrics.grokApiResponseTime || responseTime,
          lastCheck: Date.now(),
        };
      }
    } catch (error) {
      health = {
        status: 'unhealthy',
        lastError: error instanceof Error ? error.message : 'Unknown error',
        lastCheck: Date.now(),
      };
    }

    this.healthChecks.set('grokApi', health);
    return health;
  }

  /**
   * Check cache health based on metrics
   */
  private checkCacheHealth(
    metrics: ReturnType<typeof analyticsService.getPerformanceMetrics>
  ): ServiceHealth {
    const status =
      metrics.cacheHitRate < this.thresholds.cacheHitRate
        ? 'degraded'
        : 'healthy';

    return {
      status,
      responseTime: 0, // Cache should be fast
      lastCheck: Date.now(),
    };
  }

  /**
   * Check analytics service health
   */
  private checkAnalyticsHealth(): ServiceHealth {
    const isEnabled = process.env.ANALYTICS_ENABLED === 'true';

    return {
      status: isEnabled ? 'healthy' : 'degraded',
      lastCheck: Date.now(),
    };
  }

  /**
   * Determine overall system status
   */
  private determineOverallStatus(
    services: Record<string, ServiceHealth>,
    metrics: ReturnType<typeof analyticsService.getPerformanceMetrics>
  ): 'healthy' | 'degraded' | 'unhealthy' {
    // If any service is unhealthy, system is unhealthy
    if (Object.values(services).some((s) => s.status === 'unhealthy')) {
      return 'unhealthy';
    }

    // If error rate is too high, system is degraded
    if (metrics.errorRate > this.thresholds.errorRate) {
      return 'degraded';
    }

    // If any service is degraded, system is degraded
    if (Object.values(services).some((s) => s.status === 'degraded')) {
      return 'degraded';
    }

    return 'healthy';
  }

  /**
   * Get alerts based on current metrics
   */
  getAlerts(): Array<{
    level: 'warning' | 'error';
    message: string;
    metric?: string;
  }> {
    const alerts: Array<{
      level: 'warning' | 'error';
      message: string;
      metric?: string;
    }> = [];
    const metrics = analyticsService.getPerformanceMetrics();

    // High error rate
    if (metrics.errorRate > this.thresholds.errorRate) {
      alerts.push({
        level: 'error',
        message: `High error rate: ${(metrics.errorRate * 100).toFixed(1)}%`,
        metric: 'errorRate',
      });
    }

    // Slow response times
    if (metrics.grokApiResponseTime > this.thresholds.responseTime) {
      alerts.push({
        level: 'warning',
        message: `Slow Grok API response: ${metrics.grokApiResponseTime}ms`,
        metric: 'responseTime',
      });
    }

    // Low cache hit rate
    if (metrics.cacheHitRate < this.thresholds.cacheHitRate) {
      alerts.push({
        level: 'warning',
        message: `Low cache hit rate: ${(metrics.cacheHitRate * 100).toFixed(1)}%`,
        metric: 'cacheHitRate',
      });
    }

    return alerts;
  }

  /**
   * Record performance timing for monitoring
   */
  recordTiming(operation: string, startTime: number): void {
    const duration = Date.now() - startTime;

    analyticsService.trackApiCall({
      endpoint: operation,
      method: 'INTERNAL',
      responseTimeMs: duration,
      statusCode: 200,
      success: true,
    });
  }

  /**
   * Record error for monitoring
   */
  recordError(error: Error, context?: string): void {
    analyticsService.trackError({
      error: error.message,
      endpoint: context,
    });
  }
}

// Singleton instance
export const monitoringService = new MonitoringService();
