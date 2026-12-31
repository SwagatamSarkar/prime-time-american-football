// The football helmet, drawn in code, in the rig's head-local units (the head is scaled 1.24). View only.
import * as THREE from 'three';
import { flat, paint, tube, seg } from './shapes.js';

// Shell, stripes, trim and face mask are one vertex-coloured geometry (one draw call); the tinted visor is its own.

const RX = 0.148, RY = 0.15, RZ = 0.166, CY = 0.022, CZ = -0.006;
// How far down the shell reaches, by angle away from the front: [azimuth, polar angle], both in half-turns.
// Short over the face, then down into the jaw flaps, up a little behind the ear, and down again at the nape.
const EDGE = [[0, 0.385], [0.16, 0.395], [0.25, 0.45], [0.29, 0.6], [0.33, 0.76], [0.44, 0.82], [0.55, 0.77], [0.66, 0.68], [0.82, 0.71], [1, 0.73]];
const edgeAt = (a) => {
  const u = Math.abs(a) / Math.PI; let i = 0; while (i < EDGE.length - 2 && EDGE[i + 1][0] < u) i++;
  const [a0, t0] = EDGE[i], [a1, t1] = EDGE[i + 1], k = Math.min(1, Math.max(0, (u - a0) / (a1 - a0)));
  return (t0 + (t1 - t0) * k * k * (3 - 2 * k)) * Math.PI;
};
/** A point on the shell: azimuth from the front, polar angle from the top, `lift` above the surface. */
function on(a, t, lift = 0) {
  const jaw = Math.max(0, (t - 0.52 * Math.PI) / (0.3 * Math.PI));
  return new THREE.Vector3(
    Math.sin(a) * Math.sin(t) * (RX + lift) * (1 - 0.14 * jaw),
    Math.cos(t) * (RY + lift) + CY,
    Math.cos(a) * Math.sin(t) * (RZ + lift) * (1 - 0.05 * jaw) + CZ,
  );
}
function grid(nu, nv, at) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** A stripe over the crown from the nape to the forehead, between `x0` and `x1` metres off centre. */
function stripe(x0, x1) {
  return grid(seg(3, 2), seg(40), (u, v) => {
    const x = x0 + (x1 - x0) * u, s = -0.62 * Math.PI + v * (0.62 + 0.37) * Math.PI; // signed polar angle: back is negative
    const a = s < 0 ? Math.PI : 0, p = on(a, Math.abs(s), 0.0022);
    p.x = x * Math.min(1, 0.55 + Math.abs(Math.cos(s)));
    return p;
  });
}

export function helmetGeometry(kit) {
  const shell = grid(seg(64), seg(20), (u, v) => { const a = -Math.PI + u * Math.PI * 2; return on(a, v * edgeAt(a)); });
  const rim = []; for (let i = 0; i < seg(72); i++) { const a = -Math.PI + (i / seg(72)) * Math.PI * 2; rim.push(on(a, edgeAt(a))); }
  const vent = (a, t) => new THREE.CapsuleGeometry(0.0052, 0.03, 2, seg(8)).rotateZ(a * 0.5).translate(0, 0, 0)
    .applyMatrix4(new THREE.Matrix4().lookAt(on(a, t, 0.001), new THREE.Vector3(0, CY, CZ), new THREE.Vector3(0, 1, 0)).setPosition(on(a, t, 0.0005)));
  const dark = 0x0d0f13;
  const body = flat([
    paint(shell, kit.helmet),
    paint(stripe(-0.022, -0.012), kit.stripe), paint(stripe(0.012, 0.022), kit.stripe), paint(stripe(-0.007, 0.007), kit.stripe),
    paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), seg(144), 0.0062, seg(8), true), dark),
    ...[-1, 1].flatMap((s) => [
      paint(new THREE.TorusGeometry(0.019, 0.0055, seg(8), seg(20)).rotateY(Math.PI / 2).translate(s * 0.1465, -0.012, -0.012), dark),
      paint(new THREE.CircleGeometry(0.017, seg(16)).rotateY(s * Math.PI / 2).translate(s * 0.147, -0.012, -0.012), 0x05070a),
      paint(vent(s * 0.33 * Math.PI, 0.24 * Math.PI), dark), paint(vent(s * 0.62 * Math.PI, 0.3 * Math.PI), dark),
    ]),
    // chin cup and straps
    paint(new THREE.SphereGeometry(0.036, seg(14), seg(10)).scale(1.15, 0.6, 0.65).translate(0, -0.128, 0.106), 0xf1f1ee),
    ...[-1, 1].map((s) => paint(tube([[s * 0.118, -0.07, 0.055], [s * 0.07, -0.118, 0.098], [s * 0.028, -0.129, 0.114]], 0.006), 0xf1f1ee)),
  ]);
  const R = 0.0064;
  const hoop = (y, z, w, side) => tube([[-w, side, 0.078], [-0.088, y, z - 0.034], [-0.045, y, z - 0.004], [0, y, z], [0.045, y, z - 0.004], [0.088, y, z - 0.034], [w, side, 0.078]], R);
  const mask = flat([
    hoop(-0.03, 0.196, 0.122, -0.008), hoop(-0.072, 0.2, 0.118, -0.058), hoop(-0.118, 0.186, 0.105, -0.092),
    ...[-0.052, 0.052].map((x) => tube([[x, -0.03, 0.192], [x, -0.072, 0.197], [x * 0.94, -0.118, 0.183]], R)),
    ...[-1, 1].map((s) => tube([[s * 0.108, -0.012, 0.1], [s * 0.096, -0.06, 0.158], [s * 0.084, -0.11, 0.146]], R)),
    tube([[0, -0.072, 0.2], [0, -0.118, 0.186]], R),
  ]);
  return flat([body, paint(mask, kit.mask)]);
}

export function visorGeometry() {
  return grid(seg(24), seg(6), (u, t) => { const a = (u - 0.5) * 0.5 * Math.PI; return new THREE.Vector3(Math.sin(a) * 0.14, 0.047 - t * 0.07, Math.cos(a) * 0.158 + CZ + 0.004 - t * 0.004); });
}
