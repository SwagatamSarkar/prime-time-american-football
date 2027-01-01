// The 22 players in formation. View only: who they are is roster.js, where they stand is playbook.js.
import { createPlayer } from './rigfigures.js';
import { POSES } from './poses.js';
import { KITS, roster } from './roster.js';
import { lineUp } from './playbook.js';

export function createTeams(scene, shop, { seed = 1, sculpted = true, kits = { home: 'home', away: 'away' } } = {}) {
  const players = [['offense', 'home'], ['defense', 'away']].flatMap(([unit, side]) => {
    const men = roster(seed, side, unit);
    return lineUp(unit).map((at, i) => {
      const man = men[i];
      const spec = { ...man, visor: at.pos === 'WR' || at.pos === 'CB', stubble: man.build === 'line' ? 1 : 0 };
      const player = createPlayer(scene, { kit: typeof kits[side] === 'string' ? KITS[kits[side]] : kits[side], spec, shop, sculpted, localLook: true });
      player.figure.root.position.set(at.x, 0, at.z);
      player.figure.root.rotation.y = at.turn;
      const base = POSES[at.stance];
      return { player, at, unit, number: man.number, base, pose: { ...base }, phase: i * 1.7 + (unit === 'offense' ? 0 : 0.9) };
    });
  });
  let t = 0;
  return {
    players,
    /** Every player is posed every frame, with a small breathing sway, so the readout measures a live scene. */
    update(dt) {
      t += dt;
      for (const p of players) { p.pose.hipsY = p.base.hipsY + Math.sin(t * 2.2 + p.phase) * 0.008; p.player.pose(p.pose, dt); }
    },
    setLod(level) { for (const p of players) p.player.figure.setLod(level); },
    dispose() { for (const p of players) p.player.dispose(); },
  };
}
