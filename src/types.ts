export type Difficulty = 'Normal' | 'Nightmare' | 'Abyssal';

export interface UpgradesState {
  speedBoostLevel: number;
  batteryLevel: number;
  sanityShieldLevel: number;
  stalkerRadarLevel: number;
  coinMagnetLevel: number;
  reviveArmorLevel: number;
  uvOverdriveLevel: number;
}

export type MultiplayerMode = 'solo' | 'local_split' | 'lan_room';

export type BotIqLevel = 'dumb' | 'normal' | 'smart' | 'big_brain';

export interface BotSquadmateConfig {
  enabled: boolean;
  iq: BotIqLevel;
  name: string;
}

export interface MultiplayerConfig {
  mode: MultiplayerMode;
  playerCount: number; // 1, 2, 3, 4
  roomCode?: string;
  isHost?: boolean;
  botConfig?: BotSquadmateConfig;
}

export interface CustomGameConfig {
  enabled: boolean;
  stalkerCount: number; // 1 to 20 stalkers per floor
  stalkerSpeedMultiplier: number; // 0.5 to 2.0
  infiniteBattery: boolean;
  infiniteSanity: boolean;
  showGuidanceArrows: boolean;
  mapDarkness: 'light' | 'normal' | 'pitch_black';
  enabledEntities?: Record<string, boolean>; // Individual entity toggles
}

export type ItemType =
  | 'flashlight'
  | 'battery'
  | 'lighter'
  | 'sanity_pills'
  | 'motion_tracker'
  | 'xray_goggles'
  | 'sacred_cross'
  | 'incense'
  | 'keycard'
  | 'fuse'
  | 'wrench'
  | 'tape'
  | 'medkit'
  | 'shotgun'
  | 'cyber_deck'
  | 'flare_gun'
  | 'thermal_visor'
  | 'adrenaline_shot'
  | 'emp_grenade'
  | 'uv_flashlight'
  | 'motion_radar'
  | 'tactical_armor'
  | 'electro_taser'
  | 'lockpick';

export type EquipmentSlotType = 'light' | 'tool' | 'ward';

export interface InventoryItem {
  id: string;
  type: ItemType;
  name: string;
  description: string;
  icon: string;
  quantity: number;
  maxQuantity: number;
  equipped?: boolean;
  durability?: number;
  slotCategory?: EquipmentSlotType;
}

export interface EquipmentState {
  light: InventoryItem | null;
  tool: InventoryItem | null;
  ward: InventoryItem | null;
}

export type QuestType =
  | 'find_keycard'
  | 'restore_fuse'
  | 'burn_sigil'
  | 'collect_tapes'
  | 'fix_generator'
  | 'purify_altar'
  | 'fix_steam_valve'
  | 'decode_radio'
  | 'unlock_staircase';

export interface Quest {
  id: string;
  type: QuestType;
  title: string;
  description: string;
  completed: boolean;
  progress: number;
  targetProgress: number;
  itemRequired?: ItemType;
  targetX?: number;
  targetZ?: number;
}

export type MonsterType =
  | 'SILENT_LURKER'      // Floor 1: Pale masked stalker
  | 'OCULUS_CHASER'      // Eye-face humanoid with swirling fiery red tentacles
  | 'INK_SLUDGE'         // Black inky floor sludge lake entity
  | 'BLIND_STALKER'      // Floor 2: Stone gargoyle with purple spikes
  | 'SIGHTLESS_SCREAMER' // Floor 3: Screaming banshee in red robes
  | 'SHADE_OF_DARKNESS'  // Floor 4: Void sphere with spinning red rings
  | 'PULSE_BANSHEE'      // Floor 5: Luminous cyan spirit
  | 'CRAWLING_WRAITH'    // Floor 6: 6-legged arachnid crawler
  | 'MIRAGE_DOPPELGANGER'// Floor 7: Crystalline glass phantom
  | 'PHANTOM_COLLECTOR'  // Floor 8: Hooded reaper with iron cage lantern
  | 'HOLLOW_WARDEN'      // Floor 9: Rusted iron executioner suit with furnace grate
  | 'WEEPING_EXECUTIONER'// Floor 10: Porcelain mannequin with bloody tears
  | 'BLOOD_SIREN'        // Floor 11: Crimson demon with razor horns
  | 'VOID_CRAWLER'       // Floor 12: Multi-jointed obsidian centipede
  | 'OBSCURED_PHANTOM'   // Floor 13: Shadow halo figure
  | 'TORMENTED_MAIDEN'   // Floor 14: Veiled maiden with floating spectral chains
  | 'SOUL_REAPER'        // Floor 15: Skeletal lich with glowing blue scythe
  | 'SHADOW_MIRROR'      // Floor 16: Pitch-black shadow clone with neon eyes
  | 'ABYSSAL_STALKER'    // Floor 17: Deep-sea beast with glowing lure
  | 'DREAD_LURKER'       // Floor 18: Horned shadow demon with golden eyes
  | 'NIGHTMARE_BANSHEE'  // Floor 19: Fiery demon encased in burning embers
  | 'APEX_NIGHTMARE'     // Floor 20: Eldritch horror with 3 eye-orbs and dark crown
  | 'THROWN_INTO_VOID'
  | 'FLICKER_PURSUER'
  | 'WEEPING_ANGEL_LIGHTS'
  | 'FROST_SPECIMEN'      // Floor 23: Frozen specimen with icicles
  | 'ROT_SHADOW'          // Floor 24: Overgrown decay shadow with vine tendrils
  | 'PHANTASM_BELL'       // Floor 25: Ethereal spirit with cathedral bell
  | 'LAVA_GOLIATH'        // Floor 26: Fiery molten lava giant
  | 'CLOCKWORK_WATCHER';  // Floor 27: Haunted mechanical puppet with brass gears

