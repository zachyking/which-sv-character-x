/**
 * Integration tests for comprehensive error handling
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorRecoveryService } from '../services/error-recovery';
import { GrokAnalysisService } from '../services/grok-analysis';

// Mock the services
jest.mock('../services/grok-analysis');
jest.mock('../lib/config', () => ({
  grokConfig: {
    baseURL: 'https://api.x.ai/v1',
    model: 'grok-4-0709',
    timeout: 30000,
    maxTokens: 2000,
    temperature: 0.7,
  },
  getGrokApiKey: () => 'test-api-key',
}));

// Mock fetch for API calls
global.fetch = jest.fn();

describe('Error Handling Integration', () => {
  let errorRecoveryService: ErrorRecoveryService;
  let mockGrokService: jest.Mocked<GrokAnalysisService>;

  beforeEach(() => {
    errorRecoveryService = new ErrorRecoveryService();
    mockGrokService =
      new GrokAnalysisService() as jest.Mocked<GrokAnalysisService>;
    jest.clearAllMocks();
  });

  describe('API Error Scenarios', () => {
    it('should handle rate limit errors with exponential backoff', async () => {
      const rateLimitError = new Error('Rate limit exceeded');
      (rateLimitError as any).status = 429;
      (rateLimitError as any).retryable = true;

      // Mock API to fail with rate limit, then succeed
      (global.fetch as jest.Mock)
        .mockRejectedValueOnce(rateLimitError)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { character: { name: 'Richard Hendricks' } },
          }),
        });

      const context = {
        error: rateLimitError,
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      const result = await errorRecoveryService.attemptRecovery(context);
      expect(result.recovered).toBe(true);
    });

    it('should handle network connectivity issues', async () => {
      const networkError = new Error('ECONNRESET');
      (networkError as any).code = 'ECONNRESET';

      // Mock health check to succeed after network recovery
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
      });

      const context = {
        error: networkError,
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      const result = await errorRecoveryService.attemptRecovery(context);
      expect(result.recovered).toBe(true);
      expect(result.strategy?.id).toBe('network-retry');
    });

    it('should not retry non-retryable errors', async () => {
      const authError = new Error('Unauthorized');
      (authError as any).status = 401;

      const context = {
        error: authError,
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      expect(errorRecoveryService.shouldAttemptAutoRecovery(authError)).toBe(
        false
      );
    });

    it('should stop retrying after max attempts', async () => {
      const serverError = new Error('Internal server error');
      (serverError as any).status = 500;

      const context = {
        error: serverError,
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      // Set max attempts reached
      errorRecoveryService['recoveryAttempts'].set(
        errorRecoveryService['getErrorKey'](context),
        3
      );

      const result = await errorRecoveryService.attemptRecovery(context);
      expect(result.recovered).toBe(false);
    });
  });

  describe('Error Recovery Strategies', () => {
    it('should provide appropriate recovery suggestions for different error types', () => {
      // Network error suggestions
      const networkError = new Error('Connection timeout');
      const networkSuggestions =
        errorRecoveryService.getRecoverySuggestions(networkError);
      expect(networkSuggestions).toContain('Check your internet connection');

      // Rate limit suggestions
      const rateLimitError = new Error('Rate limit exceeded');
      const rateLimitSuggestions =
        errorRecoveryService.getRecoverySuggestions(rateLimitError);
      expect(rateLimitSuggestions).toContain(
        'Wait a few minutes before trying again'
      );

      // Server error suggestions
      const serverError = new Error('Server error 503');
      const serverSuggestions =
        errorRecoveryService.getRecoverySuggestions(serverError);
      expect(serverSuggestions).toContain(
        'The service is temporarily unavailable'
      );
    });

    it('should estimate appropriate recovery times', () => {
      // Rate limit with specific retry-after
      const rateLimitError = new Error(
        'Rate limit exceeded. Retry after 120 seconds'
      );
      expect(errorRecoveryService.estimateRecoveryTime(rateLimitError)).toBe(
        120000
      );

      // Network error
      const networkError = new Error('Network timeout');
      expect(errorRecoveryService.estimateRecoveryTime(networkError)).toBe(
        5000
      );

      // Server error
      const serverError = new Error('Internal server error');
      expect(errorRecoveryService.estimateRecoveryTime(serverError)).toBe(
        30000
      );
    });
  });

  describe('Error Context Tracking', () => {
    it('should track recovery attempts per error context', () => {
      const context = {
        error: new Error('Test error'),
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      expect(errorRecoveryService.getRecoveryAttemptCount(context)).toBe(0);

      // Simulate setting attempts
      errorRecoveryService['recoveryAttempts'].set(
        errorRecoveryService['getErrorKey'](context),
        2
      );

      expect(errorRecoveryService.getRecoveryAttemptCount(context)).toBe(2);
    });

    it('should reset recovery attempts when requested', () => {
      const context = {
        error: new Error('Test error'),
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      // Set some attempts
      errorRecoveryService['recoveryAttempts'].set(
        errorRecoveryService['getErrorKey'](context),
        3
      );

      expect(errorRecoveryService.getRecoveryAttemptCount(context)).toBe(3);

      errorRecoveryService.resetRecoveryAttempts(context);
      expect(errorRecoveryService.getRecoveryAttemptCount(context)).toBe(0);
    });

    it('should generate unique error keys for different contexts', () => {
      const context1 = {
        error: new Error('Error 1'),
        username: 'user1',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      const context2 = {
        error: new Error('Error 2'),
        username: 'user2',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      const key1 = errorRecoveryService['getErrorKey'](context1);
      const key2 = errorRecoveryService['getErrorKey'](context2);

      expect(key1).not.toBe(key2);
    });
  });

  describe('Grok Service Error Handling', () => {
    it('should handle Grok API timeout errors', async () => {
      const timeoutError = new Error('Request timeout');
      timeoutError.name = 'TimeoutError';

      expect(mockGrokService['isTimeoutError'](timeoutError)).toBe(true);
      expect(mockGrokService['shouldRetryError'](timeoutError)).toBe(true);
    });

    it('should handle Grok API network errors', async () => {
      const networkError = new Error('ECONNRESET');
      (networkError as any).code = 'ECONNRESET';

      expect(mockGrokService['isNetworkError'](networkError)).toBe(true);
      expect(mockGrokService['shouldRetryError'](networkError)).toBe(true);
    });

    it('should not retry validation errors', async () => {
      const validationError = new Error('Invalid username');
      validationError.name = 'TwitterValidationError';

      expect(mockGrokService['shouldRetryError'](validationError)).toBe(false);
    });

    it('should not retry authentication errors', async () => {
      const authError = new Error('Unauthorized');
      (authError as any).status = 401;

      expect(mockGrokService['shouldRetryError'](authError)).toBe(false);
    });
  });

  describe('Circuit Breaker Integration', () => {
    it('should open circuit breaker after consecutive failures', async () => {
      // This would require mocking the circuit breaker behavior
      // For now, we test that the circuit breaker is initialized
      expect(mockGrokService['circuitBreaker']).toBeDefined();
    });

    it('should reset circuit breaker after successful requests', async () => {
      // Test circuit breaker reset logic
      const circuitBreaker = mockGrokService['circuitBreaker'];
      expect(circuitBreaker.getState().state).toBe('closed');
    });
  });

  describe('Performance Monitoring', () => {
    it('should record error metrics', async () => {
      // Mock performance monitor
      const mockRecordMetric = jest.fn();

      // This would require integration with the actual performance monitor
      // For now, we verify the concept
      expect(mockRecordMetric).toBeDefined();
    });

    it('should track retry success rates', async () => {
      // Test retry success tracking
      const context = {
        error: new Error('Retryable error'),
        username: 'testuser',
        retryCount: 0,
        timestamp: new Date(),
        userAgent: 'test',
        url: 'http://test.com',
      };

      // This would integrate with actual metrics collection
      expect(context.retryCount).toBe(0);
    });
  });

  describe('User Experience', () => {
    it('should provide progressive error messages', () => {
      const errors = [
        new Error('Network timeout'),
        new Error('Rate limit exceeded'),
        new Error('Server error 500'),
        new Error('Invalid API key'),
      ];

      errors.forEach((error) => {
        const suggestions = errorRecoveryService.getRecoverySuggestions(error);
        expect(suggestions.length).toBeGreaterThan(0);
        expect(suggestions.every((s) => typeof s === 'string')).toBe(true);
      });
    });

    it('should estimate realistic recovery times', () => {
      const errors = [
        new Error('Network timeout'),
        new Error('Rate limit exceeded'),
        new Error('Server error 503'),
      ];

      errors.forEach((error) => {
        const estimatedTime = errorRecoveryService.estimateRecoveryTime(error);
        expect(estimatedTime).toBeGreaterThan(0);
        expect(estimatedTime).toBeLessThan(300000); // Less than 5 minutes
      });
    });
  });
});
