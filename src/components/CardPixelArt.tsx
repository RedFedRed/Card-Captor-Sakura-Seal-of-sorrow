import React from 'react';
import { CARDS } from '../game/cards';
import { CardId, MAX_CARD_LEVEL } from '../game/types';

interface CardPixelArtProps {
  cardId: CardId | null;
  locked?: boolean;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
}

function render32BitTarotArt(emblem: string, accent: string, base: string) {
  const uid = `t-${emblem}`;
  const ink = '#140826';
  switch (emblem) {
    case 'flame':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <defs>
            <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="40%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <path d="M12 2 C15 6 19 9 18 15 C18 19 15 21 12 21 C9 21 6 19 6 15 C6 11 8 8 10 6 C10 8 11 9 12 7 Z" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="1.2" />
          <path d="M12 9 C14 12 15 14 14.5 17 C14 19 13 20 12 20 C11 20 9.5 18.5 9.5 16.5 C9.5 14 11 12 12 9 Z" fill="#fef08a" />
          <circle cx="12" cy="17" r="1.7" fill="#ffffff" />
          <circle cx="7" cy="6" r="1" fill="#fde047" />
          <circle cx="17" cy="7" r="0.8" fill={accent} />
        </svg>
      );
    case 'wind':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M3 8 H16 C18.5 8 20 6 18.5 4.5 C17 3 15 4.5 15.5 6" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M3 8 H16 C18.5 8 20 6 18.5 4.5 C17 3 15 4.5 15.5 6" fill="none" stroke="#a7f3d0" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M2 12 H19 C21.5 12 22 14.5 20 15.5 C18.5 16.2 17.5 14.8 18 14" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M2 12 H19 C21.5 12 22 14.5 20 15.5 C18.5 16.2 17.5 14.8 18 14" fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M5 17 H14 C16 17 16.5 19.5 14.8 20 C13.5 20.5 13 19 13.5 18.5" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M5 17 H14 C16 17 16.5 19.5 14.8 20 C13.5 20.5 13 19 13.5 18.5" fill="none" stroke="#ecfdf5" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="6" cy="5.5" r="1.2" fill="#ffffff" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="14,2 5,13 11,13 9,22 19,10 13,10" fill="#fde047" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="13.5,4 7.5,12 11.5,12 10.5,19 16.5,11 12.2,11" fill="#ffffff" opacity="0.85" />
          <circle cx="6" cy="6" r="1" fill={accent} />
          <circle cx="18" cy="18" r="1.1" fill="#fef9c3" />
        </svg>
      );
    case 'sword':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <defs>
            <linearGradient id={`${uid}-blade`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor={accent} />
            </linearGradient>
          </defs>
          <polygon points="12,2 15,5 14,15 10,15 9,5" fill={`url(#${uid}-blade)`} stroke={ink} strokeWidth="1.2" />
          <line x1="12" y1="3.5" x2="12" y2="14.5" stroke="#ffffff" strokeWidth="1.1" />
          <path d="M5 14.5 Q12 16.8 19 14.5 L18 16.8 Q12 18.2 6 16.8 Z" fill="#fbbf24" stroke={ink} strokeWidth="1.1" />
          <rect x="10.7" y="16.5" width="2.6" height="4" fill="#be123c" stroke={ink} strokeWidth="0.9" />
          <circle cx="12" cy="21" r="1.6" fill="#fde047" stroke={ink} strokeWidth="0.9" />
          <circle cx="12" cy="15.7" r="1.2" fill="#f43f5e" />
        </svg>
      );
    case 'wing':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M11 12 C8 7 3 4 2 6 C2 9 4 11 7 12 C4 13 3 15 5 16 C7 16.5 9 15 11 14 Z" fill="#ffffff" stroke={ink} strokeWidth="1.1" />
          <path d="M13 12 C16 7 21 4 22 6 C22 9 20 11 17 12 C20 13 21 15 19 16 C17 16.5 15 15 13 14 Z" fill="#fbcfe8" stroke={ink} strokeWidth="1.1" />
          <ellipse cx="12" cy="13" rx="1.8" ry="6" fill="#fde047" stroke={ink} strokeWidth="1" />
          <circle cx="12" cy="7" r="2" fill="#f472b6" stroke={ink} strokeWidth="1" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M5 4 L12 2.5 L19 4 L19 11 C19 16 15.5 19.5 12 21.5 C8.5 19.5 5 16 5 11 Z" fill={accent} stroke={ink} strokeWidth="1.3" />
          <path d="M7 5.8 L12 4.6 L17 5.8 L17 11 C17 14.8 14.5 17.6 12 19.2 C9.5 17.6 7 14.8 7 11 Z" fill="#0369a1" stroke="#fde047" strokeWidth="1" />
          <path d="M12 6.5 L12 17 M8.5 10.5 L15.5 10.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="10.5" r="1.7" fill="#fde047" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <ellipse cx="12" cy="10" rx="6" ry="7.5" fill="#f59e0b" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="12" cy="10" rx="4.2" ry="5.7" fill={accent} stroke="#fef9c3" strokeWidth="0.9" />
          <path d="M9.5 6.5 L12.5 5 L10 12 L8.5 10 Z" fill="#ffffff" opacity="0.8" />
          <rect x="10.8" y="17.2" width="2.4" height="4" fill="#fbbf24" stroke={ink} strokeWidth="0.9" />
          <ellipse cx="12" cy="21" rx="4" ry="1.2" fill="#fde047" stroke={ink} strokeWidth="0.9" />
        </svg>
      );
    case 'mist':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M5 10 C3 10 2.5 7.5 4.5 7 C5.5 4.5 9.5 4 11.5 6 C14 4.5 18 6 17.5 8.5 C20 9 19.5 12 17 12 Z" fill="#e9d5ff" stroke={ink} strokeWidth="1.1" />
          <path d="M4 15 H18 C20 15 20.5 17.5 18 18 H7" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M4 15 H18 C20 15 20.5 17.5 18 18 H7" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 20 H15" fill="none" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'leap':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M6 13 C4 9 3 6 5 4 C7 5 8 7 8 10 C10 8 14 8 16 10 C16 7 17 5 19 4 C21 6 20 9 18 13 C19 16 16 20 12 20 C8 20 5 16 6 13 Z" fill="#fbcfe8" stroke={ink} strokeWidth="1.2" />
          <circle cx="9.5" cy="14" r="1.2" fill="#be185d" />
          <circle cx="14.5" cy="14" r="1.2" fill="#be185d" />
          <path d="M12 15.5 L12 17.5" stroke="#be185d" strokeWidth="1.2" />
          <circle cx="12" cy="7" r="1.5" fill="#fde047" />
        </svg>
      );
    case 'dash':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M3 8 H16 L13 5 M6 12 H20 L16 9 M4 16 H17 L14 19" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 8 H16 L13 5 M6 12 H20 L16 9 M4 16 H17 L14 19" fill="none" stroke={accent} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="12" r="1.6" fill="#ffffff" />
        </svg>
      );
    case 'sweet':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M6 12 L18 12 L16 19 C15.5 20.5 8.5 20.5 8 19 Z" fill="#9d174d" stroke={ink} strokeWidth="1.2" />
          <path d="M5 12 C5 8 8 6.5 12 6.5 C16 6.5 19 8 19 12 C17 13.5 15 11.5 13.5 12.8 C12 14 10 11.5 8.5 12.8 C7 14 5.5 13 5 12 Z" fill="#ffe4f2" stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="5" r="2.2" fill="#fb7185" stroke={ink} strokeWidth="1" />
          <circle cx="11.4" cy="4.4" r="0.7" fill="#ffffff" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M12 2.5 C16 8 18.5 11.5 18.5 15 C18.5 18.8 15.6 21.5 12 21.5 C8.4 21.5 5.5 18.8 5.5 15 C5.5 11.5 8 8 12 2.5 Z" fill={accent} stroke={ink} strokeWidth="1.3" />
          <path d="M9.5 11.5 C8 13.5 8 16.5 10 18.5" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="14.5" cy="15.5" r="1.3" fill="#e0f2fe" />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M2 16 C4 10 9 5 15 6 C18 6.5 19 9 16.5 10 C14.5 10.8 14 8.5 12 9.5 C9.5 10.8 10 15 14 15.5 C17 16 19.5 14 22 15.5 L22 20 L2 20 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M4 17 C8 14 12 18 20 17" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="17" cy="7.5" r="1" fill="#e0f2fe" />
        </svg>
      );
    case 'rain':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M6 10 C4 10 3.5 7.5 5.5 7 C6.5 4.5 10 4 12 6 C14.5 4.5 18.5 6 18 8.5 C20 9 19.5 11.5 17 11.5 H6 Z" fill="#93c5fd" stroke={ink} strokeWidth="1.1" />
          <line x1="7" y1="14" x2="5.5" y2="19" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="14" x2="10.5" y2="20" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="17" y1="14" x2="15.5" y2="19" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'bubbles':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="10" cy="14" r="5.5" fill={accent} fillOpacity="0.6" stroke={ink} strokeWidth="1.1" />
          <path d="M7.5 12 A3 3 0 0 1 10 10.5" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="17" cy="8.5" r="3.5" fill="#bae6fd" fillOpacity="0.7" stroke={ink} strokeWidth="1" />
          <circle cx="15.8" cy="7.4" r="0.9" fill="#ffffff" />
          <circle cx="16.5" cy="17.5" r="2.2" fill="#e0f2fe" stroke={ink} strokeWidth="0.9" />
        </svg>
      );
    case 'ice':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="12,2 16,8 15,20 12,22 9,20 8,8" fill={accent} stroke={ink} strokeWidth="1.2" />
          <polygon points="12,3 14.5,8 13.5,19 12,21" fill="#e0f2fe" opacity="0.7" />
          <polygon points="5,10 8,12 7,19 4,17" fill="#38bdf8" stroke={ink} strokeWidth="1" />
          <polygon points="19,10 16,12 17,19 20,17" fill="#38bdf8" stroke={ink} strokeWidth="1" />
          <circle cx="12" cy="9" r="1.4" fill="#ffffff" />
        </svg>
      );
    case 'snow':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <g stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round">
            <line x1="12" y1="3" x2="12" y2="21" />
            <line x1="4.2" y1="7.5" x2="19.8" y2="16.5" />
            <line x1="19.8" y1="7.5" x2="4.2" y2="16.5" />
          </g>
          <polygon points="12,8 15.5,10 15.5,14 12,16 8.5,14 8.5,10" fill={accent} stroke={ink} strokeWidth="1" />
          <circle cx="12" cy="12" r="1.8" fill="#ffffff" />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <line x1="4" y1="20" x2="17" y2="7" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="4" y1="20" x2="17" y2="7" stroke="#f0abfc" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="20,4 13,5.5 18.5,11" fill="#ffffff" stroke={ink} strokeWidth="1.1" />
          <polygon points="3,21 3,16 6,18" fill="#fde047" stroke={ink} strokeWidth="0.9" />
          <polygon points="3,21 8,21 6,18" fill={accent} stroke={ink} strokeWidth="0.9" />
        </svg>
      );
    case 'shot':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="12" cy="12" r="7.5" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="12" y1="2" x2="12" y2="22" stroke="#fda4af" strokeWidth="1.2" />
          <line x1="2" y1="12" x2="22" y2="12" stroke="#fda4af" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="3.5" fill="#f43f5e" stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="12" r="1.4" fill="#ffffff" />
        </svg>
      );
    case 'sand':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <ellipse cx="12" cy="7" rx="8" ry="2.5" fill="#fef08a" stroke={ink} strokeWidth="1.1" />
          <path d="M5 9.5 C8 11.5 16 11.5 19 9.5 L16 14.5 C13.5 15.8 10.5 15.8 8 14.5 Z" fill={accent} stroke={ink} strokeWidth="1.1" />
          <path d="M9 16.5 C11 17.5 13 17.5 15 16.5 L12.5 21.5 L11.5 21.5 Z" fill="#b45309" stroke={ink} strokeWidth="1.1" />
          <circle cx="6" cy="13" r="0.9" fill="#fef08a" />
          <circle cx="18" cy="14" r="0.9" fill="#fef08a" />
        </svg>
      );
    case 'earth':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="12,3 17,12 20,20 4,20 7,12" fill="#92400e" stroke={ink} strokeWidth="1.2" />
          <polygon points="12,4.5 15,12 12,19 9,12" fill={accent} />
          <polygon points="4,20 8,11 10,20" fill="#b45309" stroke={ink} strokeWidth="0.9" />
          <polygon points="20,20 16,11 14,20" fill="#78350f" stroke={ink} strokeWidth="0.9" />
          <circle cx="12" cy="12" r="1.8" fill="#fef08a" />
        </svg>
      );
    case 'storm':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M5 9 C3.5 9 3 6.5 5 6 C6 3.5 10 3 12 5 C14.5 3.5 19 5 18.5 7.8 C20.5 8.5 20 11 17.5 11 H6 Z" fill="#94a3b8" stroke={ink} strokeWidth="1.2" />
          <polygon points="13,11 9,16 12.5,16 10.5,21.5 16.5,14.5 12.8,14.5" fill="#fde047" stroke={ink} strokeWidth="1" />
          <path d="M4 15 Q7 13 9 16" fill="none" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'cloud':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M6 16 C3.5 16 2.5 13 4.8 11.5 C5.2 8 8.5 6.5 11.5 8 C13.5 5.5 18 6.5 18.5 10.2 C21 10.8 21 15.8 18 16 Z" fill="#ffffff" stroke={ink} strokeWidth="1.2" />
          <path d="M6.5 15 H17.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="9" cy="11" r="1.2" fill="#e0e7ff" />
        </svg>
      );
    case 'erase':
    case 'void':
    case 'shadow':
    case 'dark':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="12" cy="12" r="8.5" fill="#1e1b4b" stroke={ink} strokeWidth="1.2" />
          <circle cx="12" cy="12" r="6" fill="none" stroke={accent} strokeWidth="1.6" strokeDasharray={emblem === 'erase' ? '2 2' : undefined} />
          {emblem === 'dark' ? (
            <path d="M13 6.5 A5.5 5.5 0 1 0 13 17.5 A3.8 5.5 0 1 1 13 6.5 Z" fill="#fde047" />
          ) : (
            <circle cx="12" cy="12" r="3" fill="#090611" stroke="#ffffff" strokeWidth="1" />
          )}
        </svg>
      );
    case 'fight':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M6 11 C6 7 8.5 5 11 5 H15 C17.5 5 19 7 19 10 V14 C19 16.5 17 18 14.5 18 H9.5 C7.5 18 6 16.5 6 14 Z" fill={accent} stroke={ink} strokeWidth="1.3" />
          <line x1="9" y1="5" x2="9" y2="11" stroke={ink} strokeWidth="1.1" />
          <line x1="12.5" y1="5" x2="12.5" y2="11" stroke={ink} strokeWidth="1.1" />
          <line x1="16" y1="5" x2="16" y2="11" stroke={ink} strokeWidth="1.1" />
          <rect x="8" y="18" width="8" height="3" rx="1" fill="#fde047" stroke={ink} strokeWidth="1" />
          <circle cx="10.5" cy="9.5" r="1.2" fill="#ffffff" />
        </svg>
      );
    case 'voice':
    case 'song':
    case 'silent':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M13 4 V15.5 C13 17.8 10.5 19.5 8.5 18.8 C6.8 18.2 6.5 16 8.2 14.8 C9.5 14 11 14.2 11.5 14.8 V6.5 L18 4.5 V13.5 C18 15.8 15.5 17.2 14 16.5" fill={accent} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
          {emblem === 'silent' ? (
            <line x1="4" y1="4" x2="20" y2="20" stroke="#f87171" strokeWidth="2.4" strokeLinecap="round" />
          ) : (
            <>
              <path d="M5 8 Q3 11 5 14" fill="none" stroke="#fbcfe8" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="19" cy="9" r="1.1" fill="#fef08a" />
            </>
          )}
        </svg>
      );
    case 'time':
    case 'loop':
    case 'return':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="12" cy="12.5" r="7.8" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="2" />
          <circle cx="12" cy="12.5" r="9" fill="none" stroke={ink} strokeWidth="1" />
          <path d="M10 3 H14 M12 3 V4.8" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="12.5" x2="12" y2="7.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="12" y1="12.5" x2="16" y2="12.5" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="12.5" r="1.4" fill="#fde047" />
        </svg>
      );
    case 'wood':
    case 'flower':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          {emblem === 'flower' ? (
            <>
              <circle cx="12" cy="7" r="3" fill="#fbcfe8" stroke={ink} strokeWidth="1" />
              <circle cx="8" cy="10.5" r="3" fill="#f472b6" stroke={ink} strokeWidth="1" />
              <circle cx="16" cy="10.5" r="3" fill="#f472b6" stroke={ink} strokeWidth="1" />
              <circle cx="10" cy="14" r="2.8" fill={accent} stroke={ink} strokeWidth="1" />
              <circle cx="14" cy="14" r="2.8" fill={accent} stroke={ink} strokeWidth="1" />
              <circle cx="12" cy="11" r="2.2" fill="#fde047" stroke={ink} strokeWidth="0.8" />
              <path d="M12 15 V21" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M12 3 C16 4 19 7.5 18 11 C19 13.5 16.5 16 14 15.5 H10 C7.5 16 5 13.5 6 11 C5 7.5 8 4 12 3 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
              <path d="M10.5 14 H13.5 L14.5 21 H9.5 Z" fill="#78350f" stroke={ink} strokeWidth="1.1" />
              <circle cx="9.5" cy="9" r="1.5" fill="#fbcfe8" />
              <circle cx="14.5" cy="10.5" r="1.3" fill="#fde047" />
            </>
          )}
        </svg>
      );
    case 'float':
    case 'sleep':
    case 'dream':
    case 'illusion':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M14.5 4.5 A7.5 7.5 0 1 0 18.5 17.5 A5.5 6.8 0 1 1 14.5 4.5 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <polygon points="17.5,6 18.3,8 20.5,8.2 18.8,9.5 19.3,11.6 17.5,10.4 15.7,11.6 16.2,9.5 14.5,8.2 16.7,8" fill="#fef08a" stroke={ink} strokeWidth="0.7" />
          <circle cx="7" cy="17" r="1" fill="#ffffff" />
        </svg>
      );
    case 'maze':
    case 'lock':
    case 'through':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path d="M8 10 V7.5 C8 5 9.8 3.5 12 3.5 C14.2 3.5 16 5 16 7.5 V10" fill="none" stroke="#e2e8f0" strokeWidth="2.6" />
          <rect x="5.5" y="10" width="13" height="10.5" rx="2" fill={accent} stroke={ink} strokeWidth="1.2" />
          <circle cx="12" cy="14.2" r="1.6" fill="#1e1b4b" />
          <rect x="11.2" y="15.2" width="1.6" height="3" fill="#1e1b4b" />
          <line x1="7" y1="11.5" x2="17" y2="11.5" stroke="#fef9c3" strokeWidth="1" />
        </svg>
      );
    case 'glow':
    case 'light':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="12,2 14.2,9.8 22,12 14.2,14.2 12,22 9.8,14.2 2,12 9.8,9.8" fill={accent} stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="12" r="3.4" fill="#ffffff" />
          <circle cx="6.5" cy="6.5" r="1" fill="#fef08a" />
          <circle cx="17.5" cy="17.5" r="1" fill="#fef08a" />
        </svg>
      );
    case 'big':
    case 'little':
    case 'twin':
    case 'move':
    case 'libra':
    case 'change':
    case 'create':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="12,3 17,9 12,15 7,9" fill={accent} stroke={ink} strokeWidth="1.1" />
          <polygon points="12,9 17,15 12,21 7,15" fill="#fef08a" fillOpacity="0.88" stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="12" r="2.2" fill="#f472b6" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="5" cy="12" r="1" fill={base} />
          <circle cx="19" cy="12" r="1" fill={base} />
        </svg>
      );
    case 'crown':
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <polygon points="3,17 4.5,7 9,12 12,5 15,12 19.5,7 21,17" fill={accent} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="4" y="17" width="16" height="3.2" rx="1" fill="#b45309" stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="14" r="1.7" fill="#e11d48" stroke="#fef08a" strokeWidth="0.8" />
          <circle cx="12" cy="5" r="1.2" fill="#ffffff" />
        </svg>
      );
  }
}

