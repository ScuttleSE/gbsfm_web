/* America, fuck yeah!: for the 4th of July, and not subtle about it. A huge
 * star-spangled banner waves over the whole page, red, white and blue
 * fireworks go off (some burst into stars), stars, burgers and hot dogs rain
 * down, a bald eagle screeches across the screen now and then towing a flag,
 * slogans slam onto the screen, and the page's text glows red and blue.
 * Nothing flashes. On the /effects preview the eagle and slogans come more
 * often. */
GBSFM.effects.america = (function () {
  var RED = '#c8102e', BLUE = '#1f3c99', NAVY = '#0a1f5c', WHITE = '#ffffff';
  // Pure white sparks would vanish on the page: a light silver stands in.
  var SPARKS = [RED, '#e8394f', BLUE, '#3d63d9', '#c9ccd6'];
  var SLOGANS = ['AMERICA,\nFUCK YEAH!', 'FUCK YEAH!', '\'MURICA!', 'FREEDOM!', 'U! S! A!\nU! S! A!',
                 'LAND OF\nTHE FREE', 'HOME OF\nTHE BRAVE', 'HELL YEAH!', 'FREEDOM\nISN\'T FREE',
                 'BALD EAGLE\nMODE', 'SUPERSIZE IT!', 'GOD BLESS\nAMERICA', 'FREEDOM\nUNITS',
                 'MAXIMUM\nLIBERTY', 'RED, WHITE\n& YOU', 'EAGLE.\nSCREECH.'];
  // burger, hot dog, eagle, american football, Statue of Liberty, fireworks,
  // dollar, pie, pickup truck, guitar
  var GOODIES = ['\uD83C\uDF54', '\uD83C\uDF2D', '\uD83E\uDD85', '\uD83C\uDFC8', '\uD83D\uDDFD', '\uD83C\uDF86',
                 '\uD83D\uDCB5', '\uD83E\uDD67', '\uD83D\uDEFB', '\uD83C\uDFB8'];
  var EAGLE = '\uD83E\uDD85';
  var FONT = 'Impact, "Arial Black", sans-serif';
  var GRAVITY = 150;      // px/s^2, fireworks
  var FLAG_ALPHA = 0.13;  // the big flag over the page
  var PAD = 40;           // the big flag reaches this far past the top and bottom, for the waves

  // A five-pointed star path around (x, y).
  function starPath(g, x, y, r, turn) {
    g.beginPath();
    for (var k = 0; k < 10; k++) {
      var a = (turn || 0) - Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.382 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  }

  // The flag, stretched to w x h, on its own canvas.
  function makeFlag(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    var g = c.getContext('2d'), stripe = c.height / 13;
    for (var i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? WHITE : RED;
      g.fillRect(0, Math.floor(i * stripe), c.width, Math.ceil(stripe) + 1);
    }
    var uw = c.width * 0.4, uh = stripe * 7, r = Math.min(uh * 0.057, uw / 12 * 0.45);
    g.fillStyle = NAVY;
    g.fillRect(0, 0, uw, uh);
    g.fillStyle = WHITE;
    for (var row = 0; row < 9; row++) {
      for (var col = 0; col < 11; col++) {  // rows of 6 and 5: 50 stars
        if ((row + col) % 2) continue;
        starPath(g, uw * (col + 1) / 12, uh * (row + 1) / 10, r);
        g.fill();
      }
    }
    return c;
  }

  // Draws a flag canvas waving in the wind, fixed at its left edge, in
  // vertical slices that each move up or down. Darkens the troughs a little.
  function wave(ctx, flag, x, y, w, h, t, amp, slice, alpha) {
    var sx = flag.width / w;
    for (var i = 0; i < w; i += slice) {
      var p = i / w, phase = i * (6 / w) * 2 - t * 2.4;
      var dy = Math.sin(phase) * amp * (0.15 + 0.85 * p);
      var sw = Math.min(slice, w - i);
      ctx.globalAlpha = alpha;
      ctx.drawImage(flag, i * sx, 0, sw * sx, flag.height, x + i, y + dy, sw, h);
      var shade = Math.cos(phase) * (0.3 + 0.7 * p);
      if (shade < 0) {
        ctx.globalAlpha = alpha * -shade * 0.35;
        ctx.fillStyle = '#000';
        ctx.fillRect(x + i, y + dy, sw, h);
      }
    }
    ctx.globalAlpha = 1;
  }

  function launch(s, w, h) {
    var targetY = GBSFM.rand(0.1, 0.4) * h;
    s.rockets.push({x: GBSFM.rand(0.1, 0.9) * w, y: h, vx: GBSFM.rand(-30, 30),
                    vy: -Math.sqrt(2 * GRAVITY * (h - targetY)), targetY: targetY,
                    color: GBSFM.pick(SPARKS)});
  }

  function burst(s, rocket) {
    var kind = GBSFM.pick(['star', 'star', 'round', 'ring']);
    var tricolour = Math.random() < 0.5, color = rocket.color;
    var speed = GBSFM.rand(180, 260);
    function spark(vx, vy) {
      s.sparks.push({x: rocket.x, y: rocket.y, vx: vx, vy: vy, age: 0, life: GBSFM.rand(1.3, 1.9),
                     color: tricolour ? GBSFM.pick([RED, '#c9ccd6', BLUE]) : color});
    }
    if (kind === 'star') {  // sparks along the outline of a star
      var turn = GBSFM.rand(-0.3, 0.3);
      for (var k = 0; k < 10; k++) {
        var a1 = turn - Math.PI / 2 + k * Math.PI / 5, a2 = a1 + Math.PI / 5;
        var r1 = k % 2 ? 0.4 : 1, r2 = k % 2 ? 1 : 0.4;
        for (var j = 0; j < 9; j++) {
          var f = j / 9;
          spark(speed * (Math.cos(a1) * r1 * (1 - f) + Math.cos(a2) * r2 * f),
                speed * (Math.sin(a1) * r1 * (1 - f) + Math.sin(a2) * r2 * f));
        }
      }
    } else {
      var count = kind === 'ring' ? 70 : 110;
      for (var i = 0; i < count; i++) {
        var angle = Math.random() * Math.PI * 2, v = kind === 'ring' ? speed : GBSFM.rand(50, speed);
        spark(Math.cos(angle) * v, Math.sin(angle) * v);
      }
    }
  }

  function fireworks(ctx, s, dt, w, h) {
    s.rocketWait -= dt;
    if (s.rocketWait <= 0) {
      launch(s, w, h);
      if (Math.random() < 0.3) launch(s, w, h);  // a double now and then
      s.rocketWait = GBSFM.rand(0.5, 1.6);
    }
    ctx.lineWidth = 2;
    for (var i = s.rockets.length - 1; i >= 0; i--) {
      var r = s.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += GRAVITY * dt;
      if (r.y <= r.targetY || r.vy >= 0) {
        burst(s, r);
        s.rockets.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.05, r.y - r.vy * 0.05);
      ctx.stroke();
    }
    ctx.lineWidth = 2.5;
    for (var j = s.sparks.length - 1; j >= 0; j--) {
      var p = s.sparks[j];
      p.age += dt;
      if (p.age >= p.life) {
        s.sparks.splice(j, 1);
        continue;
      }
      p.vx *= 1 - 0.8 * dt;  // the same drag for all keeps a star a star
      p.vy = p.vy * (1 - 0.8 * dt) + GRAVITY * 0.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Stars and all-American goodies falling down.
  function rain(ctx, s, dt, w, h) {
    s.rainWait -= dt;
    if (s.rainWait <= 0 && s.rain.length < 30) {
      var star = Math.random() < 0.6;
      s.rain.push({x: GBSFM.rand(0, w), y: -40, vy: GBSFM.rand(60, 140), sway: GBSFM.rand(0, 6.3),
                   turn: GBSFM.rand(0, 6.3), spin: GBSFM.rand(-2, 2), size: star ? GBSFM.rand(8, 16) : GBSFM.rand(22, 34),
                   star: star, color: GBSFM.pick([RED, BLUE, WHITE]), glyph: GBSFM.pick(GOODIES)});
      s.rainWait = GBSFM.rand(0.15, 0.4);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    s.rain = s.rain.filter(function (d) {
      d.y += d.vy * dt;
      d.sway += dt;
      d.turn += d.spin * dt;
      var x = d.x + Math.sin(d.sway) * 25;
      ctx.setTransform(Math.cos(d.turn), Math.sin(d.turn), -Math.sin(d.turn), Math.cos(d.turn), x, d.y);
      ctx.globalAlpha = 0.85;
      if (d.star) {
        starPath(ctx, 0, 0, d.size);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = d.color === WHITE ? BLUE : WHITE;
        ctx.stroke();
      } else {
        ctx.font = Math.round(d.size) + 'px serif';
        ctx.fillText(d.glyph, 0, 0);
      }
      return d.y < h + 50;
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }

  // The bald eagle, towing a little flag. The eagle emoji looks left, so
  // flying right everything is mirrored.
  function eagle(ctx, s, dt, w, h) {
    if (!s.eagle) {
      s.eagleWait -= dt;
      if (s.eagleWait > 0) return;
      var dir = Math.random() < 0.5 ? 1 : -1;
      s.eagle = {dir: dir, x: dir > 0 ? -260 : w + 260, y: GBSFM.rand(0.15, 0.5) * h, t: 0};
    }
    var e = s.eagle;
    e.t += dt;
    e.x += e.dir * 420 * dt;
    var y = e.y + Math.sin(e.t * 2.5) * 35;
    if ((e.dir > 0 && e.x > w + 260) || (e.dir < 0 && e.x < -260)) {
      s.eagle = null;
      s.eagleWait = GBSFM.preview ? GBSFM.rand(5, 8) : GBSFM.rand(14, 28);
      return;
    }
    ctx.setTransform(-e.dir, 0, 0, 1, e.x, y);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1.5;
    ctx.beginPath();  // the rope
    ctx.moveTo(10, 30);
    ctx.lineTo(70, 5);
    ctx.stroke();
    wave(ctx, s.smallFlag, 70, -10, 130, 68, e.t * 2, 7, 3, 1);
    var flap = 1 + 0.14 * Math.sin(e.t * 16);
    ctx.setTransform(-e.dir, 0, 0, flap, e.x, y);
    ctx.font = '110px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(EAGLE, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // SCREEEEECH, getting longer as it goes
    var text = 'SCR' + new Array(3 + Math.min(10, Math.floor(e.t * 4))).join('E') + 'CH!';
    ctx.font = 'bold 30px ' + FONT;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = NAVY;
    ctx.fillStyle = WHITE;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(e.t * 12);
    ctx.strokeText(text, e.x - e.dir * 30, y - 80);
    ctx.fillText(text, e.x - e.dir * 30, y - 80);
    ctx.globalAlpha = 1;
  }

  function slogans(ctx, s, dt, w, h) {
    s.sloganWait -= dt;
    if (s.sloganWait <= 0 && !s.slogan) {
      var lines = GBSFM.pick(SLOGANS).split('\n');
      var longest = Math.max.apply(null, lines.map(function (l) { return l.length; }));
      s.slogan = {lines: lines, age: 0, life: 2.6, x: GBSFM.rand(0.3, 0.7) * w, y: GBSFM.rand(0.25, 0.65) * h,
                  turn: GBSFM.rand(-0.18, 0.18), size: Math.min(100, 1.5 * w / longest)};
    }
    var c = s.slogan;
    if (!c) return;
    c.age += dt;
    if (c.age >= c.life) {
      s.slogan = null;
      s.sloganWait = GBSFM.preview ? GBSFM.rand(1, 2) : GBSFM.rand(3.5, 7);
      return;
    }
    // Slams in, overshoots, settles, then slowly swells and fades.
    var scale = c.age < 0.18 ? 0.3 + c.age / 0.18 * 0.95
              : c.age < 0.32 ? 1.25 - (c.age - 0.18) / 0.14 * 0.25
              : 1 + (c.age - 0.32) * 0.04;
    var cos = Math.cos(c.turn) * scale, sin = Math.sin(c.turn) * scale;
    ctx.setTransform(cos, sin, -sin, cos, c.x, c.y);
    ctx.globalAlpha = Math.min(1, (c.life - c.age) / 0.5);
    ctx.font = Math.round(c.size) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    c.lines.forEach(function (line, i) {
      var ly = (i - (c.lines.length - 1) / 2) * c.size * 1.05;
      ctx.lineWidth = c.size * 0.18;
      ctx.strokeStyle = NAVY;
      ctx.strokeText(line, 0, ly);
      ctx.fillStyle = WHITE;
      ctx.fillText(line, 0, ly);
      ctx.lineWidth = c.size * 0.05;
      ctx.strokeStyle = RED;
      ctx.strokeText(line, 0, ly);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }

  var canvas = GBSFM.canvasEffect({
    init: function (w, h) {
      return {t: 0, flag: makeFlag(w, h + 2 * PAD), smallFlag: makeFlag(130, 68),
              rockets: [], sparks: [], rocketWait: 0.3, rain: [], rainWait: 0,
              eagle: null, eagleWait: GBSFM.preview ? 1 : GBSFM.rand(2, 4),
              slogan: null, sloganWait: GBSFM.preview ? 0.3 : 1.5};
    },
    resize: function (s, w, h) {
      if (s.flag.width !== w || s.flag.height !== h + 2 * PAD) s.flag = makeFlag(w, h + 2 * PAD);
    },
    frame: function (ctx, s, dt, w, h) {
      s.t += dt;
      wave(ctx, s.flag, 0, -PAD, w, h + 2 * PAD, s.t, 26, 5, FLAG_ALPHA);
      fireworks(ctx, s, dt, w, h);
      rain(ctx, s, dt, w, h);
      eagle(ctx, s, dt, w, h);
      slogans(ctx, s, dt, w, h);
    }
  });

  var style = null;
  return {
    start: function () {
      style = GBSFM.addStyle('body{text-shadow:1px 1px 0 rgba(200,16,46,.45),-1px -1px 0 rgba(31,60,153,.45)}');
      canvas.start();
    },
    stop: function () {
      canvas.stop();
      if (style) style.parentNode.removeChild(style);
      style = null;
    }
  };
})();
