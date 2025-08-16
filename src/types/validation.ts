/**
 * Validation functions for data integrity
 */

import { Tweet, TwitterProfile } from './twitter';
import {
  PersonalityAnalysis,
  PersonalityTrait,
  CommunicationStyle,
} from './personality';
import { CharacterMatch, SiliconValleyCharacter } from './character';
import { AnalysisRequest } from './analysis';

// Twitter validation functions
export function isValidTweet(tweet: any): tweet is Tweet {
  return (
    typeof tweet === 'object' &&
    typeof tweet.id === 'string' &&
    typeof tweet.text === 'string' &&
    tweet.text.length > 0 &&
    tweet.createdAt instanceof Date &&
    typeof tweet.isRetweet === 'boolean' &&
    isValidTweetMetrics(tweet.metrics)
  );
}

export function isValidTweetMetrics(metrics: any): boolean {
  return (
    typeof metrics === 'object' &&
    typeof metrics.retweetCount === 'number' &&
    typeof metrics.likeCount === 'number' &&
    typeof metrics.replyCount === 'number' &&
    typeof metrics.quoteCount === 'number' &&
    metrics.retweetCount >= 0 &&
    metrics.likeCount >= 0 &&
    metrics.replyCount >= 0 &&
    metrics.quoteCount >= 0
  );
}

export function isValidTwitterProfile(profile: any): profile is TwitterProfile {
  return (
    typeof profile === 'object' &&
    typeof profile.id === 'string' &&
    typeof profile.username === 'string' &&
    typeof profile.displayName === 'string' &&
    typeof profile.profileImageUrl === 'string' &&
    typeof profile.followersCount === 'number' &&
    typeof profile.followingCount === 'number' &&
    typeof profile.tweetCount === 'number' &&
    typeof profile.verified === 'boolean' &&
    profile.createdAt instanceof Date &&
    profile.followersCount >= 0 &&
    profile.followingCount >= 0 &&
    profile.tweetCount >= 0
  );
}

export function isValidUsername(username: string): boolean {
  // Twitter username validation rules
  const usernameRegex = /^[a-zA-Z0-9_]{1,15}$/;
  return usernameRegex.test(username);
}

// Personality analysis validation functions
export function isValidPersonalityAnalysis(
  analysis: any
): analysis is PersonalityAnalysis {
  return (
    typeof analysis === 'object' &&
    Array.isArray(analysis.traits) &&
    analysis.traits.every(isValidPersonalityTrait) &&
    isValidCommunicationStyle(analysis.communicationStyle) &&
    Array.isArray(analysis.humorPatterns) &&
    typeof analysis.technicalLanguageUsage === 'number' &&
    typeof analysis.confidence === 'number' &&
    isValidScore(analysis.technicalLanguageUsage) &&
    isValidScore(analysis.confidence)
  );
}

export function isValidPersonalityTrait(trait: any): trait is PersonalityTrait {
  return (
    typeof trait === 'object' &&
    typeof trait.name === 'string' &&
    typeof trait.score === 'number' &&
    typeof trait.description === 'string' &&
    Array.isArray(trait.examples) &&
    trait.examples.every((example: any) => typeof example === 'string') &&
    isValidScore(trait.score) &&
    trait.name.length > 0 &&
    trait.description.length > 0
  );
}

export function isValidCommunicationStyle(
  style: any
): style is CommunicationStyle {
  return (
    typeof style === 'object' &&
    typeof style.formality === 'number' &&
    typeof style.directness === 'number' &&
    typeof style.emotiveness === 'number' &&
    typeof style.technicality === 'number' &&
    typeof style.sarcasm === 'number' &&
    isValidScore(style.formality) &&
    isValidScore(style.directness) &&
    isValidScore(style.emotiveness) &&
    isValidScore(style.technicality) &&
    isValidScore(style.sarcasm)
  );
}

// Character validation functions
export function isValidCharacterMatch(match: any): match is CharacterMatch {
  return (
    typeof match === 'object' &&
    isValidSiliconValleyCharacter(match.character) &&
    typeof match.confidence === 'number' &&
    typeof match.explanation === 'string' &&
    Array.isArray(match.matchingTraits) &&
    Array.isArray(match.alternativeMatches) &&
    isValidScore(match.confidence) &&
    match.explanation.length > 0
  );
}

export function isValidSiliconValleyCharacter(
  character: any
): character is SiliconValleyCharacter {
  return (
    typeof character === 'object' &&
    typeof character.id === 'string' &&
    typeof character.name === 'string' &&
    typeof character.description === 'string' &&
    typeof character.personality === 'object' &&
    typeof character.appearance === 'object' &&
    Array.isArray(character.quotes) &&
    typeof character.matchCriteria === 'object' &&
    typeof character.popularity === 'number' &&
    character.id.length > 0 &&
    character.name.length > 0 &&
    character.description.length > 0 &&
    character.quotes.every((quote: any) => typeof quote === 'string') &&
    isValidScore(character.popularity)
  );
}

// Request validation functions
export function isValidAnalysisRequest(
  request: any
): request is AnalysisRequest {
  return (
    typeof request === 'object' &&
    typeof request.username === 'string' &&
    isValidUsername(request.username) &&
    (request.forceRefresh === undefined ||
      typeof request.forceRefresh === 'boolean') &&
    (request.includeRetweets === undefined ||
      typeof request.includeRetweets === 'boolean') &&
    (request.maxTweets === undefined ||
      (typeof request.maxTweets === 'number' &&
        request.maxTweets > 0 &&
        request.maxTweets <= 1000)) &&
    (request.clientId === undefined || typeof request.clientId === 'string')
  );
}

// Utility validation functions
export function isValidScore(score: number): boolean {
  return (
    typeof score === 'number' && score >= 0 && score <= 100 && !isNaN(score)
  );
}

export function isValidConfidence(confidence: number): boolean {
  return isValidScore(confidence) && confidence >= 10; // Minimum confidence threshold
}

export function isValidDate(date: any): date is Date {
  return date instanceof Date && !isNaN(date.getTime());
}

export function sanitizeText(text: string): string {
  // Remove potentially harmful content and normalize text
  return text
    .trim()
    .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
    .replace(/\s+/g, ' ') // Normalize whitespace
    .substring(0, 10000); // Limit length
}

export function validateTweetArray(tweets: any[]): Tweet[] {
  if (!Array.isArray(tweets)) {
    throw new Error('Tweets must be an array');
  }

  const validTweets = tweets.filter(isValidTweet);

  if (validTweets.length === 0) {
    throw new Error('No valid tweets found in the provided data');
  }

  if (validTweets.length < tweets.length) {
    console.warn(
      `Filtered out ${tweets.length - validTweets.length} invalid tweets`
    );
  }

  return validTweets;
}

// Error classes for validation failures
export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public value?: any
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class TwitterValidationError extends ValidationError {
  constructor(message: string, field?: string, value?: any) {
    super(message, field, value);
    this.name = 'TwitterValidationError';
  }
}

export class PersonalityValidationError extends ValidationError {
  constructor(message: string, field?: string, value?: any) {
    super(message, field, value);
    this.name = 'PersonalityValidationError';
  }
}

export class CharacterValidationError extends ValidationError {
  constructor(message: string, field?: string, value?: any) {
    super(message, field, value);
    this.name = 'CharacterValidationError';
  }
}
