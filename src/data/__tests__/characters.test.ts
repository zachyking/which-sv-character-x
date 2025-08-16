/**
 * Unit tests for character data integrity
 */

import {
  SILICON_VALLEY_CHARACTERS,
  getAllCharacters,
  getCharacterById,
  getCharactersByPopularity,
  searchCharacters,
} from '../characters';
import { CharacterType } from '../../types/character';

describe('Character Database', () => {
  describe('Data Integrity', () => {
    test('should have all required characters', () => {
      const expectedCharacters = Object.values(CharacterType);
      const actualCharacters = Object.keys(SILICON_VALLEY_CHARACTERS);

      expect(actualCharacters).toHaveLength(expectedCharacters.length);
      expectedCharacters.forEach((characterType) => {
        expect(SILICON_VALLEY_CHARACTERS).toHaveProperty(characterType);
      });
    });

    test('each character should have required fields', () => {
      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        // Basic fields
        expect(character.id).toBeDefined();
        expect(character.name).toBeDefined();
        expect(character.description).toBeDefined();
        expect(character.popularity).toBeGreaterThan(0);
        expect(character.popularity).toBeLessThanOrEqual(100);

        // Personality
        expect(character.personality).toBeDefined();
        expect(character.personality.traits).toBeInstanceOf(Array);
        expect(character.personality.traits.length).toBeGreaterThan(0);
        expect(character.personality.communicationStyle).toBeDefined();
        expect(character.personality.humorType).toBeInstanceOf(Array);
        expect(character.personality.technicalLevel).toBeGreaterThanOrEqual(0);
        expect(character.personality.technicalLevel).toBeLessThanOrEqual(100);
        expect(character.personality.confidence).toBeGreaterThanOrEqual(0);
        expect(character.personality.confidence).toBeLessThanOrEqual(100);
        expect(character.personality.quirks).toBeInstanceOf(Array);

        // Appearance
        expect(character.appearance).toBeDefined();
        expect(character.appearance.imageUrl).toBeDefined();
        expect(character.appearance.color).toBeDefined();
        expect(character.appearance.icon).toBeDefined();
        expect(character.appearance.backgroundColor).toBeDefined();

        // Quotes
        expect(character.quotes).toBeInstanceOf(Array);
        expect(character.quotes.length).toBeGreaterThan(0);

        // Match criteria
        expect(character.matchCriteria).toBeDefined();
        expect(character.matchCriteria.requiredTraits).toBeInstanceOf(Array);
        expect(character.matchCriteria.preferredTraits).toBeInstanceOf(Array);
        expect(character.matchCriteria.disqualifyingTraits).toBeInstanceOf(
          Array
        );
        expect(character.matchCriteria.minConfidenceThreshold).toBeGreaterThan(
          0
        );
        expect(
          character.matchCriteria.minConfidenceThreshold
        ).toBeLessThanOrEqual(100);
        expect(character.matchCriteria.weightings).toBeInstanceOf(Array);
      });
    });

    test('each trait should have valid scores', () => {
      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        character.personality.traits.forEach((trait) => {
          expect(trait.name).toBeDefined();
          expect(trait.score).toBeGreaterThanOrEqual(0);
          expect(trait.score).toBeLessThanOrEqual(100);
          expect(trait.description).toBeDefined();
          expect(trait.examples).toBeInstanceOf(Array);
        });
      });
    });

    test('communication style should have valid ranges', () => {
      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        const style = character.personality.communicationStyle;

        expect(style.formality).toBeGreaterThanOrEqual(0);
        expect(style.formality).toBeLessThanOrEqual(100);
        expect(style.directness).toBeGreaterThanOrEqual(0);
        expect(style.directness).toBeLessThanOrEqual(100);
        expect(style.emotiveness).toBeGreaterThanOrEqual(0);
        expect(style.emotiveness).toBeLessThanOrEqual(100);
        expect(style.technicality).toBeGreaterThanOrEqual(0);
        expect(style.technicality).toBeLessThanOrEqual(100);
        expect(style.sarcasm).toBeGreaterThanOrEqual(0);
        expect(style.sarcasm).toBeLessThanOrEqual(100);
      });
    });

    test('match criteria weightings should be valid', () => {
      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        character.matchCriteria.weightings.forEach((weighting) => {
          expect(weighting.traitName).toBeDefined();
          expect(weighting.weight).toBeGreaterThan(0);
          expect(weighting.weight).toBeLessThanOrEqual(5); // Reasonable upper bound
        });
      });
    });

    test('character IDs should match enum values', () => {
      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        expect(Object.values(CharacterType)).toContain(character.id);
      });
    });

    test('appearance colors should be valid hex colors', () => {
      const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

      Object.values(SILICON_VALLEY_CHARACTERS).forEach((character) => {
        expect(character.appearance.color).toMatch(hexColorRegex);
        expect(character.appearance.backgroundColor).toMatch(hexColorRegex);
      });
    });
  });

  describe('Helper Functions', () => {
    test('getAllCharacters should return all characters', () => {
      const characters = getAllCharacters();
      expect(characters).toHaveLength(Object.keys(CharacterType).length);

      // Should include all character types
      const characterIds = characters.map((c) => c.id);
      Object.values(CharacterType).forEach((type) => {
        expect(characterIds).toContain(type);
      });
    });

    test('getCharacterById should return correct character', () => {
      const richard = getCharacterById(CharacterType.RICHARD_HENDRICKS);
      expect(richard).toBeDefined();
      expect(richard?.id).toBe(CharacterType.RICHARD_HENDRICKS);
      expect(richard?.name).toBe('Richard Hendricks');
    });

    test('getCharacterById should return null for invalid ID', () => {
      const invalid = getCharacterById('invalid_id' as CharacterType);
      expect(invalid).toBeNull();
    });

    test('getCharactersByPopularity should sort by popularity', () => {
      const characters = getCharactersByPopularity();

      // Should be sorted in descending order
      for (let i = 1; i < characters.length; i++) {
        expect(characters[i - 1].popularity).toBeGreaterThanOrEqual(
          characters[i].popularity
        );
      }
    });

    test('searchCharacters should find characters by name', () => {
      const results = searchCharacters('Richard');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((c) => c.name.includes('Richard'))).toBe(true);
    });

    test('searchCharacters should find characters by description', () => {
      const results = searchCharacters('programmer');
      expect(results.length).toBeGreaterThan(0);
      expect(
        results.some((c) => c.description.toLowerCase().includes('programmer'))
      ).toBe(true);
    });

    test('searchCharacters should be case insensitive', () => {
      const lowerResults = searchCharacters('richard');
      const upperResults = searchCharacters('RICHARD');
      expect(lowerResults).toEqual(upperResults);
    });

    test('searchCharacters should return empty array for no matches', () => {
      const results = searchCharacters('nonexistent character name xyz');
      expect(results).toEqual([]);
    });
  });

  describe('Character Specific Tests', () => {
    test('Richard Hendricks should have high technical and analytical traits', () => {
      const richard = getCharacterById(CharacterType.RICHARD_HENDRICKS);
      expect(richard).toBeDefined();

      const analyticalTrait = richard?.personality.traits.find(
        (t) => t.name === 'analytical'
      );
      const technicalLevel = richard?.personality.technicalLevel;

      expect(analyticalTrait?.score).toBeGreaterThan(80);
      expect(technicalLevel).toBeGreaterThan(80);
    });

    test('Erlich Bachman should have high grandiose and low technical traits', () => {
      const erlich = getCharacterById(CharacterType.ERLICH_BACHMAN);
      expect(erlich).toBeDefined();

      const grandioseTrait = erlich?.personality.traits.find(
        (t) => t.name === 'grandiose'
      );
      const technicalLevel = erlich?.personality.technicalLevel;

      expect(grandioseTrait?.score).toBeGreaterThan(80);
      expect(technicalLevel).toBeLessThan(30);
    });

    test('Gilfoyle should have high cynical and sarcastic traits', () => {
      const gilfoyle = getCharacterById(CharacterType.BERTRAM_GILFOYLE);
      expect(gilfoyle).toBeDefined();

      const cynicalTrait = gilfoyle?.personality.traits.find(
        (t) => t.name === 'cynical'
      );
      const sarcasm = gilfoyle?.personality.communicationStyle.sarcasm;

      expect(cynicalTrait?.score).toBeGreaterThan(80);
      expect(sarcasm).toBeGreaterThan(80);
    });

    test('Jared should have high loyalty and supportive traits', () => {
      const jared = getCharacterById(CharacterType.JARED_DUNN);
      expect(jared).toBeDefined();

      const loyalTrait = jared?.personality.traits.find(
        (t) => t.name === 'loyal'
      );
      const supportiveTrait = jared?.personality.traits.find(
        (t) => t.name === 'supportive'
      );

      expect(loyalTrait?.score).toBeGreaterThan(80);
      expect(supportiveTrait?.score).toBeGreaterThan(80);
    });

    test('Big Head should have high oblivious and lucky traits', () => {
      const bigHead = getCharacterById(CharacterType.BIG_HEAD);
      expect(bigHead).toBeDefined();

      const obliviousTrait = bigHead?.personality.traits.find(
        (t) => t.name === 'oblivious'
      );
      const luckyTrait = bigHead?.personality.traits.find(
        (t) => t.name === 'lucky'
      );

      expect(obliviousTrait?.score).toBeGreaterThan(80);
      expect(luckyTrait?.score).toBeGreaterThan(80);
    });
  });
});
