// Emberwick: a text adventure with pixel art, played in the page.
//
// The page holds 56 lines of 160 half blocks. Each character is two pixels: its background is the top one and its text colour the
// bottom one. The words never change, only the colours. You play in the panel beside it, by typing or by choosing.

// ---------------------------------------------------------------- the picture: 160 by 112 pixels, one colour number each

var W = 160,
  H = 112;
var fb = new Uint8Array(W * H);

var PALETTE = [
  '#1b1a2e',
  '#a4df62',
  '#74c250',
  '#4a9a45',
  '#2c6e4a',
  '#1d4a41',
  '#f0dca6',
  '#d6b274', // 0 outline, 1-5 greens, 6-8 path
  '#a67c4c',
  '#c2834a',
  '#8f5635',
  '#5a3226',
  '#a5ebf4',
  '#58bbe8',
  '#2f7cc4',
  '#d3d8e6', // 9-11 wood, 12-14 water, 15-18 stone
  '#9aa3bd',
  '#646b8c',
  '#3b3f60',
  '#fffbf0',
  '#e6544e',
  '#a12f45',
  '#ffdf59',
  '#f5973c', // 19 white, 20-21 red, 22 yellow, 23 orange
  '#f8cfa2',
  '#d5946f',
  '#4468d0',
  '#b98ae6',
  '#6b429e',
  '#f7a5c4',
  '#4c4a6b',
  '#6df2cd', // 24-25 skin, 26 blue, 27-28 purple, 29 pink, 30 cave, 31 teal
];
var KEY = {
  k: 0,
  L: 1,
  g: 2,
  G: 3,
  l: 4,
  d: 5,
  f: 6,
  F: 7,
  D: 8,
  n: 9,
  N: 10,
  m: 11,
  c: 12,
  C: 13,
  e: 14,
  a: 15,
  A: 16,
  z: 17,
  Z: 18,
  w: 19,
  r: 20,
  R: 21,
  y: 22,
  o: 23,
  s: 24,
  S: 25,
  b: 26,
  p: 27,
  P: 28,
  i: 29,
  v: 30,
  t: 31,
};

function dot(x, y, c) {
  if (x >= 0 && y >= 0 && x < W && y < H) fb[(y | 0) * W + (x | 0)] = c;
}
function box(x, y, w, h, c) {
  var a = Math.max(0, x),
    b = Math.min(W, x + w),
    i;
  for (i = Math.max(0, y); i < Math.min(H, y + h) && b > a; i++) fb.fill(c, i * W + a, i * W + b);
}
function oval(cx, cy, rx, ry, c) {
  for (var y = Math.ceil(-ry); y <= ry; y++) {
    var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    box(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1, c);
  }
}
function noise(x, y) {
  var n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 1000;
}
function stamp(rows, x, y, how) {
  // how: { flip, mirror (the rows are the left half), swap: {from: to}, white }
  how = how || {};
  for (var j = 0; j < rows.length; j++) {
    var r = rows[j],
      n = r.length,
      all = how.mirror ? n * 2 : n;
    for (var i = 0; i < all; i++) {
      var k = i < n ? r[i] : r[all - 1 - i];
      if (k === '.') continue;
      if (how.swap && how.swap[k]) k = how.swap[k];
      dot(x + (how.flip ? all - 1 - i : i), y + j, how.white && k !== 'k' ? 19 : KEY[k]);
    }
  }
}

// ---------------------------------------------------------------- people and creatures

var FRONT = [
  '................',
  '.....kkkkkk.....',
  '....kNnnnnNk....',
  '...kNnnnnnnNk...',
  '...knnsnnsnnk...',
  '...knssssssnk...',
  '...kNskssksNk...',
  '....kssssssk....',
  '....kooooook....',
  '...kbbooobbbk...',
  '...ksbbbbbbsk...',
  '...ksbbyybbsk...',
  '....kbbbbbbk....',
  '....kmmkkmmk....',
  '....kmmkkmmk....',
  '.....kk..kk.....',
];
var BACK = [
  '................',
  '.....kkkkkk.....',
  '....kNnnnnNk....',
  '...kNnnnnnnNk...',
  '...knnnnnnnnk...',
  '...kNnnnnnnNk...',
  '...kNNnnnnNNk...',
  '....kNNNNNNk....',
  '....kooooook....',
  '...kbboobbbbk...',
  '...kbbbobbbbk...',
  '...ksbbobbbsk...',
  '....kbbbbbbk....',
  '....kmmkkmmk....',
  '....kmmkkmmk....',
  '.....kk..kk.....',
];
var SIDE = [
  '................',
  '.....kkkkkk.....',
  '....kNnnnnnk....',
  '...kNnnnnnnnk...',
  '...kNnnnnnssk...',
  '...kNnnnsssskk..',
  '...kNNnnsskssk..',
  '....kNnssssssk..',
  '.....kooooook...',
  '...kookbbbbbk...',
  '....kkbbsbbbk...',
  '.....kbbsbbbk...',
  '.....kbbbbbbk...',
  '.....kmmkmmk....',
  '.....kmmkmmk....',
  '......kk.kk.....',
];
var STEP = ['....kbbbbbbk....', '...kmmkkkmmk....', '...kmmk..kmmk...', '....kk....kk....'];

function person(x, y, look, swap, stepping, white) {
  var rows = look === 'up' ? BACK : look === 'left' || look === 'right' ? SIDE : FRONT;
  if (stepping) rows = rows.slice(0, 12).concat(STEP);
  oval(x + 8, y + 15, 6, 2, shade);
  stamp(rows, x, y, { flip: look === 'left', swap: swap, white: white });
}
var shade = 3; // what a shadow looks like on this ground

function wren(x, y, look, stepping) {
  person(x, y, look, null, stepping, hurt);
  var left = look === 'left',
    px = look === 'right' ? x + 13 : left ? x + 2 : look === 'up' ? x + 13 : x + 1; // the lamplighter's pole
  box(px, y - 2, 1, 17, 10);
  box(px - 1, y - 6, 3, 1, 0);
  box(px - 1, y - 5, 3, 3, S.items.oil ? 22 : 16);
  box(px - 1, y - 2, 3, 1, 0);
  dot(px, y - 4, S.items.oil ? 19 : 15);
}
var OSK = { n: 'a', N: 'A', o: 'r', b: 'P' },
  TANSY = { n: 'r', N: 'R', o: 'w', b: 'l', s: 'S', S: 'N' },
  PIP = { n: 'y', N: 'o', o: 'g', b: 'r' },
  BRAM = { n: 'm', N: 'k', o: 'f', b: 'z' };
function beard(x, y, c) {
  box(x + 5, y + 7, 6, 1, c);
  box(x + 5, y + 8, 6, 2, c);
  box(x + 6, y + 10, 4, 1, c);
}

var MOTH = [
  '......k...',
  '.......k..',
  '..kkk...kk',
  '.kPppkk.kp',
  'kPpyypPkpr',
  'kPpyypppkP',
  'kPPppppPkp',
  '.kPPpppPkP',
  '..kkPPPkkp',
  '..kPppPkkP',
  '.kPpyppk.k',
  '.kPppPk...',
  '..kkkk....',
];
var THORN = [
  '....k...k',
  '...klk.kl',
  '....kllkl',
  '..kkddlll',
  '.kddGddll',
  'kkdGGdddd',
  '.kdGyykdd',
  'kkdGykkdd',
  '.kddGGddd',
  'kkddkwkwk',
  '.kkddkkkk',
  '..kkddddd',
  '...kkkkkk',
  '...kk.kk.',
];
var FLITTER = [
  'k.........',
  'kk...k...k',
  'kpk..kk.kP',
  'kPpkkkPkPP',
  'kPppPkkPtP',
  '.kPppPkPPP',
  '.kkPkPkPwk',
  '..k.kk.kPP',
  '........kk',
];
var TOAD = [
  '...........k',
  '..........ky',
  '..........ky',
  '...........k',
  '....kkk....k',
  '...kgygk..kg',
  '...kgkykkkgg',
  '...kGgggGGGG',
  '..kGGGGGGGGG',
  '.kGgGGGkkkkk',
  '.kGGGGGGkRRR',
  'kdGGGGggffff',
  'kdGGGgffffff',
  'kdGGkgffffff',
  '.kdGGkgfffff',
  '.kkkkkkkkkkk',
];
var BADGER = [
  '......kk....',
  '.....kaakkkk',
  '.....kakZZww',
  '.....kwZZwww',
  '.....kwZZwww',
  '.....kwZwwww',
  '.....kwZZwww',
  '.....kwwZwww',
  '......kwwwkk',
  '....kkkwwwkk',
  '...kgGkkwwww',
  '..kgGGzzkkkk',
  '..kGGzzzAAaa',
  '..kGzzzzAaaa',
  '..kdzzzzAAaa',
  '...kkkkkkkkk',
];

function snuffer(x, y, how) {
  // a tall cloak under a brass bell
  var white = how && how.white,
    i,
    w;
  oval(x + 16, y + 46, 15, 4, shade);
  for (i = 0; i < 28; i++) {
    w = 7 + Math.round(i * 0.32);
    box(x + 16 - w - 1, y + 18 + i, w * 2 + 2, 1, 0);
    box(x + 16 - w, y + 18 + i, w * 2, 1, white ? 19 : 28);
    box(x + 16 - w, y + 18 + i, 3, 1, white ? 19 : 27);
    if (i > 8) {
      box(x + 13, y + 18 + i, 1, 1, 0);
      box(x + 20, y + 18 + i, 1, 1, 18);
    }
  }
  for (i = 0; i < 5; i++) {
    box(x + 2 + i * 6, y + 44 + (i % 2), 3, 3, 0);
  }
  box(x + 9, y + 14, 14, 9, 0);
  box(x + 11, y + 17, 3, 2, white ? 19 : 31);
  box(x + 18, y + 17, 3, 2, white ? 19 : 31);
  dot(x + 12, y + 17, 19);
  dot(x + 19, y + 17, 19);
  for (i = 0; i < 12; i++) {
    w = 3 + Math.round(i * 0.75);
    box(x + 16 - w - 1, y + 3 + i, w * 2 + 2, 1, 0);
    box(x + 16 - w, y + 3 + i, w * 2, 1, white ? 19 : 23);
    box(x + 16 - w + 1, y + 3 + i, 2, 1, 22);
    box(x + 16 + w - 3, y + 3 + i, 3, 1, white ? 19 : 8);
  }
  box(x + 3, y + 15, 26, 1, 0);
  box(x + 4, y + 14, 24, 1, 22);
  box(x + 13, y, 6, 1, 0);
  box(x + 12, y + 1, 2, 2, 0);
  box(x + 18, y + 1, 2, 2, 0);
}

// ---------------------------------------------------------------- the land

