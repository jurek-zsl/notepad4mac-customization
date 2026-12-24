// Code City: your project as a pixel town at night.
//
// Every folder is a district and every file is a building. Bigger files are taller. Lights are on in the files that changed lately.
// Click a building to see what it is, and click it again to open the file. It only reads, and only in the folder you choose.

// ---------------------------------------------------------------- the picture: 200 by 140 pixels, one colour number each

var W = 200,
  H = 140;
var fb = new Uint8Array(W * H),
  who = new Int16Array(W * H); // the colour, and whose pixel it is: a building, or -2 - n for the ground of district n

var PALETTE = [
  '#10101f',
  '#171a34',
  '#20264a',
  '#2d3763',
  '#262a3d',
  '#30354b',
  '#3d435c',
  '#f4f1e4', // 0 ink, 1-3 sky, 4 street, 5-6 ground, 7 white
  '#24446e',
  '#33639c',
  '#5b97d6',
  '#6e3a2a',
  '#a4583a',
  '#e08a58',
  '#1f5a50',
  '#2f8472', // 8-10 blue, 11-13 brick, 14-16 teal
  '#5cc4a6',
  '#4f3170',
  '#7549a0',
  '#ab7ed2',
  '#6a2f52',
  '#a04877',
  '#dd7ea9',
  '#6b5a26', // 17-19 violet, 20-22 pink, 23-25 gold
  '#9c8538',
  '#d8bf62',
  '#3f4457',
  '#5b6279',
  '#8d95ad',
  '#ffd96b',
  '#ff5a5a',
  '#2f6b45', // 26-28 grey, 29 lamplight, 30 red, 31 green
];
// Which colours a kind of file gets: left wall, right wall, roof.
var KINDS = [
  { name: 'Web code', tag: 'web', c: [8, 9, 10], ext: 'js jsx ts tsx mjs cjs vue svelte coffee' },
  {
    name: 'App code',
    tag: 'app code',
    c: [11, 12, 13],
    ext: 'swift m mm h c cc cpp hpp rs go java kt kts cs rb php py lua luau dart scala zig nim r pl ex exs hs clj gd',
  },
  {
    name: 'Settings and data',
    tag: 'data',
    c: [14, 15, 16],
    ext: 'json yaml yml toml xml plist csv tsv sql ini cfg conf env lock gradle properties pbxproj xcconfig entitlements graphql proto',
  },
  {
    name: 'Scripts',
    tag: 'scripts',
    c: [17, 18, 19],
    ext: 'sh bash zsh fish command ps1 bat makefile dockerfile rakefile gemfile cmake mk',
  },
  {
    name: 'Looks',
    tag: 'looks',
    c: [20, 21, 22],
    ext: 'html htm css scss sass less styl svg xib storyboard hbs ejs pug',
  },
  {
    name: 'Writing',
    tag: 'writing',
    c: [23, 24, 25],
    ext: 'md mdx markdown txt rst rtf tex adoc org log license readme',
  },
  { name: 'Everything else', tag: 'other', c: [26, 27, 28], ext: '' },
];
var KIND_OF = Object.create(null);
KINDS.forEach(function (k, i) {
  k.ext.split(' ').forEach(function (e) {
    if (e) KIND_OF[e] = i;
  });
});
function kind(name) {
  var low = name.toLowerCase(),
    dot = low.lastIndexOf('.'),
    e = dot >= 0 ? low.slice(dot + 1) : low;
  return KIND_OF[e] === undefined ? 6 : KIND_OF[e];
}

function dot(x, y, c, id) {
  x |= 0;
  y |= 0;
  if (x >= 0 && y >= 0 && x < W && y < H) {
    fb[y * W + x] = c;
    if (id !== undefined) who[y * W + x] = id;
  }
}
function bar(x, y, w, h, c, id) {
  for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) dot(x + i, y + j, c, id);
}
function noise(x, y) {
  var n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 1000;
}
function hash(s) {
  var n = 7;
  for (var i = 0; i < s.length; i++) n = (Math.imul(n, 31) + s.charCodeAt(i)) | 0;
  return n >>> 0;
}

var GLYPHS = { a: '757', b: '', ' ': '' };
GLYPHS = (function () {
  // 3 by 5 letters, five rows of three bits
  var s =
      'a25755 b65656 c34443 d65556 e74647 f74644 g34553 h55755 i72227 j11152 k55655 l44447 m57755 n65555 o25552 p65644 q25563 r65655 s34216 t72222 u55557 v55552 w55775 x55255 y55222 z71247 ' +
      '075557 126227 261247 361216 455711 574616 634757 771222 875757 975716 .00002 -00700 _00007 +02720 /11244 (24442 )42224 @25747 !22202 &25256',
    out = {};
  s.split(' ').forEach(function (g) {
    out[g[0]] = g.slice(1).split('').map(Number);
  });
  return out;
})();
function write(text, x, y, c) {
  text
    .toLowerCase()
    .split('')
    .forEach(function (ch) {
      var g = GLYPHS[ch];
      if (g)
        g.forEach(function (row, j) {
          for (var i = 0; i < 3; i++) if (row & (4 >> i)) dot(x + i, y + j, c);
        });
      x += 4;
    });
}

