/**
 * Character lookup service to enrich Grok's structured response
 */

import {
  SiliconValleyCharacter,
  CharacterType,
  CharacterMatch,
  AlternativeMatch,
  MatchMetadata,
} from '../types/character';
import {
  SILICON_VALLEY_CHARACTERS,
  getCharacterById,
  getAllCharacters,
} from '../data/characters';

export interface GrokCharacterResponse {
  character: {
    id: CharacterType;
    name: string;
    confidence: number;
  };
  explanation: string;
  traits: Array<{
    name: string;
    score: number;
    examples: string[];
  }>;
  alternativeMatches: Array<{
    characterId: string;
    confidence: number;
    reason: string;
  }>;
}

export class CharacterLookupService {
  /**
   * Enrich Grok's response with complete character data
   */
  public async enrichGrokResponse(
    grokResponse: GrokCharacterResponse,
    processingTimeMs: number = 0
  ): Promise<CharacterMatch> {
    const startTime = Date.now();

    // Get the main character
    const mainCharacter = await this.getCharacterWithFallback(
      grokResponse.character.id
    );

    // Create matched traits from Grok's analysis
    const matchedTraits = grokResponse.traits.map((trait) => ({
      traitName: trait.name,
      userScore: trait.score,
      characterScore: this.getCharacterTraitScore(mainCharacter, trait.name),
      similarity: this.calculateSimilarity(
        trait.score,
        this.getCharacterTraitScore(mainCharacter, trait.name)
      ),
      weight: this.getTraitWeight(mainCharacter, trait.name),
      examples: trait.examples,
    }));

    // Process alternative matches
    const alternativeMatchPromises = grokResponse.alternativeMatches
      .map(async (alt) => {
        const character = await this.getCharacterWithFallback(
          alt.characterId as CharacterType
        );
        return {
          character,
          confidence: alt.confidence,
          primaryReason: alt.reason,
        };
      });
    
    const allAlternativeMatches = await Promise.all(alternativeMatchPromises);
    const alternativeMatches: AlternativeMatch[] = allAlternativeMatches
      .filter((alt) => alt.character.id !== mainCharacter.id) // Remove duplicates
      .slice(0, 3); // Limit to top 3

    // Calculate metadata
    const metadata: MatchMetadata = {
      totalTraitsCompared: matchedTraits.length,
      strongMatches: matchedTraits.filter((t) => t.similarity > 80).length,
      weakMatches: matchedTraits.filter((t) => t.similarity < 50).length,
      processingTimeMs: processingTimeMs + (Date.now() - startTime),
      algorithm: 'grok-enhanced-v1',
    };

    return {
      character: mainCharacter,
      confidence: Math.min(100, Math.max(0, grokResponse.character.confidence)),
      matchingTraits: matchedTraits,
      explanation: grokResponse.explanation,
      alternativeMatches,
      matchMetadata: metadata,
    };
  }

  /**
   * Get character with fallback to default if not found
   */
  private async getCharacterWithFallback(
    characterId: CharacterType
  ): Promise<SiliconValleyCharacter> {
    const character = await getCharacterById(characterId);
    if (character) {
      return character;
    }

    // Fallback to Richard Hendricks if character not found
    console.warn(
      `Character ${characterId} not found, falling back to Richard Hendricks`
    );
    return await getCharacterById(CharacterType.RICHARD_HENDRICKS) || {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      description: 'Default character',
      personality: {} as any,
      appearance: {} as any,
      quotes: [],
      matchCriteria: {} as any,
      popularity: 0
    };
  }

  /**
   * Get a character's score for a specific trait
   */
  private getCharacterTraitScore(
    character: SiliconValleyCharacter,
    traitName: string
  ): number {
    const trait = character.personality.traits.find(
      (t) => t.name.toLowerCase() === traitName.toLowerCase()
    );
    return trait?.score || 50; // Default to neutral if trait not found
  }

  /**
   * Calculate similarity between user and character trait scores
   */
  private calculateSimilarity(
    userScore: number,
    characterScore: number
  ): number {
    const difference = Math.abs(userScore - characterScore);
    const maxDifference = 100;
    return Math.round(((maxDifference - difference) / maxDifference) * 100);
  }

  /**
   * Get the weight for a trait in character matching
   */
  private getTraitWeight(
    character: SiliconValleyCharacter,
    traitName: string
  ): number {
    const weighting = character.matchCriteria.weightings.find(
      (w) => w.traitName.toLowerCase() === traitName.toLowerCase()
    );
    return weighting?.weight || 1.0; // Default weight
  }

  /**
   * Validate that a character ID exists in our database
   */
  public validateCharacterId(characterId: string): boolean {
    return Object.values(CharacterType).includes(characterId as CharacterType);
  }

  /**
   * Get all available character IDs
   */
  public getAvailableCharacterIds(): CharacterType[] {
    return Object.values(CharacterType);
  }

  /**
   * Get character suggestions based on traits
   */
  public async suggestCharactersByTraits(traits: string[]): Promise<SiliconValleyCharacter[]> {
    const characters = await getAllCharacters();
    const suggestions = characters
      .map((character) => {
        const matchingTraits = traits.filter(
          (trait) =>
            character.personality.traits.some((ct) =>
              ct.name.toLowerCase().includes(trait.toLowerCase())
            ) ||
            character.matchCriteria.requiredTraits.some((rt) =>
              rt.toLowerCase().includes(trait.toLowerCase())
            ) ||
            character.matchCriteria.preferredTraits.some((pt) =>
              pt.toLowerCase().includes(trait.toLowerCase())
            )
        );

        return {
          character,
          matchCount: matchingTraits.length,
          matchRatio: matchingTraits.length / traits.length,
        };
      })
      .filter((suggestion) => suggestion.matchCount > 0)
      .sort((a, b) => {
        // Sort by match ratio first, then by popularity
        if (a.matchRatio !== b.matchRatio) {
          return b.matchRatio - a.matchRatio;
        }
        return b.character.popularity - a.character.popularity;
      })
      .slice(0, 5)
      .map((suggestion) => suggestion.character);

    return suggestions;
  }

  /**
   * Get character visual assets for UI rendering
   */
  public async getCharacterAssets(characterId: CharacterType): Promise<{
    imageUrl: string;
    color: string;
    icon: string;
    backgroundColor: string;
  } | null> {
    const character = await getCharacterById(characterId);
    return character ? character.appearance : null;
  }

  /**
   * Get random character quote
   */
  public async getRandomQuote(characterId: CharacterType): Promise<string | null> {
    const character = await getCharacterById(characterId);
    if (!character || character.quotes.length === 0) {
      return null;
    }

    const randomIndex = Math.floor(Math.random() * character.quotes.length);
    return character.quotes[randomIndex];
  }
}

// Export singleton instance
export const characterLookupService = new CharacterLookupService();
