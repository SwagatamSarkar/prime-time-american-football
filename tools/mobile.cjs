// Emulated-phone layout check, sideways and upright: every control is fully on screen and no two overlap, also with
// the browser bars showing (a shorter window) and a wider font (CI's Linux fonts are wider than a Mac's).
const { open, outDir, logPage, SLOW } = require('./lib/browser.cjs');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const SIZES = [[844, 390], [844, 340], [667, 375], [667, 325], [932, 430], [568, 320], [390, 844], [390, 664], [375, 553], [430, 932]];

const faults = (page) => page.evaluate(() => {
  // the setup screen covers the menu, so only its own controls count while it is open
  const root = document.getElementById('setup').hidden ? '.ui' : '#setup';
  const els = [...document.querySelectorAll(`${root} h1, ${root} button, ${root} select, ${root} p, ${root} #bug`)].filter((e) => e.getClientRects().length);
  const out = [], boxes = els.map((e) => [e.textContent.trim().slice(0, 30), e.getBoundingClientRect(), e]);
  for (const [name, r, e] of boxes) {
    if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`off screen: ${name}`);
    if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) out.push(`text clipped: ${name}`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, p] = boxes[i], [b, q] = boxes[j];
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(`overlap: ${a} / ${b}`);
  }
  return out;
});

(async () => {
  const { base, browser, close } = await open('mobile');
  const errors = [];
  try {
    for (const [width, height] of SIZES) for (const font of ['', 'Verdana, DejaVu Sans, sans-serif']) {
      const ctx = await browser.newContext({ viewport: { width, height }, userAgent: UA, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(SLOW);
      logPage(page, 'mobile', `${width}x${height}`);
      page.on('pageerror', (e) => errors.push(e.message));
      for (const view of ['', '?view=sample', '?view=field', '?view=learn', '?view=learn&starter', '?view=dodge', '?setup']) {
        await page.goto(base + view, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__football);
        if (view === '?setup') await page.click('#toSetup');
        if (font) await page.addStyleTag({ content: `body, button, select { font-family: ${font} !important; }` });
        // measure the layout with the readout filled in
        if (view.endsWith('field')) await page.waitForFunction(() => document.getElementById('readout').textContent.includes('draw calls'));
        const tag = `${width}x${height}${font ? '-wide' : ''}-${view ? view.split(/[=?]/).pop() : 'menu'}`;
        await page.screenshot({ path: `${outDir('mobile')}/${tag}.png` });
        for (const f of await faults(page)) errors.push(`${tag}: ${f}`);
        if ((await page.evaluate(() => window.__football.tier)) !== 'low') errors.push(`${tag}: a phone is not on Low`);
      }
      await ctx.close();
    }
  } catch (e) { errors.push(e.stack || e.message); }
  await close();
  if (errors.length) { console.error('mobile: FAILED\n' + errors.join('\n')); process.exit(1); }
  console.log(`mobile: ok (${SIZES.length} sizes, sideways and upright, two fonts)`);
})();
