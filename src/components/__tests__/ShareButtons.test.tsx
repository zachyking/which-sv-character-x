import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ShareButtons from '../ShareButtons';
import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

// Mock window.open
const mockWindowOpen = jest.fn();
Object.defineProperty(window, 'open', {
  value: mockWindowOpen,
  writable: true,
});

// Mock navigator.clipboard
const mockClipboard = {
  writeText: jest.fn().mockResolvedValue(undefined),
};
Object.defineProperty(navigator, 'clipboard', {
  value: mockClipboard,
  writable: true,
});

// Mock navigator.share
const mockShare = jest.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, 'share', {
  value: mockShare,
  writable: true,
});

// Mock window.location
delete (window as any).location;
(window as any).location = {
  origin: 'https://test.com',
};

describe('ShareButtons', () => {
  const mockCharacterMatch: CharacterMatch = {
    character: {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      description: 'Founder of Pied Piper',
      personality: {
        traits: [],
        communicationStyle: 'analytical',
        humorType: [],
        technicalLevel: 95,
        confidence: 60,
        quirks: [],
      },
      appearance: {
        imageUrl: '/characters/richard.jpg',
        color: '#2563eb',
        icon: '💻',
        backgroundColor: '#dbeafe',
      },
      quotes: ["We're going to make the world a better place"],
      matchCriteria: {
        requiredTraits: [],
        preferredTraits: [],
        disqualifyingTraits: [],
        minConfidenceThreshold: 50,
        weightings: [],
      },
      popularity: 85,
    },
    confidence: 87,
    matchingTraits: [],
    explanation: 'You match Richard because you are analytical and technical.',
    alternativeMatches: [],
    matchMetadata: {
      totalTraitsCompared: 10,
      strongMatches: 5,
      weakMatches: 2,
      processingTimeMs: 1500,
      algorithm: 'weighted-similarity',
    },
  };

  const mockGrokAnalysis: GrokCharacterAnalysis = {
    character: {
      id: 'erlich_bachman',
      name: 'Erlich Bachman',
      confidence: 92,
    },
    explanation:
      'You match Erlich because you are confident and entrepreneurial.',
    traits: [
      {
        name: 'confidence',
        score: 95,
        examples: ['Example tweet about confidence'],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'russ_hanneman',
        confidence: 78,
        reason: 'Also very confident',
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders share buttons with CharacterMatch data', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      expect(screen.getByText('Share Your Result')).toBeInTheDocument();
      expect(
        screen.getByText("Let everyone know you're Richard Hendricks!")
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Share on Twitter')).toBeInTheDocument();
      expect(screen.getByLabelText('Share on Facebook')).toBeInTheDocument();
      expect(screen.getByLabelText('Share on LinkedIn')).toBeInTheDocument();
      expect(
        screen.getByLabelText('Copy share text to clipboard')
      ).toBeInTheDocument();
    });

    it('renders share buttons with GrokCharacterAnalysis data', () => {
      render(<ShareButtons result={mockGrokAnalysis} />);

      expect(
        screen.getByText("Let everyone know you're Erlich Bachman!")
      ).toBeInTheDocument();
    });

    it('renders native share button when navigator.share is available', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      expect(
        screen.getByLabelText("Share using device's native sharing")
      ).toBeInTheDocument();
    });

    it('does not render native share button when navigator.share is not available', () => {
      const originalShare = navigator.share;
      // @ts-ignore
      delete navigator.share;

      render(<ShareButtons result={mockCharacterMatch} />);

      expect(
        screen.queryByLabelText("Share using device's native sharing")
      ).not.toBeInTheDocument();

      // Restore
      Object.defineProperty(navigator, 'share', {
        value: originalShare,
        writable: true,
      });
    });

    it('displays share preview text', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      expect(screen.getByText('Share preview:')).toBeInTheDocument();
      expect(
        screen.getByText(/I'm Richard Hendricks from Silicon Valley!/)
      ).toBeInTheDocument();
    });

    it('includes username in share text when provided', () => {
      render(<ShareButtons result={mockCharacterMatch} username="testuser" />);

      const sharePreview = screen.getByText(
        /I'm Richard Hendricks from Silicon Valley!/
      );
      expect(sharePreview.textContent).toContain(
        'Find out which character you are at https://test.com'
      );
    });
  });

  describe('Share URL Generation', () => {
    it('generates correct Twitter share URL', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const twitterButton = screen.getByLabelText('Share on Twitter');
      fireEvent.click(twitterButton);

      expect(mockWindowOpen).toHaveBeenCalledWith(
        expect.stringContaining('https://twitter.com/intent/tweet?text='),
        '_blank',
        'width=600,height=400'
      );

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      expect(decodeURIComponent(calledUrl)).toContain(
        "I'm Richard Hendricks from Silicon Valley!"
      );
      expect(decodeURIComponent(calledUrl)).toContain('87% match');
      expect(decodeURIComponent(calledUrl)).toContain('#SiliconValley');
      expect(decodeURIComponent(calledUrl)).toContain('#CryptoTwitter');
    });

    it('generates correct Facebook share URL', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const facebookButton = screen.getByLabelText('Share on Facebook');
      fireEvent.click(facebookButton);

      expect(mockWindowOpen).toHaveBeenCalledWith(
        expect.stringContaining('https://www.facebook.com/sharer/sharer.php'),
        '_blank',
        'width=600,height=400'
      );

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      expect(decodeURIComponent(calledUrl)).toContain('Richard Hendricks');
      expect(decodeURIComponent(calledUrl)).toContain('87% match');
    });

    it('generates correct LinkedIn share URL', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const linkedinButton = screen.getByLabelText('Share on LinkedIn');
      fireEvent.click(linkedinButton);

      expect(mockWindowOpen).toHaveBeenCalledWith(
        expect.stringContaining(
          'https://www.linkedin.com/sharing/share-offsite/'
        ),
        '_blank',
        'width=600,height=400'
      );

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      expect(decodeURIComponent(calledUrl)).toContain('https://test.com');
    });

    it('includes username in Twitter share URL when provided', () => {
      render(<ShareButtons result={mockCharacterMatch} username="testuser" />);

      const twitterButton = screen.getByLabelText('Share on Twitter');
      fireEvent.click(twitterButton);

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      expect(decodeURIComponent(calledUrl)).toContain('(analyzed @testuser)');
    });
  });

  describe('Copy Functionality', () => {
    it('copies share text to clipboard', async () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const copyButton = screen.getByLabelText('Copy share text to clipboard');
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(mockClipboard.writeText).toHaveBeenCalledWith(
          expect.stringContaining("I'm Richard Hendricks from Silicon Valley!")
        );
      });
    });

    it('shows copied state after successful copy', async () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const copyButton = screen.getByLabelText('Copy share text to clipboard');
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(screen.getByText('Copied!')).toBeInTheDocument();
      });

      // Should reset after 2 seconds
      await waitFor(
        () => {
          expect(screen.getByText('Copy Link')).toBeInTheDocument();
        },
        { timeout: 2500 }
      );
    });

    it('handles clipboard write failure gracefully', async () => {
      mockClipboard.writeText.mockRejectedValueOnce(
        new Error('Clipboard failed')
      );

      render(<ShareButtons result={mockCharacterMatch} />);

      const copyButton = screen.getByLabelText('Copy share text to clipboard');
      fireEvent.click(copyButton);

      // Should not crash and should not show copied state
      await waitFor(() => {
        expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
      });
    });
  });

  describe('Native Share', () => {
    it('uses native share when available', async () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const nativeShareButton = screen.getByLabelText(
        "Share using device's native sharing"
      );
      fireEvent.click(nativeShareButton);

      await waitFor(() => {
        expect(mockShare).toHaveBeenCalledWith({
          title: "I'm Richard Hendricks from Silicon Valley!",
          text: expect.stringContaining(
            "I'm Richard Hendricks from Silicon Valley!"
          ),
          url: 'https://test.com',
        });
      });
    });

    it('falls back to copy when native share fails', async () => {
      mockShare.mockRejectedValueOnce(new Error('Share failed'));

      render(<ShareButtons result={mockCharacterMatch} />);

      const nativeShareButton = screen.getByLabelText(
        "Share using device's native sharing"
      );
      fireEvent.click(nativeShareButton);

      await waitFor(() => {
        expect(mockClipboard.writeText).toHaveBeenCalled();
      });
    });
  });

  describe('Character Name Mapping', () => {
    it('maps character IDs to correct names', () => {
      const testCases = [
        { id: 'richard_hendricks', expected: 'Richard Hendricks' },
        { id: 'erlich_bachman', expected: 'Erlich Bachman' },
        { id: 'bertram_gilfoyle', expected: 'Bertram Gilfoyle' },
        { id: 'dinesh_chugtai', expected: 'Dinesh Chugtai' },
        { id: 'jared_dunn', expected: 'Jared Dunn' },
        { id: 'gavin_belson', expected: 'Gavin Belson' },
        { id: 'peter_gregory', expected: 'Peter Gregory' },
        { id: 'laurie_bream', expected: 'Laurie Bream' },
        { id: 'russ_hanneman', expected: 'Russ Hanneman' },
        { id: 'monica_hall', expected: 'Monica Hall' },
        { id: 'big_head', expected: 'Nelson "Big Head" Bighetti' },
      ];

      testCases.forEach(({ id, expected }) => {
        const testResult = {
          ...mockGrokAnalysis,
          character: { ...mockGrokAnalysis.character, id: id as any },
        };

        const { rerender } = render(<ShareButtons result={testResult} />);
        expect(
          screen.getByText(`Let everyone know you're ${expected}!`)
        ).toBeInTheDocument();

        // Clean up for next iteration
        rerender(<div />);
      });
    });

    it('handles unknown character IDs gracefully', () => {
      const testResult = {
        ...mockGrokAnalysis,
        character: {
          ...mockGrokAnalysis.character,
          id: 'unknown_character' as any,
          name: 'Custom Character',
        },
      };

      render(<ShareButtons result={testResult} />);
      expect(
        screen.getByText("Let everyone know you're Custom Character!")
      ).toBeInTheDocument();
    });
  });

  describe('Callback Handling', () => {
    it('calls onShare callback when provided', () => {
      const mockOnShare = jest.fn();
      render(
        <ShareButtons result={mockCharacterMatch} onShare={mockOnShare} />
      );

      const twitterButton = screen.getByLabelText('Share on Twitter');
      fireEvent.click(twitterButton);

      expect(mockOnShare).toHaveBeenCalledWith('twitter');
    });

    it('calls onShare callback for all share methods', async () => {
      const mockOnShare = jest.fn();
      render(
        <ShareButtons result={mockCharacterMatch} onShare={mockOnShare} />
      );

      // Test all share buttons
      fireEvent.click(screen.getByLabelText('Share on Twitter'));
      expect(mockOnShare).toHaveBeenCalledWith('twitter');

      fireEvent.click(screen.getByLabelText('Share on Facebook'));
      expect(mockOnShare).toHaveBeenCalledWith('facebook');

      fireEvent.click(screen.getByLabelText('Share on LinkedIn'));
      expect(mockOnShare).toHaveBeenCalledWith('linkedin');

      fireEvent.click(screen.getByLabelText('Copy share text to clipboard'));
      expect(mockOnShare).toHaveBeenCalledWith('copy');

      fireEvent.click(
        screen.getByLabelText("Share using device's native sharing")
      );
      expect(mockOnShare).toHaveBeenCalledWith('native');

      expect(mockOnShare).toHaveBeenCalledTimes(5);
    });
  });

  describe('Share Text Generation', () => {
    it('generates engaging Twitter share text', () => {
      render(<ShareButtons result={mockCharacterMatch} username="testuser" />);

      const twitterButton = screen.getByLabelText('Share on Twitter');
      fireEvent.click(twitterButton);

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      const shareText = decodeURIComponent(calledUrl);

      expect(shareText).toContain(
        "🚀 I'm Richard Hendricks from Silicon Valley!"
      );
      expect(shareText).toContain('87% match');
      expect(shareText).toContain('(analyzed @testuser)');
      expect(shareText).toContain('Find out which character YOU are!');
      expect(shareText).toContain('#SiliconValley');
      expect(shareText).toContain('#CryptoTwitter');
      expect(shareText).toContain('#TechPersonality');
    });

    it('generates appropriate Facebook share text', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const facebookButton = screen.getByLabelText('Share on Facebook');
      fireEvent.click(facebookButton);

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      const shareText = decodeURIComponent(calledUrl);

      expect(shareText).toContain('Richard Hendricks from Silicon Valley');
      expect(shareText).toContain('87% match');
      expect(shareText).toContain(
        'You match Richard because you are analytical'
      );
      expect(shareText).toContain('Check out this fun personality matcher');
    });

    it('truncates long explanations in Facebook share text', () => {
      const longExplanationResult = {
        ...mockCharacterMatch,
        explanation:
          'This is a very long explanation that should be truncated because it exceeds the reasonable length for social media sharing and we want to keep the share text concise and engaging.',
      };

      render(<ShareButtons result={longExplanationResult} />);

      const facebookButton = screen.getByLabelText('Share on Facebook');
      fireEvent.click(facebookButton);

      const calledUrl = mockWindowOpen.mock.calls[0][0];
      const shareText = decodeURIComponent(calledUrl);

      expect(shareText).toContain('...');
      expect(shareText.length).toBeLessThan(500); // Reasonable length check
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels for all buttons', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      expect(screen.getByLabelText('Share on Twitter')).toBeInTheDocument();
      expect(screen.getByLabelText('Share on Facebook')).toBeInTheDocument();
      expect(screen.getByLabelText('Share on LinkedIn')).toBeInTheDocument();
      expect(
        screen.getByLabelText('Copy share text to clipboard')
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText("Share using device's native sharing")
      ).toBeInTheDocument();
    });

    it('supports keyboard navigation', () => {
      render(<ShareButtons result={mockCharacterMatch} />);

      const twitterButton = screen.getByLabelText('Share on Twitter');
      twitterButton.focus();
      expect(document.activeElement).toBe(twitterButton);

      // Test that buttons are focusable
      const allButtons = screen.getAllByRole('button');
      allButtons.forEach((button) => {
        expect(button).toHaveAttribute('tabIndex', '0');
      });
    });
  });

  describe('Error Handling', () => {
    it('handles window.open failure gracefully', () => {
      mockWindowOpen.mockImplementationOnce(() => {
        throw new Error('Popup blocked');
      });

      render(<ShareButtons result={mockCharacterMatch} />);

      const twitterButton = screen.getByLabelText('Share on Twitter');

      // Should not crash
      expect(() => fireEvent.click(twitterButton)).not.toThrow();
    });

    it('falls back to copy when share methods fail', async () => {
      // Mock all share methods to fail
      mockWindowOpen.mockImplementationOnce(() => {
        throw new Error('Failed');
      });

      render(<ShareButtons result={mockCharacterMatch} />);

      const twitterButton = screen.getByLabelText('Share on Twitter');
      fireEvent.click(twitterButton);

      // Should fall back to clipboard
      await waitFor(() => {
        expect(mockClipboard.writeText).toHaveBeenCalled();
      });
    });
  });
});
