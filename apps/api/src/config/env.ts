import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  APP_URL: z.string().default('http://localhost:5173'),
  API_URL: z.string().default('http://localhost:5000'),
  DATABASE_URL: z.string().optional(),
  USE_PGLITE: z.string().optional().default('true'),
  JWT_ACCESS_SECRET: z.string().min(16).default('spicora-dev-access-secret-key-2026-min-32'),
  JWT_REFRESH_SECRET: z.string().min(16).default('spicora-dev-refresh-secret-key-2026-min-32'),
  COOKIE_SECRET: z.string().default('spicora-dev-cookie-secret'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  BRAND_NAME: z.string().default('SPICORA'),
  PAYMOB_API_KEY: z.string().optional().default(''),
  PAYMOB_INTEGRATION_ID: z.string().optional().default(''),
  PAYMOB_IFRAME_ID: z.string().optional().default(''),
  PAYMOB_HMAC_SECRET: z.string().optional().default(''),
  PAYMOB_SANDBOX: z.string().optional().default('true'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === 'production') {
  const insecureDefaults = [
    'spicora-dev-access-secret-key-2026-min-32',
    'spicora-dev-refresh-secret-key-2026-min-32',
    'spicora-dev-cookie-secret',
  ];
  if (
    insecureDefaults.includes(env.JWT_ACCESS_SECRET) ||
    insecureDefaults.includes(env.JWT_REFRESH_SECRET) ||
    insecureDefaults.includes(env.COOKIE_SECRET)
  ) {
    throw new Error('SECURITY_ERROR: Default development secrets must not be used in production.');
  }
}