export interface MonsterEntity {
  id: string;
  type: MonsterType;
  name: string;
  x: number;
  z: number;
  y: number;
  speed: number;
  active: boolean;
  opacity: number;
  distanceToPlayer: number;
  state: 'patrol' | 'search' | 'stalking' | 'chasing' | 'frenzy' | 'rushing' | 'frozen' | 'enraged' | 'jumpscare' | 'stunned';
  jumpscareProgress: number;
  patrolTarget?: { x: number; z: number };
  searchTarget?: { x: number; z: number };
  searchTimer?: number;
}

export interface PlayerStats {
  health: number;            // 0 - 100
  sanity: number;            // 0 - 100
  stress: number;            // 0 - 100
  stamina: number;           // 0 - 100
  flashlightOn: boolean;
  flashlightBattery: number; // 0 - 100
  lighterLit: boolean;
  lighterFuel: number;       // 0 - 100
  inDarkness: boolean;
  isCrouching: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  repelAuraActive: boolean;  // From sacred cross / incense
  repelTimeRemaining: number;
  xrayActive?: boolean;       // X-Ray Goggles active state
  xrayCharge?: number;       // X-Ray Goggles remaining battery (0 - 100)
  gracePeriodRemaining?: number; // Safe grace period when entering a floor
  nearestMonsterDist?: number; // Proximity to closest stalker entity
  screenCrackCount?: number; // Screen crack count (0, 1, 2, 3 = broken)
  x: number;
  y: number;
  z: number;
  rotationY: number;
}

export interface FloorData {
  floorNumber: number; // 1 to 20
  name: string;
  theme: 'asylum' | 'industrial' | 'catacombs' | 'bunker' | 'void' | 'blood' | 'blackout' | 'lab';
  surfaceType: 'concrete' | 'metal' | 'dirt' | 'tile' | 'carpet' | 'wood';
  wallColor: string;
  floorColor: string;
  ambientLightColor: string;
  ambientLightIntensity: number;
  gridSize: number;
  quests: Quest[];
  monstersCount: number;
  darknessFactor: number;
  description: string;
}

export interface ShopUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  icon: string;
}

export interface PlayerMetaState {
  credits: number;
  unlockedFloors: number;
  upgrades: Record<string, number>;
  relicsCollectedTotal: number;
  monstersEncountered: string[];
}

export interface InteractiveObject {
  id: string;
  x: number;
  z: number;
  type: 'quest_target' | 'loot_crate' | 'light_switch' | 'elevator' | 'note' | 'fuse_box' | 'altar' | 'steam_valve' | 'secret_lever' | 'secret_wall' | 'sanity_altar' | 'weapon_chest' | 'door' | 'locker' | 'safe' | 'salt_ward' | 'cctv_cam' | 'noise_decoy' | 'core_relic' | 'terminal_substation' | 'decode_radio' | 'fix_generator' | 'clutter';
  label: string;
  interacted: boolean;
  isOpen?: boolean;
  isLocked?: boolean;
  doorAngle?: number;
  safeCode?: string;
  questId?: string;
  itemGiven?: ItemType;
  noteText?: string;
  noteTitle?: string;
  linkedSecretId?: string;
  clutterType?: 'chair' | 'barrel' | 'light' | 'cabinet';
}

export interface LoreNote {
  id: string;
  title: string;
  content: string;
  author: string;
}
