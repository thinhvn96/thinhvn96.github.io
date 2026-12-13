import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { labelOf, route, systems } from '../data/systems';
import type { Lang } from '../lib/cv';

export type Theme = 'light' | 'dark';

const looks = {
  light: { ground: '#dfe8f1', service: '#f4f8fc', db: '#f4f8fc', queue: '#f4f8fc', external: '#c9d9e8', outline: '#16457a', pulse: '#e0401b', wire: '#16457a', grid: 0.13 },
  dark: { ground: '#111a2b', service: '#2a3d5e', db: '#3b3470', queue: '#5c3a1c', external: '#1d5260', outline: '#7d9cce', pulse: '#ffb04a', wire: '#33486c', grid: 0.35 },
};

interface Options {
  theme: Theme;
  lang: Lang;
  /** Called when the device cannot keep up, so the page can go back to the static drawings. */
  onSlow?: () => void;
}

/**
 * Draws the miniature systems behind the page. The camera follows the `[data-stop]` sections:
 * a stop named after a system flies to it, any other stop shows all of them.
 * Returns a function that removes everything again.
 */
export function mount(host: HTMLElement, { theme, lang, onSlow }: Options): () => void {
  const look = looks[theme];
  const dark = theme === 'dark';
  const abort = new AbortController();
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ antialias: !dark, alpha: !dark, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'labels';
  host.append(renderer.domElement, labels.domElement);

  const camera = dark ? new THREE.PerspectiveCamera(42, 1, 0.1, 400) : new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
  if (dark) {
    scene.background = new THREE.Color('#080d17');
    scene.fog = new THREE.Fog('#080d17', 26, 70);
    scene.add(new THREE.HemisphereLight('#ffffff', '#101828', 3.2));
    const sun = new THREE.DirectionalLight('#ffffff', 3);
    sun.position.set(-8, 22, 12);
    scene.add(sun);
  }

  const solid = (color: string) => {
    const base = { color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }; // keeps outlines crisp
    return dark ? new THREE.MeshStandardMaterial({ ...base, roughness: 0.4 }) : new THREE.MeshBasicMaterial(base);
  };
  const outline = new THREE.LineBasicMaterial({ color: look.outline });
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, solid(color));
    mesh.position.set(x, y, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), outline));
    parent.add(mesh);
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  const pulses: { mesh: THREE.Mesh; curve: THREE.CurvePath<THREE.Vector3>; offset: number; speed: number }[] = [];
  const pulseGeo = new THREE.SphereGeometry(0.15, 16, 12);
  const pulseMat = new THREE.MeshBasicMaterial({ color: look.pulse });
  if (dark) pulseMat.color.multiplyScalar(2.6); // bright enough to bloom

  const groups = new Map<string, THREE.Group>();
  for (const [id, system] of Object.entries(systems)) {
    const group = new THREE.Group();
    groups.set(id, group);
    group.position.set(system.at[0], 0, system.at[1]);
    scene.add(group);
    add(group, box(11.6, 0.4, 7.4), look.ground, 0, -0.2, 0);

    for (const node of system.nodes) {
      const { kind, x, z } = node;
      if (kind === 'db') for (let i = 0; i < 3; i++) add(group, new THREE.CylinderGeometry(0.72, 0.72, 0.42, 40), look.db, x, 0.23 + i * 0.5, z);
      else if (kind === 'queue') for (let i = 0; i < 4; i++) add(group, box(0.36, 0.95, 1.2), look.queue, x - 0.72 + i * 0.48, 0.5, z);
      else if (kind === 'external') add(group, new THREE.CylinderGeometry(0.8, 0.8, 0.8, 6), look.external, x, 0.41, z);
      else {
        add(group, box(1.4, 1.1, 1.4), look.service, x, 0.56, z);
        add(group, box(0.9, 0.22, 0.9), look.service, x, 1.24, z);
      }
      const el = document.createElement('span');
      el.textContent = labelOf(node, lang);
      el.dataset.system = id;
      const label = new CSS2DObject(el);
      label.position.set(x, 1.95, z);
      group.add(label);
    }

    system.edges.forEach((edge, i) => {
      const corners = route(system, edge).map(([x, z]) => new THREE.Vector3(x, 0.1, z));
      const curve = new THREE.CurvePath<THREE.Vector3>();
      for (let k = 1; k < corners.length; k++) {
        const a = corners[k - 1], b = corners[k];
        curve.add(new THREE.LineCurve3(a, b));
        const wire = new THREE.Mesh(box(Math.abs(b.x - a.x) + 0.1, 0.06, Math.abs(b.z - a.z) + 0.1), solid(look.wire));
        wire.position.copy(a).lerp(b, 0.5).setY(0.04);
        group.add(wire);
      }
      for (const phase of [0, 0.5]) {
        const mesh = new THREE.Mesh(pulseGeo, pulseMat);
        group.add(mesh);
        pulses.push({ mesh, curve, offset: i * 0.37 + phase, speed: 1.5 / curve.getLength() });
      }
    });
  }

  const grid = new THREE.GridHelper(120, 120, look.wire, look.wire);
  grid.position.y = -0.42;
  Object.assign(grid.material, { transparent: true, opacity: look.grid });
  scene.add(grid);

  let composer: EffectComposer | undefined;
  if (dark) {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.65, 0.5, 0.95));
    composer.addPass(new OutputPass());
  }

  // `size` is the world width that must stay visible at a stop.
  interface Stop { target: THREE.Vector3; size: number; turn: number }
  const overview: Stop = { target: new THREE.Vector3(1, 0, 0), size: 34, turn: Math.PI / 4 };
  const turns = [0.45, 0.95, 0.35];
  const stops = new Map<string, Stop>(Object.entries(systems).map(([id, s], i) => [id, {
    target: new THREE.Vector3(s.at[0], 0.4, s.at[1]), size: 14.5, turn: dark ? turns[i % turns.length] : Math.PI / 4,
  }]));
  const now: Stop = { target: overview.target.clone(), size: overview.size, turn: overview.turn };

  let w = 1, h = 1, free = { x: 0, y: 0, w: 1, h: 1 };
  const resize = () => {
    w = host.clientWidth; h = host.clientHeight;
    renderer.setSize(w, h);
    labels.setSize(w, h);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(w, h);
    // The part of the canvas that text leaves free, as fractions. Matches the layout in site.css.
    free = innerWidth < 900 ? { x: 0, y: 0.09, w: 1, h: 0.38 } : { x: 0.4, y: 0.06, w: 0.6, h: 0.9 };
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const covers = [...document.querySelectorAll<HTMLElement>('[data-cover]')];
  let pointerX = 0, sway = 0;
  addEventListener('pointermove', (e) => { pointerX = e.clientX / innerWidth - 0.5; }, { signal: abort.signal, passive: true });

  const place = (ease: number) => {
    const current = sections.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.55) ?? sections[0];
    const id = current.dataset.stop!;
    if (host.dataset.active !== id) {
      host.dataset.active = id;
      for (const el of labels.domElement.querySelectorAll('span')) el.classList.toggle('on', el.dataset.system === id);
    }
    const stop = stops.get(id) ?? overview;
    now.target.lerp(stop.target, ease);
    now.size += (stop.size - now.size) * ease;
    now.turn += (stop.turn - now.turn) * ease;
    // At a system's own stop the others shrink away, or they would end up behind the text.
    for (const [system, group] of groups) {
      const goal = !stops.has(id) || system === id ? 1 : 0.001;
      group.scale.setScalar(group.scale.x + (goal - group.scale.x) * ease);
      group.visible = group.scale.x > 0.01;
    }
    sway += (pointerX * 0.35 - sway) * ease;

    // Fit into the free rectangle, then shift the image so the target is centred in it.
    const span = Math.max(now.size / free.w, ((now.size * 0.72) / free.h) * (w / h));
    const tilt = dark ? 0.52 : Math.atan(1 / Math.SQRT2);
    const angle = now.turn + sway;
    const dir = new THREE.Vector3(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
    if (camera instanceof THREE.OrthographicCamera) {
      camera.left = -span / 2; camera.right = span / 2;
      camera.top = (span / 2) * (h / w); camera.bottom = -camera.top;
      camera.position.copy(now.target).addScaledVector(dir, 60);
    } else {
      camera.aspect = w / h;
      const dist = span / 2 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      camera.position.copy(now.target).addScaledVector(dir, dist);
      if (scene.fog instanceof THREE.Fog) { scene.fog.near = dist * 1.1; scene.fog.far = dist * 2.6; }
    }
    camera.lookAt(now.target);
    camera.setViewOffset(w, h, -(free.x + free.w / 2 - 0.5) * w, -(free.y + free.h / 2 - 0.5) * h, w, h);
  };

  let last = 0, elapsed = 0, frames = 0, slowTime = 0;
  renderer.setAnimationLoop((t) => {
    const gap = last ? t - last : 16;
    last = t;
    // Nothing to draw while an opaque section fills the window.
    if (covers.some((c) => { const r = c.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; })) return;

    // Judge speed over 60 frames, skipping start-up and pauses such as a hidden tab.
    if (onSlow && ++frames > 20 && gap < 1000) {
      slowTime += gap;
      if (frames === 80) {
        if (slowTime / 60 > 50) return onSlow();
        if (slowTime / 60 > 24) { renderer.setPixelRatio(1); resize(); }
      }
    }
    const dt = Math.min(gap / 1000, 0.1);
    elapsed += dt;
    place(frames <= 1 && !host.dataset.active ? 1 : 1 - Math.exp(-dt * 3.2));
    for (const p of pulses) p.mesh.position.copy(p.curve.getPointAt((p.offset + elapsed * p.speed) % 1)!).setY(0.22);
    if (composer) composer.render(); else renderer.render(scene, camera);
    labels.render(scene, camera);
  });

  return () => {
    renderer.setAnimationLoop(null);
    abort.abort();
    observer.disconnect();
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      }
    });
    composer?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    host.replaceChildren();
    delete host.dataset.active;
  };
}
