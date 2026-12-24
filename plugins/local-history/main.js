// Local History: a version of a file every time you save it.
//
// Everything is kept in one folder on this Mac, one small JSON file for each file you edit. The newest version is stored whole and
// each older one as the lines that differ from the next, so a long history stays small. The plugin writes nowhere else: bringing
// text back changes the page in the editor, and it is yours to save or undo.

var ROOT = '~/Library/Application Support/Notepad4Mac/Local History';
var MAX_TEXT = 2000000; // characters in one version
var MAX_FILE = 8000000; // characters in one file's history
var DAY = 86400000;

// ---------------------------------------------------------------- comparing two texts, line by line

// The parts that differ: a and b are where a part starts in the old and the new lines, an and bn how many lines it has there.
function diff(old, now) {
  var parts = [];
  function add(a, an, b, bn) {
    var last = parts[parts.length - 1];
    if (last && last.a + last.an === a && last.b + last.bn === b) {
      last.an += an;
      last.bn += bn;
    } else if (an || bn) parts.push({ a: a, an: an, b: b, bn: bn });
  }
  function walk(a, aEnd, b, bEnd) {
    while (a < aEnd && b < bEnd && old[a] === now[b]) {
      a++;
      b++;
    }
    while (a < aEnd && b < bEnd && old[aEnd - 1] === now[bEnd - 1]) {
      aEnd--;
      bEnd--;
    }
    if (a === aEnd || b === bEnd) return add(a, aEnd - a, b, bEnd - b);
    var same = anchors(old, a, aEnd, now, b, bEnd);
    if (!same.length) {
      if ((aEnd - a) * (bEnd - b) > 200000) return add(a, aEnd - a, b, bEnd - b);
      same = longest(old, a, aEnd, now, b, bEnd);
      same.forEach(function (pair) {
        add(a, pair[0] - a, b, pair[1] - b);
        a = pair[0] + 1;
        b = pair[1] + 1;
      });
      return add(a, aEnd - a, b, bEnd - b);
    }
    same.forEach(function (pair) {
      walk(a, pair[0], b, pair[1]);
      a = pair[0] + 1;
      b = pair[1] + 1;
    });
    walk(a, aEnd, b, bEnd);
  }
  walk(0, old.length, 0, now.length);
  return parts;
}

// Lines that appear exactly once on both sides, in an order that both sides share.
function anchors(old, a, aEnd, now, b, bEnd) {
  var seen = new Map(),
    i,
    s;
  for (i = a; i < aEnd; i++) {
    s = seen.get(old[i]);
    if (s) s.old = -1;
    else seen.set(old[i], { old: i, now: -2 });
  }
  for (i = b; i < bEnd; i++) {
    s = seen.get(now[i]);
    if (s) s.now = s.now === -2 ? i : -1;
  }
  var pairs = [];
  seen.forEach(function (v) {
    if (v.old >= 0 && v.now >= 0) pairs.push([v.old, v.now]);
  });
  // the longest run that also rises on the new side
  var tops = [],
    before = [];
  pairs.forEach(function (p, n) {
    var lo = 0,
      hi = tops.length;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (pairs[tops[mid]][1] < p[1]) lo = mid + 1;
      else hi = mid;
    }
    before[n] = lo ? tops[lo - 1] : -1;
    tops[lo] = n;
  });
  var out = [];
  for (i = tops.length ? tops[tops.length - 1] : -1; i >= 0; i = before[i]) out.push(pairs[i]);
  return out.reverse();
}

