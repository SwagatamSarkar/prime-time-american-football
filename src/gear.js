// The football uniform over the rig, drawn in code: helmet, pads under the jersey, pant legs with pads and stripes, arms,
// gloves, socks and tape. View only.
// A player's gear is three or four draw calls: the cloth (one skinned mesh), the helmet, the numbers and, for some, a visor.
// The cloth's bones are ordinary objects: eye black on `figure.head`, the jersey on `figure.torso`, the seat and belt on
// `figure.hips`, and the limb pieces in `figure.body`, placed each frame from the rig's solved joints. A replay recorder has to
// walk `figure.root` and `figure.body`. Geometry and materials are shared by a `createGearShop` across players.
import * as THREE from 'three';
import { helmetGeometry, visorGeometry } from './helmet.js';
import { flat, paint, turned, seg, setLite } from './shapes.js';

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

// The jersey over the pads, cross-sections from the waist up to the neck: [y, half width, half depth].
const PAD_RINGS = [[0.07, 0.128, 0.086], [0.17, 0.148, 0.108], [0.27, 0.172, 0.132], [0.35, 0.196, 0.15], [0.43, 0.232, 0.168],
  [0.51, 0.292, 0.178], [0.575, 0.338, 0.17], [0.622, 0.336, 0.152], [0.657, 0.27, 0.13], [0.682, 0.16, 0.104], [0.694, 0.086, 0.078]];
const SQUARE = 2.7; // superellipse power: flatter front and back than an oval

