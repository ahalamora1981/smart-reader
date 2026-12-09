const { chromium } = require('C:/Users/Jun/AppData/Roaming/npm/node_modules/playwright');
const fs = require('fs');

(async () => {
  const outDir = 'D:/dev/2026/smart-reader/.shots';
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

  await page.goto('http://127.0.0.1:5183/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.waitForTimeout(500);
  await page.screenshot({ path: outDir + '/01-library.png' });

  await page.goto('http://127.0.0.1:5183/design', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.waitForTimeout(800);

  const height = await page.evaluate(() => document.body.scrollHeight);
  console.log('design page height', height);

  const step = 860;
  for (let i = 0, y = 0; y < height; i++, y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(350);
    await page.screenshot({ path: outDir + '/02-design-' + String(i + 1).padStart(2, '0') + '.png' });
  }

  // settings modal
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.goto('http://127.0.0.1:5183/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.getByLabel('设置').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: outDir + '/03-settings.png' });

  await browser.close();
  console.log('done');
})();
