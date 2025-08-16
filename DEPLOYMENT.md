# Deployment Guide

This guide covers deploying the Silicon Valley Crypto Matcher to production on Vercel.

## Pre-Deployment Checklist

Run the production readiness check before deploying:

```bash
npm run production-check
```

This will validate:
- Environment configuration
- Vercel setup
- Next.js configuration
- Dependencies and security
- Build process
- API endpoints
- Monitoring setup
- Test coverage

## Environment Setup

### 1. Required Environment Variables

Set these in your Vercel dashboard under Project Settings > Environment Variables:

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `XAI_API_KEY` | Grok AI API key | ✅ | `xai-your_api_key` |
| `REDIS_URL` | Redis connection string | ✅ | `redis://user:pass@host:port` |
| `NEXT_PUBLIC_APP_URL` | Your app's public URL | ✅ | `https://your-app.vercel.app` |

### 2. Optional Environment Variables

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `CACHE_TTL_MULTIPLIER` | Cache duration multiplier | `1.5` | `1.5` |
| `CACHE_DEFAULT_TTL` | Default cache TTL (seconds) | `7200` | `7200` |
| `MAX_REQUESTS_PER_DAY` | Rate limit per user | `10` | `10` |
| `ANALYTICS_ENABLED` | Enable analytics | `true` | `true` |
| `MONITORING_ENABLED` | Enable monitoring | `true` | `true` |
| `CORS_ORIGIN` | Allowed CORS origin | Auto | `https://your-app.vercel.app` |

## Redis Setup

### Option 1: Upstash Redis (Recommended)

