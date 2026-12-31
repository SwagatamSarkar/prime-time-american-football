// Which graphics tier runs, and what each tier means for a player figure. Pure.
import { autoPick, normalizeQuality, startsLowUa } from '@prime-time/engine/render/quality.js';

/** Phones are capped at Low: the engine would otherwise let auto quality raise one to Standard. */
export function tierFor(setting, info = {}) {
  if (info.phone) return 'low';
  const s = normalizeQuality(setting);
  return s === 'auto' ? autoPick(info) : s;
}
export const isPhone = (ua) => startsLowUa(ua) && !/Xbox/i.test(String(ua || ''));
/** The rig's level of detail: full on Standard and High, lighter on Low only. */
export const lodFor = (tier) => (tier === 'low' ? 2 : 0);
