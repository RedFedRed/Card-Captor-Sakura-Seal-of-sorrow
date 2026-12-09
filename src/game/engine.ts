import {
  CARD_LIST,
  CARDS,
  COSTUMES,
  ENEMY_META,
  getBulletCombo,
  getGuardianEnchantCombo,
  getGuardianLockReason,
  SHOP_ITEMS,
  WEAPONS,
} from './cards';
import { SpiritElementKind, sprites } from './pixelSprites';
import { sound } from './sound';
import {
  BulletComboStyle,
  CardId,
  CostumeId,
  DeckLoadout,
  EnemyType,
  HarmonyComboStyle,
  HudSnapshot,
  MAX_CARD_LEVEL,
  PlatformRect,
  RoomBarrier,
  RoomDefinition,
  RoomProp,
  SaveData,
  ShopItemId,
  WeaponId,
  ZoneTheme,
} from './types';
import { ROOMS } from './worldMap';

export const VIEW_W = 480;
export const VIEW_H = 270;

const GRAVITY = 720;
const MAX_FALL = 340;

interface ActiveEnemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  atk: number;
  facing: 1 | -1;
  patrolMinX: number;
  patrolMaxX: number;
  aiTimer: number;
  attackCooldown: number;
  windupTimer: number;
  chargeTimer: number;
  hitFlash: number;
  invulnTimer: number;
  chillTimer: number;
  sleepTimer: number;
  lockTimer: number;
  stealthTimer: number;
  shieldTimer: number;
  sniperTarget: { x: number; y: number } | null;
  pillarTarget: { x: number; y: number } | null;
  isBoss: boolean;
  phase: number;
  baseY: number;
}

interface ActiveCandle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  broken: boolean;
  dropType: 'mp' | 'hp' | 'coin' | 'random';
}

interface Projectile {
  fromPlayer: boolean;
  kind:
    | 'fiery'
    | 'burn_zone'
    | 'windy'
    | 'sword'
    | 'watery'
    | 'arrow'
    | 'shot'
    | 'freeze'
    | 'snow'
    | 'wave'
    | 'sand'
    | 'earthy'
    | 'storm'
    | 'cloud'
    | 'rain'
    | 'erase'
    | 'fight'
    | 'voice'
    | 'spirit_bolt'
    | 'meteor'
    | 'mirror_slash'
    | 'enemy_shot'
    | 'dragon_orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  piercing?: boolean;
  boomerang?: boolean;
  homing?: boolean;
  turnRate?: number;
  chill?: boolean;
  eraseShots?: boolean;
  bouncesLeft?: number;
  pull?: boolean;
  lift?: boolean;
  burnOnHit?: boolean;
  dropSparksTimer?: number;
  trail?: { x: number; y: number }[];
  hitSet?: Set<string>;
  color: string;
  tier?: 1 | 2 | 3 | 4;
}

interface ActiveSummonedSpirit {
  cardId: CardId;
  kind: 'bullet' | 'guardian';
  x: number;
  y: number;
  facing: 1 | -1;
  timer: number;
  duration: number;
  castDone: boolean;
  atk: number;
  element: SpiritElementKind;
}

interface ComboEffect {
  kind: 'bullet_fusion' | 'harmony';
  style: BulletComboStyle | HarmonyComboStyle;
  ingredients: [CardId, CardId];
  label: string;
  x: number;
  y: number;
  dir: 1 | -1;
  life: number;
  maxLife: number;
  tickTimer: number;
  atk: number;
  accentColor: string;
  secondaryColor: string;
  targets: { x: number; y: number; hit: boolean }[];
}

interface LightningBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color?: string;
}

interface Pickup {
  kind: 'hp' | 'mp' | 'coin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
}

interface CardSpiritOrb {
  cardId: CardId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  color: string;
  isBossDrop?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
}

interface AfterImage {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  tint?: string;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  attackPressed: boolean;
  bullet1Pressed: boolean;
  bullet2Pressed: boolean;
  guardianPressed: boolean;
  dashPressed: boolean;
  comboPressed: boolean;
  harmonyPressed: boolean;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private paused = false;

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onGameOver: () => void;
  private onVictory: (save: SaveData) => void;
  private hudSyncTimer = 0;

  public player = {
    x: 72,
    y: 210,
    w: 14,
    h: 22,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    grounded: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    airJumpsLeft: 0,
    dropThroughTimer: 0,
    attackTimer: 0,
    attackCooldown: 0,
    attackHitSet: new Set<string>(),
    dashTimer: 0,
    dashCooldown: 0,
    invulnTimer: 0,
    bullet1Cooldown: 0,
    bullet2Cooldown: 0,
    swordFormTimer: 0,
    sealCircleTimer: 0,
    animTime: 0,
  };

  public stats = {
    level: 1,
    exp: 0,
    hp: 120,
    maxHp: 120,
    mp: 80,
    maxMp: 80,
    gold: 0,
    kills: 0,
  };

  public collectedCards: Partial<Record<CardId, number>> = {};
  public discoveredFusions = new Set<string>();
  public comboCooldown = 0;
  public harmonyCooldown = 0;
  private comboTimeSlowTimer = 0;

  public decks: [DeckLoadout, DeckLoadout] = [
    { bullet1: null, bullet2: null, guardian: null, enchant: null },
    { bullet1: null, bullet2: null, guardian: null, enchant: null },
  ];
  public activeDeck: 0 | 1 = 0;
  public guardianActive = false;
  public guardianTickTimer = 0;
  private woodHealTimer = 0;
  public shieldAngle = 0;
  private returnUsedInRoom = false;

  public roomId = 'gate_courtyard';
  public visitedRooms = new Set<string>(['gate_courtyard']);
  public discoveredWarps = new Set<string>();
  public defeatedBosses = new Set<EnemyType>();
  public ownedCostumes = new Set<CostumeId>(['pink_battle']);
  public equippedCostume: CostumeId = 'pink_battle';
  public ownedWeapons = new Set<WeaponId>(['star_staff']);
  public equippedWeapon: WeaponId = 'star_staff';
  public shopUpgrades: Partial<Record<ShopItemId, number>> = {};
  public brokenBarriers = new Set<string>();
  public lastSavePos = { roomId: 'gate_courtyard', x: 72, y: 210 };
  private lastSafePos = { x: 72, y: 210 };

