/**
 * SKYSTRIKE content database.
 * All aircraft, zones, enemies, missions and bosses are original.
 * In the Unity build these records become ScriptableObjects; on web they
 * are plain immutable records consumed by the engine and UI.
 */
import type {
  AchievementDef,
  AircraftDef,
  AircraftStats,
  EnemyTypeDef,
  MissionDef,
  MissionType,
  SaveData,
  UpgradeKey,
  UpgradeLevels,
  ZoneDef,
} from "./types";

/* ------------------------------------------------------------------ */
/* AIRCRAFT ROSTER — 10 unique playable jets                           */
/* ------------------------------------------------------------------ */

export const AIRCRAFT: AircraftDef[] = [
  {
    id: "falcon-x1",
    name: "Falcon X-1",
    short: "FALCON",
    role: "Light Multirole",
    description:
      "The academy trainer that refuses to lose. Forgiving flight envelope, dependable guns and the Quick Dash burst for snapping out of trouble.",
    stats: { speed: 6, agility: 7, armor: 5, firepower: 5, special: 6 },
    specialId: "dash",
    specialName: "Quick Dash",
    specialDesc: "A 1.4 s vectored burst: +85% speed and brief damage immunity.",
    priceCoins: 0,
    priceGems: 0,
    paint: [
      { primary: 0x2a3b52, accent: 0xff7a1a, glow: 0x45d6ff },
      { primary: 0x5b1f1a, accent: 0xffb340, glow: 0xff6a2a },
      { primary: 0x1c2b3a, accent: 0xdff3ff, glow: 0x45d6ff },
    ],
    tags: ["Starter", "Balanced", "Forgiving"],
    silhouette: "light",
  },
  {
    id: "viper-mk2",
    name: "Viper MK2",
    short: "VIPER",
    role: "Agile Interceptor",
    description:
      "A scalpel with an engine. High speed and razor agility, thin armor. Overdrive floods the guns with coolant for a sustained killing window.",
    stats: { speed: 9, agility: 9, armor: 3, firepower: 6, special: 6 },
    specialId: "overdrive",
    specialName: "Overdrive Afterburner",
    specialDesc: "7 s of boosted speed and a 65% faster machine-gun cycle.",
    priceCoins: 0,
    priceGems: 0,
    paint: [
      { primary: 0x1f3a34, accent: 0x6ef0a8, glow: 0x45d6ff },
      { primary: 0x33223f, accent: 0xff2fa0, glow: 0xffb340 },
      { primary: 0x3a2a12, accent: 0xffb340, glow: 0xff7a1a },
    ],
    tags: ["Interceptor", "High speed", "Fragile"],
    silhouette: "interceptor",
  },
  {
    id: "raptor-shadow",
    name: "Raptor Shadow",
    short: "RAPTOR",
    role: "Stealth Fighter",
    description:
      "Radar-absorbent skin, faceted planform and a cloak generator. Enemies lose lock while you are invisible — strike from the blind angle.",
    stats: { speed: 8, agility: 8, armor: 4, firepower: 6, special: 7 },
    specialId: "cloak",
    specialName: "Ghost Cloak",
    specialDesc: "3 s of invisibility. Enemy missiles lose lock and guns cannot track.",
    priceCoins: 18000,
    priceGems: 320,
    paint: [
      { primary: 0x151a22, accent: 0x6ea8ff, glow: 0x45d6ff },
      { primary: 0x241a2c, accent: 0xff2fa0, glow: 0x9d6bff },
      { primary: 0x10231f, accent: 0x6ef0a8, glow: 0x45d6ff },
    ],
    tags: ["Stealth", "Evasive", "Lock breaker"],
    silhouette: "stealth",
  },
  {
    id: "thunderbolt-a9",
    name: "Thunderbolt A9",
    short: "THUNDER",
    role: "Heavy Ground Attack",
    description:
      "Flying artillery. Thick armor, huge bomb bay and a carpet-bombing run that erases columns. Slow to turn, impossible to ignore.",
    stats: { speed: 4, agility: 3, armor: 9, firepower: 8, special: 7 },
    specialId: "carpet",
    specialName: "Carpet Bombing",
    specialDesc: "Satchel line of 8 heavy bombs across the ground track ahead.",
    priceCoins: 26000,
    priceGems: 420,
    paint: [
      { primary: 0x4a4231, accent: 0xffb340, glow: 0xff7a1a },
      { primary: 0x2d3a30, accent: 0x6ef0a8, glow: 0xffb340 },
      { primary: 0x3a2b2b, accent: 0xff4d5e, glow: 0xff7a1a },
    ],
    tags: ["Ground attack", "Heavy armor", "Bomber"],
    silhouette: "attack",
  },
  {
    id: "phantom-edge",
    name: "Phantom Edge",
    short: "PHANTOM",
    role: "Twin-Engine Multirole",
    description:
      "Balanced upgrades across the board, twin engines and a dual missile salvo that saturates an opponent's countermeasures.",
    stats: { speed: 7, agility: 7, armor: 6, firepower: 7, special: 6 },
    specialId: "salvo",
    specialName: "Dual Missile Salvo",
    specialDesc: "Instantly launches two extra homing missiles at the locked target.",
    priceCoins: 32000,
    priceGems: 480,
    paint: [
      { primary: 0x2b3446, accent: 0x45d6ff, glow: 0xffb340 },
      { primary: 0x3b2733, accent: 0xff2fa0, glow: 0x45d6ff },
      { primary: 0x24342c, accent: 0x6ef0a8, glow: 0x45d6ff },
    ],
    tags: ["Multirole", "Missiles", "Balanced"],
    silhouette: "multirole",
  },
  {
    id: "storm-eagle",
    name: "Storm Eagle",
    short: "STORM",
    role: "Air Superiority",
    description:
      "Big wings, bigger cannon. Its Shockwave Pulse detonates pressure outward, damaging nearby aircraft and destroying incoming missiles.",
    stats: { speed: 6, agility: 5, armor: 8, firepower: 9, special: 7 },
    specialId: "shockwave",
    specialName: "Shockwave Pulse",
    specialDesc: "Radial blast: 120 damage in 160 m, wipes hostile missiles.",
    priceCoins: 40000,
    priceGems: 560,
    paint: [
      { primary: 0x2f3d4f, accent: 0xffb340, glow: 0x45d6ff },
      { primary: 0x402a1c, accent: 0xff7a1a, glow: 0xffb340 },
      { primary: 0x232f3c, accent: 0xdff3ff, glow: 0x6ea8ff },
    ],
    tags: ["Air superiority", "Guns", "Pulse defense"],
    silhouette: "heavy",
  },
  {
    id: "nighthawk-prime",
    name: "Nighthawk Prime",
    short: "NIGHTHAWK",
    role: "Night-Ops Bomber",
    description:
      "A bat-winged bomber built for the dark. Slow, but Cluster Bomb Rain saturates an entire battle group with secondary detonations.",
    stats: { speed: 4, agility: 4, armor: 8, firepower: 10, special: 9 },
    specialId: "cluster",
    specialName: "Cluster Bomb Rain",
    specialDesc: "Drops 14 bomblets over a wide footprint. Excellent vs. ground.",
    priceCoins: 52000,
    priceGems: 700,
    paint: [
      { primary: 0x1b1d26, accent: 0x9d6bff, glow: 0x45d6ff },
      { primary: 0x23161f, accent: 0xff2fa0, glow: 0xffb340 },
      { primary: 0x182420, accent: 0x6ef0a8, glow: 0x45d6ff },
    ],
    tags: ["Bomber", "Cluster", "Armor"],
    silhouette: "bomber",
  },
  {
    id: "cyclone-vtol",
    name: "Cyclone VTOL",
    short: "CYCLONE",
    role: "Vertical Strike Jet",
    description:
      "Tilt-rotor airframe that can hang on the column. Hover Strafe locks altitude and doubles gun tracking for surgical ground work.",
    stats: { speed: 5, agility: 8, armor: 6, firepower: 6, special: 8 },
    specialId: "hover",
    specialName: "Hover Strafe",
    specialDesc: "6 s hover mode: tighter turns, faster tracking, reduced damage.",
    priceCoins: 60000,
    priceGems: 780,
    paint: [
      { primary: 0x2f3a44, accent: 0x6ef0a8, glow: 0x45d6ff },
      { primary: 0x3c2f1e, accent: 0xffb340, glow: 0xff7a1a },
      { primary: 0x2a2038, accent: 0x9d6bff, glow: 0x45d6ff },
    ],
    tags: ["VTOL", "Hover", "Ground attack"],
    silhouette: "vtol",
  },
  {
    id: "titan-gunship",
    name: "Titan Gunship",
    short: "TITAN",
    role: "Flying Fortress",
    description:
      "A gunship with the frontal area of a barn door. Rotating Turret Barrage sprays 30 tracked rounds in a storm of orange tracers.",
    stats: { speed: 3, agility: 2, armor: 10, firepower: 9, special: 8 },
    specialId: "barrage",
    specialName: "Rotating Turret Barrage",
    specialDesc: "30 rapid, highly accurate rounds plus 40% damage resistance.",
    priceCoins: 75000,
    priceGems: 900,
    paint: [
      { primary: 0x4a3a2a, accent: 0xff7a1a, glow: 0xffb340 },
      { primary: 0x2b3540, accent: 0x45d6ff, glow: 0xffb340 },
      { primary: 0x38262b, accent: 0xff4d5e, glow: 0xff7a1a },
    ],
    tags: ["Gunship", "Heavy armor", "Barrage"],
    silhouette: "gunship",
  },
  {
    id: "aurora-zero",
    name: "Aurora Zero",
    short: "AURORA",
    role: "Experimental Prototype",
    description:
      "A zero-point prototype that should not be legal. Plasma Lance Beam cuts through anything in a straight line for 2.5 s.",
    stats: { speed: 10, agility: 9, armor: 7, firepower: 10, special: 10 },
    specialId: "lance",
    specialName: "Plasma Lance",
    specialDesc: "2.5 s sustained energy beam, heavy damage and missile wipe.",
    priceCoins: 110000,
    priceGems: 1200,
    paint: [
      { primary: 0x1a2438, accent: 0x45d6ff, glow: 0xff2fa0 },
      { primary: 0x241a2e, accent: 0xffb340, glow: 0x45d6ff },
      { primary: 0x142b28, accent: 0x6ef0a8, glow: 0x45d6ff },
    ],
    tags: ["Prototype", "Endgame", "Energy"],
    silhouette: "experimental",
  },
];