// ---------------------------------------------------------------- town planning

// Puts districts on a square of ground, each as a block of lots with a street around it. Returns null if they do not fit.
function plan(districts, cap, size) {
  var used = new Uint8Array((size + 1) * (size + 1)),
    out = [],
    i,
    k,
    w,
    h,
    spot;
  function fits(x, y, w, h) {
    for (var b = y - 1; b <= y + h; b++)
      for (var a = x - 1; a <= x + w; a++) if (used[b * (size + 1) + a]) return false;
    return true;
  }
  function find(w, h) {
    for (var sum = 2; sum <= size * 2; sum++)
      for (var y = 1; y < sum; y++) {
        var x = sum - y;
        if (x >= 1 && x + w < size && y + h < size && fits(x, y, w, h)) return [x, y];
      }
    return null;
  }
  for (i = 0; i < districts.length; i++) {
    k = Math.max(1, Math.min(cap, districts[i].files.length));
    w = Math.ceil(Math.sqrt(k));
    h = Math.ceil(k / w);
    spot = find(w, h);
    if (!spot && w !== h) {
      spot = find(h, w);
      var t = w;
      w = h;
      h = t;
    }
    if (!spot) return null;
    for (var b = spot[1]; b < spot[1] + h; b++)
      for (var a = spot[0]; a < spot[0] + w; a++) used[b * (size + 1) + a] = 1;
    out.push({ d: i, x: spot[0], y: spot[1], w: w, h: h, k: k });
  }
  return out;
}
var MOST_DISTRICTS = 26;
function layout(districts) {
  // the fewest streets and the biggest buildings that fit
  var caps = [64, 49, 36, 25, 16, 9, 6, 4, 2, 1],
    best = null,
    c,
    size,
    p;
  for (c = 0; c < caps.length; c++)
    for (size = 4; size <= 16; size++) {
      p = plan(districts, caps[c], size);
      if (p) {
        if (!best) best = { size: size, blocks: p };
        c = caps.length;
        break;
      }
    }
  return best || { size: 4, blocks: [] };
}

// ---------------------------------------------------------------- drawing the town

var DAY = 86400000;
function lights(b, now) {
  var age = now - b.modified;
  return !b.modified ? 0 : age < DAY ? 3 : age < 7 * DAY ? 2 : age < 30 * DAY ? 1 : 0;
}
function tall(size, half) {
  return Math.round(Math.min(46, 3 + (4.6 * Math.log(1 + size / 700)) / Math.LN2) * (0.72 + half / 36));
}

function sky(now) {
  var y, i, x;
  for (y = 0; y < H; y++) fb.fill(y < 26 ? 1 : y < 80 ? 2 : 3, y * W, y * W + W);
  for (i = 0; i < 60; i++) {
    x = noise(i, 3) / 5;
    y = noise(i, 8) / 14;
    if (x > 48 || y < 4) dot(x, y, i % 4 ? 28 : 7);
  }
  for (y = -8; y <= 8; y++)
    for (x = -8; x <= 8; x++)
      if (x * x + y * y <= 64 && (x - 4) * (x - 4) + (y + 2) * (y + 2) > 49) dot(178 + x, 16 + y, 25);
  for (x = 0; x < W; x += 5 + (noise(x, 1) % 7)) {
    var h = 6 + (noise(x, 2) % 14);
    bar(x, 74 - h, 3 + (noise(x, 4) % 6), h + 6, 3);
  } // the next town over
}
function diamond(cx, cy, half, c, id) {
  // a flat tile, twice as wide as it is deep
  for (var j = 0; j < half; j++) {
    var w = (j < half / 2 ? j + 1 : half - j) * 2;
    for (var i = -w; i < w; i++) dot(cx + i, cy + j, c, id);
  }
}
function building(cx, cy, half, b, id, now) {
  var c = KINDS[b.kind].c,
    h = tall(b.size, half),
    r = half - 2,
    on = lights(b, now),
    seed = hash(b.path),
    i,
    j,
    base,
    top,
    lit;
  // walls: each column of pixels runs from the roof edge down to the ground edge
  for (i = -r; i < r; i++) {
    base = cy + half - 2 - (Math.abs(i < 0 ? i + 1 : i) >> 1);
    top = base - h;
    for (j = top; j <= base; j++) dot(cx + i, j, c[i < 0 ? 0 : 1], id);
    dot(cx + i, base, 0, id);
  }
  for (j = 0; j < r; j++) {
    var w = (j < r / 2 ? j + 1 : r - j) * 2;
    for (i = -w; i < w; i++) if (i >= -r && i < r) dot(cx + i, cy + j - h + 1, c[2], id);
  }
  // windows follow the slope of each wall
  for (var row = 3; row < h - 1; row += 3)
    for (i = -r + 1; i < r - 1; i += 2) {
      base = cy + half - 2 - (Math.abs(i < 0 ? i + 1 : i) >> 1);
      lit = noise((seed % 9973) + i * 7, row) % 100 < [4, 22, 55, 88][on];
      if (row % 6 === 3 || half > 7 || lit) dot(cx + i, base - h + row, lit ? 29 : i < 0 ? 0 : c[0], id);
    }
  if (h > 30) {
    bar(cx - 1, cy - h - 4, 1, 5, 28, id);
    if (b.newest) bar(cx - 1, cy - h - 5, 2, 2, 30, id);
  } else if (b.newest) {
    bar(cx - 1, cy - h - 2, 1, 3, 28, id);
    bar(cx - 1, cy - h - 4, 2, 2, 30, id);
  }
}
function tree(cx, cy) {
  bar(cx - 1, cy + 1, 1, 2, 11);
  bar(cx - 2, cy - 2, 3, 3, 31);
  dot(cx - 1, cy - 3, 31);
  dot(cx - 2, cy - 2, 16);
}

