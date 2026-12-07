import { ensurePgliteSchema } from '../src/db/bootstrap.js';
import { runSeed } from '../src/db/autoSeed.js';
import { closePrisma } from '../src/db/prisma.js';

async function main() {
  await ensurePgliteSchema();
  await runSeed(true);
  console.info('[SPICORA Seed] Database seeded successfully with 35+ products, categories, governorates, and roles.');
}

main()
  .catch((err) => {
    console.error('[SPICORA Seed] Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await closePrisma();
  });
