// Songsheet: a music studio on a page. You type music and hear it play.
//
//   tempo 92
//   kick: x...x...x...x...
//   lead reverb 40 cut 400>6000: C4 E4 [G4 A4] - | Am
//   master: loud 60
//
// Each line is a track: a sound, how it is treated, a colon, and what it plays. Bars are split by |, and the words in a
// bar share its time equally. Edits join in at the next bar.
//
// The file has three programs in it. Score reads a song. Engine turns a song into sound, and runs outside Notepad4Mac in
// macOS's own JavaScript program (jsc), where it is fast enough. Player plays what the engine makes. The rest is the panel.

// ---------------------------------------------------------------- reading a song

function Score() {
  var SOUNDS = {
    piano: 'Warm piano',
    epiano: 'Electric piano',
    organ: 'Little church organ',
    clav: 'Funky clavinet',
    bass: 'Round bass',
    sub: 'Deep, clean bass',
    boom: 'Long 808 bass that can slide',
    reese: 'Dark bass that moves',
    growl: 'Angry bass',
    acid: 'Squelchy bass',
    lead: 'Bright synth',
    supersaw: 'Huge, wide synth',
    stab: 'Short rave chord',
    hoover: 'Old rave synth',
    chip: 'Old game console',
    pad: 'Slow, wide chords',
    glass: 'Cold, shiny pad',
    strings: 'String section',
    synthstrings: 'Glossy string machine',
    choir: 'Voices singing ah',
    brass: 'Synth brass',
    flute: 'Breathy flute',
    bell: 'Glass bell',
    mallet: 'Wooden mallets',
    pluck: 'Plucked string',
    guitar: 'Electric guitar',
    chop: 'A drum loop cut in 16 pieces: 1 to 16',
    drums: 'Drum words: kick snare hat open clap tom rim shaker crash ride bell snap tamb',
  };
  var DRUMS = {
    kick: 1,
    snare: 1,
    hat: 1,
    open: 1,
    clap: 1,
    tom: 1,
    rim: 1,
    shaker: 1,
    crash: 1,
    ride: 1,
    cowbell: 1,
    conga: 1,
    snap: 1,
    tamb: 1,
    // these last as long as the step does
    riser: 2,
    faller: 2,
    impact: 2,
    zap: 2,
    vinyl: 2,
    rain: 2,
  };
  var KITS = {
    808: 'Long, round and electronic',
    909: 'House and techno',
    break: 'An old funk record',
    trap: 'Sharp and modern',
    dusty: 'Soft and worn',
    hard: 'Distorted',
  };
  var WORDS = {
    quiet: 'Half as loud',
    soft: 'Half as loud',
    loud: 'Louder',
    left: 'To the left',
    right: 'To the right',
    high: 'An octave up',
    low: 'An octave down',
    echo: 'Repeats that fade away',
    arp: 'Plays a chord one note at a time',
    fast: 'Makes arp twice as fast',
    short: 'Cuts every note short',
    solo: 'Only this track is heard',
    mute: 'This track is not heard',
  };
  // what can be turned on a track: lowest, highest, what it is without the word, and whether it can move (200>4000)
  var KNOBS = {
    volume: [0, 200, 100, 1, 'How loud, 100 is usual'],
    pan: [-100, 100, 0, 1, 'From -100, left, to 100, right'],
    width: [0, 200, 100, 1, 'How wide, 0 is the middle only'],
    reverb: [0, 100, 0, 1, 'A room around the sound'],
    delay: [0, 100, 0, 1, 'Echoes from left to right'],
    drive: [0, 100, 0, 1, 'Warm at 20, broken at 90'],
    crush: [0, 100, 0, 1, 'Like an old game or sampler'],
    cut: [20, 20000, 20000, 1, 'Takes away the bright part above this many hertz'],
    res: [0, 100, 10, 1, 'Makes cut whistle'],
    lowcut: [10, 10000, 10, 1, 'Takes away the deep part below this many hertz'],
    chorus: [0, 100, 0, 1, 'Thick and watery'],
    duck: [0, 100, 0, 1, 'Makes room for every kick'],
    wobble: ['rate', 'Opens and closes cut in time: 1/8'],
    gate: ['rate', 'Chops the sound in time: 1/16'],
    attack: [0, 5000, -1, 0, 'How slowly a note starts, in thousandths of a second'],
    release: [0, 8000, -1, 0, 'How slowly it ends'],
    transpose: [-48, 48, 0, 0, 'Moves every note by half steps'],
    human: [0, 100, 0, 0, 'Small mistakes in time and loudness'],
    slices: [2, 64, 16, 0, 'How many pieces a sample is cut in'],
  };
  var MASTER = {
    loud: [0, 100, 0, 1, 'Pushes everything to the front'],
    volume: [0, 200, 100, 1, 'How loud the whole song is'],
    drive: [0, 100, 0, 1, 'Heats up the whole song'],
    crush: [0, 100, 0, 1, 'Old sampler, for everything'],
    cut: [20, 20000, 20000, 1, 'Closes the whole song'],
    res: [0, 100, 10, 1, 'Makes cut whistle'],
    lowcut: [10, 10000, 10, 1, 'Thins the whole song'],
    width: [0, 200, 100, 1, 'How wide'],
    tape: [0, 100, 0, 1, 'Wavers like a cassette'],
    space: [0, 100, 40, 0, 'How big the reverb room is'],
    repeats: [0, 95, 45, 0, 'How many echoes delay makes'],
    time: ['rate', 'How far apart the echoes are: 3/16'],
  };
  // what a sound of your own is made of
  var MAKE = {
    detune: [0, 200],
    spread: [0, 100],
    sub: [0, 100],
    noise: [0, 100],
    cut: [20, 20000],
    res: [0, 100],
    decay: [5, 10000],
    attack: [0, 5000],
    release: [0, 8000],
    fall: [0, 20000],
    drive: [0, 100],
    fm: [0, 100],
    ratio: [0.25, 16],
    vibrato: [0, 100],
    octave: [-3, 3],
    bend: [-48, 48],
  };
  var WAVES = { saw: 1, square: 1, pulse: 1, tri: 1, sine: 1 };
  var CHORDS = {
    '': [0, 4, 7],
    m: [0, 3, 7],
    m6: [0, 3, 7, 9],
    7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    m7b5: [0, 3, 6, 10],
    dim7: [0, 3, 6, 9],
    sus2: [0, 2, 7],
    sus4: [0, 5, 7],
    '7sus4': [0, 5, 7, 10],
    dim: [0, 3, 6],
    aug: [0, 4, 8],
    add9: [0, 2, 4, 7],
    madd9: [0, 2, 3, 7],
    9: [0, 2, 4, 7, 10],
    m9: [0, 2, 3, 7, 10],
    maj9: [0, 2, 4, 7, 11],
    m11: [0, 2, 3, 5, 7, 10],
    13: [0, 2, 4, 7, 9, 10],
  };
  var CHORD = new RegExp(
    '^([A-G])([#b]?)(' +
      Object.keys(CHORDS)
        .filter(Boolean)
        .sort(function (a, b) {
          return b.length - a.length;
        })
        .join('|') +
      ')?(?:/([A-G][#b]?))?$'
  );
  var DEEP = { bass: 1, sub: 1, boom: 1, reese: 1, growl: 1, acid: 1 };
  var LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var MOST_EVENTS = 20000,
    MOST_BARS = 1000,
    MOST_STEPS = 128;

  function has(o, k) {
    return Object.prototype.hasOwnProperty.call(o, k);
  }
  function step(letter, sign) {
    return LETTER[letter.toUpperCase()] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
  }

  function pitches(word, sound) {
    // 'C4', 'F#3', 'Bb', 'Am7', 'C/G' -> notes as numbers, or null
    var m = /^([A-Ga-g])([#b]?)([0-6])$/.exec(word);
    if (m) return [12 * (+m[3] + 1) + step(m[1], m[2])];
    m = CHORD.exec(word);
    if (!m) return null;
    var root = step(m[1], m[2]),
      list = CHORDS[m[3] || ''];
    if (has(DEEP, sound)) {
      if (m[4]) root = step(m[4][0], m[4][1]);
      return [36 + ((root + 12) % 12)];
    }
    // folded into one octave, so chords move smoothly
    list = list
      .map(function (n) {
        return 55 + ((((root + n - 55) % 12) + 12) % 12);
      })
      .sort(function (a, b) {
        return a - b;
      });
    if (m[4]) list.unshift(43 + ((((step(m[4][0], m[4][1]) - 43) % 12) + 12) % 12));
    return list;
  }

  function rate(w) {
    // '1/8' -> an eighth of a whole note
    var m = /^(\d{1,2})\/(\d{1,2})$/.exec(w);
    if (m && +m[1] && +m[2]) return +m[1] / +m[2];
    return null;
  }
  function value(w, spec) {
    // '40', '-20', '200>4000' or '1/8>1/32' -> [from, to], or null
    var parts = w === undefined ? [] : w.split('>');
    if (!parts.length || parts.length > 2) return null;
    if (parts.length === 2 && spec[0] !== 'rate' && spec.length > 3 && !spec[3]) return null;
    parts = parts.map(function (p) {
      if (spec[0] === 'rate') return rate(p);
      if (!/^-?\d+(\.\d+)?$/.test(p)) return null;
      return +p >= spec[0] && +p <= spec[1] ? +p : null;
    });
    if (parts.indexOf(null) >= 0) return null;
    return [parts[0], parts[parts.length - 1]];
  }
  function wanted(name, spec) {
    if (spec[0] === 'rate') return 'Write ' + name + ' and a length such as 1/8 or 1/16.';
    return 'Write ' + name + ' and a number from ' + spec[0] + ' to ' + spec[1] + '.';
  }
  function euclid(hits, steps, turn) {
    // spreads hits over steps as evenly as they go
    var out = [],
      i;
    for (i = 0; i < steps; i++) out.push((((i + turn) * hits) % steps) + 0 < hits);
    return out;
  }

  function read(text) {
    var song = {
      tempo: 100,
      swing: 0,
      beats: 4,
      volume: 80,
      sections: [],
      order: [],
      problems: [],
      marks: [],
      bars: [],
      master: {},
      sounds: {},
      samples: {},
    };
    var always = [],
      section = null,
      play = null,
      count = 0,
      at = 0,
      total = 0,
      riffs = {},
      marked = {},
      work = 0; // every step that is read, also silent ones, so that nothing can take forever
    function bad(a, b, why) {
      if (song.problems.length < 50) song.problems.push({ start: a, end: Math.max(b, a + 1), text: why });
    }
    function mark(kind, a, b) {
      if (b <= a || marked[a] === b) return; // a step that is repeated is on the page once
      marked[a] = b;
      song.marks.push([kind, a, b]);
    }
    function list(o) {
      return Object.keys(o).join(', ');
    }

    // The words after a sound's name: "reverb 40 left cut 200>4000"
    function settings(words, from, knobs, into, others, places) {
      var re = /\S+/g,
        m,
        w,
        v,
        next;
      while ((m = re.exec(words))) {
        w = m[0].toLowerCase();
        var a = from + m.index,
          b = a + w.length;
        if (has(knobs, w)) {
          next = re.exec(words);
          v = next && value(next[0], knobs[w]);
          mark('word', a, b);
          if (!v) {
            bad(a, next ? from + next.index + next[0].length : b, wanted(w, knobs[w]));
            if (!next) return; // nothing follows, and the search would start from the front again
            if (next && (has(knobs, next[0]) || (others && others(next[0], -1, -1, true)))) re.lastIndex = next.index;
            continue;
          }
          mark('note', from + next.index, from + next.index + next[0].length);
          into[w] = v;
          if (places) places[w] = [a, from + next.index, from + next.index + next[0].length];
        } else if (others && others(w, a, b)) {
          mark('word', a, b);
          if (places) places[w] = [a, b, b];
        } else
          bad(
            a,
            b,
            '"' +
              m[0] +
              '" does not change a sound. Try ' +
              (others ? Object.keys(WORDS).slice(0, 11).join(', ') + ', or a word and a number: ' : '') +
              list(knobs) +
              '.'
          );
      }
    }

    function track(name, words, body, from, spot) {
      var t = {
          sound: has(DRUMS, name) ? 'drums' : name,
          drum: has(DRUMS, name) ? name : null,
          kit: words.kit || '',
          words: words,
          knobs: words.knobs || {},
          bars: [],
          id: count++,
          spot: spot,
          places: [],
        },
        bars = [],
        i,
        start = 0,
        sliced = name === 'chop' || has(song.samples, name);
      for (i = 0; i <= body.length; i++)
        if (i === body.length || body[i] === '|') {
          bars.push([start, i]);
          start = i + 1;
        }
      if (bars.length > 1 && !body.slice(bars[0][0], bars[0][1]).trim()) bars.shift();
      if (bars.length > 1 && !body.slice(bars[bars.length - 1][0], bars[bars.length - 1][1]).trim()) bars.pop();
      var last = null; // the note a dash makes longer

      // text is the line itself, or a riff; then place is where the riff's name stands
      function steps(text, a, b, t0, len, out, depth, place) {
        var list = [],
          i = a,
          j,
          w,
          m,
          level;
        if (work > MOST_EVENTS * 3) return;
        while (i < b) {
          if (/\s/.test(text[i])) {
            i++;
            continue;
          }
          if (text[i] === ']') {
            if (!place) bad(from + i, from + i + 1, 'This ] has no [ before it.');
            i++;
            continue;
          }
          if (text[i] === '[') {
            for (j = i + 1, level = 1; j < b && level; j++) {
              if (text[j] === '[') level++;
              if (text[j] === ']') level--;
            }
            if (level) {
              if (!place) bad(from + i, from + i + 1, 'This [ needs a ] in the same bar.');
              i++;
              continue;
            }
            w = /^\*(\d+)/.exec(text.slice(j, b));
            list.push({ a: i + 1, b: j - 1, group: true, times: w ? +w[1] : 1 });
            i = j + (w ? w[0].length : 0);
            continue;
          }
          for (j = i; j < b && !/[\s\[\]]/.test(text[j]); j++);
          w = text.slice(i, j);
          if (/^(?:[xXo](?:\*\d+[<>\/\\]*)?|[.\-]){2,}$/.test(w)) {
            // a grid: x..xo.x*3
            var cell = /[xXo](?:\*\d+[<>\/\\]*)?|[.\-]/g,
              c;
            while ((c = cell.exec(w))) list.push({ a: i + c.index, b: i + c.index + c[0].length });
          } else list.push({ a: i, b: j });
          i = j;
        }
        if (list.length > MOST_STEPS) {
          if (!place) bad(from + a, from + b, 'A bar can hold ' + MOST_STEPS + ' steps.');
          list.length = MOST_STEPS;
        }
        list.forEach(function (s, n) {
          if (++work > MOST_EVENTS * 3) return;
          var t1 = t0 + (len * n) / list.length,
            d = len / list.length,
            k,
            w,
            m;
          if (s.group) {
            if (depth > 4) {
              if (!place) bad(from + s.a, from + s.b, 'These brackets go too deep.');
              return;
            }
            var times = Math.max(1, Math.min(16, s.times));
            for (k = 0; k < times && total <= MOST_EVENTS; k++)
              steps(text, s.a, s.b, t1 + (d * k) / times, d / times, out, depth + 1, place);
            return;
          }
          w = text.slice(s.a, s.b);
          var A = place ? place[0] : from + s.a,
            B = place ? place[1] : from + s.b;
          if (has(riffs, w) && depth < 4) {
            if (!place) mark('section', A, B);
            steps(riffs[w], 0, riffs[w].length, t1, d, out, depth + 1, [A, B]);
            return;
          }
          if ((m = /^(.+)\((\d{1,2}),(\d{1,2})(?:,(\d{1,2}))?\)$/.exec(w))) {
            // kick(3,8): three kicks spread over eight steps
            if (!+m[3] || +m[3] > 64 || +m[2] > +m[3])
              return bad(A, B, 'Write how many hits and how many steps, such as (3,8).');
            euclid(+m[2], +m[3], +m[4] || 0).forEach(function (hit, i) {
              if (hit) word(m[1], A, B, t1 + (d * i) / m[3], d / m[3], out, !!place);
            });
            return;
          }
          word(w, A, B, t1, d, out, !!place);
        });
      }

      function word(w, A, B, t1, d, out, silent) {
        var m,
          times = 1,
          vel = 1,
          grow = 0,
          climb = 0,
          chance = 100,
          pitch = 0,
          back = false,
          to = null,
          notes = [],
          drums = [],
          slices = [],
          whole = w,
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
        // from the end: C4>G4!?50^3~*8<
        if ((m = /^(.+?)\*(\d+)([<>\/\\]*)$/.exec(w))) {
          w = m[1];
          times = +m[2];
          grow = m[3].indexOf('<') >= 0 ? 1 : m[3].indexOf('>') >= 0 ? -1 : 0;
          climb = m[3].indexOf('/') >= 0 ? 1 : m[3].indexOf('\\') >= 0 ? -1 : 0;
          if (times < 1 || times > 32) {
            bad(A, B, 'Repeat a step 1 to 32 times.');
            times = Math.max(1, Math.min(32, times));
          }
        }
        while ((m = /(.)([!'~]|\?\d*|\^-?\d+)$/.exec(w))) {
          k = m[2];
          w = w.slice(0, -k.length);
          if (k === '!') vel *= 1.35;
          else if (k === "'") vel *= 0.45;
          else if (k === '~') back = true;
          else if (k[0] === '?') chance = Math.min(100, k.length > 1 ? +k.slice(1) : 50);
          else pitch = Math.max(-36, Math.min(36, +k.slice(1)));
        }
        if ((m = /^(.+)>([A-Ga-g][#b]?[0-6])$/.exec(w))) {
          w = m[1];
          to = pitches(m[2])[0];
        }
        var ok =
          w.length > 0 &&
          w.split('+').every(function (p) {
            var lower = p.toLowerCase(),
              n;
            if (lower === 'x' || p === 'o') {
              if (p === 'X') vel *= 1.35;
              if (p === 'o') vel *= 0.45;
              if (t.drum) drums.push(t.drum);
              else if (sliced) slices.push(-1);
              else return false;
              return true;
            }
            if (t.sound === 'drums') {
              if (!has(DRUMS, lower)) return false;
              drums.push(lower);
              return true;
            }
            if (sliced && /^\d{1,2}$/.test(p)) {
              n = (t.knobs.slices || [16])[0];
              if (+p < 1 || +p > n) return false;
              slices.push(+p - 1);
              return true;
            }
            n = t.sound === 'chop' ? null : pitches(p, t.sound);
            if (n) notes = notes.concat(n);
            return !!n;
          });
        if (!ok) {
          last = null;
          if (t.sound === 'drums') return bad(A, B, '"' + whole + '" is not a drum. Try ' + list(DRUMS) + '.');
          if (sliced)
            return bad(
              A,
              B,
              '"' + whole + '" is not a piece. Write a number from 1 to ' + (t.knobs.slices || [16])[0] + '.'
            );
          if (has(DRUMS, w.toLowerCase())) return bad(A, B, 'Put "' + w + '" on a line that starts with drums:');
          return bad(A, B, '"' + whole + '" is not a note. Try C4, F#3 or Bb4, or a chord such as Am, F or G7.');
        }
        if (!silent) mark(drums.length || slices.length ? 'drum' : notes.length > 1 ? 'chord' : 'note', A, B);
        var move = (words.high ? 12 : 0) - (words.low ? 12 : 0) + (t.knobs.transpose || [0])[0];
        notes = notes
          .map(function (n) {
            return Math.max(0, Math.min(127, n + move));
          })
          .filter(function (n, i, all) {
            return all.indexOf(n) === i;
          });
        if (to !== null) to = Math.max(0, Math.min(127, to + move));
        for (k = 0; k < times; k++) {
          if (total++ > MOST_EVENTS) {
            if (total === MOST_EVENTS + 2) bad(A, B, 'This song is too long to play past here.');
            return;
          }
          var along = times > 1 ? k / (times - 1) : 1;
          last = {
            t: t1 + (d * k) / times,
            d: d / times,
            notes: notes,
            drums: drums,
            slices: slices,
            to: to,
            pitch: pitch + climb * Math.round(along * 12),
            back: back,
            chance: chance,
            vel: vel * (grow > 0 ? 0.25 + 0.75 * along : grow < 0 ? 1 - 0.8 * (times > 1 ? along : 0) : 1),
            start: A,
            end: B,
            held: [],
          };
          out.push(last);
        }
      }
      bars.forEach(function (b, n) {
        t.places.push([from + b[0], from + b[1]]);
        var out = [],
          said = body.slice(b[0], b[1]).trim();
        out.bar = n;
        if (said === '%') {
          var i = from + body.indexOf('%', b[0]);
          if (!n) bad(i, i + 1, '% repeats the bar before it, so it cannot come first.');
          else {
            mark('rest', i, i + 1);
            if (n <= MOST_BARS)
              out = t.bars[n - 1].map(function (e) {
                var c = {};
                Object.keys(e).forEach(function (k) {
                  c[k] = e[k];
                });
                c.start = i;
                c.end = i + 1;
                c.held = [];
                total++;
                return c;
              });
            out.bar = n;
            last = out[out.length - 1] || null;
          }
        } else if (total <= MOST_EVENTS) steps(body, b[0], b[1], 0, 1, out, 0, null);
        if (n >= MOST_BARS) {
          if (n === MOST_BARS) bad(from + b[0], from + b[1], 'A line can hold ' + MOST_BARS + ' bars.');
          return;
        }
        t.bars.push(out);
      });
      (section ? section.tracks : always).push(t);
    }

    // "sound growl2: saw x3 square detune 20 cut 200>2000 drive 40", or starting from a sound that is there
    function recipe(name, words, from) {
      var made = { waves: [], like: '' },
        voices = 0;
      settings(words, from, MAKE, made, function (w, a, b, only) {
        var m = /^x(\d{1,2})$/.exec(w);
        if (m && +m[1] >= 1 && +m[1] <= 9) {
          voices = +m[1];
          return true;
        }
        if (has(WAVES, w)) {
          if (!only) made.waves.push(w);
          return true;
        }
        if (has(song.sounds, w)) {
          var other = song.sounds[w];
          if (!only)
            Object.keys(other).forEach(function (k) {
              if (!has(made, k) || k === 'waves' || k === 'like') made[k] = other[k];
            });
          return true;
        }
        if (has(SOUNDS, w) && w !== 'drums' && w !== 'chop') {
          if (!only) made.like = w;
          return true;
        }
        return false;
      });
      if (voices) made.voices = voices;
      song.sounds[name] = made;
    }

    // notes to yourself are left out, and a line that starts with | goes on with the line above
    var lines = [];
    text.split('\n').forEach(function (line) {
      var from = at,
        above = lines[lines.length - 1],
        m;
      at += line.length + 1;
      line = line.replace(/\r$/, '');
      if (/^\s*(#(?![0-6b])|\/\/)/.test(line)) {
        mark('comment', from, from + line.length);
        line = '';
      }
      m = /(^|\s)\/\//.exec(line);
      if (m) {
        mark('comment', from + m.index, from + line.length);
        line = line.slice(0, m.index);
      }
      if (above && above.text.trim() && /^\s*\|/.test(line)) {
        above.text = above.text.replace(/\|(\s*)$/, ' $1');
        above.text += new Array(from - above.from - above.text.length + 1).join(' ') + line;
      } else lines.push({ from: from, text: line });
    });
    lines.forEach(function (whole) {
      var from = whole.from,
        line = whole.text,
        m,
        name,
        words,
        first;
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
        // under the name of a part they are for that part only
        (section && name !== 'volume' ? section : song)[name] = n;
        (section || song)[name + 'At'] = [b - m[2].length, b];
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
        song.sections.push((section = { name: name, tracks: [], start: a, end: b, master: {} }));
        return;
      }
      if ((m = /^\s*play\s*:\s*(.*)$/i.exec(line))) {
        mark('word', a, a + 4);
        if (play) return bad(a, b, 'There is already a play line above.');
        play = { a: from + line.length - m[1].length, text: m[1], line: [a, b] };
        return;
      }
      if ((m = /^\s*master\s*:?(?=\s|$)(.*)$/i.exec(line))) {
        mark('word', a, a + 6);
        (section || song).spot = { start: a, name: a + 6, end: b, at: {} };
        settings(
          m[1],
          from + line.length - m[1].length,
          MASTER,
          section ? section.master : song.master,
          null,
          (section || song).spot.at
        );
        return;
      }
      if ((m = /^\s*(sound|sample)\s+([A-Za-z][\w-]*)\s*:?\s*(.*)$/i.exec(line)) && !/^\s*:/.test(m[3])) {
        name = m[2].toLowerCase();
        var rest = from + line.length - m[3].length;
        mark('word', a, a + m[1].length);
        mark('section', a + m[1].length + m[0].slice(a - from + m[1].length).search(/\S/), rest);
        if (
          has(SOUNDS, name) ||
          has(DRUMS, name) ||
          name === 'play' ||
          name === 'master' ||
          name === 'constructor' ||
          name === '__proto__'
        )
          return bad(a, b, '"' + name + '" is a sound already. Give yours another name.');
        if (m[1].toLowerCase() === 'sound') return recipe(name, m[3], rest);
        if (!m[3].trim()) return bad(a, b, 'Write where the sound file is, such as ~/Music/loop.wav');
        song.samples[name] = m[3].trim();
        return;
      }
      if ((m = /^\s*([A-Za-z][\w-]*)\s*=\s*(.*)$/.exec(line))) {
        // a riff: a name for some steps
        mark('section', a, a + m[1].length);
        if (pitches(m[1]) || has(DRUMS, m[1].toLowerCase()) || /^[xXo]+$/.test(m[1]))
          return bad(a, a + m[1].length, '"' + m[1] + '" means something already. Try another name.');
        if (/\|/.test(m[2])) return bad(a, b, 'A riff is one bar or less, so leave out the |.');
        riffs[m[1]] = m[2];
        return;
      }
      m = /^\s*([A-Za-z][^:|\[\]]*?)\s*:/.exec(line);
      if (m) {
        name = /^\S+/.exec(m[1])[0].toLowerCase();
        words = { knobs: {}, kit: '' };
        var spot = { start: a, name: a + name.length, end: a + m[1].length, at: {} };
        first = a + name.length;
        if (!has(SOUNDS, name) && !has(DRUMS, name) && !has(song.sounds, name) && !has(song.samples, name))
          return bad(a, a + name.length, 'There is no sound called "' + name + '". Try ' + list(SOUNDS) + '.');
        mark('word', a, first);
        settings(
          m[1].slice(name.length),
          first,
          KNOBS,
          words.knobs,
          function (w, x, y, only) {
            if (has(KITS, w)) {
              if (!only) words.kit = w;
              return true;
            }
            if (!has(WORDS, w)) return false;
            if (!only) words[w] = 1;
            return true;
          },
          spot.at
        );
        return track(name, words, line.slice(m[0].length), from + m[0].length, spot);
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
      function all(test) {
        return (
          real.length &&
          real.every(function (w) {
            return w.split('+').every(test);
          })
        );
      }
      if (
        all(function (p) {
          return has(DRUMS, p.toLowerCase());
        })
      )
        return track('drums', {}, line, from, { start: a, bare: 'drums' });
      if (
        all(function (p) {
          return pitches(p);
        })
      )
        return track('piano', {}, line, from, { start: a, bare: 'piano' });
      bad(a, b, 'Start a line with a sound and a colon, such as  piano: C4 E4 G4');
    });

    // put the parts in order
    if (!song.sections.length) {
      song.sections.push((section = { name: '', tracks: always, master: {} }));
      always = [];
    }
    if (play) {
      var re = /[^,\s]+/g,
        w,
        names = song.sections.map(function (s) {
          return s.name.toLowerCase();
        }),
        lower = play.text.toLowerCase(),
        pos = 0;
      while (pos < lower.length) {
        if (/[\s,]/.test(lower[pos])) {
          pos++;
          continue;
        }
        var hit = -1;
        names.forEach(function (n, i) {
          if (
            n &&
            lower.substr(pos, n.length) === n &&
            !/[^\s,*x]/.test(lower[pos + n.length] || ' ') &&
            (hit < 0 || n.length > names[hit].length)
          )
            hit = i;
        });
        if (hit < 0) {
          re.lastIndex = pos;
          w = re.exec(lower);
          bad(play.a + pos, play.a + pos + w[0].length, 'There is no part called "' + w[0] + '".');
          pos += w[0].length;
          continue;
        }
        mark('section', play.a + pos, play.a + pos + names[hit].length);
        pos += names[hit].length;
        var x = /^\s*[x*]\s*(\d+)(?=[\s,]|$)/.exec(lower.slice(pos)),
          many = 1;
        if (x) {
          many = Math.max(1, Math.min(32, +x[1]));
          pos += x[0].length;
        }
        while (many-- && song.order.length < MOST_BARS) song.order.push(hit);
      }
    }
    if (!song.order.length)
      song.order = song.sections.map(function (s, i) {
        return i;
      });
    var solo = false;
    song.sections.forEach(function (s) {
      s.length = s.tracks.concat(s.tracks.length ? [] : always).reduce(function (n, t) {
        return Math.max(n, t.bars.length);
      }, 0);
      s.all = s.tracks.concat(always);
      solo =
        solo ||
        s.all.some(function (t) {
          return t.words.solo;
        });
    });
    song.solo = solo;
    song.shared = always;
    song.order.forEach(function (i, n) {
      for (var b = 0; b < song.sections[i].length && song.bars.length < MOST_BARS; b++)
        song.bars.push({ section: i, bar: b, place: n });
    });
    song.events = Math.min(total, MOST_EVENTS);
    return song;
  }

  function of(song, where, name) {
    var s = song.sections[where.section];
    return s[name] === undefined ? song[name] : s[name];
  }
  function barSeconds(song, where) {
    var w = where || song.bars[0] || { section: 0 };
    return (of(song, w, 'beats') * 60) / of(song, w, 'tempo');
  }
  function seconds(song) {
    return song.bars.reduce(function (n, b) {
      return n + barSeconds(song, b);
    }, 0);
  }
  function swung(swing, beats, t) {
    // moves the off-beats a little later
    if (!swing) return t;
    var x = t * beats,
      beat = Math.floor(x + 1e-9),
      p = x - beat,
      mid = 0.5 + swing / 100 / 6;
    return (beat + (p < 0.5 ? (p / 0.5) * mid : mid + ((p - 0.5) / 0.5) * (1 - mid))) / beats;
  }
  function dice(n) {
    // the same number for the same place, so a song is the same each time it is saved
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function heard(song, t) {
    return !t.words.mute && (!song.solo || !!t.words.solo);
  }
  function barEvents(song, where, tick) {
    // everything that starts in one bar, in seconds
    var sec = barSeconds(song, where),
      beats = of(song, where, 'beats'),
      swing = of(song, where, 'swing'),
      tempo = of(song, where, 'tempo'),
      out = [],
      seen = {};
    song.sections[where.section].all.forEach(function (t) {
      var key = where.section + '/' + t.sound + (t.drum || ''),
        w = t.words;
      seen[key] = (seen[key] || 0) + 1;
      key += '/' + seen[key];
      if (!t.bars.length || !heard(song, t)) return;
      t.bars[where.bar % t.bars.length].forEach(function (e, index) {
        var luck = (tick || 0) * 977 + t.id * 131 + index * 7;
        if (e.chance < 100 && dice(luck) * 100 >= e.chance) return;
        var a = swung(swing, beats, e.t) * sec,
          b = e.d <= 1 - e.t + 1e-9 ? swung(swing, beats, e.t + e.d) * sec : (e.t + e.d) * sec,
          on = Math.abs(e.t * beats - Math.round(e.t * beats)) < 1e-6,
          loose = (t.knobs.human || [0])[0] / 100,
          vel = e.vel * (w.quiet || w.soft ? 0.5 : 1) * (w.loud ? 1.5 : 1);
        if (loose) {
          b += 0.0001;
          a = Math.max(0, Math.min(sec - 0.001, a + (dice(luck + 3) - 0.35) * loose * 0.045));
          b = Math.max(a + 0.02, b);
          vel *= 1 - dice(luck + 5) * loose * 0.6;
        }
        function add(at, len, note, more, v) {
          var o = {
            at: at,
            len: Math.min(40, w.short ? Math.min(len, 0.12) : len),
            note: note,
            sound: t.sound,
            track: key,
            id: t.id,
            vel: vel * v,
            pitch: e.pitch,
            back: e.back,
          };
          Object.keys(more).forEach(function (k) {
            o[k] = more[k];
          });
          out.push(o);
        }
        e.drums.forEach(function (d) {
          add(
            a,
            DRUMS[d] === 2 ? b - a : d === 'open' ? 0.5 : 0.1,
            0,
            { drum: d, kit: t.kit, step: b - a },
            (d === 'hat' || d === 'shaker') && !on ? 0.7 : 1
          );
        });
        e.slices.forEach(function (n) {
          add(a, b - a, 0, { slice: n, pieces: (t.knobs.slices || [16])[0], kit: t.kit }, 1);
        });
        if (w.arp && e.notes.length > 1) {
          var gap = 60 / tempo / (w.fast ? 4 : 2),
            n = Math.max(1, Math.min(256, Math.round((b - a) / gap))),
            up = e.notes.concat(e.notes[0] + 12);
          for (var k = 0; k < n; k++) add(a + ((b - a) * k) / n, (b - a) / n, up[k % up.length], {}, k % 2 ? 0.8 : 1);
        } else
          e.notes.forEach(function (n) {
            add(a, b - a, n, e.to === null ? {} : { to: n + e.to - e.notes[0] }, 1 / Math.sqrt(e.notes.length));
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
      if (!n || !heard(song, tr)) return;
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
  return {
    SOUNDS: SOUNDS,
    DRUMS: DRUMS,
    KITS: KITS,
    WORDS: WORDS,
    KNOBS: KNOBS,
    MASTER: MASTER,
    MAKE: MAKE,
    has: has,
    pitches: pitches,
    read: read,
    of: of,
    barSeconds: barSeconds,
    seconds: seconds,
    barEvents: barEvents,
    lit: lit,
    heard: heard,
  };
}

// ---------------------------------------------------------------- the sound: everything is worked out here, there are no recordings

function Engine() {
  var RATE = 44100,
    TAU = Math.PI * 2;
  var seed = 7;
  function hiss() {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return seed / 2147483648;
  }
  function hertz(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  function clamp(x, a, b) {
    return x < a ? a : x > b ? b : x;
  }

  // ---- small tools that work on a whole sound at once

  var ring = 0; // extra seconds a sound needs, because its track has a long release
  var shape = null; // the track's own attack and release
  function room(sec) {
    return new Float32Array(Math.max(1, Math.ceil((sec + ring) * RATE)));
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
    if (shape && shape.attack >= 0) attack = Math.max(0.0005, shape.attack);
    if (shape && shape.release >= 0) release = Math.max(0.002, shape.release);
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
        s = 2 * p - 1 - smooth(p, dt);
        if (width) {
          q = p + width;
          if (q >= 1) q -= 1;
          s -= 2 * q - 1 - smooth(q, dt);
        }
        out[i] += s * a;
        p += dt;
        if (p >= 1) p -= 1;
      }
    }
  }
  function smooth(p, dt) {
    // rounds the jump of a saw wave
    if (p < dt) {
      p /= dt;
      return p + p - p * p - 1;
    }
    if (p > 1 - dt) {
      p = (p - 1) / dt;
      return p * p + p + p + 1;
    }
    return 0;
  }
  function low(out, from, to, time, q) {
    // a low-pass filter that closes from one pitch to another
    var a = 0,
      b = 0,
      k = Math.pow(Math.pow(0.001, 1 / (Math.max(0.01, time) * RATE)), 16),
      g = 1,
      damp = 1 / (q || 0.8),
      f = 0,
      i,
      h;
    for (i = 0; i < out.length; i++) {
      if (!(i & 15)) {
        f = 2 * Math.sin(Math.PI * Math.min(0.16, (to + (from - to) * g) / RATE));
        g *= k;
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
  function band(out, freq, q, into, amp) {
    // a resonant band, added to another sound
    var g = Math.tan(Math.PI * Math.min(0.45, freq / RATE)),
      k = 1 / q,
      a1 = 1 / (1 + g * (g + k)),
      s1 = 0,
      s2 = 0,
      i,
      v1,
      v2,
      v3;
    for (i = 0; i < out.length; i++) {
      v3 = out[i] - s2;
      v1 = a1 * s1 + a1 * g * v3;
      v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      into[i] += v1 * k * amp;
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
  function heat(out, amount) {
    // drive: soft at first, then broken
    var g = 1 + amount * amount * 30,
      c = 1 / Math.tanh(Math.min(6, g * 0.9)),
      i;
    for (i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * g) * c * (1 - amount * 0.35);
    return out;
  }
  function metal(out, base, amp, fall) {
    // six square waves that do not fit together sound like a cymbal
    var fs = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523],
      ps = [0, 0.1, 0.3, 0.5, 0.7, 0.9],
      g = amp,
      k = Math.pow(0.001, 1 / (fall * RATE)),
      i,
      j,
      s;
    for (i = 0; i < out.length; i++) {
      s = 0;
      for (j = 0; j < 6; j++) {
        ps[j] += (base * fs[j]) / RATE;
        if (ps[j] >= 1) ps[j] -= 1;
        s += ps[j] < 0.5 ? 1 : -1;
      }
      out[i] += (s / 6) * g;
      g *= k;
    }
  }
  function thump(out, from, to, sweep, fall, amp, note) {
    // a sine that drops: the body of kicks and toms
    var p = 0,
      i,
      t;
    for (i = 0; i < out.length; i++) {
      t = i / RATE;
      p += (TAU * (to + (from - to) * Math.exp(-t * sweep)) * (note || 1)) / RATE;
      out[i] += amp * Math.sin(p) * Math.exp((-6.9 * t) / fall);
    }
  }

  // ---- the first ten instruments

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
        n = Math.max(2, Math.floor(size - 0.5)),
        frac = clamp(size - 0.5 - n, 0, 1),
        line = new Float32Array(n + 1),
        i,
        y,
        prev = 0,
        last = 0,
        at = 0,
        was = 0,
        keep = Math.pow(0.001, 1 / (f * Math.max(0.8, 4.5 - f / 300)));
      for (i = 0; i <= n; i++) {
        last = 0.45 * last + 0.55 * hiss();
        line[i] = last;
      }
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

    // ---- and some that are not made of simple waves
    epiano: function (f, len) {
      var o = room(len + 0.4),
        p = 0,
        q = 0,
        w = (TAU * f) / RATE,
        i,
        t;
      for (i = 0; i < o.length; i++) {
        t = i / RATE;
        p += w;
        q += w * 14.02;
        o[i] =
          0.34 * Math.sin(p + (1.3 * Math.exp(-t * 2.2) + 0.15) * Math.sin(p)) * Math.exp(-t * (0.5 + f / 900)) +
          (f < 1300 ? 0.045 * Math.sin(q) * Math.exp(-t * 14) : 0);
      }
      return fade(o, 0.002, len, 0.25);
    },
    boom: function (f, len, to) {
      // the 808: a long sine with a kick at the start, warm enough to be heard on small speakers
      var o = room(len + 0.12),
        p = 0,
        i,
        t,
        g = to ? Math.log(to / f) : 0,
        n = len * RATE;
      for (i = 0; i < o.length; i++) {
        t = i / RATE;
        p += (TAU * f * Math.exp(g * bent(i / n)) * (1 + 1.6 * Math.exp(-t * 45))) / RATE;
        o[i] = Math.tanh(1.9 * Math.sin(p) * Math.exp(-t * 0.55)) * 0.62;
      }
      noise(o, 0.1, 0.008);
      return fade(o, 0.002, len, 0.11);
    },
    growl: function (f, len, to) {
      var a = room(len + 0.1),
        o = room(len + 0.1),
        p = 0,
        q = 0,
        i,
        t,
        g = to ? Math.log(to / f) : 0,
        n = len * RATE,
        w;
      for (i = 0; i < a.length; i++) {
        t = i / RATE;
        w = (TAU * f * Math.exp(g * bent(i / n))) / RATE;
        p += w;
        q += w * 2.005;
        a[i] = Math.sin(p + (3.2 + 2.4 * Math.sin(t * 17)) * Math.sin(q + 1.4 * Math.sin(p * 0.5)));
      }
      band(a, 420, 2.2, o, 1.1);
      band(a, 1150, 3, o, 0.9);
      band(a, 2500, 4, o, 0.6);
      sine(o, f, to ? 0 : 0.45, 0);
      return fade(heat(o, 0.45), 0.004, len, 0.08);
    },
    choir: function (f, len) {
      var a = room(len + 0.7),
        o = room(len + 0.7),
        w = TAU / RATE,
        v,
        i,
        p,
        dt;
      for (v = 0; v < 4; v++) {
        p = (v * 0.31) % 1;
        for (i = 0; i < a.length; i++) {
          dt =
            (f * (1 + (v - 1.5) * 0.0035 + 0.006 * Math.sin(w * (4.6 + v * 0.35) * i + v) * Math.min(1, i / RATE))) /
            RATE;
          a[i] += (2 * p - 1 - smooth(p, dt)) * 0.3;
          p += dt;
          if (p >= 1) p -= 1;
        }
      }
      [
        [730, 6, 1],
        [1090, 8, 0.7],
        [2440, 9, 0.35],
        [3400, 9, 0.16],
      ].forEach(function (b) {
        band(a, b[0], b[1], o, b[2]);
      });
      low(a, 380, 380, 1, 0.7);
      for (i = 0; i < o.length; i++) o[i] = o[i] * 0.9 + a[i] * 0.4;
      return fade(o, Math.min(0.22, len * 0.5), len, 0.65);
    },
    mallet: function (f, len) {
      var o = room(Math.min(1.4, len + 0.5));
      sine(o, f, 0.5, 0.8);
      sine(o, f * 3.98, 0.16, 0.22);
      sine(o, f * 9.6, 0.07, 0.07);
      noise(o, 0.06, 0.012);
      return fade(o, 0.001, Math.max(len, 0.5), 0.4);
    },
    glass: function (f, len) {
      var o = room(len + 1.2),
        p = 0,
        w = (TAU * f) / RATE,
        i,
        t;
      for (i = 0; i < o.length; i++) {
        t = i / RATE;
        p += w * (1 + 0.0015 * Math.sin(t * 27));
        o[i] =
          0.2 * Math.sin(p + 0.8 * Math.sin(p * 2.001 + t)) +
          0.09 * Math.sin(p * 2.003 + 0.7 * Math.sin(p * 3.5)) +
          0.05 * Math.sin(p * 4.01) * (0.6 + 0.4 * Math.sin(t * 5));
      }
      return fade(o, Math.min(0.3, len * 0.5), len, 1.1);
    },
    guitar: function (f, len) {
      var o = PLAY.pluck(f, len + 0.05),
        q = PLAY.pluck(f * 1.003, len + 0.05),
        i;
      for (i = 0; i < o.length && i < q.length; i++) o[i] = (o[i] + q[i]) * 1.4;
      heat(o, 0.55);
      low(o, 3600, 3000, 1, 0.9);
      high(o, 90);
      return fade(o, 0.001, len, 0.12);
    },
  };
  function bent(x) {
    // how far a slide is: it waits, then goes
    x = clamp((x - 0.25) / 0.6, 0, 1);
    return x * x * (3 - 2 * x);
  }

  // Sounds made of waves. The same recipe is behind "sound name: saw x3 detune 20 ..." on the page.
  //   waves, voices, detune (hundredths of a half step), spread (how wide), sub, noise, cut, fall (how far cut falls), decay (of that),
  //   res, attack, release, drive, fm, ratio, vibrato, octave, bend
  var MADE = {
    sub: { waves: ['sine'], drive: 12, attack: 4, release: 60, gain: 1.5 },
    reese: {
      waves: ['saw'],
      voices: 4,
      detune: 34,
      spread: 45,
      sub: 60,
      cut: 750,
      res: 22,
      drive: 25,
      attack: 6,
      release: 80,
    },
    acid: { waves: ['saw'], cut: 260, fall: 3200, decay: 190, res: 82, drive: 35, attack: 2, release: 40 },
    clav: { waves: ['pulse'], cut: 900, fall: 5000, decay: 130, res: 35, attack: 1, release: 50, drive: 12, fade: 700 },
    supersaw: { waves: ['saw'], voices: 7, detune: 36, spread: 90, cut: 9000, attack: 8, release: 220, thin: 0.7 },
    stab: {
      waves: ['saw', 'square'],
      voices: 3,
      detune: 22,
      spread: 60,
      cut: 700,
      fall: 6500,
      decay: 260,
      res: 25,
      attack: 1,
      release: 90,
      drive: 22,
      fade: 650,
    },
    hoover: {
      waves: ['saw', 'pulse'],
      voices: 5,
      detune: 55,
      spread: 80,
      sub: 55,
      cut: 4200,
      res: 12,
      bend: -7,
      vibrato: 18,
      drive: 25,
      attack: 10,
      release: 200,
    },
    synthstrings: {
      waves: ['saw'],
      voices: 6,
      detune: 24,
      spread: 85,
      cut: 5200,
      fall: -2600,
      decay: 260,
      res: 5,
      attack: 38,
      release: 420,
      vibrato: 7,
      thin: 0.9,
    },
    brass: {
      waves: ['saw'],
      voices: 4,
      detune: 16,
      spread: 50,
      cut: 3400,
      fall: -2900,
      decay: 160,
      res: 12,
      attack: 22,
      release: 140,
      drive: 10,
    },
  };
  function made(r, f, len, to) {
    var release = shape && shape.release >= 0 ? shape.release : (r.release === undefined ? 90 : r.release) / 1000,
      attack = shape && shape.attack >= 0 ? shape.attack : (r.attack === undefined ? 4 : r.attack) / 1000,
      n = Math.ceil((len + release) * RATE) + 32,
      L = new Float32Array(n),
      R = new Float32Array(n),
      waves = r.waves && r.waves.length ? r.waves : ['saw'],
      voices = r.voices || waves.length,
      i,
      v,
      g = to ? Math.log(to / f) : 0,
      bend = ((r.bend || 0) * Math.LN2) / 12,
      vib = (r.vibrato || 0) * 0.0004,
      blocks = Math.ceil(n / 32) + 1,
      pitch = new Float32Array(blocks),
      hold = len * RATE;
    f *= Math.pow(2, r.octave || 0);
    if (voices < waves.length) voices = waves.length;
    for (i = 0; i < blocks; i++) {
      var t = (i * 32) / RATE;
      pitch[i] =
        Math.exp(g * bent((i * 32) / hold) + bend * Math.exp(-t * 28)) *
        (1 + vib * Math.sin(TAU * 5.4 * t) * Math.min(1, t * 3));
    }
    for (v = 0; v < voices; v++) {
      var place = voices > 1 ? (v / (voices - 1)) * 2 - 1 : 0,
        // voices are not evenly apart, or they would beat like a clock
        off = place * (0.8 + 0.2 * Math.abs(place)) + (v % 2 ? 0.07 : -0.05) * (voices > 2 ? 1 : 0),
        side = ((r.spread || 0) / 100) * (v % 2 ? 1 : -1) * (voices > 1 ? 0.4 + 0.6 * Math.abs(place) : 0),
        a = 0.34 / Math.sqrt(voices);
      wave(
        L,
        R,
        waves[v % waves.length],
        f * Math.pow(2, (off * (r.detune || 0)) / 2400),
        (v * 0.377 + 0.13) % 1,
        a * Math.min(1, 1 - side),
        a * Math.min(1, 1 + side),
        pitch,
        ((r.fm || 0) / 100) * 6,
        r.ratio || 2
      );
    }
    if (r.sub) wave(L, R, 'sine', f / 2, 0, r.sub * 0.0045, r.sub * 0.0045, pitch, 0, 1);
    if (r.noise)
      for (i = 0; i < n; i++) {
        L[i] += hiss() * r.noise * 0.003;
        R[i] += hiss() * r.noise * 0.003;
      }
    if (r.thin) {
      high(L, f * r.thin);
      high(R, f * r.thin);
    }
    if (r.cut || r.fall) {
      var cut = r.cut || 400;
      sweep(L, cut + (r.fall || 0), cut, (r.decay || 250) / 1000, r.res || 0);
      sweep(R, cut + (r.fall || 0), cut, (r.decay || 250) / 1000, r.res || 0);
    }
    if (r.drive) {
      heat(L, r.drive / 100);
      heat(R, r.drive / 100);
    }
    var fall = r.fade ? Math.exp(-6.9 / ((r.fade / 1000) * RATE)) : 1,
      e = r.gain || 1,
      A = Math.max(1, attack * RATE),
      B = Math.max(1, release * RATE),
      x;
    for (i = 0; i < n; i++) {
      x = e;
      if (i < A) x *= i / A;
      if (i > hold) {
        x *= Math.max(0, 1 - (i - hold) / B);
        x *= Math.max(0, 1 - (i - hold) / B);
      }
      e *= fall;
      L[i] *= x;
      R[i] *= x;
    }
    return r.spread ? [L, R] : [L, L];
  }
  function wave(L, R, kind, f, p, gl, gr, pitch, fm, ratio) {
    var n = L.length,
      i,
      s,
      dt = 0,
      q,
      m = 0;
    if (f > RATE * 0.4) return;
    for (i = 0; i < n; i++) {
      if (!(i & 31)) dt = Math.min(0.45, (f * pitch[i >> 5]) / RATE);
      q = p;
      if (fm) {
        m += dt * ratio;
        if (m >= 1) m -= Math.floor(m);
        q = p + (fm * Math.sin(TAU * m)) / TAU;
        q -= Math.floor(q);
      }
      if (kind === 'saw') s = 2 * q - 1 - (fm ? 0 : smooth(q, dt));
      else if (kind === 'sine') s = Math.sin(TAU * q);
      else if (kind === 'tri') s = q < 0.5 ? 4 * q - 1 : 3 - 4 * q;
      else {
        var w = q + (kind === 'pulse' ? 0.22 : 0.5);
        if (w >= 1) w -= 1;
        s = 0.8 * (2 * q - 1 - smooth(q, dt) - (2 * w - 1 - smooth(w, dt)));
      }
      L[i] += s * gl;
      R[i] += s * gr;
      p += dt;
      if (p >= 1) p -= 1;
    }
  }
  function sweep(o, from, to, time, res) {
    // a low-pass filter that can sing, moving from one place to another
    var g = 0,
      k = 2 - 1.93 * Math.pow(res / 100, 0.6),
      a1 = 0,
      a2 = 0,
      s1 = 0,
      s2 = 0,
      e = 1,
      fall = Math.exp((-3 * 16) / (Math.max(0.005, time) * RATE)),
      v1,
      v2,
      v3,
      i,
      down = 1 - res / 260;
    for (i = 0; i < o.length; i++) {
      if (!(i & 15)) {
        g = Math.tan(Math.PI * clamp((to + (from - to) * e) / RATE, 0.0007, 0.45));
        e *= fall;
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
      }
      v3 = o[i] - s2;
      v1 = a1 * s1 + a2 * v3;
      v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      o[i] = v2 * down;
    }
  }

  // ---- drums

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
      var o = room(1.8);
      noise(o, 0.62, 1.7);
      high(o, 3500);
      [3170, 4210, 5480, 6930].forEach(function (f) {
        sine(o, f, 0.02, 1.1);
      });
      return fade(o, 0.002, 1.5, 0.3);
    },
    ride: function () {
      var o = room(1.1);
      metal(o, 520, 0.3, 1.1);
      noise(o, 0.08, 0.5);
      high(o, 5200);
      high(o, 3800);
      sine(o, 3420, 0.05, 0.7);
      sine(o, 5130, 0.035, 0.5);
      return fade(o, 0.001, 0.95, 0.15);
    },
    cowbell: function () {
      var a = room(0.4),
        o = room(0.4);
      saws(a, 562, 1, 0, 0.3, 0.5);
      saws(a, 845, 1, 0, 0.3, 0.5);
      band(a, 1100, 1.6, o, 1.2);
      for (var i = 0; i < o.length; i++) o[i] *= Math.exp((-i / RATE) * 13);
      return fade(o, 0.001, 0.33, 0.07);
    },
    conga: function () {
      var o = room(0.4);
      thump(o, 330, 208, 40, 0.42, 0.55);
      noise(o, 0.12, 0.012);
      return fade(o, 0.001, 0.34, 0.06);
    },
    snap: function () {
      var a = room(0.2),
        o = room(0.2);
      noise(a, 0.7, 0.02);
      noise(a, 0.8, 0.09, 600);
      band(a, 2300, 3, o, 1.4);
      band(a, 1500, 4, o, 0.5);
      return fade(o, 0.0005, 0.16, 0.04);
    },
    tamb: function () {
      var o = room(0.26);
      noise(o, 0.22, 0.05);
      noise(o, 0.2, 0.2, 900);
      high(o, 6800);
      [7300, 8900, 10400, 12100].forEach(function (f) {
        sine(o, f, 0.035, 0.22);
      });
      return fade(o, 0.001, 0.2, 0.06);
    },
  };
  // these fill the step they stand on
  var FILL = {
    riser: function (len) {
      var a = room(len + 0.05),
        o = room(len + 0.05),
        n = len * RATE,
        s1 = 0,
        s2 = 0,
        i,
        x,
        g,
        k = 0.45,
        a1,
        v1,
        v3,
        p = 0;
      for (i = 0; i < a.length; i++) {
        x = Math.min(1, i / n);
        g = Math.tan((Math.PI * 300 * Math.pow(38, x)) / RATE);
        a1 = 1 / (1 + g * (g + k));
        v3 = hiss() - s2;
        v1 = a1 * (s1 + g * v3);
        s2 += 2 * g * v1;
        s1 = 2 * v1 - s1;
        p += (TAU * 110 * Math.pow(8, x)) / RATE;
        o[i] = (v1 * 0.55 + 0.05 * Math.sin(p)) * x * x;
      }
      return fade(o, 0.01, len, 0.04);
    },
    faller: function (len) {
      var o = FILL.riser(len),
        r = new Float32Array(o.length),
        n = Math.min(o.length, Math.floor(len * RATE));
      for (var i = 0; i < n; i++) r[i] = o[n - 1 - i];
      return r;
    },
    impact: function (len) {
      var o = room(Math.max(1.5, len)),
        a = room(Math.max(1.5, len));
      thump(o, 150, 34, 14, 1.7, 0.95);
      noise(a, 0.5, 0.9);
      low(a, 5000, 300, 0.7, 0.8);
      for (var i = 0; i < o.length; i++) o[i] = Math.tanh((o[i] + a[i]) * 1.4) * 0.8;
      return fade(o, 0.001, o.length / RATE - 0.3, 0.3);
    },
    zap: function (len) {
      var n = Math.min(len, 0.7),
        o = room(n + 0.03);
      thump(o, 4200, 60, 16 / Math.max(0.15, n), n * 1.6, 0.55);
      return fade(o, 0.001, n, 0.03);
    },
    vinyl: function (len) {
      var o = room(len + 0.02),
        i,
        g = 0,
        next = 500;
      for (i = 0; i < o.length; i++) {
        o[i] = hiss() * 0.006;
        if (--next < 0) {
          g = Math.pow(Math.abs(hiss()), 4) * 0.5;
          next = 300 + Math.abs(hiss()) * 9000;
        }
        o[i] += hiss() * g;
        g *= 0.9;
      }
      high(o, 700);
      return fade(o, 0.01, len, 0.02);
    },
    rain: function (len) {
      var o = room(len + 0.3),
        i,
        l = 0;
      for (i = 0; i < o.length; i++) {
        l += (hiss() - l) * 0.35;
        o[i] = l * 0.12 + (Math.abs(hiss()) > 0.9992 ? hiss() * 0.35 : 0);
      }
      high(o, 500);
      low(o, 6500, 6500, 1, 0.8);
      return fade(o, 0.2, len, 0.28);
    },
  };
  // A kit says how the common drums are built; the rest come from the lists above.
  var KIT = {
    808: {
      kick: { from: 130, to: 47, sweep: 28, fall: 1.1, amp: 0.95, click: 0.05 },
      snare: { tone: [180, 330], ring: 0.16, body: 0.42, air: 0.32, fall: 0.2, high: 1800 },
      hat: { base: 540, fall: 0.055, high: 7200, dust: 0.05 },
      clap: 1,
    },
    909: {
      kick: { from: 260, to: 50, sweep: 38, fall: 0.5, amp: 1, click: 0.3, heat: 0.25 },
      snare: { tone: [190, 285], ring: 0.12, body: 0.4, air: 0.5, fall: 0.24, high: 1100 },
      hat: { base: 610, fall: 0.06, high: 7800, dust: 0.16 },
      clap: 1,
    },
    break: {
      kick: { from: 165, to: 62, sweep: 45, fall: 0.27, amp: 0.95, click: 0.34, heat: 0.3, old: 0.5 },
      snare: { tone: [212, 348, 520], ring: 0.13, body: 0.55, air: 0.62, fall: 0.17, high: 900, heat: 0.4, old: 0.4 },
      hat: { base: 450, fall: 0.07, high: 5200, dust: 0.3, old: 0.3 },
      ride: { base: 395, fall: 0.5, high: 3600, dust: 0.12, bell: 0.05, old: 0.3 },
    },
    trap: {
      kick: { from: 230, to: 52, sweep: 50, fall: 0.34, amp: 1, click: 0.35, heat: 0.35 },
      snare: { tone: [225, 410], ring: 0.08, body: 0.35, air: 0.62, fall: 0.16, high: 1900, heat: 0.25, clap: 0.5 },
      hat: { base: 780, fall: 0.034, high: 9000, dust: 0.22 },
      clap: 1,
    },
    dusty: {
      kick: { from: 140, to: 55, sweep: 34, fall: 0.3, amp: 0.95, click: 0.12, heat: 0.3, old: 0.8 },
      snare: { tone: [172, 262], ring: 0.12, body: 0.5, air: 0.5, fall: 0.18, high: 700, heat: 0.3, old: 0.8 },
      hat: { base: 430, fall: 0.05, high: 5000, dust: 0.25, old: 0.7 },
    },
    hard: {
      kick: { from: 420, to: 51, sweep: 36, fall: 0.5, amp: 1, click: 0.5, heat: 0.95 },
      snare: { tone: [205, 390], ring: 0.16, body: 0.7, air: 0.8, fall: 0.26, high: 800, heat: 0.8 },
      hat: { base: 640, fall: 0.06, high: 6800, dust: 0.35, heat: 0.5 },
      clap: 1,
    },
  };
  var LOUD = { kick: 0.95, snare: 0.95, hat: 0.45, open: 0.45, ride: 0.3, clap: 0.8 };
  function drum(name, kit, len) {
    if (FILL[name]) return FILL[name](Math.max(0.05, len));
    if (!KIT[kit] || !KIT[kit][name === 'open' ? 'hat' : name]) return HIT[name]();
    var o = built(name, kit),
      top = 0,
      i;
    for (i = 0; i < o.length; i++) top = Math.max(top, Math.abs(o[i]));
    for (i = 0; i < o.length; i++) o[i] *= LOUD[name] / top;
    return o;
  }
  function built(name, kit) {
    var k = KIT[kit],
      p = k && k[name === 'open' ? 'hat' : name],
      o,
      a,
      i;
    if (name === 'kick') {
      o = room(p.fall + 0.05);
      thump(o, p.from, p.to, p.sweep, p.fall, p.amp);
      a = room(0.03);
      noise(a, p.click, 0.012);
      low(a, 6000, 6000, 1, 0.8);
      for (i = 0; i < a.length && i < o.length; i++) o[i] += a[i];
      if (p.heat) heat(o, p.heat);
      if (p.old) old(o, p.old);
      return fade(o, 0.0008, p.fall, 0.05);
    }
    if (name === 'snare') {
      o = room(p.fall + 0.08);
      a = room(p.fall + 0.08);
      noise(a, p.air * 0.7, p.fall * 1.25);
      noise(a, p.air * 0.6, 0.03);
      high(a, p.high);
      p.tone.forEach(function (f, i) {
        // the head drops a little when it is hit
        thump(o, f * 1.35, f, 70, p.ring / (1 + i * 0.3), p.body / (1 + i * 0.8));
      });
      for (i = 0; i < o.length; i++) o[i] += a[i];
      if (p.clap) {
        a = HIT.clap();
        for (i = 0; i < a.length && i < o.length; i++) o[i] += a[i] * p.clap;
      }
      if (p.heat) heat(o, p.heat);
      if (p.old) old(o, p.old);
      return fade(o, 0.0005, p.fall, 0.07);
    }
    if (name === 'clap') {
      o = room(0.36);
      a = room(0.36);
      [0, 0.009, 0.019, 0.028].forEach(function (t, i) {
        noise(a, i === 3 ? 0.7 : 0.55, i === 3 ? 0.24 : 0.02, Math.floor(t * RATE));
      });
      band(a, 1150, 1.2, o, 1.9);
      band(a, 2400, 1.6, o, 0.9);
      if (kit === 'hard') heat(o, 0.6);
      return fade(o, 0.001, 0.3, 0.06);
    }
    var fall = name === 'open' ? 0.45 : p.fall;
    o = room(fall + 0.03);
    metal(o, p.base, 1.3, fall);
    noise(o, p.dust * 2, fall);
    high(o, p.high);
    high(o, p.high * 0.7);
    if (p.bell) sine(o, 2950, p.bell, 0.4);
    if (p.heat) heat(o, p.heat);
    if (p.old) old(o, p.old);
    return fade(o, 0.0008, fall, 0.03);
  }
  function old(o, amount) {
    // through an old sampler: fewer steps, less top
    var hold = 0,
      n = 0,
      rate = 1 / (1 + amount * 1.6),
      i,
      steps = Math.pow(2, 12 - amount * 4);
    for (i = 0; i < o.length; i++) {
      n += rate;
      if (n >= 1) {
        n -= 1;
        hold = Math.round(o[i] * steps) / steps;
      }
      o[i] = hold;
    }
    low(o, 11000 - amount * 5000, 11000 - amount * 5000, 1, 0.75);
  }

  // The loop behind "chop": one bar played by our own drummer, with quiet hits in between, in a small room, at the song's speed.
  // [when in sixteenths, what, how hard]
  var GROOVE = [
    [0, 'kick', 1],
    [1.98, 'snare', 0.3],
    [3, 'kick', 0.8],
    [4, 'snare', 1],
    [5.98, 'snare', 0.36],
    [7, 'kick', 0.72],
    [8.02, 'kick', 0.9],
    [9, 'snare', 0.32],
    [10, 'tom', 0.5],
    [11, 'snare', 0.44],
    [12, 'snare', 1],
    [13, 'kick', 0.78],
    [14.02, 'snare', 0.5],
    [15, 'kick', 0.6],
    [0, 'ride', 0.8],
    [2, 'ride', 0.5],
    [4, 'ride', 0.72],
    [6, 'ride', 0.55],
    [8, 'ride', 0.76],
    [10, 'open', 0.42],
    [12, 'ride', 0.7],
    [14, 'ride', 0.62],
    [1, 'hat', 0.2],
    [5, 'hat', 0.24],
    [7, 'hat', 0.26],
    [9, 'hat', 0.2],
    [13, 'hat', 0.24],
    [15, 'hat', 0.3],
  ];
  function loop(kit, tempo) {
    var step = 60 / tempo / 4,
      n = Math.ceil(step * 16 * RATE),
      o = new Float32Array(n),
      wet = new Float32Array(n),
      tail = Math.ceil(0.09 * RATE);
    GROOVE.forEach(function (h, i) {
      var v = drum(h[1], kit || 'break', 0.2),
        at = Math.round((h[0] + (i % 3) * 0.012) * step * RATE),
        speed = 1 + ((i * 7) % 5) * 0.006 - 0.012; // no two hits are the same
      v = pitched(v, speed);
      for (var j = 0; j < v.length; j++)
        o[(at + j) % n] += v[j] * h[2] * (h[1] === 'kick' ? 0.62 : h[1] === 'snare' ? 0.85 : 0.75);
    });
    // a small, hard room
    [0.0113, 0.0171, 0.0237, 0.0311, 0.0419, 0.0573].forEach(function (d, k) {
      var s = Math.round(d * RATE),
        g = 0.2 * Math.pow(0.78, k) * (k % 2 ? -1 : 1);
      for (var j = 0; j < n; j++) wet[(j + s) % n] += o[j] * g;
    });
    low(wet, 5200, 5200, 1, 0.7);
    // brighter, with less rumble
    var top = o.slice();
    high(top, 2600);
    high(o, 55);
    for (var t = 0; t < n; t++) o[t] += top[t] * 0.9;
    // squeezed, so the quiet hits come up
    var env = 0,
      i,
      x;
    for (i = -tail; i < n; i++) {
      x = o[(i + n) % n] + wet[(i + n) % n];
      env = Math.max(Math.abs(x), env * 0.9994);
      if (i >= 0) o[i] = Math.tanh((x / (0.32 + env * 0.75)) * 0.75) * 0.95;
    }
    return o;
  }
  function pitched(v, speed) {
    if (Math.abs(speed - 1) < 1e-6) return v;
    var n = Math.max(1, Math.floor(v.length / speed)),
      o = new Float32Array(n),
      i,
      p,
      k;
    for (i = 0; i < n; i++) {
      p = i * speed;
      k = p | 0;
      o[i] = v[k] + ((k + 1 < v.length ? v[k + 1] : 0) - v[k]) * (p - k);
    }
    return o;
  }
  function backwards(v, n) {
    n = Math.min(n, v.length);
    var o = new Float32Array(n),
      i,
      e = Math.min(n, 200);
    for (i = 0; i < n; i++) o[i] = v[n - 1 - i];
    for (i = 0; i < e; i++) {
      o[i] *= i / e;
      o[n - 1 - i] *= i / 200;
    }
    return o;
  }

  // how much of a sound goes to the room, and how loud it is, when the page says nothing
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
    epiano: 0.22,
    glass: 0.4,
    choir: 0.4,
    synthstrings: 0.3,
    mallet: 0.25,
    brass: 0.2,
    guitar: 0.15,
    supersaw: 0.2,
    stab: 0.15,
    hoover: 0.12,
    clav: 0.12,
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
    epiano: 0.95,
    clav: 0.7,
    sub: 0.75,
    boom: 0.95,
    reese: 0.7,
    growl: 0.36,
    acid: 0.6,
    supersaw: 1.5,
    stab: 1.1,
    hoover: 0.4,
    glass: 0.9,
    synthstrings: 1.7,
    choir: 1.3,
    brass: 0.62,
    mallet: 0.9,
    guitar: 0.36,
    chop: 0.72,
  };

  // ---- one hit or note, worked out once and kept

  var kept = {},
    keptOrder = [],
    keptSize = 0;
  function voice(e, song, tempo, knobs) {
    var recipe = song.sounds[e.sound],
      len = Math.max(0.02, Math.round(e.len * 200) / 200),
      at = (knobs.attack || [-1])[0],
      re = (knobs.release || [-1])[0],
      key = [
        e.drum || e.sound,
        e.kit || '',
        e.note,
        e.drum && len < 0.12 ? 0 : len,
        e.to || 0,
        e.pitch,
        e.back ? Math.round((e.step || e.len) * 1000) : 0,
        e.slice === undefined ? '' : e.slice + '/' + e.pieces + '/' + tempo,
        at,
        re,
        recipe ? JSON.stringify(recipe) : '',
      ].join(' '),
      v = kept[key];
    if (v) return v;
    seed = 7;
    shape = at >= 0 || re >= 0 ? { attack: at >= 0 ? at / 1000 : -1, release: re >= 0 ? re / 1000 : -1 } : null;
    ring = !e.drum && shape && shape.release > 0 ? shape.release : 0;
    var f = hertz(e.note + (e.drum || e.slice !== undefined ? 0 : e.pitch)),
      to = e.to ? hertz(e.to + e.pitch) : 0,
      speed = Math.pow(2, e.pitch / 12),
      s;
    if (e.drum) {
      ring = 0;
      if (shape) shape.attack = -1;
      v = pitched(drum(e.drum, e.kit, len), speed);
      if (e.back) v = backwards(v, Math.max(200, (e.step || 0.2) * RATE));
    } else if (e.slice !== undefined) {
      s =
        e.sound === 'chop'
          ? [kept['loop' + e.kit + tempo] || (kept['loop' + e.kit + tempo] = loop(e.kit, tempo))]
          : song.wave[e.sound];
      v = s
        ? s.map(function (w) {
            return slice(
              w,
              e.slice < 0 ? 0 : e.slice,
              e.slice < 0 ? 1 : e.pieces,
              speed,
              len,
              e.back,
              e.sound === 'chop'
            );
          })
        : new Float32Array(1);
    } else if (song.wave[e.sound]) {
      v = song.wave[e.sound].map(function (w) {
        w = pitched(w, Math.pow(2, (e.note + e.pitch - 60) / 12));
        w = w.slice(0, Math.min(w.length, Math.ceil((len + 0.05 + ring) * RATE)));
        if (e.back) w = backwards(w, w.length);
        return fade(w, 0.001, len, 0.05);
      });
    } else {
      if (recipe) v = made(like(recipe), f, len, to);
      else if (MADE[e.sound]) v = made(MADE[e.sound], f, len, to);
      else v = PLAY[e.sound](f, len, to);
      if (to && !recipe && !MADE[e.sound] && e.sound !== 'boom' && e.sound !== 'growl') v = slid(v, f, to, len);
      if (e.back)
        v = (v.length === 2 ? v : [v]).map(function (w) {
          return backwards(w, Math.round(len * RATE));
        });
    }
    if (v.length !== 2 || !v[0].length) v = v.length === 1 && v[0].length ? [v[0], v[0]] : [v, v];
    ring = 0;
    shape = null;
    kept[key] = v;
    keptOrder.push(key);
    keptSize += v[0].length * (v[0] === v[1] ? 1 : 2);
    while (keptSize > 5e7 && keptOrder.length > 1) {
      s = kept[keptOrder[0]];
      keptSize -= s[0].length * (s[0] === s[1] ? 1 : 2);
      delete kept[keptOrder.shift()];
    }
    return v;
  }
  function like(r) {
    if (!r.like) return plain(r);
    var o = {},
      b = MADE[r.like] || { waves: ['saw'] };
    Object.keys(b).forEach(function (k) {
      o[k] = b[k];
    });
    r = plain(r);
    Object.keys(r).forEach(function (k) {
      if (k !== 'waves' || r.waves.length) o[k] = r[k];
    });
    return o;
  }
  function plain(r) {
    var o = {};
    Object.keys(r).forEach(function (k) {
      o[k] = k === 'waves' || k === 'voices' || k === 'like' || !Array.isArray(r[k]) ? r[k] : r[k][0];
    });
    return o;
  }
  function slid(v, f, to, len) {
    // bends a finished note, for sounds that cannot slide themselves
    var o = new Float32Array(v.length),
      p = 0,
      i,
      k,
      g = Math.log(to / f),
      n = len * RATE;
    for (i = 0; i < o.length; i++) {
      k = p | 0;
      if (k + 1 >= v.length) break;
      o[i] = v[k] + (v[k + 1] - v[k]) * (p - k);
      p += Math.exp(g * bent(i / n));
    }
    return fade(o, 0.0005, len, 0.08);
  }
  function slice(w, n, pieces, speed, len, back, wraps) {
    var from = Math.floor((w.length * n) / pieces),
      size = Math.min(Math.ceil((len + 0.004) * RATE), wraps ? 1e9 : Math.floor((w.length - from) / speed)),
      o = new Float32Array(Math.max(1, size)),
      i,
      p,
      k,
      e = Math.min(180, size >> 1);
    for (i = 0; i < size; i++) {
      p = from + i * speed;
      k = p | 0;
      o[i] = w[k % w.length] + (w[(k + 1) % w.length] - w[k % w.length]) * (p - k);
    }
    if (back) o = backwards(o, size);
    for (i = 0; i < e; i++) {
      o[size - 1 - i] *= i / e;
      if (i < 24) o[i] *= i / 24;
    }
    return o;
  }

  // ---- the mixer

  function Track() {
    return {
      L: new Float32Array(RATE * 4),
      R: new Float32Array(RATE * 4),
      used: 0, // how far into the future there is sound
      f1: [0, 0, 0, 0],
      f2: [0, 0, 0, 0],
      hold: [0, 0, 0],
      turn: 0,
      wob: 0,
      gate: 0,
      chL: null,
      chR: null,
      chP: 0,
      chT: 0,
      open: 1,
      knobs: {},
      wet: 0,
    };
  }
  function put(t, v, at, gl, gr) {
    // adds a note to a track, also past the end of the bar
    var n = v[0].length,
      need = at + n,
      i,
      a = v[0],
      b = v[1],
      L = t.L,
      R = t.R,
      s = 0;
    if (need > L.length) {
      L = new Float32Array(need + RATE * 4);
      R = new Float32Array(need + RATE * 4);
      L.set(t.L);
      R.set(t.R);
      t.L = L;
      t.R = R;
    }
    if (at < 0) s = -at;
    for (i = s; i < n; i++) {
      L[at + i] += a[i] * gl;
      R[at + i] += b[i] * gr;
    }
    if (need > t.used) t.used = need;
  }
  function shift(t, n) {
    t.L.copyWithin(0, n);
    t.R.copyWithin(0, n);
    t.L.fill(0, Math.max(0, t.L.length - n));
    t.R.fill(0, Math.max(0, t.R.length - n));
    t.used = Math.max(0, t.used - n);
  }
  function filter(L, R, n, s, from, to, res, kind) {
    // low-pass or high-pass, moving smoothly; cuts are in hertz, as functions of the place in the bar
    var k = 2 - 1.93 * Math.pow(res / 100, 0.6),
      g = 0,
      a1 = 0,
      a2 = 0,
      s1 = s[0],
      s2 = s[1],
      s3 = s[2],
      s4 = s[3],
      v1,
      v2,
      v3,
      x,
      i,
      down = 1 - res / 260;
    for (i = 0; i < n; i++) {
      if (!(i & 15)) {
        g = Math.tan(Math.PI * clamp((typeof from === 'number' ? from : from[i >> 4]) / RATE, 0.0002, 0.46));
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
      }
      x = L[i];
      v3 = x - s2;
      v1 = a1 * s1 + a2 * v3;
      v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      L[i] = kind ? x - k * v1 - v2 : v2 * down;
      x = R[i];
      v3 = x - s4;
      v1 = a1 * s3 + a2 * v3;
      v2 = s4 + g * v1;
      s3 = 2 * v1 - s3;
      s4 = 2 * v2 - s4;
      R[i] = kind ? x - k * v1 - v2 : v2 * down;
    }
    s[0] = s1;
    s[1] = s2;
    s[2] = s3;
    s[3] = s4;
  }
  function crush(L, R, n, amount, s) {
    // fewer steps up and down, and fewer in time
    var rate = Math.pow(1 - (amount / 100) * 0.94, 1.6),
      steps = Math.pow(2, 13 - (amount / 100) * 10.5),
      i;
    for (i = 0; i < n; i++) {
      s[2] += rate;
      if (s[2] >= 1) {
        s[2] -= Math.floor(s[2]);
        s[0] = Math.round(L[i] * steps) / steps;
        s[1] = Math.round(R[i] * steps) / steps;
      }
      L[i] = s[0];
      R[i] = s[1];
    }
  }
  function drive(L, R, n, from, to) {
    var i,
      d,
      g = 1,
      c = 1;
    for (i = 0; i < n; i++) {
      if (!(i & 63)) {
        d = (from + ((to - from) * i) / n) / 100;
        g = 1 + d * d * 34;
        c = (0.3 * (1 + d * 0.5)) / Math.tanh(0.3 * g); // about as loud as before
        if (d < 0.004) {
          g = 1;
          c = 0;
        }
      }
      if (c) {
        L[i] = Math.tanh(L[i] * g) * c;
        R[i] = Math.tanh(R[i] * g) * c;
      }
    }
  }
  function chorus(t, L, R, n, amount) {
    if (!t.chL) {
      t.chL = new Float32Array(2048);
      t.chR = new Float32Array(2048);
    }
    var a = t.chL,
      b = t.chR,
      p = t.chP,
      w = (TAU * 0.55) / RATE,
      g = (amount / 100) * 0.75,
      i,
      d,
      k,
      q,
      l,
      r;
    for (i = 0; i < n; i++) {
      a[p] = L[i];
      b[p] = R[i];
      t.chT += w;
      d = 700 + 260 * Math.sin(t.chT);
      k = d | 0;
      q = d - k;
      l = a[(p - k + 2048) & 2047] * (1 - q) + a[(p - k + 2047) & 2047] * q;
      d = 820 + 260 * Math.sin(t.chT * 1.13 + 2);
      k = d | 0;
      q = d - k;
      r = b[(p - k + 2048) & 2047] * (1 - q) + b[(p - k + 2047) & 2047] * q;
      L[i] = L[i] * (1 - g * 0.3) + l * g;
      R[i] = R[i] * (1 - g * 0.3) + r * g;
      p = (p + 1) & 2047;
    }
    t.chP = p;
    if (t.chT > TAU * 100000) t.chT = 0;
  }

  function Reverb() {
    // eight lines that feed each other
    var sizes = [1423, 1637, 1871, 2053, 2311, 2593, 2857, 3203],
      lines = sizes.map(function (n) {
        return new Float32Array(Math.ceil(n * 2.2) + 8);
      }),
      ps = new Int32Array(8),
      ds = new Float32Array(8),
      y = new Float32Array(8),
      pre = new Float32Array(4096),
      pp = 0,
      dif = [new Float32Array(347), new Float32Array(521)],
      dp = [0, 0];
    return function (S, L, R, n, space) {
      var size = 0.55 + space * 0.0125,
        ns = sizes.map(function (x, i) {
          return Math.min(lines[i].length - 1, Math.floor(x * size));
        }),
        time = 0.5 + Math.pow(space / 100, 1.6) * 7.5,
        gs = ns.map(function (x) {
          return Math.pow(0.001, x / RATE / time);
        }),
        damp = 0.3 + (1 - space / 100) * 0.15,
        i,
        j,
        x,
        sum,
        l,
        r,
        q,
        early = Math.floor(300 + space * 11);
      for (i = 0; i < n; i++) {
        pre[pp] = S[i];
        x = pre[(pp - early + 4096) & 4095];
        pp = (pp + 1) & 4095;
        for (j = 0; j < 2; j++) {
          q = dif[j][dp[j]];
          dif[j][dp[j]] = x + q * 0.6;
          x = q - (x + q * 0.6) * 0.6;
          if (++dp[j] >= dif[j].length) dp[j] = 0;
        }
        sum = 0;
        for (j = 0; j < 8; j++) {
          if (ps[j] >= ns[j]) ps[j] = 0;
          q = lines[j][ps[j]];
          ds[j] += (q - ds[j]) * (1 - damp);
          y[j] = ds[j] * gs[j];
          sum += y[j];
        }
        sum *= 0.25;
        l = r = 0;
        for (j = 0; j < 8; j++) {
          lines[j][ps[j]] = x * (j & 1 ? 0.35 : -0.35) + y[j] - sum;
          ps[j]++;
          if (j & 1) l += j & 2 ? y[j] : -y[j];
          else r += j & 2 ? y[j] : -y[j];
        }
        L[i] += l;
        R[i] += r;
      }
    };
  }
  function Delay() {
    // echoes that jump from side to side and get darker
    var N = 1 << 18,
      a = new Float32Array(N),
      b = new Float32Array(N),
      p = 0,
      len = 0,
      fa = 0,
      fb = 0;
    return function (S, L, R, n, sec, repeats, wet) {
      var want = clamp(sec * RATE, 200, N - 10),
        i,
        k,
        q,
        x,
        y;
      if (!len) len = want;
      for (i = 0; i < n; i++) {
        len += (want - len) * 0.0004;
        k = len | 0;
        q = len - k;
        x = a[(p - k + N) & (N - 1)] * (1 - q) + a[(p - k - 1 + N) & (N - 1)] * q;
        y = b[(p - k + N) & (N - 1)] * (1 - q) + b[(p - k - 1 + N) & (N - 1)] * q;
        fa += (x - fa) * 0.42;
        fb += (y - fb) * 0.42;
        a[p] = S[i] + fb * repeats;
        b[p] = fa * (repeats > 0.05 ? 1 : 0);
        p = (p + 1) & (N - 1);
        L[i] += x;
        R[i] += y * 0.9;
        wet[i] += (x + y) * 0.12;
      }
    };
  }
  function Limiter() {
    // looks a little ahead, so loud places are turned down before they come
    var N = 256,
      a = new Float32Array(N),
      b = new Float32Array(N),
      p = 0,
      g = 1,
      slow = 0,
      hold = 0,
      top = 0;
    return function (L, R, n, loud) {
      var push = Math.pow(10, (loud / 100) * 0.85),
        i,
        x,
        y,
        m,
        want,
        c;
      for (i = 0; i < n; i++) {
        x = L[i] * push;
        y = R[i] * push;
        if (loud > 0) {
          // glue: a slow squeeze above a quarter
          m = x < 0 ? -x : x;
          c = y < 0 ? -y : y;
          if (c > m) m = c;
          slow += (m - slow) * (m > slow ? 0.004 : 0.00012);
          if (slow > 0.3) {
            c = Math.pow(slow / 0.3, -0.5);
            x *= c;
            y *= c;
          }
        }
        m = Math.max(Math.abs(x), Math.abs(y));
        if (m > top || --hold < 0) {
          top = m;
          hold = N;
        }
        want = top > 0.8 ? 0.8 / top : 1;
        g += (want - g) * (want < g ? 0.03 : 0.0002);
        L[i] = bend(a[p] * g);
        R[i] = bend(b[p] * g);
        a[p] = x;
        b[p] = y;
        p = (p + 1) & (N - 1);
      }
    };
  }
  function bend(x) {
    var a = x < 0 ? -x : x;
    if (a > 0.82) {
      a = 0.82 + 0.07 * Math.tanh((a - 0.82) / 0.07);
      return x < 0 ? -a : a;
    }
    return x;
  } // what still comes through bends instead of breaking

  // Plays a song into blocks of sound, one bar at a time. What rings on is kept for the next bar.
  function Desk() {
    var tracks = {},
      reverb = Reverb(),
      delay = Delay(),
      limiter = Limiter(),
      master = Track(),
      sinceKick = 9,
      owed = 0,
      tape = [new Float32Array(4096), new Float32Array(4096), 0, 0];
    function knob(k, name, spec, x) {
      var v = k[name];
      return v ? v[0] + (v[1] - v[0]) * x : spec[2];
    }
    // cut goes evenly in pitch, not in hertz
    function cuts(k, n, x0, x1, whole, t, spec) {
      var v = k.cut || [spec.cut[2], spec.cut[2]],
        w = k.wobble,
        m = (n >> 4) + 1,
        a = new Float32Array(m),
        i,
        x,
        f;
      for (i = 0; i < m; i++) {
        x = x0 + ((x1 - x0) * i) / m;
        f = v[0] * Math.pow(v[1] / v[0], x);
        if (w) {
          t.wob += whole / m / (w[0] + (w[1] - w[0]) * x);
          f = 90 * Math.pow(Math.min(f, 9000) / 90, 0.5 - 0.5 * Math.cos(TAU * t.wob));
        }
        a[i] = f;
      }
      return a;
    }
    function treat(t, L, R, n, x0, x1, whole, spec, kicks) {
      var k = t.knobs,
        i,
        a,
        b,
        c,
        v;
      if (k.crush) {
        a = knob(k, 'crush', spec.crush, (x0 + x1) / 2);
        if (a > 0) crush(L, R, n, a, t.hold);
      }
      if (k.drive) drive(L, R, n, knob(k, 'drive', spec.drive, x0), knob(k, 'drive', spec.drive, x1));
      if (k.lowcut) {
        v = k.lowcut;
        c = new Float32Array((n >> 4) + 1);
        for (i = 0; i < c.length; i++) c[i] = v[0] * Math.pow(v[1] / v[0], x0 + ((x1 - x0) * i) / c.length);
        filter(L, R, n, t.f2, c, 0, 25, 1);
      }
      if (k.cut || k.wobble)
        filter(L, R, n, t.f1, cuts(k, n, x0, x1, whole, t, spec), 0, knob(k, 'res', spec.res, (x0 + x1) / 2), 0);
      if (k.gate)
        for (i = 0; i < n; i++) {
          t.gate += whole / n / (k.gate[0] + (k.gate[1] - k.gate[0]) * (x0 + ((x1 - x0) * i) / n));
          t.gate -= Math.floor(t.gate);
          t.open += ((t.gate < 0.55 ? 1 : 0) - t.open) * 0.012;
          L[i] *= t.open;
          R[i] *= t.open;
        }
      if (k.chorus) {
        a = knob(k, 'chorus', spec.chorus, (x0 + x1) / 2);
        if (a > 0) chorus(t, L, R, n, a);
      }
      if (k.duck)
        for (i = 0; i < n; i++) {
          a = 1 - kicks[i] * (k.duck[0] / 100);
          L[i] *= a;
          R[i] *= a;
        }
      if (k.width) {
        a = knob(k, 'width', spec.width, (x0 + x1) / 2) / 100;
        for (i = 0; i < n; i++) {
          b = (L[i] + R[i]) * 0.5;
          c = (L[i] - R[i]) * 0.5 * a;
          L[i] = b + c;
          R[i] = b - c;
        }
      }
      if (k.volume || k.pan)
        for (i = 0; i < n; i++) {
          v = x0 + ((x1 - x0) * i) / n;
          a = knob(k, 'volume', spec.volume, v) / 100;
          b = k.pan ? knob(k, 'pan', spec.pan, v) / 100 : 0;
          L[i] *= a * Math.min(1, 1 - b);
          R[i] *= a * Math.min(1, 1 + b);
        }
    }

    function bar(song, score, where, tick, only) {
      var sec = score.barSeconds(song, where),
        tempo = score.of(song, where, 'tempo'),
        beats = score.of(song, where, 'beats'),
        sect = song.sections[where.section],
        n,
        events = score.barEvents(song, where, tick),
        x0 = where.bar / sect.length,
        x1 = (where.bar + 1) / sect.length,
        whole = beats / 4,
        volume = song.volume / 100,
        now = {},
        peaks = {},
        i;
      owed += sec * RATE;
      n = Math.floor(owed);
      owed -= n;
      // the master of a part goes over the master of the song
      var mk = {};
      [song.master, sect.master || {}].forEach(function (m) {
        Object.keys(m).forEach(function (k) {
          mk[k] = m[k];
        });
      });
      // tracks: which ones play now, and how they are set
      sect.all.forEach(function (t) {
        now[t.id] = t;
      });
      var opens = events.filter(function (e) {
          return e.drum === 'hat';
        }),
        kicks = new Float32Array(n),
        kickAt = [];
      events.forEach(function (e) {
        var src = now[e.id],
          t = tracks[e.track] || (tracks[e.track] = Track()),
          w = src.words,
          k = src.knobs,
          v,
          g,
          pan = w.left ? -0.6 : w.right ? 0.6 : 0,
          at = Math.round(e.at * RATE);
        if (where.bar === 0 && t.place !== where.place) {
          t.place = where.place;
          t.wob = 0;
          t.gate = 0;
        }
        t.knobs = k;
        t.wet = k.reverb ? -1 : WET[e.sound] === undefined ? 0.05 : WET[e.sound];
        t.name = src.drum || src.sound;
        v = voice(e, song, tempo, k);
        if (e.drum === 'kick') kickAt.push(at);
        if (e.drum === 'open') {
          // a closed hat stops an open one
          opens.forEach(function (h) {
            if (h.at > e.at + 0.01 && h.at < e.at + v[0].length / RATE) {
              var c = Math.round((h.at - e.at) * RATE),
                o = v[0].slice(0, Math.min(v[0].length, c + 300));
              for (var j = 0; j < 300 && c + j < o.length; j++) o[c + j] *= 1 - j / 300;
              v = [o, o];
            }
          });
        }
        g = e.vel * (LEVEL[song.sounds[e.sound] ? song.sounds[e.sound].like : e.sound] || 0.8) * 0.6;
        put(t, v, at, g * Math.min(1, 1 - pan), g * Math.min(1, 1 + pan));
        if (w.echo)
          [0.45, 0.22, 0.1].forEach(function (a, c) {
            var p = clamp(pan + (c % 2 ? -0.35 : 0.35), -1, 1);
            put(
              t,
              v,
              at + Math.round((sec / beats) * 0.75 * (c + 1) * RATE),
              g * a * Math.min(1, 1 - p),
              g * a * Math.min(1, 1 + p)
            );
          });
      });
      kickAt.sort(function (a, b) {
        return a - b;
      });
      // what ducks goes down with each kick and comes back within a beat
      var back = 1 / ((60 / Math.max(tempo, 60)) * 0.75 * RATE),
        j = 0,
        x;
      for (i = 0; i < n; i++) {
        if (j < kickAt.length && i >= kickAt[j]) {
          sinceKick = 0;
          j++;
        }
        x = sinceKick * back;
        kicks[i] = x < 1 ? (1 - x) * (1 - x) * Math.min(1, sinceKick / 90 + 0.2) : 0;
        sinceKick++;
      }

      var L = new Float32Array(n),
        R = new Float32Array(n),
        S = new Float32Array(n),
        D = new Float32Array(n),
        stems = only ? {} : null;
      Object.keys(tracks).forEach(function (key) {
        var t = tracks[key],
          a,
          b,
          k = t.knobs,
          p = 0,
          i,
          rev,
          del;
        if (!t.used) {
          if (++t.idle > 40) delete tracks[key];
          return;
        }
        t.idle = 0;
        if (t.L.length < n) put(t, [new Float32Array(1), new Float32Array(1)], n, 0, 0);
        a = t.L.subarray(0, n);
        b = t.R.subarray(0, n);
        treat(t, a, b, n, x0, x1, whole, score.KNOBS, kicks);
        rev = t.wet < 0 ? 0 : t.wet;
        for (i = 0; i < n; i++) {
          L[i] += a[i];
          R[i] += b[i];
          x = a[i] < 0 ? -a[i] : a[i];
          if (x > p) p = x;
          if (t.wet < 0 && !(i & 63))
            rev = Math.pow(knob(k, 'reverb', score.KNOBS.reverb, x0 + ((x1 - x0) * i) / n) / 100, 1.3) * 1.3;
          S[i] += (a[i] + b[i]) * 0.5 * rev;
        }
        if (k.delay)
          for (i = 0; i < n; i++) {
            if (!(i & 63))
              del = Math.pow(knob(k, 'delay', score.KNOBS.delay, x0 + ((x1 - x0) * i) / n) / 100, 1.2) * 0.9;
            D[i] += (a[i] + b[i]) * 0.5 * del;
          }
        if (stems) stems[key] = [a.slice(), b.slice()];
        peaks[t.name] = Math.max(peaks[t.name] || 0, p);
        shift(t, n);
      });
      var set = score.MASTER,
        time = (mk.time || [3 / 16])[0];
      delay(D, L, R, n, (time * 240) / tempo, (mk.repeats || [set.repeats[2]])[0] / 100, S);
      reverb(S, L, R, n, (mk.space || [set.space[2]])[0]);
      master.knobs = mk;
      treat(master, L, R, n, x0, x1, whole, set, kicks);
      if (mk.tape) wow(L, R, n, knob(mk, 'tape', set.tape, (x0 + x1) / 2));
      for (i = 0; i < n; i++) {
        L[i] *= volume;
        R[i] *= volume;
      }
      limiter(L, R, n, mk.loud ? knob(mk, 'loud', set.loud, (x0 + x1) / 2) : 0);
      return { L: L, R: R, n: n, peaks: peaks, stems: stems };
    }
    function wow(L, R, n, amount) {
      // a tape that does not run evenly
      var a = tape[0],
        b = tape[1],
        i,
        d,
        k,
        q,
        p;
      for (i = 0; i < n; i++) {
        p = tape[2];
        a[p] = L[i];
        b[p] = R[i];
        tape[3] += 1 / RATE;
        d = 20 + amount * (4 + 2.6 * Math.sin(TAU * 0.6 * tape[3]) + 0.5 * Math.sin(TAU * 6.1 * tape[3]));
        k = d | 0;
        q = d - k;
        L[i] = a[(p - k + 4096) & 4095] * (1 - q) + a[(p - k + 4095) & 4095] * q;
        R[i] = b[(p - k + 4096) & 4095] * (1 - q) + b[(p - k + 4095) & 4095] * q;
        tape[2] = (p + 1) & 4095;
      }
    }
    function quiet() {
      // is there still something ringing?
      return Object.keys(tracks).every(function (k) {
        return !tracks[k].used;
      });
    }
    return { bar: bar, quiet: quiet };
  }

  // ---- sound files

  function pack(L, R) {
    // sound as the bytes of a file
    var b = new Uint8Array(L.length * 4),
      p = 0,
      i,
      v;
    for (i = 0; i < L.length; i++) {
      v = Math.round(clamp(L[i], -1, 1) * 32767);
      b[p++] = v & 255;
      b[p++] = (v >> 8) & 255;
      v = Math.round(clamp(R[i], -1, 1) * 32767);
      b[p++] = v & 255;
      b[p++] = (v >> 8) & 255;
    }
    return b;
  }
  function wav(parts) {
    // [bytes, or how many silent ones] -> a whole file
    var size = parts.reduce(function (n, p) {
        return n + (p.length === undefined ? p : p.length);
      }, 0),
      b = new Uint8Array(44 + size),
      d = new DataView(b.buffer),
      at = 44;
    function word(at, s) {
      for (var i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i);
    }
    word(0, 'RIFF');
    word(8, 'WAVEfmt ');
    word(36, 'data');
    d.setUint32(4, 36 + size, true);
    d.setUint32(16, 16, true);
    d.setUint16(20, 1, true);
    d.setUint16(22, 2, true);
    d.setUint32(24, RATE, true);
    d.setUint32(28, RATE * 4, true);
    d.setUint16(32, 4, true);
    d.setUint16(34, 16, true);
    d.setUint32(40, size, true);
    parts.forEach(function (p) {
      if (p.length === undefined) at += p;
      else {
        b.set(p, at);
        at += p.length;
      }
    });
    return b;
  }
  function unwav(b) {
    // a sound file of the user's, already turned into this shape by macOS -> [left, right]
    var d = new DataView(b.buffer, b.byteOffset, b.byteLength),
      p = 12,
      n,
      i,
      L,
      R;
    while (p + 8 <= b.length) {
      n = d.getUint32(p + 4, true);
      if (b[p] === 100 && b[p + 1] === 97 && b[p + 2] === 116 && b[p + 3] === 97) {
        n = Math.min(n, b.length - p - 8) >> 2;
        L = new Float32Array(n);
        R = new Float32Array(n);
        for (i = 0; i < n; i++) {
          L[i] = d.getInt16(p + 8 + i * 4, true) / 32768;
          R[i] = d.getInt16(p + 10 + i * 4, true) / 32768;
        }
        return [L, R];
      }
      p += 8 + n + (n & 1);
    }
    return null;
  }

  return {
    RATE: RATE,
    Desk: Desk,
    pack: pack,
    wav: wav,
    unwav: unwav,
    voice: voice,
    KIT: KIT,
    PLAY: PLAY,
    MADE: MADE,
    HIT: HIT,
    FILL: FILL,
    hertz: hertz,
  };
}

// Runs outside Notepad4Mac, in macOS's own JavaScript program. args: the folder to work in, and "play" or "save".
//   play: song.json says what to play. Makes one bar at a time as bar1.wav, bar2.wav ... and lists them in made.json,
//         always a little ahead of the player, which writes what it plays in now.json.
//   save: makes song.wav of the whole song, and one file for each track if asked.
function Worker(args) {
  var score = Score(),
    engine = Engine(),
    dir = args[0] + '/',
    R = engine.RATE;
  function look(name) {
    try {
      return JSON.parse(readFile(dir + name));
    } catch (e) {
      return null;
    }
  }
  function open(job) {
    var song = score.read(job.text);
    song.wave = {};
    Object.keys(song.samples).forEach(function (name) {
      try {
        song.wave[name] = engine.unwav(readFile(dir + job.samples[name], 'binary'));
      } catch (e) {}
      if (!song.wave[name]) song.wave[name] = [new Float32Array(2), new Float32Array(2)];
    });
    song.id = job.id;
    if (job.loop !== undefined && job.loop !== null) {
      var part = song.bars.filter(function (b) {
        return b.place === job.loop;
      });
      if (part.length) song.bars = part;
    }
    return song;
  }

  if (args[1] === 'play') {
    var song = null,
      desk = engine.Desk(),
      tick = 0,
      index = 0,
      last = null,
      n = 0,
      made = [],
      lost = 0,
      jumped = 0,
      slowest = 0.3,
      job,
      now;
    for (;;) {
      job = look('song.json');
      if (job) lost = 0;
      if ((job && job.stop) || (!job && ++lost > 100)) return;
      var beat = look('beat.json');
      if (beat && Date.now() - beat.beat > 30000) return;
      if (job && (!song || job.id !== song.id)) {
        song = open(job);
        // go on where we were, also when bars came or went; or jump to the part that was asked for
        index = 0;
        song.bars.forEach(function (b, i) {
          if (
            job.jump !== jumped ? b.place === job.place && !b.bar : last && b.place === last.place && b.bar === last.bar
          )
            index = job.jump !== jumped ? i : i + 1;
        });
        jumped = job.jump;
      }
      now = look('now.json');
      // how much sound is ready and not yet played
      var left = 0;
      if (made.length) {
        var end = made[made.length - 1],
          at = now && now.at ? now.at[end.n] : 0;
        left = at ? (at - Date.now()) / 1000 + end.sec : made.length > 1 ? 9 : 0.5;
      }
      if (!song || !song.bars.length || left > Math.max(0.9, slowest * 2.5 + 0.35)) {
        sleepSeconds(0.02);
        continue;
      }
      var began = Date.now(),
        i = index % song.bars.length,
        where = song.bars[i],
        bar = desk.bar(song, score, where, tick, false);
      n++;
      writeFile(dir + 'bar' + n + '.wav', engine.wav([engine.pack(bar.L, bar.R)]));
      made.push({
        n: n,
        file: 'bar' + n + '.wav',
        sec: bar.n / R,
        section: where.section,
        bar: where.bar,
        place: where.place,
        tick: tick,
        id: song.id,
        peaks: bar.peaks,
      });
      if (made.length > 16) made.shift();
      writeFile(dir + 'made.json', JSON.stringify(made));
      tick++;
      index = i + 1;
      last = where;
      slowest = Math.max((Date.now() - began) / 1000, slowest * 0.8);
    }
  }

  // save
  var task = look('song.json'),
    whole = open(task),
    table = engine.Desk(),
    parts = [],
    stems = {},
    order = [],
    frames = 0,
    out,
    k,
    e,
    loudest;
  function keep(name, bytes) {
    var s = stems[name];
    if (!s) {
      s = stems[name] = { parts: [], at: 0 };
      order.push(name);
    }
    if (s.at < frames * 4) s.parts.push(frames * 4 - s.at);
    s.parts.push(bytes);
    s.at = frames * 4 + bytes.length;
  }
  function add(bar) {
    parts.push(engine.pack(bar.L, bar.R));
    if (bar.stems)
      Object.keys(bar.stems).forEach(function (name) {
        keep(name, engine.pack(bar.stems[name][0], bar.stems[name][1]));
      });
    frames += bar.n;
  }
  for (k = 0; k < whole.bars.length; k++) {
    add(table.bar(whole, score, whole.bars[k], k, !!task.stems));
    if (!(k & 3)) writeFile(dir + 'progress', String(Math.round((k / whole.bars.length) * 100)));
  }
  // let the last sounds ring out
  var end = whole.bars[whole.bars.length - 1],
    empty = {};
  Object.keys(whole).forEach(function (x) {
    empty[x] = whole[x];
  });
  empty.sections = whole.sections.map(function (s) {
    var c = {};
    Object.keys(s).forEach(function (x) {
      c[x] = s[x];
    });
    c.all = [];
    return c;
  });
  for (k = 0; k < 12; k++) {
    out = table.bar(empty, score, end, k, !!task.stems);
    loudest = 0;
    for (e = 0; e < out.n; e++) loudest = Math.max(loudest, Math.abs(out.L[e]), Math.abs(out.R[e]));
    if (loudest < 0.0007) break;
    add(out);
    if (table.quiet() && loudest < 0.002) break;
  }
  writeFile(dir + 'song.wav', engine.wav(parts));
  order.forEach(function (name, i) {
    var s = stems[name];
    if (s.at < frames * 4) s.parts.push(frames * 4 - s.at);
    // "0/chop/1" is the first chop track of the first part
    var bits = name.split('/');
    writeFile(
      dir +
        'stem ' +
        (whole.sections[bits[0]].name || 'song').replace(/[^\w -]/g, '') +
        ' - ' +
        bits[1] +
        (bits[2] > 1 ? ' ' + bits[2] : '') +
        '.wav',
      engine.wav(s.parts)
    );
    s.parts = null;
  });
  // every file has this many bytes; one that is shorter did not fit on the disk, which writeFile does not tell
  writeFile(dir + 'size', String(44 + frames * 4));
  writeFile(dir + 'progress', '100');
}

// Plays the bars that the worker makes, one right after the other. Runs in macOS's osascript, which can reach the sound system.
// It stops by itself when told to, when Notepad4Mac quits, or when nothing has been heard from the plugin for a while.
// Then it removes the folder.
function Player(dir, log) {
  ObjC.import('AVFoundation');
  ObjC.bindFunction('getppid', ['int', []]);
  var RATE = 44100,
    parent = $.getppid(),
    engine = $.AVAudioEngine.alloc.init,
    node = $.AVAudioPlayerNode.alloc.init,
    format = $.AVAudioFormat.alloc.initStandardFormatWithSampleRateChannels(RATE, 2),
    ready = [], // the bars that were handed over: { n, at (sample), frames, buffer }
    next = 1,
    end = 0,
    heard = Date.now(),
    wrote = '',
    files = $.NSFileManager.defaultManager,
    notes = [],
    stop = false,
    v;
  function nap(s) {
    $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s));
  }
  function look(name) {
    try {
      return JSON.parse(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(dir + '/' + name, 4, null)));
    } catch (e) {
      return null;
    }
  }
  function sample() {
    var t = node.lastRenderTime,
      p = t && !t.isNil() ? node.playerTimeForNodeTime(t) : null;
    return p && !p.isNil() ? Number(p.sampleTime) : -1;
  }
  function begin() {
    engine.connectToFormat(node, engine.mainMixerNode, format);
    engine.prepare;
    if (!engine.startAndReturnError(null)) return false;
    node.play;
    for (var i = 0; i < 100 && sample() < 0; i++) nap(0.01);
    return true;
  }
  function hand(bar) {
    // the call with nothing to do afterwards, which osascript can only make this way
    var now = Math.max(0, sample());
    bar.at = Math.max(end, now + 900);
    if (bar.at > end + 1 && ready.length) notes.push('gap before ' + bar.n);
    end = bar.at + bar.frames;
    node.performSelectorWithObjectWithObject('scheduleBuffer:completionHandler:', bar.buffer, $());
  }
  engine.attachNode(node);
  if (log) engine.mainMixerNode.outputVolume = 0;
  if (!begin()) return 'This Mac has no sound output.';
  while (!stop && Date.now() - heard < 30000 && $.getppid() === parent) {
    var beat = look('beat.json'),
      made = look('made.json') || [],
      job = look('song.json');
    if (beat) heard = Math.max(heard, beat.beat);
    if (job && job.stop) break;
    if (!engine.running) {
      // other headphones, or a screen with speakers: start again there with what was not played yet
      var place = ready.filter(function (b) {
        return b.wall + (b.frames / RATE) * 1000 > Date.now();
      });
      node.stop;
      end = 0;
      if (!begin()) {
        nap(0.5);
        continue;
      }
      notes.push('started again');
      ready = place;
      place.forEach(hand);
    }
    made.forEach(function (m) {
      if (m.n !== next) return;
      var path = dir + '/' + m.file,
        f = $.AVAudioFile.alloc.initForReadingError($.NSURL.fileURLWithPath(path), null);
      if (!f || f.isNil() || !Number(f.length)) return;
      var b = $.AVAudioPCMBuffer.alloc.initWithPCMFormatFrameCapacity(f.processingFormat, Number(f.length));
      if (!f.readIntoBufferError(b, null)) return;
      next++;
      var bar = { n: m.n, frames: Number(b.frameLength), buffer: b };
      hand(bar);
      ready.push(bar);
      if (ready.length > 8) ready.shift();
      files.removeItemAtPathError(path, null);
    });
    // when each bar is heard, on the clock
    var s = sample(),
      now = Date.now() + Number(engine.outputNode.presentationLatency) * 1000,
      at = {};
    if (s >= 0 && ready.length) {
      ready.forEach(function (b) {
        var wall = now + ((b.at - s) / RATE) * 1000;
        if (!b.wall || Math.abs(b.wall - wall) > 25) b.wall = Math.round(wall);
        at[b.n] = b.wall;
      });
      at = JSON.stringify({ at: at });
      if (at !== wrote) {
        wrote = at;
        $(at + '\n').writeToFileAtomicallyEncodingError(dir + '/now.json', true, 4, null);
      }
    }
    nap(0.04);
  }
  for (v = 9; v >= 0 && !log; v--) {
    engine.mainMixerNode.outputVolume = v / 10;
    nap(0.012);
  } // no click at the end
  engine.stop;
  if (/\/songsheet-[a-z0-9]+$/.test(dir)) files.removeItemAtPathError(dir, null);
  return log ? notes.join('\n') : '';
}

var score = Score();

// ---------------------------------------------------------------- the panel: a small web page, made again from the song each time

var INKS = ['#4c9be8', '#e2725b', '#57b894', '#a97be0', '#e0a63c', '#d9669b', '#5bb7c5', '#8fae4a', '#c98b5e'];
var CSS =
  ':root{color-scheme:light dark;--t:#1d1d1f;--d:#6e6e73;--b:#0000000d;--l:#0000001f;--h:#f7f7f8;--a:#0a6fd6;--on:#fff}' +
  '@media(prefers-color-scheme:dark){:root{--t:#f0f0f2;--d:#a0a0a6;--b:#ffffff14;--l:#ffffff26;--h:#2a2a2c;--a:#4aa3ff;--on:#08121d}}' +
  '*{box-sizing:border-box}body{margin:0;padding:10px;font:13px/1.4 -apple-system,sans-serif;color:var(--t)}a{color:inherit;text-decoration:none;cursor:default;-webkit-user-select:none;user-select:none}' +
  '.row{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.g{flex:1}.b{background:var(--b);border-radius:6px;padding:4px 8px;white-space:nowrap}.b:hover{background:var(--l)}.b:active{opacity:.6}' +
  '.go{background:var(--a);color:var(--on);font-weight:600;min-width:52px;text-align:center}.go:hover{background:var(--a);opacity:.88}.on{background:var(--a);color:var(--on)}.on:hover{background:var(--a)}' +
  '.dim{color:var(--d)}.s{font-size:11px}.n{font-variant-numeric:tabular-nums}h3{font-size:12px;margin:14px 0 5px;font-weight:600}p{margin:6px 0}' +
  '.map{display:flex;gap:2px;margin:10px 0 2px;height:34px}.map a{position:relative;overflow:hidden;border-radius:4px;padding:2px 5px;font-size:11px;min-width:7px;white-space:nowrap;background:color-mix(in srgb,var(--c) 42%,transparent)}.map a.now{background:var(--c);color:#101014}.map a.see{box-shadow:inset 0 0 0 2px var(--t)}' +
  '.map i,.at{position:absolute;top:0;bottom:0;left:0;background:#fff5;transform-origin:left}' +
  '.nav{display:flex;border-bottom:1px solid var(--l);margin:10px -10px 8px;padding:0 6px;position:sticky;top:0;background:var(--h);z-index:2}.nav a{padding:6px 7px;color:var(--d)}.nav a.sel{color:var(--t);font-weight:600;box-shadow:inset 0 -2px var(--a)}' +
  '.tr{padding:6px 0;border-bottom:1px solid var(--b)}.tr .name{font-weight:600;min-width:70px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sq{width:22px;text-align:center;padding:2px 0;font-size:11px}' +
  '.vol{position:relative;display:flex;flex:1.4;height:18px;border-radius:4px;overflow:hidden;background:var(--b);min-width:90px}.vol a{flex:1;z-index:1}.vol u{position:absolute;left:0;top:0;bottom:0;background:var(--a);opacity:.35}.vol s{position:absolute;left:0;bottom:0;height:4px;background:var(--a);width:100%;transform-origin:left}' +
  '@keyframes fallA{from{transform:scaleX(var(--p))}to{transform:scaleX(calc(var(--p)*.12))}}@keyframes fallB{from{transform:scaleX(var(--p))}to{transform:scaleX(calc(var(--p)*.12))}}' +
  '@keyframes runA{from{left:0}to{left:100%}}@keyframes runB{from{left:0}to{left:100%}}@keyframes fillA{from{transform:scaleX(var(--f))}to{transform:scaleX(var(--e))}}@keyframes fillB{from{transform:scaleX(var(--f))}to{transform:scaleX(var(--e))}}' +
  '.k{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:4px;margin:6px 0 4px}.k div{display:flex;align-items:center;background:var(--b);border-radius:6px;padding:2px 3px 2px 8px;gap:2px}.k span{flex:1;overflow:hidden;text-overflow:ellipsis}.k .set{box-shadow:inset 2px 0 var(--a)}.k b{min-width:30px;text-align:right;font-weight:500;font-size:11px}.k a{width:19px;text-align:center;border-radius:4px}.k a:hover{background:var(--l)}' +
  '.grid{margin:4px 0 8px}.grid .cells{position:relative;display:flex;gap:2px;overflow:hidden}.grid .cells a{flex:1;height:24px;border-radius:3px;background:var(--b)}.grid .cells a.pulse{background:var(--l)}.grid .cells a.hit{background:var(--a)}.grid .cells a.hard{background:#e2725b}.grid .cells a.soft{background:color-mix(in srgb,var(--a) 45%,transparent)}.grid .cells a.roll{background:repeating-linear-gradient(90deg,var(--a) 0 3px,transparent 3px 5px)}.grid .cells em{position:absolute;top:0;bottom:0;width:2px;background:var(--t);pointer-events:none}' +
  '.chips{display:flex;flex-wrap:wrap;gap:4px}.chip{display:inline-flex;background:var(--b);border-radius:6px;overflow:hidden}.chip a{padding:3px 7px}.chip a:hover{background:var(--l)}.chip a+a{border-left:1px solid var(--l);color:var(--d)}' +
  '.song{display:block;padding:7px 8px;border-radius:6px}.song:hover{background:var(--b)}code{font:12px ui-monospace,Menlo,monospace;background:var(--b);border-radius:4px;padding:1px 4px}pre{font:12px/1.5 ui-monospace,Menlo,monospace;background:var(--b);border-radius:6px;padding:7px 9px;margin:4px 0;white-space:pre-wrap}' +
  '.bad{background:#e5484d22;border-radius:6px;padding:7px 9px;margin:8px 0}table{border-collapse:collapse;width:100%}td{padding:3px 0;vertical-align:top}td:first-child{padding-right:10px;white-space:nowrap}';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function link(what, label, kind, title) {
  return (
    '<a href="n4m-do:' +
    encodeURIComponent(what) +
    '" class="' +
    (kind || 'b') +
    '"' +
    (title ? ' title="' + esc(title) + '"' : '') +
    '>' +
    label +
    '</a>'
  );
}

var tab = 'mix', // which page of the panel is open
  shown = 0, // which part it shows
  chosen = '', // the track whose knobs are open
  gridBar = 0; // the bar in the beat grid

function minutes(sec) {
  sec = Math.round(sec);
  return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
}
function part() {
  return song && (song.sections[shown] || song.sections[0]);
}
function trackName(t) {
  return (t.drum || t.sound) + (t.kit ? ' ' + t.kit : '');
}
function knobOf(t, name, spec) {
  return t.knobs && t.knobs[name] ? t.knobs[name] : [spec[2], spec[2]];
}
function short(v) {
  return v >= 1000 ? Math.round(v / 100) / 10 + 'k' : String(Math.round(v * 100) / 100);
}

function page() {
  var out = ['<style>' + CSS + '</style>'],
    s = song,
    music = s && s.events;
  out.push(
    '<div class="row">' +
      link('play', playing || starting ? 'Stop' : 'Play', 'b go', 'Cmd+Return') +
      (music
        ? link('slower', '−') +
          '<span class="n" title="Beats a minute">' +
          short(score.of(s, { section: shown }, 'tempo')) +
          '</span>' +
          link('faster', '+') +
          link('loop', 'Loop', looping === null ? 'b' : 'b on', 'Play only this part, again and again')
        : '') +
      '<span class="g"></span>' +
      (music ? link('save', 'Save...') : '') +
      '</div>'
  );
  if (saving || message) out.push('<p>' + esc(saving || message) + '</p>');
  if (music) out.push(map());
  if (s && s.problems.length && here())
    out.push(
      '<div class="bad"><b>' +
        (s.problems.length === 1 ? 'One thing to fix' : s.problems.length + ' things to fix') +
        '</b>' +
        s.problems
          .slice(0, 3)
          .map(function (p, i) {
            return '<br>' + link('fix ' + i, 'Line ' + lineOf(p.start), 'dim') + ' ' + esc(p.text);
          })
          .join('') +
        '</div>'
    );
  var tabs = { mix: 'Mixer', beat: 'Beat', sounds: 'Sounds', songs: 'Songs', help: 'Help' };
  var open = !music && (tab === 'mix' || tab === 'beat') ? 'songs' : tab;
  out.push(
    '<div class="nav">' +
      Object.keys(tabs)
        .map(function (t) {
          return link('tab ' + t, tabs[t], t === open ? 'sel' : ' ');
        })
        .join('') +
      '</div>'
  );
  out.push({ mix: mixer, beat: beat, sounds: sounds, songs: songs, help: help }[open]());
  return out.join('');
}

// the whole song as a row of blocks, as long as they sound
function map() {
  var s = song,
    place = now ? now.place : -1,
    cells = s.order.map(function (i, n) {
      var p = s.sections[i],
        sec = score.barSeconds(s, { section: i }) * p.length,
        lit = place === n;
      return (
        '<a href="n4m-do:part%20' +
        n +
        '" class="' +
        (lit ? 'now ' : '') +
        (i === shown ? 'see' : '') +
        '" style="flex:' +
        Math.max(0.01, sec).toFixed(2) +
        ';--c:' +
        INKS[i % INKS.length] +
        '" title="' +
        esc((p.name || 'song') + ', ' + p.length + ' bars') +
        '">' +
        esc(p.name || 'song') +
        (lit
          ? '<i style="width:100%;--f:' +
            (now.bar / p.length).toFixed(4) +
            ';--e:' +
            ((now.bar + 1) / p.length).toFixed(4) +
            ';animation:fill' +
            (now.n % 2 ? 'A ' : 'B ') +
            now.sec.toFixed(3) +
            's linear forwards;animation-delay:' +
            behind() +
            's"></i>'
          : '') +
        '</a>'
      );
    });
  return (
    '<div class="map">' +
    cells.join('') +
    '</div><div class="row s dim n"><span>' +
    (now ? esc(now.label) : s.bars.length + (s.bars.length === 1 ? ' bar' : ' bars')) +
    '</span><span class="g"></span><span>' +
    minutes(score.seconds(s)) +
    '</span></div>'
  );
}
function behind() {
  return now ? Math.min(0, (now.at - Date.now()) / 1000).toFixed(2) : 0;
}

function mixer() {
  var p = part(),
    out = [],
    all = p.all;
  all.forEach(function (t) {
    var id = String(t.id),
      vol = knobOf(t, 'volume', score.KNOBS.volume),
      silent = !score.heard(song, t),
      peak = now && now.section === shown && !silent ? now.peaks[t.drum || t.sound] || 0 : 0,
      cells = '',
      i;
    for (i = 1; i <= 20; i++) cells += '<a href="n4m-do:vol%20' + id + '%20' + i * 10 + '" title="' + i * 10 + '"></a>';
    out.push(
      '<div class="tr"><div class="row" style="flex-wrap:nowrap' +
        (silent ? ';opacity:.5' : '') +
        '">' +
        link('open ' + id, (chosen === id ? '▾ ' : '▸ ') + esc(trackName(t)), 'name', 'Effects') +
        '<div class="vol"><u style="width:' +
        vol[1] / 2 +
        '%"></u>' +
        (peak
          ? '<s style="--p:' +
            Math.min(1, Math.sqrt(peak)).toFixed(2) +
            ';animation:fall' +
            (now.n % 2 ? 'A ' : 'B ') +
            now.sec.toFixed(2) +
            's ease-out forwards"></s>'
          : '') +
        cells +
        '</div><span class="n s dim" style="width:26px;text-align:right">' +
        short(vol[1]) +
        '</span>' +
        link('word ' + id + ' mute', 'M', 'b sq' + (t.words.mute ? ' on' : ''), 'Mute') +
        link('word ' + id + ' solo', 'S', 'b sq' + (t.words.solo ? ' on' : ''), 'Solo') +
        '</div>' +
        (chosen === id ? knobs(id, t.knobs, score.KNOBS) : '') +
        '</div>'
    );
  });
  if (!all.length) out.push('<p class="dim">Nothing plays in this part yet.</p>');
  out.push(
    '<div class="tr">' +
      link('open master', (chosen === 'master' ? '▾ ' : '▸ ') + 'master', 'name') +
      ' <span class="dim s">' +
      (song.sections.length > 1 ? 'the whole song' : 'everything together') +
      '</span>' +
      (chosen === 'master' ? knobs('master', song.master, score.MASTER) : '') +
      '</div>'
  );
  if (p.name && p.master && Object.keys(p.master).length)
    out.push(
      '<div class="tr">' +
        link('open part', (chosen === 'part' ? '▾ ' : '▸ ') + 'master', 'name') +
        ' <span class="dim s">only in ' +
        esc(p.name) +
        '</span>' +
        (chosen === 'part' ? knobs('part', p.master, score.MASTER) : '') +
        '</div>'
    );
  return out.join('');
}
function knobs(id, set, specs) {
  return (
    '<div class="k">' +
    Object.keys(specs)
      .map(function (k) {
        var spec = specs[k],
          v = set && set[k],
          text;
        if (spec[0] === 'rate') text = v ? fraction(v[0]) + (v[1] !== v[0] ? '>' + fraction(v[1]) : '') : 'off';
        else
          text = v
            ? short(v[0]) + (v[1] !== v[0] ? '>' + short(v[1]) : '')
            : spec[2] < 0 || ((k === 'cut' || k === 'lowcut') && spec[2] === (k === 'cut' ? 20000 : 10))
              ? 'off'
              : short(spec[2]);
        return (
          '<div class="' +
          (v ? 'set' : '') +
          '" title="' +
          esc(spec[spec.length - 1]) +
          '"><span>' +
          k +
          '</span><b class="n">' +
          text +
          '</b>' +
          link('turn ' + id + ' ' + k + ' -1', '−', ' ') +
          link('turn ' + id + ' ' + k + ' 1', '+', ' ') +
          '</div>'
        );
      })
      .join('') +
    '</div>'
  );
}
var RATES = ['1/32', '1/16', '3/32', '1/8', '3/16', '1/4', '3/8', '1/2', '1/1'];
function fraction(v) {
  for (var i = 0; i < RATES.length; i++) if (Math.abs(size(RATES[i]) - v) < 1e-6) return RATES[i];
  for (i = 1; i < 100; i++) if (Math.abs(v * i - Math.round(v * i)) < 1e-6) return Math.round(v * i) + '/' + i;
  return short(v);
}
function size(r) {
  return +r.split('/')[0] / +r.split('/')[1];
}

// A line such as "kick: x...x..." can be clicked. Finds its steps on the page.
function cellsOf(t, n) {
  if (!t.drum || !t.places.length) return null;
  var place = t.places[n % t.places.length],
    d = here();
  if (!d) return null;
  var said = d.text.slice(place[0], place[1]),
    re = /[xXo](?:\*\d+[<>\/\\]*)?|[.\-]/g,
    out = [],
    m;
  if (!said.trim() || !/^(?:\s|[xXo](?:\*\d+[<>\/\\]*)?|[.\-])+$/.test(said)) return null;
  while ((m = re.exec(said))) out.push([place[0] + m.index, m[0]]);
  return out;
}
function beat() {
  var p = part(),
    out = [],
    bars = p.length,
    i,
    used = {};
  if (gridBar >= bars) gridBar = 0;
  var bar = now && now.section === shown && looping === null && playing && !held ? now.bar : gridBar;
  if (bars > 1) {
    out.push('<div class="row s">Bar');
    for (i = 0; i < Math.min(bars, 32); i++) out.push(link('bar ' + i, String(i + 1), i === bar ? 'b on sq' : 'b sq'));
    out.push('</div>');
  }
  p.all.forEach(function (t) {
    if (!t.drum) return;
    used[t.drum] = 1;
    var cells = cellsOf(t, bar),
      beats = score.of(song, { section: shown }, 'beats');
    out.push('<div class="grid"><div class="row s"><b>' + esc(trackName(t)) + '</b>');
    if (!cells) {
      out.push(
        '<span class="dim">written with other steps here</span>' +
          link('grid ' + t.id + ' ' + bar, 'Make it a grid') +
          '</div></div>'
      );
      return;
    }
    if (t.places.length > 1 && t.places.length < bars)
      out.push('<span class="dim">bar ' + ((bar % t.places.length) + 1) + ' of its ' + t.places.length + '</span>');
    out.push(
      '<span class="g"></span>' +
        (cells.length <= 32 && cells.length > 0 && cells.length < 32
          ? link('split ' + t.id + ' ' + bar, 'Finer', 'dim')
          : '') +
        link('hear ' + t.drum + ' ' + (t.kit || ''), 'Hear', 'dim') +
        '</div><div class="cells">'
    );
    cells.forEach(function (c, i) {
      out.push(
        '<a href="n4m-do:cell%20' +
          t.id +
          '%20' +
          bar +
          '%20' +
          i +
          '" class="' +
          (c[1].length > 1
            ? 'roll'
            : c[1] === '.' || c[1] === '-'
              ? Math.floor((i * beats) / cells.length) % 2
                ? ''
                : 'pulse'
              : { x: 'hit', X: 'hard', o: 'soft' }[c[1]]) +
          '"></a>'
      );
    });
    if (now && now.section === shown && now.bar === bar)
      out.push(
        '<em style="animation:run' +
          (now.n % 2 ? 'A ' : 'B ') +
          now.sec.toFixed(3) +
          's linear forwards;animation-delay:' +
          behind() +
          's"></em>'
      );
    out.push('</div></div>');
  });
  out.push(
    '<h3>Add a drum</h3><div class="chips">' +
      Object.keys(score.DRUMS)
        .filter(function (d) {
          return score.DRUMS[d] === 1 && !used[d];
        })
        .map(function (d) {
          return link('drum ' + d, d);
        })
        .join('') +
      '</div><p class="dim s">Click a step to turn it on, make it loud, make it soft, and turn it off again.</p>'
  );
  return out.join('');
}

function sounds() {
  function chips(list, more) {
    return (
      '<div class="chips">' +
      list
        .map(function (s) {
          return (
            '<span class="chip">' +
            link('hear ' + s, s, ' ', (score.SOUNDS[s] || more || 'Drum') + '. Click to hear it.') +
            link('add ' + s, '+', ' ', 'Put a line for it in this part') +
            '</span>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  var own = song ? Object.keys(song.sounds).concat(Object.keys(song.samples)) : [],
    groups = {
      Bass: ['bass', 'sub', 'boom', 'reese', 'growl', 'acid'],
      Keys: ['piano', 'epiano', 'organ', 'clav', 'bell', 'mallet'],
      Synths: ['lead', 'supersaw', 'stab', 'hoover', 'chip', 'pad', 'glass'],
      'Strings, winds and voices': ['strings', 'synthstrings', 'brass', 'flute', 'choir', 'pluck', 'guitar'],
      'Cut-up drum loop': ['chop'],
    };
  return (
    '<p class="dim s">Click a name to hear it, + to put it in this part.</p>' +
    (own.length ? '<h3>Yours</h3>' + chips(own, 'Made in this song') : '') +
    Object.keys(groups)
      .map(function (g) {
        return '<h3>' + g + '</h3>' + chips(groups[g]);
      })
      .join('') +
    '<h3>Drums</h3>' +
    chips(
      Object.keys(score.DRUMS).filter(function (d) {
        return score.DRUMS[d] === 1;
      })
    ) +
    '<h3>Effects that fill their step</h3>' +
    chips(
      Object.keys(score.DRUMS).filter(function (d) {
        return score.DRUMS[d] === 2;
      })
    ) +
    '<h3>Drum kits</h3><p class="s">Write one after a drum: <code>kick 909: x x x x</code></p><div class="chips">' +
    Object.keys(score.KITS)
      .map(function (k) {
        return link('kit ' + k, k, 'b', score.KITS[k]);
      })
      .join('') +
    '</div><h3>Make your own</h3><pre>sound razor: saw square x5 detune 30 cut 300 fall 4000 decay 200 res 50 drive 40\nrazor: C3 Eb3 G3 -</pre>' +
    '<p class="s dim">Waves: saw, square, pulse, tri, sine. x5 is five at once. Also spread, sub, noise, attack, release, fm, ratio, vibrato, octave and bend. A name of a sound instead of a wave starts from that one.</p>' +
    '<h3>Your own recordings</h3><pre>sample voice: ~/Music/voice.wav\nvoice: C4 - E4 -\nvoice slices 8: 1 2 5 5*4</pre><p class="s dim">C4 plays it as it is, other notes faster or slower. Numbers play pieces of it.</p>'
  );
}
function songs() {
  return (
    '<p class="dim s">Click one to put it on an empty page.</p>' +
    SONGS.map(function (s, i) {
      return link('song ' + i, '<b>' + esc(s.name) + '</b><br><span class="dim s">' + esc(s.about) + '</span>', 'song');
    }).join('')
  );
}
function help() {
  function table(o, i) {
    return (
      '<table class="s">' +
      Object.keys(o)
        .map(function (k) {
          return (
            '<tr><td><code>' +
            k +
            '</code></td><td>' +
            esc(i === undefined ? o[k] : o[k][o[k].length - 1]) +
            '</td></tr>'
          );
        })
        .join('') +
      '</table>'
    );
  }
  return (
    '<h3>A line is a sound, a colon, and what it plays</h3><pre>drums: kick hat snare hat\npiano: C4 E4 | G4 -\npad: Am | F | Cmaj7 | G7/B</pre>' +
    '<p>The words share one bar equally: four words are four beats. <code>|</code> starts the next bar, <code>-</code> holds the sound, <code>.</code> is silence. A line that starts with <code>|</code> goes on with the one above.</p>' +
    '<h3>Steps</h3><table class="s">' +
    [
      ['[C4 E4]', 'Both in one step'],
      ['C4*4', 'Four times in one step. *8< gets louder, *8> softer, *8/ climbs, *8\\ falls'],
      ['C4+E4', 'Together'],
      ['C4>G4', 'Slides up'],
      ["C4! C4'", 'Loud, soft'],
      ['C4?', 'Only sometimes. C4?80 is eight times in ten'],
      ['kick^-5', 'Any sound, five half steps lower'],
      ['snare~', 'Backwards'],
      ['kick(3,8)', 'Three hits spread over eight steps'],
      ['%', 'The bar before, again'],
      ['x..xX.o.', 'A drum as a grid: X is loud, o is soft'],
    ]
      .map(function (r) {
        return '<tr><td><code>' + esc(r[0]) + '</code></td><td>' + esc(r[1]) + '</td></tr>';
      })
      .join('') +
    '</table><h3>Cut-up drums</h3><pre>chop: 1 2 3 4 5 6 7 8 | 5*4 13~ 5^5 16</pre><p>chop is a drum loop in 16 pieces, always at the speed of the song.</p>' +
    '<h3>Parts</h3><pre>play: verse x2, drop\n\n[verse]\npiano: Am\n\n[drop]\ntempo 170\nkick: x x x x</pre><p>Lines above the first part play all the time. tempo, swing, beats and master under a part are for that part.</p>' +
    '<h3>Words that change a sound</h3>' +
    table(score.WORDS) +
    '<h3>Effects</h3><pre>lead reverb 40 cut 300>9000: C4 E4</pre><p>Each has a number. <code>300>9000</code> moves over the length of the part.</p>' +
    table(score.KNOBS, 1) +
    '<h3>Everything together</h3><pre>master: loud 50 space 60</pre>' +
    table(score.MASTER, 1) +
    '<h3>Shortcuts for you</h3><pre>hook = E4 [G4 A4] B4 -\nlead: hook | hook | C5 -</pre><p><code>#</code> or <code>//</code> starts a note to yourself. <code>tempo</code>, <code>swing</code>, <code>beats</code> and <code>volume</code> stand on lines of their own.</p>'
  );
}

// ---------------------------------------------------------------- songs to start from, all written for Songsheet

var SONGS = [
  {
    name: 'First Steps',
    about: 'Four bars that explain everything',
    text: String.raw`# First Steps
# Press Cmd+Return to play and to stop. Change anything while it plays: it joins in at the next bar.

tempo 92

// The words between two | marks share one bar. Four words are four beats.
drums: kick hat snare hat | kick hat snare [hat hat]

// C4 is a note. Am is a chord. A dash holds the sound and a dot is silence.
piano: Am | F | C | G
bass: A2 - . A2 | F2 - . F2 | C2 - . C2 | G2 - . B2

// Square brackets squeeze several words into one step. Try taking "echo" away.
bell quiet echo: E5 . [D5 C5] . | A4 - C5 . | G4 . [C5 D5] E5 | D5 - - .
`,
  },
  {
    name: 'Back Room',
    about: 'Lo-fi: a dusty beat to work to',
    text: String.raw`# Back Room

tempo 78
swing 45
play: door, table x2

master: tape 35 cut 9000 loud 25 space 35

[door]
epiano chorus 40 reverb 30 human 40: Dm9 - - . | G7 - - . | Cmaj9 - - . | A7 - - .
vinyl volume 200: x

[table]
kick dusty: x . [. x] . | x [. x] . [x .]
snare dusty reverb 20: . x . x
hat dusty volume 80 human 50: x x x x x x x [x x]
bass volume 85 duck 25: D2 - [. D2] F2 | G1 - [. B1] D2 | C2 - [. C2] E2 | A1 - [C#2 .] E2
epiano chorus 40 reverb 30 human 40: Dm9 - - . | G7 - - . | Cmaj9 - - . | A7 - - .
mallet delay 40 reverb 40 human 30 volume 80: . [A4 C5] . E5 | . [D5 B4] . . | [. G4] B4 [D5 C5] . | . . [E5 C#5] A4
vinyl volume 200: x
`,
  },
  {
    name: 'Night Shift',
    about: 'Trap: long 808s, fast hats',
    text: String.raw`# Night Shift

tempo 142
play: watch, street x2

master: loud 45

[watch]
bell reverb 60 delay 30 cut 1200>9000: E4 . B4 . G4 . F#4 . | E4 . C5 . B4 . G4 . | E4 . B4 . G4 . F#4 . | D#4 . A4 . F#4 . B4 .
choir quiet reverb 70: Em | C | Em | B7

[street]
kick trap: x.....x...x..... | x..x......x..x..
clap trap reverb 20: ........x....... | ........x......x
hat trap: x.x.x*3.x.x.x.x*6< | x.x*4.x.x.x.x*3x*3x*8\
open trap volume 70: ..............x. | ................
boom: E1 - - - . . E1 - | . . . C2 - - B1 - | E1 - - - . . E1>E2 - | . . . B1 - - D#2 -
bell reverb 50 delay 25: E4 . B4 . G4 . F#4 . | E4 . C5 . B4 . G4 . | E4 . B4 . G4 . F#4 . | D#4 . A4 . F#4 . B4 .
choir reverb 60 volume 70: Em | C | Em | B7
`,
  },
  {
    name: 'Warehouse',
    about: 'Techno: one kick, one bass line, a filter that opens',
    text: String.raw`# Warehouse

tempo 132
play: doors, floor, lift, floor

master: loud 50 space 60

[doors]
kick 909: x x x x
acid delay 25 cut 300>1800: [A1 A1] [A2 A1] [C2 A1] [A1 G1] | [A1 A1] [E2 A1] [A1 A2] [D2 C2]
hat 909 volume 70: [. x] [. x] [. x] [. x]

[floor]
kick 909: x x x x | x x x x | x x x x | x x x [x x]
open 909: [. x] [. x] [. x] [. x]
clap 909 reverb 25: . x . x
rim delay 40 volume 70: rim(5,16)
acid drive 40 duck 40 cut 900>7000: [A1 A1] [A2 A1] [C2 A1] [A1 G1] | [A1 A1] [E2 A1] [A1 A2] [D2 C2]
stab delay 45 reverb 40 duck 40: . . [. Am] . | . [. Am] . . | . . [. F] . | . [. G] . [. Am]

[lift]
pad reverb 70 cut 300>9000 lowcut 200: Am | F | C | G
clap reverb 50 volume 60: . . . . | . . . . | x*2 x*2 x*2 x*2 | x*4 x*4 x*8 x*8<
riser: x | - | - | [- .]
`,
  },
  {
    name: 'Chrome Beach',
    about: 'House: warm chords that pump',
    text: String.raw`# Chrome Beach

tempo 122
swing 20
play: shore, waves x2

master: loud 40 space 45

[shore]
epiano chorus 50 reverb 40 cut 500>8000: [Fm9 .] [. Fm9] . [. Fm9] | [Dbmaj9 .] [. Dbmaj9] . . | [Abmaj7 .] [. Abmaj7] . [. Abmaj7] | [Eb .] [. Eb] . .
shaker human 30: x*4 x*4 x*4 x*4

[waves]
kick 909: x x x x
clap 909 reverb 20: . x . x
open 909: [. x] [. x] [. x] [. x]
shaker human 30 volume 80: x*4 x*4 x*4 x*4
bass duck 60: [. F2] [. F2] [Ab2 F2] [. F2] | [. Db2] [. Db2] [F2 Db2] [. Eb2] | [. Ab1] [. Ab1] [C2 Ab1] [. Ab1] | [. Eb2] [. Eb2] [G2 Eb2] [F2 Eb2]
epiano chorus 50 reverb 30 duck 50: [Fm9 .] [. Fm9] . [. Fm9] | [Dbmaj9 .] [. Dbmaj9] . . | [Abmaj7 .] [. Abmaj7] . [. Abmaj7] | [Eb .] [. Eb] . .
supersaw volume 70 duck 60 reverb 40 cut 600>6000: Fm9 | Dbmaj9 | Abmaj7 | Eb
`,
  },
  {
    name: 'Rolling Fog',
    about: 'Drum and bass: a cut-up break over a dark bass',
    text: String.raw`# Rolling Fog

tempo 174
play: mist x2, roll x2

master: loud 48 space 60

[mist]
glass reverb 80: Am9 | - | Fmaj7 | Em7
chop cut 400>6000 reverb 20: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16
sub volume 60: A1 | - | F1 | E1

[roll]
chop drive 25: 1 2 3 4 5 6 7 8 9 10 4 9 13 14 15 16 | 1 2 3 4 5 6 9 8 1 10 4 9 13 7 5*2 16
kick break volume 80: x . [. x] .
reese duck 40 cut 300>1600 res 30: A1 - - [- C2] | - - G1 - | F1 - - [- F1] | E1 - G1 B1
glass reverb 70 volume 80: Am9 | - | Fmaj7 | Em7
mallet delay 45 reverb 40: [E5 .] [C5 .] [. B4] . | . [A4 .] [. C5] . | [A4 .] [C5 .] [. E5] . | [D5 .] [B4 .] . .
`,
  },
  {
    name: 'Neon Rain',
    about: 'Synthwave: big drums and an engine of a bass',
    text: String.raw`# Neon Rain

tempo 104
play: verse x2, chorus

master: loud 42 space 60 repeats 45

[verse]
kick 909: x . x .
snare 808 reverb 45 volume 130: . x . x
hat 808: x*2 x*2 x*2 x*2
reese volume 80: D2*4 D2*4 D2*4 D2*4 | Bb1*4 Bb1*4 Bb1*4 Bb1*4 | F1*4 F1*4 F1*4 F1*4 | C2*4 C2*4 C2*4 C2*4
glass reverb 60 chorus 40: Dm | Bb | F | C

[chorus]
kick 909: x . x . | x . x [. x]
snare 808 reverb 45 volume 130: . x . x
hat 808: x*4 x*4 x*4 x*4
tom reverb 40: . | . | . | . . . x*4\
crash: x | . | . | .
reese volume 80: D2*4 D2*4 D2*4 D2*4 | Bb1*4 Bb1*4 Bb1*4 Bb1*4 | F1*4 F1*4 F1*4 F1*4 | C2*4 C2*4 C2*4 C2*4
supersaw volume 60 reverb 40: Dm | Bb | F | C
brass delay 35 reverb 35: D5 - F5 E5 | - D5 C5 - | A4 - C5 F5 | E5 - - C5
`,
  },
  {
    name: 'Still Water',
    about: 'Ambient: no drums, long rooms',
    text: String.raw`# Still Water

tempo 60
play: still x2

master: space 95 repeats 70 time 3/8

[still]
glass attack 1500 release 4000 reverb 90: Dmaj9 | - | Bm9 | - | Gmaj9 | - | A7sus4 | -
choir attack 2000 release 3000 reverb 95 volume 60: . | . | Bm | - | G | - | A | -
mallet reverb 80 delay 60 human 60: F#5?60 . A5?50 . | . E5?70 . D5 | D5?60 . F#5?50 . | . A4 . . | B4?70 . D5?60 . | . F#5?50 . . | E5 . D5?50 . | . . A4 .
sub volume 45 attack 800 release 1200: D1 | - | B0 | - | G1 | - | A1 | -
rain volume 60: x
`,
  },
  {
    name: 'Paper Tigers',
    about: 'Rock: guitars, bass and a loud drummer',
    text: String.raw`# Paper Tigers

tempo 148
play: riff x2, chorus

master: loud 45 space 25

[riff]
kick break: x . [. x] . | x [. x] . x
snare break reverb 15: . x . x
hat break: x*2 x*2 x*2 x*2
guitar left short: E2+B2 E2+B2 [G2+D3 E2+B2] E2+B2 | E2+B2 E2+B2 [A2+E3 G2+D3] D2+A2
guitar right: E3+B3 - G3+D4 - | E3+B3 - A3+E4 D3+A3
bass drive 30: E2*2 E2*2 [G2 E2] E2*2 | E2*2 E2*2 [A2 G2] D2*2

[chorus]
kick break: x [. x] x . | x [. x] x [. x]
snare break reverb 15: . x . x*2
crash volume 70: x . . .
guitar left: C3+G3 - - - | G2+D3 - - - | D3+A3 - - - | E2+B2 - - -
guitar right: G3+C4 - - - | G3+B3 - - - | F#3+A3 - - - | G3+B3 - - -
bass drive 30: C2*2 C2*2 C2*2 C2*2 | G1*2 G1*2 G1*2 G1*2 | D2*2 D2*2 D2*2 D2*2 | E2*2 E2*2 E2*2 [E2 D2]
organ quiet: C | G | D | Em
`,
  },
  {
    name: 'Glass Hornet',
    about: 'Breakcore: two minutes of cut-up drums',
    text: String.raw`# Glass Hornet
# Breakcore at 190. The drum loop is cut in 16 pieces and played out of order. Press Cmd+Return.

tempo 190
volume 82
play: dawn, sting, half, swarm, window, climb, hornet, half, stampede, swarm, ash

master: loud 52 space 55 repeats 50 time 3/16

// sounds made for this song
sound venom: saw square x4 detune 26 spread 55 sub 50 cut 260 fall 3800 decay 210 res 62 drive 55
sound glint: tri sine x2 detune 9 spread 70 fm 22 ratio 3 attack 2 release 380 cut 6500
sound scream: supersaw x7 detune 48 drive 28 cut 7500 vibrato 12

[dawn]
master: volume 45>70
glass reverb 70 volume 110: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | -
glint reverb 60 delay 45: Bb4 . F5 . Db5 . C5 . | . . Ab4 . Bb4 - - . | Bb4 . Gb5 . F5 . Db5 . | . . C5 . Bb4 - - .
| Bb4 . Eb5 . Gb5 . F5 . | . . Db5 . Eb5 - - . | C5 . A4 . F4 . A4 . | C5 . Eb5 . F5 - - -
vinyl volume 160: x
chop volume 70 cut 300>5000 lowcut 60: . | . | . | . | 1 . 3 . 5 . . . | . . 11 . 13 . . 16 | 1 . 3 4 5 . 7 8 | 9 . 11 . 13*4 13*8<
riser volume 55: . | . | . | . | x | - | - | -
boom volume 80: . | . | . | . | Eb2 | - | F1 | -

[sting]
chop drive 28 volume 135: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 | 1 1 4 4 5 6 9 9 5 5 11 12 13 13*2 13*4 16
| 1 2 3 4 13 6 7 8 9 9 4 4 5 10 15 5*3 | 1 4 5 5*2 9 4 5*4 7 13~ 13~ 11 11 5*2 5*3 5*4\ 16
| 1 2 9 9 5 6 7 1 1 10 4 12 5 14 5 16 | 1*2 4 5 7 8*2 9 13 13 4*3 5 5 11~ 11 13*8> -  5
| 1 2 3 4 5 5 5^5 5^7 9 9^-5 11 12 13 13 15 16 | 5*2 5*2 5*4 5*4 13*8/ - 13*8\ - 1 4 9 1 5!  5*2 5*4 5*6
| 1 2 3 4 5 6 7 8 9 10 4 1 13 14 15 16 | 9 9 5 7 1 4 13 7 9*3 - 5 12 5^3 5^6 5^9 5^12
| 1 7 3 4 5 1 7 8 5 10 11 4 13 14*2 7*2 16 | 1 4 5 5*4 . 4 5 5*6 . 1 13 . 5*2 5*3 5*4 5*6
| 1 2 3 9 5 6 9 8 1 10 1 12 13 3 15 16 | 1*3 - 5 7 9*3 - 13 7 4 4 5~ - 13 13 5*4 5*8
| 1 1^3 4 4^5 5 6 7~ 8 9 9 11 9 13 5 7 16 | 13 13*2 5 5*2 13*3 5*3 13*4 5*4 13*6 5*6 13*8 5*8 13*8/ - - -
kick hard volume 72: x . . . | x . . x | x . . . | x . [. x] .
reese volume 90 duck 45 lowcut 38: Bb1 - - [- Bb1] | - - Db2 F2 | Gb1 - - [- Gb1] | - - Bb1 Db2 | Eb2 - - [- Eb2] | - - Gb2 Db2 | F1 - - [- F1] | - A1 C2 Eb2
glass quiet reverb 50 duck 60: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | -
glint delay 30 reverb 30 volume 130: [Bb5 F5] [Db5 F5] [C5 F5] [Ab4 C5] | [Bb4 Db5] F5 [Eb5 Db5] C5 | [Bb5 Gb5] [Db5 Gb5] [F5 Db5] [Bb4 Db5] | [Gb5 F5] Db5 [C5 Db5] Bb4
| [Bb5 Gb5] [Eb5 Gb5] [F5 Eb5] [Db5 Eb5] | [Gb5 F5] Eb5 [Db5 Eb5] Gb5 | [A5 F5] [C5 F5] [Eb5 C5] [A4 C5] | [F5 Eb5] C5 [A4 C5] [Eb5 F5]
crash volume 60: x . . . | . | . | . | . | . | . | .

[half]
tempo 190
chop dusty drive 30 cut 900>9000 volume 130: 1 - . 4 - . . . 5^-5 - - . . . 7 . | . . 9 - 4 . . . 5^-5 - . . 5*2 5*3 5*4 . | 1 - . 4 - . 9 . 5^-5 - - . 3 . 7 . | 5*4 . 5*4 . 5*6 . 5*6 . 13*8 - 13*8/ - 13*8\ - 13~ -
boom: Bb1 - - . . . Bb1 . | Db2>Bb1 - - - . . . . | Gb1 - - . . . Gb1 . | F1 - - - F1>C2 - - -
choir reverb 60: Bbm | - | Gb | F
hoover volume 62 delay 35 cut 700>6000: . . . . Bb3 - Db4 - | F4 - - - Eb4 - Db4 - | Bb3 - - - Gb4 - F4 - | C4 - - - A3 - - -
snare hard reverb 50 volume 80: . . x . | . . x .
riser volume 60: . | . | x | -
crash volume 70: x | . | . | .

[swarm]
chop break drive 45 crush 14 volume 130: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 | 5 5 1 4 5*2 5*2 9 9 13 7 5^7 5^5 5^3 5 5*4 5*8
| 1 4 5 4 1 4 5 8 9 4 5 12 13*3 - 5*3 - | 13*4 1 5*4 1 13*6 1 5*8 1 9 9^12 5 5^12 13~ - 5*8\ -
| 1 2 3 4 5 5^2 5^4 5^5 9 10 11 12 13 13^-2 13^-4 13^-5 | 1*2 5 1*2 5 4*2 13 7 7 5*3 5*3 5*4 5*4 5*6 5*6 5*8 5*8
| 1 9 5 7 1 9 13 7 4 4 5 5 1~ - 5 16 | 5 . 5 . 5*2 . 5*2 . 5*4 5*4 13*8 13*8 5*12 5*12 5*16/ -
kick hard: x x x x | x x x [x x] | x x x x | x [x x] x x*4
venom duck 55: [Bb1 Bb1] [Bb2 Bb1] [Bb1 Db2] [F2 Bb1] | [Bb1 Bb1] [Ab2 Bb1] [Bb1 F2] [Db2 C2] | [Gb1 Gb1] [Gb2 Gb1] [Gb1 Bb1] [Db2 Gb1] | [Gb1 Gb1] [F2 Gb1] [Gb1 Db2] [Bb1 Ab1]
| [Eb2 Eb2] [Eb3 Eb2] [Eb2 Gb2] [Bb2 Eb2] | [Eb2 Eb2] [Db3 Eb2] [Eb2 Bb1] [Gb1 Eb2] | [F1 F1] [F2 F1] [F1 A1] [C2 F1] | [F1 F1] [Eb2 F1] [F1 C2] [A1 F1*2]
scream reverb 35 delay 25 duck 60 volume 60: F5 - - Db5 | - Eb5 F5 Ab5 | Gb5 - - Db5 | - F5 Eb5 Db5 | Eb5 - - Bb4 | - Db5 Eb5 Gb5 | F5 - - C5 | - Eb5 [C5 A4] [C5 F5]
supersaw quiet duck 70 lowcut 250: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | -
crash volume 70: x | . | . | . | x | . | . | .

[window]
master: volume 55
piano reverb 65 human 40: [Bb3 F4] [Db5 C5] - [F4 Ab4] | Bb4 - - . | [Gb3 Db4] [Bb4 F5] - [Db5 Bb4] | Ab4 - Bb4 .
| [Eb4 Bb4] [Gb5 F5] - [Eb5 Db5] | Eb5 - - . | [F3 C4] [A4 Eb5] - [C5 A4] | F4 - [A4 C5] Eb5
choir reverb 80: Bbm | - | Gb | - | Ebm | - | F7 | -
glass volume 60 reverb 80: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | -
vinyl volume 170: x
rain volume 90: x
chop dusty quiet cut 700 reverb 45: 1 . . 4 . . . . 13 . . . . . 7 . | . . . 4 . . 9 . 13 . . . 15 . . .
sub volume 70: Bb1 | - | Gb1 | - | Eb1 | - | F1 | -

[climb]
snare break reverb 25 lowcut 120 volume 60: x*4 x*4 x*4 x*4 | x*4 x*4 x*8 x*8 | x*8 x*8 x*8 x*8 | x*16/ - . .
chop volume 80 lowcut 1500>60 drive 30: 5*2 5*2 5*2 5*2 | 5*4 5*4 13*4 13*4 | 5*4 5*6 5*8 5*12 | 13*16\ - . 13~
hoover delay 40 cut 500>9000 volume 80: Bb3 - Db4 - | F4 - Ab4 - | Gb4>Bb4 - - - | F5 - . .
riser volume 100: x | - | - | [- - .]
supersaw cut 300>9000 lowcut 200 gate 1/16: Bbm9 | Gbmaj7 | Ebm9 | [F7 - .]

[hornet]
chop drive 48 crush 8 volume 130: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 | 1 1 5 5 9 9 5 5 4 4 13 13 5*4 5*4 5*8 5*8
| 5^12 5^10 5^7 5^5 5^3 5 5^-2 5^-5 1 4 5 7 9 4 13 16 | 1*3 - 5*3 - 9*3 - 5*3 - 13*6 - 5*8/ - 13*12 - 5*16\ -
| 1 2 5 4 1 2 5 4 9 10 13 12 9 10 13 16 | 5~ - 13~ - 5~ 13~ 5~ 13~ 5*2 13*2 5*3 13*3 5*4 13*4 5*8 13*8
| 1 4 5 1 4 5 1 5 9 4 13 9 4 13 5*2 5*2 | 1*16> - - - 5*16< - - - 13*8 5*8 13*8 5*8 13*16/ - 5*16/ -
| 1 2 3 4 5 5*2 7 8 9 9*2 11 12 13 13*2 15*2 16*2 | 1^5 5^5 1^5 5^5 1^3 5^3 1^3 5^3 1 5 1 5 1^-3 5^-3 1^-5 5^-5
| 1 2 3 4 5 6 7 8 5 6 7 8 5 8 5 8 | 5*2 8 5*2 8 5*3 8 5*3 8 5*4 8 5*4 8 5*6 5*6 5*12 5*12
| 1 2 3 9 5 4 9 5 1 9 5 4 13 5 13 5 | 9~ - 5 5 4~ - 13 13 5*4 . 5*4 . 13*8 . 13*8 .
| 1*2 1*2 5 4 9*2 9*2 5 4 1*4 5*4 1*4 5*4 1*8 5*8 1*8 5*8 | 5*3 5*3 5*3 5*3 5*4 5*4 5*4 5*4 5*6 5*6 5*8 5*8 5*12 5*16 13*16/ -
kick hard volume 90: x . x . | x x . x | x . [x x] . | x x*2 x*3 x*4
venom duck 50 wobble 1/8>1/16 volume 110: Bb1 - - Bb1 | - Bb1 Db2 F1 | Gb1 - - Gb1 | - Gb1 Bb1 Db2 | Eb2 - - Eb2 | - Eb2 Gb1 Db2 | F1 - - F1 | - F1 A1 C2
scream delay 30 reverb 35 duck 55 volume 62: [Bb5 Ab5] [F5 Db5] Eb5 F5 | [Ab5 F5] [Eb5 Db5] C5 - | [Bb5 Ab5] [Gb5 Db5] F5 Gb5 | [F5 Eb5] [Db5 Bb4] C5 -
| [Gb5 F5] [Eb5 Bb4] Db5 Eb5 | [Gb5 Ab5] [Bb5 Ab5] Gb5 - | [A5 F5] [Eb5 C5] A4 C5 | [Eb5 F5] [A5 C6] Bb5*4 F5*4
stab delay 20 volume 140: . [. Bbm] . . | [. Bbm] . . Bbm*2 | . [. Gb] . . | [. Gb] . . Gb*2 | . [. Ebm] . . | [. Ebm] . . Ebm*2 | . [. F7] . . | [. F7] . F7 F7*3
glass volume 60 duck 70: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | -
zap volume 50 delay 40: . | . . . x | . | x*2 . . x*4\ 
crash volume 70: x | . | . | . | x | . | . | .

[stampede]
kick hard volume 85: x x x x | x x x x | x x x x | x x x*2 x*4 | x x x x | x x x x | x x x*2 x*2 | x*3 x*3 x*4 x*8/
open 909 volume 90: [. x] [. x] [. x] [. x]
chop crush 30 drive 30 volume 110: . . 5 . | . . 5 5*2 | . . 5 . | 5*4 13*4 5*8 13*8/
hoover volume 105 reverb 20: [Bb3 Bb3] [. Bb3] [Db4 .] [C4 Ab3] | [Bb3 Bb3] [. F4] [Eb4 Db4] . | [Gb3 Gb3] [. Gb3] [Bb3 .] [Db4 Bb3] | [Gb3 Gb3] [. F4] [Db4 Bb3] .
| [Eb4 Eb4] [. Eb4] [Gb4 .] [F4 Eb4] | [Db4 Db4] [. Eb4] [Gb4 Bb4] . | [F4 F4] [. F4] [A4 .] [C5 A4] | [F4 A4] [C5 Eb5] F5 F5>Bb4
growl duck 60 volume 120: [. Bb1] [. Bb1] [. Bb1] [. Db2] | [. Bb1] [. Bb1] [. F2] [. Db2] | [. Gb1] [. Gb1] [. Gb1] [. Bb1] | [. Gb1] [. Gb1] [. Db2] [. Bb1] | [. Eb2] [. Eb2] [. Eb2] [. Gb2] | [. Eb2] [. Eb2] [. Db2] [. Bb1] | [. F1] [. F1] [. F1] [. A1] | [. F1] [. A1] [. C2] [. Eb2]
crash volume 60: x | . | . | . | x | . | . | .

[ash]
master: volume 75>50 cut 18000>1200 tape 45
glass reverb 80: Bbm9 | - | Gbmaj7 | - | Ebm9 | - | F7 | - | Bbm9 | - | - | -
glint reverb 70 delay 60: Bb4 . F5 . Db5 . C5 . | . . Ab4 . Bb4 - - . | Bb4 . Gb5 . F5 . Db5 . | . . C5 . Bb4 - - . | Bb4 . Eb5 . Gb5 . F5 . | . . Db5 . Eb5 - - . | C5 . A4 . F4 . A4 . | C5 . Eb5 . F5 - - - | Bb5 - - - | . | Bb4 - - - | .
chop dusty volume 80>30 reverb 30>80: 1 . 3 4 5 . 7 8 | 9 . 11 . 13 . 15 . | 1 . . 4 5 . . . | 9 . . . 13*8> - - - | 1 . . . 5 . . . | . . . . 13~ - . . | 1 . . . . . . . | . . . . 5*8\ - - - | . | . | . | .
impact volume 80 reverb 60: x | . | . | . | . | . | . | . | x | - | . | .
vinyl volume 170: x
`,
  },
  {
    name: 'Chrome Avenue',
    about: 'Hip-hop: glossy strings, slow heavy drums',
    text: String.raw`# Chrome Avenue
# Glossy strings, slow heavy drums, deep bass. Press Cmd+Return.

tempo 84
swing 14
volume 84
play: headlights, avenue, tunnel, avenue, rooftop, bridge, avenue, last exit

master: loud 34 space 48 repeats 38 time 3/16

// the strings, in three layers
sound gloss: synthstrings x7 detune 27 spread 95 cut 6800 attack 26 release 380 vibrato 8
sound shine: saw square x4 detune 14 spread 70 cut 5200 fall 3000 decay 240 attack 6 release 260
sound neon: tri saw x3 detune 10 spread 40 cut 3400 vibrato 14 attack 12 release 180

[headlights]
master: volume 60>85 cut 700>14000
gloss reverb 45: Cm9 | Abmaj7 | Fm9 | Gm7
gloss reverb 50 delay 25: G5 - . Eb5 - F5 . D5 | C5 - - . . Bb4 C5 Eb5 | Ab5 - . G5 - Eb5 . C5 | D5 - - - F5 - D5 -
vinyl volume 170: x
sub volume 40: C2 | Ab1 | F1 | G1
hat trap volume 140: . . . . | . . . . | x.x.x.x.x.x.x.x. | x.x.x.x.x.x.x*2x*4
riser volume 55: . | . | x | -

[avenue]
kick trap volume 88: x.....x...x..... | x.....x.x....x.. | x.....x...x..x.. | x..x..x.x.....x.
snare dusty reverb 18 volume 105: ....x.......x... | ....x.......x..o
clap 808 reverb 30 volume 120: ....x.......x...
hat trap volume 150 human 25: x.xox.x.x.xox.xo | x.xox.x.x.x.x*3.x.
open 909 volume 90: ..........x.....
crash volume 90 reverb 40: x | . | . | . | . | . | . | .
boom duck 45 volume 66: C2 - . . . C2 Eb2 - | Ab1 - . . . Ab1 C2 - | F1 - . . . F1 Ab1 - | G1 - . G1 - . G1>D2 -
gloss reverb 30 duck 25 lowcut 170: Cm9 | Abmaj7 | Fm9 | Gm7
gloss high reverb 40 delay 18 volume 82: G4 - . Eb4 - F4 . D4 | C4 - - . . Bb3 C4 Eb4 | Ab4 - . G4 - Eb4 . C4 | D4 - - - F4 - D4 -
| G4 - . Bb4 - G4 . F4 | Eb4 - - . . C4 Eb4 G4 | Ab4 - . C5 - Bb4 . Ab4 | G4 - F4 - D4 - Bb3 -
shine delay 30 reverb 25 volume 84 duck 20: . . [. C5] Eb5 | . . [. C5] Eb5 | . . [. F5] C5 | . . [. D5] Bb4
| . . [. C5] G5 | . . [. Ab5] Eb5 | . . [. F5] Ab5 | [G5 F5] [D5 Bb4] [G4 .] .
brass volume 120 reverb 25: . . . [. Cm] | . . . [. Ab] | . . . [. Fm] | . . [Gm .] [. Gm]

[tunnel]
kick trap volume 88: x.....x...x..... | x..x......x..x..
snare dusty reverb 18 volume 105: ....x.......x...
rim volume 70 delay 25: .......x.......x | ..x....x........
hat trap volume 140 human 25: x.x.x.x.x.x.x.x. | x.x.x.xox.x.x*4.x.
boom duck 45 volume 66: C2 - - . . C2 . Bb1 | Ab1 - - . . Ab1 . G1 | F1 - - . . F1 . Ab1 | G1 - - . . D2>G1 - -
epiano volume 130 chorus 45 reverb 25 human 30: Cm9 - . [. Cm9] | Abmaj7 - - . | Fm9 - . [. Fm9] | Gm7 - Bb/D -
choir reverb 60 volume 90: . | . | . | . | Eb | C | C | D
neon delay 42 reverb 30 volume 105: . | . | . | . | . [. G4] [C5 D5] Eb5 | - [D5 C5] G4 - | . [. F4] [Ab4 C5] D5 | [Eb5 D5] - Bb4 -
vinyl volume 130: x

[rooftop]
kick dusty volume 90: x.....x...x..... | x.......x.x..... | x.....x...x..... | x..x..x.......x.
clap 808 reverb 40 volume 120: ....x.......x...
shaker volume 170 human 30: x.xxx.xxx.xxx.xx
conga volume 60 pan -25 reverb 20: ...x..x....x.... | ..x....x..x..x..
sub duck 40 volume 60: C2 - . C2 | Ab1 - . Eb2 | F1 - . F2 | G1 - D2 -
piano reverb 35 human 25: Cm9 - - - | Abmaj7 - - - | Fm9 - - - | Gm7 - - -
pluck high delay 35 reverb 30 volume 85: G4 . C5 . Eb5 . D5 C5 | . Eb5 . C5 . Ab4 . . | F4 . Ab4 . C5 . D5 Eb5 | . D5 . Bb4 . G4 . .
gloss reverb 55 cut 500>7000 volume 90: . | . | . | . | Cm9 | Abmaj7 | Fm9 | Gm7
riser volume 50: . | . | . | . | . | . | x | -

[bridge]
master: lowcut 90>20 volume 80
piano reverb 50 human 30: [C4 Eb4] G4 [Bb4 G4] Eb4 | [Ab3 C4] Eb4 [G4 Eb4] C4 | [F3 Ab3] C4 [Eb4 C4] Ab3 | [G3 Bb3] D4 [F4 D4] G4
gloss reverb 65 volume 70>115: C5 - - - | Eb5 - - - | F5 - - Ab5 | G5 - - [- .]
choir reverb 70: Cm | Ab | Fm | Gm
kick trap volume 110: x . . . | . | x . . . | .
snare dusty reverb 45 volume 80: . | . | . | . . x*4< x*6<
impact volume 60 reverb 50: x | - | . | .

[last exit]
master: cut 14000>500 tape 40 volume 90>55
gloss reverb 60: Cm9 | Abmaj7 | Fm9 | Gm7 | Cm9 | -
gloss high reverb 60 delay 40 volume 80: G4 - . Eb4 - F4 . D4 | C4 - - . . Bb3 C4 Eb4 | Ab4 - . G4 - Eb4 . C4 | D4 - - - F4 - D4 - | C4 - - - | -
kick trap volume 80: x.....x...x..... | x.....x...x..... | x.....x...x..... | x............... | . | .
clap 808 reverb 60 volume 100: ....x.......x... | ....x.......x... | ....x.......x... | ....x........... | . | .
boom volume 62: C2 - . . . C2 Eb2 - | Ab1 - . . . Ab1 C2 - | F1 - - - | G1 - - - | C2 - - - | -
vinyl volume 170: x
`,
  },
  {
    name: 'Night Train',
    about: 'A song with parts, a train beat and a swing',
    text: String.raw`# Night Train

tempo 112
swing 35
play: station, tracks x2, bridge, tracks x2, station

[station]
pad: Dm9 | - | Bbmaj7 | -
shaker quiet: x*4 x*4 x*4 x*4
pluck echo: D4 . A4 . | [F4 E4] . C4 . | D4 . Bb4 . | [A4 G4] . F4 .

[tracks]
drums: kick [hat hat] snare [hat hat] | kick [hat kick] snare [hat open]
shaker quiet: x*4 x*4 x*4 x*4
bass: [D2 .] [D2 D3] [A2 .] [C3 A2] | [D2 .] [D2 D3] [F2 .] [G2 A2] | [Bb1 .] [Bb1 Bb2] [F2 .] [A2 F2] | [C2 .] [C2 C3] [G2 .] [Bb2 C3]
organ quiet: . Dm7 . Dm7 | . Dm7 . Dm7 | . Bbmaj7 . Bbmaj7 | . C7 . C7
lead quiet echo: D4 - [F4 G4] A4 | - . [C5 A4] G4 | F4 - [D4 F4] Bb4 | - . [A4 G4] E4

[bridge]
drums: kick . rim . | kick . rim [tom tom]
bass: G2 - - - | A2 - - - | Bb2 - - - | A2 - - C3
strings: Gm | Am | Bbmaj7 | A7
flute echo: D5 - C5 Bb4 | A4 - - E4 | F4 - G4 A4 | C#5 - - -
`,
  },
  {
    name: 'Small Planet',
    about: 'A waltz for a quiet evening',
    text: String.raw`# Small Planet

tempo 84
beats 3

piano arp: Cmaj7 | Am7 | Fmaj7 | G | Cmaj7 | Em7 | Fmaj7 | Gsus4
strings quiet: C | Am | F | G | C | Em | F | G
bass quiet: C2 - - | A1 - - | F2 - - | G2 - - | C2 - - | E2 - - | F2 - - | G2 - -
bell quiet echo: G5 - E5 | - - . | A5 - C6 | B5 - - | G5 - E5 | D5 - B4 | C5 - - | - - .
rim quiet: . x x
`,
  },
  {
    name: 'Level One',
    about: 'An old game console, all square waves',
    text: String.raw`# Level One

tempo 150
play: run x2, cave, run

[run]
kick: x...x...x...x.x.
snare: ....x.......x...
hat quiet: x.x.x.x.x.x.x.x.
chip: [E5 E5] [. E5] [. C5] E5 | [G5 .] . [G4 .] . | [A4 C5] [E5 .] [D5 C5] [A4 .] | [B4 D5] [G5 .] [F#5 D5] [B4 .]
chip quiet arp fast: C | G | Am | G
bass short: C3*2 G2*2 C3*2 G2*2 | G2*2 D3*2 G2*2 D3*2 | A2*2 E2*2 A2*2 E2*2 | G2*2 D3*2 G2*2 B2*2

[cave]
kick: x.....x.x.......
rim quiet: ....x..x....x...
chip low arp: Em | C | Am | B7
chip quiet high echo: [B4 .] [E5 .] . . | [C5 .] [G4 .] . . | [A4 .] [C5 .] [E5 .] . | D#5 - . .
bass short: E2*4 | C3*4 | A2*4 | B2*4
`,
  },
];

// ---------------------------------------------------------------- playing

var playing = false,
  starting = false,
  song = null,
  home = null, // the page that holds the song
  folder = '', // where the worker and the player meet
  sent = {}, // the songs the worker was given, by number: a bar that sounds now may be from the one before
  given = 0,
  jump = 0,
  looping = null, // the place in the play line that goes round and round
  bars = [], // what is played when
  turn = 0,
  message = '',
  saving = '',
  samples = {};
var JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc';

function run(program, args, options) {
  return n4m.process.run(program, args, options || {});
}
async function send(path, text) {
  var r = await run('/usr/bin/tee', [path], { stdin: text });
  if (r.code) throw new Error(r.stderr || 'The song could not be handed over.');
}
async function workshop() {
  // a private folder with the worker in it
  var r = await run('/usr/bin/getconf', ['DARWIN_USER_TEMP_DIR']);
  if (r.code || !/^\//.test(r.stdout)) throw new Error('There is no place for the sound files.');
  var place =
    r.stdout.trim().replace(/\/$/, '') +
    '/songsheet-' +
    Date.now().toString(36) +
    Math.floor(Math.random() * 1e6).toString(36);
  r = await run('/bin/mkdir', ['-m', '700', place]);
  if (r.code) throw new Error(r.stderr);
  await send(place + '/worker.js', Score + '\n' + Engine + '\n' + Worker + '\nWorker(arguments);\n');
  return place;
}
function clear(place) {
  if (/\/songsheet-[a-z0-9]+$/.test(place)) run('/bin/rm', ['-rf', place]);
}
// The user's own recordings, turned into the kind of file the worker reads.
var CONVERT =
  'case "$1" in "~/"*) f="$HOME/${1#??}";; /*) f="$1";; *) f="$3/$1";; esac; /usr/bin/afconvert -f WAVE -d LEI16@44100 -c 2 "$f" "$2"';
async function record(s, place, known) {
  var names = Object.keys(s.samples),
    out = {},
    i,
    n,
    path,
    r,
    d = n4m.documents.current(),
    at = d && d.path ? d.path.replace(/\/[^\/]*$/, '') : '';
  for (i = 0; i < names.length; i++) {
    n = names[i];
    path = s.samples[n];
    if (!known[path]) {
      known[path] = 'sample' + (Object.keys(known).length + 1) + '.wav';
      r = await run('/bin/sh', ['-c', CONVERT, 'songsheet', path, place + '/' + known[path], at], { timeout: 60 });
      if (r.code) {
        delete known[path];
        message = 'The sound file for "' + n + '" could not be opened: ' + path;
      }
    }
    out[n] = known[path] || '';
  }
  return out;
}

async function give(stopping) {
  // tells the worker and the player what to play now
  var s = song,
    id = ++given,
    d = here(),
    place = folder;
  sent[id] = s;
  delete sent[id - 12];
  if (d) s.text = d.text;
  var files = await record(s, place, samples);
  if (place !== folder || id !== given) return;
  await send(
    place + '/song.json',
    JSON.stringify({ id: id, text: s.text, samples: files, jump: jump, place: wanted, loop: looping, stop: !!stopping })
  );
}
var wanted = 0; // the place to jump to

async function play(from) {
  if (playing || starting) return;
  var d = n4m.documents.current();
  if (!d || d.large) return;
  song = score.read(d.text);
  home = d.id;
  paintNow();
  if (!song.events) {
    message = song.problems.length
      ? 'Nothing here can be played yet.'
      : 'This page has no music on it yet. Pick a song below to start from.';
    openPanel();
    return panelNow();
  }
  starting = true;
  message = '';
  bars = [];
  samples = {};
  sent = {};
  now = null;
  wanted = from || 0;
  jump = from ? 1 : 0;
  if (looping !== null && !song.order.length) looping = null;
  var mine = ++turn;
  openPanel();
  panelNow();
  try {
    var place = await workshop();
    if (mine !== turn) return clear(place);
    folder = place;
    await send(place + '/beat.json', JSON.stringify({ beat: Date.now() }));
    await give();
    if (mine !== turn) return clear(place);
    var ended = function (r) {
      if (place !== folder || mine !== turn) return;
      halt();
      message = 'The music stopped. ' + String((r && (r.stderr || r.message || r.stdout)) || '').slice(0, 200);
      panelNow();
    };
    run(JSC, [place + '/worker.js', '--', place, 'play'], { timeout: 86400 }).then(ended, ended);
    run(
      '/usr/bin/osascript',
      ['-l', 'JavaScript', '-e', Player + '\nfunction run(a) { return Player(a[0]); }', place],
      {
        timeout: 86400,
      }
    ).then(ended, ended);
    watch(mine, Date.now());
    pulse(mine);
  } catch (e) {
    if (mine === turn) {
      halt();
      message = 'Could not play. ' + ((e && e.message) || '');
      panelNow();
    }
  }
}
async function pulse(mine) {
  // says "still here"; without it the player stops
  while (mine === turn) {
    try {
      await send(folder + '/beat.json', JSON.stringify({ beat: Date.now() }));
    } catch (e) {}
    await wait(5000);
  }
}
function wait(ms) {
  return new Promise(function (done) {
    setTimeout(done, ms);
  });
}
async function watch(mine, began) {
  // reads which bars were made and when each one is heard
  while (mine === turn) {
    try {
      var r = await run('/bin/cat', [folder + '/now.json', folder + '/made.json']);
      if (mine !== turn) return;
      var cut = r.stdout.indexOf('\n'),
        at = JSON.parse(r.stdout.slice(0, cut)).at;
      JSON.parse(r.stdout.slice(cut + 1)).forEach(function (m) {
        if (!at[m.n]) return;
        for (var i = 0; i < bars.length; i++)
          if (bars[i].n === m.n) {
            bars[i].at = at[m.n];
            return;
          }
        m.at = at[m.n];
        bars.push(m);
        if (bars.length > 16) bars.shift();
      });
      if (starting && bars.length) {
        starting = false;
        playing = true;
        panelNow();
        lights(mine);
      }
    } catch (e) {} // half written: the next look will do
    if (starting && Date.now() - began > 15000) {
      stop();
      message = 'The sound did not start. This Mac may have no sound output.';
      return panelNow();
    }
    await wait(starting ? 60 : 400);
  }
}
function halt() {
  playing = starting = false;
  turn++;
  now = null;
  showLit([]);
}
function stop() {
  var was = playing || starting,
    place = folder;
  halt();
  folder = '';
  if (was && place)
    send(place + '/song.json', JSON.stringify({ stop: true }))
      .then(function () {
        return wait(3000);
      })
      .then(function () {
        clear(place); // the player does this itself, if it had started
      })
      .catch(function () {});
  message = '';
  panelNow();
}
function toggle() {
  if (playing || starting) return stop();
  var d = n4m.documents.current();
  if (!isSong(d) && (!d || d.large || !score.read(d.text).events)) {
    openPanel();
    message = 'This page has no music on it yet. Pick a song below to start from.';
    tab = 'songs';
    return panelNow();
  }
  play(looping === null ? 0 : looping);
}
function goTo(place) {
  // jumps there at the next bar, or starts there
  if (looping !== null) looping = place;
  if (!playing && !starting) return play(place);
  wanted = place;
  jump++;
  give();
}

// ---------------------------------------------------------------- the lights: what sounds now is lit on the page

var now = null, // the bar that sounds
  held = false,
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
function lights(mine) {
  if (mine !== turn) return;
  var t = Date.now(),
    q = null,
    i;
  for (i = bars.length - 1; i >= 0; i--)
    if (bars[i].at <= t) {
      q = bars[i];
      break;
    }
  if (q) {
    var s = sent[q.id] || song,
      p = s.sections[q.section],
      current = s === song || (song && s.text === song.text);
    if (p && (!now || now.n !== q.n)) {
      now = {
        n: q.n,
        at: q.at,
        sec: q.sec,
        section: q.section,
        bar: q.bar,
        place: q.place,
        peaks: q.peaks,
        label: (p.name ? p.name + ', ' : '') + 'bar ' + (q.bar + 1) + ' of ' + p.length,
      };
      if (!held && song.sections[q.section]) shown = q.section;
      panelNow();
    }
    if (current && here() && !stale)
      showLit(
        spans(score.lit(song, q, unswing(score.of(s, q, 'swing'), score.of(s, q, 'beats'), (t - q.at) / 1000 / q.sec)))
      );
    else litWas = '';
  }
  setTimeout(function () {
    lights(mine);
  }, 45);
}
function unswing(swing, beats, t) {
  if (!swing) return t;
  var x = t * beats,
    b = Math.floor(x),
    p = x - b,
    mid = 0.5 + swing / 600;
  return (b + (p < mid ? (p / mid) * 0.5 : 0.5 + ((p - mid) / (1 - mid)) * 0.5)) / beats;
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
  stale = false,
  waiting = 0;
function named(d) {
  // a page opened before this plugin started has no language yet
  return !!d && (d.language === 'song' || /\.song$/i.test(d.path || d.title || ''));
}
function isSong(d) {
  return !!d && !d.large && (named(d) || d.id === home);
}
function paintNow() {
  var d = n4m.documents.current();
  stale = false;
  if (!isSong(d)) return;
  if (d.id !== home && !playing && !starting) home = d.id;
  if (d.id !== home) return paint(score.read(d.text));
  var was = song && song.text;
  song = score.read(d.text);
  song.text = d.text;
  if (shown >= song.sections.length) shown = 0;
  if (looping !== null && looping >= song.order.length) looping = null;
  paint(song);
  panelNow();
  if ((playing || starting) && folder && was !== d.text && song.events) give().catch(function () {});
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
  if (!isSong(n4m.documents.current())) return;
  stale = true;
  var n = ++waiting;
  setTimeout(function () {
    if (n === waiting) paintNow();
  }, 120);
}

// ---------------------------------------------------------------- the panel changes the page, and the page is the song

var panel = null,
  lastView = '';
function lineOf(at) {
  var d = here();
  return d ? d.text.slice(0, at).split('\n').length : 0;
}
function view() {
  return { type: 'html', id: 'page', html: page() };
}
function openPanel() {
  if (panel) return;
  var v = view();
  lastView = v.html;
  panel = n4m.ui.panel({
    id: 'song',
    region: 'right',
    title: 'Songsheet',
    view: v,
    onClick: function (id, address) {
      var m = /^n4m-do:(.*)$/.exec(address || '');
      if (m) act(decodeURIComponent(m[1]).split(' '));
    },
  });
}
function panelNow() {
  if (!panel) return;
  var v = view();
  if (v.html === lastView) return;
  lastView = v.html;
  panel.update(v);
}
function write(from, to, text) {
  // one change on the page; the music follows
  if (!here()) return;
  n4m.editor.replace(from, to, text);
  waiting++;
  paintNow();
}
function trackOf(id) {
  return (
    part() &&
    part().all.filter(function (t) {
      return String(t.id) === id;
    })[0]
  );
}
function holder(id) {
  // what can hold words and numbers: a track, or the master line
  if (id === 'master') return { spot: song.spot, knobs: song.master, specs: score.MASTER };
  if (id === 'part') return { spot: part().spot, knobs: part().master, specs: score.MASTER };
  var t = trackOf(id);
  return t && { spot: t.spot, knobs: t.knobs, words: t.words, specs: score.KNOBS };
}
function headOf(h) {
  // a line without a name gets one first, so that words can stand there
  if (h.spot && h.spot.bare) return [h.spot.start, h.spot.start, h.spot.bare, ': '];
  return h.spot ? [h.spot.end, h.spot.end, '', ''] : null;
}
function put(id, word, value) {
  // value: text for a number, true for a word by itself, null to take it away
  var h = holder(id),
    d = here(),
    at,
    head;
  if (!h || !d) return;
  if (!h.spot) {
    // the song has no master line yet
    if (value === null) return;
    at = song.tempoAt ? d.text.indexOf('\n', song.tempoAt[1]) + 1 || d.text.length : 0;
    return write(at, at, (at && d.text[at - 1] !== '\n' ? '\n' : '') + 'master: ' + word + ' ' + value + '\n');
  }
  at = h.spot.at && h.spot.at[word];
  if (value === null) {
    if (at) write(d.text[at[0] - 1] === ' ' ? at[0] - 1 : at[0], at[2], '');
  } else if (at && value !== true) write(at[1], at[2], value);
  else if (!at) {
    head = headOf(h);
    write(head[0], head[1], head[2] + ' ' + word + (value === true ? '' : ' ' + value) + head[3]);
  }
}
var STEPS = { tempo: 2, cut: 'x', lowcut: 'x', attack: 'x', release: 'x', transpose: 1, slices: 'x', pan: 10 };
function turned(id, name, way) {
  // the next number for a - or a +
  var h = holder(id),
    spec = h && h.specs[name],
    v,
    x,
    i;
  if (!spec) return;
  v = h.knobs && h.knobs[name];
  if (spec[0] === 'rate') {
    x = v ? RATES.indexOf(fraction(v[1])) : way > 0 ? RATES.indexOf('1/8') - 1 : -1;
    if (!v && way < 0) return;
    i = x + way;
    return put(id, name, i < 0 ? null : RATES[Math.min(RATES.length - 1, i)]);
  }
  x = v ? v[1] : spec[2];
  if (STEPS[name] === 'x') {
    var from = { cut: 20000, lowcut: 10, attack: 5, release: 60, slices: 16 }[name];
    if (!v) x = from;
    x = x * Math.pow(name === 'slices' ? 2 : 1.35, way);
    x = +x.toPrecision(2);
    if (
      (name === 'cut' && x >= 19000) ||
      (name === 'lowcut' && x < 12) ||
      ((name === 'attack' || name === 'release') && x < 2)
    )
      return put(id, name, null);
  } else x = Math.round((x + way * (STEPS[name] || 5)) / (STEPS[name] || 5)) * (STEPS[name] || 5);
  x = Math.max(spec[0], Math.min(spec[1], x));
  if (x === spec[2]) return put(id, name, null);
  put(id, name, String(x)); // a number that moved now stands still
}
function newLine(text) {
  // under the last line of the part that is shown
  var d = here();
  if (!d) {
    d = n4m.documents.current();
    if (!d || d.large) return;
    if (d.text.trim() && !isSong(d)) {
      message = 'Open a song or an empty page first.';
      return panelNow();
    }
    home = d.id;
    song = score.read(d.text);
  }
  var next = song.sections[shown + 1],
    named = part() && part().name,
    at = named && next ? next.start : d.text.length,
    before = d.text.slice(0, at).replace(/\s+$/, '');
  write(
    before.length,
    before.length,
    (before ? '\n' : '') + text + (d.text.slice(before.length).trim() || before ? '' : '\n')
  );
}
var lineFor = function (s) {
  if (score.has(score.DRUMS, s)) return score.DRUMS[s] === 2 ? s + ': x - - -' : s + ': x...x...x...x...';
  if (s === 'chop') return 'chop: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16';
  if (song && score.has(song.samples, s)) return s + ': C4 - - -';
  if (/^(bass|sub|boom|reese|growl|acid)$/.test(s)) return s + ': C2 - . C2 | C2 - G1 Bb1';
  if (/^(pad|glass|strings|synthstrings|choir|organ|supersaw)$/.test(s)) return s + ': Cm | Ab | Eb | Bb';
  return s + ': C4 Eb4 G4 - | Bb4 G4 Eb4 -';
};

function act(a) {
  var what = a[0],
    t,
    d,
    c,
    n;
  if (what === 'play') return toggle();
  if (what === 'save') return save();
  if (what === 'tab') {
    tab = a[1];
    return panelNow();
  }
  if (what === 'song') return putSong(+a[1]);
  if (what === 'hear') return hear(a[1], a[2]);
  if (what === 'kit') return hear('kit', a[1]);
  if (what === 'add') return newLine(lineFor(a[1]));
  if (!song || !song.sections.length) return;
  if (what === 'part') {
    n = +a[1];
    shown = song.order[n];
    gridBar = 0;
    chosen = '';
    panelNow();
    if (playing || starting) goTo(n);
    else if (looping !== null) looping = n;
    else wanted = n;
    return panelNow();
  }
  if (what === 'loop') {
    if (looping === null) {
      looping = now ? now.place : Math.max(0, song.order.indexOf(shown));
      shown = song.order[looping];
    } else looping = null;
    if (playing || starting) give();
    return panelNow();
  }
  if (what === 'slower' || what === 'faster') {
    var p = part(),
      own = p && p.tempo !== undefined && p.tempoAt,
      at = own || song.tempoAt;
    n = Math.max(
      30,
      Math.min(300, Math.round(score.of(song, { section: shown }, 'tempo') + (what === 'slower' ? -2 : 2)))
    );
    if (at) write(at[0], at[1], String(n));
    else write(0, 0, 'tempo ' + n + '\n');
    return;
  }
  if (what === 'open') chosen = chosen === a[1] ? '' : a[1];
  if (what === 'bar') {
    gridBar = +a[1];
    held = playing;
  }
  if (what === 'tab') held = false;
  if (what === 'fix' && here() && song.problems[+a[1]])
    return n4m.editor.setSelection(song.problems[+a[1]].start, song.problems[+a[1]].end);
  if (what === 'vol') return put(a[1], 'volume', a[2] === '100' ? null : a[2]);
  if (what === 'turn') return turned(a[1], a[2], +a[3]);
  if (what === 'word') {
    t = trackOf(a[1]);
    return t && put(a[1], a[2], t.words[a[2]] ? null : true);
  }
  if (what === 'drum') return newLine(a[1] + ': ................');
  if (what === 'cell') {
    t = trackOf(a[1]);
    c = t && cellsOf(t, +a[2]);
    c = c && c[+a[3]];
    if (c) write(c[0], c[0] + c[1].length, { '.': 'x', '-': 'x', x: 'X', X: 'o', o: '.' }[c[1]] || '.');
    return;
  }
  if (what === 'split' || what === 'grid') {
    t = trackOf(a[1]);
    d = here();
    if (!t || !d) return;
    n = t.places[+a[2] % t.places.length];
    c = cellsOf(t, +a[2]);
    if (what === 'split' && c)
      return write(
        n[0],
        n[1],
        ' ' +
          c
            .map(function (x) {
              return x[1] + '.';
            })
            .join('') +
          ' '
      );
    // hits that were written another way, put on sixteen steps
    var cells = '................'.split('');
    t.bars[+a[2] % t.bars.length].forEach(function (e) {
      cells[Math.min(15, Math.round(e.t * 16))] = e.vel > 1.1 ? 'X' : e.vel < 0.6 ? 'o' : 'x';
    });
    return write(n[0], n[1], ' ' + cells.join('') + ' ');
  }
  panelNow();
}

async function putSong(i) {
  // put a song on the page, but never over somebody's writing
  var d = n4m.documents.current(),
    s = SONGS[i];
  if (!d || !s) return;
  var ours =
    d.text.trim() &&
    SONGS.some(function (x) {
      return x.text.trim() === d.text.trim();
    });
  if (d.large || (d.text.trim() && !ours)) {
    message = 'Open an empty page first (File > New), so your writing stays as it is. Then click ' + s.name + ' again.';
    return panelNow();
  }
  if (playing || starting) stop();
  n4m.editor.replace(0, d.text.length, s.text);
  n4m.editor.setSelection(0, 0);
  home = d.id;
  message = '';
  shown = 0;
  looping = null;
  chosen = '';
  tab = 'mix';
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
  if (i !== null && i !== undefined) putSong(i);
}

// ---------------------------------------------------------------- a taste of one sound

var hearing = 0;
async function hear(name, kit) {
  var mine = ++hearing,
    own = '',
    line,
    place = '';
  if (song && song.text)
    own = song.text
      .split('\n')
      .filter(function (l) {
        return /^\s*(sound|sample)\s/i.test(l);
      })
      .join('\n');
  if (name === 'kit')
    line =
      'kick ' +
      kit +
      ': x.....x.x.......\nsnare ' +
      kit +
      ': ....x.......x...\nhat ' +
      kit +
      ': x.x.x.x.x.x.x.x.\nopen ' +
      kit +
      ': ..............x.';
  else if (score.has(score.DRUMS, name))
    line = name + (kit ? ' ' + kit : '') + (score.DRUMS[name] === 2 ? ': x - . .' : ': x . x .');
  else if (name === 'chop') line = 'chop: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16';
  else if (song && score.has(song.samples, name)) line = name + ': x - - -';
  else line = name + (/^(bass|sub|boom|reese|growl|acid)$/.test(name) ? ': C2 Eb2 G2 -' : ': C4 Eb4 G4 -');
  try {
    place = await workshop();
    var text = own + '\ntempo 130\n' + line,
      files = await record(score.read(text), place, {});
    await send(place + '/song.json', JSON.stringify({ id: 1, text: text, samples: files }));
    var r = await run(JSC, [place + '/worker.js', '--', place, 'save'], { timeout: 30 });
    if (r.code) throw new Error(r.stderr || r.stdout);
    if (mine === hearing) await run('/usr/bin/afplay', [place + '/song.wav'], { timeout: 30 });
  } catch (e) {
    message = 'That sound could not be played. ' + ((e && e.message) || '').slice(0, 200);
    panelNow();
  }
  if (place) clear(place);
}

// ---------------------------------------------------------------- a sound file of the whole song

var KINDS = [
  { label: 'Music file', detail: 'One m4a file, good for sharing' },
  { label: 'Full quality', detail: 'One wav file' },
  { label: 'Every track by itself', detail: 'A folder of wav files, for another music program' },
];
async function save() {
  if (saving) return;
  var d = n4m.documents.current(),
    s = d && !d.large ? score.read(d.text) : null,
    place = '',
    done = false;
  if (!s || !s.events) {
    message = 'There is no music on this page to save.';
    return panelNow();
  }
  if (score.seconds(s) > 900) {
    message = 'Songs of up to 15 minutes can be saved.';
    return panelNow();
  }
  var kind = await n4m.ui.quickPick(KINDS, { placeholder: 'Save the song as' });
  if (kind === null || kind === undefined) return;
  if (kind === 2 && score.seconds(s) > 360) {
    message = 'Songs of up to 6 minutes can be saved track by track.';
    return panelNow();
  }
  var name = await n4m.ui.prompt(
    'Save it in your Music folder as',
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
    place = await workshop();
    var files = await record(s, place, {});
    await send(place + '/song.json', JSON.stringify({ id: 1, text: d.text, samples: files, stems: kind === 2 }));
    (async function () {
      while (!done) {
        await wait(500);
        try {
          var p = await run('/bin/cat', [place + '/progress']);
          if (!done && /^\d+$/.test(p.stdout)) say('Saving... ' + p.stdout + '%');
        } catch (e) {}
      }
    })();
    var r = await run(JSC, [place + '/worker.js', '--', place, 'save'], { timeout: 600 });
    if (r.code) throw new Error(r.stderr || r.stdout || 'The song could not be worked out.');
    r = await run('/bin/sh', ['-c', SAVE, 'songsheet', place, name, String(kind)], { timeout: 300 });
    done = true;
    if (r.code) throw new Error(r.stderr || 'The file could not be made.');
    message = 'Saved in Music as ' + r.stdout.trim().split('/').pop() + '.';
    saving = '';
    panelNow();
    run('/usr/bin/open', ['-R', r.stdout.trim()]);
  } catch (e) {
    done = true;
    message = 'The song could not be saved. ' + ((e && e.message) || '').slice(0, 300);
    saving = '';
    panelNow();
  }
  if (place) clear(place);
}
// Never replaces a file that is there.
var SAVE =
  'set -e; room="$1"; name="$2"; size="$(cat "$room/size")"; for f in "$room/song.wav" "$room"/stem*; do ' +
  '[ -e "$f" ] || [ "$f" = "$room/song.wav" ] || continue; ' +
  '[ -n "$size" ] && [ "$(stat -f %z "$f")" = "$size" ] || { echo "There is not enough room on the disk." >&2; exit 1; }; done; ' +
  'mkdir -p "$HOME/Music"; case "$3" in ' +
  '0) end=.m4a; /usr/bin/afconvert -f m4af -d aac -b 256000 "$room/song.wav" "$room/song.m4a" >&2; from="$room/song.m4a";; ' +
  '1) end=.wav; from="$room/song.wav";; ' +
  '*) end=; mkdir "$room/tracks"; for f in "$room"/stem*; do t="${f##*/stem }"; mv "$f" "$room/tracks/$t"; done; mv "$room/song.wav" "$room/tracks/everything.wav"; from="$room/tracks";; ' +
  'esac; out="$HOME/Music/$name$end"; n=2; while [ -e "$out" ]; do out="$HOME/Music/$name $n$end"; n=$((n+1)); done; mv -n "$from" "$out"; printf %s "$out"';

// ---------------------------------------------------------------- starting

n4m.commands.register('songsheet.play', toggle);
n4m.commands.register('songsheet.new', choose);
n4m.commands.register('songsheet.loop', function () {
  openPanel();
  act(['loop']);
});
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
  if (named(d)) {
    if (!playing && !starting) home = d.id;
    openPanel();
  }
  if (isSong(n4m.documents.current())) paintNow();
});
function begin() {
  // a song that is open already; when Notepad4Mac itself has just started, its page may come a moment after us
  if (panel || !named(n4m.documents.current())) return;
  home = n4m.documents.current().id;
  openPanel();
  paintNow();
}
begin();
setTimeout(begin, 500);
setTimeout(begin, 2000);
