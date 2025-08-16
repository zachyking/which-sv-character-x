/**
 * Production Redis configuration and connection management
 * Handles Redis connection pooling, failover, and monitoring for production deployment
 */

import { createClient, RedisClientType, RedisClientOptions } from 'redis';
import { cacheConfig } from './config';

export interface RedisConnectionConfig {
  url: string;
  maxRetries: number;
  retryDelayMs: number;
  connectTimeoutMs: number;
  commandTimeoutMs: number;
  maxRetriesPerRequest: number;
  enableReadyCheck: boolean;
  lazyConnect: boolean;
}

export class ProductionRedisManager {
  private client: RedisClientType | null = null;
  private isConnected = false;
  private connectionAttempts = 0;
  private maxConnectionAttempts = 5;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private config: RedisConnectionConfig;

  constructor(config?: Partial<RedisConnectionConfig>) {
    this.config = {
      url: cacheConfig.redisUrl || '',
      maxRetries: 3,
      retryDelayMs: 1000,
      connectTimeoutMs: 10000,
      commandTimeoutMs: 5000,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
      ...config,
    };
  }

  async connect(): Promise<RedisClientType> {
    if (this.client && this.isConnected) {
      return this.client;
    }

    if (!this.config.url) {
      throw new Error('Redis URL not configured for production');
    }

    try {
      const clientOptions: RedisClientOptions = {
        url: this.config.url,
        socket: {
          connectTimeout: this.config.connectTimeoutMs,
          // commandTimeout: this.config.commandTimeoutMs, // Not supported in current Redis client
          reconnectStrategy: (retries) => {
            if (retries >= this.config.maxRetries) {
              console.error(
                `Redis connection failed after ${retries} attempts`
              );
              return false;
            }
            const delay = Math.min(
              this.config.retryDelayMs * Math.pow(2, retries),
              30000
            );
            console.log(
              `Redis reconnecting in ${delay}ms (attempt ${retries + 1})`
            );
            return delay;
          },
        },
        pingInterval: 30000, // Ping every 30 seconds to keep connection alive
      };

      this.client = createClient(clientOptions) as any;

      // Set up event handlers
      this.setupEventHandlers();

      // Connect to Redis
      await this.client!.connect();

      this.isConnected = true;
      this.connectionAttempts = 0;

      // Start health checks
      this.startHealthChecks();

      console.log('Redis connected successfully in production mode');
      return this.client!;
    } catch (error) {
      this.connectionAttempts++;
      console.error(
        `Redis connection attempt ${this.connectionAttempts} failed:`,
        error
      );

      if (this.connectionAttempts < this.maxConnectionAttempts) {
        // Schedule reconnection attempt
        this.scheduleReconnection();
      } else {
        console.error('Max Redis connection attempts reached, giving up');
        throw new Error(
          `Failed to connect to Redis after ${this.maxConnectionAttempts} attempts`
        );
      }

      throw error;
    }
  }

  private setupEventHandlers(): void {
    if (!this.client) return;

    this.client.on('connect', () => {
      console.log('Redis client connected');
      this.isConnected = true;
      this.connectionAttempts = 0;
    });

    this.client.on('ready', () => {
      console.log('Redis client ready');
      this.isConnected = true;
    });

    this.client.on('error', (error) => {
      console.error('Redis client error:', error);
      this.isConnected = false;

      // Don't log connection errors repeatedly
      if (
        !error.message.includes('ECONNREFUSED') &&
        !error.message.includes('ETIMEDOUT')
      ) {
        console.error('Unexpected Redis error:', error);
      }
    });

    this.client.on('end', () => {
      console.log('Redis client connection ended');
      this.isConnected = false;
    });

    this.client.on('reconnecting', () => {
      console.log('Redis client reconnecting...');
      this.isConnected = false;
    });
  }

