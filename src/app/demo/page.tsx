'use client';

import { useState } from 'react';
import CharacterResult from '@/components/CharacterResult';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

const sampleResults: GrokCharacterAnalysis[] = [
  {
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
  },
  {
    character: {
      id: 'erlich_bachman',
      name: 'Erlich Bachman',
      confidence: 92,
    },
    explanation:
      'You match Erlich because of your grandiose posting style and entrepreneurial mindset, often making bold claims about disrupting industries.',
    traits: [
      {
        name: 'grandiose',
        score: 95,
        examples: [
          'Claiming to revolutionize entire industries',
          'Posting about being a visionary',
        ],
      },
      {
        name: 'charismatic',
        score: 85,
        examples: [
          'Engaging storytelling in tweets',
          'Building large follower base',
        ],
      },
      {
        name: 'entrepreneurial',
        score: 88,
        examples: ['Always pitching new ideas', 'Talking about disruption'],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'russ_hanneman',
        confidence: 75,
        reason: 'Similar flamboyant style but more business-focused',
      },
    ],
  },
  {
    character: {
      id: 'bertram_gilfoyle',
      name: 'Bertram Gilfoyle',
      confidence: 88,
    },
    explanation:
      'You match Gilfoyle because of your cynical worldview and technical expertise, often making sarcastic comments about technology trends.',
    traits: [
      {
        name: 'cynical',
        score: 95,
        examples: [
          'Mocking overhyped tech trends',
          'Predicting startup failures',
        ],
      },
      {
        name: 'technical',
        score: 92,
        examples: [
          'Deep technical discussions',
          'System architecture insights',
        ],
      },
      {
        name: 'sarcastic',
        score: 90,
        examples: ['Witty responses to tech news', 'Dry humor in replies'],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'richard_hendricks',
        confidence: 70,
        reason: 'Similar technical depth but more optimistic',
      },
    ],
  },
];

export default function DemoPage() {
  const [currentResult, setCurrentResult] = useState(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            CharacterResult Component Demo
          </h1>
          <p className="text-gray-600 mb-6">
            See how different Silicon Valley characters are displayed with
            smooth animations
          </p>

          <div className="flex justify-center gap-4 mb-8">
            {sampleResults.map((result, index) => (
              <button
                key={result.character.id}
                onClick={() => setCurrentResult(index)}
                className={`
                  px-4 py-2 rounded-lg font-medium transition-all duration-200
                  ${
                    currentResult === index
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-gray-50 shadow-sm'
                  }
                `}
              >
                {result.character.name}
              </button>
            ))}
          </div>
        </div>

        <CharacterResult
          key={currentResult} // Force re-render for animations
          result={sampleResults[currentResult]}
          onShare={() => alert('Share functionality triggered!')}
          onAnalyzeAnother={() => alert('Analyze another user!')}
        />
      </div>
    </div>
  );
}
