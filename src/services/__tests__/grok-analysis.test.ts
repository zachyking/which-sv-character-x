/**
 * Unit tests for GrokAnalysisService
 */

import { jest } from '@jest/globals';
import OpenAI from 'openai';
import { GrokAnalysisService, GrokAnalysisError } from '../grok-analysis';
import { TwitterValidationError } from '../../types/validation';
import { GrokCharacterAnalysis } from '../../types/grok-schemas';

// Mock OpenAI
jest.mock('openai');
const MockedOpenAI = OpenAI as jest.MockedClass<typeof OpenAI>;

// Mock config
jest.mock('../../lib/config', () => ({
  grokConfig: {
    baseURL: 'https://api.x.ai/v1',
    model: 'grok-4-0709',
    maxTokens: 4000,
    temperature: 0.7,
    timeout: 30000,
  },
  getGrokApiKey: jest.fn(() => 'test-api-key'),
}));

describe('GrokAnalysisService', () => {
  let service: GrokAnalysisService;
  let mockClient: jest.Mocked<OpenAI>;

  const mockValidResponse: GrokCharacterAnalysis = {
    character: {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      confidence: 85,
    },
    explanation:
      'This user shows strong technical expertise combined with anxiety about leadership decisions, similar to Richard Hendricks. Their tweets demonstrate deep programming knowledge but also reveal uncertainty when discussing business strategy.',
    traits: [
      {
        name: 'Technical Expertise',
        score: 90,
        examples: [
          'Just optimized our compression algorithm',
          'Working on distributed systems',
        ],
      },
      {
        name: 'Leadership Anxiety',
        score: 75,
        examples: [
          'Not sure if this is the right call...',
          'Hope the team agrees with this direction',
        ],
      },
      {
        name: 'Idealistic',
        score: 80,
        examples: [
          'We can make the world better with code',
          'Technology should serve humanity',
        ],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'dinesh_chugtai',
        confidence: 65,
        reason: 'Shows technical skills but less leadership anxiety',
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock client
    mockClient = {
      chat: {
        completions: {
          create: jest.fn(),
        },
      },
    } as any;

    MockedOpenAI.mockImplementation(() => mockClient);
  });

  describe('constructor', () => {
    it('should initialize successfully with valid API key', () => {
      service = new GrokAnalysisService();
      expect(service).toBeInstanceOf(GrokAnalysisService);
      expect(MockedOpenAI).toHaveBeenCalledWith({
        apiKey: 'test-api-key',
        baseURL: 'https://api.x.ai/v1',
        timeout: 30000,
      });
    });

    it('should throw GrokAnalysisError if API key is missing', () => {
      const { getGrokApiKey } = require('../../lib/config');
      getGrokApiKey.mockImplementation(() => {
        throw new Error('API key not found');
      });

      expect(() => new GrokAnalysisService()).toThrow(GrokAnalysisError);

      // Reset mock for other tests
      getGrokApiKey.mockImplementation(() => 'test-api-key');
    });
  });

  describe('analyzeUserCharacter', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              content: JSON.stringify(mockValidResponse),
            },
          },
        ],
        usage: {
          total_tokens: 1500,
        },
      } as any);
    });

    it('should successfully analyze a valid username', async () => {
      const result = await service.analyzeUserCharacter('validuser');

      expect(result).toEqual({
        analysis: mockValidResponse,
        processingTimeMs: expect.any(Number),
        tokensUsed: 1500,
        cached: false,
      });

      expect(mockClient.chat.completions.create).toHaveBeenCalledWith({
        model: 'grok-4-0709',
        messages: [
          {
            role: 'system',
            content: expect.stringContaining('expert personality analyst'),
          },
          {
            role: 'user',
            content: expect.stringContaining('@validuser'),
          },
        ],
        response_format: { type: 'json_object' },
        max_tokens: 4000,
        temperature: 0.7,
      });
    });

    it('should handle username with @ symbol', async () => {
      await service.analyzeUserCharacter('@validuser');

      const call = mockClient.chat.completions.create.mock.calls[0];
      expect(call[0].messages[1].content).toContain('@validuser');
    });

    it('should apply custom options', async () => {
      await service.analyzeUserCharacter('validuser', {
        maxTweets: 100,
        includeRetweets: true,
        analysisDepth: 'comprehensive',
      });

      const call = mockClient.chat.completions.create.mock.calls[0];
      const prompt = call[0].messages[1].content;

      expect(prompt).toContain('up to 100 tweets');
      expect(prompt).toContain('including retweets');
      expect(prompt).toContain('deep analysis');
    });

    it('should throw TwitterValidationError for invalid username', async () => {
      await expect(service.analyzeUserCharacter('')).rejects.toThrow(
        TwitterValidationError
      );
      await expect(
        service.analyzeUserCharacter('invalid-username!')
      ).rejects.toThrow(TwitterValidationError);
      await expect(
        service.analyzeUserCharacter('toolongusernamethatexceedslimit')
      ).rejects.toThrow(TwitterValidationError);
    });

    it('should throw GrokAnalysisError for unparseable response', async () => {
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              content: null,
            },
          },
        ],
      } as any);

      await expect(service.analyzeUserCharacter('validuser')).rejects.toThrow(
        GrokAnalysisError
      );
    });

    it('should handle OpenAI API errors correctly', async () => {
      const apiError = Object.assign(new Error('Unauthorized'), {
        status: 401,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(apiError);

      await expect(service.analyzeUserCharacter('validuser')).rejects.toThrow(
        GrokAnalysisError
      );
    });

    it('should retry on retryable errors', async () => {
      const serverError = Object.assign(new Error('Server Error'), {
        status: 500,
        name: 'APIError',
      }) as any;

      mockClient.chat.completions.create
        .mockRejectedValueOnce(serverError)
        .mockRejectedValueOnce(serverError)
        .mockResolvedValueOnce({
          choices: [
            { message: { content: JSON.stringify(mockValidResponse) } },
          ],
          usage: { total_tokens: 1500 },
        } as any);

      const result = await service.analyzeUserCharacter('validuser');

      expect(result.analysis).toEqual(mockValidResponse);
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(3);
    });

    it('should not retry on non-retryable errors', async () => {
      const authError = Object.assign(new Error('Unauthorized'), {
        status: 401,
        name: 'APIError',
      }) as any;

      mockClient.chat.completions.create.mockRejectedValue(authError);

      await expect(
        service.analyzeUserCharacter('validuser')
      ).rejects.toMatchObject({
        code: 'INVALID_API_KEY',
        retryable: false,
      });
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(1);
    });

    it('should fail after max retries', async () => {
      const serverError = Object.assign(new Error('Server Error'), {
        status: 500,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(serverError);

      await expect(service.analyzeUserCharacter('validuser')).rejects.toThrow(
        GrokAnalysisError
      );
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(3);
    });
  });

  describe('testConnection', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
    });

    it('should return true for successful connection', async () => {
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              content: 'OK',
            },
          },
        ],
      } as any);

      const result = await service.testConnection();
      expect(result).toBe(true);
    });

    it('should return false for failed connection', async () => {
      mockClient.chat.completions.create.mockRejectedValue(
        new Error('Connection failed')
      );

      const result = await service.testConnection();
      expect(result).toBe(false);
    });

    it('should return false for unexpected response', async () => {
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              content: 'Unexpected response',
            },
          },
        ],
      } as any);

      const result = await service.testConnection();
      expect(result).toBe(false);
    });
  });

  describe('getUsageStats', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
    });

    it('should return null (not implemented)', async () => {
      const result = await service.getUsageStats();
      expect(result).toBeNull();
    });
  });

  describe('error handling', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
    });

    it('should map 401 errors correctly', async () => {
      const apiError = Object.assign(new Error('Unauthorized'), {
        status: 401,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(apiError);

      await expect(
        service.analyzeUserCharacter('validuser')
      ).rejects.toMatchObject({
        code: 'INVALID_API_KEY',
        retryable: false,
      });
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(1);
    });

    it('should map 404 errors correctly', async () => {
      const apiError = Object.assign(new Error('Not Found'), {
        status: 404,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(apiError);

      await expect(
        service.analyzeUserCharacter('validuser')
      ).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
        retryable: false,
      });
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(1);
    });

    it('should map 429 errors correctly', async () => {
      const apiError = Object.assign(new Error('Rate Limited'), {
        status: 429,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(apiError);

      await expect(
        service.analyzeUserCharacter('validuser')
      ).rejects.toMatchObject({
        code: 'MAX_RETRIES_EXCEEDED',
        retryable: false,
      });
      expect(mockClient.chat.completions.create).toHaveBeenCalledTimes(3);
    });

    it('should map 500 errors correctly', async () => {
      const apiError = Object.assign(new Error('Server Error'), {
        status: 500,
        name: 'APIError',
      }) as any;
      mockClient.chat.completions.create.mockRejectedValue(apiError);

      await expect(
        service.analyzeUserCharacter('validuser')
      ).rejects.toMatchObject({
        code: 'MAX_RETRIES_EXCEEDED',
        retryable: false,
      });
    });
  });

  describe('prompt building', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockValidResponse) } }],
        usage: { total_tokens: 1500 },
      } as any);
    });

    it('should include all required elements in prompt', async () => {
      await service.analyzeUserCharacter('testuser');

      const call = mockClient.chat.completions.create.mock.calls[0];
      const prompt = call[0].messages[1].content;

      expect(prompt).toContain('@testuser');
      expect(prompt).toContain('Silicon Valley');
      expect(prompt).toContain('Richard Hendricks');
      expect(prompt).toContain('Erlich Bachman');
      expect(prompt).toContain('personality traits');
      expect(prompt).toContain('communication style');
    });

    it('should handle different analysis depths', async () => {
      // Test basic depth
      await service.analyzeUserCharacter('testuser', {
        analysisDepth: 'basic',
      });
      let call = mockClient.chat.completions.create.mock.calls[0];
      expect(call[0].messages[1].content).toContain(
        'most obvious personality traits'
      );

      // Test comprehensive depth
      await service.analyzeUserCharacter('testuser', {
        analysisDepth: 'comprehensive',
      });
      call = mockClient.chat.completions.create.mock.calls[1];
      expect(call[0].messages[1].content).toContain('deep analysis');
    });
  });

  describe('validation', () => {
    beforeEach(() => {
      service = new GrokAnalysisService();
      mockClient.chat.completions.create.mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockValidResponse) } }],
        usage: { total_tokens: 1500 },
      } as any);
    });

    it('should validate username format correctly', async () => {
      // Valid usernames
      await expect(
        service.analyzeUserCharacter('valid')
      ).resolves.toBeDefined();
      await expect(
        service.analyzeUserCharacter('user123')
      ).resolves.toBeDefined();
      await expect(
        service.analyzeUserCharacter('user_name')
      ).resolves.toBeDefined();
      await expect(
        service.analyzeUserCharacter('@validuser')
      ).resolves.toBeDefined();

      // Invalid usernames
      await expect(service.analyzeUserCharacter('')).rejects.toThrow(
        TwitterValidationError
      );
      await expect(service.analyzeUserCharacter('user-name')).rejects.toThrow(
        TwitterValidationError
      );
      await expect(service.analyzeUserCharacter('user.name')).rejects.toThrow(
        TwitterValidationError
      );
      await expect(
        service.analyzeUserCharacter('toolongusernamethatexceedslimit')
      ).rejects.toThrow(TwitterValidationError);
    });
  });
});

describe('GrokAnalysisError', () => {
  it('should create error with all properties', () => {
    const originalError = new Error('Original error');
    const error = new GrokAnalysisError(
      'Test message',
      'TEST_CODE',
      true,
      originalError
    );

    expect(error.message).toBe('Test message');
    expect(error.code).toBe('TEST_CODE');
    expect(error.retryable).toBe(true);
    expect(error.originalError).toBe(originalError);
    expect(error.name).toBe('GrokAnalysisError');
  });

  it('should create error with minimal properties', () => {
    const error = new GrokAnalysisError('Test message', 'TEST_CODE');

    expect(error.message).toBe('Test message');
    expect(error.code).toBe('TEST_CODE');
    expect(error.retryable).toBe(false);
    expect(error.originalError).toBeUndefined();
  });
});
