// Pictures of the guided drive's cameras, on a desktop screen and an upright and a sideways phone. Build first.
// The page's clock is held, so each picture is of an exact moment. Writes test-output/views/*.png.
// `node tools/views.cjs [desktop|upright|sideways]`
const { open, outDir, SLOW } = require('./lib/browser.cjs');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const SCREENS = {
  desktop: { viewport: { width: 1280, height: 720 } },
  upright: { viewport: { width: 390, height: 844 }, userAgent: UA, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  sideways: { viewport: { width: 844, height: 390 }, userAgent: UA, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};
(async () => {
  const only = process.argv.slice(2);
  const { base, browser, close } = await open('views');
  try {
    for (const [screen, opts] of Object.entries(SCREENS)) {
      if (only.length && !only.includes(screen)) continue;
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      page.setDefaultTimeout(SLOW);
      page.on('pageerror', (e) => console.error(e.message));
      await page.clock.install();
      await page.goto(`${base}?view=learn`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__football, null, { polling: 100 });
      const run = (ms) => page.clock.runFor(ms);
      const info = () => page.evaluate(() => window.__football.lesson());
      // each picture also says whether the ball is off the screen, and whether it or a player is under a card, prompt or button
      const hidden = () => page.evaluate(() => {
        const { ball: [x, y], men } = window.__football.lesson();
        const cards = [...document.querySelectorAll('#learn .panel, #learn button, #card, #bug, #banner div, #rtag, #skip, #review, #help, #meter, #cue, #feedback, #keys')].filter((e) => !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim() && getComputedStyle(e).display !== 'none');
        const under = (px, py) => cards.find((e) => {
          const range = document.createRange(); range.selectNodeContents(e);
          const r = (e.id === 'cue' || e.id === 'feedback' ? range : e).getBoundingClientRect();
          return r.width && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
        });
        const name = (e) => e.id || e.className || e.textContent.trim();
        const out = [];
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) out.push(`ball off screen (${Math.round(x)}, ${Math.round(y)})`);
        else if (under(x, y)) out.push(`ball under ${name(under(x, y))}`);
        const covered = men.map(([px, py]) => under(px, py)).filter(Boolean).map(name);
        if (covered.length) out.push(`${covered.length} players under ${[...new Set(covered)].join(', ')}`);
        return out.join('; ');
      });
      const shot = async (name) => { await run(34); await page.screenshot({ path: `${outDir('views')}/${screen}-${name}.png`, animations: 'disabled' }); const h = await hidden(); if (h) console.log(`${screen}-${name}: ${h}`); };
      const press = async (id) => { await page.evaluate(() => { const s = document.getElementById('skip'); if (s && !s.hidden) s.click(); }); await run(50); await page.evaluate((i) => document.querySelector(`#choices button[data-id="${i}"]`).click(), id); await run(50); };
      const until = async (done, ms = 100) => { for (let i = 0; i < 200; i++) { const v = await info(); if (done(v)) return v; await run(ms); } throw new Error(`${screen}: timed out`); };
      await press('start'); await run(900); await shot('00-opening');
      // a run, steered straight ahead
      await press('run'); await run(1500); await shot('1-run-ready');
      await press('go'); await page.keyboard.down('ArrowUp'); await run(1600); await shot('2-run-carry');
      await until((v) => v.mode === 'after'); await page.keyboard.up('ArrowUp'); await run(1500); await shot('3-run-after');
      // a pass: look at it while the passer holds the ball, then throw
      await press('next'); await page.evaluate(() => window.__football.setDrive({ ballOn: 70, down: 1, toGo: 10 })); await run(50);
      await press('pass'); await run(1500); await shot('4-pass-ready');
      await press('go'); await run(1500); await shot('5-pass-looking');
      const [x, y] = (await info()).receivers[2];
      await page.mouse.move(x, y); await page.mouse.down(); await run(700); await page.mouse.up(); await run(500); await shot('6-pass-in-air');
      await until((v) => v.mode === 'after'); await run(1500); await shot('7-pass-after');
      // the same pass again, from the replay's camera
      await press('replay'); await run(1200); await shot('7b-pass-replay'); await run(1600); await shot('7c-pass-replay-later');
      // a field goal: the meter, the flight and the result
      await press('next'); await page.evaluate(() => window.__football.setDrive({ phase: 'down', poss: 0, ballOn: 75, down: 4, toGo: 6 })); await run(50);
      await press('kick'); await run(1200); await shot('8-kick-ready');
      // two presses for a good kick: power at 0.85, then the middle of the aim bar
      const space = () => page.keyboard.press(' ');
      await press('go'); await run(1000); await shot('9-kick-meter'); await space(); await run(421); await space();
      for (const [name, ms] of [['10-kick-snap', 700], ['11-kick-rising', 1300], ['12-kick-flying', 800], ['13-kick-posts', 700]]) { await run(ms); await shot(name); }
      await until((v) => v.mode === 'after'); await run(500); await shot('14-kick-past'); await run(1500); await shot('15-kick-after');
      await run(1500); await shot('15b-kick-replay');
      await press('next'); await run(1500); await shot('15c-summary');
      // a touchdown from a yard out: the banner, the close-up, the replay and the review after it. The drive is played again until the run gets in.
      let big = false;
      for (let n = 0; n < 8 && !big; n++) {
        await press(n ? 'next' : 'again');
        await run(300); await page.evaluate(() => window.__football.setDrive({ ballOn: 99, down: 1, toGo: 1, phase: 'down', poss: 0 })); await run(50);
        await press('run'); await run(800); await press('go'); await page.keyboard.down('ArrowUp'); await until((v) => v.mode === 'after', 50); await page.keyboard.up('ArrowUp');
        big = !!(await info()).tv;
      }
      const stage = (name) => until((v) => v.tv === name, 50);
      if (big) {
        await run(700); await shot('19-big-banner');
        await stage('close'); await run(900); await shot('20-big-closeup');
        await stage('replay'); await run(900); await shot('21-big-replay'); await run(2200); await shot('22-big-replay-later');
        await until((v) => !v.tv, 200); await run(1200); await shot('23-big-review');
      } else console.log(`${screen}: no touchdown in 8 tries`);
      // defending: the line-up, their pass, and the chase
      await page.evaluate(() => document.getElementById('learnBack').click()); await run(100);
      await page.evaluate(() => document.getElementById('toLearn').click()); await run(200);
      await press('defend'); await press('zone'); await run(1500); await shot('16-defend-ready');
      await press('go'); await run(1400); await shot('17-defend-live'); await run(1600); await shot('18-defend-later');
      await ctx.close();
    }
  } finally { await close(); }
})();