export const CardPixelArt: React.FC<CardPixelArtProps> = ({
  cardId,
  locked = false,
  level,
  size = 'md',
}) => {
  const dims =
    size === 'sm'
      ? 'w-10 h-14'
      : size === 'lg'
      ? 'w-24 h-36'
      : 'w-16 h-24';

  if (!cardId || locked) {
    return (
      <div
        className={`${dims} relative rounded border border-amber-300/30 bg-gradient-to-b from-[#1e1430] to-[#110a1c] flex flex-col items-center justify-center overflow-hidden shrink-0 shadow-inner`}
      >
        <div className="absolute inset-1 border border-amber-400/20 rounded-sm pointer-events-none" />
        <div className="w-4 h-4 rounded-full border border-amber-300/25 flex items-center justify-center">
          <span className="font-display text-[10px] text-amber-200/40">?</span>
        </div>
      </div>
    );
  }

  const card = CARDS[cardId];
  const isMaxed = level !== undefined && level >= MAX_CARD_LEVEL;
  const typeBorder = isMaxed
    ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
    : card.type === 'bullet'
    ? 'border-rose-400/90'
    : card.type === 'guardian'
    ? 'border-sky-400/90'
    : 'border-amber-300/90';

  return (
    <div
      className={`${dims} relative rounded-[4px] border-2 ${typeBorder} flex flex-col items-center justify-between p-1 overflow-hidden shrink-0 shadow-lg`}
      style={{
        background: `radial-gradient(circle at 50% 35%, ${card.baseColor} 0%, #24133a 62%, #11091d 100%)`,
      }}
    >
      {/* 32-bit SNES Clow Tarot Double Brass Filigree + Sun Arch */}
      <div className="absolute inset-[2px] border border-amber-200/70 rounded-[2px] pointer-events-none" />
      <div className="absolute inset-[4px] border border-amber-400/25 rounded-[2px] pointer-events-none" />
      <div className="absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-amber-200/90 rounded-[1px] pointer-events-none" />
      <div className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-amber-200/90 rounded-[1px] pointer-events-none" />
      <div className="absolute bottom-0.5 left-0.5 w-1.5 h-1.5 bg-amber-200/90 rounded-[1px] pointer-events-none" />
      <div className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 bg-amber-200/90 rounded-[1px] pointer-events-none" />

      {isMaxed && (
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            background:
              'linear-gradient(125deg, transparent 20%, rgba(254,240,138,0.55) 45%, rgba(244,114,182,0.4) 55%, transparent 80%)',
          }}
        />
      )}

      {/* Top Kanji Seal + Level Badge */}
      <div className="w-full flex items-center justify-between px-0.5 z-10">
        <span className="text-[8px] font-bold text-amber-100 leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
          {card.kanji}
        </span>
        {level !== undefined && (
          <span
            className={`font-mono-num text-[7.5px] font-bold leading-none px-0.5 rounded-[1px] ${
              isMaxed ? 'bg-amber-300 text-[#1a0b2e]' : 'text-amber-200'
            }`}
          >
            {isMaxed ? 'MAX' : level}
          </span>
        )}
      </div>

      {/* Central Tarot Arch & 32-bit Emblem */}
      <div
        className={`${
          size === 'lg' ? 'w-14 h-16' : size === 'sm' ? 'w-7 h-7' : 'w-10 h-11'
        } z-10 relative flex items-center justify-center rounded-t-full border border-amber-200/40 bg-[#12091e]/55 p-1 shadow-inner`}
      >
        <div
          className={`absolute inset-1 rounded-full blur-[3px] pointer-events-none ${
            isMaxed ? 'opacity-55' : 'opacity-30'
          }`}
          style={{ backgroundColor: card.accentColor }}
        />
        {render32BitTarotArt(card.emblem, card.accentColor, card.baseColor)}
      </div>

      {/* Bottom Brass Name Ribbon */}
      {size !== 'sm' && (
        <div className="w-full text-center bg-gradient-to-r from-[#1a0e2e] via-[#2c1947] to-[#1a0e2e] border-t border-amber-300/60 py-0.5 z-10">
          <span className="block truncate font-display text-[7px] tracking-wide text-amber-100 px-0.5 drop-shadow">
            {card.name.replace('The ', '')}
          </span>
        </div>
      )}
    </div>
  );
};
