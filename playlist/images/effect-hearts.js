/* Hearts: a few hearts floating up. */
GBSFM.effects.hearts = GBSFM.canvasEffect({
  colours: ['#e74c3c', '#ff6b9d', '#c2185b', '#ff8fab'],

  init: function () { return {hearts: []}; },

  resize: function (state, width, height) {
    // About one heart per 50000 square pixels, at most 35.
    var count = Math.min(35, Math.round(width * height / 50000));
    while (state.hearts.length < count) state.hearts.push(this.heart(width, height, true));
    state.hearts.length = count;
  },

  heart: function (width, height, anywhere) {
    var size = GBSFM.rand(12, 24);
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + size,
      size: size,
      speed: GBSFM.rand(20, 45),
      sway: GBSFM.rand(10, 30),
      phase: Math.random() * Math.PI * 2,
      opacity: GBSFM.rand(0.5, 0.85),
      colour: this.colours[Math.floor(Math.random() * this.colours.length)]
    };
  },

  // A heart of the given width, centred on x, y.
  draw: function (ctx, x, y, size) {
    var s = size / 2;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.9, y - s * 0.9, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.9, y - s * 0.9, x + s * 1.2, y + s * 0.1, x, y + s * 0.9);
    ctx.fill();
  },

  frame: function (ctx, state, dt, width, height) {
    for (var i = 0; i < state.hearts.length; i++) {
      var h = state.hearts[i];
      h.y -= h.speed * dt;
      h.phase += dt;
      if (h.y + h.size < 0) state.hearts[i] = h = this.heart(width, height, false);
      ctx.globalAlpha = h.opacity;
      ctx.fillStyle = h.colour;
      this.draw(ctx, h.x + Math.sin(h.phase) * h.sway, h.y, h.size);
    }
  }
});
