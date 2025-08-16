'use client';

import { useState, useEffect } from 'react';

export interface LoadingDisplayProps {
  message?: string;
  progress?: number;
  className?: string;
  showProgress?: boolean;
  animated?: boolean;
  stage?: 'initializing' | 'analyzing' | 'matching' | 'finalizing';
  retryCount?: number;
  estimatedTimeRemaining?: number;
}

const loadingMessages = [
  'Analyzing your tweets...',
  'Identifying personality patterns...',
  'Matching with Silicon Valley characters...',
  'Calculating compatibility scores...',
  'Generating your character profile...',
  'Almost done! Finalizing results...',
];

const stageMessages = {
  initializing: 'Initializing analysis...',
  analyzing: 'Analyzing your tweets and personality...',
  matching: 'Finding your Silicon Valley character match...',
  finalizing: 'Finalizing your results...',
};

const stageProgress = {
  initializing: 10,
  analyzing: 60,
  matching: 85,
  finalizing: 95,
};

export default function LoadingDisplay({
  message,
  progress,
  className = '',
  showProgress = true,
  animated = true,
  stage,
  retryCount = 0,
  estimatedTimeRemaining,
}: LoadingDisplayProps) {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Track elapsed time
  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Cycle through loading messages
  useEffect(() => {
    if (!message && !stage && animated) {
      const interval = setInterval(() => {
        setCurrentMessageIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [message, stage, animated]);

  // Animate progress bar
  useEffect(() => {
    if (showProgress && progress !== undefined) {
      const timer = setTimeout(() => {
        setDisplayProgress(progress);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [progress, showProgress]);

  // Auto-increment progress if not provided
  useEffect(() => {
    if (showProgress && progress === undefined && !stage) {
      const interval = setInterval(() => {
        setDisplayProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 10;
        });
      }, 800);

      return () => clearInterval(interval);
    }
  }, [progress, showProgress, stage]);

  // Use stage-based progress if stage is provided
  useEffect(() => {
    if (stage && showProgress && progress === undefined) {
      const targetProgress = stageProgress[stage];
      const timer = setTimeout(() => {
        setDisplayProgress(targetProgress);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [stage, showProgress, progress]);

  const getCurrentMessage = () => {
    if (message) return message;
    if (stage) return stageMessages[stage];
    return loadingMessages[currentMessageIndex];
  };

  const currentMessage = getCurrentMessage();
  const currentProgress = progress !== undefined ? progress : displayProgress;

  return (
    <div className={`text-center p-8 ${className}`}>
      {/* Animated Icon */}
      <div className="relative mb-6">
        <div className="w-20 h-20 mx-auto relative">
          {/* Outer spinning ring */}
          <div className="absolute inset-0 border-4 border-blue-200 dark:border-blue-800 rounded-full animate-spin border-t-blue-600 dark:border-t-blue-400"></div>

          {/* Inner pulsing circle */}
          <div className="absolute inset-2 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center animate-pulse">
            <div className="text-2xl">🤖</div>
          </div>
        </div>

        {/* Floating particles */}
        {animated && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="absolute w-2 h-2 bg-blue-400 dark:bg-blue-300 rounded-full animate-ping opacity-60"
                style={{
                  left: `${20 + i * 10}%`,
                  top: `${30 + (i % 2) * 40}%`,
                  animationDelay: `${i * 0.3}s`,
                  animationDuration: '2s',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Loading Message */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Analyzing Your Profile
        </h3>
        <p
          className={`text-gray-600 dark:text-gray-300 transition-all duration-500 ${
            animated ? 'transform' : ''
          }`}
          key={currentMessage}
        >
          {currentMessage}
        </p>
      </div>

      {/* Progress Bar */}
      {showProgress && (
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mb-2">
            <span>Progress</span>
            <span>{Math.round(currentProgress)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-1000 ease-out relative"
              style={{ width: `${Math.min(currentProgress, 100)}%` }}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
            </div>
          </div>
        </div>
      )}

      {/* Retry Information */}
      {retryCount > 0 && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-center text-yellow-800 dark:text-yellow-200">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
            <span className="text-sm font-medium">
              Retry attempt {retryCount} - Analysis taking longer than usual
            </span>
          </div>
        </div>
      )}

      {/* Time Information */}
      <div className="flex justify-between items-center text-xs text-gray-400 dark:text-gray-500 mt-4">
        <div>Elapsed: {elapsedTime}s</div>
        <div>
          {estimatedTimeRemaining
            ? `Est. ${estimatedTimeRemaining}s remaining`
            : 'Usually takes 10-30 seconds'}
        </div>
      </div>

      {/* Fun Facts */}
      {animated && elapsedTime > 15 && (
        <div className="mt-4 text-sm text-gray-500 dark:text-gray-400 italic">
          <p>
            💡 Taking a bit longer? We're doing a thorough analysis of your
            personality!
          </p>
        </div>
      )}

      {animated && elapsedTime <= 15 && (
        <div className="mt-4 text-sm text-gray-500 dark:text-gray-400 italic">
          <p>
            💡 Did you know? Silicon Valley has 11 main characters to match
            with!
          </p>
        </div>
      )}
    </div>
  );
}
