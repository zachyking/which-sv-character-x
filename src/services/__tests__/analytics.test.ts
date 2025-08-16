import { analyticsService } from '../analytics';
import { CharacterType } from '@/types/character';

describe('AnalyticsService', () => {
  beforeEach(() => {
    // Clear events before each test
    (analyticsService as any).events = [];
  });

  it('should track character match events when enabled', () => {
    const originalEnabled = process.env.ANALYTICS_ENABLED;
    process.env.ANALYTICS_ENABLED = 'true';

    analyticsService.trackCharacterMatch({
      characterId: 'richard_hendricks' as CharacterType,
      confidence: 85.5,
      processingTimeMs: 1500,
      cached: false,
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      country: 'US',
    });

    const metrics = analyticsService.getMetrics();
    expect(metrics.totalAnalyses).toBe(1);
    expect(metrics.characterDistribution['richard_hendricks']).toBe(1);

    process.env.ANALYTICS_ENABLED = originalEnabled;
  });

  it('should not track events when disabled', () => {
    const originalEnabled = process.env.ANALYTICS_ENABLED;
    process.env.ANALYTICS_ENABLED = 'false';

    analyticsService.trackCharacterMatch({
      characterId: 'richard_hendricks' as CharacterType,
      confidence: 85.5,
      processingTimeMs: 1500,
      cached: false,
    });

    const metrics = analyticsService.getMetrics();
    expect(metrics.totalAnalyses).toBe(0);

    process.env.ANALYTICS_ENABLED = originalEnabled;
  });

  it('should calculate cache hit rate correctly', () => {
    const originalEnabled = process.env.ANALYTICS_ENABLED;
    process.env.ANALYTICS_ENABLED = 'true';

    // 3 hits, 1 miss = 75% hit rate
    analyticsService.trackCacheOperation({ operation: 'hit', key: 'key1' });
    analyticsService.trackCacheOperation({ operation: 'hit', key: 'key2' });
    analyticsService.trackCacheOperation({ operation: 'hit', key: 'key3' });
    analyticsService.trackCacheOperation({ operation: 'miss', key: 'key4' });

    const metrics = analyticsService.getMetrics();
    expect(metrics.cacheHitRate).toBe(0.75);

    process.env.ANALYTICS_ENABLED = originalEnabled;
  });

  it('should not store personal data', () => {
    const originalEnabled = process.env.ANALYTICS_ENABLED;
    process.env.ANALYTICS_ENABLED = 'true';

    analyticsService.trackCharacterMatch({
      characterId: 'richard_hendricks' as CharacterType,
      confidence: 85,
      processingTimeMs: 1500,
      cached: false,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    });

    const events = (analyticsService as any).events;
    const event = events[0];

    // Should not contain full user agent
    expect(event.data.browser).toBe('Chrome');
    expect(event.data.userAgent).toBeUndefined();

    // Should not contain any username or personal identifiers
    expect(JSON.stringify(event)).not.toMatch(/username|email|@/);

    process.env.ANALYTICS_ENABLED = originalEnabled;
  });
});
