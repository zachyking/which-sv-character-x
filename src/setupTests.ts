import '@testing-library/jest-dom';

// Load environment variables for tests
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') {
  // Set required environment variables for tests
  process.env.XAI_API_KEY = process.env.XAI_API_KEY || 'test-api-key';
  process.env.REDIS_URL = process.env.REDIS_URL || '';
  process.env.DATABASE_URL = process.env.DATABASE_URL || '';
  process.env.NEXT_PUBLIC_APP_URL =
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
}

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  root = null;
  rootMargin = '';
  thresholds = [];
  
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
  takeRecords() { return []; }
} as any;

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});
