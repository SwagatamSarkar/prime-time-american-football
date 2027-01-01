// Where the cameras go. Pure: points in, camera position and target out. World metres, +z downfield.
/** A camera that looks along `yaw` (0 = downfield) and down by `pitch`, as near as it can be with every point in frame. */
export function fitCamera(points, target, { yaw = 0, pitch, fov, aspect, fill = 0.9, minWidth = 0 }) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
  const f = [sy * cp, -sp, cy * cp], r = [-cy, 0, sy], u = [sy * sp, cp, cy * sp]; // forward, right, up
  const tanV = Math.tan((fov * Math.PI) / 360), tanH = tanV * aspect;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let d = minWidth / 2 / tanH;
  for (const p of points) {
    const q = [p[0] - target[0], p[1] - target[1], p[2] - target[2]];
    d = Math.max(d, Math.abs(dot(q, r)) / (tanH * fill) - dot(q, f), Math.abs(dot(q, u)) / (tanV * fill) - dot(q, f));
  }
  return { position: [target[0] - f[0] * d, target[1] - f[1] * d, target[2] - f[2] * d], target, distance: d };
}

/** The play camera: behind the offense, at least `30` m wide at the ball, with every player in frame. */
export function playCamera(players, aspect, fov = 30) {
  const points = players.flatMap((p) => [[p.x, 0, p.z], [p.x, 2, p.z]]);
  return fitCamera(points, [0, 1, 3], { pitch: 0.42, fov, aspect, fill: 0.88, minWidth: 30 });
}

/** The defending camera: the play camera turned round, behind the defense, so that your own player is the near one. */
export function defenseCamera(players, aspect, fov = 30) {
  const points = players.flatMap((p) => [[p.x, 0, p.z], [p.x, 2, p.z]]);
  return fitCamera(points, [0, 1, -1], { yaw: Math.PI, pitch: 0.42, fov, aspect, fill: 0.88, minWidth: 30 });
}

/** A shot of some points: looking along `yaw` at the middle of them, as near as keeps them all in frame. */
export function frameShot(points, aspect, { yaw = 0, pitch = 0.36, fov = 30, fill = 0.92, minWidth = 12 } = {}) {
  const mid = [0, 2].map((k) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2);
  return fitCamera(points, [mid[0], 1, mid[1]], { yaw, pitch, fov, aspect, fill, minWidth });
}

/**
 * The place kick, from behind the kicker and low, so that the whole of the goal posts stands above the field.
 * `spot` is where the ball is held and `posts` the posts' z; `posts.half` and `posts.top` are their size in metres.
 * With `ball` (once it is kicked) the camera goes after it, keeping it and the posts in frame.
 */
export function kickShot(spot, posts, aspect, { ball = null, fov = 30 } = {}) {
  const { z, half, top } = posts, wide = half + 1;
  const points = [[-wide, 0, z], [wide, 0, z], [-half, top + 1.6, z], [half, top + 1.6, z]]; // room over the tips for the panel
  if (ball) points.push([ball.x, ball.y, Math.min(ball.z, z - 17)], [ball.x, 0, Math.min(ball.z, z - 17)]);
  else points.push([spot.x - 2.2, 0, spot.z - 4], [spot.x + 2.2, 0, spot.z - 4], [spot.x, 2, spot.z]);
  // upright there is height to spare, so aim lower: that lifts the ball clear of the bar along the bottom
  return fitCamera(points, [0, aspect < 1 ? 1 : 4, (points.at(-1)[2] + z) / 2], { pitch: 0.07, fov, aspect, fill: 0.92 });
}

/** The close view of the ball: from the same side as the camera over `base` but lower, so the stands are behind the players. */
export function closeCamera(base, ball) {
  const d = ['x', 'y', 'z'].map((k) => base.position[k] - base.target[k]), len = Math.hypot(...d) || 1, far = Math.max(9, len * 0.25);
  const flat = Math.hypot(d[0], d[2]) || 1, pitch = 0.22, target = [ball.x, 1, ball.z];
  const dir = [(d[0] / flat) * Math.cos(pitch), Math.sin(pitch), (d[2] / flat) * Math.cos(pitch)];
  return { position: target.map((v, i) => v + dir[i] * far), target };
}

/** The high view: the whole field from over one sideline. `from` and `to` are the z of its two end lines. */
export function highCamera({ from, to, width }, aspect, fov = 30) {
  const points = [-width / 2, width / 2].flatMap((x) => [[x, 0, from], [x, 0, to]]);
  return fitCamera(points, [0, 0, (from + to) / 2], { yaw: Math.PI / 2, pitch: 0.75, fov, aspect, fill: 0.94 });
}
