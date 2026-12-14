import { useEffect, useMemo, useRef, useState } from "react";
import HUD, { initialHud, type EngineApi } from "@/components/HUD";
import { AIRCRAFT_BY_ID, MISSION_BY_ID, ZONE_BY_ID, statsFor } from "@/game/data";
import { objectiveLabel, typeLabel } from "@/game/i18n";
import { SkyStrikeEngine } from "@/game/engine";
import type { HudState } from "@/game/types";
import { Icon } from "@/components/ui";
import { useStore } from "@/store";

export default function GameView() {
  const { save, missionId, zoneId, handleResult, go, reviveNonce, currentPaint, redeploy, lang } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SkyStrikeEngine | null>(null);
  const [hud, setHud] = useState<HudState>(initialHud);
  const [intro, setIntro] = useState(true);
  const [error, setError] = useState(false);

  const mission = MISSION_BY_ID[missionId] ?? MISSION_BY_ID["azure-1"];
  const zone = ZONE_BY_ID[zoneId] ?? ZONE_BY_ID[mission.zoneId];
  const aircraft = AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT_BY_ID["falcon-x1"];
  const stats = statsFor(save, aircraft);
  const paint = currentPaint(aircraft.id);
  const firstClear = Boolean(save.cleared[mission.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: SkyStrikeEngine | null = null;
    try {
      engine = new SkyStrikeEngine(canvas, {
        aircraft: stats,
        aircraftId: aircraft.id,
        zone,
        mission,
        settings: save.settings,
        paint,
        firstClear,
        onHud: (h) => setHud(h),
        onEnd: (r) => handleResult(r),
        onRadio: () => undefined,
      });
      engineRef.current = engine;
    } catch (err) {
      console.error("SKYSTRIKE engine failed to start", err);
      setError(true);
    }
    setHud((prev) => ({
      ...prev,
      maxHealth: stats.maxHealth,
      health: stats.maxHealth,
      maxArmor: stats.maxArmor,
      armor: stats.maxArmor,
      missiles: stats.missiles,
      maxMissiles: stats.missiles,
      bombs: stats.bombs,
      flares: stats.flares,
      objectiveLabel: mission.type === "boss" ? mission.bossName ?? "Boss" : mission.objective,
      objectiveTarget: mission.type === "boss" ? 100 : mission.count,
      objectiveCurrent: 0,
    }));
    const t = window.setTimeout(() => setIntro(false), 2600);
    const onVis = () => {
      if (document.hidden && engine && !hud.paused) engine.togglePause();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", onVis);
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId, zoneId, reviveNonce]);

  const api = useMemo<EngineApi>(() => ({
    setStick: (x, y) => engineRef.current?.setStick(x, y),
    setBoost: (on) => engineRef.current?.setBoost(on),
    setGun: (on) => engineRef.current?.setGun(on),
    fireMissile: () => engineRef.current?.fireMissile(),
    useSpecial: () => engineRef.current?.useSpecial(),
    useFlare: () => engineRef.current?.useFlare(),
    dropBomb: () => engineRef.current?.dropBomb(),
    togglePause: () => engineRef.current?.togglePause(),
    setAimAssist: (v) => engineRef.current?.setAimAssist(v),
  }), []);

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-ink p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-danger/40 bg-danger/10 text-danger"><Icon name="warning" className="h-7 w-7" /></div>
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ice">WebGL unavailable</h2>
        <p className="max-w-sm text-xs text-mist">This device could not start the 3D renderer. Enable hardware acceleration or try a different browser.</p>
        <button onClick={() => go("briefing")} className="clip-btn border border-flame bg-flame px-5 py-2 font-display text-xs font-bold uppercase tracking-widest text-[#1a0d02]">Back to briefing</button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <HUD hud={hud} api={api} onQuit={() => go("zones")} onRestart={() => { redeploy(); }} />

      {/* mission intro */}
      {intro && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-black/70 via-black/30 to-black/70">
          <div className="anim-fade flex flex-col items-center text-center">
            <div className="flex items-center gap-2 font-display text-[9px] font-semibold uppercase tracking-[0.4em] text-flame">
              <span className="h-px w-6 bg-flame" />{zone.name}<span className="h-px w-6 bg-flame" />
            </div>
            <div className="mt-2 font-display text-[10px] uppercase tracking-[0.3em] text-mist">MISSION {String(mission.index).padStart(2, "0")} · {typeLabel(lang, mission.type)}</div>
            <h1 className="mt-1 font-display text-[clamp(1.8rem,6vw,3.6rem)] font-bold uppercase leading-none tracking-[0.02em] text-white drop-shadow-[0_8px_30px_rgba(0,0,0,0.8)]">{mission.name}</h1>
            <div className="mt-2 max-w-md px-4 text-[11px] text-ice/80">{objectiveLabel(lang, mission)}</div>
            <div className="mt-4 flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-flame" />
              <span className="font-display text-xs font-bold uppercase tracking-[0.32em] text-flame">WEAPONS FREE</span>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded border border-white/15 bg-black/40 px-3 py-1.5 text-[9px] uppercase tracking-[0.16em] text-mist backdrop-blur">
              <Icon name="plane" className="h-3.5 w-3.5 text-flame" />
              {aircraft.name} · {stats.maxHealth} HP · {stats.missiles} {lang === "en" ? "missiles" : "raketa"}
            </div>
          </div>
        </div>
      )}

      {/* loading shimmer */}
      {!hud.speed && !intro && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
          <div className="hud-glass flex items-center gap-2 rounded px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-mist">
            <span className="h-2 w-2 animate-pulse rounded-full bg-flame" />{lang === "en" ? "Synchronizing flight systems…" : "Uchish tizimlari sinxronlanmoqda…"}
          </div>
        </div>
      )}
    </div>
  );
}