// town: { name, districts: [{ name, path, files: [{ name, path, size, modified }] }] }
var lots = [],
  scene = null;
function build(town, now) {
  // decides where everything goes
  var p = layout(town.districts),
    half = Math.max(4, Math.min(14, Math.floor((W / 2 - 3) / p.size) & ~1)),
    newest = null;
  lots = [];
  scene = { half: half, size: p.size, blocks: p.blocks, ox: W / 2, oy: H - 4 - p.size * half };
  p.blocks.forEach(function (b) {
    var d = town.districts[b.d];
    var at = [];
    for (var i = 0; i < b.w * b.h; i++) at.push([i % b.w, Math.floor(i / b.w)]);
    at.sort(function (p, q) {
      return p[0] + p[1] - q[0] - q[1] || p[0] - q[0];
    }); // big ones at the back, small ones in front
    d.files
      .slice(0, b.k)
      .sort(function (p, q) {
        return q.size - p.size || (p.name < q.name ? -1 : 1);
      })
      .forEach(function (f, i) {
        var lot = {
          name: f.name,
          path: f.path,
          size: f.size,
          modified: f.modified,
          kind: kind(f.name),
          district: b.d,
          gx: b.x + at[i][0],
          gy: b.y + at[i][1],
        };
        if (f.modified && (!newest || f.modified > newest.modified)) newest = lot;
        lots.push(lot);
      });
  });
  if (newest) newest.newest = true;
  lots.sort(function (a, b) {
    return a.gx + a.gy - b.gx - b.gy || a.gx - b.gx;
  });
}
function spot(gx, gy) {
  return [scene.ox + (gx - gy) * scene.half, scene.oy + ((gx + gy) * scene.half) / 2];
}
function draw(town, now, pickedPath, district) {
  var gx,
    gy,
    p,
    half = scene.half,
    n = scene.size,
    ground = {},
    i,
    q = null;
  who.fill(-1);
  sky(now);
  scene.blocks.forEach(function (b) {
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) ground[b.x + x + ',' + (b.y + y)] = b.d;
  });
  var near = {};
  scene.blocks.forEach(function (b) {
    for (var y = -1; y <= b.h; y++)
      for (var x = -1; x <= b.w; x++) {
        var k = b.x + x + ',' + (b.y + y);
        if (near[k] === undefined) near[k] = b.d;
      }
  }); // the street around a block counts as its ground
  var taken = {};
  lots.forEach(function (l) {
    taken[l.gx + ',' + l.gy] = 1;
  });
  for (gy = 0; gy < n; gy++)
    for (gx = 0; gx < n; gx++) {
      p = spot(gx, gy);
      var d = ground[gx + ',' + gy],
        here = d !== undefined,
        by = near[gx + ',' + gy];
      diamond(p[0], p[1], half, here ? (d === district ? 6 : 5) : 4, here ? -2 - d : by !== undefined ? -2 - by : -1);
      if (!here && (gx + gy) % 2 === 0 && gx > 0 && gy > 0) dot(p[0], p[1] + half / 2 - 1, 24); // street lamps
    }
  for (i = 0; i < n; i++) {
    p = spot(i, n - 1);
    for (var k = 0; k < half; k++) bar(p[0] - half + k, p[1] + half / 2 + (k >> 1), 1, 3, 0);
    p = spot(n - 1, i);
    for (k = 0; k < half; k++) bar(p[0] + half - 1 - k, p[1] + half / 2 + (k >> 1), 1, 3, 0);
  }
  var things = lots.map(function (l, i) {
    return { x: l.gx, y: l.gy, i: i };
  });
  scene.blocks.forEach(function (b) {
    for (var y = 0; y < b.h; y++)
      for (var x = 0; x < b.w; x++)
        if (!taken[b.x + x + ',' + (b.y + y)]) things.push({ x: b.x + x, y: b.y + y, i: -1 });
  });
  things.sort(function (a, b) {
    return a.x + a.y - b.x - b.y || a.x - b.x;
  });
  things.forEach(function (t) {
    p = spot(t.x, t.y);
    if (t.i < 0) return tree(p[0], p[1] + half / 2);
    var l = lots[t.i];
    if (l.path === pickedPath) q = [p, l, t.i];
    building(p[0], p[1], half, l, t.i, now);
  });
  if (q) outline(q[2]);
  write(town.name.slice(0, 34), 5, 5, 7);
  legend();
  if (q) label(q[1].name, q[0][0], q[0][1] - tall(q[1].size, half) - 14);
  else if (district >= 0 && town.districts[district]) {
    var b = scene.blocks[district];
    p = spot(b.x + b.w / 2 - 0.5, b.y + b.h / 2 - 0.5);
    label(town.districts[district].name + '/', p[0], p[1] - 34);
  }
}
function outline(id) {
  for (var y = 0; y < H; y++)
    for (var x = 0; x < W; x++)
      if (
        who[y * W + x] !== id &&
        ((x && who[y * W + x - 1] === id) ||
          (x < W - 1 && who[y * W + x + 1] === id) ||
          (y && who[(y - 1) * W + x] === id) ||
          (y < H - 1 && who[(y + 1) * W + x] === id))
      )
        fb[y * W + x] = 7;
}
function legend() {
  var have = KINDS.map(function (k, i) {
      return lots.some(function (l) {
        return l.kind === i;
      })
        ? k
        : null;
    }).filter(Boolean),
    y = 15;
  have.forEach(function (k, i) {
    bar(4, y + i * 7, 5, 5, k.c[2]);
    bar(4, y + i * 7 + 4, 5, 1, k.c[0]);
    write(k.tag, 11, y + i * 7, 28);
  });
  [
    ['today', 4],
    ['this week', 2],
    ['older', 0],
  ].forEach(function (l, i) {
    var y = H - 23 + i * 7,
      x = W - 49;
    bar(x, y, 5, 5, 0);
    for (var n = 0; n < l[1]; n++) dot(x + 1 + (n % 2) * 2, y + 1 + (n >> 1) * 2, 29);
    write(l[0], x + 8, y, 28);
  });
}
function label(text, x, y) {
  text = text.length > 30 ? text.slice(0, 27) + '...' : text;
  var w = text.length * 4 + 5;
  x = Math.max(1, Math.min(W - w - 1, Math.round(x - w / 2)));
  y = Math.max(12, Math.round(y));
  bar(x, y, w, 9, 7);
  bar(x + 1, y + 1, w - 2, 7, 0);
  write(text, x + 3, y + 2, 25);
}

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
  for (i = 0; i < ROWS; i++) r.push(new Array(W + 1).join('▄'));
  for (i = 0; i < CURTAIN; i++) r.push(new Array(W + 1).join(' '));
  return r.join('\n');
})();
var layers = { t: [], b: [] },
  shown = {},
  base_ = -1; // layers: colours in the order n4m has them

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
      var k = c === base_ ? -1 : rank[c];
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
var DIRECT = 4; // up to this many changes are made in plain sight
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
    base_ = all.indexOf(Math.max.apply(null, all));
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
      if (v && c !== base_ && order.indexOf(c) < 0) more.push(c);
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
    var c0 = base_;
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

