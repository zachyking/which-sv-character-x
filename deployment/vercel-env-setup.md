# Vercel Environment Variables Setup

## Required Environment Variables

Set these in your Vercel dashboard under Project Settings > Environment Variables:

### Production Environment Variables

| Variable Name | Description | Example Value | Required |
|---------------|-------------|---------------|----------|
| `XAI_API_KEY` | Grok AI API key for character analysis | `xai-xxx...` | ✅ |
| `REDIS_URL` | Redis connection string for caching | `redis://user:pass@host:port` | ✅ |
| `NEXT_PUBLIC_APP_URL` | Public URL of your deployed app | `https://your-app.vercel.app` | ✅ |
| `CACHE_TTL_MULTIPLIER` | Cache duration multiplier | `1.5` | ❌ |
| `CACHE_DEFAULT_TTL` | Default cache TTL in seconds | `7200` | ❌ |
| `MAX_REQUESTS_PER_DAY` | Rate limit per user per day | `10` | ❌ |
| `TWITTER_SCRAPE_ENDPOINT` | Twitter data source endpoint | `https://api.example.com` | ❌ |
| `CORS_ORIGIN` | Allowed CORS origin | `https://your-app.vercel.app` | ❌ |

### Preview Environment Variables

For preview deployments, you can use the same values as production or set up separate staging resources.

### Development Environment Variables

Keep these in your local `.env.local` file (not committed to git).

## Setup Instructions

1. **Create Vercel Project**
   ```bash
   npx vercel
   ```

2. **Set Environment Variables**
   ```bash
   # Using Vercel CLI
   vercel env add XAI_API_KEY production
   vercel env add REDIS_URL production
   vercel env add NEXT_PUBLIC_APP_URL production
   
   # Or use the Vercel dashboard
   ```

3. **Deploy**
   ```bash
   vercel --prod
   ```

## Redis Setup for Production

### Option 1: Upstash Redis (Recommended)
1. Sign up at https://upstash.com/
2. Create a new Redis database
3. Copy the connection string to `REDIS_URL`

### Option 2: Redis Cloud
1. Sign up at https://redis.com/
2. Create a new database
3. Copy the connection string to `REDIS_URL`

### Option 3: Railway Redis
1. Sign up at https://railway.app/
2. Add Redis service to your project
3. Copy the connection string to `REDIS_URL`

## Monitoring Setup

The app includes built-in health checks and monitoring endpoints:

- `/api/health` - Basic health check
- `/api/performance` - Performance metrics
- `/health` - Aliased health check endpoint

## Security Considerations

- Never commit API keys to git
- Use Vercel's environment variable encryption
- Set appropriate CORS origins
- Enable rate limiting in production
- Use HTTPS only in production

## Deployment Checklist

- [ ] XAI_API_KEY configured
- [ ] REDIS_URL configured  
- [ ] NEXT_PUBLIC_APP_URL configured
- [ ] Rate limiting configured
- [ ] CORS origins configured
- [ ] Health checks working
- [ ] Performance monitoring enabled
- [ ] SSL certificate active
- [ ] Custom domain configured (if applicable)