const ringAt = (y) => { let i = 0; while (i < PAD_RINGS.length - 2 && PAD_RINGS[i + 1][0] < y) i++; const a = PAD_RINGS[i], b = PAD_RINGS[i + 1], t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const depthAt = (x, y) => { const [w, d] = ringAt(y); return d * Math.max(0, 1 - Math.abs(x / w) ** SQUARE) ** (1 / SQUARE); };

function shellGeometry(around = seg(48, 24)) {
  const pos = [], uv = [], idx = [];
  const pw = (v) => Math.sign(v) * Math.abs(v) ** (2 / SQUARE);
  for (const [y, w, d] of PAD_RINGS) for (let i = 0; i <= around; i++) { const a = (i / around) * Math.PI * 2; pos.push(pw(Math.sin(a)) * w, y, pw(Math.cos(a)) * d); uv.push(i / seg, y); }
  const n = around + 1;
  for (let r = 0; r < PAD_RINGS.length - 1; r++) for (let i = 0; i < around; i++) { const a = r * n + i, b = a + 1, c = a + n, e = c + 1; idx.push(a, b, c, b, e, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Front and back numbers: one mesh and texture, curved to the jersey, with a contrasting outline. */
function numberGeometry() {
  const panel = (dir) => {
    const g = new THREE.PlaneGeometry(0.27, 0.23, seg(16), seg(10)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), y = p.getY(i) + 0.475; p.setXYZ(i, px * dir, y, (depthAt(px, y) + 0.004) * dir); }
    g.computeVertexNormals();
    return g;
  };
  return flat([panel(1), panel(-1)]);
}
function numberMaterial(text, color, edge) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.font = '900 190px "Arial Narrow", "Roboto Condensed", Impact, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = hex(edge); x.strokeText(String(text), 128, 138, 232);
  x.fillStyle = hex(color); x.fillText(String(text), 128, 138, 232);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}

/** The cloth pieces for one kit, in bone order, each in its own bone's units. */
function clothPieces(kit, sleeved) {
  const pieces = [
    ['eyeBlack', flat([-1, 1].map((s) => paint(new THREE.PlaneGeometry(0.03, 0.009).rotateY(s * 0.42).rotateZ(s * 0.12).translate(s * 0.047, -0.022, 0.1185), 0x0c0c0e)))],
    ['jersey', paint(shellGeometry(), kit.jersey)],
    // the seat of the pants and the belt
    ['seat', turned([[0.02, -0.125], [0.12, -0.11], [0.16, -0.04], [0.15, 0.04], [0.134, 0.085], [0.13, 0.118]], (_, y) => (y > 0.078 ? 0x14161a : kit.pants), 36).scale(1.08, 1, 0.76)],
  ];
  for (const s of ['R', 'L']) {
    const out = s === 'R' ? Math.PI / 2 : -Math.PI / 2; // which way is the outside of the leg, after `place`
    const stripe = (phi, pants) => { const d = Math.abs(Math.atan2(Math.sin(phi - out), Math.cos(phi - out))); return d < 0.12 ? kit.stripe : d < 0.34 ? kit.trim : pants; };
    // shoulder cap of the pads, with its sleeve and two bands
    pieces.push(['cap' + s, flat([
      paint(new THREE.SphereGeometry(0.105, seg(24, 12), seg(10), 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5).scale(1, 0.72, 1), kit.jersey),
      turned([[0.105, 0], [0.098, 0.07], [0.094, 0.09], [0.088, 0.118], [0.084, 0.135], [0.08, 0.15]], (_, y) => (y > 0.118 ? kit.stripe : y > 0.09 ? kit.trim : kit.jersey)),
    ])]);
    pieces.push(['thigh' + s, turned([[0.082, -0.01], [0.112, 0.06], [0.114, 0.15], [0.102, 0.25], [0.083, 0.35], [0.081, 0.41], [0.08, 0.455], [0.06, 0.475]], (phi) => stripe(phi, kit.pants), 40)]);
    // the pant leg over the knee, laid along the shin so it bends with the leg
    pieces.push(['knee' + s, turned([[0, -0.084], [0.055, -0.07], [0.074, -0.032], [0.078, 0.01], [0.077, 0.05], [0.076, 0.072], [0.073, 0.084], [0.06, 0.086]], (phi, y) => (y > 0.05 && y < 0.08 ? kit.trim : stripe(phi, kit.pants)), 40)]);
    pieces.push(['sock' + s, turned([[0.074, -0.015], [0.081, 0.06], [0.083, 0.095], [0.086, 0.13], [0.075, 0.23], [0.062, 0.32], [0.061, 0.34], [0.067, 0.345], [0.062, 0.385], [0.05, 0.4]], (_, y) => (y > 0.343 ? 0xf4f4f2 : y > 0.06 && y < 0.095 ? kit.stripe : kit.socks))]);
    // Linemen wear a dark compression sleeve over the whole arm. Others keep the rig's bare arms: a skin-coloured layer on
    // top of them showed ragged edges where the two surfaces crossed.
    if (sleeved) {
      pieces.push(['bicep' + s, turned([[0.072, 0.04], [0.082, 0.11], [0.083, 0.18], [0.072, 0.27], [0.062, 0.36], [0.056, 0.395], [0, 0.41]], () => 0x1b1d23)]);
      pieces.push(['elbow' + s, paint(new THREE.SphereGeometry(0.06, seg(16, 8), seg(12, 6)), 0x1b1d23)]);
      pieces.push(['forearm' + s, turned([[0, -0.03], [0.056, -0.012], [0.064, 0.05], [0.062, 0.11], [0.048, 0.21], [0.04, 0.29], [0.036, 0.31]], (_, y) => (y > 0.27 ? 0xf4f4f2 : 0x1b1d23))]);
    }
    const thumb = s === 'R' ? 1 : -1;
    pieces.push(['glove' + s, flat([
      // long enough to cover the fingers of the rig's fist
      paint(new THREE.SphereGeometry(0.052, seg(18, 8), seg(14, 6)).scale(1, 1.5, 1.1).translate(0, 0.052, 0.018), kit.gloves),
      paint(new THREE.CapsuleGeometry(0.02, 0.045, seg(3, 2), seg(10, 5)).rotateZ(thumb * -0.55).translate(thumb * 0.048, 0.032, 0.046), kit.gloves),
      turned([[0.049, -0.105], [0.0495, -0.08], [0.05, -0.06], [0.054, -0.04]], (_, y) => (y < -0.08 ? 0xf4f4f2 : kit.gloves), 20),
    ])]);
  }
  return pieces;
}
/** Merge the pieces into one rigidly skinned geometry: every vertex of piece i follows bone i. */
function skinned(pieces) {
  const parts = pieces.map(([, g], i) => {
    const n = (g.index ? g.toNonIndexed() : g), count = n.attributes.position.count;
    n.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4).map((_, k) => (k % 4 ? 0 : i)), 4));
    n.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(count * 4).map((_, k) => (k % 4 ? 0 : 1)), 4));
    return n;
  });
  return { names: pieces.map(([name]) => name), geometry: flat(parts) };
}

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
/** Lay `obj` from joint `a` toward `b`: its +y runs a to b and its +z faces the way the figure does, so stripes stay put. */
function place(obj, root, a, b, t = 0) {
  _y.subVectors(b, a); const len = _y.length() || 1e-4; _y.divideScalar(len);
  _z.setFromMatrixColumn(root.matrixWorld, 2).normalize().addScaledVector(_y, -_z.dot(_y));
  if (_z.lengthSq() < 1e-6) _z.set(0, 1, 0).addScaledVector(_y, -_y.y);
  _z.normalize(); _x.crossVectors(_y, _z);
  obj.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  obj.position.copy(a).addScaledVector(_y, len * t);
}

