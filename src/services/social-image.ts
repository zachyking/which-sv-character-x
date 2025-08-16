/**
 * Social Image Generation Service
 * Generates shareable images for social media platforms
 */

import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

export interface SocialImageOptions {
  width?: number;
  height?: number;
  format?: 'png' | 'jpeg' | 'webp';
  quality?: number;
  platform?: 'twitter' | 'facebook' | 'instagram' | 'linkedin' | 'generic';
}

export interface SocialImageData {
  characterName: string;
  confidence: number;
  explanation: string;
  characterId: string;
  username?: string;
}

export class SocialImageService {
  private static readonly PLATFORM_DIMENSIONS = {
    twitter: { width: 1200, height: 675 }, // 16:9 aspect ratio
    facebook: { width: 1200, height: 630 }, // 1.91:1 aspect ratio
    instagram: { width: 1080, height: 1080 }, // 1:1 aspect ratio
    linkedin: { width: 1200, height: 627 }, // 1.91:1 aspect ratio
    generic: { width: 1200, height: 630 }, // Default to Facebook dimensions
  };

  private static readonly CHARACTER_COLORS = {
    richard_hendricks: '#2563eb',
    erlich_bachman: '#dc2626',
    bertram_gilfoyle: '#374151',
    dinesh_chugtai: '#7c3aed',
    jared_dunn: '#059669',
    gavin_belson: '#dc2626',
    peter_gregory: '#6b7280',
    laurie_bream: '#1f2937',
    russ_hanneman: '#f59e0b',
    monica_hall: '#8b5cf6',
    big_head: '#10b981',
  };

  private static readonly CHARACTER_EMOJIS = {
    richard_hendricks: '💻',
    erlich_bachman: '🚬',
    bertram_gilfoyle: '🖤',
    dinesh_chugtai: '🤓',
    jared_dunn: '😊',
    gavin_belson: '👑',
    peter_gregory: '🧠',
    laurie_bream: '📊',
    russ_hanneman: '🚗',
    monica_hall: '💼',
    big_head: '🤷‍♂️',
  };

  /**
   * Extract social image data from analysis result
   */
  static extractImageData(
    result: CharacterMatch | GrokCharacterAnalysis,
    username?: string
  ): SocialImageData {
    // Normalize the result data structure
    const character = 'character' in result ? result.character : result;
    const explanation = 'explanation' in result ? result.explanation : '';

    // Get confidence from the right place
    const confidence = (() => {
      if ('character' in result && 'confidence' in result.character) {
        return result.character.confidence;
      }
      if ('confidence' in result) {
        return result.confidence;
      }
      return 0;
    })();

    // Character name mapping
    const characterNames: Record<string, string> = {
      richard_hendricks: 'Richard Hendricks',
      erlich_bachman: 'Erlich Bachman',
      bertram_gilfoyle: 'Bertram Gilfoyle',
      dinesh_chugtai: 'Dinesh Chugtai',
      jared_dunn: 'Jared Dunn',
      gavin_belson: 'Gavin Belson',
      peter_gregory: 'Peter Gregory',
      laurie_bream: 'Laurie Bream',
      russ_hanneman: 'Russ Hanneman',
      monica_hall: 'Monica Hall',
      big_head: 'Nelson "Big Head" Bighetti',
    };

    const characterName =
      characterNames[character.id] || character.name || 'Unknown Character';

    return {
      characterName,
      confidence,
      explanation: explanation.slice(0, 200), // Truncate for image
      characterId: character.id,
      username,
    };
  }

  /**
   * Generate a shareable image URL using a service like Vercel's OG Image Generation
   * or a custom image generation endpoint
   */
  static generateImageUrl(
    data: SocialImageData,
    options: SocialImageOptions = {}
  ): string {
    const { platform = 'generic', format = 'png', quality = 90 } = options;

    const dimensions = this.PLATFORM_DIMENSIONS[platform];
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://siliconvalleymatcher.com';

    // Build query parameters for the image generation endpoint
    const params = new URLSearchParams({
      character: data.characterId,
      name: data.characterName,
      confidence: data.confidence.toString(),
      explanation: data.explanation,
      width: dimensions.width.toString(),
      height: dimensions.height.toString(),
      format,
      quality: quality.toString(),
      platform,
    });

    if (data.username) {
      params.set('username', data.username);
    }

    return `${baseUrl}/api/og?${params.toString()}`;
  }

