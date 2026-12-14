# SKYSTRIKE: Aerial Warfare

**Original mobile-first 3D arcade air-combat game.** Ten original jets, five war zones, fifty missions, six multi-phase bosses, and a touch HUD designed for one-thumb dogfights. Built as a playable WebGL vertical slice with Three.js + React + Vite + Tailwind, architected so the same systems port cleanly to Unity URP.

> Working title. All aircraft names, silhouettes, zones, enemies, bosses, iconography and generated key art are original to this project. No third-party combat art is used.

---

## 1. Run the game

```bash
npm install
npm run dev      # local preview
npm run build    # production single-file build in dist/
npm run preview  # serve the production build
```

The deploy target serves `dist/index.html`. Public key art lives in `public/images/`. Progress is stored locally under the `skystrike.save.v1` localStorage key.

---

## 2. Controls

### Touch (mobile-first)

| Input | Action |
| --- | --- |
| Left thumb joystick (or tilt/gyro) | Pitch / roll / turn authority |
| Hold **GUN** | Machine gun with heat + overheat lockout |
| Tap **MISSILE** | Homing missile at the soft-locked target |
| Tap **SPECIAL** | Aircraft-unique ability (dash, cloak, carpet, lance, …) |
| Tap **FLARE** | Drops decoys; breaks enemy missile lock |
| Hold **BOOST** | Afterburner, drains the boost meter |
| Tap **BOMB** | Gravity bomb (only when the loadout carries bombs) |

### Keyboard / gamepad (desktop test)

- **WASD / arrows** steer · **Space** gun · **F** missile · **E** special · **Q** flare · **B** bomb · **Shift** afterburner · **Esc** pause
- Gamepad: left stick steer, RT/A gun, X missile, Y special, B flare, LB boost

Aim assist is a 0–100% slider. Lock-on uses a forward cone, shows a live lock timer and target distance, and supports both air and ground targets.

---

## 3. Systems in this build

- **Arcade flight model** — pitch/yaw/roll, speed-sensitive turn rate, throttle, afterburner, hover mode, terrain/water/structure collision, world-boundary recall.
- **Chase camera** — smooth lag, speed-based FOV, hit/explosion shake, terrain-safe framing.
- **Weapons** — pooled tracers, heat model, homing missiles, bombs, flares, and 10 unique specials.
- **Enemy AI** — patrol → chase → attack → evade states, three difficulty tiers (Rookie/Veteran/Ace), ground/sea/air units, telegraphed missile attacks.
- **Mission director** — dogfight, ground assault, escort, survival, bombing run, boss battle; star rating from time + hull integrity; wave spawning.
- **Bosses** — six original capital targets with 2–3 phases, weak-point nodes, charged lance corridors, missile barrages and phase-transition minions.
- **Progression** — coins/gems, five upgrade tracks × ten levels, paint skins, daily streak, achievements, leaderboard, shop, rewarded-ad simulations, local JSON save.
- **Localization** — English, Uzbek, Russian, Turkish string tables with runtime switching.
- **Accessibility** — aim-assist slider, control-size slider, invert pitch, vibration toggle, reduce-effects mode, colorblind-safe radar shapes, no mandatory gyro.
- **Performance** — object-pooled projectiles, custom GPU particle fields, instanced clouds/buildings, capped DPR, fog culling, procedural art (zero model downloads), synthesized Web Audio (zero audio downloads).

---

## 4. Project structure

```
src/
├─ App.tsx                 # splash, router, toast channel
├─ store.tsx               # save file, economy, progression, screen router
├─ index.css               # design tokens, HUD styling, animation library
├─ components/
│  ├─ ui.tsx               # icons, buttons, bars, panels, stars, toggles
│  ├─ HUD.tsx              # radar, reticle, joystick, weapon cluster, pause
│  └─ AircraftPreview.tsx  # rotatable 3D hangar preview
├─ game/
│  ├─ types.ts             # shared contracts
│  ├─ data.ts              # aircraft, zones, missions, bosses, economy, save
│  ├─ i18n.ts              # 4-language string table
│  ├─ models.ts            # procedural aircraft/enemies/bosses/worlds
│  ├─ engine.ts            # flight, combat, AI, missions, bosses, telemetry
│  └─ audio.ts             # Web Audio synth engine, SFX, zone music
├─ screens/
│  ├─ MainMenu.tsx         # command terminal, next sortie, nav grid
│  ├─ WorldTour.tsx        # theatre select + mission board
│  ├─ Hangar.tsx           # roster, 3D preview, paint, upgrade bay
│  ├─ Briefing.tsx         # loadout, intel, launch
│  ├─ GameView.tsx         # canvas + engine lifecycle + intro
│  ├─ Results.tsx          # stars, rewards, revive/double-ad demo
│  ├─ Meta.tsx             # shop, settings, achievements, ladder, daily
│  └─ Docs.tsx             # production dossier (architecture/balance/etc.)
public/images/             # original generated key art for menu + 5 zones
docs/balancing.csv         # aircraft stat + upgrade cost + reward spreadsheet
```

