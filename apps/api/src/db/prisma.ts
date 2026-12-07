import { PrismaClient } from '@prisma/client';
import { PGlite } from '@electric-sql/pglite';
import { PrismaPGlite } from 'pglite-prisma-adapter';
import path from 'node:path';
import fs from 'node:fs';
import { env } from '../config/env.js';

let prismaInstance: PrismaClient | null = null;
let pgliteInstance: PGlite | null = null;

export function isUsingPglite(): boolean {
  if (env.NODE_ENV === 'test') return true;
  if (env.USE_PGLITE === 'true') return true;
  return !env.DATABASE_URL;
}

export async function getPrisma(): Promise<PrismaClient> {
  if (prismaInstance) return prismaInstance;

  if (isUsingPglite()) {
    const dataDir =
      env.NODE_ENV === 'test'
        ? undefined // in-memory for fast isolated tests
        : path.resolve(process.cwd(), '.pglite-data');

    if (dataDir && !fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    pgliteInstance = new PGlite(dataDir);
    await pgliteInstance.waitReady;
    const adapter = new PrismaPGlite(pgliteInstance);
    prismaInstance = new PrismaClient({ adapter } as never);
    return prismaInstance;
  }

  prismaInstance = new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
  return prismaInstance;
}

export async function getPglite(): Promise<PGlite | null> {
  await getPrisma();
  return pgliteInstance;
}

export async function closePrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
}
