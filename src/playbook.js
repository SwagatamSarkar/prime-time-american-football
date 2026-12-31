// Formations as numbers. Pure. Yards from the ball: +x toward the offense's left, +z downfield (the way the offense goes).
// Slots are in the same order as roster.js's 11 for that unit. `stance` is a POSES key.
export const YARD = 0.9144;

export const FORMATIONS = {
  offense: { // shotgun, three receivers and a tight end
    slots: [
      ['QB', 0, -5, 'ready'], ['RB', -2.2, -5, 'ready'],
      ['WR', 15.5, -0.9, 'set'], ['WR', -15.5, -1.8, 'set'], ['WR', 9, -1.8, 'set'], ['TE', -5, -1.1, 'three'],
      ['LT', 3.2, -1.2, 'three'], ['LG', 1.6, -1.1, 'three'], ['C', 0, -0.9, 'three'], ['RG', -1.6, -1.1, 'three'], ['RT', -3.2, -1.2, 'three'],
    ],
  },
  defense: { // four linemen, two linebackers, five defensive backs
    slots: [
      ['DE', 4.4, 1.1, 'three'], ['DT', 1.1, 1.1, 'three'], ['DT', -2.2, 1.1, 'three'], ['DE', -5.8, 1.2, 'three'],
      ['LB', 2.4, 4.6, 'ready'], ['LB', -2.6, 4.6, 'ready'], ['NB', 8.6, 4, 'ready'],
      ['CB', 15, 5.5, 'ready'], ['CB', -15.2, 4.5, 'ready'], ['S', 6.5, 12, 'stand'], ['S', -7, 13, 'stand'],
    ],
  },
};

/** Where one unit stands, in metres from the ball, and which way each player faces (radians about +y; 0 looks downfield). */
export function lineUp(unit) {
  return FORMATIONS[unit].slots.map(([pos, x, z, stance]) => ({ pos, x: x * YARD, z: z * YARD, stance, turn: unit === 'offense' ? 0 : Math.PI }));
}
