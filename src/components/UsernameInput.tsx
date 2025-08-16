'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { isValidUsername } from '@/types/validation';

export interface UsernameInputProps {
  onSubmit: (username: string) => void;
  isLoading?: boolean;
  error?: string | null;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export interface UsernameInputState {
  value: string;
  isValid: boolean;
  isDirty: boolean;
  validationError: string | null;
}

export default function UsernameInput({
  onSubmit,
  isLoading = false,
  error = null,
  disabled = false,
  placeholder = 'Enter Twitter username (e.g., elonmusk)',
  className = '',
}: UsernameInputProps) {
  const [state, setState] = useState<UsernameInputState>({
    value: '',
    isValid: false,
    isDirty: false,
    validationError: null,
  });

  const inputRef = useRef<HTMLInputElement>(null);

  // Real-time validation
  const validateUsername = useCallback((username: string): string | null => {
    if (!username.trim()) {
      return null; // Don't show error for empty input
    }

    // Remove @ symbol if user includes it
    const cleanUsername = username.replace(/^@/, '');

    if (cleanUsername.length === 0) {
      return 'Username cannot be empty';
    }

    if (cleanUsername.length > 15) {
      return 'Username must be 15 characters or less';
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      return 'Username can only contain letters, numbers, and underscores';
    }

    if (!isValidUsername(cleanUsername)) {
      return 'Please enter a valid Twitter username';
    }

    return null;
  }, []);

  // Handle input change with real-time validation
  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = event.target.value;
      const cleanValue = rawValue.replace(/^@/, ''); // Remove @ if user types it
      const validationError = validateUsername(cleanValue);

      setState({
        value: cleanValue,
        isValid: validationError === null && cleanValue.length > 0,
        isDirty: true,
        validationError,
      });
    },
    [validateUsername]
  );

  // Handle form submission
  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (!state.isValid || isLoading || disabled) {
        return;
      }

      onSubmit(state.value);
    },
    [state.isValid, state.value, isLoading, disabled, onSubmit]
  );

  // Handle Enter key press
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter' && state.isValid && !isLoading && !disabled) {
        event.preventDefault();
        onSubmit(state.value);
      }
    },
    [state.isValid, state.value, isLoading, disabled, onSubmit]
  );

  // Focus input on mount
  useEffect(() => {
    if (inputRef.current && !disabled) {
      inputRef.current.focus();
    }
  }, [disabled]);

  // Clear input when loading starts (optional UX enhancement)
  useEffect(() => {
    if (isLoading) {
      setState((prev) => ({
        ...prev,
        isDirty: false,
      }));
    }
  }, [isLoading]);

  const showValidationError = state.isDirty && state.validationError;
  const showExternalError = error && !isLoading;
  const hasError = showValidationError || showExternalError;

  return (
    <div className={`w-full max-w-md ${className}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400 text-sm font-medium">
              @
            </span>
            <input
              ref={inputRef}
              type="text"
              value={state.value}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder.replace(/^@?/, '')}
              disabled={disabled || isLoading}
              className={`
                w-full pl-8 pr-4 py-3 text-sm border rounded-lg
                transition-all duration-200 ease-in-out
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:bg-gray-100 dark:disabled:bg-gray-700 disabled:cursor-not-allowed disabled:text-gray-500 dark:disabled:text-gray-400
                text-gray-900 dark:text-white
                placeholder:text-gray-500 dark:placeholder:text-gray-400
                ${
                  hasError
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20 focus:ring-red-500'
                    : state.isValid && state.isDirty
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20 focus:ring-green-500'
                      : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500'
                }
              `}
              aria-invalid={hasError ? 'true' : 'false'}
              aria-describedby={
                hasError
                  ? 'username-error'
                  : state.isValid
                    ? 'username-success'
                    : undefined
              }
            />

            {/* Loading spinner */}
            {isLoading && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
              </div>
            )}

            {/* Validation success indicator */}
            {state.isValid && state.isDirty && !isLoading && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <svg
                  className="h-4 w-4 text-green-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Error messages */}
          {showValidationError && (
            <p
              id="username-error"
              className="mt-2 text-sm text-red-600 dark:text-red-400"
              role="alert"
            >
              {state.validationError}
            </p>
          )}

          {showExternalError && (
            <p
              id="username-error"
              className="mt-2 text-sm text-red-600 dark:text-red-400"
              role="alert"
            >
              {error}
            </p>
          )}

          {/* Success message */}
          {state.isValid && state.isDirty && !hasError && (
            <p id="username-success" className="mt-2 text-sm text-green-600 dark:text-green-400">
              Valid username
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={!state.isValid || isLoading || disabled}
          className={`
            w-full py-3 px-4 text-sm font-medium rounded-lg
            transition-all duration-200 ease-in-out
            focus:outline-none focus:ring-2 focus:ring-offset-2
            disabled:cursor-not-allowed
            ${
              state.isValid && !isLoading && !disabled
                ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 shadow-sm hover:shadow-md'
                : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
            }
          `}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
              Analyzing tweets...
            </span>
          ) : (
            'Find My Silicon Valley Match'
          )}
        </button>
      </form>

      {/* Helper text */}
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">
        Enter any public Twitter username to discover your Silicon Valley
        character match
      </p>
    </div>
  );
}
