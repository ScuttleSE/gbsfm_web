/*
 * Site-wide visual effects (snow, leaves, ...), chosen by admins on /effects.
 *
 * master.html loads this file, then effect-<name>.js for each active effect.
 * The script tag of this file says which effects are active:
 *   <script src="/images/effects.js" data-effects="snow,leaves" data-preview="1">
 *
 * Normally the sidebar link #effect-toggle turns all active effects on or
 * off, and each visitor's choice is kept in their browser (localStorage).
 * Visitors who ask their system for reduced motion start with them off.
 * With data-preview (the preview on /effects) they always run.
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
  var names = ((script && script.getAttribute('data-effects')) || '').split(',').filter(Boolean);
  var preview = !!(script && script.getAttribute('data-preview'));

  function storageKey(name) { return 'gbsfm-effect-' + name; }

  function choice(name) {
    try { return window.localStorage.getItem(storageKey(name)); } catch (e) { return null; }
  }

  function remember(name, on) {
    try { window.localStorage.setItem(storageKey(name), on ? 'on' : 'off'); } catch (e) {}
  }

  function wanted(name) {
    if (preview) return true;
    var c = choice(name);
    if (c === 'on') return true;
    if (c === 'off') return false;
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function setUp() {
    var running = {};
    function set(name, on) {
      var effect = GBSFM.effects[name];
      if (!effect || !!running[name] === on) return;
      if (on) effect.start(); else effect.stop();
      running[name] = on;
    }
    function anyRunning() {
      return names.some(function (name) { return running[name]; });
    }

    names.forEach(function (name) { set(name, wanted(name)); });

    var toggle = document.getElementById('effect-toggle');
    if (!toggle || preview) return;
    var label = toggle.getAttribute('data-label') || 'effects';
    function show() {
      var on = anyRunning();
      toggle.textContent = label + ': ' + (on ? 'on' : 'off');
      toggle.title = 'Turn ' + label + (on ? ' off' : ' on');
    }
    toggle.onclick = function (event) {
      event.preventDefault();
      var on = !anyRunning();
      names.forEach(function (name) { remember(name, on); set(name, on); });
      show();
    };
    show();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setUp);
  } else {
    setUp();
  }
})();
