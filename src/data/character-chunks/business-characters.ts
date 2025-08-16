/**
 * Business Silicon Valley characters chunk
 * Contains Gavin, Peter, Laurie, Russ, Monica
 */

import { SiliconValleyCharacter, CharacterType } from '../../types/character';
import { HumorType } from '../../types/personality';

export const BUSINESS_CHARACTERS: Record<string, SiliconValleyCharacter> = {
  [CharacterType.GAVIN_BELSON]: {
    id: CharacterType.GAVIN_BELSON,
    name: 'Gavin Belson',
    description:
      'Megalomaniacal tech CEO with a god complex. Ruthless, manipulative, and obsessed with crushing competition while maintaining a spiritual facade.',
    personality: {
      traits: [
        {
          name: 'megalomaniacal',
          score: 95,
          description: 'Believes he is godlike',
          examples: [],
        },
        {
          name: 'ruthless',
          score: 90,
          description: 'Will destroy anyone',
          examples: [],
        },
        {
          name: 'manipulative',
          score: 85,
          description: 'Uses people as tools',
          examples: [],
        },
        {
          name: 'spiritual-facade',
          score: 80,
          description: 'Fake enlightenment',
          examples: [],
        },
        {
          name: 'paranoid',
          score: 75,
          description: 'Sees threats everywhere',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 70,
        directness: 80,
        emotiveness: 60,
        technicality: 60,
        sarcasm: 40,
      },
      humorType: [HumorType.DARK, HumorType.SARCASTIC],
      technicalLevel: 60,
      confidence: 95,
      quirks: [
        'Spiritual metaphors',
        'Destroys competitors',
        'Fake meditation',
      ],
    },
    appearance: {
      imageUrl: '/characters/gavin-belson.jpg',
      color: '#dc2626',
      icon: '👑',
      backgroundColor: '#fee2e2',
    },
    quotes: [
      "I don't want to live in a world where someone else makes the world a better place better than we do.",
      "Tethics. Tech ethics. It's a thing.",
      'I am not a bully. I am a leader.',
    ],
    matchCriteria: {
      requiredTraits: ['megalomaniacal', 'ruthless'],
      preferredTraits: ['manipulative', 'paranoid'],
      disqualifyingTraits: ['humble', 'empathetic'],
      minConfidenceThreshold: 75,
      weightings: [
        { traitName: 'megalomaniacal', weight: 3.0 },
        { traitName: 'ruthless', weight: 2.5 },
        { traitName: 'manipulative', weight: 2.0 },
      ],
    },
    popularity: 75,
  },

  [CharacterType.PETER_GREGORY]: {
    id: CharacterType.PETER_GREGORY,
    name: 'Peter Gregory',
    description:
      'Eccentric billionaire investor with unique perspectives. Brilliant but operates on a completely different wavelength from normal people.',
    personality: {
      traits: [
        {
          name: 'eccentric',
          score: 95,
          description: 'Highly unusual behavior',
          examples: [],
        },
        {
          name: 'brilliant',
          score: 90,
          description: 'Sees patterns others miss',
          examples: [],
        },
        {
          name: 'detached',
          score: 85,
          description: 'Emotionally distant',
          examples: [],
        },
        {
          name: 'obsessive',
          score: 80,
          description: 'Fixates on details',
          examples: [],
        },
        {
          name: 'visionary',
          score: 85,
          description: 'Sees future trends',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 60,
        directness: 70,
        emotiveness: 20,
        technicality: 70,
        sarcasm: 30,
      },
      humorType: [HumorType.ABSURD, HumorType.OBSERVATIONAL],
      technicalLevel: 70,
      confidence: 80,
      quirks: [
        'Obsesses over sesame seeds',
        'Monotone delivery',
        'Unexpected insights',
      ],
    },
    appearance: {
      imageUrl: '/characters/peter-gregory.jpg',
      color: '#6b7280',
      icon: '🧠',
      backgroundColor: '#f9fafb',
    },
    quotes: [
      'Sesame seeds. What are they even for?',
      "I don't understand the question and I won't respond to it.",
      "That's interesting. Very interesting.",
    ],
    matchCriteria: {
      requiredTraits: ['eccentric', 'brilliant'],
      preferredTraits: ['detached', 'obsessive', 'visionary'],
      disqualifyingTraits: ['conventional', 'emotional'],
      minConfidenceThreshold: 70,
      weightings: [
        { traitName: 'eccentric', weight: 2.5 },
        { traitName: 'brilliant', weight: 2.0 },
        { traitName: 'obsessive', weight: 1.8 },
      ],
    },
    popularity: 60,
  },

  [CharacterType.LAURIE_BREAM]: {
    id: CharacterType.LAURIE_BREAM,
    name: 'Laurie Bream',
    description:
      'Hyper-rational venture capitalist who makes decisions based purely on data and logic. Emotionally detached but incredibly effective.',
    personality: {
      traits: [
        {
          name: 'analytical',
          score: 95,
          description: 'Pure data-driven thinking',
          examples: [],
        },
        {
          name: 'emotionless',
          score: 90,
          description: 'No emotional responses',
          examples: [],
        },
        {
          name: 'efficient',
          score: 90,
          description: 'Optimizes everything',
          examples: [],
        },
        {
          name: 'logical',
          score: 95,
          description: 'Perfect reasoning',
          examples: [],
        },
        { name: 'cold', score: 85, description: 'Lacks warmth', examples: [] },
      ],
      communicationStyle: {
        formality: 90,
        directness: 95,
        emotiveness: 5,
        technicality: 80,
        sarcasm: 10,
      },
      humorType: [HumorType.NONE],
      technicalLevel: 80,
      confidence: 90,
      quirks: [
        'Speaks in percentages',
        'No emotional reactions',
        'Perfect recall of data',
      ],
    },
    appearance: {
      imageUrl: '/characters/laurie-bream.jpg',
      color: '#1f2937',
      icon: '📊',
      backgroundColor: '#f3f4f6',
    },
    quotes: [
      'That is a 73% probability of success.',
      "I don't understand. Please explain.",
      'The data suggests otherwise.',
    ],
    matchCriteria: {
      requiredTraits: ['analytical', 'logical'],
      preferredTraits: ['emotionless', 'efficient'],
      disqualifyingTraits: ['emotional', 'impulsive'],
      minConfidenceThreshold: 75,
      weightings: [
        { traitName: 'analytical', weight: 2.5 },
        { traitName: 'logical', weight: 2.5 },
        { traitName: 'emotionless', weight: 2.0 },
      ],
    },
    popularity: 65,
  },

  [CharacterType.RUSS_HANNEMAN]: {
    id: CharacterType.RUSS_HANNEMAN,
    name: 'Russ Hanneman',
    description:
      'Flamboyant billionaire investor obsessed with status symbols. Loud, obnoxious, but surprisingly insightful about business and market dynamics.',
    personality: {
      traits: [
        {
          name: 'flamboyant',
          score: 95,
          description: 'Over-the-top personality',
          examples: [],
        },
        {
          name: 'status-obsessed',
          score: 90,
          description: 'Cares about appearances',
          examples: [],
        },
        {
          name: 'loud',
          score: 90,
          description: 'Dominates conversations',
          examples: [],
        },
        {
          name: 'business-savvy',
          score: 75,
          description: 'Understands markets',
          examples: [],
        },
        {
          name: 'impulsive',
          score: 80,
          description: 'Acts without thinking',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 30,
        directness: 85,
        emotiveness: 90,
        technicality: 30,
        sarcasm: 50,
      },
      humorType: [HumorType.ABSURD, HumorType.SARCASTIC],
      technicalLevel: 30,
      confidence: 95,
      quirks: [
        'Car door obsession',
        'Billionaire status anxiety',
        'Radio on the Internet',
      ],
    },
    appearance: {
      imageUrl: '/characters/russ-hanneman.jpg',
      color: '#f59e0b',
      icon: '🚗',
      backgroundColor: '#fef3c7',
    },
    quotes: [
      'This guy f*cks!',
      'Do you know what I have? A car whose doors open like this!',
      'Radio on the Internet? F*ck yeah!',
    ],
    matchCriteria: {
      requiredTraits: ['flamboyant', 'loud'],
      preferredTraits: ['status-obsessed', 'impulsive'],
      disqualifyingTraits: ['humble', 'quiet'],
      minConfidenceThreshold: 70,
      weightings: [
        { traitName: 'flamboyant', weight: 2.5 },
        { traitName: 'loud', weight: 2.0 },
        { traitName: 'status-obsessed', weight: 1.8 },
      ],
    },
    popularity: 80,
  },

  [CharacterType.MONICA_HALL]: {
    id: CharacterType.MONICA_HALL,
    name: 'Monica Hall',
    description:
      'Competent and professional venture capitalist. One of the few rational people in Silicon Valley, often serving as the voice of reason.',
    personality: {
      traits: [
        {
          name: 'competent',
          score: 90,
          description: 'Highly skilled professional',
          examples: [],
        },
        {
          name: 'rational',
          score: 85,
          description: 'Makes logical decisions',
          examples: [],
        },
        {
          name: 'professional',
          score: 90,
          description: 'Maintains high standards',
          examples: [],
        },
        {
          name: 'supportive',
          score: 80,
          description: 'Helps others succeed',
          examples: [],
        },
        {
          name: 'pragmatic',
          score: 85,
          description: 'Focuses on practical solutions',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 70,
        directness: 75,
        emotiveness: 50,
        technicality: 60,
        sarcasm: 40,
      },
      humorType: [HumorType.OBSERVATIONAL, HumorType.SARCASTIC],
      technicalLevel: 60,
      confidence: 80,
      quirks: [
        'Voice of reason',
        'Deals with chaos calmly',
        'Secretly frustrated',
      ],
    },
    appearance: {
      imageUrl: '/characters/monica-hall.jpg',
      color: '#8b5cf6',
      icon: '💼',
      backgroundColor: '#f3e8ff',
    },
    quotes: [
      "That's not how any of this works.",
      'You guys are idiots.',
      "I'm trying to help you here.",
    ],
    matchCriteria: {
      requiredTraits: ['competent', 'rational'],
      preferredTraits: ['professional', 'pragmatic'],
      disqualifyingTraits: ['chaotic', 'incompetent'],
      minConfidenceThreshold: 65,
      weightings: [
        { traitName: 'competent', weight: 2.0 },
        { traitName: 'rational', weight: 2.0 },
        { traitName: 'professional', weight: 1.8 },
      ],
    },
    popularity: 75,
  },
};