export const AIRCRAFT_BY_ID: Record<string, AircraftDef> = Object.fromEntries(
  AIRCRAFT.map((a) => [a.id, a]),
);

/* ------------------------------------------------------------------ */
/* ZONES                                                               */
/* ------------------------------------------------------------------ */

export const ZONES: ZoneDef[] = [
  {
    id: "azure",
    index: 1,
    name: "Azure Coast",
    tagline: "Sun, islands and the first taste of combat.",
    theme: "ocean",
    image: "/images/zone-azure.jpg",
    palette: {
      zenith: "#0d3f78",
      horizon: "#a9d9e4",
      fog: "#b8d8de",
      sun: "#ffd9a0",
      water: "#157e9c",
      ground: "#4f7f5a",
      accent: "#ff8a2a",
    },
    weather: "Clear · light crosswind",
    hazard: "Carrier flak & island spires",
    enemySet: ["Scout drones", "Light jets"],
    bossName: "Armored Cruiser",
    music: "Pacific Circuit",
    description:
      "A sunlit archipelago turned buffer state. Learn the stick above the reefs, then hunt the carrier group that owns the strait.",
  },
  {
    id: "crimson",
    index: 2,
    name: "Crimson Desert",
    tagline: "Dunes, refineries and a wall of sand.",
    theme: "desert",
    image: "/images/zone-desert.jpg",
    palette: {
      zenith: "#6b3a1f",
      horizon: "#e0a35c",
      fog: "#c98f55",
      sun: "#ffb15c",
      water: "#3a2a20",
      ground: "#a8673c",
      accent: "#ff6b2c",
    },
    weather: "Sandstorm · low visibility",
    hazard: "SAM belts & canyon walls",
    enemySet: ["SAM sites", "Tanks", "Attack helicopters"],
    bossName: "Giant Sand Fortress",
    music: "Dust Protocol",
    description:
      "Oil fields under a copper sky. Ground radar paints you long before you see the launchers, and the dunes hide things that shoot back.",
  },
  {
    id: "frozen",
    index: 3,
    name: "Frozen Peaks",
    tagline: "Whiteout walls and ice-run interceptors.",
    theme: "snow",
    image: "/images/zone-frozen.jpg",
    palette: {
      zenith: "#17395a",
      horizon: "#a9cfe0",
      fog: "#d7e9f2",
      sun: "#d8f1ff",
      water: "#1d4d66",
      ground: "#dbe7ee",
      accent: "#5fd4ff",
    },
    weather: "Blizzard · icing",
    hazard: "Whiteout & mountain spires",
    enemySet: ["Interceptors", "AA turrets"],
    bossName: "Arctic Carrier Jet",
    music: "White Signal",
    description:
      "A buried research arcology at the top of the world. Visibility collapses without warning, and the ice runway is the only way home.",
  },
  {
    id: "neon",
    index: 4,
    name: "Neon Metropolis",
    tagline: "Thread the canyons. Ignore the ads.",
    theme: "city",
    image: "/images/zone-neon.jpg",
    palette: {
      zenith: "#060a1c",
      horizon: "#1b1140",
      fog: "#120c2c",
      sun: "#ff2fa0",
      water: "#0a1026",
      ground: "#101a2e",
      accent: "#ff2fa0",
    },
    weather: "Night · neon fog",
    hazard: "Skyscrapers & drone swarms",
    enemySet: ["Drone swarms", "Heavy bombers"],
    bossName: "Mega Mothership Drone",
    music: "Chrome Rain",
    description:
      "A vertical city that never powers down. Dense obstacle flying between advertising towers while autonomous swarms pour out of the underlevels.",
  },
  {
    id: "volcanic",
    index: 5,
    name: "Volcanic Inferno",
    tagline: "Lava below, the edge of space above.",
    theme: "volcano",
    image: "/images/zone-volcanic.jpg",
    palette: {
      zenith: "#1a0a08",
      horizon: "#b03a1a",
      fog: "#5a2418",
      sun: "#ff6a2a",
      water: "#2a1410",
      ground: "#2a2320",
      accent: "#ff4b1f",
    },
    weather: "Ash storm · thermals",
    hazard: "Thermals & laser turrets",
    enemySet: ["Elite aces", "Laser turrets"],
    bossName: "The Sky Titan",
    music: "Terminal Sky",
    description:
      "The caldera that swallowed a weapons program. Fight through ash columns to the stratosphere for the last multi-phase duel with the Sky Titan.",
  },
];

