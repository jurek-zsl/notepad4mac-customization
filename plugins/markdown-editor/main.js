// Markdown Editor: write Markdown with a preview that looks the way GitHub shows it.
//
// The first half of this file turns Markdown into a web page: blocks (paragraphs, lists, tables), then the text inside them
// (emphasis, links, code), then HTML that is safe to show. It follows the CommonMark and GitHub Flavored Markdown rules.
// The second half is the editor: the three views, the toolbar and the formatting commands.

// ---------------------------------------------------------------- small helpers

function escapeHTML(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// The names in HTML's own list that people type in Markdown. A name that is not here is shown as it was written.
var ENTITIES =
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup1 sup2 sup3 acute micro para middot cedil ordm raquo ' +
  'frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve ' +
  'Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ' +
  'ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml quot amp lt gt ' +
  'apos OElig oelig Scaron scaron Yuml fnof circ tilde Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho Sigma Tau ' +
  'Upsilon Phi Chi Psi Omega alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigmaf sigma tau upsilon phi chi psi ' +
  'omega thetasym upsih piv ensp emsp thinsp zwnj zwj lrm rlm ndash mdash lsquo rsquo sbquo ldquo rdquo bdquo dagger Dagger bull hellip permil prime Prime ' +
  'lsaquo rsaquo oline frasl euro image weierp real trade alefsym larr uarr rarr darr harr crarr lArr uArr rArr dArr hArr forall part exist empty nabla isin ' +
  'notin ni prod sum minus lowast radic prop infin ang and or cap cup int there4 sim cong asymp ne equiv le ge sub sup nsub sube supe oplus otimes perp sdot ' +
  'lceil rceil lfloor rfloor lang rang loz spades clubs hearts diams check checkmark cross star starf phone female male num excl dollar percnt lpar rpar ast ' +
  'plus comma period sol colon semi equals quest commat lsqb bsol rsqb Hat lowbar grave lcub verbar vert rcub Tab NewLine Dcaron dcaron HilbertSpace ' +
  'DifferentialD ClockwiseContourIntegral ngE hyphen dash horbar nearr searr swarr nwarr map vellip ctdot Copf Nopf Popf Qopf Ropf Zopf ell planck hbar';
var ENTITY_NAMES = new Set(ENTITIES.split(' '));
var ENTITY = /^&(?:#[xX]([0-9a-fA-F]{1,8})|#([0-9]{1,8})|([a-zA-Z][a-zA-Z0-9]{1,31}));/;

// The entity at the start of s as { size, html }: one the web view will show as the character it stands for.
function entityAt(s) {
  var m = ENTITY.exec(s);
  if (!m || (m[3] && !ENTITY_NAMES.has(m[3]))) return null;
  if (m[3]) return { size: m[0].length, html: m[0] };
  var code = m[1] ? parseInt(m[1], 16) : parseInt(m[2], 10);
  if (!code || code > 0x10ffff || (code >= 0xd800 && code < 0xe000)) code = 0xfffd;
  return { size: m[0].length, html: escapeHTML(String.fromCodePoint(code)) };
}

// Text where a backslash before punctuation and entities still count, as in addresses, titles and the language of a code block.
function unescapeToHTML(s) {
  var out = '';
  for (var i = 0; i < s.length; i++) {
    if (s[i] === '\\' && PUNCTUATION.test(s[i + 1] || '')) out += escapeHTML(s[++i]);
    else if (s[i] === '&') {
      var e = entityAt(s.slice(i, i + 40));
      out += e ? e.html : '&amp;';
      if (e) i += e.size - 1;
    } else out += escapeHTML(s[i]);
  }
  return out;
}

var PUNCTUATION = /[!-/:-@[-`{-~]/;

// ---------------------------------------------------------------- blocks
//
// A block is { type, line, kids, text, ... }. line counts from 0. Blocks are read line by line: each open block says whether the line
// still belongs to it, then new blocks may start, and what is left is text.

var HTML_NAMES =
  'address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|' +
  'frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|section|source|summary|table|' +
  'tbody|td|tfoot|th|thead|title|tr|track|ul';
var ATTRIBUTE = '(?:\\s+[a-zA-Z_:][\\w:.-]*(?:\\s*=\\s*(?:[^"\'=<>`\\s]+|\'[^\']*\'|"[^"]*"))?)';
var OPEN_TAG = '<[A-Za-z][A-Za-z0-9-]*' + ATTRIBUTE + '*\\s*/?>';
var CLOSE_TAG = '</[A-Za-z][A-Za-z0-9-]*\\s*>';
// How a block of HTML starts, and how it ends (null: at the next empty line).
var HTML_BLOCKS = [
  [/^<(?:script|pre|style|textarea)(?:\s|>|$)/i, /<\/(?:script|pre|style|textarea)>/i],
  [/^<!--/, /-->/],
  [/^<\?/, /\?>/],
  [/^<![A-Za-z]/, />/],
  [/^<!\[CDATA\[/, /\]\]>/],
  [new RegExp('^</?(?:' + HTML_NAMES + ')(?:\\s|/?>|$)', 'i'), null],
  [new RegExp('^(?:' + OPEN_TAG + '|' + CLOSE_TAG + ')\\s*$'), null],
];
var RULE = /^(?:(?:\*[ \t]*){3,}|(?:_[ \t]*){3,}|(?:-[ \t]*){3,})$/;
var DELIMITER_ROW = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

// The cells of a table row. A \| is a bar in the text.
function cells(row) {
  var out = [],
    cell = '',
    i = 0;
  row = row.trim();
  if (row[0] === '|') i = 1;
  for (; i < row.length; i++) {
    if (row[i] === '\\' && row[i + 1] === '|') cell += row[++i];
    else if (row[i] === '\\' && i + 1 < row.length) cell += row[i] + row[++i];
    else if (row[i] === '|') {
      out.push(cell.trim());
      cell = '';
    } else cell += row[i];
  }
  if (cell.trim() || row[row.length - 1] !== '|' || !out.length) out.push(cell.trim());
  return out;
}

// Reads a document. Gives { root, refs, notes }: the blocks, the link addresses defined in it and its footnotes.
function readBlocks(source) {
  var lines = source.replace(/\u0000/g, '\ufffd').split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  var root = { type: 'document', line: 0, kids: [], open: true, depth: 0 };
  var refs = new Map(),
    notes = new Map();
  var tip = root,
    line = '',
    number = 0;
  // Where we are in the line: at is an index, column counts a tab up to the next multiple of 4, part is a tab only half used.
  var at = 0,
    column = 0,
    part = false,
    next = 0,
    nextColumn = 0,
    blank = false;

  function look() {
    var i = at,
      c = column;
    for (; line[i] === ' ' || line[i] === '\t'; i++) c += line[i] === ' ' ? 1 : 4 - (c % 4);
    next = i;
    nextColumn = c;
    blank = i >= line.length;
  }
  function indent() {
    return nextColumn - column;
  }
  function advance(count, columns) {
    while (count > 0 && at < line.length) {
      if (line[at] === '\t') {
        var tab = 4 - (column % 4);
        if (columns) {
          part = tab > count;
          var step = Math.min(tab, count);
          column += step;
          if (!part) at++;
          count -= step;
        } else {
          part = false;
          column += tab;
          at++;
          count--;
        }
      } else {
        part = false;
        at++;
        column++;
        count--;
      }
    }
  }
  function toText() {
    at = next;
    column = nextColumn;
    part = false;
  }
  function restOfLine() {
    if (!part) return line.slice(at);
    return '    '.slice(0, 4 - (column % 4)) + line.slice(at + 1);
  }

  function holds(parent, type) {
    if (parent.type === 'list') return type === 'item';
    return type !== 'item' && /^(?:document|quote|item|note)$/.test(parent.type);
  }
  function close(block) {
    block.open = false;
    block.end = number;
    if (block.type === 'paragraph') closeParagraph(block);
    if (block.type === 'code' && !block.fence) block.text = block.text.replace(/(?:\n[ \t]*)*$/, '') + '\n';
    if (block.type === 'html') block.text = block.text.replace(/(?:\n[ \t]*)+$/, '');
    tip = block.parent;
  }
  function add(type) {
    while (!holds(tip, type)) close(tip);
    var block = { type: type, line: number, kids: [], text: '', open: true, parent: tip, depth: tip.depth + 1 };
    tip.kids.push(block);
    tip = block;
    return block;
  }
  // Link definitions at the start of a paragraph are taken out of it.
  function closeParagraph(block) {
    while (block.text[0] === '[') {
      var used = readDefinition(block.text, refs);
      if (!used) break;
      block.text = block.text.slice(used);
      block.moved = true;
    }
    if (!block.text.trim()) block.parent.kids.splice(block.parent.kids.indexOf(block), 1);
  }

  // Does the line still belong to this open block? 'no', 'yes', or 'done' when the line is used up.
  function continues(block) {
    switch (block.type) {
      case 'quote':
        if (indent() > 3 || line[next] !== '>') return 'no';
        toText();
        advance(1);
        if (line[at] === ' ' || line[at] === '\t') advance(1, true);
        return 'yes';
      case 'item':
        if (blank) {
          if (!block.kids.length) return 'no';
          toText();
        } else if (indent() >= block.offset) advance(block.offset, true);
        else return 'no';
        return 'yes';
      case 'note':
        if (blank) toText();
        else if (indent() >= 4) advance(4, true);
        else return 'no';
        return 'yes';
      case 'code':
        if (block.fence) {
          var m = indent() <= 3 && line[next] === block.fence && /^(`{3,}|~{3,})[ \t]*$/.exec(line.slice(next));
          if (m && m[1].length >= block.size) {
            close(block);
            return 'done';
          }
          for (var i = block.offset; i > 0 && (line[at] === ' ' || line[at] === '\t'); i--) advance(1, true);
          return 'yes';
        }
        if (indent() >= 4) advance(4, true);
        else if (blank) toText();
        else return 'no';
        return 'yes';
      case 'html':
        return blank && !block.stop ? 'no' : 'yes';
      case 'heading':
      case 'rule':
        return 'no';
      case 'paragraph':
      case 'table':
        return blank ? 'no' : 'yes';
    }
    return 'yes';
  }

  function listMarker(container) {
    var rest = line.slice(next),
      m,
      data;
    if (indent() >= 4) return null;
    if ((m = /^[*+-]/.exec(rest))) data = { ordered: false, mark: m[0] };
    else if ((m = /^(\d{1,9})([.)])/.exec(rest)) && (container.type !== 'paragraph' || Number(m[1]) === 1)) {
      data = { ordered: true, start: Number(m[1]), mark: m[2] };
    } else return null;
    var after = line[next + m[0].length];
    if (after !== undefined && after !== ' ' && after !== '\t') return null;
    if (container.type === 'paragraph' && !line.slice(next + m[0].length).trim()) return null;
    var before = indent();
    toText();
    advance(m[0].length, true);
    var oldAt = at,
      oldColumn = column,
      oldPart = part;
    do advance(1, true);
    while (column - oldColumn < 5 && (line[at] === ' ' || line[at] === '\t'));
    var empty = at >= line.length,
      spaces = column - oldColumn;
    if (spaces >= 5 || spaces < 1 || empty) {
      at = oldAt;
      column = oldColumn;
      part = oldPart;
      if (line[at] === ' ' || line[at] === '\t') advance(1, true);
      spaces = 1;
    }
    data.offset = before + m[0].length + spaces;
    return data;
  }

  // Starts a new block here if there is one. 'box' may hold more blocks, 'leaf' takes the rest of the line.
  function starts(container) {
    var rest = line.slice(next),
      m,
      block;
    if (container.depth > 200) return null;
    if (indent() >= 4) {
      if (tip.type === 'paragraph' || blank) return null;
      advance(4, true);
      closeUnmatched();
      add('code');
      return 'leaf';
    }
    if (rest[0] === '>') {
      toText();
      advance(1);
      if (line[at] === ' ' || line[at] === '\t') advance(1, true);
      closeUnmatched();
      add('quote');
      return 'box';
    }
    if ((m = /^(#{1,6})(?:[ \t]+|$)/.exec(rest))) {
      closeUnmatched();
      block = add('heading');
      block.level = m[1].length;
      block.text = rest
        .slice(m[0].length)
        .replace(/^[ \t]*#+[ \t]*$/, '')
        .replace(/[ \t]+#+[ \t]*$/, '')
        .trim();
      at = line.length;
      return 'leaf';
    }
    if ((m = /^(`{3,})(?!.*`)|^(~{3,})/.exec(rest))) {
      var size = m[0].length,
        spaces = indent();
      closeUnmatched();
      block = add('code');
      block.fence = rest[0];
      block.size = size;
      block.offset = spaces;
      block.info = rest.slice(size).trim();
      at = line.length;
      block.fresh = true;
      return 'leaf';
    }
    if (rest[0] === '<') {
      for (var i = 0; i < HTML_BLOCKS.length; i++) {
        if (!HTML_BLOCKS[i][0].test(rest) || (i === 6 && (container.type === 'paragraph' || tip.type === 'paragraph'))) continue;
        closeUnmatched();
        block = add('html');
        block.stop = HTML_BLOCKS[i][1];
        return 'leaf';
      }
    }
    if (container.type === 'paragraph' && (m = /^(=+|-+)[ \t]*$/.exec(rest))) {
      while (container.text[0] === '[') {
        var used = readDefinition(container.text, refs);
        if (!used) break;
        container.text = container.text.slice(used);
      }
      if (container.text.trim()) {
        closeUnmatched();
        container.type = 'heading';
        container.level = m[1][0] === '=' ? 1 : 2;
        container.text = container.text.trim();
        at = line.length;
        return 'leaf';
      }
    }
    if (RULE.test(rest)) {
      closeUnmatched();
      add('rule');
      at = line.length;
      return 'leaf';
    }
    if ((m = /^\[\^([^\]\s]+)\]:[ \t]*/.exec(rest)) && container.type !== 'paragraph') {
      closeUnmatched();
      block = add('note');
      block.label = m[1];
      if (!notes.has(label(m[1]))) notes.set(label(m[1]), block);
      toText();
      advance(m[0].length);
      return 'box';
    }
    if (container.type !== 'list' || /^[*+\-\d]/.test(rest)) {
      var data = listMarker(container);
      if (data) {
        closeUnmatched();
        if (tip.type !== 'list' || tip.ordered !== data.ordered || tip.mark !== data.mark) {
          block = add('list');
          block.ordered = data.ordered;
          block.mark = data.mark;
          block.start = data.start;
        }
        add('item').offset = data.offset;
        return 'box';
      }
    }
    if (
      container.type === 'paragraph' &&
      DELIMITER_ROW.test(rest) &&
      /[|:]/.test(rest + container.text.slice(container.text.lastIndexOf('\n', container.text.length - 2)))
    ) {
      var above = container.text.replace(/\n$/, ''),
        cut = above.lastIndexOf('\n') + 1,
        head = cells(above.slice(cut)),
        marks = cells(rest);
      if (head.length === marks.length && container === tip) {
        if (cut) {
          container.text = above.slice(0, cut);
          close(container);
          block = add('table');
          block.line = number - 1;
        } else {
          container.type = 'table';
          block = container;
          block.text = '';
        }
        block.head = head;
        block.align = marks.map(function (c) {
          return c[0] === ':' ? (/:$/.test(c) && c.length > 1 ? 'center' : 'left') : /:$/.test(c) ? 'right' : '';
        });
        block.rows = [];
        at = line.length;
        return 'leaf';
      }
    }
    return null;
  }

  var matched = root;
  function closeUnmatched() {
    while (tip !== matched) close(tip);
  }

  for (number = 0; number < lines.length; number++) {
    line = lines[number];
    at = column = 0;
    part = false;
    var container = root,
      last,
      done = false;
    while ((last = container.kids[container.kids.length - 1]) && last.open) {
      look();
      var answer = continues(last);
      if (answer === 'done') done = true;
      if (answer !== 'yes') break;
      container = last;
    }
    if (done) continue;
    var before = tip;
    matched = container;
    look();
    var leaf = container.type !== 'paragraph' && container.type !== 'table' && !/^(?:document|quote|item|list|note)$/.test(container.type);
    while (!leaf) {
      look();
      if (indent() < 4 && !/^[#`~*+_=<>\-\d|:[]/.test(line.slice(next, next + 1))) {
        toText();
        break;
      }
      var kind = starts(container);
      if (!kind) {
        toText();
        break;
      }
      container = matched = tip;
      if (kind === 'leaf') leaf = true;
    }
    look();
    if (tip === before && matched !== tip && !blank && tip.type === 'paragraph') {
      tip.text += restOfLine().replace(/^[ \t]+/, '') + '\n'; // a paragraph goes on without the marks of the blocks around it
      continue;
    }
    closeUnmatched();
    if (blank && container.kids.length) container.kids[container.kids.length - 1].blankAfter = true;
    var emptyItem = container.type === 'item' && !container.kids.length && container.line === number;
    var countsAsBlank =
      blank && !/^(?:quote|heading|rule)$/.test(container.type) && !(container.type === 'code' && container.fence) && !emptyItem;
    for (var b = container; b; b = b.parent) b.blankAfter = countsAsBlank;
    switch (container.type) {
      case 'paragraph':
        container.text += line.slice(next) + '\n';
        break;
      case 'code':
        if (container.fresh) container.fresh = false;
        else container.text += restOfLine() + '\n';
        break;
      case 'html':
        container.text += restOfLine() + '\n';
        if (container.stop && container.stop.test(line.slice(at))) close(container);
        break;
      case 'table':
        if (at < line.length) container.rows.push({ line: number, cells: cells(line.slice(next)) });
        break;
      case 'heading':
      case 'rule':
        break;
      default:
        if (!blank) add('paragraph').text = line.slice(next) + '\n';
    }
  }
  while (tip && tip !== root) close(tip);
  root.lines = lines.length;
  return { root: root, refs: refs, notes: notes };
}

function endsBlank(block) {
  for (; block; block = block.kids[block.kids.length - 1]) {
    if (block.blankAfter) return true;
    if (block.type !== 'list' && block.type !== 'item') return false;
  }
  return false;
}

// A list is tight, without space between its items, when no blank line separates its items or the blocks in them.
function isTight(list) {
  return list.kids.every(function (item, i) {
    if (endsBlank(item) && i < list.kids.length - 1) return false;
    return item.kids.every(function (kid, k) {
      return !(endsBlank(kid) && (i < list.kids.length - 1 || k < item.kids.length - 1));
    });
  });
}

function label(s) {
  return s.trim().replace(/\s+/g, ' ').toLowerCase().toUpperCase();
}

// ---------------------------------------------------------------- addresses

var LABEL = /^\[((?:[^\\[\]]|\\[^])*)\]/;
var TITLE = /^(?:"((?:[^"\\]|\\[^])*)"|'((?:[^'\\]|\\[^])*)'|\(((?:[^()\\]|\\[^])*)\))/;

// The address at the start of s as { size, url }, or null.
function readAddress(s) {
  if (s[0] === '<') {
    var m = /^<((?:[^<>\n\\]|\\.)*)>/.exec(s);
    return m ? { size: m[0].length, url: m[1] } : null;
  }
  var depth = 0,
    i = 0;
  for (; i < s.length; i++) {
    if (s[i] === '\\' && PUNCTUATION.test(s[i + 1] || '')) i++;
    else if (s[i] === '(') {
      if (++depth > 32) return null;
    } else if (s[i] === ')') {
      if (!depth) break;
      depth--;
    } else if (s.charCodeAt(i) <= 32 || s.charCodeAt(i) === 127) break;
  }
  return depth ? null : { size: i, url: s.slice(0, i) };
}

// Reads [name]: address "title" at the start of text into refs. Gives how much was used, or 0.
function readDefinition(text, refs) {
  var m = LABEL.exec(text);
  if (!m || !m[1].trim() || m[1].length > 999 || m[1][0] === '^' || text[m[0].length] !== ':') return 0;
  var i = m[0].length + 1;
  i += /^[ \t]*\n?[ \t]*/.exec(text.slice(i))[0].length;
  var address = readAddress(text.slice(i));
  if (!address || !address.size) return 0;
  i += address.size;
  var space = /^[ \t]*\n?[ \t]*/.exec(text.slice(i))[0],
    title = space && TITLE.exec(text.slice(i + space.length)),
    end = 0,
    value;
  if (title) {
    var after = /^[ \t]*(?:\n|$)/.exec(text.slice(i + space.length + title[0].length));
    if (after) {
      end = i + space.length + title[0].length + after[0].length;
      value = title[1] !== undefined ? title[1] : title[2] !== undefined ? title[2] : title[3];
    }
  }
  if (!end) {
    var line = /^[ \t]*(?:\n|$)/.exec(text.slice(i));
    if (!line) return 0;
    end = i + line[0].length;
  }
  var name = label(m[1]);
  if (!refs.has(name)) refs.set(name, { url: address.url, title: value });
  return end;
}

// ---------------------------------------------------------------- text inside a block
//
// The text becomes a row of pieces: { html, plain } is finished, { text } still has to be searched for addresses and emoji, and
// { mark, n } is a run of * _ or ~ that may turn out to be emphasis.

var CODE_SPAN = /`+/g;
var INLINE_HTML = new RegExp(
  '^(?:' + OPEN_TAG + '|' + CLOSE_TAG + '|<!-->|<!--->|<!--[^]*?-->|<\\?[^]*?\\?>|<![A-Za-z][^>]*>|<!\\[CDATA\\[[^]*?\\]\\]>)'
);
var AUTOLINK = /^<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)>/;
var MAIL_LINK =
  /^<([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)>/;
var SPACE = /^[\s\u00a0]$/;
var SYMBOL = /^[\p{P}$+<=>^`|~]$/u;
var SPECIAL = /[\\`*_~[\]!<&\n$:w]/g;

function Inline(page, inLink) {
  this.page = page; // refs, notes, options and what has been counted so far
  this.inLink = inLink;
}

Inline.prototype.pieces = function (s) {
  var row = [],
    brackets = [],
    floor = 0,
    i = 0,
    page = this.page,
    inLink = this.inLink,
    noTicks = {};
  function text(t) {
    var last = row[row.length - 1];
    if (last && last.text !== undefined) last.text += t;
    else row.push({ text: t });
  }
  function done(html, plain) {
    row.push({ html: html, plain: plain || '' });
  }

  while (i < s.length) {
    SPECIAL.lastIndex = i;
    var m = SPECIAL.exec(s);
    if (!m) {
      text(s.slice(i));
      break;
    }
    if (m.index > i) text(s.slice(i, m.index));
    i = m.index;
    var c = s[i],
      rest;
    switch (c) {
      case '\\':
        if (s[i + 1] === '\n') {
          done('<br>\n', '\n');
          i = skipSpaces(s, i + 2);
        } else if (PUNCTUATION.test(s[i + 1] || '')) {
          done(escapeHTML(s[i + 1]), s[i + 1]);
          i += 2;
        } else {
          text(c);
          i++;
        }
        continue;

      case '\n':
        var last = row[row.length - 1],
          hard = false;
        if (last && last.text !== undefined) {
          hard = / {2,}$/.test(last.text);
          last.text = last.text.replace(/[ \t]+$/, '');
        }
        done(hard || page.breaks ? '<br>\n' : '\n', '\n');
        i = skipSpaces(s, i + 1);
        continue;

      case '`':
        CODE_SPAN.lastIndex = i;
        var ticks = CODE_SPAN.exec(s)[0],
          end = -1;
        i += ticks.length;
        if (!noTicks[ticks.length]) {
          for (CODE_SPAN.lastIndex = i; (m = CODE_SPAN.exec(s));) {
            if (m[0].length !== ticks.length) continue;
            end = m.index;
            break;
          }
          if (end < 0) noTicks[ticks.length] = true;
        }
        if (end < 0) text(ticks);
        else {
          var code = s.slice(i, end).replace(/\n/g, ' ');
          if (code[0] === ' ' && code[code.length - 1] === ' ' && code.trim()) code = code.slice(1, -1);
          done('<code>' + escapeHTML(code) + '</code>', code);
          i = end + ticks.length;
        }
        continue;

      case '$':
        var math = mathAt(s, i);
        if (math) {
          done(mathHTML(math.tex, math.display), math.tex);
          i += math.size;
        } else {
          text(c);
          i++;
        }
        continue;

      case '*':
      case '_':
      case '~':
        var n = 1;
        while (s[i + n] === c) n++;
        var before = i ? charBefore(s, i) : '\n',
          after = i + n < s.length ? String.fromCodePoint(s.codePointAt(i + n)) : '\n';
        var left = !SPACE.test(after) && (!SYMBOL.test(after) || SPACE.test(before) || SYMBOL.test(before));
        var right = !SPACE.test(before) && (!SYMBOL.test(before) || SPACE.test(after) || SYMBOL.test(after));
        var opens = c === '_' ? left && (!right || SYMBOL.test(before)) : left;
        var closes = c === '_' ? right && (!left || SYMBOL.test(after)) : right;
        if (c === '~' && n > 2) text(s.slice(i, i + n));
        else row.push({ mark: c, n: n, was: n, opens: opens, closes: closes, before: '', after: '' });
        i += n;
        continue;

      case '!':
        if (s[i + 1] === '[') {
          brackets.push({ at: row.length, from: i + 2, image: true });
          row.push({ text: '![' });
          row.push({ html: '', plain: '' });
          i += 2;
        } else {
          text(c);
          i++;
        }
        continue;

      case '[':
        var note = /^\[\^([^\]\s[]+)\]/.exec(s.slice(i, i + 200)),
          def = note && page.notes.get(label(note[1]));
        if (def && s[i + note[0].length] !== '(') {
          done(noteMark(page, def), '');
          i += note[0].length;
          continue;
        }
        brackets.push({ at: row.length, from: i + 1, image: false });
        row.push({ text: '[' });
        row.push({ html: '', plain: '' });
        i++;
        continue;

      case ']':
        i = closeBracket(i + 1);
        continue;

      case '<':
        rest = s.slice(i);
        if ((m = AUTOLINK.exec(rest))) done(linkHTML(m[1].replace(/&/g, '&amp;'), '') + escapeHTML(m[1]) + '</a>', m[1]);
        else if ((m = MAIL_LINK.exec(rest))) done(linkHTML('mailto:' + m[1], '') + escapeHTML(m[1]) + '</a>', m[1]);
        else if ((m = INLINE_HTML.exec(rest))) done(cleanHTML(m[0]), '');
        else {
          text(c);
          i++;
          continue;
        }
        i += m[0].length;
        continue;

      case '&':
        var entity = entityAt(s.slice(i, i + 40));
        if (entity) {
          done(entity.html, entity.html);
          i += entity.size;
        } else {
          text(c);
          i++;
        }
        continue;

      case ':':
      case 'w':
        // An address in plain text. Its characters must not be taken for emphasis, so it is read here.
        var link =
          !inLink &&
          !brackets.some(function (b, n) {
            return b.image || n >= floor;
          }) &&
          bareAddress(s, i);
        if (link) {
          var lastPiece = row[row.length - 1];
          if (link.back) lastPiece.text = lastPiece.text.slice(0, -link.back);
          done(linkHTML(escapeHTML(link.url), '') + escapeHTML(link.shown) + '</a>', link.shown);
          i += link.size - link.back;
        } else {
          text(c);
          i++;
        }
        continue;
    }
  }
  emphasis(row, 0);
  return row;

  function closeBracket(i) {
    var open = brackets.pop();
    if (!open) {
      text(']');
      return i;
    }
    var dead = !open.image && brackets.length < floor; // a link cannot hold another link
    floor = Math.min(floor, brackets.length);
    if (dead) {
      text(']');
      return i;
    }
    var target = null,
      end = i,
      m,
      rest;
    if (s[i] === '(') {
      var j = i + 1 + /^\s*/.exec(s.slice(i + 1))[0].length,
        address = readAddress(s.slice(j));
      if (address) {
        j += address.size;
        var space = /^\s*/.exec(s.slice(j))[0].length,
          title = space ? TITLE.exec(s.slice(j + space)) : null;
        if (title) {
          var close = /^\s*\)/.exec(s.slice(j + space + title[0].length));
          if (close) {
            end = j + space + title[0].length + close[0].length;
            target = { url: address.url, title: title[1] !== undefined ? title[1] : title[2] !== undefined ? title[2] : title[3] };
          }
        } else if (s[j + space] === ')') {
          end = j + space + 1;
          target = { url: address.url };
        }
      }
    }
    if (!target) {
      rest = s.slice(i);
      m = LABEL.exec(rest);
      var name = m && m[1].trim() ? m[1] : s.slice(open.from, i - 1);
      if (name.length < 1000 && !(m && m[1].trim() ? false : /(^|[^\\])\[/.test(name))) target = page.refs.get(label(name)) || null;
      if (target) end = i + (m && (m[1].trim() || m[0] === '[]') ? m[0].length : 0);
    }
    if (!target) {
      text(']');
      return i;
    }
    emphasis(row, open.at + 1);
    var inside = row.splice(open.at + 1),
      head = row[open.at],
      title = target.title ? ' title="' + unescapeToHTML(target.title) + '"' : '';
    head.text = head.text.slice(0, -(open.image ? 2 : 1));
    var url = unescapeToHTML(target.url);
    if (open.image) {
      var alt = inside.map(plainOf).join('');
      done(imageHTML(url, escapeHTML(alt.replace(/\n/g, ' ')), title), alt);
      return end;
    }
    done(linkHTML(url, title), '');
    inside.forEach(function (p) {
      p.linked = true;
    });
    Array.prototype.push.apply(row, inside);
    done('</a>', '');
    floor = brackets.length;
    return end;
  }
};

