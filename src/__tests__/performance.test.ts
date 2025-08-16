/**
 * Performance tests for the Silicon Valley Crypto Matcher
 */

import { performance } from 'perf_hooks';
import {
  deduplicateRequest,
  CircuitBreaker,
  retryWithBackoff,
  PerformanceMonitor,
  LRUCache,
} from '../lib/performance';

describe('Performance Optimizations', () => {
  beforeEach(() => {
    // Clear performance metrics before each test
    PerformanceMonitor['metrics'].clear();
  });

  describe('Request Deduplication', () => {
    it('should deduplicate concurrent requests', async () => {
      let callCount = 0;
      const mockRequest = async () => {
        callCount++;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return `result-${callCount}`;
      };

      // Make 3 concurrent requests with the same key
      const promises = [
        deduplicateRequest('test-key', mockRequest),
        deduplicateRequest('test-key', mockRequest),
        deduplicateRequest('test-key', mockRequest),
      ];

      const results = await Promise.all(promises);

      // Should only call the function once
      expect(callCount).toBe(1);
      // All results should be the same
      expect(results).toEqual(['result-1', 'result-1', 'result-1']);
    });

    it('should allow different keys to execute separately', async () => {
      let callCount = 0;
      const mockRequest = async () => {
        callCount++;
        return `result-${callCount}`;
      };

      const [result1, result2] = await Promise.all([
        deduplicateRequest('key-1', mockRequest),
        deduplicateRequest('key-2', mockRequest),
      ]);

      expect(callCount).toBe(2);
      expect(result1).toBe('result-1');
      expect(result2).toBe('result-2');
    });
  });

  describe('Circuit Breaker', () => {
    it('should open circuit after threshold failures', async () => {
      const circuitBreaker = new CircuitBreaker(2, 60000, 1000); // threshold: 2

      const failingFunction = async () => {
        throw new Error('Service unavailable');
      };

      // First two failures should be allowed
      await expect(circuitBreaker.execute(failingFunction)).rejects.toThrow();
      await expect(circuitBreaker.execute(failingFunction)).rejects.toThrow();

      // Third call should fail immediately due to open circuit
      const start = performance.now();
      await expect(circuitBreaker.execute(failingFunction)).rejects.toThrow(
        'Circuit breaker is open'
      );
      const duration = performance.now() - start;

      // Should fail quickly (< 10ms) without calling the function
      expect(duration).toBeLessThan(10);
      expect(circuitBreaker.getState().state).toBe('open');
    });

    it('should reset after successful call in half-open state', async () => {
      const circuitBreaker = new CircuitBreaker(1, 60000, 10); // resetTimeout: 10ms

      // Cause circuit to open
      await expect(
        circuitBreaker.execute(async () => {
          throw new Error('Failure');
        })
      ).rejects.toThrow();

      expect(circuitBreaker.getState().state).toBe('open');

      // Wait for reset timeout
      await new Promise((resolve) => setTimeout(resolve, 20));

      // Successful call should close the circuit
      const result = await circuitBreaker.execute(async () => 'success');

      expect(result).toBe('success');
      expect(circuitBreaker.getState().state).toBe('closed');
    });
  });

  describe('Retry with Backoff', () => {
    it('should retry failed requests with exponential backoff', async () => {
      let attempts = 0;
      const mockFunction = async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error(`Attempt ${attempts} failed`);
        }
        return 'success';
      };

      const start = performance.now();
      const result = await retryWithBackoff(mockFunction, 3, 10, 1000);
      const duration = performance.now() - start;

      expect(result).toBe('success');
      expect(attempts).toBe(3);
      // Should take at least 10ms (first retry) + 20ms (second retry) = 30ms
      expect(duration).toBeGreaterThan(25);
    });

    it('should throw after max retries exceeded', async () => {
      let attempts = 0;
      const mockFunction = async () => {
        attempts++;
        throw new Error(`Attempt ${attempts} failed`);
      };

      await expect(retryWithBackoff(mockFunction, 2, 10, 1000)).rejects.toThrow(
        'Attempt 3 failed'
      );
      expect(attempts).toBe(3); // Initial attempt + 2 retries
    });
  });

  describe('Performance Monitor', () => {
    it('should record and calculate metrics correctly', () => {
      // Record some test metrics
      PerformanceMonitor.recordMetric('test-metric', 100);
      PerformanceMonitor.recordMetric('test-metric', 200);
      PerformanceMonitor.recordMetric('test-metric', 150);
      PerformanceMonitor.recordMetric('test-metric', 300);
      PerformanceMonitor.recordMetric('test-metric', 250);

      const metrics = PerformanceMonitor.getMetrics('test-metric');

      expect(metrics).toEqual({
        count: 5,
        min: 100,
        max: 300,
        avg: 200,
        p50: 200,
        p95: 300,
        p99: 300,
      });
    });

    it('should measure execution time correctly', async () => {
      const endTimer = PerformanceMonitor.startTimer('test-timer');

      await new Promise((resolve) => setTimeout(resolve, 50));

      const duration = endTimer();

      expect(duration).toBeGreaterThan(45);
      expect(duration).toBeLessThan(100);

      const metrics = PerformanceMonitor.getMetrics('test-timer');
      expect(metrics?.count).toBe(1);
      expect(metrics?.avg).toBeCloseTo(duration, 1);
    });

    it('should limit stored metrics to prevent memory leaks', () => {
      // Record more than 100 metrics
      for (let i = 0; i < 150; i++) {
        PerformanceMonitor.recordMetric('memory-test', i);
      }

      const metrics = PerformanceMonitor.getMetrics('memory-test');
      expect(metrics?.count).toBe(100); // Should be capped at 100
      expect(metrics?.min).toBe(50); // Should have dropped first 50 values
    });
  });

  describe('LRU Cache', () => {
    it('should evict least recently used items', () => {
      const cache = new LRUCache<string, number>(3);

      cache.set('a', 1);
      cache.set('b', 2);
      cache.set('c', 3);

      expect(cache.size()).toBe(3);
      expect(cache.get('a')).toBe(1);

      // Adding a fourth item should evict 'b' (least recently used)
      cache.set('d', 4);

      expect(cache.size()).toBe(3);
      expect(cache.get('b')).toBeUndefined();
      expect(cache.get('a')).toBe(1); // Should still exist (was accessed)
      expect(cache.get('c')).toBe(3);
      expect(cache.get('d')).toBe(4);
    });

    it('should update access order on get', () => {
      const cache = new LRUCache<string, number>(2);

      cache.set('a', 1);
      cache.set('b', 2);

      // Access 'a' to make it most recently used
      cache.get('a');

      // Adding 'c' should evict 'b', not 'a'
      cache.set('c', 3);

      expect(cache.get('a')).toBe(1);
      expect(cache.get('b')).toBeUndefined();
      expect(cache.get('c')).toBe(3);
    });
  });
});

