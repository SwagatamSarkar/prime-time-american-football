import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kickPath, CROSS, PAST, WIDE } from '../src/kickview.js';
import { flight } from '../src/ball.js';
import { NFL } from '../src/rules/nfl.js';
import { kickShot } from '../src/director.js';

const POSTS = 25, HALF = NFL.field.goal.width / 2;
const kick = (x, z, good) => ({ f: flight([0, -8], [x, z], 2.2, 0.2), good });
const end = (k) => kickPath(k, 20, POSTS);

test('a good kick crosses the posts between the uprights, over the bar, and flies on', () => {
  const k = kick(2.5, POSTS, true), [x, y, z] = kickPath(k, k.f.time, POSTS);
  assert.ok(Math.abs(z - POSTS) < 1e-9 && Math.abs(x) < HALF && Math.abs(y - CROSS) < 1e-9 && y > NFL.field.goal.crossbar + 1);
  assert.equal(end(k)[2], POSTS + PAST);
  assert.equal(end(k)[1], 0.1);
  assert.ok(kickPath(k, k.f.time * 1.1, POSTS)[1] > 1, 'still in the air behind the posts');
});

test('a wide kick passes outside the uprights and a short one comes down before them', () => {
  const [x, , z] = kickPath(kick(2.8, POSTS, false), 2.2, POSTS);
  assert.ok(Math.abs(x) >= WIDE - 1e-9 && Math.abs(z - POSTS) < 1e-9);
  assert.deepEqual(end(kick(-1, POSTS - 4, false)), [-1, 0.1, POSTS - 4]);
});

test('the kick camera keeps the posts whole, upright and sideways', () => {
  const posts = { z: 30, half: 2.8, top: 13.7 }, spot = { x: 0, z: -7 };
  for (const aspect of [0.46, 16 / 9]) {
    const cam = kickShot(spot, posts, aspect);
    assert.ok(cam.position[2] < spot.z && cam.position[1] > 0.5 && cam.position[1] < 12, 'behind the kicker and low');
    const f = cam.target.map((v, i) => v - cam.position[i]), len = Math.hypot(...f), tan = Math.tan((15 * Math.PI) / 180);
    const [, fy, fz] = f.map((v) => v / len);
    for (const p of [[-posts.half, posts.top, posts.z], [posts.half, posts.top, posts.z], [0, 0, posts.z]]) {
      const q = p.map((v, i) => v - cam.position[i]), depth = q[1] * fy + q[2] * fz, up = q[1] * fz - q[2] * fy;
      assert.ok(Math.abs(q[0]) < depth * tan * aspect && Math.abs(up) < depth * tan);
    }
  }
});
