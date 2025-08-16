'use client';

import { useState } from 'react';

export interface ErrorDisplayProps {
  error: string | Error | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
  variant?: 'inline' | 'modal' | 'banner';
}

interface ErrorInfo {
  title: string;
  message: string;
  icon: string;
  color: string;
  backgroundColor: string;
  retryable: boolean;
  suggestions?: string[];
}

export default function ErrorDisplay({
  error,
  onRetry,
  onDismiss,
  className = '',
  variant = 'inline',
}: ErrorDisplayProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!error || !isVisible) {
    return null;
  }

  const errorMessage = error instanceof Error ? error.message : error;

  // Categorize errors and provide appropriate messaging
  const getErrorInfo = (errorMsg: string): ErrorInfo => {
    const lowerMsg = errorMsg.toLowerCase();

    // Rate limiting errors
    if (
      lowerMsg.includes('rate limit') ||
      lowerMsg.includes('too many requests') ||
      lowerMsg.includes('429')
    ) {
      return {
        title: 'Rate Limit Exceeded',
        message: 'Too many requests. Please wait a moment before trying again.',
        icon: '⏱️',
        color: 'border-amber-500',
        backgroundColor: 'bg-amber-50 dark:bg-amber-900/20',
        retryable: true,
        suggestions: [
          'Wait 1-2 minutes before retrying',
          'Popular accounts may have longer wait times',
          'Try analyzing a different account',
        ],
      };
    }

    // API key or authentication errors
    if (
      lowerMsg.includes('unauthorized') ||
      lowerMsg.includes('api key') ||
      lowerMsg.includes('401')
    ) {
      return {
        title: 'Service Configuration Error',
        message:
          "There's an issue with our AI service configuration. Please try again later.",
        icon: '🔑',
        color: 'border-red-500',
        backgroundColor: 'bg-red-50 dark:bg-red-900/20',
        retryable: false,
        suggestions: [
          'This is a temporary service issue',
          'Try again in a few minutes',
          'Contact support if the issue persists',
        ],
      };
    }

    // Network or connection errors
    if (
      lowerMsg.includes('network') ||
      lowerMsg.includes('connection') ||
      lowerMsg.includes('timeout')
    ) {
      return {
        title: 'Connection Error',
        message:
          'Unable to connect to our analysis service. Please check your internet connection.',
        icon: '🌐',
        color: 'border-red-500',
        backgroundColor: 'bg-red-50 dark:bg-red-900/20',
        retryable: true,
        suggestions: [
          'Check your internet connection',
          'Try refreshing the page',
          'Wait a moment and try again',
        ],
      };
    }

    // Twitter user not found or private
    if (
      lowerMsg.includes('not found') ||
      lowerMsg.includes('private') ||
      lowerMsg.includes('protected') ||
      lowerMsg.includes('404')
    ) {
      return {
        title: 'User Not Found',
        message:
          'This Twitter account was not found or is private. We can only analyze public accounts.',
        icon: '🔒',
        color: 'border-purple-500',
        backgroundColor: 'bg-purple-50 dark:bg-purple-900/20',
        retryable: false,
        suggestions: [
          'Make sure the username is correct',
          'Check if the account is public',
          'Try a different username',
        ],
      };
    }

    // Invalid username format
    if (
      lowerMsg.includes('invalid') ||
      lowerMsg.includes('username') ||
      lowerMsg.includes('format')
    ) {
      return {
        title: 'Invalid Username',
        message: 'Please enter a valid Twitter username without the @ symbol.',
        icon: '❌',
        color: 'border-red-500',
        backgroundColor: 'bg-red-50 dark:bg-red-900/20',
        retryable: false,
        suggestions: [
          'Remove the @ symbol from the username',
          'Use only letters, numbers, and underscores',
          'Make sure the username exists on Twitter',
        ],
      };
    }

    // Grok API specific errors
    if (lowerMsg.includes('grok') || lowerMsg.includes('analysis failed')) {
      return {
        title: 'Analysis Service Error',
        message:
          'Our AI analysis service is temporarily unavailable. Please try again in a few minutes.',
        icon: '🤖',
        color: 'border-red-500',
        backgroundColor: 'bg-red-50 dark:bg-red-900/20',
        retryable: true,
        suggestions: [
          'This is usually temporary',
          'Try again in 2-3 minutes',
          'The service may be experiencing high demand',
        ],
      };
    }

    // Generic server errors
    if (
      lowerMsg.includes('500') ||
      lowerMsg.includes('server error') ||
      lowerMsg.includes('internal')
    ) {
      return {
        title: 'Server Error',
        message: "Something went wrong on our end. We're working to fix it.",
        icon: '⚠️',
        color: 'border-red-500',
        backgroundColor: 'bg-red-50 dark:bg-red-900/20',
        retryable: true,
        suggestions: [
          'This is a temporary issue',
          'Try again in a few minutes',
          'Contact support if it continues',
        ],
      };
    }

    // Default error
    return {
      title: 'Something Went Wrong',
      message: errorMsg || 'An unexpected error occurred. Please try again.',
      icon: '❗',
      color: 'border-red-500',
      backgroundColor: 'bg-red-50 dark:bg-red-900/20',
      retryable: true,
      suggestions: [
        'Try refreshing the page',
        'Check your internet connection',
        'Contact support if the issue persists',
      ],
    };
  };

  const errorInfo = getErrorInfo(errorMessage);

  const handleDismiss = () => {
    setIsVisible(false);
    if (onDismiss) {
      onDismiss();
    }
  };

  const baseClasses = `
    rounded-xl border shadow-lg
    transform transition-all duration-300 ease-in-out
    ${isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-2 opacity-0 scale-95'}
  `;

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div
          className={`${baseClasses} bg-white dark:bg-gray-800 max-w-md w-full p-6 ${errorInfo.color} ${className}`}
        >
          <ErrorContent
            errorInfo={errorInfo}
            onRetry={onRetry}
            onDismiss={handleDismiss}
            showDismiss={true}
          />
        </div>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <div
        className={`${baseClasses} p-4 mb-4 ${errorInfo.backgroundColor} ${errorInfo.color} ${className}`}
      >
        <ErrorContent
          errorInfo={errorInfo}
          onRetry={onRetry}
          onDismiss={handleDismiss}
          compact={true}
          showDismiss={true}
        />
      </div>
    );
  }

  // Default inline variant
  return (
    <div
      className={`${baseClasses} p-6 ${errorInfo.backgroundColor} ${errorInfo.color} ${className}`}
    >
      <ErrorContent
        errorInfo={errorInfo}
        onRetry={onRetry}
        onDismiss={onDismiss}
        showDismiss={true}
      />
    </div>
  );
}

