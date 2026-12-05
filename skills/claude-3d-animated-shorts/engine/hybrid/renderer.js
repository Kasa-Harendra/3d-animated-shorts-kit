import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 1920;

/**
 * WebGLRenderer + EffectComposer pipeline tuned for the
 * high-contrast painterly 3D + 2D stickman aesthetic.
 */
export function createRenderPipeline(canvas, scene, camera, { width = STAGE_WIDTH, height = STAGE_HEIGHT } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.34,
    0.42,
    0.86
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  function resize(w, h) {
    const rw = Math.max(1, Math.floor(w));
    const rh = Math.max(1, Math.floor(h));
    renderer.setSize(rw, rh, false);
    composer.setSize(rw, rh);
    bloomPass.resolution.set(rw, rh);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
  }

  return {
    renderer,
    composer,
    bloomPass,
    resize,
    render() {
      composer.render();
    }
  };
}

/**
 * Adds an inverted-hull ink outline around a 3D mesh so props
 * harmonize with 2D stickman linework.
 */
export function addInkOutline(mesh, scale = 1.03, color = 0x10131a) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}
