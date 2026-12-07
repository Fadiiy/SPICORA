import fs from 'node:fs';
import path from 'node:path';
import { getPglite, isUsingPglite } from './prisma.js';

let bootstrapped = false;

export async function ensurePgliteSchema(): Promise<void> {
  if (!isUsingPglite() || bootstrapped) return;

  const pglite = await getPglite();
  if (!pglite) return;

  // Check if Role table already exists
  const check = await pglite.query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'Role') AS exists;`
  );

  if (check.rows[0]?.exists) {
    bootstrapped = true;
    return;
  }

  const migrationPath = path.resolve(process.cwd(), 'prisma/migrations/0001_init/migration.sql');
  if (!fs.existsSync(migrationPath)) {
    throw new Error(`Initial migration SQL not found at ${migrationPath}. Run prisma migrate diff first.`);
  }

  const sql = fs.readFileSync(migrationPath, 'utf8').replace(/^\uFEFF/, '');
  await pglite.exec(sql);
  bootstrapped = true;
}
