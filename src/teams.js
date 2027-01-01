// Invented teams, pro and college: names, colours, home stadium and the kits made from them. Pure.
// Pro teams use real cities with made-up names, as the baseball game does; the colleges and their towns are made up.
// Colours only change what you see: every team plays with the same ratings.

export const LEAGUES = { pro: 'Pro', college: 'College' };

// id, league, city or school, nickname, abbreviation, jersey colour, accent, helmet colour, stadium
const t = (id, league, city, nick, abbr, primary, accent, helmet, venue) => ({ id, league, city, nick, abbr, primary, accent, helmet, venue });
export const TEAMS = [
  t('pilots', 'pro', 'St. Louis', 'Pilots', 'STL', 0x123372, 0xd9a21b, 0xd08a00, 'Runway Field'),
  t('harbormen', 'pro', 'Boston', 'Harbormen', 'BOS', 0x7a1220, 0xc3c8d0, 0x7a1220, 'Lantern Wharf'),
  t('skyliners', 'pro', 'New York', 'Skyliners', 'NYC', 0x0f5c63, 0xd8e4ec, 0xc3c8d0, 'Rooftop Stadium'),
  t('gales', 'pro', 'Chicago', 'Gales', 'CHI', 0x2b2f38, 0x8fd0f0, 0x8fd0f0, 'Windbreak Field'),
  t('comets', 'pro', 'Los Angeles', 'Comets', 'LAX', 0x3a2a7a, 0xff9a2e, 0x3a2a7a, 'Starlight Bowl'),
  t('marshals', 'pro', 'Dallas', 'Marshals', 'DAL', 0x4a2e1c, 0xf0e0c0, 0xf0e0c0, 'Lone Post Stadium'),
  t('orcas', 'pro', 'Seattle', 'Orcas', 'SEA', 0x14161a, 0x39c0c8, 0x14161a, 'Tidewater Dome Yard'),
  t('tritons', 'pro', 'Miami', 'Tritons', 'MIA', 0xb8402c, 0x14305a, 0xf4f6fa, 'Coral Stadium'),
  t('summits', 'pro', 'Denver', 'Summits', 'DEN', 0x5c1f3a, 0xbfe1ff, 0x5c1f3a, 'Timberline Field'),
  t('kingsnakes', 'pro', 'Atlanta', 'Kingsnakes', 'ATL', 0x1f4a24, 0xf2d230, 0x14161a, 'Canopy Park'),
  t('voyagers', 'pro', 'Houston', 'Voyagers', 'HOU', 0x24246a, 0xb8e04a, 0x24246a, 'Launchpad Stadium'),
  t('dustdevils', 'pro', 'Phoenix', 'Dust Devils', 'PHX', 0x9a4a2a, 0xf0d8a8, 0xf0d8a8, 'Red Mesa Field'),
  t('foundry', 'pro', 'Detroit', 'Foundry', 'DET', 0x3a3f48, 0xe2761b, 0xe2761b, 'Anvil Yard'),
  t('founders', 'pro', 'Philadelphia', 'Founders', 'PHI', 0x2c5aa0, 0xf4efdc, 0xf4efdc, 'Bellfounder Stadium'),
  t('pioneers', 'pro', 'Portland', 'Pioneers', 'POR', 0x3d5a2a, 0xd8641a, 0x3d5a2a, 'Wagon Road Park'),
  t('lamplighters', 'pro', 'San Antonio', 'Lamplighters', 'SAT', 0x101c3a, 0xf2b632, 0xf2b632, 'Riverlight Field'),
  t('rivermen', 'college', 'Redwater State', 'Rivermen', 'RWS', 0xa3201f, 0xf4f4f4, 0xa3201f, 'Levee Stadium'),
  t('anvils', 'college', 'Kingsbury Tech', 'Anvils', 'KBT', 0x23262e, 0xd9a520, 0xd9a520, 'Forge Field'),
  t('foresters', 'college', 'Pinecrest', 'Foresters', 'PIN', 0x1c4a2a, 0xe0c060, 0xe0c060, 'The Clearing'),
  t('mariners', 'college', 'Port Ellery', 'Mariners', 'PEL', 0x10335c, 0x7fd0e0, 0x10335c, 'Breakwater Bowl'),
  t('griffins', 'college', 'Harrowgate', 'Griffins', 'HAR', 0x4a1f6a, 0xd9dde3, 0xd9dde3, 'Gatehouse Stadium'),
  t('prospectors', 'college', 'Copper Valley', 'Prospectors', 'CPV', 0x8a4a1c, 0xf4efdc, 0x8a4a1c, 'Pickaxe Field'),
  t('norse', 'college', 'Northfield', 'Norse', 'NFD', 0x17457a, 0xf4f4f4, 0xf4f4f4, 'Longship Field'),
  t('herons', 'college', 'Eastmere', 'Herons', 'EMR', 0x2f5f6a, 0xff8a66, 0x2f5f6a, 'Marsh Meadow'),
  t('otters', 'college', 'Calder Poly', 'Otters', 'CAL', 0x4a3528, 0x8fe09a, 0x4a3528, 'Millpond Stadium'),
  t('rooks', 'college', 'Stonebridge', 'Rooks', 'STB', 0x17171c, 0xc8102e, 0x17171c, 'The Battlement'),
  t('pelicans', 'college', 'Bluff City', 'Pelicans', 'BLF', 0x005f6a, 0xf2b51d, 0xf2b51d, 'Bluffside Bowl'),
  t('bison', 'college', 'Marlow A&M', 'Bison', 'MAM', 0x5a1c1c, 0xe8d8b0, 0xe8d8b0, 'Prairie Field'),
  t('kingfishers', 'college', 'Sterling Falls', 'Kingfishers', 'SFL', 0x0d6a8a, 0xf28c28, 0x0d6a8a, 'Cascade Stadium'),
  t('hornets', 'college', 'Amberly', 'Hornets', 'AMB', 0x6a4e00, 0x17171c, 0x17171c, 'Hive Field'),
  t('owls', 'college', 'Westhollow', 'Owls', 'WHO', 0x3a2a60, 0xf0e0a0, 0xf0e0a0, 'Lantern Hollow'),
  t('yetis', 'college', 'Cold Spring', 'Yetis', 'CSP', 0x2a4a8a, 0xbfe1ff, 0xf4f4f4, 'Icehouse Stadium'),
];

