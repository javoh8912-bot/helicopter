import { useState } from "react";
import { AIRCRAFT, MISSIONS, UPGRADE_KEYS, resolveStats, upgradeCost } from "@/game/data";
import { Btn, Icon, Kicker, Panel, SectionLabel, Tag, TopBar } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

type Tab = "arch" | "balance" | "roadmap" | "build" | "assets";

const tabs: { id: Tab; label: string; icon: "layers" | "crosshair" | "compass" | "engine" | "brush" }[] = [
  { id: "arch", label: "Architecture", icon: "layers" },
  { id: "balance", label: "Balance sheet", icon: "crosshair" },
  { id: "roadmap", label: "Roadmap", icon: "compass" },
  { id: "build", label: "Build & export", icon: "engine" },
  { id: "assets", label: "Assets", icon: "brush" },
];

const scripts = [
  ["GameManager.cs", "Boot, scene state, pause, service locator", "src/App.tsx + src/store.tsx"],
  ["PlayerController.cs", "Arcade flight, throttle, boost, camera rig", "src/game/engine.ts → updatePlayer / updateCamera"],
  ["WeaponSystem.cs", "Gun heat, missile racks, bombs, pooling", "engine.ts → updateWeapons / fireGun / fireMissile"],
  ["LockOnSystem.cs", "Forward-cone soft lock, lock timer, reticle", "engine.ts → updateLock / nearestTarget"],
  ["EnemyAI.cs", "Patrol → Detect → Chase → Attack → Evade FSM", "engine.ts → updateEnemies"],
  ["BossController.cs", "Phase graph, telegraphs, weak points", "engine.ts → updateBoss"],
  ["MissionManager.cs", "Objectives, waves, stars, results", "engine.ts → updateMission / finishMission"],
  ["SaveSystem.cs", "Local JSON + cloud adapter interface", "src/game/data.ts → loadSave / persistSave"],
  ["Localization.cs", "String tables, runtime language switch", "src/game/i18n.ts"],
  ["AudioManager.cs", "Engine loop, positional SFX, radio chatter", "src/game/audio.ts"],
];

const roadmap = [
  { phase: "Launch", window: "Week 0", items: ["Zone 1–5 campaign, 50 missions", "10 aircraft, 5 upgrade tracks", "Bosses, stars, daily rewards", "Store, achievements, localization"], done: true },
  { phase: "Season 01", window: "Week 2", items: ["New zone: Arctic Foundry", "6 aircraft paint skins", "Weekly challenges + ladder rewards", "Cloud save (Play Games / Game Center)"], done: false },
  { phase: "Season 02", window: "Week 6", items: ["Co-op sortie mode (2 players)", "Ace difficulty + reverse missions", "New enemy: stealth drone carrier", "Seasonal battle pass (cosmetic only)"], done: false },
  { phase: "Live ops", window: "Week 10", items: ["PvP dogfight (async ghost + live)", "Clan squadrons & leaderboards", "Player-created missions", "Spectator replays"], done: false },
  { phase: "Platform", window: "Week 14", items: ["Steam / Epic PC release", "Controller remapping, 120 Hz", "Tablet HUD layout, foldable support", "Accessibility audit (WCAG-inspired)"], done: false },
];

const placeholders = [
  ["Aircraft meshes", "10 player jets + 9 enemy models", "Procedural primitive stand-ins shipped", "In-house hard-surface team; 12–16 weeks"],
  ["Zone environments", "5 skyboxes, terrain kits, city kit", "Shader sky dome + low-poly terrain", "Hybrid: terrain tools + outsourced kitbash"],
  ["VFX", "Missiles, flares, EMP, beam, impacts", "GPU particle field placeholders", "In-house VFX artist; Houdini/Unity VFX Graph"],
  ["UI art", "HUD, icons, radar, menus", "SVG icon set + CSS HUD", "In-house UI artist + motion designer"],
  ["Audio", "Zone scores, radio chatter, SFX", "Web Audio synthesis", "Composer + VO studio; middleware (FMOD/Wwise)"],
  ["Animation", "Flight rigs, damage states, cockpit", "Procedural bank/pitch", "In-house animator; 6–8 weeks"],
];

