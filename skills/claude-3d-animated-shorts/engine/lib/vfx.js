import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Centers and uniformly scales a loaded GLTF/GLB object so its largest half-extent equals `targetRadius`.
 */
export function normalizeModel(obj, targetRadius = 1) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const s = (targetRadius * 2) / maxDim;
  obj.scale.multiplyScalar(s);
  obj.position.sub(center.multiplyScalar(s));
  const holder = new THREE.Group();
  holder.add(obj);
  return holder;
}

/**
 * Clears emissiveMap/emissive on imported Sketchfab globes so directional terminator shadows render cleanly.
 */
export function stripEmissive(root) {
  root.traverse((c) => {
    if (c.isMesh && c.material) {
      if (!c.material.map && c.material.emissiveMap) {
        c.material.map = c.material.emissiveMap;
      }
      c.material.emissive.setHex(0x000000);
      c.material.emissiveMap = null;
      c.material.emissiveIntensity = 0;
      c.material.needsUpdate = true;
    }
  });
}

/**
 * Creates a deterministic 3D starfield Points object.
 */
export function createStarfield({ count = 1800, minR = 45, maxR = 130, size = 0.26, seed = 77 } = {}) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const rand = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const r = minR + rand() * (maxR - minR);
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const tint = 0.72 + rand() * 0.28;
    col[i * 3] = tint;
    col[i * 3 + 1] = tint * (0.94 + rand() * 0.06);
    col[i * 3 + 2] = 0.85 + rand() * 0.15;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: 0.92 })
  );
}

/**
 * Creates a branched HDR glowing 3D lightning bolt using TubeGeometry.
 */
export function createLightningBolt({ seed = 11, color = '#d49eff', radius = 0.05 } = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(3.2),
    toneMapped: false
  });

  const makeBranch = (pts, rad) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    const geo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 3), rad, 6, false);
    group.add(new THREE.Mesh(geo, mat));
  };

  const mainPts = [];
  let x = (rand() - 0.5) * 2.5;
  let y = 7.5;
  let z = (rand() - 0.5) * 2.0 - 2.0;
  for (let i = 0; i <= 10; i++) {
    mainPts.push(new THREE.Vector3(x, y, z));
    if (i === 4 || i === 7) {
      const bPts = [new THREE.Vector3(x, y, z)];
      let bx = x;
      let by = y;
      let bz = z;
      const dir = rand() > 0.5 ? 1 : -1;
      for (let j = 0; j < 4; j++) {
        bx += dir * (0.4 + rand() * 0.7);
        by -= 0.75 + rand() * 0.5;
        bz += (rand() - 0.5) * 0.6;
        bPts.push(new THREE.Vector3(bx, by, bz));
      }
      makeBranch(bPts, radius * 0.5);
    }
    x += (rand() - 0.5) * 1.4;
    y -= 1.45;
    z += (rand() - 0.5) * 0.8;
  }
  makeBranch(mainPts, radius);
  return group;
}

/**
 * Deterministic instanced ember / spark particle system supporting rising & radial-burst modes.
 */
export function createInstancedEmbers(scene, { count = 130, color = '#ff8a2b', size = 0.055, seed = 420 } = {}) {
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(2.6),
    toneMapped: false
  });
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(size, 0), mat, count);
  scene.add(mesh);

  const rand = mulberry32(seed);
  const seeds = Array.from({ length: count }, () => {
    const ang = rand() * Math.PI * 2;
    const rad = 0.25 + rand() * 2.2;
    return {
      ang,
      rad,
      y0: (rand() - 0.5) * 4.5,
      vy: 1.1 + rand() * 2.4,
      vx: Math.cos(ang) * (0.9 + rand() * 2.4),
      vz: Math.sin(ang) * (0.9 + rand() * 2.4),
      scale: 0.45 + rand() * 1.15,
      spin: (rand() - 0.5) * 8
    };
  });

  const dummy = new THREE.Object3D();

  function update(t, { mode = 'rise', tBurst = 0, center = [0, 0, 0] } = {}) {
    mesh.visible = true;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      if (mode === 'rise') {
        const y = (((s.y0 + t * s.vy + 4) % 8) + 8) % 8 - 4;
        const a = s.ang + t * 0.8;
        dummy.position.set(center[0] + Math.cos(a) * s.rad, center[1] + y, center[2] + Math.sin(a) * s.rad);
        dummy.scale.setScalar(s.scale);
      } else {
        const dt = Math.max(0, t - tBurst);
        const fade = Math.max(0, 1 - dt / 3.8);
        dummy.position.set(
          center[0] + s.vx * dt * 1.4,
          center[1] + s.vy * dt * 0.65 - 0.5 * dt * dt,
          center[2] + s.vz * dt * 1.4
        );
        dummy.scale.setScalar(s.scale * fade * 1.45);
      }
      dummy.rotation.set(t * s.spin, t * s.spin * 0.7, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, update };
}
