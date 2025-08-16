#!/usr/bin/env node

/**
 * Production Readiness Check Script
 * Validates that the application is ready for production deployment
 * Run this script before deploying to production
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ANSI color codes for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

class ProductionReadinessChecker {
  constructor() {
    this.checks = [];
    this.warnings = [];
    this.errors = [];
  }

  log(message, color = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
  }

  success(message) {
    this.log(`✅ ${message}`, colors.green);
  }

  warning(message) {
    this.log(`⚠️  ${message}`, colors.yellow);
    this.warnings.push(message);
  }

  error(message) {
    this.log(`❌ ${message}`, colors.red);
    this.errors.push(message);
  }

  info(message) {
    this.log(`ℹ️  ${message}`, colors.blue);
  }

  header(message) {
    this.log(`\n${colors.bold}${message}${colors.reset}`);
  }

  /**
   * Check environment configuration
   */
  checkEnvironmentConfiguration() {
    this.header('🔧 Environment Configuration');

    // Check required files
    const requiredFiles = [
      '.env.example',
      '.env.production',
      'vercel.json',
      'next.config.ts',
      'package.json',
    ];

    requiredFiles.forEach(file => {
      if (fs.existsSync(file)) {
        this.success(`${file} exists`);
      } else {
        this.error(`${file} is missing`);
      }
    });

    // Check .env.example has all required variables
    if (fs.existsSync('.env.example')) {
      const envExample = fs.readFileSync('.env.example', 'utf8');
      const requiredVars = [
        'XAI_API_KEY',
        'NEXT_PUBLIC_APP_URL',
        'NODE_ENV',
        'REDIS_URL',
        'ANALYTICS_ENABLED',
      ];

      requiredVars.forEach(varName => {
        if (envExample.includes(varName)) {
          this.success(`${varName} documented in .env.example`);
        } else {
          this.warning(`${varName} not documented in .env.example`);
        }
      });
    }

    // Check production environment file
    if (fs.existsSync('.env.production')) {
      const envProduction = fs.readFileSync('.env.production', 'utf8');
      if (envProduction.includes('your_production_') || envProduction.includes('your-production-')) {
        this.warning('Production environment file contains placeholder values');
      } else {
        this.success('Production environment file looks configured');
      }
    }
  }

  /**
   * Check Vercel configuration
   */
  checkVercelConfiguration() {
    this.header('🚀 Vercel Configuration');

    if (fs.existsSync('vercel.json')) {
      try {
        const vercelConfig = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
        
        // Check essential Vercel configuration
        if (vercelConfig.functions) {
          this.success('Function configuration present');
        } else {
          this.warning('No function configuration found');
        }

        if (vercelConfig.headers) {
          this.success('Security headers configured');
        } else {
          this.warning('No security headers configured');
        }

        if (vercelConfig.regions) {
          this.success(`Deployment regions configured: ${vercelConfig.regions.join(', ')}`);
        } else {
          this.info('Using default deployment regions');
        }

        if (vercelConfig.rewrites) {
          this.success('URL rewrites configured');
        }

      } catch (error) {
        this.error('Invalid vercel.json format');
      }
    }

    // Check for deployment documentation
    if (fs.existsSync('deployment/vercel-env-setup.md')) {
      this.success('Deployment documentation exists');
    } else {
      this.warning('No deployment documentation found');
    }
  }

  /**
   * Check Next.js configuration
   */
  checkNextJsConfiguration() {
    this.header('⚡ Next.js Configuration');

    if (fs.existsSync('next.config.ts')) {
      try {
        // Read and basic validation of Next.js config
        const configContent = fs.readFileSync('next.config.ts', 'utf8');
        
        if (configContent.includes('compress: true')) {
          this.success('Compression enabled');
        } else {
          this.warning('Compression not explicitly enabled');
        }

        if (configContent.includes('poweredByHeader: false')) {
          this.success('X-Powered-By header disabled');
        } else {
          this.warning('X-Powered-By header not disabled');
        }

        if (configContent.includes('images:')) {
          this.success('Image optimization configured');
        } else {
          this.warning('Image optimization not configured');
        }

        if (configContent.includes('headers()')) {
          this.success('Custom headers configured');
        } else {
          this.warning('No custom headers configured');
        }

        if (configContent.includes('optimizePackageImports')) {
          this.success('Package import optimization enabled');
        } else {
          this.info('Package import optimization not configured');
        }

      } catch (error) {
        this.error('Error reading next.config.ts');
      }
    }
  }

  /**
   * Check dependencies and security
   */
  checkDependencies() {
    this.header('📦 Dependencies & Security');

    try {
      // Check if package.json exists and is valid
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      
      // Check for required dependencies
      const requiredDeps = ['next', 'react', 'openai', 'zod', 'redis'];
      requiredDeps.forEach(dep => {
        if (packageJson.dependencies[dep]) {
          this.success(`${dep} dependency present`);
        } else {
          this.error(`${dep} dependency missing`);
        }
      });

      // Check for security-related scripts
      if (packageJson.scripts['lint']) {
        this.success('Linting script configured');
      } else {
        this.warning('No linting script found');
      }

      if (packageJson.scripts['type-check']) {
        this.success('Type checking script configured');
      } else {
        this.warning('No type checking script found');
      }

      // Check for test scripts
      if (packageJson.scripts['test']) {
        this.success('Test script configured');
      } else {
        this.warning('No test script found');
      }

    } catch (error) {
      this.error('Error reading package.json');
    }

    // Check for security vulnerabilities (if npm audit is available)
    try {
      this.info('Running security audit...');
      execSync('npm audit --audit-level=high', { stdio: 'pipe' });
      this.success('No high-severity security vulnerabilities found');
    } catch (error) {
      this.warning('Security vulnerabilities detected - run "npm audit" for details');
    }
  }

  /**
   * Check build configuration
   */
  checkBuildConfiguration() {
    this.header('🔨 Build Configuration');

    try {
      // Check TypeScript configuration
      if (fs.existsSync('tsconfig.json')) {
        const tsConfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
        
        if (tsConfig.compilerOptions?.strict) {
          this.success('TypeScript strict mode enabled');
        } else {
          this.warning('TypeScript strict mode not enabled');
        }

        if (tsConfig.compilerOptions?.noEmit) {
          this.success('TypeScript noEmit configured');
        }
      }

      // Check if build works
      this.info('Testing build process...');
      execSync('npm run build', { stdio: 'pipe' });
      this.success('Build process completed successfully');

      // Check if .next directory was created
      if (fs.existsSync('.next')) {
        this.success('Build output directory created');
      } else {
        this.error('Build output directory not found');
      }

    } catch (error) {
      this.error('Build process failed - check build configuration');
    }
  }

  /**
   * Check API endpoints
   */
  checkApiEndpoints() {
    this.header('🌐 API Endpoints');

    const apiEndpoints = [
      'src/app/api/health/route.ts',
      'src/app/api/status/route.ts',
      'src/app/api/analyze/route.ts',
      'src/app/api/monitoring/route.ts',
    ];

    apiEndpoints.forEach(endpoint => {
      if (fs.existsSync(endpoint)) {
        this.success(`${path.basename(path.dirname(endpoint))} endpoint exists`);
        
        // Basic validation of endpoint structure
        const content = fs.readFileSync(endpoint, 'utf8');
        if (content.includes('export async function GET') || content.includes('export async function POST')) {
          this.success(`${path.basename(path.dirname(endpoint))} endpoint properly exported`);
        } else {
          this.warning(`${path.basename(path.dirname(endpoint))} endpoint may not be properly configured`);
        }
      } else {
        this.error(`${endpoint} is missing`);
      }
    });
  }

  /**
   * Check monitoring and observability
   */
  checkMonitoring() {
    this.header('📊 Monitoring & Observability');

    // Check monitoring service
    if (fs.existsSync('src/services/monitoring.ts')) {
      this.success('Monitoring service exists');
    } else {
      this.error('Monitoring service missing');
    }

    // Check analytics service
    if (fs.existsSync('src/services/analytics.ts')) {
      this.success('Analytics service exists');
    } else {
      this.error('Analytics service missing');
    }

    // Check error handling
    if (fs.existsSync('src/services/error-recovery.ts')) {
      this.success('Error recovery service exists');
    } else {
      this.warning('Error recovery service missing');
    }

    // Check if health checks are comprehensive
    if (fs.existsSync('src/app/api/health/route.ts')) {
      const healthContent = fs.readFileSync('src/app/api/health/route.ts', 'utf8');
      if (healthContent.includes('grok') && healthContent.includes('cache')) {
        this.success('Health checks cover critical services');
      } else {
        this.warning('Health checks may not cover all critical services');
      }
    }
  }

  /**
   * Check test coverage
   */
  checkTests() {
    this.header('🧪 Test Coverage');

    try {
      // Run tests
      this.info('Running test suite...');
      execSync('npm test -- --passWithNoTests', { stdio: 'pipe' });
      this.success('Test suite passes');

      // Check for deployment-specific tests
      if (fs.existsSync('src/__tests__/deployment.test.ts')) {
        this.success('Deployment tests exist');
      } else {
        this.warning('No deployment-specific tests found');
      }

      // Check for integration tests
      const testFiles = execSync('find src -name "*.test.ts" -o -name "*.test.tsx"', { encoding: 'utf8' });
      const testCount = testFiles.trim().split('\n').filter(Boolean).length;
      
      if (testCount > 10) {
        this.success(`${testCount} test files found`);
      } else {
        this.warning(`Only ${testCount} test files found - consider adding more tests`);
      }

    } catch (error) {
      this.error('Test suite failed - fix tests before deployment');
    }
  }

  /**
   * Generate deployment checklist
   */
  generateDeploymentChecklist() {
    this.header('📋 Deployment Checklist');

    const checklist = [
      '□ XAI_API_KEY configured in Vercel dashboard',
      '□ REDIS_URL configured (or using memory cache)',
      '□ NEXT_PUBLIC_APP_URL set to production domain',
      '□ Custom domain configured (if applicable)',
      '□ SSL certificate active',
      '□ Environment variables validated',
      '□ Build process tested',
      '□ Health checks responding',
      '□ Monitoring endpoints configured',
      '□ Error tracking enabled',
      '□ Performance monitoring active',
      '□ Security headers configured',
      '□ Rate limiting enabled',
      '□ Cache configuration optimized',
      '□ Analytics enabled',
    ];

    this.info('Manual deployment checklist:');
    checklist.forEach(item => {
      console.log(`  ${item}`);
    });
  }

  /**
   * Run all checks
   */
  async runAllChecks() {
    this.log(`${colors.bold}🚀 Production Readiness Check${colors.reset}\n`);

    this.checkEnvironmentConfiguration();
    this.checkVercelConfiguration();
    this.checkNextJsConfiguration();
    this.checkDependencies();
    this.checkBuildConfiguration();
    this.checkApiEndpoints();
    this.checkMonitoring();
    this.checkTests();
    this.generateDeploymentChecklist();

    // Summary
    this.header('📊 Summary');
    
    if (this.errors.length === 0 && this.warnings.length === 0) {
      this.success('All checks passed! Ready for production deployment.');
    } else {
      if (this.errors.length > 0) {
        this.error(`${this.errors.length} error(s) found - must be fixed before deployment:`);
        this.errors.forEach(error => console.log(`  • ${error}`));
      }
      
      if (this.warnings.length > 0) {
        this.warning(`${this.warnings.length} warning(s) found - recommended to fix:`);
        this.warnings.forEach(warning => console.log(`  • ${warning}`));
      }
    }

    // Exit with appropriate code
    process.exit(this.errors.length > 0 ? 1 : 0);
  }
}

// Run the checker
const checker = new ProductionReadinessChecker();
checker.runAllChecks().catch(error => {
  console.error('Production readiness check failed:', error);
  process.exit(1);
});