var frames = [],
  running = false,
  working = false;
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
    if (f !== 'pick') {
      Object.keys(over).forEach(function (id) {
        jobs.push(function () {
          n4m.editor.decorate(id, [], {});
        });
      });
      over = {};
      paint(false);
      prepare(f === 'scene');
      plain = fb.slice();
    }
    paint(true);
    overlay();
  }
  setTimeout(work, wait || 1);
}
// The outline and the name of what was clicked lie on top of the picture, so a click does not have to redraw the town.
var over = {},
  plain = null;
function overlay() {
  var now = {},
    y,
    x,
    c,
    id,
    open;
  for (y = 0; y < H; y++)
    for (x = 0, open = null; x <= W; x++) {
      c = x < W && fb[y * W + x] !== plain[y * W + x] ? fb[y * W + x] : -1;
      if (open && open.c === c) continue;
      if (open) {
        id = 'over ' + (y & 1 ? 'b' : 't') + open.c;
        (now[id] = now[id] || []).push([(y >> 1) * (W + 1) + open.x, (y >> 1) * (W + 1) + x]);
        open = null;
      }
      if (c >= 0) open = { c: c, x: x };
    }
  Object.keys(over).forEach(function (id) {
    if (!now[id])
      jobs.push(function () {
        n4m.editor.decorate(id, [], {});
      });
  });
  Object.keys(now).forEach(function (id) {
    if (JSON.stringify(now[id]) !== JSON.stringify(over[id]))
      jobs.push(function () {
        n4m.editor.decorate(id, now[id], ink(id[5], +id.slice(6)));
      });
  });
  over = now;
}
function show(list) {
  frames = (
    list[0] === 'pick'
      ? frames.filter(function (f) {
          return f !== 'pick';
        })
      : []
  ).concat(list);
  if (!working) {
    working = true;
    work();
  }
}

// ---------------------------------------------------------------- reading the project

var CITY_FILE = '~/Library/Application Support/Notepad4Mac/Plugins/dev.notepad4mac.code-city/Code City.codecity';
var SKIP =
  /^(\..*|node_modules|bower_components|build|dist|out|DerivedData|Pods|Carthage|target|vendor|venv|env|__pycache__|coverage|bin|obj)$/i;
var MOST_FILES = 5000,
  DEEPEST = 10;
var NOT_TEXT =
  /\.(png|jpe?g|gif|webp|heic|icns|ico|bmp|tiff?|psd|pdf|zip|gz|tgz|tar|bz2|xz|7z|rar|dmg|pkg|jar|class|o|a|so|dylib|dll|exe|wasm|mp3|wav|aiff?|m4a|flac|ogg|mp4|mov|avi|mkv|webm|ttf|otf|woff2?|eot|sqlite3?|db|bin|dat|car|nib|xcuserstate|docx?|xlsx?|pptx?|key|pages|numbers|blend|fbx|glb|n4mplugin|n4mskin)$/i;