1. Sign up at [Upstash](https://upstash.com/)
2. Create a new Redis database
3. Copy the connection string
4. Set `REDIS_URL` in Vercel environment variables

### Option 2: Redis Cloud

1. Sign up at [Redis Cloud](https://redis.com/)
2. Create a new database
3. Copy the connection string
4. Set `REDIS_URL` in Vercel environment variables

### Option 3: Railway Redis

1. Sign up at [Railway](https://railway.app/)
2. Add Redis service to your project
3. Copy the connection string
4. Set `REDIS_URL` in Vercel environment variables

## Deployment Steps

### 1. Initial Setup

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Link your project
vercel link
```

### 2. Configure Environment Variables

```bash
# Set required variables
vercel env add XAI_API_KEY production
vercel env add REDIS_URL production
vercel env add NEXT_PUBLIC_APP_URL production

# Set optional variables
vercel env add CACHE_TTL_MULTIPLIER production
vercel env add MAX_REQUESTS_PER_DAY production
vercel env add ANALYTICS_ENABLED production
```

### 3. Deploy

```bash
# Deploy to production
vercel --prod

# Or use the deploy script
npm run deploy:check
```

### 4. Verify Deployment

After deployment, verify these endpoints:

- `https://your-app.vercel.app/` - Main application
- `https://your-app.vercel.app/api/health` - Health check
- `https://your-app.vercel.app/api/status` - Status check
- `https://your-app.vercel.app/health` - Aliased health check

## Post-Deployment Configuration

### 1. Custom Domain (Optional)

1. Go to Vercel dashboard > Domains
2. Add your custom domain
3. Configure DNS records as instructed
4. Update `NEXT_PUBLIC_APP_URL` to your custom domain

### 2. Monitoring Setup

The app includes built-in monitoring endpoints:

- `/api/health` - Basic health check
- `/api/monitoring` - Detailed metrics (requires `MONITORING_ENABLED=true`)
- `/api/status` - Lightweight status for load balancers

### 3. Analytics Configuration

Analytics are automatically enabled in production when `ANALYTICS_ENABLED=true`.

## Performance Optimization

### 1. Caching Strategy

The app uses a multi-layer caching strategy:

- **Browser Cache**: Static assets cached for 1 year
- **CDN Cache**: API responses cached for 5-10 minutes
- **Application Cache**: Redis/memory cache with dynamic TTL

### 2. Image Optimization

Images are automatically optimized using Next.js Image component:

- WebP/AVIF format conversion
- Responsive sizing
- Lazy loading

### 3. Bundle Optimization

- Code splitting by character data
- Package import optimization
- Vendor chunk separation

## Monitoring and Alerting

### Health Checks

The app provides multiple health check endpoints:

```bash
# Basic health check
curl https://your-app.vercel.app/api/health

# Detailed health check with tests
curl -X POST https://your-app.vercel.app/api/health \
  -H "Content-Type: application/json" \
  -d '{"includeDetailedTests": true}'

# Lightweight status check
curl https://your-app.vercel.app/api/status
```

### Monitoring Endpoints

```bash
# Comprehensive monitoring data
curl https://your-app.vercel.app/api/monitoring

# Performance metrics
curl https://your-app.vercel.app/api/performance
```

### Setting Up External Monitoring

1. **Uptime Monitoring**: Use services like Pingdom, UptimeRobot, or StatusCake
   - Monitor: `https://your-app.vercel.app/health`
   - Check interval: 1-5 minutes

2. **Performance Monitoring**: Use Vercel Analytics or external APM
   - Monitor response times
   - Track error rates
   - Monitor cache hit rates

3. **Log Monitoring**: Use Vercel's built-in logging or external services
   - Monitor application errors
   - Track API usage patterns
   - Monitor security events

## Security Configuration

### 1. Environment Variables

- Never commit API keys to git
- Use Vercel's environment variable encryption
- Rotate API keys regularly

### 2. CORS Configuration

CORS is automatically configured based on `CORS_ORIGIN` or `NEXT_PUBLIC_APP_URL`.

### 3. Rate Limiting

Rate limiting is enabled by default:
- 10 requests per day per IP (configurable)
- Sliding window rate limiting
- Automatic IP blocking for abuse

### 4. Security Headers

Security headers are configured in `vercel.json`:
- HSTS (Strict-Transport-Security)
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection

## Troubleshooting

### Common Issues

1. **Build Failures**
   ```bash
   # Check build locally
   npm run build
   
   # Check TypeScript errors
   npm run type-check
   
   # Check linting
   npm run lint
   ```

2. **Environment Variable Issues**
   ```bash
   # List current environment variables
   vercel env ls
   
   # Pull environment variables locally
   vercel env pull .env.local
   ```

3. **API Errors**
   - Check Vercel function logs in dashboard
   - Verify API keys are correctly set
   - Check Redis connection

4. **Performance Issues**
   - Monitor `/api/monitoring` endpoint
   - Check cache hit rates
   - Verify Redis connection

### Debug Mode

Enable debug logging in development:

```bash
# Set debug environment
export DEBUG=silicon-valley-matcher:*

# Run with debug logging
npm run dev
```

## Rollback Procedure

If deployment issues occur:

1. **Immediate Rollback**
   ```bash
   # Rollback to previous deployment
   vercel rollback
   ```

2. **Identify Issues**
   - Check Vercel function logs
   - Monitor health check endpoints
   - Review error rates

3. **Fix and Redeploy**
   - Fix issues locally
   - Run production readiness check
   - Deploy with verification

## Maintenance

### Regular Tasks

1. **Weekly**
   - Review error logs
   - Check performance metrics
   - Monitor cache hit rates

2. **Monthly**
   - Update dependencies
   - Review security audit
   - Rotate API keys (if needed)

3. **Quarterly**
   - Performance optimization review
   - Security configuration review
   - Disaster recovery testing

### Scaling Considerations

The app is designed to scale automatically on Vercel:

- **Horizontal Scaling**: Automatic based on traffic
- **Cache Scaling**: Redis clustering for high traffic
- **CDN Scaling**: Global edge caching

For high-traffic scenarios, consider:
- Upgrading Redis instance
- Implementing request queuing
- Adding additional monitoring

## Support

For deployment issues:

1. Check this deployment guide
2. Review Vercel documentation
3. Check application logs
4. Monitor health check endpoints
5. Review error tracking data

## Deployment Checklist

Before going live:

- [ ] All environment variables configured
- [ ] Redis connection working
- [ ] Health checks responding (200 OK)
- [ ] SSL certificate active
- [ ] Custom domain configured (if applicable)
- [ ] Monitoring endpoints accessible
- [ ] Error tracking configured
- [ ] Performance monitoring active
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Cache configuration optimized
- [ ] Analytics enabled
- [ ] Backup and recovery plan in place