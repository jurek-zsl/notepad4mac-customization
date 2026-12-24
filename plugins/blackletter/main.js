// Blackletter: a first-person shooter drawn with nothing but background colours on a page of spaces.
// The page (Blackletter.ink) is 30 lines of 100 spaces, and one more space below. Each space is one pixel.
// The text itself never changes.

var W = 100,
  H = 30,
  PARK = (W + 1) * H,
  PAGE_LENGTH = PARK + 1;
var PROJ = 38; // rows that a wall one tile away fills
var PLANE = 0.65; // half the width of the view, as a slope
var ASPECT = 1.92; // a cell is about twice as tall as it is wide
var GAME_FILE = '~/Library/Application Support/Notepad4Mac/Plugins/dev.notepad4mac.blackletter/Blackletter.ink';

// ---------------------------------------------------------------- colours

var PALETTE = [
  '#08070c',
  '#15131f',
  '#211d30',
  '#2b2420',
  '#3d332b', // 0 black, 1-2 ceiling far/near, 3-4 floor far/near
  '#b5563c',
  '#8a3f2d',
  '#612c21',
  '#3d1d18', // 5 brick, light to dark
  '#b98645',
  '#8c6334',
  '#614426',
  '#3c2b1b', // 9 wood
  '#8fa3ad',
  '#687a85',
  '#47545d',
  '#2c353c', // 13 metal
  '#d8b36a',
  '#7a5a2a',
  '#d23c4b',
  '#5dff9b', // 17 door, 18 door trim, 19 locked door, 20 exit
  '#4b2ea8',
  '#8d6bff',
  '#f7f3e6',
  '#ff3b46', // 21 ink, 22 ink edge, 23 white, 24 red
  '#ffd23e',
  '#46d36b',
  '#e6d9b8',
  '#e2a07a',
  '#5b6472', // 25 yellow, 26 green, 27 paper, 28 hand, 29 steel
];
var INK = { v: 22, V: 21, w: 23, r: 24, y: 25, g: 26, p: 27, h: 28, s: 29, S: 13, k: 0, d: 18, o: 5 };
var WALL = { '#': 5, W: 9, M: 13 };

// ---------------------------------------------------------------- pictures

var ART = {
  blot: [
    '....vvvv....',
    '..vvVVVVvv..',
    '.vVVVVVVVVv.',
    '.vVwwVVwwVv.',
    'vVVwrVVrwVVv',
    'vVVwwVVwwVVv',
    'vVVVVVVVVVVv',
    'vVVrrrrrrVVv',
    'vVVVrwwrVVVv',
    '.vVVVVVVVVv.',
    '.vvVVvVVvvv.',
    '..v..v..v...',
  ],
  silverfish: [
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
    '.S........S.',
    '..SSssssSS..',
    '.SrSssssSrS.',
    'S.SSssssSS.S',
    '..S.S..S.S..',
  ],
  quill: [
    '........pp..',
    '......pppw..',
    '.....pppww..',
    '....pppww...',
    '....ppww....',
    '...ppwwp....',
    '...pkwkp....',
    '...pwwwp....',
    '....rrr.....',
    '.....s......',
    '.....s......',
    '.....k......',
  ],
  boss: [
    '...y...yy...y...',
    '...yy.yyyy.yy...',
    '...yyyyyyyyyy...',
    '..rrrrrrrrrrrr..',
    '.rrrrrrrrrrrrrr.',
    'rrrwwwrrrrwwwrrr',
    'rrrwkwrrrrwkwrrr',
    'rrrwwwrrrrwwwrrr',
    'rrrrrrroorrrrrrr',
    'rrrrrrroorrrrrrr',
    'rrkkkkkkkkkkkkrr',
    'rrkwkwkwkwkwkkrr',
    'rrrkkkkkkkkkkrrr',
    '.rrrrrrrrrrrrrr.',
    '..rrrorrrrorrr..',
    '...rr..rr..rr...',
  ],
  health: ['........', '........', '........', '.wwwwww.', '.wwrrww.', '.wrrrrw.', '.wwrrww.', '.wwwwww.'],
  ammo: ['........', '........', '........', '...ss...', '..vvvv..', '.vVVVVv.', '.vVVVVv.', '.vvvvvv.'],
  key: ['........', '........', '..yyy...', '..y.y...', '..yyy...', '...y....', '...yy...', '...yy...'],
  stapler: ['........', '........', '........', '........', '.rrrrrr.', '.r....r.', '.sssssss', '.sssssss'],
  cannon: ['........', '........', '........', '..SSSS..', '.SSSSSSk', '.SSSSSSk', '..ss.s..', '.ss..ss.'],
  drop: ['.vv.', 'vVVv', 'vVVv', '.vv.'],
  plate: ['.SS.', 'SyyS', 'SyyS', '.SS.'],
  burst: ['v..v..v.', '.v.vv.v.', '..vyyv..', 'vvywwyvv', 'vvywwyvv', '..vyyv..', '.v.vv.v.', 'v..v..v.'],
};

// What you hold, drawn at the bottom of the view. One letter is two cells wide.
var HANDS = [
  ['....dddd....', '....dddd....', '...dddddd...', '...hhhhhh...', '..hhhhhhhh..', '..ssssssss..', '..rrrrrrrr..'],
  [
    '.....kk.....',
    '.....SS.....',
    '....SSSS....',
    '....SssS....',
    '.....yy.....',
    '....hyyh....',
    '...hhyyhh...',
    '...hhhhhh...',
  ],
  ['....kkkk....', '...rrrrrr...', '...rrrrrr...', '...ssssss...', '..rrrrrrrr..', '..hhhhhhhh..', '..hhhhhhhh..'],
  [
    '...SSSSSS...',
    '..SSkkkkSS..',
    '..SkkkkkkS..',
    '..SSkkkkSS..',
    '..SSSSSSSS..',
    '.ssSSSSSSss.',
    '.hhsssssshh.',
    '.hhhsssshhh.',
  ],
];

