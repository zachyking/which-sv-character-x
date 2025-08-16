/**
 * Main Silicon Valley characters chunk
 * Contains Richard, Erlich, Gilfoyle, Dinesh, Jared
 */

import { SiliconValleyCharacter, CharacterType } from '../../types/character';
import { HumorType } from '../../types/personality';

export const MAIN_CHARACTERS: Record<string, SiliconValleyCharacter> = {
  [CharacterType.RICHARD_HENDRICKS]: {
    id: CharacterType.RICHARD_HENDRICKS,
    name: 'Richard Hendricks',
    description:
      'Anxious but brilliant programmer and CEO of Pied Piper. Overthinks everything and struggles with leadership but has genuine technical genius.',
    personality: {
      traits: [
        {
          name: 'analytical',
          score: 95,
          description: 'Extremely logical and detail-oriented',
          examples: [],
        },
        {
          name: 'anxious',
          score: 90,
          description: 'High stress and worry levels',
          examples: [],
        },
        {
          name: 'perfectionist',
          score: 85,
          description: 'Obsesses over technical details',
          examples: [],
        },
        {
          name: 'introverted',
          score: 80,
          description: 'Prefers coding to social interaction',
          examples: [],
        },
        {
          name: 'innovative',
          score: 90,
          description: 'Creates breakthrough solutions',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 60,
        directness: 40,
        emotiveness: 70,
        technicality: 95,
        sarcasm: 30,
      },
      humorType: [HumorType.SELF_DEPRECATING, HumorType.TECHNICAL],
      technicalLevel: 95,
      confidence: 30,
      quirks: [
        'Overthinks decisions',
        'Panic-codes under pressure',
        'Explains technical concepts obsessively',
      ],
    },
    appearance: {
      imageUrl: '/characters/richard-hendricks.jpg',
      color: '#2563eb',
      icon: '💻',
      backgroundColor: '#dbeafe',
    },
    quotes: [
      "I don't want to live in a world where someone else makes the world a better place better than we do.",
      "We're going to make the world a better place through minimal message-oriented transport layers.",
      "I'm not a businessman, I'm a business, man!",
    ],
    matchCriteria: {
      requiredTraits: ['analytical', 'technical'],
      preferredTraits: ['anxious', 'perfectionist', 'innovative'],
      disqualifyingTraits: ['aggressive', 'superficial'],
      minConfidenceThreshold: 60,
      weightings: [
        { traitName: 'analytical', weight: 2.0 },
        { traitName: 'technical', weight: 2.5 },
        { traitName: 'anxious', weight: 1.5 },
        { traitName: 'perfectionist', weight: 1.8 },
      ],
    },
    popularity: 85,
  },

  [CharacterType.ERLICH_BACHMAN]: {
    id: CharacterType.ERLICH_BACHMAN,
    name: 'Erlich Bachman',
    description:
      'Bombastic entrepreneur and incubator owner. All talk, minimal technical skills, but surprisingly good at business networking and hype.',
    personality: {
      traits: [
        {
          name: 'grandiose',
          score: 95,
          description: 'Inflated sense of self-importance',
          examples: [],
        },
        {
          name: 'charismatic',
          score: 80,
          description: 'Naturally draws attention',
          examples: [],
        },
        {
          name: 'delusional',
          score: 85,
          description: 'Overestimates abilities',
          examples: [],
        },
        {
          name: 'entrepreneurial',
          score: 75,
          description: 'Always pitching ideas',
          examples: [],
        },
        {
          name: 'lazy',
          score: 70,
          description: 'Avoids actual work',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 20,
        directness: 90,
        emotiveness: 85,
        technicality: 15,
        sarcasm: 60,
      },
      humorType: [HumorType.SARCASTIC, HumorType.ABSURD],
      technicalLevel: 15,
      confidence: 95,
      quirks: [
        'Uses business buzzwords incorrectly',
        'Claims credit for others work',
        'Smokes constantly',
      ],
    },
    appearance: {
      imageUrl: '/characters/erlich-bachman.jpg',
      color: '#dc2626',
      icon: '🚬',
      backgroundColor: '#fecaca',
    },
    quotes: [
      'This guy f*cks!',
      "I don't want to live in a world where someone else makes the world a better place better than we do.",
      'Aviato. My Aviato.',
    ],
    matchCriteria: {
      requiredTraits: ['grandiose', 'charismatic'],
      preferredTraits: ['entrepreneurial', 'delusional'],
      disqualifyingTraits: ['humble', 'technical'],
      minConfidenceThreshold: 70,
      weightings: [
        { traitName: 'grandiose', weight: 2.5 },
        { traitName: 'charismatic', weight: 2.0 },
        { traitName: 'entrepreneurial', weight: 1.5 },
      ],
    },
    popularity: 90,
  },

  [CharacterType.BERTRAM_GILFOYLE]: {
    id: CharacterType.BERTRAM_GILFOYLE,
    name: 'Bertram Gilfoyle',
    description:
      'Sardonic systems architect with deep technical knowledge. Pessimistic, sarcastic, and always prepared for the worst-case scenario.',
    personality: {
      traits: [
        {
          name: 'cynical',
          score: 95,
          description: 'Expects the worst outcomes',
          examples: [],
        },
        {
          name: 'technical',
          score: 90,
          description: 'Deep systems knowledge',
          examples: [],
        },
        {
          name: 'sarcastic',
          score: 90,
          description: 'Uses cutting wit constantly',
          examples: [],
        },
        {
          name: 'pessimistic',
          score: 85,
          description: 'Always sees problems',
          examples: [],
        },
        {
          name: 'loyal',
          score: 60,
          description: 'Secretly cares about team',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 40,
        directness: 95,
        emotiveness: 20,
        technicality: 90,
        sarcasm: 95,
      },
      humorType: [HumorType.SARCASTIC, HumorType.DARK],
      technicalLevel: 90,
      confidence: 85,
      quirks: [
        'Predicts disasters accurately',
        'Deadpan delivery',
        'Secretly helpful',
      ],
    },
    appearance: {
      imageUrl: '/characters/bertram-gilfoyle.jpg',
      color: '#374151',
      icon: '🖤',
      backgroundColor: '#f3f4f6',
    },
    quotes: [
      "I don't mean to be rude, but I don't think you understand how computers work.",
      'The system is down. The system is always down.',
      'Welcome to the world of tomorrow!',
    ],
    matchCriteria: {
      requiredTraits: ['cynical', 'sarcastic'],
      preferredTraits: ['technical', 'pessimistic'],
      disqualifyingTraits: ['optimistic', 'naive'],
      minConfidenceThreshold: 65,
      weightings: [
        { traitName: 'cynical', weight: 2.5 },
        { traitName: 'sarcastic', weight: 2.0 },
        { traitName: 'technical', weight: 1.8 },
      ],
    },
    popularity: 80,
  },

  [CharacterType.DINESH_CHUGTAI]: {
    id: CharacterType.DINESH_CHUGTAI,
    name: 'Dinesh Chugtai',
    description:
      'Talented programmer with insecurity issues. Competitive with Gilfoyle, seeks validation, and often tries too hard to be cool.',
    personality: {
      traits: [
        {
          name: 'insecure',
          score: 85,
          description: 'Seeks constant validation',
          examples: [],
        },
        {
          name: 'competitive',
          score: 80,
          description: 'Always trying to one-up others',
          examples: [],
        },
        {
          name: 'technical',
          score: 85,
          description: 'Strong programming skills',
          examples: [],
        },
        {
          name: 'try-hard',
          score: 75,
          description: 'Overcompensates for insecurities',
          examples: [],
        },
        {
          name: 'sensitive',
          score: 70,
          description: 'Takes criticism personally',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 50,
        directness: 60,
        emotiveness: 75,
        technicality: 80,
        sarcasm: 45,
      },
      humorType: [HumorType.SELF_DEPRECATING, HumorType.OBSERVATIONAL],
      technicalLevel: 85,
      confidence: 40,
      quirks: [
        'Brags about minor achievements',
        'Gets defensive easily',
        'Name-drops constantly',
      ],
    },
    appearance: {
      imageUrl: '/characters/dinesh-chugtai.jpg',
      color: '#7c3aed',
      icon: '🤓',
      backgroundColor: '#ede9fe',
    },
    quotes: [
      'I went to Stanford, you know.',
      "That's not how it works, Gilfoyle!",
      "I'm not just a programmer, I'm a thought leader.",
    ],
    matchCriteria: {
      requiredTraits: ['insecure', 'competitive'],
      preferredTraits: ['technical', 'try-hard'],
      disqualifyingTraits: ['confident', 'humble'],
      minConfidenceThreshold: 60,
      weightings: [
        { traitName: 'insecure', weight: 2.0 },
        { traitName: 'competitive', weight: 1.8 },
        { traitName: 'technical', weight: 1.5 },
      ],
    },
    popularity: 70,
  },

  [CharacterType.JARED_DUNN]: {
    id: CharacterType.JARED_DUNN,
    name: 'Jared Dunn',
    description:
      'Extremely loyal and optimistic business operations manager. Wholesome exterior hiding a dark past, with unwavering dedication to Richard and Pied Piper.',
    personality: {
      traits: [
        {
          name: 'loyal',
          score: 95,
          description: 'Unwavering dedication',
          examples: [],
        },
        {
          name: 'optimistic',
          score: 90,
          description: 'Always sees the bright side',
          examples: [],
        },
        {
          name: 'supportive',
          score: 95,
          description: 'Encourages everyone',
          examples: [],
        },
        {
          name: 'mysterious',
          score: 70,
          description: 'Dark hints about past',
          examples: [],
        },
        {
          name: 'organized',
          score: 85,
          description: 'Excellent at operations',
          examples: [],
        },
      ],
      communicationStyle: {
        formality: 80,
        directness: 50,
        emotiveness: 60,
        technicality: 40,
        sarcasm: 10,
      },
      humorType: [HumorType.WHOLESOME, HumorType.DARK],
      technicalLevel: 40,
      confidence: 70,
      quirks: [
        'Overly positive',
        'Disturbing childhood stories',
        'Perfect memory for details',
      ],
    },
    appearance: {
      imageUrl: '/characters/jared-dunn.jpg',
      color: '#059669',
      icon: '😊',
      backgroundColor: '#d1fae5',
    },
    quotes: [
      "I've been known to f*ck myself.",
      "Richard, I want you to know that I'm here for you.",
      'This is your mom, and you are not my baby.',
    ],
    matchCriteria: {
      requiredTraits: ['loyal', 'supportive'],
      preferredTraits: ['optimistic', 'organized'],
      disqualifyingTraits: ['cynical', 'selfish'],
      minConfidenceThreshold: 65,
      weightings: [
        { traitName: 'loyal', weight: 2.5 },
        { traitName: 'supportive', weight: 2.0 },
        { traitName: 'optimistic', weight: 1.5 },
      ],
    },
    popularity: 85,
  },
};
