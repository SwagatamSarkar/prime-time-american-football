// The field and its lights. View only. World metres: the ball is at the origin, +z downfield, +x the offense's left.
import * as THREE from 'three';
import { canvasTexture, skyTexture } from './stage.js';
import { createStadium } from './stadium.js';
import { YARD } from './playbook.js';
import { lookFor } from './look.js';

const WHITE = 'rgba(240,244,238,0.9)';

/** The markings as one transparent picture: x across the field, y from the back of one end zone to the back of the other. */
function markings(f, ppy, host) {
  const long = f.length + 2 * f.endZone;
  return canvasTexture(Math.round(f.width * ppy), Math.round(long * ppy), (x, w, h) => {
    const line = 4 / 36; // four inches
    const box = (xy, zy, wy, hy, color = WHITE) => { x.fillStyle = color; x.fillRect(xy * ppy, zy * ppy, Math.max(1, wy * ppy), Math.max(1, hy * ppy)); };
    for (const z of [0, f.length + f.endZone]) box(0, z, f.width, f.endZone, host ? `#${host.primary.toString(16).padStart(6, '0')}b0` : 'rgba(18,51,114,0.55)'); // end zones
    for (let y = 0; y <= f.length; y += 5) box(0, y + f.endZone - line / 2, f.width, y % f.length ? line : line * 2);
    box(0, 0, f.width, line * 2); box(0, long - line * 2, f.width, line * 2); // end lines
    box(0, 0, line * 3, long); box(f.width - line * 3, 0, line * 3, long); // sidelines
    for (const y of [2, f.length - 2]) box(f.width / 2 - 0.5, y + f.endZone - line / 2, 1, line); // the try line, two yards out
    const hashes = [f.hashFromSideline, f.width - f.hashFromSideline];
    for (let y = 1; y < f.length; y++) {
      for (const hx of hashes) box(hx - 0.33, y + f.endZone - line / 2, 0.66, line);
      for (const hx of [0.2, f.width - 0.86]) box(hx, y + f.endZone - line / 2, 0.66, line);
    }
    x.fillStyle = WHITE; x.textAlign = 'center'; x.textBaseline = 'middle';
    // the end zones' lettering: each reads from the field, so the far one is turned round
    x.font = `italic 900 ${Math.round(f.endZone * ppy * 0.62)}px system-ui, sans-serif`;
    for (const [y, turn] of [[f.endZone / 2, 0], [long - f.endZone / 2, Math.PI]]) {
      x.save(); x.translate(w / 2, y * ppy); x.rotate(turn); x.fillText(host ? host.nick.toUpperCase() : 'PRIME TIME', 0, 0, w * 0.8); x.restore();
    }
    x.font = `700 ${Math.round(f.numberHeight * ppy * 1.35)}px "Arial Narrow", "Roboto Condensed", system-ui, sans-serif`;
    for (let y = 10; y < f.length; y += 10) {
      const text = String(y <= f.length / 2 ? y : f.length - y);
      for (const [cx, turn] of [[f.numberBottom + f.numberHeight / 2, Math.PI / 2], [f.width - f.numberBottom - f.numberHeight / 2, -Math.PI / 2]]) {
        x.save(); x.translate(cx * ppy, (y + f.endZone) * ppy); x.rotate(turn); x.fillText(text, 0, 0); x.restore();
      }
    }
  });
}

function goalPosts(g, z, away, mat) {
  const group = new THREE.Group(), r = 0.09, half = (g.width * YARD) / 2, bar = g.crossbar * YARD, up = g.uprights * YARD;
  const pole = (len, x, y, dz, rz = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat); m.position.set(x, y, dz); m.rotation.set(rx, 0, rz); group.add(m); };
  pole(half * 2, 0, bar, 0, Math.PI / 2);
  for (const s of [-1, 1]) pole(up, s * half, bar + up / 2, 0);
  pole(bar, 0, bar / 2, away * 1.6); // the single support, set back behind the end line
  pole(1.6, 0, bar, away * 0.8, 0, Math.PI / 2);
  group.position.z = z;
  return group;
}

/**
 * The field scene. `rules` is a rule set (rules/nfl.js), `ballOn` the ball's yard line from the offense's own goal line.
 * Returns { scene, sun, bounds, dispose }.
 */
export function createField(rules, { ballOn = 30, low = false, high = false, match = null } = {}) {
  const f = rules.field, scene = new THREE.Scene(), look = lookFor(match?.time);
  scene.background = skyTexture(look.sky); // clear, with no haze
  const from = -(ballOn + f.endZone) * YARD, to = (f.length + f.endZone - ballOn) * YARD, mid = (from + to) / 2, width = f.width * YARD;

  // grass to well past the field, mown in five-yard bands that line up with the yard lines
  const grass = canvasTexture(256, 512, (x, w, h) => {
    x.fillStyle = '#356f2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d7d33'; x.fillRect(0, 0, w, h / 2);
    let s = 7; const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { x.fillStyle = next() > 0.5 ? 'rgba(190,230,140,0.13)' : 'rgba(0,25,0,0.16)'; x.fillRect(next() * w, next() * h, 2, 3 + next() * 4); }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.anisotropy = 8;
  const size = 80 * 10 * YARD; // a whole number of band pairs
  grass.repeat.set(size / (5 * YARD), 80);
  grass.offset.y = ((ballOn % 10) / 10) % 1;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: grass }));
  floor.receiveShadow = true;

  const lines = markings(f, low ? 17 : 34, match?.host); lines.anisotropy = 8;
  const paintMat = new THREE.MeshLambertMaterial({ map: lines, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const painted = new THREE.Mesh(new THREE.PlaneGeometry(width, to - from).rotateX(-Math.PI / 2), paintMat);
  painted.position.set(0, 0.006, mid); painted.receiveShadow = true;

  const yellow = new THREE.MeshLambertMaterial({ color: 0xf2c21b });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12).scale(1, 0.95, 1.6), new THREE.MeshLambertMaterial({ color: 0x6b3416 }));
  ball.position.y = 0.09; ball.castShadow = true;
  scene.add(floor, painted, goalPosts(f.goal, from, -1, yellow), goalPosts(f.goal, to, 1, yellow), ball);

  scene.add(new THREE.HemisphereLight(look.hemiSky, look.hemiGround, look.hemi));
  const sun = new THREE.DirectionalLight(look.sunColor, look.sun);
  sun.position.set(look.sunAt[0], look.sunAt[1], -10); sun.target.position.set(0, 0, 3);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 60 });
  const rim = new THREE.DirectionalLight(look.rimColor, look.rim);
  rim.position.set(-8, 6, 10);
  scene.add(sun, sun.target, rim);
  const stadium = createStadium({ from, to, width }, { low, high, match, look });
  scene.add(stadium.group);
  scene.onBeforeRender = (renderer, _scene, camera) => { renderer.toneMappingExposure = look.exposure; stadium.shown(camera); };

  return {
    scene, sun, ball, bounds: { from, to, width }, cheer: stadium.cheer,
    dispose() {
      scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
      scene.background.dispose();
      sun.shadow.map?.dispose();
    },
  };
}
