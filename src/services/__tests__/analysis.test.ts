/**
 * Integration tests for Analysis Service
 * Tests the complete analysis workflow including caching and error handling
 */

import { jest } from '@jest/globals';
import { AnalysisService, AnalysisError } from '../analysis';
import { GrokAnalysisService, GrokAnalysisError } from '../grok-analysis';
import { CharacterLookupService } from '../character-lookup';
import { CacheService } from '../../lib/cache';
import { CharacterType } from '../../types/character';
import { TwitterValidationError } from '../../types/validation';

// Mock config to avoid environment validation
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

// Mock OpenAI
jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  })),
}));

// Mock implementations
class MockGrokAnalysisService {
  analyzeUserCharacter = jest.fn();
  testConnection = jest.fn();
}

class MockCharacterLookupService {
  enrichGrokResponse = jest.fn();
}

class MockCacheService {
  getAnalysisResult = jest.fn();
  setAnalysisResult = jest.fn();
  invalidateUserCache = jest.fn();
  getCacheHitRate = jest.fn();
  getStats = jest.fn();
  set = jest.fn();
  get = jest.fn();
  del = jest.fn();
  disconnect = jest.fn();
}

describe('AnalysisService', () => {
  let analysisService: AnalysisService;
  let mockGrokService: MockGrokAnalysisService;
  let mockCharacterService: MockCharacterLookupService;
  let mockCacheService: MockCacheService;

  // Sample test data
  const sampleGrokResponse = {
    analysis: {
      character: {
        id: CharacterType.RICHARD_HENDRICKS,
        name: 'Richard Hendricks',
        confidence: 85,
      },
      explanation:
        'This user shows strong technical expertise combined with anxiety about leadership decisions, similar to Richard Hendricks.',
      traits: [
        {
          name: 'Technical Expertise',
          score: 90,
          examples: [
            'Just deployed a new compression algorithm',
            'Working on distributed systems',
          ],
        },
        {
          name: 'Leadership Anxiety',
          score: 75,
          examples: [
            'Not sure if this decision is right',
            'Hope the team agrees with this approach',
          ],
        },
      ],
      alternativeMatches: [
        {
          characterId: CharacterType.DINESH_CHUGTAI,
          confidence: 65,
          reason:
            'Also shows technical skills but with more competitive behavior',
        },
      ],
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
          {
            name: 'Leadership Anxiety',
            score: 75,
            description: 'Struggles with leadership',
          },
        ],
        communicationStyle: 'technical',
        humorType: ['self-deprecating'],
        technicalLevel: 95,
        confidence: 60,
        quirks: ['Overthinks decisions', 'Perfectionist tendencies'],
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
        preferredTraits: ['Problem Solving', 'Innovation'],
        disqualifyingTraits: ['Overconfidence'],
        minConfidenceThreshold: 60,
        weightings: [
          { traitName: 'Technical Expertise', weight: 2.0 },
          { traitName: 'Leadership Anxiety', weight: 1.5 },
        ],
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
        examples: ['Just deployed a new compression algorithm'],
      },
    ],
    explanation:
      'Strong match based on technical expertise and leadership concerns',
    alternativeMatches: [],
    matchMetadata: {
      totalTraitsCompared: 2,
      strongMatches: 1,
      weakMatches: 0,
      processingTimeMs: 1500,
      algorithm: 'grok-enhanced-v1',
    },
  };

  beforeEach(() => {
    mockGrokService = new MockGrokAnalysisService();
    mockCharacterService = new MockCharacterLookupService();
    mockCacheService = new MockCacheService();

    analysisService = new AnalysisService(
      mockGrokService as any,
      mockCharacterService as any,
      mockCacheService as any
    );

    // Setup default mock returns
    mockCacheService.getCacheHitRate.mockResolvedValue(0.75);
    mockCacheService.getStats.mockResolvedValue({ type: 'memory', size: 10 });
    mockCharacterService.enrichGrokResponse.mockReturnValue(
      sampleCharacterMatch
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeUser', () => {
    it('should successfully analyze a user with fresh analysis', async () => {
      // Setup mocks
      mockCacheService.getAnalysisResult.mockResolvedValue(null); // No cache hit
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const result = await analysisService.analyzeUser('testuser');

      expect(result).toEqual({
        match: sampleCharacterMatch,
        cached: false,
        processingTimeMs: expect.any(Number),
        metadata: {
          grokTokensUsed: 250,
          cacheHitRate: 0.75,
          retryCount: undefined,
        },
      });

      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledWith(
        'testuser',
        {}
      );
      expect(mockCharacterService.enrichGrokResponse).toHaveBeenCalled();
      expect(mockCacheService.setAnalysisResult).toHaveBeenCalled();
    });

    it('should return cached result when available', async () => {
      const cachedResult = {
        result: sampleCharacterMatch,
        metadata: {
          timestamp: Date.now(),
          cached: true,
        },
      };

      mockCacheService.getAnalysisResult.mockResolvedValue(cachedResult);

      const result = await analysisService.analyzeUser('testuser');

      expect(result).toEqual({
        match: sampleCharacterMatch,
        cached: true,
        processingTimeMs: expect.any(Number),
        metadata: {
          cacheHitRate: 0.75,
        },
      });

      expect(mockGrokService.analyzeUserCharacter).not.toHaveBeenCalled();
      expect(mockCacheService.getAnalysisResult).toHaveBeenCalledWith(
        'testuser',
        {}
      );
    });

    it('should force refresh when forceRefresh option is true', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue({
        result: sampleCharacterMatch,
        metadata: { timestamp: Date.now(), cached: true },
      });
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const result = await analysisService.analyzeUser('testuser', {
        forceRefresh: true,
      });

      expect(result.cached).toBe(false);
      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalled();
      expect(mockCacheService.getAnalysisResult).not.toHaveBeenCalled();
    });

    it('should handle username validation errors', async () => {
      await expect(analysisService.analyzeUser('')).rejects.toThrow(
        AnalysisError
      );
      await expect(analysisService.analyzeUser(null as any)).rejects.toThrow(
        AnalysisError
      );
    });

    it('should clean username by removing @ symbol', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      await analysisService.analyzeUser('@testuser');

      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledWith(
        'testuser',
        {}
      );
    });

    it('should retry on retryable Grok errors', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);

      const retryableError = new GrokAnalysisError(
        'Rate limit exceeded',
        'RATE_LIMIT_EXCEEDED',
        true
      );

      mockGrokService.analyzeUserCharacter
        .mockRejectedValueOnce(retryableError)
        .mockRejectedValueOnce(retryableError)
        .mockResolvedValueOnce(sampleGrokResponse);

      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const result = await analysisService.analyzeUser('testuser');

      expect(result.cached).toBe(false);
      expect(result.metadata.retryCount).toBe(2);
      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledTimes(3);
    });

    it('should not retry on non-retryable errors', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);

      const nonRetryableError = new GrokAnalysisError(
        'Invalid API key',
        'INVALID_API_KEY',
        false
      );

      mockGrokService.analyzeUserCharacter.mockRejectedValue(nonRetryableError);

      await expect(analysisService.analyzeUser('testuser')).rejects.toThrow(
        AnalysisError
      );
      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledTimes(1);
    });

    it('should handle Twitter validation errors', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);

      const twitterError = new TwitterValidationError(
        'Invalid username format',
        'username',
        'invalid@user'
      );

      mockGrokService.analyzeUserCharacter.mockRejectedValue(twitterError);

      await expect(analysisService.analyzeUser('invalid@user')).rejects.toThrow(
        AnalysisError
      );
      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledTimes(1);
    });

    it('should fail after max retries', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);

      const retryableError = new GrokAnalysisError(
        'Server error',
        'SERVER_ERROR',
        true
      );

      mockGrokService.analyzeUserCharacter.mockRejectedValue(retryableError);

      await expect(analysisService.analyzeUser('testuser')).rejects.toThrow(
        AnalysisError
      );
      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledTimes(3); // Max retries
    });

    it('should handle cache errors gracefully', async () => {
      mockCacheService.getAnalysisResult.mockRejectedValue(
        new Error('Cache error')
      );
      mockCacheService.setAnalysisResult.mockRejectedValue(
        new Error('Cache error')
      );
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );

      const result = await analysisService.analyzeUser('testuser');

      expect(result.cached).toBe(false);
      expect(result.match).toEqual(sampleCharacterMatch);
    });

    it('should pass analysis options to Grok service', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const options = {
        maxTweets: 100,
        includeRetweets: true,
        analysisDepth: 'comprehensive' as const,
      };

      await analysisService.analyzeUser('testuser', options);

      expect(mockGrokService.analyzeUserCharacter).toHaveBeenCalledWith(
        'testuser',
        options
      );
      expect(mockCacheService.getAnalysisResult).toHaveBeenCalledWith(
        'testuser',
        {
          maxTweets: 100,
          includeRetweets: true,
        }
      );
    });
  });

  describe('getCachedResult', () => {
    it('should retrieve cached result successfully', async () => {
      const cachedResult = {
        result: sampleCharacterMatch,
        metadata: { timestamp: Date.now(), cached: true },
      };

      mockCacheService.getAnalysisResult.mockResolvedValue(cachedResult);

      const result = await analysisService.getCachedResult('testuser');

      expect(result).toEqual(cachedResult);
      expect(mockCacheService.getAnalysisResult).toHaveBeenCalledWith(
        'testuser',
        {}
      );
    });

    it('should return null when no cache hit', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);

      const result = await analysisService.getCachedResult('testuser');

      expect(result).toBeNull();
    });

    it('should handle cache errors gracefully', async () => {
      mockCacheService.getAnalysisResult.mockRejectedValue(
        new Error('Cache error')
      );

      const result = await analysisService.getCachedResult('testuser');

      expect(result).toBeNull();
    });
  });

  describe('setCachedResult', () => {
    it('should cache result successfully', async () => {
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      await analysisService.setCachedResult('testuser', sampleCharacterMatch);

      expect(mockCacheService.setAnalysisResult).toHaveBeenCalledWith(
        'testuser',
        sampleCharacterMatch,
        undefined,
        {}
      );
    });

    it('should handle cache errors gracefully', async () => {
      mockCacheService.setAnalysisResult.mockRejectedValue(
        new Error('Cache error')
      );

      // Should not throw
      await expect(
        analysisService.setCachedResult('testuser', sampleCharacterMatch)
      ).resolves.toBeUndefined();
    });
  });

  describe('invalidateUserCache', () => {
    it('should invalidate user cache successfully', async () => {
      mockCacheService.invalidateUserCache.mockResolvedValue(undefined);

      await analysisService.invalidateUserCache('@testuser');

      expect(mockCacheService.invalidateUserCache).toHaveBeenCalledWith(
        'testuser'
      );
    });

    it('should handle cache errors gracefully', async () => {
      mockCacheService.invalidateUserCache.mockRejectedValue(
        new Error('Cache error')
      );

      // Should not throw
      await expect(
        analysisService.invalidateUserCache('testuser')
      ).resolves.toBeUndefined();
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status when all services are working', async () => {
      mockGrokService.testConnection.mockResolvedValue(true);
      mockCacheService.set.mockResolvedValue(undefined);
      mockCacheService.get.mockResolvedValue('ok');
      mockCacheService.del.mockResolvedValue(undefined);
      mockCacheService.getStats.mockResolvedValue({ type: 'memory', size: 10 });

      const health = await analysisService.healthCheck();

      expect(health).toEqual({
        grok: true,
        cache: true,
        overall: true,
        details: {
          grok: { status: 'ok', connected: true },
          cache: { status: 'ok', stats: { type: 'memory', size: 10 } },
        },
      });
    });

    it('should return unhealthy status when Grok service fails', async () => {
      mockGrokService.testConnection.mockRejectedValue(
        new Error('Connection failed')
      );
      mockCacheService.set.mockResolvedValue(undefined);
      mockCacheService.get.mockResolvedValue('ok');
      mockCacheService.del.mockResolvedValue(undefined);
      mockCacheService.getStats.mockResolvedValue({ type: 'memory', size: 10 });

      const health = await analysisService.healthCheck();

      expect(health.grok).toBe(false);
      expect(health.overall).toBe(false);
      expect(health.details.grok).toEqual({
        status: 'error',
        error: 'Connection failed',
      });
    });

    it('should return unhealthy status when cache service fails', async () => {
      mockGrokService.testConnection.mockResolvedValue(true);
      mockCacheService.set.mockRejectedValue(new Error('Cache error'));

      const health = await analysisService.healthCheck();

      expect(health.cache).toBe(false);
      expect(health.overall).toBe(false);
      expect(health.details.cache).toEqual({
        status: 'error',
        error: 'Cache error',
      });
    });
  });

  describe('getStats', () => {
    it('should return service statistics', async () => {
      const cacheStats = { type: 'memory', size: 10 };
      mockCacheService.getStats.mockResolvedValue(cacheStats);

      const stats = await analysisService.getStats();

      expect(stats).toEqual({
        cache: cacheStats,
        uptime: expect.any(Number),
        version: '1.0.0',
      });
    });
  });

  describe('analyzeMultipleUsers', () => {
    it('should analyze multiple users successfully', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);
      mockGrokService.analyzeUserCharacter.mockResolvedValue(
        sampleGrokResponse
      );
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const usernames = ['user1', 'user2'];
      const results = await analysisService.analyzeMultipleUsers(usernames);

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        username: 'user1',
        result: expect.objectContaining({
          match: sampleCharacterMatch,
          cached: false,
        }),
      });
      expect(results[1]).toEqual({
        username: 'user2',
        result: expect.objectContaining({
          match: sampleCharacterMatch,
          cached: false,
        }),
      });
    });

    it('should handle mixed success and failure in batch analysis', async () => {
      mockCacheService.getAnalysisResult.mockResolvedValue(null);
      mockGrokService.analyzeUserCharacter
        .mockResolvedValueOnce(sampleGrokResponse)
        .mockRejectedValueOnce(new Error('Analysis failed'));
      mockCacheService.setAnalysisResult.mockResolvedValue(undefined);

      const usernames = ['user1', 'user2'];
      const results = await analysisService.analyzeMultipleUsers(usernames);

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        username: 'user1',
        result: expect.objectContaining({
          match: sampleCharacterMatch,
          cached: false,
        }),
      });
      expect(results[1]).toEqual({
        username: 'user2',
        error: expect.any(AnalysisError),
      });
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources successfully', async () => {
      mockCacheService.disconnect.mockResolvedValue(undefined);

      await analysisService.cleanup();

      expect(mockCacheService.disconnect).toHaveBeenCalled();
    });

    it('should handle cleanup errors gracefully', async () => {
      mockCacheService.disconnect.mockRejectedValue(new Error('Cleanup error'));

      // Should not throw
      await expect(analysisService.cleanup()).resolves.toBeUndefined();
    });
  });
});
