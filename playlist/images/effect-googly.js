/* Googly eyes: every "o", "O" and "0" on the page becomes a googly eye that
 * looks at the mouse pointer (or finger). The letters stay in the text,
 * just drawn see-through under the eye. */
GBSFM.effects.googly = (function () {
  var eyes = [], style = null, pointer = null, frame = null, unfollow = null;
  var text = GBSFM.wrapText({
    className: 'gbsfm-googly',
    unit: 'letter',
    match: /[oO0]/,
    make: function (letter) {
      var span = document.createElement('span');
      span.className = 'gbsfm-eye';
      span.textContent = letter;
      return span;
    },
    added: function (made) {
      eyes = eyes.concat(made);
      look();
    }
  });

  // Turn every visible pupil towards the pointer (or straight ahead).
  function update() {
    frame = null;
    eyes = eyes.filter(function (e) { return e.isConnected; });
    var rects = eyes.map(function (e) { return e.getBoundingClientRect(); });  // read all, then write
    eyes.forEach(function (eye, i) {
      var r = rects[i];
      if (r.bottom < 0 || r.top > window.innerHeight || r.width === 0) return;
      var x = 0, y = 0;
      if (pointer) {
        var dx = pointer[0] - (r.left + r.width / 2), dy = pointer[1] - (r.top + r.height * 0.55);
        var d = Math.sqrt(dx * dx + dy * dy) || 1, reach = Math.min(1, d / 40);
        x = dx / d * 0.2 * reach;
        y = dy / d * 0.2 * reach;
      }
      eye.style.setProperty('--gx', x.toFixed(3) + 'em');
      eye.style.setProperty('--gy', y.toFixed(3) + 'em');
    });
  }

  function look() {
    if (frame === null) frame = window.requestAnimationFrame(update);
  }

  return {
    start: function () {
      style = GBSFM.addStyle(
        '.gbsfm-eye{display:inline-block;position:relative;color:transparent;' +
        'text-decoration-color:transparent}' +
        '.gbsfm-eye::before,.gbsfm-eye::after{content:"";position:absolute;left:50%;top:55%;' +
        'border-radius:50%;box-sizing:border-box;pointer-events:none}' +
        '.gbsfm-eye::before{width:.8em;height:.8em;margin:-.4em 0 0 -.4em;background:#fff;' +
        'border:1px solid #000}' +
        '.gbsfm-eye::after{width:.36em;height:.36em;margin:-.18em 0 0 -.18em;background:#000;' +
        'transform:translate(var(--gx,0),var(--gy,0));' +
        // Overshoot a little and wobble into place, like real googly eyes.
        'transition:transform .25s cubic-bezier(.3,1.9,.5,1)}');
      text.start();
      unfollow = GBSFM.followPointer(function (x, y) { pointer = [x, y]; look(); });
      window.addEventListener('scroll', look, {passive: true});
      look();
    },
    stop: function () {
      if (frame !== null) window.cancelAnimationFrame(frame);
      if (unfollow) unfollow();
      window.removeEventListener('scroll', look);
      text.stop();
      if (style) style.parentNode.removeChild(style);
      eyes = [];
      frame = style = pointer = unfollow = null;
    }
  };
})();
