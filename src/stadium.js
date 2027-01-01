// The stadium round the field: two tiers of stands with a crowd, the team areas, a video board, light towers and pylons.
// View only, and its own seeded numbers, so it cannot move a play. World metres, as in view.js.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from './stage.js';

const APRON = 9, CORNER = 14; // from the field's edge to the front wall, and the radius of the bowl's corners
const TIERS = { // offset out from the front wall, height of the first row, rows, depth and rise of a row
  pro: [{ off: 0, y: 1.7, rows: 14, depth: 0.85, rise: 0.48 }, { off: 14.4, y: 11.4, rows: 12, depth: 0.85, rise: 0.62 }],
  college: [{ off: 0, y: 1.7, rows: 30, depth: 0.85, rise: 0.52 }], // one tall open stand
};
const SHIRTS = [0x1d3f9a, 0x1d3f9a, 0x1d3f9a, 0x2a56c0, 0xf0f2f5, 0xf0f2f5, 0xe7b82c, 0xa51f2d, 0x2b2f38, 0x7a8292];
// invented sponsors, the same companies as the baseball game's boards
const SPONSORS = [
  ['PRIME TIME FOOTBALL', '#14244a', '#fff'], ['ZIPPLE SODA', '#d8262f', '#fff'], ['QUORVA MOBILE', '#1347c9', '#fff'], ['BRAMBLE & OAK BANK', '#0f6b45', '#f6e7a8'],
  ['VELLUMA AIR', '#f4f6fa', '#14306e'], ['TINKERBIN TOOLS', '#f2b51d', '#1c1c20'], ['PIPWHISTLE COFFEE', '#4a2a1c', '#ffd9a0'], ['LARKSPUR DAIRY', '#7a3fc0', '#fff'],
];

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

function structure(tiers, { wall, cap }) {
  const list = [[0, 0, 0, 1.7, wall], [-0.05, 1.45, -0.05, 1.7, cap]]; // the front wall and its cap
  for (const [n, t] of tiers.entries()) {
    let o = t.off, y = t.y;
    for (let r = 0; r < t.rows; r++) {
      list.push([o, y, o + t.depth, y, r % 2 ? 0x6d7688 : 0x7d8698]);
      list.push([o + t.depth, y, o + t.depth, y + t.rise, 0x3c4558]);
      o += t.depth; y += t.rise;
    }
    const above = tiers[n + 1];
    if (above) list.push([o, y, o + 2.5, y, 0x596273], [o + 2.5, y, o + 2.5, above.y - 1.2, 0x161d30], [o + 2.4, above.y - 1.2, o + 2.4, above.y, 0x9fb4d8]);
    else list.push([o, y, o, y + 2.6, wall], [o - 0.05, y + 2.3, o - 0.05, y + 2.6, cap]);
  }
  return list;
}

function sponsorAtlas() {
  const h = 96;
  return canvasTexture(1024, h * SPONSORS.length, (x, w) => SPONSORS.forEach(([name, bg, fg], i) => {
    const y = i * h;
    x.fillStyle = bg; x.fillRect(0, y, w, h); x.fillStyle = fg; x.fillRect(20, y + 9, w - 40, 4); x.fillRect(20, y + h - 13, w - 40, 4);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 54px system-ui, sans-serif'; x.fillText(name, w / 2, y + h / 2 + 2, w - 80);
  }));
}

/** Boards along the foot of the four straight walls, facing the field. One draw call a wall. */
function boards(run, map, first) {
  const [a, b] = run.pts, len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(len / 9), rows = SPONSORS.length;
  const pos = [], uv = [], idx = [], ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
  // left to right as seen from the field
  const flip = ux * -a.nz + uz * a.nx < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const mid = (len * (i + 0.5)) / n, row = (first + i) % rows, v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows, half = (len / n) * 0.47;
    for (const [s, y, u, v] of [[-1, 0.2, 0, v0], [1, 0.2, 1, v0], [1, 1.3, 1, v1], [-1, 1.3, 0, v1]]) {
      const d = mid + s * flip * half;
      pos.push(a.x + ux * d - a.nx * 0.08, y, a.z + uz * d - a.nz * 0.08); uv.push(u, v);
    }
    const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xe6e6e6 }));
}

/** One spectator: shoulders and a head, with arms on High, and a single box on Low. `aSkin` marks what is skin. */
function spectator(tier) {
  const part = (g, skin) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count).fill(skin), 1)); return n; };
  const box = (w, h, d, x, y) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0);
  if (tier === 'low') return part(box(0.46, 0.8, 0.34, 0, 0.4), 0);
  const parts = [part(new THREE.CylinderGeometry(0.15, 0.27, 0.62, 7).scale(1, 1, 0.65).translate(0, 0.42, 0), 0), part(new THREE.IcosahedronGeometry(0.155, 0).translate(0, 0.86, 0), 1)];
  if (tier === 'high') for (const x of [-0.27, 0.27]) parts.push(part(box(0.1, 0.46, 0.12, x, 0.42), 0));
  return mergeGeometries(parts);
}

