/**
 * SKYSTRIKE procedural art system.
 * Original aircraft, enemies, bosses and environments are built from
 * primitives so the whole game ships without model downloads.
 */
import * as THREE from "three";
import type { EnemyTypeDef, ZoneDef } from "./types";
import { BOSSES } from "./data";

export type Silhouette =
  | "light"
  | "interceptor"
  | "stealth"
  | "attack"
  | "multirole"
  | "heavy"
  | "bomber"
  | "vtol"
  | "gunship"
  | "experimental";

interface JetConfig {
  len: number;
  radius: number;
  span: number;
  sweep: number;
  tail: number;
  engines: number;
  canard: boolean;
  winglets: boolean;
  vtol: boolean;
  gunship: boolean;
  flyingWing: boolean;
  spine: boolean;
}

const JET_CONFIG: Record<Silhouette, JetConfig> = {
  light: { len: 6.4, radius: 0.62, span: 5.6, sweep: 1.6, tail: 1, engines: 1, canard: false, winglets: true, vtol: false, gunship: false, flyingWing: false, spine: false },
  interceptor: { len: 7.4, radius: 0.48, span: 5.2, sweep: 2.6, tail: 1, engines: 1, canard: true, winglets: true, vtol: false, gunship: false, flyingWing: false, spine: false },
  stealth: { len: 7.0, radius: 0.6, span: 6.4, sweep: 2.9, tail: 0, engines: 2, canard: false, winglets: false, vtol: false, gunship: false, flyingWing: true, spine: false },
  attack: { len: 7.8, radius: 0.95, span: 6.6, sweep: 0.7, tail: 1, engines: 2, canard: false, winglets: false, vtol: false, gunship: true, flyingWing: false, spine: true },
  multirole: { len: 7.2, radius: 0.7, span: 6.0, sweep: 2.0, tail: 2, engines: 2, canard: false, winglets: true, vtol: false, gunship: false, flyingWing: false, spine: false },
  heavy: { len: 7.8, radius: 0.85, span: 7.2, sweep: 1.4, tail: 2, engines: 2, canard: false, winglets: false, vtol: false, gunship: false, flyingWing: false, spine: false },
  bomber: { len: 8.4, radius: 0.7, span: 9.4, sweep: 3.4, tail: 0, engines: 2, canard: false, winglets: false, vtol: false, gunship: false, flyingWing: true, spine: true },
  vtol: { len: 7.0, radius: 0.75, span: 6.2, sweep: 1.2, tail: 1, engines: 2, canard: false, winglets: false, vtol: true, gunship: false, flyingWing: false, spine: true },
  gunship: { len: 8.6, radius: 1.15, span: 8.2, sweep: 0.5, tail: 2, engines: 2, canard: false, winglets: false, vtol: false, gunship: true, flyingWing: false, spine: true },
  experimental: { len: 8.0, radius: 0.6, span: 6.8, sweep: 2.8, tail: 1, engines: 2, canard: true, winglets: true, vtol: false, gunship: false, flyingWing: false, spine: true },
};

const mat = (color: number, opts: { metal?: number; rough?: number; emissive?: number; emissiveIntensity?: number; flat?: boolean } = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    metalness: opts.metal ?? 0.72,
    roughness: opts.rough ?? 0.34,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    flatShading: opts.flat ?? false,
    side: THREE.DoubleSide,
  });

function makeLiveryTexture(accent: number): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const hex = `#${accent.toString(16).padStart(6, "0")}`;
  ctx.beginPath(); ctx.arc(62, 64, 30, 0, Math.PI * 2); ctx.fillStyle = hex; ctx.fill();
  ctx.beginPath(); ctx.arc(62, 64, 19, 0, Math.PI * 2); ctx.fillStyle = "rgba(8,14,22,0.92)"; ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 === 0 ? 13 : 6; const a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(62 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  ctx.closePath(); ctx.fillStyle = hex; ctx.fill();
  ctx.fillStyle = "#e6eef8"; ctx.font = "bold 24px monospace"; ctx.fillText("SS-01", 112, 62);
  ctx.fillStyle = hex; ctx.fillRect(112, 74, 104, 5);
  ctx.fillStyle = "rgba(230,238,248,0.72)"; ctx.font = "9px monospace"; ctx.fillText("SKYSTRIKE // TAC AIR", 112, 96);
  ctx.fillStyle = "rgba(255,179,64,0.85)"; ctx.fillRect(112, 104, 44, 3);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function makeHullTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(230,238,248,0.92)"; ctx.font = "bold 58px monospace"; ctx.fillText("07", 24, 82);
  ctx.fillStyle = "rgba(255,122,26,0.9)"; ctx.fillRect(150, 40, 80, 6);
  ctx.font = "12px monospace"; ctx.fillText("AZURE FLEET", 150, 62);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function makeWakeTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "rgba(255,255,255,0.5)"); grad.addColorStop(0.35, "rgba(230,245,255,0.22)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(112, 256); ctx.lineTo(16, 256); ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function makeFoamTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.55, "rgba(220,245,255,0.18)");
  grad.addColorStop(0.76, "rgba(255,255,255,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeWaterBump(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 4 + Math.random() * 22;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.28)"); grad.addColorStop(0.6, "rgba(160,160,160,0.12)"); grad.addColorStop(1, "rgba(120,120,120,0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas); tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(18, 18); return tex;
}
const box = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
};

const cyl = (rt: number, rb: number, h: number, material: THREE.Material, x = 0, y = 0, z = 0, seg = 14) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  return m;
};

/** Flat tapered wing built from an extruded planform. Nose points toward -Z. */
function wing(span: number, sweep: number, rootLead: number, rootTrail: number, tipLead: number, tipTrail: number, thickness: number, material: THREE.Material) {
  const shape = new THREE.Shape();
  shape.moveTo(0, rootLead);
  shape.lineTo(span, tipLead);
  shape.lineTo(span, tipTrail);
  shape.lineTo(0, rootTrail);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, thickness / 2, 0);
  void sweep;
  const right = new THREE.Mesh(geo, material);
  const left = new THREE.Mesh(geo.clone(), material);
  left.scale.x = -1;
  return [right, left];
}

export interface Paint {
  primary: number;
  accent: number;
  glow: number;
}

/**
 * Builds a player aircraft of the requested silhouette.
 * userData.engines / userData.glow carry the meshes the engine animates.
 */
