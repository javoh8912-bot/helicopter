/**
 * SKYSTRIKE application store.
 * Owns the local save file, screen router, currency/economy actions,
 * achievement claims and the shared toast channel.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ACHIEVEMENTS,
  AIRCRAFT,
  AIRCRAFT_BY_ID,
  DAILY_REWARDS,
  MISSION_BY_ID,
  SKINS,
  defaultSave,
  loadSave,
  persistSave,
  resolveStats,
  upgradeCost,
} from "./game/data";
import { t as translate } from "./game/i18n";
import type { GameResult, Lang, SaveData, Screen, Settings, UpgradeKey } from "./game/types";

export interface Toast { id: number; msg: string; tone: "flame" | "toxic" | "plasma" | "danger" }
interface StoreValue {
  save: SaveData;
  lang: Lang;
  t: (key: string, vars?: Record<string, string | number>) => string;
  screen: Screen;
  go: (screen: Screen) => void;
  zoneId: string;
  missionId: string;
  setZoneId: (id: string) => void;
  setMissionId: (id: string) => void;
  result: GameResult | null;
  handleResult: (r: GameResult) => void;
  toasts: Toast[];
  toast: (msg: string, tone?: Toast["tone"]) => void;
  reviveNonce: number;
  redeploy: () => void;
  claimDaily: () => { coins: number; gems: number } | null;
  claimAchievement: (id: string) => boolean;
  buyAircraft: (id: string, currency?: "coins" | "gems") => boolean;
  equipAircraft: (id: string) => void;
  buySkin: (aircraftId: string, skinIndex: number) => boolean;
  unlockPaintKit: (aircraftId: string) => boolean;
  selectSkin: (aircraftId: string, skinIndex: number) => void;
  upgrade: (aircraftId: string, key: UpgradeKey) => boolean;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  resetProgress: () => void;
  addCurrency: (coins?: number, gems?: number) => void;
  ownedSkins: (aircraftId: string) => number[];
  currentPaint: (aircraftId: string) => { primary: number; accent: number; glow: number };
  statsForSelected: () => ReturnType<typeof resolveStats>;
}

const Ctx = createContext<StoreValue | null>(null);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>("splash");
  const [zoneId, setZoneId] = useState("azure");
  const [missionId, setMissionId] = useState("azure-1");
  const [result, setResult] = useState<GameResult | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [reviveNonce, setReviveNonce] = useState(0);
  const toastId = useRef(1);

  useEffect(() => {
    persistSave(save);
  }, [save]);

  const toast = useCallback((msg: string, tone: Toast["tone"] = "flame") => {
    const id = toastId.current++;
    setToasts((prev) => [...prev.slice(-3), { id, msg, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3200);
  }, []);

  const lang = save.settings.language;
  const t = useCallback((key: string, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  const update = useCallback((fn: (s: SaveData) => SaveData) => setSave((prev) => fn(prev)), []);

  const go = useCallback((next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  const addCurrency = useCallback((coins = 0, gems = 0) => {
    update((s) => ({ ...s, coins: s.coins + coins, gems: s.gems + gems }));
  }, [update]);

  const handleResult = useCallback((r: GameResult) => {
    setResult(r);
    update((s) => {
      const mission = MISSION_BY_ID[r.missionId];
      const nextStars = { ...s.stars };
      nextStars[r.missionId] = Math.max(nextStars[r.missionId] ?? 0, r.stars);
      return {
        ...s,
        coins: s.coins + r.coins,
        gems: s.gems + r.gems,
        xp: s.xp + Math.round(r.score / 10),
        rank: Math.max(1, 1 + Math.floor((s.xp + r.score / 10) / 2500)),
        stars: nextStars,
        cleared: { ...s.cleared, [r.missionId]: r.win ? true : s.cleared[r.missionId] ?? false },
        bestScore: { ...s.bestScore, [r.missionId]: Math.max(s.bestScore[r.missionId] ?? 0, r.score) },
        stats: {
          ...s.stats,
          totalKills: s.stats.totalKills + r.kills,
          missionsWon: s.stats.missionsWon + (r.win ? 1 : 0),
          bossesKilled: s.stats.bossesKilled + (r.win && mission?.type === "boss" ? 1 : 0),
          totalStars: Object.values(nextStars).reduce((a, b) => a + b, 0),
          distanceKm: s.stats.distanceKm + Math.round(r.time * 0.06 * 10) / 10,
          playMinutes: s.stats.playMinutes + Math.round((r.time / 60) * 10) / 10,
          bestScore: Math.max(s.stats.bestScore, r.score),
        },
      };
    });
    go("results");
  }, [go, update]);

  const claimDaily = useCallback(() => {
    const now = today();
    if (save.daily.lastClaim === now) {
      toast(t("daily.claimed"), "plasma");
      return null;
    }
    const index = save.daily.streak % 7;
    const reward = DAILY_REWARDS[index];
    update((s) => ({
      ...s,
      coins: s.coins + reward.coins,
      gems: s.gems + reward.gems,
      daily: { lastClaim: now, streak: save.daily.lastClaim === yesterday() ? s.daily.streak + 1 : 1 },
    }));
    toast(`+${reward.coins} · +${reward.gems} 💎`, "toxic");
    return { coins: reward.coins, gems: reward.gems };
  }, [save.daily.lastClaim, save.daily.streak, toast, t, update]);

  const claimAchievement = useCallback((id: string) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return false;
    if (save.achievements.includes(id)) return false;
    const progress = save.stats[a.stat] ?? 0;
    if (progress < a.target) return false;
    update((s) => ({ ...s, coins: s.coins + a.coins, gems: s.gems + a.gems, achievements: [...s.achievements, id] }));
    toast(`+${a.coins} · +${a.gems} 💎`, "toxic");
    return true;
  }, [save.achievements, save.stats, toast, update]);

  const buyAircraft = useCallback((id: string, currency: "coins" | "gems" = "coins") => {
    const def = AIRCRAFT_BY_ID[id];
    if (!def) return false;
    if (save.owned[id]) {
      update((s) => ({ ...s, selected: id }));
      return true;
    }
    if (currency === "coins" && save.coins < def.priceCoins) return false;
    if (currency === "gems" && save.gems < def.priceGems) return false;
    update((s) => ({
      ...s,
      coins: currency === "coins" ? s.coins - def.priceCoins : s.coins,
      gems: currency === "gems" ? s.gems - def.priceGems : s.gems,
      owned: { ...s.owned, [id]: { level: 1, skin: 0, upgrades: { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 } } },
      selected: id,
    }));
    toast(`${def.name} ${t("common.owned")}`, "toxic");
    return true;
  }, [save.coins, save.gems, save.owned, t, toast, update]);

  const equipAircraft = useCallback((id: string) => {
    if (!save.owned[id]) return;
    update((s) => ({ ...s, selected: id }));
    toast(`${AIRCRAFT_BY_ID[id]?.name} ${t("common.equipped")}`, "plasma");
  }, [save.owned, t, toast, update]);

  const ownedSkins = useCallback((aircraftId: string) => save.skins[aircraftId] ?? [0], [save.skins]);

  const buySkin = useCallback((aircraftId: string, skinIndex: number) => {
    const skin = SKINS[skinIndex];
    if (!skin) return false;
    if (!save.owned[aircraftId]) return false;
    const owned = save.skins[aircraftId] ?? [0];
    if (owned.includes(skinIndex)) {
      update((s) => ({ ...s, owned: { ...s.owned, [aircraftId]: { ...s.owned[aircraftId], skin: skinIndex } } }));
      return true;
    }
    if (save.gems < skin.price) return false;
    update((s) => ({
      ...s,
      gems: s.gems - skin.price,
      skins: { ...s.skins, [aircraftId]: [...(s.skins[aircraftId] ?? [0]), skinIndex] },
      owned: s.owned[aircraftId] ? { ...s.owned, [aircraftId]: { ...s.owned[aircraftId], skin: skinIndex } } : s.owned,
    }));
    toast(`${skin.name} ${t("common.owned")}`, "toxic");
    return true;
  }, [save.gems, save.owned, save.skins, t, toast, update]);

  const unlockPaintKit = useCallback((aircraftId: string) => {
    if (!save.owned[aircraftId] || save.gems < 240) return false;
    update((s) => ({
      ...s,
      gems: s.gems - 240,
      skins: { ...s.skins, [aircraftId]: SKINS.map((_, i) => i) },
    }));
    toast(t("shop.skins"), "toxic");
    return true;
  }, [save.gems, save.owned, t, toast, update]);

  const selectSkin = useCallback((aircraftId: string, skinIndex: number) => {
    update((s) => {
      if (!s.owned[aircraftId]) return s;
      return { ...s, owned: { ...s.owned, [aircraftId]: { ...s.owned[aircraftId], skin: skinIndex } } };
    });
  }, [update]);

  const upgrade = useCallback((aircraftId: string, key: UpgradeKey) => {
    const def = AIRCRAFT_BY_ID[aircraftId];
    const owned = save.owned[aircraftId];
    if (!def || !owned) return false;
    const current = owned.upgrades[key];
    if (current >= 9) return false;
    const cost = upgradeCost(def, current + 1, key);
    if (save.coins < cost) return false;
    update((s) => ({
      ...s,
      coins: s.coins - cost,
      owned: { ...s.owned, [aircraftId]: { ...s.owned[aircraftId], upgrades: { ...s.owned[aircraftId].upgrades, [key]: current + 1 } } },
    }));
    toast(`+1 ${key.toUpperCase()}`, "plasma");
    return true;
  }, [save.coins, save.owned, toast, update]);

  const setSetting = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    update((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
  }, [update]);

  const resetProgress = useCallback(() => {
    const fresh = defaultSave();
    setSave(fresh);
    persistSave(fresh);
    setScreen("menu");
    setResult(null);
    toast(t("settings.resetProgress"), "danger");
  }, [t, toast]);

  const redeploy = useCallback(() => {
    setReviveNonce((n) => n + 1);
    go("game");
  }, [go]);

  const currentPaint = useCallback((aircraftId: string) => {
    const def = AIRCRAFT_BY_ID[aircraftId] ?? AIRCRAFT[0];
    const skin = save.owned[aircraftId]?.skin ?? 0;
    const paint = SKINS[skin]?.colors;
    return paint ?? def.paint[0];
  }, [save.owned]);

  const statsForSelected = useCallback(() => {
    const def = AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT[0];
    const owned = save.owned[def.id];
    return resolveStats(def, owned?.upgrades ?? { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 });
  }, [save.owned, save.selected]);

  const value = useMemo<StoreValue>(() => ({
    save, lang, t, screen, go, zoneId, missionId, setZoneId, setMissionId, result, handleResult,
    toasts, toast, reviveNonce, redeploy, claimDaily, claimAchievement, buyAircraft, equipAircraft,
    buySkin, unlockPaintKit, selectSkin, upgrade, setSetting, resetProgress, addCurrency, ownedSkins, currentPaint, statsForSelected,
  }), [save, lang, t, screen, go, zoneId, missionId, result, handleResult, toasts, toast, reviveNonce, redeploy, claimDaily, claimAchievement, buyAircraft, equipAircraft, buySkin, unlockPaintKit, selectSkin, upgrade, setSetting, resetProgress, addCurrency, ownedSkins, currentPaint, statsForSelected]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
