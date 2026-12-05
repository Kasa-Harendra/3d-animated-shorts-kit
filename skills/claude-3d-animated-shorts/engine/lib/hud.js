const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const backOut = (x) => {
  const t = clamp(x);
  const c = 1.7;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/**
 * Strips pocketsphinx silence tokens ("sil", "<sil>") and empty strings from words.json.
 */
export function filterWords(words = []) {
  return words
    .map((w) => ({ w: (w.w ?? w.word ?? '').trim(), t: w.start ?? w.t ?? 0, e: w.end ?? w.e ?? 0 }))
    .filter((w) => {
      const clean = w.w.replace(/["“”<>]/g, '').trim().toLowerCase();
      return clean && clean !== 'sil';
    });
}

/**
 * Projects a 3D world position to 2D HUD canvas pixel coordinates.
 * Returns null if behind the camera.
 */
export function projectToScreen(worldPos, camera, W, H) {
  const p = worldPos.clone().project(camera);
  if (p.z > 1) return null;
  return {
    x: ((p.x + 1) / 2) * W,
    y: ((1 - p.y) / 2) * H
  };
}

/**
 * 2D HUD overlay composited over the WebGL canvas (captions, cards, gauges, speed lines).
 */
export function createHUD(W, H) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const S = W / 1080;

  function clear() {
    ctx.clearRect(0, 0, W, H);
  }

  function drawSpeedLines(t, intensity = 1, mode = 'vertical') {
    if (intensity <= 0.01) return;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 244, 224, ${0.42 * intensity})`;
    ctx.lineCap = 'round';
    if (mode === 'radial') {
      const cx = W * 0.5;
      const cy = H * 0.44;
      for (let i = 0; i < 38; i++) {
        const a = (i / 38) * Math.PI * 2 + Math.sin(t * 7 + i) * 0.03;
        const r0 = (260 + ((i * 73 + t * 900) % 240)) * S;
        const r1 = r0 + (220 + (i % 4) * 90) * S;
        ctx.lineWidth = (2.5 + (i % 3) * 2) * S;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 22; i++) {
        const x = ((i * 97 + 41) % 1080) * S;
        const y0 = (((i * 211 + t * 2400) % 2100) - 200) * S;
        const len = (140 + (i % 5) * 60) * S;
        ctx.lineWidth = (2 + (i % 3) * 1.5) * S;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGauge(sx, sy, value01, t, label = 'ATM') {
    const gx = clamp(sx, 125 * S, W - 125 * S);
    const gy = clamp(sy, 170 * S, H - 420 * S);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(S, S);

    const R = 78;
    ctx.fillStyle = 'rgba(12, 16, 24, 0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, R + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = value01 > 0.78 && Math.sin(t * 18) > 0 ? '#ff3b30' : 'rgba(255,255,255,0.45)';
    ctx.stroke();

    const a0 = Math.PI * 0.78;
    const aSpan = Math.PI * 1.44;
    const zones = [
      [0.0, 0.38, '#34c759'],
      [0.38, 0.72, '#ffd60a'],
      [0.72, 1.0, '#ff3b30']
    ];
    ctx.lineWidth = 18;
    ctx.lineCap = 'butt';
    for (const [z0, z1, col] of zones) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, R - 8, a0 + aSpan * z0, a0 + aSpan * z1);
      ctx.stroke();
    }

    const ang = a0 + aSpan * clamp(value01) + (value01 > 0.75 ? Math.sin(t * 45) * 0.04 : 0);
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(R - 14, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 20px InterB, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = value01 > 0.75 ? '#ff453a' : '#ffe36b';
    ctx.fillText(label, 0, 44);
    ctx.restore();
  }

  function drawCard(text, t, t0, t1, {
    y = 1320,
    size = 76,
    fill = '#ffffff',
    stroke = '#000000',
    boxBg = null,
    boxBorder = null,
    rot = 0
  } = {}) {
    if (t < t0 || t > t1) return;
    const k = backOut((t - t0) / 0.22) * clamp((t1 - t) / 0.18);
    ctx.save();
    ctx.translate(W * 0.5, y * S);
    ctx.scale(k * S, k * S);
    ctx.rotate(rot);
    ctx.font = `${size}px Anton, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (boxBg) {
      const m = ctx.measureText(text).width;
      const bw = m + 64;
      const bh = size + 36;
      ctx.fillStyle = boxBg;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 14);
      ctx.fill();
      if (boxBorder) {
        ctx.strokeStyle = boxBorder;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }
    if (stroke) {
      ctx.lineWidth = size * 0.16;
      ctx.strokeStyle = stroke;
      ctx.strokeText(text, 0, 0);
    }
    ctx.fillStyle = fill;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function drawCaption(words, t, { yRatio = 0.82, fontSize = 88 } = {}) {
    let w = null;
    let idx = -1;
    for (let k = 0; k < words.length; k++) {
      if (t >= words[k].t - 0.02) {
        w = words[k];
        idx = k;
      }
    }
    if (!w) return;
    const nx = words[idx + 1];
    const end = nx ? Math.min(nx.t - 0.02, w.e + 0.3) : w.e + 0.35;
    if (t > end) return;

    const txt = w.w.replace(/["“”]/g, '').trim().toUpperCase();
    if (!txt || txt === 'SIL') return;

    const p = backOut((t - w.t + 0.02) / 0.11);
    ctx.save();
    ctx.translate(W * 0.5, H * yRatio);
    ctx.scale(S * (0.84 + 0.16 * p), S * (0.84 + 0.16 * p));
    ctx.font = `${fontSize}px InterB, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const fit = Math.min(1, 900 / Math.max(1, ctx.measureText(txt).width));
    ctx.scale(fit, fit);
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }

  return {
    canvas,
    ctx,
    clear,
    drawSpeedLines,
    drawGauge,
    drawCard,
    drawCaption
  };
}