// The longest common run of lines, for small parts where no line is unique.
function longest(old, a, aEnd, now, b, bEnd) {
  var n = aEnd - a,
    m = bEnd - b,
    w = m + 1,
    t = new Uint32Array((n + 1) * w),
    i,
    j,
    out = [];
  for (i = n - 1; i >= 0; i--) {
    for (j = m - 1; j >= 0; j--) {
      t[i * w + j] =
        old[a + i] === now[b + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    }
  }
  for (i = 0, j = 0; i < n && j < m;) {
    if (old[a + i] === now[b + j]) out.push([a + i++, b + j++]);
    else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++;
    else j++;
  }
  return out;
}

// ---------------------------------------------------------------- one file's history
//
// { path, versions: [{ t: time, kind, name, n: lines, add, del, sum, text | back }] }, oldest first. Only the newest has its text.
// back holds [line, how many to take out, lines to put in] for each part, and turns the next version into this one.

function checksum(text) {
  var h = 2166136261;
  for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + '-' + text.length;
}

function stepBack(lines, back) {
  var pieces = [],
    at = 0;
  back.forEach(function (p) {
    pieces.push(lines.slice(at, p[0]), p[2]);
    at = p[0] + p[1];
  });
  pieces.push(lines.slice(at));
  return Array.prototype.concat.apply([], pieces);
}

function backFrom(oldLines, newLines) {
  return diff(oldLines, newLines).map(function (p) {
    return [p.b, p.bn, oldLines.slice(p.a, p.a + p.an)];
  });
}

// Adds a version unless nothing changed. True if it did.
function addVersion(record, text, kind, time) {
  var versions = record.versions,
    last = versions[versions.length - 1],
    lines = text.split('\n'),
    added = lines.length,
    removed = 0;
  if (last) {
    if (last.text === text) return false;
    var old = last.text.split('\n');
    last.back = backFrom(old, lines);
    delete last.text;
    added = lines.length - old.length;
    last.back.forEach(function (p) {
      removed += p[2].length;
    });
    added += removed;
  }
  if (last) time = Math.max(time, last.t + 1);
  versions.push({ t: time, kind: kind, n: lines.length, add: added, del: removed, sum: checksum(text), text: text });
  return true;
}

function newestText(record) {
  return record.versions[record.versions.length - 1].text;
}

// The lines of version number i, or null if the stored history does not add up.
function linesOf(record, i) {
  var n = record.versions.length - 1,
    lines = record.versions[n].text.split('\n');
  while (n > i) lines = stepBack(lines, record.versions[--n].back);
  return checksum(lines.join('\n')) === record.versions[i].sum ? lines : null;
}

// Which versions are worth keeping: all of the last two days, then the last of each hour, and after two weeks the last of each day.
// The newest version and the ones with a name always stay.
function worthKeeping(versions, now, days) {
  var taken = {},
    keep = [];
  for (var i = versions.length - 1; i >= 0; i--) {
    var v = versions[i],
      age = now - v.t,
      slot = '';
    if (age > 14 * DAY) slot = new Date(v.t).toDateString();
    else if (age > 2 * DAY) slot = new Date(v.t).toDateString() + new Date(v.t).getHours();
    var old = days > 0 && age > days * DAY;
    keep[i] = !!v.name || i === versions.length - 1 || (!old && !(slot && taken[slot]));
    if (keep[i] && slot) taken[slot] = true;
  }
  return keep;
}

function rest() {
  return new Promise(function (done) {
    setTimeout(done, 1);
  });
}

// Takes out the versions that are not in keep, a little at a time so the editor never waits.
async function takeOut(record, keep) {
  var versions = record.versions,
    newest = versions.length - 1,
    out = [versions[newest]],
    size = 0,
    gap = false;
  var lines = versions[newest].text.split('\n'),
    above = lines;
  for (var i = newest - 1; i >= 0; i--) {
    lines = stepBack(lines, versions[i].back);
    if (!keep[i]) gap = true;
    else {
      if (gap) {
        var next = out[out.length - 1];
        versions[i].back = backFrom(lines, above);
        next.add = next.del = 0;
        versions[i].back.forEach(function (p) {
          next.add += p[1];
          next.del += p[2].length;
        });
      }
      gap = false;
      above = lines;
      out.push(versions[i]);
    }
    size += lines.length;
    if (size > 20000) {
      size = 0;
      await rest();
    }
  }
  record.versions = out.reverse();
}

// Takes out what is not worth keeping, and then the oldest versions if the history is still too large: the ones without a name first.
async function thin(record, now, days) {
  var keep = worthKeeping(record.versions, now, days);
  if (!keep.every(Boolean)) await takeOut(record, keep);
  while (record.versions.length > 1 && JSON.stringify(record).length > MAX_FILE) {
    var old = record.versions.slice(0, -1),
      some = old.filter(function (v) {
        return !v.name;
      });
    if (!some.length) some = old;
    some = some.slice(0, Math.ceil(some.length / 4));
    await takeOut(
      record,
      record.versions.map(function (v) {
        return some.indexOf(v) < 0;
      })
    );
  }
}

function sound(record) {
  return (
    !!record &&
    typeof record.path === 'string' &&
    Array.isArray(record.versions) &&
    record.versions.every(function (v, i, all) {
      return typeof v.t === 'number' && (i === all.length - 1 ? typeof v.text === 'string' : Array.isArray(v.back));
    })
  );
}

// ---------------------------------------------------------------- the folder

function nameOf(path) {
  return path.slice(path.lastIndexOf('/') + 1);
}

function storeName(path) {
  return (
    nameOf(path)
      .replace(/[^\w.\- ]+/g, '_')
      .slice(0, 60) +
    ' ' +
    checksum(path) +
    '.json'
  );
}

// Files the plugin leaves alone: its own folder, and the names in the settings.
function skipped(path) {
  if (!path || path.indexOf('/Application Support/Notepad4Mac') >= 0) return true;
  var name = nameOf(path).toLowerCase();
  return String(n4m.settings.get('skip') || '')
    .toLowerCase()
    .split(',')
    .some(function (rule) {
      rule = rule.trim();
      if (!rule) return false;
      return new RegExp(
        '^' +
          rule
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '.*')
            .replace(/\?/g, '.') +
          '$'
      ).test(name);
    });
}