function meadow(base, tuft, light) {
  var x, y, n;
  shade = tuft;
  fb.fill(base);
  for (y = 2; y < H; y += 7)
    for (x = 1; x < W; x += 9) {
      n = noise(x, y);
      if (n < 330) {
        dot(x + (n % 5), y, tuft);
        dot(x + (n % 5) + 2, y, tuft);
        dot(x + (n % 5) + 1, y + 1, tuft);
      } else if (n < 470) {
        box(x + (n % 4), y + 1, 3, 1, light);
        dot(x + (n % 4) + 1, y, light);
      }
    }
}
function trail(parts) {
  // parts: [x, y, rx, ry] ovals or [x, y, w, h, 1] boxes
  [
    [8, 1],
    [7, 0],
    [6, -2],
  ].forEach(function (p) {
    parts.forEach(function (t) {
      if (t[4]) {
        var across = t[2] > t[3];
        if (across) box(t[0], t[1] - p[1], t[2], t[3] + p[1] * 2, p[0]);
        else box(t[0] - p[1], t[1], t[2] + p[1] * 2, t[3], p[0]);
      } else oval(t[0], t[1], t[2] + p[1], t[3] + p[1], p[0]);
    });
  });
  for (var i = 0; i < 60; i++) {
    var x = ((noise(i, 7) * 160) / 1000) | 0,
      y = ((noise(i, 11) * 112) / 1000) | 0;
    if (fb[y * W + x] === 6 && fb[y * W + x + 2] === 6) box(x, y, 2, 1, 7);
  }
}
function tree(x, y) {
  oval(x + 16, y + 31, 13, 4, shade);
  box(x + 12, y + 22, 8, 10, 0);
  box(x + 13, y + 22, 6, 9, 10);
  box(x + 13, y + 22, 2, 9, 9);
  oval(x + 16, y + 13, 15, 13, 0);
  oval(x + 16, y + 13, 14, 12, 5);
  oval(x + 15, y + 12, 13, 10, 4);
  oval(x + 14, y + 10, 10, 7, 3);
  oval(x + 12, y + 7, 6, 4, 2);
  oval(x + 10, y + 6, 2, 1, 1);
  [
    [7, 15],
    [14, 18],
    [22, 14],
    [18, 9],
    [25, 9],
    [11, 13],
  ].forEach(function (p) {
    dot(x + p[0], y + p[1], 5);
    dot(x + p[0] + 1, y + p[1] + 1, 5);
    dot(x + p[0] + 2, y + p[1], 5);
  });
}
function pine(x, y) {
  oval(x + 10, y + 33, 9, 3, shade);
  box(x + 8, y + 27, 5, 7, 0);
  box(x + 9, y + 27, 3, 6, 10);
  for (var t = 0; t < 3; t++)
    for (var i = 0; i < 12; i++) {
      var w = 2 + Math.round(i * (0.45 + t * 0.12)),
        yy = y + t * 8 + i;
      box(x + 10 - w - 1, yy, w * 2 + 3, 1, 0);
      box(x + 10 - w, yy, w * 2 + 1, 1, i > 8 ? 5 : 4);
      box(x + 10 - w + 1, yy, Math.max(1, w - 2), 1, i > 8 ? 4 : 3);
    }
}
function bush(x, y, berry) {
  oval(x + 8, y + 13, 8, 2, shade);
  oval(x + 8, y + 8, 8, 6, 0);
  oval(x + 8, y + 8, 7, 5, 4);
  oval(x + 7, y + 7, 5, 3, 3);
  oval(x + 6, y + 6, 2, 1, 2);
  if (berry)
    [
      [4, 9],
      [9, 6],
      [12, 10],
    ].forEach(function (p) {
      box(x + p[0], y + p[1], 2, 2, 20);
      dot(x + p[0], y + p[1], 29);
    });
}
function flowers(x, y, c) {
  [
    [0, 0],
    [7, 3],
    [3, 7],
  ].forEach(function (p) {
    var a = x + p[0],
      b = y + p[1];
    box(a, b + 1, 3, 1, c);
    box(a + 1, b, 1, 3, c);
    dot(a + 1, b + 1, 22);
  });
}
function rock(x, y) {
  oval(x + 7, y + 9, 8, 3, shade);
  oval(x + 7, y + 6, 7, 5, 0);
  oval(x + 7, y + 6, 6, 4, 17);
  oval(x + 6, y + 5, 4, 2, 16);
  box(x + 4, y + 3, 3, 1, 15);
}
function water(x, y, w, h) {
  box(x - 2, y - 2, w + 4, h + 4, 8);
  box(x - 1, y - 1, w + 2, h + 2, 0);
  box(x, y, w, h, 13);
  box(x, y, w, 3, 14);
  for (var j = y + 5; j < y + h - 1; j += 5)
    for (var i = x + 1; i < x + w - 5; i += 8) {
      var n = noise(i, j);
      if (n < 450) box(i + (n % 4) + beat * 2, j, 4, 1, 12);
      else if (n < 650) box(i + (n % 3), j + 1, 5, 1, 14);
    }
}
function fence(x, y, n) {
  for (var i = 0; i < n; i++) {
    box(x + i * 10, y + 3, 10, 2, 10);
    box(x + i * 10, y + 3, 10, 1, 9);
    box(x + i * 10 + 3, y, 4, 9, 0);
    box(x + i * 10 + 4, y + 1, 2, 7, 9);
  }
}
function sign(x, y) {
  box(x + 6, y + 9, 3, 7, 0);
  box(x + 7, y + 9, 1, 6, 10);
  box(x, y, 15, 10, 0);
  box(x + 1, y + 1, 13, 8, 9);
  box(x + 3, y + 3, 9, 1, 11);
  box(x + 3, y + 5, 7, 1, 11);
}
function house(x, y, light, dark) {
  var i;
  oval(x + 24, y + 43, 27, 4, shade);
  box(x + 3, y + 18, 42, 25, 0);
  box(x + 4, y + 18, 40, 24, 6);
  box(x + 4, y + 38, 40, 4, 16);
  box(x + 4, y + 38, 40, 1, 15);
  box(x + 4, y + 18, 40, 4, 7);
  box(x + 4, y + 18, 2, 24, 10);
  box(x + 42, y + 18, 2, 24, 10);
  box(x + 19, y + 24, 10, 18, 0);
  box(x + 20, y + 25, 8, 17, 10);
  box(x + 20, y + 25, 3, 17, 9);
  dot(x + 26, y + 34, 22);
  [8, 32].forEach(function (a) {
    box(x + a, y + 25, 9, 9, 0);
    box(x + a + 1, y + 26, 7, 7, 12);
    box(x + a + 4, y + 26, 1, 7, 10);
    box(x + a + 1, y + 29, 7, 1, 10);
  });
  for (i = 0; i < 20; i++) {
    var a = Math.max(0, 7 - Math.floor(i / 2));
    box(x + a - 1, y + i, 50 - a * 2, 1, 0);
    box(x + a, y + i, 48 - a * 2, 1, i === 0 || i === 19 ? 0 : i % 5 === 4 ? dark : light);
    if (i % 5 === 4) for (var k = a + (i % 2) * 3; k < 46 - a; k += 6) dot(x + k, y + i - 1, dark);
  }
  box(x + 34, y - 5, 8, 9, 0);
  box(x + 35, y - 4, 6, 7, 16);
  box(x + 35, y - 4, 2, 7, 15);
}
function well(x, y) {
  oval(x + 10, y + 18, 11, 4, shade);
  oval(x + 10, y + 13, 10, 6, 0);
  oval(x + 10, y + 13, 9, 5, 16);
  oval(x + 10, y + 11, 8, 3, 0);
  oval(x + 10, y + 12, 6, 2, 14);
  box(x + 1, y - 2, 2, 14, 10);
  box(x + 18, y - 2, 2, 14, 10);
  box(x - 2, y - 6, 25, 5, 0);
  box(x - 1, y - 5, 23, 3, 20);
  box(x - 1, y - 5, 23, 1, 29);
}
function greatLamp(x, y, lit) {
  // 32 wide, 60 tall
  if (lit) {
    oval(x + 16, y + 14, 30, 26, 22);
    oval(x + 16, y + 14, 23, 20, 6);
  }
  oval(x + 16, y + 58, 18, 5, shade);
  oval(x + 16, y + 54, 16, 6, 0);
  oval(x + 16, y + 53, 15, 5, 16);
  oval(x + 16, y + 51, 12, 4, 0);
  oval(x + 16, y + 50, 11, 3, 15);
  box(x + 12, y + 26, 9, 25, 0);
  box(x + 13, y + 26, 7, 24, 17);
  box(x + 13, y + 26, 2, 24, 16);
  box(x + 11, y + 36, 11, 3, 0);
  box(x + 12, y + 37, 9, 1, 22);
  box(x + 6, y + 24, 21, 4, 0);
  box(x + 7, y + 25, 19, 2, 23);
  box(x + 7, y + 6, 19, 19, 0);
  box(x + 8, y + 7, 17, 17, lit ? 22 : 18);
  if (lit) {
    oval(x + 16, y + 15, 6, 7, 19);
    oval(x + 16, y + 17, 3, 4, 23);
  } else {
    box(x + 10, y + 9, 2, 8, 17);
    dot(x + 12, y + 9, 17);
    box(x + 15, y + 18, 3, 6, 0);
  }
  box(x + 16, y + 7, 1, lit ? 2 : 17, 0);
  for (var i = 0; i < 6; i++) {
    box(x + 4 + i * 2, y + 5 - i, 25 - i * 4, 1, 0);
    box(x + 5 + i * 2, y + 5 - i, 23 - i * 4, 1, i % 2 ? 8 : 23);
  }
  box(x + 15, y - 3, 3, 3, 0);
  dot(x + 16, y - 2, 22);
}
function cliff(y, h) {
  // a rock wall across the top
  box(0, 0, W, y + h, 17);
  box(0, 0, W, 5, 16);
  for (var j = 4; j < y + h; j += 9)
    for (var i = (j % 2) * 7 - 6; i < W; i += 17) {
      var n = noise(i, j) % 5;
      box(i, j, 15 + n, 1, 18);
      box(i, j, 1, 8, 18);
      box(i + 2, j + 2, 6 + n, 1, 16);
    }
  box(0, y + h - 3, W, 2, 18);
  box(0, y + h - 1, W, 1, 0);
}
function arch(x, y, glow) {
  oval(x + 18, y + 18, 19, 19, 0);
  box(x - 1, y + 18, 39, 20, 0);
  oval(x + 18, y + 18, 17, 17, 18);
  box(x + 1, y + 18, 35, 20, 18);
  oval(x + 18, y + 20, 13, 14, 0);
  box(x + 5, y + 20, 27, 18, 0);
  if (glow) {
    oval(x + 18, y + 30, 8, 7, 30);
    oval(x + 18, y + 33, 3, 3, 14);
  }
}
function crystal(x, y, h, light, mid) {
  for (var i = 0; i < h; i++) {
    var w = i < 4 ? i + 1 : 4;
    box(x + 5 - w - 1, y + i, w * 2 + 2, 1, 0);
    box(x + 5 - w, y + i, w, 1, light);
    box(x + 5, y + i, w, 1, mid);
  }
  dot(x + 3, y + 5, 19);
  dot(x + 3, y + 6, 19);
  box(x, y + h, 10, 1, 0);
}
function toadstool(x, y, c) {
  box(x + 3, y + 5, 4, 5, 0);
  box(x + 4, y + 5, 2, 4, 6);
  oval(x + 5, y + 4, 5, 3, 0);
  oval(x + 5, y + 4, 4, 2, c);
  dot(x + 3, y + 3, 19);
  dot(x + 6, y + 4, 19);
}
function reeds(x, y) {
  for (var i = 0; i < 4; i++) {
    box(x + i * 3, y + (i % 2) * 3, 1, 13, 5);
    box(x + i * 3, y + (i % 2) * 3 - 1, 1, 4, 10);
  }
}
function ember(x, y, c) {
  oval(x + 4, y + 5, 5, 5, 0);
  oval(x + 4, y + 5, 4, 4, c);
  oval(x + 4, y + 6, 2, 2, 19);
  dot(x + 4, y - 1, c);
  dot(x + 3, y + 1, 19);
}
function symbolStone(x, y, what, on) {
  oval(x + 8, y + 16, 9, 3, shade);
  oval(x + 8, y + 8, 8, 9, 0);
  oval(x + 8, y + 8, 7, 8, on ? 14 : 17);
  oval(x + 7, y + 6, 5, 5, on ? 13 : 16);
  var c = on ? 19 : 18;
  if (what === 'moon') {
    oval(x + 8, y + 8, 4, 4, c);
    oval(x + 10, y + 7, 3, 3, on ? 13 : 16);
  }
  if (what === 'leaf') {
    oval(x + 8, y + 7, 2, 4, c);
    box(x + 8, y + 11, 1, 3, c);
  }
  if (what === 'sun') {
    oval(x + 8, y + 8, 2, 2, c);
    [
      [0, -4],
      [0, 4],
      [-4, 0],
      [4, 0],
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ].forEach(function (p) {
      dot(x + 8 + p[0], y + 8 + p[1], c);
    });
  }
}
function kite(x, y) {
  for (var i = 0; i < 11; i++) {
    var w = i < 5 ? i : 10 - i;
    box(x + 5 - w - 1, y + i, w * 2 + 3, 1, 0);
    box(x + 5 - w, y + i, w, 1, 20);
    box(x + 5, y + i, w + 1, 1, 22);
  }
  dot(x + 6, y + 12, 26);
  dot(x + 7, y + 13, 26);
  dot(x + 6, y + 14, 26);
}

