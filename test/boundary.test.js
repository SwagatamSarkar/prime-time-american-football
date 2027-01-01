import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PURE = ['roster', 'poses', 'device', 'playbook', 'director', 'rules/nfl', 'rules/game', 'rules/penalties', 'agents', 'ending', 'specialteams', 'readout', 'ball', 'plays', 'play', 'kicks', 'coach', 'sim', 'anim', 'lesson', 'brand', 'dodge', 'meters', 'smooth', 'commentary', 'teams', 'look'];
test('pure modules import neither three.js nor the DOM, and use no Math.random', () => {
  for (const m of PURE) {
    const code = readFileSync(`src/${m}.js`, 'utf8');
    assert.ok(!/from 'three/.test(code), m);
    assert.ok(!/\bdocument\.|\bwindow\.|Math\.random/.test(code), m);
  }
});
