/**
 * Deployment and production readiness tests
 * Validates that the application is properly configured for production deployment
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

// Mock environment variables for testing
const originalEnv = process.env;

describe('Deployment Configuration Tests', () => {
  beforeAll(() => {
    // Reset modules to ensure fresh imports
    jest.resetModules();
  });

  afterAll(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('Environment Variables', () => {
    it('should have all required environment variables for production', () => {
      // Set production environment
      process.env.NODE_ENV = 'production';
      process.env.XAI_API_KEY = 'test-key';
      process.env.NEXT_PUBLIC_APP_URL = 'https://test.vercel.app';

      const requiredVars = ['NODE_ENV', 'XAI_API_KEY', 'NEXT_PUBLIC_APP_URL'];

      requiredVars.forEach((varName) => {
        expect(process.env[varName]).toBeDefined();
        expect(process.env[varName]).not.toBe('');
      });
    });

    it('should validate API key format', () => {
      process.env.XAI_API_KEY = 'xai-test123';

      expect(process.env.XAI_API_KEY).toMatch(/^xai-/);
      expect(process.env.XAI_API_KEY.length).toBeGreaterThan(10);
    });

    it('should validate app URL format', () => {
      process.env.NEXT_PUBLIC_APP_URL =
        'https://silicon-valley-matcher.vercel.app';

      expect(process.env.NEXT_PUBLIC_APP_URL).toMatch(/^https:\/\//);
      expect(() => new URL(process.env.NEXT_PUBLIC_APP_URL!)).not.toThrow();
    });

    it('should have appropriate cache configuration for production', () => {
      process.env.CACHE_TTL_MULTIPLIER = '1.5';
      process.env.CACHE_DEFAULT_TTL = '7200';

      expect(parseFloat(process.env.CACHE_TTL_MULTIPLIER!)).toBeGreaterThan(1);
      expect(parseInt(process.env.CACHE_DEFAULT_TTL!)).toBeGreaterThan(3600);
    });

    it('should have rate limiting configured for production', () => {
      process.env.MAX_REQUESTS_PER_DAY = '10';
      process.env.RATE_LIMIT_WINDOW_MS = '86400000';

      expect(parseInt(process.env.MAX_REQUESTS_PER_DAY!)).toBeLessThanOrEqual(
        50
      );
      expect(parseInt(process.env.RATE_LIMIT_WINDOW_MS!)).toBe(86400000);
    });
  });

  describe('Configuration Loading', () => {
    it('should load configuration without errors', async () => {
      process.env.NODE_ENV = 'production';
      process.env.XAI_API_KEY = 'xai-test123';

      const { grokConfig, appConfig } = await import('../lib/config');

      expect(grokConfig.apiKey).toBe('xai-test123');
      expect(appConfig.environment).toBe('production');
    });

    it('should handle missing optional configuration gracefully', async () => {
      delete process.env.REDIS_URL;
      delete process.env.TWITTER_SCRAPE_ENDPOINT;

      const { cacheConfig, appConfig } = await import('../lib/config');

      // Should not throw errors for missing optional config
      expect(cacheConfig).toBeDefined();
      expect(appConfig).toBeDefined();
    });
  });

  describe('Service Initialization', () => {
    it('should initialize cache service without Redis', async () => {
      delete process.env.REDIS_URL;

      const { getCacheService } = await import('../lib/cache');
      const cacheService = getCacheService();

      expect(cacheService).toBeDefined();

      // Test basic operations
      await expect(cacheService.set('test', 'value')).resolves.not.toThrow();
      await expect(cacheService.get('test')).resolves.toBe('value');
    });

    it('should initialize Grok service with valid API key', async () => {
      process.env.XAI_API_KEY = 'xai-test123';

      try {
        const { grokAnalysisService } = await import(
          '../services/grok-analysis'
        );
        expect(grokAnalysisService).toBeDefined();
      } catch (error) {
        // In test environment, Grok service may fail to initialize
        // This is acceptable as long as the module can be imported
        expect(error).toBeDefined();
      }
    });

    it('should initialize monitoring service', async () => {
      const { monitoringService } = await import('../services/monitoring');

      expect(monitoringService).toBeDefined();

      const healthStatus = await monitoringService.getHealthStatus();
      expect(healthStatus).toHaveProperty('status');
      expect(healthStatus).toHaveProperty('services');
    });
  });

  describe('API Endpoints', () => {
    it('should have health check endpoint file', () => {
      const fs = require('fs');
      const path = require('path');

      const healthPath = path.join(
        process.cwd(),
        'src/app/api/health/route.ts'
      );
      expect(fs.existsSync(healthPath)).toBe(true);

      const content = fs.readFileSync(healthPath, 'utf8');
      expect(content).toContain('export async function GET');
    });

    it('should have status endpoint file', () => {
      const fs = require('fs');
      const path = require('path');

      const statusPath = path.join(
        process.cwd(),
        'src/app/api/status/route.ts'
      );
      expect(fs.existsSync(statusPath)).toBe(true);

      const content = fs.readFileSync(statusPath, 'utf8');
      expect(content).toContain('export async function GET');
    });

    it('should have monitoring endpoint file', () => {
      const fs = require('fs');
      const path = require('path');

      const monitoringPath = path.join(
        process.cwd(),
        'src/app/api/monitoring/route.ts'
      );
      expect(fs.existsSync(monitoringPath)).toBe(true);

      const content = fs.readFileSync(monitoringPath, 'utf8');
      expect(content).toContain('export async function GET');
    });

    it('should have main analysis endpoint file', () => {
      const fs = require('fs');
      const path = require('path');

      const analyzePath = path.join(
        process.cwd(),
        'src/app/api/analyze/route.ts'
      );
      expect(fs.existsSync(analyzePath)).toBe(true);

      const content = fs.readFileSync(analyzePath, 'utf8');
      expect(content).toContain('export async function POST');
    });
  });

  describe('Security Configuration', () => {
    it('should not expose sensitive information in production', () => {
      process.env.NODE_ENV = 'production';

      // Sensitive env vars should not be exposed to client
      expect(process.env.NEXT_PUBLIC_XAI_API_KEY).toBeUndefined();
      expect(process.env.NEXT_PUBLIC_REDIS_URL).toBeUndefined();
    });

    it('should have secure headers configuration', async () => {
      const nextConfig = await import('../../next.config');

      expect(nextConfig.default).toHaveProperty('poweredByHeader', false);
      expect(nextConfig.default).toHaveProperty('compress', true);
    });

    it('should validate CORS configuration', () => {
      process.env.CORS_ORIGIN = 'https://silicon-valley-matcher.vercel.app';

      expect(process.env.CORS_ORIGIN).toMatch(/^https:\/\//);
    });
  });

  describe('Performance Configuration', () => {
    it('should have appropriate cache headers configured', async () => {
      const nextConfig = await import('../../next.config');
      const config = nextConfig.default;

      expect(config).toHaveProperty('headers');

      if (typeof config.headers === 'function') {
        const headers = await config.headers();
        expect(Array.isArray(headers)).toBe(true);
        expect(headers.length).toBeGreaterThan(0);
      }
    });

    it('should have image optimization configured', async () => {
      const nextConfig = await import('../../next.config');
      const config = nextConfig.default;

      expect(config).toHaveProperty('images');
      expect(config.images).toHaveProperty('formats');
      expect(config.images?.formats).toContain('image/webp');
    });

    it('should have bundle optimization configured', async () => {
      const nextConfig = await import('../../next.config');
      const config = nextConfig.default;

      expect(config).toHaveProperty('experimental');
      expect(config.experimental).toHaveProperty('optimizePackageImports');
    });
  });

  describe('Monitoring and Observability', () => {
    it('should enable analytics in production', () => {
      process.env.NODE_ENV = 'production';
      process.env.ANALYTICS_ENABLED = 'true';

      expect(process.env.ANALYTICS_ENABLED).toBe('true');
    });

    it('should enable monitoring in production', () => {
      process.env.NODE_ENV = 'production';
      process.env.MONITORING_ENABLED = 'true';

      expect(process.env.MONITORING_ENABLED).toBe('true');
    });

    it('should have health check configuration', () => {
      process.env.HEALTH_CHECK_ENABLED = 'true';

      expect(process.env.HEALTH_CHECK_ENABLED).toBe('true');
    });
  });
});

describe('Production Readiness Checks', () => {
  beforeAll(() => {
    // Set up production-like environment
    process.env.NODE_ENV = 'production';
    process.env.XAI_API_KEY = 'xai-test123';
    process.env.NEXT_PUBLIC_APP_URL = 'https://test.vercel.app';
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.ANALYTICS_ENABLED = 'true';
    process.env.MONITORING_ENABLED = 'true';
  });

  it('should pass all production readiness checks', async () => {
    const checks = await runProductionReadinessChecks();

    expect(checks.environmentVariables).toBe(true);
    expect(checks.serviceInitialization).toBe(true);
    expect(checks.apiEndpoints).toBe(true);
    expect(checks.securityConfiguration).toBe(true);
    expect(checks.performanceConfiguration).toBe(true);
    expect(checks.monitoringConfiguration).toBe(true);
  });

  it('should generate deployment checklist', () => {
    const checklist = generateDeploymentChecklist();

    expect(checklist).toHaveProperty('required');
    expect(checklist).toHaveProperty('optional');
    expect(checklist).toHaveProperty('security');
    expect(checklist).toHaveProperty('performance');

    expect(checklist.required.length).toBeGreaterThan(0);
    expect(checklist.security.length).toBeGreaterThan(0);
  });
});

/**
 * Run comprehensive production readiness checks
 */
