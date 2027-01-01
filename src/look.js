// The sky and light at each time of day, as plain numbers. Day is the look the game has always had. Clear at every hour:
// no fog and no haze. Pure.
export const LOOKS = {
  day: {
    sky: [[0, '#2f78d8'], [0.55, '#9fd0ff'], [0.62, '#cfe8ff'], [1, '#cfe8ff']], exposure: 1.22,
    hemiSky: 0xdcebff, hemiGround: 0x8a9462, hemi: 1.55, sunColor: 0xfff0d4, sun: 2.6, sunAt: [14, 22], rimColor: 0x9fc2ff, rim: 0.8, lamps: 0, boards: 0xe6e6e6, stands: 1,
  },
  dusk: {
    sky: [[0, '#27386e'], [0.42, '#8a5a86'], [0.55, '#e0806a'], [0.62, '#f8b469'], [1, '#f8b469']], exposure: 1.22,
    hemiSky: 0xf4dcea, hemiGround: 0x84907a, hemi: 1.6, sunColor: 0xffd2a4, sun: 2.5, sunAt: [28, 15], rimColor: 0x9fb2f0, rim: 0.9, lamps: 0.6, boards: 0xf2f2f2, stands: 0.82,
  },
  night: {
    sky: [[0, '#040812'], [0.5, '#0b1530'], [0.62, '#1c2c4c'], [1, '#1c2c4c']], exposure: 1.18,
    hemiSky: 0xd4e0ff, hemiGround: 0x788a70, hemi: 1.7, sunColor: 0xf2f6ff, sun: 2.9, sunAt: [6, 30], rimColor: 0xcfe0ff, rim: 1.3, lamps: 1, boards: 0xffffff, stands: 0.42,
  },
};
export const lookFor = (time) => LOOKS[time] ?? LOOKS.day;
