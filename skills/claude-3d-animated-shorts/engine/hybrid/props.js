import * as THREE from 'three';
import { createPainterlyTexture, createScreenTexture } from './textures.js';
import { addInkOutline } from './renderer.js';

/**
 * Rich, multi-part real-world 3D prop builders.
 * Rule: Never use bare geometric primitives as finished props.
 */

export function createGiftBox({
  color = '#d62828',
  accentColor = '#f77f00',
  ribbonColor = 0xffd166,
  size = 0.52
} = {}) {
  const g = new THREE.Group();
  const wrapTex = createPainterlyTexture({ type: 'gift_wrap', baseColor: color, accentColor, seed: 71 });
  const wrapMat = new THREE.MeshStandardMaterial({ map: wrapTex, roughness: 0.55 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.3, metalness: 0.15 });

  // Main wrapped box body
  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.78, size), wrapMat);
  body.position.y = size * 0.39;
  body.castShadow = true;
  body.receiveShadow = true;
  addInkOutline(body, 1.03);
  g.add(body);

  // Separate slightly larger overhanging lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.06, size * 0.18, size * 1.06), wrapMat);
  lid.position.y = size * 0.78;
  lid.castShadow = true;
  addInkOutline(lid, 1.03);
  g.add(lid);

  // Criss-cross satin ribbon bands
  const bandW = size * 0.16;
  const band1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.08, size * 0.89, bandW), ribbonMat);
  band1.position.y = size * 0.445;
  const band2 = new THREE.Mesh(new THREE.BoxGeometry(bandW, size * 0.89, size * 1.08), ribbonMat);
  band2.position.y = size * 0.445;
  g.add(band1, band2);

  // 4-loop sculpted bow on top + knot + tails
  const bowCenterY = size * 0.91;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.08, 12, 12), ribbonMat);
  knot.position.y = bowCenterY;
  g.add(knot);

  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(size * 0.12, size * 0.032, 10, 20), ribbonMat);
    loop.position.y = bowCenterY + size * 0.04;
    loop.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    loop.rotation.x = Math.PI / 3;
    loop.position.x = Math.cos(loop.rotation.y) * size * 0.09;
    loop.position.z = Math.sin(loop.rotation.y) * size * 0.09;
    loop.castShadow = true;
    g.add(loop);
  }

  // Hanging gift tag
  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.22, size * 0.13, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.8 })
  );
  tag.position.set(size * 0.26, bowCenterY - 0.03, size * 0.18);
  tag.rotation.set(0.2, 0.5, -0.35);
  g.add(tag);

  return g;
}

export function createLunchbox({ color = 0xff6b9d, width = 0.48, height = 0.34, depth = 0.3 } = {}) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.35 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.72, depth), bodyMat);
  base.position.y = height * 0.36;
  base.castShadow = true;
  addInkOutline(base, 1.04);
  g.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(width * 1.03, height * 0.28, depth * 1.03), bodyMat);
  lid.position.y = height * 0.84;
  lid.castShadow = true;
  addInkOutline(lid, 1.04);
  g.add(lid);

  // Metal seam & front clasps
  const seam = new THREE.Mesh(new THREE.BoxGeometry(width * 1.04, 0.018, depth * 1.04), trimMat);
  seam.position.y = height * 0.71;
  g.add(seam);

  for (const dx of [-width * 0.28, width * 0.28]) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.065, 0.025), trimMat);
    clasp.position.set(dx, height * 0.72, depth * 0.52);
    g.add(clasp);
  }

  // Arched handle on top
  const handle = new THREE.Mesh(new THREE.TorusGeometry(width * 0.18, 0.018, 8, 16, Math.PI), trimMat);
  handle.position.y = height * 0.98;
  g.add(handle);

  // Front sticker badge
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.42, height * 0.34),
    new THREE.MeshStandardMaterial({ color: 0xfff3b0, roughness: 0.7 })
  );
  sticker.position.set(0, height * 0.38, depth * 0.506);
  g.add(sticker);

  return g;
}