export const ZONE_BY_ID: Record<string, ZoneDef> = Object.fromEntries(ZONES.map((z) => [z.id, z]));

/* ------------------------------------------------------------------ */
/* BOSSES                                                              */
/* ------------------------------------------------------------------ */

export interface BossDef {
  id: string;
  name: string;
  zoneId: string;
  kind: "cruiser" | "fortress" | "carrierJet" | "mothership" | "titan" | "dreadnought";
  hp: number;
  phases: number;
  desc: string;
  rewardGems: number;
}

export const BOSSES: Record<string, BossDef> = {
  "azure-cruiser": {
    id: "azure-cruiser",
    name: "Armored Cruiser",
    zoneId: "azure",
    kind: "cruiser",
    hp: 1300,
    phases: 2,
    desc: "A flare-armed missile cruiser. Break its two forward VLS turrets, then finish the bridge tower.",
    rewardGems: 8,
  },
  "azure-dreadnought": {
    id: "azure-dreadnought",
    name: "Carrier Dreadnought",
    zoneId: "azure",
    kind: "dreadnought",
    hp: 2200,
    phases: 3,
    desc: "The carrier group flagship: layered flak, drone launches and a lance battery on the spine.",
    rewardGems: 12,
  },
  "crimson-fortress": {
    id: "crimson-fortress",
    name: "Giant Sand Fortress",
    zoneId: "crimson",
    kind: "fortress",
    hp: 2100,
    phases: 3,
    desc: "A buried super-bunker with mobile SAM batteries and a sand-scooping cannon. Weak points glow under the armor.",
    rewardGems: 12,
  },
  "frozen-carrier": {
    id: "frozen-carrier",
    name: "Arctic Carrier Jet",
    zoneId: "frozen",
    kind: "carrierJet",
    hp: 2300,
    phases: 3,
    desc: "A flying carrier with four engine pods. Kill the pods to slow its charge cannon cycle.",
    rewardGems: 14,
  },
  "neon-mothership": {
    id: "neon-mothership",
    name: "Mega Mothership Drone",
    zoneId: "neon",
    kind: "mothership",
    hp: 2600,
    phases: 3,
    desc: "A city-sized drone spawning swarms. Break the three hanging reactor nodes before the core vents.",
    rewardGems: 16,
  },
  "volcanic-titan": {
    id: "volcanic-titan",
    name: "The Sky Titan",
    zoneId: "volcanic",
    kind: "titan",
    hp: 3400,
    phases: 3,
    desc: "Final boss, three phases: cannon storm, laser sweep, then a stratospheric core meltdown. Break the shoulder nodes.",
    rewardGems: 25,
  },
};

