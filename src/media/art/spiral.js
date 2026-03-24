'use strict';

const { pick, lerp, background } = require('../palettes');

/**
 * Rotating spiral art with color gradients.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function drawFrame(ctx, progress, { width, height, palette, seed = 3 }) {
  const cx = width / 2;
  const cy = height / 2;
  const t = progress * Math.PI * 2;
  const maxR = Math.min(width, height) * 0.46;

  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const arms = 3 + (seed % 3);
  const turns = 3;
  const steps = 800;

  for (let arm = 0; arm < arms; arm++) {
    const armOffset = (arm / arms) * Math.PI * 2;

    ctx.beginPath();
    let moved = false;

    for (let i = 0; i < steps; i++) {
      const frac = i / steps;
      const angle = frac * Math.PI * 2 * turns + armOffset + t;
      const r = frac * maxR;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;

      if (!moved) {
        ctx.moveTo(x, y);
        moved = true;
      } else {
        ctx.lineTo(x, y);
      }
    }

    const colorT = (arm / arms + progress * 0.4) % 1;
    ctx.strokeStyle = lerp(palette, colorT, 0.85);
    ctx.lineWidth = 1.5;
    ctx.shadowColor = lerp(palette, colorT);
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Dot trail along the outermost arm
  const outerAngle = Math.PI * 2 * turns + t;
  const dotR = maxR;
  for (let d = 0; d < 6; d++) {
    const dAngle = outerAngle - d * 0.12;
    const dx = cx + Math.cos(dAngle) * dotR;
    const dy = cy + Math.sin(dAngle) * dotR;
    const dAlpha = (1 - d / 6) * 0.8;
    ctx.beginPath();
    ctx.arc(dx, dy, 3 - d * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = pick(palette, 0, dAlpha);
    ctx.fill();
  }

  // Center glow
  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 25);
  coreGrad.addColorStop(0, pick(palette, 1, 1));
  coreGrad.addColorStop(1, pick(palette, 1, 0));
  ctx.beginPath();
  ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();
}

module.exports = { drawFrame };
