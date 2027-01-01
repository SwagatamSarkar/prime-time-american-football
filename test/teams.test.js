import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, LEAGUES, teamById, teamsIn, teamName, kitFor, normalizeMatch, matchup, DEFAULT_MATCH } from '../src/teams.js';

const bright = (c) => (0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255)) / 255;

test('both leagues have 16 teams with their own ids, names and stadiums', () => {
  for (const league of Object.keys(LEAGUES)) assert.equal(teamsIn(league).length, 16);
  for (const key of [(t) => t.id, teamName, (t) => t.nick, (t) => t.abbr, (t) => t.venue]) assert.equal(new Set(TEAMS.map(key)).size, TEAMS.length);
});

test('the home jersey is dark enough for white numbers, so it stands apart from the white visitors', () => {
  for (const t of TEAMS) {
    assert.ok(bright(t.primary) < 0.45, t.id);
    assert.ok(bright(kitFor(t, { home: false }).jersey) > 0.85, t.id);
    for (const home of [true, false]) { const k = kitFor(t, { home }); assert.notEqual(k.stripe, k.helmet, t.id); }
  }
});

test('a saved choice is made whole: one league, two different teams', () => {
  assert.deepEqual(normalizeMatch(null), DEFAULT_MATCH);
  assert.deepEqual(normalizeMatch('junk'), DEFAULT_MATCH);
  const m = normalizeMatch({ team: 'owls', opponent: 'owls', time: 'midnight' });
  assert.equal(teamById(m.opponent).league, 'college');
  assert.notEqual(m.opponent, 'owls');
  assert.equal(m.time, 'day');
});

test('the stadium belongs to the home side', () => {
  const away = matchup({ atHome: false });
  assert.equal(away.host.id, DEFAULT_MATCH.opponent);
  assert.equal(away.theirKit.jersey, away.theirs.primary);
});
