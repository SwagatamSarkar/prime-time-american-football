// The playbook's pictures: every play has one, with its name and a line about it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { diagram, pages, describe } from '../src/diagram.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';

test('every play is on a page, with a name, a note and a picture', () => {
  for (const [side, plays] of [['offense', OFFENSE_PLAYS], ['defense', DEFENSE_PLAYS]]) {
    assert.deepEqual(pages(side).flatMap(([, keys]) => keys).sort(), Object.keys(plays).sort());
    for (const key of Object.keys(plays)) {
      const { label, note } = describe(side, key), svg = diagram(side, key);
      assert.ok(label && note, key);
      assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), key);
    }
  }
});
