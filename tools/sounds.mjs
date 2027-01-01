// Renders every sound to a WAV in test-output/sounds, to be listened to, and reports how loud each is. The crowd's murmur
// is in every clip, as it is in the game. Needs Playwright (see tools/lib/browser.cjs).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const out = new URL('../test-output/sounds/', import.meta.url);
mkdirSync(out, { recursive: true });

const server = await createServer({ root: new URL('..', import.meta.url).pathname, server: { port: Number(process.env.PORT || 5311), strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${server.resolvedUrls.local[0]}?intro=off`);
  const names = await page.evaluate(async () => Object.keys((await import('/src/sound.js')).CUES));
  let clipped = 0;
  for (const name of [...names, 'crowd-loud']) {
    const clip = await page.evaluate(async (name) => {
      const { FootballSound, CUES } = await import('/src/sound.js');
      const rate = 44100, seconds = 4;
      const ctx = new OfflineAudioContext(1, rate * seconds, rate);
      window.AudioContext = function () { return ctx; };
      const fx = new FootballSound();
      fx.init();
      // half a second of murmur first, so the compressor has settled as it has in the game
      ctx.suspend(0.5).then(() => { if (name === 'crowd-loud') fx.setPressure(0.55); else CUES[name](fx); ctx.resume(); });
      const data = (await ctx.startRendering()).getChannelData(0);
      let peak = 0, sum = 0;
      for (const v of data) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
      const wav = new DataView(new ArrayBuffer(44 + data.length * 2)), text = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); wav.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true);
      wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true);
      wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, data.length * 2, true);
      data.forEach((v, i) => wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
      let bin = ''; const bytes = new Uint8Array(wav.buffer);
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { peak, rms: Math.sqrt(sum / data.length), wav: btoa(bin) };
    }, name);
    writeFileSync(new URL(`${name}.wav`, out), Buffer.from(clip.wav, 'base64'));
    if (clip.peak >= 0.99) clipped++;
    console.log(`${name.padEnd(11)} peak ${clip.peak.toFixed(2)}  average ${clip.rms.toFixed(3)}`);
  }
  console.log(clipped ? `${clipped} clips reach full scale` : 'no clip reaches full scale');
} finally {
  await browser.close();
  await server.close();
}
