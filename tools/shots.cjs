// Pictures of the sample player, for approval. Build first. Writes test-output/shots/*.png.
const { open, outDir, SLOW } = require('./lib/browser.cjs');
const SHOTS = {
  front: 'pose=stand&turn=0', quarter: 'pose=stand&turn=0.7', side: 'pose=stand&turn=1.5708', back: 'pose=stand&turn=3.1416',
  twopoint: 'pose=ready&turn=0.8', threepoint: 'pose=three&build=line&turn=1.0', throw: 'pose=throw&turn=0.5', run: 'pose=run&build=skill&turn=1.1',
  lineman: 'pose=stand&build=line&turn=0.4', away: 'pose=stand&kit=away&turn=0.5', nogear: 'pose=stand&turn=0.5&gear=0',
  head: 'pose=stand&turn=0.55&close=1', headfront: 'pose=stand&turn=0&close=1', headside: 'pose=stand&turn=1.5708&close=1', lowfull: 'pose=ready&turn=0.7&quality=low', lod1: 'pose=ready&turn=0.7&lod=1',
  field: 'view=field', fieldhigh: 'view=field&cam=high', fieldlod1: 'view=field&lod=1', fieldlow: 'view=field&quality=low',
};
(async () => {
  const only = process.argv.slice(2);
  const { base, browser, close } = await open('shots');
  const page = await browser.newPage({ viewport: { width: 640, height: 720 } });
  page.setDefaultTimeout(SLOW);
  page.on('pageerror', (e) => console.error(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text()); });
  for (const [name, query] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const view = query.includes('view=') ? '' : 'view=sample&';
    await page.setViewportSize(view ? { width: 640, height: 720 } : { width: 1280, height: 720 });
    await page.goto(`${base}?${view}ui=0&${query}${query.includes('quality=') ? '' : '&quality=standard'}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__football?.frames > 2);
    await page.screenshot({ path: `${outDir('shots')}/${name}.png` });
    console.log(name, JSON.stringify(await page.evaluate(() => ({ ...window.__football.info(), meshes: window.__football.meshes() }))));
  }
  await close();
})();
