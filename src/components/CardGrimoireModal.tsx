import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Lock,
  Map as MapIcon,
  ShoppingBag,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ALL_BULLET_FUSIONS,
  ALL_HARMONY_COMBOS,
  CARD_LIST,
  CARDS,
  COSTUME_LIST,
  COSTUMES,
  getBulletCombo,
  getGuardianEnchantCombo,
  GUARDIAN_SEQUENCE,
  SHOP_ITEMS,
  WEAPON_LIST,
  WEAPONS,
} from '../game/cards';
import {
  CardId,
  CardType,
  CostumeId,
  DeckSlot,
  HudSnapshot,
  MAX_CARD_LEVEL,
  ShopItemId,
  WeaponId,
} from '../game/types';
import { ROOM_LIST } from '../game/worldMap';
import { CardPixelArt } from './CardPixelArt';
import { MiniMap } from './MiniMap';

interface CardGrimoireModalProps {
  hud: HudSnapshot;
  initialTab?: 'cards' | 'combos' | 'warp' | 'shop';
  onClose: () => void;
  onEquipCard: (deckIdx: 0 | 1, cardId: CardId | null, slot: DeckSlot) => void;
  onSwapDeck: () => void;
  onWarpToRoom: (roomId: string) => void;
  onBuyShopItem: (itemId: ShopItemId) => void;
  onBuyCostume: (costumeId: CostumeId) => void;
  onEquipCostume: (costumeId: CostumeId) => void;
  onBuyWeapon: (weaponId: WeaponId) => void;
  onEquipWeapon: (weaponId: WeaponId) => void;
}

