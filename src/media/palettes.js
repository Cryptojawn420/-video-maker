'use strict';

// Each palette is an array of [h, s, l] values (HSL)
const PALETTES = {
  neon: [
    [300, 100, 60],  // magenta
    [180, 100, 55],  // cyan
    [60,  100, 55],  // yellow
    [270, 100, 65],  // purple
    [120, 100, 55],  // green
  ],
  pastel: [
    [350, 80, 80],   // pink
    [30,  80, 80],   // peach
    [200, 60, 80],   // sky blue
    [140, 60, 75],   // mint
    [280, 60, 80],   // lavender
  ],
  monochrome: [
    [220, 20, 90],
    [220, 20, 70],
    [220, 20, 50],
    [220, 20, 30],
    [220, 20, 15],
  ],
  sunset: [
    [10,  100, 65],  // orange-red
    [35,  100, 60],  // amber
    [320, 80,  60],  // pink
    [270, 70,  55],  // violet
    [210, 80,  50],  // deep blue
  ],
  ocean: [
    [190, 90, 55],
    [200, 85, 50],
    [175, 80, 45],
    [210, 70, 60],
    [170, 75, 65],
  ],
  forest: [
    [130, 70, 45],
    [100, 65, 40],
    [160, 60, 50],
    [80,  75, 55],
    [140, 55, 35],
  ],
  fire: [
    [5,   100, 55],  // red
    [25,  100, 55],  // orange
    [45,  100, 55],  // yellow
    [15,  95,  45],  // dark red
    [35,  90,  65],  // light orange
  ],
};

/**
 * Returns a CSS hsl() color string from a palette entry.
 * @param {number[]} hsl - [h, s, l] array
 * @param {number} alpha - opacity 0–1
 */
function hsl(hsl, alpha = 1) {
  if (alpha < 1) {
    return `hsla(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%, ${alpha})`;
  }
  return `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`;
}

/**
 * Returns a color from the palette, cycling through entries.
 * @param {string} name - palette name
 * @param {number} index - color index (will wrap)
 * @param {number} [alpha]
 */
function pick(name, index, alpha = 1) {
  const palette = PALETTES[name] || PALETTES.neon;
  return hsl(palette[index % palette.length], alpha);
}

/**
 * Returns a color interpolated by a 0–1 position along the palette.
 * @param {string} name
 * @param {number} t - 0–1 position
 * @param {number} [alpha]
 */
function lerp(name, t, alpha = 1) {
  const palette = PALETTES[name] || PALETTES.neon;
  const scaled = t * (palette.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = palette[Math.min(i, palette.length - 1)];
  const b = palette[Math.min(i + 1, palette.length - 1)];
  return hsl([
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ], alpha);
}

/** Returns the background color (darkest/lightest variant) for a palette. */
function background(name) {
  const dark = ['neon', 'monochrome', 'ocean', 'fire'];
  if (dark.includes(name)) return '#050510';
  if (name === 'forest') return '#0a1a0a';
  if (name === 'sunset') return '#0a0515';
  return '#1a0a1a';
}

module.exports = { PALETTES, hsl, pick, lerp, background };
