// The TV graphics: the score bug, the banner for a big play, the name cards and the replay tag. Plain DOM; learn.js says
// what to show and tv.js works out the words.
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
/** Dark or light writing on a team colour. */
export const inkOn = (n) => (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 150 ? '#111722' : '#ffffff');
const colours = (t) => `--c:${hex(t.primary)};--c2:${hex(t.accent)};--on:${inkOn(t.primary)}`;

export function createGraphics($) {
  const put = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
  const show = (id, html) => { const el = $(id); if (html === null) el.hidden = true; else { put(el, html); el.hidden = false; } };
  let wiping = 0, flashing = 0;
  return {
    /** `sides` are [{ team, score, ball }] with the visitors first. */
    bug({ sides, down, spot }) {
      show('bug', `${sides.map(({ team, score, ball }) => `<div class="bug-team" style="${colours(team)}"><b>${team.abbr}</b>${ball ? '<i></i>' : ''}<span>${score}</span></div>`).join('')}<div class="bug-down"><b>${down}</b></div>${spot ? `<div class="bug-spot"><small>BALL ON</small><b>${spot}</b></div>` : ''}`);
    },
    /** A word over the down for a moment: a first down. */
    flash(text) {
      const el = $('bugFlash'); el.textContent = text; el.hidden = false;
      clearTimeout(flashing); flashing = setTimeout(() => { el.hidden = true; }, 2600);
    },
    banner(big, team) { show('banner', big && `<div style="${colours(team)}"><b>${big.title}</b><span>${big.sub}</span></div>`); },
    /** A player's strip: team and number, name and job, and three numbers. */
    player({ team, number, name, role, stats }) {
      $('card').className = '';
      show('card', `<div class="card-team" style="${colours(team)}"><small>${team.abbr}</small><b>${number}</b></div>
        <div class="card-name"><b>${name}</b><span>${role}</span></div>
        <div class="card-stats">${stats.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`);
    },
    /** A titled strip with a row of numbers: the matchup, or the drive. */
    title({ team, title, sub, stats = [] }) {
      $('card').className = 'title';
      show('card', `<div class="card-team" style="${colours(team)}"><b>${team.abbr}</b></div><div class="card-name"><b>${title}</b><span>${sub}</span></div>
        <div class="card-stats">${stats.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`);
    },
    hideCard() { $('card').hidden = true; },
    replay(on) { $('rtag').hidden = !on; },
    /** A sweep of the team's colour across the screen, between one picture and another. */
    wipe(team) {
      const el = $('wipe'); el.style.cssText = colours(team); el.className = ''; void el.offsetWidth; el.className = 'go';
      clearTimeout(wiping); wiping = setTimeout(() => { el.className = ''; }, 600);
    },
    clear() {
      clearTimeout(wiping); clearTimeout(flashing);
      for (const id of ['bug', 'bugFlash', 'banner', 'card', 'rtag']) $(id).hidden = true;
      $('wipe').className = '';
    },
  };
}
