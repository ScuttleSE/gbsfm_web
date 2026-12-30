/* Snow: flakes drifting down. White with a faint outline, so they also show
 * on the light green page. */
GBSFM.effects.snow = GBSFM.canvasEffect({
  init: function () { return {flakes: []}; },

  resize: function (state, width, height) {
    // About one flake per 9000 square pixels, at most 200.
    var count = Math.min(200, Math.round(width * height / 9000));
    while (state.flakes.length < count) state.flakes.push(this.flake(width, height, true));
    state.flakes.length = count;
  },

  flake: function (width, height, anywhere) {
    var r = GBSFM.rand(1, 3.5);
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -r,
      r: r,
      speed: 20 + r * 15 + Math.random() * 15,  // px/s, bigger flakes fall faster
      sway: GBSFM.rand(10, 35),
      phase: Math.random() * Math.PI * 2,
      opacity: GBSFM.rand(0.5, 1)
    };
  },

  frame: function (ctx, state, dt, width, height) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(80, 100, 130, 0.5)';
    ctx.lineWidth = 0.75;
    for (var i = 0; i < state.flakes.length; i++) {
      var f = state.flakes[i];
      f.y += f.speed * dt;
      f.phase += dt;
      if (f.y - f.r > height) state.flakes[i] = f = this.flake(width, height, false);
      ctx.globalAlpha = f.opacity;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.phase) * f.sway, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
});