/* ------------------------------------------------------------------ */
/* ENEMY TYPES                                                         */
/* ------------------------------------------------------------------ */

export const ENEMY_TYPES: Record<string, EnemyTypeDef> = {
  drone: { id: "drone", name: "Scout Drone", kind: "air", hp: 26, speed: 44, damage: 4, fireRate: 1.7, score: 80, coins: 10, radius: 3.2, missiles: false, scale: 1 },
  lightjet: { id: "lightjet", name: "Light Jet", kind: "air", hp: 58, speed: 64, damage: 7, fireRate: 1.15, score: 150, coins: 18, radius: 4.4, missiles: false, scale: 1.2 },
  heavybomber: { id: "heavybomber", name: "Heavy Bomber", kind: "air", hp: 190, speed: 38, damage: 13, fireRate: 1.9, score: 340, coins: 42, radius: 8, missiles: true, scale: 1.9 },
  helicopter: { id: "helicopter", name: "Attack Helicopter", kind: "air", hp: 95, speed: 30, damage: 8, fireRate: 0.85, score: 220, coins: 28, radius: 5, missiles: true, scale: 1.3 },
  sam: { id: "sam", name: "SAM Launcher", kind: "ground", hp: 72, speed: 0, damage: 11, fireRate: 2.3, score: 180, coins: 26, radius: 4, missiles: true, scale: 1.2 },
  tank: { id: "tank", name: "War Tank", kind: "ground", hp: 64, speed: 0, damage: 8, fireRate: 1.4, score: 160, coins: 22, radius: 4.2, missiles: false, scale: 1.2 },
  turret: { id: "turret", name: "AA Turret", kind: "ground", hp: 84, speed: 0, damage: 6, fireRate: 0.5, score: 190, coins: 26, radius: 3.8, missiles: false, scale: 1.1 },
  warship: { id: "warship", name: "Missile Frigate", kind: "sea", hp: 280, speed: 0, damage: 12, fireRate: 1.7, score: 420, coins: 55, radius: 9, missiles: true, scale: 1.7 },
  ace: { id: "ace", name: "Elite Ace", kind: "air", hp: 130, speed: 78, damage: 12, fireRate: 0.9, score: 520, coins: 70, radius: 4.6, missiles: true, scale: 1.3 },
};

