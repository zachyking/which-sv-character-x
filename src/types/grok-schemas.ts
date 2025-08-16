/**
 * Zod schemas for Grok AI structured output
 * These schemas define the expected structure of responses from Grok API
 */

import { z } from 'zod';

// Character ID enum schema
export const CharacterIdSchema = z.enum([
  'richard_hendricks',
  'erlich_bachman',
  'bertram_gilfoyle',
  'dinesh_chugtai',
  'jared_dunn',
  'gavin_belson',
  'peter_gregory',
  'laurie_bream',
  'russ_hanneman',
  'monica_hall',
  'big_head',
]);

// Trait analysis schema
export const TraitAnalysisSchema = z.object({
  name: z.string().min(1).max(100),
  score: z.number().min(0).max(100),
  examples: z
    .array(z.string())
    .max(5)
    .describe('Tweet examples showing this trait'),
});

// Alternative match schema
export const AlternativeMatchSchema = z.object({
  characterId: CharacterIdSchema,
  confidence: z.number().min(0).max(100),
  reason: z.string().min(10).max(500),
});

// Main character analysis response schema from Grok
export const GrokCharacterAnalysisSchema = z.object({
  character: z.object({
    id: CharacterIdSchema,
    name: z.string().min(1).max(50),
    confidence: z.number().min(0).max(100),
  }),
  explanation: z
    .string()
    .min(50)
    .max(2000)
    .describe(
      'Detailed explanation of why this character matches based on tweet analysis'
    ),
  traits: z
    .array(TraitAnalysisSchema)
    .min(3)
    .max(10)
    .describe('Key personality traits identified from tweets'),
  alternativeMatches: z
    .array(AlternativeMatchSchema)
    .max(3)
    .describe('Other characters that could potentially match'),
});

// Type inference from schemas
export type GrokCharacterAnalysis = z.infer<typeof GrokCharacterAnalysisSchema>;
export type TraitAnalysis = z.infer<typeof TraitAnalysisSchema>;
export type AlternativeMatch = z.infer<typeof AlternativeMatchSchema>;

// Validation functions
export function validateGrokResponse(data: unknown): GrokCharacterAnalysis {
  try {
    return GrokCharacterAnalysisSchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`Invalid Grok response structure: ${error.message}`);
    }
    throw error;
  }
}

// Schema for the structured output format that will be sent to Grok
export const GrokResponseFormatSchema = {
  type: 'json_schema' as const,
  json_schema: {
    name: 'character_analysis',
    description:
      "Analysis of Twitter user's personality matching to Silicon Valley characters",
    schema: {
      type: 'object',
      properties: {
        character: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              enum: [
                'richard_hendricks',
                'erlich_bachman',
                'bertram_gilfoyle',
                'dinesh_chugtai',
                'jared_dunn',
                'gavin_belson',
                'peter_gregory',
                'laurie_bream',
                'russ_hanneman',
                'monica_hall',
                'big_head',
              ],
            },
            name: {
              type: 'string',
              maxLength: 50,
            },
            confidence: {
              type: 'number',
              minimum: 0,
              maximum: 100,
            },
          },
          required: ['id', 'name', 'confidence'],
          additionalProperties: false,
        },
        explanation: {
          type: 'string',
          minLength: 50,
          maxLength: 2000,
          description:
            'Detailed explanation of why this character matches based on tweet analysis',
        },
        traits: {
          type: 'array',
          minItems: 3,
          maxItems: 10,
          items: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                minLength: 1,
                maxLength: 100,
              },
              score: {
                type: 'number',
                minimum: 0,
                maximum: 100,
              },
              examples: {
                type: 'array',
                maxItems: 5,
                items: {
                  type: 'string',
                },
                description: 'Tweet examples showing this trait',
              },
            },
            required: ['name', 'score', 'examples'],
            additionalProperties: false,
          },
        },
        alternativeMatches: {
          type: 'array',
          maxItems: 3,
          items: {
            type: 'object',
            properties: {
              characterId: {
                type: 'string',
                enum: [
                  'richard_hendricks',
                  'erlich_bachman',
                  'bertram_gilfoyle',
                  'dinesh_chugtai',
                  'jared_dunn',
                  'gavin_belson',
                  'peter_gregory',
                  'laurie_bream',
                  'russ_hanneman',
                  'monica_hall',
                  'big_head',
                ],
              },
              confidence: {
                type: 'number',
                minimum: 0,
                maximum: 100,
              },
              reason: {
                type: 'string',
                minLength: 10,
                maxLength: 500,
              },
            },
            required: ['characterId', 'confidence', 'reason'],
            additionalProperties: false,
          },
        },
      },
      required: ['character', 'explanation', 'traits', 'alternativeMatches'],
      additionalProperties: false,
    },
  },
};
