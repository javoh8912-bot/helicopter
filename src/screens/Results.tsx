import { useMemo, useState } from "react";
import { AIRCRAFT_BY_ID, MISSION_BY_ID, ZONE_BY_ID, missionsForZone } from "@/game/data";
import { objectiveLabel } from "@/game/i18n";
import { Btn, Currency, Icon, Kicker, Panel, Tag } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

export default function Results() {
  const { save, result, go, setZoneId, setMissionId, addCurrency, redeploy, toast, lang, t } = useStore();
  const [doubled, setDoubled] = useState(false);
  const [adGems, setAdGems] = useState(false);

  const mission = result ? MISSION_BY_ID[result.missionId] : MISSION_BY_ID["azure-1"];
  const zone = result ? ZONE_BY_ID[MISSION_BY_ID[result.missionId]?.zoneId ?? "azure"] : ZONE_BY_ID["azure"];
  const aircraft = result ? AIRCRAFT_BY_ID[result.aircraftId] : AIRCRAFT_BY_ID["falcon-x1"];
  const next = useMemo(() => {
    const list = missionsForZone(mission.zoneId);
    return list.find((m) => m.index === mission.index + 1) ?? null;
  }, [mission]);
  const best = save.bestScore[mission.id] ?? 0;
  const isBest = Boolean(result?.win) && (result?.score ?? 0) >= best;

  if (!result) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-ink p-6 text-center">
        <Icon name="warning" className="h-8 w-8 text-flame" />
        <div className="font-display text-sm uppercase tracking-[0.2em] text-ice">No sortie data</div>
        <Btn onClick={() => go("zones")}>Return to zones</Btn>
      </div>
    );
  }

  const baseCoins = mission.reward.coins;
  const combatCoins = Math.max(0, result.coins - baseCoins);
  const starCoins = result.stars * 45;

  return (
    <div className="relative h-full overflow-y-auto scroll-thin">
      <div className="pointer-events-none absolute inset-0">
        <img src={zone.image} alt="" className="h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/95 via-ink/90 to-ink" />
        <div className="absolute inset-0 grid-bg opacity-25" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[1100px] flex-col px-3 py-3 sm:px-6 sm:py-5">
        <div className="safe-top flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-flame/40 bg-flame/10 text-flame"><Icon name="plane" className="h-4 w-4" /></div>
            <div>
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-ice">SKYSTRIKE</div>
              <div className="font-display text-[7px] uppercase tracking-[0.28em] text-flame/80">AFTER ACTION REPORT</div>
            </div>
          </div>
          <Currency coins={save.coins} gems={save.gems} />
        </div>

        <div className="mt-4 grid flex-1 gap-3 lg:grid-cols-[1.05fr_0.95fr]">
          {/* outcome */}
          <Panel className={cn("relative overflow-hidden", result.win ? "border-toxic/25" : "border-danger/30")}>
            <div className={cn("relative h-28 px-4 py-3", result.win ? "bg-gradient-to-r from-toxic/20 via-toxic/5 to-transparent" : "bg-gradient-to-r from-danger/20 via-danger/5 to-transparent")}>
              <div className="absolute inset-0 grid-bg opacity-20" />
              <div className="relative flex items-start justify-between">
                <div>
                  <Kicker>{zone.name} · MISSION {String(mission.index).padStart(2, "0")}</Kicker>
                  <h1 className={cn("mt-0.5 font-display text-2xl font-bold uppercase leading-none tracking-[0.02em] sm:text-3xl", result.win ? "text-toxic" : "text-danger")}>
                    {result.win ? t("results.victory") : t("results.defeat")}
                  </h1>
                  <div className="mt-1 font-display text-sm font-semibold uppercase tracking-[0.1em] text-ice">{result.missionName}</div>
                  <div className="text-[10px] text-mist">{result.reason} · {aircraft.name}</div>
                </div>
                <div className={cn("flex h-12 w-12 items-center justify-center rounded-full border", result.win ? "border-toxic/50 bg-toxic/10 text-toxic" : "border-danger/50 bg-danger/10 text-danger")}>
                  <Icon name={result.win ? "trophy" : "skull"} className="h-6 w-6" />
                </div>
              </div>
            </div>
            <div className="space-y-3 p-3">
              <div className="flex items-center justify-between rounded border border-white/10 bg-black/25 px-3 py-2">
                <div>
                  <div className="text-[8px] uppercase tracking-[0.18em] text-mist">{t("results.stars")}</div>
                  <div className="mt-1 flex items-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className={cn("anim-pop", i < result.stars ? "text-ember" : "text-white/12")} style={{ animationDelay: `${i * 160}ms` }}>
                        <Icon name="star" size={30} strokeWidth={1.4} className={i < result.stars ? "drop-shadow-[0_0_10px_rgba(255,179,64,0.55)]" : ""} />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[8px] uppercase tracking-[0.18em] text-mist">{t("results.score")}</div>
                  <div className="font-display text-2xl font-bold text-ice">{result.score.toLocaleString()}</div>
                  {isBest && <Tag tone="flame"><Icon name="star" className="h-2.5 w-2.5" />{t("results.newBest")}</Tag>}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <Metric icon="clock" label={t("results.time")} value={`${Math.floor(result.time / 60)}:${String(Math.floor(result.time % 60)).padStart(2, "0")}`} />
                <Metric icon="crosshair" label={t("results.kills")} value={String(result.kills)} />
                <Metric icon="target" label={t("missions.objective")} value={`${result.stars}/3`} />
              </div>

              <div className="rounded border border-white/10 bg-black/25 p-2">
                <div className="mb-1 flex items-center gap-1 font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-mist"><Icon name="flag" className="h-3 w-3 text-flame" />{t("results.objectives")}</div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[10px]">
                    <Icon name={result.win ? "check" : "close"} className={cn("h-3 w-3 shrink-0", result.win ? "text-toxic" : "text-danger")} />
                    <span className="text-ice">{objectiveLabel(lang, mission)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-mist">
                    <Icon name="info" className="h-3 w-3 shrink-0 text-mist" />
                    <span>{result.bonus}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded border border-flame/20 bg-flame/[0.06] px-2 py-1.5 text-[9px] text-mist">
                <Icon name="info" className="h-3.5 w-3.5 shrink-0 text-flame" />
                {lang === "en"
                  ? "Rewards are banked automatically. Progress is saved locally on this device."
                  : "Mukofotlar avtomatik saqlanadi. Taraqqiyot ushbu qurilmada saqlanadi."}
              </div>
            </div>
          </Panel>

          {/* rewards + actions */}
          <div className="space-y-2.5">
            <Panel className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-mist"><Icon name="coins" className="h-3.5 w-3.5 text-ember" />{t("results.rewards")}</div>
                {result.firstClear && <Tag tone="flame">{t("results.firstClear")}</Tag>}
              </div>
              <div className="mt-2 space-y-1.5">
                <RewardRow label={t("results.base")} value={`${baseCoins}`} icon="coins" />
                <RewardRow label={t("results.starsBonus")} value={`+${starCoins}`} icon="star" />
                <RewardRow label={t("results.bonus")} value={`+${Math.max(0, combatCoins - starCoins)}`} icon="bolt" />
                <div className="my-1 h-px bg-white/10" />
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ice">{t("results.total")}</span>
                  <span className="flex items-center gap-3 font-display text-sm font-bold">
                    <span className="flex items-center gap-1 text-ember"><Icon name="coins" className="h-4 w-4" />{result.coins.toLocaleString()}</span>
                    {result.gems > 0 && <span className="flex items-center gap-1 text-plasma"><Icon name="gems" className="h-4 w-4" />{result.gems}</span>}
                  </span>
                </div>
              </div>
              {result.win && (
                <div className="mt-2.5 flex gap-1.5">
                  <button
                    disabled={doubled}
                    onClick={() => { setDoubled(true); addCurrency(result.coins); toast(t("results.adUsed"), "toxic"); }}
                    className={cn("flex flex-1 items-center justify-center gap-1.5 rounded border px-2 py-2 font-display text-[9px] font-semibold uppercase tracking-[0.12em] transition", doubled ? "border-white/10 bg-white/5 text-mist" : "border-plasma/40 bg-plasma/10 text-plasma hover:bg-plasma/20")}
                  >
                    <Icon name="play" className="h-3 w-3" />{doubled ? t("results.adUsed") : t("results.double")}
                  </button>
                  <button
                    disabled={adGems}
                    onClick={() => { setAdGems(true); addCurrency(0, 8); toast("+8 💎", "plasma"); }}
                    className={cn("flex items-center justify-center gap-1 rounded border px-2 py-2 font-display text-[9px] font-semibold uppercase tracking-[0.12em] transition", adGems ? "border-white/10 bg-white/5 text-mist" : "border-ember/40 bg-ember/10 text-ember hover:bg-ember/20")}
                  >
                    <Icon name="gems" className="h-3 w-3" />{adGems ? "+8" : "AD"}
                  </button>
                </div>
              )}
              {!result.win && (
                <button
                  onClick={() => { redeploy(); toast(t("results.revived"), "plasma"); }}
                  className="mt-2.5 flex w-full items-center justify-center gap-2 rounded border border-plasma/40 bg-plasma/10 px-3 py-2.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-plasma transition hover:bg-plasma/20"
                >
                  <Icon name="refresh" className="h-4 w-4" />{t("results.revive")} · {t("game.restart")}
                </button>
              )}
            </Panel>

            <Panel className="p-3">
              <div className="font-display text-[9px] font-semibold uppercase tracking-[0.18em] text-mist">{lang === "en" ? "Next step" : "Keyingi qadam"}</div>
              <div className="mt-1.5 space-y-1.5">
                {result.win && next && (
                  <Btn full size="md" icon="chevron" onClick={() => { setZoneId(mission.zoneId); setMissionId(next.id); go("briefing"); }}>
                    {t("results.nextMission")} · {next.name}
                  </Btn>
                )}
                <Btn full size="md" variant={result.win ? "secondary" : "primary"} icon="play" onClick={() => { setZoneId(mission.zoneId); setMissionId(mission.id); go("briefing"); }}>
                  {t("results.retry")} · {t("briefing.launch")}
                </Btn>
                <Btn full size="md" variant="ghost" icon="map" onClick={() => { setZoneId(mission.zoneId); go("zones"); }}>
                  {t("results.return")}
                </Btn>
              </div>
              {result.win && !next && (
                <div className="mt-2 flex items-center gap-1.5 rounded border border-toxic/25 bg-toxic/[0.07] px-2 py-1.5 text-[9px] text-toxic">
                  <Icon name="trophy" className="h-3.5 w-3.5" />{lang === "en" ? "Theatre cleared. All ten missions complete." : "Teatr yakunlandi. O'n vazifa bajarildi."}
                </div>
              )}
            </Panel>

            <div className="flex items-center justify-between rounded border border-white/10 bg-black/25 px-2.5 py-2 text-[8px] uppercase tracking-[0.14em] text-mist/60">
              <span className="flex items-center gap-1"><Icon name="plane" className="h-3 w-3" />{aircraft.name}</span>
              <span>{zone.name} · {mission.tier}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: "clock" | "crosshair" | "target"; label: string; value: string }) {
  const map = { clock: "radar", crosshair: "crosshair", target: "target" } as const;
  return (
    <div className="rounded border border-white/10 bg-black/25 p-2">
      <div className="flex items-center gap-1 text-[7px] uppercase tracking-[0.12em] text-mist/70"><Icon name={map[icon]} className="h-2.5 w-2.5 text-flame/70" />{label}</div>
      <div className="mt-0.5 font-display text-sm font-bold text-ice">{value}</div>
    </div>
  );
}

function RewardRow({ label, value, icon }: { label: string; value: string; icon: "coins" | "star" | "bolt" }) {
  return (
    <div className="flex items-center justify-between text-[10px]">
      <span className="flex items-center gap-1.5 text-mist"><Icon name={icon} className={cn("h-3 w-3", icon === "coins" ? "text-ember/80" : icon === "star" ? "text-flame/80" : "text-plasma/80")} />{label}</span>
      <span className="font-display font-semibold text-ice">{value}</span>
    </div>
  );
}