// 3 by 5 letters: five rows of three bits each.
var FONT = {
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '65555',
  O: '25552',
  P: '65644',
  Q: '25563',
  R: '65655',
  S: '34216',
  T: '72222',
  U: '55557',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
  0: '75557',
  1: '26227',
  2: '71747',
  3: '71717',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71122',
  8: '75757',
  9: '75717',
  ' ': '00000',
  '.': '00002',
  '%': '51245',
  ':': '02020',
};

// ---------------------------------------------------------------- levels
// # W M walls   D door   L locked door   X way out   @ you
// b blot   s silverfish   q quill   B the Colophon   h health   a ink   k key   2 stapler   3 plate cannon

var LEVELS = [
  {
    name: 'COMPOSING ROOM',
    map: [
      '########################',
      '#@....#.......#....a...#',
      '#.....#..b....#........#',
      '#.....D.......D....b...#',
      '#..a..#.......#........#',
      '#.....#...h...#####D####',
      '#######.......#........#',
      'WWWWWWW###D####..b.....#',
      'W.....W#......#....###L#',
      'W..k..D..s....#....#...#',
      'W.....W#......#....#...#',
      'W..s..W#......#.a..#.X.#',
      'WWWWWWW#################',
    ],
  },
  {
    name: 'COLD TYPE',
    map: [
      'MMMMMMMMMMMMMMMMMMMMMMMM',
      'M@..M........M.....M...M',
      'M...M.q......D.....D.k.M',
      'M...D........M..b..M...M',
      'M...M....MM..M.....MMMMM',
      'MMMMM....MM..MMMDMMM...M',
      'M...M........M.....M.2.M',
      'M.h.D....b...M.s...D...M',
      'M...M........M...s.M.a.M',
      'MMMMMMMMDMMMMMMMMMMMMMMM',
      'M......................M',
      'M..b...MM....MM...q...hM',
      'M......................M',
      'MMMMMMMMMMMMLMMMMMMMMMMM',
      'M..........b.....b.....M',
      'M.a.................X..M',
      'MMMMMMMMMMMMMMMMMMMMMMMM',
    ],
  },
  {
    name: 'THE BINDERY',
    map: [
      'WWWWWWWWWWWWWWWWWWWWWWWW',
      'W@...W......W..........W',
      'W....D..s...W.WWWW.WWW.W',
      'W.a..W......W.W..b...W.W',
      'WWWWWW..s...D.W.WWWW.W.W',
      'W....W......W.W.Wk.W.W.W',
      'W.q..D......W.W.W..W...W',
      'W....WWWDWWWW.W.WD.WWW.W',
      'W.3..W......W.W....q...W',
      'WWWWWW.b....W.WWWWWWWWWW',
      'W...........D..........W',
      'W.h....b....W....b..a..W',
      'WWWWWWWLWWWWWWWWWWWWWWWW',
      'W......................W',
      'W..s...q....b....s...X.W',
      'WWWWWWWWWWWWWWWWWWWWWWWW',
    ],
  },
  {
    name: 'PAPER MILL',
    map: [
      '########################',
      '#@...#................h#',
      '#....D..b...MM...MM..q.#',
      '#....#......MM...MM....#',
      '#.a..#.................#',
      '######..s..........b...#',
      '#....#......MM...MM....#',
      '#.k..D..q...MM...MM..a.#',
      '#....#.................#',
      '######MMMMMMDMMMMMMMMMMM',
      'M......M......M........M',
      'M.3..b.D..s...D..b..q..M',
      'M......M......M........M',
      'MMMMMMMMMMMLMMMMMMMMMMMM',
      '#..........b...........#',
      '#.h..q............q..X.#',
      '#..........b.........a.#',
      '########################',
    ],
  },
  {
    name: 'FINAL PROOF',
    map: [
      'MMMMMMMMMMMMMMMMMMMMMMMM',
      'M@....M....h....M..a...M',
      'M.....D.........D...3..M',
      'M.a...M....b....M..a...M',
      'MMMMMMMMMMMDMMMMMMMMMMMM',
      'M......................M',
      'M.h..................h.M',
      'M.....MM........MM.....M',
      'M.....MM........MM.....M',
      'M..........B...........M',
      'M.....MM........MM.....M',
      'M.....MM........MM.....M',
      'M.a..................a.M',
      'M......................M',
      'MMMMMMMMMMMLMMMMMMMMMMMM',
      'MMMMMMMMMMM.XMMMMMMMMMMM',
      'MMMMMMMMMMMMMMMMMMMMMMMM',
    ],
  },
];

var KINDS = {
  b: { art: 'blot', name: 'blot', hp: 40, speed: 1.5, melee: 9, size: 0.85, points: 100 },
  s: { art: 'silverfish', name: 'silverfish', hp: 15, speed: 2.8, melee: 5, size: 0.8, points: 50 },
  q: { art: 'quill', name: 'quill', hp: 30, speed: 1.1, shot: 9, size: 0.95, points: 150 },
  B: { art: 'boss', name: 'Colophon', hp: 420, speed: 1.2, melee: 18, shot: 11, size: 1.5, points: 2000, boss: true },
};
var ITEMS = {
  h: { art: 'health', text: 'Blotting paper. That stops the bleeding.' },
  a: { art: 'ammo', text: 'A pot of ink.' },
  k: { art: 'key', text: 'The brass key!' },
  2: { art: 'stapler', text: 'The stapler! Best up close.' },
  3: { art: 'cannon', text: 'The plate cannon! Mind your toes.' },
};
var WEAPONS = [
  { name: 'Rubber stamp', cost: 0, wait: 0.45 },
  { name: 'Nib pistol', cost: 1, wait: 0.26 },
  { name: 'Stapler', cost: 3, wait: 0.7 },
  { name: 'Plate cannon', cost: 6, wait: 1.0 },
];
var HURT = { easy: 0.5, normal: 1, hard: 1.6 };

// ---------------------------------------------------------------- state

var mode = 'title'; // title, play, dead, cleared, won
var paused = false,
  showMap = false,
  demo = false,
  running = false;
var level = 0,
  map = [],
  mw = 0,
  mh = 0,
  doors = {},
  seen = null;
