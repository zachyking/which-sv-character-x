/**
 * Analytics API endpoint
 * Provides analytics data and metrics (privacy-compliant)
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyticsService } from '../../../services/analytics';
import { monitoringService } from '../../../services/monitoring';

export interface AnalyticsResponse {
  success: boolean;
  data?: {
    metrics: any;
    timeRange: string;
    generatedAt: string;
  };
  error?: string;
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const timeRangeHours = parseInt(searchParams.get('hours') || '24', 10);
    const includeDetails = searchParams.get('details') === 'true';

    // Validate time range (max 7 days)
    if (timeRangeHours < 1 || timeRangeHours > 168) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Invalid time range. Must be between 1 and 168 hours (7 days).',
        } as AnalyticsResponse,
        { status: 400 }
      );
    }

    const timeRangeMs = timeRangeHours * 60 * 60 * 1000;

    // Get analytics metrics
    const metrics = analyticsService.getMetrics(timeRangeMs);
    const performanceMetrics = analyticsService.getPerformanceMetrics();

    // Get monitoring alerts if details requested
    let alerts;
    if (includeDetails) {
      alerts = monitoringService.getAlerts();
    }

    const response: AnalyticsResponse = {
      success: true,
      data: {
        metrics: {
          // Character analysis metrics
          totalAnalyses: metrics.totalAnalyses,
          characterDistribution: metrics.characterDistribution,
          popularCharacters: metrics.popularCharacters.slice(0, 10), // Top 10

          // Performance metrics
          averageResponseTime: Math.round(metrics.averageResponseTime),
          cacheHitRate: Math.round(metrics.cacheHitRate * 100) / 100, // Round to 2 decimals
          errorRate: Math.round(metrics.errorRate * 100) / 100,

          // Real-time performance
          currentPerformance: {
            grokApiResponseTime: Math.round(
              performanceMetrics.grokApiResponseTime
            ),
            requestsPerHour: performanceMetrics.requestsPerHour,
            cacheHitRate:
              Math.round(performanceMetrics.cacheHitRate * 100) / 100,
            errorRate: Math.round(performanceMetrics.errorRate * 100) / 100,
          },

          // Additional details if requested
          ...(includeDetails && {
            alerts: alerts || [],
            systemHealth: await getSystemHealthSummary(),
          }),
        },
        timeRange: `${timeRangeHours} hours`,
        generatedAt: new Date().toISOString(),
      },
    };

    // Track analytics API call
    analyticsService.trackApiCall({
      endpoint: '/api/analytics',
      method: 'GET',
      responseTimeMs: Date.now() - startTime,
      statusCode: 200,
      success: true,
    });

    return NextResponse.json(response, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=300', // Cache for 5 minutes
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Analytics API error:', error);

    // Track error
    monitoringService.recordError(
      error instanceof Error ? error : new Error(String(error)),
      '/api/analytics'
    );

    analyticsService.trackApiCall({
      endpoint: '/api/analytics',
      method: 'GET',
      responseTimeMs: Date.now() - startTime,
      statusCode: 500,
      success: false,
    });

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve analytics data',
      } as AnalyticsResponse,
      { status: 500 }
    );
  }
}

/**
 * Export analytics data (for external analytics services)
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse request body
    const body = await request.json();
    const { timeRangeHours = 24, format = 'json' } = body;

    // Validate time range
    if (timeRangeHours < 1 || timeRangeHours > 168) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Invalid time range. Must be between 1 and 168 hours (7 days).',
        },
        { status: 400 }
      );
    }

    const timeRangeMs = timeRangeHours * 60 * 60 * 1000;

    // Export raw analytics data (privacy-compliant)
    const rawData = analyticsService.exportData(timeRangeMs);

    // Format data based on request
    let responseData;
    let contentType = 'application/json';

    if (format === 'csv') {
      responseData = convertToCSV(rawData);
      contentType = 'text/csv';
    } else {
      responseData = {
        success: true,
        data: {
          events: rawData,
          totalEvents: rawData.length,
          timeRange: `${timeRangeHours} hours`,
          exportedAt: new Date().toISOString(),
        },
      };
    }

    // Track export request
    analyticsService.trackApiCall({
      endpoint: '/api/analytics',
      method: 'POST',
      responseTimeMs: Date.now() - startTime,
      statusCode: 200,
      success: true,
    });

    return NextResponse.json(responseData, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('Analytics export error:', error);

    monitoringService.recordError(
      error instanceof Error ? error : new Error(String(error)),
      '/api/analytics'
    );

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to export analytics data',
      },
      { status: 500 }
    );
  }
}

/**
 * Get system health summary for analytics
 */
async function getSystemHealthSummary() {
  try {
    const healthStatus = await monitoringService.getHealthStatus();

    return {
      overallStatus: healthStatus.status,
      services: {
        grok: healthStatus.services.grokApi.status,
        cache: healthStatus.services.cache.status,
        analytics: healthStatus.services.analytics.status,
      },
      lastChecked: new Date(healthStatus.timestamp).toISOString(),
    };
  } catch (error) {
    return {
      overallStatus: 'unknown',
      error: 'Failed to get health status',
    };
  }
}

/**
 * Convert analytics data to CSV format
 */
function convertToCSV(data: any[]): string {
  if (data.length === 0) {
    return 'timestamp,type,data\n';
  }

  const headers = ['timestamp', 'type', 'data'];
  const csvRows = [headers.join(',')];

  data.forEach((event) => {
    const row = [
      new Date(event.timestamp).toISOString(),
      event.type,
      JSON.stringify(event.data).replace(/"/g, '""'), // Escape quotes for CSV
    ];
    csvRows.push(row.join(','));
  });

  return csvRows.join('\n');
}
