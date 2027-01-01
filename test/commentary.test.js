import test from 'node:test';
import assert from 'node:assert/strict';
import { review } from '../src/commentary.js';

test('a short throw says so, and what to do', () => {
  const v = review({ incomplete: true }, 0, 'offense', { thrown: { open: true, power: 8, far: 20 } });
  assert.ok(v.bad.includes('The throw was short.') && v.good.includes('You picked an open man.'));
  assert.match(v.tip, /longer/);
});
test('a long run with a cut is all good', () => {
  const v = review({}, 12, 'offense', { cutAsked: true, cut: true });
  assert.deepEqual(v.bad, []);
  assert.equal(v.good.length, 2);
});
test('defending reads the same gain the other way round', () => {
  assert.ok(review({}, 12, 'defense').bad.length && review({}, 1, 'defense').good.length);
});
