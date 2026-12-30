/* DVD logo: the GBS-FM logo bounces around the window, changing colour at
 * every wall. When it hits a corner exactly, confetti. */
GBSFM.effects.dvd = (function () {
  // logo_3.png lives next to this script.
  var base = (document.currentScript && document.currentScript.src || '/images/').replace(/[^\/]*$/, '');
  var SIZE = 90, SPEED = 130;
  return GBSFM.canvasEffect({
    init: function (w, h) {
      var logo = new Image();
      logo.src = base + 'logo_3.png';
      var a = GBSFM.rand(0.5, 1.07);  // not too flat, not too steep
      return {logo: logo, x: GBSFM.rand(0, Math.max(0, w - SIZE)), y: GBSFM.rand(0, Math.max(0, h - SIZE)),
              vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, hue: 0, hitX: -9, hitY: -9, t: 0,
              confetti: [], cheer: 0};
    },
    frame: function (ctx, s, dt, w, h) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < 0 || s.x + SIZE > w) {
        s.vx = s.x < 0 ? Math.abs(s.vx) : -Math.abs(s.vx);
        s.x = Math.max(0, Math.min(w - SIZE, s.x));
        s.hitX = s.t;
        bounced();
      }
      if (s.y < 0 || s.y + SIZE > h) {
        s.vy = s.y < 0 ? Math.abs(s.vy) : -Math.abs(s.vy);
        s.y = Math.max(0, Math.min(h - SIZE, s.y));
        s.hitY = s.t;
        bounced();
      }

      function bounced() {
        s.hue = (s.hue + GBSFM.rand(60, 180)) % 360;
        if (Math.abs(s.hitX - s.hitY) < 0.1 && s.cheer <= 0) {
          s.cheer = 3;
          var cx = s.vx > 0 ? 0 : w, cy = s.vy > 0 ? 0 : h;
          for (var i = 0; i < 150; i++) {
            var angle = Math.atan2(h / 2 - cy, w / 2 - cx) + GBSFM.rand(-0.8, 0.8), v = GBSFM.rand(200, 700);
            s.confetti.push({x: cx, y: cy, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
                             r: GBSFM.rand(0, 6.3), spin: GBSFM.rand(-10, 10), color: GBSFM.rand(0, 360)});
          }
        }
      }

      if (s.logo.complete && s.logo.naturalWidth) {
        ctx.globalAlpha = 0.9;
        ctx.filter = 'hue-rotate(' + s.hue.toFixed(0) + 'deg) saturate(1.6)';
        ctx.drawImage(s.logo, s.x, s.y, SIZE, SIZE * s.logo.naturalHeight / s.logo.naturalWidth);
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      }

      s.confetti = s.confetti.filter(function (c) {
        c.vy += 400 * dt;
        c.vx *= 0.99;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.r += c.spin * dt;
        ctx.setTransform(Math.cos(c.r), Math.sin(c.r), -Math.sin(c.r), Math.cos(c.r), c.x, c.y);
        ctx.fillStyle = 'hsl(' + c.color + ',90%,55%)';
        ctx.fillRect(-4, -2, 8, 4);
        return c.y < h + 20;
      });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (s.cheer > 0) {
        s.cheer -= dt;
        ctx.globalAlpha = Math.min(1, s.cheer);
        ctx.font = 'bold ' + Math.round(40 + (3 - s.cheer) * 10) + 'px Impact, "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#000';
        ctx.fillStyle = 'hsl(' + s.hue + ',90%,60%)';
        ctx.strokeText('CORNER!', w / 2, h / 2);
        ctx.fillText('CORNER!', w / 2, h / 2);
        ctx.globalAlpha = 1;
      }
    }
  });
})();
