// The pictures in the README, the link preview and the app icon, all made from the game itself and drawn text: docs/banner.jpg
// (2560x1280), public/og.jpg (the same at 1280x640), public/apple-touch-icon.png from public/icon.svg, and docs/screenshots/*.jpg.
// No outside art or fonts. Usage: npm run build && node tools/make_art.cjs   (env: see tools/lib/browser.cjs)
const fs = require('fs'), path = require('path');
const { open, SLOW } = require('./lib/browser.cjs');
const ROOT = path.resolve(__dirname, '..'), SHOTS = path.join(ROOT, 'docs', 'screenshots');
const TAG = 'American football in your browser, presented like a TV broadcast.';

const banner = (frame, logo) => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:1280px;height:640px;overflow:hidden;background:#000;font-family:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#fff}
  .bg{position:absolute;inset:0;background:url(${frame}) center top/cover}
  .scrim{position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,8,20,.88) 0,rgba(4,8,20,0) 24%)}
  svg{position:absolute;left:340px;top:6px;width:600px;filter:drop-shadow(0 8px 20px rgba(0,0,0,.45))}
  .tag{position:absolute;left:0;right:0;bottom:24px;text-align:center;font-size:30px;font-weight:700;text-shadow:0 3px 14px rgba(0,0,0,.8)}
</style><div class="bg"></div><div class="scrim"></div>
<svg viewBox="20 0 960 450">${logo}</svg><div class="tag">${TAG}</div>`;

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { base, browser, close } = await open('art');
  const errors = [];
  async function page(query, { width = 1280, height = 720, scale = 1 } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
    const p = await ctx.newPage(); p.setDefaultTimeout(SLOW); p.on('pageerror', (e) => errors.push(e.message));
    await p.clock.install();
    await p.goto(`${base}?${query}`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__football, null, { polling: 100 });
    await p.clock.runFor(600);
    return p;
  }
  const save = async (p, name, opts = {}) => { await p.screenshot({ path: `${SHOTS}/${name}.jpg`, type: 'jpeg', quality: 86, ...opts }); console.log('wrote', name); };
  const press = async (p, id) => { await p.evaluate(() => { const s = document.getElementById('skip'); if (s && !s.hidden) s.click(); }); await p.evaluate((i) => document.querySelector(`#choices button[data-id="${i}"]`).click(), id); await p.clock.runFor(50); };
  const until = async (p, done) => { for (let i = 0; i < 200; i++) { if (done(await p.evaluate(() => window.__football.lesson()))) return; await p.clock.runFor(100); } throw new Error('timed out'); };
  const bare = (p) => p.addStyleTag({ content: '#ui { display: none !important; }' });

  const menu = await page('intro=off');
  await save(menu, 'menu');
  await menu.context().close();

  // a run: the line-up (also behind the logo), the carry and the tackle
  let p = await page('view=learn');
  await press(p, 'start'); await press(p, 'run'); await p.clock.runFor(2500);
  await save(p, 'play-camera');
  const hide = await bare(p); await p.clock.runFor(100);
  const frame = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  await hide.evaluate((e) => e.remove());
  await press(p, 'go'); await p.keyboard.down('ArrowUp'); await until(p, (v) => v.mode === 'after'); await p.keyboard.up('ArrowUp'); await p.clock.runFor(1500);
  await save(p, 'tackle');
  // and a pass, while the passer looks
  await press(p, 'next'); await p.evaluate(() => window.__football.setDrive({ ballOn: 70, down: 1, toGo: 10 })); await p.clock.runFor(50);
  await press(p, 'pass'); await p.clock.runFor(1500); await press(p, 'go'); await p.clock.runFor(1500);
  await save(p, 'learn-pass');
  await p.context().close();

  // the broadcast: a touchdown from a yard out (played again until the run gets in), its close-up and its replay
  p = await page('view=learn');
  await press(p, 'start');
  const tv = () => p.evaluate(() => window.__football.lesson().tv);
  let big = false;
  for (let n = 0; n < 8 && !big; n++) {
    if (n) await press(p, 'next');
    await p.evaluate(() => window.__football.setDrive({ ballOn: 99, down: 1, toGo: 1, phase: 'down', poss: 0 })); await p.clock.runFor(50);
    await press(p, 'run'); await p.clock.runFor(800); await press(p, 'go'); await p.keyboard.down('ArrowUp'); await until(p, (v) => v.mode === 'after'); await p.keyboard.up('ArrowUp');
    big = !!(await tv());
  }
  if (!big) errors.push('no touchdown for the broadcast pictures');
  else {
    await until(p, (v) => v.tv === 'close'); await p.clock.runFor(1000); await save(p, 'close-up', { animations: 'disabled' });
    await until(p, (v) => v.tv === 'replay'); await p.clock.runFor(1500); await save(p, 'replay', { animations: 'disabled' });
  }
  await p.context().close();

  for (const [name, query, size] of [['player', 'view=sample&pose=stand&turn=0.5', { width: 640 }], ['player-back', 'view=sample&pose=stand&turn=2.7', { width: 640 }], ['high-view', 'view=field&cam=high']]) {
    const s = await page(`${query}&ui=0&quality=high`, size);
    await s.clock.runFor(1000); await save(s, name); await s.context().close();
  }

  // the README banner at 2x, so a Retina screen does not stretch it; the link preview at 1280x640
  const b = await browser.newPage(); await b.goto(base + '?intro=off'); await b.waitForFunction(() => window.__football);
  const logo = await b.evaluate(() => document.getElementById('logo').innerHTML); await b.close();
  for (const [out, scale] of [['docs/banner.jpg', 2], ['public/og.jpg', 1]]) {
    const s = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: scale });
    await s.setContent(banner(frame, logo)); await s.waitForTimeout(300);
    await s.screenshot({ path: path.join(ROOT, out), type: 'jpeg', quality: scale > 1 ? 88 : 84 }); console.log('wrote', out);
    await s.close();
  }
  const i = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await i.setContent(`<body style="margin:0;background:#0a1020"><img width="180" height="180" src="data:image/svg+xml;base64,${fs.readFileSync(path.join(ROOT, 'public/icon.svg')).toString('base64')}">`); await i.waitForTimeout(200);
  await i.screenshot({ path: path.join(ROOT, 'public/apple-touch-icon.png') });
  console.log(`errors: ${errors.join('; ') || 'none'}`);
  await close();
})().catch((e) => { console.error(e); process.exit(1); });
