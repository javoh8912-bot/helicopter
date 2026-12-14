import { useEffect } from "react";
import { StoreProvider, useStore } from "@/store";
import { Icon } from "@/components/ui";
import MainMenu from "@/screens/MainMenu";
import { ZoneSelect, MissionSelect } from "@/screens/WorldTour";
import { Hangar, UpgradeBay } from "@/screens/Hangar";
import Briefing from "@/screens/Briefing";
import GameView from "@/screens/GameView";
import Results from "@/screens/Results";
import { Shop, SettingsScreen, Achievements, Leaderboard, Daily } from "@/screens/Meta";
import Docs from "@/screens/Docs";
import { cn } from "@/utils/cn";

function Splash({ onDone }: { onDone: () => void }) {
  return (
    <button onClick={onDone} className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-ink">
      <div className="pointer-events-none absolute inset-0">
        <img src="/images/hero.jpg" alt="" className="h-full w-full scale-110 object-cover opacity-40 blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/80 to-ink" />
        <div className="absolute inset-0 grid-bg opacity-25" />
        <div className="scanlines absolute inset-0" />
      </div>
      <div className="relative flex flex-col items-center text-center">
        <div className="relative mb-4 flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 rotate-45 border border-flame/40" />
          <span className="absolute inset-2 rotate-45 border border-flame/20" />
          <Icon name="plane" className="relative h-8 w-8 text-flame" />
        </div>
        <div className="font-display text-[9px] font-semibold uppercase tracking-[0.5em] text-flame">ZYVORA LABS PRESENTS</div>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,10vw,5.5rem)] font-bold uppercase leading-none tracking-[-0.02em]">
          <span className="bg-gradient-to-b from-white via-ice to-[#8fa6bf] bg-clip-text text-transparent">SKY</span>
          <span className="bg-gradient-to-b from-ember via-flame to-[#c94f0a] bg-clip-text text-transparent">STRIKE</span>
        </h1>
        <div className="mt-1 flex items-center gap-2">
          <span className="h-px w-8 bg-flame/70" />
          <span className="font-display text-[10px] uppercase tracking-[0.44em] text-mist">AERIAL WARFARE</span>
          <span className="h-px w-8 bg-flame/70" />
        </div>
        <div className="mt-8 h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/3 animate-[ss-marquee_1.1s_linear_infinite] rounded-full bg-gradient-to-r from-transparent via-flame to-transparent" />
        </div>
        <div className="mt-3 font-display text-[8px] uppercase tracking-[0.3em] text-mist/60">INITIALIZING FLIGHT SYSTEMS…</div>
        <div className="mt-6 text-[8px] uppercase tracking-[0.2em] text-mist/40">Tap anywhere to continue</div>
      </div>
      <div className="absolute bottom-4 font-display text-[8px] uppercase tracking-[0.2em] text-mist/40">Web vertical slice · v0.9.4 · Original IP © 2026 Zyvora Labs</div>
    </button>
  );
}

function Toasts() {
  const { toasts } = useStore();
  const tones = {
    flame: "border-flame/40 bg-flame/15 text-ember",
    toxic: "border-toxic/40 bg-toxic/15 text-toxic",
    plasma: "border-plasma/40 bg-plasma/15 text-plasma",
    danger: "border-danger/40 bg-danger/15 text-danger",
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(10px,env(safe-area-inset-top))] z-[100] flex flex-col items-center gap-1.5 px-3">
      {toasts.map((toast) => (
        <div key={toast.id} className={cn("anim-pop flex items-center gap-2 rounded-md border px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] shadow-lg backdrop-blur", tones[toast.tone])}>
          <Icon name="info" className="h-3.5 w-3.5" />
          {toast.msg}
        </div>
      ))}
    </div>
  );
}

function Shell() {
  const { screen, go } = useStore();

  useEffect(() => {
    if (screen !== "splash") return;
    const t = window.setTimeout(() => go("menu"), 2400);
    return () => window.clearTimeout(t);
  }, [screen, go]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-ink text-ice">
      {screen === "splash" && <Splash onDone={() => go("menu")} />}
      {screen === "menu" && <MainMenu />}
      {screen === "zones" && <ZoneSelect />}
      {screen === "missions" && <MissionSelect />}
      {screen === "briefing" && <Briefing />}
      {screen === "game" && <GameView />}
      {screen === "results" && <Results />}
      {screen === "hangar" && <Hangar />}
      {screen === "upgrade" && <UpgradeBay />}
      {screen === "shop" && <Shop />}
      {screen === "settings" && <SettingsScreen />}
      {screen === "achievements" && <Achievements />}
      {screen === "leaderboard" && <Leaderboard />}
      {screen === "daily" && <Daily />}
      {screen === "docs" && <Docs />}
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
