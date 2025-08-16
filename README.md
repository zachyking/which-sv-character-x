# Silicon Valley Crypto Matcher

A viral web application that analyzes users' Twitter/X posts to determine which Silicon Valley TV show character they most resemble based on their posting patterns, language, and crypto-related content.

## Features

- AI-powered personality analysis of Twitter posts
- Character matching with Silicon Valley TV show characters
- Viral sharing capabilities with social media integration
- Cost-optimized AI usage with intelligent caching
- Mobile-responsive design

## Tech Stack

- **Frontend**: Next.js 15+ with TypeScript and Tailwind CSS
- **AI Integration**: Configurable service layer supporting OpenAI GPT-4o-mini
- **Caching**: Redis for performance optimization
- **Database**: PostgreSQL for user data and analytics
- **Deployment**: Vercel with Redis Cloud

## Getting Started

1. Clone the repository
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

4. Fill in your environment variables in `.env.local`

5. Run the development server:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) with your browser

## Development Scripts

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Run ESLint with auto-fix
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting
- `npm run type-check` - Run TypeScript type checking

## Project Structure

```
src/
├── app/          # Next.js app router pages
├── components/   # React components
├── services/     # Business logic and external API integrations
├── types/        # TypeScript type definitions
├── utils/        # Utility functions
├── hooks/        # Custom React hooks
└── lib/          # Configuration and constants
```

## Environment Variables

See `.env.example` for all required environment variables including:

- OpenAI API configuration
- Redis connection details
- Database configuration
- Rate limiting settings
- Twitter API configuration

## Contributing

1. Follow the existing code style (ESLint + Prettier configured)
2. Write TypeScript for all new code
3. Add tests for new functionality
4. Update documentation as needed
