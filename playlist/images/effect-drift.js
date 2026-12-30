/* Continental drift: the parts of the page (menu, rows, boxes, ...) slowly
 * wander apart, a few pixels a minute, so after some hours it is spread all
 * over. They bounce off the edges, so none gets lost. Putting the mouse on
 * a part snaps it back home. */
GBSFM.effects.drift = (function () {
  var MIN_SPEED = 2, MAX_SPEED = 6;  // px per minute
  var pieces = new Map(), style = null, timer = null, scanTimer = null;
  var speed = 1;  // 20 times faster on the /effects preview

  // Parts of the page: the largest elements below a quarter of the window.
  function scan(root, found) {
    var limit = window.innerWidth * window.innerHeight / 4;
    Array.prototype.forEach.call(root.children, function (el) {
      if (GBSFM.skipElement(el)) return;
      var r = el.getBoundingClientRect(), area = r.width * r.height;
      if (area > limit) scan(el, found);
      else if (area >= 1500) found.push(el);
    });
    return found;
  }

  function rescan() {
    var found = scan(document.body, []);
    pieces.forEach(function (p, el) {
      if (!el.isConnected || found.indexOf(el) < 0) {
        GBSFM.clearStyle(el, ['translate']);
        el.removeAttribute('data-gbsfm-drift');
        pieces.delete(el);
      }
    });
    found.forEach(function (el) {
      if (pieces.has(el)) return;
      var angle = Math.random() * Math.PI * 2, speed = GBSFM.rand(MIN_SPEED, MAX_SPEED) / 60;
      var fixed = false;
      for (var e = el; e && e !== document.body; e = e.parentElement) {
        if (getComputedStyle(e).position === 'fixed') fixed = true;
      }
      pieces.set(el, {x: 0, y: 0, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, rest: 0,
                      fixed: fixed});
      el.setAttribute('data-gbsfm-drift', '');
    });
  }

  function move() {
    var now = Date.now();
    pieces.forEach(function (p, el) {
      if (p.rest > now) return;
      el.removeAttribute('data-gbsfm-home');
      // Bounce off the window's sides, and off its top and bottom (the page's
      // for parts that scroll with it).
      var r = el.getBoundingClientRect();
      var top = p.fixed ? 0 : -window.scrollY;
      var bottom = p.fixed ? window.innerHeight : document.documentElement.scrollHeight - window.scrollY;
      if ((r.left + p.vx < 0 && p.vx < 0) || (r.right + p.vx > window.innerWidth && p.vx > 0)) p.vx = -p.vx;
      if ((r.top + p.vy < top && p.vy < 0) || (r.bottom + p.vy > bottom && p.vy > 0)) p.vy = -p.vy;
      p.x += p.vx * speed;
      p.y += p.vy * speed;
      el.style.translate = p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px';
    });
  }

  function onOver(event) {
    for (var e = event.target; e && e !== document.body; e = e.parentElement) {
      var p = pieces.get(e);
      if (p) {
        if (p.x || p.y) {
          p.x = p.y = 0;
          p.rest = Date.now() + 5000;  // stay home a moment before wandering off again
          e.setAttribute('data-gbsfm-home', '');
          e.style.translate = '0px 0px';
        }
        return;
      }
    }
  }

  return {
    start: function () {
      style = GBSFM.addStyle('[data-gbsfm-drift]{transition:translate 1s linear}' +
                             '[data-gbsfm-drift][data-gbsfm-home]{transition:translate .6s ease-out}');
      speed = GBSFM.preview ? 20 : 1;
      rescan();
      timer = window.setInterval(move, 1000);
      scanTimer = window.setInterval(rescan, 30000);
      document.addEventListener('mouseover', onOver, {passive: true});
    },
    stop: function () {
      window.clearInterval(timer);
      window.clearInterval(scanTimer);
      document.removeEventListener('mouseover', onOver);
      pieces.forEach(function (p, el) {
        GBSFM.clearStyle(el, ['translate']);
        el.removeAttribute('data-gbsfm-drift');
        el.removeAttribute('data-gbsfm-home');
      });
      pieces.clear();
      if (style) style.parentNode.removeChild(style);
      style = timer = scanTimer = null;
    }
  };
})();
