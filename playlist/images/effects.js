/*
 * Site-wide visual effects (snow, leaves, ...), chosen by admins on /effects.
 *
 * master.html loads this file, then effect-<name>.js for every effect that
 * is on or scheduled. The script tag of this file says when they run:
 *   data-effects  effects that are on now: "snow,leaves"
 *   data-schedule scheduled ones: [["fireworks", startMs, endMs], ...]; a
 *                 4th element names the random schedule an entry is part of
 *   data-now      the server's clock (ms), so a wrong visitor clock is no problem
 *   data-labels   {"snow": "snow", ...} for the sidebar link
 *   data-preview  set on the preview on /effects: run regardless of choices,
 *                 and slow effects (tilt, drift, ...) go faster (GBSFM.preview)
 * A page left open starts and stops scheduled effects by itself, on time.
 *
 * The sidebar link #effect-toggle (shown while something is on) turns the
 * active effects off or on, and each visitor's choice is kept in their
 * browser (localStorage). Visitors who ask their system for reduced motion
 * start with them off.
 *
 * An effect file registers itself with
 *   GBSFM.effects['<name>'] = GBSFM.canvasEffect({init: ..., frame: ...});
 */
var GBSFM = window.GBSFM || {};
GBSFM.effects = GBSFM.effects || {};

/*
 * Turns a description of an animation into an effect with start() and stop().
 * The animation draws on its own full-window canvas that lets clicks through,
 * and pauses while the tab is in the background.
 *   spec.init(width, height)                  -> state object
 *   spec.resize(state, width, height)         optional
 *   spec.frame(ctx, state, dt, width, height)  draw one frame; dt in seconds
 *   spec.onStart(state), spec.onStop(state)    optional, e.g. to follow the mouse
 */
GBSFM.canvasEffect = function (spec) {
  var canvas = null, ctx = null, state = null, frame = null, last = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (spec.resize) spec.resize(state, canvas.width, canvas.height);
  }

  function draw(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    spec.frame(ctx, state, dt, canvas.width, canvas.height);
    frame = window.requestAnimationFrame(draw);
  }

  function run() {
    if (frame === null && canvas && !document.hidden) {
      last = 0;
      frame = window.requestAnimationFrame(draw);
    }
  }

  function pause() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
  }

  function onVisibility() {
    if (document.hidden) pause(); else run();
  }

  return {
    start: function () {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.setAttribute('data-gbsfm-fx', '');
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;' +
                             'pointer-events:none;z-index:9999';
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      state = spec.init(window.innerWidth, window.innerHeight);
      resize();
      if (spec.onStart) spec.onStart(state);
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', onVisibility);
      run();
    },
    stop: function () {
      pause();
      if (spec.onStop && state) spec.onStop(state);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (canvas) canvas.parentNode.removeChild(canvas);
      canvas = ctx = state = null;
    }
  };
};

// Random number between min and max.
GBSFM.rand = function (min, max) { return min + Math.random() * (max - min); };
// Random element of a list.
GBSFM.pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

/*
 * Helpers for effects that work on the page itself.
 *
 * Effects leave alone: form fields, scripts and the like, the sidebar on/off
 * link, and anything an effect added to the page (marked data-gbsfm-fx).
 */
GBSFM.SKIP_TAGS = {SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1,
                   BUTTON: 1, CANVAS: 1, SVG: 1, IFRAME: 1, TITLE: 1, HEAD: 1};

// Whether an effect should leave this element (and what is inside it) alone.
// ownClass: also skip the effect's own wrappers, so it doesn't wrap twice.
GBSFM.skipElement = function (element, ownClass) {
  for (var e = element; e && e.nodeType === 1; e = e.parentElement) {
    if (GBSFM.SKIP_TAGS[e.nodeName.toUpperCase()] || e.isContentEditable ||
        e.id === 'effect-toggle-box' || e.hasAttribute('data-gbsfm-fx') ||
        (ownClass && e.classList.contains(ownClass))) return true;
  }
  return false;
};

// Marks an element as added by an effect.
GBSFM.fx = function (element) {
  element.setAttribute('data-gbsfm-fx', '');
  element.setAttribute('aria-hidden', 'true');
  return element;
};

// Text nodes with something besides spaces in them, below root.
// visibleOnly: only those whose parent is at least partly in the window.
GBSFM.textNodes = function (root, visibleOnly, ownClass) {
  var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT), nodes = [], n;
  while ((n = walker.nextNode())) {
    if (!/\S/.test(n.nodeValue) || !n.parentElement || GBSFM.skipElement(n.parentElement, ownClass)) continue;
    if (visibleOnly) {
      var r = n.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth ||
          r.width === 0) continue;
    }
    nodes.push(n);
  }
  return nodes;
};

