import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

export default async function globalSetup() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ baseURL: BASE_URL });
  const page = await context.newPage();

  try {
    let lastErr;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        await page.goto(`${BASE_URL}/web/index.php/auth/login`, {
          waitUntil: 'commit',
          timeout: 60000,
        });
        await page.getByPlaceholder('Username').waitFor({ state: 'visible', timeout: 30000 });
        await page.getByPlaceholder('Username').fill('Admin');
        await page.getByPlaceholder('Password').fill('admin123');
        await page.getByRole('button', { name: 'Login' }).click();
        await page.waitForURL('**/dashboard**', { timeout: 20000 });
        await context.storageState({ path: './auth.json' });
        console.log('[globalSetup] auth.json saved — login successful');
        lastErr = null;
        break;
      } catch (e) {
        lastErr = e;
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
        }
      }
    }
    if (lastErr) throw lastErr;
  } catch (err) {
    throw new Error(
      `[globalSetup] Login failed. Check demo is live: ${page.url()} — ${err.message}`
    );
  } finally {
    await browser.close();
  }

  const allureDir = path.resolve('allure-results');
  if (!fs.existsSync(allureDir)) {
    fs.mkdirSync(allureDir, { recursive: true });
  }
  const envProps = [
    'App=OrangeHRM OS Demo',
    'URL=https://opensource-demo.orangehrmlive.com',
    'Framework=Playwright',
    `Node=${process.version}`,
    `Env=${process.env.CI ? 'ci' : 'local'}`,
  ].join('\n');
  fs.writeFileSync(path.join(allureDir, 'environment.properties'), envProps, 'utf8');
}
