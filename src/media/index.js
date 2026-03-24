'use strict';

const { createCanvas } = require('canvas');
const GIFEncoder = require('gif-encoder-2');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const fs = require('fs');
const path = require('path');
const os = require('os');

ffmpeg.setFfmpegPath(ffmpegPath);

// Art generators
const GENERATORS = {
  polygons:  require('./art/polygons'),
  particles: require('./art/particles'),
  waves:     require('./art/waves'),
  spiral:    require('./art/spiral'),
  mandala:   require('./art/mandala'),
  noise:     require('./art/noise'),
};

const VALID_STYLES   = Object.keys(GENERATORS);
const VALID_PALETTES = ['neon', 'pastel', 'monochrome', 'sunset', 'ocean', 'forest', 'fire'];

/**
 * Resolves and validates generation options, applying defaults.
 */
function resolveOpts(opts = {}) {
  return {
    style:   VALID_STYLES.includes(opts.style)   ? opts.style   : 'polygons',
    palette: VALID_PALETTES.includes(opts.palette)? opts.palette : 'neon',
    width:   Number(opts.width)  || 720,
    height:  Number(opts.height) || 720,
    seed:    Number(opts.seed)   || Math.floor(Math.random() * 10000),
    // GIF/video specific
    fps:      Number(opts.fps)      || 24,
    duration: Math.min(Number(opts.duration) || 3, 10),
  };
}

/**
 * Generate a single static PNG image.
 * @param {object} opts
 * @returns {Promise<Buffer>} PNG buffer
 */
async function generateImage(opts = {}) {
  const o = resolveOpts(opts);
  const gen = GENERATORS[o.style];
  const canvas = createCanvas(o.width, o.height);
  const ctx = canvas.getContext('2d');
  gen.drawFrame(ctx, 0.5, o); // Use mid-animation for static
  return canvas.toBuffer('image/png');
}

/**
 * Generate an animated GIF.
 * @param {object} opts
 * @returns {Promise<Buffer>} GIF buffer
 */
async function generateGif(opts = {}) {
  const o = resolveOpts(opts);
  const gen = GENERATORS[o.style];
  const totalFrames = Math.round(o.fps * o.duration);
  const delayMs = Math.round(1000 / o.fps);

  const encoder = new GIFEncoder(o.width, o.height);
  encoder.setDelay(delayMs);
  encoder.setRepeat(0);  // loop forever
  encoder.setQuality(10);
  encoder.start();

  const canvas = createCanvas(o.width, o.height);
  const ctx = canvas.getContext('2d');

  for (let i = 0; i < totalFrames; i++) {
    const progress = i / totalFrames;
    gen.drawFrame(ctx, progress, o);
    encoder.addFrame(ctx);
  }

  encoder.finish();
  return Buffer.from(encoder.out.getData());
}

/**
 * Generate a short MP4 video clip.
 * @param {object} opts
 * @returns {Promise<Buffer>} MP4 buffer
 */
async function generateVideo(opts = {}) {
  const o = resolveOpts(opts);
  const gen = GENERATORS[o.style];
  const totalFrames = Math.round(o.fps * o.duration);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videomaker-'));

  try {
    // Render all frames to PNG files
    const canvas = createCanvas(o.width, o.height);
    const ctx = canvas.getContext('2d');

    for (let i = 0; i < totalFrames; i++) {
      const progress = i / totalFrames;
      gen.drawFrame(ctx, progress, o);
      const buf = canvas.toBuffer('image/png');
      fs.writeFileSync(path.join(tmpDir, `frame-${String(i).padStart(5, '0')}.png`), buf);
    }

    // Encode frames to MP4 with ffmpeg
    const outputPath = path.join(os.tmpdir(), `video-${Date.now()}.mp4`);
    await new Promise((resolve, reject) => {
      ffmpeg()
        .input(path.join(tmpDir, 'frame-%05d.png'))
        .inputOptions([`-framerate ${o.fps}`])
        .outputOptions([
          '-c:v libx264',
          '-pix_fmt yuv420p',
          '-crf 22',
          '-movflags +faststart',
        ])
        .output(outputPath)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });

    const buf = fs.readFileSync(outputPath);
    fs.unlinkSync(outputPath);
    return buf;
  } finally {
    // Cleanup frame files
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }
}

module.exports = {
  generateImage,
  generateGif,
  generateVideo,
  VALID_STYLES,
  VALID_PALETTES,
};
