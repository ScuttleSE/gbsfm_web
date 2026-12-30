/* Melting: words (and pictures) slowly sag and drip downwards, as if the
 * page is overheating. It spreads from word to word. */
GBSFM.effects.melt = (function () {
  var MAX = 28;  // most a word sags, px
  var words = [], style = null, timer = null, images = new Map();
  var text = GBSFM.wrapText({
    className: 'gbsfm-melt',
    unit: 'word',
    make: function (word) {
      var span = document.createElement('span');
      span.className = 'gbsfm-melt-word';
      span.textContent = word;
      return span;
    },
    added: function (made) { words = words.concat(made); }
  });

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  }

  function sag(el, amount) {
    var m = Math.min(MAX, (parseFloat(el.style.getPropertyValue('--m')) || 0) + amount);
    el.style.setProperty('--m', m.toFixed(1));
    if (el.nodeName === 'IMG') {
      images.set(el, true);
      el.style.transformOrigin = '50% 0';
      el.style.transition = 'transform 3s linear';
      el.style.transform = 'translateY(' + (m * 0.4) + 'px) scaleY(' + (1 + m * 0.02) + ')';
    }
  }

  function heat() {
    if (document.hidden) return;
    words = words.filter(function (w) { return w.isConnected; });
    var melting = words.filter(function (w) { return w.style.getPropertyValue('--m'); });
    for (var attempt = 0; attempt < 15; attempt++) {
      if (melting.length && Math.random() < 0.75) {
        // Make a melting word worse, and let it spread to its neighbours.
        var w = GBSFM.pick(melting);
        if (!visible(w)) continue;
        sag(w, GBSFM.rand(1, 3));
        [w.previousElementSibling, w.nextElementSibling].forEach(function (n) {
          if (n && n.classList.contains('gbsfm-melt-word') && Math.random() < 0.3) sag(n, 1);
        });
        return;
      }
      if (Math.random() < 0.1) {
        var imgs = Array.prototype.filter.call(document.images, function (i) {
          return !GBSFM.skipElement(i) && visible(i);
        });
        if (imgs.length) { sag(GBSFM.pick(imgs), 2); return; }
      }
      var fresh = words.length ? GBSFM.pick(words) : null;
      if (fresh && visible(fresh)) { sag(fresh, 2); return; }
    }
  }

  return {
    start: function () {
      style = GBSFM.addStyle(
        '.gbsfm-melt-word{display:inline-block;position:relative;transform-origin:50% 0;' +
        'transition:transform 3s linear;transform:translateY(calc(var(--m,0)*.5px)) ' +
        'scaleY(calc(1 + var(--m,0)*.03)) skewX(calc(var(--m,0)*-.4deg))}' +
        // A drip hanging off the word.
        '.gbsfm-melt-word::after{content:"";position:absolute;left:35%;top:85%;width:2px;' +
        'border-radius:0 0 2px 2px;height:calc(var(--m,0)*1.1px);' +
        'background:linear-gradient(currentColor,transparent);opacity:.6;transition:height 3s linear}');
      text.start();
      timer = window.setInterval(heat, GBSFM.preview ? 100 : 400);
    },
    stop: function () {
      window.clearInterval(timer);
      text.stop();
      images.forEach(function (v, img) {
        img.style.removeProperty('--m');
        GBSFM.clearStyle(img, ['transform', 'transform-origin', 'transition']);
      });
      images.clear();
      words = [];
      if (style) style.parentNode.removeChild(style);
      style = timer = null;
    }
  };
})();
