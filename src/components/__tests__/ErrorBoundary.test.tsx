import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBoundary from '../ErrorBoundary';
import { ReactNode } from 'react';

// Mock fetch for error reporting
global.fetch = jest.fn();

// Mock clipboard API
const mockWriteText = jest.fn().mockResolvedValue(undefined);
Object.assign(navigator, {
  clipboard: {
    writeText: mockWriteText,
  },
});

// Mock alert
global.alert = jest.fn();

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error message');
  }
  return <div>No error</div>;
};

describe('ErrorBoundary Component', () => {
  const mockOnError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    console.error = jest.fn(); // Suppress error logs in tests
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Normal Operation', () => {
    it('should render children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <div>Test content</div>
        </ErrorBoundary>
      );

      expect(screen.getByText('Test content')).toBeInTheDocument();
    });

    it('should not show error UI when no error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(screen.getByText('No error')).toBeInTheDocument();
      expect(screen.queryByText('Application Error')).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should catch and display errors', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Application Error')).toBeInTheDocument();
      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });

    it('should call onError callback when error occurs', () => {
      render(
        <ErrorBoundary onError={mockOnError}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(mockOnError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          componentStack: expect.any(String),
        })
      );
    });

    it('should generate unique error ID', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const errorIdElement = screen.getByText(/error_\d+_[a-z0-9]+/);
      expect(errorIdElement).toBeInTheDocument();
    });

    it('should display custom fallback when provided', () => {
      const customFallback = <div>Custom error fallback</div>;

      render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Custom error fallback')).toBeInTheDocument();
      expect(screen.queryByText('Application Error')).not.toBeInTheDocument();
    });
  });

  describe('Retry Functionality', () => {
    it('should show Try Again button when retry count is below max', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(
        screen.getByRole('button', { name: /try again/i })
      ).toBeInTheDocument();
    });

    it('should attempt retry when Try Again is clicked', async () => {
      const user = userEvent.setup();

      const TestComponent = () => {
        const [shouldThrow, setShouldThrow] = React.useState(true);

        React.useEffect(() => {
          // Simulate error recovery after first render
          const timer = setTimeout(() => setShouldThrow(false), 100);
          return () => clearTimeout(timer);
        }, []);

        return <ThrowError shouldThrow={shouldThrow} />;
      };

      render(
        <ErrorBoundary>
          <TestComponent />
        </ErrorBoundary>
      );

      expect(screen.getByText('Application Error')).toBeInTheDocument();

      const retryButton = screen.getByRole('button', { name: /try again/i });
      await user.click(retryButton);

      // After retry, should show retry attempt count
      expect(screen.getByText(/Retry attempt: 1 of 3/)).toBeInTheDocument();
    });

    it('should show Reload Page button after max retries', async () => {
      const user = userEvent.setup();

      // Mock window.location.reload
      const mockReload = jest.fn();
      delete (window as any).location;
      (window as any).location = { reload: mockReload };

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Simulate reaching max retries by directly setting state
      const errorBoundary = screen
        .getByText('Application Error')
        .closest('div')?.parentElement;

      // Click Try Again multiple times to reach max retries
      for (let i = 0; i < 3; i++) {
        const retryButton = screen.getByRole('button', { name: /try again/i });
        await user.click(retryButton);
      }

      // After max retries, should show reload button
      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /reload page/i })
        ).toBeInTheDocument();
      });
    });

    it('should have refresh button that calls reload', async () => {
      // Mock window.location.reload
      const mockReload = jest.fn();
      Object.defineProperty(window, 'location', {
        value: { reload: mockReload },
        writable: true,
      });

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      expect(refreshButton).toBeInTheDocument();

      // Test that the button exists and is clickable
      fireEvent.click(refreshButton);
      expect(mockReload).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Reporting', () => {
    it('should report errors when enableReporting is true', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      render(
        <ErrorBoundary enableReporting={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('"type":"error"'),
        });
      });
    });

    it('should not report errors when enableReporting is false', () => {
      render(
        <ErrorBoundary enableReporting={false}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should handle error reporting failures gracefully', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(
        new Error('Network error')
      );

      render(
        <ErrorBoundary enableReporting={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Should still show error UI even if reporting fails
      expect(screen.getByText('Application Error')).toBeInTheDocument();
    });
  });

  describe('Technical Details', () => {
    it('should show technical details when showDetails is true', () => {
      render(
        <ErrorBoundary showDetails={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Technical Details')).toBeInTheDocument();
    });

    it('should hide technical details when showDetails is false', () => {
      render(
        <ErrorBoundary showDetails={false}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.queryByText('Technical Details')).not.toBeInTheDocument();
    });

    it('should copy error details to clipboard', async () => {
      render(
        <ErrorBoundary showDetails={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Technical details should be visible
      expect(screen.getByText('Technical Details')).toBeInTheDocument();

      // Copy button should be visible
      const copyButton = screen.getByRole('button', { name: /copy details/i });
      expect(copyButton).toBeInTheDocument();

      // Test clipboard functionality
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(mockWriteText).toHaveBeenCalledWith(
          expect.stringContaining('"message":"Test error message"')
        );
      });
      expect(global.alert).toHaveBeenCalledWith(
        'Error details copied to clipboard'
      );
    });

    it('should handle clipboard copy failures', async () => {
      // Reset mocks
      jest.clearAllMocks();

      // Mock clipboard failure
      mockWriteText.mockRejectedValueOnce(new Error('Clipboard not available'));

      render(
        <ErrorBoundary showDetails={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const copyButton = screen.getByRole('button', { name: /copy details/i });
      fireEvent.click(copyButton);

      // Wait for the promise to resolve/reject
      await waitFor(() => {
        expect(mockWriteText).toHaveBeenCalled();
      });

      // Should not show success alert when clipboard fails
      expect(global.alert).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading hierarchy', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toHaveTextContent('Application Error');
    });

    it('should have proper button roles and labels', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(
        screen.getByRole('button', { name: /try again/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /refresh/i })
      ).toBeInTheDocument();
    });

    it('should have descriptive error information', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Test error message')).toBeInTheDocument();
      expect(screen.getByText(/If this problem persists/)).toBeInTheDocument();
    });
  });

  describe('Visual Design', () => {
    it('should have proper styling classes', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const errorContainer = screen
        .getByText('Application Error')
        .closest('div');
      expect(errorContainer).toHaveClass(
        'bg-white',
        'dark:bg-gray-800',
        'rounded-xl'
      );
    });

    it('should show error icon', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const errorIcon = document.querySelector('svg');
      expect(errorIcon).toBeInTheDocument();
      expect(errorIcon).toHaveClass('text-red-600', 'dark:text-red-400');
    });
  });
});

// Helper to create React component with useState
const React = require('react');
