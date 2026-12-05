import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Adds a dark-plum inverted-hull ink outline to any 3D prop or gear mesh.
 */
export function addHull(mesh, scale = 1.03, color = '#2a1612') {
  const hull = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
  );
  hull.scale.setScalar(scale);
  mesh.add(hull);
  return hull;
}

/**
 * Reusable IK & zero-G / action pose helpers for any character built by `engine/stickrig.js`.
 */
export function createRigHelpers(SR, rig) {
  const Lw = (x, y, z) => {
    rig.root.updateMatrixWorld(true);
    return rig.root.localToWorld(V(x, y, z));
  };
  const dirW = (x, y, z) => V(x, y, z).applyQuaternion(rig.root.quaternion).normalize();
  const arm = (s, target, hint) =>
    SR.limb(rig, s + 'Arm', s + 'ForeArm', s + 'Hand', target, hint || dirW((s === 'Left' ? 1 : -1) * 0.7, -0.4, 0.2));
  const leg = (s, target, hint) =>
    SR.limb(rig, s + 'UpLeg', s + 'Leg', s + 'Foot', target, hint || dirW(0, 0.2, 1));
  const headC = () => rig.head.getWorldPosition(new THREE.Vector3());

  function place(pos, rot = [0, 0, 0], scale = 0.84) {
    rig.root.visible = true;
    rig.root.scale.setScalar(scale);
    rig.root.position.set(...pos);
    rig.root.rotation.set(...rot);
    rig.root.updateMatrixWorld(true);
  }

  function poseFloat(t, spread = 1.0) {
    SR.clipAt(rig, 'idle', 0.4);
    const w1 = Math.sin(t * 2.6) * 0.14;
    const w2 = Math.cos(t * 2.1) * 0.14;
    arm('Left', Lw(0.62 * spread, 1.38 + w1, 0.22), dirW(0.8, 0.2, -0.3));
    arm('Right', Lw(-0.62 * spread, 1.34 + w2, 0.22), dirW(-0.8, 0.2, -0.3));
    leg('Left', Lw(0.24 * spread, 0.12 + w2 * 0.6, 0.14), dirW(0.2, 0.2, 1));
    leg('Right', Lw(-0.24 * spread, 0.16 - w1 * 0.6, -0.1), dirW(-0.2, 0.2, 1));
  }

  function poseTumble(t) {
    SR.clipAt(rig, 'idle', 0.4);
    const a = Math.sin(t * 11) * 0.24;
    const b = Math.cos(t * 10) * 0.24;
    arm('Left', Lw(0.75, 1.65 + a, 0.25), dirW(1, 0.3, -0.2));
    arm('Right', Lw(-0.75, 1.65 - a, 0.25), dirW(-1, 0.3, -0.2));
    leg('Left', Lw(0.32, 0.18 + b, 0.25), dirW(0.3, 0.2, 1));
    leg('Right', Lw(-0.32, 0.18 - b, -0.2), dirW(-0.3, 0.2, 1));
  }

  function poseClutchHead(t) {
    SR.clipAt(rig, 'idle', 0.4);
    const shake = Math.sin(t * 24) * 0.025;
    const hc = headC();
    arm('Left', hc.clone().add(dirW(0.38, -0.05 + shake, 0.14)), dirW(0.8, -0.4, 0.4));
    arm('Right', hc.clone().add(dirW(-0.38, -0.05 - shake, 0.14)), dirW(-0.8, -0.4, 0.4));
    leg('Left', Lw(0.22, 0.14, 0.12), dirW(0.2, 0.3, 1));
    leg('Right', Lw(-0.22, 0.18, -0.08), dirW(-0.2, 0.3, 1));
  }

  return { Lw, dirW, arm, leg, headC, place, poseFloat, poseTumble, poseClutchHead };
}
