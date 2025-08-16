/**
 * Complete Silicon Valley character database with personality profiles and visual assets
 * Implements code splitting for better performance
 */

import {
  SiliconValleyCharacter,
  CharacterType,
  CharacterPersonality,
  CharacterAppearance,
  MatchingCriteria,
} from '../types/character';
import { HumorType } from '../types/personality';

// Lazy loading functions for character data chunks
const loadCharacterChunk = async (chunkName: string) => {
  switch (chunkName) {
    case 'main-characters':
      return import('./character-chunks/main-characters');
    case 'supporting-characters':
      return import('./character-chunks/supporting-characters');
    case 'business-characters':
      return import('./character-chunks/business-characters');
    default:
      throw new Error(`Unknown character chunk: ${chunkName}`);
  }
};

// Character data cache for performance
let characterCache: Record<CharacterType, SiliconValleyCharacter> | null = null;

/**
 * Load all character chunks and merge them
 */
const loadAllCharacters = async (): Promise<
  Record<CharacterType, SiliconValleyCharacter>
> => {
  if (characterCache) return characterCache; // Already loaded

  try {
    const [mainChunk, businessChunk, supportingChunk] = await Promise.all([
      import('./character-chunks/main-characters'),
      import('./character-chunks/business-characters'),
      import('./character-chunks/supporting-characters'),
    ]);

    characterCache = {
      ...mainChunk.MAIN_CHARACTERS,
      ...businessChunk.BUSINESS_CHARACTERS,
      ...supportingChunk.SUPPORTING_CHARACTERS,
    } as Record<CharacterType, SiliconValleyCharacter>;

    return characterCache;
  } catch (error) {
    console.error('Failed to load character data:', error);
    characterCache = {} as Record<CharacterType, SiliconValleyCharacter>;
    return characterCache;
  }
};

/**
 * Lazy-loaded character database with code splitting
 */
export const SILICON_VALLEY_CHARACTERS = {
  async getAll(): Promise<Record<CharacterType, SiliconValleyCharacter>> {
    return await loadAllCharacters();
  },

  async get(id: CharacterType): Promise<SiliconValleyCharacter | null> {
    const characters = await loadAllCharacters();
    return characters[id] || null;
  },
};

/**
 * Get all characters as an array
 */
export const getAllCharacters = async (): Promise<SiliconValleyCharacter[]> => {
  const characters = await SILICON_VALLEY_CHARACTERS.getAll();
  return Object.values(characters);
};

/**
 * Get character by ID
 */
export const getCharacterById = async (
  id: CharacterType
): Promise<SiliconValleyCharacter | null> => {
  return await SILICON_VALLEY_CHARACTERS.get(id);
};

/**
 * Get characters sorted by popularity
 */
export const getCharactersByPopularity = async (): Promise<
  SiliconValleyCharacter[]
> => {
  const characters = await getAllCharacters();
  return characters.sort((a, b) => b.popularity - a.popularity);
};

/**
 * Search characters by name or description
 */
export const searchCharacters = async (
  query: string
): Promise<SiliconValleyCharacter[]> => {
  const lowercaseQuery = query.toLowerCase();
  const characters = await getAllCharacters();
  return characters.filter(
    (character) =>
      character.name.toLowerCase().includes(lowercaseQuery) ||
      character.description.toLowerCase().includes(lowercaseQuery)
  );
};
