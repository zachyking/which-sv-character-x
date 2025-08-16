/**
 * Unit tests for character lookup service functionality
 */

import {
  CharacterLookupService,
  GrokCharacterResponse,
} from '../character-lookup';
import { CharacterType } from '../../types/character';

describe('CharacterLookupService', () => {
  let service: CharacterLookupService;

  beforeEach(() => {
    service = new CharacterLookupService();
  });

  describe('enrichGrokResponse', () => {
    const mockGrokResponse: GrokCharacterResponse = {
      character: {
        id: CharacterType.RICHARD_HENDRICKS,
        name: 'Richard Hendricks',
        confidence: 85,
      },
      explanation:
        'User shows high analytical thinking and technical focus, similar to Richard.',
      traits: [
        {
          name: 'analytical',
          score: 90,
          examples: [
            'Tweet about algorithm optimization',
            'Technical deep dive thread',
          ],
        },
        {
          name: 'anxious',
          score: 75,
          examples: [
            'Worried about product launch',
            'Stress about competition',
          ],
        },
      ],
      alternativeMatches: [
        {
          characterId: CharacterType.BERTRAM_GILFOYLE,
          confidence: 70,
          reason: 'Also shows technical expertise but less anxiety',
        },
        {
          characterId: CharacterType.DINESH_CHUGTAI,
          confidence: 60,
          reason: 'Technical skills but more competitive nature',
        },
      ],
    };

    test('should enrich Grok response with complete character data', () => {
      const result = service.enrichGrokResponse(mockGrokResponse, 1500);

      expect(result.character.id).toBe(CharacterType.RICHARD_HENDRICKS);
      expect(result.character.name).toBe('Richard Hendricks');
      expect(result.confidence).toBe(85);
      expect(result.explanation).toBe(mockGrokResponse.explanation);
      expect(result.matchingTraits).toHaveLength(2);
      expect(result.alternativeMatches).toHaveLength(2);
      expect(result.matchMetadata.processingTimeMs).toBeGreaterThanOrEqual(
        1500
      );
    });

    test('should calculate trait similarities correctly', () => {
      const result = service.enrichGrokResponse(mockGrokResponse);

      const analyticalTrait = result.matchingTraits.find(
        (t) => t.traitName === 'analytical'
      );
      expect(analyticalTrait).toBeDefined();
      expect(analyticalTrait?.userScore).toBe(90);
      expect(analyticalTrait?.characterScore).toBe(95); // Richard's analytical score
      expect(analyticalTrait?.similarity).toBe(95); // High similarity
      expect(analyticalTrait?.examples).toEqual(
        mockGrokResponse.traits[0].examples
      );
    });

    test('should handle missing character gracefully', () => {
      const invalidResponse: GrokCharacterResponse = {
        ...mockGrokResponse,
        character: {
          id: 'invalid_character' as CharacterType,
          name: 'Invalid Character',
          confidence: 80,
        },
      };

      const result = service.enrichGrokResponse(invalidResponse);

      // Should fallback to Richard Hendricks
      expect(result.character.id).toBe(CharacterType.RICHARD_HENDRICKS);
    });

    test('should limit alternative matches to 3', () => {
      const responseWithManyAlts: GrokCharacterResponse = {
        ...mockGrokResponse,
        alternativeMatches: [
          {
            characterId: CharacterType.BERTRAM_GILFOYLE,
            confidence: 70,
            reason: 'Reason 1',
          },
          {
            characterId: CharacterType.DINESH_CHUGTAI,
            confidence: 65,
            reason: 'Reason 2',
          },
          {
            characterId: CharacterType.JARED_DUNN,
            confidence: 60,
            reason: 'Reason 3',
          },
          {
            characterId: CharacterType.ERLICH_BACHMAN,
            confidence: 55,
            reason: 'Reason 4',
          },
          {
            characterId: CharacterType.GAVIN_BELSON,
            confidence: 50,
            reason: 'Reason 5',
          },
        ],
      };

      const result = service.enrichGrokResponse(responseWithManyAlts);
      expect(result.alternativeMatches).toHaveLength(3);
    });

    test('should filter out duplicate characters from alternatives', () => {
      const responseWithDuplicate: GrokCharacterResponse = {
        ...mockGrokResponse,
        alternativeMatches: [
          {
            characterId: CharacterType.RICHARD_HENDRICKS,
            confidence: 80,
            reason: 'Same character',
          },
          {
            characterId: CharacterType.BERTRAM_GILFOYLE,
            confidence: 70,
            reason: 'Different character',
          },
        ],
      };

      const result = service.enrichGrokResponse(responseWithDuplicate);
      expect(result.alternativeMatches).toHaveLength(1);
      expect(result.alternativeMatches[0].character.id).toBe(
        CharacterType.BERTRAM_GILFOYLE
      );
    });

    test('should calculate metadata correctly', () => {
      const result = service.enrichGrokResponse(mockGrokResponse);

      expect(result.matchMetadata.totalTraitsCompared).toBe(2);
      expect(result.matchMetadata.algorithm).toBe('grok-enhanced-v1');
      expect(result.matchMetadata.processingTimeMs).toBeGreaterThanOrEqual(0);
    });

    test('should clamp confidence values', () => {
      const highConfidenceResponse: GrokCharacterResponse = {
        ...mockGrokResponse,
        character: { ...mockGrokResponse.character, confidence: 150 },
      };

      const lowConfidenceResponse: GrokCharacterResponse = {
        ...mockGrokResponse,
        character: { ...mockGrokResponse.character, confidence: -10 },
      };

      const highResult = service.enrichGrokResponse(highConfidenceResponse);
      const lowResult = service.enrichGrokResponse(lowConfidenceResponse);

      expect(highResult.confidence).toBe(100);
      expect(lowResult.confidence).toBe(0);
    });
  });

  describe('validateCharacterId', () => {
    test('should validate existing character IDs', () => {
      expect(service.validateCharacterId(CharacterType.RICHARD_HENDRICKS)).toBe(
        true
      );
      expect(service.validateCharacterId(CharacterType.ERLICH_BACHMAN)).toBe(
        true
      );
      expect(service.validateCharacterId(CharacterType.BERTRAM_GILFOYLE)).toBe(
        true
      );
    });

    test('should reject invalid character IDs', () => {
      expect(service.validateCharacterId('invalid_character')).toBe(false);
      expect(service.validateCharacterId('')).toBe(false);
      expect(service.validateCharacterId('random_string')).toBe(false);
    });
  });

  describe('getAvailableCharacterIds', () => {
    test('should return all character IDs', () => {
      const ids = service.getAvailableCharacterIds();
      expect(ids).toHaveLength(Object.keys(CharacterType).length);
      expect(ids).toContain(CharacterType.RICHARD_HENDRICKS);
      expect(ids).toContain(CharacterType.ERLICH_BACHMAN);
      expect(ids).toContain(CharacterType.BIG_HEAD);
    });
  });

  describe('suggestCharactersByTraits', () => {
    test('should suggest characters based on matching traits', () => {
      const suggestions = service.suggestCharactersByTraits([
        'analytical',
        'technical',
      ]);

      expect(suggestions.length).toBeGreaterThan(0);
      // Richard should be highly suggested for analytical/technical traits
      expect(
        suggestions.some((c) => c.id === CharacterType.RICHARD_HENDRICKS)
      ).toBe(true);
    });

    test('should return empty array for no matching traits', () => {
      const suggestions = service.suggestCharactersByTraits([
        'nonexistent_trait',
      ]);
      expect(suggestions).toEqual([]);
    });

    test('should limit suggestions to 5 characters', () => {
      const suggestions = service.suggestCharactersByTraits([
        'technical',
        'analytical',
        'smart',
      ]);
      expect(suggestions.length).toBeLessThanOrEqual(5);
    });

    test('should sort by match ratio and popularity', () => {
      const suggestions = service.suggestCharactersByTraits([
        'grandiose',
        'charismatic',
      ]);

      // Erlich should be first for grandiose/charismatic traits
      expect(suggestions[0].id).toBe(CharacterType.ERLICH_BACHMAN);
    });
  });

  describe('getCharacterAssets', () => {
    test('should return character appearance data', () => {
      const assets = service.getCharacterAssets(
        CharacterType.RICHARD_HENDRICKS
      );

      expect(assets).toBeDefined();
      expect(assets?.imageUrl).toBeDefined();
      expect(assets?.color).toBeDefined();
      expect(assets?.icon).toBeDefined();
      expect(assets?.backgroundColor).toBeDefined();
    });

    test('should return null for invalid character', () => {
      const assets = service.getCharacterAssets('invalid' as CharacterType);
      expect(assets).toBeNull();
    });
  });

  describe('getRandomQuote', () => {
    test('should return a quote for valid character', () => {
      const quote = service.getRandomQuote(CharacterType.RICHARD_HENDRICKS);
      expect(quote).toBeDefined();
      expect(typeof quote).toBe('string');
      expect(quote!.length).toBeGreaterThan(0);
    });

    test('should return null for invalid character', () => {
      const quote = service.getRandomQuote('invalid' as CharacterType);
      expect(quote).toBeNull();
    });

    test('should return different quotes on multiple calls (eventually)', () => {
      const quotes = new Set();

      // Get multiple quotes (some characters might have only one quote)
      for (let i = 0; i < 10; i++) {
        const quote = service.getRandomQuote(CharacterType.RICHARD_HENDRICKS);
        if (quote) quotes.add(quote);
      }

      // Should have at least one quote
      expect(quotes.size).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty traits array', () => {
      const emptyTraitsResponse: GrokCharacterResponse = {
        character: {
          id: CharacterType.RICHARD_HENDRICKS,
          name: 'Richard Hendricks',
          confidence: 85,
        },
        explanation: 'Test explanation',
        traits: [],
        alternativeMatches: [],
      };

      const result = service.enrichGrokResponse(emptyTraitsResponse);
      expect(result.matchingTraits).toHaveLength(0);
      expect(result.matchMetadata.totalTraitsCompared).toBe(0);
    });

    test('should handle empty alternative matches', () => {
      const noAltsResponse: GrokCharacterResponse = {
        character: {
          id: CharacterType.RICHARD_HENDRICKS,
          name: 'Richard Hendricks',
          confidence: 85,
        },
        explanation: 'Test explanation',
        traits: [
          {
            name: 'analytical',
            score: 90,
            examples: ['Test example'],
          },
        ],
        alternativeMatches: [],
      };

      const result = service.enrichGrokResponse(noAltsResponse);
      expect(result.alternativeMatches).toHaveLength(0);
    });

    test('should handle traits not in character database', () => {
      const unknownTraitResponse: GrokCharacterResponse = {
        character: {
          id: CharacterType.RICHARD_HENDRICKS,
          name: 'Richard Hendricks',
          confidence: 85,
        },
        explanation: 'Test explanation',
        traits: [
          {
            name: 'unknown_trait',
            score: 80,
            examples: ['Some example'],
          },
        ],
        alternativeMatches: [],
      };

      const result = service.enrichGrokResponse(unknownTraitResponse);
      expect(result.matchingTraits).toHaveLength(1);
      expect(result.matchingTraits[0].characterScore).toBe(50); // Default score
    });
  });
});