var root = null,
  at = null,
  town = null,
  sample = true,
  everything = [],
  folders = 0,
  cut = false,
  reading = 0; // root: the project; at: the folder on show
var picked = null,
  district = -1,
  search = '',
  note = '';

function join(a, b) {
  return a.replace(/\/$/, '') + '/' + b;
}
function base(p) {
  return p.replace(/\/$/, '').split('/').pop() || p;
}
function parent(p) {
  return p.replace(/\/[^\/]*\/?$/, '');
}

async function read(folder) {
  // the whole tree under a folder, a few folders at a time
  var mine = ++reading,
    files = [],
    queue = [{ path: folder, top: '', depth: 0 }],
    count = 0,
    full = false;
  async function list(job) {
    try {
      return await n4m.files.list(job.path);
    } catch (e) {
      if (!job.depth) throw e;
      return [];
    }
  }
  function take(job, items) {
    items.forEach(function (f) {
      if (SKIP.test(f.name)) return;
      if (f.isDir) {
        if (job.depth < DEEPEST) {
          count++;
          queue.push({ path: join(job.path, f.name), top: job.top || f.name, depth: job.depth + 1 });
        }
      } else if (files.length < MOST_FILES)
        files.push({ name: f.name, path: join(job.path, f.name), size: f.size, modified: 0, top: job.top });
      else full = true;
    });
  }
  while (queue.length && !full) {
    var part = queue.splice(0, 8),
      found = await Promise.all(part.map(list));
    if (mine !== reading) return null;
    part.forEach(function (job, i) {
      take(job, found[i]);
    });
  } // always in the same order, so the town looks the same next time
  await dates(files, mine);
  return mine === reading ? { files: files, folders: count, full: full } : null;
}
async function dates(files, mine) {
  for (var i = 0; i < files.length; i += 60) {
    await Promise.all(
      files.slice(i, i + 60).map(async function (f) {
        try {
          var s = await n4m.files.stat(f.path);
          f.modified = s.exists ? s.modified : 0;
          f.gone = !s.exists;
          if (s.exists) f.size = s.size;
        } catch (e) {
          f.gone = true;
        }
      })
    );
    if (mine !== undefined && mine !== reading) return;
  }
}
function settle(files, name) {
  // sorts files into districts: one for each folder, and one for the loose files
  var by = Object.create(null),
    list = [];
  files.forEach(function (f) {
    var k = f.top || '';
    if (!by[k]) list.push((by[k] = { name: k || base(at), path: k ? join(at, k) : at, loose: !k, files: [] }));
    by[k].files.push(f);
  });
  list.sort(function (a, b) {
    return b.files.length - a.files.length || (a.name < b.name ? -1 : 1);
  });
  list.forEach(function (d) {
    // the biggest files, but always the three that changed last
    var fresh = d.files
      .slice()
      .sort(function (a, b) {
        return b.modified - a.modified;
      })
      .slice(0, 3);
    d.files.sort(function (a, b) {
      return b.size - a.size;
    });
    d.files = fresh.concat(
      d.files.filter(function (f) {
        return fresh.indexOf(f) < 0;
      })
    );
    d.count = d.files.length;
  });
  town = { name: name, districts: list.slice(0, MOST_DISTRICTS), more: Math.max(0, list.length - MOST_DISTRICTS) };
  build(town, Date.now());
}
function names(files) {
  return files
    .map(function (f) {
      return f.path;
    })
    .sort()
    .join('\n');
}
async function visit(folder, keep) {
  // go to a folder; keep: only look for changes in the one on show
  if (!keep) {
    note = 'Reading ' + base(folder) + '...';
    picked = null;
    district = -1;
    search = '';
    panelNow();
  }
  try {
    var got = await read(folder);
    if (!got || !running) return;
    var same = keep && town && names(got.files) === names(everything);
    sample = false;
    at = folder;
    everything = got.files;
    folders = got.folders;
    cut = got.full;
    note = '';
    if (same) {
      refresh(got.files);
      return;
    }
    n4m.storage.set('at', { root: root, at: at });
    settle(got.files, base(root) + folder.slice(root.length));
    if (!got.files.length) note = 'There are no files here to build with.';
    if (
      picked &&
      !everything.some(function (f) {
        return f.path === picked;
      })
    )
      picked = null;
    show([keep ? 'same' : 'scene']);
    panelNow();
  } catch (e) {
    if (!running) return;
    note = 'That folder could not be read. ' + ((e && e.message) || '');
    if (!keep && folder !== root) {
      note += ' Showing the whole project instead.';
      var why = note;
      visit(root).then(function () {
        if (!note) {
          note = why;
          panelNow();
        }
      });
      return;
    }
    if (!everything.length) {
      showSample();
      show(['scene']);
    }
    panelNow();
  }
}
async function choose() {
  var f = await n4m.workspace.openFolder();
  f = typeof f === 'string' ? f : f && f.path;
  if (!f || !running) return;
  root = f.replace(/\/$/, '');
  visit(root);
}
function showSample() {
  // a made-up project, so there is something to see before a folder is chosen
  var now = Date.now(),
    files = [],
    names = {
      app: [
        'main.swift',
        'Window.swift',
        'Menu.swift',
        'Theme.swift',
        'Files.swift',
        'Search.swift',
        'Undo.swift',
        'Print.swift',
        'Tabs.swift',
        'Fonts.swift',
        'icon.png',
        'Info.plist',
      ],
      website: ['index.html', 'style.css', 'app.js', 'menu.js', 'news.html', 'logo.svg', 'api.ts', 'photo.jpg'],
      docs: ['guide.md', 'ideas.md', 'news.txt', 'setup.md', 'faq.md'],
      tests: ['search-test.swift', 'undo-test.swift', 'files-test.swift', 'tabs-test.swift'],
      scripts: ['build.sh', 'release.sh', 'clean.sh'],
      data: ['words.json', 'colors.json', 'settings.yaml', 'people.csv', 'towns.sql', 'keys.toml'],
      '': ['readme.md', 'license.txt', 'package.json', 'makefile'],
    };
  root = at = 'sample';
  sample = true;
  Object.keys(names).forEach(function (d) {
    names[d].forEach(function (n, i) {
      var r = noise(hash(d + n) % 9999, 5);
      files.push({
        name: n,
        path: 'sample/' + (d ? d + '/' : '') + n,
        top: d,
        size: Math.round(300 * Math.pow(1.0085, r)),
        modified: now - (r % 5 === 0 ? 1e6 * (i + 1) : r % 3 ? 4 * DAY : 70 * DAY),
      });
    });
  });
  everything = files;
  folders = 6;
  cut = false;
  settle(files, 'sample town');
}
async function lookAgain() {
  // has anything on show been saved?
  if (sample || !running || !town) return;
  var was = lots
      .map(function (l) {
        return l.modified + ':' + l.size;
      })
      .join(),
    mine = reading,
    all = everything,
    map = Object.create(null);
  all.forEach(function (f) {
    map[f.path] = f;
  });
  var shownFiles = lots
    .map(function (l) {
      return map[l.path];
    })
    .filter(Boolean);
  await dates(shownFiles);
  if (mine !== reading || !running) return;
  if (
    shownFiles.some(function (f) {
      return f.gone;
    })
  )
    return visit(at, true);
  if (
    shownFiles
      .map(function (f) {
        return f.modified + ':' + f.size;
      })
      .join() === was
  )
    return;
  refresh(shownFiles);
}
function refresh(files) {
  // buildings stay where they are; only their size and lights change
  var place = Object.create(null),
    was = JSON.stringify(lots),
    last = null;
  lots.forEach(function (l) {
    place[l.path] = l;
  });
  files.forEach(function (f) {
    var l = place[f.path];
    if (l) {
      l.modified = f.modified;
      l.size = f.size;
    }
  });
  lots.forEach(function (l) {
    l.newest = false;
    if (l.modified && (!last || l.modified > last.modified)) last = l;
  });
  if (last) last.newest = true;
  if (JSON.stringify(lots) !== was) show(['same']);
  panelNow();
}

