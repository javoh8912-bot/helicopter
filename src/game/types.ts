/**
 * SKYSTRIKE: Aerial Warfare — shared type contracts.
 * Pure data types only; runtime content lives in data.ts.
 */

export type Lang = "en" | "uz" | "ru" | "tr";

export type Screen =
  | "splash"
  | "menu"
  | "zones"
  | "missions"
  | "briefing"
  | "game"
  | "results"
  | "hangar"
  | "upgrade"
  | "shop"
  | "settings"
  | "achievements"
  | "leaderboard"
  | "daily"
  | "docs";

export type ControlMode = "joystick" | "tilt";
export type DifficultyTier = "rookie" | "veteran" | "ace";
export type MissionType = "dogfight" | "assault" | "escort" | "survival" | "bombing" | "boss";
export type SpecialId =
  | "dash"
  | "overdrive"
  | "cloak"
  | "carpet"
  | "salvo"
  | "shockwave"
  | "cluster"
  | "hover"
  | "barrage"
  | "lance";

export interface PaintColors {
  primary: number;
  accent: number;
  glow: number;
}

export interface AircraftDef {
  id: string;
  name: string;
  short: string;
  role: string;
  description: string;
  stats: { speed: number; agility: number; armor: number; firepower: number; special: number };
  specialId: SpecialId;
  specialName: string;
  specialDesc: string;
  priceCoins: number;
  priceGems: number;
  paint: PaintColors[];
  tags: string[];
  silhouette: "light" | "interceptor" | "stealth" | "attack" | "multirole" | "heavy" | "bomber" | "vtol" | "gunship" | "experimental";
}

export interface UpgradeLevels {
  engine: number;
  armor: number;
  guns: number;
  missiles: number;
  special: number;
}

export type UpgradeKey = keyof UpgradeLevels;

export interface OwnedAircraft {
  level: number;
  skin: number;
  upgrades: UpgradeLevels;
}

export interface Settings {
  language: Lang;
  control: ControlMode;
  aimAssist: number; // 0..100
  controlSize: number; // 80..130
  vibration: boolean;
  sfx: boolean;
  music: boolean;
  invertPitch: boolean;
  showFps: boolean;
  reduceEffects: boolean;
}

export interface SaveData {
  version: number;
  callsign: string;
  coins: number;
  gems: number;
  xp: number;
  rank: number;
  owned: Record<string, OwnedAircraft>;
  selected: string;
  stars: Record<string, number>;
  cleared: Record<string, boolean>;
  bestScore: Record<string, number>;
  daily: { lastClaim: string; streak: number };
  achievements: string[];
  skins: Record<string, number[]>;
  stats: {
    totalKills: number;
    missionsWon: number;
    bossesKilled: number;
    totalStars: number;
    distanceKm: number;
    playMinutes: number;
    bestScore: number;
  };
  settings: Settings;
  seenDocs: boolean;
}

export interface ZonePalette {
  zenith: string;
  horizon: string;
  fog: string;
  sun: string;
  water: string;
  ground: string;
  accent: string;
}

export interface ZoneDef {
  id: string;
  index: number;
  name: string;
  tagline: string;
  theme: "ocean" | "desert" | "snow" | "city" | "volcano";
  image: string;
  palette: ZonePalette;
  weather: string;
  hazard: string;
  enemySet: string[];
  bossName: string;
  music: string;
  description: string;
}

export interface MissionReward {
  coins: number;
  gems: number;
}

export interface MissionDef {
  id: string;
  zoneId: string;
  index: number;
  name: string;
  type: MissionType;
  objective: string;
  briefing: string;
  parTime: number;
  count: number;
  tier: DifficultyTier;
  reward: MissionReward;
  firstGems: number;
  bossId?: string;
  bossName?: string;
  isTutorial?: boolean;
}

export interface EnemyTypeDef {
  id: string;
  name: string;
  kind: "air" | "ground" | "sea";
  hp: number;
  speed: number;
  damage: number;
  fireRate: number;
  score: number;
  coins: number;
  radius: number;
  missiles: boolean;
  scale: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  stat: keyof SaveData["stats"];
  target: number;
  coins: number;
  gems: number;
  icon: string;
}

export interface AircraftStats {
  speed: number;
  agility: number;
  armor: number;
  firepower: number;
  special: number;
  maxHealth: number;
  maxArmor: number;
  gunDamage: number;
  missiles: number;
  bombs: number;
  flares: number;
  specialCooldown: number;
  turnRate: number;
  maxSpeed: number;
  acceleration: number;
  fireRate: number;
}

export interface RadarBlip {
  x: number; // -1..1 relative, rotated to heading
  y: number; // -1..1
  kind: "hostile" | "ground" | "ally" | "pickup";
  boss?: boolean;
}

export interface HudState {
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  speed: number;
  altitude: number;
  boost: number;
  heat: number;
  missiles: number;
  maxMissiles: number;
  bombs: number;
  flares: number;
  lock: number;
  locked: boolean;
  targetName: string;
  targetDist: number;
  reticle: { x: number; y: number; visible: boolean };
  objectiveLabel: string;
  objectiveCurrent: number;
  objectiveTarget: number;
  elapsed: number;
  remaining: number | null;
  score: number;
  coins: number;
  kills: number;
  radar: RadarBlip[];
  warning: string;
  radio: string;
  lowHealth: boolean;
  specialReady: boolean;
  specialCooldown: number;
  bossHealth: number | null;
  bossName: string;
  escortHealth: number | null;
  escortMax: number;
  damageFlash: number;
  pickups: number;
  paused: boolean;
}

export interface GameResult {
  win: boolean;
  stars: number;
  score: number;
  kills: number;
  coins: number;
  gems: number;
  time: number;
  missionName: string;
  missionId: string;
  zoneName: string;
  zoneImage: string;
  aircraftId: string;
  objectives: string[];
  firstClear: boolean;
  reason: string;
  bonus: string;
}

export interface GameOptions {
  aircraft: AircraftStats;
  aircraftId: string;
  zone: ZoneDef;
  mission: MissionDef;
  settings: Settings;
  paint: { primary: number; accent: number; glow: number };
  firstClear?: boolean;
  onHud: (hud: HudState) => void;
  onEnd: (result: GameResult) => void;
  onRadio: (msg: string) => void;
}
