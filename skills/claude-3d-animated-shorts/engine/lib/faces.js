import * as THREE from 'three';

const IK = '#2a1612';
const WH = '#fbf7ef';

/**
 * Builds a reusable set of RicksClips-style canvas facial expression textures
 * for any character built by `engine/stickrig.js` (`SR.build`).
 */
export function createFaceSet(SR, { mustache = false } = {}) {
  const EX = 84;

  const ringEyes = (g, pr = 20) => {
    for (const sd of [-1, 1]) {
      g.fillStyle = WH;
      g.strokeStyle = IK;
      g.lineWidth = 20;
      g.beginPath();
      g.ellipse(sd * EX, -6, 68, 82, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = IK;
      g.beginPath();
      g.arc(sd * EX, 2, pr, 0, Math.PI * 2);
      g.fill();
    }
  };

  const dots = (g, px = 0, py = 0, r = 1) => {
    g.fillStyle = IK;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.ellipse(sd * EX + px * 20, py * 20, 26 * r, 32 * r, 0, 0, Math.PI * 2);
      g.fill();
    }
  };

  const lidEyes = (g) => {
    for (const sd of [-1, 1]) {
      g.save();
      g.beginPath();
      g.rect(sd * EX - 60, -78, 120, 120);
      g.clip();
      g.fillStyle = IK;
      g.beginPath();
      g.ellipse(sd * EX + 3, -68, 27, 32, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.strokeStyle = IK;
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(sd * EX - 36, -78);
      g.quadraticCurveTo(sd * EX, -84, sd * EX + 38, -76);
      g.stroke();
    }
  };

  const happyEyes = (g) => {
    g.strokeStyle = IK;
    g.lineWidth = 28;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.moveTo(sd * EX - 50, 10);
      g.quadraticCurveTo(sd * EX, -52, sd * EX + 50, 10);
      g.stroke();
    }
  };

  const squintEyes = (g) => {
    g.strokeStyle = IK;
    g.lineWidth = 28;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.moveTo(sd * EX - 52, 6);
      g.lineTo(sd * EX + 52, 0);
      g.stroke();
    }
  };

  const brows = (g, tilt = 0, y = -114, lw = 32) => {
    g.strokeStyle = IK;
    g.lineWidth = lw;
    g.lineCap = 'round';
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.moveTo(sd * 120, y + tilt * 34);
      g.quadraticCurveTo(sd * 196, y - 16, sd * 265, y - tilt * 34);
      g.stroke();
    }
  };

  const mSmile = (g, w = 76, y = 175, d = 0.55) => {
    g.strokeStyle = IK;
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(-w, y);
    g.quadraticCurveTo(0, y + w * d * 2, w, y);
    g.stroke();
  };

  const mFlat = (g, w = 48, y = 205) => {
    g.strokeStyle = IK;
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(-w, y);
    g.quadraticCurveTo(0, y - 8, w, y);
    g.stroke();
  };

  const mFrown = (g, w = 58, y = 215) => {
    g.strokeStyle = IK;
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(-w, y);
    g.quadraticCurveTo(0, y - 48, w, y);
    g.stroke();
  };

  const mOpen = (g, w = 72, h = 92, y = 168, tongue = true) => {
    g.fillStyle = '#4a1214';
    g.strokeStyle = IK;
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(-w, y - 8);
    g.quadraticCurveTo(0, y - 22, w, y - 8);
    g.quadraticCurveTo(w * 0.85, y + h, 0, y + h);
    g.quadraticCurveTo(-w * 0.85, y + h, -w, y - 8);
    g.fill();
    g.stroke();
    if (tongue) {
      g.save();
      g.clip();
      g.fillStyle = '#e84a4a';
      g.beginPath();
      g.ellipse(0, y + h, w * 0.55, h * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  };

  const mGrit = (g, w = 76, h = 62, y = 172) => {
    g.fillStyle = '#ffffff';
    g.strokeStyle = IK;
    g.lineWidth = 16;
    g.beginPath();
    g.roundRect(-w, y, w * 2, h, 24);
    g.fill();
    g.stroke();
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-w + 10, y + h * 0.5);
    g.lineTo(w - 10, y + h * 0.5);
    g.stroke();
  };

  const mWavy = (g, y = 210) => {
    g.strokeStyle = IK;
    g.lineWidth = 22;
    g.beginPath();
    for (let i = 0; i <= 6; i++) {
      g.lineTo(-72 + i * 24, y + (i % 2 ? -14 : 14));
    }
    g.stroke();
  };

  const sweat = (g) => {
    g.fillStyle = '#6cc3ff';
    g.strokeStyle = IK;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(310, -200);
    g.quadraticCurveTo(352, -110, 310, -95);
    g.quadraticCurveTo(268, -110, 310, -200);
    g.fill();
    g.stroke();
  };

  const drawMustache = (g) => {
    g.fillStyle = IK;
    g.beginPath();
    g.moveTo(-10, 145);
    g.quadraticCurveTo(-88, 136, -125, 208);
    g.quadraticCurveTo(-78, 170, -10, 176);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(10, 145);
    g.quadraticCurveTo(88, 136, 125, 208);
    g.quadraticCurveTo(78, 170, 10, 176);
    g.closePath();
    g.fill();
  };

  const defs = {
    calm: (g) => { lidEyes(g); mFrown(g, 28, 120); },
    happy: (g) => { dots(g, 0, -0.1, 1.0); brows(g, -0.2, -110, 28); mSmile(g); },
    worry: (g) => { dots(g, 0, 0.05, 0.95); brows(g, -0.45, -110, 30); mFrown(g); },
    shock: (g) => { ringEyes(g, 20); brows(g, -0.58, -150, 30); mOpen(g); },
    pale: (g) => { ringEyes(g, 18); brows(g, -0.55, -150, 30); mWavy(g); sweat(g); },
    grit: (g) => { ringEyes(g, 19); brows(g, 0.55, -128, 32); mGrit(g); },
    talk: (g) => { dots(g); brows(g, 0.05); mOpen(g, 52, 62, 185, false); },
    serious: (g) => { lidEyes(g); brows(g, 0.45, -88); mFlat(g); },
    smug: (g) => {
      lidEyes(g);
      brows(g, 0.2, -86);
      g.strokeStyle = IK;
      g.lineWidth = 24;
      g.beginPath();
      g.moveTo(-55, 195);
      g.quadraticCurveTo(10, 228, 72, 172);
      g.stroke();
    },
    laugh: (g) => { happyEyes(g); brows(g, -0.25, -120, 32); mOpen(g, 84, 96, 162, true); },
    squint: (g) => { squintEyes(g); brows(g, 0.4, -76); mFrown(g); }
  };

  const textures = {};
  for (const [k, fn] of Object.entries(defs)) {
    textures[k] = SR.faceTex((g) => {
      g.translate(0, -22);
      g.scale(1.36, 1.18);
      fn(g);
      if (mustache) drawMustache(g);
    }, false, true);
  }

  function setFace(rig, mood) {
    const tex = textures[mood] || textures.calm;
    if (rig.faceMesh.material.map !== tex) {
      rig.faceMesh.material.map = tex;
      rig.faceMesh.material.needsUpdate = true;
    }
  }

  return { textures, setFace };
}

