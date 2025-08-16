# Design Document

## Overview

The Silicon Valley Crypto Matcher is a Next.js web application that analyzes Twitter/X users' posting patterns to match them with Silicon Valley TV show characters. The app leverages Grok AI's Twitter access capabilities to fetch and analyze tweets without requiring user authentication, implements intelligent caching to minimize API costs, and provides an engaging user experience optimized for viral sharing.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[User Interface] --> B[API Routes]
    B --> C[Analysis Service]
    B --> D[Cache Layer]
    C --> E[Grok AI API]
    C --> F[Character Matching Engine]
    F --> G[Character Database]
    D --> H[Redis/Memory Cache]
    B --> I[Analytics Service]
```

### Technology Stack

- **Frontend**: Next.js 15 with React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes (serverless functions)
- **AI Integration**: Grok AI API with structured output (Zod schemas)
- **Caching**: Redis (production) / In-memory (development)
- **Analytics**: Custom lightweight analytics service
- **Deployment**: Vercel (recommended) or similar serverless platform

### Core Principles

1. **Serverless-First**: Leverage Next.js API routes for scalable, cost-effective backend
2. **Cache-Heavy**: Aggressive caching strategy to minimize API costs
3. **Privacy-Focused**: No user authentication, minimal data storage
4. **Performance-Optimized**: Fast loading, smooth animations, responsive design
5. **Viral-Ready**: Built-in sharing mechanisms and engaging UX

## Components and Interfaces

### Frontend Components

#### Core UI Components

- `UsernameInput`: Input field with validation and loading states
- `CharacterResult`: Display character match with animations
- `LoadingSpinner`: Analysis progress indicator
- `ShareButtons`: Social media sharing integration
- `ErrorDisplay`: User-friendly error messages

#### Layout Components

- `Header`: App branding and navigation
- `Footer`: Credits and links
- `Layout`: Main page wrapper with responsive design

### API Endpoints

#### `/api/analyze`

**Purpose**: Main analysis endpoint that orchestrates the entire matching process

**Request**:

```typescript
interface AnalysisRequest {
  username: string;
  forceRefresh?: boolean;
  includeRetweets?: boolean;
  maxTweets?: number;
  clientId?: string; // For analytics
}
```

**Response**:

```typescript
interface AnalysisResponse {
  success: boolean;
  data?: CharacterMatch;
  error?: string;
  cached?: boolean;
  processingTime?: number;
}
```

#### `/api/cache/status`

**Purpose**: Check cache status for a username (optional, for debugging)

#### `/api/health`

**Purpose**: Health check endpoint for monitoring

### Service Layer

#### `AnalysisService`

**Responsibilities**:

- Orchestrate the analysis workflow
- Handle caching logic
- Coordinate between Grok analysis and result formatting
- Error handling and retry logic

**Key Methods**:

```typescript
class AnalysisService {
  async analyzeUser(
    username: string,
    options?: AnalysisOptions
  ): Promise<CharacterMatch>;
  async getCachedResult(username: string): Promise<CharacterMatch | null>;
  async setCachedResult(
    username: string,
    result: CharacterMatch
  ): Promise<void>;
  private determineCacheDuration(username: string): number;
}
```

#### `GrokAnalysisService`

**Responsibilities**:

- Interface with Grok AI API using structured output
- Send character analysis prompts with username
- Parse structured character match responses
- Handle API errors and rate limiting

**Key Methods**:

```typescript
class GrokAnalysisService {
  async analyzeUserCharacter(username: string): Promise<CharacterMatch>;
  private buildCharacterAnalysisPrompt(username: string): string;
  private createStructuredOutputSchema(): ZodSchema;
  private handleGrokResponse(response: ParsedCompletion): CharacterMatch;
}
```

#### `CharacterMatchingService`

**Responsibilities**:

- Match personality analysis to Silicon Valley characters
- Calculate confidence scores
- Generate explanations

**Key Methods**:

```typescript
class CharacterMatchingService {
  async findBestMatch(analysis: PersonalityAnalysis): Promise<CharacterMatch>;
  private calculateMatchScore(
    analysis: PersonalityAnalysis,
    character: SiliconValleyCharacter
  ): number;
  private generateExplanation(
    match: CharacterMatch,
    analysis: PersonalityAnalysis
  ): string;
}
```

## Data Models

### Core Data Structures

#### Grok Structured Output Schema

```typescript
// Zod schema for Grok's structured response
const CharacterAnalysisSchema = z.object({
  character: z.object({
    id: z.enum([
      'richard_hendricks',
      'erlich_bachman',
      'bertram_gilfoyle',
      'dinesh_chugtai',
      'jared_dunn',
      'gavin_belson',
      'peter_gregory',
      'laurie_bream',
      'russ_hanneman',
      'monica_hall',
      'big_head',
    ]),
    name: z.string(),
    confidence: z.number().min(0).max(100),
  }),
  explanation: z
    .string()
    .describe('Detailed explanation of why this character matches'),
  traits: z.array(
    z.object({
      name: z.string(),
      score: z.number().min(0).max(100),
      examples: z
        .array(z.string())
        .describe('Tweet examples showing this trait'),
    })
  ),
  alternativeMatches: z
    .array(
      z.object({
        characterId: z.string(),
        confidence: z.number(),
        reason: z.string(),
      })
    )
    .max(3),
});

