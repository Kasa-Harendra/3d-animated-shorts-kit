import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const texCache = new Map();

export function createPainterlyTexture({
  type = 'cinderblock',
  baseColor = '#d8d2c5',
  accentColor = '#b7b0a0',
  size = 512,
  repeatX = 1,
  repeatY = 1,
  seed = 42
} = {}) {
  const key = `${type}|${baseColor}|${accentColor}|${size}|${repeatX}|${repeatY}|${seed}`;
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 14 + rand() * 44;
    const h = 5 + rand() * 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.6);
    ctx.fillStyle = rand() > 0.5 ? accentColor : '#ffffff';
    ctx.globalAlpha = 0.04 + rand() * 0.07;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  if (type === 'cinderblock' || type === 'brick') {
    const rows = type === 'brick' ? 12 : 8;
    const cols = type === 'brick' ? 6 : 4;
    const rh = size / rows;
    const cw = size / cols;
    ctx.strokeStyle = 'rgba(20, 24, 34, 0.36)';
    ctx.lineWidth = type === 'brick' ? 2.5 : 3.5;

    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      const offset = r % 2 === 1 ? cw * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();
      }
    }
  } else if (type === 'tile') {
    const n = 4;
    const step = size / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? baseColor : accentColor;
        ctx.fillRect(c * step, r * step, step, step);
        ctx.strokeStyle = 'rgba(15, 18, 26, 0.4)';
        ctx.lineWidth = 3;
        ctx.strokeRect(c * step, r * step, step, step);
      }
    }
  } else if (type === 'wood') {
    ctx.strokeStyle = 'rgba(40, 20, 8, 0.22)';
    ctx.lineWidth = 3;
    for (let y = 0; y < size; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + (rand() - 0.5) * 14, size * 0.7, y + (rand() - 0.5) * 14, size, y);
      ctx.stroke();
    }
  } else if (type === 'gift_wrap') {
    // Festive diagonal stripes + subtle polka dots
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 18;
    for (let i = -size; i < size * 2; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let x = 24; x < size; x += 64) {
      for (let y = 24; y < size; y += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (type === 'soil_strata') {
    const bands = [
      { y: 0.0, h: 0.22, col: '#9e7045' },
      { y: 0.22, h: 0.24, col: '#e2bd78' },
      { y: 0.46, h: 0.24, col: '#c77438' },
      { y: 0.70, h: 0.30, col: '#697282' }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.fillRect(0, b.y * size, size, b.h * size);
      ctx.strokeStyle = '#1b1d24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, b.y * size);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, b.y * size + (rand() - 0.5) * 10);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 85; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 3 + rand() * 8;
      ctx.fillStyle = rand() > 0.4 ? '#efe6d5' : '#4a4f5c';
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.7, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b1d24';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else if (type === 'vault_metal') {
    ctx.strokeStyle = 'rgba(15, 18, 25, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    for (let i = 0; i < 8; i++) {
      const rx = 28 + (i % 4) * ((size - 56) / 3);
      const ry = i < 4 ? 28 : size - 28;
      ctx.fillStyle = '#333947';
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'floor_scuff') {
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = 'rgba(15, 15, 20, 0.16)';
      ctx.lineWidth = 2 + rand() * 4;
      const x = rand() * size;
      const y = rand() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 30);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

export function createScreenTexture(title = 'SYSTEM MONITOR', subtitle = 'STATUS: ACTIVE', accent = '#4cc9f0') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0d1522';
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#182436';
  ctx.fillRect(16, 16, 480, 288);

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 16; y < 304; y += 6) ctx.fillRect(16, y, 480, 2);

  ctx.fillStyle = accent;
  ctx.fillRect(28, 28, 456, 44);
  ctx.fillStyle = '#0d1522';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(title, 40, 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(subtitle, 40, 140);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 175, 432, 95);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
