import fs from 'fs';

export default async function globalTeardown() {
  console.log('[globalTeardown] Teardown complete.');
}