/**
 * Shared geometry and materials for dressing figures. `env` is an environment map for the helmet's shine (none on Low).
 * `dress(figure, kit, spec)` returns { update, setOn, dispose }: call `update()` after every `figure.update()`.
 * Dispose the players first, then the shop.
 */
export function createGearShop({ env = null, lite = false } = {}) {
  setLite(lite);
  const made = new Map();
  const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
  const glossy = (o) => (env ? new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.45, ...o })
    : new THREE.MeshLambertMaterial({ color: o.color ?? 0xffffff, vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide }));
  const shellMat = glossy({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.28, metalness: 0.35 });
  const visorMat = glossy({ color: 0x0a1018, roughness: 0.05, metalness: 0.9, side: THREE.DoubleSide });
  visorMat.transparent = true; visorMat.opacity = 0.62;
  const clothMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const panels = numberGeometry(), visorGeo = visorGeometry();
  const kitKey = (kit) => Object.values(kit).join(',');

  function dress(figure, kit, spec) {
    const sleeved = spec.build === 'line';
    const cloth = once(`cloth:${kitKey(kit)}:${sleeved}`, () => skinned(clothPieces(kit, sleeved)));
    const helmetGeo = once(`helmet:${kitKey(kit)}`, () => helmetGeometry(kit));
    const numberMat = once(`number:${kitKey(kit)}:${spec.number}`, () => numberMaterial(spec.number, kit.numbers, kit.numberEdge));
    const thick = 0.35 + 0.65 * spec.girth; // the smooth body's own thickness rule

    const parentOf = (name) => (name === 'eyeBlack' ? figure.head : name === 'jersey' ? figure.torso : name === 'seat' ? figure.hips : figure.body);
    const bones = {};
    for (const name of cloth.names) { bones[name] = new THREE.Bone(); parentOf(name).add(bones[name]); }
    bones.jersey.scale.set(thick, 1, thick * (1 + Math.max(0, spec.girth - 1.1) * 0.5));
    bones.seat.scale.set(thick, 1, thick * (1 + Math.max(0, spec.girth - 1.1) * 0.6));

    const body = new THREE.SkinnedMesh(cloth.geometry, clothMat);
    // identity bind matrices: each vertex goes straight through its bone's world matrix
    body.bind(new THREE.Skeleton(cloth.names.map((n) => bones[n]), cloth.names.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6); // for culling; three.js would compute it once, from the first pose
    body.castShadow = true;
    figure.root.add(body);
    const helmet = new THREE.Mesh(helmetGeo, shellMat); helmet.castShadow = true; figure.head.add(helmet);
    const visor = spec.visor ? new THREE.Mesh(visorGeo, visorMat) : null; if (visor) figure.head.add(visor);
    const numbers = new THREE.Mesh(panels, numberMat); bones.jersey.add(numbers);

    const parts = [body, helmet, numbers, ...(visor ? [visor] : [])];
    return {
      update() {
        const root = figure.root, h = Math.abs(root.scale.y); // his height as drawn, enlarged or not
        const fit = (o) => o.scale.set(h * thick, h, h * thick);
        for (const s of ['R', 'L']) {
          const arm = figure.joints['arm' + s], leg = figure.joints['leg' + s];
          place(bones['cap' + s], root, arm.a, arm.b, 0); bones['cap' + s].scale.setScalar(h * thick);
          place(bones['thigh' + s], root, leg.a, leg.b); fit(bones['thigh' + s]);
          place(bones['sock' + s], root, leg.b, leg.c, 0.11); fit(bones['sock' + s]);
          place(bones['knee' + s], root, leg.b, leg.c); fit(bones['knee' + s]);
          if (sleeved) { place(bones['elbow' + s], root, arm.a, arm.b, 1); bones['elbow' + s].scale.setScalar(h * thick); place(bones['bicep' + s], root, arm.a, arm.b); fit(bones['bicep' + s]); place(bones['forearm' + s], root, arm.b, arm.c); fit(bones['forearm' + s]); }
          place(bones['glove' + s], root, arm.b, arm.c, 1); bones['glove' + s].scale.setScalar(h * (0.8 + 0.2 * thick));
        }
      },
      setOn(on) { for (const p of parts) p.visible = on; },
      dispose() {
        body.skeleton.dispose();
        for (const p of parts) p.removeFromParent();
        for (const b of Object.values(bones)) b.removeFromParent();
      },
    };
  }

  return {
    dress,
    dispose() {
      for (const v of made.values()) {
        if (v.geometry) v.geometry.dispose();
        else { v.map?.dispose(); v.dispose(); }
      }
      made.clear();
      for (const x of [shellMat, visorMat, clothMat, panels, visorGeo]) x.dispose();
    },
  };
}