// ---------------------------------------------------------------- the panel

function ago(t) {
  var m = Math.round((Date.now() - t) / 60000);
  if (!t) return 'at an unknown time';
  function n(v, w) {
    v = Math.round(v);
    return v + ' ' + w + (v === 1 ? '' : 's') + ' ago';
  }
  return m < 1
    ? 'just now'
    : m < 60
      ? n(m, 'minute')
      : m < 1440
        ? n(m / 60, 'hour')
        : m < 43200
          ? n(m / 1440, 'day')
          : m < 525600
            ? n(m / 43200, 'month')
            : n(m / 525600, 'year');
}
function weight(b) {
  return b < 1000 ? b + ' bytes' : b < 1e6 ? (b / 1000).toFixed(b < 1e4 ? 1 : 0) + ' KB' : (b / 1e6).toFixed(1) + ' MB';
}
function group(n) {
  return String(n).replace(/\B(?=(\d{3})+$)/g, ',');
}
function inside(p) {
  return p.slice(at.length + 1);
}
var panel = null,
  lastView = '',
  typed = 0;
function matches() {
  var words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return everything
    .filter(function (f) {
      var p = inside(f.path).toLowerCase();
      return words.every(function (w) {
        return p.indexOf(w) >= 0;
      });
    })
    .sort(function (a, b) {
      return b.modified - a.modified;
    });
}
function view() {
  var kids = [],
    row = [],
    f =
      picked &&
      everything.filter(function (x) {
        return x.path === picked;
      })[0],
    d = town && town.districts[district],
    list,
    found;
  function text(style, t) {
    kids.push({ type: 'text', style: style, text: t });
  }
  function buttons(list) {
    kids.push({
      type: 'stack',
      axis: 'horizontal',
      spacing: 4,
      children: list.map(function (b) {
        return { type: 'button', id: b[0], title: b[1] };
      }),
    });
  }
  if (sample) {
    text(
      'body',
      'This is a sample town. Choose a folder to see your own project. Code City only reads, and only in that folder.'
    );
    buttons([['choose', 'Choose a Folder...']]);
  } else {
    text('title', base(at));
    text(
      'dim',
      group(everything.length) +
        (cut ? '+' : '') +
        ' files in ' +
        group(folders) +
        ' folders' +
        (town.more ? '. The ' + town.more + ' smallest folders are not shown.' : '')
    );
    if (at !== root) row.push(['up', 'Up']);
    buttons(
      row.concat([
        ['choose', 'Choose a Folder...'],
        ['again', 'Refresh'],
      ])
    );
  }
  kids.push({ type: 'input', id: 'find', placeholder: 'Find a file', text: '' });
  list = matches();
  found = list.length;
  text('dim', search ? (found ? group(found) + ' found' : 'Nothing is called that.') : 'Changed last');
  kids.push({
    type: 'scroll',
    child: {
      type: 'list',
      id: 'files',
      rows: list.slice(0, 100).map(function (x) {
        return { id: x.path, title: x.name, subtitle: (x.top ? x.top + ', ' : '') + ago(x.modified) };
      }),
    },
  });
  kids.push({ type: 'separator' });
  if (note) text('body', note); // the details sit under the list, so the list does not move while it is being clicked
  if (f) {
    text('bold', f.name);
    text('dim', inside(f.path));
    text('body', KINDS[kind(f.name)].name + ', ' + weight(f.size) + '. Changed ' + ago(f.modified) + '.');
    buttons(
      [['open', NOT_TEXT.test(f.name) ? 'Show in Finder' : 'Open']].concat(
        NOT_TEXT.test(f.name) ? [] : [['reveal', 'Show in Finder']]
      )
    );
    if (f.top) buttons([['into', 'Go Into ' + (f.top.length > 28 ? f.top.slice(0, 27) + '\u2026' : f.top)]]);
  } else if (d) {
    text('bold', d.loose ? 'Loose files' : d.name);
    text(
      'body',
      group(d.count) +
        (d.count === 1 ? ' file' : ' files') +
        '. ' +
        (d.count > scene.blocks[district].k
          ? 'The ' + scene.blocks[district].k + ' biggest and newest are shown.'
          : 'All of them are shown.')
    );
    if (!d.loose) buttons([['enter', 'Go In']]);
  } else text('dim', 'Click a building for a file, or the ground for a folder. Click again to open it.');
  return { type: 'stack', axis: 'vertical', spacing: 6, children: kids };
}
function panelNow() {
  if (!running || !town) return;
  var v = view(),
    s = JSON.stringify(v);
  if (panel && s === lastView) return;
  lastView = s;
  if (panel) return panel.update(v);
  panel = n4m.ui.panel({
    id: 'city',
    region: 'right',
    title: 'Code City',
    view: v,
    onClick: function (id, value) {
      if (id === 'files') {
        pick(value);
        act('open');
      } else act(id);
    },
    onSelect: function (id, value) {
      if (id === 'files') pick(value);
    },
    onChange: function (id, v) {
      if (id === 'find') {
        search = v;
        typed++;
        var n = typed;
        setTimeout(function () {
          if (n === typed) panelNow();
        }, 250);
      }
    },
    onSubmit: function (id, v) {
      if (id === 'find') {
        search = v;
        var m = matches();
        if (m.length) pick(m[0].path);
      }
    },
  });
}
function pick(path) {
  picked = path;
  district = -1;
  note = '';
  show(['pick']);
  panelNow();
}
function act(what) {
  var d = town && town.districts[district];
  if (what === 'choose') choose();
  else if (what === 'again') {
    if (sample) return;
    visit(at, true);
  } else if (what === 'up') {
    if (!sample && at !== root) visit(parent(at));
  } else if (what === 'enter') {
    if (sample) {
      note = 'This is only a sample. Choose a folder to look around in.';
      panelNow();
    } else if (d && !d.loose) visit(d.path);
  } else if (what === 'into') {
    var p = everything.filter(function (x) {
      return x.path === picked;
    })[0];
    if (sample) {
      note = 'This is only a sample. Choose a folder to look around in.';
      panelNow();
    } else if (p && p.top) visit(join(at, p.top));
  } else if (picked && (what === 'open' || what === 'reveal')) {
    if (sample) {
      note = 'This file is made up. Choose a folder to open real ones.';
      panelNow();
    } else if (what === 'reveal' || NOT_TEXT.test(picked)) n4m.workspace.reveal(picked);
    else n4m.documents.open(picked);
  }
}

