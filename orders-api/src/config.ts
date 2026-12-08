import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT ?? 3000),
  seedFile: process.env.SEED_FILE ?? path.resolve(here, '../data/orders.seed.json'),
};