export function buildAircraft(silhouette: Silhouette, paint: Paint): THREE.Group {
  if (silhouette === "stealth" || silhouette === "bomber") return buildFlyingWing(paint);
  const cfg = JET_CONFIG[silhouette] ?? JET_CONFIG.light;
  const g = new THREE.Group();
  const body = mat(paint.primary, { metal: 0.78, rough: 0.3 });
  const accent = mat(paint.accent, { metal: 0.5, rough: 0.38, emissive: paint.accent, emissiveIntensity: 0.18 });
  const glass = mat(0x08131f, { metal: 0.95, rough: 0.08, emissive: paint.glow, emissiveIntensity: 0.22 });
  const dark = mat(0x131a23, { metal: 0.6, rough: 0.5 });
  const glow = mat(paint.glow, { metal: 0.1, rough: 0.3, emissive: paint.glow, emissiveIntensity: 3.2 });
  const engineMeshes: THREE.Mesh[] = [];

  // Fuselage
  const fus = cyl(cfg.radius * 0.82, cfg.radius, cfg.len, body, 0, 0, 0.2, 16);
  fus.rotation.x = Math.PI / 2;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(cfg.radius * 0.82, cfg.len * 0.42, 14), body);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -cfg.len * 0.62;
  g.add(nose);
  // spine
  if (cfg.spine) {
    g.add(box(cfg.radius * 0.9, cfg.radius * 0.4, cfg.len * 0.8, dark, 0, cfg.radius * 0.7, 0.4));
  }
  // canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), glass);
  canopy.scale.set(0.85, 0.7, 2.0);
  canopy.position.set(0, cfg.radius * 0.62, -cfg.len * 0.16);
  g.add(canopy);
  g.add(box(0.06, 0.1, cfg.len * 0.5, accent, 0, cfg.radius * 0.95, -cfg.len * 0.18));
  const pitot = cyl(0.03, 0.05, cfg.len * 0.24, accent, 0, -cfg.radius * 0.25, -cfg.len * 0.7, 6);
  pitot.rotation.x = Math.PI / 2;
  g.add(pitot);
  const decalTex = makeLiveryTexture(paint.accent);
  const decalMat = new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(cfg.len * 0.52, cfg.radius * 0.95), decalMat);
    decal.position.set(side * (cfg.radius * 0.9 + 0.03), cfg.radius * 0.12, 0.3);
    decal.rotation.y = side * Math.PI / 2;
    g.add(decal);
  }

  // Wings
  const span = cfg.span / 2;
  const navR = mat(0xff3344, { emissive: 0xff2233, emissiveIntensity: 3, metal: 0.1 });
  const navG = mat(0x44ff88, { emissive: 0x22ff66, emissiveIntensity: 3, metal: 0.1 });
  const nr = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), navR);
  nr.position.set(-span, 0.2, cfg.len * 0.1); g.add(nr);
  const ng = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), navG);
  ng.position.set(span, 0.2, cfg.len * 0.1); g.add(ng);
  const wings = wing(span, cfg.sweep, -cfg.len * 0.22, cfg.len * 0.22, -cfg.len * 0.06, cfg.len * 0.16, 0.16, body);
  wings.forEach((w) => g.add(w));
  // wing accent stripes + hardpoints
  for (const side of [-1, 1]) {
    const stripe = box(span * 0.5, 0.07, 0.32, accent, side * span * 0.55, 0.13, -cfg.len * 0.02);
    g.add(stripe);
    const pylon = box(0.22, 0.22, 1.1, dark, side * span * 0.62, 0.05, -cfg.len * 0.05);
    g.add(pylon);
    const missile = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 8), accent);
    missile.rotation.x = -Math.PI / 2;
    missile.position.set(side * span * 0.62, 0.0, -cfg.len * 0.16);
    g.add(missile);
    if (cfg.winglets) {
      const tip = box(0.1, 0.72, 0.8, accent, side * span, 0.32, cfg.len * 0.12);
      tip.rotation.z = side * -0.2;
      g.add(tip);
    }
    if (cfg.vtol) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.12, 8, 18), dark);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(side * span * 0.7, 0.12, cfg.len * 0.05);
      g.add(ring);
      const fan = cyl(0.38, 0.38, 0.06, glow, side * span * 0.7, 0.12, cfg.len * 0.05, 16);
      fan.userData.rotor = true;
      engineMeshes.push(fan);
      g.add(fan);
    }
    if (cfg.gunship) {
      const pod = cyl(0.26, 0.26, 1.6, dark, side * span * 0.55, -0.2, -cfg.len * 0.05, 10);
      pod.rotation.x = Math.PI / 2;
      g.add(pod);
      const barrel = cyl(0.07, 0.07, 1.5, accent, side * span * 0.55, -0.2, -cfg.len * 0.16, 8);
      barrel.rotation.x = Math.PI / 2;
      g.add(barrel);
    }
  }
  // Tail fins
  const tailCount = cfg.flyingWing ? 2 : cfg.tail;
  for (let i = 0; i < tailCount; i++) {
    const offset = tailCount === 2 ? (i === 0 ? -cfg.span * 0.16 : cfg.span * 0.16) : 0;
    const fin = box(0.12, cfg.radius * (cfg.gunship ? 1.9 : 1.5), cfg.len * 0.28, body, offset, cfg.radius * 0.9, cfg.len * 0.3);
    fin.rotation.x = -0.28;
    g.add(fin);
    const finTip = box(0.13, 0.18, cfg.len * 0.26, accent, offset, cfg.radius * 1.7, cfg.len * 0.31);
    finTip.rotation.x = -0.28;
    g.add(finTip);
  }
  // Horizontal stabilizers
  const stab = wing(cfg.span * 0.22, 0.4, -0.8, 0.7, -0.3, 0.5, 0.08, body);
  stab.forEach((s) => {
    s.position.z = cfg.len * 0.3;
    s.position.y = 0.1;
    g.add(s);
  });
  if (cfg.canard) {
    const canards = wing(cfg.span * 0.16, 0.6, -0.6, 0.4, -0.2, 0.3, 0.06, accent);
    canards.forEach((c) => {
      c.position.z = -cfg.len * 0.38;
      c.position.y = 0.2;
      g.add(c);
    });
  }
  // Engines
  const enginePositions = cfg.engines === 2 ? [-cfg.radius * 0.55, cfg.radius * 0.55] : [0];
  enginePositions.forEach((x) => {
    const bell = cyl(cfg.radius * 0.42, cfg.radius * 0.3, cfg.len * 0.22, dark, x, 0.02, cfg.len * 0.5, 12);
    bell.rotation.x = Math.PI / 2;
    g.add(bell);
    const flame = cyl(cfg.radius * 0.3, cfg.radius * 0.3, 0.08, glow, x, 0.02, cfg.len * 0.61, 12);
    flame.rotation.x = Math.PI / 2;
    g.add(flame);
    const abRing = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius * 0.34, 0.045, 6, 18), glow);
    abRing.position.set(x, 0.02, cfg.len * 0.62);
    g.add(abRing);
    engineMeshes.push(flame);
  });

  g.userData.engines = engineMeshes;
  g.userData.glowColor = paint.glow;
  g.userData.accentColor = paint.accent;
  g.userData.scale = 1;
  return g;
}