export const teamById = (id) => TEAMS.find((team) => team.id === id) ?? TEAMS[0];
export const teamName = (team) => `${team.city} ${team.nick}`;
export const teamsIn = (league) => TEAMS.filter((team) => team.league === league);

const WHITE = 0xe9ebef, DARK = 0x14161a;
/** The home team wears its colour, the visitors wear white: the two sides can always be told apart. */
export function kitFor(team, { home = true } = {}) {
  const { primary, accent, helmet } = team;
  const stripe = helmet === primary ? accent : primary;
  return home
    ? { jersey: primary, numbers: 0xffffff, numberEdge: accent, helmet, stripe: stripe === helmet ? 0xffffff : stripe, trim: primary, mask: 0xc3c8d0, pants: 0xd5d9e0, socks: primary, gloves: 0x16181d, shoes: DARK }
    : { jersey: WHITE, numbers: primary, numberEdge: DARK, helmet, stripe: stripe === helmet ? WHITE : stripe, trim: DARK, mask: 0x2a2d33, pants: primary, socks: WHITE, gloves: primary, shoes: WHITE };
}

// ------------------------------------------------------------ the match chosen on the setup screen
export const TIMES = { day: 'Day', dusk: 'Twilight', night: 'Night' };
export const DEFAULT_MATCH = { team: 'pilots', opponent: 'harbormen', atHome: true, time: 'day' };

/** A saved or half-made choice, made whole: two different teams of one league. */
export function normalizeMatch(saved) {
  const m = { ...DEFAULT_MATCH, ...(saved && typeof saved === 'object' ? saved : {}) };
  const mine = teamById(m.team);
  let theirs = teamById(m.opponent);
  if (theirs.league !== mine.league || theirs.id === mine.id) theirs = teamsIn(mine.league).find((team) => team.id !== mine.id);
  return { team: mine.id, opponent: theirs.id, atHome: m.atHome !== false, time: Object.hasOwn(TIMES, m.time) ? m.time : 'day' };
}

/** Everything the screens need to draw a match: the two teams, their kits and the home side. */
export function matchup(match) {
  const m = normalizeMatch(match), mine = teamById(m.team), theirs = teamById(m.opponent), host = m.atHome ? mine : theirs;
  return { ...m, mine, theirs, host, visitor: m.atHome ? theirs : mine, myKit: kitFor(mine, { home: m.atHome }), theirKit: kitFor(theirs, { home: !m.atHome }) };
}
