/**
 * Error Recovery Service
 * Handles error recovery strategies and user feedback
 */

export interface RecoveryStrategy {
    id: string;
    name: string;
    description: string;
    action: () => Promise<void> | void;
    priority: number;
    applicable: (error: Error) => boolean;
}

export interface ErrorContext {
    error: Error;
    username?: string;
    retryCount: number;
    timestamp: Date;
    userAgent: string;
    url: string;
}

export class ErrorRecoveryService {
    private strategies: RecoveryStrategy[] = [];
    private maxAutoRetries = 3;
    private recoveryAttempts = new Map<string, number>();

    constructor() {
        this.initializeStrategies();
    }

    private initializeStrategies() {
        // Network connectivity recovery
        this.strategies.push({
            id: 'network-retry',
            name: 'Retry Connection',
            description: 'Retry the request after checking network connectivity',
            priority: 1,
            applicable: (error) => this.isNetworkError(error),
            action: async () => {
                await this.waitForNetworkRecovery();
            },
        });

        // Rate limit recovery
        this.strategies.push({
            id: 'rate-limit-backoff',
            name: 'Wait for Rate Limit',
            description: 'Wait for rate limit to reset before retrying',
            priority: 2,
            applicable: (error) => this.isRateLimitError(error),
            action: async () => {
                // Note: error context would be passed in real implementation
                const waitTime = 60000; // Default 1 minute wait
                await new Promise((resolve) => setTimeout(resolve, waitTime));
            },
        });

        // API key rotation (if multiple keys available)
        this.strategies.push({
            id: 'api-key-rotation',
            name: 'Try Alternative API Key',
            description: 'Switch to a backup API key if available',
            priority: 3,
            applicable: (error) => this.isAuthError(error),
            action: async () => {
                // This would require implementation of key rotation logic
                console.log('API key rotation not implemented');
            },
        });

        // Cache fallback
        this.strategies.push({
            id: 'cache-fallback',
            name: 'Use Cached Data',
            description: 'Fall back to cached analysis if available',
            priority: 4,
            applicable: () => true, // Always applicable as last resort
            action: async () => {
                // This would integrate with cache service
                console.log('Cache fallback not implemented');
            },
        });

        // Graceful degradation
        this.strategies.push({
            id: 'graceful-degradation',
            name: 'Simplified Analysis',
            description: 'Provide a simplified analysis using local data',
            priority: 5,
            applicable: () => true,
            action: async () => {
                // This would provide a basic character match without AI
                console.log('Graceful degradation not implemented');
            },
        });
    }

    /**
     * Attempt to recover from an error using available strategies
     */
    async attemptRecovery(context: ErrorContext): Promise<{
        recovered: boolean;
        strategy?: RecoveryStrategy;
        newError?: Error;
    }> {
        const errorKey = this.getErrorKey(context);
        const currentAttempts = this.recoveryAttempts.get(errorKey) || 0;

        // Don't attempt recovery if we've exceeded max attempts
        if (currentAttempts >= this.maxAutoRetries) {
            return { recovered: false };
        }

        // Find applicable strategies
        const applicableStrategies = this.strategies
            .filter((strategy) => strategy.applicable(context.error))
            .sort((a, b) => a.priority - b.priority);

        for (const strategy of applicableStrategies) {
            try {
                console.log(`Attempting recovery strategy: ${strategy.name}`);

                // Increment attempt count
                this.recoveryAttempts.set(errorKey, currentAttempts + 1);

                // Execute recovery strategy
                await strategy.action();

                console.log(
                    `Recovery strategy ${strategy.name} completed successfully`
                );
                return { recovered: true, strategy };
            } catch (recoveryError) {
                console.error(
                    `Recovery strategy ${strategy.name} failed:`,
                    recoveryError
                );

                // If this strategy failed, try the next one
                continue;
            }
        }

        return { recovered: false };
    }

    /**
     * Get user-friendly recovery suggestions
     */
    getRecoverySuggestions(error: Error): string[] {
        const suggestions: string[] = [];

        if (this.isNetworkError(error)) {
            suggestions.push(
                'Check your internet connection',
                'Try refreshing the page',
                'Disable any VPN or proxy temporarily'
            );
        }

        if (this.isRateLimitError(error)) {
            suggestions.push(
                'Wait a few minutes before trying again',
                'Popular accounts may have longer wait times',
                'Try analyzing a different account first'
            );
        }

        if (this.isAuthError(error)) {
            suggestions.push(
                'This is a temporary service issue',
                'Try again in a few minutes',
                'Contact support if the issue persists'
            );
        }

        if (this.isServerError(error)) {
            suggestions.push(
                'The service is temporarily unavailable',
                'Try again in a few minutes',
                'Check our status page for updates'
            );
        }

        // Default suggestions
        if (suggestions.length === 0) {
            suggestions.push(
                'Try refreshing the page',
                'Clear your browser cache',
                'Try again in a few minutes'
            );
        }

        return suggestions;
    }