export default function Docs() {
  const { save, go, t } = useStore();
  const [tab, setTab] = useState<Tab>("arch");
  const [copied, setCopied] = useState("");

  const copy = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1600);
  };

  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(69,214,255,0.08),transparent_50%),radial-gradient(circle_at_80%_60%,rgba(255,122,26,0.06),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1200px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("docs.title")} subtitle={t("docs.kicker")} backLabel={t("nav.back")} right={<Tag tone="flame">v0.9.4</Tag>} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <Kicker>{t("docs.kicker")}</Kicker>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("docs.title")}</h1>
          <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-mist">{t("docs.sub")}</p>

          <div className="mt-3 flex gap-1 overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-1 no-scrollbar">
            {tabs.map((tb) => (
              <button key={tb.id} onClick={() => setTab(tb.id)} className={cn("flex shrink-0 items-center justify-center gap-1.5 rounded px-3 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition", tab === tb.id ? "bg-flame text-[#1a0d02]" : "text-mist hover:bg-white/5")}>
                <Icon name={tb.icon} className="h-3.5 w-3.5" />{tb.label}
              </button>
            ))}
          </div>

          {tab === "arch" && (
            <div className="mt-3 grid gap-2.5 lg:grid-cols-[1fr_1.1fr]">
              <div className="space-y-2.5">
                <Panel className="p-3">
                  <SectionLabel right={<Tag tone="plasma">Web slice</Tag>}>{t("docs.structure")}</SectionLabel>
                  <p className="text-[10px] leading-relaxed text-mist">Production targets Unity 2022 LTS + URP with C# and ScriptableObjects. This browser build mirrors the same architecture in TypeScript modules so the design can be validated before content production.</p>
                  <pre className="mt-2 max-h-[290px] overflow-auto scroll-thin rounded border border-white/10 bg-black/45 p-2 font-mono text-[9px] leading-relaxed text-ice/85">{`Assets/_Skystrike/
├─ Art/            aircraft, zones, props
├─ Animation/      flight rigs, damage
├─ Audio/          music, SFX, radio VO
├─ Code/
│  ├─ Core/        GameManager, SaveSystem,
│  │               ObjectPool, ServiceLocator
│  ├─ Player/      PlayerController, FlightModel
│  ├─ Combat/      Weapons, LockOn, Damage
│  ├─ Enemies/     EnemyAI, BossController
│  ├─ Missions/    MissionManager, Stars
│  ├─ UI/          UIManager, HUD, Router
│  ├─ Data/        ScriptableObject definitions
│  └─ Audio/       AudioManager, RadioChatter
├─ Data/           balance.json, strings/*.json
├─ Docs/           architecture, balance, roadmap
└─ Scenes/         Boot, Menu, Hangar, Combat`}</pre>
                  <button onClick={() => copy("Assets/_Skystrike/Code/Player/PlayerController.cs", "tree")} className="mt-1.5 flex items-center gap-1 text-[8px] uppercase tracking-[0.14em] text-mist hover:text-flame"><Icon name="file" className="h-2.5 w-2.5" />{copied === "tree" ? "copied" : "copy structure"}</button>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel>{t("docs.architecture")}</SectionLabel>
                  <div className="space-y-1.5">
                    {[
                      ["Component-based actors", "Aircraft, enemies, pickups and bosses are composition roots; stats come from data assets."],
                      ["Object pooling", "Bullets, missiles, bombs, flares, particles and explosion rings are pre-allocated."],
                      ["Deterministic balance", "Damage, health, speed, upgrade costs and rewards are data-driven, never hardcoded in UI."],
                      ["Mobile-first HUD", "All controls are thumb-reachable; joystick/tilt are interchangeable input providers."],
                      ["60 FPS budget", "Low-poly silhouettes, instanced clouds/buildings, fog culling, capped DPR, pooled VFX."],
                    ].map(([a, b]) => (
                      <div key={a} className="flex gap-2">
                        <Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-toxic" />
                        <div><div className="font-display text-[10px] font-semibold uppercase tracking-[0.08em] text-ice">{a}</div><div className="text-[9px] leading-relaxed text-mist">{b}</div></div>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
              <div className="space-y-2.5">
                <Panel className="p-3">
                  <SectionLabel right={<Tag tone="slate">{scripts.length} systems</Tag>}>Core scripts</SectionLabel>
                  <div className="overflow-x-auto scroll-thin">
                    <table className="w-full text-left">
                      <thead><tr className="text-[7px] uppercase tracking-[0.14em] text-mist/60"><th className="pb-1 pr-2">Unity script</th><th className="pb-1 pr-2">Responsibility</th><th className="pb-1">Web equivalent</th></tr></thead>
                      <tbody>
                        {scripts.map(([a, b, c]) => (
                          <tr key={a} className="border-t border-white/[0.05] align-top">
                            <td className="py-1.5 pr-2 font-mono text-[8px] text-plasma/90">{a}</td>
                            <td className="py-1.5 pr-2 text-[8px] leading-relaxed text-mist">{b}</td>
                            <td className="py-1.5 font-mono text-[8px] leading-relaxed text-ice/70">{c}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel right={<Tag tone="flame">{MISSIONS.length} missions</Tag>}>Data assets</SectionLabel>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      ["AircraftDefinition", "10", "stats, special, paint, price"],
                      ["ZoneDefinition", "5", "palette, weather, enemy set"],
                      ["EnemyDefinition", "9", "hp, damage, AI tier, missiles"],
                      ["BossDefinition", "6", "phases, weak points, rewards"],
                      ["MissionDefinition", "50", "type, count, par, rewards"],
                      ["UpgradeTable", "5×10", "cost curves, stat deltas"],
                    ].map(([a, b, c]) => (
                      <div key={a} className="rounded border border-white/10 bg-black/20 p-1.5">
                        <div className="flex items-center justify-between"><span className="font-mono text-[8px] text-plasma/90">{a}</span><span className="font-display text-[8px] font-bold text-ember">{b}</span></div>
                        <div className="text-[7px] text-mist/70">{c}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Tag tone="slate">ScriptableObject</Tag><Tag tone="slate">JSON save v1</Tag><Tag tone="slate">String table ×4</Tag><Tag tone="flame">Cloud-ready</Tag>
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {tab === "balance" && (
            <div className="mt-3 space-y-2.5">
              <Panel className="p-3">
                <SectionLabel right={<span className="text-[9px] text-mist">{t("upgrade.sub")}</span>}>Aircraft base balance (level 1, zero upgrades)</SectionLabel>
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[700px] text-left">
                    <thead><tr className="text-[7px] uppercase tracking-[0.14em] text-mist/60"><th className="pb-1.5 pr-2">Aircraft</th><th className="pb-1.5 pr-2">Role</th><th className="pb-1.5 pr-2 text-center">HP</th><th className="pb-1.5 pr-2 text-center">Armor</th><th className="pb-1.5 pr-2 text-center">Gun DMG</th><th className="pb-1.5 pr-2 text-center">MSL</th><th className="pb-1.5 pr-2 text-center">Special CD</th><th className="pb-1.5 text-right">Coins</th></tr></thead>
                    <tbody>
                      {AIRCRAFT.map((a) => {
                        const s = resolveStats(a, { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 });
                        return (
                          <tr key={a.id} className="border-t border-white/[0.05]">
                            <td className="py-1.5 pr-2 font-display text-[9px] font-semibold uppercase tracking-[0.06em] text-ice">{a.name}</td>
                            <td className="py-1.5 pr-2 text-[8px] text-mist">{a.role}</td>
                            <td className="py-1.5 pr-2 text-center font-display text-[9px] text-ice">{s.maxHealth}</td>
                            <td className="py-1.5 pr-2 text-center font-display text-[9px] text-plasma">{s.maxArmor}</td>
                            <td className="py-1.5 pr-2 text-center font-display text-[9px] text-ember">{s.gunDamage.toFixed(1)}</td>
                            <td className="py-1.5 pr-2 text-center font-display text-[9px] text-ice">{s.missiles}</td>
                            <td className="py-1.5 pr-2 text-center font-display text-[9px] text-mist">{s.specialCooldown.toFixed(0)}s</td>
                            <td className="py-1.5 text-right font-display text-[9px] text-ember">{a.priceCoins.toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>
              <div className="grid gap-2.5 lg:grid-cols-2">
                <Panel className="p-3">
                  <SectionLabel>Formulas</SectionLabel>
                  <div className="space-y-1.5 font-mono text-[8px] leading-relaxed text-mist">
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">health</span> = 88 + armor×9 + armorLvl×13</div>
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">gunDamage</span> = 6.5 + firepower×1.55 + gunsLvl×1.15</div>
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">maxSpeed</span> = 52 + speed×4.2 + engineLvl×2.4 (units/s)</div>
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">specialCD</span> = max(8, 26 − special×1.15 − specialLvl×1.5)</div>
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">upgradeCost</span> = 480 × 1.46^(level−1) × category × aircraftFactor</div>
                    <div className="rounded bg-black/30 p-1.5"><span className="text-plasma">stars</span> = 1 + hull≥50% + time ≤ par</div>
                  </div>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel>Upgrade cost curve · Falcon X-1</SectionLabel>
                  <div className="space-y-1">
                    {UPGRADE_KEYS.map((key) => (
                      <div key={key} className="flex items-center gap-2">
                        <span className="w-14 font-display text-[8px] uppercase tracking-[0.1em] text-mist">{key}</span>
                        <div className="flex flex-1 gap-0.5">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lv) => (
                            <div key={lv} className="flex-1 rounded-sm bg-gradient-to-t from-flame to-ember" style={{ height: 4 + Math.log2(upgradeCost(AIRCRAFT[0], lv, key) / 400) * 3 }} title={`${lv}→${lv + 1}: ${upgradeCost(AIRCRAFT[0], lv, key)}`} />
                          ))}
                        </div>
                        <span className="w-14 text-right font-display text-[8px] text-ember">{upgradeCost(AIRCRAFT[0], 1, key).toLocaleString()}→{upgradeCost(AIRCRAFT[0], 9, key).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded border border-white/10 bg-black/20 px-2 py-1.5">
                    <span className="text-[8px] uppercase tracking-[0.12em] text-mist">Total to max one aircraft</span>
                    <span className="flex items-center gap-1 font-display text-[10px] font-semibold text-ember"><Icon name="coins" className="h-3 w-3" />{UPGRADE_KEYS.reduce((sum, k) => sum + Array.from({ length: 9 }, (_, i) => upgradeCost(AIRCRAFT[0], i + 1, k)).reduce((a, b) => a + b, 0), 0).toLocaleString()}</span>
                  </div>
                </Panel>
                <Panel className="p-3 lg:col-span-2">
                  <SectionLabel right={<Tag tone="slate">CSV exportable</Tag>}>Mission reward curve</SectionLabel>
                  <div className="overflow-x-auto scroll-thin">
                    <table className="w-full min-w-[600px] text-left">
                      <thead><tr className="text-[7px] uppercase tracking-[0.14em] text-mist/60"><th className="pb-1.5 pr-2">Mission</th><th className="pb-1.5 pr-2">Type</th><th className="pb-1.5 pr-2 text-center">Par</th><th className="pb-1.5 pr-2 text-center">Base coins</th><th className="pb-1.5 pr-2 text-center">First gems</th><th className="pb-1.5 text-center">Threat</th></tr></thead>
                      <tbody>
                        {MISSIONS.slice(0, 10).map((m) => (
                          <tr key={m.id} className="border-t border-white/[0.05]">
                            <td className="py-1 pr-2 text-[8px] text-ice">{m.name}</td>
                            <td className="py-1 pr-2 text-[8px] text-mist">{m.type}</td>
                            <td className="py-1 pr-2 text-center font-display text-[8px] text-ice">{m.parTime}s</td>
                            <td className="py-1 pr-2 text-center font-display text-[8px] text-ember">{m.reward.coins}</td>
                            <td className="py-1 pr-2 text-center font-display text-[8px] text-plasma">{m.firstGems}</td>
                            <td className="py-1 text-center"><Tag tone={m.tier === "ace" ? "danger" : m.tier === "veteran" ? "flame" : "slate"}>{m.tier}</Tag></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {tab === "roadmap" && (
            <div className="mt-3 space-y-2.5">
              <Panel className="p-3">
                <SectionLabel right={<Tag tone="flame">{save.stats.missionsWon} sorties</Tag>}>Post-launch roadmap</SectionLabel>
                <div className="relative space-y-2 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-white/10">
                  {roadmap.map((r) => (
                    <div key={r.phase} className="relative flex gap-3 pl-0">
                      <div className={cn("relative z-10 mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", r.done ? "border-toxic bg-toxic text-ink" : "border-flame/50 bg-ink")}>
                        {r.done && <Icon name="check" className="h-2 w-2" />}
                      </div>
                      <div className="min-w-0 flex-1 rounded border border-white/10 bg-black/20 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-ice">{r.phase}</span>
                          <span className="font-display text-[8px] uppercase tracking-[0.12em] text-flame">{r.window}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.items.map((i) => <Tag key={i} tone="slate">{i}</Tag>)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Panel className="p-3">
                  <SectionLabel>PvP dogfight design</SectionLabel>
                  <p className="text-[10px] leading-relaxed text-mist">Async ghost duels at launch: players race a recorded flight path and score against its ghost. Live 1v1 uses a rollback-friendly deterministic arcade model, 90-second rounds, one map per zone, and no stat advantage from upgrades (normalized stats).</p>
                  <div className="mt-2 flex flex-wrap gap-1"><Tag tone="plasma">Rollback</Tag><Tag tone="slate">90s rounds</Tag><Tag tone="slate">Normalized stats</Tag><Tag tone="toxic">Cosmetic rewards</Tag></div>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel>Live-ops cadence</SectionLabel>
                  <ul className="space-y-1 text-[10px] leading-relaxed text-mist">
                    <li>• Weekly: 3 rotating daily missions + ladder reset.</li>
                    <li>• Monthly: new paint set, boss rematch, challenge.</li>
                    <li>• Quarterly: new zone (10 missions + boss) and aircraft.</li>
                    <li>• Every season: balance pass on weapon time-to-kill.</li>
                  </ul>
                </Panel>
              </div>
            </div>
          )}

          {tab === "build" && (
            <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
              <Panel className="p-3">
                <SectionLabel right={<Tag tone="flame">Android</Tag>}>Android export</SectionLabel>
                <ol className="space-y-1.5">
                  {[
                    "Unity 2022.3 LTS, 2D/URP template. Switch platform to Android, texture compression ASTC.",
                    "Player Settings: IL2CPP, ARM64, Target API 34+, Vulkan + GLES3 fallback, 60 Hz.",
                    "Set package name com.zyvora.skystrike, version 0.9.4, keystore in CI secrets.",
                    "URP asset: forward renderer, HDR on, MSAA 2x, shadows medium, no realtime GI.",
                    "Build App Bundle (.aab); test on a mid-range device (Snapdragon 6-series / 4 GB RAM).",
                    "Upload to Play Console internal track; run pre-launch report and 60 FPS capture.",
                  ].map((s, i) => <li key={i} className="flex gap-2 text-[9px] leading-relaxed text-mist"><span className="font-display text-flame">{i + 1}.</span>{s}</li>)}
                </ol>
              </Panel>
              <Panel className="p-3">
                <SectionLabel right={<Tag tone="plasma">iOS</Tag>}>iOS export</SectionLabel>
                <ol className="space-y-1.5">
                  {["Switch platform to iOS; target minimum iOS 14, Metal API, ARM64.", "Player Settings: bundle id, signing team, camera/motion usage descriptions.", "Enable Push + Game Center capability for cloud saves and leaderboards.", "Build Xcode project, archive with Release config, validate symbols.", "Upload via Transporter / Xcode; TestFlight internal group first.", "Check thermal throttling at 20-minute session; verify landscape default."].map((s, i) => <li key={i} className="flex gap-2 text-[9px] leading-relaxed text-mist"><span className="font-display text-flame">{i + 1}.</span>{s}</li>)}
                </ol>
              </Panel>
              <Panel className="p-3">
                <SectionLabel right={<Tag tone="toxic">Web</Tag>}>This WebGL build</SectionLabel>
                <div className="space-y-1.5 font-mono text-[8px] leading-relaxed">
                  <div className="rounded bg-black/40 p-1.5 text-ice">npm install</div>
                  <div className="rounded bg-black/40 p-1.5 text-ice">npm run dev <span className="text-mist"># local preview</span></div>
                  <div className="rounded bg-black/40 p-1.5 text-ice">npm run build <span className="text-mist"># single-file dist</span></div>
                </div>
                <p className="mt-2 text-[9px] leading-relaxed text-mist">The deploy target serves <span className="font-mono text-plasma">dist/index.html</span>. Three.js, React and Tailwind are bundled; procedural art and Web Audio keep the payload small.</p>
              </Panel>
              <Panel className="p-3">
                <SectionLabel>Performance checklist</SectionLabel>
                <div className="space-y-1">
                  {["Pool all projectiles, VFX and enemies", "Cap DPR at 1.8; reduce effects option", "Fog culling 420–2100 units", "Instanced buildings and clouds", "No per-frame allocations in hot loops", "Profile on 4 GB Android + iPhone SE class hardware"].map((c) => (
                    <div key={c} className="flex items-center gap-1.5 text-[9px] text-mist"><Icon name="check" className="h-3 w-3 text-toxic" />{c}</div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          {tab === "assets" && (
            <div className="mt-3 space-y-2.5">
              <Panel className="p-3">
                <SectionLabel right={<Tag tone="slate">{placeholders.length} categories</Tag>}>{t("docs.placeholder")}</SectionLabel>
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[640px] text-left">
                    <thead><tr className="text-[7px] uppercase tracking-[0.14em] text-mist/60"><th className="pb-1.5 pr-2">Category</th><th className="pb-1.5 pr-2">Scope</th><th className="pb-1.5 pr-2">Current placeholder</th><th className="pb-1.5">Sourcing plan</th></tr></thead>
                    <tbody>
                      {placeholders.map(([a, b, c, d]) => (
                        <tr key={a} className="border-t border-white/[0.05] align-top">
                          <td className="py-1.5 pr-2 font-display text-[9px] font-semibold uppercase tracking-[0.06em] text-ice">{a}</td>
                          <td className="py-1.5 pr-2 text-[8px] text-mist">{b}</td>
                          <td className="py-1.5 pr-2 text-[8px] text-mist">{c}</td>
                          <td className="py-1.5 text-[8px] text-mist">{d}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Panel className="p-3">
                  <SectionLabel>In-house</SectionLabel>
                  <p className="text-[10px] leading-relaxed text-mist">Original aircraft silhouettes, zone art direction, UI, VFX and balance. Core IP stays with the studio; no third-party jet designs.</p>
                  <div className="mt-1.5 flex flex-wrap gap-1"><Tag tone="flame">Original IP</Tag><Tag tone="slate">Full ownership</Tag></div>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel>Marketplace</SectionLabel>
                  <p className="text-[10px] leading-relaxed text-mist">Environment kitbash and generic SFX only. Every asset re-authored or recolored in-engine; licenses tracked in <span className="font-mono text-plasma">Docs/licenses.csv</span>.</p>
                  <div className="mt-1.5 flex flex-wrap gap-1"><Tag tone="plasma">License audit</Tag><Tag tone="slate">Re-authored</Tag></div>
                </Panel>
                <Panel className="p-3">
                  <SectionLabel>Freelance</SectionLabel>
                  <p className="text-[10px] leading-relaxed text-mist">Aircraft hard-surface, composer for five zone scores, VO for radio chatter. Milestone-based contracts with source files delivered.</p>
                  <div className="mt-1.5 flex flex-wrap gap-1"><Tag tone="toxic">Milestones</Tag><Tag tone="slate">Source files</Tag></div>
                </Panel>
              </div>
              <Panel className="p-3">
                <SectionLabel>Deliverables mapping</SectionLabel>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {[
                    ["Full project structure + core scripts", true, "Assets tree above; web equivalents shipped in src/"],
                    ["Data for 10 aircraft, 5 zones, enemies", true, "data.ts / models.ts"],
                    ["Playable slice: Zone 1 + boss + 2 aircraft", true, "All 5 zones playable; Falcon X-1 & Viper MK2 owned"],
                    ["Placeholder asset list + sourcing plan", true, "This tab"],
                    ["Balancing spreadsheet", true, "Balance tab + Docs/balancing.csv"],
                    ["Android / iOS build guide", true, "Build & export tab"],
                    ["Post-launch roadmap", true, "Roadmap tab"],
                  ].map(([label, done, note]) => (
                    <div key={label as string} className="flex items-start gap-1.5 rounded border border-white/10 bg-black/20 p-1.5">
                      <Icon name={done ? "check" : "radar"} className={cn("mt-0.5 h-3 w-3 shrink-0", done ? "text-toxic" : "text-mist")} />
                      <div><div className="text-[9px] text-ice">{label as string}</div><div className="text-[8px] text-mist/70">{note as string}</div></div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2">
            <span className="text-[8px] uppercase tracking-[0.14em] text-mist/50">SKYSTRIKE · Aerial Warfare · Original IP © 2026 Zyvora Labs</span>
            <Btn size="xs" variant="ghost" icon="close" onClick={() => go("menu")}>{t("docs.close")}</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
