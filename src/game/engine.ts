/**
 * SKYSTRIKE combat engine.
 *
 * Systems in this file:
 *  - arcade flight model (pitch / yaw / throttle / boost / hover)
 *  - chase camera with lag, speed FOV and hit shake
 *  - gun / homing missile / bomb / flare / per-aircraft specials
 *  - enemy AI state machine with difficulty tiers
 *  - mission director (6 mission types, stars, waves, pickups)
 *  - multi-phase bosses with telegraphs and weak points
 *  - pooled projectiles, GPU-friendly particles and HUD telemetry
 */
import * as THREE from "three";
import { AudioManager } from "./audio";
import { AIRCRAFT_BY_ID, BOSSES, ENEMY_TYPES } from "./data";
import { buildAircraft, buildBoss, buildEnemy, buildPickup, buildWorld, OCEAN_ISLANDS, type Paint, type WorldHandle } from "./models";
import type {
  AircraftStats,
  EnemyTypeDef,
  GameOptions,
  GameResult,
  HudState,
  MissionDef,
  RadarBlip,
  Settings,
  ZoneDef,
} from "./types";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  grow: number;
  gravity: number;
  drag: number;
  color: THREE.Color;
}

class ParticleField {
  points: THREE.Points;
  private data: Particle[] = [];
  private cursor = 0;
  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private sizeAttr: THREE.BufferAttribute;
  private alphaAttr: THREE.BufferAttribute;