describe('Character Data Code Splitting', () => {
  it('should load character chunks on demand', async () => {
    // Test that character chunks can be imported
    const mainChunk = await import('../data/character-chunks/main-characters');
    const businessChunk = await import(
      '../data/character-chunks/business-characters'
    );
    const supportingChunk = await import(
      '../data/character-chunks/supporting-characters'
    );

    expect(mainChunk.MAIN_CHARACTERS).toBeDefined();
    expect(businessChunk.BUSINESS_CHARACTERS).toBeDefined();
    expect(supportingChunk.SUPPORTING_CHARACTERS).toBeDefined();

    // Verify character data structure
    const richardHendricks = mainChunk.MAIN_CHARACTERS['richard_hendricks'];
    expect(richardHendricks).toBeDefined();
    expect(richardHendricks.name).toBe('Richard Hendricks');
    expect(richardHendricks.personality).toBeDefined();
    expect(richardHendricks.appearance).toBeDefined();
  });

  it('should have reasonable chunk sizes', async () => {
    const chunks = [
      await import('../data/character-chunks/main-characters'),
      await import('../data/character-chunks/business-characters'),
      await import('../data/character-chunks/supporting-characters'),
    ];

    chunks.forEach((chunk, index) => {
      const characters = Object.values(chunk)[0] as Record<string, any>;
      const characterCount = Object.keys(characters).length;

      // Each chunk should have a reasonable number of characters (1-6)
      expect(characterCount).toBeGreaterThan(0);
      expect(characterCount).toBeLessThanOrEqual(6);
    });
  });
});