function skipSpaces(s, i) {
  while (s[i] === ' ' || s[i] === '\t') i++;
  return i;
}

function charBefore(s, i) {
  var c = s.charCodeAt(i - 1);
  return c >= 0xdc00 && c < 0xe000 && i > 1 ? s.slice(i - 2, i) : s[i - 1];
}

function plainOf(p) {
  if (p.text !== undefined) return p.text;
  return p.mark ? p.mark.repeat(p.n) : p.plain;
}

// Pairs up the runs of * _ and ~ from a place in the row on, the inner ones first.
function emphasis(row, from) {
  var floor = {};
  for (var c = from; c < row.length; c++) {
    var closer = row[c];
    if (!closer.mark || !closer.closes || closer.used) continue;
    while (closer.n > 0) {
      var key = closer.mark + (closer.opens ? 1 : 0) + (closer.was % 3),
        low = Math.max(from, floor[key] || 0),
        o = c - 1,
        opener = null;
      for (; o >= low; o--) {
        var p = row[o];
        if (p.mark !== closer.mark || !p.opens || p.used || !p.n) continue;
        if (p.mark !== '~' && (p.closes || closer.opens) && (p.was + closer.was) % 3 === 0 && (p.was % 3 || closer.was % 3)) continue;
        opener = p;
        break;
      }
      if (!opener) {
        floor[key] = c;
        break;
      }
      if (closer.mark === '~' && opener.n !== closer.n) {
        // one ~ and two do not go together, and neither can be used again
        for (; o <= c; o++) if (row[o].mark) row[o].used = true;
        break;
      }
      var many = closer.mark === '~' ? closer.n : opener.n > 1 && closer.n > 1 ? 2 : 1;
      var tag = closer.mark === '~' ? 'del' : many === 2 ? 'strong' : 'em';
      opener.after = '<' + tag + '>' + opener.after;
      closer.before += '</' + tag + '>';
      opener.n -= many;
      closer.n -= many;
      for (o++; o < c; o++) if (row[o].mark) row[o].used = true;
    }
  }
  for (c = from; c < row.length; c++) if (row[c].mark) row[c].used = true;
}

