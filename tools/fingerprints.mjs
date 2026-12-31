// A short hash of seeded output, compared with tools/fingerprints.baseline.json. A visual change must not move these.
// Run with --update after a deliberate change to the sim.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { roster } from '../src/roster.js';
import { lineUp } from '../src/playbook.js';
import { playGame } from '../src/sim.js';

const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
const now = Object.fromEntries([1, 2, 3, 'daily'].flatMap((s) => ['home', 'away'].map((side) => [`roster/${s}/${side}`, hash(roster(s, side))])));
for (const unit of ['offense', 'defense']) { now[`roster/1/away/${unit}`] = hash(roster(1, 'away', unit)); now[`formation/${unit}`] = hash(lineUp(unit)); }
for (const s of [1, 2, 3, 'daily']) { const { state, log } = playGame(s); now[`game/${s}`] = hash([state.score, log.map((e) => e.play)]); }
const file = new URL('./fingerprints.baseline.json', import.meta.url);
if (process.argv.includes('--update')) { writeFileSync(file, JSON.stringify(now, null, 2) + '\n'); console.log('fingerprints: baseline written'); process.exit(0); }
const base = JSON.parse(readFileSync(file, 'utf8'));
const moved = Object.keys({ ...base, ...now }).filter((k) => base[k] !== now[k]);
if (moved.length) { console.error('fingerprints moved:', moved.join(', ')); process.exit(1); }
console.log(`fingerprints: ${Object.keys(now).length} match`);