/**
 * Generates a spiderweb glass crack CanvasTexture for helmet visors, screens, or windows.
 */
export function createVisorCrackTexture({ impactX = 370, impactY = 410 } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 1024);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const rays = [
    [0.0, 260], [0.48, 220], [1.05, 290], [1.62, 240],
    [2.18, 270], [2.75, 210], [3.35, 250], [4.05, 230],
    [4.75, 265], [5.48, 240]
  ];

  for (const [pass, col, lw] of [[0, 'rgba(20, 28, 40, 0.6)', 10], [1, 'rgba(255, 255, 255, 0.96)', 4.5]]) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    for (const [ang, len] of rays) {
      g.beginPath();
      g.moveTo(impactX, impactY);
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const d = (len / steps) * s;
        const jit = Math.sin(ang * 11 + s * 4.3) * 18;
        g.lineTo(
          impactX + Math.cos(ang) * d + Math.cos(ang + 1.57) * jit,
          impactY + Math.sin(ang) * d + Math.sin(ang + 1.57) * jit
        );
      }
      g.stroke();
    }
    g.lineWidth = pass === 0 ? 7 : 3;
    for (const rRing of [52, 112, 182]) {
      g.beginPath();
      for (let i = 0; i <= rays.length; i++) {
        const [ang] = rays[i % rays.length];
        const rr = rRing + Math.sin(ang * 3.1) * 10;
        const px = impactX + Math.cos(ang) * rr;
        const py = impactY + Math.sin(ang) * rr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
