'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import UsernameInput from '@/components/UsernameInput';
import CharacterResult from '@/components/CharacterResult';
import LoadingDisplay from '@/components/LoadingDisplay';
import ErrorDisplay from '@/components/ErrorDisplay';
import ErrorBoundary from '@/components/ErrorBoundary';

export default function Home() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [analyzedUsername, setAnalyzedUsername] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [analysisStage, setAnalysisStage] = useState<
    'initializing' | 'analyzing' | 'matching' | 'finalizing'
  >('initializing');

  const handleUsernameSubmit = async (
    username: string,
    isRetry: boolean = false
  ) => {
    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setAnalyzedUsername(username);

    if (!isRetry) {
      setRetryCount(0);
    }

    try {
      // Add a small delay to ensure loading state is visible in tests
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Update analysis stages for better user feedback
      setAnalysisStage('initializing');
      await new Promise((resolve) => setTimeout(resolve, 500));

      setAnalysisStage('analyzing');

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          retryCount: isRetry ? retryCount : 0,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Enhanced error handling with specific error types
        const errorMessage = data.error || 'Analysis failed';
        const errorCode = data.code || 'UNKNOWN_ERROR';

        // Create error object with additional context
        const error = new Error(errorMessage);
        (error as any).code = errorCode;
        (error as any).status = response.status;
        (error as any).retryable =
          data.retryable ?? (response.status >= 500 || response.status === 429);

        throw error;
      }

      setAnalysisStage('matching');
      await new Promise((resolve) => setTimeout(resolve, 300));

      setAnalysisStage('finalizing');
      await new Promise((resolve) => setTimeout(resolve, 200));

      setResult(data.data?.characterMatch || data.data || data);
      setRetryCount(0); // Reset retry count on success
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('An unexpected error occurred');

      // Check if this is a retryable error and we haven't exceeded max retries
      const isRetryable = (error as any).retryable || false;
      const maxRetries = 3;

      if (isRetryable && retryCount < maxRetries) {
        // Auto-retry for certain errors
        console.log(
          `Auto-retrying analysis (attempt ${retryCount + 1}/${maxRetries})`
        );
        setRetryCount((prev) => prev + 1);

        // Wait before retrying (exponential backoff)
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        setTimeout(() => {
          handleUsernameSubmit(username, true);
        }, delay);

        return; // Don't set error state, continue with retry
      }

      setError(error.message);
      setRetryCount(0); // Reset retry count on final failure
    } finally {
      setIsAnalyzing(false);
      setAnalysisStage('initializing');
    }
  };

  const handleRetry = () => {
    if (analyzedUsername) {
      handleUsernameSubmit(analyzedUsername);
    }
  };

  const handleAnalyzeAnother = () => {
    setResult(null);
    setError(null);
    setAnalyzedUsername('');
  };

  const handleErrorDismiss = () => {
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Hero Section */}
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4">
                Silicon Valley
                <span className="text-blue-600 dark:text-blue-400">
                  {' '}
                  Crypto Matcher
                </span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
                Discover which Silicon Valley character matches your crypto
                Twitter personality
              </p>
            </div>

            {/* Main Content */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 mb-8">
              <ErrorBoundary
                enableReporting={true}
                showDetails={process.env.NODE_ENV === 'development'}
              >
                <div className="flex flex-col items-center space-y-8">
                  {/* Input Phase */}
                  {!result && !isAnalyzing && (
                    <>
                      <div className="text-center mb-6">
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                          Enter a Twitter Username
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400">
                          We'll analyze their tweets to find their Silicon
                          Valley character match
                        </p>
                      </div>

                      <UsernameInput
                        onSubmit={handleUsernameSubmit}
                        isLoading={isAnalyzing}
                        error={null} // Handle errors separately with ErrorDisplay
                        className="w-full max-w-md"
                      />

                      {/* Error Display */}
                      {error && (
                        <ErrorDisplay
                          error={error}
                          onRetry={handleRetry}
                          onDismiss={handleErrorDismiss}
                          className="w-full max-w-2xl"
                          variant="inline"
                        />
                      )}
                    </>
                  )}

                  {/* Loading Phase */}
                  {isAnalyzing && (
                    <LoadingDisplay
                      className="w-full max-w-2xl"
                      showProgress={true}
                      animated={true}
                      stage={analysisStage}
                      retryCount={retryCount}
                    />
                  )}

                  {/* Results Phase */}
                  {result && !isAnalyzing && (
                    <div className="w-full">
                      <div className="text-center mb-6">
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                          Analysis Complete!
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400">
                          Here's your Silicon Valley character match
                        </p>
                      </div>

                      <CharacterResult
                        result={result}
                        username={analyzedUsername}
                        onAnalyzeAnother={handleAnalyzeAnother}
                        className="w-full"
                      />
                    </div>
                  )}
                </div>
              </ErrorBoundary>
            </div>

            {/* Features Section */}
            {!result && (
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
                  <div className="text-blue-600 dark:text-blue-400 text-2xl mb-3">
                    🤖
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    AI-Powered Analysis
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Uses advanced AI to analyze tweet patterns and personality
                    traits
                  </p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
                  <div className="text-blue-600 dark:text-blue-400 text-2xl mb-3">
                    ⚡
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Instant Results
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Get your character match in seconds with detailed
                    explanations
                  </p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
                  <div className="text-blue-600 dark:text-blue-400 text-2xl mb-3">
                    🔒
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Privacy First
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    No login required. We only analyze public tweets
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
