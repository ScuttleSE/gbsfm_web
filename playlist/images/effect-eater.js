/* Letter-eater: a little bug walks along a line of text and eats the
 * letters, one by one, until it is full. Then it burps and goes looking
 * for another line. Eaten letters grow back after a minute. */
GBSFM.effects.eater = (function () {
  var SPEED = 45;          // px/s
  var GROW_BACK = 60000;   // ms
  var gaps = [], style = null;

  // The next character to eat on the bug's line, or null if the line ends.
  function nextChar(s) {
    while (s.node && s.node.isConnected && s.index < s.node.nodeValue.length) {
      var ch = s.node.nodeValue[s.index];
      var length = /[\uD800-\uDBFF]/.test(ch) ? 2 : 1;
      var r = GBSFM.charRect(s.node, s.index, length);
      if (r.width === 0 && /\s/.test(ch)) { s.index++; continue; }
      if (s.lineTop !== null && Math.abs(r.top - s.lineTop) > r.height / 2) return null;  // wrapped
      return {rect: r, length: length, space: /\s/.test(ch)};
    }
    return null;
  }

  function eat(s, length) {
    var letter = s.node.splitText(s.index);
    var rest = letter.splitText(length);
    var gap = document.createElement('span');
    gap.className = 'gbsfm-eaten';
    letter.parentNode.replaceChild(gap, letter);
    gap.appendChild(letter);
    gaps.push({gap: gap, back: Date.now() + GROW_BACK});
    s.node = rest;
    s.index = 0;
  }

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

  function findLine(s) {
    var nodes = GBSFM.textNodes(document.body, true, 'gbsfm-eaten').filter(function (n) {
      return n.nodeValue.replace(/\s/g, '').length >= 6;
    });
    if (!nodes.length) return false;
    s.node = GBSFM.pick(nodes);
    s.index = s.node.nodeValue.search(/\S/);
    s.lineTop = null;
    var c = nextChar(s);
    if (!c || c.rect.top < 0 || c.rect.bottom > window.innerHeight) return false;
    s.lineTop = c.rect.top;
    s.size = Math.max(12, c.rect.height * 1.1);
    s.x = c.rect.left - s.size * 1.5;
    s.y = c.rect.top + c.rect.height / 2;
    s.hunger = Math.floor(GBSFM.rand(12, 35));
    s.mode = 'walk';
    s.alpha = 0;
    return true;
  }

  var canvas = GBSFM.canvasEffect({
    init: function () { return {mode: 'rest', wait: 1, t: 0, chomp: 0, alpha: 0}; },
    frame: function (ctx, s, dt) {
      s.t += dt;
      s.chomp = Math.max(0, s.chomp - dt * 4);
      if (s.mode === 'rest') {
        s.wait -= dt;
        if (s.wait <= 0 && !document.hidden && !findLine(s)) s.wait = 1;
        return;
      }
      if (s.mode === 'walk') {
        s.alpha = Math.min(1, s.alpha + dt * 2);
        var c = nextChar(s);
        if (!c || s.hunger <= 0) {
          s.mode = 'leave';
          s.burp = s.hunger <= 0 ? 1.5 : 0;
        } else {
          s.y = c.rect.top + c.rect.height / 2;  // follows the text when the page scrolls
          s.x = Math.min(s.x + SPEED * dt, c.rect.left + c.rect.width / 2 + s.size * 0.2);
          if (s.x >= c.rect.left + c.rect.width / 2) {
            if (c.space) {
              s.index += c.length;
            } else {
              eat(s, c.length);
              s.hunger--;
              s.chomp = 1;
            }
          }
        }
      } else if (s.mode === 'leave') {
        s.x += SPEED * dt * 0.6;
        s.burp = Math.max(0, (s.burp || 0) - dt);
        s.alpha = Math.max(0, s.alpha - dt * 0.7);
        if (s.alpha <= 0) {
          s.mode = 'rest';
          s.wait = GBSFM.rand(3, 8);
        }
      }
      drawBug(ctx, s);
      if (s.burp > 0) {
        ctx.globalAlpha = Math.min(1, s.burp);
        ctx.font = 'italic ' + Math.round(s.size * 0.8) + 'px sans-serif';
        ctx.fillStyle = '#333';
        ctx.fillText('*burp*', s.x - s.size * 0.4, s.y - s.size * (1 + (1.5 - s.burp) * 0.6));
      }
    }
  });

  // A round purple bug facing right, with wiggly legs and a mouth that
  // opens when it bites.
  function drawBug(ctx, s) {
    var r = s.size / 2, x = s.x, y = s.y, step = Math.sin(s.t * 16);
    ctx.globalAlpha = s.alpha;
    ctx.strokeStyle = '#3a1450';
    ctx.lineWidth = Math.max(1, r / 6);
    for (var i = -1; i <= 1; i++) {
      var lx = x + i * r * 0.5, swing = (i % 2 ? step : -step) * r * 0.25;
      ctx.beginPath();
      ctx.moveTo(lx, y + r * 0.6);
      ctx.lineTo(lx + swing, y + r * 1.15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + r * 0.3, y - r * 0.8);
    ctx.quadraticCurveTo(x + r * 0.5, y - r * 1.6, x + r * 0.9 + step * 1.5, y - r * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.05, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8a3fb5';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b77fd8';
    ctx.beginPath();
    ctx.arc(x - r * 0.45, y - r * 0.2, r * 0.18, 0, Math.PI * 2);
    ctx.arc(x - r * 0.1, y + r * 0.3, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + r * 0.45, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x + r * 0.53, y - r * 0.3, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + r * 0.7, y + r * 0.25, r * 0.22, r * (0.05 + 0.25 * s.chomp), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2a0a35';
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  var growTimer = null;
  return {
    start: function () {
      style = GBSFM.addStyle('.gbsfm-eaten{visibility:hidden}');
      canvas.start();
      growTimer = window.setInterval(function () { growBack(false); }, 1000);
    },
    stop: function () {
      canvas.stop();
      window.clearInterval(growTimer);
      growBack(true);
      if (style) style.parentNode.removeChild(style);
      style = growTimer = null;
    }
  };
})();
