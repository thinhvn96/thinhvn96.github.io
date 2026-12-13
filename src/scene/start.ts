// Decides whether to load the 3D scene. Without it the page shows the static drawings.
import type { Lang } from '../lib/cv';
import type { Theme } from './scene';

const host = document.getElementById('scene');
const root = document.documentElement;
const forced = new URLSearchParams(location.search).has('3d'); // for testing on slow machines

function capable() {
  if (forced) return true;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2 || nav.hardwareConcurrency <= 2) return false;
  return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
}

if (host && capable()) {
  const load = async () => {
    const { mount } = await import('./scene');
    let unmount: (() => void) | undefined;
    const stop = () => {
      unmount?.();
      unmount = undefined;
      delete root.dataset.scene;
    };
    const start = () => {
      stop();
      unmount = mount(host, {
        theme: root.dataset.theme as Theme,
        lang: root.lang as Lang,
        onSlow: forced ? undefined : () => { observer.disconnect(); stop(); },
      });
      root.dataset.scene = 'on';
    };
    const observer = new MutationObserver(start);
    observer.observe(root, { attributeFilter: ['data-theme'] });
    start();
  };
  const run = () => load().catch((error) => { delete root.dataset.scene; console.warn('3D scene unavailable', error); });
  if (document.readyState === 'complete') run();
  else addEventListener('load', run, { once: true });
}