/** Original flying-wing stealth bomber (B-2-inspired configuration).
 *  No vertical tail, double-delta planform, four buried engine exhausts,
 *  weapons bays, sensor turret, panel lines and a low-visibility livery. */
export function buildFlyingWing(paint: Paint): THREE.Group {
  const g = new THREE.Group();
  const body = mat(paint.primary, { metal: 0.82, rough: 0.28 });
  const accent = mat(paint.accent, { metal: 0.5, rough: 0.4, emissive: paint.accent, emissiveIntensity: 0.12 });
  const dark = mat(0x141b24, { metal: 0.7, rough: 0.5 });
  const glass = mat(0x07131f, { metal: 0.95, rough: 0.08, emissive: paint.glow, emissiveIntensity: 0.25 });
  const glow = mat(paint.glow, { metal: 0.1, rough: 0.3, emissive: paint.glow, emissiveIntensity: 3 });

  // double-delta planform
  const shape = new THREE.Shape();
  shape.moveTo(0, 3.8);
  shape.lineTo(4.9, -0.35);
  shape.lineTo(4.9, -0.95);
  shape.lineTo(0.9, -3.1);
  shape.lineTo(0, -2.55);
  shape.lineTo(-0.9, -3.1);
  shape.lineTo(-4.9, -0.95);
  shape.lineTo(-4.9, -0.35);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.82, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.41, 0);
  const wing = new THREE.Mesh(geo, body);
  g.add(wing);

  // centerline pod, cockpit and chin sensor
  const pod = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 12), body);
  pod.scale.set(0.9, 0.52, 2.35);
  pod.position.set(0, 0.38, 0.25);
  g.add(pod);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), glass);
  canopy.scale.set(1, 0.52, 1.75);
  canopy.position.set(0, 0.68, -0.95);
  g.add(canopy);
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), dark);
  sensor.position.set(0, -0.32, -2.1);
  g.add(sensor);

  // four buried engine exhausts on the upper rear deck
  const engineMeshes: THREE.Mesh[] = [];
  for (const x of [-0.92, -0.31, 0.31, 0.92]) {
    const duct = box(0.42, 0.09, 1.25, dark, x, 0.62, 1.05);
    g.add(duct);
    const flame = box(0.3, 0.04, 0.5, glow, x, 0.67, 1.6);
    g.add(flame);
    engineMeshes.push(flame);
  }
  // weapons bay doors and gear blisters
  for (const x of [-1.05, 1.05]) {
    g.add(box(1.55, 0.06, 1.9, dark, x, -0.5, 0.55));
    g.add(box(1.2, 0.05, 0.9, dark, x, -0.52, 1.8));
  }
  // control surfaces and panel lines
  for (const x of [-3.3, -2.1, 2.1, 3.3]) {
    const flap = box(0.06, 0.11, 1.15, accent, x, 0.1, -1.95);
    g.add(flap);
    const line = box(0.035, 0.02, 2.6, dark, x * 0.55, 0.43, 0.2);
    g.add(line);
  }
  // leading-edge strips
  for (const side of [-1, 1]) {
    const edge = box(4.2, 0.08, 0.14, accent, side * 2.3, 0.02, 0.55);
    edge.rotation.y = side * 0.6;
    g.add(edge);
  }
  // top livery decal (original markings only)
  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.5),
    new THREE.MeshBasicMaterial({ map: makeLiveryTexture(paint.accent), transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  decal.rotation.x = -Math.PI / 2;
  decal.position.set(0, 0.64, 0.55);
  g.add(decal);
  // tip navigation lights
  const navR = mat(0xff3344, { emissive: 0xff2233, emissiveIntensity: 3, metal: 0.1 });
  const navG = mat(0x44ff88, { emissive: 0x22ff66, emissiveIntensity: 3, metal: 0.1 });
  const nr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), navR); nr.position.set(-4.75, 0.02, -0.5); g.add(nr);
  const ng = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), navG); ng.position.set(4.75, 0.02, -0.5); g.add(ng);
  g.userData.engines = engineMeshes;
  g.userData.glowColor = paint.glow;
  g.userData.accentColor = paint.accent;
  g.userData.flyingWing = true;
  return g;
}

/* ------------------------------------------------------------------ */
/* ENEMY MODELS                                                        */
/* ------------------------------------------------------------------ */

const ENEMY_COLORS = { body: 0x4b5563, accent: 0xff4d5e, dark: 0x222a33 };

