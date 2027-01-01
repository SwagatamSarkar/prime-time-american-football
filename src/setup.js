// The setup screen: league, the two teams, whose stadium and the time of day. DOM only; teams.js holds the choices.
import { LEAGUES, TIMES, teamById, teamName, teamsIn, matchup } from './teams.js';

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

export function createSetup({ match, change, done }) {
  const $ = (id) => document.getElementById(id);
  let before = '';
  const set = (patch) => { change({ ...match(), ...patch }); render(); };
  const buttons = (host, items, on, pick) => $(host).replaceChildren(...items.map(([value, label]) => {
    const b = document.createElement('button');
    b.textContent = label; b.dataset.v = String(value); b.setAttribute('aria-pressed', value === on);
    b.onclick = () => { pick(value); $(host).querySelector(`[data-v="${value}"]`)?.focus(); };
    return b;
  }));
  const chip = (team) => `<i style="background:${hex(team.primary)};border-color:${hex(team.accent)}"></i>`;

  function render() {
    const m = matchup(match()), list = teamsIn(m.mine.league);
    buttons('setupLeague', Object.entries(LEAGUES), m.mine.league, (league) => { if (league !== m.mine.league) set({ team: teamsIn(league)[0].id, opponent: teamsIn(league)[1].id }); });
    for (const [id, team] of [['setupTeam', m.mine], ['setupOpponent', m.theirs]]) {
      $(id).replaceChildren(...list.map((t) => new Option(teamName(t), t.id, false, t.id === team.id)));
    }
    $('setupCard').innerHTML = [[m.mine, m.myKit], [m.theirs, m.theirKit]].map(([t, kit]) =>
      `<div class="club" style="background:${hex(kit.jersey)};color:${hex(kit.numbers)};border-color:${hex(t.accent)}"><b>${t.nick}</b><span>${t === m.host ? 'Home' : 'Visitors'}</span></div>`).join('');
    buttons('setupWhere', [[true, 'Your stadium'], [false, 'Their stadium']], m.atHome, (atHome) => set({ atHome }));
    buttons('setupTime', Object.entries(TIMES), m.time, (time) => set({ time }));
    $('setupNote').textContent = `${m.host.venue}. Teams change the look only: they all play alike.`;
  }

  /** The matchup line on the menu. */
  function summary() {
    const m = matchup(match());
    $('toSetup').innerHTML = `${chip(m.mine)}${m.mine.nick} vs ${chip(m.theirs)}${m.theirs.nick} · ${TIMES[m.time]} · Change`;
  }

  function open() { before = JSON.stringify(match()); render(); $('setup').hidden = false; $('setupDone').focus(); }
  function close() {
    $('setup').hidden = true; summary();
    if (JSON.stringify(match()) !== before) done();
  }
  // picking the opponent's team as your own swaps the two
  $('setupTeam').onchange = (e) => { const m = match(); set({ team: e.target.value, opponent: e.target.value === m.opponent ? m.team : m.opponent }); };
  $('setupOpponent').onchange = (e) => { const m = match(), id = e.target.value; set({ opponent: id, team: id === m.team ? teamById(m.opponent).id : m.team }); };
  $('setupDone').onclick = close;
  $('toSetup').onclick = open;
  // keys meant for this screen do not reach the game behind it
  addEventListener('keydown', (e) => { if ($('setup').hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') close(); }, true);
  return { open, summary };
}
