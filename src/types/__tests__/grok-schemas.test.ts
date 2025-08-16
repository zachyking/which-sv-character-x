/**
 * Tests for Grok AI Zod schemas
 */

import { describe, it, expect } from '@jest/globals';
import {
  GrokCharacterAnalysisSchema,
  validateGrokResponse,
  CharacterIdSchema,
  TraitAnalysisSchema,
  AlternativeMatchSchema,
} from '../grok-schemas';

describe('Grok Schemas', () => {
  describe('CharacterIdSchema', () => {
    it('should validate valid character IDs', () => {
      expect(() => CharacterIdSchema.parse('richard_hendricks')).not.toThrow();
      expect(() => CharacterIdSchema.parse('erlich_bachman')).not.toThrow();
      expect(() => CharacterIdSchema.parse('big_head')).not.toThrow();
    });

    it('should reject invalid character IDs', () => {
      expect(() => CharacterIdSchema.parse('invalid_character')).toThrow();
      expect(() => CharacterIdSchema.parse('')).toThrow();
      expect(() => CharacterIdSchema.parse(123)).toThrow();
    });
  });

  describe('TraitAnalysisSchema', () => {
    it('should validate valid trait analysis', () => {
      const validTrait = {
        name: 'Technical Expertise',
        score: 85,
        examples: [
          'Great explanation of blockchain tech',
          'Detailed code review',
        ],
      };

      expect(() => TraitAnalysisSchema.parse(validTrait)).not.toThrow();
    });

    it('should reject invalid trait analysis', () => {
      const invalidTrait = {
        name: '',
        score: 150, // Invalid score > 100
        examples: [],
      };

      expect(() => TraitAnalysisSchema.parse(invalidTrait)).toThrow();
    });
  });

  describe('GrokCharacterAnalysisSchema', () => {
    const validAnalysis = {
      character: {
        id: 'richard_hendricks',
        name: 'Richard Hendricks',
        confidence: 87,
      },
      explanation:
        'This user demonstrates strong technical leadership qualities similar to Richard Hendricks, with a focus on innovative solutions and attention to detail in their tweets about software architecture.',
      traits: [
        {
          name: 'Technical Leadership',
          score: 90,
          examples: [
            'Led the team through a complex migration',
            'Explained technical concepts clearly',
          ],
        },
        {
          name: 'Innovation Focus',
          score: 85,
          examples: [
            'Shared insights on new frameworks',
            'Discussed emerging tech trends',
          ],
        },
        {
          name: 'Attention to Detail',
          score: 80,
          examples: [
            'Caught subtle bugs in code reviews',
            'Precise technical explanations',
          ],
        },
      ],
      alternativeMatches: [
        {
          characterId: 'bertram_gilfoyle',
          confidence: 65,
          reason: 'Shows some cynical humor and technical depth',
        },
      ],
    };

    it('should validate complete valid analysis', () => {
      expect(() =>
        GrokCharacterAnalysisSchema.parse(validAnalysis)
      ).not.toThrow();
    });

    it('should validate using validateGrokResponse function', () => {
      expect(() => validateGrokResponse(validAnalysis)).not.toThrow();
      const result = validateGrokResponse(validAnalysis);
      expect(result.character.id).toBe('richard_hendricks');
      expect(result.traits).toHaveLength(3);
    });

    it('should reject analysis with missing required fields', () => {
      const invalidAnalysis = {
        character: {
          id: 'richard_hendricks',
          name: 'Richard Hendricks',
          // Missing confidence
        },
        explanation: 'Short', // Too short
        traits: [], // Too few traits
        alternativeMatches: [],
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });

    it('should reject analysis with invalid character ID', () => {
      const invalidAnalysis = {
        ...validAnalysis,
        character: {
          ...validAnalysis.character,
          id: 'invalid_character',
        },
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });

    it('should reject analysis with too many traits', () => {
      const tooManyTraits = Array(15)
        .fill(0)
        .map((_, i) => ({
          name: `Trait ${i}`,
          score: 50,
          examples: ['Example'],
        }));

      const invalidAnalysis = {
        ...validAnalysis,
        traits: tooManyTraits,
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });

    it('should reject analysis with invalid confidence scores', () => {
      const invalidAnalysis = {
        ...validAnalysis,
        character: {
          ...validAnalysis.character,
          confidence: 150, // Invalid score > 100
        },
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });

    it('should reject analysis with too short explanation', () => {
      const invalidAnalysis = {
        ...validAnalysis,
        explanation: 'Too short', // Less than 50 characters
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });

    it('should reject analysis with too many alternative matches', () => {
      const tooManyAlternatives = Array(5)
        .fill(0)
        .map((_, i) => ({
          characterId: 'jared_dunn',
          confidence: 50,
          reason: `Reason ${i}`,
        }));

      const invalidAnalysis = {
        ...validAnalysis,
        alternativeMatches: tooManyAlternatives,
      };

      expect(() => validateGrokResponse(invalidAnalysis)).toThrow();
    });
  });
});