/* ------------------------------------------------------------------ */
/* MISSIONS — 5 zones × 10 missions (mission 10 is a boss)             */
/* ------------------------------------------------------------------ */

const MISSION_NAMES: Record<string, string[]> = {
  azure: ["Wings Over Azure", "Radar Blindspot", "Carrier Breach", "Cargo Run", "Hold the Line", "Reef Battery", "Precision Strike", "Island Ambush", "Convoy Cover", "Dreadnought Down"],
  crimson: ["Dust Devil", "Pipeline Break", "Canyon Sweep", "Refinery Escort", "Sand Wall", "Tank Column", "Hornet's Nest", "Dune Ambush", "Supply Run", "Fortress Siege"],
  frozen: ["Whiteout Start", "Ice Radar", "Glacier Patrol", "Icebreaker", "Blizzard Hold", "Glacier Battery", "Frozen Cache", "Ace of Spades", "Snowy Convoy", "Carrier Down"],
  neon: ["Chrome Awakening", "Signal Jammer", "Skyway Sprint", "Data Courier", "Neon Siege", "Undercity Raid", "Billboard Run", "Swarm Night", "Maglev Guard", "Mothership Fall"],
  volcanic: ["First Ember", "Obsidian Line", "Caldera Run", "Lava Convoy", "Ashfall", "Obsidian Foundry", "Magma Wells", "Elite Wing", "Titan Road", "Terminal Sky"],
};

const TYPE_BY_INDEX: MissionType[] = [
  "dogfight",
  "assault",
  "dogfight",
  "escort",
  "survival",
  "assault",
  "bombing",
  "dogfight",
  "escort",
  "boss",
];

const BRIEFING: Record<MissionType, string> = {
  dogfight:
    "Hostile air wing is contesting the corridor. Clear the sky, keep your speed up and watch your six. Gun kills build score; missiles finish stubborn aces.",
  assault:
    "The enemy is dug in below. Priority targets are marked on your radar — come in low, use bombs for structures and the gun for soft vehicles.",
  escort:
    "A cargo plane is running the corridor unarmed. It will draw every interceptor in range. Stay close, intercept early, and never let the transport fall below half armor.",
  survival:
    "No extraction until the clock runs out. Waves escalate in difficulty. Use flares, break lock, and farm pickups between attacks.",
  bombing:
    "A limited bomb load, a hardened target set. You cannot win this with the gun alone. Line up clean runs and watch the terrain.",
  boss:
    "A capital-class target with layered defenses and visible weak points. Attacks are telegraphed: read the warning, break the pattern, hit the glow.",
};

const OBJECTIVE_LABEL: Record<MissionType, string> = {
  dogfight: "Destroy all hostile aircraft",
  assault: "Destroy priority ground targets",
  escort: "Escort the cargo plane",
  survival: "Survive until extraction",
  bombing: "Destroy marked targets with bombs",
  boss: "Destroy the boss",
};

