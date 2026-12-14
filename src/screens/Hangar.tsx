import { useState } from "react";
import {
  AIRCRAFT, AIRCRAFT_BY_ID, MAX_LEVEL, SKINS, UPGRADE_KEYS, UPGRADE_META, aircraftLevel,
  resolveStats, statsFor, upgradeCost,
} from "@/game/data";
import AircraftPreview from "@/components/AircraftPreview";
import { Bar, Btn, Currency, Icon, Kicker, Panel, SectionLabel, StatBar, Tag, TopBar } from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

export function Hangar() {
  const { save, t, go, buyAircraft, equipAircraft, buySkin, selectSkin, ownedSkins, currentPaint, toast, lang } = useStore();
  const [previewId, setPreviewId] = useState(save.selected);
  const [confirm, setConfirm] = useState<{ id: string; currency: "coins" | "gems" } | null>(null);
  const def = AIRCRAFT_BY_ID[previewId] ?? AIRCRAFT[0];
  const owned = Boolean(save.owned[previewId]);
  const equipped = save.selected === previewId;
  const ownedEntry = save.owned[previewId];
  const skins = ownedSkins(previewId);
  const paint = owned ? currentPaint(previewId) : def.paint[0];
  const stats = statsFor(save, def);
  const level = owned ? aircraftLevel(def, ownedEntry.upgrades) : 1;
  const totalUpgrades = owned ? UPGRADE_KEYS.reduce((a, k) => a + ownedEntry.upgrades[k], 0) : 0;
  const activeSkin = ownedEntry?.skin ?? 0;

  const tryBuy = () => {
    if (!confirm) return;
    const ok = buyAircraft(confirm.id, confirm.currency);
    if (ok) setConfirm(null);
    else toast(t(confirm.currency === "coins" ? "common.notEnoughCoins" : "common.notEnoughGems"), "danger");
  };

  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_30%,rgba(69,214,255,0.12),transparent_55%),radial-gradient(circle_at_30%_80%,rgba(255,122,26,0.1),transparent_55%)]" />
        <div className="absolute inset-0 grid-bg opacity-30" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[1500px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("hangar.title")} subtitle={`${Object.keys(save.owned).length}/10 ${t("hangar.ownedCount")}`}
          right={<><Currency coins={save.coins} gems={save.gems} /><Btn size="sm" variant="secondary" icon="cart" onClick={() => go("shop")} /></>} />

        <div className="grid flex-1 gap-3 px-3 py-3 sm:px-5 lg:grid-cols-[1fr_360px]">
          {/* preview column */}
          <div className="flex min-w-0 flex-col gap-2.5">
            <Panel className="relative overflow-hidden">
              <div className="relative h-[280px] sm:h-[360px] lg:h-[430px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(45,90,130,0.35),transparent_65%)]" />
                <AircraftPreview silhouette={def.silhouette} paint={paint} className="absolute inset-0" />
                <div className="pointer-events-none absolute left-3 top-3 right-3 flex items-start justify-between gap-2">
                  <div>
                    <Kicker>{def.role}</Kicker>
                    <h1 className="mt-0.5 font-display text-2xl font-bold uppercase leading-none tracking-[0.02em] text-white sm:text-3xl">{def.name}</h1>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {def.tags.map((tag) => <Tag key={tag} tone="slate">{tag}</Tag>)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-[9px] uppercase tracking-[0.2em] text-mist">{t("hangar.level")}</div>
                    <div className="font-display text-2xl font-bold leading-none text-flame">{String(level).padStart(2, "0")}</div>
                  </div>
                </div>
                <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.16em] text-mist/80">
                  <Icon name="joystick" className="h-3.5 w-3.5 text-flame/80" />{t("hangar.dragRotate")}
                </div>
                <div className="pointer-events-none absolute bottom-3 right-3 flex gap-1.5">
                  {owned ? <Tag tone="toxic"><Icon name="check" className="h-2.5 w-2.5" />{t("hangar.owned")}</Tag> : <Tag tone="flame"><Icon name="lock" className="h-2.5 w-2.5" />{t("hangar.locked")}</Tag>}
                  {equipped && <Tag tone="plasma">{t("hangar.equipped")}</Tag>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] p-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] uppercase tracking-[0.18em] text-mist">{t("hangar.skins")}</span>
                  <div className="flex gap-1.5">
                    {SKINS.map((s, i) => {
                      const has = skins.includes(i);
                      const colors = s.colors ?? def.paint[0];
                      return (
                        <button
                          key={s.id}
                          onClick={() => {
                            if (!owned) { toast(t("hangar.notEnough"), "danger"); return; }
                            if (has) selectSkin(previewId, i);
                            else {
                              const ok = buySkin(previewId, i);
                              if (!ok) toast(t("common.notEnoughGems"), "danger");
                            }
                          }}
                          title={`${s.name}${has ? "" : ` · ${s.price} 💎`}`}
                          className={cn("relative h-7 w-7 rounded-full border-2 transition hover:scale-110", activeSkin === i && owned ? "border-flame" : "border-white/20")}
                          style={{ background: `linear-gradient(135deg, #${colors.primary.toString(16).padStart(6, "0")} 45%, #${colors.accent.toString(16).padStart(6, "0")})` }}
                        >
                          {!has && <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-ink text-[7px] text-ember ring-1 ring-ember/40"><Icon name="gems" className="h-2 w-2" /></span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {!owned ? (
                    <>
                      <Btn size="sm" variant="secondary" icon="coins" onClick={() => setConfirm({ id: previewId, currency: "coins" })}>{def.priceCoins.toLocaleString()}</Btn>
                      {def.priceGems > 0 && <Btn size="sm" variant="outline" icon="gems" onClick={() => setConfirm({ id: previewId, currency: "gems" })}>{def.priceGems}</Btn>}
                    </>
                  ) : equipped ? (
                    <Tag tone="toxic"><Icon name="check" className="h-2.5 w-2.5" />{t("hangar.equipped")}</Tag>
                  ) : (
                    <Btn size="sm" variant="success" icon="check" onClick={() => equipAircraft(previewId)}>{t("hangar.select")}</Btn>
                  )}
                  <Btn size="sm" icon="bolt" disabled={!owned} onClick={() => go("upgrade")}>{t("hangar.upgrade")}</Btn>
                </div>
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel right={<span className="text-[9px] text-mist">{def.description.slice(0, 0)}{owned ? `${t("hangar.level")} ${level}` : t("hangar.locked")}</span>}>{t("hangar.stats")}</SectionLabel>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-2">
                  <StatBar label={t("hangar.speed")} value={Math.min(10, Math.round(def.stats.speed + (ownedEntry?.upgrades.engine ?? 0) * 0.18))} icon="engine" />
                  <StatBar label={t("hangar.agility")} value={Math.min(10, Math.round(def.stats.agility + (ownedEntry?.upgrades.engine ?? 0) * 0.1))} icon="compass" />
                  <StatBar label={t("hangar.armor")} value={Math.min(10, Math.round(def.stats.armor + (ownedEntry?.upgrades.armor ?? 0) * 0.2))} icon="shield" />
                </div>
                <div className="space-y-2">
                  <StatBar label={t("hangar.firepower")} value={Math.min(10, Math.round(def.stats.firepower + (ownedEntry?.upgrades.guns ?? 0) * 0.18))} icon="gun" />
                  <StatBar label={t("hangar.special")} value={Math.min(10, Math.round(def.stats.special + (ownedEntry?.upgrades.special ?? 0) * 0.2))} icon="special" />
                  <div className="grid grid-cols-3 gap-1 pt-1">
                    <MiniStat label={t("game.health")} value={`${stats.maxHealth}`} />
                    <MiniStat label={t("game.missiles")} value={`${stats.missiles}`} />
                    <MiniStat label="SP" value={`${stats.specialCooldown.toFixed(0)}s`} />
                  </div>
                </div>
              </div>
              <div className="mt-2.5 rounded border border-flame/20 bg-flame/[0.06] p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-ember"><Icon name="bolt" className="h-3.5 w-3.5" />{def.specialName}</span>
                  <Tag tone="flame">{t("hangar.specialAbility")}</Tag>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-mist">{def.specialDesc}</p>
              </div>
              <p className="mt-2 hidden text-[9px] text-mist/70 sm:block">{t("hangar.compare")}</p>
            </Panel>
          </div>

          {/* roster column */}
          <div className="flex min-w-0 flex-col gap-2.5">
            <Panel className="p-2.5">
              <SectionLabel right={<span className="text-[9px] text-mist">{Object.keys(save.owned).length}/10</span>}>{t("hangar.roster")}</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                {AIRCRAFT.map((a) => {
                  const isOwned = Boolean(save.owned[a.id]);
                  const active = a.id === previewId;
                  return (
                    <button
                      key={a.id}
                      onClick={() => setPreviewId(a.id)}
                      className={cn("group relative overflow-hidden rounded border p-1.5 text-left transition",
                        active ? "border-flame/60 bg-flame/[0.09]" : "border-white/10 bg-black/25 hover:border-white/25 hover:bg-white/[0.04]")}
                    >
                      <div className="flex items-center gap-1.5">
                        <div className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded", isOwned ? "bg-flame/15 text-flame" : "bg-white/5 text-mist/50")}>
                          <Icon name={isOwned ? "plane" : "lock"} className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className={cn("truncate font-display text-[9px] font-semibold uppercase tracking-[0.06em]", isOwned ? "text-ice" : "text-mist/60")}>{a.name}</div>
                          <div className="truncate text-[7px] uppercase tracking-[0.1em] text-mist/60">{a.role}</div>
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} className={cn("h-0.5 flex-1 rounded-full", i < Math.round(a.stats.firepower / 2) ? "bg-flame/70" : "bg-white/10")} />
                        ))}
                      </div>
                      {save.selected === a.id && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-toxic shadow-[0_0_5px_#6ef0a8]" />}
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel right={<Tag tone="flame">{def.specialName}</Tag>}>{def.role}</SectionLabel>
              <p className="text-[10px] leading-relaxed text-mist">{def.description}</p>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <div className="rounded border border-white/10 bg-black/25 p-1.5">
                  <div className="text-[7px] uppercase tracking-[0.12em] text-mist/70">{t("hangar.level")}</div>
                  <div className="font-display text-sm font-bold text-ice">{level}<span className="text-[9px] text-mist">/{MAX_LEVEL}</span></div>
                  <Bar value={totalUpgrades} max={45} className="mt-1" height="h-1" />
                </div>
                <div className="rounded border border-white/10 bg-black/25 p-1.5">
                  <div className="text-[7px] uppercase tracking-[0.12em] text-mist/70">{t("hangar.specialAbility")}</div>
                  <div className="font-display text-sm font-bold text-flame">{def.specialName.split(" ")[0]}</div>
                  <div className="text-[8px] text-mist">{stats.specialCooldown.toFixed(0)}s {t("upgrade.specialDesc").split(",")[0]}</div>
                </div>
              </div>
              {owned ? (
                <Btn full size="md" className="mt-2" icon="bolt" onClick={() => go("upgrade")}>{t("hangar.viewUpgrades")}</Btn>
              ) : (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.14em] text-mist">
                    <span>{t("hangar.buyAircraft")}</span>
                    <span className="flex items-center gap-1 text-ember"><Icon name="coins" className="h-3 w-3" />{def.priceCoins.toLocaleString()}</span>
                  </div>
                  <Btn full size="md" icon="coins" onClick={() => setConfirm({ id: previewId, currency: "coins" })}>{t("hangar.buyAircraft")}</Btn>
                </div>
              )}
            </Panel>

            <div className="hidden items-center gap-2 rounded border border-white/10 bg-black/20 px-2.5 py-2 text-[9px] text-mist/70 lg:flex">
              <Icon name="info" className="h-3.5 w-3.5 shrink-0 text-plasma/70" />
              {lang === "en" ? "Every aircraft is obtainable with combat coins. Gems are a convenience, never a gate." : "Har bir uchuvchi jang tangalari bilan olinadi. Yashirin toshlar qulaylik, to'siq emas."}
            </div>
          </div>
        </div>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setConfirm(null)}>
          <Panel className="anim-pop w-full max-w-sm p-4" >
            <div onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <Kicker>{t("hangar.buyAircraft")}</Kicker>
                <button onClick={() => setConfirm(null)} className="text-mist hover:text-ice"><Icon name="close" className="h-4 w-4" /></button>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-ice">{AIRCRAFT_BY_ID[confirm.id]?.name}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-mist">{AIRCRAFT_BY_ID[confirm.id]?.description}</p>
              <div className="my-3 flex items-center justify-between rounded border border-white/10 bg-black/30 p-2">
                <span className="flex items-center gap-1.5 font-display text-sm font-bold text-ember">
                  <Icon name={confirm.currency === "coins" ? "coins" : "gems"} className="h-4 w-4" />
                  {confirm.currency === "coins" ? AIRCRAFT_BY_ID[confirm.id]?.priceCoins.toLocaleString() : AIRCRAFT_BY_ID[confirm.id]?.priceGems}
                </span>
                <span className="text-[9px] uppercase tracking-[0.14em] text-mist">{confirm.currency === "coins" ? t("nav.free") : "GEMS"}</span>
              </div>
              <div className="flex gap-2">
                <Btn full variant="ghost" onClick={() => setConfirm(null)}>{t("nav.cancel")}</Btn>
                <Btn full icon="check" onClick={tryBuy}>{t("nav.confirm")}</Btn>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-white/10 bg-black/25 px-1.5 py-1 text-center">
      <div className="text-[7px] uppercase tracking-[0.1em] text-mist/70">{label}</div>
      <div className="font-display text-[11px] font-semibold text-ice">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function UpgradeBay() {
  const { save, t, go, upgrade, toast, lang } = useStore();
  const def = AIRCRAFT_BY_ID[save.selected] ?? AIRCRAFT[0];
  const owned = save.owned[def.id];
  const upgrades = owned?.upgrades ?? { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 };
  const stats = resolveStats(def, upgrades);
  const nextStats = (key: keyof typeof upgrades) => resolveStats(def, { ...upgrades, [key]: Math.min(9, upgrades[key] + 1) });
  const level = aircraftLevel(def, upgrades);
  const invested = UPGRADE_KEYS.reduce((sum, key) => {
    let total = 0;
    for (let i = 0; i < upgrades[key]; i++) total += upgradeCost(def, i + 1, key);
    return sum + total;
  }, 0);

  const buy = (key: keyof typeof upgrades) => {
    const ok = upgrade(def.id, key);
    if (!ok) toast(t("common.notEnoughCoins"), "danger");
  };

  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,122,26,0.12),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1300px] flex-col">
        <TopBar onBack={() => go("hangar")} title={t("upgrade.title")} subtitle={def.name} backLabel={t("nav.back")}
          right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="grid flex-1 gap-3 px-3 py-3 sm:px-5 lg:grid-cols-[340px_1fr]">
          <div className="space-y-2.5">
            <Panel className="relative overflow-hidden">
              <div className="h-44 bg-[radial-gradient(ellipse_at_center,rgba(50,95,140,0.4),transparent_70%)]">
                <AircraftPreview silhouette={def.silhouette} paint={def.paint[owned?.skin ?? 0] ?? def.paint[0]} className="h-full w-full" scale={0.85} />
              </div>
              <div className="border-t border-white/10 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-lg font-bold uppercase tracking-wide text-ice">{def.name}</div>
                    <div className="text-[9px] uppercase tracking-[0.16em] text-flame">{def.role}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[8px] uppercase tracking-[0.14em] text-mist">{t("hangar.level")}</div>
                    <div className="font-display text-xl font-bold text-flame">{String(level).padStart(2, "0")}</div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="rounded border border-white/10 bg-black/25 p-1.5">
                    <div className="text-[7px] uppercase tracking-[0.1em] text-mist/70">{t("upgrade.totalInvested")}</div>
                    <div className="flex items-center gap-1 font-display text-[11px] font-semibold text-ember"><Icon name="coins" className="h-3 w-3" />{invested.toLocaleString()}</div>
                  </div>
                  <div className="rounded border border-white/10 bg-black/25 p-1.5">
                    <div className="text-[7px] uppercase tracking-[0.1em] text-mist/70">{t("game.health")}</div>
                    <div className="font-display text-[11px] font-semibold text-ice">{stats.maxHealth} <span className="text-[8px] text-mist">+{stats.maxArmor} armor</span></div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  <Tag tone="slate">DMG {stats.gunDamage.toFixed(1)}</Tag>
                  <Tag tone="slate">SPD {Math.round(stats.maxSpeed * 3.6)}</Tag>
                  <Tag tone="slate">MSL {stats.missiles}</Tag>
                  <Tag tone="flame">CD {stats.specialCooldown.toFixed(0)}s</Tag>
                </div>
              </div>
            </Panel>
            <Panel className="p-2.5">
              <SectionLabel>{t("upgrade.sub")}</SectionLabel>
              <p className="text-[10px] leading-relaxed text-mist">{t("upgrade.spend")}</p>
              <Btn full size="sm" className="mt-2" variant="secondary" icon="plane" onClick={() => go("hangar")}>{t("nav.hangar")}</Btn>
            </Panel>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Kicker>{t("upgrade.kicker")}</Kicker>
              <Tag tone="flame">{level}/10 {t("hangar.level")}</Tag>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {UPGRADE_KEYS.map((key) => {
                const meta = UPGRADE_META[key];
                const current = upgrades[key];
                const cost = upgradeCost(def, current + 1, key);
                const maxed = current >= 9;
                const canAfford = save.coins >= cost;
                const delta = nextStats(key);
                return (
                  <Panel key={key} className={cn("p-2.5 transition", !maxed && canAfford && "hover:border-flame/30")}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded border border-white/10 bg-black/30 text-flame">
                          <Icon name={meta.icon as "engine"} className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-ice">{t(`upgrade.${key}`)}</div>
                          <div className="text-[8px] uppercase tracking-[0.1em] text-mist/70">LVL {current + 1} / {MAX_LEVEL}</div>
                        </div>
                      </div>
                      {maxed ? <Tag tone="toxic">{t("upgrade.maxed")}</Tag> : <Tag tone={canAfford ? "flame" : "slate"}><Icon name="coins" className="h-2.5 w-2.5" />{cost.toLocaleString()}</Tag>}
                    </div>
                    <p className="mt-1.5 min-h-[24px] text-[9px] leading-relaxed text-mist">{t(`upgrade.${key}Desc`)}</p>
                    <div className="mt-1.5 flex gap-0.5">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div key={i} className={cn("h-1.5 flex-1 rounded-sm", i < current + 1 ? "bg-gradient-to-r from-ember to-flame" : "bg-white/10")} />
                      ))}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[8px] text-mist/70">
                      <span>{key === "special" ? `CD ${delta.specialCooldown.toFixed(0)}s` : key === "guns" ? `DMG ${delta.gunDamage.toFixed(1)}` : key === "engine" ? `SPD ${Math.round(delta.maxSpeed * 3.6)}` : key === "armor" ? `HP ${delta.maxHealth}` : `MSL ${delta.missiles}`}</span>
                      <span>{lang === "en" ? "next level" : "keyingi daraja"}</span>
                    </div>
                    <Btn
                      full size="sm" className="mt-2"
                      variant={maxed ? "ghost" : canAfford ? "primary" : "secondary"}
                      disabled={maxed || !canAfford}
                      icon={maxed ? "check" : "bolt"}
                      onClick={() => buy(key)}
                    >
                      {maxed ? t("upgrade.maxed") : canAfford ? `${t("upgrade.upgradeCost")} · ${cost.toLocaleString()}` : t("common.notEnoughCoins")}
                    </Btn>
                  </Panel>
                );
              })}
            </div>
            <Panel className="p-3">
              <SectionLabel>{t("upgrade.statPreview")}</SectionLabel>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Metric label={t("game.health")} value={stats.maxHealth} suffix="hp" />
                <Metric label={t("game.armor")} value={stats.maxArmor} suffix="armor" />
                <Metric label={t("hangar.guns")} value={stats.gunDamage} suffix="dmg" />
                <Metric label={t("game.missiles")} value={stats.missiles} suffix="racks" />
                <Metric label={t("hangar.speed")} value={Math.round(stats.maxSpeed * 3.6)} suffix="km/h" />
                <Metric label={t("hangar.agility")} value={stats.turnRate.toFixed(2)} suffix="rad/s" />
                <Metric label={t("game.bombs")} value={stats.bombs} suffix="bombs" />
                <Metric label={t("game.flare")} value={stats.flares} suffix="flares" />
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, suffix }: { label: string; value: number | string; suffix: string }) {
  return (
    <div className="rounded border border-white/10 bg-black/25 p-2">
      <div className="text-[7px] uppercase tracking-[0.12em] text-mist/70">{label}</div>
      <div className="font-display text-base font-bold text-ice">{value} <span className="text-[8px] font-normal text-mist/70">{suffix}</span></div>
    </div>
  );
}
