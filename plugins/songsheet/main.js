// Songsheet: type music, hear it play.
//
//   tempo 92
//   drums: kick hat snare hat | kick hat snare [hat hat]
//   piano: Am | F | C | G
//
// Each line is a sound. Bars are split by |, and the words in a bar share its time equally. Edits join in at the next bar.

// ---------------------------------------------------------------- reading a song

var SOUNDS = {
  piano: 'Warm piano',
  organ: 'Little church organ',
  bass: 'Round bass',
  lead: 'Bright synth',
  chip: 'Old game console',
  pad: 'Slow, wide chords',
  strings: 'String section',
  flute: 'Breathy flute',
  bell: 'Glass bell',
  pluck: 'Plucked string',
  drums: 'Drum words: kick snare hat open clap tom rim shaker crash',
};
var DRUMS = { kick: 1, snare: 1, hat: 1, open: 1, clap: 1, tom: 1, rim: 1, shaker: 1, crash: 1 };
var WORDS = { quiet: 1, soft: 1, loud: 1, left: 1, right: 1, high: 1, low: 1, echo: 1, arp: 1, fast: 1, short: 1 };
var CHORDS = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  add9: [0, 2, 4, 7],
  9: [0, 2, 4, 7, 10],
  m9: [0, 2, 3, 7, 10],
  maj9: [0, 2, 4, 7, 11],
};
var LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var MOST_EVENTS = 6000,
  MOST_BARS = 600;
function has(o, k) {
  return Object.prototype.hasOwnProperty.call(o, k);
}