  private enemies: ActiveEnemy[] = [];
  private candles: ActiveCandle[] = [];
  private projectiles: Projectile[] = [];
  private comboEffects: ComboEffect[] = [];
  private summonedSpirits: ActiveSummonedSpirit[] = [];
  private lightnings: LightningBolt[] = [];
  private pickups: Pickup[] = [];
  private cardSpirits: CardSpiritOrb[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private afterImages: AfterImage[] = [];
  private shockwaves: Shockwave[] = [];
  private ambientPetals: { x: number; y: number; vx: number; vy: number; phase: number; size: number }[] = [];
  private tilePatterns: Partial<Record<ZoneTheme, [CanvasPattern, CanvasPattern]>> = {};

  private camera = { x: 0, y: 0, shake: 0 };
  private screenFlash = { color: '#fde047', alpha: 0 };
  private hitstopTimer = 0;
  private shrineHealCooldown = 0;
  private recentSeal: HudSnapshot['recentSeal'] = null;
  private recentSealTimer = 0;
  private victoryTriggered = false;

  private keys = new Set<string>();
  private touchInput: Partial<InputState> = {};
  private edgeActions = {
    jump: false,
    attack: false,
    bullet1: false,
    bullet2: false,
    guardian: false,
    dash: false,
    combo: false,
    harmony: false,
  };

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onHudUpdate: (hud: HudSnapshot) => void;
      onGameOver: () => void;
      onVictory: (save: SaveData) => void;
    }
  ) {
    this.canvas = canvas;
    // 32-bit HD 2x internal resolution (960x540) mapped cleanly over 480x270 logical world
    this.canvas.width = VIEW_W * 2;
    this.canvas.height = VIEW_H * 2;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;

    this.onHudUpdate = callbacks.onHudUpdate;
    this.onGameOver = callbacks.onGameOver;
    this.onVictory = callbacks.onVictory;

    sprites.init();
    const patternMatrix = typeof DOMMatrix !== 'undefined' ? new DOMMatrix().scale(0.5, 0.5) : null;
    (Object.keys(sprites.zoneTiles) as ZoneTheme[]).forEach((theme) => {
      const pair = sprites.zoneTiles[theme];
      if (!pair) return;
      const p0 = this.ctx.createPattern(pair[0], 'repeat');
      const p1 = this.ctx.createPattern(pair[1], 'repeat');
      if (p0 && p1) {
        if (patternMatrix) {
          p0.setTransform(patternMatrix);
          p1.setTransform(patternMatrix);
        }
        this.tilePatterns[theme] = [p0, p1];
      }
    });
    this.initAmbientPetals();
  }

  private initAmbientPetals() {
    this.ambientPetals = Array.from({ length: 42 }, () => ({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      vx: -12 - Math.random() * 16,
      vy: 10 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() < 0.35 ? 3 : 2,
    }));
  }

  public startNewGame() {
    this.stats = {
      level: 1,
      exp: 0,
      hp: 120,
      maxHp: 120,
      mp: 80,
      maxMp: 80,
      gold: 0,
      kills: 0,
    };
    this.collectedCards = {};
    this.discoveredFusions = new Set();
    this.comboCooldown = 0;
    this.harmonyCooldown = 0;
    this.comboTimeSlowTimer = 0;
    this.decks = [
      { bullet1: null, bullet2: null, guardian: null, enchant: null },
      { bullet1: null, bullet2: null, guardian: null, enchant: null },
    ];
    this.activeDeck = 0;
    this.guardianActive = false;
    this.visitedRooms = new Set(['gate_courtyard']);
    this.discoveredWarps = new Set();
    this.defeatedBosses = new Set();
    this.ownedCostumes = new Set(['pink_battle']);
    this.equippedCostume = 'pink_battle';
    this.ownedWeapons = new Set(['star_staff']);
    this.equippedWeapon = 'star_staff';
    this.shopUpgrades = {};
    this.brokenBarriers = new Set();
    this.summonedSpirits = [];
    this.lastSavePos = { roomId: 'gate_courtyard', x: 72, y: 210 };
    this.lastSafePos = { x: 72, y: 210 };
    this.recentSeal = null;
    this.victoryTriggered = false;
    this.loadRoom('gate_courtyard', 72, 210);
    this.saveToStorage();
    this.emitHud();
  }

  public loadFromSave(save: SaveData) {
    this.stats = {
      level: save.level,
      exp: save.exp,
      hp: save.maxHp,
      maxHp: save.maxHp,
      mp: save.maxMp,
      maxMp: save.maxMp,
      gold: save.gold,
      kills: save.kills,
    };
    this.collectedCards = { ...(save.collectedCards || {}) };
    this.discoveredFusions = new Set(save.unlockedCombos || []);
    this.comboCooldown = 0;
    this.harmonyCooldown = 0;
    this.comboTimeSlowTimer = 0;
    const migrateDeck = (d?: Partial<DeckLoadout> & { bullet?: CardId | null }): DeckLoadout => ({
      bullet1: d?.bullet1 ?? d?.bullet ?? null,
      bullet2: d?.bullet2 ?? null,
      guardian: d?.guardian ?? null,
      enchant: d?.enchant ?? null,
    });
    this.decks = [migrateDeck(save.decks?.[0]), migrateDeck(save.decks?.[1])];
    this.activeDeck = save.activeDeck ?? 0;
    this.guardianActive = false;
    this.visitedRooms = new Set(save.visitedRooms || ['gate_courtyard']);
    this.discoveredWarps = new Set(save.discoveredWarps || []);
    this.defeatedBosses = new Set(save.defeatedBosses || []);
    this.ownedCostumes = new Set<CostumeId>(
      save.ownedCostumes && save.ownedCostumes.length > 0 ? save.ownedCostumes : ['pink_battle']
    );
    this.ownedCostumes.add('pink_battle');
    this.equippedCostume =
      save.equippedCostume && this.ownedCostumes.has(save.equippedCostume)
        ? save.equippedCostume
        : 'pink_battle';
    this.ownedWeapons = new Set<WeaponId>(
      save.ownedWeapons && save.ownedWeapons.length > 0 ? save.ownedWeapons : ['star_staff']
    );
    this.ownedWeapons.add('star_staff');
    this.equippedWeapon =
      save.equippedWeapon && this.ownedWeapons.has(save.equippedWeapon)
        ? save.equippedWeapon
        : 'star_staff';
    this.shopUpgrades = { ...(save.shopUpgrades || {}) };
    this.brokenBarriers = new Set(save.brokenBarriers || []);
    this.summonedSpirits = [];
    this.lastSavePos = { roomId: save.roomId, x: save.spawnX, y: save.spawnY };
    this.lastSafePos = { x: save.spawnX, y: save.spawnY };
    this.victoryTriggered = false;
    this.loadRoom(save.roomId, save.spawnX, save.spawnY);
    this.stats.hp = this.getEffectiveMaxHp();
    this.stats.mp = this.getEffectiveMaxMp();
    this.emitHud();
  }

  public exportSaveData(): SaveData {
    return {
      level: this.stats.level,
      exp: this.stats.exp,
      hp: this.stats.hp,
      maxHp: this.stats.maxHp,
      mp: this.stats.mp,
      maxMp: this.stats.maxMp,
      gold: this.stats.gold,
      kills: this.stats.kills,
      roomId: this.lastSavePos.roomId,
      spawnX: this.lastSavePos.x,
      spawnY: this.lastSavePos.y,
      collectedCards: { ...this.collectedCards },
      unlockedCombos: Array.from(this.discoveredFusions),
      equippedCombo: null,
      decks: [{ ...this.decks[0] }, { ...this.decks[1] }],
      activeDeck: this.activeDeck,
      visitedRooms: Array.from(this.visitedRooms),
      discoveredWarps: Array.from(this.discoveredWarps),
      defeatedBosses: Array.from(this.defeatedBosses),
      ownedCostumes: Array.from(this.ownedCostumes),
      equippedCostume: this.equippedCostume,
      ownedWeapons: Array.from(this.ownedWeapons),
      equippedWeapon: this.equippedWeapon,
      shopUpgrades: { ...this.shopUpgrades },
      brokenBarriers: Array.from(this.brokenBarriers),
      timestamp: Date.now(),
    };
  }

  public saveToStorage() {
    try {
      localStorage.setItem('sakura_seal_sorrow_save_v1', JSON.stringify(this.exportSaveData()));
    } catch {
      // Ignore storage errors
    }
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (!this.paused) {
        this.accumulator += dt;
        const step = 1 / 60;
        while (this.accumulator >= step) {
          this.update(step);
          this.accumulator -= step;
        }
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(p: boolean) {
    this.paused = p;
    this.keys.clear();
    this.touchInput = {};
  }

  public swapDeck() {
    this.activeDeck = this.activeDeck === 0 ? 1 : 0;
    const deck = this.getCurrentDeck();
    if (!deck.guardian) {
      this.guardianActive = false;
    }
    this.stats.hp = Math.min(this.stats.hp, this.getEffectiveMaxHp());
    this.stats.mp = Math.min(this.stats.mp, this.getEffectiveMaxMp());
    sound.uiClick();

    // The Change Enchant effect: swapping decks emits an astral shockwave & restores MP
    if (deck.enchant === 'change') {
      const lv = this.getCardLevel('change');
      const cx = this.player.x + this.player.w / 2;
      const cy = this.player.y + this.player.h / 2;
      const healMp = 10 + lv * 2;
      this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp + healMp);
      this.shockwaves.push({
        x: cx,
        y: cy,
        r: 4,
        maxR: 68,
        color: '#d8b4fe',
        life: 0.35,
        maxLife: 0.35,
        lineWidth: 2.5,
      });
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < 74) {
          this.damageEnemy(e, Math.round(this.getAttackPower() * (1.1 + lv * 0.15)), 95);
        }
      }
    }

    this.floatingTexts.push({
      text: `Deck ${this.activeDeck === 0 ? 'A' : 'B'}`,
      x: this.player.x + 7,
      y: this.player.y - 8,
      vy: -24,
      color: '#fde047',
      life: 0.75,
    });
    this.emitHud();
  }

  public equipCard(
    deckIdx: 0 | 1,
    cardId: CardId | null,
    slot: 'bullet1' | 'bullet2' | 'guardian' | 'enchant'
  ) {
    if (cardId && slot === 'bullet1' && this.decks[deckIdx].bullet2 === cardId) {
      this.decks[deckIdx].bullet2 = this.decks[deckIdx].bullet1;
    } else if (cardId && slot === 'bullet2' && this.decks[deckIdx].bullet1 === cardId) {
      this.decks[deckIdx].bullet1 = this.decks[deckIdx].bullet2;
    }
    this.decks[deckIdx][slot] = cardId;
    if (slot === 'guardian' && deckIdx === this.activeDeck && !cardId) {
      this.guardianActive = false;
    }
    this.stats.hp = Math.min(this.stats.hp, this.getEffectiveMaxHp());
    this.stats.mp = Math.min(this.stats.mp, this.getEffectiveMaxMp());
    sound.uiClick();
    this.saveToStorage();
    this.emitHud();
  }

  public buyShopItem(itemId: ShopItemId): boolean {
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    if (!item || this.stats.gold < item.cost) return false;
    const owned = this.shopUpgrades[itemId] || 0;
    if (item.maxPurchases && owned >= item.maxPurchases) return false;

    let upgradedName = '';
    if (itemId === 'awakening_seal') {
      const deck = this.getCurrentDeck();
      const deckCandidates = [deck.guardian, deck.bullet1, deck.bullet2, deck.enchant].filter(
        (id): id is CardId => !!id && (this.collectedCards[id] || 0) < MAX_CARD_LEVEL
      );
      const ownedCandidates = (Object.keys(this.collectedCards) as CardId[]).filter(
        (id) => (this.collectedCards[id] || 0) > 0 && (this.collectedCards[id] || 0) < MAX_CARD_LEVEL
      );
      const pool = deckCandidates.length > 0 ? deckCandidates : ownedCandidates;
      if (pool.length === 0) return false;
      pool.sort((a, b) => (this.collectedCards[a] || 1) - (this.collectedCards[b] || 1));
      const targetId = pool[0];
      const nextLv = Math.min(MAX_CARD_LEVEL, (this.collectedCards[targetId] || 1) + 1);
      this.collectedCards[targetId] = nextLv;
      upgradedName = `${CARDS[targetId].name} LV.${nextLv}`;
    }

    this.stats.gold -= item.cost;
    this.shopUpgrades[itemId] = owned + 1;

    if (itemId === 'hp_tonic') {
      this.stats.hp = this.getEffectiveMaxHp();
    } else if (itemId === 'mp_tonic') {
      this.stats.mp = this.getEffectiveMaxMp();
    } else if (itemId === 'hp_tome') {
      this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + 25);
    } else if (itemId === 'mp_tome') {
      this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp + 15);
    }

    sound.pickupOrb();
    this.spawnBurst(this.player.x + 7, this.player.y + 10, '#fde047', 12, 85);
    this.floatingTexts.push({
      text: upgradedName ? `${upgradedName.toUpperCase()}!` : `${item.name.toUpperCase()}!`,
      x: this.player.x + 7,
      y: this.player.y - 14,
      vy: -16,
      color: '#fde047',
      life: 1.25,
    });
    this.saveToStorage();
    this.emitHud();
    return true;
  }

  public buyCostume(costumeId: CostumeId): boolean {
    const c = COSTUMES[costumeId];
    if (!c) return false;
    if (this.ownedCostumes.has(costumeId)) {
      this.equipCostume(costumeId);
      return true;
    }
    if (this.stats.gold < c.cost) return false;

    this.stats.gold -= c.cost;
    this.ownedCostumes.add(costumeId);
    this.equippedCostume = costumeId;
    this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + (c.maxHpBonus ?? 0));
    this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp + (c.maxMpBonus ?? 0));

    sound.sealCard();
    this.spawnBurst(this.player.x + 7, this.player.y + 10, c.swatchColors[1], 18, 95);
    this.floatingTexts.push({
      text: `EQUIPPED: ${c.name.toUpperCase()}`,
      x: this.player.x + 7,
      y: this.player.y - 16,
      vy: -16,
      color: '#f472b6',
      life: 1.35,
    });
    this.saveToStorage();
    this.emitHud();
    return true;
  }

  public equipCostume(costumeId: CostumeId) {
    if (!this.ownedCostumes.has(costumeId)) return;
    this.equippedCostume = costumeId;
    this.stats.hp = Math.min(this.stats.hp, this.getEffectiveMaxHp());
    this.stats.mp = Math.min(this.stats.mp, this.getEffectiveMaxMp());
    sound.uiClick();
    this.saveToStorage();
    this.emitHud();
  }

  public buyWeapon(weaponId: WeaponId): boolean {
    const w = WEAPONS[weaponId];
    if (!w) return false;
    if (this.ownedWeapons.has(weaponId)) {
      this.equipWeapon(weaponId);
      return true;
    }
    if (this.stats.gold < w.cost) return false;

    this.stats.gold -= w.cost;
    this.ownedWeapons.add(weaponId);
    this.equippedWeapon = weaponId;

    sound.sealCard();
    this.spawnBurst(this.player.x + 7, this.player.y + 10, w.swatchColors[1], 18, 95);
    this.floatingTexts.push({
      text: `ARMED: ${w.name.toUpperCase()}`,
      x: this.player.x + 7,
      y: this.player.y - 16,
      vy: -16,
      color: '#fde047',
      life: 1.35,
    });
    this.saveToStorage();
    this.emitHud();
    return true;
  }

  public equipWeapon(weaponId: WeaponId) {
    if (!this.ownedWeapons.has(weaponId)) return;
    this.equippedWeapon = weaponId;
    sound.uiClick();
    this.saveToStorage();
    this.emitHud();
  }

  public isNearWarpMirror(): boolean {
    const room = ROOMS[this.roomId];
    if (!room?.warpMirror) return false;
    const dx = this.player.x + this.player.w / 2 - room.warpMirror.x;
    const dy = this.player.y + this.player.h - room.warpMirror.y;
    return Math.hypot(dx, dy) < 40;
  }

  public warpToRoom(targetRoomId: string) {
    const target = ROOMS[targetRoomId];
    if (!target || !target.warpMirror || !this.discoveredWarps.has(targetRoomId)) return;
    sound.sealCard();
    this.loadRoom(targetRoomId, target.warpMirror.x - 7, target.warpMirror.y - 26);
    this.screenFlash = { color: '#7dd3fc', alpha: 0.45 };
    this.spawnBurst(target.warpMirror.x, target.warpMirror.y - 14, '#7dd3fc', 24, 105);
    this.floatingTexts.push({
      text: 'WARPED!',
      x: target.warpMirror.x,
      y: target.warpMirror.y - 36,
      vy: -18,
      color: '#bae6fd',
      life: 1.1,
    });
    this.saveToStorage();
    this.emitHud();
  }

  public handleKeyDown(code: string) {
    if (this.paused) return;
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && activeEl.tagName === 'BUTTON') {
      activeEl.blur();
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);
    if (!wasDown) {
      if (
        code === 'Space' ||
        code === 'KeyK' ||
        code === 'KeyX' ||
        code === 'KeyW' ||
        code === 'ArrowUp'
      ) {
        this.edgeActions.jump = true;
      }
      if (code === 'KeyJ' || code === 'KeyZ' || code === 'Enter') {
        this.edgeActions.attack = true;
      }
      if (code === 'KeyU' || code === 'KeyC') {
        this.edgeActions.bullet1 = true;
      }
      if (code === 'KeyH' || code === 'KeyN') {
        this.edgeActions.bullet2 = true;
      }
      if (code === 'KeyO' || code === 'KeyV') {
        this.edgeActions.guardian = true;
      }
      if (code === 'KeyF') {
        this.edgeActions.combo = true;
      }
      if (code === 'KeyR' || code === 'KeyG') {
        this.edgeActions.harmony = true;
      }
      if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.edgeActions.dash = true;
      }
      if (code === 'KeyQ' || code === 'Tab') {
        this.swapDeck();
      }
    }
  }

  public handleKeyUp(code: string) {
    this.keys.delete(code);
  }

  public setTouchControl(action: keyof InputState, active: boolean) {
    this.touchInput[action] = active;
    if (active) {
      if (action === 'jumpPressed') this.edgeActions.jump = true;
      if (action === 'attackPressed') this.edgeActions.attack = true;
      if (action === 'bullet1Pressed') this.edgeActions.bullet1 = true;
      if (action === 'bullet2Pressed') this.edgeActions.bullet2 = true;
      if (action === 'guardianPressed') this.edgeActions.guardian = true;
      if (action === 'dashPressed') this.edgeActions.dash = true;
      if (action === 'comboPressed') this.edgeActions.combo = true;
      if (action === 'harmonyPressed') this.edgeActions.harmony = true;
    }
  }

  private getCurrentDeck(): DeckLoadout {
    return this.decks[this.activeDeck];
  }

  private getCardLevel(id: CardId | null): number {
    if (!id) return 0;
    return this.collectedCards[id] || 0;
  }

  private getEffectiveMaxHp(): number {
    const deck = this.getCurrentDeck();
    const costume = COSTUMES[this.equippedCostume];
    const tomeBonus = (this.shopUpgrades.hp_tome || 0) * 25;
    let bonus = (costume?.maxHpBonus || 0) + tomeBonus;
    if (deck.enchant === 'light') {
      const lv = this.getCardLevel('light');
      bonus += 25 + Math.max(0, lv - 1) * 7;
    }
    return this.stats.maxHp + bonus;
  }

  private getEffectiveMaxMp(): number {
    const deck = this.getCurrentDeck();
    const costume = COSTUMES[this.equippedCostume];
    const tomeBonus = (this.shopUpgrades.mp_tome || 0) * 15;
    let bonus = (costume?.maxMpBonus || 0) + tomeBonus;
    if (deck.enchant === 'glow') {
      const lv = this.getCardLevel('glow');
      bonus += 20 + Math.max(0, lv - 1) * 5;
    }
    if (deck.enchant === 'dream') {
      bonus += Math.round(this.stats.maxMp * 0.15);
    }
    return this.stats.maxMp + bonus;
  }

  private getNextLevelExp(lv: number): number {
    return Math.floor(45 * Math.pow(lv, 1.45));
  }

  private getAttackPower(): number {
    const costume = COSTUMES[this.equippedCostume];
    const weapon = WEAPONS[this.equippedWeapon] || WEAPONS.star_staff;
    const broochBonus = (this.shopUpgrades.star_brooch || 0) * 4;
    let base =
      14 +
      (this.stats.level - 1) * 3 +
      (costume?.atkBonus || 0) +
      (weapon?.atkBonus || 0) +
      broochBonus;
    const deck = this.getCurrentDeck();
    if (deck.enchant === 'libra') {
      base += Math.floor(this.getEffectiveMaxHp() / 10);
    }
    let mult = 1.0;
    if (deck.enchant === 'power') {
      const lv = this.getCardLevel('power');
      mult += 0.28 + Math.max(0, lv - 1) * 0.05;
    }
    if (deck.enchant === 'dream') {
      mult += 0.15 + Math.max(0, this.getCardLevel('dream') - 1) * 0.025;
    }
    if (this.guardianActive && deck.guardian === 'song') {
      mult += 0.25;
    }
    return Math.round(base * mult);
  }

  public loadRoom(roomId: string, spawnX: number, spawnY: number) {
    const room = ROOMS[roomId];
    if (!room) return;
    this.roomId = roomId;
    this.visitedRooms.add(roomId);
    if (room.warpMirror) {
      this.discoveredWarps.add(roomId);
    }
    this.returnUsedInRoom = false;
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dropThroughTimer = 0;
    this.lastSafePos = { x: spawnX, y: spawnY };
    this.projectiles = [];
    this.comboEffects = [];
    this.summonedSpirits = [];
    this.lightnings = [];
    this.pickups = [];
    this.cardSpirits = [];
    this.particles = [];
    this.afterImages = [];
    this.shockwaves = [];

    const guardianCount = this.defeatedBosses.size;
    const mobHpScale = 1 + guardianCount * 0.06;
    const mobAtkScale = 1 + guardianCount * 0.05;

    this.enemies = room.enemies
      .filter((e) => !this.defeatedBosses.has(e.type))
      .map((sp) => {
        const meta = ENEMY_META[sp.type];
        const hp = meta.isBoss ? meta.maxHp : Math.round(meta.maxHp * mobHpScale);
        const atk = meta.isBoss ? meta.atk : Math.round(meta.atk * mobAtkScale);
        return {
          id: sp.id,
          type: sp.type,
          x: sp.x,
          y: sp.y,
          w: meta.width,
          h: meta.height,
          vx: 0,
          vy: 0,
          hp,
          maxHp: hp,
          atk,
          facing: -1,
          patrolMinX: sp.patrolMinX ?? 24,
          patrolMaxX: sp.patrolMaxX ?? room.width - 48,
          aiTimer: Math.random() * 2,
          attackCooldown: Math.max(0.55, (1 + Math.random()) / (1 + guardianCount * 0.05)),
          windupTimer: 0,
          chargeTimer: 0,
          hitFlash: 0,
          invulnTimer: 0,
          chillTimer: 0,
          sleepTimer: 0,
          lockTimer: 0,
          stealthTimer: 0,
          shieldTimer: 0,
          sniperTarget: null,
          pillarTarget: null,
          isBoss: !!meta.isBoss,
          phase: 0,
          baseY: sp.y,
        };
      });

    this.candles = room.candles.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      w: 8,
      h: 16,
      broken: false,
      dropType: c.dropType,
    }));

    this.updateCamera(room, true);
    this.emitHud();
  }

  private readInput(): InputState {
    const left =
      this.keys.has('ArrowLeft') || this.keys.has('KeyA') || !!this.touchInput.left;
    const right =
      this.keys.has('ArrowRight') || this.keys.has('KeyD') || !!this.touchInput.right;
    const up =
      this.keys.has('ArrowUp') || this.keys.has('KeyW') || !!this.touchInput.up;
    const down =
      this.keys.has('ArrowDown') || this.keys.has('KeyS') || !!this.touchInput.down;
    const jumpHeld =
      this.keys.has('Space') ||
      this.keys.has('KeyK') ||
      this.keys.has('KeyX') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp') ||
      !!this.touchInput.jumpHeld;

    const input: InputState = {
      left,
      right,
      up,
      down,
      jumpPressed: this.edgeActions.jump,
      jumpHeld,
      attackPressed: this.edgeActions.attack,
      bullet1Pressed: this.edgeActions.bullet1,
      bullet2Pressed: this.edgeActions.bullet2,
      guardianPressed: this.edgeActions.guardian,
      dashPressed: this.edgeActions.dash,
      comboPressed: this.edgeActions.combo,
      harmonyPressed: this.edgeActions.harmony,
    };

    this.edgeActions.jump = false;
    this.edgeActions.attack = false;
    this.edgeActions.bullet1 = false;
    this.edgeActions.bullet2 = false;
    this.edgeActions.guardian = false;
    this.edgeActions.dash = false;
    this.edgeActions.combo = false;
    this.edgeActions.harmony = false;

    return input;
  }

  private update(dt: number) {
    const room = ROOMS[this.roomId];
    if (!room) return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.camera.shake = Math.max(0, this.camera.shake - dt * 16);
      return;
    }

    const input = this.readInput();
    this.player.animTime += dt;
    this.shrineHealCooldown = Math.max(0, this.shrineHealCooldown - dt);
    this.comboCooldown = Math.max(0, this.comboCooldown - dt);
    this.harmonyCooldown = Math.max(0, this.harmonyCooldown - dt);
    this.comboTimeSlowTimer = Math.max(0, this.comboTimeSlowTimer - dt);

    const deck = this.getCurrentDeck();
    const costume = COSTUMES[this.equippedCostume];
    const effMaxMp = this.getEffectiveMaxMp();
    const glowBonus = deck.enchant === 'glow' ? 1.55 + (this.getCardLevel('glow') - 1) * 0.1 : 1.0;
    const mpRegen = this.guardianActive ? 0 : 4.8 * glowBonus + (costume?.mpRegenBonus || 0);
    if (mpRegen > 0 && this.stats.mp < effMaxMp) {
      this.stats.mp = Math.min(effMaxMp, this.stats.mp + mpRegen * dt);
    }

    if (this.recentSealTimer > 0) {
      this.recentSealTimer -= dt;
      if (this.recentSealTimer <= 0) {
        this.recentSeal = null;
      }
    }

    const timeScale =
      this.comboTimeSlowTimer > 0 || (this.guardianActive && deck.guardian === 'time') ? 0.45 : 1.0;

    this.updatePlayer(dt, input, room);
    this.updateGuardianCard(dt);
    this.updateSummonedSpirits(dt);
    this.updateComboEffects(dt);
    this.updateEnemies(dt * timeScale, room);
    this.updateProjectiles(dt, timeScale, room);
    this.updatePickupsAndSpirits(dt, room);
    this.updateParticles(dt);
    this.updateCamera(room, false);
    this.checkRoomExits(room);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private getActiveBarriers(room: RoomDefinition): RoomBarrier[] {
    if (!room.barriers) return [];
    return room.barriers.filter((b) => !this.brokenBarriers.has(b.id));
  }

  private tryBreakBarrier(barrier: RoomBarrier, projectileCard?: CardId): boolean {
    if (this.brokenBarriers.has(barrier.id)) return true;
    const deck = this.getCurrentDeck();
    const matchByProj = projectileCard ? barrier.requiredCards.includes(projectileCard) : false;
    const matchByDeck =
      (deck.bullet1 && barrier.requiredCards.includes(deck.bullet1)) ||
      (deck.bullet2 && barrier.requiredCards.includes(deck.bullet2)) ||
      (deck.guardian && barrier.requiredCards.includes(deck.guardian)) ||
      (deck.enchant && barrier.requiredCards.includes(deck.enchant));

    if (matchByProj || matchByDeck) {
      this.brokenBarriers.add(barrier.id);
      sound.sealCard();
      this.screenFlash = { color: '#fde047', alpha: 0.35 };
      this.camera.shake = Math.max(this.camera.shake, 4.5);
      const bx = barrier.x + barrier.w / 2;
      const by = barrier.y + barrier.h / 2;
      this.spawnBurst(bx, by, '#fde047', 24, 120);
      this.shockwaves.push({
        x: bx,
        y: by,
        r: 4,
        maxR: Math.max(barrier.w, barrier.h) * 0.75,
        color: '#fde047',
        life: 0.38,
        maxLife: 0.38,
        lineWidth: 2.5,
      });
      this.floatingTexts.push({
        text: 'SEAL UNLOCKED!',
        x: bx,
        y: barrier.y - 8,
        vy: -18,
        color: '#fde047',
        life: 1.35,
      });
      this.saveToStorage();
      this.emitHud();
      return true;
    }

    if (this.shrineHealCooldown <= 0) {
      this.shrineHealCooldown = 1.2;
      const ownedMatch = barrier.requiredCards.find((cid) => (this.collectedCards[cid] || 0) > 0);
      this.floatingTexts.push({
        text: ownedMatch
          ? `EQUIP OR CAST [${CARDS[ownedMatch].name.toUpperCase()}]!`
          : barrier.hintLabel,
        x: barrier.x + barrier.w / 2,
        y: Math.max(24, barrier.y - 6),
        vy: -14,
        color: '#fb7185',
        life: 1.35,
      });
    }
    return false;
  }

  private updatePlayer(dt: number, input: InputState, room: RoomDefinition) {
    const p = this.player;
    const deck = this.getCurrentDeck();
    const costume = COSTUMES[this.equippedCostume];
    const effMaxHp = this.getEffectiveMaxHp();
    const effMaxMp = this.getEffectiveMaxMp();

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.bullet1Cooldown = Math.max(0, p.bullet1Cooldown - dt);
    p.bullet2Cooldown = Math.max(0, p.bullet2Cooldown - dt);
    p.swordFormTimer = Math.max(0, p.swordFormTimer - dt);
    p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    p.sealCircleTimer = Math.max(0, p.sealCircleTimer - dt);

    const hasDashCard = deck.enchant === 'dash';
    const dashLv = this.getCardLevel('dash');
    const littleBonus = deck.enchant === 'little' ? 1.18 : 1.0;
    const costumeSpeed = 1 + (costume?.speedBonus || 0);
    const moveSpeed = (hasDashCard ? 154 + Math.max(0, dashLv - 1) * 4 : 124) * littleBonus * costumeSpeed;

    if (input.dashPressed && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashTimer = hasDashCard ? 0.22 : 0.16;
      p.dashCooldown = hasDashCard ? 0.3 : 0.45;
      p.invulnTimer = Math.max(p.invulnTimer, 0.15);
      p.vx = -p.facing * (hasDashCard ? 280 : 230);
      p.vy = Math.min(p.vy, 0);
      sound.dash();
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      if (Math.random() < 0.85) {
        this.afterImages.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          life: 0.22,
          tint: hasDashCard ? '#fde047' : '#f472b6',
        });
      }
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0) {
        p.facing = dir as 1 | -1;
        p.vx = dir * moveSpeed;
      } else {
        p.vx *= 0.72;
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }
    }

    // Coyote & Jump Buffer
    if (p.grounded) {
      p.coyoteTimer = 0.12;
      const jumpCardLv = deck.enchant === 'jump' ? this.getCardLevel('jump') : 0;
      p.airJumpsLeft = jumpCardLv >= 4 ? 2 : jumpCardLv >= 1 ? 1 : 0;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      if (input.down && p.grounded) {
        const onSolidFloor = room.platforms.some(
          (plat) =>
            !plat.oneWay &&
            p.x + p.w > plat.x &&
            p.x < plat.x + plat.w &&
            p.y + p.h >= plat.y - 4 &&
            p.y + p.h <= plat.y + 8
        );
        const onOneWay = room.platforms.some(
          (plat) =>
            plat.oneWay &&
            p.x + p.w > plat.x &&
            p.x < plat.x + plat.w &&
            p.y + p.h >= plat.y - 4 &&
            p.y + p.h <= plat.y + 8
        );
        if (onOneWay && !onSolidFloor) {
          p.dropThroughTimer = 0.2;
          p.grounded = false;
          p.y += 2;
        } else {
          p.jumpBuffer = 0.13;
        }
      } else {
        p.jumpBuffer = 0.13;
      }
    } else {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    const jumpMult = deck.enchant === 'jump' ? 1.12 : 1.0;
    if (p.jumpBuffer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = -318 * jumpMult;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        sound.jump();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#fbcfe8', 7, 65);
        this.shockwaves.push({
          x: p.x + p.w / 2,
          y: p.y + p.h,
          r: 2,
          maxR: 16,
          color: '#fbcfe8',
          life: 0.2,
          maxLife: 0.2,
          lineWidth: 1.5,
        });
      } else if (p.airJumpsLeft > 0) {
        p.airJumpsLeft--;
        p.vy = -288 * jumpMult;
        p.jumpBuffer = 0;
        sound.doubleJump();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#f472b6', 12, 85);
        this.shockwaves.push({
          x: p.x + p.w / 2,
          y: p.y + p.h,
          r: 3,
          maxR: 22,
          color: '#fde047',
          life: 0.26,
          maxLife: 0.26,
          lineWidth: 2,
        });
      }
    }

    const isFlying = this.guardianActive && deck.guardian === 'fly' && this.stats.mp > 1;
    const isFloating = this.guardianActive && deck.guardian === 'float' && this.stats.mp > 1;
    if (!input.jumpHeld && p.vy < -55 && !isFlying) {
      p.vy += GRAVITY * 1.45 * dt;
    }

    if (isFlying) {
      if (input.jumpHeld) {
        const flyLv = this.getCardLevel('fly');
        p.vy = Math.max(-185 - flyLv * 6, p.vy - 980 * dt);
        if (Math.random() < 0.35) {
          this.particles.push({
            x: p.x + p.w / 2 + (Math.random() - 0.5) * 12,
            y: p.y + p.h - 2,
            vx: (Math.random() - 0.5) * 20,
            vy: 25,
            size: 2,
            color: '#fbcfe8',
            life: 0.35,
            maxLife: 0.35,
          });
        }
      } else if (p.vy > 70) {
        p.vy = 70;
      }
    }

    const gravMult = isFloating ? 0.45 : !p.grounded && Math.abs(p.vy) < 42 ? 0.65 : 1.0;
    p.vy = Math.min(isFloating ? 115 : MAX_FALL, p.vy + GRAVITY * gravMult * dt);

    p.x += p.vx * dt;
    if (p.x < 0) p.x = 0;
    if (p.x + p.w > room.width) p.x = room.width - p.w;

    for (const plat of room.platforms) {
      if (plat.oneWay) continue;
      if (this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
        if (p.vx > 0) p.x = plat.x - p.w;
        else if (p.vx < 0) p.x = plat.x + plat.w;
        p.vx = 0;
      }
    }
    for (const bar of this.getActiveBarriers(room)) {
      if (this.rectsOverlap(p.x, p.y, p.w, p.h, bar.x, bar.y, bar.w, bar.h)) {
        if (p.vx > 0) p.x = bar.x - p.w;
        else if (p.vx < 0) p.x = bar.x + bar.w;
        p.vx = 0;
        this.tryBreakBarrier(bar);
      }
    }

    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.grounded = false;

    for (const plat of room.platforms) {
      if (plat.oneWay) {
        if (
          p.vy >= 0 &&
          p.dropThroughTimer <= 0 &&
          prevBottom <= plat.y + 8 &&
          this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
        }
      } else {
        if (this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vy >= 0 && prevBottom <= plat.y + 10) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
          } else if (p.vy < 0 && p.y >= plat.y + plat.h - 10) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          } else if (p.vy >= 0) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
          } else {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }
    }
    for (const bar of this.getActiveBarriers(room)) {
      if (this.rectsOverlap(p.x, p.y, p.w, p.h, bar.x, bar.y, bar.w, bar.h)) {
        if (p.vy >= 0) {
          p.y = bar.y - p.h;
          p.vy = 0;
          p.grounded = true;
        } else if (p.vy < 0) {
          p.y = bar.y + bar.h;
          p.vy = 0;
        }
        this.tryBreakBarrier(bar);
      }
    }

    // Track last safe ground position and recover immediately if player ever slips past room bottom
    if (p.grounded && p.y + p.h <= room.height + 4) {
      this.lastSafePos = { x: p.x, y: p.y };
    } else if (p.y + p.h > room.height + 14) {
      p.x = this.lastSafePos.x;
      p.y = this.lastSafePos.y;
      p.vx = 0;
      p.vy = 0;
      p.grounded = true;
      p.dropThroughTimer = 0;
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fbcfe8', 10, 60);
    }

    // Equipped Weapon Style / Astral Broadsword Attack
    const moveCdMult = deck.enchant === 'move' ? 0.7 : 1.0;
    const isSwordForm = p.swordFormTimer > 0;
    const weaponDef = WEAPONS[this.equippedWeapon] || WEAPONS.star_staff;
    const weaponStyle = isSwordForm ? 'sword_card' : weaponDef.style;

    if (input.attackPressed && p.attackCooldown <= 0) {
      const atkPower = this.getAttackPower();
      const durMap: Record<string, number> = {
        sword_card: 0.24,
        bonk: 0.2,
        spell_bolt: 0.22,
        parasol_spin: 0.26,
        lance_thrust: 0.22,
        tome_homing: 0.24,
        scythe_boomerang: 0.25,
        star_bow: 0.22,
      };
      const cdMap: Record<string, number> = {
        sword_card: 0.25 * 0.78,
        bonk: 0.25,
        spell_bolt: 0.26,
        parasol_spin: 0.28,
        lance_thrust: 0.27,
        tome_homing: 0.31,
        scythe_boomerang: 0.32,
        star_bow: 0.3,
      };
      p.attackTimer = durMap[weaponStyle] ?? 0.2;
      p.attackCooldown = (cdMap[weaponStyle] ?? 0.25) * moveCdMult;
      p.attackHitSet.clear();
      sound.swing();

      if (weaponStyle === 'sword_card') {
        this.spawnBurst(p.x + p.w / 2 + p.facing * 26, p.y + 8, '#fb7185', 9, 85);
        this.spawnBurst(p.x + p.w / 2 + p.facing * 22, p.y + 10, '#fde047', 5, 65);
        const swordLv = Math.max(1, this.getCardLevel('sword'));
        this.projectiles.push({
          fromPlayer: true,
          kind: 'sword',
          x: p.x + (p.facing > 0 ? p.w + 8 : -8),
          y: p.y + 8,
          vx: p.facing * 265,
          vy: 0,
          radius: 12,
          damage: Math.round(atkPower * (0.9 + swordLv * 0.12)),
          life: 0.42,
          maxLife: 0.42,
          piercing: true,
          hitSet: new Set(),
          color: '#fb7185',
        });
      } else if (weaponStyle === 'spell_bolt') {
        this.spawnBurst(p.x + p.w / 2 + p.facing * 18, p.y + 8, '#f472b6', 8, 70);
        for (const vy of [-26, 26]) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'spirit_bolt',
            x: p.x + p.w / 2 + p.facing * 12,
            y: p.y + 10,
            vx: p.facing * 245,
            vy,
            radius: 5.5,
            damage: Math.round(atkPower * 0.68),
            life: 0.85,
            maxLife: 0.85,
            color: vy < 0 ? '#f472b6' : '#fef08a',
            tier: 2,
          });
        }
      } else if (weaponStyle === 'parasol_spin') {
        this.spawnBurst(p.x + p.w / 2, p.y + 10, '#fbcfe8', 12, 95);
        for (const dir of [-1, 1] as const) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'wave',
            x: p.x + p.w / 2 + dir * 10,
            y: p.y + 10,
            vx: dir * 185,
            vy: 0,
            radius: 10,
            damage: Math.round(atkPower * 0.65),
            life: 0.3,
            maxLife: 0.3,
            piercing: true,
            hitSet: new Set(),
            color: '#fb7185',
            tier: 2,
          });
        }
      } else if (weaponStyle === 'lance_thrust') {
        this.spawnBurst(p.x + p.w / 2 + p.facing * 32, p.y + 10, '#38bdf8', 9, 85);
        this.projectiles.push({
          fromPlayer: true,
          kind: 'arrow',
          x: p.x + p.w / 2 + p.facing * 18,
          y: p.y + 10,
          vx: p.facing * 310,
          vy: 0,
          radius: 7,
          damage: Math.round(atkPower * 0.82),
          life: 0.36,
          maxLife: 0.36,
          piercing: true,
          hitSet: new Set(),
          color: '#38bdf8',
          tier: 2,
        });
      } else if (weaponStyle === 'tome_homing') {
        this.spawnBurst(p.x + p.w / 2 - p.facing * 6, p.y + 2, '#fbbf24', 10, 70);
        for (const vy of [-78, 52]) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'spirit_bolt',
            x: p.x + p.w / 2 + p.facing * 8,
            y: p.y + 6,
            vx: p.facing * 155,
            vy,
            radius: 6,
            damage: Math.round(atkPower * 0.66),
            life: 1.15,
            maxLife: 1.15,
            homing: true,
            turnRate: 640,
            color: vy < 0 ? '#fde047' : '#fb7185',
            tier: 3,
          });
        }
      } else if (weaponStyle === 'scythe_boomerang') {
        this.spawnBurst(p.x + p.w / 2 + p.facing * 24, p.y + 8, '#f43f5e', 10, 95);
        this.projectiles.push({
          fromPlayer: true,
          kind: 'wave',
          x: p.x + p.w / 2 + p.facing * 14,
          y: p.y + 10,
          vx: p.facing * 240,
          vy: 0,
          radius: 12,
          damage: Math.round(atkPower * 0.78),
          life: 1.05,
          maxLife: 1.05,
          piercing: true,
          boomerang: true,
          hitSet: new Set(),
          color: '#f43f5e',
          tier: 3,
        });
      } else if (weaponStyle === 'star_bow') {
        this.spawnBurst(p.x + p.w / 2 + p.facing * 16, p.y + 9, '#fde047', 10, 80);
        for (const vy of [-65, 0, 65]) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'arrow',
            x: p.x + p.w / 2 + p.facing * 12,
            y: p.y + 10,
            vx: p.facing * 285,
            vy,
            radius: 5.5,
            damage: Math.round(atkPower * 0.54),
            life: 0.85,
            maxLife: 0.85,
            color: vy === 0 ? '#fef08a' : '#f472b6',
            tier: 2,
          });
        }
      } else {
        // Default Star Staff head-bonk
        this.spawnBurst(p.x + p.w / 2 + p.facing * 20, p.y + 6, '#fef08a', 6, 85);
        this.spawnBurst(p.x + p.w / 2 + p.facing * 22, p.y + 10, '#f472b6', 5, 65);
      }

      if (this.guardianActive && deck.guardian === 'mirror' && this.stats.mp >= 2) {
        const mlv = this.getCardLevel('mirror');
        this.projectiles.push({
          fromPlayer: true,
          kind: 'mirror_slash',
          x: p.x + (p.facing > 0 ? p.w + 4 : -4),
          y: p.y + 8,
          vx: p.facing * 235,
          vy: 0,
          radius: 7,
          damage: Math.round(atkPower * (0.65 + mlv * 0.1)),
          life: 0.55,
          maxLife: 0.55,
          piercing: true,
          hitSet: new Set(),
          color: '#a5b4fc',
        });
      }
    }

    if (p.attackTimer > 0.03) {
      const bigBonus = (deck.enchant === 'big' ? 1.45 : 1.0) * (isSwordForm ? 1.65 : 1.0);
      let hx: number;
      let hy: number;
      let hw: number;
      let hh: number;
      let meleeMult: number;

      if (weaponStyle === 'parasol_spin') {
        const pad = Math.round(24 * bigBonus);
        hx = p.x - pad;
        hw = p.w + pad * 2;
        hy = p.y - 10;
        hh = p.h + 18;
        meleeMult = 0.92;
      } else if (weaponStyle === 'lance_thrust') {
        const reach = Math.round(66 * bigBonus);
        hx = p.facing > 0 ? p.x + p.w - 2 : p.x - reach + 2;
        hw = reach;
        hy = p.y + 2;
        hh = p.h - 2;
        meleeMult = 1.08;
      } else if (weaponStyle === 'scythe_boomerang') {
        const reach = Math.round(48 * bigBonus);
        hx = p.facing > 0 ? p.x + p.w - 4 : p.x - reach + 4;
        hw = reach;
        hy = p.y - 10;
        hh = p.h + 18;
        meleeMult = 1.0;
      } else if (
        weaponStyle === 'spell_bolt' ||
        weaponStyle === 'tome_homing' ||
        weaponStyle === 'star_bow'
      ) {
        const reach = Math.round(24 * bigBonus);
        hx = p.facing > 0 ? p.x + p.w - 2 : p.x - reach + 2;
        hw = reach;
        hy = p.y;
        hh = p.h;
        meleeMult = 0.45;
      } else {
        const reach = Math.round(38 * bigBonus);
        hx = p.facing > 0 ? p.x + p.w - 2 : p.x - reach + 2;
        hw = reach;
        hy = p.y - (deck.enchant === 'big' || isSwordForm ? 10 : 4);
        hh = p.h + (deck.enchant === 'big' || isSwordForm ? 20 : 6);
        meleeMult = isSwordForm ? 1.5 : 1.0;
      }

      if (deck.enchant === 'big') {
        meleeMult *= 1.28;
      }
      const dmg = Math.round(this.getAttackPower() * meleeMult);

      for (const e of this.enemies) {
        if (!p.attackHitSet.has(e.id) && this.rectsOverlap(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) {
          p.attackHitSet.add(e.id);
          const shatterMult = e.chillTimer > 0 ? 1.45 : 1.0;
          if (e.chillTimer > 0) {
            this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#67e8f9', 14, 115);
            this.floatingTexts.push({ text: 'SHATTER!', x: e.x + e.w / 2, y: e.y - 14, vy: -26, color: '#67e8f9', life: 0.7 });
            e.chillTimer = 0;
          }
          this.damageEnemy(e, Math.round(dmg * shatterMult), p.facing * (isSwordForm ? 135 : 95));
        }
      }

      for (const c of this.candles) {
        if (!c.broken && this.rectsOverlap(hx, hy, hw, hh, c.x, c.y, c.w, c.h)) {
          this.breakCandle(c);
        }
      }
      for (const bar of this.getActiveBarriers(room)) {
        if (this.rectsOverlap(hx, hy, hw, hh, bar.x - 4, bar.y - 4, bar.w + 8, bar.h + 8)) {
          this.tryBreakBarrier(bar, isSwordForm ? 'sword' : undefined);
        }
      }
    }

    if (input.bullet1Pressed && p.bullet1Cooldown <= 0) {
      this.castBulletCard('bullet1');
    }

    if (input.bullet2Pressed && p.bullet2Cooldown <= 0) {
      this.castBulletCard('bullet2');
    }

    if (input.comboPressed && this.comboCooldown <= 0) {
      this.triggerBulletFusionCombo();
    }

    if (input.harmonyPressed && this.harmonyCooldown <= 0) {
      this.triggerHarmonyCombo();
    }

    if (input.guardianPressed) {
      if (deck.guardian && this.stats.mp >= 4) {
        this.guardianActive = !this.guardianActive;
        sound.uiClick();
        if (this.guardianActive) {
          this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, CARDS[deck.guardian].accentColor, 12, 75);
          if (this.getCardLevel(deck.guardian) >= MAX_CARD_LEVEL) {
            this.summonSpiritForCard(deck.guardian, 'guardian', this.getAttackPower());
          }
        }
      }
    }

    if (room.saveShrine && this.shrineHealCooldown <= 0) {
      const dx = p.x + p.w / 2 - room.saveShrine.x;
      const dy = p.y + p.h - room.saveShrine.y;
      if (Math.hypot(dx, dy) < 28) {
        const neededHeal = this.stats.hp < effMaxHp || this.stats.mp < effMaxMp;
        this.stats.hp = effMaxHp;
        this.stats.mp = effMaxMp;
        this.lastSavePos = { roomId: room.id, x: room.saveShrine.x - 7, y: room.saveShrine.y - 26 };
        this.saveToStorage();
        this.shrineHealCooldown = 3.5;
        if (neededHeal || this.lastSavePos.roomId === room.id) {
          sound.saveShrine();
          this.floatingTexts.push({
            text: 'SAVED & RESTORED',
            x: room.saveShrine.x,
            y: room.saveShrine.y - 34,
            vy: -16,
            color: '#f472b6',
            life: 1.2,
          });
          this.spawnBurst(room.saveShrine.x, room.saveShrine.y - 12, '#fde047', 14, 80);
          this.emitHud();
        }
      }
    }
  }

  private getSpellTier(lv: number): 1 | 2 | 3 | 4 {
    if (lv >= MAX_CARD_LEVEL) return 4;
    if (lv >= 6) return 3;
    if (lv >= 3) return 2;
    return 1;
  }

  private getSpiritElement(cardId: CardId): SpiritElementKind {
    switch (cardId) {
      case 'fiery':
      case 'fight':
      case 'sword':
      case 'shot':
        return 'fire';
      case 'windy':
      case 'storm':
      case 'fly':
      case 'float':
        return 'wind';
      case 'watery':
      case 'wave':
      case 'rain':
      case 'bubbles':
      case 'mist':
        return 'water';
      case 'freeze':
      case 'snow':
        return 'ice';
      case 'earthy':
      case 'sand':
      case 'wood':
      case 'flower':
        return 'earth';
      case 'erase':
      case 'shadow':
      case 'dark':
      case 'sleep':
      case 'illusion':
      case 'silent':
        return 'void';
      default:
        return 'star';
    }
  }

  private summonSpiritForCard(cardId: CardId, kind: 'bullet' | 'guardian', atk: number) {
    const p = this.player;
    const def = CARDS[cardId];
    const sx = p.x + p.w / 2 + p.facing * 20;
    const sy = p.y - 10;
    sound.sealCard();
    p.sealCircleTimer = 0.7;
    this.spawnBurst(sx, sy, def.accentColor, 14, 85);
    this.shockwaves.push({
      x: sx,
      y: sy,
      r: 3,
      maxR: 26,
      color: '#fde047',
      life: 0.3,
      maxLife: 0.3,
      lineWidth: 2,
    });
    this.floatingTexts.push({
      text: `SPIRIT: ${def.name.toUpperCase()}!`,
      x: sx,
      y: sy - 16,
      vy: -14,
      color: '#fde047',
      life: 0.9,
    });
    this.summonedSpirits.push({
      cardId,
      kind,
      x: sx,
      y: sy,
      facing: p.facing,
      timer: 0,
      duration: 0.95,
      castDone: false,
      atk,
      element: this.getSpiritElement(cardId),
    });
  }

  private castBulletCard(slot: 'bullet1' | 'bullet2') {
    const deck = this.getCurrentDeck();
    const cardId = slot === 'bullet1' ? deck.bullet1 : deck.bullet2;
    if (!cardId) return;
    const def = CARDS[cardId];
    if (this.stats.mp < def.mpCost) {
      this.floatingTexts.push({
        text: 'LOW MP',
        x: this.player.x + 7,
        y: this.player.y - 6,
        vy: -20,
        color: '#60a5fa',
        life: 0.65,
      });
      return;
    }

    const mpRefund = deck.enchant === 'loop' ? Math.round(def.mpCost * 0.25) : 0;
    this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp - def.mpCost + mpRefund);
    const cd = deck.enchant === 'move' ? 0.22 : 0.32;
    if (slot === 'bullet1') {
      this.player.bullet1Cooldown = cd;
    } else {
      this.player.bullet2Cooldown = cd;
    }

    const lv = this.getCardLevel(cardId);
    const tier = this.getSpellTier(lv);
    const spellBonus = deck.enchant === 'dark' ? 1.22 : 1.0;
    const atk = Math.round(this.getAttackPower() * spellBonus);
    const p = this.player;
    const sx = p.x + (p.facing > 0 ? p.w + 6 : -6);
    const sy = p.y + 10;

    if (lv >= MAX_CARD_LEVEL) {
      // Lv.9 MAX: Summon the Card Spirit itself to cast the Ultimate Tier 4 spell, then vanish back into the card!
      this.summonSpiritForCard(cardId, 'bullet', atk);
      return;
    }

    p.sealCircleTimer = Math.max(p.sealCircleTimer, tier >= 3 ? 0.45 : tier === 2 ? 0.28 : 0.16);
    sound.castSpell();
    this.executeBulletSpell(cardId, lv, tier, sx, sy, p.facing, atk);

    if (deck.enchant === 'twin') {
      const tlv = this.getCardLevel('twin');
      this.projectiles.push({
        fromPlayer: true,
        kind: 'arrow',
        x: sx,
        y: sy - 6,
        vx: p.facing * 290,
        vy: -18,
        radius: 5,
        damage: Math.round(atk * (0.85 + tlv * 0.08)),
        life: 0.9,
        maxLife: 0.9,
        color: '#f9a8d4',
        tier,
      });
    }
  }

  private executeBulletSpell(
    cardId: CardId,
    lv: number,
    tier: 1 | 2 | 3 | 4,
    sx: number,
    sy: number,
    dir: 1 | -1,
    atk: number
  ) {
    const p = this.player;
    const deck = this.getCurrentDeck();

    switch (cardId) {
      case 'fiery': {
        const count = tier === 4 ? 5 : tier === 3 ? 3 : tier === 2 ? 2 : 1;
        this.spawnBurst(sx, sy, '#fb923c', 10 + tier * 3, 95);
        for (let i = 0; i < count; i++) {
          const spread = count === 1 ? 0 : (i - (count - 1) / 2) * (tier >= 3 ? 32 : 38);
          this.projectiles.push({
            fromPlayer: true,
            kind: 'fiery',
            x: sx,
            y: sy,
            vx: dir * (235 + tier * 14),
            vy: spread,
            radius: 6 + tier * 1.2,
            damage: Math.round(atk * (1.25 + lv * 0.12)),
            life: 1.05 + tier * 0.08,
            maxLife: 1.05 + tier * 0.08,
            burnOnHit: true,
            piercing: tier === 4,
            hitSet: new Set(),
            trail: [],
            color: tier >= 3 ? '#f43f5e' : '#fb7185',
            tier,
          });
        }
        break;
      }
      case 'windy': {
        const ribbonCount = tier >= 4 ? 3 : tier >= 2 ? 2 : 1;
        this.shockwaves.push({
          x: sx,
          y: sy,
          r: 2,
          maxR: 20 + tier * 6,
          color: '#6ee7b7',
          life: 0.25,
          maxLife: 0.25,
          lineWidth: 2,
        });
        for (let i = 0; i < ribbonCount; i++) {
          const vyOff = ribbonCount === 1 ? -16 : (i - (ribbonCount - 1) / 2) * 56;
          this.projectiles.push({
            fromPlayer: true,
            kind: 'windy',
            x: sx,
            y: sy,
            vx: dir * (225 + tier * 12),
            vy: vyOff,
            radius: 10 + tier * 2,
            damage: Math.round(atk * (1.18 + lv * 0.13)),
            life: 1.45 + tier * 0.1,
            maxLife: 1.45 + tier * 0.1,
            piercing: true,
            homing: true,
            turnRate: 440 + tier * 65,
            trail: [],
            hitSet: new Set(),
            color: tier >= 3 ? '#10b981' : '#34d399',
            tier,
          });
        }
        break;
      }
      case 'sword': {
        p.swordFormTimer = 5.5 + lv * 0.45;
        this.screenFlash = { color: '#fda4af', alpha: 0.24 };
        this.shockwaves.push({
          x: p.x + p.w / 2,
          y: p.y + p.h / 2,
          r: 4,
          maxR: 38 + tier * 8,
          color: '#fb7185',
          life: 0.3,
          maxLife: 0.3,
          lineWidth: 2.5,
        });
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fde047', 16, 105);
        this.floatingTexts.push({
          text: tier === 4 ? 'IMPERIAL SWORD FORM!' : 'SWORD TRANSFORM!',
          x: p.x + p.w / 2,
          y: p.y - 16,
          vy: -18,
          color: '#fda4af',
          life: 1.0,
        });
        const waves = tier >= 4 ? 3 : tier >= 3 ? 2 : 1;
        for (let w = 0; w < waves; w++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'sword',
            x: sx,
            y: sy + (w - (waves - 1) / 2) * 14,
            vx: dir * (280 + w * 25),
            vy: 0,
            radius: 12 + tier * 1.5,
            damage: Math.round(atk * (1.42 + lv * 0.14)),
            life: 0.55 + tier * 0.06,
            maxLife: 0.55 + tier * 0.06,
            piercing: true,
            hitSet: new Set(),
            color: '#fda4af',
            tier,
          });
        }
        break;
      }
      case 'watery': {
        this.spawnBurst(sx, sy, '#38bdf8', 12 + tier * 3, 95);
        const bolts = tier >= 3 ? 2 : 1;
        for (let i = 0; i < bolts; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'watery',
            x: sx,
            y: sy + (bolts === 2 ? (i === 0 ? -10 : 10) : 0),
            vx: dir * (205 + tier * 12),
            vy: 0,
            radius: 14 + tier * 2.5,
            damage: Math.round(atk * (1.28 + lv * 0.13)),
            life: 1.15,
            maxLife: 1.15,
            piercing: true,
            hitSet: new Set(),
            color: '#38bdf8',
            tier,
          });
        }
        break;
      }
      case 'arrow': {
        const count = tier === 4 ? 9 : tier === 3 ? 7 : tier === 2 ? 5 : 3;
        this.spawnBurst(sx, sy, '#e879f9', 8 + tier * 2, 75);
        for (let i = 0; i < count; i++) {
          const angOffset = (i - (count - 1) / 2) * (tier >= 3 ? 0.1 : 0.14);
          const speed = 315 + tier * 15;
          this.projectiles.push({
            fromPlayer: true,
            kind: 'arrow',
            x: sx,
            y: sy,
            vx: dir * Math.cos(angOffset) * speed,
            vy: Math.sin(angOffset) * speed,
            radius: 4 + (tier >= 3 ? 1 : 0),
            damage: Math.round(atk * (0.72 + lv * 0.09)),
            life: 0.9,
            maxLife: 0.9,
            piercing: tier === 4,
            hitSet: tier === 4 ? new Set() : undefined,
            color: tier >= 3 ? '#f472b6' : '#e879f9',
            tier,
          });
        }
        break;
      }
      case 'thunder': {
        const sorted = [...this.enemies].sort(
          (a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)
        );
        const maxTargets = tier === 4 ? 5 : tier === 3 ? 3 : tier === 2 ? 2 : 1;
        const targets = sorted.slice(0, maxTargets);
        this.screenFlash = { color: '#fef08a', alpha: 0.25 + tier * 0.05 };
        this.camera.shake = Math.max(this.camera.shake, 4 + tier);
        if (targets.length === 0) {
          const tx = sx + dir * 85;
          this.lightnings.push({ x1: tx, y1: 0, x2: tx, y2: p.y + 18, life: 0.32 });
          this.shockwaves.push({ x: tx, y: p.y + 18, r: 4, maxR: 28 + tier * 6, color: '#fde047', life: 0.28, maxLife: 0.28, lineWidth: 2 });
        } else {
          for (const t of targets) {
            const tx = t.x + t.w / 2;
            const ty = t.y + t.h / 2;
            this.lightnings.push({ x1: tx, y1: Math.max(0, t.y - 150), x2: tx, y2: ty, life: 0.34, color: tier === 4 ? '#f472b6' : '#f59e0b' });
            this.shockwaves.push({ x: tx, y: ty, r: 4, maxR: 32 + tier * 6, color: '#fde047', life: 0.3, maxLife: 0.3, lineWidth: 2.5 });
            this.spawnBurst(tx, ty, '#fef08a', 12 + tier * 2, 120);
            this.damageEnemy(t, Math.round(atk * (1.5 + lv * 0.16)), 0);
          }
        }
        break;
      }
      case 'shot': {
        const count = tier === 4 ? 6 : tier === 3 ? 5 : tier === 2 ? 3 : 2;
        this.spawnBurst(sx, sy, '#f87171', 9 + tier * 2, 85);
        for (let i = 0; i < count; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'shot',
            x: sx,
            y: sy + (i - (count - 1) / 2) * 7,
            vx: dir * (205 + tier * 10),
            vy: (i - (count - 1) / 2) * 42,
            radius: 4.5 + (tier >= 3 ? 1 : 0),
            damage: Math.round(atk * (0.9 + lv * 0.1)),
            life: 1.45,
            maxLife: 1.45,
            homing: true,
            turnRate: 520 + tier * 60,
            color: '#f87171',
            tier,
          });
        }
        break;
      }
      case 'freeze': {
        const lances = tier >= 4 ? 3 : tier >= 3 ? 2 : 1;
        this.spawnBurst(sx, sy, '#67e8f9', 12 + tier * 3, 95);
        for (let i = 0; i < lances; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'freeze',
            x: sx,
            y: sy + (lances === 1 ? 0 : (i - (lances - 1) / 2) * 12),
            vx: dir * (265 + tier * 12),
            vy: 0,
            radius: 7 + tier,
            damage: Math.round(atk * (1.28 + lv * 0.14)),
            life: 1.05,
            maxLife: 1.05,
            chill: true,
            piercing: tier >= 2,
            hitSet: tier >= 2 ? new Set() : undefined,
            color: '#67e8f9',
            tier,
          });
        }
        break;
      }
      case 'snow': {
        const count = 4 + tier * 2;
        for (let i = 0; i < count; i++) {
          const rx = sx + dir * (24 + i * 24);
          this.projectiles.push({
            fromPlayer: true,
            kind: 'snow',
            x: rx,
            y: Math.max(12, p.y - 95 - (i % 2) * 20),
            vx: dir * 32,
            vy: 175 + (i % 3) * 25,
            radius: 5 + (tier >= 3 ? 1.5 : 0),
            damage: Math.round(atk * (0.85 + lv * 0.09)),
            life: 1.4,
            maxLife: 1.4,
            chill: true,
            color: '#bae6fd',
            tier,
          });
        }
        break;
      }
      case 'wave': {
        this.spawnBurst(p.x + p.w / 2, sy, '#7dd3fc', 12 + tier * 2, 95);
        for (const d of [-1, 1] as const) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'wave',
            x: p.x + p.w / 2 + d * 8,
            y: sy,
            vx: d * (230 + tier * 10),
            vy: 0,
            radius: 13 + tier * 2.5,
            damage: Math.round(atk * (1.2 + lv * 0.13)),
            life: 1.35 + tier * 0.1,
            maxLife: 1.35 + tier * 0.1,
            piercing: true,
            bouncesLeft: tier >= 3 ? 2 : 1,
            hitSet: new Set(),
            color: '#7dd3fc',
            tier,
          });
        }
        break;
      }
      case 'sand': {
        this.spawnBurst(sx, p.y + p.h - 4, '#fcd34d', 14 + tier * 3, 90);
        this.projectiles.push({
          fromPlayer: true,
          kind: 'sand',
          x: sx + dir * 12,
          y: p.y + p.h - 14,
          vx: dir * (155 + tier * 10),
          vy: 0,
          radius: 17 + tier * 2.5,
          damage: Math.round(atk * (1.3 + lv * 0.14)),
          life: 1.45,
          maxLife: 1.45,
          piercing: true,
          pull: true,
          hitSet: new Set(),
          color: '#fcd34d',
          tier,
        });
        break;
      }
      case 'earthy': {
        const pillars = 2 + tier;
        for (let i = 0; i < pillars; i++) {
          const px = sx + dir * (26 + i * 30);
          const py = p.y + p.h - 10;
          this.spawnBurst(px, py, '#d97706', 8, 80);
          this.projectiles.push({
            fromPlayer: true,
            kind: 'earthy',
            x: px,
            y: py + i * 4,
            vx: dir * (12 + i * 6),
            vy: -32 - i * 8,
            radius: 14 + tier,
            damage: Math.round(atk * (1.4 + lv * 0.14)),
            life: 0.55 + i * 0.12,
            maxLife: 0.55 + i * 0.12,
            piercing: true,
            hitSet: new Set(),
            color: '#d97706',
            tier,
          });
        }
        break;
      }
      case 'storm': {
        this.spawnBurst(sx, sy, '#6ee7b7', 16 + tier * 3, 115);
        this.projectiles.push({
          fromPlayer: true,
          kind: 'storm',
          x: sx + dir * 10,
          y: sy,
          vx: dir * (175 + tier * 10),
          vy: 0,
          radius: 19 + tier * 3,
          damage: Math.round(atk * (1.48 + lv * 0.16)),
          life: 1.4,
          maxLife: 1.4,
          piercing: true,
          lift: true,
          hitSet: new Set(),
          color: '#6ee7b7',
          tier,
        });
        break;
      }
      case 'cloud': {
        const clouds = tier >= 4 ? 2 : 1;
        for (let i = 0; i < clouds; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'cloud',
            x: sx + i * dir * 34,
            y: Math.max(24, p.y - 26 - i * 8),
            vx: dir * 108,
            vy: 0,
            radius: 12 + tier * 1.5,
            damage: Math.round(atk * (1.0 + lv * 0.11)),
            life: 1.85,
            maxLife: 1.85,
            piercing: true,
            dropSparksTimer: Math.max(0.14, 0.26 - tier * 0.03),
            hitSet: new Set(),
            color: '#c7d2fe',
            tier,
          });
        }
        break;
      }
      case 'rain': {
        const drops = 4 + tier * 2;
        for (let i = 0; i < drops; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'rain',
            x: sx + (i - drops / 2) * 7,
            y: sy - 10 + i * 3,
            vx: dir * 265,
            vy: 68 + i * 10,
            radius: 4.5,
            damage: Math.round(atk * (0.7 + lv * 0.08)),
            life: 0.9,
            maxLife: 0.9,
            color: '#93c5fd',
            tier,
          });
        }
        break;
      }
      case 'erase': {
        this.spawnBurst(sx, sy, '#e2e8f0', 12 + tier * 3, 95);
        this.projectiles.push({
          fromPlayer: true,
          kind: 'erase',
          x: sx,
          y: sy,
          vx: dir * (230 + tier * 12),
          vy: 0,
          radius: 12 + tier * 2.5,
          damage: Math.round(atk * (1.32 + lv * 0.14)),
          life: 1.2,
          maxLife: 1.2,
          piercing: true,
          eraseShots: true,
          hitSet: new Set(),
          color: '#e2e8f0',
          tier,
        });
        break;
      }
      case 'fight': {
        p.vx = dir * (215 + tier * 10);
        p.invulnTimer = Math.max(p.invulnTimer, 0.16);
        this.afterImages.push({ x: p.x, y: p.y, facing: p.facing, life: 0.25, tint: '#fb923c' });
        const fists = 2 + tier;
        for (let i = 0; i < fists; i++) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'fight',
            x: sx + dir * (i * 10),
            y: sy + (i - (fists - 1) / 2) * 7,
            vx: dir * (295 + i * 20),
            vy: (i - (fists - 1) / 2) * 14,
            radius: 8 + tier,
            damage: Math.round(atk * (0.86 + lv * 0.1)),
            life: 0.56,
            maxLife: 0.56,
            color: '#fb923c',
            tier,
          });
        }
        break;
      }
      case 'voice': {
        this.shockwaves.push({ x: sx, y: sy, r: 4, maxR: 26 + tier * 4, color: '#f0abfc', life: 0.25, maxLife: 0.25, lineWidth: 2 });
        this.projectiles.push({
          fromPlayer: true,
          kind: 'voice',
          x: sx,
          y: sy,
          vx: dir * (255 + tier * 12),
          vy: 0,
          radius: 15 + tier * 2.5,
          damage: Math.round(atk * (1.26 + lv * 0.13)),
          life: 1.45,
          maxLife: 1.45,
          piercing: true,
          bouncesLeft: tier >= 3 ? 2 : 1,
          hitSet: new Set(),
          color: '#f0abfc',
          tier,
        });
        break;
      }
    }

    if (lv >= MAX_CARD_LEVEL && deck.enchant === 'twin') {
      const tlv = this.getCardLevel('twin');
      this.projectiles.push({
        fromPlayer: true,
        kind: 'arrow',
        x: sx,
        y: sy - 8,
        vx: dir * 305,
        vy: -16,
        radius: 5.5,
        damage: Math.round(atk * (0.9 + tlv * 0.08)),
        life: 0.95,
        maxLife: 0.95,
        color: '#f9a8d4',
        tier: 4,
      });
    }
  }

  // ==================== REWORKED BULLET FUSION & HARMONY COMBOS ====================
  private triggerBulletFusionCombo() {
    const deck = this.getCurrentDeck();
    const fusion = getBulletCombo(deck.bullet1, deck.bullet2);
    if (!fusion) {
      this.floatingTexts.push({
        text: 'EQUIP 2 DIFFERENT BULLETS',
        x: this.player.x + 7,
        y: this.player.y - 10,
        vy: -18,
        color: '#f472b6',
        life: 0.95,
      });
      return;
    }
    if (this.stats.mp < fusion.mpCost) {
      this.floatingTexts.push({
        text: `NEED ${fusion.mpCost} MP`,
        x: this.player.x + 7,
        y: this.player.y - 8,
        vy: -20,
        color: '#60a5fa',
        life: 0.8,
      });
      return;
    }

    const mpRefund = deck.enchant === 'loop' ? Math.round(fusion.mpCost * 0.25) : 0;
    this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp - fusion.mpCost + mpRefund);
    this.comboCooldown = deck.enchant === 'loop' ? 1.45 : 2.35;

    if (!this.discoveredFusions.has(fusion.id)) {
      this.discoveredFusions.add(fusion.id);
      this.saveToStorage();
    }

    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const avgLv = (this.getCardLevel(fusion.ingredients[0]) + this.getCardLevel(fusion.ingredients[1])) / 2;
    const atk = Math.round(this.getAttackPower() * (1 + avgLv * 0.06) * (deck.enchant === 'dark' ? 1.22 : 1.0));

    sound.sealCard();
    p.sealCircleTimer = 1.05;
    this.screenFlash = { color: fusion.accentColor, alpha: 0.38 };
    this.camera.shake = Math.max(this.camera.shake, 5.5);
    this.floatingTexts.push({
      text: `FUSION: ${fusion.name.toUpperCase()}!`,
      x: cx,
      y: p.y - 18,
      vy: -16,
      color: fusion.accentColor,
      life: 1.35,
    });
    this.shockwaves.push({
      x: cx,
      y: cy,
      r: 4,
      maxR: 62,
      color: fusion.secondaryColor,
      life: 0.4,
      maxLife: 0.4,
      lineWidth: 2.5,
    });

    // Clear enemy shots if Void / Sonic style fusion
    if (fusion.ingredients.includes('erase') || fusion.style === 'sonic_shatter') {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        if (!this.projectiles[i].fromPlayer) {
          this.spawnBurst(this.projectiles[i].x, this.projectiles[i].y, fusion.secondaryColor, 5, 50);
          this.projectiles.splice(i, 1);
        }
      }
    }

    const targets = [...this.enemies]
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
      .slice(0, 6)
      .map((e) => ({ x: e.x + e.w / 2, y: e.y + e.h / 2, hit: false }));

    const durMap: Record<BulletComboStyle, number> = {
      vortex: 1.4,
      lightning_pillars: 1.35,
      blade_barrage: 1.25,
      meteor_nova: 1.2,
      crystal_spires: 1.35,
      lunar_beam: 1.25,
      sandstorm_quake: 1.35,
      sonic_shatter: 1.15,
      abyss_orbit: 1.4,
      star_rain: 1.3,
    };

    const dur = durMap[fusion.style];
    this.comboEffects.push({
      kind: 'bullet_fusion',
      style: fusion.style,
      ingredients: fusion.ingredients,
      label: fusion.kanji,
      x: cx,
      y: p.y + p.h,
      dir: p.facing,
      life: dur,
      maxLife: dur,
      tickTimer: 0,
      atk,
      accentColor: fusion.accentColor,
      secondaryColor: fusion.secondaryColor,
      targets,
    });
    this.emitHud();
  }

  private triggerHarmonyCombo() {
    const deck = this.getCurrentDeck();
    const harmony = getGuardianEnchantCombo(deck.guardian, deck.enchant);
    if (!harmony) {
      this.floatingTexts.push({
        text: 'EQUIP GUARDIAN + ENCHANT',
        x: this.player.x + 7,
        y: this.player.y - 10,
        vy: -18,
        color: '#a78bfa',
        life: 0.95,
      });
      return;
    }
    if (this.stats.mp < harmony.mpCost) {
      this.floatingTexts.push({
        text: `NEED ${harmony.mpCost} MP`,
        x: this.player.x + 7,
        y: this.player.y - 8,
        vy: -20,
        color: '#60a5fa',
        life: 0.8,
      });
      return;
    }

    const mpRefund = deck.enchant === 'loop' ? Math.round(harmony.mpCost * 0.25) : 0;
    this.stats.mp = Math.min(this.getEffectiveMaxMp(), this.stats.mp - harmony.mpCost + mpRefund);
    this.harmonyCooldown = deck.enchant === 'loop' ? 2.1 : 3.2;
    this.guardianActive = true;

    if (!this.discoveredFusions.has(harmony.id)) {
      this.discoveredFusions.add(harmony.id);
      this.saveToStorage();
    }

    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const avgLv = (this.getCardLevel(harmony.ingredients[0]) + this.getCardLevel(harmony.ingredients[1])) / 2;
    const atk = Math.round(this.getAttackPower() * (1 + avgLv * 0.065) * (deck.enchant === 'dark' ? 1.22 : 1.0));

    sound.sealCard();
    p.sealCircleTimer = 1.15;
    this.screenFlash = { color: harmony.accentColor, alpha: 0.42 };
    this.camera.shake = Math.max(this.camera.shake, 6);
    this.floatingTexts.push({
      text: `HARMONY: ${harmony.name.toUpperCase()}!`,
      x: cx,
      y: p.y - 20,
      vy: -16,
      color: harmony.secondaryColor,
      life: 1.45,
    });
    this.shockwaves.push({
      x: cx,
      y: cy,
      r: 4,
      maxR: 68,
      color: harmony.accentColor,
      life: 0.45,
      maxLife: 0.45,
      lineWidth: 2.5,
    });

    const effMaxHp = this.getEffectiveMaxHp();
    const effMaxMp = this.getEffectiveMaxMp();
    if (harmony.style === 'sanctuary_tree') {
      const healAmt = Math.round(effMaxHp * 0.35);
      this.stats.hp = Math.min(effMaxHp, this.stats.hp + healAmt);
      this.floatingTexts.push({ text: `+${healAmt} HP`, x: cx, y: cy - 30, vy: -18, color: '#4ade80', life: 1.1 });
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        if (!this.projectiles[i].fromPlayer) {
          this.spawnBurst(this.projectiles[i].x, this.projectiles[i].y, '#4ade80', 5, 50);
          this.projectiles.splice(i, 1);
        }
      }
    } else if (harmony.style === 'time_orrery' || harmony.style === 'chrono_hourglass') {
      this.comboTimeSlowTimer = 4.8;
      if (harmony.style === 'chrono_hourglass') {
        const healAmt = Math.round(effMaxHp * 0.22);
        this.stats.hp = Math.min(effMaxHp, this.stats.hp + healAmt);
      }
    } else if (harmony.style === 'seraph_wings') {
      p.invulnTimer = Math.max(p.invulnTimer, 1.05);
    } else if (harmony.style === 'aegis_dome') {
      p.invulnTimer = Math.max(p.invulnTimer, 1.6);
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        if (!this.projectiles[i].fromPlayer) {
          this.projectiles[i].fromPlayer = true;
          this.projectiles[i].vx *= -1.4;
          this.projectiles[i].vy *= -1.4;
          this.projectiles[i].damage = Math.max(15, Math.round(atk * 0.9));
          this.projectiles[i].color = harmony.secondaryColor;
        }
      }
    } else if (harmony.style === 'dream_aurora') {
      this.stats.mp = Math.min(effMaxMp, this.stats.mp + 22);
      for (const e of this.enemies) {
        if (!e.isBoss) e.sleepTimer = Math.max(e.sleepTimer, 4.0);
      }
    }

    const targets = [...this.enemies]
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
      .slice(0, 6)
      .map((e) => ({ x: e.x + e.w / 2, y: e.y + e.h / 2, hit: false }));

    const durMap: Record<HarmonyComboStyle, number> = {
      sanctuary_tree: 1.55,
      time_orrery: 1.4,
      seraph_wings: 0.95,
      eclipse_claws: 1.2,
      mirror_phantoms: 1.25,
      aegis_dome: 1.5,
      dream_aurora: 1.45,
      chrono_hourglass: 1.4,
    };

    const dur = durMap[harmony.style];
    this.comboEffects.push({
      kind: 'harmony',
      style: harmony.style,
      ingredients: harmony.ingredients,
      label: harmony.kanji,
      x: cx,
      y: p.y + p.h,
      dir: p.facing,
      life: dur,
      maxLife: dur,
      tickTimer: 0,
      atk,
      accentColor: harmony.accentColor,
      secondaryColor: harmony.secondaryColor,
      targets,
    });
    this.emitHud();
  }

  private updateComboEffects(dt: number) {
    const p = this.player;
    for (let i = this.comboEffects.length - 1; i >= 0; i--) {
      const ce = this.comboEffects[i];
      ce.life -= dt;
      ce.tickTimer -= dt;
      const prog = 1 - Math.max(0, ce.life) / ce.maxLife;

      if (ce.style === 'vortex') {
        ce.x += ce.dir * 155 * dt;
        if (Math.random() < 0.85) {
          this.particles.push({
            x: ce.x + (Math.random() - 0.5) * 32,
            y: ce.y - Math.random() * 190,
            vx: ce.dir * 40 + (Math.random() - 0.5) * 35,
            vy: -70 - Math.random() * 60,
            size: 3,
            color: Math.random() < 0.5 ? ce.accentColor : ce.secondaryColor,
            life: 0.35,
            maxLife: 0.35,
          });
        }
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.16;
          for (const e of [...this.enemies]) {
            if (Math.abs(e.x + e.w / 2 - ce.x) < 36) {
              this.damageEnemy(e, Math.round(ce.atk * 0.96), ce.dir * 75);
            }
          }
        }
      } else if (ce.style === 'lightning_pillars') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.22;
          const beamXs =
            ce.targets.length > 0
              ? ce.targets.slice(0, 3).map((t) => t.x)
              : [ce.x + ce.dir * 55, ce.x + ce.dir * 115, ce.x + ce.dir * 175];
          for (const bx of beamXs) {
            this.spawnBurst(bx, ce.y - 14, ce.accentColor, 7, 90);
            for (const e of [...this.enemies]) {
              if (Math.abs(e.x + e.w / 2 - bx) < 36) {
                this.damageEnemy(e, Math.round(ce.atk * 0.98), 0);
              }
            }
          }
        }
      } else if (ce.style === 'blade_barrage' || ce.style === 'mirror_phantoms') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.19;
          const stepIdx = Math.floor(prog * 6);
          const tier = (stepIdx % 3) - 1;
          const px = ce.x - ce.dir * 24;
          const py = p.y + 8 + tier * 24;
          this.spawnBurst(px, py, ce.accentColor, 7, 70);
          this.projectiles.push({
            fromPlayer: true,
            kind: ce.style === 'mirror_phantoms' ? 'mirror_slash' : 'sword',
            x: px,
            y: py,
            vx: ce.dir * 340,
            vy: 0,
            radius: 13,
            damage: Math.round(ce.atk * 1.42),
            life: 0.9,
            maxLife: 0.9,
            piercing: true,
            hitSet: new Set(),
            color: stepIdx % 2 === 0 ? ce.accentColor : ce.secondaryColor,
          });
        }
      } else if (ce.style === 'meteor_nova') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.22;
          const sx = ce.x;
          const sy = Math.max(46, p.y - 54);
          this.spawnBurst(sx, sy, ce.accentColor, 12, 130);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x + e.w / 2 - sx, e.y + e.h / 2 - sy) < 235) {
              this.damageEnemy(e, Math.round(ce.atk * 0.88), 0);
            }
          }
        }
      } else if (ce.style === 'crystal_spires') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.22;
          for (let k = -3; k <= 3; k++) {
            const mx = ce.x + k * 42;
            for (const e of [...this.enemies]) {
              if (Math.abs(e.x + e.w / 2 - mx) < 28) {
                e.chillTimer = Math.max(e.chillTimer, 3.5);
                this.damageEnemy(e, Math.round(ce.atk * 0.9), 0);
              }
            }
          }
        }
      } else if (ce.style === 'lunar_beam' || ce.style === 'dream_aurora') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.24;
          const sweepX = ce.x + Math.sin(prog * Math.PI * 1.5) * 145 * ce.dir;
          let hits = 0;
          for (const e of [...this.enemies]) {
            if (Math.abs(e.x + e.w / 2 - sweepX) < 58) {
              this.damageEnemy(e, Math.round(ce.atk * 0.92), 0);
              hits++;
            }
          }
          if (hits > 0) {
            this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + hits * 4);
          }
        }
      } else if (ce.style === 'sandstorm_quake') {
        for (const e of this.enemies) {
          if (!e.isBoss) {
            const pullDir = ce.x + ce.dir * 85 - (e.x + e.w / 2);
            if (Math.abs(pullDir) < 170) {
              e.x += Math.sign(pullDir) * 55 * dt;
            }
          }
        }
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.23;
          const quakeCenter = ce.x + ce.dir * 85;
          this.spawnBurst(quakeCenter, ce.y - 8, ce.accentColor, 10, 95);
          for (const e of [...this.enemies]) {
            if (Math.abs(e.x + e.w / 2 - quakeCenter) < 105) {
              this.damageEnemy(e, Math.round(ce.atk * 0.94), 0);
            }
          }
        }
      } else if (ce.style === 'sonic_shatter') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.24;
          const ringR = 30 + prog * 195;
          for (const e of [...this.enemies]) {
            const dist = Math.hypot(e.x + e.w / 2 - ce.x, e.y + e.h / 2 - (ce.y - 12));
            if (dist < ringR + 28) {
              this.damageEnemy(e, Math.round(ce.atk * 0.92), Math.sign(e.x - ce.x) * 80);
            }
          }
        }
      } else if (ce.style === 'abyss_orbit') {
        ce.x = p.x + p.w / 2;
        ce.y = p.y + p.h / 2;
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.2;
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x + e.w / 2 - ce.x, e.y + e.h / 2 - ce.y) < 115) {
              this.damageEnemy(e, Math.round(ce.atk * 0.94), 0);
              this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, ce.secondaryColor, 6, 70);
            }
          }
        }
      } else if (ce.style === 'star_rain') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.14;
          const target = this.enemies.length > 0 ? this.enemies[Math.floor(Math.random() * this.enemies.length)] : null;
          const dropX = target ? target.x + target.w / 2 + (Math.random() - 0.5) * 38 : ce.x + (Math.random() - 0.5) * 240;
          this.projectiles.push({
            fromPlayer: true,
            kind: 'rain',
            x: dropX,
            y: Math.max(8, p.y - 140),
            vx: (Math.random() - 0.5) * 36,
            vy: 330,
            radius: 7,
            damage: Math.round(ce.atk * 1.15),
            life: 0.75,
            maxLife: 0.75,
            color: Math.random() < 0.5 ? ce.accentColor : ce.secondaryColor,
            tier: 4,
          });
        }
      } else if (ce.style === 'sanctuary_tree') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.28;
          this.spawnBurst(ce.x, ce.y - 60, ce.secondaryColor, 14, 110);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x + e.w / 2 - ce.x, e.y + e.h / 2 - (ce.y - 24)) < 170) {
              this.damageEnemy(e, Math.round(ce.atk * 0.85), (e.x - ce.x >= 0 ? 1 : -1) * 90);
            }
          }
        }
      } else if (ce.style === 'time_orrery' || ce.style === 'chrono_hourglass') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.26;
          for (const e of [...this.enemies]) {
            this.damageEnemy(e, Math.round(ce.atk * 0.85), 0);
            this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, ce.secondaryColor, 6, 70);
          }
        }
      } else if (ce.style === 'seraph_wings') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.25;
          const step = Math.floor(prog * 3);
          const dir = step % 2 === 0 ? ce.dir : -ce.dir;
          this.afterImages.push({ x: p.x, y: p.y, facing: p.facing, life: 0.4, tint: ce.accentColor });
          const target = this.enemies[0];
          if (target) {
            p.x = Math.max(24, Math.min(ROOMS[this.roomId].width - 42, target.x - dir * 18));
            p.y = Math.max(24, target.y - 4);
            p.facing = dir as 1 | -1;
            this.damageEnemy(target, Math.round(ce.atk * 1.4), dir * 80);
          } else {
            p.x = Math.max(24, Math.min(ROOMS[this.roomId].width - 42, p.x + dir * 75));
          }
          this.spawnBurst(p.x + 7, p.y + 11, ce.secondaryColor, 14, 120);
          this.shockwaves.push({ x: p.x + 7, y: p.y + 11, r: 3, maxR: 34, color: ce.accentColor, life: 0.25, maxLife: 0.25 });
        }
      } else if (ce.style === 'eclipse_claws') {
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.25;
          let hits = 0;
          for (const e of [...this.enemies]) {
            this.damageEnemy(e, Math.round(ce.atk * 0.96), 0);
            this.spawnBurst(e.x + e.w / 2, e.y + e.h, ce.secondaryColor, 7, 85);
            hits++;
          }
          if (hits > 0) {
            this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + hits * 3);
          }
        }
      } else if (ce.style === 'aegis_dome') {
        ce.x = p.x + p.w / 2;
        ce.y = p.y + p.h / 2;
        if (ce.tickTimer <= 0) {
          ce.tickTimer = 0.25;
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x + e.w / 2 - ce.x, e.y + e.h / 2 - ce.y) < 120) {
              this.damageEnemy(e, Math.round(ce.atk * 0.92), Math.sign(e.x - ce.x) * 110);
            }
          }
        }
      }

      if (ce.life <= 0) this.comboEffects.splice(i, 1);
    }
  }

  // ==================== LV.9 MAX EPHEMERAL SPIRIT CASTS ====================
  private updateSummonedSpirits(dt: number) {
    for (let i = this.summonedSpirits.length - 1; i >= 0; i--) {
      const sp = this.summonedSpirits[i];
      sp.timer += dt;
      // Gentle hover rise while manifesting
      sp.y -= 10 * dt;

      if (!sp.castDone && sp.timer >= 0.18) {
        sp.castDone = true;
        const def = CARDS[sp.cardId];
        this.spawnBurst(sp.x, sp.y, def.accentColor, 18, 105);
        this.shockwaves.push({
          x: sp.x,
          y: sp.y,
          r: 4,
          maxR: 38,
          color: '#fde047',
          life: 0.34,
          maxLife: 0.34,
          lineWidth: 2.5,
        });
        sound.castSpell();

        if (sp.kind === 'bullet') {
          this.executeBulletSpell(sp.cardId, MAX_CARD_LEVEL, 4, sp.x + sp.facing * 8, sp.y + 4, sp.facing, sp.atk);
        } else {
          // Lv.9 Ultimate Guardian Spirit Release Pulse
          const effMaxHp = this.getEffectiveMaxHp();
          this.stats.hp = Math.min(effMaxHp, this.stats.hp + Math.round(effMaxHp * 0.15));
          for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
            if (!this.projectiles[pi].fromPlayer) {
              this.spawnBurst(this.projectiles[pi].x, this.projectiles[pi].y, def.accentColor, 6, 60);
              this.projectiles.splice(pi, 1);
            }
          }
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x + e.w / 2 - sp.x, e.y + e.h / 2 - sp.y) < 150) {
              this.damageEnemy(e, Math.round(sp.atk * 1.65), (e.x - sp.x >= 0 ? 1 : -1) * 95);
            }
          }
        }
      }

      if (sp.timer >= sp.duration) {
        const def = CARDS[sp.cardId];
        this.spawnBurst(sp.x, sp.y, def.accentColor, 10, 65);
        this.summonedSpirits.splice(i, 1);
      }
    }
  }

  // ==================== ALL 17 GUARDIAN CARDS ====================
  private updateGuardianCard(dt: number) {
    if (!this.guardianActive) return;
    const deck = this.getCurrentDeck();
    const gid = deck.guardian;
    if (!gid) {
      this.guardianActive = false;
      return;
    }

    const def = CARDS[gid];
    this.stats.mp -= def.mpCost * dt;
    if (this.stats.mp <= 0) {
      this.stats.mp = 0;
      this.guardianActive = false;
      return;
    }

    const lv = this.getCardLevel(gid);
    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;

    if (gid === 'shield' || gid === 'maze') {
      this.shieldAngle += dt * (gid === 'maze' ? 4.4 : 3.8 + lv * 0.35);
      const orbitR = gid === 'maze' ? 28 : 24;
      const orbs = gid === 'maze' ? 4 : 3;
      for (let i = 0; i < orbs; i++) {
        const ang = this.shieldAngle + (i * Math.PI * 2) / orbs;
        const ox = cx + Math.cos(ang) * orbitR;
        const oy = cy + Math.sin(ang) * orbitR;

        for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
          const proj = this.projectiles[pi];
          if (!proj.fromPlayer && Math.hypot(proj.x - ox, proj.y - oy) < proj.radius + 7) {
            this.spawnBurst(proj.x, proj.y, def.accentColor, 5, 50);
            this.projectiles.splice(pi, 1);
          }
        }

        for (const e of this.enemies) {
          if (e.invulnTimer <= 0 && this.rectsOverlap(ox - 5, oy - 5, 10, 10, e.x, e.y, e.w, e.h)) {
            this.damageEnemy(e, Math.round(8 + lv * 2.8), (e.x - cx >= 0 ? 1 : -1) * (gid === 'maze' ? 120 : 40));
          }
        }
      }
    } else if (gid === 'mist' || gid === 'shadow' || gid === 'song' || gid === 'bubbles') {
      this.guardianTickTimer += dt;
      if (Math.random() < 0.45) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 16 + Math.random() * 24;
        this.particles.push({
          x: cx + Math.cos(ang) * rad,
          y: cy + Math.sin(ang) * rad,
          vx: (Math.random() - 0.5) * 16,
          vy: gid === 'bubbles' ? -22 : -14,
          size: gid === 'bubbles' ? 3 : 2,
          color: def.accentColor,
          life: 0.42,
          maxLife: 0.42,
        });
      }
      if (this.guardianTickTimer >= 0.34) {
        this.guardianTickTimer = 0;
        const auraR = 46 + lv * 4;
        if (gid === 'song' || gid === 'shadow') {
          this.shockwaves.push({ x: cx, y: cy, r: 8, maxR: auraR, color: def.accentColor, life: 0.25, maxLife: 0.25, lineWidth: 1.5 });
        }
        for (const e of this.enemies) {
          if (Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) <= auraR) {
            this.damageEnemy(e, Math.round(7 + lv * 2.5), gid === 'shadow' ? 40 : 0);
          }
        }
      }
    } else if (gid === 'wood' || gid === 'flower') {
      this.guardianTickTimer += dt;
      this.woodHealTimer += dt;
      if (this.woodHealTimer >= (gid === 'wood' ? 0.9 : 1.1)) {
        this.woodHealTimer = 0;
        const effMaxHp = this.getEffectiveMaxHp();
        this.stats.hp = Math.min(effMaxHp, this.stats.hp + 2 + Math.floor(lv / 2));
      }
      if (Math.random() < 0.4) {
        const ang = Math.random() * Math.PI * 2;
        this.particles.push({
          x: cx + Math.cos(ang) * 20,
          y: cy + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 14,
          vy: -14,
          size: 2,
          color: def.accentColor,
          life: 0.35,
          maxLife: 0.35,
        });
      }
      if (this.guardianTickTimer >= 0.38) {
        this.guardianTickTimer = 0;
        const auraR = 44 + lv * 3;
        for (const e of this.enemies) {
          if (Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) <= auraR) {
            this.damageEnemy(e, Math.round(6 + lv * 2.2), 0);
          }
        }
      }
    } else if (gid === 'sleep' || gid === 'lock') {
      this.guardianTickTimer += dt;
      if (this.guardianTickTimer >= 0.55) {
        this.guardianTickTimer = 0;
        const auraR = 88 + lv * 6;
        this.shockwaves.push({ x: cx, y: cy, r: 10, maxR: auraR * 0.65, color: def.accentColor, life: 0.28, maxLife: 0.28, lineWidth: 1.5 });
        for (const e of this.enemies) {
          if (!e.isBoss && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) <= auraR) {
            if (gid === 'sleep') e.sleepTimer = Math.max(e.sleepTimer, 2.2 + lv * 0.25);
            else e.lockTimer = Math.max(e.lockTimer, 2.0 + lv * 0.25);
          }
        }
      }
    } else if (gid === 'illusion') {
      this.guardianTickTimer += dt;
      if (this.guardianTickTimer >= 0.7) {
        this.guardianTickTimer = 0;
        this.projectiles.push({
          fromPlayer: true,
          kind: 'shot',
          x: cx,
          y: cy - 8,
          vx: p.facing * 175,
          vy: -30,
          radius: 4.5,
          damage: Math.round(this.getAttackPower() * (0.8 + lv * 0.12)),
          life: 1.25,
          maxLife: 1.25,
          homing: true,
          color: '#f472b6',
        });
      }
    } else if (gid === 'silent') {
      // Dissolves enemy projectiles within silence ring
      for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
        const proj = this.projectiles[pi];
        if (!proj.fromPlayer && Math.hypot(proj.x - cx, proj.y - cy) < 48 + lv * 4) {
          this.spawnBurst(proj.x, proj.y, '#cbd5e1', 5, 45);
          this.projectiles.splice(pi, 1);
        }
      }
    } else if (gid === 'time') {
      if (Math.random() < 0.3) {
        const ang = Math.random() * Math.PI * 2;
        this.particles.push({
          x: cx + Math.cos(ang) * 22,
          y: cy + Math.sin(ang) * 22,
          vx: 0,
          vy: -8,
          size: 2,
          color: '#fcd34d',
          life: 0.4,
          maxLife: 0.4,
        });
      }
    }
  }

  // ==================== LORE-DRIVEN MONSTER AI & BOSSES ====================
  private updateEnemies(dt: number, room: RoomDefinition) {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;
    const deck = this.getCurrentDeck();
    const silenceMult = this.guardianActive && deck.guardian === 'silent' ? 1.55 : 1.0;
    const storyProg = Math.min(8, this.defeatedBosses.size);
    const progFactor = 1 + storyProg * 0.065;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.invulnTimer = Math.max(0, e.invulnTimer - dt);
      e.chillTimer = Math.max(0, e.chillTimer - dt);
      e.sleepTimer = Math.max(0, e.sleepTimer - dt);
      e.lockTimer = Math.max(0, e.lockTimer - dt);
      e.stealthTimer = Math.max(0, e.stealthTimer - dt);
      e.shieldTimer = Math.max(0, e.shieldTimer - dt);

      if (e.sleepTimer > 0) {
        if (Math.random() < 0.08) {
          this.floatingTexts.push({ text: 'Zzz', x: e.x + e.w / 2, y: e.y - 4, vy: -14, color: '#fde047', life: 0.45 });
        }
        continue;
      }

      const edt = e.chillTimer > 0 ? dt * 0.3 : dt;
      e.aiTimer += edt;
      e.attackCooldown -= (edt * progFactor) / silenceMult;

      const ex = e.x + e.w / 2;
      const ey = e.y + e.h / 2;
      const distToPlayer = Math.hypot(px - ex, py - ey);
      const arch = ENEMY_META[e.type].archetype;
      // Predictive lead target based on Sakura's velocity
      const leadX = px + p.vx * 0.24;
      const leadY = py + p.vy * 0.16;

      if (e.lockTimer > 0) {
        e.vx = 0;
        e.facing = px > ex ? 1 : -1;
      } else if (arch === 'orb_floater' || arch === 'pixie_darter') {
        const speed = arch === 'pixie_darter' ? 72 : 46;
        if (distToPlayer < 175) {
          e.facing = px > ex ? 1 : -1;
          if (arch === 'pixie_darter') {
            e.vx = distToPlayer < 52 ? -e.facing * speed : e.facing * speed * (Math.sin(e.aiTimer * 6) > 0 ? 1.35 : 0.7);
            e.y += Math.sin(e.aiTimer * 7) * 52 * edt;
          } else {
            e.vx = distToPlayer < 54 ? -e.facing * speed * 0.8 : e.facing * speed;
            e.y += Math.sign(py - 10 - ey) * 32 * edt;
          }
        } else {
          if (e.x <= e.patrolMinX) e.facing = 1;
          if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
          e.vx = e.facing * (speed * 0.75);
          e.y = e.baseY + Math.sin(e.aiTimer * 2.5) * 14;
        }
        e.x += e.vx * edt;

        if (distToPlayer < 205 && e.attackCooldown <= 0 && e.type !== 'shadow_wisp') {
          e.attackCooldown = arch === 'pixie_darter' ? 1.9 : 2.2;
          const ang = Math.atan2(leadY - ey, leadX - ex);
          this.spawnEnemyShot(ex, ey, Math.cos(ang) * 132, Math.sin(ang) * 132, e.atk, '#c084fc');
        }
      } else if (arch === 'swooper' || arch === 'lightning_swooper') {
        const spd = arch === 'lightning_swooper' ? 76 : 62;
        if (distToPlayer < 195) {
          e.facing = px > ex ? 1 : -1;
          e.vx = e.facing * spd;
          const swoopY = py - 34 + Math.sin(e.aiTimer * 4.5) * 24;
          e.y += Math.sign(swoopY - ey) * 54 * edt;
        } else {
          if (e.x <= e.patrolMinX) e.facing = 1;
          if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
          e.vx = e.facing * 45;
          e.y = e.baseY + Math.sin(e.aiTimer * 3) * 12;
        }
        e.x += e.vx * edt;
        if (arch === 'lightning_swooper' && distToPlayer < 195 && e.attackCooldown <= 0) {
          e.attackCooldown = 2.0;
          this.lightnings.push({ x1: ex, y1: ey, x2: ex, y2: Math.min(room.height - 32, ey + 95), life: 0.25, color: '#fbbf24' });
          this.spawnEnemyShot(ex, ey, 0, 150, e.atk, '#fbbf24', 4.5);
        }
      } else if (arch === 'stealth_ambusher') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        if (e.windupTimer > 0) {
          e.windupTimer -= edt;
          e.vx = 0;
          if (e.windupTimer <= 0) {
            e.x = Math.max(24, Math.min(room.width - 42, px - p.facing * 44));
            e.y = Math.min(room.height - 32 - e.h, p.y - 2);
            e.facing = px > e.x ? 1 : -1;
            e.stealthTimer = 0.22;
            this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#a855f7', 12, 85);
            const ang = Math.atan2(leadY - (e.y + e.h / 2), leadX - (e.x + e.w / 2));
            this.spawnEnemyShot(e.x + e.w / 2, e.y + e.h / 2, Math.cos(ang) * 155, Math.sin(ang) * 155, e.atk, '#c084fc');
          }
        } else if (distToPlayer < 195 && e.attackCooldown <= 0) {
          e.windupTimer = 0.42;
          e.stealthTimer = 0.6;
          e.attackCooldown = 2.4;
        } else {
          if (e.x <= e.patrolMinX) e.facing = 1;
          if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
          e.vx = e.facing * 42;
          this.moveGroundEntity(e, edt, room);
        }
      } else if (arch === 'sniper_archer') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        e.facing = px > ex ? 1 : -1;
        if (e.windupTimer > 0) {
          e.windupTimer -= edt;
          e.vx = 0;
          if (e.windupTimer <= 0 && e.sniperTarget) {
            const ang = Math.atan2(e.sniperTarget.y - ey, e.sniperTarget.x - ex);
            this.spawnEnemyShot(ex, ey, Math.cos(ang) * 225, Math.sin(ang) * 225, e.atk, '#f87171', 4);
            e.sniperTarget = null;
          }
        } else if (distToPlayer < 245 && e.attackCooldown <= 0) {
          e.windupTimer = 0.5;
          e.attackCooldown = 2.25;
          e.sniperTarget = { x: leadX, y: leadY };
        } else {
          // Smart kiting: step back when Sakura rushes close
          e.vx = distToPlayer < 75 ? -e.facing * 54 : e.facing * 26;
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'pillar_caster') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        e.facing = px > ex ? 1 : -1;
        if (e.windupTimer > 0) {
          e.windupTimer -= edt;
          e.vx = 0;
          if (e.windupTimer <= 0 && e.pillarTarget) {
            this.spawnBurst(e.pillarTarget.x, e.pillarTarget.y, '#fcd34d', 12, 95);
            this.spawnEnemyShot(e.pillarTarget.x, e.pillarTarget.y - 4, 0, -172, e.atk, '#f59e0b', 6);
            e.pillarTarget = null;
          }
        } else if (distToPlayer < 220 && e.attackCooldown <= 0) {
          e.windupTimer = 0.62;
          e.attackCooldown = 2.35;
          e.pillarTarget = { x: px + p.vx * 0.2, y: p.y + p.h };
        } else {
          e.vx = distToPlayer < 65 ? -e.facing * 40 : e.facing * 26;
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'charger_knight') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        if (e.chargeTimer > 0) {
          e.chargeTimer -= edt;
          e.vx = e.facing * 175;
        } else if (e.windupTimer > 0) {
          e.windupTimer -= edt;
          e.vx = 0;
          if (e.windupTimer <= 0) {
            e.chargeTimer = 0.55;
          }
        } else {
          if (e.x <= e.patrolMinX) e.facing = 1;
          if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
          e.vx = e.facing * 42;
          if (py < ey - 28 && Math.abs(px - ex) < 120 && e.vy === 0 && Math.random() < 0.03) {
            e.vy = -245;
          }
          if (distToPlayer < 145 && Math.abs(py - ey) < 42 && e.attackCooldown <= 0) {
            e.facing = px > ex ? 1 : -1;
            e.windupTimer = 0.42;
            e.attackCooldown = 2.1;
          }
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'sonic_ring' || arch === 'frost_caster' || arch === 'dream_luller') {
        e.facing = px > ex ? 1 : -1;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
        e.vx = distToPlayer < 58 ? -e.facing * 46 : e.facing * 36;
        e.x += e.vx * edt;
        e.y = e.baseY + Math.sin(e.aiTimer * 2.8) * 12;

        if (distToPlayer < 215 && e.attackCooldown <= 0) {
          e.attackCooldown = arch === 'dream_luller' ? 2.3 : 2.1;
          const baseAng = Math.atan2(leadY - ey, leadX - ex);
          if (arch === 'sonic_ring') {
            for (let k = -1; k <= 1; k++) {
              this.spawnEnemyShot(ex, ey, Math.cos(baseAng + k * 0.35) * 125, Math.sin(baseAng + k * 0.35) * 125, e.atk, '#f0abfc', 4);
            }
          } else if (arch === 'frost_caster') {
            for (let k = -1; k <= 1; k++) {
              this.spawnEnemyShot(ex, ey, Math.cos(baseAng + k * 0.22) * 140, Math.sin(baseAng + k * 0.22) * 140, e.atk, '#67e8f9', 4);
            }
          } else {
            this.spawnEnemyShot(ex, ey, Math.cos(baseAng) * 95, Math.sin(baseAng) * 95, e.atk, '#fde047', 5);
          }
        }
      } else if (arch === 'clock_spinner') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
        e.vx = e.facing * 36;
        if (distToPlayer < 195 && e.attackCooldown <= 0) {
          e.attackCooldown = 2.2;
          for (let k = 0; k < 4; k++) {
            const ang = (k * Math.PI) / 2 + e.aiTimer;
            this.spawnEnemyShot(ex, ey, Math.cos(ang) * 120, Math.sin(ang) * 120, e.atk, '#fbbf24', 3.5);
          }
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'mirror_shooter') {
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        e.facing = px > ex ? 1 : -1;
        e.vx = distToPlayer < 75 ? -e.facing * 42 : e.facing * 38;
        if (distToPlayer < 205 && e.attackCooldown <= 0) {
          e.attackCooldown = 1.9;
          const ang = Math.atan2(leadY - ey, leadX - ex);
          this.spawnEnemyShot(ex, ey - 4, Math.cos(ang) * 155, Math.sin(ang) * 155, e.atk, '#a5b4fc');
          this.spawnEnemyShot(ex, ey + 6, Math.cos(ang) * 155, Math.sin(ang) * 155, e.atk, '#f472b6');
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'boss_blade_armor') {
        e.facing = px > ex ? 1 : -1;
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        const enraged = e.hp < e.maxHp * 0.5;
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 3;
          e.attackCooldown = enraged ? 1.2 : 1.55;
          if (distToPlayer < 110 || e.phase === 0) {
            e.vx = e.facing * (enraged ? 210 : 170);
          } else if (e.phase === 1 && e.vy === 0) {
            e.vy = -255;
            e.vx = e.facing * 120;
          } else {
            e.vx = e.facing * 36;
            const spread = enraged ? [-0.24, 0, 0.24] : [0];
            for (const a of spread) {
              const ang = (e.facing > 0 ? 0 : Math.PI) + a;
              this.spawnEnemyShot(ex + e.facing * 12, ey, Math.cos(ang) * 185, Math.sin(ang) * 185, e.atk, '#f43f5e', 5.5);
            }
          }
        } else {
          e.vx *= 0.94;
          if (Math.abs(e.vx) < 18) e.vx = e.facing * 32;
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'boss_undine' || arch === 'boss_freeze') {
        const targetX = room.width / 2 + Math.sin(e.aiTimer * 1.15) * (room.width * 0.3);
        const targetY = 122 + Math.sin(e.aiTimer * 2.1) * 44;
        e.facing = px > ex ? 1 : -1;
        e.x += (targetX - ex) * 1.7 * edt;
        e.y += (targetY - ey) * 2.1 * edt;
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 2;
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.25 : 1.75;
          const color = arch === 'boss_freeze' ? '#67e8f9' : '#38bdf8';
          const baseAng = Math.atan2(leadY - ey, leadX - ex);
          const fan = e.phase === 0 ? 1 : 2;
          for (let k = -fan; k <= fan; k++) {
            const ang = baseAng + k * 0.22;
            this.spawnEnemyShot(ex, ey, Math.cos(ang) * 145, Math.sin(ang) * 145, e.atk, color, 4.5, true);
          }
        }
      } else if (arch === 'boss_earthy') {
        e.facing = px > ex ? 1 : -1;
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 2;
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.35 : 1.75;
          if (e.phase === 0 && e.vy === 0) {
            e.vy = -245;
            e.vx = e.facing * 140;
          } else {
            const cols = e.hp < e.maxHp * 0.5 ? 3 : 2;
            for (let k = -cols; k <= cols; k++) {
              this.spawnEnemyShot(px + k * 52, 224, 0, -172, e.atk, '#d97706', 5.5);
            }
          }
        } else {
          e.vx *= 0.94;
          if (Math.abs(e.vx) < 16) e.vx = e.facing * 26;
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'boss_illusion' || arch === 'boss_dream') {
        e.facing = px > ex ? 1 : -1;
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 2;
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.25 : 1.7;
          if (e.phase === 0) {
            this.spawnBurst(ex, ey, '#f472b6', 12, 85);
            e.x = px > room.width / 2 ? 90 : room.width - 130;
            e.y = 110 + Math.random() * 60;
          }
          const color = arch === 'boss_dream' ? '#f0abfc' : '#fb7185';
          const count = e.hp < e.maxHp * 0.5 ? 8 : 6;
          for (let k = 0; k < count; k++) {
            const ang = (k * Math.PI * 2) / count + e.aiTimer;
            this.spawnEnemyShot(e.x + e.w / 2, e.y + e.h / 2, Math.cos(ang) * 125, Math.sin(ang) * 125, e.atk, color, 4.5, true);
          }
        }
      } else if (arch === 'boss_chronos') {
        const targetX = 240 + Math.cos(e.aiTimer * 0.95) * 145;
        const targetY = 115 + Math.sin(e.aiTimer * 1.9) * 48;
        e.facing = px > ex ? 1 : -1;
        e.x += (targetX - ex) * 1.7 * edt;
        e.y += (targetY - ey) * 1.9 * edt;
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 2;
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.35 : 1.85;
          if (e.phase === 0) {
            const spokes = e.hp < e.maxHp * 0.5 ? 10 : 8;
            for (let k = 0; k < spokes; k++) {
              const ang = (k * Math.PI * 2) / spokes + e.aiTimer;
              this.spawnEnemyShot(ex, ey, Math.cos(ang) * 122, Math.sin(ang) * 122, e.atk, '#fbbf24', 4, true);
            }
          } else {
            const baseAng = Math.atan2(leadY - ey, leadX - ex);
            for (let k = -1; k <= 1; k++) {
              this.spawnEnemyShot(ex, ey, Math.cos(baseAng + k * 0.2) * 165, Math.sin(baseAng + k * 0.2) * 165, e.atk, '#fde047', 5);
            }
          }
        }
      } else if (arch === 'boss_wood_spirit') {
        e.facing = px > ex ? 1 : -1;
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 3;
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.3 : 1.65;
          if (e.phase === 0 && e.vy === 0) {
            e.vy = -255;
            e.vx = e.facing * 125;
          } else {
            e.vx = e.facing * 24;
            const baseAng = Math.atan2(leadY - ey, leadX - ex);
            for (let k = -2; k <= 2; k++) {
              this.spawnEnemyShot(ex, ey, Math.cos(baseAng + k * 0.24) * 130, Math.sin(baseAng + k * 0.24) * 130, e.atk, k % 2 === 0 ? '#4ade80' : '#f472b6', 4, true);
            }
          }
        } else {
          e.vx *= 0.94;
          if (Math.abs(e.vx) < 16) e.vx = e.facing * 24;
        }
        this.moveGroundEntity(e, edt, room);
      } else if (arch === 'boss_dark') {
        const targetX = room.width / 2 + Math.sin(e.aiTimer * 0.9) * 280;
        const targetY = 120 + Math.cos(e.aiTimer * 2.0) * 42;
        e.facing = px > ex ? 1 : -1;
        e.x += (targetX - ex) * 1.5 * edt;
        e.y += (targetY - ey) * 1.9 * edt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.hp < e.maxHp * 0.5 ? 1.25 : 1.7;
          const baseAng = Math.atan2(leadY - ey, leadX - ex);
          for (let k = -2; k <= 2; k++) {
            this.spawnEnemyShot(ex, ey, Math.cos(baseAng + k * 0.22) * 150, Math.sin(baseAng + k * 0.22) * 150, e.atk, '#a855f7', 5, true);
          }
        }
      } else if (arch === 'boss_star_dragon') {
        const enraged = e.hp < e.maxHp * 0.5;
        const targetX = 480 + Math.sin(e.aiTimer * (enraged ? 0.9 : 0.7)) * 280;
        const targetY = 78 + Math.sin(e.aiTimer * 1.6) * 38;
        e.facing = px > ex ? 1 : -1;
        e.x += (targetX - ex) * 1.5 * edt;
        e.y += (targetY - ey) * 1.9 * edt;

        if (e.attackCooldown <= 0) {
          e.phase = (e.phase + 1) % 3;
          e.attackCooldown = enraged ? 1.15 : 1.65;
          if (e.phase === 0 || e.phase === 1) {
            const baseAng = Math.atan2(leadY - ey, leadX - ex);
            const fan = enraged ? 2 : 1;
            for (let k = -fan; k <= fan; k++) {
              const ang = baseAng + k * 0.22;
              this.spawnEnemyShot(ex, ey + 8, Math.cos(ang) * 148, Math.sin(ang) * 148, e.atk, k === 0 ? '#fbbf24' : '#c084fc', 5, true);
            }
          } else {
            for (let s = -2; s <= 2; s++) {
              this.spawnEnemyShot(ex + s * 45, ey + 14, s * 24, 125, e.atk - 4, '#f472b6', 4.5, true);
            }
          }
        }
      } else {
        // Ground patrol archetypes: slime_hopper, golem_tank, serpent_skimmer, vine_summoner, imp_caster
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * edt);
        const walkSpeed =
          arch === 'golem_tank'
            ? 24
            : arch === 'serpent_skimmer'
            ? 58
            : arch === 'slime_hopper'
            ? 40
            : 44;

        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x + e.w >= e.patrolMaxX) e.facing = -1;
        if (distToPlayer < 145 && e.x > e.patrolMinX + 6 && e.x + e.w < e.patrolMaxX - 6) {
          e.facing = px > ex ? 1 : -1;
        }
        // Ranged casters backstep when player closes in
        if ((arch === 'imp_caster' || arch === 'vine_summoner') && distToPlayer < 58 && e.attackCooldown > 0.3) {
          e.vx = -e.facing * walkSpeed * 0.9;
        } else {
          e.vx = e.facing * walkSpeed;
        }

        // Platform pursuit jump for ground melee/hoppers when Sakura stands higher
        if ((arch === 'golem_tank' || arch === 'slime_hopper') && py < ey - 32 && Math.abs(px - ex) < 110 && e.vy === 0 && Math.random() < 0.03) {
          e.vy = -225;
        }

        if (arch === 'slime_hopper' && e.attackCooldown <= 0 && e.vy === 0) {
          e.vy = -180;
          e.attackCooldown = 1.5;
        }
        if ((arch === 'imp_caster' || arch === 'serpent_skimmer' || arch === 'vine_summoner') && distToPlayer < 210 && e.attackCooldown <= 0) {
          e.attackCooldown = 2.15;
          const ang = Math.atan2(leadY - ey, leadX - ex);
          const color = arch === 'serpent_skimmer' ? '#38bdf8' : arch === 'vine_summoner' ? '#4ade80' : '#fb923c';
          this.spawnEnemyShot(ex, ey, Math.cos(ang) * 132, Math.sin(ang) * 132, e.atk, color);
        }
        this.moveGroundEntity(e, edt, room);
      }

      e.x = Math.max(16, Math.min(room.width - 16 - e.w, e.x));
      e.y = Math.max(16, Math.min(room.height - 32 - e.h, e.y));

      if (
        p.invulnTimer <= 0 &&
        this.rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, e.x + 2, e.y + 2, e.w - 4, e.h - 4)
      ) {
        this.damagePlayer(e.atk, ex < px ? 1 : -1);
      }
    }
  }

  private spawnEnemyShot(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    color: string,
    radius = 3.5,
    dragonOrb = false
  ) {
    const speedScale = 1 + Math.min(8, this.defeatedBosses.size) * 0.038;
    this.projectiles.push({
      fromPlayer: false,
      kind: dragonOrb ? 'dragon_orb' : 'enemy_shot',
      x,
      y,
      vx: vx * speedScale,
      vy: vy * speedScale,
      radius,
      damage,
      life: 2.5,
      maxLife: 2.5,
      color,
    });
  }

  private hasFloorAhead(e: ActiveEnemy, room: RoomDefinition): boolean {
    const checkX = e.facing > 0 ? e.x + e.w + 4 : e.x - 4;
    const footY = e.y + e.h + 4;
    for (const plat of room.platforms) {
      if (checkX >= plat.x && checkX <= plat.x + plat.w && footY >= plat.y && footY <= plat.y + 12) {
        return true;
      }
    }
    return false;
  }

  private moveGroundEntity(e: ActiveEnemy, dt: number, room: RoomDefinition) {
    // Ledge safety check while grounded so patrolling monsters don't blindly walk off drops
    if (e.vy === 0 && e.chargeTimer <= 0 && Math.abs(e.vx) > 1 && !this.hasFloorAhead(e, room)) {
      e.facing = e.facing > 0 ? -1 : 1;
      e.vx = -e.vx;
    }

    e.x += e.vx * dt;
    const prevBottom = e.y + e.h;
    e.y += e.vy * dt;
    for (const plat of room.platforms) {
      if (plat.oneWay) {
        if (
          e.vy >= 0 &&
          prevBottom <= plat.y + 8 &&
          this.rectsOverlap(e.x, e.y, e.w, e.h, plat.x, plat.y, plat.w, plat.h)
        ) {
          e.y = plat.y - e.h;
          e.vy = 0;
        }
      } else if (this.rectsOverlap(e.x, e.y, e.w, e.h, plat.x, plat.y, plat.w, plat.h)) {
        if (e.vy > 0) {
          e.y = plat.y - e.h;
          e.vy = 0;
        }
      }
    }
  }

  private damageEnemy(e: ActiveEnemy, amount: number, knockbackX: number) {
    if (e.invulnTimer > 0) return;
    const deck = this.getCurrentDeck();
    let finalAmount = amount;
    let isCrit = false;

    const arch = ENEMY_META[e.type].archetype;
    // Armored tank enemies raise frontal guard stance temporarily against hits from their front
    const hitFromFront = knockbackX !== 0 && Math.sign(knockbackX) !== e.facing;
    if (e.shieldTimer > 0 && hitFromFront && e.chillTimer <= 0 && e.sleepTimer <= 0) {
      finalAmount = Math.max(2, Math.round(finalAmount * 0.5));
      this.floatingTexts.push({ text: 'GUARD!', x: e.x + e.w / 2, y: e.y - 10, vy: -22, color: '#94a3b8', life: 0.55 });
    }

    if (e.chillTimer > 0) {
      finalAmount = Math.round(finalAmount * 1.15);
    }
    if (deck.enchant === 'light') {
      const lv = this.getCardLevel('light');
      if (Math.random() < 0.25 + (lv - 1) * 0.04) {
        finalAmount = Math.round(finalAmount * 2.0);
        isCrit = true;
      }
    }

    if (deck.enchant === 'dark') {
      const dlv = this.getCardLevel('dark');
      this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + 2 + dlv);
    }

    e.hp -= finalAmount;
    e.hitFlash = 0.14;
    e.invulnTimer = 0.11;
    e.sleepTimer = 0; // Wakes up if hit
    if (!e.isBoss && e.lockTimer <= 0) {
      e.x += knockbackX * 0.06;
    }

    if (e.hp > 0) {
      if ((arch === 'golem_tank' || arch === 'boss_blade_armor') && e.shieldTimer <= 0 && e.chillTimer <= 0) {
        e.shieldTimer = 1.05;
      } else if (arch === 'stealth_ambusher' && e.windupTimer <= 0) {
        e.stealthTimer = 0.4;
        e.windupTimer = 0.26;
      }
    }

    this.hitstopTimer = e.hp <= 0 ? 0.05 : isCrit ? 0.035 : 0.022;
    this.camera.shake = Math.max(this.camera.shake, e.hp <= 0 ? 3.5 : isCrit ? 2.5 : 1.5);
    sound.hit();

    this.floatingTexts.push({
      text: isCrit ? `${finalAmount}!` : `${finalAmount}`,
      x: e.x + e.w / 2,
      y: e.y - 4,
      vy: -34,
      color: isCrit ? '#fef08a' : '#ffffff',
      life: 0.6,
    });
    this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, isCrit ? '#fde047' : '#fda4af', 9, 95);
    this.shockwaves.push({
      x: e.x + e.w / 2,
      y: e.y + e.h / 2,
      r: 3,
      maxR: isCrit ? 24 : 18,
      color: isCrit ? '#fef08a' : '#fbcfe8',
      life: 0.18,
      maxLife: 0.18,
      lineWidth: 2,
    });

    if (e.hp <= 0) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: ActiveEnemy) {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const meta = ENEMY_META[e.type];
    this.stats.kills++;
    const deck = this.getCurrentDeck();
    const expMult = deck.enchant === 'dream' ? 1.4 : 1.0;
    this.gainExp(Math.round(meta.exp * expMult));

    if (deck.enchant === 'sweet') {
      const slv = this.getCardLevel('sweet');
      this.stats.hp = Math.min(this.getEffectiveMaxHp(), this.stats.hp + 2 + slv);
    }

    const ecx = e.x + e.w / 2;
    const ecy = e.y + e.h / 2;
    this.spawnBurst(ecx, ecy, '#f472b6', e.isBoss ? 36 : 16, 125);
    this.spawnBurst(ecx, ecy, '#fde047', e.isBoss ? 24 : 10, 105);
    this.shockwaves.push({
      x: ecx,
      y: ecy,
      r: 4,
      maxR: e.isBoss ? 72 : 30,
      color: e.isBoss ? '#fde047' : '#f472b6',
      life: e.isBoss ? 0.45 : 0.25,
      maxLife: e.isBoss ? 0.45 : 0.25,
      lineWidth: e.isBoss ? 3 : 2,
    });
    if (e.isBoss) {
      this.screenFlash = { color: '#fff8fb', alpha: 0.55 };
    }

    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    this.pickups.push({
      kind: Math.random() < 0.4 ? 'mp' : 'coin',
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 40,
      vy: -90,
      value: 10,
      life: 8,
    });

    if (deck.enchant === 'create') {
      this.pickups.push({
        kind: Math.random() < 0.5 ? 'hp' : 'mp',
        x: cx + 8,
        y: cy,
        vx: (Math.random() - 0.5) * 55,
        vy: -105,
        value: 14,
        life: 8,
      });
    }

    if (meta.dropCard) {
      const totalCollected = Object.keys(this.collectedCards).length;
      const costume = COSTUMES[this.equippedCostume];
      const charmBonus = (this.shopUpgrades.luck_charm || 0) * 0.05 + (costume?.luckBonus || 0);
      const sweetBonus =
        deck.enchant === 'sweet' ? 0.16 + (this.getCardLevel('sweet') - 1) * 0.03 : 0;
      const chance = totalCollected === 0 ? 1.0 : Math.min(1.0, meta.dropRate + sweetBonus + charmBonus);
      if (Math.random() <= chance) {
        const cdef = CARDS[meta.dropCard];
        this.cardSpirits.push({
          cardId: meta.dropCard,
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 50,
          vy: -110,
          age: 0,
          color: cdef.accentColor,
          isBossDrop: !!e.isBoss,
        });
      }
    }

    if (e.isBoss) {
      this.defeatedBosses.add(e.type);
      this.saveToStorage();
      if (e.type === 'boss_blade_armor') {
        this.floatingTexts.push({
          text: 'SPIRE & DESERT UNSEALED!',
          x: cx,
          y: cy - 20,
          vy: -14,
          color: '#fde047',
          life: 2.0,
        });
      } else if (e.type === 'boss_undine') {
        this.floatingTexts.push({
          text: 'FROZEN CAVERN UNSEALED!',
          x: cx,
          y: cy - 20,
          vy: -14,
          color: '#67e8f9',
          life: 2.0,
        });
      } else if (e.type === 'boss_wood_spirit') {
        this.floatingTexts.push({
          text: 'ILLUSION SHRINE UNSEALED!',
          x: cx,
          y: cy - 20,
          vy: -14,
          color: '#4ade80',
          life: 2.0,
        });
      }
      if (e.type === 'boss_star_dragon' && !this.victoryTriggered) {
        this.victoryTriggered = true;
        setTimeout(() => {
          this.onVictory(this.exportSaveData());
        }, 1600);
      }
    }
  }

  private gainExp(amount: number) {
    this.stats.exp += amount;
    let req = this.getNextLevelExp(this.stats.level);
    while (this.stats.exp >= req) {
      this.stats.exp -= req;
      this.stats.level++;
      this.stats.maxHp += 15;
      this.stats.maxMp += 10;
      this.stats.hp = this.getEffectiveMaxHp();
      this.stats.mp = this.getEffectiveMaxMp();
      req = this.getNextLevelExp(this.stats.level);
      sound.levelUp();
      this.floatingTexts.push({
        text: `LEVEL UP! LV.${this.stats.level}`,
        x: this.player.x + 7,
        y: this.player.y - 14,
        vy: -20,
        color: '#fde047',
        life: 1.5,
      });
      this.spawnBurst(this.player.x + 7, this.player.y + 10, '#fde047', 18, 95);
    }
  }

  private damagePlayer(amount: number, dir: number) {
    if (this.player.invulnTimer > 0) return;
    const deck = this.getCurrentDeck();

    // Evasion checks: The Through Guardian (45%) & The Little Enchant (25%)
    if (
      (this.guardianActive && deck.guardian === 'through' && Math.random() < 0.45) ||
      (deck.enchant === 'little' && Math.random() < 0.25)
    ) {
      this.player.invulnTimer = 0.45;
      this.floatingTexts.push({ text: 'EVADED!', x: this.player.x + 7, y: this.player.y - 8, vy: -24, color: '#a5b4fc', life: 0.7 });
      return;
    }

    const libraDef = deck.enchant === 'libra' ? 4 : 0;
    const silentMult = this.guardianActive && deck.guardian === 'silent' ? 0.7 : 1.0;
    const defReduction = Math.floor((this.stats.level - 1) * 0.8) + libraDef;
    const dmg = Math.max(2, Math.round((amount - defReduction) * silentMult));

    this.stats.hp = Math.max(0, this.stats.hp - dmg);
    this.player.invulnTimer = 0.95;
    this.player.vx = dir * 135;
    this.player.vy = -120;
    this.camera.shake = 4;
    sound.hurt();

    this.floatingTexts.push({
      text: `-${dmg}`,
      x: this.player.x + 7,
      y: this.player.y - 6,
      vy: -28,
      color: '#fb7185',
      life: 0.75,
    });
    this.spawnBurst(this.player.x + 7, this.player.y + 10, '#f43f5e', 8, 70);

    if (this.stats.hp <= 0) {
      // The Return Enchant: Once per room, rewind time and revive with 40% HP!
      if (deck.enchant === 'return' && !this.returnUsedInRoom) {
        this.returnUsedInRoom = true;
        this.stats.hp = Math.round(this.getEffectiveMaxHp() * 0.4);
        this.player.invulnTimer = 1.6;
        this.screenFlash = { color: '#fef08a', alpha: 0.55 };
        sound.sealCard();
        this.floatingTexts.push({
          text: 'THE RETURN: REVIVED!',
          x: this.player.x + 7,
          y: this.player.y - 16,
          vy: -18,
          color: '#fde047',
          life: 1.5,
        });
        return;
      }

      this.paused = true;
      this.onGameOver();
    }
  }

  private breakCandle(c: ActiveCandle) {
    c.broken = true;
    sound.candleBreak();
    this.spawnBurst(c.x + 4, c.y + 6, '#fde047', 7, 55);
    const kind =
      c.dropType === 'random'
        ? Math.random() < 0.5
          ? 'mp'
          : 'hp'
        : c.dropType;
    this.pickups.push({
      kind,
      x: c.x + 4,
      y: c.y + 6,
      vx: (Math.random() - 0.5) * 30,
      vy: -95,
      value: kind === 'hp' ? 18 : kind === 'mp' ? 16 : 15,
      life: 9,
    });
    if (this.getCurrentDeck().enchant === 'create') {
      this.pickups.push({
        kind: 'coin',
        x: c.x + 8,
        y: c.y + 4,
        vx: (Math.random() - 0.5) * 45,
        vy: -105,
        value: 15,
        life: 9,
      });
    }
  }

  private updateProjectiles(dt: number, enemyTimeScale: number, room: RoomDefinition) {
    const p = this.player;

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const stepDt = pr.fromPlayer ? dt : dt * enemyTimeScale;
      pr.life -= stepDt;

      if (pr.homing && pr.fromPlayer && this.enemies.length > 0) {
        let nearest = this.enemies[0];
        let best = Infinity;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x + e.w / 2 - pr.x, e.y + e.h / 2 - pr.y);
          if (d < best) {
            best = d;
            nearest = e;
          }
        }
        const dx = nearest.x + nearest.w / 2 - pr.x;
        const dy = nearest.y + nearest.h / 2 - pr.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const accel = pr.turnRate ?? 520;
        pr.vx += (dx / dist) * accel * stepDt;
        pr.vy += (dy / dist) * accel * stepDt;
        // Clamp velocity for smooth curving Windy ribbons
        if (pr.kind === 'windy') {
          const curSpd = Math.hypot(pr.vx, pr.vy);
          if (curSpd > 265) {
            pr.vx = (pr.vx / curSpd) * 265;
            pr.vy = (pr.vy / curSpd) * 265;
          }
        }
      }

      if (pr.kind === 'burn_zone') {
        if (Math.random() < 0.7) {
          this.particles.push({
            x: pr.x + (Math.random() - 0.5) * pr.radius * 1.4,
            y: pr.y - Math.random() * 4,
            vx: (Math.random() - 0.5) * 14,
            vy: -38 - Math.random() * 25,
            size: 2,
            color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
            life: 0.3,
            maxLife: 0.3,
          });
        }
        if (Math.floor((pr.life + stepDt) * 4) !== Math.floor(pr.life * 4)) {
          pr.hitSet?.clear();
        }
      }

      if (pr.kind === 'cloud' && pr.dropSparksTimer !== undefined) {
        pr.dropSparksTimer -= stepDt;
        if (pr.dropSparksTimer <= 0) {
          pr.dropSparksTimer = 0.25;
          this.projectiles.push({
            fromPlayer: true,
            kind: 'rain',
            x: pr.x,
            y: pr.y + 8,
            vx: 0,
            vy: 230,
            radius: 4.5,
            damage: Math.round(pr.damage * 0.72),
            life: 0.7,
            maxLife: 0.7,
            color: '#fef08a',
          });
        }
      }

      if (pr.boomerang) {
        const elapsed = pr.maxLife - pr.life;
        if (elapsed > 0.35) {
          const tx = p.x + p.w / 2;
          const ty = p.y + p.h / 2;
          const dx = tx - pr.x;
          const dy = ty - pr.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          pr.vx += (dx / dist) * 680 * stepDt;
          pr.vy += (dy / dist) * 680 * stepDt;
          if (elapsed > 0.7 && dist < 16) {
            this.projectiles.splice(i, 1);
            continue;
          }
          if (elapsed > 0.55 && pr.hitSet && pr.hitSet.size > 0 && Math.floor(elapsed * 10) === 6) {
            pr.hitSet.clear();
          }
        }
      }

      pr.x += pr.vx * stepDt;
      pr.y += pr.vy * stepDt;

      if (pr.trail) {
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > (pr.kind === 'windy' ? 12 : 7)) {
          pr.trail.shift();
        }
      }

      if (pr.bouncesLeft && pr.bouncesLeft > 0) {
        if (pr.x < 18 && pr.vx < 0) {
          pr.vx = -pr.vx;
          pr.bouncesLeft--;
          pr.hitSet?.clear();
          this.spawnBurst(pr.x, pr.y, pr.color, 6, 65);
        } else if (pr.x > room.width - 18 && pr.vx > 0) {
          pr.vx = -pr.vx;
          pr.bouncesLeft--;
          pr.hitSet?.clear();
          this.spawnBurst(pr.x, pr.y, pr.color, 6, 65);
        }
      }

      if (pr.pull || pr.lift) {
        for (const e of this.enemies) {
          if (e.isBoss || e.lockTimer > 0) continue;
          const dist = Math.hypot(e.x + e.w / 2 - pr.x, e.y + e.h / 2 - pr.y);
          if (dist < pr.radius + 42) {
            if (pr.pull) {
              e.x += (pr.x - (e.x + e.w / 2)) * 3.5 * stepDt;
            }
            if (pr.lift) {
              e.vy = Math.min(e.vy, -110);
            }
          }
        }
      }

      if (pr.fromPlayer && pr.kind !== 'burn_zone' && Math.random() < 0.7) {
        this.particles.push({
          x: pr.x + (Math.random() - 0.5) * 4,
          y: pr.y + (Math.random() - 0.5) * 4,
          vx: -pr.vx * 0.12 + (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 22,
          size: pr.kind === 'fiery' || pr.kind === 'meteor' ? 3 : 2,
          color: pr.color,
          life: 0.22,
          maxLife: 0.22,
        });
      }

      if (pr.life <= 0 || pr.x < 0 || pr.x > room.width || pr.y < 0 || pr.y > room.height) {
        if (pr.burnOnHit) {
          this.projectiles.push({
            fromPlayer: true,
            kind: 'burn_zone',
            x: Math.max(24, Math.min(room.width - 24, pr.x)),
            y: Math.min(room.height - 34, pr.y + 4),
            vx: 0,
            vy: 0,
            radius: 18,
            damage: Math.max(5, Math.round(pr.damage * 0.38)),
            life: 1.25,
            maxLife: 1.25,
            piercing: true,
            hitSet: new Set(),
            color: '#fb923c',
          });
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromPlayer) {
        // Erase clears enemy shots on contact
        if (pr.eraseShots) {
          for (let ei = this.projectiles.length - 1; ei >= 0; ei--) {
            const ep = this.projectiles[ei];
            if (!ep.fromPlayer && Math.hypot(ep.x - pr.x, ep.y - pr.y) < pr.radius + ep.radius + 6) {
              this.spawnBurst(ep.x, ep.y, '#e2e8f0', 5, 60);
              this.projectiles.splice(ei, 1);
              if (ei < i) i--;
            }
          }
        }

        let remove = false;
        for (const e of this.enemies) {
          if (
            this.rectsOverlap(
              pr.x - pr.radius,
              pr.y - pr.radius,
              pr.radius * 2,
              pr.radius * 2,
              e.x,
              e.y,
              e.w,
              e.h
            )
          ) {
            if (!pr.hitSet?.has(e.id)) {
              pr.hitSet?.add(e.id);
              if (pr.chill) e.chillTimer = Math.max(e.chillTimer, 3.2);
              this.damageEnemy(e, pr.damage, Math.sign(pr.vx) * 60);
              if (pr.burnOnHit) {
                this.projectiles.push({
                  fromPlayer: true,
                  kind: 'burn_zone',
                  x: e.x + e.w / 2,
                  y: e.y + e.h - 2,
                  vx: 0,
                  vy: 0,
                  radius: 18,
                  damage: Math.max(5, Math.round(pr.damage * 0.38)),
                  life: 1.25,
                  maxLife: 1.25,
                  piercing: true,
                  hitSet: new Set(),
                  color: '#fb923c',
                });
              }
              if (!pr.piercing) {
                this.spawnBurst(pr.x, pr.y, pr.color, 12, 95);
                this.shockwaves.push({
                  x: pr.x,
                  y: pr.y,
                  r: 3,
                  maxR: pr.kind === 'meteor' ? 36 : 24,
                  color: pr.color,
                  life: 0.22,
                  maxLife: 0.22,
                  lineWidth: 2,
                });
                remove = true;
                break;
              }
            }
          }
        }
        for (const c of this.candles) {
          if (
            !c.broken &&
            this.rectsOverlap(
              pr.x - pr.radius,
              pr.y - pr.radius,
              pr.radius * 2,
              pr.radius * 2,
              c.x,
              c.y,
              c.w,
              c.h
            )
          ) {
            this.breakCandle(c);
          }
        }
        const cardMap: Partial<Record<Projectile['kind'], CardId>> = {
          fiery: 'fiery',
          windy: 'windy',
          sword: 'sword',
          watery: 'watery',
          arrow: 'arrow',
          shot: 'shot',
          freeze: 'freeze',
          snow: 'snow',
          wave: 'wave',
          sand: 'sand',
          earthy: 'earthy',
          storm: 'storm',
          cloud: 'cloud',
          rain: 'rain',
          erase: 'erase',
          fight: 'fight',
          voice: 'voice',
        };
        for (const bar of this.getActiveBarriers(room)) {
          if (
            this.rectsOverlap(
              pr.x - pr.radius,
              pr.y - pr.radius,
              pr.radius * 2,
              pr.radius * 2,
              bar.x,
              bar.y,
              bar.w,
              bar.h
            )
          ) {
            this.tryBreakBarrier(bar, cardMap[pr.kind]);
            if (!pr.piercing) remove = true;
          }
        }
        if (remove) {
          this.projectiles.splice(i, 1);
        }
      } else {
        if (
          p.invulnTimer <= 0 &&
          this.rectsOverlap(
            pr.x - pr.radius,
            pr.y - pr.radius,
            pr.radius * 2,
            pr.radius * 2,
            p.x + 2,
            p.y + 2,
            p.w - 4,
            p.h - 4
          )
        ) {
          this.damagePlayer(pr.damage, Math.sign(pr.vx) || 1);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updatePickupsAndSpirits(dt: number, room: RoomDefinition) {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;
    const deck = this.getCurrentDeck();
    const magnetRange = deck.enchant === 'glow' ? 92 : 44;
    const effMaxHp = this.getEffectiveMaxHp();
    const effMaxMp = this.getEffectiveMaxMp();

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.vy = Math.min(MAX_FALL, pk.vy + GRAVITY * 0.7 * dt);
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.94;

      for (const plat of room.platforms) {
        if (pk.vy >= 0 && this.rectsOverlap(pk.x - 3, pk.y - 3, 6, 6, plat.x, plat.y, plat.w, plat.h)) {
          pk.y = plat.y - 4;
          pk.vy = 0;
        }
      }

      const dist = Math.hypot(px - pk.x, py - pk.y);
      if (dist < magnetRange) {
        pk.x += ((px - pk.x) / Math.max(1, dist)) * 165 * dt;
        pk.y += ((py - pk.y) / Math.max(1, dist)) * 165 * dt;
      }

      if (dist < 14) {
        sound.pickupOrb();
        if (pk.kind === 'hp') {
          this.stats.hp = Math.min(effMaxHp, this.stats.hp + pk.value);
          this.floatingTexts.push({ text: `+${pk.value} HP`, x: px, y: py - 8, vy: -24, color: '#fb7185', life: 0.65 });
        } else if (pk.kind === 'mp') {
          this.stats.mp = Math.min(effMaxMp, this.stats.mp + pk.value);
          this.floatingTexts.push({ text: `+${pk.value} MP`, x: px, y: py - 8, vy: -24, color: '#38bdf8', life: 0.65 });
        } else {
          this.stats.gold += pk.value;
          this.floatingTexts.push({ text: `+${pk.value}G`, x: px, y: py - 8, vy: -24, color: '#fde047', life: 0.65 });
        }
        this.pickups.splice(i, 1);
        continue;
      }

      if (pk.life <= 0) this.pickups.splice(i, 1);
    }

    for (let i = this.cardSpirits.length - 1; i >= 0; i--) {
      const sp = this.cardSpirits[i];
      sp.age += dt;
      if (sp.age < 0.38) {
        sp.vy += 120 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      } else {
        const dx = px - sp.x;
        const dy = py - sp.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = 220 + sp.age * 160;
        sp.x += (dx / dist) * speed * dt;
        sp.y += (dy / dist) * speed * dt;
      }

      if (Math.random() < 0.65) {
        this.particles.push({
          x: sp.x,
          y: sp.y,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          size: 2,
          color: sp.color,
          life: 0.32,
          maxLife: 0.32,
        });
      }

      if (sp.age > 0.25 && Math.hypot(px - sp.x, py - sp.y) < 16) {
        this.sealCard(sp.cardId, !!sp.isBossDrop);
        this.cardSpirits.splice(i, 1);
      }
    }
  }

  private sealCard(cardId: CardId, isBossDrop = false) {
    const prevLv = this.collectedCards[cardId] || 0;
    const isNew = prevLv === 0;
    const gain = isBossDrop ? 3 : 1;
    const newLv = Math.min(MAX_CARD_LEVEL, prevLv + gain);
    const isMaxed = prevLv < MAX_CARD_LEVEL && newLv >= MAX_CARD_LEVEL;
    this.collectedCards[cardId] = newLv;

    const def = CARDS[cardId];
    const deck = this.getCurrentDeck();
    if (def.type === 'bullet') {
      if (!deck.bullet1) {
        deck.bullet1 = cardId;
      } else if (!deck.bullet2 && deck.bullet1 !== cardId) {
        deck.bullet2 = cardId;
      }
    } else if (def.type === 'guardian' && !deck.guardian) {
      deck.guardian = cardId;
    } else if (def.type === 'enchant' && !deck.enchant) {
      deck.enchant = cardId;
    }

    sound.sealCard();
    this.player.sealCircleTimer = 1.05;
    this.screenFlash = { color: def.accentColor, alpha: isMaxed ? 0.45 : 0.28 };
    this.spawnBurst(this.player.x + 7, this.player.y + 10, def.accentColor, 26, 115);
    this.spawnBurst(this.player.x + 7, this.player.y + 10, '#fde047', 16, 95);
    this.shockwaves.push({
      x: this.player.x + 7,
      y: this.player.y + 11,
      r: 4,
      maxR: isMaxed ? 64 : 48,
      color: '#fde047',
      life: 0.45,
      maxLife: 0.45,
      lineWidth: 2.5,
    });
    this.floatingTexts.push({
      text: isMaxed
        ? `SPIRIT AWAKENED: ${def.name.toUpperCase()}!`
        : isNew
        ? `SEALED: ${def.name.toUpperCase()}!`
        : `${def.name.toUpperCase()} LV.${newLv}!`,
      x: this.player.x + 7,
      y: this.player.y - 16,
      vy: -16,
      color: '#fde047',
      life: 1.7,
    });

    this.recentSeal = {
      cardId,
      newLevel: newLv,
      isNew,
      isMaxed,
      timestamp: Date.now(),
    };
    this.recentSealTimer = 4.5;
    this.saveToStorage();
    this.emitHud();
  }

  private updateParticles(dt: number) {
    if (this.screenFlash.alpha > 0) {
      this.screenFlash.alpha = Math.max(0, this.screenFlash.alpha - dt * 1.6);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - Math.max(0, sw.life) / sw.maxLife;
      sw.r = sw.maxR * (1 - Math.pow(1 - prog, 2));
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += (pt.gravity ?? 0) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.afterImages.length - 1; i >= 0; i--) {
      this.afterImages[i].life -= dt;
      if (this.afterImages[i].life <= 0) this.afterImages.splice(i, 1);
    }

    for (const pet of this.ambientPetals) {
      pet.phase += dt * 3;
      pet.x += (pet.vx + Math.sin(pet.phase) * 8) * dt;
      pet.y += pet.vy * dt;
      if (pet.x < -10) pet.x = VIEW_W + 10;
      if (pet.y > VIEW_H + 10) {
        pet.y = -10;
        pet.x = Math.random() * VIEW_W;
      }
    }
  }

  private checkRoomExits(room: RoomDefinition) {
    const p = this.player;
    const collectedCount = Object.keys(this.collectedCards).length;
    for (const ex of room.exits) {
      if (this.rectsOverlap(p.x, p.y, p.w, p.h, ex.x, ex.y, ex.w, ex.h)) {
        const targetRoom = ROOMS[ex.targetRoomId];
        const guardianLock = targetRoom?.bossTrigger
          ? getGuardianLockReason(targetRoom.bossTrigger, this.defeatedBosses, collectedCount)
          : null;

        let blockMsg: string | null = guardianLock;
        if (!blockMsg && ex.requiresBossDefeated && !this.defeatedBosses.has(ex.requiresBossDefeated)) {
          blockMsg = `DEFEAT ${ENEMY_META[ex.requiresBossDefeated].name.toUpperCase()} FIRST`;
        } else if (!blockMsg && ex.requiresGuardians && this.defeatedBosses.size < ex.requiresGuardians) {
          blockMsg = `SEAL ${ex.requiresGuardians} GUARDIANS (${this.defeatedBosses.size}/${ex.requiresGuardians})`;
        } else if (!blockMsg && ex.requiresAllCards && collectedCount < CARD_LIST.length) {
          blockMsg = `NEED ALL ${CARD_LIST.length} CARDS (${collectedCount}/${CARD_LIST.length})`;
        }

        if (blockMsg) {
          if (p.vy < 0) p.vy = 22;
          if (p.vx < 0 && ex.direction === 'left') p.vx = 48;
          if (p.vx > 0 && ex.direction === 'right') p.vx = -48;
          if (this.shrineHealCooldown <= 0) {
            this.shrineHealCooldown = 1.25;
            this.floatingTexts.push({
              text: blockMsg,
              x: Math.max(88, Math.min(room.width - 88, p.x + 7)),
              y: Math.max(28, p.y - 12),
              vy: -12,
              color: '#fde047',
              life: 1.45,
            });
          }
          return;
        }
        this.loadRoom(ex.targetRoomId, ex.spawnX, ex.spawnY);
        return;
      }
    }
  }

  private updateCamera(room: RoomDefinition, snap: boolean) {
    const targetX = Math.max(0, Math.min(room.width - VIEW_W, this.player.x + this.player.w / 2 - VIEW_W / 2));
    const targetY = Math.max(0, Math.min(room.height - VIEW_H, this.player.y + this.player.h / 2 - VIEW_H / 2));
    if (snap) {
      this.camera.x = targetX;
      this.camera.y = targetY;
    } else {
      this.camera.x += (targetX - this.camera.x) * 0.14;
      this.camera.y += (targetY - this.camera.y) * 0.14;
    }
    this.camera.shake = Math.max(0, this.camera.shake * 0.86 - 0.05);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() < 0.5 ? 2 : 3,
        color,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        gravity: 90,
      });
    }
  }

  private rectsOverlap(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  public emitHud() {
    const room = ROOMS[this.roomId];
    const boss = this.enemies.find((e) => e.isBoss);
    const effMaxHp = this.getEffectiveMaxHp();
    const effMaxMp = this.getEffectiveMaxMp();
    this.onHudUpdate({
      hp: Math.min(effMaxHp, Math.ceil(this.stats.hp)),
      maxHp: effMaxHp,
      mp: Math.min(effMaxMp, Math.floor(this.stats.mp)),
      maxMp: effMaxMp,
      level: this.stats.level,
      exp: this.stats.exp,
      nextExp: this.getNextLevelExp(this.stats.level),
      gold: this.stats.gold,
      kills: this.stats.kills,
      roomId: room.id,
      roomName: room.name,
      theme: room.theme,
      activeDeck: this.activeDeck,
      decks: [{ ...this.decks[0] }, { ...this.decks[1] }],
      guardianActive: this.guardianActive,
      collectedCards: { ...this.collectedCards },
      comboCooldown: Number(this.comboCooldown.toFixed(1)),
      harmonyCooldown: Number(this.harmonyCooldown.toFixed(1)),
      discoveredFusions: Array.from(this.discoveredFusions),
      visitedRooms: Array.from(this.visitedRooms),
      discoveredWarps: Array.from(this.discoveredWarps),
      nearWarp: this.isNearWarpMirror(),
      defeatedBosses: Array.from(this.defeatedBosses),
      totalGuardians: 10,
      ownedCostumes: Array.from(this.ownedCostumes),
      equippedCostume: this.equippedCostume,
      ownedWeapons: Array.from(this.ownedWeapons),
      equippedWeapon: this.equippedWeapon,
      shopUpgrades: { ...this.shopUpgrades },
      brokenBarriers: Array.from(this.brokenBarriers),
      activeBoss: boss
        ? {
            name: ENEMY_META[boss.type].name,
            hp: Math.max(0, boss.hp),
            maxHp: boss.maxHp,
          }
        : null,
      recentSeal: this.recentSeal,
      hintBanner: room.hintText || null,
    });
  }

  // ==================== 32-BIT HD RENDERING (960x540 scaled 2x) ====================
  private render() {
    const ctx = this.ctx;
    const room = ROOMS[this.roomId];
    if (!room) return;

    ctx.save();
    ctx.scale(2, 2);

    const shakeX = this.camera.shake > 0.2 ? (Math.random() - 0.5) * this.camera.shake : 0;
    const shakeY = this.camera.shake > 0.2 ? (Math.random() - 0.5) * this.camera.shake : 0;
    const camX = Math.round(this.camera.x + shakeX);
    const camY = Math.round(this.camera.y + shakeY);

    this.renderBackground(ctx, room, camX, camY);

    ctx.save();
    ctx.translate(-camX, -camY);

    if (room.props) {
      this.renderProps(ctx, room.props, room.theme);
    }

    if (room.saveShrine) {
      this.renderSaveShrine(ctx, room.saveShrine.x, room.saveShrine.y);
    }

    if (room.warpMirror) {
      this.renderWarpMirror(ctx, room.warpMirror.x, room.warpMirror.y);
    }

    this.renderExits(ctx, room);
    this.renderPlatforms(ctx, room.platforms, room.theme);
    this.renderBarriers(ctx, room);

    const candleSprite = Math.floor(this.player.animTime * 8) % 2 === 0 ? sprites.candle0 : sprites.candle1;
    for (const c of this.candles) {
      if (!c.broken) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const r = 14 + Math.sin(this.player.animTime * 12 + c.x) * 2.5;
        const cg = ctx.createRadialGradient(c.x + 4, c.y + 3, 1, c.x + 4, c.y + 3, r);
        cg.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
        cg.addColorStop(0.5, 'rgba(251, 146, 60, 0.18)');
        cg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = cg;
        ctx.fillRect(c.x - 12, c.y - 12, 32, 32);
        ctx.restore();
        ctx.drawImage(candleSprite, c.x - 1, c.y - 2, candleSprite.width / 2, candleSprite.height / 2);
      }
    }

    for (const pk of this.pickups) {
      const spr = pk.kind === 'hp' ? sprites.hpOrb : pk.kind === 'mp' ? sprites.mpOrb : sprites.coinOrb;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle =
        pk.kind === 'hp'
          ? 'rgba(244,63,94,0.28)'
          : pk.kind === 'mp'
          ? 'rgba(56,189,248,0.28)'
          : 'rgba(250,204,21,0.28)';
      ctx.beginPath();
      ctx.arc(Math.round(pk.x), Math.round(pk.y), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(spr, Math.round(pk.x - spr.width / 4), Math.round(pk.y - spr.height / 4), spr.width / 2, spr.height / 2);
    }

    for (const sp of this.cardSpirits) {
      ctx.save();
      ctx.translate(Math.round(sp.x), Math.round(sp.y));
      ctx.globalCompositeOperation = 'lighter';
      const pulseR = 11 + Math.sin(sp.age * 18) * 3;
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.rotate(sp.age * 8);
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
      ctx.drawImage(sprites.cardOrb, Math.round(sp.x - sprites.cardOrb.width / 4), Math.round(sp.y - sprites.cardOrb.height / 4), sprites.cardOrb.width / 2, sprites.cardOrb.height / 2);
    }

    for (const e of this.enemies) {
      this.renderEnemy(ctx, e);
    }

    const costumeSprites = sprites.costumes[this.equippedCostume] || sprites.sakura;
    for (const ai of this.afterImages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ai.life * 2.4);
      ctx.globalCompositeOperation = 'lighter';
      const spr = costumeSprites.jump[ai.facing > 0 ? 'right' : 'left'];
      ctx.drawImage(spr, Math.round(ai.x - 4), Math.round(ai.y - 6), spr.width / 2, spr.height / 2);
      ctx.restore();
    }

    this.renderSummonedSpirits(ctx);
    this.renderPlayer(ctx);
    this.renderComboEffects(ctx);
    this.renderProjectiles(ctx);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sw of this.shockwaves) {
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth ?? 2;
      ctx.beginPath();
      ctx.arc(Math.round(sw.x), Math.round(sw.y), Math.max(1, Math.round(sw.r)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life * 2);
      ctx.fillStyle = '#12091c';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    for (const pet of this.ambientPetals) {
      ctx.fillStyle =
        room.theme === 'sanctum'
          ? '#fde047'
          : room.theme === 'undercroft'
          ? '#7dd3fc'
          : room.theme === 'ice'
          ? '#e0f2fe'
          : room.theme === 'desert'
          ? '#fcd34d'
          : room.theme === 'crypt'
          ? '#c084fc'
          : room.theme === 'forest'
          ? '#86efac'
          : '#fbcfe8';
      ctx.globalAlpha = room.theme === 'courtyard' || room.theme === 'forest' || room.theme === 'ice' ? 0.8 : 0.45;
      ctx.fillRect(Math.round(pet.x), Math.round(pet.y), pet.size, pet.size === 3 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    if (this.screenFlash.alpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.screenFlash.alpha;
      ctx.fillStyle = this.screenFlash.color;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }

    ctx.restore();
  }

  private renderBarriers(ctx: CanvasRenderingContext2D, room: RoomDefinition) {
    const t = this.player.animTime;
    const active = this.getActiveBarriers(room);
    for (const b of active) {
      const colorMap: Record<RoomBarrier['kind'], [string, string]> = {
        ice_seal: ['#38bdf8', '#e0f2fe'],
        fire_seal: ['#f97316', '#fde047'],
        stone_seal: ['#d97706', '#fef3c7'],
        illusion_seal: ['#a855f7', '#f5d0fe'],
        time_seal: ['#eab308', '#fef08a'],
      };
      const [col, hi] = colorMap[b.kind];
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.1;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = hi;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

      // Rotating Clow Star Crest inside the barrier
      const cx = Math.round(b.x + b.w / 2);
      const cy = Math.round(b.y + b.h / 2);
      ctx.translate(cx, cy);
      ctx.rotate(t * 1.4);
      const r = Math.max(6, Math.min(13, Math.min(b.w, b.h) * 0.35));
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = (i * 4 * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderSummonedSpirits(ctx: CanvasRenderingContext2D) {
    const t = this.player.animTime;
    for (const sp of this.summonedSpirits) {
      const def = CARDS[sp.cardId];
      const prog = sp.timer / sp.duration;
      const alpha = prog < 0.18 ? prog / 0.18 : prog > 0.78 ? Math.max(0, (1 - prog) / 0.22) : 1;
      const sprMap = sprites.elementSpirits[sp.element] || sprites.spiritAngel;
      const spr = sprMap[sp.facing > 0 ? 'right' : 'left'];
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y + Math.sin(t * 10) * 2);

      ctx.save();
      ctx.globalAlpha = alpha;
      // Clow Summoning Circle behind the Spirit
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(sx, sy);
      ctx.rotate(t * 4.5);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let k = 0; k <= 5; k++) {
        const a = (k * 4 * Math.PI) / 5;
        const rx = Math.cos(a) * 14;
        const ry = Math.sin(a) * 14;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.restore();

      // Spirit Sprite & Kanji Crest
      ctx.drawImage(spr, Math.round(sx - spr.width / 4), Math.round(sy - spr.height / 4), spr.width / 2, spr.height / 2);
      ctx.font = 'bold 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#12091c';
      ctx.fillText(def.kanji, sx + 1, sy - 13);
      ctx.fillStyle = '#fde047';
      ctx.fillText(def.kanji, sx, sy - 14);
      ctx.restore();
    }
  }

  private renderComboEffects(ctx: CanvasRenderingContext2D) {
    const t = this.player.animTime;
    for (const ce of this.comboEffects) {
      const prog = 1 - Math.max(0, ce.life) / ce.maxLife;
      const fade = Math.min(1, ce.life * 3);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade;

      if (ce.style === 'vortex') {
        for (let y = 0; y < 220; y += 8) {
          const sway = Math.sin(t * 22 + y * 0.12) * 11;
          const w = 18 + Math.sin(t * 14 + y * 0.08) * 8;
          ctx.fillStyle = y % 16 === 0 ? ce.accentColor : ce.secondaryColor;
          ctx.fillRect(Math.round(ce.x + sway - w / 2), Math.round(ce.y - y), Math.round(w), 7);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(Math.round(ce.x + sway - 3), Math.round(ce.y - y), 6, 7);
        }
      } else if (ce.style === 'lightning_pillars') {
        const beamXs =
          ce.targets.length > 0
            ? ce.targets.slice(0, 3).map((tg) => tg.x)
            : [ce.x + ce.dir * 55, ce.x + ce.dir * 115, ce.x + ce.dir * 175];
        for (const bx of beamXs) {
          ctx.fillStyle = ce.accentColor;
          ctx.globalAlpha = fade * 0.42;
          ctx.fillRect(Math.round(bx - 16), 0, 32, ce.y);
          ctx.globalAlpha = fade;
          ctx.fillStyle = ce.secondaryColor;
          ctx.fillRect(Math.round(bx - 5 + Math.sin(t * 50) * 3), 0, 10, ce.y);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(bx - 2), 0, 4, ce.y);
        }
      } else if (ce.style === 'blade_barrage' || ce.style === 'mirror_phantoms') {
        for (let tier = -1; tier <= 1; tier++) {
          const px = Math.round(ce.x - ce.dir * 24);
          const py = Math.round(this.player.y + 8 + tier * 24);
          ctx.strokeStyle = ce.secondaryColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py, 6, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = ce.accentColor;
          ctx.beginPath();
          ctx.ellipse(px, py, 3, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (ce.style === 'meteor_nova') {
        const sx = ce.x;
        const sy = Math.max(46, this.player.y - 54);
        const r = 24 + Math.sin(t * 16) * 4;
        ctx.fillStyle = ce.accentColor;
        ctx.globalAlpha = fade * 0.45;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 12; k++) {
          const ang = (k * Math.PI) / 6 + t * 1.4;
          ctx.strokeStyle = k % 2 === 0 ? ce.accentColor : ce.secondaryColor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(ang) * 260, sy + Math.sin(ang) * 260);
          ctx.stroke();
        }
      } else if (ce.style === 'crystal_spires') {
        const grow = Math.min(1, prog * 3);
        for (let k = -3; k <= 3; k++) {
          const mx = ce.x + k * 42;
          const h = Math.round((80 - Math.abs(k) * 8) * grow);
          ctx.fillStyle = k % 2 === 0 ? ce.accentColor : ce.secondaryColor;
          ctx.beginPath();
          ctx.moveTo(mx - 12, ce.y);
          ctx.lineTo(mx, ce.y - h);
          ctx.lineTo(mx + 12, ce.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      } else if (ce.style === 'lunar_beam' || ce.style === 'dream_aurora') {
        const mx = ce.x;
        const my = 38;
        ctx.fillStyle = ce.accentColor;
        ctx.beginPath();
        ctx.arc(mx, my, 24, 0, Math.PI * 2);
        ctx.fill();
        const sweepX = ce.x + Math.sin(prog * Math.PI * 1.5) * 145 * ce.dir;
        ctx.strokeStyle = ce.secondaryColor;
        ctx.globalAlpha = fade * 0.72;
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(sweepX, ce.y + 10);
        ctx.stroke();
      } else if (ce.style === 'sandstorm_quake') {
        const qx = ce.x + ce.dir * 85;
        for (let k = 0; k < 5; k++) {
          const px = qx + (k - 2) * 32;
          const h = Math.round(62 * Math.sin(Math.min(1, prog * 1.8) * Math.PI));
          ctx.fillStyle = k % 2 === 0 ? ce.accentColor : ce.secondaryColor;
          ctx.fillRect(Math.round(px - 8), Math.round(ce.y - h), 16, h);
        }
        ctx.strokeStyle = ce.secondaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(qx, ce.y - 24, 95 * (1 - prog * 0.3), 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ce.style === 'sonic_shatter') {
        const ringR = 30 + prog * 195;
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(ce.x, ce.y - 12, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ce.secondaryColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ce.x, ce.y - 12, ringR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ce.style === 'abyss_orbit' || ce.style === 'aegis_dome') {
        const r = ce.style === 'aegis_dome' ? 68 : 82;
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ce.x, ce.y, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const ang = t * 5 + (k * Math.PI * 2) / 6;
          const ox = ce.x + Math.cos(ang) * r;
          const oy = ce.y + Math.sin(ang) * r;
          ctx.fillStyle = k % 2 === 0 ? ce.accentColor : ce.secondaryColor;
          ctx.beginPath();
          ctx.arc(ox, oy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (ce.style === 'star_rain') {
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ce.x, this.player.y - 28, 36, Math.PI, Math.PI * 2);
        ctx.stroke();
      } else if (ce.style === 'sanctuary_tree') {
        const grow = Math.min(1, prog * 3.5);
        const h = Math.round(92 * grow);
        ctx.fillStyle = '#831843';
        ctx.fillRect(Math.round(ce.x - 10), Math.round(ce.y - h), 20, h);
        ctx.fillStyle = ce.secondaryColor;
        ctx.beginPath();
        ctx.arc(ce.x, ce.y - h, 52 * grow, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ce.x, ce.y - 24, 112 * prog, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ce.style === 'time_orrery' || ce.style === 'chrono_hourglass') {
        const ox = ce.x;
        const oy = this.player.y - 20;
        ctx.translate(ox, oy);
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ce.secondaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(t * 3.2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(70, 0);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -50);
        ctx.stroke();
      } else if (ce.style === 'seraph_wings') {
        ctx.strokeStyle = ce.accentColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.player.x + 7, this.player.y + 11, 28 + Math.sin(t * 25) * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ce.style === 'eclipse_claws') {
        for (const e of this.enemies) {
          const ex = e.x + e.w / 2;
          const ey = e.y + e.h;
          ctx.fillStyle = ce.secondaryColor;
          ctx.beginPath();
          ctx.moveTo(ex - 16, ey + 6);
          ctx.lineTo(ex - 6, ey - 58);
          ctx.lineTo(ex, ey - 10);
          ctx.lineTo(ex + 6, ey - 64);
          ctx.lineTo(ex + 16, ey + 6);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.font = 'bold 11px serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ce.label, ce.x, Math.max(22, this.player.y - 26));

      ctx.restore();
    }
  }

  private renderProps(ctx: CanvasRenderingContext2D, props: RoomProp[], theme: RoomDefinition['theme']) {
    const t = this.player.animTime;
    for (const pr of props) {
      const x = Math.round(pr.x);
      const y = Math.round(pr.y);
      switch (pr.kind) {
        case 'sakura_tree': {
          ctx.fillStyle = '#3b1d2e';
          ctx.fillRect(x - 7, y - 54, 14, 54);
          ctx.fillStyle = '#582c42';
          ctx.fillRect(x - 4, y - 50, 5, 50);
          ctx.fillStyle = '#3b1d2e';
          ctx.fillRect(x - 16, y - 60, 12, 6);
          ctx.fillRect(x + 4, y - 58, 12, 6);
          ctx.fillStyle = '#831843';
          ctx.fillRect(x - 32, y - 90, 64, 34);
          ctx.fillStyle = '#be185d';
          ctx.fillRect(x - 26, y - 98, 52, 26);
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(x - 20, y - 94, 34, 14);
          ctx.fillStyle = '#fbcfe8';
          ctx.fillRect(x - 12, y - 92, 16, 6);
          break;
        }
        case 'lantern': {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x - 6, y - 4, 12, 4);
          ctx.fillRect(x - 3, y - 24, 6, 20);
          ctx.fillRect(x - 7, y - 34, 14, 10);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x - 9, y - 38, 18, 4);
          ctx.fillRect(x - 4, y - 41, 8, 3);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x - 3, y - 31, 6, 6);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const lg = ctx.createRadialGradient(x, y - 28, 2, x, y - 28, 20);
          lg.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
          lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(x, y - 28, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'bookshelf': {
          ctx.fillStyle = '#2d161b';
          ctx.fillRect(x - 22, y - 66, 44, 66);
          ctx.fillStyle = '#4c2529';
          ctx.fillRect(x - 20, y - 64, 40, 62);
          for (let shelf = 0; shelf < 4; shelf++) {
            const sy = y - 60 + shelf * 15;
            ctx.fillStyle = '#1f0e12';
            ctx.fillRect(x - 18, sy, 36, 12);
            const colors = ['#fb7185', '#38bdf8', '#fbbf24', '#c084fc', '#4ade80'];
            for (let b = 0; b < 8; b++) {
              ctx.fillStyle = colors[(b + shelf * 2) % colors.length];
              ctx.fillRect(x - 17 + b * 4.5, sy + (b % 2), 3, 11 - (b % 2));
            }
          }
          break;
        }
        case 'chandelier': {
          ctx.fillStyle = '#475569';
          ctx.fillRect(x - 1, y, 2, 16);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(x - 18, y + 16, 36, 3);
          ctx.fillRect(x - 10, y + 19, 20, 3);
          const offsets = [-16, -6, 6, 16];
          for (const ox of offsets) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x + ox - 1, y + 11, 2, 5);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x + ox - 1, y + 8 + (Math.floor(t * 9 + ox) % 2), 2, 3);
          }
          break;
        }
        case 'arch_pillar': {
          ctx.fillStyle = theme === 'sanctum' ? '#78350f' : theme === 'undercroft' ? '#1e3a5f' : '#2a2042';
          ctx.fillRect(x - 8, y - 160, 16, 160);
          ctx.fillStyle = theme === 'sanctum' ? '#b45309' : theme === 'undercroft' ? '#0284c7' : '#46376b';
          ctx.fillRect(x - 6, y - 160, 4, 160);
          ctx.fillRect(x - 12, y - 10, 24, 10);
          ctx.fillRect(x - 12, y - 164, 24, 8);
          break;
        }
        case 'vine_cluster': {
          ctx.fillStyle = '#166534';
          for (let v = -18; v <= 18; v += 9) {
            const len = 24 + (Math.abs(v) % 18);
            ctx.fillRect(x + v, y, 3, len);
            ctx.fillStyle = '#4ade80';
            ctx.fillRect(x + v + 1, y + len - 6, 3, 4);
            if ((v + 18) % 18 === 0) {
              ctx.fillStyle = '#f472b6';
              ctx.fillRect(x + v, y + len - 12, 3, 3);
            }
            ctx.fillStyle = '#166534';
          }
          break;
        }
        case 'giant_gear': {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 0.55);
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, 32, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
            ctx.fillRect(Math.cos(a) * 34 - 3, Math.sin(a) * 34 - 3, 6, 6);
          }
          ctx.restore();
          break;
        }
        case 'obelisk': {
          ctx.fillStyle = '#1e1b4b';
          ctx.fillRect(x - 10, y - 56, 20, 56);
          ctx.fillStyle = '#4338ca';
          ctx.fillRect(x - 7, y - 52, 14, 48);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x - 2, y - 42, 4, 8);
          ctx.fillRect(x - 4, y - 39, 8, 2);
          break;
        }
        case 'water_pool': {
          const w = pr.w ?? 140;
          ctx.fillStyle = '#0369a1';
          ctx.fillRect(x, y - 3, w, 5);
          ctx.fillStyle = '#38bdf8';
          const shift = Math.floor(t * 20) % 16;
          for (let sx = x + shift; sx < x + w - 8; sx += 16) {
            ctx.fillRect(sx, y - 3, 8, 2);
          }
          break;
        }
        case 'ice_crystal': {
          ctx.fillStyle = '#0e7490';
          ctx.beginPath();
          ctx.moveTo(x - 14, y);
          ctx.lineTo(x, y - 56);
          ctx.lineTo(x + 14, y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#67e8f9';
          ctx.beginPath();
          ctx.moveTo(x - 6, y);
          ctx.lineTo(x, y - 50);
          ctx.lineTo(x + 3, y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(x - 2, y - 42, 2, 22);
          break;
        }
        case 'desert_pillar': {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x - 10, y - 140, 20, 140);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(x - 7, y - 138, 10, 134);
          ctx.fillStyle = '#fcd34d';
          ctx.fillRect(x - 13, y - 10, 26, 10);
          ctx.fillRect(x - 13, y - 144, 26, 8);
          break;
        }
        case 'crypt_statue': {
          ctx.fillStyle = '#1e1b4b';
          ctx.fillRect(x - 11, y - 12, 22, 12);
          ctx.fillStyle = '#312e81';
          ctx.fillRect(x - 8, y - 48, 16, 36);
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(x - 4, y - 42, 2, 2);
          ctx.fillRect(x + 2, y - 42, 2, 2);
          break;
        }
      }
    }
  }

  private renderWarpMirror(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const t = this.player.animTime;
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-16, -4, 32, 4);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-14, -44, 28, 40);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-12, -42, 24, 38);

    const grad = ctx.createLinearGradient(0, -40, 0, -4);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5 + Math.sin(t * 3) * 0.15, '#c084fc');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(-10, -40, 20, 34);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const shimmerY = -36 + (Math.floor(t * 24) % 28);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-9, shimmerY, 18, 3);
    ctx.restore();

    if (this.isNearWarpMirror()) {
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#12091c';
      ctx.fillText('[E] WARP', 1, -51);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('[E] WARP', 0, -52);
    }
    ctx.restore();
  }

  private renderBackground(ctx: CanvasRenderingContext2D, room: RoomDefinition, camX: number, camY: number) {
    const t = this.player.animTime;
    if (room.theme === 'courtyard') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#0c081c');
      grad.addColorStop(0.45, '#1d1436');
      grad.addColorStop(0.85, '#341e4a');
      grad.addColorStop(1, '#4c2559');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      const mx = 368 - Math.round(camX * 0.06);
      const my = 56 - Math.round(camY * 0.04);
      const halo = ctx.createRadialGradient(mx, my, 18, mx, my, 64);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
      halo.addColorStop(0.5, 'rgba(244, 114, 182, 0.10)');
      halo.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 36; i++) {
        const sx = (i * 67 + 15) % VIEW_W;
        const sy = (i * 41 + 10) % 145;
        if (Math.sin(t * 2.5 + i) > -0.25) {
          ctx.fillStyle = i % 3 === 0 ? '#fbcfe8' : i % 3 === 1 ? '#fef9c3' : '#bae6fd';
          ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, 1);
        }
      }

      ctx.fillStyle = '#18102b';
      for (let i = 0; i < 8; i++) {
        const bx = ((i * 92 - Math.round(camX * 0.14)) % (VIEW_W + 100)) - 50;
        const bh = 68 + ((i * 29) % 52);
        ctx.fillRect(bx, VIEW_H - bh - 20, 62, bh + 20);
        ctx.fillRect(bx + 16, VIEW_H - bh - 38, 28, 18);
        ctx.fillStyle = '#24183f';
        ctx.fillRect(bx + 6, VIEW_H - bh - 12, 50, 4);
        ctx.fillStyle = '#18102b';
      }
    } else if (room.theme === 'ice') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#071526');
      grad.addColorStop(0.5, '#0c2c47');
      grad.addColorStop(1, '#124263');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Aurora Borealis ribbons
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.22)' : 'rgba(52, 211, 153, 0.18)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        for (let x = 0; x <= VIEW_W; x += 24) {
          const y = 42 + i * 18 + Math.sin(x * 0.02 + t * 1.4 + i) * 14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#0c2238';
      for (let i = 0; i < 7; i++) {
        const bx = ((i * 86 - Math.round(camX * 0.15)) % (VIEW_W + 90)) - 45;
        ctx.beginPath();
        ctx.moveTo(bx, VIEW_H);
        ctx.lineTo(bx + 42, 110 + (i % 3) * 20);
        ctx.lineTo(bx + 84, VIEW_H);
        ctx.closePath();
        ctx.fill();
      }
    } else if (room.theme === 'desert') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#2a1215');
      grad.addColorStop(0.55, '#592816');
      grad.addColorStop(1, '#854d1e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Eclipse Crimson Sun
      const sx = 350 - Math.round(camX * 0.05);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx, 64, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(sx - 4, 62, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#421d0c';
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 115 - Math.round(camX * 0.16)) % (VIEW_W + 120)) - 60;
        ctx.beginPath();
        ctx.moveTo(bx, VIEW_H);
        ctx.lineTo(bx + 55, 130 + (i % 2) * 20);
        ctx.lineTo(bx + 110, VIEW_H);
        ctx.closePath();
        ctx.fill();
      }
    } else if (room.theme === 'crypt') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#07040e');
      grad.addColorStop(0.6, '#140b24');
      grad.addColorStop(1, '#24123d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.fillStyle = '#0e071a';
      for (let i = 0; i < 7; i++) {
        const ax = ((i * 80 - Math.round(camX * 0.18)) % (VIEW_W + 80)) - 40;
        ctx.fillRect(ax, 20, 26, VIEW_H - 20);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.18)';
        ctx.fillRect(ax + 10, 60, 6, 48);
        ctx.fillStyle = '#0e071a';
      }
    } else if (room.theme === 'cathedral') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#120a21');
      grad.addColorStop(0.6, '#23133b');
      grad.addColorStop(1, '#311a4f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      for (let i = 0; i < 6; i++) {
        const wx = ((i * 110 - Math.round(camX * 0.18)) % (VIEW_W + 110)) - 40;
        ctx.fillStyle = '#150c26';
        ctx.fillRect(wx - 4, 24, 52, 168);
        const wgrad = ctx.createLinearGradient(wx, 28, wx, 188);
        wgrad.addColorStop(0, i % 2 === 0 ? '#be185d' : '#4f46e5');
        wgrad.addColorStop(0.5, '#f472b6');
        wgrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = wgrad;
        ctx.fillRect(wx + 2, 30, 40, 156);
      }
    } else if (room.theme === 'undercroft') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#071422');
      grad.addColorStop(0.5, '#0c2338');
      grad.addColorStop(1, '#12334f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const wy = 40 + i * 36 + Math.sin(t * 2 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(0, wy);
        ctx.lineTo(VIEW_W, wy + Math.cos(t * 1.5 + i) * 10);
        ctx.stroke();
      }
      ctx.restore();
    } else if (room.theme === 'forest') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#081a14');
      grad.addColorStop(0.6, '#102e24');
      grad.addColorStop(1, '#184031');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.fillStyle = '#0c2119';
      for (let i = 0; i < 7; i++) {
        const tx = ((i * 85 - Math.round(camX * 0.16)) % (VIEW_W + 90)) - 30;
        ctx.fillRect(tx, 16, 22, VIEW_H - 16);
      }
    } else if (room.theme === 'clocktower') {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#0f1324');
      grad.addColorStop(0.6, '#1c2440');
      grad.addColorStop(1, '#2a3357');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const gx = ((i * 190 + 90 - Math.round(camX * 0.2)) % (VIEW_W + 180)) - 60;
        const gy = 85 + (i % 2) * 80;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(t * (i % 2 === 0 ? 0.35 : -0.45));
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#140a26');
      grad.addColorStop(0.55, '#2b1347');
      grad.addColorStop(1, '#431a5e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.save();
      ctx.translate(240 - Math.round(camX * 0.05), 115 - Math.round(camY * 0.04));
      ctx.rotate(t * 0.15);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderPlatforms(ctx: CanvasRenderingContext2D, platforms: PlatformRect[], theme: RoomDefinition['theme']) {
    const frameIdx = Math.floor(this.player.animTime * 2.5) % 2;
    const pattern = this.tilePatterns[theme]?.[frameIdx];
    const topTrim =
      theme === 'courtyard'
        ? '#f472b6'
        : theme === 'cathedral'
        ? '#c084fc'
        : theme === 'undercroft'
        ? '#38bdf8'
        : theme === 'ice'
        ? '#67e8f9'
        : theme === 'desert'
        ? '#fcd34d'
        : theme === 'forest'
        ? '#4ade80'
        : theme === 'clocktower'
        ? '#fbbf24'
        : theme === 'crypt'
        ? '#a855f7'
        : '#fde047';

    for (const pl of platforms) {
      if (pl.oneWay) {
        const body =
          pl.kind === 'gold'
            ? '#78350f'
            : pl.kind === 'gear'
            ? '#334155'
            : pl.kind === 'aqua'
            ? '#0c4a6e'
            : pl.kind === 'ice'
            ? '#164e63'
            : pl.kind === 'sand'
            ? '#78350f'
            : pl.kind === 'crypt'
            ? '#2e1065'
            : pl.kind === 'moss'
            ? '#14532d'
            : '#582f28';
        const trim =
          pl.kind === 'gold'
            ? '#fde047'
            : pl.kind === 'gear'
            ? '#fbbf24'
            : pl.kind === 'aqua'
            ? '#38bdf8'
            : pl.kind === 'ice'
            ? '#67e8f9'
            : pl.kind === 'sand'
            ? '#fcd34d'
            : pl.kind === 'crypt'
            ? '#a855f7'
            : pl.kind === 'moss'
            ? '#4ade80'
            : '#f472b6';
        ctx.fillStyle = body;
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = trim;
        ctx.fillRect(pl.x, pl.y, pl.w, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(pl.x, pl.y + 2, pl.w, 1);
        ctx.fillStyle = '#12091c';
        ctx.fillRect(pl.x, pl.y + pl.h - 2, pl.w, 2);
        for (let rx = pl.x + 8; rx < pl.x + pl.w - 6; rx += 20) {
          ctx.fillStyle = '#12091c';
          ctx.fillRect(rx, pl.y + 4, 4, 4);
          ctx.fillStyle = frameIdx === 0 ? trim : '#fef9c3';
          ctx.fillRect(rx + 1, pl.y + 5, 2, 2);
        }
      } else {
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        } else {
          ctx.fillStyle = '#2d2342';
          ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        }
        ctx.fillStyle = topTrim;
        ctx.fillRect(pl.x, pl.y, pl.w, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(pl.x, pl.y + 2, pl.w, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(pl.x, pl.y + 3, pl.w, 2);
        ctx.fillStyle = '#12091c';
        ctx.fillRect(pl.x, pl.y + pl.h - 1, pl.w, 1);
      }
    }
  }

  private renderSaveShrine(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const t = this.player.animTime;
    ctx.save();
    ctx.translate(x, y - 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-16, 0, 32, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-18, 2, 36, 2);

    const bob = Math.sin(t * 3.5) * 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(0, -16 + bob, 2, 0, -16 + bob, 24);
    sg.addColorStop(0, 'rgba(244, 114, 182, 0.5)');
    sg.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, -16 + bob, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -16 + bob, 14, 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2, -21 + bob, 4, 5);
    ctx.restore();
  }

  private renderExits(ctx: CanvasRenderingContext2D, room: RoomDefinition) {
    const pulse = 0.45 + Math.sin(this.player.animTime * 4.5) * 0.2;
    for (const ex of room.exits) {
      const bossLocked = !!(ex.requiresBossDefeated && !this.defeatedBosses.has(ex.requiresBossDefeated));
      const guardLocked = !!(ex.requiresGuardians && this.defeatedBosses.size < ex.requiresGuardians);
      const locked = bossLocked || guardLocked;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = locked ? `rgba(244, 63, 94, ${pulse})` : `rgba(244, 114, 182, ${pulse * 0.7})`;
      ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
      ctx.restore();
      ctx.fillStyle = locked ? '#fb7185' : '#fde047';
      if (ex.direction === 'left' || ex.direction === 'right') {
        const ax = ex.direction === 'left' ? ex.x + 4 : ex.x + ex.w - 7;
        ctx.fillRect(ax, ex.y + ex.h / 2 - 3, 3, 6);
      } else {
        ctx.fillRect(ex.x + ex.w / 2 - 6, ex.y + 4, 12, 2);
      }
      if (guardLocked && ex.requiresGuardians) {
        ctx.font = 'bold 6px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(
          `${this.defeatedBosses.size}/${ex.requiresGuardians}`,
          Math.round(ex.x + ex.w / 2),
          Math.round(ex.y + ex.h / 2 + 10)
        );
      }
    }
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, e: ActiveEnemy) {
    const frames = sprites.enemies[e.type];
    if (!frames) return;
    const frameIdx =
      e.chillTimer > 0 || e.sleepTimer > 0
        ? 0
        : Math.floor(e.aiTimer * 4.5 + e.x * 0.03) % 2;
    const dirSprite = frames[frameIdx];
    const spr = e.facing > 0 ? dirSprite.right : dirSprite.left;
    const drawW = spr.width / 2;
    const drawH = spr.height / 2;
    const drawX = Math.round(e.x + e.w / 2 - drawW / 2);
    const drawY = Math.round(e.y + e.h - drawH);

    // Draw Attack Telegraphs before sprite
    if (e.sniperTarget && e.windupTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(e.x + e.w / 2, e.y + e.h / 2);
      ctx.lineTo(e.sniperTarget.x, e.sniperTarget.y);
      ctx.stroke();
      ctx.restore();
    }
    if (e.pillarTarget && e.windupTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Math.round(e.pillarTarget.x - 10), Math.round(e.pillarTarget.y - 6), 20, 6);
      ctx.restore();
    }

    ctx.save();
    if (e.stealthTimer > 0) {
      ctx.globalAlpha = 0.25;
    }

    if (e.isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle =
        e.type === 'boss_star_dragon'
          ? 'rgba(168, 85, 247, 0.25)'
          : e.type === 'boss_undine' || e.type === 'boss_freeze'
          ? 'rgba(56, 189, 248, 0.25)'
          : e.type === 'boss_chronos' || e.type === 'boss_earthy'
          ? 'rgba(251, 191, 36, 0.25)'
          : e.type === 'boss_wood_spirit'
          ? 'rgba(74, 222, 128, 0.25)'
          : 'rgba(225, 29, 72, 0.25)';
      ctx.beginPath();
      ctx.arc(e.x + e.w / 2, e.y + e.h / 2, 34 + Math.sin(e.aiTimer * 4) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const scale = e.type === 'boss_star_dragon' ? 1.75 : 1.5;
      const bw = Math.round(drawW * scale);
      const bh = Math.round(drawH * scale);
      ctx.drawImage(spr, Math.round(e.x + e.w / 2 - bw / 2), Math.round(e.y + e.h - bh), bw, bh);
    } else {
      ctx.drawImage(spr, drawX, drawY, drawW, drawH);
    }

    // Crystalline Freeze Ice Block Overlay
    if (e.chillTimer > 0) {
      ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
      ctx.fillRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(e.x, e.y, 4, e.h - 2);
    }
    // Tank Frontal Guard Barrier
    if (e.shieldTimer > 0) {
      const gx = e.facing > 0 ? e.x + e.w + 2 : e.x - 5;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(gx, e.y + 2, 3, e.h - 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(gx + 1, e.y + 4, 1, e.h - 8);
    }
    if (e.windupTimer > 0 && ENEMY_META[e.type].archetype === 'charger_knight') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', Math.round(e.x + e.w / 2), Math.round(e.y - 6));
    }
    if (e.lockTimer > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(e.x - 1, e.y - 1, e.w + 2, e.h + 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(Math.round(e.x + e.w / 2 - 3), Math.round(e.y + e.h / 2 - 2), 6, 5);
    }
    if (e.hitFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(e.x - 4, e.y - 4, e.w + 8, e.h + 8);
    }
    ctx.restore();

    if (!e.isBoss && e.hp < e.maxHp) {
      const bw = Math.max(18, e.w);
      const bx = Math.round(e.x + e.w / 2 - bw / 2);
      const by = Math.round(e.y - 6);
      ctx.fillStyle = '#12091c';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(bx, by, Math.round((bw * e.hp) / e.maxHp), 2);
    }
  }

  private renderEnchantEffects(ctx: CanvasRenderingContext2D, enchantId: CardId | null, lv: number) {
    if (!enchantId) return;
    const p = this.player;
    const t = p.animTime;
    const cx = Math.round(p.x + p.w / 2);
    const cy = Math.round(p.y + p.h / 2);
    const isMax = lv >= MAX_CARD_LEVEL;
    const col = CARDS[enchantId]?.accentColor || '#f472b6';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    switch (enchantId) {
      case 'little': {
        // Tiny fluttering pixie wings + rising clover sparkles
        const flap = Math.sin(t * 22) * 3;
        ctx.fillStyle = isMax ? '#bef264' : 'rgba(190, 242, 100, 0.75)';
        ctx.beginPath();
        ctx.ellipse(cx - 8, cy - 3 + flap * 0.4, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.ellipse(cx + 8, cy - 3 + flap * 0.4, 5, 3, 0.4, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < (isMax ? 5 : 3); k++) {
          const ang = t * 4.5 + (k * Math.PI * 2) / (isMax ? 5 : 3);
          const fx = cx + Math.cos(ang) * 14;
          const fy = cy + Math.sin(ang * 2) * 7 - 2;
          ctx.fillStyle = k % 2 === 0 ? '#d9f99d' : '#fef08a';
          ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), 3, 3);
        }
        break;
      }
      case 'big': {
        // Heavy seismic ground ripples + giant golden force gauntlets
        const waveR = ((t * 28) % 24) + 10;
        ctx.strokeStyle = isMax ? '#fb923c' : 'rgba(251, 146, 60, 0.72)';
        ctx.lineWidth = isMax ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, p.y + p.h, waveR, waveR * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (isMax) {
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(cx - 17), Math.round(p.y - 8), 34, p.h + 10);
        }
        break;
      }
      case 'jump': {
        // Bouncing pastel ankle wings + rising spring chevrons
        const bounce = Math.sin(t * 14) * 3;
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.moveTo(cx + side * 6, p.y + p.h - 4);
          ctx.lineTo(cx + side * 15, p.y + p.h - 10 + bounce);
          ctx.lineTo(cx + side * 12, p.y + p.h - 2 + bounce);
          ctx.closePath();
          ctx.fill();
        }
        if (isMax) {
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 1.5;
          const ry = p.y + p.h - ((t * 32) % 26);
          ctx.beginPath();
          ctx.ellipse(cx, ry, 14, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case 'dash': {
        // Swept crimson-cyan speed ribbons trailing behind Sakura
        for (let k = 0; k < (isMax ? 4 : 2); k++) {
          const ly = p.y + 4 + k * 5;
          const wave = Math.sin(t * 18 + k) * 2;
          ctx.strokeStyle = k % 2 === 0 ? '#38bdf8' : '#fde047';
          ctx.lineWidth = isMax ? 2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - p.facing * 5, ly);
          ctx.lineTo(cx - p.facing * (18 + k * 4), ly + wave);
          ctx.stroke();
        }
        break;
      }
      case 'sweet': {
        // Orbiting pastel candies & sakura hearts in gentle figure-8
        const count = isMax ? 4 : 2;
        for (let k = 0; k < count; k++) {
          const ang = t * 2.8 + (k * Math.PI * 2) / count;
          const sx = cx + Math.cos(ang) * 18;
          const sy = cy + Math.sin(ang * 2) * 8;
          ctx.fillStyle = k % 2 === 0 ? '#f472b6' : '#fef08a';
          ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(sx - 1), Math.round(sy - 3), 2, 1);
        }
        break;
      }
      case 'power': {
        // Rising amber-crimson battle flames & sovereign aura plumes
        for (let k = -1; k <= 1; k++) {
          const rise = ((t * 34 + (k + 1) * 9) % 24);
          const fx = cx + k * 8;
          const fy = p.y + p.h - rise;
          ctx.fillStyle = isMax ? '#fde047' : '#f59e0b';
          ctx.fillRect(Math.round(fx - 2), Math.round(fy - 4), 4, 5);
        }
        if (isMax) {
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx - 12, p.y - 6);
          ctx.lineTo(cx, p.y - 14);
          ctx.lineTo(cx + 12, p.y - 6);
          ctx.stroke();
        }
        break;
      }
      case 'glow': {
        // Drifting bioluminescent fireflies in figure-8 lantern arcs
        const bugs = isMax ? 6 : 3;
        for (let k = 0; k < bugs; k++) {
          const ang = t * 2.2 + k * 1.4;
          const fx = cx + Math.sin(ang) * 20;
          const fy = cy + Math.cos(ang * 1.5) * 13;
          ctx.fillStyle = k % 2 === 0 ? '#5eead4' : '#fef08a';
          ctx.fillRect(Math.round(fx - 2), Math.round(fy - 2), 4, 4);
        }
        break;
      }
      case 'light': {
        // Rotating 8-pointed Solar Prism rays behind Sakura
        const rays = isMax ? 8 : 4;
        ctx.save();
        ctx.translate(cx, cy - 2);
        ctx.rotate(t * 1.4);
        ctx.strokeStyle = isMax ? '#fef08a' : 'rgba(254, 240, 138, 0.7)';
        ctx.lineWidth = isMax ? 2 : 1.3;
        for (let k = 0; k < rays; k++) {
          const a = (k * Math.PI * 2) / rays;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * (isMax ? 25 : 19), Math.sin(a) * (isMax ? 25 : 19));
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'dark': {
        // Swirling violet eclipse crescent & dark lightning arcs underfoot
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = isMax ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(cx, p.y + p.h - 2, 16, Math.PI * 0.1 + t * 3, Math.PI * 1.3 + t * 3);
        ctx.stroke();
        if (isMax) {
          ctx.fillStyle = 'rgba(88, 28, 135, 0.55)';
          ctx.beginPath();
          ctx.arc(cx, p.y - 10, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e879f9';
          ctx.stroke();
        }
        break;
      }
      case 'twin': {
        // Flanking twin pastel sprite diamonds bobbing beside both shoulders
        const bob = Math.sin(t * 6) * 3;
        for (const side of [-1, 1]) {
          const tx = cx + side * 15;
          const ty = cy - 4 + (side > 0 ? bob : -bob);
          ctx.fillStyle = '#f9a8d4';
          ctx.beginPath();
          ctx.moveTo(tx, ty - 5);
          ctx.lineTo(tx + 4, ty);
          ctx.lineTo(tx, ty + 5);
          ctx.lineTo(tx - 4, ty);
          ctx.closePath();
          ctx.fill();
          if (isMax) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        break;
      }
      case 'move': {
        // Kinetic slanted speed-chevrons rotating horizontally
        const shift = ((t * 40) % 16) - 8;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        for (const side of [-1, 1]) {
          const kx = cx + side * (12 + Math.abs(shift) * 0.5);
          ctx.beginPath();
          ctx.moveTo(kx - side * 3, cy - 5);
          ctx.lineTo(kx + side * 3, cy);
          ctx.lineTo(kx - side * 3, cy + 5);
          ctx.stroke();
        }
        break;
      }
      case 'libra': {
        // Animated Golden Balance Scales hovering gracefully over Sakura
        const tilt = Math.sin(t * 2.6) * 3;
        const barY = p.y - 10;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 13, barY - tilt);
        ctx.lineTo(cx + 13, barY + tilt);
        ctx.stroke();
        ctx.fillStyle = isMax ? '#fef08a' : '#f59e0b';
        ctx.fillRect(cx - 15, Math.round(barY - tilt + 2), 5, 3);
        ctx.fillRect(cx + 10, Math.round(barY + tilt + 2), 5, 3);
        break;
      }
      case 'return': {
        // Rotating Golden Hourglass triangle glyph behind shoulders
        ctx.save();
        ctx.translate(cx, p.y - 9);
        if (isMax) ctx.rotate(Math.sin(t * 2) * 0.6);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, -6);
        ctx.lineTo(-6, 6);
        ctx.lineTo(6, 6);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'loop': {
        // Flowing figure-8 Infinity Ouroboros ribbon around Sakura
        ctx.strokeStyle = isMax ? '#2dd4bf' : 'rgba(45, 212, 191, 0.78)';
        ctx.lineWidth = isMax ? 2 : 1.5;
        ctx.beginPath();
        for (let s = 0; s <= 20; s++) {
          const a = (s / 20) * Math.PI * 2 + t * 2.5;
          const ix = cx + Math.sin(a) * 18;
          const iy = cy + Math.sin(a * 2) * 6;
          if (s === 0) ctx.moveTo(ix, iy);
          else ctx.lineTo(ix, iy);
        }
        ctx.stroke();
        break;
      }
      case 'change': {
        // Kaleidoscope prism diamonds cycling through rainbow hues
        const hues = ['#f472b6', '#38bdf8', '#fde047', '#a78bfa'];
        const cIdx = Math.floor(t * 4) % hues.length;
        ctx.strokeStyle = hues[cIdx];
        ctx.lineWidth = isMax ? 2 : 1.4;
        for (let k = 0; k < 2; k++) {
          const ang = t * 2 + k * Math.PI;
          const dx = cx + Math.cos(ang) * 17;
          const dy = cy + Math.sin(ang) * 10;
          ctx.strokeRect(Math.round(dx - 3), Math.round(dy - 3), 6, 6);
        }
        break;
      }
      case 'create': {
        // Orbiting Luminous Starlight Grimoire squares & golden rune sparks
        for (let k = 0; k < (isMax ? 3 : 2); k++) {
          const a = t * 2.4 + (k * Math.PI * 2) / (isMax ? 3 : 2);
          const gx = cx + Math.cos(a) * 18;
          const gy = cy - 4 + Math.sin(a) * 10;
          ctx.fillStyle = '#93c5fd';
          ctx.fillRect(Math.round(gx - 3), Math.round(gy - 4), 6, 8);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(Math.round(gx - 1), Math.round(gy - 2), 2, 4);
        }
        break;
      }
      case 'dream': {
        // Drifting pastel dreamcatcher moon crescents & lavender stars
        for (let k = 0; k < (isMax ? 4 : 2); k++) {
          const floatY = ((t * 14 + k * 11) % 28);
          const mx = cx + Math.sin(t * 2 + k * 2) * 15;
          const my = p.y + p.h - floatY;
          ctx.fillStyle = k % 2 === 0 ? '#f0abfc' : '#fde047';
          ctx.fillRect(Math.round(mx - 1), Math.round(my - 1), 3, 3);
        }
        if (isMax) {
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, p.y - 10, 7, 0.3, Math.PI * 1.6);
          ctx.stroke();
        }
        break;
      }
    }

    // Lv.9 MAX Lore Crown Indicator (for ALL maxed Enchants)
    if (isMax) {
      const floatOff = Math.sin(t * 4.5) * 1.5;
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(`★${CARDS[enchantId].kanji} MAX`, cx, Math.round(p.y - 15 + floatOff));
    }

    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const deck = this.getCurrentDeck();
    const isSwordForm = p.swordFormTimer > 0;
    const enchantLv = deck.enchant ? this.getCardLevel(deck.enchant) : 0;

    let frameKey: 'idle0' | 'idle1' | 'run0' | 'run1' | 'run2' | 'jump' | 'attack' = 'idle0';
    if (p.attackTimer > 0) {
      frameKey = 'attack';
    } else if (!p.grounded) {
      frameKey = 'jump';
    } else if (Math.abs(p.vx) > 15) {
      const cycle = Math.floor(p.animTime * 12) % 4;
      frameKey = cycle === 0 ? 'run0' : cycle === 2 ? 'run2' : 'run1';
    } else {
      frameKey = Math.floor(p.animTime * 2.5) % 2 === 0 ? 'idle0' : 'idle1';
    }

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 24) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (this.guardianActive && deck.guardian === 'through') {
      ctx.globalAlpha = 0.58;
    }

    const costumeSet = sprites.costumes[this.equippedCostume] || sprites.sakura;

    // Mirror Twin echoes Sakura's exact costume & pose
    if (this.guardianActive && deck.guardian === 'mirror') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.58;
      const mspr = costumeSet[frameKey][p.facing > 0 ? 'right' : 'left'];
      ctx.drawImage(mspr, Math.round(p.x - p.facing * 16 - 4), Math.round(p.y - 6), mspr.width / 2, mspr.height / 2);
      ctx.restore();
    }

    // Time Guardian Clock Face behind Sakura
    if (this.guardianActive && deck.guardian === 'time') {
      const cx = Math.round(p.x + p.w / 2);
      const cy = Math.round(p.y + p.h / 2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(252, 211, 77, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(p.animTime * 2) * 20, cy + Math.sin(p.animTime * 2) * 20);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(p.animTime * 6) * 14, cy + Math.sin(p.animTime * 6) * 14);
      ctx.stroke();
      ctx.restore();
    }

    if (this.guardianActive && deck.guardian && deck.guardian !== 'fly' && deck.guardian !== 'shield' && deck.guardian !== 'time') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(Math.round(p.x + p.w / 2), Math.round(p.y + p.h / 2));
      ctx.rotate(p.animTime * 2.5);
      ctx.strokeStyle = CARDS[deck.guardian].accentColor;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (p.sealCircleTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(Math.round(p.x + p.w / 2), Math.round(p.y + p.h / 2));
      ctx.rotate(p.animTime * 6);
      ctx.globalAlpha = Math.min(1, p.sealCircleTimer * 1.8);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = (i * 4 * Math.PI) / 5;
        const rx = Math.cos(a) * 18;
        const ry = Math.sin(a) * 18;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (this.guardianActive && deck.guardian === 'fly') {
      const flap = Math.sin(p.animTime * 20) * 4;
      const wx = p.x + p.w / 2 - p.facing * 5;
      const wy = p.y + 8;
      ctx.save();
      ctx.fillStyle = '#fff8fb';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx - p.facing * 16, wy - 9 + flap);
      ctx.lineTo(wx - p.facing * 13, wy - 1 + flap);
      ctx.lineTo(wx - p.facing * 15, wy + 5 + flap);
      ctx.lineTo(wx - p.facing * 7, wy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Bespoke Enchant Card visual animation & Lv.9 MAX lore badge (no plain circle)
    this.renderEnchantEffects(ctx, deck.enchant, enchantLv);

    // Sword Form Crimson-Gold Aura when active
    if (isSwordForm) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, 14, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Physical Scale Lore Transform: The Little shrinks Sakura; The Big enlarges her!
    const sakuraScale =
      deck.enchant === 'little'
        ? enchantLv >= MAX_CARD_LEVEL
          ? 0.62
          : enchantLv >= 5
          ? 0.72
          : 0.8
        : deck.enchant === 'big'
        ? enchantLv >= MAX_CARD_LEVEL
          ? 1.3
          : enchantLv >= 5
          ? 1.2
          : 1.12
        : 1.0;

    const spr = costumeSet[frameKey][p.facing > 0 ? 'right' : 'left'];
    if (sakuraScale !== 1.0) {
      const footX = Math.round(p.x + p.w / 2);
      const footY = Math.round(p.y + p.h);
      ctx.save();
      ctx.translate(footX, footY);
      ctx.scale(sakuraScale, sakuraScale);
      ctx.drawImage(spr, -Math.round(spr.width / 4), -Math.round(spr.height / 2), spr.width / 2, spr.height / 2);
      ctx.restore();
    } else {
      ctx.drawImage(spr, Math.round(p.x - 4), Math.round(p.y - 6), spr.width / 2, spr.height / 2);
    }
    ctx.globalAlpha = 1;

    const wStyle = isSwordForm ? 'sword_card' : (WEAPONS[this.equippedWeapon]?.style ?? 'bonk');

    // Draw equipped weapon held at rest (unless mid-attack)
    if (p.attackTimer <= 0) {
      if (isSwordForm) {
        const hx = Math.round(p.x + p.w / 2 + p.facing * 7);
        const hy = Math.round(p.y + 11);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(p.facing > 0 ? -0.55 : -Math.PI + 0.55);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-2, -4, 4, 8);
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(2, -2, 22, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, -1, 20, 2);
        ctx.restore();
      } else if (wStyle === 'tome_homing') {
        // Floating Clow Grimoire hovering behind Sakura's shoulder
        const bx = Math.round(p.x + p.w / 2 - p.facing * 12);
        const by = Math.round(p.y - 3 + Math.sin(p.animTime * 4) * 2.5);
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-5, -6, 10, 12);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.strokeRect(-5, -6, 10, 12);
        ctx.fillRect(-2, -2, 4, 4);
        ctx.restore();
      } else {
        const hx = Math.round(p.x + p.w / 2 + p.facing * 6);
        const hy = Math.round(p.y + 11);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(p.facing > 0 ? -0.75 : -Math.PI + 0.75);
        if (wStyle === 'bonk') {
          ctx.fillStyle = '#db2777';
          ctx.fillRect(-4, -1, 16, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(10, -3, 5, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(12, -1, 2, 2);
        } else if (wStyle === 'spell_bolt') {
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(-3, -1, 14, 2);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(9, -3, 5, 6);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(10, -5, 2, 10);
        } else if (wStyle === 'parasol_spin') {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-4, -1, 14, 2);
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(9, -4, 7, 8);
          ctx.fillStyle = '#fbcfe8';
          ctx.fillRect(11, -3, 4, 6);
        } else if (wStyle === 'lance_thrust') {
          ctx.fillStyle = '#6366f1';
          ctx.fillRect(-6, -1, 20, 2);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillRect(14, -2.5, 7, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(16, -1, 5, 2);
        } else if (wStyle === 'scythe_boomerang') {
          ctx.fillStyle = '#4c1d95';
          ctx.fillRect(-5, -1, 19, 2);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(12, -6, 4, 8);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(11, -2, 3, 4);
        } else if (wStyle === 'star_bow') {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(4, 0, 7, -1.2, 1.2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(3, -1, 2, 2);
        }
        ctx.restore();
      }
    }

    if (p.attackTimer > 0) {
      const durMap: Record<string, number> = {
        sword_card: 0.24,
        bonk: 0.2,
        spell_bolt: 0.22,
        parasol_spin: 0.26,
        lance_thrust: 0.22,
        tome_homing: 0.24,
        scythe_boomerang: 0.25,
        star_bow: 0.22,
      };
      const dur = durMap[wStyle] ?? 0.2;
      const prog = 1 - p.attackTimer / dur;
      const reachMult = (deck.enchant === 'big' ? 1.45 : 1.0) * (isSwordForm ? 1.65 : 1.0);
      const sx = p.x + p.w / 2 + p.facing * 6;
      const sy = p.y + 10;

      if (wStyle === 'sword_card') {
        const endX = sx + p.facing * 27 * reachMult;
        const endY = sy - 11 + prog * 24;
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + p.facing * 6, sy - 2 + prog * 5);
        ctx.stroke();

        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(sx + p.facing * 4, sy);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx + p.facing * 4, sy);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const startAng = p.facing > 0 ? -1.1 + prog * 0.45 : Math.PI - 0.95 - prog * 0.35;
        const endAng = p.facing > 0 ? 0.95 + prog * 0.35 : Math.PI + 1.1 - prog * 0.45;
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.92)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(sx + p.facing * 3, sy, 27 * reachMult, startAng, endAng);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.98)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx + p.facing * 3, sy, 29 * reachMult, startAng, endAng);
        ctx.stroke();
        ctx.restore();
      } else if (wStyle === 'bonk') {
        // Classic overhead head-bonk smash onto monster heads
        const pivotX = p.x + p.w / 2 + p.facing * 4;
        const pivotY = p.y + 4;
        const ang =
          p.facing > 0
            ? -Math.PI * 0.72 + prog * (Math.PI * 0.85)
            : -Math.PI * 0.28 - prog * (Math.PI * 0.85);
        const tipX = pivotX + Math.cos(ang) * 26 * reachMult;
        const tipY = pivotY + Math.sin(ang) * 26 * reachMult;
        ctx.strokeStyle = '#db2777';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(tipX - 3.5), Math.round(tipY - 3.5), 7, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(tipX - 1.5), Math.round(tipY - 1.5), 3, 3);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const startAng = p.facing > 0 ? -1.8 + prog * 0.6 : Math.PI - 0.55 - prog * 0.45;
        const endAng = p.facing > 0 ? 0.55 + prog * 0.45 : Math.PI + 1.8 - prog * 0.6;
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY + 3, 25 * reachMult, startAng, endAng);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 249, 195, 0.95)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY + 3, 27 * reachMult, startAng, endAng);
        ctx.stroke();
        ctx.restore();
      } else if (wStyle === 'spell_bolt') {
        // Dream Key Wand raised ahead projecting a glowing Clow spell circle
        const wandEndX = sx + p.facing * 18;
        const wandEndY = sy - 5 + Math.sin(prog * Math.PI) * 3;
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(wandEndX, wandEndY);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(wandEndX - 3), Math.round(wandEndY - 3), 6, 6);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(wandEndX + p.facing * 6, wandEndY);
        ctx.rotate(prog * Math.PI * 2);
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.strokeRect(-6, -6, 12, 12);
        ctx.restore();
      } else if (wStyle === 'parasol_spin') {
        // 360° Sakura Parasol blossom whirlwind around Sakura
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const r = 24 * reachMult;
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, prog * Math.PI * 2, prog * Math.PI * 2 + Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251, 207, 232, 0.95)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 4, prog * Math.PI * 2 + Math.PI, prog * Math.PI * 2 + Math.PI * 2.4);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const ang = prog * Math.PI * 4 + (i * Math.PI) / 3;
          ctx.fillStyle = i % 2 === 0 ? '#fbcfe8' : '#fde047';
          ctx.fillRect(Math.round(cx + Math.cos(ang) * r - 2), Math.round(cy + Math.sin(ang) * r - 2), 4, 4);
        }
        ctx.restore();
      } else if (wStyle === 'lance_thrust') {
        // Long horizontal sapphire astral lance pierce
        const lunge = Math.sin(prog * Math.PI) * 14;
        const baseX = p.x + p.w / 2;
        const tipX = baseX + p.facing * (44 * reachMult + lunge);
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(baseX - p.facing * 4, sy);
        ctx.lineTo(tipX, sy);
        ctx.stroke();

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(baseX + p.facing * 12, sy);
        ctx.lineTo(tipX + p.facing * 8, sy);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(baseX + p.facing * 16, sy);
        ctx.lineTo(tipX + p.facing * 10, sy);
        ctx.stroke();
        ctx.restore();
      } else if (wStyle === 'tome_homing') {
        // Open glowing Clow Grimoire overhead emitting golden runes
        const bx = Math.round(p.x + p.w / 2 + p.facing * 10);
        const by = Math.round(p.y - 6);
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-8, -5, 16, 10);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-7, -4, 6, 8);
        ctx.fillRect(1, -4, 6, 8);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.rotate(prog * Math.PI * 2);
        ctx.strokeRect(-11, -11, 22, 22);
        ctx.restore();
      } else if (wStyle === 'scythe_boomerang') {
        // Huge crimson-violet moon scythe cleave
        const reach = 36 * reachMult;
        const ang = p.facing > 0 ? -1.4 + prog * 2.5 : Math.PI + 1.4 - prog * 2.5;
        const tipX = sx + Math.cos(ang) * reach;
        const tipY = sy + Math.sin(ang) * reach;
        ctx.strokeStyle = '#581c87';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const startAng = p.facing > 0 ? -1.35 : Math.PI - 1.15;
        const endAng = p.facing > 0 ? 1.15 : Math.PI + 1.35;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.92)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(sx, sy, reach, startAng, endAng);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, reach + 3, startAng, endAng);
        ctx.stroke();
        ctx.restore();
      } else if (wStyle === 'star_bow') {
        // Radiant drawn golden Starbow + bowstring snap
        const bx = Math.round(p.x + p.w / 2 + p.facing * 10);
        const by = Math.round(p.y + 10);
        ctx.save();
        ctx.translate(bx, by);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 11, p.facing > 0 ? -1.25 : Math.PI - 1.25, p.facing > 0 ? 1.25 : Math.PI + 1.25);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-p.facing * (1 - prog) * 5, 0);
        ctx.lineTo(0, 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (this.guardianActive && (deck.guardian === 'shield' || deck.guardian === 'maze')) {
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      const orbs = deck.guardian === 'maze' ? 4 : 3;
      const orbitR = deck.guardian === 'maze' ? 28 : 24;
      const col = CARDS[deck.guardian].accentColor;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      for (let i = 0; i < orbs; i++) {
        const ang = this.shieldAngle + (i * Math.PI * 2) / orbs;
        const ox = Math.round(cx + Math.cos(ang) * orbitR);
        const oy = Math.round(cy + Math.sin(ang) * orbitR);
        ctx.fillStyle = col;
        ctx.fillRect(ox - 4, oy - 4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - 2, oy - 2, 4, 4);
      }
      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    const t = this.player.animTime;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pr of this.projectiles) {
      const tier = pr.tier ?? 1;

      if (pr.kind === 'windy' && pr.trail && pr.trail.length > 1) {
        // Cardcaptor Sakura flowing jade/emerald Clow ribbon with golden weave & blossom trail
        ctx.save();
        ctx.strokeStyle = tier >= 3 ? '#10b981' : '#34d399';
        ctx.lineWidth = 4 + tier * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k < pr.trail.length; k++) {
          const pt = pr.trail[k];
          const waveY = Math.sin(t * 20 + k * 0.85) * (3 + tier * 0.7);
          if (k === 0) ctx.moveTo(pt.x, pt.y + waveY);
          else ctx.lineTo(pt.x, pt.y + waveY);
        }
        ctx.stroke();
        ctx.strokeStyle = tier >= 2 ? '#fef08a' : '#ecfdf5';
        ctx.lineWidth = tier >= 3 ? 2.5 : 1.5;
        ctx.stroke();
        ctx.restore();
      }

      if (pr.kind === 'fiery' && pr.trail && pr.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = tier >= 3 ? '#f43f5e' : '#fb923c';
        ctx.lineWidth = 3 + tier;
        ctx.beginPath();
        for (let k = 0; k < pr.trail.length; k++) {
          const pt = pr.trail[k];
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(Math.round(pr.x), Math.round(pr.y));

      if (pr.kind === 'windy') {
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.rotate(ang);
        // Winged emerald Clow star tip
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.moveTo(11 + tier, 0);
        ctx.lineTo(-4, -5 - tier * 0.6);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-4, 5 + tier * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -1.5, 6, 3);
        if (tier >= 3) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, 7 + tier, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (pr.kind === 'fiery') {
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.rotate(ang);
        // Crimson Phoenix Flame Crest
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(10 + tier * 1.5, 0);
        ctx.lineTo(-4, -6 - tier);
        ctx.lineTo(-2, -1);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-2, 1);
        ctx.lineTo(-4, 6 + tier);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(1, 0, 3 + tier * 0.6, 0, Math.PI * 2);
        ctx.fill();
        if (tier >= 2) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius + 2, -1.2, 1.2);
          ctx.stroke();
        }
      } else if (pr.kind === 'burn_zone') {
        const flicker = Math.sin(t * 28 + pr.x) * 2;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, 0, pr.radius, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-pr.radius * 0.5, -5 + flicker * 0.5, pr.radius, 4);
      } else if (pr.kind === 'mirror_slash' || pr.kind === 'wave') {
        const dir = pr.vx >= 0 ? 1 : -1;
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4 + tier * 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, dir > 0 ? -1.05 : Math.PI - 1.05, dir > 0 ? 1.05 : Math.PI + 1.05);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius + 1.5, dir > 0 ? -0.8 : Math.PI - 0.8, dir > 0 ? 0.8 : Math.PI + 0.8);
        ctx.stroke();
        if (tier >= 3) {
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(-2, -pr.radius + 2, 4, 4);
          ctx.fillRect(-2, pr.radius - 6, 4, 4);
        }
      } else if (pr.kind === 'watery' || pr.kind === 'storm') {
        const dir = pr.vx >= 0 ? 1 : -1;
        ctx.fillStyle = pr.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dir * 3, 0, pr.radius - 2, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1);
        ctx.stroke();
        if (pr.kind === 'storm' || tier >= 2) {
          ctx.rotate(t * 16);
          ctx.strokeStyle = pr.kind === 'storm' ? '#fde047' : '#bae6fd';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-pr.radius * 0.55, -pr.radius * 0.55, pr.radius * 1.1, pr.radius * 1.1);
        }
      } else if (pr.kind === 'arrow' || pr.kind === 'rain' || pr.kind === 'freeze') {
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.rotate(ang);
        if (pr.kind === 'freeze') {
          // 6-point Snowflake Ice Prism Lance
          ctx.fillStyle = '#67e8f9';
          ctx.beginPath();
          ctx.moveTo(11 + tier, 0);
          ctx.lineTo(0, -5 - tier * 0.6);
          ctx.lineTo(-9, 0);
          ctx.lineTo(0, 5 + tier * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-6, -4);
          ctx.lineTo(6, 4);
          ctx.moveTo(-6, 4);
          ctx.lineTo(6, -4);
          ctx.stroke();
        } else if (pr.kind === 'arrow') {
          // Winged Starlight Feather Arrow
          ctx.fillStyle = pr.color;
          ctx.fillRect(-9, -1.5, 16, 3);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(3, -3.5);
          ctx.lineTo(3, 3.5);
          ctx.closePath();
          ctx.fill();
          if (tier >= 2) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-10, -4, 4, 2);
            ctx.fillRect(-10, 2, 4, 2);
          }
        } else {
          ctx.fillStyle = pr.color;
          ctx.fillRect(-7, -1.5, 14, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(3, -2, 4, 4);
        }
      } else if (pr.kind === 'snow') {
        // Rotating 6-point Clow Snowflake Crystal
        ctx.rotate(t * 7);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-pr.radius, 0);
          ctx.lineTo(pr.radius, 0);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -1.5, 3, 3);
      } else if (pr.kind === 'sword') {
        const dir = pr.vx >= 0 ? 1 : -1;
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4.5 + tier * 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dir * 2, 0, pr.radius - 1, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
        ctx.stroke();
      } else if (pr.kind === 'sand' || pr.kind === 'earthy') {
        if (pr.kind === 'sand') {
          const spin = Math.sin(t * 25) * 4;
          ctx.fillStyle = pr.color;
          ctx.fillRect(-10 + spin * 0.5, -18, 20, 6);
          ctx.fillRect(-7 - spin * 0.5, -12, 14, 10);
          ctx.fillRect(-4, -2, 8, 12);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-2, -14, 4, 18);
        } else {
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.moveTo(-9, 10);
          ctx.lineTo(0, -18 - tier * 2);
          ctx.lineTo(9, 10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = pr.color;
          ctx.fillRect(-3, -12, 6, 18);
          if (tier >= 2) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-1, -10, 2, 6);
          }
        }
      } else if (pr.kind === 'voice' || pr.kind === 'erase') {
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 2.5 + tier * 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        if (tier >= 3) {
          ctx.rotate(t * 5);
          ctx.strokeStyle = '#fde047';
          ctx.strokeRect(-pr.radius * 0.45, -pr.radius * 0.45, pr.radius * 0.9, pr.radius * 0.9);
        }
      } else if (pr.kind === 'fight') {
        const dir = pr.vx >= 0 ? 1 : -1;
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(dir * 2, -4, dir * 6, 8);
      } else if (pr.kind === 'spirit_bolt') {
        // Radiant rotating 4-point Clow magic star / tome rune
        ctx.rotate(t * 10);
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(0, -pr.radius - 2);
        ctx.lineTo(2.5, -2.5);
        ctx.lineTo(pr.radius + 2, 0);
        ctx.lineTo(2.5, 2.5);
        ctx.lineTo(0, pr.radius + 2);
        ctx.lineTo(-2.5, 2.5);
        ctx.lineTo(-pr.radius - 2, 0);
        ctx.lineTo(-2.5, -2.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -1.5, 3, 3);
      } else {
        ctx.fillStyle = pr.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -1, 3, 3);
      }
      ctx.restore();
    }

    for (const bolt of this.lightnings) {
      const midY1 = bolt.y1 + (bolt.y2 - bolt.y1) * 0.33;
      const midY2 = bolt.y1 + (bolt.y2 - bolt.y1) * 0.66;
      const jx1 = bolt.x1 + (Math.random() - 0.5) * 22;
      const jx2 = bolt.x2 + (Math.random() - 0.5) * 22;

      ctx.strokeStyle = bolt.color || '#f59e0b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bolt.x1, bolt.y1);
      ctx.lineTo(jx1, midY1);
      ctx.lineTo(jx2, midY2);
      ctx.lineTo(bolt.x2, bolt.y2);
      ctx.stroke();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bolt.x1, bolt.y1);
      ctx.lineTo(jx1, midY1);
      ctx.lineTo(jx2, midY2);
      ctx.lineTo(bolt.x2, bolt.y2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