export function buildEnemy(type: EnemyTypeDef): THREE.Group {
  const g = new THREE.Group();
  const body = mat(ENEMY_COLORS.body, { metal: 0.6, rough: 0.45 });
  const accent = mat(ENEMY_COLORS.accent, { metal: 0.4, rough: 0.4, emissive: ENEMY_COLORS.accent, emissiveIntensity: 1.4 });
  const dark = mat(ENEMY_COLORS.dark, { metal: 0.5, rough: 0.6 });

  if (type.id === "drone") {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), body);
    g.add(core);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const arm = box(2.2, 0.16, 0.22, dark, Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4);
      arm.rotation.y = -a;
      g.add(arm);
      const rotor = cyl(0.7, 0.7, 0.08, accent, Math.cos(a) * 2.3, 0.1, Math.sin(a) * 2.3, 10);
      rotor.userData.rotor = true;
      g.add(rotor);
    }
    g.add(box(0.4, 0.4, 0.4, accent, 0, 0.4, -1.3));
  } else if (type.id === "lightjet" || type.id === "ace") {
    const jet = buildAircraft(type.id === "ace" ? "interceptor" : "light", { primary: type.id === "ace" ? 0x3a2a3a : ENEMY_COLORS.body, accent: ENEMY_COLORS.accent, glow: 0xff6a2a });
    jet.scale.setScalar(type.id === "ace" ? 1.05 : 0.85);
    g.add(jet);
  } else if (type.id === "heavybomber") {
    g.add(box(7, 2.2, 14, body, 0, 0, 0));
    const wings = wing(9, 1.5, -3, 4, -1, 2, 0.5, body);
    wings.forEach((w) => g.add(w));
    g.add(box(1.2, 2.6, 5, dark, 0, 1.8, -2));
    g.add(box(0.4, 0.4, 3, accent, 0, 2.8, -3));
    for (const x of [-3.2, -1.6, 1.6, 3.2]) {
      const engine = cyl(0.55, 0.55, 2.6, dark, x, -0.9, 1.4, 10);
      engine.rotation.x = Math.PI / 2;
      g.add(engine);
    }
  } else if (type.id === "helicopter") {
    g.add(box(2.2, 2.2, 6.4, body, 0, 0, 0));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), body);
    nose.position.set(0, 0.1, -3);
    g.add(nose);
    g.add(box(3.4, 0.2, 0.6, dark, 0, 0.4, -1));
    const rotor = cyl(5.4, 5.4, 0.08, dark, 0, 1.7, 0, 16);
    rotor.userData.rotor = true;
    g.add(rotor);
    const tail = box(0.5, 0.5, 5.4, body, 0, 0.6, 4.4);
    g.add(tail);
    g.add(box(0.16, 1.8, 1.2, accent, 0, 1.2, 5.4));
    const tailRotor = cyl(1.5, 1.5, 0.06, accent, 0.8, 0.9, 5.4, 10);
    tailRotor.rotation.z = Math.PI / 2;
    tailRotor.userData.rotor = true;
    g.add(tailRotor);
  } else if (type.id === "sam") {
    g.add(box(4.4, 1.1, 5.2, dark, 0, 0.55, 0));
    const base = cyl(2.2, 2.4, 0.4, body, 0, 0.2, 0, 4);
    g.add(base);
    for (const x of [-1.2, 0, 1.2]) {
      const tube = cyl(0.38, 0.38, 3.6, accent, x, 2.4, -0.6, 10);
      tube.rotation.x = -0.35;
      g.add(tube);
    }
    const radar = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), body);
    radar.position.set(1.6, 2.2, 1.4);
    g.add(radar);
  } else if (type.id === "tank") {
    g.add(box(4.6, 1.3, 6.4, dark, 0, 0.8, 0));
    g.add(box(2.6, 1.4, 3.2, body, 0, 1.9, -0.3));
    const turret = box(2.8, 0.9, 2.8, body, 0, 2.9, -0.6);
    turret.userData.turret = true;
    g.add(turret);
    const barrel = cyl(0.22, 0.22, 4.2, accent, 0, 2.9, -3.4, 8);
    barrel.rotation.x = Math.PI / 2;
    g.add(barrel);
    for (const x of [-2.4, 2.4]) g.add(box(0.8, 1.2, 6.6, dark, x, 0.7, 0));
  } else if (type.id === "turret") {
    g.add(cyl(2.2, 2.8, 1.2, dark, 0, 0.6, 0, 8));
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 8), body);
    head.position.y = 2;
    g.add(head);
    for (const x of [-0.6, 0.6]) {
      const barrel = cyl(0.16, 0.16, 3.4, accent, x, 2.2, -1.6, 8);
      barrel.rotation.x = Math.PI / 2;
      g.add(barrel);
    }
  } else if (type.id === "warship") {
    const hullMat = mat(0x46505d, { metal: 0.72, rough: 0.42 });
    const deckMat = mat(0x242d37, { metal: 0.35, rough: 0.72 });
    const superMat = mat(0x586474, { metal: 0.62, rough: 0.38 });
    const glassMat = mat(0x0a1a28, { metal: 0.95, rough: 0.1, emissive: 0x2a7fb0, emissiveIntensity: 0.6 });
    g.add(box(13, 5.4, 27, hullMat, 0, 0, 1));
    const bow = new THREE.Mesh(new THREE.ConeGeometry(6.5, 15, 4), hullMat);
    bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 0.72, 1);
    bow.position.set(0, -0.2, -20.5); g.add(bow);
    g.add(box(12.4, 4.6, 5, hullMat, 0, -0.3, 15.6));
    g.add(box(14.4, 0.5, 34, deckMat, 0, 2.9, 0));
    const runway = box(2.4, 0.52, 30, mat(0x8794a4, { metal: 0.4, rough: 0.6 }), 0, 3.2, 1);
    runway.rotation.y = 0.12; g.add(runway);
    for (let i = 0; i < 6; i++) g.add(box(0.35, 0.55, 3.2, mat(0xd9e4ef, { metal: 0.2, rough: 0.5 }), 0, 3.24, -11 + i * 5));
    g.add(box(4.6, 9, 10.5, superMat, 6.4, 7.6, 3.2));
    g.add(box(5.2, 2.6, 6.2, glassMat, 6.4, 12.6, 3.4));
    g.add(box(2.4, 4, 3.2, dark, 5.6, 11.2, 7.4));
    g.add(cyl(0.16, 0.22, 12, dark, 6.4, 20.5, 3.2, 8));
    const radar = box(3.2, 0.18, 1.2, accent, 6.4, 25.5, 3.2); radar.userData.rotor = true; g.add(radar);
    g.add(box(1.4, 2.4, 1.4, accent, 6.4, 23.5, 3.2));
    for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 4; iz++) g.add(box(1.6, 0.5, 1.6, deckMat, -3.4 + ix * 2, 3.5, -7 + iz * 2.2));
    for (const x of [-4.6, 4.6]) {
      g.add(cyl(0.8, 1, 1.6, superMat, x, 4.1, -10.5, 10));
      const barrel = cyl(0.12, 0.12, 3, dark, x, 4.4, -12, 6); barrel.rotation.x = Math.PI / 2; g.add(barrel);
    }
    g.add(cyl(1.1, 1.4, 2.2, superMat, 0, 4.4, 13.2, 10));
    const sternBarrel = cyl(0.22, 0.22, 5, dark, 0, 4.7, 16.2, 8); sternBarrel.rotation.x = Math.PI / 2; g.add(sternBarrel);
    const hullDecal = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: makeHullTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    hullDecal.position.set(6.9, 6.2, 6.4); hullDecal.rotation.y = Math.PI / 2; g.add(hullDecal);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(18, 42), new THREE.MeshBasicMaterial({ map: makeWakeTexture(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    wake.rotation.x = -Math.PI / 2; wake.position.set(0, -0.36, 26); g.add(wake);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(38, 82), new THREE.MeshBasicMaterial({ map: makeFoamTexture(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
    foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.34, 1); g.add(foam);
  }
  g.scale.setScalar(type.scale);
  g.userData.enemyType = type.id;
  return g;
}

/* ------------------------------------------------------------------ */
/* BOSS MODELS                                                         */
/* ------------------------------------------------------------------ */

export function buildBoss(kind: string, name: string): THREE.Group {
  const g = new THREE.Group();
  const body = mat(0x39424f, { metal: 0.75, rough: 0.4 });
  const dark = mat(0x1b222c, { metal: 0.6, rough: 0.5 });
  const accent = mat(0xff4d5e, { emissive: 0xff2a3a, emissiveIntensity: 2.4, metal: 0.3 });
  const nodes: THREE.Object3D[] = [];

  if (kind === "cruiser" || kind === "dreadnought") {
    const big = kind === "dreadnought";
    const L = big ? 96 : 64;
    g.add(box(big ? 26 : 20, 10, L, dark, 0, 0, 0));
    g.add(box(big ? 18 : 14, 7, L * 0.62, body, 0, 7, 4));
    g.add(box(8, 12, 12, body, 0, 16, -4));
    g.add(box(big ? 30 : 20, 1.4, L * 0.5, mat(0x1a2836, { metal: 0.5 }), 0, 11, 14));
    for (let i = 0; i < (big ? 4 : 3); i++) {
      const node = new THREE.Mesh(new THREE.IcosahedronGeometry(big ? 2.4 : 1.9, 1), accent);
      node.position.set((i - (big ? 1.5 : 1)) * 8, 13, -10);
      nodes.push(node);
      g.add(node);
    }
    for (let i = 0; i < 4; i++) {
      const turret = new THREE.Group();
      turret.add(cyl(2.2, 2.6, 2, body, 0, 0, 0, 10));
      const barrel = cyl(0.4, 0.4, 7, dark, 0, 1, -3.2, 8);
      barrel.rotation.x = Math.PI / 2;
      turret.add(barrel);
      turret.position.set(i % 2 === 0 ? -7 : 7, 8, -14 + Math.floor(i / 2) * 16);
      g.add(turret);
    }
    g.add(box(1.4, 24, 1.4, accent, 0, 26, -4));
    const seaFoam = new THREE.Mesh(new THREE.PlaneGeometry(big ? 62 : 46, big ? 150 : 110), new THREE.MeshBasicMaterial({ map: makeFoamTexture(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    seaFoam.rotation.x = -Math.PI / 2; seaFoam.position.set(0, 0.06, 0); g.add(seaFoam);
    g.scale.setScalar(big ? 1.25 : 1);
  } else if (kind === "fortress") {
    g.add(box(64, 22, 54, dark, 0, 0, 0));
    g.add(box(40, 16, 34, body, 0, 16, -4));
    g.add(box(18, 30, 18, body, 0, 32, -2));
    g.add(box(24, 4, 24, accent, 0, 46, -2));
    for (const x of [-22, 22]) {
      for (const z of [-16, 10]) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), accent);
        node.position.set(x, 18, z);
        nodes.push(node);
        g.add(node);
        const barrel = cyl(1.2, 1.6, 16, dark, x, 20, z - 9, 10);
        barrel.rotation.x = Math.PI / 2;
        g.add(barrel);
      }
    }
    g.add(box(10, 12, 10, body, 26, 8, -14));
  } else if (kind === "carrierJet") {
    const wings = wing(42, 7, -12, 12, -4, 8, 1.2, body);
    wings.forEach((w) => g.add(w));
    g.add(box(14, 8, 44, body, 0, 0, 0));
    g.add(box(8, 5, 22, dark, 0, 4, -8));
    for (const x of [-22, -9, 9, 22]) {
      const pod = cyl(2.6, 2.2, 12, dark, x, -1, 12, 10);
      pod.rotation.x = Math.PI / 2;
      g.add(pod);
      const node = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), accent);
      node.position.set(x, 1.5, 18);
      nodes.push(node);
      g.add(node);
    }
    g.add(box(1.2, 16, 14, body, 0, 8, 12));
  } else if (kind === "mothership") {
    const hull = new THREE.Mesh(new THREE.IcosahedronGeometry(26, 1), body);
    hull.scale.set(1.5, 0.55, 1.1);
    g.add(hull);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(38, 2.6, 8, 32), dark);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.IcosahedronGeometry(4.4, 1), accent);
      node.position.set(Math.cos(a) * 30, -10, Math.sin(a) * 30);
      nodes.push(node);
      g.add(node);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), accent)).position.y = 0;
  } else {
    // Sky Titan: multi-phase stratospheric war platform
    g.add(box(30, 34, 24, body, 0, 6, 0));
    g.add(box(20, 18, 16, dark, 0, 30, -2));
    const wings = wing(34, 6, -10, 10, -4, 6, 1.4, body);
    wings.forEach((w) => g.add(w));
    for (const x of [-24, 24]) {
      const pod = cyl(5, 5, 20, dark, x, 10, 4, 10);
      pod.rotation.x = Math.PI / 2;
      g.add(pod);
      const node = new THREE.Mesh(new THREE.IcosahedronGeometry(4.6, 1), accent);
      node.position.set(x, 16, 10);
      nodes.push(node);
      g.add(node);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), accent);
    core.position.set(0, 8, -13);
    nodes.push(core);
    g.add(core);
    for (let i = 0; i < 4; i++) {
      const arm = box(2.4, 2.4, 18, dark, (i % 2 ? 1 : -1) * 14, 2 + Math.floor(i / 2) * 10, 8);
      g.add(arm);
    }
    g.scale.setScalar(1.1);
  }
  g.userData.nodes = nodes;
  g.userData.bossKind = kind;
  g.userData.bossName = name;
  g.userData.phase = 1;
  return g;
}