// Window coordinates of the character(s) at index in a text node.
GBSFM.charRect = function (node, index, length) {
  var range = document.createRange();
  range.setStart(node, index);
  range.setEnd(node, index + (length || 1));
  return range.getBoundingClientRect();
};

/*
 * Changes the text in text nodes and can put the original text back.
 *   var edits = GBSFM.textEdits();
 *   edits.set(node, 'new text');  edits.restore();
 * restore() leaves a node alone if the page has changed its text since.
 */
GBSFM.textEdits = function () {
  var records = new Map();
  return {
    set: function (node, value) {
      var record = records.get(node);
      if (!record) records.set(node, record = {original: node.nodeValue});
      node.nodeValue = record.ours = value;
    },
    restore: function () {
      records.forEach(function (record, node) {
        if (node.nodeValue === record.ours) node.nodeValue = record.original;
      });
      records.clear();
    }
  };
};

/*
 * Wraps the page's text in elements, one per letter or per word, keeps doing
 * it for text the page adds later, and puts the original text nodes back on
 * stop(). Each text node becomes <span class="className"> with:
 *   unit 'word':   one element per word (from make(word)), spaces stay text
 *   unit 'letter': one nowrap span per word (lines still break only between
 *                  words) with one element per letter (from make(letter))
 * match (a RegExp, letters only): wrap only letters that match it; words
 * without such letters stay plain text.
 * added(elements) is called with each batch of new unit elements.
 */
GBSFM.wrapText = function (options) {
  var className = options.className, originals = [], observer = null, style = null;

  function graphemes(text) {
    if (window.Intl && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(text),
                        function (s) { return s.segment; });
    }
    return Array.from(text);
  }

  function wrapNode(node, made) {
    if (!/\S/.test(node.nodeValue) || !node.parentElement || GBSFM.skipElement(node.parentElement, className)) return;
    if (options.match && !options.match.test(node.nodeValue)) return;
    var box = document.createElement('span');
    box.className = className;
    node.nodeValue.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part) || (options.match && !options.match.test(part))) {
        box.appendChild(document.createTextNode(part));
      } else if (options.unit === 'word') {
        var unit = options.make(part);
        box.appendChild(unit);
        made.push(unit);
      } else {
        var word = document.createElement('span');
        word.style.whiteSpace = 'nowrap';
        var plain = '';
        graphemes(part).forEach(function (letter) {
          if (options.match && !options.match.test(letter)) {
            plain += letter;
            return;
          }
          if (plain) word.appendChild(document.createTextNode(plain));
          plain = '';
          var unit = options.make(letter);
          word.appendChild(unit);
          made.push(unit);
        });
        if (plain) word.appendChild(document.createTextNode(plain));
        box.appendChild(word);
      }
    });
    node.parentNode.replaceChild(box, node);
    originals.push([box, node]);
  }

  function wrapTree(root, made) {
    if (root.nodeType === Node.TEXT_NODE) return wrapNode(root, made);
    if (root.nodeType !== Node.ELEMENT_NODE || GBSFM.skipElement(root, className)) return;
    GBSFM.textNodes(root, false, className).forEach(function (n) { wrapNode(n, made); });
  }

  function watch() {
    observer.observe(document.body, {childList: true, subtree: true, characterData: true});
  }

  return {
    start: function () {
      // Underlines of links are not drawn through inline-blocks; pass them on.
      style = GBSFM.addStyle('a .' + className + ',a .' + className + ' *{text-decoration:inherit}');
      var made = [];
      wrapTree(document.body, made);
      if (options.added && made.length) options.added(made);
      observer = new MutationObserver(function (mutations) {
        observer.disconnect();  // our own changes must not trigger us again
        originals = originals.filter(function (pair) { return pair[0].isConnected; });
        var made = [];
        mutations.forEach(function (m) {
          if (m.type === 'characterData') wrapNode(m.target, made);
          else m.addedNodes.forEach(function (n) { wrapTree(n, made); });
        });
        if (options.added && made.length) options.added(made);
        watch();
      });
      watch();
    },
    stop: function () {
      if (observer) observer.disconnect();
      observer = null;
      originals.forEach(function (pair) {
        if (pair[0].parentNode) pair[0].parentNode.replaceChild(pair[1], pair[0]);
      });
      originals = [];
      if (style) style.parentNode.removeChild(style);
      style = null;
    }
  };
};

