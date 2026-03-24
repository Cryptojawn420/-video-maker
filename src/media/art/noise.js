'use strict';

const { lerp, pick, background } = require('../palettes');

/**
 * Perlin-like noise field visualization using layered sine/cosine.
 * Approximates organic noise using sum of sines at different frequencies.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function noise2d(x, y, t, seed) {
  // Approximate noise with layered trig functions
  const s = seed * 0.01;
  return (
    Math.sin(x * 3.1 + s + t) * Math.cos(y * 2.7 + s) +
    Math.sin(x * 1.7 - s + t * 0.7) * Math.cos(y * 3.3 + s * 2) * 0.5 +
    Math.sin(x * 5.3 + y * 2.1 + t * 1.3 + s) * 0.3
  ) / 1.8; // normalise roughly to -1..1
}

function drawFrame(ctx, progress, { width, height, palette, seed = 13 }) {
  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const t = progress * Math.PI * 2;
  const cellSize = 6;
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const nx = col / cols;
      const ny = row / rows;
      const n = noise2d(nx * 4, ny * 4, t * 0.5, seed);
      // map n (-1..1) to 0..1
      const v = (n + 1) / 2;
      const alpha = 0.15 + v * 0.7;
      const color = lerp(palette, (v + progress * 0.3) % 1, alpha);
      ctx.fillStyle = color;
      ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
    }
  }

  // Overlay flowing lines
  const lineCount = 20;
  for (let l = 0; l < lineCount; l++) {
    const startX = (l / lineCount) * width;
    const startY = 0;
    const colorT = (l / lineCount + progress * 0.4) % 1;

    ctx.beginPath();
    ctx.moveTo(startX, startY);

    let x = startX;
    let y = startY;
    for (let step = 0; step < 150; step++) {
      const nx = x / width * 4;
      const ny = y / height * 4;
      const angle = noise2d(nx, ny, t * 0.3, seed + l) * Math.PI * 2;
      x += Math.cos(angle) * 4;
      y += Math.sin(angle) * 4;
      if (x < 0 || x > width || y < 0 || y > height) break;
      ctx.lineTo(x, y);
    }

    ctx.strokeStyle = pick(palette, l % 5, 0.25);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

module.exports = { drawFrame };
