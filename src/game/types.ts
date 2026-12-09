export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type CardType = 'bullet' | 'guardian' | 'enchant';

export const MAX_CARD_LEVEL = 9;

export type CardId =
  // 18 Bullet Cards
  | 'fiery'
  | 'windy'
  | 'thunder'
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
  // 17 Guardian Cards
  | 'fly'
  | 'shield'
  | 'mirror'
  | 'mist'
  | 'time'
  | 'wood'
  | 'shadow'
  | 'float'
  | 'sleep'
  | 'illusion'
  | 'silent'
  | 'song'
  | 'flower'
  | 'bubbles'
  | 'maze'
  | 'through'
  | 'lock'
  // 17 Enchant Cards
  | 'jump'
  | 'dash'
  | 'sweet'
  | 'power'
  | 'glow'
  | 'light'
  | 'dark'
  | 'big'
  | 'little'
  | 'twin'
  | 'move'
  | 'libra'
  | 'return'
  | 'loop'
  | 'change'
  | 'create'
  | 'dream';

export type BulletComboStyle =
  | 'vortex'
  | 'lightning_pillars'
  | 'blade_barrage'
  | 'meteor_nova'
  | 'crystal_spires'
  | 'lunar_beam'
  | 'sandstorm_quake'
  | 'sonic_shatter'
  | 'abyss_orbit'
  | 'star_rain';

export type HarmonyComboStyle =
  | 'sanctuary_tree'
  | 'time_orrery'
  | 'seraph_wings'
  | 'eclipse_claws'
  | 'mirror_phantoms'
  | 'aegis_dome'
  | 'dream_aurora'
  | 'chrono_hourglass';

export type ComboId = string;

export type EnemyType =
  | 'ember_imp'
  | 'gale_harpy'
  | 'thunder_bird'
  | 'boss_blade_armor'
  | 'aqua_serpent'
  | 'shadow_archer'
  | 'crimson_marksman'
  | 'frost_banshee'
  | 'glacier_yeti'
  | 'abyssal_siren'
  | 'sand_wraith'
  | 'boss_earthy'
  | 'tempest_drake'
  | 'nimbus_serpent'
  | 'pluvial_spirit'
  | 'void_whisperer'
  | 'brawler_oni'
  | 'choir_phantom'
  | 'shadow_wisp'
  | 'stone_golem'
  | 'mirror_phantom'
  | 'mist_specter'
  | 'clockwork_warden'
  | 'flower_dryad'
  | 'umbral_stalker'
  | 'cloud_sylph'
  | 'hypnos_moth'
  | 'boss_illusion'
  | 'hush_nun'
  | 'muse_banshee'
  | 'sakura_spirit'
  | 'foam_nymph'
  | 'labyrinth_keeper'
  | 'phase_ghost'
  | 'vault_gargoyle'
  | 'spring_slime'
  | 'floating_grimoire'
  | 'sugar_pixie'
  | 'crimson_knight'
  | 'starlight_moth'
  | 'sun_paladin'
  | 'boss_dark'
  | 'titan_armor'
  | 'tiny_sprite'
  | 'gemini_doll'
  | 'kinetic_construct'
  | 'judge_statue'
  | 'hourglass_shade'
  | 'ouroboros_wyrm'
  | 'mimic_puppet'
  | 'astral_scriber'
  | 'boss_dream'
  | 'boss_undine'
  | 'boss_freeze'
  | 'boss_chronos'
  | 'boss_wood_spirit'
  | 'boss_star_dragon';

