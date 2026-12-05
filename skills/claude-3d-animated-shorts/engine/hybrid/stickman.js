import * as THREE from 'three';

/**
 * Reusable 2D-styled Stickman Rig in 3D space.
 * Casts real 3D shadows via alpha-tested 2D torso/head plane + 3D noodle limbs.
 */
export class StickmanRig {
  constructor({
    name = 'character',
    bodyColor = '#e67e22',
    shadowColor = '#b95c10',
    hat = 'none', // 'none' | 'cap' | 'headlamp' | 'helmet' | 'beanie'
    glasses = false,
    mustache = false,
    badge = false,
    scale = 1.0,
    billboard = true
  } = {}) {
    this.name = name;
    this.bodyColor = bodyColor;
    this.shadowColor = shadowColor;
    this.hat = hat;
    this.glasses = glasses;
    this.mustache = mustache;
    this.badge = badge;
    this.billboard = billboard;

    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d');

    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;

    const planeMat = new THREE.MeshStandardMaterial({
      map: this.tex,
      transparent: false,
      alphaTest: 0.45,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    this.spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.44), planeMat);
    this.spriteMesh.position.set(0, 1.12, 0);
    this.spriteMesh.castShadow = true;
    this.bodyPivot.add(this.spriteMesh);

    this.limbMat = new THREE.MeshBasicMaterial({ color: 0x101218 });
    this.leftArmMesh = this._createLimbMesh();
    this.rightArmMesh = this._createLimbMesh();
    this.leftLegMesh = this._createLimbMesh();
    this.rightLegMesh = this._createLimbMesh();
    this.bodyPivot.add(this.leftArmMesh, this.rightArmMesh, this.leftLegMesh, this.rightLegMesh);

    const blobGeo = new THREE.SphereGeometry(0.038, 10, 10);
    this.leftHand = new THREE.Mesh(blobGeo, this.limbMat);
    this.rightHand = new THREE.Mesh(blobGeo, this.limbMat);
    this.leftFoot = new THREE.Mesh(blobGeo, this.limbMat);
    this.rightFoot = new THREE.Mesh(blobGeo, this.limbMat);
    [this.leftHand, this.rightHand, this.leftFoot, this.rightFoot].forEach((m) => {
      m.scale.set(1.1, 0.8, 0.8);
      m.castShadow = true;
      this.bodyPivot.add(m);
    });

    this.rightHandMount = new THREE.Group();
    this.rightHand.add(this.rightHandMount);
    this.leftHandMount = new THREE.Group();
    this.leftHand.add(this.leftHandMount);

    this._lastFaceKey = '';
    this.setPose({});
  }

