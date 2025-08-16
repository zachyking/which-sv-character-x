import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorDisplay from '../ErrorDisplay';

describe('ErrorDisplay Component', () => {
  const mockOnRetry = jest.fn();
  const mockOnDismiss = jest.fn();

  beforeEach(() => {
    mockOnRetry.mockClear();
    mockOnDismiss.mockClear();
  });

  describe('Error Categorization', () => {
    it('should categorize rate limit errors correctly', () => {
      render(
        <ErrorDisplay
          error="Rate limit exceeded. Too many requests."
          onRetry={mockOnRetry}
        />
      );

      expect(screen.getByText('Rate Limit Exceeded')).toBeInTheDocument();
      expect(screen.getByText(/Too many requests/)).toBeInTheDocument();
      expect(screen.getByText('⏱️')).toBeInTheDocument();
      expect(
        screen.getByText(/Wait 1-2 minutes before retrying/)
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /try again/i })
      ).toBeInTheDocument();
    });

    it('should categorize API authentication errors correctly', () => {
      render(
        <ErrorDisplay
          error="Unauthorized - API key invalid"
          onRetry={mockOnRetry}
        />
      );

      expect(
        screen.getByText('Service Configuration Error')
      ).toBeInTheDocument();
      expect(
        screen.getByText(/issue with our AI service configuration/)
      ).toBeInTheDocument();
      expect(screen.getByText('🔑')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /try again/i })
      ).not.toBeInTheDocument();
    });

    it('should categorize user not found errors correctly', () => {
      render(
        <ErrorDisplay
          error="User not found or account is private"
          onRetry={mockOnRetry}
        />
      );

      expect(screen.getByText('User Not Found')).toBeInTheDocument();
      expect(
        screen.getByText(/account was not found or is private/)
      ).toBeInTheDocument();
      expect(screen.getByText('🔒')).toBeInTheDocument();
      expect(
        screen.getByText(/Make sure the username is correct/)
      ).toBeInTheDocument();
    });

    it('should categorize network errors correctly', () => {
      render(
        <ErrorDisplay
          error="Network error - connection failed"
          onRetry={mockOnRetry}
        />
      );

      expect(screen.getByText('Connection Error')).toBeInTheDocument();
      expect(
        screen.getByText(/Unable to connect to our analysis service/)
      ).toBeInTheDocument();
      expect(screen.getByText('🌐')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /try again/i })
      ).toBeInTheDocument();
    });

    it('should categorize Grok API errors correctly', () => {
      render(
        <ErrorDisplay
          error="Grok analysis service temporarily unavailable"
          onRetry={mockOnRetry}
        />
      );

      expect(screen.getByText('Analysis Service Error')).toBeInTheDocument();
      expect(
        screen.getByText(/AI analysis service is temporarily unavailable/)
      ).toBeInTheDocument();
      expect(screen.getByText('🤖')).toBeInTheDocument();
    });

    it('should handle generic errors', () => {
      render(
        <ErrorDisplay
          error="Something unexpected happened"
          onRetry={mockOnRetry}
        />
      );

      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
      expect(
        screen.getByText('Something unexpected happened')
      ).toBeInTheDocument();
      expect(screen.getByText('❗')).toBeInTheDocument();
    });
  });

  describe('Error Object Handling', () => {
    it('should handle Error objects', () => {
      const error = new Error('Test error message');
      render(<ErrorDisplay error={error} onRetry={mockOnRetry} />);

      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });

    it('should handle null errors', () => {
      const { container } = render(
        <ErrorDisplay error={null} onRetry={mockOnRetry} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe('Variants', () => {
    it('should render inline variant by default', () => {
      render(<ErrorDisplay error="Test error" />);

      const errorContainer = document.querySelector('.p-6');
      expect(errorContainer).toBeInTheDocument();
      expect(errorContainer).toHaveClass('p-6');
      expect(errorContainer).not.toHaveClass('fixed');
    });

    it('should render modal variant', () => {
      render(<ErrorDisplay error="Test error" variant="modal" />);

      const modalOverlay = document.querySelector('.fixed.inset-0');
      expect(modalOverlay).toBeInTheDocument();
      expect(modalOverlay).toHaveClass(
        'fixed',
        'inset-0',
        'bg-black',
        'bg-opacity-50'
      );
    });

    it('should render banner variant', () => {
      render(<ErrorDisplay error="Test error" variant="banner" />);

      const bannerContainer = document.querySelector('.p-4.mb-4');
      expect(bannerContainer).toBeInTheDocument();
      expect(bannerContainer).toHaveClass('p-4', 'mb-4');
    });
  });

  describe('User Interactions', () => {
    it('should call onRetry when retry button is clicked', async () => {
      const user = userEvent.setup();
      render(<ErrorDisplay error="Network error" onRetry={mockOnRetry} />);

      const retryButton = screen.getByRole('button', { name: /try again/i });
      await user.click(retryButton);

      expect(mockOnRetry).toHaveBeenCalledTimes(1);
    });

    it('should call onDismiss when dismiss button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ErrorDisplay
          error="Test error"
          onDismiss={mockOnDismiss}
          variant="banner"
        />
      );

      const dismissButton = screen.getByRole('button', { name: '' }); // X button
      await user.click(dismissButton);

      expect(mockOnDismiss).toHaveBeenCalledTimes(1);
    });

    it('should hide component when dismissed internally', async () => {
      const user = userEvent.setup();
      render(<ErrorDisplay error="Test error" variant="banner" />);

      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();

      const dismissButton = screen.getByRole('button', { name: '' }); // X button
      await user.click(dismissButton);

      expect(
        screen.queryByText('Something Went Wrong')
      ).not.toBeInTheDocument();
    });

    it('should refresh page when refresh button is clicked', () => {
      // Mock window.location.reload
      const mockReload = jest.fn();
      delete (window as any).location;
      (window as any).location = { reload: mockReload };

      render(<ErrorDisplay error="Test error" />);

      const refreshButton = screen.getByRole('button', {
        name: /refresh page/i,
      });
      fireEvent.click(refreshButton);

      expect(mockReload).toHaveBeenCalledTimes(1);
    });
  });

  describe('Suggestions Display', () => {
    it('should show suggestions for retryable errors', () => {
      render(
        <ErrorDisplay error="Rate limit exceeded" onRetry={mockOnRetry} />
      );

      expect(screen.getByText('What you can try:')).toBeInTheDocument();
      expect(
        screen.getByText(/Wait 1-2 minutes before retrying/)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Popular accounts may have longer wait times/)
      ).toBeInTheDocument();
    });

    it('should not show suggestions in compact mode', () => {
      render(<ErrorDisplay error="Rate limit exceeded" variant="banner" />);

      expect(screen.queryByText('What you can try:')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper button roles and labels', () => {
      render(
        <ErrorDisplay
          error="Network error"
          onRetry={mockOnRetry}
          onDismiss={mockOnDismiss}
          variant="modal"
        />
      );

      expect(
        screen.getByRole('button', { name: /try again/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /refresh page/i })
      ).toBeInTheDocument();
    });

    it('should have proper semantic structure', () => {
      render(<ErrorDisplay error="Test error" />);

      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading).toHaveTextContent('Something Went Wrong');
    });
  });

  describe('Custom Styling', () => {
    it('should apply custom className', () => {
      const { container } = render(
        <ErrorDisplay error="Test error" className="custom-error-class" />
      );

      expect(container.firstChild).toHaveClass('custom-error-class');
    });

    it('should apply error-specific styling', () => {
      render(<ErrorDisplay error="Rate limit exceeded" />);

      const container = document.querySelector('[style*="backgroundColor"]');
      expect(container).toBeInTheDocument();
    });
  });
});
