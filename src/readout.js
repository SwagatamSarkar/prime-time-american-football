// The text of the on-screen frame rate and draw call readout. Pure.
const n = (x) => (x > 0 ? x.toFixed(0) : '--');

/**
 * `stats` is the engine's FrameStats of the time between frames. `info` = { calls, triangles, work (ms of CPU a frame spent
 * posing and drawing), tier, pixelRatio, width, height }.
 */
export function readoutLines(stats, info) {
  const slow = stats.percentile(99);
  return [
    `${n(stats.fps)} fps · slowest 1% ${n(slow ? 1000 / slow : 0)} fps`,
    `${info.calls} draw calls · ${(info.triangles / 1e6).toFixed(2)}M triangles`,
    `CPU ${info.work.toFixed(1)} ms a frame · ${info.tier} · ${info.width}×${info.height} at ${info.pixelRatio.toFixed(1)}x`,
  ];
}