// www. and http addresses that stand in the text without any marks. i is at the w or the colon.
function bareAddress(s, i) {
  var back = 0,
    start = i,
    m;
  if (s[i] === 'w') {
    if (!s.startsWith('www.', i) || (i && !/[\s*_~(]/.test(s[i - 1]))) return null;
  } else {
    if (!s.startsWith('://', i)) return null;
    m = /(?:https?|ftp)$/i.exec(s.slice(Math.max(0, i - 5), i));
    if (!m || /[a-zA-Z0-9]/.test(s[i - m[0].length - 1] || '')) return null;
    back = m[0].length;
    start = i - back;
  }
  var url = /^[^\s<]+/.exec(s.slice(start))[0],
    host = /^(?:[a-z]+:\/\/)?([^/?#:]*)/i.exec(url)[1];
  if (!/^[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*\.?/u.test(host) || (!back && !/\.[^.]/.test(host))) return null;
  var parts = /^[\p{L}\p{N}._-]*/u.exec(host)[0].split('.');
  if (parts.slice(-2).join('').indexOf('_') >= 0) return null;
  // Punctuation at the end belongs to the sentence, and so does a ) without its (.
  for (;;) {
    if (/[?!.,:*_~'"]$/.test(url)) url = url.slice(0, -1);
    else if (/\)$/.test(url) && url.split(')').length > url.split('(').length) url = url.slice(0, -1);
    else if ((m = /&[a-zA-Z0-9]+;$/.exec(url))) url = url.slice(0, m.index);
    else if (/;$/.test(url)) url = url.slice(0, -1);
    else break;
  }
  return { size: url.length, back: back, shown: url, url: back ? url : 'http://' + url };
}

var MAIL = /(?:(mailto:|xmpp:))?[a-zA-Z0-9.+_-]+@[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+/g;

// What is left as text: mail addresses, emoji names and the characters HTML needs escaped.
function finishText(t, inLink) {
  if (t.indexOf('@') < 0 || inLink) return emoji(escapeHTML(t));
  var out = '',
    at = 0,
    m;
  for (MAIL.lastIndex = 0; (m = MAIL.exec(t));) {
    var mail = m[0];
    if (/[-_]$/.test(mail)) continue;
    out += emoji(escapeHTML(t.slice(at, m.index))) + linkHTML((m[1] ? '' : 'mailto:') + mail, '') + mail + '</a>';
    at = m.index + mail.length;
  }
  return out + emoji(escapeHTML(t.slice(at)));
}

function emoji(html) {
  if (html.indexOf(':') < 0) return html;
  // GitHub wants a space before the name, the start of the text or another emoji.
  return html.replace(/(^|\s)((?::[a-z0-9_+-]+:)+)/g, function (all, space, names) {
    return (
      space +
      names.replace(/:([^:]+):/g, function (one, name) {
        return emojiNamed(name) || one;
      })
    );
  });
}

// The text of a block as HTML.
function inlineHTML(page, s, inLink) {
  var row = new Inline(page, inLink).pieces(s),
    out = '',
    text = '',
    linked = false;
  function flush() {
    if (text) out += finishText(text, linked || inLink);
    text = '';
  }
  row.forEach(function (p) {
    if (!!p.linked !== linked) {
      flush();
      linked = !!p.linked;
    }
    if (p.text !== undefined) text += p.text;
    else if (p.mark) {
      if (p.before) {
        flush();
        out += p.before;
      }
      text += p.mark.repeat(p.n);
      if (p.after) {
        flush();
        out += p.after;
      }
    } else {
      flush();
      out += p.html;
    }
  });
  flush();
  if (out.indexOf('<strong>') === out.lastIndexOf('<strong>')) return out;
  // Bold straight inside bold is just bold.
  var open = [];
  return out.replace(/<(\/?)(strong|em|del|a)\b[^>]*>/g, function (tag, end, name) {
    if (!end) {
      var double = name === 'strong' && /^strong/.test(open[open.length - 1] || '');
      open.push(double ? 'strong again' : name);
      return double ? '' : tag;
    }
    return open.pop() === 'strong again' ? '' : tag;
  });
}

// ---------------------------------------------------------------- HTML that is safe to show
//
// GitHub shows some HTML and drops the rest. The web view runs no scripts and has no network, so this is about looking the same.

var TAGS = new Set(
  (
    'a abbr b bdo blockquote br caption center cite code dd del details dfn div dl dt em figcaption figure font h1 h2 h3 h4 h5 h6 h7 h8 hr i img ins kbd li mark ' +
    'ol p picture pre q rp rt ruby s samp source span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr'
  ).split(' ')
);
var ATTRIBUTES = new Set(
  (
    'abbr align alt border cellpadding cellspacing cite color colspan datetime dir height href hreflang hspace id itemprop label lang media name nowrap open rel ' +
    'reversed rowspan rules scope size span src srcset start summary tabindex title type valign vspace width'
  ).split(' ')
);
var SHOWN_AS_TEXT = /^<\/?(?:title|textarea|style|xmp|iframe|noembed|noframes|script|plaintext)(?=[\s/>]|$)/i;
var PIECE = new RegExp(
  '<!--[^]*?(?:-->|$)|<\\?[^]*?\\?>|<!\\[CDATA\\[[^]*?\\]\\]>|<![A-Za-z][^>]*>|(</?)([A-Za-z][A-Za-z0-9-]*)((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>|</?[A-Za-z][^]*$|<',
  'g'
);
var ONE_ATTRIBUTE = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function safeURL(url) {
  var plain = url.replace(/&(?:#x?[0-9a-f]+|colon|tab|newline);?/gi, ':').replace(/[\u0000-\u0020]/g, '');
  var scheme = /^([^/?#]*?):/.exec(plain);
  return !scheme || /^(?:https?|mailto|ftp|xmpp|irc|ircs|tel|sms|geo|git|ssh|svn)$/i.test(scheme[1]);
}

function cleanHTML(html) {
  return html.replace(PIECE, function (all, open, name, rest) {
    if (all === '<') return '&lt;';
    if (!open) return '';
    if (SHOWN_AS_TEXT.test(all)) return escapeHTML(all);
    name = name.toLowerCase();
    if (!TAGS.has(name)) return '';
    if (open === '</') return '</' + name + '>';
    var out = '',
      url = '',
      m;
    for (ONE_ATTRIBUTE.lastIndex = 0; (m = ONE_ATTRIBUTE.exec(rest));) {
      var key = m[1].toLowerCase(),
        value = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] || '';
      if (!ATTRIBUTES.has(key)) continue;
      value = value
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/&(?!#?\w+;)/g, '&amp;');
      if (key === 'id' || (key === 'name' && name === 'a')) value = 'user-content-' + value;
      if (key === 'href' || key === 'src') {
        if (!safeURL(value)) continue;
        if (key === 'src') url = value;
        if (key === 'href') value = pageURL(value);
      }
      out += ' ' + key + '="' + value + '"';
    }
    if (name === 'img' && isRemote(url)) return remotePicture(url, (/ alt="([^"]*)"/.exec(out) || ['', ''])[1]);
    if (name === 'source') return '';
    return '<' + name + out + '>';
  });
}

function isRemote(url) {
  return /^(?:https?:)?\/\//i.test(url);
}

// An address in the page itself points to a heading, whose id has the prefix GitHub puts before it.
function pageURL(url) {
  return url[0] === '#' && url.length > 1 && url.indexOf('#user-content-') ? '#user-content-' + url.slice(1) : url;
}

function linkHTML(url, title) {
  if (!safeURL(url)) return '<a>';
  return '<a href="' + escapeQuotes(pageURL(url)) + '"' + title + '>';
}

function escapeQuotes(s) {
  return s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function imageHTML(url, alt, title) {
  if (!safeURL(url)) return alt;
  if (isRemote(url)) return remotePicture(url, alt);
  return '<img src="' + escapeQuotes(url) + '" alt="' + alt + '"' + title + '>';
}

// The app keeps plugins' pages off the network, so a picture on the web is shown as a label.
function remotePicture(url, alt) {
  return '<span class="remote" title="' + escapeQuotes(url) + '">' + (alt || 'Picture on the web') + '</span>';
}

// ---------------------------------------------------------------- formulas
//
// GitHub draws $...$, $`...`$ and $$...$$ as formulas written in TeX. This reads the common part of TeX and gives MathML, which the web view
// draws by itself. A formula with a command that is not here is shown as it was typed.

var TEX_LETTERS =
  'alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π varpi ϖ rho ρ ' +
  'varrho ϱ sigma σ varsigma ς tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ ' +
  'Psi Ψ Omega Ω infty ∞ partial ∂ nabla ∇ ell ℓ hbar ℏ Re ℜ Im ℑ aleph ℵ emptyset ∅ varnothing ∅ angle ∠ triangle △ top ⊤ bot ⊥ prime ′ degree °';
var TEX_SIGNS =
  'pm ± mp ∓ times × div ÷ cdot ⋅ ast ∗ star ⋆ circ ∘ bullet ∙ oplus ⊕ ominus ⊖ otimes ⊗ odot ⊙ cap ∩ cup ∪ setminus ∖ wedge ∧ land ∧ vee ∨ lor ∨ neg ¬ ' +
  'lnot ¬ le ≤ leq ≤ ge ≥ geq ≥ ll ≪ gg ≫ ne ≠ neq ≠ equiv ≡ approx ≈ sim ∼ simeq ≃ cong ≅ propto ∝ in ∈ notin ∉ ni ∋ subset ⊂ supset ⊃ subseteq ⊆ ' +
  'supseteq ⊇ mid ∣ parallel ∥ perp ⟂ vdash ⊢ models ⊨ forall ∀ exists ∃ nexists ∄ to → rightarrow → leftarrow ← gets ← leftrightarrow ↔ Rightarrow ⇒ ' +
  'implies ⟹ Leftarrow ⇐ Leftrightarrow ⇔ iff ⟺ mapsto ↦ longrightarrow ⟶ uparrow ↑ downarrow ↓ ldots … dots … cdots ⋯ vdots ⋮ ddots ⋱ therefore ∴ ' +
  'because ∵ langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ lbrace { rbrace } vert | Vert ‖ backslash \\ colon :';
var TEX_BIG = 'sum ∑ prod ∏ coprod ∐ bigcup ⋃ bigcap ⋂ bigoplus ⨁ bigotimes ⨂ int ∫ iint ∬ iiint ∭ oint ∮';
var TEX_NAMES = new Set(
  'sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim limsup liminf max min sup inf det dim ker deg gcd arg Pr hom'.split(
    ' '
  )
);
var TEX_ACCENTS = {
  hat: '^',
  widehat: '^',
  bar: '‾',
  overline: '‾',
  vec: '→',
  overrightarrow: '→',
  dot: '˙',
  ddot: '¨',
  tilde: '~',
  widetilde: '~',
  check: 'ˇ',
  overbrace: '⏞',
};
var TEX_FONTS = {
  mathbb: 'double-struck',
  mathcal: 'script',
  mathscr: 'script',
  mathfrak: 'fraktur',
  mathbf: 'bold',
  boldsymbol: 'bold-italic',
  mathsf: 'sans-serif',
  mathtt: 'monospace',
};
var TEX_SPACES = { ',': 0.17, ':': 0.22, ';': 0.28, ' ': 0.25, '!': -0.17, quad: 1, qquad: 2 };
var TEX_FENCES = {
  matrix: ['', ''],
  pmatrix: ['(', ')'],
  bmatrix: ['[', ']'],
  Bmatrix: ['{', '}'],
  vmatrix: ['|', '|'],
  Vmatrix: ['‖', '‖'],
  cases: ['{', ''],
};
var FONT_STARTS = {
  'double-struck': [0x1d538, 0x1d552, 0x1d7d8],
  script: [0x1d49c, 0x1d4b6],
  fraktur: [0x1d504, 0x1d51e],
  bold: [0x1d400, 0x1d41a, 0x1d7ce],
  'bold-italic': [0x1d468, 0x1d482],
  'sans-serif': [0x1d5a0, 0x1d5ba, 0x1d7e2],
  monospace: [0x1d670, 0x1d68a, 0x1d7f6],
};
// The letters that were in Unicode before the rest of their alphabet.
var FONT_GAPS = { 'double-struck': 'CℂHℍNℕPℙQℚRℝZℤ', script: 'BℬEℰFℱHℋIℐLℒMℳRℛeℯgℊoℴ', fraktur: 'CℭHℌIℑRℜZℨ' };

function table(words) {
  var out = {},
    list = words.split(' ');
  for (var i = 0; i < list.length; i += 2) out[list[i]] = list[i + 1];
  return out;
}
TEX_LETTERS = table(TEX_LETTERS);
TEX_SIGNS = table(TEX_SIGNS);
TEX_BIG = table(TEX_BIG);

// The formula at a $ as { size, tex, display }, or null when the $ is just a dollar.
function mathAt(s, i) {
  var m = /^\$\$([^$]+)\$\$/.exec(s.slice(i, i + 4000));
  if (m) return { size: m[0].length, tex: m[1], display: true };
  if (i && /[\w$\\]/.test(s[i - 1])) return null;
  m =
    /^\$`([^`]+)`\$/.exec(s.slice(i, i + 4000)) ||
    /^\$((?:[^\s$\\]|\\[^])(?:(?:[^$\\\n]|\\[^])*(?:[^\s$\\]|\\[^]))?)\$(?![\w$])/.exec(s.slice(i, i + 4000));
  return m ? { size: m[0].length, tex: m[1], display: false } : null;
}

function mathHTML(tex, display) {
  var body;
  try {
    body = new Tex(tex).all();
  } catch (e) {
    return '<code class="tex" title="' + escapeHTML(e.message) + '">' + escapeHTML(tex.trim()) + '</code>';
  }
  return '<math' + (display ? ' display="block"' : '') + '><mrow>' + body + '</mrow></math>';
}

function Tex(source) {
  this.words = source.match(/\\(?:[a-zA-Z]+\*?|[^])|[^\s\\]|\s+/g) || [];
  this.i = 0;
  this.font = '';
}

Tex.prototype = {
  peek: function () {
    while (/^\s/.test(this.words[this.i] || '')) this.i++;
    return this.words[this.i];
  },
  all: function () {
    var out = this.row();
    if (this.peek() !== undefined) throw new Error('Unexpected ' + this.peek());
    return out;
  },
  // Everything up to a word that ends a group, row or cell.
  row: function () {
    var out = '',
      w;
    while ((w = this.peek()) !== undefined && !/^(?:\}|&|\\\\|\\end|\\right|\\cr)$/.test(w)) out += this.scripted();
    return out;
  },
  // One thing with what is written above and below it.
  scripted: function () {
    var big = /^\\(?:sum|prod|coprod|big[a-z]+|lim|limsup|liminf|max|min|sup|inf)$/.test(this.peek()),
      base = this.one(),
      below = '',
      above = '',
      w;
    while ((w = this.peek()) === '^' || w === '_' || w === "'" || w === '\\limits' || w === '\\nolimits') {
      this.i++;
      if (w === "'") above += '<mo>′</mo>';
      else if (w === '^') above += this.one();
      else if (w === '_') below += this.one();
    }
    if (!above && !below) return base;
    var kind = big ? (above && below ? 'munderover' : above ? 'mover' : 'munder') : above && below ? 'msubsup' : above ? 'msup' : 'msub';
    return (
      '<' +
      kind +
      '>' +
      base +
      (below ? '<mrow>' + below + '</mrow>' : '') +
      (above ? '<mrow>' + above + '</mrow>' : '') +
      '</' +
      kind +
      '>'
    );
  },
  group: function () {
    if (this.peek() !== '{') return this.one();
    this.i++;
    var out = this.row();
    if (this.peek() !== '}') throw new Error('A } is missing');
    this.i++;
    return '<mrow>' + out + '</mrow>';
  },
  // The words of a { } group as they are, for text and names.
  raw: function () {
    if (this.peek() !== '{') return this.words[this.i++] || '';
    var out = '',
      depth = 1;
    for (this.i++; this.i < this.words.length; this.i++) {
      var w = this.words[this.i];
      if (w === '{') depth++;
      if (w === '}' && !--depth) break;
      out += w;
    }
    this.i++;
    return out;
  },
  letter: function (c) {
    var starts = FONT_STARTS[this.font],
      gap = (FONT_GAPS[this.font] || '').indexOf(c);
    if (!starts) return c;
    if (gap >= 0) return FONT_GAPS[this.font][gap + 1];
    if (/[A-Z]/.test(c)) return String.fromCodePoint(starts[0] + c.charCodeAt(0) - 65);
    if (/[a-z]/.test(c)) return String.fromCodePoint(starts[1] + c.charCodeAt(0) - 97);
    return /\d/.test(c) && starts[2] ? String.fromCodePoint(starts[2] + Number(c)) : c;
  },
  fence: function () {
    var w = this.words[this.i++] || '';
    if (w === '.') return '';
    return w === '\\{' ? '{' : w === '\\}' ? '}' : w === '\\|' ? '‖' : w[0] === '\\' ? TEX_SIGNS[w.slice(1)] || w.slice(1) : w;
  },
  one: function () {
    var w = this.peek(),
      out;
    if (w === undefined) throw new Error('Something is missing at the end');
    if (w === '{') return this.group();
    this.i++;
    if (/^\d$/.test(w)) {
      out = this.letter(w);
      while (/^[\d.]$/.test(this.words[this.i] || '') && (this.words[this.i] !== '.' || /^\d$/.test(this.words[this.i + 1] || '')))
        out += this.letter(this.words[this.i++]);
      return '<mn>' + out + '</mn>';
    }
    if (/^[a-zA-Z]$/.test(w)) return '<mi>' + this.letter(w) + '</mi>';
    if (w === '~') return '<mspace width="0.25em"/>';
    if (w[0] !== '\\') {
      if (/^[\^_}&#]$/.test(w)) throw new Error('Unexpected ' + w);
      return (/^[()[\]|]$/.test(w) ? '<mo stretchy="false">' : '<mo>') + escapeHTML(w === '-' ? '−' : w === '*' ? '∗' : w) + '</mo>';
    }
    return this.command(w.slice(1));
  },
  command: function (name) {
    var a, b, before;
    if (TEX_LETTERS[name]) return '<mi>' + TEX_LETTERS[name] + '</mi>';
    if (TEX_SIGNS[name]) return '<mo>' + escapeHTML(TEX_SIGNS[name]) + '</mo>';
    if (TEX_BIG[name]) return '<mo>' + TEX_BIG[name] + '</mo>';
    if (TEX_NAMES.has(name)) return '<mi mathvariant="normal">' + name + '</mi><mspace width="0.1em"/>';
    if (TEX_SPACES[name] !== undefined) return '<mspace width="' + TEX_SPACES[name] + 'em"/>';
    if (/^[{}%$#&_|]$/.test(name)) return '<mo stretchy="false">' + escapeHTML(name === '|' ? '‖' : name) + '</mo>';
    if (TEX_FONTS[name] || name === 'mathrm' || name === 'rm' || name === 'mathit') {
      before = this.font;
      this.font = TEX_FONTS[name] || '';
      a = this.group();
      this.font = before;
      return name === 'mathrm' ? a.replace(/<mi>(.)<\/mi>/g, '<mi mathvariant="normal">$1</mi>') : a;
    }
    if (TEX_ACCENTS[name])
      return (
        '<mover accent="true">' +
        this.group() +
        '<mo' +
        (/^wide|^over/.test(name) ? '' : ' stretchy="false"') +
        '>' +
        TEX_ACCENTS[name] +
        '</mo></mover>'
      );
    switch (name) {
      case 'frac':
      case 'dfrac':
      case 'tfrac':
      case 'cfrac':
        a = this.group();
        return '<mfrac>' + a + this.group() + '</mfrac>';
      case 'binom':
        a = this.group();
        return '<mrow><mo>(</mo><mfrac linethickness="0">' + a + this.group() + '</mfrac><mo>)</mo></mrow>';
      case 'sqrt':
        if (this.peek() !== '[') return '<msqrt>' + this.group() + '</msqrt>';
        for (b = '', this.i++; this.peek() !== undefined && this.peek() !== ']';) b += this.scripted();
        this.i++;
        return '<mroot>' + this.group() + '<mrow>' + b + '</mrow></mroot>';
      case 'text':
      case 'textrm':
      case 'textbf':
      case 'textit':
      case 'mbox':
        return '<mtext>' + escapeHTML(this.raw()).replace(/ /g, '\u00a0') + '</mtext>';
      case 'operatorname':
        return '<mi mathvariant="normal">' + escapeHTML(this.raw()) + '</mi>';
      case 'underline':
        return '<munder>' + this.group() + '<mo>_</mo></munder>';
      case 'underbrace':
        return '<munder>' + this.group() + '<mo>⏟</mo></munder>';
      case 'overset':
      case 'underset':
      case 'stackrel':
        a = this.group();
        b = this.group();
        return name === 'underset' ? '<munder>' + b + a + '</munder>' : '<mover>' + b + a + '</mover>';
      case 'left':
        a = this.fence();
        b = this.row();
        if (this.peek() !== '\\right') throw new Error('\\left without \\right');
        this.i++;
        return '<mrow>' + (a && '<mo>' + escapeHTML(a) + '</mo>') + b + '<mo>' + escapeHTML(this.fence()) + '</mo></mrow>';
      case 'big':
      case 'Big':
      case 'bigg':
      case 'Bigg':
        return '<mo>' + escapeHTML(this.fence()) + '</mo>';
      case 'not':
        return this.one().replace(/<\/m[io]>$/, '\u0338$&');
      case 'displaystyle':
      case 'textstyle':
      case 'nonumber':
        return '';
      case 'begin':
        return this.grid(this.raw());
    }
    throw new Error('\\' + name + ' is not known here');
  },
  grid: function (kind) {
    var name = kind.replace('*', ''),
      out = '',
      fences = TEX_FENCES[name],
      w;
    if (!fences && !/^(?:align|aligned|gather|gathered|split|equation|array)$/.test(name))
      throw new Error('\\begin{' + kind + '} is not known here');
    if (name === 'array') this.raw();
    var sides = /^(?:align|aligned|split)$/.test(name);
    for (var row = '', n = 0; ;) {
      row +=
        '<mtd' +
        (sides ? ' style="text-align:' + (n % 2 ? 'left' : 'right') + '"' : name === 'cases' ? ' style="text-align:left"' : '') +
        '>' +
        this.row() +
        '</mtd>';
      n++;
      w = this.peek();
      if (w === undefined) throw new Error('\\end is missing');
      this.i++;
      if (w === '&') continue;
      out += '<mtr>' + row + '</mtr>';
      row = '';
      n = 0;
      if (w === '\\end') break;
      if (w !== '\\\\') throw new Error('Unexpected ' + w);
      if (this.peek() === '\\end') {
        this.i++;
        break;
      }
    }
    if (this.raw() !== kind) throw new Error('\\end does not match');
    out = '<mtable' + (sides ? ' columnspacing="0.2em"' : '') + '>' + out + '</mtable>';
    return fences
      ? '<mrow>' + (fences[0] && '<mo>' + fences[0] + '</mo>') + out + (fences[1] && '<mo>' + fences[1] + '</mo>') + '</mrow>'
      : out;
  },
};

// ---------------------------------------------------------------- the page

// Names people write after ``` that are neither a language of the app nor the ending of its files.
var LANGUAGES = table(
  'node javascript py3 python python3 python golang go c++ cpp objective-c objc sh shell console shell shellsession shell svg html xml html json5 json scss css ' +
    'mysql sql postgresql sql postgres sql'
);
var ALERTS = {
  NOTE: ['Note', '<circle cx="8" cy="8" r="6.6"/><path d="M8 7.4v3.8M8 4.8v.1"/>'],
  TIP: ['Tip', '<path d="M5.8 11.2c0-1.6-2-2.4-2-5a4.2 4.2 0 0 1 8.4 0c0 2.6-2 3.4-2 5zM6.2 14h3.6"/>'],
  IMPORTANT: ['Important', '<path d="M2 2.3h12v9H8.6l-3 2.8v-2.8H2zM8 4.6v2.6M8 9.2v.1"/>'],
  WARNING: ['Warning', '<path d="M8 1.8l6.6 12H1.4zM8 6.2v3.4M8 11.6v.1"/>'],
  CAUTION: ['Caution', '<path d="M5.2 1.5h5.6l3.7 3.7v5.6l-3.7 3.7H5.2l-3.7-3.7V5.2zM8 4.6v3.8M8 11v.1"/>'],
};

// Where a block is in the text. The page gets the id of the one with the cursor from it, and the rest is taken out.
function at(block) {
  return '\u0001' + block.line + '\u0002';
}

function blocksHTML(page, list, tight) {
  return list
    .map(function (b) {
      return blockHTML(page, b, tight);
    })
    .filter(Boolean)
    .join('\n');
}

function blockHTML(page, b, tight) {
  var inner, name;
  switch (b.type) {
    case 'paragraph':
      inner = inlineHTML(page, b.text.trim());
      return tight ? inner : '<p' + at(b) + '>' + inner + '</p>';
    case 'heading':
      inner = inlineHTML(page, b.text);
      name = slug(page, inner);
      return '<h' + b.level + at(b) + ' id="user-content-' + name + '">' + inner + '</h' + b.level + '>';
    case 'rule':
      return '<hr' + at(b) + '>';
    case 'quote':
      return alertHTML(page, b) || '<blockquote' + at(b) + '>\n' + blocksHTML(page, b.kids) + '\n</blockquote>';
    case 'list':
      var tag = b.ordered ? 'ol' : 'ul',
        isTightList = isTight(b);
      inner = b.kids
        .map(function (item) {
          return itemHTML(page, item, isTightList);
        })
        .join('\n');
      return '<' + tag + (b.ordered && b.start !== 1 ? ' start="' + b.start + '"' : '') + '>\n' + inner + '\n</' + tag + '>';
    case 'code':
      return codeHTML(page, b);
    case 'html':
      return cleanHTML(b.text);
    case 'table':
      return tableHTML(page, b);
  }
  return '';
}

function itemHTML(page, item, tight) {
  var first = item.kids[0],
    box = '',
    task = first && first.type === 'paragraph' && /^\[([ xX])\][ \t]+(?=\S)/.exec(first.text);
  if (task) {
    var on = task[1] !== ' ';
    box = '<a class="task" href="n4m-task:' + page.tasks.length + '"><input type="checkbox"' + (on ? ' checked' : '') + '></a> ';
    page.tasks.push({ line: first.line, on: on });
    first.text = first.text.slice(task[0].length);
  }
  var out = '';
  item.kids.forEach(function (kid, i) {
    var html = blockHTML(page, kid, tight);
    if (!html) return;
    if (!i && box)
      html = tight
        ? box + html
        : html.replace('>', function () {
            return '>' + box;
          });
    var loose = !(tight && kid.type === 'paragraph');
    out += (loose && !/\n$/.test(out) ? '\n' : '') + html + (loose ? '\n' : '');
  });
  return '<li' + at(item) + (box ? ' class="task-item"' : '') + '>' + out + '</li>';
}

function alertHTML(page, quote) {
  var first = quote.kids[0],
    m = first && first.type === 'paragraph' && /^\[!(\w+)\][ \t]*(?:\n|$)/.exec(first.text),
    kind = m && ALERTS[m[1].toUpperCase()];
  if (!kind || quote.parent.type !== 'document') return '';
  var rest = first.text.slice(m[0].length),
    kids = quote.kids.slice(1);
  if (rest.trim()) kids.unshift(Object.assign({}, first, { text: rest }));
  if (!kids.length) return '';
  var icon = '<svg viewBox="0 0 16 16" width="16" height="16">' + kind[1] + '</svg>';
  return (
    '<div' +
    at(quote) +
    ' class="alert ' +
    kind[0].toLowerCase() +
    '"><p class="alert-title">' +
    icon +
    kind[0] +
    '</p>\n' +
    blocksHTML(page, kids) +
    '\n</div>'
  );
}

function tableHTML(page, b) {
  function row(list, tag) {
    return b.head
      .map(function (_, i) {
        return '<' + tag + (b.align[i] ? ' align="' + b.align[i] + '"' : '') + '>' + inlineHTML(page, list[i] || '') + '</' + tag + '>';
      })
      .join('\n');
  }
  var body = b.rows
    .map(function (r) {
      return '<tr' + at(r) + '>\n' + row(r.cells, 'td') + '\n</tr>';
    })
    .join('\n');
  return (
    '<table' +
    at(b) +
    '>\n<thead>\n<tr>\n' +
    row(b.head, 'th') +
    '\n</tr>\n</thead>' +
    (body && '\n<tbody>\n' + body + '\n</tbody>') +
    '\n</table>'
  );
}

function codeHTML(page, b) {
  var name = /^\S*/.exec(b.info || '')[0].toLowerCase(),
    text = b.text;
  if (name === 'math') return '<div' + at(b) + ' class="math">' + mathHTML(text, true) + '</div>';
  var open = '<pre' + at(b) + (name ? ' lang="' + unescapeToHTML(name) + '"' : '') + '><code>';
  var note = /^(?:mermaid|geojson|topojson|stl)$/.test(name)
    ? '\n<p class="hint">GitHub draws this as a ' + (name === 'mermaid' ? 'diagram' : name === 'stl' ? 'model' : 'map') + '.</p>'
    : '';
  return open + ((page.colour && page.colour(text, LANGUAGES[name] || name)) || escapeHTML(text)) + '</code></pre>' + note;
}

function slug(page, html) {
  var name = html
    .replace(/<[^>]*>/g, '')
    .replace(/&\w+;/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .trim()
    .replace(/ /g, '-');
  var n = page.slugs[name];
  page.slugs[name] = (n || 0) + 1;
  return n ? name + '-' + n : name;
}

function noteMark(page, note) {
  if (!note.refs) {
    note.refs = 0;
    page.used.push(note);
    note.number = page.used.length;
  }
  var name = escapeHTML(note.label),
    more = ++note.refs > 1 ? '-' + note.refs : '';
  return '<sup><a href="#user-content-fn-' + name + '" id="user-content-fnref-' + name + more + '">' + note.number + '</a></sup>';
}

function notesHTML(page) {
  var out = '';
  for (var i = 0; i < page.used.length; i++) {
    var note = page.used[i],
      name = escapeHTML(note.label),
      body = blocksHTML(page, note.kids),
      back = '';
    for (var n = 1; n <= note.refs; n++)
      back += ' <a href="#user-content-fnref-' + name + (n > 1 ? '-' + n : '') + '">↩' + (n > 1 ? '<sup>' + n + '</sup>' : '') + '</a>';
    body = /<\/p>$/.test(body) ? body.slice(0, -4) + back + '</p>' : body + '\n' + back;
    out += '<li' + at(note) + ' id="user-content-fn-' + name + '">\n' + body + '\n</li>\n';
  }
  return out && '<section class="footnotes">\n<ol>\n' + out + '</ol>\n</section>';
}

// The settings some files have between --- lines at the top. GitHub shows them as a table.
function frontMatter(source) {
  var m = /^---[ \t]*\n([^]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(source);
  if (!m) return null;
  var keys = [],
    simple = m[1].split('\n').every(function (l) {
      if (!l.trim() || /^\s*#/.test(l)) return true;
      var pair = /^([\w.-]+):(?:[ \t]+(.*))?$/.exec(l),
        item = /^[ \t]*-[ \t]+(.*)$/.exec(l);
      function bare(s) {
        return (s || '')
          .trim()
          .replace(/^(["'])(.*)\1$/, '$2')
          .replace(/^\[(.*)\]$/, '$1');
      }
      if (pair) keys.push([pair[1], bare(pair[2])]);
      else if (item && keys.length) keys[keys.length - 1][1] += (keys[keys.length - 1][1] && ', ') + bare(item[1]);
      else return false;
      return true;
    });
  if (!keys.length) return null;
  var html = '<pre lang="yaml"><code>' + escapeHTML(m[1]) + '</code></pre>';
  if (simple) {
    html =
      '<table>\n<thead>\n<tr>\n' +
      keys
        .map(function (k) {
          return '<th>' + escapeHTML(k[0]) + '</th>';
        })
        .join('\n') +
      '\n</tr>\n</thead>\n<tbody>\n<tr>\n' +
      keys
        .map(function (k) {
          return '<td>' + escapeHTML(k[1]) + '</td>';
        })
        .join('\n') +
      '\n</tr>\n</tbody>\n</table>';
  }
  return { html: html, lines: m[0].replace(/\n$/, '').split('\n').length };
}

// Markdown to HTML. options.colour(text, language) may give the HTML of coloured code, options.breaks makes every line break count.
// Gives { html, tasks }; tasks holds the line of every checkbox.
function render(source, options) {
  source = source.replace(/\r\n?/g, '\n').replace(/[\u0001\u0002]/g, ' ');
  var top = frontMatter(source);
  if (top) source = '\n'.repeat(top.lines) + source.split('\n').slice(top.lines).join('\n');
  var read = readBlocks(source);
  var page = {
    refs: read.refs,
    notes: read.notes,
    used: [],
    slugs: {},
    tasks: [],
    colour: options && options.colour,
    breaks: options && options.breaks,
  };
  var html = blocksHTML(page, read.root.kids),
    notes = notesHTML(page);
  return { html: [top && top.html, html, notes].filter(Boolean).join('\n'), tasks: page.tasks };
}

// Gives the last block that starts at or before a line the id "here" and takes the other line numbers out.
function markPlace(html, line) {
  var best = -1,
    where = -1;
  html.replace(/\u0001(\d+)\u0002/g, function (all, n, i) {
    if (Number(n) <= line && Number(n) >= best) {
      best = Number(n);
      where = i;
    }
  });
  return html.replace(/\u0001\d+\u0002/g, function (all, i) {
    return i === where ? ' data-here' : '';
  });
}

// How the page looks: GitHub's sizes and colours, light and dark.
var STYLE = `
:root { color-scheme: light dark; --text: #1f2328; --page: #ffffff; --dim: #59636e; --line: #d1d9e0; --soft: #d1d9e0b3; --box: #f6f8fa; --code: #818b981f;
  --link: #0969da; --note: #0969da; --tip: #1a7f37; --important: #8250df; --warning: #9a6700; --caution: #cf222e;
  --keyword: #cf222e; --string: #0a3069; --constant: #0550ae; --function: #6639ba; --name: #953800; --tag: #116329; }
@media (prefers-color-scheme: dark) { :root { --text: #f0f6fc; --page: #0d1117; --dim: #9198a1; --line: #3d444d; --soft: #3d444db3; --box: #151b23; --code: #656c7633;
  --link: #4493f8; --note: #4493f8; --tip: #3fb950; --important: #ab7df8; --warning: #d29922; --caution: #f85149;
  --keyword: #ff7b72; --string: #a5d6ff; --constant: #79c0ff; --function: #d2a8ff; --name: #ffa657; --tag: #7ee787; } }
html { background: var(--page); }
body { margin: 0 auto; padding: 32px; max-width: 980px; box-sizing: border-box; color: var(--text); background: var(--page);
  font: 16px/1.5 -apple-system, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif; overflow-wrap: break-word; }
@media (max-width: 767px) { body { padding: 16px; } }
body > :first-child { margin-top: 0 !important; }
body > :last-child { margin-bottom: 0 !important; }
p, blockquote, ul, ol, dl, table, pre, details, .math { margin: 0 0 16px; }
a { color: var(--link); text-decoration: underline; text-underline-offset: .2rem; }
a:not([href]) { color: inherit; text-decoration: none; }
b, strong { font-weight: 600; }
h1, h2, h3, h4, h5, h6 { margin: 24px 0 16px; font-weight: 600; line-height: 1.25; }
h1 { font-size: 2em; padding-bottom: .3em; border-bottom: 1px solid var(--soft); }
h2 { font-size: 1.5em; padding-bottom: .3em; border-bottom: 1px solid var(--soft); }
h3 { font-size: 1.25em; }
h4 { font-size: 1em; }
h5 { font-size: .875em; }
h6 { font-size: .85em; color: var(--dim); }
hr { height: .25em; margin: 24px 0; padding: 0; border: 0; background: var(--line); }
blockquote { padding: 0 1em; color: var(--dim); border-left: .25em solid var(--line); }
blockquote > :last-child, li > :last-child, details > :last-child, .alert > :last-child { margin-bottom: 0; }
ul, ol { padding-left: 2em; }
ul ul, ul ol, ol ul, ol ol { margin-bottom: 0; }
ol ol, ul ol { list-style-type: lower-roman; }
ul ul ol, ul ol ol, ol ul ol, ol ol ol { list-style-type: lower-alpha; }
li + li { margin-top: .25em; }
li > p { margin-top: 16px; }
.task-item { list-style: none; }
.task { display: inline-block; margin: 0 .2em 0 -1.6em; text-decoration: none; cursor: pointer; }
.task input { margin: 0 .2em .2em 0; vertical-align: middle; pointer-events: none; }
code, kbd, pre, samp, tt { font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace; font-size: 85%; }
code, tt { padding: .2em .4em; border-radius: 6px; background: var(--code); white-space: break-spaces; }
pre { padding: 16px; overflow: auto; line-height: 1.45; border-radius: 6px; background: var(--box); }
pre code { padding: 0; background: none; font-size: 100%; white-space: pre; }
kbd { display: inline-block; padding: 4px; font-size: 11px; line-height: 10px; vertical-align: middle; background: var(--box); border: 1px solid var(--line);
  border-radius: 6px; box-shadow: inset 0 -1px 0 var(--line); }
table { display: block; width: max-content; max-width: 100%; overflow: auto; border-spacing: 0; border-collapse: collapse; }
th, td { padding: 6px 13px; border: 1px solid var(--line); }
th { font-weight: 600; }
tr { background: var(--page); border-top: 1px solid var(--soft); }
tbody tr:nth-child(2n) { background: var(--box); }
img { max-width: 100%; box-sizing: content-box; }
img[align=right] { padding-left: 20px; }
img[align=left] { padding-right: 20px; }
mark { background: #fff8c5; color: #1f2328; }
summary { cursor: pointer; }
sub, sup { font-size: 75%; line-height: 0; }
.remote { display: inline-block; padding: 0 .6em; font-size: 85%; color: var(--dim); border: 1px dashed var(--line); border-radius: 6px; }
.hint { margin-top: -10px; font-size: 12px; color: var(--dim); }
.math { overflow-x: auto; text-align: center; }
math { font-size: 1.1em; }
.tex { color: var(--caution); }
.alert { padding: .5rem 1rem; margin-bottom: 16px; border-left: .25em solid var(--kind); }
.alert-title { display: flex; align-items: center; font-weight: 500; line-height: 1; color: var(--kind); }
.alert svg { margin-right: 8px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.note { --kind: var(--note); }
.tip { --kind: var(--tip); }
.important { --kind: var(--important); }
.warning { --kind: var(--warning); }
.caution { --kind: var(--caution); }
.footnotes { margin-top: 24px; padding-top: 16px; font-size: 12px; color: var(--dim); border-top: 1px solid var(--line); }
.footnotes ol { padding-left: 16px; }
.keyword, .operator { color: var(--keyword); }
.string { color: var(--string); }
.number, .constant, .attribute { color: var(--constant); }
.function { color: var(--function); }
.type, .variable { color: var(--name); }
.tag { color: var(--tag); }
.comment { color: var(--dim); }
.inserted { color: var(--tag); }
.deleted { color: var(--keyword); }
`;

function pageHTML(body) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + STYLE + '</style></head><body>' + body + '</body></html>';
}

// ---------------------------------------------------------------- emoji
//
// Each emoji and the names GitHub knows it by (the list is public: api.github.com/emojis).

var EMOJI = [
  '👍 +1 thumbsup, 👎 -1 thumbsdown, 💯 100, 🔢 1234, 🥇 1st_place_medal, 🥈 2nd_place_medal, 🥉 3rd_place_medal, 🎱 8ball, 🅰️ a, 🆎 ab, 🧮 abacus, 🔤 abc',
  '🔡 abcd, 🉑 accept, 🪗 accordion, 🩹 adhesive_bandage, 🧑 adult, 🚡 aerial_tramway, 🇦🇫 afghanistan, ✈️ airplane, 🇦🇽 aland_islands, ⏰ alarm_clock',
  '🇦🇱 albania, ⚗️ alembic, 🇩🇿 algeria, 👽 alien, 🚑 ambulance, 🇦🇸 american_samoa, 🏺 amphora, 🫀 anatomical_heart, ⚓ anchor, 🇦🇩 andorra, 👼 angel',
  '💢 anger, 🇦🇴 angola, 😠 angry, 🇦🇮 anguilla, 😧 anguished, 🐜 ant, 🇦🇶 antarctica, 🇦🇬 antigua_barbuda, 🍎 apple, ♒ aquarius, 🇦🇷 argentina, ♈ aries',
  '🇦🇲 armenia, ◀️ arrow_backward, ⏬ arrow_double_down, ⏫ arrow_double_up, ⬇️ arrow_down, 🔽 arrow_down_small, ▶️ arrow_forward',
  '⤵️ arrow_heading_down, ⤴️ arrow_heading_up, ⬅️ arrow_left, ↙️ arrow_lower_left, ↘️ arrow_lower_right, ➡️ arrow_right, ↪️ arrow_right_hook',
  '⬆️ arrow_up, ↕️ arrow_up_down, 🔼 arrow_up_small, ↖️ arrow_upper_left, ↗️ arrow_upper_right, 🔃 arrows_clockwise, 🔄 arrows_counterclockwise',
  '🎨 art, 🚛 articulated_lorry, 🛰️ artificial_satellite, 🧑‍🎨 artist, 🇦🇼 aruba, 🇦🇨 ascension_island, *️⃣ asterisk, 😲 astonished, 🧑‍🚀 astronaut',
  '👟 athletic_shoe, 🏧 atm, ⚛️ atom_symbol, 🇦🇺 australia, 🇦🇹 austria, 🛺 auto_rickshaw, 🥑 avocado, 🪓 axe, 🇦🇿 azerbaijan, 🅱️ b, 👶 baby',
  '🍼 baby_bottle, 🐤 baby_chick, 🚼 baby_symbol, 🔙 back, 🥓 bacon, 🦡 badger, 🏸 badminton, 🥯 bagel, 🛄 baggage_claim, 🥖 baguette_bread, 🇧🇸 bahamas',
  '🇧🇭 bahrain, ⚖️ balance_scale, 👨‍🦲 bald_man, 👩‍🦲 bald_woman, 🩰 ballet_shoes, 🎈 balloon, 🗳️ ballot_box, ☑️ ballot_box_with_check, 🎍 bamboo',
  '🍌 banana, ‼️ bangbang, 🇧🇩 bangladesh, 🪕 banjo, 🏦 bank, 📊 bar_chart, 🇧🇧 barbados, 💈 barber, ⚾ baseball, 🧺 basket, 🏀 basketball',
  '⛹️‍♂️ basketball_man bouncing_ball_man, ⛹️‍♀️ basketball_woman bouncing_ball_woman, 🦇 bat, 🛀 bath, 🛁 bathtub, 🔋 battery, 🏖️ beach_umbrella',
  '🫘 beans, 🐻 bear, 🧔 bearded_person, 🦫 beaver, 🛏️ bed, 🐝 bee honeybee, 🍺 beer, 🍻 beers, 🪲 beetle, 🔰 beginner, 🇧🇾 belarus, 🇧🇪 belgium',
  '🇧🇿 belize, 🔔 bell, 🫑 bell_pepper, 🛎️ bellhop_bell, 🇧🇯 benin, 🍱 bento, 🇧🇲 bermuda, 🧃 beverage_box, 🇧🇹 bhutan, 🚴 bicyclist, 🚲 bike',
  '🚴‍♂️ biking_man, 🚴‍♀️ biking_woman, 👙 bikini, 🧢 billed_cap, ☣️ biohazard, 🐦 bird, 🎂 birthday, 🦬 bison, 🫦 biting_lip, 🐦‍⬛ black_bird',
  '🐈‍⬛ black_cat, ⚫ black_circle, 🏴 black_flag, 🖤 black_heart, 🃏 black_joker, ⬛ black_large_square, ◾ black_medium_small_square',
  '◼️ black_medium_square, ✒️ black_nib, ▪️ black_small_square, 🔲 black_square_button, 👱‍♂️ blond_haired_man, 👱 blond_haired_person',
  '👱‍♀️ blond_haired_woman blonde_woman, 🌼 blossom, 🐡 blowfish, 📘 blue_book, 🚙 blue_car, 💙 blue_heart, 🟦 blue_square, 🫐 blueberries, 😊 blush',
  '🐗 boar, ⛵ boat sailboat, 🇧🇴 bolivia, 💣 bomb, 🦴 bone, 📖 book open_book, 🔖 bookmark, 📑 bookmark_tabs, 📚 books, 💥 boom collision, 🪃 boomerang',
  '👢 boot, 🇧🇦 bosnia_herzegovina, 🇧🇼 botswana, ⛹️ bouncing_ball_person, 💐 bouquet, 🇧🇻 bouvet_island, 🙇 bow, 🏹 bow_and_arrow, 🙇‍♂️ bowing_man',
  '🙇‍♀️ bowing_woman, 🥣 bowl_with_spoon, 🎳 bowling, 🥊 boxing_glove, 👦 boy, 🧠 brain, 🇧🇷 brazil, 🍞 bread, 🤱 breast_feeding, 🧱 bricks',
  '👰‍♀️ bride_with_veil woman_with_veil, 🌉 bridge_at_night, 💼 briefcase, 🇮🇴 british_indian_ocean_territory, 🇻🇬 british_virgin_islands',
  '🥦 broccoli, 💔 broken_heart, 🧹 broom, 🟤 brown_circle, 🤎 brown_heart, 🟫 brown_square, 🇧🇳 brunei, 🧋 bubble_tea, 🫧 bubbles, 🪣 bucket, 🐛 bug',
  '🏗️ building_construction, 💡 bulb, 🇧🇬 bulgaria, 🚅 bullettrain_front, 🚄 bullettrain_side, 🇧🇫 burkina_faso, 🌯 burrito, 🇧🇮 burundi, 🚌 bus',
  '🕴️ business_suit_levitating, 🚏 busstop, 👤 bust_in_silhouette, 👥 busts_in_silhouette, 🧈 butter, 🦋 butterfly, 🌵 cactus, 🍰 cake, 📆 calendar',
  '🤙 call_me_hand, 📲 calling, 🇰🇭 cambodia, 🐫 camel, 📷 camera, 📸 camera_flash, 🇨🇲 cameroon, 🏕️ camping, 🇨🇦 canada, 🇮🇨 canary_islands, ♋ cancer',
  '🕯️ candle, 🍬 candy, 🥫 canned_food, 🛶 canoe, 🇨🇻 cape_verde, 🔠 capital_abcd, ♑ capricorn, 🚗 car red_car, 🗃️ card_file_box, 📇 card_index',
  '🗂️ card_index_dividers, 🇧🇶 caribbean_netherlands, 🎠 carousel_horse, 🪚 carpentry_saw, 🥕 carrot, 🤸 cartwheeling, 🐱 cat, 🐈 cat2',
  '🇰🇾 cayman_islands, 💿 cd, 🇨🇫 central_african_republic, 🇪🇦 ceuta_melilla, 🇹🇩 chad, ⛓️ chains, 🪑 chair, 🍾 champagne, 💹 chart',
  '📉 chart_with_downwards_trend, 📈 chart_with_upwards_trend, 🏁 checkered_flag, 🧀 cheese, 🍒 cherries, 🌸 cherry_blossom, ♟️ chess_pawn',
  '🌰 chestnut, 🐔 chicken, 🧒 child, 🚸 children_crossing, 🇨🇱 chile, 🐿️ chipmunk, 🍫 chocolate_bar, 🥢 chopsticks, 🇨🇽 christmas_island',
  '🎄 christmas_tree, ⛪ church, 🎦 cinema, 🎪 circus_tent, 🌇 city_sunrise, 🌆 city_sunset, 🏙️ cityscape, 🆑 cl, 🗜️ clamp, 👏 clap, 🎬 clapper',
  '🏛️ classical_building, 🧗 climbing, 🧗‍♂️ climbing_man, 🧗‍♀️ climbing_woman, 🥂 clinking_glasses, 📋 clipboard, 🇨🇵 clipperton_island, 🕐 clock1',
  '🕙 clock10, 🕥 clock1030, 🕚 clock11, 🕦 clock1130, 🕛 clock12, 🕧 clock1230, 🕜 clock130, 🕑 clock2, 🕝 clock230, 🕒 clock3, 🕞 clock330, 🕓 clock4',
  '🕟 clock430, 🕔 clock5, 🕠 clock530, 🕕 clock6, 🕡 clock630, 🕖 clock7, 🕢 clock730, 🕗 clock8, 🕣 clock830, 🕘 clock9, 🕤 clock930, 📕 closed_book',
  '🔐 closed_lock_with_key, 🌂 closed_umbrella, ☁️ cloud, 🌩️ cloud_with_lightning, ⛈️ cloud_with_lightning_and_rain, 🌧️ cloud_with_rain',
  '🌨️ cloud_with_snow, 🤡 clown_face, ♣️ clubs, 🇨🇳 cn, 🧥 coat, 🪳 cockroach, 🍸 cocktail, 🥥 coconut, 🇨🇨 cocos_islands, ☕ coffee, ⚰️ coffin, 🪙 coin',
  '🥶 cold_face, 😰 cold_sweat, 🇨🇴 colombia, ☄️ comet, 🇰🇲 comoros, 🧭 compass, 💻 computer, 🖱️ computer_mouse, 🎊 confetti_ball, 😖 confounded',
  '😕 confused, 🇨🇬 congo_brazzaville, 🇨🇩 congo_kinshasa, ㊗️ congratulations, 🚧 construction, 👷 construction_worker, 👷‍♂️ construction_worker_man',
  '👷‍♀️ construction_worker_woman, 🎛️ control_knobs, 🏪 convenience_store, 🧑‍🍳 cook, 🇨🇰 cook_islands, 🍪 cookie, 🆒 cool, 👮 cop police_officer',
  '©️ copyright, 🪸 coral, 🌽 corn, 🇨🇷 costa_rica, 🇨🇮 cote_divoire, 🛋️ couch_and_lamp, 👫 couple, 💑 couple_with_heart',
  '👨‍❤️‍👨 couple_with_heart_man_man, 👩‍❤️‍👨 couple_with_heart_woman_man, 👩‍❤️‍👩 couple_with_heart_woman_woman, 💏 couplekiss',
  '👨‍❤️‍💋‍👨 couplekiss_man_man, 👩‍❤️‍💋‍👨 couplekiss_man_woman, 👩‍❤️‍💋‍👩 couplekiss_woman_woman, 🐮 cow, 🐄 cow2, 🤠 cowboy_hat_face, 🦀 crab',
  '🖍️ crayon, 💳 credit_card, 🌙 crescent_moon, 🦗 cricket, 🏏 cricket_game, 🇭🇷 croatia, 🐊 crocodile, 🥐 croissant, 🤞 crossed_fingers',
  '🎌 crossed_flags, ⚔️ crossed_swords, 👑 crown, 🩼 crutch, 😢 cry, 😿 crying_cat_face, 🔮 crystal_ball, 🇨🇺 cuba, 🥒 cucumber, 🥤 cup_with_straw',
  '🧁 cupcake, 💘 cupid, 🇨🇼 curacao, 🥌 curling_stone, 👨‍🦱 curly_haired_man, 👩‍🦱 curly_haired_woman, ➰ curly_loop, 💱 currency_exchange, 🍛 curry',
  '🤬 cursing_face, 🍮 custard, 🛃 customs, 🥩 cut_of_meat, 🌀 cyclone, 🇨🇾 cyprus, 🇨🇿 czech_republic, 🗡️ dagger, 💃 dancer woman_dancing, 👯 dancers',
  '👯‍♂️ dancing_men, 👯‍♀️ dancing_women, 🍡 dango, 🕶️ dark_sunglasses, 🎯 dart, 💨 dash, 📅 date, 🇩🇪 de, 🧏‍♂️ deaf_man, 🧏 deaf_person',
  '🧏‍♀️ deaf_woman, 🌳 deciduous_tree, 🦌 deer, 🇩🇰 denmark, 🏬 department_store, 🏚️ derelict_house, 🏜️ desert, 🏝️ desert_island',
  '🖥️ desktop_computer, 🕵️ detective, 💠 diamond_shape_with_a_dot_inside, ♦️ diamonds, 🇩🇬 diego_garcia, 😞 disappointed, 😥 disappointed_relieved',
  '🥸 disguised_face, 🤿 diving_mask, 🪔 diya_lamp, 💫 dizzy, 😵 dizzy_face, 🇩🇯 djibouti, 🧬 dna, 🚯 do_not_litter, 🦤 dodo, 🐶 dog, 🐕 dog2, 💵 dollar',
  '🎎 dolls, 🐬 dolphin flipper, 🇩🇲 dominica, 🇩🇴 dominican_republic, 🫏 donkey, 🚪 door, 🫥 dotted_line_face, 🍩 doughnut, 🕊️ dove, 🐉 dragon',
  '🐲 dragon_face, 👗 dress, 🐪 dromedary_camel, 🤤 drooling_face, 🩸 drop_of_blood, 💧 droplet, 🥁 drum, 🦆 duck, 🥟 dumpling, 📀 dvd, 📧 e-mail email',
  '🦅 eagle, 👂 ear, 🌾 ear_of_rice, 🦻 ear_with_hearing_aid, 🌍 earth_africa, 🌎 earth_americas, 🌏 earth_asia, 🇪🇨 ecuador, 🥚 egg, 🍆 eggplant',
  '🇪🇬 egypt, 8️⃣ eight, ✴️ eight_pointed_black_star, ✳️ eight_spoked_asterisk, ⏏️ eject_button, 🇸🇻 el_salvador, 🔌 electric_plug, 🐘 elephant',
  '🛗 elevator, 🧝 elf, 🧝‍♂️ elf_man, 🧝‍♀️ elf_woman, 🪹 empty_nest, 🔚 end, 🏴󠁧󠁢󠁥󠁮󠁧󠁿 england, ✉️ envelope, 📩 envelope_with_arrow',
  '🇬🇶 equatorial_guinea, 🇪🇷 eritrea, 🇪🇸 es, 🇪🇪 estonia, 🇪🇹 ethiopia, 🇪🇺 eu european_union, 💶 euro, 🏰 european_castle, 🏤 european_post_office',
  '🌲 evergreen_tree, ❗ exclamation heavy_exclamation_mark, 🤯 exploding_head, 😑 expressionless, 👁️ eye, 👁️‍🗨️ eye_speech_bubble, 👓 eyeglasses',
  '👀 eyes, 😮‍💨 face_exhaling, 🥹 face_holding_back_tears, 😶‍🌫️ face_in_clouds, 🫤 face_with_diagonal_mouth, 🤕 face_with_head_bandage',
  '🫢 face_with_open_eyes_and_hand_over_mouth, 🫣 face_with_peeking_eye, 😵‍💫 face_with_spiral_eyes, 🤒 face_with_thermometer, 🤦 facepalm',
  '👊 facepunch fist_oncoming punch, 🏭 factory, 🧑‍🏭 factory_worker, 🧚 fairy, 🧚‍♂️ fairy_man, 🧚‍♀️ fairy_woman, 🧆 falafel, 🇫🇰 falkland_islands',
  '🍂 fallen_leaf, 👪 family, 👨‍👦 family_man_boy, 👨‍👦‍👦 family_man_boy_boy, 👨‍👧 family_man_girl, 👨‍👧‍👦 family_man_girl_boy',
  '👨‍👧‍👧 family_man_girl_girl, 👨‍👨‍👦 family_man_man_boy, 👨‍👨‍👦‍👦 family_man_man_boy_boy, 👨‍👨‍👧 family_man_man_girl',
  '👨‍👨‍👧‍👦 family_man_man_girl_boy, 👨‍👨‍👧‍👧 family_man_man_girl_girl, 👨‍👩‍👦 family_man_woman_boy, 👨‍👩‍👦‍👦 family_man_woman_boy_boy',
  '👨‍👩‍👧 family_man_woman_girl, 👨‍👩‍👧‍👦 family_man_woman_girl_boy, 👨‍👩‍👧‍👧 family_man_woman_girl_girl, 👩‍👦 family_woman_boy',
  '👩‍👦‍👦 family_woman_boy_boy, 👩‍👧 family_woman_girl, 👩‍👧‍👦 family_woman_girl_boy, 👩‍👧‍👧 family_woman_girl_girl, 👩‍👩‍👦 family_woman_woman_boy',
  '👩‍👩‍👦‍👦 family_woman_woman_boy_boy, 👩‍👩‍👧 family_woman_woman_girl, 👩‍👩‍👧‍👦 family_woman_woman_girl_boy, 👩‍👩‍👧‍👧 family_woman_woman_girl_girl',
  '🧑‍🌾 farmer, 🇫🇴 faroe_islands, ⏩ fast_forward, 📠 fax, 😨 fearful, 🪶 feather, 🐾 feet paw_prints, 🕵️‍♀️ female_detective, ♀️ female_sign',
  '🎡 ferris_wheel, ⛴️ ferry, 🏑 field_hockey, 🇫🇯 fiji, 🗄️ file_cabinet, 📁 file_folder, 📽️ film_projector, 🎞️ film_strip, 🇫🇮 finland, 🔥 fire',
  '🚒 fire_engine, 🧯 fire_extinguisher, 🧨 firecracker, 🧑‍🚒 firefighter, 🎆 fireworks, 🌓 first_quarter_moon, 🌛 first_quarter_moon_with_face',
  '🐟 fish, 🍥 fish_cake, 🎣 fishing_pole_and_fish, ✊ fist fist_raised, 🤛 fist_left, 🤜 fist_right, 5️⃣ five, 🎏 flags, 🦩 flamingo, 🔦 flashlight',
  '🥿 flat_shoe, 🫓 flatbread, ⚜️ fleur_de_lis, 🛬 flight_arrival, 🛫 flight_departure, 💾 floppy_disk, 🎴 flower_playing_cards, 😳 flushed, 🪈 flute',
  '🪰 fly, 🥏 flying_disc, 🛸 flying_saucer, 🌫️ fog, 🌁 foggy, 🪭 folding_hand_fan, 🫕 fondue, 🦶 foot, 🏈 football, 👣 footprints, 🍴 fork_and_knife',
  '🥠 fortune_cookie, ⛲ fountain, 🖋️ fountain_pen, 4️⃣ four, 🍀 four_leaf_clover, 🦊 fox_face, 🇫🇷 fr, 🖼️ framed_picture, 🆓 free, 🇬🇫 french_guiana',
  '🇵🇫 french_polynesia, 🇹🇫 french_southern_territories, 🍳 fried_egg, 🍤 fried_shrimp, 🍟 fries, 🐸 frog, 😦 frowning, ☹️ frowning_face',
  '🙍‍♂️ frowning_man, 🙍 frowning_person, 🙍‍♀️ frowning_woman, 🖕 fu middle_finger, ⛽ fuelpump, 🌕 full_moon, 🌝 full_moon_with_face',
  '⚱️ funeral_urn, 🇬🇦 gabon, 🇬🇲 gambia, 🎲 game_die, 🧄 garlic, 🇬🇧 gb uk, ⚙️ gear, 💎 gem, ♊ gemini, 🧞 genie, 🧞‍♂️ genie_man, 🧞‍♀️ genie_woman',
  '🇬🇪 georgia, 🇬🇭 ghana, 👻 ghost, 🇬🇮 gibraltar, 🎁 gift, 💝 gift_heart, 🫚 ginger_root, 🦒 giraffe, 👧 girl, 🌐 globe_with_meridians, 🧤 gloves',
  '🥅 goal_net, 🐐 goat, 🥽 goggles, ⛳ golf, 🏌️ golfing, 🏌️‍♂️ golfing_man, 🏌️‍♀️ golfing_woman, 🪿 goose, 🦍 gorilla, 🍇 grapes, 🇬🇷 greece',
  '🍏 green_apple, 📗 green_book, 🟢 green_circle, 💚 green_heart, 🥗 green_salad, 🟩 green_square, 🇬🇱 greenland, 🇬🇩 grenada, ❕ grey_exclamation',
  '🩶 grey_heart, ❔ grey_question, 😬 grimacing, 😁 grin, 😀 grinning, 🇬🇵 guadeloupe, 🇬🇺 guam, 💂 guard, 💂‍♂️ guardsman, 💂‍♀️ guardswoman',
  '🇬🇹 guatemala, 🇬🇬 guernsey, 🦮 guide_dog, 🇬🇳 guinea, 🇬🇼 guinea_bissau, 🎸 guitar, 🔫 gun, 🇬🇾 guyana, 🪮 hair_pick, 💇 haircut, 💇‍♂️ haircut_man',
  '💇‍♀️ haircut_woman, 🇭🇹 haiti, 🍔 hamburger, 🔨 hammer, ⚒️ hammer_and_pick, 🛠️ hammer_and_wrench, 🪬 hamsa, 🐹 hamster, ✋ hand raised_hand',
  '🤭 hand_over_mouth, 🫰 hand_with_index_finger_and_thumb_crossed, 👜 handbag, 🤾 handball_person, 🤝 handshake, 💩 hankey poop shit, #️⃣ hash',
  '🐥 hatched_chick, 🐣 hatching_chick, 🎧 headphones, 🪦 headstone, 🧑‍⚕️ health_worker, 🙉 hear_no_evil, 🇭🇲 heard_mcdonald_islands, ❤️ heart',
  '💟 heart_decoration, 😍 heart_eyes, 😻 heart_eyes_cat, 🫶 heart_hands, ❤️‍🔥 heart_on_fire, 💓 heartbeat, 💗 heartpulse, ♥️ hearts',
  '✔️ heavy_check_mark, ➗ heavy_division_sign, 💲 heavy_dollar_sign, 🟰 heavy_equals_sign, ❣️ heavy_heart_exclamation, ➖ heavy_minus_sign',
  '✖️ heavy_multiplication_x, ➕ heavy_plus_sign, 🦔 hedgehog, 🚁 helicopter, 🌿 herb, 🌺 hibiscus, 🔆 high_brightness, 👠 high_heel, 🥾 hiking_boot',
  '🛕 hindu_temple, 🦛 hippopotamus, 🔪 hocho knife, 🕳️ hole, 🇭🇳 honduras, 🍯 honey_pot, 🇭🇰 hong_kong, 🪝 hook, 🐴 horse, 🏇 horse_racing, 🏥 hospital',
  '🥵 hot_face, 🌶️ hot_pepper, 🌭 hotdog, 🏨 hotel, ♨️ hotsprings, ⌛ hourglass, ⏳ hourglass_flowing_sand, 🏠 house, 🏡 house_with_garden, 🏘️ houses',
  '🤗 hugs, 🇭🇺 hungary, 😯 hushed, 🛖 hut, 🪻 hyacinth, 🍨 ice_cream, 🧊 ice_cube, 🏒 ice_hockey, ⛸️ ice_skate, 🍦 icecream, 🇮🇸 iceland, 🆔 id',
  '🪪 identification_card, 🉐 ideograph_advantage, 👿 imp, 📥 inbox_tray, 📨 incoming_envelope, 🫵 index_pointing_at_the_viewer, 🇮🇳 india',
  '🇮🇩 indonesia, ♾️ infinity, 💁 information_desk_person tipping_hand_person, ℹ️ information_source, 😇 innocent, ⁉️ interrobang, 📱 iphone',
  '🇮🇷 iran, 🇮🇶 iraq, 🇮🇪 ireland, 🇮🇲 isle_of_man, 🇮🇱 israel, 🇮🇹 it, 🏮 izakaya_lantern lantern, 🎃 jack_o_lantern, 🇯🇲 jamaica, 🗾 japan',
  '🏯 japanese_castle, 👺 japanese_goblin, 👹 japanese_ogre, 🫙 jar, 👖 jeans, 🪼 jellyfish, 🇯🇪 jersey, 🧩 jigsaw, 🇯🇴 jordan, 😂 joy, 😹 joy_cat',
  '🕹️ joystick, 🇯🇵 jp, 🧑‍⚖️ judge, 🤹 juggling_person, 🕋 kaaba, 🦘 kangaroo, 🇰🇿 kazakhstan, 🇰🇪 kenya, 🔑 key, ⌨️ keyboard, 🔟 keycap_ten, 🪯 khanda',
  '🛴 kick_scooter, 👘 kimono, 🇰🇮 kiribati, 💋 kiss, 😗 kissing, 😽 kissing_cat, 😚 kissing_closed_eyes, 😘 kissing_heart, 😙 kissing_smiling_eyes',
  '🪁 kite, 🥝 kiwi_fruit, 🧎‍♂️ kneeling_man, 🧎 kneeling_person, 🧎‍♀️ kneeling_woman, 🪢 knot, 🐨 koala, 🈁 koko, 🇽🇰 kosovo, 🇰🇷 kr, 🇰🇼 kuwait',
  '🇰🇬 kyrgyzstan, 🥼 lab_coat, 🏷️ label, 🥍 lacrosse, 🪜 ladder, 🐞 lady_beetle, 🇱🇦 laos, 🔵 large_blue_circle, 🔷 large_blue_diamond',
  '🔶 large_orange_diamond, 🌗 last_quarter_moon, 🌜 last_quarter_moon_with_face, ✝️ latin_cross, 🇱🇻 latvia, 😆 laughing satisfied, 🥬 leafy_green',
  '🍃 leaves, 🇱🇧 lebanon, 📒 ledger, 🛅 left_luggage, ↔️ left_right_arrow, 🗨️ left_speech_bubble, ↩️ leftwards_arrow_with_hook, 🫲 leftwards_hand',
  '🫷 leftwards_pushing_hand, 🦵 leg, 🍋 lemon, ♌ leo, 🐆 leopard, 🇱🇸 lesotho, 🎚️ level_slider, 🇱🇷 liberia, ♎ libra, 🇱🇾 libya, 🇱🇮 liechtenstein',
  '🩵 light_blue_heart, 🚈 light_rail, 🔗 link, 🦁 lion, 👄 lips, 💄 lipstick, 🇱🇹 lithuania, 🦎 lizard, 🦙 llama, 🦞 lobster, 🔒 lock',
  '🔏 lock_with_ink_pen, 🍭 lollipop, 🪘 long_drum, ➿ loop, 🧴 lotion_bottle, 🪷 lotus, 🧘 lotus_position, 🧘‍♂️ lotus_position_man',
  '🧘‍♀️ lotus_position_woman, 🔊 loud_sound, 📢 loudspeaker, 🏩 love_hotel, 💌 love_letter, 🤟 love_you_gesture, 🪫 low_battery, 🔅 low_brightness',
  '🧳 luggage, 🫁 lungs, 🇱🇺 luxembourg, 🤥 lying_face, Ⓜ️ m, 🇲🇴 macau, 🇲🇰 macedonia, 🇲🇬 madagascar, 🔍 mag, 🔎 mag_right, 🧙 mage, 🧙‍♂️ mage_man',
  '🧙‍♀️ mage_woman, 🪄 magic_wand, 🧲 magnet, 🀄 mahjong, 📫 mailbox, 📪 mailbox_closed, 📬 mailbox_with_mail, 📭 mailbox_with_no_mail, 🇲🇼 malawi',
  '🇲🇾 malaysia, 🇲🇻 maldives, 🕵️‍♂️ male_detective, ♂️ male_sign, 🇲🇱 mali, 🇲🇹 malta, 🦣 mammoth, 👨 man, 👨‍🎨 man_artist, 👨‍🚀 man_astronaut',
  '🧔‍♂️ man_beard, 🤸‍♂️ man_cartwheeling, 👨‍🍳 man_cook, 🕺 man_dancing, 🤦‍♂️ man_facepalming, 👨‍🏭 man_factory_worker, 👨‍🌾 man_farmer',
  '👨‍🍼 man_feeding_baby, 👨‍🚒 man_firefighter, 👨‍⚕️ man_health_worker, 👨‍🦽 man_in_manual_wheelchair, 👨‍🦼 man_in_motorized_wheelchair',
  '🤵‍♂️ man_in_tuxedo, 👨‍⚖️ man_judge, 🤹‍♂️ man_juggling, 👨‍🔧 man_mechanic, 👨‍💼 man_office_worker, 👨‍✈️ man_pilot, 🤾‍♂️ man_playing_handball',
  '🤽‍♂️ man_playing_water_polo, 👨‍🔬 man_scientist, 🤷‍♂️ man_shrugging, 👨‍🎤 man_singer, 👨‍🎓 man_student, 👨‍🏫 man_teacher, 👨‍💻 man_technologist',
  '👲 man_with_gua_pi_mao, 👨‍🦯 man_with_probing_cane, 👳‍♂️ man_with_turban, 👰‍♂️ man_with_veil, 🍊 mandarin orange tangerine, 🥭 mango',
  '👞 mans_shoe shoe, 🕰️ mantelpiece_clock, 🦽 manual_wheelchair, 🍁 maple_leaf, 🪇 maracas, 🇲🇭 marshall_islands, 🥋 martial_arts_uniform',
  '🇲🇶 martinique, 😷 mask, 💆 massage, 💆‍♂️ massage_man, 💆‍♀️ massage_woman, 🧉 mate, 🇲🇷 mauritania, 🇲🇺 mauritius, 🇾🇹 mayotte, 🍖 meat_on_bone',
  '🧑‍🔧 mechanic, 🦾 mechanical_arm, 🦿 mechanical_leg, 🎖️ medal_military, 🏅 medal_sports, ⚕️ medical_symbol, 📣 mega, 🍈 melon, 🫠 melting_face',
  '📝 memo pencil, 🤼‍♂️ men_wrestling, ❤️‍🩹 mending_heart, 🕎 menorah, 🚹 mens, 🧜‍♀️ mermaid, 🧜‍♂️ merman, 🧜 merperson, 🤘 metal, 🚇 metro',
  '🇲🇽 mexico, 🦠 microbe, 🇫🇲 micronesia, 🎤 microphone, 🔬 microscope, 🪖 military_helmet, 🥛 milk_glass, 🌌 milky_way, 🚐 minibus, 💽 minidisc',
  '🪞 mirror, 🪩 mirror_ball, 📴 mobile_phone_off, 🇲🇩 moldova, 🇲🇨 monaco, 🤑 money_mouth_face, 💸 money_with_wings, 💰 moneybag, 🇲🇳 mongolia',
  '🐒 monkey, 🐵 monkey_face, 🧐 monocle_face, 🚝 monorail, 🇲🇪 montenegro, 🇲🇸 montserrat, 🌔 moon waxing_gibbous_moon, 🥮 moon_cake, 🫎 moose',
  '🇲🇦 morocco, 🎓 mortar_board, 🕌 mosque, 🦟 mosquito, 🛥️ motor_boat, 🛵 motor_scooter, 🏍️ motorcycle, 🦼 motorized_wheelchair, 🛣️ motorway',
  '🗻 mount_fuji, ⛰️ mountain, 🚵 mountain_bicyclist, 🚵‍♂️ mountain_biking_man, 🚵‍♀️ mountain_biking_woman, 🚠 mountain_cableway',
  '🚞 mountain_railway, 🏔️ mountain_snow, 🐭 mouse, 🐁 mouse2, 🪤 mouse_trap, 🎥 movie_camera, 🗿 moyai, 🇲🇿 mozambique, 🤶 mrs_claus, 💪 muscle',
  '🍄 mushroom, 🎹 musical_keyboard, 🎵 musical_note, 🎼 musical_score, 🔇 mute, 🧑‍🎄 mx_claus, 🇲🇲 myanmar, 💅 nail_care, 📛 name_badge, 🇳🇦 namibia',
  '🏞️ national_park, 🇳🇷 nauru, 🤢 nauseated_face, 🧿 nazar_amulet, 👔 necktie, ❎ negative_squared_cross_mark, 🇳🇵 nepal, 🤓 nerd_face',
  '🪺 nest_with_eggs, 🪆 nesting_dolls, 🇳🇱 netherlands, 😐 neutral_face, 🆕 new, 🇳🇨 new_caledonia, 🌑 new_moon, 🌚 new_moon_with_face, 🇳🇿 new_zealand',
  '📰 newspaper, 🗞️ newspaper_roll, ⏭️ next_track_button, 🆖 ng, 🙅‍♂️ ng_man no_good_man, 🙅‍♀️ ng_woman no_good_woman, 🇳🇮 nicaragua, 🇳🇪 niger',
  '🇳🇬 nigeria, 🌃 night_with_stars, 9️⃣ nine, 🥷 ninja, 🇳🇺 niue, 🔕 no_bell, 🚳 no_bicycles, ⛔ no_entry, 🚫 no_entry_sign, 🙅 no_good',
  '📵 no_mobile_phones, 😶 no_mouth, 🚷 no_pedestrians, 🚭 no_smoking, 🚱 non-potable_water, 🇳🇫 norfolk_island, 🇰🇵 north_korea',
  '🇲🇵 northern_mariana_islands, 🇳🇴 norway, 👃 nose, 📓 notebook, 📔 notebook_with_decorative_cover, 🎶 notes, 🔩 nut_and_bolt, ⭕ o, 🅾️ o2, 🌊 ocean',
  '🐙 octopus, 🍢 oden, 🏢 office, 🧑‍💼 office_worker, 🛢️ oil_drum, 🆗 ok, 👌 ok_hand, 🙆‍♂️ ok_man, 🙆 ok_person, 🙆‍♀️ ok_woman, 🗝️ old_key',
  '🧓 older_adult, 👴 older_man, 👵 older_woman, 🫒 olive, 🕉️ om, 🇴🇲 oman, 🔛 on, 🚘 oncoming_automobile, 🚍 oncoming_bus, 🚔 oncoming_police_car',
  '🚖 oncoming_taxi, 1️⃣ one, 🩱 one_piece_swimsuit, 🧅 onion, 📂 open_file_folder, 👐 open_hands, 😮 open_mouth, ☂️ open_umbrella, ⛎ ophiuchus',
  '📙 orange_book, 🟠 orange_circle, 🧡 orange_heart, 🟧 orange_square, 🦧 orangutan, ☦️ orthodox_cross, 🦦 otter, 📤 outbox_tray, 🦉 owl, 🐂 ox',
  '🦪 oyster, 📦 package, 📄 page_facing_up, 📃 page_with_curl, 📟 pager, 🖌️ paintbrush, 🇵🇰 pakistan, 🇵🇼 palau, 🇵🇸 palestinian_territories',
  '🫳 palm_down_hand, 🌴 palm_tree, 🫴 palm_up_hand, 🤲 palms_up_together, 🇵🇦 panama, 🥞 pancakes, 🐼 panda_face, 📎 paperclip, 🖇️ paperclips',
  '🇵🇬 papua_new_guinea, 🪂 parachute, 🇵🇾 paraguay, ⛱️ parasol_on_ground, 🅿️ parking, 🦜 parrot, 〽️ part_alternation_mark, ⛅ partly_sunny',
  '🥳 partying_face, 🛳️ passenger_ship, 🛂 passport_control, ⏸️ pause_button, 🫛 pea_pod, ☮️ peace_symbol, 🍑 peach, 🦚 peacock, 🥜 peanuts, 🍐 pear',
  '🖊️ pen, ✏️ pencil2, 🐧 penguin, 😔 pensive, 🧑‍🤝‍🧑 people_holding_hands, 🫂 people_hugging, 🎭 performing_arts, 😣 persevere, 🧑‍🦲 person_bald',
  '🧑‍🦱 person_curly_hair, 🧑‍🍼 person_feeding_baby, 🤺 person_fencing, 🧑‍🦽 person_in_manual_wheelchair, 🧑‍🦼 person_in_motorized_wheelchair',
  '🤵 person_in_tuxedo, 🧑‍🦰 person_red_hair, 🧑‍🦳 person_white_hair, 🫅 person_with_crown, 🧑‍🦯 person_with_probing_cane, 👳 person_with_turban',
  '👰 person_with_veil, 🇵🇪 peru, 🧫 petri_dish, 🇵🇭 philippines, ☎️ phone telephone, ⛏️ pick, 🛻 pickup_truck, 🥧 pie, 🐷 pig, 🐖 pig2, 🐽 pig_nose',
  '💊 pill, 🧑‍✈️ pilot, 🪅 pinata, 🤌 pinched_fingers, 🤏 pinching_hand, 🍍 pineapple, 🏓 ping_pong, 🩷 pink_heart, 🏴‍☠️ pirate_flag, ♓ pisces',
  '🇵🇳 pitcairn_islands, 🍕 pizza, 🪧 placard, 🛐 place_of_worship, 🍽️ plate_with_cutlery, ⏯️ play_or_pause_button, 🛝 playground_slide',
  '🥺 pleading_face, 🪠 plunger, 👇 point_down, 👈 point_left, 👉 point_right, ☝️ point_up, 👆 point_up_2, 🇵🇱 poland, 🐻‍❄️ polar_bear, 🚓 police_car',
  '👮‍♂️ policeman, 👮‍♀️ policewoman, 🐩 poodle, 🍿 popcorn, 🇵🇹 portugal, 🏣 post_office, 📯 postal_horn, 📮 postbox, 🚰 potable_water, 🥔 potato',
  '🪴 potted_plant, 👝 pouch, 🍗 poultry_leg, 💷 pound, 🫗 pouring_liquid, 😡 pout rage, 😾 pouting_cat, 🙎 pouting_face, 🙎‍♂️ pouting_man',
  '🙎‍♀️ pouting_woman, 🙏 pray, 📿 prayer_beads, 🫃 pregnant_man, 🫄 pregnant_person, 🤰 pregnant_woman, 🥨 pretzel, ⏮️ previous_track_button',
  '🤴 prince, 👸 princess, 🖨️ printer, 🦯 probing_cane, 🇵🇷 puerto_rico, 🟣 purple_circle, 💜 purple_heart, 🟪 purple_square, 👛 purse, 📌 pushpin',
  '🚮 put_litter_in_its_place, 🇶🇦 qatar, ❓ question, 🐰 rabbit, 🐇 rabbit2, 🦝 raccoon, 🐎 racehorse, 🏎️ racing_car, 📻 radio, 🔘 radio_button',
  '☢️ radioactive, 🚃 railway_car, 🛤️ railway_track, 🌈 rainbow, 🏳️‍🌈 rainbow_flag, 🤚 raised_back_of_hand, 🤨 raised_eyebrow',
  '🖐️ raised_hand_with_fingers_splayed, 🙌 raised_hands, 🙋 raising_hand, 🙋‍♂️ raising_hand_man, 🙋‍♀️ raising_hand_woman, 🐏 ram, 🍜 ramen, 🐀 rat',
  '🪒 razor, 🧾 receipt, ⏺️ record_button, ♻️ recycle, 🔴 red_circle, 🧧 red_envelope, 👨‍🦰 red_haired_man, 👩‍🦰 red_haired_woman, 🟥 red_square',
  '®️ registered, ☺️ relaxed, 😌 relieved, 🎗️ reminder_ribbon, 🔁 repeat, 🔂 repeat_one, ⛑️ rescue_worker_helmet, 🚻 restroom, 🇷🇪 reunion',
  '💞 revolving_hearts, ⏪ rewind, 🦏 rhinoceros, 🎀 ribbon, 🍚 rice, 🍙 rice_ball, 🍘 rice_cracker, 🎑 rice_scene, 🗯️ right_anger_bubble',
  '🫱 rightwards_hand, 🫸 rightwards_pushing_hand, 💍 ring, 🛟 ring_buoy, 🪐 ringed_planet, 🤖 robot, 🪨 rock, 🚀 rocket, 🤣 rofl, 🙄 roll_eyes',
  '🧻 roll_of_paper, 🎢 roller_coaster, 🛼 roller_skate, 🇷🇴 romania, 🐓 rooster, 🌹 rose, 🏵️ rosette, 🚨 rotating_light, 📍 round_pushpin, 🚣 rowboat',
  '🚣‍♂️ rowing_man, 🚣‍♀️ rowing_woman, 🇷🇺 ru, 🏉 rugby_football, 🏃 runner running, 🏃‍♂️ running_man, 🎽 running_shirt_with_sash',
  '🏃‍♀️ running_woman, 🇷🇼 rwanda, 🈂️ sa, 🧷 safety_pin, 🦺 safety_vest, ♐ sagittarius, 🍶 sake, 🧂 salt, 🫡 saluting_face, 🇼🇸 samoa, 🇸🇲 san_marino',
  '👡 sandal, 🥪 sandwich, 🎅 santa, 🇸🇹 sao_tome_principe, 🥻 sari, 💁‍♂️ sassy_man tipping_hand_man, 💁‍♀️ sassy_woman tipping_hand_woman',
  '📡 satellite, 🇸🇦 saudi_arabia, 🧖‍♂️ sauna_man, 🧖 sauna_person, 🧖‍♀️ sauna_woman, 🦕 sauropod, 🎷 saxophone, 🧣 scarf, 🏫 school, 🎒 school_satchel',
  '🧑‍🔬 scientist, ✂️ scissors, 🦂 scorpion, ♏ scorpius, 🏴󠁧󠁢󠁳󠁣󠁴󠁿 scotland, 😱 scream, 🙀 scream_cat, 🪛 screwdriver, 📜 scroll, 🦭 seal, 💺 seat',
  '㊙️ secret, 🙈 see_no_evil, 🌱 seedling, 🤳 selfie, 🇸🇳 senegal, 🇷🇸 serbia, 🐕‍🦺 service_dog, 7️⃣ seven, 🪡 sewing_needle, 🇸🇨 seychelles',
  '🫨 shaking_face, 🥘 shallow_pan_of_food, ☘️ shamrock, 🦈 shark, 🍧 shaved_ice, 🐑 sheep, 🐚 shell, 🛡️ shield, ⛩️ shinto_shrine, 🚢 ship',
  '👕 shirt tshirt, 🛍️ shopping, 🛒 shopping_cart, 🩳 shorts, 🚿 shower, 🦐 shrimp, 🤷 shrug, 🤫 shushing_face, 🇸🇱 sierra_leone, 📶 signal_strength',
  '🇸🇬 singapore, 🧑‍🎤 singer, 🇸🇽 sint_maarten, 6️⃣ six, 🔯 six_pointed_star, 🛹 skateboard, 🎿 ski, ⛷️ skier, 💀 skull, ☠️ skull_and_crossbones',
  '🦨 skunk, 🛷 sled, 😴 sleeping, 🛌 sleeping_bed, 😪 sleepy, 🙁 slightly_frowning_face, 🙂 slightly_smiling_face, 🎰 slot_machine, 🦥 sloth',
  '🇸🇰 slovakia, 🇸🇮 slovenia, 🛩️ small_airplane, 🔹 small_blue_diamond, 🔸 small_orange_diamond, 🔺 small_red_triangle, 🔻 small_red_triangle_down',
  '😄 smile, 😸 smile_cat, 😃 smiley, 😺 smiley_cat, 🥲 smiling_face_with_tear, 🥰 smiling_face_with_three_hearts, 😈 smiling_imp, 😏 smirk',
  '😼 smirk_cat, 🚬 smoking, 🐌 snail, 🐍 snake, 🤧 sneezing_face, 🏂 snowboarder, ❄️ snowflake, ⛄ snowman, ☃️ snowman_with_snow, 🧼 soap, 😭 sob',
  '⚽ soccer, 🧦 socks, 🥎 softball, 🇸🇧 solomon_islands, 🇸🇴 somalia, 🔜 soon, 🆘 sos, 🔉 sound, 🇿🇦 south_africa',
  '🇬🇸 south_georgia_south_sandwich_islands, 🇸🇸 south_sudan, 👾 space_invader, ♠️ spades, 🍝 spaghetti, ❇️ sparkle, 🎇 sparkler, ✨ sparkles',
  '💖 sparkling_heart, 🙊 speak_no_evil, 🔈 speaker, 🗣️ speaking_head, 💬 speech_balloon, 🚤 speedboat, 🕷️ spider, 🕸️ spider_web, 🗓️ spiral_calendar',
  '🗒️ spiral_notepad, 🧽 sponge, 🥄 spoon, 🦑 squid, 🇱🇰 sri_lanka, 🇧🇱 st_barthelemy, 🇸🇭 st_helena, 🇰🇳 st_kitts_nevis, 🇱🇨 st_lucia, 🇲🇫 st_martin',
  '🇵🇲 st_pierre_miquelon, 🇻🇨 st_vincent_grenadines, 🏟️ stadium, 🧍‍♂️ standing_man, 🧍 standing_person, 🧍‍♀️ standing_woman, ⭐ star, 🌟 star2',
  '☪️ star_and_crescent, ✡️ star_of_david, 🤩 star_struck, 🌠 stars, 🚉 station, 🗽 statue_of_liberty, 🚂 steam_locomotive, 🩺 stethoscope, 🍲 stew',
  '⏹️ stop_button, 🛑 stop_sign, ⏱️ stopwatch, 📏 straight_ruler, 🍓 strawberry, 😛 stuck_out_tongue, 😝 stuck_out_tongue_closed_eyes',
  '😜 stuck_out_tongue_winking_eye, 🧑‍🎓 student, 🎙️ studio_microphone, 🥙 stuffed_flatbread, 🇸🇩 sudan, 🌥️ sun_behind_large_cloud',
  '🌦️ sun_behind_rain_cloud, 🌤️ sun_behind_small_cloud, 🌞 sun_with_face, 🌻 sunflower, 😎 sunglasses, ☀️ sunny, 🌅 sunrise',
  '🌄 sunrise_over_mountains, 🦸 superhero, 🦸‍♂️ superhero_man, 🦸‍♀️ superhero_woman, 🦹 supervillain, 🦹‍♂️ supervillain_man',
  '🦹‍♀️ supervillain_woman, 🏄 surfer, 🏄‍♂️ surfing_man, 🏄‍♀️ surfing_woman, 🇸🇷 suriname, 🍣 sushi, 🚟 suspension_railway, 🇸🇯 svalbard_jan_mayen',
  '🦢 swan, 🇸🇿 swaziland, 😓 sweat, 💦 sweat_drops, 😅 sweat_smile, 🇸🇪 sweden, 🍠 sweet_potato, 🩲 swim_brief, 🏊 swimmer, 🏊‍♂️ swimming_man',
  '🏊‍♀️ swimming_woman, 🇨🇭 switzerland, 🔣 symbols, 🕍 synagogue, 🇸🇾 syria, 💉 syringe, 🦖 t-rex, 🌮 taco, 🎉 tada, 🇹🇼 taiwan, 🇹🇯 tajikistan',
  '🥡 takeout_box, 🫔 tamale, 🎋 tanabata_tree, 🇹🇿 tanzania, ♉ taurus, 🚕 taxi, 🍵 tea, 🧑‍🏫 teacher, 🫖 teapot, 🧑‍💻 technologist, 🧸 teddy_bear',
  '📞 telephone_receiver, 🔭 telescope, 🎾 tennis, ⛺ tent, 🧪 test_tube, 🇹🇭 thailand, 🌡️ thermometer, 🤔 thinking, 🩴 thong_sandal, 💭 thought_balloon',
  '🧵 thread, 3️⃣ three, 🎫 ticket, 🎟️ tickets, 🐯 tiger, 🐅 tiger2, ⏲️ timer_clock, 🇹🇱 timor_leste, 😫 tired_face, ™️ tm, 🇹🇬 togo, 🚽 toilet',
  '🇹🇰 tokelau, 🗼 tokyo_tower, 🍅 tomato, 🇹🇴 tonga, 👅 tongue, 🧰 toolbox, 🦷 tooth, 🪥 toothbrush, 🔝 top, 🎩 tophat, 🌪️ tornado, 🇹🇷 tr, 🖲️ trackball',
  '🚜 tractor, 🚥 traffic_light, 🚋 train, 🚆 train2, 🚊 tram, 🏳️‍⚧️ transgender_flag, ⚧️ transgender_symbol, 🚩 triangular_flag_on_post',
  '📐 triangular_ruler, 🔱 trident, 🇹🇹 trinidad_tobago, 🇹🇦 tristan_da_cunha, 😤 triumph, 🧌 troll, 🚎 trolleybus, 🏆 trophy, 🍹 tropical_drink',
  '🐠 tropical_fish, 🚚 truck, 🎺 trumpet, 🌷 tulip, 🥃 tumbler_glass, 🇹🇳 tunisia, 🦃 turkey, 🇹🇲 turkmenistan, 🇹🇨 turks_caicos_islands, 🐢 turtle',
  '🇹🇻 tuvalu, 📺 tv, 🔀 twisted_rightwards_arrows, 2️⃣ two, 💕 two_hearts, 👬 two_men_holding_hands, 👭 two_women_holding_hands, 🈹 u5272, 🈴 u5408',
  '🈺 u55b6, 🈯 u6307, 🈷️ u6708, 🈶 u6709, 🈵 u6e80, 🈚 u7121, 🈸 u7533, 🈲 u7981, 🈳 u7a7a, 🇺🇬 uganda, 🇺🇦 ukraine, ☔ umbrella, 😒 unamused, 🔞 underage',
  '🦄 unicorn, 🇦🇪 united_arab_emirates, 🇺🇳 united_nations, 🔓 unlock, 🆙 up, 🙃 upside_down_face, 🇺🇾 uruguay, 🇺🇸 us, 🇺🇲 us_outlying_islands',
  '🇻🇮 us_virgin_islands, 🇺🇿 uzbekistan, ✌️ v, 🧛 vampire, 🧛‍♂️ vampire_man, 🧛‍♀️ vampire_woman, 🇻🇺 vanuatu, 🇻🇦 vatican_city, 🇻🇪 venezuela',
  '🚦 vertical_traffic_light, 📼 vhs, 📳 vibration_mode, 📹 video_camera, 🎮 video_game, 🇻🇳 vietnam, 🎻 violin, ♍ virgo, 🌋 volcano, 🏐 volleyball',
  '🤮 vomiting_face, 🆚 vs, 🖖 vulcan_salute, 🧇 waffle, 🏴󠁧󠁢󠁷󠁬󠁳󠁿 wales, 🚶 walking, 🚶‍♂️ walking_man, 🚶‍♀️ walking_woman, 🇼🇫 wallis_futuna',
  '🌘 waning_crescent_moon, 🌖 waning_gibbous_moon, ⚠️ warning, 🗑️ wastebasket, ⌚ watch, 🐃 water_buffalo, 🤽 water_polo, 🍉 watermelon, 👋 wave',
  '〰️ wavy_dash, 🌒 waxing_crescent_moon, 🚾 wc, 😩 weary, 💒 wedding, 🏋️ weight_lifting, 🏋️‍♂️ weight_lifting_man, 🏋️‍♀️ weight_lifting_woman',
  '🇪🇭 western_sahara, 🐳 whale, 🐋 whale2, 🛞 wheel, ☸️ wheel_of_dharma, ♿ wheelchair, ✅ white_check_mark, ⚪ white_circle, 🏳️ white_flag',
  '💮 white_flower, 👨‍🦳 white_haired_man, 👩‍🦳 white_haired_woman, 🤍 white_heart, ⬜ white_large_square, ◽ white_medium_small_square',
  '◻️ white_medium_square, ▫️ white_small_square, 🔳 white_square_button, 🥀 wilted_flower, 🎐 wind_chime, 🌬️ wind_face, 🪟 window, 🍷 wine_glass',
  '🪽 wing, 😉 wink, 🛜 wireless, 🐺 wolf, 👩 woman, 👩‍🎨 woman_artist, 👩‍🚀 woman_astronaut, 🧔‍♀️ woman_beard, 🤸‍♀️ woman_cartwheeling',
  '👩‍🍳 woman_cook, 🤦‍♀️ woman_facepalming, 👩‍🏭 woman_factory_worker, 👩‍🌾 woman_farmer, 👩‍🍼 woman_feeding_baby, 👩‍🚒 woman_firefighter',
  '👩‍⚕️ woman_health_worker, 👩‍🦽 woman_in_manual_wheelchair, 👩‍🦼 woman_in_motorized_wheelchair, 🤵‍♀️ woman_in_tuxedo, 👩‍⚖️ woman_judge',
  '🤹‍♀️ woman_juggling, 👩‍🔧 woman_mechanic, 👩‍💼 woman_office_worker, 👩‍✈️ woman_pilot, 🤾‍♀️ woman_playing_handball',
  '🤽‍♀️ woman_playing_water_polo, 👩‍🔬 woman_scientist, 🤷‍♀️ woman_shrugging, 👩‍🎤 woman_singer, 👩‍🎓 woman_student, 👩‍🏫 woman_teacher',
  '👩‍💻 woman_technologist, 🧕 woman_with_headscarf, 👩‍🦯 woman_with_probing_cane, 👳‍♀️ woman_with_turban, 👚 womans_clothes, 👒 womans_hat',
  '🤼‍♀️ women_wrestling, 🚺 womens, 🪵 wood, 🥴 woozy_face, 🗺️ world_map, 🪱 worm, 😟 worried, 🔧 wrench, 🤼 wrestling, ✍️ writing_hand, ❌ x, 🩻 x_ray',
  '🧶 yarn, 🥱 yawning_face, 🟡 yellow_circle, 💛 yellow_heart, 🟨 yellow_square, 🇾🇪 yemen, 💴 yen, ☯️ yin_yang, 🪀 yo_yo, 😋 yum, 🇿🇲 zambia',
  '🤪 zany_face, ⚡ zap, 🦓 zebra, 0️⃣ zero, 🇿🇼 zimbabwe, 🤐 zipper_mouth_face, 🧟 zombie, 🧟‍♂️ zombie_man, 🧟‍♀️ zombie_woman, 💤 zzz',
];
var emojiTable = null;

function emojiNamed(name) {
  if (!emojiTable) {
    emojiTable = {};
    EMOJI.join(', ')
      .split(', ')
      .forEach(function (entry) {
        var words = entry.split(' ');
        words.slice(1).forEach(function (w) {
          emojiTable[w] = words[0];
        });
      });
  }
  return Object.prototype.hasOwnProperty.call(emojiTable, name) ? emojiTable[name] : '';
}

// ---- the editor
//
// Three views (editor, split, preview), a toolbar and commands that format the text. Everything works on the document in front.

var FILES = /\.(?:md|markdown|mdown|mkd|mkdn|mdwn|mdx)$/i;
var MAX_PREVIEW = 1000000; // characters

var VIEWS = { editor: 'Editor', split: 'Split', preview: 'Preview' };
var view = VIEWS[n4m.storage.get('view')] ? n4m.storage.get('view') : 'split';
var preview = null,
  toolbar = null;
var canSize = true; // false on a Notepad4Mac whose panels cannot be sized, where web pages in panels are blank as well
var shown = { key: '', html: '', tasks: [], line: -1 }; // what the preview shows
var waiting = 0,
  lastCost = 0;

function current() {
  var d = n4m.documents.current();
  return d && !d.large && (FILES.test(d.path || '') || started[d.id]) ? d : null;
}
var started = {}; // documents without a Markdown name for which the user chose a view

// ---------------------------------------------------------------- the preview

var grammars = null; // the app's languages by name and by file ending

function colour(text, name) {
  if (!grammars) {
    grammars = {};
    n4m.editor.languages().forEach(function (g) {
      [g.language].concat(g.extensions).forEach(function (n) {
        grammars[n] = g.language;
      });
    });
  }
  var language = Object.prototype.hasOwnProperty.call(grammars, name) ? grammars[name] : '';
  if (!language || text.length > 100000) return '';
  var parts = n4m.editor.tokenize(text, language);
  var out = '',
    at = 0;
  parts.forEach(function (p) {
    if (p.start < at) return;
    var scope = p.scope.split('.')[0],
      piece = text.slice(p.start, p.end);
    if (language === 'diff') scope = piece[0] === '+' ? 'inserted' : piece[0] === '-' ? 'deleted' : scope;
    out += escapeHTML(text.slice(at, p.start)) + '<span class="' + scope + '">' + escapeHTML(piece) + '</span>';
    at = p.end;
  });
  return out + escapeHTML(text.slice(at));
}

function lineAt(text, offset) {
  var n = 0;
  for (var i = text.indexOf('\n'); i >= 0 && i < offset; i = text.indexOf('\n', i + 1)) n++;
  return n;
}

function folderOf(path) {
  return path ? path.slice(0, path.lastIndexOf('/')) || '/' : undefined;
}

function note(text) {
  return { type: 'stack', spacing: 8, children: [{ type: 'text', style: 'body', text: text }] };
}

function previewView(d) {
  if (!canSize)
    return note(
      'The preview needs a newer Notepad4Mac: in this version web pages in panels stay empty. The toolbar and the Markdown menu work as they are.'
    );
  if (d.text.length > MAX_PREVIEW) return note('This file is too large for a preview.');
  var key = d.id + ' ' + d.text.length + ' ' + n4m.settings.get('breaks'),
    line = n4m.settings.get('follow') && view === 'split' ? lineAt(d.text, d.selection.start) : -1;
  if (shown.key !== key || shown.text !== d.text) {
    var began = Date.now(),
      made = render(d.text, { colour: colour, breaks: n4m.settings.get('breaks') });
    shown = { key: key, text: d.text, html: made.html, tasks: made.tasks };
    lastCost = Date.now() - began;
  }
  shown.line = line;
  var place; // the id of the block with the cursor
  var html = markPlace(shown.html, line).replace(/ data-here( class="[^"]*")?( id="([^"]*)")?/, function (all, kind, id, name) {
    place = name || 'n4m-here';
    return (kind || '') + (id || ' id="n4m-here"');
  });
  var page = { type: 'html', id: 'page', html: pageHTML(html), place: place, base: folderOf(d.path) };
  return n4m.settings.get('toolbar') ? { type: 'stack', spacing: 0, children: [row(viewButtons()), page] } : page;
}

function refresh() {
  waiting = 0;
  var d = current();
  if (d && preview) preview.update(previewView(d));
}

// Waits until the typing pauses, longer for a document that takes longer to draw.
function refreshSoon() {
  if (waiting) clearTimeout(waiting);
  waiting = setTimeout(refresh, Math.min(1500, 120 + lastCost * 2));
}

function size(region, value) {
  try {
    n4m.window.setRegionSize(region, value);
  } catch (e) {
    canSize = false;
  }
}

function button(id, title) {
  return { type: 'button', id: id, title: title };
}

function row(children) {
  return { type: 'stack', axis: 'horizontal', spacing: 4, children: children };
}

function viewButtons() {
  return Object.keys(VIEWS).map(function (v) {
    return button('view.' + v, (v === view ? '● ' : '') + VIEWS[v]);
  });
}

function tools(list) {
  return list.map(function (t) {
    return button('do.' + t[0], t[1]);
  });
}

// Two short rows, so that they fit beside the preview. There the buttons for the views are above the page.
function toolbarView() {
  var first = tools([
    ['bold', 'B'],
    ['italic', 'I'],
    ['strike', 'S'],
    ['code', 'Code'],
    ['link', 'Link'],
    ['picture', 'Picture'],
    ['table', 'Table'],
  ]);
  var second = tools([
    ['h1', 'H1'],
    ['h2', 'H2'],
    ['h3', 'H3'],
    ['quote', '❝'],
    ['bullets', '•'],
    ['numbers', '1.'],
    ['tasks', '☑'],
    ['more', 'More…'],
  ]);
  return { type: 'stack', spacing: 0, children: [row(view === 'editor' ? viewButtons().concat(first) : first), row(second)] };
}

function pressed(id) {
  if (id.indexOf('view.') === 0) show(id.slice(5));
  else if (id.indexOf('do.') === 0) act(id.slice(3));
}

// Puts up what belongs to the document in front and takes the rest away.
function arrange() {
  var d = current(),
    wantToolbar = !!d && n4m.settings.get('toolbar'),
    wantPreview = !!d && view !== 'editor';
  if (wantPreview) size('right', view === 'preview' ? 1 : 0.5);
  if (wantToolbar) size('top', 98);
  if (wantToolbar && !toolbar) {
    toolbar = n4m.ui.panel({
      id: 'toolbar',
      region: 'top',
      title: 'Markdown',
      view: toolbarView(),
      onClick: pressed,
    });
  } else if (wantToolbar) toolbar.update(toolbarView());
  if (!wantToolbar && toolbar) {
    toolbar.dispose();
    toolbar = null;
    size('top', null);
  }
  if (wantPreview && !preview) {
    preview = n4m.ui.panel({
      id: 'preview',
      region: 'right',
      title: 'Preview',
      view: previewView(d),
      onClick: function (id, address) {
        if (id === 'page') follow(String(address));
        else pressed(id);
      },
    });
  } else if (wantPreview) refresh();
  if (!wantPreview && preview) {
    preview.dispose();
    preview = null;
    size('right', null);
  }
  n4m.ui.statusItem(
    'markdown.view',
    d ? { text: 'Markdown: ' + VIEWS[view], tooltip: 'Click for the next view', onClick: next } : { text: '' }
  );
}

function show(name) {
  var d = n4m.documents.current();
  if (d && d.large) return n4m.ui.toast('This file is too large for the Markdown views');
  if (d && !current()) started[d.id] = true;
  view = name;
  n4m.storage.set('view', view);
  arrange();
}

function next() {
  var names = Object.keys(VIEWS);
  show(current() ? names[(names.indexOf(view) + 1) % names.length] : view === 'editor' ? 'split' : view);
}

// Something was clicked in the preview: a checkbox, or a link to a file.
function follow(address) {
  var d = current(),
    task = /^n4m-task:(\d+)$/.exec(address);
  if (!d) return;
  if (task) {
    var t = d.text === shown.text ? shown.tasks[Number(task[1])] : null;
    if (!t) return refresh();
    var start = lineStart(d.text, t.line),
      box = /\[[ xX]\]/.exec(d.text.slice(start));
    if (box) n4m.editor.replace(start + box.index + 1, start + box.index + 2, t.on ? ' ' : 'x');
    return refresh();
  }
  if (address[0] !== '/') return;
  var path = address.replace(/[?#].*$/, '');
  n4m.files.stat(path).then(function (info) {
    if (!info.exists) n4m.ui.toast('There is no ' + path.slice(path.lastIndexOf('/') + 1));
    else if (info.isDir) n4m.workspace.reveal(path);
    else if (/\.(?:png|jpe?g|gif|webp|svg|pdf|zip|dmg|mp4|mov|mp3)$/i.test(path)) n4m.workspace.reveal(path);
    else n4m.documents.open(path);
  }, failed);
}

function failed(e) {
  console.log(e && e.message);
  n4m.ui.toast(String(e && e.message));
}

// ---------------------------------------------------------------- formatting
//
// Each of these takes { text, start, end } and gives { from, to, text, start, end }: what to replace, with what, and what to select then.

function lineStart(text, line) {
  var at = 0;
  while (line-- > 0) at = text.indexOf('\n', at) + 1;
  return at;
}

// Puts marks around the selection, or around the word at the cursor, or takes them away.
function wrap(d, mark) {
  var t = d.text,
    a = d.start,
    b = d.end,
    n = mark.length;
  if (a === b) {
    while (a > 0 && /[\p{L}\p{N}_]/u.test(t[a - 1])) a--;
    while (b < t.length && /[\p{L}\p{N}_]/u.test(t[b])) b++;
  }
  while (a < b && /\s/.test(t[a])) a++;
  while (b > a && /\s/.test(t[b - 1])) b--;
  var inside = t.slice(a, b),
    c = mark[0];
  function run(i, step) {
    var k = 0;
    while (t[i] === c) {
      k++;
      i += step;
    }
    return k;
  }
  var around = Math.min(run(a - 1, -1), run(b, 1)),
    marked = c === '*' ? around === 3 || around === n : around === n;
  if (a < b && marked) return { from: a - n, to: b + n, text: inside, start: a - n, end: b - n };
  if (inside.length >= 2 * n && inside.startsWith(mark) && inside.endsWith(mark) && !(n === 1 && inside[1] === c && inside[2] !== c)) {
    return { from: a, to: b, text: inside.slice(n, -n), start: a, end: b - 2 * n };
  }
  if (a === b && around >= n) return { from: a - n, to: b + n, text: '', start: a - n, end: a - n };
  if (inside.indexOf('\n\n') >= 0) {
    var many = inside
      .split(/(\n{2,})/)
      .map(function (p) {
        return p.trim() ? mark + p + mark : p;
      })
      .join('');
    return { from: a, to: b, text: many, start: a, end: a + many.length };
  }
  return { from: a, to: b, text: mark + inside + mark, start: a + n, end: b + n };
}

function code(d) {
  var inside = d.text.slice(d.start, d.end);
  if (inside.indexOf('\n') < 0) return wrap(d, '`');
  return block(d, inside.indexOf('```') >= 0 ? '~~~~\n' : '```\n', inside.indexOf('```') >= 0 ? '\n~~~~' : '\n```');
}

// The whole lines of the selection between two lines of their own.
function block(d, before, after) {
  var a = d.text.lastIndexOf('\n', d.start - 1) + 1,
    b = d.text.indexOf('\n', d.end);
  if (b < 0) b = d.text.length;
  var inside = d.text.slice(a, b);
  return { from: a, to: b, text: before + inside + after, start: a + before.length, end: a + before.length + inside.length };
}

var MARKER = /^([ \t]*)(?:[-*+] \[[ xX]\] |[-*+] |\d{1,9}[.)] )?/;

// Changes the start of every selected line. kind: h1 to h6, quote, bullets, numbers or tasks. A second time takes it away.
function lines(d, kind) {
  var a = d.text.lastIndexOf('\n', d.start - 1) + 1,
    b = d.text.indexOf('\n', d.end > d.start && d.text[d.end - 1] === '\n' ? d.end - 1 : d.end);
  if (b < 0) b = d.text.length;
  var list = d.text.slice(a, b).split('\n'),
    some = list.filter(function (l) {
      return l.trim();
    }),
    number = 0;
  if (!some.length) some = list;
  var level = /^h(\d)$/.exec(kind),
    sign = level ? '#'.repeat(Number(level[1])) + ' ' : '';
  var has =
    {
      quote: /^[ \t]*> ?/,
      bullets: /^[ \t]*[-*+] (?!\[[ xX]\] )/,
      numbers: /^[ \t]*\d{1,9}[.)] /,
      tasks: /^[ \t]*[-*+] \[[ xX]\] /,
    }[kind] || new RegExp('^' + sign);
  var off = some.every(function (l) {
    return has.test(l);
  });
  var out = list
    .map(function (l) {
      if (!l.trim() && some !== list) return kind === 'quote' && !off ? '>' : kind === 'quote' ? l.replace(/^[ \t]*> ?/, '') : l;
      if (level) return (off ? '' : sign) + l.replace(/^[ \t]*#{1,6}[ \t]+/, '');
      if (kind === 'quote') return off ? l.replace(/^([ \t]*)> ?/, '$1') : '> ' + l;
      if (off) return l.replace(MARKER, '$1');
      number++;
      return l.replace(MARKER, function (all, space) {
        return space + (kind === 'numbers' ? number + '. ' : kind === 'tasks' ? '- [ ] ' : '- ');
      });
    })
    .join('\n');
  // The cursor stays at the same place in its line.
  if (d.start === d.end) {
    var end = Math.max(a, d.start + out.length - (b - a));
    return { from: a, to: b, text: out, start: end, end: end };
  }
  return { from: a, to: b, text: out, start: a, end: a + out.length };
}

function link(d, picture) {
  var inside = d.text.slice(d.start, d.end),
    sign = picture ? '!' : '',
    isURL = /^(?:https?:\/\/|www\.|mailto:)\S+$/.test(inside.trim());
  var name = isURL ? '' : inside.replace(/\n/g, ' '),
    url = isURL ? inside.trim() : picture ? 'picture.png' : 'https://';
  var text = sign + '[' + name + '](' + url + ')',
    at = d.start + sign.length + 1;
  if (!name) return { from: d.start, to: d.end, text: text, start: at, end: at };
  at += name.length + 2;
  return { from: d.start, to: d.end, text: text, start: at, end: at + url.length };
}

// Something on lines of its own after the line with the cursor, with empty lines around it. | marks what to select then.
function insertBlock(d, text) {
  var end = d.text.indexOf('\n', d.end),
    t = d.text;
  if (end < 0) end = t.length;
  var from = end,
    above = t.slice(0, end),
    before = /(^|\n)[ \t]*$/.test(above) ? '' : '\n\n';
  if (!before) {
    from = above.replace(/[ \t]+$/, '').length;
    if (from && above.slice(0, from).slice(-2) !== '\n\n') before = '\n';
  }
  var after = !t.slice(end).trim() ? (end < t.length ? '' : '\n') : /^\n[ \t]*\n/.test(t.slice(end)) ? '' : '\n';
  var marks = text.split('¦'),
    whole = marks.join(''),
    a = from + before.length + marks[0].length;
  return {
    from: from,
    to: end,
    text: before + whole + after,
    start: marks.length > 1 ? a : a,
    end: marks.length > 2 ? a + marks[1].length : a,
  };
}

function width(s) {
  var n = 0;
  for (var c of s)
    n += /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/u.test(c)
      ? 2
      : /[\p{M}\u200d\ufe0f]/u.test(c)
        ? 0
        : 1;
  return n;
}

// Lines up the columns of the table with the cursor. Null if there is none.
function tidy(d) {
  var all = d.text.split('\n'),
    at = lineAt(d.text, d.start),
    a = at,
    b = at;
  function isRow(l) {
    return l !== undefined && l.trim() && l.indexOf('|') >= 0;
  }
  if (!isRow(all[at])) return null;
  while (isRow(all[a - 1])) a--;
  while (isRow(all[b + 1])) b++;
  while (a < b && !(DELIMITER_ROW.test(all[a + 1].trim()) && cells(all[a]).length === cells(all[a + 1]).length)) a++;
  if (a >= b || at < a) return null;
  var indent = /^[ \t]*/.exec(all[a])[0],
    rows = all.slice(a, b + 1).map(cells),
    count = rows[0].length,
    marks = rows[1],
    wide = [];
  rows.forEach(function (r, n) {
    for (var i = 0; i < count; i++) {
      r[i] = (r[i] || '').replace(/\|/g, '\\|');
      if (n !== 1) wide[i] = Math.max(wide[i] || 3, width(r[i]));
    }
  });
  var out = rows
    .map(function (r, n) {
      return (
        indent +
        '| ' +
        r
          .slice(0, Math.max(count, r.length))
          .map(function (c, i) {
            var left = marks[i] && marks[i][0] === ':',
              right = marks[i] && /:$/.test(marks[i]),
              w = wide[i] || width(c);
            if (n === 1) return (left ? ':' : '-') + '-'.repeat(w - 2) + (right ? ':' : '-');
            var space = Math.max(0, w - width(c)),
              first = right ? (left ? space >> 1 : space) : 0;
            return ' '.repeat(first) + c + ' '.repeat(space - first);
          })
          .join(' | ') +
        ' |'
      );
    })
    .join('\n');
  var from = lineStart(d.text, a),
    to = lineStart(d.text, b) + all[b].length;
  return { from: from, to: to, text: out, start: from + out.length, end: from + out.length };
}

function contents(d) {
  var page = { slugs: {}, refs: new Map(), notes: new Map(), used: [], tasks: [] },
    out = [];
  (function walk(list) {
    list.forEach(function (b) {
      if (b.type === 'heading') {
        var html = inlineHTML(page, b.text),
          name = slug(page, html);
        if (b.level > 1 && b.level < 5)
          out.push(
            '  '.repeat(b.level - 2) +
              '- [' +
              b.text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[[\]]/g, '\\$&') +
              '](#' +
              name +
              ')'
          );
      } else if (b.type !== 'list') walk(b.kids);
    });
  })(readBlocks(d.text).root.kids);
  return out.length ? insertBlock(d, out.join('\n')) : null;
}

function footnote(d) {
  var n = 1;
  while (d.text.indexOf('[^' + n + ']') >= 0) n++;
  var rest = d.text.slice(d.end).replace(/\s+$/, ''),
    gap = /(?:^|\n)\[\^[^\]]+\]:[^\n]*$/.test(rest) ? '\n' : '\n\n',
    body = '[^' + n + ']' + rest + gap + '[^' + n + ']: ';
  return { from: d.end, to: d.text.length, text: body + '\n', start: d.end + body.length, end: d.end + body.length };
}

var MORE = [
  ['Note', 'An alert: something useful to know', '> [!NOTE]\n> ¦Text¦'],
  ['Tip', 'An alert: how to do it better', '> [!TIP]\n> ¦Text¦'],
  ['Important', 'An alert: what someone must know', '> [!IMPORTANT]\n> ¦Text¦'],
  ['Warning', 'An alert: what needs care', '> [!WARNING]\n> ¦Text¦'],
  ['Caution', 'An alert: what can go wrong', '> [!CAUTION]\n> ¦Text¦'],
  ['Code block', 'With the colours of a language', '```¦js¦\n\n```'],
  ['Details', 'Text that opens with a click', '<details>\n<summary>¦Title¦</summary>\n\nText\n\n</details>'],
  ['Footnote', 'A number here and the text at the end', footnote],
  ['Formula', 'TeX on lines of its own', '$$\n¦\\frac{a}{b}¦\n$$'],
  ['Table of contents', 'Links to the headings of this file', contents],
  ['Line', 'Across the page', '---\n¦'],
  [
    'Key',
    'Like Esc on a keyboard',
    function (d) {
      var key = d.text.slice(d.start, d.end) || 'Esc';
      return { from: d.start, to: d.end, text: '<kbd>' + key + '</kbd>', start: d.start + 5, end: d.start + 5 + key.length };
    },
  ],
];
var TABLE = '| ¦Title¦ | Title | Title |\n| ----- | ----- | ----- |\n| Text  | Text  | Text  |\n| Text  | Text  | Text  |';

function apply(make, whenNull) {
  var d = n4m.documents.current();
  if (!d || d.large) return;
  var r = make({ text: d.text, start: d.selection.start, end: d.selection.end });
  if (!r) return n4m.ui.toast(whenNull || 'Nothing to change here');
  if (r.text !== d.text.slice(r.from, r.to)) n4m.editor.replace(r.from, r.to, r.text);
  n4m.editor.setSelection(r.start, r.end);
  if (preview) refreshSoon();
}

function act(what) {
  if (what === 'more') {
    return n4m.ui
      .quickPick(
        MORE.map(function (m) {
          return { label: m[0], detail: m[1] };
        }),
        { placeholder: 'Insert' }
      )
      .then(function (i) {
        if (i === null || !MORE[i]) return;
        var it = MORE[i][2];
        apply(
          typeof it === 'function'
            ? it
            : function (d) {
                return insertBlock(d, it);
              },
          'There are no headings yet'
        );
      }, failed);
  }
  apply(function (d) {
    switch (what) {
      case 'bold':
        return wrap(d, '**');
      case 'italic':
        return wrap(d, '*');
      case 'strike':
        return wrap(d, '~~');
      case 'code':
        return code(d);
      case 'link':
        return link(d, false);
      case 'picture':
        return link(d, true);
      case 'table':
        return insertBlock(d, TABLE);
      case 'tidy':
        return tidy(d);
    }
    return lines(d, what);
  }, 'Put the cursor in a table first');
}

// After Return in a list the next item starts by itself, and Return in an empty item ends the list.
function continued(text, at) {
  var a = text.lastIndexOf('\n', at - 1) + 1,
    line = text.slice(a, at),
    end = text.indexOf('\n', at + 1);
  var rest = text.slice(at + 1, end < 0 ? text.length : end),
    m = /^([ \t]*(?:> ?)*[ \t]*)([-*+]|\d{1,9}[.)])([ \t]+)(\[[ xX]\][ \t]+)?|^([ \t]*(?:> ?)+)/.exec(line);
  if (!m || /^[ \t]*(?:[-*+>]|\d{1,9}[.)])(?:[ \t]|$)/.test(rest)) return null;
  if (RULE.test(line.trim())) return null;
  if (!line.slice(m[0].length).trim()) return rest.trim() ? null : { from: a, to: at + 1, text: '', start: a, end: a };
  var mark =
    m[5] !== undefined
      ? m[5]
      : m[1] + (/\d/.test(m[2]) ? Number(m[2].slice(0, -1)) + 1 + m[2].slice(-1) : m[2]) + m[3] + (m[4] ? '[ ] ' : '');
  // Inside a block of code a list is only text.
  var fences = text.slice(0, a).match(/^[ \t]*(?:```|~~~)/gm);
  if (fences && fences.length % 2) return null;
  return { from: at + 1, to: at + 1, text: mark, start: at + 1 + mark.length, end: at + 1 + mark.length };
}

// ---------------------------------------------------------------- commands and events

Object.keys(VIEWS).forEach(function (v) {
  n4m.commands.register('markdown.' + v, function () {
    show(v);
  });
});
n4m.commands.register('markdown.next', next);
n4m.commands.register('markdown.toolbar', function () {
  n4m.settings.set('toolbar', !n4m.settings.get('toolbar'));
  arrange();
});
['bold', 'italic', 'strike', 'code', 'link', 'more', 'tidy'].forEach(function (what) {
  n4m.commands.register('markdown.' + what, function () {
    act(what);
  });
});

n4m.settings.on('change', arrange);

n4m.documents.on('change', function (e) {
  var d = current();
  if (!d || d.id !== e.id) return;
  if (
    n4m.settings.get('lists') &&
    e.inserted === 1 &&
    !e.removed &&
    d.text[e.start] === '\n' &&
    d.selection.start === e.start + 1 &&
    d.selection.end === e.start + 1
  ) {
    var r = continued(d.text, e.start);
    if (r) {
      n4m.editor.replace(r.from, r.to, r.text);
      n4m.editor.setSelection(r.start, r.end);
    }
  }
  if (preview) refreshSoon();
});
['open', 'activate', 'save'].forEach(function (name) {
  n4m.documents.on(name, arrange);
});
n4m.documents.on('close', function (d) {
  delete started[d.id];
});

// In split view the page follows the cursor.
setInterval(function () {
  if (!preview || view !== 'split' || waiting || !canSize || !n4m.settings.get('follow')) return;
  var at;
  try {
    at = n4m.editor.selection();
  } catch (e) {
    return;
  }
  if (!at || !shown.text || at.start === shown.at) return;
  shown.at = at.start;
  if (lineAt(shown.text, at.start) !== shown.line) refresh();
}, 400);

arrange();