  private scheduleReconnection(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    const delay = Math.min(
      this.config.retryDelayMs * Math.pow(2, this.connectionAttempts - 1),
      30000
    );

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('Scheduled reconnection failed:', error);
      }
    }, delay);
  }

  private startHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.healthCheck();
      } catch (error) {
        console.error('Redis health check failed:', error);
        this.isConnected = false;
      }
    }, 60000); // Check every minute
  }

  async healthCheck(): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      const start = Date.now();
      const result = await this.client.ping();
      const latency = Date.now() - start;

      if (result === 'PONG') {
        // Log high latency warnings
        if (latency > 1000) {
          console.warn(`Redis high latency detected: ${latency}ms`);
        }
        return true;
      }

      return false;
    } catch (error) {
      console.error('Redis ping failed:', error);
      this.isConnected = false;
      return false;
    }
  }

  async getClient(): Promise<RedisClientType> {
    if (!this.client || !this.isConnected) {
      return await this.connect();
    }
    return this.client;
  }

  async disconnect(): Promise<void> {
    // Clear timers
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }

    // Disconnect client
    if (this.client && this.isConnected) {
      try {
        await this.client.quit();
      } catch (error) {
        console.error('Error during Redis disconnect:', error);
      }
    }

    this.client = null;
    this.isConnected = false;
    this.connectionAttempts = 0;
  }

  getConnectionStatus(): {
    connected: boolean;
    attempts: number;
    maxAttempts: number;
    hasClient: boolean;
  } {
    return {
      connected: this.isConnected,
      attempts: this.connectionAttempts,
      maxAttempts: this.maxConnectionAttempts,
      hasClient: this.client !== null,
    };
  }

  async getInfo(): Promise<Record<string, any>> {
    try {
      const client = await this.getClient();
      const info = await client.info();

      // Parse Redis INFO response
      const parsed: Record<string, any> = {};
      const lines = info.split('\r\n');

      for (const line of lines) {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          parsed[key] = value;
        }
      }

      return {
        ...parsed,
        connection_status: this.getConnectionStatus(),
        last_health_check: new Date().toISOString(),
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error',
        connection_status: this.getConnectionStatus(),
        last_health_check: new Date().toISOString(),
      };
    }
  }

  // Production-specific Redis operations with error handling
  async safeGet(key: string): Promise<string | null> {
    try {
      const client = await this.getClient();
      return await client.get(key);
    } catch (error) {
      console.error(`Redis GET failed for key ${key}:`, error);
      throw error;
    }
  }

  async safeSet(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<void> {
    try {
      const client = await this.getClient();
      if (ttlSeconds) {
        await client.setEx(key, ttlSeconds, value);
      } else {
        await client.set(key, value);
      }
    } catch (error) {
      console.error(`Redis SET failed for key ${key}:`, error);
      throw error;
    }
  }

  async safeDel(key: string): Promise<number> {
    try {
      const client = await this.getClient();
      return await client.del(key);
    } catch (error) {
      console.error(`Redis DEL failed for key ${key}:`, error);
      throw error;
    }
  }

  async safeExists(key: string): Promise<boolean> {
    try {
      const client = await this.getClient();
      const result = await client.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`Redis EXISTS failed for key ${key}:`, error);
      throw error;
    }
  }

  // Batch operations for better performance
  async safeMGet(keys: string[]): Promise<(string | null)[]> {
    try {
      const client = await this.getClient();
      return await client.mGet(keys);
    } catch (error) {
      console.error(`Redis MGET failed for keys ${keys.join(', ')}:`, error);
      throw error;
    }
  }

  async safeMSet(keyValues: Record<string, string>): Promise<void> {
    try {
      const client = await this.getClient();
      await client.mSet(keyValues);
    } catch (error) {
      console.error('Redis MSET failed:', error);
      throw error;
    }
  }
}

// Singleton instance for production
let productionRedisManager: ProductionRedisManager | null = null;

export function getProductionRedisManager(): ProductionRedisManager {
  if (!productionRedisManager) {
    productionRedisManager = new ProductionRedisManager();
  }
  return productionRedisManager;
}

// Graceful shutdown handler
export async function closeProductionRedis(): Promise<void> {
  if (productionRedisManager) {
    await productionRedisManager.disconnect();
    productionRedisManager = null;
  }
}

// Environment-specific Redis configuration
export function getRedisConfigForEnvironment(): RedisConnectionConfig {
  const isProduction = process.env.NODE_ENV === 'production';
  const isVercel = process.env.VERCEL === '1';

  return {
    url: cacheConfig.redisUrl || '',
    maxRetries: isProduction ? 5 : 3,
    retryDelayMs: isProduction ? 2000 : 1000,
    connectTimeoutMs: isVercel ? 15000 : 10000, // Longer timeout on Vercel
    commandTimeoutMs: isVercel ? 8000 : 5000,
    maxRetriesPerRequest: isProduction ? 5 : 3,
    enableReadyCheck: true,
    lazyConnect: !isProduction, // Connect immediately in production
  };
}
