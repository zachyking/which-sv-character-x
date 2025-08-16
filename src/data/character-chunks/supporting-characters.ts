/**
 * Supporting Silicon Valley characters chunk
 * Contains Big Head and other supporting characters
 */

import { SiliconValleyCharacter, CharacterType } from '../../types/character';
import { HumorType } from '../../types/personality';

export const SUPPORTING_CHARACTERS: Record<string, SiliconValleyCharacter> = {
  [CharacterType.BIG_HEAD]: {
    id: CharacterType.BIG_HEAD,
    name: 'Nelson "Big Head" Bighetti',
    description:
      'Accidentally successful programmer who fails upward through sheer luck. Well-meaning but completely oblivious to his own incompetence.',
    personality: {
      traits: [
        {
          name: 'oblivious',
          score: 95,
          description: 'Completely unaware',
          examples: [],
        },
        {
          name: 'lucky',
          score: 90,
          description: 'Things work out somehow',
          examples: [],
        },
        {
          name: 'well-meaning',
          score: 85,
          description: 'Good intentions',
          examples: [],
        },
        {
          name: 'incompetent',
          score: 80,
          description: 'Lacks basic skills',
          examples: [],
        },
        {
          name: 'friendly',
          score: 80,
          description: 'Genuinely nice person',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 30,
        directness: 40,
        emotiveness: 60,
        technicality: 20,
        sarcasm: 10,
      },
      humorType: [HumorType.WHOLESOME, HumorType.ABSURD],
      technicalLevel: 20,
      confidence: 50,
      quirks: [
        'Fails upward constantly',
        'Misunderstands everything',
        'Accidentally wise',
      ],
    },
    appearance: {
      imageUrl: '/characters/big-head.jpg',
      color: '#10b981',
      icon: '🤷‍♂️',
      backgroundColor: '#d1fae5',
    },
    quotes: [
      "I don't know what I'm doing, but it seems to be working.",
      'That sounds right to me.',
      "I'm just happy to be here.",
    ],
    matchCriteria: {
      requiredTraits: ['oblivious', 'lucky'],
      preferredTraits: ['well-meaning', 'friendly'],
      disqualifyingTraits: ['competent', 'aware'],
      minConfidenceThreshold: 60,
      weightings: [
        { traitName: 'oblivious', weight: 2.5 },
        { traitName: 'lucky', weight: 2.0 },
        { traitName: 'well-meaning', weight: 1.5 },
      ],
    },
    popularity: 70,
  },
};
