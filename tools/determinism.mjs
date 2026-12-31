// The same seed must give the same result in separate processes: rosters and whole games.
import { execFileSync } from 'node:child_process';
const code = "import {roster} from './src/roster.js'; import {playGame} from './src/sim.js'; console.log(JSON.stringify([1,2,'daily'].map((s)=>{const g=playGame(s); return [roster(s,'home'),roster(s,'away'),g.state.score,g.log.map((e)=>e.play)];})))";
const run = () => execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1 << 26 });
if (run() !== run()) { console.error('determinism: FAILED'); process.exit(1); }
console.log('determinism: ok (seeded rosters and games)');
