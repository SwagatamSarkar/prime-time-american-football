// Small geometry helpers shared by the gear. View only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Low builds the same shapes with about half the segments. The gear shop sets this before it builds anything.
let fine = 1;
export const setLite = (lite) => { fine = lite ? 0.5 : 1; };
export const seg = (n, min = 4) => Math.max(min, Math.round(n * fine));

/** Merge to one geometry (position, normal, uv and, if every part has it, colour). */
export const flat = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));

/** Give a geometry one vertex colour, so parts of different colours can share a mesh and a draw call. */
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

export const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg(24, 8), r, seg(8));

/** A turned shape from [radius, y] pairs (y rising), coloured by `colorAt(phi, y)`; phi 0 is +z and a quarter turn is +x.
 *  `y` is the middle of the profile step the face belongs to, so put a pair at each edge of a band. */
export function turned(profile, colorAt, around = 28) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg(around, 12)).toNonIndexed();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { // one colour a face, so bands and stripes have clean edges
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (Math.min(p.getY(i), p.getY(i + 1), p.getY(i + 2)) + Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2))) / 2, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    c.set(colorAt(Math.atan2(x, z), y));
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