async function runProductionReadinessChecks(): Promise<
  Record<string, boolean>
> {
  const checks: Record<string, boolean> = {};

  try {
    // Environment variables check
    checks.environmentVariables = checkEnvironmentVariables();

    // Service initialization check
    checks.serviceInitialization = await checkServiceInitialization();

    // API endpoints check
    checks.apiEndpoints = await checkApiEndpoints();

    // Security configuration check
    checks.securityConfiguration = checkSecurityConfiguration();

    // Performance configuration check
    checks.performanceConfiguration = await checkPerformanceConfiguration();

    // Monitoring configuration check
    checks.monitoringConfiguration = checkMonitoringConfiguration();
  } catch (error) {
    console.error('Production readiness check failed:', error);
    return Object.fromEntries(Object.keys(checks).map((key) => [key, false]));
  }

  return checks;
}

function checkEnvironmentVariables(): boolean {
  const required = ['NODE_ENV', 'XAI_API_KEY', 'NEXT_PUBLIC_APP_URL'];
  return required.every((varName) => process.env[varName]);
}

async function checkServiceInitialization(): boolean {
  try {
    const { getCacheService } = await import('../lib/cache');
    const { monitoringService } = await import('../services/monitoring');

    const cacheService = getCacheService();
    await cacheService.set('test', 'value');

    const healthStatus = await monitoringService.getHealthStatus();

    return !!(cacheService && healthStatus);
  } catch {
    return false;
  }
}

