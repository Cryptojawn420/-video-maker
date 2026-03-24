'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { generateImage, generateGif, generateVideo, VALID_STYLES, VALID_PALETTES } = require('./media');
const { uploadMedia, postTweet } = require('./twitter');

const client = new Anthropic.default();

// ─── Tool definitions ────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: 'generate_media',
    description: `Generate visual art media (image, GIF, or video) using generative/p5.js-style algorithms.
Returns a media_id after uploading to Twitter, ready to attach to a tweet.
Available styles: ${VALID_STYLES.join(', ')}.
Available palettes: ${VALID_PALETTES.join(', ')}.`,
    input_schema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['image', 'gif', 'video'],
          description: 'Type of media to generate. Use "image" for static art, "gif" for looping animation, "video" for MP4 clip.',
        },
        style: {
          type: 'string',
          enum: VALID_STYLES,
          description: 'Visual style. polygons=rotating nested shapes, particles=orbital particle system, waves=layered sine waves, spiral=rotating spiral arms, mandala=symmetrical mandala, noise=organic noise field.',
        },
        palette: {
          type: 'string',
          enum: VALID_PALETTES,
          description: 'Color palette to use.',
        },
        duration: {
          type: 'number',
          description: 'Duration in seconds for gif or video (1–10). Defaults to 3.',
        },
        seed: {
          type: 'integer',
          description: 'Random seed for reproducibility. Omit to randomize.',
        },
      },
      required: ['type', 'style', 'palette'],
    },
  },
  {
    name: 'post_tweet',
    description: 'Post a tweet to Twitter/X, with or without media. Call this after generate_media if you want to attach art.',
    input_schema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Tweet text (max 280 chars). Be creative, witty, and engaging. Relevant hashtags are welcome but keep it natural.',
        },
        media_id: {
          type: 'string',
          description: 'media_id returned by generate_media. Omit to post text-only.',
        },
      },
      required: ['text'],
    },
  },
];

// ─── Tool executor ────────────────────────────────────────────────────────────

async function executeTool(name, input) {
  if (name === 'generate_media') {
    const { type, style, palette, duration, seed } = input;

    let buffer, mimeType;
    console.log(`  🎨 Generating ${type} (${style}, ${palette})...`);

    if (type === 'image') {
      buffer = await generateImage({ style, palette, seed });
      mimeType = 'image/png';
    } else if (type === 'gif') {
      buffer = await generateGif({ style, palette, duration, seed });
      mimeType = 'image/gif';
    } else if (type === 'video') {
      buffer = await generateVideo({ style, palette, duration, seed });
      mimeType = 'video/mp4';
    } else {
      return JSON.stringify({ error: `Unknown media type: ${type}` });
    }

    if (process.env.DRY_RUN === 'true') {
      console.log(`  [DRY RUN] Skipping Twitter upload. Buffer size: ${buffer.length} bytes`);
      return JSON.stringify({ media_id: 'dry_run_media_id', size: buffer.length });
    }

    console.log(`  📤 Uploading to Twitter... (${(buffer.length / 1024).toFixed(1)} KB)`);
    const mediaId = await uploadMedia(buffer, mimeType);
    console.log(`  ✅ Uploaded. media_id: ${mediaId}`);
    return JSON.stringify({ media_id: mediaId });
  }

  if (name === 'post_tweet') {
    const { text, media_id } = input;

    if (process.env.DRY_RUN === 'true') {
      console.log(`  [DRY RUN] Would post tweet: "${text}" ${media_id ? `[media: ${media_id}]` : ''}`);
      return JSON.stringify({ id: 'dry_run_tweet_id', text });
    }

    console.log(`  🐦 Posting tweet: "${text.slice(0, 60)}${text.length > 60 ? '…' : ''}"`);
    const result = await postTweet(text, media_id || null);
    console.log(`  ✅ Posted! tweet id: ${result.id}`);
    return JSON.stringify(result);
  }

  return JSON.stringify({ error: `Unknown tool: ${name}` });
}

// ─── Agent loop ──────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a creative AI artist and social media bot for Twitter/X.
Your job is to generate beautiful, eye-catching visual art and post it with engaging captions.

Each time you run, you should:
1. Choose an interesting visual style and color palette that will look great on Twitter
2. Generate the media (image, animated GIF, or short video clip)
3. Write a creative, engaging tweet caption to accompany the art
4. Post the tweet with the media

Guidelines:
- Vary your choices: don't always use the same style or palette
- GIFs and videos tend to get more engagement than static images
- Keep tweet text concise but interesting (under 200 chars ideally)
- You can use 1-3 relevant hashtags naturally embedded in the text
- For videos/GIFs, 3-5 second duration is ideal
- Be expressive and creative with your captions — talk about the art, the feeling it evokes, or make it poetic`;

/**
 * Run one agent session: decide what to create, generate media, and post.
 * @returns {Promise<void>}
 */
async function runAgent() {
  console.log('\n🤖 Starting agent...');

  const messages = [
    {
      role: 'user',
      content: 'Create and post a piece of generative visual art to Twitter. Make it creative and engaging!',
    },
  ];

  const MAX_TURNS = 8;
  let turns = 0;

  while (turns < MAX_TURNS) {
    turns++;

    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 4096,
      thinking: { type: 'adaptive' },
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    });

    // Log any thinking
    for (const block of response.content) {
      if (block.type === 'thinking') {
        console.log(`\n💭 Thinking: ${block.thinking.slice(0, 150)}...`);
      } else if (block.type === 'text' && block.text.trim()) {
        console.log(`\n🗣  ${block.text}`);
      }
    }

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn') {
      console.log('\n✅ Agent finished.');
      break;
    }

    if (response.stop_reason !== 'tool_use') {
      console.log(`\n⚠️  Unexpected stop reason: ${response.stop_reason}`);
      break;
    }

    // Execute all tool calls
    const toolResults = [];
    for (const block of response.content) {
      if (block.type !== 'tool_use') continue;
      console.log(`\n🔧 Tool call: ${block.name}`);

      let result;
      try {
        result = await executeTool(block.name, block.input);
      } catch (err) {
        console.error(`  ❌ Tool error: ${err.message}`);
        result = JSON.stringify({ error: err.message });
      }

      toolResults.push({
        type: 'tool_result',
        tool_use_id: block.id,
        content: result,
      });
    }

    messages.push({ role: 'user', content: toolResults });
  }

  if (turns >= MAX_TURNS) {
    console.log('\n⚠️  Max turns reached.');
  }
}

module.exports = { runAgent };
