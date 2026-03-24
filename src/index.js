'use strict';

require('dotenv').config();

const { runAgent } = require('./agent');

const POST_INTERVAL_MS = (Number(process.env.POST_INTERVAL_MINUTES) || 60) * 60 * 1000;

async function main() {
  console.log('🎨 Video Maker Bot starting...');
  console.log(`   Interval: ${POST_INTERVAL_MS / 60000} minutes`);
  console.log(`   Dry run: ${process.env.DRY_RUN === 'true' ? 'YES' : 'no'}`);

  // Run immediately on startup
  try {
    await runAgent();
  } catch (err) {
    console.error('❌ Agent error:', err.message);
  }

  // Then run on interval
  setInterval(async () => {
    try {
      await runAgent();
    } catch (err) {
      console.error('❌ Agent error:', err.message);
    }
  }, POST_INTERVAL_MS);
}

main();