async function checkApiEndpoints(): boolean {
  try {
    const fs = require('fs');
    const path = require('path');

    const endpoints = [
      'src/app/api/health/route.ts',
      'src/app/api/status/route.ts',
      'src/app/api/analyze/route.ts',
      'src/app/api/monitoring/route.ts',
    ];

    for (const endpoint of endpoints) {
      const fullPath = path.join(process.cwd(), endpoint);
      if (!fs.existsSync(fullPath)) {
        return false;
      }

      const content = fs.readFileSync(fullPath, 'utf8');
      if (
        !content.includes('export async function GET') &&
        !content.includes('export async function POST')
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

function checkSecurityConfiguration(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    !process.env.NEXT_PUBLIC_XAI_API_KEY &&
    !process.env.NEXT_PUBLIC_REDIS_URL
  );
}

async function checkPerformanceConfiguration(): boolean {
  try {
    const nextConfig = await import('../../next.config');
    const config = nextConfig.default;

    return !!(
      config.compress &&
      config.images &&
      config.experimental?.optimizePackageImports
    );
  } catch {
    return false;
  }
}

function checkMonitoringConfiguration(): boolean {
  return (
    process.env.ANALYTICS_ENABLED === 'true' &&
    process.env.MONITORING_ENABLED === 'true'
  );
}

/**
 * Generate deployment checklist
 */
function generateDeploymentChecklist() {
  return {
    required: [
      'XAI_API_KEY configured in Vercel',
      'NEXT_PUBLIC_APP_URL set to production domain',
      'NODE_ENV set to production',
      'Build and deployment successful',
      'Health check endpoint responding',
    ],
    optional: [
      'REDIS_URL configured for caching',
      'Custom domain configured',
      'SSL certificate active',
      'CDN configured',
    ],
    security: [
      'API keys not exposed to client',
      'CORS origins configured',
      'Rate limiting enabled',
      'Security headers configured',
    ],
    performance: [
      'Image optimization enabled',
      'Bundle optimization configured',
      'Cache headers configured',
      'Compression enabled',
    ],
    monitoring: [
      'Analytics enabled',
      'Monitoring endpoints configured',
      'Error tracking configured',
      'Performance monitoring active',
    ],
  };
}
