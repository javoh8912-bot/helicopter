import { AIRCRAFT_BY_ID, MISSION_BY_ID, ZONES, missionUnlocked, missionsForZone, totalStars } from "@/game/data";
import { Btn, Currency, Icon, Panel, Stars, Tag, type IconName } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

export default function MainMenu() {
  const { save, t, go, setZoneId, setMissionId, lang } = useStore();
  const aircraft = AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT_BY_ID["falcon-x1"];
  const zone = ZONES[0];
  const missions = missionsForZone(zone.id);
  const next = missions.find((m) => !save.cleared[m.id]) ?? missions[missions.length - 1];
  const claimedToday = save.daily.lastClaim === new Date().toISOString().slice(0, 10);
  const stars = totalStars(save);
  const owned = Object.keys(save.owned).length;

  const quickSortie = () => {
    const all = ZONES.flatMap((z) => missionsForZone(z.id));
    const globalNext =
      all.find((m) => !save.cleared[m.id]) ??
      all.find((m) => missionUnlocked(save, m)) ??
      MISSION_BY_ID["azure-1"];
    setZoneId(globalNext.zoneId);
    setMissionId(globalNext.id);
    go("briefing");
  };

  const tiles: { icon: IconName; label: string; desc: string; onClick: () => void; badge?: string; span?: boolean }[] = [
    { icon: "plane", label: t("menu.hangar"), desc: t("menu.hangarDesc"), onClick: () => go("hangar") },
    { icon: "cart", label: t("menu.shop"), desc: t("menu.shopDesc"), onClick: () => go("shop") },
    { icon: "calendar", label: t("menu.daily"), desc: t("menu.dailyDesc"), onClick: () => go("daily"), badge: claimedToday ? undefined : "1" },
    { icon: "medal", label: t("menu.achievements"), desc: t("menu.achievementsDesc"), onClick: () => go("achievements") },
    { icon: "trophy", label: t("nav.leaderboard"), desc: lang === "en" ? "Season 01 ladder" : "01-sezon zinasi", onClick: () => go("leaderboard") },
    { icon: "settings", label: t("menu.settings"), desc: t("menu.settingsDesc"), onClick: () => go("settings") },
  ];

  return (
    <div className="relative h-full overflow-y-auto scroll-thin">
      <div className="pointer-events-none absolute inset-0">
        <img src="/images/hero.jpg" alt="" className="h-full w-full object-cover object-[62%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/60" />
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="scanlines absolute inset-0" />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1500px] flex-col px-3 pb-4 pt-2 sm:px-6">
        {/* top bar */}
        <header className="safe-top flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded border border-flame/50 bg-ink/70">
              <Icon name="plane" className="h-5 w-5 text-flame" />
              <span className="absolute -right-1 -top-1 h-2 w-2 rotate-45 bg-flame" />
            </div>
            <div>
              <div className="font-display text-[11px] font-bold uppercase tracking-[0.26em] text-ice">SKYSTRIKE</div>
              <div className="font-display text-[8px] uppercase tracking-[0.32em] text-flame/90">Aerial Warfare</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Currency coins={save.coins} gems={save.gems} />
            <button onClick={() => go("settings")} className="flex h-8 w-8 items-center justify-center rounded border border-white/10 bg-ink/60 text-mist backdrop-blur transition hover:border-flame/40 hover:text-ice" aria-label={t("nav.settings")}>
              <Icon name="settings" className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-6 py-4 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10 lg:py-6">
          {/* hero copy */}
          <div className="anim-rise">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Tag tone="flame">TACTICAL AIR COMMAND</Tag>
              <Tag tone="slate">ARCADE FLIGHT</Tag>
              <Tag tone="plasma">60 FPS</Tag>
            </div>
            <h1 className="font-display text-[clamp(2.6rem,9vw,5.8rem)] font-bold uppercase leading-[0.82] tracking-[-0.02em]">
              <span className="block bg-gradient-to-b from-white via-ice to-[#a9bdd4] bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(0,0,0,0.7)]">SKY</span>
              <span className="block bg-gradient-to-b from-ember via-flame to-[#c94f0a] bg-clip-text text-transparent">STRIKE</span>
            </h1>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-px w-8 bg-flame" />
              <span className="font-display text-[11px] font-semibold uppercase tracking-[0.42em] text-mist sm:text-xs">{t("app.sub")}</span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-mist sm:text-sm">
              {lang === "en"
                ? "Five war zones. Ten original jets. Fast, readable dogfights built for one thumb — and a chase camera that sells every missile."
                : "Besh urush zonasi. O'nta original samolyot. Bitta bosh barmoq uchun yaratilgan tez va o'qiladigan havo janglari."}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Btn size="lg" icon="play" onClick={() => go("zones")} className="min-w-[180px]">{t("menu.play")}</Btn>
              <Btn size="lg" variant="secondary" icon="bolt" onClick={quickSortie}>{t("menu.quick")}</Btn>
            </div>

            <div className="mt-4 grid max-w-lg grid-cols-3 gap-2">
              {[
                { label: t("menu.pilot"), value: save.callsign, icon: "users" as IconName },
                { label: t("menu.rank"), value: `${String(save.rank).padStart(2, "0")} · ${aircraft.short}`, icon: "medal" as IconName },
                { label: t("menu.stars"), value: `${stars}/150`, icon: "star" as IconName },
              ].map((s) => (
                <Panel key={s.label} flat className="px-2.5 py-2">
                  <div className="flex items-center gap-1.5 text-[8px] uppercase tracking-[0.18em] text-mist/80">
                    <Icon name={s.icon} className="h-3 w-3 text-flame/80" />{s.label}
                  </div>
                  <div className="mt-0.5 truncate font-display text-[11px] font-semibold uppercase tracking-wide text-ice sm:text-xs">{s.value}</div>
                </Panel>
              ))}
            </div>

            <div className="mt-4 flex max-w-lg items-center gap-2 overflow-hidden rounded border border-white/10 bg-black/45 px-2.5 py-2 backdrop-blur">
              <Icon name="radar" className="h-4 w-4 shrink-0 text-flame" />
              <span className="shrink-0 font-display text-[9px] font-bold uppercase tracking-[0.2em] text-flame">{t("menu.news")}</span>
              <span className="truncate text-[10px] text-mist sm:text-[11px]">{t("menu.newsText")}</span>
            </div>
          </div>

          {/* next sortie card */}
          <div className="anim-rise space-y-2.5" style={{ animationDelay: "120ms" }}>
            <Panel className="overflow-hidden">
              <div className="relative h-28 w-full sm:h-36">
                <img src={zone.image} alt={zone.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a1320] via-[#0a1320]/40 to-transparent" />
                <div className="absolute left-3 top-2.5 flex gap-1.5">
                  <Tag tone="flame">{t("missions.next")}</Tag>
                  <Tag tone="slate">{zone.name}</Tag>
                </div>
                <div className="absolute bottom-2 left-3 right-3">
                  <div className="font-display text-[9px] uppercase tracking-[0.22em] text-flame">MISSION {String(next.index).padStart(2, "0")} · {t(`type.${next.type}`)}</div>
                  <div className="font-display text-lg font-bold uppercase leading-tight tracking-wide text-white sm:text-xl">{next.name}</div>
                </div>
              </div>
              <div className="space-y-2 p-3">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-mist">
                  <span className="flex items-center gap-1"><Icon name="target" className="h-3 w-3 text-flame/80" />{next.objective}</span>
                  <Stars count={save.stars[next.id] ?? 0} size={11} />
                </div>
                <div className="flex items-center justify-between text-[10px] text-mist">
                  <span className="flex items-center gap-1"><Icon name="flag" className="h-3 w-3 text-flame/80" />{next.bossName ?? t(`type.${next.type}`)}</span>
                  <span className="flex items-center gap-1 font-display font-semibold text-ember"><Icon name="coins" className="h-3 w-3" />{next.reward.coins}</span>
                </div>
                <Btn full size="md" icon="play" onClick={() => { setZoneId(next.zoneId); setMissionId(next.id); go("briefing"); }}>
                  {t("missions.launch")}
                </Btn>
              </div>
            </Panel>

            <Panel className="p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-flame/30 bg-flame/10">
                  <Icon name="plane" className="h-6 w-6 text-flame" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[8px] uppercase tracking-[0.22em] text-mist/80">{t("hangar.aircraft")} · {t("hangar.equipped")}</div>
                  <div className="truncate font-display text-sm font-bold uppercase tracking-wide text-ice">{aircraft.name}</div>
                  <div className="truncate text-[9px] uppercase tracking-[0.12em] text-flame/90">{aircraft.role} · {t("hangar.level")} {save.owned[aircraft.id]?.level ?? 1}</div>
                </div>
                <Btn size="sm" variant="ghost" icon="chevron" onClick={() => go("hangar")} />
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {[
                  ["speed", aircraft.stats.speed], ["agility", aircraft.stats.agility],
                  ["armor", aircraft.stats.armor], ["firepower", aircraft.stats.firepower],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex items-center gap-1.5">
                    <span className="w-14 text-[8px] uppercase tracking-[0.14em] text-mist/80">{t(`hangar.${k}`)}</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-ember to-flame" style={{ width: `${(v as number) * 10}%` }} />
                    </div>
                    <span className="w-3 text-right font-display text-[9px] text-ice">{v as number}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>

        {/* navigation tiles */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {tiles.map((tile, i) => (
            <button
              key={tile.label}
              onClick={tile.onClick}
              className={cn("group relative flex items-center gap-2.5 overflow-hidden rounded-lg border border-white/10 bg-navy/60 px-2.5 py-2.5 text-left backdrop-blur transition hover:border-flame/40 hover:bg-navy-2/80", "anim-rise")}
              style={{ animationDelay: `${160 + i * 45}ms` }}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/10 bg-black/30 text-flame transition group-hover:border-flame/40">
                <Icon name={tile.icon} className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-ice">{tile.label}</div>
                <div className="truncate text-[9px] leading-tight text-mist/80">{tile.desc}</div>
              </div>
              {tile.badge && <span className="absolute right-1.5 top-1.5 h-2 w-2 animate-pulse rounded-full bg-flame shadow-[0_0_8px_#ff7a1a]" />}
            </button>
          ))}
        </div>

        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[9px] uppercase tracking-[0.16em] text-mist/60">
          <div className="flex items-center gap-3">
            <span>{t("app.version")}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{owned}/10 {t("hangar.ownedCount")}</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => go("docs")} className="flex items-center gap-1 hover:text-flame"><Icon name="file" className="h-3 w-3" />{t("menu.docs")}</button>
            <span>© 2026 Zyvora Labs</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
