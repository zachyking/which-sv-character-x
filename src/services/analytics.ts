import { CharacterType } from '../types/character';

export interface AnalyticsEvent {
  type: 'character_match' | 'api_call' | 'cache_hit' | 'cache_miss' | 'error';
  timestamp: number;
  data: Record<string, any>;
}

export interface CharacterMatchEvent {
  characterId: CharacterType;
  confidence: number;
  processingTimeMs: number;
  cached: boolean;
  userAgent?: string;
  country?: string;
}

export interface ApiCallEvent {
  endpoint: string;
  method: string;
  responseTimeMs: number;
  statusCode: number;
  success: boolean;
}

export interface CacheEvent {
  operation: 'hit' | 'miss' | 'set' | 'delete';
  key: string;
  ttl?: number;
}

export interface ErrorEvent {
  error: string;
  endpoint?: string;
  statusCode?: number;
  userAgent?: string;
}

export interface AnalyticsMetrics {
  characterDistribution: Record<CharacterType, number>;
  totalAnalyses: number;
  cacheHitRate: number;
  averageResponseTime: number;
  errorRate: number;
  popularCharacters: Array<{ character: CharacterType; count: number }>;
}

class AnalyticsService {
  private events: AnalyticsEvent[] = [];
  private readonly maxEvents = 10000; // Keep last 10k events in memory
  private readonly enabled: boolean;

  constructor() {
    this.enabled = process.env.ANALYTICS_ENABLED === 'true';
  }

  /**
   * Track a character match event (privacy-compliant)
   */
  trackCharacterMatch(event: CharacterMatchEvent): void {
    if (!this.enabled) return;

    // Privacy-compliant: no username or personal data stored
    this.addEvent({
      type: 'character_match',
      timestamp: Date.now(),
      data: {
        characterId: event.characterId,
        confidence: Math.round(event.confidence),
        processingTimeMs: event.processingTimeMs,
        cached: event.cached,
        // Only store general user agent info, not full string
        browser: this.extractBrowserInfo(event.userAgent),
        country: event.country, // Can be derived from IP without storing IP
      },
    });
  }

  /**
   * Track API call performance
   */
  trackApiCall(event: ApiCallEvent): void {
    if (!this.enabled) return;

    this.addEvent({
      type: 'api_call',
      timestamp: Date.now(),
      data: {
        endpoint: event.endpoint,
        method: event.method,
        responseTimeMs: event.responseTimeMs,
        statusCode: event.statusCode,
        success: event.success,
      },
    });
  }

  /**
   * Track cache operations
   */
  trackCacheOperation(event: CacheEvent): void {
    if (!this.enabled) return;

    this.addEvent({
      type: event.operation === 'hit' ? 'cache_hit' : 'cache_miss',
      timestamp: Date.now(),
      data: {
        operation: event.operation,
        // Hash the key to avoid storing usernames
        keyHash: this.hashKey(event.key),
        ttl: event.ttl,
      },
    });
  }

  /**
   * Track errors (privacy-compliant)
   */
  trackError(event: ErrorEvent): void {
    if (!this.enabled) return;

    this.addEvent({
      type: 'error',
      timestamp: Date.now(),
      data: {
        error: event.error,
        endpoint: event.endpoint,
        statusCode: event.statusCode,
        browser: this.extractBrowserInfo(event.userAgent),
      },
    });
  }

  /**
   * Get analytics metrics
   */
  getMetrics(timeRangeMs: number = 24 * 60 * 60 * 1000): AnalyticsMetrics {
    const cutoff = Date.now() - timeRangeMs;
    const recentEvents = this.events.filter((e) => e.timestamp >= cutoff);

    const characterMatches = recentEvents.filter(
      (e) => e.type === 'character_match'
    );
    const apiCalls = recentEvents.filter((e) => e.type === 'api_call');
    const cacheHits = recentEvents.filter((e) => e.type === 'cache_hit');
    const cacheMisses = recentEvents.filter((e) => e.type === 'cache_miss');
    const errors = recentEvents.filter((e) => e.type === 'error');

    // Character distribution
    const characterDistribution: Record<string, number> = {};
    characterMatches.forEach((event) => {
      const characterId = event.data.characterId;
      characterDistribution[characterId] =
        (characterDistribution[characterId] || 0) + 1;
    });

    // Popular characters (sorted by count)
    const popularCharacters = Object.entries(characterDistribution)
      .map(([character, count]) => ({
        character: character as CharacterType,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    // Cache hit rate
    const totalCacheOperations = cacheHits.length + cacheMisses.length;
    const cacheHitRate =
      totalCacheOperations > 0 ? cacheHits.length / totalCacheOperations : 0;

    // Average response time
    const responseTimes = apiCalls
      .map((e) => e.data.responseTimeMs)
      .filter((t) => typeof t === 'number');
    const averageResponseTime =
      responseTimes.length > 0
        ? responseTimes.reduce((sum, time) => sum + time, 0) /
          responseTimes.length
        : 0;

    // Error rate
    const totalRequests = apiCalls.length;
    const errorRate = totalRequests > 0 ? errors.length / totalRequests : 0;

    return {
      characterDistribution: characterDistribution as Record<
        CharacterType,
        number
      >,
      totalAnalyses: characterMatches.length,
      cacheHitRate,
      averageResponseTime,
      errorRate,
      popularCharacters,
    };
  }

  /**
   * Get performance metrics for monitoring
   */
  getPerformanceMetrics(): {
    grokApiResponseTime: number;
    cacheHitRate: number;
    errorRate: number;
    requestsPerHour: number;
  } {
    const metrics = this.getMetrics();
    const hourlyEvents = this.events.filter(
      (e) => e.timestamp >= Date.now() - 60 * 60 * 1000
    );

    return {
      grokApiResponseTime: metrics.averageResponseTime,
      cacheHitRate: metrics.cacheHitRate,
      errorRate: metrics.errorRate,
      requestsPerHour: hourlyEvents.filter((e) => e.type === 'api_call').length,
    };
  }

  /**
   * Clear old events to prevent memory leaks
   */
  cleanup(): void {
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }
  }

  /**
   * Export analytics data (for external analytics services)
   */
  exportData(timeRangeMs: number = 24 * 60 * 60 * 1000): AnalyticsEvent[] {
    const cutoff = Date.now() - timeRangeMs;
    return this.events.filter((e) => e.timestamp >= cutoff);
  }

  private addEvent(event: AnalyticsEvent): void {
    this.events.push(event);

    // Cleanup periodically
    if (this.events.length % 1000 === 0) {
      this.cleanup();
    }
  }

  private extractBrowserInfo(userAgent?: string): string | undefined {
    if (!userAgent) return undefined;

    // Extract only general browser info, not full user agent
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Other';
  }

  private hashKey(key: string): string {
    // Simple hash to avoid storing actual usernames
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }
}

// Singleton instance
export const analyticsService = new AnalyticsService();
