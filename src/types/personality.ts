/**
 * Personality analysis and trait-related data models
 */

export interface PersonalityAnalysis {
  traits: PersonalityTrait[];
  communicationStyle: CommunicationStyle;
  humorPatterns: HumorPattern[];
  technicalLanguageUsage: number; // 0-100 scale
  confidence: number; // 0-100 scale
  analysisMetadata: AnalysisMetadata;
}

export interface PersonalityTrait {
  name: string;
  score: number; // 0-100 scale
  description: string;
  examples: string[]; // Examples from tweets that demonstrate this trait
}

export interface CommunicationStyle {
  formality: number; // 0-100 scale (0 = very casual, 100 = very formal)
  directness: number; // 0-100 scale (0 = indirect, 100 = very direct)
  emotiveness: number; // 0-100 scale (0 = stoic, 100 = very emotional)
  technicality: number; // 0-100 scale (0 = simple language, 100 = highly technical)
  sarcasm: number; // 0-100 scale (0 = literal, 100 = highly sarcastic)
}

export interface HumorPattern {
  type: HumorType;
  frequency: number; // 0-100 scale
  examples: string[];
}

export enum HumorType {
  SARCASTIC = 'sarcastic',
  SELF_DEPRECATING = 'self_deprecating',
  OBSERVATIONAL = 'observational',
  ABSURD = 'absurd',
  TECHNICAL = 'technical',
  DARK = 'dark',
  WHOLESOME = 'wholesome',
  NONE = 'none',
}

export interface AnalysisMetadata {
  tweetsAnalyzed: number;
  analysisDate: Date;
  aiModel: string;
  processingTimeMs: number;
  tokenUsage: {
    input: number;
    output: number;
    total: number;
  };
}
