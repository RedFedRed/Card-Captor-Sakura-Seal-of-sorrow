/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardGrimoireModal } from './components/CardGrimoireModal';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine, InputState } from './game/engine';
import { sound } from './game/sound';
import {
  CardId,
  CostumeId,
  DeckSlot,
  GameState,
  HudSnapshot,
  SaveData,
  ShopItemId,
  WeaponId,
} from './game/types';

const SAVE_KEY = 'sakura_seal_sorrow_save_v1';

function readStoredSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveData;
  } catch {
    return null;
  }
}

const initialHud: HudSnapshot = {
  hp: 120,
  maxHp: 120,
  mp: 80,
  maxMp: 80,
  level: 1,
  exp: 0,
  nextExp: 45,
  gold: 0,
  kills: 0,
  roomId: 'gate_courtyard',
  roomName: 'Tomoeda Moonlit Gate',
  theme: 'courtyard',
  activeDeck: 0,
  decks: [
    { bullet1: null, bullet2: null, guardian: null, enchant: null },
    { bullet1: null, bullet2: null, guardian: null, enchant: null },
  ],
  guardianActive: false,
  collectedCards: {},
  comboCooldown: 0,
  harmonyCooldown: 0,
  discoveredFusions: [],
  visitedRooms: ['gate_courtyard'],
  discoveredWarps: [],
  nearWarp: false,
  defeatedBosses: [],
  totalGuardians: 10,
  ownedCostumes: ['pink_battle'],
  equippedCostume: 'pink_battle',
  ownedWeapons: ['star_staff'],
  equippedWeapon: 'star_staff',
  shopUpgrades: {},
  brokenBarriers: [],
  activeBoss: null,
  recentSeal: null,
  hintBanner: null,
};