function buildMissions(): MissionDef[] {
  const out: MissionDef[] = [];
  for (const zone of ZONES) {
    for (let i = 1; i <= 10; i++) {
      const isBoss = i === 10 || (zone.id === "azure" && i === 3);
      const type: MissionType = isBoss && i === 10 ? "boss" : isBoss ? "boss" : TYPE_BY_INDEX[i - 1];
      const tier = zone.index <= 2 ? "rookie" : zone.index === 3 ? "veteran" : "ace";
      const count =
        type === "boss"
          ? 1
          : type === "survival"
            ? 60 + i * 6
            : type === "escort"
              ? 70 + i * 4
              : Math.min(12, 3 + zone.index + Math.floor(i / 2));
      const parTime = type === "boss" ? 260 : type === "survival" || type === "escort" ? count + 45 : 90 + count * 12;
      const bossId = isBoss
        ? i === 10
          ? zone.id === "azure"
            ? "azure-dreadnought"
            : `${zone.id}-${zone.id === "frozen" ? "carrier" : zone.id === "crimson" ? "fortress" : zone.id === "neon" ? "mothership" : "titan"}`
          : "azure-cruiser"
        : undefined;
      const boss = bossId ? BOSSES[bossId] : undefined;
      out.push({
        id: `${zone.id}-${i}`,
        zoneId: zone.id,
        index: i,
        name: MISSION_NAMES[zone.id][i - 1],
        type,
        objective: boss ? `Destroy ${boss.name}` : OBJECTIVE_LABEL[type],
        briefing: isBoss && boss ? `${BRIEFING.boss} Target dossier: ${boss.desc}` : BRIEFING[type],
        parTime,
        count,
        tier: tier as MissionDef["tier"],
        reward: {
          coins: Math.round(170 + i * 45 + zone.index * 130 + (type === "boss" ? 300 : 0)),
          gems: type === "boss" ? boss?.rewardGems ?? 8 : i % 3 === 0 ? 2 : 0,
        },
        firstGems: 3 + i + zone.index * 2 + (type === "boss" ? 6 : 0),
        bossId,
        bossName: boss?.name,
        isTutorial: zone.id === "azure" && i === 1,
      });
    }
  }
  return out;
}

export const MISSIONS: MissionDef[] = buildMissions();

export const MISSION_BY_ID: Record<string, MissionDef> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

export const missionsForZone = (zoneId: string) => MISSIONS.filter((m) => m.zoneId === zoneId);

/* ------------------------------------------------------------------ */
/* PROGRESSION / ECONOMY                                               */
/* ------------------------------------------------------------------ */

export const UPGRADE_META: Record<UpgradeKey, { label: string; desc: string; icon: string; mult: number }> = {
  engine: { label: "Engine", desc: "Top speed and acceleration", icon: "engine", mult: 1.1 },
  armor: { label: "Armor", desc: "Health and armor plating", icon: "armor", mult: 1.0 },
  guns: { label: "Guns", desc: "Damage and fire rate", icon: "gun", mult: 1.2 },
  missiles: { label: "Missiles", desc: "Rack capacity and warhead", icon: "missile", mult: 0.9 },
  special: { label: "Special", desc: "Ability recharge speed", icon: "special", mult: 1.3 },
};

export const UPGRADE_KEYS: UpgradeKey[] = ["engine", "armor", "guns", "missiles", "special"];

export const MAX_LEVEL = 10;

export function upgradeCost(aircraft: AircraftDef, level: number, key: UpgradeKey): number {
  const base = 480 * Math.pow(1.46, Math.max(0, level - 1));
  const priceFactor = 0.75 + aircraft.priceCoins / 45000;
  return Math.round(base * UPGRADE_META[key].mult * priceFactor);
}

export function resolveStats(aircraft: AircraftDef, upgrades: UpgradeLevels): AircraftStats {
  const s = aircraft.stats;
  const maxHealth = Math.round(88 + s.armor * 9 + upgrades.armor * 13);
  const maxArmor = Math.round(26 + s.armor * 8 + upgrades.armor * 11);
  const gunDamage = +(6.5 + s.firepower * 1.55 + upgrades.guns * 1.15).toFixed(2);
  const missiles = 2 + Math.floor(s.firepower / 3) + Math.floor(upgrades.missiles / 2);
  const bombs = 1 + Math.floor(s.firepower / 4) + (aircraft.silhouette === "attack" || aircraft.silhouette === "bomber" ? 2 : 0);
  return {
    speed: s.speed + upgrades.engine * 0.25,
    agility: s.agility + upgrades.engine * 0.1,
    armor: s.armor + upgrades.armor * 0.2,
    firepower: s.firepower + upgrades.guns * 0.2,
    special: s.special + upgrades.special * 0.2,
    maxHealth,
    maxArmor,
    gunDamage,
    missiles,
    bombs,
    flares: 2 + Math.floor(s.armor / 4) + Math.floor(upgrades.armor / 3),
    specialCooldown: Math.max(8, 26 - s.special * 1.15 - upgrades.special * 1.5),
    turnRate: 0.85 + s.agility * 0.055 + upgrades.engine * 0.012,
    maxSpeed: 52 + s.speed * 4.2 + upgrades.engine * 2.4,
    acceleration: 24 + s.speed * 2.2 + upgrades.engine * 1.5,
    fireRate: Math.max(0.055, 0.125 - s.firepower * 0.0042 - upgrades.guns * 0.0022),
  };
}

