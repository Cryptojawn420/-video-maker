'use strict';

const { pick, background } = require('../palettes');

/**
 * Rotating nested polygon art.
 * Draws multiple concentric polygons that rotate at different speeds and hues.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1 animation progress
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function drawFrame(ctx, progress, { width, height, palette, seed = 42 }) {
  const cx = width / 2;
  const cy = height / 2;
  const t = progress * Math.PI * 2;
  const maxR = Math.min(width, height) * 0.46;

  // Background
  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const layers = 9;

  for (let i = 0; i < layers; i++) {
    const sides = 3 + i;
    const frac = (layers - i) / layers;
    const radius = maxR * frac * 0.9 + 10;
    // Alternating rotation directions, faster towards center
    const rotDir = i % 2 === 0 ? 1 : -1;
    const rotSpeed = 1 + (layers - i) * 0.3;
    const rotation = t * rotDir * rotSpeed + (seed * i * 0.1);

    const colorT = ((i / layers) + progress * 0.5) % 1;
    const color = pick(palette, i + Math.floor(progress * 10));
    const alpha = 0.55 + 0.35 * Math.sin(t + i);

    ctx.beginPath();
    for (let j = 0; j <= sides; j++) {
      const angle = (j / sides) * Math.PI * 2 + rotation;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();

    // Outer glow fill
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, pick(palette, i, alpha * 0.3));
    gradient.addColorStop(1, pick(palette, i, 0));
    ctx.fillStyle = gradient;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = pick(palette, i, alpha);
    ctx.lineWidth = 1.5 + (1 - frac) * 2;
    ctx.shadowColor = pick(palette, i);
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Center dot pulse
  const pulseR = 6 + 4 * Math.sin(t * 3);
  ctx.beginPath();
  ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
  ctx.fillStyle = pick(palette, 0, 0.9);
  ctx.shadowColor = pick(palette, 0);
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;
}

module.exports = { drawFrame };
