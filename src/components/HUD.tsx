import { useEffect, useRef, useState } from "react";
import type { HudState } from "@/game/types";
import { Bar, Icon, Panel, Slider } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

export interface EngineApi {
  setStick: (x: number, y: number) => void;
  setBoost: (on: boolean) => void;
  setGun: (on: boolean) => void;
  fireMissile: () => void;
  useSpecial: () => void;
  useFlare: () => void;
  dropBomb: () => void;
  togglePause: () => void;
  setAimAssist: (v: number) => void;
}

export const initialHud: HudState = {
  health: 100, maxHealth: 100, armor: 50, maxArmor: 50, speed: 0, altitude: 0, boost: 100, heat: 0,
  missiles: 6, maxMissiles: 6, bombs: 2, flares: 3, lock: 0, locked: false, targetName: "", targetDist: 0,
  reticle: { x: 50, y: 50, visible: false }, objectiveLabel: "Objective", objectiveCurrent: 0, objectiveTarget: 1,
  elapsed: 0, remaining: null, score: 0, coins: 0, kills: 0, radar: [], warning: "", radio: "", lowHealth: false,
  specialReady: true, specialCooldown: 0, bossHealth: null, bossName: "", escortHealth: null, escortMax: 380, damageFlash: 0, pickups: 0, paused: false,
};

function fmt(t: number) {
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
}

