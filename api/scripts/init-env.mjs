// Creates .env from .env.example on first setup. Never overwrites an existing one.
import { constants, copyFileSync } from 'node:fs';

try {
  copyFileSync('.env.example', '.env', constants.COPYFILE_EXCL);
  console.log('Created api/.env from .env.example');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}
