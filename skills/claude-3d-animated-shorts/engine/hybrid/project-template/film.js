import * as THREE from 'three';
import { bootHybridShort } from '/hybrid/bootstrap.js';
import { StickmanRig } from '/hybrid/stickman.js';
import { createPainterlyTexture } from '/hybrid/textures.js';
import { createGiftBox, createBed } from '/hybrid/props.js';

const SHOTS = [
  { id: 'establish', preset: 'indoor_day', start: 0, end: 4, fromPos: [2.2, 1.8, 3.6], toPos: [1.3, 1.5, 2.8], fromLook: [0, 1, 0], toLook: [0, 1, 0], fov: 44 }
];

const CAPTIONS = [
  { start: 0, end: 2, text: 'Replace with' },
  { start: 2, end: 4, text: 'word-synced captions.' }
];

bootHybridShort({
  duration: 4,
  shots: SHOTS,
  captions: CAPTIONS,
  buildWorld({ scene, characters }) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.2, 8),
      new THREE.MeshStandardMaterial({ map: createPainterlyTexture({ type: 'tile', baseColor: '#e8e4da', accentColor: '#c7c1b4' }) })
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    const bed = createBed();
    bed.position.set(-1.6, 0, -1.0);
    scene.add(bed);

    const gift = createGiftBox();
    gift.position.set(0.8, 0, 0.4);
    scene.add(gift);

    const hero = new StickmanRig({ bodyColor: '#e67e22', shadowColor: '#ba5d0f', hat: 'cap' });
    scene.add(hero.root);
    characters.push(hero);
    return { hero, gift };
  },
  onUpdate(t, { world }) {
    world.hero.setPose({ mood: 'smirk', mouth: Math.sin(t * 16) > 0 ? 'talk' : 'closed' });
  }
});
