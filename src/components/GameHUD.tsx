import React from 'react';
import {
  BookOpen,
  Flame,
  Gamepad2,
  Repeat,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CARD_LIST,
  CARDS,
  getBulletCombo,
  getGuardianEnchantCombo,
} from '../game/cards';
import { InputState } from '../game/engine';
import { HudSnapshot, MAX_CARD_LEVEL } from '../game/types';
import { CardPixelArt } from './CardPixelArt';
import { MiniMap } from './MiniMap';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onOpenGrimoire: (tab?: 'cards' | 'combos' | 'warp' | 'shop') => void;
  onSwapDeck: () => void;
  onTouchInput: (action: keyof InputState, active: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  showTouchControls,
  onToggleMute,
  onToggleTouch,
  onOpenGrimoire,
  onSwapDeck,
  onTouchInput,
}) => {
  const deck = hud.decks[hud.activeDeck];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / hud.maxMp) * 100));
  const expPct = Math.max(0, Math.min(100, (hud.exp / hud.nextExp) * 100));

  const bulletFusion = getBulletCombo(deck.bullet1, deck.bullet2);
  const harmonyCombo = getGuardianEnchantCombo(deck.guardian, deck.enchant);
  const enchantLv = deck.enchant ? hud.collectedCards[deck.enchant] || 0 : 0;

  return (
    <div className="w-full flex flex-col gap-1.5 select-none">
      {/* Top Fixed-Height Castlevania DS-style Status Bar (never shifts on text changes) */}
      <div className="w-full bg-[#161024] border border-amber-300/25 rounded-lg px-3 py-2 flex flex-wrap lg:flex-nowrap lg:h-[76px] items-center justify-between gap-2 overflow-hidden">
        {/* Left: HP / MP / LV / Gold */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex flex-col w-[64px] shrink-0">
            <span className="text-[11px] text-amber-200/80 font-display leading-tight">
              Sakura
            </span>
            <span className="font-mono-num text-sm font-bold text-white leading-tight tabular-nums">
              LV.{hud.level}
            </span>
            <span className="font-mono-num text-[11px] font-semibold text-amber-300 leading-tight truncate tabular-nums">
              {hud.gold} G
            </span>
          </div>

          <div className="flex flex-col gap-1 w-[178px] shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-num text-rose-300 w-5 shrink-0">HP</span>
              <div className="flex-1 h-2 bg-[#0c0814] rounded-sm overflow-hidden border border-rose-400/30">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-rose-100 w-[58px] text-right tabular-nums shrink-0">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-num text-sky-300 w-5 shrink-0">MP</span>
              <div className="flex-1 h-2 bg-[#0c0814] rounded-sm overflow-hidden border border-sky-400/30">
                <div
                  className="h-full bg-sky-500 transition-[width] duration-150"
                  style={{ width: `${mpPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-sky-100 w-[58px] text-right tabular-nums shrink-0">
                {hud.mp}/{hud.maxMp}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-num text-amber-300/80 w-5 shrink-0">EXP</span>
              <div className="flex-1 h-1 bg-[#0c0814] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${expPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] text-amber-200/80 w-[72px] text-right tabular-nums shrink-0">
                {Object.keys(hud.collectedCards).length}/{CARD_LIST.length}·{hud.defeatedBosses.length}/9★
              </span>
            </div>
          </div>
        </div>

        {/* Center: 4 Deck Slots (Bullet1, Bullet2, Guardian, Enchant) + Fusion [F] + Harmony [R] */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            onClick={onSwapDeck}
            className="w-[62px] h-[52px] rounded bg-[#23193a] border border-amber-300/30 hover:border-amber-300/60 text-[11px] font-medium text-amber-100 flex flex-col items-center justify-center gap-0.5 transition-colors shrink-0 cursor-pointer"
            title="Swap Card Deck (Q / Tab)"
          >
            <Repeat className="w-3.5 h-3.5 text-amber-300" />
            <span className="whitespace-nowrap">Deck {hud.activeDeck === 0 ? 'A' : 'B'}</span>
          </button>

          {(
            [
              {
                key: 'bullet1' as const,
                hotkey: 'B1·U/C',
                accent: 'border-rose-400/40',
                labelColor: 'text-rose-300',
                active: false,
                isMaxEnchant: false,
              },
              {
                key: 'bullet2' as const,
                hotkey: 'B2·H/N',
                accent: 'border-pink-400/40',
                labelColor: 'text-pink-300',
                active: false,
                isMaxEnchant: false,
              },
              {
                key: 'guardian' as const,
                hotkey: 'Grd·O',
                accent: hud.guardianActive ? 'border-sky-300 bg-sky-950/50' : 'border-sky-400/40',
                labelColor: 'text-sky-300',
                active: hud.guardianActive,
                isMaxEnchant: false,
              },
              {
                key: 'enchant' as const,
                hotkey: enchantLv >= MAX_CARD_LEVEL ? 'Enc·MAX' : 'Enc',
                accent:
                  enchantLv >= MAX_CARD_LEVEL
                    ? 'border-amber-300 bg-amber-950/35'
                    : 'border-amber-400/40',
                labelColor: enchantLv >= MAX_CARD_LEVEL ? 'text-amber-200' : 'text-amber-300',
                active: false,
                isMaxEnchant: enchantLv >= MAX_CARD_LEVEL,
              },
            ] as const
          ).map((slot) => {
            const cid = deck[slot.key];
            const cdef = cid ? CARDS[cid] : null;
            return (
              <button
                key={slot.key}
                onClick={() => onOpenGrimoire('cards')}
                className={`flex items-center gap-1.5 px-1.5 h-[52px] rounded border bg-[#120d1e] hover:border-amber-300/60 transition-colors cursor-pointer shrink-0 ${slot.accent}`}
                title={cdef ? `${cdef.name} · Open Grimoire (I)` : 'Empty Slot · Open Grimoire (I)'}
              >
                <CardPixelArt
                  cardId={cid}
                  locked={!cid}
                  level={cid ? hud.collectedCards[cid] : undefined}
                  size="sm"
                />
                <div className="hidden sm:flex flex-col text-left w-[56px]">
                  <span className={`text-[9px] font-mono-num leading-tight ${slot.labelColor} whitespace-nowrap truncate`}>
                    {slot.hotkey}{slot.active ? '·ON' : ''}
                  </span>
                  <span className="text-[11px] text-slate-100 truncate leading-tight">
                    {cdef ? cdef.name.replace('The ', '') : 'None'}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Bullet Fusion [F] + Guardian Harmony [R] Compact Chips */}
          <div className="hidden xl:flex flex-col gap-1 w-[108px] shrink-0">
            <button
              onClick={() => onOpenGrimoire('combos')}
              className={`h-[24px] px-2 rounded border flex items-center gap-1.5 transition-colors cursor-pointer ${
                bulletFusion
                  ? hud.comboCooldown > 0
                    ? 'bg-[#1a1329] border-amber-400/25 opacity-75'
                    : 'bg-amber-950/40 border-amber-300/60 hover:border-amber-200'
                  : 'bg-[#120d1e] border-white/10 hover:border-amber-300/40'
              }`}
              title={
                bulletFusion
                  ? `[F] ${bulletFusion.name} (${bulletFusion.mpCost} MP)`
                  : 'Equip 2 Bullet Cards to unlock Fusion [F]'
              }
            >
              <Flame className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="text-[10px] font-mono-num text-amber-200 truncate">
                {hud.comboCooldown > 0
                  ? `F:${hud.comboCooldown}s`
                  : bulletFusion
                  ? `F:${bulletFusion.name}`
                  : 'F:2 Bullets'}
              </span>
            </button>

            <button
              onClick={() => onOpenGrimoire('combos')}
              className={`h-[24px] px-2 rounded border flex items-center gap-1.5 transition-colors cursor-pointer ${
                harmonyCombo
                  ? hud.harmonyCooldown > 0
                    ? 'bg-[#1a1329] border-violet-400/25 opacity-75'
                    : 'bg-violet-950/45 border-violet-300/60 hover:border-violet-200'
                  : 'bg-[#120d1e] border-white/10 hover:border-violet-300/40'
              }`}
              title={
                harmonyCombo
                  ? `[R/G] ${harmonyCombo.name} (${harmonyCombo.mpCost} MP)`
                  : 'Equip Guardian + Enchant for Harmony [R/G]'
              }
            >
              <Sparkles className="w-3 h-3 text-violet-300 shrink-0" />
              <span className="text-[10px] font-mono-num text-violet-200 truncate">
                {hud.harmonyCooldown > 0
                  ? `R:${hud.harmonyCooldown}s`
                  : harmonyCombo
                  ? `R:${harmonyCombo.name}`
                  : 'R:Grd+Enc'}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Minimap & Fixed-Slot Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:block shrink-0">
            <MiniMap
              currentRoomId={hud.roomId}
              visitedRooms={hud.visitedRooms}
              defeatedBosses={hud.defeatedBosses}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => hud.nearWarp && onOpenGrimoire('warp')}
              disabled={!hud.nearWarp}
              className={`w-[66px] h-[34px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center ${
                hud.nearWarp
                  ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                  : 'bg-[#1e1730] text-slate-500 border border-white/10 cursor-not-allowed'
              }`}
              title={hud.nearWarp ? 'Open Warp Mirror (E)' : 'Stand at a Warp Mirror to fast-travel'}
            >
              Warp(E)
            </button>
            <button
              onClick={() => onOpenGrimoire('shop')}
              className="px-2.5 h-[34px] rounded-md bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Open Tomoyo's Boutique (B)"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Shop</span>
            </button>
            <button
              onClick={() => onOpenGrimoire('cards')}
              className="px-2.5 h-[34px] rounded-md bg-pink-600 hover:bg-pink-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              onClick={onToggleTouch}
              className={`p-2 h-[34px] rounded-md border transition-colors cursor-pointer shrink-0 ${
                showTouchControls
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                  : 'bg-[#23193a] border-white/10 text-slate-300 hover:text-white'
              }`}
              title="Toggle On-Screen Gamepad"
              aria-label="Toggle On-Screen Gamepad"
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleMute}
              className="p-2 h-[34px] rounded-md bg-[#23193a] border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Fixed Single-Line Room Title & Controls Strip (truncate prevents any vertical shift) */}
      <div className="h-6 w-full flex items-center justify-between gap-3 px-2 text-xs text-slate-300 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <span className="font-display font-semibold text-amber-200 whitespace-nowrap shrink-0">
            {hud.roomName}
          </span>
          {hud.hintBanner && (
            <>
              <span className="text-slate-500 shrink-0" aria-hidden="true">·</span>
              <span className="text-slate-300 truncate min-w-0" title={hud.hintBanner}>
                {hud.hintBanner}
              </span>
            </>
          )}
        </div>
        <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-400 whitespace-nowrap shrink-0">
          <span>Staff: J/Z</span>
          <span aria-hidden="true">·</span>
          <span>B1: U/C</span>
          <span aria-hidden="true">·</span>
          <span>B2: H/N</span>
          <span aria-hidden="true">·</span>
          <span>Fuse: F</span>
          <span aria-hidden="true">·</span>
          <span>Guard: O/V</span>
          <span aria-hidden="true">·</span>
          <span>Harmony: R/G</span>
          <span aria-hidden="true">·</span>
          <span>Shop: B</span>
        </div>
      </div>

      {/* Sealed Card Toast Notification */}
      {hud.recentSeal && (
        <div className="fixed bottom-6 right-6 z-40 bg-[#1a122b]/95 border-2 border-amber-300/75 rounded-lg p-3 shadow-2xl flex items-center gap-3 max-w-xs pointer-events-none">
          <CardPixelArt
            cardId={hud.recentSeal.cardId}
            level={hud.recentSeal.newLevel}
            size="sm"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-amber-300">
              {hud.recentSeal.isMaxed
                ? `LV.${MAX_CARD_LEVEL} MAX · Spirit Cast Awakened!`
                : hud.recentSeal.isNew
                ? 'New Card Sealed!'
                : `Card Rank Up · Lv.${hud.recentSeal.newLevel}/${MAX_CARD_LEVEL}`}
            </div>
            <div className="font-display text-sm font-bold text-white truncate">
              {CARDS[hud.recentSeal.cardId].name}
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              {hud.recentSeal.isMaxed
                ? CARDS[hud.recentSeal.cardId].maxedTrait
                : `${CARDS[hud.recentSeal.cardId].type.toUpperCase()} skill ready`}
            </div>
          </div>
        </div>
      )}

      {/* Active Boss Health Bar */}
      {hud.activeBoss && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4 pointer-events-none">
          <div className="bg-[#140d21]/90 border border-rose-400/50 rounded-lg px-4 py-2 shadow-xl">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-display font-bold text-rose-200 truncate">{hud.activeBoss.name}</span>
              <span className="font-mono-num text-rose-100 tabular-nums shrink-0">
                {Math.ceil(hud.activeBoss.hp)} / {hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#090611] rounded-sm overflow-hidden border border-rose-500/40">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-pink-400 transition-[width] duration-100"
                style={{ width: `${Math.max(0, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Touch / Mouse Gamepad */}
      {showTouchControls && (
        <div className="fixed bottom-4 inset-x-4 z-40 flex items-end justify-between pointer-events-none">
          <div className="grid grid-cols-3 gap-1.5 pointer-events-auto bg-[#140e21]/75 p-2 rounded-xl border border-white/10">
            <div />
            <button
              onPointerDown={() => onTouchInput('up', true)}
              onPointerUp={() => onTouchInput('up', false)}
              onPointerLeave={() => onTouchInput('up', false)}
              className="w-11 h-11 rounded bg-[#271d3f] active:bg-pink-600 text-xs font-bold text-white"
            >
              ▲
            </button>
            <div />
            <button
              onPointerDown={() => onTouchInput('left', true)}
              onPointerUp={() => onTouchInput('left', false)}
              onPointerLeave={() => onTouchInput('left', false)}
              className="w-11 h-11 rounded bg-[#271d3f] active:bg-pink-600 text-xs font-bold text-white"
            >
              ◀
            </button>
            <button
              onPointerDown={() => onTouchInput('down', true)}
              onPointerUp={() => onTouchInput('down', false)}
              onPointerLeave={() => onTouchInput('down', false)}
              className="w-11 h-11 rounded bg-[#271d3f] active:bg-pink-600 text-xs font-bold text-white"
            >
              ▼
            </button>
            <button
              onPointerDown={() => onTouchInput('right', true)}
              onPointerUp={() => onTouchInput('right', false)}
              onPointerLeave={() => onTouchInput('right', false)}
              className="w-11 h-11 rounded bg-[#271d3f] active:bg-pink-600 text-xs font-bold text-white"
            >
              ▶
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5 pointer-events-auto bg-[#140e21]/75 p-2 rounded-xl border border-white/10">
            <button
              onPointerDown={() => onTouchInput('bullet1Pressed', true)}
              className="w-11 h-11 rounded bg-rose-700 active:bg-rose-500 text-[10px] font-bold text-white"
            >
              B1
            </button>
            <button
              onPointerDown={() => onTouchInput('bullet2Pressed', true)}
              className="w-11 h-11 rounded bg-pink-700 active:bg-pink-500 text-[10px] font-bold text-white"
            >
              B2
            </button>
            <button
              onPointerDown={() => onTouchInput('comboPressed', true)}
              className="w-11 h-11 rounded bg-amber-600 active:bg-amber-400 text-[10px] font-bold text-white"
            >
              F:Fuse
            </button>
            <button
              onPointerDown={() => onTouchInput('harmonyPressed', true)}
              className="w-11 h-11 rounded bg-violet-700 active:bg-violet-500 text-[10px] font-bold text-white"
            >
              R:Harm
            </button>
            <button
              onPointerDown={() => onTouchInput('guardianPressed', true)}
              className="w-11 h-11 rounded bg-sky-700 active:bg-sky-500 text-[10px] font-bold text-white"
            >
              Guard
            </button>
            <button
              onPointerDown={() => onTouchInput('attackPressed', true)}
              className="w-11 h-11 rounded bg-pink-600 active:bg-pink-400 text-[11px] font-bold text-white"
            >
              Staff
            </button>
            <button
              onPointerDown={() => onTouchInput('dashPressed', true)}
              className="w-11 h-11 rounded bg-purple-700 active:bg-purple-500 text-[11px] font-bold text-white"
            >
              Dash
            </button>
            <button
              onPointerDown={() => {
                onTouchInput('jumpPressed', true);
                onTouchInput('jumpHeld', true);
              }}
              onPointerUp={() => onTouchInput('jumpHeld', false)}
              onPointerLeave={() => onTouchInput('jumpHeld', false)}
              className="w-11 h-11 rounded bg-indigo-600 active:bg-indigo-400 text-[11px] font-bold text-white"
            >
              Jump
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
