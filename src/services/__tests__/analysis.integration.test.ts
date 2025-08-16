/**
 * Integration tests for the complete analysis workflow
 * Tests service interactions with mocked dependencies
 */

import { jest } from '@jest/globals';
import { AnalysisService, AnalysisError } from '../analysis';
import { GrokAnalysisService } from '../grok-analysis';
import { CharacterLookupService } from '../character-lookup';
import { CacheService } from '../../lib/cache';
import { CharacterType } from '../../types/character';

// Mock external dependencies
jest.mock('../../lib/config', () => ({
  grokConfig: {
    baseURL: 'https://api.x.ai/v1',
    model: 'grok-4-0709',
    maxTokens: 4000,
    temperature: 0.7,
    timeout: 30000,
  },
  getGrokApiKey: jest.fn(() => 'test-api-key'),
  cacheConfig: {
    defaultTTL: 3600,
    redisUrl: null,
  },
  isRedisEnabled: jest.fn(() => false),
  getCacheTTL: jest.fn(() => 3600),
}));

jest.mock('openai');
jest.mock('redis');

describe('Analysis Service Integration', () => {
  let analysisService: AnalysisService;
  let mockGrokService: jest.Mocked<GrokAnalysisService>;
  let mockCharacterService: jest.Mocked<CharacterLookupService>;
  let mockCacheService: jest.Mocked<CacheService>;

  const sampleGrokResult = {
    analysis: {
      character: {
        id: CharacterType.RICHARD_HENDRICKS,
        name: 'Richard Hendricks',
        confidence: 85,
      },
      explanation:
        'Strong technical expertise with leadership anxiety patterns.',
      traits: [
        {
          name: 'Technical Expertise',
          score: 90,
          examples: [
            'Optimized compression algorithm',
            'Built distributed system',
          ],
        },
      ],
      alternativeMatches: [],
    },
    processingTimeMs: 1500,
    tokensUsed: 250,
    cached: false,
  };

  const sampleCharacterMatch = {
    character: {
      id: CharacterType.RICHARD_HENDRICKS,
      name: 'Richard Hendricks',
      description: 'Anxious but brilliant programmer',
      personality: {
        traits: [
          {
            name: 'Technical Expertise',
            score: 90,
            description: 'High technical skills',
          },
        ],
        communicationStyle: 'technical' as const,
        humorType: ['self-deprecating' as const],
        technicalLevel: 95,
        confidence: 60,
        quirks: ['Overthinks decisions'],
      },
      appearance: {
        imageUrl: '/images/richard.jpg',
        color: '#4A90E2',
        icon: 'code',
        backgroundColor: '#F0F8FF',
      },
      quotes: ['We need to make the world a better place'],
      matchCriteria: {
        requiredTraits: ['Technical Expertise'],
        preferredTraits: ['Problem Solving'],
        disqualifyingTraits: ['Overconfidence'],
        minConfidenceThreshold: 60,
        weightings: [{ traitName: 'Technical Expertise', weight: 2.0 }],
      },
      popularity: 85,
    },
    confidence: 85,
    matchingTraits: [
      {
        traitName: 'Technical Expertise',
        userScore: 90,
        characterScore: 90,
        similarity: 100,
        weight: 2.0,
        examples: ['Optimized compression algorithm'],
      },
    ],
    explanation: 'Strong match based on technical expertise',
    alternativeMatches: [],
    matchMetadata: {
      totalTraitsCompared: 1,
      strongMatches: 1,
      weakMatches: 0,
      processingTimeMs: 1500,
      algorithm: 'grok-enhanced-v1',
    },
  };

  beforeEach(() => {
    // Create mock services
    mockGrokService = {
      analyzeUserCharacter: jest.fn(),
      testConnection: jest.fn(),
      getUsageStats: jest.fn(),
    } as any;

    mockCharacterService = {
      enrichGrokResponse: jest.fn(),
      validateCharacterId: jest.fn(),
      getAvailableCharacterIds: jest.fn(),
      suggestCharactersByTraits: jest.fn(),
      getCharacterAssets: jest.fn(),
      getRandomQuote: jest.fn(),
    } as any;

    mockCacheService = {
      getAnalysisResult: jest.fn(),
      setAnalysisResult: jest.fn(),
      invalidateUserCache: jest.fn(),
      getCacheHitRate: jest.fn(),
      getStats: jest.fn(),
      set: jest.fn(),
      get: jest.fn(),
      del: jest.fn(),
      disconnect: jest.fn(),
    } as any;

    // Setup default mock returns
    mockGrokService.analyzeUserCharacter.mockResolvedValue(sampleGrokResult);
    mockGrokService.testConnection.mockResolvedValue(true);
    mockCharacterService.enrichGrokResponse.mockReturnValue(
      sampleCharacterMatch
    );
    mockCacheService.getAnalysisResult.mockResolvedValue(null);
    mockCacheService.setAnalysisResult.mockResolvedValue(undefined);
    mockCacheService.getCacheHitRate.mockResolvedValue(0.75);
    mockCacheService.getStats.mockResolvedValue({ type: 'memory', size: 10 });
    mockCacheService.set.mockResolvedValue(undefined);
    mockCacheService.get.mockResolvedValue('ok');
    mockCacheService.del.mockResolvedValue(undefined);
    mockCacheService.disconnect.mockResolvedValue(undefined);

    analysisService = new AnalysisService(
      mockGrokService,
      mockCharacterService,
      mockCacheService
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should complete full analysis workflow successfully', async () => {
    const result = await analysisService.analyzeUser('testuser');

    expect(result).toMatchObject({
      match: sampleCharacterMatch,
      cached: false,
      processingTimeMs: expect.any(Number),
      metadata: {
        grokTokensUsed: 250,
        cacheHitRate: 0.75,
      },
    });

    expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledWith(
      'testuser',
      {}
    );
    expect(mockCharacterService.enrichGrokResponse).toHaveBeenCalled();
    expect(mockCacheService.setAnalysisResult).toHaveBeenCalled();
  });

  it('should use cache on second request', async () => {
    // Setup cache to return result on second call
    mockCacheService.getAnalysisResult
      .mockResolvedValueOnce(null) // First call - no cache
      .mockResolvedValueOnce({
        // Second call - cache hit
        result: sampleCharacterMatch,
        metadata: { timestamp: Date.now(), cached: true },
      });

    // First request
    const result1 = await analysisService.analyzeUser('testuser');
    expect(result1.cached).toBe(false);

    // Second request should use cache
    const result2 = await analysisService.analyzeUser('testuser');
    expect(result2.cached).toBe(true);
    expect(result2.match.character.id).toBe(result1.match.character.id);
  });

  it('should handle analysis errors gracefully', async () => {
    mockGrokService.analyzeUserCharacter.mockRejectedValue(
      new Error('API Error')
    );

    await expect(analysisService.analyzeUser('testuser')).rejects.toThrow(
      AnalysisError
    );
  });

  it('should perform health check successfully', async () => {
    const health = await analysisService.healthCheck();

    expect(health).toMatchObject({
      grok: true,
      cache: true,
      overall: true,
      details: {
        grok: { status: 'ok', connected: true },
        cache: { status: 'ok', stats: { type: 'memory', size: 10 } },
      },
    });
  });

  it('should return service statistics', async () => {
    const stats = await analysisService.getStats();

    expect(stats).toMatchObject({
      cache: { type: 'memory', size: 10 },
      uptime: expect.any(Number),
      version: '1.0.0',
    });
  });

  it('should handle cache invalidation', async () => {
    await analysisService.invalidateUserCache('testuser');
    expect(mockCacheService.invalidateUserCache).toHaveBeenCalledWith(
      'testuser'
    );
  });

  it('should cleanup resources properly', async () => {
    await analysisService.cleanup();
    expect(mockCacheService.disconnect).toHaveBeenCalled();
  });
});