async function load(path) {
  var file = ROOT + '/' + storeName(path);
  if (!(await n4m.files.exists(file))) return { path: path, versions: [] };
  var record = null;
  try {
    record = JSON.parse(await n4m.files.read(file));
  } catch (e) {
    console.log('Cannot read the history of ' + nameOf(path) + ': ' + e.message);
    if (!(e instanceof SyntaxError)) throw e;
  }
  if (sound(record)) return record;
  // Never write over a history that cannot be read: put it aside and start again.
  await n4m.files.rename(file, file + '.damaged-' + Date.now());
  return { path: path, versions: [] };
}

async function store(record) {
  await n4m.files.mkdir(ROOT);
  await n4m.files.write(ROOT + '/' + storeName(record.path), JSON.stringify(record));
}

// Work on histories happens one piece after another, so two quick saves cannot overwrite each other.
var line = Promise.resolve();
function inTurn(work) {
  var result = line.then(work);
  line = result.catch(function (e) {
    console.log('Local History: ' + (e && e.message));
  });
  return result;
}

// Reads the file and keeps it as a version. kind: 'saved', or 'opened' for a file seen for the first time or changed by another app.
async function keep(path, kind) {
  if (skipped(path)) return;
  var info = await n4m.files.stat(path);
  if (!info.exists || info.isDir || info.size > MAX_TEXT * 4) return;
  var text = await n4m.files.read(path);
  if (text.length > MAX_TEXT || text.indexOf('\u0000') >= 0) return;
  var record = await load(path);
  if (kind === 'opened' && !record.versions.length && !text) return;
  if (kind === 'opened' && record.versions.length) kind = 'outside';
  if (!addVersion(record, text, kind, Date.now())) return;
  await thin(record, Date.now(), Number(n4m.settings.get('days')) || 0);
  await store(record);
  if (path === shown.path) {
    shown.record = record;
    look();
  }
}

// ---------------------------------------------------------------- the panel

var GREEN = '#2da44e',
  RED = '#cf222e',
  AMBER = '#bf8700';
var panel = null;
var shown = { id: null, path: null, record: null, note: '' }; // the document in front
var picked = null; // time of the version picked in the list
var parts = [],
  oldLines = []; // what changed since that version
var part = -1; // the part picked
var wanted = '',
  hits = null,
  searches = 0; // the search
