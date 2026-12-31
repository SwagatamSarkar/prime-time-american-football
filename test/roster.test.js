import test from 'node:test';
import assert from 'node:assert/strict';
import { roster, BUILDS } from '../src/roster.js';
import { tierFor, lodFor, isPhone } from '../src/device.js';

test('a roster has 11 players with unique numbers', () => {
  const r = roster(1);
  assert.equal(r.length, 11);
  assert.equal(new Set(r.map((p) => p.number)).size, 11);
});
test('the same seed gives the same roster, another seed a different one', () => {
  assert.deepEqual(roster(7), roster(7));
  assert.notDeepEqual(roster(7), roster(8));
});
test('linemen are thicker than everyone else', () => {
  const r = roster(3);
  const thinnest = Math.min(...r.filter((p) => p.build === 'line').map((p) => p.girth));
  assert.ok(r.filter((p) => p.build !== 'line').every((p) => p.girth < thinnest));
  assert.ok(BUILDS.line.girth > BUILDS.qb.girth);
});
test('phones stay on Low whatever the setting; full detail on Standard and High', () => {
  for (const s of ['auto', 'low', 'standard', 'high']) assert.equal(tierFor(s, { phone: true }), 'low');
  assert.equal(lodFor('standard'), 0);
  assert.equal(lodFor('high'), 0);
  assert.equal(lodFor('low'), 2);
  assert.ok(isPhone('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile'));
  assert.ok(!isPhone('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'));
});