// ---------------------------------------------------------------- the ten places

var SCENES = {
  hill: function () {
    meadow(2, 3, 1);
    trail([
      [0, 70, 160, 13, 1],
      [73, 70, 14, 42, 1],
      [73, 0, 14, 60, 1],
      [80, 72, 30, 13],
    ]);
    greatLamp(64, 6, S.flags.won);
    tree(2, 10);
    tree(28, -8);
    tree(124, 6);
    tree(100, -12);
    tree(8, 82);
    tree(126, 82);
    bush(44, 92);
    flowers(112, 96, 29);
    flowers(46, 46, 19);
    flowers(134, 50, 22);
    person(104, 56, 'down', OSK);
    beard(104, 56, 19);
    if (!S.flags.won) box(120, 58, 1, 14, 10);
  },
  village: function () {
    meadow(2, 3, 1);
    trail([
      [73, 0, 14, 70, 1],
      [80, 72, 160, 13, 1],
      [80, 76, 44, 15],
    ]);
    house(8, 10, 20, 21);
    house(100, 8, 26, 14);
    well(50, 84);
    fence(0, 98, 4);
    fence(110, 98, 5);
    sign(56, 46);
    flowers(8, 74, 29);
    flowers(142, 60, 22);
    bush(-4, 58);
    box(112, 66, 34, 10, 0);
    box(113, 67, 32, 8, 9);
    box(113, 67, 32, 2, 7);
    box(116, 62, 5, 5, 23);
    box(124, 63, 4, 4, 22);
    box(132, 61, 5, 6, 20);
    box(139, 63, 4, 4, 23);
    person(122, 50, 'down', TANSY);
    person(28, 66, 'right', PIP);
    if (S.flags.kiteGiven) kite(40, 56);
  },
  mill: function () {
    meadow(2, 3, 1);
    trail([[0, 70, 160, 13, 1]]);
    water(104, 0, 26, 112);
    box(98, 66, 38, 20, 0);
    box(99, 67, 36, 18, 9);
    for (var i = 0; i < 6; i++) box(99 + i * 6, 67, 1, 18, 11);
    box(98, 66, 38, 2, 10);
    box(98, 84, 38, 2, 10);
    house(48, 12, 23, 10);
    oval(102, 38, 14, 14, 0);
    oval(102, 38, 13, 13, 10);
    oval(102, 38, 10, 10, 13);
    box(101, 25, 3, 27, 9);
    box(89, 37, 27, 3, 9);
    oval(102, 38, 3, 3, 0);
    oval(102, 38, 2, 2, 22);
    tree(4, 18);
    if (!S.items.kite && !S.flags.kiteGiven) kite(18, 22);
    bush(140, 22, ripe('mill'));
    rock(142, 94);
    flowers(20, 94, 19);
    flowers(70, 96, 29);
    reeds(92, 94);
    reeds(132, 44);
    person(66, 52, 'down', BRAM);
    if (!S.beaten.thornling) stamp(THORN, 84, 46, { mirror: true, white: flash });
  },
  wood: function () {
    meadow(3, 4, 2);
    trail([
      [0, 70, 160, 13, 1],
      [90, 74, 24, 11],
    ]);
    [
      [-4, 6],
      [14, -10],
      [32, 8],
      [52, -8],
      [70, 10],
      [92, -10],
      [112, 8],
      [132, -6],
      [146, 14],
      [4, 30],
      [140, 34],
    ].forEach(function (p) {
      pine(p[0], p[1]);
    });
    [
      [0, 88],
      [24, 96],
      [118, 90],
      [142, 84],
      [66, 98],
    ].forEach(function (p) {
      pine(p[0], p[1]);
    });
    toadstool(52, 56, 20);
    toadstool(62, 60, 23);
    toadstool(100, 92, 27);
    bush(94, 46);
    if (S.foe === 'moth') stamp(MOTH, 46, 50, { mirror: true, white: flash });
  },
  heart: function () {
    meadow(3, 4, 2);
    oval(74, 68, 62, 36, 2);
    trail([[96, 70, 64, 13, 1]]);
    [
      [-6, -6],
      [12, -12],
      [34, -14],
      [118, -14],
      [140, -8],
      [-8, 26],
      [146, 24],
      [-8, 70],
      [10, 88],
      [136, 88],
      [112, 96],
    ].forEach(function (p) {
      pine(p[0], p[1]);
    });
    oval(70, 44, 33, 14, 3);
    oval(70, 34, 30, 17, 0);
    oval(70, 34, 29, 16, 11);
    box(41, 22, 59, 14, 10);
    oval(70, 22, 29, 10, 0);
    oval(70, 21, 28, 9, 7);
    oval(70, 21, 20, 6, 9);
    oval(70, 21, 18, 5, 7);
    oval(70, 21, 10, 3, 9);
    oval(70, 21, 8, 2, 7);
    for (var i = 0; i < 7; i++) box(44 + i * 8, 32, 1, 12 - Math.abs(3 - i), 11);
    toadstool(26, 58, 31);
    toadstool(18, 66, 31);
    toadstool(110, 48, 31);
    toadstool(44, 92, 27);
    flowers(94, 94, 19);
    stamp(BADGER, 58, 52, { mirror: true });
    if (!S.items.green) ember(94, 26, 1);
  },
  cavemouth: function () {
    meadow(2, 3, 1);
    cliff(0, 52);
    trail([
      [0, 72, 100, 13, 1],
      [73, 46, 16, 32, 1],
      [82, 74, 26, 12],
    ]);
    arch(63, 12, S.items.oil);
    rock(38, 50);
    rock(110, 48);
    rock(124, 54);
    bush(140, 62, ripe('cavemouth'));
    tree(118, 74);
    tree(-6, 82);
    flowers(60, 98, 22);
    sign(100, 60);
    crystal(20, 34, 14, 12, 13);
    crystal(128, 30, 16, 12, 13);
  },
  crystal: function () {
    var i, x, y;
    shade = 18;
    fb.fill(30);
    for (i = 0; i < 90; i++) {
      x = ((noise(i, 3) * 160) / 1000) | 0;
      y = 40 + (((noise(i, 5) * 72) / 1000) | 0);
      box(x, y, 3, 1, i % 3 ? 18 : 17);
    }
    box(0, 0, W, 40, 18);
    for (i = 0; i < 22; i++) {
      x = i * 8 - 4;
      y = 26 + (noise(i, 9) % 12);
      oval(x, y, 9, 12, 0);
      oval(x, y - 1, 8, 11, i % 2 ? 17 : 18);
      box(x - 3, y - 8, 3, 1, 16);
    }
    box(0, 0, W, 22, 18);
    for (i = 0; i < 16; i++) {
      x = i * 10 + (noise(i, 2) % 6);
      y = 10 + (noise(i, 4) % 14);
      for (var k = 0; k < y; k++) {
        var w = Math.max(0, Math.round((y - k) / 6));
        box(x - w, k, w * 2 + 1, 1, 0);
      }
    }
    [
      [8, 40, 20],
      [18, 50, 12],
      [140, 38, 22],
      [130, 50, 12],
      [150, 56, 14],
      [-2, 86, 16],
      [148, 90, 16],
    ].forEach(function (c, n) {
      crystal(c[0], c[1], c[2], n % 2 ? 27 : 12, n % 2 ? 28 : 14);
    });
    ['moon', 'leaf', 'sun'].forEach(function (s, n) {
      symbolStone(38 + n * 34, 44, s, S.flags.stones || S.order.indexOf(s) >= 0);
    });
    if (S.flags.stones && !S.items.blue) ember(76, 72, 13);
    if (S.foe === 'flitter') stamp(FLITTER, 96, 68, { mirror: true, white: flash });
  },
  marsh: function () {
    meadow(4, 5, 3);
    water(34, 14, 92, 30);
    water(20, 88, 120, 30);
    water(96, 40, 20, 52);
    oval(126, 66, 22, 18, 5);
    oval(126, 65, 21, 17, 4);
    trail([[0, 68, 94, 11, 1]]);
    if (S.flags.plank) {
      box(90, 68, 32, 12, 0);
      box(91, 69, 30, 10, 9);
      box(91, 73, 30, 1, 10);
      box(91, 77, 30, 1, 10);
    }
    [
      [4, 12],
      [26, 36],
      [128, 24],
      [146, 46],
      [148, 12],
      [10, 92],
      [142, 92],
    ].forEach(function (p) {
      reeds(p[0], p[1]);
    });
    toadstool(60, 52, 27);
    toadstool(16, 48, 31);
    [
      [50, 26],
      [84, 32],
      [108, 22],
      [46, 98],
      [104, 100],
    ].forEach(function (p) {
      oval(p[0], p[1], 6, 2, 0);
      oval(p[0], p[1], 5, 1, 2);
      dot(p[0] + 2, p[1] - 1, 29);
    });
    rock(0, 50);
    if (!S.beaten.toad) stamp(TOAD, 116, 50, { mirror: true, white: flash });
    else if (!S.items.gold) ember(124, 58, 22);
  },
  gate: function () {
    meadow(2, 3, 1);
    trail([
      [73, 60, 14, 52, 1],
      [80, 72, 34, 12],
    ]);
    box(34, 0, 92, 62, 0);
    box(35, 0, 90, 61, 16);
    for (var j = 0; j < 61; j += 8) {
      box(35, j, 90, 1, 17);
      for (var i = ((j / 8) % 2) * 7; i < 90; i += 15) box(35 + i, j, 1, 8, 17);
    }
    box(35, 0, 5, 61, 15);
    box(118, 0, 7, 61, 17);
    box(30, 56, 100, 6, 0);
    box(31, 57, 98, 4, 15);
    var open = S.flags.gate;
    oval(80, 34, 18, 18, 0);
    box(62, 34, 37, 28, 0);
    oval(80, 34, 16, 16, open ? 18 : 10);
    box(64, 34, 33, 27, open ? 18 : 10);
    if (open) {
      oval(80, 40, 10, 12, 0);
      box(70, 40, 21, 21, 0);
      for (i = 0; i < 4; i++) box(68 + i, 57 - i * 4, 25 - i * 2, 2, 17);
    } else {
      box(80, 18, 1, 43, 0);
      for (i = 0; i < 4; i++) box(68 + i * 7, 26, 1, 35, 11);
      box(76, 42, 2, 4, 22);
      box(83, 42, 2, 4, 22);
    }
    [
      ['green', 1],
      ['blue', 13],
      ['gold', 22],
    ].forEach(function (g, n) {
      oval(62 + n * 18, 8, 6, 6, 0);
      oval(62 + n * 18, 8, 4, 4, open ? g[1] : 18);
      if (open) dot(61 + n * 18, 7, 19);
    });
    tree(-2, 14);
    tree(130, 18);
    bush(12, 76);
    bush(134, 78, ripe('gate'));
    flowers(24, 96, 29);
    flowers(122, 100, 19);
    rock(44, 66);
    rock(104, 66);
  },
  top: function () {
    var i,
      lit = S.flags.won;
    shade = 17;
    fb.fill(lit ? 13 : 28);
    box(0, 0, W, 14, lit ? 14 : 18);
    for (i = 0; i < 40; i++) dot((noise(i, 21) * 160) / 1000, (noise(i, 22) * 50) / 1000, lit ? 12 : i % 3 ? 27 : 19);
    if (lit) {
      oval(24, 24, 18, 5, 19);
      oval(134, 18, 20, 5, 19);
    } else {
      oval(22, 18, 9, 9, 6);
      oval(26, 16, 8, 8, 18);
    }
    oval(80, 82, 86, 40, 0);
    oval(80, 80, 84, 38, 17);
    oval(80, 78, 82, 36, 16);
    oval(80, 78, 60, 26, 17);
    oval(80, 78, 58, 24, 15);
    oval(80, 78, 26, 11, 16);
    for (i = 0; i < 12; i++) {
      var a = (i * Math.PI) / 6;
      for (var r = 60; r < 80; r++) dot(80 + Math.cos(a) * r, 78 + Math.sin(a) * r * 0.44, 17);
    }
    for (i = 0; i < 7; i++) {
      box(2 + i * 24, 98 + Math.abs(3 - i) * -2, 14, 14, 0);
      box(3 + i * 24, 99 + Math.abs(3 - i) * -2, 12, 14, 16);
      box(3 + i * 24, 99 + Math.abs(3 - i) * -2, 12, 2, 15);
    }
    if (S.foe === 'snuffer') snuffer(94, 24, { white: flash });
    else {
      if (lit) {
        oval(80, 46, 22, 20, 22);
        oval(80, 46, 15, 14, 19);
      }
      box(70, 58, 21, 8, 0);
      box(71, 59, 19, 6, 23);
      box(71, 59, 19, 1, 22);
      if (lit) {
        oval(80, 50, 7, 11, 23);
        oval(80, 52, 4, 7, 22);
        oval(80, 55, 2, 3, 19);
      }
    }
  },
};
var flash = false,
  hurt = false,
  beat = 0; // a monster or Wren was just hit; the water's slow tick
