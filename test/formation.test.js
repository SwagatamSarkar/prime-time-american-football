import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMATIONS, lineUp, YARD } from '../src/playbook.js';
import { roster } from '../src/roster.js';
import { POSES } from '../src/poses.js';
import { NFL } from '../src/rules/nfl.js';
import { playCamera } from '../src/director.js';

const all = [...lineUp('offense'), ...lineUp('defense')];

test('11 a side, each with a roster entry and a known stance', () => {
  for (const unit of ['offense', 'defense']) assert.equal(lineUp(unit).length, roster(1, 'home', unit).length);
  assert.equal(all.length, 22);
  for (const p of all) assert.ok(POSES[p.stance], p.stance);
});
test('each side stays on its own side of the ball, inside the sidelines', () => {
  for (const p of lineUp('offense')) assert.ok(p.z < 0, p.pos);
  for (const p of lineUp('defense')) assert.ok(p.z > 0, p.pos);
  for (const p of all) assert.ok(Math.abs(p.x) < (NFL.field.width / 2) * YARD, p.pos);
});
test('seven of the offense are on the line of scrimmage', () => {
  assert.equal(FORMATIONS.offense.slots.filter(([, , z]) => z >= -1.2).length, 7);
});
test('no two players stand on the same spot', () => {
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.8, `${a.pos} and ${b.pos}`)));
});
test('the linemen in the formation are the roster\'s linemen', () => {
  const men = roster(1, 'home', 'offense');
  lineUp('offense').forEach((p, i) => assert.equal(['LT', 'LG', 'C', 'RG', 'RT'].includes(p.pos), men[i].build === 'line', p.pos));
  const d = roster(1, 'home', 'defense');
  lineUp('defense').forEach((p, i) => assert.equal(['DE', 'DT'].includes(p.pos), d[i].build === 'line', p.pos));
});
test('the play camera is behind the offense and frames at least 30 m at every screen shape', () => {
  for (const aspect of [4 / 3, 16 / 9, 844 / 390, 568 / 320]) {
    const c = playCamera(all, aspect);
    assert.ok(c.position[2] < Math.min(...all.map((p) => p.z)));
    assert.ok(2 * c.distance * Math.tan((15 * Math.PI) / 180) * aspect >= 30 - 1e-9);
  }
});
