// The throw, catch and tackle poses: the numbers the animation is made of.
import test from 'node:test';
import assert from 'node:assert/strict';
import { throwPose, reachPose, carryPose, fallAngles, fallAmount, tacklerOf, droppedBall, RELEASE, THROW_TIME, FLAT, WRAP, DIVING, DOWNED } from '../src/actions.js';
import { POSES } from '../src/poses.js';

const finite = (p) => ['handR', 'handL', 'footR', 'footL'].every((k) => p[k].every(Number.isFinite)) && Number.isFinite(p.hipsY + p.pitch + p.yaw);

test('every action pose gives the rig finite hands, feet and body', () => {
  for (let t = -0.1; t < 1; t += 0.03) assert.ok(finite(throwPose(t)), `throw ${t}`);
  for (const p of [WRAP, DIVING, DOWNED, carryPose(POSES.run, 0.5), reachPose(POSES.run, [2, 3, -4], 1)]) assert.ok(finite(p));
});
test('the throwing hand is behind the head before the release and across the body after it', () => {
  assert.ok(throwPose(0.11).handR[2] < 0 && throwPose(0.11).handR[1] > 1.5);
  assert.ok(throwPose(RELEASE).handR[1] > 1.8);
  assert.ok(throwPose(0.36).handR[0] > 0 && throwPose(0.36).handR[1] < 1.2);
  assert.deepEqual(throwPose(THROW_TIME + 1).handR, throwPose(THROW_TIME).handR);
});
test('the hands go to the ball, as far as an arm reaches', () => {
  const p = reachPose(POSES.run, [0.2, 3, 0.6], 1);
  assert.ok(p.handR[1] > 1.8 && p.handL[1] > 1.8);
  assert.ok(Math.hypot(p.handR[1] - 1.45, p.handR[2]) < 0.7);
  assert.equal(reachPose(POSES.run, [0, 3, 0], 0), POSES.run);
});
test('a man falls the way he was hit, whichever way he faces', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  near(fallAngles([0, 1], 0, 1).pitch, FLAT); // hit from behind: on his face
  near(fallAngles([0, -1], 0, 1).pitch, -FLAT); // hit head on: on his back
  near(fallAngles([0, 1], Math.PI, 1).pitch, -FLAT);
  near(fallAngles([1, 0], 0, 1).roll, -FLAT); // toward his left
  assert.equal(fallAmount(0), 0);
  assert.equal(fallAmount(2), 1);
});
test('the tackler is the nearest free opponent within reach', () => {
  const man = (side, x, z, extra = {}) => ({ side, x, z, ...extra });
  const c = man('offense', 0, 0), blocked = man('defense', 0, 0.5, { blocker: {} }), free = man('defense', 1, 0), far = man('defense', 9, 0);
  assert.equal(tacklerOf([c, blocked, free, far], c), free);
  assert.equal(tacklerOf([c, far], c), null);
});
test('a dropped pass falls, moves on and comes to rest on the grass', () => {
  const start = droppedBall([0, 1.8, 0], [0, 10], 0), later = droppedBall([0, 1.8, 0], [0, 10], 3);
  assert.deepEqual(start, [0, 1.8, 0]);
  assert.ok(Math.abs(later[1] - 0.09) < 1e-9 && later[2] > 1);
});
