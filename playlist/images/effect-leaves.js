/* Autumn leaves: a few leaves tumbling down. */
GBSFM.effects.leaves = GBSFM.canvasEffect({
  colours: ['#c0392b', '#d35400', '#e67e22', '#b8860b', '#8e5a2b', '#a04000'],

  init: function () { return {leaves: []}; },

  resize: function (state, width, height) {
    // About one leaf per 45000 square pixels, at most 40.
    var count = Math.min(40, Math.round(width * height / 45000));
    while (state.leaves.length < count) state.leaves.push(this.leaf(width, height, true));
    state.leaves.length = count;
  },

  leaf: function (width, height, anywhere) {
    var size = GBSFM.rand(7, 13);
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -2 * size,
      size: size,
      speed: GBSFM.rand(25, 55),
      sway: GBSFM.rand(30, 70),
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: GBSFM.rand(-2, 2),
      colour: this.colours[Math.floor(Math.random() * this.colours.length)]
    };
  },

  frame: function (ctx, state, dt, width, height) {
    for (var i = 0; i < state.leaves.length; i++) {
      var l = state.leaves[i];
      l.y += l.speed * dt;
      l.phase += dt * 0.8;
      l.angle += l.spin * dt;
      if (l.y - 2 * l.size > height) state.leaves[i] = l = this.leaf(width, height, false);
      ctx.setTransform(1, 0, 0, 1, l.x + Math.sin(l.phase) * l.sway, l.y);
      ctx.rotate(l.angle);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = l.colour;
      ctx.beginPath();  // leaf: two arcs meeting in points
      ctx.moveTo(-l.size, 0);
      ctx.quadraticCurveTo(0, -l.size * 0.7, l.size, 0);
      ctx.quadraticCurveTo(0, l.size * 0.7, -l.size, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 30, 10, 0.5)';  // midrib and stem
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-l.size, 0);
      ctx.lineTo(l.size * 1.3, 0);
      ctx.stroke();
    }
  }
});
