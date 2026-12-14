import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildAircraft, type Silhouette } from "@/game/models";

interface Props {
  silhouette: Silhouette;
  paint: { primary: number; accent: number; glow: number };
  className?: string;
  scale?: number;
}

/** Lightweight rotatable 3D aircraft viewer used in the hangar and loadout cards. */
export default function AircraftPreview({ silhouette, paint, className, scale = 1 }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ rotY: 0.6, rotX: 0.12, zoom: 1, dragging: false, lastX: 0, lastY: 0, auto: true });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    camera.position.set(0, 2.4, 12);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";

    const hemi = new THREE.HemisphereLight(0xbcd8ff, 0x0a1018, 1.5);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d8, 3.2);
    key.position.set(6, 9, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(paint.glow, 2.4);
    rim.position.set(-8, 4, -6);
    scene.add(rim);
    const fill = new THREE.PointLight(paint.accent, 28, 26);
    fill.position.set(3, 1.5, 5);
    scene.add(fill);

    // stage
    const stage = new THREE.Group();
    scene.add(stage);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.9, 0.22, 56),
      new THREE.MeshStandardMaterial({ color: 0x0d1725, metalness: 0.85, roughness: 0.35 }),
    );
    disc.position.y = -2.05;
    stage.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.9, 0.035, 6, 90),
      new THREE.MeshBasicMaterial({ color: paint.accent, transparent: true, opacity: 0.75 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.92;
    stage.add(ring);
    const grid = new THREE.GridHelper(24, 24, paint.accent, 0x1d2d42);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.3;
    grid.position.y = -2.1;
    stage.add(grid);

    const jet = buildAircraft(silhouette, paint);
    jet.scale.setScalar(1.05 * scale);
    jet.position.y = 0.2;
    stage.add(jet);
    // engine bloom
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const gctx = glowCanvas.getContext("2d")!;
    const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(120,220,255,0.5)");
    grad.addColorStop(1, "rgba(80,180,255,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 64, 64);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas), color: paint.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    glow.position.set(0, 0.2, 4.2);
    glow.scale.setScalar(3.2);
    stage.add(glow);

    const onResize = () => {
      const w = mount.clientWidth || 400;
      const h = mount.clientHeight || 300;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    const st = stateRef.current;
    const onPointerDown = (e: PointerEvent) => {
      st.dragging = true;
      st.auto = false;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!st.dragging) return;
      st.rotY += (e.clientX - st.lastX) * 0.008;
      st.rotX = Math.max(-0.7, Math.min(0.9, st.rotX + (e.clientY - st.lastY) * 0.005));
      st.lastX = e.clientX;
      st.lastY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      st.dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      st.zoom = Math.max(0.6, Math.min(1.5, st.zoom - e.deltaY * 0.0012));
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    let raf = 0;
    let t = 0;
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      t += 0.016;
      if (st.auto) st.rotY += 0.0042;
      jet.rotation.y = st.rotY;
      jet.rotation.x = st.rotX + Math.sin(t * 0.7) * 0.02;
      jet.position.y = 0.25 + Math.sin(t * 1.1) * 0.09;
      ring.rotation.z = t * 0.22;
      camera.position.set(0, 2.6 + st.rotX * 1.5, 12 * st.zoom);
      camera.lookAt(0, 0.2, 0);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const material = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((mm) => mm.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silhouette, paint.primary, paint.accent, paint.glow, scale]);

  return <div ref={mountRef} className={className} aria-label="3D aircraft preview" />;
}
