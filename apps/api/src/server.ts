import { createApp } from './app.js';
import { env } from './config/env.js';
import { ensurePgliteSchema } from './db/bootstrap.js';
import { seedDatabaseIfEmpty } from './db/autoSeed.js';

async function start() {
  await ensurePgliteSchema();
  await seedDatabaseIfEmpty();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.info(`[SPICORA API] Server listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('[SPICORA API] Failed to start:', err);
  process.exit(1);
});