var STAND = {
  hill: [70, 66],
  village: [76, 62],
  mill: [40, 66],
  wood: [84, 64],
  heart: [94, 62],
  cavemouth: [70, 62],
  crystal: [58, 78],
  marsh: [66, 60],
  gate: [72, 70],
  top: [40, 66],
};
var FIGHT = { mill: [66, 66], wood: [74, 58], crystal: [72, 68], marsh: [96, 60], top: [66, 66] };

// ---------------------------------------------------------------- hearts, names and signs drawn over the picture

var HEART = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
function hearts() {
  for (var i = 0; i < S.max; i++) stamp(HEART, 4 + i * 8, 4, i < S.hp ? null : { swap: { r: 'Z', w: 'Z' } });
  if (S.foe) {
    var f = FOES[S.foe],
      n = f.hp * 4;
    box(155 - n, 4, n + 2, 6, 0);
    box(156 - n, 5, n, 4, 18);
    box(156 - n, 5, S.foeHp * 4, 4, 23);
    box(156 - n, 5, S.foeHp * 4, 1, 22);
  }
}
var FONT = {
  E: ['####', '#...', '###.', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'],
  B: ['###.', '#..#', '###.', '#..#', '#..#', '###.'],
  R: ['###.', '#..#', '#..#', '###.', '#.#.', '#..#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '##.##', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '###'],
  C: ['.###', '#...', '#...', '#...', '#...', '.###'],
  K: ['#..#', '#.#.', '##..', '#.#.', '#..#', '#..#'],
};
function title(y) {
  var word = 'EMBERWICK',
    pass,
    x,
    i,
    j,
    k,
    g;
  box(18, y - 6, 124, 30, 0);
  box(19, y - 5, 122, 28, 23);
  box(20, y - 4, 120, 26, 18);
  for (pass = 0; pass < 2; pass++)
    for (i = 0, x = 26; i < word.length; i++) {
      g = FONT[word[i]];
      for (j = 0; j < 6; j++)
        for (k = 0; k < g[j].length; k++)
          if (g[j][k] === '#') {
            if (!pass) box(x + k * 2 - 1, y + j * 3 - 1, 4, 6, 0);
            else {
              box(x + k * 2, y + j * 3, 2, 3, j < 3 ? 22 : 23);
            }
          }
      x += g[0].length * 2 + 3;
    }
}

// ---------------------------------------------------------------- the story so far

var S;
function newGame() {
  return {
    at: 'hill',
    from: null,
    look: 'down',
    hp: 4,
    max: 4,
    coins: 3,
    items: {},
    flags: {},
    beaten: {},
    food: { cake: 0, berry: 1 },
    picked: {},
    order: [],
    foe: null,
    foeHp: 0,
    move: 0,
    open: false,
    glow: 0,
    riddle: 0,
    asked: false,
    turns: 0,
    falls: 0,
    title: true,
    text: [],
  };
}
S = newGame();
var random = Math.random;
function say() {
  for (var i = 0; i < arguments.length; i++) if (arguments[i]) S.text.push(arguments[i]);
}
function ripe(place) {
  return S.picked[place] === undefined || S.turns - S.picked[place] > 15;
}
function plural(n, one, many) {
  return n + ' ' + (n === 1 ? one : many);
}
function embers() {
  return (S.items.green ? 1 : 0) + (S.items.blue ? 1 : 0) + (S.items.gold ? 1 : 0);
}
function heal(n) {
  S.hp = Math.min(S.max, S.hp + n);
}

// ---------------------------------------------------------------- fights
// The monster always shows what it is about to do. quick: 1 heart. heavy: 2 hearts, but blocking it leaves the monster open.
// rest: nothing. ward: striking it hurts you.

var FOES = {
  moth: {
    name: 'Dusk moth',
    hp: 3,
    coins: 3,
    moves: ['quick', 'rest', 'heavy'],
    quick: 'The moth hovers, ready to dart.',
    heavy: 'The moth rears up and folds its wings back for a great gust.',
    rest: 'The moth settles on a toadstool to rest.',
    end: 'The moth sheds a puff of silver dust and flutters off between the pines.',
  },
  thornling: {
    name: 'Thornling',
    hp: 5,
    coins: 2,
    moves: ['quick', 'ward', 'heavy', 'rest'],
    quick: 'The thornling snaps its teeth.',
    heavy: 'The thornling crouches low, about to pounce.',
    rest: 'The thornling is tangled in its own vines.',
    ward: 'The thornling curls into a ball of spikes. Hitting that would hurt.',
    end: 'The thornling unravels into a heap of ordinary brambles. The great wheel groans, shudders and turns!',
  },
  flitter: {
    name: 'Flitter',
    hp: 4,
    coins: 3,
    moves: ['quick', 'quick', 'rest', 'heavy'],
    quick: 'The flitter zigzags towards you.',
    heavy: 'The flitter climbs to the roof, about to dive.',
    rest: 'The flitter hangs upside down, catching its breath.',
    end: 'The flitter squeaks, bows (you are almost sure it bows) and vanishes into a crack.',
  },
  toad: {
    name: 'King Glob',
    hp: 7,
    coins: 5,
    moves: ['heavy', 'quick', 'rest', 'quick', 'ward'],
    quick: 'King Glob rolls up his tongue like a whip.',
    heavy: 'King Glob swells up, ready for a royal belly flop.',
    rest: 'King Glob stops to straighten his crown.',
    ward: 'King Glob puffs up, slick and bouncy. A blow would bounce right back.',
    end: '"Enough! Enough!" croaks King Glob. "A king knows when to nap." He plops into the water and leaves something glowing behind.',
  },
  snuffer: {
    name: 'The Snuffer',
    hp: 12,
    coins: 0,
    moves: ['quick', 'heavy', 'rest', 'quick', 'ward', 'heavy'],
    quick: 'The Snuffer sweeps its long sleeve.',
    heavy: 'The Snuffer lifts its brass bell high, to bring it down over you.',
    rest: 'The Snuffer flickers. It is gathering the dark around itself.',
    ward: 'The Snuffer wraps itself in cold shadow. Your pole would freeze to it.',
    end: null,
  },
};
var HURTS = { quick: 1, heavy: 2, rest: 0, ward: 0 };
function intent() {
  return FOES[S.foe].moves[S.move % FOES[S.foe].moves.length];
}
function warning() {
  return S.open ? FOES[S.foe].name + ' is reeling. Strike now!' : FOES[S.foe][intent()];
}
function meet(name) {
  S.foe = name;
  S.foeHp = FOES[name].hp;
  S.move = Math.floor(random() * FOES[name].moves.length);
  S.open = false;
  S.glow = 0;
}
var seen = []; // what the picture should act out after this turn: 'hit' and 'hurt'

function fight(line) {
  var f = FOES[S.foe],
    open = S.open,
    move = open ? 'rest' : intent(),
    dodge = false,
    harm = 0,
    power,
    skip = false;
  if (/^strike/.test(line)) {
    if (move === 'ward') {
      harm = 1;
      say('Your pole hits the guard and the blow comes straight back at you.');
      skip = true;
    } else {
      power = 1 + (S.items.hook ? 1 : 0) + (move === 'rest' ? 1 : 0);
      S.foeHp = Math.max(0, S.foeHp - power);
      seen.push('hit');
      say(move === 'rest' ? 'It is wide open! You land a mighty blow.' : 'You swing the lamp pole and hit.');
    }
  } else if (/^guard/.test(line)) {
    dodge = true;
    if (move === 'heavy') {
      S.open = true;
      say('You brace the pole. The attack slams into it and bounces off. ' + f.name + ' is thrown off balance!');
    } else if (move === 'quick') say('You turn the attack aside.');
    else {
      say(
        move === 'ward' ? 'You wait. The guard drops, and now it is open.' : 'You brace yourself, but nothing comes.'
      );
      if (move === 'ward') S.open = true;
    }
  } else if (/^shine/.test(line)) {
    if (!S.items.oil) return say('Your lantern is empty. Tansy sells oil in the village.');
    if (S.glow > 0) return say('The lantern needs a moment to brighten again.');
    if (S.foe === 'moth') {
      say(
        'You lift the lantern. The moth stares, enchanted, and circles the light three times. Then it drifts away, perfectly happy.'
      );
      return beat_('moth', true);
    }
    dodge = true;
    S.open = true;
    S.glow = 3;
    say('Light bursts from your lantern! ' + f.name + ' reels back, dazzled and open.');
  } else if (/^eat/.test(line)) {
    if (!eat(line)) return;
  } else if (/^run|^go/.test(line)) {
    var back = S.foe === 'thornling' || S.foe === 'toad' ? null : S.from || 'hill';
    S.foe = null;
    say('You back away, quickly but with dignity.');
    if (back) arrive(back, null);
    return;
  } else if (/^look/.test(line)) return say(warning());
  else return say('Not in the middle of a fight! Strike, guard, ' + (S.items.oil ? 'shine, ' : '') + 'eat or run.');

  if (S.foeHp <= 0) return beat_(S.foe, false);
  if (open && !/^shine/.test(line)) S.open = false;
  if (!skip && !dodge) {
    harm = HURTS[move];
    if (harm) say(move === 'heavy' ? 'The attack lands hard.' : 'It catches you.');
  }
  if (harm) {
    S.hp -= harm;
    seen.push('hurt');
    say('You lose ' + plural(harm, 'heart', 'hearts') + '.');
  }
  if (S.hp <= 0) return fall();
  if (S.glow > 0) S.glow--;
  if (!open) S.move++;
  say(warning());
}
function beat_(name, gently) {
  var f = FOES[name];
  S.foe = null;
  S.beaten[name] = 1;
  S.coins += f.coins;
  S.open = false;
  if (!gently) say(f.end);
  if (f.coins) say('You find ' + plural(f.coins, 'coin', 'coins') + '.');
  if (name === 'snuffer') {
    S.flags.won = 1;
    S.hp = S.max;
    say(
      'The brass bell cracks from rim to crown. Out pours every flame it ever swallowed: candles, hearths, birthday cakes, and last of all the great golden fire of Emberwick.',
      'Under the empty cloak sits a small, blinking shadow. "I was only cold," it says. You hold out your lantern, and it warms its hands.',
      'Go down to Lamp Hill. Everyone is waiting.'
    );
  }
}
function fall() {
  S.foe = null;
  S.falls++;
  S.hp = S.max;
  S.at = 'hill';
  S.from = null;
  S.look = 'down';
  seen = [];
  say(
    'Everything goes dark...',
    'You wake on Lamp Hill under Osk\'s cloak. "Carried you back myself," he says. "Watch what they do before you swing. When they wind up, guard. When they rest, strike."'
  );
}
function eat(line) {
  var what = /berr/.test(line)
    ? 'berry'
    : /cake/.test(line)
      ? 'cake'
      : S.food.cake && (S.max - S.hp > 1 || !S.food.berry)
        ? 'cake'
        : 'berry';
  if (!S.food[what]) {
    say(what === 'cake' ? 'You have no honey cake.' : 'You have no berries.');
    return false;
  }
  if (S.hp >= S.max) {
    say('You are not hungry. Your hearts are full.');
    return false;
  }
  S.food[what]--;
  heal(what === 'cake' ? 3 : 1);
  say(
    what === 'cake'
      ? 'Sticky, golden and gone in two bites. You feel much better.'
      : 'Sharp and sweet. That helps a little.'
  );
  return true;
}

// ---------------------------------------------------------------- places, and what you can do there

var PLACES = {
  hill: {
    name: 'Lamp Hill',
    exits: { north: 'gate', south: 'village', east: 'cavemouth', west: 'wood' },
    text: function () {
      return S.flags.won
        ? 'The Great Lamp blazes. Light runs down the paths and into every window in the valley.'
        : 'The Great Lamp of Emberwick stands cold and dark. Old Osk, the lamplighter, leans on his pole beside it.';
    },
  },
  village: {
    name: 'Emberwick Village',
    exits: { north: 'hill', east: 'mill' },
    text: function () {
      return (
        'Two crooked houses, one old well. Tansy keeps her stall by the blue house. ' +
        (S.flags.kiteGiven
          ? 'Pip runs in circles under a bright kite.'
          : 'A small boy, Pip, scuffs his shoes and sighs.')
      );
    },
  },
  mill: {
    name: 'The Watermill',
    exits: { west: 'village', east: 'marsh' },
    text: function () {
      return (
        (S.beaten.thornling
          ? 'The great wheel turns, and Bram the miller hums along with it.'
          : 'The mill wheel is stuck fast. Something spiky is wedged beneath it, growling. Bram the miller wrings his hands.') +
        (S.items.kite || S.flags.kiteGiven ? '' : ' A kite is caught in the big tree.')
      );
    },
  },
  marsh: {
    name: 'Glimmer Marsh',
    exits: { west: 'mill' },
    text: function () {
      return S.beaten.toad
        ? 'The marsh is quiet. Lilies turn slowly on the water.' +
            (S.items.gold ? '' : ' On the island, something golden glows.')
        : S.flags.plank
          ? 'Your plank bridges the gap. On the island King Glob, a toad the size of a cart, looks you over.'
          : 'The path stops at the water. On an island beyond sits an enormous toad in a very small crown. The gap is too wide to jump.';
    },
  },
  wood: {
    name: 'Whisper Wood',
    exits: { east: 'hill', west: 'heart' },
    text: function () {
      return S.beaten.moth
        ? 'Tall pines lean together and whisper. The path runs on, west into the deep wood.'
        : 'Tall pines lean together. A huge violet moth drops out of the shadows and bars the path!';
    },
  },
  heart: {
    name: 'The Heartwood',
    exits: { east: 'wood' },
    text: function () {
      return (
        'A stump as wide as a house fills the clearing. Grandmother Sett, the oldest badger in the valley, sits before it' +
        (S.items.green ? ' and nods to you.' : '. Beside the stump floats a green ember.')
      );
    },
  },
  cavemouth: {
    name: 'Hollow Hill',
    exits: { west: 'hill', north: 'crystal' },
    text: function () {
      return S.items.oil
        ? 'Your lantern throws a warm glow into the cave mouth. A weathered sign stands beside the path.'
        : 'A cave opens in the cliff, black as a boot. A weathered sign stands beside the path.';
    },
  },
  crystal: {
    name: 'The Crystal Hollow',
    exits: { south: 'cavemouth' },
    text: function () {
      return (
        (S.beaten.flitter ? '' : 'Leathery wings! A flitter swoops at your light. ') +
        (S.flags.stones
          ? 'The three carved stones shine blue.' + (S.items.blue ? '' : ' A blue ember floats between them.')
          : 'Crystals wink in the lantern light. Three round stones stand in a row, carved with a moon, a leaf and a sun.')
      );
    },
  },
  gate: {
    name: 'The Old Tower',
    exits: { south: 'hill', north: 'top' },
    text: function () {
      return S.flags.gate
        ? 'The tower door stands open. A stair winds up into the dark.'
        : 'A tower older than the valley. Above its heavy door are three empty hollows, each the size of an ember. You carry ' +
            (embers() ? embers() : 'none') +
            ' of the three.';
    },
  },
  top: {
    name: 'The Tower Top',
    exits: { south: 'gate' },
    text: function () {
      return S.flags.won
        ? 'Morning. The whole valley lies below you, bright as a painted plate.'
        : 'Wind and stars. A tall figure turns, a brass bell where its head should be. "No more light," whispers the Snuffer. "No more."';
    },
  },
};
var RIDDLES = [
  {
    ask: 'I walk behind you all day long, yet when night falls I am gone. What am I?',
    re: /shadow|shade/,
    picks: ['shadow', 'wind', 'dog'],
  },
  {
    ask: 'I have a bed but never sleep, and a mouth but never eat. What am I?',
    re: /river|stream|brook/,
    picks: ['bear', 'river', 'cave'],
  },
  {
    ask: 'The more you take away from me, the bigger I become. What am I?',
    re: /hole|pit/,
    picks: ['bread', 'fire', 'hole'],
  },
];
function riddle() {
  S.asked = true;
  return '"' + RIDDLES[S.riddle].ask + '"';
}
function buy(what, price, get) {
  if (S.coins < price)
    return say(
      '"That is ' +
        plural(price, 'coin', 'coins') +
        ', dear, and you have ' +
        S.coins +
        '. Bram pays for help at the mill."'
    );
  S.coins -= price;
  get();
}
function pick(place) {
  return {
    label: 'Pick berries',
    cmd: 'pick berries',
    re: /^take.*(berr|bush)/,
    when: function () {
      return ripe(place);
    },
    no: 'You have picked this bush clean. Give it a little time.',
    run: function () {
      S.picked[place] = S.turns;
      S.food.berry += 2;
      say('You pick two handfuls of red berries. Each one is worth a heart.');
    },
  };
}
function press(s) {
  return {
    label: 'Press the ' + s + ' stone',
    cmd: 'press ' + s,
    re: new RegExp('^(use|take) .*' + s),
    when: function () {
      return !S.flags.stones && S.order.indexOf(s) < 0;
    },
    no: 'It is already glowing.',
    run: function () {
      S.order.push(s);
      say('The ' + s + ' lights up with a low, sweet note.');
      if (S.order.length < 3) return;
      if (S.order.join() === 'sun,moon,leaf') {
        S.flags.stones = 1;
        say('All three notes ring together. A blue ember rises out of the floor!');
      } else say('The notes clash, and all three stones go dark. There must be a right order.');
      S.order = [];
    },
  };
}

// Each thing you can do: its button, what typing does it, and when it is possible.
var DEEDS = {
  hill: [
    {
      label: 'Talk to Osk',
      cmd: 'talk to osk',
      re: /^talk/,
      run: function () {
        if (S.flags.won)
          return say(
            '"I lit that lamp for sixty years," says Osk, and he puts his own brass matchbox in your hand. "It is your lamp now, lamplighter."',
            'THE END. You saved Emberwick in ' +
              S.turns +
              ' turns' +
              (S.falls ? ' and got up again ' + plural(S.falls, 'time', 'times') : ' without falling once') +
              '. Thank you for playing!'
          );
        if (!S.flags.met) {
          S.flags.met = 1;
          return say(
            '"Wren! Thank the stars. The Snuffer came in the night and swallowed the Great Flame, bell and all. It is up in the old tower, north of here."',
            '"The tower door opens only to three embers. One lies deep in the wood, one under Hollow Hill and one in the marsh past the mill. You have my old pole. Go and be brave."'
          );
        }
        say(hint());
      },
    },
  ],
  village: [
    {
      label: 'Talk to Tansy',
      cmd: 'talk to tansy',
      re: /^talk.*(tansy|stall|shop|woman)|^talk$/,
      run: function () {
        say(
          '"Lamp oil, honey cakes and one good brass hook," says Tansy. "The oil keeps the dark off. The hook makes that pole of yours bite."'
        );
      },
    },
    {
      label: 'Talk to Pip',
      cmd: 'talk to pip',
      re: /^talk.*(pip|boy|kid|child)/,
      when: function () {
        return !S.items.kite;
      },
      run: function () {
        say(
          S.flags.kiteGiven
            ? '"Look how high it goes!" shouts Pip.'
            : S.items.kite
              ? '"Is that... is that my KITE?"'
              : '"My kite blew away to the mill," says Pip. "It was the best kite in the world."'
        );
      },
    },
    {
      label: 'Give Pip the kite',
      cmd: 'give kite to pip',
      re: /^(give|use).*kite/,
      when: function () {
        return S.items.kite;
      },
      no: 'You do not have a kite to give.',
      run: function () {
        delete S.items.kite;
        S.flags.kiteGiven = 1;
        S.max++;
        S.hp = S.max;
        say('Pip hugs you, then ties his lucky ribbon round your wrist. You feel braver. You gain a heart!');
      },
    },
    {
      label: 'Buy lamp oil (5)',
      cmd: 'buy oil',
      re: /^buy.*(oil|lamp|lantern)/,
      when: function () {
        return !S.items.oil;
      },
      no: 'Your lantern is already full.',
      run: function () {
        buy('oil', 5, function () {
          S.items.oil = 1;
          say(
            'Tansy fills your lantern and it blooms into gold. Now you can walk in dark places, and shine it in a fight.'
          );
        });
      },
    },
    {
      label: 'Buy a honey cake (2)',
      cmd: 'buy cake',
      re: /^buy.*(cake|honey|food)/,
      when: function () {
        return true;
      },
      run: function () {
        buy('cake', 2, function () {
          S.food.cake++;
          say('Still warm. A honey cake gives back three hearts.');
        });
      },
    },
    {
      label: 'Buy the brass hook (8)',
      cmd: 'buy hook',
      re: /^buy.*(hook|brass)/,
      when: function () {
        return !S.items.hook;
      },
      no: 'You already have the hook.',
      run: function () {
        buy('hook', 8, function () {
          S.items.hook = 1;
          say('You screw the hook onto your pole. Every blow now hits harder.');
        });
      },
    },
    {
      label: 'Wish at the well (1)',
      cmd: 'wish at well',
      re: /^wish|^(use|give|look).*well|^give.*coin/,
      when: function () {
        return !S.flags.wish;
      },
      no: 'The well has already granted your wish. Best not be greedy.',
      run: function () {
        if (S.coins < 1) return say('You need a coin to make a wish.');
        S.coins--;
        S.flags.wish = 1;
        S.max++;
        S.hp = S.max;
        say(
          'Plink. You wish for courage. Far below, something laughs kindly, and your chest feels warm. You gain a heart!'
        );
      },
    },
  ],
  mill: [
    {
      label: 'Talk to Bram',
      cmd: 'talk to bram',
      re: /^talk/,
      run: function () {
        if (!S.beaten.thornling)
          return say(
            '"A thornling, right under my wheel!" says Bram. "No wheel, no flour. No flour, no cakes. Chase it off and I will see you right."'
          );
        if (!S.items.plank && !S.flags.plank) {
          S.items.plank = 1;
          S.coins += 5;
          return say(
            '"You did it!" Bram shakes your hand until your teeth rattle. He gives you 5 coins and a good long plank. "For the marsh. The path is broken, and there is a toad with airs."'
          );
        }
        say('"Always a sack to grind, if you need a coin," says Bram.');
      },
    },
    {
      label: 'Fight the thornling',
      cmd: 'fight thornling',
      re: /^strike/,
      when: function () {
        return !S.beaten.thornling;
      },
      no: 'There is nothing here to fight.',
      run: function () {
        meet('thornling');
        say('You poke the bramble under the wheel. It opens two yellow eyes.', FOES.thornling[intent()]);
      },
    },
    {
      label: 'Get the kite',
      cmd: 'take kite',
      re: /^take.*kite/,
      when: function () {
        return !S.items.kite && !S.flags.kiteGiven;
      },
      no: 'The kite is no longer in the tree.',
      run: function () {
        S.items.kite = 1;
        say(
          'You hook the string with your pole and tug. The kite floats down into your arms. A name is painted on it: PIP.'
        );
      },
    },
    {
      label: 'Work for Bram',
      cmd: 'work',
      re: /^work/,
      when: function () {
        return S.beaten.thornling && (S.items.plank || S.flags.plank);
      },
      no: 'There is no work here until the wheel turns and Bram has thanked you.',
      run: function () {
        S.coins += 2;
        say('You grind a sack of flour and turn completely white. Bram pays you 2 coins.');
      },
    },
    pick('mill'),
  ],
  marsh: [
    {
      label: 'Lay the plank',
      cmd: 'use plank',
      re: /^(use|give).*(plank|bridge|board)/,
      when: function () {
        return S.items.plank;
      },
      no: 'You have no plank. Perhaps the miller could spare one.',
      run: function () {
        delete S.items.plank;
        S.flags.plank = 1;
        say(
          'The plank drops across the gap with a splash. It even holds.',
          'King Glob opens one eye. "A visitor," he rumbles. "Did you bring anything sweet?"'
        );
      },
    },
    {
      label: 'Talk to King Glob',
      cmd: 'talk to king glob',
      re: /^talk/,
      when: function () {
        return S.flags.plank && !S.beaten.toad;
      },
      no: 'Nobody is near enough to talk to.',
      run: function () {
        say(
          '"The golden ember is mine. It keeps my belly warm," says King Glob. "I might trade it for a cake. A honey one. Or you might try to take it. Ha!"'
        );
      },
    },
    {
      label: 'Give him a honey cake',
      cmd: 'give cake',
      re: /^give.*(cake|honey)/,
      when: function () {
        return S.flags.plank && !S.beaten.toad && S.food.cake > 0;
      },
      no: 'You need a honey cake, and somebody to give it to.',
      run: function () {
        S.food.cake--;
        S.beaten.toad = 1;
        S.flags.kind = 1;
        say(
          'The cake vanishes in one gulp. King Glob closes his eyes. "Oh," he says softly. "Oh, that is good." He slides into the water, smiling, and leaves the ember to you.'
        );
      },
    },
    {
      label: 'Fight King Glob',
      cmd: 'fight king glob',
      re: /^strike/,
      when: function () {
        return S.flags.plank && !S.beaten.toad;
      },
      no: 'There is nobody within reach to fight.',
      run: function () {
        meet('toad');
        say('"Rude!" booms King Glob.', FOES.toad[intent()]);
      },
    },
    {
      label: 'Take the golden ember',
      cmd: 'take ember',
      re: /^take.*(ember|gold|light)/,
      when: function () {
        return S.beaten.toad && !S.items.gold;
      },
      no: 'You cannot take that.',
      run: function () {
        S.items.gold = 1;
        say('The golden ember settles into your lantern case, warm as toast.', count());
      },
    },
  ],
  wood: [],
  heart: [
    {
      label: 'Talk to Grandmother Sett',
      cmd: 'talk to grandmother sett',
      re: /^talk/,
      when: function () {
        return !S.asked || S.items.green;
      },
      run: function () {
        if (S.items.green)
          return say(
            '"Shadows are only cold, little lamp," says Grandmother Sett. "Remember that at the top of the tower."'
          );
        say('"The ember goes to one who thinks before they swing," says the badger. "Answer me this."', riddle());
      },
    },
    {
      label: 'Take the green ember',
      cmd: 'take ember',
      re: /^take.*(ember|green|light)/,
      when: function () {
        return false;
      },
      run: function () {},
      no: 'A large paw comes down, gently, in front of you. "Talk first," says Grandmother Sett. "Take after."',
    },
  ],
  cavemouth: [
    {
      label: 'Read the sign',
      cmd: 'read sign',
      re: /^look.*(sign|poem|words)/,
      run: function () {
        say(
          'Moss covers most of it. You scrape it clean and read:',
          '"The sun goes down. The moon climbs high. The leaf falls last from autumn\'s sky."'
        );
      },
    },
    pick('cavemouth'),
  ],
  crystal: [
    press('moon'),
    press('leaf'),
    press('sun'),
    {
      label: 'Take the blue ember',
      cmd: 'take ember',
      re: /^take.*(ember|blue|light)/,
      when: function () {
        return S.flags.stones && !S.items.blue;
      },
      no: 'There is no ember to take here.',
      run: function () {
        S.items.blue = 1;
        say('The blue ember hums as you catch it, like a bee in a jar.', count());
      },
    },
  ],
  gate: [
    {
      label: 'Place the three embers',
      cmd: 'use embers',
      re: /^(use|give).*(ember|hollow|door)|^open|^use$/,
      when: function () {
        return !S.flags.gate && embers() === 3;
      },
      no: 'The door needs all three embers: green, blue and golden.',
      run: function () {
        S.flags.gate = 1;
        S.hp = S.max;
        say(
          'One by one the embers leap into the hollows. Green, blue, gold. The door swings open without a sound, and their warmth fills all your hearts.'
        );
      },
    },
    pick('gate'),
  ],
  top: [],
};
function count() {
  var n = embers();
  return n === 3
    ? 'That is all three embers! The old tower is north of Lamp Hill.'
    : 'You have ' + n + ' of the 3 embers.';
}

// Things you can look at, besides the place itself.
var SIGHTS = [
  ['hill', /lamp|light/, 'Glass panes, a brass roof, and a wick as thick as your arm.'],
  ['hill', /osk|man/, 'White beard, purple coat, soot on his nose. He taught you everything.'],
  ['village', /well/, 'Deep and dark, with coins glinting at the bottom. People make wishes here.'],
  ['village', /tansy/, 'Red hair, floury hands. She sees everything.'],
  ['village', /pip|boy/, 'He is six, and he will tell you so.'],
  ['village', /sign/, 'EMBERWICK. North, the lamp. East, the mill.'],
  ['mill', /tree|kite/, 'The tallest tree by the river. Its branches collect lost things.'],
  ['mill', /wheel|thorn/, 'The wheel is taller than two of you.'],
  ['marsh', /toad|king|glob/, 'He is very round and very proud. There are crumbs on his chin.'],
  ['marsh', /water|lil/, 'Deep, green and full of eyes.'],
  ['heart', /stump|tree/, 'You start to count the rings and give up at four hundred.'],
  ['heart', /badger|sett|grand/, 'She wears a shawl of living moss.'],
  ['heart', /ember/, 'It bobs in the air like a firefly the size of an apple.'],
  ['wood', /tree|pine/, 'They are whispering about you. Nicely, you think.'],
  ['cavemouth', /cave/, 'Cold air breathes out of it. You would need a light.'],
  ['crystal', /stone|moon|leaf|sun/, 'Each stone gives a little when you lean on it. The order must matter.'],
  ['crystal', /crystal/, 'Your face looks back a hundred times.'],
  ['gate', /door|hollow|tower/, 'Three round hollows wait above the door: green, blue and gold.'],
  ['top', /lamp|valley|view/, 'You can see your own bedroom window from here.'],
];
var NAMES = {
  hill: /hill|lamp/,
  village: /village|town|emberwick/,
  mill: /mill/,
  marsh: /marsh|swamp/,
  wood: /^(?!.*heart).*(wood|forest)/,
  heart: /heart|clearing/,
  cavemouth: /hollow hill|cave|outside/,
  crystal: /crystal|cave|inside|\bin\b/,
  gate: /tower|gate|door/,
  top: /top|up|stair|tower/,
};

function hint() {
  if (S.foe) return 'Watch what it is about to do. Guard when it winds up, strike when it rests.';
  if (S.flags.won) return 'Osk is waiting on Lamp Hill.';
  if (S.flags.gate)
    return 'The Snuffer waits at the top of the tower. Bring honey cakes, and shine your lantern when it lifts the bell.';
  if (embers() === 3) return 'Take the three embers to the old tower, north of Lamp Hill.';
  if (!S.beaten.thornling) return 'Bram the miller needs help. Go south to the village, then east.';
  if (!S.items.plank && !S.flags.plank) return 'Talk to Bram at the mill. He owes you a thank you.';
  if (!S.items.oil) return 'Buy lamp oil from Tansy in the village. If you are short of coins, work for Bram.';
  if (!S.items.gold)
    return S.flags.plank
      ? 'King Glob in the marsh has the golden ember. He has a sweet tooth.'
      : 'Take the plank to the marsh, east of the mill.';
  if (!S.items.green) return 'Go west through Whisper Wood and talk to Grandmother Sett.';
  return S.flags.stones
    ? 'The blue ember is waiting in the Crystal Hollow.'
    : 'The stones in the Crystal Hollow, east then north of Lamp Hill, want an order. Read the sign outside.';
}
function map() {
  function cell(p) {
    return (
      (S.at === p ? '*' : ' ') +
      {
        hill: 'Lamp Hill',
        village: 'Village',
        mill: 'Mill',
        marsh: 'Marsh',
        wood: 'Wood',
        heart: 'Heart',
        cavemouth: 'Hollow',
        crystal: 'Crystal',
        gate: 'Tower',
        top: 'Top',
      }[p]
    );
  }
  return [
    '           ' + cell('top'),
    '             |',
    '           ' + cell('gate') + '     ' + cell('crystal'),
    '             |           |',
    cell('heart') + '-' + cell('wood') + '-' + cell('hill') + '-' + cell('cavemouth'),
    '             |',
    '         ' + cell('village') + '-' + cell('mill') + '-' + cell('marsh'),
  ].join('\n');
}
function bag() {
  var b = [
    'the lamp pole' + (S.items.hook ? ' with its brass hook' : ''),
    S.items.oil ? 'a bright lantern' : 'an empty lantern',
  ];
  if (S.food.berry) b.push(plural(S.food.berry, 'berry', 'berries'));
  if (S.food.cake) b.push(plural(S.food.cake, 'honey cake', 'honey cakes'));
  if (S.items.kite) b.push('a red and yellow kite');
  if (S.items.plank) b.push('a long plank');
  if (S.flags.kiteGiven) b.push('a lucky ribbon');
  if (!S.flags.gate)
    ['green', 'blue', 'gold'].forEach(function (e) {
      if (S.items[e]) b.push('the ' + e + ' ember');
    });
  return (
    'You carry ' +
    b.slice(0, -1).join(', ') +
    ' and ' +
    b[b.length - 1] +
    '. You have ' +
    plural(S.coins, 'coin', 'coins') +
    '.'
  );
}

// ---------------------------------------------------------------- understanding what you type

var VERBS = {
  go: 'go walk head travel move climb enter return',
  look: 'look l examine x inspect read search see study',
  talk: 'talk speak chat greet hello hi ask',
  take: 'take get grab pick collect catch fetch',
  give: 'give offer hand feed trade throw toss drop',
  use: 'use place lay put press push touch insert light',
  buy: 'buy purchase order',
  strike: 'strike hit attack fight kill swing poke bash whack',
  guard: 'guard block defend shield parry brace dodge',
  shine: 'shine dazzle flash lantern',
  eat: 'eat nibble munch bite',
  run: 'run flee escape retreat leave',
  wish: 'wish',
  work: 'work grind help_bram',
  answer: 'answer say reply',
  bag: 'bag inventory i items inv',
  map: 'map m',
  hint: 'hint clue stuck',
  help: 'help ? commands',
  open: 'open unlock',
  restart: 'restart',
};
var CANON = Object.create(null);
Object.keys(VERBS).forEach(function (v) {
  VERBS[v].split(' ').forEach(function (w) {
    CANON[w] = v;
  });
});
var WAYS = {
  n: 'north',
  s: 'south',
  e: 'east',
  w: 'west',
  north: 'north',
  south: 'south',
  east: 'east',
  west: 'west',
  up: 'north',
  down: 'south',
};

function plain(raw) {
  var w = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9? ]+/g, ' ')
    .split(/\s+/)
    .filter(function (x) {
      return x && !/^(the|a|an|to|at|with|my|please|some|him|her|it|on|of|and|then|i'?ll)$/.test(x);
    });
  if (w[0] === 'pick' && w[1] === 'up') w.splice(1, 1);
  if (w[0] === 'shine' || (w[0] === 'use' && /^(lantern|lamp|light)$/.test(w[1] || ''))) return 'shine';
  if (w[0] === 'light' && /^(lantern|lamp)$/.test(w[1] || '')) return 'shine';
  if (WAYS.hasOwnProperty(w[0]) && w.length === 1) return 'go ' + WAYS[w[0]];
  if (CANON[w[0]]) w[0] = CANON[w[0]];
  if (w[0] === 'go' && WAYS.hasOwnProperty(w[1])) w = ['go', WAYS[w[1]]];
  return w.join(' ');
}

function arrive(place, way) {
  S.from = S.at;
  S.at = place;
  S.order = [];
  S.asked = false;
  S.look = { north: 'up', south: 'down', east: 'right', west: 'left' }[way] || 'down';
  say(PLACES[place].text());
  var foe = { wood: 'moth', crystal: 'flitter', top: 'snuffer' }[place];
  if (foe && !S.beaten[foe] && !(foe === 'snuffer' && S.flags.won)) {
    meet(foe);
    say(FOES[foe][intent()]);
  }
}
function go(line) {
  var exits = PLACES[S.at].exits,
    way = line.slice(3),
    k;
  if (!exits.hasOwnProperty(way))
    for (k in exits)
      if (NAMES[exits[k]].test(way)) {
        way = k;
        break;
      }
  if (!way) return say('Go where? ' + ways());
  if (!exits.hasOwnProperty(way))
    return say(
      CANON[way] === undefined && /^(north|south|east|west)$/.test(way)
        ? 'You cannot go ' + way + ' from here. ' + ways()
        : 'You do not know the way to that from here. ' + ways()
    );
  if (S.at === 'cavemouth' && way === 'north' && !S.items.oil)
    return say(
      'You take three steps into the dark, hear something breathe, and take four steps back. You need lamp oil.'
    );
  if (S.at === 'gate' && way === 'north' && !S.flags.gate)
    return say('The door will not move. The three hollows above it are empty.');
  arrive(exits[way], way);
}
function ways() {
  var e = PLACES[S.at].exits;
  return Object.keys(e)
    .map(function (k) {
      return k[0].toUpperCase() + k.slice(1) + ': ' + PLACES[e[k]].name + '.';
    })
    .join(' ');
}

function choices() {
  // the buttons: { label, cmd }
  var out = [];
  if (S.title)
    return [{ label: S.turns ? 'Continue' : 'Begin', cmd: 'begin' }].concat(
      S.turns ? [{ label: 'Start again', cmd: 'restart' }] : []
    );
  if (S.sure)
    return [
      { label: 'Yes, start again', cmd: 'yes' },
      { label: 'No, keep playing', cmd: 'no' },
    ];
  if (S.foe) {
    out = [
      { label: 'Strike', cmd: 'strike' },
      { label: 'Guard', cmd: 'guard' },
    ];
    if (S.items.oil && !S.glow) out.push({ label: 'Shine the lantern', cmd: 'shine' });
    if (S.hp < S.max && S.food.berry) out.push({ label: 'Eat a berry (' + S.food.berry + ')', cmd: 'eat berry' });
    if (S.hp < S.max && S.food.cake) out.push({ label: 'Eat a honey cake (' + S.food.cake + ')', cmd: 'eat cake' });
    out.push({ label: 'Run away', cmd: 'run' });
    return out;
  }
  if (S.at === 'heart' && S.asked && !S.items.green)
    RIDDLES[S.riddle].picks.forEach(function (p) {
      out.push({ label: 'Answer: ' + p, cmd: 'answer ' + p });
    });
  DEEDS[S.at].forEach(function (d) {
    if (!d.when || d.when()) out.push({ label: d.label, cmd: d.cmd });
  });
  if (S.hp < S.max && (S.food.berry || S.food.cake)) out.push({ label: 'Eat something', cmd: 'eat' });
  return out;
}
function exits() {
  return S.title || S.sure || S.foe
    ? []
    : Object.keys(PLACES[S.at].exits).map(function (k) {
        return { label: k[0].toUpperCase() + k.slice(1), cmd: 'go ' + k };
      });
}

function act(raw) {
  var line = plain(raw),
    list = choices().concat(exits()),
    n,
    i,
    d,
    verb;
  seen = [];
  S.text = [];
  if (/^\d+$/.test(line)) {
    n = +line;
    if (n < 1 || n > list.length) return say('Choose a number from 1 to ' + list.length + '.');
    line = plain(list[n - 1].cmd);
  }
  if (S.sure) {
    delete S.sure;
    if (/^(yes|y)\b/.test(line)) {
      S = newGame();
      S.title = false;
      say(intro(), PLACES.hill.text());
      return;
    }
    return say('Good. On we go.', PLACES[S.at].text());
  }
  if (line === 'restart') {
    if (S.turns < 1) line = 'begin';
    else {
      S.title = false;
      S.sure = true;
      return say('Start again from the beginning? Your adventure so far will be lost.');
    }
  }
  if (S.title && /^(continue|start|play|begin|yes|ok)/.test(line)) line = 'begin';
  if (S.title) {
    S.title = false;
    if (!S.turns) say(intro());
    say(PLACES[S.at].text(), S.foe ? FOES[S.foe][intent()] : '');
    if (!S.turns || line === 'begin' || line === '') return;
    S.text = [];
  }
  if (!line) return say('Type what you want to do, or choose below.');
  verb = line.split(' ')[0];
  if (verb === 'help')
    return say(
      'Type what you want to do: go north, talk to Osk, take kite, give cake to toad, buy oil, look at well. Or type the number of a choice.',
      'Also: map, bag, hint, eat, restart. In a fight: strike, guard, shine, eat, run.',
      'With the picture selected, the arrow keys walk and Return lets you type.'
    );
  if (verb === 'hint') return say(hint());
  if (verb === 'bag') return say(bag());
  if (verb === 'map') {
    S.map = true;
    return say('You are at the star.');
  }
  S.turns++;
  if (S.foe) return fight(line);
  if (S.at === 'heart' && S.asked && !S.items.green && !/^(go|run|look|eat|talk|take)\b/.test(line)) {
    if (RIDDLES[S.riddle].re.test(line)) {
      S.items.green = 1;
      S.asked = false;
      return say(
        'Grandmother Sett smiles with every one of her teeth. "Just so." The green ember drifts over and settles in your hands. It smells of rain.',
        count()
      );
    }
    S.riddle = (S.riddle + 1) % RIDDLES.length;
    return say('"No," says the badger kindly. "Try another."', riddle());
  }
  if (verb === 'eat') return void eat(line);
  for (i = 0; i < DEEDS[S.at].length; i++) {
    d = DEEDS[S.at][i];
    if (d.re.test(line)) {
      if (d.when && !d.when() && d.no) return say(d.no);
      return d.run();
    }
  }
  if (verb === 'go' || verb === 'run') return go(line.replace(/^run ?/, 'go '));
  if (verb === 'look') {
    for (i = 0; i < SIGHTS.length; i++) if (SIGHTS[i][0] === S.at && SIGHTS[i][1].test(line)) return say(SIGHTS[i][2]);
    return say(
      line === 'look' || /around|here/.test(line) ? PLACES[S.at].text() : 'You see nothing special about that.',
      line === 'look' ? ways() : ''
    );
  }
  if (verb === 'shine')
    return say(
      S.items.oil ? 'Your lantern shines, warm and steady.' : 'Your lantern is empty. Tansy sells oil in the village.'
    );
  for (i in PLACES[S.at].exits) if (NAMES[PLACES[S.at].exits[i]].test(line) && !CANON[verb]) return go('go ' + i);
  S.turns--;
  if (!CANON[verb]) verb = '';
  say(
    {
      talk: 'There is nobody like that to talk to here.',
      take: 'You cannot take that.',
      give: 'Nobody here wants that.',
      use: 'That does nothing here.',
      buy: 'Nobody sells that here.',
      strike: 'There is nothing here to fight.',
      guard: 'Nothing is attacking you.',
      wish: 'This is no place for wishes.',
      work: 'There is no work here.',
      open: 'That does not open.',
      answer: 'Nobody asked you anything.',
    }[verb] ||
      'You are not sure how to do that. Try: ' +
        choices()
          .concat(exits())
          .slice(0, 3)
          .map(function (c) {
            return c.cmd;
          })
          .join(', ') +
        '. Type help for more.'
  );
}
function intro() {
  return "You are Wren, the lamplighter's apprentice. Last night, for the first time in three hundred years, the Great Lamp went out.";
}

// ---------------------------------------------------------------- putting a frame together

function hero() {
  var at = S.foe && FIGHT[S.at] ? FIGHT[S.at] : STAND[S.at];
  wren(at[0], at[1], S.foe ? (S.at === 'wood' ? 'left' : 'right') : S.look, false);
}
function draw() {
  SCENES[S.at]();
  hero();
  if (S.title) title(8);
  else hearts();
}

// ==== n4m

// ---------------------------------------------------------------- pixels to colours on characters
//
// n4m draws decorations in the order they were first made, later ones on top. So the commonest colour goes underneath everything,
// and each colour may run on beneath the ones above it. That needs far fewer pieces than drawing every pixel exactly once.

//
// n4m colours only what can be seen, and redraws it after every change. So below the picture hangs a dark curtain: the view goes
// down to it, a new scene is drawn out of sight in a moment, and the view comes back up.

var ROWS = H / 2,
  CURTAIN = 130;
var PAGE = (function () {
  var r = [],
    i;
  for (i = 0; i < ROWS; i++) r.push(new Array(W + 1).join('▅'));
  for (i = 0; i < CURTAIN; i++) r.push(new Array(W + 1).join(' '));
  return r.join('\n');
})();
var GAME_FILE = '~/Library/Application Support/Notepad4Mac/Plugins/dev.notepad4mac.emberwick/Emberwick.ember';
var layers = { t: [], b: [] },
  shown = {},
  base = -1; // layers: colours in the order n4m has them

function strips(half, order) {
  var rank = [],
    by = {},
    c,
    i,
    x,
    y,
    p,
    r;
  for (i = 0; i < order.length; i++) rank[order[i]] = i;
  order.forEach(function (k) {
    by[k] = [];
  });
  for (y = 0; y < ROWS; y++) {
    p = (y * 2 + (half === 'b' ? 1 : 0)) * W;
    r = y * (W + 1);
    var open = {},
      live = []; // colour -> [start, last seen]
    for (x = 0; x < W; x++) {
      c = fb[p + x];
      var k = c === base ? -1 : rank[c];
      for (i = live.length - 1; i >= 0; i--)
        if (rank[live[i]] > k) {
          by[live[i]].push([r + open[live[i]][0], r + open[live[i]][1] + 1]);
          delete open[live[i]];
          live.splice(i, 1);
        }
      if (k < 0) continue;
      if (open[c]) open[c][1] = x;
      else {
        open[c] = [x, x];
        live.push(c);
      }
    }
    for (i = 0; i < live.length; i++) by[live[i]].push([r + open[live[i]][0], r + open[live[i]][1] + 1]);
  }
  return by;
}
function tally(half) {
  var n = [],
    y,
    x;
  for (x = 0; x < 32; x++) n.push(0);
  for (y = half === 'b' ? 1 : 0; y < H; y += 2) for (x = 0; x < W; x++) n[fb[y * W + x]]++;
  return n;
}

function ink(half, c) {
  return half === 't' ? { background: PALETTE[c] } : { foreground: PALETTE[c] };
}

var jobs = []; // small pieces of work, so typing never waits; a job may ask for a pause in milliseconds
var DIRECT = 6; // up to this many changes are made in plain sight
function prepare(fresh) {
  var sends = [],
    gone = [];
  if (fresh) {
    var all = tally('t'),
      low = tally('b');
    all = all.map(function (n, i) {
      return n + low[i];
    });
    ['t', 'b'].forEach(function (half) {
      layers[half].forEach(function (c) {
        gone.push(half + c);
      });
    });
    base = all.indexOf(Math.max.apply(null, all));
    layers = { t: [], b: [] };
    shown = {};
  }
  ['t', 'b'].forEach(function (half) {
    var n = tally(half),
      order = layers[half].filter(function (c) {
        return n[c];
      }),
      kept = order.length,
      more = [];
    layers[half].forEach(function (c) {
      if (!n[c]) {
        delete shown[half + c];
        gone.push(half + c);
      }
    }); // an emptied colour would come back on top
    n.forEach(function (v, c) {
      if (v && c !== base && order.indexOf(c) < 0) more.push(c);
    });
    order = layers[half] = order.concat(
      more.sort(function (a, b) {
        return n[b] - n[a];
      })
    );
    var by = strips(half, order);
    order.forEach(function (c, i) {
      var key = JSON.stringify(by[c]),
        was = shown[half + c] || '';
      if (was === key) return;
      sends.push({ half: half, c: c, r: by[c], order: i < kept ? was.length - key.length : 1e6 + i });
      shown[half + c] = key; // growing colours first, then new ones in their order
    });
  });
  sends.sort(function (a, b) {
    return a.order - b.order;
  });
  var hide = fresh || gone.length + sends.length > DIRECT;
  if (hide)
    jobs.push(function () {
      n4m.editor.goToLine(ROWS + CURTAIN);
    });
  gone.forEach(function (id) {
    jobs.push(function () {
      n4m.editor.decorate(id, [], {});
    });
  });
  if (fresh) {
    var c0 = base;
    jobs.push(function () {
      n4m.editor.decorate('base', [], {});
      n4m.editor.decorate('base', rows(), { foreground: PALETTE[c0], background: PALETTE[c0] });
    });
  }
  sends.forEach(function (s) {
    jobs.push(function () {
      n4m.editor.decorate(s.half + s.c, s.r, ink(s.half, s.c));
    });
  });
  if (hide)
    jobs.push(function () {
      n4m.editor.goToLine(1);
    });
}
function rows() {
  var r = [];
  for (var y = 0; y < ROWS; y++) r.push([y * (W + 1), y * (W + 1) + W]);
  return r;
}
function spark(who) {
  // whoever was hit turns white for a moment
  draw();
  var calm = fb.slice(),
    t = [],
    b = [],
    y,
    x,
    from,
    list;
  if (who === 'hit') flash = true;
  else hurt = true;
  draw();
  flash = hurt = false;
  for (y = 0; y < H; y++)
    for (x = 0, from = -1, list = y & 1 ? b : t; x <= W; x++) {
      if (x < W && fb[y * W + x] !== calm[y * W + x]) {
        if (from < 0) from = x;
      } else if (from >= 0) {
        list.push([(y >> 1) * (W + 1) + from, (y >> 1) * (W + 1) + x]);
        from = -1;
      }
    }
  jobs.push(function () {
    n4m.editor.decorate('sparkT', t, ink('t', 19));
    n4m.editor.decorate('sparkB', b, ink('b', 19));
    return 110;
  });
  jobs.push(function () {
    n4m.editor.decorate('sparkT', [], {});
    n4m.editor.decorate('sparkB', [], {});
    return 40;
  });
}

// ---------------------------------------------------------------- after each turn

var frames = [],
  running = false,
  working = false,
  idle = 0,
  place = null;
function work() {
  if (!running) {
    working = false;
    return;
  }
  var began = Date.now(),
    f,
    wait = 0;
  while (jobs.length && !wait && Date.now() - began < 60) wait = jobs.shift()() || 0;
  if (!jobs.length && !wait) {
    f = frames.shift();
    if (!f) {
      working = false;
      return;
    }
    if (f === 'hit' || f === 'hurt') spark(f);
    else {
      draw();
      prepare(f === 'scene');
    }
  }
  setTimeout(work, wait || 1);
}
function show(list) {
  frames = list;
  if (!working) {
    working = true;
    work();
  }
}
function animate() {
  var now = S.at + (S.title ? '!' : ''),
    fresh = place !== now,
    list = [];
  place = now;
  idle = 0;
  if (!fresh && S.foe && n4m.settings.get('animation') !== false)
    list = seen.filter(function (s) {
      return s === 'hit' || s === 'hurt';
    });
  if (fresh && jobs.length) jobs = []; // never mind the rest of the last place
  show(list.concat(fresh ? 'scene' : 'same'));
}
function tick() {
  // the water glitters, until nobody has done anything for a while
  if (!running) return;
  if (!inFront()) return stop();
  idle++;
  if (
    n4m.settings.get('animation') !== false &&
    idle < 90 &&
    !working &&
    !S.title &&
    (S.at === 'mill' || S.at === 'marsh')
  ) {
    beat = 1 - beat;
    show(['same']);
  }
  setTimeout(tick, 1000);
}

// ---------------------------------------------------------------- the panel you play in

var panel = null,
  typed = '';
function view(input) {
  var kids = [{ type: 'text', style: 'title', text: S.title ? 'Emberwick' : PLACES[S.at].name }],
    rows = [],
    i,
    list = choices(),
    out = exits();
  if (!S.title) {
    var h = '';
    for (i = 0; i < S.max; i++) h += i < S.hp ? '♥' : '♡';
    kids.push({
      type: 'text',
      style: 'dim',
      text: h + '   ' + plural(S.coins, 'coin', 'coins') + '   ' + embersLine(),
    });
  }
  kids.push({ type: 'separator' });
  var words = S.text.map(function (t) {
    return { type: 'text', style: 'body', text: t };
  });
  if (S.map) words.push({ type: 'text', style: 'mono', text: map() });
  if (S.foe && !S.title)
    words.push({ type: 'text', style: 'bold', text: FOES[S.foe].name + ': ' + S.foeHp + ' of ' + FOES[S.foe].hp });
  kids.push({ type: 'scroll', child: { type: 'stack', axis: 'vertical', spacing: 8, children: words } });
  list.forEach(function (c, n) {
    kids.push({ type: 'button', id: 'do:' + c.cmd, title: n + 1 + '.  ' + c.label });
  });
  if (out.length)
    kids.push({
      type: 'stack',
      axis: 'horizontal',
      spacing: 4,
      children: out.map(function (c) {
        return { type: 'button', id: 'do:' + c.cmd, title: c.label };
      }),
    });
  kids.push({
    type: 'input',
    id: 'say',
    placeholder: S.title ? 'Click here, then type or press Return' : 'What do you do?',
    text: input || '',
  });
  return { type: 'stack', axis: 'vertical', spacing: 5, children: kids };
}
function embersLine() {
  return S.flags.gate ? 'The tower is open' : plural(embers(), 'ember', 'embers') + ' of 3';
}
function refresh(input) {
  if (panel) {
    // sending what was typed, and then nothing, empties the box; the gap lets n4m put the cursor back in it first
    panel.update(view(input));
    if (input)
      setTimeout(function () {
        if (panel) panel.update(view(''));
      }, 80);
    return;
  }
  panel = n4m.ui.panel({
    id: 'story',
    region: 'right',
    title: 'Emberwick',
    view: view(''),
    onClick: function (id) {
      if (String(id).indexOf('do:') === 0) turn(id.slice(3));
    },
    onChange: function (id, v) {
      typed = v;
    },
    onSubmit: function (id, v) {
      turn(v || (S.title ? 'begin' : ''), v);
    },
  });
}
function turn(line, input) {
  if (!running) return;
  S.map = false;
  act(line);
  save();
  refresh(input || typed);
  typed = '';
  animate();
}
function save() {
  var keep = S.text;
  n4m.storage.set('game', S);
  S.text = keep;
}
function load() {
  var old = n4m.storage.get('game');
  if (!old || !PLACES[old.at] || !old.items || !old.flags) return newGame();
  var fresh = newGame();
  Object.keys(old).forEach(function (k) {
    fresh[k] = old[k];
  });
  fresh.title = true;
  fresh.text = [];
  delete fresh.sure;
  delete fresh.map;
  delete fresh.way;
  return fresh;
}

// ---------------------------------------------------------------- starting and stopping

function isPage(d) {
  return !!d && !d.large && (d.language === 'ember' || (!d.path && (d.text === '' || d.text === PAGE)));
}
function inFront() {
  return isPage(n4m.documents.current());
}
function size() {
  return { small: 6.6446, medium: 8.3057, large: 9.9668 }[n4m.settings.get('size')] || 8.3057;
} // Menlo at these sizes is exactly 4, 5 or 6 points wide
function blank() {
  if (n4m.editor.getText() !== PAGE) n4m.editor.replace(0, n4m.editor.getText().length, PAGE);
  n4m.editor.clearDecorations();
  layers = { t: [], b: [] };
  shown = {};
  base = -1;
  jobs = [];
  n4m.editor.decorate('curtain', [[ROWS * (W + 1), PAGE.length]], { background: PALETTE[0] });
}
function start() {
  if (running) return;
  if (!inFront()) return n4m.ui.toast('Open Emberwick.ember, or an empty page, to play.');
  running = true;
  place = null;
  S = load();
  S.text = [
    S.turns ? 'Welcome back, Wren. ' + hint() : 'The Great Lamp has gone out, and you are the only apprentice it has.',
    'Type what you want to do, or choose. Make the window wide enough to see the whole picture.',
  ];
  n4m.editor.setFont('Menlo', size());
  blank();
  refresh();
  animate();
  setTimeout(tick, 1000);
}
function stop() {
  running = false;
  working = false;
  frames = [];
  jobs = [];
  n4m.editor.clearDecorations();
  n4m.editor.setFont('Menlo', 13);
  if (panel) {
    panel.dispose();
    panel = null;
  }
}
function openGame() {
  if (running) return;
  if (!inFront()) n4m.documents.open(GAME_FILE);
  setTimeout(start, 400);
}

n4m.commands.register('emberwick.play', openGame);
n4m.commands.register('emberwick.restart', function () {
  if (running) turn('restart');
  else openGame();
});
['north', 'south', 'east', 'west'].forEach(function (w) {
  n4m.commands.register('emberwick.' + w, function () {
    if (running) turn(S.title ? 'begin' : 'go ' + w);
  });
});
n4m.commands.register('emberwick.type', function () {
  if (!running) return openGame();
  n4m.ui.prompt('What do you do?', 'go north, talk to Osk, hint...').then(function (v) {
    if (v) turn(v);
  });
});
n4m.settings.on('change', function (e) {
  if (running && e.key === 'size') n4m.editor.setFont('Menlo', size());
});
n4m.documents.on('change', function () {
  // the page is the picture: put it back if somebody types on it
  if (!running || !inFrontPath() || n4m.editor.getText() === PAGE) return;
  blank();
  place = null;
  n4m.ui.toast('Type in the box beside the picture.');
  animate();
});
function inFrontPath() {
  var d = n4m.documents.current();
  return !!d && (d.language === 'ember' || !d.path);
}
n4m.documents.on('activate', function (d) {
  if (d && d.language === 'ember') start();
  else if (running && !inFront()) stop();
});
if ((n4m.documents.current() || {}).language === 'ember') start();
