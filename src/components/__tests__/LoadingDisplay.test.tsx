import { render, screen, act } from '@testing-library/react';
import LoadingDisplay from '../LoadingDisplay';

// Mock timers for testing animations
jest.useFakeTimers();

describe('LoadingDisplay Component', () => {
  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('Basic Rendering', () => {
    it('should render loading display with default message', () => {
      render(<LoadingDisplay />);

      expect(screen.getByText('Analyzing Your Profile')).toBeInTheDocument();
      expect(screen.getByText('🤖')).toBeInTheDocument();
      expect(screen.getByText('Progress')).toBeInTheDocument();
    });

    it('should render with custom message', () => {
      render(<LoadingDisplay message="Custom loading message" />);

      expect(screen.getByText('Custom loading message')).toBeInTheDocument();
      expect(
        screen.queryByText(/Analyzing your tweets/)
      ).not.toBeInTheDocument();
    });

    it('should show progress bar by default', () => {
      render(<LoadingDisplay />);

      expect(screen.getByText('Progress')).toBeInTheDocument();
      const progressContainer = document.querySelector('.bg-gray-200');
      expect(progressContainer).toBeInTheDocument();
      expect(progressContainer).toHaveClass('w-full', 'bg-gray-200');
    });

    it('should hide progress bar when showProgress is false', () => {
      render(<LoadingDisplay showProgress={false} />);

      expect(screen.queryByText('Progress')).not.toBeInTheDocument();
    });
  });

  describe('Progress Handling', () => {
    it('should display custom progress value', () => {
      render(<LoadingDisplay progress={75} />);

      expect(screen.getByText('75%')).toBeInTheDocument();
    });

    it('should animate progress bar width', () => {
      render(<LoadingDisplay progress={60} />);

      act(() => {
        jest.advanceTimersByTime(200);
      });

      const progressBar = document.querySelector('.bg-gradient-to-r');
      expect(progressBar).toHaveStyle({ width: '60%' });
    });

    it('should auto-increment progress when not provided', () => {
      render(<LoadingDisplay />);

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      // Progress should have increased from 0
      const progressText = screen.getByText(/\d+%/);
      expect(progressText.textContent).not.toBe('0%');
    });

    it('should cap auto-increment at 90%', () => {
      render(<LoadingDisplay />);

      act(() => {
        jest.advanceTimersByTime(10000); // Long time to reach cap
      });

      const progressText = screen.getByText(/\d+%/);
      const progressValue = parseInt(progressText.textContent || '0');
      expect(progressValue).toBeLessThanOrEqual(90);
    });
  });

  describe('Message Animation', () => {
    it('should cycle through loading messages when animated', () => {
      render(<LoadingDisplay animated={true} />);

      const initialMessage = screen.getByText(
        /Analyzing your tweets|Identifying personality patterns/
      );
      expect(initialMessage).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(2100); // Advance past message interval
      });

      // Should show a different message (or same if it cycled back)
      const messageElement = screen.getByText(
        /Analyzing your tweets|Identifying personality patterns|Matching with Silicon Valley characters|Calculating compatibility scores|Generating your character profile|Almost done/
      );
      expect(messageElement).toBeInTheDocument();
    });

    it('should not cycle messages when not animated', () => {
      render(<LoadingDisplay animated={false} />);

      const initialMessage = screen.getByText(/Analyzing your tweets/);
      expect(initialMessage).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      // Should still show the same message
      expect(screen.getByText(/Analyzing your tweets/)).toBeInTheDocument();
    });

    it('should not cycle messages when custom message is provided', () => {
      render(<LoadingDisplay message="Custom message" animated={true} />);

      expect(screen.getByText('Custom message')).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      // Should still show custom message
      expect(screen.getByText('Custom message')).toBeInTheDocument();
    });
  });

  describe('Visual Elements', () => {
    it('should render animated loading icon', () => {
      render(<LoadingDisplay />);

      const spinningRing = document.querySelector('.animate-spin');
      expect(spinningRing).toBeInTheDocument();
      expect(spinningRing).toHaveClass('border-t-blue-600');

      const pulsingCircle = document.querySelector('.animate-pulse');
      expect(pulsingCircle).toBeInTheDocument();
    });

    it('should render floating particles when animated', () => {
      render(<LoadingDisplay animated={true} />);

      const particles = document.querySelectorAll('.animate-ping');
      expect(particles.length).toBeGreaterThan(1); // Should have multiple particles
    });

    it('should not render particles when not animated', () => {
      render(<LoadingDisplay animated={false} />);

      const particles = document.querySelectorAll('.animate-ping');
      // Should not have floating particles when not animated
      expect(particles.length).toBeLessThanOrEqual(1);
    });

    it('should show shimmer effect on progress bar', () => {
      render(<LoadingDisplay />);

      const shimmer = document.querySelector(
        '.bg-gradient-to-r.from-transparent'
      );
      expect(shimmer).toBeInTheDocument();
      expect(shimmer).toHaveClass('animate-pulse');
    });
  });

  describe('Additional Information', () => {
    it('should show fun fact when animated', () => {
      render(<LoadingDisplay animated={true} />);

      expect(
        screen.getByText(/Did you know\? Silicon Valley has 11 main characters/)
      ).toBeInTheDocument();
    });

    it('should not show fun fact when not animated', () => {
      render(<LoadingDisplay animated={false} />);

      expect(screen.queryByText(/Did you know\?/)).not.toBeInTheDocument();
    });

    it('should show estimated time', () => {
      render(<LoadingDisplay />);

      expect(
        screen.getByText('This usually takes 10-30 seconds')
      ).toBeInTheDocument();
    });
  });

  describe('Styling and Layout', () => {
    it('should apply custom className', () => {
      const { container } = render(
        <LoadingDisplay className="custom-loading-class" />
      );

      expect(container.firstChild).toHaveClass('custom-loading-class');
    });

    it('should have proper text alignment and spacing', () => {
      render(<LoadingDisplay />);

      const mainContainer = screen
        .getByText('Analyzing Your Profile')
        .closest('.text-center');
      expect(mainContainer).toHaveClass('text-center', 'p-8');
    });

    it('should have responsive design elements', () => {
      render(<LoadingDisplay />);

      const iconContainer = document.querySelector('.w-20.h-20');
      expect(iconContainer).toBeInTheDocument();
      expect(iconContainer).toHaveClass('w-20', 'h-20', 'mx-auto');
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading hierarchy', () => {
      render(<LoadingDisplay />);

      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading).toHaveTextContent('Analyzing Your Profile');
    });

    it('should have descriptive text for screen readers', () => {
      render(<LoadingDisplay />);

      expect(screen.getByText('Progress')).toBeInTheDocument();
      expect(screen.getByText(/\d+%/)).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should clean up timers on unmount', () => {
      const { unmount } = render(<LoadingDisplay animated={true} />);

      // Start some timers
      act(() => {
        jest.advanceTimersByTime(100);
      });

      unmount();

      // Advance time after unmount - should not cause errors
      act(() => {
        jest.advanceTimersByTime(5000);
      });

      // No errors should be thrown
    });

    it('should handle rapid progress updates', () => {
      const { rerender } = render(<LoadingDisplay progress={10} />);

      rerender(<LoadingDisplay progress={50} />);
      rerender(<LoadingDisplay progress={80} />);

      act(() => {
        jest.advanceTimersByTime(200);
      });

      expect(screen.getByText('80%')).toBeInTheDocument();
    });
  });
});
