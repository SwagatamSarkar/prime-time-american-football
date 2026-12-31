// Sample poses as numbers, in the figure's own frame: +z forward, +x the figure's left, +y up. Pure.
export const POSES = {
  stand: { label: 'Stand', hipsY: 0.87, hipsZ: 0, pitch: 0.04, yaw: 0, handR: [-0.45, 0.8, 0.08], handL: [0.45, 0.8, 0.08], footR: [-0.24, 0, -0.02], footL: [0.24, 0, 0.04] },
  ready: { label: 'Two-point stance', hipsY: 0.72, hipsZ: -0.05, pitch: 0.5, yaw: 0, handR: [-0.24, 0.7, 0.36], handL: [0.24, 0.7, 0.36], footR: [-0.27, 0, -0.14], footL: [0.27, 0, 0.1], lookAt: [0, 1.2, 6] },
  three: { label: 'Three-point stance', hipsY: 0.6, hipsZ: -0.14, pitch: 1.18, yaw: 0, handR: [-0.16, 0.07, 0.55], handL: [0.3, 0.6, 0.3], footR: [-0.27, 0, -0.42], footL: [0.27, 0, -0.02], lookAt: [0, 0.9, 6] },
  // the receivers' split stance: upright, one foot forward. Used in formations only.
  set: { label: 'Split stance', formationOnly: true, hipsY: 0.8, hipsZ: 0, pitch: 0.28, yaw: 0, handR: [-0.3, 0.86, 0.14], handL: [0.3, 0.92, 0.24], footR: [-0.18, 0, -0.28], footL: [0.18, 0, 0.24], lookAt: [0, 1.4, 8] },
  throw: { label: 'Throwing', hipsY: 0.86, hipsZ: 0.02, pitch: 0.08, yaw: -0.55, handR: [-0.46, 1.66, -0.16], handL: [0.14, 1.36, 0.5], elbowR: [-1, -0.1, -0.2], footR: [-0.22, 0, -0.26], footL: [0.2, 0, 0.36], lookAt: [0, 1.5, 8] },
  run: { label: 'Running', hipsY: 0.87, hipsZ: 0.05, pitch: 0.28, yaw: 0.1, handR: [-0.3, 1.16, 0.34], handL: [0.3, 0.86, -0.26], footR: [-0.13, 0.3, -0.48], footL: [0.13, 0, 0.3], lookAt: [0, 1.4, 8] },
};