// ---------------------------------------------------------------- clicks: the cursor lands where the mouse did

function whose(offset) {
  var y = Math.floor(offset / (W + 1)),
    x = offset % (W + 1),
    best = -1,
    i,
    tries = [
      [0, 1],
      [0, 0],
      [-1, 1],
      [-1, 0],
    ],
    id;
  if (y >= ROWS) return -1;
  for (i = 0; i < 4; i++) {
    if (x + tries[i][0] < 0 || x + tries[i][0] >= W) continue;
    id = who[(y * 2 + tries[i][1]) * W + x + tries[i][0]];
    if (id >= 0) return id;
    if (id < -1) best = id;
  }
  return best;
}
function clicked(offset) {
  var id = whose(offset);
  if (id >= 0) {
    if (lots[id].path === picked) act('open');
    else pick(lots[id].path);
  } else if (id < -1) {
    var d = -2 - id;
    if (d === district) act('enter');
    else {
      district = d;
      picked = null;
      note = '';
      show(['pick']);
      panelNow();
    }
  } else if (picked || district >= 0) {
    picked = null;
    district = -1;
    show(['pick']);
    panelNow();
  }
}
function watch() {
  if (!running) return;
  if (!inFront()) return stop();
  if (!working && !jobs.length) {
    var s = n4m.editor.selection();
    if (s && (s.start || s.end)) {
      n4m.editor.setSelection(0, 0);
      clicked(s.start);
    }
  }
  setTimeout(watch, 120);
}
var beats = 0;
function clock() {
  if (!running) return;
  beats++;
  if (beats % 12 === 0 && !sample) visit(at, true);
  else lookAgain();
  setTimeout(clock, 5000);
}