/** The crowd sways, and jumps when `uMood` is up. The same idea as the baseball game's crowd. */
function crowdMaterial(uni) {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSkin; attribute float aPhase; uniform float uTime; uniform float uMood;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        if (aSkin > 0.5) vColor.rgb = mix(vec3(0.72, 0.45, 0.28), vec3(0.16, 0.08, 0.045), fract(aPhase * 7.31));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float keen = step(0.25, fract(aPhase * 3.77));
        transformed.x += sin(uTime * 1.3 + aPhase) * 0.03 * step(0.4, position.y);
        transformed.y += uMood * keen * abs(sin(uTime * 7.0 + aPhase)) * 0.34;`);
  };
  mat.customProgramCacheKey = () => 'football-crowd';
  return mat;
}

/** Everyone sitting in one run of the bowl, one draw call. The seats further back under the upper deck are in its shade. */
function crowd(pts, rnd, { gap, fill, tier, tiers, shirts }, mat) {
  const seats = [];
  for (const [n, t] of tiers.entries()) {
    for (let r = 0; r < t.rows; r++) {
      const o = t.off + (r + 0.6) * t.depth, y = t.y + r * t.rise, shade = n === 0 && tiers.length > 1 ? 1 - 0.3 * Math.max(0, (r - 7) / 6) : 1;
      let carry = rnd() * gap, run = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const ax = a.x + a.nx * o, az = a.z + a.nz * o, dx = b.x + b.nx * o - ax, dz = b.z + b.nz * o - az, len = Math.hypot(dx, dz);
        for (; carry < len; carry += gap) {
          const f = carry / len;
          if ((run + carry) % 11 > 1.1 && rnd() < fill) seats.push([ax + dx * f + (rnd() - 0.5) * 0.12, y, az + dz * f + (rnd() - 0.5) * 0.12, Math.atan2(-(a.nx + b.nx), -(a.nz + b.nz)), shade]);
        }
        carry -= len; run += len;
      }
    }
  }
  const geo = spectator(tier), mesh = new THREE.InstancedMesh(geo, mat, seats.length), phase = new Float32Array(seats.length);
  const m = new THREE.Object3D(), c = new THREE.Color();
  seats.forEach(([x, y, z, ry, shade], i) => {
    m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(0.9 + rnd() * 0.2); m.updateMatrix(); mesh.setMatrixAt(i, m.matrix);
    mesh.setColorAt(i, c.set(shirts[Math.floor(rnd() * shirts.length)]).multiplyScalar((0.8 + rnd() * 0.3) * shade));
    phase[i] = rnd() * Math.PI * 2;
  });
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  mesh.computeBoundingSphere();
  return mesh;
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

/** Instanced shoulders for the standing players, from [x, y, z, facing] each. */
function shoulders(seats, shirt, size) {
  const torso = new THREE.CylinderGeometry(0.15, 0.27, 0.62, 7).scale(1, 1, 0.65).translate(0, 0.42, 0).scale(size, size, size);
  const mesh = new THREE.InstancedMesh(torso, new THREE.MeshLambertMaterial({ color: shirt }), seats.length), m = new THREE.Object3D();
  seats.forEach(([x, y, z, ry], i) => { m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); mesh.setMatrixAt(i, m.matrix); });
  mesh.computeBoundingSphere();
  return mesh;
}

function videoBoard(z, lines, accent) {
  const g = new THREE.Group();
  const face = canvasTexture(1024, 384, (x, w, h) => {
    x.fillStyle = '#0b1530'; x.fillRect(0, 0, w, h); x.fillStyle = accent; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 132px system-ui, sans-serif';
    x.fillStyle = '#ffffff'; x.fillText(lines[0], w / 2, h * 0.36, w - 60);
    x.fillStyle = accent; x.font = '800 84px system-ui, sans-serif'; x.fillText(lines[1], w / 2, h * 0.73, w - 60);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(24, 9).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: face }));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(25, 10, 0.8), new THREE.MeshLambertMaterial({ color: 0x222a3d }));
  frame.position.z = 0.45;
  g.add(screen, frame);
  g.position.set(0, 27, z);
  return g;
}

/** A lattice tower with a bank of lamps, unlit by day. After the baseball game's. */
function tower(x, z, lamps) {
  const g = new THREE.Group(), h = 38, parts = [];
  const bar = (w, ht, d, px, py) => parts.push(new THREE.BoxGeometry(w, ht, d).translate(px, py, 0));
  for (const s of [-1, 1]) bar(0.5, h, 0.5, s * 1.6, h / 2);
  for (let y = 4; y < h; y += 5) bar(3.4, 0.25, 0.25, 0, y);
  const steel = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ color: 0x59636e }));
  const bank = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.4, 0.5).translate(0, h + 2.4, 0), new THREE.MeshLambertMaterial({ color: 0x2c323a }));
  const bulbs = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) bulbs.push(new THREE.BoxGeometry(1.4, 1.2, 0.3).translate((i - 2) * 1.95, h + 0.8 + j * 1.6, 0.35));
  g.add(steel, bank, new THREE.Mesh(mergeGeometries(bulbs), lamps ? new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff8e6).multiplyScalar(0.55 + 0.45 * lamps) }) : new THREE.MeshLambertMaterial({ color: 0xd4dae2, emissive: 0x40444c })));
  g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z + 18);
  return g;
}

/**
 * The stadium for a field whose sidelines are at ±width/2 and whose end lines are at z = from and to.
 * `shown(camera)` hides whatever stands between the camera and the field.
 */
export function createStadium({ from, to, width }, { low = false, high = false, match = null, look = null } = {}) {
  const group = new THREE.Group(), rnd = forkRng(1, 'stadium');
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uni = { uTime: { value: 0 }, uMood: { value: 0 } }, folk = crowdMaterial(uni);
  // after dark the lamps are on the field, and the stands fall away from it
  mat.color.setScalar(look?.stands ?? 1); folk.color.setScalar(look?.stands ?? 1);
  let cheered = -1e9;
  const half = width / 2, w = half + APRON, z0 = from - APRON, z1 = to + APRON;
  // the home side's colours: on the wall, and worn by most of the crowd, with a pocket of the visitors'
  const host = match?.host, visitor = match?.visitor, tiers = TIERS[host?.league] ?? TIERS.pro;
  const colours = host ? { wall: host.primary, cap: host.accent } : { wall: 0x14244a, cap: 0xe7b82c };
  const shirts = host ? [host.primary, host.primary, host.primary, host.primary, host.accent, host.accent, 0xf0f2f5, visitor.primary, 0x2b2f38, 0x7a8292] : SHIRTS;
  const detail = { ...(low ? { gap: 1.2, fill: 0.95, tier: 'low' } : { gap: 0.62, fill: 0.93, tier: high ? 'high' : 'standard' }), tiers, shirts };
  const atlas = sponsorAtlas();
  const sides = bowl(w, z0, z1).map((s, i) => {
    const g = new THREE.Group();
    g.add(strips(s.pts, structure(tiers, colours), mat), crowd(s.pts, rnd, detail, folk));
    if (i < 4) { const b = boards(s, atlas, i * 2); if (look) b.material.color.set(look.boards); g.add(b); }
    group.add(g);
    return { g, walls: s.walls };
  });
  const words = host ? [host.venue.toUpperCase(), `${visitor.abbr} AT ${host.abbr}`] : ['PRIME TIME', 'AMERICAN FOOTBALL'];
  sides[1].g.add(videoBoard(z1 + 27, words, host ? `#${host.accent.toString(16).padStart(6, '0')}` : '#e7b82c'));
  for (const [sx, sz, side] of [[1, 1, 1], [-1, 1, 1], [1, -1, 3], [-1, -1, 3]]) sides[side].g.add(tower(sx * (w + 24), sz > 0 ? z1 + 20 : z0 - 20, look?.lamps ?? 0));

  // the two teams along their sidelines, behind a bench
  const mine = match?.myKit, theirs = match?.theirKit;
  for (const [s, shirt, helmet, pants] of [[1, mine?.jersey ?? 0x1d3f9a, mine?.helmet ?? 0xe7b82c, mine?.pants ?? 0xd9dde6], [-1, theirs?.jersey ?? 0xe9ecf1, theirs?.helmet ?? 0xa51f2d, theirs?.pants ?? 0x7c1822]]) {
    const men = [];
    for (let z = from + 34; z < to - 34; z += 1.15) men.push([s * (half + 4 + rnd() * 2.2), 0, z + rnd() * 0.5, -s * (Math.PI / 2) + (rnd() - 0.5)]);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, to - from - 70), new THREE.MeshLambertMaterial({ color: 0xc7ccd6 }));
    bench.position.set(s * (half + 7), 0.25, (from + to) / 2);
    sides[s > 0 ? 0 : 2].g.add(bench, shoulders(men.map(([x, , z, ry]) => [x, 0.65, z, ry]), shirt, 1.3), ...standing(men.map(([x, , z, ry]) => [x, 0.93, z, ry]), pants, helmet, 1.3));
  }
  // the orange markers at the corners of the end zones
  const orange = new THREE.MeshLambertMaterial({ color: 0xff6a13 });
  for (const x of [-half, half]) for (const z of [from, from + 9.144, to - 9.144, to]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), orange); p.position.set(x, 0.23, z); group.add(p);
  }

  return {
    group,
    /** The crowd jumps up for a few seconds. */
    cheer() { cheered = performance.now(); },
    /** Once a frame: the crowd moves, and whatever stands between the camera and the field is hidden. */
    shown(camera) {
      const now = performance.now();
      uni.uTime.value = now / 1000; uni.uMood.value = Math.max(0, Math.min(1, (3500 - (now - cheered)) / 1200));
      const { x, z } = camera.position, behind = [x > w - 2, z > z1 - 2, x < -w + 2, z < z0 + 2]; // the camera is past that wall
      for (const s of sides) s.g.visible = !s.walls.some((i) => behind[i]);
    },
  };
}
