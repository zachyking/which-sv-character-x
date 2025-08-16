/**
 * Performance monitoring API endpoint
 * Provides performance metrics and bundle analysis data
 */

import { NextRequest, NextResponse } from 'next/server';
import { PerformanceMonitor } from '@/lib/performance';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const metric = searchParams.get('metric');

    if (metric) {
      // Get specific metric
      const data = PerformanceMonitor.getMetrics(metric);
      if (!data) {
        return NextResponse.json(
          { error: `Metric '${metric}' not found` },
          { status: 404 }
        );
      }

      return NextResponse.json({
        metric,
        data,
        timestamp: new Date().toISOString(),
      });
    } else {
      // Get all metrics
      const allMetrics = PerformanceMonitor.getAllMetrics();

      return NextResponse.json({
        metrics: allMetrics,
        timestamp: new Date().toISOString(),
        summary: {
          totalMetrics: Object.keys(allMetrics).length,
          availableMetrics: Object.keys(allMetrics),
        },
      });
    }
  } catch (error) {
    console.error('Performance API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { metric, value } = body;

    if (!metric || typeof value !== 'number') {
      return NextResponse.json(
        {
          error:
            'Invalid request body. Expected { metric: string, value: number }',
        },
        { status: 400 }
      );
    }

    PerformanceMonitor.recordMetric(metric, value);

    return NextResponse.json({
      success: true,
      metric,
      value,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Performance API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const metric = searchParams.get('metric');

    if (metric) {
      // Clear specific metric (not implemented in PerformanceMonitor yet)
      return NextResponse.json(
        { error: 'Clearing specific metrics not implemented' },
        { status: 501 }
      );
    } else {
      // Clear all metrics
      PerformanceMonitor['metrics'].clear();

      return NextResponse.json({
        success: true,
        message: 'All performance metrics cleared',
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('Performance API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
