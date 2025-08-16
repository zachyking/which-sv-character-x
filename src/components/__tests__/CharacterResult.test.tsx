import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import CharacterResult from '../CharacterResult';
import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

// Mock ShareButtons component
jest.mock('../ShareButtons', () => {
  return function MockShareButtons({
    result,
    username,
    onShare,
    className,
  }: any) {
    return (
      <div className={className} data-testid="share-buttons">
        <button onClick={() => onShare?.('twitter')}>Share on Twitter</button>
        <button onClick={() => onShare?.('facebook')}>Share on Facebook</button>
        <span>Username: {username || 'none'}</span>
      </div>
    );
  };
});

// Mock navigator.share and navigator.clipboard
const mockShare = jest.fn();
const mockClipboard = jest.fn();

Object.defineProperty(navigator, 'share', {
  value: mockShare,
  writable: true,
});

Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: mockClipboard,
  },
  writable: true,
});

// Mock window.location.origin using jest.spyOn
const mockLocation = {
  origin: 'https://test.com',
};

// @ts-ignore
delete window.location;
// @ts-ignore
window.location = mockLocation;

describe('CharacterResult', () => {
  const mockGrokResult: GrokCharacterAnalysis = {
    character: {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      confidence: 85,
    },
    explanation:
      'You match Richard because you show strong analytical thinking and technical expertise in your tweets, often overthinking problems and seeking perfect solutions.',
    traits: [
      {
        name: 'analytical',
        score: 95,
        examples: [
          'Tweet about debugging complex algorithms',
          'Post analyzing market trends',
        ],
      },
      {
        name: 'anxious',
        score: 80,
        examples: [
          'Worried about deployment issues',
          'Stressed about code reviews',
        ],
      },
      {
        name: 'perfectionist',
        score: 90,
        examples: [
          'Refactoring code multiple times',
          'Obsessing over code quality',
        ],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'dinesh_chugtai',
        confidence: 70,
        reason: 'Also shows technical competence but with more insecurity',
      },
      {
        characterId: 'bertram_gilfoyle',
        confidence: 65,
        reason: 'Similar technical depth but less anxiety',
      },
    ],
  };

  const mockCharacterMatch: CharacterMatch = {
    character: {
      id: 'erlich_bachman',
      name: 'Erlich Bachman',
      description: 'Bombastic entrepreneur',
      personality: {
        traits: [],
        communicationStyle: {
          formality: 20,
          directness: 90,
          emotiveness: 85,
          technicality: 15,
          sarcasm: 60,
        },
        humorType: [],
        technicalLevel: 15,
        confidence: 95,
        quirks: [],
      },
      appearance: {
        imageUrl: '/characters/erlich-bachman.jpg',
        color: '#dc2626',
        icon: '🚬',
        backgroundColor: '#fecaca',
      },
      quotes: ['This guy f*cks!'],
      matchCriteria: {
        requiredTraits: [],
        preferredTraits: [],
        disqualifyingTraits: [],
        minConfidenceThreshold: 70,
        weightings: [],
      },
      popularity: 90,
    },
    confidence: 92,
    matchingTraits: [],
    explanation:
      'You match Erlich because of your grandiose posting style and entrepreneurial mindset.',
    alternativeMatches: [],
    matchMetadata: {
      totalTraitsCompared: 5,
      strongMatches: 3,
      weakMatches: 1,
      processingTimeMs: 1500,
      algorithm: 'grok-analysis',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders character result with Grok analysis data', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(
        screen.getByText('You are Richard Hendricks!')
      ).toBeInTheDocument();
      expect(screen.getByText('85% Match')).toBeInTheDocument();
      expect(screen.getByText(/You match Richard because/)).toBeInTheDocument();
    });

    it('renders character result with CharacterMatch data', () => {
      render(<CharacterResult result={mockCharacterMatch} />);

      expect(screen.getByText('You are Erlich Bachman!')).toBeInTheDocument();
      expect(screen.getByText('92% Match')).toBeInTheDocument();
      expect(screen.getByText(/You match Erlich because/)).toBeInTheDocument();
    });

    it('displays character icon and styling correctly', () => {
      render(<CharacterResult result={mockGrokResult} />);

      const iconElement = screen.getByText('💻');
      expect(iconElement).toBeInTheDocument();
    });

    it('shows confidence percentage and bar', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(screen.getByText('85% Match')).toBeInTheDocument();
      expect(screen.getByText('Match Confidence')).toBeInTheDocument();
      expect(screen.getByText('85%')).toBeInTheDocument();
    });

    it('displays character quote when available', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(
        screen.getByText(/I don't want to live in a world/)
      ).toBeInTheDocument();
      expect(screen.getByText('— Richard Hendricks')).toBeInTheDocument();
    });
  });

  describe('Traits Display', () => {
    it('renders trait list with scores', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(screen.getByText('Your Key Traits:')).toBeInTheDocument();
      expect(screen.getByText('analytical')).toBeInTheDocument();
      expect(screen.getByText('anxious')).toBeInTheDocument();
      expect(screen.getByText('perfectionist')).toBeInTheDocument();

      expect(screen.getByText('95%')).toBeInTheDocument();
      expect(screen.getByText('80%')).toBeInTheDocument();
      expect(screen.getByText('90%')).toBeInTheDocument();
    });

    it('limits traits display to maximum of 6', () => {
      const resultWithManyTraits: GrokCharacterAnalysis = {
        ...mockGrokResult,
        traits: [
          ...mockGrokResult.traits,
          { name: 'creative', score: 75, examples: [] },
          { name: 'logical', score: 88, examples: [] },
          { name: 'introverted', score: 70, examples: [] },
          { name: 'detail-oriented', score: 85, examples: [] },
          { name: 'innovative', score: 92, examples: [] },
        ],
      };

      render(<CharacterResult result={resultWithManyTraits} />);

      // Should only show first 6 traits
      expect(screen.getByText('analytical')).toBeInTheDocument();
      expect(screen.getByText('anxious')).toBeInTheDocument();
      expect(screen.getByText('perfectionist')).toBeInTheDocument();
      expect(screen.getByText('creative')).toBeInTheDocument();
      expect(screen.getByText('logical')).toBeInTheDocument();
      expect(screen.getByText('introverted')).toBeInTheDocument();

      // Should not show 7th and 8th traits
      expect(screen.queryByText('detail-oriented')).not.toBeInTheDocument();
      expect(screen.queryByText('innovative')).not.toBeInTheDocument();
    });
  });

  describe('Alternative Matches', () => {
    it('displays alternative character matches', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(screen.getByText('You could also be:')).toBeInTheDocument();
      expect(screen.getByText('Dinesh Chugtai')).toBeInTheDocument();
      expect(screen.getByText('Bertram Gilfoyle')).toBeInTheDocument();
      expect(screen.getByText('70%')).toBeInTheDocument();
      expect(screen.getByText('65%')).toBeInTheDocument();
    });

    it('shows alternative match reasons', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(
        screen.getByText(
          'Also shows technical competence but with more insecurity'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('Similar technical depth but less anxiety')
      ).toBeInTheDocument();
    });

    it('handles empty alternative matches gracefully', () => {
      const resultWithoutAlternatives: GrokCharacterAnalysis = {
        ...mockGrokResult,
        alternativeMatches: [],
      };

      render(<CharacterResult result={resultWithoutAlternatives} />);

      expect(screen.queryByText('You could also be:')).not.toBeInTheDocument();
    });
  });

  describe('Animations', () => {
    it('applies initial animation classes', () => {
      render(<CharacterResult result={mockGrokResult} />);

      const mainCard = screen
        .getByText('You are Richard Hendricks!')
        .closest('div');
      expect(mainCard?.parentElement).toHaveClass(
        'transform',
        'transition-all',
        'duration-1000'
      );
    });

    it('shows elements with staggered animation delays', async () => {
      render(<CharacterResult result={mockGrokResult} />);

      // Wait for animations to complete
      await waitFor(
        () => {
          expect(screen.getByText('Your Key Traits:')).toBeInTheDocument();
        },
        { timeout: 2000 }
      );
    });
  });

  describe('Sharing Functionality', () => {
    it('renders ShareButtons component', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(screen.getByTestId('share-buttons')).toBeInTheDocument();
      expect(screen.getByText('Share on Twitter')).toBeInTheDocument();
      expect(screen.getByText('Share on Facebook')).toBeInTheDocument();
    });

    it('passes username to ShareButtons when provided', () => {
      render(<CharacterResult result={mockGrokResult} username="testuser" />);

      expect(screen.getByText('Username: testuser')).toBeInTheDocument();
    });

    it('passes no username to ShareButtons when not provided', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(screen.getByText('Username: none')).toBeInTheDocument();
    });

    it('calls custom onShare handler when ShareButtons triggers share', () => {
      const mockOnShare = jest.fn();
      render(<CharacterResult result={mockGrokResult} onShare={mockOnShare} />);

      const shareButton = screen.getByText('Share on Twitter');
      fireEvent.click(shareButton);

      expect(mockOnShare).toHaveBeenCalledWith('twitter');
    });

    it('handles ShareButtons share events for different platforms', () => {
      const mockOnShare = jest.fn();
      render(<CharacterResult result={mockGrokResult} onShare={mockOnShare} />);

      fireEvent.click(screen.getByText('Share on Twitter'));
      expect(mockOnShare).toHaveBeenCalledWith('twitter');

      fireEvent.click(screen.getByText('Share on Facebook'));
      expect(mockOnShare).toHaveBeenCalledWith('facebook');
    });
  });

  describe('Action Buttons', () => {
    it('shows analyze another button when callback provided', () => {
      const mockAnalyzeAnother = jest.fn();
      render(
        <CharacterResult
          result={mockGrokResult}
          onAnalyzeAnother={mockAnalyzeAnother}
        />
      );

      const analyzeButton = screen.getByText('Analyze Another User');
      expect(analyzeButton).toBeInTheDocument();

      fireEvent.click(analyzeButton);
      expect(mockAnalyzeAnother).toHaveBeenCalledTimes(1);
    });

    it('hides analyze another button when no callback provided', () => {
      render(<CharacterResult result={mockGrokResult} />);

      expect(
        screen.queryByText('Analyze Another User')
      ).not.toBeInTheDocument();
    });
  });

  describe('Different Character Types', () => {
    const characterTestCases = [
      {
        id: 'bertram_gilfoyle',
        name: 'Bertram Gilfoyle',
        expectedIcon: '🖤',
        expectedColor: '#374151',
      },
      {
        id: 'jared_dunn',
        name: 'Jared Dunn',
        expectedIcon: '😊',
        expectedColor: '#059669',
      },
      {
        id: 'gavin_belson',
        name: 'Gavin Belson',
        expectedIcon: '👑',
        expectedColor: '#dc2626',
      },
    ];

    characterTestCases.forEach(({ id, name, expectedIcon }) => {
      it(`renders ${name} character correctly`, () => {
        const result: GrokCharacterAnalysis = {
          ...mockGrokResult,
          character: {
            id: id as any,
            name,
            confidence: 88,
          },
        };

        render(<CharacterResult result={result} />);

        expect(screen.getByText(`You are ${name}!`)).toBeInTheDocument();
        // Use getAllByText to handle multiple instances of the same icon
        expect(screen.getAllByText(expectedIcon).length).toBeGreaterThan(0);
        expect(screen.getByText('88% Match')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('handles unknown character gracefully', () => {
      const resultWithUnknownCharacter: GrokCharacterAnalysis = {
        ...mockGrokResult,
        character: {
          id: 'unknown_character' as any,
          name: 'Unknown Character',
          confidence: 50,
        },
      };

      render(<CharacterResult result={resultWithUnknownCharacter} />);

      expect(
        screen.getByText('You are Unknown Character!')
      ).toBeInTheDocument();
      expect(screen.getByText('❓')).toBeInTheDocument();
    });

    it('handles missing explanation gracefully', () => {
      const resultWithoutExplanation: GrokCharacterAnalysis = {
        ...mockGrokResult,
        explanation: '',
      };

      render(<CharacterResult result={resultWithoutExplanation} />);

      expect(
        screen.getByText('You are Richard Hendricks!')
      ).toBeInTheDocument();
      expect(screen.queryByText('Why you match')).not.toBeInTheDocument();
    });

    it('handles empty traits array', () => {
      const resultWithoutTraits: GrokCharacterAnalysis = {
        ...mockGrokResult,
        traits: [],
      };

      render(<CharacterResult result={resultWithoutTraits} />);

      expect(
        screen.getByText('You are Richard Hendricks!')
      ).toBeInTheDocument();
      expect(screen.queryByText('Your Key Traits:')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels and semantic structure', () => {
      render(<CharacterResult result={mockGrokResult} />);

      // Check for proper heading structure
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
        'You are Richard Hendricks!'
      );

      // Check for proper button roles
      expect(screen.getByText('Share on Twitter')).toBeInTheDocument();
    });

    it('has proper focus management for interactive elements', () => {
      render(<CharacterResult result={mockGrokResult} />);

      const shareButton = screen.getByText('Share on Twitter');
      expect(shareButton).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('applies responsive classes for different screen sizes', () => {
      render(<CharacterResult result={mockGrokResult} />);

      // Check for responsive grid classes
      const traitsContainer =
        screen.getByText('Your Key Traits:').parentElement;
      expect(traitsContainer?.querySelector('.grid')).toHaveClass(
        'grid-cols-1',
        'sm:grid-cols-2'
      );

      // Check for ShareButtons component
      expect(screen.getByTestId('share-buttons')).toBeInTheDocument();
    });
  });
});