/*
 * Effects that move the whole page (drunk, tilt, ...) transform its
 * top-level blocks one by one rather than <body>: a transform on <body>
 * would unpin the fixed menu and bottom bar.
 */
GBSFM.pageBlocks = function () {
  return Array.prototype.filter.call(document.body.children, function (el) {
    return !GBSFM.skipElement(el) && el.offsetWidth * el.offsetHeight > 0;
  });
};

// transform-origin that puts the middle of the window at an element's
// pivot, so all blocks turn around the same point. Call again on scroll.
GBSFM.windowCentreOrigin = function (element) {
  var x = 0, y = 0, e = element, fixed = getComputedStyle(element).position === 'fixed';
  for (; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }  // ignores transforms
  if (!fixed) { x -= window.scrollX; y -= window.scrollY; }
  return (window.innerWidth / 2 - x) + 'px ' + (window.innerHeight / 2 - y) + 'px';
};

// Clears inline style properties an effect set, without leaving an empty
// style="" behind.
GBSFM.clearStyle = function (element, properties) {
  properties.forEach(function (p) { element.style.removeProperty(p); });
  if (!element.getAttribute('style')) element.removeAttribute('style');
};

/*
 * Keeps the transform-origin of the page blocks at the middle of the window
 * (also while scrolling) for the effects that turn the page. Shared by those
 * effects: call use() in start() and release() in stop().
 */
GBSFM.pivot = (function () {
  var users = 0, blocks = [], timer = null;
  function place() {
    blocks.forEach(function (el) { GBSFM.clearStyle(el, ['transform-origin']); });
    blocks = GBSFM.pageBlocks();
    blocks.forEach(function (el) { el.style.transformOrigin = GBSFM.windowCentreOrigin(el); });
  }
  return {
    use: function () {
      if (users++ === 0) {
        place();
        window.addEventListener('scroll', place, {passive: true});
        window.addEventListener('resize', place);
        timer = window.setInterval(place, 5000);  // the page may have changed
      }
      return blocks;
    },
    blocks: function () { return blocks; },
    release: function () {
      if (users === 0 || --users > 0) return;
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
      window.clearInterval(timer);
      blocks.forEach(function (el) { GBSFM.clearStyle(el, ['transform-origin']); });
      blocks = [];
    }
  };
})();

// Adds a <style> element and returns it (remove it in stop()).
GBSFM.addStyle = function (css) {
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  return style;
};

/*
 * For full-window layers (blurry, flashlight): a CSS mask with a hole around
 * the pointer (at --gbsfm-x/--gbsfm-y) and one around the sidebar on/off
 * link, so the link can always be read. The menu's own z-index keeps the
 * link below such layers, so lifting it above them is no option.
 *   layer.style.maskImage = GBSFM.holeMask(radius, soft);
 *   var stopHole = GBSFM.toggleHole(layer);   // keeps the link's hole in place
 */
GBSFM.holeMask = function (radius, soft) {
  return 'radial-gradient(circle at var(--gbsfm-x) var(--gbsfm-y), transparent ' + (radius - soft) +
         'px, #000 ' + radius + 'px), radial-gradient(circle at var(--gbsfm-tx) var(--gbsfm-ty), ' +
         'transparent var(--gbsfm-tr), #000 calc(var(--gbsfm-tr) + 10px))';
};
GBSFM.maskCss = function (mask) {
  return '-webkit-mask-image:' + mask + ';mask-image:' + mask +
         ';-webkit-mask-composite:source-in;mask-composite:intersect;';
};
GBSFM.toggleHole = function (layer) {
  function place() {
    var box = document.getElementById('effect-toggle-box');
    var r = box && box.offsetParent ? box.getBoundingClientRect() : null;
    var on = r && r.width > 0;
    layer.style.setProperty('--gbsfm-tx', (on ? r.left + r.width / 2 : -999) + 'px');
    layer.style.setProperty('--gbsfm-ty', (on ? r.top + r.height / 2 : -999) + 'px');
    layer.style.setProperty('--gbsfm-tr', (on ? Math.max(r.width, r.height) / 2 + 6 : 0) + 'px');
  }
  place();
  var timer = window.setInterval(place, 1000);
  window.addEventListener('resize', place);
  return function () {
    window.clearInterval(timer);
    window.removeEventListener('resize', place);
  };
};

