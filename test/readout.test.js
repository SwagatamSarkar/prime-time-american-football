import test from 'node:test';
import assert from 'node:assert/strict';
import { FrameStats } from '@prime-time/engine/render/perf.js';
import { readoutLines } from '../src/readout.js';

const info = { calls: 256, triangles: 401562, work: 6.25, tier: 'low', pixelRatio: 1.5, width: 844, height: 390 };

test('a steady 30 fps reads as 30, and one long frame shows in the slowest 1%', () => {
  const s = new FrameStats();
  for (let i = 0; i < 99; i++) s.push(1000 / 30);
  assert.equal(readoutLines(s, info)[0], '30 fps · slowest 1% 30 fps');
  s.push(100); s.push(100);
  assert.match(readoutLines(s, info)[0], /slowest 1% 10 fps/);
});
test('before any frame it shows dashes, not zero or infinity', () => {
  assert.equal(readoutLines(new FrameStats(), info)[0], '-- fps · slowest 1% -- fps');
});
test('draw calls, triangles, tier and resolution are shown', () => {
  const [, calls, rest] = readoutLines(new FrameStats(), info);
  assert.equal(calls, '256 draw calls · 0.40M triangles');
  assert.match(rest, /low · 844×390 at 1\.5x/);
});
