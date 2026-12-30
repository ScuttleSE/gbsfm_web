/* Falling letters: now and then a random letter on the screen comes loose
 * and falls off the bottom of the window. Its place stays empty (the text
 * does not move) until it grows back about 40 seconds later. */
GBSFM.effects.letters = (function () {
  var DROP_EVERY = 1500;   // ms between letters
  var GROW_BACK = 40000;   // ms until a fallen letter is back in place
  var GRAVITY = 900;       // px/s^2
  var SKIP = {SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1,
              OPTION: 1, CANVAS: 1, SVG: 1, IFRAME: 1, TITLE: 1, HEAD: 1};
  var style = null, timer = null, frame = null, last = 0;
  var falling = [], gaps = [];

  function skip(element) {
    for (var e = element; e; e = e.parentElement) {
      if (SKIP[e.nodeName.toUpperCase()] || e.isContentEditable || e.id === 'effect-toggle-box' ||
          e.hasAttribute('data-gbsfm-fx') ||
          e.classList.contains('gbsfm-gap')) return true;
    }
    return false;
  }

  // A random letter that is visible in the window: [text node, index, rect].
  function pickLetter() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) {
      if (/\S/.test(n.nodeValue) && n.parentElement && !skip(n.parentElement)) nodes.push(n);
    }
    var range = document.createRange();
    for (var attempt = 0; attempt < 30 && nodes.length; attempt++) {
      var node = nodes[Math.floor(Math.random() * nodes.length)];
      var index = Math.floor(Math.random() * node.nodeValue.length);
      if (!/\S/.test(node.nodeValue[index])) continue;
      // Keep surrogate pairs (emoji and the like) together.
      if (/[\uDC00-\uDFFF]/.test(node.nodeValue[index]) && index > 0) index--;
      var length = /[\uD800-\uDBFF]/.test(node.nodeValue[index]) ? 2 : 1;
      range.setStart(node, index);
      range.setEnd(node, index + length);
      var rect = range.getBoundingClientRect();
      if (rect.width > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight &&
          rect.left >= 0 && rect.right <= window.innerWidth) return [node, index, length, rect];
    }
    return null;
  }

  function drop() {
    if (document.hidden) return;
    var picked = pickLetter();
    if (!picked) return;
    var node = picked[0], index = picked[1], length = picked[2], rect = picked[3];
    var letterNode = node.splitText(index);
    letterNode.splitText(length);
    var gap = document.createElement('span');
    gap.className = 'gbsfm-gap';
    letterNode.parentNode.replaceChild(gap, letterNode);
    gap.appendChild(letterNode);

    var computed = getComputedStyle(gap.parentElement);
    var piece = document.createElement('span');
    piece.className = 'gbsfm-falling';
    GBSFM.fx(piece);
    piece.textContent = letterNode.nodeValue;
    piece.style.font = computed.font;
    piece.style.color = computed.color;
    piece.style.left = rect.left + 'px';
    piece.style.top = rect.top + 'px';
    document.body.appendChild(piece);
    falling.push({el: piece, x: 0, y: 0, vx: GBSFM.rand(-60, 60), vy: GBSFM.rand(-120, 0),
                  angle: 0, spin: GBSFM.rand(-360, 360), top: rect.top});
    gaps.push({gap: gap, back: Date.now() + GROW_BACK});
    if (frame === null) frame = window.requestAnimationFrame(animate);
  }

  function animate(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    for (var i = falling.length - 1; i >= 0; i--) {
      var f = falling[i];
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += f.spin * dt;
      f.el.style.transform = 'translate(' + f.x + 'px,' + f.y + 'px) rotate(' + f.angle + 'deg)';
      if (f.top + f.y > window.innerHeight + 50) {
        f.el.parentNode.removeChild(f.el);
        falling.splice(i, 1);
      }
    }
    growBack(false);
    if (falling.length) {
      frame = window.requestAnimationFrame(animate);
    } else {
      frame = null;
      last = 0;
    }
  }

  // Put letters back in place: the ones whose time has come, or all.
  function growBack(all) {
    var now = Date.now();
    gaps = gaps.filter(function (g) {
      if (!all && g.back > now) return true;
      var gap = g.gap;
      if (gap.parentNode) {
        while (gap.firstChild) gap.parentNode.insertBefore(gap.firstChild, gap);
        gap.parentNode.removeChild(gap);
      }
      return false;
    });
  }

  return {
    start: function () {
      style = document.createElement('style');
      style.textContent =
        '.gbsfm-gap{visibility:hidden}' +
        '.gbsfm-falling{position:fixed;pointer-events:none;z-index:9998;white-space:pre;' +
        'transform-origin:50% 50%;will-change:transform}';
      document.head.appendChild(style);
      timer = window.setInterval(function () { drop(); growBack(false); }, DROP_EVERY);
    },
    stop: function () {
      window.clearInterval(timer);
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      last = 0;
      falling.forEach(function (f) { if (f.el.parentNode) f.el.parentNode.removeChild(f.el); });
      falling = [];
      growBack(true);
      if (style) style.parentNode.removeChild(style);
      style = timer = null;
    }
  };
})();
