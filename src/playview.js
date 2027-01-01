// A set-up play on screen: where each player stands, how he moves, and where the ball is. View only; it reads the play
// and never changes it. The poses for throws, catches and tackles are actions.js.
import * as THREE from 'three';
import { YARD } from './playbook.js';
import { ballPosition } from './play.js';
import { ballAt } from './ball.js';
import { poseFor, cadence } from './anim.js';
import { createFlow } from './flow.js';
import { POSES } from './poses.js';
import * as act from './actions.js';
import { kickPath } from './kickview.js';
import { NFL } from './rules/nfl.js';

const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

/** The quarterback still looking to throw, or faking it: the ball is in both hands. */
const passer = (play, man) => man !== play.carrier && (play.O?.type === 'pass' || !!play.O?.draw);

/** `ball` is the field's ball; `players` below is `createTeams().players`. */
export function createPlayView({ ball }) {
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  let air = null, since = 0, end = null;
  // the path of a place kick, left behind the ball so it can be followed against the crowd and seen to go through
  const dotGeo = new THREE.SphereGeometry(0.11, 8, 6), dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const dots = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(dotGeo, dotMat); m.visible = false; ball.parent?.add(m); return m; });
  const trace = (kick, now, posts, z0) => dots.forEach((m, i) => {
    const t = (i + 1) * 0.11;
    m.visible = t < now - 0.05;
    if (!m.visible) return;
    const [x, y, z] = kickPath(kick, t, posts);
    m.position.set(x * YARD, y * YARD, z0 + z * YARD);
    m.visible = y > 0.15;
  });

  /** A new play: forget the last one. */
  function reset(players) {
    air = null; since = 0; end = null;
    for (const m of dots) m.visible = false;
    ball.rotation.set(0, 0, 0);
    players.forEach((t, i) => {
      t.run ??= i * 0.37; t.fall = 0; t.lean = 0; t.flow ??= createFlow(); t.flow.reset(); t.flow.step(POSES[t.at.stance], 'stance', 0);
      t.player.figure.root.rotation.x = t.player.figure.root.rotation.z = 0;
    });
  }

  const toLocal = (root, x, y, z) => { root.updateMatrixWorld(true); return root.worldToLocal(v.set(x, y, z)).toArray(); };
  const toWorld = (root, at) => { root.updateMatrixWorld(true); return root.localToWorld(v.fromArray(at)); };

  /** How the play ended: who has the ball, whether he was brought down, and by whom. */
  function ending(play, players, stands) {
    const r = play.done, holder = play.holder;
    const downed = !stands && holder && play.kind === 'scrimmage' && !r.incomplete && !r.td && !r.outOfBounds;
    const out = { holder, downed, tackler: downed ? act.tacklerOf(play.men, holder) : null, dir: [0, 1] };
    if (!downed) return out;
    const root = players[play.men.indexOf(holder)].player.figure.root, x = out.tackler;
    const going = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
    if (x) {
      const hx = holder.x - x.x, hz = holder.z - x.z, d = Math.hypot(hx, hz) || 1;
      out.dir = [(hx / d) * 0.8 + going[0] * 0.5, (hz / d) * 0.8 + going[1] * 0.5];
    } else out.dir = going;
    return out;
  }

  /**
   * Draw the play. `z0` is the line of scrimmage in world metres, `over` is set once the play has ended, and `stands`
   * says the man with the ball stays on his feet whatever the result (a try). Returns the ball's world position.
   */
  function update(play, players, { dt, z0, over, stands = false }) {
    if (play.air) air = play.air;
    if (over) { since += dt; end ??= ending(play, players, stands); }
    const thrown = play.thrownAt === undefined ? Infinity : play.t - play.thrownAt + since;
    const flying = play.air;

    players.forEach((t, i) => {
      const man = play.men[i], root = t.player.figure.root;
      const vx = over ? 0 : man.vx * YARD, vz = over ? 0 : man.vz * YARD, speed = Math.hypot(vx, vz);
      let x = man.x * YARD, z = z0 + man.z * YARD, facing = root.rotation.y;
      const thrower = air?.from === man && thrown < act.THROW_TIME;
      const tackler = over && end.tackler === man, downed = over && end.downed && end.holder === man;
      // the two the ball is going to: the man it was thrown to, and any defender close enough to contest it
      const near = flying && !thrower && (flying.receiver === man || (man.side === 'defense' && !man.blocker && Math.hypot(man.x - flying.f.to[0], man.z - flying.f.to[1]) < 1.8));

      const was = facing;
      if (thrower && !downed) facing = turn(facing, Math.atan2(air.f.to[0] - man.x, air.f.to[1] - man.z), dt * 14);
      else if (tackler) facing = turn(facing, Math.atan2(end.holder.x - man.x, end.holder.z - man.z), dt * 16);
      else if (speed > 0.7) facing = turn(facing, Math.atan2(vx, vz), dt * 10);

      // a beaten tackler and a diving one go down for a moment
      t.fall += ((!over && (man.down > 0.75 || man.dive > 0) ? 1 : over && t.fall > 0.5 && !downed && !tackler ? 1 : 0) - t.fall) * Math.min(1, dt * 8);
      let pitch = t.fall * act.FLAT * 0.93, roll = 0, lift = t.fall * 0.15;

      // lean into a turn at speed
      const spin = dt > 0 ? Math.atan2(Math.sin(facing - was), Math.cos(facing - was)) / dt : 0;
      t.lean += (Math.max(-0.22, Math.min(0.22, spin * speed * 0.012)) - t.lean) * Math.min(1, dt * 7);
      roll = -t.lean * (1 - t.fall);
      if (speed > 0.3) t.run += cadence(speed) * dt;
      const holding = man === play.holder, gather = play.caughtAt === undefined ? 0 : 1 - (play.t - play.caughtAt + since) / 0.35;
      let pose = poseFor({ stance: t.at.stance, live: true, speed, phase: t.run, carrying: false, blocking: !!(man.engaged || man.blocker), scale: Math.abs(root.scale.y) });
      let move = man.engaged || man.blocker ? 'block' : speed < 0.7 ? 'stand' : 'run';
      if (holding && man === play.carrier) { pose = act.carryPose(pose, Math.max(0, gather)); move += ' carry'; }
      else if (holding && passer(play, man)) pose = { ...act.throwPose(0), footR: pose.footR, footL: pose.footL, hipsY: pose.hipsY };
      if (t.fall > 0.05) pose = act.blend(pose, act.DIVING, t.fall);
      if (thrower) { pose = act.throwPose(thrown); move = 'throw'; }

      if (near) {
        const left = flying.f.time - flying.t;
        const k = 1 - left / act.REACH_TIME;
        if (k > 0) {
          root.position.set(x, 0, z); root.rotation.set(0, facing, 0);
          const [bx, by, bz] = ballAt(flying.f, flying.f.time);
          pose = act.reachPose(pose, toLocal(root, bx * YARD, by * YARD, z0 + bz * YARD), k);
          move = 'reach';
        }
      }
      // hands stay out for a moment after a pass that was not held
      if (over && play.done.incomplete && air?.receiver === man && since < 0.5) {
        root.position.set(x, 0, z); root.rotation.set(0, facing, 0);
        const [bx, by, bz] = ballAt(air.f, air.f.time);
        pose = act.reachPose(pose, toLocal(root, bx * YARD, by * YARD - since * 1.5, z0 + bz * YARD), 1 - since / 0.5);
      }

      if (downed || tackler) {
        move = tackler ? 'wrap' : 'downed';
        const amount = act.fallAmount(since - 0.08), dir = end.dir, dl = Math.hypot(...dir) || 1;
        const slide = (1 - Math.exp(-since * 4)) * 0.7;
        ({ pitch, roll } = act.fallAngles(dir, facing, amount));
        lift = amount * 0.2;
        if (tackler) {
          // he closes the last of the gap and goes down on the same line, just behind
          const hx = end.holder.x * YARD - (dir[0] / dl) * 0.6, hz = z0 + end.holder.z * YARD - (dir[1] / dl) * 0.6, k = act.smooth(since / 0.18);
          x += (hx - x) * k; z += (hz - z) * k;
          pose = act.blend(pose, act.WRAP, act.smooth(since / 0.12));
          lift += amount * 0.08;
        } else pose = act.blend(pose, act.DOWNED, act.smooth(since / 0.3));
        x += (dir[0] / dl) * slide; z += (dir[1] / dl) * slide;
      }

      root.position.set(x, lift, z);
      root.rotation.set(pitch, facing, roll);
      // the throw is quick: the carry must not hold the arm back
      t.player.pose(t.flow.step(pose, move, dt, thrower ? 30 : 14), dt);
    });

    placeBall(play, players, z0);
    return ball.position;
  }

  function placeBall(play, players, z0) {
    const holder = play.holder;
    const figureOf = (man) => players[play.men.indexOf(man)].player.figure.root;
    ball.scale.setScalar(1.8);
    if (holder) {
      // in his hands, so it goes down with him
      const root = figureOf(holder), gather = play.caughtAt === undefined ? 0 : Math.max(0, 1 - (play.t - play.caughtAt + since) / 0.35);
      ball.position.copy(toWorld(root, passer(play, holder) ? [-0.08, 1.31, 0.3] : act.carrySpot(gather)));
      ball.rotation.set(-0.3, root.rotation.y, 0);
      ball.scale.setScalar(1.45);
    } else if (play.kind === 'fieldgoal' && play.kick && !play.loose) {
      // a place kick flies on past the posts, also after the whistle
      const posts = NFL.field.length + NFL.field.endZone - play.ballOn;
      const [x, y, z] = kickPath(play.kick, play.kick.t + since, posts);
      ball.position.set(x * YARD, y * YARD, z0 + z * YARD);
      if (y > 0.11) ball.rotation.x += 0.25;
      ball.scale.setScalar(4); // small and far off otherwise
      trace(play.kick, play.kick.t + since, posts, z0);
    } else if (play.air) {
      const f = play.air.f, t = play.air.t, from = figureOf(play.air.from);
      if (t < act.RELEASE && f.time > act.RELEASE) {
        ball.position.copy(toWorld(from, act.throwPose(t).handR));
        ball.rotation.set(0, from.rotation.y, 0);
      } else {
        // from the hand onto the flight the rules worked out
        const at = (s) => { const [x, y, z] = ballAt(f, s); return [x * YARD, y * YARD, z0 + z * YARD]; };
        const k = Math.max(0, 1 - (t - act.RELEASE) / Math.max(0.1, f.time - act.RELEASE));
        const here = at(t), next = at(t + 0.05);
        const hand = toWorld(from, act.throwPose(act.RELEASE).handR), start = at(act.RELEASE);
        ball.position.set(here[0] + (hand.x - start[0]) * k, here[1] + (hand.y - start[1]) * k, here[2] + (hand.z - start[2]) * k);
        ball.lookAt(w.set(ball.position.x + next[0] - here[0], ball.position.y + next[1] - here[1], ball.position.z + next[2] - here[2]));
      }
    } else if (play.done?.incomplete && air) {
      const f = air.f, [x, y, z] = ballAt(f, f.time), dx = f.to[0] - f.from[0], dz = f.to[1] - f.from[1];
      const speed = YARD / f.time;
      ball.position.fromArray(act.droppedBall([x * YARD, y * YARD, z0 + z * YARD], [dx * speed, dz * speed], since));
      if (ball.position.y > 0.1) ball.rotation.x += 0.2;
    } else {
      const [x, y, z] = ballPosition(play);
      ball.position.set(x * YARD, Math.max(0.09, y * YARD), z0 + z * YARD);
    }
  }

  return { reset, update, trail: dots };
}