export const CardGrimoireModal: React.FC<CardGrimoireModalProps> = ({
  hud,
  initialTab = 'cards',
  onClose,
  onEquipCard,
  onSwapDeck,
  onWarpToRoom,
  onBuyShopItem,
  onBuyCostume,
  onEquipCostume,
  onBuyWeapon,
  onEquipWeapon,
}) => {
  const [section, setSection] = useState<'cards' | 'combos' | 'warp' | 'shop'>(initialTab);
  const [filter, setFilter] = useState<'all' | CardType>('all');
  const [comboCategory, setComboCategory] = useState<'bullet' | 'harmony'>('bullet');
  const [comboOwnedOnly, setComboOwnedOnly] = useState<boolean>(true);
  const [comboCardFilter, setComboCardFilter] = useState<CardId | 'all'>('all');

  const sortCardsCollectedFirst = (list: typeof CARD_LIST) => {
    return [...list].sort((a, b) => {
      const hasA = (hud.collectedCards[a.id] || 0) > 0 ? 1 : 0;
      const hasB = (hud.collectedCards[b.id] || 0) > 0 ? 1 : 0;
      return hasB - hasA;
    });
  };

  const filteredCards = useMemo(() => {
    const subset = CARD_LIST.filter((c) => filter === 'all' || c.type === filter);
    return sortCardsCollectedFirst(subset);
  }, [filter, hud.collectedCards]);

  const collectedInFilterCount = useMemo(
    () => filteredCards.filter((c) => (hud.collectedCards[c.id] || 0) > 0).length,
    [filteredCards, hud.collectedCards]
  );

  // When any collected card exists in this tab, lock carousel navigation strictly to collected cards
  const navigableCount =
    collectedInFilterCount > 0 ? collectedInFilterCount : filteredCards.length;

  const [carouselIndex, setCarouselIndex] = useState<number>(() => {
    const deck = hud.decks[hud.activeDeck];
    const startId = deck.bullet1 || deck.bullet2 || deck.guardian || deck.enchant;
    const sortedAll = sortCardsCollectedFirst(CARD_LIST);
    if (startId) {
      const idx = sortedAll.findIndex((c) => c.id === startId);
      if (idx >= 0) return idx;
    }
    return 0;
  });

  useEffect(() => {
    setSection(initialTab);
  }, [initialTab]);

  const activeDeck = hud.decks[hud.activeDeck];
  const collectedCount = Object.keys(hud.collectedCards).length;
  const mapPercent = Math.round((hud.visitedRooms.length / ROOM_LIST.length) * 100);
  const activeBulletFusion = getBulletCombo(activeDeck.bullet1, activeDeck.bullet2);
  const activeHarmonyCombo = getGuardianEnchantCombo(activeDeck.guardian, activeDeck.enchant);

  const safeIndex =
    navigableCount > 0
      ? ((carouselIndex % navigableCount) + navigableCount) % navigableCount
      : 0;
  const inspectedCard = filteredCards[safeIndex] || CARDS.fiery;
  const inspectedId = inspectedCard.id;
  const inspectedLv = hud.collectedCards[inspectedId] || 0;
  const inspectedMaxed = inspectedLv >= MAX_CARD_LEVEL;

  const isInBullet1 = activeDeck.bullet1 === inspectedId;
  const isInBullet2 = activeDeck.bullet2 === inspectedId;
  const isInGuardian = activeDeck.guardian === inspectedId;
  const isInEnchant = activeDeck.enchant === inspectedId;
  const inspectedEquippedAny = isInBullet1 || isInBullet2 || isInGuardian || isInEnchant;

  const shiftCarousel = (delta: number) => {
    if (navigableCount === 0) return;
    setCarouselIndex((prev) => (((prev % navigableCount) + delta + navigableCount) % navigableCount));
  };

  const handleFilterChange = (tab: 'all' | CardType) => {
    setFilter(tab);
    const nextList = sortCardsCollectedFirst(
      CARD_LIST.filter((c) => tab === 'all' || c.type === tab)
    );
    const nextCollectedCount = nextList.filter((c) => (hud.collectedCards[c.id] || 0) > 0).length;
    const currentIdx = nextList.findIndex((c) => c.id === inspectedId);
    if (nextCollectedCount > 0) {
      setCarouselIndex(currentIdx >= 0 && currentIdx < nextCollectedCount ? currentIdx : 0);
    } else {
      setCarouselIndex(currentIdx >= 0 ? currentIdx : 0);
    }
  };

  const handleEquipSlot = (id: CardId, slot: DeckSlot) => {
    const lv = hud.collectedCards[id] || 0;
    if (lv <= 0) return;
    const isEquippedHere = activeDeck[slot] === id;
    onEquipCard(hud.activeDeck, isEquippedHere ? null : id, slot);
  };

  useEffect(() => {
    if (section !== 'cards') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        setCarouselIndex((prev) =>
          navigableCount ? ((prev % navigableCount) - 1 + navigableCount) % navigableCount : 0
        );
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        e.stopPropagation();
        setCarouselIndex((prev) =>
          navigableCount ? ((prev % navigableCount) + 1) % navigableCount : 0
        );
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (inspectedLv > 0) {
          const targetSlot: DeckSlot =
            inspectedCard.type === 'bullet'
              ? isInBullet1
                ? 'bullet1'
                : isInBullet2
                ? 'bullet2'
                : !activeDeck.bullet1
                ? 'bullet1'
                : !activeDeck.bullet2
                ? 'bullet2'
                : 'bullet1'
              : inspectedCard.type;
          onEquipCard(
            hud.activeDeck,
            activeDeck[targetSlot] === inspectedId ? null : inspectedId,
            targetSlot
          );
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    section,
    navigableCount,
    inspectedLv,
    inspectedId,
    inspectedCard.type,
    activeDeck,
    isInBullet1,
    isInBullet2,
    hud.activeDeck,
    onEquipCard,
  ]);

  const displayedBulletFusions = useMemo(() => {
    return ALL_BULLET_FUSIONS.filter((f) => {
      const [a, b] = f.ingredients;
      if (comboCardFilter !== 'all' && a !== comboCardFilter && b !== comboCardFilter) {
        return false;
      }
      if (comboOwnedOnly) {
        return (hud.collectedCards[a] || 0) > 0 && (hud.collectedCards[b] || 0) > 0;
      }
      return true;
    });
  }, [comboOwnedOnly, comboCardFilter, hud.collectedCards]);

  const displayedHarmonyCombos = useMemo(() => {
    return ALL_HARMONY_COMBOS.filter((h) => {
      const [g, e] = h.ingredients;
      if (comboCardFilter !== 'all' && g !== comboCardFilter && e !== comboCardFilter) {
        return false;
      }
      if (comboOwnedOnly) {
        return (hud.collectedCards[g] || 0) > 0 && (hud.collectedCards[e] || 0) > 0;
      }
      return true;
    });
  }, [comboOwnedOnly, comboCardFilter, hud.collectedCards]);

  const tierLabel =
    inspectedLv >= MAX_CARD_LEVEL
      ? 'Tier IV · Lv.9 Spirit Cast'
      : inspectedLv >= 6
      ? 'Tier III · Awakened Form'
      : inspectedLv >= 3
      ? 'Tier II · Evolved Form'
      : 'Tier I · Base Form';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Card Grimoire"
    >
      <div className="w-full max-w-5xl bg-[#1a1329] border border-amber-300/35 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header & Primary Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-amber-300/20 bg-[#140e21]">
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="w-5 h-5 text-amber-300 shrink-0" />
            <h2 className="font-display text-lg font-bold text-amber-100 tracking-wide truncate">
              The Clow Grimoire
            </h2>
            <span className="text-xs text-slate-400 font-mono-num whitespace-nowrap shrink-0">
              {collectedCount}/{CARD_LIST.length} Cards
              <span className="mx-1.5" aria-hidden="true">·</span>
              {hud.defeatedBosses.length}/{hud.totalGuardians} Guardians
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="text-amber-300 font-semibold">{hud.gold} G</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#1f1633] border border-white/10 rounded-lg">
              <button
                onClick={() => setSection('cards')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  section === 'cards' ? 'bg-pink-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Carousel & Map</span>
              </button>
              <button
                onClick={() => setSection('combos')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  section === 'combos' ? 'bg-amber-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Combo Codex</span>
              </button>
              <button
                onClick={() => setSection('warp')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  section === 'warp' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Warp Mirrors</span>
              </button>
              <button
                onClick={() => setSection('shop')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  section === 'shop'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Boutique</span>
              </button>
            </div>

            <button
              onClick={onSwapDeck}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#281e3f] border border-amber-300/30 text-amber-100 hover:bg-[#352852] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Deck {hud.activeDeck === 0 ? 'A' : 'B'} (Q)
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close Grimoire"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section 1: Shuffling Card Carousel, 4-Slot Deck & Sequential Guardian Map */}
        {section === 'cards' && (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Active 4-Slot Deck + Castle Map + Sequential Guardian Trials */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="bg-[#140e21] border border-amber-300/20 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-semibold text-amber-200">
                    Equipped {hud.activeDeck === 0 ? 'Deck A' : 'Deck B'}
                  </h3>
                  <span className="text-xs text-slate-400 font-mono-num">
                    Lv.{hud.level} · HP {hud.hp}/{hud.maxHp}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { slot: 'bullet1' as DeckSlot, label: 'Bullet 1 [U/C]', color: 'text-rose-300' },
                      { slot: 'bullet2' as DeckSlot, label: 'Bullet 2 [H/N]', color: 'text-pink-300' },
                      { slot: 'guardian' as DeckSlot, label: 'Guard [O/V]', color: 'text-sky-300' },
                      { slot: 'enchant' as DeckSlot, label: 'Enchant [Auto]', color: 'text-amber-300' },
                    ] as const
                  ).map((item) => {
                    const cid = activeDeck[item.slot];
                    const cdef = cid ? CARDS[cid] : null;
                    const lv = cid ? hud.collectedCards[cid] || 1 : undefined;
                    return (
                      <button
                        key={item.slot}
                        onClick={() => {
                          if (!cid) return;
                          const idx = filteredCards.findIndex((c) => c.id === cid);
                          if (idx >= 0) setCarouselIndex(idx);
                          else {
                            setFilter('all');
                            const allSorted = sortCardsCollectedFirst(CARD_LIST);
                            const allIdx = allSorted.findIndex((c) => c.id === cid);
                            if (allIdx >= 0) setCarouselIndex(allIdx);
                          }
                        }}
                        onDoubleClick={() => cid && onEquipCard(hud.activeDeck, null, item.slot)}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-[#1e1633] border border-white/10 hover:border-amber-300/40 transition-colors cursor-pointer text-center"
                        title={cid ? 'Click to inspect · Double-click to unequip' : 'Empty slot'}
                      >
                        <span className={`text-[10px] font-medium whitespace-nowrap ${item.color}`}>
                          {item.label}
                        </span>
                        <CardPixelArt cardId={cid} locked={!cid} level={lv} size="sm" />
                        <span className="text-[11px] text-slate-200 truncate w-full">
                          {cdef ? cdef.name.replace('The ', '') : 'Empty'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Deck Fusion [F] & Harmony [R] Status */}
                <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300/90 font-medium shrink-0">Bullet Fusion [F]:</span>
                    <span className="text-amber-100 truncate">
                      {activeBulletFusion
                        ? `${activeBulletFusion.name} (${activeBulletFusion.mpCost} MP)`
                        : 'Equip 2 Bullet Cards'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-violet-300/90 font-medium shrink-0">Harmony [R/G]:</span>
                    <span className="text-violet-100 truncate">
                      {activeHarmonyCombo
                        ? `${activeHarmonyCombo.name} (${activeHarmonyCombo.mpCost} MP)`
                        : 'Equip Guardian + Enchant'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-pink-300/90 font-medium shrink-0">Weapon [J/Z]:</span>
                    <span className="text-pink-100 truncate">
                      {WEAPONS[hud.equippedWeapon].name} · {WEAPONS[hud.equippedWeapon].styleLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Castle Map + Sequential Guardian Trial Tree */}
              <div className="bg-[#140e21] border border-amber-300/20 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapIcon className="w-4 h-4 text-pink-300" />
                    <h3 className="font-display text-sm font-semibold text-amber-200">
                      Tomoeda Castle &amp; Guardian Trials
                    </h3>
                  </div>
                  <span className="font-mono-num text-xs text-slate-400">
                    {mapPercent}% ({hud.visitedRooms.length}/{ROOM_LIST.length})
                  </span>
                </div>
                <div className="flex justify-center overflow-x-auto">
                  <MiniMap
                    currentRoomId={hud.roomId}
                    visitedRooms={hud.visitedRooms}
                    defeatedBosses={hud.defeatedBosses}
                    expanded
                  />
                </div>

                {/* Sequential + Forked Guardian Tree */}
                <div className="pt-2 border-t border-white/10 space-y-1.5 max-h-[175px] overflow-y-auto pr-1">
                  <div className="flex items-center justify-between text-[11px] text-amber-200/85 font-semibold mb-1">
                    <span className="flex items-center gap-1">
                      <Swords className="w-3.5 h-3.5 text-rose-300" />
                      Sequential Trials (Forked Paths)
                    </span>
                    <span className="font-mono-num">
                      {hud.defeatedBosses.length}/10 · {collectedCount}/{CARD_LIST.length} Cards
                    </span>
                  </div>
                  {GUARDIAN_SEQUENCE.map((node) => {
                    const defeated = hud.defeatedBosses.includes(node.bossType);
                    const prereqsMet = node.prereqs.every((p) => hud.defeatedBosses.includes(p));
                    const cardsMet = !node.requiresAllCards || collectedCount >= CARD_LIST.length;
                    const available = !defeated && prereqsMet && cardsMet;
                    return (
                      <div
                        key={node.bossType}
                        className={`px-2.5 py-1.5 rounded border text-[11px] flex items-center justify-between gap-2 ${
                          defeated
                            ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
                            : available
                            ? 'bg-amber-950/30 border-amber-400/50 text-amber-100'
                            : 'bg-[#0e0918] border-white/10 text-slate-400'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            {node.branchLabel}: {node.title}
                          </div>
                          <div className="text-[10px] opacity-80 truncate">
                            {node.cardReward
                              ? `Drops: ${CARDS[node.cardReward].name} (Boss-Only)`
                              : `Final Boss · Requires All ${CARD_LIST.length} Cards`}
                          </div>
                        </div>
                        <span className="shrink-0 flex items-center gap-1 font-mono-num text-[10px]">
                          {defeated ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Cleared</span>
                            </>
                          ) : available ? (
                            <span className="text-amber-300 font-bold">Open</span>
                          ) : (
                            <>
                              <Lock className="w-3 h-3 text-slate-500" />
                              <span>Sealed</span>
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Shuffling Horizontal Card Carousel + Inspector */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-sm font-semibold text-amber-200">
                    Clow Deck Carousel
                  </h3>
                  <span className="font-mono-num text-xs text-slate-400">
                    {collectedInFilterCount > 0
                      ? `${safeIndex + 1} / ${collectedInFilterCount} Sealed (${filteredCards.length} Total)`
                      : `${safeIndex + 1} / ${filteredCards.length}`}
                  </span>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#140e21] border border-white/10 rounded-lg">
                  {(['all', 'bullet', 'guardian', 'enchant'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => handleFilterChange(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filter === tab ? 'bg-pink-600 text-white' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab === 'all'
                        ? 'All'
                        : tab === 'bullet'
                        ? 'Bullet'
                        : tab === 'guardian'
                        ? 'Guardian'
                        : 'Enchant'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shuffling Card Carousel Stage */}
              <div className="relative h-[235px] bg-[#120c20] border border-amber-300/25 rounded-xl overflow-hidden flex items-center justify-center select-none">
                <div
                  className="absolute w-48 h-48 rounded-full pointer-events-none opacity-25 blur-2xl"
                  style={{
                    backgroundColor:
                      inspectedLv > 0 ? inspectedCard.accentColor : '#6b21a8',
                  }}
                />

                <button
                  onClick={() => shiftCarousel(-1)}
                  className="absolute left-3 z-40 w-10 h-10 rounded-lg bg-[#1e1533]/90 hover:bg-pink-600 border border-amber-300/35 text-amber-100 flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                  aria-label="Shuffle Previous Card"
                  title="Previous Card (Left Arrow)"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  onClick={() => shiftCarousel(1)}
                  className="absolute right-3 z-40 w-10 h-10 rounded-lg bg-[#1e1533]/90 hover:bg-pink-600 border border-amber-300/35 text-amber-100 flex items-center justify-center transition-colors cursor-pointer shadow-lg"
                  aria-label="Shuffle Next Card"
                  title="Next Card (Right Arrow)"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="relative w-full h-full flex items-center justify-center">
                  {filteredCards.map((card, i) => {
                    const n = filteredCards.length;
                    let diff = i - safeIndex;
                    if (n > 4) {
                      if (diff > n / 2) diff -= n;
                      if (diff < -n / 2) diff += n;
                    }
                    if (Math.abs(diff) > 3) return null;

                    const lv = hud.collectedCards[card.id] || 0;
                    const unlocked = lv > 0;
                    const isUnselectable = !unlocked && collectedInFilterCount > 0;
                    const isCenter = diff === 0;
                    const eqB1 = activeDeck.bullet1 === card.id;
                    const eqB2 = activeDeck.bullet2 === card.id;
                    const eqOther =
                      activeDeck.guardian === card.id || activeDeck.enchant === card.id;
                    const isEquipped = eqB1 || eqB2 || eqOther;

                    const translateX = diff * 112;
                    const scale =
                      diff === 0
                        ? 1.08
                        : Math.abs(diff) === 1
                        ? 0.86
                        : Math.abs(diff) === 2
                        ? 0.68
                        : 0.54;
                    const rotateDeg = diff * 4.5;
                    const opacity =
                      diff === 0
                        ? 1
                        : Math.abs(diff) === 1
                        ? isUnselectable
                          ? 0.45
                          : 0.84
                        : Math.abs(diff) === 2
                        ? isUnselectable
                          ? 0.28
                          : 0.48
                        : 0;
                    const zIndex = 30 - Math.abs(diff) * 6;

                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isUnselectable}
                        onClick={() => {
                          if (isUnselectable) return;
                          if (!isCenter) {
                            setCarouselIndex(i);
                            return;
                          }
                          if (card.type === 'bullet') {
                            handleEquipSlot(card.id, eqB2 ? 'bullet2' : !activeDeck.bullet1 || eqB1 ? 'bullet1' : 'bullet2');
                          } else {
                            handleEquipSlot(card.id, card.type);
                          }
                        }}
                        style={{
                          transform: `translateX(${translateX}px) scale(${scale}) rotate(${rotateDeg}deg)`,
                          opacity,
                          zIndex,
                        }}
                        className={`absolute flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-200 ease-out focus:outline-none ${
                          isUnselectable ? 'cursor-not-allowed' : 'cursor-pointer'
                        } ${
                          isCenter
                            ? isEquipped
                              ? 'ring-2 ring-pink-400 bg-pink-950/35 shadow-[0_0_24px_rgba(244,114,182,0.35)]'
                              : 'ring-2 ring-amber-300/70 bg-[#1e1535]/90 shadow-[0_0_22px_rgba(251,191,36,0.2)]'
                            : 'bg-[#160f28]/80 hover:brightness-110'
                        }`}
                      >
                        <CardPixelArt
                          cardId={card.id}
                          locked={!unlocked}
                          level={unlocked ? lv : undefined}
                          size="lg"
                        />
                        <div className="text-center w-24">
                          <div className="font-display text-xs font-bold text-amber-100 truncate">
                            {unlocked ? card.name.replace('The ', '') : '???'}
                          </div>
                          <div className="font-mono-num text-[10px] text-slate-400">
                            {unlocked
                              ? eqB1
                                ? 'Slot B1'
                                : eqB2
                                ? 'Slot B2'
                                : eqOther
                                ? 'Equipped'
                                : lv >= MAX_CARD_LEVEL
                                ? 'Lv.9 MAX'
                                : `Lv.${lv}/${MAX_CARD_LEVEL}`
                              : 'Unsealed'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="absolute bottom-2 inset-x-0 text-center text-[10px] text-slate-400 pointer-events-none">
                  {collectedInFilterCount > 0
                    ? 'Collected cards first · Wraps cleanly across sealed cards only'
                    : 'Seal any Clow Card from monsters to begin equipping'}
                </div>
              </div>

              {/* Selected Card Details & Dual-Slot Equip Controls */}
              <div className="bg-[#140e21] border border-amber-300/20 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h4 className="font-display text-base font-bold text-amber-100">
                        {inspectedLv > 0 ? inspectedCard.name : 'Unsealed Clow Card'}
                      </h4>
                      <span className="text-xs text-amber-300/80 font-bold">
                        {inspectedCard.kanji}
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-400 uppercase">
                        {inspectedCard.type}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {inspectedCard.mpCost > 0
                          ? `${inspectedCard.mpCost} MP${inspectedCard.type === 'guardian' ? '/s' : ''}`
                          : 'Passive'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Dropped by {inspectedCard.sourceLabel}
                    </div>
                  </div>

                  {/* Dual Bullet Buttons OR Guardian/Enchant Button */}
                  {inspectedCard.type === 'bullet' ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleEquipSlot(inspectedId, 'bullet1')}
                        disabled={inspectedLv === 0}
                        className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          inspectedLv === 0
                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                            : isInBullet1
                            ? 'bg-slate-700 hover:bg-slate-600 text-rose-200 cursor-pointer'
                            : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                        }`}
                      >
                        {isInBullet1 ? 'Unequip B1' : 'Equip Slot 1 [U]'}
                      </button>
                      <button
                        onClick={() => handleEquipSlot(inspectedId, 'bullet2')}
                        disabled={inspectedLv === 0}
                        className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          inspectedLv === 0
                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                            : isInBullet2
                            ? 'bg-slate-700 hover:bg-slate-600 text-pink-200 cursor-pointer'
                            : 'bg-pink-600 hover:bg-pink-500 text-white cursor-pointer'
                        }`}
                      >
                        {isInBullet2 ? 'Unequip B2' : 'Equip Slot 2 [H]'}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() =>
                        handleEquipSlot(
                          inspectedId,
                          inspectedCard.type === 'guardian' ? 'guardian' : 'enchant'
                        )
                      }
                      disabled={inspectedLv === 0}
                      className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        inspectedLv === 0
                          ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                          : inspectedEquippedAny
                          ? 'bg-slate-700 hover:bg-slate-600 text-amber-100 cursor-pointer'
                          : 'bg-pink-600 hover:bg-pink-500 text-white cursor-pointer'
                      }`}
                    >
                      {inspectedLv === 0
                        ? 'Unsealed'
                        : inspectedEquippedAny
                        ? `Unequip (${hud.activeDeck === 0 ? 'Deck A' : 'Deck B'})`
                        : `Equip to ${hud.activeDeck === 0 ? 'Deck A' : 'Deck B'}`}
                    </button>
                  )}
                </div>

                {/* 9-Rank Evolution Meter */}
                <div className="bg-[#0e0918] border border-white/10 rounded-lg p-2.5">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className={inspectedMaxed ? 'text-amber-300 font-semibold' : 'text-pink-300 font-medium'}>
                      {inspectedLv > 0 ? tierLabel : 'Uncollected — Seal duplicates up to Lv.9'}
                    </span>
                    <span className="font-mono-num text-slate-300">
                      {inspectedLv} / {MAX_CARD_LEVEL}
                    </span>
                  </div>
                  <div className="grid grid-cols-9 gap-1">
                    {Array.from({ length: MAX_CARD_LEVEL }, (_, idx) => {
                      const rank = idx + 1;
                      const filled = inspectedLv >= rank;
                      const isMilestone = rank === 3 || rank === 6 || rank === 9;
                      return (
                        <div
                          key={rank}
                          className={`h-2 rounded-sm transition-colors ${
                            filled
                              ? rank === 9
                                ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.75)]'
                                : rank >= 6
                                ? 'bg-pink-400'
                                : rank >= 3
                                ? 'bg-sky-400'
                                : 'bg-emerald-400'
                              : isMilestone
                              ? 'bg-amber-300/20 border border-amber-300/35'
                              : 'bg-slate-800'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] font-mono-num text-slate-400 mt-1">
                    <span>Lv.1 Base</span>
                    <span className={inspectedLv >= 3 ? 'text-sky-300' : ''}>Lv.3 Tier II</span>
                    <span className={inspectedLv >= 6 ? 'text-pink-300' : ''}>Lv.6 Tier III</span>
                    <span className={inspectedLv >= 9 ? 'text-amber-300 font-semibold' : ''}>
                      Lv.9 Spirit / Lore MAX
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">
                  {inspectedLv > 0
                    ? inspectedCard.description
                    : `Defeat ${inspectedCard.sourceLabel} to seal this Card into your Grimoire.`}
                </p>

                {inspectedLv > 0 && (
                  <div className="text-xs space-y-1">
                    <p className="text-amber-200/85">{inspectedCard.effectFormula}</p>
                    <p className={inspectedMaxed ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                      {inspectedMaxed
                        ? `Awakened Spirit: ${inspectedCard.maxedTrait}`
                        : `Lv.9 Spirit Awakening: ${inspectedCard.maxedTrait}`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Section 2: All 153 Bullet Fusions & 289 Guardian x Enchant Harmonies */}
        {section === 'combos' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Active Combos Preview Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-400/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-num text-amber-300 font-bold">
                    ACTIVE BULLET FUSION · KEY [F]
                  </span>
                  <span className="text-xs font-mono-num text-sky-300">
                    {activeBulletFusion ? `${activeBulletFusion.mpCost} MP` : 'Needs B1 + B2'}
                  </span>
                </div>
                <div className="font-display text-base font-bold text-amber-100">
                  {activeBulletFusion ? `${activeBulletFusion.name} (${activeBulletFusion.kanji})` : 'No Bullet Pair Equipped'}
                </div>
                <p className="text-xs text-slate-300">
                  {activeBulletFusion
                    ? activeBulletFusion.description
                    : 'Equip any 2 different Bullet Cards in Slot 1 & Slot 2 to unlock their custom Fusion Burst on [F].'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-violet-950/25 border border-violet-400/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-num text-violet-300 font-bold">
                    ACTIVE GUARDIAN HARMONY · KEY [R / G]
                  </span>
                  <span className="text-xs font-mono-num text-sky-300">
                    {activeHarmonyCombo ? `${activeHarmonyCombo.mpCost} MP` : 'Needs Guard + Ench'}
                  </span>
                </div>
                <div className="font-display text-base font-bold text-violet-100">
                  {activeHarmonyCombo ? `${activeHarmonyCombo.name} (${activeHarmonyCombo.kanji})` : 'No Guardian + Enchant Equipped'}
                </div>
                <p className="text-xs text-slate-300">
                  {activeHarmonyCombo
                    ? activeHarmonyCombo.description
                    : 'Equip any Guardian + Enchant pair in your active deck to unleash their Guardian Harmony Resonance on [R/G].'}
                </p>
              </div>
            </div>

            {/* Explorer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#140e21] border border-white/10 rounded-xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setComboCategory('bullet');
                    setComboCardFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    comboCategory === 'bullet'
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#1f1633] text-slate-300 hover:text-white'
                  }`}
                >
                  Bullet × Bullet Fusions ({ALL_BULLET_FUSIONS.length})
                </button>
                <button
                  onClick={() => {
                    setComboCategory('harmony');
                    setComboCardFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    comboCategory === 'harmony'
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#1f1633] text-slate-300 hover:text-white'
                  }`}
                >
                  Guardian × Enchant Harmonies ({ALL_HARMONY_COMBOS.length})
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={comboCardFilter}
                  onChange={(e) => setComboCardFilter(e.target.value as CardId | 'all')}
                  className="px-2.5 py-1.5 rounded-md bg-[#1f1633] border border-white/15 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="all">Filter by Any Card</option>
                  {CARD_LIST.filter((c) =>
                    comboCategory === 'bullet' ? c.type === 'bullet' : c.type !== 'bullet'
                  ).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({(hud.collectedCards[c.id] || 0) > 0 ? `Lv.${hud.collectedCards[c.id]}` : 'Locked'})
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => setComboOwnedOnly((v) => !v)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    comboOwnedOnly
                      ? 'bg-emerald-900/40 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#1f1633] border-white/10 text-slate-300'
                  }`}
                >
                  {comboOwnedOnly ? 'Owned Pairs Only' : 'Showing All Pairs'}
                </button>
              </div>
            </div>

            {/* Combination Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(comboCategory === 'bullet' ? displayedBulletFusions : displayedHarmonyCombos)
                .slice(0, 60)
                .map((combo) => {
                  const [idA, idB] = combo.ingredients;
                  const hasA = (hud.collectedCards[idA] || 0) > 0;
                  const hasB = (hud.collectedCards[idB] || 0) > 0;
                  const canLoad = hasA && hasB;
                  const isActive =
                    comboCategory === 'bullet'
                      ? activeBulletFusion?.id === combo.id
                      : activeHarmonyCombo?.id === combo.id;

                  return (
                    <div
                      key={combo.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'bg-amber-950/30 border-amber-400/70'
                          : 'bg-[#140e21] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-bold text-amber-100 truncate">
                              {combo.name}
                            </span>
                            <span className="text-xs text-amber-300/80 font-bold shrink-0">
                              {combo.kanji}
                            </span>
                          </div>
                          <div className="text-[11px] text-sky-300 font-mono-num mt-0.5">
                            {combo.mpCost} MP · Style: {combo.style.replace(/_/g, ' ')}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (!canLoad) return;
                            if (comboCategory === 'bullet') {
                              onEquipCard(hud.activeDeck, idA, 'bullet1');
                              onEquipCard(hud.activeDeck, idB, 'bullet2');
                            } else {
                              onEquipCard(hud.activeDeck, idA, 'guardian');
                              onEquipCard(hud.activeDeck, idB, 'enchant');
                            }
                          }}
                          disabled={!canLoad}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                            isActive
                              ? 'bg-amber-500 text-slate-950 cursor-default'
                              : canLoad
                              ? 'bg-pink-600 hover:bg-pink-500 text-white cursor-pointer'
                              : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{isActive ? 'Equipped' : canLoad ? 'Load Pair' : 'Missing Cards'}</span>
                        </button>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{combo.description}</p>

                      <div className="flex items-center gap-2.5 pt-2 border-t border-white/10">
                        <div className="flex items-center gap-1.5">
                          <CardPixelArt
                            cardId={idA}
                            locked={!hasA}
                            level={hasA ? hud.collectedCards[idA] : undefined}
                            size="sm"
                          />
                          <span className={`text-xs ${hasA ? 'text-slate-100' : 'text-slate-500'}`}>
                            {CARDS[idA].name}
                          </span>
                        </div>
                        <span className="text-amber-300 font-bold">+</span>
                        <div className="flex items-center gap-1.5">
                          <CardPixelArt
                            cardId={idB}
                            locked={!hasB}
                            level={hasB ? hud.collectedCards[idB] : undefined}
                            size="sm"
                          />
                          <span className={`text-xs ${hasB ? 'text-slate-100' : 'text-slate-500'}`}>
                            {CARDS[idB].name}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
            {(comboCategory === 'bullet' ? displayedBulletFusions : displayedHarmonyCombos).length === 0 && (
              <div className="text-center py-10 text-sm text-slate-400">
                No matching combinations with your currently sealed Cards — uncheck &ldquo;Owned Pairs Only&rdquo; to preview all {comboCategory === 'bullet' ? ALL_BULLET_FUSIONS.length : ALL_HARMONY_COMBOS.length} combinations!
              </div>
            )}
          </div>
        )}

        {/* Section 3: Warp Mirrors */}
        {section === 'warp' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-bold text-amber-100">
                Astral Warp Mirrors
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {hud.nearWarp
                  ? 'You are standing beside an active Warp Mirror. Select any discovered destination below to fast-travel immediately.'
                  : 'Stand beside a glowing Warp Mirror in Tomoeda Castle and press [E] to fast-travel between discovered wings.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ROOM_LIST.filter((r) => r.warpMirror).map((mirrorRoom) => {
                const discovered = hud.discoveredWarps.includes(mirrorRoom.id);
                const isHere = hud.roomId === mirrorRoom.id;
                const canWarp = hud.nearWarp && discovered && !isHere;
                return (
                  <div
                    key={mirrorRoom.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                      isHere
                        ? 'bg-sky-950/35 border-sky-400/60'
                        : discovered
                        ? 'bg-[#140e21] border-white/15'
                        : 'bg-[#120d1c] border-white/5 opacity-60'
                    }`}
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-amber-100">
                        {discovered ? mirrorRoom.name : 'Undiscovered Mirror'}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 capitalize">
                        {discovered ? `${mirrorRoom.theme} Wing` : 'Explore further to attune'}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (canWarp) {
                          onWarpToRoom(mirrorRoom.id);
                          onClose();
                        }
                      }}
                      disabled={!canWarp}
                      className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isHere
                          ? 'bg-sky-900/50 text-sky-200 cursor-default'
                          : canWarp
                          ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                          : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isHere
                        ? 'Current Location'
                        : !discovered
                        ? 'Locked'
                        : hud.nearWarp
                        ? 'Warp Here'
                        : 'Visit Mirror'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 4: Tomoyo's Boutique & Supplies */}
        {section === 'shop' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#140e21] border border-amber-300/25 rounded-xl p-4">
              <div>
                <h3 className="font-display text-base font-bold text-amber-100">
                  Tomoyo&apos;s Battle Boutique
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Spend your Gold on 12 handcrafted 32-bit costumes, 7 weapon styles with unique animations, and permanent Clow Tomes.
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Outfit &amp; Weapon</div>
                  <div className="text-xs font-semibold text-pink-300">
                    {COSTUMES[hud.equippedCostume].name} · {WEAPONS[hud.equippedWeapon].name}
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-lg bg-[#23183b] border border-amber-300/40 font-mono-num text-sm font-bold text-amber-300">
                  {hud.gold} G
                </div>
              </div>
            </div>

            {/* Weapon Costumes & Attack Styles */}
            <div className="space-y-3">
              <h4 className="font-display text-sm font-semibold text-amber-200">
                Weapon Costumes &amp; Attack Animations ({WEAPON_LIST.length} Styles)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WEAPON_LIST.map((weapon) => {
                  const owned = hud.ownedWeapons.includes(weapon.id);
                  const equipped = hud.equippedWeapon === weapon.id;
                  const canAfford = hud.gold >= weapon.cost;

                  return (
                    <div
                      key={weapon.id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                        equipped
                          ? 'bg-amber-950/30 border-amber-400/75'
                          : owned
                          ? 'bg-[#140e21] border-amber-300/30'
                          : 'bg-[#140e21] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg border border-amber-200/35 bg-[#0e0918] p-1.5 grid grid-cols-3 gap-0.5 shrink-0">
                          {weapon.swatchColors.map((hex, idx) => (
                            <div
                              key={idx}
                              className="w-full h-full rounded-[2px]"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-bold text-amber-100 truncate">
                              {weapon.name}
                            </span>
                            <span className="text-[10px] font-mono-num text-sky-300 shrink-0">
                              {weapon.styleLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {weapon.subtitle}
                          </div>
                          <div className="text-xs text-emerald-300 mt-1">
                            {weapon.perkSummary}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-1.5 rounded-md bg-amber-500/25 border border-amber-300/60 text-amber-200 text-xs font-semibold whitespace-nowrap shrink-0">
                          Equipped
                        </span>
                      ) : owned ? (
                        <button
                          onClick={() => onEquipWeapon(weapon.id)}
                          className="px-3.5 py-2 rounded-md bg-[#2a1f44] hover:bg-[#3a2b5d] border border-amber-300/40 text-amber-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          onClick={() => canAfford && onBuyWeapon(weapon.id)}
                          disabled={!canAfford}
                          className={`px-3.5 py-2 rounded-md text-xs font-semibold font-mono-num transition-colors whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Buy · {weapon.cost} G
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Battle Costumes */}
            <div className="space-y-3">
              <h4 className="font-display text-sm font-semibold text-amber-200">
                Sakura&apos;s 32-Bit Battle Costumes ({COSTUME_LIST.length} Designs)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {COSTUME_LIST.map((costume) => {
                  const owned = hud.ownedCostumes.includes(costume.id);
                  const equipped = hud.equippedCostume === costume.id;
                  const canAfford = hud.gold >= costume.cost;

                  return (
                    <div
                      key={costume.id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                        equipped
                          ? 'bg-pink-950/30 border-pink-400/75'
                          : owned
                          ? 'bg-[#140e21] border-amber-300/30'
                          : 'bg-[#140e21] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg border border-amber-200/35 bg-[#0e0918] p-1.5 grid grid-cols-3 gap-0.5 shrink-0">
                          {costume.swatchColors.map((hex, idx) => (
                            <div
                              key={idx}
                              className="w-full h-full rounded-[2px]"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-amber-100 truncate">
                            {costume.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {costume.subtitle}
                          </div>
                          <div className="text-xs text-emerald-300 mt-1">
                            {costume.perkSummary}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-1.5 rounded-md bg-pink-600/30 border border-pink-400/60 text-pink-200 text-xs font-semibold whitespace-nowrap shrink-0">
                          Equipped
                        </span>
                      ) : owned ? (
                        <button
                          onClick={() => onEquipCostume(costume.id)}
                          className="px-3.5 py-2 rounded-md bg-[#2a1f44] hover:bg-[#3a2b5d] border border-amber-300/40 text-amber-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          onClick={() => canAfford && onBuyCostume(costume.id)}
                          disabled={!canAfford}
                          className={`px-3.5 py-2 rounded-md text-xs font-semibold font-mono-num transition-colors whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Buy · {costume.cost} G
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Boutique Supplies & Tomes */}
            <div className="space-y-3">
              <h4 className="font-display text-sm font-semibold text-amber-200">
                Elixirs &amp; Permanent Tomes
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {SHOP_ITEMS.map((item) => {
                  const bought = hud.shopUpgrades[item.id] || 0;
                  const isMaxed =
                    item.maxPurchases !== undefined && bought >= item.maxPurchases;
                  const canAfford = hud.gold >= item.cost && !isMaxed;

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border bg-[#140e21] border-white/10 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-amber-100 truncate">
                            {item.name}
                          </span>
                          {item.maxPurchases !== undefined && (
                            <span className="font-mono-num text-[11px] text-amber-300/80 shrink-0">
                              {bought}/{item.maxPurchases}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{item.description}</p>
                      </div>

                      <button
                        onClick={() => canAfford && onBuyShopItem(item.id)}
                        disabled={!canAfford}
                        className={`px-3.5 py-2 rounded-md text-xs font-semibold font-mono-num transition-colors whitespace-nowrap shrink-0 ${
                          isMaxed
                            ? 'bg-amber-950/40 text-amber-300 border border-amber-400/30 cursor-default'
                            : canAfford
                            ? 'bg-pink-600 hover:bg-pink-500 text-white cursor-pointer'
                            : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isMaxed ? 'Maxed' : `${item.cost} G`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