var marked = {}; // documents that have marks in the margin

function two(n) {
  return (n < 10 ? '0' : '') + n;
}

function when(t) {
  var d = new Date(t),
    now = new Date(),
    clock = d.getHours() + ':' + two(d.getMinutes());
  var day =
    new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate());
  day = Math.round(day / DAY);
  if (day === 0) return 'Today ' + clock;
  if (day === 1) return 'Yesterday ' + clock;
  var month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getMonth()];
  return d.getDate() + ' ' + month + (d.getFullYear() === now.getFullYear() ? '' : ' ' + d.getFullYear()) + ' ' + clock;
}

function count(n, word) {
  return n + ' ' + word + (n === 1 ? '' : 's');
}

var KINDS = { opened: 'when first opened', outside: 'changed by another app', restore: 'before bringing back' };

function versionIndex() {
  return shown.record
    ? shown.record.versions.findIndex(function (v) {
        return v.t === picked;
      })
    : -1;
}

function versionRows() {
  var all = shown.record.versions;
  return all
    .map(function (v, i) {
      var change = i === 0 ? count(v.n, 'line') : '+' + v.add + ' −' + v.del;
      return {
        id: String(v.t),
        title: v.name ? v.name + ', ' + when(v.t) : when(v.t),
        subtitle: [change, KINDS[v.kind]].filter(Boolean).join(', '),
      };
    })
    .filter(function (r) {
      return !hits || hits[r.id];
    })
    .reverse();
}

function partTitle(p) {
  var from = p.b + 1,
    to = p.b + p.bn;
  if (!p.bn) return 'After line ' + p.b + ': ' + count(p.an, 'line') + ' removed';
  var place = to > from ? 'Lines ' + from + '–' + to : 'Line ' + from;
  return place + (p.an ? ': changed' : ': added');
}

function view() {
  function text(style, value) {
    return { type: 'text', style: style, text: value };
  }
  function row(buttons) {
    return { type: 'stack', axis: 'horizontal', spacing: 6, children: buttons };
  }
  function button(id, title) {
    return { type: 'button', id: id, title: title };
  }
  var record = shown.record,
    kids = [];
  if (!record || !record.versions.length) {
    kids.push(text('body', shown.note || 'Save this file and its first version appears here.'));
    return { type: 'stack', spacing: 8, children: kids };
  }
  var i = versionIndex(),
    rows = versionRows();
  kids.push(
    text('title', nameOf(shown.path)),
    text('dim', count(record.versions.length, 'version') + ' since ' + when(record.versions[0].t))
  );
  kids.push({ type: 'input', id: 'find', placeholder: 'Find lost text in old versions', text: '' });
  if (hits) kids.push(text('dim', rows.length ? 'In ' + count(rows.length, 'version') : 'Not in any version'));
  var list = { type: 'scroll', child: { type: 'list', id: 'versions', rows: rows } };
  if (i < 0) {
    kids.push(list);
    kids.push(text('dim', 'Choose a version to see what changed since.'));
    return { type: 'stack', spacing: 6, children: kids };
  }
  // The two lists share the space, with a line between them that can be dragged.
  var top = kids;
  kids = [];
  if (!parts.length) kids.push(text('dim', 'The page is the same as this version.'));
  else {
    kids.push(text('bold', count(parts.length, 'change') + ' since then'));
    var shownParts = parts.slice(0, 300).map(function (p, n) {
      return { id: String(n), title: partTitle(p) };
    });
    kids.push({ type: 'scroll', child: { type: 'list', id: 'parts', rows: shownParts } });
    if (part >= 0 && parts[part]) {
      var p = parts[part],
        was = oldLines.slice(p.a, p.a + Math.min(p.an, 12));
      kids.push(text('dim', p.an ? 'It was:' : 'This was not there.'));
      if (p.an)
        kids.push(
          text(
            'mono',
            was
              .map(function (l) {
                return l.length > 160 ? l.slice(0, 160) + '…' : l || ' ';
              })
              .join('\n') + (p.an > 12 ? '\n… ' + (p.an - 12) + ' more' : '')
          )
        );
      kids.push(row([button('back', p.an ? 'Bring This Back' : 'Take This Out')]));
    }
    kids.push(row([button('all', 'Bring All Back'), button('copy', 'Open a Copy')]));
  }
  top.push({ type: 'split', axis: 'vertical', children: [list, { type: 'stack', spacing: 6, children: kids }] });
  return { type: 'stack', spacing: 6, children: top };
}

