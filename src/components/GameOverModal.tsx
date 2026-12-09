import React from 'react';
import { CARD_LIST } from '../game/cards';
import { HudSnapshot } from '../game/types';
import { ROOM_LIST } from '../game/worldMap';

interface GameOverModalProps {
  mode: 'VICTORY' | 'GAME_OVER';
  hud: HudSnapshot;
  canContinueShrine: boolean;
  onContinueShrine: () => void;
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  mode,
  hud,
  canContinueShrine,
  onContinueShrine,
  onPlayAgain,
}) => {
  const isVictory = mode === 'VICTORY';
  const cardsCount = Object.keys(hud.collectedCards).length;
  const mapPct = Math.round((hud.visitedRooms.length / ROOM_LIST.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-[#1a1329] border border-amber-300/40 rounded-xl p-8 text-center shadow-2xl">
        <p className="text-xs font-medium text-pink-300 mb-2">
          {isVictory ? 'All Clow Shadows Harmonized' : 'Magic Depleted'}
        </p>
        <h2 className="font-display text-2xl font-bold text-amber-100">
          {isVictory ? 'Tomoeda Restored' : 'Fallen in Battle'}
        </h2>
        <p className="text-sm text-slate-300 mt-3 leading-relaxed">
          {isVictory
            ? 'You sealed the Astral Star Dragon and reclaimed the castle’s stolen Cards.'
            : 'Sakura’s magic faded before the darkness. Return to your last Save Shrine or begin anew.'}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 py-4 border-y border-white/10">
          <div>
            <div className="font-mono-num text-lg font-bold text-white">Lv.{hud.level}</div>
            <div className="text-[11px] text-slate-400">Level</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-bold text-pink-300">
              {cardsCount}/{CARD_LIST.length}
            </div>
            <div className="text-[11px] text-slate-400">Cards Sealed</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-bold text-amber-200">{mapPct}%</div>
            <div className="text-[11px] text-slate-400">Castle Map</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!isVictory && canContinueShrine && (
            <button
              onClick={onContinueShrine}
              className="px-5 py-2.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Return to Shrine
            </button>
          )}
          <button
            onClick={onPlayAgain}
            className="px-5 py-2.5 rounded-lg bg-[#2a1f44] hover:bg-[#362957] border border-amber-300/35 text-amber-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
