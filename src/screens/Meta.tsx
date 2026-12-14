import { useState } from "react";
import {
  ACHIEVEMENTS, AIRCRAFT, DAILY_REWARDS, LEADERBOARD, SHOP_OFFERS, SKINS, aircraftLevel,
  totalStars,
} from "@/game/data";
import { LANGUAGES } from "@/game/i18n";
import {
  Bar, Btn, Currency, Icon, Kicker, Panel, SectionLabel, Slider, Tag, Toggle, TopBar,
} from "@/components/ui";
import { useStore } from "@/store";
import { cn } from "@/utils/cn";

/* ================================================================== */
/* SHOP                                                               */
/* ================================================================== */
export function Shop() {
  const { save, t, go, buyAircraft, equipAircraft, buySkin, unlockPaintKit, addCurrency, toast, lang, currentPaint, selectSkin } = useStore();
  const [tab, setTab] = useState<"packs" | "aircraft" | "paint">("packs");
  const [adUsed, setAdUsed] = useState(false);
  const selected = AIRCRAFT.find((a) => a.id === save.selected) ?? AIRCRAFT[0];

  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_0%,rgba(69,214,255,0.1),transparent_50%),radial-gradient(circle_at_15%_70%,rgba(255,122,26,0.08),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1300px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("shop.title")} subtitle={t("shop.kicker")} backLabel={t("nav.back")}
          right={<><Currency coins={save.coins} gems={save.gems} /><Btn size="sm" variant="secondary" icon="settings" onClick={() => go("settings")} /></>} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <div className="grid gap-2 lg:grid-cols-[1fr_auto]">
            <div>
              <Kicker>{t("shop.kicker")}</Kicker>
              <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("shop.title")}</h1>
              <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-mist">{t("shop.sub")}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Tag tone="toxic"><Icon name="shield" className="h-2.5 w-2.5" />{t("shop.noPayToWin")}</Tag>
              <button
                disabled={adUsed}
                onClick={() => { setAdUsed(true); addCurrency(75); toast(t("shop.adReward"), "toxic"); }}
                className={cn("flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-display text-[9px] font-semibold uppercase tracking-[0.12em] transition", adUsed ? "border-white/10 bg-white/5 text-mist" : "border-plasma/40 bg-plasma/10 text-plasma hover:bg-plasma/20")}
              >
                <Icon name="play" className="h-3 w-3" />{adUsed ? t("results.adUsed") : `${t("shop.watchAd")} · ${t("shop.adReward")}`}
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-1 rounded-lg border border-white/10 bg-black/30 p-1">
            {[
              { id: "packs" as const, label: t("shop.packsTab"), icon: "coins" as const },
              { id: "aircraft" as const, label: t("shop.aircraftTab"), icon: "plane" as const },
              { id: "paint" as const, label: t("shop.skins"), icon: "brush" as const },
            ].map((tb) => (
              <button key={tb.id} onClick={() => setTab(tb.id)} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition", tab === tb.id ? "bg-flame text-[#1a0d02]" : "text-mist hover:bg-white/5")}>
                <Icon name={tb.icon} className="h-3.5 w-3.5" />{tb.label}
              </button>
            ))}
          </div>

          {tab === "packs" && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SHOP_OFFERS.map((offer) => {
                const icon = offer.kind === "coins" ? "coins" : offer.kind === "gems" ? "gems" : "brush";
                const buy = () => {
                  if (offer.kind === "coins") {
                    if (save.gems < offer.priceGems) { toast(t("shop.insufficient"), "danger"); return; }
                    addCurrency(offer.amount, -offer.priceGems);
                    toast(`+${offer.amount.toLocaleString()}`, "toxic");
                  } else if (offer.kind === "gems") {
                    addCurrency(0, offer.amount);
                    toast(`+${offer.amount} 💎 · ${t("shop.adSim")}`, "plasma");
                  } else {
                    if (!unlockPaintKit(selected.id)) toast(t("shop.insufficient"), "danger");
                  }
                };
                return (
                  <Panel key={offer.id} className={cn("relative overflow-hidden p-3", offer.id === "coins-m" && "border-ember/30")}>
                    {offer.id === "coins-m" && <span className="absolute right-0 top-0 rounded-bl bg-flame px-2 py-0.5 font-display text-[7px] font-bold uppercase tracking-[0.16em] text-[#1a0d02]">{t("shop.bestValue")}</span>}
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-white/10 bg-black/30 text-ember"><Icon name={icon} className="h-5 w-5" /></div>
                      <div>
                        <div className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-ice">{offer.label}</div>
                        <div className="text-[9px] text-mist">{offer.kind === "coins" ? `${offer.amount.toLocaleString()} coins` : offer.kind === "gems" ? `${offer.amount} gems` : "All paint skins"}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <Tag tone={offer.kind === "gems" ? "plasma" : "flame"}>{offer.bonus}</Tag>
                      <Btn size="sm" variant={offer.kind === "gems" ? "outline" : "primary"} icon={offer.priceGems > 0 ? "gems" : "play"} onClick={buy}>
                        {offer.kind === "gems" ? t("shop.adSim") : offer.priceGems > 0 ? `${offer.priceGems} 💎` : t("shop.purchase")}
                      </Btn>
                    </div>
                  </Panel>
                );
              })}
              <Panel flat className="p-3 sm:col-span-2 lg:col-span-3">
                <div className="flex items-start gap-2">
                  <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-plasma" />
                  <p className="text-[10px] leading-relaxed text-mist">
                    {t("shop.adNote")} {lang === "en" ? "Every airframe can be purchased with combat coins; gems shorten the grind but never unlock exclusive power. Gem packs in this build are simulated and grant currency without payment." : "Har bir uchuvchi jang tangalari bilan sotib olinadi; yashirin toshlar vaqtni qisqartiradi, ammo hech qachon eksklyuziv kuch bermaydi."}
                  </p>
                </div>
              </Panel>
            </div>
          )}

          {tab === "aircraft" && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {AIRCRAFT.map((a) => {
                const owned = Boolean(save.owned[a.id]);
                return (
                  <Panel key={a.id} className={cn("p-2.5", save.selected === a.id && "border-toxic/30")}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded border border-white/10 bg-black/30 text-flame"><Icon name={owned ? "plane" : "lock"} className="h-4 w-4" /></div>
                        <div>
                          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.08em] text-ice">{a.name}</div>
                          <div className="text-[8px] uppercase tracking-[0.1em] text-mist">{a.role}</div>
                        </div>
                      </div>
                      {save.selected === a.id && <Tag tone="toxic">{t("common.equipped")}</Tag>}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[9px] leading-relaxed text-mist">{a.description}</p>
                    <div className="mt-1.5 grid grid-cols-4 gap-1 text-center">
                      {[["SPD", a.stats.speed], ["AGI", a.stats.agility], ["ARM", a.stats.armor], ["FIRE", a.stats.firepower]].map(([k, v]) => (
                        <div key={k as string} className="rounded bg-black/25 py-0.5">
                          <div className="text-[6px] text-mist/70">{k}</div>
                          <div className="font-display text-[10px] font-semibold text-ice">{v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      {owned ? (
                        <Btn full size="sm" variant={save.selected === a.id ? "success" : "secondary"} icon="check" onClick={() => equipAircraft(a.id)}>{save.selected === a.id ? t("common.equipped") : t("common.equip")}</Btn>
                      ) : (
                        <>
                          <Btn full size="sm" icon="coins" onClick={() => { if (!buyAircraft(a.id, "coins")) toast(t("common.notEnoughCoins"), "danger"); }}>{a.priceCoins.toLocaleString()}</Btn>
                          {a.priceGems > 0 && <Btn size="sm" variant="outline" icon="gems" onClick={() => { if (!buyAircraft(a.id, "gems")) toast(t("common.notEnoughGems"), "danger"); }}>{a.priceGems}</Btn>}
                        </>
                      )}
                    </div>
                  </Panel>
                );
              })}
            </div>
          )}

          {tab === "paint" && (
            <div className="mt-3 grid gap-2 lg:grid-cols-[260px_1fr]">
              <Panel className="p-2.5">
                <SectionLabel>{t("hangar.roster")}</SectionLabel>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
                  {AIRCRAFT.filter((a) => save.owned[a.id]).map((a) => (
                    <button key={a.id} onClick={() => equipAircraft(a.id)} className={cn("flex items-center gap-1.5 rounded border p-1.5 text-left transition", a.id === selected.id ? "border-flame/50 bg-flame/10" : "border-white/10 bg-black/20 hover:border-white/25")}>
                      <span className="h-6 w-6 rounded-full border border-white/20" style={{ background: `linear-gradient(135deg,#${(a.paint[0].primary).toString(16).padStart(6, "0")},#${(a.paint[0].accent).toString(16).padStart(6, "0")})` }} />
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[9px] font-semibold uppercase tracking-[0.06em] text-ice">{a.name}</span>
                        <span className="block text-[7px] text-mist">LVL {save.owned[a.id].level}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </Panel>
              <div className="space-y-2">
                <Panel className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-display text-sm font-bold uppercase tracking-wide text-ice">{selected.name}</div>
                      <div className="text-[9px] uppercase tracking-[0.12em] text-mist">{t("hangar.paint")} · {aircraftLevel(selected, save.owned[selected.id]?.upgrades ?? { engine: 0, armor: 0, guns: 0, missiles: 0, special: 0 })} {t("hangar.level")}</div>
                    </div>
                    <Btn size="sm" icon="brush" onClick={() => { if (!unlockPaintKit(selected.id)) toast(t("common.notEnoughGems"), "danger"); }}>240 💎</Btn>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {SKINS.map((skin, i) => {
                      const ownedSkins = save.skins[selected.id] ?? [0];
                      const has = ownedSkins.includes(i);
                      const colors = skin.colors ?? selected.paint[0];
                      return (
                        <button
                          key={skin.id}
                          onClick={() => { if (has) selectSkin(selected.id, i); else if (!buySkin(selected.id, i)) toast(t("common.notEnoughGems"), "danger"); }}
                          className={cn("group relative overflow-hidden rounded border p-2 text-left transition", has ? "border-toxic/30 bg-toxic/[0.05]" : "border-white/10 bg-black/25 hover:border-white/25")}
                        >
                          <div className="h-12 rounded" style={{ background: `linear-gradient(135deg,#${colors.primary.toString(16).padStart(6, "0")},#${colors.accent.toString(16).padStart(6, "0")})` }}>
                            <div className="flex h-full items-end justify-end p-1"><span className="h-2 w-6 rounded-full" style={{ background: `#${colors.glow.toString(16).padStart(6, "0")}` }} /></div>
                          </div>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="font-display text-[9px] font-semibold uppercase tracking-[0.08em] text-ice">{skin.name}</span>
                            {has ? <Icon name="check" className="h-3 w-3 text-toxic" /> : <span className="flex items-center gap-0.5 font-display text-[8px] text-plasma"><Icon name="gems" className="h-2.5 w-2.5" />{skin.price}</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Panel>
                <Panel flat className="flex items-center gap-2 p-2.5">
                  <div className="flex h-14 w-20 items-center justify-center rounded border border-white/10 bg-black/30">
                    <span style={{ color: `#${currentPaint(selected.id).accent.toString(16).padStart(6, "0")}` }}><Icon name="plane" className="h-7 w-7" /></span>
                  </div>
                  <div className="text-[10px] leading-relaxed text-mist">
                    <div className="font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-ice">{t("shop.skins")}</div>
                    {lang === "en" ? "Paint is cosmetic only — no stat changes." : "Bo'yoq faqat tashqi ko'rinish uchun — statistika o'zgarmaydi."}
                  </div>
                </Panel>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* SETTINGS                                                           */
/* ================================================================== */
export function SettingsScreen() {
  const { save, t, go, setSetting, resetProgress, toast, lang } = useStore();
  const settings = save.settings;
  const [confirmReset, setConfirmReset] = useState(false);

  const chooseTilt = async () => {
    setSetting("control", "tilt");
    const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (DME?.requestPermission) {
      try {
        const res = await DME.requestPermission();
        if (res !== "granted") toast(t("settings.controlsNote"), "danger");
      } catch {
        toast(t("settings.controlsNote"), "danger");
      }
    }
  };

  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(69,214,255,0.08),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1100px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("settings.title")} subtitle={t("settings.kicker")} backLabel={t("nav.back")}
          right={<Btn size="sm" variant="ghost" icon="file" onClick={() => go("docs")} />} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <Kicker>{t("settings.kicker")}</Kicker>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("settings.title")}</h1>
          <p className="mt-1 text-[11px] text-mist">{t("settings.sub")}</p>

          <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
            <Panel className="p-3">
              <SectionLabel>{t("settings.controls")}</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5">
                <button onClick={() => setSetting("control", "joystick")} className={cn("flex items-center gap-2 rounded border p-2 text-left transition", settings.control === "joystick" ? "border-flame/50 bg-flame/10" : "border-white/10 bg-black/20 hover:border-white/25")}>
                  <Icon name="joystick" className={cn("h-5 w-5", settings.control === "joystick" ? "text-flame" : "text-mist")} />
                  <div><div className="font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-ice">{t("settings.joystick")}</div><div className="text-[8px] text-mist">Default</div></div>
                </button>
                <button onClick={chooseTilt} className={cn("flex items-center gap-2 rounded border p-2 text-left transition", settings.control === "tilt" ? "border-flame/50 bg-flame/10" : "border-white/10 bg-black/20 hover:border-white/25")}>
                  <Icon name="tilt" className={cn("h-5 w-5", settings.control === "tilt" ? "text-flame" : "text-mist")} />
                  <div><div className="font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-ice">{t("settings.tilt")}</div><div className="text-[8px] text-mist">Gyro</div></div>
                </button>
              </div>
              <div className="mt-2">
                <Slider label={t("settings.aimAssist")} value={settings.aimAssist} min={0} max={100} step={5} display={`${settings.aimAssist}%`} onChange={(v) => setSetting("aimAssist", v)} />
                <Slider label={t("settings.controlSize")} value={settings.controlSize} min={80} max={130} step={5} display={`${settings.controlSize}%`} onChange={(v) => setSetting("controlSize", v)} />
              </div>
              <div className="divide-y divide-white/[0.06]">
                <Toggle label={t("settings.invertPitch")} on={settings.invertPitch} onChange={(v) => setSetting("invertPitch", v)} />
                <Toggle label={t("settings.vibration")} hint={t("settings.accessibilityNote")} on={settings.vibration} onChange={(v) => setSetting("vibration", v)} />
              </div>
              <p className="mt-1 text-[9px] leading-relaxed text-mist/60">{t("settings.controlsNote")}</p>
            </Panel>

            <Panel className="p-3">
              <SectionLabel>{t("settings.audio")}</SectionLabel>
              <div className="divide-y divide-white/[0.06]">
                <Toggle label={t("settings.sfx")} on={settings.sfx} onChange={(v) => setSetting("sfx", v)} />
                <Toggle label={t("settings.music")} on={settings.music} onChange={(v) => setSetting("music", v)} />
                <Toggle label={t("settings.showFps")} on={settings.showFps} onChange={(v) => setSetting("showFps", v)} />
                <Toggle label={t("settings.reduceEffects")} hint={lang === "en" ? "Lowers cloud/terrain density for older phones" : "Eski telefonlar uchun bulut va relyef zichligini kamaytiradi"} on={settings.reduceEffects} onChange={(v) => setSetting("reduceEffects", v)} />
              </div>
              <div className="mt-2 rounded border border-plasma/20 bg-plasma/[0.05] p-2">
                <div className="flex items-center gap-1.5 font-display text-[9px] font-semibold uppercase tracking-[0.12em] text-plasma"><Icon name="eye" className="h-3.5 w-3.5" />{t("settings.accessibility")}</div>
                <p className="mt-1 text-[9px] leading-relaxed text-mist">{t("settings.accessibilityNote")}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <Tag tone="plasma">{t("settings.colorblind")}</Tag>
                  <Tag tone="slate">{t("settings.controlSize")}</Tag>
                  <Tag tone="slate">{t("game.autoAim")}</Tag>
                </div>
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel>{t("settings.language")}</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5">
                {LANGUAGES.map((l) => (
                  <button key={l.id} onClick={() => setSetting("language", l.id)} className={cn("flex items-center justify-between rounded border px-2.5 py-2 text-left transition", settings.language === l.id ? "border-flame/50 bg-flame/10" : "border-white/10 bg-black/20 hover:border-white/25")}>
                    <span>
                      <span className="block font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-ice">{l.native}</span>
                      <span className="block text-[8px] text-mist">{l.label}</span>
                    </span>
                    {settings.language === l.id && <Icon name="check" className="h-3.5 w-3.5 text-flame" />}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5 rounded border border-white/10 bg-black/20 px-2 py-1.5 text-[9px] text-mist">
                <Icon name="info" className="h-3 w-3 text-flame" />{lang === "en" ? "All UI strings are localized from a single string table." : "Barcha UI satrlari bitta jadvaldan tarjima qilinadi."}
              </div>
            </Panel>

            <Panel className="p-3">
              <SectionLabel>{t("settings.about")}</SectionLabel>
              <div className="space-y-1.5 text-[10px] leading-relaxed text-mist">
                <div className="flex items-center justify-between"><span>Build</span><span className="font-display text-ice">Web vertical slice 0.9.4</span></div>
                <div className="flex items-center justify-between"><span>Renderer</span><span className="font-display text-ice">Three.js · WebGL2</span></div>
                <div className="flex items-center justify-between"><span>Save</span><span className="font-display text-ice">localStorage JSON</span></div>
                <div className="flex items-center justify-between"><span>Progress</span><span className="font-display text-ice">{totalStars(save)} {t("menu.stars")}</span></div>
              </div>
              <div className="mt-2 flex gap-1.5">
                <Btn full size="sm" variant="secondary" icon="file" onClick={() => go("docs")}>{t("nav.docs")}</Btn>
                <Btn full size="sm" variant="danger" icon="refresh" onClick={() => setConfirmReset(true)}>{t("settings.resetProgress")}</Btn>
              </div>
            </Panel>
          </div>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <Panel className="anim-pop w-full max-w-sm p-4">
            <div className="flex items-center gap-2 text-danger"><Icon name="warning" className="h-5 w-5" /><span className="font-display text-sm font-bold uppercase tracking-wide">{t("settings.resetProgress")}</span></div>
            <p className="mt-2 text-[11px] leading-relaxed text-mist">{t("settings.resetConfirm")}</p>
            <div className="mt-3 flex gap-2">
              <Btn full variant="ghost" onClick={() => setConfirmReset(false)}>{t("nav.cancel")}</Btn>
              <Btn full variant="danger" icon="refresh" onClick={() => { resetProgress(); setConfirmReset(false); }}>{t("nav.confirm")}</Btn>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* ACHIEVEMENTS                                                       */
/* ================================================================== */
export function Achievements() {
  const { save, t, go, claimAchievement, lang } = useStore();
  const unlocked = save.achievements.length;
  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_0%,rgba(255,179,64,0.08),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1100px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("achievements.title")} subtitle={t("achievements.kicker")} backLabel={t("nav.back")} right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <Kicker>{t("achievements.kicker")}</Kicker>
              <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("achievements.title")}</h1>
              <p className="mt-1 text-[11px] text-mist">{t("achievements.sub")}</p>
            </div>
            <Tag tone="flame">{unlocked}/{ACHIEVEMENTS.length} {t("achievements.unlocked")}</Tag>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: t("game.kills"), value: save.stats.totalKills, icon: "crosshair" as const },
              { label: t("menu.rank"), value: save.stats.missionsWon, icon: "medal" as const },
              { label: t("menu.stars"), value: totalStars(save), icon: "star" as const },
              { label: t("results.score"), value: save.stats.bestScore, icon: "trophy" as const },
            ].map((s) => (
              <Panel key={s.label} className="p-2.5">
                <div className="flex items-center gap-1 text-[8px] uppercase tracking-[0.16em] text-mist"><Icon name={s.icon} className="h-3 w-3 text-flame/80" />{s.label}</div>
                <div className="mt-0.5 font-display text-lg font-bold text-ice">{s.value.toLocaleString()}</div>
              </Panel>
            ))}
          </div>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const progress = save.stats[a.stat] ?? 0;
              const done = progress >= a.target;
              const claimed = save.achievements.includes(a.id);
              return (
                <Panel key={a.id} className={cn("p-2.5 transition", done && !claimed && "border-ember/40 bg-ember/[0.05]")}>
                  <div className="flex items-start gap-2">
                    <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded border", done ? "border-ember/40 bg-ember/10 text-ember" : "border-white/10 bg-black/30 text-mist/60")}>
                      <Icon name={a.icon as "crosshair"} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-[10px] font-semibold uppercase tracking-[0.08em] text-ice">{a.name}</span>
                        {claimed ? <Tag tone="toxic"><Icon name="check" className="h-2.5 w-2.5" />{t("achievements.claimed")}</Tag> : done ? <Tag tone="flame">{t("achievements.unlocked")}</Tag> : <Tag tone="slate">{t("achievements.locked")}</Tag>}
                      </div>
                      <p className="text-[9px] leading-relaxed text-mist">{a.description}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <Bar value={Math.min(100, (progress / a.target) * 100)} color={done ? "toxic" : "flame"} height="h-1" />
                        <span className="shrink-0 font-display text-[8px] text-mist">{Math.min(progress, a.target)}/{a.target}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[8px] text-mist"><span className="flex items-center gap-0.5 text-ember"><Icon name="coins" className="h-2.5 w-2.5" />{a.coins}</span><span className="flex items-center gap-0.5 text-plasma"><Icon name="gems" className="h-2.5 w-2.5" />{a.gems}</span></span>
                        {done && !claimed ? (
                          <Btn size="xs" variant="primary" onClick={() => claimAchievement(a.id)}>{t("achievements.claim")}</Btn>
                        ) : (
                          <span className="text-[8px] uppercase tracking-[0.1em] text-mist/50">{claimed ? t("achievements.claimed") : t("achievements.reward")}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
          <p className="mt-2 text-center text-[9px] text-mist/60">{lang === "en" ? "Ribbons are evaluated against your career stats after every sortie." : "Nishonlar har bir uchishdan keyin martaba statistikalariga qarab baholanadi."}</p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* LEADERBOARD                                                        */
/* ================================================================== */
export function Leaderboard() {
  const { save, t, go, lang } = useStore();
  const rows = [...LEADERBOARD.map((r) => ({ ...r, you: false })), { callsign: save.callsign, score: save.stats.bestScore, tier: "You", you: true }]
    .sort((a, b) => b.score - a.score);
  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,122,26,0.1),transparent_50%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[900px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("leaderboard.title")} subtitle={t("leaderboard.kicker")} backLabel={t("nav.back")} right={<Tag tone="flame">{t("leaderboard.weekly")}</Tag>} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <Kicker>{t("leaderboard.kicker")}</Kicker>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("leaderboard.title")}</h1>
          <p className="mt-1 text-[11px] text-mist">{t("leaderboard.sub")}</p>
          <Panel className="mt-3 overflow-hidden">
            <div className="grid grid-cols-[40px_1fr_90px_90px] gap-2 border-b border-white/10 bg-black/30 px-3 py-2 font-display text-[8px] uppercase tracking-[0.16em] text-mist">
              <span>{t("leaderboard.rank")}</span><span>{t("leaderboard.pilot")}</span><span className="text-right">{t("leaderboard.score")}</span><span className="text-right">TIER</span>
            </div>
            {rows.map((r, i) => (
              <div key={`${r.callsign}-${i}`} className={cn("grid grid-cols-[40px_1fr_90px_90px] items-center gap-2 border-b border-white/[0.04] px-3 py-2 transition last:border-0", r.you ? "bg-flame/10" : i % 2 ? "bg-white/[0.015]" : "")}>
                <span className={cn("font-display text-sm font-bold", i === 0 ? "text-ember" : i === 1 ? "text-ice" : i === 2 ? "text-[#c98f55]" : "text-mist/70")}>{String(i + 1).padStart(2, "0")}</span>
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[8px]", r.you ? "border-flame/50 bg-flame/20 text-flame" : "border-white/15 bg-white/5 text-mist")}><Icon name={r.you ? "star" : "users"} className="h-2.5 w-2.5" /></span>
                  <span className={cn("truncate font-display text-[11px] font-semibold uppercase tracking-[0.08em]", r.you ? "text-flame" : "text-ice")}>{r.callsign}{r.you ? ` (${t("leaderboard.you")})` : ""}</span>
                </div>
                <span className="text-right font-display text-[11px] font-semibold text-ice">{r.score.toLocaleString()}</span>
                <span className={cn("text-right font-display text-[8px] uppercase tracking-[0.12em]", r.you ? "text-flame" : "text-mist")}>{r.tier}</span>
              </div>
            ))}
          </Panel>
          <div className="mt-2 flex items-center justify-between rounded border border-white/10 bg-black/25 px-3 py-2 text-[9px] text-mist">
            <span className="flex items-center gap-1.5"><Icon name="calendar" className="h-3.5 w-3.5 text-flame" />{t("leaderboard.weekly")}</span>
            <span>{t("leaderboard.reset")}</span>
          </div>
          <p className="mt-2 text-center text-[9px] text-mist/60">{lang === "en" ? "The global ladder is server-authoritative in production. This build merges a fixed bot roster with your best sortie." : "Global zina ishlab chiqarishda server tomonidan boshqariladi. Ushbu versiya botlar ro'yxati va sizning eng yaxshi uchishingizni birlashtiradi."}</p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* DAILY                                                              */
/* ================================================================== */
export function Daily() {
  const { save, t, go, claimDaily, toast, lang } = useStore();
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = save.daily.lastClaim === today;
  const streak = save.daily.streak;
  const next = DAILY_REWARDS[streak % 7];
  const claim = () => {
    const r = claimDaily();
    if (r) toast(`+${r.coins} · +${r.gems} 💎`, "toxic");
  };
  return (
    <div className="relative h-full overflow-y-auto scroll-thin bg-ink">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,179,64,0.1),transparent_55%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[1000px] flex-col">
        <TopBar onBack={() => go("menu")} title={t("daily.title")} subtitle={t("daily.kicker")} backLabel={t("nav.back")} right={<Currency coins={save.coins} gems={save.gems} />} />
        <div className="flex-1 px-3 py-3 sm:px-5">
          <Kicker>{t("daily.kicker")}</Kicker>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.04em] text-ice sm:text-3xl">{t("daily.title")}</h1>
          <p className="mt-1 text-[11px] text-mist">{t("daily.sub")}</p>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
            {DAILY_REWARDS.map((r, i) => {
              const claimedCount = claimedToday ? (streak % 7 === 0 ? 7 : streak % 7) : streak % 7;
              const isClaimed = i < claimedCount;
              const isNext = !claimedToday && i === claimedCount;
              return (
                <Panel key={r.day} className={cn("relative overflow-hidden p-2 text-center", isNext && "border-ember/50 bg-ember/[0.07]", isClaimed && "opacity-70")}>
                  {isNext && <span className="absolute right-1 top-1 h-1.5 w-1.5 animate-pulse rounded-full bg-flame shadow-[0_0_6px_#ff7a1a]" />}
                  <div className="text-[8px] uppercase tracking-[0.16em] text-mist">{t("daily.day")} {r.day}</div>
                  <div className={cn("mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full border", isClaimed ? "border-toxic/40 bg-toxic/10 text-toxic" : "border-ember/30 bg-ember/10 text-ember")}>
                    <Icon name={isClaimed ? "check" : i === 6 ? "trophy" : "coins"} className="h-4 w-4" />
                  </div>
                  <div className="mt-1 font-display text-[10px] font-bold text-ice">{r.coins.toLocaleString()}</div>
                  {r.gems > 0 && <div className="flex items-center justify-center gap-0.5 font-display text-[8px] text-plasma"><Icon name="gems" className="h-2.5 w-2.5" />{r.gems}</div>}
                  <div className="text-[7px] uppercase tracking-[0.1em] text-mist/60">{r.label}</div>
                </Panel>
              );
            })}
          </div>
          <Panel className="mt-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-display text-[9px] uppercase tracking-[0.18em] text-mist">{t("daily.streak")}</div>
                <div className="font-display text-xl font-bold text-ice">{streak} <span className="text-xs text-mist">/ 7</span></div>
                <div className="mt-1 w-32"><Bar value={streak % 7 || 7} max={7} /></div>
              </div>
              <div className="flex-1 text-center text-[10px] text-mist">
                {claimedToday ? t("daily.comeBack") : `${t("daily.next")}: ${next?.coins.toLocaleString()} coins${next?.gems ? ` + ${next.gems} 💎` : ""}`}
              </div>
              <Btn size="lg" icon={claimedToday ? "check" : "calendar"} disabled={claimedToday} onClick={claim}>
                {claimedToday ? t("daily.claimed") : t("daily.claim")}
              </Btn>
            </div>
          </Panel>
          <p className="mt-2 text-center text-[9px] text-mist/60">{lang === "en" ? "Streaks reset if you miss a day. Seven-day jackpot: 2,600 coins + 12 gems." : "Kun o'tkazib yuborsangiz seriya tiklanadi. Yetti kunlik yutuq: 2 600 tanga + 12 yashirin tosh."}</p>
        </div>
      </div>
    </div>
  );
}
