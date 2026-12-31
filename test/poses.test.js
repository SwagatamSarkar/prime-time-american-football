import test from 'node:test';
import assert from 'node:assert/strict';
import { POSES } from '../src/poses.js';

test('every pose gives both hands and feet as finite points', () => {
  for (const [name, p] of Object.entries(POSES)) for (const k of ['handR', 'handL', 'footR', 'footL']) assert.ok(p[k]?.length === 3 && p[k].every(Number.isFinite), `${name}.${k}`);
});