    /**
     * Estimate recovery time for different error types
     */
    estimateRecoveryTime(error: Error): number {
        if (this.isRateLimitError(error)) {
            return this.calculateRateLimitWait(error);
        }

        if (this.isNetworkError(error)) {
            return 5000; // 5 seconds for network issues
        }

        if (this.isServerError(error)) {
            return 30000; // 30 seconds for server issues
        }

        return 10000; // 10 seconds default
    }

    /**
     * Check if error should trigger automatic recovery
     */
    shouldAttemptAutoRecovery(error: Error): boolean {
        // Don't auto-recover from validation errors
        if (this.isValidationError(error)) {
            return false;
        }

        // Don't auto-recover from auth errors (usually config issues)
        if (this.isAuthError(error)) {
            return false;
        }

        // Auto-recover from network and server errors
        return (
            this.isNetworkError(error) ||
            this.isServerError(error) ||
            this.isRateLimitError(error)
        );
    }

    /**
     * Reset recovery attempts for a specific error context
     */
    resetRecoveryAttempts(context: ErrorContext) {
        const errorKey = this.getErrorKey(context);
        this.recoveryAttempts.delete(errorKey);
    }

    /**
     * Get recovery attempt count for an error context
     */
    getRecoveryAttemptCount(context: ErrorContext): number {
        const errorKey = this.getErrorKey(context);
        return this.recoveryAttempts.get(errorKey) || 0;
    }

    // Private helper methods

    private getErrorKey(context: ErrorContext): string {
        return `${context.error.name}_${context.username || 'unknown'}_${context.error.message}`;
    }

    private isNetworkError(error: Error): boolean {
        const networkIndicators = [
            'network',
            'connection',
            'timeout',
            'ECONNRESET',
            'ECONNREFUSED',
            'ENOTFOUND',
            'ENETUNREACH',
        ];

        return networkIndicators.some(
            (indicator) =>
                error.message.toLowerCase().includes(indicator.toLowerCase()) ||
                (error as any).code === indicator
        );
    }

    private isRateLimitError(error: Error): boolean {
        return (
            error.message.toLowerCase().includes('rate limit') ||
            error.message.toLowerCase().includes('too many requests') ||
            error.message.includes('429') ||
            (error as any).status === 429
        );
    }

    private isAuthError(error: Error): boolean {
        return (
            error.message.toLowerCase().includes('unauthorized') ||
            error.message.toLowerCase().includes('forbidden') ||
            error.message.includes('401') ||
            error.message.includes('403') ||
            (error as any).status === 401 ||
            (error as any).status === 403
        );
    }

    private isServerError(error: Error): boolean {
        const serverStatuses = [500, 502, 503, 504];
        return (
            serverStatuses.some(
                (status) =>
                    error.message.includes(status.toString()) ||
                    (error as any).status === status
            ) ||
            error.message.toLowerCase().includes('server error') ||
            error.message.toLowerCase().includes('internal error')
        );
    }

    private isValidationError(error: Error): boolean {
        return (
            error.name === 'TwitterValidationError' ||
            error.message.toLowerCase().includes('invalid') ||
            error.message.includes('400') ||
            (error as any).status === 400
        );
    }

    private calculateRateLimitWait(error: Error): number {
        // Try to extract retry-after header value
        const retryAfterMatch = error.message.match(/retry.*?(\d+)/i);
        if (retryAfterMatch) {
            return parseInt(retryAfterMatch[1]) * 1000;
        }

        // Default rate limit wait time
        return 60000; // 1 minute
    }

    private async waitForNetworkRecovery(): Promise<void> {
        // Simple network connectivity check
        try {
            await fetch('/api/health', {
                method: 'HEAD',
                cache: 'no-cache',
            });
        } catch {
            // If health check fails, wait a bit and try again
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
    }
}

// Export singleton instance
export const errorRecoveryService = new ErrorRecoveryService();