export type EmblemKind =
  | 'flame'
  | 'wind'
  | 'bolt'
  | 'sword'
  | 'water'
  | 'arrow'
  | 'shot'
  | 'ice'
  | 'snow'
  | 'wave'
  | 'sand'
  | 'earth'
  | 'storm'
  | 'cloud'
  | 'rain'
  | 'erase'
  | 'fight'
  | 'voice'
  | 'wing'
  | 'shield'
  | 'mirror'
  | 'mist'
  | 'time'
  | 'wood'
  | 'shadow'
  | 'float'
  | 'sleep'
  | 'illusion'
  | 'silent'
  | 'song'
  | 'flower'
  | 'bubbles'
  | 'maze'
  | 'through'
  | 'lock'
  | 'leap'
  | 'dash'
  | 'sweet'
  | 'crown'
  | 'glow'
  | 'light'
  | 'dark'
  | 'big'
  | 'little'
  | 'twin'
  | 'move'
  | 'libra'
  | 'return'
  | 'loop'
  | 'change'
  | 'create'
  | 'dream';

export interface CardDefinition {
  id: CardId;
  name: string;
  kanji: string;
  type: CardType;
  mpCost: number;
  description: string;
  effectFormula: string;
  maxedTrait: string;
  droppedBy: EnemyType[];
  sourceLabel: string;
  baseColor: string;
  accentColor: string;
  emblem: EmblemKind;
}

export interface BulletFusionDefinition {
  id: string;
  name: string;
  kanji: string;
  ingredients: [CardId, CardId];
  mpCost: number;
  style: BulletComboStyle;
  description: string;
  accentColor: string;
  secondaryColor: string;
}

export interface HarmonyComboDefinition {
  id: string;
  name: string;
  kanji: string;
  ingredients: [CardId, CardId]; // [guardianId, enchantId]
  mpCost: number;
  style: HarmonyComboStyle;
  description: string;
  accentColor: string;
  secondaryColor: string;
}

export type GuardianBossType =
  | 'boss_blade_armor'
  | 'boss_undine'
  | 'boss_earthy'
  | 'boss_wood_spirit'
  | 'boss_freeze'
  | 'boss_chronos'
  | 'boss_illusion'
  | 'boss_dark'
  | 'boss_dream'
  | 'boss_star_dragon';

export interface GuardianNode {
  bossType: GuardianBossType;
  title: string;
  tier: 1 | 2 | 3 | 4 | 5;
  branchLabel: string;
  cardReward: CardId | null;
  roomId: string;
  prereqs: GuardianBossType[];
  requiresAllCards?: boolean;
}

export interface DeckLoadout {
  bullet1: CardId | null;
  bullet2: CardId | null;
  guardian: CardId | null;
  enchant: CardId | null;
}

export type DeckSlot = keyof DeckLoadout;

export type ZoneTheme =
  | 'courtyard'
  | 'cathedral'
  | 'undercroft'
  | 'ice'
  | 'desert'
  | 'forest'
  | 'clocktower'
  | 'crypt'
  | 'sanctum';

export interface PlatformRect {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  kind?: 'stone' | 'wood' | 'gear' | 'stained' | 'gold' | 'moss' | 'aqua' | 'ice' | 'sand' | 'crypt';
}

export interface RoomBarrier {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ice_seal' | 'fire_seal' | 'stone_seal' | 'illusion_seal' | 'time_seal';
  requiredCards: CardId[];
  hintLabel: string;
}

export interface RoomExit {
  direction: 'left' | 'right' | 'up' | 'down';
  x: number;
  y: number;
  w: number;
  h: number;
  targetRoomId: string;
  spawnX: number;
  spawnY: number;
  requiresBossDefeated?: EnemyType;
  requiresGuardians?: number;
  requiresAllCards?: boolean;
}

export interface EnemySpawn {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  patrolMinX?: number;
  patrolMaxX?: number;
}

export interface CandleSpawn {
  id: string;
  x: number;
  y: number;
  dropType: 'mp' | 'hp' | 'coin' | 'random';
}

export interface RoomProp {
  kind:
    | 'lantern'
    | 'sakura_tree'
    | 'bookshelf'
    | 'chandelier'
    | 'arch_pillar'
    | 'vine_cluster'
    | 'giant_gear'
    | 'obelisk'
    | 'water_pool'
    | 'ice_crystal'
    | 'desert_pillar'
    | 'crypt_statue';
  x: number;
  y: number;
  w?: number;
  h?: number;
}

