'use strict';

const { lerp, background } = require('../palettes');

/**
 * Layered sine wave visualization.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function drawFrame(ctx, progress, { width, height, palette, seed = 7 }) {
  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const t = progress * Math.PI * 2;
  const layers = 7;
  const cx = width / 2;
  const cy = height / 2;

  for (let l = 0; l < layers; l++) {
    const layerT = l / (layers - 1);
    const freq = 1.5 + l * 0.7;
    const amp = height * (0.06 + l * 0.025);
    const speed = (l % 2 === 0 ? 1 : -1) * (1 + l * 0.2);
    const yBase = cy + (l - layers / 2) * (height / (layers + 1)) * 0.7;
    const alpha = 0.65 + 0.25 * Math.sin(t + l);
    const color = lerp(palette, (layerT + progress * 0.3) % 1, alpha);
    const lineWidth = 2.5 - l * 0.2;

    ctx.beginPath();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    for (let x = 0; x <= width; x += 2) {
      const normalX = x / width;
      const y = yBase
        + Math.sin(normalX * Math.PI * 2 * freq + t * speed) * amp
        + Math.sin(normalX * Math.PI * 4 * freq - t * speed * 0.7) * amp * 0.4;

      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Horizontal center line
  ctx.beginPath();
  ctx.lineWidth = 1;
  ctx.strokeStyle = lerp(palette, 0.5, 0.15);
  ctx.moveTo(0, cy);
  ctx.lineTo(width, cy);
  ctx.stroke();
}

module.exports = { drawFrame };
