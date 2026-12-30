/* Ghost cursors: a few faint mouse pointers wander about the page and
 * hover over links, as if other people were browsing along. */
GBSFM.effects.ghosts = GBSFM.canvasEffect({
  init: function (w, h) {
    var ghosts = [];
    for (var i = 0; i < 3; i++) {
      ghosts.push({x: GBSFM.rand(0, w), y: GBSFM.rand(0, h), from: null, to: null, ctrl: null,
                   t: 0, duration: 1, wait: GBSFM.rand(0, 2), clicks: []});
    }
    return {ghosts: ghosts};
  },
  frame: function (ctx, s, dt, w, h) {
    s.ghosts.forEach(function (g) {
      if (g.to) {
        // Move along a slight curve, fast in the middle, like a hand does.
        g.t = Math.min(1, g.t + dt / g.duration);
        var e = g.t < 0.5 ? 2 * g.t * g.t : 1 - Math.pow(-2 * g.t + 2, 2) / 2, u = 1 - e;
        g.x = u * u * g.from[0] + 2 * u * e * g.ctrl[0] + e * e * g.to[0];
        g.y = u * u * g.from[1] + 2 * u * e * g.ctrl[1] + e * e * g.to[1];
        if (g.t >= 1) {
          g.to = null;
          g.wait = GBSFM.rand(0.8, 4);
          if (Math.random() < 0.3) g.clicks.push(0);
        }
      } else {
        g.wait -= dt;
        g.x += GBSFM.rand(-0.4, 0.4);
        g.y += GBSFM.rand(-0.4, 0.4);
        if (g.wait <= 0) goSomewhere(g);
      }
      draw(g, dt);
    });

    function goSomewhere(g) {
      var links = Array.prototype.filter.call(document.links, function (a) {
        if (GBSFM.skipElement(a)) return false;
        var r = a.getBoundingClientRect();
        return r.width > 0 && r.top > 0 && r.bottom < h && r.left > 0 && r.right < w;
      });
      var target;
      if (links.length && Math.random() < 0.8) {
        var r = GBSFM.pick(links).getBoundingClientRect();
        target = [r.left + GBSFM.rand(0.2, 0.8) * r.width, r.top + r.height * GBSFM.rand(0.3, 0.8)];
      } else {
        target = [GBSFM.rand(0.1, 0.9) * w, GBSFM.rand(0.1, 0.9) * h];
      }
      var dx = target[0] - g.x, dy = target[1] - g.y, d = Math.sqrt(dx * dx + dy * dy);
      g.from = [g.x, g.y];
      g.to = target;
      g.ctrl = [g.x + dx / 2 - dy * GBSFM.rand(-0.3, 0.3), g.y + dy / 2 + dx * GBSFM.rand(-0.3, 0.3)];
      g.t = 0;
      g.duration = 0.4 + d / 900;
    }

    function draw(g, dt) {
      g.clicks = g.clicks.filter(function (c, i) {
        g.clicks[i] = c + dt;
        ctx.globalAlpha = Math.max(0, 0.5 - c);
        ctx.beginPath();
        ctx.arc(g.x, g.y, 4 + c * 40, 0, Math.PI * 2);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        return c < 0.5;
      });
      ctx.globalAlpha = 0.55;
      ctx.setTransform(1, 0, 0, 1, Math.round(g.x) + 0.5, Math.round(g.y) + 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 17); ctx.lineTo(4, 13); ctx.lineTo(7, 20); ctx.lineTo(10, 19);
      ctx.lineTo(7, 12); ctx.lineTo(12, 12); ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
    }
  }
});