/* ------------------------------------------------------------------ */
/* PICKUPS                                                             */
/* ------------------------------------------------------------------ */

export function buildPickup(kind: string): THREE.Group {
  const g = new THREE.Group();
  const color = kind === "health" ? 0x6ef0a8 : kind === "shield" ? 0x45d6ff : kind === "damage" ? 0xff4d5e : kind === "ammo" ? 0xffb340 : 0xffd166;
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.5, 0),
    mat(color, { emissive: color, emissiveIntensity: 2.2, metal: 0.2, rough: 0.3 }),
  );
  g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 6, 22), mat(color, { emissive: color, emissiveIntensity: 1.4 }));
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.userData.pickup = kind;
  return g;
}

/* ------------------------------------------------------------------ */
/* WORLD                                                               */
/* ------------------------------------------------------------------ */

export interface WorldCollider {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface WorldHandle {
  group: THREE.Group;
  heightAt: (x: number, z: number) => number;
  waterY: number;
  colliders: WorldCollider[];
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const smooth = (x: number) => x * x * (3 - 2 * x);

export const OCEAN_ISLANDS: [number, number, number, number][] = [
  [-260, 180, 150, 46],
  [220, -260, 190, 58],
  [430, 210, 110, 30],
  [-420, -320, 170, 38],
  [40, 60, 90, 22],
];

function heightOcean(x: number, z: number) {
  let h = -16 + 4 * Math.sin(x * 0.008) * Math.cos(z * 0.006);
  for (const [ix, iz, r, ht] of OCEAN_ISLANDS) {
    const d = Math.hypot(x - ix, z - iz);
    h += ht * Math.exp(-(d * d) / (r * r));
  }
  return h;
}

function heightDesert(x: number, z: number) {
  const d1 = 22 * Math.sin(x * 0.0055) * Math.cos(z * 0.0042);
  const d2 = 12 * Math.sin(z * 0.012 + x * 0.004);
  const mesa = 46 * Math.exp(-((x - 260) ** 2 + (z + 180) ** 2) / 26000);
  const mesa2 = 36 * Math.exp(-((x + 320) ** 2 + (z - 240) ** 2) / 20000);
  return -2 + d1 + d2 + mesa + mesa2;
}

function heightFrozen(x: number, z: number) {
  const ridge = Math.abs(Math.sin(x * 0.0045 + Math.sin(z * 0.003))) * 46;
  const peaks = 60 * Math.exp(-((x - 200) ** 2 + (z - 220) ** 2) / 40000) + 52 * Math.exp(-((x + 280) ** 2 + (z + 120) ** 2) / 30000);
  return 4 + ridge + peaks + 8 * Math.sin(z * 0.01);
}

function heightCity() {
  return 0;
}

function heightVolcano(x: number, z: number) {
  const caldera = -30 * Math.exp(-((x * x + z * z) / 90000));
  const ridges = 24 * Math.sin(x * 0.006) * Math.sin(z * 0.005);
  const peaks = 70 * Math.exp(-((x - 240) ** 2 + (z + 200) ** 2) / 26000) + 54 * Math.exp(-((x + 300) ** 2 + (z - 160) ** 2) / 22000);
  return 8 + caldera + ridges + peaks;
}

function colorFor(theme: ZoneDef["theme"], h: number, palette: ZoneDef["palette"]): THREE.Color {
  const c = new THREE.Color();
  if (theme === "ocean") {
    c.set(palette.ground).lerp(new THREE.Color(0xe8e2c4), smooth(Math.min(1, Math.max(0, (h - 18) / 26))));
    if (h < 0) c.lerp(new THREE.Color(palette.water), 0.6);
  } else if (theme === "desert") {
    c.set(palette.ground).lerp(new THREE.Color(0xf0c07a), smooth(Math.min(1, Math.max(0, h / 55))));
  } else if (theme === "snow") {
    c.set(palette.ground).lerp(new THREE.Color(0xf4fbff), smooth(Math.min(1, Math.max(0, h / 60))));
  } else if (theme === "city") {
    c.set(palette.ground);
  } else {
    c.set(palette.ground).lerp(new THREE.Color(0x120f0e), smooth(Math.min(1, Math.max(0, h / 50))));
  }
  return c;
}

function makeGlowTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)"): THREE.Texture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.4, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildingTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0a0f18";
  ctx.fillRect(0, 0, 64, 128);
  const colors = ["#ff2fa0", "#45d6ff", "#ffb340", "#6ef0a8"];
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 64; x += 8) {
      if (Math.random() > 0.55) {
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
        ctx.globalAlpha = 0.5 + Math.random() * 0.5;
        ctx.fillRect(x, y, 4, 3);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(zone: ZoneDef, lowQuality = false): WorldHandle {
  const group = new THREE.Group();
  const palette = zone.palette;
  const heightAt =
    zone.theme === "ocean" ? heightOcean : zone.theme === "desert" ? heightDesert : zone.theme === "snow" ? heightFrozen : zone.theme === "volcano" ? heightVolcano : heightCity;
  const colliders: WorldCollider[] = [];
  const waterY = zone.theme === "ocean" ? 0 : -60;
  let waterMesh: THREE.Mesh | null = null;
  let waterBump: THREE.Texture | null = null;

  // ---- Sky dome (gradient + sun glow) ----
  const skyGeo = new THREE.SphereGeometry(1800, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(palette.zenith) },
      bottom: { value: new THREE.Color(palette.horizon) },
      sunColor: { value: new THREE.Color(palette.sun) },
      sunDir: { value: new THREE.Vector3(0.45, 0.35, -0.82).normalize() },
    },
    vertexShader: `varying vec3 vWorld; void main(){ vWorld = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform vec3 top; uniform vec3 bottom; uniform vec3 sunColor; uniform vec3 sunDir;
      void main(){
        float h = clamp(vWorld.y * 1.15 + 0.12, 0.0, 1.0);
        vec3 col = mix(bottom, top, pow(h, 0.75));
        float sun = pow(max(dot(normalize(vWorld), sunDir), 0.0), 220.0);
        float halo = pow(max(dot(normalize(vWorld), sunDir), 0.0), 8.0);
        col += sunColor * (sun * 1.8 + halo * 0.28);
        float band = smoothstep(0.02, 0.0, abs(vWorld.y - 0.015));
        col = mix(col, bottom * 1.12, band * 0.4);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // ---- Terrain ----
  const size = 2400;
  const seg = lowQuality ? 60 : 96;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const c = colorFor(zone.theme, h, palette);
    const jitter = 0.92 + ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.16;
    colors.push(c.r * jitter, c.g * jitter, c.b * jitter);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: 0.05, roughness: 0.94 });
  const terrain = new THREE.Mesh(geo, terrainMat);
  group.add(terrain);

  // ---- Water ----
  if (zone.theme === "ocean") {
    waterBump = makeWaterBump();
    const waterMat = new THREE.MeshStandardMaterial({
      color: palette.water,
      metalness: 0.9,
      roughness: 0.18,
      bumpMap: waterBump,
      bumpScale: 0.9,
      transparent: true,
      opacity: 0.82,
    });
    waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.2, size * 1.2), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0;
    group.add(waterMesh);
    // islands are built from the exact same layout used by the collision field
    OCEAN_ISLANDS.forEach(([ix, iz, r, ht], i) => {
      const h = heightAt(ix, iz);
      const beach = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.95, 1.6, 22), mat(0xd8c79a, { metal: 0.02, rough: 0.95, flat: true }));
      beach.position.set(ix, 0.35, iz); group.add(beach);
      const land = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, ht * 1.25, 9), mat(i % 2 === 0 ? 0x5d7c4c : 0x6f7d5a, { metal: 0.04, rough: 0.92, flat: true }));
      land.position.set(ix, h + ht * 0.32, iz); land.rotation.y = i * 0.7; group.add(land);
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, ht * 0.7, 6), mat(0x7c7358, { metal: 0.05, rough: 0.95, flat: true }));
      ridge.position.set(ix + r * 0.2, h + ht * 0.55, iz - r * 0.15); ridge.rotation.z = 0.15; group.add(ridge);
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2 + i;
        const px = ix + Math.cos(a) * r * 0.55, pz = iz + Math.sin(a) * r * 0.55;
        const gy = Math.max(0, heightAt(px, pz));
        group.add(cyl(0.5, 0.8, 8, mat(0x6b5335, { metal: 0.02, rough: 0.95 }), px, gy + 4, pz, 6));
        const leaves = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7, 5), mat(0x3f6b3a, { metal: 0.02, rough: 0.95, flat: true }));
        leaves.position.set(px, gy + 10, pz); group.add(leaves);
      }
    });
  }

  // ---- static carrier strike group (visual landmark, sits on the water) ----
  if (zone.theme === "ocean") {
    const carrier = new THREE.Group();
    const hullMat = mat(0x3b4654, { metal: 0.72, rough: 0.42 });
    const deckMat = mat(0x222b35, { metal: 0.35, rough: 0.7 });
    const islandMat = mat(0x53606f, { metal: 0.6, rough: 0.4 });
    carrier.add(box(32, 9, 104, hullMat, 0, 0, 0));
    const bow = new THREE.Mesh(new THREE.ConeGeometry(16, 26, 4), hullMat);
    bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 0.65, 1);
    bow.position.set(0, 0, -64); carrier.add(bow);
    carrier.add(box(36, 0.8, 120, deckMat, 0, 4.7, 0));
    const runway = box(5, 0.85, 110, mat(0x7f8b99, { metal: 0.35, rough: 0.65 }), 0, 5.1, 0);
    runway.rotation.y = 0.09; carrier.add(runway);
    carrier.add(box(11, 20, 26, islandMat, 12, 14, 8));
    carrier.add(box(12, 5, 15, mat(0x0d1a26, { metal: 0.9, rough: 0.1, emissive: 0x2a7fb0, emissiveIntensity: 0.6 }), 12, 25, 8));
    carrier.add(cyl(0.3, 0.4, 18, mat(0x2b333d, { metal: 0.6 }), 12, 35, 8, 8));
    const radar = box(6, 0.3, 2, mat(0x9aa7b5, { metal: 0.5 }), 12, 42, 8); radar.userData.rotor = true; carrier.add(radar);
    // parked aircraft on deck
    for (let i = 0; i < 4; i++) {
      const plane = buildAircraft(i % 2 === 0 ? "interceptor" : "light", { primary: 0x39434f, accent: 0xffb340, glow: 0x45d6ff });
      plane.scale.setScalar(0.4);
      plane.position.set(-5 + (i % 2) * 10, 5.6, -32 + Math.floor(i / 2) * 26);
      plane.rotation.y = i % 2 === 0 ? 0 : Math.PI;
      carrier.add(plane);
    }
    // two escorts, correctly floating at the draft line
    for (const [dx, dz] of [[-120, 80], [130, -60]]) {
      const escort = box(14, 5, 30, hullMat, 0, -1.2, 0);
      escort.position.set(820 + dx, 0.25, 760 + dz);
      const escortFoam = new THREE.Mesh(new THREE.PlaneGeometry(22, 44), new THREE.MeshBasicMaterial({ map: makeFoamTexture(), transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
      escortFoam.rotation.x = -Math.PI / 2; escortFoam.position.set(820 + dx, 0.28, 760 + dz);
      group.add(escort, escortFoam);
    }
    const carrierFoam = new THREE.Mesh(new THREE.PlaneGeometry(58, 148), new THREE.MeshBasicMaterial({ map: makeFoamTexture(), transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending }));
    carrierFoam.rotation.x = -Math.PI / 2; carrierFoam.position.set(0, 0.06, 0); carrier.add(carrierFoam);
    carrier.position.set(820, 0, 760);
    group.add(carrier);

    // guaranteed patrol frigates near the starting airspace, visibly afloat
    const hullMat2 = mat(0x4a5562, { metal: 0.72, rough: 0.42 });
    for (const [sx, sz] of [[160, 120], [-220, -60]] as [number, number][]) {
      const ship = new THREE.Group();
      ship.add(box(12, 4.8, 27, hullMat2, 0, 0, 0));
      const sBow = new THREE.Mesh(new THREE.ConeGeometry(6, 13, 4), hullMat2);
      sBow.rotation.x = -Math.PI / 2; sBow.rotation.y = Math.PI / 4; sBow.scale.set(1, 0.7, 1);
      sBow.position.set(0, 0, -19); ship.add(sBow);
      ship.add(box(13, 0.5, 30, mat(0x222b35, { metal: 0.35, rough: 0.7 }), 0, 2.6, 0));
      ship.add(box(3.6, 6.5, 8, mat(0x5a6674, { metal: 0.6, rough: 0.4 }), 5, 5.4, 2));
      ship.add(cyl(0.14, 0.2, 10, mat(0x2b333d, { metal: 0.6 }), 5, 13, 2, 8));
      const radar2 = box(2.6, 0.16, 1, mat(0x9aa7b5, { metal: 0.5 }), 5, 18, 2); radar2.userData.rotor = true; ship.add(radar2);
      const foam2 = new THREE.Mesh(new THREE.PlaneGeometry(26, 52), new THREE.MeshBasicMaterial({ map: makeFoamTexture(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      foam2.rotation.x = -Math.PI / 2; foam2.position.set(0, -0.32, 0); ship.add(foam2);
      ship.position.set(sx, 0.35, sz);
      group.add(ship);
    }
  }

  // ---- Theme dressing ----
  if (zone.theme === "city") {
    const tex = buildingTexture();
    const buildingMat = new THREE.MeshStandardMaterial({ color: 0x182233, metalness: 0.6, roughness: 0.5, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.1, map: tex });
    const count = lowQuality ? 42 : 70;
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), buildingMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
      const radius = 130 + (i % 7) * 110;
      const x = Math.cos(angle) * radius + Math.sin(i * 4.1) * 60;
      const z = Math.sin(angle) * radius + Math.cos(i * 2.7) * 60;
      const w = 26 + (i % 4) * 12;
      const d = 26 + ((i + 1) % 3) * 14;
      const hgt = 70 + ((i * 37) % 180);
      dummy.position.set(x, hgt / 2, z);
      dummy.scale.set(w, hgt, d);
      dummy.rotation.y = (i % 5) * 0.18;
      dummy.updateMatrix();
      boxes.setMatrixAt(i, dummy.matrix);
      colliders.push({
        min: new THREE.Vector3(x - Math.max(w, d) / 2, 0, z - Math.max(w, d) / 2),
        max: new THREE.Vector3(x + Math.max(w, d) / 2, hgt, z + Math.max(w, d) / 2),
      });
    }
    group.add(boxes);
    // neon skyway strips
    const neonColors = [0xff2fa0, 0x45d6ff, 0xffb340];
    for (let i = 0; i < 14; i++) {
      const matNeon = mat(neonColors[i % 3], { emissive: neonColors[i % 3], emissiveIntensity: 3, metal: 0.1 });
      const strip = box(90, 0.7, 3, matNeon, Math.cos(i) * 360, 24 + (i % 5) * 30, Math.sin(i * 1.7) * 360);
      strip.rotation.y = i * 0.7;
      group.add(strip);
    }
  } else if (zone.theme === "snow") {
    for (let i = 0; i < 26; i++) {
      const a = i * 1.7;
      const r = 240 + (i % 6) * 170;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = heightAt(x, z);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 4) * 10, 50 + (i % 5) * 26, 5), mat(0xdff0fa, { flat: true, metal: 0.1, rough: 0.8 }));
      spire.position.set(x, h + 16, z);
      spire.rotation.y = i;
      group.add(spire);
    }
    // runway
    const runway = box(34, 0.6, 260, mat(0x202a34, { metal: 0.2 }), 0, 0.6, 120);
    group.add(runway);
    for (let i = 0; i < 10; i++) group.add(box(2.4, 0.4, 10, mat(0x45d6ff, { emissive: 0x45d6ff, emissiveIntensity: 2 }), 0, 1, 20 + i * 24));
  } else if (zone.theme === "desert") {
    for (let i = 0; i < 10; i++) {
      const x = Math.cos(i * 2.2) * (260 + i * 30);
      const z = Math.sin(i * 1.9) * (240 + i * 24);
      const derrick = new THREE.Group();
      derrick.add(box(16, 1, 16, mat(0x2a2723, { metal: 0.4 }), 0, 0.5, 0));
      for (const dx of [-5, 5]) for (const dz of [-5, 5]) {
        const leg = box(1.2, 30, 1.2, mat(0x4a3f33, { metal: 0.6 }), dx, 15, dz);
        leg.rotation.z = dx * 0.05;
        derrick.add(leg);
      }
      derrick.add(box(3, 34, 3, mat(0x5a4a38, { metal: 0.6 }), 0, 17, 0));
      derrick.position.set(x, heightAt(x, z), z);
      group.add(derrick);
    }
  } else if (zone.theme === "volcano") {
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
    for (let i = 0; i < 14; i++) {
      const x = Math.cos(i * 2.4) * (150 + i * 28);
      const z = Math.sin(i * 1.6) * (140 + i * 26);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(22 + (i % 4) * 16, 12), lavaMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x, heightAt(x, z) + 1.2, z);
      group.add(pool);
    }
    for (let i = 0; i < 16; i++) {
      const x = Math.cos(i * 2.9) * 400;
      const z = Math.sin(i * 1.3) * 400;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(12 + (i % 3) * 8, 40 + (i % 4) * 24, 5), mat(0x241a18, { flat: true, metal: 0.3, rough: 0.9 }));
      spire.position.set(x, heightAt(x, z) + 18, z);
      group.add(spire);
    }
  }

  // ---- Clouds ----
  const cloudMat = new THREE.MeshStandardMaterial({
    color: zone.theme === "city" ? 0x3a2a55 : zone.theme === "volcano" ? 0x4a2a22 : 0xffffff,
    transparent: true,
    opacity: zone.theme === "snow" || zone.theme === "volcano" ? 0.82 : 0.68,
    roughness: 1,
    metalness: 0,
    flatShading: true,
    depthWrite: false,
  });
  const cloudCount = lowQuality ? 22 : 38;
  const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, cloudCount * 3);
  const dummy = new THREE.Object3D();
  const cloudData: { x: number; y: number; z: number; s: number; phase: number }[] = [];
  let ci = 0;
  for (let i = 0; i < cloudCount; i++) {
    const cx = (Math.random() - 0.5) * 2200;
    const cz = (Math.random() - 0.5) * 2200;
    const cy = 130 + Math.random() * 220;
    const s = 18 + Math.random() * 36;
    for (let j = 0; j < 3; j++) {
      cloudData.push({ x: cx + (j - 1) * s * 0.9, y: cy + Math.random() * 12, z: cz + (j % 2) * s * 0.5, s: s * (0.7 + Math.random() * 0.5), phase: Math.random() * 6 });
      dummy.position.set(cloudData[ci].x, cloudData[ci].y, cloudData[ci].z);
      dummy.scale.set(cloudData[ci].s, cloudData[ci].s * 0.55, cloudData[ci].s);
      dummy.updateMatrix();
      clouds.setMatrixAt(ci, dummy.matrix);
      ci++;
    }
  }
  group.add(clouds);

  // ---- Sun + lens flare ----
  const glowTex = makeGlowTexture("rgba(255,244,214,1)", "rgba(255,170,60,0)");
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: palette.sun, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sun.position.set(420, 320, -900);
  sun.scale.setScalar(280);
  group.add(sun);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: palette.accent, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  flare.position.set(180, 150, -600);
  flare.scale.setScalar(90);
  group.add(flare);

  // ---- Lights ----
  const hemi = new THREE.HemisphereLight(palette.horizon, palette.ground, zone.theme === "city" ? 0.65 : 1.0);
  group.add(hemi);
  const dir = new THREE.DirectionalLight(palette.sun, zone.theme === "city" ? 1.5 : 2.2);
  dir.position.set(280, 380, -320);
  group.add(dir);
  const fill = new THREE.DirectionalLight(palette.accent, 0.35);
  fill.position.set(-300, 100, 260);
  group.add(fill);

  let elapsed = 0;
  const update = (_dt: number, el: number) => {
    elapsed = el;
    // drift clouds
    const d = new THREE.Object3D();
    for (let i = 0; i < cloudData.length; i++) {
      const c = cloudData[i];
      const x = c.x + Math.sin(elapsed * 0.01 + c.phase) * 26;
      d.position.set(x, c.y, c.z);
      d.scale.set(c.s, c.s * 0.55, c.s);
      d.updateMatrix();
      clouds.setMatrixAt(i, d.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
    if (waterMesh) waterMesh.position.y = Math.sin(elapsed * 0.6) * 0.16;
    if (waterBump) { waterBump.offset.x = elapsed * 0.008; waterBump.offset.y = elapsed * 0.006; }
  };

  const dispose = () => {
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const material = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((mm) => mm.dispose());
      else material?.dispose();
    });
  };

  return { group, heightAt, waterY, colliders, update, dispose };
}

export const BOSS_KIND_LABEL: Record<string, string> = {
  cruiser: "Cruiser",
  dreadnought: "Dreadnought",
  fortress: "Fortress",
  carrierJet: "Carrier Jet",
  mothership: "Mothership",
  titan: "Multi-phase Titan",
};

export function bossDefFor(kind: string) {
  return BOSSES[kind] ?? null;
}
