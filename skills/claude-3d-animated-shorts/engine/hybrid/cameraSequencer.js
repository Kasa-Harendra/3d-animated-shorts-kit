import * as THREE from 'three';

export function easeInOutCubic(x) {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(x) {
  const t = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - t, 3);
}

export class CameraSequencer {
  constructor(camera, shots) {
    this.camera = camera;
    this.shots = shots;
    this._posA = new THREE.Vector3();
    this._posB = new THREE.Vector3();
    this._lookA = new THREE.Vector3();
    this._lookB = new THREE.Vector3();
  }

  update(t) {
    let active = this.shots[this.shots.length - 1];
    for (const s of this.shots) {
      if (t >= s.start && t < s.end) {
        active = s;
        break;
      }
    }

    const dur = Math.max(0.001, active.end - active.start);
    const rawU = (t - active.start) / dur;
    const u = (active.ease === 'out' ? easeOutCubic : easeInOutCubic)(rawU);

    this._posA.set(...active.fromPos);
    this._posB.set(...(active.toPos || active.fromPos));
    this._lookA.set(...active.fromLook);
    this._lookB.set(...(active.toLook || active.fromLook));

    this.camera.position.lerpVectors(this._posA, this._posB, u);
    const drift = active.drift ?? 0.03;
    if (drift > 0) {
      this.camera.position.x += Math.sin(t * 1.9) * drift;
      this.camera.position.y += Math.cos(t * 1.4) * drift * 0.6;
    }

    const lookTarget = new THREE.Vector3().lerpVectors(this._lookA, this._lookB, u);
    this.camera.lookAt(lookTarget);

    const targetFov = active.fov ?? 44;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
    return active;
  }
}
