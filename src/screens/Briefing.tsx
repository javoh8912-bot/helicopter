import { AIRCRAFT_BY_ID, BOSSES, MISSION_BY_ID, ZONE_BY_ID, statsFor } from "@/game/data";
import { objectiveLabel, typeLabel } from "@/game/i18n";
import { Btn, Currency, Icon, Kicker, Panel, SectionLabel, Stars, Tag, TopBar } from "@/components/ui";
import { useStore } from "@/store";

export default function Briefing() {
  const { save, t, go, zoneId, missionId, lang } = useStore();
  const mission = MISSION_BY_ID[missionId] ?? MISSION_BY_ID["azure-1"];
  const zone = ZONE_BY_ID[zoneId] ?? ZONE_BY_ID[mission.zoneId];
  const aircraft = AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT_BY_ID["falcon-x1"];
  const owned = save.owned[aircraft.id];
  const stats = statsFor(save, aircraft);
  const boss = mission.bossId ? BOSSES[mission.bossId] : null;
  const stars = save.stars[mission.id] ?? 0;
  const cleared = Boolean(save.cleared[mission.id]);
  const level = owned?.level ?? 1;

  const controls = [
    { icon: "joystick" as const, title: t("settings.joystick"), body: t("game.gunHold") },
    { icon: "crosshair" as const, title: t("game.missiles"), body: t("game.tapMissile") },
    { icon: "bolt" as const, title: t("game.afterburner"), body: t("settings.aimAssist") },
    { icon: "flare" as const, title: t("game.flareBtn"), body: t("game.warning") },
  ];

  return (
    <div className="relative h-full overflow-y-auto scroll-thin">
      <div className="pointer-events-none absolute inset-0">
        <img src={zone.image} alt="" className="h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/95 via-ink/90 to-ink" />
        <div className="absolute inset-0 grid-bg opacity-20" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[1400px] flex-col">
        <TopBar onBack={() => go("missions")} title={t("briefing.kicker")} subtitle={`${zone.name} · MISSION ${String(mission.index).padStart(2, "0")}`} backLabel={t("nav.back")}
          right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="grid flex-1 gap-3 px-3 py-3 sm:px-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-2.5">
            <Panel className="relative overflow-hidden">
              <div className="relative h-40 sm:h-52">
                <img src={zone.image} alt={zone.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a1320] via-[#0a1320]/30 to-transparent" />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <Tag tone="flame">ZONE 0{zone.index}</Tag>
                  <Tag tone="slate">{typeLabel(lang, mission.type)}</Tag>
                  {mission.isTutorial && <Tag tone="plasma">{t("missions.tutorial")}</Tag>}
                  {mission.type === "boss" && <Tag tone="danger"><Icon name="skull" className="h-2.5 w-2.5" />{t("missions.boss")}</Tag>}
                </div>
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-display text-[9px] uppercase tracking-[0.24em] text-flame">MISSION {String(mission.index).padStart(2, "0")} · {zone.name.toUpperCase()}</div>
                    <h1 className="font-display text-2xl font-bold uppercase leading-none tracking-[0.02em] text-white sm:text-3xl">{mission.name}</h1>
                  </div>
                  <Stars count={stars} size={16} />
                </div>
              </div>
              <div className="space-y-3 p-3 sm:p-4">
                <div>
                  <SectionLabel right={<Tag tone="slate">{mission.tier.toUpperCase()} {t("briefing.threat")}</Tag>}>{t("briefing.objective")}</SectionLabel>
                  <div className="flex items-start gap-2">
                    <Icon name="target" className="mt-0.5 h-4 w-4 shrink-0 text-flame" />
                    <div>
                      <div className="font-display text-sm font-semibold uppercase tracking-wide text-ice">{objectiveLabel(lang, mission)}</div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-mist">{mission.briefing}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <Stat label={t("missions.par")} value={`${Math.floor(mission.parTime / 60)}:${String(mission.parTime % 60).padStart(2, "0")}`} icon="radar" />
                  <Stat label={t("briefing.rewards")} value={`${mission.reward.coins}`} icon="coins" />
                  <Stat label={t("missions.firstClear")} value={`+${mission.firstGems}`} icon="gems" />
                </div>

                {boss && (
                  <div className="rounded-lg border border-danger/25 bg-danger/[0.06] p-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded border border-danger/30 bg-danger/10 text-danger"><Icon name="skull" className="h-4 w-4" /></div>
                        <div>
                          <div className="font-display text-[11px] font-bold uppercase tracking-wide text-danger">{boss.name}</div>
                          <div className="text-[8px] uppercase tracking-[0.14em] text-mist">{boss.hp} HP · {boss.phases} {lang === "en" ? "phases" : "bosqich"}</div>
                        </div>
                      </div>
                      <Tag tone="danger">+{boss.rewardGems} 💎</Tag>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-mist">{boss.desc}</p>
                  </div>
                )}

                <div>
                  <SectionLabel>{t("briefing.enemyIntel")}</SectionLabel>
                  <div className="flex flex-wrap gap-1.5">
                    {zone.enemySet.map((e) => <Tag key={e} tone="slate"><Icon name="warning" className="h-2.5 w-2.5" />{e}</Tag>)}
                    <Tag tone="plasma"><Icon name="radar" className="h-2.5 w-2.5" />{zone.weather}</Tag>
                    <Tag tone="flame"><Icon name="flame" className="h-2.5 w-2.5" />{zone.hazard}</Tag>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel right={<span className="text-[9px] text-mist">{t("hangar.dragRotate")}</span>}>{t("briefing.controlsHint")}</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {controls.map((c) => (
                  <div key={c.title} className="rounded border border-white/10 bg-black/25 p-2">
                    <Icon name={c.icon} className="h-4 w-4 text-flame" />
                    <div className="mt-1 font-display text-[9px] font-semibold uppercase tracking-[0.08em] text-ice">{c.title}</div>
                    <div className="text-[8px] leading-tight text-mist">{c.body}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px] text-mist sm:grid-cols-4">
                <span><b className="text-ice">WASD</b> / {t("game.joystick")}</span>
                <span><b className="text-ice">SPACE</b> {t("game.guns")}</span>
                <span><b className="text-ice">F</b> {t("game.missiles")}</span>
                <span><b className="text-ice">SHIFT</b> {t("game.boost")}</span>
              </div>
            </Panel>
          </div>

          <div className="space-y-2.5">
            <Panel className="p-3">
              <SectionLabel right={<Btn size="xs" variant="ghost" icon="chevron" onClick={() => go("hangar")}>{t("nav.hangar")}</Btn>}>{t("briefing.loadout")}</SectionLabel>
              <div className="flex items-center gap-2.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-flame/30 bg-flame/10 text-flame"><Icon name="plane" className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold uppercase tracking-wide text-ice">{aircraft.name}</div>
                  <div className="text-[9px] uppercase tracking-[0.12em] text-mist">{aircraft.role} · LVL {level} · {aircraft.specialName}</div>
                  <div className="mt-1 flex items-center gap-2 text-[8px] text-mist/70">
                    <span>HP {stats.maxHealth}</span><span>DMG {stats.gunDamage.toFixed(1)}</span><span>MSL {stats.missiles}</span><span>SPD {Math.round(stats.maxSpeed * 3.6)}</span>
                  </div>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <LoadoutChip icon="gun" label={t("game.guns")} value="∞" />
                <LoadoutChip icon="missile" label={t("game.missiles")} value={`${stats.missiles}`} />
                <LoadoutChip icon="bomb" label={t("game.bombs")} value={`${stats.bombs}`} />
                <LoadoutChip icon="flare" label={t("game.flare")} value={`${stats.flares}`} />
                <LoadoutChip icon="bolt" label={t("game.special")} value={`${stats.specialCooldown.toFixed(0)}s`} />
                <LoadoutChip icon="shield" label={t("game.armor")} value={`${stats.maxArmor}`} />
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel>{t("briefing.tips")}</SectionLabel>
              <ul className="space-y-1.5 text-[10px] leading-relaxed text-mist">
                <li className="flex gap-1.5"><Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-toxic" />{t("game.autoAim")} {save.settings.aimAssist}% — {t("game.locked")} before firing missiles.</li>
                <li className="flex gap-1.5"><Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-toxic" />{t("game.flareBtn")} breaks enemy missile lock. Watch for {t("game.warning")}.</li>
                <li className="flex gap-1.5"><Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-toxic" />{t("game.pickups")} drop from kills: repair, ammo, armor, coins, damage.</li>
                <li className="flex gap-1.5"><Icon name="check" className="mt-0.5 h-3 w-3 shrink-0 text-toxic" />{t("results.stars")}: finish under par with hull above 50%.</li>
              </ul>
            </Panel>

            <Panel className="relative overflow-hidden p-3">
              <div className="absolute -right-3 -top-3 text-flame/10"><Icon name="warning" className="h-24 w-24" /></div>
              <Kicker>{cleared ? t("common.owned") : t("common.newBest")}</Kicker>
              <div className="mt-1 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[9px] uppercase tracking-[0.16em] text-mist">{t("missions.best")}</div>
                  <div className="font-display text-xl font-bold text-ice">{(save.bestScore[mission.id] ?? 0).toLocaleString()}</div>
                </div>
                <Stars count={stars} size={14} />
              </div>
              <Btn full size="lg" className="mt-2.5" icon="play" onClick={() => go("game")}>{t("briefing.launch")}</Btn>
              <div className="mt-1.5 flex items-center justify-between text-[8px] uppercase tracking-[0.14em] text-mist/60">
                <span>{t("game.autoAim")}: {save.settings.aimAssist}%</span>
                <span>{t("settings.controlSize")}: {save.settings.controlSize}%</span>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: "radar" | "coins" | "gems" }) {
  return (
    <div className="rounded border border-white/10 bg-black/25 p-2">
      <div className="flex items-center gap-1 text-[7px] uppercase tracking-[0.12em] text-mist/70"><Icon name={icon} className="h-2.5 w-2.5 text-flame/70" />{label}</div>
      <div className="font-display text-sm font-bold text-ice">{value}</div>
    </div>
  );
}

function LoadoutChip({ icon, label, value }: { icon: "gun" | "missile" | "bomb" | "flare" | "bolt" | "shield"; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded border border-white/10 bg-black/25 px-1.5 py-1">
      <Icon name={icon} className="h-3.5 w-3.5 text-flame/80" />
      <div className="min-w-0">
        <div className="truncate text-[7px] uppercase tracking-[0.1em] text-mist/70">{label}</div>
        <div className="font-display text-[10px] font-semibold text-ice">{value}</div>
      </div>
    </div>
  );
}
