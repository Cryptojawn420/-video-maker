'use strict';

/**
 * video-maker — generative media library
 *
 * Usage:
 *   const { generateImage, generateGif, generateVideo } = require('./src');
 *
 *   const png = await generateImage({ style: 'polygons', palette: 'neon' });
 *   const gif = await generateGif({ style: 'waves', palette: 'sunset', duration: 3 });
 *   const mp4 = await generateVideo({ style: 'mandala', palette: 'fire', duration: 5 });
 *
 * All functions return a Buffer ready to pass to your Twitter upload.
 */

module.exports = require('./media');