### Unity production mapping

| Web module | Unity equivalent |
| --- | --- |
| `game/data.ts` | ScriptableObject definitions (`AircraftDefinition`, `ZoneDefinition`, `EnemyDefinition`, `MissionDefinition`, `UpgradeTable`) |
| `game/engine.ts` | `PlayerController`, `FlightModel`, `WeaponSystem`, `LockOnSystem`, `EnemyAI`, `BossController`, `MissionManager`, `ObjectPool` |
| `store.tsx` + `data.ts` save helpers | `SaveSystem` (local JSON + cloud adapter) |
| `game/i18n.ts` | `Localization` string tables |
| `game/audio.ts` | `AudioManager` + FMOD/Wwise integration |
| `components/HUD.tsx` | `HUDController` / UI Toolkit canvas |

Full architecture, script list, build guide and roadmap are available in-game under **Dev docs**.

---

## 5. Content database

- **10 playable aircraft** — Falcon X-1, Viper MK2, Raptor Shadow, Thunderbolt A9, Phantom Edge, Storm Eagle, Nighthawk Prime, Cyclone VTOL, Titan Gunship, Aurora Zero. Each has five base stats, an original special ability, paint skins and five upgrade tracks.
- **5 zones × 10 missions** — Azure Coast, Crimson Desert, Frozen Peaks, Neon Metropolis, Volcanic Inferno. Each zone has its own palette, weather, hazard, enemy order of battle, music and boss.
- **6 bosses** — Armored Cruiser, Carrier Dreadnought, Giant Sand Fortress, Arctic Carrier Jet, Mega Mothership Drone, The Sky Titan (three phases, final stratosphere duel).
- **9 enemy archetypes** — drones, light jets, heavy bombers, attack helicopters, SAMs, tanks, AA turrets, missile frigates, elite aces.
- **6 mission types** — dogfight, ground assault, escort, survival, bombing run, boss.
- **Economy** — coins, gems, upgrade cost curve, mission reward curve, first-clear gems, daily streak jackpot, achievement payouts, fair shop (every jet obtainable with combat coins).

The full spreadsheet is `docs/balancing.csv`; the live in-game balance sheet derives directly from the same formulas.

---

## 6. Build & export (production)

### Android
1. Unity 2022.3 LTS + URP; switch platform to Android, ASTC compression.
2. IL2CPP, ARM64, Target API 34+, Vulkan + GLES3 fallback, 60 Hz.
3. Package `com.zyvora.skystrike`; keystore in CI secrets.
4. Build `.aab`, test on mid-range hardware, upload to Play Console internal track.

### iOS
1. Switch platform to iOS, minimum iOS 14, Metal, ARM64.
2. Signing team, camera/motion usage strings, Game Center + Push capabilities.
3. Archive Release, validate, upload via Transporter, TestFlight first.
4. Verify thermal behavior over 20-minute sessions and landscape default.

### Web (this build)
```bash
npm install
npm run build   # emits a single self-contained dist/index.html
```

---

## 7. Post-launch roadmap

| Phase | Window | Highlights |
| --- | --- | --- |
| Launch | Week 0 | 5 zones, 50 missions, 10 aircraft, bosses, daily, shop, 4 languages |
| Season 01 | Week 2 | Arctic Foundry zone, paint skins, weekly challenges, cloud save |
| Season 02 | Week 6 | Co-op sorties, Ace difficulty, stealth drone carrier, cosmetic battle pass |
| Live ops | Week 10 | Async + live PvP dogfight, clans, player missions, spectator replays |
| Platform | Week 14 | Steam/Epic release, controller remapping, foldable/tablet HUD, accessibility audit |

---

## 8. Originality & credits

- **Design / engineering:** Zyvora Labs (Qevrix-Coder pipeline).
- **Art direction:** original procedural silhouettes, environments and generated key art. No copyrighted aircraft, logos or franchise assets.
- **Audio:** synthesized in-engine; no sampled music.
- **Fonts:** Chakra Petch + Inter (SIL Open Font License).
- **Library credits:** Three.js, React, Vite, Tailwind CSS, clsx, tailwind-merge.

© 2026 Zyvora Labs. SKYSTRIKE: Aerial Warfare is an original work. All rights reserved.
