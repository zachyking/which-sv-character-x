/**
 * Silicon Valley character data models and matching interfaces
 */

import { PersonalityTrait, CommunicationStyle, HumorType } from './personality';

export interface SiliconValleyCharacter {
  id: string;
  name: string;
  description: string;
  personality: CharacterPersonality;
  appearance: CharacterAppearance;
  quotes: string[];
  matchCriteria: MatchingCriteria;
  popularity: number; // For tie-breaking in matches
}

export interface CharacterPersonality {
  traits: PersonalityTrait[];
  communicationStyle: CommunicationStyle;
  humorType: HumorType[];
  technicalLevel: number; // 0-100 scale
  confidence: number; // Character's self-confidence level
  quirks: string[]; // Unique behavioral patterns
}

export interface CharacterAppearance {
  imageUrl: string;
  color: string; // Primary color for UI theming
  icon: string; // Icon identifier
  backgroundColor: string; // Background color for cards
}

export interface MatchingCriteria {
  requiredTraits: string[]; // Traits that must be present for a match
  preferredTraits: string[]; // Traits that increase match confidence
  disqualifyingTraits: string[]; // Traits that prevent a match
  minConfidenceThreshold: number; // Minimum confidence for this character
  weightings: TraitWeighting[]; // How much each trait matters for this character
}

export interface TraitWeighting {
  traitName: string;
  weight: number; // Multiplier for this trait's importance (0.1 - 3.0)
}

export interface CharacterMatch {
  character: SiliconValleyCharacter;
  confidence: number; // 0-100 scale
  matchingTraits: MatchedTrait[];
  explanation: string;
  alternativeMatches: AlternativeMatch[];
  matchMetadata: MatchMetadata;
}

export interface MatchedTrait {
  traitName: string;
  userScore: number;
  characterScore: number;
  similarity: number; // How similar the scores are (0-100)
  weight: number; // How important this trait was in the match
  examples: string[]; // Tweet examples that demonstrate this trait
}

export interface AlternativeMatch {
  character: SiliconValleyCharacter;
  confidence: number;
  primaryReason: string; // Why this was considered
}

export interface MatchMetadata {
  totalTraitsCompared: number;
  strongMatches: number; // Traits with >80% similarity
  weakMatches: number; // Traits with <50% similarity
  processingTimeMs: number;
  algorithm: string; // Which matching algorithm was used
}

// Enum for all Silicon Valley characters
export enum CharacterType {
  RICHARD_HENDRICKS = 'richard_hendricks',
  ERLICH_BACHMAN = 'erlich_bachman',
  BERTRAM_GILFOYLE = 'bertram_gilfoyle',
  DINESH_CHUGTAI = 'dinesh_chugtai',
  JARED_DUNN = 'jared_dunn',
  GAVIN_BELSON = 'gavin_belson',
  PETER_GREGORY = 'peter_gregory',
  LAURIE_BREAM = 'laurie_bream',
  RUSS_HANNEMAN = 'russ_hanneman',
  MONICA_HALL = 'monica_hall',
  BIG_HEAD = 'big_head',
}