var enemies = [],
  items = [],
  shots = [],
  bursts = [];
var me = null,
  clock = 0,
  message = '',
  messageUntil = 0;
var field = null,
  fieldAt = -1;
var kills = 0,
  killsTotal = 0;
var frame = new Uint8Array(W * H),
  depth = new Float64Array(W);

function say(text) {
  message = text;
  messageUntil = clock + 3.5;
}

function newPlayer() {
  return {
    x: 0,
    y: 0,
    a: 0,
    hp: 100,
    ink: 40,
    key: false,
    have: [true, true, false, false],
    weapon: 1,
    score: 0,
    turn: 0,
    walk: 0,
    side: 0,
    wait: 0,
    flash: 0,
    hurt: 0,
    bob: 0,
  };
}

function loadLevel(n) {
  level = n;
  var rows = LEVELS[n].map,
    x,
    y,
    c;
  mh = rows.length;
  mw = rows[0].length;
  map = [];
  doors = {};
  enemies = [];
  items = [];
  shots = [];
  bursts = [];
  kills = 0;
  seen = new Uint8Array(mw * mh);
  fieldAt = -1;
  for (y = 0; y < mh; y++)
    for (x = 0; x < mw; x++) {
      c = rows[y][x];
      if (c === '@') {
        me.x = x + 0.5;
        me.y = y + 0.5;
        c = '.';
      } else if (KINDS[c]) {
        enemies.push({ kind: KINDS[c], x: x + 0.5, y: y + 0.5, hp: KINDS[c].hp, awake: false, wait: 1, hit: 0 });
        c = '.';
      } else if (ITEMS[c]) {
        items.push({ type: c, x: x + 0.5, y: y + 0.5 });
        c = '.';
      } else if (c === 'D' || c === 'L') doors[y * mw + x] = { open: 0, opening: false, locked: c === 'L' };
      map.push(c);
    }
  killsTotal = enemies.length;
  me.key = false;
  me.a = 0;
  me.turn = me.walk = me.side = 0;
  me.wait = 0;
  me.hurt = 0;
  showMap = false;
  paused = false;
  mode = 'play';
  say('Level ' + (n + 1) + ': ' + LEVELS[n].name.toLowerCase() + '. Find the brass key, then the green way out.');
}

function tile(x, y) {
  return x < 0 || y < 0 || x >= mw || y >= mh ? '#' : map[(y | 0) * mw + (x | 0)];
}
function solid(x, y) {
  var c = tile(x, y);
  if (c === '.') return false;
  if (c === 'D' || c === 'L') return doors[(y | 0) * mw + (x | 0)].open < 1;
  return true;
}

// ---------------------------------------------------------------- moving about

function touch(x, y) {
  // something you walked into
  var c = tile(x, y),
    d;
  if (c === 'X') return finishLevel();
  if (c !== 'D' && c !== 'L') return;
  d = doors[(y | 0) * mw + (x | 0)];
  if (d.locked && !me.key) {
    if (clock > messageUntil - 3) say('Locked. It needs the brass key.');
    return;
  }
  if (d.locked) {
    d.locked = false;
    say('The brass key turns.');
  }
  d.opening = true;
}

function slide(who, dx, dy, r, bump) {
  var nx = who.x + dx,
    ny = who.y + dy,
    ex = nx + (dx > 0 ? r : -r),
    ey;
  if (dx && !solid(ex, who.y - r) && !solid(ex, who.y + r)) who.x = nx;
  else if (dx && bump) bump(ex, who.y);
  ey = ny + (dy > 0 ? r : -r);
  if (dy && !solid(who.x - r, ey) && !solid(who.x + r, ey)) who.y = ny;
  else if (dy && bump) bump(who.x, ey);
}

function sees(ax, ay, bx, by) {
  var dx = bx - ax,
    dy = by - ay,
    n = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 5),
    i;
  for (i = 1; i < n; i++) if (solid(ax + (dx * i) / n, ay + (dy * i) / n)) return false;
  return true;
}

// Steps from every tile to one tile, so monsters (and the demo player) can walk around corners.
function flood(tx, ty, locked) {
  var f = new Int16Array(mw * mh).fill(-1),
    q = [(ty | 0) * mw + (tx | 0)],
    i,
    k,
    at,
    n,
    c,
    step = [1, -1, mw, -mw];
  f[q[0]] = 0;
  for (i = 0; i < q.length; i++) {
    at = q[i];
    for (k = 0; k < 4; k++) {
      n = at + step[k];
      if (n < 0 || n >= f.length || f[n] >= 0) continue;
      c = map[n];
      if (c !== '.' && c !== 'D' && !(c === 'L' && (locked || !doors[n].locked))) continue;
      f[n] = f[at] + 1;
      q.push(n);
    }
  }
  return f;
}
function downhill(f, x, y) {
  // the middle of the next tile on the way
  var at = (y | 0) * mw + (x | 0),
    best = f[at],
    to = at,
    step = [1, -1, mw, -mw],
    k,
    n;
  if (best < 0) return null;
  for (k = 0; k < 4; k++) {
    n = at + step[k];
    if (f[n] >= 0 && f[n] < best) {
      best = f[n];
      to = n;
    }
  }
  return { x: (to % mw) + 0.5, y: Math.floor(to / mw) + 0.5 };
}

// ---------------------------------------------------------------- fighting

function wound(e, amount) {
  if (e.hp <= 0) return;
  e.hp -= amount;
  e.hit = 0.12;
  e.awake = true;
  if (e.hp > 0) return;
  kills++;
  me.score += e.kind.points;
  bursts.push({ x: e.x, y: e.y, t: 0.35, size: e.kind.size });
  if (e.kind.boss) {
    items.push({ type: 'k', x: e.x, y: e.y });
    say('The Colophon cracks in two and drops the brass key!');
  } else if (e.kind.shot) items.push({ type: 'a', x: e.x, y: e.y });
}

