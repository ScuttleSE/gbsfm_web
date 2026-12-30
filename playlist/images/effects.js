/*
 * Site-wide visual effects (snow, leaves, ...), chosen by admins on /effects.
 *
 * master.html loads this file, then effect-<name>.js for every effect that
 * is on or scheduled. The script tag of this file says when they run:
 *   data-effects  effects that are on now: "snow,leaves"
 *   data-schedule scheduled ones: [["fireworks", startMs, endMs], ...]
 *   data-now      the server's clock (ms), so a wrong visitor clock is no problem
 *   data-labels   {"snow": "snow", ...} for the sidebar link
 *   data-preview  set on the preview on /effects: run regardless of choices
 * The page checks the schedule every 20 seconds, so a page left open starts
 * and stops scheduled effects by itself.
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
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;' +
                             'pointer-events:none;z-index:9999';
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      state = spec.init(window.innerWidth, window.innerHeight);
      resize();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', onVisibility);
      run();
    },
    stop: function () {
      pause();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (canvas) canvas.parentNode.removeChild(canvas);
      canvas = ctx = state = null;
    }
  };
};

// Random number between min and max.
GBSFM.rand = function (min, max) { return min + Math.random() * (max - min); };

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
  // Use the server's clock, not the visitor's: offset between the two.
  var clockOffset = Number(data('now', Date.now())) - Date.now();
  var CHECK_EVERY = 20000;  // ms; how quickly a schedule starts or ends on an open page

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
        active.forEach(function (name) { remember(name, on); });
        update();
      };
    }

    update();
    if (schedule.length) window.setInterval(update, CHECK_EVERY);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setUp);
  } else {
    setUp();
  }
})();
