import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../apps/api/dist/app.js';
import { seedDatabaseIfEmpty } from '../apps/api/dist/db/autoSeed.js';

let initialized = false;
const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!initialized) {
    await seedDatabaseIfEmpty().catch((err) => {
      console.error('[Vercel API] Auto-seed check failed:', err);
    });
    initialized = true;
  }
  return app(req as any, res as any);
}