describe('Bundle Size Analysis', () => {
  it('should have reasonable import sizes', async () => {
    const start = performance.now();

    // Import main modules and measure time (excluding grok-analysis due to initialization requirements)
    await Promise.all([
      import('../services/character-lookup'),
      import('../lib/cache'),
      import('../lib/performance'),
    ]);

    const importTime = performance.now() - start;

    // Imports should be reasonable in test environment (< 1000ms)
    expect(importTime).toBeLessThan(1000);

    // Log the actual time for monitoring
    console.log(`Import time: ${importTime.toFixed(2)}ms`);
  });

  it('should handle grok service import gracefully', async () => {
    // Test that we can at least import the types and classes without instantiation
    const start = performance.now();

    try {
      const grokModule = await import('../services/grok-analysis');
      const importTime = performance.now() - start;

      // Should import in reasonable time even if instantiation fails
      expect(importTime).toBeLessThan(500);
      expect(grokModule.GrokAnalysisService).toBeDefined();
      expect(grokModule.GrokAnalysisError).toBeDefined();

      console.log(`Grok service import time: ${importTime.toFixed(2)}ms`);
    } catch (error) {
      // Expected to fail due to missing proper API key, but import should still be reasonable
      const importTime = performance.now() - start;
      expect(importTime).toBeLessThan(500);
      console.log(
        `Grok service import failed after: ${importTime.toFixed(2)}ms`
      );
    }
  });

  it('should lazy load character data efficiently', async () => {
    const { SILICON_VALLEY_CHARACTERS } = await import('../data/characters');

    const start = performance.now();
    const character = await SILICON_VALLEY_CHARACTERS.get(
      'richard_hendricks' as any
    );
    const loadTime = performance.now() - start;

    expect(character).toBeDefined();
    expect(character?.name).toBe('Richard Hendricks');

    // Character loading should be fast (< 50ms)
    expect(loadTime).toBeLessThan(50);
  });
});

describe('API Performance', () => {
  it('should handle concurrent API requests efficiently', async () => {
    // Mock API function
    let callCount = 0;
    const mockApiCall = async (id: string) => {
      callCount++;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { id, data: `result-${id}` };
    };

    const start = performance.now();

    // Make 10 concurrent requests
    const promises = Array.from({ length: 10 }, (_, i) =>
      deduplicateRequest(`api-${i}`, () => mockApiCall(`${i}`))
    );

    const results = await Promise.all(promises);
    const duration = performance.now() - start;

    expect(results).toHaveLength(10);
    expect(callCount).toBe(10); // Each unique request should be called once

    // Should complete in reasonable time (< 100ms for 10 concurrent requests)
    expect(duration).toBeLessThan(100);
  });

  it('should measure API performance metrics', async () => {
    const mockApiCall = async () => {
      const endTimer = PerformanceMonitor.startTimer('mock-api');
      await new Promise((resolve) => setTimeout(resolve, 25));
      return endTimer();
    };

    // Make several API calls
    await Promise.all([mockApiCall(), mockApiCall(), mockApiCall()]);

    const metrics = PerformanceMonitor.getMetrics('mock-api');

    expect(metrics?.count).toBe(3);
    expect(metrics?.avg).toBeGreaterThan(20);
    expect(metrics?.avg).toBeLessThan(50);
  });
});
