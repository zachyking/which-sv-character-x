import { render, screen, fireEvent } from '@testing-library/react';
import ShareButtons from '../ShareButtons';
import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

// Simple integration test without complex mocking
describe('ShareButtons Integration', () => {
  const mockGrokResult: GrokCharacterAnalysis = {
    character: {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      confidence: 85,
    },
    explanation: 'You match Richard because you are analytical and technical.',
    traits: [
      {
        name: 'analytical',
        score: 95,
        examples: ['Tweet about debugging'],
      },
    ],
    alternativeMatches: [],
  };

  it('renders and handles basic interactions', () => {
    const mockOnShare = jest.fn();

    render(
      <ShareButtons
        result={mockGrokResult}
        username="testuser"
        onShare={mockOnShare}
      />
    );

    // Check that component renders
    expect(screen.getByText('Share Your Result')).toBeInTheDocument();
    expect(
      screen.getByText("Let everyone know you're Richard Hendricks!")
    ).toBeInTheDocument();

    // Check that share buttons are present
    expect(screen.getByLabelText('Share on Twitter')).toBeInTheDocument();
    expect(screen.getByLabelText('Share on Facebook')).toBeInTheDocument();
    expect(screen.getByLabelText('Share on LinkedIn')).toBeInTheDocument();

    // Check that share preview is shown
    expect(screen.getByText('Share preview:')).toBeInTheDocument();
    expect(
      screen.getByText(/I'm Richard Hendricks from Silicon Valley!/)
    ).toBeInTheDocument();
  });

  it('generates appropriate share text for different characters', () => {
    const erlicResult: GrokCharacterAnalysis = {
      character: {
        id: 'erlich_bachman',
        name: 'Erlich Bachman',
        confidence: 92,
      },
      explanation:
        'You match Erlich because you are confident and entrepreneurial.',
      traits: [],
      alternativeMatches: [],
    };

    render(<ShareButtons result={erlicResult} />);

    expect(
      screen.getByText("Let everyone know you're Erlich Bachman!")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/I'm Erlich Bachman from Silicon Valley!/)
    ).toBeInTheDocument();
  });

  it('handles username in share text', () => {
    render(<ShareButtons result={mockGrokResult} username="cryptodev" />);

    // The share preview should be visible
    const sharePreview = screen.getByText(
      /I'm Richard Hendricks from Silicon Valley!/
    );
    expect(sharePreview).toBeInTheDocument();
  });

  it('works with CharacterMatch data structure', () => {
    const characterMatch: CharacterMatch = {
      character: {
        id: 'jared_dunn',
        name: 'Jared Dunn',
        description: 'Loyal assistant',
        personality: {
          traits: [],
          communicationStyle: 'supportive',
          humorType: [],
          technicalLevel: 70,
          confidence: 80,
          quirks: [],
        },
        appearance: {
          imageUrl: '/characters/jared.jpg',
          color: '#059669',
          icon: '😊',
          backgroundColor: '#d1fae5',
        },
        quotes: ["I want you to know that I'm here for you."],
        matchCriteria: {
          requiredTraits: [],
          preferredTraits: [],
          disqualifyingTraits: [],
          minConfidenceThreshold: 60,
          weightings: [],
        },
        popularity: 75,
      },
      confidence: 88,
      matchingTraits: [],
      explanation: 'You match Jared because you are supportive and loyal.',
      alternativeMatches: [],
      matchMetadata: {
        totalTraitsCompared: 8,
        strongMatches: 4,
        weakMatches: 1,
        processingTimeMs: 1200,
        algorithm: 'weighted-similarity',
      },
    };

    render(<ShareButtons result={characterMatch} />);

    expect(
      screen.getByText("Let everyone know you're Jared Dunn!")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/I'm Jared Dunn from Silicon Valley!/)
    ).toBeInTheDocument();
  });
});