  /**
   * Generate SVG-based social image (for lightweight sharing)
   */
  static generateSVGImage(
    data: SocialImageData,
    options: SocialImageOptions = {}
  ): string {
    const { platform = 'generic' } = options;
    const dimensions = this.PLATFORM_DIMENSIONS[platform];
    const color =
      this.CHARACTER_COLORS[
        data.characterId as keyof typeof this.CHARACTER_COLORS
      ] || '#6b7280';
    const emoji =
      this.CHARACTER_EMOJIS[
        data.characterId as keyof typeof this.CHARACTER_EMOJIS
      ] || '❓';

    const usernameText = data.username ? `@${data.username} is` : 'I am';

    const svg = `
      <svg width="${dimensions.width}" height="${dimensions.height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${color};stop-opacity:0.1" />
            <stop offset="100%" style="stop-color:${color};stop-opacity:0.3" />
          </linearGradient>
        </defs>
        
        <!-- Background -->
        <rect width="100%" height="100%" fill="url(#bg)" />
        
        <!-- Main content area -->
        <rect x="60" y="60" width="${dimensions.width - 120}" height="${dimensions.height - 120}" 
              fill="white" rx="20" opacity="0.95" />
        
        <!-- Character emoji -->
        <text x="${dimensions.width / 2}" y="180" text-anchor="middle" 
              font-size="80" font-family="system-ui, sans-serif">${emoji}</text>
        
        <!-- Main text -->
        <text x="${dimensions.width / 2}" y="260" text-anchor="middle" 
              font-size="36" font-weight="bold" font-family="system-ui, sans-serif" fill="${color}">
          ${usernameText}
        </text>
        
        <text x="${dimensions.width / 2}" y="310" text-anchor="middle" 
              font-size="42" font-weight="bold" font-family="system-ui, sans-serif" fill="#1f2937">
          ${data.characterName}
        </text>
        
        <!-- Confidence -->
        <text x="${dimensions.width / 2}" y="360" text-anchor="middle" 
              font-size="24" font-family="system-ui, sans-serif" fill="#6b7280">
          ${data.confidence}% Match
        </text>
        
        <!-- Call to action -->
        <text x="${dimensions.width / 2}" y="420" text-anchor="middle" 
              font-size="20" font-family="system-ui, sans-serif" fill="#374151">
          Find out which Silicon Valley character you are!
        </text>
        
        <!-- URL -->
        <text x="${dimensions.width / 2}" y="450" text-anchor="middle" 
              font-size="18" font-family="system-ui, sans-serif" fill="${color}">
          siliconvalleymatcher.com
        </text>
        
        <!-- Confidence bar -->
        <rect x="${dimensions.width / 2 - 150}" y="480" width="300" height="8" 
              fill="#e5e7eb" rx="4" />
        <rect x="${dimensions.width / 2 - 150}" y="480" width="${(data.confidence / 100) * 300}" height="8" 
              fill="${color}" rx="4" />
      </svg>
    `;

    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }

  /**
   * Generate pre-made social media assets for each character
   */
  static getPreMadeAsset(
    characterId: string,
    platform: string = 'generic'
  ): string {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://siliconvalleymatcher.com';
    return `${baseUrl}/assets/social/${characterId}-${platform}.png`;
  }

  /**
   * Generate meta tags for social sharing
   */
  static generateMetaTags(
    data: SocialImageData,
    options: SocialImageOptions = {}
  ): Record<string, string> {
    const imageUrl = this.generateImageUrl(data, options);
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://siliconvalleymatcher.com';

    const title = `I'm ${data.characterName} from Silicon Valley!`;
    const description = `${data.confidence}% match! ${data.explanation.slice(0, 100)}... Find out which character you are!`;

    return {
      // Open Graph (Facebook, LinkedIn)
      'og:title': title,
      'og:description': description,
      'og:image': imageUrl,
      'og:image:width':
        this.PLATFORM_DIMENSIONS[
          options.platform || 'generic'
        ].width.toString(),
      'og:image:height':
        this.PLATFORM_DIMENSIONS[
          options.platform || 'generic'
        ].height.toString(),
      'og:type': 'website',
      'og:url': baseUrl,
      'og:site_name': 'Silicon Valley Crypto Matcher',

      // Twitter Cards
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': imageUrl,
      'twitter:site': '@siliconvalleymatcher', // Replace with actual Twitter handle

      // General meta
      description: description,
      image: imageUrl,
    };
  }

  /**
   * Download image as file (for user convenience)
   */
  static async downloadImage(
    data: SocialImageData,
    options: SocialImageOptions = {},
    filename?: string
  ): Promise<void> {
    try {
      const imageUrl = this.generateImageUrl(data, options);
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download =
        filename || `${data.characterId}-match.${options.format || 'png'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download image:', error);
      throw new Error('Failed to download image');
    }
  }

  /**
   * Validate image generation parameters
   */
  static validateOptions(options: SocialImageOptions): boolean {
    const { width, height, quality, format, platform } = options;

    if (width && (width < 100 || width > 2000)) return false;
    if (height && (height < 100 || height > 2000)) return false;
    if (quality && (quality < 1 || quality > 100)) return false;
    if (format && !['png', 'jpeg', 'webp'].includes(format)) return false;
    if (platform && !Object.keys(this.PLATFORM_DIMENSIONS).includes(platform))
      return false;

    return true;
  }
}
