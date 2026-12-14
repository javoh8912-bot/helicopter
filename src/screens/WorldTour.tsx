import { useMemo, useState } from "react";
import { BOSSES, ZONES, ZONE_BY_ID, missionUnlocked, missionsForZone, zoneStars } from "@/game/data";
import { objectiveLabel, typeLabel } from "@/game/i18n";
import type { MissionDef } from "@/game/types";
import { Bar, Btn, Currency, Icon, Kicker, Panel, SectionLabel, Stars, Tag, TopBar } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

const typeIcon: Record<MissionDef["type"], "crosshair" | "bomb" | "plane" | "radar" | "target" | "skull"> = {
  dogfight: "crosshair",
  assault: "bomb",
  escort: "plane",
  survival: "radar",
  bombing: "bomb",
  boss: "skull",
};

/* ------------------------------------------------------------------ */
export function ZoneSelect() {
  const { save, t, go, zoneId, setZoneId, setMissionId, lang } = useStore();
  const [hover, setHover] = useState(zoneId);
  const zone = ZONE_BY_ID[hover] ?? ZONES[0];
  const stars = zoneStars(save, zone.id);
  const missions = missionsForZone(zone.id);
  const cleared = missions.filter((m) => save.cleared[m.id]).length;
  const boss = Object.values(BOSSES).find((b) => b.zoneId === zone.id && b.name === zone.bossName)
    ?? Object.values(BOSSES).find((b) => b.zoneId === zone.id);

  const open = (id: string) => {
    setZoneId(id);
    const list = missionsForZone(id);
    const first = list.find((m) => !save.cleared[m.id] && missionUnlocked(save, m)) ?? list.find((m) => !save.cleared[m.id]) ?? list[0];
    setMissionId(first.id);
    go("missions");
  };

  return (
    <div className="relative h-full overflow-y-auto scroll-thin">
      <div className="pointer-events-none absolute inset-0">
        <img src={zone.image} alt="" className="h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/95 via-ink/90 to-ink" />
        <div className="absolute inset-0 grid-bg opacity-25" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[1400px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("zones.title")} subtitle={t("zones.kicker")} backLabel={t("nav.back")}
          right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <Kicker>{t("zones.kicker")}</Kicker>
              <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("zones.title")}</h1>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-mist">{t("zones.sub")}</p>
            </div>
            <Tag tone="plasma">{stars}/30 {t("zones.stars")}</Tag>
          </div>

          <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
            {/* zone rail */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:flex-col lg:overflow-visible">
              {ZONES.map((z) => {
                const zs = zoneStars(save, z.id);
                const zc = missionsForZone(z.id).filter((m) => save.cleared[m.id]).length;
                const active = z.id === hover;
                return (
                  <button
                    key={z.id}
                    onClick={() => setHover(z.id)}
                    onDoubleClick={() => open(z.id)}
                    className={cn("group relative flex w-[210px] shrink-0 items-center gap-2.5 overflow-hidden rounded-lg border p-2 text-left transition lg:w-full",
                      active ? "border-flame/60 bg-flame/[0.08]" : "border-white/10 bg-navy/50 hover:border-white/25 hover:bg-navy-2/70")}
                  >
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded">
                      <img src={z.image} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <span className="absolute bottom-0.5 left-1 font-display text-[9px] font-bold text-white/90">0{z.index}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-ice">{z.name}</span>
                        {z.index === 5 && <Tag tone="danger" className="px-1 py-0 text-[7px]">FINAL</Tag>}
                      </div>
                      <div className="mt-0.5 truncate text-[9px] text-mist/80">{z.weather}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <Stars count={Math.min(3, Math.round(zs / 10))} size={9} />
                        <span className="text-[8px] uppercase tracking-[0.1em] text-mist/60">{zc}/10</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* detail */}
            <div className="grid gap-3 md:grid-cols-[1.15fr_0.85fr]">
              <Panel className="overflow-hidden">
                <div className="relative h-44 sm:h-56">
                  <img src={zone.image} alt={zone.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09111c] via-[#09111c]/30 to-transparent" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Tag tone="flame">ZONE 0{zone.index}</Tag>
                    <Tag tone="slate">{zone.music}</Tag>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h2 className="font-display text-2xl font-bold uppercase tracking-[0.03em] text-white sm:text-3xl">{zone.name}</h2>
                    <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-flame">{t(`zone.${zone.id}.tag`)}</p>
                  </div>
                </div>
                <div className="space-y-3 p-3 sm:p-4">
                  <p className="text-xs leading-relaxed text-mist">{zone.description}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <InfoTile icon="radar" label={t("zones.weather")} value={zone.weather} />
                    <InfoTile icon="warning" label={t("zones.hazard")} value={zone.hazard} />
                    <InfoTile icon="users" label={t("zones.enemies")} value={zone.enemySet.join(" · ")} className="col-span-2" />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[9px] uppercase tracking-[0.16em] text-mist"><span>{t("zones.missions")}</span><span>{cleared}/10</span></div>
                    <Bar value={cleared} max={10} />
                  </div>
                  <Btn full size="lg" icon="play" onClick={() => open(zone.id)}>{t("zones.open")}</Btn>
                </div>
              </Panel>

              <div className="space-y-3">
                <Panel className="relative overflow-hidden p-3">
                  <div className="absolute -right-4 -top-4 text-white/[0.04]"><Icon name="skull" className="h-32 w-32" /></div>
                  <SectionLabel right={<Tag tone="danger">{t("missions.boss")}</Tag>}>{t("zones.boss")}</SectionLabel>
                  <div className="font-display text-lg font-bold uppercase tracking-wide text-ice">{zone.bossName}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-mist">{boss?.desc ?? "Capital-class target with layered defenses."}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Tag tone="slate">{boss?.phases ?? 3} {lang === "en" ? "phases" : "bosqich"}</Tag>
                    <Tag tone="flame">{boss?.hp ?? 2000} HP</Tag>
                    <Tag tone="plasma">+{boss?.rewardGems ?? 8} 💎</Tag>
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded border border-white/10 bg-black/25 px-2 py-1.5">
                    <span className="text-[9px] uppercase tracking-[0.14em] text-mist">{t("missions.firstClear")}</span>
                    <span className="flex items-center gap-1 font-display text-[10px] font-semibold text-plasma"><Icon name="gems" className="h-3 w-3" />+{boss?.rewardGems ?? 8}</span>
                  </div>
                </Panel>

                <Panel className="p-3">
                  <SectionLabel>{t("missions.progress")}</SectionLabel>
                  <div className="space-y-1.5">
                    {missions.slice(0, 4).map((m) => (
                      <div key={m.id} className="flex items-center gap-2 text-[10px]">
                        <span className="w-4 font-display text-mist/60">{String(m.index).padStart(2, "0")}</span>
                        <span className={cn("flex-1 truncate", save.cleared[m.id] ? "text-mist" : "text-ice")}>{m.name}</span>
                        <Stars count={save.stars[m.id] ?? 0} size={9} />
                      </div>
                    ))}
                  </div>
                  <Btn full variant="secondary" size="sm" className="mt-2.5" icon="chevron" onClick={() => open(zone.id)}>{t("missions.title")}</Btn>
                </Panel>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoTile({ icon, label, value, className }: { icon: "radar" | "warning" | "users"; label: string; value: string; className?: string }) {
  return (
    <div className={cn("rounded border border-white/10 bg-black/25 px-2 py-1.5", className)}>
      <div className="flex items-center gap-1 text-[8px] uppercase tracking-[0.16em] text-mist/70"><Icon name={icon} className="h-3 w-3 text-flame/80" />{label}</div>
      <div className="mt-0.5 text-[10px] font-medium text-ice">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function MissionSelect() {
  const { save, t, go, zoneId, missionId, setMissionId, lang } = useStore();
  const zone = ZONE_BY_ID[zoneId] ?? ZONES[0];
  const missions = missionsForZone(zone.id);
  const [picked, setPicked] = useState(missionId);
  const mission = missions.find((m) => m.id === picked) ?? missions[0];
  const unlocked = useMemo(() => missionUnlocked(save, mission), [save, mission]);
  const stars = save.stars[mission.id] ?? 0;
  const best = save.bestScore[mission.id] ?? 0;
  const boss = mission.bossId ? BOSSES[mission.bossId] : null;

  return (
    <div className="relative h-full overflow-y-auto scroll-thin">
      <div className="pointer-events-none absolute inset-0">
        <img src={zone.image} alt="" className="h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/95 via-ink/92 to-ink" />
        <div className="absolute inset-0 grid-bg opacity-20" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[1400px] flex-col">
        <TopBar onBack={() => go("zones")} title={t("missions.title")} subtitle={zone.name} backLabel={t("nav.back")}
          right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded border border-flame/40 bg-flame/10 font-display text-sm font-bold text-flame">0{zone.index}</div>
              <div>
                <h1 className="font-display text-lg font-bold uppercase leading-none tracking-[0.05em] text-ice sm:text-xl">{zone.name}</h1>
                <div className="text-[9px] uppercase tracking-[0.16em] text-mist">{t("missions.sub")}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Tag tone="slate"><Icon name="star" className="h-2.5 w-2.5" />{zoneStars(save, zone.id)}/30</Tag>
              <Tag tone="plasma"><Icon name="radar" className="h-2.5 w-2.5" />{zone.weather}</Tag>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-1.5">
              {missions.map((m) => {
                const unlockedM = missionUnlocked(save, m);
                const st = save.stars[m.id] ?? 0;
                const active = m.id === picked;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPicked(m.id)}
                    className={cn("group flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition",
                      active ? "border-flame/60 bg-flame/[0.09]" : "border-white/10 bg-navy/50 hover:border-white/25 hover:bg-navy-2/70",
                      !unlockedM && "opacity-55")}
                  >
                    <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded border font-display text-[11px] font-bold",
                      m.type === "boss" ? "border-danger/40 bg-danger/10 text-danger" : active ? "border-flame/40 bg-flame/10 text-flame" : "border-white/10 bg-black/25 text-mist")}>
                      {unlockedM ? String(m.index).padStart(2, "0") : <Icon name="lock" className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("truncate font-display text-[11px] font-semibold uppercase tracking-[0.08em]", m.type === "boss" ? "text-danger" : "text-ice")}>{m.name}</span>
                        {m.isTutorial && <Tag tone="plasma" className="px-1 text-[7px]">{t("missions.tutorial")}</Tag>}
                        {m.type === "boss" && <Tag tone="danger" className="px-1 text-[7px]">{t("missions.boss")}</Tag>}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[9px] text-mist/80">
                        <span className="flex items-center gap-1"><Icon name={typeIcon[m.type]} className="h-2.5 w-2.5" />{typeLabel(lang, m.type)}</span>
                        <span className="flex items-center gap-1"><Icon name="coins" className="h-2.5 w-2.5 text-ember/80" />{m.reward.coins}</span>
                        {m.reward.gems > 0 && <span className="flex items-center gap-1"><Icon name="gems" className="h-2.5 w-2.5 text-plasma/80" />{m.reward.gems}</span>}
                      </div>
                    </div>
                    <Stars count={st} size={10} />
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <Panel className="overflow-hidden">
                <div className="relative h-32">
                  <img src={zone.image} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a1320] via-[#0a1320]/40 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                    <div>
                      <div className="font-display text-[8px] uppercase tracking-[0.22em] text-flame">MISSION {String(mission.index).padStart(2, "0")}</div>
                      <div className="font-display text-xl font-bold uppercase leading-tight text-white">{mission.name}</div>
                    </div>
                    <Stars count={stars} size={16} />
                  </div>
                </div>
                <div className="space-y-2.5 p-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Tag tone="flame">{typeLabel(lang, mission.type)}</Tag>
                    <Tag tone="slate"><Icon name="target" className="h-2.5 w-2.5" />{t("missions.tier")}: {mission.tier.toUpperCase()}</Tag>
                    {mission.isTutorial && <Tag tone="plasma">{t("missions.tutorial")}</Tag>}
                  </div>
                  <div>
                    <SectionLabel>{t("missions.objective")}</SectionLabel>
                    <p className="text-[11px] leading-relaxed text-ice">{objectiveLabel(lang, mission)}</p>
                  </div>
                  <p className="rounded border border-white/10 bg-black/25 p-2 text-[10px] leading-relaxed text-mist">{mission.briefing}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <MiniStat icon="clock" label={t("missions.par")} value={`${Math.floor(mission.parTime / 60)}:${String(mission.parTime % 60).padStart(2, "0")}`} />
                    <MiniStat icon="coins" label={t("missions.rewards")} value={`${mission.reward.coins}`} />
                    <MiniStat icon="gems" label={t("missions.firstClear")} value={`+${mission.firstGems}`} />
                  </div>
                  {boss && (
                    <div className="rounded border border-danger/25 bg-danger/[0.06] p-2">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-[11px] font-bold uppercase tracking-wide text-danger">{boss.name}</span>
                        <Tag tone="danger">{boss.phases} {lang === "en" ? "phases" : "bosqich"}</Tag>
                      </div>
                      <p className="mt-0.5 text-[9px] leading-relaxed text-mist">{boss.desc}</p>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-mist">
                    <span className="flex items-center gap-1"><Icon name="trophy" className="h-3 w-3 text-ember/80" />{t("missions.best")}: <b className="text-ice">{best.toLocaleString()}</b></span>
                    <span>{save.cleared[mission.id] ? t("common.owned") : t("common.locked")}</span>
                  </div>
                  <Btn full size="lg" icon="play" disabled={!unlocked} onClick={() => { setMissionId(mission.id); go("briefing"); }}>
                    {unlocked ? t("missions.launch") : t("missions.locked")}
                  </Btn>
                  {!unlocked && <p className="text-center text-[9px] text-mist">{t("missions.locked")}</p>}
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: "clock" | "coins" | "gems"; label: string; value: string }) {
  const iconMap = { clock: "radar", coins: "coins", gems: "gems" } as const;
  return (
    <div className="rounded border border-white/10 bg-black/25 px-1.5 py-1">
      <div className="flex items-center gap-1 text-[7px] uppercase tracking-[0.1em] text-mist/70"><Icon name={iconMap[icon]} className="h-2.5 w-2.5 text-flame/70" />{label}</div>
      <div className="mt-0.5 font-display text-[11px] font-semibold text-ice">{value}</div>
    </div>
  );
}