  constructor(max: number, additive: boolean) {
    const positions = new Float32Array(max * 3);
    const colors = new Float32Array(max * 3);
    const sizes = new Float32Array(max);
    const alphas = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uMap: { value: tex } },
      vertexShader: `
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (340.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uMap; varying vec3 vColor; varying float vAlpha;
        void main(){
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float a = tex.a * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor, a);
        }`,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.posAttr = geo.attributes.position as THREE.BufferAttribute;
    this.colAttr = geo.attributes.aColor as THREE.BufferAttribute;
    this.sizeAttr = geo.attributes.aSize as THREE.BufferAttribute;
    this.alphaAttr = geo.attributes.aAlpha as THREE.BufferAttribute;
    for (let i = 0; i < max; i++) {
      this.data.push({
        active: false,
        pos: new THREE.Vector3(0, -9999, 0),
        vel: new THREE.Vector3(),
        life: 0,
        max: 1,
        size: 0,
        grow: 0,
        gravity: 0,
        drag: 1,
        color: new THREE.Color(0xffffff),
      });
    }
    alphas.fill(0);
    sizes.fill(0);
  }

  spawn(opts: { pos: THREE.Vector3; vel?: THREE.Vector3; life?: number; size?: number; grow?: number; gravity?: number; drag?: number; color?: number; count?: number; spread?: number }) {
    const count = opts.count ?? 1;
    for (let n = 0; n < count; n++) {
      const p = this.data[this.cursor];
      this.cursor = (this.cursor + 1) % this.data.length;
      p.active = true;
      p.pos.copy(opts.pos);
      p.vel.copy(opts.vel ?? new THREE.Vector3());
      if (opts.spread) {
        p.vel.x += rand(-opts.spread, opts.spread);
        p.vel.y += rand(-opts.spread, opts.spread);
        p.vel.z += rand(-opts.spread, opts.spread);
      }
      p.life = p.max = opts.life ?? 0.8;
      p.size = opts.size ?? 2;
      p.grow = opts.grow ?? 0;
      p.gravity = opts.gravity ?? 0;
      p.drag = opts.drag ?? 0.98;
      p.color.setHex(opts.color ?? 0xffb340);
    }
  }

  update(dt: number) {
    const posArr = this.posAttr.array as Float32Array;
    const colArr = this.colAttr.array as Float32Array;
    const sizeArr = this.sizeAttr.array as Float32Array;
    const alphaArr = this.alphaAttr.array as Float32Array;
    for (let i = 0; i < this.data.length; i++) {
      const p = this.data[i];
      if (!p.active) {
        alphaArr[i] = 0;
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        alphaArr[i] = 0;
        continue;
      }
      p.pos.addScaledVector(p.vel, dt);
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(p.drag);
      p.size += p.grow * dt;
      const k = p.life / p.max;
      posArr[i * 3] = p.pos.x;
      posArr[i * 3 + 1] = p.pos.y;
      posArr[i * 3 + 2] = p.pos.z;
      colArr[i * 3] = p.color.r;
      colArr[i * 3 + 1] = p.color.g;
      colArr[i * 3 + 2] = p.color.b;
      sizeArr[i] = Math.max(0.1, p.size);
      alphaArr[i] = Math.min(1, k * 1.6);
    }
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
  }

  dispose() {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* ------------------------------------------------------------------ */

type EnemyState = "patrol" | "chase" | "attack" | "evade";

interface EnemyUnit {
  id: number;
  mesh: THREE.Group;
  type: EnemyTypeDef;
  hp: number;
  maxHp: number;
  pos: THREE.Vector3;
  yaw: number;
  pitch: number;
  state: EnemyState;
  fireTimer: number;
  orbit: number;
  alive: boolean;
  ground: boolean;
  escort: boolean;
  hitFlash: number;
  smokeTimer: number;
  isBoss: boolean;
  phase: number;
  bossAttack: number;
  bossBeam: number;
  beamMesh: THREE.Mesh | null;
  nodes: THREE.Object3D[];
  bossName: string;
  radius: number;
}

interface Shot {
  obj: THREE.Object3D;
  active: boolean;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  friendly: boolean;
  homing: boolean;
  target: EnemyUnit | null;
  kind: "bullet" | "missile" | "bomb" | "flare";
  trail: number;
  gravity: number;
  radius: number;
  aoe: number;
}

interface Pickup {
  obj: THREE.Group;
  kind: string;
  life: number;
  active: boolean;
}

const ENEMY_SET: Record<ZoneDef["theme"], string[]> = {
  ocean: ["drone", "lightjet", "warship"],
  desert: ["sam", "tank", "helicopter", "turret"],
  snow: ["lightjet", "ace", "turret", "sam"],
  city: ["drone", "heavybomber", "ace"],
  volcano: ["ace", "sam", "heavybomber", "turret"],
};
const GROUND_SET: Record<ZoneDef["theme"], string[]> = {
  ocean: ["warship"],
  desert: ["tank", "sam", "turret"],
  snow: ["turret", "sam"],
  city: ["turret", "sam"],
  volcano: ["sam", "turret"],
};

const TIER = {
  rookie: { accuracy: 0.32, fire: 1.0, hp: 1.0, speed: 1.0 },
  veteran: { accuracy: 0.52, fire: 1.18, hp: 1.2, speed: 1.08 },
  ace: { accuracy: 0.72, fire: 1.38, hp: 1.45, speed: 1.16 },
};

const MISSION_LABEL: Record<string, string> = {
  dogfight: "Aircraft destroyed",
  assault: "Ground targets destroyed",
  escort: "Escort time survived",
  survival: "Survival time",
  bombing: "Priority targets destroyed",
  boss: "Boss integrity",
};

export class SkyStrikeEngine {
  private canvas: HTMLCanvasElement;
  private opts: GameOptions;
  private settings: Settings;
  private zone: ZoneDef;
  private mission: MissionDef;
  private aircraft: AircraftStats;
  private paint: Paint;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: WorldHandle;
  private audio: AudioManager;

  private player!: THREE.Group;
  private thruster: THREE.Mesh | null = null;
  private engineGlow: THREE.Sprite | null = null;
  private pos = new THREE.Vector3(0, 150, 320);
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private speed = 70;
  private health = 100;
  private armor = 50;
  private boost = 100;
  private heat = 0;
  private overheated = false;
  private missiles = 6;
  private bombs = 2;
  private flares = 3;
  private specialCd = 0;
  private invuln = 0;
  private cloak = 0;
  private overdrive = 0;
  private hover = 0;
  private dash = 0;
  private barrage = 0;
  private beam = 0;
  private damageBoost = 0;
  private flareCooldown = 0;
  private shake = 0;
  private damageFlash = 0;
  private lock = 0;
  private locked = false;
  private lockTarget: EnemyUnit | null = null;
  private reticle = { x: 50, y: 50, visible: false };
  private targetName = "";
  private targetDist = 0;

  private input = { x: 0, y: 0, boost: false, gun: false };
  private keys = new Set<string>();
  private tiltX = 0;
  private tiltY = 0;
  private tiltBase: { beta: number; gamma: number } | null = null;
  private phaseWarningTimer = 0;
  private audioUnlocked = false;
  private paused = false;
  private ended = false;
  private dying = false;
  private deathTimer = 0;
  private complete = false;
  private bossCharge = 0;
  private bossChargeKind: "lance" | "barrage" = "barrage";
  private elapsed = 0;
  private hudTimer = 0;
  private lastTime = 0;
  private raf = 0;
  private disposed = false;
  private endTimeout: number | null = null;

  private enemies: EnemyUnit[] = [];
  private enemySeq = 1;
  private bullets: Shot[] = [];
  private missilesPool: Shot[] = [];
  private bombsPool: Shot[] = [];
  private flareShots: Shot[] = [];
  private pickups: Pickup[] = [];
  private rings: { mesh: THREE.Mesh; life: number; max: number; scale: number }[] = [];
  private sparks = new ParticleField(340, true);
  private smoke = new ParticleField(240, false);
  private boss: EnemyUnit | null = null;
  private bossBeam: THREE.Mesh | null = null;
  private lanceBeam: THREE.Mesh | null = null;
  private lanceOrigin = new THREE.Vector3();
  private lanceDir = new THREE.Vector3(0, 0, -1);
  private bulletMatFriendly = new THREE.MeshBasicMaterial({ color: 0xffc46b, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95 });
  private bulletMatEnemy = new THREE.MeshBasicMaterial({ color: 0xff5b5b, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95 });

  private escort: THREE.Group | null = null;
  private escortHp = 0;
  private escortMax = 380;
  private escortPos = new THREE.Vector3();
  private wingmen: { mesh: THREE.Group; side: number; fireTimer: number }[] = [];

  private kills = 0;
  private score = 0;
  private coinsEarned = 0;
  private objective = { label: "Objective", current: 0, target: 1 };
  private warning = "";
  private radio = "";
  private missileWarningTimer = 0;
  private spawnTimer = 4;
  private wave = 0;
  private spawnedTotal = 0;
  private destroyed = 0;
  private stars = 0;
  private lowHealthNotified = false;
  private bossMinionsSpawned = 0;

  private camTarget = new THREE.Vector3();
  private forward = new THREE.Vector3(0, 0, -1);
  private right = new THREE.Vector3(1, 0, 0);
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, opts: GameOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.settings = opts.settings;
    this.zone = opts.zone;
    this.mission = opts.mission;
    this.aircraft = opts.aircraft;
    this.paint = opts.paint;
    this.health = this.aircraft.maxHealth;
    this.armor = this.aircraft.maxArmor;
    this.missiles = this.aircraft.missiles;
    this.bombs = this.aircraft.bombs;
    this.flares = this.aircraft.flares;
    if (opts.mission.type === "bombing") this.bombs = Math.max(this.bombs, opts.mission.count + 2);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.zone.palette.horizon);
    this.scene.fog = new THREE.Fog(this.zone.palette.fog, 420, 2100);
    this.camera = new THREE.PerspectiveCamera(64, 1, 0.5, 3200);

    this.world = buildWorld(this.zone, this.settings.reduceEffects);
    this.scene.add(this.world.group);
    this.audio = new AudioManager(this.settings);
    this.audio.init();
    this.audio.startMusic(this.zone);

    this.sparks.points.frustumCulled = false;
    this.scene.add(this.sparks.points, this.smoke.points);
    this.setupPlayer();
    this.setupWingmen();
    this.setupPools();
    this.setupBossBeam();
    this.setupMission();
    this.setupEvents();
    this.resize();
    this.pushHud();
    this.radioMsg(this.mission.isTutorial ? "Flight lead: stick to the corridor. Guns hot, good hunting." : "SkyStrike: target data uploaded. Weapons free.");
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- */
  /* SETUP                                                            */
  /* ---------------------------------------------------------------- */

  private setupPlayer() {
    const def = AIRCRAFT_BY_ID[this.opts.aircraftId] ?? AIRCRAFT_BY_ID["falcon-x1"];
    this.player = buildAircraft(def.silhouette, this.paint);
    this.player.position.copy(this.pos);
    this.player.scale.setScalar(1.15);
    this.scene.add(this.player);

    // afterburner cones + engine glow
    const thrusterMat = new THREE.MeshBasicMaterial({ color: this.paint.glow, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    this.thruster = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.6, 10, 1, true), thrusterMat);
    this.thruster.rotation.x = Math.PI / 2;
    this.thruster.position.set(0, 0.05, 5.2);
    this.player.add(this.thruster);
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.4, "rgba(255,180,80,0.45)");
    grad.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    this.engineGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: this.paint.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.engineGlow.position.set(0, 0.05, 3.9);
    this.engineGlow.scale.setScalar(2.4);
    this.player.add(this.engineGlow);

    this.updateCamera(1, true);
  }

  private makeBulletMesh(friendly: boolean): THREE.Mesh {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 2.6);
    const mesh = new THREE.Mesh(geo, friendly ? this.bulletMatFriendly : this.bulletMatEnemy);
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  private makeMissileMesh(friendly: boolean): THREE.Mesh {
    const geo = new THREE.ConeGeometry(0.28, 1.9, 8);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: friendly ? 0xffd08a : 0xff5b5b });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  private makeBombMesh(): THREE.Mesh {
    const geo = new THREE.SphereGeometry(0.6, 10, 8);
    geo.scale(1, 1, 1.7);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x39434f, metalness: 0.7, roughness: 0.4 }));
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  private makeFlareMesh(): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd166, blending: THREE.AdditiveBlending, transparent: true }),
    );
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  private blankShot(obj: THREE.Object3D): Shot {
    return { obj, active: false, vel: new THREE.Vector3(), life: 0, damage: 0, friendly: true, homing: false, target: null, kind: "bullet", trail: 0, gravity: 0, radius: 0, aoe: 0 };
  }

  /** Two friendly fighters fly combat spread and provide gun support. */
  private setupWingmen() {
    const paints = [
      { primary: 0x2c3a48, accent: 0x45d6ff, glow: 0xffb340 },
      { primary: 0x3a2f2a, accent: 0xffb340, glow: 0x45d6ff },
    ];
    for (let i = 0; i < 2; i++) {
      const mesh = buildAircraft(i === 0 ? "light" : "interceptor", paints[i]);
      mesh.scale.setScalar(0.9);
      mesh.position.copy(this.pos).add(new THREE.Vector3((i === 0 ? -1 : 1) * 22, -3, 16));
      this.scene.add(mesh);
      this.wingmen.push({ mesh, side: i === 0 ? -1 : 1, fireTimer: rand(1.2, 3) });
    }
  }

  private updateWingmen(dt: number) {
    for (let i = 0; i < this.wingmen.length; i++) {
      const w = this.wingmen[i];
      const slot = this.pos.clone()
        .addScaledVector(this.right, w.side * (20 + i * 5))
        .addScaledVector(this.forward, 13 + i * 9)
        .add(new THREE.Vector3(0, -3.5 + Math.sin(this.elapsed * 1.3 + i) * 2.2, 0));
      if (w.mesh.position.distanceTo(slot) > 320) w.mesh.position.copy(slot);
      else w.mesh.position.lerp(slot, damp(2.4, dt));
      const g = this.world.heightAt(w.mesh.position.x, w.mesh.position.z);
      w.mesh.position.y = Math.max(w.mesh.position.y, Math.max(0, g) + 10);
      w.mesh.rotation.set(-this.pitch * 0.6, this.yaw, -w.side * 0.22, "YXZ");
      const engines = w.mesh.userData.engines as THREE.Mesh[] | undefined;
      if (engines) engines.forEach((e) => { e.scale.setScalar(0.85 + Math.sin(this.elapsed * 28 + i) * 0.12); });

      w.fireTimer -= dt;
      if (w.fireTimer <= 0) {
        let target: EnemyUnit | null = null;
        let best = 700 * 700;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = e.pos.distanceToSquared(w.mesh.position);
          if (d < best) { best = d; target = e; }
        }
        if (target) {
          for (let k = 0; k < 2; k++) {
            const shot = this.bullets.find((b) => !b.active);
            if (!shot) break;
            const dir = target.pos.clone().sub(w.mesh.position).normalize();
            dir.x += rand(-0.035, 0.035); dir.y += rand(-0.035, 0.035); dir.z += rand(-0.035, 0.035); dir.normalize();
            shot.active = true; shot.kind = "bullet"; shot.friendly = true; shot.homing = false; shot.target = null;
            shot.obj.visible = true; shot.obj.position.copy(w.mesh.position).addScaledVector(dir, 3);
            (shot.obj as THREE.Mesh).material = this.bulletMatFriendly;
            shot.vel.copy(dir).multiplyScalar(360); shot.life = 1.7; shot.damage = 8; shot.gravity = 0; shot.radius = 0.6; shot.aoe = 0; shot.trail = 0;
            shot.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
          }
          this.sparks.spawn({ pos: w.mesh.position, color: 0xffd08a, size: 1.2, life: 0.12, count: 2 });
          w.fireTimer = 2.2 + Math.random() * 1.2;
        } else {
          w.fireTimer = 1.4;
        }
      }
    }
  }

  private setupPools() {
    for (let i = 0; i < 170; i++) this.bullets.push(this.blankShot(this.makeBulletMesh(true)));
    for (let i = 0; i < 26; i++) this.missilesPool.push(this.blankShot(this.makeMissileMesh(true)));
    for (let i = 0; i < 16; i++) this.bombsPool.push(this.blankShot(this.makeBombMesh()));
    for (let i = 0; i < 12; i++) this.flareShots.push(this.blankShot(this.makeFlareMesh()));
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.86, 1, 40),
        new THREE.MeshBasicMaterial({ color: 0xffb340, transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      mesh.visible = false;
      mesh.rotation.x = -Math.PI / 2;
      this.scene.add(mesh);
      this.rings.push({ mesh, life: 0, max: 1, scale: 1 });
    }
  }

  private setupBossBeam() {
    const geo = new THREE.CylinderGeometry(1.4, 1.4, 1, 8, 1, true);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    this.bossBeam = new THREE.Mesh(geo, mat);
    this.bossBeam.visible = false;
    this.scene.add(this.bossBeam);

    const lanceGeo = new THREE.CylinderGeometry(0.55, 0.55, 1, 8);
    lanceGeo.translate(0, 0.5, 0);
    this.lanceBeam = new THREE.Mesh(
      lanceGeo,
      new THREE.MeshBasicMaterial({ color: 0x45d6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.lanceBeam.visible = false;
    this.scene.add(this.lanceBeam);
  }

  private setupMission() {
    this.objective = { label: MISSION_LABEL[this.mission.type] ?? "Objective", current: 0, target: this.mission.count };
    if (this.mission.type === "boss" && this.mission.bossId) {
      this.objective = { label: MISSION_LABEL.boss, current: 0, target: 1 };
      this.spawnBoss(this.mission.bossId);
    } else {
      const ground = this.mission.type === "assault" || this.mission.type === "bombing";
      const total = this.mission.count;
      const initial = ground ? total : Math.min(3, total);
      for (let i = 0; i < initial; i++) this.spawnEnemy(this.pickType(ground), { ground });
      this.spawnedTotal = initial;
      this.spawnTimer = 6;
    }
    if (this.mission.type === "escort") this.setupEscort();
  }

  private setupEscort() {
    this.escort = buildAircraft("heavy", { primary: 0x2f6f8f, accent: 0xffd166, glow: 0x45d6ff });
    this.escort.scale.setScalar(1.8);
    this.escortPos.copy(this.pos).add(new THREE.Vector3(60, 20, 60));
    this.escort.position.copy(this.escortPos);
    this.escortHp = this.escortMax;
    this.scene.add(this.escort);
    this.radioMsg("SkyStrike: cargo bird is on route. It cannot defend itself.");
  }

  private spawnBoss(id: string) {
    const def = BOSSES[id];
    if (!def) return;
    const mesh = buildBoss(def.kind, def.name);
    const isSea = def.kind === "cruiser" || def.kind === "dreadnought";
    const isFixed = def.kind === "fortress";
    const spawn = this.pos.clone().add(new THREE.Vector3(0, 60, -520));
    if (isSea) {
      // capital ships belong on the water, not in the air
      spawn.set(this.pos.x + 90, 0.2, this.pos.z - 470);
    } else if (isFixed) {
      const gx = this.pos.x + 120;
      const gz = this.pos.z - 430;
      spawn.set(gx, Math.max(0, this.world.heightAt(gx, gz)) + 22, gz);
    }
    mesh.position.copy(spawn);
    this.scene.add(mesh);
    const unit: EnemyUnit = {
      id: this.enemySeq++,
      mesh,
      type: { ...ENEMY_TYPES.ace, id: "boss", name: def.name, hp: def.hp, radius: 42, scale: 1, speed: 26, damage: 16, fireRate: 2.2, score: 3000, coins: 300, missiles: true, kind: "air" },
      hp: def.hp * (this.mission.tier === "ace" ? 1.15 : 1),
      maxHp: def.hp * (this.mission.tier === "ace" ? 1.15 : 1),
      pos: spawn,
      yaw: Math.PI,
      pitch: 0,
      state: "chase",
      fireTimer: 3,
      orbit: 1,
      alive: true,
      ground: false,
      escort: false,
      hitFlash: 0,
      smokeTimer: 0,
      isBoss: true,
      phase: 1,
      bossAttack: 2.6,
      bossBeam: 0,
      beamMesh: null,
      nodes: (mesh.userData.nodes as THREE.Object3D[]) ?? [],
      bossName: def.name,
      radius: 42,
    };
    this.enemies.push(unit);
    this.boss = unit;
    this.radioMsg(`SkyStrike: capital contact — ${def.name}. Weak points are glowing.`);
  }

  private pickType(ground: boolean): string {
    const list = ground ? GROUND_SET[this.zone.theme] : ENEMY_SET[this.zone.theme];
    if (this.mission.type === "assault" && this.zone.theme === "ocean") return "warship";
    return list[Math.floor(Math.random() * list.length)];
  }

  private spawnEnemy(typeId: string, opts: { ground?: boolean } = {}) {
    const type = ENEMY_TYPES[typeId] ?? ENEMY_TYPES.drone;
    const tier = TIER[this.mission.tier];
    const mesh = buildEnemy(type);
    const ground = opts.ground ?? (type.kind === "ground" || type.kind === "sea");
    const angle = rand(0, Math.PI * 2);
    const dist = rand(300, 620);
    let x = this.pos.x + Math.sin(angle) * dist;
    let z = this.pos.z - Math.cos(angle) * dist;
    let h = this.world.heightAt(x, z);
    if (ground && this.zone.theme === "ocean") {
      if (type.kind === "sea") {
        // warships must float: reject land tiles and sit at the draft line
        for (let tries = 0; tries < 24 && h > -3; tries++) {
          x = this.pos.x + Math.sin(rand(0, Math.PI * 2)) * rand(280, 680);
          z = this.pos.z - Math.cos(rand(0, Math.PI * 2)) * rand(280, 680);
          h = this.world.heightAt(x, z);
        }
        // guaranteed deep water: never spawn a hull on an island
        if (h > -3) { x = 0; z = -780; }
        mesh.position.set(x, 0.4, z);
      } else {
        // coastal batteries are placed on real island terrain
        const isl = OCEAN_ISLANDS[Math.floor(Math.random() * OCEAN_ISLANDS.length)];
        x = isl[0] + rand(-isl[2] * 0.35, isl[2] * 0.35);
        z = isl[1] + rand(-isl[2] * 0.35, isl[2] * 0.35);
        h = this.world.heightAt(x, z);
        mesh.position.set(x, Math.max(0, h) + 2, z);
      }
    } else if (ground) {
      // avoid placing vehicles inside city towers
      for (let tries = 0; tries < 10; tries++) {
        const inside = this.world.colliders.some((c) => x > c.min.x - 8 && x < c.max.x + 8 && z > c.min.z - 8 && z < c.max.z + 8);
        if (!inside) break;
        x = this.pos.x + rand(-260, 260);
        z = this.pos.z + rand(-260, 260);
        h = this.world.heightAt(x, z);
      }
      mesh.position.set(x, h + 2, z);
    } else {
      mesh.position.set(x, Math.max(h + 90, rand(90, 240)), z);
    }
    this.scene.add(mesh);
    const unit: EnemyUnit = {
      id: this.enemySeq++,
      mesh,
      type,
      hp: type.hp * tier.hp,
      maxHp: type.hp * tier.hp,
      pos: mesh.position.clone(),
      yaw: 0,
      pitch: 0,
      state: "chase",
      fireTimer: rand(1.2, 3),
      orbit: Math.random() > 0.5 ? 1 : -1,
      alive: true,
      ground,
      escort: this.mission.type === "escort" && !ground && Math.random() < 0.45,
      hitFlash: 0,
      smokeTimer: 0,
      isBoss: false,
      phase: 1,
      bossAttack: 0,
      bossBeam: 0,
      beamMesh: null,
      nodes: [],
      bossName: "",
      radius: type.radius * 1.2,
    };
    this.enemies.push(unit);
  }

  /* ---------------------------------------------------------------- */
  /* EVENTS                                                           */
  /* ---------------------------------------------------------------- */

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (e.code === "Escape") {
      this.togglePause();
      e.preventDefault();
    }
    if (e.code === "KeyF") this.fireMissile();
    if (e.code === "KeyE") this.useSpecial();
    if (e.code === "KeyQ") this.useFlare();
    if (e.code === "KeyB") this.dropBomb();
    if (e.code === "Space") {
      this.input.gun = true;
      e.preventDefault();
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === "Space") this.input.gun = false;
  };
  private onBlur = () => {
    this.keys.clear();
    this.input.gun = false;
    this.input.x = 0;
    this.input.y = 0;
  };
  private onResize = () => this.resize();
  private onTilt = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return;
    if (!this.tiltBase) this.tiltBase = { beta: e.beta, gamma: e.gamma };
    this.tiltX = clamp((e.gamma - this.tiltBase.gamma) / 22, -1, 1);
    this.tiltY = clamp((e.beta - this.tiltBase.beta) / 22, -1, 1);
  };
  private onFirstTouch = () => {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.init();
  };

  private setupEvents() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("deviceorientation", this.onTilt);
    window.addEventListener("pointerdown", this.onFirstTouch, { passive: true });
  }

  /* ---------------------------------------------------------------- */
  /* PUBLIC API (called by touch HUD / React)                         */
  /* ---------------------------------------------------------------- */

  setStick(x: number, y: number) {
    this.input.x = clamp(x, -1, 1);
    this.input.y = clamp(y, -1, 1);
  }
  setBoost(on: boolean) {
    this.input.boost = on;
  }
  setAimAssist(value: number) {
    this.settings = { ...this.settings, aimAssist: clamp(value, 0, 100) };
  }
  setGun(on: boolean) {
    this.input.gun = on;
  }
  togglePause() {
    if (this.ended || this.dying) return;
    this.paused = !this.paused;
    this.input.gun = false;
    this.audio.engine(0, false);
    this.pushHud();
  }
  resume() {
    if (this.paused) this.togglePause();
  }
  useFlare() {
    if (this.paused || this.ended || this.flares <= 0 || this.flareCooldown > 0) return;
    this.flares--;
    this.flareCooldown = 1.4;
    const back = this.forward.clone().multiplyScalar(-6);
    for (let i = 0; i < 3; i++) {
      const shot = this.flareShots.find((f) => !f.active);
      if (!shot) break;
      shot.active = true;
      shot.kind = "flare";
      shot.obj.visible = true;
      shot.obj.position.copy(this.pos).add(back).add(new THREE.Vector3(rand(-3, 3), rand(-2, 2), rand(-3, 3)));
      shot.vel.set(rand(-10, 10), rand(2, 12), rand(-10, 10));
      shot.life = 4.5;
    }
    this.audio.flare();
    this.sparks.spawn({ pos: this.pos, color: 0xffd166, count: 8, size: 3, life: 0.5, spread: 8 });
    this.radioMsg("SkyStrike: flares away.");
    this.pushHud();
  }
  dropBomb() {
    if (this.paused || this.ended || this.bombs <= 0) return;
    const shot = this.bombsPool.find((b) => !b.active);
    if (!shot) return;
    this.bombs--;
    shot.active = true;
    shot.kind = "bomb";
    shot.friendly = true;
    shot.obj.visible = true;
    shot.obj.position.copy(this.pos).add(this.forward.clone().multiplyScalar(2));
    shot.vel.copy(this.forward).multiplyScalar(this.speed * 0.8).add(new THREE.Vector3(0, -6, 0));
    shot.life = 6;
    shot.gravity = 42;
    shot.damage = 150;
    shot.radius = 8;
    shot.aoe = 46;
    shot.trail = 0;
    this.pushHud();
  }
  fireMissile() {
    if (this.paused || this.ended || this.missiles <= 0) return;
    const target = this.locked ? this.lockTarget : this.nearestTarget(900, 0.5);
    const shot = this.missilesPool.find((m) => !m.active);
    if (!shot) return;
    this.missiles--;
    shot.active = true;
    shot.kind = "missile";
    shot.friendly = true;
    shot.homing = !!target;
    shot.target = target;
    shot.obj.visible = true;
    shot.obj.position.copy(this.pos).add(this.right.clone().multiplyScalar(rand(-1.6, 1.6))).add(this.forward.clone().multiplyScalar(2));
    shot.vel.copy(this.forward).multiplyScalar(120);
    shot.life = 6.5;
    shot.damage = 68 + this.aircraft.firepower * 5;
    shot.radius = 1;
    shot.aoe = 26;
    shot.trail = 0;
    this.audio.missile();
    this.lock = 0;
    this.pushHud();
  }
  useSpecial() {
    if (this.paused || this.ended || this.specialCd > 0) return;
    const def = AIRCRAFT_BY_ID[this.opts.aircraftId];
    if (!def) return;
    this.specialCd = this.aircraft.specialCooldown;
    this.audio.special();
    this.shake = Math.max(this.shake, 0.35);
    switch (def.specialId) {
      case "dash":
        this.dash = 1.5;
        this.invuln = 1.5;
        this.radioMsg("SkyStrike: vectored burst — go!");
        break;
      case "overdrive":
        this.overdrive = 7;
        this.boost = 100;
        this.radioMsg("Viper: overdrive engaged, guns uncooled.");
        break;
      case "cloak":
        this.cloak = 3;
        this.player.traverse((o) => {
          const m = (o as THREE.Mesh).material;
          if (m && (m as THREE.MeshStandardMaterial).transparent !== undefined) {
            (m as THREE.MeshStandardMaterial).transparent = true;
            (m as THREE.MeshStandardMaterial).opacity = 0.32;
          }
        });
        this.radioMsg("Raptor: ghost cloak, they cannot see us.");
        break;
      case "carpet":
        for (let i = 0; i < 8; i++) setTimeout(() => this.dropBomb(), i * 110);
        this.radioMsg("Thunder: carpet pattern away.");
        break;
      case "salvo": {
        const target = this.locked ? this.lockTarget : this.nearestTarget(1000, 0.2);
        if (target) {
          for (let i = 0; i < 2; i++) {
            const shot = this.missilesPool.find((m) => !m.active);
            if (!shot) break;
            shot.active = true;
            shot.kind = "missile";
            shot.friendly = true;
            shot.homing = true;
            shot.target = target;
            shot.obj.visible = true;
            shot.obj.position.copy(this.pos).add(new THREE.Vector3(rand(-3, 3), rand(-1, 1), rand(-3, 3)));
            shot.vel.copy(this.forward).multiplyScalar(90);
            shot.life = 6;
            shot.damage = 80 + this.aircraft.firepower * 4;
            shot.radius = 1;
            shot.aoe = 26;
          }
        }
        this.radioMsg("Phantom: dual salvo, splash two bandits.");
        break;
      }
      case "shockwave": {
        this.spawnRing(this.pos, 0xffb340, 12, 160);
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          const d = e.pos.distanceTo(this.pos);
          if (d < 170) this.hitEnemy(e, 130 - d * 0.3, this.pos);
        });
        this.missilesPool.forEach((m) => {
          if (m.active && !m.friendly) this.detonateShot(m, false);
        });
        this.radioMsg("Storm: shockwave pulse!");
        break;
      }
      case "cluster":
        for (let i = 0; i < 14; i++) {
          const shot = this.bombsPool.find((b) => !b.active);
          if (!shot) break;
          shot.active = true;
          shot.kind = "bomb";
          shot.friendly = true;
          shot.obj.visible = true;
          shot.obj.position.copy(this.pos).add(new THREE.Vector3(rand(-10, 10), rand(-2, 2), rand(-10, 10)));
          shot.vel.copy(this.forward).multiplyScalar(this.speed * 0.6).add(new THREE.Vector3(rand(-24, 24), -4, rand(-24, 24)));
          shot.life = 5;
          shot.gravity = 36;
          shot.damage = 55;
          shot.radius = 5;
          shot.aoe = 30;
        }
        this.radioMsg("Nighthawk: cluster rain, danger close.");
        break;
      case "hover":
        this.hover = 6;
        this.radioMsg("Cyclone: hover mode, strafing.");
        break;
      case "barrage":
        this.barrage = 2.6;
        this.radioMsg("Titan: turret barrage, hold on.");
        break;
      case "lance":
        this.beam = 2.6;
        this.radioMsg("Aurora: plasma lance, cutting.");
        break;
    }
    this.pushHud();
  }

  /* ---------------------------------------------------------------- */
  /* LOOP                                                             */
  /* ---------------------------------------------------------------- */

  private loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.paused && !this.ended) this.update(dt);
    else if (!this.ended) this.updateCamera(dt, false);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number) {
    this.elapsed += dt;
    this.world.update(dt, this.elapsed);
    this.updateInput(dt);
    this.updatePlayer(dt);
    this.updateWingmen(dt);
    this.updateLock(dt);
    this.updateWeapons(dt);
    this.updateEnemies(dt);
    this.updateShots(dt);
    this.updatePickups(dt);
    this.updateEscort(dt);
    this.updateFlares(dt);
    this.updateMission(dt);
    this.sparks.update(dt);
    this.smoke.update(dt);
    this.updateRings(dt);
    this.updateCamera(dt, false);
    this.updateEffects(dt);
    this.audio.engine(clamp((this.speed - 40) / 100, 0, 1), this.input.boost || this.dash > 0);
    this.hudTimer += dt;
    if (this.hudTimer > 0.08) {
      this.hudTimer = 0;
      this.pushHud();
    }
  }

  private updateInput(dt: number) {
    let x = this.input.x;
    let y = this.input.y;
    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) x -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) x += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) y -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) y += 1;
    if (this.settings.control === "tilt" && (Math.abs(this.tiltX) > 0.04 || Math.abs(this.tiltY) > 0.04)) {
      x = this.tiltX;
      y = this.tiltY;
    }
    let pads: (Gamepad | null)[] = [];
    try {
      pads = Array.from(navigator.getGamepads?.() ?? []);
    } catch {
      pads = [];
    }
    const pad = pads.find((p) => p && p.connected);
    if (pad) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.abs(ax) > 0.15) x = ax;
      if (Math.abs(ay) > 0.15) y = ay;
      if (pad.buttons[7]?.pressed || pad.buttons[0]?.pressed) this.input.gun = true;
      if (pad.buttons[6]?.pressed) this.input.boost = true;
      if (pad.buttons[2]?.pressed) this.fireMissile();
      if (pad.buttons[3]?.pressed) this.useSpecial();
      if (pad.buttons[1]?.pressed) this.useFlare();
    }
    this.stickX = lerp(this.stickX, clamp(x, -1, 1), damp(9, dt));
    this.stickY = lerp(this.stickY, clamp(y, -1, 1), damp(9, dt));
    this.input.gun = this.input.gun || this.keys.has("Space");
  }
  private stickX = 0;
  private stickY = 0;

  private updatePlayer(dt: number) {
    const turn = this.aircraft.turnRate * (this.hover > 0 ? 1.6 : 1) * (this.speed < 30 ? 0.75 : 1);
    this.yaw -= this.stickX * turn * dt;
    const pitchRate = 0.95 * (this.hover > 0 ? 1.2 : 1);
    const invert = this.settings.invertPitch ? -1 : 1;
    this.pitch -= this.stickY * pitchRate * dt * invert;
    this.pitch = clamp(this.pitch, -1.15, 1.15);
    if (Math.abs(this.stickY) < 0.05) this.pitch *= 1 - damp(0.9, dt);

    this.forward.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)).normalize();
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    const boosting = this.input.boost && this.boost > 1 && this.hover <= 0;
    const targetSpeed = this.hover > 0 ? 16 : boosting ? this.aircraft.maxSpeed * 1.8 : this.dash > 0 ? this.aircraft.maxSpeed * 2.2 : this.overdrive > 0 ? this.aircraft.maxSpeed * 1.28 : this.aircraft.maxSpeed;
    this.speed = lerp(this.speed, targetSpeed, damp(this.aircraft.acceleration / 60, dt));
    if (boosting) this.boost = Math.max(0, this.boost - 30 * dt);
    else this.boost = Math.min(100, this.boost + 17 * dt);

    this.pos.addScaledVector(this.forward, this.speed * dt);
    const ground = this.world.heightAt(this.pos.x, this.pos.z);
    const minAlt = Math.max(0, ground) + 9;
    if (this.pos.y < minAlt) {
      this.pos.y = minAlt;
      if (this.speed > 40 && this.invuln <= 0) {
        this.damagePlayer(14, "terrain");
        this.invuln = 0.85;
      }
      this.speed *= 0.94;
    }
    this.pos.y = Math.min(this.pos.y, 720);
    for (const c of this.world.colliders) {
      if (
        this.pos.x > c.min.x - 4 && this.pos.x < c.max.x + 4 &&
        this.pos.z > c.min.z - 4 && this.pos.z < c.max.z + 4 &&
        this.pos.y < c.max.y + 4 && this.pos.y > c.min.y
      ) {
        this.damagePlayer(22, "structure");
        this.pos.y = c.max.y + 7;
        this.shake = Math.max(this.shake, 0.7);
        this.radioMsg("SkyStrike: structure impact — pull up!");
        break;
      }
    }
    const distFromBase = Math.hypot(this.pos.x, this.pos.z);
    if (distFromBase > 1050) {
      this.warning = "RETURN TO COMBAT AREA";
      const pull = this.tmp.set(-this.pos.x, 0, -this.pos.z).normalize().multiplyScalar(40 * dt);
      this.pos.add(pull);
      this.yaw = lerp(this.yaw, Math.atan2(-pull.x, -pull.z), 0.02);
    }

    this.roll = lerp(this.roll, -this.stickX * 0.85, damp(6, dt));
    this.player.position.copy(this.pos);
    this.player.rotation.set(-this.pitch, this.yaw, this.roll, "YXZ");
    this.player.visible = this.cloak <= 0 ? true : Math.sin(this.elapsed * 20) > -0.4;

    // timers
    this.invuln = Math.max(0, this.invuln - dt);
    this.dash = Math.max(0, this.dash - dt);
    this.overdrive = Math.max(0, this.overdrive - dt);
    this.hover = Math.max(0, this.hover - dt);
    this.barrage = Math.max(0, this.barrage - dt);
    this.beam = Math.max(0, this.beam - dt);
    this.cloak = Math.max(0, this.cloak - dt);
    this.damageBoost = Math.max(0, this.damageBoost - dt);
    this.specialCd = Math.max(0, this.specialCd - dt);
    this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);
    if (this.cloak <= 0) {
      this.player.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && m.transparent) {
          m.opacity = 1;
          m.transparent = false;
          m.needsUpdate = true;
        }
      });
    }

    // heat
    this.heat = Math.max(0, this.heat - (this.overdrive > 0 ? 48 : 31) * dt);
    if (this.overheated && this.heat < 32) this.overheated = false;

    // thrusters
    if (this.thruster) {
      const glow = boosting || this.dash > 0 || this.overdrive > 0 ? 1.8 : 0.55;
      this.thruster.scale.set(0.7 + glow * 0.35, 0.6 + glow * 0.8, 0.7 + glow * 0.35);
      (this.thruster.material as THREE.MeshBasicMaterial).opacity = 0.35 + glow * 0.25;
    }
    if (this.engineGlow) {
      this.engineGlow.scale.setScalar(1.8 + (boosting ? 2.4 : 0) + Math.sin(this.elapsed * 18) * 0.12);
    }

    // engine trail particles
    if ((boosting || this.dash > 0 || this.overdrive > 0) && Math.random() < 0.8) {
      const back = this.pos.clone().addScaledVector(this.forward, -4.5);
      this.sparks.spawn({ pos: back, vel: this.forward.clone().multiplyScalar(-rand(18, 40)), color: this.paint.glow, size: rand(1.4, 3.2), life: rand(0.25, 0.5), grow: -1 });
    }
    if (this.health / this.aircraft.maxHealth < 0.45 && Math.random() < 0.5) {
      this.smoke.spawn({ pos: this.pos.clone().add(new THREE.Vector3(rand(-1.2, 1.2), rand(-0.6, 0.6), 0)), vel: new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), color: 0x2a2a2a, size: rand(2, 5), grow: 4, life: rand(0.7, 1.4), drag: 0.98 });
    }
    if (this.health / this.aircraft.maxHealth < 0.22 && Math.random() < 0.2) {
      this.smoke.spawn({ pos: this.pos, vel: new THREE.Vector3(rand(-6, 6), rand(2, 6), rand(-6, 6)), color: 0xff5a1a, size: 1.8, life: 0.4, grow: 1 });
    }

    if (this.health <= 0 && !this.dying) this.startDeath();
  }

  private updateCamera(dt: number, instant: boolean) {
    const back = this.forward.clone().multiplyScalar(-23);
    const up = new THREE.Vector3(0, 5.4, 0);
    const rightOffset = this.right.clone().multiplyScalar(-this.stickX * 1.4);
    const desired = this.pos.clone().add(back).add(up).add(rightOffset);
    desired.y = Math.max(desired.y, this.world.heightAt(desired.x, desired.z) + 5);
    if (instant) this.camera.position.copy(desired);
    else this.camera.position.lerp(desired, damp(6.5, dt));
    const lookAt = this.pos.clone().addScaledVector(this.forward, 30).add(new THREE.Vector3(0, 1.4, 0));
    if (instant) this.camTarget.copy(lookAt);
    else this.camTarget.lerp(lookAt, damp(8, dt));
    if (this.shake > 0) {
      const s = this.shake * 1.6;
      this.camera.position.x += rand(-s, s);
      this.camera.position.y += rand(-s, s);
      this.camera.position.z += rand(-s, s);
    }
    this.camera.lookAt(this.camTarget);
    const targetFov = 62 + clamp((this.speed - 50) / 100, 0, 1) * 12 + (this.input.boost ? 4 : 0);
    this.camera.fov = lerp(this.camera.fov, targetFov, damp(3, dt));
    this.camera.updateProjectionMatrix();
  }

  private updateLock(dt: number) {
    const target = this.nearestTarget(800, 0.9);
    if (target) {
      if (target !== this.lockTarget) {
        this.lockTarget = target;
        this.lock = 0;
      }
      const was = this.locked;
      this.lock = clamp(this.lock + dt / 0.72, 0, 1);
      this.locked = this.lock >= 1;
      if (!was && this.locked) {
        this.audio.lockTick(true);
        this.radioMsg("SkyStrike: lock — fox two.");
      }
      this.targetName = target.isBoss ? target.bossName : target.type.name;
      this.targetDist = target.pos.distanceTo(this.pos);
      const v = target.pos.clone().project(this.camera);
      this.reticle.visible = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      this.reticle.x = clamp((v.x * 0.5 + 0.5) * 100, 4, 96);
      this.reticle.y = clamp((-v.y * 0.5 + 0.5) * 100, 6, 94);
    } else {
      this.lock = Math.max(0, this.lock - dt * 2.2);
      this.locked = false;
      this.lockTarget = null;
      this.reticle.visible = false;
      this.targetName = "";
      this.targetDist = 0;
    }
  }

  private nearestTarget(range: number, minDot: number): EnemyUnit | null {
    let best: EnemyUnit | null = null;
    let bestDot = minDot;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const to = this.tmp.copy(e.pos).sub(this.pos);
      const dist = to.length();
      if (dist > range || dist < 2) continue;
      const dot = to.normalize().dot(this.forward);
      if (dot > bestDot) {
        bestDot = dot;
        best = e;
      }
    }
    return best;
  }

  /* ---------------------------------------------------------------- */
  /* WEAPONS                                                          */
  /* ---------------------------------------------------------------- */

  private updateWeapons(dt: number) {
    const wantGun = this.input.gun || this.barrage > 0;
    this.gunTimer -= dt;
    if (wantGun && !this.overheated && !this.dying) {
      const rate = this.barrage > 0 ? 0.075 : this.aircraft.fireRate * (this.overdrive > 0 ? 0.42 : 1);
      if (this.gunTimer <= 0) {
        this.gunTimer = rate;
        this.fireGun();
        this.heat += this.barrage > 0 ? 3 : 5;
        if (this.heat >= 100) {
          this.overheated = true;
          this.radioMsg("SkyStrike: guns overheated.");
        }
      }
    }
    if (this.beam > 0) this.updateBeam(dt);
    this.heat = Math.max(0, this.heat);
  }
  private gunTimer = 0;

  private fireGun() {
    const shot = this.bullets.find((b) => !b.active);
    if (!shot) return;
    this.gunSide = !this.gunSide;
    const side = this.gunSide ? 1 : -1;
    const muzzle = this.pos.clone().addScaledVector(this.forward, 5).addScaledVector(this.right, side * 1.5).add(new THREE.Vector3(0, -0.2, 0));
    let dir = this.forward.clone();
    const target = this.lockTarget;
    if (target && target.alive) {
      const lead = target.pos.clone().addScaledVector(this.aimVelocity(target), target.pos.distanceTo(this.pos) / 420);
      const aim = lead.sub(muzzle).normalize();
      const assist = clamp(this.settings.aimAssist / 100, 0, 1) * 0.9;
      dir.lerp(aim, assist).normalize();
    }
    dir.x += rand(-0.012, 0.012);
    dir.y += rand(-0.012, 0.012);
    dir.z += rand(-0.012, 0.012);
    dir.normalize();
    shot.active = true;
    shot.kind = "bullet";
    shot.friendly = true;
    shot.homing = false;
    shot.target = null;
    shot.obj.visible = true;
    shot.obj.position.copy(muzzle);
    (shot.obj as THREE.Mesh).material = this.bulletMatFriendly;
    shot.vel.copy(dir).multiplyScalar(380);
    shot.life = 1.7;
    shot.damage = this.aircraft.gunDamage * (this.damageBoost > 0 ? 2 : 1) * (this.barrage > 0 ? 1.25 : 1);
    shot.gravity = 0;
    shot.radius = 0.6;
    shot.aoe = 0;
    shot.trail = 0;
    shot.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    this.sparks.spawn({ pos: muzzle, vel: dir.clone().multiplyScalar(40), color: 0xffd08a, size: 1.6, life: 0.12, count: 1 });
    this.audio.gun();
  }
  private gunSide = false;

  private aimVelocity(e: EnemyUnit): THREE.Vector3 {
    if (e.ground) return new THREE.Vector3();
    return new THREE.Vector3(
      -Math.sin(e.yaw) * Math.cos(e.pitch),
      Math.sin(e.pitch),
      -Math.cos(e.yaw) * Math.cos(e.pitch),
    ).multiplyScalar(e.type.speed * 0.5);
  }

  private updateBeam(dt: number) {
    const target = this.lockTarget && this.lockTarget.alive ? this.lockTarget : this.boss;
    if (!target) return;
    const start = this.pos.clone().addScaledVector(this.forward, 5);
    const dir = target.pos.clone().sub(start).normalize();
    const len = start.distanceTo(target.pos);
    this.sparks.spawn({ pos: target.pos, color: 0x45d6ff, count: 2, size: 3, life: 0.2, spread: 3 });
    this.hitEnemy(target, (58 + this.aircraft.firepower * 3.4) * dt, this.pos);
    this.audio.engine(1, true);
    if (this.lanceBeam) {
      this.lanceBeam.visible = true;
      this.lanceBeam.position.copy(start);
      this.lanceBeam.scale.set(1.3, len, 1.3);
      this.lanceBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    }
    this.missilesPool.forEach((m) => {
      if (m.active && !m.friendly) this.detonateShot(m, false);
    });
    if (this.beam <= dt && this.lanceBeam) this.lanceBeam.visible = false;
  }
  private updateShots(dt: number) {
    // bullets
    for (const shot of this.bullets) {
      if (!shot.active) continue;
      shot.life -= dt;
      if (shot.life <= 0) {
        shot.active = false;
        shot.obj.visible = false;
        continue;
      }
      shot.obj.position.addScaledVector(shot.vel, dt);
      if (shot.friendly) {
        const hit = this.enemyHitTest(shot.obj.position, 4);
        if (hit) {
          this.hitEnemy(hit, shot.damage, shot.obj.position);
          shot.active = false;
          shot.obj.visible = false;
          this.sparks.spawn({ pos: shot.obj.position, color: 0xffc46b, count: 3, size: 1.6, life: 0.2, spread: 6 });
        }
      } else if (this.escort && this.escortHp > 0 && shot.obj.position.distanceToSquared(this.escortPos) < 150) {
        this.escortHp -= shot.damage;
        this.sparks.spawn({ pos: shot.obj.position, color: 0xffb340, count: 3, size: 2, life: 0.3, spread: 5 });
        shot.active = false;
        shot.obj.visible = false;
      } else if (shot.obj.position.distanceToSquared(this.pos) < 42) {
        this.damagePlayer(shot.damage, "enemy fire");
        shot.active = false;
        shot.obj.visible = false;
      }
      if (Math.abs(shot.obj.position.y) < 0.2) {
        shot.active = false;
        shot.obj.visible = false;
      }
    }
    // missiles
    for (const shot of this.missilesPool) {
      if (!shot.active) continue;
      shot.life -= dt;
      if (shot.life <= 0) {
        this.detonateShot(shot, shot.friendly);
        continue;
      }
      if (shot.friendly) {
        if (shot.target && shot.target.alive) {
          const desired = shot.target.pos.clone().sub(shot.obj.position).normalize();
          const speed = shot.vel.length();
          shot.vel.lerp(desired.multiplyScalar(speed), clamp(dt * 2.4, 0, 1)).normalize().multiplyScalar(Math.min(260, speed + 60 * dt));
        } else {
          shot.target = this.nearestTarget(700, 0.55);
        }
      } else {
        const desired = this.pos.clone().sub(shot.obj.position).normalize();
        const speed = shot.vel.length();
        shot.vel.lerp(desired.multiplyScalar(speed), clamp(dt * 1.8, 0, 1)).normalize().multiplyScalar(Math.min(180, speed + 30 * dt));
      }
      shot.obj.position.addScaledVector(shot.vel, dt);
      shot.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), shot.vel.clone().normalize());
      shot.trail -= dt;
      if (shot.trail <= 0) {
        shot.trail = 0.035;
        this.smoke.spawn({ pos: shot.obj.position, vel: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), color: shot.friendly ? 0x8a8a8a : 0x6a4a4a, size: 2.6, grow: 3, life: 0.9, drag: 0.97 });
      }
      if (shot.friendly) {
        const hit = this.enemyHitTest(shot.obj.position, shot.radius + 6);
        if (hit) {
          this.hitEnemy(hit, shot.damage, shot.obj.position);
          this.detonateShot(shot, true);
          continue;
        }
      } else {
        if (shot.obj.position.distanceToSquared(this.pos) < 120) {
          this.detonateShot(shot, false);
          this.damagePlayer(26 + this.mission.reward.coins * 0.004, "missile");
          continue;
        }
        // flares attract enemy missiles
        const flare = this.flareShots.find((f) => f.active && f.obj.position.distanceToSquared(shot.obj.position) < 3600);
        if (flare) {
          shot.vel.copy(flare.obj.position).sub(shot.obj.position).normalize().multiplyScalar(120);
          if (shot.obj.position.distanceToSquared(flare.obj.position) < 60) this.detonateShot(shot, false);
        }
      }
      if (shot.obj.position.y < this.world.heightAt(shot.obj.position.x, shot.obj.position.z) + 1) {
        this.detonateShot(shot, shot.friendly);
      }
    }
    // bombs
    for (const shot of this.bombsPool) {
      if (!shot.active) continue;
      shot.life -= dt;
      shot.vel.y -= shot.gravity * dt;
      shot.obj.position.addScaledVector(shot.vel, dt);
      shot.obj.rotation.x += dt * 5;
      shot.trail -= dt;
      if (shot.trail <= 0) {
        shot.trail = 0.06;
        this.smoke.spawn({ pos: shot.obj.position, color: 0x777777, size: 1.6, grow: 2, life: 0.6, drag: 0.97 });
      }
      const ground = this.world.heightAt(shot.obj.position.x, shot.obj.position.z);
      if (shot.obj.position.y <= Math.max(0, ground) + 1.4 || shot.life <= 0) {
        this.explode(shot.obj.position, 1.3, true);
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          const d = e.pos.distanceTo(shot.obj.position);
          if (d < shot.aoe) this.hitEnemy(e, shot.damage * (1 - d / shot.aoe), shot.obj.position);
        });
        shot.active = false;
        shot.obj.visible = false;
        this.shake = Math.max(this.shake, 0.5);
        this.audio.explosion(true);
      }
    }
  }

  private detonateShot(shot: Shot, damage: boolean) {
    shot.active = false;
    shot.obj.visible = false;
    this.explode(shot.obj.position, 0.9, true);
    if (damage) {
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = e.pos.distanceTo(shot.obj.position);
        if (d < shot.aoe + e.radius) this.hitEnemy(e, shot.damage * (1 - d / (shot.aoe + e.radius + 1)), shot.obj.position);
      });
    }
    this.audio.explosion(false);
  }

  private enemyHitTest(point: THREE.Vector3, extra: number): EnemyUnit | null {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const r = e.radius + extra;
      if (e.pos.distanceToSquared(point) < r * r) return e;
    }
    return null;
  }

  private hitEnemy(e: EnemyUnit, dmg: number, point: THREE.Vector3) {
    if (!e.alive) return;
    let final = dmg;
    if (e.isBoss && e.nodes.length) {
      let nearNode = false;
      e.mesh.updateMatrixWorld(true);
      for (const n of e.nodes) {
        const wp = e.mesh.localToWorld(n.position.clone());
        if (wp.distanceToSquared(point) < 20 * 20) nearNode = true;
      }
      if (nearNode) final *= 2;
    }
    e.hp -= final;
    e.hitFlash = 0.12;
    this.sparks.spawn({ pos: point, color: e.isBoss ? 0xffb340 : 0xffd08a, count: e.isBoss ? 8 : 4, size: 2.4, life: 0.28, spread: 12 });
    if (e.hp <= 0) this.killEnemy(e, point);
  }

  private killEnemy(e: EnemyUnit, point: THREE.Vector3) {
    if (!e.alive) return;
    e.alive = false;
    e.mesh.visible = false;
    this.kills++;
    this.destroyed++;
    this.score += e.isBoss ? 3000 + this.elapsed * 4 : e.type.score;
    this.coinsEarned += e.type.coins;
    this.explode(e.isBoss ? e.pos : point, e.isBoss ? 3.4 : 1.6, true);
    this.audio.explosion(e.isBoss);
    this.shake = Math.max(this.shake, e.isBoss ? 1.1 : 0.28);
    if (e.isBoss) {
      this.objective.current = 1;
      this.boss = null;
      if (this.bossBeam) this.bossBeam.visible = false;
      if (this.lanceBeam) this.lanceBeam.visible = false;
      this.warning = "";
      this.bossMinionsSpawned = 99;
      this.radioMsg(`SkyStrike: ${e.bossName} destroyed. Splash one!`);
      this.winMission("Boss down");
    } else {
      this.objective.current = Math.min(this.objective.target, this.objective.current + 1);
      if (Math.random() < 0.34) this.spawnPickup(e.pos);
      if (this.objective.current >= this.objective.target && this.mission.type !== "survival" && this.mission.type !== "escort") {
        this.winMission("Objective complete");
      }
    }
  }

  private explode(pos: THREE.Vector3, scale: number, big: boolean) {
    this.sparks.spawn({ pos, color: 0xffd166, count: Math.round(16 * scale), size: 3 * scale, life: 0.55, spread: 24 * scale, gravity: 8, drag: 0.94 });
    this.sparks.spawn({ pos, color: 0xff5a1a, count: Math.round(10 * scale), size: 5 * scale, life: 0.7, spread: 16 * scale, gravity: 4, drag: 0.95 });
    this.smoke.spawn({ pos, color: 0x3a3a3a, count: Math.round(8 * scale), size: 5 * scale, grow: 8 * scale, life: 1.3, spread: 12 * scale, gravity: -2, drag: 0.97 });
    this.spawnRing(pos, 0xffb340, scale, 20 * scale);
    if (big) this.shake = Math.max(this.shake, 0.5 * scale);
  }

  private spawnRing(pos: THREE.Vector3, color: number, life: number, maxScale: number) {
    const ring = this.rings.find((r) => !r.mesh.visible);
    if (!ring) return;
    ring.mesh.visible = true;
    ring.mesh.position.copy(pos);
    ring.mesh.scale.setScalar(1);
    ring.life = ring.max = life;
    ring.scale = maxScale;
    (ring.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
    (ring.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
  }

  private updateRings(dt: number) {
    for (const r of this.rings) {
      if (!r.mesh.visible) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.mesh.visible = false;
        continue;
      }
      const k = 1 - r.life / r.max;
      r.mesh.scale.setScalar(1 + k * r.scale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
      r.mesh.rotation.z += dt * 0.8;
    }
  }

  /* ---------------------------------------------------------------- */
  /* ENEMIES                                                          */
  /* ---------------------------------------------------------------- */

  private updateEnemies(dt: number) {
    const tier = TIER[this.mission.tier];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.mesh.scale.setScalar((e.type.scale || 1) * (1 + (e.hitFlash > 0 ? 0.06 : 0)));
      if (e.isBoss) {
        this.updateBoss(e, dt, tier);
        continue;
      }
      const targetPos = e.escort && this.escort && this.escortHp > 0 ? this.escortPos : this.pos;
      const to = this.tmp.copy(targetPos).sub(e.pos);
      const dist = to.length();
      if (e.ground) {
        const desiredYaw = Math.atan2(-to.x, -to.z);
        e.yaw = lerp(e.yaw, desiredYaw, damp(2.4, dt));
        e.mesh.rotation.set(0, e.yaw, 0);
        if (e.type.kind === "sea") e.mesh.position.y = 0.4 + Math.sin(this.elapsed * 0.9 + e.id) * 0.16;
        else e.mesh.position.y = Math.max(0, this.world.heightAt(e.pos.x, e.pos.z)) + 2;
        e.pos.copy(e.mesh.position);
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 900) {
          e.fireTimer = e.type.fireRate / tier.fire + rand(0, 0.5);
          this.enemyFire(e, targetPos, tier);
        }
        continue;
      }
      // state machine
      if (e.hp / e.maxHp < 0.3) e.state = "evade";
      else if (dist > 300) e.state = "chase";
      else e.state = "attack";

      const desired = new THREE.Vector3();
      if (e.state === "chase") {
        desired.copy(to).normalize();
      } else if (e.state === "attack") {
        const flat = new THREE.Vector3(to.x, 0, to.z).normalize();
        const tangent = new THREE.Vector3(-flat.z * e.orbit, 0, flat.x * e.orbit);
        desired.copy(tangent).multiplyScalar(1);
        if (dist < 140) desired.addScaledVector(flat, -1.2);
        else if (dist > 260) desired.addScaledVector(flat, 0.8);
        desired.y = (targetPos.y + rand(-30, 30) - e.pos.y) * 0.02;
      } else {
        desired.copy(to).normalize().multiplyScalar(-1);
        desired.y = 0.6;
      }
      const desiredYaw = Math.atan2(-desired.x, -desired.z);
      let delta = desiredYaw - e.yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      e.yaw += clamp(delta, -1.9 * dt, 1.9 * dt);
      e.pitch = lerp(e.pitch, Math.atan2(desired.y, Math.max(0.2, Math.hypot(desired.x, desired.z))), damp(3, dt));
      const fwd = new THREE.Vector3(-Math.sin(e.yaw) * Math.cos(e.pitch), Math.sin(e.pitch), -Math.cos(e.yaw) * Math.cos(e.pitch));
      const spd = e.type.speed * tier.speed * (e.state === "evade" ? 1.25 : 1);
      e.pos.addScaledVector(fwd, spd * dt);
      const g = this.world.heightAt(e.pos.x, e.pos.z);
      if (e.pos.y < Math.max(0, g) + 24) {
        e.pos.y = Math.max(0, g) + 24;
        e.pitch = Math.abs(e.pitch);
      }
      e.mesh.position.copy(e.pos);
      e.mesh.rotation.set(-e.pitch * 0.7, e.yaw, -delta * 0.4, "YXZ");
      e.mesh.children.forEach((c) => {
        if (c.userData.rotor) c.rotation.y += dt * 24;
      });
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && dist < 560) {
        e.fireTimer = e.type.fireRate / tier.fire + rand(0.2, 1.2);
        this.enemyFire(e, targetPos, tier);
      }
      if (e.hp / e.maxHp < 0.35) {
        e.smokeTimer -= dt;
        if (e.smokeTimer <= 0) {
          e.smokeTimer = 0.16;
          this.smoke.spawn({ pos: e.pos, vel: new THREE.Vector3(rand(-2, 2), 3, rand(-2, 2)), color: 0x4a4a4a, size: 3, grow: 4, life: 1.1, drag: 0.97 });
        }
      }
    }
    // prune dead
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  private enemyFire(e: EnemyUnit, targetPos: THREE.Vector3, tier: { accuracy: number }) {
    if (this.cloak > 0 && Math.random() < 0.62) return;
    const origin = e.pos.clone();
    if (e.type.missiles && Math.random() < 0.4) {
      const shot = this.missilesPool.find((m) => !m.active);
      if (!shot) return;
      shot.active = true;
      shot.kind = "missile";
      shot.friendly = false;
      shot.homing = true;
      shot.target = null;
      shot.obj.visible = true;
      shot.obj.position.copy(origin);
      const dir = targetPos.clone().sub(origin).normalize();
      shot.vel.copy(dir).multiplyScalar(110);
      shot.life = 5.5;
      shot.damage = e.type.damage;
      shot.radius = 1;
      shot.aoe = 10;
      shot.trail = 0;
      this.missileWarningTimer = 3;
      this.audio.missile();
      return;
    }
    const shot = this.bullets.find((b) => !b.active);
    if (!shot) return;
    const dir = targetPos.clone().sub(origin);
    const lead = this.pos.clone().addScaledVector(this.forward, this.speed * 0.3);
    dir.lerp(lead.sub(origin), tier.accuracy * 0.5);
    const spread = (1 - tier.accuracy) * 0.22;
    dir.x += rand(-spread, spread);
    dir.y += rand(-spread, spread);
    dir.z += rand(-spread, spread);
    dir.normalize();
    shot.active = true;
    shot.kind = "bullet";
    shot.friendly = false;
    shot.homing = false;
    shot.obj.visible = true;
    (shot.obj as THREE.Mesh).material = this.bulletMatEnemy;
    shot.obj.position.copy(origin);
    shot.vel.copy(dir).multiplyScalar(190);
    shot.life = 3.2;
    shot.damage = e.type.damage * (this.mission.tier === "ace" ? 1.25 : 1);
    shot.gravity = 0;
    shot.radius = 0.5;
    shot.aoe = 0;
    shot.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    if (e.escort && this.escort) {
      // redirect a share of fire at the cargo plane
      shot.target = null;
    }
  }

  private updateBoss(e: EnemyUnit, dt: number, tier: { accuracy: number; fire: number }) {
    const hpPct = e.hp / e.maxHp;
    const phase = hpPct > 0.66 ? 1 : hpPct > 0.33 ? 2 : 3;
    if (phase !== e.phase) {
      e.phase = phase;
      this.radioMsg(phase === 2 ? "Boss: armor venting — weak points exposed." : "Boss: critical phase — break off or finish it.");
      this.warning = phase === 2 ? "BOSS PHASE 2 — WEAK POINTS EXPOSED" : "BOSS PHASE 3 — MAXIMUM THREAT";
      this.phaseWarningTimer = 3.5;
      this.audio.warning();
      this.spawnRing(e.pos, 0xff4d5e, 1.6, 80);
      if (phase >= 2 && this.bossMinionsSpawned < phase) {
        this.bossMinionsSpawned = phase;
        for (let i = 0; i < 2 + phase; i++) this.spawnEnemy("drone");
      }
    }
    const toPlayer = this.tmp.copy(this.pos).sub(e.pos);
    const dist = toPlayer.length();
    const desiredYaw = Math.atan2(-toPlayer.x, -toPlayer.z);
    e.yaw = lerp(e.yaw, desiredYaw, damp(0.5 + phase * 0.15, dt));
    const kind = (e.mesh.userData.bossKind as string) ?? "";
    const isSea = kind === "cruiser" || kind === "dreadnought";
    const isFixed = kind === "fortress";
    if (isSea) {
      e.pitch = lerp(e.pitch, 0, damp(2, dt));
      e.pos.y = 0.2 + Math.sin(this.elapsed * 0.7) * 0.22;
    } else if (isFixed) {
      e.pitch = lerp(e.pitch, 0, damp(2, dt));
      e.pos.y = Math.max(0, this.world.heightAt(e.pos.x, e.pos.z)) + 22;
    } else {
      const targetAlt = clamp(this.pos.y + 40, 90, 420);
      e.pitch = lerp(e.pitch, clamp((targetAlt - e.pos.y) * 0.01, -0.2, 0.2), damp(1.2, dt));
    }
    const orbitRadius = 260;
    if (dist > orbitRadius + 90) {
      e.pos.addScaledVector(toPlayer.clone().normalize(), e.type.speed * dt);
    } else if (dist < orbitRadius - 90) {
      e.pos.addScaledVector(toPlayer.clone().normalize(), -e.type.speed * 0.7 * dt);
    } else {
      const flat = new THREE.Vector3(toPlayer.x, 0, toPlayer.z).normalize();
      e.pos.addScaledVector(new THREE.Vector3(-flat.z * e.orbit, 0, flat.x * e.orbit), e.type.speed * 0.8 * dt);
    }
    const ground = this.world.heightAt(e.pos.x, e.pos.z);
    if (kind !== "cruiser" && kind !== "dreadnought" && kind !== "fortress") {
      e.pos.y = Math.max(e.pos.y, Math.max(0, ground) + 45);
    }
    e.mesh.position.copy(e.pos);
    e.mesh.rotation.set(-e.pitch, e.yaw, Math.sin(this.elapsed * 0.4) * 0.05, "YXZ");
    e.nodes.forEach((n, i) => {
      const s = 1 + Math.sin(this.elapsed * 4 + i) * 0.12;
      n.scale.setScalar(s);
    });

    // telegraphed attacks
    e.bossAttack -= dt;
    if (e.bossAttack <= 0) {
      e.bossAttack = Math.max(1.5, 3.6 - phase * 0.6);
      if (phase >= 2 && Math.random() < 0.5) {
        this.warning = "LANCE CHARGING — BREAK AWAY";
        this.audio.warning();
        this.bossCharge = 1.3;
        this.bossChargeKind = "lance";
      } else {
        this.warning = "MISSILE BARRAGE INBOUND";
        this.audio.warning();
        this.bossCharge = 1.0;
        this.bossChargeKind = "barrage";
      }
    }
    if (this.bossCharge > 0) {
      this.bossCharge -= dt;
      this.sparks.spawn({ pos: e.pos, color: 0xff4d5e, count: 2, size: 4, life: 0.4, spread: 16 });
      if (this.bossCharge <= 0) {
        if (this.bossChargeKind === "lance") {
          e.bossBeam = 1.5;
          this.lanceOrigin.copy(e.pos);
          this.lanceDir.copy(this.pos).sub(e.pos).normalize();
          this.warning = "LANCE FIRING — EVADE";
        } else {
          const count = 3 + phase * 2;
          for (let i = 0; i < count; i++) {
            const shot = this.missilesPool.find((m) => !m.active);
            if (!shot) break;
            shot.active = true;
            shot.kind = "missile";
            shot.friendly = false;
            shot.obj.visible = true;
            shot.obj.position.copy(e.pos).add(new THREE.Vector3(rand(-14, 14), rand(-8, 8), rand(-14, 14)));
            shot.vel.copy(this.pos).sub(shot.obj.position).normalize().multiplyScalar(90);
            shot.life = 6;
            shot.damage = 16 + phase * 3;
            shot.radius = 1;
            shot.aoe = 10;
            shot.trail = 0;
          }
          this.audio.missile();
          this.missileWarningTimer = 3.5;
          this.warning = "";
        }
      }
    }
    if (e.bossBeam > 0) {
      e.bossBeam -= dt;
      if (this.bossBeam) {
        const len = 900;
        this.bossBeam.visible = true;
        this.bossBeam.position.copy(this.lanceOrigin);
        this.bossBeam.scale.set(1.6 + phase * 0.5, len, 1.6 + phase * 0.5);
        this.bossBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.lanceDir);
      }
      // dodge check: corridor around the locked lance direction
      const toPlayer = this.tmp2.copy(this.pos).sub(this.lanceOrigin);
      const along = toPlayer.dot(this.lanceDir);
      const perp = toPlayer.clone().addScaledVector(this.lanceDir, -along).length();
      const inCorridor = along > 0 && along < 900 && perp < 20 + phase * 4;
      if (inCorridor && this.invuln <= 0) {
        this.damagePlayer((9 + phase * 4) * dt, "boss lance");
      }
      if (e.bossBeam <= 0) {
        if (this.bossBeam) this.bossBeam.visible = false;
        this.warning = "";
      }
    } else if (this.bossBeam) {
      this.bossBeam.visible = false;
    }
    // boss gun strafing
    if (Math.random() < dt * (1 + phase) * 0.6) {
      const origin = e.pos.clone().add(new THREE.Vector3(rand(-16, 16), rand(-6, 6), rand(-16, 16)));
      const dir = this.pos.clone().sub(origin).normalize();
      const shot = this.bullets.find((b) => !b.active);
      if (shot) {
        shot.active = true;
        shot.friendly = false;
        shot.kind = "bullet";
        shot.obj.visible = true;
        shot.obj.position.copy(origin);
        shot.vel.copy(dir).multiplyScalar(180);
        shot.life = 3.4;
        shot.damage = 12 + phase * 3;
        shot.gravity = 0;
        shot.radius = 0.5;
        shot.aoe = 0;
        shot.obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      }
    }
    if (dist > 1100) e.pos.addScaledVector(toPlayer.normalize(), 30 * dt);
    void tier;
  }

  /* ---------------------------------------------------------------- */
  /* MISSION DIRECTOR                                                 */
  /* ---------------------------------------------------------------- */

  private updateMission(dt: number) {
    if (this.complete || this.ended) return;
    // waves
    if (this.mission.type !== "boss") {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.mission.type === "survival" ? 4.5 : 7;
        const active = this.enemies.filter((e) => e.alive && !e.isBoss).length;
        const ground = this.mission.type === "assault" || this.mission.type === "bombing";
        if (this.mission.type === "survival" || this.mission.type === "escort") {
          if (active < 9) {
            const n = 1 + Math.floor(Math.random() * 3);
            for (let i = 0; i < n; i++) this.spawnEnemy(this.pickType(false));
          }
        } else if (!ground && this.spawnedTotal < this.mission.count) {
          const n = Math.min(3, this.mission.count - this.spawnedTotal);
          for (let i = 0; i < n; i++) this.spawnEnemy(this.pickType(false));
          this.spawnedTotal += n;
        } else if (ground && this.spawnedTotal < this.mission.count) {
          const n = Math.min(2, this.mission.count - this.spawnedTotal);
          for (let i = 0; i < n; i++) this.spawnEnemy(this.pickType(true), { ground: true });
          this.spawnedTotal += n;
        }
        this.wave++;
      }
    }

    if (this.mission.type === "survival" || this.mission.type === "escort") {
      this.objective.current = Math.min(this.objective.target, Math.floor(this.elapsed));
      if (this.mission.type === "escort" && this.escortHp <= 0) {
        this.finishMission(false, "Cargo plane lost");
        return;
      }
      if (this.elapsed >= this.mission.count) {
        this.winMission("Extraction complete");
        return;
      }
    }
    if (this.mission.type === "bombing" && this.bombs <= 0 && this.objective.current < this.objective.target) {
      const active = this.enemies.filter((e) => e.alive).length;
      if (active === 0) {
        this.finishMission(false, "Bomb load exhausted");
      }
    }
    if (this.mission.type === "escort" && this.escortHp <= 0) this.finishMission(false, "Cargo plane lost");

    // missile warning + low health radio
    if (this.missileWarningTimer > 0) {
      this.missileWarningTimer -= dt;
      this.warning = "MISSILE WARNING";
      if (Math.floor(this.missileWarningTimer * 4) !== Math.floor((this.missileWarningTimer + dt) * 4)) this.audio.warning();
    } else if (this.boss && this.warning.includes("BOSS")) {
      // keep boss warning until timer clears
    } else if (this.overheated) {
      this.warning = "GUNS OVERHEATED";
    } else if (this.health / this.aircraft.maxHealth < 0.3) {
      this.warning = "HULL CRITICAL";
    } else if (this.warning === "RETURN TO COMBAT AREA") {
      // keep
    } else if (this.phaseWarningTimer > 0) {
      this.phaseWarningTimer -= dt;
    } else if (this.warning.includes("LANCE") || this.warning.includes("BARRAGE")) {
      // keep telegraph until the charge resolves
    } else {
      this.warning = "";
    }
    if (this.health / this.aircraft.maxHealth < 0.35 && !this.lowHealthNotified) {
      this.lowHealthNotified = true;
      this.radioMsg("SkyStrike: hull critical — break off and use flares.");
    }
    if (this.dying) {
      this.deathTimer += dt;
      this.player.rotation.z += dt * 3.5;
      this.player.rotation.x += dt * 1.2;
      this.pos.y -= dt * 42;
      this.player.position.copy(this.pos);
      if (Math.random() < 0.3) this.explode(this.pos.clone().add(new THREE.Vector3(rand(-2, 2), 0, rand(-2, 2))), 0.5, false);
      if (this.deathTimer > 2.2) this.finishMission(false, "Aircraft destroyed");
    }
  }

  private updateFlares(dt: number) {
    for (const shot of this.flareShots) {
      if (!shot.active) continue;
      shot.life -= dt;
      shot.obj.position.addScaledVector(shot.vel, dt);
      shot.vel.multiplyScalar(0.985);
      this.sparks.spawn({ pos: shot.obj.position, color: 0xffd166, size: 1.4, life: 0.3, count: 1, spread: 1 });
      if (shot.life <= 0) {
        shot.active = false;
        shot.obj.visible = false;
      }
    }
  }

  private updatePickups(dt: number) {
    for (const p of this.pickups) {
      if (!p.active) continue;
      p.life -= dt;
      p.obj.rotation.y += dt * 1.8;
      p.obj.position.y += Math.sin(this.elapsed * 2 + p.obj.position.x) * dt * 2;
      if (p.obj.position.distanceToSquared(this.pos) < 30 * 30) {
        this.collectPickup(p);
        continue;
      }
      if (p.life <= 0) {
        p.active = false;
        p.obj.visible = false;
      }
    }
  }

  private spawnPickup(pos: THREE.Vector3) {
    const kinds = ["health", "ammo", "shield", "coin", "damage"];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const obj = buildPickup(kind);
    obj.position.copy(pos).add(new THREE.Vector3(0, 6, 0));
    this.scene.add(obj);
    this.pickups.push({ obj, kind, life: 18, active: true });
  }

  private collectPickup(p: Pickup) {
    p.active = false;
    p.obj.visible = false;
    this.audio.pickup();
    this.sparks.spawn({ pos: p.obj.position, color: 0x6ef0a8, count: 10, size: 2.4, life: 0.5, spread: 8 });
    switch (p.kind) {
      case "health":
        this.health = Math.min(this.aircraft.maxHealth, this.health + this.aircraft.maxHealth * 0.3);
        this.radioMsg("SkyStrike: repair kit collected.");
        break;
      case "ammo":
        this.missiles = Math.min(this.aircraft.missiles, this.missiles + 2);
        this.radioMsg("SkyStrike: missile rack resupplied.");
        break;
      case "shield":
        this.armor = Math.min(this.aircraft.maxArmor, this.armor + this.aircraft.maxArmor * 0.45);
        this.radioMsg("SkyStrike: armor plating patched.");
        break;
      case "coin":
        this.coinsEarned += 60;
        this.score += 150;
        this.radioMsg("SkyStrike: supply cache — 60 coins.");
        break;
      case "damage":
        this.damageBoost = 8;
        this.radioMsg("SkyStrike: overcharged warheads, 8 seconds.");
        break;
    }
    this.pushHud();
  }

  private updateEscort(dt: number) {
    if (!this.escort) return;
    const dir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw * 0.2);
    this.escortPos.addScaledVector(dir, 26 * dt);
    this.escortPos.y = 120 + Math.sin(this.elapsed * 0.5) * 8;
    const g = this.world.heightAt(this.escortPos.x, this.escortPos.z);
    this.escortPos.y = Math.max(this.escortPos.y, Math.max(0, g) + 30);
    this.escort.position.copy(this.escortPos);
    this.escort.rotation.set(0, Math.atan2(-dir.x, -dir.z) + Math.PI, 0);
    if (this.escortHp < this.escortMax * 0.5) {
      this.smoke.spawn({ pos: this.escortPos, vel: new THREE.Vector3(rand(-1, 1), 3, rand(-1, 1)), color: 0x444444, size: 3, grow: 4, life: 1, drag: 0.97 });
    }
    // escort takes stray fire from enemies that target it
    for (const e of this.enemies) {
      if (!e.alive || e.isBoss) continue;
      if (e.escort && e.pos.distanceToSquared(this.escortPos) < 240 * 240 && Math.random() < dt * 0.6) {
        this.escortHp -= e.type.damage * 0.35;
        this.sparks.spawn({ pos: this.escortPos, color: 0xffb340, count: 2, size: 2, life: 0.3, spread: 5 });
      }
    }
    void dt;
  }

  private updateEffects(dt: number) {
    // wing sparks at low health
    if (this.health / this.aircraft.maxHealth < 0.6 && Math.random() < dt * 8) {
      this.sparks.spawn({ pos: this.pos.clone().addScaledVector(this.right, rand(-5, 5)), color: 0xffd166, size: 1.4, life: 0.3, vel: new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4)) });
    }
  }

  private startDeath() {
    this.dying = true;
    this.deathTimer = 0;
    this.explode(this.pos, 2, true);
    this.audio.explosion(true);
    this.shake = 1.2;
    this.radioMsg("MAYDAY — pilot ejecting!");
    this.player.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m && (m as THREE.MeshStandardMaterial).emissive) (m as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
    });
  }

  private damagePlayer(amount: number, source: string) {
    if (this.invuln > 0 || this.dying || this.ended) return;
    let remaining = amount;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, amount * 0.62);
      this.armor -= absorbed;
      remaining -= absorbed;
    }
    this.health -= remaining;
    this.damageFlash = 1;
    this.shake = Math.max(this.shake, clamp(amount / 18, 0.15, 1));
    this.audio.hit();
    this.score = Math.max(0, this.score - Math.round(amount));
    if (this.health <= 0) {
      this.health = 0;
      this.startDeath();
    }
    void source;
  }

  private radioMsg(msg: string) {
    this.radio = msg;
    this.opts.onRadio(msg);
    this.audio.radio();
  }

  /* ---------------------------------------------------------------- */
  /* WIN / LOSE                                                       */
  /* ---------------------------------------------------------------- */

  private winMission(reason: string) {
    if (this.complete || this.ended) return;
    this.complete = true;
    this.stars = 1 + (this.health / this.aircraft.maxHealth >= 0.5 ? 1 : 0) + (this.elapsed <= this.mission.parTime ? 1 : 0);
    this.score += Math.max(0, Math.round((this.mission.parTime - this.elapsed) * 10));
    this.radioMsg(`SkyStrike: ${reason}. RTB.`);
    this.audio.special();
    this.endTimeout = window.setTimeout(() => this.finishMission(true, reason), 1800);
  }

  private finishMission(win: boolean, reason: string) {
    if (this.ended) return;
    this.ended = true;
    if (this.endTimeout) {
      clearTimeout(this.endTimeout);
      this.endTimeout = null;
    }
    const firstClear = !this.opts.firstClear && win;
    const stars = win ? this.stars : 0;
    const coins = win ? Math.round(this.mission.reward.coins * (0.7 + stars * 0.18) + this.kills * 12 + this.coinsEarned) : Math.round(this.kills * 14 + this.coinsEarned * 0.5);
    const gems = win ? (firstClear ? this.mission.firstGems : this.mission.reward.gems) : 0;
    const result: GameResult = {
      win,
      stars,
      score: Math.round(this.score),
      kills: this.kills,
      coins,
      gems,
      time: this.elapsed,
      missionName: this.mission.name,
      missionId: this.mission.id,
      zoneName: this.zone.name,
      zoneImage: this.zone.image,
      aircraftId: this.opts.aircraftId,
      objectives: [this.objective.label, this.mission.objective],
      firstClear,
      reason,
      bonus: win ? `${this.kills} kills · ${this.objective.current}/${this.objective.target} objective` : reason,
    };
    this.audio.stopMusic();
    this.opts.onEnd(result);
  }

  private pushHud() {
    const healthPct = this.health / this.aircraft.maxHealth;
    const radar: RadarBlip[] = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const off = this.tmp.copy(e.pos).sub(this.pos);
      const rx = off.dot(this.right);
      const rz = off.dot(this.forward);
      radar.push({
        x: clamp(rx / 700, -1, 1),
        y: clamp(rz / 700, -1, 1),
        kind: e.ground ? "ground" : "hostile",
        boss: e.isBoss,
      });
    }
    for (const p of this.pickups) {
      if (!p.active) continue;
      const off = this.tmp.copy(p.obj.position).sub(this.pos);
      radar.push({ x: clamp(off.dot(this.right) / 700, -1, 1), y: clamp(off.dot(this.forward) / 700, -1, 1), kind: "pickup" });
    }
    if (this.escort && this.escortHp > 0) {
      const off = this.tmp.copy(this.escortPos).sub(this.pos);
      radar.push({ x: clamp(off.dot(this.right) / 700, -1, 1), y: clamp(off.dot(this.forward) / 700, -1, 1), kind: "ally" });
    }
    for (const w of this.wingmen) {
      const off = this.tmp.copy(w.mesh.position).sub(this.pos);
      radar.push({ x: clamp(off.dot(this.right) / 700, -1, 1), y: clamp(off.dot(this.forward) / 700, -1, 1), kind: "ally" });
    }
    const hud: HudState = {
      health: Math.max(0, Math.round(this.health)),
      maxHealth: this.aircraft.maxHealth,
      armor: Math.max(0, Math.round(this.armor)),
      maxArmor: this.aircraft.maxArmor,
      speed: Math.round(this.speed * 3.6),
      altitude: Math.round(this.pos.y),
      boost: Math.round(this.boost),
      heat: Math.round(this.heat),
      missiles: this.missiles,
      maxMissiles: this.aircraft.missiles,
      bombs: this.bombs,
      flares: this.flares,
      lock: this.lock,
      locked: this.locked,
      targetName: this.targetName,
      targetDist: Math.round(this.targetDist),
      reticle: { ...this.reticle },
      objectiveLabel: this.mission.type === "boss" && this.boss ? `${this.boss.bossName} integrity` : this.objective.label,
      objectiveCurrent: this.mission.type === "boss" && this.boss ? Math.max(0, Math.round((this.boss.hp / this.boss.maxHp) * 100)) : this.objective.current,
      objectiveTarget: this.mission.type === "boss" && this.boss ? 100 : this.objective.target,
      elapsed: this.elapsed,
      remaining: this.mission.type === "survival" || this.mission.type === "escort" ? Math.max(0, Math.ceil(this.mission.count - this.elapsed)) : null,
      score: Math.round(this.score),
      coins: this.coinsEarned,
      kills: this.kills,
      radar,
      warning: this.warning,
      radio: this.radio,
      lowHealth: healthPct < 0.35,
      specialReady: this.specialCd <= 0,
      specialCooldown: this.specialCd,
      bossHealth: this.boss ? Math.max(0, (this.boss.hp / this.boss.maxHp) * 100) : null,
      bossName: this.boss ? this.boss.bossName : "",
      escortHealth: this.escort && this.escortHp > 0 ? Math.max(0, Math.round(this.escortHp)) : null,
      escortMax: this.escortMax,
      damageFlash: this.damageFlash,
      pickups: this.pickups.filter((p) => p.active).length,
      paused: this.paused,
    };
    this.opts.onHud(hud);
  }

  /* ---------------------------------------------------------------- */
  /* LIFECYCLE                                                        */
  /* ---------------------------------------------------------------- */

  private resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    if (this.endTimeout) clearTimeout(this.endTimeout);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("deviceorientation", this.onTilt);
    window.removeEventListener("pointerdown", this.onFirstTouch);
    this.audio.dispose();
    this.sparks.dispose();
    this.smoke.dispose();
    this.world.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const material = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((mm) => mm.dispose());
      else material?.dispose();
    });
    this.renderer.dispose();
  }
}

export { MISSION_LABEL };