// Follows the mouse (or finger): calls move(x, y) in window coordinates.
// Returns a function that stops following.
GBSFM.followPointer = function (move) {
  function mouse(e) { move(e.clientX, e.clientY); }
  function touch(e) { if (e.touches.length) move(e.touches[0].clientX, e.touches[0].clientY); }
  document.addEventListener('mousemove', mouse, {passive: true});
  document.addEventListener('touchstart', touch, {passive: true});
  document.addEventListener('touchmove', touch, {passive: true});
  return function () {
    document.removeEventListener('mousemove', mouse);
    document.removeEventListener('touchstart', touch);
    document.removeEventListener('touchmove', touch);
  };
};

(function () {
  var script = document.currentScript;
  function data(name, fallback) {
    var value = script && script.getAttribute('data-' + name);
    return value === null || value === undefined || value === '' ? fallback : value;
  }
  var always = data('effects', '').split(',').filter(Boolean);
  var schedule = JSON.parse(data('schedule', '[]'));  // [[name, startMs, endMs], ...]
  var labels = JSON.parse(data('labels', '{}'));
  var preview = !!data('preview', '');
  GBSFM.preview = preview;
  // Use the server's clock, not the visitor's: offset between the two.
  var clockOffset = Number(data('now', Date.now())) - Date.now();
  var CHECK_EVERY = 60000;  // ms; also check now and then (after sleep, ...)

  function storageKey(name) { return 'gbsfm-effect-' + name; }

  function choice(name) {
    try { return window.localStorage.getItem(storageKey(name)); } catch (e) { return null; }
  }

  function remember(name, on) {
    try { window.localStorage.setItem(storageKey(name), on ? 'on' : 'off'); } catch (e) {}
  }

  // Whether the visitor wants this effect (their sidebar choice).
  function wanted(name) {
    if (preview) return true;
    var c = choice(name);
    if (c === 'on') return true;
    if (c === 'off') return false;
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Names that one sidebar choice is for: the active effects, and every
  // effect of a random schedule that is running (so turning it off lasts).
  function choiceNames(active) {
    var now = Date.now() + clockOffset, groups = {}, names = active.slice();
    schedule.forEach(function (s) { if (s[3] && s[1] <= now && now < s[2]) groups[s[3]] = true; });
    schedule.forEach(function (s) { if (groups[s[3]] && names.indexOf(s[0]) < 0) names.push(s[0]); });
    return names;
  }

  // Effects that are on for the site right now (always on, or scheduled now).
  function activeNow() {
    var now = Date.now() + clockOffset, names = always.slice();
    schedule.forEach(function (s) {
      if (s[1] <= now && now < s[2] && names.indexOf(s[0]) < 0) names.push(s[0]);
    });
    return names;
  }

  function setUp() {
    var running = {};
    var toggle = document.getElementById('effect-toggle');
    var toggleBox = document.getElementById('effect-toggle-box');

    function set(name, on) {
      var effect = GBSFM.effects[name];
      if (!effect || !!running[name] === on) return;
      if (on) effect.start(); else effect.stop();
      running[name] = on;
    }

    function update() {
      var active = activeNow();
      Object.keys(GBSFM.effects).forEach(function (name) {
        set(name, active.indexOf(name) >= 0 && wanted(name));
      });
      if (!toggle || preview) return;
      var label = active.length === 1 ? (labels[active[0]] || active[0]) : 'effects';
      var on = active.some(function (name) { return running[name]; });
      toggle.textContent = label + ': ' + (on ? 'on' : 'off');
      toggle.title = 'Turn ' + label + (on ? ' off' : ' on');
      if (toggleBox) toggleBox.style.display = active.length ? '' : 'none';
    }

    if (toggle && !preview) {
      toggle.onclick = function (event) {
        event.preventDefault();
        var active = activeNow();
        var on = !active.some(function (name) { return running[name]; });
        choiceNames(active).forEach(function (name) { remember(name, on); });
        update();
      };
    }

    // Wake up when the next scheduled effect starts or ends.
    function wakeAtNextChange() {
      var now = Date.now() + clockOffset, next = Infinity;
      schedule.forEach(function (s) {
        if (s[1] > now) next = Math.min(next, s[1]);
        if (s[2] > now) next = Math.min(next, s[2]);
      });
      if (next === Infinity) return;
      window.setTimeout(function () { update(); wakeAtNextChange(); },
                        Math.min(next - now + 100, 86400000));
    }

    update();
    if (schedule.length) {
      wakeAtNextChange();
      window.setInterval(update, CHECK_EVERY);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setUp);
  } else {
    setUp();
  }
})();