function draw() {
  if (panel) panel.update(view());
}

function current() {
  var d = n4m.documents.current();
  return d && !d.large ? d : null;
}

// Compares the page with the version picked, and marks the changed lines in the margin.
function look() {
  var d = current(),
    i = versionIndex(),
    marks = {};
  parts = [];
  oldLines = [];
  if (panel && d && d.id === shown.id) {
    if (i >= 0) {
      oldLines = linesOf(shown.record, i);
      if (!oldLines) {
        n4m.ui.toast('That version is damaged and cannot be shown');
        picked = null;
        oldLines = [];
      } else parts = diff(oldLines, d.text.split('\n'));
    }
    parts.forEach(function (p) {
      for (var l = 0; l < Math.min(p.bn, 5000); l++)
        marks[p.b + l + 1] = p.an ? { text: '~', color: AMBER } : { text: '+', color: GREEN };
      if (!p.bn) marks[Math.max(1, p.b)] = { text: '−', color: RED };
    });
    n4m.editor.gutter.set('changes', marks);
    marked[d.id] = parts.length > 0;
  }
  if (part >= parts.length) part = -1;
  draw();
}

function rangeOf(lines, from, many) {
  var start = 0;
  for (var i = 0; i < from; i++) start += lines[i].length + 1;
  var end = start;
  for (i = from; i < from + many; i++) end += lines[i].length + 1;
  return [start, end];
}

function showPart() {
  var d = current(),
    p = parts[part];
  if (!d || !p) return;
  var lines = d.text.split('\n'),
    r = rangeOf(lines, p.b, p.bn),
    start = Math.min(r[0], d.text.length);
  n4m.editor.setSelection(start, Math.max(start, Math.min(r[1] - (p.bn ? 1 : 0), d.text.length)));
}

// The page as it is now, kept as a version before it is changed, so that nothing typed since the last save is lost.
function keepPage(d) {
  return inTurn(async function () {
    var record = await load(d.path);
    if (!addVersion(record, d.text, 'restore', Date.now())) return;
    await store(record);
    if (shown.path === d.path) shown.record = record;
  });
}

function sameDocument(d) {
  var now = current();
  return now && d && now.id === d.id && now.text === d.text ? now : null;
}

async function bringBack(all) {
  var d = current(),
    p = parts[part];
  if (!d || d.id !== shown.id || (!all && !p) || !oldLines.length) return;
  var lines = d.text.split('\n'),
    from = oldLines;
  // Work out the new text first: the panel may change while the page is being kept.
  var next = all ? from : lines.slice(0, p.b).concat(from.slice(p.a, p.a + p.an), lines.slice(p.b + p.bn));
  var text = next.join('\n');
  if (text === d.text) return;
  if (all) await keepPage(d);
  if (!sameDocument(d)) return n4m.ui.toast('The page changed meanwhile. Try again.');
  // Replace only what differs, so the cursor and the scroll position stay put.
  var a = 0,
    end = 0,
    most = Math.min(text.length, d.text.length);
  while (a < most && text[a] === d.text[a]) a++;
  while (end < most - a && text[text.length - 1 - end] === d.text[d.text.length - 1 - end]) end++;
  while (a > 0 && text[a - 1] !== '\n') a--; // whole lines, so that no emoji is cut in half
  while (end > 0 && text[text.length - 1 - end] !== '\n') end--;
  n4m.editor.replace(a, d.text.length - end, text.slice(a, text.length - end));
  part = -1;
  look();
  n4m.ui.toast('Brought back. Undo with ⌘Z, or save to keep it.');
}