export default function App() {
  const [gameState, setGameState] = useState<GameState | 'VICTORY'>('TITLE_MENU');
  const [grimoireTab, setGrimoireTab] = useState<'cards' | 'combos' | 'warp' | 'shop'>('cards');
  const [savedGame, setSavedGame] = useState<SaveData | null>(() => readStoredSave());
  const [hud, setHud] = useState<HudSnapshot>(initialHud);
  const [muted, setMuted] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window !== 'undefined') {
      return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    }
    return false;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pendingInitRef = useRef<'new' | 'continue' | null>(null);
  const isPlayingSession = gameState !== 'TITLE_MENU';

  // Initialize engine once per active play session
  useEffect(() => {
    if (!isPlayingSession) return;
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) return;

    const engine = new GameEngine(canvas, {
      onHudUpdate: (snap) => setHud(snap),
      onGameOver: () => setGameState('GAME_OVER'),
      onVictory: () => setGameState('VICTORY'),
    });
    engineRef.current = engine;

    const action = pendingInitRef.current;
    pendingInitRef.current = null;
    if (action === 'continue') {
      const save = readStoredSave();
      if (save) engine.loadFromSave(save);
      else engine.startNewGame();
    } else {
      engine.startNewGame();
    }

    engine.startLoop();

    return () => {
      engine.stopLoop();
      engineRef.current = null;
    };
  }, [isPlayingSession]);

  const startNewGame = useCallback(() => {
    sound.uiClick();
    sound.startBgm();
    pendingInitRef.current = 'new';
    setGameState('PLAYING');
  }, []);

  const continueSavedGame = useCallback(() => {
    sound.uiClick();
    sound.startBgm();
    pendingInitRef.current = 'continue';
    setGameState('PLAYING');
  }, []);

  const openGrimoire = useCallback((tab: 'cards' | 'combos' | 'warp' | 'shop' = 'cards') => {
    setGrimoireTab(tab);
    setGameState((prev) => {
      if (prev === 'PLAYING') {
        engineRef.current?.setPaused(true);
        sound.uiClick();
        return 'PAUSED';
      }
      if (prev === 'PAUSED') {
        engineRef.current?.setPaused(false);
        sound.uiClick();
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  const toggleMute = useCallback(() => {
    const next = sound.toggleMute();
    setMuted(next);
  }, []);

  // Global keyboard bindings
  useEffect(() => {
    if (gameState === 'TITLE_MENU') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyI' || e.code === 'Escape') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          openGrimoire('cards');
        }
        return;
      }
      if (e.code === 'KeyB') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          openGrimoire('shop');
        }
        return;
      }
      if (e.code === 'KeyE') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          const eng = engineRef.current;
          openGrimoire(eng?.isNearWarpMirror() ? 'warp' : 'combos');
        }
        return;
      }
      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }
      if (gameState === 'PLAYING') {
        engineRef.current?.handleKeyDown(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.handleKeyUp(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, openGrimoire, toggleMute]);

  const handleEquipCard = (deckIdx: 0 | 1, cardId: CardId | null, slot: DeckSlot) => {
    engineRef.current?.equipCard(deckIdx, cardId, slot);
  };

  const handleSwapDeck = () => {
    engineRef.current?.swapDeck();
  };

  const handleWarpToRoom = (roomId: string) => {
    engineRef.current?.warpToRoom(roomId);
  };

  const handleBuyShopItem = (itemId: ShopItemId) => {
    sound.uiClick();
    engineRef.current?.buyShopItem(itemId);
  };

  const handleBuyCostume = (costumeId: CostumeId) => {
    sound.uiClick();
    engineRef.current?.buyCostume(costumeId);
  };

  const handleEquipCostume = (costumeId: CostumeId) => {
    sound.uiClick();
    engineRef.current?.equipCostume(costumeId);
  };

  const handleBuyWeapon = (weaponId: WeaponId) => {
    sound.uiClick();
    engineRef.current?.buyWeapon(weaponId);
  };

  const handleEquipWeapon = (weaponId: WeaponId) => {
    sound.uiClick();
    engineRef.current?.equipWeapon(weaponId);
  };

  const handleTouchInput = (action: keyof InputState, active: boolean) => {
    engineRef.current?.setTouchControl(action, active);
  };

  const handleContinueFromShrine = () => {
    const save = readStoredSave();
    setSavedGame(save);
    const eng = engineRef.current;
    if (eng) {
      if (save) eng.loadFromSave(save);
      else eng.startNewGame();
      eng.setPaused(false);
    }
    setGameState('PLAYING');
  };

  const handlePlayAgain = () => {
    const eng = engineRef.current;
    if (eng) {
      eng.startNewGame();
      eng.setPaused(false);
    }
    setGameState('PLAYING');
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        savedGame={savedGame}
        onStartNew={startNewGame}
        onContinue={continueSavedGame}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0f0c18] flex flex-col items-center justify-center p-3 sm:p-4 gap-2.5">
      <div className="w-full max-w-[1200px] flex flex-col items-center gap-2.5">
        <GameHUD
          hud={hud}
          muted={muted}
          showTouchControls={showTouchControls}
          onToggleMute={toggleMute}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onOpenGrimoire={(tab) => openGrimoire(tab || 'cards')}
          onSwapDeck={handleSwapDeck}
          onTouchInput={handleTouchInput}
        />

        {/* Crisp 16:9 Pixel-Art Viewport */}
        <div className="relative w-full aspect-video max-h-[76vh] bg-[#0c0814] border-2 border-amber-300/35 rounded-lg overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.65)] flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain pixelated"
          />
        </div>
      </div>

      {gameState === 'PAUSED' && (
        <CardGrimoireModal
          hud={hud}
          initialTab={grimoireTab}
          onClose={() => openGrimoire('cards')}
          onEquipCard={handleEquipCard}
          onSwapDeck={handleSwapDeck}
          onWarpToRoom={handleWarpToRoom}
          onBuyShopItem={handleBuyShopItem}
          onBuyCostume={handleBuyCostume}
          onEquipCostume={handleEquipCostume}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeapon}
        />
      )}

      {(gameState === 'GAME_OVER' || gameState === 'VICTORY') && (
        <GameOverModal
          mode={gameState}
          hud={hud}
          canContinueShrine={!!readStoredSave()}
          onContinueShrine={handleContinueFromShrine}
          onPlayAgain={handlePlayAgain}
        />
      )}
    </div>
  );
}
