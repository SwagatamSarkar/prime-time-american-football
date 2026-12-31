import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
const manifest = readFileSync('ASSET_MANIFEST.md', 'utf8');

test('every file in public/ has a row in ASSET_MANIFEST.md', () => {
  assert.deepEqual(walk('public').filter((f) => !manifest.includes(`| \`${f}\` |`)), []);
});
test('no PDF is in the repo (rulebooks are copyrighted and the repo is public)', () => {
  const all = ['src', 'public', 'docs', 'test', 'tools'].flatMap(walk);
  assert.deepEqual(all.filter((f) => /\.pdf$/i.test(f)), []);
});