async function openCopy() {
  var i = versionIndex();
  if (i < 0) return;
  var lines = linesOf(shown.record, i),
    d = new Date(picked),
    name = nameOf(shown.path),
    dot = name.lastIndexOf('.');
  if (!lines) return;
  var stamp =
    [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-') +
    ' ' +
    [two(d.getHours()), two(d.getMinutes()), two(d.getSeconds())].join('.');
  var file = (dot > 0 ? name.slice(0, dot) : name) + ' (' + stamp + ')' + (dot > 0 ? name.slice(dot) : '');
  await n4m.files.mkdir(ROOT + '/Copies');
  if (!(await n4m.files.exists(ROOT + '/Copies/' + file)))
    await n4m.files.write(ROOT + '/Copies/' + file, lines.join('\n'));
  n4m.documents.open(ROOT + '/Copies/' + file);
}

// Looks for text in every version, newest first, resting now and then.
async function search(value) {
  var mine = ++searches,
    record = shown.record;
  wanted = value.trim().toLowerCase();
  if (!wanted || !record) {
    hits = null;
    return draw();
  }
  await new Promise(function (done) {
    setTimeout(done, 300);
  });
  var found = {},
    lines = null,
    size = 0;
  for (var i = record.versions.length - 1; i >= 0; i--) {
    if (mine !== searches) return;
    lines = lines ? stepBack(lines, record.versions[i].back) : record.versions[i].text.split('\n');
    var text = lines.join('\n');
    if (text.toLowerCase().indexOf(wanted) >= 0) found[record.versions[i].t] = true;
    size += text.length;
    if (size > 500000) {
      size = 0;
      await rest();
    }
  }
  if (mine !== searches) return;
  hits = found;
  draw();
}

// Shows the history of the document in front.
async function follow() {
  var d = current(),
    id = d ? d.id : null,
    path = d ? d.path : null;
  if (id === shown.id && path === shown.path && shown.record) return;
  shown = { id: id, path: path, record: null, note: '' };
  picked = null;
  part = -1;
  hits = null;
  searches++;
  if (!d && n4m.documents.current()) shown.note = 'This file is too large to keep versions of.';
  else if (path && skipped(path))
    shown.note = 'Local History leaves this file out. The list is in Plugins > Manage Plugins.';
  if (!panel) return;
  var mine = shown;
  if (path && !shown.note) {
    var record = await inTurn(function () {
      return load(path);
    });
    if (mine !== shown) return;
    shown.record = record;
    if (wanted) search(wanted).catch(failed);
  }
  look();
}

// Takes the marks away from the document in front, if they are still there after the panel was closed.
function unmark() {
  var d = current();
  if (!d || !marked[d.id]) return;
  n4m.editor.gutter.clear('changes');
  delete marked[d.id];
}

function close() {
  if (!panel) return;
  panel.dispose();
  panel = null;
  unmark();
}

function open() {
  if (panel) return;
  panel = n4m.ui.panel({
    id: 'history',
    region: 'right',
    title: 'File History',
    view: view(),
    onSelect: function (id, value) {
      if (id === 'versions') {
        picked = Number(value);
        part = -1;
        look();
      } else if (id === 'parts') {
        part = Number(value);
        draw();
        showPart();
      }
    },
    onClick: function (id) {
      var work = id === 'back' ? bringBack(false) : id === 'all' ? bringBack(true) : id === 'copy' ? openCopy() : null;
      if (work) work.catch(failed);
    },
    onChange: function (id, value) {
      if (id === 'find') search(value).catch(failed);
    },
  });
  shown = { id: null, path: null, record: null, note: '' };
  follow().catch(failed);
}

function failed(e) {
  console.log('Local History: ' + (e && e.message));
  n4m.ui.toast('Local History: ' + (e && e.message));
}

// ---------------------------------------------------------------- commands and events

n4m.commands.register('history.show', function () {
  if (panel) close();
  else open();
});

n4m.commands.register('history.name', async function () {
  try {
    var d = current(),
      path = d && d.path;
    if (!path || skipped(path)) return n4m.ui.toast('Save the file first');
    var time = path === shown.path ? picked : null;
    var name = await n4m.ui.prompt(
      time
        ? 'Name the version of ' + when(time) + '. Versions with a name are never removed.'
        : 'Name the last saved version. Versions with a name are never removed.',
      'Before the rewrite'
    );
    if (name === null) return;
    await inTurn(async function () {
      var record = await load(path),
        v =
          record.versions.find(function (x) {
            return x.t === time;
          }) || record.versions[record.versions.length - 1];
      if (!v) return n4m.ui.toast('Save the file first');
      if (name.trim()) v.name = name.trim().slice(0, 80);
      else delete v.name;
      await store(record);
      if (path === shown.path) shown.record = record;
    });
    look();
  } catch (e) {
    failed(e);
  }
});

n4m.commands.register('history.lost', async function () {
  try {
    if (!(await n4m.files.exists(ROOT))) return n4m.ui.toast('There is no history yet');
    var lost = [],
      files = (await n4m.files.list(ROOT)).filter(function (f) {
        return !f.isDir && /\.json$/.test(f.name);
      });
    for (var i = 0; i < files.length; i++) {
      var record = null;
      try {
        record = JSON.parse(await n4m.files.read(ROOT + '/' + files[i].name));
      } catch (e) {
        continue;
      }
      if (sound(record) && record.versions.length && !(await n4m.files.exists(record.path))) lost.push(record);
    }
    if (!lost.length) return n4m.ui.toast('Every file with a history is still where it was');
    function last(r) {
      return r.versions[r.versions.length - 1].t;
    }
    lost.sort(function (a, b) {
      return last(b) - last(a);
    });
    var n = await n4m.ui.quickPick(
      lost.map(function (r) {
        return { label: nameOf(r.path), detail: when(last(r)) + '  ' + r.path };
      }),
      { placeholder: 'Files that were deleted, moved or renamed' }
    );
    if (n === null || !lost[n]) return;
    shown = { id: null, path: lost[n].path, record: lost[n], note: '' };
    picked = last(lost[n]);
    await openCopy();
    shown = { id: null, path: null, record: null, note: '' };
    picked = null;
    await follow();
    n4m.ui.toast('This is a copy. Use File > Save As… to put it where you want it.');
  } catch (e) {
    failed(e);
  }
});

n4m.commands.register('history.folder', async function () {
  try {
    await n4m.files.mkdir(ROOT);
    n4m.workspace.reveal(ROOT);
  } catch (e) {
    failed(e);
  }
});

n4m.commands.register('history.clear', async function () {
  try {
    var d = current(),
      path = d && d.path,
      file = path && ROOT + '/' + storeName(path);
    if (!path || !(await n4m.files.exists(file))) return n4m.ui.toast('This file has no history');
    if (
      !(await n4m.ui.confirm(
        'Delete every old version of “' + nameOf(path) + '”? The file itself stays. The history goes to the Trash.'
      ))
    )
      return;
    await inTurn(function () {
      return n4m.files.remove(file);
    });
    if (path === shown.path) {
      shown.record = { path: path, versions: [] };
      picked = null;
      hits = null;
      look();
    }
  } catch (e) {
    failed(e);
  }
});

n4m.documents.on('save', function (d) {
  if (d.path)
    inTurn(function () {
      return keep(d.path, 'saved');
    });
  if (panel && d.id === shown.id && d.path !== shown.path) follow().catch(failed);
});

function opened(d) {
  if (d && d.path)
    inTurn(function () {
      return keep(d.path, 'opened');
    });
}

n4m.documents.on('open', function (d) {
  opened(d);
  if (panel) follow().catch(failed);
});

n4m.documents.on('activate', function () {
  if (panel) follow().catch(failed);
  else unmark();
});

var typed = 0;
n4m.documents.on('change', function () {
  if (!panel || picked === null) return;
  var mine = ++typed;
  setTimeout(function () {
    if (mine === typed) look();
  }, 400);
});

(n4m.documents.list() || []).forEach(opened);