export default function HUD({ hud, api, onQuit, onRestart }: { hud: HudState; api: EngineApi; onQuit: () => void; onRestart: () => void }) {
  const { save, t, setSetting, toast } = useStore();
  const settings = save.settings;
  const scale = Math.max(0.8, Math.min(1.25, settings.controlSize / 100));
  const [fps, setFps] = useState(60);
  const fpsRef = useRef({ frames: 0, last: performance.now() });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const f = fpsRef.current;
      f.frames++;
      const now = performance.now();
      if (now - f.last > 700) {
        setFps(Math.round((f.frames * 1000) / (now - f.last)));
        f.frames = 0;
        f.last = now;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const vibrate = (ms = 8) => {
    if (settings.vibration && typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
  };

  const healthPct = (hud.health / Math.max(1, hud.maxHealth)) * 100;
  const armorPct = (hud.armor / Math.max(1, hud.maxArmor)) * 100;
  const objectivePct = (hud.objectiveCurrent / Math.max(1, hud.objectiveTarget)) * 100;

  return (
    <div className="pointer-events-none absolute inset-0 select-none overflow-hidden font-sans">
      {/* top scrim */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/65 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/60 to-transparent" />

      {/* damage + low health overlays */}
      <div className="damage-vignette absolute inset-0 transition-opacity duration-150" style={{ opacity: hud.damageFlash * 0.9 }} />
      {hud.lowHealth && <div className="absolute inset-0 border-[3px] border-danger/40 shadow-[inset_0_0_80px_rgba(255,50,70,0.25)] anim-blink" />}
      {hud.warning.includes("MISSILE") && <div className="absolute inset-0 border-2 border-danger/60 anim-blink" />}

      {/* top left: hull + score */}
      <div className="safe-top absolute top-2 w-[46%] max-w-[240px] sm:top-3" style={{ left: "max(8px, env(safe-area-inset-left))" }}>
        <Panel flat className="px-2 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 font-display text-[8px] font-bold uppercase tracking-[0.18em] text-mist"><Icon name="heart" className="h-2.5 w-2.5 text-danger" />{t("game.health")}</span>
            <span className="font-display text-[10px] font-bold text-ice">{hud.health}<span className="text-mist/50">/{hud.maxHealth}</span></span>
          </div>
          <Bar value={healthPct} color={healthPct < 35 ? "danger" : "toxic"} height="h-1.5" className="mt-0.5" />
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 font-display text-[8px] font-bold uppercase tracking-[0.18em] text-mist"><Icon name="shield" className="h-2.5 w-2.5 text-plasma" />{t("game.armor")}</span>
            <span className="font-display text-[9px] text-ice">{hud.armor}</span>
          </div>
          <Bar value={armorPct} color="plasma" height="h-1" className="mt-0.5" />
        </Panel>
        <div className="mt-1 flex items-center gap-1">
          <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5"><Icon name="target" className="h-2.5 w-2.5 text-flame" /><span className="font-display text-[9px] font-semibold text-ice">{hud.score.toLocaleString()}</span></div>
          <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5"><Icon name="crosshair" className="h-2.5 w-2.5 text-mist" /><span className="font-display text-[9px] text-ice">{hud.kills}</span></div>
          <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5"><Icon name="coins" className="h-2.5 w-2.5 text-ember" /><span className="font-display text-[9px] text-ice">{hud.coins}</span></div>
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5"><Icon name="engine" className="h-2.5 w-2.5 text-flame" /><span className="font-display text-[9px] text-ice">{hud.speed}</span><span className="text-[7px] text-mist">km/h</span></div>
          <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5"><Icon name="arrow" className="h-2.5 w-2.5 -rotate-45 text-mist" /><span className="font-display text-[9px] text-ice">{hud.altitude}</span><span className="text-[7px] text-mist">m</span></div>
        </div>
      </div>

      {/* top center: objective + timer */}
      <div className="absolute left-1/2 top-[112px] w-[54%] max-w-[360px] -translate-x-1/2 sm:top-3 sm:w-[38%]">
        <div className="hud-glass rounded px-2 py-1">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 truncate font-display text-[8px] font-semibold uppercase tracking-[0.14em] text-flame"><Icon name="flag" className="h-2.5 w-2.5 shrink-0" />{hud.objectiveLabel}</span>
            <span className="shrink-0 font-display text-[9px] font-bold text-ice">
              {hud.remaining !== null ? fmt(hud.remaining) : fmt(hud.elapsed)}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <Bar value={objectivePct} height="h-1" />
            <span className="shrink-0 font-display text-[8px] text-mist">{hud.objectiveCurrent}/{hud.objectiveTarget}</span>
          </div>
        </div>
        {hud.escortHealth !== null && (
          <div className="mt-1 rounded border border-toxic/30 bg-toxic/[0.08] px-2 py-1 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 truncate font-display text-[8px] font-bold uppercase tracking-[0.14em] text-toxic"><Icon name="plane" className="h-2.5 w-2.5" />{t("game.escortHealth")}</span>
              <span className="font-display text-[8px] text-toxic">{Math.round((hud.escortHealth / Math.max(1, hud.escortMax)) * 100)}%</span>
            </div>
            <Bar value={hud.escortHealth} max={hud.escortMax} color="toxic" height="h-1.5" className="mt-0.5" />
          </div>
        )}
        {hud.bossHealth !== null && (
          <div className="mt-1 rounded border border-danger/40 bg-danger/10 px-2 py-1 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 truncate font-display text-[8px] font-bold uppercase tracking-[0.16em] text-danger"><Icon name="skull" className="h-2.5 w-2.5" />{hud.bossName}</span>
              <span className="font-display text-[8px] text-danger">{Math.round(hud.bossHealth)}%</span>
            </div>
            <Bar value={hud.bossHealth} color="danger" height="h-1.5" className="mt-0.5" />
          </div>
        )}
        {hud.warning && (
          <div className={cn("mt-1 flex items-center justify-center gap-1.5 rounded border px-2 py-1 font-display text-[9px] font-bold uppercase tracking-[0.14em] backdrop-blur", hud.warning.includes("MISSILE") || hud.warning.includes("LANCE") ? "border-danger/60 bg-danger/20 text-danger anim-blink" : "border-ember/50 bg-ember/15 text-ember")}>
            <Icon name="warning" className="h-3 w-3 shrink-0" />{hud.warning}
          </div>
        )}
      </div>

      {/* top right: radar + pause */}
      <div className="absolute top-2 flex flex-col items-end gap-1 sm:top-3" style={{ right: "max(8px, env(safe-area-inset-right))" }}>
        <div className="flex items-start gap-1.5">
          <Radar hud={hud} />
          <button
            onClick={() => { api.togglePause(); vibrate(10); }}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded border border-white/20 bg-black/50 text-ice backdrop-blur transition hover:border-flame/60 hover:text-flame"
            aria-label={t("game.pause")}
          >
            <Icon name="pause" className="h-4 w-4" />
          </button>
        </div>
        <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5">
          <Icon name="bolt" className="h-2.5 w-2.5 text-plasma" />
          <div className="h-1 w-10 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-plasma transition-all" style={{ width: `${hud.boost}%` }} /></div>
          <span className="font-display text-[8px] text-ice">{hud.boost}</span>
        </div>
        {settings.showFps && <div className="hud-glass rounded px-1.5 py-0.5 font-display text-[8px] text-mist">FPS {fps}</div>}
        {hud.pickups > 0 && <div className="hud-glass flex items-center gap-1 rounded px-1.5 py-0.5 text-[8px] text-toxic"><Icon name="layers" className="h-2.5 w-2.5" />{hud.pickups} {t("game.pickups")}</div>}
      </div>

      {/* reticle */}
      {hud.reticle.visible && (
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${hud.reticle.x}%`, top: `${hud.reticle.y}%` }}>
          <div className="relative flex h-16 w-16 items-center justify-center">
            <div className={cn("absolute inset-0 rounded-full border", hud.locked ? "border-flame/80" : "border-white/40")} />
            <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(${hud.locked ? "#ff7a1a" : "#ffb340"} ${hud.lock * 360}deg, transparent 0)`, mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))", WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))" }} />
            <div className={cn("absolute inset-2 rounded-full border border-dashed", hud.locked ? "border-flame/60 anim-sweep" : "border-white/25")} />
            <div className={cn("h-1.5 w-1.5 rounded-full", hud.locked ? "bg-flame shadow-[0_0_10px_#ff7a1a]" : "bg-white/70")} />
            <span className="absolute -left-2 top-1/2 h-2 w-2 -translate-y-1/2 border-l border-t border-current opacity-60" />
            <span className="absolute -right-2 top-1/2 h-2 w-2 -translate-y-1/2 border-r border-t border-current opacity-60" />
          </div>
          <div className={cn("absolute left-1/2 top-[calc(100%+2px)] -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-center", hud.locked ? "bg-flame text-[#1a0d02]" : "bg-black/60 text-mist")}>
            <div className="font-display text-[8px] font-bold uppercase tracking-[0.12em]">{hud.locked ? t("game.locked") : hud.lock > 0.02 ? t("game.missileLock") : hud.targetName || t("game.target")}</div>
            <div className="font-display text-[7px] opacity-80">{hud.targetDist} m</div>
          </div>
        </div>
      )}

      {/* center aim dot */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="h-1 w-1 rounded-full bg-white/50" />
        <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
      </div>

      {/* radio chatter */}
      {hud.radio && (
        <div key={hud.radio} className="anim-rise absolute bottom-[224px] left-1/2 w-[82%] max-w-[420px] -translate-x-1/2 sm:bottom-[126px]">
          <div className="hud-glass flex items-start gap-1.5 rounded px-2 py-1">
            <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm bg-flame/20 text-flame"><Icon name="sound" className="h-2.5 w-2.5" /></span>
            <div className="min-w-0">
              <div className="font-display text-[7px] uppercase tracking-[0.2em] text-flame/90">SKYSTRIKE // RADIO</div>
              <div className="text-[9px] leading-tight text-ice/90">{hud.radio}</div>
            </div>
          </div>
        </div>
      )}

      {/* desktop key hints */}
      <div className="absolute bottom-2 left-1/2 hidden -translate-x-1/2 gap-2 text-[8px] uppercase tracking-[0.14em] text-mist/60 md:flex">
        <span><b className="text-ice/80">WASD</b> steer</span><span>·</span>
        <span><b className="text-ice/80">SPACE</b> gun</span><span>·</span>
        <span><b className="text-ice/80">F</b> missile</span><span>·</span>
        <span><b className="text-ice/80">E</b> special</span><span>·</span>
        <span><b className="text-ice/80">Q</b> flare</span><span>·</span>
        <span><b className="text-ice/80">SHIFT</b> boost</span>
      </div>

      {/* joystick */}
      <Joystick api={api} scale={scale} t={t} onVibrate={vibrate} />

      {/* action cluster */}
      <div className="pointer-events-auto absolute flex flex-col items-end gap-1.5" style={{ right: "max(8px, env(safe-area-inset-right))", bottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-end gap-1.5">
          <ActionBtn icon="special" label={t("game.specialBtn")} size={50 * scale} tone="plasma" cooldown={hud.specialCooldown} ready={hud.specialReady}
            onTap={() => { api.useSpecial(); vibrate(14); }} />
          <ActionBtn icon="flare" label={t("game.flareBtn")} size={42 * scale} tone="ember" badge={hud.flares} disabled={hud.flares <= 0}
            onTap={() => { api.useFlare(); vibrate(8); }} />
          {hud.bombs > 0 && <ActionBtn icon="bomb" label={t("game.bombs")} size={42 * scale} tone="slate" badge={hud.bombs}
            onTap={() => { api.dropBomb(); vibrate(10); }} />}
        </div>
        <div className="flex items-end gap-1.5">
          <ActionBtn icon="missile" label={t("game.missiles")} size={54 * scale} tone="ember" badge={hud.missiles} disabled={hud.missiles <= 0}
            onTap={() => { api.fireMissile(); vibrate(12); }} />
          <ActionBtn icon="gun" label={t("game.guns")} size={78 * scale} tone="flame" hold
            heat={hud.heat}
            onDown={() => { api.setGun(true); vibrate(6); }}
            onUp={() => api.setGun(false)} />
        </div>
        <div className="flex items-center gap-1.5">
          <ActionBtn icon="boost" label={t("game.afterburner")} size={42 * scale} tone="plasma" wide hold
            onDown={() => { api.setBoost(true); vibrate(6); }}
            onUp={() => api.setBoost(false)} />
          <div className="w-16 rounded border border-white/10 bg-black/40 px-1 py-0.5">
            <div className="flex items-center justify-between text-[6px] uppercase tracking-[0.1em] text-mist"><span>HEAT</span><span className={hud.heat > 85 ? "text-danger" : "text-mist"}>{hud.heat}</span></div>
            <Bar value={hud.heat} color={hud.heat > 85 ? "danger" : "flame"} height="h-1" className="mt-0.5" />
          </div>
        </div>
      </div>

      {/* pause overlay */}
      {hud.paused && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-ink/80 p-3 backdrop-blur-md">
          <Panel className="anim-pop w-full max-w-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display text-[9px] uppercase tracking-[0.24em] text-flame">{t("game.pause")}</div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ice">{t("game.pauseTitle")}</h2>
                <p className="text-[10px] text-mist">{t("game.pauseSub")}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-flame/40 bg-flame/10 text-flame"><Icon name="pause" className="h-5 w-5" /></div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <div className="rounded border border-white/10 bg-black/25 p-1.5 text-center"><div className="text-[7px] uppercase tracking-[0.1em] text-mist">{t("game.score")}</div><div className="font-display text-sm font-bold text-ice">{hud.score.toLocaleString()}</div></div>
              <div className="rounded border border-white/10 bg-black/25 p-1.5 text-center"><div className="text-[7px] uppercase tracking-[0.1em] text-mist">{t("game.kills")}</div><div className="font-display text-sm font-bold text-ice">{hud.kills}</div></div>
              <div className="rounded border border-white/10 bg-black/25 p-1.5 text-center"><div className="text-[7px] uppercase tracking-[0.1em] text-mist">{t("game.missionTime")}</div><div className="font-display text-sm font-bold text-ice">{fmt(hud.elapsed)}</div></div>
            </div>
            <div className="mt-3 space-y-1">
              <Slider label={t("game.autoAim")} value={settings.aimAssist} min={0} max={100} step={5} display={`${settings.aimAssist}%`} onChange={(v) => { setSetting("aimAssist", v); api.setAimAssist(v); }} />
              <Slider label={t("settings.controlSize")} value={settings.controlSize} min={80} max={130} step={5} display={`${settings.controlSize}%`} onChange={(v) => setSetting("controlSize", v)} />
            </div>
            <div className="mt-2 flex flex-col gap-1.5">
              <button onClick={() => { api.togglePause(); vibrate(10); }} className="clip-btn flex w-full items-center justify-center gap-2 border border-flame bg-gradient-to-b from-ember to-flame px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-[#1a0d02] transition hover:brightness-110">
                <Icon name="play" className="h-4 w-4" />{t("game.resume")}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button onClick={onRestart} className="flex items-center justify-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-ice transition hover:bg-white/10">
                  <Icon name="refresh" className="h-3.5 w-3.5" />{t("game.restart")}
                </button>
                <button onClick={() => { api.togglePause(); onQuit(); }} className="flex items-center justify-center gap-1.5 rounded border border-danger/40 bg-danger/10 px-3 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-danger transition hover:bg-danger/20">
                  <Icon name="home" className="h-3.5 w-3.5" />{t("game.abortMission")}
                </button>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[8px] uppercase tracking-[0.12em] text-mist/60">
              <span className="flex items-center gap-1"><Icon name="info" className="h-2.5 w-2.5" />{t("settings.accessibilityNote")}</span>
              <button onClick={() => { setSetting("vibration", !settings.vibration); toast(settings.vibration ? t("settings.off") : t("settings.on")); }} className="text-mist hover:text-ice">{t("settings.vibration")}: {settings.vibration ? t("settings.on") : t("settings.off")}</button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Radar({ hud }: { hud: HudState }) {
  const { t } = useStore();
  return (
    <div className="relative h-[86px] w-[86px] shrink-0 overflow-hidden rounded-full border border-white/20 bg-black/55 backdrop-blur sm:h-[96px] sm:w-[96px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(120,160,200,0.18)" strokeWidth="1" />
        <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(120,160,200,0.14)" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="15" fill="none" stroke="rgba(120,160,200,0.12)" strokeWidth="0.8" />
        <path d="M50 4v92M4 50h92" stroke="rgba(120,160,200,0.12)" strokeWidth="0.6" />
        <path d="M50 50 L96 50 A46 46 0 0 0 78 11 Z" fill="rgba(255,122,26,0.1)" />
        <circle cx="50" cy="50" r="2.4" fill="#ff7a1a" />
        {hud.radar.map((b, i) => (
          <g key={i}>
            {b.kind === "hostile" && <path d={`M${50 + b.x * 40} ${50 - b.y * 40} l3 5 -6 0 z`} fill={b.boss ? "#ff4d5e" : "#ff7a6a"} />}
            {b.kind === "ground" && <rect x={48 + b.x * 40} y={48 - b.y * 40} width="4" height="4" fill="#ffb340" transform={`rotate(45 ${50 + b.x * 40} ${50 - b.y * 40})`} />}
            {b.kind === "ally" && <circle cx={50 + b.x * 40} cy={50 - b.y * 40} r="2.4" fill="#6ef0a8" />}
            {b.kind === "pickup" && <circle cx={50 + b.x * 40} cy={50 - b.y * 40} r="1.7" fill="#45d6ff" />}
          </g>
        ))}
        <path d="M50 50 L50 4" stroke="rgba(255,122,26,0.55)" strokeWidth="1" className="anim-sweep" style={{ transformOrigin: "50px 50px" }} />
      </svg>
      <div className="absolute left-1 top-0.5 font-display text-[6px] uppercase tracking-[0.1em] text-mist/70">{t("game.radar")}</div>
      <div className="absolute bottom-0.5 right-1 font-display text-[6px] text-mist/60">{hud.targetName ? `${hud.targetDist}m` : ""}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Joystick({ api, scale, t, onVibrate }: { api: EngineApi; scale: number; t: (k: string) => string; onVibrate: (ms?: number) => void }) {
  const base = 108 * scale;
  const knob = 46 * scale;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const start = useRef({ x: 0, y: 0 });

  const update = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width / 2 - knob / 2 - 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > max) {
      dx = (dx / dist) * max;
      dy = (dy / dist) * max;
    }
    setPos({ x: dx, y: dy });
    api.setStick(dx / max, dy / max);
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    setActive(true);
    onVibrate(6);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      start.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    update(e.clientX, e.clientY);
  };
  const move = (e: React.PointerEvent) => {
    if (!active) return;
    update(e.clientX, e.clientY);
  };
  const up = (e: React.PointerEvent) => {
    setActive(false);
    setPos({ x: 0, y: 0 });
    api.setStick(0, 0);
    if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  };

  return (
    <div className="pointer-events-auto absolute" style={{ left: "max(8px, env(safe-area-inset-left))", bottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <div className="mb-1 flex items-center gap-1 pl-1 font-display text-[7px] uppercase tracking-[0.16em] text-mist/70"><Icon name="joystick" className="h-2.5 w-2.5 text-flame/70" />{t("settings.joystick")}</div>
      <div
        ref={ref}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={cn("relative rounded-full border-2 bg-black/35 backdrop-blur transition-colors", active ? "border-flame/70" : "border-white/20")}
        style={{ width: base, height: base, touchAction: "none" }}
        role="slider"
        aria-label={t("settings.joystick")}
      >
        <div className="absolute inset-2 rounded-full border border-white/10" />
        <div className="absolute left-1/2 top-1/2 h-[1px] w-3/4 -translate-x-1/2 -translate-y-1/2 bg-white/10" />
        <div className="absolute left-1/2 top-1/2 h-3/4 w-[1px] -translate-x-1/2 -translate-y-1/2 bg-white/10" />
        <div
          className={cn("absolute left-1/2 top-1/2 flex items-center justify-center rounded-full border-2 transition-transform", active ? "border-flame bg-flame/25 shadow-[0_0_18px_rgba(255,122,26,0.45)]" : "border-white/30 bg-white/10")}
          style={{ width: knob, height: knob, transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))` }}
        >
          <Icon name="plane" className="h-4 w-4 text-ice/80" />
        </div>
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 font-display text-[7px] text-mist/50">▲</div>
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 font-display text-[7px] text-mist/50">▼</div>
        <div className="absolute -left-4 top-1/2 -translate-y-1/2 font-display text-[7px] text-mist/50">◀</div>
        <div className="absolute -right-4 top-1/2 -translate-y-1/2 font-display text-[7px] text-mist/50">▶</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
interface ActionProps {
  icon: "gun" | "missile" | "special" | "flare" | "boost" | "bomb";
  label: string;
  size: number;
  tone: "flame" | "ember" | "plasma" | "slate";
  badge?: number;
  hold?: boolean;
  heat?: number;
  cooldown?: number;
  ready?: boolean;
  disabled?: boolean;
  wide?: boolean;
  onTap?: () => void;
  onDown?: () => void;
  onUp?: () => void;
}

function ActionBtn({ icon, label, size, tone, badge, hold, heat, cooldown, ready, disabled, wide, onTap, onDown, onUp }: ActionProps) {
  const [active, setActive] = useState(false);
  const tones = {
    flame: { ring: "#ff7a1a", bg: "from-[#ff9a45] to-[#e05c08]", text: "#1a0d02", glow: "rgba(255,122,26,0.55)" },
    ember: { ring: "#ffb340", bg: "from-[#ffcf7a] to-[#c07a12]", text: "#1a0d02", glow: "rgba(255,179,64,0.45)" },
    plasma: { ring: "#45d6ff", bg: "from-[#7ae4ff] to-[#1583a8]", text: "#04171d", glow: "rgba(69,214,255,0.5)" },
    slate: { ring: "#93a6bd", bg: "from-[#9fb2c8] to-[#4b6076]", text: "#08111b", glow: "rgba(147,166,189,0.4)" },
  }[tone];
  const cd = cooldown && cooldown > 0 ? Math.min(1, cooldown / 30) : 0;
  const ringValue = heat !== undefined ? Math.min(1, heat / 100) : cd;
  const ringColor = heat !== undefined && heat > 85 ? "#ff4d5e" : tones.ring;

  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setActive(true);
          if (hold) onDown?.();
          else onTap?.();
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          setActive(false);
          if (hold) onUp?.();
          if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }}
        onPointerCancel={() => { setActive(false); if (hold) onUp?.(); }}
        onContextMenu={(e) => e.preventDefault()}
        className={cn("relative flex touch-none items-center justify-center rounded-full border-2 transition-transform", active && "scale-95", disabled && "opacity-40")}
        style={{
          width: size, height: size,
          borderColor: ringColor,
          background: `conic-gradient(${ringColor} ${ringValue * 360}deg, rgba(0,0,0,0.55) 0)`,
          boxShadow: active ? `0 0 22px ${tones.glow}, inset 0 0 14px ${tones.glow}` : `0 0 10px rgba(0,0,0,0.6)`,
        }}
      >
        <div className={cn("flex h-[calc(100%-7px)] w-[calc(100%-7px)] flex-col items-center justify-center rounded-full bg-gradient-to-b", tones.bg)}>
          <Icon name={icon} className={cn(hold && icon === "gun" ? "h-8 w-8" : "h-5 w-5")} strokeWidth={2} />
          <span className="mt-0.5 font-display text-[6px] font-bold uppercase leading-none tracking-[0.06em]" style={{ color: tones.text }}>{label}</span>
        </div>
        {badge !== undefined && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-white/25 bg-ink px-1 font-display text-[8px] font-bold text-ice">{badge}</span>
        )}
        {cooldown !== undefined && cooldown > 0 && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 font-display text-[9px] font-bold text-ice">{Math.ceil(cooldown)}</span>
        )}
        {ready && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-toxic shadow-[0_0_6px_#6ef0a8]" />}
        {active && hold && <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/50" />}
      </button>
      {wide && <div className="h-0.5 w-full overflow-hidden rounded bg-white/15"><div className="h-full bg-plasma" style={{ width: "100%" }} /></div>}
    </div>
  );
}
