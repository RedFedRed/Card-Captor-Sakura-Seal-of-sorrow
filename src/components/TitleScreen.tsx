import React from 'react';
import { ALL_BULLET_FUSIONS, ALL_HARMONY_COMBOS, CARD_LIST } from '../game/cards';
import { SaveData } from '../game/types';
import { ROOM_LIST } from '../game/worldMap';
import { CardPixelArt } from './CardPixelArt';

interface TitleScreenProps {
  savedGame: SaveData | null;
  onStartNew: () => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGame,
  onStartNew,
  onContinue,
}) => {
  const savedCards = savedGame ? Object.keys(savedGame.collectedCards).length : 0;
  const savedMapPct = savedGame
    ? Math.round(((savedGame.visitedRooms?.length || 1) / ROOM_LIST.length) * 100)
    : 0;

  return (
    <div className="min-h-screen w-full bg-[#110c1c] flex items-center justify-center p-6">
      <div className="w-full max-w-4xl bg-[#1a1329] border border-amber-300/30 rounded-xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left: Emblem & Title */}
        <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-between bg-gradient-to-br from-[#23173a] via-[#1a1329] to-[#130d20]">
          <div>
            <p className="text-xs font-medium tracking-wider text-pink-300 mb-3">
              32-Bit Metroidvania · {ROOM_LIST.length} Rooms · {CARD_LIST.length} Cards · {ALL_BULLET_FUSIONS.length + ALL_HARMONY_COMBOS.length} Combos
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-amber-100 leading-tight [text-wrap:balance]">
              Sakura: Seal of Sorrow
            </h1>
            <p className="text-sm text-slate-300 mt-4 leading-relaxed max-w-md">
              Explore nine interconnected wings of Tomoeda Castle. Seal all {CARD_LIST.length} Clow
              Cards across two Bullet slots, Guardian, and Enchant slots, conquer sequential Guardian
              trials, and fuse Bullet &amp; Harmony Combos.
            </p>

            {/* Showcase Tarot Trio */}
            <div className="mt-7 flex items-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <CardPixelArt cardId="watery" level={1} size="md" />
                <span className="text-[11px] text-rose-300">Bullet Spell</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <CardPixelArt cardId="time" level={1} size="md" />
                <span className="text-[11px] text-sky-300">Guardian Aura</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <CardPixelArt cardId="light" level={9} size="md" />
                <span className="text-[11px] text-amber-300">Lv.9 Spirit Cast</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {savedGame && (
              <button
                onClick={onContinue}
                className="px-5 py-2.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Continue Journey (Lv.{savedGame.level} · {savedCards}/{CARD_LIST.length} Cards · {savedMapPct}%)
              </button>
            )}
            <button
              onClick={onStartNew}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                savedGame
                  ? 'bg-[#2a1f44] hover:bg-[#362957] border border-amber-300/35 text-amber-100'
                  : 'bg-pink-600 hover:bg-pink-500 text-white'
              }`}
            >
              {savedGame ? 'New Journey' : 'Start Game'}
            </button>
          </div>
        </div>

        {/* Right: Controls & Mechanics */}
        <div className="md:col-span-5 p-8 bg-[#140e21] border-t md:border-t-0 md:border-l border-amber-300/20 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display text-sm font-bold text-amber-200 mb-4">
              Controls
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Move / Drop</dt>
                <dd className="font-mono-num text-slate-100">A D / Arrows</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Jump / Fly</dt>
                <dd className="font-mono-num text-slate-100">W / Up / Space / K</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Star Staff Strike</dt>
                <dd className="font-mono-num text-slate-100">J / Z / Enter</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Bullet Slot 1 / Slot 2</dt>
                <dd className="font-mono-num text-rose-300">U / C · H / N</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Bullet Fusion (B1+B2)</dt>
                <dd className="font-mono-num text-amber-300">F</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Guardian / Harmony</dt>
                <dd className="font-mono-num text-sky-300">O / V · R / G</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Backdash</dt>
                <dd className="font-mono-num text-slate-100">L / Shift</dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/5">
                <dt className="text-slate-400">Swap Deck A / B</dt>
                <dd className="font-mono-num text-amber-200">Q / Tab</dd>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <dt className="text-slate-400">Grimoire · Shop · Warp</dt>
                <dd className="font-mono-num text-pink-300">I · B · E</dd>
              </div>
            </dl>
          </div>

          <div className="text-xs text-slate-400 leading-relaxed pt-4 border-t border-white/10">
            Rank Cards up to Lv.9 to summon Card Spirits and unlock lore forms, fuse any two Bullet
            Cards (`F`) or Guardian + Enchant (`R/G`), and gather all {CARD_LIST.length} Cards for the Final Boss.
          </div>
        </div>
      </div>
    </div>
  );
};
