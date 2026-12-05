import * as THREE from 'three';
import { createRenderPipeline, STAGE_WIDTH, STAGE_HEIGHT } from './renderer.js';
import { createLightingRig } from './lighting.js';
import { DeterministicFX } from './particles.js';
import { CameraSequencer } from './cameraSequencer.js';

/**
 * Shared 9:16 short engine bootstrapper.
 * Exposes `window.DUR`, `window.frame(t)`, and `window.ready = true` for `render.cjs`.
 */
export function bootHybridShort({
  duration,
  shots,
  captions = [],
  buildWorld,
  onUpdate,
  background = 0x141b29
}) {
  const params = new URLSearchParams(window.location.search);
  const w = Number(params.get('w')) || STAGE_WIDTH;
  const h = Number(params.get('h')) || STAGE_HEIGHT;
  const headless = params.has('w') || params.has('h') || params.get('clean') === '1';

  const canvas = document.getElementById('stage');
  const captionsEl = document.getElementById('captions');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);

  const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 200);
  const pipeline = createRenderPipeline(canvas, scene, camera, { width: w, height: h });
  const lighting = createLightingRig(scene);
  const fx = new DeterministicFX(scene);
  const sequencer = new CameraSequencer(camera, shots);

  const ctx = { scene, camera, lighting, fx, characters: [] };
  const world = buildWorld(ctx);

  let lastCaption = '';

  function renderAt(t) {
    const clamped = ((t % duration) + duration) % duration;
    const activeShot = sequencer.update(clamped);
    if (activeShot.preset) lighting.applyPreset(activeShot.preset);

    onUpdate(clamped, { ...ctx, world, activeShot });
    fx.update(clamped);

    for (const c of ctx.characters) {
      c.updateBillboard(camera);
    }

    pipeline.render();

    if (captionsEl) {
      let text = '';
      for (const cap of captions) {
        if (clamped >= cap.start && clamped < cap.end) {
          text = cap.text;
          break;
        }
      }
      if (text !== lastCaption) {
        lastCaption = text;
        captionsEl.textContent = text;
      }
    }
  }

  // Headless render.cjs API
  window.DUR = duration;
  window.frame = (t) => {
    renderAt(t);
    return canvas.toDataURL('image/jpeg', 0.92);
  };

  renderAt(0);
  window.ready = true;

  if (!headless) {
    let t = 0;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t = (t + dt) % duration;
      renderAt(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
