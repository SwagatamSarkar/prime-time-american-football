// A football player on the engine's shared figure rig: the athleteMan frame, gear from gear.js, poses from poses.js. View only.
import * as THREE from 'three';
import { createFigure } from '@prime-time/engine/figure/rig.js';

/** `shop` is a `createGearShop`. With `localLook`, a pose's `lookAt` is in the figure's frame, not the world's. */
export function createPlayer(scene, { kit, spec, shop, sculpted = true, localLook = false }) {
  const figure = createFigure(scene, { shirt: kit.jersey, pants: kit.pants, skin: spec.skin, shoes: kit.shoes, trim: kit.stripe });
  figure.setKit({
    build: 'smooth', figure: 'athleteMan', face: sculpted ? 'sculpted' : 'classic', height: spec.height, girth: spec.girth,
    headwear: 'none', hairStyle: 'shaved', sleeves: 'short', legwear: 'long', shirtTrim: 'plain', hands: 'fist',
  });
  if (sculpted) { figure.setKit({ stubble: spec.stubble ?? 0, brow: 1.05 }); figure.setFace('focus'); }
  const gear = shop.dress(figure, kit, spec);
  const v = () => new THREE.Vector3();
  const buf = { handR: v(), handL: v(), footR: v(), footL: v(), elbowR: v(), elbowL: v(), lookAt: v() };
  let size = 1;
  const look = (at) => { buf.lookAt.fromArray(at); if (localLook) { figure.root.updateMatrixWorld(true); figure.root.localToWorld(buf.lookAt); } return buf.lookAt; };
  return {
    figure, gear,
    /** `p` is a POSES entry. `dt` above 0 lets the head ease and the eyes blink. */
    pose(p, dt = 0) {
      const set = (k) => (p[k] ? buf[k].fromArray(p[k]) : null);
      figure.update({
        dt, hipsY: p.hipsY, hipsX: 0, hipsZ: p.hipsZ, pitch: p.pitch, yaw: p.yaw, roll: 0,
        shoeR: p.shoeR ? { pitch: p.shoeR } : null, shoeL: p.shoeL ? { pitch: p.shoeL } : null,
        handR: set('handR'), handL: set('handL'), footR: set('footR'), footL: set('footL'), elbowR: set('elbowR'), elbowL: set('elbowL'),
        lookAt: p.lookAt ? look(p.lookAt) : null,
      });
      gear.update();
    },
    /** Draw him `times` larger than life: bones, limbs, kit and shoes together. */
    resize(times) { if (times !== size) { size = times; figure.setKit({ height: spec.height * times }); } },
    dispose() { gear.dispose(); figure.dispose(); },
  };
}
