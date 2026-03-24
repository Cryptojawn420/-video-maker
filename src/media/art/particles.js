'use strict';

const { pick, background } = require('../palettes');

/**
 * Particle system with orbital motion.
 * Uses a seeded pseudo-random to generate consistent particle positions.
 */

function seededRand(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} progress - 0–1
 * @param {{ width: number, height: number, palette: string, seed: number }} opts
 */
function drawFrame(ctx, progress, { width, height, palette, seed = 1 }) {
  const cx = width / 2;
  const cy = height / 2;
  const t = progress * Math.PI * 2;
  const rand = seededRand(seed);

  // Background with trail effect (only clear on first frame)
  ctx.fillStyle = background(palette);
  ctx.fillRect(0, 0, width, height);

  const count = 120;
  const maxR = Math.min(width, height) * 0.44;

  for (let i = 0; i < count; i++) {
    const baseAngle = rand() * Math.PI * 2;
    const orbitR = rand() * maxR * 0.9 + maxR * 0.05;
    const speed = (rand() * 0.8 + 0.4) * (rand() > 0.5 ? 1 : -1);
    const size = rand() * 4 + 1;
    const colorIdx = Math.floor(rand() * 5);
    const phase = rand() * Math.PI * 2;

    // Orbit with slight wobble
    const angle = baseAngle + t * speed + phase;
    const wobble = Math.sin(t * 2 + phase) * 0.08;
    const r = orbitR * (1 + wobble);

    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;

    // Alpha pulses
    const alpha = 0.5 + 0.4 * Math.sin(t * 3 + phase);
    const glowSize = size * (1.5 + Math.sin(t * 2 + phase) * 0.5);

    // Glow
    const grad = ctx.createRadialGradient(x, y, 0, x, y, glowSize * 3);
    grad.addColorStop(0, pick(palette, colorIdx, alpha * 0.8));
    grad.addColorStop(1, pick(palette, colorIdx, 0));
    ctx.beginPath();
    ctx.arc(x, y, glowSize * 3, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Core dot
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = pick(palette, colorIdx, alpha);
    ctx.fill();
  }

  // Central attractor
  const coreR = 10 + 5 * Math.sin(t * 2);
  const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 4);
  coreGrad.addColorStop(0, pick(palette, 0, 1));
  coreGrad.addColorStop(1, pick(palette, 0, 0));
  ctx.beginPath();
  ctx.arc(cx, cy, coreR * 4, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();
}

module.exports = { drawFrame };
