import test from 'node:test';
import assert from 'node:assert/strict';
import { wantsIntro } from '../src/intro.js';
import { logo, BALLS } from '../src/brand.js';

test('the intro plays for people, not for automated browsers or direct links, unless forced', () => {
  const q = (s) => new URLSearchParams(s);
  assert.equal(wantsIntro(q(''), false), true);
  for (const s of ['intro=off', 'nosplash', 'view=field']) assert.equal(wantsIntro(q(s), false), false, s);
  assert.equal(wantsIntro(q(''), true), false);
  assert.equal(wantsIntro(q('intro=on'), true), true);
});
test('the logo and balls are complete markup', () => {
  for (const s of [logo(), logo(true), ...Object.values(BALLS).map((b) => b(50))]) assert.ok(s.length > 100 && !/undefined|NaN/.test(s));
});