function hurtMe(amount, by) {
  if (mode !== 'play') return;
  me.hp -= Math.round(amount * (HURT[n4m.settings.get('difficulty')] || 1));
  me.hurt = 0.2;
  if (me.hp <= 0) {
    me.hp = 0;
    mode = 'dead';
    say('Blotted out by a ' + by + '.');
  }
}

function hitscan(angle, reach, damage) {
  var dx = Math.cos(angle),
    dy = Math.sin(angle),
    best = null,
    near = reach,
    i,
    e,
    rx,
    ry,
    along,
    off;
  for (i = 0; i < enemies.length; i++) {
    e = enemies[i];
    if (e.hp <= 0) continue;
    rx = e.x - me.x;
    ry = e.y - me.y;
    along = rx * dx + ry * dy;
    off = Math.abs(rx * dy - ry * dx);
    if (along > 0 && along < near && off < 0.28 + e.kind.size * 0.2 && sees(me.x, me.y, e.x, e.y)) {
      best = e;
      near = along;
    }
  }
  if (best) wound(best, damage);
}

function fire() {
  if (mode !== 'play' || paused || showMap || me.wait > 0) return;
  var w = WEAPONS[me.weapon],
    i;
  if (me.ink < w.cost) {
    me.weapon = me.ink > 0 && me.have[1] ? 1 : 0;
    say('Not enough ink for that.');
    me.wait = 0.2;
    return;
  }
  me.ink -= w.cost;
  me.wait = w.wait;
  me.flash = 0.09;
  for (i = 0; i < enemies.length; i++)
    if (
      Math.abs(enemies[i].x - me.x) + Math.abs(enemies[i].y - me.y) < 6 &&
      sees(me.x, me.y, enemies[i].x, enemies[i].y)
    )
      enemies[i].awake = true;
  if (me.weapon === 0) hitscan(me.a, 1.7, 30);
  else if (me.weapon === 1) hitscan(me.a, 30, 14);
  else if (me.weapon === 2) for (i = -2; i <= 2; i++) hitscan(me.a + i * 0.06, 12, 10);
  else
    shots.push({
      x: me.x + Math.cos(me.a) * 0.3,
      y: me.y + Math.sin(me.a) * 0.3,
      dx: Math.cos(me.a) * 9,
      dy: Math.sin(me.a) * 9,
      mine: true,
    });
}

function nextWeapon(to) {
  if (mode !== 'play') return;
  if (to === undefined) {
    to = me.weapon;
    do {
      to = (to + 1) % 4;
    } while (!me.have[to]);
  }
  if (me.have[to]) {
    me.weapon = to;
    say(WEAPONS[to].name + '.');
  }
}

function pickUp(it) {
  if (it.type === 'h') {
    if (me.hp >= 100) return false;
    me.hp = Math.min(100, me.hp + 30);
  }
  if (it.type === 'a') {
    if (me.ink >= 120) return false;
    me.ink = Math.min(120, me.ink + 20);
  }
  if (it.type === 'k') me.key = true;
  if (it.type === '2' || it.type === '3') {
    if (!me.have[+it.type]) me.weapon = +it.type;
    me.have[+it.type] = true;
    me.ink = Math.min(120, me.ink + 20);
  }
  me.score += 10;
  say(ITEMS[it.type].text);
  return true;
}

function finishLevel() {
  if (mode !== 'play') return;
  me.score += 500;
  mode = level + 1 < LEVELS.length ? 'cleared' : 'won';
  if (!demo) {
    if (mode === 'cleared')
      n4m.storage.set('save', {
        level: level + 1,
        hp: Math.max(50, me.hp),
        ink: Math.max(30, me.ink),
        have: me.have,
        score: me.score,
      });
    else {
      n4m.storage.remove('save');
      if (me.score > (n4m.storage.get('best') || 0)) n4m.storage.set('best', me.score);
    }
  }
}

// ---------------------------------------------------------------- one step of the world

function toward(value, rate) {
  return value > 0 ? Math.min(value, rate) : Math.max(value, -rate);
}