function pitches(word, sound) {
  // 'C4', 'F#3', 'Bb', 'Am7' -> notes as numbers, or null
  var m = /^([A-Ga-g])([#b]?)([1-6])$/.exec(word);
  if (m) return [12 * (+m[3] + 1) + LETTER[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)];
  m = /^([A-G])([#b]?)(maj7|maj9|m7|m9|m|7|9|sus2|sus4|dim|aug|add9)?$/.exec(word);
  if (!m) return null;
  var root = LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0),
    list = CHORDS[m[3] || ''];
  if (sound === 'bass') return [36 + ((root + 12) % 12) + ((root + 12) % 12 < 4 ? 0 : 0)];
  return list
    .map(function (n) {
      return 55 + ((((root + n - 55) % 12) + 12) % 12);
    })
    .sort(function (a, b) {
      return a - b;
    }); // folded into one octave, so chords move smoothly
}

function read(text) {
  var song = { tempo: 100, swing: 0, beats: 4, volume: 80, sections: [], order: [], problems: [], marks: [], bars: [] };
  var always = [],
    section = null,
    play = null,
    count = 0,
    at = 0;
  function bad(a, b, why) {
    if (song.problems.length < 50) song.problems.push({ start: a, end: Math.max(b, a + 1), text: why });
  }
  function mark(kind, a, b) {
    if (b > a) song.marks.push([kind, a, b]);
  }

  function track(name, words, body, from) {
    var t = {
        sound: has(DRUMS, name) ? 'drums' : name,
        drum: has(DRUMS, name) ? name : null,
        words: words,
        bars: [],
        id: count++,
      },
      bars = [],
      i,
      start = 0;
    for (i = 0; i <= body.length; i++)
      if (i === body.length || body[i] === '|') {
        bars.push([start, i]);
        start = i + 1;
      }
    if (bars.length > 1 && !body.slice(bars[0][0], bars[0][1]).trim()) bars.shift();
    if (bars.length > 1 && !body.slice(bars[bars.length - 1][0], bars[bars.length - 1][1]).trim()) bars.pop();
    var last = null; // the note a dash makes longer

    function steps(a, b, t0, len, out, depth) {
      var list = [],
        i = a,
        j,
        w,
        level;
      while (i < b) {
        if (/\s/.test(body[i])) {
          i++;
          continue;
        }
        if (body[i] === ']') {
          bad(from + i, from + i + 1, 'This ] has no [ before it.');
          i++;
          continue;
        }
        if (body[i] === '[') {
          for (j = i + 1, level = 1; j < b && level; j++) {
            if (body[j] === '[') level++;
            if (body[j] === ']') level--;
          }
          if (level) {
            bad(from + i, from + i + 1, 'This [ needs a ] in the same bar.');
            i++;
            continue;
          }
          w = /^\*(\d+)/.exec(body.slice(j, b));
          list.push({ a: i + 1, b: j - 1, group: true, times: w ? +w[1] : 1 });
          i = j + (w ? w[0].length : 0);
          continue;
        }
        for (j = i; j < b && !/[\s\[\]]/.test(body[j]); j++);
        w = body.slice(i, j);
        if (w.length > 1 && /^[xX.\-]+$/.test(w)) for (var k = i; k < j; k++) list.push({ a: k, b: k + 1 });
        else list.push({ a: i, b: j });
        i = j;
      }
      if (list.length > 64) {
        bad(from + a, from + b, 'A bar can hold 64 steps.');
        list.length = 64;
      }
      list.forEach(function (s, n) {
        var t1 = t0 + (len * n) / list.length,
          d = len / list.length,
          k,
          w;
        if (s.group) {
          if (depth > 3) return bad(from + s.a, from + s.b, 'These brackets go too deep.');
          var times = Math.max(1, Math.min(16, s.times));
          for (k = 0; k < times; k++) steps(s.a, s.b, t1 + (d * k) / times, d / times, out, depth + 1);
          return;
        }
        word(body.slice(s.a, s.b), s.a, s.b, t1, d, out);
      });
    }
    function word(w, a, b, t1, d, out) {
      var A = from + a,
        B = from + b,
        m,
        times = 1,
        vel = 1,
        notes = [],
        drums = [],
        k;
      if (w === '.' || w === '_') {
        mark('rest', A, B);
        last = null;
        return;
      }
      if (/^-+$/.test(w)) {
        mark('rest', A, B);
        if (last) {
          last.d += d;
          last.held.push([out.bar, t1, d, A, B]);
        }
        return;
      }
      if ((m = /^(.+)\*(\d+)$/.exec(w))) {
        w = m[1];
        times = +m[2];
        if (times < 1 || times > 16) {
          bad(A, B, 'Repeat a step 1 to 16 times.');
          times = Math.max(1, Math.min(16, times));
        }
      }
      if (/!$/.test(w)) {
        vel = 1.35;
        w = w.slice(0, -1);
      }
      var ok = w.split('+').every(function (p) {
        var low = p.toLowerCase(),
          n;
        if (t.drum && low === 'x') {
          drums.push(t.drum);
          return true;
        }
        if (t.sound === 'drums' && has(DRUMS, low)) {
          drums.push(low);
          return true;
        }
        n = t.sound === 'drums' ? null : pitches(p, t.sound);
        if (n) notes = notes.concat(n);
        return !!n;
      });
      if (!ok) {
        last = null;
        if (t.sound === 'drums')
          return bad(A, B, '"' + w + '" is not a drum. Try kick, snare, hat, open, clap, tom, rim, shaker or crash.');
        if (has(DRUMS, w.toLowerCase())) return bad(A, B, 'Put "' + w + '" on a line that starts with drums:');
        return bad(A, B, '"' + w + '" is not a note. Try C4, F#3 or Bb4, or a chord such as Am, F or G7.');
      }
      mark(drums.length ? 'drum' : notes.length > 1 ? 'chord' : 'note', A, B);
      if (words.high)
        notes = notes.map(function (n) {
          return n + 12;
        });
      if (words.low)
        notes = notes.map(function (n) {
          return n - 12;
        });
      notes = notes.filter(function (n, i) {
        return notes.indexOf(n) === i;
      });
      for (k = 0; k < times; k++) {
        if (total++ > MOST_EVENTS) {
          if (total === MOST_EVENTS + 2) bad(A, B, 'This song is too long to play past here.');
          return;
        }
        last = {
          t: t1 + (d * k) / times,
          d: d / times,
          notes: notes,
          drums: drums,
          vel: vel,
          start: A,
          end: B,
          held: [],
        };
        out.push(last);
      }
    }
    bars.forEach(function (b, n) {
      var out = [];
      out.bar = n;
      if (body.slice(b[0], b[1]).trim() === '%') {
        var i = from + body.indexOf('%', b[0]);
        if (!n) bad(i, i + 1, '% repeats the bar before it, so it cannot come first.');
        else {
          mark('rest', i, i + 1);
          out = t.bars[n - 1].map(function (e) {
            return { t: e.t, d: e.d, notes: e.notes, drums: e.drums, vel: e.vel, start: i, end: i + 1, held: [] };
          });
          out.bar = n;
          last = out[out.length - 1] || null;
        }
      } else steps(b[0], b[1], 0, 1, out, 0);
      if (n >= MOST_BARS) {
        if (n === MOST_BARS) bad(from + b[0], from + b[1], 'A line can hold ' + MOST_BARS + ' bars.');
        return;
      }
      t.bars.push(out);
    });
    (section ? section.tracks : always).push(t);
  }

  var total = 0;
  text.split('\n').forEach(function (line) {
    var from = at,
      m,
      body,
      name,
      words,
      first;
    at += line.length + 1;
    line = line.replace(/\r$/, '');
    if (/^\s*(#(?![1-6b])|\/\/)/.test(line)) return mark('comment', from, from + line.length);
    m = /(^|\s)\/\//.exec(line);
    if (m) {
      mark('comment', from + m.index, from + line.length);
      line = line.slice(0, m.index);
    }
    if (!line.trim()) return;
    var a = from + line.search(/\S/),
      b = from + line.replace(/\s+$/, '').length;
    if ((m = /^\s*(tempo|speed|swing|beats|volume)\s*:?\s*(\S*)\s*$/i.exec(line))) {
      name = m[1].toLowerCase().replace('speed', 'tempo');
      mark('word', a, a + m[1].length);
      var range = { tempo: [30, 300], swing: [0, 100], beats: [1, 12], volume: [0, 100] }[name],
        n = /^\d+(\.\d+)?$/.test(m[2]) ? +m[2] : NaN;
      if (!(n >= range[0] && n <= range[1]) || (name === 'beats' && n % 1))
        return bad(
          a,
          b,
          'Write ' +
            name +
            ' and a ' +
            (name === 'beats' ? 'whole ' : '') +
            'number from ' +
            range[0] +
            ' to ' +
            range[1] +
            '.'
        );
      mark('note', b - m[2].length, b);
      song[name] = n;
      return;
    }
    if ((m = /^\s*\[([^\[\]|]+)\]\s*$/.exec(line))) {
      mark('section', a, b);
      name = m[1].trim();
      if (!name) return bad(a, b, 'Give this part a name.');
      if (
        song.sections.some(function (s) {
          return s.name.toLowerCase() === name.toLowerCase();
        })
      )
        bad(a, b, 'There are two parts called ' + name + '. Only the first one can be put in the play line.');
      song.sections.push((section = { name: name, tracks: [], start: a, end: b }));
      return;
    }
    if ((m = /^\s*play\s*:\s*(.*)$/i.exec(line))) {
      mark('word', a, a + 4);
      if (play) return bad(a, b, 'There is already a play line above.');
      play = { a: from + line.length - m[1].length, text: m[1], line: [a, b] };
      return;
    }
    m = /^\s*([A-Za-z][A-Za-z \t]*?)\s*:/.exec(line);
    if (m) {
      var parts = m[1].toLowerCase().split(/\s+/);
      name = parts[0];
      words = {};
      first = a + m[1].length;
      mark('word', a, first);
      if (!has(SOUNDS, name) && !has(DRUMS, name))
        return bad(
          a,
          a + name.length,
          'There is no sound called "' + name + '". Try ' + Object.keys(SOUNDS).join(', ') + '.'
        );
      parts.slice(1).forEach(function (w) {
        if (has(WORDS, w)) words[w] = 1;
        else bad(a, first, '"' + w + '" does not change a sound. Try ' + Object.keys(WORDS).join(', ') + '.');
      });
      return track(name, words, line.slice(m[0].length), from + m[0].length);
    }
    var bits = line
        .replace(/[|\[\]]/g, ' ')
        .trim()
        .split(/\s+/)
        .map(function (w) {
          return w.replace(/\*\d+$/, '').replace(/!$/, '');
        }),
      real = bits.filter(function (w) {
        return !/^[.\-_%]+$/.test(w);
      });
    if (
      real.length &&
      real.every(function (w) {
        return w.split('+').every(function (p) {
          return has(DRUMS, p.toLowerCase());
        });
      })
    )
      return track('drums', {}, line, from);
    if (
      real.length &&
      real.every(function (w) {
        return w.split('+').every(function (p) {
          return pitches(p);
        });
      })
    )
      return track('piano', {}, line, from);
    bad(a, b, 'Start a line with a sound and a colon, such as  piano: C4 E4 G4');
  });

  // put the parts in order
  if (!song.sections.length) {
    song.sections.push((section = { name: '', tracks: always }));
    always = [];
  }
  if (play) {
    var re = /[^,\s]+/g,
      w,
      names = song.sections.map(function (s) {
        return s.name.toLowerCase();
      }),
      low = play.text.toLowerCase(),
      pos = 0;
    while (pos < low.length) {
      if (/[\s,]/.test(low[pos])) {
        pos++;
        continue;
      }
      var hit = -1;
      names.forEach(function (n, i) {
        if (
          n &&
          low.substr(pos, n.length) === n &&
          !/[^\s,*x]/.test(low[pos + n.length] || ' ') &&
          (hit < 0 || n.length > names[hit].length)
        )
          hit = i;
      });
      if (hit < 0) {
        re.lastIndex = pos;
        w = re.exec(low);
        bad(play.a + pos, play.a + pos + w[0].length, 'There is no part called "' + w[0] + '".');
        pos += w[0].length;
        continue;
      }
      mark('section', play.a + pos, play.a + pos + names[hit].length);
      pos += names[hit].length;
      var x = /^\s*[x*]\s*(\d+)(?=[\s,]|$)/.exec(low.slice(pos)),
        many = 1;
      if (x) {
        many = Math.max(1, Math.min(32, +x[1]));
        pos += x[0].length;
      }
      while (many--) song.order.push(hit);
    }
  }
  if (!song.order.length)
    song.order = song.sections.map(function (s, i) {
      return i;
    });
  song.sections.forEach(function (s) {
    s.length = s.tracks.concat(s.tracks.length ? [] : always).reduce(function (n, t) {
      return Math.max(n, t.bars.length);
    }, 0);
    s.all = s.tracks.concat(always);
  });
  song.order.forEach(function (i) {
    for (var b = 0; b < song.sections[i].length && song.bars.length < MOST_BARS; b++)
      song.bars.push({ section: i, bar: b });
  });
  song.events = Math.min(total, MOST_EVENTS);
  return song;
}
function barSeconds(song) {
  return (song.beats * 60) / song.tempo;
}
function swung(song, t) {
  // moves the off-beats a little later
  if (!song.swing) return t;
  var x = t * song.beats,
    beat = Math.floor(x + 1e-9),
    p = x - beat,
    mid = 0.5 + song.swing / 100 / 6;
  return (beat + (p < 0.5 ? (p / 0.5) * mid : mid + ((p - 0.5) / 0.5) * (1 - mid))) / song.beats;
}
function barEvents(song, where) {
  // everything that starts in one bar, in seconds
  var sec = barSeconds(song),
    out = [];
  song.sections[where.section].all.forEach(function (t) {
    if (!t.bars.length) return;
    t.bars[where.bar % t.bars.length].forEach(function (e) {
      var a = swung(song, e.t) * sec,
        b = e.d <= 1 - e.t + 1e-9 ? swung(song, e.t + e.d) * sec : (e.t + e.d) * sec,
        w = t.words,
        on = Math.abs(e.t * song.beats - Math.round(e.t * song.beats)) < 1e-6;
      var base = {
        sound: t.sound,
        vel: e.vel * (w.quiet || w.soft ? 0.5 : 1) * (w.loud ? 1.5 : 1),
        pan: w.left ? -0.6 : w.right ? 0.6 : 0,
        echo: !!w.echo,
      };
      function add(at, len, note, drum, vel) {
        out.push({
          at: at,
          len: Math.min(20, w.short ? Math.min(len, 0.12) : len),
          note: note,
          drum: drum,
          sound: base.sound,
          vel: base.vel * vel,
          pan: base.pan,
          echo: base.echo,
        });
      }
      e.drums.forEach(function (d) {
        add(a, 0.1, 0, d, (d === 'hat' || d === 'shaker') && !on ? 0.7 : 1);
      });
      if (w.arp && e.notes.length > 1) {
        var gap = 60 / song.tempo / (w.fast ? 4 : 2),
          n = Math.max(1, Math.min(256, Math.round((b - a) / gap))),
          up = e.notes.concat(e.notes[0] + 12);
        for (var k = 0; k < n; k++) add(a + ((b - a) * k) / n, (b - a) / n, up[k % up.length], null, k % 2 ? 0.8 : 1);
      } else
        e.notes.forEach(function (n) {
          add(a, b - a, n, null, 1 / Math.sqrt(e.notes.length));
        });
    });
  });
  return out;
}
function lit(song, where, t) {
  // the words that sound at a moment (0 to 1) in a bar
  var out = [];
  song.sections[where.section].all.forEach(function (tr) {
    var n = tr.bars.length;
    if (!n) return;
    var bar = where.bar % n;
    tr.bars[bar].forEach(function (e) {
      var len = e.held.length ? e.held[0][1] - e.t + (e.held[0][0] > bar ? 1 : 0) : e.d;
      if (t >= e.t && t < e.t + len) out.push([e.start, e.end]);
    });
    tr.bars.forEach(function (b) {
      b.forEach(function (e) {
        e.held.forEach(function (h) {
          if (h[0] === bar && t >= h[1] && t < h[1] + h[2]) out.push([h[3], h[4]]);
        });
      });
    });
  });
  return out;
}

// ---------------------------------------------------------------- the instruments: every sound is worked out here, there are no recordings

var RATE = 44100,
  TAU = Math.PI * 2;
var seed = 1;
function hiss() {
  seed = (Math.imul(seed, 1103515245) + 12345) | 0;
  return seed / 2147483648;
}
function hertz(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}
function room(sec) {
  return new Float32Array(Math.max(1, Math.ceil(sec * RATE)));
}
function sine(out, freq, amp, fall, from) {
  // a sine that dies away; fall: seconds until it is 1/1000 as loud, or 0 to stay
  var w = (TAU * freq) / RATE;
  if (freq > RATE * 0.45) return;
  var c = 2 * Math.cos(w),
    y1 = 0,
    y2 = -Math.sin(w),
    g = amp,
    k = fall ? Math.pow(0.001, 1 / (fall * RATE)) : 1,
    y,
    n = fall ? Math.min(out.length, Math.ceil((from || 0) + fall * RATE)) : out.length;
  for (var i = from || 0; i < n; i++) {
    y = c * y1 - y2;
    y2 = y1;
    y1 = y;
    out[i] += y * g;
    g *= k;
  }
}
function fade(out, attack, len, release) {
  // in and out, without clicks
  var a = Math.max(1, attack * RATE),
    r = Math.max(1, release * RATE),
    e = Math.min(out.length, Math.max(0, len * RATE)),
    i;
  for (i = 0; i < a && i < out.length; i++) out[i] *= i / a;
  for (i = Math.floor(e); i < out.length; i++) {
    var x = 1 - (i - e) / r;
    out[i] *= x > 0 ? x * x : 0;
  }
  return out;
}
function saws(out, freq, voices, spread, amp, width) {
  // several saw waves (or pulses) a little out of tune, smoothed so they do not whistle
  for (var v = 0; v < voices; v++) {
    var dt = (freq * Math.pow(2, (spread * (voices > 1 ? v / (voices - 1) - 0.5 : 0)) / 12)) / RATE,
      p = (v * 0.377 + 0.1) % 1,
      a = amp / Math.sqrt(voices),
      i,
      x,
      s,
      q;
    for (i = 0; i < out.length; i++) {
      s = 2 * p - 1;
      if (p < dt) {
        x = p / dt;
        s -= x + x - x * x - 1;
      } else if (p > 1 - dt) {
        x = (p - 1) / dt;
        s -= x * x + x + x + 1;
      }
      if (width) {
        q = p + width;
        if (q >= 1) q -= 1;
        x = 2 * q - 1;
        if (q < dt) {
          var z = q / dt;
          x -= z + z - z * z - 1;
        } else if (q > 1 - dt) {
          z = (q - 1) / dt;
          x -= z * z + z + z + 1;
        }
        s -= x;
      }
      out[i] += s * a;
      p += dt;
      if (p >= 1) p -= 1;
    }
  }
}
function low(out, from, to, time, q) {
  // a low-pass filter that closes from one pitch to another
  var a = 0,
    b = 0,
    k = Math.pow(0.001, 1 / (Math.max(0.01, time) * RATE)),
    g = 1,
    damp = 1 / (q || 0.8),
    f = 0,
    i,
    h;
  for (i = 0; i < out.length; i++) {
    if (!(i & 15)) {
      f = 2 * Math.sin(Math.PI * Math.min(0.16, (to + (from - to) * g) / RATE));
      g *= Math.pow(k, 16);
    }
    b += f * a;
    h = out[i] - b - damp * a;
    a += f * h;
    out[i] = b;
  }
}
function high(out, cut) {
  var k = Math.exp((-TAU * cut) / RATE),
    l = 0,
    i;
  for (i = 0; i < out.length; i++) {
    l = out[i] * (1 - k) + l * k;
    out[i] -= l;
  }
}
function noise(out, amp, fall, from) {
  var g = amp,
    k = Math.pow(0.001, 1 / (fall * RATE));
  for (var i = from || 0; i < out.length; i++) {
    out[i] += hiss() * g;
    g *= k;
  }
}

var PLAY = {
  piano: function (f, len) {
    var fall = Math.max(0.9, 7 - (Math.log(f / 55) / Math.LN2) * 1.1),
      o = room(Math.min(len + 0.35, fall)),
      n,
      amps = [1, 0.55, 0.32, 0.2, 0.11, 0.07, 0.04];
    for (n = 1; n < 8; n++)
      sine(
        o,
        f * n * Math.sqrt(1 + 0.0004 * n * n),
        0.36 * amps[n - 1] * (f > 700 ? Math.pow(0.8, n) * 1.2 : 1),
        fall / (0.6 + 0.4 * n)
      );
    noise(o, 0.03, 0.03);
    return fade(o, 0.003, len, 0.3);
  },
  organ: function (f, len) {
    var o = room(len + 0.08);
    [
      [0.5, 0.5],
      [1, 1],
      [2, 0.6],
      [3, 0.35],
      [4, 0.25],
      [6, 0.1],
      [8, 0.1],
    ].forEach(function (p) {
      sine(o, f * p[0], 0.13 * p[1], 0);
    });
    return fade(o, 0.012, len, 0.07);
  },
  bass: function (f, len) {
    var o = room(len + 0.12);
    saws(o, f, 2, 0.08, 0.5);
    low(o, 1400, 260, 0.5, 1.1);
    sine(o, f, 0.4, 0);
    return fade(o, 0.005, len, 0.1);
  },
  lead: function (f, len) {
    var o = room(len + 0.15);
    saws(o, f, 3, 0.14, 0.24, 0.5);
    low(o, Math.min(6500, f * 9), Math.min(4200, f * 4 + 500), 0.6, 0.9);
    return fade(o, 0.008, len, 0.13);
  },
  chip: function (f, len) {
    var o = room(len + 0.03);
    saws(o, f, 1, 0, 0.17, 0.25);
    return fade(o, 0.002, len, 0.025);
  },
  pad: function (f, len) {
    var o = room(len + 0.9);
    saws(o, f, 3, 0.2, 0.24);
    low(o, 500, 1500, 2.5, 0.7);
    return fade(o, Math.min(0.45, len * 0.6), len, 0.85);
  },
  strings: function (f, len) {
    var o = room(len + 0.45);
    saws(o, f, 4, 0.18, 0.24);
    low(o, 1200, 3000, 0.8, 0.6);
    high(o, 160);
    return fade(o, Math.min(0.14, len * 0.5), len, 0.42);
  },
  flute: function (f, len) {
    var o = room(len + 0.12),
      p = 0,
      i,
      w = TAU / RATE;
    for (i = 0; i < o.length; i++) {
      var t = i / RATE,
        v = 1 + 0.004 * Math.sin(w * 5.2 * i) * Math.min(1, t * 2.5);
      p += f * v * w;
      o[i] = 0.3 * Math.sin(p) + 0.05 * Math.sin(2 * p) + 0.018 * Math.sin(3 * p) + hiss() * 0.008;
    }
    noise(o, 0.045, 0.08);
    return fade(o, 0.045, len, 0.11);
  },
  bell: function (f) {
    var o = room(Math.max(1.2, 3 - f / 900)),
      s = o.length / RATE;
    [
      [1, 1, 1],
      [2, 0.5, 0.75],
      [2.76, 0.42, 0.5],
      [5.4, 0.22, 0.28],
      [8.93, 0.1, 0.14],
    ].forEach(function (p) {
      sine(o, f * p[0], 0.24 * p[1], s * p[2]);
    });
    return fade(o, 0.002, s - 0.05, 0.05);
  },
  pluck: function (f, len) {
    var o = room(Math.min(len + 0.6, 3.5)),
      size = RATE / f,
      n = Math.floor(size - 0.5),
      frac = size - 0.5 - n,
      line = new Float32Array(n + 1),
      i,
      y,
      prev = 0,
      last = 0,
      keep = Math.pow(0.001, 1 / (f * Math.max(0.8, 4.5 - f / 300)));
    for (i = 0; i <= n; i++) {
      last = 0.45 * last + 0.55 * hiss();
      line[i] = last;
    }
    var at = 0,
      was = 0;
    for (i = 0; i < o.length; i++) {
      y = line[at];
      var v = y * (1 - frac) + was * frac;
      was = y;
      line[at] = (v + prev) * 0.5 * keep;
      prev = v;
      o[i] = v * 0.62;
      if (++at >= n) at = 0;
    }
    high(o, 50);
    return fade(o, 0.001, len, 0.5);
  },
};
var HIT = {
  kick: function () {
    var o = room(0.42),
      p = 0,
      i;
    for (i = 0; i < o.length; i++) {
      var t = i / RATE;
      p += (TAU * (46 + 130 * Math.exp(-t * 32))) / RATE;
      o[i] = 0.95 * Math.sin(p) * Math.exp(-t * 9);
    }
    noise(o, 0.12, 0.012);
    return fade(o, 0.001, 0.36, 0.06);
  },
  snare: function () {
    var o = room(0.3),
      b = room(0.3);
    noise(b, 0.5, 0.2);
    high(b, 1300);
    for (var i = 0; i < o.length; i++) o[i] = b[i];
    sine(o, 186, 0.42, 0.14);
    sine(o, 331, 0.2, 0.09);
    return fade(o, 0.001, 0.25, 0.05);
  },
  hat: function () {
    var o = room(0.09);
    noise(o, 0.34, 0.06);
    high(o, 7000);
    high(o, 5000);
    return fade(o, 0.001, 0.07, 0.02);
  },
  open: function () {
    var o = room(0.5);
    noise(o, 0.3, 0.42);
    high(o, 6500);
    high(o, 5000);
    return fade(o, 0.001, 0.4, 0.1);
  },
  clap: function () {
    var o = room(0.3);
    [0, 0.011, 0.023].forEach(function (t) {
      noise(o, 0.26, 0.03, Math.floor(t * RATE));
    });
    noise(o, 0.26, 0.2, Math.floor(0.03 * RATE));
    high(o, 900);
    low(o, 3800, 3800, 1, 0.9);
    return fade(o, 0.001, 0.25, 0.05);
  },
  tom: function () {
    var o = room(0.45),
      p = 0,
      i;
    for (i = 0; i < o.length; i++) {
      var t = i / RATE;
      p += (TAU * (98 + 70 * Math.exp(-t * 18))) / RATE;
      o[i] = 0.7 * Math.sin(p) * Math.exp(-t * 9);
    }
    return fade(o, 0.001, 0.38, 0.07);
  },
  rim: function () {
    var o = room(0.07);
    sine(o, 1720, 0.4, 0.035);
    sine(o, 820, 0.3, 0.03);
    return fade(o, 0.0005, 0.05, 0.02);
  },
  shaker: function () {
    var o = room(0.11);
    noise(o, 0.28, 0.12);
    high(o, 5200);
    return fade(o, 0.022, 0.08, 0.03);
  },
  crash: function () {
    var o = room(1.8),
      i;
    noise(o, 0.34, 1.7);
    high(o, 3500);
    [3170, 4210, 5480, 6930].forEach(function (f) {
      sine(o, f, 0.02, 1.1);
    });
    return fade(o, 0.002, 1.5, 0.3);
  },
};
var WET = {
  piano: 0.2,
  organ: 0.18,
  bass: 0.02,
  lead: 0.2,
  chip: 0.06,
  pad: 0.35,
  strings: 0.35,
  flute: 0.35,
  bell: 0.4,
  pluck: 0.22,
  drums: 0.07,
};
var LEVEL = {
  piano: 1,
  organ: 0.8,
  bass: 0.62,
  lead: 0.62,
  chip: 0.7,
  pad: 0.55,
  strings: 0.6,
  flute: 0.8,
  bell: 0.75,
  pluck: 0.95,
  drums: 0.8,
};

var kept = {},
  keptOrder = [],
  keptSize = 0; // notes that were worked out already
function voice(e) {
  var key = e.drum || e.sound + ' ' + e.note + ' ' + Math.round(e.len * 100),
    v = kept[key];
  if (v) return v;
  seed = 7;
  v = e.drum ? HIT[e.drum]() : PLAY[e.sound](hertz(e.note), Math.max(0.03, Math.round(e.len * 100) / 100));
  kept[key] = v;
  keptOrder.push(key);
  keptSize += v.length;
  while (keptSize > 12e6 && keptOrder.length > 1) {
    var k = keptOrder.shift();
    keptSize -= kept[k].length;
    delete kept[k];
  }
  return v;
}
function mix(out, v, from, gain) {
  var n = Math.min(v.length, out.length - from);
  for (var i = 0; i < n; i++) out[from + i] += v[i] * gain;
}

// The sound of a bar, a small job at a time. Notes that ring on past its end are kept: the next bar plays over them.
function renderJobs(events, sec, volume, done) {
  var end = sec,
    jobs = [],
    L,
    R,
    S,
    extra = 0;
  events.forEach(function (e) {
    e.copies = [[0, 1]];
    if (e.echo) e.copies.push([(sec / 4) * 0.75, 0.45], [(sec / 4) * 1.5, 0.22], [(sec / 4) * 2.25, 0.1]);
  });
  jobs.push(function () {});
  events.forEach(function (e) {
    jobs.push(function () {
      var v = voice(e);
      e.v = v;
      end = Math.max(end, e.at + e.copies[e.copies.length - 1][0] + v.length / RATE);
    });
  });
  jobs.push(function () {
    var n = Math.ceil((end + 1.6) * RATE);
    L = new Float32Array(n);
    R = new Float32Array(n);
    S = new Float32Array(n >> 1);
  });
  events.forEach(function (e) {
    jobs.push(function () {
      e.copies.forEach(function (c, k) {
        var at = Math.round((e.at + c[0]) * RATE),
          g = e.vel * c[1] * LEVEL[e.sound] * 0.6 * volume,
          pan = e.pan + (k ? (k % 2 ? 0.35 : -0.35) : 0),
          w = g * WET[e.sound],
          v = e.v,
          h = at >> 1,
          i,
          n;
        mix(L, v, at, g * Math.min(1, 1 - pan));
        mix(R, v, at, g * Math.min(1, 1 + pan));
        n = Math.min(v.length >> 1, S.length - h);
        for (i = 0; i < n; i++) S[h + i] += v[i * 2] * w;
      });
      e.v = null;
    });
  });
  var wets = [new Float32Array(1), new Float32Array(1)];
  [
    [1116, 1277, 1422, 1617],
    [1139, 1300, 1445, 1640],
  ].forEach(function (sizes, side) {
    sizes.forEach(function (size, k) {
      jobs.push(function () {
        // the room: echoes of echoes, at half speed
        size = (size * 0.72) | 0;
        var line = new Float32Array(size),
          p = 0,
          damp = 0,
          i,
          y,
          o = wets[side].length > 1 ? wets[side] : (wets[side] = new Float32Array(S.length));
        for (i = 0; i < S.length; i++) {
          y = line[p];
          damp = y * 0.72 + damp * 0.28;
          line[p] = S[i] + damp * 0.77;
          if (++p >= size) p = 0;
          o[i] += y * 0.5;
        }
      });
    });
    [225, 556].forEach(function (size) {
      jobs.push(function () {
        size = ((size + side * 23) * 0.5) | 0;
        var line = new Float32Array(size),
          p = 0,
          o = wets[side],
          i,
          y;
        for (i = 0; i < o.length; i++) {
          y = line[p];
          line[p] = o[i] + y * 0.5;
          o[i] = y - o[i] * 0.5;
          if (++p >= size) p = 0;
        }
      });
    });
    jobs.push(function () {
      var o = wets[side],
        D = side ? R : L,
        i;
      for (i = 0; i + 1 < o.length; i++) {
        D[2 * i] += o[i];
        D[2 * i + 1] += (o[i] + o[i + 1]) * 0.5;
      }
    });
  });
  jobs.push(function () {
    var n = L.length,
      need = Math.ceil(sec * RATE);
    while (n > need && Math.abs(L[n - 1]) < 2e-4 && Math.abs(R[n - 1]) < 2e-4) n--;
    var f = Math.min(400, n - need);
    for (var i = 0; i < f; i++) {
      L[n - 1 - i] *= i / f;
      R[n - 1 - i] *= i / f;
    }
    done(L.subarray(0, n), R.subarray(0, n));
  });
  return jobs;
}
function soft(x) {
  var a = x < 0 ? -x : x;
  if (a > 0.7) {
    a = 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28);
    return x < 0 ? -a : a;
  }
  return x;
} // loud places bend instead of breaking

// ---------------------------------------------------------------- sound files, as text, because that is what a plugin can send

var PAIRS = (function () {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',
    p = [],
    i;
  for (i = 0; i < 4096; i++) p.push(A[i >> 6] + A[i & 63]);
  return p;
})();
function base64(bytes, from, to) {
  var s = '',
    i,
    v;
  for (i = from; i + 2 < to; i += 3) {
    v = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    s += PAIRS[v >> 12] + PAIRS[v & 4095];
  }
  if (to - i === 1) s += PAIRS[bytes[i] << 4] + '==';
  else if (to - i === 2)
    s += PAIRS[(bytes[i] << 4) | (bytes[i + 1] >> 4)] + PAIRS[(bytes[i + 1] & 15) << 8].charAt(0) + '=';
  return s;
}
function header(frames) {
  var b = new Uint8Array(44),
    d = new DataView(b.buffer),
    n = frames * 4;
  'RIFF    WAVEfmt '.split('').forEach(function (c, i) {
    b[i] = c.charCodeAt(0);
  });
  'data'.split('').forEach(function (c, i) {
    b[36 + i] = c.charCodeAt(0);
  });
  d.setUint32(4, 36 + n, true);
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true);
  d.setUint16(22, 2, true);
  d.setUint32(24, RATE, true);
  d.setUint32(28, RATE * 4, true);
  d.setUint16(32, 4, true);
  d.setUint16(34, 16, true);
  d.setUint32(40, n, true);
  return b;
}
function pcm(L, R, head) {
  var h = head ? 44 : 0,
    b = new Uint8Array(h + L.length * 4),
    i,
    v,
    p = h;
  if (head) b.set(header(L.length));
  for (i = 0; i < L.length; i++) {
    v = Math.round(soft(L[i]) * 32767);
    b[p++] = v & 255;
    b[p++] = (v >> 8) & 255;
    v = Math.round(soft(R[i]) * 32767);
    b[p++] = v & 255;
    b[p++] = (v >> 8) & 255;
  }
  return b;
}

var PLAYER = String.raw`
// The player: a small program that the plugin starts with macOS's own osascript. It starts each bar at an exact time, so bars join without a gap.
// It stops by itself when told to, when Notepad4Mac quits, or when nothing has been heard from the plugin for a while. Then it removes its own folder.
ObjC.import('AVFoundation'); ObjC.bindFunction('getppid', ['int', []]);
function run(argv) {
  var dir = argv[0], asked = argv[1] === 'log', made = {}, live = [], beat = Date.now(), log = [], parent = $.getppid(), c, raw;
  function nap(s) { $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s)); }
  while (Date.now() - beat < 20000 && $.getppid() === parent) {
    raw = $.NSString.stringWithContentsOfFileEncodingError(dir + '/play.json', 4, null); c = null;
    try { c = JSON.parse(ObjC.unwrap(raw)); } catch (e) {}
    if (c) {
      beat = Math.max(beat, c.beat); if (c.stop) break;
      c.queue.forEach(function (q) {
        if (made[q.id]) return; made[q.id] = 1;
        var p = $.AVAudioPlayer.alloc.initWithContentsOfURLError($.NSURL.fileURLWithPath(dir + '/' + q.file), null); if (!p || p.isNil()) return;
        p.prepareToPlay; var early = q.at - Date.now();
        if (early > 0) p.playAtTime(p.deviceCurrentTime + (q.at - Date.now()) / 1000); else { p.currentTime = -early / 1000; p.play; }
        live.push({ p: p, at: q.at, id: q.id, end: q.at + p.duration * 1000 + 500 });
      });
    }
    var now = Date.now();
    if (asked) live.forEach(function (l) { if (!l.seen && now > l.at + 150 && l.p.playing) { l.seen = 1; log.push(l.id + ' ' + (l.p.currentTime * 1000 - (Date.now() - l.at)).toFixed(1)); } });
    live = live.filter(function (l) { return now < l.end; });
    nap(0.06);
  }
  for (var v = 9; v >= 0; v--) { live.forEach(function (l) { l.p.volume = v / 10; }); nap(0.012); }       // no click at the end
  live.forEach(function (l) { l.p.stop; });
  if (/\/songsheet-[a-z0-9]+$/.test(dir)) $.NSFileManager.defaultManager.removeItemAtPathError(dir, null);
  return log.join('\n');
}
`;

// ---------------------------------------------------------------- songs to start from, all written for Songsheet

var SONGS = [
  {
    name: 'First Steps',
    about: 'Four bars that explain everything',
    text: [
      '# First Steps',
      '# Press Cmd+Return to play and to stop. Change anything while it plays: it joins in at the next bar.',
      '',
      'tempo 92',
      '',
      '// The words between two | marks share one bar. Four words are four beats.',
      'drums: kick hat snare hat | kick hat snare [hat hat]',
      '',
      '// C4 is a note. Am is a chord. A dash holds the sound and a dot is silence.',
      'piano: Am | F | C | G',
      'bass: A2 - . A2 | F2 - . F2 | C2 - . C2 | G2 - . B2',
      '',
      '// Square brackets squeeze several words into one step. Try taking "echo" away.',
      'bell quiet echo: E5 . [D5 C5] . | A4 - C5 . | G4 . [C5 D5] E5 | D5 - - .',
    ],
  },
  {
    name: 'Night Train',
    about: 'A song with parts, a train beat and a swing',
    text: [
      '# Night Train',
      '',
      'tempo 112',
      'swing 35',
      'play: station, tracks x2, bridge, tracks x2, station',
      '',
      '[station]',
      'pad: Dm9 | - | Bbmaj7 | -',
      'shaker quiet: x*4 x*4 x*4 x*4',
      'pluck echo: D4 . A4 . | [F4 E4] . C4 . | D4 . Bb4 . | [A4 G4] . F4 .',
      '',
      '[tracks]',
      'drums: kick [hat hat] snare [hat hat] | kick [hat kick] snare [hat open]',
      'shaker quiet: x*4 x*4 x*4 x*4',
      'bass: [D2 .] [D2 D3] [A2 .] [C3 A2] | [D2 .] [D2 D3] [F2 .] [G2 A2] | [Bb1 .] [Bb1 Bb2] [F2 .] [A2 F2] | [C2 .] [C2 C3] [G2 .] [Bb2 C3]',
      'organ quiet: . Dm7 . Dm7 | . Dm7 . Dm7 | . Bbmaj7 . Bbmaj7 | . C7 . C7',
      'lead quiet echo: D4 - [F4 G4] A4 | - . [C5 A4] G4 | F4 - [D4 F4] Bb4 | - . [A4 G4] E4',
      '',
      '[bridge]',
      'drums: kick . rim . | kick . rim [tom tom]',
      'bass: G2 - - - | A2 - - - | Bb2 - - - | A2 - - C3',
      'strings: Gm | Am | Bbmaj7 | A7',
      'flute echo: D5 - C5 Bb4 | A4 - - E4 | F4 - G4 A4 | C#5 - - -',
    ],
  },
  {
    name: 'Small Planet',
    about: 'A waltz for a quiet evening',
    text: [
      '# Small Planet',
      '',
      'tempo 84',
      'beats 3',
      '',
      'piano arp: Cmaj7 | Am7 | Fmaj7 | G | Cmaj7 | Em7 | Fmaj7 | Gsus4',
      'strings quiet: C | Am | F | G | C | Em | F | G',
      'bass quiet: C2 - - | A1 - - | F2 - - | G2 - - | C2 - - | E2 - - | F2 - - | G2 - -',
      'bell quiet echo: G5 - E5 | - - . | A5 - C6 | B5 - - | G5 - E5 | D5 - B4 | C5 - - | - - .',
      'rim quiet: . x x',
    ],
  },
  {
    name: 'Level One',
    about: 'An old game console, all square waves',
    text: [
      '# Level One',
      '',
      'tempo 150',
      'play: run x2, cave, run',
      '',
      '[run]',
      'kick: x...x...x...x.x.',
      'snare: ....x.......x...',
      'hat quiet: x.x.x.x.x.x.x.x.',
      'chip: [E5 E5] [. E5] [. C5] E5 | [G5 .] . [G4 .] . | [A4 C5] [E5 .] [D5 C5] [A4 .] | [B4 D5] [G5 .] [F#5 D5] [B4 .]',
      'chip quiet arp fast: C | G | Am | G',
      'bass short: C3*2 G2*2 C3*2 G2*2 | G2*2 D3*2 G2*2 D3*2 | A2*2 E2*2 A2*2 E2*2 | G2*2 D3*2 G2*2 B2*2',
      '',
      '[cave]',
      'kick: x.....x.x.......',
      'rim quiet: ....x..x....x...',
      'chip low arp: Em | C | Am | B7',
      'chip quiet high echo: [B4 .] [E5 .] . . | [C5 .] [G4 .] . . | [A4 .] [C5 .] [E5 .] . | D#5 - . .',
      'bass short: E2*4 | C3*4 | A2*4 | B2*4',
    ],
  },
];

// ---------------------------------------------------------------- playing

var playing = false,
  starting = false,
  song = null,
  home = null,
  folder = '',
  files = {},
  queue = [],
  tick = 0,
  nextAt = 0,
  wrote = 0,
  busy = false,
  turn = 0,
  ids = 0,
  message = '',
  saving = '';
var ahead = 1500,
  took = 0; // how long before it is needed the next bar is made, in milliseconds: longer on a slow Mac

function runJobs(jobs, mine) {
  // a few at a time, so the lights keep up
  return new Promise(function (resolve) {
    (function go() {
      var t = Date.now();
      while (jobs.length && Date.now() - t < 25) jobs.shift()();
      if (jobs.length && (mine === undefined || mine === turn)) setTimeout(go, 1);
      else resolve(!jobs.length);
    })();
  });
}
function send(path, text) {
  return n4m.process.run('/usr/bin/tee', [path], { stdin: text }).then(function (r) {
    if (r.code) throw new Error(r.stderr || 'The sound could not be written.');
  });
}
async function sendBytes(path, bytes) {
  var parts = [],
    jobs = [],
    i;
  for (i = 0; i < bytes.length; i += 150000)
    (function (i) {
      jobs.push(function () {
        parts.push(base64(bytes, i, Math.min(bytes.length, i + 150000)));
      });
    })(i);
  await runJobs(jobs);
  var r = await n4m.process.run('/usr/bin/base64', ['-D', '-o', path], { stdin: parts.join('') });
  if (r.code) throw new Error(r.stderr || 'The sound could not be written.');
}
async function makeBar(s, where, mine) {
  // the sound file of one bar; the same bar is only made once
  var events = barEvents(s, where),
    sec = barSeconds(s),
    key = JSON.stringify([events, sec, s.volume]),
    L = null,
    R = null;
  if (has(files, key)) return files[key];
  var began = Date.now();
  if (
    !(await runJobs(
      renderJobs(events, sec, s.volume / 100, function (l, r) {
        L = l;
        R = r;
      }),
      mine
    ))
  )
    return null;
  var name = 'bar' + ++ids + '.wav';
  await sendBytes(folder + '/' + name, pcm(L, R, true));
  files[key] = name;
  took = Math.max(Date.now() - began, took * 0.7);
  ahead = Math.max(1300, Math.min(6000, took * 1.5 + 400));
  return name;
}
async function tell(stop) {
  wrote = Date.now();
  await send(
    folder + '/play.json',
    JSON.stringify({
      beat: Date.now(),
      stop: !!stop,
      queue: queue.slice(-12).map(function (q) {
        return { id: q.id, file: q.file, at: q.at };
      }),
    })
  );
}

async function play() {
  if (playing || starting) return;
  var d = n4m.documents.current();
  if (!d || d.large) return;
  song = read(d.text);
  home = d.id;
  paintNow();
  if (!song.events) {
    message = song.problems.length
      ? 'Nothing here can be played yet.'
      : 'This page has no music on it yet. Pick a song below to start from.';
    if (!panel) openPanel();
    return panelNow();
  }
  starting = true;
  message = 'Getting ready...';
  files = {};
  queue = [];
  tick = 0;
  var mine = ++turn;
  openPanel();
  panelNow();
  try {
    var r = await n4m.process.run('/usr/bin/getconf', ['DARWIN_USER_TEMP_DIR']);
    if (r.code || !/^\//.test(r.stdout)) throw new Error('There is no place for the sound files.');
    folder =
      r.stdout.trim().replace(/\/$/, '') +
      '/songsheet-' +
      Date.now().toString(36) +
      Math.floor(Math.random() * 1e6).toString(36);
    r = await n4m.process.run('/bin/mkdir', ['-m', '700', folder]);
    if (r.code) throw new Error(r.stderr);
    if (mine !== turn) return;
    await tell();
    var place = folder;
    n4m.process.run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', PLAYER, place], { timeout: 86400 }).then(
      function (r) {
        if (playing && place === folder) {
          halt();
          message = r.code ? 'The player stopped: ' + (r.stderr || '').slice(0, 200) : 'The player stopped.';
          panelNow();
        }
      },
      function (e) {
        if (place === folder) {
          halt();
          message = 'The player could not start. ' + e.message;
          panelNow();
        }
      }
    );
    var first = await makeBar(song, song.bars[0], mine);
    if (mine !== turn) return;
    playing = true;
    starting = false;
    message = '';
    nextAt = Date.now() + 450;
    await add(first, song.bars[0], song);
    feed();
    lights();
    panelNow();
  } catch (e) {
    if (mine === turn) {
      halt();
      message = 'Could not play. ' + ((e && e.message) || '');
      panelNow();
    }
  }
}
async function add(file, where, s) {
  var len = barSeconds(s) * 1000;
  queue.push({ id: 'q' + ++ids, file: file, at: nextAt, len: len, where: where, song: s, n: tick });
  if (queue.length > 40) queue.shift();
  nextAt += len;
  tick++;
  await tell();
}
async function feed() {
  // keeps the queue filled
  if (!playing || busy) return;
  busy = true;
  var mine = turn;
  try {
    while (playing && mine === turn && nextAt - Date.now() < ahead && song.bars.length) {
      if (nextAt < Date.now() - 50) nextAt = Date.now() + 250; // the Mac was asleep or very busy: carry on from here
      var s = song,
        where = s.bars[tick % s.bars.length],
        file = await makeBar(s, where, mine);
      if (!file || mine !== turn) break;
      await add(file, where, s);
    }
    if (playing && mine === turn && Date.now() - wrote > 4000) await tell();
    for (var k = 0; k < 6 && song.bars.length && playing && mine === turn && nextAt - Date.now() > ahead; k++) {
      await makeBar(song, song.bars[(tick + k) % song.bars.length], mine);
    } // get the bars after that ready while there is time
  } catch (e) {
    if (mine === turn) {
      stop();
      message = 'The music stopped. ' + ((e && e.message) || '');
      panelNow();
    }
  }
  busy = false;
  if (playing) setTimeout(feed, 120);
}
function halt() {
  playing = starting = false;
  turn++;
  busy = false;
  now = null;
  showLit([]);
}
function stop() {
  var was = playing || starting,
    place = folder;
  halt();
  if (was && place) {
    queue = [];
    tell(true).catch(function () {});
  }
  message = '';
  panelNow();
}
function toggle() {
  if (playing || starting) stop();
  else {
    if (!isSong(n4m.documents.current())) {
      var d = n4m.documents.current();
      if (!d || d.large || !read(d.text).events) {
        openPanel();
        message = 'This page has no music on it yet. Pick a song below to start from.';
        return panelNow();
      }
    }
    play();
  }
}

// ---------------------------------------------------------------- the lights: what sounds now is lit on the page

var now = null,
  litWas = '';
function here() {
  var d = n4m.documents.current();
  return d && !d.large && d.id === home ? d : null;
}
function showLit(ranges) {
  var k = JSON.stringify(ranges);
  if (k === litWas) return;
  litWas = k;
  n4m.editor.decorate('now', ranges, { background: '#ffd34d', foreground: '#1b1b1b' });
}
function lights() {
  if (!playing) return;
  var t = Date.now(),
    q = null,
    i;
  for (i = queue.length - 1; i >= 0; i--)
    if (queue[i].at <= t) {
      q = queue[i];
      break;
    }
  if (q) {
    var where = q.song === song ? q.where : song.bars.length ? song.bars[q.n % song.bars.length] : null,
      k = where ? where.section + ':' + where.bar : '';
    var part = q.song.sections[q.where.section],
      label = (part.name ? part.name + ', ' : '') + 'bar ' + (q.where.bar + 1) + ' of ' + part.length;
    if (!now || now.label !== label) {
      now = { label: label };
      panelNow();
    }
    if (here() && !stale) showLit(where ? spans(lit(song, where, unswing(song, (t - q.at) / q.len))) : []);
    else litWas = '';
  }
  setTimeout(lights, 45);
}
function unswing(s, t) {
  if (!s.swing) return t;
  var x = t * s.beats,
    b = Math.floor(x),
    p = x - b,
    mid = 0.5 + s.swing / 600;
  return (b + (p < mid ? (p / mid) * 0.5 : 0.5 + ((p - mid) / (1 - mid)) * 0.5)) / s.beats;
}
function spans(list) {
  var seen = {};
  return list
    .filter(function (r) {
      var k = r[0] + ',' + r[1];
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    })
    .sort(function (a, b) {
      return a[0] - b[0];
    });
}

// ---------------------------------------------------------------- the colours of a song

var INK = {
    word: '#2f7fd0',
    drum: '#c2611f',
    note: '#2a8a5f',
    chord: '#8a63d2',
    section: '#c0392f',
    rest: '#858585',
    comment: '#808080',
  },
  painted = {},
  stale = false,
  waiting = 0;
function isSong(d) {
  return !!d && !d.large && (d.language === 'song' || d.id === home);
}
function paintNow() {
  var d = n4m.documents.current();
  stale = false;
  if (!isSong(d)) return;
  if (d.id !== home && !playing && !starting) home = d.id;
  if (d.id !== home) return paint(read(d.text));
  song = read(d.text);
  paint(song);
  panelNow();
}
function paint(s) {
  Object.keys(INK).forEach(function (k) {
    n4m.editor.decorate(
      k,
      spans(
        s.marks
          .filter(function (m) {
            return m[0] === k;
          })
          .map(function (m) {
            return [m[1], m[2]];
          })
      ),
      { foreground: INK[k] }
    );
  });
  n4m.editor.decorate(
    'problem',
    spans(
      s.problems.map(function (p) {
        return [p.start, p.end];
      })
    ),
    { underline: '#e5484d' }
  );
  litWas = '';
}
function changed() {
  var d = n4m.documents.current();
  if (!isSong(d)) return;
  stale = true;
  var n = ++waiting;
  setTimeout(function () {
    if (n === waiting) paintNow();
  }, 120);
}

// ---------------------------------------------------------------- the panel

var panel = null,
  lastView = '';
function lineOf(text, at) {
  return text.slice(0, at).split('\n').length;
}
function view() {
  var kids = [],
    d = here(),
    p = song ? song.problems : [];
  function text(style, t) {
    kids.push({ type: 'text', style: style, text: t });
  }
  kids.push({
    type: 'stack',
    axis: 'horizontal',
    spacing: 4,
    children: [
      { type: 'button', id: 'play', title: playing || starting ? 'Stop' : 'Play' },
      { type: 'button', id: 'save', title: 'Save as Sound File...' },
    ],
  });
  if (saving) text('body', saving);
  if (message) text('body', message);
  if (playing && now) text('bold', now.label);
  else if (song && song.events && !message) text('dim', length(song));
  if (p.length && d) {
    text('bold', p.length === 1 ? 'One thing to fix' : p.length + ' things to fix');
    p.slice(0, 4).forEach(function (x) {
      text('body', 'Line ' + lineOf(d.text, x.start) + ': ' + x.text);
    });
    kids.push({ type: 'button', id: 'fix', title: 'Show the First One' });
  }
  kids.push({
    type: 'tabs',
    id: 'tabs',
    tabs: [
      {
        id: 'how',
        title: 'How To',
        view: {
          type: 'scroll',
          child: {
            type: 'stack',
            axis: 'vertical',
            spacing: 5,
            children: HOW.map(function (h) {
              return { type: 'text', style: h[0], text: h[1] };
            }),
          },
        },
      },
      {
        id: 'sounds',
        title: 'Sounds',
        view: {
          type: 'scroll',
          child: {
            type: 'list',
            id: 'sounds',
            rows: Object.keys(SOUNDS)
              .filter(function (s) {
                return s !== 'drums';
              })
              .map(function (s) {
                return { id: s, title: s, subtitle: SOUNDS[s] };
              })
              .concat(
                Object.keys(DRUMS).map(function (s) {
                  return { id: s, title: s, subtitle: 'Drum' };
                })
              ),
          },
        },
      },
      {
        id: 'songs',
        title: 'Songs',
        view: {
          type: 'scroll',
          child: {
            type: 'list',
            id: 'songs',
            rows: SONGS.map(function (s, i) {
              return { id: String(i), title: s.name, subtitle: s.about };
            }),
          },
        },
      },
    ],
  });
  return { type: 'stack', axis: 'vertical', spacing: 6, children: kids };
}
var HOW = [
  ['mono', 'drums: kick hat snare hat'],
  [
    'dim',
    'A line is a sound, a colon, and what it plays. The words share one bar equally, so four words are four beats.',
  ],
  ['mono', 'piano: C4 E4 | G4 -'],
  ['dim', '| starts the next bar. A dash holds the sound. A dot is silence.'],
  ['mono', 'pad: Am | F | Cmaj7 | G7'],
  ['dim', 'Chords: C, Cm, C7, Cmaj7, Cm7, Csus4, Cdim, Cadd9 and more. Notes have a number: C1 is low, C6 is high.'],
  ['mono', 'hat: x x [x x x] x*4'],
  [
    'dim',
    '[ ] squeezes words into one step. *4 plays a step four times. kick+crash plays both at once. An ! at the end is louder. % repeats the bar before.',
  ],
  ['mono', 'kick: x...x...x...x...'],
  ['dim', 'A drum by itself can be written as a grid.'],
  ['mono', 'bell quiet left echo: C5'],
  ['dim', 'Words that change a sound: ' + Object.keys(WORDS).join(', ') + '.'],
  ['mono', 'tempo 120   swing 30   beats 3   volume 80'],
  ['dim', 'Each on a line of its own.'],
  ['mono', '[verse]\n[chorus]\nplay: verse x2, chorus'],
  [
    'dim',
    'A name in brackets starts a part. The play line puts the parts in order. Lines above the first part play all the time.',
  ],
  ['mono', '# or // for notes to yourself'],
  ['dim', 'Put # before a line to silence it.'],
];
function length(s) {
  var sec = Math.round(s.bars.length * barSeconds(s));
  return (
    s.bars.length +
    (s.bars.length === 1 ? ' bar, ' : ' bars, ') +
    (sec < 60 ? sec + ' seconds' : Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2))
  );
}
function openPanel() {
  if (panel) return;
  lastView = '';
  panel = n4m.ui.panel({
    id: 'song',
    region: 'right',
    title: 'Songsheet',
    view: view(),
    onClick: function (id, v) {
      if (id === 'songs') give(+v);
      else act(id);
    },
    onSelect: function (id, v) {
      if (id === 'sounds') hear(v);
    },
  });
}
function panelNow() {
  if (!panel) return;
  var v = view(),
    s = JSON.stringify(v);
  if (s === lastView) return;
  lastView = s;
  panel.update(v);
}
function act(id) {
  if (id === 'play') toggle();
  else if (id === 'save') save();
  else if (id === 'fix' && here() && song.problems[0]) {
    var p = song.problems[0];
    n4m.editor.setSelection(p.start, p.end);
  }
}

async function give(i) {
  // put a song on the page, but never over somebody's writing
  var d = n4m.documents.current(),
    s = SONGS[i];
  if (!d || !s) return;
  var ours =
    d.text.trim() &&
    SONGS.some(function (x) {
      return x.text.join('\n') === d.text.trim();
    });
  if (d.large || (d.text.trim() && !ours)) {
    message =
      'Open an empty page first (File > New), so your writing stays as it is. Then double-click ' + s.name + ' again.';
    return panelNow();
  }
  if (playing || starting) stop();
  n4m.editor.replace(0, d.text.length, s.text.join('\n') + '\n');
  n4m.editor.setSelection(0, 0);
  home = d.id;
  message = '';
  paintNow();
  panelNow();
}
async function choose() {
  openPanel();
  var i = await n4m.ui.quickPick(
    SONGS.map(function (s) {
      return { label: s.name, detail: s.about };
    }),
    { placeholder: 'Start from which song?' }
  );
  if (i !== null && i !== undefined) give(i);
}
var hearing = 0;
async function hear(name) {
  // a short taste of one sound
  if (!has(SOUNDS, name) && !has(DRUMS, name)) return;
  var mine = ++hearing,
    L,
    R,
    drum = has(DRUMS, name),
    low = name === 'bass';
  var events = drum
    ? [0, 0.35].map(function (t) {
        return { at: t, len: 0.1, note: 0, drum: name, sound: 'drums', vel: 1, pan: 0 };
      })
    : [0, 4, 7].map(function (n, i) {
        return { at: i * 0.22, len: i === 2 ? 0.7 : 0.22, note: (low ? 36 : 60) + n, sound: name, vel: 0.9, pan: 0 };
      });
  try {
    await runJobs(
      renderJobs(events, 1.2, 0.8, function (l, r) {
        L = l;
        R = r;
      })
    );
    if (mine !== hearing) return;
    var t = await n4m.process.run('/usr/bin/mktemp', ['-t', 'songsheet']);
    if (t.code) return;
    var path = t.stdout.trim();
    await sendBytes(path, pcm(L, R, true));
    if (mine === hearing) await n4m.process.run('/usr/bin/afplay', [path]);
    await n4m.process.run('/bin/rm', [path]);
  } catch (e) {
    message = 'That sound could not be played. ' + ((e && e.message) || '');
    panelNow();
  }
}

// ---------------------------------------------------------------- a sound file of the whole song

async function save() {
  if (saving) return;
  var d = n4m.documents.current(),
    s = d && !d.large ? read(d.text) : null,
    room = '';
  if (!s || !s.events) {
    message = 'There is no music on this page to save.';
    return panelNow();
  }
  if (s.bars.length * barSeconds(s) > 900) {
    message = 'Songs of up to 15 minutes can be saved.';
    return panelNow();
  }
  var name = await n4m.ui.prompt(
    'Save the song in your Music folder as',
    'Name',
    (d.title || 'Song').replace(/\.[^.]*$/, '')
  );
  if (name === null || name === undefined) return;
  name =
    name
      .trim()
      .replace(/\.(m4a|wav)$/i, '')
      .replace(/[\/:\\\x00-\x1f]/g, '-')
      .replace(/^\.+/, '')
      .slice(0, 80) || 'Song';
  function say(t) {
    saving = t;
    panelNow();
  }
  try {
    say('Saving...');
    var r = await n4m.process.run('/usr/bin/mktemp', ['-d', '-t', 'songsheet']);
    if (r.code) throw new Error(r.stderr);
    room = r.stdout.trim();
    var sec = barSeconds(s),
      carryL = new Float32Array(0),
      carryR = carryL,
      pos = 0,
      total = 0,
      parts = 0,
      bufL = [],
      bufR = [],
      held = 0;
    async function flush() {
      if (!held) return;
      var l = new Float32Array(held),
        r = new Float32Array(held),
        at = 0;
      bufL.forEach(function (b, i) {
        l.set(b, at);
        r.set(bufR[i], at);
        at += b.length;
      });
      await sendBytes(room + '/' + ('0000' + ++parts).slice(-5), pcm(l, r, false));
      total += held;
      bufL = [];
      bufR = [];
      held = 0;
    }
    var made = {},
      i;
    for (i = 0; i < s.bars.length; i++) {
      var events = barEvents(s, s.bars[i]),
        L,
        R,
        start = Math.round(i * sec * RATE),
        n = Math.round((i + 1) * sec * RATE) - start,
        last = i === s.bars.length - 1,
        key = s.bars[i].section + ':' + s.bars[i].bar;
      if (made[key]) {
        L = made[key][0];
        R = made[key][1];
      } else {
        await runJobs(
          renderJobs(events, sec, s.volume / 100, function (l, r) {
            L = l;
            R = r;
          })
        );
        if (s.bars.length < 200) made[key] = [L, R];
      }
      var len = Math.max(carryL.length, L.length),
        a = new Float32Array(len),
        b = new Float32Array(len),
        k;
      a.set(carryL);
      b.set(carryR);
      for (k = 0; k < L.length; k++) {
        a[k] += L[k];
        b[k] += R[k];
      }
      if (last) n = len;
      bufL.push(a.slice(0, n));
      bufR.push(b.slice(0, n));
      held += Math.min(n, len);
      if (len < n) {
        bufL[bufL.length - 1] = pad(a, n);
        bufR[bufR.length - 1] = pad(b, n);
        held += n - len;
      }
      carryL = a.slice(n);
      carryR = b.slice(n);
      if (held > RATE * 10) await flush();
      say('Saving... ' + Math.round(((i + 1) / s.bars.length) * 100) + '%');
    }
    await flush();
    await sendBytes(room + '/00000', header(total));
    r = await n4m.process.run('/bin/sh', ['-c', SAVE, 'songsheet', room, name], { timeout: 300 });
    if (r.code) throw new Error(r.stderr || 'The file could not be made.');
    message = 'Saved in Music as ' + r.stdout.trim().split('/').pop() + '.';
    saving = '';
    panelNow();
    n4m.process.run('/usr/bin/open', ['-R', r.stdout.trim()]);
  } catch (e) {
    message = 'The song could not be saved. ' + ((e && e.message) || '');
    saving = '';
    panelNow();
  }
  if (/\/songsheet\.[^\/]+$/.test(room)) n4m.process.run('/bin/rm', ['-r', room]);
}
function pad(a, n) {
  var b = new Float32Array(n);
  b.set(a);
  return b;
}
// Joins the pieces, makes a small music file of them, and never replaces a file that is there.
var SAVE =
  'set -e; room="$1"; name="$2"; cat "$room"/0* > "$room/all.wav"; /usr/bin/afconvert -f m4af -d aac -b 192000 "$room/all.wav" "$room/all.m4a" >&2; mkdir -p "$HOME/Music"; out="$HOME/Music/$name.m4a"; n=2; while [ -e "$out" ]; do out="$HOME/Music/$name $n.m4a"; n=$((n+1)); done; mv -n "$room/all.m4a" "$out"; printf %s "$out"';

// ---------------------------------------------------------------- starting

n4m.commands.register('songsheet.play', toggle);
n4m.commands.register('songsheet.new', choose);
n4m.commands.register('songsheet.panel', function () {
  if (panel && !playing) {
    panel.dispose();
    panel = null;
  } else {
    openPanel();
    paintNow();
    panelNow();
  }
});
n4m.commands.register('songsheet.save', function () {
  openPanel();
  save();
});
n4m.documents.on('change', changed);
n4m.documents.on('activate', function (d) {
  litWas = '';
  if (d && d.language === 'song') {
    if (!playing && !starting) home = d.id;
    openPanel();
  }
  if (isSong(n4m.documents.current())) paintNow();
});
if ((n4m.documents.current() || {}).language === 'song') {
  home = n4m.documents.current().id;
  openPanel();
  paintNow();
}