export function createBed({ frameColor = 0x3b4859, mattressColor = 0xf1f5f9, blanketColor = 0x2e5b88 } = {}) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.4, roughness: 0.5 });

  // 4 corner posts + headboard bars
  for (const px of [-0.65, 0.65]) {
    for (const pz of [-1.1, 1.1]) {
      const h = pz < 0 ? 1.15 : 0.78;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 10), frameMat);
      post.position.set(px, h / 2, pz);
      post.castShadow = true;
      g.add(post);
    }
  }
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 0.06), frameMat);
  headboard.position.set(0, 0.9, -1.1);
  headboard.castShadow = true;
  g.add(headboard);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.1, 2.24), frameMat);
  deck.position.set(0, 0.42, 0);
  deck.castShadow = true;
  g.add(deck);

  // Mattress
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.2, 2.14),
    new THREE.MeshStandardMaterial({ color: mattressColor, roughness: 0.9 })
  );
  mattress.position.set(0, 0.57, 0);
  mattress.castShadow = true;
  addInkOutline(mattress, 1.025);
  g.add(mattress);

  // Folded blanket covering lower 70%
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.16, 1.48),
    new THREE.MeshStandardMaterial({ color: blanketColor, roughness: 0.88 })
  );
  blanket.position.set(0, 0.61, 0.34);
  blanket.castShadow = true;
  addInkOutline(blanket, 1.025);
  g.add(blanket);

  // Plump pillow
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.14, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );
  pillow.position.set(0, 0.72, -0.78);
  pillow.rotation.x = 0.14;
  pillow.castShadow = true;
  addInkOutline(pillow, 1.04);
  g.add(pillow);

  return g;
}

export function createBankVaultDoor({ radius = 1.75 } = {}) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    map: createPainterlyTexture({ type: 'vault_metal', baseColor: '#d9a441', accentColor: '#b58024', seed: 19 }),
    roughness: 0.35,
    metalness: 0.6
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.7, roughness: 0.3 });

  // Outer stepped frame
  const frame = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.05, 0.16, 12, 36), steelMat);
  frame.castShadow = true;
  g.add(frame);

  // Main door disc
  const door = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.32, 32), goldMat);
  door.rotation.x = Math.PI / 2;
  door.castShadow = true;
  addInkOutline(door, 1.02);
  g.add(door);

  // Side hinge assembly
  for (const dy of [-0.65, 0.65]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 12), steelMat);
    hinge.position.set(-radius * 1.04, dy, 0.12);
    g.add(hinge);
  }

  // 6-spoke locking wheel
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 0, 0.24);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.34, 0.065, 10, 24), steelMat);
  wheelGroup.add(rim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, radius * 0.68, 8), steelMat);
    spoke.rotation.z = (i * Math.PI) / 3;
    wheelGroup.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), steelMat);
  hub.rotation.x = Math.PI / 2;
  wheelGroup.add(hub);
  g.add(wheelGroup);
  g.userData.wheel = wheelGroup;

  return g;
}

export function createSecurityMonitor({ title = 'CAM 24', subtitle = 'LIVE FEED', accent = '#4cc9f0' } = {}) {
  const g = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x1e2533, roughness: 0.6 });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 0.18), housingMat);
  housing.castShadow = true;
  addInkOutline(housing, 1.025);
  g.add(housing);

  const screenTex = createScreenTexture(title, subtitle, accent);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.9,
    roughness: 0.25
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.66), screenMat);
  screen.position.z = 0.095;
  g.add(screen);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x52b788 })
  );
  led.position.set(1.38, -0.84, 0.095);
  g.add(led);

  g.userData.screenMat = screenMat;
  return g;
}

export function createShovel() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createPainterlyTexture({ type: 'wood', baseColor: '#9c663b', accentColor: '#734826', seed: 55 }),
    roughness: 0.85
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa5b4, metalness: 0.55, roughness: 0.4 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), woodMat);
  shaft.position.y = 0.12;
  g.add(shaft);

  // D-grip handle
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 14), woodMat);
  grip.position.y = 0.58;
  g.add(grip);

  // Metal ferrule collar
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.12, 8), metalMat);
  ferrule.position.y = -0.28;
  g.add(ferrule);

  // Spade blade
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.025), metalMat);
  blade.position.set(0, -0.44, 0.01);
  blade.rotation.x = 0.12;
  addInkOutline(blade, 1.06);
  g.add(blade);

  return g;
}

export function createCashStack() {
  const g = new THREE.Group();
  const bills = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.75 })
  );
  addInkOutline(bills, 1.06);
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.086, 0.136),
    new THREE.MeshStandardMaterial({ color: 0xfff3b0, roughness: 0.7 })
  );
  g.add(bills, strap);
  return g;
}

export function createCoffeeMug({ color = 0xe63946 } = {}) {
  const g = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.15, 14), mugMat);
  cup.position.y = 0.075;
  addInkOutline(cup, 1.06);
  g.add(cup);

  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 14),
    new THREE.MeshStandardMaterial({ color: 0x2b1810, roughness: 0.2 })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.151;
  g.add(coffee);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 12, Math.PI), mugMat);
  handle.position.set(0.072, 0.078, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(handle);

  return g;
}
