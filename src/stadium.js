// The stadium round the field: two tiers of stands with a crowd, the team areas, a video board, light towers and pylons.
// View only, and its own seeded numbers, so it cannot move a play. World metres, as in view.js.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from './stage.js';

const APRON = 9, CORNER = 14; // from the field's edge to the front wall, and the radius of the bowl's corners
const TIERS = [ // offset out from the front wall, height of the first row, rows, depth and rise of a row
  { off: 0, y: 1.7, rows: 14, depth: 0.85, rise: 0.48 },
  { off: 14.4, y: 11.4, rows: 12, depth: 0.85, rise: 0.62 },
];
const SHIRTS = [0x1d3f9a, 0x1d3f9a, 0x1d3f9a, 0x2a56c0, 0xf0f2f5, 0xf0f2f5, 0xe7b82c, 0xa51f2d, 0x2b2f38, 0x7a8292];
const SKINS = [0xf0c8a0, 0xd9a066, 0xa86f45, 0x70452a, 0xe8b88c];

/**
 * The front wall as runs of points with outward normals: the +x side, the far end, the -x side, the near end, then the four
 * corners. `walls` names the sides a run belongs to, so that a corner is hidden along with either neighbour.
 */
function bowl(w, z0, z1) {
  const arc = (cx, cz, a0) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (i / 8) * (Math.PI / 2), nx = Math.cos(a), nz = Math.sin(a); return { x: cx + nx * CORNER, z: cz + nz * CORNER, nx, nz }; });
  const x = w - CORNER, a = z0 + CORNER, b = z1 - CORNER, at = (px, pz, nx, nz) => ({ x: px, z: pz, nx, nz });
  return [
    { pts: [at(w, a, 1, 0), at(w, b, 1, 0)], walls: [0] },
    { pts: [at(x, z1, 0, 1), at(-x, z1, 0, 1)], walls: [1] },
    { pts: [at(-w, b, -1, 0), at(-w, a, -1, 0)], walls: [2] },
    { pts: [at(-x, z0, 0, -1), at(x, z0, 0, -1)], walls: [3] },
    { pts: arc(x, b, 0), walls: [0, 1] },
    { pts: arc(-x, b, Math.PI / 2), walls: [1, 2] },
    { pts: arc(-x, a, Math.PI), walls: [2, 3] },
    { pts: arc(x, a, Math.PI * 1.5), walls: [3, 0] },
  ];
}

/** Strips of quads along a run, one colour each, gathered into one mesh. */
function strips(pts, list, mat) {
  const pos = [], col = [], c = new THREE.Color();
  for (const [o0, y0, o1, y1, color] of list) {
    c.set(color);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], p = (q, o, y) => [q.x + q.nx * o, y, q.z + q.nz * o];
      for (const v of [p(a, o0, y0), p(b, o0, y0), p(b, o1, y1), p(a, o0, y0), p(b, o1, y1), p(a, o1, y1)]) { pos.push(...v); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

function structure() {
  const list = [[0, 0, 0, 1.7, 0x14244a], [-0.05, 1.45, -0.05, 1.7, 0xe7b82c]]; // the front wall and its gold cap
  for (const [n, t] of TIERS.entries()) {
    let o = t.off, y = t.y;
    for (let r = 0; r < t.rows; r++) {
      list.push([o, y, o + t.depth, y, r % 2 ? 0x6d7688 : 0x7d8698]);
      list.push([o + t.depth, y, o + t.depth, y + t.rise, 0x3c4558]);
      o += t.depth; y += t.rise;
    }
    if (n === 0) list.push([o, y, o + 2.5, y, 0x596273], [o + 2.5, y, o + 2.5, TIERS[1].y - 1.2, 0x161d30], [o + 2.4, TIERS[1].y - 1.2, o + 2.4, TIERS[1].y, 0x9fb4d8]);
    else list.push([o, y, o, y + 2.6, 0x14244a], [o - 0.05, y + 2.3, o - 0.05, y + 2.6, 0xe7b82c]);
  }
  return list;
}

/** Banners along the foot of the four straight walls, facing the field. One draw call a wall. */
function banners(run, map) {
  const [a, b] = run.pts, len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(len / 15);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 0.95), new THREE.MeshBasicMaterial({ map }), n), m = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    m.position.set(a.x + (b.x - a.x) * f - a.nx * 0.08, 0.72, a.z + (b.z - a.z) * f - a.nz * 0.08);
    m.rotation.y = Math.atan2(-a.nx, -a.nz); m.updateMatrix(); mesh.setMatrixAt(i, m.matrix);
  }
  mesh.computeBoundingSphere();
  return mesh;
}

