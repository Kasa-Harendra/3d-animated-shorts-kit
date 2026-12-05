import * as THREE from 'three';

export class DeterministicFX {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.bursts = [];
  }

  addBurst({
    startTime,
    duration = 1.6,
    origin = [0, 0, 0],
    count = 18,
    kind = 'debris',
    seed = 1
  }) {
    const items = [];
    const geo =
      kind === 'cash'
        ? new THREE.PlaneGeometry(0.24, 0.12)
        : kind === 'sparkle'
        ? new THREE.OctahedronGeometry(0.05, 0)
        : new THREE.DodecahedronGeometry(0.065, 0);

    const mat =
      kind === 'cash'
        ? new THREE.MeshStandardMaterial({ color: 0x52b788, side: THREE.DoubleSide, roughness: 0.7 })
        : kind === 'sparkle'
        ? new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
        : new THREE.MeshStandardMaterial({ color: 0x7c6f64, roughness: 0.9 });

    let s = seed >>> 0;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    const burstGroup = new THREE.Group();
    this.group.add(burstGroup);

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = kind !== 'sparkle';
      burstGroup.add(mesh);
      const angle = rand() * Math.PI * 2;
      const speed = (kind === 'cash' ? 1.4 : 2.2) + rand() * 2.2;
      items.push({
        mesh,
        vx: Math.cos(angle) * speed * 0.75,
        vy: (kind === 'cash' ? 2.4 : 3.2) + rand() * 2.4,
        vz: Math.sin(angle) * speed * 0.75,
        rx: (rand() - 0.5) * 9,
        ry: (rand() - 0.5) * 9,
        scale: 0.7 + rand() * 0.7
      });
    }

    this.bursts.push({
      startTime,
      duration,
      origin: new THREE.Vector3(...origin),
      kind,
      group: burstGroup,
      items
    });
  }

  update(t) {
    for (const b of this.bursts) {
      const dt = t - b.startTime;
      if (dt < 0 || dt > b.duration) {
        b.group.visible = false;
        continue;
      }
      b.group.visible = true;
      const g = b.kind === 'cash' ? -3.2 : -9.8;
      const fade = 1 - Math.max(0, (dt - b.duration * 0.65) / (b.duration * 0.35));
      for (const it of b.items) {
        it.mesh.position.set(
          b.origin.x + it.vx * dt,
          Math.max(0.03, b.origin.y + it.vy * dt + 0.5 * g * dt * dt),
          b.origin.z + it.vz * dt
        );
        it.mesh.rotation.set(it.rx * dt, it.ry * dt, it.rx * dt * 0.5);
        it.mesh.scale.setScalar(it.scale * fade);
      }
    }
  }
}
