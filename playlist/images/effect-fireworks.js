/* Fireworks: now and then a rocket goes up and bursts into sparks. */
GBSFM.effects.fireworks = GBSFM.canvasEffect({
  GRAVITY: 150,  // px/s^2

  init: function () { return {rockets: [], sparks: [], wait: 0}; },

  launch: function (state, width, height) {
    var targetY = GBSFM.rand(0.12, 0.45) * height;
    state.rockets.push({
      x: GBSFM.rand(0.1, 0.9) * width,
      y: height,
      vx: GBSFM.rand(-30, 30),
      vy: -Math.sqrt(2 * this.GRAVITY * (height - targetY)),  // just reaches targetY
      targetY: targetY,
      hue: Math.floor(Math.random() * 360)
    });
  },

  burst: function (state, rocket) {
    var count = Math.floor(GBSFM.rand(80, 120));
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2, speed = GBSFM.rand(60, 220);
      state.sparks.push({
        x: rocket.x, y: rocket.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: GBSFM.rand(1, 1.7), age: 0,
        hue: rocket.hue + GBSFM.rand(-20, 20)
      });
    }
  },

  frame: function (ctx, state, dt, width, height) {
    state.wait -= dt;
    if (state.wait <= 0) {
      this.launch(state, width, height);
      state.wait = GBSFM.rand(0.7, 2.2);
    }

    ctx.lineWidth = 2;
    for (var i = state.rockets.length - 1; i >= 0; i--) {
      var r = state.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += this.GRAVITY * dt;
      if (r.y <= r.targetY || r.vy >= 0) {
        this.burst(state, r);
        state.rockets.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = 'hsl(' + r.hue + ', 80%, 45%)';
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.05, r.y - r.vy * 0.05);
      ctx.stroke();
    }

    for (var j = state.sparks.length - 1; j >= 0; j--) {
      var s = state.sparks[j];
      s.age += dt;
      if (s.age >= s.life) {
        state.sparks.splice(j, 1);
        continue;
      }
      s.vx *= 1 - 0.8 * dt;  // air drag
      s.vy = s.vy * (1 - 0.8 * dt) + this.GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = 1 - s.age / s.life;
      ctx.strokeStyle = 'hsl(' + s.hue + ', 100%, 50%)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();  // a short streak behind each spark
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06);
      ctx.stroke();
    }
  }
});
