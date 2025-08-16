import { ErrorRecoveryService, ErrorContext } from '../error-recovery';

// Mock fetch for network tests
global.fetch = jest.fn();

describe('ErrorRecoveryService', () => {
  let service: ErrorRecoveryService;
  let mockContext: ErrorContext;

  beforeEach(() => {
    service = new ErrorRecoveryService();
    mockContext = {
      error: new Error('Test error'),
      username: 'testuser',
      retryCount: 0,
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com',
    };

    jest.clearAllMocks();
  });

  describe('Error Classification', () => {
    it('should identify network errors correctly', () => {
      const networkError = new Error('Network connection failed');
      expect(service.shouldAttemptAutoRecovery(networkError)).toBe(true);

      const suggestions = service.getRecoverySuggestions(networkError);
      expect(suggestions).toContain('Check your internet connection');
    });

    it('should identify rate limit errors correctly', () => {
      const rateLimitError = new Error('Rate limit exceeded');
      expect(service.shouldAttemptAutoRecovery(rateLimitError)).toBe(true);

      const suggestions = service.getRecoverySuggestions(rateLimitError);
      expect(suggestions).toContain('Wait a few minutes before trying again');
    });

    it('should identify auth errors correctly', () => {
      const authError = new Error('Unauthorized access');
      expect(service.shouldAttemptAutoRecovery(authError)).toBe(false);

      const suggestions = service.getRecoverySuggestions(authError);
      expect(suggestions).toContain('This is a temporary service issue');
    });

    it('should identify server errors correctly', () => {
      const serverError = new Error('Internal server error 500');
      expect(service.shouldAttemptAutoRecovery(serverError)).toBe(true);

      const suggestions = service.getRecoverySuggestions(serverError);
      expect(suggestions).toContain('The service is temporarily unavailable');
    });

    it('should not auto-recover from validation errors', () => {
      const validationError = new Error('Invalid username format');
      validationError.name = 'TwitterValidationError';

      expect(service.shouldAttemptAutoRecovery(validationError)).toBe(false);
    });
  });

  describe('Recovery Time Estimation', () => {
    it('should estimate recovery time for rate limit errors', () => {
      const rateLimitError = new Error(
        'Rate limit exceeded. Retry after 60 seconds'
      );
      const estimatedTime = service.estimateRecoveryTime(rateLimitError);
      expect(estimatedTime).toBe(60000); // 60 seconds
    });

    it('should estimate recovery time for network errors', () => {
      const networkError = new Error('Network timeout');
      const estimatedTime = service.estimateRecoveryTime(networkError);
      expect(estimatedTime).toBe(5000); // 5 seconds
    });

    it('should estimate recovery time for server errors', () => {
      const serverError = new Error('Server error 503');
      const estimatedTime = service.estimateRecoveryTime(serverError);
      expect(estimatedTime).toBe(30000); // 30 seconds
    });

    it('should provide default recovery time for unknown errors', () => {
      const unknownError = new Error('Unknown error');
      const estimatedTime = service.estimateRecoveryTime(unknownError);
      expect(estimatedTime).toBe(10000); // 10 seconds
    });
  });

  describe('Recovery Attempts', () => {
    it('should track recovery attempts correctly', () => {
      expect(service.getRecoveryAttemptCount(mockContext)).toBe(0);

      // Simulate recovery attempt
      service['recoveryAttempts'].set(service['getErrorKey'](mockContext), 2);

      expect(service.getRecoveryAttemptCount(mockContext)).toBe(2);
    });

    it('should reset recovery attempts', () => {
      // Set some attempts
      service['recoveryAttempts'].set(service['getErrorKey'](mockContext), 3);

      expect(service.getRecoveryAttemptCount(mockContext)).toBe(3);

      service.resetRecoveryAttempts(mockContext);
      expect(service.getRecoveryAttemptCount(mockContext)).toBe(0);
    });

    it('should not attempt recovery after max attempts', async () => {
      // Set max attempts
      service['recoveryAttempts'].set(service['getErrorKey'](mockContext), 3);

      const result = await service.attemptRecovery(mockContext);
      expect(result.recovered).toBe(false);
    });
  });

  describe('Recovery Strategies', () => {
    it('should attempt network recovery for network errors', async () => {
      const networkError = new Error('ECONNRESET');
      const networkContext = { ...mockContext, error: networkError };

      // Mock successful health check
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
      });

      const result = await service.attemptRecovery(networkContext);
      expect(result.recovered).toBe(true);
      expect(result.strategy?.id).toBe('network-retry');
    });

    it('should handle rate limit recovery', async () => {
      const rateLimitError = new Error('Rate limit exceeded');
      const rateLimitContext = { ...mockContext, error: rateLimitError };

      // Mock the recovery (we can't actually wait in tests)
      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      const result = await service.attemptRecovery(rateLimitContext);
      expect(result.recovered).toBe(true);
      expect(result.strategy?.id).toBe('rate-limit-backoff');
    });

    it('should try multiple strategies if first fails', async () => {
      // Use a non-network error that will fail the first strategy but succeed with cache fallback
      const customError = new Error(
        'Custom error that should fail first strategy'
      );
      const customContext = { ...mockContext, error: customError };

      const result = await service.attemptRecovery(customContext);
      // Should recover using fallback strategies (cache fallback always succeeds)
      expect(result.recovered).toBe(true);
      expect(result.strategy?.id).toBe('cache-fallback');
    });
  });

  describe('Recovery Suggestions', () => {
    it('should provide network-specific suggestions', () => {
      const networkError = new Error('Connection timeout');
      const suggestions = service.getRecoverySuggestions(networkError);

      expect(suggestions).toContain('Check your internet connection');
      expect(suggestions).toContain('Try refreshing the page');
      expect(suggestions).toContain('Disable any VPN or proxy temporarily');
    });

    it('should provide rate limit suggestions', () => {
      const rateLimitError = new Error('Too many requests');
      const suggestions = service.getRecoverySuggestions(rateLimitError);

      expect(suggestions).toContain('Wait a few minutes before trying again');
      expect(suggestions).toContain(
        'Popular accounts may have longer wait times'
      );
    });

    it('should provide auth error suggestions', () => {
      const authError = new Error('Unauthorized');
      const suggestions = service.getRecoverySuggestions(authError);

      expect(suggestions).toContain('This is a temporary service issue');
      expect(suggestions).toContain('Contact support if the issue persists');
    });

    it('should provide server error suggestions', () => {
      const serverError = new Error('Internal server error');
      const suggestions = service.getRecoverySuggestions(serverError);

      expect(suggestions).toContain('The service is temporarily unavailable');
      expect(suggestions).toContain('Check our status page for updates');
    });

    it('should provide default suggestions for unknown errors', () => {
      const unknownError = new Error('Something weird happened');
      const suggestions = service.getRecoverySuggestions(unknownError);

      expect(suggestions).toContain('Try refreshing the page');
      expect(suggestions).toContain('Clear your browser cache');
    });
  });

  describe('Error Key Generation', () => {
    it('should generate consistent error keys', () => {
      const key1 = service['getErrorKey'](mockContext);
      const key2 = service['getErrorKey'](mockContext);

      expect(key1).toBe(key2);
    });

    it('should generate different keys for different errors', () => {
      const context1 = { ...mockContext, error: new Error('Error 1') };
      const context2 = { ...mockContext, error: new Error('Error 2') };

      const key1 = service['getErrorKey'](context1);
      const key2 = service['getErrorKey'](context2);

      expect(key1).not.toBe(key2);
    });

    it('should generate different keys for different users', () => {
      const context1 = { ...mockContext, username: 'user1' };
      const context2 = { ...mockContext, username: 'user2' };

      const key1 = service['getErrorKey'](context1);
      const key2 = service['getErrorKey'](context2);

      expect(key1).not.toBe(key2);
    });
  });
});
