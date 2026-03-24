'use strict';

const { pick, background } = require('../palettes');

/**
 * Symmetrical rotating mandala art.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function drawFrame(ctx, progress, { width, height, palette, seed = 5 }) {
  const cx = width / 2;
  const cy = height / 2;
  const t = progress * Math.PI * 2;
  const maxR = Math.min(width, height) * 0.44;

  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const symmetry = 6 + (seed % 4); // 6–9 fold symmetry

  // Draw petals in rings
  const rings = 4;
  for (let ring = 0; ring < rings; ring++) {
    const ringFrac = (ring + 1) / rings;
    const ringR = maxR * ringFrac;
    const petalCount = symmetry;
    const rotBase = t * (ring % 2 === 0 ? 1 : -1) * (0.5 + ring * 0.25);

    for (let p = 0; p < petalCount; p++) {
      const angle = (p / petalCount) * Math.PI * 2 + rotBase;
      const nextAngle = ((p + 1) / petalCount) * Math.PI * 2 + rotBase;
      const midAngle = (angle + nextAngle) / 2;

      const petalLen = ringR * 0.55;
      const petalWidth = ringR * 0.28;
      const colorIdx = (ring + p) % 5;
      const alpha = 0.5 + 0.35 * Math.sin(t * 2 + ring + p);

      // Petal shape using bezier
      const x0 = cx + Math.cos(angle) * ringR * 0.4;
      const y0 = cy + Math.sin(angle) * ringR * 0.4;
      const x1 = cx + Math.cos(midAngle) * (ringR + petalLen);
      const y1 = cy + Math.sin(midAngle) * (ringR + petalLen);
      const xE = cx + Math.cos(nextAngle) * ringR * 0.4;
      const yE = cy + Math.sin(nextAngle) * ringR * 0.4;

      // Control points
      const cpx1 = cx + Math.cos(midAngle - 0.4) * (ringR + petalLen * 0.7);
      const cpy1 = cy + Math.sin(midAngle - 0.4) * (ringR + petalLen * 0.7);
      const cpx2 = cx + Math.cos(midAngle + 0.4) * (ringR + petalLen * 0.7);
      const cpy2 = cy + Math.sin(midAngle + 0.4) * (ringR + petalLen * 0.7);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cpx1, cpy1, x1, y1);
      ctx.quadraticCurveTo(cpx2, cpy2, cx, cy);
      ctx.fillStyle = pick(palette, colorIdx, alpha * 0.35);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cpx1, cpy1, x1, y1);
      ctx.strokeStyle = pick(palette, colorIdx, alpha);
      ctx.lineWidth = 1;
      ctx.shadowColor = pick(palette, colorIdx);
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Ring circle
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.4, 0, Math.PI * 2);
    ctx.strokeStyle = pick(palette, ring, 0.3);
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  // Center circle
  const coreR = 12 + 4 * Math.sin(t * 2);
  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2);
  coreGrad.addColorStop(0, pick(palette, 0, 1));
  coreGrad.addColorStop(1, pick(palette, 2, 0));
  ctx.beginPath();
  ctx.arc(cx, cy, coreR * 2, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();
}

module.exports = { drawFrame };
