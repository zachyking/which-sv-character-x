'use client';

import { useState } from 'react';
import { CharacterMatch } from '@/types/character';
import { GrokCharacterAnalysis } from '@/types/grok-schemas';

export interface ShareButtonsProps {
  result: CharacterMatch | GrokCharacterAnalysis;
  username?: string;
  className?: string;
  onShare?: (platform: string) => void;
}

export default function ShareButtons({
  result,
  username,
  className = '',
  onShare,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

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
  const getCharacterName = (characterId: string): string => {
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
    return characterNames[characterId] || character.name || 'Unknown Character';
  };

  const characterName = getCharacterName(character.id);

  // Generate engaging share text
  const generateShareText = (
    platform: 'twitter' | 'facebook' | 'generic'
  ): string => {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://siliconvalleymatcher.com';
    const usernameText = username ? ` (analyzed @${username})` : '';

    const shareTexts = {
      twitter: `🚀 I'm ${characterName} from Silicon Valley! ${confidence}% match${usernameText} 

Find out which character YOU are! 👇
${baseUrl}

#SiliconValley #CryptoTwitter #TechPersonality`,

      facebook: `I just discovered I'm ${characterName} from Silicon Valley with a ${confidence}% match! ${explanation.slice(0, 100)}...

Check out this fun personality matcher and see which Silicon Valley character you are!`,

      generic: `I'm ${characterName} from Silicon Valley! 🚀 Find out which character you are at ${baseUrl}`,
    };

    return shareTexts[platform];
  };

  // Generate shareable URLs
  const generateShareUrl = (
    platform: 'twitter' | 'facebook' | 'linkedin'
  ): string => {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://siliconvalleymatcher.com';
    const shareText = generateShareText(
      platform === 'linkedin' ? 'generic' : platform
    );

    const urls = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(baseUrl)}&quote=${encodeURIComponent(shareText)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(baseUrl)}&summary=${encodeURIComponent(shareText)}`,
    };

    return urls[platform];
  };

  // Handle share actions
  const handleShare = async (
    platform: 'twitter' | 'facebook' | 'linkedin' | 'copy' | 'native'
  ) => {
    if (onShare) {
      onShare(platform);
    }

    try {
      switch (platform) {
        case 'twitter':
        case 'facebook':
        case 'linkedin':
          window.open(
            generateShareUrl(platform),
            '_blank',
            'width=600,height=400'
          );
          break;

        case 'copy':
          await navigator.clipboard.writeText(generateShareText('generic'));
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          break;

        case 'native':
          if (navigator.share) {
            await navigator.share({
              title: `I'm ${characterName} from Silicon Valley!`,
              text: generateShareText('generic'),
              url:
                typeof window !== 'undefined'
                  ? window.location.origin
                  : 'https://siliconvalleymatcher.com',
            });
          } else {
            // Fallback to copy
            await handleShare('copy');
          }
          break;
      }
    } catch (error) {
      console.error('Share failed:', error);
      // Fallback to copy on any error
      if (platform !== 'copy') {
        await handleShare('copy');
      }
    }
  };

  return (
    <div className={`flex flex-col space-y-4 ${className}`}>
      {/* Share Header */}
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          Share Your Result
        </h3>
        <p className="text-sm text-gray-600">
          Let everyone know you're {characterName}!
        </p>
      </div>

      {/* Primary Share Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* Twitter Share */}
        <button
          onClick={() => handleShare('twitter')}
          className="
            flex items-center justify-center px-4 py-3 rounded-xl
            bg-blue-500 hover:bg-blue-600 text-white font-medium
            transition-all duration-200 ease-in-out
            hover:shadow-lg hover:scale-105 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
          aria-label="Share on Twitter"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
          </svg>
          Twitter
        </button>

        {/* Facebook Share */}
        <button
          onClick={() => handleShare('facebook')}
          className="
            flex items-center justify-center px-4 py-3 rounded-xl
            bg-blue-600 hover:bg-blue-700 text-white font-medium
            transition-all duration-200 ease-in-out
            hover:shadow-lg hover:scale-105 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2
          "
          aria-label="Share on Facebook"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Facebook
        </button>

        {/* LinkedIn Share */}
        <button
          onClick={() => handleShare('linkedin')}
          className="
            flex items-center justify-center px-4 py-3 rounded-xl
            bg-blue-700 hover:bg-blue-800 text-white font-medium
            transition-all duration-200 ease-in-out
            hover:shadow-lg hover:scale-105 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2
            col-span-2 sm:col-span-1
          "
          aria-label="Share on LinkedIn"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
          LinkedIn
        </button>
      </div>

      {/* Secondary Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Native Share (if supported) */}
        {typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'share' in navigator && (
          <button
            onClick={() => handleShare('native')}
            className="
              flex items-center justify-center px-4 py-2 rounded-lg
              bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium
              transition-all duration-200 ease-in-out
              hover:shadow-md hover:scale-105 active:scale-95
              focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
            "
            aria-label="Share using device's native sharing"
          >
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
              />
            </svg>
            Share
          </button>
        )}

        {/* Copy Link */}
        <button
          onClick={() => handleShare('copy')}
          className={`
            flex items-center justify-center px-4 py-2 rounded-lg font-medium
            transition-all duration-200 ease-in-out
            hover:shadow-md hover:scale-105 active:scale-95
            focus:outline-none focus:ring-2 focus:ring-offset-2
            ${
              copied
                ? 'bg-green-100 text-green-700 focus:ring-green-500'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 focus:ring-gray-500'
            }
          `}
          aria-label="Copy share text to clipboard"
        >
          {copied ? (
            <>
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy Link
            </>
          )}
        </button>
      </div>

      {/* Share Preview */}
      <div className="mt-4 p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
        <p className="text-xs text-gray-500 mb-2">Share preview:</p>
        <p className="text-sm text-gray-700 italic">
          "{generateShareText('generic')}"
        </p>
      </div>
    </div>
  );
}
