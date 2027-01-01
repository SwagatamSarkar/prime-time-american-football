// Browser smoke run: menu, sample view, every pose, build and kit, a lost and restored WebGL context, no console errors.
const { open, outDir, logPage, SLOW } = require('./lib/browser.cjs');
(async () => {
  const { base, browser, close } = await open('smoke');
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(SLOW);
    logPage(page, 'smoke');
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    // the intro, forced on: tap to start, the studio ident, the game's logo, then the menu
    await page.goto(base + '?intro=on', { waitUntil: 'domcontentloaded' });
    for (const phase of ['tap', 'studio', 'game']) {
      await page.waitForSelector(`#intro[data-phase="${phase}"]`);
      if (phase !== 'tap') await page.waitForTimeout(2800);
      await page.screenshot({ path: outDir('smoke') + `/intro-${phase}.png` });
      if (phase !== 'studio') await page.click('#intro'); // the ident moves on by itself
    }
    await page.waitForSelector('#intro', { state: 'detached' });
    // teams and stadium: a college night game away from home, then back to the default
    await page.click('#toSetup');
    await page.click('#setupLeague [data-v="college"]'); await page.selectOption('#setupTeam', 'owls'); await page.selectOption('#setupOpponent', 'yetis');
    await page.click('#setupWhere [data-v="false"]'); await page.click('#setupTime [data-v="night"]'); await page.click('#setupDone');
    if (!(await page.textContent('#toSetup')).includes('Owls vs Yetis')) errors.push('setup: the menu does not show the matchup');
    await page.waitForFunction(() => window.__football.frames > 2);
    await page.screenshot({ path: outDir('smoke') + '/menu-night.png' });
    await page.click('#toSetup'); await page.screenshot({ path: outDir('smoke') + '/setup.png' });
    await page.click('#setupLeague [data-v="pro"]'); await page.click('#setupWhere [data-v="true"]'); await page.click('#setupTime [data-v="day"]'); await page.click('#setupDone');
    await page.click('#toSample');
    for (const id of ['#poses button', '#builds button']) { const n = await page.locator(id).count(); for (let i = 0; i < n; i++) await page.locator(id).nth(i).click(); }
    for (const id of ['#kit', '#gear', '#gear', '#detail', '#detail', '#close']) await page.click(id);
    await page.waitForFunction(() => window.__football.frames > 2);
    await page.screenshot({ path: outDir('smoke') + '/sample.png' });
    // the field: 22 players, all in the play camera's frame, both cameras, both detail levels, and the sample again afterwards
    await page.click('#back'); await page.click('#toField');
    const after = await page.evaluate(() => window.__football.frames);
    await page.waitForFunction((n) => window.__football.frames > n + 2, after);
    const men = await page.evaluate(() => window.__football.players());
    if (men.length !== 22) errors.push(`field: ${men.length} players`);
    if (men.some((p) => Math.abs(p.x) > 1 || Math.abs(p.y) > 1)) errors.push('field: a player is outside the play camera');
    await page.waitForFunction(() => /fps.*\n\d+ draw calls/.test(document.getElementById('readout').textContent));
    await page.screenshot({ path: outDir('smoke') + '/field.png' });
    await page.click('#stats'); if (await page.isVisible('#readout')) errors.push('field: the readout does not hide'); await page.click('#stats');
    for (const id of ['#high', '#high', '#fieldDetail', '#fieldDetail']) await page.click(id);
    await page.click('#fieldBack'); await page.selectOption('#quality', 'low'); await page.click('#toField');
    await page.click('#fieldBack'); await page.selectOption('#quality', 'standard'); await page.click('#toSample');
    await page.click('#back');
    // the guided drive: a run and a pass played through to their result
    await page.selectOption('#quality', 'low'); // software GL is slow, and the plays run in real time
    await page.setViewportSize({ width: 640, height: 360 });
    await page.click('#toLearn');
    const press = (id) => page.click(`#choices button[data-id="${id}"]`);
    // teams can be changed from inside a game: the drive is set up again with the new ones
    await press('teams'); await page.click('#setupTime [data-v="dusk"]'); await page.click('#setupDone');
    await press('teams'); await page.click('#setupTime [data-v="day"]'); await page.click('#setupDone');
    await press('start');
    for (const id of ['run', 'pass']) {
      await press(id); await press('go');
      if (id === 'pass') { await page.waitForFunction(() => window.__football.lesson().t > 1);
        // throw by tapping a receiver, as on a phone; the play slows while the passer holds the ball
        const [x, y] = (await page.evaluate(() => window.__football.lesson().receivers))[2];
        await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
        await page.waitForFunction(() => window.__football.lesson().thrown || window.__football.lesson().mode === 'after');
      }
      else await page.keyboard.down('ArrowUp');
      await page.waitForFunction(() => window.__football.lesson().mode === 'after');
      await page.keyboard.up('ArrowUp');
      await page.screenshot({ path: outDir('smoke') + `/learn-${id}.png` });
      await press('next');
    }
    // defending: one play, with the steered man pushed, a dive and a switch
    await page.click('#learnBack'); await page.click('#toLearn');
    await press('defend'); await press('book'); // the play is picked from the playbook
    await page.screenshot({ path: outDir('smoke') + '/book.png' });
    await page.click('#book [data-id="zone"]'); await press('go');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__football.lesson().t > 0.5);
    await page.screenshot({ path: outDir('smoke') + '/defend-live.png' });
    await press('switch'); await press('dive');
    await page.waitForFunction(() => window.__football.lesson().mode === 'after');
    await page.keyboard.up('ArrowUp');
    await page.screenshot({ path: outDir('smoke') + '/defend.png' });
    await page.click('#learnBack');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.selectOption('#quality', 'auto');
    await page.click('#toField');
    await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'); window.__lose = gl.getExtension('WEBGL_lose_context'); window.__lose.loseContext(); });
    await page.waitForSelector('#glpanel', { state: 'visible' });
    await page.evaluate(() => window.__lose.restoreContext());
    await page.getByRole('button', { name: 'Continue' }).click();
    const before = await page.evaluate(() => window.__football.frames);
    await page.waitForFunction((n) => window.__football.frames > n + 1, before);
  } catch (e) { errors.push(e.stack || e.message); }
  await close();
  if (errors.length) { console.error('smoke: FAILED\n' + errors.join('\n')); process.exit(1); }
  console.log('smoke: ok');
})();
