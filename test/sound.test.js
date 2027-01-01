import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSound, crowdLevel, playSounds, CUES } from '../src/sound.js';

test('the crowd is loudest when the visitors face a late down', () => {
  const at = (down, hostHasBall, ballOn = 40) => crowdLevel({ phase: 'down', down, ballOn }, hostHasBall);
  assert.ok(at(3, false) > at(3, true));
  assert.ok(at(3, true) > at(1, true));
  assert.ok(at(1, true, 90) > at(1, true));
  assert.ok(at(4, false, 99) <= 0.55);
});

test('the crowd is the home crowd, and music plays only for the home side', () => {
  const td = { kind: 'td', good: true };
  assert.deepEqual(playSounds({}, { big: td, hostHasBall: true }), { crowd: ['cheer', 1], music: 'fanfare' });
  assert.deepEqual(playSounds({}, { big: td, hostHasBall: false }), { crowd: ['groan', 1], music: null });
  const pick = { kind: 'turnover', good: false };
  assert.equal(playSounds({}, { big: pick, hostHasBall: false }).crowd[0], 'cheer');
  assert.equal(playSounds({}, { big: pick, hostHasBall: true }).crowd[0], 'groan');
  assert.equal(playSounds({ incomplete: true }, { hostHasBall: false }).crowd[0], 'cheer');
  assert.equal(playSounds({}, { first: true, hostHasBall: true }).music, 'first');
  assert.deepEqual(playSounds({ type: 'run' }, {}), { crowd: null, music: null });
});

test('every cue the game asks for exists', () => {
  const asked = ['learn', 'dodgeview'].flatMap((f) => [...readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').matchAll(/sound\.play\(([^;]*?)\);/g)])
    .flatMap((m) => [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1])).filter((n) => !['scrimmage'].includes(n));
  assert.ok(asked.length > 10);
  for (const name of asked) assert.ok(CUES[name], name);
});

test('without a touch nothing plays and nothing breaks', () => {
  const s = createSound();
  for (const name of Object.keys(CUES)) s.play(name);
  s.react({ crowd: ['cheer', 1], music: 'fanfare' }); s.crowd(0.3); s.swell(1);
  assert.equal(s.on, true);
  assert.equal(s.toggle(), false);
  s.dispose();
});
