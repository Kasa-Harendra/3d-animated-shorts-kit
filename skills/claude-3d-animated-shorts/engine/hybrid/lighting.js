import * as THREE from 'three';

const PRESETS = {
  indoor_day: {
    skyColor: 0x9ec5ff,
    groundColor: 0x2c3347,
    hemiIntensity: 0.95,
    keyColor: 0xfff1d6,
    keyIntensity: 2.3,
    keyPos: [6.5, 9.0, 4.5],
    fogColor: 0x1a2234,
    fogDensity: 0.016
  },
  indoor_night: {
    skyColor: 0x4b6cb7,
    groundColor: 0x151926,
    hemiIntensity: 0.55,
    keyColor: 0x8fb8ff,
    keyIntensity: 1.05,
    keyPos: [5.5, 8.5, 4.0],
    fogColor: 0x0d1220,
    fogDensity: 0.024
  },
  diorama: {
    skyColor: 0xb7dcff,
    groundColor: 0x3b2d26,
    hemiIntensity: 1.15,
    keyColor: 0xfff5e0,
    keyIntensity: 2.2,
    keyPos: [8.0, 14.0, 10.0],
    fogColor: 0x89b4e0,
    fogDensity: 0.008
  },
  dramatic_warm: {
    skyColor: 0xffe4b5,
    groundColor: 0x242834,
    hemiIntensity: 0.95,
    keyColor: 0xffdf9e,
    keyIntensity: 2.1,
    keyPos: [3.5, 7.5, 5.5],
    fogColor: 0x191d28,
    fogDensity: 0.015
  },
  exterior_day: {
    skyColor: 0x9fd4ff,
    groundColor: 0x464854,
    hemiIntensity: 1.25,
    keyColor: 0xfff4dc,
    keyIntensity: 2.6,
    keyPos: [10.0, 14.0, 7.0],
    fogColor: 0x9ec8eb,
    fogDensity: 0.007
  },
  space: {
    skyColor: 0x7aa2f7,
    groundColor: 0x0f121d,
    hemiIntensity: 0.65,
    keyColor: 0xffffff,
    keyIntensity: 2.8,
    keyPos: [12.0, 10.0, 8.0],
    fogColor: 0x05070e,
    fogDensity: 0.003
  }
};

export function createLightingRig(scene) {
  const hemi = new THREE.HemisphereLight(0x9ec5ff, 0x2c3347, 0.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1d6, 2.3);
  key.position.set(6.5, 9.0, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 42;
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -12;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  const fog = new THREE.FogExp2(0x1a2234, 0.016);
  scene.fog = fog;

  let currentPreset = '';

  function applyPreset(name) {
    if (name === currentPreset) return;
    const p = PRESETS[name] || PRESETS.indoor_day;
    currentPreset = name;
    hemi.color.setHex(p.skyColor);
    hemi.groundColor.setHex(p.groundColor);
    hemi.intensity = p.hemiIntensity;
    key.color.setHex(p.keyColor);
    key.intensity = p.keyIntensity;
    key.position.set(p.keyPos[0], p.keyPos[1], p.keyPos[2]);
    fog.color.setHex(p.fogColor);
    fog.density = p.fogDensity;
  }

  applyPreset('indoor_day');
  return { hemi, key, applyPreset };
}

export function createVolumetricShaft({
  topRadius = 0.35,
  bottomRadius = 1.65,
  height = 6.2,
  color = 0xfff0c8,
  opacity = 0.14
} = {}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 24, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  return new THREE.Mesh(geo, mat);
}