/** Everyone sitting in one run of the bowl: shoulders and heads, two draw calls. */
function crowd(pts, rnd, { gap, fill, low }, mat) {
  const seats = [];
  for (const t of TIERS) {
    for (let r = 0; r < t.rows; r++) {
      const o = t.off + (r + 0.6) * t.depth, y = t.y + r * t.rise;
      let carry = rnd() * gap, run = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const ax = a.x + a.nx * o, az = a.z + a.nz * o, dx = b.x + b.nx * o - ax, dz = b.z + b.nz * o - az, len = Math.hypot(dx, dz);
        for (; carry < len; carry += gap) {
          const f = carry / len;
          if ((run + carry) % 11 > 1.1 && rnd() < fill) seats.push([ax + dx * f + (rnd() - 0.5) * 0.12, y, az + dz * f + (rnd() - 0.5) * 0.12, Math.atan2(-(a.nx + b.nx), -(a.nz + b.nz)), rnd() < 0.12 ? 0.3 : 0]);
        }
        carry -= len; run += len;
      }
    }
  }
  return people(seats, rnd, SHIRTS, mat, 1, low);
}

/** A sideline player's legs and round helmet, to go with `people`'s shoulders. */
function standing(seats, legColor, helmetColor, size) {
  const leg = (x) => new THREE.CylinderGeometry(0.085, 0.06, 0.82, 7).translate(x, -0.3, 0);
  const legs = mergeGeometries([leg(-0.11), leg(0.11)]).translate(0, 0.42, 0).scale(size, size, size);
  const helmet = new THREE.SphereGeometry(0.15, 12, 9).translate(0, 0.9, 0).scale(size, size, size);
  return [[legs, legColor], [helmet, helmetColor]].map(([g, color]) => {
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color }), seats.length), m = new THREE.Object3D();
    seats.forEach(([x, y, z, ry], i) => { m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); mesh.setMatrixAt(i, m.matrix); });
    mesh.computeBoundingSphere();
    return mesh;
  });
}

/** Instanced people from [x, y, z, facing, lift] each. */
function people(seats, rnd, shirts, mat, size = 1, low = false) {
  // round shoulders and heads; plain boxes on Low
  const torso = (low ? new THREE.BoxGeometry(0.46, 0.62, 0.28) : new THREE.CylinderGeometry(0.15, 0.27, 0.62, 7).scale(1, 1, 0.65)).translate(0, 0.42, 0).scale(size, size, size);
  const top = (low ? new THREE.BoxGeometry(0.25, 0.26, 0.25) : new THREE.IcosahedronGeometry(0.155, 0)).translate(0, 0.86, 0).scale(size, size, size);
  const bodies = new THREE.InstancedMesh(torso, mat, seats.length), heads = new THREE.InstancedMesh(top, mat, seats.length);
  const m = new THREE.Object3D(), c = new THREE.Color(), pick = (a) => a[Math.floor(rnd() * a.length)];
  seats.forEach(([x, y, z, ry, lift], i) => {
    m.position.set(x, y + lift, z); m.rotation.y = ry; m.scale.setScalar(0.9 + rnd() * 0.2); m.updateMatrix();
    bodies.setMatrixAt(i, m.matrix); heads.setMatrixAt(i, m.matrix);
    bodies.setColorAt(i, c.set(pick(shirts)).multiplyScalar(0.8 + rnd() * 0.3)); heads.setColorAt(i, c.set(pick(SKINS)));
  });
  bodies.computeBoundingSphere(); heads.computeBoundingSphere();
  return [bodies, heads];
}