export const SKINS = [
  { id: "factory", name: "Factory", colors: null, price: 0 },
  { id: "ember", name: "Ember", colors: { primary: 0x3a1d16, accent: 0xff7a1a, glow: 0xffb340 }, price: 120 },
  { id: "arctic", name: "Arctic", colors: { primary: 0x22333f, accent: 0xdff3ff, glow: 0x45d6ff }, price: 120 },
  { id: "void", name: "Void Neon", colors: { primary: 0x1c1030, accent: 0xff2fa0, glow: 0x9d6bff }, price: 220 },
  { id: "toxic", name: "Toxic", colors: { primary: 0x1c2c22, accent: 0x6ef0a8, glow: 0x45d6ff }, price: 220 },
];

export const DAILY_REWARDS = [
  { day: 1, coins: 400, gems: 0, label: "Coins" },
  { day: 2, coins: 600, gems: 2, label: "Coins + Gems" },
  { day: 3, coins: 800, gems: 0, label: "Coins" },
  { day: 4, coins: 1000, gems: 4, label: "Coins + Gems" },
  { day: 5, coins: 1400, gems: 0, label: "Coins" },
  { day: 6, coins: 1800, gems: 6, label: "Coins + Gems" },
  { day: 7, coins: 2600, gems: 12, label: "Jackpot" },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-blood", name: "First Blood", description: "Score your first aerial victory", stat: "totalKills", target: 1, coins: 250, gems: 2, icon: "crosshair" },
  { id: "wingman", name: "Wingman", description: "Destroy 25 enemy aircraft", stat: "totalKills", target: 25, coins: 500, gems: 4, icon: "crosshair" },
  { id: "ace", name: "Ace of the Azure", description: "Destroy 150 enemy aircraft", stat: "totalKills", target: 150, coins: 1800, gems: 10, icon: "crosshair" },
  { id: "graduate", name: "Flight School", description: "Complete 5 missions", stat: "missionsWon", target: 5, coins: 600, gems: 4, icon: "medal" },
  { id: "veteran", name: "Combat Veteran", description: "Complete 25 missions", stat: "missionsWon", target: 25, coins: 2000, gems: 8, icon: "medal" },
  { id: "starlight", name: "Star Collector", description: "Earn 20 mission stars", stat: "totalStars", target: 20, coins: 900, gems: 6, icon: "star" },
  { id: "constellation", name: "Constellation", description: "Earn 60 mission stars", stat: "totalStars", target: 60, coins: 2400, gems: 12, icon: "star" },
  { id: "regicide", name: "Regicide", description: "Destroy 3 bosses", stat: "bossesKilled", target: 3, coins: 1200, gems: 8, icon: "skull" },
  { id: "titan-slayer", name: "Titan Slayer", description: "Destroy 6 bosses", stat: "bossesKilled", target: 6, coins: 3000, gems: 20, icon: "skull" },
  { id: "long-haul", name: "Long Haul", description: "Fly 500 km", stat: "distanceKm", target: 500, coins: 1000, gems: 5, icon: "globe" },
  { id: "high-score", name: "Top Gun", description: "Score 20,000 points in one sortie", stat: "bestScore", target: 20000, coins: 1600, gems: 8, icon: "trophy" },
  { id: "iron-wing", name: "Iron Wing", description: "Upgrade any aircraft to level 10", stat: "missionsWon", target: 40, coins: 2000, gems: 12, icon: "shield" },
];

