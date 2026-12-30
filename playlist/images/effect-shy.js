/* Shy letters: letters near the mouse pointer (or finger) flee from it and
 * drift back home once it has gone. */
GBSFM.effects.shy = (function () {
  var RADIUS = 70;   // px around the pointer that letters avoid
  var letters = [], pointer = null, frame = null, last = 0, homesAt = 0, unfollow = null, onResize, style = null;
  var text = GBSFM.wrapText({
    className: 'gbsfm-shy',
    unit: 'letter',
    make: function (letter) {
      var span = document.createElement('span');
      span.className = 'gbsfm-shy-letter';
      span.textContent = letter;
      return span;
    },
    added: function (made) {
      made.forEach(function (el) { letters.push({el: el, x: 0, y: 0, hx: 0, hy: 0, fixed: false}); });
      homesAt = 0;
    }
  });

  function inFixed(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      if (getComputedStyle(e).position === 'fixed') return true;
    }
    return false;
  }

  // Where each letter sits when not pushed: page coordinates, or window
  // coordinates for letters in the fixed menu and bottom bar.
  function measureHomes() {
    var fixedCache = new Map();
    letters = letters.filter(function (l) { return l.el.isConnected; });
    letters.forEach(function (l) {
      var parent = l.el.parentElement;
      if (!fixedCache.has(parent)) fixedCache.set(parent, inFixed(parent));
      l.fixed = fixedCache.get(parent);
      var r = l.el.getBoundingClientRect();
      l.hx = r.left + r.width / 2 - l.x + (l.fixed ? 0 : window.scrollX);
      l.hy = r.top + r.height / 2 - l.y + (l.fixed ? 0 : window.scrollY);
      l.w = r.width;
    });
    homesAt = Date.now();
  }

  function animate(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (Date.now() - homesAt > 2000) measureHomes();
    var moving = false;
    letters.forEach(function (l) {
      if (!l.w) return;
      var tx = 0, ty = 0;
      if (pointer) {
        var cx = l.hx - (l.fixed ? 0 : window.scrollX), cy = l.hy - (l.fixed ? 0 : window.scrollY);
        var dx = cx - pointer[0], dy = cy - pointer[1], d = Math.sqrt(dx * dx + dy * dy);
        if (d < RADIUS) {
          if (d < 0.5) { dx = 1; dy = 0; d = 1; }
          tx = dx / d * (RADIUS - d) * 1.3;
          ty = dy / d * (RADIUS - d) * 1.3;
        }
      }
      if (tx === 0 && ty === 0 && l.x === 0 && l.y === 0) return;
      var k = Math.min(1, dt * (tx || ty ? 14 : 2.5));  // flee fast, come back slowly
      l.x += (tx - l.x) * k;
      l.y += (ty - l.y) * k;
      if (Math.abs(l.x) < 0.3 && Math.abs(l.y) < 0.3 && !tx && !ty) l.x = l.y = 0;
      else moving = true;
      l.el.style.transform = l.x || l.y ?
        'translate(' + l.x.toFixed(1) + 'px,' + l.y.toFixed(1) + 'px) rotate(' + (l.x * 0.8).toFixed(0) + 'deg)' : '';
    });
    frame = moving || pointer ? window.requestAnimationFrame(animate) : null;
    if (!frame) last = 0;
  }

  function wake() {
    if (frame === null && !document.hidden) frame = window.requestAnimationFrame(animate);
  }

  function leave() { pointer = null; wake(); }

  return {
    start: function () {
      style = GBSFM.addStyle('.gbsfm-shy-letter{display:inline-block}');
      text.start();
      unfollow = GBSFM.followPointer(function (x, y) { pointer = [x, y]; wake(); });
      onResize = function () { homesAt = 0; };
      window.addEventListener('resize', onResize);
      document.addEventListener('mouseleave', leave);
      document.addEventListener('touchend', leave);
    },
    stop: function () {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      last = 0;
      if (unfollow) unfollow();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('mouseleave', leave);
      document.removeEventListener('touchend', leave);
      text.stop();
      if (style) style.parentNode.removeChild(style);
      style = null;
      letters = [];
      pointer = unfollow = null;
    }
  };
})();
