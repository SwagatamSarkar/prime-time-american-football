// Pictures of the throw, the catch and the tackle, for approval. Writes test-output/actions/*.png. Needs no build.
const { spawn } = require('child_process'), path = require('path'), http = require('http'), fs = require('fs');
const { outDir, SLOW } = require('./lib/browser.cjs');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const PORT = Number(process.env.PORT || 5197), URL_ = `http://localhost:${PORT}/tools/action.html`;
const SHOTS = [
  ...[['1-ready', 0.02], ['2-cocked', 0.11], ['3-release', 0.2], ['4-follow', 0.37]].map(([n, at]) => [`throw-${n}`, { moment: 'throw', pass: true, at }, { on: 'passer', yaw: 1.2, far: 7 }]),
  ['catch-1-reach', { moment: 'catch', pass: true, at: 0.1 }, { yaw: 1.3, far: 7 }],
  ['catch-1b-arrives', { moment: 'catch', pass: true, at: 0.035 }, { yaw: 1.3, far: 7 }],
  ['catch-2-caught-then-down', { moment: 'catch', pass: true, after: 0.3 }, { yaw: 1.3, far: 7 }],
  ['tackle-1-contact', { moment: 'tackle', after: 0.15 }, { yaw: 1.4, far: 7 }],
  ['tackle-2-falling', { moment: 'tackle', after: 0.38 }, { yaw: 1.4, far: 7 }],
  ['tackle-3-down', { moment: 'tackle', after: 1.2 }, { yaw: 1.4, far: 7 }],
  ['sack', { moment: 'sack', pass: true, after: 0.35 }, { yaw: 1.4, far: 7 }],
  ['drop', { moment: 'drop', pass: true, after: 0.4 }, { yaw: 1.3, far: 8 }],
  ['game-camera-after-tackle', { moment: 'tackle', after: 1.2 }, { near: true }],
  ['game-camera-catch', { moment: 'catch', pass: true, at: 0.1 }, {}],
];
(async () => {
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const up = () => new Promise((res) => http.get(URL_, (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false)));
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.setDefaultTimeout(SLOW);
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
    for (const [name, find, look] of SHOTS) {
      await page.goto(URL_);
      await page.waitForFunction(() => window.__shot);
      const got = await page.evaluate(([f, l]) => { const g = window.__shot.find(f); if (g) window.__shot.draw(l); return g; }, [find, look]);
      await page.screenshot({ path: `${outDir('actions')}/${name}.png` });
      console.log(name, JSON.stringify(got));
    }
    // and all of them on one sheet
    const only = SHOTS.filter(([n]) => !n.startsWith('game-camera-catch'));
    const cell = ([n]) => `<figure><img src="data:image/png;base64,${fs.readFileSync(`${outDir('actions')}/${n}.png`).toString('base64')}"><figcaption>${n}</figcaption></figure>`;
    await page.setViewportSize({ width: 1500, height: 800 });
    await page.setContent(`<style>body{margin:0;background:#0b1626;color:#fff;font:14px system-ui;display:grid;grid-template-columns:repeat(3,500px)}figure{margin:0;position:relative;height:282px;overflow:hidden}img{width:500px}figcaption{position:absolute;left:6px;top:4px;background:#000a;padding:2px 6px}</style>${only.map(cell).join('')}`);
    await page.screenshot({ path: `${outDir('actions')}/sheet.png`, fullPage: true });
  } finally { await browser.close(); server.kill(); }
})();