export interface RoomDefinition {
  id: string;
  name: string;
  theme: ZoneTheme;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  platforms: PlatformRect[];
  exits: RoomExit[];
  barriers?: RoomBarrier[];
  enemies: EnemySpawn[];
  candles: CandleSpawn[];
  props?: RoomProp[];
  saveShrine?: { x: number; y: number };
  warpMirror?: { x: number; y: number };
  bossTrigger?: EnemyType;
  hintText?: string;
}

export type CostumeId =
  | 'pink_battle'
  | 'red_cardcaptor'
  | 'black_cat'
  | 'royal_celestial'
  | 'emerald_forest'
  | 'frost_kimono'
  | 'alice_wonderland'
  | 'sakura_cheongsam'
  | 'angel_seraph'
  | 'thunder_jester'
  | 'stellar_dreamer'
  | 'crimson_valkyrie';

export interface CostumeDefinition {
  id: CostumeId;
  name: string;
  subtitle: string;
  cost: number;
  perkSummary: string;
  swatchColors: [string, string, string];
  atkBonus?: number;
  maxHpBonus?: number;
  maxMpBonus?: number;
  speedBonus?: number;
  luckBonus?: number;
  mpRegenBonus?: number;
}

export type WeaponId =
  | 'star_staff'
  | 'dream_wand'
  | 'sakura_parasol'
  | 'astral_lance'
  | 'clow_grimoire_tome'
  | 'crimson_scythe'
  | 'starlight_bow';

export type WeaponStyle =
  | 'bonk'
  | 'spell_bolt'
  | 'parasol_spin'
  | 'lance_thrust'
  | 'tome_homing'
  | 'scythe_boomerang'
  | 'star_bow';

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  subtitle: string;
  cost: number;
  style: WeaponStyle;
  styleLabel: string;
  perkSummary: string;
  swatchColors: [string, string, string];
  atkBonus?: number;
}

export type ShopItemId =
  | 'hp_tonic'
  | 'mp_tonic'
  | 'hp_tome'
  | 'mp_tome'
  | 'luck_charm'
  | 'star_brooch'
  | 'awakening_seal';

export interface ShopItemDefinition {
  id: ShopItemId;
  name: string;
  description: string;
  cost: number;
  maxPurchases?: number;
}

export interface SaveData {
  level: number;
  exp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  gold: number;
  kills: number;
  roomId: string;
  spawnX: number;
  spawnY: number;
  collectedCards: Partial<Record<CardId, number>>;
  unlockedCombos?: string[];
  equippedCombo?: string | null;
  decks: [DeckLoadout, DeckLoadout];
  activeDeck: 0 | 1;
  visitedRooms: string[];
  discoveredWarps: string[];
  defeatedBosses: EnemyType[];
  ownedCostumes?: CostumeId[];
  equippedCostume?: CostumeId;
  ownedWeapons?: WeaponId[];
  equippedWeapon?: WeaponId;
  shopUpgrades?: Partial<Record<ShopItemId, number>>;
  brokenBarriers?: string[];
  timestamp: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  exp: number;
  nextExp: number;
  gold: number;
  kills: number;
  roomId: string;
  roomName: string;
  theme: ZoneTheme;
  activeDeck: 0 | 1;
  decks: [DeckLoadout, DeckLoadout];
  guardianActive: boolean;
  collectedCards: Partial<Record<CardId, number>>;
  comboCooldown: number;
  harmonyCooldown: number;
  discoveredFusions: string[];
  visitedRooms: string[];
  discoveredWarps: string[];
  nearWarp: boolean;
  defeatedBosses: EnemyType[];
  totalGuardians: number;
  ownedCostumes: CostumeId[];
  equippedCostume: CostumeId;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  shopUpgrades: Partial<Record<ShopItemId, number>>;
  brokenBarriers: string[];
  activeBoss: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
  recentSeal: {
    cardId: CardId;
    newLevel: number;
    isNew: boolean;
    isMaxed: boolean;
    timestamp: number;
  } | null;
  hintBanner: string | null;
}