interface GrokAnalysisResult {
  character: {
    id: CharacterType;
    name: string;
    confidence: number;
  };
  explanation: string;
  traits: Array<{
    name: string;
    score: number;
    examples: string[];
  }>;
  alternativeMatches: Array<{
    characterId: string;
    confidence: number;
    reason: string;
  }>;
}
```

#### Character Database

```typescript
interface SiliconValleyCharacter {
  id: CharacterType;
  name: string;
  description: string;
  personality: CharacterPersonality;
  appearance: CharacterAppearance;
  quotes: string[];
  matchCriteria: MatchingCriteria;
  popularity: number;
}
```

### Caching Strategy

#### Cache Key Structure

- Format: `analysis:{username}:{hash}`
- Hash includes: follower count tier, analysis parameters
- TTL varies by account size:
  - Small accounts (<1K followers): 1 hour
  - Medium accounts (1K-100K): 6 hours
  - Large accounts (>100K): 24 hours

#### Cache Data

```typescript
interface CachedAnalysis {
  result: CharacterMatch;
  timestamp: number;
  followerCount: number;
  expiresAt: number;
  version: string; // For cache invalidation
}
```

## Error Handling

### Error Types and Responses

#### Client Errors (4xx)

- `400 Bad Request`: Invalid username format
- `404 Not Found`: Twitter user not found or private
- `429 Too Many Requests`: Rate limiting

#### Server Errors (5xx)

- `500 Internal Server Error`: Grok API failures
- `503 Service Unavailable`: Temporary service issues

#### Error Response Format

```typescript
interface ErrorResponse {
  success: false;
  error: string;
  code: string;
  retryable: boolean;
  retryAfter?: number; // For rate limiting
}
```

### Retry Logic

- Exponential backoff for API failures
- Circuit breaker pattern for Grok API
- Graceful degradation when services are unavailable

## Testing Strategy

### Unit Testing

- **Services**: Mock external APIs, test business logic
- **Components**: React Testing Library for UI components
- **Utilities**: Test validation functions and helpers
- **Character Matching**: Test algorithm accuracy with known inputs

### Integration Testing

- **API Routes**: Test full request/response cycle
- **Cache Integration**: Verify caching behavior
- **Error Scenarios**: Test error handling paths

### End-to-End Testing

- **User Flows**: Complete analysis workflow
- **Performance**: Load testing with realistic data
- **Cross-browser**: Ensure compatibility

### Test Data Strategy

- **Mock Twitter Data**: Realistic tweet samples for testing
- **Character Fixtures**: Known personality profiles for validation
- **Edge Cases**: Empty profiles, private accounts, API failures

## Performance Optimization

### Frontend Performance

- **Code Splitting**: Lazy load character data and images
- **Image Optimization**: Next.js Image component with WebP
- **Bundle Analysis**: Monitor and optimize bundle size
- **Caching**: Aggressive browser caching for static assets

### Backend Performance

- **API Response Time**: Target <2s for cached results, <10s for fresh analysis
- **Memory Management**: Efficient data structures, garbage collection
- **Connection Pooling**: Optimize external API connections

### Caching Strategy Details

- **Multi-layer Caching**: Browser → CDN → Application → Database
- **Cache Warming**: Pre-populate cache for popular accounts
- **Smart Invalidation**: Version-based cache invalidation

## Security Considerations

### Data Privacy

- **No Authentication**: Avoid storing user credentials
- **Minimal Data Storage**: Only cache analysis results, not raw tweets
- **Data Retention**: Automatic cache expiration
- **GDPR Compliance**: Right to be forgotten via cache clearing

### API Security

- **Rate Limiting**: Prevent abuse of analysis endpoint
- **Input Validation**: Sanitize all user inputs
- **API Key Management**: Secure Grok API credentials
- **CORS Configuration**: Restrict cross-origin requests

### Content Security

- **XSS Prevention**: Sanitize all displayed content
- **Content Filtering**: Handle inappropriate content gracefully
- **Error Information**: Avoid leaking sensitive data in errors

## Deployment and Infrastructure

### Environment Configuration

- **Development**: Local Redis, mock APIs for testing
- **Staging**: Production-like environment for testing
- **Production**: Managed Redis, full monitoring

### Environment Variables

```bash
XAI_API_KEY=xxx
REDIS_URL=xxx
NEXT_PUBLIC_APP_URL=xxx
ANALYTICS_ENABLED=true
CACHE_TTL_MULTIPLIER=1.0
```

### Monitoring and Observability

- **Application Metrics**: Response times, error rates, cache hit ratios
- **Business Metrics**: Analysis requests, character distribution, sharing rates
- **Alerting**: API failures, high error rates, performance degradation

### Scaling Considerations

- **Horizontal Scaling**: Stateless API design for easy scaling
- **Cache Scaling**: Redis clustering for high-traffic scenarios
- **CDN Integration**: Global content delivery for static assets