interface ErrorContentProps {
  errorInfo: ErrorInfo;
  onRetry?: () => void;
  onDismiss?: () => void;
  compact?: boolean;
  showDismiss?: boolean;
}

function ErrorContent({
  errorInfo,
  onRetry,
  onDismiss,
  compact = false,
  showDismiss = false,
}: ErrorContentProps) {
  return (
    <div className="text-center">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <span className="text-2xl mr-3">{errorInfo.icon}</span>
          <div className="text-left">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {errorInfo.title}
            </h3>
            {!compact && (
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                {errorInfo.message}
              </p>
            )}
          </div>
        </div>

        {showDismiss && (
          <button
            onClick={onDismiss}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {compact && (
        <p className="text-gray-600 dark:text-gray-300 mb-4 text-left">
          {errorInfo.message}
        </p>
      )}

      {/* Suggestions */}
      {!compact &&
        errorInfo.suggestions &&
        errorInfo.suggestions.length > 0 && (
          <div className="mb-6 text-left">
            <h4 className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
              What you can try:
            </h4>
            <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
              {errorInfo.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-gray-400 mr-2">•</span>
                  {suggestion}
                </li>
              ))}
            </ul>
          </div>
        )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {errorInfo.retryable && onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Try Again
          </button>
        )}

        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-medium"
        >
          Refresh Page
        </button>
      </div>
    </div>
  );
}