function tick(dt) {
  var i, e, d, to, dx, dy, dist, s, k, id;
  clock += dt;
  if (mode !== 'play') return;
  me.wait = Math.max(0, me.wait - dt);
  me.flash = Math.max(0, me.flash - dt);
  me.hurt = Math.max(0, me.hurt - dt);

  // Each key press adds a little movement, which is used up smoothly here.
  k = toward(me.turn, 3.2 * dt);
  me.turn -= k;
  me.a += k;
  k = toward(me.walk, 4 * dt);
  me.walk -= k;
  me.bob += Math.abs(k) * 5;
  s = toward(me.side, 3.4 * dt);
  me.side -= s;
  if (k || s) slide(me, Math.cos(me.a) * k - Math.sin(me.a) * s, Math.sin(me.a) * k + Math.cos(me.a) * s, 0.22, touch);
  if (mode !== 'play') return;

  for (id in doors) {
    d = doors[id];
    if (d.opening && d.open < 1) {
      d.open = Math.min(1, d.open + dt * 2.5);
      if (d.open === 1) fieldAt = -1;
    }
  }

  for (i = items.length - 1; i >= 0; i--)
    if (Math.abs(items[i].x - me.x) < 0.55 && Math.abs(items[i].y - me.y) < 0.55 && pickUp(items[i]))
      items.splice(i, 1);

  k = (me.y | 0) * mw + (me.x | 0);
  if (k !== fieldAt) {
    field = flood(me.x, me.y, false);
    fieldAt = k;
  }

  for (i = enemies.length - 1; i >= 0; i--) {
    e = enemies[i];
    if (e.hp <= 0) {
      enemies.splice(i, 1);
      continue;
    }
    e.hit = Math.max(0, e.hit - dt);
    e.wait -= dt;
    dx = me.x - e.x;
    dy = me.y - e.y;
    dist = Math.sqrt(dx * dx + dy * dy);
    s = dist < 14 && sees(e.x, e.y, me.x, me.y);
    if (!e.awake) {
      if (s && dist < 9) {
        e.awake = true;
        e.wait = 0.7;
        if (e.kind.boss) say('THE COLOPHON WAKES.');
      } else continue;
    }
    if (e.kind.shot && s && e.wait <= 0 && dist > 1.2) {
      for (k = e.kind.boss ? -1 : 0; k <= (e.kind.boss ? 1 : 0); k++) {
        d = Math.atan2(dy, dx) + k * 0.25;
        shots.push({
          x: e.x,
          y: e.y,
          dx: Math.cos(d) * 4.5,
          dy: Math.sin(d) * 4.5,
          damage: e.kind.shot,
          by: e.kind.name,
        });
      }
      e.wait = e.kind.boss ? 1.5 : 1.9;
    }
    if (e.kind.melee && dist < 0.95 && e.wait <= 0) {
      hurtMe(e.kind.melee, e.kind.name);
      e.wait = 0.9;
    }
    if (dist < 0.8 || (e.kind.shot && !e.kind.boss && s && dist < 5)) continue;
    to = s ? me : downhill(field, e.x, e.y);
    if (!to) continue;
    dx = to.x - e.x;
    dy = to.y - e.y;
    d = Math.sqrt(dx * dx + dy * dy) || 1;
    slide(e, (dx / d) * e.kind.speed * dt, (dy / d) * e.kind.speed * dt, 0.25, openForMonster);
  }

  for (i = shots.length - 1; i >= 0; i--) {
    s = shots[i];
    s.x += s.dx * dt;
    s.y += s.dy * dt;
    if (s.mine) {
      d = solid(s.x, s.y);
      for (k = 0; k < enemies.length && !d; k++)
        if (enemies[k].hp > 0 && Math.abs(enemies[k].x - s.x) < 0.5 && Math.abs(enemies[k].y - s.y) < 0.5) d = true;
      if (!d) continue;
      bursts.push({ x: s.x - s.dx * dt, y: s.y - s.dy * dt, t: 0.3, size: 1.2 });
      for (k = 0; k < enemies.length; k++) {
        dist = Math.sqrt(Math.pow(enemies[k].x - s.x, 2) + Math.pow(enemies[k].y - s.y, 2));
        if (dist < 1.8) wound(enemies[k], 95 * (1 - dist / 2.4));
      }
      shots.splice(i, 1);
    } else if (solid(s.x, s.y)) shots.splice(i, 1);
    else if (Math.abs(s.x - me.x) < 0.35 && Math.abs(s.y - me.y) < 0.35) {
      hurtMe(s.damage, s.by);
      shots.splice(i, 1);
    }
  }
  for (i = bursts.length - 1; i >= 0; i--) if ((bursts[i].t -= dt) <= 0) bursts.splice(i, 1);
}

function openForMonster(x, y) {
  if (tile(x, y) === 'D') doors[(y | 0) * mw + (x | 0)].opening = true;
}

// ---------------------------------------------------------------- the demo player