// ---------------------------------------------------------------- starting and stopping

function paint(all) {
  draw(town, Date.now(), all ? picked : null, all ? district : -1);
}
function isPage(d) {
  return !!d && !d.large && (d.language === 'codecity' || (!d.path && (d.text === '' || d.text === PAGE)));
}
var page = null; // the document that shows the town
function inFront() {
  var d = n4m.documents.current();
  return isPage(d) || (!!d && !d.large && !!page && d.id === page);
}
function font() {
  n4m.editor.setFont(
    'Courier New',
    { small: 6.6656, medium: 7.4988, large: 9.9984 }[n4m.settings.get('size')] || 6.6656
  );
} // here a half block fills its row exactly, so there are no lines between the rows
function blank() {
  if (n4m.editor.getText() !== PAGE) n4m.editor.replace(0, n4m.editor.getText().length, PAGE);
  n4m.editor.clearDecorations();
  layers = { t: [], b: [] };
  shown = {};
  base_ = -1;
  jobs = [];
  over = {};
  n4m.editor.decorate('curtain', [[ROWS * (W + 1), PAGE.length]], { background: PALETTE[0] });
  n4m.editor.setSelection(0, 0);
}
function site(folder) {
  // an empty building site while the folder is read
  root = at = folder.replace(/\/$/, '');
  sample = false;
  everything = [];
  folders = 0;
  cut = false;
  town = { name: base(root), districts: [], more: 0 };
  build(town, Date.now());
  show(['scene']);
}
function start() {
  if (running) return;
  if (!inFront()) return n4m.ui.toast('Open Code City from the Plugins menu, or on an empty page.');
  running = true;
  page = n4m.documents.current().id;
  note = '';
  picked = null;
  district = -1;
  search = '';
  lastView = '';
  font();
  blank();
  var saved = n4m.storage.get('at'),
    open = n4m.workspace.folders() || [],
    to = goal;
  goal = null;
  var home = to
      ? open.filter(function (f) {
          return to.indexOf(f.replace(/\/$/, '') + '/') === 0;
        })[0]
      : null,
    back = town && !sample && open.indexOf(root) >= 0;
  if (home) {
    site(home);
    visit(parent(to)).then(function () {
      if (
        everything.some(function (f) {
          return f.path === to;
        })
      )
        pick(to);
    });
  } else if (back) {
    show(['scene']);
    visit(at, true);
  } // the town is still in memory
  else if (saved && open.indexOf(saved.root) >= 0) {
    site(saved.root);
    visit(saved.at);
  } else if (open.length) {
    site(open[open.length - 1]);
    visit(root);
  } else {
    showSample();
    show(['scene']);
  }
  if (to && !home) note = 'That file is not in a folder you have opened here. Choose its project folder first.';
  panelNow();
  setTimeout(watch, 300);
  setTimeout(clock, 5000);
}
function stop() {
  running = false;
  working = false;
  page = null;
  frames = [];
  jobs = [];
  reading++;
  n4m.editor.clearDecorations();
  n4m.editor.setFont('Menlo', 13);
  if (panel) {
    panel.dispose();
    panel = null;
  }
}
var goal = null;
function open() {
  if (running) return;
  if (!inFront()) n4m.documents.open(CITY_FILE);
  setTimeout(start, 400);
}

n4m.commands.register('codecity.open', open);
n4m.commands.register('codecity.find', function () {
  var d = n4m.documents.current();
  goal = d && d.path && !isPage(d) ? d.path : null;
  open();
});
n4m.commands.register('codecity.enter', function () {
  if (running) act(picked ? 'open' : 'enter');
});
n4m.commands.register('codecity.up', function () {
  if (running) act('up');
});
n4m.settings.on('change', function (e) {
  if (running && e.key === 'size') font();
});
n4m.documents.on('change', function () {
  // the page is the picture: put it back if somebody types on it
  if (!running || !inFront() || n4m.editor.getText() === PAGE) return;
  blank();
  show(['scene']);
});
n4m.documents.on('save', function () {
  setTimeout(lookAgain, 300);
});
n4m.documents.on('activate', function (d) {
  if (d && d.language === 'codecity') start();
  else if (running && !inFront()) stop();
});
if ((n4m.documents.current() || {}).language === 'codecity') start();