function videoBoard(z) {
  const g = new THREE.Group();
  const face = canvasTexture(1024, 384, (x, w, h) => {
    x.fillStyle = '#0b1530'; x.fillRect(0, 0, w, h); x.fillStyle = '#e7b82c'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 150px system-ui, sans-serif';
    x.fillStyle = '#ffffff'; x.fillText('PRIME TIME', w / 2, h * 0.36);
    x.fillStyle = '#e7b82c'; x.font = '800 92px system-ui, sans-serif'; x.fillText('AMERICAN FOOTBALL', w / 2, h * 0.73);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(24, 9).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: face }));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(25, 10, 0.8), new THREE.MeshLambertMaterial({ color: 0x222a3d }));
  frame.position.z = 0.45;
  g.add(screen, frame);
  g.position.set(0, 27, z);
  return g;
}

function tower(x, z) {
  const g = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0x9aa4b5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 40, 8), steel); pole.position.y = 20;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 0.6), steel); panel.position.y = 41;
  const lamps = canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = '#2a3145'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff8dc';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 11, 0, 7); c.fill(); }
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.1), new THREE.MeshBasicMaterial({ map: lamps }));
  face.position.set(0, 41, 0.32);
  g.add(pole, panel, face);
  g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z + 18);
  return g;
}

/**
 * The stadium for a field whose sidelines are at ±width/2 and whose end lines are at z = from and to.
 * `shown(camera)` hides whatever stands between the camera and the field.
 */
export function createStadium({ from, to, width }, { low = false } = {}) {
  const group = new THREE.Group(), rnd = forkRng(1, 'stadium');
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const folk = new THREE.MeshLambertMaterial();
  const half = width / 2, w = half + APRON, z0 = from - APRON, z1 = to + APRON;
  const detail = low ? { gap: 1.2, fill: 0.95, low } : { gap: 0.62, fill: 0.93, low };
  const banner = canvasTexture(1024, 88, (x, cw, ch) => {
    x.fillStyle = '#e7b82c'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#14244a'; x.fillRect(6, 6, cw - 12, ch - 12);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 54px system-ui, sans-serif';
    x.fillText('PRIME TIME  FOOTBALL', cw / 2, ch / 2 + 2, cw - 60);
  });
  const sides = bowl(w, z0, z1).map((s, i) => {
    const g = new THREE.Group();
    g.add(strips(s.pts, structure(), mat), ...crowd(s.pts, rnd, detail, folk));
    if (i < 4) g.add(banners(s, banner));
    group.add(g);
    return { g, walls: s.walls };
  });
  sides[1].g.add(videoBoard(z1 + 27));
  for (const [sx, sz, side] of [[1, 1, 1], [-1, 1, 1], [1, -1, 3], [-1, -1, 3]]) sides[side].g.add(tower(sx * (w + 24), sz > 0 ? z1 + 20 : z0 - 20));

  // the two teams along their sidelines, behind a bench
  for (const [s, shirt, helmet] of [[1, 0x1d3f9a, 0xe7b82c], [-1, 0xe9ecf1, 0xa51f2d]]) {
    const men = [];
    for (let z = from + 34; z < to - 34; z += 1.15) men.push([s * (half + 4 + rnd() * 2.2), 0, z + rnd() * 0.5, -s * (Math.PI / 2) + (rnd() - 0.5)]);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, to - from - 70), new THREE.MeshLambertMaterial({ color: 0xc7ccd6 }));
    bench.position.set(s * (half + 7), 0.25, (from + to) / 2);
    sides[s > 0 ? 0 : 2].g.add(bench, ...people(men.map(([x, , z, ry]) => [x, 0.65, z, ry, 0]), rnd, [shirt], folk, 1.3).slice(0, 1), ...standing(men.map(([x, , z, ry]) => [x, 0.93, z, ry]), s > 0 ? 0xd9dde6 : 0x7c1822, helmet, 1.3));
  }
  // the orange markers at the corners of the end zones
  const orange = new THREE.MeshLambertMaterial({ color: 0xff6a13 });
  for (const x of [-half, half]) for (const z of [from, from + 9.144, to - 9.144, to]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), orange); p.position.set(x, 0.23, z); group.add(p);
  }

  return {
    group,
    shown(camera) {
      const { x, z } = camera.position, behind = [x > w - 2, z > z1 - 2, x < -w + 2, z < z0 + 2]; // the camera is past that wall
      for (const s of sides) s.g.visible = !s.walls.some((i) => behind[i]);
    },
  };
}