  _createLimbMesh() {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.2, 0.02),
      new THREE.Vector3(0, -0.45, 0)
    );
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.024, 8, false), this.limbMat);
    mesh.castShadow = true;
    return mesh;
  }

  _updateLimb(mesh, handMesh, start, mid, end) {
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(curve, 10, 0.024, 8, false);
    handMesh.position.copy(end);
  }

  setPose({
    mood = 'smirk',
    mouth = 'closed',
    blink = false,
    sweat = false,
    squashX = 1,
    squashY = 1,
    lean = 0,
    leftArm = [-0.42, 0.68, 0.04],
    rightArm = [0.42, 0.68, 0.04],
    leftLeg = [-0.16, 0.03, 0.02],
    rightLeg = [0.16, 0.03, 0.02],
    armBend = 0.08,
    legBend = 0.06
  } = {}) {
    this.bodyPivot.scale.set(squashX, squashY, 1);
    this.bodyPivot.rotation.z = lean;

    this._updateLimb(
      this.leftArmMesh,
      this.leftHand,
      new THREE.Vector3(-0.22, 0.92, 0.01),
      new THREE.Vector3((leftArm[0] - 0.22) * 0.5 - armBend, (leftArm[1] + 0.92) * 0.5, leftArm[2] + 0.04),
      new THREE.Vector3(...leftArm)
    );
    this._updateLimb(
      this.rightArmMesh,
      this.rightHand,
      new THREE.Vector3(0.22, 0.92, 0.01),
      new THREE.Vector3((rightArm[0] + 0.22) * 0.5 + armBend, (rightArm[1] + 0.92) * 0.5, rightArm[2] + 0.04),
      new THREE.Vector3(...rightArm)
    );
    this._updateLimb(
      this.leftLegMesh,
      this.leftFoot,
      new THREE.Vector3(-0.12, 0.54, 0.0),
      new THREE.Vector3((leftLeg[0] - 0.12) * 0.5 - legBend, (leftLeg[1] + 0.54) * 0.5, leftLeg[2] + 0.03),
      new THREE.Vector3(...leftLeg)
    );
    this._updateLimb(
      this.rightLegMesh,
      this.rightFoot,
      new THREE.Vector3(0.12, 0.54, 0.0),
      new THREE.Vector3((rightLeg[0] + 0.12) * 0.5 + legBend, (rightLeg[1] + 0.54) * 0.5, rightLeg[2] + 0.03),
      new THREE.Vector3(...rightLeg)
    );

    const faceKey = `${mood}|${mouth}|${blink}|${sweat}`;
    if (faceKey !== this._lastFaceKey) {
      this._lastFaceKey = faceKey;
      this._redraw2DBody(mood, mouth, blink, sweat);
    }
  }

  _redraw2DBody(mood, mouth, blink, sweat) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Torso
    const tx = W / 2, ty = 435, tw = 112, th = 148;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tx - tw, ty - th, tw * 2, th * 2, 108);
    ctx.fillStyle = this.bodyColor;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = this.shadowColor;
    ctx.fillRect(tx - tw, ty - th, tw * 0.65, th * 2);
    if (this.badge) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(tx + 46, ty - 42, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(tx - tw, ty - th, tw * 2, th * 2, 108);
    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Head
    const hx = W / 2, hy = 215, hr = 122;
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(180, 195, 220, 0.45)';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(hx + 16, hy - 8, hr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Hat
    if (this.hat === 'cap') {
      ctx.fillStyle = '#263248';
      ctx.strokeStyle = '#101218';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.roundRect(hx - 96, hy - 146, 192, 54, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#101218';
      ctx.fillRect(hx - 104, hy - 98, 208, 18);
    } else if (this.hat === 'headlamp') {
      ctx.strokeStyle = '#222630';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(hx - 114, hy - 54);
      ctx.quadraticCurveTo(hx, hy - 74, hx + 114, hy - 54);
      ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.strokeStyle = '#101218';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(hx, hy - 66, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.hat === 'beanie') {
      ctx.fillStyle = '#3b6e8c';
      ctx.strokeStyle = '#101218';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(hx, hy - 32, hr - 2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Eyes
    const eyeY = hy - 10, eyeDX = 42;
    if (this.glasses) {
      ctx.fillStyle = '#161a24';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(hx - 78, eyeY - 22, 66, 44, 12);
      ctx.roundRect(hx + 12, eyeY - 22, 66, 44, 12);
      ctx.fill();
      ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#101218';
      ctx.lineWidth = 8;
      [-eyeDX, eyeDX].forEach((dx) => {
        ctx.beginPath();
        ctx.moveTo(hx + dx - 18, eyeY);
        ctx.lineTo(hx + dx + 18, eyeY);
        ctx.stroke();
      });
    } else if (mood === 'shock') {
      [-eyeDX, eyeDX].forEach((dx) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#101218';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(hx + dx, eyeY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#101218';
        ctx.beginPath();
        ctx.arc(hx + dx, eyeY, 7, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      [-eyeDX, eyeDX].forEach((dx) => {
        ctx.fillStyle = '#101218';
        ctx.beginPath();
        ctx.ellipse(hx + dx, eyeY, 13, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (this.mustache) {
      ctx.fillStyle = '#2a221e';
      ctx.beginPath();
      ctx.ellipse(hx - 24, hy + 42, 28, 12, -0.2, 0, Math.PI * 2);
      ctx.ellipse(hx + 24, hy + 42, 28, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brows
    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const browTilt = mood === 'angry' || mood === 'determined' ? 10 : mood === 'bored' ? 0 : -5;
    ctx.beginPath();
    ctx.moveTo(hx - eyeDX - 22, eyeY - 34 - browTilt);
    ctx.lineTo(hx - eyeDX + 20, eyeY - 34 + browTilt);
    ctx.moveTo(hx + eyeDX - 20, eyeY - 34 + browTilt);
    ctx.lineTo(hx + eyeDX + 22, eyeY - 34 - browTilt);
    ctx.stroke();

    // Mouth
    const my = hy + 56;
    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 8;
    if (mouth === 'closed') {
      ctx.beginPath();
      ctx.moveTo(hx - 24, my);
      ctx.quadraticCurveTo(hx, my + (mood === 'smirk' ? 14 : 2), hx + 28, my - (mood === 'smirk' ? 8 : 0));
      ctx.stroke();
    } else if (mouth === 'talk') {
      ctx.fillStyle = '#101218';
      ctx.beginPath();
      ctx.ellipse(hx, my + 4, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e76f51';
      ctx.beginPath();
      ctx.ellipse(hx, my + 12, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mouth === 'grin' || mouth === 'grit') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(hx - 34, my - 12, 68, 28, 12);
      ctx.fill();
      ctx.stroke();
    } else if (mouth === 'o') {
      ctx.fillStyle = '#101218';
      ctx.beginPath();
      ctx.arc(hx, my + 4, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sweat) {
      ctx.fillStyle = '#72efdd';
      ctx.strokeStyle = '#101218';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx + 84, hy - 58);
      ctx.quadraticCurveTo(hx + 102, hy - 26, hx + 84, hy - 18);
      ctx.quadraticCurveTo(hx + 66, hy - 26, hx + 84, hy - 58);
      ctx.fill();
      ctx.stroke();
    }

    this.tex.needsUpdate = true;
  }

  updateBillboard(camera) {
    if (!this.billboard) return;
    const dx = camera.position.x - this.root.position.x;
    const dz = camera.position.z - this.root.position.z;
    this.root.rotation.y = Math.atan2(dx, dz);
  }
}
