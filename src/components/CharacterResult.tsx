'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { CharacterMatch } from '../types/character';
import { GrokCharacterAnalysis } from '../types/grok-schemas';
import ShareButtons from './ShareButtons';

export interface CharacterResultProps {
  result: CharacterMatch | GrokCharacterAnalysis;
  username?: string;
  onShare?: (platform: string) => void;
  onAnalyzeAnother?: () => void;
  className?: string;
}

export default function CharacterResult({
  result,
  username,
  onShare,
  onAnalyzeAnother,
  className = '',
}: CharacterResultProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  // Normalize the result data structure
  const character = 'character' in result ? result.character : result;
  const explanation = 'explanation' in result ? result.explanation : '';
  const traits = 'traits' in result ? result.traits : [];
  const alternativeMatches =
    'alternativeMatches' in result ? result.alternativeMatches : [];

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

  // Character data lookup (simplified for now - in real implementation would use character lookup service)
  const getCharacterData = (characterId: string) => {
    const characterMap: Record<string, any> = {
      richard_hendricks: {
        name: 'Richard Hendricks',
        colorClass: 'border-blue-600 bg-blue-50 dark:bg-blue-900/20',
        textColorClass: 'text-blue-600 dark:text-blue-400',
        icon: '💻',
        imageUrl: '/characters/richard-hendricks.jpg',
        quotes: [
          "I don't want to live in a world where someone else makes the world a better place better than we do.",
          "We're going to make the world a better place through minimal message-oriented transport layers.",
        ],
      },
      erlich_bachman: {
        name: 'Erlich Bachman',
        colorClass: 'border-red-600 bg-red-50 dark:bg-red-900/20',
        textColorClass: 'text-red-600 dark:text-red-400',
        icon: '🚬',
        imageUrl: '/characters/erlich-bachman.jpg',
        quotes: ['This guy f*cks!', 'Aviato. My Aviato.'],
      },
      bertram_gilfoyle: {
        name: 'Bertram Gilfoyle',
        colorClass: 'border-gray-600 bg-gray-50 dark:bg-gray-800/50',
        textColorClass: 'text-gray-600 dark:text-gray-300',
        icon: '🖤',
        imageUrl: '/characters/bertram-gilfoyle.jpg',
        quotes: [
          "I don't mean to be rude, but I don't think you understand how computers work.",
          'The system is down. The system is always down.',
        ],
      },
      dinesh_chugtai: {
        name: 'Dinesh Chugtai',
        colorClass: 'border-purple-600 bg-purple-50 dark:bg-purple-900/20',
        textColorClass: 'text-purple-600 dark:text-purple-400',
        icon: '🤓',
        imageUrl: '/characters/dinesh-chugtai.jpg',
        quotes: [
          'I went to Stanford, you know.',
          "That's not how it works, Gilfoyle!",
        ],
      },
      jared_dunn: {
        name: 'Jared Dunn',
        colorClass: 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20',
        textColorClass: 'text-emerald-600 dark:text-emerald-400',
        icon: '😊',
        imageUrl: '/characters/jared-dunn.jpg',
        quotes: [
          "I've been known to f*ck myself.",
          "Richard, I want you to know that I'm here for you.",
        ],
      },
      gavin_belson: {
        name: 'Gavin Belson',
        colorClass: 'border-red-600 bg-red-50 dark:bg-red-900/20',
        textColorClass: 'text-red-600 dark:text-red-400',
        icon: '👑',
        imageUrl: '/characters/gavin-belson.jpg',
        quotes: [
          "Tethics. Tech ethics. It's a thing.",
          'I am not a bully. I am a leader.',
        ],
      },
      peter_gregory: {
        name: 'Peter Gregory',
        colorClass: 'border-gray-500 bg-gray-50 dark:bg-gray-800/50',
        textColorClass: 'text-gray-500 dark:text-gray-400',
        icon: '🧠',
        imageUrl: '/characters/peter-gregory.jpg',
        quotes: [
          'Sesame seeds. What are they even for?',
          "That's interesting. Very interesting.",
        ],
      },
      laurie_bream: {
        name: 'Laurie Bream',
        colorClass: 'border-gray-700 bg-gray-50 dark:bg-gray-800/50',
        textColorClass: 'text-gray-700 dark:text-gray-300',
        icon: '📊',
        imageUrl: '/characters/laurie-bream.jpg',
        quotes: [
          'That is a 73% probability of success.',
          'The data suggests otherwise.',
        ],
      },
      russ_hanneman: {
        name: 'Russ Hanneman',
        colorClass: 'border-amber-500 bg-amber-50 dark:bg-amber-900/20',
        textColorClass: 'text-amber-500 dark:text-amber-400',
        icon: '🚗',
        imageUrl: '/characters/russ-hanneman.jpg',
        quotes: [
          'Do you know what I have? A car whose doors open like this!',
          'Radio on the Internet? F*ck yeah!',
        ],
      },
      monica_hall: {
        name: 'Monica Hall',
        colorClass: 'border-violet-500 bg-violet-50 dark:bg-violet-900/20',
        textColorClass: 'text-violet-500 dark:text-violet-400',
        icon: '💼',
        imageUrl: '/characters/monica-hall.jpg',
        quotes: ["That's not how any of this works.", 'You guys are idiots.'],
      },
      big_head: {
        name: 'Nelson "Big Head" Bighetti',
        colorClass: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20',
        textColorClass: 'text-emerald-500 dark:text-emerald-400',
        icon: '🤷‍♂️',
        imageUrl: '/characters/big-head.jpg',
        quotes: [
          "I don't know what I'm doing, but it seems to be working.",
          "I'm just happy to be here.",
        ],
      },
    };

    return (
      characterMap[characterId] || {
        name: character.name || 'Unknown Character',
        colorClass: 'border-gray-500 bg-gray-50 dark:bg-gray-800/50',
        textColorClass: 'text-gray-500 dark:text-gray-400',
        icon: '❓',
        imageUrl: '/characters/default.jpg',
        quotes: ['No quotes available.'],
      }
    );
  };

  // Use character data from API response if available, otherwise fall back to lookup
  const characterData = (character as any).appearance ? {
    name: character.name,
    colorClass: `border-blue-600 bg-blue-50 dark:bg-blue-900/20`, // Use a default, will be overridden by actual colors
    textColorClass: 'text-blue-600 dark:text-blue-400',
    icon: (character as any).appearance.icon || '💻',
    imageUrl: (character as any).appearance.imageUrl,
    quotes: (character as any).quotes || [],
    // Convert hex colors to Tailwind classes (simplified approach)
    actualColor: (character as any).appearance.color,
    actualBackgroundColor: (character as any).appearance.backgroundColor,
  } : getCharacterData(character.id);

  // Animation effects
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isVisible) {
      const detailsTimer = setTimeout(() => setShowDetails(true), 800);
      return () => clearTimeout(detailsTimer);
    }
  }, [isVisible]);

  const handleShare = (platform: string) => {
    if (onShare) {
      onShare(platform);
    }
  };

  return (
    <div className={`w-full max-w-2xl mx-auto ${className}`}>
      {/* Main Character Card */}
      <div
        className={`
          relative overflow-hidden rounded-2xl shadow-2xl border-2
          transform transition-all duration-1000 ease-out
          ${isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95'}
        `}
        style={{
          backgroundColor: characterData.actualBackgroundColor || '#dbeafe',
          borderColor: characterData.actualColor || '#2563eb',
        }}
      >
        {/* Confidence Badge */}
        <div className="absolute top-4 right-4 z-10">
          <div
            className="px-3 py-1 rounded-full text-white text-sm font-bold shadow-lg"
            style={{
              backgroundColor: characterData.actualColor || '#2563eb',
            }}
          >
            {confidence}% Match
          </div>
        </div>

        {/* Character Header */}
        <div className="relative p-8 text-center">
          {/* Character Icon/Image */}
          <div className="relative mx-auto mb-6">
            <div
              className={`
                w-32 h-32 rounded-full overflow-hidden
                shadow-xl border-4 border-white
                transform transition-all duration-700 ease-out delay-300
                ${isVisible ? 'scale-100 rotate-0' : 'scale-0 rotate-180'}
              `}
            >
              {characterData.imageUrl ? (
                <Image
                  src={characterData.imageUrl}
                  alt={`${characterData.name} character portrait`}
                  width={128}
                  height={128}
                  className="w-full h-full object-cover"
                  priority={true}
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-6xl text-white"
                  style={{
                    backgroundColor: characterData.actualColor || '#2563eb',
                  }}
                >
                  {characterData.icon}
                </div>
              )}
            </div>

            {/* Pulse animation */}
            <div
              className={`
                absolute inset-0 w-32 h-32 rounded-full animate-ping opacity-20
                ${isVisible ? 'block' : 'hidden'}
              `}
              style={{
                backgroundColor: characterData.actualColor || '#2563eb',
              }}
            />
          </div>

          {/* Character Name */}
          <h2
            className={`
              text-3xl font-bold mb-2
              transform transition-all duration-700 ease-out delay-500
              ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
            style={{
              color: characterData.actualColor || '#2563eb',
            }}
          >
            You are {characterData.name}!
          </h2>

          {/* Confidence Bar */}
          <div
            className={`
              w-full max-w-xs mx-auto mb-6
              transform transition-all duration-700 ease-out delay-700
              ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
          >
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>Match Confidence</span>
              <span>{confidence}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 overflow-hidden">
              <div
                className={`
                  h-full rounded-full transition-all duration-1000 ease-out delay-1000
                  ${isVisible ? 'w-full' : 'w-0'}
                `}
                style={{
                  backgroundColor: characterData.actualColor || '#2563eb',
                  width: isVisible ? `${confidence}%` : '0%',
                }}
              />
            </div>
          </div>
        </div>

        {/* Explanation Section */}
        {explanation && (
          <div
            className={`
              px-8 pb-6
              transform transition-all duration-700 ease-out delay-900
              ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
          >
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Why you match {characterData.name}:
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{explanation}</p>
            </div>
          </div>
        )}

        {/* Character Quote */}
        {characterData.quotes.length > 0 && (
          <div
            className={`
              px-8 pb-6
              transform transition-all duration-700 ease-out delay-1100
              ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
          >
            <div
              className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl p-6 shadow-lg border-l-4"
              style={{
                borderLeftColor: characterData.actualColor || '#2563eb',
              }}
            >
              <blockquote className="text-gray-800 dark:text-gray-200 italic text-center">
                "{characterData.quotes[0]}"
              </blockquote>
              <cite className="block text-center text-sm text-gray-600 dark:text-gray-400 mt-2">
                — {characterData.name}
              </cite>
            </div>
          </div>
        )}

        {/* Traits Section */}
        {traits.length > 0 && (
          <div
            className={`
              px-8 pb-6
              transform transition-all duration-700 ease-out delay-1300
              ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">
                Your Key Traits:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {traits.slice(0, 6).map((trait, index) => (
                  <div
                    key={trait.name}
                    className={`
                      flex items-center justify-between p-3 bg-white rounded-lg shadow-sm
                      transform transition-all duration-500 ease-out
                      ${showDetails ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}
                    `}
                    style={{ transitionDelay: `${1400 + index * 100}ms` }}
                  >
                    <span className="font-medium text-gray-800 dark:text-gray-200 capitalize">
                      {trait.name}
                    </span>
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 dark:bg-gray-600 rounded-full h-2 mr-2">
                        <div
                          className="h-2 rounded-full transition-all duration-1000 ease-out"
                          style={{
                            backgroundColor: characterData.actualColor || '#2563eb',
                            width: showDetails ? `${trait.score}%` : '0%',
                            transitionDelay: `${1500 + index * 100}ms`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 w-8">
                        {trait.score}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Alternative Matches */}
        {alternativeMatches.length > 0 && (
          <div
            className={`
              px-8 pb-6
              transform transition-all duration-700 ease-out delay-1500
              ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
            `}
          >
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">
                You could also be:
              </h3>
              <div className="space-y-3">
                {alternativeMatches.map((alt, index) => {
                  const characterId = 'characterId' in alt ? alt.characterId : alt.character?.id || 'unknown';
                  const reason = 'reason' in alt ? alt.reason : alt.primaryReason || 'Alternative match';
                  const altConfidence = 'confidence' in alt ? alt.confidence : 0;
                  const altCharacterData = getCharacterData(characterId);
                  return (
                    <div
                      key={characterId}
                      className={`
                        flex items-center justify-between p-3 bg-white dark:bg-gray-700 rounded-lg shadow-sm
                        transform transition-all duration-500 ease-out
                        ${showDetails ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}
                      `}
                      style={{ transitionDelay: `${1600 + index * 100}ms` }}
                    >
                      <div className="flex items-center">
                        <span className="text-2xl mr-3">
                          {altCharacterData.icon}
                        </span>
                        <div>
                          <div className="font-medium text-gray-800 dark:text-gray-200">
                            {altCharacterData.name}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {reason}
                          </div>
                        </div>
                      </div>
                      <div
                        className="text-sm font-medium"
                        style={{
                          color: altCharacterData.actualColor || altCharacterData.textColorClass || '#6b7280',
                        }}
                      >
                        {altConfidence}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Share Buttons */}
        <div
          className={`
            px-8 pb-6
            transform transition-all duration-700 ease-out delay-1700
            ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
          `}
        >
          <ShareButtons
            result={result}
            username={username}
            onShare={handleShare}
            className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg"
          />
        </div>

        {/* Action Buttons */}
        <div
          className={`
            px-8 pb-8
            transform transition-all duration-700 ease-out delay-1900
            ${showDetails ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
          `}
        >
          {onAnalyzeAnother && (
            <button
              onClick={onAnalyzeAnother}
              className="
                w-full py-3 px-6 rounded-xl font-medium
                bg-white text-gray-700 border-2 border-gray-300
                transition-all duration-200 ease-in-out
                hover:bg-gray-50 hover:border-gray-400 hover:shadow-lg hover:scale-105 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
              "
            >
              Analyze Another User
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