function angleTo(x, y) {
  var d = Math.atan2(y - me.y, x - me.x) - me.a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

function demoStep() {
  var foe = null,
    near = 1e9,
    i,
    e,
    d,
    goal = null,
    best = 1e9,
    reach,
    want,
    to,
    turn;
  for (i = 0; i < enemies.length; i++) {
    e = enemies[i];
    d = Math.abs(e.x - me.x) + Math.abs(e.y - me.y);
    if (e.hp > 0 && d < near && d < 11 && sees(me.x, me.y, e.x, e.y)) {
      near = d;
      foe = e;
    }
  }
  if (foe) {
    turn = angleTo(foe.x, foe.y);
    me.turn = turn;
    want = me.have[2] && near < 4 && me.ink >= 3 ? 2 : me.have[3] && near > 3 && me.ink >= 20 ? 3 : me.ink > 0 ? 1 : 0;
    me.weapon = want;
    if (Math.abs(turn) < 0.12) fire();
    me.side = Math.sin(clock * 2) > 0 ? 0.3 : -0.3;
    me.walk = want === 0 ? 0.4 : near < 2.5 ? -0.3 : 0;
    return;
  }
  reach = flood(me.x, me.y, me.key);
  for (i = 0; i < items.length; i++) {
    e = items[i];
    d = reach[(e.y | 0) * mw + (e.x | 0)];
    if (d < 0 || (e.type === 'h' && me.hp > 70) || (e.type === 'a' && me.ink > 100)) continue;
    if (d < best) {
      best = d;
      goal = e;
    }
  }
  if (!goal) {
    // nothing left to collect: hunt the boss, then leave
    for (i = 0; i < enemies.length && !goal; i++) if (enemies[i].kind.boss) goal = enemies[i];
    if (!goal) {
      i = map.indexOf('X');
      goal = { x: (i % mw) + 0.5, y: Math.floor(i / mw) + 0.5, exit: true };
    }
  }
  to = downhill(goal.exit ? floodExit(goal) : flood(goal.x, goal.y, me.key), me.x, me.y);
  if (!to) return;
  if (goal.exit && Math.abs(goal.x - me.x) + Math.abs(goal.y - me.y) < 1.3) to = goal;
  if (Math.abs(to.x - me.x) + Math.abs(to.y - me.y) < 0.05) to = goal;
  turn = angleTo(to.x, to.y);
  me.turn = turn;
  me.side = 0;
  me.walk = Math.abs(turn) < 0.35 ? 0.4 : 0;
}
function floodExit(goal) {
  var at = (goal.y | 0) * mw + (goal.x | 0),
    f;
  map[at] = '.';
  f = flood(goal.x, goal.y, me.key);
  map[at] = 'X';
  return f;
}

// ---------------------------------------------------------------- drawing into the frame

function drawWorld() {
  var x,
    y,
    i,
    mid = H / 2 + Math.sin(me.bob) * 0.5,
    d;
  for (y = 0; y < H; y++) frame.fill(backdrop(y), y * W, y * W + W);
  var cos = Math.cos(me.a),
    sin = Math.sin(me.a);
  for (x = 0; x < W; x++) {
    var cam = (2 * (x + 0.5)) / W - 1,
      rx = cos - sin * PLANE * cam,
      ry = sin + cos * PLANE * cam;
    var mx = me.x | 0,
      my = me.y | 0,
      ddx = Math.abs(1 / rx),
      ddy = Math.abs(1 / ry);
    var sx = rx < 0 ? -1 : 1,
      sy = ry < 0 ? -1 : 1;
    var tx = (rx < 0 ? me.x - mx : mx + 1 - me.x) * ddx,
      ty = (ry < 0 ? me.y - my : my + 1 - me.y) * ddy,
      side = 0,
      hit = '#',
      at = 0;
    for (i = 0; i < 40; i++) {
      if (tx < ty) {
        tx += ddx;
        mx += sx;
        side = 0;
      } else {
        ty += ddy;
        my += sy;
        side = 1;
      }
      at = my * mw + mx;
      hit = map[at];
      seen[at] = 1;
      if (hit !== '.' && !((hit === 'D' || hit === 'L') && doors[at].open === 1)) break;
    }
    d = Math.max(0.05, side ? ty - ddy : tx - ddx);
    depth[x] = d;
    var u = side ? me.x + d * rx : me.y + d * ry;
    u -= Math.floor(u);
    column(x, mid, d, hit, u, side, at);
  }
}

function column(x, mid, d, hit, u, side, at) {
  var tall = PROJ / d,
    top = Math.round(mid - tall / 2),
    bottom = Math.round(mid + tall / 2),
    y,
    v,
    c,
    base;
  var shade = Math.min(3, (d < 3 ? 0 : d < 6.5 ? 1 : 2) + side);
  if (hit === 'D' || hit === 'L') bottom = Math.round(top + (bottom - top) * (1 - doors[at].open));
  for (y = Math.max(0, top); y < Math.min(H, bottom); y++) {
    v = (y - top) / tall;
    if (hit === 'X') c = v > 0.12 && v < 0.88 && u > 0.12 && u < 0.88 ? 20 : 26;
    else if (hit === 'D' || hit === 'L')
      c =
        u < 0.1 || u > 0.9 || v < 0.08
          ? 18
          : hit === 'L' && doors[at].locked && v > 0.4 && v < 0.62
            ? 19
            : shade > 1
              ? 10
              : 17;
    else {
      base = WALL[hit] || 5;
      c = base + shade;
      if (d < 4) {
        if (hit === '#') {
          if (Math.floor(v * 4) !== Math.floor((v - 1 / tall) * 4)) c = base + Math.min(3, shade + 2);
        } else if (hit === 'W') {
          if (u < 0.07 || Math.floor(v * 3) !== Math.floor((v - 1 / tall) * 3)) c = base + 3;
        } else if (u < 0.06 || (v > 0.47 && v < 0.55)) c = base + Math.min(3, shade + 2);
      }
    }
    frame[y * W + x] = c;
  }
}

function drawSprite(name, wx, wy, size, lift, flash) {
  var dx = wx - me.x,
    dy = wy - me.y,
    cos = Math.cos(me.a),
    sin = Math.sin(me.a);
  var z = dx * cos + dy * sin,
    s = -dx * sin + dy * cos;
  if (z < 0.25) return;
  var art = ART[name],
    rows = art.length,
    cols = art[0].length,
    tall = (PROJ * size) / z,
    wide = (tall * ASPECT * cols) / rows;
  var cx = (W / 2) * (1 + s / z / PLANE),
    foot = H / 2 + PROJ / z / 2 - (PROJ * lift) / z,
    left = Math.round(cx - wide / 2),
    top = Math.round(foot - tall),
    x,
    y,
    c,
    ax,
    x1 = Math.min(W, Math.round(cx + wide / 2)),
    y1 = Math.min(H, Math.round(foot));
  for (x = Math.max(0, left); x < x1; x++) {
    if (depth[x] < z) continue;
    ax = Math.min(cols - 1, Math.floor(((x - left + 0.5) / wide) * cols));
    for (y = Math.max(0, top); y < y1; y++) {
      c = art[Math.min(rows - 1, Math.floor(((y - top + 0.5) / tall) * rows))][ax];
      if (c !== '.') frame[y * W + x] = flash ? 23 : INK[c];
    }
  }
}

function drawThings() {
  var list = [],
    i,
    t;
  for (i = 0; i < items.length; i++) list.push([items[i], ITEMS[items[i].type].art, 0.5, 0, false]);
  for (i = 0; i < enemies.length; i++)
    list.push([enemies[i], enemies[i].kind.art, enemies[i].kind.size, 0, enemies[i].hit > 0]);
  for (i = 0; i < shots.length; i++) list.push([shots[i], shots[i].mine ? 'plate' : 'drop', 0.2, 0.35, false]);
  for (i = 0; i < bursts.length; i++) list.push([bursts[i], 'burst', bursts[i].size, 0.1, false]);
  for (i = 0; i < list.length; i++) {
    t = list[i][0];
    list[i].push((t.x - me.x) * (t.x - me.x) + (t.y - me.y) * (t.y - me.y));
  }
  list.sort(function (a, b) {
    return b[5] - a[5];
  });
  for (i = 0; i < list.length; i++)
    drawSprite(list[i][1], list[i][0].x, list[i][0].y, list[i][2], list[i][3], list[i][4]);
}

function drawHands() {
  var art = HANDS[me.weapon],
    x,
    y,
    c,
    kick = me.flash > 0 ? (me.weapon === 0 ? -3 : 1) : 0;
  var left = 38 + Math.round(Math.sin(me.bob / 2) * 2),
    top = H - art.length + 1 + kick;
  if (me.flash > 0 && me.weapon > 0) block(left + 8, top - 3, 8, 3, 25);
  for (y = 0; y < art.length; y++)
    for (x = 0; x < 12; x++) {
      c = art[y][x];
      if (c !== '.') block(left + x * 2, top + y, 2, 1, INK[c]);
    }
}

function block(x, y, w, h, c) {
  var i,
    a = Math.max(0, x),
    b = Math.min(W, x + w);
  for (i = Math.max(0, y); i < Math.min(H, y + h) && b > a; i++) frame.fill(c, i * W + a, i * W + b);
}

function write(text, y, c, wide) {
  // centred, in the 3 by 5 letters
  var x = Math.round((W - text.length * 4 * wide + wide) / 2),
    i,
    r,
    k,
    bits;
  for (i = 0; i < text.length; i++)
    for (r = 0; r < 5; r++) {
      bits = +FONT[text[i]][r];
      for (k = 0; k < 3; k++) if (bits & (4 >> k)) block(x + (i * 4 + k) * wide, y + r, wide, 1, c);
    }
}

function drawMap() {
  var x,
    y,
    c,
    left = (W - mw * 3) >> 1,
    top = (H - mh) >> 1,
    i;
  frame.fill(0);
  for (y = 0; y < mh; y++)
    for (x = 0; x < mw; x++) {
      if (!seen[y * mw + x]) continue;
      c = map[y * mw + x];
      block(
        left + x * 3,
        top + y,
        3,
        1,
        c === '.' ? 12 : c === 'D' ? 17 : c === 'L' ? 19 : c === 'X' ? 20 : WALL[c] + 1
      );
    }
  for (i = 0; i < items.length; i++)
    if (items[i].type === 'k' && seen[(items[i].y | 0) * mw + (items[i].x | 0)])
      block(left + (items[i].x | 0) * 3, top + (items[i].y | 0), 3, 1, 25);
  block(left + (me.x | 0) * 3, top + (me.y | 0), 3, 1, 23);
}

function render() {
  if (mode === 'title') {
    frame.fill(0);
    block(0, 0, W, 2, 21);
    block(0, H - 2, W, 2, 21);
    write('BLACKLETTER', 5, 23, 2);
    write('THE INK IS ALIVE', 13, 24, 1);
    write('PRESS ENTER', 21, clock % 1 < 0.6 ? 25 : 0, 1);
    return;
  }
  if (showMap) return drawMap();
  drawWorld();
  drawThings();
  drawHands();
  if (me.hurt > 0) {
    block(0, 0, W, 1, 24);
    block(0, H - 1, W, 1, 24);
    block(0, 0, 3, H, 24);
    block(W - 3, 0, 3, H, 24);
  }
  if (mode === 'dead') {
    block(0, 7, W, 16, 0);
    write('BLOTTED OUT', 9, 24, 2);
    write('ENTER TO TRY AGAIN', 16, 27, 1);
  } else if (mode === 'cleared') {
    block(0, 7, W, 16, 0);
    write('LEVEL CLEAR', 9, 20, 2);
    write('ENTER FOR THE NEXT', 16, 27, 1);
  } else if (mode === 'won') {
    block(0, 7, W, 16, 0);
    write('GOING HOME', 9, 25, 2);
    write('THE PRESSES ARE QUIET', 16, 27, 1);
  } else if (paused) {
    block(0, 11, W, 9, 0);
    write('PAUSED', 13, 23, 2);
  }
}

// ---------------------------------------------------------------- the frame on to the page

var shown = []; // what each colour covers now, so unchanged colours are not sent again

function same(a, b) {
  if (!a || a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) return false;
  return true;
}

// Where colours overlap, the app keeps the one that was created first underneath. So they are created once, in this
// order, and painted like layers: floor and ceiling (which never change), walls, things, and black on top of everything.
// A colour that covers nothing loses its place and would come back on top, so every colour always keeps the extra cell
// below the picture (PARK), where black hides the others.
var LAYERS = [];
(function () {
  for (var c = 1; c < PALETTE.length; c++) LAYERS.push(c);
  LAYERS.push(0);
})();
var RANK = [];
LAYERS.forEach(function (c, i) {
  RANK[c] = i;
});

function backdrop(y) {
  var d = Math.abs(y + 0.5 - H / 2);
  return y < H / 2 ? (d > 8 ? 2 : 1) : d > 8 ? 4 : 3;
}

function strips() {
  var by = [],
    c,
    x,
    y,
    o,
    end,
    r,
    open,
    i;
  for (c = 0; c < PALETTE.length; c++) by.push([]);
  for (y = 0; y < H; y++) {
    o = y * W;
    end = y * (W + 1);
    open = []; // open: strips so far, lowest layer first
    by[backdrop(y)].push([end, end + W]);
    for (x = 0; x < W; x = i) {
      c = frame[o + x];
      i = x + 1;
      while (i < W && frame[o + i] === c) i++;
      r = RANK[c];
      while (open.length && RANK[open[open.length - 1].c] > r) open.pop(); // would hide this one
      if (r < 4) continue; // the backdrop shows through
      if (open.length && open[open.length - 1].c === c)
        open[open.length - 1].strip[1] = end + i; // carries on underneath
      else {
        var s = [end + x, end + i];
        by[c].push(s);
        open.push({ c: c, strip: s });
      }
    }
  }
  for (c = 0; c < PALETTE.length; c++) by[c].push([PARK, PARK + 1]);
  return by;
}

function cells(list) {
  var n = 0,
    i;
  for (i = 0; list && i < list.length; i++) n += list[i][1] - list[i][0];
  return n;
}

function present() {
  var by = strips(),
    first = !shown.length,
    send = [],
    i,
    c;
  for (i = 0; i < LAYERS.length; i++) {
    c = LAYERS[i];
    if (first || !same(shown[c], by[c])) send.push({ c: c, grows: first ? 0 : cells(by[c]) - cells(shown[c]) });
  }
  // Colours arrive one at a time. The ones that grow go first, so a wall that changes shade never shows a hole.
  if (!first)
    send.sort(function (a, b) {
      return b.grows - a.grows;
    });
  for (i = 0; i < send.length; i++) {
    c = send[i].c;
    n4m.editor.decorate('ink' + c, by[c], { background: PALETTE[c] });
    shown[c] = by[c];
  }
  return send.length;
}

function wipe() {
  n4m.editor.clearDecorations();
  shown = [];
}

// ---------------------------------------------------------------- the strip under the page

var panel = null,
  panelText = '';

function bar(value, most) {
  var n = Math.round((value / most) * 20),
    s = '';
  for (var i = 0; i < 20; i++) s += i < n ? '█' : '░';
  return s;
}

function hud() {
  var lines;
  if (mode === 'title')
    lines = [
      'Enter  start' + (n4m.storage.get('save') ? ' (from level ' + (n4m.storage.get('save').level + 1) + ')' : ''),
      '↑ ↓ walk    ← → turn    ⇧← ⇧→ side step    Space fire    Tab weapon    ⌃M map    Esc pause',
      'Walk into doors to open them.    Best score: ' + (n4m.storage.get('best') || 0),
    ];
  else
    lines = [
      'HEALTH ' + bar(me.hp, 100) + ' ' + me.hp + '    INK ' + bar(me.ink, 120) + ' ' + me.ink,
      WEAPONS[me.weapon].name +
        '    Brass key: ' +
        (me.key ? 'yes' : 'no') +
        '    Monsters: ' +
        kills +
        ' of ' +
        killsTotal +
        '    Score: ' +
        me.score +
        (demo ? '    DEMO, press Enter to play' : ''),
      clock < messageUntil ? message : ' ',
    ];
  lines = lines.join('\n');
  if (lines === panelText) return;
  panelText = lines;
  var view = { type: 'text', style: 'mono', text: lines };
  if (panel) panel.update(view);
  else panel = n4m.ui.panel({ id: 'hud', region: 'bottom', title: 'Blackletter', view: view });
}

// ---------------------------------------------------------------- the loop

var last = 0,
  frames = 0,
  since = 0,
  checked = 0;

// The game's page: a .ink file, or (in the DevKit, which has no file) an untitled page that is empty or already our blank grid.
function isPage(d) {
  if (!d || d.large) return false;
  if (d.language === 'ink') return true;
  return !d.path && (d.text === '' || (d.text.length === PAGE_LENGTH && !/\S/.test(d.text)));
}
function inFront() {
  return isPage(n4m.documents.current());
}

function loop() {
  if (!running) return;
  var now = Date.now(),
    dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (now - checked > 500) {
    checked = now;
    if (!inFront()) return stop();
  }
  if (!paused && !showMap) {
    if (demo && mode === 'play') demoStep();
    tick(dt);
    if (demo && mode !== 'play' && mode !== 'title') demoNext();
  }
  render();
  present();
  hud();
  frames++;
  if (now - since > 5000) {
    console.log('frames per second: ' + ((frames * 1000) / (now - since)).toFixed(1));
    since = now;
    frames = 0;
  }
  var still = paused || showMap || (mode !== 'play' && mode !== 'title'); // nothing moves: use less power
  setTimeout(loop, still ? 200 : mode === 'title' ? 150 : Math.max(1, 30 - (Date.now() - now)));
}

var demoRest = 0;
function demoNext() {
  if (!demoRest) {
    demoRest = clock + 2;
    return;
  }
  clock += 0.03;
  if (clock < demoRest) return;
  demoRest = 0;
  if (mode === 'cleared') loadLevel(level + 1);
  else {
    me = newPlayer();
    loadLevel(0);
  }
}

function start() {
  if (running) return;
  if (!inFront()) return n4m.ui.toast('Open Blackletter.ink, or an empty page, to play.');
  if (n4m.editor.getText().length !== PAGE_LENGTH) {
    var line = new Array(W + 1).join(' '),
      rows = [];
    for (var i = 0; i < H; i++) rows.push(line);
    n4m.editor.replace(0, n4m.editor.getText().length, rows.join('\n') + '\n ');
  }
  n4m.editor.setSelection(PAGE_LENGTH, PAGE_LENGTH);
  n4m.editor.clearDecorations(); // nothing left over from an earlier run
  shown = [];
  running = true;
  last = since = checked = Date.now();
  frames = 0;
  loop();
}

function stop() {
  running = false;
  if (mode === 'play') paused = true;
  wipe();
  if (panel) {
    panel.dispose();
    panel = null;
    panelText = '';
  }
}

function begin() {
  var save = n4m.storage.get('save');
  demo = false;
  demoRest = 0;
  me = newPlayer();
  if (save && LEVELS[save.level]) {
    me.hp = save.hp;
    me.ink = save.ink;
    me.have = save.have.slice();
    me.score = save.score;
    loadLevel(save.level);
  } else loadLevel(0);
}

function enter() {
  if (!running) return start();
  if (demo || mode === 'title' || mode === 'dead') return begin();
  if (mode === 'cleared') return loadLevel(level + 1);
  if (mode === 'won') {
    mode = 'title';
    return;
  }
  paused = false;
  showMap = false;
}

function openGame() {
  if (!inFront()) n4m.documents.open(GAME_FILE);
  setTimeout(start, 400);
}

function press(fn) {
  return function () {
    if (!running) return start();
    if (mode === 'play' && !paused && !showMap && !demo) fn();
  };
}
function add(name, amount, most) {
  return press(function () {
    me[name] = Math.max(-most, Math.min(most, me[name] + amount));
  });
}

var ACTIONS = {
  forward: add('walk', 0.45, 0.75),
  back: add('walk', -0.45, 0.75),
  left: add('turn', -0.2, 0.34),
  right: add('turn', 0.2, 0.34),
  strafeLeft: add('side', -0.4, 0.6),
  strafeRight: add('side', 0.4, 0.6),
  fire: press(fire),
  weapon: press(function () {
    nextWeapon();
  }),
  enter: enter,
  pause: function () {
    if (mode === 'play') {
      if (showMap) showMap = false;
      else paused = !paused;
    }
  },
  map: function () {
    if (mode === 'play') {
      showMap = !showMap;
      paused = false;
    }
  },
  play: openGame,
  demo: function () {
    openGame();
    demo = true;
    me = newPlayer();
    loadLevel(0);
  },
};
Object.keys(ACTIONS).forEach(function (name) {
  n4m.commands.register('blackletter.' + name, ACTIONS[name]);
});

n4m.documents.on('activate', function (d) {
  if (d && d.language === 'ink') start();
  else if (running && !inFront()) stop();
});
if ((n4m.documents.current() || {}).language === 'ink') start();
