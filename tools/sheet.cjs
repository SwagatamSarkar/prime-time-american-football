// Puts pictures side by side on one sheet: node tools/sheet.cjs out.png width a.png b.png ... (width of each picture, px).
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const [out, width, ...files] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 200 } });
  const cell = (f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${path.basename(f, '.png')}</figcaption></figure>`;
  await page.setContent(`<style>body{margin:0;background:#fff;font:13px system-ui;display:flex;flex-wrap:wrap;gap:4px}figure{margin:0;position:relative}img{width:${width}px;display:block}figcaption{position:absolute;left:0;bottom:0;background:#000c;color:#fff;padding:1px 5px}</style>${files.map(cell).join('')}`);
  await page.screenshot({ path: out, fullPage: true });
  await browser.close();
})();
