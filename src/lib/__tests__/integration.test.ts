/**
 * Integration tests for core infrastructure setup
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';

describe('Core Infrastructure Integration', () => {
  beforeEach(() => {
    // Set up test environment variables
    process.env.XAI_API_KEY = 'test-key';
    process.env.NODE_ENV = 'test';
    process.env.REDIS_URL = '';
    process.env.CACHE_DEFAULT_TTL = '3600';
  });

  afterEach(() => {
    jest.resetModules();
  });

  it('should load all core modules without errors', async () => {
    // Test that all modules can be imported and initialized
    expect(() => require('../config')).not.toThrow();
    expect(() => require('../cache')).not.toThrow();
    expect(() => require('../../types/grok-schemas')).not.toThrow();
  });

  it('should create cache service with memory fallback', async () => {
    const { getCacheService } = await import('../cache');
    const cacheService = getCacheService();

    expect(cacheService).toBeDefined();

    // Test basic cache operations
    await cacheService.set('test-key', 'test-value', 60);
    const value = await cacheService.get('test-key');
    expect(value).toBe('test-value');

    const exists = await cacheService.exists('test-key');
    expect(exists).toBe(true);

    await cacheService.del('test-key');
    const deletedValue = await cacheService.get('test-key');
    expect(deletedValue).toBeNull();

    await cacheService.disconnect();
  });

  it('should validate Grok response schema', async () => {
    const { validateGrokResponse } = await import('../../types/grok-schemas');

    const validResponse = {
      character: {
        id: 'richard_hendricks',
        name: 'Richard Hendricks',
        confidence: 85,
      },
      explanation:
        'This user demonstrates technical leadership and innovative thinking similar to Richard Hendricks.',
      traits: [
        {
          name: 'Technical Leadership',
          score: 90,
          examples: ['Led technical discussions', 'Mentored junior developers'],
        },
        {
          name: 'Innovation',
          score: 80,
          examples: ['Proposed new architecture', 'Explored cutting-edge tech'],
        },
        {
          name: 'Problem Solving',
          score: 85,
          examples: ['Debugged complex issues', 'Optimized performance'],
        },
      ],
      alternativeMatches: [
        {
          characterId: 'bertram_gilfoyle',
          confidence: 60,
          reason: 'Shows some technical depth and dry humor',
        },
      ],
    };

    expect(() => validateGrokResponse(validResponse)).not.toThrow();
    const result = validateGrokResponse(validResponse);
    expect(result.character.id).toBe('richard_hendricks');
    expect(result.traits).toHaveLength(3);
  });

  it('should generate proper cache keys', async () => {
    const { getCacheService } = await import('../cache');
    const cacheService = getCacheService();

    const key1 = cacheService.generateAnalysisKey('testuser');
    const key2 = cacheService.generateAnalysisKey('testuser', {
      includeRetweets: true,
    });
    const key3 = cacheService.generateUserKey('testuser');

    expect(key1).toBe('v1:analysis:testuser');
    expect(key2).toMatch(/^v1:analysis:testuser:/);
    expect(key3).toBe('v1:user:testuser');
    expect(key1).not.toBe(key2); // Different options should create different keys

    await cacheService.disconnect();
  });

  it('should handle cache TTL calculation correctly', async () => {
    const { getCacheTTL } = await import('../config');

    // Test different follower count tiers
    expect(getCacheTTL(500)).toBe(3600); // Small account: 1 hour
    expect(getCacheTTL(50000)).toBe(21600); // Medium account: 6 hours
    expect(getCacheTTL(500000)).toBe(86400); // Large account: 24 hours
  });

  it('should store and retrieve analysis results with metadata', async () => {
    const { getCacheService } = await import('../cache');
    const cacheService = getCacheService();

    const mockResult = {
      character: { id: 'richard_hendricks', name: 'Richard', confidence: 85 },
      explanation: 'Test explanation',
      traits: [],
    };

    // Store result
    await cacheService.setAnalysisResult('testuser', mockResult, 50000);

    // Retrieve result
    const retrieved = await cacheService.getAnalysisResult('testuser');
    expect(retrieved).not.toBeNull();
    expect(retrieved!.result).toEqual(mockResult);
    expect(retrieved!.metadata.cached).toBe(true);
    expect(retrieved!.metadata.followerCount).toBe(50000);

    await cacheService.disconnect();
  });
});
