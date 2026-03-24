'use strict';

const { TwitterApi } = require('twitter-api-v2');

let _client = null;

function getClient() {
  if (_client) return _client;

  const required = [
    'TWITTER_API_KEY',
    'TWITTER_API_SECRET',
    'TWITTER_ACCESS_TOKEN',
    'TWITTER_ACCESS_SECRET',
  ];

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  _client = new TwitterApi({
    appKey:        process.env.TWITTER_API_KEY,
    appSecret:     process.env.TWITTER_API_SECRET,
    accessToken:   process.env.TWITTER_ACCESS_TOKEN,
    accessSecret:  process.env.TWITTER_ACCESS_SECRET,
  });

  return _client;
}

/**
 * Upload media to Twitter and return the media_id string.
 *
 * @param {Buffer} buffer  - raw media buffer (PNG, GIF, or MP4)
 * @param {'image/png'|'image/gif'|'video/mp4'} mimeType
 * @returns {Promise<string>} media_id_string
 */
async function uploadMedia(buffer, mimeType) {
  const client = getClient();

  // Twitter media upload via v1 endpoint (v2 doesn't support media upload)
  const mediaId = await client.v1.uploadMedia(buffer, { mimeType });
  return mediaId;
}

/**
 * Post a tweet, optionally with attached media.
 *
 * @param {string} text
 * @param {string|null} mediaId  - media_id from uploadMedia(), or null
 * @returns {Promise<{id: string, text: string}>}
 */
async function postTweet(text, mediaId = null) {
  const client = getClient();

  const payload = { text };
  if (mediaId) {
    payload.media = { media_ids: [mediaId] };
  }

  const result = await client.v2.tweet(payload);
  return { id: result.data.id, text: result.data.text };
}

module.exports = { uploadMedia, postTweet };