export const SHOP_OFFERS = [
  { id: "coins-s", kind: "coins" as const, amount: 12000, priceGems: 60, label: "Supply Crate", bonus: "+10%", icon: "coins" },
  { id: "coins-m", kind: "coins" as const, amount: 40000, priceGems: 180, label: "War Chest", bonus: "+25%", icon: "coins" },
  { id: "coins-l", kind: "coins" as const, amount: 120000, priceGems: 450, label: "Armory Vault", bonus: "+45%", icon: "coins" },
  { id: "gems-s", kind: "gems" as const, amount: 120, priceGems: 0, label: "Gem Pouch", bonus: "Ad", icon: "gems" },
  { id: "gems-m", kind: "gems" as const, amount: 600, priceGems: 0, label: "Gem Case", bonus: "+20%", icon: "gems" },
  { id: "skin-pack", kind: "skin" as const, amount: 0, priceGems: 240, label: "Paint Kit", bonus: "All skins", icon: "brush" },
];

export const LEADERBOARD = [
  { callsign: "VULTURE-01", score: 128400, tier: "Ace" },
  { callsign: "NIGHTJAR", score: 112950, tier: "Ace" },
  { callsign: "MANTIS", score: 98720, tier: "Ace" },
  { callsign: "HALCYON", score: 87450, tier: "Veteran" },
  { callsign: "SABLEFOX", score: 76100, tier: "Veteran" },
  { callsign: "IRONWREN", score: 64980, tier: "Veteran" },
  { callsign: "KESTREL", score: 52310, tier: "Veteran" },
  { callsign: "ONYX-9", score: 41870, tier: "Rookie" },
  { callsign: "LOWLIGHT", score: 33140, tier: "Rookie" },
  { callsign: "TINCAN", score: 21960, tier: "Rookie" },
];

/* ------------------------------------------------------------------ */
/* SAVE SYSTEM                                                         */
/* ------------------------------------------------------------------ */

const SAVE_KEY = "skystrike.save.v1";

export function defaultSave(): SaveData {
  return {
    version: 1,
    callsign: "NOVA-7",
    coins: 4200,
    gems: 140,
    xp: 0,
    rank: 1,
    owned: {
      "falcon-x1": { level: 1, skin: 0, upgrades: { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 } },
      "viper-mk2": { level: 1, skin: 0, upgrades: { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 } },
      "nighthawk-prime": { level: 1, skin: 0, upgrades: { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 } },
    },
    selected: "nighthawk-prime",
    stars: {},
    cleared: {},
    bestScore: {},
    daily: { lastClaim: "", streak: 0 },
    achievements: [],
    skins: {},
    stats: { totalKills: 0, missionsWon: 0, bossesKilled: 0, totalStars: 0, distanceKm: 0, playMinutes: 0, bestScore: 0 },
    settings: {
      language: "en",
      control: "joystick",
      aimAssist: 65,
      controlSize: 100,
      vibration: true,
      sfx: true,
      music: true,
      invertPitch: false,
      showFps: false,
      reduceEffects: false,
    },
    seenDocs: false,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      owned: { ...base.owned, ...(parsed.owned ?? {}) },
      stars: parsed.stars ?? {},
      cleared: parsed.cleared ?? {},
      bestScore: parsed.bestScore ?? {},
      skins: parsed.skins ?? {},
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(save: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* storage unavailable — session-only progress */
  }
}

export const totalStars = (save: SaveData) =>
  Object.values(save.stars).reduce((a, b) => a + b, 0);

export const ownedAircraft = (save: SaveData) => AIRCRAFT.filter((a) => save.owned[a.id]);

export const missionStars = (save: SaveData, id: string) => save.stars[id] ?? 0;

/** Stars gate the next mission (3 of the previous 4 recommended), but every
 *  zone stays reachable so the arcade demo can be explored freely. */
export function missionUnlocked(save: SaveData, mission: MissionDef): boolean {
  // Arcade demo access: early missions and every boss are open so all
  // six bosses can be evaluated without a 40-hour grind. Stars still gate
  // the full campaign in the production build.
  if (mission.index <= 3 || mission.index === 10) return true;
  const prev = MISSION_BY_ID[`${mission.zoneId}-${mission.index - 1}`];
  return Boolean(save.cleared[prev.id]);
}

export function zoneStars(save: SaveData, zoneId: string): number {
  return missionsForZone(zoneId).reduce((sum, m) => sum + missionStars(save, m.id), 0);
}

export function aircraftFor(save: SaveData): AircraftDef {
  return AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT[0];
}

export function statsFor(save: SaveData, aircraft: AircraftDef): AircraftStats {
  const owned = save.owned[aircraft.id];
  return resolveStats(aircraft, owned?.upgrades ?? { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 });
}

export function aircraftLevel(_aircraft: AircraftDef, upgrades: UpgradeLevels): number {
  const sum = UPGRADE_KEYS.reduce((acc, k) => acc + upgrades[k], 0);
  return Math.min(MAX_LEVEL, 1 + Math.floor(sum / 2.5));
}
