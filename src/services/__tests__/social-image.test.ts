import { SocialImageService } from '../social-image';
import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

// Mock window.location
delete (window as any).location;
(window as any).location = {
  origin: 'https://test.com',
};

// Mock fetch for download tests
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

// Mock URL and Blob for download tests
global.URL.createObjectURL = jest.fn(() => 'mock-blob-url');
global.URL.revokeObjectURL = jest.fn();

describe('SocialImageService', () => {
  const mockCharacterMatch: CharacterMatch = {
    character: {
      id: 'richard_hendricks',
      name: 'Richard Hendricks',
      description: 'Founder of Pied Piper',
      personality: {
        traits: [],
        communicationStyle: 'analytical',
        humorType: [],
        technicalLevel: 95,
        confidence: 60,
        quirks: [],
      },
      appearance: {
        imageUrl: '/characters/richard.jpg',
        color: '#2563eb',
        icon: '💻',
        backgroundColor: '#dbeafe',
      },
      quotes: ["We're going to make the world a better place"],
      matchCriteria: {
        requiredTraits: [],
        preferredTraits: [],
        disqualifyingTraits: [],
        minConfidenceThreshold: 50,
        weightings: [],
      },
      popularity: 85,
    },
    confidence: 87,
    matchingTraits: [],
    explanation:
      'You match Richard because you are analytical and technical, with a strong focus on building innovative solutions.',
    alternativeMatches: [],
    matchMetadata: {
      totalTraitsCompared: 10,
      strongMatches: 5,
      weakMatches: 2,
      processingTimeMs: 1500,
      algorithm: 'weighted-similarity',
    },
  };

  const mockGrokAnalysis: GrokCharacterAnalysis = {
    character: {
      id: 'erlich_bachman',
      name: 'Erlich Bachman',
      confidence: 92,
    },
    explanation:
      'You match Erlich because you are confident and entrepreneurial with a flair for the dramatic.',
    traits: [
      {
        name: 'confidence',
        score: 95,
        examples: ['Example tweet about confidence'],
      },
    ],
    alternativeMatches: [
      {
        characterId: 'russ_hanneman',
        confidence: 78,
        reason: 'Also very confident',
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('extractImageData', () => {
    it('extracts data from CharacterMatch correctly', () => {
      const data = SocialImageService.extractImageData(
        mockCharacterMatch,
        'testuser'
      );

      expect(data).toEqual({
        characterName: 'Richard Hendricks',
        confidence: 87,
        explanation:
          'You match Richard because you are analytical and technical, with a strong focus on building innovative solutions.',
        characterId: 'richard_hendricks',
        username: 'testuser',
      });
    });

    it('extracts data from GrokCharacterAnalysis correctly', () => {
      const data = SocialImageService.extractImageData(mockGrokAnalysis);

      expect(data).toEqual({
        characterName: 'Erlich Bachman',
        confidence: 92,
        explanation:
          'You match Erlich because you are confident and entrepreneurial with a flair for the dramatic.',
        characterId: 'erlich_bachman',
        username: undefined,
      });
    });

    it('truncates long explanations', () => {
      const longExplanationResult = {
        ...mockCharacterMatch,
        explanation:
          'This is a very long explanation that exceeds 200 characters and should be truncated to ensure that the social media image generation works properly and does not overflow with too much text content that would make the image unreadable and unprofessional looking.',
      };

      const data = SocialImageService.extractImageData(longExplanationResult);

      expect(data.explanation.length).toBeLessThanOrEqual(200);
      expect(data.explanation).toBe(
        'This is a very long explanation that exceeds 200 characters and should be truncated to ensure that the social media image generation works properly and does not overflow with too much text'
      );
    });

    it('handles unknown character IDs gracefully', () => {
      const unknownCharacterResult = {
        ...mockGrokAnalysis,
        character: {
          id: 'unknown_character' as any,
          name: 'Custom Character',
          confidence: 75,
        },
      };

      const data = SocialImageService.extractImageData(unknownCharacterResult);

      expect(data.characterName).toBe('Custom Character');
      expect(data.characterId).toBe('unknown_character');
    });

    it('handles missing confidence gracefully', () => {
      const noConfidenceResult = {
        character: {
          id: 'richard_hendricks',
          name: 'Richard Hendricks',
        },
        explanation: 'Test explanation',
      };

      const data = SocialImageService.extractImageData(
        noConfidenceResult as any
      );

      expect(data.confidence).toBe(0);
    });
  });

  describe('generateImageUrl', () => {
    it('generates correct URL with default options', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const url = SocialImageService.generateImageUrl(data);

      expect(url).toContain('https://test.com/api/og');
      expect(url).toContain('character=richard_hendricks');
      expect(url).toContain('name=Richard%20Hendricks');
      expect(url).toContain('confidence=87');
      expect(url).toContain('width=1200');
      expect(url).toContain('height=630');
      expect(url).toContain('format=png');
      expect(url).toContain('platform=generic');
    });

    it('generates URL with custom options', () => {
      const data = SocialImageService.extractImageData(
        mockCharacterMatch,
        'testuser'
      );
      const url = SocialImageService.generateImageUrl(data, {
        platform: 'twitter',
        format: 'jpeg',
        quality: 80,
      });

      expect(url).toContain('platform=twitter');
      expect(url).toContain('format=jpeg');
      expect(url).toContain('quality=80');
      expect(url).toContain('width=1200');
      expect(url).toContain('height=675'); // Twitter dimensions
      expect(url).toContain('username=testuser');
    });

    it('uses correct dimensions for different platforms', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);

      const platforms = [
        { platform: 'twitter', width: 1200, height: 675 },
        { platform: 'facebook', width: 1200, height: 630 },
        { platform: 'instagram', width: 1080, height: 1080 },
        { platform: 'linkedin', width: 1200, height: 627 },
      ];

      platforms.forEach(({ platform, width, height }) => {
        const url = SocialImageService.generateImageUrl(data, {
          platform: platform as any,
        });
        expect(url).toContain(`width=${width}`);
        expect(url).toContain(`height=${height}`);
      });
    });
  });

  describe('generateSVGImage', () => {
    it('generates valid SVG with correct dimensions', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const svg = SocialImageService.generateSVGImage(data);

      expect(svg).toContain('data:image/svg+xml;base64,');

      // Decode and check SVG content
      const svgContent = atob(svg.split(',')[1]);
      expect(svgContent).toContain('<svg width="1200" height="630"');
      expect(svgContent).toContain('Richard Hendricks');
      expect(svgContent).toContain('87% Match');
      expect(svgContent).toContain('💻'); // Richard's emoji
      expect(svgContent).toContain('#2563eb'); // Richard's color
    });

    it('generates SVG with username when provided', () => {
      const data = SocialImageService.extractImageData(
        mockCharacterMatch,
        'testuser'
      );
      const svg = SocialImageService.generateSVGImage(data);

      const svgContent = atob(svg.split(',')[1]);
      expect(svgContent).toContain('@testuser is');
    });

    it('generates SVG without username when not provided', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const svg = SocialImageService.generateSVGImage(data);

      const svgContent = atob(svg.split(',')[1]);
      expect(svgContent).toContain('I am');
      expect(svgContent).not.toContain('@');
    });

    it('uses correct platform dimensions', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const svg = SocialImageService.generateSVGImage(data, {
        platform: 'instagram',
      });

      const svgContent = atob(svg.split(',')[1]);
      expect(svgContent).toContain('<svg width="1080" height="1080"');
    });

    it('handles unknown characters gracefully', () => {
      const unknownData = {
        characterName: 'Unknown Character',
        confidence: 50,
        explanation: 'Test explanation',
        characterId: 'unknown_character',
      };

      const svg = SocialImageService.generateSVGImage(unknownData);
      const svgContent = atob(svg.split(',')[1]);

      expect(svgContent).toContain('Unknown Character');
      expect(svgContent).toContain('❓'); // Default emoji
      expect(svgContent).toContain('#6b7280'); // Default color
    });
  });

  describe('getPreMadeAsset', () => {
    it('generates correct pre-made asset URL', () => {
      const url = SocialImageService.getPreMadeAsset(
        'richard_hendricks',
        'twitter'
      );

      expect(url).toBe(
        'https://test.com/assets/social/richard_hendricks-twitter.png'
      );
    });

    it('uses generic platform by default', () => {
      const url = SocialImageService.getPreMadeAsset('erlich_bachman');

      expect(url).toBe(
        'https://test.com/assets/social/erlich_bachman-generic.png'
      );
    });
  });

  describe('generateMetaTags', () => {
    it('generates complete meta tags', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const metaTags = SocialImageService.generateMetaTags(data);

      expect(metaTags['og:title']).toBe(
        "I'm Richard Hendricks from Silicon Valley!"
      );
      expect(metaTags['og:description']).toContain('87% match!');
      expect(metaTags['og:image']).toContain('/api/og');
      expect(metaTags['og:image:width']).toBe('1200');
      expect(metaTags['og:image:height']).toBe('630');
      expect(metaTags['og:type']).toBe('website');
      expect(metaTags['og:url']).toBe('https://test.com');
      expect(metaTags['og:site_name']).toBe('Silicon Valley Crypto Matcher');

      expect(metaTags['twitter:card']).toBe('summary_large_image');
      expect(metaTags['twitter:title']).toBe(
        "I'm Richard Hendricks from Silicon Valley!"
      );
      expect(metaTags['twitter:description']).toContain('87% match!');
      expect(metaTags['twitter:image']).toContain('/api/og');
      expect(metaTags['twitter:site']).toBe('@siliconvalleymatcher');

      expect(metaTags['description']).toContain('87% match!');
      expect(metaTags['image']).toContain('/api/og');
    });

    it('truncates long descriptions', () => {
      const longExplanationResult = {
        ...mockCharacterMatch,
        explanation:
          'This is a very long explanation that should be truncated in the meta description to ensure it fits within social media platform limits and provides a good user experience.',
      };

      const data = SocialImageService.extractImageData(longExplanationResult);
      const metaTags = SocialImageService.generateMetaTags(data);

      expect(metaTags['og:description'].length).toBeLessThan(200);
      expect(metaTags['og:description']).toContain('...');
    });

    it('uses platform-specific dimensions', () => {
      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const metaTags = SocialImageService.generateMetaTags(data, {
        platform: 'twitter',
      });

      expect(metaTags['og:image:width']).toBe('1200');
      expect(metaTags['og:image:height']).toBe('675'); // Twitter dimensions
    });
  });

  describe('downloadImage', () => {
    beforeEach(() => {
      // Mock DOM methods
      document.createElement = jest.fn().mockReturnValue({
        href: '',
        download: '',
        click: jest.fn(),
      });
      document.body.appendChild = jest.fn();
      document.body.removeChild = jest.fn();
    });

    it('downloads image successfully', async () => {
      const mockBlob = new Blob(['fake image data'], { type: 'image/png' });
      mockFetch.mockResolvedValueOnce({
        blob: () => Promise.resolve(mockBlob),
      } as Response);

      const data = SocialImageService.extractImageData(mockCharacterMatch);

      await SocialImageService.downloadImage(
        data,
        { format: 'png' },
        'custom-filename.png'
      );

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/og')
      );
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(document.createElement).toHaveBeenCalledWith('a');
    });

    it('uses default filename when not provided', async () => {
      const mockBlob = new Blob(['fake image data'], { type: 'image/png' });
      mockFetch.mockResolvedValueOnce({
        blob: () => Promise.resolve(mockBlob),
      } as Response);

      const data = SocialImageService.extractImageData(mockCharacterMatch);
      const mockLink = { href: '', download: '', click: jest.fn() };
      document.createElement = jest.fn().mockReturnValue(mockLink);

      await SocialImageService.downloadImage(data);

      expect(mockLink.download).toBe('richard_hendricks-match.png');
    });

    it('handles download failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const data = SocialImageService.extractImageData(mockCharacterMatch);

      await expect(SocialImageService.downloadImage(data)).rejects.toThrow(
        'Failed to download image'
      );
    });
  });

  describe('validateOptions', () => {
    it('validates correct options', () => {
      const validOptions = {
        width: 1200,
        height: 630,
        quality: 90,
        format: 'png' as const,
        platform: 'twitter' as const,
      };

      expect(SocialImageService.validateOptions(validOptions)).toBe(true);
    });

    it('rejects invalid width', () => {
      expect(SocialImageService.validateOptions({ width: 50 })).toBe(false);
      expect(SocialImageService.validateOptions({ width: 3000 })).toBe(false);
    });

    it('rejects invalid height', () => {
      expect(SocialImageService.validateOptions({ height: 50 })).toBe(false);
      expect(SocialImageService.validateOptions({ height: 3000 })).toBe(false);
    });

    it('rejects invalid quality', () => {
      expect(SocialImageService.validateOptions({ quality: 0 })).toBe(false);
      expect(SocialImageService.validateOptions({ quality: 101 })).toBe(false);
    });

    it('rejects invalid format', () => {
      expect(SocialImageService.validateOptions({ format: 'gif' as any })).toBe(
        false
      );
    });

    it('rejects invalid platform', () => {
      expect(
        SocialImageService.validateOptions({ platform: 'tiktok' as any })
      ).toBe(false);
    });

    it('accepts empty options', () => {
      expect(SocialImageService.validateOptions({})).toBe(true);
    });
  });
});
